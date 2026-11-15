export function installBillingPanel(exhibit) {
  const card=document.createElement("section");
  card.className="air-control billing-card";
  card.setAttribute("aria-label","运行时长与能量计量示例");
  document.querySelector("[data-panel] .story-transport").after(card);
  let previous="";
  exhibit.onFrame((delta,result,state)=>{
    card.hidden=![4,6,7].includes(state.mode);
    if(card.hidden)return;
    const signature=JSON.stringify([state.mode,state.hours,state.hour,result.rooms,result.energy,result.heatMeterAvailable,result.sensorValid,result.electricKwh]);
    if(signature===previous)return;previous=signature;
    if(state.mode===4){
      card.innerHTML=`<strong>4G 定时供电 · 独立电能表</strong><p>${state.hour}:00 · ${result.rooms.some(Boolean)?"供电允许，按房间需求运行":"时段外或无需求，动力停止"}</p><div class="billing-row"><span>301 / 302 房合计</span><b>${result.electricKw.toFixed(2)} kW</b></div><div class="billing-row"><span>假设 ${state.hours} h 持续工况</span><b>${result.electricKwh.toFixed(2)} kWh 电量</b></div><small>电量为负载模型估算；普通电表展示电量采集；当前读数为模型估算。</small>`;
      return;
    }
    const time=state.mode===6;
    card.innerHTML=`<strong>${time?"运行时长":"冷量"}计量 · 示例</strong>${result.rooms.map((running,index)=>`<div class="billing-row"><span>${301+index} 房</span><b>${time?(running?state.hours:0)+" h":result.heatMeterAvailable&&result.sensorValid?result.energy[index].toFixed(2)+" kWh 冷量":"缺少计量输入 · 暂停计量"}</b></div>`).join("")}<small>当前工况 × 假设 ${state.hours} h 演算。冷量与耗电分别计量。</small>`;
  });
}
