// 演示用的小人（照参考图的蓝色塑料小人），和 03 风冷模块类小机房方案 2 里的同一款。
// person(i, f) 返回一个人（原点在两脚中间地面，朝 +z），i、f 只用来让颜色深浅、身高、手臂摆动错开
import { THREE } from "./kit/exhibit-kit.js";

// 小人（照参考图的蓝色塑料小人）：大圆头带两只耳朵、圆润的躯干（车削成型，肩部圆、腰略收）、手臂自然下垂、手掌微握，
// 两条直腿并得较拢、圆头鞋；全身一种亮面蓝色塑料（每个人深浅略有不同）。身高约 1.65 米，原点在两脚中间地面
const CLAY = ["#2f4fd6", "#2a48c8", "#3557dc", "#2843bd", "#3a5ee0"].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
const TORSO = new THREE.LatheGeometry([[0, 0], [0.13, 0.01], [0.175, 0.06], [0.185, 0.16], [0.175, 0.3], [0.17, 0.42], [0.18, 0.5], [0.17, 0.56], [0.13, 0.6], [0.06, 0.62], [0, 0.625]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
TORSO.scale(1, 1, 0.72);
const LIMB = (len, r) => new THREE.CapsuleGeometry(r, len, 6, 16);
export function person(i, f) {
  const g = new THREE.Group(), m = CLAY[(i * 2 + f) % CLAY.length], mesh = (geo) => new THREE.Mesh(geo, m);
  const hip = 0.72;
  for (const sx of [-1, 1]) {
    const leg = mesh(LIMB(0.6, 0.068));
    leg.position.set(sx * 0.072, hip - 0.34, 0);
    const foot = mesh(new THREE.SphereGeometry(0.08, 20, 14));
    foot.scale.set(1, 0.62, 1.5);
    foot.position.set(sx * 0.075, 0.05, 0.05);
    g.add(leg, foot);
  }
  const torso = mesh(TORSO);
  torso.position.y = hip - 0.04;
  g.add(torso);
  const sh = hip + 0.5;
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.17, sh, 0);
    arm.rotation.z = sx * 0.1;
    arm.rotation.x = ((i + f) % 3 - 1) * 0.12 * sx; // 手臂前后稍有摆动，站姿不完全一样
    const upper = mesh(LIMB(0.46, 0.05));
    upper.position.y = -0.25;
    const hand = mesh(new THREE.SphereGeometry(0.06, 18, 12));
    hand.scale.set(0.8, 1.3, 0.85);
    hand.position.y = -0.55;
    const thumb = mesh(new THREE.SphereGeometry(0.03, 12, 8));
    thumb.position.set(-sx * 0.035, -0.52, 0.035);
    arm.add(upper, hand, thumb);
    g.add(arm);
  }
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 16));
  neck.position.y = sh + 0.1;
  const head = mesh(new THREE.SphereGeometry(0.19, 32, 24));
  head.scale.set(1, 1.04, 0.98);
  head.position.y = sh + 0.31;
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.05, 16, 12));
    ear.scale.set(0.55, 0.95, 0.8);
    ear.position.set(sx * 0.19, sh + 0.3, 0);
    g.add(ear);
  }
  g.add(neck, head);
  g.scale.setScalar(0.95 + ((i * 7 + f * 3) % 5) * 0.03);
  g.userData.base = g.scale.x;
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}

