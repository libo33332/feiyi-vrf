// 冷冻水管的保温层（11-04 工程师建议：贴片、外夹探头要先拆掉铝皮保护壳、剥开保温棉再装）。
// 这是 7 天的临时检测（11-05 用户）：装好传感器以后开口先不包回去，检测期间一直敞着；检测结束、拆下设备以后，再把保温棉、铝皮装回去，接缝贴铝箔胶带。
// 实际冷冻水管全程都包着保温（橡塑保温棉 + 铝皮保护壳）；机房里为了看清管道颜色、流向，只画检测点附近那几段（fixedInsulation，不拆），
// 要开口的那一小段单独一节（insulation，拆得下来）。冷却水管一般不保温，不画。
// 能拆的那节：保温棉、铝皮各分上下两半，拆的时候两半分开、淡出，装回去反过来；装回去以后两头接缝贴铝箔胶带。
import * as THREE from "three";

export const INS_T = 0.03; // 保温厚度 30 mm
export const ORIG = { jacket: 1, foam: 1, tape: 0, see: 0 }; // 客户原来的样子
export const OPEN = { jacket: 0, foam: 0, tape: 0, see: 0 }; // 检测期间：开口敞着（拆下的保温收在一边）
export const RESTORED = { jacket: 1, foam: 1, tape: 1, see: 0 }; // 检测结束、拆下设备以后装回去，接缝贴了铝箔胶带

// 半圈厚壳：内半径 ri、外半径 ro、长 L，沿 x，开口朝下（上半圈）
function halfShell(ri, ro, L, seg = 28) {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, 0, Math.PI, false);
  s.absarc(0, 0, ri, Math.PI, 0, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -L / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

// 一段保温：原点在管子中心，管子沿 x（竖着、沿 z 的管子把返回的 g 转一下）。R 管子外半径，L 这段长。
// 返回 { g, R, RJ（铝皮外半径）, state, pose({ jacket, foam, tape, see }) }：jacket / foam 1 装着、0 拆掉；tape 两头铝箔胶带；see 半透明
export function insulation(R, L, { t = INS_T } = {}) {
  const g = new THREE.Group();
  const RO = R + t, RJ = RO + 0.0012;
  const foamM = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, metalness: 0, transparent: true });
  const jackM = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8, transparent: true });
  const tapeM = new THREE.MeshStandardMaterial({ color: "#eef1f3", roughness: 0.18, metalness: 0.85, transparent: true });
  const half = (geo, m, up) => {
    const h = new THREE.Group();
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    h.add(mesh);
    if (!up) h.rotation.x = Math.PI;
    g.add(h);
    return h;
  };
  const foam = [true, false].map((up) => half(halfShell(R + 0.0012, RO, L), foamM, up));
  const jacket = [true, false].map((up) => {
    const h = half(halfShell(RO + 0.0002, RJ, L + 0.006), jackM, up);
    // 铝皮两头的卷边、接缝处一排铆钉（上半圈的一侧）
    for (const x of [-L / 2 - 0.003, L / 2 + 0.003]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(RJ, 0.0022, 6, 28, Math.PI).rotateY(Math.PI / 2), jackM);
      rim.position.x = x;
      h.add(rim);
    }
    if (up) for (let i = 0; i < 4; i++) {
      const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 8), jackM);
      rv.rotation.x = Math.PI / 2;
      rv.position.set(-L / 2 + (L * (i + 0.5)) / 4, 0.006, RJ + 0.0008);
      h.add(rv);
    }
    return h;
  });
  // 铝箔胶带：两头各一圈（恢复保温以后贴，盖住切口）
  const tape = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(RJ + 0.0016, RJ + 0.0016, 0.05, 32, 1, true).rotateZ(Math.PI / 2), tapeM);
    m.position.x = s * (L / 2); // 正好压在和旁边固定保温的接缝上
    g.add(m);
    return m;
  });
  const state = { ...ORIG };
  const e3 = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
  const alpha = (m, a) => {
    m.opacity = a;
    const tr = a < 0.985;
    m.depthWrite = !tr;
    return tr;
  };
  function pose(p = {}) {
    Object.assign(state, p);
    const { jacket: uj, foam: uf, tape: ut, see } = state;
    // 打开：上半圈往上、下半圈往下分开，同时淡出；铝皮比保温棉分得开一些
    jacket.forEach((h, i) => {
      h.visible = uj > 0.002;
      h.position.y = (i ? -1 : 1) * 0.11 * (1 - e3(uj));
    });
    foam.forEach((h, i) => {
      h.visible = uf > 0.002;
      h.position.y = (i ? -1 : 1) * 0.07 * (1 - e3(uf));
    });
    const tj = alpha(jackM, Math.min(1, uj * 1.4) * (1 - 0.72 * see));
    const tf = alpha(foamM, Math.min(1, uf * 1.4) * (1 - 0.8 * see));
    tape.forEach((m) => (m.visible = ut > 0.002));
    alpha(tapeM, ut * (1 - 0.35 * see));
    // 半透明的时候不投影（不然管子上一块黑影）
    if (tj !== lastTr) {
      lastTr = tj;
      g.traverse((o) => o.isMesh && (o.castShadow = !tj));
    }
  }
  let lastTr = null;
  // 先画保温棉、再画铝皮（两层都半透明的时候前后次序不乱）
  foam.forEach((h) => h.traverse((o) => o.isMesh && (o.renderOrder = 2)));
  jacket.forEach((h) => h.traverse((o) => o.isMesh && (o.renderOrder = 3)));
  tape.forEach((m) => (m.renderOrder = 4));
  pose(ORIG);
  return { g, R, RJ, L, state, pose };
}

// 打磨出来的一圈（探头、测温片贴的地方要露出金属）：原点在管子中心，管子沿 x，宽 w
const BRIGHT = new THREE.MeshStandardMaterial({ color: "#d9dee2", roughness: 0.22, metalness: 0.9 });
export function cleanBand(R, w = 0.07) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0007, R + 0.0007, w, 40, 1, true).rotateZ(Math.PI / 2), BRIGHT);
  m.receiveShadow = true;
  return m;
}
// 一小块导热膏 / 耦合剂（白色），贴在 +z 一侧
const PASTE = new THREE.MeshStandardMaterial({ color: "#f4f4ef", roughness: 0.55, metalness: 0 });
export function pasteDab(R, [w, h] = [0.05, 0.024]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), PASTE);
  m.scale.set(w / 2, h / 2, 0.0035);
  m.position.z = R + 0.0008;
  return m;
}

// 拐弯的中心线：和 pipe() 的弯头一样（拐角前后各截 cut 长，二次曲线连起来）
function bentPath(pts, cut) {
  const v = pts.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let from = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const c = v[i], a = c.clone().sub(v[i - 1]).normalize(), b = v[i + 1].clone().sub(c).normalize();
    const p0 = c.clone().addScaledVector(a, -cut), p1 = c.clone().addScaledVector(b, cut);
    if (from.distanceTo(p0) > 1e-4) path.add(new THREE.LineCurve3(from, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, c.clone(), p1));
    from = p1;
  }
  path.add(new THREE.LineCurve3(from, v.at(-1)));
  return path;
}
// 不拆的保温：沿管子中心线 pts 走（可以拐弯，cut 和管子弯头一样：管半径 × 2.4），铝皮外壳 + 两头切口露出保温棉
const FIX_J = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8 });
const FIX_F = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, side: THREE.DoubleSide });
export function fixedInsulation(R, pts, { cut = R * 2.4, t = INS_T } = {}) {
  const RO = R + t, RJ = RO + 0.0006; // 比能拆的那节略小一点，接缝处不打架
  const path = bentPath(pts, cut), g = new THREE.Group();
  const jacket = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, Math.ceil(path.getLength() / 0.02)), RJ, 40, false), FIX_J);
  jacket.castShadow = jacket.receiveShadow = true;
  g.add(jacket);
  for (const u of [0, 1]) {
    const at = path.getPointAt(u), dir = path.getTangentAt(u);
    const ring = new THREE.Mesh(new THREE.RingGeometry(R + 0.0008, RJ, 40), FIX_F);
    ring.position.copy(at);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    g.add(ring);
  }
  return g;
}
