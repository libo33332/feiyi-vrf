export const INSTALLATION_SPEED = 1.35;

export function preparationTiming(stage, plan) {
  const section = plan?.stages?.[stage];
  const tourHolds = section?.tour?.map(view => Math.max(3.4, Math.min(view.hold ?? 3.6, 4.4))) ?? [];
  const readingTime = Math.min(7.2, (section?.say?.length ?? 0) / 15);
  const seconds = Math.max(({ 2: 4.2, 3: 5, 6: 5.2 })[stage] ?? 0, readingTime, tourHolds.reduce((total, hold) => total + hold, 0));
  return { seconds, tourHolds };
}

export function installationTiming(step) {
  const keys = step.show ?? [];
  const has = (...names) => names.some(name => keys.includes(name));
  const duration = step.duration ?? 3;
  let seconds = 3.6;
  if (keys.length && keys.every(key => ['safe', 'isolated', 'rail', 'rails', 'enclosure', 'cabinet', 'foundation', 'support', 'fbox', 'nb1', 'nt1'].includes(key))) seconds = 1.8;
  else if (keys.length && keys.every(key => ['repeat', 'replicate'].includes(key))) seconds = 1.4;
  else if (has('commission', 'cloud', 'wireless')) seconds = 4;
  else if (has('wires', 'wire', 'w1', 'trunk', 'cw', 'sw', 'connections', 'baLink')) seconds = 4.6;
  else if (has('v1')) seconds = Math.max(5.8, duration / INSTALLATION_SPEED);
  else if (has('valve', 'ec', 'newUnit', 'vfd', 'tank', 'pad', 'station', 'hydraulics')) seconds = 4.4;
  else if (has('oldValveRemoved', 'oldFanRemoved', 'oldUnitRemoved', 'oldThermostatRemoved', 'rm1')) seconds = 3;
  else if (has('products', 'ofq', 'ffq')) seconds = 5.2;
  else if (has('sensor', 'weather', 'probe', 't1', 'sensors', 'roomSensor', 'safety')) seconds = 3.6;
  seconds = step.playbackSeconds ?? seconds;
  return { duration, seconds, rate: duration / seconds, settle: .85 };
}

export function createInstallationPlayback(state, library, { plan, setStep, advance, refresh, finish, isMoving = () => false, enabled = () => true }) {
  state.playback = { auto: false, paused: false, elapsed: 0, complete: false, focusing: false, focusRemaining: 0 };
  const active = () => enabled() && [2, 3, 6, 4].includes(state.stage);
  let previousTime = performance.now();
  document.addEventListener('visibilitychange', () => { previousTime = performance.now(); });
  function reset(auto = false) {
    Object.assign(state.playback, { auto: active() && auto, paused: false, elapsed: 0, complete: false, focusing: false, focusRemaining: 0 });
    library.installElapsed = 0;
    library.installPaused = false;
    library.presentationMoving = false;
    previousTime = performance.now();
  }
  function holdForView() {
    if (!enabled()) return;
    Object.assign(state.playback, { focusing: true, focusRemaining: .22 });
    library.presentationMoving = true;
    previousTime = performance.now();
  }
  function toggle() {
    if (!active()) return;
    const playback = state.playback;
    if (playback.complete) return setStep(0, { auto: true });
    playback.paused = playback.auto && !playback.paused;
    playback.auto = !playback.paused;
    library.installPaused = playback.paused;
    previousTime = performance.now();
    refresh();
  }
  function pause() {
    if (!active() || state.playback.paused) return;
    Object.assign(state.playback, { auto: false, paused: true });
    library.installPaused = true;
    previousTime = performance.now();
    refresh();
  }
  function tourIndex() {
    const { tourHolds } = preparationTiming(state.stage, plan());
    let boundary = 0;
    for (let index = 0; index < tourHolds.length; index++) {
      boundary += tourHolds[index];
      if (state.playback.elapsed < boundary) return index;
    }
    return Math.max(0, tourHolds.length - 1);
  }
  function tick() {
    const now = performance.now();
    const delta = document.hidden ? 0 : Math.max(0, (now - previousTime) / 1000);
    previousTime = now;
    if (!enabled() || !library.open) return;
    const playback = state.playback;
    playback.focusing = isMoving() || playback.focusRemaining > 0;
    library.presentationMoving = playback.focusing;
    if (playback.paused || playback.complete) return;
    if (isMoving()) {
      playback.focusRemaining = .22;
      return;
    }
    if (playback.focusRemaining > 0) {
      playback.focusRemaining = Math.max(0, playback.focusRemaining - delta);
      return;
    }
    if (!active()) return;
    const current = plan();
    if (state.stage !== 4) {
      if (!playback.auto) return;
      playback.elapsed += delta;
      if (playback.elapsed >= preparationTiming(state.stage, current).seconds) advance();
      return;
    }
    const timing = installationTiming(current.steps[state.step]);
    playback.elapsed += delta * timing.rate;
    library.installElapsed = playback.elapsed;
    if (!playback.auto) return;
    if (playback.elapsed < timing.duration + timing.settle * timing.rate) return;
    if (state.step + 1 < current.steps.length) setStep(state.step + 1, { auto: true });
    else {
      playback.auto = false;
      playback.complete = true;
      if (finish) finish();
      else refresh();
    }
  }
  return { reset, toggle, pause, tick, tourIndex, holdForView, enabled };
}
