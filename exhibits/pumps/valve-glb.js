// 电动阀门（飞奕百宝箱电动蝶阀模型：阀体、两侧法兰、螺栓、支架、执行器和位置指针）。
// 模型里管道沿 x、执行器朝上，原点在管道中心。按管径缩放（法兰外径约为管子外径的 1.4 倍，不做大）。
// eValve(parent, [x, y, z], 管道走向 "x" | "z" | "y", 管半径) → { g, set(开度 0～1) }；竖管上的阀执行器朝前（+z）
import { THREE } from "./kit/exhibit-kit.js";
import { loadModel } from "../../src/scene-kit.js";

const URL_ = new URL("./models/electric-butterfly-valve.glb", import.meta.url).href;
const Q = {
  x: new THREE.Quaternion(),
  z: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2),
  y: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)),
};

export function eValve(parent, [x, y, z], axis = "x", pipeR = 0.075) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.quaternion.copy(Q[axis]);
  g.scale.setScalar(Math.min(1.2, pipeR / 0.065));
  parent.add(g);
  const rec = { g, open: 1, pointer: null, disc: null };
  rec.set = (v) => {
    rec.open = v;
    if (rec.pointer) rec.pointer.rotation.y = (1 - v) * (Math.PI / 2); // 指针、阀片转 90° = 关
    if (rec.disc) rec.disc.rotation.y = (1 - v) * (Math.PI / 2);
  };
  rec.ready = loadModel(URL_).then((m) => {
    m.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
      if (/pointer/.test(o.name)) rec.pointer = o;
      if (/disc/.test(o.name)) rec.disc = o;
    });
    g.add(m);
    rec.set(rec.open);
  });
  return rec;
}
