import { THREE, box, cyl, mat } from "./kit/equipment.js";
import logoUrl from "../../src/assets/feiyi-logo.svg";
import { controlTower, towerAppearance } from "./control-actions.mjs";
import { displaySurface } from "./display-surface.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

function nameplate(parent, text, horizontal, height, width = .24, depth = .044) {
  const plate = displaySurface(parent, width, width / 5, [horizontal, height, depth], { background: "#edf2f2", color: "#254449" });
  plate.update([text]);
  return plate.mesh;
}

function waterproofShell(exhibit, cabinet, manual) {
  const width = cabinet.w + .13;
  const height = cabinet.h + .11;
  const finish = mat("#c5d2d6", { rough: .34, metal: .35 });
  const seal = mat("#33464b", { rough: .9 });
  const frame = new THREE.Group();
  frame.name = "weatherproof-outer-enclosure";
  cabinet.g.add(frame);
  const front = cabinet.d / 2 + .14;
  for (const side of [-1, 1]) {
    box(frame, [.045, height, .2], [side * width / 2, cabinet.h / 2, front - .09], finish);
    box(frame, [.015, height - .05, .018], [side * (width / 2 - .018), cabinet.h / 2, front + .012], seal);
  }
  for (const vertical of [-.055, cabinet.h + .055]) box(frame, [width, .04, .2], [0, vertical, front - .09], finish);
  const hood = box(frame, [width + .18, .035, cabinet.d + .48], [0, cabinet.h + .115, .055], finish);
  hood.rotation.x = .035;
  box(frame, [width + .18, .065, .025], [0, cabinet.h + .09, front + .155], finish);
  const pivot = new THREE.Group();
  pivot.name = "waterproof-door-right-hinge";
  pivot.position.set(width / 2, -.045, front + .02);
  cabinet.g.add(pivot);
  const leaf = new THREE.Group();
  pivot.add(leaf);
  for (const horizontal of [-width + .035, -.035]) box(leaf, [.07, height, .035], [horizontal, height / 2, 0], finish);
  for (const vertical of [.035, height - .035]) box(leaf, [width, .07, .035], [-width / 2, vertical, 0], finish);
  const window = box(leaf, [width - .13, height - .13, .012], [-width / 2, height / 2, .004], new THREE.MeshPhysicalMaterial({ color: "#a9d5dc", transparent: true, opacity: .16, roughness: .08, metalness: .05, depthWrite: false, clearcoat: 1 }));
  window.name = "sealed-outer-door-window";
  box(leaf, [.025, .15, .04], [-width + .065, height * .5, .04], mat("#41545d", { metal: .5 }));
  for (const vertical of [.18, height - .18]) cyl(frame, .018, .13, [width / 2 + .008, vertical, front + .02], finish, { segments: 14 });
  nameplate(leaf, "防水外门 · 开门后操作", -width / 2, .12, .72, .026);
  const cover = { open: false, amount: 0, pivot, frame };
  const entry = exhibit.focusable(leaf, { action: () => { manual(); cover.open = !cover.open; if (!cover.open) cabinet.open = false; } });
  entry.toggleOnly = true;
  const inspectInner = cabinet.inspect;
  cabinet.inspect = () => {
    cover.open = true;
    exhibit.setLabelFilter(object => {
      for (let parent = object.parent; parent; parent = parent.parent) if (parent === cabinet.g) return true;
      return false;
    });
    inspectInner();
  };
  cabinet.tag.element.addEventListener("click", event => { event.stopImmediatePropagation(); manual(); cabinet.inspect(); }, true);
  exhibit.onFrame(delta => {
    const safeOpen = cover.open || cabinet.open;
    cover.amount += ((safeOpen ? 1 : 0) - cover.amount) * (1 - Math.exp(-delta / .3));
    pivot.rotation.y = cover.amount * 1.84;
  });
  return cover;
}

export function installOperatorPanel(exhibit, cabinet, interior) {
  const manual = () => document.dispatchEvent(new Event("inspect-cabinet"));
  const cover = waterproofShell(exhibit, cabinet, manual);
  cabinet.weatherCover = cover;
  const lamps = [];
  const selectors = [];
  const controls = new THREE.Group();
  controls.name = "per-tower-interactive-controls";
  cabinet.pivot.add(controls);
  const logoBackground = box(controls, [.7, .35, .015], [cabinet.w * .48, cabinet.h - .27, .038], mat("#f9fcff", { rough: .5 }));
  logoBackground.name = "feiyi-brand-plate";
  const logoPlate = new THREE.Group();
  logoPlate.name = "feiyi-logo-vector";
  const logoScale = .62 / 890;
  logoPlate.scale.set(logoScale, -logoScale, 1);
  logoPlate.position.set(cabinet.w * .48 - .31 - 530 * logoScale, cabinet.h - .27 + 237.5 * logoScale + 300 * logoScale, .054);
  controls.add(logoPlate);
  new SVGLoader().load(logoUrl, data => {
    data.paths.forEach(path => {
      const material = new THREE.MeshBasicMaterial({ color: path.color, side: THREE.DoubleSide, toneMapped: false });
      SVGLoader.createShapes(path).forEach(shape => logoPlate.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), material)));
    });
  });
  const panelTitle = displaySurface(controls, .9, .08, [cabinet.w * .48, cabinet.h - .5, .054], { background: "#edf2f2", color: "#254449" });
  panelTitle.update(["飞奕 · 冷却塔变频群控"]);
  box(controls, [cabinet.w * .82, .62, .014], [cabinet.w * .48, cabinet.h * .38, .031], mat("#dfe9eb"));
  const act = (index, action, value) => { manual(); controlTower(exhibit.state, index, action, value); };
  const bind = (mesh, index, action) => {
    mesh.name = `CT-0${index + 1}-${action}`;
    const entry = exhibit.focusable(mesh, { action: () => act(index, action) });
    entry.toggleOnly = true;
  };
  [0, 1, 2].forEach(index => {
    const horizontal = cabinet.w * (.21 + index * .26);
    const height = cabinet.h * .38;
    nameplate(controls, `CT-0${index + 1}`, horizontal, height + .24, .27);
    const lamp = cyl(controls, .029, .018, [horizontal, height + .15, .06], mat("#268576", { emissive: "#268576", emissiveIntensity: 0 }).clone(), { axis: "z", segments: 24 });
    lamps.push(lamp);
    nameplate(controls, "运行 / 故障", horizontal, height + .09, .27);
    const selector = new THREE.Group();
    selector.position.set(horizontal, height + .01, .065);
    controls.add(selector);
    cyl(selector, .04, .025, [0, 0, 0], mat("#59686e", { metal: .5 }), { axis: "z", segments: 24 });
    const handle = box(selector, [.017, .073, .024], [0, 0, .024], mat("#23333a"));
    selectors.push(handle);
    bind(selector, index, "cycle");
    nameplate(controls, "手动  停止  自动", horizontal, height - .06, .32);
    for (const [offset, color, text, action] of [[-.078, "#1c9368", "启动", "start"], [.078, "#c3493c", "停止", "stop"]]) {
      const button = new THREE.Group();
      button.position.set(horizontal + offset, height - .145, .06);
      controls.add(button);
      cyl(button, .034, .02, [0, 0, 0], mat("#89969c", { metal: .7 }), { axis: "z", segments: 24 });
      cyl(button, .027, .024, [0, 0, .017], mat(color), { axis: "z", segments: 24 });
      bind(button, index, action);
      nameplate(controls, text, horizontal + offset, height - .21, .13);
    }
  });
  const vfdDisplays = interior.userData.items.filter(item => item.kind === "vfd").map((item, index) => {
    const width = item.w * .001;
    const height = item.h * .001;
    const display = displaySurface(interior, width * .32, height * .065, [item.x * .001, item.y * .001 + height * .395, item.box.max.z + .0085]);
    display.mesh.name = `VFD-0${index + 1}-live-frequency`;
    nameplate(interior, `VFD-0${index + 1}`, item.x * .001, item.y * .001 - height / 2 - .06, .16, item.box.max.z + .01);
    return display;
  });
  const edgeDisplay = displaySurface(cabinet.g, .28, .062, [.51, cabinet.h / 2 + .31, .025]);
  const edgeTag = exhibit.tag(cabinet.g, 'FQ11 · 本地逻辑 <b data-screen="edgeStatus"></b>', [.51, cabinet.h + .035, 0], "tag tag-near");
  edgeTag.userData.hidden = true;
  const panel = document.createElement("details");
  panel.className = "tower-local-controls";
  panel.innerHTML = `<summary>逐塔控制与手动频率</summary><p>先选手动，再启动；旋钮、按钮可直接在三维柜门上点击。</p>${[0, 1, 2].map(index => `<div class="tower-control-row"><strong>CT-0${index + 1}</strong><select aria-label="CT-0${index + 1} 控制方式" data-tower-mode="${index}"><option value="auto">自动</option><option value="hand">手动</option><option value="off">停止</option></select><button type="button" data-tower-start="${index}">启动</button><button type="button" data-tower-stop="${index}">停止</button><label class="manual-frequency">手动频率 <input type="range" min="20" max="50" step="1" data-tower-frequency="${index}" aria-label="CT-0${index + 1} 手动频率"><span data-manual-hz="${index}"></span></label><output data-tower-feedback="${index}"></output></div>`).join("")}<button type="button" data-tower-door>打开防水门 · 操作按钮</button><button type="button" data-tower-inner>打开内门 · 查看 FQ11 / 变频器</button><small>这里只控制本地三维模拟；安全联锁优先于手动。外壳结构为示意，防护等级与散热需工程选型确认。</small>`;
  document.querySelector(".presentation-detail-content").prepend(panel);
  const showControls = () => { manual(); cover.open = true; cabinet.open = false; exhibit.setSection(Infinity); exhibit.setView([5.2, 12.35, 1.75], [4.3, 12.04, -2.3]); };
  cabinet.showControls = showControls;
  panel.addEventListener("change", event => {
    if (event.target.matches("[data-tower-mode]")) act(Number(event.target.dataset.towerMode), "mode", event.target.value);
  });
  panel.addEventListener("input", event => {
    if (event.target.matches("[data-tower-frequency]")) act(Number(event.target.dataset.towerFrequency), "frequency", event.target.value);
  });
  panel.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-tower-door")) showControls();
    else if (button.hasAttribute("data-tower-inner")) { manual(); cabinet.inspect(); }
    else if (button.hasAttribute("data-tower-start")) act(Number(button.dataset.towerStart), "start");
    else if (button.hasAttribute("data-tower-stop")) act(Number(button.dataset.towerStop), "stop");
  });
  exhibit.onFrame((delta, result, state) => {
    edgeTag.userData.hidden = !cabinet.open;
    edgeDisplay.update([state.cloudOnline ? "FQ11  LOCAL / CLOUD" : "FQ11  LOCAL ACTIVE"]);
    lamps.forEach((lamp, index) => {
      const appearance = towerAppearance(result, index);
      lamp.material.color.set(appearance.color);
      lamp.material.emissive.set(appearance.color);
      lamp.material.emissiveIntensity = result.speeds[index] > .01 || result.alarm ? .75 : 0;
      selectors[index].rotation.z = { hand: -.6, off: 0, auto: .6 }[state.towerModes[index]];
      panel.querySelector(`[data-tower-mode="${index}"]`).value = state.towerModes[index];
      panel.querySelector(`[data-tower-start="${index}"]`).disabled = state.towerModes[index] !== "hand";
      panel.querySelector(`[data-tower-frequency="${index}"]`).value = state.manualHz[index];
      panel.querySelector(`[data-manual-hz="${index}"]`).textContent = `${state.manualHz[index]} Hz`;
      panel.querySelector(`[data-tower-feedback="${index}"]`).textContent = `${(result.speeds[index] * 50).toFixed(1)} Hz · ${result.fanInputKw[index].toFixed(2)} kW · ${appearance.status}`;
      vfdDisplays[index].update([`${(result.speeds[index] * 50).toFixed(1)} Hz`]);
    });
  });
  return { showControls, cover };
}
