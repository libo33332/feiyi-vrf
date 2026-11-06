import {THREE,box,cyl,mat} from './kit/equipment.js';
import {buildSocketDevice} from './socket-device.js';
export function presenceSensor(exhibit,position,index){
  const group=new THREE.Group();group.name=`PIR-${301+index}`;group.position.set(...position);exhibit.world.add(group);
  cyl(group,.072,.022,[0,0,0],mat('#f1f1e8'),{segments:40});
  const lens=new THREE.Mesh(new THREE.SphereGeometry(.053,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),mat('#dbe8e2',{rough:.35,transparent:true,opacity:.8}));lens.position.y=-.008;group.add(lens);
  const led=box(group,[.012,.008,.009],[.049,-.016,.036],mat('#3eb8a1',{emissive:'#3eb8a1',emissiveIntensity:1}));
  exhibit.tag(group,`PIR-${301+index} · 人在检测 <b data-screen="occupancy${index}"></b>`,[0,-.18,.1],'tag tag-near tag-node');
  exhibit.onFrame((dt,r,s)=>{led.visible=(s.occupied??[true,true])[index];});return group;
}
export function installRoomEnvironment(exhibit){
  const devices=[];
  for(const [index,x]of[-4.1,1.05].entries()){
    const sensor=buildSocketDevice(exhibit.world,[x,7.78,.05],{rotation:Math.PI/2,rotatable:true});
    sensor.group.name=`TH-${301+index}`;
    exhibit.tag(sensor.group,`TH-${301+index} · 旋转温湿度探头 <b data-screen="roomEnvironment${index}"></b>`,[0,.3,.03],'tag tag-near tag-node');
    devices.push(sensor);
  }
  let previous='';
  exhibit.onFrame((dt,r,s)=>{const key=JSON.stringify([r.roomTemperatures,r.bluetoothOnline,s.probeAngle]);if(key===previous)return;previous=key;devices.forEach((sensor,i)=>{sensor.reading(r.roomTemperatures[i],r.bluetoothOnline);sensor.probe.rotation.z=(s.probeAngle??20)*Math.PI/180;});});
  return devices;
}
