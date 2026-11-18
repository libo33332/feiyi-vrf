// 04 水泵控制自己的一份（2026-11-18 晚 bbx-04：从 01 的 exhibits/new-build/install-wide.js 复制，main d7b4982；不 import 01 的文件，改了不影响 01）。
// ④ 安装换地方时先给全局、再拉近局部（2026-11-17 用户：「无论是演示 还是 安装的流程，演示的时候考虑一下，不能只局部的跳转，还得考虑到全局的视角，
//   结合着，做到怎么让人容易理解看懂」）。③ 演示那边（plan-library.js 的 fxCam，01-1）用同一套标准、同一个全局镜头（方案顶层 P.wide）。
// 标准（③、④ 一样）：
//   - 全局镜头每条一个（P.wide），把这条涉及的地方都框进去，别处照方案库原来的虚化；
//   - 每一步标在哪（步骤上的 at：'B1 机房'、'B1 配电室'、'3F 客房'、'楼外 · 飞奕云平台'）；没写 at 的，按这一步镜头对准的地方自动判断（whereOf）；
//   - ④ 第 1 步出全局；这一步的 at 和上一步不一样时出（往回翻、点「重放本步」也一样）；同一个地方连着的几步不出；
//   - 全局里只亮「上一处 → 这一处」：两头挂位置牌（先写在哪），中间一根浅色虚线箭头加一个光点；别的牌淡掉（kit/fullscreen.css 的 body.lib-iwide），楼层牌留着；
//     全局停 1.5 秒，再 0.7 秒飞到这一步自己的局部镜头。全局这段里这一步的加装动画先不走（lib-a.js 看 LIB.installWide），旋钮高亮也等它（fq24-ctl.js 的 knobFocus）。
// 用法（plan-library.js）：const IW = createInstallWide(X, { LIB, fly })；换步时 IW.start({ wide, cam, from, to, fromAt, toAt })；每帧 IW.tick(dt)；别的操作先 IW.cancel()
import { THREE } from "./kit/exhibit-kit.js";

// 位置名（和 plans/loc-tag.js 的 B1 / PD 一个叫法）。geo 是 lib-a.js 给的楼体尺寸（main.js 的 FLOORS、ROOF、AX0）；配电室隔墙 main.js 的 XP = AX0 + 2.4
export function whereOf(p, geo) {
  if (!p || !geo?.FLOORS) return null;
  const { FLOORS, ROOF, AX0 } = geo, XP = AX0 + 2.4;
  if (p.x > -2) return "楼外"; // A 楼东墙 x −2（main.js building 的 x1）
  if (p.y < FLOORS[0]) return p.x < XP ? "B1 配电室" : "B1 机房";
  if (p.y >= ROOF) return "屋面";
  const n = FLOORS.filter((y) => p.y >= y).length; // 1～4
  return n >= 3 ? `${n}F 客房` : `${n}F`;
}

const HOLD = 1.5, TO_WIDE = 0.6, TO_LOCAL = 0.7, DOT_T = 1.2;
const LINE = "#bcd8f5", DOT = "#8fd6ff";

export function createInstallWide(X, { LIB, fly }) {
  const G = new THREE.Group();
  G.userData.campusSkip = true; // 不归到哪栋楼里（园区按坐标归楼，照 lib-a.js 的 SIG）
  G.visible = false;
  X.world.add(G);
  const lineM = new THREE.LineDashedMaterial({ color: LINE, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  const line = new THREE.Line(new THREE.BufferGeometry(), lineM);
  line.renderOrder = 10;
  const headM = new THREE.MeshBasicMaterial({ color: LINE, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 14), headM);
  head.renderOrder = 10;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: DOT, depthTest: false, depthWrite: false }));
  dot.renderOrder = 11;
  G.add(line, head, dot);
  const TG = "tag tag-main tag-lib lib-iw";
  const tFrom = X.tag(X.world, "", [0, 0, 0], `${TG} tag-note`), tTo = X.tag(X.world, "", [0, 0, 0], `${TG} tag-cmd`);
  for (const t of [tFrom, tTo]) (t.center.set(0.5, 1.15), (t.userData.hidden = true), (t.userData.noFrame = true)); // 牌子底边在点的上方
  let job = null, curve = null;
  const UP = new THREE.Vector3(0, 1, 0), tan = new THREE.Vector3();
  const show = (on) => {
    G.visible = on && !!curve;
    tTo.userData.hidden = !on;
    tFrom.userData.hidden = !on || !job?.from;
    document.body.classList.toggle("lib-iwide", on);
  };
  const stop = () => {
    show(false);
    LIB.installWide = false;
    job = null;
  };
  const api = {
    get on() { return !!job; },
    // wide：全局镜头名；cam：这一步自己的镜头；from / to：上一处、这一处的点（Vector3，from 可以没有：第 1 步）；fromAt / toAt：位置名
    start({ wide, cam, from = null, to, fromAt = null, toAt, first = false }) {
      job = { wide, cam, from, to, phase: "go", t: 0 };
      LIB.installWide = true;
      tTo.position.copy(to);
      tTo.element.innerHTML = `${toAt}｜${first ? "先装这里" : "现在装这里"}`;
      if (from) (tFrom.position.copy(from), (tFrom.element.innerHTML = `${fromAt}｜刚才装这里`));
      curve = null;
      if (from && from.distanceTo(to) > 0.5) {
        const mid = from.clone().lerp(to, 0.5);
        mid.y = Math.max(from.y, to.y) + 0.6 + 0.18 * from.distanceTo(to);
        curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());
        line.geometry.dispose();
        line.geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(64));
        line.computeLineDistances();
        const len = curve.getLength();
        lineM.dashSize = len / 46;
        lineM.gapSize = len / 70;
      }
      show(false);
      fly(wide, { secs: TO_WIDE });
    },
    cancel() { if (job) stop(); },
    tick(dt) {
      if (!job) return;
      job.t += dt;
      if (job.phase === "go") {
        if ((X.isFlying?.() && job.t < TO_WIDE + 0.6) || job.t < 0.05) return;
        job.phase = "hold";
        job.t = 0;
        show(true);
      }
      if (job.phase === "hold") {
        if (curve) {
          const k = Math.min(1, job.t / DOT_T), s = X.camera.position.distanceTo(job.to);
          dot.position.copy(curve.getPoint(k));
          dot.scale.setScalar(THREE.MathUtils.clamp(s * 0.006, 0.05, 0.4));
          dot.visible = job.t < DOT_T + 0.2;
          // 箭头：落在这一处前面一点，顺着弧线的方向
          const u = 0.97;
          head.position.copy(curve.getPoint(u));
          curve.getTangent(u, tan);
          head.quaternion.setFromUnitVectors(UP, tan.normalize());
          head.scale.setScalar(THREE.MathUtils.clamp(s * 0.009, 0.08, 0.6));
        }
        if (job.t >= HOLD) {
          const cam = job.cam;
          stop();
          fly(cam, { secs: TO_LOCAL });
        }
      }
    },
  };
  return api;
}
