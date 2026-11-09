import { companionEnabled } from "./residential-control.mjs";
export const BILLING = {timeRate:2.5,thermalRate:.8,roomInputKw:.06};
const clamp = (value,minimum,maximum) => Math.min(maximum,Math.max(minimum,value));
export const INITIAL = { mode:1, people:120, hour:14, cards:[true,true], occupied:[true,true], probeAngle:20, heatMeterAvailable:false, filter:20, filter3:20, roomTemp2:27, roomTemp3:26, setpoint2:24, setpoint3:24, cloud:true, hours:8, fanEnabled:true, event:"normal", motion:true, sequenceElapsed:30, sequenceRequest:true, sequenceFault:null, condensateLatched:false, condensateLatched3:false, fanDrive:.75, staticTarget:180, inletOpening:90, outletOpening:90, coilOpening:.55 };
const ventilationFaults = ["damper","ea-damper","return-damper","fan-fault","exhaust-fault","inlet-damper","outlet-damper","vfd-fault"];

function demand(state) {
  if(["sensor","bluetooth"].includes(state.event)) return true;
  const co2=420+state.people*4;
  const temperature=25+state.people*.012;
  return state.mode===1 ? co2>800 || temperature>26 : state.mode===2 ? temperature>26 : true;
}

export function advanceControl(state, delta) {
  if(state.event==="condensate") state.condensateLatched=true;
  if(state.event==="condensate3") state.condensateLatched3=true;
  if(state.motion===false || !Number.isFinite(delta) || delta<=0) return;
  const requested=demand(state);
  const fault=ventilationFaults.includes(state.event)?state.event:null;
  if(state.sequenceFault && !fault) state.sequenceElapsed=0;
  state.sequenceFault=fault;
  if(requested!==state.sequenceRequest) {
    state.sequenceRequest=requested;
    state.sequenceElapsed=0;
  }
  state.sequenceElapsed=Math.min(30,(state.sequenceElapsed ?? 30)+delta);
  const result=solve(state);
  const interval=Math.min(delta,.25);
  if(result.ahuOn && state.mode===3 && result.sensorValid) {
    state.fanDrive=clamp((state.fanDrive??.75)+(result.staticSetpoint-result.staticPressure)/300*interval,.3,1);
  }
  if(result.waterPermission && result.bluetoothOnline) {
    state.coilOpening=clamp((state.coilOpening??.55)+(result.supplyTemperature-16)*.09*interval,0,1);
  }
}

export function resetTrips(state, index=0) {
  if(![0,1].includes(index) || state.event===(index===0?"condensate":"condensate3")) return false;
  state[index===0?"condensateLatched":"condensateLatched3"]=false;
  return true;
}

export function solve(state) {
  const cloud=state.cloud && state.event!=="cloud";
  const sensorValid=state.event!=="sensor";
  const bluetoothOnline=sensorValid && state.event!=="bluetooth";
  const airflowValid=sensorValid && state.event!=="airflow-sensor";
  const supplyValid=state.event!=="warm-water";
  const panHighByRoom=[state.event==="condensate",state.event==="condensate3"];
  const panTrips=panHighByRoom.map((high,index)=>high || Boolean(state[index===0?"condensateLatched":"condensateLatched3"]));
  const co2=420+state.people*4;
  const returnTemp=25+state.people*.012;
  const ahuRequest=demand(state);
  const elapsed=state.sequenceElapsed??30;
  const damperCommand=ahuRequest;
  const damperProof=damperCommand && elapsed>=1.6 && state.event!=="damper";
  const exhaustDamperProof=damperCommand && elapsed>=1.6 && state.event!=="ea-damper";
  const returnDamperProof=damperCommand && elapsed>=1.6 && state.event!=="return-damper";
  const inletDamperProof=damperCommand && elapsed>=1.6 && state.event!=="inlet-damper";
  const outletDamperProof=damperCommand && elapsed>=1.6 && state.event!=="outlet-damper";
  const ventilationPermission=damperProof && exhaustDamperProof && returnDamperProof && inletDamperProof && outletDamperProof;
  const fanCommand=ventilationPermission && state.event!=="exhaust-fault" && state.event!=="vfd-fault";
  const exhaustCommand=ventilationPermission && state.event!=="fan-fault" && state.event!=="vfd-fault";
  const fanProof=fanCommand && elapsed>=3.2 && state.event!=="fan-fault";
  const exhaustProof=exhaustCommand && elapsed>=3.2 && state.event!=="exhaust-fault";
  const ahuOn=fanProof && exhaustProof;
  const fan=ahuOn ? !sensorValid ? .5 : state.mode===3 ? clamp(state.fanDrive??.75,.3,1) : 1 : 0;
  const staticSetpoint=clamp(state.staticTarget??180,90,240);
  const inletOpening=inletDamperProof?clamp((state.inletOpening??90)/100,.3,1):0;
  const outletOpening=outletDamperProof?clamp((state.outletOpening??90)/100,.3,1):0;
  const ductFactor=.55+.45*Math.min(inletOpening,outletOpening);
  const staticPressure=300*fan**2*ductFactor;
  const inletPressure=-80*fan**2*(2-inletOpening);
  const outletPressure=staticPressure+60*fan**2/Math.max(.3,outletOpening);
  const unitPressureDifference=outletPressure-inletPressure;
  const fanHz=50*fan;
  const fanPowerKw=5.5*fan**3;
  const waterPermission=ahuOn && elapsed>=4.2;
  const valve=waterPermission ? bluetoothOnline ? clamp(state.coilOpening??.55,0,1) : .3 : 0;
  const supplyTemperature=returnTemp-(returnTemp-(supplyValid?7:17))*valve;
  const outsideAir=ahuOn && ventilationPermission;
  const supplyAirflow=6000*fan*Math.sqrt(ductFactor);
  const outdoorSetpoint=outsideAir?clamp(state.people*30,600,supplyAirflow*.55):0;
  const outsideAirflow=outsideAir ? airflowValid ? outdoorSetpoint : supplyAirflow*.3 : 0;
  const outdoorFraction=supplyAirflow>0?outsideAirflow/supplyAirflow:0;
  const exhaustAirflow=outsideAirflow;
  const returnAirflow=supplyAirflow;
  const recirculatedAirflow=returnAirflow-exhaustAirflow;
  const exhaustSpeed=ahuOn?exhaustAirflow/3300:0;
  const airflows={outdoor:outsideAirflow,supply:supplyAirflow,return:returnAirflow,exhaust:exhaustAirflow,recirculated:recirculatedAirflow,mixed:supplyAirflow};
  const damperPositions={inlet:inletOpening,outlet:outletOpening,outdoor:damperProof?(ahuOn?outdoorFraction:1):0,exhaust:exhaustDamperProof?1:0,recirculated:returnDamperProof?(ahuOn?1-outdoorFraction:1):0};
  const linkageStage=!ahuRequest?0:!ventilationPermission?1:!ahuOn?2:!waterPermission?3:4;
  const linkageText=["无运行需求，送排风机与水阀关闭。","采集需求，打开新风、排风、再循环及机组两端风阀，核对各自到位。","五只风阀许可成立，启动送风机与排风机，等待各自运行证明。","送排风运行证明成立，等待水阀许可。","送排风正常，水阀调节供冷；新排风量跟随需求，送风温度参与反馈。"][linkageStage];
  const power=state.mode!==4 || (state.hour>=8 && state.hour<23);
  const roomTemperatures=[state.roomTemp2??27,state.roomTemp3??26];
  const roomSetpoints=[state.setpoint2??24,state.setpoint3??24];
  const roomDemand=roomTemperatures.map((temperature,index)=>temperature>roomSetpoints[index]+.5);
  const rooms=[0,1].map(index=>power && state.fanEnabled && (state.occupied??[true,true])[index] && roomDemand[index] && ([5,6,7].includes(state.mode)?state.cards[index]:true) && !panTrips[index]);
  const roomValves=rooms.map(Number);
  const roomFilters=[state.filter??20,state.filter3??20];
  const airRatio=rooms.map((running,index)=>running?1-roomFilters[index]*.005:0);
  const pressure=rooms.map((running,index)=>running?(45+roomFilters[index]*2.4)*airRatio[index]**2:0);
  const outlet=rooms.map((running,index)=>running?(supplyValid?14:21)+roomFilters[index]*.035:roomTemperatures[index]);
  const dirtyRooms=rooms.map((running,index)=>Boolean(state.mode===8 && running && sensorValid && airRatio[index]<.7 && pressure[index]>2*45*airRatio[index]**2));
  const dirty=dirtyRooms.some(Boolean);
  const flow=roomValves.map(opening=>.12*opening);
  const supplyWater=flow.map(value=>value>.001?(supplyValid?7:17):null);
  const deltaTemp=flow.map((value,index)=>value>.001?(supplyValid?4.4:2)*clamp((roomTemperatures[index]-roomSetpoints[index])/3,.25,1):0);
  const returnWater=supplyWater.map((temperature,index)=>temperature===null?null:temperature+deltaTemp[index]);
  const thermalKw=flow.map((value,index)=>4.186*value*deltaTemp[index]);
  const energy=thermalKw.map(value=>value*state.hours);
  const timeFees=rooms.map(running=>(running?state.hours:0)*BILLING.timeRate);
  const heatMeterAvailable=Boolean(state.heatMeterAvailable);
  const energyFees=energy.map(value=>sensorValid&&heatMeterAvailable?value*BILLING.thermalRate:null);
  const electricKw=rooms.filter(Boolean).length*BILLING.roomInputKw;
  const electricKwh=electricKw*state.hours;
  const tripIndex=panTrips.findIndex(Boolean);
  const faultText={"inlet-damper":"组空进风阀不到位：禁止风机启动，水阀关闭","outlet-damper":"组空出风阀不到位：禁止风机启动，水阀关闭","vfd-fault":"变频器故障：撤销送排风许可，水阀联锁关闭",damper:"新风阀无到位反馈：禁止送排风启动，水阀关闭", "ea-damper":"排风阀无到位反馈：禁止送排风启动，水阀关闭", "return-damper":"再循环回风阀无到位反馈：禁止启动，防止混风通路被阻断", "fan-fault":"AHU 有指令、无运行证明：送排风停止，水阀关闭", "exhaust-fault":"排风机无运行证明：撤销送风与水阀许可，检查排风通路"};
  const roomStatus=state.mode===4?(power?"营业时段内：按各房间温控需求运行":"营业时段外：风停阀关，测控与保护回路保留供电"):state.mode===5?rooms.map((running,index)=>`${301+index} 房 ${panTrips[index]?"高液位保护":!(state.occupied??[true,true])[index]?"无人":!state.cards[index]?"无门卡":!roomDemand[index]?"温度已达设定":running?"风机开、水阀开":"停止"}`).join("；"):null;
  const diagnostic=state.mode===8 ? dirty?`${dirtyRooms.map((value,index)=>value?`${301+index} 房`:null).filter(Boolean).join("、")}：风量下降且滤网压差偏离同风量基线，提示检查滤网` : !rooms.some(Boolean)?"风机停止：不进行滤网脏堵判断" : !supplyValid?"出风偏热：疑似供水或换热异常，不能仅凭温度判为脏堵":"两房分别采集风速与滤网压差；出风温度仅作模型估算" : null;
  const status=tripIndex>=0?`FCU-${301+tripIndex} ${panHighByRoom[tripIndex]?"接水盘高液位：关水阀、停风盘":"液位已恢复：保护仍保持，检查排水后人工复位"}；另一房间独立控制`:faultText[state.event]??(state.event==="bluetooth"?"蓝牙温度失联：停止温度优化，水阀转保守开度；有线静压闭环与硬接点保护保留":!sensorValid?"测量信号失效：退出优化与计量，预设本地工况继续；硬接点保护保留":!airflowValid?"风量测量无效：退出新风优化，暂按送风 30% 保守运行并报警":diagnostic??roomStatus??(!cloud?"云端离线：本地静压、送风温度控制与联锁继续运行":state.mode===7?"未安装流量计：缺少计量输入，暂停冷量计费":state.mode===6?"按各自运行证明演算时长；当前为假设持续时长":linkageText));
  const alarm=tripIndex>=0 || Boolean(faultText[state.event]) || !sensorValid || !bluetoothOnline || !airflowValid || !supplyValid || dirty;
  const stats=state.mode<=3?[["变频频率 / 功率估算",`${fanHz.toFixed(1)} Hz / ${fanPowerKw.toFixed(2)} kW`],["机组进 / 出口静压",sensorValid?`${inletPressure.toFixed(0)} / ${outletPressure.toFixed(0)} Pa`:"信号无效"],["送风静压 / 目标",sensorValid?`${staticPressure.toFixed(0)} / ${state.mode===3?staticSetpoint:"定速"} Pa`:"无有效读数"],["送风温度 / 水阀",`${supplyTemperature.toFixed(1)} ℃ / ${Math.round(valve*100)}%`]]:state.mode===4?[["云端时段",`${state.hour}:00`],["动力供电",power?"允许":"停止"],["测控保护供电","独立保留"],["电能表 · 假设工况",`${electricKwh.toFixed(2)} kWh 电量 / ${electricKw.toFixed(2)} kW`]]:state.mode===5?rooms.map((running,index)=>[`${301+index} 房 温控 / 状态`,`${roomTemperatures[index]}→${roomSetpoints[index]} ℃ · ${running?"运行":"停止"}`]):[6,7].includes(state.mode)?[["示例单价",state.mode===6?`${BILLING.timeRate.toFixed(2)} 元/h`:`${BILLING.thermalRate.toFixed(2)} 元/kWh 冷量`],...rooms.map((running,index)=>[`${301+index} 房 · 示意累计`,state.mode===6?`${running?state.hours:0} h → ${timeFees[index].toFixed(2)} 元`:sensorValid&&heatMeterAvailable?`${energy[index].toFixed(2)} kWh 冷量 → ${energyFees[index].toFixed(2)} 元`:"缺少计量输入 · 暂停计费"]),["计费边界","假设连续工况 × 时长；不出账单"]]:rooms.flatMap((running,index)=>[[`${301+index} 房 · 风量 / 压差`,sensorValid?`${Math.round(airRatio[index]*100)}% / ${pressure[index].toFixed(0)} Pa`:"无效"],[`${301+index} 房 · 出风温度估算`,sensorValid?`${outlet[index].toFixed(1)} ℃ · 估算`:"无效"]]);
  const temperatureMeasured=value=>bluetoothOnline?value:"蓝牙失联";
  const measured=value=>sensorValid?value:"信号失效";
  return {
    heatMeterAvailable,sensorValid,bluetoothOnline,inletDamperProof,outletDamperProof,fanHz,fanPowerKw,inletPressure,outletPressure,unitPressureDifference,roomTemperatures,airflowValid,ahuRequest,damperCommand,damperProof,exhaustDamperProof,returnDamperProof,damperPositions,fanCommand,exhaustCommand,fanProof,exhaustProof,ahuOn,fan,valve,waterPermission,outsideAir,airflows,outdoorFraction,outdoorSetpoint,exhaustSpeed,staticSetpoint,staticPressure,supplyTemperature,linkageStage,linkageText,rooms,roomDemand,roomFilters,roomValves,panHigh:panHighByRoom[0],panTrip:panTrips[0],panHighByRoom,panTrips,airRatio,dirty,dirtyRooms,alarm,status,pressure,outlet,supplyWater,returnWater,deltaTemp,thermalKw,energy,timeFees,energyFees,electricKw,electricKwh,flow,stats,
    screens:{
      ahuSupplyWater:measured(`${supplyValid?7:17} ℃`),ahuReturnWater:measured(`${(supplyValid?7:17)+(waterPermission?4.5:0)} ℃`),
      bluetooth:bluetoothOnline?"蓝牙在线":"蓝牙失联",vfd:state.event==="vfd-fault"?"故障":`${fanHz.toFixed(1)} Hz · ${fanPowerKw.toFixed(2)} kW`,
      inletPressure:measured(`${inletPressure.toFixed(0)} Pa`),outletPressure:measured(`${outletPressure.toFixed(0)} Pa`),unitPressureDifference:measured(`${unitPressureDifference.toFixed(0)} Pa`),
      inletDamper:inletDamperProof?`${Math.round(inletOpening*100)}% · 到位`:"关闭 / 未到位",outletDamper:outletDamperProof?`${Math.round(outletOpening*100)}% · 到位`:"关闭 / 未到位",
      co2:measured(`${co2} ppm`),returnTemp:temperatureMeasured(`${returnTemp.toFixed(1)} ℃`),ahu:ahuOn?`${fanHz.toFixed(1)} Hz · 变频运行`:fanCommand?"有指令 · 未运行":"停止",f18lobby:measured(`${returnTemp.toFixed(1)} ℃`),sw:power?"动力合闸":"动力分闸",e90:"独立电表 · 电量估算",fq12:cloud?"本地控制 · 在线":"本地控制 · 离线",
      supplyTemp:temperatureMeasured(`${supplyTemperature.toFixed(1)} ℃`),staticPressure:measured(`${staticPressure.toFixed(0)} Pa`),exhaustProof:exhaustProof?`运行证明 · ${Math.round(exhaustSpeed*100)}%`:"未确认运行",exhaustDamper:exhaustDamperProof?"到位已确认":"未确认到位",returnDamper:returnDamperProof?"通路已确认":"通路未确认",
      outdoor:damperProof?"风阀到位":damperCommand?"等待到位":"关闭",fanProof:ahuOn?"运行反馈已确认":fanCommand?"有指令 · 无反馈":"风机停止",ahuValve:valve>0?`允许 ${Math.round(valve*100)}%`:"联锁关闭",
      companionTemp0:temperatureMeasured(`${companionEnabled(state,0)?14:(state.companionTemperatures??[26,26])[0]} ℃`),companionTemp1:temperatureMeasured(`${companionEnabled(state,1)?14:(state.companionTemperatures??[26,26])[1]} ℃`),
      out:`${outlet[0].toFixed(1)} ℃ · 估算`,filterDp:measured(`${pressure[0].toFixed(0)} Pa`),airVelocity:measured(`${(airRatio[0]*2.4).toFixed(2)} m/s · 示意`),pan:panHighByRoom[0]?"高液位 · 跳闸":panTrips[0]?"液位正常 · 待复位":"液位正常",
      ...Object.fromEntries(Object.entries(airflows).map(([path,airflow])=>[`air-${path}`,airflow>0?`${Math.round(airflow)} m³/h`:"停止气流"])),
      ...Object.fromEntries(["outdoor","exhaust"].map(path=>[`measured-${path}`,airflowValid?`${Math.round(airflows[path])} m³/h · 示意`:"测量无效"])),
      ...Object.fromEntries(rooms.flatMap((running,index)=>[[`occupancy${index}`,(state.occupied??[true,true])[index]?"有人":"无人"],[`roomEnvironment${index}`,temperatureMeasured(`${roomTemperatures[index].toFixed(1)} ℃ · 50%RH`)],[`out${index}`,`${outlet[index].toFixed(1)} ℃ · 估算`],[`filterDp${index}`,measured(`${pressure[index].toFixed(0)} Pa`)],[`airVelocity${index}`,measured(`${(airRatio[index]*2.4).toFixed(2)} m/s`)],[`pan${index}`,panHighByRoom[index]?"高液位 · 跳闸":panTrips[index]?"正常 · 待复位":"液位正常"],[`r${index}`,running?"风机开 · 水阀开":panTrips[index]?"溢水联锁 · 风停阀关":"风机停 · 水阀关"],[`thermostat${index}`,`${roomTemperatures[index]} / 设定 ${roomSetpoints[index]} ℃`],[`hm${index}`,heatMeterAvailable?measured(`${energy[index].toFixed(2)} kWh · 示意`):"缺少流量计"],[`card${index}`,state.cards[index]?"插卡":"拔卡"],[`meter${index}`,`未装流量计 · ΔT ${deltaTemp[index].toFixed(1)} K`],[`ts${index}`,measured(supplyWater[index]===null?"停流 · 不计量":`${supplyWater[index].toFixed(1)} ℃`)],[`tr${index}`,measured(returnWater[index]===null?"停流 · 不计量":`${returnWater[index].toFixed(1)} ℃`)]]))
    }
  };
}
