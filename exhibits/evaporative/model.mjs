const clamp=(value,minimum,maximum)=>Math.max(minimum,Math.min(maximum,value));
export const INITIAL={temperature:38,humidity:38,units:[true,true,true],enabled:true,water:72,fault:'normal',mode:'cool',cloud:true,motion:true,wetness:0,drainSeconds:0,draining:false};
export function wetBulb(temperature,humidity){
  const relative=clamp(humidity,5,99);
  return Math.min(temperature,temperature*Math.atan(.151977*Math.sqrt(relative+8.313659))+Math.atan(temperature+relative)-Math.atan(relative-1.676331)+.00391838*Math.pow(relative,1.5)*Math.atan(.023101*relative)-4.686035);
}
export function solve(state){
  const wet=wetBulb(state.temperature,state.humidity);
  const potential=Math.max(0,state.temperature-wet);
  const cooling=state.mode==='cool'&&state.units.some(Boolean);
  const safe=state.water>15&&state.fault==='normal';
  const permit=state.enabled&&cooling&&safe&&state.temperature>=28&&potential>=3&&!state.draining;
  const intensity=permit?clamp((state.temperature-26)/16,.25,1):0;
  const pumpHz=permit?25+intensity*25:0;
  const active=state.units.map(running=>running&&permit);
  const effectiveWetness=permit?clamp(state.wetness,0,1):0;
  const drop=Math.min(8,potential*.64)*effectiveWetness;
  const baseline=state.units.map((running,index)=>running?(11+index*2.5)*(1+Math.max(0,state.temperature-30)*.028):0);
  const power=baseline.map(value=>value*(1-drop*.024));
  const pumpPower=permit?.45*Math.pow(pumpHz/50,3):0;
  const returnPump=permit||state.draining;
  const returnHz=returnPump?(state.draining?30:25+20*intensity):0;
  const returnPower=.18*Math.pow(returnHz/50,3);
  const totalPower=power.reduce((total,value)=>total+value,0)+pumpPower+returnPower;
  const basePower=baseline.reduce((total,value)=>total+value,0);
  const status=state.draining?'停机排空':!safe?'保护停水':!cooling?'外机待机':!state.enabled?'原机运行':potential<3?'高湿待机':state.temperature<28?'低温待机':state.wetness<.9?'湿帘预润湿':'按需预冷';
  const reason=state.water<=15?'水箱低液位，撤销供水泵与支阀许可':state.fault==='flow'?'未建立水流，停止供水并等待检查':state.draining?'排出支管余水，回水泵按液位回收':!cooling?'无制冷运行需求，湿帘供水停止':!state.enabled?'预冷系统旁路，保留外机原有保护':potential<3?'干湿球温差不足，减少无效供水':state.temperature<28?'环境温度较低，系统保持待命':state.cloud?'逐台读取外机状态，本地控制湿帘供水':'云端离线，本地联动与缺水保护继续有效';
  return {wetBulb:wet,potential,permit,active,pumpHz,pumpPower,returnHz,returnPower,drop,intake:state.temperature-drop,power,baseline,totalPower,basePower,status,reason,wetness:effectiveWetness,returnPump,valves:active.map((active,index)=>active?clamp(intensity*(.8+index*.1),0,1):0),draining:state.draining,cloud:state.cloud};
}
export function advance(state,delta){
  if(!Number.isFinite(delta)||delta<=0||!state.motion)return;
  if(state.draining){state.drainSeconds+=delta;if(state.drainSeconds>=8){state.draining=false;state.drainSeconds=0;}}
  const result=solve(state);
  const target=result.permit?1:0;
  state.wetness+=Math.sign(target-state.wetness)*Math.min(Math.abs(target-state.wetness),delta*(result.permit?.28:.65));
}
export function preset(state,name){
  const motion=state.motion;
  Object.assign(state,structuredClone(INITIAL),{motion});
  if(name==='humid'){state.temperature=32;state.humidity=92;}
  if(name==='low-water')state.water=8;
  if(name==='stop'){state.units=[false,false,false];state.draining=true;}
  if(name==='offline')state.cloud=false;
}
