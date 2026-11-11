import { makeSingleFloor, addRoofDeck, stripRoofPipes, addUpperFloor, addFloorLabels } from "./single-floor.js";
// 顶部大标题和日期（照 12 号分体机控制的云平台标题）
document.body.insertAdjacentHTML("beforeend", `<div class="hd"><span class="hd-num">13 · 风机控制</span><h1>风机智慧控制云平台</h1></div><div class="hd-date" data-hd-date></div>`);
{ const d = new Date(), el = document.querySelector("[data-hd-date]"); const tick = () => { const n = new Date(); el.textContent = `${n.getFullYear()}年${n.getMonth() + 1}月${n.getDate()}日 星期${"日一二三四五六"[n.getDay()]} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`; }; tick(); setInterval(tick, 20000); }
import { installAhuFeedback } from "./ahu-feedback.js";
import { buildTerminalScene } from "./scene-layout.js";
import { installConstruction } from "./construction.js";
import { installBuildingViews } from "./architecture.js";
import { createExhibit, ease } from "./kit/exhibit-kit.js";
import { THREE } from "./kit/equipment.js";
import { INITIAL, solve, advanceControl, resetTrips } from "./model.mjs";
import { reviewPanel } from "./engineering.js";
import "./engineering.css";
import "./presentation.css";
import "./vrf-panel.css"; // 右侧面板改成 11 号多联机的白色卡片样式
import { STORIES } from "./stories.mjs";
import { installBillingPanel } from "./billing-panel.js";
import { installEquipmentInspector } from "./kit/equipment-inspector.js";
import { cabinetAccess } from "./kit/cabinet-fitout.js";
import { installAirControl } from "./ventilation.js";
import { installTerminalGuide } from "./installation.js";
const MODES = [
  { id: 1, name: "组空通过回风温度 / CO2 浓度等传感器控制启停", targets: ["B"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"], short: "温度 / CO₂ 需求控制", rule: "回风温度与独立 CO₂ 测点触发需求；新风阀和排风通路需同时验证。800 ppm、26 ℃ 仅作教学设定。" },
  { id: 2, name: "组空简单通过温度干接点输出启停", targets: ["F"], products: ["F18G", "FQ22", "FQ23"], short: "温控器干接点控制", rule: "F18G 干接点提出运行需求，由本地联锁决定风机及水阀动作；温度控制不替代新风卫生要求。" },
  { id: 3, name: "组空本地闭环控制 + 云端", targets: ["B","D"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "FQ11","FQ71A", "温度传感器", "压力传感器"], short: "组空变频 + 本地闭环", rule: "本地控制负责风机、水阀与保护；云端用于设定和监视，断网后继续本地运行。" },
  { id: 4, name: "4G 空开 + 电量计量 + 云端定时", targets: ["B","F"], products: ["4G开关"], short: "定时供电与电量", rule: "演示 08:00–23:00 供电时段。分项电量需确认独立电能表或开关的计量资质。" },
  { id: 5, name: "门卡控制功能（干接点输入）", targets: ["B","C","F"], products: ["F18G", "FQ22", "FQ23"], short: "门卡联动", rule: "门卡提供占用信号；当前演示拔卡延时结束后的风机与水阀状态，实际延时按项目设置。" },
  { id: 6, name: "计费功能（时间型）", targets: ["B","C"], products: ["F18G", "电表"], short: "时间计费 · 示例", rule: "按运行反馈累计时长。滑杆为假设连续运行时长，示例单价 2.50 元/h；普通电表独立采集电量。" },
  { id: 7, name: "计费功能（能量型）", targets: ["B","C"], products: ["F18G", "电表", "FQ31", "FQ32", "温度传感器"], short: "冷量计费 · 输入待补", rule: "当前未配置流量计，仅有供回水温度，缺少计量输入，暂停冷量计费；普通电表计电量。" },
  { id: 8, name: "风盘脏堵检测", targets: ["B","F"], products: ["F18G", "压力传感器"], short: "滤网状态检测", rule: "运行反馈 + 风量 + 滤网前后压差用于检查滤网；仅出风温度偏热不能确诊脏堵。" },
];

const X = createExhibit({
  modes: MODES, state: structuredClone(INITIAL),
  view: { pos:[11,10.5,31], target:[-0.6,4.6,0.1] },
  inputs:[
    {type:"range",key:"people",label:"房间新风需求指数",min:0,max:200,step:10,unit:" / 200",only:[1,2,3]},
    {type:"range",key:"staticTarget",label:"送风静压目标",min:90,max:240,step:10,unit:" Pa",only:[3]},
    {type:"button",key:"cloud",label:"云端",on:"在线",off:"离线",only:[3]},
    {type:"range",key:"hour",label:"本地时间",min:0,max:23,unit:":00",only:[4]},
    {type:"toggles",key:"cards",labels:["301 门卡","302 门卡"],on:"插卡",off:"拔卡",only:[5,6,7]},
    {type:"toggles",key:"occupied",labels:["301 人在检测","302 人在检测"],on:"有人",off:"无人",only:[5]},
    {type:"range",key:"probeAngle",label:"室内探头朝向",min:-60,max:60,step:10,unit:"°",only:[5]},
    {type:"range",key:"hours",label:"假设运行时长",min:0,max:24,unit:" h",only:[6,7]},
    {type:"range",key:"filter",label:"301 滤网阻塞",min:0,max:100,step:5,unit:"%",only:[8]},
    {type:"range",key:"filter3",label:"302 滤网阻塞",min:0,max:100,step:5,unit:"%",only:[8]},
    {type:"range",key:"setpoint2",label:"301 温控设定",min:20,max:28,step:1,unit:" ℃",only:[5]},
    {type:"range",key:"setpoint3",label:"302 温控设定",min:20,max:28,step:1,unit:" ℃",only:[5]},
    {type:"button",key:"fanEnabled",label:"客房风机",on:"允许",off:"停止",only:[8]}
  ],
  legend:["供水","回水",["室外新风","#16a885"],["送风","#318bdf"],["回风","#d3a548"],["排风","#cf7356"],"冷凝水"],
  solve
});
const {onFrame}=X;
const FLOORS=[0,3.3,6.6];
const {architecture,A,CAB,ROOMS,ROOM_CABINETS,maintenanceRooms,ahuRoom,ahuAccess,ahuValve,roomAccessories,roomZones,meterGroups,panSensors,panWater,linkageMarkers}=buildTerminalScene(X);

// ---------- 动画 ----------
let storyCardRemoved = false;
const filterDust = [INITIAL.filter / 100,INITIAL.filter3 / 100];
const filterMaterials = [[],[]];
const dustColor = new THREE.Color("#665841");
ROOMS.forEach(({f},index)=>f.detail.ready.then(()=>{
  f.detail.parts.filter(part=>part.userData.role==="filter").forEach(part=>{
    for(const material of Array.isArray(part.material)?part.material:[part.material]) filterMaterials[index].push({material,clean:material.color.clone()});
  });
}));
onFrame((dt, r, st, transitionDt) => {
  filterMaterials.forEach((materials,index)=>{
    filterDust[index]=ease(filterDust[index],r.roomFilters[index]/100,transitionDt,.8);
    materials.forEach(({material,clean})=>material.color.copy(clean).lerp(dustColor,filterDust[index]));
  });
  A.detail.spin(dt*r.fan, r.ahuOn);
  ROOMS.forEach(({ f, card }, i) => {
    const on = r.rooms[i];
    f.air(transitionDt, r.airRatio[i]);
    f.detail.spin(dt, on);
    f.led.material.emissiveIntensity = on ? 2 : 0;
    f.tagObj.element.classList.toggle("tag-alarm", r.dirtyRooms[i] || r.panTrips[i]);
    card.visible = st.cards[i] && !(i===0 && storyCardRemoved);
  });
});
// 运行时彩色、停止时灰黑；停机的组空 / 风盘支路（电动阀关）没有水流
X.flowing("ahu", (r) => r.valve>0);
[0, 1].forEach((i) => X.flowing(`r${i}`, (r) => r.rooms[i]));
X.running(A.g, (r) => r.ahuOn);
ROOMS.forEach(({ f }, i) => X.running(f.g, (r) => r.rooms[i]));


X.flowing("ahuDrain",result=>result.ahuOn);
onFrame((delta,result,state,transitionDt)=>{
  meterGroups.forEach(group=>{group.visible=true;});
  ahuValve.pointer.rotation.y = ease(ahuValve.pointer.rotation.y,(1-result.valve)*Math.PI/2,transitionDt,0.5);
  panSensors.forEach((sensor,index)=>sensor.level(result.panHighByRoom[index]));
  panWater.forEach((water,index)=>{water.visible=result.panHighByRoom[index];});
  linkageMarkers.forEach((update,index)=>update(state.mode<=3&&result.linkageStage===index+1,result.alarm));
  roomAccessories.forEach((motor,index)=>{motor.pointer.rotation.y=ease(motor.pointer.rotation.y,result.rooms[index]?0:Math.PI/2,transitionDt,0.5);});
});
reviewPanel(X,{
  stories:STORIES,
  onManual:()=>{storyCardRemoved=false;},
  number:"13",modes:MODES,initial:INITIAL,section:true,
  preserveState:['condensateLatched','condensateLatched3','sequenceFault'],
  events:[
    {id:"normal",name:"正常运行"},
    {id:"cloud",name:"云端断网 · 本地自治",mode:3},
    {id:"damper",name:"新风阀无到位 · 禁止启动",mode:1},
    {id:"ea-damper",name:"排风阀无到位 · 禁止启动",mode:1},
    {id:"return-damper",name:"再循环阀无到位 · 禁止启动",mode:1},
    {id:"inlet-damper",name:"机组进风阀不到位",mode:3},
    {id:"outlet-damper",name:"机组出风阀不到位",mode:3},
    {id:"vfd-fault",name:"组空变频器故障",mode:3},
    {id:"bluetooth",name:"蓝牙温度信号中断",mode:3},
    {id:"exhaust-fault",name:"排风机无运行证明",mode:3},
    {id:"airflow-sensor",name:"风量测量失效 · 保守运行",mode:3},
    {id:"fan-fault",name:"AHU 指令开 · 反馈停",mode:3},
    {id:"dirty-filter",name:"滤网阻塞 · 多信号检查",mode:8,state:{filter:85}},
    {id:"dirty-filter3",name:"302 滤网阻塞 · 独立检查",mode:8,state:{filter3:85}},
    {id:"warm-water",name:"出风偏热 · 供水异常",mode:8,state:{filter:20}},
    {id:"condensate",name:"FCU-301 冷凝水高液位",mode:5},
    {id:"condensate3",name:"FCU-302 冷凝水高液位",mode:5,state:{cards:[true,true]}},
    {id:"drained",name:"排水恢复 · 等待人工复位",mode:5},
    {id:"sensor",name:"测量信号失效",mode:8}
  ],
  views:[
    {id:"overview",name:"整楼",position:[-23,15,29],target:[-0.6,4.6,0],title:"1F 组空 → 2F 房间新风",description:"1F 开放机电空间内的组合式空调箱通过立管服务 2F 两房；2F 两房仅由组空送回风；3F 两房各设一台风盘和独立温控、人体检测。",checks:["CO₂ 与回风温度测点分离","空气路径与水系统同时讲解","冷量、耗电与运行时长分开表达"],source:"GB 50243-2016；GB 55015-2021 适用计量要求"},
    {id:"ahu",name:"空气路径",position:[10,8.5,24],target:[-.6,3.1,.1],title:"AHU · 新风、送风、回风、排风",description:"新风与再循环回风混合，经处理沿边立管送至 2F 两间房，二层回风再返回一层；独立排风机排出等量室外新风。组空两端各设调节风阀和静压测点；两套风量测站独立显示实测风量。",checks:["新排风量跟随需求，分别采集反馈","五只风阀与送排风运行证明共同许可","静压调风机、送风温度调水阀；断网保留本地控制"],source:"教学模型：6000 m³/h 满速送风；通风量、测站直管段与风口间距需工程复核"},
    {id:"fcu",name:"FCU 样板",position:[.6,10.8,3.4],target:[-3.05,9.2,-2.25],title:"FCU-301 · 吊顶安装节点",description:"3F 两房各设风盘；左侧设备间设水阀、过滤器和供回水温度探头。房间侧墙设旋转温湿度探头，天花板设人在检测；风盘保留差压、风速及溢水保护。",checks:["吊杆独立承重，检修口不代替设备支承","冷凝水坡向、连续保温与通水试验","滤网压差结合风机和风量，停机不判脏堵"],source:"GB 50243-2016 §7.3.9、§10.3.7"},
    {id:"meter",name:"维护间计量",position:[-12,12.2,6.4],target:[-6.25,8.4,-1.5],title:"3F · 水温监测与电量采集",description:"两房供回水温度独立采集。已移除流量计；普通电表计电量，缺少流量输入时不输出有效冷量费用。",checks:["水温探头留检修与保温空间","阀门位于左侧设备间","未配置流量计，暂停冷量计费"],source:"计量边界：设备资料和适用计量标准待确认",mode:7}
  ],
  onView:view=>{document.body.dataset.buildingView=view==="ahu"?"air":"rooms";architecture.setInteriorCutaway(view!=="overview");ahuRoom.setCutaway(view==="ahu"||view==="overview");maintenanceRooms.forEach(room=>room.setCutaway(false));architecture.backWall.visible=view!=="ahu";architecture.leftWall.visible=view!=="ahu";X.setSection(view==="overview"?Infinity:view==="ahu"?6.38:9.64);A.detail.xray(view==="ahu");ahuAccess.visible=false;ROOMS.forEach(({f},index)=>{f.detail.reveal(index===0&&view==="fcu");f.ceiling.visible=view!=="fcu";});roomZones.forEach((shape,index)=>shape.visible=index===0&&(view==="fcu"||view==="meter"));},
  onStory:(story,step)=>{
    const airStory=story.mode<=3;
    document.body.dataset.buildingView=airStory?"air":"rooms";architecture.setInteriorCutaway(!airStory);
    ahuRoom.setCutaway(airStory);
    maintenanceRooms.forEach(room=>room.setCutaway(false));
    architecture.backWall.visible=!airStory&&!["filter","pan-trip"].includes(story.id);
    architecture.leftWall.visible=!airStory;
    A.detail.xray(airStory);
    storyCardRemoved=Boolean(step?.cardRemoved);
    ahuAccess.visible=false;
    roomZones.forEach(shape=>{shape.visible=false;});
    ROOMS[0].f.detail.reveal(["filter","pan-trip"].includes(story.id)&&Boolean(step?.reveal));
    ROOMS[1].f.detail.xray(story.id==="pan-trip-3f");
    ROOMS[1].f.ceiling.visible=story.id!=="pan-trip-3f";
    if(!step){
      filterMaterials.forEach((materials,index)=>{
        filterDust[index]=[X.state.filter,X.state.filter3][index]/100;
        materials.forEach(({material,clean})=>material.color.copy(clean).lerp(dustColor,filterDust[index]));
      });
      const baseline=solve(X.state);
      ROOMS.forEach(({f},index)=>f.air(100,baseline.airRatio[index]));
    }
  },
  boundary:"交互值均为假设工况。时长和电量由当前状态持续假设时长演算；冷量因缺少流量输入暂停计费，不是真实采集或账单；风盘门卡演示为延时结束状态。水封、检修尺寸和控制阈值按项目与厂家资料复核。"
});
installBillingPanel(X);
installEquipmentInspector(X, "fcu");
cabinetAccess(X,[[CAB,"空调控制柜 · 柜内细节",3.02],...ROOM_CABINETS.map((roomCabinet,index)=>[roomCabinet,`${index+2}F 配电与状态采集箱`,[6.34,9.64][index]])]);
installAirControl(X);
installAhuFeedback(X);
for(const index of [0,1]) {
  const resetTripButton=document.createElement('button');
  resetTripButton.type='button';
  resetTripButton.className='equipment-open';
  resetTripButton.textContent=`${301+index} 房液位恢复后 · 复位联锁`;
  resetTripButton.addEventListener('click',()=>{document.dispatchEvent(new Event('inspect-cabinet'));resetTrips(X.state,index);});
  document.querySelector('[data-panel]').insertBefore(resetTripButton,document.querySelector('.presentation-details'));
  X.onFrame((delta,result)=>{resetTripButton.hidden=!result.panTrips[index];resetTripButton.disabled=result.panHighByRoom[index];});
}
installTerminalGuide(X,{architecture,ahu:A,rooms:ROOMS,zones:roomZones,ahuAccess,maintenanceRooms,ahuRoom});
X.onBeforeFrame((delta,state)=>advanceControl(state,delta));
makeSingleFloor(X.world); // 改成一层、组空上屋面
addRoofDeck(X.world);
addUpperFloor(X.world); // 组空所在层改为 1F、2F 之间的夹层，上面加 2F
addFloorLabels(X);
stripRoofPipes(X.world); // 屋面去掉黄色回水管、白色冷凝水管
CAB.g.removeFromParent(); // 去掉屋面上的控制柜
X.start();
// 风机相关的方案（组空需求启停、组空变频闭环）保持醒目；风盘、门卡、计费、冷凝水等其他空调方案弱化显示
const FAN_MODES = [1, 3];
document.querySelectorAll("[data-modes] .mode").forEach((b) => { if (!FAN_MODES.includes(Number(b.dataset.mode))) b.dataset.weak = ""; });
installBuildingViews(X,architecture,{floors:FLOORS,roof:9.9,kind:"terminal"});
installConstruction(X,architecture,{kind:"terminal",floors:FLOORS,roof:9.9,cabinets:{floor:ROOM_CABINETS,air:CAB},onSelect(node){ahuRoom.setCutaway(true);ahuAccess.visible=false;roomZones.forEach(zone=>{zone.visible=false;});ROOMS.forEach(({f})=>{f.detail.xray(false);f.ceiling.visible=true;});}});
// ---------- 画面主次：墙、楼板、家具弱化成浅灰半透明；组空、风管、水管、风盘、阀门、传感器等空调设备加亮 ----------
// 模型是异步加载的，每秒扫一遍新出现的网格；材质先克隆再改，不影响共用的缓存材质
{
  const GREY = new THREE.Color("#e9edf1"), _c = new THREE.Color();
  const inBuilding = (o) => { for (let n = o; n; n = n.parent) if (n.name === "coordinated-building") return true; return false; };
  const tune = () => {
    X.world.traverse((o) => {
      if (!o.isMesh || o.userData.tuned || !o.material) return;
      o.userData.tuned = true;
      const list = [].concat(o.material);
      if (inBuilding(o)) {
        o.material = list.map((m) => { const c = m.clone(); c.color?.lerp(GREY, 0.6); c.transparent = true; c.opacity = Math.min(c.opacity ?? 1, 0.22); c.depthWrite = false; return c; });
        if (!Array.isArray(list) || list.length === 1) o.material = o.material[0];
        o.castShadow = false;
        return;
      }
      if (o.geometry?.boundingSphere === null) o.geometry.computeBoundingSphere?.();
      if ((o.geometry?.boundingSphere?.radius ?? 0) > 12) return; // 地面等大面不处理
      o.material = list.map((m) => {
        if (!m.isMeshStandardMaterial || m.transparent) return m;
        const c = m.clone();
        c.color.getHSL(_hsl); c.color.setHSL(_hsl.h, Math.min(1, _hsl.s * 1.35 + 0.05), _hsl.l);
        c.emissive.copy(c.color).multiplyScalar(0.18); c.emissiveIntensity = 1;
        return c;
      });
      if (list.length === 1) o.material = o.material[0];
    });
  };
  const _hsl = {};
  let t = 0;
  X.onFrame((dt) => { if ((t -= dt) <= 0) { t = 1; tune(); } });
}
// ---------- 右侧面板顶部：场景切换（多场景模式，方案名读矩阵 data/scenarios.json 的「风机控制」） ----------
import SCENARIOS from "../../data/scenarios.json";
{
  const list = (SCENARIOS.find((s) => s.name === "风机控制")?.solutions ?? []).slice(0, 3); // 04 风量、风压不足报警已删掉（报警内容以后并进 01 / 03）
  const head = document.querySelector(".presentation-head");
  head?.insertAdjacentHTML("afterend", `<section class="scene-switch" aria-label="场景切换"><h3>场景切换</h3><div>${list.map((s, i) => `<button type="button" data-scene="${i}" aria-pressed="${i === 0}" ><span>0${i + 1}</span>${s.name}</button>`).join("")}</div></section>`);
}
// ---------- 场景切换：01 用上面的空调系统模型；02 换成独立的工厂模型（factory-scene.js） ----------
import { buildFactoryScene } from "./factory-scene.js";
{
  const factory = buildFactoryScene(X);
  let current = 0;
  const panel = document.querySelector("[data-panel]");
  const keep = (el) => el.matches(".presentation-head,.scene-switch,.factory-card");
  const worldLabels = (show) => X.world.traverse((o) => { if (o.isCSS2DObject) o.element.style.display = show ? "" : "none"; });
  function switchScene(i) {
    if (i === current) return;
    current = i;
    const two = i === 1;
    document.querySelectorAll("[data-scene]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.scene) === i)));
    [...panel.children].forEach((el) => { if (!keep(el)) el.style.display = two ? "none" : ""; });
    document.querySelector(".building-navigation")?.style.setProperty("display", two ? "none" : "");
    X.world.visible = !two;
    worldLabels(!two);
    factory.show(two);
    window.__sceneSwitchHook?.(i);
    if (!two) document.querySelector('[data-building-view="2"]')?.click();
  }
  document.querySelector(".scene-switch")?.addEventListener("click", (e) => { const b = e.target.closest("[data-scene]"); if (b && !b.disabled) switchScene(Number(b.dataset.scene)); });
  X.onFrame(() => { if (current === 1 && X.world.visible) X.world.visible = false; }); // 其他代码会把 world 重新设为可见
  const sq = Number(new URLSearchParams(location.search).get("scene"));
  if (sq >= 2 && sq <= 3) setTimeout(() => switchScene(sq - 1), 300);
}
// 原 3F 的配对水温计（paired-water-temperature-301/302）会被产品装卸动画抬到 2F 上空，这一版用不到，直接去掉
X.onFrame(() => { for (const n of ["paired-water-temperature-301", "paired-water-temperature-302"]) X.world.getObjectByName(n)?.removeFromParent(); });
// ---------- 场景 01：正压 / 负压恒压差控制（两只压力传感器 + 只调一侧风机 + 播放动画） ----------
import { installPressureControl } from "./pressure-control.js";
const PC = installPressureControl(X, { cab: ROOM_CABINETS[0] }); // 1F 电表柜搬到夹层组空旁，柜里加 FQ22
// ---------- 场景 03：变风量 / 定风量（FQ22 采集、FQ11 调节，目标室内温度） ----------
import { installVavCav } from "./vav-cav.js";
const VAV = installVavCav(X, PC, { valve: ahuValve });
window.__sceneSwitchHook = (i) => { PC.card.hidden = i !== 0; if (i !== 0) PC.stopDemo(); VAV.show(i === 2); document.body.classList.toggle("scene-03", i === 2); };

// ---------- 播放动画时只留当前动画相关的标签 ----------
// 正负压动画：两只压差变送器、排风出口、房间、门、风机浮标、FQ31 / 变频器；变风量 / 定风量：室温、组空风机、电动阀。
// 原来场景里的其他标签（风阀、测站、蓝牙温度等）一律藏起来；动画停了恢复原样。
{
  const KEEP = {
    pc: ["pc-out", "pc-in", "pc-ex", "pc-room", "pc-door", "pc-fan", "pc-fq", "pc-vfd"],
    vav: ["vc-room", "vc-ahu", "vc-valve", "vc-people"],
  };
  const OURS = /^(pc|vc)-/;
  let last = null;
  X.onFrame(() => {
    const mode = PC.S.demo ? "pc" : VAV.playing() ? "vav" : null;
    if (mode !== last) { last = mode; if (!mode) X.setLabelFilter(null); }
    const gauge = document.querySelector(".pc-gauge");
    if (gauge && mode === "vav") gauge.hidden = true;
    if (!mode) return;
    X.setLabelFilter(() => false); // 场景原有的标签全部藏起来
    X.scene.traverse((o) => {
      if (!o.isCSS2DObject || !o.visible) return;
      const cls = [...o.element.classList];
      if (cls.some((c) => OURS.test(c)) && !cls.some((c) => KEEP[mode].includes(c))) o.visible = false;
    });
  });
}
