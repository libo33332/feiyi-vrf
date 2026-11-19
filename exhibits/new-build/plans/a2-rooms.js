// 方案库 · 序号 2「主机 + 室内温度计」和序号 4（= 1 + 2 + 3）共用的客房件（2026-11-09 01-1 窗口做）。
// 原文：4G温湿度「每个典型房间装一个」。A 楼的典型房间是 3F、4F 两间客房（lib-a.js 的 ROOMS：后墙 1.5 m 一台 4G 温湿度，下面家用 220V 插座插电源适配器，适配器转 24V）。
// 11-10 用户定的口径：插的是家用 220V 插座，插头是电源适配器（转 24V）。文字统一写「插 220V 插座（适配器转 24V）」，不再写「插 24V 电源」。
//   roomExtras(ctx, 方案号列表, { same })：客房里原有的 220V 插座、适配器的线接到温湿度出线口的那一小段、② 「这面墙」牌、③ 说明牌和配套牌。
//     lib-a.js 画的适配器线只到离地 1.38 m，温湿度机身底边的出线口在 1.58 m，中间原来是断的（11-09 用户指出），这里补一段弯线接上，跟 r1p / r2p 一起出现。
//     步骤键：rsock「这面墙」牌、rrec 说明牌、rrule「× 1」配套牌（两间各一块）。插座本身不用键：一直在。
//   mountRooms(ctx, { modes, count })：⑤ 配套数量的「一排典型房间」。填几间就亮几间：第 1、2 间就是 3F、4F 原来那两间，再往西每层加一间（最多画 6 间，再多的只进清单）。
//     用法照 lib-row.js：const rooms = mountRooms(ctx, { modes: [5], count: () => LIB.qty?.rooms ?? 2 })；每帧 rooms.tick(dt, mode)；这一块写 roomRow: true；镜头框 rooms.box()。
// 室内温度计二选一（2026-11-16 用户：「可以根据需求选择连线的或者是自带 4G模块电池版的，默认用4G版」；plan-library.js 的 pick，选中的放在 LIB.pick）：
//   'battery' 4G低功耗温湿度（默认）：电池款，壁挂免布线；'wired' 4G温湿度（插电）：lib-a.js 的 ROOMS + 下面的插座、适配器、线。
//   别的条（第 5 条等）不写 pick，LIB.pick 是 null，照旧只有插电那种、在床头插座上方。
// 两种并排、墙上一张对比卡（2026-11-17 10:5x 用户草图：「我希望都展示出来，列举好各自的适合场景，然后进行选择保留下来所需的」）：
//   第 2、4 条（能选温度计，sameSpot）客房床头右边那面墙，照草图排一排：电池款 | 原有 220V 插座 | 插电款（适配器插中间这个插座，线顺墙接过去），上面那块空白墙挂一张对比卡（mountCard）。
//   点卡片那一列、点墙上那台温度计或它的名牌，都和底部「室内温度计」按钮一样切换（11-17 12:1x 用户）。
//   ② 推荐产品、④ 现场预设、④ 安装「先选温度计」那一步（compare）：两台都在、对比卡在，选中的那台和那一列高亮，没选的变淡；
//   「先选」那一步卡片更醒目、底下多一个「确认，继续安装」按钮（roomSteps、cardHtml 的 ask）；确认后装 3F 那台起只留选中的那台；① 原本状态只有插座。
//   切换就是 3D 底部「室内温度计」那组（plan-library.js 的 setPick），镜头已经对着这面墙时不飞。
//   SENSOR：两种的产品名、讲解用词、配套牌（第 2、4 条的步骤、讲解从这里取，两条说法一样）。sensorPick(use) 生成方案里的 pick。
import { THREE } from '../kit/exhibit-kit.js';
import { block, pipe, mat } from '../kit/equipment.js';
import { hotelRoom } from './room-kit.js';
import { waves, link, BLUE } from '../signals.js';

export const ROOM_MAX = 6;
export const isBattery = (LIB) => LIB.pick === 'battery';
export const sameSpot = (LIB) => LIB.pick != null; // 能选温度计的条（第 2、4 条）：两种并排、对比卡（见文件开头）
const WIRED_X = -7.8; // 客房原有 220V 插座的 x（床头右边）；第 5 条的插电款也在这里、插座正上方（lib-a.js 的 ROOMS）
// 温度计挂在哪：照室内温湿度传感器的一般装法，离地约 1.5 m（人站 / 坐时头部附近的高度），装在能代表房间温度的墙面上，避开空调出风口直吹、窗边阳光、电视 / 台灯这类热源。
//   床头右边这面墙（x −8.7～−7.3）：离风盘出风口（x −5.55 吊顶）2 m 多，右边床头柜台灯在 x −9.15、灯罩顶 1.0 m。
// 第 2、4 条三样排一排（2026-11-17 12:1x 用户：「这三块排在一起，注意一下比例」，照草图「4G 温度 | 插座 | 接电温度计」）：
//   电池款 | 原有 220V 插座 | 插电款，中心都在离地 1.5 m（ROW_Y），中心间距 D_ROW（三样挨着，缝六七厘米，下面三块名牌不挤在一起）；插电款的适配器插在旁边这个插座上，线从适配器底下弯过去进温湿度底下的出线口，只露一小段
//   （12:4x 用户：「外接的电源线短一些，不要拉出去这么多很丑」——原来间距 0.38 m、线往下绕 15 cm）。
//   比例：三样按同一个倍数 S_ROW 放大（照实物：插座面板 86 mm、外框 104 mm；两款温度计量了模型，电池款约 107 × 110 mm、插电款约 84 × 114 mm，和插座差不多大、稍大一点），
//   原来温度计 2.2 倍、插座 1 倍，温度计看着有插座三倍大。lib-a.js 的插电款（2.2 倍）在第 2、4 条缩成 S_ROW（SC）。
const S_ROW = 1.8, S_SOCK = 1.6, D_ROW = 0.24, ROW_Y = 1.5, SC = S_ROW / 2.2; // 插座比温度计少放大一点（1.6）：外框是深色的，同倍数时看着比温度计还大
export const TH_B = WIRED_X - D_ROW, TH_W = WIRED_X + D_ROW; // 电池款 / 插电款的 x
export const TH_Y = ROW_Y - 0.1; // 两台温度计模型原点（机身底边，量过：原点在包围盒最下面）离地：S_ROW 倍时高约 0.2 m，中心正好 1.5 m
const OLD_Y = 1.5; // 第 5 条 lib-a.js 插电款的原点离地（照旧）
// 对比卡（3F 那间，只在 compare 时出）：两列正对着下面两台，墙上那块空白的 x 范围、上下沿（离地）
const CARD = { x0: TH_B - 0.375, x1: TH_W + 0.375, y0: 1.95, y1: 2.68 };
// ④ 安装里「先选室内温度计」那一步（步骤键 rcmp，roomSteps 的第一步）：现在正在这一步（LIB.anim 是这一步自己的键，同 a1-box.js 的 stepIs）
export const PICK_KEY = 'rcmp';
const pickStep = (LIB) => LIB.stage === 4 && !!LIB.anim?.has(PICK_KEY);
const compareStage = (LIB) => sameSpot(LIB) && (LIB.stage === 2 || LIB.stage === 3 || pickStep(LIB)); // ④ 现场预设、② 推荐产品、④ 安装「先选」那步：两台都在、对比卡在
// 某一层（fi = 2、3）现在装的那台温度计在哪（世界坐标，模型原点）：电池款 / 插电款；row：⑤ 一排房间那一间（槽位就是原来的 3F、4F，床同样在 x −11.2，排法一样）
export function sensorSpot(LIB, FLOORS, fi, row = false) {
  if (!sameSpot(LIB)) return [WIRED_X, FLOORS[fi] + OLD_Y, row ? -2.965 : -2.96]; // 第 5 条等：插电款照旧在插座正上方
  const y = FLOORS[fi] + TH_Y, z = row ? -2.976 : -2.99;
  return [isBattery(LIB) ? TH_B : TH_W, y, z];
}
// 上云飞线 / 读数牌的起点：机身顶上一点、离墙一点
export function sensorTip(LIB, FLOORS, fi, row = false) {
  const [x, y, z] = sensorSpot(LIB, FLOORS, fi, row);
  return [x, y + 0.12, z + 0.06];
}
// 两间温度计（加上牌子）的框：③ 客房 → 云、④ 上云这些取景要把它框进来
export function sensorBox(THREE, LIB, FLOORS) {
  const b = new THREE.Box3();
  for (const fi of [2, 3]) {
    const [x, y, z] = sensorSpot(LIB, FLOORS, fi);
    b.expandByPoint(new THREE.Vector3(x - 0.3, y - 0.2, z)).expandByPoint(new THREE.Vector3(x + 0.3, y + 0.4, z + 0.2));
  }
  return b;
}
export const SENSOR = {
  battery: { id: '4G低功耗温湿度', name: '4G低功耗温湿度', short: '4G低功耗（电池）', role: '装在典型房间（效果最差的房间）墙上，测实际温湿度，4G 直接上云；电池供电约能用两年，不用插座、不用布线，位置随便选' },
  wired: { id: '4G温湿度', name: '4G温湿度', short: '4G温湿度（插电）', role: '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）' },
};
export const sensorOf = (key) => SENSOR[key === 'wired' ? 'wired' : 'battery'];
// 对比卡的内容（2026-11-17）：只写有依据的——
//   电池款：用户 11-17 原话「电池款的大概能用两年，可以随便放置，不用连电」（约两年照用户说法，不写到月）、11-16「自带 4G模块电池版」；
//     产品库 data/products.json：低功耗、4G 直接上云、免布线、壁挂、「适合不方便接电的临时测点」。
//   插电款：用户 11-10「插家用 220V 插座，适配器转 24V」；产品库：4G 直接上云。「不用换电池」是插电供电本身；
//     「数据能报得更勤」按同类产品：知识库里电池款 4G 温湿度（衡益 HYH30-CA）每 2 小时定时上报，接电的（建大仁科 4G 变送器，DC10—30V）默认 10 秒 / 30 秒一次——
//     百宝箱这两款型号没对上，所以卡上不写数字。
//   11-17 12:1x 用户：「文字太密，4G款也不是临时的，电池能用两年」；12:3x：「明明就是有电就行，安装哪都可以」「这个也不是挂壁只有，随便摆放都行」——
//   12:4x：「把安装 这个都去掉」——卡上不写安装位置 / 方式（墙上一排只是演示摆位），只留供电、好处，加一句适合（不重复上面的话）；不写「临时测点」（产品库那几句是公共资料，没动，回报里说了）。
// 11-17 下午用户：「加上 适合和优点 的关键词」——每列分成 优点（2 句）和 适合（1 句）两段，卡上各带一个浅色小标签，
//   小白一眼就分得清「这东西好在哪」和「我这间房该用哪个」；词还是上面那几句，不新加依据。
// 11-18 上午用户截图：「加上 描述，比如 条件： 优点：」——两段改成 条件（装这一款要什么）和 优点（好在哪），原来「适合」那句并进优点；
//   卡片标题去掉「床头右边墙上」（用户圈了「删掉」：位置在墙上那块牌子和讲解里已经说了）。词还是上面那几句，不新加依据
const CARD_COLS = [
  // 11-18 下午用户截图：每列三行「条件：… / 优点：… / 适合：…」，名字和内容在同一行（原来「条件」「优点」是单独一行的小标签，适合并进了优点）
  { key: 'battery', name: '4G低功耗温湿度', kind: '电池款', rows: [['条件', '电池供电，约 2 年一换，不用插座'], ['优点', '不用布线'], ['适合', '已装修好、没插座的房间']] },
  { key: 'wired', name: '4G温湿度', kind: '插电款', rows: [['条件', '要有 220V 插座（配适配器）'], ['优点', '不用换电池，数据报得更勤'], ['适合', '有插座、要长期用的房间']] },
];
// ④ 安装里客房那两步（第 2、4 条共用，2026-11-17 下午用户）：
//   「4F 客房的安装 重复了 不要了」——4F 那台不另讲、不飞镜头，键 r2 / r2p 并进 3F 那步一起装上（后面「通电上云：两台 4G 温湿度」、③ 演示 4F 最不利房间、⑤ 照旧有它）；
//   「安装这应该先凸显出两种温度计的对比，选择确认后继续」——3F 那步前面加一步「先选」：镜头对着 3F 对比卡（b2pick3），两台都在，选中的那列 / 那台亮、没选的淡；
//   点卡片那一列、墙上的温度计、底部「室内温度计」按钮都能选（同 ② / ④ 现场预设那套），点卡上蓝色「确认」按钮（data-lib-fwd，就是右边 › 下一步）进 3F 那步，墙上只剩选中那款。
//   3F 那步的话：电池款是用户原句（BAT_STEP），插电款照同样格式写（原来第 2 条插电款「装」「插适配器」分两步，第 4 条是一步，统一成一步，两款步数一样，切换时停在同一步）。
//   doors：这两步开着哪些柜门（第 2 条方式一前面几步开着 c1、c2，照旧开着）
export const PICK_SAY = '先选温度计：两种都能用，点卡片或墙上的温度计选一种，再点卡上「确认」继续';
//   at：这一步在哪（11-17 下午用户「还得考虑到全局的视角」，bbx-bottom-2 的 ④ 规则：和上一步的 at 不一样时先出一下全局、再拉近）。
//   两步都写 '3F 客房'：从机房进「先选」那步先出全局，3F 安装那步还在同一处，不再出
const ROOM_AT = '3F 客房';
// pre：讲解前面的「第几处｜」（第 2 条 ④ 开头有全局总览「要装 4 处」，客房是第 3、4 处；第 4 条没有总览，不传）
export const roomSteps = (doors = [], pre = '') => [
  { text: pre + PICK_SAY, show: [PICK_KEY], cam: 'b2pick3', doors, at: ROOM_AT, phase: '选室内温度计', cut: true, noCard: true }, // cut：直接切到对比卡、马上能点；noCard：不出安装进度卡
  { text: pre + '3F 客房：床头右边墙上装一台 4G温湿度（选的插电款），插 220V 插座（适配器转 24V）就能用', show: ['r1', 'r1p', 'r2', 'r2p'], cam: 'b2th3', doors, at: ROOM_AT, phase: '装温度计（3F、4F 各一台）' },
];
// 选了电池款：3F 那步换成下面这句、r1p / r2p（适配器 + 线）不装，讲解、巡看站名里的「4G 温湿度」换掉。
//   say：{ 块号: { old: …, new: … } } 这几块的讲解整句换（按装法），别的块只换词。只在 'battery' 时改；'wired' 就是原来的样子（useWay 每次先还原）
const BAT_STEP = {
  r1: '3F 客房：床头右边墙上装一台 4G低功耗温湿度（选的电池款），装上电池就能用，不用布线', // 11-17 下午用户原句，不动（前面的「第几处｜」由 useSensor 照原来那步的留着）
};
// 镜头：两种都看床头右边这面墙（镜头名在下面 roomExtras 里登记）。方案里写的是原来插电款的镜头名（b2rm3 等，第 5 条也在用，不能改它们），这里换掉
const SAME_CAM = { b2rm3: 'b2th3', b2rm4: 'b2th4', b2sock3: 'b2cmp3', b2sock: 'b2th', b2rec3: 'b2cmp3', a4sock: 'b2cmp3', a4rm3: 'b2cmp3' };
const sameCam = (c) => SAME_CAM[c] ?? c;
const batWords = (t) => String(t ?? '').replace(/4G ?温湿度(?!传感器)/g, '4G 低功耗温湿度');
export function useSensor(P, key, way, { say = {} } = {}) {
  // 两种都：镜头换成这面墙的那一组（对比卡、两台都框进来）
  P.steps = P.steps.map((x) => (x.cam && SAME_CAM[x.cam] ? { ...x, cam: sameCam(x.cam) } : x));
  for (const st of Object.values(P.stages)) {
    if (st.tour) st.tour = st.tour.map((t) => ({ ...t, cam: sameCam(t.cam) }));
    if (st.cam) st.cam = sameCam(st.cam);
  }
  if (key !== 'battery') return;
  P.steps = P.steps.flatMap((x) => {
    const show = x.show ?? [];
    if (show.length && show.every((k) => k === 'r1p' || k === 'r2p')) return []; // 「插 220V 插座」那一步
    if (show.includes('r1')) return [{ ...x, show: show.filter((k) => k !== 'r1p' && k !== 'r2p'), text: (String(x.text).match(/^第[^｜]*处｜/)?.[0] ?? '') + BAT_STEP.r1 }]; // 3F 那步（r2 并在里面）
    return [{ ...x, text: batWords(x.text) }];
  });
  for (const [n, st] of Object.entries(P.stages)) {
    if (st.keys) st.keys = st.keys.filter((k) => k !== 'r1p' && k !== 'r2p');
    if (st.tour) st.tour = st.tour.map((t) => ({ ...t, label: batWords(t.label) }));
    const whole = say[n]?.[way ?? 'old'] ?? say[n]?.old;
    if (whole) st.say = whole;
    else if (st.say) st.say = batWords(st.say);
  }
}
// peek：用户点了切换，镜头飞到哪、先摆出哪几样（plan-library.js 的 setPick fly）。
//   ② 推荐产品 / ④ 现场预设 / ④ 安装「先选」那步（两台都在）：已经对着这面墙就不飞，不然飞到 3F 对比卡那里；不用摆东西。
//   ④ 安装 / ⑤：4F 客房那台摆出来（插电款连适配器和线 r2p）；⑤ 配套数量（一排房间）只填了 1 间时看 3F 那间（第一间）。镜头 sensorPeek、牌子在 roomExtras 里登记
const peekFloor = (LIB) => LIB.peekFi ?? (compareStage(LIB) ? 2 : LIB.stage === 6 && (LIB.qty?.rooms ?? 2) < 2 ? 2 : 3);
// 镜头已经对着温度计那面墙（这几个镜头名 → 看的是哪层；null 按默认）：切换时不飞，原地换（11-17 用户：「可以看到一个切换的过程」）
const WALL_CAMS = { b2cmp3: 2, b2pick3: 2, b2th3: 2, b2th4: 3, b2th: 3, b2fxrm: 3, sensorPeek: null };
export const sensorPick = (use, LIB) => ({ name: '室内温度计', of: '4G温湿度', opts: ['battery', 'wired'].map((k) => ({ key: k, name: SENSOR[k].short, id: SENSOR[k].id })), use,
  peek: (key, cam) => {
    if (LIB.stage === 1) return null; // ① 原本状态还没装（11-13 用户：原本状态出现要加装的产品会让人误解），在首页清单上切也不飞去看
    const here = LIB.stage !== 6 && cam in WALL_CAMS;
    LIB.peekFi = here ? WALL_CAMS[cam] ?? undefined : undefined;
    if (compareStage(LIB)) return { keys: [], cam: here ? null : pickStep(LIB) ? 'b2pick3' : 'b2cmp3' };
    const j = peekFloor(LIB) - 2;
    if (LIB.stage === 6) LIB.qtyKey = 'rooms'; // ⑤ 配套数量：第 4 条的一排房间只在改房间数时出来（a4.js 的 rooms.tick），看温度计时当成在看房间那一排
    return { keys: LIB.stage === 6 ? [] : [`r${j + 1}`, ...(key === 'wired' ? [`r${j + 1}p`] : [])], cam: here ? null : 'sensorPeek' };
  } });
const SENSOR_DX = 3.4; // 4G 温湿度离床头一侧的距离（和 lib-a.js 原来两间一样：床从 x = -11.2 起，温湿度在 x = -7.8）
// 槽位 [床的 x, 楼层]：先 3F、4F 原来那两间，再往西每层加一间
const SLOTS = [[-11.2, 2], [-11.2, 3], [-15.3, 2], [-15.3, 3], [-19.4, 2], [-19.4, 3]];
const SOCKET = mat('#f4f4f1', { rough: 0.4 }), ADAPTER = mat('#2b2e31', { rough: 0.5 }), CORD = mat('#1e2124', { rough: 0.6 }), FRAME = mat('#7f8790', { rough: 0.6 }), HOLE = mat('#3a3f45', { rough: 0.6 });

// 墙上的 86 插座（床头柜旁、离地 1 m），sx 是温湿度的 x
function socket(parent, sx, y, z = -3.0) {
  block(parent, [sx - 0.043, y + 1.0, z], [sx + 0.043, y + 1.086, z + 0.01], SOCKET);
  // 插孔：两个扁孔 + 一个接地孔，近看认得出是插座
  for (const dx of [-0.016, 0.016]) block(parent, [sx + dx - 0.004, y + 1.05, z + 0.0095], [sx + dx + 0.004, y + 1.068, z + 0.0112], HOLE);
  block(parent, [sx - 0.005, y + 1.02, z + 0.0095], [sx + 0.005, y + 1.034, z + 0.0112], HOLE);
}
// 插座外框：深一点的边，远看也认得出这是个插座（装电源前后都在）
export function socketFrame(parent, sx, y, z = -3.0) {
  block(parent, [sx - 0.052, y + 0.991, z], [sx + 0.052, y + 1.095, z + 0.005], FRAME);
}
// 电源适配器（220V 转 24V）插在 220V 插座上，一根线顺墙往上：机身正面一圈浅色边 + 一颗绿色电源灯，近看认得出是个适配器（不是插座本身）
const ADAPTER_EDGE = mat('#4a4f55', { rough: 0.45 }), ADAPTER_LED = new THREE.MeshBasicMaterial({ color: '#52f07a', toneMapped: false });
function power(parent, sx, y, z = -3.0) {
  socketFrame(parent, sx, y, z);
  socket(parent, sx, y, z);
  block(parent, [sx - 0.027, y + 1.005, z + 0.01], [sx + 0.027, y + 1.08, z + 0.048], ADAPTER);
  block(parent, [sx - 0.024, y + 1.008, z + 0.048], [sx + 0.024, y + 1.077, z + 0.05], ADAPTER_EDGE);
  block(parent, [sx + 0.012, y + 1.06, z + 0.05], [sx + 0.018, y + 1.066, z + 0.052], ADAPTER_LED);
  pipe(parent, [[sx, y + 1.08, z + 0.025], [sx, y + 1.38, z + 0.025]], 0.005, '#1e2124');
}
// 适配器线的后半段：从上面那根线的顶端（离地 1.38 m）弯着接到温湿度机身底边正中的出线口（模型原点上方 0.0825 m、前面 0.02 m，量法照 main.js 屋面那台的 24V 线）
// y0 这间房的地面标高；zw 线所在的 z；zs 温湿度模型原点的 z
export function cord(parent, x, y0, zw, zs) {
  const pts = [[x, y0 + 1.375, zw], [x, y0 + 1.46, zw + 0.004], [x, y0 + 1.54, (zw + zs + 0.02) / 2], [x, y0 + 1.5825, zs + 0.0202]];
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, 0.0055, 6), CORD);
  parent.add(m);
  return m;
}

// 没选的那台变淡（还看得见，好比较）：f 是不透明度，1 = 原样。材质是缓存共用的（mat()、GLB），第一次变淡时给这一件克隆一份；
//   模型是异步加载的，每帧调一次，新进来的网格也会处理。userData.socket 的网格（客房原有的插座）不变淡
function fade(root, f) {
  root.traverse((o) => {
    if (!o.isMesh || o.userData.socket) return;
    if (!o.userData.fadeOwn) {
      if (f >= 1) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      for (const m of [o.material].flat()) m.userData.fade0 = { op: m.opacity, tr: m.transparent, dw: m.depthWrite };
      o.userData.fadeOwn = true;
    }
    for (const m of [o.material].flat()) {
      const b = m.userData.fade0, op = b.op * f, tr = f < 1 || b.tr, dw = f < 1 ? false : b.dw;
      if (m.opacity !== op || m.transparent !== tr || m.depthWrite !== dw) (m.opacity = op), (m.transparent = tr), (m.depthWrite = dw), (m.needsUpdate = true);
    }
  });
}
const FADE = 0.45;

// 对比卡：墙上那块空白的位置（CARD）挂一张卡片，两列正对下面两台（左电池款、右插电款），每列三行，选中那一列飞奕蓝底 + 「✓ 已选」，没选的字变灰。
//   先试过画成墙上的贴图（canvas 贴在墙上）：讲解条占了下半屏，房间那一屏卡只有三百来像素宽，字五六像素看不清；所以做成跟着墙上位置走的网页卡片（CSS2D，字号固定），
//   卡片底边对着两台上方（fullscreen.css 的 .a2cmp 往上长），镜头把这块墙框进来（b2cmp3）。
//   每一列带 data-lib-pick（和 3D 底部「室内温度计」按钮同一个属性）：点一列就切到那一款，plan-library.js 的点击处理照常切、告诉首页（11-17 12:1x 用户：「这两个允许直接点击切换」）
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PICK_I = { battery: 0, wired: 1 }; // sensorPick 的 opts 顺序
// ask：④ 安装「先选」那一步（a2pick）。卡片更醒目（字大一号、阴影重一点，不加蓝色光环），选中那列蓝边、没选那列淡一层，
//   底下一个实心蓝的「确认用 xx，继续安装 ›」按钮：带 data-lib-fwd，plan-library.js 的点击处理就是右边 › 下一步（不在哪一列里面，免得被当成点了那一列）
function cardHtml(pick, floor, ask) {
  const col = (c) => `<div class="c${c.key === pick ? ' on' : ''}" data-lib-pick="${PICK_I[c.key]}" title="${c.key === pick ? '现在选的' : `点一下换成${c.kind}`}"><div class="h"><b>${esc(c.name)}</b><small>${esc(c.kind)}</small>${c.key === pick ? '<i>✓ 已选</i>' : ''}</div>${c.rows.map(([k, v]) => `<div class="r"><span class="lb">${esc(k)}：</span>${esc(v)}</div>`).join('')}</div>`;
  const foot = ask
    ? `<div class="f">点一列或墙上的温度计，换一种</div><button type="button" class="ok" data-lib-fwd title="装这一种，进下一步">确认用 ${esc(sensorOf(pick).short)}，继续安装 ›</button>`
    : '<div class="f">点卡片或墙上的温度计切换</div>';
  return `<div class="t">${floor}F 客房 ｜ 室内温度计选哪种？</div><div class="g">${CARD_COLS.map(col).join('')}</div>${foot}`;
}
function mountCard(X, world, y, floor) {
  const tag = X.tag(world, '', [WIRED_X, y + CARD.y0 - 0.06, -2.9], 'tag tag-main a2cmp'); // 卡片中线对着插座：两列正好在两台上面
  tag.element.style.pointerEvents = 'auto'; // 能点（.labels 整层是 pointer-events: none）
  let drawn = null;
  const draw = (pick, ask = false) => {
    const k = `${pick}|${ask}`;
    if (k === drawn) return;
    drawn = k;
    tag.element.innerHTML = cardHtml(pick, floor, ask);
    tag.element.classList.toggle('a2pick', ask);
  };
  return { tag, draw };
}
// 插座、适配器、适配器到插电款的线（第 2、4 条三样一排用；局部坐标：插座中心在原点、墙面 z = 0，整组按 S_ROW 放大）
function socketAt(parent) {
  socketFrame(parent, 0, -1.043, 0);
  socket(parent, 0, -1.043, 0);
}
function adapterAt(parent) {
  block(parent, [-0.027, -0.038, 0.01], [0.027, 0.037, 0.048], ADAPTER);
  block(parent, [-0.024, -0.035, 0.048], [0.024, 0.034, 0.05], ADAPTER_EDGE);
  block(parent, [0.012, 0.017, 0.05], [0.018, 0.023, 0.052], ADAPTER_LED);
}
// 适配器底下出线 → 往下 → 顺墙横到插电款下面 → 往上进温湿度底边的出线口（出线口在模型原点上方 0.0375 × 倍数、前面 0.0092 × 倍数，照 cord() 的量法折算）。
//   x0 插座的 x、xw 插电款的x、yc 一排的中心高、yb 插电款原点高、zw 墙面、zs 插电款原点的 z（都在 parent 的坐标里）
function rowCord(parent, x0, xw, yc, yb, zw, zs) {
  const zc = zw + 0.012, low = yc - 0.075, out = [xw, yb + 0.0375 * S_ROW, zs + 0.0092 * S_ROW];
  const pts = [[x0, yc - 0.035 * S_SOCK, zw + 0.03 * S_SOCK], [x0 + 0.02, low, zc], [xw - 0.02, low, zc], out];
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.15), 48, 0.0055, 6), CORD);
  parent.add(m);
  return m;
}

// same（第 2 条调的那次传 true，方案号 [5, 7]）：三样一排、对比卡、点卡片 / 点温度计切换（见文件开头）；第 5 条（a5.js 自己调，same 不传）照旧
export function roomExtras(ctx, schemes = [5, 7], { same = false } = {}) {
  const { X, world, item, FLOORS, LIB, ROOMS, libPiece } = ctx;
  const bat = () => isBattery(LIB), wired = () => !isBattery(LIB);
  const mine = () => same && sameSpot(LIB); // 现在是第 2、4 条（不是第 5 条）
  const rowNow = () => same && ctx.roomRow(); // ⑤ 画一排房间时原来这两间收起
  const compare = () => same && compareStage(LIB);
  const has = (k) => LIB.installed.has(k);
  for (const k of ['rsock', 'rrec', 'rrule', PICK_KEY]) item(k, schemes); // 借用自查只认按名字登记的步骤键（下面用函数判断两种温度计），按名字补登记一下，不带物体
  // 镜头（只登记一次）
  if (same && ctx.VIEW) {
    const V3 = THREE.Vector3, B3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
    // 用户点了切换（LIB.pickPeek）、镜头不在这面墙时：飞过来看（compare 时看 3F 对比卡；④ 安装 / ⑤ 看 4F 那台）
    ctx.VIEW.sensorPeek = () => {
      const fi = peekFloor(LIB), y = FLOORS[fi];
      if (LIB.stage === 6) return { box: B3([TH_B - 0.95, y + 0.9, -2.98], [TH_W + 0.95, y + 2.3, -2.2]), dir: [0.16, 0.12, 1], pad: 1.04 }; // 一排房间：一排三样，连旁边的说明牌、头上的房间牌
      return { box: B3([TH_B - 0.3, y + 1.2, -3.0], [TH_W + 0.3, y + 2.1, -2.5]), dir: [0.12, 0.1, 1], pad: 1.04 }; // 一排三样 + 上面的说明牌
    };
    // 对比卡 + 一排三样 + 下面的名牌。卡片字号固定、不算进框里：框只到卡片底边上面一截（2.35 m），镜头近，三样大（原来框到卡片顶 2.74 m，三样只有三十来像素）；卡片往上长、在框顶以上
    ctx.VIEW.b2cmp3 = () => ({ box: B3([TH_B - 0.35, FLOORS[2] + 1.2, -3.0], [TH_W + 0.35, FLOORS[2] + 2.35, -2.6]), dir: [0.1, 0.05, 1], pad: 1.03 });
    // ④ 安装「先选」那一步：同上，框顶再高一截（卡片字大一号、底下多一个确认按钮，卡片高了，往上留地方，免得碰顶被让路规则收起）
    //   11-18 第 4 条自查：卡片字大以后比框宽，镜头对着框中间、卡片偏到左上、温度计在下面一小块。框改成把整张卡（宽 CARD.x0 ~ x1 再放宽一截、高到卡顶 + 确认按钮）都框进来，正对着看
    ctx.VIEW.b2pick3 = () => ({ box: B3([CARD.x0 - 0.45, FLOORS[2] + 1.25, -3.0], [CARD.x1 + 0.45, FLOORS[2] + CARD.y1 + 0.35, -2.6]), dir: [0, 0.04, 1], pad: 1.06 });
    const th = (fi) => () => ({ box: B3([TH_B - 0.3, FLOORS[fi] + 1.2, -3.0], [TH_W + 0.3, FLOORS[fi] + 1.9, -2.5]), dir: [0.12, 0.1, 1] }); // ④ 安装：一排三样（只出选中的那台）
    ctx.VIEW.b2th3 = th(2);
    ctx.VIEW.b2th4 = th(3);
    ctx.VIEW.b2th = () => ({ box: B3([CARD.x0 - 0.15, FLOORS[2] + 1.1, -3.0], [CARD.x1 + 0.15, FLOORS[3] + 2.75, -2.5]), dir: [0.12, 0.1, 1] }); // 两间客房
  }
  const PEEK_TXT = { battery: '<b>4F 客房 · 床头右边墙上</b><br>选了 4G低功耗温湿度 · 电池供电，不用布线', wired: '<b>4F 客房 · 床头右边墙上</b><br>选了 4G温湿度 · 插电就能用（适配器转 24V）' };
  const peekTag = X.tag(world, '', [-7.2, FLOORS[3] + 1.55, -2.85], 'tag tag-main tag-lib tag-note');
  item(() => !!LIB.pickPeek && !compare(), schemes, peekTag);
  let peekShown = '';
  ctx.updates?.push(() => {
    if (!LIB.pickPeek) return;
    const fi = peekFloor(LIB), h = PEEK_TXT[LIB.pickPeek === 'wired' ? 'wired' : 'battery'].replace('4F', `${fi + 1}F`);
    if (h !== peekShown) (peekShown = h), (peekTag.element.innerHTML = h);
    const [x, y, z] = sensorSpot(LIB, FLOORS, fi, LIB.stage === 6);
    if (LIB.stage === 6) peekTag.position.set(isBattery(LIB) ? x - 0.62 : x + 0.62, y + 0.1, z + 0.08); // ⑤ 一排房间：放在外侧（上面是房间牌，里侧是插座）
    else peekTag.position.set(x, y + 0.45, -2.85); // 机身上面（右边是插座、F18G）
  });
  // 每间房的上云起点（ROOMS[j].upV，lib-a.js 建的）：每帧摆到现在装的那台温度计顶上；③ 的客房上云蓝线（a2-fx.js、a4.js）也读它
  ROOMS?.forEach((r) => (r.upV ??= new THREE.Vector3(...r.at)));
  ctx.updates?.push(() => ROOMS?.forEach((r, j) => r.upV.set(...sensorTip(LIB, FLOORS, j + 2))));
  // 牌子里写了 <i data-sensor-name></i> 的地方（第 2 条 ③ 第 2 步的大牌、第 4 条 ③ 的客房实测牌）：换成选中的温度计名字（选型变了才改一次）
  let shownName = null;
  ctx.updates?.push(() => {
    const nm = sensorOf(LIB.pick).name.replace('4G', '4G ');
    if (nm === shownName) return;
    shownName = nm;
    document.querySelectorAll('[data-sensor-name]').forEach((el) => (el.textContent = nm));
  });
  if (!same) return oldRooms(ctx, schemes);

  // ---------- 第 2、4 条 ----------
  // 对比卡（3F 那间）。卡片字号固定：镜头离得远（「两间客房」那种）时它比 3F 这块墙大得多，会盖住 4F，远了就收起，换成 3F 的「这面墙」牌（cardOn）
  const card = mountCard(X, world, FLOORS[2], 3);
  const cardAt = new THREE.Vector3(...card.tag.position.toArray());
  const cardOn = () => compare() && !rowNow() && X.camera.position.distanceTo(cardAt) < 14;
  item(cardOn, schemes, card.tag);
  // 名牌：一排三样各自正下方（同一高度，在线的下面），对比时出；两台的名牌能点（带 data-lib-pick，和卡片、底部按钮一样）
  const nameTag = (fi, text, x, pick) => {
    // 插座的名字往下挪一截（11-18 自查：三块小牌同一高度、各隔 0.24 m，镜头稍远就叠在一起，「原有插座」压着两边的「电池款」「插电款」）
    const t = X.tag(world, text, [x, FLOORS[fi] + ROW_Y - (pick == null ? 0.36 : 0.24), -2.9], `tag tag-main tag-lib a2kind${pick == null ? ' a2kind-sock' : ''}`);
    if (pick != null) Object.assign(t.element.style, { pointerEvents: 'auto', cursor: 'pointer' }), (t.element.dataset.libPick = String(pick)), (t.element.title = `点一下换成${text}`);
    item(() => compare() && !rowNow(), schemes, t);
    return t;
  };
  const rooms = [2, 3].map((fi, j) => {
    const y = FLOORS[fi], n = fi + 1, key = `r${j + 1}p`, sk = `r${j + 1}`, R = ROOMS?.[j];
    // lib-a.js 的插电款：温度计 R.g（第 2、4 条挪到插座右边、缩到 S_ROW）；它自带的插座 + 适配器 + 线（R.kit）第 2、4 条不用，用下面这一排的
    const wiredOn = () => !ctx.roomRow() && (compare() || (has(sk) && wired()));
    if (R?.g?.userData) {
      const was = R.g.userData.when;
      R.g.userData.when = (st) => (mine() ? wiredOn() : !!was?.(st) && wired());
    }
    if (R?.kit?.userData.when) {
      const kw = R.kit.userData.when;
      R.kit.userData.when = () => (mine() ? false : kw());
    } else if (R) console.warn('客房：lib-a.js 没交出插电款的插座组（kit），第 2、4 条会多一个插座');
    // 一排：插座（一直在）、适配器（跟插电款）、线（跟插电款）
    const sock = new THREE.Group();
    sock.position.set(WIRED_X, y + ROW_Y, -2.99);
    sock.scale.setScalar(S_SOCK);
    world.add(sock);
    socketAt(sock);
    item(() => !rowNow(), schemes, sock);
    const ad = new THREE.Group();
    ad.position.copy(sock.position);
    ad.scale.setScalar(S_SOCK);
    world.add(ad);
    adapterAt(ad);
    const cg = new THREE.Group();
    world.add(cg);
    rowCord(cg, WIRED_X, TH_W, y + ROW_Y, y + TH_Y, -2.99, -2.99);
    const adOn = () => !ctx.roomRow() && (compare() || (has(key) && wired()));
    item(adOn, schemes, ad, cg);
    // 插座下面的小字：对比时「原有 220V 插座」，装了插电款以后「220V 插座 · 适配器转 24V」（次要牌，走近了才显示）
    nameTag(fi, '原有插座', WIRED_X, null);
    item(() => !compare() && has(key) && wired() && !ctx.roomRow(), schemes, X.tag(world, '220V 插座 · 适配器转 24V', [WIRED_X, y + ROW_Y - 0.24, -2.9], 'tag tag-dim'));
    const tB = nameTag(fi, '电池款', TH_B, 0), tW = nameTag(fi, '插电款', TH_W, 1);
    // ② 「这面墙」牌：3F 有对比卡（卡的标题写了在哪），只给 4F 一块，挂在一排上面（4F 没有卡的那块墙）；镜头远、卡片收起时 3F 也出
    const sockOn = () => has('rsock') && !(LIB.pickPeek && !compare());
    const wallAt = [WIRED_X, y + 2.05, -2.9];
    const wall = item(() => sockOn() && (fi === 3 || !cardOn()), schemes, X.tag(world, `<b>${n}F 客房 · 床头右边墙上 · 离地 1.5 m</b><br>两种温度计和原有插座排一排，选一种`, wallAt, 'tag tag-main tag-lib tag-note'));
    // 配套牌：3F 有对比卡（卡上写了每间选一种），4F 一块，在一排上面
    const rule = item(() => has('rrule') && wired() && (fi === 3 || !cardOn()), schemes, X.tag(world, `<b>${n}F 客房 · 4G 温湿度 × 1</b> · 每个典型房间一个`, wallAt, 'tag tag-main tag-lib tag-rule'));
    item(() => has('rrule') && bat() && (fi === 3 || !cardOn()), schemes, X.tag(world, `<b>${n}F 客房 · 4G 低功耗温湿度 × 1</b> · 每个典型房间一个`, wallAt, 'tag tag-main tag-lib tag-rule'));
    // 电池款：插座左边 D_ROW（见文件开头 TH_B）
    let batTag = null, bg = null;
    try {
      bg = libPiece('4G低功耗温湿度', sk, schemes);
      bg.userData.when = () => !ctx.roomRow() && (compare() || (has(sk) && bat()));
      bg.position.set(TH_B, y + TH_Y, -2.99); // 模型背面在 z = 0，贴后墙（墙面 z −2.99）
      bg.add(X.product('4G低功耗温湿度', S_ROW));
      batTag = X.tag(bg, `${n}F 客房 · 床头右边墙上 ｜ 4G 低功耗温湿度 <b data-screen="libRoom"></b>`, [0, 0.27, 0.05]);
      clickToPick(X.focusable(bg, { dir: [0.2, 0.1, 1], dist: 1.1, tag: batTag }), tB, compare);
    } catch (err) {
      console.warn('客房：4G低功耗温湿度没装上（只显示插电那种）', err);
    }
    if (R?.g?.userData.focus) clickToPick(R.g.userData.focus, tW, () => mine() && compare());
    return { wall, rule, rec: null, at: [WIRED_X, y + 1.5, -2.96], batTag, bg, R, ad, cg, y, tB, tW };
  });
  // 每帧：lib-a 的插电款按条摆（第 2、4 条：插座右边、S_ROW 倍；别的条：插座正上方、原样）；对比卡按选的重画；没选的那台（连适配器、线）变淡，鼠标放上去亮一点；
  //   对比时、③ 节能效益演示时（由演示的实测牌管）两台自己的读数牌收起
  let tagsOff = false, hover = null;
  ctx.updates?.push(() => {
    const m = mine();
    for (const r of rooms) {
      const g = r.R?.g;
      if (!g) continue;
      const x = m ? TH_W : WIRED_X, yy = r.y + (m ? TH_Y : OLD_Y), z = m ? -2.99 : -2.96, k = m ? SC : 1;
      if (g.position.x !== x || g.position.y !== yy || g.scale.x !== k) g.position.set(x, yy, z), g.scale.setScalar(k);
    }
    const cmp = m && compare();
    if (cmp) card.draw(LIB.pick, pickStep(LIB));
    const dim = (on, h) => (cmp && !on ? (h ? 0.8 : FADE) : 1);
    for (const r of rooms) {
      const hb = hover === r.bg, hw = !!r.R?.g && hover === r.R.g;
      if (r.bg) fade(r.bg, dim(bat(), hb));
      if (r.R?.g) fade(r.R.g, m ? dim(wired(), hw) : 1);
      fade(r.ad, dim(wired(), hw));
      fade(r.cg, dim(wired(), hw));
      r.tB.element.classList.toggle('on', cmp && bat()), r.tW.element.classList.toggle('on', cmp && wired());
      r.tB.element.classList.toggle('hover', hb), r.tW.element.classList.toggle('hover', hw);
    }
    const off = m && (cmp || (LIB.stage === 5 && !!LIB.fx));
    if (off || tagsOff) for (const r of rooms) for (const tg of [r.batTag, r.R?.g?.userData?.tag]) if (tg) tg.userData.hidden = off;
    tagsOff = off;
  });
  // 鼠标放在墙上那两台上：指针变手、那台亮一点（对比时才有）
  const ray = new THREE.Raycaster(), canvas = X.renderer?.domElement;
  canvas?.addEventListener('pointermove', (e) => {
    let h = null;
    if (LIB.open && mine() && compare()) {
      const rc = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), X.camera);
      const roots = rooms.flatMap((r) => [r.bg, r.R?.g]).filter((o) => o?.visible);
      const hit = ray.intersectObjects(roots, true)[0];
      if (hit) for (let o = hit.object; o; o = o.parent) if (roots.includes(o)) { h = o; break; }
    }
    if (h !== hover) (hover = h), (canvas.style.cursor = h ? 'pointer' : '');
  });
  return rooms;
}
// 点墙上那台温度计：对比时（cmp() 为真）切到这一款——点它的名牌（带 data-lib-pick），走 plan-library.js 和底部按钮同一套切换、告诉首页；平时照旧是点了镜头凑过去
function clickToPick(entry, nameTag, cmp) {
  if (!entry) return;
  Object.defineProperty(entry, 'toggleOnly', { get: cmp, configurable: true }); // exhibit-kit.js：toggleOnly 时点了只调 action，不飞镜头
  entry.action = () => cmp() && nameTag.element.click();
}
// 第 5 条（a5.js 调，不选温度计）：原有 220V 插座、插电款的线接头、② 「已有插座」牌、③ 说明牌和配套牌，照原来
function oldRooms(ctx, schemes) {
  const { X, world, item, FLOORS, LIB, ROOMS } = ctx;
  const has = (k) => LIB.installed.has(k), wired = () => !isBattery(LIB);
  return [2, 3].map((fi, j) => {
    const y = FLOORS[fi], sx = WIRED_X, n = fi + 1, key = `r${j + 1}p`, R = ROOMS?.[j];
    if (R?.g?.userData) {
      const was = R.g.userData.when;
      R.g.userData.when = (st) => !!was?.(st) && wired();
    }
    // 原有 220V 插座：适配器（lib-a.js 自带一个插座）插上之前单独画一个，装上之后让给 lib-a 那个，免得两个叠在一起闪
    const g = new THREE.Group();
    world.add(g);
    socket(g, sx, y);
    item(() => !has(key), schemes, g);
    const fg = new THREE.Group(); // 插座外框：一直在
    world.add(fg);
    socketFrame(fg, sx, y);
    item(() => true, schemes, fg);
    // 适配器的线接到温湿度出线口：跟适配器一起出现
    const cg = new THREE.Group();
    world.add(cg);
    cord(cg, sx, y, -2.975, -2.96);
    item(() => has(key) && !ctx.roomRow(), schemes, cg);
    const sock = item(() => has('rsock'), schemes, X.tag(world, `<b>${n}F 客房 · 床头右边墙上</b><br>已有 220V 插座 · 插适配器（转 24V）就能用`, [sx - 0.62, y + 1.05, -2.85], 'tag tag-main tag-lib tag-note'));
    const rule = item(() => has('rrule') && wired(), schemes, X.tag(world, `<b>${n}F 客房 · 4G 温湿度 × 1</b> · 每个典型房间一个`, [sx, y + 2.1, -2.9], 'tag tag-main tag-lib tag-rule'));
    const rec = j === 0 ? item(() => has('rrec') && wired(), schemes, X.tag(world, `<b>${n}F 客房 · 床头右边墙上</b><br>4G 温湿度：测这间房实际温度、湿度<br>4G 直接上云 · 插 220V 插座（适配器转 24V）`, [sx + 0.8, y + 1.45, -2.85], 'tag tag-main tag-lib tag-note tag-rec')) : null;
    return { sock, rule, rec, at: [sx, y + 1.5, -2.96], batTag: null };
  });
}

// mountRooms 每间房里装什么：默认 4G 温湿度 + 220V 插座上的适配器（转 24V）+ 线；别的条可以传 fit(g, sx, bx, k) 自己装（例如第 6 条装 F18G + 风盘），
//   返回 { label: 房间牌子上的字, tip: 上云飞线起点（房间局部坐标） }；more(n) 是填的数比画的多时那块牌子的字
//   第 2、4 条（sameSpot）：和 3F、4F 那两间一样三样排一排（电池款 | 插座 | 插电款，S_ROW 倍），⑤ 只出选中的那台；第 5 条（不选）：插电款在插座正上方，照原来。
//   都建好，tick 里按条、按选的开关（sw）
const fit4G = (X, LIB) => (g, sx) => {
  const old = new THREE.Group(), sock = new THREE.Group(), w = new THREE.Group(), b = new THREE.Group();
  g.add(old, sock, w, b);
  // 第 5 条：插电款在插座正上方（原来的样子）
  power(old, sx, 0, -2.98);
  cord(old, sx, 0, -2.955, -2.965);
  const t = X.tag(old, '220V 插座 · 适配器转 24V', [sx + 0.065, 1.04, -2.92], 'tag tag-dim tag-from'); // 次要牌：走近了才显示；左边对着适配器右边 4 cm（tag-from，不压适配器，同 lib-a.js）
  const d = X.product('4G温湿度', 2.2);
  d.position.set(sx, 1.5, -2.965);
  old.add(d);
  // 第 2、4 条：一排（墙面 z −2.976）
  sock.position.set(sx, ROW_Y, -2.976);
  sock.scale.setScalar(S_SOCK);
  socketAt(sock);
  const ad = new THREE.Group();
  ad.position.copy(sock.position);
  ad.scale.setScalar(S_SOCK);
  adapterAt(ad);
  w.add(ad);
  rowCord(w, sx, sx + D_ROW, ROW_Y, TH_Y, -2.976, -2.976);
  const dw = X.product('4G温湿度', S_ROW);
  dw.position.set(sx + D_ROW, TH_Y, -2.976);
  w.add(dw);
  const e = X.product('4G低功耗温湿度', S_ROW);
  e.position.set(sx - D_ROW, TH_Y, -2.976); // 模型背面在 z = 0，贴后墙
  b.add(e);
  const sw = () => {
    const same = sameSpot(LIB), on = isBattery(LIB);
    if (old.visible === same) old.visible = !same;
    if (sock.visible !== same) sock.visible = same;
    if (w.visible !== (same && !on)) w.visible = same && !on;
    if (b.visible !== (same && on)) b.visible = same && on;
    t.userData.hidden = same; // 父组藏了 CSS2D 牌子不跟着藏，单独藏
  };
  sw();
  return { label: '4G × 1', tip: [sx, 1.62, -2.9], tipB: [sx - D_ROW, TH_Y + 0.12, -2.92], tipW: [sx + D_ROW, TH_Y + 0.12, -2.92], sw };
};
const more4G = (n) => `另有 <b>${n}</b> 间典型房间（画面只画 ${ROOM_MAX} 间，清单照填的数）`;

// tagY（可选，2026-11-12 第 2 条加）：第 k 间头上那块牌子的高度（房间里的 y），不传就是原来的 2.2（第 4、5、6 条照旧）
// floorTag（可选，11-17 第 2、4 条加）：房间牌子前面写楼层（「3F · 房间 1」，标签先写在哪），不传照旧
export function mountRooms(ctx, { modes, count, fit, more: moreText = more4G, tagY = () => 2.2, floorTag = false, active, show = () => true, linked = () => true }) {
  const { X, world, LIB, FLOORS, SIG, CLOUDV } = ctx;
  const V3 = THREE.Vector3;
  const G = new THREE.Group();
  G.name = 'scaled-guest-rooms';
  G.userData.campusSkip = true; // 不归到哪栋楼里，也不被虚化
  G.visible = false;
  world.add(G);
  const FLOOR = mat('#e6dccb', { rough: 0.85 }), WALL = mat('#f1efea', { rough: 0.9 });
  const n = () => Math.max(1, Math.min(ROOM_MAX, Math.round(count() || 1)));
  const put = fit ?? fit4G(X, LIB);
  const slots = SLOTS.map(([bx, fi], k) => {
    const y = FLOORS[fi], sx = bx + SENSOR_DX;
    const g = new THREE.Group();
    g.name = 'scaled-guest-room-' + (k + 1);
    G.add(g);
    block(g, [bx - 0.15, 0, -2.99], [bx + 3.85, 0.03, 0.5], FLOOR); // 一间 4 m 宽，间与间留 0.1 m 缝
    block(g, [bx - 0.15, 0.03, -3.0], [bx + 3.85, 2.75, -2.98], WALL);
    hotelRoom(g, bx, 0.03, -2.98, { floor: [-0.15, 3.85, 3.49], partition: -0.15, desk: false, wardrobe: false, lounge: { dx: 2.95, dz: 2.6 } }); // 一间 4 m：西边隔墙，书桌、衣柜放不下
    const { label, tip: tp, tipB, tipW, sw } = put(g, sx, bx, k);
    const tag = X.tag(g, `<b>${floorTag ? `${fi + 1}F · ` : ''}房间 ${k + 1}</b> · ${typeof label === 'function' ? label() : label}`, [sx - 0.2, tagY(k), -2.9], 'tag tag-main tag-lib tag-rule');
    const tip = new THREE.Object3D();
    tip.position.set(...tp);
    g.add(tip);
    return { g, y, tag, label, fi, sw, tip, tp, tipB, tipW, wvB: tipB && waves(g, tipB, { size: 0.35 }), wvW: tipW && waves(g, tipW, { size: 0.35 }), s: k < 2 ? 1 : 0, wv: waves(g, tp, { size: 0.35 }), ln: link(SIG, tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 3, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }) };
  });
  // 填的比画的多：3F 那排房间下方一块牌子「另有 x 间」
  const more = X.tag(G, '', [SLOTS[2][0] + 1.6, FLOORS[2] - 0.4, -2.6], 'tag tag-main tag-lib tag-warn');
  const moreEl = more.element;
  let live = false;
  function tick(dt, mode) {
    live = LIB.open && modes.includes(mode) && (active ? active() : !!LIB.plan?.stages?.[LIB.stage]?.roomRow);
    G.visible = live;
    const m = n(), total = Math.round(count() || 1);
    slots.forEach((sl, k) => {
      const on = live && k < m && show(k);
      if (typeof sl.label === 'function') {
        const content = `<b>${floorTag ? `${sl.fi + 1}F · ` : ''}房间 ${k + 1}</b> · ${sl.label()}`;
        if (sl.tag.element.innerHTML !== content) sl.tag.element.innerHTML = content;
      }
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.sw?.(); // 两种温度计按选的开关（fit4G）
      sl.g.position.set(0, sl.y + (1 - sl.s) * 1.4, 0);
      const which = !sl.tipB || !sameSpot(LIB) ? 'p' : isBattery(LIB) ? 'b' : 'w'; // 上云从现在装的那台出发：第 2、4 条一排里选中的那台；别的条插座正上方那台
      sl.tip.position.set(...(which === 'b' ? sl.tipB : which === 'w' ? sl.tipW : sl.tp));
      sl.wv(dt, on && linked() && which === 'p' ? 1 : 0, X.camera);
      sl.wvB?.(dt, on && linked() && which === 'b' ? 1 : 0, X.camera);
      sl.wvW?.(dt, on && linked() && which === 'w' ? 1 : 0, X.camera);
      sl.ln(dt, on && linked() && sl.s > 0.9 ? 1 : 0, X.camera);
    });
    const extra = live && total > ROOM_MAX;
    more.userData.hidden = !extra;
    more.visible = extra;
    const txt = extra ? moreText(total - ROOM_MAX) : '';
    if (moreEl.innerHTML !== txt) moreEl.innerHTML = txt;
  }
  // 镜头：6 间都框进来（加减房间时不用重新取景）
  const box = () => new THREE.Box3(new V3(SLOTS[4][0] - 0.4, FLOORS[2], -3.0), new V3(SLOTS[0][0] + 3.95, FLOORS[3] + 2.9, 0.5));
  return { tick, box, live: () => live };
}
