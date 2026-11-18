import { createExhibit } from "./library-kit.js";
import { applyRealismLook } from "./realism-look.js";
import { mountLibrary } from "./library-player.js";
import { mountEquipmentNameplates } from '../../src/equipment-nameplates.js';
import { mountCloudInteraction } from '../../src/cloud-interaction.js';
import { CLOUD_SCENARIOS, cloudFrame } from '../../data/cloud-scenarios.js';
import "./library-player.css";

export async function mountRetrofitLibrary({ title, plans, build, initialSeq }) {
  const LIB = { open: false, plan: null, stage: 1, installed: new Set(), anim: new Set(), fx: false, fxT: 0, fxDone: false, way: null, rowN: 1 };
  const indexed = plans.map((source, index) => {
    const plan = { ...source, mode: index + 1, v2: true };
    plan.calc ??= [];
    plan.steps ??= plan.ways?.[0]?.steps ?? [];
    plan.fx ??= { dur: 4.2, text: "" };
    if (CLOUD_SCENARIOS[plan.line]) plan.fx = { ...plan.fx, dur: Math.max(5.8, plan.fx.dur) };
    plan.stages = Object.fromEntries([1, 2, 3, 4, 5, 6].map(stage => [stage, { say: "", keys: [], doors: [], cam: "overview", ...(source.stages?.[stage] ?? {}) }]));
    plan.stages[5].fx = true;
    plan.stages[6].row = true;
    return plan;
  });
  const X = createExhibit({
    modes: indexed.map(plan => ({ id: plan.mode, name: plan.name, products: plan.products ?? [], lib: true, hidden: true })),
    state: {}, solve: () => ({ flowSpeed: LIB.stage === 4 ? 0 : 0.6 }),
    view: { pos: [10, 7, 14], target: [0, 1.5, 0] },
  });
  applyRealismLook(X);
  const veil = document.createElement("div");
  veil.className = "lib-veil";
  veil.textContent = "正在准备施工场景";
  document.body.append(veil);
  const model = await build(X, LIB);
  const PLANS = Object.fromEntries(indexed.map(plan => [plan.seq, plan]));
  const INDEX = indexed.map(plan => ({
    seq: plan.seq, name: plan.name, path: plan.path ?? [title], invest: plan.invest ?? "中投资",
    where: plan.where ?? title, raw: plan.raw ?? "", a: plan.noEnergyPromise ? null : plan.a ?? null, b: plan.noEnergyPromise ? null : plan.b ?? null, c: plan.noEnergyPromise ? null : plan.c ?? null,
    devices: (plan.products ?? []).map(name => ({name, rule: ""})), notes: [], go: "A", lines: String(plan.line ?? ""), noEnergyPromise: !!plan.noEnergyPromise,
  }));
  let token = null, elapsed = 0, previousTime = performance.now(), activeState = null;
  document.addEventListener("visibilitychange", () => { previousTime = performance.now(); });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const prepare = () => {
    if (!LIB.open || !LIB.plan) return;
    if (token !== LIB.anim) { token = LIB.anim; elapsed = 0; previousTime = performance.now(); }
    const current = window.__lib?.S;
    const step = current?.step ?? 0;
    const duration = LIB.plan.steps[step]?.duration ?? 3;
    activeState = {
      seq: current?.seq, stage: LIB.stage, step,
      elapsed: LIB.stage === 4 ? elapsed : 0,
      progress: LIB.stage === 4 ? Math.min(1, elapsed / duration) : 1,
      duration, qty: LIB.qty ?? {}, way: LIB.way,
      fxTime: LIB.fxT, fxDone: LIB.fxDone, installed: LIB.installed, anim: LIB.anim,
      plan: LIB.plan, reducedMotion: reduced.matches,
    };
    activeState.cloud = cloudFrame(LIB.plan.line, LIB.fxT, LIB.plan.fx.dur, activeState.qty);
    model.apply(activeState);
  };
  const registry = {
    PLANS, CAM: {}, VIEW: model.views, CABS: [], DOORS: model.doors ?? {},
    DROP: [], REGIONS: Object.fromEntries(indexed.map(plan => [plan.seq, []])),
    hero: () => new Set(model.heroes ?? [model.root ?? X.world]),
    prepare,
    tick() {
      const now = performance.now();
      const delta = document.hidden ? 0 : Math.max(0, (now - previousTime) / 1000);
      previousTime = now;
      if (token !== LIB.anim) { token = LIB.anim; elapsed = 0; }
      else elapsed = LIB.stage === 4 ? LIB.installElapsed ?? elapsed + (LIB.installPaused ? 0 : delta) : elapsed + delta;
      if (reduced.matches && LIB.stage === 4) elapsed = LIB.plan?.steps[window.__lib?.S.step]?.duration ?? 3;
      if (LIB.fx && !LIB.presentationMoving && !LIB.fxHold) {
        const stop = LIB.fxStop ?? LIB.plan.fx.dur;
        LIB.fxT = reduced.matches ? stop : Math.min(stop, LIB.fxT + delta);
      }
      LIB.fxDone = LIB.fx && LIB.fxT >= LIB.plan.fx.dur;
      prepare();
    },
  };
  const campus = { CONT: { A: X.world }, setFocus: () => { location.href = "./"; } };
  const player = mountLibrary(X, { A: registry, retro: [], campus, LIB, INDEX, title });
  document.addEventListener("click", event => {
    const card = event.target.closest?.("[data-product]");
    if (!card || !LIB.open || event.target.closest?.("a")) return;
    const target = model.productViews?.[card.dataset.product];
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (window.__lib.S.stage !== 3) window.__lib.setStage(3);
    window.__lib.pausePlayback();
    window.__lib.S.tour.auto = false;
    const view = typeof target === "function" ? target(activeState) : target;
    player.focus(view);
  }, true);
  await model.ready;
  mountEquipmentNameplates(X, { root: model.root, library: LIB });
  mountCloudInteraction(X, { library: LIB, anchors: () => model.cloudAnchors?.() });
  X.start();
  const requested = initialSeq ?? Number(new URLSearchParams(location.search).get("lib"));
  player.open(PLANS[requested] ? requested : indexed[0].seq, { instant: true });
  prepare();
  veil.remove();
  window.__retrofit = { X, LIB, model, plans: indexed, get state() { return activeState; } };
  const resize = () => {
    const current = window.__lib?.S;
    if (!LIB.open || !current) return;
    if (current.stage === 4) window.__lib.setStep(current.step);
    else window.__lib.setStage(current.stage);
  };
  X.$("[data-reset]")?.addEventListener("click", resize);
  return { X, LIB, model, player };
}
