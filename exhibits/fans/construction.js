import { THREE, box, cyl, mat } from "./kit/equipment.js";
import { CONSTRUCTION_STAGES, constructionNodes } from "./construction-data.mjs";
import "./construction.css";

function workArea(parent,node) {
  const group=new THREE.Group();parent.add(group);
  const [width,depth]=node.zoneSize;
  const steel=mat("#657c7c",{metal:.5,rough:.5});
  const amber=mat("#cf973c",{rough:.8});
  const ground=box(group,[width,.016,depth],node.zone,mat("#ddbf77",{transparent:true,opacity:.18,depthWrite:false,rough:1}));
  for(const side of [-1,1]){
    box(group,[width,.012,.035],[node.zone[0],node.zone[1]+.012,node.zone[2]+side*depth/2],amber);
    box(group,[.035,.012,depth],[node.zone[0]+side*width/2,node.zone[1]+.012,node.zone[2]],amber);
  }
  for(const offset of [-.36,.36]){
    const horizontal=node.zone[0]+offset*width;
    box(group,[.18,.035,.18],[horizontal,node.zone[1]+.026,node.zone[2]+depth/2],steel);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(.065,.25,12),amber);
    cone.position.set(horizontal,node.zone[1]+.17,node.zone[2]+depth/2);group.add(cone);
    cyl(group,.039,.045,[horizontal,node.zone[1]+.18,node.zone[2]+depth/2],mat("#f8edcf"),{segments:12});
  }
  const caseX=node.zone[0]-width*.3,caseZ=node.zone[2]+depth*.19;
  box(group,[.46,.18,.28],[caseX,node.zone[1]+.11,caseZ],mat("#375b60",{rough:.68}));
  box(group,[.48,.04,.30],[caseX,node.zone[1]+.21,caseZ],steel);
  box(group,[.14,.045,.025],[caseX,node.zone[1]+.245,caseZ],steel);
  for(const offset of [-.1,.1])box(group,[.035,.055,.017],[caseX+offset,node.zone[1]+.18,caseZ+.16],amber);
  return {group,ground};
}

export function installConstruction(exhibit,architecture,{kind,floors,roof,cabinets={},onSelect=()=>{}}) {
  const levels=kind==="terminal"?floors.slice(1):floors;
  const panel=document.createElement("aside");
  panel.className="construction-panel";panel.setAttribute("aria-label","施工改造展示");
  panel.innerHTML='<header><div><small>FEIYI / 施工改造</small><h2>把施工位置讲清楚</h2></div><button type="button" data-construction-close>运行演示 ↗</button></header><label class="construction-level">施工楼层<select aria-label="施工楼层"></select></label><nav aria-label="施工节点"></nav><section class="construction-location"><span data-site-location></span><h3 data-site-title></h3><p>金色框是作业区域，编号对应实际设备位置。</p></section><div class="construction-stages" role="group" aria-label="施工步骤"></div><p class="construction-instruction" aria-live="polite"></p><div class="construction-actions"><button type="button" data-construction-play>播放施工顺序</button><button type="button" data-construction-guide>手掌安装动作 ↗</button><button type="button" data-construction-cabinet>打开实际控制柜</button></div><section class="construction-products"><h3>本位置使用的飞奕产品</h3><div data-site-products></div></section><details class="construction-inventory"><summary>阀门、传感器与数量</summary><p><b>阀门 / 配套</b><span data-site-valves></span></p><p><b>传感器</b><span data-site-sensors></span></p><small data-site-total></small></details><small class="construction-boundary">施工步骤示意 · 配套阀门和通用传感器另行选型</small>';
  document.body.append(panel);
  panel.querySelector(".construction-location").after(panel.querySelector(".construction-products"));
  const levelSelect=panel.querySelector("select");
  levelSelect.innerHTML=levels.map((floor,index)=>'<option value="'+index+'">'+(kind==="terminal"?index+2:index+1)+'F 左侧设备间 / 客房</option>').join("");
  panel.querySelector(".construction-stages").innerHTML=CONSTRUCTION_STAGES.map((name,index)=>'<button type="button" data-construction-stage="'+index+'"><span>'+String(index+1).padStart(2,"0")+'</span>'+name+'</button>').join("");
  const launch=document.createElement("button");
  launch.type="button";launch.className="construction-launch";launch.textContent="施工改造";
  launch.addEventListener("click",event=>{event.stopPropagation();open();});
  document.querySelector(".building-navigation").prepend(launch);
  const overlay=new THREE.Group();overlay.name="construction-worksites";exhibit.world.add(overlay);
  const resources=[];
  const routeDots=[];
  const halos=[];
  let nodes=[],activeIndex=0,levelIndex=0,stageIndex=0,enabled=false,playing=false,elapsed=0,phaseElapsed=0,storedMotion=true,returnFromGuide=false,inspecting=false,lastFrame=performance.now();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function disposeOverlay() {
    overlay.traverse(object=>{if(object.isCSS2DObject)object.element.remove();if(object.geometry)object.geometry.dispose();if(object.material){const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose());}});
    overlay.clear();resources.length=0;routeDots.length=0;halos.length=0;
  }
  function renderNodes() {
    disposeOverlay();
    nodes=constructionNodes(kind,{floor:levels[levelIndex],number:levelIndex+(kind==="terminal"?2:1),roof,floorCount:levels.length});
    panel.querySelector("nav").innerHTML=nodes.map((node,index)=>'<button type="button" data-construction-node="'+index+'">'+(node.short??node.title.split(" · ").at(-1))+'</button>').join("");
    nodes.forEach((node,index)=>{
      const group=new THREE.Group();group.visible=false;overlay.add(group);
      const area=workArea(group,node);
      const markers=node.points.map(point=>{
        const shape=new THREE.EdgesGeometry(new THREE.BoxGeometry(...point.size));
        const material=new THREE.LineBasicMaterial({color:"#b07b32",transparent:true,opacity:.8,depthTest:false});
        const halo=new THREE.LineSegments(shape,material);halo.position.set(...point.at);halo.renderOrder=30;group.add(halo);
        const pointTag=exhibit.tag(group,point.name,[point.at[0],Math.min(point.at[1]+point.size[1]/2+.12,node.section-.06),point.at[2]],"tag tag-construction");
        pointTag.element.dataset.constructionNode=String(index);halos.push(halo);
        return {halo,pointTag};
      });
      let route=null;
      if(node.wire){
        const start=node.wire;
        const cableX=kind==="terminal"?-8.8:6.05,boxX=kind==="terminal"?-8.1:5.35;
        const path=[start,[start[0],node.floor+2.97,start[2]],[cableX,node.floor+2.97,start[2]],[cableX,node.floor+2.97,2.7],[boxX,node.floor+2.97,2.7],[boxX,node.floor+1.5,2.8]];
        const vectors=path.map(point=>new THREE.Vector3(...point));
        route=new THREE.Group();group.add(route);
        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vectors),new THREE.LineDashedMaterial({color:"#8c6db1",dashSize:.14,gapSize:.09,transparent:true,opacity:.85,depthTest:false}));
        line.computeLineDistances();route.add(line);
        const lengths=vectors.slice(1).map((point,segment)=>point.distanceTo(vectors[segment]));
        const total=lengths.reduce((sum,length)=>sum+length,0);
        const dot=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),new THREE.MeshBasicMaterial({color:"#b591df",depthTest:false}));
        route.add(dot);routeDots.push({dot,vectors,lengths,total,route});
        const label=exhibit.tag(route,"信号接入路径",[kind==="terminal"?-8.5:5.75,node.floor+2.8,1.2],"tag tag-construction");
        label.element.dataset.constructionNode=String(index);
      }
      resources.push({group,area,markers,route});
    });
  }
  function setStage(index) {
    stageIndex=index;phaseElapsed=0;
    const colors=["#ba8d3c","#d38346","#8c6bb1","#338878"];
    panel.querySelectorAll("[data-construction-stage]").forEach((button,item)=>button.setAttribute("aria-current",item===index?"step":"false"));
    panel.querySelector(".construction-instruction").textContent=nodes[activeIndex].steps[index];
    panel.style.setProperty("--construction-phase",colors[index]);
    halos.forEach(halo=>halo.material.color.set(colors[index]));
    resources.forEach(resource=>{resource.area.group.visible=index!==3;if(resource.route)resource.route.visible=index===2;});
  }
  function stopPlayback() {
    playing=false;panel.querySelector("[data-construction-play]").textContent="播放施工顺序";
  }
  function frameNode() {
    inspecting=false;
    panel.querySelector("[data-construction-cabinet]").textContent="打开实际控制柜";
    resources.forEach((resource,index)=>resource.group.visible=index===activeIndex);
    const node=nodes[activeIndex];
    architecture.setConstructionView(true);
    architecture.backWall.visible=true;architecture.leftWall.visible=true;
    document.body.dataset.buildingView="construction";
    exhibit.world.visible=true;exhibit.setSection(node.section);exhibit.setView(node.camera,node.at);
    exhibit.setLabelFilter(object=>object.element.dataset.constructionNode===String(activeIndex));
    onSelect(node);
  }
  function selectNode(index) {
    activeIndex=index;stopPlayback();
    const node=nodes[index];
    panel.querySelector(".construction-level").hidden=node.floor!==levels[levelIndex];
    panel.querySelectorAll("[data-construction-node]").forEach((button,item)=>button.setAttribute("aria-pressed",String(item===index)));
    panel.querySelector("[data-site-location]").textContent=node.location;
    panel.querySelector("[data-site-title]").textContent=node.title;
    panel.querySelector("[data-site-products]").innerHTML=node.products.map(item=>'<article><strong>'+item.code+'</strong><span>'+item.quantity+'</span><p>'+item.role+'</p></article>').join("");
    panel.querySelector("[data-site-valves]").textContent=node.valves;
    panel.querySelector("[data-site-sensors]").textContent=node.sensors;
    panel.querySelector("[data-site-total]").textContent=node.total;
    panel.querySelector("[data-construction-guide]").hidden=!node.guide;
    panel.querySelector("[data-construction-cabinet]").hidden=!node.cabinet;
    frameNode();setStage(0);
  }
  function close() {
    if(!enabled)return;
    enabled=false;stopPlayback();panel.hidden=true;overlay.visible=false;
    document.body.classList.remove("construction-active");launch.setAttribute("aria-pressed","false");
    architecture.setConstructionView(false);exhibit.setLabelFilter(null);exhibit.state.motion=storedMotion;
  }
  function open() {
    if(enabled)return;
    document.dispatchEvent(new Event("close-installation"));document.dispatchEvent(new Event("inspect-cabinet"));
    storedMotion=exhibit.state.motion;exhibit.state.motion=false;
    enabled=true;lastFrame=performance.now();panel.hidden=false;overlay.visible=true;
    document.body.classList.add("construction-active");launch.setAttribute("aria-pressed","true");
    document.querySelectorAll("[data-building-view]").forEach(button=>button.setAttribute("aria-pressed","false"));
    selectNode(activeIndex);
  }
  levelSelect.addEventListener("change",()=>{levelIndex=Number(levelSelect.value);renderNodes();selectNode(activeIndex);});
  panel.addEventListener("click",event=>{
    const nodeButton=event.target.closest("[data-construction-node]");if(nodeButton)selectNode(Number(nodeButton.dataset.constructionNode));
    const stageButton=event.target.closest("[data-construction-stage]");if(stageButton){stopPlayback();setStage(Number(stageButton.dataset.constructionStage));}
  });
  panel.querySelector("[data-construction-close]").addEventListener("click",()=>{close();document.querySelector('[data-building-view="1"]').click();});
  panel.querySelector("[data-construction-play]").addEventListener("click",()=>{
    if(playing){stopPlayback();return;}
    if(inspecting)frameNode();
    setStage(0);playing=true;panel.querySelector("[data-construction-play]").textContent="暂停施工顺序";
  });
  panel.querySelector("[data-construction-guide]").addEventListener("click",()=>{
    const guide=nodes[activeIndex].guide;
    returnFromGuide=true;close();
    document.dispatchEvent(new CustomEvent("open-installation-node",{detail:guide}));
  });
  panel.querySelector("[data-construction-cabinet]").addEventListener("click",()=>{
    if(inspecting){frameNode();return;}
    const key=nodes[activeIndex].cabinet;
    const cabinet=key==="floor"?cabinets.floor?.[levelIndex]:cabinets[key];
    if(!cabinet)return;
    stopPlayback();inspecting=true;resources.forEach(resource=>resource.group.visible=false);
    cabinet.inspect();panel.querySelector("[data-construction-cabinet]").textContent="返回施工位置";
  });
  document.addEventListener("close-construction",close);
  document.addEventListener("installation-closed",()=>{if(returnFromGuide){returnFromGuide=false;open();}});
  document.addEventListener("click",event=>{if(enabled&&event.target.closest("[data-reset]"))selectNode(activeIndex);},true);
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&enabled)panel.querySelector("[data-construction-close]").click();});
  exhibit.onFrame((delta,result,state,transitionDt)=>{
    if(!enabled)return;
    const now=performance.now();
    const timestep=document.hidden?0:Math.min((now-lastFrame)/1000,.1);lastFrame=now;
    elapsed+=timestep;
    if(playing){
      phaseElapsed+=timestep;
      if(phaseElapsed>=4.5){if(stageIndex<3)setStage(stageIndex+1);else stopPlayback();}
    }
    halos.forEach(halo=>{halo.material.opacity=reduced.matches?.85:.65+Math.sin(elapsed*2.5)*.18;});
    for(const entry of routeDots){
      if(!entry.route.visible)continue;
      let distance=(reduced.matches?.42:(elapsed*.8)%entry.total);
      for(let segment=0;segment<entry.lengths.length;segment++){
        if(distance<=entry.lengths[segment]){entry.dot.position.copy(entry.vectors[segment]).lerp(entry.vectors[segment+1],distance/Math.max(.001,entry.lengths[segment]));break;}
        distance-=entry.lengths[segment];
      }
    }
    const width=exhibit.renderer.domElement.clientWidth,height=exhibit.renderer.domElement.clientHeight;
    const bounds=panel.getBoundingClientRect();
    exhibit.camera.setViewOffset(width,height,width<700?0:(bounds.width+40)/2,width<700?bounds.height*.43:-8,width,height);
    exhibit.camera.updateProjectionMatrix();
  });
  renderNodes();panel.hidden=true;overlay.visible=false;launch.setAttribute("aria-pressed","false");
  return {open,close};
}
