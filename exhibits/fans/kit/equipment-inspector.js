import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { equipmentAsset } from "./detailed-equipment.js";
import { SENSOR_CATALOG } from "./sensors.js";
import "./equipment-inspector.css";

const catalog = {
  ...SENSOR_CATALOG,
  services: {name:"控制柜电气组件",code:"CABINET / 07",size:"保护、电源与计量导轨宽约 0.62 m",description:"按实物装配关系补齐空气开关、24 V 电源、电能表和继电器，接线进入上下行线槽。",parts:["多极空气开关、联动拨杆与螺钉端子","24 V 导轨电源、散热槽和插拔接线端子","独立电能表、LCD 窗口与功能按键","继电器、压线端头、线号套管和分色导线"],note:"元件和读数均为外观示意。最终保护整定、导线截面与端子定义需以电气施工图为准。"},
  fcu: {name:"卧式暗装风机盘管",code:"FCU / 01",size:"约 1.18 × 0.68 × 0.36 m",description:"双离心风机与中置电机、铜管铝翅片盘管、折边接水盘构成完整的空气处理路径。",parts:["双蜗壳风机、叶轮与贯通轴","密排翅片、铜管回弯与水接头","保温接水盘、排水嘴与吊装耳","抽出式回风滤网、可拆顶盖和接线盒"],note:"拆开状态用于看清内部构造；实际吊顶应预留滤网和风机拆卸空间。"},
  ahu: {name:"组合式空气处理机组",code:"AHU / 02",size:"沿用 4.20 × 1.40 × 1.75 m 包络",description:"混合段、过滤段、表冷段、风机段和送风段按空气处理顺序布置。",parts:["铝型材框架、分段面板与密封条","检修门、铰链、压紧锁和铭牌","表冷盘管、接水盘与水侧接口","离心风机、电机、底座与隔振件"],note:"剖开时移去前面板和顶板，显示滤网抽出方向；水封与接管沿用建筑节点。"},
  valve: {name:"电动法兰阀",code:"VALVE / 03",size:"按场景管径等比缩放 · 两端配连接短管",description:"法兰阀体通过支架连接旋转执行器，顶部指针显示模拟开度。",parts:["法兰阀体及连接短管","电动执行器与安装支架","顶部阀位指示 · 模拟反馈"],note:"展示外形不代表特定口径或调节性能；阀位指示是控制教学叠加层。拆下执行器仅为装配示意。"},
  small: {name:"末端电动阀",code:"VALVE / 04",size:"阀组按支管安装位置展示",description:"成套电动阀通过连接短管接入末端水路，执行器朝上并预留检修空间。",parts:["阀体及成套执行器","两端管轴对齐的连接短管","模拟阀位指示"],note:"此处展示控制与安装位置；末端阀的口径、连接制式和调节特性仍需按项目选型。"},
  ball: {name:"手轮隔断阀",code:"VALVE / 05",size:"按支管等比缩放 · 手轮保留操作空间",description:"两端法兰沿管轴连接，手轮位于上方，用于支路隔断与检修操作。",parts:["手轮及阀杆","法兰阀身与连接短管"],note:"手轮转动仅示意操作；不按四分之一转球阀解释其真实行程。"},
  strainer: {name:"Y 型过滤器",code:"VALVE / 06",size:"接管长约 0.27 m",description:"滤筒倾斜向下，清污盖和排污堵头位于支管末端。",parts:["直通主管与倾斜滤筒腔","六角清污盖与排污堵头","流向标记、两端接头"],note:"按水流方向安装，清污盖下方应能取出滤网；当前仅展示外部装配。"}
};

export function installEquipmentInspector(exhibit, initial = "fcu") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "equipment-open";
  button.textContent = "设备精看 · 真实构造";
  document.querySelector(".presentation-detail-content").prepend(button);
  const dialog = document.createElement("dialog");
  dialog.className = "equipment-dialog";
  dialog.setAttribute("aria-label","设备构造精看");
  dialog.innerHTML = `<div class="equipment-toolbar"><div><small>飞奕百宝箱 / 设备细化 v2</small><strong>从外壳到内部装配</strong></div><button data-detail-close type="button" aria-label="关闭设备精看">关闭 ×</button></div><div class="equipment-layout"><div class="equipment-stage"><span class="equipment-load" role="status">正在载入模型…</span><div class="equipment-hint">拖动旋转 · 滚轮缩放 · 右键平移</div></div><aside class="equipment-aside"><label>设备类型<select aria-label="精看设备">${Object.entries(catalog).map(([key,item])=>`<option value="${key}">${item.name}</option>`).join("")}</select></label><small class="equipment-code"></small><h2></h2><p class="equipment-description"></p><div class="equipment-size"></div><div class="equipment-controls"><button type="button" data-detail-reveal aria-pressed="false">拆开外壳</button><button type="button" data-detail-motion aria-pressed="false">播放结构动画</button></div><label class="equipment-opening">阀位演示 <output>100%</output><input aria-label="阀位演示" type="range" min="0" max="100" value="100"></label><ol></ol><p class="equipment-note"></p><p class="equipment-boundary">通用构造样板 · 非厂家认证模型<br>结构动作与整楼控制工况分别演示</p></aside></div>`;
  document.body.append(dialog);
  let renderer, camera, controls, scene, content, pmrem;
  let current = initial;
  let records = [];
  let reveal = false;
  let playing = false;
  let generation = 0;
  let opener;
  let frameId;
  let previousTime = 0;
  const stage = dialog.querySelector(".equipment-stage");
  const selector = dialog.querySelector("select");
  const status = dialog.querySelector(".equipment-load");
  const opening = dialog.querySelector("input");
  function resize() {
    if (!renderer || !dialog.open) return;
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
  }
  function ensureRenderer() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    stage.prepend(renderer.domElement);
    scene = new THREE.Scene();
    scene.background = new THREE.Color("#e7eceb");
    pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room,0.04).texture;
    scene.environmentIntensity = 0.75;
    room.dispose();
    scene.add(new THREE.HemisphereLight(0xffffff,0x71878a,0.9));
    const key = new THREE.DirectionalLight(0xffffff,2.1);
    key.position.set(3,6,5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd5e9ff,0.8);
    fill.position.set(-4,2,-3);
    scene.add(fill);
    camera = new THREE.PerspectiveCamera(36,1,0.005,100);
    controls = new OrbitControls(camera,renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 0.15;
    controls.maxDistance = 16;
    new ResizeObserver(resize).observe(stage);
  }
  function updateOpening() {
    const fraction = Number(opening.value) / 100;
    dialog.querySelector("output").textContent = opening.value + "%";
    records.forEach(record => record.parts.forEach(part => {
      if (part.userData.role === "pointer" || part.userData.role === "handle") part.rotation.y = (1-fraction)*Math.PI/2;
      if (part.userData.role === "disc") part.rotation.y = fraction*Math.PI/2;
    }));
  }
  function applyReveal() {
    records.forEach(record => record.reveal(reveal,current === "fcu"));
    if (records[1]) records[1].group.position.y = (current === "small" ? 0.093 : 0.211) + (reveal ? 0.18 : 0);
    const toggle = dialog.querySelector("[data-detail-reveal]");
    toggle.setAttribute("aria-pressed",String(reveal));
    toggle.textContent = reveal ? "恢复装配" : current === "valve" || current === "small" ? "拆下执行器" : "拆开外壳";
  }
  function releaseContent() {
    if (!content) return;
    content.traverse(part => {
      if (part.isMesh) [].concat(part.material).forEach(material=>material.dispose());
    });
    scene.remove(content);
  }
  async function select(kind) {
    current = kind;
    selector.value = kind;
    dialog.querySelector(".equipment-aside").scrollTop = 0;
    const token = ++generation;
    reveal = false;
    playing = false;
    dialog.querySelector("[data-detail-motion]").textContent = "播放结构动画";
    dialog.querySelector("[data-detail-motion]").setAttribute("aria-pressed","false");
    const info = catalog[kind];
    dialog.querySelector("h2").textContent = info.name;
    dialog.querySelector(".equipment-code").textContent = info.code;
    dialog.querySelector(".equipment-description").textContent = info.description;
    dialog.querySelector(".equipment-size").textContent = info.size;
    dialog.querySelector(".equipment-note").textContent = info.note;
    dialog.querySelector("ol").innerHTML = info.parts.map(part=>"<li>"+part+"</li>").join("");
    dialog.querySelector(".equipment-opening").hidden = !["valve","small","ball"].includes(kind);
    dialog.querySelector("[data-detail-reveal]").disabled = info.static || ["ball","strainer","services"].includes(kind);
    dialog.querySelector("[data-detail-motion]").hidden = !["fcu","ahu"].includes(kind);
    status.hidden = false;
    status.textContent = "正在载入模型…";
    releaseContent();
    const holder = new THREE.Group();
    content = holder;
    scene.add(holder);
    const nextRecords = [equipmentAsset(holder,kind)];

    records = nextRecords;
    applyReveal();
    const target = kind === "ahu" ? new THREE.Vector3(0,.9,0) : new THREE.Vector3(0,kind === "fcu" ? .19 : kind === "valve" ? .22 : kind === "small" ? .15 : .015,0);
    const distance = kind === "ahu" ? 7.8 : kind === "fcu" ? 2.5 : kind === "services" ? 1.6 : kind === "valve" ? 1.45 : kind === "small" ? 1 : 0.8;
    const direction = kind === "fcu" ? new THREE.Vector3(1,0.72,-1.2) : new THREE.Vector3(1.3,.8,1.8);
    camera.position.copy(target).add(direction.normalize().multiplyScalar(distance));
    controls.target.copy(target);
    controls.update();
    resize();
    try {
      await Promise.all(nextRecords.map(record=>record.ready));
      if (token !== generation) {
        holder.traverse(part=>part.isMesh && [].concat(part.material).forEach(material=>material.dispose()));
        return;
      }
      updateOpening();
      if(kind.startsWith('sensor-') || ['valve','small','ball'].includes(kind)) {
        const bounds=new THREE.Box3().setFromObject(holder);
        const center=bounds.getCenter(new THREE.Vector3());
        const extent=bounds.getSize(new THREE.Vector3()).length();
        controls.target.copy(center);
        camera.position.copy(center).add(new THREE.Vector3(1,.65,1.8).normalize().multiplyScalar(Math.max(.35,extent*2.4)));
        controls.update();
      }
      status.hidden = true;
      dialog.dataset.ready = kind;
    } catch {
      if(token === generation) status.textContent = "模型载入失败，请刷新重试";
    }
  }
  button.addEventListener("click",()=>{
    opener = document.activeElement;
    dialog.showModal();
    exhibit.setStageSuspended(true);
    ensureRenderer();
    select(current);
    previousTime = performance.now();
    frameId = requestAnimationFrame(animate);
  });
  dialog.querySelector("[data-detail-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{
    playing = false;
    cancelAnimationFrame(frameId);
    exhibit.setStageSuspended(false);
    opener?.focus();
  });
  selector.addEventListener("change",()=>select(selector.value));
  dialog.querySelector("[data-detail-reveal]").addEventListener("click",()=>{reveal=!reveal;applyReveal();});
  dialog.querySelector("[data-detail-motion]").addEventListener("click",event=>{
    playing=!playing;
    event.currentTarget.textContent=playing ? "暂停结构动画":"播放结构动画";
    event.currentTarget.setAttribute("aria-pressed",String(playing));
  });
  opening.addEventListener("input",updateOpening);
  function animate(now) {
    if(!dialog.open || !renderer) return;
    const delta = Math.min((now - previousTime) / 1000,0.05);
    previousTime = now;
    if(playing) records.forEach(record=>record.spin(delta));
    controls.update();
    renderer.render(scene,camera);
    frameId = requestAnimationFrame(animate);
  }
}
