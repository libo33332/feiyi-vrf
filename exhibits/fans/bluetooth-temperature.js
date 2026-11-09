import { THREE, box, cyl, mat } from "./kit/equipment.js";
import { publicProduct, productReady, relativeBounds } from "./kit/public-products.js";
import { sensorAsset, signalCable } from "./kit/sensors.js";

export function bluetoothTemperature(exhibit,parent,position,{code,screen,duct=false,rotation=0,scale=1,title="蓝牙温度"}={}) {
  const group=new THREE.Group();group.name="bluetooth-temperature-"+code;group.position.set(...position);group.rotation.y=rotation;group.scale.setScalar(scale);parent.add(group);
  if(duct)sensorAsset(group,"duct",[0,0,0]);
  const radio=new THREE.Group();radio.position.set(duct?.035:0,duct?.11:0,duct?.035:0);group.add(radio);
  const model=publicProduct("蓝牙温度计",1.5);
  radio.add(model);
  productReady(model).then(()=>{
    const bounds=relativeBounds(model,radio);
    model.position.y-=bounds.getCenter(new THREE.Vector3()).y;
    model.position.z-=bounds.min.z;
  }).catch(error=>console.error(error));
  const waves=[0,1,2].map(index=>{
    const wave=new THREE.Mesh(new THREE.TorusGeometry(.10+index*.045,.003,5,24,1.25),new THREE.MeshBasicMaterial({color:"#449dad",transparent:true,opacity:.5,depthWrite:false}));
    wave.rotation.z=-.62;wave.position.set(.025,.03,.015);radio.add(wave);return wave;
  });
  exhibit.tag(group,code+' · '+title+' · 蓝牙温度 <b data-screen="'+screen+'"></b>',[0,.28,.03],"tag tag-near tag-node");
  exhibit.focusable(group,{dir:[.3,.2,1],dist:.85});
  let time=0;
  exhibit.onFrame((delta,result)=>{time+=delta;waves.forEach((wave,index)=>{wave.visible=result.bluetoothOnline;wave.material.opacity=.15+.3*(.5+.5*Math.sin(time*2-index));});});
  return {group};
}

export function bluetoothReceiver(parent,position) {
  const group=new THREE.Group();group.name="generic-bluetooth-gateway";group.position.set(...position);parent.add(group);
  box(group,[.1,.13,.06],[0,0,0],mat("#e7e9e2"));
  box(group,[.075,.035,.005],[0,.025,.033],mat("#336d7a"));
  for(const side of [-1,1])cyl(group,.004,.09,[side*.034,.09,0],mat("#3d5154"),{segments:10});
  for(let terminal=0;terminal<4;terminal++)box(group,[.018,.018,.025],[-.03+terminal*.02,-.065,.01],mat("#5a9275"));
  for(let terminal=0;terminal<4;terminal++)signalCable(group,[[-.03+terminal*.02,-.074,.01],[-.03+terminal*.02,-.10,.01],[-.03+terminal*.02,-.10,-.07]],terminal%2?"#35687d":"#ab6552",.0015);
  return group;
}
