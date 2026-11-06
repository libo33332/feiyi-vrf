const HEAD = 230;
const RISER = 0.9;
const TERMINAL = 60 / 9;
const clamp = (value,minimum,maximum) => Math.min(maximum,Math.max(minimum,value));
export const INITIAL = {mode:1,floors:[true,true,true,true],event:"normal",motion:true,valvePositions:null,plantIsolated:false,plantDuty:0,plantTransition:null,pumpHz:50};

export const FLOOR_BRANCH = {supplyDepth:-2.8,returnDepth:-1.9,supplyHeight:2.42,returnHeight:2.6,valveX:2.98,strainerX:3.47,isolationX:4,pressureHighX:2.69,taps:[-5.62,.73],fcuXs:[-6.35,0],maintenanceLeft:1.45,supplyTemperatureX:2.12};

export function advanceControl(state,delta) {
  if(state.plantTransition&&state.motion!==false&&Number.isFinite(delta)&&delta>0){
    state.plantTransition.elapsed+=delta;
    if(state.plantTransition.elapsed>=3){state.plantDuty=state.plantTransition.target;state.plantTransition=null;}
  }
  const target=solve({...state,valvePositions:null}).actual;
  if(!state.valvePositions) state.valvePositions=[...target];
  if(state.motion===false || !Number.isFinite(delta) || delta<=0) return;
  state.valvePositions=state.valvePositions.map((opening,index)=>{
    if(state.event==="stuck"&&index===2) return 1;
    const difference=target[index]-opening;
    return opening+Math.sign(difference)*Math.min(Math.abs(difference),delta/2.4);
  });
}

export function network(openings,pumpOn = true,extraResistance = [0,0,0,0],speedRatio=1) {
  if (!pumpOn) return {q:[0,0,0,0],available:[0,0,0,0],dp:[0,0,0,0]};
  const resistance = openings.map((opening,index) => opening>0.001 ? TERMINAL+2/opening**2+(extraResistance[index]??0) : Infinity);
  const equivalents=Array(4).fill(Infinity);
  for(let index=3;index>=0;index--){
    const branchConductance=1/Math.sqrt(resistance[index]);
    const onwardConductance=index<3?1/Math.sqrt(RISER+equivalents[index+1]):0;
    equivalents[index]=1/(branchConductance+onwardConductance)**2;
  }
  const q=[],available=[];
  let pressure=HEAD*speedRatio**2;
  for(let index=0;index<4;index++){
    const trunkFlow=Math.sqrt(pressure/(RISER+equivalents[index]));
    pressure=Math.max(0,pressure-RISER*trunkFlow**2);
    available.push(pressure);
    q.push(Math.sqrt(pressure/resistance[index]));
  }
  return {q,available,dp:q.map(value=>TERMINAL*value**2)};
}

function regulate(floors,target=3,held={},extraResistance=[0,0,0,0],speedRatio=1) {
  let openings = floors.map((occupied,index)=>occupied?(held[index]??1):0);
  for(let iteration=0;iteration<100;iteration++) {
    const result=network(openings,true,extraResistance,speedRatio);
    openings=openings.map((opening,index)=>floors[index]?(held[index]??clamp(opening*(target/Math.max(result.q[index],0.01))**0.3,0.02,1)):0);
  }
  return openings;
}
const commissioningTarget = 2.3;
const commissioned = regulate([true,true,true,true],commissioningTarget);

export function solve(state) {
  const valid = !["sensor","reversed"].includes(state.event);
  const requested = state.floors;
  const pumpHz=clamp(state.pumpHz??50,35,50),speedRatio=pumpHz/50;
  const extraResistance=state.event==="strainer"?[0,0,18,0]:[0,0,0,0];
  let commands = requested.map(occupied=>Number(occupied));
  if(state.mode===2) {
    commands=regulate(requested,Math.sqrt((state.dpSetpoint??60)/TERMINAL),valid?{}:{2:commissioned[2]},extraResistance,speedRatio);
  }
  if(state.mode===3) commands=requested.map((occupied,index)=>occupied?commissioned[index]:0);
  const actual=commands.map((opening,index)=>state.event==="stuck"&&index===2?1:clamp(state.valvePositions?.[index]??opening,0,1));
  const moving=commands.map((opening,index)=>Math.abs(opening-actual[index])>.001&&!(state.event==="stuck"&&index===2));
  const pumpOn=requested.some(Boolean)&&!state.plantIsolated&&!state.plantTransition;
  const result=network(actual,pumpOn,extraResistance,speedRatio);
  const duty=state.plantDuty??0,transition=state.plantTransition;
  const selected=transition&&transition.elapsed>=2?transition.target:duty;
  const bankOpen=[0,1].map(index=>index===selected&&!state.plantIsolated&&requested.some(Boolean)&&!(transition&&transition.elapsed>=1&&transition.elapsed<2));
  const bankRunning=[0,1].map(index=>pumpOn&&index===duty);
  const driveHz=[...bankRunning.map(on=>on?30+5*requested.filter(Boolean).length:0),...bankRunning.map(on=>on?pumpHz:0),...bankRunning.map(on=>on?pumpHz:0)];
  const ratio=result.q.map(value=>value/3);
  const deltaTemp=result.q.map((flow,index)=>flow>0.001&&requested[index]?Math.min(14,15/flow):0);
  const supplyWater=result.q.map(flow=>flow>.001?7:null);
  const returnWater=supplyWater.map((temperature,index)=>temperature===null?null:temperature+deltaTemp[index]);
  const thermalKw=result.q.map((flow,index)=>4.186*flow*deltaTemp[index]);
  const mismatch=commands.some((command,index)=>!moving[index]&&Math.abs(command-actual[index])>0.1);
  const shortfall=state.mode===2&&requested.some((occupied,index)=>occupied&&result.dp[index]<(state.dpSetpoint??60)*.95);
  const imbalance=requested.some((occupied,index)=>occupied&&(ratio[index]<0.8||ratio[index]>1.2));
  const status=state.plantIsolated?"机组隔离蝶阀已关闭：撤销主机与水泵许可，全楼停止供水":state.plantTransition?"主备切换：停机停泵、隔离原组、开启备用组后恢复运行":!pumpOn?"全部楼层撤销需求：停止泵许可；最小流量措施需工程设计确认":state.event==="reversed"?"3F 正负取压反接：负压差无效，仅该支路退出自动调节；核对 H/L 和排气":!valid?"3F 压差信号失效：仅该支路退出自动调节，回退调试开度；其他楼层维持控制":mismatch?"3F 指令关闭，位置反馈仍开（模型估算仍有流量）：执行异常":state.event==="strainer"?"3F 阀位反馈正常，模型估算流量偏低：疑似过滤器堵塞或气堵，不能直接判为阀门卡滞":shortfall?"部分楼层调节已到上限，受泵扬程和管网阻力限制":state.mode===3?"固定调试开度：流量比接近不等于满足设计流量，仍需核查输送能力":imbalance?state.mode===2?"当前目标下流量偏离设计参考值：按末端负荷核查压差目标":"开关模式存在流量分配偏差：检查各层设计流量比，安排平衡调试":"指令、位置反馈、估算流量和受控压差相互核对";
  const total=result.q.reduce((sum,flow)=>sum+flow,0);
  const terminalFlow=result.q.map(flow=>[flow/2,flow/2]);
  const terminalCooling=result.q.map((flow,index)=>requested[index]&&flow>.01);
  return {
    ...result,open:commands,actual,moving,terminalFlow,terminalCooling,ratio,dt:deltaTemp,supplyWater,returnWater,thermalKw,cap:ratio.map(value=>Math.min(1,value)),alarm:mismatch||!valid||!pumpOn||shortfall||imbalance||state.event==="strainer",pumpOn,status,total,flowSpeed:pumpOn?total/12:0,bankOpen,bankRunning,driveHz,
    stats:[["总流量 · 模型估算",`${total.toFixed(2)} L/s`],["水泵许可",pumpOn?"运行":"停止"],["3F 指令 / 反馈",`${Math.round(commands[2]*100)} / ${Math.round(actual[2]*100)}%`],["3F 受控段压差",valid?`${result.dp[2].toFixed(1)} kPa`:"无有效读数"]],
    screens:{headerFlow:`总流量 ${total.toFixed(2)} L/s · 模型估算`,
      ...Object.fromEntries(actual.map((opening,index)=>[`balance${index}`,`${Math.round((state.mode===3?opening:1)*100)}% · ${state.mode===3?"调试保持":"全开"}`])),
      ...Object.fromEntries(supplyWater.map((temperature,index)=>[`ts${index}`,temperature===null?"停流 · 不计量":`${temperature.toFixed(1)} ℃`])),
      ...Object.fromEntries(returnWater.map((temperature,index)=>[`tr${index}`,temperature===null?"停流 · 不计量":`${temperature.toFixed(1)} ℃`])),
      ...Object.fromEntries(result.q.map((flow,index)=>[`ft${index}`,`${flow.toFixed(2)} L/s · 估算`])),
      ...Object.fromEntries(result.q.map((flow,index)=>[`f${index}`,flow>.01?`两台风盘${requested[index]?"同时供水":"仍有水流"} · 估算 ${flow.toFixed(2)} L/s`:"总支路断流 · 两台风盘停供"])),
      ...Object.fromEntries(terminalFlow.flatMap((flows,index)=>flows.map((flow,terminal)=>[`terminal${index}${terminal}`,flow>.01?`估算 ${flow.toFixed(2)} L/s${requested[index]?" · 供冷":moving[index]?" · 关阀中":" · 异常供水"}`:"停止供水"]))),
      ...Object.fromEntries(result.dp.map((pressure,index)=>[`dp${index}`,!valid&&index===2?state.event==="reversed"?`−${pressure.toFixed(1)} kPa · 反接无效`:"信号无效":`${pressure.toFixed(1)} kPa`])),
      ...Object.fromEntries(deltaTemp.map((temperature,index)=>[`dt${index}`,requested[index]&&pumpOn?`${temperature.toFixed(1)} K`:"—"])),
      ...Object.fromEntries(actual.map((opening,index)=>[`v${index}`,state.mode===3?`总阀${requested[index]?"开":"关"} · 平衡阀 ${Math.round(opening*100)}%`:`指令 ${Math.round(commands[index]*100)} / 反馈 ${Math.round(opening*100)}%`]))
    }
  };
}
