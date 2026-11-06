import { installGuide } from "./installation-ui.js";
import { FLOOR_BRANCH } from "./model.mjs";
import {PLANT_INVENTORY} from './hydronic-layout.mjs';
import {PLANT_LAYOUT} from './plant-layout.mjs';

export function installValveGuide(exhibit,{architecture,floors,insulation,serviceZones,maintenanceRooms}) {
  const guide={
    title:"楼层总阀 · 安装示意",
    views:floors.map((floor,index)=>({
      floor,id:`floor-${index+1}`,name:`${index+1}F 阀组`,camera:[12.6,floor+10,15.6],target:[.8,floor+1.65,-1.25],section:floor+3.08,
      subtitle:`${index+1}F · 总阀控制本层两台风盘。供回水温度、阀载受控段压差独立对应本层；流量为模型估算。`,
      activate(){architecture.setInteriorCutaway(true);maintenanceRooms.forEach(room=>room.setCutaway(false));architecture.backWall.visible=false;architecture.leftWall.visible=false;insulation.forEach((jacket,itemIndex)=>{jacket.visible=itemIndex!==index;});serviceZones.forEach((shape,itemIndex)=>{shape.visible=itemIndex===index;});},
      items:[
        {assembly:"actuator",assemblyTitle:"维护间 · 总阀执行器安装",short:"进水总阀",title:"分流前的电动总阀",code:`V-${index+1}`,xy:[280,42],at:[FLOOR_BRANCH.valveX,floor+2.62,-2.8],tagAt:[3.45,floor+3.02,-2.7],screens:[`v${index}`],detail:"阀组位于独立管道维护间，检修门朝公共侧，与使用区隔开。供水立管 → 手动隔断 → Y 过滤器 → 电动总阀 → 两台风盘。总阀设在全部取水三通之前，关闭本层两台末端同时停供。执行器上置，反馈指示和手动操作可达；可拆保温不包住执行器。"},
        {short:"两台末端",title:"同层两台风机盘管",code:`FCU-${index+1}01 / 02`,xy:[90,42],at:[-1.2,floor+2.67,-2.45],tagAt:[-2.2,floor+2.9,-1.7],screens:[`terminal${index}0`,`terminal${index}1`],detail:"每层两台，共八台。总阀阀位变化驱动本层总流量，示意按两台等阻力分配。关闭后本层末端同时断水，其他层仍通水；各风盘流量显示为分配演算，不是两台独立流量计。"},
        {short:"房间温控",title:"两房侧墙 F18G",code:`F18G-${index+1}01 / 02`,xy:[90,146],at:[-3.48,floor+1.35,.4],tagAt:[-3.48,floor+1.7,.4],screens:[],detail:"两间房各有 F18G 面板一只，四层共八只，布置在侧墙使用区域。使用 main 最新公共 F18G 产品模型。外夹流量计已删除，界面流量只代表水力模型估算。"},
        {assembly:"immersion",assemblyTitle:"维护间 · 水温探头插入套管",short:"成对水温",title:"本层供回水温度对",code:`TT-S${index+1} / R${index+1}`,xy:[280,146],at:[FLOOR_BRANCH.supplyTemperatureX,floor+2.456,-2.8],tagAt:[2.05,floor+2.1,-2.6],offset:[1.4,1.4,2.2],screens:[`ts${index}`,`tr${index}`,`dt${index}`],detail:"每层供水温度 1 支、回水温度 1 支，共 8 支。供水测点位于维护间内、总阀下游且两风盘分流之前，回水测点位于汇合管；本模型供水横干管按均匀水温处理。探头套管、插深、保温防结露及配对校准按设计复核。停流时不输出有效冷量。"},
        {short:"受控段差压",title:"电动阀集成压差模块",code:`ΔP-${index+1}`,xy:[280,234],at:[3.21,floor+2.71,-2.63],tagAt:[3.65,floor+1.95,-1.2],screens:[`dp${index}`],detail:"水侧阀载差压模块每层 1 台。H 接总阀下游、两末端分流前，L 接回水汇合后，测受控末端段而非总阀压降。红/蓝短导压管对应 H/L；阀载模块替代外置差压箱，排气后核对正负压与零点。"},
        {short:"楼层控制",title:"FQ71A 与采集连接",code:`FQ71A-${index+1}`,xy:[90,234],at:[5.35,floor+1.3,2.6],tagAt:[5.35,floor+1.8,2.9],screens:[`v${index}`],detail:"每层管井控制箱 1 面，内置 FQ71A 1 台及保护、电源、端子，共 4 面。控制命令、执行器反馈与测量证据分别核对；传感器经采集 I/O 接入本地控制。线缆沿可检修路径到柜，动力与信号分开。连续调节、I/O 容量和通信协议均需产品资料确认。"}
      ],
      links:[{path:"M226 42H144",color:"#458cc4"},{path:"M90 66V122",color:"#b5825a"},{path:"M144 146H226",color:"#b5825a"},{path:"M280 170V210",signal:true},{path:"M226 234H144",signal:true},{path:"M36 234H16V95H280V66",signal:true},{path:"M144 42H186V234H226",signal:true}],
      checks:["顺流向检查隔断、Y 滤器、总阀与三通先后关系。","H/L 不跨错总阀；导压管固定、排气，检修空间可达。","开关阀试验核对阀位与两台末端同步停供；当前流量为估算，现场另设验证。"],
      inventory:`每层：电动总阀 1、FCU 2、FQ71A 控制箱 1、手动隔断 2、回水电动调节阀 1、Y 滤器 1；测量功能 3（阀载压差 1、水温 2 支）；F18G 面板 2。四层共压差模块 4、流量计 0 套、F18G 8 只、水温探头 8、供回水执行器反馈 8。${PLANT_INVENTORY} 屋面塔 1。B1 柜含 FQ11、FQ71A、FQ31/32/22/23 各 1 展示件，容量待核。`
    })),
    onClose(){document.body.dataset.buildingView='overview';architecture.setInteriorCutaway(false);maintenanceRooms.forEach(room=>room.setCutaway(false));architecture.backWall.visible=true;architecture.leftWall.visible=true;insulation.forEach(jacket=>{jacket.visible=true;});serviceZones.forEach(shape=>{shape.visible=false;});exhibit.setSection(Infinity);exhibit.setView([34,24,42],[-.4,8.6,-.6]);}
  };
  guide.views.forEach(view=>{
    view.items[5].at=[5.03,view.floor+1.3,-.2];
    view.items[5].tagAt=[4.75,view.floor+1.8,-.2];
  });
  guide.views.push({floor:0,id:"plant-water",name:"B1 主机与泵组",section:3.8,camera:[8.8,7.4,16],target:[-.9,1.5,.7],subtitle:"A/B 两组主机与泵一用一备 → 供回水总立管 → 各层支路",activate(){architecture.setInteriorCutaway(false);},items:[
    {assembly:"actuator",short:"机组隔离",title:"机组供回水隔离阀",code:"XV-S / XV-R",xy:[190,42],at:PLANT_LAYOUT.supplyIsolation,tagAt:[2.8,3.65,2.85],screens:["headerFlow"],detail:"B1 两台主机、四台水泵组成 A/B 两组，一用一备。总管隔离阀 2、每组设备电动隔离阀 8，共 18；备用组支路关闭。各层仍共用一对供回水总立管，楼层阀独立控制。"},
    {short:"泵与主机",title:"过滤、检修隔离与防倒流",code:"Y / IV / NRV",xy:[190,146],at:[1.1,1.65,.052],tagAt:[1.1,2.3,.15],screens:["headerFlow"],detail:"冷冻泵、冷却泵各两台，每台均设泵前电动隔离和 Y 过滤器、泵后止回及电动隔离；两台主机蒸发器、冷凝器两侧均电动隔离。止回阀依靠水流防倒流，泄水仍人工操作；检修先停机、隔离并泄压。"},
    {short:"立管泄水",title:"总立管低点泄水",code:"DV-S / DV-R",xy:[190,234],at:[4.3,.25,-1.7],tagAt:[4.3,.65,-1.5],screens:[],detail:"供回水总立管底部各有一只泄水阀，排至可接收排水的位置；排气设施位于高点。管井楼板保留，只为两根冷冻水和两根冷却水立管分别留孔。"}
  ],links:[{path:"M190 66V122",color:"#458cc4"},{path:"M190 170V210",color:"#b5825a"}],checks:["供回水总立管各一根，各层支管编号清晰。","关闭某层总阀只停止本层两台末端；全部撤销需求后停泵。","最小流量、启停延时和定压补水需按主机条件设计。"],inventory:PLANT_INVENTORY+' B1 柜含 FQ11、FQ71A、FQ31/32/22/23 各 1 展示件。'});
  installGuide(exhibit,guide);
}
