// 方案库 · 水冷机组 · 小投资 · 序号 1「单控主机 + 天气预报」（原文 5%*50%：W01P 每台主机一个）。A 楼 B1，方案号 4。
// 这一条是「画面为主」的样板（v2，2026-11-09 用户认可的做法），做别的条照这里写：
//   - 严格照索引：只装原文写的产品；无关的东西虚化（region 列出这条要留的原有设备区域）。
//   - 右侧只留一句话（stages[n].say），过程都放在三维里：keys 是这一块出现的东西（共用的在 lib-a.js，本条自己的在下面用 item() 加），
//     doors 开着门的柜子（c1 / c2 = 1#、2# 主机控制柜），cam 镜头名（VIEW 里按要框的东西自动取景，CAM 里是写死的坐标）。
//   - ④ 安装：steps 每一步 show 的东西按时间长出来（anim 登记过的）或直接出现；前面几步的直接摆好。
//   - ⑤ 效果：fx: true 时 LIB.fxT 从 0 开始计时，dur 秒放完（LIB.fxDone），本条的 tick 按 fxT 安排动画；fx.screen 改主机门上屏幕，fx.kw 改功率牌。
//   - ⑥ 配套：calc 是填的数，bom 出清单；row: true 时机房里的主机按台数加减（lib-row.js）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
// 数字（出水 7 → 8 ℃、功率 168 → 151 kW）都是教学示意，不是实测；151 kW 按表里「主机节能 10%」算（plan-fx-table.js，11-16 新表；原来 11-09 旧表 5% 时是 160 kW）。
// ③ 讲解是表里「节能原理」的原话（2026-11-16 用户：③ 先出单项节能率，再演示原理；结果小牌、换算横条在 plan-library.js，进 ③ 就全显示）。
// 两种装法（2026-11-13 用户清单，照第 3、4 条的 ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源装进每台主机自己的控制柜。2026-11-16 用户：原有柜子里的飞奕产品都装在柜子下部
//     （「原有柜子的东西应该会很多的，有位置一般也都是底下了」）——改到柜子下部 I/O 板右边加的一段导轨上（lib-a.js 的 W01 段），镜头用 in1lo / ant1v。
//   方式二 new「新加飞奕箱」：每台主机控制柜旁边各挂一个飞奕标准箱（门上贴飞奕标），箱里 30W开关电源 × 1 + W01P × 1，
//     220V、485 各从自己那台主机控制柜引，箱顶一根 4G 天线；原有主机控制柜里不装我们的东西，只走线。三维件在 a1-box.js。
//     （11-13 下午用户返工：原来两台 W01P 挤在 1# 旁边一个箱子里——「上面都已经标注了一台主机对应一台……注意细节！」「而且没有体现连接线路」）
//   南向通讯 4G；用户交互：飞奕云平台 + 小程序（飞奕的管理平台和小程序，一起交付，⑤ 配套清单最后两行）。
import { mountRow } from "../lib-row.js";
import { loc, B1 } from "./loc-tag.js"; // 牌子先写在哪（11-17 用户：标签描述增加位置指引）
import { mountBoxes } from "./a1-box.js";
import { mountFx1, FX1_T } from "./a1-fx.js";
import { FX_TABLE } from "../plan-fx-table.js";

export const META = { mode: 4, name: "水冷机组 · 单控主机 + 天气预报", products: ["W01P", "30W开关电源"] }; // 30W开关电源：每台主机一个，给 W01P 供电（方式一装在主机控制柜里，方式二装在这台主机的飞奕箱里；11-12、11-13 用户定）

export default function planA1(ctx) {
  const { X, THREE, LIB, item, world, c1, W01, SIG, V, cabBox, ptBox, union, chlBox, sprite, drawWeather, VIEW } = ctx;
  const M = META.mode;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new"; // 方式一「原有柜子里加装」/ 方式二「新加飞奕箱」
  // ---------- 本条自己的三维 ----------
  // 天气卡片：① 今天（原本状态），⑤ 明天（云平台拿到的天气预报）
  const wxToday = sprite(drawWeather("今天 · 室外", "26 ℃", "多云 · 不算热"), 0.8, 0.28);
  SIG.add(wxToday);
  item("wxToday", [M], wxToday);
  const wxTmr = sprite(drawWeather("天气预报 · 明天", "26 ℃", "多云 · 比最热天凉快"), 0.8, 0.28);
  SIG.add(wxTmr);
  item(() => LIB.fx && LIB.fxT > 0.02, [M], wxTmr);
  // 本条的云：A 楼东墙（x = −2）外 2.6 m、室外地坪（3.8 m）上面的半空（2026-11-17 晚照第 2、4 条挪到楼外：11-13 用户「云放在建筑外面，别让客户误以为是加装的」；
  //   11-18 再抬高：原来 3.3 m 比室外地坪还低，从南边看剖面像埋在地下；抬到地坪上面 1.4 m，全局一屏框 B1 机房 + 云还不太空）
  const CLOUD1 = [0.6, 5.2, 0.2];
  const S_DIR = [0.22, 0.2, 1]; // 全局从南边、略偏东、略高看剖面（前墙落下），照第 2 条 a2.js：不隔着楼板看 B1
  // 柜子局部 [x, y, z] → 世界：x → 往北（-z）、z → 往东（+x）
  wxTmr.position.set(...V(c1, [-1.15, 1.0, 1.15])); // 1# 主机控制柜东南上方（云挪到楼外以后它还在这里：它是数据来源，不是加装的东西）
  wxToday.position.set(...V(c1, [-1.3, 0.45, 1.0])); // 往南、往下挪，不和柜顶的「出水 7 ℃」牌叠（11-09 走查 p01-1）
  const row = mountRow(ctx, { modes: [M], inCab: isOld }); // 方式二：复制的主机柜里不放 W01P（W01P 在飞奕箱里）
  const box = mountBoxes(ctx, { M, isNew, fxDown: FX1_T.down, fxHand: FX1_T.hand, fxDownSpeed: FX1_T.downSpeed }); // ③ 下发飞线、485 光点的时间、快慢照 a1-fx.js 的分步演示
  const { FB1, FB2 } = box;
  // ③ 节能效益的分步演示（11-18 照第 2 条改成 6 步）：步骤表、镜头 fx1 / fx1b / fx1p / a1fxwx / fx1ci / fx1cbi / a1fxeff / a1fxeffb / a1fxwide、飞线、牌子、指引、读数滚动都在 a1-fx.js
  // 「B1 · 制冷机房」位置牌（照第 2 条全局里的楼层牌；第 1 条没有客房，楼上不框）：只在 ③ 演示的全局镜头出（④ 远景场景自己有一块「B1 · 制冷机房」，不再加）
  const B1_TAG = [-18.6, 2.9, 1.2];
  item(() => LIB.plan?.mode === M && LIB.stage === 5 && LIB.fx && !!LIB.fxWide, [M], X.tag(world, "B1 · 制冷机房（地下一层）", B1_TAG, "tag tag-floor"));
  const fx1 = mountFx1(ctx, { M, isOld, isNew, wxTmr, CLOUD1, FB1, FB2, path485: box.path485, tip1: box.tip1, S_DIR, B1_TAG });

  // ---------- 镜头（自动取景：box 要框住的东西，dir 从哪个方向看） ----------
  // ① 打开就是这个镜头。11-18 用户：「初始化 默认的角度不行，前面有遮挡物（虽然做了透明处理）」——原来从东边高处（仰角 0.42）往下看，
  //   隔着 1F 楼板（虚化成半透明）；压低到 B1 层高以内看主机和控制柜（仰角 0.16），前面只有落下的东墙
  VIEW.chl1 = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), ptBox(wxToday.position.toArray(), 0.45)), dir: [1, 0.16, 0.3] }); // 往东偏：0.62 时正前方隔着虚化的水泵立管、0.45 时隔着东墙边那根总立管
  VIEW.up1 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), ptBox(CLOUD1, 0.6)), dir: S_DIR }); // ④ 最后「2 处都装好」上云：照第 2 条 b2up 从南边看剖面
  VIEW.up1b = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), cabBox(FB1, 0.55), cabBox(FB2, 0.55), ptBox(CLOUD1, 0.6)), dir: S_DIR }); // 方式二：两个飞奕箱顶的天线都连云
  VIEW.row = row.view;
  // 全局（P.wide）：这一条涉及的地方都在 B1 机房——两台主机和它们的控制柜、云（方式二连两个飞奕箱）。④ 只有第 1 步出（都在机房里，不换地方）
  VIEW.a1wide = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), ...(isNew() ? [cabBox(FB1, 0.4), cabBox(FB2, 0.4)] : []), ptBox(CLOUD1, 0.7)), dir: S_DIR });

  // ---------- ④ 预设与安装（2026-11-17 晚照第 2 条 a2.js：第 1 步总览「要装 2 处」，之后每步开头「第 N 处｜」，最后「2 处都装好」上云） ----------
  // 第 1 步总览：全局一屏（a1inst0：两台主机、两个控制柜，方式二连两个飞奕箱；④ 第 1 步云还没装，不框云），两台主机的两处合一块编号牌（照 a2.js：
  //   一屏里两台主机挨着，两块牌怎么摆都压主机名），挂在 2# 主机控制柜外侧的空白处、比柜顶高一点。牌子文字按装法写
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has("a1ov");
  // 总览牌挂的地方：两台主机控制柜中间的上方（11-18 镜头改成东南高处往下看，原来挂在 2# 柜外侧 3.2 m，跑到画面左上角被方案小卡盖住）
  const OV_AT = (() => { const a = new THREE.Vector3(), b = new THREE.Vector3(); c1.g.getWorldPosition(a); ctx.c2.g.getWorldPosition(b); return [(a.x + b.x) / 2, Math.max(a.y, b.y) + 2.6, (a.z + b.z) / 2]; })();
  {
    item(() => ovOn() && isOld(), [M], X.tag(world, loc(`${B1} · 1#、2# 主机控制柜里面`, "<b>①</b> <b>②</b> 各一套 W01P + 30W开关电源"), OV_AT, "tag tag-main tag-lib tag-note"));
    item(() => ovOn() && isNew(), [M], X.tag(world, loc(`${B1} · 1#、2# 主机旁边的飞奕箱里`, "<b>①</b> <b>②</b> 各一套 W01P + 30W开关电源"), OV_AT, "tag tag-main tag-lib tag-note"));
  }
  // 从东南、高处往下看（11-18 用户：「这一步视角可以再倾斜一些」——原来 S_DIR 从南边低着看，1# 主机控制柜和旁边挂箱的地方被它前面的立管挡住；
  //   控制柜门朝东，从东南高处看两台主机的控制柜和挂箱位都露出来）
  VIEW.a1inst0 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), ...(isNew() ? [cabBox(FB1, 0.35), cabBox(FB2, 0.35)] : []), ptBox(OV_AT, 0.3)), dir: [0.85, 0.75, 0.7], pad: 1.0 });
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 2 处：B1 机房两台主机旁边各挂一个飞奕箱，里面装 W01P；一步步看" : "这一条要装 2 处：B1 机房两台主机的控制柜里各加一套 W01P；一步步看",
    show: ["a1ov"], cam: "a1inst0", doors: [], phase: "先看全局：要装 2 处" });
  // 「第 N 处｜」前缀（全角竖线：plan-library.js 安装进度卡的正则只认全角）；按产品装在哪台主机编号：1# 主机那一处、2# 主机那一处
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` });

  const plan = {
    v2: true,
    wide: "a1wide", // 全局镜头（④ 换地方先看全局、③ 演示的全局段都用这一个；plan-library.js 的 installWide / wideOf，11-17）
    upQuiet: true, // ④ 上云那一步收起主机柜「点击开门」牌（lib-a.js 的 quiet）：首页嵌着时压在云平台图标的字上（11-17 01-1 互查）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: "主机",
    cloudAt: CLOUD1,
    roles: {
      W01P: "接主机控制板 485 口，读运行数据、远程改出水温度；自带 4G 上云。每台主机一个：方式一装在主机自己控制柜的下部，方式二装在这台主机旁边新加的飞奕箱里",
      "30W开关电源": "导轨电源，220V 转 24V，只给同一台主机的 W01P 供电。每台主机一个：方式一装在主机控制柜下部、W01P 旁边，方式二装在这台主机的飞奕箱里",
    },
    // stages 是方式一的（原来那套）；方式二在 ways[1].stages 里按块覆盖
    stages: {
      1: { say: "今天 26 ℃ 不热，出水温度还是常年 7 ℃，冷量供多了。", keys: ["wxToday", "out7", "kw"], doors: [], cam: "chl1", quiet: true },
      2: { say: "主机控制板自带 485 通讯口，W01P 直接接它，不用改主机；控制柜上部装满了，下部留着空位。", keys: ["has485", "w1spot"], doors: ["c1"], cam: "in1" },
      3: { say: "每台主机一套 W01P + 30W开关电源，装在主机自己控制柜的下部。", keys: ["rail1", "w1", "w1w", "ant1", "rail2", "w2", "w2w", "ant2", "rule", "rec"], doors: ["c1", "c2"], cam: "rec1", quiet: true }, // quiet：收起主机名、柜子「点击开门」牌（11-09 走查 p01-3）
      4: { say: "跟着中上方「下一步」一步步装。" },
      5: { say: FX_TABLE[1].why[0], keys: ["kw", "cloud"], doors: [], cam: "fx1", fx: true, quiet: true, hideUplink: true }, // hideUplink：③ 里柜顶 / 飞奕箱天线 → 云的蓝点不跑（照 a2.js），光点只按演示的步走
      6: { say: "点 − / + 改主机台数，机房里的主机跟着加减，清单跟着变。", keys: ["cloud"], doors: ["c1", "c2"], cam: "row", row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    ways: [
      { key: "old", name: "原有柜子里加装", steps: [
        OV_STEP("old"),
        // 11-18 用户：「预设与安装你也没有参照着改」——照第 2 条 a2.js 的 OLD_STEPS：加导轨、卡 W01P + 电源、接电并成一步（原来分两步），这几步的话和第 2 条一字不差
        siteStep(1, { text: "打开 1# 主机控制柜，下部空位卡导轨、挂上 W01P 和 30W开关电源，再接线：原有端子排 220V → 电源 → 24V → W01P", show: ["rail1", "w1"], cam: "in1lo", at: 'B1 机房', doors: ["c1"], phase: "卡装 W01P + 30W开关电源，接电" }),
        siteStep(1, { text: "接 485 线（绿）：W01P 底下 485 端子沿线槽接到主控板 485 口，读主机运行数据、改出水温度", show: ["w1w"], cam: "in1w", at: 'B1 机房', doors: ["c1"], hand: true, phase: "接 485 线" }),
        siteStep(1, { text: "柜顶装 4G 吸盘天线，天线线沿柜壁引到 W01P；通电后 W01P 指示灯亮", show: ["ant1"], cam: "ant1v", at: 'B1 机房', doors: ["c1"], phase: "装 4G 天线，通电" }),
        siteStep(2, { text: "2# 主机同样在控制柜下部装一套：导轨、W01P + 30W开关电源、485 线、4G 天线", show: ["rail2", "w2", "w2w", "ant2"], cam: "in2lo", at: 'B1 机房', doors: ["c1", "c2"], phase: "2# 主机同样一套" }),
        { text: "2 处都装好：两台 W01P 经 4G 连到飞奕云平台，主机出水跟着天气自动调", show: ["cloud"], cam: "up1", at: '楼外 · 飞奕云平台', pt: CLOUD1, doors: ["c1", "c2"], phase: "通电上云" },
      ] },
      { key: "new", name: "新加飞奕箱", steps: [
        OV_STEP("new"),
        siteStep(1, { text: "1# 主机控制柜旁边挂一个飞奕箱，和原有柜子排成一排；一台主机一个，原有柜子里不装我们的东西", show: ["fyb1"], cam: "fybox", at: 'B1 机房', doors: [], phase: "挂飞奕箱" }),
        siteStep(1, { text: "打开飞奕箱，导轨上卡 30W开关电源 × 1 + W01P × 1（这台主机专用）", show: ["fyi1"], cam: "fyin", at: 'B1 机房', doors: ["fy1"], phase: "箱里卡装 30W开关电源 + W01P" }),
        siteStep(1, { text: "接电：220V 从旁边 1# 主机控制柜引进箱底，经 30W开关电源转成 24V 给 W01P 供电", show: ["fyp1"], cam: "fyin", at: 'B1 机房', doors: ["fy1"], phase: "接电 220V → 24V" }),
        // 485 分两步看：主机控制柜的门合页在南边，开着正好挡在飞奕箱前面，柜里、箱里没法一个镜头看全
        siteStep(1, { text: "拉 485 线（绿）：从 1# 主机控制柜主控板的 485 口沿线槽走，穿过侧板进旁边的飞奕箱", show: ["fyw1"], cam: "fy485a", at: 'B1 机房', doors: ["c1"], hand: true, phase: "拉 485 线" }),
        siteStep(1, { text: "箱里绿线接 W01P 底下的 485 端子：W01P 从这里读主机运行数据、改出水温度", show: ["fyv1"], cam: "fyin", at: 'B1 机房', doors: ["fy1"], phase: "箱里接 485 端子" }),
        siteStep(1, { text: "W01P 的天线线从箱顶穿出去，接 4G 吸盘天线；通电后指示灯亮", show: ["fya1"], cam: "fyant", at: 'B1 机房', doors: ["fy1"], phase: "装 4G 天线，通电" }),
        siteStep(2, { text: "2# 主机同样一套：控制柜旁边挂飞奕箱，30W开关电源 + W01P、220V、485 线、4G 天线", show: ["fyb2", "fyi2", "fyp2", "fyw2", "fyv2", "fya2"], cam: "fy2", at: 'B1 机房', doors: ["fy2"], phase: "2# 主机同样一套" }),
        { text: "2 处都装好：两个飞奕箱里的 W01P 经 4G 连到飞奕云平台，主机出水跟着天气自动调", show: ["cloud"], cam: "up1b", at: '楼外 · 飞奕云平台', pt: CLOUD1, doors: [], phase: "通电上云" },
      ], stages: {
        2: { say: "主机控制板自带 485 口，W01P 接它就行，不用改主机；控制柜旁边有位置挂飞奕箱，柜里有 220V 可引。", keys: ["has485", "fyspot"], doors: ["c1"],
          tour: [{ label: "主机 485 口", cam: "in1", hold: 3.2 }, { label: "旁边 · 飞奕箱的位置", cam: "fyspot" }] },
        // 讲解词压成一行：首页嵌着框窄，两行时讲解条变高，三维剩下的地方太小
        3: { say: "每台主机一套：飞奕标准箱 × 1 + 30W开关电源 × 1 + W01P × 1，箱子挂在自己那台主机控制柜旁边。",
          keys: ["fyb1", "fyi1", "fyp1", "fyw1", "fyv1", "fya1", "fyb2", "fyi2", "fyp2", "fyw2", "fyv2", "fya2"], doors: ["fy1", "fy2"], cam: "fyall",
          tour: [{ label: "两台主机 · 各一个飞奕箱", cam: "fyall", hold: 3.6 }, { label: "1# 主机的飞奕箱", cam: "fyrec", hold: 3.6 }, { label: "原有主机控制柜 · 只走线", cam: "fyc1" }] }, // 1# 主机控制柜的门跟着站开关（a1-box.js 的 tick）
        5: { cam: "fx1b" }, // ③ 讲解两种装法一样（表里的节能原理），只换镜头
        6: { say: "点 − / + 改主机台数，每台主机旁边一个飞奕箱（30W开关电源 + W01P），清单跟着变。", doors: [] }, // 11-17 01-1 互查：原句整页折出单独一个「变。」，去掉「机房里的主机跟着加减」
      }, fx: fx1.fxNew },
    ],
    fx: fx1.fx, // ③ 分步演示的步骤表、读数（a1-fx.js；功率 168 → 151 kW、出水 7 → 8 ℃、负荷 60 → 54 %，都按表里主机节能 10%）
    calc: [{ key: "chillers", label: "主机台数", def: 2, min: 1, max: 8 }],
    // 11-12：原来的「开关电源 50W」换成 30W开关电源；11-13：方式二每台主机一个飞奕箱（30W开关电源 + W01P）；11-17 用户问清单里要不要写外箱：改叫「飞奕标准箱（外箱）」（和 3D 牌子、首页清单一致；首页价格键照旧是「标准箱」）；两种装法最后都加飞奕云平台、小程序（一起交付，不是产品库型号）
    bom: (v, way) => [
      ...(way === "new"
        ? [["飞奕标准箱（外箱）", v.chillers, "每台主机一个（箱里装 30W开关电源 + W01P）"], ["30W开关电源", v.chillers, "每台主机一个"], ["W01P", v.chillers, "每台主机一个"]]
        : [["W01P", v.chillers, "每台主机一个"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]]),
      ["飞奕云平台", 1, "飞奕管理平台，一起交付"],
      ["小程序", 1, "飞奕小程序，一起交付"],
    ],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    fx1.tick(dt, mode); // ③ 分步演示（a1-fx.js）
    // 485 通讯光点（方式一 1# 主机）：安装第 3 步线接好以后来回跑（③ 的光点在 a1-fx.js）
    let u = null;
    if (on && isOld() && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      u = k <= 1 ? k : 2 - k;
    }
    if (u !== null) W01[0].hand(u);
    box.tick(dt, mode, { fx, fxT: LIB.fxT }); // 方式二：飞奕箱（不是方式二时它自己收掉）
    row.tick(dt, mode);
  }
  return { plan, tick, region: ["chillers"] };
}
