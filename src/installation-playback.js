export const INSTALLATION_SPEED = 1.35;

export function preparationTiming(stage, plan) {
  const section = plan?.stages?.[stage];
  const tourHolds = stage === 2 ? [] : section?.tour?.map(view => Math.max(3.4, Math.min(view.hold ?? 3.6, 4.4))) ?? [];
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

export function createInstallationPlayback(state, library, { plan, setStep, refresh, isMoving = () => false, enabled = () => true, stages = [2, 4] }) {
  state.playback = { auto: false, paused: false, elapsed: 0, complete: false, focusing: false, focusRemaining: 0 };
  const active = () => enabled() && stages.includes(state.stage);
  let previousTime = performance.now();
  document.addEventListener('visibilitychange', () => { previousTime = performance.now(); });
  function reset() {
    Object.assign(state.playback, { auto: false, paused: false, elapsed: 0, complete: false, focusing: false, focusRemaining: 0 });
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
    if (!active() || state.stage !== 4) return;
    const playback = state.playback;
    if (playback.complete) return setStep(state.step);
    playback.paused = !playback.paused;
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
    if (isMoving()) {
      playback.focusRemaining = .22;
      return;
    }
    if (playback.focusRemaining > 0) {
      playback.focusRemaining = Math.max(0, playback.focusRemaining - delta);
      return;
    }
    if (playback.paused || playback.complete) return;
    if (!active()) return;
    const current = plan();
    const timing = state.stage === 4
      ? installationTiming(current.steps[state.step])
      : { duration: preparationTiming(state.stage, current).seconds, rate: 1, settle: 0 };
    const end = timing.duration + timing.settle * timing.rate;
    playback.elapsed = Math.min(end, playback.elapsed + delta * timing.rate);
    if (state.stage === 4) library.installElapsed = Math.min(timing.duration, playback.elapsed);
    if (playback.elapsed >= end) {
      playback.complete = true;
      refresh();
    }
  }
  return { reset, toggle, pause, tick, tourIndex, holdForView, enabled, active };
}
