// 方案库 · 卫生热水 › 热回收 · 大投资「增加制冷同时热回收水源热泵」（原文 497 行；原文没写指标、没列设备；备注：免费制冷）。
// 2026-11-12 照 01 的 plans/a9.js、a10.js（大投资换 / 加设备）和 15 号的 plans/ashp.js 写：热回收水源热泵不是飞奕产品，底部产品卡片是空的，
//   画面里演示「B1 运进新机 → 热的一侧接客房容积式换热器 → 冷的一侧接空调冷冻水 → 接电 → 锅炉留作备用」。原文没写节能比例：③ 不出节能计算卡片，只讲「冷是免费的」。
// 两种装法（照 01 第 9、10 条「按接电分两种」，本条没有飞奕产品，都不配开关电源、不贴飞奕标）：
//   方式一 old「接原有配电柜」：锅炉房后墙上客户原有的配电柜有备用回路、容量够，新机接进去。
//   方式二 new「新加配电柜」：原有配电柜旁边先立一个新的配电柜（不是飞奕产品，清单不列，按项目配）→ 从配电室引一路电源 → 新机接新柜。
// 数字（热水 55 ℃、冷水 7 / 12 ℃）都是教学示意，按项目调研选型。
import { block, pipe, mat, cyl, M as MAT } from "../kit/equipment.js";

export const HRHP_META = (seq, mode) => ({ seq, mode, heat: "boiler", name: "热回收 · 增加制冷同时热回收水源热泵", products: [] });

export default function buildHrhp(ctx, meta) {
  const { X, THREE, LIB, world, item, anim, VIEW, box, ptBox, union, GREEN, SITE, LIBFLOW } = ctx;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const M = meta.mode, MS = [M];
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && LIB.plan?.mode === M;
  const stage6 = () => LIB.stage === 6;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const TG = "tag tag-main tag-lib", CORD = "#2b2f33";
  const H = SITE.hrhp, WZ = SITE.wallZ;
  const COLD_S = "#2f7fe0", COLD_R = "#7fb3ee";
  const [cx, cz] = H.at, L = 2.0, W = 0.95, HT = 1.7;

  // ---------- 新机：柜式热回收水源热泵（客户采购，不是飞奕产品），运进来时从前面滑到位 ----------
  const U = new THREE.Group();
  U.userData.lib = MS;
  world.add(U);
  const body = new THREE.Group();
  U.add(body);
  const CASE = mat("#e9edf0", { rough: 0.5, metal: 0.15 }), DARK = mat("#5c6670", { rough: 0.5 });
  block(U, [cx - L / 2 - 0.1, 0, cz - W / 2 - 0.1], [cx + L / 2 + 0.1, 0.12, cz + W / 2 + 0.1], MAT.conc);
  block(body, [cx - L / 2, 0.12, cz - W / 2], [cx + L / 2, 0.12 + HT, cz + W / 2], CASE);
  block(body, [cx - L / 2, 0.12 + HT - 0.08, cz - W / 2], [cx + L / 2, 0.12 + HT, cz + W / 2], mat("#d8322b", { rough: 0.45 })); // 顶上红色带：热的一侧
  block(body, [cx - L / 2, 0.12, cz - W / 2], [cx + L / 2, 0.2, cz + W / 2], mat(COLD_S, { rough: 0.45 })); // 底下蓝色带：冷的一侧
  for (let i = 0; i < 8; i++) block(body, [cx - L / 2 + 0.15, 0.35 + i * 0.08, cz + W / 2], [cx - 0.1, 0.38 + i * 0.08, cz + W / 2 + 0.012], DARK);
  block(body, [cx + 0.35, 0.95, cz + W / 2], [cx + 0.8, 1.35, cz + W / 2 + 0.015], DARK);
  block(body, [cx + 0.39, 1.12, cz + W / 2 + 0.015], [cx + 0.76, 1.31, cz + W / 2 + 0.02], mat("#3ce9ff", { emissive: "#3ce9ff", emissiveIntensity: 0.8 }));
  const tU = X.tag(world, `热回收水源热泵（新加 · 不是飞奕产品）`, [cx, 2.35, cz + 0.3], TG);
  const vis = () => onPlan() && (stage6() || has("unit"));
  item(vis, MS, U, tU);
  anim("unit", MS, (k) => (body.position.z = (1 - ease(k)) * 2.2), 2.4);
  // 热的一侧：机顶 → 客房容积式换热器（和锅炉并联加热罐里的水）；冷的一侧：机顶西头 → 往上穿 B1 顶板去空调冷冻水（各层风盘）
  const hot = new THREE.Group(), cold = new THREE.Group();
  U.add(hot, cold);
  const [tx, ty, tz] = H.tankIn, [rx, ry, rz] = H.tankOut;
  pipe(hot, [[cx + 0.6, 0.12 + HT, cz], [cx + 0.6, 2.55, cz], [tx, 2.55, cz], [tx, 2.55, tz], [tx, ty, tz]], 0.065, SITE.SUP, { circuit: "hrH" });
  pipe(hot, [[rx, ry, rz], [rx, 0.5, rz], [rx, 0.5, cz + 0.2], [cx + 0.95, 0.5, cz + 0.2]], 0.065, SITE.RET, { circuit: "hrH" });
  pipe(cold, [[cx - 0.6, 0.12 + HT, cz], [cx - 0.6, H.top, cz]], 0.065, COLD_S, { circuit: "hrC" });
  pipe(cold, [[cx - 0.85, H.top, cz + 0.2], [cx - 0.85, 0.12 + HT, cz + 0.2]], 0.065, COLD_R, { circuit: "hrC" });
  X.flowing("hrH", () => onPlan() && (stage6() || LIB.fx || has("go")));
  X.flowing("hrC", () => onPlan() && (stage6() || LIB.fx || has("go")));
  item(() => vis() && (stage6() || has("hp")), MS, hot);
  item(() => vis() && (stage6() || has("cp")), MS, cold);
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  const tHot = T(`热的一侧 · 55 ℃ 热水 → 客房容积式换热器`, [(cx + tx) / 2, 2.85, cz], TG);
  const tCold = T(`冷的一侧 · 7 ℃ 冷水 → 酒店空调（免费制冷）`, [cx - 0.7, H.top - 0.35, cz + 0.4], TG);
  item(() => vis() && (stage6() || has("hp")), MS, tHot);
  item(() => vis() && (stage6() || has("cp")), MS, tCold);
  // ② 预留位（地上绿色虚线框）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
  const spots = new THREE.Group();
  spots.userData.lib = MS;
  world.add(spots);
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12, a = cx - L / 2 - 0.1, b = cz - W / 2 - 0.1, w = L + 0.2, d = W + 0.2;
    for (const [x, z, sw, sd] of [[a + u * w, b, 0.1, 0.03], [a + u * w, b + d, 0.1, 0.03], [a, b + u * d, 0.03, 0.07], [a + w, b + u * d, 0.03, 0.07]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), SPOT);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.012, z);
      spots.add(m);
    }
  }
  item(() => has("spot") && !has("unit"), MS, spots);
  const tSpot = T(`<b>预留</b> · 锅炉房里有位置放新机`, [cx, 0.6, cz + 0.5], `${TG} tag-note`);

  // ---------- 配电柜：原有的（一直在）+ 新加的（方式二），都在后墙上 ----------
  const mkCab = (x, name, plate) => { const c = X.cabinet({ at: [x, H.cabY, WZ + 0.13], w: 0.6, h: 0.9, d: 0.25, plate, logo: false, name, near: true }); c.g.userData.lib = MS; return c; };
  const OB = mkCab(H.oldX, "配电柜（客户原有）", ["锅炉房", "配电柜"]);
  const NB = mkCab(H.newX, "配电柜（新加 · 不是飞奕产品）", ["热泵", "配电柜"]);
  item(() => true, MS, OB.g, OB.tag);
  item(() => isNew() && (stage6() || has("nb")), MS, NB.g, NB.tag);
  anim("nb", MS, (k) => (NB.g.position.y = H.cabY + (1 - ease(k)) * 0.6), 1.6);
  for (const [way, x] of [["old", H.oldX], ["new", H.newX]]) {
    const m = pipe(world, [[x, H.cabY, WZ + 0.13], [x, 0.08, WZ + 0.13], [x, 0.08, cz], [cx - L / 2 - 0.05, 0.08, cz], [cx - L / 2 - 0.05, 0.5, cz]], 0.014, CORD);
    m.userData.lib = MS;
    item(() => (stage6() || has("pw")) && (way === "new" ? isNew() : isOld()), MS, m);
  }
  const feed = pipe(world, [[H.newX, H.cabY + 0.9, WZ + 0.13], [H.newX, SITE.trayY, WZ + 0.13], [H.newX, SITE.trayY, SITE.trayZ], [H.newX + 2.0, SITE.trayY, SITE.trayZ]], 0.014, CORD);
  feed.userData.lib = MS;
  item(() => isNew() && (stage6() || has("feed")), MS, feed);
  const tCap = T("", [H.oldX, H.cabY + 1.25, WZ + 0.25], `${TG} tag-note`);
  const tBoil = T("", SITE.heatTagAt, TG);
  const tNote = T("", [cx, 2.95, cz + 0.6], `${TG} tag-note`);
  const tSay = T(`酒店夏天要制冷、一年到头要热水：两边原来各花各的钱`, [cx, 1.2, cz + 0.6], `${TG} tag-warn`);

  // ---------- 镜头 ----------
  const uBox = () => box3([cx - L / 2 - 0.3, 0, cz - W / 2 - 0.3], [cx + L / 2 + 0.3, 2.8, cz + W / 2 + 0.3]);
  const cabBox = () => box3([Math.min(H.oldX, H.newX) - 0.4, H.cabY - 0.1, WZ], [Math.max(H.oldX, H.newX) + 0.4, H.cabY + 1.4, WZ + 0.4]);
  VIEW.hB1 = () => ({ box: box3(...SITE.b1), dir: [0.22, 0.38, 1] });
  VIEW.hU = () => ({ box: uBox(), dir: [0.25, 0.3, 1] });
  VIEW.hPipe = () => ({ box: union(uBox(), box3([tx - 0.4, 0, tz - 0.3], [tx + 0.6, 3.0, cz + 0.5]), box3([cx - 1.2, 1.5, cz - 0.4], [cx - 0.4, H.top, cz + 0.6])), dir: [0.22, 0.3, 1] });
  VIEW.hCab = () => ({ box: union(cabBox(), uBox()), dir: [0.15, 0.3, 1] });
  // 全景（2026-11-17 用户：镜头少动、别来回跑——平时停在一个固定的全景，管路、走线、阀门、传感器都在全景里看；只有箱子 / 柜子里面才聚焦，看完拉回全景）：新机、两头的管子、配电柜、锅炉都框进来
  VIEW.hAll = () => ({ box: union(VIEW.hPipe().box, cabBox(), box3(...SITE.heatBox.boiler)), dir: [0.22, 0.3, 1] });
  VIEW.hBoil = () => ({ box: box3(...SITE.heatBox.boiler), dir: [0.25, 0.3, 1] });

  const tail = [
    { text: "锅炉不拆：留作备用（新机检修、热水用得特别多的时候再开）", show: ["aux"], cam: "hAll" },
    { text: "试运行：新机一边给酒店空调供冷水，一边把热量回收给客房热水 → 冷是「免费」的", show: ["go"], cam: "hAll" },
  ];
  const pipes = [
    { text: "热的一侧接管：新机热水出口 → 客房容积式换热器（和锅炉并联，一起加热罐里的水）", show: ["hp"], cam: "hAll" },
    { text: "冷的一侧接管：新机冷水出口 → 往上接酒店空调的冷冻水管（各层风机盘管）", show: ["cp"], cam: "hAll" },
  ];
  const plan = {
    v2: true, mode: M, heat: "boiler", item: "热水",
    home: "hAll", pano: ["hAll", "hB1"], // 镜头规则见 plan-library.js 的 fly
    cloudAt: SITE.cloudAt, roles: {},
    stages: {
      1: { say: "客房热水全靠燃气锅炉烧；酒店夏天另外开空调制冷，制冷时把热量排到室外——一边买燃气烧热水，一边花电把热量扔掉。", keys: ["before"], doors: [], cam: "hB1", quiet: true, tour: [{ label: "锅炉房", cam: "hB1", hold: 3.2 }, { label: "燃气锅炉", cam: "hBoil" }] },
      2: { keys: ["spot"], doors: [], cam: "hU", quiet: true },
      3: { say: "锅炉房加一台「制冷同时热回收」的水源热泵（不是飞奕产品，按项目调研选型）：冷的一侧给空调供冷水，热的一侧把热量回收给客房热水。", keys: ["unit", "hp", "cp", "pw", "nb", "feed", "aux"], doors: [], cam: "hPipe", quiet: true, tour: [{ label: "新机 · 热水和冷水两头", cam: "hPipe", hold: 3.4 }, { label: "锅炉留作备用", cam: "hBoil" }] },
      4: { say: "跟着「下一步」一步步装。", quiet: true },
      5: { keys: [], doors: [], cam: "hAll", fx: true, quiet: true },
      6: { keys: [], doors: [], cam: "hU", quiet: true },
    },
    ways: [
      { key: "old", name: "接原有配电柜",
        stages: {
          2: { say: "锅炉房里有位置放新机；后墙上客户原有的配电柜还有备用回路、容量够。", keys: ["spot", "cap"], tour: [{ label: "锅炉房 · 预留位", cam: "hU", hold: 3.2 }, { label: "原有配电柜 · 容量够", cam: "hCab" }] },
          5: { say: "空调要的冷水由新机出，回收的热量加热客房热水 → 冷是「免费」的，锅炉平时不用烧。", tour: [{ label: "热水、冷水一起出", say: "新机一边给酒店空调出冷水，一边把回收的热量送进客房热水罐：冷是「免费」的", cam: "hAll", hold: 4.5 }, { label: "锅炉停下来", say: "客房热水够用，燃气锅炉停下来留作备用：平时不用烧燃气", cam: "hAll" }] },
          6: { say: "点 − / + 改热回收水源热泵台数（按调研的冷、热负荷配），清单跟着变（画面画 1 台）。" },
        },
        steps: [{ text: "把新机运进锅炉房，落在预留的位置上（按调研的冷负荷、热水负荷选型）", show: ["unit"], cam: "hAll" }, ...pipes, { text: "接电：新机电源线接到原有配电柜的备用回路（容量够，不另加柜子）", show: ["pw"], cam: "hCab" }, ...tail],
        fx: { text: "新机一边出冷水给空调、一边把热量回收给客房热水，锅炉平时不用烧", dur: 9.8 } },
      { key: "new", name: "新加配电柜",
        stages: {
          2: { say: "锅炉房里有位置放新机；原有配电柜容量不够，旁边后墙上有位置立一个新的配电柜，电源从配电室引。", keys: ["spot", "cap"], tour: [{ label: "锅炉房 · 预留位", cam: "hU", hold: 3.2 }, { label: "原有配电柜 · 旁边有位置", cam: "hCab" }] },
          5: { say: "空调要的冷水由新机出，回收的热量加热客房热水 → 冷是「免费」的，锅炉平时不用烧。", tour: [{ label: "热水、冷水一起出", say: "新机一边给酒店空调出冷水，一边把回收的热量送进客房热水罐：冷是「免费」的", cam: "hAll", hold: 4.5 }, { label: "锅炉停下来", say: "客房热水够用，燃气锅炉停下来留作备用：平时不用烧燃气", cam: "hAll" }] },
          6: { say: "点 − / + 改热回收水源热泵台数（按调研的冷、热负荷配），清单跟着变（画面画 1 台）；新加的配电柜不是飞奕产品，按项目配。" },
        },
        // 2026-11-17：先在全景里放新机、接管，再到配电柜那儿连着做立柜、引电源、接电（镜头只动两次）
        steps: [{ text: "把新机运进锅炉房，落在预留的位置上（按调研的冷负荷、热水负荷选型）", show: ["unit"], cam: "hAll" }, ...pipes,
          { text: "原有配电柜旁边立一个新的配电柜（不是飞奕产品，不贴飞奕标，按项目配）", show: ["nb"], cam: "hCab" }, { text: "从配电室沿桥架引一路电源到新配电柜", show: ["feed"], cam: "hCab" },
          { text: "接电：新机电源线接到新配电柜", show: ["pw"], cam: "hCab" }, ...tail],
        fx: { text: "新机一边出冷水给空调、一边把热量回收给客房热水，锅炉平时不用烧", dur: 9.8 } },
    ],
    fx: { text: "", dur: 9.8 },
    calc: [{ key: "units", label: "热回收水源热泵台数", def: 1, min: 1, max: 10, cam: "hU" }],
    bom: (v, way) => [["热回收水源热泵（不是飞奕产品）", v.units, `按调研的冷负荷、热水负荷配（免费制冷）；锅炉留作备用；${way === "new" ? "电源接新加的配电柜（配电柜按项目配）" : "电源接原有配电柜的备用回路"}`]],
  };

  function tick(dt, mode) {
    const on = onPlan() && mode === M, st = LIB.stage, fx = on && LIB.fx, t = fx ? LIB.fxT : 0;
    const boilerOff = on && (stage6() || (fx && t > 7.6) || (st === 4 && has("go")));
    LIBFLOW.boilerOff = boilerOff;
    hide(tBoil, !(on && (st === 1 || fx || (st === 3 && tourI() === 1) || (st === 4 && LIB.anim.has("aux")))));
    if (on) setH(tBoil, boilerOff || (st === 3 && tourI() === 1) || (st === 4 && LIB.anim.has("aux")) ? `燃气热水锅炉 · <b>留作备用</b> · 平时不烧` : `燃气热水锅炉 · <b>一直烧着</b>`);
    hide(tSay, !(on && st === 1));
    hide(tSpot, !(on && st === 2 && tourI() === 0));
    hide(tCap, !(on && st === 2 && tourI() === 1));
    if (on) setH(tCap, isOld() ? `<b>已有：</b>配电柜 · 有备用回路 · 容量够` : `原有配电柜容量不够 · <b>旁边立一个新柜子</b>`);
    hide(tNote, !(on && fx && t > 8.2)); // ⑤ 时间线（2026-11-13 用户嫌快，4.6 → 9.8 秒；每行字至少停 2 秒）：管路站停 4.5 秒；锅炉站 5.6 到位，「一直烧着」停 2 秒、7.6 锅炉停，8.2 出结论
    if (on) setH(tNote, `冷是「免费」的：制冷排掉的热量回收来烧热水 · 锅炉平时不用烧`);
    OB.tag.userData.pieceVis = NB.tag.userData.pieceVis = !on || st === 1;
  }
  return { plans: { [meta.seq]: plan }, regions: { [meta.seq]: [box(...SITE.b1[0], ...SITE.b1[1])] }, tick };
}
