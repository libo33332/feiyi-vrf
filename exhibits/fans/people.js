// 房间里的人：人多 → 一个个从门口走进来；人少 → 从门口走出去。用于场景 03 表现负荷变化。
// 造型：头、头发、脖子、躯干、双臂、双腿分开做，走路时手脚前后摆、身体上下起伏；衣服 / 肤色 / 发色每人不同。
import * as THREE from "three";

const SHIRT = ["#2f6fb3", "#e9eef4", "#4f8f6c", "#c75b3f", "#6d5aa6", "#d8a23c", "#3d4f66", "#9ab7d8"];
const PANTS = ["#2b3442", "#3a3d44", "#4b4136", "#24364f"];
const SKIN = ["#f2cfae", "#e6b48f", "#d29a72", "#f6d9bf"];
const HAIR = ["#231f1c", "#3b2a20", "#5a4030", "#1c1c22"];

export function installPeople(X, { door, room }) {
  const N = 12;
  const mats = new Map();
  const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0 })); return mats.get(c); };
  // 共用几何体
  const G = {
    leg: new THREE.CapsuleGeometry(0.065, 0.62, 4, 10).translate(0, -0.375, 0), // 髋部为转轴
    shoe: new THREE.BoxGeometry(0.11, 0.06, 0.22).translate(0, -0.03, 0.04),
    torso: new THREE.CapsuleGeometry(0.16, 0.36, 6, 14),
    arm: new THREE.CapsuleGeometry(0.048, 0.5, 4, 8).translate(0, -0.29, 0), // 肩部为转轴
    hand: new THREE.SphereGeometry(0.05, 10, 8),
    neck: new THREE.CylinderGeometry(0.05, 0.055, 0.08, 10),
    head: new THREE.SphereGeometry(0.115, 20, 16),
    hair: new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
  };
  // 脚下软阴影
  const shadowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(20,30,45,0.45)");
    gr.addColorStop(1, "rgba(20,30,45,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const shadowGeo = new THREE.PlaneGeometry(0.7, 0.7).rotateX(-Math.PI / 2);
  const ringGeo = new THREE.RingGeometry(0.3, 0.4, 32).rotateX(-Math.PI / 2);

  const P = [];
  for (let i = 0; i < N; i++) {
    const shirt = mat(SHIRT[i % SHIRT.length]), pants = mat(PANTS[(i * 3) % PANTS.length]);
    const skin = mat(SKIN[(i * 5) % SKIN.length]), hair = mat(HAIR[(i * 7) % HAIR.length]), shoeM = mat("#1d1f24");
    const s = 0.94 + ((i * 37) % 11) / 100; // 高矮略有不同
    const g = new THREE.Group();
    const fig = new THREE.Group(); // 身体（走路起伏只动它，阴影不动）
    fig.scale.setScalar(s);
    g.add(fig);
    const legs = [-1, 1].map((side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.085, 0.82, 0);
      const l = new THREE.Mesh(G.leg, pants), sh = new THREE.Mesh(G.shoe, shoeM);
      sh.position.y = -0.78;
      hip.add(l, sh);
      fig.add(hip);
      return hip;
    });
    const torso = new THREE.Mesh(G.torso, shirt);
    torso.position.y = 1.1;
    torso.scale.set(1, 1, 0.7);
    const arms = [-1, 1].map((side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.215, 1.36, 0);
      sh.rotation.z = side * 0.08;
      const a = new THREE.Mesh(G.arm, shirt), h = new THREE.Mesh(G.hand, skin);
      h.position.y = -0.6;
      sh.add(a, h);
      fig.add(sh);
      return sh;
    });
    const neck = new THREE.Mesh(G.neck, skin);
    neck.position.y = 1.47;
    const head = new THREE.Mesh(G.head, skin);
    head.position.y = 1.6;
    const hr = new THREE.Mesh(G.hair, hair);
    hr.position.set(0, 1.615, -0.012);
    hr.rotation.x = -0.25; // 头发偏后，露出脸
    fig.add(torso, neck, head, hr);
    const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.position.y = 0.015;
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#ff8a1f", transparent: true, opacity: 0, depthWrite: false })); // 每人一份，只有走动的人亮
    ring.position.y = 0.025;
    g.add(shadow, ring);
    g.visible = false;
    X.scene.add(g);
    // 站位：房间里 3 排，稍微错开，不像方阵
    const jx = (((i * 53) % 7) - 3) * 0.12, jz = (((i * 29) % 5) - 2) * 0.15;
    const seat = new THREE.Vector3(room.x0 + 1 + (i % 4) * ((room.x1 - room.x0 - 2) / 3) + jx, 0, room.z0 + 1.2 + Math.floor(i / 4) * 1.5 + jz);
    const face = ((i * 71) % 360) * (Math.PI / 180); // 站定后面朝的方向
    P.push({ g, fig, legs, arms, ring, seat, face, state: "out", t: 0, delay: 0, ph: i * 1.3 });
  }
  const outside = new THREE.Vector3(door.x, 0, door.z + 3.5), inside = new THREE.Vector3(door.x, 0, door.z - 0.8);
  let want = 0, lastNow = performance.now();
  const path = (p, k) => { // 门外 → 门口 → 站位
    if (k < 0.35) return outside.clone().lerp(inside, k / 0.35);
    return inside.clone().lerp(p.seat, (k - 0.35) / 0.65);
  };
  const turn = (from, to, k) => { let d = ((to - from + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return from + d * k; };
  X.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.2, (now - lastNow) / 1000);
    lastNow = now;
    P.forEach((p, i) => {
      const goIn = i < want;
      if (goIn && (p.state === "out" || p.state === "leaving")) { p.state = "entering"; p.delay = (i - P.filter((q) => q.state === "in").length) * 0.35; }
      if (!goIn && (p.state === "in" || p.state === "entering")) { p.state = "leaving"; p.delay = (N - i) * 0.25; }
      if (p.delay > 0) { p.delay -= dt; return; }
      if (p.state === "entering") { p.g.visible = true; p.t = Math.min(1, p.t + dt / 2.6); if (p.t >= 1) p.state = "in"; }
      if (p.state === "leaving") { p.t = Math.max(0, p.t - dt / 2.6); if (p.t <= 0) { p.state = "out"; p.g.visible = false; } }
      if (!p.g.visible) return;
      const walking = p.state === "entering" || p.state === "leaving";
      p.g.position.copy(path(p, p.t));
      // 朝向：走路朝前进方向，站定后慢慢转向自己的方向
      if (walking) {
        const ahead = path(p, Math.min(1, Math.max(0, p.t + (p.state === "leaving" ? -0.02 : 0.02))));
        const dx = ahead.x - p.g.position.x, dz = ahead.z - p.g.position.z;
        if (dx * dx + dz * dz > 1e-6) p.g.rotation.y = turn(p.g.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
      } else p.g.rotation.y = turn(p.g.rotation.y, p.face, Math.min(1, dt * 2));
      // 走路：手脚前后摆、身体起伏；站着：轻微呼吸
      p.ph += dt * (walking ? 9 : 1.6);
      const w = walking ? 1 : 0, sw = Math.sin(p.ph);
      p.walkK = (p.walkK ?? 0) + (w - (p.walkK ?? 0)) * Math.min(1, dt * 8); // 起步 / 停下平滑过渡
      const k = p.walkK;
      p.legs[0].rotation.x = sw * 0.55 * k;
      p.legs[1].rotation.x = -sw * 0.55 * k;
      p.arms[0].rotation.x = -sw * 0.5 * k;
      p.arms[1].rotation.x = sw * 0.5 * k;
      p.fig.position.y = Math.abs(Math.cos(p.ph)) * 0.04 * k + (1 - k) * Math.sin(p.ph) * 0.006;
      p.fig.rotation.x = 0.06 * k; // 走路时身体微微前倾
      p.ring.material.opacity = 0.75 * k;
      p.ring.scale.setScalar(1 + 0.12 * Math.sin(now / 160 + i) * k);
    });
  });
  return {
    set(n) { want = Math.max(0, Math.min(N, n)); },
    count: () => P.filter((p) => p.state === "in" || p.state === "leaving").length, // 走到站位才算进来，走出门才算离开
    hideAll(on) { P.forEach((p) => (p.g.visible = on && p.state !== "out")); },
  };
}
