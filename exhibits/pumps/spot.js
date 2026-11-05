// 演示里设备启停时的提示：设备正上方一个上下跳动的黄色小箭头。
// 用法：const spot = makeSpot(X); spot(设备组)；每帧由 X.onFrame 驱动，约 2.6 秒后自动消失
import { THREE } from "./kit/exhibit-kit.js";

export function makeSpot(X) {
  const active = [];
  const ARROW = new THREE.MeshBasicMaterial({ color: "#ffc61a", depthTest: false, transparent: true });
  X.onFrame((dt) => {
    for (let i = active.length - 1; i >= 0; i--) {
      const s = active[i];
      s.t += dt;
      const k = s.t / 2.6;
      // 箭头：先落下来，再上下跳；最后淡出
      s.arrow.position.y = s.top + s.size * (0.35 + 0.18 * Math.abs(Math.sin(s.t * 5)));
      s.arrow.material.opacity = Math.min(1, s.t * 4, (1 - k) * 4);
      if (k >= 1) {
        s.arrow.parent.remove(s.arrow);
        active.splice(i, 1);
      }
    }
  });
  return (obj) => {
    // 同一台设备连着触发：先把上一次的清掉
    for (const s of active.filter((s) => s.obj === obj)) s.t = 99;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = Math.max(0.25, Math.min(1.2, box.getSize(new THREE.Vector3()).length() * 0.25));
    const arrow = new THREE.Group();
    const mat = ARROW.clone();
    const head = new THREE.Mesh(new THREE.ConeGeometry(size * 0.3, size * 0.45, 20), mat);
    head.rotation.x = Math.PI;
    head.position.y = size * 0.22;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.1, size * 0.1, size * 0.45, 14), mat);
    tail.position.y = size * 0.66;
    arrow.add(head, tail);
    arrow.renderOrder = 40;
    head.renderOrder = tail.renderOrder = 40;
    arrow.material = mat;
    const c = box.getCenter(new THREE.Vector3());
    arrow.position.set(c.x, box.max.y, c.z);
    X.world.add(arrow);
    active.push({ obj, arrow, t: 0, top: box.max.y, size });
  };
}
