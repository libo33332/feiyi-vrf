import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const url = new URL('../public/models/electrical/chint-meanwell-din.glb', import.meta.url).href;
let loading;
export const BRANDED_ELECTRICAL = new Set(['MiniatureBreaker', 'ControlBreaker2P', 'Breaker1P', 'DINPowerSupply']);
export function loadElectricalComponents() {
  return loading ??= new GLTFLoader().loadAsync(url).then(asset => {
    asset.scene.traverse(object => { if (object.userData.assetKey) object.name = object.userData.assetKey; });
    return asset.scene;
  });
}
export function electricalPart(parent, key, { position = [0, 0, 0], scale = 1 } = {}) {
  const holder = new THREE.Group();
  holder.name = `detail-${key}`;
  holder.position.set(...position);
  holder.scale.setScalar(scale);
  holder.userData.componentKey = key;
  holder.userData.modelSource = 'Blender-CHINT-MEAN-WELL';
  holder.userData.ready = loadElectricalComponents().then(asset => {
    const original = asset.getObjectByName(key);
    if (!original) throw new Error(`电气元件未找到：${key}`);
    const model = original.clone(true);
    model.traverse(object => {
      if (!object.isMesh) return;
      object.material = Array.isArray(object.material) ? object.material.map(material => material.clone()) : object.material.clone();
      object.castShadow = object.receiveShadow = true;
    });
    holder.add(model);
    return holder;
  });
  parent.add(holder);
  return holder;
}
