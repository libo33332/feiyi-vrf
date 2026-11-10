import { equipmentAsset } from "./detailed-equipment.js";
import { buildCabinetInterior } from "./cabinet-interior.js";
import { mountCabinetProducts } from "./cabinet-products.js";
import { routeServiceWires } from "./service-wiring.js";
import { THREE, box, cyl, mat } from "../../../src/scene-kit.js";

const moduleRow = (labels, start, pitch, height) => labels.map((label,index)=>({kind:"module",x:start+index*pitch,y:height,w:52,h:140,label}));
const terminals = (horizontal,height,count,label,feed=false)=>({kind:"terminals",x:horizontal,y:height,n:count,label,feed});
const layouts = {
  tower: {width:1500,height:1400,rails:[[470,-620,620],[130,-620,620],[-150,-300,300],[-350,-500,500]],ducts:[610,350,-100,-200,-500,-640],items:[...moduleRow(["FQ31","FQ32","FQ22","FQ23","FQ24"],-420,80,470),{kind:"ai6",x:140,y:470,w:105,h:140},{kind:"ai6",x:300,y:470,w:105,h:140},...[-450,-200,50].map(horizontal=>({kind:"vfd",x:horizontal,y:130,w:170,h:310,d:150})),terminals(0,-150,18,"XT-MOTOR",true),terminals(470,120,24,"XT-FIELD"),{kind:"ground",x:-490,y:-580,w:160,h:18}],services:[0,-.35,1],products:["FQ31","FQ32","FQ22","FQ23","FQ24","变频器"]},
  terminal: {width:1200,height:1400,rails:[[450,-480,480],[120,-480,480],[-260,-480,480]],ducts:[600,290,-100,-430,-600],items:[...moduleRow(["FQ31","FQ32","FQ22","FQ23","FQ24"],-350,80,450),{kind:"fq12",x:260,y:450,w:180,h:130},{kind:"vfd",x:320,y:85,w:170,h:310,d:150},...[0,300].map((horizontal,index)=>terminals(horizontal,-260,22,"X"+(index+1))),{kind:"ground",x:-340,y:-520,w:160,h:18}],services:[-.18,.1,.78],products:["FQ31","FQ32","FQ22","FQ23","FQ24","FQ11","FQ71A","变频器"]},
  valves: {width:1000,height:1200,rails:[[360,-380,380],[35,-380,380],[-270,-380,380]],ducts:[500,200,-130,-410,-520],items:[...moduleRow(["FQ31","FQ32","FQ22","FQ23"],-270,80,360),{kind:"ai6",x:190,y:360,w:110,h:140},...[-230,0,230].map((horizontal,index)=>terminals(horizontal,-270,18,"X"+(index+1))),{kind:"ground",x:-240,y:-460,w:150,h:18}],services:[0,.035,1.05],products:["FQ31","FQ32","FQ22","FQ23"]},
  fan: {width:1000,height:1100,rails:[[300,-440,440],[50,-440,440],[-470,-440,440]],ducts:[470,200,-60,-505],items:[terminals(-250,-470,14,"X-LN"),terminals(220,-470,14,"X-IO"),{kind:"ground",x:-380,y:-520,w:120,h:14}],services:[-.27,-.27,.8],products:["4G开关","电表","FQ31","FQ24","FQ22","变频器"]}, // 13 号恒压差 / 变风量柜：加厚到 450 mm，下排装两台变频器
  room: {width:700,height:800,rails:[[245,-230,230],[0,-230,230],[-225,-230,230]],ducts:[340,150,-150,-300,-355],items:[...moduleRow(["4G","电表"],-115,180,245).map(item=>({...item,w:72,h:105})),terminals(-120,-225,20,"X-LN"),terminals(120,-225,20,"X-IO"),{kind:"ground",x:0,y:-330,w:120,h:14}],services:[0,0,.8],products:["4G开关","电表"]}
};

export function fitCabinet(cabinet, kind) {
  const layout = layouts[kind];
  const interior = buildCabinetInterior([cabinet.w,cabinet.h,cabinet.d],{...layout,items:layout.items.filter(item=>!["module","fq12"].includes(item.kind))});
  interior.position.y = cabinet.h/2;
  cabinet.g.add(interior);
  const [horizontal,height,scale] = layout.services;
  const services = equipmentAsset(interior,"services",[horizontal,height,-cabinet.d/2+.026]);
  services.group.scale.setScalar(scale);
  const serviceWiring = routeServiceWires(services, layout.ducts, height, scale);
  cabinet.g.userData.cabinetKind = kind;
  cabinet.g.userData.equipment = ["空气开关","24 V 电源","电能表","继电器","控制模块","端子排","PE 接地排","线槽与编号接线"];
  const products=mountCabinetProducts(cabinet,kind,layout.ducts);
  cabinet.g.userData.ready = Promise.all([interior.userData.ready,services.ready,serviceWiring,products.ready]);
  const ground = layout.items.find(item=>item.kind==="ground");
  const groundPoint = new THREE.Vector3(ground.x*.001,cabinet.h/2+ground.y*.001,-cabinet.d/2+.04);
  const bond = new THREE.Mesh(new THREE.BufferGeometry(),mat("#c9bc24"));
  cabinet.g.add(bond);
  let previousAngle = Infinity;
  cabinet.onDoorFrame = ()=>{
    if(Math.abs(previousAngle-cabinet.pivot.rotation.y)<.001) return;
    previousAngle=cabinet.pivot.rotation.y;
    cabinet.g.updateMatrixWorld(true);
    const doorPoint=cabinet.g.worldToLocal(cabinet.pivot.localToWorld(new THREE.Vector3(.12,.14,-.012)));
    const hinge=new THREE.Vector3(-cabinet.w/2+.025,.09,cabinet.d/2-.03);
    const loop=hinge.clone().lerp(doorPoint,.5).add(new THREE.Vector3(0,-.055,-.025));
    const path=new THREE.CatmullRomCurve3([groundPoint,hinge,loop,doorPoint]);
    bond.geometry.dispose();
    bond.geometry=new THREE.TubeGeometry(path,32,.004,7,false);
  };
  cabinet.onDoorFrame();
  cyl(cabinet.pivot,.008,.008,[.12,.14,-.012],mat("#b99f56",{metal:.8}),{axis:"z",segments:10});
  for (let index=0;index<6;index++) {
    const horizontal = (index-2.5)*cabinet.w*.09;
    cyl(cabinet.g,.016,.033,[horizontal,-.009,-cabinet.d*.18],mat("#6e777d"),{segments:6});
    cyl(cabinet.g,.01,.055,[horizontal,-.04,-cabinet.d*.18],mat("#252e34"),{segments:10});
  }
  box(cabinet.g,[cabinet.w*.7,.012,.025],[0,.045,-cabinet.d/2+.06],mat("#a1a8ac",{metal:.6}));
  layout.products.forEach(name=>cabinet.products.add(name));
  return interior;
}

export function cabinetAccess(exhibit, cabinets) {
  const controls = document.createElement("div");
  controls.className = "cabinet-access";
  cabinets.forEach(([cabinet,label,section])=>{
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click",()=>{
      document.dispatchEvent(new Event("inspect-cabinet"));
      exhibit.setSection(section);
      cabinet.inspect();
    });
    controls.append(button);
  });
  document.querySelector(".presentation-detail-content").prepend(controls);
  const mainAccess=controls.firstElementChild;
  mainAccess.className="equipment-open";
  mainAccess.textContent="飞奕组空控制柜 · 打开柜内";
  document.querySelector(".presentation-details").before(mainAccess);
}
