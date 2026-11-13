// 01 新建项目群控 · 园区（2026-11-05 用户：「太干了，给这六个楼搭一个更好承载的场景，单击楼号，隐藏别的，具体就看当前点击的一个楼的系统，方便做一些简单的演示」）。
// 两件事：
// ① 园区底座：一整块草地（剖开的土层侧面和各楼一致），环路 + 两排楼中间的园区大道、人行道、路灯、行道树、绿篱、停车场、园区标识，
//    停车场停几辆车（car.js，11-06 改成少而细，路上不放开动的车）；人行道上不放走路的人（11-06 用户：「移动的太诡异了」）。11-06 前后排对调：A / B / C 在前、D / E / F 在后。A 楼有地下机房，底座在 A 楼底下挖空（看全景时机房在地下，点进 A 楼才剖开看）。
// ② 点楼号：楼顶上的楼名、左上角的楼号条、右侧园区面板都能点。点进一栋楼后，园区底座和别的楼都藏起来，只剩这栋楼（连同它自己的地基剖面），
//    镜头飞过去；右侧换成这栋楼的演示面板（几个演示按钮 + 实时读数），底部产品卡片只列这栋楼里的产品。B 楼用它原来的「智能传感」面板。
// 每栋楼的东西怎么归楼：建完场景后（以及之后模型加载完补进来的东西），world 下直接挂的物体按包围盒中心落在哪个楼的地块，挪进那栋楼的组。
import { THREE } from "./kit/exhibit-kit.js";
import { M as MAT, block, mat } from "./kit/equipment.js";
import { car } from "./car.js";

// 园区底座范围、A 楼地下室挖空的范围（11-06 用户：「ABC 放到前面来，DEF 放后面」→ 前排 A / B / C 在 z 0 附近，后排 D / E / F 在 z -24 附近）
const LX0 = -34, LX1 = 50, LZ0 = -41, LZ1 = 22;
const HOLE = [-20.19, -2.01, -5.8, 4.8]; // 洞边比 A 楼土层、墙面往里 1 厘米，不同面
// 横路（z）：后路（D / E / F 后面）、园区大道（两排之间）、前路（A / B / C 前面）；竖路（x）：西路、东路，只铺在横路之间
const H_ROADS = [[-37.5, -33.5], [-14.5, -10.0], [9.5, 15.0]];
const V_ROADS = [[-31.5, -27.5], [42.5, 46.5]];
// 人行道（x 范围、z 范围）：每条横路两侧；大道南侧（后排那侧）在停车场入口处断开
const WALKS = [[[LX0 + 0.5, -31.5], [8.2, 9.5]], [[-27.5, 42.5], [8.2, 9.5]], [[-27.5, 42.5], [15.0, 16.3]], [[-27.5, 42.5], [-10.0, -8.7]], [[-27.5, 33.0], [-15.8, -14.5]], [[37.0, 42.5], [-15.8, -14.5]], [[-27.5, 42.5], [-33.5, -32.3]]];
const LOT = [[29.6, 41.8], [-29.0, -15.8]], LOT_GATE = [[33.0, 37.0], [-15.8, -14.5]]; // 停车场（后排东头、F 楼东边），入口从大道进

export function mountCampus(X, { GRADE, home, zone, buildings, bHud, totals, lite = false }) {
  const { world, onFrame, camera } = X;
  const ids = buildings.map((b) => b.id);
  const SPEC = Object.fromEntries(buildings.map((b) => [b.id, b]));

  // ================= ① 园区底座 =================
  const LAND = new THREE.Group();
  LAND.name = "园区底座";
  world.add(LAND);
  // 轻量打开（网址带 lib=N，2026-11-12）：只看 A 楼方案库，园区底座进了 A 楼本来就整个藏掉，不建（草地、路、树、路灯、车）
  if (!lite) {
  // 地面忽闪（11-06 用户：「地面在移动角度的时候会忽闪」）：草地、路面、人行道、标线、停车场一层压一层，原来只差 3～9 毫米，拉远看深度精度不够，转角度时抢着显示。
  // 现在：每层之间至少 1 厘米；底下那层的材质往后推（polygonOffset），重叠处永远是上面那层赢；草地比各楼自己的地块低 3 厘米。
  // 另外 main.js 让镜头近平面跟着距离走（远看精度提高到 1 毫米以内）
  const top = GRADE - 0.03;
  const ground = (c, rough, back) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, polygonOffset: true, polygonOffsetFactor: back, polygonOffsetUnits: back * 2 });
  const LAWN = ground("#b9cc9f", 1, 3), ROAD = ground("#9ba2a6", 0.85, 2), WALK = ground("#dad7cf", 0.9, 2), LOTM = ground("#c2c6c7", 0.9, 2);
  const LINE = ground("#f6f6f2", 0.7, 0), HEDGE = mat("#7fa266", { rough: 0.9 });
  // 草地 + 土层：四块围出 A 楼地下室的洞
  for (const [x0, x1, z0, z1] of [[LX0, HOLE[0], LZ0, LZ1], [HOLE[1], LX1, LZ0, LZ1], [HOLE[0], HOLE[1], LZ0, HOLE[2]], [HOLE[0], HOLE[1], HOLE[3], LZ1]]) {
    block(LAND, [x0, -0.62, z0], [x1, top - 0.11, z1], MAT.soil);
    block(LAND, [x0, top - 0.11, z0], [x1, top, z1], LAWN);
  }
  // 路面：一块块互不重叠的长方形（重叠的地方顶面在同一高度会闪）
  const flat = (m, [x0, x1], [z0, z1], h) => block(LAND, [x0, top, z0], [x1, top + h, z1], m);
  for (const z of H_ROADS) flat(ROAD, [LX0, LX1], z, 0.012);
  const segs = [[LZ0, H_ROADS[0][0]], [H_ROADS[0][1], H_ROADS[1][0]], [H_ROADS[1][1], H_ROADS[2][0]], [H_ROADS[2][1], LZ1]];
  for (const x of V_ROADS) for (const z of segs) flat(ROAD, x, z, 0.012);
  // 中心虚线（比路面高 1 厘米）
  for (const [z0, z1] of H_ROADS) for (let x = LX0 + 1; x < LX1 - 3; x += 5) if (!V_ROADS.some(([a, b]) => x + 2.4 > a - 0.5 && x < b + 0.5)) flat(LINE, [x, x + 2.4], [(z0 + z1) / 2 - 0.06, (z0 + z1) / 2 + 0.06], 0.022);
  for (const [x, z] of WALKS) flat(WALK, x, z, 0.012);
  flat(LOTM, ...LOT, 0.012);
  flat(LOTM, ...LOT_GATE, 0.012);
  for (let x = 30.4; x <= 41.0; x += 2.6) for (const [z0, z1] of [[-28.5, -23.7], [-21.6, -16.8]]) flat(LINE, [x, x + 0.1], [z0, z1], 0.022);
  // 绿篱：前排楼前面、前路北侧（矮，不挡楼的 1F）
  for (const [x0, x1] of [[-27, -21.5], [-1.5, 14.5], [16.5, 27.5]]) block(LAND, [x0, top, 7.0], [x1, top + 0.7, 7.7], HEDGE);
  // 园区标识：前路南边西头一段矮墙
  {
    block(LAND, [-24, top, 18.6], [-14, top + 1.3, 19.4], mat("#e8e6df", { rough: 0.8 }));
    const c = document.createElement("canvas");
    c.width = 1024, c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#e8e6df"; g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#2f4f7a"; g.font = "bold 64px 'PingFang SC','Microsoft YaHei',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("智慧园区 · 中央空调群控示范", 512, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
    m.position.set(-19, top + 0.65, 19.41);
    LAND.add(m);
  }
  // 行道树（实例化，一共两次绘制）：树干 + 树冠，大小、颜色错开
  const TREES = [];
  const row = (x0, x1, z, step) => { for (let x = x0; x <= x1; x += step) TREES.push([x, z]); };
  const col = (x, z0, z1, step) => { for (let z = z0; z <= z1; z += step) TREES.push([x, z]); };
  // 11-06 用户：树太多、花眼 → 楼中间那两排（前排楼和大道之间、大道南边）去掉，外圈拉稀
  row(-30, 47, 17.6, 7); // 前路南边
  row(-30, 47, -39.2, 7); // 后路南边
  col(-33, -39, 20, 8); // 西边
  col(48.6, -39, 20, 8); // 东边
  // 落在路面、人行道、停车场、园区标识上的树去掉
  // 最后几块是楼底座：前排 A / B / C（A 楼西头的土层到 -23.6），后排 D（照 03 尺寸，最大）/ E / F
  const PAVED = [...H_ROADS.map(([z0, z1]) => [LX0, LX1, z0, z1]), ...V_ROADS.map(([x0, x1]) => [x0, x1, LZ0, LZ1]), ...WALKS.map(([[x0, x1], [z0, z1]]) => [x0, x1, z0, z1]), [...LOT[0], LOT[1][0], LOT_GATE[1][1]], [-25.5, -12.5, 18.0, 20.0], [-23.6, 27.2, -5.8, 5.6], [-22.7, -1.5, -31.8, -18.2], [-0.5, 13.5, -29.8, -20.2], [13.2, 28.2, -29.8, -20.2]];
  const onPaved = (x, z) => PAVED.some(([x0, x1, z0, z1]) => x > x0 - 0.6 && x < x1 + 0.6 && z > z0 - 0.6 && z < z1 + 0.6);
  for (let i = TREES.length - 1; i >= 0; i--) if (onPaved(...TREES[i])) TREES.splice(i, 1);
  {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 7), mat("#7a5a3c", { rough: 0.9 }), TREES.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), TREES.length);
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color();
    const GREENS = ["#6f9a55", "#7fa85e", "#5f8c4c", "#86ad68", "#6b9450"];
    TREES.forEach(([x, z], i) => {
      const s = 0.8 + ((i * 37) % 10) / 22;
      trunk.setMatrixAt(i, M4.compose(new THREE.Vector3(x, top + 0.8 * s, z), q, new THREE.Vector3(s, s, s)));
      crown.setMatrixAt(i, M4.compose(new THREE.Vector3(x, top + (1.6 + 1.0) * s, z), q.setFromEuler(new THREE.Euler(0, i, 0)), new THREE.Vector3(s, s * 1.12, s)));
      crown.setColorAt(i, C.set(GREENS[i % GREENS.length]));
      q.identity();
    });
    trunk.castShadow = crown.castShadow = true;
    LAND.add(trunk, crown);
  }
  // 路灯：大道两侧，每 10 米一盏
  {
    const LAMPS = [];
    for (let x = -26; x <= 42; x += 10) LAMPS.push([x, 8.6, 1], ...(x + 5 < 42 ? [[x + 5, 15.9, -1]] : []), [x + 5, -9.1, -1], ...(x < 33 || x > 37 ? [[x, -15.4, 1]] : [])); // 前路、大道两侧
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), mat("#5d646a", { rough: 0.5, metal: 0.5 }), LAMPS.length);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.12, 0.26), new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#ffe9b0", emissiveIntensity: 0.6 }), LAMPS.length);
    const M4 = new THREE.Matrix4();
    LAMPS.forEach(([x, z, s], i) => {
      pole.setMatrixAt(i, M4.makeTranslation(x, top + 2.3, z));
      head.setMatrixAt(i, M4.makeTranslation(x, top + 4.55, z + s * 0.35));
    });
    pole.castShadow = true;
    LAND.add(pole, head);
  }
  // 车（2026-11-06 用户：「减少移动的车，建模可以再细节一些，量少一些」）：car.js 的轿车 / SUV。
  // 停车场停 5 辆（车头朝中间通道，空几个车位）；路上不放开动的车（11-06 用户：把移动的汽车去掉）
  {
    const SLOT = (k) => 31.75 + 2.6 * k; // 车位中心 x
    const PARKED = [[0, 0, "sedan", "#e9ebec"], [1, 0, "suv", "#2f3a46"], [3, 0, "sedan", "#b23a35"], [0, 1, "sedan", "#3c6fb4"], [2, 1, "suv", "#e7e2d6"]];
    for (const [k, rowB, kind, c] of PARKED) {
      const { g } = car(kind, c);
      g.position.set(SLOT(k), top + 0.013, rowB ? -19.2 : -26.1);
      g.rotation.y = rowB ? Math.PI / 2 : -Math.PI / 2; // 车头朝中间通道（z ≈ -22.65）
      LAND.add(g);
    }
  }
  } // if (!lite)
  // ================= ② 每栋楼一个组，点楼号只看这一栋 =================
  const CONT = Object.fromEntries(ids.map((id) => {
    const g = new THREE.Group();
    g.name = `楼 ${id}`;
    world.add(g);
    return [id, g];
  }));
  // 轻量打开只有 A 楼的组：A 楼的东西要是落在别的楼的地块上（完整的 01 里会归到那栋楼、进 A 楼时跟着藏掉），放进这个一直藏着的组，画面和完整的 01 进 A 楼一样
  const REST = new THREE.Group();
  REST.name = "轻量打开 · 别的楼地块（藏着）";
  REST.visible = false;
  if (lite) world.add(REST);
  const SKIP = new Set([LAND, REST, ...Object.values(CONT)]);
  const box3 = new THREE.Box3(), v3 = new THREE.Vector3();
  // world 下直接挂的物体：按包围盒中心（没有几何的按位置）归到所在地块的那栋楼
  const sweep = () => {
    for (const o of [...world.children]) {
      if (SKIP.has(o) || o.userData.campusSkip) continue;
      box3.setFromObject(o);
      if (box3.isEmpty()) o.getWorldPosition(v3);
      else box3.getCenter(v3);
      const id = zone(v3.x, v3.z);
      if (lite && id && !CONT[id]) {
        REST.add(o);
        continue;
      }
      if (!id || !CONT[id]) {
        o.userData.campusSkip = true;
        continue;
      }
      CONT[id].add(o); // 组都在原点、不转，挪过去世界位置不变
    }
  };
  sweep();
  onFrame(() => sweep()); // 模型加载完才补进来的东西（传感器、线等）也归进去

  // 这栋楼的取景：按楼的包围盒，在画面空出来的那块（左上楼号条以下、右侧面板以左、底部面板以上）放满
  function viewFor(id) {
    // 只算看得见的实体：跳过标了 noFrame 的（楼顶上空的「飞奕云」）、雨雪粒子、线
    const b = new THREE.Box3(), bb = new THREE.Box3();
    CONT[id].updateMatrixWorld(true);
    const walk = (o) => {
      if (o.userData.noFrame || (!o.visible && o !== CONT[id])) return;
      if (o.isMesh && !o.isInstancedMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        b.union(bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      }
      o.children.forEach(walk);
    };
    walk(CONT[id]);
    const corners = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) corners.push(new THREE.Vector3(x, y, z));
    const cam = camera.clone();
    const W = innerWidth, H = innerHeight;
    const want = { x0: 70, y0: 170, x1: W - 310, y1: H - 300 };
    const d = new THREE.Vector3(...(SPEC[id].dir ?? [0.42, 0.42, 1])).normalize(); // 楼可以自己指定看的方向（A 楼低一点，看得见各层里面）
    const T = b.getCenter(new THREE.Vector3());
    let D = b.getSize(new THREE.Vector3()).length() * 1.4;
    const f = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
    for (let it = 0; it < 40; it++) {
      cam.position.copy(T).addScaledVector(d, D);
      cam.lookAt(T);
      cam.updateMatrixWorld(true);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const c of corners) {
        const p = c.clone().project(cam);
        const sx = ((p.x + 1) / 2) * W, sy = ((1 - p.y) / 2) * H;
        (x0 = Math.min(x0, sx)), (x1 = Math.max(x1, sx)), (y0 = Math.min(y0, sy)), (y1 = Math.max(y1, sy));
      }
      const s = Math.max((x1 - x0) / (want.x1 - want.x0), (y1 - y0) / (want.y1 - want.y0));
      D *= 1 + (s - 1) * 0.7;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      T.addScaledVector(right, ((((x0 + x1) / 2 - (want.x0 + want.x1) / 2) * D) / f) * 0.7).addScaledVector(up, ((-((y0 + y1) / 2 - (want.y0 + want.y1) / 2) * D) / f) * 0.7);
    }
    return { pos: cam.position.toArray(), target: T.toArray() }; // 每次现算：模型是陆续加载的，包围盒会变
  }
  // 这栋楼里有哪些产品（底部卡片只列这些）
  const productsIn = (id) => {
    const set = new Set();
    for (const [name, list] of Object.entries(X.pieces)) for (const g of list) {
      for (let o = g; o; o = o.parent) if (o === CONT[id]) { set.add(name); break; }
    }
    return set;
  };

  // ---------- 界面：左上楼号条、右侧园区面板 / 单楼演示面板 ----------
  const bar = document.createElement("div");
  bar.className = "campus-bar";
  // 11-06 用户：按钮「不如直接叫做各自的场景名更直观」→ 写场景名（楼名去掉「X 楼 · 」），悬停提示带楼号
  const NAME = (id) => SPEC[id].title.replace(/^. 楼 · /, "");
  bar.innerHTML = `<button type="button" data-go="">园区全景</button>${ids.map((id) => `<button type="button" data-go="${id}" title="${SPEC[id].title}">${NAME(id)}</button>`).join("")}`;
  document.body.appendChild(bar);

  const over = document.createElement("div");
  over.className = "demo-hud campus-hud on";
  over.innerHTML = `<div class="demo-hud-head"><span>园区 · 六栋楼</span><i>点楼号进入</i></div>
    ${buildings.map((b) => `<button type="button" class="campus-bld" data-go="${b.id}"><b>${b.id}</b><span>${NAME(b.id)}<small>${b.short}</small></span></button>`).join("")}
    <div class="demo-hud-card" data-totals></div>`;
  document.body.appendChild(over);

  const one = document.createElement("div");
  one.className = "demo-hud campus-hud";
  document.body.appendChild(one);
  bHud?.classList.remove("on");
  if (bHud) bHud.insertAdjacentHTML("afterbegin", `<button type="button" class="campus-back" data-go="">← 返回园区</button>`);

  let cur = null, ops = [];
  function renderOne(spec) {
    ops = [];
    const btn = ([text, run, on]) => {
      ops.push({ run, on });
      return `<button type="button" data-op="${ops.length - 1}">${text}</button>`;
    };
    one.innerHTML = `<button type="button" class="campus-back" data-go="">← 返回园区</button>
      <div class="demo-hud-head"><span>${spec.title}</span></div>
      <div class="demo-hud-note campus-sys">${spec.sys}</div>
      <div class="demo-hud-ops campus-ops">${spec.ops.map((o) => (Array.isArray(o[0]) ? `<div class="campus-row">${o.map(btn).join("")}</div>` : btn(o))).join("")}</div>
      <div class="demo-hud-card" data-rows></div>`;
  }
  const rowsHtml = (rows) => rows.map(([k, v]) => `<div class="demo-hud-row"><span>${k}</span><span>${v}</span></div>`).join("");

  // instant：不飞，镜头直接到位（网址带 ?b=楼号 直接进这栋楼时用）
  function setFocus(id, { instant = false } = {}) {
    cur = id || null;
    for (const [k, c] of Object.entries(CONT)) c.visible = !cur || k === cur;
    LAND.visible = !cur;
    document.body.classList.toggle("campus-overview", !cur); // 看全景时只留六栋楼的楼名，楼层、设备标签点进楼里再看
    over.classList.toggle("on", !cur);
    bHud?.classList.toggle("on", cur === "B");
    one.classList.toggle("on", !!cur && cur !== "B");
    if (cur && cur !== "B") renderOne(SPEC[cur]);
    bar.querySelectorAll("[data-go]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.go || null) === cur)));
    for (const b of buildings) b.label?.element.classList.toggle("campus-here", b.id === cur);
    X.setCardFilter(cur ? ((set) => (name) => set.has(name))(productsIn(cur)) : null);
    const v = cur ? viewFor(cur) : home;
    acc = 1; // 一进楼面板读数马上刷一次
    if (instant) (camera.position.set(...v.pos), X.controls.target.set(...v.target), X.controls.update());
    else X.flyTo(v.pos, v.target);
  }
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) return setFocus(go.dataset.go);
    const op = e.target.closest("[data-op]");
    if (op && one.contains(op)) ops[Number(op.dataset.op)]?.run();
  });
  // 楼顶的楼名也能点：看全景时「进入 ›」，进了这栋楼后「← 返回园区」
  for (const b of buildings) {
    if (!b.label) continue;
    const el = b.label.element;
    el.classList.add("campus-bldtag");
    el.style.pointerEvents = "auto";
    el.style.cursor = "pointer";
    el.insertAdjacentHTML("beforeend", `<em class="campus-go">进入 ›</em><em class="campus-back-tag">← 返回园区</em>`);
    el.addEventListener("click", (e) => (e.stopPropagation(), setFocus(cur === b.id ? null : b.id)));
  }
  // 「回到默认视角」：进了一栋楼时回到这栋楼的取景
  X.$("[data-reset]")?.addEventListener("click", () => cur && ((v) => X.flyTo(v.pos, v.target))(viewFor(cur)));
  bar.querySelector('[data-go=""]').setAttribute("aria-pressed", "true");
  document.body.classList.add("campus-overview");

  // 面板读数：每秒刷新 4 次
  let acc = 1;
  onFrame((dt, r) => {
    if ((acc += dt) < 0.25) return;
    acc = 0;
    if (!cur) over.querySelector("[data-totals]").innerHTML = rowsHtml(totals(r));
    else if (cur !== "B") {
      const spec = SPEC[cur];
      one.querySelector("[data-rows]").innerHTML = rowsHtml(spec.rows(r));
      one.querySelectorAll("[data-op]").forEach((b) => b.classList.toggle("active", !!ops[Number(b.dataset.op)]?.on?.()));
    }
  });
  // 网址带 ?b=E 直接进 E 楼（等模型加载一会儿再取景）；调试用 window.__campus
  const q = new URLSearchParams(location.search).get("b");
  if (q && CONT[q]) setTimeout(() => setFocus(q, { instant: true }), 1500);
  window.__campus = { setFocus, viewFor };
  return { setFocus, CONT, LAND };
}
