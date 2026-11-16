import * as THREE from 'three';

const ductMaterial = new THREE.MeshStandardMaterial({ color: '#d8ddd8', roughness: .72 });
const slotMaterial = new THREE.MeshStandardMaterial({ color: '#a6b1ae', roughness: .8 });
const cableMaterials = new Map();

export function cabinetCableCurve(points, bend = .012) {
  const vertices = points.map(coordinates => new THREE.Vector3(...coordinates))
    .filter((point, index, source) => index === 0 || point.distanceToSquared(source[index - 1]) > 1e-12);
  const curve = new THREE.CurvePath();
  let previous = vertices[0];
  for (let index = 1; index < vertices.length - 1; index++) {
    const corner = vertices[index];
    const incoming = corner.clone().sub(vertices[index - 1]);
    const outgoing = vertices[index + 1].clone().sub(corner);
    const radius = Math.min(bend, incoming.length() * .3, outgoing.length() * .3);
    const entry = corner.clone().addScaledVector(incoming.normalize(), -radius);
    const exit = corner.clone().addScaledVector(outgoing.normalize(), radius);
    if (previous.distanceToSquared(entry) > 1e-12) curve.add(new THREE.LineCurve3(previous, entry));
    curve.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
    previous = exit;
  }
  if (previous.distanceToSquared(vertices.at(-1)) > 1e-12) curve.add(new THREE.LineCurve3(previous, vertices.at(-1)));
  return curve;
}

export function cabinetRoute(start, end, { side, fromY, toY, depth = .055 }) {
  const channels = Math.abs(fromY - toY) < 1e-6 ? [] : [[side, fromY, depth], [side, toY, depth]];
  return [start, [start[0], fromY, start[2]], [start[0], fromY, depth],
    ...channels, [end[0], toY, depth],
    [end[0], toY, end[2]], end];
}

export function cabinetCable(parent, points, color = '#548b86', radius = .0028) {
  if (!cableMaterials.has(color)) cableMaterials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .65 }));
  const curve = cabinetCableCurve(points, radius * 3);
  const geometry = new THREE.TubeGeometry(curve, points.length * 12, radius, 6, false);
  const mesh = new THREE.Mesh(geometry, cableMaterials.get(color));
  mesh.name = 'duct-routed-cabinet-cable';
  mesh.userData.cabinetCable = true;
  mesh.userData.route = points;
  mesh.userData.path = curve;
  mesh.userData.indexCount = geometry.index.count;
  parent.add(mesh);
  return mesh;
}

export function cabinetDuct(parent, size, position) {
  const root = new THREE.Group();
  root.name = 'covered-slotted-wiring-duct';
  root.position.set(...position);
  root.userData.cabinetDuct = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(...size), ductMaterial);
  root.add(body);
  const vertical = size[1] > size[0];
  const length = vertical ? size[1] : size[0];
  const spacing = Math.min(.045, length / 3);
  const count = Math.max(1, Math.floor((length - spacing) / spacing));
  const slotSize = vertical ? [.007, .009, .001] : [.009, .007, .001];
  const slots = new THREE.InstancedMesh(new THREE.BoxGeometry(...slotSize), slotMaterial, count * 2);
  const placement = new THREE.Matrix4();
  for (let index = 0; index < count; index++) {
    const along = (index - (count - 1) / 2) * spacing;
    for (const [sideIndex, side] of [-1, 1].entries()) {
      placement.makeTranslation(vertical ? side * (size[0] / 2 - .005) : along,
        vertical ? along : side * (size[1] / 2 - .005), size[2] / 2 + .0006);
      slots.setMatrixAt(index * 2 + sideIndex, placement);
    }
  }
  slots.instanceMatrix.needsUpdate = true;
  root.add(slots);
  parent.add(root);
  return root;
}
