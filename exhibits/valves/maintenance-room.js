import { THREE, mat, label } from "./kit/equipment.js";
import { partition } from "./architecture.js";
export function createMaintenanceRoom(parent,{floor,left=1.45,right=5.86,front=.35,ports=[],name="管道井",occupied="使用空间",wallSide="left"}) {
 const group=new THREE.Group();group.name="dedicated-service-shaft";parent.add(group);
 const isAirRoom=wallSide==="right";
 let frontWall=null;
 if(isAirRoom){
  partition(group,{at:right,start:-4.65,end:front,bottom:floor,height:3.05,openings:ports.map(port=>({at:port.depth,height:port.height,width:(port.radius??.12)*2,rise:(port.radius??.12)*2})),material:mat("#e3e8df",{rough:.92})});
  frontWall=partition(group,{axis:"z",at:front,start:left,end:right,bottom:floor,height:3.05,openings:[{at:-2.15,height:1.08,width:1,rise:2.16}],material:mat("#e5e8df",{rough:.92})});
 }
 const caption=label(group,isAirRoom?"独立空调机房":"管道井 · 阀组湿区 / 电控干区",[isAirRoom?-4:3.8,floor+.55,isAirRoom?-.1:3.45],"tag tag-near");
 caption.element.dataset.serviceZone="true";caption.element.dataset.serviceFloor=String(floor);
 return {group,setCutaway(value){if(frontWall)frontWall.visible=!value;}};
}
