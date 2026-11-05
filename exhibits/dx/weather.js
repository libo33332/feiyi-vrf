// 室外天气的三维表现（2026-11-05 用户说「现在场景的表现感觉还是不够明显」：换天气只在看板、字幕上看得出来，场景本身没变化）。
// 换天气时场景自己就要看得出来：
//   天色（背景、天光、太阳）、远处起不起雾、地面（湿 / 发黄 / 积雪）、天上落什么：
//   梅雨季 = 阴天 + 大雨、地面湿；夏季干热 = 大太阳、天偏暖、草地发黄、不下雨；冬季 = 天偏冷 + 下雪、草地和屋面积雪；
//   回南天 = 起雾 + 毛毛雨，库房墙面、地面返潮（墙上挂水珠往下淌、地面反光）——这是回南天库房湿度高的来源。
// 雨雪只下在楼外和屋面上：剖开的前半跨（没画屋面）和走廊里不下。不画整屋的温度色块（用户 11-03 说过不要）。
import { THREE } from "./kit/exhibit-kit.js";

const LOOK = [
  { bg: "#c4ccd3", sky: 0.72, sun: 0.95, sunC: "#e3eaf1", grass: "#879f7b", fog: [24, 80], rain: 1, drizzle: 0, snow: 0, wet: 0.35 },
  { bg: "#f1e3c8", sky: 1.05, sun: 2.6, sunC: "#ffedca", grass: "#cdc38a", fog: null, rain: 0, drizzle: 0, snow: 0, wet: 0 },
  { bg: "#b4c2cf", sky: 0.85, sun: 1.15, sunC: "#e4ecf8", grass: "#eef2f5", fog: [32, 95], rain: 0, drizzle: 0, snow: 1, wet: 0 }, // 冬季天压暗一点，白雪才看得出来
  { bg: "#cdd6d1", sky: 0.8, sun: 0.85, sunC: "#e6ede8", grass: "#8fa685", fog: [15, 52], rain: 0, drizzle: 1, snow: 0, wet: 1 },
];
const ease = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau));
const dotTex = (soft) => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (soft) {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  } else {
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(32, 32, 26, 0, Math.PI * 2);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
};

// area：落雨雪的范围 [x0, x1, z0, z1]；skip(x, z)：这里不下（剖开的库房前半跨、走廊）；floor(x, z)：落到多高（屋面上是屋面高度，其余是地面）
// grass：草地材质；floorMat：库房地面材质（回南天变湿反光）；walls：返潮水珠挂在哪几面墙（{ x? z? 范围}）；roofSnow：屋面积雪那一层的范围
export function weatherFx({ scene, sun, world, grass, floorMat, area, skip, floor, walls, roofSnow, tag }) {
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  scene.fog = new THREE.Fog(scene.background.clone(), 1000, 2000);
  const cur = { bg: scene.background.clone(), sunC: sun.color.clone(), grass: grass.color.clone(), sky: hemi?.intensity ?? 0.9, sun: sun.intensity, near: 1000, far: 2000, rain: 0, drizzle: 0, snow: 0, wet: 0 };
  const floorDry = { color: floorMat.color.clone(), rough: floorMat.roughness };
  const floorWet = { color: new THREE.Color("#c9cfcf"), rough: 0.18 };
  const rnd = Math.random;
  const spawn = (p, top) => {
    for (let k = 0; k < 20; k++) {
      p.x = area[0] + rnd() * (area[1] - area[0]);
      p.z = area[2] + rnd() * (area[3] - area[2]);
      if (!skip(p.x, p.z)) break;
    }
    p.floor = floor(p.x, p.z);
    p.y = top ? 6.2 + rnd() * 2.2 : p.floor + rnd() * (8.4 - p.floor);
    p.ph = rnd() * Math.PI * 2;
    p.v = 0.85 + rnd() * 0.3;
  };
  // 雨：一根根斜着的短线（大雨长、快；毛毛雨短、慢、稀）
  const NR = 1600;
  const rain = Array.from({ length: NR }, () => {
    const p = {};
    spawn(p, false);
    return p;
  });
  const rainPos = new Float32Array(NR * 6);
  const rainGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: "#7d95ad", transparent: true, opacity: 0, depthWrite: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.raycast = () => {};
  world.add(rainLines);
  // 雪：飘着往下落的白点
  const NS = 1500;
  const snow = Array.from({ length: NS }, () => {
    const p = {};
    spawn(p, false);
    return p;
  });
  const snowPos = new Float32Array(NS * 3);
  const snowGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ size: 0.12, map: dotTex(false), color: "#ffffff", transparent: true, opacity: 0, alphaTest: 0.05, depthWrite: false });
  const snowPts = new THREE.Points(snowGeo, snowMat);
  snowPts.frustumCulled = false;
  snowPts.raycast = () => {};
  world.add(snowPts);
  // 屋面积雪（冬季）
  const snowM = new THREE.MeshStandardMaterial({ color: "#f7f9fb", roughness: 0.9, transparent: true, opacity: 0 });
  const [sx0, sx1, sy, sz0, sz1] = roofSnow;
  const roofLayer = new THREE.Mesh(new THREE.BoxGeometry(sx1 - sx0, 0.03, sz1 - sz0), snowM);
  roofLayer.position.set((sx0 + sx1) / 2, sy + 0.016, (sz0 + sz1) / 2); // 底面比屋面高 1 mm，不同面
  roofLayer.receiveShadow = true;
  world.add(roofLayer);
  // 回南天返潮：库房墙上挂的水珠，慢慢往下淌
  const ND = 260;
  const drops = Array.from({ length: ND }, (_, k) => {
    const w = walls[k % walls.length];
    return { w, u: rnd(), y: 0.15 + rnd() * 2.5, v: 0.015 + rnd() * 0.05 };
  });
  const dropPos = new Float32Array(ND * 3);
  const dropGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
  const dropMat = new THREE.PointsMaterial({ size: 0.06, map: dotTex(false), color: "#7fb2e0", transparent: true, opacity: 0, alphaTest: 0.05, depthWrite: false });
  const dropPts = new THREE.Points(dropGeo, dropMat);
  dropPts.frustumCulled = false;
  dropPts.raycast = () => {};
  world.add(dropPts);
  const wetTag = tag(world, "墙面、地面返潮", walls[0].tagAt, "tag tag-dim");
  wetTag.userData.noId = true;

  let t = 0;
  const target = new THREE.Color(), tmp = new THREE.Color();
  return (dt, season) => {
    t += dt;
    const L = LOOK[Math.max(0, season)];
    const k = 1 - Math.exp(-dt / 0.6);
    cur.bg.lerp(target.set(L.bg), k);
    scene.background.copy(cur.bg);
    scene.fog.color.copy(cur.bg);
    cur.near = ease(cur.near, L.fog ? L.fog[0] : 400, dt, 0.6);
    cur.far = ease(cur.far, L.fog ? L.fog[1] : 900, dt, 0.6);
    scene.fog.near = cur.near;
    scene.fog.far = cur.far;
    if (hemi) hemi.intensity = cur.sky = ease(cur.sky, L.sky, dt, 0.6);
    sun.intensity = cur.sun = ease(cur.sun, L.sun, dt, 0.6);
    sun.color.copy(cur.sunC.lerp(tmp.set(L.sunC), k));
    grass.color.copy(cur.grass.lerp(tmp.set(L.grass), k));
    for (const key of ["rain", "drizzle", "snow", "wet"]) cur[key] = ease(cur[key], L[key], dt, 0.5);
    // 雨（大雨和毛毛雨共用一套线：毛毛雨只画三分之一、短、慢）
    const heavy = cur.rain, light = cur.drizzle, amt = Math.max(heavy, light);
    rainLines.visible = amt > 0.01;
    if (rainLines.visible) {
      const mix = heavy / Math.max(1e-3, heavy + light);
      const n = Math.round(NR * (mix + (1 - mix) * 0.38));
      const len = 0.08 + 0.22 * mix, speed = 2.4 + 5.6 * mix;
      for (let i = 0; i < n; i++) {
        const p = rain[i];
        p.y -= speed * p.v * dt;
        if (p.y < p.floor) spawn(p, true);
        const j = i * 6;
        rainPos[j] = p.x;
        rainPos[j + 1] = p.y;
        rainPos[j + 2] = p.z;
        rainPos[j + 3] = p.x + 0.035 * mix;
        rainPos[j + 4] = p.y + len;
        rainPos[j + 5] = p.z;
      }
      rainGeo.setDrawRange(0, n * 2);
      rainGeo.attributes.position.needsUpdate = true;
      rainMat.opacity = 0.62 * amt;
    }
    snowPts.visible = cur.snow > 0.01;
    if (snowPts.visible) {
      for (let i = 0; i < NS; i++) {
        const p = snow[i];
        p.y -= 0.55 * p.v * dt;
        if (p.y < p.floor) spawn(p, true);
        snowPos[i * 3] = p.x + Math.sin(t * 0.8 + p.ph) * 0.18;
        snowPos[i * 3 + 1] = p.y;
        snowPos[i * 3 + 2] = p.z + Math.cos(t * 0.6 + p.ph) * 0.12;
      }
      snowGeo.attributes.position.needsUpdate = true;
      snowMat.opacity = 0.95 * cur.snow;
    }
    snowM.opacity = cur.snow;
    roofLayer.visible = cur.snow > 0.02;
    // 返潮：墙上水珠往下淌、地面变湿反光（回南天全开，梅雨季地面微湿）
    dropPts.visible = cur.wet > 0.4;
    dropMat.opacity = Math.max(0, (cur.wet - 0.4) / 0.6) * 0.9;
    if (dropPts.visible) {
      drops.forEach((d, i) => {
        d.y -= d.v * dt;
        if (d.y < 0.08) (d.y = 2.6), (d.u = rnd());
        const w = d.w;
        dropPos[i * 3] = w.x ?? w.x0 + d.u * (w.x1 - w.x0);
        dropPos[i * 3 + 1] = d.y;
        dropPos[i * 3 + 2] = w.z ?? w.z0 + d.u * (w.z1 - w.z0);
      });
      dropGeo.attributes.position.needsUpdate = true;
    }
    floorMat.color.copy(floorDry.color).lerp(floorWet.color, cur.wet);
    floorMat.roughness = floorDry.rough + (floorWet.rough - floorDry.rough) * cur.wet;
    floorMat.metalness = 0.12 * cur.wet;
    wetTag.userData.hidden = cur.wet < 0.7;
  };
}

// 加湿时散流器下面飘白色水雾（电极加湿的蒸汽随送风进库房），一个系统管三个散流器；返回 update(dt, on)
export function mistFx(world, outlets, { dir = [0, 0, 1], drop = 1.3 } = {}) {
  const N = 26 * outlets.length;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4);
  const seed = Array.from({ length: N }, (_, i) => ({ o: outlets[i % outlets.length], ph: Math.random(), sx: Math.random() - 0.5, sp: 0.8 + Math.random() * 0.4 }));
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setAttribute("color", new THREE.BufferAttribute(col, 4));
  const mat = new THREE.PointsMaterial({ size: 0.6, map: dotTex(true), vertexColors: true, transparent: true, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.raycast = () => {};
  world.add(pts);
  let level = 0, t = 0;
  return (dt, on) => {
    t += dt;
    level = ease(level, on ? 1 : 0, dt, 0.6);
    pts.visible = level > 0.01;
    if (!pts.visible) return;
    seed.forEach((s, i) => {
      const f = (t * 0.28 * s.sp + s.ph) % 1;
      const [x, y, z] = s.o;
      pos[i * 3] = x + s.sx * (0.35 + f * 0.6);
      pos[i * 3 + 1] = y - f * drop;
      pos[i * 3 + 2] = z + dir[2] * (0.1 + f * 1.1) + dir[0] * 0;
      col[i * 4] = 0.72; // 带一点青（加湿的图例色），白墙前面也看得出来
      col[i * 4 + 1] = 0.93;
      col[i * 4 + 2] = 0.98;
      col[i * 4 + 3] = Math.sin(Math.PI * f) * 0.75 * level;
    });
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
}
