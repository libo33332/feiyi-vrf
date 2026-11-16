// 本场景自己的一份场景框架（方案面板、产品装卸、控制柜、点击聚焦、图例、送风流线）。
// 只属于这个场景，可以随意改，不影响其他场景。三维底层、产品造型、数据仍然共用：../../../src/、../../../data/。
// 场景展品的公共框架：舞台、方案面板、产品装卸动画、控制柜（开关门）、点击聚焦、读数、送风流线。
// 每个展品只写自己的楼体、设备布置和控制模型（model.mjs），其余都交给这里。
// 产品件（piece）用矩阵里的写法命名（"W01G"、"4G温湿度"、"变频器"……），方案切换时按 mode.products 装上 / 拿走。
// 用法和约定见 CLAUDE.md「写场景速查」。
import { THREE, COLORS, mat, createStage, box, block, cyl, label, flow, PIPES, runLook, circuit } from "../../../src/scene-kit.js";
import { buildCabinetInterior, cabinetLights } from "./cabinet-interior.js";
import { PRODUCTS, ROLES } from "../../../src/product-models.js";
import BUYERS from "../../../data/buyers.json";
import SCENARIOS from "../../../data/scenarios.json";
const BUYER_LABELS = { A: "工程总包", B: "节能分包", C: "渠道商", D: "机电厂家", E: "官方售后", F: "工程人员" };

// 方案清单统一从矩阵数据（data/scenarios.json）读：方案名、卖给谁、用到的产品。场景里不要再手写一份，
// 否则首页和场景页会各说各的。方案的控制规则写在场景 main.js 的注释或 solve() 里。
export function modesOf(sceneName) {
  const scenario = SCENARIOS.find((s) => s.name === sceneName);
  if (!scenario) throw new Error(`data/scenarios.json 里没有场景「${sceneName}」，名字要和矩阵一字不差`);
  return scenario.solutions.map((s, i) => ({ id: i + 1, name: s.name, targets: [...(s.targets ?? [])], products: [...s.products] }));
}

// 图例颜色：管线颜色和这里一致（见 kit/equipment.js 的 SUP / RET / COOL_S / COOL_R / REFRIG / CABLE）。
// 场景特有的图例不用改这里，直接在 legend 里写 ["名称", "#颜色"]。
const LEGEND = {
  供水: "#2f7fe0",
  回水: "#ef8a26",
  冷冻水供水: "#2f7fe0",
  冷冻水回水: "#ef8a26",
  热水供水: "#2f7fe0",
  热水回水: "#ef8a26",
  地暖供水: "#2f7fe0",
  地暖回水: "#ef8a26",
  冷却水: "#1fb5a8",
  冷却回水: "#7a5af0",
  冷媒管: "#b87333",
  送风: "#a9cdf5",
  冷凝水: "#c9ced2",
  排水管: "#aeb4b8",
  通讯线: "#2b2f33",
};
import logoUrl from "../../../src/assets/feiyi-logo.svg";
import { SCENES } from "../../../src/scenes.js";

export { THREE, COLORS, mat, box, block, cyl, label, flow };

// views：每个方案一个默认镜头 { 1: { pos, target }, 2: {...} }；给了就在切方案时把镜头飞过去，「回到默认视角」也回到当前方案的镜头
// localProducts：本场景自带、公共产品库（data/products.json）里还没有的型号 { 型号: { name, role, thumb, build } }——卡片缩略图、点击说明、造型都从这里取，
//   不进 PRODUCTS、不链产品详情页（11-05 曾用它放 W03；11-09 起用产品库的 W03G，11-16 换成产品库的 W01P，现在没有用到）
// roles：本场景对某个型号的点击说明，盖过产品库里的 role（产品库的说明是通用的，场景里要讲它在这里干什么）{ 型号: "说明" }
export function createExhibit({ modes, state, solve, view, views = null, inputs = [], baseline = null, baselineLabel = "比方案 01", legend = [], localProducts = {}, roles = {} }) {
  const host = document.querySelector(".stage");
  const stage = createStage(host);
  const { renderer, labels, scene, camera, controls } = stage;
  const home = () => (camera.position.set(...view.pos), controls.target.set(...view.target), controls.update());
  home();

  const world = new THREE.Group();
  scene.add(world);
  const pieces = {};
  const screens = {};
  const tickers = [];
  const renderHooks = []; // 主画面画完之后再画的东西（例如画中画放大窗）：(renderer, scene, dt) => {}
  const LOOKS = [];
  const FLOWS = [];
  // 支路水流：flowing(支路名, (result, state) => 是否有水流)
  const flowing = (name, fn) => FLOWS.push([circuit(name), fn]);
  // 设备运行状态外观：running(设备组, (result, state) => 是否运行, { on: 运行色 })
  const running = (g, fn, opts) => LOOKS.push([runLook(g, opts), fn]);
  const CABINETS = [];
  const FOCUS = [];
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // 标签：里面的 <b data-screen="key"> 会登记成读数位，solve 返回的 screens[key] 自动写进去
  const tag = (parent, text, at, cls = "tag tag-product") => {
    const object = label(parent, text, at, cls);
    object.element.querySelectorAll("[data-screen]").forEach((el) => (screens[el.dataset.screen] ??= []).push(el));
    return object;
  };

  const piece = (name, parent = world) => {
    (pieces[name] ??= []).push(null);
    const group = new THREE.Group();
    parent.add(group);
    pieces[name][pieces[name].length - 1] = group;
    return group;
  };

  // 一个产品的 3D 模型（毫米建模），按 scale 倍放大展示
  const product = (id, scale = 1) => {
    const p = PRODUCTS.find((item) => item.id === id) ?? localProducts[id];
    const g = p.build();
    g.scale.setScalar(0.001 * scale);
    return g;
  };

  // ---------- 点击聚焦 ----------
  let flight = null;
  controls.addEventListener("start", () => (flight = null)); // 用户一拖动 / 滚轮，镜头动画立刻让出控制权
  // flyTo：场景代码自己调的镜头动画（例如安装演示拉近到电控盒）
  const flyTo = (pos, target, done) => (flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: new THREE.Vector3(...pos), toTarget: new THREE.Vector3(...target), done });
  function focusOn(entry, { done, skipAction = false } = {}) {
    const bounds = new THREE.Box3().setFromObject(entry.root);
    const centre = bounds.getCenter(new THREE.Vector3());
    centre.y += entry.lift;
    const size = bounds.getSize(new THREE.Vector3()).length();
    const dist = entry.dist ?? Math.max(0.6, size * 1.6);
    flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: centre.clone().add(entry.dir.clone().multiplyScalar(dist)), toTarget: centre, done };
    if (!skipAction) entry.action?.();
  }
  function focusable(root, { dir = [0.4, 0.35, 1], dist, lift = 0, action, tag: t } = {}) {
    const entry = { root, dir: new THREE.Vector3(...dir).normalize(), dist, lift, action };
    root.userData.focus = entry;
    FOCUS.push(entry);
    if (t) {
      t.element.style.pointerEvents = "auto";
      t.element.style.cursor = "pointer";
      t.element.addEventListener("click", () => focusOn(entry));
    }
    return entry;
  }
  const ray = new THREE.Raycaster();
  let downAt = null;
  renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    for (const hit of ray.intersectObjects(FOCUS.map((f) => f.root), true)) {
      let node = hit.object;
      let shown = true;
      while (node && !node.userData.focus) (shown &&= node.visible), (node = node.parent);
      for (let up = node; up && shown; up = up.parent) shown &&= up.visible; // 藏起来的东西点不到（照 10：演示前两章电箱、W01P 还没装）
      if (node && shown) return node.userData.focus.toggleOnly ? node.userData.focus.action() : focusOn(node.userData.focus);
    }
  });

  // ---------- 控制柜（照外滩源项目的群控控制柜） ----------
  let logoImage = null;
  const logoWaiting = [];
  {
    const image = new Image();
    image.onload = () => ((logoImage = image), logoWaiting.splice(0).forEach((draw) => draw()));
    image.src = logoUrl;
  }
  function doorDecal(plate) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 860;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const draw = () => {
      const g = canvas.getContext("2d");
      g.clearRect(0, 0, canvas.width, canvas.height);
      const round = (x, y, w, h, r) => (g.beginPath(), g.roundRect(x, y, w, h, r));
      g.fillStyle = "#f4f6f8"; round(18, 24, 300, 150, 10); g.fill();
      g.fillStyle = "#e8762b"; g.fillRect(18, 140, 300, 12);
      g.fillStyle = "#1f3f93"; g.fillRect(18, 152, 300, 16);
      g.fillStyle = "#1f3f93"; g.font = 'bold 44px "PingFang SC","Microsoft YaHei",sans-serif'; g.textBaseline = "middle";
      g.fillText(plate[0], 40, 60); g.fillText(plate[1], 40, 108);
      g.fillStyle = "#f4f6f8"; round(18, 200, 280, 170, 26); g.fill();
      if (logoImage) g.drawImage(logoImage, 34, 225, 248, 132);
      const cx = 300, top = 430, side = 290, h = (side * Math.sqrt(3)) / 2;
      const tri = (inset, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(cx, top + inset * 1.6); g.lineTo(cx + side / 2 - inset * 1.4, top + h - inset * 0.8); g.lineTo(cx - side / 2 + inset * 1.4, top + h - inset * 0.8); g.closePath(); g.fill(); };
      tri(0, "#f2d21b"); tri(12, "#1c1c1c"); tri(22, "#f2d21b");
      g.fillStyle = "#d8261c"; g.beginPath();
      [[cx - 6, top + 70], [cx + 22, top + 70], [cx + 8, top + 118], [cx + 24, top + 118], [cx - 4, top + 176], [cx - 2, top + 132], [cx - 16, top + 132]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.closePath(); g.fill();
      g.fillStyle = "#1c1c1c"; g.textAlign = "center";
      g.font = 'bold 40px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillText("有电危险", cx, top + 196);
      g.font = "bold 15px sans-serif"; g.fillText("DANGER! ELECTRIC", cx, top + 226);
      g.textAlign = "start";
      texture.needsUpdate = true;
    };
    draw();
    if (!logoImage) logoWaiting.push(draw);
    return texture;
  }
  const M_STEEL = mat(COLORS.steel, { rough: 0.45, metal: 0.4 });
  // 柜子局部坐标：宽 x、高 y（底面 0）、深 z（柜门朝 +z）；inside 是安装板，器件装在它上面
  function cabinet({ at, rotY = 0, w = 0.8, h = 1.0, d = 0.3, stand = 0, plate = ["机房群控", "系统控制柜"], rails = [], name = "控制柜", parent = world, near = false, tagY = 0, fly = false, interior = null }) {
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.y = rotY;
    parent.add(g);
    const shell = mat("#c9cdcf", { rough: 0.5, metal: 0.1 });
    if (stand) for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-d / 2 + 0.04, d / 2 - 0.04]) box(g, [0.04, stand, 0.04], [x, -stand / 2, z], M_STEEL);
    block(g, [-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + 0.02], shell);
    block(g, [-w / 2, 0, -d / 2], [-w / 2 + 0.02, h, d / 2], shell);
    block(g, [w / 2 - 0.02, 0, -d / 2], [w / 2, h, d / 2], shell);
    block(g, [-w / 2, 0, -d / 2], [w / 2, 0.02, d / 2], shell);
    block(g, [-w / 2 - 0.02, h - 0.02, -d / 2 - 0.02], [w / 2 + 0.02, h + 0.02, d / 2 + 0.03], shell);
    // interior：外滩源柜内布置的键名（安装板、导轨、线槽、器件、接线都由 cabinet-interior.js 生成），否则画一块空安装板
    if (interior) {
      const inner = buildCabinetInterior([w, h, d], interior);
      inner.position.y = h / 2;
      g.add(inner);
    } else block(g, [-w / 2 + 0.03, 0.03, -d / 2 + 0.02], [w / 2 - 0.03, h - 0.03, -d / 2 + 0.03], mat("#eef0ee"));
    const inside = new THREE.Group();
    inside.position.set(0, 0, -d / 2 + 0.03);
    g.add(inside);
    for (const y of rails) block(inside, [-w / 2 + 0.06, y, 0], [w / 2 - 0.06, y + 0.03, 0.012], M_STEEL); // 导轨
    const pivot = new THREE.Group();
    pivot.position.set(-w / 2, 0, d / 2);
    g.add(pivot);
    block(pivot, [0.002, 0.004, 0], [w - 0.002, h - 0.004, 0.02], mat("#d3d6d8", { rough: 0.5, metal: 0.1 }));
    const decalW = w * 0.62;
    const decalH = Math.min((decalW * 860) / 512, h * 0.78);
    const decal = new THREE.Mesh(new THREE.PlaneGeometry((decalH * 512) / 860, decalH), new THREE.MeshStandardMaterial({ map: doorDecal(plate), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    decal.position.set(w * 0.42, h - 0.04 - decalH / 2, 0.0205);
    pivot.add(decal);
    block(pivot, [w * 0.92, h * 0.45, 0.02], [w * 0.92 + 0.02, h * 0.45 + 0.07, 0.04], mat("#5a6066", { rough: 0.4 }));
    for (const px of [w * 0.38, w * 0.65]) cyl(pivot, 0.03, 0.025, [px, h * 0.1, 0.032], mat("#9ea4a8", { rough: 0.4, metal: 0.3 }), { axis: "z", segments: 20 });
    cyl(pivot, 0.022, 0.02, [w * 0.38, h * 0.1, 0.05], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 1.6 }), { axis: "z", segments: 20 });
    cyl(pivot, 0.021, 0.02, [w * 0.65, h * 0.1, 0.05], mat("#e0372b", { rough: 0.4 }), { axis: "z", segments: 20 });
    const t = tag(g, `${name}<span class="hint-open">点击开门</span>`, [0, h + 0.18 + tagY, 0], near ? "tag tag-cabinet tag-near" : "tag tag-cabinet"); // near：拉近了才显示（柜子多的场景）
    const record = { g, inside, pivot, w, h, d, open: false, t: 0, tag: t, products: new Set() };
    CABINETS.push(record);
    // 点柜子（柜门、柜体或标签）直接开 / 关门；fly：开门时镜头拉到柜门正前方，否则镜头不动
    // 镜头取景照外滩源（按两边镜头视角之比折算距离）：柜门向左开，镜头对着柜内略偏右，整柜（含开着的门）入画；小箱子拉近些
    const framing = () => {
      g.updateMatrixWorld(true);
      const small = w < 0.6;
      const toTarget = g.localToWorld(new THREE.Vector3(small ? 0.05 : 0.12, h / 2, 0));
      const toPos = g.localToWorld(new THREE.Vector3(small ? 0.12 : 0.3, h / 2 + h * 0.1, d / 2 + Math.max(small ? 0.95 : 2.1, h * 1.45) * Math.tan(THREE.MathUtils.degToRad(20)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
      flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos, toTarget };
    };
    const open = () => (toggle(record), fly && record.open && framing());
    const entry = focusable(g, { dir: [Math.sin(rotY), 0.22, Math.cos(rotY)], dist: Math.max(1.4, Math.max(w, h) * 1.7), action: open });
    entry.toggleOnly = true;
    t.element.style.pointerEvents = "auto";
    t.element.style.cursor = "pointer";
    t.element.addEventListener("click", open);
    return record;
  }
  function toggle(record, open = !record.open) {
    record.open = open;
    record.tag.element.querySelector(".hint-open").textContent = open ? "点击关门" : "点击开门";
  }
  // 柜里装一个产品：放大 scale 倍、挂标签；name 是矩阵写法，也是装卸的件名
  function din(cab, name, [x, y], { scale = 3, text, labelAt = [0, 0.32, 0.2], id = name } = {}) {
    const g = piece(name, cab.inside);
    g.position.set(x, y, 0.012);
    g.userData.lift = 0.12;
    g.userData.cabinet = cab;
    cab.products.add(name);
    g.add(product(id, scale));
    g.userData.label = tag(g, text ?? `${name}`, labelAt);
    return g;
  }

  // ---------- 送风流线：从风口出来先往下、再向前散开，越远越淡 ----------
  const airTime = { value: 0 };
  // r：流线管子半径（09 号散流器用 0.03，远看也看得见）
  function airFlow([x, y, z], { width = 0.9, dir = [0, 0, 1], drop = 1.4, count = 9, color = [0.3, 0.58, 0.93], r = 0.012 } = {}) {
    const d = new THREE.Vector3(...dir).normalize();
    const side = new THREE.Vector3(-d.z, 0, d.x);
    const lines = [];
    for (let i = 0; i < count; i++) {
      const s = i / (count - 1) - 0.5;
      const spread = 0.25 + Math.random() * 0.15;
      const dr = drop * (0.9 + Math.random() * 0.3);
      const at = (k, down, fwd) => new THREE.Vector3(x, y, z).add(side.clone().multiplyScalar(s * width * k)).add(new THREE.Vector3(0, -down, 0)).add(d.clone().multiplyScalar(fwd));
      const curve = new THREE.CatmullRomCurve3([at(1, 0, 0), at(1.02, dr * 0.35, 0.04), at(1.1, dr * 0.72, 0.35 + spread * 0.5), at(1.25, dr, 1.0 + spread * 1.6)]);
      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: airTime, uOn: { value: 0 }, uPhase: { value: Math.random() }, uColor: { value: new THREE.Vector3(...color) } },
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform float uTime; uniform float uOn; uniform float uPhase; uniform vec3 uColor; varying vec2 vUv;
          void main(){
            float u = vUv.x;
            float head = fract(u * 1.6 - uTime * 0.55 + uPhase);
            float streak = smoothstep(0.0, 0.55, head) * (1.0 - smoothstep(0.55, 0.62, head));
            float ends = smoothstep(0.0, 0.04, u) * pow(1.0 - u, 1.6);
            gl_FragColor = vec4(mix(uColor, vec3(1.0), streak * 0.3), uOn * ends * (0.32 + 0.68 * streak)); // 09 号：亮头只往白里提一点、底色更实，远看颜色分得清
          }`,
      });
      world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 6, false), material));
      lines.push(material);
    }
    let level = 0;
    // on：true / false，或 0～1 的强弱（例如除湿时低风给 0.45）；rgb：给了就换送风颜色（降温蓝、加温橙），每帧可以传
    return (dt, on, rgb) => {
      level += ((typeof on === "number" ? on : on ? 1 : 0) - level) * (1 - Math.exp(-dt / 0.5));
      for (const m of lines) {
        m.uniforms.uOn.value = level;
        if (rgb) m.uniforms.uColor.value.set(rgb[0], rgb[1], rgb[2]);
      }
    };
  }

  // ---------- 点产品卡片：镜头转过去但保持总览距离，产品闪两下，弹出作用说明 ----------
  let pulse = null;
  let callout = null;
  function spotlight(name, g) {
    const cab = g.userData.cabinet;
    if (cab) toggle(cab, true);
    const bounds = new THREE.Box3().setFromObject(g);
    const centre = bounds.getCenter(new THREE.Vector3());
    // 方向：柜里的产品从柜门正面看，其余沿用当前视角方向；距离：柜内产品拉到整个柜子刚好占满画面；柜外设备按自身大小拉近
    let dir = camera.position.clone().sub(controls.target).normalize();
    if (cab) {
      const face = new THREE.Vector3(0, 0, 1).applyQuaternion(cab.g.getWorldQuaternion(new THREE.Quaternion()));
      dir = face.setY(0.12).normalize();
    }
    // 09（2026-11-06）：镜头往上抬一点、按产品高度拉远，产品上方弹出的说明框也要整个入画（原来 FQ12 这种高的产品，说明框跑出画面顶上）
    const size = bounds.getSize(new THREE.Vector3()), lift = new THREE.Vector3(0, (bounds.max.y + 0.12 - centre.y) * 0.55, 0);
    const dist = cab ? Math.max(1.6, cab.h * 1.6, size.y * 4.2) : Math.max(2.6, size.length() * 6);
    flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: centre.clone().add(lift).add(dir.multiplyScalar(dist)), toTarget: centre.clone().add(lift), done: () => startPulse(name, g) };
  }
  function endPulse() {
    for (const { o, orig, copy } of pulse.swaps) (o.material = orig), copy.forEach((m) => m.dispose());
    pulse = null;
  }
  function startPulse(name, g) {
    if (pulse) endPulse();
    const bounds = new THREE.Box3().setFromObject(g);
    // 只让产品自己的网格发光：把它用到的材质换成可调自发光的副本，闪完再换回去
    const swaps = [];
    g.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const orig = o.material;
      const copy = [].concat(orig).map((m) => {
        const c = m.clone();
        // 不会自发光的材质（MeshBasicMaterial，例如 4G 温湿度上贴的读数屏）不闪：硬加 emissive 会让 three.js 报错，整个画面卡住（09 号 2026-11-06 查到）
        if (!c.emissive) return c;
        c.emissive.set("#ff8a1f");
        c.emissiveIntensity = 0;
        return c;
      });
      o.material = Array.isArray(orig) ? copy : copy[0];
      swaps.push({ o, orig, copy });
    });
    pulse = { swaps, t: 0 };
    closeCallout();
    // 说明标签盖住了柜子的“控制柜”标签，先把它藏起来
    const cab = g.userData.cabinet;
    if (cab) cab.tag.userData.hidden = true;
    const p = PRODUCTS.find((x) => x.id === name) ?? localProducts[name];
    callout = label(scene, `<button type="button" class="co-x" aria-label="关闭">×</button><b>${p?.third ? p.name : name}</b>${p && !p.third ? ` · ${p.name}` : ""}<br>${roles[name] ?? ROLES[name] ?? localProducts[name]?.role ?? ""}`, [(bounds.min.x + bounds.max.x) / 2, bounds.max.y + 0.12, (bounds.min.z + bounds.max.z) / 2], "tag tag-callout");
    callout.element.style.pointerEvents = "auto";
    callout.userData.cab = cab;
    callout.element.querySelector(".co-x").addEventListener("click", closeCallout);
  }
  function closeCallout() {
    if (!callout) return;
    if (callout.userData.cab) callout.userData.cab.tag.userData.hidden = false;
    callout.removeFromParent();
    callout = null;
  }

  // ---------- 方案面板 ----------
  const st = { mode: 1, ...state };
  // 底部面板会挡住画面下半部分：把画面中心往上挪半个面板高，场景始终落在面板上方
  const thumb = new URLSearchParams(location.search).has("thumb");
  if (thumb) document.body.classList.add("is-thumb");
  const offsetView = () => {
    const panel = thumb ? null : document.querySelector("[data-panel]");
    const w = host.clientWidth, h = host.clientHeight;
    const shift = panel ? (panel.getBoundingClientRect().height + 16) / 2 : 0;
    camera.setViewOffset(w, h, 0, shift, w, h);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(offsetView).observe(document.querySelector("[data-panel]"));
  addEventListener("resize", offsetView);
  $("[data-legend]").innerHTML = legend
    .map((item) => {
      const [name, color] = Array.isArray(item) ? item : [item, LEGEND[item]];
      if (!color) console.warn(`图例「${name}」没有颜色：在 legend 里写成 ["${name}", "#颜色"]，或在本场景 kit/exhibit-kit.js 的 LEGEND 里补`);
      return `<i class="sw" style="background:${color ?? "transparent"}"></i>${name}`;
    })
    .join(" ");
  // 标注开关：页面上有 [data-labels] 按钮时，点它显示 / 隐藏场景里的全部标签
  let labelsOn = true;
  $("[data-labels]")?.addEventListener("click", (e) => {
    labelsOn = !labelsOn;
    e.currentTarget.setAttribute("aria-pressed", String(labelsOn));
    e.currentTarget.textContent = labelsOn ? "标注：开" : "标注：关";
  });
  $("[data-fold]").addEventListener("click", (e) => {
    const panel = $("[data-panel]");
    const folded = !panel.hasAttribute("data-folded");
    panel.toggleAttribute("data-folded", folded);
    e.currentTarget.textContent = folded ? "展开" : "收起";
  });
  const productsOf = (mode) => new Set(modes[mode - 1].products);
  const buyerTags = (targets) =>
    targets?.length ? `<span class="mode-targets">${targets.map((t) => `<span class="mode-target" data-buyer="${t}" title="${BUYERS[t]}">${BUYER_LABELS[t]}</span>`).join("")}</span>` : "";
  $("[data-modes]").innerHTML = modes.map((m) => `<button type="button" class="mode" data-mode="${m.id}"><span>${String(m.id).padStart(2, "0")}</span>${m.name}${buyerTags(m.targets)}</button>`).join("");
  const box2 = $("[data-inputs]");
  for (const input of inputs) {
    if (input.type === "range" && false) {
      box2.insertAdjacentHTML("beforeend", `<label class="outdoor">${input.label} <input type="range" min="${input.min}" max="${input.max}" step="${input.step ?? 1}" value="${st[input.key]}" data-key="${input.key}"> <b data-value="${input.key}"></b></label>`);
      const el = box2.querySelector(`[data-key="${input.key}"]`);
      el.addEventListener("input", () => (st[input.key] = Number(el.value)));
    }
    if (input.type === "toggles") {
      const html = input.labels.map((t, i) => `<button type="button" class="room" data-toggle="${input.key}" data-i="${i}">${t} <b></b></button>`).join("");
      box2.insertAdjacentHTML("beforeend", `<div class="rooms">${html}</div>`);
    }
    if (input.type === "button") {
      // label 留空：按钮上只写 on / off 的文字（写成「点了会怎样」，比「当前状态 + 点击提示」直观）
      box2.insertAdjacentHTML("beforeend", `<button type="button" class="room${input.label ? "" : " solo"}" data-press="${input.key}">${input.label ? `${input.label} ` : ""}<b></b></button>`);
    }
    // action：一次性动作按钮（例如「看 B25LG 怎么装」），点了调 input.run()，没有开关状态
    if (input.type === "action") {
      box2.insertAdjacentHTML("beforeend", `<button type="button" class="room act" data-act="${input.key}">${input.text}</button>`);
      box2.querySelector(`[data-act="${input.key}"]`).addEventListener("click", () => input.run?.());
    }
    // choice：多选一（值是选中的序号），options 是每个按钮上的字
    if (input.type === "choice") {
      const html = input.options.map((t, i) => `<button type="button" class="room choice" data-choice="${input.key}" data-i="${i}">${t}</button>`).join("");
      box2.insertAdjacentHTML("beforeend", `<div class="rooms choices"><span class="choice-label">${input.label}</span>${html}</div>`);
    }
  }
  box2.querySelectorAll("[data-choice]").forEach((b) => b.addEventListener("click", () => {
    st[b.dataset.choice] = Number(b.dataset.i);
    syncPanel();
  }));
  box2.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => {
    const list = st[b.dataset.toggle];
    list[Number(b.dataset.i)] = !list[Number(b.dataset.i)];
    syncPanel();
  }));
  box2.querySelectorAll("[data-press]").forEach((b) => b.addEventListener("click", () => {
    st[b.dataset.press] = !st[b.dataset.press];
    syncPanel();
  }));
  function syncPanel() {
    const mode = modes[st.mode - 1];
    $$(".mode").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.mode) === st.mode)));
    // 本方案的产品：缩略图卡片，点一下镜头飞到场景里这件产品（在柜里的会开柜门）；右上角小箭头进产品详情
    $("[data-kit]").innerHTML = mode.products.map((name) => {
      const lp = localProducts[name];
      const img = lp?.thumb ?? `../../thumbs/${name.replace(/\//g, "_")}.png`;
      const more = lp ? "" : `<a href="../../products/?id=${encodeURIComponent(name)}" aria-label="${name} 产品详情">↗</a>`;
      return `<button type="button" class="pcard" data-product="${name}" title="${name}"><img src="${img}" alt=""><span>${name}</span>${more}</button>`;
    }).join("");
    $$(".pcard").forEach((b) => b.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      // 同型号放了好几处：优先飞到 userData.prefer 里列了当前方案的那一件
      const list = pieces[b.dataset.product] ?? [];
      const shown = (x) => !x.userData.only || x.userData.only.includes(st.mode);
      const g = list.find((x) => shown(x) && x.userData.prefer?.includes(st.mode)) ?? list.find(shown);
      if (g) spotlight(b.dataset.product, g);
    }));
    for (const input of inputs) {
      if (input.type === "toggles") box2.querySelectorAll(`[data-toggle="${input.key}"]`).forEach((b) => {
        const on = st[input.key][Number(b.dataset.i)];
        b.setAttribute("aria-pressed", String(on));
        b.querySelector("b").textContent = on ? input.on : input.off;
      });
      if (input.type === "choice") box2.querySelectorAll(`[data-choice="${input.key}"]`).forEach((b) => b.setAttribute("aria-pressed", String(st[input.key] === Number(b.dataset.i))));
      if (input.type === "button") {
        const b = box2.querySelector(`[data-press="${input.key}"]`);
        b.setAttribute("aria-pressed", String(st[input.key]));
        b.querySelector("b").textContent = st[input.key] ? input.on : input.off;
      }
      // only：只在这几个方案显示；show(st)：再加一个条件
      if (input.only || input.show) {
        const el = box2.querySelector(`[data-key="${input.key}"],[data-toggle="${input.key}"],[data-press="${input.key}"],[data-choice="${input.key}"],[data-act="${input.key}"]`);
        const vis = (!input.only || input.only.includes(st.mode)) && (!input.show || input.show(st));
        (el?.closest(".rooms") ?? el?.closest("label") ?? el)?.toggleAttribute("hidden", !vis);
      }
    }
  }
  const viewOf = (m) => views?.[m] ?? view;
  function setMode(mode, { instant = false } = {}) {
    const changed = mode !== st.mode;
    st.mode = mode;
    syncPanel();
    if (!views || (!changed && !instant)) return;
    const v = viewOf(mode);
    if (instant) (camera.position.set(...v.pos), controls.target.set(...v.target), controls.update());
    else flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: new THREE.Vector3(...v.pos), toTarget: new THREE.Vector3(...v.target) };
  }
  $$(".mode").forEach((b) => b.addEventListener("click", () => {
    setMode(Number(b.dataset.mode));
  }));
  // URL ?mode=N 直接跳到对应方案（从首页方案列表点击进入时使用）
  const urlMode = Number(new URLSearchParams(location.search).get("mode"));
  if (urlMode >= 1 && urlMode <= modes.length) setMode(urlMode, { instant: true });
  addEventListener("keydown", (e) => {
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= modes.length && document.activeElement?.tagName !== "INPUT") setMode(Number(e.key));
  });
  $("[data-reset]").addEventListener("click", () => (flight = { t: 0, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: new THREE.Vector3(...viewOf(st.mode).pos), toTarget: new THREE.Vector3(...viewOf(st.mode).target) }));

  // ---------- 每帧 ----------
  const tmp = new THREE.Vector3();
  let last = performance.now();
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 1 / 20)); // 第一帧的时间戳可能早于建场景时记的 last，间隔会是负数
    last = now;
    const result = solve(st);
    // 读数


    for (const [key, text] of Object.entries(result.screens ?? {})) for (const el of screens[key] ?? []) if (el.textContent !== text) el.textContent = text;
    // 产品装卸
    const wanted = productsOf(st.mode);
    for (const [name, groups] of Object.entries(pieces)) {
      for (const g of groups) {
        // userData.only：这一件只在列出的方案里出现（同型号产品在不同位置各管各的方案）
        const goal = wanted.has(name) && (!g.userData.only || g.userData.only.includes(st.mode)) ? 1 : 0;
        g.userData.s ??= goal;
        g.userData.s += (goal - g.userData.s) * (1 - Math.exp(-dt / 0.18));
        const s = g.userData.s;
        g.userData.home ??= g.position.y;
        g.position.y = g.userData.home + (1 - s) * (g.userData.lift ?? 0.9);
        g.visible = s > 0.02;
        g.scale.setScalar(0.6 + 0.4 * s);
        const cab = g.userData.cabinet;
        const shut = cab && (cab.t < 0.85 || camera.position.distanceTo(cab.g.getWorldPosition(tmp)) > 4.5);
        g.traverse((o) => o.isCSS2DObject && (o.userData.pieceVis = s > 0.6 && !shut));
      }
    }
    // 文字减负：远看只留楼层、主设备和控制柜；产品标签和次要说明拉近了才出现
    world.traverse((o) => {
      if (!o.isCSS2DObject) return;
      const cls = o.element.classList;
      // tag-close：贴得很近的一组小标签（例如机身里的各段），镜头 3.2 米内才出现，免得远看挤成一团
      const far = cls.contains("tag-close") ? 3.2 : cls.contains("tag-dim") ? 9 : cls.contains("tag-product") || cls.contains("tag-near") ? 12 : Infinity;
      const near = far === Infinity || camera.position.distanceTo(o.getWorldPosition(tmp)) < far;
      // 说明标签打开时，其余产品小标签都收起，画面只留说明
      const on = labelsOn && (o.userData.pieceVis ?? true) && near && !o.userData.hidden && !(callout && (cls.contains("tag-product") || cls.contains("tag-hl"))); // 蓝色产品标签也收起（照 10）
      o.visible = on;
      o.element.style.opacity = on ? 1 : 0;
    });
    cabinetLights.uTime.value = now / 1000;
    for (const cab of CABINETS) {
      cab.t += ((cab.open ? 1 : 0) - cab.t) * (1 - Math.exp(-dt / 0.25));
      cab.pivot.rotation.y = -cab.t * 1.95;
    }
    if (pulse) {
      pulse.t += dt;
      const a = pulse.t < 1.6 ? Math.max(0, Math.sin((pulse.t / 0.8) * Math.PI)) : 0; // 闪两下
      for (const { copy } of pulse.swaps) for (const m of copy) m.emissiveIntensity = a * 0.9;
      if (pulse.t > 1.6) endPulse();
    }
    for (const fn of tickers) fn(dt, result, st);
    for (const [set, fn] of LOOKS) set(fn(result, st), dt);
    for (const [c, fn] of FLOWS) c.value += ((fn(result, st) ? 1 : 0) - c.value) * (1 - Math.exp(-dt / 0.4));
    airTime.value += dt;
    flow.speed.value = result.flowSpeed ?? 1;
    flow.time.value += dt * 0.9 * (result.flowSpeed ?? 1);
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 1.1);
      const e = flight.t < 0.5 ? 4 * flight.t ** 3 : 1 - (-2 * flight.t + 2) ** 3 / 2;
      camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
      controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
      if (flight.t >= 1) {
        const done = flight.done;
        flight = null;
        done?.();
      }
    }
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    for (const fn of renderHooks) fn(renderer, scene, dt);
    requestAnimationFrame(frame);
  }
  const start = () => {
    syncPanel();
    requestAnimationFrame(frame);
    window.__scene = { THREE, scene, camera, controls, state: st, setMode, focusOn, FOCUS, pieces, world, modes, PIPES };
  };
  // sync：场景代码自己改了 state（例如到点自动取消远程开机）后调一下，按钮上的文字跟着刷新
  return { ...stage, world, pieces, piece, product, tag, din, cabinet, toggle, focusable, airFlow, onFrame: (fn) => tickers.push(fn), onRender: (fn) => renderHooks.push(fn), flyTo, running, flowing, state: st, start, sync: syncPanel, $ };
}

// 平滑跟随
export const ease = (current, target, dt, seconds) => current + (target - current) * (1 - Math.exp(-dt / seconds));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
