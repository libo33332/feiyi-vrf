// 产品展厅：左侧产品列表，中间单个产品的 3D 转台（可拖拽旋转），右侧接口、指示灯、参考照片和用到它的方案
import { THREE, createStage, mat } from "../src/scene-kit.js";
import { PRODUCTS, SOURCE_TEXT } from "../src/product-models.js";
import SCENARIOS from "../data/scenarios.json";
import BUYERS from "../data/buyers.json";

import { SCENES } from "../src/scenes.js";
const EXHIBITS = Object.fromEntries(SCENES.map((s) => [s.name, `../exhibits/${s.slug}/`]));
const host = document.querySelector(".pv-stage");
const { renderer, labels, scene, camera, controls, sun } = createStage(host);
labels.domElement.style.display = "none";
camera.near = 0.005;
camera.far = 50;
camera.fov = 28;
camera.updateProjectionMatrix();
controls.minDistance = 0.06;
controls.maxDistance = 3;
controls.maxPolarAngle = Math.PI * 0.62;
Object.assign(sun.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 1, far: 60 });
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.002;
sun.shadow.camera.updateProjectionMatrix();
renderer.toneMappingExposure = 1.1;
scene.environmentIntensity = 0.8;

// 转台：浅色圆盘 + 一圈刻线
const turntable = new THREE.Group();
scene.add(turntable);
const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.205, 0.012, 96), mat("#e7e5df", { rough: 0.7 }));
disc.position.y = -0.006;
disc.receiveShadow = true;
turntable.add(disc);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.188, 0.19, 96), new THREE.MeshBasicMaterial({ color: "#c9c6bf" }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.0001;
turntable.add(ring);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.12 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.012;
floor.receiveShadow = true;
scene.add(floor);

const holder = new THREE.Group();
turntable.add(holder);

// 产品在哪些方案里用到
const usesOf = (id) =>
  SCENARIOS.flatMap((scenario) =>
    scenario.solutions.filter((s) => s.products.includes(id)).map((s) => ({ scenario: scenario.name, solution: s.name, targets: s.targets || [] }))
  );

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let index = Math.max(0, PRODUCTS.findIndex((p) => p.id === params.get("id")));
let spin = params.get("shot") ? false : true;
let current = null;

// 左侧列表：自研按类别分组，第三方配套单独一组
{
  let html = "";
  let group = "";
  PRODUCTS.forEach((p, i) => {
    const g = p.third ? "第三方配套" : p.cat;
    if (g !== group) (html += `<div class="pv-group">${g}</div>`), (group = g);
    html += `<button type="button" class="pv-item" data-i="${i}"><img src="../thumbs/${p.id.replace(/\//g, "_")}.png" alt="" loading="lazy"><span class="pv-tx"><b>${p.third ? p.name : p.id}</b><span>${p.third ? p.iface : p.name}</span></span></button>`;
  });
  $("[data-list]").innerHTML = html;
  document.querySelectorAll(".pv-item").forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.i))));
}

function frame(object, view = "three") {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z) * 0.62;
  const dist = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
  const dirs = { three: [0.55, 0.42, 1], front: [0, 0.0001, 1], side: [1, 0.0001, 0], top: [0, 1, 0.0001], back: [0, 0.0001, -1], left: [-1, 0.0001, 0], bottom: [0, -1, 0.0001] };
  const d = new THREE.Vector3(...dirs[view]).normalize();
  controls.target.copy(centre);
  camera.position.copy(centre).add(d.multiplyScalar(dist));
  controls.update();
}

function show(i) {
  index = (i + PRODUCTS.length) % PRODUCTS.length;
  const p = PRODUCTS[index];
  history.replaceState(null, "", `?id=${encodeURIComponent(p.id)}${params.get("shot") ? "&shot=1" : ""}`);
  document.querySelectorAll(".pv-item").forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.i) === index)));
  $("[data-cat]").textContent = p.third ? `第三方配套 · ${p.iface}` : `自研控制器 · ${p.cat}`;
  $("[data-id]").textContent = p.third ? p.name : p.id;
  $("[data-name]").textContent = p.third ? "" : p.name;
  $("[data-pos]").textContent = `${index + 1} / ${PRODUCTS.length}`;
  holder.clear();
  turntable.rotation.y = 0;
  const model = p.build();
  model.scale.setScalar(0.001);
  holder.add(model);
  current = model;
  const glb = p.source === "model" || p.source === "model-related" || p.source === "render";
  $("[data-loading]").style.opacity = glb ? 1 : 0;
  model.addEventListener("loaded", () => {
    if (current !== model) return;
    // 场景里产品以背面贴柜；转台上要绕自身中心转
    const c = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    model.position.x -= c.x;
    model.position.z -= c.z;
    $("[data-loading]").style.opacity = 0;
    frame(holder);
  });
  frame(holder);
  renderInfo(p);
}

function renderInfo(p) {
  const uses = usesOf(p.id);
  const byScenario = new Map();
  for (const u of uses) {
    if (!byScenario.has(u.scenario)) byScenario.set(u.scenario, []);
    byScenario.get(u.scenario).push({ name: u.solution, targets: u.targets });
  }
  const list = (title, items) => (items?.length ? `<div><h3>${title}</h3><ul>${items.map((t) => `<li>${t}</li>`).join("")}</ul></div>` : "");
  const targetTags = (targets) =>
    targets?.length ? `<span class="pv-targets">${targets.map((t) => `<span class="pv-target" title="${BUYERS[t]}">卖给${t}</span>`).join("")}</span>` : "";
  const descLines = (desc) =>
    desc ? `<div><h3>产品特点</h3><ul class="pv-desc">${desc.split("\n").filter((l) => l.trim()).map((l) => `<li>${l.replace(/^[1-9]、/, "")}</li>`).join("")}</ul></div>` : "";
  $("[data-info]").innerHTML = `
    <div><span class="pv-badge" data-src="${p.source === "model-related" || p.source === "render" ? "model" : p.source}">${SOURCE_TEXT[p.source]}</span>${p.note ? `<p class="pv-note">${p.note}</p>` : ""}</div>
    ${descLines(p.desc)}
    ${p.third ? `<div><h3>对接方式</h3><p style="margin:0">${p.iface}</p></div>` : ""}
    ${list("接口（读自产品照片）", p.photo ? p.ports : null)}
    ${list("接口", p.photo ? null : p.ports)}
    ${list("指示灯 / 按键", p.leds)}
    ${p.photo ? `<div><h3>参考照片</h3><div class="pv-photo"><img src="../photos/${p.photo}.png" alt="${p.id} 产品照片"></div></div>` : ""}
    <div><h3>用在 ${uses.length} 个方案里</h3><div class="pv-uses">${
      [...byScenario].map(([scenario, solutions]) => `<div class="pv-use"><b>${scenario}</b>${EXHIBITS[scenario] ? `<a href="${EXHIBITS[scenario]}">看场景 →</a>` : ""}<ul>${solutions.map((s) => `<li>${s.name}${targetTags(s.targets)}</li>`).join("")}</ul></div>`).join("") || '<p style="margin:0;color:var(--muted)">矩阵里暂未勾选</p>'
    }</div></div>`;
}

$("[data-spin]").setAttribute("aria-pressed", String(spin));
$("[data-spin]").addEventListener("click", (e) => {
  spin = !spin;
  e.currentTarget.setAttribute("aria-pressed", String(spin));
});
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
  spin = false;
  $("[data-spin]").setAttribute("aria-pressed", "false");
  turntable.rotation.y = 0;
  frame(holder, b.dataset.view);
}));
$("[data-prev]").addEventListener("click", () => show(index - 1));
$("[data-next]").addEventListener("click", () => show(index + 1));
addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowRight") show(index + 1);
  if (e.key === "ArrowUp" || e.key === "ArrowLeft") show(index - 1);
});
renderer.domElement.addEventListener("pointerdown", () => {
  spin = false;
  $("[data-spin]").setAttribute("aria-pressed", "false");
});

let last = performance.now();
function tick(now) {
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  if (spin) turntable.rotation.y += dt * 0.35;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
show(index);
requestAnimationFrame(tick);
window.__pv = { show, PRODUCTS };
