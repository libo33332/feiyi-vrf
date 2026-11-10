import {THREE,ceilingFcu,pipe,tee,SUP,RET,DRAIN,valveBody,actuator,box,mat} from './kit/equipment.js';
import {manualValve,strainer,zone} from './engineering.js';
import {sensorAsset,signalCable} from './kit/sensors.js';
import {fitCabinet} from './kit/cabinet-fitout.js';
import {presenceSensor,installRoomEnvironment} from './room-devices.js';

// One authoritative model per actual room: both FCUs are on 3F.
export function buildRoomFloor(exhibit){
  const world=exhibit.world,floor=6.6;
  const rooms=[],roomAccessories=[],roomZones=[],meterGroups=[],panSensors=[],panWater=[];
  [-3.2,3.6].forEach((cx,index)=>{
    const code=301+index,ys=floor+2.72-index*.16,yr=floor+2.6-index*.20;
    const sz=index===0?-2.8:-3.25,rz=index===0?-1.9:-.95;
    const fanCoil=ceilingFcu(world,[cx,floor,-2.65],{slabUnder:2.97});fanCoil.g.name=`FCU-${code}`;
    fanCoil.air=exhibit.airFlow(fanCoil.outlet);
    fanCoil.tagObj=exhibit.tag(fanCoil.g,`${code} 风盘 <b data-screen="r${index}"></b>`,[0,.18,.4],'tag tag-main');
    exhibit.focusable(fanCoil.g,{dir:[.3,-.25,1],dist:3,lift:-.4,tag:fanCoil.tagObj});
    const sp=[-7.05,ys,-2.8],rp=[-7.25,yr,-1.9];
    pipe(world,[sp,[-7.05,ys,sz],[cx+.8,ys,sz],[cx+.8,fanCoil.supPort[1],sz],[cx+.8,fanCoil.supPort[1],fanCoil.supPort[2]],fanCoil.supPort],.022,SUP,{circuit:'r'+index,gaps:[{at:[-6.7,ys,sz],length:.26},{at:[-6.15,ys,sz],length:.27}]});
    pipe(world,[fanCoil.retPort,[cx+.75,fanCoil.retPort[1],fanCoil.retPort[2]],[cx+.75,yr,fanCoil.retPort[2]],[cx+.75,yr,rz],[-7.25,yr,rz],rp],.022,RET,{circuit:'r'+index,gaps:[{at:[-4.95,yr,rz],length:.26},{at:[-5.55,yr,rz],length:.26}]});
    pipe(world,[fanCoil.drain,[cx+.9,floor+2.48,-2.6],[cx+.9,floor+2.48,-2.2],[-7.6,floor+2.42-index*.1,-2.2]],.025,DRAIN,{circuit:'r'+index});
    tee(world,sp,SUP,.07);tee(world,rp,RET,.07);manualValve(world,[-6.7,ys,sz]);strainer(world,[-6.15,ys,sz]);manualValve(world,[-4.95,yr,rz]);
    const motor=actuator(world,valveBody(world,[-5.55,yr,rz],{along:'x',r:.022,length:.26}));roomAccessories.push(motor);
    exhibit.tag(motor.g,`CV-${code} · 房间水阀`,[0,.2,0],'tag tag-near');
    const meter=new THREE.Group();meter.name=`paired-water-temperature-${code}`;world.add(meter);meterGroups.push(meter);
    for(const [letter,point,screen]of[['S',[-5.65,ys+.03,sz],'ts'+index],['R',[-6.8,yr+.03,rz],'tr'+index]]){
      const sensor=sensorAsset(meter,'immersion',point);exhibit.tag(sensor.group,`TT-${letter}${code} <b data-screen="${screen}"></b>`,[0,.20,0],'tag tag-near tag-node');
    }
    const side=index===0?-4.1:1.05;
    const control=exhibit.piece('F18G');control.position.set(side,floor+1.3,-.45);control.rotation.y=Math.PI/2;control.userData.permanent=true;control.add(exhibit.product('F18G',1.6));
    exhibit.tag(control,`F18G-${code} <b data-screen="thermostat${index}"></b>`,[0,.32,.05],'tag tag-near');
    box(world,[.02,.09,.09],[side,floor+1.25,.35],mat('#f1f1ee'));
    const card=box(world,[.004,.085,.054],[side+.02,floor+1.27,.35],mat('#2f7fe0'));exhibit.tag(world,`门卡-${code} <b data-screen="card${index}"></b>`,[side+.2,floor+1.5,.35],'tag tag-dim');
    presenceSensor(exhibit,[cx,floor+2.955,.25],index);
    const panSensor=sensorAsset(world,'condensate',[cx+.45,floor+2.69,-2.345],{rotation:[0,Math.PI,0]});panSensors.push(panSensor);
    exhibit.tag(panSensor.group,`LS-HH${code} <b data-screen="pan${index}"></b>`,[0,.17,.1],'tag tag-near tag-node');
    signalCable(world,[[cx+.39,floor+2.725,-2.387],[cx+.37,floor+2.8,-2.42],[cx-.65,floor+2.8,-2.92]]);
    panWater.push(box(world,[1.02,.012,.23],[cx,floor+2.69,-2.47],mat('#238dba',{transparent:true,opacity:.6,depthWrite:false})));
    roomZones.push(zone(world,[-5.65,yr-.3,rz],[2.1,.65,.6]));
    sensorAsset(world,'air-dp',[cx-.61,floor+2.79,-2.68],{rotation:[0,-Math.PI/2,0]});
    for(const [offset,z,color]of[[-.628,-2.999,'#aa6050'],[-.628,-2.945,'#436a8e']])signalCable(world,[[cx+offset,floor+2.7,z+.3],[cx-.64,floor+2.67,z],[cx-.4,floor+2.81,z]],color);
    sensorAsset(world,'air-velocity',[cx,floor+2.615,-2.015]);
    exhibit.tag(world,`DPT-F${code} <b data-screen="filterDp${index}"></b>`,[cx-.61,floor+3.02,-2.68],'tag tag-near tag-node');
    exhibit.tag(world,`AV-${code} <b data-screen="airVelocity${index}"></b>`,[cx,floor+2.35,-2.015],'tag tag-near tag-node');
    rooms.push({f:fanCoil,card});
  });
  // Both floors retain a dry electrical box; only 3F has FCU branches.
  const roomCabinets=[3.3,6.6].map((level,index)=>{
    const big=index===0; // 1F 这台搬到夹层做恒压差 / 变风量控制柜：加宽加厚，装得下变频器
    const cabinet=exhibit.cabinet({at:[-7.78,level+1,.6],rotY:Math.PI/2,w:big?1:.7,h:big?1.1:.8,d:big?.45:.25,plate:index===0?['风机控制','FQ31 / FQ24 / 变频器']:[`${index+2}F 左侧设备间`,'配电 / 普通电表'],fly:true,fitout:true});fitCabinet(cabinet,big?'fan':'room');
    const sw=exhibit.product('4G开关',1.2);sw.position.set(big?-.3:-.13,big?.8:.575,.012);cabinet.inside.add(sw);
    const meter=exhibit.product('电表',1.2);meter.position.set(big?-.05:.09,big?.815:.59,.012);cabinet.inside.add(meter);
    exhibit.tag(cabinet.g,index===0?'风机控制柜 · FQ31 / FQ24 / 变频器 / FQ22':`${index+2}F · 4G 开关 / 电表`,[0,big?1.3:1,big?.3:.18],'tag tag-near');return cabinet;
  });
  installRoomEnvironment(exhibit);
  return {ROOMS:rooms,ROOM_CABINETS:roomCabinets,roomAccessories,roomZones,meterGroups,panSensors,panWater};
}
