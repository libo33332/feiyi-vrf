export function installDiagnostic(exhibit) {
  const card=document.createElement("details");
  card.className="valve-type-card diagnostic-card";
  card.innerHTML='<summary>异常证据 · 规则演示</summary><p data-diagnostic-status></p><dl><dt>3F 指令 / 阀位反馈</dt><dd data-diagnostic-position></dd><dt>3F 估算流量 / 受控段压差</dt><dd data-diagnostic-flow></dd><dt>建议核查</dt><dd data-diagnostic-check></dd></dl><small>用于讲解执行检测与预警分析；未连接 AI 模型，不能替代现场诊断。</small>';
  document.querySelector("[data-panel] .presentation-details").before(card);
  let previous="";
  exhibit.onFrame((delta,result,state)=>{
    const signature=JSON.stringify([state.mode,state.event,result.open[2],result.actual[2],result.q[2],result.dp[2]]);
    if(signature===previous)return;previous=signature;
    card.hidden=state.mode!==1;
    const invalid=["sensor","reversed"].includes(state.event);
    card.querySelector("[data-diagnostic-status]").textContent=result.status;
    card.querySelector("[data-diagnostic-position]").textContent=`${Math.round(result.open[2]*100)}% / ${Math.round(result.actual[2]*100)}%${result.moving[2]?" · 正在行程内":""}`;
    card.querySelector("[data-diagnostic-flow]").textContent=`${result.q[2].toFixed(2)} L/s（估算） / ${invalid?"无效":result.dp[2].toFixed(1)+" kPa"}`;
    card.querySelector("[data-diagnostic-check]").textContent=state.event==="stuck"?"关阀后阀位仍开；水流仅为模型估算：检查执行器供电、联轴机构及阀体；由人工确认。":state.event==="strainer"?"阀位正常而估算流量偏低：依次检查隔断、过滤器、气堵和泵压，不能直接归因于阀卡滞。":invalid?"先检查 H/L、排气与信号线路，恢复有效测量后再启用自动调节。":"对照命令、到位反馈、估算流量与压差；执行行程结束前不直接判故障。";
  });
}
