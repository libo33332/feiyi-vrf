import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { publicProduct,productReady,publicValve,relativeBounds } from './public-products.js';
import { PUMP_PORTS, OUTDOOR_UNITS, branchFeedPath, gaugeTap } from './water-layout.mjs';
import logoUrl from '../../src/assets/feiyi-logo.svg';

export const palette={supply:'#369db5',return:'#8e84bc',hot:'#d7985c',cool:'#54b8b2'};
const surface=(color,metalness=0,roughness=.65)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const materials={case:surface('#e6ebe4',.25,.38),steel:surface('#aab8b2',.72,.32),dark:surface('#344f50',.4,.5),black:surface('#26393c',.25,.7),rubber:surface('#253b37',0,.9),blue:surface('#498b91',.4,.5),brass:surface('#bda971',.7,.35),water:new THREE.MeshStandardMaterial({color:'#70c6cb',metalness:.15,roughness:.19,transparent:true,opacity:.7})};
export const assetLoads=[];
const loader=new GLTFLoader();
export function box(parent,size,position,material=materials.case,radius=.02){
  const geometry=radius?new RoundedBoxGeometry(...size,2,Math.min(radius,...size.map(value=>value/3))):new THREE.BoxGeometry(...size);
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function cylinder(parent,radius,height,position,material=materials.steel,axis='y',segments=24){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,segments),material);mesh.position.set(...position);if(axis==='x')mesh.rotation.z=Math.PI/2;if(axis==='z')mesh.rotation.x=Math.PI/2;mesh.castShadow=true;parent.add(mesh);return mesh;
}
function ring(parent,radius,tube,position,material=materials.steel,axis='z'){
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,40),material);mesh.position.set(...position);if(axis==='y')mesh.rotation.x=Math.PI/2;if(axis==='x')mesh.rotation.y=Math.PI/2;parent.add(mesh);return mesh;
}
export function label(parent,text,position,detail=''){
  const element=document.createElement('div');element.className='label';element.innerHTML=text+(detail?`<small>${detail}</small>`:'');const object=new CSS2DObject(element);object.position.set(...position);parent.add(object);return object;
}
function plate(parent,text,position,width=.4,height=.1,background='#e7eee6',color='#386156'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const context=canvas.getContext('2d');context.fillStyle=background;context.fillRect(0,0,512,128);context.fillStyle=color;context.font='600 52px Microsoft YaHei, sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(text,256,66);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map:texture,roughness:.6}));mesh.position.set(...position);parent.add(mesh);return mesh;
}
function asset(parent,name,position,scale=1,onLoad=null){
  const holder=new THREE.Group();holder.position.set(...position);holder.scale.setScalar(scale);parent.add(holder);
  assetLoads.push(loader.loadAsync(new URL(`./assets/${name}.glb`,import.meta.url).href).then(gltf=>{
    const model=gltf.scene;
    model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
    if(name==='A02FG'){
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model);
      const size=bounds.getSize(new THREE.Vector3());
      const limit=[.55,.33,.23];
      const factor=Math.min(limit[0]/size.x,limit[1]/size.y,limit[2]/size.z);
      const center=bounds.getCenter(new THREE.Vector3());
      model.scale.multiplyScalar(factor);
      model.position.set(-center.x*factor,-center.y*factor,-bounds.min.z*factor);
    }
    holder.add(model);
    onLoad?.(model,holder);
  }).catch(error=>{document.dispatchEvent(new CustomEvent('asset-error',{detail:name}));throw error;}));
  return holder;
}
export function route(parent,points,radius,color,{flow='none',unit=-1}={}){
  const group=new THREE.Group();group.name=`${flow}-route`;parent.add(group);
  const vertices=points.map(point=>new THREE.Vector3(...point));
  const curve=new THREE.CurvePath();let previous=vertices[0];
  for(let index=1;index<vertices.length;index++){
    const corner=vertices[index];if(index===vertices.length-1){curve.add(new THREE.LineCurve3(previous,corner));break;}
    const approach=corner.clone().sub(vertices[index-1]);const departure=vertices[index+1].clone().sub(corner);const cut=Math.min(.1,approach.length()*.25,departure.length()*.25);
    const start=corner.clone().addScaledVector(approach.normalize(),-cut);const end=corner.clone().addScaledVector(departure.normalize(),cut);
    curve.add(new THREE.LineCurve3(previous,start));curve.add(new THREE.QuadraticBezierCurve3(start,corner,end));previous=end;
  }
  const shell=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(16,Math.ceil(curve.getLength()*18)),radius,10,false),surface(color,.35,.4));shell.castShadow=true;group.add(shell);
  const dots=[];if(flow!=='none')for(let index=0;index<Math.max(3,Math.ceil(curve.getLength()/1.15));index++){
    const dot=new THREE.Mesh(new THREE.SphereGeometry(radius*1.25,8,6),new THREE.MeshBasicMaterial({color:'#c2fff2'}));group.add(dot);dots.push(dot);
  }
  return {curve,dots,flow,unit,phase:0};
}
function fan(parent,position){
  const holder=new THREE.Group();holder.position.set(...position);parent.add(holder);
  cylinder(holder,.345,.04,[0,0,0],materials.black);
  ring(holder,.35,.027,[0,.052,0],materials.steel,'y');
  const rotor=new THREE.Group();holder.add(rotor);cylinder(rotor,.072,.09,[0,.07,0],materials.dark);
  for(let index=0;index<7;index++){
    const pivot=new THREE.Group();pivot.rotation.y=index*Math.PI*2/7;rotor.add(pivot);const blade=box(pivot,[.12,.025,.22],[.05,.045,.19],materials.dark);blade.rotation.z=.38;blade.rotation.y=.3;
  }
  for(const radius of [.1,.16,.22,.28,.33])ring(holder,radius,.006,[0,.14,0],materials.steel,'y');
  for(let index=0;index<8;index++){const spoke=box(holder,[.012,.012,.69],[0,.142,0],materials.steel,0);spoke.rotation.y=index*Math.PI/8;}
  return rotor;
}
function repeatedSlats(parent,count,dimensions,positionAt,material){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...dimensions),material,count);const transform=new THREE.Object3D();
  for(let index=0;index<count;index++){const placement=positionAt(index);transform.position.set(...placement.position);transform.rotation.set(0,0,placement.angle??0);transform.updateMatrix();mesh.setMatrixAt(index,transform.matrix);}
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function electricValve(parent,position,{along='y',radius=.027,length=.23}={}){
  const valve=publicValve(parent,position,{along,radius,length});
  if(along==='y')valve.group.rotation.z=-Math.PI/2;
  assetLoads.push(valve.ready);
  return valve;
}
function pressureGauge(parent,position,index){
  const group=new THREE.Group();group.position.set(...position);parent.add(group);group.name=`PG-0${index+1}`;
  cylinder(group,.035,.11,[0,0,0],surface(palette.supply,.35,.4),'z');
  cylinder(group,.022,.075,[0,.038,0],materials.steel);
  cylinder(group,.026,.025,[0,.074,0],materials.brass,'y',6);
  cylinder(group,.018,.075,[0,.116,0],materials.brass);
  cylinder(group,.009,.04,[.026,.122,0],materials.steel,'x');
  box(group,[.025,.012,.075],[.052,.122,0],surface('#405c63'),.004);
  cylinder(group,.023,.022,[0,.163,0],materials.brass,'y',6);
  cylinder(group,.014,.057,[0,.19,0],materials.brass);
  cylinder(group,.09,.036,[0,.297,0],materials.steel,'z',40);
  cylinder(group,.078,.005,[0,.297,.022],materials.case,'z',40);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#fafbf6';ctx.fillRect(0,0,256,256);ctx.translate(128,128);
  for(let i=0;i<=30;i++){const a=Math.PI*.75+i*Math.PI*1.5/30;ctx.strokeStyle='#233c42';ctx.lineWidth=i%5===0?4:2;ctx.beginPath();ctx.moveTo(Math.cos(a)*88,Math.sin(a)*88);ctx.lineTo(Math.cos(a)*(i%5===0?70:79),Math.sin(a)*(i%5===0?70:79));ctx.stroke();}
  ctx.fillStyle='#233c42';ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText('MPa',0,46);ctx.font='15px sans-serif';ctx.fillText('0 — 0.6',0,65);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.076,40),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(canvas),roughness:.65}));face.position.set(0,.297,.026);group.add(face);
  const needle=new THREE.Group();needle.position.set(0,.297,.031);group.add(needle);box(needle,[.004,.064,.002],[0,.028,0],surface('#b64d35'),0);
  group.userData.tap=position;
  return {group,set(pressure){needle.rotation.z=Math.PI*.75-clamp01(pressure/.6)*Math.PI*1.5;}};
}
const clamp01=value=>Math.max(0,Math.min(1,value));
export function outdoorUnit(parent,horizontal,index){
  const group=new THREE.Group();group.position.set(horizontal,0,-.9);parent.add(group);
  for(const side of [-1,1]){box(group,[.16,.18,1.7],[side*.7,.13,0],materials.steel);for(const depth of [-.65,.65])box(group,[.23,.07,.24],[side*.7,.025,depth],materials.rubber);}
  box(group,[1.82,2.35,1.37],[0,1.4,0],materials.case,.045);
  box(group,[1.65,1.75,.035],[0,1.42,.697],materials.black);
  repeatedSlats(group,60,[.012,1.69,.025],offset=>({position:[-.79+offset*.0268,1.42,.724]}),materials.steel);
  for(const side of [-1,1]){
    box(group,[.03,1.8,1.07],[side*.92,1.42,0],materials.dark);
    repeatedSlats(group,35,[.036,.014,1.05],offset=>({position:[side*.941,.56+offset*.05,0]}),materials.steel);
    for(const depth of [-.55,.55])box(group,[.065,2.36,.06],[side*.91,1.4,depth],materials.case);
  }
  box(group,[1.87,.13,1.43],[0,2.6,0],materials.case,.03);
  const rotors=[fan(group,[-.44,2.68,0]),fan(group,[.44,2.68,0])];
  plate(group,`VRF-${String(index+1).padStart(2,'0')}`,[0,2.39,.727],.57,.11);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.027,12,8),new THREE.MeshStandardMaterial({color:'#63bd9b',emissive:'#38b88c',emissiveIntensity:1}));led.position.set(.69,2.39,.75);group.add(led);
  const curtain=new THREE.Group();curtain.position.z=1.07;group.add(curtain);
  const padMaterial=surface('#748d7f',.1,.9);const pad=box(curtain,[1.74,1.73,.09],[0,1.4,0],padMaterial,0);
  const ribMaterial=surface('#a2b49b',.12,.72);
  for(const direction of [-1,1])repeatedSlats(curtain,39,[.018,1.68,.018],offset=>({position:[-.86+offset*.045,1.4,.055+direction*.01],angle:direction*.08}),ribMaterial);
  for(const side of [-1,1]){box(curtain,[.055,1.89,.14],[side*.91,1.4,0],materials.steel);box(curtain,[1.87,.055,.14],[0,1.4+side*.93,0],materials.steel);}
  for(const side of [-1,1])for(const height of [.65,2.15]){
    box(curtain,[.08,.09,.05],[side*.94,height,.09],materials.dark);cylinder(curtain,.013,.016,[side*.94,height,.122],materials.brass,'z',8);
    box(group,[.06,.05,.39],[side*.91,height,.87],materials.steel);
  }
  box(curtain,[1.99,.04,.32],[0,.42,.04],materials.steel);
  box(curtain,[1.99,.17,.035],[0,.49,.19],materials.steel);
  box(curtain,[1.93,.016,.24],[0,.46,.04],materials.water);
  for(const side of [-1,1])box(curtain,[.035,.17,.32],[side*.98,.49,.04],materials.steel);
  cylinder(curtain,.027,1.86,[0,2.4,.19],materials.steel,'x');
  const droplets=[];
  for(let nozzle=0;nozzle<5;nozzle++){
    cylinder(curtain,.025,.05,[-.72+nozzle*.36,2.35,.19],materials.brass);
    for(let drop=0;drop<8;drop++){const particle=new THREE.Mesh(new THREE.SphereGeometry(.012,6,5),materials.water);curtain.add(particle);droplets.push({particle,column:nozzle,phase:drop/8});}
  }
  plate(curtain,'外挂湿帘',[0,2.46,.12],.52,.085);
  const valve=electricValve(parent,[horizontal+.72,.675,.91]);
  const gauge=pressureGauge(parent,gaugeTap(horizontal),index);
  const sensor=asset(group,'sensor-duct',[.73,1.88,.89],.8);sensor.rotation.y=Math.PI/2;
  const tag=label(group,`VRF-${String(index+1).padStart(2,'0')}`,[0,3.23,0]);
  return {group,curtain,padMaterial,ribMaterial,rotors,led,droplets,valve,gauge,sensor,tag,index};
}
function pump(parent,position,name){
  const holder=new THREE.Group();holder.name=name;holder.position.set(...position);parent.add(holder);
  box(holder,[1.16,.06,.56],[-.06,-.02,0],materials.steel,.018);
  asset(holder,'stainless-horizontal-pump',[0,0,0]);
  plate(holder,name,[-.06,.018,.286],.66,.08);
  holder.ports=()=>{holder.updateWorldMatrix(true,false);return Object.fromEntries(Object.entries(PUMP_PORTS).map(([key,point])=>[key,holder.localToWorld(new THREE.Vector3(...point)).toArray()]));};return holder;
}
function tank(parent,position,size,title){
  const holder=new THREE.Group();holder.position.set(...position);parent.add(holder);
  const [width,height,depth]=size;
  box(holder,size,[0,height/2,0],surface('#202a2d',.25,.52),.04);
  for(const side of [-1,1])box(holder,[.07,height+.06,depth+.015],[side*(width/2-.1),height/2,0],materials.steel);
  cylinder(holder,.2,.06,[0,height+.035,0],materials.steel);box(holder,[.17,.035,.045],[0,height+.085,0],materials.dark);
  box(holder,[.045,height*.7,.035],[width*.36,height*.52,depth/2+.025],materials.dark);
  const water=box(holder,[.026,height*.5,.018],[width*.36,height*.42,depth/2+.048],materials.water,0);
  plate(holder,title,[-.08,height*.65,depth/2+.016],width*.67,.14);
  asset(holder,'sensor-basin',[width/2-.1,height*.85,depth/2],1);
  return {group:holder,water,height};
}
export function waterStation(parent){
  const group=new THREE.Group();group.name='recycled-water-station';parent.add(group);
  box(group,[3.1,.14,4.2],[-6,.02,.1],surface('#c9d8ce',.2,.7));
  const supply=tank(group,[-6.5,.12,-1.15],[1.45,1.05,1.2],'储水箱');
  const recovery=tank(group,[-6.5,.12,1.6],[1.45,.68,.85],'回水箱 · 粗滤');
  for(const [horizontal,height,caption]of[[-5.35,1.1,'过滤'],[-4.85,1.35,'软化']]){
    cylinder(group,.19,height,[horizontal,height/2+.14,-1.15],materials.case);
    ring(group,.195,.023,[horizontal,.3,-1.15],materials.steel,'y');ring(group,.195,.023,[horizontal,height-.04,-1.15],materials.steel,'y');
    box(group,[.29,.13,.24],[horizontal,height+.16,-1.15],materials.dark);plate(group,caption,[horizontal,.72,-.946],.27,.09);
  }
  const feed=pump(group,[-5.25,.13,.3],'升压泵 P-01');const back=pump(group,[-5.1,.13,1.65],'回水泵 P-02');back.rotation.y=Math.PI;
  const feedPorts=feed.ports(),backPorts=back.ports();
  asset(group,'sensor-water-dp',[-4.73,.75,.3],1.1);
  box(group,[.14,.13,.1],[-4.38,.34,.3],materials.case);plate(group,'FS',[-4.38,.35,.356],.1,.05);
  const makeup=electricValve(group,[-7.3,1.23,-1.15],{radius:.033,length:.22});
  const routes=[
    route(group,[[-7.3,1.65,-1.15],[-7.3,1.34,-1.15]],.033,palette.supply),
    route(group,[[-7.3,1.12,-1.15],[-7.3,.75,-1.15],[-7.18,.75,-1.15]],.033,palette.supply),
    route(group,[[-5.77,.42,-1.15],[-5.6,.42,-1.15],[-5.6,1.29,-1.15],[-5.35,1.29,-1.15],[-5.1,1.29,-1.15],[-5.1,1.54,-1.15],[-4.85,1.54,-1.15],[-4.4,1.54,-1.15],[-4.4,.4,-1.15],[-4.4,.4,.3],[-4.4,feedPorts.inlet[1],.3],feedPorts.inlet],.038,palette.supply,{flow:'supply'}),
    route(group,[[-5.77,.4,1.6],[-5.68,.4,1.6],[-5.68,.4,1.65],[-5.68,backPorts.inlet[1],1.65],backPorts.inlet],.043,palette.return,{flow:'return'}),
    route(group,[backPorts.outlet,[backPorts.outlet[0],1.15,1.65],[-5.75,1.15,1.65],[-5.75,1.34,1.65],[-5.75,1.34,-1.15],[-6.15,1.34,-1.15],[-6.15,1.17,-1.15]],.043,palette.return,{flow:'return'}),
    route(group,[feedPorts.outlet,[feedPorts.outlet[0],1.15,.3],[-4.1,1.15,.3],[-4.1,.26,.3],[-4.1,.26,1.5],[4.42,.26,1.5]],.045,palette.supply,{flow:'supply'}),
    route(group,[[4.42,.16,2.05],[-6.5,.16,2.05],[-6.5,.43,2.05]],.052,palette.return,{flow:'return'})
  ];
  for(const [index,horizontal] of OUTDOOR_UNITS.entries()){
    routes.push(route(group,[[horizontal+.72,.26,1.5],[horizontal+.72,.26,.91],[horizontal+.72,.56,.91]],.027,palette.supply,{flow:'branch',unit:index}));
    routes.push(route(group,branchFeedPath(horizontal),.027,palette.supply,{flow:'branch',unit:index}));
    routes.push(route(group,[[horizontal+.72,.42,.35],[horizontal+.72,.16,.35],[horizontal+.72,.16,2.05]],.039,palette.return,{flow:'branchReturn',unit:index}));
    for(const depth of [.91,1.5,2.05])box(group,[.18,.1,.18],[horizontal+.72,.05,depth],materials.steel);
  }
  const drain=electricValve(group,[-6.95,.17,2.05],{along:'x',radius:.036,length:.2});
  routes.push(route(group,[[-6.5,.17,2.05],[-6.85,.17,2.05]],.036,palette.return,{flow:'drain'}));
  routes.push(route(group,[[-7.05,.17,2.05],[-7.1,.17,2.05],[-7.1,.17,2.6]],.036,palette.return,{flow:'drain'}));
  box(group,[.4,.02,.4],[-7.1,.01,2.7],materials.dark);
  label(group,'水处理与循环供水',[-6.2,1.85,-.9],'储水 / 过滤软化 / 按需供水').userData.views=['water'];
  label(group,'余水回收',[-6.5,1.05,1.7],'集水槽 → 回水箱 → 储水箱').userData.views=['water'];
  return {group,supply,recovery,feed,back,routes,drain,makeup};
}
export function controlCabinet(parent){
  const group=new THREE.Group();group.position.set(-6,0,-3.3);parent.add(group);
  box(group,[2.2,.14,1.15],[0,.07,0],surface('#c4cfc7',.1,.8));
  for(const horizontal of [-.7,.7])box(group,[.07,.45,.07],[horizontal,.36,0],materials.steel);
  box(group,[1.7,2.12,.04],[0,1.55,-.25],materials.steel);
  for(const side of [-1,1])box(group,[.045,2.16,.5],[side*.86,1.55,0],materials.case);
  box(group,[1.79,.05,.54],[0,.48,0],materials.case);box(group,[1.88,.08,.62],[0,2.66,.03],materials.case);
  const door=new THREE.Group();door.position.set(-.87,.48,.28);group.add(door);
  box(door,[1.74,2.15,.035],[.87,1.075,0],materials.case);
  box(door,[1.4,.33,.018],[.87,1.79,.025],surface('#f9faf5'),.012);
  const logo=new THREE.TextureLoader().load(logoUrl);logo.colorSpace=THREE.SRGBColorSpace;
  const logoPlaque=new THREE.Mesh(new THREE.PlaneGeometry(1.28,.28),new THREE.MeshBasicMaterial({map:logo,transparent:true}));logoPlaque.position.set(.87,1.79,.039);door.add(logoPlaque);
  plate(door,'蒸发冷智能控制',[.87,1.46,.025],1.16,.17);
  box(door,[.4,.19,.035],[.87,.71,.025],materials.dark);
  plate(door,'LOCAL / AUTO',[.87,.72,.05],.34,.08,'#244d46','#8ee0bc');
  for(const [horizontal,color]of[[.62,'#38ac7e'],[1.1,'#cf7e5b']])cylinder(door,.052,.032,[horizontal,.35,.039],surface(color),'z');
  box(door,[.045,.18,.06],[1.58,.82,.04],materials.dark);
  const inside=new THREE.Group();inside.position.set(0,.48,-.18);group.add(inside);
  for(const height of [.15,.47,.88,1.27,1.68])box(inside,[1.45,.035,.04],[0,height,0],materials.steel);
  for(const horizontal of [-.74,.74])box(inside,[.08,1.91,.08],[horizontal,1.035,.035],materials.case);
  for(const height of [.03,.27,.66,1.05,1.47,1.94])box(inside,[1.48,.06,.09],[0,height,.03],materials.case);
  for(let index=0;index<4;index++){
    box(inside,[.11,.27,.13],[-.6+index*.12,1.68,.08],materials.case);
    box(inside,[.065,.08,.025],[-.6+index*.12,1.68,.16],materials.dark);plate(inside,'MCB',[-.6+index*.12,1.77,.153],.085,.035);
  }
  box(inside,[.22,.31,.17],[.03,1.68,.085],materials.steel);plate(inside,'24V',[.03,1.71,.175],.16,.06);
  const productTerminals={
    FQ11:[[0,.017,.022],[.005,.017,.022],[0,.134,.029]],
    FQ24:[[-.025,.094,.048],[.025,.094,.048],[-.025,.009,.048],[.025,.009,.048]],
    FQ31:[[-.003,.114,.046],[.003,.114,.046],[-.003,.011,.046],[.003,.011,.046]],
    FQ32:[[-.003,.112,.038],[.003,.112,.038],[-.003,.009,.041],[.003,.009,.041]],
    FQ22:[[-.003,.114,.046],[.003,.114,.046],[-.003,.011,.046],[.003,.011,.046]],
    FQ23:[[-.021,.097,.022],[-.017,.097,.022],[-.026,.005,.043],[.028,.005,.043]]
  };
  function mount(id,x,y,scale=.0018){
    const model=publicProduct(id,scale*1000);model.name='cabinet-'+id;
    const ready=productReady(model).then(()=>{
      model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());model.position.set(x-center.x,y-center.y,.04-bounds.min.z);inside.add(model);
      (productTerminals[id]??[]).forEach((point,index)=>{
        const start=point.map((value,axis)=>value*scale*1000+model.position.getComponent(axis));
        const above=point[1]>.06,duct=above?(id==='FQ11'?1.47:1.05):(id==='FQ11'?1.05:.66);
        route(inside,[start,[start[0],start[1],start[2]+.012],[start[0],duct,start[2]+.012],[start[0],duct,.065]],.0025,['#a54a3e','#315f79','#477a83','#628d67'][index%4]);
      });
      return model;
    });model.userData.ready=ready;assetLoads.push(ready);return model;
  }
  mount('电表',.43,1.68,.002);
  const localController=mount('FQ11',-.43,1.27,.00155);
  plate(inside,'FQ11 本地控制',[-.43,1.09,.17],.38,.045);
  const gateway=asset(inside,'A02FG',[.23,1.27,.04],1,(model,holder)=>{
    model.updateMatrix();
    const connect=(source,ductHeight,color)=>{
      const point=new THREE.Vector3(...source).applyMatrix4(model.matrix).add(holder.position);
      const end=[point.x,ductHeight,.065];
      route(inside,[point.toArray(),[point.x,ductHeight,point.z],end],.003,color);
    };
    connect([.364,.507,.214],1.47,'#a54a3e');
    connect([.422,.507,.214],1.47,'#315f79');
    connect([-.603,-.515,.235],1.05,'#477a83');
    connect([-.546,-.515,.235],1.05,'#628d67');
    holder.userData.role='外机通信网关';
  });
  gateway.name='cabinet-A02FG';
  plate(inside,'A02FG 外机网关',[.23,1.09,.25],.5,.048);
  for(const [id,x] of [['FQ24',-.48],['FQ31',-.17],['FQ32',.02],['FQ22',.21],['FQ23',.46]]){
    mount(id,x,.87,.00155);plate(inside,id,[x,.715,.17],id==='FQ11'?.23:.12,.042);
  }
  const driveScreens=[];
  for(const [driveIndex,horizontal] of [-.35,.28].entries()){
    const drive=mount('变频器',horizontal,.47,.00145);
    plate(inside,driveIndex===0?'VFD-01 升压泵':'VFD-02 回水泵',[horizontal,.295,.16],.47,.044);
    assetLoads.push(drive.userData.ready.then(()=>{
      const bounds=relativeBounds(drive,drive),size=bounds.getSize(new THREE.Vector3());
      const displayCenter=new THREE.Vector3((bounds.min.x+bounds.max.x)/2,bounds.min.y+size.y*.9,bounds.max.z+1);
      const ray=new THREE.Raycaster(drive.localToWorld(displayCenter.clone()),new THREE.Vector3(0,0,-1).transformDirection(drive.matrixWorld));
      const surfaceHit=ray.intersectObject(drive,true)[0];
      displayCenter.z=(surfaceHit?drive.worldToLocal(surfaceHit.point.clone()).z:bounds.max.z)+.5;
      const readout=plate(drive,'0.0',displayCenter.toArray(),size.x*.32,size.y*.06,'#081a10','#3cff7c');
      readout.name='vfd-live-frequency';driveScreens[driveIndex]=readout;
    }));
    for(let phase=0;phase<3;phase++)route(inside,[[horizontal-.05+phase*.05,.33,.13],[horizontal-.05+phase*.05,.27,.13],[horizontal-.05+phase*.05,.21,.08]],.004,['#8b5f3b','#33383a','#777c7d'][phase]);
  }
  for(let terminal=0;terminal<16;terminal++){const x=-.61+terminal*.081;box(inside,[.061,.09,.08],[x,.15,.06],terminal>12?surface('#91a542'):(terminal%2?materials.case:materials.steel),.003);cylinder(inside,.010,.008,[x,.164,.105],materials.dark,'z',8);plate(inside,String(terminal+1).padStart(2,'0'),[x,.114,.105],.047,.018);}
  for(const x of [-.74,.74])for(let notch=0;notch<44;notch++)box(inside,[.032,.008,.004],[x,.12+notch*.042,.078],materials.dark,0);
  for(const y of [.03,.27,.66,1.05,1.47,1.94])for(let screw=0;screw<2;screw++)cylinder(inside,.009,.006,[-.64+screw*1.28,y,.079],materials.steel,'z',12);
  label(group,'飞奕本地控制柜',[0,2.96,.1],'A02FG 外机通信 · FQ11 本地联动 · 双泵变频').userData.views=['overview','cabinet'];
  return {group,door,inside,gateway,localController,driveScreens,update(result){const values=[result.pumpHz,result.returnHz].map(value=>value.toFixed(1));driveScreens.forEach((screen,driveIndex)=>{if(screen.userData.hz===Number(values[driveIndex]))return;const context=screen.material.map.image.getContext('2d');context.fillStyle='#081a10';context.fillRect(0,0,512,128);context.fillStyle='#3cff7c';context.font='600 68px sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(values[driveIndex],256,66);screen.material.map.needsUpdate=true;screen.userData.hz=Number(values[driveIndex]);});}};
}
export function environmentSensors(parent){
  const group=new THREE.Group();group.position.set(5.65,0,-2.9);parent.add(group);
  cylinder(group,.028,2.18,[0,1.09,0],materials.steel);box(group,[.3,.06,.3],[0,.03,0],materials.steel);
  box(group,[.24,.27,.025],[0,2.07,.035],materials.steel,.009);
  const sensor=publicProduct('4G温湿度',1.8);sensor.position.set(0,1.96,.12);group.add(sensor);assetLoads.push(productReady(sensor));
  box(group,[.34,.035,.30],[0,2.25,.11],materials.case,.012);
  label(group,'室外温湿度',[0,2.6,0]).userData.views=['overview','curtain'];
  return group;
}
export function makeAir(parent,horizontal,index){
  const group=new THREE.Group();parent.add(group);const material=new THREE.MeshBasicMaterial({color:palette.hot,transparent:true,opacity:.72});const arrows=[];
  for(let lane=0;lane<3;lane++)for(let segment=0;segment<6;segment++){
    const arrow=new THREE.Mesh(new THREE.ConeGeometry(.044,.14,8),material.clone());group.add(arrow);arrows.push({arrow,lane,phase:segment/6});
  }
  return {group,arrows,horizontal,index};
}
