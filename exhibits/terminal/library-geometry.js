import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRODUCTS } from '../../src/product-models.js';
import { detailPart } from './realism-assets.js';

export { THREE };
export const COLOR = { blue: '#2359a2', supply: '#2f7fe0', return: '#df8c42', air: '#6da89b', metal: '#9caeb3', dark: '#394e58', wall: '#e1e7e4', orange: '#db9652' };
const materials = new Map();
export function surface(color, metalness = 0, roughness = .68) {
  const key = [color, metalness, roughness].join(':');
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  return materials.get(key);
}
export function group(parent, position = [0, 0, 0], name = '') {
  const object = new THREE.Group(); object.position.set(...position); object.name = name; parent?.add(object); return object;
}
export function box(parent, size, position, color = COLOR.wall, radius = .015) {
  const geometry = radius ? new RoundedBoxGeometry(...size, 2, Math.min(radius, ...size.map(value => value / 4))) : new THREE.BoxGeometry(...size);
  const object = new THREE.Mesh(geometry, typeof color === 'string' ? surface(color) : color);
  object.position.set(...position); object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
}
export function cylinder(parent, start, end, radius, color = COLOR.metal, segments = 20) {
  const origin = new THREE.Vector3(...start), target = new THREE.Vector3(...end), direction = target.clone().sub(origin);
  const object = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), segments), typeof color === 'string' ? surface(color, .5, .35) : color);
  object.position.copy(origin.add(target).multiplyScalar(.5)); object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); object.castShadow = true; parent.add(object); return object;
}
export function path(parent, points, radius = .035, color = COLOR.metal) {
  const curve = new THREE.CurvePath(), vectors = points.map(point => new THREE.Vector3(...point));
  let previous = vectors[0];
  for (let index = 1; index < vectors.length - 1; index++) {
    const corner = vectors[index], incoming = corner.clone().sub(vectors[index - 1]), outgoing = vectors[index + 1].clone().sub(corner);
    const bend = Math.min(radius * 2.5, incoming.length() * .3, outgoing.length() * .3);
    const entry = corner.clone().addScaledVector(incoming.normalize(), -bend), exit = corner.clone().addScaledVector(outgoing.normalize(), bend);
    curve.add(new THREE.LineCurve3(previous, entry)); curve.add(new THREE.QuadraticBezierCurve3(entry, corner, exit)); previous = exit;
  }
  curve.add(new THREE.LineCurve3(previous, vectors.at(-1)));
  const material = typeof color === 'string' ? surface(color, color === COLOR.metal ? 1 : 0, .47) : color;
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 12, radius, 12, false), material); mesh.castShadow = true; parent.add(mesh); return mesh;
}
export function label(parent, value, position, width = 1.4, color = '#385463', background = '#ffffff') {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 144;
  const context = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true, toneMapped: false }));
  sprite.position.set(...position); sprite.scale.set(width, width * 144 / 768, 1); parent.add(sprite);
  let last;
  sprite.userData.update = text => {
    if (last === text) return; last = text;
    context.clearRect(0, 0, 768, 144); context.fillStyle = background; context.beginPath(); context.roundRect(3, 8, 762, 128, 14); context.fill();
    context.fillStyle = color; context.textAlign = 'center'; context.textBaseline = 'middle'; context.font = '500 43px "Microsoft YaHei",sans-serif'; context.fillText(text, 384, 74, 726); texture.needsUpdate = true;
  };
  sprite.userData.update(value); return sprite;
}
export function product(parent, id, position, width = .29) {
  const sourceId = ({ FQ23S: 'FQ23', FQ71: 'FQ71A' })[id] ?? id;
  const root = group(parent, position, 'library-product-' + id), definition = PRODUCTS.find(entry => entry.id === sourceId);
  root.userData.referenceOnly = sourceId !== id;
  if (definition && definition.source !== 'placeholder') {
    const model = definition.build(); root.add(model);
    const fit = () => {
      root.updateWorldMatrix(true, true);
      const inverse = root.matrixWorld.clone().invert(), bounds = new THREE.Box3();
      model.traverse(part => {
        if (!part.isMesh) return;
        part.geometry.computeBoundingBox();
        bounds.union(part.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld)));
      });
      const size = bounds.getSize(new THREE.Vector3()), factor = width / Math.max(size.x, size.y, size.z);
      model.scale.multiplyScalar(factor);
      model.position.sub(bounds.getCenter(new THREE.Vector3())).multiplyScalar(factor);
      root.userData.body = size.multiplyScalar(factor); root.userData.publicModel = sourceId;
    };
    root.userData.ready = model.userData.ready ? model.userData.ready.then(fit) : model.children.length ? Promise.resolve().then(fit) : new Promise((resolve, reject) => {
      const loaded = () => { model.removeEventListener('error', failed); fit(); resolve(); };
      const failed = event => { model.removeEventListener('loaded', loaded); reject(event.error ?? new Error('产品模型加载失败：' + id)); };
      model.addEventListener('loaded', loaded, { once: true });
      model.addEventListener('error', failed, { once: true });
    });
  } else {
    box(root, [width, width * .9, width * .48], [0, 0, 0], '#eef0eb');
    box(root, [width * .96, width * .87, width * .025], [0, 0, width * .196], '#b6c1bf', width * .035);
    box(root, [width * .93, width * .84, width * .04], [0, 0, width * .22], '#eef0eb', width * .035);
    box(root, [width * .89, width * .34, .008], [0, width * .09, width * .25], COLOR.blue);
    for (const side of [-1, 1]) {
      box(root, [width * .33, width * .045, width * .055], [0, side * width * .31, -width * .265], '#768384', .003);
      for (let index = 0; index < 5; index++) box(root, [width * .07, width * .012, width * .02], [side * width * .395, -.03 * width - index * width * .055, width * .249], '#8c9999', .001);
    }
    for (const side of [-1, 1]) for (let index = 0; index < 6; index++) {
      box(root, [width * .12, width * .14, width * .27], [-width * .34 + index * width * .136, side * width * .45, .004], '#85a86d');
      cylinder(root, [-width * .34 + index * width * .136, side * width * .45, width * .14], [-width * .34 + index * width * .136, side * width * .45, width * .15], width * .025, '#adb4ad', 8);
    }
    label(root, '飞奕 FEIYI', [0, width * .11, width * .265], width * .78, '#ffffff', COLOR.blue);
    root.userData.body = new THREE.Vector3(width, width * 1.04, width * .48); root.userData.schematic = true;
  }
  label(root, id + (root.userData.referenceOnly ? ' · 系列外形参考' : root.userData.schematic ? ' · 示意' : ''), [0, width * .74, .03], Math.max(.48, width * 1.9), COLOR.blue);
  return root;
}
export function rail(parent, position, length = .85) {
  const root = group(parent, position, 'DIN-rail');
  const galvanized = surface('#abb7bc', 1, .45);
  box(root, [length, .038, .008], [0, 0, 0], galvanized, .002);
  for (const height of [-.026, .026]) box(root, [length, .012, .028], [0, height, .012], galvanized, .002);
  for (let horizontal = -length * .42; horizontal < length * .46; horizontal += .07) box(root, [.035, .009, .0015], [horizontal, 0, .0045], '#64757e', .002);
  for (const horizontal of [-length * .4, length * .4]) cylinder(root, [horizontal, 0, .006], [horizontal, 0, .014], .009, surface('#b5bdc0', 1, .32), 6);
  return root;
}
export function fan(parent, position, radius = .5) {
  const root = group(parent, position, 'fan-module');
  const metal = surface('#a2afb4', 1, .39), polymer = surface('#3f5057', 0, .51);
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .91, radius * .32, 48, 1, true), metal);
  throat.rotation.x = Math.PI / 2; root.add(throat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * .045, 10, 48), metal); ring.position.z = radius * .17; root.add(ring);
  const rotor = group(root, [0, 0, 0], 'fan-rotor'); cylinder(rotor, [0, 0, -radius * .18], [0, 0, radius * .2], radius * .21, polymer);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(radius * .13, radius * .08); bladeShape.bezierCurveTo(radius * .44, radius * .16, radius * .71, radius * .41, radius * .82, radius * .34);
  bladeShape.bezierCurveTo(radius * .93, radius * .19, radius * .89, -.07 * radius, radius * .79, -.12 * radius);
  bladeShape.bezierCurveTo(radius * .5, -.03 * radius, radius * .31, -.06 * radius, radius * .14, -.1 * radius); bladeShape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, { depth: radius * .025, bevelEnabled: true, bevelThickness: radius * .008, bevelSize: radius * .008, bevelSegments: 2, curveSegments: 10 });
  for (let index = 0; index < 7; index++) {
    const pivot = group(rotor); pivot.rotation.z = index * Math.PI * 2 / 7;
    const blade = new THREE.Mesh(bladeGeometry, polymer); blade.rotation.y = -.28; blade.castShadow = true; pivot.add(blade);
  }
  for (let index = 1; index < 5; index++) {
    const guard = new THREE.Mesh(new THREE.TorusGeometry(radius * index / 5, radius * .009, 6, 40), metal);
    guard.position.z = radius * .3; root.add(guard);
  }
  for (const angle of [0, Math.PI / 3, Math.PI * 2 / 3]) {
    const horizontal = Math.cos(angle) * radius * .98, vertical = Math.sin(angle) * radius * .98;
    cylinder(root, [-horizontal, -vertical, radius * .31], [horizontal, vertical, radius * .31], radius * .012, metal, 8);
  }
  return { root, rotor };
}
export function valve(parent, position, electric = true, length = .42) {
  const root = group(parent, position, 'proportional-water-valve');
  root.userData.equipmentName = electric ? '电动调节阀' : '手动阀';
  const pointer = group(root, [0, electric ? .405 : .28, 0], 'valve-position-indicator');
  if (electric) {
    const body = detailPart(root, 'MotorizedGlobeValve'); root.userData.ready = body.userData.ready;
    box(pointer, [.024, .012, .09], [0, .007, .035], COLOR.blue, .003);
    return { root, pointer };
  }
  const valvePaint = surface('#647f88', 0, .5), steel = surface('#aab6bb', 1, .4);
  cylinder(root, [-length / 2, 0, 0], [length / 2, 0, 0], .086, valvePaint);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16), valvePaint); body.scale.set(1.1, 1, .84); root.add(body);
  for (const side of [-1, 1]) {
    const flangeCenter = side * length / 2;
    cylinder(root, [flangeCenter - .027, 0, 0], [flangeCenter + .027, 0, 0], .15, steel);
    cylinder(root, [flangeCenter - .003, 0, 0], [flangeCenter + .003, 0, 0], .152, '#343f40', 32);
    for (let index = 0; index < 8; index++) { const angle = index * Math.PI / 4; cylinder(root, [flangeCenter - .035, Math.sin(angle) * .117, Math.cos(angle) * .117], [flangeCenter + .035, Math.sin(angle) * .117, Math.cos(angle) * .117], .013, steel, 6); }
  }
  cylinder(root, [0, .055, 0], [0, .15, 0], .07, valvePaint);
  cylinder(root, [0, .15, 0], [0, .18, 0], .085, steel, 6);
  cylinder(root, [0, .18, 0], [0, .29, 0], .016, steel);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.15, .018, 10, 32), surface('#8d564d', 0, .58)); wheel.rotation.x = Math.PI / 2; pointer.add(wheel);
  for (let index = 0; index < 3; index++) {
    const angle = index * Math.PI * 2 / 3;
    cylinder(pointer, [0, 0, 0], [Math.cos(angle) * .15, 0, Math.sin(angle) * .15], .01, '#8d564d', 10);
  }
  cylinder(pointer, [0, -.012, 0], [0, .013, 0], .026, steel, 6);
  return { root, pointer };
}
export function flow(parent, points, color, count = 10) {
  const root = group(parent, [0, 0, 0], 'flow-markers'), curve = new THREE.CurvePath(), vectors = points.map(point => new THREE.Vector3(...point));
  vectors.slice(1).forEach((point, index) => curve.add(new THREE.LineCurve3(vectors[index], point)));
  const geometry = new THREE.ConeGeometry(.045, .13, 6), material = new THREE.MeshBasicMaterial({ color });
  const marks = Array.from({ length: count }, () => { const marker = new THREE.Mesh(geometry, material); root.add(marker); return marker; });
  return { root, update(time, amount = 1) { root.visible = amount > .02; for (const [index, marker] of marks.entries()) { const progress = (index / count + time * .1 * Math.max(amount, .05)) % 1; marker.position.copy(curve.getPoint(progress)); marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(progress)); marker.scale.setScalar(.65 + amount * .35); } } };
}
export function duct(parent, points, width = .4, height = .35) {
  const root = group(parent, [0, 0, 0], 'galvanized-flanged-duct');
  const galvanized = surface('#aebcc1', 1, .52), seam = surface('#727f85', 1, .6), gasket = surface('#4f6064', 0, .82);
  const vertices = points.map(point => new THREE.Vector3(...point)), corners = vertices.map(() => null);
  for (let index = 1; index < vertices.length - 1; index++) {
    const incoming = vertices[index].clone().sub(vertices[index - 1]), outgoing = vertices[index + 1].clone().sub(vertices[index]);
    const before = incoming.length(), after = outgoing.length();
    if (Math.min(before, after) < .001) continue;
    incoming.normalize(); outgoing.normalize();
    const angle = Math.acos(THREE.MathUtils.clamp(incoming.dot(outgoing), -1, 1));
    if (angle < .001 || angle > Math.PI - .001) continue;
    const trim = Math.min((Math.max(width, height) / 2 + .06) * Math.tan(angle / 2), before * .95, after * .95);
    corners[index] = { incoming, outgoing, angle, trim, axis: new THREE.Vector3().crossVectors(incoming, outgoing).normalize() };
  }
  for (let index = 0; index < vertices.length - 1; index++) {
    const available = vertices[index].distanceTo(vertices[index + 1]) - .002, required = (corners[index]?.trim ?? 0) + (corners[index + 1]?.trim ?? 0);
    if (required > available && available > 0) for (const corner of [corners[index], corners[index + 1]]) if (corner) corner.trim *= available / required;
  }
  const curve = new THREE.CurvePath(), straights = [];
  let start = vertices[0].clone(), distance = 0;
  for (let index = 1; index < vertices.length; index++) {
    const corner = corners[index], end = corner ? vertices[index].clone().addScaledVector(corner.incoming, -corner.trim) : vertices[index].clone();
    const length = start.distanceTo(end);
    if (length > .0001) {
      curve.add(new THREE.LineCurve3(start.clone(), end.clone()));
      straights.push({ start: start.clone(), end: end.clone(), length, distance }); distance += length;
    }
    if (corner) {
      const radius = corner.trim / Math.tan(corner.angle / 2), inward = new THREE.Vector3().crossVectors(corner.axis, corner.incoming);
      const center = end.clone().addScaledVector(inward, radius), radial = end.clone().sub(center), bend = new THREE.Curve();
      bend.getPoint = (progress, target = new THREE.Vector3()) => target.copy(radial).applyAxisAngle(corner.axis, corner.angle * progress).add(center);
      curve.add(bend); distance += bend.getLength();
      start = vertices[index].clone().addScaledVector(corner.outgoing, corner.trim);
    } else start = end;
  }
  if (!curve.curves.length) return root;
  const steps = Math.max(12, Math.ceil(distance / .045)), initialDirection = curve.getTangentAt(0).normalize();
  const initialRotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), initialDirection);
  curve.arcLengthDivisions = Math.max(200, steps * 2);
  curve.computeFrenetFrames = count => {
    const tangents = [], normals = [], binormals = [];
    for (let index = 0; index <= count; index++) {
      const tangent = curve.getTangentAt(index / count).normalize(); tangents.push(tangent);
      const normal = index ? normals[index - 1].clone() : new THREE.Vector3(1, 0, 0).applyQuaternion(initialRotation);
      if (index) {
        const axis = new THREE.Vector3().crossVectors(tangents[index - 1], tangent);
        if (axis.lengthSq() > 1e-12) normal.applyAxisAngle(axis.normalize(), Math.acos(THREE.MathUtils.clamp(tangents[index - 1].dot(tangent), -1, 1)));
      }
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
      normals.push(new THREE.Vector3().crossVectors(binormal, tangent).normalize()); binormals.push(binormal);
    }
    return { tangents, normals, binormals };
  };
  const outline = new THREE.Shape(), halfWidth = width / 2, halfHeight = height / 2, thickness = .004;
  outline.moveTo(-halfWidth - thickness, -halfHeight - thickness); outline.lineTo(halfWidth + thickness, -halfHeight - thickness); outline.lineTo(halfWidth + thickness, halfHeight + thickness); outline.lineTo(-halfWidth - thickness, halfHeight + thickness); outline.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-halfWidth + thickness, -halfHeight + thickness); opening.lineTo(-halfWidth + thickness, halfHeight - thickness); opening.lineTo(halfWidth - thickness, halfHeight - thickness); opening.lineTo(halfWidth - thickness, -halfHeight + thickness); opening.closePath(); outline.holes.push(opening);
  const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { steps, bevelEnabled: false, extrudePath: curve }), galvanized);
  shell.name = 'continuous-hollow-duct-shell'; shell.castShadow = shell.receiveShadow = true; root.add(shell);
  const frames = curve.computeFrenetFrames(steps);
  root.userData.bendCount = corners.filter(Boolean).length;
  for (const section of straights) {
    const direction = section.end.clone().sub(section.start).normalize();
    const frameIndex = Math.min(steps, Math.round((section.distance + section.length / 2) / distance * steps));
    const normal = frames.normals[frameIndex].clone().addScaledVector(direction, -frames.normals[frameIndex].dot(direction)).normalize();
    const binormal = new THREE.Vector3().crossVectors(direction, normal).normalize();
    const segment = group(root, section.start.clone().add(section.end).multiplyScalar(.5).toArray(), 'folded-duct-section');
    segment.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(normal, binormal, direction));
    for (const side of [-1, 1]) {
      box(segment, [.012, .014, section.length], [side * width / 2, -height / 2, 0], seam, .002);
    }
    const sections = section.length < .08 ? 0 : Math.max(1, Math.ceil(section.length / 1.35));
    for (let index = 0; index <= sections; index++) {
      const depth = sections ? -section.length / 2 + section.length * index / sections : 0;
      for (const side of [-1, 1]) {
        box(segment, [width + .055, .028, .038], [0, side * (height / 2 + .008), depth], galvanized, .002);
        box(segment, [.028, height + .055, .038], [side * (width / 2 + .008), 0, depth], galvanized, .002);
        box(segment, [width + .038, .006, .008], [0, side * (height / 2 + .024), depth], gasket, .001);
        for (const vertical of [-1, 1]) cylinder(segment, [side * (width / 2 + .009), vertical * (height / 2 + .009), depth - .024], [side * (width / 2 + .009), vertical * (height / 2 + .009), depth + .024], .009, seam, 6);
      }
    }
  }
  return root;
}
export function roomEnvelope(parent, width = 12, depth = 6.5) {
  box(parent, [width, .16, depth], [0, -.08, 0], '#d4dcd9'); box(parent, [width, 3.5, .12], [0, 1.75, -depth / 2], '#e2e7e2');
  for (let horizontal = -width / 2; horizontal < width / 2; horizontal += 1.2) box(parent, [.012, .005, depth], [horizontal, .004, 0], '#c2ceca', 0);
  for (const side of [-1, 1]) box(parent, [.12, .6, depth], [side * width / 2, .3, 0], '#ccd7d3');
}
