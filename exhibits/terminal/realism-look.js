import * as THREE from 'three';

export function applyRealismLook(exhibit) {
  if (exhibit.scene.userData.realismLighting) return;
  exhibit.scene.userData.realismLighting = true;
  exhibit.renderer.toneMappingExposure = .93;
  exhibit.scene.environmentIntensity = .82;
  exhibit.scene.traverse(object => {
    if (object.isHemisphereLight) {
      object.intensity = .38;
      object.groundColor.set('#a6afb4');
    }
  });
  if (exhibit.sun) {
    exhibit.sun.intensity = 2.3;
    exhibit.sun.position.set(-9, 15, 10);
    exhibit.sun.shadow.normalBias = .006;
    exhibit.sun.shadow.bias = -.00018;
    exhibit.sun.shadow.radius = 3;
  }
  const fill = new THREE.DirectionalLight('#d9e7f1', .48);
  fill.name = 'realism-soft-fill';
  fill.position.set(10, 5, 7);
  exhibit.scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', .8);
  rim.name = 'realism-edge-light';
  rim.position.set(2, 10, -12);
  exhibit.scene.add(rim);
}
