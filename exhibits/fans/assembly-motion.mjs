import { createSocketMotion } from "./socket-motion.mjs";
export const clampTime=(value,min,max)=>Math.min(max,Math.max(min,Number.isFinite(value)?value:min));
const blend=(start,end,amount)=>start.map((value,index)=>value+(end[index]-value)*amount);
const plus=(position,offset)=>position.map((value,index)=>value+offset[index]);
const smooth=amount=>amount*amount*(3-2*amount);

export const ASSEMBLY_PROFILES={
  actuator:{name:"电动阀执行器",action:"对准阀杆，落到支架，再锁紧和接线",seat:[0,1.09,0],approach:[0,.68,0],screws:[[-.27,-.12,0],[.27,-.12,0]],axis:[0,1,0],source:[-1.2,.65,.65],connections:[{at:[0,0,.22],color:"#56686a",label:"控制 / 反馈插头"}],notes:["阀体和支架已固定；只拿取轻型执行器。","安装前保持阀杆与执行器指示位置一致。","联轴套沿阀杆下降，支架落位后松手。","依次紧固两侧安装螺钉。","插入预制控制插头，旋紧锁紧环。","检查阀位反馈后，再进入运行调试。"]},
  duct:{name:"风管插入式探头",action:"对孔插入探杆，固定法兰，再接信号线",seat:[0,1.185,0],approach:[0,.78,0],screws:[[-.24,-.17,0],[.24,-.17,0]],axis:[0,1,0],source:[-1.2,.88,.65],connections:[{at:[0,0,.20],color:"#56686a",label:"低压信号插头"}],notes:["开孔与密封垫已准备，探杆尖端留在支座内。","握接线头抬起，探杆保持朝向安装孔。","沿孔轴插入，密封垫与管壁贴合。","交替紧固法兰两侧螺钉。","接低压信号插头，线缆保留检修余量。","检查密封、插深与测点编号。"]},
  immersion:{name:"水温探头与保护套管",action:"探头插入已固定的干式套管，再紧固接线",seat:[0,1.26,0],approach:[0,.8,0],screws:[[0,-.19,.11]],axis:[0,0,1],source:[-1.2,.9,.65],connections:[{at:[0,0,.20],color:"#56686a",label:"配对温度信号"}],notes:["管道已隔离；保护套管预先密封固定。","握住接线头，避免探杆弯曲。","探杆沿套管轴线插到底部工作位置。","锁紧套管上的探头固定螺钉。","接入本层配对温度回路。","检查编号、接线与保温收口；供回水不串接。"]},
  pressure:{name:"空气差压变送器",action:"装到支板，紧固，再分别连接 H / L 软管",seat:[0,1.12,0],approach:[0,0,.65],screws:[[-.27,0,.09],[.27,0,.09]],axis:[0,0,1],source:[-1.2,.65,.65],connections:[{at:[-.12,-.24,.12],color:"#c36a53",label:"H · 上游取压"},{at:[.12,-.24,.12],color:"#508eab",label:"L · 下游取压"}],notes:["支板已固定，H / L 取压端分别编号。","握住外壳，正面读数朝向检修通道。","对齐支板安装孔，贴合定位台阶。","固定两侧耳板，壳体不承受软管拉力。","先接 H，再接 L；红蓝两根软管独立。","核对上游 / 下游，停机调零后再试运行。"]},
  float:{name:"接水盘高液位开关",action:"夹具落在盘边，紧固夹紧螺钉，再接线",seat:[0,.985,0],approach:[0,.65,0],screws:[[.21,-.03,.12]],axis:[0,0,1],source:[-1.2,.7,.65],connections:[{at:[0,.06,.20],color:"#56686a",label:"高液位联锁信号"}],notes:["接水盘清洁、排水畅通，预留浮子活动空间。","握夹具上部，避免抓住浮子。","夹具沿盘边下降，浮子位于盘内。","紧固侧向夹紧螺钉，固定支架。","连接本台风盘高液位联锁信号。","现场抬升浮子，验证关阀停机与人工复位。"]},
  wall:{name:"墙装温控 / 测量面板",action:"面板落到底座，锁紧，再接预制信号插头",seat:[0,1.12,0],approach:[0,0,.65],screws:[[-.27,0,.10],[.27,0,.10]],axis:[0,0,1],source:[-1.2,.65,.65],connections:[{at:[0,-.21,.11],color:"#56686a",label:"低压控制信号"}],notes:["底座及预埋线盒已固定，安装位置避开直吹。","握面板两侧，显示面朝向房间。","对齐底座卡槽，压入定位。","紧固安装耳板，不能压伤电缆。","示意使用可插拔低压端子；端子形式按选型。","核对设备编号，现场校验温度及控制请求。"]}
};

ASSEMBLY_PROFILES["wireless-duct"]={...ASSEMBLY_PROFILES.duct,name:"蓝牙风管温度探头",action:"插入探杆并固定法兰，然后完成蓝牙配对",connections:[],notes:["风管开孔与密封垫已准备；传感器采用自带电源。","握住传感器外壳，保持探杆朝向安装孔。","沿孔轴插入，密封垫与管壁贴合。","交替紧固法兰两侧螺钉。","通过配套网关执行蓝牙配对，不接模拟温度信号线。","确认编号、读数和信号强度后投入本地控制。"]};
ASSEMBLY_PROFILES["static-pressure"]={...ASSEMBLY_PROFILES.pressure,name:"机组静压变送器",action:"固定外壳，连接管内静压取样与公共参考端",connections:[{at:[-.12,-.24,.12],color:"#c36a53",label:"管内静压取样"},{at:[.12,-.24,.12],color:"#508eab",label:"同一参考压力"}],notes:["进出风各一台，采用相同参考压力和匹配量程。","显示面朝检修通道，取压口与管壁齐平。","对齐固定支板，保持外壳可拆卸。","固定耳板，软管不承受外壳重量。","红管接管内静压，蓝管接参考端；取压避开风阀与弯头扰动。","核对进出口编号；两读数相减显示压差，风量另用测站。"]};

export function sampleTrack(keys,time) {
  if(time<=keys[0][0])return [...keys[0][1]];
  const right=keys.findIndex(entry=>entry[0]>time);
  if(right<0)return [...keys.at(-1)[1]];
  const [startTime,start]=keys[right-1];
  const [endTime,end]=keys[right];
  return blend(start,end,smooth((time-startTime)/(endTime-startTime)));
}

export function createAssemblyMotion(kind) {
  if(kind==="socket")return createSocketMotion();
  const profile=ASSEMBLY_PROFILES[kind];
  if(!profile)throw new Error("Unknown installation: "+kind);
  const seat=profile.seat;
  const source=profile.source;
  const hover=plus(seat,profile.approach);
  const rest=[2.1,1.0,1.1];
  const toolRest=[1.2,.16,.75];
  const toolGrip=position=>plus(position,profile.axis.map(value=>value*.44));
  const toolRestGrip=plus(toolRest,[0,.44,0]);
  const deviceKeys=[[0,source],[2,source],[3.9,plus(source,[0,.72,0])],[5.5,hover],[6,hover],[8,seat]];
  const handKeys=[[0,rest],[1.35,source],[2,source],[3.9,plus(source,[0,.72,0])],[5.5,hover],[6,hover],[8,seat],[8.5,seat],[9.3,plus(seat,[.7,.25,.5])],[10.2,toolRestGrip],[10.6,toolRestGrip]];
  const toolKeys=[[0,toolRest],[10.6,toolRest]];
  const toolAngles=[[0,[0]],[10.6,[0]]];
  const fixingWindows=[];
  profile.screws.forEach((offset,index)=>{
    const start=11.6+index*2.1;
    const contact=plus(seat,offset);
    const target=plus(contact,profile.axis.map(value=>value*.08));
    const tightened=plus(contact,profile.axis.map(value=>value*.04));
    const raised=plus(target,profile.axis.map(value=>value*.28));
    toolKeys.push([start-.4,raised],[start,target],[start+1.1,tightened],[start+1.5,raised]);
    handKeys.push([start-.4,toolGrip(raised)],[start,toolGrip(target)],[start+1.1,toolGrip(tightened)],[start+1.5,toolGrip(raised)]);
    toolAngles.push([start-.4,[1]],[start+1.5,[1]]);
    fixingWindows.push([start,start+1.1]);
  });
  toolKeys.push([16.8,toolRest],[17.5,toolRest]);
  toolAngles.push([16.8,[0]],[17.5,[0]]);
  handKeys.push([16.8,toolRestGrip],[17.3,toolRestGrip],[17.7,rest]);
  const connectorTracks=profile.connections.map((connection,index)=>{
    const start=18+index*5;
    const parked=[.85+index*.24,.25,.95];
    const target=plus(seat,connection.at);
    const above=plus(parked,[0,.55,0]);
    const aligned=plus(target,[0,0,.38]);
    handKeys.push([start,rest],[start+.65,parked],[start+1,parked],[start+1.7,above],[start+2.7,aligned],[start+3.6,target],[start+4.15,target],[start+4.8,rest]);
    return {start,parked,target,keys:[[0,parked],[start+1,parked],[start+1.7,above],[start+2.7,aligned],[start+3.6,target]]};
  });
  const duration=18+profile.connections.length*5+2;
  handKeys.push([duration,rest]);
  const steps=[
    {name:"拿取",time:2.8,start:0},
    {name:"对准",time:5.7,start:4.6},
    {name:"装入",time:7.4,start:6},
    {name:"紧固",time:12.2,start:9.3},
    {name:kind==="wireless-duct"?"蓝牙配对":"接线 / 接管",time:kind==="wireless-duct"?18.6:21.3,start:18},
    {name:"完成",time:duration,start:duration-1}
  ];
  function sample(value) {
    const time=clampTime(value,0,duration);
    let held=null;
    let grip=0;
    if(time>=1.35&&time<=8.8){grip=time<2?(time-1.35)/.65:time<8.5?1:1-(time-8.5)/.3;if(time>=2&&time<=8.5)held="device";}
    if(time>=10.2&&time<=17.5){grip=time<10.6?(time-10.2)/.4:time<17.3?1:1-(time-17.3)/.2;if(time>=10.6&&time<=17.3)held="tool";}
    const connectors=connectorTracks.map((track,index)=>{
      const elapsed=time-track.start;
      if(elapsed>=.65&&elapsed<=4.4){grip=elapsed<1?(elapsed-.65)/.35:elapsed<4.15?1:1-(elapsed-4.15)/.25;if(elapsed>=1&&elapsed<=4.15)held="connector-"+index;}
      return {position:sampleTrack(track.keys,time),connected:elapsed>=3.6,locked:elapsed>=4.15};
    });
    const part=sampleTrack(deviceKeys,time);
    const tool=sampleTrack(toolKeys,time);
    let hand=sampleTrack(handKeys,time);
    if(held==="device")hand=[...part];
    if(held==="tool"){
      const tilt=sampleTrack(toolAngles,time)[0];
      hand=plus(tool,blend([0,.44,0],profile.axis.map(value=>value*.44),tilt));
    }
    if(held?.startsWith("connector-"))hand=[...connectors[Number(held.split("-")[1])].position];
    const fixing=fixingWindows.map(([start,end])=>clampTime((time-start)/(end-start),0,1));
    const turning=fixingWindows.find(([start,end])=>time>=start&&time<=end);
    const turn=turning?Math.sin((time-turning[0])*Math.PI*6)*.42:0;
    const step=steps.findLastIndex(entry=>time>=entry.start);
    return {status:kind==="wireless-duct"?(time<8?"拿取与装入":time<17.5?"法兰紧固":time<19?"蓝牙配对中":"蓝牙已配对 · 待读数校验"):undefined,time,duration,step,hand,grip:clampTime(grip,0,1),held,part,tool,toolTilt:sampleTrack(toolAngles,time)[0],turn,fixing,connectors,seated:time>=8,secured:fixing.every(amount=>amount===1),complete:time>=duration-1};
  }
  return {profile,duration,steps,sample};
}

export function advanceAssembly(playback,delta,duration,hidden=false) {
  if(!playback.playing||hidden)return {...playback};
  const time=clampTime(playback.time+clampTime(delta,0,.25)*playback.speed,0,duration);
  return {...playback,time,playing:time<duration};
}
