import { installConstruction } from "./construction.js";
import { installResidentialEquipment } from "./residential-equipment.js";
import { installBuildingViews } from "./architecture.js";
import { createExhibit, ease } from "./kit/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, CABLE, building, chiller, pump, coolingTower, officeDesk, ceilingFcu, pipeSensor, tee, pipe, block, cyl, label, box, mat, THREE } from "./kit/equipment.js";
import { INITIAL, solve, advanceControl } from "./model.mjs";
import { towerBranches } from "./tower-piping.mjs";
import { installOperatorPanel } from "./operator-panel.js";
import { installProductSchedule } from "./product-schedule.js";
import { reviewPanel, manualValve, zone, support, staticLine, nodeLabel } from "./engineering.js";
import "./engineering.css";
import "./presentation.css";
import "./tower-dashboard.css";
import { STORIES } from "./stories.mjs";
import { installEquipmentInspector } from "./kit/equipment-inspector.js";
import { fitCabinet, cabinetAccess } from "./kit/cabinet-fitout.js";
import { detailedValveBody, detailedActuator } from "./kit/detailed-equipment.js";
import { sensorAsset, signalCable } from "./kit/sensors.js";
import { terminalBranch } from "./terminal-piping.mjs";
import { installRoomControls } from "./room-controls.js";
import { flowArrows, towerMotionIndicators } from "./flow-visuals.js";
import { installTowerDashboard } from "./tower-dashboard.js";

const MODES = [
  { id: 1, name: "室外温湿度 + 冷却回水温度控制风机启停", short: "温湿度与水温 · 分级启停", targets: ["B","C","F"], products: ["FQ24","FQ31","FQ32","FQ22","FQ23","4G温湿度","温度传感器"], rule: "温湿度测量 → 估算湿球 → 水温目标 → 风机分级。停风机与水路隔离独立；阈值为教学假设。" },
  { id: 2, name: "天气预报 + 冷却回水温度控制风机启停", short: "天气预报 · 前馈演示", targets: ["F"], products: ["FQ24","FQ31","FQ32","FQ22","FQ23","温度传感器"], rule: "用假设的一小时后天气辅助控制，水温反馈仍保留。这里没有连接气象服务，也不把预报当作实测。" },
  { id: 3, name: "风机启停 + 变频控制", short: "风机变频 · 群塔协同", targets: ["B","C","F"], products: ["FQ24","FQ31","FQ32","FQ22","FQ23","4G温湿度","变频器","温度传感器"], rule: "支路可用时调节风机频率，分别展示指令和运行反馈。最低频率和主机冷凝条件需设备厂家确认。" },
  { id: 4, name: "末端需求 + 主机 + 泵塔协同", short: "扩展 · 末端到塔群联动", targets: ["B","C","F"], products: ["FQ24","FQ31","FQ32","FQ22","FQ23","FQ12","W01G","F18G","4G温湿度","变频器","温度传感器"], rule: "房间需求汇总 → 冷冻水压差与主机负荷 → 排热需求 → 塔数及频率。系统目标是总用电降低，并保留舒适、除湿和厂家边界。" }
];
MODES.forEach(mode => { for (const product of ["FQ11", "F18G"]) if (!mode.products.includes(product)) mode.products.push(product); });
const X = createExhibit({
  modes: MODES, state: structuredClone(INITIAL),
  view: { pos: [29,22,36], target: [-0.4,6.8,-0.6] },
  inputs: [
    { type: "range", key: "dry", label: "干球温度", min: 24, max: 36, unit: " ℃" },
    { type: "range", key: "humidity", label: "相对湿度", min: 35, max: 85, step: 5, unit: "%" },
    { type: "range", key: "load", label: "冷量负荷", min: 30, max: 100, step: 5, unit: "%" },
    { type: "range", key: "waterFeedback", label: "回塔水温反馈 · 模拟", min: 29, max: 36, step: .5, unit: " ℃", only:[1,2] },
    { type: "range", key: "forecastDry", label: "1h 预报干球 · 假设", min: 24, max: 40, unit: " ℃", only:[2] },
    { type: "toggles", key: "rooms", labels: ["1F 温控器", "2F 温控器"], on: "开启", off: "关闭", only: [4] },
    { type: "button", key: "dehumidify", label: "除湿约束", on: "保留低水温", off: "允许水温重设", only: [4] }
  ],
  legend: [["出塔冷却水","#1fb5a8"],["回塔冷却水","#7a5af0"],["补水","#3b96bc"],["检修范围","#d59a39"]],
  solve
});
const { world, piece, tag, din, cabinet, focusable, onFrame } = X;
X.onBeforeFrame(delta => advanceControl(X.state, delta));

const FLOORS = [4.25, 7.55];
const ROOF = 10.85;
const architecture=building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF,kind:"tower" });
[["B1 · 制冷机房", 0], ["1F · 两间客房", FLOORS[0]], ["2F · 两间客房", FLOORS[1]], ["屋面 · 冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));

const R = 0.075;

// ---------- 屋面三台冷却塔 ----------
const TX = [-3.6, -1.0, 1.6];
const TOWERS = TX.map((x, i) => {
  block(world, [x - 1.1, ROOF, -2.5], [x + 1.1, ROOF + 0.16, -0.3], MAT.conc);
  const t = coolingTower(world, [x, ROOF + 0.16, -1.4]);
  t.tagObj = tag(t.g, `${i + 1}# 冷却塔 <b data-screen="t${i}">停</b>`, [0, 3.3, 0], "tag tag-main");
  focusable(t.g, { dir: [0.4, 0.55, 1], dist: 5.5, tag: t.tagObj });
  return t;
});
// 回塔（主机 → 塔顶布水）：屋面集管在塔前上方
const HR = ROOF + 2.75;
const inletLayouts = TOWERS.map((tower, index) => towerBranches(TX[index], HR, tower.inlets));
pipe(world, [[5.6,3.1,-.4],[5.6,HR,-.4],[5.6,HR,.95],[TX[0],HR,.95]],R,COOL_R);
TOWERS.forEach((tower, index) => {
  const layout = inletLayouts[index];
  pipe(world, layout.stem, R, COOL_R, { circuit: `t${index}`, gaps: [{ at: layout.inletValve, length: 0.6 }] });
  layout.branches.forEach(branch => pipe(world, branch, 0.053, COOL_R, { circuit: `t${index}` }));
  flowArrows(X, layout.stem, R, result => result.water[index] ? result.valvePositions[index] : 0);
  layout.branches.forEach(branch => flowArrows(X, branch, .053, result => result.water[index] ? result.valvePositions[index] : 0));
  tee(world, layout.split, COOL_R, R);
  if (index < 2) tee(world, [TX[index], HR, 0.95], COOL_R, R);
  tag(tower.g, '阀后分流 → 左 / 右布水槽', [0, 2.55, 1.35], "tag tag-near");
});
// 出塔（集水盘 → 冷却泵）
const OY = TOWERS[0].outlet[1], OZ = TOWERS[0].outlet[2] + 1.1;
TOWERS.forEach((t, i) => (pipe(world, [t.outlet, [t.outlet[0], OY, OZ]], R, COOL_S, { circuit: `t${i}`, gaps:[{at:[t.outlet[0],OY,t.outlet[2]+.55],length:.6}] }), i ? tee(world, [t.outlet[0], OY, OZ], COOL_S, R) : null));
label(world, "冷却水下行立管", [5.3, 6, OZ], "tag tag-dim");
label(world, "冷却水上行立管", [5.6,6,-.4], "tag tag-dim");

// 4G 温湿度计：屋面立杆上
{
  const g = new THREE.Group();
  world.add(g);
  g.position.set(5.8, ROOF, -3.9);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  sensorAsset(g,"weather",[0,1.35,.15],{scale:1.7});
  signalCable(g,[[0,1.36,.17],[.05,1.2,0],[.05,.1,0]]);
  g.userData.tag = tag(g, `T/RH 实测 → 湿球计算 <b data-screen="wb"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}
// 天气预报卡（方案 2）
const fcTag = tag(world, `☁ 天气预报 <b data-screen="fc"></b>`, [5.8, ROOF + 2.4, -3.9]);

// ---------- B1：一台水冷主机、一台冷却泵 ----------
block(world, [-4.0, 0, -1.9], [-0.6, 0.15, -0.3], MAT.conc);
const CHL = chiller(world, [-2.3, 0.15, -1.1]);
CHL.tagObj = tag(CHL.g, '水冷主机 <b data-screen="chillerPermit"></b>', [0, 1.9, 0], "tag tag-main");
focusable(CHL.g, { dir: [0.5, 0.4, 1], dist: 5, tag: CHL.tagObj });
tag(CHL.g, '<b data-screen="plantDemand"></b>', [0, 2.2, 0], "tag tag-main");
const CWP = pump(world, [2.7, 0, -1.7]);
tag(CWP.g, '冷却泵 <b data-screen="pumpProof"></b>', [0, 0.95, 0], "tag tag-near");
const P = CHL.ports;
// 泵出水 → 主机冷凝器进口；冷凝器出水 → 上行立管
pipe(world, [CWP.outlet, [CWP.outlet[0], 2.3, CWP.outlet[2]], [-4.55, 2.3, CWP.outlet[2]], [-4.55, P.condIn[1], CWP.outlet[2]], [-4.55, P.condIn[1], P.condIn[2]], P.condIn], R, COOL_S);
pipe(world,[P.condOut,[-4.7,P.condOut[1],P.condOut[2]],[-4.7,3.1,P.condOut[2]],[-4.7,3.1,-.4],[5.6,3.1,-.4]],R,COOL_R);
// 出塔集水管 → 下行立管 → 冷却泵
pipe(world, [[TX[0], OY, OZ], [5.3, OY, OZ], [5.3, CWP.inlet[1], OZ], [5.3, CWP.inlet[1], CWP.inlet[2]], CWP.inlet], R, COOL_S);
// 冷冻水完整环路：主机蒸发器 → 供水立管 → 1F、2F 风机盘管 → 回水立管 → 冷冻泵 → 主机
const CHW = pump(world, [2.4, 0, 1.2], { length: 1.3 });
tag(CHW.g, '冷冻泵 <b data-screen="chilledPump"></b>', [0, 0.85, 0], "tag tag-main");
pipe(world, [P.evapOut, [-4.9, P.evapOut[1], P.evapOut[2]], [-4.9, 3.4, P.evapOut[2]], [-4.9, 3.4, 1.6], [4.3, 3.4, 1.6], [4.3, FLOORS[1] + 2.66, 1.6]], R, SUP, {circuit:"chilled"});
pipe(world, [[4.6, FLOORS[1] + 2.56, 1.2], [4.6, CHW.inlet[1], 1.2], CHW.inlet], R, RET, {circuit:"chilled"});
pipe(world, [CHW.outlet, [CHW.outlet[0], 2.2, CHW.outlet[2]], [-4.55, 2.2, CHW.outlet[2]], [-4.55, P.evapIn[1], CHW.outlet[2]], [-4.55, P.evapIn[1], P.evapIn[2]], P.evapIn], R, RET, {circuit:"chilled"});
label(world, "冷冻水供 / 回水立管", [4.45, 2.6, 1.4], "tag tag-dim");
const FCU_VALVES = [];
const FCU_AIR = FLOORS.map((y, i) => {
  const f = ceilingFcu(world, [.45, y, -2.65]);
  f.led.material.emissiveIntensity = 2;
  const branch = terminalBranch(y, f.supPort, f.retPort);
  pipe(world, branch.supply, .022, SUP, {circuit:`room${i}`,gaps:[{at:branch.valve,length:.14}]});
  pipe(world, branch.return, .022, RET, {circuit:`room${i}`});
  flowArrows(X, branch.supply, .025, result => result.rooms[i]);
  flowArrows(X, branch.return, .025, result => result.rooms[i]);
  const terminalValve = detailedValveBody(world, branch.valve, {r:.022,along:"x",length:.14});
  FCU_VALVES.push(detailedActuator(world, terminalValve));
  tag(f.g, `${i+1}F 风盘 <b data-screen="room${i}"></b>`, [0,.7,0], "tag tag-main");
  if (i === 0) (tee(world, [4.3, y + 2.66, 1.6], SUP, R), tee(world, [4.6, y + 2.56, 1.2], RET, R));
  const air = X.airFlow(f.outlet);
  return (delta, running) => { air(delta, running); f.detail.spin(delta, running); f.led.material.emissiveIntensity = running ? 2 : 0; };
});
// 出塔水温传感器（下行立管底部）
{
  const g = new THREE.Group();
  world.add(g);
  g.position.set(TX[0], OY+R, TOWERS[0].outlet[2]+.14);
  sensorAsset(g,"immersion",[0,0,0]);
  g.userData.tag = tag(g, `TT-OUT1 · 出塔阀前水温 <b data-screen="tout"></b>`, [-0.3, 0.35, 0]);
  focusable(g, { dir: [-0.6, 0.3, 1], dist: 1.4, tag: g.userData.tag });
}

// ---------- 屋面控制柜：风机变频器 + 导轨控制器 ----------
const CAB = cabinet({ at: [5.35, ROOF + 0.5, 2.6], w: 1.5, h: 1.4, d: 0.4, stand: 0.5, plate: ["冷却塔群控", "控制柜"], fly:true, fitout:true, operatorPanel:true });
const cabinetInterior = fitCabinet(CAB,"tower");
CAB.products.add("FQ11");
tag(CAB.g,'塔风机变频器 <b data-screen="vfd0"></b> / <b data-screen="vfd1"></b> / <b data-screen="vfd2"></b>',[0,1.65,.2],"tag tag-near");
pipe(world, [[5.35,ROOF+.5,2.8],[5.35,ROOF+.06,2.8],[5.35,ROOF+.06,3.3],[TX[2],ROOF+.06,3.3],[TX[2],ROOF+.06,-2.35]], 0.02, CABLE);

// ---------- 动画 ----------
const v = TOWERS.map(() => 0);
onFrame((dt, r, st) => {
  FCU_AIR.forEach((air, index) => {
    air(dt * (r.rooms[index] ? .4 + .6 * r.load : 1), r.rooms[index]);
    FCU_VALVES[index].pointer.rotation.y = r.rooms[index] ? 0 : Math.PI / 2;
  });
  TOWERS.forEach((t, i) => ((v[i] = r.speeds[i] * 10), (t.rotor.rotation.y += v[i] * dt)));
  fcTag.userData.hidden = st.mode !== 2;
});
TOWERS.forEach((tower, index) => X.flowing(`t${index}`, result => result.water[index]));
X.running(CHL.g, result => result.chillerOn, { on: "#35b56e" });
X.running(CWP.g, result => result.pumpOn, { on: "#2f6fd8" });
X.running(CHW.g, result => result.chillerOn, { on: "#2f6fd8" });
X.flowing("main", result => result.flowProven);
X.flowing("chilled", result => result.chillerOn);
FLOORS.forEach((floor, index) => X.flowing(`room${index}`, result => result.rooms[index]));

const nodeGroup = new THREE.Group();
world.add(nodeGroup);
const basinWater = [];
TOWERS.forEach(tower => tower.g.traverse(object => {
  if (object.isMesh && object.material.color?.getHexString() === "5b8fa0") basinWater.push({object,height:object.position.y});
}));
const gauges = [];
const isolationHandles = [];
const isolationBodies = [];
const isolationOpenings = [1,1,1];
TOWERS.forEach((tower,index) => {
  const towerX = TX[index];
  const levelSwitch=sensorAsset(nodeGroup,"basin",[towerX+.8,ROOF+.52,-1.3],{scale:1.1});
  focusable(levelSwitch.group,{dir:[1,.5,1],dist:.9});
  if(index>0){
    const outletProbe=sensorAsset(nodeGroup,"immersion",[towerX,OY+R,tower.outlet[2]+.14]);
    tag(outletProbe.group,`TT-OUT${index+1} · 阀前水温 <b data-screen="tout"></b>`,[0,.28,0],"tag tag-near tag-node");
  }
  signalCable(nodeGroup,[[towerX+.55,ROOF+.71,-.34],[towerX+.8,ROOF+.71,-.3],[towerX+.8,ROOF+.08,-.3],[towerX+.8,ROOF+.08,-2.35]]);
  const outletTop = detailedValveBody(nodeGroup,[towerX,OY,tower.outlet[2]+.55],{along:"z",length:.6});
  const inletTop = detailedValveBody(nodeGroup,inletLayouts[index].inletValve,{along:"z",length:.6});
  const isolation = detailedActuator(nodeGroup,outletTop);
  const inletIsolation = detailedActuator(nodeGroup,inletTop);
  isolationHandles.push([isolation.pointer,inletIsolation.pointer]);
  isolationBodies.push([outletTop.detail,inletTop.detail]);
  const gauge = box(nodeGroup,[0.07,0.25,0.025],[towerX+0.7,ROOF+0.42,-0.33],mat("#168f97"));
  box(nodeGroup,[0.1,0.35,0.02],[towerX+0.7,ROOF+0.42,-0.35],mat("#d8e4e1"));
  gauges.push(gauge);
  pipe(nodeGroup,[[towerX+0.4,ROOF+0.55,-2.65],[towerX+0.4,ROOF+0.55,-2.35],[towerX+0.4,ROOF+0.4,-2.35]],0.03,"#3b96bc",{circuit:"makeup"});
  pipe(nodeGroup,[[towerX+0.8,ROOF+0.26,-2.35],[towerX+0.8,ROOF+0.26,-2.9],[towerX+0.8,ROOF+0.13,-2.9]],0.022,"#879ca3",{circuit:"drain",gaps:[{at:[towerX+.8,ROOF+.26,-2.6],length:.26}]});
  manualValve(nodeGroup,[towerX+0.8,ROOF+0.26,-2.6],"z");
  pipe(nodeGroup,[[towerX+0.5,ROOF+0.5,-2.35],[towerX+0.5,ROOF+0.5,-2.9],[towerX+0.5,ROOF+0.13,-2.9]],0.035,"#a5b5b9",{circuit:"drain"});
  for (const offset of [-0.75,0.75]) box(nodeGroup,[0.25,0.07,0.7],[towerX+offset,ROOF+0.17,-1.4],mat("#3e4c50"));
});
pipe(nodeGroup,[[-4.2,ROOF+0.55,-2.65],[3.0,ROOF+0.55,-2.65]],0.04,"#3b96bc",{circuit:"makeup"});
const maintenanceZone = zone(nodeGroup,[-1,ROOF+0.5,1.65],[8.3,0.95,1.15]);
const levelLabel = tag(nodeGroup,'LT-01 · 塔底液位 <b data-screen="level"></b>',[-2.8,ROOF+0.9,0.15],"tag tag-near tag-node");
nodeLabel(nodeGroup,"补水总管 · 末端空气间隙",[-0.8,ROOF+.9,-2.65]);
nodeLabel(nodeGroup,"溢流 / 排污 → 排水口",[-2.4,ROOF+0.32,-2.9]);
nodeLabel(nodeGroup,"检修通道 · 净距待厂家复核",[-1,ROOF+0.16,2.2]);
const inletSensor = sensorAsset(nodeGroup,"immersion",[5.6-R,3.7,-.4],{rotation:[0,0,-Math.PI/2]});
tag(inletSensor.group,'TT-IN · 回塔水温 <b data-screen="tin"></b>',[0.4,0.35,0],"tag tag-near tag-node");
const flowProof = sensorAsset(nodeGroup,"flow-switch",[4.6,CWP.inlet[1]+.135,CWP.inlet[2]+.02],{rotation:[0,Math.PI,0]});
tag(flowProof.group,'FS-01 · 冷却回路 <b data-screen="flow"></b>',[0,0.4,0],"tag tag-near tag-node");
focusable(flowProof.group,{dir:[1,.6,1],dist:1});
signalCable(nodeGroup,[[4.52,CWP.inlet[1]+.135,CWP.inlet[2]],[4.48,CWP.inlet[1]+.16,-2.65],[4.48,.08,-2.65]]);
signalCable(nodeGroup,[[5.48,3.7,-.4],[5.35,3.7,-.5],[5.35,.08,-.5]]);
nodeLabel(nodeGroup,"气象点：避开飘水、排风与日晒",[5.8,ROOF+.7,-3.9]);
X.flowing("makeup", result => result.lowLevel);
X.flowing("drain", () => false);
onFrame((delta,result,state,transitionDt) => {
  basinWater.forEach(({object,height}) => { object.position.y = height - (result.lowLevel ? 0.17 : 0); });
  gauges.forEach((gauge,index) => {
    gauge.scale.y = result.lowLevel ? 0.15 : 1;
    gauge.material.color.set(result.lowLevel ? "#ce7935" : "#168f97");
    isolationOpenings[index] = ease(isolationOpenings[index],result.valvePositions[index],transitionDt,0.45);
    isolationHandles[index].forEach(handle=>{handle.rotation.y=(1-isolationOpenings[index])*Math.PI/2;});
    isolationBodies[index].forEach(detail=>detail.parts.filter(part=>part.userData.role==="disc").forEach(part=>{part.rotation.y=isolationOpenings[index]*Math.PI/2;}));
  });
  levelLabel.element.classList.toggle("tag-alarm",result.lowLevel);
  TOWERS[0].tagObj.element.classList.toggle("tag-alarm",state.event === "feedback");
});
reviewPanel(X,{
  stories:STORIES,
  number:"05", modes:MODES, initial:INITIAL,
  events:[
    {id:"normal",name:"正常运行"},
    {id:"fan-stop",name:"CT-01 停风机 · 保持通水"},
    {id:"isolate",name:"CT-01 检修隔离 · 关闭水路"},
    {id:"low-level",name:"塔底低低液位 · 联锁停机"},
    {id:"feedback",name:"CT-01 有指令 · 无运行反馈"},
    {id:"no-flow",name:"流量证明丢失"},
    {id:"sensor",name:"水温传感器失效"}
  ],
  views:[
    {id:"overview",name:"整楼",position:[29,22,36],target:[-0.4,6.8,-0.6],title:"冷却水闭环",description:"3 台横流塔 → 冷却泵 → 主机冷凝器 → 回塔布水。每层两间房，四台风盘经管井与 B1 主机连通。",checks:["先选择工况，再观察风机和水流是否独立响应","青色为出塔冷却水，紫色为回塔冷却水","主机许可、泵反馈和温度质量独立核对"],source:"控制演示依据：GB 50243-2016 §11.2.2"},
    {id:"terminals",name:"楼层支管",position:[11,24,17],target:[-1.8,8.9,-.1],section:10.55,title:"1F / 2F · 支管避让",description:"水阀集中在管井湿区；供回水从套管进入两间客房吊顶。剖切显示房间和管井的边界。",checks:["电动执行器朝上，前方保留操作空间","供回水分层避让，与风盘机壳留距","温控器关闭时仅停对应楼层水流"],source:"模型包围盒检查通过；安装与检修净距需结合实物选型复核"},
    {id:"roof",name:"屋面",position:[13,21,19],target:[-0.8,12.1,-0.1],title:"塔群安装与检修",description:"补水、溢流、排污和隔断围绕塔底布置；黄色虚线表示待复核的维护范围。",checks:["基础标高、减振及独立管道支承","塔间进风、排风短路及天气测点复核","补水防回流、溢排水去向和并联水位复核"],source:"GB 50243-2016 §9.3.11；厂家安装手册待补"},
    {id:"basin",name:"塔底节点",position:[-0.9,13.3,4.9],target:[-3.1,11.45,-0.05],title:"CT-01 · 液位与隔断",description:"蓝绿色量位标表示液位；手柄表示水路隔离。低低液位工况用于演示泵及主机许可撤销。",checks:["液位测点与控制柜编号对应","溢流、排污、补水路径分别标识","排水口留空气间隙，避免形成倒灌路径"],source:"功能与尺寸均为设计示意；液位阈值待厂家确认"},
    {id:"plant",name:"B1 机房",position:[12,6,15],target:[-0.1,1.2,-0.6],title:"温度与流量证明",description:"进出塔两端温度可比，冷却回路需有流量证明，再允许主机工作。",checks:["传感器套管、插入深度和校准记录","泵启动命令与运行接点分开验收","保留冲洗、试压、排气和联锁测试记录"],source:"GB 50243-2016 §9.3.10、§11.2.2"}
  ],
  onView: view => { architecture.setInteriorCutaway(view==="terminals");maintenanceZone.visible = view === "roof" || view === "basin"; },
  onStory:(story,step)=>{
    maintenanceZone.visible=false;
    CAB.open=false;
    if(CAB.weatherCover) CAB.weatherCover.open=story.id==="local-control";
    if(!step){
      const baseline=solve(X.state);
      X.state.driveHz=baseline.speeds.map(speed=>speed*50);
      TOWERS.forEach((tower,index)=>{v[index]=baseline.speeds[index]*10;isolationOpenings[index]=baseline.valvePositions[index];isolationHandles[index].forEach(handle=>{handle.rotation.y=(1-isolationOpenings[index])*Math.PI/2;});});
    }
  },
  boundary:"教学模拟：26 ℃ 下限、3.5 ℃ 逼近度、20 Hz 最低频率、变频加减速、布水和热力关系均须现场整定。输入功率由风机立方律与假设效率估算；排热/风机电不是冷站 COP。云平台状态为模拟，FQ11 本地逻辑独立运行。"
});
installEquipmentInspector(X, "ball");
cabinetAccess(X,[[CAB,"冷却塔柜 · 柜内细节",Infinity]]);
installOperatorPanel(X, CAB, cabinetInterior);
installRoomControls(X, FLOORS);
installTowerDashboard(X, CAB);
towerMotionIndicators(X, TOWERS);
flowArrows(X, [[TX[0], OY, OZ], [5.3, OY, OZ], [5.3, CWP.inlet[1], OZ], [5.3, CWP.inlet[1], CWP.inlet[2]], CWP.inlet], R, result => result.flowProven);
flowArrows(X, [[5.6,3.1,-.4],[5.6,HR,-.4],[5.6,HR,.95],[TX[0],HR,.95]], R, result => result.flowProven);
installProductSchedule(X);
installResidentialEquipment(X,FLOORS,{kind:"tower"});
X.start();
installBuildingViews(X,architecture,{floors:FLOORS,roof:ROOF,kind:"tower"});
installConstruction(X,architecture,{kind:"tower",floors:FLOORS,roof:ROOF,cabinets:{roof:CAB},onSelect(){nodeGroup.visible=true;}});
