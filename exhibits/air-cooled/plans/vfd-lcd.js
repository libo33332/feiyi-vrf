// 方案库 · 原有水泵柜里两台变频器的液晶小屏（2026-11-18 晚照 01 第 3 条 a3.js 的 vfdLcd 写的；lcd() 照 plans/c7-parts.js 那份，c7 归别的窗口，这里另抄一份不 import 它）。
// ③「变频器调整」那一步：485 指令一到，屏幕先闪两下新的设定，再显示输出频率连续往下降（01 用户 11-18：「增加变频器调整的动画，把我这些流程细节」）。
// 不按产品模型 / 柜内布置里的零件找屏幕（CLAUDE.md：造型会换），自己贴一块画布小屏：位置照 kit/cabinet-interior.js 里 ACS550 的画法算——
//   变频器中心 x ±0.2 m、底边 1.29 m、高 0.79 m，操作面板小屏在中心往上 0.395 × 高 ≈ 离地 2.0 m；正面 z 用 lib-ac.js 的 VFD_Z（柜子局部坐标），往前 9 mm 贴着面板。
//   位置是示意（屏幕大小 64 × 26 mm，宽高比照 01 的 80 × 32：5 位数「50.00」放得下；比模型里那块画的小屏略大一点，远一点也看得清）。
import { THREE } from "../kit/exhibit-kit.js";
import { FONT } from "../lib-icons.js";

// 液晶小屏：画布贴图，set(大字, 单位) 重画（数字不变不重画）
export function lcd(parent, w, h, at, { bg = "#0b2417", fg = "#86ffa8" } = {}) {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = Math.round((256 * h) / w);
  const c = cv.getContext("2d");
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.set(...at);
  parent.add(mesh);
  let last = null;
  const set = (big, unit = "Hz") => {
    const key = `${big}|${unit}`;
    if (key === last) return;
    last = key;
    c.fillStyle = bg;
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = fg;
    c.textBaseline = "middle";
    c.textAlign = "right";
    c.font = `bold ${cv.height * 0.62}px Menlo, Consolas, monospace`;
    c.fillText(big, cv.width * 0.78, cv.height * 0.54);
    c.textAlign = "left";
    c.font = `bold ${cv.height * 0.34}px ${FONT}`;
    c.fillText(unit, cv.width * 0.8, cv.height * 0.62);
    map.needsUpdate = true;
  };
  set("50.00");
  return Object.assign(set, { mesh });
}

// 原有水泵柜（lib-ac.js 的 LPC）里两台变频器各一块：返回 [set1, set2]（set(大字, 单位)），mesh 挂在 LPC.g 上，跟着柜子显隐
// 11-19 变频器换成产品库「变频器」模型（kit/cabinet-interior.js 的 vfd）：机身宽 0.25、高 0.439、底边 1.29，
//   模型正面那块小屏中心离底边约 88% 高（1.676）、比机身中心偏左约 4% 宽（0.01），宽约 39% 机身宽；照产品缩略图估，示意
export const VFD_X = [-0.2, 0.2], VFD_LCD_Y = 1.676, VFD_LCD_DX = -0.01;
export function vfdLcds(LPC, VFD_Z) {
  if (!LPC?.g) return [];
  return VFD_X.map((x) => lcd(LPC.g, 0.08, 0.032, [x + VFD_LCD_DX, VFD_LCD_Y, VFD_Z + 0.006]));
}
