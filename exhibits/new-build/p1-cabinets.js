// 外滩源柜子里的飞奕产品登记成装卸件（柜内模型、接线由 src/cabinet-interior.js 照搬外滩源生成）：
// 每类产品一个不可见的外框件，供产品卡片点过去开柜门、闪烁定位；同类第一件挂产品标签。
import { THREE } from "./kit/exhibit-kit.js";
import { CABINET_LAYOUTS } from "./kit/cabinet-interior.js";

const PRODUCT = { w01p: "W01G", fq12: "FQ12", fq11: "FQ11", vfd: "变频器" };
const MODULE = { FQ31: "FQ31", FQ24: "FQ24", KZ: "FQ22", FQ22: "FQ22", NO: "FQ22", NC: "FQ22", YY: "FQ22", II: "FQ22", IO: "FQ22" };
const NAMES = { FQ31: "FQ31 万能通讯模块", FQ22: "FQ22 IO 管理单元（KZ + NO / NC / YY / II / IO）", FQ24: "FQ24 · 集水井液位 4G 上云", FQ11: "FQ11 大型边缘终端", W01G: "W01G 水机控制器", FQ12: "FQ12 小型边缘终端", 变频器: "变频器" };
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });

// texts：{ 产品: 标签 html } 覆盖默认标签文字
export function markProducts(X, cab, key, texts = {}) {
  const L = CABINET_LAYOUTS[key];
  const k = cab.w / (L.width ?? 600);
  const groups = {};
  for (const it of L.items) {
    const name = it.kind === "module" ? MODULE[it.label] : PRODUCT[it.kind];
    if (!name) continue;
    const g = X.piece(name, cab.inside);
    g.position.set(it.x * k, cab.h / 2 + it.y * k, 0.06);
    g.userData.lift = 0;
    g.userData.cabinet = cab;
    cab.products.add(name);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(it.w * k, it.h * k, 0.06), HIDDEN));
    if (it.model) { // 版位里放产品库模型：按宽度缩放，底边对齐版位底边，背面贴安装板
      const PM = { 变频器: [0.1092, 0.193] }[name];
      if (PM) {
        // 模型放进柜体（不放进产品件）：客户原有的变频器跟柜子一起显示、一起虚化。放进产品件的话，方案库会把它当成「我们的产品」一直实心显示，
        //   柜子虚化了它还在，远景里像一个飘着的灰方块（11-09 走查：第 7 条「改造前没有变频器」时也冒出两台）
        const s = (it.w * k) / PM[0], m = X.product(name, s);
        m.position.set(g.position.x, g.position.y - (it.h * k) / 2, g.position.z - 0.048);
        cab.inside.add(m);
      }
    }
    (groups[name] ??= []).push(g);
  }
  for (const [name, list] of Object.entries(groups)) {
    const g = list[0], h = g.children[0].geometry.parameters.height;
    g.userData.label = X.tag(g, texts[name] ?? `${NAMES[name] ?? name}${list.length > 1 ? ` × ${list.length}` : ""}`, [0, h / 2 + 0.06, 0.08]);
  }
  return cab;
}
