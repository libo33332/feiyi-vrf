// 样板场景：02 高效机房（新写法）。B1 一台水冷主机、两台冷冻泵、两台冷却泵，屋面两台冷却塔，侧墙一台群控柜。
// 只演示新框架的用法：三维部分照旧用 src/scene-kit.js 的零件和 public/models 的模型；界面全部交给外壳的公共组件。
// 教学示意参数，计算照搬旧 02 场景。
import * as THREE from "three";
import { mat, block, box, pipe, label, loadModel, fit, flow, circuit } from "../../../src/scene-kit.js";
import { PRODUCTS } from "../../../src/product-models.js";
import { createStage, type Vec3 } from "../../three/stage";
import type { NativeScene, SceneReading } from "../contract";

const B1 = -4.5, ROOF = 4.5;
const SUP = "#2f7fe0", RET = "#ef8a26", COOL_S = "#1fb5a8", COOL_R = "#7a5af0", CABLE = "#2b2f33";
// 默认镜头看向 B1 偏下一点，让机房落在底部面板上方
const VIEW = { pos: [19, 4.5, 24] as Vec3, target: [-1.5, -5.6, -0.5] as Vec3 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function solve(load: number, outdoor: number) {
  const lr = load / 100;
  const Q = 700 * lr;
  const chillerCop = 5.2 * (1 - 0.02 * (outdoor - 28)) * (1 - 0.5 * (lr - 0.8) ** 2);
  const pumpHz = clamp(25 + lr * 25, 25, 50);
  const towerHz = clamp(20 + (outdoor - 20) * 1.5, 20, 50);
  const total = Q / chillerCop + 2 * (15 * (pumpHz / 50) ** 3) + 2 * (18.5 * (pumpHz / 50) ** 3) + 2 * 7.5 * (towerHz / 50) ** 3;
  const cop = Q / total;
  return { lr, Q, chillerCop, pumpHz, towerHz, total, cop, saving: clamp(1 - 3.2 / cop, 0, 0.6) }; // 比定频基准（系统 COP 3.2）省下的电
}

const scene: NativeScene = {
  inputs: [
    { key: "load", label: "冷负荷率", min: 30, max: 100, step: 5, unit: "%", value: 70 },
    { key: "outdoor", label: "室外温度", min: 24, max: 38, step: 1, unit: "℃", value: 30 },
  ],
  legend: [["冷冻水供水", SUP], ["冷冻水回水", RET], ["冷却水", COOL_S], ["冷却回水", COOL_R], ["通讯线", CABLE]],

  mount(host, { mode, inputs, onReadings }) {
    const stage = createStage(host, { shadow: { left: -16, right: 16, top: 14, bottom: -10 } });
    const world = new THREE.Group();
    stage.scene.add(world);
    const conc = mat("#c9c6bf", { rough: 0.95 }), wall = mat("#eeede9", { rough: 0.95 }), steel = mat("#aeb4b8", { rough: 0.45, metal: 0.4 });

    // 楼板、后墙
    block(world, [-12, B1 - 0.2, -5], [12, B1, 5], conc);
    block(world, [-12, -0.2, -5], [12, 0, 5], conc);
    block(world, [-12, B1, -5.2], [12, ROOF, -5], wall);
    block(world, [-12, ROOF - 0.2, -5], [12, ROOF, 2], conc);
    label(world, "B1 · 冷站", [-10.5, B1 + 0.3, 4], "tag tag-floor");
    label(world, "屋面", [-10.5, ROOF + 0.3, 1.5], "tag tag-floor");

    // 主机、水泵（public/models 里的模型）
    const tags: Record<string, HTMLElement> = {};
    const glb = (file: string, length: number, at: Vec3, rotY: number, color?: string) => {
      const g = new THREE.Group();
      g.position.set(...at);
      world.add(g);
      loadModel(file).then((model: THREE.Object3D) => {
        if (color) model.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; m?.color?.set(color); });
        const holder = fit(model, length);
        holder.rotation.y = rotY;
        g.add(holder);
      });
      return g;
    };
    glb("chiller.glb", 3.2, [0, B1, 0], Math.PI / 2, "#35b56e");
    tags.ch = label(world, "水冷主机 <b></b>", [0, B1 + 1.9, 1.4], "tag tag-main").element;
    [-7.7, -5.3, 5.3, 7.7].forEach((x, i) => {
      block(world, [x - 0.9, B1, 1.4], [x + 0.9, B1 + 0.12, 2.2], conc);
      glb("pump.glb", 1.5, [x, B1 + 0.12, 1.8], Math.PI / 2);
      const t = label(world, `${i < 2 ? "冷冻泵" : "冷却泵"} <b></b>`, [x, B1 + 1.0, 2.2], "tag").element;
      if (i === 0) tags.pump = t;
    });
    // 冷却塔（简化方块）
    [4.5, 8.5].forEach((x, i) => {
      box(world, [3, 2.4, 3], [x, ROOF + 1.2, -1.5], mat("#eef1f2", { rough: 0.5 }));
      const t = label(world, `${i + 1}# 冷却塔 <b></b>`, [x, ROOF + 2.8, -0.2], "tag tag-main").element;
      if (i === 0) tags.twr = t;
    });

    // 管线（带流动效果，circuit 控制停流变灰）
    pipe(world, [[-3.5, B1 + 0.8, 1.2], [-6.5, B1 + 0.8, 1.2], [-11, B1 + 0.8, 1.2]], 0.08, SUP, { circuit: "chw" });
    pipe(world, [[-11, B1 + 0.5, 0.6], [-6.5, B1 + 0.5, 0.6], [-3.5, B1 + 0.5, 0.6]], 0.07, RET, { circuit: "chw" });
    pipe(world, [[3.5, B1 + 0.8, 1.2], [6.5, B1 + 0.8, 1.2], [6.5, ROOF + 0.4, 1.2], [4.5, ROOF + 0.4, 1.2], [4.5, ROOF + 0.4, 0]], 0.08, COOL_S, { circuit: "cw" });
    pipe(world, [[8.5, ROOF + 0.25, 0], [8.5, ROOF + 0.25, 0.6], [7.2, ROOF + 0.25, 0.6], [7.2, B1 + 0.5, 0.6], [3.5, B1 + 0.5, 0.6]], 0.07, COOL_R, { circuit: "cw" });

    // 群控柜（侧墙），柜里装飞奕产品；产品挂在 pieces 上，切方案时按方案的产品清单显示
    const cab = new THREE.Group();
    cab.position.set(-10.2, B1, -3.6);
    world.add(cab);
    box(cab, [1.6, 2.0, 0.45], [0, 1.0, 0], mat("#e7e8e6", { rough: 0.6 }));
    box(cab, [1.4, 1.8, 0.02], [0, 1.0, 0.23], mat("#f5f5f3", { rough: 0.7 }));
    label(cab, "群控柜", [0, 2.25, 0.3], "tag tag-dim");
    const pieces = new Map<string, THREE.Object3D>();
    const SLOTS: [string, number, number][] = [["E51", -0.42, 1.45], ["W01G", 0.0, 1.45], ["FQ11", 0.42, 1.45], ["FQ31", -0.42, 0.75], ["FQ22", 0.0, 0.75], ["电表", 0.42, 0.75]];
    for (const [id, x, y] of SLOTS) {
      const p = (PRODUCTS as { id: string; build: () => THREE.Object3D }[]).find((q) => q.id === id);
      if (!p) continue;
      const g = new THREE.Group();
      g.position.set(x, y, 0.25);
      const model = p.build();
      model.scale.setScalar(0.001 * 2.4);
      g.add(model);
      cab.add(g);
      pieces.set(id, g);
    }
    // 温度、压力传感器（简化）
    for (const [z, name] of [[1.2, "温度传感器"], [0.6, "压力传感器"]] as const) {
      const g = new THREE.Group();
      g.position.set(-8.6, B1 + (z > 1 ? 0.92 : 0.62), z);
      box(g, [0.06, 0.18, 0.06], [0, 0.09, 0], steel);
      label(g, name, [0, 0.35, 0.1], "tag tag-dim");
      world.add(g);
      pieces.set(name, g);
    }
    // 通讯线
    pipe(world, [[-10.2, B1 + 0.4, -3.3], [-10.2, B1 + 0.4, -2], [0, B1 + 0.4, -2], [0, B1 + 0.4, -1]], 0.012, CABLE);
    pipe(world, [[-10.2, B1 + 2.0, -3.6], [-10.2, ROOF - 0.4, -3.6], [6.5, ROOF - 0.4, -3.6]], 0.012, CABLE);

    // 状态：方案、输入 → 计算 → 管线流速、标签、读数
    let state = { mode, load: inputs.load ?? 70, outdoor: inputs.outdoor ?? 30 };
    const PRODUCTS_BY_MODE = (m: number) => MODE_PRODUCTS[m - 1] ?? [];
    const apply = () => {
      const r = solve(state.load, state.outdoor);
      flow.speed.value = r.lr;
      circuit("chw").value = r.lr > 0.1 ? 1 : 0;
      circuit("cw").value = r.lr > 0.1 ? 1 : 0;
      tags.ch.querySelector("b")!.textContent = `COP ${r.chillerCop.toFixed(2)}`;
      tags.pump.querySelector("b")!.textContent = `${r.pumpHz.toFixed(0)} Hz`;
      tags.twr.querySelector("b")!.textContent = `${r.towerHz.toFixed(0)} Hz`;
      const on = new Set(PRODUCTS_BY_MODE(state.mode));
      pieces.forEach((g, id) => (g.visible = on.size === 0 || on.has(id)));
      const readings: SceneReading[] = [
        { key: "cop", label: "系统 COP", value: r.cop, decimals: 2 },
        { key: "q", label: "冷量", value: r.Q, suffix: " kW" },
        { key: "kw", label: "总耗电", value: r.total, decimals: 1, suffix: " kW" },
        { key: "save", label: "比定频节能", value: r.saving * 100, suffix: "%" },
      ];
      onReadings(readings);
    };
    const MODE_PRODUCTS: string[][] = [["W01G", "E51", "FQ11", "FQ31", "FQ22", "电表", "温度传感器", "压力传感器"]];
    apply();
    stage.onFrame((dt) => (flow.time.value += dt));

    const resetView = () => stage.flyTo(VIEW.pos, VIEW.target, 0.9);
    stage.camera.position.set(...VIEW.pos);
    stage.controls.target.set(...VIEW.target);

    return {
      setMode(m) { state = { ...state, mode: m }; apply(); },
      setInputs(v) { state = { ...state, ...v }; apply(); },
      focus(id) {
        const g = pieces.get(id);
        if (!g) return;
        const p = g.getWorldPosition(new THREE.Vector3());
        stage.flyTo([p.x + 1.2, p.y + 0.6, p.z + 2.6], [p.x, p.y, p.z]);
      },
      setLabels(on) { stage.labels.domElement.style.display = on ? "" : "none"; },
      resetView,
      dispose() { stage.dispose(); },
    };
  },
};

export default scene;
