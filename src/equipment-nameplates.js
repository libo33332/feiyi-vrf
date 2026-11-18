import * as THREE from 'three';
import './equipment-nameplates.css';

const names = {
  'inserted-return-temperature-probe': '回水温度探头',
  'retained-manual-isolation-valve': '手动隔离阀',
  'a8-original-manual-valve': '原手动阀',
  'sensor-duct': '回风温度探头',
  'pre-cooling-branch-valve': '预冷供水电动阀',
  'tank-float-level-switch': '浮球液位开关',
  'motorised-switching-valve': '电动切换阀',
  'flow-meter': '流量计',
};
const products = { '室外温湿度传感器': '室外温湿度', '4G温湿度': '4G 温湿度', F18G: 'F18G 温控器', F16G: 'F16G 温控器' };
const components = { PipeTemperatureProbe: '温度探头', PressureGauge: '压力表', PressureTransmitter: '压力传感器' };
const nameOf = object => object.userData.equipmentName ?? names[object.name] ?? products[object.userData.productId ?? object.userData.actualModel ?? object.name.replace(/^(library-product-|public-product-|product-)/, '')] ?? components[object.userData.componentKey];
const intersects = (first, second) => first.left < second.right + 6 && first.right > second.left - 6 && first.top < second.bottom + 6 && first.bottom > second.top - 6;
const labelWidth = text => 26 + Array.from(text).reduce((sum, letter) => sum + (/[^\x00-\x7F]/.test(letter) ? 10 : 6), 0);

export function mountEquipmentNameplates(exhibit, { root = exhibit.world, library, enabled = () => true } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'equipment-nameplates';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);
  const records = new Map(), bounds = new THREE.Box3(), partBounds = new THREE.Box3();
  const center = new THREE.Vector3(), anchor = new THREE.Vector3(), projected = new THREE.Vector3();
  const inverse = new THREE.Matrix4(), localMatrix = new THREE.Matrix4();
  let nextScan = 0, nextFrame = 0;
  function scan() {
    root.updateWorldMatrix(true, true);
    root.traverse(object => {
      const name = nameOf(object);
      if (!name || records.has(object)) return;
      for (let ancestor = object.parent; ancestor && ancestor !== root; ancestor = ancestor.parent) if (nameOf(ancestor)) return;
      bounds.makeEmpty();
      inverse.copy(object.matrixWorld).invert();
      const meshes = [];
      object.traverse(child => {
        if (!child.isMesh || !child.geometry) return;
        child.geometry.computeBoundingBox();
        localMatrix.multiplyMatrices(inverse, child.matrixWorld);
        bounds.union(partBounds.copy(child.geometry.boundingBox).applyMatrix4(localMatrix));
        meshes.push(child);
      });
      if (bounds.isEmpty()) return;
      const element = document.createElement('span');
      element.className = 'equipment-nameplate';
      element.dataset.kind = name.includes('阀') ? 'valve' : 'sensor';
      element.textContent = name;
      element.hidden = true;
      overlay.append(element);
      records.set(object, { object, element, name, bounds: bounds.clone(), meshes, width: labelWidth(name) });
    });
  }
  exhibit.onFrame(() => {
    const now = performance.now();
    if (now < nextFrame) return;
    nextFrame = now + 40;
    const active = enabled() && library.open && library.stage !== 6 && document.querySelector('[data-labels]')?.getAttribute('aria-pressed') !== 'false';
    overlay.hidden = !active;
    if (!active) return;
    if (now >= nextScan) { scan(); nextScan = now + 1000; }
    const viewport = exhibit.renderer.domElement.getBoundingClientRect();
    const occupied = Array.from(document.querySelectorAll('.fs-panel, .lib-pick, .lib-menu, .lib-crumbbar, .lib-banner, .cloud-console, .tag')).filter(element => {
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > .1;
    }).map(element => element.getBoundingClientRect()).filter(rect => rect.width && rect.height);
    const candidates = [];
    for (const record of records.values()) {
      record.element.hidden = true;
      const { object } = record;
      const text = object.userData.equipmentStatus ? `${record.name} · ${object.userData.equipmentStatus}` : record.name;
      if (record.element.textContent !== text) {
        record.element.textContent = text;
        record.width = labelWidth(text);
      }
      let visible = true, installing = false;
      for (let ancestor = object; ancestor; ancestor = ancestor.parent) {
        if (!ancestor.visible || ancestor.userData.nameplateHidden) { visible = false; break; }
        if (library.anim?.has(ancestor.userData.libraryMount)) installing = true;
      }
      if (!visible || !record.meshes.some(mesh => mesh.visible && (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).some(material => material.visible && material.opacity > .2))) continue;
      object.updateWorldMatrix(true, false);
      bounds.copy(record.bounds).applyMatrix4(object.matrixWorld);
      bounds.getCenter(center);
      projected.copy(center).project(exhibit.camera);
      if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) continue;
      anchor.set(center.x, bounds.max.y, center.z).project(exhibit.camera);
      const pixelHeight = Math.abs(anchor.y - projected.y) * viewport.height;
      if (pixelHeight < 5) continue;
      let left = Infinity, right = -Infinity;
      for (const horizontal of [bounds.min.x, bounds.max.x]) for (const vertical of [bounds.min.y, bounds.max.y]) for (const depth of [bounds.min.z, bounds.max.z]) {
        projected.set(horizontal, vertical, depth).project(exhibit.camera);
        const position = viewport.left + (projected.x + 1) * viewport.width / 2;
        left = Math.min(left, position);
        right = Math.max(right, position);
      }
      candidates.push({ ...record, left, right, x: viewport.left + (anchor.x + 1) * viewport.width / 2, y: viewport.top + (1 - anchor.y) * viewport.height / 2, priority: installing ? 0 : 1, distance: center.distanceToSquared(exhibit.camera.position) });
    }
    candidates.sort((first, second) => first.priority - second.priority || first.distance - second.distance || first.object.id - second.object.id);
    let count = 0;
    for (const record of candidates) {
      if (count >= 8) break;
      const width = record.width;
      const options = [[8, -27], [-width - 8, -27], [-width / 2, -36], [record.right - record.x + 8, 8], [record.left - record.x - width - 8, 8]];
      for (const [horizontal, vertical] of options) {
        const left = Math.round(record.x + horizontal), top = Math.round(record.y + vertical);
        const rect = { left, top, right: left + width, bottom: top + 22 };
        if (left < viewport.left + 12 || top < viewport.top + 76 || rect.right > viewport.right - 12 || rect.bottom > viewport.bottom - 12 || occupied.some(other => intersects(rect, other))) continue;
        record.element.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        record.element.style.width = `${width}px`;
        record.element.hidden = false;
        occupied.push(rect);
        count++;
        break;
      }
    }
  });
  return { overlay, records };
}
