// 上门检测演示用的两样东西：
//   engineer()：工程师小人（约 1.72 米：深蓝工装、反光条、白色安全帽），会走路（腿和胳膊摆）、拉箱子（右手往后伸）、干活（两手往前抬）；
//   flights：把一件东西从 A 飞到 B（取出箱子 → 装到位置，或拆下 → 收回箱子），用的是这件东西的复制品，真件在到达时才出现。
import * as THREE from "three";

const mats = {};
const M = (c, o = {}) => (mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.05, ...o }));

function limb(parent, [x, y, z], len, r, color) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 4, 10), M(color));
  m.position.y = -len / 2;
  m.castShadow = true;
  pivot.add(m);
  return pivot;
}

// 原点在两脚中间的地面，面朝 +z。返回 { g, update(dt, { walk: 每秒走多少米, pull: 0～1, work: 0～1 }), setOpacity(0～1) }
export function engineer() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const SUIT = "#2c4a7c", DARK = "#1f2a38", SKIN = "#e0b48f";
  const legL = limb(body, [-0.1, 0.86, 0], 0.84, 0.07, SUIT), legR = limb(body, [0.1, 0.86, 0], 0.84, 0.07, SUIT);
  for (const leg of [legL, legR]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), M(DARK));
    shoe.position.set(0, -0.8, 0.04);
    shoe.castShadow = true;
    leg.add(shoe);
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 4, 12), M(SUIT));
  torso.position.y = 1.15;
  torso.scale.set(1, 1, 0.72);
  torso.castShadow = true;
  body.add(torso);
  // 反光条（胸前、腰上两道）
  for (const y of [1.2, 1.04]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.176, 0.035, 20, 1, true), M("#e8ecef", { roughness: 0.3, metalness: 0.4 }));
    band.position.y = y;
    band.scale.set(1, 1, 0.73);
    body.add(band);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), M(SKIN));
  head.position.y = 1.55;
  head.castShadow = true;
  body.add(head);
  // 安全帽：帽壳 + 帽檐
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M("#f4f5f2", { roughness: 0.35 }));
  hat.position.y = 1.59;
  hat.castShadow = true;
  body.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 20), M("#f4f5f2", { roughness: 0.35 }));
  brim.position.set(0, 1.59, 0.025);
  body.add(brim);
  const armL = limb(body, [-0.22, 1.38, 0], 0.62, 0.055, SUIT), armR = limb(body, [0.22, 1.38, 0], 0.62, 0.055, SUIT);
  for (const arm of [armL, armR]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M(SKIN));
    hand.position.y = -0.64;
    arm.add(hand);
  }
  g.visible = false;
  let phase = 0, pull = 0, work = 0;
  const update = (dt, { walk = 0, pull: p = 0, work: w = 0 } = {}) => {
    phase += walk * dt * 3.2;
    pull += (p - pull) * (1 - Math.exp(-dt / 0.2));
    work += (w - work) * (1 - Math.exp(-dt / 0.25));
    const s = walk > 0.05 ? Math.sin(phase) : 0, k = Math.min(1, walk / 1.5);
    legL.rotation.x = s * 0.55 * k;
    legR.rotation.x = -s * 0.55 * k;
    body.position.y = walk > 0.05 ? Math.abs(Math.cos(phase)) * 0.03 * k : 0;
    // 左手：走路时摆，干活时往前抬；右手：拉箱子时往后伸，干活时往前抬
    // 干活：两手往前抬到胸口高度，肘部那段看不出来，就抬得低一点、左右错开一点，像在拧、在扣
    const busy = Math.sin(phase * 0 + performance.now() / 260) * 0.12 * work;
    armL.rotation.x = -s * 0.4 * k * (1 - work) - work * 0.95 + busy;
    armR.rotation.x = (s * 0.4 * k * (1 - work)) * (1 - pull) + pull * 0.5 - work * 0.8 - busy;
    armR.rotation.z = pull * 0.12 + work * 0.15;
    armL.rotation.z = -work * 0.15;
  };
  // 半透明（人挡在镜头和柜子中间时）：a 1 不透明；小人的材质只有它自己用
  let alpha = 1;
  const setOpacity = (a) => {
    if (Math.abs(a - alpha) < 0.004) return;
    alpha = a;
    const tr = a < 0.995;
    for (const m of Object.values(mats)) {
      if (m.transparent !== tr) (m.transparent = tr), (m.needsUpdate = true);
      m.opacity = a;
      m.depthWrite = !tr;
    }
    g.traverse((o) => o.isMesh && (o.castShadow = a > 0.6));
  };
  return { g, update, setOpacity };
}

// 一件东西在世界里「安装好时」的位置：装卸件（userData.home）按装好的高度、缩放 1 算；其余按现在的世界矩阵
export function restMatrix(o) {
  o.updateWorldMatrix(true, false);
  if (o.userData.home === undefined) return o.matrixWorld.clone();
  const local = new THREE.Matrix4().compose(new THREE.Vector3(o.position.x, o.userData.home, o.position.z), o.quaternion, new THREE.Vector3(1, 1, 1));
  return o.parent.matrixWorld.clone().multiply(local);
}

// 复制品：去掉标签，自己站到 m（世界矩阵）的位置
function proxyOf(o, m) {
  // three 的 clone 会把 userData 用 JSON 复制一遍，有些物体的 userData 里挂着互相引用的对象（聚焦、柜子记录），先摘掉再复制
  const saved = [];
  o.traverse((x) => (saved.push([x, x.userData]), (x.userData = {})));
  let c;
  try {
    c = o.clone(true);
  } finally {
    for (const [x, u] of saved) x.userData = u;
  }
  const drop = [];
  c.traverse((x) => x.isCSS2DObject && drop.push(x));
  drop.forEach((x) => x.removeFromParent());
  c.position.set(0, 0, 0);
  c.quaternion.identity();
  c.scale.set(1, 1, 1);
  c.visible = true;
  const holder = new THREE.Group();
  m.decompose(holder.position, holder.quaternion, holder.scale);
  holder.userData.scale0 = holder.scale.clone();
  holder.add(c);
  return holder;
}

// 飞行：add({ obj, from, to（世界坐标；省略的一头就是 obj 装好的位置）, delay, dur, grow（开头从小变大）, shrink（结尾变小）, endScale, done,
//   hold（到了以后复制品先留在原地，由调用方 drop()）, show（出发前就显示在起点：拆的时候真件马上藏、复制品先待着）, matrix（自己给装好时的世界矩阵） })
export function flights(world) {
  const list = [];
  const add = ({ obj, from = null, to = null, delay = 0, dur = 1.6, grow = false, shrink = false, endScale = 1, lift = 1.2, done = null, tag = null, hold = false, show = false, matrix = null }) => {
    const m = matrix ?? restMatrix(obj);
    const holder = proxyOf(obj, m);
    const rest = holder.position.clone();
    const a = from ? new THREE.Vector3(...from) : rest.clone();
    const b = to ? new THREE.Vector3(...to) : rest.clone();
    const mid = a.clone().lerp(b, 0.5);
    mid.y = Math.max(a.y, b.y) + lift;
    holder.visible = show;
    holder.position.copy(a);
    world.add(holder);
    const f = { holder, curve: new THREE.QuadraticBezierCurve3(a, mid, b), t: -delay, dur, grow, shrink, endScale, done, tag, hold };
    list.push(f);
    return f;
  };
  const finish = (f) => {
    if (!f.hold) f.holder.removeFromParent();
    list.splice(list.indexOf(f), 1);
    f.done?.();
  };
  const drop = (f) => f.holder.removeFromParent();
  const update = (dt) => {
    for (const f of [...list]) {
      f.t += dt;
      if (f.t < 0) continue;
      const u = Math.min(1, f.t / f.dur), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      f.holder.visible = true;
      f.holder.position.copy(f.curve.getPoint(e));
      let k = 1;
      if (f.grow) k *= 0.3 + 0.7 * Math.min(1, u / 0.35);
      if (f.shrink) k *= 1 - 0.7 * Math.max(0, (u - 0.65) / 0.35);
      k *= 1 + (f.endScale - 1) * u;
      f.holder.scale.copy(f.holder.userData.scale0).multiplyScalar(k);
      if (u >= 1) finish(f);
    }
  };
  // 跳过：带 tag 的全部直接落地；不带参数就是全部
  const flush = (tag = undefined) => [...list].filter((f) => tag === undefined || f.tag === tag).forEach(finish);
  return { add, update, flush, drop, list };
}
