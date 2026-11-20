import { CLOUD_SCENARIOS, cloudFrame } from '../data/cloud-scenarios.js';
import { towerStaging } from '../data/tower-staging.js';
import { ZONE_VALVE_TIMELINE } from '../data/zone-valve-timeline.js';
import './benefits-presentation.css';

const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const percent = value => `${+Number(value).toFixed(2)}%`;

export function benefitResult(index, plan, quantity = {}) {
  const line = Number(plan.line);
  const metric = index.metric ?? plan.source?.metric;
  const scope = metric?.basis ?? ({ 185: '水冷柜机', 201: '典型区域空调', 221: '风机', 237: '风盘', 242: '客房空调' })[line] ?? plan.item;
  const system = metric?.system ?? '空调用电';
  const total = metric?.basis ? '项目总能耗' : '客户总用电';
  const conversionNote = metric?.basis
    ? '11/15 方案库预估、非实测；不同方案不可直接相加。图条仅示意层级，系统范围按项目计量边界核定。'
    : `省的是空调用电的 ${percent(index.a * index.b / 100)}，不是客户总用电；推算值、非实测，方案不能直接相加。客户与空调条长仅示意层级。`;
  const available = ![155, 161].includes(line) || towerStaging(quantity).standby.length > 0;
  if (available && line !== 78 && !plan.noEnergyPromise && Number.isFinite(index.a) && Number.isFinite(index.b)) {
    const saving = index.a * index.b / 100;
    const hvacWidth = 62;
    return `<div class="lib-fxconv"><div class="lib-nest" role="img" aria-label="${escape(scope)}预计节能 ${percent(index.a)}，占${escape(system)} ${percent(index.b)}，换算${escape(system)}节省 ${percent(saving)}。图条仅示意层级。">
      <div><i style="width:100%"></i><span>${escape(total)}</span></div>
      <div class="ac"><i style="width:${hvacWidth}%"></i><span>${escape(system)}（算 100%）</span></div>
      <div class="it"><i style="width:${hvacWidth * index.b / 100}%"></i><span>${escape(scope)} 占 ${percent(index.b)}</span></div>
      <div class="sv"><i style="width:max(3px, ${hvacWidth * saving / 100}%)"></i><span>省下 ${percent(index.a)} → ${escape(system)}少 ${percent(saving)}</span></div>
    </div><div class="lib-eqn"><div><span>${escape(scope)}节能 <b>${percent(index.a)}</b></span><i>×</i><span>占${escape(system)} <b>${percent(index.b)}</b></span><i>≈</i><span class="hl">${escape(system)}省 <b>${percent(saving)}</b></span></div>
      <small>${escape(conversionNote)}${escape(plan.benefitNote ?? '')}</small></div></div>`;
  }
  let title = '本项预计节能';
  let result = `${escape(scope)}节能 <b>${percent(index.a)}</b>`;
  let basis = `能耗基准：${scope}的能耗`;
  let note = '原方案预估；实际节能效果以同负荷、同舒适条件下的项目计量为准。';
  if ([155, 161].includes(line) && !towerStaging(quantity).standby.length) {
    title = '当前配置';
    result = '保持运行 · 不执行减台';
    note = '各水系统仅一台风机，保留必要散热；不据此推算减台节能率。';
  } else if (line === 78) {
    title = '本项效益';
    result = '移峰填谷';
    basis = '核算基准：电价时段与系统总能耗';
    note = '移峰不等于节电；需计入蓄冷损耗、泵耗及分时电价后核算。';
  } else if (plan.noEnergyPromise || index.a == null) {
    result = '节能率待核算';
    note = line === 185
      ? '供风变频为控制示意；整机更换收益需按同工况计量，不能由风机降频直接推算。'
      : '本地闭环与断网续控为本方案功能；原方案未给定节能率，需按项目核算。';
  }
  return `<div class="lib-fxbadge"><small>${title}</small><span>${result}</span><em>${escape(basis)}</em></div><div class="lib-fxnote">${escape(note)}</div>`;
}

export const benefitPlayButton = () => '<button type="button" class="lib-link lib-benefit-replay" data-lib-fxplay title="从头演示节能原理">再放一遍</button>';

function benefitSignals(plan, quantity) {
  const line = Number(plan.line), config = CLOUD_SCENARIOS[line];
  if (!config) return '';
  const result = cloudFrame(line, plan.fx?.dur ?? 5.8, plan.fx?.dur ?? 5.8, quantity);
  const inbound = config.forecast ? '天气预报 + 出塔水温 → 云平台' : config.direct ? '温控器 → 云平台' : config.sensorDirect ? '室内测点 → 云平台' : '现场数据 → 云平台';
  const outbound = config.direct ? `云平台 → ${config.control}` : `云平台 → ${config.gateway} → ${config.control}`;
  return `<div class="lib-benefit-signals" aria-label="节能联动"><span>${escape(inbound)}</span><span>${escape(outbound)}</span><span class="on">${escape(result.detail)}</span></div>`;
}

function explanationSteps(plan) {
  const kind = CLOUD_SCENARIOS[plan.line]?.kind;
  if (Number(plan.line) === 155) return [[0, .2, '获取天气预报'], [.2, .36, '复核出塔水温'], [.36, .52, '平台下发'], [.52, .8, '风机减台'], [.8, 1, '状态回传']];
  if ([161, 169].includes(Number(plan.line))) return [[0, .1, '采集水温与环境'], [.1, .26, '复核湿球与逼近度'], [.26, .4, Number(plan.line) === 169 ? '许可后降频' : '许可后减台'], [.4, .5, '节能运行回传'], [.5, .6, '负荷增加与升温'], [.6, .76, '保护恢复散热'], [.76, 1, '保护结果回传']];
  // Match the actual control timeline, including two separate demand/charge cycles.
  if (['storage', 'temperature', 'ba'].includes(kind)) return [0, 1].flatMap(cycle => [
    [cycle / 2, (cycle + .2) / 2, '采集上报'],
    [(cycle + .2) / 2, (cycle + .52) / 2, '平台判断与下发'],
    [(cycle + .52) / 2, (cycle + .8) / 2, '现场执行'],
    [(cycle + .8) / 2, (cycle + 1) / 2, '状态回传'],
  ]);
  if (kind === 'evaporative') return [[0, .2, '采集上报'], [.2, .52, '预冷许可'], [.52, .645, '泵阀执行'], [.645, .765, '高湿保护'], [.765, .882, '缺水保护'], [.882, 1, '恢复与回传']];
  if (kind === 'edge') return [[0, .2, '采集上报'], [.2, .4, '策略同步'], [.4, .82, '断网本地控制'], [.82, 1, '恢复与补传']];
  // The manifold valve uses its existing 5.8 s animation (valve motion at 4.2–5 s).
  if (Number(plan.line) === 59) {
    const { duration, upload, command, execute } = ZONE_VALVE_TIMELINE;
    return [[0, upload / duration, '采集上报'], [upload / duration, command / duration, '平台判断与下发'], [command / duration, execute / duration, '分区阀执行'], [execute / duration, 1, '状态回传']];
  }
  return [[0, .2, '采集上报'], [.2, .52, '平台判断与下发'], [.52, .8, '现场执行'], [.8, 1, '状态回传']];
}

export function createBenefitsPresentation({ state, library, panel, detail, banner, prev, next, plan, enabled = () => true, refresh }) {
  let step = -1;
  const active = () => enabled() && library.open && state.stage === 5;
  const playing = () => active() && step >= 0;
  const duration = () => plan()?.fx?.dur ?? 5.8;
  const revealScene = () => {
    if (window.parent !== window) window.parent.postMessage({ bbx: 'show-scene', line: plan().line }, location.origin);
  };
  const clearDemo = () => {
    panel.classList.remove('lib-benefits-demo', 'lib-demo');
    document.body.classList.remove('lib-benefits-demo');
  };
  function reset() {
    if (step >= 0 || panel.classList.contains('lib-benefits-demo')) clearDemo();
    step = -1;
    library.fxStop = null;
    if (!enabled()) return;
    library.fxHold = false;
    if (state.stage === 5) {
      library.fxT = duration();
      library.fxDone = true;
      state.tour.auto = false;
      revealScene();
    }
  }
  function render() {
    if (!enabled()) return;
    banner.classList.remove('lib-fx4', 'lib-fxfull');
    banner.classList.add('lib-local-benefits');
    banner.classList.toggle('on', active() && !playing());
    if (!playing()) {
      if (active()) {
        detail.querySelector('.lib-benefit-signals')?.remove();
        detail.querySelector('.lib-say')?.insertAdjacentHTML('afterend', benefitSignals(plan(), library.qty));
      }
      return;
    }
    panel.classList.add('lib-demo', 'lib-benefits-demo');
    document.body.classList.add('lib-benefits-demo');
    const steps = explanationSteps(plan()), [start, end, label] = steps[step];
    const sample = cloudFrame(plan().line, (start + end) / 2 * duration(), duration(), library.qty);
    const message = sample?.detail ?? plan().fx?.text ?? '';
    detail.innerHTML = `<p class="lib-say"><button type="button" class="lib-fxend" data-lib-fxend>结束演示 ×</button><span class="lib-say-k">第 ${step + 1} / ${steps.length} 步 · ${label}</span><span class="lib-say-t">${escape(message)}</span></p>`;
    prev.disabled = step === 0;
    next.disabled = false;
    prev.title = '上一步原理';
    next.title = step === steps.length - 1 ? '结束演示' : '下一步原理';
    prev.setAttribute('aria-label', prev.title);
    next.setAttribute('aria-label', next.title);
  }
  function finish() {
    reset();
    refresh();
  }
  function go(offset) {
    const steps = explanationSteps(plan());
    const target = step + offset;
    if (target < 0) return;
    if (target >= steps.length) return finish();
    step = target;
    library.fxT = steps[step][0] * duration();
    // Stop just before the next semantic phase, including under reduced motion.
    library.fxStop = steps[step][1] * duration() - .001;
    library.fxDone = false;
    library.fxHold = false;
    state.tour.auto = false;
    render();
  }
  function start() {
    if (!active()) return;
    step = -1;
    go(1);
    revealScene();
  }
  function tick() {
    if (!enabled()) return;
    banner.classList.toggle('on', active() && !playing());
    if (playing()) {
      if (library.fxT >= library.fxStop) {
        library.fxT = library.fxStop;
        library.fxHold = true;
      }
    }
  }
  return { enabled, active, playing, reset, render, start, finish, go, tick };
}
