import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { INITIAL,solve,advance,preset } from './model.mjs';
import { box,outdoorUnit,waterStation,controlCabinet,environmentSensors,makeAir,palette,assetLoads } from './equipment.js';
import { installPage } from './page.js';
import './style.css';

installPage();
const host=document.querySelector('#stage');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.append(renderer.domElement);
const labels=new CSS2DRenderer();labels.domElement.style.cssText='position:absolute;inset:0;pointer-events:none';host.append(labels.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#f3f2ee');
const environment=new THREE.PMREMGenerator(renderer),roomEnvironment=new RoomEnvironment();scene.environment=environment.fromScene(roomEnvironment,.04).texture;roomEnvironment.dispose();environment.dispose();scene.environmentIntensity=.65;
scene.add(new THREE.HemisphereLight('#fafff5','#c3cfbd',1.8));
const key=new THREE.DirectionalLight('#fff8e6',2.2);key.position.set(-7,16,9);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:1,far:45});key.shadow.normalBias=.018;scene.add(key);
const fill=new THREE.DirectionalLight('#c9eef3',1.1);fill.position.set(8,5,-7);scene.add(fill);
const camera=new THREE.PerspectiveCamera(34,1,.05,120);camera.position.set(9,7.8,13);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(-.6,1,0);controls.enableDamping=true;controls.minDistance=2;controls.maxDistance=35;controls.maxPolarAngle=Math.PI*.48;
const resize=()=>{const width=host.clientWidth,height=host.clientHeight;renderer.setSize(width,height);labels.setSize(width,height);camera.aspect=width/height;camera.fov=width<=760?62:34;if(width>760){const panelWidth=document.querySelector('.fs-panel').getBoundingClientRect().width+38;camera.setViewOffset(width,height,panelWidth/2,0,width,height);}else camera.clearViewOffset();camera.updateProjectionMatrix();};new ResizeObserver(resize).observe(host);resize();
const world=new THREE.Group();scene.add(world);
box(world,[15.2,.19,8],[-.8,-.2,-.55],new THREE.MeshStandardMaterial({color:'#dde6dd',roughness:.9}),.1);
box(world,[15.28,.045,8.08],[-.8,-.31,-.55],new THREE.MeshStandardMaterial({color:'#c9d6ca',roughness:.6}),.06);
const paving=new THREE.MeshStandardMaterial({color:'#c9d6ca',roughness:.9});
for(let index=0;index<14;index++)box(world,[.008,.003,7.8],[-7.8+index*1.05,-.101,-.55],paving,0);
for(const depth of [-3.65,-2.1,-.55,1,2.55])box(world,[15,.003,.008],[-.8,-.101,depth],paving,0);
for(const horizontal of [-3.2,5.1])box(world,[.06,.012,3.5],[horizontal,-.09,-.4],new THREE.MeshStandardMaterial({color:'#bcba8a',roughness:.8}),0);
box(world,[8.4,.014,.06],[.95,-.09,1.65],new THREE.MeshStandardMaterial({color:'#b8c3b2'}),0);
const units=[-2,.85,3.7].map((horizontal,index)=>outdoorUnit(world,horizontal,index));
const water=waterStation(world);const cabinet=controlCabinet(world);const weather=environmentSensors(world);
const air=[-2,.85,3.7].map((horizontal,index)=>makeAir(world,horizontal,index));
const viewLabels=[];world.traverse(object=>{if(object.isCSS2DObject&&object.userData.views)viewLabels.push(object);});
const state=structuredClone(INITIAL);const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');if(reducedMotion.matches){state.motion=false;state.wetness=1;}
const scenario=document.querySelector('#scenario');
const ui={status:document.querySelector('#status'),reason:document.querySelector('#reason'),ambient:document.querySelector('#ambient'),intake:document.querySelector('#intake'),pump:document.querySelector('#pump-hz'),power:document.querySelector('#power'),note:document.querySelector('#scene-note')};
const unitControls=document.querySelector('#unit-controls');
unitControls.innerHTML=units.map((unit,index)=>`<div class="unit-row"><span class="index">0${index+1}</span><span class="unit-state">VRF-${String(index+1).padStart(2,'0')}<small data-unit-info="${index}">等待运行</small></span><button data-unit="${index}" aria-label="外机 ${index+1} 启停" aria-pressed="true">运行</button></div>`).join('');
unitControls.addEventListener('click',event=>{const button=event.target.closest('[data-unit]');if(!button)return;const index=Number(button.dataset.unit);state.units[index]=!state.units[index];state.draining=!state.units.some(Boolean);state.drainSeconds=0;state.wetness=Math.max(.25,state.wetness);});
const viewDefinitions={overview:{position:[10.1,8.6,14.5],target:[-.7,1.1,0]},curtain:{position:[5.8,3.9,6.8],target:[.9,1.5,.1]},water:{position:[-2.4,4.3,6.2],target:[-5.7,.85,.5]},gauge:{position:[5.1,2.95,2.4],target:[4.42,2.5,.60]},cabinet:{position:[-4.7,2.9,1.1],target:[-5.95,1.5,-3.15]}};
let activeView='overview',flight=null,explode=0,explodeTarget=0,doorAngle=0;
function selectView(name){
  activeView=name;const view=viewDefinitions[name];flight={position:camera.position.clone(),target:controls.target.clone(),destination:new THREE.Vector3(...view.position),focus:new THREE.Vector3(...view.target),time:0};
  document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===name)));
  ui.note.textContent=name==='cabinet'?'柜内新增 A02FG 1 台，用于外机通信接入；FQ11 保留本地湿帘联动。保护电源、通信、I/O、双变频器和端子分排，实际协议与端子按型号资料确认。':name==='water'?'两台卧式泵：不锈钢泵头、水平吸入口、顶部出水口；按泵口高度接管。回水经过粗滤回用，低液位撤销供水许可。':name==='gauge'?'压力表接入支路上方直管段：三通 → 短接 → 表前隔离阀 → 压力表。三台外机采用相同接管方式。':name==='curtain'?'空气先穿湿帘再进入冷凝器；湿帘外挂并留有间距，水滴收集到下方水槽。':'橙色是热空气，青色是预冷气流；蓝管供水，紫管回水。拖动旋转，滚轮缩放。';
}
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>selectView(button.dataset.view)));
document.querySelector('#view-reset').addEventListener('click',()=>selectView('overview'));
controls.addEventListener('start',()=>{flight=null;});
document.querySelector('#cutaway').addEventListener('click',()=>{explodeTarget=explodeTarget?0:1;document.querySelector('#cutaway').setAttribute('aria-pressed',String(Boolean(explodeTarget)));selectView('curtain');ui.note.textContent=explodeTarget?'安装分解：外挂支架 → 可拆湿帘 → 集水槽。拉开距离用于展示安装层次。':'湿帘恢复安装位置，供水支路连接顶部布水管。';});
for(const keyName of ['temperature','humidity'])document.querySelector('#'+keyName).addEventListener('input',event=>{state[keyName]=Number(event.target.value);});
function playScenario(){preset(state,scenario.value);state.motion=!reducedMotion.matches;if(reducedMotion.matches)state.wetness=1;syncSliders();selectView(scenario.value==='low-water'||scenario.value==='stop'?'water':'overview');}
scenario.addEventListener('change',playScenario);
document.querySelector('#replay').addEventListener('click',playScenario);
document.querySelector('#compare').addEventListener('click',()=>{state.enabled=!state.enabled;state.wetness=state.enabled?1:0;state.draining=false;});
document.querySelector('#cloud').addEventListener('click',()=>{state.cloud=!state.cloud;});
document.querySelector('#motion').addEventListener('click',()=>{state.motion=!state.motion;});
document.querySelector('#reset').addEventListener('click',()=>{Object.assign(state,structuredClone(INITIAL),{motion:!reducedMotion.matches,wetness:reducedMotion.matches?1:0});scenario.value='hot';syncSliders();explodeTarget=0;document.querySelector('#cutaway').setAttribute('aria-pressed','false');selectView('overview');});
document.querySelectorAll('[data-step]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-step]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  const step=Number(button.dataset.step);selectView(['cabinet','curtain','water','curtain'][step]);
  if(step===3){explodeTarget=1;document.querySelector('#cutaway').setAttribute('aria-pressed','true');ui.note.textContent='施工位置：外机进风侧外挂框架与湿帘；底部集水槽、低位并行水管；控制与动力进入侧后方柜内。';}
}));
function syncSliders(){for(const keyName of ['temperature','humidity'])document.querySelector('#'+keyName).value=state[keyName];}
const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();let pointerStart=null;
renderer.domElement.addEventListener('pointerdown',event=>{pointerStart=[event.clientX,event.clientY];});
renderer.domElement.addEventListener('pointerup',event=>{
  if(!pointerStart||Math.hypot(event.clientX-pointerStart[0],event.clientY-pointerStart[1])>5)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
  if(raycaster.intersectObject(cabinet.group,true).length)selectView(activeView==='cabinet'?'overview':'cabinet');
});
const clock=new THREE.Clock();let elapsed=0,lastReadout='';const up=new THREE.Vector3(0,1,0);const direction=new THREE.Vector3();
const dryColor=new THREE.Color('#89997b'),wetColor=new THREE.Color('#3f7978'),hotColor=new THREE.Color(palette.hot),coolColor=new THREE.Color(palette.cool);
function updateUi(result){
  const summary=JSON.stringify([result.status,result.reason,result.intake.toFixed(1),result.pumpHz.toFixed(0),result.returnHz.toFixed(0),result.totalPower.toFixed(1),state.temperature,state.humidity,state.units,state.enabled,state.motion,state.cloud]);if(summary===lastReadout)return;lastReadout=summary;
  ui.status.textContent=result.status;ui.reason.textContent=result.reason;ui.ambient.textContent=state.temperature.toFixed(0)+'°';ui.intake.textContent=result.intake.toFixed(1)+'°';ui.pump.textContent=result.pumpHz.toFixed(0)+' Hz';document.querySelector('#return-hz').textContent=result.returnHz.toFixed(0)+' Hz';ui.power.textContent=result.totalPower.toFixed(1)+' kW';
  document.querySelector('#temperature-value').textContent=state.temperature+' ℃';document.querySelector('#humidity-value').textContent=state.humidity+' %';
  document.querySelector('#compare').textContent=state.enabled?'查看改造前':'恢复湿帘预冷';document.querySelector('#compare').setAttribute('aria-pressed',String(!state.enabled));
  document.querySelector('#motion').textContent=state.motion?'暂停动画':'继续动画';document.querySelector('#motion').setAttribute('aria-pressed',String(state.motion));document.querySelector('#cloud').textContent=state.cloud?'云端在线':'云端离线';document.querySelector('#cloud').setAttribute('aria-pressed',String(state.cloud));
  document.querySelector('#live-dot').style.background=result.permit?'#35b794':state.water<=15?'#d8845a':'#a8b8ac';
  units.forEach((unit,index)=>{const button=unitControls.querySelector(`[data-unit="${index}"]`);button.textContent=state.units[index]?'运行':'停机';button.setAttribute('aria-pressed',String(state.units[index]));button.closest('.unit-row').dataset.active=String(result.active[index]);unitControls.querySelector(`[data-unit-info="${index}"]`).textContent=state.units[index]?`${result.active[index]?'支阀开启':'支阀关闭'} · ${result.power[index].toFixed(1)} kW`:'外机停机 · 本支路停水';});
}
function render(){
  const delta=Math.min(clock.getDelta(),.08);if(state.motion)elapsed+=delta;advance(state,delta);const result=solve(state);updateUi(result);
  cabinet.update(result);
  viewLabels.forEach(object=>{object.visible=object.userData.views.includes(activeView);});
  water.group.visible=state.enabled&&activeView!=='cabinet';weather.visible=state.enabled&&activeView!=='cabinet';cabinet.group.visible=state.enabled||activeView==='cabinet';
  if(flight){flight.time=Math.min(1,flight.time+delta*1.5);const fraction=flight.time*flight.time*(3-2*flight.time);camera.position.lerpVectors(flight.position,flight.destination,fraction);controls.target.lerpVectors(flight.target,flight.focus,fraction);if(flight.time===1)flight=null;}
  explode+=(explodeTarget-explode)*Math.min(1,delta*4);doorAngle+=((activeView==='cabinet'?-Math.PI*.7:0)-doorAngle)*Math.min(1,delta*4);cabinet.door.rotation.y=doorAngle;
  units.forEach((unit,index)=>{
    unit.group.visible=activeView!=='cabinet';unit.valve.group.visible=state.enabled&&activeView!=='cabinet';unit.gauge.group.visible=state.enabled&&activeView!=='cabinet';unit.gauge.set(result.active[index]?.32*(result.pumpHz/50)**2:0);unit.curtain.visible=state.enabled;unit.sensor.visible=state.enabled;
    if(state.motion&&state.units[index])unit.rotors.forEach(rotor=>{rotor.rotation.y+=delta*8;});
    const wet=result.active[index]?result.wetness:0;unit.padMaterial.color.copy(dryColor).lerp(wetColor,wet);unit.ribMaterial.color.set(wet?'#6eaea3':'#a2b49b');unit.led.material.emissiveIntensity=state.units[index]?1:0;unit.curtain.position.z=1.07+explode*.85;unit.valve.pointer.rotation.y=(1-result.valves[index])*Math.PI/2;
    unit.droplets.forEach(({particle,column,phase})=>{particle.visible=result.active[index];particle.position.set(-.72+column*.36,2.3-((elapsed*.48+phase)%1)*1.79,.10);});
    unit.tag.visible=activeView==='overview';
  });
  for(const stream of air){
    for(const entry of stream.arrows){
      const phase=(elapsed*.22+entry.phase)%1;entry.arrow.visible=state.units[stream.index]&&activeView!=='cabinet';
      if(phase<.7){const progress=phase/.7;entry.arrow.position.set(stream.horizontal+(entry.lane-1)*.48,1.12+entry.lane*.22,2.9-progress*3.35);direction.set(0,0,-1);entry.arrow.material.color.copy(hotColor).lerp(coolColor,result.active[stream.index]&&progress>.7?result.wetness:0);}
      else{const progress=(phase-.7)/.3;entry.arrow.position.set(stream.horizontal+(entry.lane-1)*.43,2.85+progress*1.05,-.9);direction.set(0,1,0);entry.arrow.material.color.set('#ceaa7e');}
      entry.arrow.quaternion.setFromUnitVectors(up,direction);
    }
  }
  water.routes.forEach(route=>{const on=route.flow==='supply'?result.permit:route.flow==='return'?result.returnPump:route.flow==='branch'||route.flow==='branchReturn'?result.active[route.unit]:route.flow==='drain'?result.draining:false;if(state.motion)route.phase=(route.phase+delta*.4/Math.max(.3,route.curve.getLength()))%1;route.dots.forEach((dot,index)=>{dot.visible=on;dot.position.copy(route.curve.getPointAt((route.phase+index/route.dots.length)%1));});});
  water.supply.water.scale.y=Math.max(.08,state.water/72);water.drain.pointer.rotation.y=result.draining?0:Math.PI/2;
  controls.update();renderer.render(scene,camera);labels.render(scene,camera);requestAnimationFrame(render);
}
document.addEventListener('asset-error',event=>{const message=document.querySelector('#error-message');message.hidden=false;message.textContent=`模型 ${event.detail} 载入失败，请通过启动预览脚本打开。`;});
const ready=Promise.all(assetLoads);ready.catch(error=>{const message=document.querySelector('#error-message');message.hidden=false;message.textContent='设备模型未能完整加载，请刷新重试。';console.error(error);});
window.__evap={state,solve:()=>solve(state),selectView,scene,world,renderer,camera,units,water,cabinet,ready};
const entryMode=new URLSearchParams(location.search).get('mode');
selectView('overview');
const modeScenario={1:'hot',2:'humid',3:'low-water',4:'stop'}[entryMode];
if(modeScenario){scenario.value=modeScenario;playScenario();}
const entryScenario=new URLSearchParams(location.search).get('scenario');
if(['hot','humid','low-water','stop'].includes(entryScenario)){scenario.value=entryScenario;playScenario();}
const entryView=new URLSearchParams(location.search).get('view');
if(Object.hasOwn(viewDefinitions,entryView))selectView(entryView);
if(new URLSearchParams(location.search).has('thumb'))document.body.classList.add('is-thumb');
render();
