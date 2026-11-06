import { publicProduct } from "./kit/public-products.js";
import { THREE, box, mat } from "./kit/equipment.js";
import { displaySurface } from "./display-surface.js";
import { controlRoom } from "./control-actions.mjs";
import { signalCable } from "./kit/sensors.js";

export function installRoomControls(exhibit, floors) {
  const manual = () => document.dispatchEvent(new Event("inspect-cabinet"));
  const panels = floors.map((floor, index) => {
    const group = new THREE.Group();
    group.name = `${index + 1}F-F18G-wall-thermostat`;
    group.position.set(1.34,floor+1.45,-.45);
    group.rotation.y=-Math.PI/2;
    exhibit.world.add(group);
    box(group, [.105, .105, .018], [0, 0, -.006], mat("#e9eff0"));
    const model = publicProduct("F18G");
    model.scale.setScalar(.001);
    const mount = () => {
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -center.y, -bounds.min.z);
      group.add(model);
    };
    if (model.children.length) mount();
    else model.addEventListener("loaded", mount);
    const screen = displaySurface(group, .074, .055, [0, .007, .0465]);
    const entry = exhibit.focusable(group, { dir: [.1, .08, 1], dist: .5 });
    const operate = action => { manual(); controlRoom(exhibit.state, index, action); exhibit.syncPanel(); };
    for (const [horizontal, text, action] of [[-.026, "−", "cooler"], [0, "⏻", "toggle"], [.026, "+", "warmer"]]) {
      const button = displaySurface(group, .016, .012, [horizontal, -.031, .0465], { background: "#63757b", color: "#f4fbff", maxFontSize: 340 });
      button.update([text]);
      button.mesh.name = `${index + 1}F-thermostat-${action}`;
      const control = exhibit.focusable(button.mesh, { action: () => operate(action) });
      control.toggleOnly = true;
    }
    signalCable(exhibit.world, [[.1,floor+1.48,1.7],[.1,floor+2.91,1.7],[5.35,floor+2.91,1.7],[5.35,floor+2.91,2.6]]);
    return { group, screen, entry, operate };
  });
  const controls = document.createElement("details");
  controls.className = "room-thermostat-controls";
  controls.innerHTML = `<summary>楼层温控器 · F18G</summary>${floors.map((floor, index) => `<div class="room-thermostat-row"><button type="button" data-room-focus="${index}">${index + 1}F 面板</button><button type="button" data-room-action="toggle" data-room="${index}" aria-label="${index + 1}F 温控器开关">开关</button><button type="button" data-room-action="cooler" data-room="${index}" aria-label="${index + 1}F 降低设定温度">−</button><output data-room-setting="${index}"></output><button type="button" data-room-action="warmer" data-room="${index}" aria-label="${index + 1}F 提高设定温度">+</button></div>`).join("")}<small>房间温度为 26 ℃ 演示值；设定满足或关机后，水阀与风机联动。面板外壳沿用仓库模型。</small>`;
  document.querySelector(".presentation-detail-content").prepend(controls);
  controls.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-room-focus")) { manual(); exhibit.focusOn(panels[Number(button.dataset.roomFocus)].entry); }
    else panels[Number(button.dataset.room)].operate(button.dataset.roomAction);
  });
  exhibit.onFrame((delta, result, state) => {
    panels.forEach((panel, index) => {
      panel.screen.update([`SET ${state.roomSetpoints[index]}.0 ℃`, `ROOM ${state.roomTemperatures[index]}.0 ℃`, !state.rooms[index] ? "OFF" : result.rooms[index] ? "COOL / AUTO" : "TEMP SATISFIED"], result.rooms[index] ? "#b5f3dc" : "#b4c4ce");
      controls.querySelector(`[data-room-setting="${index}"]`).textContent = `${state.roomSetpoints[index]} ℃`;
      const power = controls.querySelector(`[data-room="${index}"][data-room-action="toggle"]`);
      power.setAttribute("aria-pressed", String(state.rooms[index]));
      power.textContent = state.rooms[index] ? "开" : "关";
    });
  });
  return panels;
}
