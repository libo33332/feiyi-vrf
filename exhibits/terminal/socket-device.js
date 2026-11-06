import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createInstallerHand } from "./assembly-hand.js";
function cube(parent,size,at,color,radius=.008){
 const mesh=new THREE.Mesh(new RoundedBoxGeometry(...size,3,radius),new THREE.MeshStandardMaterial({color,roughness:.68}));mesh.position.set(...at);mesh.castShadow=true;parent.add(mesh);return mesh;
}
export function buildSocketDevice(parent,position,{scale=1,rotation=0,rotatable=false}={}){
 const group=new THREE.Group();group.position.set(...position);group.scale.setScalar(scale);group.rotation.y=rotation;parent.add(group);
 cube(group,[.25,.25,.032],[0,0,0],"#e7e8df");
 for(const [horizontal,elevation,angle]of[[0,.049,0],[-.048,-.027,-.46],[.048,-.027,.46]]){const slot=cube(group,[.012,.045,.004],[horizontal,elevation,.018],"#334b50",.002);slot.rotation.z=angle;}
 const plug=new THREE.Group();group.add(plug);plug.position.z=.09;
 cube(plug,[.21,.29,.14],[0,0,0],"#edf0e7",.018);
 for(const [horizontal,elevation,angle]of[[0,.049,0],[-.048,-.027,-.46],[.048,-.027,.46]]){const pin=cube(plug,[.009,.033,.07],[horizontal,elevation,-.105],"#b5a472",.001);pin.rotation.z=angle;}
 cube(plug,[.14,.064,.007],[0,.058,.073],"#354e52",.006);
 const canvas=document.createElement("canvas");canvas.width=256;canvas.height=96;
 const context=canvas.getContext("2d");context.fillStyle="#354e52";context.fillRect(0,0,256,96);context.fillStyle="#c8f5e3";context.font="bold 58px sans-serif";context.textAlign="center";context.textBaseline="middle";context.fillText("26.0°",128,48);
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.132,.05),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas)}));screen.position.set(0,.058,.078);plug.add(screen);
 for(let vent=0;vent<6;vent++)cube(plug,[.095,.004,.004],[0,-.025-vent*.014,.073],"#7e918c",.001);
 const led=new THREE.Mesh(new THREE.SphereGeometry(.009,16,12),new THREE.MeshStandardMaterial({color:"#5bd6aa",emissive:"#34b997",emissiveIntensity:1.3}));led.position.set(.066,.103,.074);plug.add(led);
 const probe=new THREE.Group();probe.position.set(.11,-.03,.02);plug.add(probe);probe.visible=rotatable;
 cube(probe,[.045,.045,.055],[0,0,0],"#a4b4b0",.012);
 cube(probe,[.065,.16,.057],[0,-.08,0],"#e9ede4",.012);
 for(let slot=0;slot<5;slot++)cube(probe,[.045,.006,.004],[0,-.055-slot*.019,.031],"#597577",.001);
 probe.rotation.z=Math.PI/9;
 return {group,plug,probe,led,display(value){context.fillStyle="#354e52";context.fillRect(0,0,256,96);context.fillStyle="#c8f5e3";context.font="bold 38px sans-serif";context.fillText(value,128,48);screen.material.map.needsUpdate=true;},reading(temperature,online=true){context.fillStyle="#354e52";context.fillRect(0,0,256,96);context.fillStyle=online?"#c8f5e3":"#e7bc78";context.font="bold 48px sans-serif";context.fillText(online?temperature.toFixed(1)+"° BLE":"BLE —",128,48);screen.material.map.needsUpdate=true;led.material.emissiveIntensity=online?1.3:.2;},online(on){screen.visible=on;},power(on){led.material.color.set(on?"#5bd6aa":"#7f8b86");led.material.emissiveIntensity=on?1.3:0;}};
}
export function createSocketRig(motion){
 const root=new THREE.Group();root.name="socket-installation-demonstration";
 cube(root,[4.2,.10,2.3],[.1,.02,.15],"#e4e8dd",.04);
 cube(root,[1.3,1.9,.16],[0,1.03,-.11],"#d7dcd2",.025);
 const mounted=buildSocketDevice(root,[0,1.1,0],{scale:2,rotatable:true});
 const device=mounted.plug;device.removeFromParent();device.scale.setScalar(2);root.add(device);
 cube(root,[.6,.48,.53],[-1.15,.31,.75],"#779891",.02);
 const hand=createInstallerHand();root.add(hand.group);
 const rings=Array.from({length:3},(_,index)=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(.20+index*.10,.009,8,48,Math.PI*1.35),new THREE.MeshBasicMaterial({color:"#479c94",transparent:true,opacity:.45}));ring.position.set(.4,1.28,.21);root.add(ring);return ring;});
 return {root,update(frame){device.position.set(...frame.part);hand.group.position.set(...frame.hand);hand.pose(frame.grip,false);mounted.probe.rotation.z=(frame.powered?.35:0);mounted.power(frame.powered);mounted.online(frame.online);rings.forEach((ring,index)=>{ring.visible=frame.online;ring.material.opacity=.18+.3*(.5+.5*Math.sin(frame.time*2-index));});},dispose(){root.traverse(object=>{object.geometry?.dispose();for(const material of [].concat(object.material??[]))material.dispose();});root.removeFromParent();}};
}
