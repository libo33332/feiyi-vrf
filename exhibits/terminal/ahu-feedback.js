import "./ahu-feedback.css";

export function installAhuFeedback(exhibit) {
  const card=document.createElement("section");card.className="ahu-feedback";card.setAttribute("aria-label","组空变频与压差");
  card.innerHTML='<header><strong>组空 · 变频改造</strong><span data-drive-status></span></header><div class="ahu-speed"><span class="ahu-rotor" aria-hidden="true">✣</span><b data-frequency></b><span data-power></span></div><div class="ahu-speed-track"><i></i></div><div class="ahu-pressure"><div><span>进风静压</span><b data-inlet></b></div><span>→</span><div><span>出风静压</span><b data-outlet></b></div><div class="ahu-difference"><span>两端压差</span><b data-pressure-difference></b></div></div><div class="ahu-presets"><button type="button" data-load="low">低负载</button><button type="button" data-load="high">高负载</button></div><details><summary>进出风阀调节 · 蓝牙采集</summary><label>进风阀 <output data-damper-value="inlet"></output><input aria-label="组空进风阀开度" type="range" min="30" max="100" step="5" value="90" data-damper="inlet"></label><label>出风阀 <output data-damper-value="outlet"></output><input aria-label="组空出风阀开度" type="range" min="30" max="100" step="5" value="90" data-damper="outlet"></label><p data-bluetooth></p><small>静压测点采用同一参考压力；压差显示机组两端压力变化，风量由独立测站提供。频率和功率为教学模拟。</small></details>';
  document.querySelector("[data-panel]").insertBefore(card,document.querySelector(".air-control"));
  card.addEventListener("click",event=>{
    const button=event.target.closest("[data-load]");if(!button)return;
    document.dispatchEvent(new Event("inspect-cabinet"));exhibit.state.motion=true;exhibit.state.event="normal";
    exhibit.state.people=button.dataset.load==="low"?80:180;
    exhibit.state.staticTarget=button.dataset.load==="low"?120:220;
    exhibit.setMode(3);exhibit.syncPanel();
  });
  card.addEventListener("input",event=>{
    const input=event.target.closest("[data-damper]");if(!input)return;
    document.dispatchEvent(new Event("inspect-cabinet"));exhibit.state.motion=true;
    exhibit.state[input.dataset.damper+"Opening"]=Number(input.value);
    exhibit.setMode(3);exhibit.syncPanel();
  });
  exhibit.onFrame((delta,result,state)=>{
    card.hidden=state.mode>3;
    card.querySelector("[data-drive-status]").textContent=result.ahuOn?"本地调速":result.alarm?"联锁停机":"待机";
    card.querySelector("[data-frequency]").textContent=result.fanHz.toFixed(1)+" Hz";
    card.querySelector("[data-power]").textContent=result.fanPowerKw.toFixed(2)+" kW · 估算";
    card.querySelector(".ahu-speed-track i").style.width=result.fan*100+"%";
    card.querySelector(".ahu-rotor").style.animationDuration=(2.4/Math.max(.1,result.fan))+"s";
    card.querySelector(".ahu-rotor").style.animationPlayState=result.ahuOn&&state.motion?"running":"paused";
    for(const side of ["inlet","outlet"]) {
      card.querySelector("[data-"+side+"]").textContent=result.screens[side+"Pressure"];
      card.querySelector('[data-damper-value="'+side+'"]').textContent=result.screens[side+"Damper"];
      card.querySelector('[data-damper="'+side+'"]').value=state[side+"Opening"]??90;
    }
    card.querySelector("[data-pressure-difference]").textContent=result.screens.unitPressureDifference;
    card.querySelector("[data-bluetooth]").textContent=result.bluetoothOnline?"蓝牙温度 → 接收网关 → 本地控制":"蓝牙失联 · 温度优化退出，有线保护保留";
  });
}
