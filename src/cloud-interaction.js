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
    document.querySelector('[data-lib-replay]')?.click();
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
    const color = frame.offline ? '#a27e51' : frame.protection ? colors.feedback : colors[frame.phase];
    card.style.setProperty('--cloud-accent', color);
    if (lastLine !== selectedLine) {
      write(route, config.route ?? (config.direct ? `${config.gateway} ↔ 云平台` : `${config.control} ↔ ${config.gateway} ↔ 云平台`));
      card.title = config.guard;
      lastLine = selectedLine;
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
