// 产品卡片缩略图：产品库里没有的东西（E90B、无线压力传感器、贴片温度、投入式温度、外夹式热量表、诊断箱……）
// 用一个离屏渲染器把场景里同一个模型拍成小图（透明底，和产品库缩略图一样大），拍完就把渲染器关掉。
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const W = 136, H = 108;
let R = null, S = null, C = null;
function setup() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(2);
  R.setSize(W, H);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  R.setClearColor(0x000000, 0);
  S = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  S.environmentIntensity = 0.6;
  S.add(new THREE.HemisphereLight("#ffffff", "#d8d2c4", 1.0));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(2, 4, 3);
  S.add(sun);
  C = new THREE.PerspectiveCamera(26, W / H, 0.001, 50);
}

// 拍一张：obj 放进离屏场景，镜头从 dir 方向对准包围盒中心，整件刚好装下（pad 留白）
export function shoot(obj, { dir = [0.5, 0.32, 1], pad = 1.12 } = {}) {
  if (!R) setup();
  S.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const dist = (r * pad) / Math.sin(THREE.MathUtils.degToRad(C.fov / 2));
  C.position.copy(c).add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist));
  C.lookAt(c);
  C.near = dist / 50;
  C.far = dist * 4;
  C.updateProjectionMatrix();
  R.render(S, C);
  const url = R.domElement.toDataURL("image/png");
  S.remove(obj);
  return url;
}

export function doneShooting() {
  if (!R) return;
  R.dispose();
  R.forceContextLoss();
  R = S = C = null;
}
