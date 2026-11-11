const clamp=value=>Math.min(1,Math.max(0,value));
const mix=(start,end,amount)=>start.map((value,index)=>value+(end[index]-value)*amount);
function track(keys,time){if(time<=keys[0][0])return [...keys[0][1]];const index=keys.findIndex(key=>key[0]>time);if(index<0)return [...keys.at(-1)[1]];const start=keys[index-1],end=keys[index];const blend=clamp((time-start[0])/(end[0]-start[0]));return mix(start[1],end[1],blend*blend*(3-2*blend));}
export function createSocketMotion(){
 const profile={name:"插座供电室内传感器",action:"握住外壳，对准插座，插到底后亮灯并上传读数",seat:[0,1.1,.18],approach:[0,0,.7],source:[-1.15,.58,.75],screws:[],connections:[],axis:[0,0,1],notes:["握住绝缘外壳，插座及供电线路已安装。","确认方向，对齐插座孔位。","沿插座轴线推入，手部和设备同步。","完全插入后通电，状态灯亮起。","设备上线，室温读数出现在平台。","安装完成；温湿度测点避开送风口、日晒和热源。"]};
 const duration=16,seat=profile.seat,source=profile.source;
 const partKeys=[[0,source],[2,source],[4,[-.6,1.5,.9]],[5.5,[0,1.1,.88]],[6,[0,1.1,.88]],[8,seat],[16,seat]];
 const handKeys=[[0,[1.7,1.2,1]],[1.3,source],[2,source],[4,[-.6,1.5,.9]],[5.5,[0,1.1,.88]],[6,[0,1.1,.88]],[8,seat],[8.6,seat],[10,[1.45,1.15,.8]],[16,[1.6,.65,1]]];
 const steps=[{name:"拿取",time:2.7,start:0},{name:"对准",time:5.7,start:4.7},{name:"插入",time:7.3,start:6},{name:"通电",time:9.3,start:8.8},{name:"接入平台",time:12,start:10.5},{name:"完成",time:16,start:14.5}];
 return {profile,duration,steps,sample(value){const time=Math.min(duration,Math.max(0,Number.isFinite(value)?value:0));const part=track(partKeys,time);const held=time>=2&&time<=8.6?"device":null;return {time,duration,step:steps.findLastIndex(step=>time>=step.start),part,hand:held?[...part]:track(handKeys,time),held,grip:time<1.3?0:time<2?clamp((time-1.3)/.7):time<8.6?1:clamp(1-(time-8.6)/.5),tool:[1.7,0,1.2],toolTilt:0,turn:0,fixing:[],connectors:[],seated:time>=8,secured:time>=8,powered:time>=8.8,online:time>=10.5,complete:time>=14.5,status:time<8?"未插入 · 无供电":time<8.8?"已插到底":time<10.5?"已通电 · 启动中":time<14.5?"设备在线 · 室温 26.0 ℃":"安装完成 · 读数已上传"};}};
}
