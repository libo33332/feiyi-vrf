// 产品、场景、方案矩阵的统一入口。数据源还是 data/*.json 和 src/scenes.js（和旧页面共用一份），这里只加类型和查找方法。
import PRODUCT_DATA from "../../data/products.json";
import SCENARIO_DATA from "../../data/scenarios.json";
import BUYER_DATA from "../../data/buyers.json";
import { SCENES } from "../../src/scenes.js";
import { publicUrl } from "../base";

export interface Product {
  id: string;
  name: string;
  cat: string;
  role?: string;
  desc?: string;
  ports?: string[];
  leds?: string[];
  photo?: string;
  source?: string;
  note?: string;
  third?: boolean;
  iface?: string;
}
export interface Solution {
  name: string;
  targets: string[];
  products: string[];
}
export interface SceneEntry {
  seq: string; // 场景库里显示的编号：首页显示的场景按顺序 01、02……连着排（2026-11-10 用户：场景库编号重新排）；首页不显示的场景是 ""
  no: string; // 两位编号，例如 "08"
  slug: string; // 文件夹名，也是网址里的名字
  name: string;
  hint: string;
  solutions: Solution[];
  thumb?: string;
  hidden?: boolean;
}

export const products = PRODUCT_DATA as Product[];
const scenarios = SCENARIO_DATA as { name: string; solutions: Solution[] }[];
export const buyers = BUYER_DATA as Record<string, string>;
// 卖给谁：按钮上用短名，悬停看全称
export const BUYER_SHORT: Record<string, string> = { A: "工程总包", B: "节能分包", C: "渠道商", D: "机电厂家", E: "官方售后", F: "工程人员" }; // 2026-11-10 用户改名：售后服务 → 官方售后，终端客户 → 工程人员

// 缩略图：构建时由 Vite 收集，文件名就是型号（/ 换成 _）或场景文件夹名
const byFile = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(/\.png$/, ""), url]));
const PRODUCT_THUMBS = byFile(import.meta.glob("../../assets/products/*.png", { eager: true, query: "?url", import: "default" }));
const SCENE_THUMBS = byFile(import.meta.glob("../../assets/scenes/*.png", { eager: true, query: "?url", import: "default" }));

export const productThumb = (id: string): string | undefined => PRODUCT_THUMBS[id.replace(/\//g, "_")];
export const productById = (id: string) => products.find((p) => p.id === id);
// 网址和原来一样：products/?id=型号（场景里产品卡片的小箭头也是这个地址）
export const productLink = (id: string) => `/products/?id=${encodeURIComponent(id)}`;

// 全部场景（含首页不显示的 02）；首页列表用 shownScenes。编号用 src/scenes.js 里写的 no（撤掉的编号空着，不按排第几个算）
export const scenes: SceneEntry[] = (SCENES as { no: number; slug: string; name: string; hint: string; hidden?: boolean }[]).map((s) => ({
  ...s,
  no: String(s.no).padStart(2, "0"),
  seq: "",
  solutions: scenarios.find((x) => x.name === s.name)?.solutions ?? [],
  thumb: SCENE_THUMBS[s.slug],
}));
export const shownScenes = scenes.filter((s) => !s.hidden);
// 显示用的编号连着排（02 首页不显示，后面的往前补）；src/scenes.js 里的 no 不动，分支名、改动检查还按它认
shownScenes.forEach((s, i) => (s.seq = String(i + 1).padStart(2, "0")));
export const sceneBySlug = (slug: string) => scenes.find((s) => s.slug === slug);
// 网址和原来一样：exhibits/<文件夹>/?mode=2
export const sceneLink = (slug: string, mode?: number) => `/exhibits/${slug}/${mode ? `?mode=${mode}` : ""}`;
// 首页（src/home/，飞奕方案库）是另一个 React 程序：从产品页、场景页回首页都是整页跳转（用 <a href>，不用路由的 Link）
export const homeLink = (tab?: "ai" | "products" | "scenes") => publicUrl(tab ? `?tab=${tab}` : "");

// 一个产品用在哪些场景的哪些方案里（按矩阵）
export function usesOf(id: string) {
  return shownScenes.flatMap((scene) =>
    scene.solutions.flatMap((solution, i) => (solution.products.includes(id) ? [{ scene, mode: i + 1, solution }] : [])),
  );
}

// public/ 下的文件（照片、模型）的完整地址：页面现在不一定在根目录（products/、exhibits/<文件夹>/），按网站根目录算
export { publicUrl };
