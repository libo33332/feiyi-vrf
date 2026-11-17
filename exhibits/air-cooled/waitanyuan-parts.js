// 照搬自外滩源项目（waitanyuan-realistic/src/hvac-renderer.js）的传感器、电表建模：按实物照片建的程序模型，
// 各零件带顶点色，合并成一个网格。makeSensor / buildSensor 原样拷过来，只把输出接到本项目的网格上。
// 电表 2026-11-14 起不再用这里画的（原来的 electricMeters / roundedSlab 已删），换成产品库的模型，见文件末尾的 meterRow。
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { liteProduct } from "./product-lite.js";

const UP = new THREE.Vector3(0, 1, 0);
const STEEL = "#d4d9dd", BRASS = "#c9a13b", BLACK = "#1b1d20";
const hex = (parts, radius, length, y, color) => cylinder(parts, radius, length, [0, y, 0], color, "y", 1.25, 6);
function ballValve(parts, radius, y) {
  // 黄铜球阀：六角阀体、两端螺纹接头、扁手柄
  cylinder(parts, radius * 0.55, radius * 2.6, [0, y, 0], BRASS, "y", 1.3, 12);
  hex(parts, radius, radius * 1.6, y, BRASS);
  box(parts, [radius * 3.4, radius * 0.22, radius * 0.6], [radius * 1.9, y + radius * 0.2, 0], "#c3c9ce", 1.2);
}
const PALETTE = { shell: "#71a5bd", metal: "#a4bdc7", dark: "#173246", trim: "#366277", screen: "#3ce9ff", room: "#31556b" };

function colored(geometry, color, intensity = 1, shaded = true) {
  const shade = new THREE.Color(color).multiplyScalar(intensity);
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const colors = new Float32Array(positions.count * 3);
  for (let index = 0; index < positions.count; index++) {
    const lighting = shaded && normals ? 0.76 + Math.max(0, normals.getY(index)) * 0.2 + Math.max(0, normals.getZ(index)) * 0.1 : 1;
    colors[index * 3] = shade.r * lighting;
    colors[index * 3 + 1] = shade.g * lighting;
    colors[index * 3 + 2] = shade.b * lighting;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}
function part(parts, geometry, color = PALETTE.metal, position = [0, 0, 0], rotation = null, intensity = 1.25) {
  if (rotation) geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
  geometry.translate(...position);
  parts.push(colored(geometry, color, intensity));
}
function box(parts, size, position, color = PALETTE.metal, intensity = 1.25, rotation = null) {
  part(parts, new THREE.BoxGeometry(...size), color, position, rotation, intensity);
}
function cylinder(parts, radius, length, position, color = PALETTE.metal, axis = "y", intensity = 1.25, segments = 12) {
  const rotation = axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : null;
  part(parts, new THREE.CylinderGeometry(radius, radius, length, segments), color, position, rotation, intensity);
}
function segment(parts, startPoint, endPoint, radius, color, intensity = 1.25) {
  const start = new THREE.Vector3(...startPoint);
  const end = new THREE.Vector3(...endPoint);
  const direction = end.clone().sub(start);
  const length = direction.length();
  if (length < 0.0001) return;
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 8);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
  geometry.translate(...start.add(end).multiplyScalar(0.5).toArray());
  parts.push(colored(geometry, color, intensity));
}

// 零件合并成网格：外滩源用的是带顶点色的金属感材质（这里亮度系数略压一点，配本项目的灯光）
const LIT = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.38 });
function toMesh(parts) {
  const geometry = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  const mesh = new THREE.Mesh(geometry, LIT);
  mesh.castShadow = true;
  return mesh;
}

// 噪声传感器整体缩小到 0.7；贴在设备侧面（side）的传感器躺平、轴线顺着设备长边，靠一块垫板贴在机壳上
function makeSensor(parts, device) {
  const start = parts.length;
  let exit = new THREE.Vector3(...buildSensor(parts, device));
  const transform = new THREE.Matrix4();
  if (device.sensorKind === 'noise') transform.premultiply(new THREE.Matrix4().makeScale(0.7, 0.7, 0.7));
  if (device.mount === 'side') {
    // 局部 y 为设备长边方向、z 为朝外法线：筒身中心移到原点，再往外让出筒半径和垫板厚
    const box3 = new THREE.Box3();
    for (const geometry of parts.slice(start)) { geometry.computeBoundingBox(); box3.union(geometry.boundingBox); }
    box3.applyMatrix4(transform);
    const radius = Math.max(box3.max.x, -box3.min.x, box3.max.z, -box3.min.z), pad = 0.014;
    transform.premultiply(new THREE.Matrix4().makeTranslation(0, -(box3.min.y + box3.max.y) / 2, radius + pad));
    for (const geometry of parts.slice(start)) geometry.applyMatrix4(transform);
    box(parts, [radius * 1.6, (box3.max.y - box3.min.y) * 0.5, pad], [0, 0, pad / 2], '#9aa2a8', 1.2);
    return exit.applyMatrix4(transform).toArray();
  }
  for (const geometry of parts.slice(start)) geometry.applyMatrix4(transform);
  return exit.applyMatrix4(transform).toArray();
}
function buildSensor(parts, device) {
  const kind = device.sensorKind;
  if (kind === 'pressure') {
    // 焊接短管 + 黄铜球阀 + 不锈钢变送器 + 顶部黑色方形插头
    cylinder(parts, 0.032, 0.05, [0, 0.025, 0], '#8c7b6b', 'y', 1.1);
    ballValve(parts, 0.045, 0.12);
    hex(parts, 0.038, 0.035, 0.205, BRASS);
    cylinder(parts, 0.031, 0.17, [0, 0.31, 0], STEEL, 'y', 1.35, 16);
    cylinder(parts, 0.036, 0.02, [0, 0.235, 0], STEEL, 'y', 1.2, 16);
    box(parts, [0.085, 0.075, 0.085], [0, 0.432, 0], BLACK, 1);
    cylinder(parts, 0.011, 0.012, [0, 0.475, 0], STEEL, 'y', 1.3);
    return [0, 0.48, 0];
  }
  if (kind === 'temperature') {
    // 插入式护套管 + 浅灰蓝接线盒（白盖板、四角螺钉、侧面电缆接头）
    cylinder(parts, 0.028, 0.05, [0, 0.025, 0], '#8c7b6b', 'y', 1.1);
    cylinder(parts, 0.016, 0.09, [0, 0.095, 0], STEEL, 'y', 1.3);
    box(parts, [0.24, 0.09, 0.16], [0, 0.185, 0], '#a8cfe8', 1.15);
    box(parts, [0.245, 0.032, 0.165], [0, 0.246, 0], '#eef2f5', 1.15);
    for (const x of [-1, 1]) for (const z of [-1, 1]) cylinder(parts, 0.009, 0.006, [x * 0.1, 0.264, z * 0.062], '#c6ccd1', 'y', 1.2);
    for (const x of [-1, 1]) box(parts, [0.03, 0.05, 0.05], [x * 0.13, 0.2, -0.05], '#a8cfe8', 1.1);
    cylinder(parts, 0.022, 0.05, [0.05, 0.18, 0.1], '#b9c0c6', 'z', 1.2);
    return [0, 0.27, 0];
  }
  if (kind === 'flow' && device.flowStyle === 'ultrasonic') {
    // 插入式超声波流量计探头：原点在管道中心、局部 x 为管道走向。两支探头一左一右从管道两侧水平插进管内（沿管前后错开）；
    // 每支为焊接底座 + 六角压紧螺母 + 不锈钢探杆 + 黑色接线帽，探杆从螺母里伸出、一截没入管内。两根探头线先竖直上到管顶上方，再走到中间的接线盒
    const r = device.pipeRadius, junction = new THREE.Vector3(0, r + 0.2, 0);
    for (const side of [-1, 1]) {
      const x0 = side * 0.16, at = distance => [x0, 0, side * (r + distance)];
      segment(parts, at(-0.03), at(0.035), 0.032, '#8c7b6b', 1.1);
      segment(parts, at(0.035), at(0.065), 0.036, '#b9bec2', 1.25);
      segment(parts, at(-0.02), at(0.17), 0.016, STEEL, 1.35);
      segment(parts, at(0.17), at(0.205), 0.024, '#2d3a45', 1);
      const end = at(0.205), up = [x0, junction.y, end[2]];
      segment(parts, end, up, 0.007, '#1d1f22', 1);
      segment(parts, up, [x0, junction.y, 0], 0.007, '#1d1f22', 1);
      segment(parts, [x0, junction.y, 0], junction.toArray(), 0.007, '#1d1f22', 1);
    }
    box(parts, [0.07, 0.05, 0.05], junction.toArray(), '#3a4046', 1);
    return [0, junction.y + 0.025, 0];
  }
  if (kind === 'surface') {
    // 贴片式温度传感器（按现场照片）：原点在管道中心、局部 y 为管道走向、局部 +z 为贴装一侧。
    // 不锈钢探头（细圆柱 + 压线收口）顺着管子贴在外壁上，两道不锈钢喉箍连同探头一起箍在管上（箍带、螺丝扣），收口处引出银白色细线
    const r = device.pipeRadius, z = r + 0.012;
    for (const y of [-0.035, 0.03]) {
      part(parts, new THREE.TorusGeometry(r + 0.005, 0.005, 6, 28), STEEL, [0, y, 0], [Math.PI / 2, 0, 0], 1.35);
      box(parts, [0.026, 0.016, 0.02], [0, y, r + 0.03], '#b9bec2', 1.3);
      cylinder(parts, 0.005, 0.03, [0.006, y, r + 0.03], '#9aa1a6', 'x', 1.3, 8);
    }
    cylinder(parts, 0.009, 0.08, [0, -0.005, z], STEEL, 'y', 1.4, 12);
    cylinder(parts, 0.011, 0.02, [0, 0.045, z], '#c3c8cc', 'y', 1.3, 12);
    return [0, 0.06, z];
  }
  if (kind === 'smoke') {
    // 点型光电感烟探测器：倒吊在顶板下，白色底座、圆形探测腔（侧面一圈进烟格栅）、底部红色指示灯
    cylinder(parts, 0.065, 0.015, [0, -0.0075, 0], '#f2f4f5', 'y', 1.25, 28);
    cylinder(parts, 0.055, 0.03, [0, -0.03, 0], '#e9ecee', 'y', 1.25, 28);
    for (let index = 0; index < 16; index++) { const angle = index / 16 * Math.PI * 2;box(parts, [0.004, 0.018, 0.012], [Math.cos(angle) * 0.0555, -0.03, Math.sin(angle) * 0.0555], '#9aa3aa', 1, [0, -angle, 0]); }
    cylinder(parts, 0.045, 0.012, [0, -0.051, 0], '#f2f4f5', 'y', 1.25, 28);
    cylinder(parts, 0.006, 0.004, [0.025, -0.059, 0], '#d23b2b', 'y', 1.6, 10);
    return [0, 0, 0];
  }
  if (kind === 'waterMeter') {
    // 自来水补水管（白色 PPR 管；立管或放倒沿墙脚走）+ 管上的水表：表前表后两个铜球阀、黄铜表壳横在管上、顶部圆形表盘（玻璃罩、黑色读数窗、红色指针）
    const r = 0.032, below = device.pipeBelow, above = device.pipeAbove;
    cylinder(parts, r, below - 0.2, [0, -(below + 0.2) / 2, 0], '#e9edef', 'y', 1.15, 16);
    cylinder(parts, r, above - 0.2, [0, (above + 0.2) / 2, 0], '#e9edef', 'y', 1.15, 16);
    // 放倒的管（沿墙脚或架空横走）：两端拐弯接墙、接顶板或落地
    // 管子在两端拐弯：bends 每项 [在局部 y 的位置, 拐向的局部轴, 带正负的长度]
    for (const [y, axis, length] of device.bends ?? []) {
      part(parts, new THREE.SphereGeometry(r, 12, 8), '#e9edef', [0, y, 0], null, 1.15);
      cylinder(parts, r, Math.abs(length), axis === 'x' ? [length / 2, y, 0] : [0, y, length / 2], '#e9edef', axis, 1.15, 16);
    }
    for (const y of [-0.24, 0.24]) { ballValve(parts, 0.04, y);cylinder(parts, r * 1.25, 0.04, [0, y + Math.sign(y) * 0.05, 0], BRASS, 'y', 1.2, 6); }
    cylinder(parts, 0.05, 0.3, [0, 0, 0], BRASS, 'y', 1.2, 16);
    for (const y of [-0.13, 0.13]) cylinder(parts, 0.055, 0.03, [0, y, 0], BRASS, 'y', 1.25, 6);
    cylinder(parts, 0.085, 0.05, [0, 0, 0.07], BRASS, 'z', 1.2, 24);
    cylinder(parts, 0.075, 0.012, [0, 0, 0.1], '#f3f5f6', 'z', 1.3, 24);
    box(parts, [0.07, 0.018, 0.004], [0, 0.03, 0.108], '#1d2a33', 1);
    box(parts, [0.006, 0.05, 0.004], [0.02, -0.01, 0.108], '#d23b2b', 1.4, [0, 0, 0.6]);
    return [0, 0.1, 0];
  }
  if (kind === 'flowHead') {
    // 超声波流量计表头（挂墙，局部 +z 朝外）：浅灰壳体、深蓝面框、青色液晶屏、四个按键，底部两个电缆接头
    box(parts, [0.3, 0.38, 0.012], [0, 0, 0.006], '#9aa3aa', 1.2);
    box(parts, [0.28, 0.36, 0.1], [0, 0, 0.062], '#dfe4e8', 1.15);
    box(parts, [0.24, 0.26, 0.008], [0, 0.03, 0.115], '#203a5c', 1.1);
    box(parts, [0.18, 0.09, 0.006], [0, 0.08, 0.121], PALETTE.screen, 1.6);
    for (const x of [-0.06, -0.02, 0.02, 0.06]) box(parts, [0.028, 0.022, 0.008], [x, -0.03, 0.121], '#c9d2d8', 1.2);
    box(parts, [0.2, 0.018, 0.004], [0, -0.075, 0.12], '#e6a23c', 1.2);
    for (const x of [-0.08, 0.08]) cylinder(parts, 0.016, 0.03, [x, -0.195, 0.062], '#9aa2a8', 'y', 1.2);
    for (const x of [-0.08, 0.08]) cylinder(parts, 0.016, 0.03, [x, 0.195, 0.062], '#9aa2a8', 'y', 1.2);
    return [0.08, 0.21, 0.062];
  }
  if (kind === 'flow') {
    // 插入式电磁流量计：球阀 + 不锈钢插杆 + 圆形转换器表头（正面小显示屏朝 +z）
    cylinder(parts, 0.05, 0.06, [0, 0.03, 0], '#8c7b6b', 'y', 1.1);
    ballValve(parts, 0.06, 0.13);
    cylinder(parts, 0.026, 0.26, [0, 0.33, 0], STEEL, 'y', 1.35, 16);
    hex(parts, 0.045, 0.04, 0.22, STEEL);
    cylinder(parts, 0.04, 0.05, [0, 0.465, 0], '#e3e7ea', 'y', 1.2, 16);
    cylinder(parts, 0.13, 0.09, [0, 0.58, 0], '#e3e7ea', 'z', 1.2, 24);
    cylinder(parts, 0.134, 0.02, [0, 0.58, 0.045], '#2f6fb5', 'z', 1.25, 24);
    box(parts, [0.13, 0.075, 0.012], [0, 0.6, 0.058], PALETTE.screen, 1.6);
    box(parts, [0.07, 0.016, 0.01], [0, 0.535, 0.058], '#1d2a33', 1);
    return [0, 0.68, 0];
  }
  if (kind === 'noise' && device.mount !== 'wall') {
    // 贴在设备机壳上：L 形支架的底板贴住机壳，圆筒竖直立在支架上，拾音口朝上
    box(parts, [0.15, 0.012, 0.15], [0, 0.006, 0], STEEL, 1.2);
    box(parts, [0.15, 0.13, 0.012], [0, 0.065, -0.07], STEEL, 1.2);
    cylinder(parts, 0.044, 0.44, [0, 0.24, 0], STEEL, 'y', 1.35, 16);
    for (let index = 0; index < 7; index++) cylinder(parts, 0.047, 0.01, [0, 0.06 + index * 0.025, 0], '#bfc5ca', 'y', 1.2, 16);
    cylinder(parts, 0.06, 0.022, [0, 0.045, 0], STEEL, 'y', 1.25, 6);
    cylinder(parts, 0.06, 0.022, [0, 0.235, 0], STEEL, 'y', 1.25, 6);
    cylinder(parts, 0.038, 0.014, [0, 0.466, 0], '#3a3f45', 'y', 1);
    cylinder(parts, 0.022, 0.04, [0.05, 0.12, 0], '#9aa2a8', 'x', 1.2);
    return [0.075, 0.12, 0];
  }
  if (kind === 'noise') {
    // 挂墙：不锈钢长圆筒（上段螺纹），L 形不锈钢支架固定在墙上，下端拾音口
    const z = 0.1;
    box(parts, [0.15, 0.2, 0.012], [0, 0.02, 0.006], STEEL, 1.2);
    box(parts, [0.15, 0.012, 0.13], [0, 0.11, 0.065], STEEL, 1.2);
    cylinder(parts, 0.044, 0.44, [0, 0.0, z], STEEL, 'y', 1.35, 16);
    for (let index = 0; index < 7; index++) cylinder(parts, 0.047, 0.01, [0, 0.03 + index * 0.025, z], '#bfc5ca', 'y', 1.2, 16);
    cylinder(parts, 0.06, 0.022, [0, 0.128, z], STEEL, 'y', 1.25, 6);
    cylinder(parts, 0.06, 0.022, [0, 0.092, z], STEEL, 'y', 1.25, 6);
    cylinder(parts, 0.038, 0.014, [0, -0.226, z], '#3a3f45', 'y', 1);
    cylinder(parts, 0.024, 0.04, [0, 0.24, z], '#9aa2a8', 'y', 1.2);
    return [0, 0.26, z];
  }
  if (kind === 'gas') {
    // 可燃气体探测器（挂墙，局部 +z 朝外）：黄色防爆壳体、正面小显示窗和指示灯，底部朝下的不锈钢传感头
    box(parts, [0.17, 0.22, 0.012], [0, 0, 0.006], '#9aa3aa', 1.2);
    box(parts, [0.15, 0.17, 0.09], [0, 0.01, 0.057], '#e2b62e', 1.15);
    cylinder(parts, 0.05, 0.03, [0, 0.01, 0.105], '#d7a823', 'z', 1.15, 20);
    box(parts, [0.06, 0.025, 0.008], [0, 0.03, 0.12], PALETTE.screen, 1.6);
    cylinder(parts, 0.007, 0.008, [0.03, -0.01, 0.121], '#4dff7a', 'z', 2, 8);
    cylinder(parts, 0.028, 0.06, [0, -0.1, 0.057], STEEL, 'y', 1.35, 16);
    cylinder(parts, 0.03, 0.012, [0, -0.135, 0.057], '#3a3f45', 'y', 1, 16);
    cylinder(parts, 0.014, 0.04, [0, 0.11, 0.057], '#9aa2a8', 'y', 1.2);
    return [0, 0.13, 0.057];
  }
  if (kind === 'flue') {
    // 烟气监测传感器：插在锅炉烟道上的不锈钢取样探杆，上接灰色分析仪表头和电缆接头
    cylinder(parts, 0.045, 0.03, [0, 0.015, 0], '#8c7b6b', 'y', 1.1, 16);
    hex(parts, 0.04, 0.03, 0.045, STEEL);
    cylinder(parts, 0.018, 0.22, [0, 0.17, 0], STEEL, 'y', 1.35, 12);
    box(parts, [0.2, 0.15, 0.12], [0, 0.35, 0], '#c9ced2', 1.15);
    box(parts, [0.1, 0.05, 0.008], [0, 0.37, 0.064], PALETTE.screen, 1.6);
    cylinder(parts, 0.016, 0.04, [0, 0.445, 0], '#9aa2a8', 'y', 1.2);
    return [0, 0.465, 0];
  }
  if (kind === 'vibration') {
    // 不锈钢圆筒，底部六角座贴在设备上，中段标签，顶部电缆接头
    hex(parts, 0.042, 0.04, 0.02, STEEL);
    cylinder(parts, 0.036, 0.13, [0, 0.105, 0], STEEL, 'y', 1.35, 16);
    cylinder(parts, 0.0365, 0.06, [0, 0.11, 0], '#eef1f3', 'y', 1.25, 16);
    hex(parts, 0.026, 0.02, 0.18, STEEL);
    cylinder(parts, 0.02, 0.04, [0, 0.21, 0], '#c3c9ce', 'y', 1.25);
    return [0, 0.23, 0];
  }
  // 投入式液位传感器：井口东沿上的角钢支架挂住电缆，不锈钢圆筒吊在水下，底端绿色护帽
  const inward = -0.12, bottom = -device.drop;
  box(parts, [0.22, 0.012, 0.09], [-0.03, 0.006, 0], '#9aa3aa', 1.2);
  box(parts, [0.012, 0.09, 0.09], [0.075, 0.045, 0], '#9aa3aa', 1.2);
  cylinder(parts, 0.012, 0.03, [inward, 0.027, 0], '#5b6268', 'y', 1);
  segment(parts, [inward, 0.04, 0], [inward, bottom + 0.15, 0], 0.012, BLACK, 1);
  // 展示放大：探头筒身加粗加长，顶端电缆护套接头，底端绿色护帽和进水孔
  cylinder(parts, 0.05, 0.36, [inward, bottom, 0], STEEL, 'y', 1.4, 20);
  cylinder(parts, 0.04, 0.05, [inward, bottom + 0.2, 0], '#c3c9ce', 'y', 1.25, 16);
  cylinder(parts, 0.0505, 0.08, [inward, bottom + 0.06, 0], '#eef1f3', 'y', 1.25, 20);
  cylinder(parts, 0.052, 0.05, [inward, bottom - 0.2, 0], '#2fbf5a', 'y', 1.2, 20);
  return [0.04, 0.05, 0];
}

// 一个传感器：device 同外滩源的设备数据（sensorKind、mount、pipeRadius、flowStyle、drop、pipeBelow、pipeAbove、bends）。
// 返回 { g, exit }：g 的原点在安装面、+y 背离安装面（挂墙的 +z 背离墙面；side 贴装的局部 y 顺着设备长边、+z 为朝外法线），exit 为信号线出线口（局部坐标）
export function sensorModel(device) {
  const parts = [];
  const exit = makeSensor(parts, device);
  const g = new THREE.Group();
  g.add(toMesh(parts));
  return { g, exit };
}

// 一排电表（贴在柜门外，或装在柜里的安装板上）：原点在排中心、+z 朝外。返回组
// 2026-11-14 用户：换成产品库的电表模型（「电表」DTSU1710-G 三相导轨电能表，和产品页是同一块）；原来是照外滩源现场画的挂墙表（宽 150、高 220 mm）。
// 新表是导轨表、比原来矮：放大到和原来一样宽（1.45 倍，间距还是 190 mm），背后加一段导轨。
// 离镜头 7 米以外只画一个盒子，走近了才加载真模型（product-lite.js）。
// bottom：表底落在这个高度（柜里从下面接线上来的用，例如 -0.11 是原来那块表的底边）；不传就上下居中在原点
const METER_SIZE = [103.5, 84.3, 62.2]; // 产品库里这块表的宽、高、深（毫米，11-14 量的）；产品库换了尺寸不一样的模型要跟着改
const METER_K = 1.45, METER_PITCH = 0.19, METER_H = METER_SIZE[1] * 0.001 * METER_K, RAIL_T = 0.006;
export function meterRow(count, { bottom } = {}) {
  const parts = [], g = new THREE.Group(), y0 = bottom ?? -METER_H / 2;
  box(parts, [(count - 1) * METER_PITCH + 0.19, 0.035, RAIL_T], [0, y0 + METER_H / 2, RAIL_T / 2], "#b7bcc0", 1.2);
  g.add(toMesh(parts));
  for (let i = 0; i < count; i++) {
    const m = liteProduct("电表", { size: METER_SIZE, far: 7 });
    m.scale.setScalar(0.001 * METER_K);
    m.position.set((i - (count - 1) / 2) * METER_PITCH, y0, RAIL_T);
    g.add(m);
  }
  return g;
}

// 电动阀（外滩源 makeChangeoverValve）：法兰 + 螺栓、深色阀体（局部 x 为管道走向）、阀杆、执行器；切换阀带绿色开关指示（常亮表示开）。原点在管道中心
export function valveModel(pipeRadius, withIndicator = true) {
  const parts = [], g = new THREE.Group();
  const radius = pipeRadius, flange = radius * 1.9, body = Math.max(0.16, radius * 2.2);
  for (const side of [-1, 1]) {
    cylinder(parts, flange, 0.035, [side * body * 0.62, 0, 0], PALETTE.metal, "x", 1.2, 16);
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * Math.PI * 2;
      cylinder(parts, 0.012, 0.07, [side * body * 0.62, Math.cos(angle) * flange * 0.8, Math.sin(angle) * flange * 0.8], PALETTE.metal, "x", 1.4, 6);
    }
  }
  cylinder(parts, flange * 0.95, body, [0, 0, 0], PALETTE.dark, "x", 0.9, 16);
  const top = flange * 0.95;
  cylinder(parts, 0.03, 0.18, [0, top + 0.09, 0], PALETTE.metal);
  box(parts, [0.3, 0.2, 0.24], [0, top + 0.28, 0], "#8a96a3", 1.1);
  if (!withIndicator) box(parts, [0.36, 0.035, 0.06], [0.1, top + 0.42, 0], PALETTE.metal, 1.2);
  g.add(toMesh(parts));
  if (withIndicator) {
    const lit = new THREE.MeshStandardMaterial({ color: "#39d98a", emissive: "#39d98a", emissiveIntensity: 0.9, roughness: 0.4 });
    const indicator = new THREE.Group();
    indicator.position.set(0, top + 0.4, 0);
    for (const [geometry, position] of [[new THREE.BoxGeometry(0.42, 0.04, 0.07), [0.1, 0.02, 0]], [new THREE.SphereGeometry(0.045, 12, 8), [0, 0.06, 0]]]) {
      const mesh = new THREE.Mesh(geometry, lit);
      mesh.position.set(...position);
      indicator.add(mesh);
    }
    g.add(indicator);
    g.userData.indicator = { group: indicator, material: lit };
  }
  return g;
}
