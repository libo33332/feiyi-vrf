import * as THREE from 'three';

const looks = new WeakMap();

export function setRealismLook(exhibit, enabled) {
  let original = looks.get(exhibit);
  if (!original && !enabled) return;
  if (!original) {
    const hemispheres = [];
    exhibit.scene.traverse(object => { if (object.isHemisphereLight) hemispheres.push({ object, intensity: object.intensity, groundColor: object.groundColor.clone() }); });
    original = { exposure: exhibit.renderer.toneMappingExposure, environment: exhibit.scene.environmentIntensity, hemispheres, sun: exhibit.sun ? { intensity: exhibit.sun.intensity, position: exhibit.sun.position.clone(), normalBias: exhibit.sun.shadow.normalBias, bias: exhibit.sun.shadow.bias, radius: exhibit.sun.shadow.radius } : null, enabled: false };
    looks.set(exhibit, original);
  }
  if (original.enabled === enabled) return;
  original.enabled = enabled;
  if (enabled) applyRealismLook(exhibit);
  else {
    exhibit.renderer.toneMappingExposure = original.exposure;
    exhibit.scene.environmentIntensity = original.environment;
    original.hemispheres.forEach(entry => { entry.object.intensity = entry.intensity; entry.object.groundColor.copy(entry.groundColor); });
    if (original.sun) {
      exhibit.sun.intensity = original.sun.intensity;
      exhibit.sun.position.copy(original.sun.position);
      Object.assign(exhibit.sun.shadow, { normalBias: original.sun.normalBias, bias: original.sun.bias, radius: original.sun.radius });
    }
    for (const name of ['realism-soft-fill', 'realism-edge-light']) exhibit.scene.getObjectByName(name)?.removeFromParent();
    exhibit.scene.userData.realismLighting = false;
  }
}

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
