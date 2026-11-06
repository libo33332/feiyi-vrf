import { THREE,box,cyl,mat } from "./kit/equipment.js";
import { sensorAsset,signalCable } from "./kit/sensors.js";

export function buildAirEquipment(exhibit,parent) {
  const metal=mat("#a9b8bd",{metal:.72,rough:.35});
  const dark=mat("#354b53",{metal:.45,rough:.4});
  const fan=new THREE.Group();
  fan.name="EF-101-inline-exhaust-fan";
  fan.position.set(.75,2.75,-4.3);
  fan.rotation.y=Math.PI/2;
  parent.add(fan);
  box(fan,[.49,.43,.46],[0,0,0],mat("#8babae",{metal:.6,transparent:true,opacity:.32,depthWrite:false}));
  for(const depth of [-.25,.25]) {
    for(const side of [-1,1]) {
      box(fan,[.52,.025,.035],[0,side*.22,depth],metal);
      box(fan,[.025,.44,.035],[side*.25,0,depth],metal);
      for(const other of [-1,1]) cyl(fan,.014,.05,[side*.23,other*.2,depth],dark,{axis:"z",segments:6});
    }
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.175,.017,10,32),metal);
    ring.position.z=depth;
    fan.add(ring);
  }
  const rotor=new THREE.Group();
  fan.add(rotor);
  cyl(rotor,.052,.17,[0,0,0],dark,{axis:"z"});
  for(let bladeIndex=0;bladeIndex<7;bladeIndex++) {
    const bladePivot=new THREE.Group();
    bladePivot.rotation.z=bladeIndex*Math.PI*2/7;
    rotor.add(bladePivot);
    const blade=box(bladePivot,[.065,.12,.018],[.023,.105,0],metal);
    blade.rotation.y=.4;
    blade.rotation.z=-.28;
  }
  box(fan,[.12,.1,.1],[.12,.25,0],dark);
  for(const depth of [-.18,.18]) {
    box(fan,[.58,.025,.04],[0,-.24,depth],metal);
    for(const side of [-1,1]) {
      cyl(fan,.009,.56,[side*.275,.04,depth],metal,{segments:10});
      box(fan,[.08,.02,.08],[side*.275,.33,depth],metal);
    }
  }
  exhibit.tag(fan,'EF-101 · 调速排风机 <b data-screen="exhaustProof"></b>',[0,.34,0],"tag tag-near tag-node");
  exhibit.focusable(fan,{dir:[1,.6,1],dist:1.9});
  const fanProof=sensorAsset(parent,"air-dp",[.75,2.91,-3.97]);
  signalCable(parent,[[.73,2.82,-3.95],[.48,2.82,-3.95],[.48,2.75,-4.15]],"#aa6050");
  signalCable(parent,[[.77,2.82,-3.95],[1.02,2.82,-3.95],[1.02,2.75,-4.15]],"#436a8e");
  exhibit.tag(fanProof.group,'DPS-EF · 排风运行证明',[0,.2,0],"tag tag-near tag-node");
  signalCable(parent,[[.83,2.91,-3.97],[.83,2.98,-3.97],[-8.1,2.98,-3.97],[-8.1,2.98,2.6],[-8.1,1.7,2.6]],"#53676d");
  function station(kind,position,rotation=0) {
    const holder=new THREE.Group();
    holder.name=`AF-${kind}-averaging-station`;
    holder.position.set(...position);
    holder.rotation.y=rotation;
    parent.add(holder);
    for(const level of [-.085,0,.085]) {
      cyl(holder,.007,.38,[0,level,0],metal,{axis:"x",segments:10});
      for(const offset of [-.12,0,.12]) cyl(holder,.0025,.003,[offset,level,.007],dark,{axis:"z",segments:6});
    }
    cyl(holder,.01,.27,[.21,0,0],metal,{segments:10});
    box(holder,[.06,.08,.05],[.23,.12,0],metal);
    const transmitter=sensorAsset(holder,"air-dp",[.34,.1,.04]);
    signalCable(holder,[[.318,.01,.058],[.28,-.04,.058],[.21,-.04,0]],"#aa6050");
    signalCable(holder,[[.362,.01,.058],[.29,-.09,.058],[.21,-.09,-.03]],"#436a8e");
    exhibit.tag(transmitter.group,`AF-${kind==="outdoor"?"OA":"EA"}01 · 风量测站 <b data-screen="measured-${kind}"></b>`,[0,.2,0],"tag tag-near tag-node");
    exhibit.focusable(holder,{dir:[1,.5,1],dist:1.3});
    return holder;
  }
  station("outdoor",[-2.8,2.25,-3.25]);
  station("exhaust",[1.65,2.75,-4.3],Math.PI/2);
  signalCable(parent,[[-2.46,2.35,-3.21],[-2.46,2.98,-3.21],[-2.46,2.98,-3.65],[-8.1,2.98,-3.65],[-8.1,2.98,2.6],[-8.1,1.7,2.6]],"#53676d");
  signalCable(parent,[[1.69,2.85,-4.64],[1.69,2.98,-4.64],[-8.1,2.98,-4.64],[-8.1,2.98,2.6],[-8.1,1.7,2.6]],"#53676d");
  signalCable(parent,[[5.65,2.75,-4.6],[5.65,2.98,-4.6],[-8.1,2.98,-4.6],[-8.1,2.98,2.6],[-8.1,1.7,2.6]],"#53676d");
  signalCable(parent,[[-3.4,2.75,-3.95],[-3.4,2.98,-3.95],[-3.4,2.98,-3.65],[-8.1,2.98,-3.65],[-8.1,2.98,2.6],[-8.1,1.7,2.6]],"#53676d");
  exhibit.onFrame((delta,result)=>{rotor.rotation.z-=delta*result.exhaustSpeed*18;});
  return {fan};
}
