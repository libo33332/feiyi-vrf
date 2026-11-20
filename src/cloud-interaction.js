import * as THREE from 'three';
import { CLOUD_SCENARIOS, cloudFrame } from '../data/cloud-scenarios.js';
import './cloud-interaction.css';

const svgNamespace = 'http://www.w3.org/2000/svg';
const colors = { upload: '#508eaf', decide: '#508eaf', command: '#b18a53', execute: '#b18a53', feedback: '#4c9a86', complete: '#4c9a86' };
const phaseSlots = { upload: 0, decide: 1, command: 1, execute: 2, feedback: 3, complete: 3 };

export function mountCloudInteraction(exhibit, { library, anchors, line = () => library.plan?.line }) {
  const overlay = document.createElement('div');
  overlay.className = 'cloud-interaction';
  overlay.hidden = true;
  overlay.innerHTML = `<svg aria-hidden="true"></svg><aside class="cloud-console" aria-label="云端联动示意"><header><svg viewBox="0 0 28 24" fill="none" aria-hidden="true"><path d="M8 19H21a5 5 0 0 0 .2-10 7.1 7.1 0 0 0-13.8-1A5.5 5.5 0 0 0 8 19Z" stroke="currentColor" stroke-width="1.4"/><path d="M14 9v7m-3-4 3-3 3 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>飞奕云平台</strong><small>联动示意</small><button type="button" aria-label="重演云端联动" title="重演云端联动">↻</button></header><div class="cloud-route"></div><div class="cloud-status" role="status" aria-live="polite"></div><p class="cloud-detail"></p><div class="cloud-phases" aria-hidden="true"><span>采集上报</span><span>策略下发</span><span>现场执行</span><span>状态回传</span></div></aside>`;
  document.body.append(overlay);
  const canvas = overlay.querySelector(':scope > svg');
  const card = overlay.querySelector('.cloud-console');
  const route = overlay.querySelector('.cloud-route');
  const status = overlay.querySelector('.cloud-status');
  const detail = overlay.querySelector('.cloud-detail');
  const steps = [...overlay.querySelectorAll('.cloud-phases span')];
  route.insertAdjacentHTML('afterend', `<section class="cloud-weather" aria-label="天气预报与出塔水温联动" hidden>
    <div class="cloud-weather-title"><svg viewBox="0 0 30 24" fill="none" aria-hidden="true"><circle cx="10" cy="8" r="4" stroke="currentColor" stroke-width="1.4"/><path d="M10 1v2M2 8h2M4 2l2 2m10-2-2 2M9 20h14a4 4 0 0 0 0-8 6 6 0 0 0-11-2 5 5 0 0 0-3 10Z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><strong>天气预报</strong><small>云端获取</small><span>转凉趋势</span></div>
    <div class="cloud-weather-samples">${Array.from({ length: 3 }, () => '<div><small></small><b></b></div>').join('')}</div>
    <svg class="cloud-weather-trend" viewBox="0 0 240 30" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6"/><circle r="2.5"/><circle r="2.5"/><circle r="2.5"/><circle data-weather-cursor r="4"/></svg>
    <div class="cloud-weather-water"><span>出塔水温 <b></b></span><strong></strong></div>
    <p class="cloud-weather-limit"></p><small class="cloud-weather-note">演示数据 · 未接实时接口</small>
  </section>`);
  const weather = overlay.querySelector('.cloud-weather');
  const weatherSamples = [...weather.querySelectorAll('.cloud-weather-samples > div')];
  const weatherTrend = weather.querySelector('.cloud-weather-trend path');
  const weatherDots = [...weather.querySelectorAll('.cloud-weather-trend circle')];
  const weatherTemperature = weather.querySelector('.cloud-weather-water b');
  const weatherPermission = weather.querySelector('.cloud-weather-water strong');
  const weatherLimit = weather.querySelector('.cloud-weather-limit');
  route.insertAdjacentHTML('afterend', `<section class="cloud-thermal" aria-label="湿球与逼近度联动" hidden>
    <div class="cloud-thermal-title"><strong>湿球 · 逼近度</strong><small>模拟工况</small></div>
    <p class="cloud-thermal-source"></p>
    <div class="cloud-thermal-equation"><span>出塔水温<b data-thermal="outlet"></b></span><i>−</i><span>湿球温度<b data-thermal="wetbulb"></b></span><i>=</i><span>逼近度<b data-thermal="approach"></b></span></div>
    <div class="cloud-thermal-decision"><strong></strong><span></span></div>
    <small class="cloud-thermal-limit"></small>
  </section>`);
  const thermal = overlay.querySelector('.cloud-thermal');
  const tracks = Array.from({ length: 3 }, () => {
    const path = document.createElementNS(svgNamespace, 'path');
    const dot = document.createElementNS(svgNamespace, 'circle');
    const halo = document.createElementNS(svgNamespace, 'circle');
    path.setAttribute('fill', 'none'); path.setAttribute('stroke-width', '1.25'); path.setAttribute('stroke-dasharray', '3 5'); path.setAttribute('opacity', '.32');
    dot.setAttribute('r', '3'); halo.setAttribute('r', '7'); halo.setAttribute('fill', 'none'); halo.setAttribute('stroke-width', '1'); halo.setAttribute('opacity', '.4');
    canvas.append(path, halo, dot);
    return { path, dot, halo };
  });
  const projected = new THREE.Vector3();
  let lastLine = null, nextFrame = 0;
  const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  overlay.querySelector('button').addEventListener('click', () => {
    if (library.stage !== 5) return;
    if (window.__lib?.replayFx) window.__lib.replayFx();
    else document.querySelector('[data-lib-replay]')?.click();
  });
  function point(object, viewport) {
    if (!object) return null;
    if (Array.isArray(object)) projected.set(...object);
    else {
      for (let parent = object; parent; parent = parent.parent) if (!parent.visible) return null;
      object.getWorldPosition(projected);
    }
    projected.project(exhibit.camera);
    if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) return null;
    return { x: viewport.left + (projected.x + 1) * viewport.width / 2, y: viewport.top + (1 - projected.y) * viewport.height / 2 };
  }
  function paint(track, start, end, progress, color) {
    const visible = !!start && !!end && progress >= 0 && progress <= 1;
    for (const element of Object.values(track)) element.style.display = visible ? '' : 'none';
    if (!visible) return;
    const bend = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - Math.min(42, Math.abs(start.x - end.x) * .12) };
    track.path.setAttribute('d', `M ${start.x} ${start.y} Q ${bend.x} ${bend.y} ${end.x} ${end.y}`);
    track.path.setAttribute('stroke', color); track.dot.setAttribute('fill', color); track.halo.setAttribute('stroke', color);
    const inverse = 1 - progress;
    const horizontal = inverse * inverse * start.x + 2 * inverse * progress * bend.x + progress * progress * end.x;
    const vertical = inverse * inverse * start.y + 2 * inverse * progress * bend.y + progress * progress * end.y;
    track.dot.setAttribute('cx', horizontal); track.dot.setAttribute('cy', vertical);
    track.halo.setAttribute('cx', end.x); track.halo.setAttribute('cy', end.y);
  }
  exhibit.onFrame(() => {
    const now = performance.now();
    if (now < nextFrame) return;
    nextFrame = now + 32;
    const selectedLine = Number(line());
    const config = CLOUD_SCENARIOS[selectedLine];
    const active = library.open && library.stage === 5 && !!config && document.querySelector('[data-labels]')?.getAttribute('aria-pressed') !== 'false';
    overlay.hidden = !active;
    if (!active) { delete overlay.dataset.phase; return; }
    const frame = cloudFrame(selectedLine, library.fxT, library.plan.fx.dur, library.qty);
    overlay.dataset.line = selectedLine;
    overlay.dataset.phase = frame.phase;
    overlay.dataset.complete = frame.complete;
    card.dataset.offline = frame.offline;
    card.dataset.weather = !!frame.forecast;
    card.dataset.thermal = !!frame.towerControl;
    weather.hidden = !frame.forecast;
    thermal.hidden = !frame.towerControl;
    const color = frame.offline ? '#a27e51' : frame.protection ? colors.feedback : colors[frame.phase];
    card.style.setProperty('--cloud-accent', color);
    if (lastLine !== selectedLine) {
      write(route, config.route ?? (config.direct ? `${config.gateway} ↔ 云平台` : `${config.control} ↔ ${config.gateway} ↔ 云平台`));
      card.title = config.guard;
      lastLine = selectedLine;
    }
    if (frame.forecast) {
      const forecast = frame.forecast;
      const high = Math.max(...forecast.samples.map(sample => sample.temperature));
      const low = Math.min(...forecast.samples.map(sample => sample.temperature));
      const points = forecast.samples.map((sample, index) => ({ x: 40 + index * 80, y: 5 + (high - sample.temperature) / Math.max(1, high - low) * 20 }));
      weatherSamples.forEach((sample, index) => {
        write(sample.querySelector('small'), forecast.samples[index].time);
        write(sample.querySelector('b'), `${forecast.samples[index].temperature} ℃`);
        weatherDots[index].setAttribute('cx', points[index].x);
        weatherDots[index].setAttribute('cy', points[index].y);
      });
      weatherTrend.setAttribute('d', points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' '));
      const cursor = Math.min(2, frame.local / .2 * 2), index = Math.min(1, Math.floor(cursor)), fraction = cursor - index;
      weatherDots[3].setAttribute('cx', points[index].x + (points[index + 1].x - points[index].x) * fraction);
      weatherDots[3].setAttribute('cy', points[index].y + (points[index + 1].y - points[index].y) * fraction);
      weather.dataset.permitted = forecast.permitted;
      write(weatherTemperature, `${forecast.outletTemperature.toFixed(1)} ℃`);
      write(weatherPermission, !forecast.capacity ? '单塔保持运行' : forecast.permitted ? '减台许可已确认' : '等待现场复核');
      write(weatherLimit, `出塔水温 ≤ ${forecast.outletLimit} ℃ 并满足现场许可 · 阈值按项目核定`);
    }
    if (frame.towerControl) {
      const control = frame.towerControl;
      thermal.dataset.permitted = control.permitted;
      write(thermal.querySelector('.cloud-thermal-source'), control.variableSpeed ? '湿球为演示输入 · 现场来源待核定' : `${control.temperature} ℃ / ${control.humidity}% RH → 近似计算湿球`);
      write(thermal.querySelector('[data-thermal="outlet"]'), `${control.outletTemperature.toFixed(1)} ℃`);
      write(thermal.querySelector('[data-thermal="wetbulb"]'), `${control.wetBulb.toFixed(1)} ℃`);
      write(thermal.querySelector('[data-thermal="approach"]'), `${control.approach.toFixed(1)} K`);
      write(thermal.querySelector('.cloud-thermal-decision strong'), !control.capacity ? '单塔保持运行' : control.recovery ? '升温保护 · 恢复散热' : control.permitted ? '节能许可满足' : '等待水温许可');
      write(thermal.querySelector('.cloud-thermal-decision span'), control.variableSpeed ? `${control.frequency.toFixed(0)} Hz` : `${control.action >= .98 ? control.staging.fans - control.staging.standby.length : control.staging.fans} 台运行`);
      write(thermal.querySelector('.cloud-thermal-limit'), `示例：出塔 ≤ ${control.outletLimit} ℃；逼近度目标 ${control.approachTarget} K，≤ ${control.approachLimit} K 允许${control.variableSpeed ? '降频' : '减台'}。阈值及保护按项目核定。`);
    }
    write(status, frame.status); write(detail, frame.detail);
    steps.forEach((step, index) => { step.dataset.reached = index <= phaseSlots[frame.phase]; });
    const viewport = exhibit.renderer.domElement.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const cloud = { x: cardRect.left + 26, y: cardRect.bottom - 9 };
    const objects = anchors?.() ?? {};
    const sensor = point(objects.sensor, viewport);
    const gateway = point(objects.gateway, viewport);
    const controller = point(objects.controller, viewport) ?? gateway;
    const equipment = point(objects.equipment, viewport);
    const marks = [sensor, gateway, controller, equipment, point(objects.fan, viewport), point(objects.valveController, viewport), point(objects.auxiliarySensor, viewport)];
    const blockers = [...document.querySelectorAll('.fs-panel, .lib-pick, .lib-menu, .lib-banner')].filter(element => element.getClientRects().length).map(element => element.getBoundingClientRect());
    for (let index = 0; index < marks.length; index++) {
      if (marks[index] && blockers.some(rect => marks[index].x >= rect.left && marks[index].x <= rect.right && marks[index].y >= rect.top && marks[index].y <= rect.bottom)) marks[index] = null;
    }
    const [sensorPoint, gatewayPoint, controllerPoint, equipmentPoint, fanPoint, valveControllerPoint, auxiliarySensorPoint] = marks;
    const segment = (start, end) => (frame.local - start) / (end - start);
    canvas.style.display = frame.complete ? 'none' : '';
    tracks.forEach(track => paint(track, null, null, -1, color));
    if (frame.forecast && !frame.forecast.permitted && ['command', 'execute'].includes(frame.phase)) return;
    if (frame.towerControl && !frame.towerControl.permitted && !frame.towerControl.recovery && ['command', 'execute'].includes(frame.phase)) return;
    if (config.groupControl) {
      (objects.group ?? []).slice(0, tracks.length).forEach((member, index) => {
        const control = point(member.controller, viewport), device = point(member.equipment, viewport);
        const clear = target => target && !blockers.some(rect => target.x >= rect.left && target.x <= rect.right && target.y >= rect.top && target.y <= rect.bottom);
        if (!clear(control)) return;
        if (frame.phase === 'upload') paint(tracks[index], control, cloud, segment(0, .2), color);
        else if (frame.phase === 'command') paint(tracks[index], cloud, control, segment(.36, .52), color);
        else if (frame.phase === 'execute' && clear(device)) paint(tracks[index], control, device, segment(.52, .8), color);
        else if (frame.phase === 'feedback') paint(tracks[index], control, cloud, segment(.8, 1), color);
      });
    } else if (frame.protection) {
      const progress = (frame.operationTime - (frame.operationTime < 4.4 ? 3.2 : 4.4)) / 1.2;
      paint(tracks[0], equipmentPoint, gatewayPoint, progress / .35, color);
      paint(tracks[1], gatewayPoint, cloud, (progress - .35) / .65, color);
    } else if (frame.offline) {
      paint(tracks[0], sensorPoint, controllerPoint, (frame.local - .4) / .22, '#4c9a86');
      paint(tracks[1], controllerPoint, equipmentPoint, (frame.local - .62) / .2, '#4c9a86');
    } else if (frame.phase === 'upload') {
      if (config.sensorDirect) paint(tracks[0], sensorPoint, cloud, segment(0, .2), color);
      else {
        if (!config.direct && sensorPoint && gatewayPoint) paint(tracks[0], sensorPoint, gatewayPoint, segment(0, .08), color);
        paint(tracks[1], gatewayPoint ?? sensorPoint, cloud, segment(config.direct ? 0 : .08, .2), color);
      }
      if (config.auxiliarySensorDirect) paint(tracks[2], auxiliarySensorPoint, cloud, segment(0, .2), color);
    } else if (frame.phase === 'command') {
      paint(tracks[0], cloud, config.separateControl ? controllerPoint : gatewayPoint, segment(.36, .46), color);
      if (!config.direct && !config.directCommand) paint(tracks[1], gatewayPoint, controllerPoint, segment(.46, .52), color);
    } else if (frame.phase === 'execute') {
      if (frame.temperature) {
        paint(tracks[0], valveControllerPoint, equipmentPoint, segment(.52, .68), color);
        paint(tracks[1], controllerPoint, fanPoint, segment(.68, .8), color);
      } else paint(tracks[0], controllerPoint, equipmentPoint, segment(.52, .8), color);
    } else if (frame.phase === 'feedback') {
      paint(tracks[0], equipmentPoint, config.separateControl ? controllerPoint : gatewayPoint, segment(.8, .88), color);
      paint(tracks[1], config.separateControl ? controllerPoint : gatewayPoint, cloud, segment(.88, 1), color);
    }
  });
  return { overlay };
}
