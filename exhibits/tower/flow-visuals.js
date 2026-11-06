import * as THREE from "three";
import { towerAppearance } from "./control-actions.mjs";

export function flowArrows(exhibit, points, radius, enabled) {
  const path = new THREE.CurvePath();
  points.slice(1).forEach((point, index) => {
    const start = new THREE.Vector3(...points[index]);
    const end = new THREE.Vector3(...point);
    if (start.distanceTo(end) > .001) path.add(new THREE.LineCurve3(start, end));
  });
  const length = path.getLength();
  const count = Math.max(2, Math.ceil(length / 1.25));
  const arrows = new THREE.InstancedMesh(new THREE.ConeGeometry(radius * 1.65, radius * 3.7, 4), new THREE.MeshBasicMaterial({ color: "#d7fff6", transparent: true, opacity: .95, toneMapped: false }), count);
  arrows.name = "water-flow-direction-arrows";
  arrows.frustumCulled = false;
  arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  exhibit.world.add(arrows);
  const helper = new THREE.Object3D();
  const vertical = new THREE.Vector3(0, 1, 0);
  let progress = 0;
  exhibit.onFrame((delta, result) => {
    const amount = Number(enabled(result));
    arrows.visible = amount > .02;
    if (!arrows.visible) return;
    progress = (progress + delta * (.35 + result.flowSpeed * .55) * amount / length) % 1;
    for (let index = 0; index < count; index += 1) {
      const position = (index / count + progress) % 1;
      helper.position.copy(path.getPoint(position));
      helper.quaternion.setFromUnitVectors(vertical, path.getTangent(Math.min(.9999, Math.max(.0001, position))).normalize());
      helper.updateMatrix();
      arrows.setMatrixAt(index, helper.matrix);
    }
    arrows.instanceMatrix.needsUpdate = true;
  });
  return arrows;
}

export function towerMotionIndicators(exhibit, towers) {
  const indicators = towers.map(tower => {
    const group = new THREE.Group();
    group.position.set(0, 2.72, 0);
    tower.g.add(group);
    const material = new THREE.MeshBasicMaterial({ color: "#327fc0", transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false });
    const track = new THREE.Mesh(new THREE.RingGeometry(.56, .6, 64), new THREE.MeshBasicMaterial({ color: "#8babb4", transparent: true, opacity: .17, side: THREE.DoubleSide, depthWrite: false }));
    track.rotation.x = -Math.PI / 2;
    group.add(track);
    const segments = Array.from({ length: 20 }, (_, index) => {
      const segment = new THREE.Mesh(new THREE.RingGeometry(.56, .6, 3, 1, index * Math.PI / 10, Math.PI / 10 * .78), material);
      segment.rotation.x = -Math.PI / 2;
      segment.position.y = .002;
      group.add(segment);
      return segment;
    });
    const particles = new THREE.InstancedMesh(new THREE.SphereGeometry(.025, 8, 6), material, 9);
    particles.frustumCulled = false;
    group.add(particles);
    return { material, segments, particles, phase: 0 };
  });
  const helper = new THREE.Object3D();
  exhibit.onFrame((delta, result) => {
    indicators.forEach((indicator, index) => {
      const speed = result.speeds[index];
      indicator.material.color.set(towerAppearance(result, index).color);
      indicator.segments.forEach((segment, segmentIndex) => { segment.visible = segmentIndex < Math.round(speed * 20); });
      indicator.particles.visible = speed > .01;
      indicator.phase = (indicator.phase + delta * speed * .9) % 1;
      for (let particleIndex = 0; particleIndex < 9; particleIndex += 1) {
        const rise = (indicator.phase + particleIndex / 9) % 1;
        const angle = particleIndex * 2.4;
        helper.position.set(Math.cos(angle) * .32, .04 + rise * .95, Math.sin(angle) * .32);
        helper.scale.setScalar(.6 + .6 * (1 - rise));
        helper.updateMatrix();
        indicator.particles.setMatrixAt(particleIndex, helper.matrix);
      }
      indicator.particles.instanceMatrix.needsUpdate = true;
    });
  });
}
