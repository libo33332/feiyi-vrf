import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const steel = new THREE.MeshStandardMaterial({ color: '#b4bdbd', metalness: 1, roughness: .34 });
const zinc = new THREE.MeshStandardMaterial({ color: '#929fa2', metalness: 1, roughness: .51 });
const white = new THREE.MeshStandardMaterial({ color: '#e5e8e5', metalness: 0, roughness: .46 });
const polymer = new THREE.MeshStandardMaterial({ color: '#bfc8c7', metalness: 0, roughness: .56 });
const dark = new THREE.MeshStandardMaterial({ color: '#303b40', metalness: 0, roughness: .76 });
const rubber = new THREE.MeshStandardMaterial({ color: '#343b3c', metalness: 0, roughness: .88 });
const point = values => new THREE.Vector3(...values);

function group(parent, name, position = [0, 0, 0]) {
  const holder = new THREE.Group();
  holder.name = name;
  holder.position.set(...position);
  parent.add(holder);
  return holder;
}

function mesh(parent, geometry, material, position = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}

function block(parent, dimensions, position, material = white, bevel = .004) {
  return mesh(parent, new RoundedBoxGeometry(...dimensions, 2, Math.min(bevel, ...dimensions.map(value => value * .2))), material, position);
}

function cylinder(parent, radius, length, position, material = steel, axis = 'y', segments = 24) {
  const object = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, segments), material, position);
  if (axis === 'z') object.rotation.x = Math.PI / 2;
  if (axis === 'x') object.rotation.z = Math.PI / 2;
  return object;
}

function beam(parent, start, finish, radius, material = steel) {
  const first = point(start), last = point(finish);
  const object = cylinder(parent, radius, first.distanceTo(last), first.clone().lerp(last, .5).toArray(), material, 'y', 8);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), last.sub(first).normalize());
  return object;
}

function ring(parent, radius, thickness, position, material = steel, axis = 'y') {
  const object = mesh(parent, new THREE.TorusGeometry(radius, thickness, 6, 48), material, position);
  if (axis === 'y') object.rotation.x = Math.PI / 2;
  if (axis === 'x') object.rotation.y = Math.PI / 2;
  return object;
}

function fasteners(parent, positions, { radius = .009, axis = 'z' } = {}) {
  const holder = group(parent, 'galvanized-fasteners');
  const orientation = new THREE.Quaternion();
  orientation.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis === 'z' ? new THREE.Vector3(0, 0, 1) : axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  for (const [size, length, offset, segments] of [[radius * 1.38, radius * .25, 0, 16], [radius, radius * .7, radius * .36, 6]]) {
    const batch = new THREE.InstancedMesh(new THREE.CylinderGeometry(size, size, length, segments), steel, positions.length);
    const matrix = new THREE.Matrix4();
    positions.forEach((position, index) => {
      const origin = point(position);
      origin[axis] += offset;
      matrix.compose(origin, orientation, new THREE.Vector3(1, 1, 1));
      batch.setMatrixAt(index, matrix);
    });
    batch.castShadow = batch.receiveShadow = true;
    batch.name = segments === 6 ? 'hex-heads' : 'flat-washers';
    holder.add(batch);
  }
  return holder;
}

function combineStatic(holder) {
  const batches = new Map();
  holder.updateMatrixWorld(true);
  const inverse = holder.matrixWorld.clone().invert();
  holder.traverse(object => {
    if (!object.isMesh || object.isInstancedMesh || !object.visible) return;
    const collection = batches.get(object.material) ?? [];
    collection.push(object);
    batches.set(object.material, collection);
  });
  batches.forEach((objects, material) => {
    if (objects.length < 2) return;
    const geometries = objects.map(object => {
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      return geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
    });
    const geometry = mergeGeometries(geometries, false);
    geometries.forEach(item => item.dispose());
    if (!geometry) return;
    const batch = mesh(holder, geometry, material);
    batch.name = `${holder.name}-surface-details`;
    objects.forEach(object => { object.removeFromParent(); object.geometry.dispose(); });
  });
}

export function pipeCurve(coordinates, radius) {
  const points = coordinates.map(point);
  const curve = new THREE.CurvePath();
  let current = points[0];
  for (let index = 1; index < points.length - 1; index++) {
    const vertex = points[index], previous = points[index - 1], next = points[index + 1];
    const distance = Math.min(radius * 2.6, vertex.distanceTo(previous) * .38, vertex.distanceTo(next) * .38);
    const entrance = vertex.clone().add(previous.clone().sub(vertex).normalize().multiplyScalar(distance));
    const exit = vertex.clone().add(next.clone().sub(vertex).normalize().multiplyScalar(distance));
    curve.add(new THREE.LineCurve3(current, entrance));
    curve.add(new THREE.QuadraticBezierCurve3(entrance, vertex, exit));
    current = exit;
  }
  curve.add(new THREE.LineCurve3(current, points.at(-1)));
  return curve;
}

export function detailedPipe(parent, coordinates, radius, color) {
  const holder = group(parent, 'fixed-pipe-route');
  const material = new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: .43 });
  const curve = pipeCurve(coordinates, radius);
  mesh(holder, new THREE.TubeGeometry(curve, Math.max(24, coordinates.length * 16), radius, 16, false), material);
  return holder;
}

export function flangeJoint(parent, position, radius, axis = 'z') {
  const holder = group(parent, 'bolted-pipe-flange', position);
  if (axis === 'y') holder.rotation.x = -Math.PI / 2;
  if (axis === 'x') holder.rotation.y = Math.PI / 2;
  cylinder(holder, radius * 1.6, .018, [0, 0, -.014], zinc, 'z');
  cylinder(holder, radius * 1.6, .018, [0, 0, .014], zinc, 'z');
  cylinder(holder, radius * 1.5, .008, [0, 0, 0], rubber, 'z');
  cylinder(holder, radius * 1.13, .065, [0, 0, -.024], steel, 'z');
  const positions = Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return [Math.cos(angle) * radius * 1.3, Math.sin(angle) * radius * 1.3, .027];
  });
  fasteners(holder, positions, { radius: radius * .115 });
  return holder;
}

export function refineCoolingTower(tower) {
  const body = tower.g.children.find(object => object.isMesh && object.geometry.parameters?.width === 2 && object.geometry.parameters?.height > 1.6);
  if (body) body.visible = false;
  tower.g.children.filter(object => object.isMesh && object.geometry.type === 'CircleGeometry').forEach(object => object.removeFromParent());
  const details = group(tower.g, 'tower-panel-base-and-fan-detail');
  block(details, [1.91, 1.57, 1.82], [0, 1.155, 0], dark);
  for (const side of [-1, 1]) {
    for (const horizontal of [-.492, .492]) {
      block(details, [.968, 1.635, .035], [horizontal, 1.151, side * .99], white, .006);
      const face = group(details, 'folded-casing-panel', [horizontal, 1.151, side * 1.012]);
      if (side < 0) face.rotation.y = Math.PI;
      for (const edge of [-.453, .453]) block(face, [.016, 1.58, .008], [edge, 0, .002], polymer);
      fasteners(face, [-.44, .44].flatMap(column => [-.72, -.24, .24, .72].map(elevation => [column, elevation, .011])), { radius: .008 });
    }
    for (const depth of [-.93, .93]) block(details, [.08, 1.73, .065], [side * 1.02, 1.17, depth], zinc);
    block(details, [.09, .06, 1.96], [side * 1.025, .58, 0], zinc);
    block(details, [.09, .06, 1.96], [side * 1.025, 1.91, 0], zinc);
    for (const horizontal of [-.8, .8]) {
      const position = [horizontal, .05, side * .86];
      block(details, [.27, .035, .26], [horizontal, .0175, side * .86], rubber);
      block(details, [.28, .018, .27], position, zinc);
      fasteners(details, [-.095, .095].flatMap(offsetX => [-.085, .085].map(offsetZ => [horizontal + offsetX, .064, side * .86 + offsetZ])), { radius: .012, axis: 'y' });
    }
    block(details, [1.93, .055, .06], [0, .12, side * .88], zinc);
  }
  const hatch = group(details, 'gasketed-tower-service-hatch', [-.48, 1.12, 1.025]);
  block(hatch, [.7, 1.12, .018], [0, 0, 0], rubber);
  block(hatch, [.677, 1.095, .022], [0, 0, .014], white);
  for (const elevation of [-.35, .35]) cylinder(hatch, .016, .105, [-.32, elevation, .033], zinc);
  block(hatch, [.021, .135, .035], [.253, 0, .044], dark);
  cylinder(hatch, .012, .01, [.253, -.1, .05], steel, 'z');
  fasteners(hatch, [-.29, .29].flatMap(horizontal => [-.48, .48].map(elevation => [horizontal, elevation, .032])), { radius: .008 });
  flangeJoint(details, [0, .1872, 1.057], .075);
  const top = 1.992;
  const grille = group(details, 'physical-fan-safety-grille', [0, top + .588, 0]);
  for (const radius of [.095, .19, .285, .38, .475, .57, .66, .691]) ring(grille, radius, radius > .67 ? .012 : .0042, [0, 0, 0]);
  for (let index = 0; index < 12; index++) {
    const angle = index * Math.PI / 6;
    beam(grille, [0, .005, 0], [Math.cos(angle) * .685, .005, Math.sin(angle) * .685], .005);
  }
  fasteners(details, Array.from({ length: 12 }, (_, index) => [Math.cos(index * Math.PI / 6) * .7, top + .035, Math.sin(index * Math.PI / 6) * .7]), { radius: .013, axis: 'y' });
  ring(details, .683, .018, [0, top + .03, 0], polymer);
  ring(details, .682, .012, [0, top + .56, 0], polymer);
  for (const horizontal of [-.8, .8]) {
    fasteners(details, [-.82, 0, .82].map(depth => [horizontal, top + .145, depth]), { radius: .01, axis: 'y' });
  }
  tower.rotor.children.forEach(child => { if (child.geometry) child.geometry.dispose(); });
  tower.rotor.clear();
  tower.rotor.name = 'axial-cooling-rotor';
  cylinder(tower.rotor, .105, .15, [0, 0, 0], zinc);
  cylinder(tower.rotor, .07, .17, [0, 0, 0], dark);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(.095, -.025);
  bladeShape.bezierCurveTo(.24, -.075, .49, -.13, .605, -.085);
  bladeShape.quadraticCurveTo(.655, -.04, .61, .055);
  bladeShape.bezierCurveTo(.44, .11, .22, .086, .095, .025);
  bladeShape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, { depth: .014, bevelEnabled: true, bevelSize: .003, bevelThickness: .002, bevelSegments: 1, curveSegments: 6, steps: 1 });
  bladeGeometry.rotateX(-Math.PI / 2);
  for (let index = 0; index < 6; index++) {
    const blade = mesh(tower.rotor, bladeGeometry.clone(), zinc);
    blade.rotation.set(.17, index * Math.PI / 3, 0, 'YXZ');
  }
  bladeGeometry.dispose();
  combineStatic(details);
  return details;
}

export function pipeSupport(parent, [horizontal, elevation, depth], radius, direction = 'x') {
  const holder = group(parent, 'anchored-pipe-saddle', [horizontal, 0, depth]);
  block(holder, [.25, .036, .25], [0, .018, 0], zinc);
  block(holder, [.075, Math.max(.02, elevation - radius - .035), .075], [0, (elevation - radius + .035) / 2, 0], zinc);
  block(holder, [.22, .025, .12], [0, elevation - radius - .014, 0], zinc);
  ring(holder, radius + .012, .006, [0, elevation, 0], steel, direction);
  fasteners(holder, [-.085, .085].flatMap(offsetX => [-.085, .085].map(offsetZ => [offsetX, .043, offsetZ])), { radius: .01, axis: 'y' });
  return holder;
}

export function refineTowerPlumbing(holder, tower) {
  const details = group(holder, 'twin-inlet-manifold-fittings');
  for (const elevation of [1.08, 2.35]) flangeJoint(details, [0, elevation, 2.2], .065, 'y');
  for (const inlet of tower.inlets) {
    flangeJoint(details, [inlet[0], inlet[1], 1.055], .055);
    block(details, [.065, .36, .065], [inlet[0], 2.46, .83], zinc);
    block(details, [.065, .055, .38], [inlet[0], 2.63, .99], zinc);
    ring(details, .067, .006, [inlet[0], 2.65, 1.15], steel, 'y');
  }
  const riserSupport = group(details, 'offset-riser-support', [0, 0, 2.2]);
  block(riserSupport, [.24, .036, .24], [-.28, .018, 0], zinc);
  block(riserSupport, [.065, .95, .065], [-.28, .511, 0], zinc);
  block(riserSupport, [.21, .045, .065], [-.18, .96, 0], zinc);
  ring(riserSupport, .077, .006, [0, .96, 0], steel, 'y');
  fasteners(riserSupport, [-.365, -.195].flatMap(horizontal => [-.085, .085].map(depth => [horizontal, .043, depth])), { radius: .01, axis: 'y' });
  pipeSupport(details, [0, tower.outlet[1], 2.7], .075, 'z');
  flangeJoint(details, [0, tower.outlet[1], 2.15], .075);
  return details;
}

export function manualIsolation(parent, position) {
  const holder = group(parent, 'retained-manual-isolation-valve', position);
  cylinder(holder, .082, .1, [0, 0, 0], zinc);
  ring(holder, .082, .01, [0, -.043, 0], steel);
  ring(holder, .082, .01, [0, .043, 0], steel);
  cylinder(holder, .018, .12, [0, 0, .105], steel, 'z');
  block(holder, [.075, .075, .052], [0, 0, .1], dark);
  block(holder, [.24, .025, .025], [.075, 0, .172], new THREE.MeshStandardMaterial({ color: '#b95747', roughness: .56 }));
  cylinder(holder, .024, .012, [0, 0, .187], steel, 'z');
  return holder;
}

export function refineCabinet(cabinet) {
  const painted = new Map();
  cabinet.g.traverse(object => {
    if (!object.isMesh || Array.isArray(object.material)) return;
    const color = object.material.color?.getHexString();
    if (!['c9cdcf', 'd3d6d8'].includes(color)) return;
    if (!painted.has(object.material)) {
      const coating = object.material.clone();
      coating.metalness = 0;
      coating.roughness = .47;
      painted.set(object.material, coating);
    }
    object.material = painted.get(object.material);
  });
  const details = group(cabinet.g, 'cabinet-sheet-metal-hardware');
  const interior = group(cabinet.inside, 'cabinet-ducts-and-fasteners');
  const door = group(cabinet.pivot, 'cabinet-gasket-and-hinges');
  function resize(separators = []) {
  for (const parent of [details, interior, door]) {
    parent.traverse(object => { if (object.geometry) object.geometry.dispose(); });
    parent.clear();
  }
  const width = cabinet.w, height = cabinet.h, depth = cabinet.d;
  for (const horizontal of [-width / 2 + .04, width / 2 - .04]) {
    for (const longitudinal of [-depth / 2 + .04, depth / 2 - .04]) {
      block(details, [.16, .022, .13], [horizontal, -.336, longitudinal], zinc);
      fasteners(details, [[horizontal - .048, -.318, longitudinal], [horizontal + .048, -.318, longitudinal]], { radius: .011, axis: 'y' });
    }
    const ductX = Math.sign(horizontal) * (width / 2 - .11);
    block(interior, [.07, height - .2, .085], [ductX, height / 2, .0475], white);
    for (let height = .13; height < cabinet.h - .12; height += .043) {
      for (const side of [-1, 1]) block(interior, [.008, .008, .001], [ductX + side * .027, height, .091], zinc, .0005);
    }
  }
  for (const elevation of separators) {
    block(interior, [width - .22, .055, .085], [0, elevation, .0475], white);
    for (let horizontal = -width / 2 + .15; horizontal < width / 2 - .14; horizontal += .043) {
      for (const side of [-1, 1]) block(interior, [.009, .006, .001], [horizontal, elevation + side * .02, .091], zinc, .0005);
    }
  }
  fasteners(interior, [-width / 2 + .14, width / 2 - .14].flatMap(horizontal => [.075, height - .075].map(elevation => [horizontal, elevation, .008])), { radius: .011 });
  for (const elevation of [.15, height / 2, height - .15]) {
    cylinder(door, .022, .115, [.018, elevation, .013], steel);
    cylinder(door, .027, .018, [.018, elevation, .013], zinc);
  }
  for (const horizontal of [.038, width - .038]) block(door, [.012, height - .08, .014], [horizontal, height / 2, -.013], rubber);
  for (const elevation of [.038, height - .038]) block(door, [width - .07, .012, .014], [width / 2, elevation, -.013], rubber);
  for (const horizontal of [-.32, -.14, .14, .32].map(value => value * width)) {
    cylinder(details, .025, .035, [horizontal, -.018, .07], dark);
    cylinder(details, .029, .012, [horizontal, -.002, .07], polymer, 'y', 6);
  }
  combineStatic(details);
  combineStatic(interior);
  }
  details.userData.resize = resize;
  resize();
  return details;
}

export function refineWeatherMount(base, sensor) {
  const footing = group(base, 'outdoor-instrument-anchor-hardware');
  block(footing, [.25, .018, .25], [0, .09, 0], zinc);
  fasteners(footing, [-.087, .087].flatMap(horizontal => [-.087, .087].map(depth => [horizontal, .106, depth])), { radius: .012, axis: 'y' });
  cylinder(footing, .041, .11, [0, .15, 0], zinc);
  const bracket = group(sensor, 'outdoor-instrument-pole-bracket');
  for (const elevation of [.03, .2]) {
    block(bracket, [.17, .035, .02], [0, elevation, -.04], zinc);
    fasteners(bracket, [[-.061, elevation, -.023], [.061, elevation, -.023]], { radius: .009 });
  }
  block(bracket, [.38, .011, .24], [0, .51, .07], zinc);
  block(bracket, [.38, .014, .023], [0, .513, .183], white);
  cylinder(bracket, .012, .035, [.067, .006, .033], dark);
  cylinder(bracket, .016, .012, [.067, .022, .033], polymer, 'y', 6);
  detailedPipe(base, [[.067, 1.23, .093], [.08, 1.1, .12], [.052, .98, .1], [.038, .95, .025], [.038, .3, .025]], .0045, '#48575d');
  for (const elevation of [.5, .9]) ring(base, .03, .003, [0, elevation, 0], rubber);
  return bracket;
}

export function refineProbeMount(base) {
  const holder = group(base, 'welded-thermowell-and-cable-saddle');
  cylinder(holder, .041, .024, [0, .045, 0], zinc);
  cylinder(holder, .028, .09, [0, .07, 0], steel);
  ring(holder, .035, .004, [0, .065, 0], steel);
  ring(holder, .031, .004, [0, .101, 0], steel);
  block(holder, [.036, .03, .015], [.15, -.083, -.028], zinc);
  fasteners(holder, [[.15, -.083, -.017]], { radius: .005 });
  return holder;
}
