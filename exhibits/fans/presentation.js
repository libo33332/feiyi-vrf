import * as THREE from "three";
import { createTimeline } from "./timeline.mjs";

export function installPresentation(exhibit, config, selectView) {
  const panel = document.querySelector("[data-panel]");
  const details = document.createElement("details");
  details.className = "presentation-details";
  const content = document.createElement("div");
  content.className = "presentation-detail-content";
  content.append(...panel.children);
  details.innerHTML = "<summary>查看详情</summary>";
  details.append(content);
  content.querySelector(".review-head").hidden = true;
  content.querySelector("[data-motion]").hidden = true;
  content.querySelector("[data-design-reset]").textContent = "恢复参数";
  panel.innerHTML = `<div class="presentation-head"><h2>风机集中控制</h2><span class="vp-clock">场景 ${config.number} · <b>逻辑演示</b></span></div><label class="review-field story-field">演示情景<select data-story aria-label="演示情景"></select></label><button class="story-primary" type="button" data-story-play></button><ol class="story-progress" aria-label="演示步骤"><li>指令</li><li>动作</li><li>结果</li></ol><div class="story-feedback" role="status" aria-live="polite" aria-atomic="true"><span data-story-phase>准备就绪</span><p data-story-result></p></div><div class="story-transport"><button type="button" data-story-pause disabled>暂停</button><button type="button" data-story-replay disabled>重播</button><span>教学演示</span></div>`;
  panel.append(details);
  const selector = panel.querySelector("[data-story]");
  // 风机相关情景放前面；其他空调情景（风盘冷凝水等）收进「其他空调场景」分组
  const fanStory = story => [1, 3].includes(story.mode);
  const opt = story => `<option value="${story.id}">${story.name}</option>`;
  selector.innerHTML = `<optgroup label="风机控制">${config.stories.filter(fanStory).map(opt).join("")}</optgroup><optgroup label="其他空调场景">${config.stories.filter(s => !fanStory(s)).map(opt).join("")}</optgroup>`;
  const primary = panel.querySelector("[data-story-play]");
  const pause = panel.querySelector("[data-story-pause]");
  const replay = panel.querySelector("[data-story-replay]");
  const phase = panel.querySelector("[data-story-phase]");
  const feedback = panel.querySelector("[data-story-result]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const marker = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: "#258a82", transparent: true, opacity: 0.65 }));
  geometry.dispose();
  marker.name = "story-equipment-focus";
  exhibit.world.add(marker);
  let selected;
  let activeStep;
  let activeLabels = [];
  let serviceFloorTarget=0;
  let focusKey = "";
  let lastMode;
  let markerAllowed=true;
  function labels() {
    if(exhibit.state.installationView)return;
    exhibit.setLabelFilter(details.open ? null : object => (object.element.dataset.serviceZone==="true"&&Math.abs(Number(object.element.dataset.serviceFloor)+1.6-serviceFloorTarget)<1.6) || object.element.querySelectorAll("[data-screen]").length > 0 && [...object.element.querySelectorAll("[data-screen]")].some(element => activeLabels.includes(element.dataset.screen)));
  }
  function focus(story, step) {
    const view = step?.focus ?? story.focus;
    const key = JSON.stringify(view);
    if (key !== focusKey) {
      focusKey = key;
      if (view.view) selectView(config.views.find(item => item.id === view.view));
      if (view.position) exhibit.setView(view.position, view.target);
      if (view.section !== undefined) exhibit.setSection(view.section);
    }
    serviceFloorTarget=view.center[1];
    marker.position.set(...view.center);
    marker.scale.set(...view.size);
    marker.material.color.set(step?.alarm ? "#c17b24" : "#258a82");
    markerAllowed=view.marker!==false;
    marker.visible = !details.open&&markerAllowed;
    activeLabels = step?.labels ?? story.labels ?? [];
    labels();
    config.onStory?.(story, step);
  }
  const player = createTimeline({
    onReset(story) {
      document.dispatchEvent(new Event("close-installation"));
      selected = story;
      activeStep = null;
      Object.assign(exhibit.state, structuredClone(config.initial), structuredClone(story.initial ?? {}), { mode: story.initial?.mode ?? story.mode, motion: true });
      exhibit.setMode(exhibit.state.mode);
      lastMode = exhibit.state.mode;
      focusKey = "";
      focus(story);
      feedback.textContent = story.intro;
      panel.querySelector(".story-feedback").dataset.alarm = "false";
    },
    onStep(step, index, story) {
      activeStep = step;
      Object.assign(exhibit.state, structuredClone(step.state ?? {}));
      exhibit.syncPanel();
      lastMode = exhibit.state.mode;
      focus(story, step);
      feedback.textContent = step.text;
      panel.querySelector(".story-feedback").dataset.alarm = String(Boolean(step.alarm));
    },
    onChange(snapshot) {
      const playing = snapshot.status === "playing";
      const paused = snapshot.status === "paused";
      exhibit.state.motion = !paused;
      primary.disabled = playing || (paused && !reduced.matches);
      primary.textContent = reduced.matches && (playing || paused) ? "下一步" : selected.action;
      pause.disabled = !playing && !paused && snapshot.status !== "complete";
      pause.hidden = reduced.matches;
      pause.textContent = paused ? "继续" : "暂停";
      pause.setAttribute("aria-pressed", String(paused));
      replay.disabled = snapshot.index < 0 && snapshot.status !== "manual";
      phase.textContent = snapshot.status === "idle" ? "准备就绪" : snapshot.status === "manual" ? "自由查看 · 参数已调整" : snapshot.status === "complete" ? "演示完成" : (paused && !reduced.matches ? "已暂停 · " : "") + ["01 · 下达指令", "02 · 观察动作", "03 · 核对结果"][Math.max(0, snapshot.index)];
      panel.querySelectorAll(".story-progress li").forEach((item, index) => {
        item.dataset.active = String(snapshot.index >= index && snapshot.status !== "manual");
        if (snapshot.index === index) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
    }
  });
  function start() {
    details.open = false;
    if (reduced.matches) player.next();
    else player.play();
  }
  primary.addEventListener("click", start);
  pause.addEventListener("click", () => player.pause());
  replay.addEventListener("click", () => {
    details.open = false;
    player.play();
    if (reduced.matches) player.pause();
  });
  selector.addEventListener("change", () => player.select(config.stories.find(story => story.id === selector.value)));
  details.addEventListener("toggle", () => {
    labels();
    marker.visible = !details.open && markerAllowed && player.snapshot().status !== "manual";
    if (details.open && player.snapshot().status === "playing") player.pause();
  });
  function manual() {
    player.cancel();
    config.onManual?.();
    activeStep = null;
    marker.visible = false;
    feedback.textContent = "已切换自由查看；点击主操作可重新演示。";
    panel.querySelector(".story-feedback").dataset.alarm = "false";
  }
  document.addEventListener("inspect-cabinet", manual);
  document.addEventListener("installation-closed",labels);
  content.addEventListener("input", event => { if (event.target.closest("[data-inputs]")) manual(); });
  content.addEventListener("change", event => { if (event.target.matches("[data-review-mode],[data-review-event]")) manual(); });
  content.addEventListener("click", event => { if (event.target.closest("[data-inputs] button,[data-design-reset],.view-pills button,.pcard")) manual(); });
  exhibit.onBeforeFrame(delta => {
    if (exhibit.state.mode !== lastMode) {
      lastMode = exhibit.state.mode;
      if (player.snapshot().status !== "manual") manual();
    }
    if (!reduced.matches) player.tick(delta);
  });
  exhibit.onFrame((delta, result) => {
    if (activeStep?.result && player.snapshot().status !== "manual") feedback.textContent = activeStep.result(result, exhibit.state);
  });
  document.querySelector("[data-reset]").addEventListener("click", () => {
    focusKey = "";
    if (player.snapshot().status !== "manual") focus(selected, activeStep);
  });
  const requested = new URLSearchParams(location.search).get("story");
  const modeRequested = new URLSearchParams(location.search).has("mode");
  const initial = config.stories.find(story => story.id === requested) ?? (modeRequested ? config.stories.find(story => story.mode === exhibit.state.mode) : null) ?? config.stories.find(fanStory) ?? config.stories[0];
  selector.value = initial.id;
  player.select(initial);
  // 情景演绎全部去掉：不显示情景选择、播放、步骤和反馈，面板直接展开原来「查看详情」里的内容
  details.open = true;
  document.body.classList.add("no-stories");
}
