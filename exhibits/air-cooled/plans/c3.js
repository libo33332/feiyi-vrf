// 方案库 · 风冷热泵 · 小投资 · 第 3 条「本地风盘温控器更换4G」（原文第 98 行，10%*20%：F18G 每个原温控器一个）。网址 ?lib=3，方案号 9。
// 照 01 的 plans/a6.js 写（画面为主 v2，两种装法：11-12 大脑定照 01 第 6 条做两种）。原文只有 F18G 一样，不加别的产品；F18G 接原来的 220V，不配开关电源。
// 作用的原有设备：1F、2F 客房的风机盘管和墙上原来的普通温控器（lib-ac.js 的 OLDT）。换温控器那一套（拆旧、接线、F18G、明装盒、线槽、盲板）在 plans/stat-kit.js，第 6 条也用。
// 故事：① 1F 客人拧到 16 ℃ 高速、2F 今天没人住风盘也一直开着，工程部看不到也管不了 →
//   ④ 预设：墙上已有 86 盒和原来的线（方式二：旁边墙面留着装明装盒的位置）；再一步步换：1F、2F 各一遍 → 上云 →
//   ② 每个原温控器换一个 F18G → ③ 平台看到每间房 → 橙线下发：1F 设定 16 → 26 ℃、风速自动；2F 空房远程关风盘 → 风盘少开、少开高速 →
//   ⑤ 填原温控器数，三层客房换好几间（多于 3 间写「另有」）。
// 数字（16 → 26 ℃、风盘用电约省 10%）都是教学示意，不是实测。
import { mountStats } from "./stat-kit.js";

export const META = { mode: 9, name: "风冷热泵 · 本地风盘温控器更换4G", products: ["F18G"] };

export default function planC3(ctx) {
  const { X, LIB, item, world, FLOORS, SIG, VIEW, ptBox, union, box3, TX, TY, WZ, TG } = ctx;
  const M = META.mode;
  let plan = null;
  const S = mountStats(ctx, { M, floors: [0, 1], way: () => LIB.way, rowKey: "stats" });
  const { XB } = S;
  const CLOUD3 = [0.4, FLOORS[1] + 2.0, 2.6]; // 云平台：2F 客房前面、靠近天花的半空
  const tour0 = () => !(LIB.fx && (LIB.tourI ?? 0) > 0); // ③ 巡看走到近景以后，云平台的牌子收起
  item(() => LIB.fx && LIB.fxT > 0.5 && tour0(), [M], X.tag(SIG, "平台上看到每间房：开没开、设了多少度", [CLOUD3[0], CLOUD3[1] + 1.0, CLOUD3[2]], TG));
  item(() => LIB.fx && LIB.fxT > 1.3 && tour0(), [M], X.tag(SIG, "远程下发：1F 设定改 <b>26 ℃ · 风速自动</b>；2F 空房 <b>关风盘</b>", [CLOUD3[0], CLOUD3[1] + 0.6, CLOUD3[2]], `${TG} tag-cmd`));
  item(() => LIB.fx && LIB.fxT > 2.8 && LIB.tourI === 2, [M], X.tag(world, "风盘已停 · 空房不再白开", [-1.5, FLOORS[1] + 2.25, -4.1], `${TG} tag-cmd`));
  const moreStats = X.tag(world, "", [-0.6, FLOORS[0] - 0.5, -3.6], `${TG} tag-warn`);

  // ---------- 镜头 ----------
  const S_DIR = [0.25, 0.18, 1];
  const roomsBox = (n = 2) => box3([-5.0, FLOORS[0] + 0.3, WZ], [-0.8, FLOORS[n - 1] + 2.95, -2.6]); // 客房：床、温控器、风盘
  // 近景都从西边（画面左边）略斜着看：东边是风盘，送风流线正好横在温控器前面
  const near = (fi, { l = 0.22, r = 0.22, up = 0.22, dn = 0.18 } = {}) => ({ box: box3([TX - l, FLOORS[fi] + TY - dn, WZ], [TX + r, FLOORS[fi] + TY + up, WZ + 0.15]), dir: [-0.25, 0.1, 1] });
  const wireView = (fi) => ({ box: box3([TX - 0.12, FLOORS[fi] + TY - 0.12, WZ], [TX + 0.12, FLOORS[fi] + TY + 0.2, WZ + 0.2]), dir: [0.85, 0.18, 0.62] });
  const nearN = (fi, { l = 0.2, r = 0.22, up = 0.22, dn = 0.2 } = {}) => ({ box: box3([XB - l, FLOORS[fi] + TY - dn, WZ], [TX + r, FLOORS[fi] + TY + up, WZ + 0.15]), dir: [-0.25, 0.1, 1] });
  const sideN = (fi, front = 0.08) => ({ box: box3([XB - 0.11, FLOORS[fi] + TY - 0.14, WZ], [TX + 0.09, FLOORS[fi] + TY + 0.19, WZ + front]), dir: [0.85, 0.18, 0.62] });
  VIEW.s3rooms = () => ({ box: roomsBox(2), dir: S_DIR });
  VIEW.s3th1 = () => near(0);
  VIEW.s3th2 = () => near(1);
  VIEW.s3has = () => near(0, { r: 0.85 }); // ② 1F 温控器 + 右边的说明牌
  VIEW.s3rec = () => near(0, { r: 0.85, up: 0.26 }); // ③ 1F F18G + 右边的说明牌、头上的配套牌
  VIEW.s3wire1 = () => wireView(0);
  VIEW.s3wire2 = () => wireView(1);
  VIEW.s3up = () => ({ box: union(roomsBox(2), ptBox(CLOUD3, 0.7)), dir: S_DIR });
  VIEW.s3fx2 = () => ({ box: box3([-4.9, FLOORS[1] + 0.3, WZ], [-0.95, FLOORS[1] + 2.95, -3.2]), dir: [-0.15, 0.15, 1] }); // ③ 2F：整间空房 + 温控器 + 头顶的风盘（风盘停了，送风没了）
  VIEW.s3nSpot = () => nearN(0, { l: 0.3, r: 0.85, up: 0.24, dn: 0.22 });
  VIEW.s3nRec = () => nearN(0, { l: 0.3, r: 0.85, up: 0.26, dn: 0.24 });
  VIEW.s3nTh1 = () => nearN(0);
  VIEW.s3nTh2 = () => nearN(1);
  VIEW.s3nBox1 = () => sideN(0);
  VIEW.s3nBox2 = () => sideN(1);
  VIEW.s3nWire1 = () => sideN(0, 0.24);
  VIEW.s3nWire2 = () => sideN(1, 0.24);
  VIEW.s3nFx2 = VIEW.s3fx2;
  const CLOUD6 = [1.0, FLOORS[2] + 2.6, 2.4]; // ⑤：3F 前面、靠近屋面的半空
  VIEW.s3row = () => ({ box: union(roomsBox(3), ptBox(CLOUD6, 0.6)), dir: [0.3, 0.2, 1] });

  const ALL = ["sr1", "sw1", "sf1", "sr2", "sw2", "sf2"];
  const ALLN = ["sr1", "sb1", "st1", "sw1", "sf1", "sr2", "sb2", "st2", "sw2", "sf2"];
  const cloudStep = { text: "上云：两台 F18G 自带 4G，连到飞奕云平台", show: ["cloud", "f18rule"], cam: "s3up", doors: [] };
  const tour5 = (th, fx2) => [{ label: "平台 → 客房", cam: "s3up", hold: 3.4 }, { label: "1F 改成 26 ℃", cam: th, hold: 2.2 }, { label: "2F 风盘关掉", cam: fx2 }];
  plan = {
    v2: true,
    mode: M,
    item: "风盘",
    cloudAt: CLOUD3,
    cloudTour0: true, // ③ 巡看走到近景以后云平台收起（不挤在温控器旁边）
    roles: { F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改。方式一装回原来的 86 盒，方式二装在旁边新加的飞奕明装盒上" },
    stages: {
      1: { say: "客房用的是普通温控器，不联网：1F 客人拧到 16 ℃ 高速、2F 空房风盘也开着，工程部看不到也管不了。", keys: ["feel", "nosee"], doors: [], cam: "s3rooms", quiet: true,
        tour: [{ label: "两间客房", cam: "s3rooms", hold: 3.4 }, { label: "1F 普通温控器", cam: "s3th1" }] },
      2: { keys: ["has86"], doors: [], cam: "s3has", quiet: true },
      3: { keys: [], doors: [], cam: "s3rec", quiet: true },
      4: { say: "", quiet: true, cloudScale: 1.4 },
      5: { say: "平台看到每间房 → 远程改设定、关空房风盘 → 风盘少开、少开高速。", keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "s3up", fx: true, quiet: true, cloudScale: 1.4 },
      6: { keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "s3row", statRow: true, quiet: true, cloudAt: CLOUD6, cloudScale: 1.4 },
    },
    ways: [
      {
        key: "old",
        name: "原有 86 盒里换装",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）：F18G 直接换上去、自带 4G，不用布线。" },
          3: { say: "每个原温控器换一个 F18G，装在原来的位置。", keys: [...ALL, "f18rule", "f18rec"], tour: [{ label: "1F · F18G", cam: "s3rec", hold: 3.6 }, { label: "两间客房", cam: "s3rooms" }] },
          5: { tour: tour5("s3th1", "s3fx2") },
          6: { say: "填原温控器数，三层客房里换好的跟着加减，清单跟着变。" },
        },
        steps: [
          { text: "1F 客房：先关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s3th1", doors: [] },
          { text: "原来的线接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（不用另外布线）", show: ["sw1"], cam: "s3wire1", doors: [] },
          { text: "F18G 推进原来的 86 盒、拧好螺丝，通电，屏幕亮（先沿用原来的设定）", show: ["sf1"], cam: "s3th1", doors: [] },
          { text: "2F 客房同样：关电，拆下原来的温控器", show: ["sr2"], cam: "s3th2", doors: [] },
          { text: "原来的线接到 F18G", show: ["sw2"], cam: "s3wire2", doors: [] },
          { text: "F18G 装进 86 盒、通电（每个原温控器换一个）", show: ["sf2"], cam: "s3th2", doors: [] },
          cloudStep,
        ],
      },
      {
        key: "new",
        name: "新装明装盒",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）；旁边墙面留着装飞奕明装盒的位置：原 86 盒不动，线引到明装盒。", keys: ["has86", "nSpot86"], cam: "s3nSpot" },
          3: { say: "每个原温控器换一个 F18G，装在旁边新加的飞奕明装盒上；原来的 86 盒盖盲板，线经一小段明装线槽引过去。明装盒是辅材，每台另配一个。", keys: [...ALLN, "f18rule", "f18rec"], cam: "s3nRec", tour: [{ label: "1F · F18G 装在明装盒上", cam: "s3nRec", hold: 3.8 }, { label: "两间客房", cam: "s3rooms" }] },
          5: { tour: tour5("s3nTh1", "s3nFx2") },
          6: { say: "填原温控器数，三层客房里换好的跟着加减，清单跟着变；方式二每台另配一个明装盒（辅材，不进清单）。" },
        },
        steps: [
          { text: "1F 客房：先关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s3nTh1", doors: [] },
          { text: "旁边墙面的预留位先装一个空的飞奕明装底盒（辅材，侧面贴飞奕标）", show: ["sb1"], cam: "s3nBox1", doors: [] },
          { text: "装一小段明装线槽，把原来的线从 86 盒引到明装盒；原来的 86 盒盖上盲板", show: ["st1"], cam: "s3nBox1", doors: [] },
          { text: "原来的线接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（接原来的 220V，不另配电源）", show: ["sw1"], cam: "s3nWire1", doors: [] },
          { text: "F18G 装到明装盒上、拧好螺丝，通电，屏幕亮（先沿用原来的设定）", show: ["sf1"], cam: "s3nTh1", doors: [] },
          { text: "2F 客房同样：关电，拆下原来的温控器", show: ["sr2"], cam: "s3nTh2", doors: [] },
          { text: "旁边墙面装空的明装底盒，明装线槽把原来的线引过去，原 86 盒盖上盲板", show: ["sb2", "st2"], cam: "s3nBox2", doors: [] },
          { text: "原来的线接到 F18G", show: ["sw2"], cam: "s3nWire2", doors: [] },
          { text: "F18G 装到明装盒上、通电（每个原温控器换一个，每台另配一个明装盒）", show: ["sf2"], cam: "s3nTh2", doors: [] },
          cloudStep,
        ],
      },
    ],
    fx: { text: "平台看到 1F 设了 16 ℃ 高速、2F 空房风盘还开着 → 远程把 1F 改成 26 ℃ · 风速自动，2F 关掉风盘", dur: 3.6 },
    calc: [{ key: "stats", label: "原温控器数", def: 2, min: 1, max: 40, cam: "s3row" }],
    // 清单只有 F18G：明装盒（方式二每台另配一个）、盲板、线槽是辅材，不进清单；F18G 接原来的 220V，不配开关电源
    bom: (v, way) => [["F18G", v.stats, way === "new" ? "每个原温控器一个（装在新加的明装盒上）" : "每个原温控器一个（装回原来的 86 盒）"]],
  };

  // ---------- 每帧 ----------
  let lastFx = 0;
  function tick(dt, mode) {
    const on = LIB.open && mode === M, fx = on && LIB.fx, t = LIB.fxT;
    if (fx && t < lastFx - 0.5) window.__lib?.tourGo?.(0);
    lastFx = fx ? t : 0;
    S.tick(dt, mode, { after: fx && t > 2.8, upOn: !fx || t < 1.3 });
    const n = Math.round(LIB.qty?.stats ?? 2), extra = on && LIB.stage === 6 && n > 3;
    moreStats.userData.hidden = !extra;
    if (extra) {
      const h = `另有 <b>${n - 3}</b> 个原温控器（画面只有 3 层客房，清单照填的数）`;
      if (moreStats.element.innerHTML !== h) moreStats.element.innerHTML = h;
    }
  }
  return { plan, tick, region: ["rooms"] };
}
