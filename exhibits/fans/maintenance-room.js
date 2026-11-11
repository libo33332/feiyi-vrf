import { THREE, mat, label } from "./kit/equipment.js";
import { partition } from "./architecture.js";
export function createMaintenanceRoom(parent,{floor,left=1.45,right=5.86,front=.35,ports=[],name="管道井",occupied="使用空间",wallSide="left",door=2.8}) {
 const group=new THREE.Group();group.name="dedicated-service-shaft";parent.add(group);
 const isAirRoom=wallSide==="right";
 let frontWall=null;
 const caption=label(group,isAirRoom?"组空机房 · 变频改造":"左侧设备间 · 有楼板",[isAirRoom?.65:-6.4,floor+.45,isAirRoom?.45:1.6],"tag tag-near");
 caption.element.dataset.serviceZone="true";caption.element.dataset.serviceFloor=String(floor);
 return {group,setCutaway(value){if(frontWall)frontWall.visible=!value;}};
}
