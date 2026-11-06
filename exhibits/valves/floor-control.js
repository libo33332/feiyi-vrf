import { THREE, mat, cyl } from "./kit/equipment.js";
import { FLOOR_BRANCH } from "./model.mjs";

export function installFloorControl(exhibit,floors,insulation,serviceZones,architecture) {
  const panel=document.querySelector("[data-panel]");
  const controls=document.createElement("section");
  controls.className="floor-control";
  controls.setAttribute("aria-label","楼层总支路供水");
  controls.innerHTML='<div class="floor-control-heading"><strong>总阀 → 本层两台末端</strong><span>点击楼层查看</span></div>';
  const rows=floors.map((height,index)=>{
    const row=document.createElement("div");
    row.className="floor-control-row";
    row.innerHTML=`<button type="button" class="floor-focus" aria-label="查看 ${index+1}F 总支路">${index+1}F</button><div class="floor-water"><span class="floor-water-status"></span><div class="floor-terminals"><span>↳ 风盘 01</span><span>↳ 风盘 02</span></div></div><button type="button" class="floor-switch"></button>`;
    row.querySelector(".floor-focus").addEventListener("click",()=>{
      document.dispatchEvent(new Event("inspect-cabinet"));
      exhibit.state.motion=true;
      architecture.setInteriorCutaway(true);
      document.body.dataset.buildingView='rooms';
      exhibit.setSection(height+3.1);
      exhibit.setView([7.1,height+7.7,9.8],[.6,height+1.75,-1.45]);
      exhibit.setLabelFilter(object=>(object.element.dataset.serviceZone==="true"&&Number(object.element.dataset.serviceFloor)===height)||[...object.element.querySelectorAll("[data-screen]")].some(element=>[`v${index}`,`terminal${index}0`,`terminal${index}1`].includes(element.dataset.screen)));
      insulation.forEach((jacket,jacketIndex)=>{jacket.visible=jacketIndex!==index;});
      serviceZones.forEach(shape=>{shape.visible=false;});
    });
    row.querySelector(".floor-switch").addEventListener("click",()=>{
      document.dispatchEvent(new Event("inspect-cabinet"));
      exhibit.state.motion=true;
      exhibit.state.event="normal";
      exhibit.state.floors[index]=!exhibit.state.floors[index];
      exhibit.syncPanel();
    });
    controls.append(row);
    return row;
  });
  panel.insertBefore(controls,panel.querySelector(".presentation-details"));
  const indicators=[];
  floors.forEach((height,index)=>{
    const supplyHeight=height+FLOOR_BRANCH.supplyHeight;
    const paths=[
      [[2.78,supplyHeight,-2.8],[FLOOR_BRANCH.taps[0],supplyHeight,-2.8]],
      ...FLOOR_BRANCH.taps.map((tap,terminal)=>[[tap,supplyHeight,-2.8],[tap,supplyHeight,-2.6],[tap-.18,height+2.79,-2.6]])
    ];
    paths.forEach(points=>{
      const curve=new THREE.CurvePath();
      points.slice(1).forEach((point,pointIndex)=>curve.add(new THREE.LineCurve3(new THREE.Vector3(...points[pointIndex]),new THREE.Vector3(...point))));
      const arrows=Array.from({length:points.length===2?4:2},()=>{
        const arrow=cyl(exhibit.world,.065,.18,[0,0,0],mat("#87ceff",{emissive:"#227bce",emissiveIntensity:.4}),{r2:0,segments:8,cast:false});
        return arrow;
      });
      indicators.push({curve,arrows,index,distance:curve.getLength(),phase:0});
    });
  });
  const up=new THREE.Vector3(0,1,0);
  let lastSummary="";
  exhibit.onFrame((delta,result,state)=>{
    for(const path of indicators) {
      path.phase=(path.phase+delta*.7*result.q[path.index]/3/path.distance)%1;
      path.arrows.forEach((arrow,arrowIndex)=>{
        arrow.visible=result.q[path.index]>.01;
        const position=(path.phase+arrowIndex/path.arrows.length)%1;
        arrow.position.copy(path.curve.getPointAt(position));
        arrow.quaternion.setFromUnitVectors(up,path.curve.getTangentAt(position));
      });
    }
    const summary=JSON.stringify([state.floors,result.actual.map(value=>Math.round(value*100)),result.q.map(value=>value.toFixed(2))]);
    if(summary===lastSummary) return;
    lastSummary=summary;
    rows.forEach((row,index)=>{
      const flowing=result.q[index]>.01;
      const unexpected=flowing&&!state.floors[index]&&!result.moving[index];
      row.dataset.flow=flowing?unexpected?"unexpected":"on":"off";
      row.querySelector(".floor-water-status").textContent=state.plantIsolated?"机组隔离 · 停止供水":result.moving[index]?`阀位 ${Math.round(result.actual[index]*100)}% · 估算 ${result.q[index].toFixed(2)} L/s`:unexpected?"总阀卡开 · 仍有供水":flowing?`估算供水 ${result.q[index].toFixed(2)} L/s`:"总阀关闭 · 两台停供";
      const button=row.querySelector(".floor-switch");
      button.textContent=state.floors[index]?"关阀":"开阀";
      button.setAttribute("aria-label",`${state.floors[index]?"关闭":"打开"} ${index+1}F 总阀`);
      button.setAttribute("aria-pressed",String(state.floors[index]));
      row.querySelectorAll(".floor-terminals span").forEach((terminal,terminalIndex)=>terminal.setAttribute("title",`估算 ${result.terminalFlow[index][terminalIndex].toFixed(2)} L/s · 两台等阻力示意`));
    });
  });
}
