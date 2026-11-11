import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { sensorAsset } from "./sensors.js";
import { publicValve } from "./public-products.js";

const files = {
  services: new URL("../assets/electrical-services.glb", import.meta.url).href,
  fcu: new URL("../assets/fcu.glb", import.meta.url).href,
  ahu: new URL("../assets/ahu.glb", import.meta.url).href,
  strainer: new URL("../assets/y-strainer.glb", import.meta.url).href
};
const loader = new GLTFLoader();
const templates = new Map();

export function equipmentAsset(parent, kind, position = [0, 0, 0]) {
  if (["valve", "small", "ball"].includes(kind)) return publicValve(parent, position, { electric: kind !== "ball", radius: kind === "valve" ? .075 : .022, length: kind === "valve" ? .43 : .26 });
  if(kind.startsWith('sensor-')) return sensorAsset(parent,kind.slice(7),position);
  const group = new THREE.Group();
  group.name = "detail-" + kind;
  group.position.set(...position);
  parent.add(group);
  const parts = [];
  let reveal = false;
  let explode = false;
  let transparentCover = false;
  if (!templates.has(kind)) templates.set(kind, loader.loadAsync(files[kind]));
  const updateParts = () => {
    parts.forEach(part => {
      const role = part.userData.role;
      part.position.copy(part.userData.restPosition);
      if (role === "cover") {
        part.visible = !reveal || explode;
        if (reveal && explode) part.position.y += kind === "ahu" ? 0.65 : 0.2;
        for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
          material.transparent = transparentCover || part.userData.originalTransparency;
          material.opacity = transparentCover ? .16 : part.userData.originalOpacity;
          material.depthWrite = !transparentCover;
        }
      }
      if (role === "filter" && reveal) part.position.z += kind === "ahu" ? 0.85 : -0.18;
    });
  };
  const ready = templates.get(kind).then(gltf => {
    const instance = gltf.scene.clone(true);
    instance.traverse(part => {
      if (!part.isMesh) return;
      part.material = Array.isArray(part.material) ? part.material.map(material => material.clone()) : part.material.clone();
      part.castShadow = true;
      part.receiveShadow = true;
      part.userData.keep = true;
      part.userData.restPosition = part.position.clone();
      part.userData.originalOpacity = (Array.isArray(part.material) ? part.material[0] : part.material).opacity;
      part.userData.originalTransparency = (Array.isArray(part.material) ? part.material[0] : part.material).transparent;
      parts.push(part);
    });
    group.add(instance);
    updateParts();
    group.userData.loaded = true;
    return instance;
  });
  ready.catch(error => {
    group.userData.error = error.message;
    console.error("详细设备模型加载失败", kind, error);
    document.dispatchEvent(new CustomEvent("equipment-load-error", { detail: kind }));
  });
  return {
    group, parts, ready,
    reveal(value, exploded = false) { reveal = value; explode = exploded; updateParts(); },
    xray(value) { transparentCover = value; reveal = false; explode = false; updateParts(); },
    spin(delta, running = true) {
      if (!running) return;
      parts.forEach(part => {
        if (part.userData.role?.startsWith("rotor")) part.rotation[kind === "ahu" ? "z" : "x"] += delta * 12;
      });
    }
  };
}

export function detailedManualValve(parent, position, axis = "x", { scale = 1, r = .022 * scale, length = .26 * scale } = {}) {
  const detail = publicValve(parent, position, { electric: false, along: axis, radius: r, length });
  return { group: detail.group, handle: detail.pointer };
}

export function detailedStrainer(parent, position, scale = 1) {
  const detail = equipmentAsset(parent, "strainer", position);
  detail.group.scale.setScalar(scale);
  detail.group.rotation.y = Math.PI;
  return detail.group;
}

export function detailedValveBody(parent, position, { r = .075, along = "z", scale = 1, length = (r < .065 ? .26 : .43) * scale } = {}) {
  const detail = publicValve(parent, position, { along, radius: r, length });
  const top = [position[0], position[1] + detail.motor.position.y, position[2]];
  top.detail = detail;
  top.along = along;
  return top;
}

export function detailedActuator(parent, position) {
  const detail = position.detail;
  if (!detail) throw new Error("执行器必须使用对应公共阀体的安装接口");
  return { g: detail.motor, pointer: detail.pointer, detail };
}
