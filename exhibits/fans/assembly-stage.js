import { createSocketRig } from "./socket-device.js";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createInstallerHand } from "./assembly-hand.js";
import { createAssemblyMotion, advanceAssembly } from "./assembly-motion.mjs";
import "./assembly.css";

function createAssemblyRig(kind,motion) {
  if(kind==="socket")return createSocketRig(motion);
  const wireless=kind==="wireless-duct",staticPressure=kind==="static-pressure";
  if(wireless)kind="duct";
  if(staticPressure)kind="pressure";
  const root=new THREE.Group();
  root.name="installation-action-"+kind;
  const materials={
    ivory:new THREE.MeshStandardMaterial({color:"#e5e8df",roughness:.56}),
    dark:new THREE.MeshStandardMaterial({color:"#33494d",roughness:.65}),
    steel:new THREE.MeshStandardMaterial({color:"#aab9bc",metalness:.72,roughness:.29}),
    teal:new THREE.MeshStandardMaterial({color:"#327f83",metalness:.22,roughness:.45}),
    amber:new THREE.MeshStandardMaterial({color:"#d5913f",roughness:.47}),
    blue:new THREE.MeshStandardMaterial({color:"#648d9d",metalness:.30,roughness:.42}),
    glass:new THREE.MeshStandardMaterial({color:"#a2b8ba",transparent:true,opacity:.17,roughness:.25,metalness:.2,depthWrite:false,side:THREE.DoubleSide})
  };
  function mesh(parent,geometry,material,position) {
    const object=new THREE.Mesh(geometry,material);
    object.position.set(...position);
    object.castShadow=object.receiveShadow=true;
    parent.add(object);
    return object;
  }
  const block=(parent,size,position,material=materials.steel,radius=.012)=>mesh(parent,new RoundedBoxGeometry(...size,3,radius),material,position);
  function cylinder(parent,radius,length,position,material=materials.steel,axis="y",segments=32) {
    const object=mesh(parent,new THREE.CylinderGeometry(radius,radius,length,segments),material,position);
    if(axis==="x")object.rotation.z=Math.PI/2;
    if(axis==="z")object.rotation.x=Math.PI/2;
    return object;
  }
  function ring(parent,radius,thickness,position,material=materials.steel,axis="y") {
    const object=mesh(parent,new THREE.TorusGeometry(radius,thickness,8,40),material,position);
    if(axis==="y")object.rotation.x=Math.PI/2;
    if(axis==="x")object.rotation.y=Math.PI/2;
    return object;
  }
  function plateText(parent,text,position,width=.52,color="#31555a") {
    const canvas=document.createElement("canvas");
    canvas.width=640;canvas.height=128;
    const context=canvas.getContext("2d");
    context.clearRect(0,0,640,128);
    context.fillStyle=color;
    context.font="600 48px system-ui, sans-serif";
    context.textAlign="center";
    context.textBaseline="middle";
    context.fillText(text,320,64);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false}));
    sprite.position.set(...position);
    sprite.scale.set(width,width*.2,1);
    parent.add(sprite);
    return sprite;
  }
  block(root,[4.4,.10,2.5],[.1,.02,.15],materials.ivory,.045);
  block(root,[4.1,.014,2.24],[.1,.08,.15],new THREE.MeshStandardMaterial({color:"#dde7e3",roughness:1}),.02);
  const source=motion.profile.source;
  block(root,[.72,.06,.62],[source[0],.12,source[2]],materials.dark);
  for(const side of [-1,1]){
    block(root,[.06,source[1]-.25,.26],[source[0]+side*.24,(source[1]-.25)/2+.15,source[2]],materials.steel);
    block(root,[.15,.04,.34],[source[0]+side*.20,source[1]-.13,source[2]],materials.dark);
  }
  plateText(root,"待装件",[source[0],.21,source[2]+.46],.55);
  block(root,[.52,.06,.45],[1.2,.11,.76],materials.dark);
  plateText(root,"安装工具",[1.2,.19,1.12],.58);
  const device=new THREE.Group();
  device.name="hand-carried-device";
  root.add(device);
  const seat=motion.profile.seat;
  const headSize=kind==="actuator"?[.46,.28,.35]:kind==="pressure"||kind==="wall"?[.42,.38,.21]:[.34,.27,.29];
  block(device,headSize,[0,0,0],kind==="actuator"?materials.amber:materials.ivory,.032);
  block(device,[headSize[0]-.03,.015,headSize[2]-.02],[0,.055,0],materials.dark,.004);
  block(device,[headSize[0]-.04,headSize[1]-.055,.016],[0,.01,headSize[2]/2+.005],materials.ivory,.016);
  block(device,[.19,.08,.008],[0,.025,headSize[2]/2+.016],materials.dark,.008);
  plateText(device,kind==="actuator"?"ACTUATOR":kind==="pressure"?"ΔP":kind==="wall"?"ROOM":wireless?"BLE TEMP":"SENSOR",[0,.025,headSize[2]/2+.025],.20,"#d8e7db");
  for(const side of [-1,1])for(const height of [-.08,.09])cylinder(device,.012,.008,[side*(headSize[0]/2-.028),height,headSize[2]/2+.013],materials.steel,"z",12);
  motion.profile.connections.forEach(connection=>{
    cylinder(device,.046,.025,connection.at,materials.steel,"z");
    cylinder(device,.025,.03,[connection.at[0],connection.at[1],connection.at[2]+.012],materials.dark,"z");
  });
  if(kind==="actuator"){
    cylinder(root,.26,1.75,[0,.54,0],materials.blue,"x");
    for(const position of [-.68,.68]){
      cylinder(root,.33,.07,[position,.54,0],materials.steel,"x");
      for(let boltIndex=0;boltIndex<8;boltIndex++){
        const angle=boltIndex*Math.PI/4;
        cylinder(root,.026,.09,[position,.54+Math.cos(angle)*.285,Math.sin(angle)*.285],materials.dark,"x",6);
      }
    }
    cylinder(root,.30,.25,[0,.54,0],materials.teal,"x");
    cylinder(root,.055,.38,[0,.88,0],materials.steel);
    block(root,[.70,.06,.39],[0,.94,0],materials.steel);
    for(const side of [-1,1])block(root,[.06,.27,.29],[side*.30,.79,0],materials.teal);
    cylinder(device,.09,.16,[0,-.20,0],materials.dark);
    block(device,[.66,.04,.29],[0,-.13,0],materials.steel);
    plateText(root,"阀体已固定 · 阀杆朝上",[0,.32,.42],1.18);
  } else if(kind==="duct"){
    block(root,[1.56,.62,.75],[0,.67,0],materials.glass);
    block(root,[1.58,.035,.78],[0,.98,0],materials.steel);
    block(root,[1.58,.035,.78],[0,.36,0],materials.steel);
    block(root,[1.58,.64,.02],[0,.67,-.39],materials.steel);
    for(const side of [-1,1]){
      block(root,[.035,.68,.81],[side*.79,.67,0],materials.steel);
      block(root,[.11,.075,.90],[side*.73,.32,0],materials.dark);
    }
    cylinder(root,.065,.025,[0,1.01,0],materials.dark);
    cylinder(device,.023,.64,[0,-.43,0],materials.steel);
    cylinder(device,.047,.12,[0,-.17,0],materials.steel);
    block(device,[.58,.035,.25],[0,-.17,0],materials.steel);
    block(device,[.55,.018,.23],[0,-.195,0],materials.dark);
    plateText(root,"风管剖视 · 探杆伸入气流",[0,.32,.50],1.45);
  } else if(kind==="immersion"){
    const cutaway=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,1.68,40,1,true,Math.PI*.15,Math.PI*1.48),materials.blue);
    cutaway.rotation.z=Math.PI/2;cutaway.position.y=.55;
    root.add(cutaway);
    for(const side of [-1,1])ring(root,.27,.022,[side*.84,.55,0],materials.steel,"x");
    cylinder(root,.061,.45,[0,.81,0],materials.steel);
    cylinder(root,.085,.08,[0,.87,0],materials.steel,"y",6);
    ring(root,.048,.011,[0,1.045,0],materials.dark);
    cylinder(device,.022,.70,[0,-.40,0],materials.steel);
    cylinder(device,.058,.11,[0,-.18,0],materials.steel,"y",6);
    plateText(root,"管道剖视 · 固定保护套管",[0,.23,.46],1.4);
  } else if(kind==="pressure"||kind==="wall"){
    block(root,[1.3,1.25,.07],[0,.91,-.23],kind==="wall"?materials.ivory:materials.steel);
    for(const side of [-1,1]){
      cylinder(root,.036,.10,[side*.27,seat[1],-.14],materials.dark,"z");
      block(device,[.14,.16,.04],[side*.27,0,.025],materials.steel);
    }
    block(root,[1.45,.08,.6],[0,.25,-.1],materials.dark);
    plateText(root,kind==="pressure"?(staticPressure?"管内静压   /   同一参考":"H 上游   /   L 下游"):"预埋底盒 · 低压端子",[0,.39,.06],1.1);
    if(kind==="pressure"){
      for(const [index,connection] of motion.profile.connections.entries()){
        cylinder(device,.028,.10,[connection.at[0],-.24,.08],materials.steel,"z");
        plateText(device,index===0?"H":"L",[connection.at[0],-.18,.15],.10,index===0?"#ab4b35":"#2f728a");
      }
    }
  } else if(kind==="float"){
    block(root,[1.35,.045,.88],[0,.40,-.17],materials.steel);
    block(root,[1.35,.43,.025],[0,.63,-.12],materials.glass);
    block(root,[1.35,.43,.025],[0,.63,-.61],materials.steel);
    for(const side of [-1,1])block(root,[.025,.43,.52],[side*.67,.63,-.36],materials.steel);
    block(device,[.54,.035,.35],[0,-.12,-.12],materials.steel);
    for(const depth of [-.06,-.19])block(device,[.08,.20,.025],[.21,-.18,depth],materials.steel);
    cylinder(device,.018,.40,[-.06,-.31,-.30],materials.steel);
    cylinder(device,.08,.12,[-.06,-.37,-.30],materials.ivory);
    ring(device,.082,.009,[-.06,-.37,-.30],materials.amber);
    plateText(root,"接水盘剖视 · 浮子留出行程",[0,.24,.37],1.5);
  }
  const screws=motion.profile.screws.map(position=>{
    const holder=new THREE.Group();
    holder.position.set(...position);
    device.add(holder);
    const orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...motion.profile.axis));
    holder.quaternion.copy(orientation);
    cylinder(holder,.018,.09,[0,-.025,0],materials.steel,"y",16);
    cylinder(holder,.037,.025,[0,.025,0],materials.steel,"y",20);
    block(holder,[.042,.007,.008],[0,.040,0],materials.dark,.001);
    return holder;
  });
  const toolPivot=new THREE.Group();
  const driver=new THREE.Group();
  toolPivot.add(driver);root.add(toolPivot);
  cylinder(driver,.014,.29,[0,.145,0],materials.steel);
  block(driver,[.023,.035,.007],[0,.010,0],materials.steel,.001);
  cylinder(driver,.063,.29,[0,.435,0],materials.amber);
  cylinder(driver,.069,.032,[0,.295,0],materials.dark);
  cylinder(driver,.055,.035,[0,.595,0],materials.dark);
  for(let ridgeIndex=0;ridgeIndex<7;ridgeIndex++)ring(driver,.061,.005,[0,.335+ridgeIndex*.032,0],materials.dark);
  const cables=motion.profile.connections.map((connection,index)=>{
    const plug=new THREE.Group();root.add(plug);
    const gripMaterial=new THREE.MeshStandardMaterial({color:connection.color,roughness:.75});
    cylinder(plug,.038,.12,[0,0,.06],gripMaterial,"z");
    cylinder(plug,.047,.037,[0,0,.015],materials.steel,"z");
    for(let ridgeIndex=0;ridgeIndex<4;ridgeIndex++)ring(plug,.039,.004,[0,0,.045+ridgeIndex*.016],materials.dark,"z");
    const cable=new THREE.Mesh(new THREE.BufferGeometry(),gripMaterial);
    cable.castShadow=true;root.add(cable);
    const endpoint=[1.55+index*.12,.16,-.65];
    block(root,[.16,.12,.11],endpoint,gripMaterial);
    return {plug,cable,endpoint,last:""};
  });
  const guideGeometry=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...seat),
    new THREE.Vector3(...seat.map((value,index)=>value+motion.profile.approach[index]))
  ]);
  const guide=new THREE.Line(guideGeometry,new THREE.LineDashedMaterial({color:"#2e9290",dashSize:.055,gapSize:.04,transparent:true,opacity:.75,depthTest:false}));
  guide.computeLineDistances();guide.renderOrder=10;root.add(guide);
  const targetRing=ring(root,.16,.008,seat,new THREE.MeshBasicMaterial({color:"#329b8c",transparent:true,opacity:.75,depthTest:false}),kind==="pressure"||kind==="wall"?"z":"y");
  targetRing.renderOrder=10;
  const hand=createInstallerHand();root.add(hand.group);
  const baseToolRotation=new THREE.Quaternion();
  const targetToolRotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...motion.profile.axis));
  const wirelessWaves=wireless?[0,1,2].map(index=>{
    const wave=new THREE.Mesh(new THREE.TorusGeometry(.24+index*.12,.008,6,32,1.3),new THREE.MeshBasicMaterial({color:"#439fa8",transparent:true,opacity:.6,depthWrite:false}));
    wave.position.set(.2,.2,.12);device.add(wave);return wave;
  }):[];
  let lastTime=-1;
  function update(state) {
    if(state.time===lastTime)return;
    lastTime=state.time;
    device.position.set(...state.part);
    wirelessWaves.forEach((wave,index)=>{wave.visible=state.time>=18;wave.material.opacity=.2+.35*(.5+.5*Math.sin(state.time*3-index));});
    hand.group.position.set(...state.hand);
    hand.group.rotation.set(0,0,0);
    hand.pose(state.grip,state.held!=="device");
    toolPivot.position.set(...state.tool);
    toolPivot.quaternion.copy(baseToolRotation).slerp(targetToolRotation,state.toolTilt);
    driver.rotation.y=state.turn;
    if(state.held==="tool"){
      hand.group.quaternion.copy(toolPivot.quaternion);
      hand.group.rotateY(state.turn);
    }
    screws.forEach((screw,index)=>{
      screw.position.set(...motion.profile.screws[index]);
      screw.position.addScaledVector(new THREE.Vector3(...motion.profile.axis),.04*(1-state.fixing[index]));
      screw.quaternion.copy(targetToolRotation);
      screw.rotateY(state.fixing[index]*Math.PI*4);
    });
    cables.forEach((entry,index)=>{
      const point=state.connectors[index].position;
      entry.plug.position.set(...point);
      const stamp=point.map(value=>value.toFixed(5)).join(",");
      if(entry.last!==stamp){
        const curve=new THREE.CatmullRomCurve3([
          new THREE.Vector3(point[0],point[1],point[2]+.13),
          new THREE.Vector3(point[0]+.12,Math.max(.18,point[1]-.3),point[2]+.38),
          new THREE.Vector3(1.60+index*.11,.18,.42),
          new THREE.Vector3(...entry.endpoint)
        ]);
        entry.cable.geometry.dispose();
        entry.cable.geometry=new THREE.TubeGeometry(curve,40,.012,7,false);
        entry.last=stamp;
      }
    });
    guide.visible=state.time>=3.9&&state.time<8;
    targetRing.visible=state.time<8.6;
  }
  function dispose() {
    const geometries=new Set();
    const surfaces=new Set();
    root.traverse(object=>{
      if(object.geometry)geometries.add(object.geometry);
      for(const surface of [].concat(object.material??[]))surfaces.add(surface);
    });
    geometries.forEach(geometry=>geometry.dispose());
    surfaces.forEach(surface=>{surface.map?.dispose();surface.dispose();});
    root.removeFromParent();
  }
  return {root,update,dispose};
}

export function createAssemblyStage(exhibit,panel,onReturn) {
  const controller=document.createElement("section");
  controller.className="assembly-controller";
  controller.hidden=true;
  controller.innerHTML='<div class="assembly-kicker">手部安装动画 · 放大节点</div><h3 data-assembly-title></h3><p data-assembly-description></p><div class="assembly-status" role="status"><i></i><span></span></div><div class="assembly-transport"><button type="button" data-assembly-play>暂停</button><button type="button" data-assembly-replay>↺ 重播</button><label>速度 <select aria-label="安装播放速度"><option value="0.5">0.5×</option><option value="1" selected>1×</option></select></label></div><label class="assembly-progress">安装进度 <output></output><input type="range" min="0" step="0.05" value="0" aria-label="安装动画进度"></label><div class="assembly-steps" role="group" aria-label="逐步查看安装动作"></div><p class="assembly-instruction" aria-live="polite"></p><button type="button" data-assembly-return>↙ 回到设备安装位置</button><small class="assembly-boundary">停机装配示意。底座、支架及管道已固定；图中只演示可手持部件。尺寸、接头和紧固要求按最终产品选型。</small>';
  panel.querySelector(".installation-intro").after(controller);
  const caption=document.createElement("div");
  caption.className="assembly-caption";caption.hidden=true;
  caption.innerHTML='<small>INSTALLATION IN MOTION</small><strong></strong><span></span>';
  document.body.append(caption);
  let motion=null;
  let rig=null;
  let playback={time:0,playing:false,speed:1};
  let savedWorldVisibility=true;
  let savedMotion=true;
  let savedView=null;
  let previousStep=-1;
  let previousStatus="";
  const progress=controller.querySelector("input");
  const playButton=controller.querySelector("[data-assembly-play]");
  const output=controller.querySelector("output");
  const status=controller.querySelector(".assembly-status span");
  function render() {
    if(!rig)return;
    const frame=motion.sample(playback.time);
    rig.update(frame);
    progress.value=String(frame.time);
    output.value=frame.time.toFixed(1)+" / "+motion.duration+" s";
    playButton.textContent=playback.playing?"Ⅱ 暂停":frame.time>=motion.duration?"▶ 再播放":"▶ 播放";
    const statusText=frame.status??(frame.complete?"安装完成 · 待现场校验":frame.connectors.every(entry=>entry.connected)?"连接完成":frame.secured?"已紧固 · 准备连接":frame.seated?"已落位 · 准备紧固":"未安装 · 手部操作");
    if(statusText!==previousStatus){
      status.textContent=statusText;
      controller.querySelector(".assembly-status").classList.toggle("is-complete",frame.complete);
      previousStatus=statusText;
    }
    if(previousStep!==frame.step){
      controller.querySelectorAll("[data-assembly-step]").forEach((button,index)=>button.setAttribute("aria-pressed",String(index===frame.step)));
      controller.querySelector(".assembly-instruction").textContent=motion.profile.notes[frame.step];
      caption.querySelector("strong").textContent=String(frame.step+1).padStart(2,"0")+" / "+motion.steps[frame.step].name;
      previousStep=frame.step;
    }
    caption.querySelector("span").textContent=frame.held==="device"?"握持零件 · 随手移动":frame.held==="tool"?"握持螺丝刀 · 接触紧固点":frame.held?.startsWith("connector-")?"握持接头 · 对准接口":frame.complete?"装配完成 · 可拖动旋转查看":"半透明手掌 · 拿取与释放";
  }
  function stop() {
    if(!rig)return;
    playback.playing=false;
    rig.dispose();rig=null;motion=null;
    exhibit.world.visible=savedWorldVisibility;
    exhibit.state.motion=savedMotion;
    controller.hidden=true;caption.hidden=true;
    document.body.classList.remove("assembly-active");
    if(savedView?.enabled)exhibit.camera.setViewOffset(savedView.fullWidth,savedView.fullHeight,savedView.offsetX,savedView.offsetY,savedView.width,savedView.height);
    else exhibit.camera.clearViewOffset();
    exhibit.camera.updateProjectionMatrix();
  }
  function start(kind,label) {
    stop();
    motion=createAssemblyMotion(kind);
    rig=createAssemblyRig(kind,motion);
    savedWorldVisibility=exhibit.world.visible;
    savedMotion=exhibit.state.motion;
    exhibit.state.motion=true;
    savedView=exhibit.camera.view?{...exhibit.camera.view}:null;
    exhibit.world.visible=false;
    exhibit.scene.add(rig.root);
    exhibit.setSection(Infinity);
    exhibit.setView([3.1,3.9,9.2],[.12,1.05,.15]);
    document.body.classList.add("assembly-active");
    controller.hidden=false;caption.hidden=false;
    controller.querySelector("[data-assembly-title]").textContent=label||motion.profile.name;
    controller.querySelector("[data-assembly-description]").textContent=motion.profile.action;
    controller.querySelector(".assembly-steps").innerHTML=motion.steps.map((step,index)=>'<button type="button" data-assembly-step="'+index+'" aria-pressed="false"><b>'+String(index+1).padStart(2,"0")+'</b>'+step.name+'</button>').join("");
    controller.querySelectorAll("[data-assembly-step]").forEach((button,index)=>button.addEventListener("click",()=>{playback.time=motion.steps[index].time;playback.playing=false;render();}));
    progress.max=String(motion.duration);
    playback={time:0,playing:!matchMedia("(prefers-reduced-motion: reduce)").matches,speed:Number(controller.querySelector("select").value)};
    previousStep=-1;previousStatus="";
    panel.scrollTop=0;
    render();
    playButton.focus({preventScroll:true});
  }
  playButton.addEventListener("click",()=>{
    if(playback.time>=motion.duration)playback.time=0;
    playback.playing=!playback.playing;render();
  });
  controller.querySelector("[data-assembly-replay]").addEventListener("click",()=>{playback.time=0;playback.playing=true;render();});
  controller.querySelector("select").addEventListener("change",event=>{playback.speed=Number(event.target.value);});
  progress.addEventListener("input",()=>{playback.time=Number(progress.value);playback.playing=false;render();});
  controller.querySelector("[data-assembly-return]").addEventListener("click",()=>{stop();onReturn();});
  const preventHiddenSceneSelection=event=>{if(rig)event.stopImmediatePropagation();};
  exhibit.renderer.domElement.addEventListener("click",preventHiddenSceneSelection,true);
  exhibit.renderer.domElement.addEventListener("dblclick",preventHiddenSceneSelection,true);
  exhibit.onBeforeFrame(delta=>{
    if(!rig)return;
    playback=advanceAssembly(playback,delta,motion.duration,document.hidden);
    render();
  });
  exhibit.onFrame(()=>{
    if(!rig)return;
    const canvas=exhibit.renderer.domElement;
    const width=canvas.clientWidth;
    const height=canvas.clientHeight;
    const narrow=width<700;
    const bounds=panel.getBoundingClientRect();
    exhibit.camera.setViewOffset(width,height,narrow?0:(bounds.width+36)/2,narrow?bounds.height/2:-20,width,height);
    exhibit.camera.updateProjectionMatrix();
  });
  return {start,stop,get active(){return Boolean(rig);}};
}
