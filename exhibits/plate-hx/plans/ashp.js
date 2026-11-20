// 方案库 · 供暖 › 锅炉 · 大投资「锅炉更换为风冷热泵」（原文 364 行，35%*100%；原文没列设备；备注：配电容量、安装位置够的话优先更换；调研之前是否超配，按需求配置；
//   原锅炉至少留一组辅热；同步增加机房群控）。2026-11-12 照 01 的 plans/a9.js、a10.js（大投资换设备）写：风冷热泵不是飞奕产品，底部产品卡片是空的，
//   画面里演示「屋面加新机 → 接管 → 接电 → 锅炉留作辅热」。
// 两种装法（照 01 第 9、10 条「按接电分两种」，本条没有飞奕产品，都不配开关电源、不贴飞奕标）：
//   方式一 old「接原有配电箱」：屋面客户原有的配电箱（给原来那台空气源热泵供电的）有备用回路、容量够，新机接进去。
//   方式二 new「新加配电箱」：原有配电箱旁边先立一个新的配电箱（不是飞奕产品，清单不列，按项目配）→ 从 B1 配电室引一路电源 → 新机接新箱。
// 数字（2 台、每台 45 kW、供暖约省 35%）都是教学示意，按项目调研选型。
import { block, pipe, mat, cyl, M as MAT, airCooledModule } from "../kit/equipment.js";

export const ASHP_META = (seq, mode) => ({ seq, mode, heat: "boiler", name: "锅炉 · 锅炉更换为风冷热泵", products: [] });

export default function buildAshp(ctx, meta) {
  const { X, THREE, LIB, world, item, anim, SIG, VIEW, box, ptBox, union, GREEN, SITE, LIBFLOW } = ctx;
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
  const R = SITE.roof, RY = R.y, OLD = R.ashp, MAXU = 3;
  const UNIT = { L: 2.6, W: 1.3, H: 2.0 };

  // ---------- 屋面：新风冷热泵（最多画 3 台），吊装时从上面落下来 ----------
  const UNITS = R.unitsAt.slice(0, MAXU).map(([cx, cz], i) => {
    const key = `u${i + 1}`, g = new THREE.Group();
    g.userData.lib = MS;
    world.add(g);
    block(g, [cx - 1.5, RY, cz - 0.85], [cx + 1.5, RY + 0.06, cz + 0.85], MAT.conc); // 基础
    const body = new THREE.Group();
    g.add(body);
    const u = airCooledModule(body, [cx, RY + 0.22, cz], UNIT);
    const sp = u.ports.sup, rp = u.ports.ret, os = OLD.ports.sup, or = OLD.ports.ret;
    const pipes = new THREE.Group();
    g.add(pipes);
    pipe(pipes, [sp, [sp[0], sp[1], -0.2], [os[0], os[1], -0.2]], 0.065, SITE.H_S);
    pipe(pipes, [[or[0], or[1], 0.0], [rp[0], rp[1], 0.0], rp], 0.065, SITE.H_R);
    const tag = X.tag(world, `新风冷热泵 ${i + 1}#（高效 · 不是飞奕产品）`, [cx, RY + 2.75, cz], TG);
    const vis = () => onPlan() && (stage6() ? i < Math.min(MAXU, LIB.qty?.units ?? 2) : i < 2 && has(key));
    item(vis, MS, g, tag);
    item(() => vis() && (stage6() || has("pp")), MS, pipes);
    anim(key, MS, (k) => (body.position.y = (1 - ease(k)) * 3.2), 2.2);
    return { g, u, tag, key, cx, cz };
  });
  // ② 预留位（绿色虚线框）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
  const spots = new THREE.Group();
  spots.userData.lib = MS;
  world.add(spots);
  for (const [cx, cz] of R.unitsAt.slice(0, 2)) for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12;
    for (const [x, z, w, d] of [[cx - 1.5 + u * 3, cz - 0.85, 0.12, 0.03], [cx - 1.5 + u * 3, cz + 0.85, 0.12, 0.03], [cx - 1.5, cz - 0.85 + u * 1.7, 0.03, 0.07], [cx + 1.5, cz - 0.85 + u * 1.7, 0.03, 0.07]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), SPOT);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, RY + 0.012, z);
      spots.add(m);
    }
  }
  item(() => has("spot") && !has("u1"), MS, spots);

  // ---------- 屋面配电箱：原有的（一直在）+ 新加的（方式二） ----------
  const [bx, bz] = R.boxAt;
  const mkBox = (x, name, plate) => {
    const c = X.cabinet({ at: [x, RY + 0.5, bz], w: 0.6, h: 0.9, d: 0.25, plate, logo: false, name, near: true, stand: 0.5 });
    c.g.userData.lib = MS;
    return c;
  };
  const OB = mkBox(bx, "屋面配电箱（客户原有）", ["屋面", "配电箱"]);
  const NB = mkBox(bx - 0.8, "配电箱（新加 · 不是飞奕产品）", ["热泵", "配电箱"]);
  item(() => true, MS, OB.g, OB.tag);
  item(() => isNew() && (stage6() || has("nb")), MS, NB.g, NB.tag);
  anim("nb", MS, (k) => (NB.g.position.y = RY + 0.5 + (1 - ease(k)) * 0.6), 1.6);
  // 电源线（深色）：箱子 → 每台新机；方式二 再从 B1 引一路电源上来到新箱
  const cables = { old: [], new: [] };
  for (const [way, x] of [["old", bx], ["new", bx - 0.8]]) for (const [i, U] of UNITS.entries()) {
    const m = pipe(world, [[x, RY + 1.42, bz], [x, RY + 1.6, bz], [x, RY + 1.6, bz + 0.3 + i * 0.05], [U.cx + 1.2, RY + 1.6, bz + 0.3 + i * 0.05], [U.cx + 1.2, RY + 1.6, U.cz - 0.6], [U.cx + 1.2, RY + 1.0, U.cz - 0.6]], 0.012, CORD);
    m.userData.lib = MS;
    item(() => (stage6() ? i < Math.min(MAXU, LIB.qty?.units ?? 2) : i < 2 && has("pw")) && (way === "new" ? isNew() : isOld()), MS, m);
  }
  const feed = pipe(world, [[bx - 0.8, RY + 0.5, bz], [bx - 0.8, RY + 0.1, bz], [bx - 0.8, RY + 0.1, bz - 0.2], [R.feedX, RY + 0.1, bz - 0.2], [R.feedX, RY - 0.4, bz - 0.2]], 0.014, CORD);
  feed.userData.lib = MS;
  item(() => isNew() && (stage6() || has("feed")), MS, feed);

  // ---------- 牌子 ----------
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  const tBoil = T("", SITE.heatTagAt, TG);
  const tOld = T("", [OLD.g.position.x, RY + 2.75, OLD.g.position.z ?? -1.4], TG);
  const tSpot = T(`<b>预留</b> · 屋面有位置放新机`, [R.unitsAt[0][0], RY + 1.2, R.unitsAt[0][1]], `${TG} tag-note`);
  const tCap = T("", [bx, RY + 2.2, bz + 0.2], `${TG} tag-note`);
  const tNote = T("", [R.unitsAt[0][0] - 1.2, RY + 3.4, 0.4], `${TG} tag-note`);
  const tSurvey = T(`先调研：原来的锅炉是否超配 → <b>按实际需求配新机</b>`, [R.unitsAt[1][0], RY + 3.3, R.unitsAt[1][1]], `${TG} tag-warn`);

  // ---------- 镜头 ----------
  const roofBox = () => box3([R.unitsAt[1][0] - 1.8, RY, -2.9], [OLD.g.position.x + 1.6, RY + 3.0, 0.6]);
  const boxBox = () => box3([bx - 1.2, RY, bz - 0.3], [bx + 0.4, RY + 1.6, bz + 0.4]);
  VIEW.aAll = () => ({ box: union(roofBox(), box3(...SITE.heatBox.boiler)), dir: [0.22, 0.32, 1] });
  VIEW.aRoof = () => ({ box: roofBox(), dir: [0.2, 0.45, 1] });
  VIEW.aBox = () => ({ box: boxBox(), dir: [0.15, 0.2, 1] });
  VIEW.aBoil = () => ({ box: box3(...SITE.heatBox.boiler), dir: [0.25, 0.3, 1] });
  VIEW.aU = (i) => ({ box: box3([R.unitsAt[i][0] - 1.6, RY, R.unitsAt[i][1] - 1.0], [R.unitsAt[i][0] + 1.6, RY + 3.2, R.unitsAt[i][1] + 1.0]), dir: [0.2, 0.4, 1] });
  VIEW.aU1 = () => VIEW.aU(0);
  VIEW.aU2 = () => VIEW.aU(1);

  const hoist = [
    // 2026-11-17 用户：镜头少动、别来回跑——平时停在一个固定的全景，管路、走线、阀门、传感器都在全景里看；只有箱子 / 柜子里面才聚焦，看完拉回全景：吊装、接管都在屋面的远景里看（aRoof），配电箱接电才聚焦（aBox），锅炉、试运行看全景（aAll）
    { text: "汽车吊把 1# 新风冷热泵吊上屋面，落在预留的基础上（按调研的实际负荷选型，不按原来锅炉的大小）", show: ["u1"], cam: "aRoof" },
    { text: "2# 同样吊装就位", show: ["u2"], cam: "aRoof" },
    { text: "接管：新机的供、回水接到屋面原有的供暖供回水管上（和原来那台空气源热泵并在一起）", show: ["pp"], cam: "aRoof" },
  ];
  const tail = [
    { text: "B1 的燃气锅炉不拆：至少留一组做辅热，平时关着，特别冷的时候再开", show: ["aux"], cam: "aAll" },
    { text: "试运行：新机接替锅炉主供；同步增加机房群控（另一条方案「机房群控系统」），按室外温度、房间温度统一调", show: ["go"], cam: "aAll" },
  ];
  const plan = {
    v2: true, mode: M, heat: "boiler", item: "供暖",
    home: "aAll", pano: ["aAll", "aRoof"], // 镜头规则见 plan-library.js 的 fly
    cloudAt: SITE.cloudAt,
    roles: {},
    stages: {
      1: { say: "燃气锅炉一直烧着主供热（屋面那台空气源热泵只是辅助）：烧燃气贵、效率低。", keys: ["before"], doors: [], cam: "aAll", quiet: true, tour: [{ label: "锅炉和屋面", cam: "aAll", hold: 3.2 }, { label: "燃气锅炉", cam: "aBoil" }] },
      2: { keys: ["spot"], doors: [], cam: "aRoof", quiet: true },
      3: { say: "屋面加 2 台高效风冷热泵（不是飞奕产品，按调研的实际负荷配）接替锅炉主供；原锅炉至少留一组辅热；同步增加机房群控。", keys: ["u1", "u2", "pp", "pw", "nb", "feed", "aux"], doors: [], cam: "aRoof", quiet: true, tour: [{ label: "屋面 · 新风冷热泵", cam: "aRoof", hold: 3.2 }, { label: "锅炉留作辅热", cam: "aBoil" }] },
      4: { say: "跟着「下一步」一步步装。", quiet: true },
      5: { keys: [], doors: [], cam: "aAll", fx: true, quiet: true },
      6: { keys: [], doors: [], cam: "aRoof", quiet: true },
    },
    ways: [
      { key: "old", name: "接原有配电箱",
        stages: {
          2: { say: "屋面有位置放新机；原有的屋面配电箱（给原来那台空气源热泵供电）还有备用回路、配电容量够（原文：配电容量、安装位置够的话优先更换）。", keys: ["spot", "cap"], tour: [{ label: "屋面 · 预留位", cam: "aRoof", hold: 3.2 }, { label: "原有配电箱 · 容量够", cam: "aBox" }] },
          5: { say: "风冷热泵接替锅炉主供，锅炉平时关着留作辅热 → 不烧燃气了，供暖约省 35%。", tour: [{ label: "锅炉停下来", say: "燃气锅炉停下来，平时关着留作辅热：不再烧燃气", cam: "aAll", hold: 5.2 }, { label: "新风冷热泵接替", say: "屋面的新风冷热泵接替主供：用电不烧气、效率高 → 供暖约省 35%", cam: "aRoof" }] },
          6: { say: "点 − / + 改风冷热泵台数（按调研的实际负荷配），屋面的新机跟着加减（最多画 3 台），清单跟着变。" },
        },
        steps: [...hoist, { text: "接电：新机的电源线接到原有屋面配电箱的备用回路（配电容量够，不用另加箱子）", show: ["pw"], cam: "aBox" }, ...tail],
        fx: { text: "锅炉停下来留作辅热，风冷热泵接替主供，不烧燃气了", dur: 8.2 } },
      { key: "new", name: "新加配电箱",
        stages: {
          2: { say: "屋面有位置放新机；原有的屋面配电箱容量不够，旁边有位置立一个新的配电箱，电源从 B1 配电室引上来。", keys: ["spot", "cap"], tour: [{ label: "屋面 · 预留位", cam: "aRoof", hold: 3.2 }, { label: "原有配电箱 · 旁边有位置", cam: "aBox" }] },
          5: { say: "风冷热泵接替锅炉主供，锅炉平时关着留作辅热 → 不烧燃气了，供暖约省 35%。", tour: [{ label: "锅炉停下来", say: "燃气锅炉停下来，平时关着留作辅热：不再烧燃气", cam: "aAll", hold: 5.2 }, { label: "新风冷热泵接替", say: "屋面的新风冷热泵接替主供：用电不烧气、效率高 → 供暖约省 35%", cam: "aRoof" }] },
          6: { say: "点 − / + 改风冷热泵台数（按调研的实际负荷配），屋面的新机跟着加减（最多画 3 台），清单跟着变；新加的配电箱不是飞奕产品，按项目配。" },
        },
        steps: [{ text: "原有配电箱旁边立一个新的配电箱（不是飞奕产品，不贴飞奕标，按项目配）", show: ["nb"], cam: "aBox" }, ...hoist,
          { text: "从 B1 配电室引一路电源上屋面，接到新配电箱", show: ["feed"], cam: "aBox" },
          { text: "接电：新机的电源线接到新配电箱", show: ["pw"], cam: "aBox" }, ...tail],
        fx: { text: "锅炉停下来留作辅热，风冷热泵接替主供，不烧燃气了", dur: 8.2 } },
    ],
    fx: { text: "", dur: 8.2 },
    calc: [{ key: "units", label: "风冷热泵台数", def: 2, min: 1, max: 20, cam: "aRoof" }],
    bom: (v, way) => [["风冷热泵（高效，不是飞奕产品）", v.units, `按调研的实际负荷配（先看原来是否超配）；原锅炉至少留一组辅热；同步增加机房群控；${way === "new" ? "电源接新加的配电箱（配电箱按项目配）" : "电源接原有屋面配电箱的备用回路"}`]],
  };

  let TT = 0;
  function tick(dt, mode) {
    const on = onPlan() && mode === M, st = LIB.stage, fx = on && LIB.fx, t = fx ? LIB.fxT : 0;
    TT += dt;
    const boilerOff = on && (stage6() || (fx && t > 3.1) || (st === 4 && has("aux") && has("go")));
    LIBFLOW.boilerOff = boilerOff;
    // 新机风扇：试运行 / 节能效益 / 配套数量里转
    const run = on && (fx || stage6() || has("go"));
    for (const U of UNITS) U.u.rotors?.forEach((r) => (r.rotation.y += (run ? 9 : 0) * dt));
    hide(tBoil, !(on && (st === 1 || fx || (st === 3 && tourI() === 1) || (st === 4 && LIB.anim.has("aux")))));
    if (on) setH(tBoil, boilerOff || (st === 3 && tourI() === 1) ? `燃气锅炉 · <b>留一组辅热</b> · 平时关着` : `燃气锅炉 · <b>一直烧着</b> · 主供热`);
    hide(tOld, !(on && st === 1));
    if (on) setH(tOld, `原有空气源热泵 · 只是辅助`);
    hide(tSpot, !(on && st === 2 && tourI() === 0));
    hide(tCap, !(on && st === 2 && tourI() === 1));
    if (on) setH(tCap, isOld() ? `<b>已有：</b>屋面配电箱 · 有备用回路 · 容量够` : `原有配电箱容量不够 · <b>旁边立一个新箱子</b>`);
    hide(tSurvey, !(on && (st === 2 || (st === 4 && LIB.anim.has("u1")))));
    hide(tNote, !(on && fx && t > 6.5)); // ⑤ 时间线（2026-11-13 用户嫌快，4.6 → 8.2 秒；每行字至少停 2 秒）：锅炉站停 5.2 秒，镜头 1.1 到位，「一直烧着」停 2 秒、3.1 锅炉停，「留一组辅热」再停 2.1 秒；屋面站 6.3 到位，6.5 出结论
    if (on) setH(tNote, `锅炉 → 风冷热泵：不烧燃气了 · 供暖约省 <b>35%</b>`);
    OB.tag.userData.pieceVis = NB.tag.userData.pieceVis = !on || st === 1;
  }
  return { plans: { [meta.seq]: plan }, regions: { [meta.seq]: [box(...SITE.b1[0], ...SITE.b1[1]), box(R.unitsAt[1][0] - 2, RY - 0.1, -3.05, OLD.g.position.x + 2, RY + 3.5, 1.0)] }, tick };
}
