import * as THREE from "three";
import { Parts } from "../parts.js";
import { createInstallerHand } from "./a8-installation-hand.js";

export const VALVE_INSTALL_SECONDS = 7.2;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const amount = clamp(value);
  return amount * amount * (3 - 2 * amount);
};
const between = (time, start, end) => smooth((time - start) / (end - start));

export function valveInstallationFrame(seconds, first = true) {
  const time = Math.max(0, seconds);
  if (!first) {
    const complete = between(time, 6.3, 6.8);
    return { oldOpacity: 1 - complete, oldOffset: 0, newVisible: time >= 6.8, newOffset: 0, phase: complete === 1 ? "complete" : "waiting" };
  }
  return {
    oldOpacity: 1 - between(time, 2.05, 2.75),
    oldOffset: 0.54 * between(time, 1.1, 2.05),
    newVisible: time >= 2.85,
    newOffset: 0.54 * (1 - between(time, 2.85, 4.15)),
    phase: time < 1.1 ? "unfasten" : time < 2.75 ? "remove" : time < 4.15 ? "insert" : time < 5.7 ? "fasten" : time < 6.3 ? "withdraw" : time < VALVE_INSTALL_SECONDS ? "batch" : "complete",
  };
}

export function manualBranchValve(parent, at, radius) {
  const group = new THREE.Group();
  group.name = "a8-original-manual-valve";
  group.position.set(...at);
  parent.add(group);
  const parts = new Parts();
  parts.cyl([0, 0, 0], radius, 0.3462, "#42616a", { seg: 32, kind: "metal" });
  parts.cyl([0, 0, 0], radius * 1.18, 0.23, "#42616a", { seg: 32, kind: "metal" });
  for (const vertical of [-0.135, 0.135]) {
    parts.cyl([0, vertical, 0], radius * 1.52, 0.026, "#aab4b9", { seg: 32, kind: "metal" });
    for (let bolt = 0; bolt < 8; bolt++) {
      const angle = bolt * Math.PI / 4;
      parts.cyl([Math.cos(angle) * radius * 1.27, vertical, Math.sin(angle) * radius * 1.27], 0.009, 0.038, "#69767c", { seg: 6, kind: "metal" });
    }
  }
  parts.cyl([0, 0, radius + 0.065], 0.025, 0.14, "#9ca9ad", { axis: "z", kind: "metal" });
  parts.box([0, 0, radius + 0.15], [0.07, 0.065, 0.065], "#425258", "metal");
  parts.build(group, { shadow: true });
  const wheel = new THREE.Group();
  wheel.position.z = radius + 0.205;
  group.add(wheel);
  const rim = new Parts();
  rim.torus([0, 0, 0], 0.1, 0.012, "#aa4739", { kind: "matte", seg: 40 });
  rim.cyl([0, 0, 0], 0.023, 0.032, "#8f9ba0", { axis: "z", kind: "metal" });
  for (let spoke = 0; spoke < 4; spoke++) {
    const geometry = new THREE.BoxGeometry(0.18, 0.012, 0.012).rotateZ(spoke * Math.PI / 4);
    rim.add(geometry, "#aa4739", "matte");
  }
  rim.build(wheel, { shadow: true });
  const materials = [];
  group.traverse(object => {
    if (!object.isMesh) return;
    object.material = object.material.clone();
    materials.push(object.material);
  });
  return { group, wheel, materials, base: group.position.clone() };
}

export function createValveInstaller(parent) {
  const root = new THREE.Group();
  root.name = "a8-valve-installation-guide";
  root.userData.lib = [12];
  root.userData.campusSkip = true;
  parent.add(root);
  const hand = createInstallerHand();
  hand.group.scale.setScalar(0.46);
  root.add(hand.group);
  const tool = new THREE.Group();
  tool.name = "a8-flange-socket-tool";
  root.add(tool);
  const parts = new Parts();
  parts.cyl([0, 0.045, 0], 0.008, 0.09, "#a4b3bc", { kind: "metal" });
  parts.cyl([0, 0.12, 0], 0.019, 0.07, "#236396", { kind: "matte" });
  parts.cyl([0, 0, 0], 0.013, 0.022, "#8b9a9f", { kind: "metal", seg: 6 });
  parts.build(tool);
  root.visible = false;
  const contact = new THREE.Vector3();
  function update(seconds, anchor, active) {
    const frame = valveInstallationFrame(seconds);
    root.visible = active && seconds < 6.3;
    if (!root.visible) return;
    root.position.copy(anchor);
    tool.visible = frame.phase === "unfasten" || frame.phase === "fasten";
    const appearance = between(seconds, 0, 0.22) * (1 - between(seconds, 5.7, 6.3));
    hand.setOpacity(appearance);
    if (tool.visible) {
      const tightening = frame.phase === "fasten";
      const localTime = seconds - (tightening ? 4.15 : 0);
      const lower = localTime > (tightening ? 0.75 : 0.55);
      const direction = lower ? -1 : 1;
      tool.position.set(0.07, direction * 0.173, 0.07);
      tool.rotation.set(0, (tightening ? 1 : -1) * localTime * Math.PI * 4, lower ? Math.PI : 0);
      hand.group.rotation.set(0, 0, lower ? Math.PI : 0);
      hand.pose(0.9, true);
      contact.copy(tool.position).add(new THREE.Vector3(0, direction * 0.12, 0));
      hand.placeAt(contact);
    } else {
      hand.group.rotation.set(0, 0, -0.15);
      hand.pose(0.8, false, "grasp");
      const offset = frame.phase === "remove" ? frame.oldOffset : frame.newOffset;
      contact.set(0.03, 0.025, offset + 0.28);
      if (frame.phase === "withdraw") contact.x += between(seconds, 5.7, 6.3) * 0.32;
      hand.placeAt(contact);
    }
  }
  function installProbe(progress, anchor) {
    root.visible = progress < 1;
    if (!root.visible) return;
    root.position.copy(anchor);
    tool.visible = false;
    hand.group.rotation.set(0, 0, -0.2);
    hand.pose(0.85, true, "pinch");
    hand.setOpacity(between(progress, 0, 0.12) * (1 - between(progress, 0.8, 1)));
    hand.placeAt(contact.set(0.03, 0.02, 0.15 + 0.25 * (1 - between(progress, 0.1, 0.8))));
  }
  return { root, update, installProbe };
}

export function applyValveFrame(slot, frame) {
  const old = slot.original;
  old.group.visible = frame.oldOpacity > 0.001;
  old.group.position.copy(old.base);
  old.group.position.z += frame.oldOffset;
  for (const material of old.materials) {
    const transparent = frame.oldOpacity < 1;
    if (material.transparent !== transparent) material.needsUpdate = true;
    material.transparent = transparent;
    material.opacity = frame.oldOpacity;
    material.depthWrite = !transparent;
  }
  slot.vp.visible = frame.newVisible;
  slot.vp.scale.setScalar(1);
  slot.vp.position.z = old.base.z + frame.newOffset;
  slot.vp.position.y = old.base.y;
}
