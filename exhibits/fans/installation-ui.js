import { THREE } from "./kit/equipment.js";
import { createAssemblyStage } from "./assembly-stage.js";
import "./installation.css";

export function installGuide(exhibit,config) {
  const launch=document.createElement("button");
  launch.type="button";
  launch.className="installation-open";
  launch.textContent="安装过程 · 手部动作 / 设备位置";
  document.querySelector("[data-panel]").insertBefore(launch,document.querySelector(".presentation-details"));
  const panel=document.createElement("aside");
  panel.className="installation-panel";
  panel.setAttribute("aria-label","设备安装示意");
  panel.hidden=true;
  panel.innerHTML='<header><div><small>INSTALLATION / 安装示意</small><h2></h2></div><button type="button" data-install-close aria-label="返回联动演示">返回演示 ↗</button></header><nav aria-label="安装节点选择"></nav><p class="installation-intro"></p><div class="installation-diagram"></div><div class="installation-reading"><span>当前测点</span><b></b></div><section class="installation-note"><h3></h3><p></p><button type="button" data-install-focus>定位此设备</button><button type="button" data-install-overview>安装总览</button></section><ol class="installation-checks"></ol><details><summary>设备数量与安装边界</summary><p data-install-inventory></p><p>连接关系示意，不按比例。安装间距、测站直管段、探头插深、检修尺寸及端子容量须按设计和设备说明书复核。</p></details>';
  document.body.append(panel);
  panel.querySelector("h2").textContent=config.title;
  const overlay=new THREE.Group();
  overlay.name="installation-callouts";
  overlay.visible=false;
  exhibit.world.add(overlay);
  const markerMaterial=new THREE.MeshBasicMaterial({color:"#e7a84d",transparent:true,opacity:.35,depthWrite:false});
  const pointGeometry=new THREE.SphereGeometry(.055,12,8);
  const views=config.views.map(view=>{
    const group=new THREE.Group();
    overlay.add(group);
    const points=view.items.map((item,index)=>{
      const point=new THREE.Mesh(pointGeometry,markerMaterial);
      point.position.set(...item.at);
      group.add(point);
      const label=exhibit.tag(group,`<span class="installation-dot">${index+1}</span><span class="installation-hotspot-name">${item.code}</span>`,item.tagAt??item.at,"tag tag-installation");
      label.element.dataset.installation=view.id;
      const leaderGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...item.at),new THREE.Vector3(...(item.tagAt??item.at))]);
      const leader=new THREE.Line(leaderGeometry,new THREE.LineBasicMaterial({color:"#ad7c32",transparent:true,opacity:.7}));
      group.add(leader);
      return {point,label};
    });
    const button=document.createElement("button");
    button.type="button";
    button.textContent=view.name;
    button.addEventListener("click",()=>selectView(view.id));
    panel.querySelector("nav").append(button);
    return {...view,group,points,button};
  });
  let active=null;
  let selected=0;
  const assembly=createAssemblyStage(exhibit,panel,()=>{const itemIndex=selected;selectView(active.id);selectItem(itemIndex);});
  const animateButton=document.createElement("button");
  animateButton.type="button";
  animateButton.className="installation-animate";
  animateButton.innerHTML="▶ 播放手部安装过程 <span>拿取 → 装入 → 紧固</span>";
  panel.querySelector(".installation-intro").after(animateButton);
  animateButton.addEventListener("click",()=>{const item=active.items[selected];assembly.start(item.assembly,item.assemblyTitle??item.title);});
  function selectItem(index) {
    selected=index;
    const item=active.items[index];
    animateButton.hidden=!item.assembly;
    panel.querySelector(".installation-note h3").textContent=`${index+1} / ${item.title}`;
    panel.querySelector(".installation-note p").textContent=item.detail;
    panel.querySelectorAll("[data-install-item]").forEach(element=>element.setAttribute("aria-pressed",String(Number(element.dataset.installItem)===index)));
    active.points.forEach((entry,pointIndex)=>{
      entry.point.scale.setScalar(pointIndex===index?1.6:1);
      entry.label.element.classList.toggle("installation-selected",pointIndex===index);
    });
  }
  function selectView(id) {
    assembly.stop();
    active=views.find(view=>view.id===id);
    exhibit.state.installationView=id;
    views.forEach(view=>{view.group.visible=view.id===id;view.button.setAttribute("aria-pressed",String(view.id===id));});
    active.activate?.();
    exhibit.setSection(active.section);
    exhibit.setView(active.camera,active.target);
    exhibit.setLabelFilter(object=>object.element.dataset.installation===id||(object.element.dataset.serviceZone==="true"&&Number(object.element.dataset.serviceFloor)===active.floor));
    panel.querySelector(".installation-intro").textContent=active.subtitle;
    const arrows=active.links.map(link=>`<path d="${link.path}" fill="none" stroke="${link.color??"#428caa"}" stroke-width="2" ${link.signal?'stroke-dasharray="4 3"':''} marker-end="url(#install-arrow)"/>`).join("");
    const nodes=active.items.map((item,index)=>`<g role="button" tabindex="0" data-install-item="${index}" aria-label="${item.title}" transform="translate(${item.xy[0]},${item.xy[1]})"><rect x="-54" y="-24" width="108" height="48" rx="9"/><text x="-40" y="-6" class="diagram-number">${index+1}</text><text x="0" y="-6" text-anchor="middle">${item.short??item.title}</text><text x="0" y="12" text-anchor="middle" class="diagram-code">${item.code}</text></g>`).join("");
    panel.querySelector(".installation-diagram").innerHTML=`<svg viewBox="0 0 380 270" role="group" aria-label="点击编号查看安装测点"><defs><marker id="install-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="#728f93"/></marker></defs>${arrows}${nodes}</svg><small>点击编号，查看对应实物位置。实线为介质路径，虚线为信号。</small>`;
    panel.querySelectorAll("[data-install-item]").forEach(element=>{
      const activate=()=>selectItem(Number(element.dataset.installItem));
      element.addEventListener("click",activate);
      element.addEventListener("keydown",event=>{if(["Enter"," "].includes(event.key)){event.preventDefault();activate();}});
    });
    panel.querySelector(".installation-checks").innerHTML=active.checks.map(check=>`<li>${check}</li>`).join("");
    panel.querySelector("[data-install-inventory]").textContent=active.inventory;
    selectItem(active.initialItem??Math.max(0,active.items.findIndex(item=>item.assembly)));
  }
  function close() {
    if(!active)return;
    assembly.stop();
    active=null;
    exhibit.state.installationView=null;
    panel.hidden=true;
    overlay.visible=false;
    document.body.classList.remove("installation-active");
    config.onClose();
    document.dispatchEvent(new Event("installation-closed"));
    launch.focus({preventScroll:true});
  }
  launch.addEventListener("click",()=>{
    document.dispatchEvent(new Event("inspect-cabinet"));
    document.body.classList.add("installation-active");
    panel.hidden=false;
    overlay.visible=true;
    selectView(config.initial??views[0].id);
    panel.querySelector("[data-install-close]").focus({preventScroll:true});
  });
  document.addEventListener("open-installation-node",event=>{
    const view=views.find(item=>item.id===event.detail?.view);
    if(!view)return;
    document.dispatchEvent(new Event("inspect-cabinet"));
    document.body.classList.add("installation-active");
    panel.hidden=false;overlay.visible=true;
    selectView(view.id);selectItem(event.detail.item??0);
    const item=active.items[selected];
    if(item.assembly)assembly.start(item.assembly,item.assemblyTitle??item.title);
  });
  panel.querySelector("[data-install-close]").addEventListener("click",close);
  panel.querySelector("[data-install-focus]").addEventListener("click",()=>{
    const item=active.items[selected];
    const offset=item.offset??[2.1,1.35,3];
    exhibit.setView(item.at.map((value,index)=>value+offset[index]),item.at);
  });
  panel.querySelector("[data-install-overview]").addEventListener("click",()=>exhibit.setView(active.camera,active.target));
  document.addEventListener("keydown",event=>{if(event.key==="Escape")close();});
  document.addEventListener("inspect-cabinet",close);
  document.addEventListener("close-installation",close);
  document.addEventListener("click",event=>{if(active&&event.target.closest("[data-reset]"))close();},true);
  exhibit.onFrame((delta,result)=>{
    if(!active||assembly.active)return;
    const canvas=exhibit.renderer.domElement;
    const width=canvas.clientWidth;
    const height=canvas.clientHeight;
    const bounds=panel.getBoundingClientRect();
    exhibit.camera.setViewOffset(width,height,width<700?0:(bounds.width+36)/2,width<700?bounds.height/2:-20,width,height);
    exhibit.camera.updateProjectionMatrix();
    const item=active.items[selected];
    panel.querySelector(".installation-reading b").textContent=(item.screens??[]).map(key=>result.screens[key]).filter(Boolean).join(" / ")||"安装位置与连接关系";
  });
}
