import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRODUCTS } from './product-models.js';
import { electricalPart } from './electrical-assets.js';
import { cabinetCable } from './cabinet-wiring.js';

const finish = (color, roughness = .58, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const steel = finish('#aab4b7', .42, .85);
const polymer = finish('#e5e5d9');
const graphite = finish('#34424a');
const copper = finish('#a68254', .5, .8);
let agedPaint;

function isolateMaterials(root) {
  const copies = new Map();
  const copy = material => {
    if (!copies.has(material)) copies.set(material, material.clone());
    return copies.get(material);
  };
  root.traverse(object => {
    if (object.isMesh) object.material = Array.isArray(object.material) ? object.material.map(copy) : copy(object.material);
  });
}

function block(parent, size, position, material) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(.004, ...size.map(value => value / 5))), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function cabinetLabel(parent, text, position, width = .3, height = .055) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 144;
  const context = canvas.getContext('2d');
  context.fillStyle = '#e8e9e0';
  context.fillRect(0, 0, 768, 144);
  context.fillStyle = '#244654';
  context.font = '500 64px "Microsoft YaHei",sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 384, 74, 738);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: .75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  label.position.set(...position);
  label.name = 'cabinet-label-' + text;
  parent.add(label);
  return label;
}

export function catalogCabinetPart(parent, id, position, size = [.24, .24, .16]) {
  const root = new THREE.Group();
  root.name = 'cabinet-product-' + id;
  root.position.set(...position);
  root.userData.productId = id;
  root.userData.referenceOnly = id === 'FQ31-TX';
  parent.add(root);
  const definition = PRODUCTS.find(product => product.id === id);
  if (!definition) throw new Error('柜内产品未找到：' + id);
  const model = definition.build();
  root.add(model);
  const loaded = model.userData.ready ?? (model.children.length ? Promise.resolve() : new Promise((resolve, reject) => {
    model.addEventListener('loaded', resolve, { once: true });
    model.addEventListener('error', event => reject(event.error), { once: true });
  }));
  root.userData.ready = loaded.then(() => {
    isolateMaterials(model);
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert(), bounds = new THREE.Box3();
    model.traverse(part => {
      if (!part.isMesh) return;
      part.geometry.computeBoundingBox();
      bounds.union(part.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld)));
    });
    const dimensions = bounds.getSize(new THREE.Vector3());
    const factor = Math.min(...size.map((maximum, index) => maximum / dimensions.getComponent(index)));
    model.scale.multiplyScalar(factor);
    model.position.sub(bounds.getCenter(new THREE.Vector3())).multiplyScalar(factor);
    root.userData.fittedSize = dimensions.multiplyScalar(factor).toArray();
    if (id === 'FQ31-TX') cabinetLabel(root, 'FQ31-TX', [0, -size[1] * .6, size[2] * .52], size[0] * 1.25, .04);
    return root;
  });
  return root;
}

export function oldCabinetMaterial() {
  if (agedPaint) return agedPaint.clone();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#c3b78d';
  context.fillRect(0, 0, 256, 512);
  for (let index = 0; index < 1700; index++) {
    const horizontal = (index * 73 + 19) % 256, vertical = (index * 97 + 11) % 512;
    context.fillStyle = index % 3 ? 'rgba(83,66,35,.035)' : 'rgba(248,237,198,.06)';
    context.fillRect(horizontal, vertical, 1 + index % 3, 2 + index % 4);
  }
  const stain = context.createLinearGradient(0, 0, 256, 0);
  stain.addColorStop(0, 'rgba(84,65,39,.28)');
  stain.addColorStop(.06, 'rgba(84,65,39,0)');
  stain.addColorStop(.93, 'rgba(84,65,39,0)');
  stain.addColorStop(1, 'rgba(84,65,39,.22)');
  context.fillStyle = stain;
  context.fillRect(0, 0, 256, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  agedPaint = new THREE.MeshStandardMaterial({ map: texture, roughness: .86, metalness: .02 });
  return agedPaint.clone();
}

export function markOriginalCabinet(cabinet) {
  cabinet.g.userData.cabinetOrigin = 'existing';
  cabinet.g.userData.hasFeiyiLogo = false;
  cabinet.g.userData.finish = 'aged-yellow';
}

export function cabinetBus(parent, points, color = '#548b86', radius = .0028) {
  return cabinetCable(parent, points, color, radius);
}

export function cabinetServiceRow(parent, { position = [0, 0, 0], width = .8, meter = true } = {}) {
  const root = new THREE.Group();
  root.name = 'cabinet-meter-protection';
  root.position.set(...position);
  root.userData.components = ['电表', '空开与回路保护', '中间继电器', '熔断端子', 'PE接地排', 'N零线排'];
  root.userData.wiring = '柜内布线示意，端子与回路按产品接线图核定';
  parent.add(root);
  const scale = width / .8;
  root.scale.setScalar(scale);
  block(root, [.8, .035, .014], [0, 0, -.05], steel);
  const meterPart = meter ? catalogCabinetPart(root, '电表', [-.255, .015, .055], [.23, .23, .14]) : null;
  if (meter) cabinetLabel(root, 'EM · 分项计量', [-.255, -.16, .135], .25, .035);
  const breaker = electricalPart(root, 'ControlBreaker2P', { position: [-.03, .012, -.025], scale: 1.8 });
  breaker.name = 'cabinet-control-circuit-breaker';
  cabinetLabel(root, 'QF · 控制电源', [-.03, -.16, .135], .22, .035);
  for (const horizontal of [.155]) {
    block(root, [.11, .19, .08], [horizontal, .01, 0], graphite);
    block(root, [.085, .13, .055], [horizontal, .025, .059], finish('#a6c0bd', .3));
    block(root, [.042, .046, .008], [horizontal, .02, .09], copper);
    for (const height of [-.068, .09]) for (const offset of [-.027, .027]) block(root, [.017, .015, .018], [horizontal + offset, height, .058], steel);
    cabinetLabel(root, 'KA · 隔离', [horizontal, -.16, .135], .12, .032);
  }
  for (const horizontal of [.267, .3, .333]) {
    block(root, [.03, .17, .09], [horizontal, .01, .005], polymer);
    block(root, [.022, .105, .035], [horizontal, .015, .067], graphite);
    block(root, [.023, .025, .015], [horizontal, .065, .09], finish('#b66e3d'));
    block(root, [.012, .055, .008], [horizontal, .006, .089], finish('#e2ddd1'));
    for (const vertical of [-.068, .09]) block(root, [.016, .012, .012], [horizontal, vertical, .058], steel);
  }
  cabinetLabel(root, 'FU · 熔断', [.3, -.16, .135], .12, .032);
  block(root, [.7, .026, .018], [0, -.23, .01], copper);
  for (let index = 0; index < 9; index++) {
    const horizontal = -.3 + index * .075;
    block(root, [.042, .035, .042], [horizontal, -.23, .03], index % 2 ? finish('#71965b') : finish('#c3ae5f'));
    block(root, [.014, .008, .004], [horizontal, -.23, .053], steel);
  }
  cabinetLabel(root, 'PE', [.35, -.23, .054], .05, .025);
  block(root, [.36, .025, .018], [.14, -.29, .01], copper);
  for (let index = 0; index < 5; index++) {
    const horizontal = -.01 + index * .075;
    block(root, [.043, .03, .033], [horizontal, -.29, .029], finish('#568ba6'));
    block(root, [.014, .008, .004], [horizontal, -.29, .048], steel);
  }
  cabinetLabel(root, 'N', [.35, -.29, .054], .05, .025);
  for (const [horizontal, color] of [[-.0462, '#6e5545'], [-.0138, '#568ba6']]) {
    const lane = horizontal < -.03 ? 0 : .008;
    cabinetBus(root, [[horizontal, .0894, .02], [horizontal, .13 + lane, .02], [horizontal, .13 + lane, -.035], [-.385, .13 + lane, -.035]], color, .002);
    cabinetBus(root, [[horizontal, -.0654, .02], [horizontal, -.12 - lane, .02], [horizontal, -.12 - lane, -.035], [-.385, -.12 - lane, -.035]], color, .002);
  }
  for (const [index, horizontal] of [.155, .3].entries()) cabinetBus(root, [[horizontal, -.068, .068], [horizontal, -.11 - index * .008, .068], [horizontal, -.11 - index * .008, -.035], [.385, -.11 - index * .008, -.035]], '#a88b60', .002);
  cabinetBus(root, [[-.3, -.23, .055], [-.385, -.23, .055], [-.385, -.32, .055]], '#83a64d', .003);
  isolateMaterials(root);
  root.userData.ready = Promise.all([meterPart?.userData.ready, breaker.userData.ready]);
  root.parts = { meter: meterPart, protection: breaker };
  return root;
}
