// 展品共用的 Three.js 小工具：舞台（渲染器、相机、拖拽旋转）、教具风材质、几何零件、带流动效果的水管、GLB 模型、标签。
// 单位：米，y 向上。
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

export { THREE };

export const COLORS = {
  paper: "#f4f4f5", // 3D 场景背景，和首页底色同色（2026-11-09 方案库首页定的）
  white: "#f7f7f5",
  panel: "#e9eae8",
  wall: "#eeede9",
  slab: "#dcdad4",
  concrete: "#c9c6bf",
  soil: "#cbbfa8",
  steel: "#aeb4b8",
  dark: "#3b4046",
  coil: "#5b6268",
  wood: "#d9c7a7",
  fabric: "#e4e1da",
  supply: "#2f7fe0",
  ret: "#ef8a26",
  green: "#2fbf71",
};

const cache = new Map();
export function mat(color, { rough = 0.82, metal = 0, ...rest } = {}) {
  const key = JSON.stringify([color, rough, metal, rest]);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...rest }));
  return cache.get(key);
}

export function createStage(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = "labels";
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.paper);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  scene.add(new THREE.HemisphereLight("#ffffff", "#d8d2c4", 0.9));
  const sun = new THREE.DirectionalLight("#ffffff", 1.8);
  sun.position.set(-8, 22, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 18, bottom: -6, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.3;
  controls.maxDistance = 120;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.zoomSpeed = 1.3;
  controls.screenSpacePanning = true;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();
  return { renderer, labels, scene, camera, controls, sun };
}

// ---------- 零件 ----------
export function box(parent, size, at, material, { cast = true, receive = true, name } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...at);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

// 按 min/max 角点放盒子，布置建筑时更直观
export function block(parent, min, max, material, options) {
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  return box(parent, size, [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], material, options);
}

export function cyl(parent, r, h, at, material, { axis = "y", segments = 32, open = false, r2 = r, cast = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, segments, 1, open), material);
  mesh.position.set(...at);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function ball(parent, r, at, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// ---------- 水管：折线在拐角处倒圆，外表随水流滚动亮带 ----------
export const flow = { time: { value: 0 }, speed: { value: 1 } };
// 支路：每段管子可以挂在一个支路上，支路停了（对应设备停机 / 阀门关），这段管子的水流亮带就停
const circuits = new Map();
export const circuit = (name) => (circuits.has(name) || circuits.set(name, { value: 1 }), circuits.get(name));
const pipeMaterials = new Map();
export function pipeMaterial(color, name = "main") {
  const key = `${color}|${name}`;
  if (pipeMaterials.has(key)) return pipeMaterials.get(key);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.15 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = flow.time;
    shader.uniforms.uSpeed = flow.speed;
    shader.uniforms.uOn = circuit(name);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float along;\nvarying float vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = along;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uSpeed;\nuniform float uOn;\nvarying float vAlong;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // 不流动（支路停了，或整个系统水泵停了）的管子变灰
        float moving = uOn * step(0.01, uSpeed);
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.75), diffuseColor.rgb, moving);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float phase = fract((vAlong - uTime) / 0.9);
        float dash = smoothstep(0.0, 0.25, phase) * (1.0 - smoothstep(0.25, 0.42, phase));
        totalEmissiveRadiance += diffuseColor.rgb * dash * 0.55 * step(0.01, uSpeed) * uOn;`,
      );
  };
  material.customProgramCacheKey = () => "pipe-flow";
  pipeMaterials.set(key, material);
  return material;
}

export const PIPES = [];
// 管子只沿 x / z / y 走：斜着的一段自动拆成先 x、再 z、最后 y 的几段
function orthogonal(points) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = out[out.length - 1], b = points[i];
    const moved = [0, 1, 2].filter((k) => Math.abs(b[k] - a[k]) > 0.002);
    if (moved.length > 1) {
      const order = [0, 2, 1].filter((k) => moved.includes(k));
      let at = [...a];
      for (const k of order.slice(0, -1)) (at = [...at]), (at[k] = b[k]), out.push(at);
    }
    out.push(b);
  }
  return out;
}
export function pipe(parent, points, r, color, { bend = 2.4, circuit: line = "main" } = {}) {
  const pts = orthogonal(points).map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let from = pts[0].clone();
  for (let index = 1; index < pts.length; index++) {
    const corner = pts[index];
    if (index === pts.length - 1) {
      path.add(new THREE.LineCurve3(from, corner));
      break;
    }
    const next = pts[index + 1];
    const a = corner.clone().sub(pts[index - 1]);
    const b = next.clone().sub(corner);
    const cut = Math.min(r * bend, a.length() * 0.45, b.length() * 0.45);
    const p0 = corner.clone().sub(a.normalize().multiplyScalar(cut));
    const p1 = corner.clone().add(b.normalize().multiplyScalar(cut));
    if (from.distanceTo(p0) > 1e-4) path.add(new THREE.LineCurve3(from, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, corner.clone(), p1));
    from = p1;
  }
  const length = path.getLength();
  const segments = Math.max(8, Math.ceil(length / 0.06));
  const geometry = new THREE.TubeGeometry(path, segments, r, 16, false);
  const along = new Float32Array(geometry.attributes.position.count);
  for (let index = 0; index < along.length; index++) along[index] = geometry.attributes.uv.getX(index) * length;
  geometry.setAttribute("along", new THREE.BufferAttribute(along, 1));
  const mesh = new THREE.Mesh(geometry, pipeMaterial(color, line));
  mesh.castShadow = true;
  parent.add(mesh);
  PIPES.push({ mesh, points: pts, r, color, stack: new Error().stack.split("\n")[2]?.trim() });
  // 两端法兰
  return mesh;
}

export function flange(parent, at, axis, r, color) {
  const ring = cyl(parent, r * 1.55, r * 0.5, at, mat(color, { rough: 0.45, metal: 0.2 }), { axis });
  return ring;
}

// ---------- GLB ----------
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const models = new Map();
// public/models 里的模型地址（按本模块的位置算，不受页面目录深浅影响）
export const modelUrl = (name) => new URL(["..", "public", "models", name].join("/"), import.meta.url).href.replace("/public/", "/");
export function loadModel(url) {
  if (!/^(\.|\/|https?:)/.test(url)) url = modelUrl(url);
  if (!models.has(url)) models.set(url, loader.loadAsync(url).then((gltf) => Object.assign(gltf.scene, { userData: { glb: url } })));
  return models.get(url).then((scene) => scene.clone(true));
}

// 把模型最长边缩放到 length，并让包围盒底面中心落在原点
export function fit(object, length, { center = "bottom" } = {}) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = length / Math.max(size.x, size.y, size.z);
  object.scale.multiplyScalar(scale);
  object.updateMatrixWorld(true);
  const after = new THREE.Box3().setFromObject(object);
  const mid = after.getCenter(new THREE.Vector3());
  object.position.sub(new THREE.Vector3(mid.x, center === "bottom" ? after.min.y : mid.y, mid.z));
  object.traverse((child) => {
    if (child.isMesh) child.castShadow = child.receiveShadow = true;
  });
  const holder = new THREE.Group();
  holder.add(object);
  return holder;
}

// ---------- 标签 ----------
export function label(parent, text, at, className = "tag") {
  const el = document.createElement("div");
  el.className = className;
  el.innerHTML = text;
  const object = new CSS2DObject(el);
  object.position.set(...at);
  parent.add(object);
  return object;
}

// 画布贴图：网罩、警示牌、屏幕文字
export function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// 运行 / 停止外观：运行时彩色（on 给定颜色，否则用设备原色），停止时变成灰黑。
// 返回 set(running, dt)，每帧调用；模型异步加载进来的网格会自动纳入。userData.keep 的网格不变色（接管、法兰等）
export function runLook(group, { on = null, off = "#555b61" } = {}) {
  const items = new Map();
  const offC = new THREE.Color(off);
  let cur = 1, shown = -1;
  const collect = () =>
    group.traverse((o) => {
      if (!o.isMesh || items.has(o) || o.userData.keep || !o.material || o.material.isShaderMaterial || o.material.isMeshBasicMaterial) return;
      const mats = [].concat(o.material).map((m) => m.clone());
      o.material = Array.isArray(o.material) ? mats : mats[0];
      items.set(o, mats.map((m) => {
        const base = on ? new THREE.Color(on) : m.color.clone();
        const l = base.r * 0.3 + base.g * 0.59 + base.b * 0.11;
        const grey = on ? offC : new THREE.Color(l * 0.62, l * 0.62, l * 0.64);
        return { m, base, grey };
      }));
      shown = -1;
    });
  return (running, dt = 1) => {
    collect();
    cur += ((running ? 1 : 0) - cur) * (1 - Math.exp(-dt / 0.35));
    if (Math.abs(cur - shown) < 0.004) return;
    shown = cur;
    for (const list of items.values()) for (const { m, base, grey } of list) m.color.copy(grey).lerp(base, cur);
  };
}
