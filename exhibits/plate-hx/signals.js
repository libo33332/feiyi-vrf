// 信号动画（从 10 风管机控制的 signals.js 复制过来，那份又是从 08 能效检测复制的）：无线发射（往上扩散的弧线）、数据飞线（光点沿弧线飞向接收端）、导线里的通讯光点。01 号 E / F 楼的 4G 上云、本地 485 用它。
// 颜色：4G 上云蓝色，现场通讯（485 握手、LoRa 无线）绿色。弧线只在发射点上方、扇形朝上，不画套在设备上的圆圈。
import * as THREE from "three";

export const BLUE = "#3fb6ff", GREEN = "#35c46a";

// 无线发射：竖着的一块小平面，始终转向镜头（只绕竖轴转），面上三道弧线从下往上扩散、越远越淡。
// 返回 update(dt, on, camera)；on 为 0～1，弧线随它淡入淡出
export function waves(parent, at, { color = BLUE, size = 0.3, period = 1.6 } = {}) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uT: { value: Math.random() }, uOn: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uT; uniform float uOn; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        vec2 p = vec2(vUv.x - 0.5, vUv.y);
        float d = length(p), ang = abs(atan(p.x, p.y));
        float a = 0.0;
        for (int i = 0; i < 3; i++) {
          float r = fract(uT + float(i) / 3.0) * 0.92;
          a += smoothstep(0.035, 0.0, abs(d - r)) * (1.0 - r / 0.95);
        }
        a *= smoothstep(0.78, 0.62, ang) * smoothstep(0.05, 0.12, d);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a * uOn * 0.95);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).translate(0, size / 2, 0), material);
  mesh.position.set(...at);
  mesh.renderOrder = 12;
  mesh.visible = false;
  parent.add(mesh);
  const world = new THREE.Vector3();
  let level = 0, parentYaw = null;
  return (dt, on, camera) => {
    level += (on - level) * (1 - Math.exp(-dt / 0.25));
    mesh.visible = level > 0.02;
    if (!mesh.visible) return;
    material.uniforms.uOn.value = level;
    material.uniforms.uT.value = (material.uniforms.uT.value + dt / period) % 1;
    // 父物体只绕竖轴转（柜子、箱子），朝向记一次就行
    parentYaw ??= new THREE.Euler().setFromQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y;
    mesh.getWorldPosition(world);
    mesh.rotation.y = Math.atan2(camera.position.x - world.x, camera.position.z - world.z) - parentYaw;
  };
}

// 数据飞线：从 from（物体，取世界坐标）沿弧线飞到 to（世界坐标或物体），线淡、光点小；光点按镜头远近缩放，近看不挡东西、远看也找得到。
// 返回 update(dt, on, camera)
const DOT = new THREE.SphereGeometry(1, 12, 8);
export function link(world, from, to, { color = BLUE, dots = 3, speed = 0.3, lift = 2.5, opacity = 0.6, near = 0.018, far = 0.2 } = {}) {
  const c = new THREE.Color(color);
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  line.renderOrder = 10;
  line.visible = false;
  world.add(line);
  const balls = Array.from({ length: dots }, () => {
    const m = new THREE.Mesh(DOT, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false }));
    m.renderOrder = 11;
    m.visible = false;
    world.add(m);
    return m;
  });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), lastA = new THREE.Vector3(Infinity, 0, 0), lastB = new THREE.Vector3(Infinity, 0, 0);
  let curve = null, t = Math.random(), level = 0;
  const point = (o, out) => (o.isObject3D ? o.getWorldPosition(out) : out.copy(o));
  return (dt, on, camera) => {
    level += ((on ? 1 : 0) - level) * (1 - Math.exp(-dt / 0.35));
    const show = level > 0.02;
    line.visible = show;
    balls.forEach((m) => (m.visible = show && !!curve));
    if (!show) return;
    point(from, a), point(to, b);
    if (a.distanceTo(lastA) > 0.005 || b.distanceTo(lastB) > 0.005) {
      lastA.copy(a), lastB.copy(b);
      const mid = a.clone().lerp(b, 0.5);
      mid.y = Math.max(a.y, b.y) + lift;
      curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
      line.geometry.setFromPoints(curve.getPoints(48));
    }
    t = (t + dt * speed) % 1;
    line.material.opacity = opacity * level;
    balls.forEach((m, i) => {
      m.position.copy(curve.getPoint((t + i / dots) % 1));
      m.scale.setScalar(THREE.MathUtils.clamp(camera.position.distanceTo(m.position) * 0.0042, near, far));
      m.material.opacity = level;
    });
  };
}

// 导线里的通讯光点：沿曲线（局部坐标）从头跑到尾或反着跑；返回 set(进度 0～1 或 null 不显示, 反向?)
export function pulse(parent, curve, { color = GREEN, r = 0.0045 } = {}) {
  const m = new THREE.Mesh(DOT, new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.95 }));
  m.scale.setScalar(r);
  m.visible = false;
  parent.add(m);
  return (u, back = false) => {
    m.visible = u !== null && u >= 0 && u <= 1;
    if (m.visible) m.position.copy(curve.getPointAt(back ? 1 - u : u));
  };
}
