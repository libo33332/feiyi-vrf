// 改成一层：原来 2F 的两间房降到地面层，原来 1F 的组空（连同水管、风阀、传感器）抬到屋面，3F 去掉。
// 做法：建好整个场景后按高度分三段处理——
//   y < 3.3（原 1F：组空机房）     → 上移 3.3 m，放到新屋面上；原 1F 的墙、地面不要
//   3.3 ≤ y < 6.7（原 2F：房间 + 3F 楼板）→ 下移 3.3 m，变成地面层，3F 楼板变屋面
//   y ≥ 6.7（原 3F、原屋面）       → 去掉
// 风路（风管、粒子）在 ventilation.js 里按同一规则换算坐标，所以送风立管会从屋面组空接到房间吊顶。
import * as THREE from "three";
export const SWAP = 3.3;
export const LIFT = 1.6; // 屋面设备层和房间层之间额外拉开的距离（米），两层看得更分明
export const CEIL = 1.85; // 房间层里高于这个高度的（吊顶风管、风口、柜子）一起上移 LIFT，贴到屋面板下面
export const FY = (y) => (y < SWAP - 0.02 ? y + SWAP + LIFT : y - SWAP >= CEIL ? y - SWAP + LIFT : y - SWAP);
const box = new THREE.Box3(), v = new THREE.Vector3();
const inBuilding = (o) => { for (let n = o; n; n = n.parent) if (n.name === "coordinated-building") return true; return false; };
function move(o, dy) {
  o.getWorldPosition(v);
  v.y += dy;
  o.parent.worldToLocal(v);
  o.position.copy(v);
}
function place(o) {
  if (o.userData.fixed) return;
  box.setFromObject(o);
  const empty = box.isEmpty();
  const lo = empty ? o.getWorldPosition(v).y : box.min.y, hi = empty ? lo : box.max.y;
  if (hi - lo > 3.0) {
    if (o.children.length) return [...o.children].forEach(place);
    return o.removeFromParent(); // 贯穿三层的水管立管等
  }
  const c = (lo + hi) / 2;
  if (lo >= 6.7 || c >= 6.75) return o.removeFromParent();
  if (c < -0.05) return; // 室外地坪
  if (c < SWAP - 0.02) {
    if (inBuilding(o)) return o.removeFromParent(); // 原 1F 的墙和地面
    return move(o, SWAP + LIFT);
  }
  if (inBuilding(o) && c - SWAP > 3.0) return o.removeFromParent(); // 风道下面那层楼板（原 3F 楼板）去掉
  move(o, !inBuilding(o) && (c - SWAP >= CEIL || o.userData.cabinet || /cabinet|配电/.test(o.name)) ? -SWAP + LIFT : -SWAP);
}
export function makeSingleFloor(world) {
  // 房间隔墙上的穿墙套管（墙上一圈圈小圆环）去掉
  const sleeves = [];
  world.traverse((o) => o.userData.sleeve && sleeves.push(o));
  sleeves.forEach((o) => o.removeFromParent());
  [...world.children].forEach(place);
}
// 屋面板：单独画一块浅灰半透明的屋面，让组空看得出是放在屋顶上（不参与墙体弱化）
export function addRoofDeck(world) {
  const b = new THREE.Box3().setFromObject(world.getObjectByName("coordinated-building"));
  const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), new THREE.MeshStandardMaterial({ color: "#d9dee4", roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false }));
  deck.position.set((b.min.x + b.max.x) / 2, SWAP + LIFT - 0.06, (b.min.z + b.max.z) / 2);
  deck.userData.tuned = deck.userData.fixed = true;
  deck.receiveShadow = true;
  world.add(deck);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(deck.geometry), new THREE.LineBasicMaterial({ color: "#9aa6b2", transparent: true, opacity: 0.7 }));
  deck.add(edge);
  return deck;
}
// 屋面上去掉：黄色回水管、白色冷凝水管（scene-layout.js 里标了 userData.strip）
export function stripRoofPipes(world) {
  const kill = world.children.filter((o) => o.userData.strip);
  kill.forEach((o) => o.removeFromParent());
  return kill.length;
}
