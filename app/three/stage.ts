// 三维舞台：渲染器、灯光、相机、鼠标控制、标签层、每帧循环。和旧的 src/scene-kit.js 的 createStage 外观一致，
// 多了两件旧版没有的事：① 自己跑动画循环，② dispose() 把显卡资源、循环、监听全部释放 —— 单页应用里切页面必须有这一步，
// 否则浏览器能同时开的 WebGL 数量有限，切几次就黑屏。
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

export type Vec3 = [number, number, number];
export interface StageOptions {
  background?: string;
  fov?: number;
  near?: number;
  far?: number;
  exposure?: number;
  shadow?: { left: number; right: number; top: number; bottom: number; far?: number };
}
export interface Stage {
  renderer: THREE.WebGLRenderer;
  labels: CSS2DRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  sun: THREE.DirectionalLight;
  /** 每帧回调，返回取消函数 */
  onFrame(fn: (dt: number) => void): () => void;
  /** 镜头平滑飞到 pos，看向 target */
  flyTo(pos: Vec3, target: Vec3, seconds?: number): void;
  dispose(): void;
}

const ease = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

export function createStage(host: HTMLElement, opts: StageOptions = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.05;
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = "stage-labels";
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.background ?? "#f3f2ee");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight("#ffffff", "#d8d2c4", 0.9));

  const sun = new THREE.DirectionalLight("#ffffff", 1.8);
  sun.position.set(-8, 22, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sh = opts.shadow ?? { left: -14, right: 14, top: 18, bottom: -6 };
  Object.assign(sun.shadow.camera, { near: 1, far: 60, ...sh });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 32, 1, opts.near ?? 0.1, opts.far ?? 300);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const frames = new Set<(dt: number) => void>();
  let flight: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; u: number; dur: number } | null = null;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    if (flight) {
      flight.u = Math.min(1, flight.u + dt / flight.dur);
      const e = ease(flight.u);
      camera.position.lerpVectors(flight.p0, flight.p1, e);
      controls.target.lerpVectors(flight.t0, flight.t1, e);
      if (flight.u >= 1) flight = null;
    }
    frames.forEach((fn) => fn(dt));
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  });

  return {
    renderer,
    labels,
    scene,
    camera,
    controls,
    sun,
    onFrame(fn) {
      frames.add(fn);
      return () => frames.delete(fn);
    },
    flyTo(pos, target, seconds = 1.1) {
      flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), u: 0, dur: seconds };
    },
    dispose() {
      renderer.setAnimationLoop(null);
      frames.clear();
      observer.disconnect();
      controls.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      labels.domElement.remove();
    },
  };
}
