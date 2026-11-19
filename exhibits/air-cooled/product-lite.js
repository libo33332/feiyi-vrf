// 产品库的模型，在本场景里一次摆很多块时用（柜门上的电表、柜里的模拟量输入模块）。2026-11-14 用户：这两样原来是代码画的，换成产品库的模型。
// 造型、朝向都照产品库（src/product-models.js 的 BUILDERS）：模型师换了模型，这里自动跟着换。和 X.product() 相比多做三件事，都是为了省：
//   1. 离镜头 far 米以外只画一个同样大小的浅色盒子，走近了才换成真模型（远处看不清细节，一块真模型有十来万个三角面）；
//   2. 真模型用到了才加载：有一块走近了、显示着、而且没被方案库虚化，才去下载模型文件。
//      方案库（网址带 lib=N）里这些东西多数时候藏着或虚化着，就一直不下载（电表 6 MB、模拟量输入模块 2 MB）；
//   3. 一块模型有几百个零件，按材质并成几块，本场景所有块共用这一份（十几块电表不并的话每帧多画几千次）。
// liteProduct("电表", { size: [宽, 高, 深] }) 返回一个组，单位毫米、和 X.product() 里一样：背面在 z = 0、正面朝 +z、左右居中；自己乘 0.001 × 倍数。
//   size：这个产品在产品库里的外形（毫米），画盒子、算居中和缩放用——真模型没加载时也得知道多大；产品库换了尺寸不一样的模型要跟着改；
//   anchor："bottom"（默认）原点在底面，"center" 原点在上下正中；fit：[宽, 高]（米），等比缩到这个框里（这时不用自己设缩放）。
// 模型加载不出来就一直画盒子，只在控制台提醒，不影响场景里别的东西。
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PRODUCTS } from "../../src/product-models.js";

const FAR_MAT = new THREE.MeshStandardMaterial({ color: "#e4e6e8", roughness: 0.7 });
const FAR_BOX = new Map(); // "宽,高,深" → 盒子（同样大小的共用一份）
const farBox = ([w, h, d]) => {
  const key = `${w},${h},${d}`;
  if (!FAR_BOX.has(key)) FAR_BOX.set(key, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, d / 2));
  return FAR_BOX.get(key);
};
const f32 = (attr, size) => {
  const out = new Float32Array(attr.count * size);
  for (let i = 0; i < attr.count; i++) for (let c = 0; c < size; c++) out[i * size + c] = attr.getComponent(i, c);
  return new THREE.BufferAttribute(out, size);
};

// 把一块模型并成 [{ geometry, material }]（坐标已经是产品库摆好以后的毫米坐标），不按零件名字、位置找东西
function bake(model) {
  model.updateMatrixWorld(true);
  const byMat = new Map(), parts = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.getAttribute("position");
    if (!pos) return;
    // 一个零件几种材质、带顶点色或变形的：不并，原样带上
    if (Array.isArray(o.material) || o.material.vertexColors || o.isSkinnedMesh || o.geometry.morphAttributes.position) return void parts.push({ geometry: o.geometry.clone().applyMatrix4(o.matrixWorld), material: o.material });
    const geo = new THREE.BufferGeometry(), nor = o.geometry.getAttribute("normal"), uv = o.geometry.getAttribute("uv");
    geo.setAttribute("position", f32(pos, 3));
    if (nor) geo.setAttribute("normal", f32(nor, 3));
    geo.setAttribute("uv", uv ? f32(uv, 2) : new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    const index = o.geometry.index ? Array.from(o.geometry.index.array) : Array.from({ length: pos.count }, (_, i) => i);
    if (o.matrixWorld.determinant() < 0) for (let i = 0; i + 2 < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; // 镜像摆的零件：三角面翻回正面
    geo.setIndex(index);
    geo.applyMatrix4(o.matrixWorld);
    if (!nor) geo.computeVertexNormals();
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
  });
  for (const [material, list] of byMat) {
    const merged = list.length > 1 ? mergeGeometries(list, false) : list[0];
    if (merged) parts.push({ geometry: merged, material });
    else for (const geometry of list) parts.push({ geometry, material }); // 并不起来就各画各的
  }
  return parts;
}

const BAKED = new Map(); // 产品型号 → Promise（并好的那一份；加载不出来是 null）
function baked(id) {
  if (!BAKED.has(id))
    BAKED.set(id, new Promise((done) => {
      const p = PRODUCTS.find((item) => item.id === id);
      if (!p) return void (console.warn(`liteProduct：产品库里没有「${id}」，这里只画盒子`), done(null));
      const model = p.build(), t0 = performance.now(); // 模型文件加载完，产品库才把东西放进这个组
      const wait = () => {
        if (model.children.length) {
          try {
            done(bake(model));
          } catch (e) {
            console.warn(`liteProduct：「${id}」的模型并不起来，这里只画盒子`, e);
            done(null);
          }
        } else if (performance.now() - t0 > 30000) (console.warn(`liteProduct：「${id}」的模型 30 秒没加载出来，这里只画盒子`), done(null));
        else setTimeout(wait, 30);
      };
      wait();
    }));
  return BAKED.get(id);
}

// 方案库把无关的东西虚化时，是把网格的材质换成一份很淡的透明材质（plan-library.js 的 ghost）
const ghostly = (m) => (m && m !== FAR_MAT && !Array.isArray(m) && m.transparent && m.opacity < 0.5 ? m : null);

// eager：显示着就加载真模型（不等走近、虚化着也加载），far 写 Infinity 时一直画真模型、不换成盒子（11-19 用户看 118 截图：远看柜里两台变频器成了白盒子，「必须是所有我负责的场景统一用产品库的模型」）
export function liteProduct(id, { size, far = 6, anchor = "bottom", fit = null, eager = false }) {
  const [w, h] = size;
  const g = new THREE.Group(), lod = new THREE.LOD(), detail = new THREE.Group(), box = new THREE.Mesh(farBox(size), FAR_MAT);
  g.name = `lite-${id}`;
  box.receiveShadow = true;
  lod.addLevel(detail, 0);
  if (Number.isFinite(far)) lod.addLevel(box, far);
  else detail.add(box); // 一直用真模型那一档：没加载完先画盒子，加载完藏掉（见 fill；盒子留着，虚化 / 还原照旧跟着它）
  if (anchor === "center") lod.position.y = -h / 2;
  if (fit) g.scale.setScalar(Math.min(fit[0] / w, fit[1] / h));
  g.add(lod);
  let asked = false, ghost = null, loaded = false;
  const fill = (parts) => {
    if (parts?.length) loaded = true;
    if (loaded && box.parent === detail) box.visible = false;
    for (const { geometry, material } of parts ?? []) {
      const mesh = new THREE.Mesh(geometry, ghost ?? material);
      mesh.userData.own = material;
      mesh.receiveShadow = true; // 不投影子：东西小，投影看不出来，省一遍
      detail.add(mesh);
    }
  };
  // 每帧渲染前三维库会调这个（只有显示着的才调）：除了按远近换档，再管两件事——
  //   盒子被虚化 / 还原时，真模型的零件跟着虚化 / 还原（真模型可能是虚化之后才加载进来的，方案库那边不认识它）；
  //   走近了真模型还没到：先接着画盒子，没被虚化就去加载
  const update = lod.update;
  lod.update = function (camera) {
    update.call(this, camera);
    const now = ghostly(box.material);
    if (now !== ghost) {
      ghost = now;
      for (const mesh of detail.children) if (mesh !== box) mesh.material = ghost ?? mesh.userData.own; // 盒子自己的材质由方案库换，不动它
    }
    if (loaded || !detail.visible) return;
    box.visible = true;
    if (!asked && (!ghost || eager)) {
      asked = true;
      baked(id).then(fill);
    }
  };
  return g;
}
