import { THREE, box, cyl, mat, label } from "./kit/equipment.js";
import { detailedManualValve, detailedStrainer } from "./kit/detailed-equipment.js";
import { installPresentation } from "./presentation.js";

export function reviewPanel(exhibit, config) {
  document.body.classList.add("engineering");
  const panel = document.querySelector("[data-panel]");
  const controls = document.querySelector("[data-inputs]");
  const products = document.querySelector("[data-kit]");
  const modes = document.querySelector("[data-modes]");
  modes.hidden = true;
  document.querySelector("[data-fold]").hidden = true;
  panel.insertAdjacentHTML("afterbegin", `<div class="review-head"><span>工程设计 · ${config.number}</span><strong>运行与安装</strong><small>沿用建筑草稿 · 设备深化 v2</small></div><nav class="view-pills" aria-label="场景视角"></nav><label class="review-field">控制方案<select data-review-mode aria-label="控制方案"></select></label><p class="review-rule"></p>`);
  const modeSelect = panel.querySelector("[data-review-mode]");
  modeSelect.innerHTML = config.modes.map(mode => `<option value="${mode.id}">${String(mode.id).padStart(2,"0")} · ${mode.short ?? mode.name}</option>`).join("");
  modeSelect.addEventListener("change", () => exhibit.setMode(Number(modeSelect.value)));
  controls.insertAdjacentHTML("afterend", `<label class="review-field">演示工况<select data-review-event aria-label="演示工况"></select></label><div class="review-status" role="status"></div><dl class="review-stats"></dl><section class="node-note"><div class="node-kicker">安装节点</div><h2></h2><p></p><ul></ul><small></small></section><div class="review-actions"><button type="button" data-design-reset>恢复初始工况</button><button type="button" data-motion aria-pressed="true">暂停动画</button></div><p class="review-boundary">${config.boundary}</p>`);
  const eventSelect = panel.querySelector("[data-review-event]");
  eventSelect.innerHTML = config.events.map(event => `<option value="${event.id}">${event.name}</option>`).join("");
  eventSelect.addEventListener("change", () => {
    const event = config.events.find(item => item.id === eventSelect.value);
    const preserved=Object.fromEntries((config.preserveState??[]).map(key=>[key,exhibit.state[key]]));
    Object.assign(exhibit.state, structuredClone(config.initial), { mode: exhibit.state.mode }, event.state ?? {}, { event: event.id },preserved);
    if (event.mode) exhibit.setMode(event.mode);
    exhibit.syncPanel();
  });
  const productDetails = document.createElement("details");
  productDetails.className = "product-details";
  productDetails.innerHTML = "<summary>本方案产品与接线模块</summary>";
  products.replaceWith(productDetails);
  productDetails.append(products);
  let activeView = config.views[0];
  const viewBar = panel.querySelector(".view-pills");
  config.views.forEach(view => {
    const button = document.createElement("button");
    button.textContent = view.name;
    button.type = "button";
    button.addEventListener("click", () => selectView(view));
    button.dataset.view = view.id;
    viewBar.append(button);
  });
  function selectView(view) {
    activeView = view;
    if (view.mode) exhibit.setMode(view.mode);
    exhibit.setView(view.position, view.target);
    viewBar.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.view === view.id)));
    const note = panel.querySelector(".node-note");
    note.querySelector("h2").textContent = view.title;
    note.querySelector("p").textContent = view.description;
    if (config.section && view.id !== "overview") note.querySelector("p").textContent += "（剖切显示，已隐藏上方楼板。）";
    note.querySelector("ul").innerHTML = view.checks.map(check => `<li>${check}</li>`).join("");
    note.querySelector("small").textContent = view.source;
    config.onView?.(view.id);
  }
  panel.querySelector("[data-design-reset]").addEventListener("click", () => {
    Object.assign(exhibit.state, structuredClone(config.initial));
    exhibit.setMode(config.initial.mode);
    selectView(config.views[0]);
  });
  panel.querySelector("[data-motion]").addEventListener("click", () => {
    exhibit.state.motion = !exhibit.state.motion;
  });
  let lastSummary = "";
  exhibit.onFrame((delta, result, state) => {
    modeSelect.value = state.mode;
    eventSelect.value = state.event;
    const rule = config.modes.find(mode => mode.id === state.mode).rule;
    const summary = JSON.stringify([result.stats, result.status, result.alarm, state.motion, rule]);
    if (summary === lastSummary) return;
    lastSummary = summary;
    panel.querySelector(".review-rule").textContent = rule;
    panel.querySelector(".review-status").textContent = result.status;
    panel.querySelector(".review-status").dataset.alarm = Boolean(result.alarm);
    panel.querySelector(".review-stats").innerHTML = result.stats.map(([name,value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");
    const motion = panel.querySelector("[data-motion]");
    motion.textContent = state.motion ? "暂停动画" : "播放动画";
    motion.setAttribute("aria-pressed", String(state.motion));
  });
  selectView(activeView);
  document.querySelector("[data-reset]").addEventListener("click", () => selectView(config.views[0]));
  installPresentation(exhibit, config, selectView);
}

export const manualValve = detailedManualValve;

export function zone(parent, center, size) {
  const geometry = new THREE.BoxGeometry(...size);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineDashedMaterial({color:"#d59a39",dashSize:0.13,gapSize:0.08,transparent:true,opacity:0.8}));
  outline.computeLineDistances();
  outline.position.set(...center);
  parent.add(outline);
  geometry.dispose();
  return outline;
}

export function support(parent, position, base) {
  const [horizontal,height,depth] = position;
  cyl(parent,0.025,height-base,[horizontal,(height+base)/2,depth],mat("#657580"),{segments:10});
  box(parent,[0.34,0.045,0.24],[horizontal,height-0.03,depth],mat("#657580"));
  box(parent,[0.3,0.04,0.3],[horizontal,base+0.02,depth],mat("#87959c"));
}

export const strainer = detailedStrainer;

export function staticLine(parent, points, color = "#e3ad42", radius = 0.012) {
  if(["#e3ad42","#35484e","#657580"].includes(color))return;
  for (let index = 1; index < points.length; index++) {
    const start = new THREE.Vector3(...points[index - 1]);
    const finish = new THREE.Vector3(...points[index]);
    const segment = cyl(parent,radius,start.distanceTo(finish),start.clone().add(finish).multiplyScalar(0.5).toArray(),mat(color),{segments:8});
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),finish.sub(start).normalize());
  }
}

export function nodeLabel(parent, name, position) {
  return label(parent,name,position,"tag tag-near tag-node");
}
