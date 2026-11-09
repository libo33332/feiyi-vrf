// 产品三维查看：转台自动旋转，可切正面 / 侧面 / 顶部 / 三分之四视角。产品造型来自 src/product-models.js（和旧页面共用）。
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PRODUCTS } from "../../src/product-models.js";
import type { Stage } from "./stage";
import { useStage } from "./useStage";

export type ViewName = "three" | "front" | "side" | "top";
const DIRS: Record<ViewName, [number, number, number]> = { three: [0.55, 0.42, 1], front: [0, 0.0001, 1], side: [1, 0.0001, 0], top: [0, 1, 0.0001] };

// onGrab：用户在画面上按下鼠标（拖动查看）时调用，产品页用它停止自动旋转
export default function ProductViewer({ id, view, spin, onLoading, onGrab }: { id: string; view: ViewName; spin: boolean; onLoading?: (loading: boolean) => void; onGrab?: () => void }) {
  const stageRef = useRef<Stage | null>(null);
  const holder = useRef(new THREE.Group());
  const turntable = useRef(new THREE.Group());
  const spinRef = useRef(spin);
  const loadingCb = useRef(onLoading);
  const grabCb = useRef(onGrab);
  useEffect(() => {
    spinRef.current = spin;
    loadingCb.current = onLoading;
    grabCb.current = onGrab;
  });

  const frame = (name: ViewName) => {
    const stage = stageRef.current;
    if (!stage) return;
    const box = new THREE.Box3().setFromObject(holder.current);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.62;
    const dist = (radius / Math.sin(THREE.MathUtils.degToRad(stage.camera.fov / 2))) * 1.05;
    const d = new THREE.Vector3(...DIRS[name]).normalize().multiplyScalar(dist);
    stage.controls.target.copy(centre);
    stage.camera.position.copy(centre).add(d);
    stage.controls.update();
  };
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  });

  const host = useStage(
    (stage) => {
      stageRef.current = stage;
      const { scene, controls, sun, renderer } = stage;
      Object.assign(controls, { minDistance: 0.06, maxDistance: 3, maxPolarAngle: Math.PI });
      Object.assign(sun.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 1, far: 60 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0002;
      sun.shadow.normalBias = 0.002;
      renderer.toneMappingExposure = 1.1;
      scene.environmentIntensity = 0.8;
      const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.12 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.0005;
      floor.receiveShadow = true;
      scene.add(floor, turntable.current);
      turntable.current.add(holder.current);
      const stop = stage.onFrame((dt) => {
        if (spinRef.current) turntable.current.rotation.y += dt * 0.35;
      });
      const grab = () => grabCb.current?.();
      renderer.domElement.addEventListener("pointerdown", grab);
      return () => {
        renderer.domElement.removeEventListener("pointerdown", grab);
        stop();
        scene.remove(turntable.current);
        stageRef.current = null;
      };
    },
    [],
    { fov: 28, near: 0.005, far: 50 },
  );

  // 换产品：清掉旧模型，装新模型，模型加载完再对一次镜头
  useEffect(() => {
    const p = (PRODUCTS as { id: string; build: () => THREE.Object3D }[]).find((q) => q.id === id);
    if (!p) return;
    holder.current.clear();
    turntable.current.rotation.y = 0;
    const model = p.build();
    model.scale.setScalar(0.001);
    holder.current.add(model);
    let alive = true;
    const settle = () => {
      if (!alive) return;
      const c = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
      model.position.x -= c.x;
      model.position.z -= c.z;
      frameRef.current("three");
      loadingCb.current?.(false);
    };
    loadingCb.current?.(true);
    model.addEventListener("loaded" as never, settle);
    // 代码画的造型没有 loaded 事件，下一帧直接对镜头
    const t = window.setTimeout(() => !model.children.length || settle(), 0);
    return () => {
      alive = false;
      window.clearTimeout(t);
      model.removeEventListener("loaded" as never, settle);
    };
  }, [id]);

  useEffect(() => {
    frameRef.current(view);
  }, [view]);

  return <div ref={host} style={{ position: "relative", width: "100%", height: "100%" }} />;
}
