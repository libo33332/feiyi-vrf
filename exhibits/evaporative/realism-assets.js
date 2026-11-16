import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BRANDED_ELECTRICAL, loadElectricalComponents } from '../../src/electrical-assets.js';

let loading;
const source = new URL('./assets/retrofit-components.glb', import.meta.url).href;

export function loadDetailedComponents() {
  loading ??= new GLTFLoader().loadAsync(source).then(asset => asset.scene);
  return loading;
}

export function detailPart(parent, key, { position = [0, 0, 0], scale = 1, rotation = [0, 0, 0] } = {}) {
  const holder = new THREE.Group();
  holder.name = `detail-${key}`;
  holder.position.set(...position);
  holder.rotation.set(...rotation);
  if (Array.isArray(scale)) holder.scale.set(...scale);
  else holder.scale.setScalar(scale);
  holder.userData.componentKey = key;
  holder.userData.modelSource = 'Blender-engineering-components';
  parent.add(holder);
  holder.userData.ready = (BRANDED_ELECTRICAL.has(key) ? loadElectricalComponents() : loadDetailedComponents()).then(asset => {
    const original = asset.getObjectByName(key);
    if (!original) throw new Error(`精细部件未找到：${key}`);
    const model = original.clone(true);
    model.traverse(object => {
      if (!object.isMesh) return;
      object.material = Array.isArray(object.material) ? object.material.map(material => material.clone()) : object.material.clone();
      object.castShadow = object.receiveShadow = true;
      object.userData.keep = true;
    });
    holder.add(model);
    return holder;
  });
  return holder;
}
