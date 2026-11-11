// 方案库 · 大投资第 9 条（换高效水泵）、第 10 条（换新变频水机）共用的「换设备」小工具（2026-11-09 01-1 窗口）。
// 高效水泵、高效水机都不是飞奕产品：画面里是「旧设备拆走 → 新设备吊装就位 → 接管通电」，新设备另换一个颜色，和原来的分开。
//   cloneTinted(原件, 颜色)：复制一台设备的外观（共用几何体）；颜色不为空时，随运行变色的大件换成这个颜色，细节件（userData.keep）保持原样。
//     虚化中的网格用它原来的材质（userData.preGhost），所以在虚化之后复制也不会变成半透明。
//   placeLike(复制件, 原件)：把复制件摆到原件的世界位置、朝向（复制件挂在不归楼的组里，组在原点）。
//   hoist(父组, { x, z0, z1, y })：一段吊梁 + 手拉葫芦（小车、葫芦、链条、吊钩），set(小车 z, 吊钩 y) 跟着设备走。施工工具，不是产品。
//   ring(父组, 位置, 轴, 半径, 颜色)：法兰处的一圈提示环（红 = 拆开，绿 = 接好）。
//   ease(u)：平滑插值。
import { THREE } from "../kit/exhibit-kit.js";
import { block, cyl, mat } from "../kit/equipment.js";

const TINTS = new Map();
// metal：金属感（水泵 0.28 好看；主机模型大面多，金属感高了没有环境反射会发灰，用 0）
const tint = (color, metal = 0.28) => {
  const k = `${color}|${metal}`;
  // metal 为 0 时（主机）加一点自发光：主机模型大、背光面多，不加的话浅色也会发灰，看不出是新机
  if (!TINTS.has(k)) TINTS.set(k, new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.4 : 0.6, metalness: metal, emissive: metal ? 0x000000 : color, emissiveIntensity: metal ? 0 : 0.14 }));
  return TINTS.get(k);
};

export function cloneTinted(src, color = null, metal = 0.28) {
  if (src.isCSS2DObject || (src.isMesh && src.material?.isShaderMaterial)) return null;
  let o;
  if (src.isMesh) {
    const m0 = src.userData.preGhost ?? src.material;
    const keep = !color || src.userData.keep || [].concat(m0).some((m) => m?.isMeshBasicMaterial);
    o = new THREE.Mesh(src.geometry, keep ? m0 : tint(color, metal));
    o.castShadow = true;
    o.receiveShadow = src.receiveShadow;
  } else o = src.isLine ? new THREE.Line(src.geometry, src.material) : new THREE.Group();
  o.position.copy(src.position);
  o.quaternion.copy(src.quaternion);
  o.scale.copy(src.scale);
  o.visible = src.visible;
  o.renderOrder = src.renderOrder;
  for (const c of src.children) {
    const k = cloneTinted(c, color, metal);
    if (k) o.add(k);
  }
  return o;
}

const WP = new THREE.Vector3(), WQ = new THREE.Quaternion(), WS = new THREE.Vector3();
export function placeLike(clone, src) {
  src.updateMatrixWorld(true);
  src.matrixWorld.decompose(WP, WQ, WS);
  clone.position.copy(WP);
  clone.quaternion.copy(WQ);
  clone.scale.copy(WS);
  return clone;
}

export const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

const BEAM = mat("#59616a", { rough: 0.5, metal: 0.4 }), DARK = mat("#3b4148", { rough: 0.5 }), HOIST = mat("#e0a81c", { rough: 0.5 }), CHAIN = mat("#a3aab0", { rough: 0.4, metal: 0.6 });
// 吊梁沿 z（x 定在设备正上方），小车沿梁走；吊钩挂在设备的吊点上
export function hoist(parent, { x, z0, z1, y = 3.85 }) {
  const g = new THREE.Group();
  parent.add(g);
  block(g, [x - 0.06, y + 0.1, z0], [x + 0.06, y + 0.12, z1], BEAM); // 工字钢：上翼缘
  block(g, [x - 0.01, y + 0.02, z0], [x + 0.01, y + 0.1, z1], BEAM); // 腹板
  block(g, [x - 0.06, y, z0], [x + 0.06, y + 0.02, z1], BEAM); // 下翼缘
  for (const z of [z0 + 0.1, z1 - 0.1]) block(g, [x - 0.015, y + 0.12, z - 0.015], [x + 0.015, y + 0.3, z + 0.015], BEAM); // 吊杆（接顶板）
  const tr = new THREE.Group();
  g.add(tr);
  block(tr, [-0.08, -0.05, -0.09], [0.08, 0, 0.09], DARK); // 小车
  block(tr, [-0.07, -0.25, -0.07], [0.07, -0.05, 0.07], HOIST); // 葫芦
  const chain = cyl(tr, 0.007, 1, [0, -0.75, 0], CHAIN, { segments: 6 });
  const hook = new THREE.Group();
  tr.add(hook);
  cyl(hook, 0.012, 0.05, [0, 0.025, 0], DARK, { segments: 8 });
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14, Math.PI * 1.5), DARK);
  h.rotation.z = Math.PI * 0.75;
  hook.add(h);
  return {
    g,
    set(zt, hookY) {
      tr.position.set(x, y, zt);
      const L = Math.max(0.05, y - 0.25 - hookY - 0.05);
      chain.scale.y = L;
      chain.position.y = -0.25 - L / 2;
      hook.position.y = hookY - y;
    },
  };
}

const RINGS = new Map();
export function ring(parent, at, axis, r, color) {
  if (!RINGS.has(color)) RINGS.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 8, 32), RINGS.get(color));
  m.position.set(...at);
  if (axis === "y") m.rotation.x = Math.PI / 2;
  if (axis === "x") m.rotation.y = Math.PI / 2;
  m.renderOrder = 5;
  parent.add(m);
  return m;
}
