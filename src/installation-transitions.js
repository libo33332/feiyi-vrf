import { installationTiming, preparationTiming } from './installation-playback.js';

function actionTitle(step) {
  const keys = step?.show ?? [];
  const has = (...names) => names.some(name => keys.includes(name));
  if (has('v1')) return '首路阀门 · 拆旧、换新与紧固';
  if (has('oldValveRemoved', 'oldFanRemoved', 'oldUnitRemoved', 'oldThermostatRemoved', 'rm1')) return '拆下旧设备，保留安装接口';
  if (has('commission', 'cloud', 'wireless')) return '通电调试与联动核验';
  if (has('products', 'ofq', 'ffq')) return '控制柜内产品依次装配';
  if (has('wires', 'wire', 'w1', 'trunk', 'connections', 'baLink')) return '接线、接管与接口核对';
  if (has('valve')) return '电动阀对位与法兰紧固';
  if (has('sensor', 'probe', 't1', 'sensors', 'roomSensor', 'weather', 'safety')) return '测点定位与传感器安装';
  if (has('control', 'controller', 'uplink', 'services', 'edge')) return '控制、通信与保护设备安装';
  if (has('thermostat', 'f1')) return '温控器对位、压入与固定';
  if (has('ec', 'newUnit', 'tank', 'pad', 'station', 'vfd', 'hydraulics')) return '设备落位与连接固定';
  if (has('repeat', 'replicate')) return '其余同类设备同步完成';
  if (has('isolated', 'safe')) return '停机隔离与安装准备';
  if (has('rail', 'rails', 'foundation', 'support', 'fbox', 'nb1', 'nt1')) return '固定支承、底盒与导轨';
  return (step?.text ?? '现场安装').split(/[，；。]/)[0];
}

const INTRO = {
  2: ['先看现场条件', '确认安装位置与可用接口'],
  3: ['再看产品配套', '产品与安装位置一一对应'],
  6: ['核对配套数量', '按项目规模配置，可暂停调整'],
  5: ['安装演示结束', '查看联动运行与节能收益'],
};

export function createInstallationTransitions(exhibit, { state, library, enabled }) {
  const hint = document.createElement('aside');
  hint.className = 'lib-transition-hint';
  hint.hidden = true;
  hint.innerHTML = '<span class="lib-transition-phase"></span><strong></strong><span class="lib-transition-meter"><i></i></span>';
  const phaseLabel = hint.querySelector('.lib-transition-phase');
  const title = hint.querySelector('strong');
  const meter = hint.querySelector('i');
  const blend = document.createElement('canvas');
  blend.className = 'lib-scene-blend';
  blend.hidden = true;
  const context = blend.getContext('2d');
  const source = exhibit.renderer.domElement;
  document.body.append(blend, hint);
  let blendTime = 1, previousTime = performance.now();
  document.addEventListener('visibilitychange', () => { previousTime = performance.now(); });

  function capture() {
    if (!enabled() || !library.open || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!context) return;
    const bounds = source.getBoundingClientRect();
    blend.width = Math.min(source.width, 1600);
    blend.height = Math.round(blend.width * source.height / source.width);
    Object.assign(blend.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px`, opacity: '1' });
    exhibit.renderer.render(exhibit.scene, exhibit.camera);
    context.drawImage(source, 0, 0, blend.width, blend.height);
    blendTime = 0;
    blend.hidden = false;
    previousTime = performance.now();
  }

  function tick() {
    const now = performance.now();
    const delta = document.hidden ? 0 : Math.max(0, (now - previousTime) / 1000);
    previousTime = now;
    if (!enabled() || !library.open) {
      hint.hidden = blend.hidden = true;
      return;
    }
    if (!blend.hidden && !state.playback.paused) {
      blendTime = Math.min(1, blendTime + delta / .65);
      blend.style.opacity = String(1 - blendTime * blendTime * (3 - 2 * blendTime));
      if (blendTime === 1) blend.hidden = true;
    }
    hint.hidden = ![2, 3, 6, 4, 5].includes(state.stage) || state.stage === 5 && !library.presentationMoving;
    if (hint.hidden) return;
    const plan = library.plan, playback = state.playback;
    let heading, detail, next, progress = 0, upcoming = false;
    if (state.stage === 4) {
      const step = plan.steps[state.step], timing = installationTiming(step);
      heading = `施工 ${state.step + 1} / ${plan.steps.length}`;
      detail = actionTitle(step);
      progress = Math.min(1, playback.elapsed / (timing.duration + timing.settle * timing.rate));
      upcoming = playback.elapsed >= timing.duration;
      next = state.step + 1 < plan.steps.length ? actionTitle(plan.steps[state.step + 1]) : '联动运行与节能收益';
    } else {
      [heading, detail] = INTRO[state.stage];
      const section = plan.stages[state.stage], tour = section?.tour, timing = preparationTiming(state.stage, plan);
      const index = state.tour.i;
      if (tour?.[index]) detail = tour[index].label;
      const start = timing.tourHolds.slice(0, index).reduce((total, seconds) => total + seconds, 0);
      const end = tour && index < tour.length - 1 ? start + timing.tourHolds[index] : timing.seconds;
      progress = Math.min(1, (playback.elapsed - start) / Math.max(1, end - start));
      upcoming = state.stage !== 5 && playback.elapsed >= end - .85;
      next = tour?.[index + 1]?.label ?? ({ 2: '推荐产品与安装位置', 3: '核对项目配套数量', 6: '从首台设备开始施工' })[state.stage];
    }
    const phase = playback.paused ? 'paused' : playback.focusing ? 'focus' : upcoming && playback.auto ? 'next' : 'show';
    if (phase === 'focus') heading = '正在定位 · 镜头就位后继续';
    if (phase === 'paused') heading = '已暂停 · 可查看细节';
    if (phase === 'next') { heading = state.stage === 4 ? '本步完成 · 接下来' : '接下来'; detail = next; }
    hint.dataset.phase = phase;
    if (phaseLabel.textContent !== heading) phaseLabel.textContent = heading;
    if (title.textContent !== detail) title.textContent = detail;
    meter.style.transform = `scaleX(${Math.max(0, progress)})`;
  }
  return { capture, tick };
}
