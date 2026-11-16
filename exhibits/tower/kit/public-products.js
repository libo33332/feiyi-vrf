import { THREE } from "../../../src/scene-kit.js";
import { PRODUCTS } from "../../../src/product-models.js";

export function publicProduct(id, scale = 1) {
  const definition = PRODUCTS.find(product => product.id === id);
  if (!definition) throw new Error("公共产品不存在：" + id);
  const model = definition.build();
  model.name = "product-" + id;
  model.scale.setScalar(.001 * scale);
  model.userData.publicProduct = id;
  model.userData.modelSource = "src/product-models.js";
  return model;
}

export function productReady(model) {
  const loadingError = error => new Error("公共产品未载入：" + model.userData.publicProduct, { cause: error });
  if (model.userData.ready) return model.userData.ready.then(() => model, error => { throw loadingError(error); });
  if (model.children.length) return Promise.resolve(model);
  return new Promise((resolve, reject) => {
    function cleanup() {
      model.removeEventListener("loaded", loaded);
      model.removeEventListener("error", failed);
    }
    function loaded() {
      cleanup();
      resolve(model);
    }
    function failed(event) {
      cleanup();
      reject(loadingError(event.error));
    }
    model.addEventListener("loaded", loaded);
    model.addEventListener("error", failed);
  });
}

export function relativeBounds(object, root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const bounds = new THREE.Box3();
  object.traverse(part => {
    if (!part.isMesh) return;
    part.geometry.computeBoundingBox();
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld);
    bounds.union(part.geometry.boundingBox.clone().applyMatrix4(transform));
  });
  return bounds;
}

export function wallProduct(id, scale = 1) {
  const group = new THREE.Group();
  const model = publicProduct(id, scale);
  group.add(model);
  group.userData.ready = productReady(model).then(() => {
    const bounds = relativeBounds(model, group);
    model.position.z -= bounds.min.z;
    return model;
  });
  group.userData.ready.catch(error => console.error(error));
  return group;
}

export function publicValve(parent, position, { electric = true, along = "x", radius = .075, length = .43 } = {}) {
  const group = new THREE.Group();
  group.name = electric ? "public-electric-valve" : "public-manual-valve";
  group.position.set(...position);
  if (along === "z") group.rotation.y = Math.PI / 2;
  if (along === "y") group.rotation.z = Math.PI / 2;
  parent.add(group);
  const pipeCenter = electric ? [0.000593412, .1459492, .00362368] : [-.0594, .14305, -.0273];
  const faceLength = electric ? .269135643 : .3649;
  const referenceRadius = .075;
  const uniformScale = Math.min(radius / referenceRadius, length / (faceLength + .035));
  const model = publicProduct(electric ? "电动阀" : "手阀", uniformScale);
  model.position.set(...pipeCenter.map(value => -value * uniformScale));
  group.add(model);
  const motor = new THREE.Group();
  motor.name = electric ? "public-valve-actuator" : "public-valve-handwheel";
  motor.position.set(0, (electric ? .265 : .30) * uniformScale, 0);
  motor.userData.electricActuator = electric;
  group.add(motor);
  const pointer = new THREE.Group();
  pointer.name = "valve-position-indicator";
  pointer.userData.role = "pointer";
  group.add(pointer);
  const parts = [pointer];
  const steel = new THREE.MeshStandardMaterial({ color: "#abbabe", metalness: .65, roughness: .32 });
  for (const side of [-1, 1]) {
    const face = faceLength * uniformScale / 2;
    const extension = length / 2 - face;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, extension, 28), steel);
    neck.rotation.z = Math.PI / 2;
    neck.position.x = side * (face + extension / 2);
    neck.name = "valve-connection-spool";
    neck.userData.keep = true;
    group.add(neck);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry((electric ? .146 : .136) * uniformScale, (electric ? .146 : .136) * uniformScale, .014 * uniformScale, 36), steel);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = side * (face + .007 * uniformScale);
    flange.userData.keep = true;
    group.add(flange);
  }
  group.userData.portSpan = length;
  group.userData.pipeRadius = radius;
  group.userData.pipeAxis = along;
  const restHeight = motor.position.y;
  const ready = productReady(model).then(() => {
    const moving = [];
    model.traverse(part => {
      if (!part.isMesh) return;
      part.material = Array.isArray(part.material) ? part.material.map(material => material.clone()) : part.material.clone();
      part.castShadow = part.receiveShadow = true;
      part.userData.keep = true;
      parts.push(part);
      const bounds = relativeBounds(part, model);
      if (bounds.min.y > (electric ? 337.3 : 430)) moving.push(part);
    });
    group.updateWorldMatrix(true, true);
    moving.forEach(part => motor.attach(part));
    if (electric) {
      pointer.position.set((.014017 - pipeCenter[0]) * uniformScale, (.613 - pipeCenter[1]) * uniformScale, (-.002647 - pipeCenter[2]) * uniformScale);
      const marker = new THREE.Mesh(new THREE.BoxGeometry(.074 * uniformScale, .004 * uniformScale, .012 * uniformScale), new THREE.MeshStandardMaterial({ color: "#4cdfc8", emissive: "#1a8c79", emissiveIntensity: .4 }));
      marker.userData.keep = true;
      pointer.add(marker);
    } else {
      pointer.position.copy(motor.position);
      pointer.attach(motor);
    }
    group.userData.loaded = true;
    return model;
  });
  ready.catch(error => { group.userData.error = error.message; console.error(error); });
  return {
    group, motor, pointer, parts, ready,
    reveal(value) { if (electric) motor.position.y = restHeight + (value ? .18 * uniformScale : 0); },
    spin() {}
  };
}
