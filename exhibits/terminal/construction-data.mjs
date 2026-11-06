import { leftPoint } from "./layout.mjs";
export const CONSTRUCTION_STAGES = ["隔离定位","安装固定","接线核对","联动验收"];

const product = (code,quantity,role) => ({code,quantity,role});
const marker = (name,at,size=[.55,.55,.55]) => ({name,at,size});

export function constructionNodes(kind,options) {
  return originalConstructionNodes(kind,options).map(node=>{
    if(["cabinet","air-cabinet"].includes(node.id)) {
      const horizontal=kind==="terminal"?-7.78:5.63;
      const elevation=node.floor+1.3;
      return {...node,at:[horizontal,elevation,.6],camera:[horizontal+(kind==="terminal"?4:-4),elevation+1.2,4.2],zone:[horizontal+(kind==="terminal"?.9:-.9),node.floor+.045,.6],zoneSize:[1.2,1.6],points:node.points.map(point=>({...point,at:[horizontal,elevation,.6]}))};
    }
    if(kind==="terminal"&&node.id==="room")return {...node,at:[-4.1,options.floor+1.18,.05],camera:[-.8,options.floor+3.2,4.8],zone:[-3.5,options.floor+.045,.1],points:node.points.map(point=>({...point,at:[-4.1,options.floor+1.18,.05]}))};
    return node;
  });
}

function originalConstructionNodes(kind,{floor,number,roof,floorCount}) {
  const shaft = {floor,section:floor+3.08,at:[3.45,floor+1.6,-.2],camera:[13,floor+8.8,12],zone:[2.8,floor+.045,.25],zoneSize:[2.3,1.5]};
  const dry = {...shaft,at:[5.35,floor+1.4,2.6],camera:[8.7,floor+3.7,8.7],zone:[5.35,floor+.045,3.12],zoneSize:[1.5,.7],cabinet:"floor"};
  const room = {...shaft,at:[.72,floor+1.25,1.72],camera:[4.3,floor+3.7,6.4],zone:[.3,floor+.045,1.0],zoneSize:[1.4,.9]};
  if(kind==="valves")return [
    {...shaft,id:"shaft",title:"管井 · 楼层总阀改造",short:"总阀改造",location:number+"F / 供水立管分流之前",products:[product("FQ71A",1,"本层控制箱内，连接阀门与采集回路")],valves:"电动总阀 1、手动隔断 2、Y 过滤器 1、回水平衡阀 1；开关与调节阀按方案替换。",sensors:"本层差压 1、外夹流量计 1 套、供回水温度各 1。",points:[marker("① 电动总阀",[2.98,floor+2.66,-2.8]),marker("② 受控段差压",[3.13,floor+2.26,-1.55],[.35,.4,.35]),marker("③ 回水平衡",[2.55,floor+2.8,-1.9])],wire:[2.98,floor+2.8,-2.8],guide:{view:"floor-"+number,item:0},steps:["隔离本层并泄压；在两房分流三通之前定位总阀和可拆接头。","按流向安装隔断、过滤器、总阀；执行器朝上，留出拆卸空间。","阀门命令和位置反馈分别接入管井干区；导压 H/L 不接反。","开关总阀，确认本层两台末端同时停供和恢复，其他层继续服务。"],total:"四层共 4 只总阀、4 面 FQ71A 控制箱。"},
    {...shaft,id:"measure",title:"管井 · 水侧测点施工",short:"测点施工",location:number+"F / 总阀后、两房回水汇合处",products:[product("FQ71A",1,"本层控制；传感器经匹配 I/O 接入")],valves:"导压隔离阀组；回水平衡阀保留调试测压嘴。",sensors:"差压变送器 1、超声流量计 1 套、供水温度 1、回水温度 1。",points:[marker("① 成对水温",[2.12,floor+2.52,-2.8],[.32,.4,.35]),marker("② 汇合后流量",[2.1,floor+2.6,-1.9],[.65,.42,.35]),marker("③ H / L 取压",[3.13,floor+2.26,-1.55],[.35,.4,.35])],wire:[3.13,floor+2.26,-1.55],guide:{view:"floor-"+number,item:3},steps:["核对本层回路：H 接总阀后供水，L 接两末端汇合回水。","安装温度套管、固定流量换能器和导压管；直管段按仪表要求。","探头编号与柜内端子一一对应，屏蔽与信号接线按产品要求。","排气、校零、核对正负压与流向；停流时不累计有效冷量。"],total:"四层共 16 个测量装置：差压 4、流量 4 套、水温 8 支。"},
    {...dry,id:"cabinet",title:"管井 · 飞奕控制箱施工",short:"飞奕控制箱",location:number+"F / 管井电控干区",products:[product("FQ71A",1,"楼层阀门控制器，现有产品外形示意")],valves:"本层总阀执行器 1 路；阀位反馈独立核对。",sensors:"本层差压、流量、温度信号；需匹配量程与采集接口。",points:[marker("FQ71A 控制与供电",[5.35,floor+1.35,2.6],[.78,.9,.4])],steps:["断电验电，核对安装底板、检修面和水电分区。","安装导轨、空开、24 V 电源、FQ71A、端子及 PE 排。","沿井内线槽敷设，动力与信号分开；逐根线缆标号与导通核对。","核对命令、反馈和实际水流；连续调节接口须按最终产品资料确认。"],total:"全楼 4 面楼层箱，每箱 1 台 FQ71A；柜内辅助电气按点表深化。"},
    {id:"plant",title:"B1 · 主机与泵组阀件",short:"B1 阀件",location:"B1 / 水机机房",floor:0,section:3.8,at:[-1.2,1.65,.1],camera:[11,9,15],zone:[-.5,.045,2.65],zoneSize:[3.4,1.0],cabinet:"plant",products:[product("FQ31 / FQ32", "各 1 展示件","B1 柜内通信模块，按协议选配"),product("FQ22 / FQ23","各 1 展示件","B1 柜内 I/O，按点表选配")],valves:"机组电动隔离蝶阀 1、检修球阀 1、泵出口止回阀 1、泄水阀 1。",sensors:"楼层测点向本地控制提供需求与流量证据；B1 不重复计入楼层测点。",points:[marker("① 机组隔离蝶阀",[-2.3,3.15,.6],[.55,.65,.45]),marker("② 检修 / 止回",[.0,2.85,-1.9],[1.2,.5,.45])],steps:["停止机组和循环泵，确认隔断、泄压与排水位置。","安装蝶阀、球阀和止回阀；核对箭头、法兰及独立支承。","电动隔离阀接控制与反馈；手动阀和止回阀无需虚构驱动接线。","验证机组隔离和泵许可；止回方向、最小流量与启停时序现场确认。"],total:"阀型分工：隔离、调节、平衡、人工检修和防倒流。"}
  ];
  if(kind==="terminal"){
    const air={id:"air",short:"组空与控制柜",title:"1F · 组空变频改造",location:"1F 左侧控制柜 / 组空两端",floor:0,section:6.38,at:[.65,1.3,-1.4],camera:[10,8.5,24],zone:[.2,.045,.8],zoneSize:[2.2,1.2],cabinet:"air",products:[product("FQ11 / FQ71A","各 1","主机与群控模块"),product("FQ24 / 31 / 32 / 22 / 23","各 1","柜内控制及 I/O")],valves:"5 只风阀、1 只水阀；组空变频器 1。",sensors:"供回水温度 2；主管蓝牙温度 2；静压 3；风机证明 2；风量测站 2；CO₂ 1。",points:[marker("盘管水温",[.1,1.2,-1.44]),marker("组空双压力",[3.06,1.34,-1.72])],guide:{view:"air",item:0},steps:["定位柜内干区、风管和水管接口。","固定风阀、探头及组空变频器。","命令、反馈、保护分别接端子；无线协议按设备匹配。","风阀到位后启风机，再允许水阀；验证断网本地联锁。"],total:"柜内无独立蓝牙接收器；FQ11、群控模块与机组变频分工展示。"};
    const outlets={id:"outlets",short:"2F 风口测点",title:"2F · 两送两回风口",location:"201 / 202 天花风口边框",floor:3.3,section:6.38,at:[.8,5.6,.5],camera:[8,9.5,12],zone:[.4,3.345,.6],zoneSize:[2,1.3],products:[],valves:"由 1F 组空统一送回风；本层风盘和水支路已删除。",sensors:"送风口蓝牙温度 2、回风口蓝牙温度 2。",points:[marker("送入房间",[-1.17,5.79,-.12]),marker("回至组空",[.03,5.45,1.53])],guide:{view:"room-2",item:0},steps:["核对送回风方向并编号。","将小型探头固定在风口边框。","配对温度测点，不阻挡气流。","核对两送两回共四只温度传感器。"],total:"2F 风盘 0；风口蓝牙测点 4。"};
    if(number===2)return [outlets,air];
    const base={floor:6.6,section:9.68,camera:[-13,14,14],at:[-5.8,8.6,-1.5],zone:[-5.7,6.645,.2],zoneSize:[1.7,1.2]};
    return [
      {...base,id:"shaft",short:"水阀与测点",title:"3F · 两房独立水路",location:"左侧设备间",products:[product("F18G",2,"301 / 302 各自温控")],valves:"电动水阀 2、手动隔断 4、Y 过滤器 2。",sensors:"供回水温度 4；流量计 0。",points:[marker("301 房阀组",[-5.55,9.2,-1.9]),marker("302 房阀组",[-5.55,9,-.95])],guide:{view:"room-3",item:4},steps:["隔离水路并确认检修位置。","安装两套独立阀组与水温套管。","阀位、温度与各房保护信号按编号接入。","操作 301 / 302，核对各自风盘与水阀；冷量计费暂停。"],total:"2F 无风盘，3F 共两套。"},
      {...base,id:"room",short:"室内传感器",title:"3F · 旋转温湿度与人在检测",location:"301 / 302 侧墙和天花板",at:[-4.1,7.78,.05],products:[product("F18G",2,"房间温控面板")],valves:"房间水阀位于设备间。",sensors:"旋转温湿度 2、天花人在检测 2；风盘旁蓝牙温度 0。",points:[marker("旋转温湿度",[-4.1,7.78,.05]),marker("天花人在检测",[-3.2,9.555,.25])],guide:{view:"room-3",item:0},steps:["在侧墙和天花确认代表性测点。","插入传感器并调整探头朝向，固定天花传感器。","核对电源、编号和信号接入。","切换有人 / 无人，核对独立房间的风机和水阀。"],total:"3F 两房共四只环境 / 占用传感器。"},
      {...base,id:"cabinet",short:"配电与电表",title:"3F · 配电控制箱",location:"左侧设备间干区",cabinet:"floor",products:[product("4G开关",1,"时段供电")],valves:"两房水阀独立控制。",sensors:"普通电表 1；不配置独立蓝牙接收器。",points:[marker("配电与电表",[-7.78,7.95,.6])],steps:["断电验电并定位。","固定空开、电源、普通电表与端子。","动力和信号分路，核对 PE。","检查时段控制与两房独立保护。"],total:"2F、3F 各一面配电箱。"},
      air
    ];
  }
}
