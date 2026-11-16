import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { publicProduct, productReady, relativeBounds } from './public-products.js';
import { detailPart } from './realism-assets.js';

export { THREE };
export const COLOR = { body: '#e0e5e3', steel: '#98a6ac', dark: '#344a52', supply: '#2e8ec2', recovery: '#8774b0', hot: '#dc9457', cool: '#35aeb3', wire: '#447778', signal: '#f0ad51' };
export const clamp = value => Math.max(0, Math.min(1, value));
export const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };
const loader = new GLTFLoader();
const assets = new Map();
const assetUrls = {
  A02FG: new URL('./assets/A02FG.glb', import.meta.url).href,
  pump: new URL('./assets/stainless-horizontal-pump.glb', import.meta.url).href,
};

export function surface(color, metalness = 0, roughness = .58) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

export function group(parent, position = [0, 0, 0], name = '') {
  const object = new THREE.Group();
  object.position.set(...position);
  object.name = name;
  parent.add(object);
  return object;
}

export function box(parent, dimensions, position, material = COLOR.body, radius = .014) {
  const geometry = radius ? new RoundedBoxGeometry(...dimensions, 2, Math.min(radius, ...dimensions.map(value => value / 3))) : new THREE.BoxGeometry(...dimensions);
  const mesh = new THREE.Mesh(geometry, typeof material === 'string' ? surface(material, material === COLOR.steel ? 1 : 0) : material);
  mesh.position.set(...position);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function cylinder(parent, from, to, radius, material = COLOR.steel, segments = 16) {
  const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), segments), typeof material === 'string' ? surface(material, material === COLOR.steel ? 1 : 0, .42) : material);
  mesh.position.copy(start).lerp(end, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

export function pipe(parent, points, radius, color, name = '') {
  const path = new THREE.CurvePath();
  const vertices = points.map(point => new THREE.Vector3(...point)).filter((point, index, source) => index === 0 || point.distanceToSquared(source[index - 1]) > 1e-12);
  let start = vertices[0];
  for (let index = 1; index < vertices.length - 1; index++) {
    const corner = vertices[index];
    const incoming = corner.clone().sub(vertices[index - 1]);
    const outgoing = vertices[index + 1].clone().sub(corner);
    const bend = Math.min(radius * 3, incoming.length() * .3, outgoing.length() * .3);
    const entry = corner.clone().addScaledVector(incoming.normalize(), -bend);
    const exit = corner.clone().addScaledVector(outgoing.normalize(), bend);
    path.add(new THREE.LineCurve3(start, entry));
    path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
    start = exit;
  }
  path.add(new THREE.LineCurve3(start, vertices.at(-1)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(24, Math.ceil(path.getLength() * 18)), radius, 10, false), typeof color === 'string' ? surface(color, 0, .48) : color);
  mesh.castShadow = true;
  mesh.name = name;
  mesh.userData.path = path;
  mesh.userData.indexCount = mesh.geometry.index.count;
  parent.add(mesh);
  return mesh;
}

export function fins(parent, count, dimensions, placement, material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...dimensions), material, count);
  const transform = new THREE.Object3D();
  for (let index = 0; index < count; index++) {
    const { position, angle = 0 } = placement(index);
    transform.position.set(...position);
    transform.rotation.set(0, 0, angle);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function fan(parent, position, radius) {
  const root = group(parent, position, 'original-axial-fan');
  const coated = surface('#3f5056', 0, .53), grille = surface('#8b999b', 1, .45);
  cylinder(root, [0, -.035, 0], [0, .035, 0], radius, '#233338', 48);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * .97, .028, 8, 48), coated);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = .035;
  root.add(collar);
  const rotor = group(root, [0, .045, 0], 'swept-axial-fan-rotor');
  cylinder(rotor, [0, 0, 0], [0, .095, 0], radius * .19, coated, 24);
  cylinder(rotor, [0, .095, 0], [0, .105, 0], radius * .125, grille, 24);
  const positions = [], indices = [];
  for (let radialIndex = 0; radialIndex <= 8; radialIndex++) {
    const radial = radialIndex / 8;
    for (let chordIndex = 0; chordIndex <= 4; chordIndex++) {
      const chord = chordIndex / 4 - .5;
      const angle = radial * .8 + chord * (.55 - radial * .22);
      const distance = radius * (.16 + radial * .73);
      positions.push(Math.sin(angle) * distance, .04 + chord * .09 + radial * .015, Math.cos(angle) * distance);
      if (radialIndex < 8 && chordIndex < 4) {
        const first = radialIndex * 5 + chordIndex;
        indices.push(first, first + 5, first + 1, first + 1, first + 5, first + 6);
      }
    }
  }
  const bladeGeometry = new THREE.BufferGeometry();
  bladeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bladeGeometry.setIndex(indices);
  bladeGeometry.computeVertexNormals();
  const bladeMaterial = surface('#617174', 0, .48);
  bladeMaterial.side = THREE.DoubleSide;
  for (let bladeIndex = 0; bladeIndex < 7; bladeIndex++) {
    const blade = new THREE.Mesh(bladeGeometry, bladeMaterial);
    blade.rotation.y = bladeIndex * Math.PI * 2 / 7;
    blade.castShadow = true;
    rotor.add(blade);
  }
  for (const proportion of [.2, .34, .48, .62, .76, .9, 1.02]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * proportion, .006, 6, 48), grille);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = .17;
    root.add(ring);
  }
  for (let spokeIndex = 0; spokeIndex < 8; spokeIndex++) {
    const angle = spokeIndex * Math.PI / 4;
    cylinder(root, [Math.cos(angle) * radius, .17, Math.sin(angle) * radius], [0, .17, 0], .007, grille, 8);
    if (spokeIndex % 2 === 0) {
      const horizontal = Math.cos(angle) * radius * 1.02, forward = Math.sin(angle) * radius * 1.02;
      box(root, [.065, .018, .065], [horizontal, .163, forward], grille, .007);
      cylinder(root, [horizontal, .17, forward], [horizontal, .185, forward], .015, grille, 6);
    }
  }
  return rotor;
}

export function product(parent, id, position, size, ready) {
  const holder = group(parent, position, 'library-product-' + id);
  const loading = assetUrls[id] ? (assets.get(id) ?? (() => {
    const request = loader.loadAsync(assetUrls[id]);
    assets.set(id, request);
    return request;
  })()).then(result => result.scene.clone(true)) : (() => {
    const object = publicProduct(id);
    return productReady(object).then(() => object);
  })();
  const promise = loading.then(object => {
    holder.add(object);
    const original = relativeBounds(object, holder);
    const dimensions = original.getSize(new THREE.Vector3());
    const factor = Math.min(...size.map((value, axis) => value / Math.max(.000001, dimensions.getComponent(axis))));
    object.scale.multiplyScalar(factor);
    const center = original.getCenter(new THREE.Vector3()).multiplyScalar(factor);
    object.position.sub(center);
    object.traverse(part => {
      if (!part.isMesh) return;
      part.material = Array.isArray(part.material) ? part.material.map(material => material.clone()) : part.material.clone();
      part.castShadow = part.receiveShadow = true;
    });
    holder.userData.bodySize = dimensions.multiplyScalar(factor);
    holder.userData.actualModel = id;
    holder.userData.assetModel = object;
    return holder;
  });
  holder.userData.ready = promise;
  ready.push(promise);
  return holder;
}

export function valve(parent, position, ready) {
  const root = group(parent, position, 'pre-cooling-branch-valve');
  const detailed = detailPart(root, 'MotorizedGlobeValve', { scale: .5, rotation: [Math.PI / 2, Math.PI / 2, 0] });
  root.userData.ready = detailed.userData.ready;
  ready.push(detailed.userData.ready);
  const pointer = box(root, [.06, .012, .009], [0, 0, .203], '#d7e1ab', .002);
  return { root, pointer };
}

export function flow(parent, points, color, count = 9) {
  const root = group(parent);
  const path = new THREE.CurvePath();
  points.slice(1).forEach((point, index) => path.add(new THREE.LineCurve3(new THREE.Vector3(...points[index]), new THREE.Vector3(...point))));
  const geometry = new THREE.ConeGeometry(.035, .12, 7);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .7 });
  const arrows = Array.from({ length: count }, () => { const mesh = new THREE.Mesh(geometry, material); root.add(mesh); return mesh; });
  const vertical = new THREE.Vector3(0, 1, 0);
  return { root, update(seconds, active = true, rate = .28) {
    root.visible = active;
    if (!active) return;
    arrows.forEach((arrow, index) => {
      const phase = (seconds * rate + index / count) % 1;
      arrow.position.copy(path.getPointAt(phase));
      arrow.quaternion.setFromUnitVectors(vertical, path.getTangentAt(phase).normalize());
    });
  } };
}

export function mute(root, amount) {
  if (root.userData.mute === amount) return;
  root.userData.mute = amount;
  const processed = new Set();
  root.traverse(object => {
    if (!object.isMesh) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (processed.has(material)) continue;
      processed.add(material);
      material.userData.baseOpacity ??= material.opacity;
      material.opacity = material.userData.baseOpacity * amount;
      const transparent = amount < 1 || material.userData.baseOpacity < 1;
      if (transparent !== material.transparent) {
        material.transparent = transparent;
        material.needsUpdate = true;
      }
      material.depthWrite = amount > .5;
    }
    object.castShadow = amount > .5;
  });
}

export function bounds(...objects) {
  const result = new THREE.Box3();
  objects.filter(Boolean).forEach(object => {
    object.updateWorldMatrix(true, true);
    result.union(new THREE.Box3().setFromObject(object));
  });
  return result;
}
