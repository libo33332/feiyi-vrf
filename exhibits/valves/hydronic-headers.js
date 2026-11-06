import {THREE,box,cyl,mat,pipe,SUP,RET,DRAIN,valveBody,actuator} from './kit/equipment.js';
import {manualValve} from './engineering.js';
import {CHILLED_RISERS,HYDRONIC_BRANCHES,RISER_SEGMENTS} from './hydronic-layout.mjs';
import {PLANT_LAYOUT} from './plant-layout.mjs';

export function electricValve(parent,point,along='x'){
 const group=new THREE.Group();group.position.set(...point);parent.add(group);
 if(along==='y')group.rotation.z=Math.PI/2;
 if(along==='z')group.rotation.y=Math.PI/2;
 const top=valveBody(group,[0,0,0],{along:'x'}),drive=actuator(group,top);
 group.userData.electricIsolation=true;
 return {group,set(value){drive.pointer.rotation.y=(1-value)*Math.PI/2;group.userData.open=value;top.detail.parts.forEach(part=>{if(part.userData.role==='disc')part.rotation.y=value*Math.PI/2;});}};
}

export function buildChilledWaterRisers(exhibit){
 const world=exhibit.world,steel=mat('#a6b7bb',{metal:.72,rough:.35});
 const returnValve=electricValve(world,PLANT_LAYOUT.returnIsolation,'y');
 returnValve.group.name='XV-R';
 RISER_SEGMENTS.forEach(segment=>{
   pipe(world,segment.supply,CHILLED_RISERS.radius,SUP,{circuit:`riser${segment.id}`});
   pipe(world,segment.return,CHILLED_RISERS.radius,RET,{circuit:`riser${segment.id}`,gaps:segment.id===0?[{at:PLANT_LAYOUT.returnIsolation,length:.43}]:[]});
   exhibit.flowing(`riser${segment.id}`,result=>result.q.slice(segment.id).some(flow=>flow>.001));
 });
 for(const horizontal of [-4,-1,2]){
   box(world,[.035,.9,.035],[horizontal,3.55,2.85],steel);
   const clamp=new THREE.Mesh(new THREE.TorusGeometry(.082,.009,6,20),steel);
   clamp.rotation.y=Math.PI/2;clamp.position.set(horizontal,3.1,2.85);world.add(clamp);
 }
 for(const [horizontal,depth,height]of[[4.55,-2.8,2.8],[4.3,-1.9,.85]]){
   pipe(world,[[horizontal,height,depth],[horizontal,.25,depth],[horizontal,.25,depth+.4],[horizontal,.12,depth+.4]],.018,DRAIN,{circuit:'drain',gaps:[{at:[horizontal,.25,depth+.2],length:.208}]});
   manualValve(world,[horizontal,.25,depth+.2],'z',{scale:.8});
   box(world,[.3,.025,.3],[horizontal,.025,depth+.4],mat('#53666b'));
 }
 const top=HYDRONIC_BRANCHES.at(-1).returnStart;
 cyl(world,.018,.16,[top[0],top[1]+.08,top[2]],steel,{segments:12});
 cyl(world,.045,.12,[top[0],top[1]+.22,top[2]],mat('#b39b61',{metal:.6}),{segments:16});
 exhibit.tag(world,'一用一备 → 供回水总立管 → 各层分支',[-.5,3.45,2.85],'tag tag-plant tag-riser');
 exhibit.tag(returnValve.group,'XV-R · 总回水电动隔离',[.2,-.6,.3],'tag tag-plant tag-riser');
 return returnValve;
}
