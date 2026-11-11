import { FY } from "./single-floor.js";
import { sensorAsset, signalCable } from "./kit/sensors.js";
import { THREE, box, cyl, mat } from "./kit/equipment.js";
import { AIR_NODES, AIR_PATHS, AIR_COLORS } from "./air-paths.mjs";
import { buildAirEquipment } from "./air-equipment.js";

export function buildVentilation(exhibit) {
  const group=new THREE.Group();
  group.name="ahu-connected-ventilation";
  exhibit.world.add(group);
  const animations=[];
  const up=new THREE.Vector3(0,1,0);
  const steel=mat("#b8c6ca",{metal:.65,rough:.4});
  const white=mat("#f0f4f2",{metal:.25,rough:.4});
  function frame(parent,width,height,depth,position,material=steel) {
    const holder=new THREE.Group();
    holder.position.set(...position);
    parent.add(holder);
    for(const side of [-1,1]) {
      box(holder,[width+.05,.025,depth],[0,side*height/2,0],material);
      box(holder,[.025,height,depth],[side*width/2,0,0],material);
    }
    return holder;
  }
  function pathGeometry(path) {
    const before=group.children.length;
    const points=path.points.map(point=>new THREE.Vector3(point[0],FY(point[1]),point[2])); // 一层方案：风路坐标换算到 组空在屋面、房间在地面
    const curve=new THREE.CurvePath();
    const color=AIR_COLORS[path.flow];
    const shellMaterial=mat(color,{transparent:true,opacity:.16,depthWrite:false,metal:.2,rough:.35}).clone(); // 风管外壳调淡，让里面的粒子更清楚
    const shells=[];
    points.slice(1).forEach((end,index)=>{
      const start=points[index];
      const distance=start.distanceTo(end);
      if(distance<.001)return;
      curve.add(new THREE.LineCurve3(start,end));
      if(path.open)return;
      const middle=start.clone().add(end).multiplyScalar(.5);
      const shell=box(group,[path.size[0],path.size[1],distance],middle.toArray(),shellMaterial,{cast:false,receive:false});
      shell.lookAt(end);
      const edges=new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry),new THREE.LineBasicMaterial({color,transparent:true,opacity:.22}));
      shell.add(edges);
      shells.push(shell);
      if(Math.abs(start.y-end.y)<.01&&distance>.9&&middle.y>2&&middle.y<3.3){
        const across=new THREE.Vector3().subVectors(end,start).normalize().cross(up).multiplyScalar(path.size[0]/2+.06);
        const bar=box(group,[path.size[0]+.18,.035,.05],[middle.x,middle.y-path.size[1]/2-.03,middle.z],steel);
        bar.rotation.y=Math.atan2(end.x-start.x,end.z-start.z);
        for(const side of [-1,1]){
          const elevation=middle.y-path.size[1]/2-.03;
          const slab=middle.y>3.3?6.36:3.06;
          cyl(group,.008,slab-elevation,[middle.x+across.x*side,(slab+elevation)/2,middle.z+across.z*side],steel,{segments:8});
        }
      }
      const joints=Math.max(1,Math.ceil(distance/1.25));
      for(let joint=0;joint<=joints;joint++) {
        const flange=frame(group,path.size[0],path.size[1],.035,start.clone().lerp(end,joint/joints).toArray());
        flange.quaternion.copy(shell.quaternion);
      }
    });
    const length=curve.getLength();
    // 粒子流：原来的箭头换成沿风路流动的小光点，每个粒子在风管截面内随机偏开一点，看起来是一股气流
    const count=Math.max(12,Math.round(length*(path.open?9:16)));
    const spread=path.open?.08:Math.min(path.size?.[0]??.3,path.size?.[1]??.3)*.36;
    const offsets=Array.from({length:count},()=>[(Math.random()-.5)*2*spread,(Math.random()-.5)*2*spread,Math.random(),.7+Math.random()*.6]);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*3),3));
    const particles=new THREE.Points(geometry,new THREE.PointsMaterial({color:new THREE.Color(color).multiplyScalar(.85),size:.1,transparent:true,opacity:.95,depthWrite:false}));
    particles.frustumCulled=false;
    group.add(particles);
    // 方向指引：每个粒子身后拖两节渐淡的小尾巴，像彗星一样能看出往哪流；另外每隔约 2.5 m 放一个很淡的小箭头
    const TAIL=2,tailGeo=new THREE.BufferGeometry();
    tailGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*TAIL*3),3));
    const tail=new THREE.Points(tailGeo,new THREE.PointsMaterial({color:new THREE.Color(color).multiplyScalar(.85),size:.065,transparent:true,opacity:.4,depthWrite:false}));
    tail.frustumCulled=false;
    group.add(tail);
    const guideMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.35,depthWrite:false});
    const guides=Array.from({length:Math.max(1,Math.round(length/2.5))},()=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.05,.13,8),guideMat);group.add(m);return m;});
    animations.push({path,curve,length,particles,offsets,tail,TAIL,guides,shellMaterial,shells,phase:0});
    group.children.slice(before).forEach(child=>{child.userData.fixed=true;});
  }
  AIR_PATHS.forEach(pathGeometry);
  const plenum=box(group,[.64,.57,.56],AIR_NODES.mix,mat("#63ada4",{transparent:true,opacity:.18,depthWrite:false,metal:.4}));
  plenum.name="outside-return-mixing-plenum";
  const dampers=[];
  function damper(position,color,kind,rotation=0,width=.44,height=.34) {
    const holder=frame(group,width,height,.18,position);
    holder.name="motorized-damper-"+kind;
    holder.rotation.y=rotation;
    const blades=[];
    for(let index=0;index<3;index++) blades.push(box(holder,[width-.04,(height-.04)/3,.012],[0,(index-1)*(height-.03)/3,0],mat(color,{metal:.5})));
    box(holder,[.12,.17,.11],[width/2+.08,0,0],mat("#e5b34b",{rough:.45}));
    cyl(holder,.018,.15,[width/2+.02,0,0],steel,{axis:"x",segments:10});
    dampers.push({blades,kind,angle:0});
    return holder;
  }
  damper([-2.8,2.25,-4.25],AIR_COLORS.outdoor,"outdoor");
  damper([-6.05,2.75,-4.6],AIR_COLORS.exhaust,"exhaust");
  damper([-3.4,2.75,-3.65],AIR_COLORS.recirculated,"recirculated",Math.PI/2);
  damper(AIR_NODES.inletDamper,AIR_COLORS.mixed,"inlet",-Math.PI/2,.46,.36);
  damper(AIR_NODES.outletDamper,AIR_COLORS.supply,"outlet",-Math.PI/2,.56,.4);
  for(const [kind,position]of[["inlet",AIR_NODES.inletPressure],["outlet",AIR_NODES.outletPressure]]) {
    const transmitter=sensorAsset(group,"air-dp",position);
    transmitter.group.name="PT-"+kind;
    const horizontal=position[0];
    box(group,[.16,.2,.018],[horizontal,1.32,kind==="inlet"?-1.865:-1.815],steel);
    for(const side of [-1,1])cyl(group,.008,.07,[horizontal+side*.055,1.34,-1.78],steel,{axis:"z",segments:6});
    signalCable(group,[[horizontal-.022,1.25,-1.702],[horizontal-.022,1.16,-1.72],[horizontal,1.1,kind==="inlet"?-1.87:-1.82]],"#aa6050");
    signalCable(group,[[horizontal+.022,1.25,-1.702],[horizontal+.022,1.20,-1.60]],"#436a8e");
    signalCable(group,[[horizontal+.08,1.34,-1.69],[horizontal+.08,2.98,-1.69],[-8.1,2.98,-1.69],[-8.1,2.98,2.6],[-8.1,1.7,2.6]]);
    exhibit.tag(transmitter.group,'PT-'+(kind==="inlet"?"IN · 进风静压":"OUT · 出风静压")+' <b data-screen="'+kind+'Pressure"></b>',[0,.21,0],"tag tag-near tag-node");
    exhibit.focusable(transmitter.group,{dir:[.3,.3,1],dist:1.3});
  }
  exhibit.tag(group,'MD-IN · 进风调节阀 <b data-screen="inletDamper"></b>',[-2.55,1.72,-1.85],"tag tag-near tag-node");
  exhibit.tag(group,'MD-OUT · 出风调节阀 <b data-screen="outletDamper"></b>',[3.4,1.72,-1.85],"tag tag-near tag-node");
  for(const [kind,position]of[["inlet",AIR_NODES.inletDamper],["outlet",AIR_NODES.outletDamper]])signalCable(group,[[position[0],position[1],position[2]+.4],[position[0],2.98,position[2]+.4],[-8.1,2.98,position[2]+.4],[-8.1,2.98,2.6],[-8.1,1.7,2.6]]);
  buildAirEquipment(exhibit,group);
  exhibit.tag(group,'MD-EA · 排风阀 <b data-screen="exhaustDamper"></b>',[-6.05,3.02,-4.5],"tag tag-near tag-node");
  exhibit.tag(group,'MD-RA · 再循环阀 <b data-screen="returnDamper"></b>',[-3.4,3.02,-3.65],"tag tag-near tag-node");
  const damperMotor=[-2.5,2.25,-4.25];
  for(const [kind,position] of [["outdoor",AIR_NODES.outside],["exhaust",AIR_NODES.exhaust]]) {
    const opening=frame(group,.68,.51,.18,position,white);
    opening.rotation.y=Math.PI;
    for(let blade=0;blade<6;blade++) {
      const louver=box(opening,[.63,.055,.13],[0,-.21+blade*.084,.03],steel);
      louver.rotation.x=-.45;
    }
    box(opening,[.76,.045,.32],[0,.29,.07],white);
    box(opening,[.72,.54,.015],[0,0,-.1],mat(AIR_COLORS[kind],{transparent:true,opacity:.18,depthWrite:false}));
    if(kind!=="exhaust")for(const side of [-1,1]) box(group,[.035,position[1]-.2,.035],[position[0]+side*.32,(position[1]-.2)/2,.3+position[2]],steel); // 排风百叶的落地支腿不要
  }
  AIR_NODES.diffusers.forEach((position,index)=>{
    const holder=new THREE.Group();
    holder.position.set(...position);
    group.add(holder);
    const rim=frame(holder,.65,.65,.05,[0,0,0],white);
    rim.rotation.x=Math.PI/2;
    for(let level=0;level<4;level++) {
      const grille=frame(holder,.52-level*.11,.52-level*.11,.018,[0,-.018-level*.025,0],white);
      grille.rotation.x=Math.PI/2;
    }
    for(const side of [-1,0,1]) pathGeometry({id:`room-supply-${index}-${side}`,flow:"supply",share:.5,open:true,points:[[position[0]+side*.1,position[1]-.12,position[2]],[position[0]+side*.23,position[1]-.75,position[2]-.2],[position[0]+side*.4,position[1]-1.4,position[2]-.4]]});
  });
  AIR_NODES.returnGrilles.forEach((position,index)=>{
    const grille=frame(group,.65,.48,.06,position,white);
    grille.rotation.x=Math.PI/2;
    for(let blade=0;blade<7;blade++)box(grille,[.6,.025,.035],[0,-.2+blade*.065,0],steel);
    for(const side of [-1,0,1])pathGeometry({id:`room-return-${index}-${side}`,flow:"return",share:.5,open:true,points:[[position[0]+side*.3,position[1]-1.3,position[2]-.35],[position[0]+side*.15,position[1]-.6,position[2]-.15],position]});
  });
  const outsideArrow=[[-2.8,2.25,-5.9],AIR_NODES.outside];
  pathGeometry({id:"outside-intake",flow:"outdoor",open:true,points:outsideArrow});
  pathGeometry({id:"outside-exhaust",flow:"exhaust",open:true,points:[AIR_NODES.exhaust,[-6.05,2.75,-5.9]]});
  exhibit.tag(group,'室外新风 · 吸入 <b data-screen="air-outdoor"></b>',[-2.8,2.9,-5.0],"tag tag-air tag-air-outdoor");
  exhibit.tag(group,'2F 两房送风 · 向下送出 <b data-screen="air-supply"></b>',[1.5,6.32,2.35],"tag tag-air tag-air-supply");
  exhibit.tag(group,'2F 回风 → 1F 组空 <b data-screen="air-return"></b>',[4.6,5.9,3.1],"tag tag-air tag-air-return");
  exhibit.tag(group,'左侧管井 · 送风 ↑ / 回风 ↓',[-5.6,4.5,1.15],"tag tag-air");
  exhibit.tag(group,'室外排风 · 排出 <b data-screen="air-exhaust"></b>',[-6.05,3.02,-5.4],"tag tag-air tag-air-exhaust");
  exhibit.tag(group,'新风阀 <b data-screen="outdoor"></b>',[-2.55,2.65,-4.25],"tag tag-near tag-node");
  const _x=new THREE.Vector3(),_y=new THREE.Vector3();
  exhibit.onFrame((delta,result,state,transitionDelta)=>{
    dampers.forEach(damper=>{
      damper.angle+=(result.damperPositions[damper.kind]*Math.PI/2-damper.angle)*(1-Math.exp(-transitionDelta/.45));
      damper.blades.forEach(blade=>{blade.rotation.x=damper.angle;});
    });
    for(const animation of animations) {
      const airflow=(exhibit.state.airOverride?.[animation.path.flow]??result.airflows[animation.path.flow])*(animation.path.share??1); // 恒压差控制时由 pressure-control.js 给风量
      // 恒压差控制：整体流速 airSpeed 倍；正在被调节的那股风 airBoost 倍更快、粒子更大更亮，其余调淡
      const boost=exhibit.state.airBoost?.[animation.path.flow]??(exhibit.state.airBoost?0.6:1);
      animation.phase=(animation.phase+delta*(airflow/6000)*1.4*(exhibit.state.airSpeed??1)*boost/animation.length)%1;
      const pm=animation.particles.material;
      pm.userData.base??=pm.color.clone();
      const tint=exhibit.state.airTint?.[animation.path.flow]; // 场景 03：送风越冷粒子越蓝
      pm.color.copy(tint??pm.userData.base);
      pm.size+=((boost>1?.17:boost<1?.07:.1)-pm.size)*Math.min(1,delta*6);
      pm.opacity+=((boost<1?.35:.95)-pm.opacity)*Math.min(1,delta*6);
      animation.tail.material.opacity=boost<1?.15:boost>1?.6:.4;
      animation.shellMaterial.color.set(airflow>0?AIR_COLORS[animation.path.flow]:"#a6afb2");
      animation.particles.visible=animation.tail.visible=airflow>0;
      animation.guides.forEach(g=>{g.visible=airflow>0;});
      if(airflow>0){
        const attr=animation.particles.geometry.attributes.position;
        animation.offsets.forEach(([a,b,start,speed],index)=>{
          const along=(animation.phase*speed+start)%1;
          const p=animation.curve.getPointAt(along),t=animation.curve.getTangentAt(along);
          const side=Math.abs(t.y)>.9?_x.set(1,0,0):_x.crossVectors(t,up).normalize();
          const lift=_y.crossVectors(side,t).normalize();
          attr.setXYZ(index,p.x+side.x*a+lift.x*b,p.y+side.y*a+lift.y*b,p.z+side.z*a+lift.z*b);
          for(let k=1;k<=animation.TAIL;k++){
            const q=animation.curve.getPointAt(((along-k*.09/animation.length)%1+1)%1);
            animation.tail.geometry.attributes.position.setXYZ(index*animation.TAIL+k-1,q.x+side.x*a+lift.x*b,q.y+side.y*a+lift.y*b,q.z+side.z*a+lift.z*b);
          }
        });
        attr.needsUpdate=true;
        animation.tail.geometry.attributes.position.needsUpdate=true;
        animation.guides.forEach((g,i)=>{
          const u=((i+.5)/animation.guides.length+animation.phase*.25)%1;
          g.position.copy(animation.curve.getPointAt(u));
          g.quaternion.setFromUnitVectors(up,animation.curve.getTangentAt(u));
        });
      }
    }
  });
  signalCable(group,[damperMotor,[-2.5,2.98,-4.25],[-8.1,2.98,-4.25],[-8.1,2.98,2.6],[-8.1,1.7,2.6]]);
  return {group,damperMotor};
}

export function installAirControl(exhibit) {
  const panel=document.querySelector("[data-panel]");
  const card=document.createElement("section");
  card.className="air-control";
  card.setAttribute("aria-label","二层房间空气路径");
  card.innerHTML='<div class="air-control-head"><strong>空气从哪里来，到哪里去</strong><button type="button" data-air-toggle></button></div><div class="air-flow-key"></div><small>风量为示意值 · 停机时所有气流停止</small>';
  const entries=[["outdoor","↘","室外新风"],["supply","↓","送入 2F 两房"],["return","↑","2F 回至组空"],["exhaust","↗","排至室外"]];
  card.querySelector(".air-flow-key").innerHTML=entries.map(([key,arrow,title])=>`<div style="--air-color:${AIR_COLORS[key]}" data-air="${key}"><i>${arrow}</i><span>${title}<b></b></span></div>`).join("");
  const toggle=card.querySelector("[data-air-toggle]");
  let demandActive=true;
  toggle.addEventListener("click",()=>{
    document.dispatchEvent(new Event("inspect-cabinet"));
    exhibit.state.motion=true;
    exhibit.state.mode=1;
    exhibit.state.event="normal";
    exhibit.state.people=demandActive?20:150;
    exhibit.setMode(1);
    exhibit.syncPanel();
  });
  panel.insertBefore(card,panel.querySelector(".presentation-details"));
  let previous="";
  exhibit.onFrame((delta,result,state)=>{
    card.hidden=state.mode>3;
    demandActive=result.ahuRequest;
    const summary=JSON.stringify([result.airflows,result.ahuRequest]);
    if(summary===previous&&!exhibit.state.airOverride)return;
    previous=summary;
    toggle.textContent=result.ahuRequest?"撤销需求":"增加需求";
    toggle.setAttribute("aria-label",result.ahuRequest?"撤销房间通风需求":"增加房间通风需求");
    entries.forEach(([key])=>{
      const row=card.querySelector(`[data-air="${key}"]`);
      const q=exhibit.state.airOverride?.[key]??result.airflows[key];
      row.dataset.active=String(q>0);
      row.querySelector("b").textContent=q>0?`${Math.round(q)} m³/h`:"气流停止";
    });
  });
}
