import * as THREE from 'three';
import { installerHandGeometry } from './library-hand-geometry.js';

export function createInstallerHand(parent) {
  const root = new THREE.Group();
  root.name = 'evaporative-installation-hand';
  parent.add(root);
  const { geometry, contacts } = installerHandGeometry();
  const material = new THREE.MeshPhysicalMaterial({ color: '#7c9eae', vertexColors: true, transparent: true, opacity: .36, roughness: .86, depthWrite: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 99;
  mesh.frustumCulled = false;
  root.add(mesh);
  root.scale.setScalar(.68);
  const contact = new THREE.Vector3();
  function pose(grip, gesture = 'grasp') {
    const amount = THREE.MathUtils.clamp(grip, 0, 1);
    contact.set(0, 0, 0);
    for (const [name, index] of Object.entries(mesh.morphTargetDictionary)) {
      const weight = name === gesture ? amount : name === 'relaxed' ? 1 - amount : 0;
      mesh.morphTargetInfluences[index] = weight;
      contact.addScaledVector(contacts[name], weight);
    }
  }
  function placeAt(point) {
    root.position.copy(point).sub(contact.clone().multiply(root.scale).applyQuaternion(root.quaternion));
  }
  return { root, mesh, pose, placeAt, setOpacity(amount) { material.opacity = .36 * amount; } };
}
