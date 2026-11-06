import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { publicProduct, productReady } from "./public-products.js";

const files={
  'air-velocity':new URL('../assets/sensor-air-velocity.glb',import.meta.url).href,
  duct:new URL('../assets/sensor-duct.glb',import.meta.url).href,
  co2:new URL('../assets/sensor-co2.glb',import.meta.url).href,
  'air-dp':new URL('../assets/sensor-air-dp.glb',import.meta.url).href,
  condensate:new URL('../assets/sensor-condensate.glb',import.meta.url).href,
  immersion:new URL('../assets/sensor-immersion.glb',import.meta.url).href,
  'water-dp':new URL('../assets/sensor-water-dp.glb',import.meta.url).href,
  'flow-switch':new URL('../assets/sensor-flow-switch.glb',import.meta.url).href,
  'flow-meter':new URL('../assets/sensor-flow-meter.glb',import.meta.url).href,
  basin:new URL('../assets/sensor-basin.glb',import.meta.url).href
};
const records=[
  ['duct','风管温度探头','法兰、压紧螺母、不锈钢插入杆和接线盒','探头插入气流；外壳固定在风管外，检修时可拆卸。'],
  ['co2','室内 CO₂ / 温湿度测点','通风栅、LCD、状态灯和壁装底座','设于代表性占用区域，避开送风口直吹和局部污染源。'],
  ['air-dp','空气差压变送器','正负压软管嘴、壳体螺钉与电缆密封头','用于空气；滤网两侧取压，不能直接接入水管。'],
  ['condensate','冷凝水高液位开关','盘边夹具、浮子、导杆及引线','检测接水盘积水；液位正常后人工复位本示意联锁。'],
  ['immersion','插入式水温传感器','保护套管、螺纹六角、接线头与密封盖','冷热量计量使用配对探头；插深及保温按项目选型。'],
  ['water-dp','水侧差压变送器','耐压接头、正负压口、隔离与平衡阀组','H 接供水侧、L 接受控段回水；排气和检修条件需复核。'],
  ['flow-switch','水流开关','靶片、过程螺纹、接线盒与流向标记','提供流量证明；不能把泵启动命令当作有水流。'],
  ['flow-meter','外夹式超声波流量测点','两只换能器、不锈钢抱带、间距导轨与积算头','安装在满管直段；探头间距与直管段按厂家设置。'],
  ['weather','4G 温湿度测点','温湿度记录仪、外置探头、安装背板与遮雨罩','4G温湿度记录仪配套外置探头；遮雨构造为示意，防护等级与探头防辐射条件待选型。远离塔排风与飘水。'],
  ['basin','冷却塔液位开关组','安装支架、导杆、两级浮子与接线头','低液位与低低液位按塔型设置，联锁须逐点试验。'],
  ['air-velocity','插入式风速探头','插入杆、热式敏感元件、保护笼与压紧接头','用于送风量变化趋势；正式风量验收须校准并采用规定测量断面。']
];
export const SENSOR_CATALOG=Object.fromEntries(records.map(([key,name,parts,note],index)=>['sensor-'+key,{name,code:'SENSOR / '+String(index+1).padStart(2,'0'),size:'按米制建模 · 通用安装构造',description:parts+'。',parts:parts.split('、'),note,static:true}]));
const loader=new GLTFLoader();
const cache=new Map();

export function sensorAsset(parent,kind,position=[0,0,0],{scale=1,rotation=[0,0,0]}={}) {
  const group=new THREE.Group();
  group.name='sensor-'+kind;
  group.position.set(...position);
  group.rotation.set(...rotation);
  group.scale.setScalar(scale);
  group.userData.sensorKind=kind;
  parent.add(group);
  if(kind === 'weather') {
    const model=publicProduct('4G温湿度',2);
    group.add(model);
    const material=new THREE.MeshStandardMaterial({color:'#e6ebe8',metalness:.25,roughness:.55});
    for(const [size,at] of [[[.23,.015,.14],[0,.245,.01]],[[.20,.23,.012],[0,.12,-.012]],[[.035,.16,.08],[0,.06,-.045]]]) {
      const bracket=new THREE.Mesh(new THREE.BoxGeometry(...size),material);bracket.position.set(...at);bracket.userData.keep=true;group.add(bracket);
    }
    const ready=productReady(model).then(()=>{group.userData.loaded=true;return model;});
    ready.catch(error=>console.error(error));
    return {group,parts:[],ready,reveal(){},spin(){},level(){}};
  }
  if(!cache.has(kind)) cache.set(kind,loader.loadAsync(files[kind]));
  const parts=[];
  const ready=cache.get(kind).then(gltf=>{
    const instance=gltf.scene.clone(true);
    instance.traverse(part=>{
      if(!part.isMesh)return;
      part.material=Array.isArray(part.material)?part.material.map(surface=>surface.clone()):part.material.clone();
      part.castShadow=part.receiveShadow=true;
      part.userData.keep=true;
      part.userData.restPosition=part.position.clone();
      parts.push(part);
    });
    group.add(instance);
    group.userData.loaded=true;
    return instance;
  });
  ready.catch(error=>console.error('传感器模型载入失败',kind,error));
  return {group,parts,ready,reveal(){},spin(){},level(high){parts.filter(part=>part.userData.role==='float').forEach(part=>{part.position.y=part.userData.restPosition.y+(high?.025:0);});}};
}

export function signalCable(parent,points,color='#55666b',radius=.003) {
  const pressureColors=new Set(["#aa6050","#436a8e","#cf6e46","#4388b6"]);
  if(!pressureColors.has(color)) {
    const route=new THREE.Group();route.name="concealed-signal-route";route.userData.route=points;parent.add(route);return route;
  }
  const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)),false,'centripetal');
  const cable=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(12,points.length*8),radius,6,false),new THREE.MeshStandardMaterial({color,roughness:.7}));
  cable.name='sensor-signal-cable';
  cable.userData.keep=true;
  parent.add(cable);
  return cable;
}

export function sensorPulse(parent,position,size=.12) {
  const marker=new THREE.Mesh(new THREE.SphereGeometry(size,18,12),new THREE.MeshBasicMaterial({color:'#30b6aa',transparent:true,opacity:.16,depthWrite:false}));
  marker.position.set(...position);
  marker.visible=false;
  parent.add(marker);
  return (active,alarm=false)=>{marker.visible=active;marker.material.color.set(alarm?'#e29b46':'#30b6aa');};
}
