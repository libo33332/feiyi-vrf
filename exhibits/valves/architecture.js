import { THREE, box, cyl, mat, canvasTexture } from "../../src/scene-kit.js";
import "./architecture.css";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {hydronicPenetrations} from './hydronic-layout.mjs';

export const BUILDING_LAYOUT = {left:-9.1,right:6.35,back:-4.8,front:3.6,divider:-3.7,shaft:1.45,corridor:1.8,dryBox:[5.63,.6],rooms:[[-8.88,-3.8],[-3.6,1.35]]};
const tones={wall:"#dedfd4",stone:"#9caaa6",teal:"#467977",frame:"#5c7479",timber:"#b89169",glass:"#a7c7cb"};
const roomPorts=[{at:-2.8,height:2.42,width:.23,rise:.24},{at:-2.8,height:2.72,width:.23,rise:.22},{at:-1.9,height:2.6,width:.23,rise:.22},{at:-2.2,height:2.48,width:.2,rise:.2},{at:.85,height:2.88,width:.18,rise:.18},{at:1.25,height:2.76,width:.18,rise:.18},{at:1.6,height:2.55,width:.18,rise:.24},{at:-2.92,height:2.96,width:.24,rise:.13},{at:1.7,height:2.91,width:.15,rise:.15}];
const openingsFor=(kind,divider=false)=>roomPorts.filter(opening=>kind==="valves"?[-2.8,-1.9,-2.92].includes(opening.at):divider?[.85,1.25,1.6].includes(opening.at):kind==="tower"?opening.at!==-2.2&&opening.height!==2.42:opening.height!==2.42);

export function architecturalSign(parent,text,position,width=1.1) {
  const texture=canvasTexture(768,160,(context)=>{
    context.fillStyle="#365d60";context.fillRect(0,0,768,160);
    context.fillStyle="#f5f2e9";context.font="600 62px Microsoft YaHei, sans-serif";context.textAlign="center";context.textBaseline="middle";context.fillText(text,384,80);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,width*160/768),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  sign.position.set(...position);parent.add(sign);return sign;
}

export function partition(parent,{axis="x",at,start,end,bottom,height,openings=[],material}) {
  const horizontal=[start,end,...openings.flatMap(opening=>[opening.at-opening.width/2,opening.at+opening.width/2])].filter(value=>value>=start&&value<=end).sort((first,second)=>first-second);
  const vertical=[0,height,...openings.flatMap(opening=>[opening.height-opening.rise/2,opening.height+opening.rise/2])].filter(value=>value>=0&&value<=height).sort((first,second)=>first-second);
  const group=new THREE.Group();parent.add(group);
  for(let column=1;column<horizontal.length;column++)for(let row=1;row<vertical.length;row++){
    const width=horizontal[column]-horizontal[column-1],rise=vertical[row]-vertical[row-1];
    if(width<.002||rise<.002)continue;
    const across=(horizontal[column]+horizontal[column-1])/2,elevation=(vertical[row]+vertical[row-1])/2;
    if(openings.some(opening=>Math.abs(across-opening.at)<opening.width/2-.001&&Math.abs(elevation-opening.height)<opening.rise/2-.001))continue;
    const size=axis==="x"?[.14,rise,width]:[width,rise,.14];
    const position=axis==="x"?[at,bottom+elevation,across]:[across,bottom+elevation,at];
    const wall=box(group,size,position,material??mat(tones.wall,{rough:.94}));
    wall.userData.architecturalSolid=true;
  }
  const pieces=group.children.filter(child=>child.isMesh);
  if(pieces.length>1){
    const geometries=pieces.map(child=>{child.updateMatrix();return child.geometry.clone().applyMatrix4(child.matrix);});
    const joined=new THREE.Mesh(mergeGeometries(geometries),pieces[0].material);joined.castShadow=true;joined.receiveShadow=true;joined.userData.architecturalSolid=true;
    group.clear();group.add(joined);geometries.forEach(geometry=>geometry.dispose());pieces.forEach(child=>child.geometry.dispose());
  }
  return group;
}

function bedroom(parent,left,right,floor,number) {
  const timber=mat(tones.timber,{rough:.84});
  const linen=mat("#fbf7ee",{rough:1});
  const sage=mat(number%2?"#8a9e91":"#bda38b",{rough:1});
  const center=(left+right)/2;
  box(parent,[right-left,.022,6.38],[center,floor+.018,-1.42],mat("#c9b89e",{rough:.94}));
  for(let strip=0;strip<13;strip++)box(parent,[.008,.002,6.3],[left+.15+strip*(right-left-.3)/12,floor+.031,-1.42],mat("#b5a083",{rough:1}),{cast:false});
  box(parent,[2.7,.013,2.9],[center-.15,floor+.044,-2.15],mat("#d8d2bf",{rough:1}),{cast:false});
  box(parent,[1.86,.31,2.12],[center-.25,floor+.22,-3.1],timber);
  box(parent,[1.79,.22,2.04],[center-.25,floor+.47,-3.1],linen);
  box(parent,[2.05,1.02,.08],[center-.25,floor+.56,-4.22],sage);
  box(parent,[1.81,.035,.75],[center-.25,floor+.601,-2.43],sage);
  for(const horizontal of [-.48,.48])box(parent,[.68,.12,.41],[center-.25+horizontal,floor+.65,-3.76],linen);
  for(const horizontal of [-1.4,1.15]){
    box(parent,[.42,.49,.45],[center+horizontal,floor+.27,-3.98],timber);
    cyl(parent,.085,.2,[center+horizontal,floor+.64,-3.98],linen,{segments:24});
  }
  box(parent,[1.28,.08,.58],[left+.9,floor+.76,.74],timber);
  for(const horizontal of [-.5,.5])box(parent,[.045,.71,.045],[left+.9+horizontal,floor+.38,.74],mat(tones.frame));
  box(parent,[.48,.06,.48],[left+.9,floor+.48,.08],sage);
  box(parent,[.48,.5,.07],[left+.9,floor+.73,-.14],sage);
  box(parent,[.06,1.9,.76],[right-.34,floor+.99,-.05],timber);
  architecturalSign(parent,String(number),[center,floor+1.1,-4.64],.52);
}

function floorSlab(parent,elevation,material,hasOpenings=true) {
  const holes=hasOpenings?hydronicPenetrations(elevation):[];
  const horizontal=[BUILDING_LAYOUT.left,BUILDING_LAYOUT.right,...holes.flatMap(hole=>[hole.left,hole.right])].sort((first,second)=>first-second);
  const depths=[BUILDING_LAYOUT.back,BUILDING_LAYOUT.front,...holes.flatMap(hole=>[hole.back,hole.front])].sort((first,second)=>first-second);
  for(let column=1;column<horizontal.length;column++)for(let row=1;row<depths.length;row++){
    const center=(horizontal[column]+horizontal[column-1])/2,depth=(depths[row]+depths[row-1])/2;
    if(holes.some(hole=>center>hole.left&&center<hole.right&&depth>hole.back&&depth<hole.front))continue;
    const slab=box(parent,[horizontal[column]-horizontal[column-1],.23,depths[row]-depths[row-1]],[center,elevation-.115,depth],material);
    slab.userData.architecturalSolid=true;
  }
}

export function createBuilding(parent,{floors,roof,b1=true,grade=3.8,kind="valves"}) {
  const architecture=new THREE.Group();architecture.name="coordinated-building";parent.add(architecture);
  const interiorWalls=[],penetrationSleeves=[],shaftScreens=[];
  const roomWall=options=>{if(options.axis==="z"&&options.at===1.8)return;const full=partition(architecture,options),low=partition(architecture,{...options,height:.88});low.visible=false;interiorWalls.push({full,low});};
  const backWall=new THREE.Group(),leftWall=new THREE.Group();architecture.add(backWall,leftWall);
  const stone=mat(tones.stone,{rough:.92}),white=mat(tones.wall,{rough:.95}),frame=mat(tones.frame,{metal:.3,rough:.5}),wood=mat(tones.timber,{rough:.8});
  const glass=mat(tones.glass,{transparent:true,opacity:.27,rough:.22,metal:.12,depthWrite:false});
  box(architecture,[16.2,.35,9.1],[-1.35,-.42,-.5],mat("#d9ded6",{rough:1}));
  floorSlab(architecture,0,stone,false);
  floors.filter(floor=>floor.y>.01).forEach(floor=>floorSlab(architecture,floor.y,white));
  floorSlab(architecture,roof,white,true);
  for(const elevation of [...floors.map(floor=>floor.y),roof])for(const hole of hydronicPenetrations(elevation)){
    const inner=hole.depth===-4.4?.07:.075;
    const ring=new THREE.Mesh(new THREE.RingGeometry(inner,hole.radius,16),mat("#829891",{rough:.9}));
    ring.rotation.x=-Math.PI/2;ring.position.set(hole.horizontal,elevation+.003,hole.depth);architecture.add(ring);
    const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(hole.radius,hole.radius,.25,16,1,true),frame);
    sleeve.position.set(hole.horizontal,elevation-.115,hole.depth);architecture.add(sleeve);
  }
  const occupied=floors.filter(floor=>kind!=="terminal"||floor.y>0);
  const allLevels=b1?[{y:0},...floors]:floors;
  allLevels.forEach((floor,index)=>{
    const height=(allLevels[index+1]?.y??roof)-floor.y-.23;
    const openings=b1&&floor.y===0?[]:[{at:-6.5,height:1.65,width:3.25,rise:1.4},{at:-1.2,height:1.65,width:3.2,rise:1.4}];
    if(kind==="terminal"&&floor.y===0)openings[0]={at:-7.7,height:1.65,width:1.8,rise:1.4};
    if(kind==="terminal"&&floor.y===0)openings.push({at:-5.3,height:2.25,width:.6,rise:.5},{at:3.8,height:2.75,width:.5,rise:.4});
    partition(backWall,{axis:"z",at:-4.8,start:-9.1,end:6.35,bottom:floor.y,height,openings,material:white});
    for(const opening of openings.slice(0,2)){
      box(backWall,[opening.width,opening.rise,.025],[opening.at,floor.y+opening.height,-4.81],glass,{cast:false});
      for(const side of [-1,1]){
        box(backWall,[opening.width+.07,.045,.13],[opening.at,floor.y+opening.height+side*opening.rise/2,-4.75],frame);
        box(backWall,[.045,opening.rise,.13],[opening.at+side*opening.width/2,floor.y+opening.height,-4.75],frame);
      }
      box(backWall,[.045,opening.rise,.08],[opening.at,floor.y+opening.height,-4.72],frame);
      box(backWall,[opening.width+.15,.065,.24],[opening.at,floor.y+opening.height-opening.rise/2,-4.69],stone);
    }
    box(leftWall,[.16,height,8.4],[-9.18,floor.y+height/2,-.6],white);
    for(const horizontal of [-9.0,6.2])for(const depth of [-4.66,3.46]){const column=box(architecture,[.22,height,.22],[horizontal,floor.y+height/2,depth],stone);if(horizontal===6.2&&depth===3.46)shaftScreens.push(column);}
    box(architecture,[10.4,.024,1.55],[-3.85,floor.y+.024,2.68],mat("#deded0",{rough:.94}));

  });
  occupied.forEach((floor,index)=>{
    const roomNumber=(kind==="terminal"?index+2:index+1)*100;
    BUILDING_LAYOUT.rooms.forEach(([left,right],roomIndex)=>bedroom(architecture,left,right,floor.y,roomNumber+(kind==="valves"?roomIndex+1:2-roomIndex)));
    roomWall({at:-3.7,start:-4.7,end:1.8,bottom:floor.y,height:3.05,openings:openingsFor(kind,true),material:white});
    const doorOpenings=BUILDING_LAYOUT.rooms.map(([left,right])=>({at:(left+right)/2,height:1.08,width:1.05,rise:2.16}));
    roomWall({axis:"z",at:1.8,start:-9.1,end:1.45,bottom:floor.y,height:3.05,openings:[...doorOpenings,{at:-6.34,height:2.7,width:.62,rise:.4},{at:-1.12,height:2.7,width:.62,rise:.4},{at:.1,height:2.94,width:.17,rise:.16},{at:-4.95,height:2.94,width:.17,rise:.16}],material:white});

    roomWall({at:1.45,start:-4.65,end:.4,bottom:floor.y,height:3.05,openings:openingsFor(kind),material:white});
    for(const wallX of [-3.7,1.45])for(const opening of openingsFor(kind,wallX<0)){
      const radius=Math.min(opening.width,opening.rise)*.41;
      const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.17,16,1,true),frame);sleeve.rotation.z=Math.PI/2;sleeve.position.set(wallX,floor.y+opening.height,opening.at);architecture.add(sleeve);penetrationSleeves.push(sleeve);
      for(const side of [-1,1]){const collar=new THREE.Mesh(new THREE.TorusGeometry(radius,.008,6,20),frame);collar.rotation.y=Math.PI/2;collar.position.set(wallX+side*.086,floor.y+opening.height,opening.at);architecture.add(collar);penetrationSleeves.push(collar);}
    }



  });
  allLevels.forEach(floor=>{
    if(kind==="valves"&&b1&&floor.y===0)return;
    if(kind==="valves"){
      const standWidth=b1&&floor.y===0?1.08:.78;
      for(const side of [-1,1]){
        const depth=-.2+side*standWidth/2;
        box(architecture,[.06,1.85,.06],[5.23,floor.y+.925,depth],frame);
        box(architecture,[.24,.035,.18],[5.23,floor.y+.018,depth],frame);
      }
      for(const elevation of [.7,1.7])box(architecture,[.12,.06,standWidth+.06],[5.22,floor.y+elevation,-.2],frame);
    }else{
      box(architecture,[.12,3.05,5.05],[5.35,floor.y+1.525,-2.125],white);
    }
    box(architecture,[.62,.035,.85],[5.03,floor.y+.03,-.2],mat("#c6d9d4",{rough:.9}));
    box(architecture,[.12,.09,4.5],[5.16,floor.y+2.96,-2.125],frame);
    box(architecture,[.08,1.16,.08],[5.16,floor.y+2.38,-.2],frame);
    const sign=architecturalSign(architecture,"侧面电控区",[5.27,floor.y+2.3,-.2],1.05);
    sign.rotation.y=-Math.PI/2;
  });
  if(kind==="tower"){
    box(architecture,[1.85,2.4,.12],[5.35,roof+1.2,2.15],stone);
    box(architecture,[2.05,.07,1.5],[5.35,roof+2.45,2.75],white);
    architecturalSign(architecture,"屋面防水电控区",[5.35,roof+2.22,2.23],1.5);
  }
  for(const horizontal of [-9.0,6.2]){
    box(architecture,[.16,.85,8.3],[horizontal,roof+.425,-.6],white);
    box(architecture,[.22,.055,8.35],[horizontal,roof+.87,-.6],stone);
  }
  box(architecture,[15.4,.85,.16],[-1.4,roof+.425,-4.7],white);
  architecturalSign(architecture,"FEIYI  施工改造示范",[-5.0,.5,3.57],2.8);
  if(b1){architecturalSign(architecture,"B1  水机机房",[-5.8,1.75,3.5],2.2);box(architecture,[8.8,.015,1.25],[-1.2,.025,3.2],mat("#b4c8c0",{rough:.9}));}
  return {setConstructionView(value){shaftScreens.forEach(screen=>{screen.visible=!value;});this.setInteriorCutaway(value);},setInteriorCutaway(value){penetrationSleeves.forEach(sleeve=>{sleeve.visible=!value;});interiorWalls.forEach(wall=>{wall.full.visible=!value;wall.low.visible=value;});},slab:.23,backWall,leftWall,group:architecture,roof,rooms:occupied,b1Label:"B1 · 水机机房",roofLabel:"屋面"};
}

export function installBuildingViews(exhibit,architecture,{floors,roof,kind="valves"}) {
  const nav=document.createElement("nav");nav.className="building-navigation";nav.setAttribute("aria-label","建筑分区");
  const firstRoom=kind==="terminal"?floors[1]:floors[0];
  const views=[
    {name:"整栋建筑",section:Infinity,position:[28,roof+15,39],target:[-1.5,roof*.47,.1]},
    {name:"房间与紧凑管井",section:firstRoom+3.08,position:[9,firstRoom+9,16],target:[-1.8,firstRoom+1.45,-.1]},
    ...(kind==="terminal"?[{name:"新风路径",section:3.08,position:[15,14,23],target:[-1.3,1.4,.1]}]:[{name:"B1 水机房",section:3.8,position:[13,10,20],target:[-1,1.3,-.1]}]),
    ...(kind==="tower"?[{name:"屋面三塔",section:Infinity,position:[16,roof+12,22],target:[-.4,roof+1,.3]}]:[])
  ];
  nav.innerHTML=views.map((view,index)=>'<button type="button" data-building-view="'+index+'">'+view.name+'</button>').join("");
  document.body.append(nav);
  if(kind==="valves"){
    let equipmentCloseup=false;
    exhibit.onFrame(()=>{
      const distance=exhibit.camera.position.distanceTo(exhibit.controls.target);
      const next=distance<(equipmentCloseup?20:16);
      if(next===equipmentCloseup)return;
      equipmentCloseup=next;
      architecture.group.visible=!equipmentCloseup;
    });
  }
  function select(index){
    document.dispatchEvent(new Event("close-construction"));document.dispatchEvent(new Event("close-installation"));document.dispatchEvent(new Event("inspect-cabinet"));
    architecture.setConstructionView(false);architecture.backWall.visible=true;architecture.leftWall.visible=true;architecture.setInteriorCutaway(false);
    document.body.dataset.buildingView=index===0?"overview":index===1?"rooms":kind==="terminal"?"air":"plant";
    exhibit.world.visible=true;exhibit.setSection(views[index].section);exhibit.setView(views[index].position,views[index].target);
    const labelFloor=index===1?firstRoom:-Infinity;
    const labelPosition=new THREE.Vector3();
    exhibit.setLabelFilter(object=>kind==="valves"&&index===2?object.element.matches('.tag-riser, .tag-chiller'):(object.parent===exhibit.world?object:object.parent).getWorldPosition(labelPosition).y>=Math.min(labelFloor,exhibit.controls.target.y-1.5));
    nav.querySelectorAll("[data-building-view]").forEach((button,item)=>button.setAttribute("aria-pressed",String(item===index)));
  }
  nav.addEventListener("click",event=>{const button=event.target.closest("button");if(button)select(Number(button.dataset.buildingView));});
  select(kind==="valves"?2:1);
  return {select};
}
