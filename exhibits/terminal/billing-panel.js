import {BILLING} from "./model.mjs";

export function installBillingPanel(exhibit) {
  const card=document.createElement("section");
  card.className="air-control billing-card";
  card.setAttribute("aria-label","计量与费用示例");
  document.querySelector("[data-panel] .story-transport").after(card);
  let previous="";
  exhibit.onFrame((delta,result,state)=>{
    card.hidden=![4,6,7].includes(state.mode);
    if(card.hidden)return;
    const signature=JSON.stringify([state.mode,state.hours,state.hour,result.rooms,result.energyFees,result.timeFees,result.electricKwh]);
    if(signature===previous)return;previous=signature;
    if(state.mode===4){
      card.innerHTML=`<strong>4G 定时供电 · 独立电能表</strong><p>${state.hour}:00 · ${result.rooms.some(Boolean)?"供电允许，按房间需求运行":"时段外或无需求，动力停止"}</p><div class="billing-row"><span>301 / 302 房合计</span><b>${result.electricKw.toFixed(2)} kW</b></div><div class="billing-row"><span>假设 ${state.hours} h 持续工况</span><b>${result.electricKwh.toFixed(2)} kWh 电量</b></div><small>电量为负载模型估算；普通电表展示电量采集；当前读数为模型估算。</small>`;
      return;
    }
    const time=state.mode===6;
    card.innerHTML=`<strong>${time?"时间型":"能量型"}计费 · 示例</strong><p>示例单价 ${time?BILLING.timeRate.toFixed(2)+" 元/h":BILLING.thermalRate.toFixed(2)+" 元/kWh 冷量"}</p>${result.rooms.map((running,index)=>`<div class="billing-row"><span>${301+index} 房<br><small>${time?(running?state.hours:0)+" h":result.heatMeterAvailable&&result.sensorValid?result.energy[index].toFixed(2)+" kWh 冷量":"未安装流量计 · 缺少计量输入"}</small></span><b>${time?result.timeFees[index].toFixed(2)+" 元":result.energyFees[index]===null?"暂停计费":result.energyFees[index].toFixed(2)+" 元"}</b></div>`).join("")}<small>当前工况 × 假设 ${state.hours} h 演算，不生成账单。冷量与耗电分别计量。</small>`;
  });
}
