import { THREE, COLOR, group, box, cylinder, path, label, product, rail, fan, valve, flow, duct, roomEnvelope, surface } from './library-geometry.js';
import { equipmentAsset } from './kit/detailed-equipment.js';
import { sensorAsset } from './kit/sensors.js';
import { createInstallerHand } from './library-installation-hand.js';
import { TERMINAL_PLANS } from './library-plans.js';
import { detailPart } from './realism-assets.js';
import { CABINET_PROFILES } from '../../data/cabinet-config.js';
import { BA_ROOM_POINTS } from '../../data/ba-room-linkage.js';
import { cabinetCable, cabinetRoute } from '../../src/cabinet-wiring.js';
import { cabinetServiceRow, catalogCabinetPart, cabinetBus, oldCabinetMaterial, markOriginalCabinet } from '../../src/retrofit-cabinet.js';
import { cabinetDetails, refineEquipment, pipeFlange, pipeSupport, wallMountDetails, ductHanger, fanFrameDetails, ecFan, extractOriginalFan, fastener, waterCabinetDetails } from './library-realism.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };
const vector = value => new THREE.Vector3(...value);
const extent = (minimum, maximum) => new THREE.Box3(vector(minimum), vector(maximum));

export async function buildTerminalLibrary(exhibit, library) {
  const root = group(exhibit.world, [0, 0, 0], 'terminal-scheme-library'); root.userData.lib = true;
  const ready = [], scenes = new Map();
  const hand = createInstallerHand(); root.add(hand.group); hand.group.scale.setScalar(.64); hand.group.visible = false;
  let active, previousTime = performance.now(), operatingTime = 0, quantitySignature = '', productFocus = null;
  const quantityRoot = group(root, [0, 0, 0], 'quantity-preview');
  const quantityParts = [];
  function register(scene, key, object, options = {}) {
    object.userData.libraryMount = key;
    const record = { key, object, home: object.position.clone(), rotation: object.rotation.clone(), offset: options.offset ?? [0, 0, .45], ...options };
    scene.mounts.push(record);
    if (object.userData.ready) ready.push(object.userData.ready);
    return record;
  }
  function remove(scene, key, object, offset = [.8, .2, .7]) {
    object.userData.libraryRemoval = key;
    const materials = [];
    object.traverse(child => {
      if (!child.material) return;
      child.material = Array.isArray(child.material) ? child.material.map(material => material.clone()) : child.material.clone();
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) materials.push({ material, opacity: material.opacity, transparent: material.transparent });
    });
    scene.removals.push({ key, object, home: object.position.clone(), offset, materials });
  }
  function makeCabinets(scene) {
    const tall = [5, 7, 10].includes(scene.plan.seq);
    scene.cabinetRows = tall ? { height: 2.35, services: 2.1, supply: 1.76, gateway: 1.43, control: scene.plan.seq === 10 ? .98 : 1.08, terminal: .19 } : { height: 1.85, services: 1.62, supply: 1.18, gateway: .9, control: .48, terminal: .16 };
    const cabinetX = scene.plan.seq === 10 ? -3.4 : -4.75;
    const cabinetName = scene.plan.seq === 9 ? 'BA 控制柜' : scene.plan.seq === 10 ? '水冷柜机控制柜' : '组空控制柜';
    const original = exhibit.cabinet({ parent: scene.root, at: [cabinetX, .04, -2.55], w: 1.1, h: scene.cabinetRows.height, d: .48, name: '原' + cabinetName, plate: ['客户原有', cabinetName], logo: false, shell: oldCabinetMaterial(), doorMat: oldCabinetMaterial() });
    markOriginalCabinet(original);
    const adjacent = exhibit.cabinet({ parent: scene.root, at: [cabinetX + 1.28, .04, -2.55], w: 1.1, h: scene.cabinetRows.height, d: .48, name: '新增飞奕控制箱', plate: ['末端控制', '控制箱'], logo: true });
    for (const cabinet of [original, adjacent]) cabinetDetails(cabinet, scene.cabinetRows);
    const originalLogic = group(original.inside, [.27, scene.cabinetRows.gateway, .11], 'existing-control-and-safety');
    box(originalLogic, [.22, .27, .16], [0, 0, 0], '#6b818a'); box(originalLogic, [.15, .08, .013], [0, .035, .088], '#c2d4bc');
    box(originalLogic, [.178, .1, .008], [0, .035, .084], '#3a5056', .004);
    for (const side of [-1, 1]) {
      fastener(originalLogic, [side * .086, -.104, .082], 'z', .007);
      for (let index = 0; index < 5; index++) box(originalLogic, [.035, .004, .006], [side * .064, -.04 - index * .01, .083], '#40555b', .001);
    }
    label(originalLogic, scene.plan.seq === 9 ? '原 BA' : '原联锁', [0, .21, .02], .52);
    scene.cabinets = { original, adjacent };
    scene.originalLogic = originalLogic;
    return original;
  }
  function addControls(scene) {
    if ([8, 9].includes(scene.plan.seq)) return;
    const plan = scene.plan, cabinet = scene.cabinets.original;
    const controlId = [1, 2, 3].includes(plan.seq) ? 'FQ23S' : plan.seq === 4 ? 'FQ71' : [9, 10].includes(plan.seq) ? 'FQ11' : 'FQ24';
    const rows = scene.cabinetRows;
    register(scene, 'rail', rail(cabinet.inside, [0, rows.control - .04, .08], .82), { cabinet: true, gesture: 'tool', offset: [0, .08, .4] });
    const controller = product(cabinet.inside, controlId, [plan.seq === 7 ? .19 : plan.seq === 3 ? -.22 : plan.seq === 10 ? 0 : -.14, rows.control, .16], plan.seq === 3 ? .25 : plan.seq === 10 ? .38 : .29);
    register(scene, 'control', controller, { cabinet: true, gesture: 'grasp', din: true });
    scene.controller = controller;
    if (plan.seq === 3) {
      scene.valveController = product(cabinet.inside, 'FQ71A', [.22, rows.control, .16], .25);
      register(scene, 'valveControl', scene.valveController, { cabinet: true, gesture: 'grasp', din: true });
      scene.valveController.userData.upstream = 'FQ31-TX';
    }
    const services = cabinetServiceRow(cabinet.inside, { position: [0, rows.services, .06], width: .8 });
    register(scene, 'services', services, { cabinet: true, din: true, gesture: 'grasp' });
    scene.services = services;
    const uplink = CABINET_PROFILES[plan.line]?.uplink;
    if (uplink === 'FQ31-TX') {
      const gateway = catalogCabinetPart(cabinet.inside, uplink, [-.22, rows.gateway, .15], [.25, .25, .17]);
      register(scene, 'uplink', gateway, { cabinet: true, din: true, gesture: 'grasp' });
      gateway.userData.role = 'cloud-gateway';
      controller.userData.upstream = uplink;
      scene.gateway = gateway;
    }
    if (plan.seq === 10) {
      const communicator = catalogCabinetPart(cabinet.inside, 'FQ31', [-.22, rows.gateway, .15], [.25, .25, .17]);
      register(scene, 'communication', communicator, { cabinet: true, din: true, gesture: 'grasp' });
      communicator.userData.upstream = 'FQ11'; scene.communicator = communicator;
      const ioRail = rail(cabinet.inside, [0, .48, .08], .82);
      register(scene, 'io', ioRail, { cabinet: true, noHand: true, offset: [0, 0, 0] });
      const io = product(cabinet.inside, 'FQ23', [0, .5, .16], .31);
      register(scene, 'io', io, { cabinet: true, din: true, gesture: 'grasp' });
      io.userData.upstream = 'FQ11'; scene.io = io;
    }
    if (plan.seq === 7) {
      const edge = product(cabinet.inside, 'FQ12', [-.2, 1.08, .16], .28);
      register(scene, 'edge', edge, { cabinet: true, gesture: 'grasp', din: true }); scene.edge = edge;
      const existingDrive = product(cabinet.inside, '变频器', [0, .68, .14], .35); ready.push(existingDrive.userData.ready);
      label(existingDrive, '原有调速设备', [0, .3, 0], .7);
    }
    if (plan.seq === 5) {
      const holder = group(cabinet.inside, [0, .56, .14], 'supported-new-VFD');
      box(holder, [.59, .68, .025], [0, 0, -.08], '#a5b3b5'); box(holder, [.58, .035, .26], [0, -.34, .03], '#889da6');
      for (const side of [-1, 1]) for (const height of [-.28, .28]) fastener(holder, [side * .245, height, -.062], 'z', .015);
      const drive = product(holder, '变频器', [0, 0, .15], .48); ready.push(drive.userData.ready);
      label(holder, '变频器 · 施工配套', [0, .39, .02], .9, COLOR.blue);
      register(scene, 'vfd', holder, { cabinet: true, offset: [0, .3, .42], gesture: 'point', supported: true });
    }
    const wires = group(cabinet.inside, [0, 0, 0], 'module-terminal-wiring');
    const controlChannel = rows.height > 2 ? rows.control - .18 : rows.terminal + .1;
    const communicationDevice = scene.gateway ?? scene.communicator;
    const gatewayHeight = communicationDevice ? rows.gateway : rows.control;
    cabinetBus(wires, cabinetRoute([-.25, rows.services - .1, .16], [-.22, gatewayHeight - .11, .16], {
      side: .46, fromY: rows.services - .14, toY: communicationDevice ? rows.gateway - .18 : controlChannel,
    }));
    if (communicationDevice) cabinetBus(wires, cabinetRoute([-.22, rows.gateway - .11, .16], [controller.position.x + .07, rows.control - .12, .18], {
      side: .452, fromY: rows.gateway - .18, toY: controlChannel,
    }));
    for (const [index, side] of [-1, 1].entries()) cabinetCable(wires, cabinetRoute([controller.position.x + side * .07, rows.control - .12, .18], [-.2 + index * .36, rows.terminal + .014, .103], {
      side: .46 - index * .008, fromY: controlChannel + index * .007, toY: rows.terminal + .1 + index * .007,
    }), index ? '#a78a5e' : '#587d9c');
    if (scene.valveController) {
      cabinetBus(wires, cabinetRoute([-.22, rows.gateway - .11, .16], [.27, rows.control - .11, .18], {
        side: .436, fromY: rows.gateway - .19, toY: controlChannel + .022,
      }));
      cabinetCable(wires, cabinetRoute([.18, rows.control - .11, .18], [.28, rows.terminal + .014, .103], {
        side: .428, fromY: controlChannel + .03, toY: rows.terminal + .09,
      }), '#a78a5e');
    }
    if (scene.io) {
      cabinetBus(wires, cabinetRoute([-.08, rows.control - .13, .16], [-.07, .64, .18], {
        side: .436, fromY: controlChannel + .02, toY: .71,
      }));
      for (const [index, horizontal] of [-.08, .08].entries()) cabinetCable(wires, cabinetRoute([horizontal, .36, .18], [horizontal, rows.terminal + .014, .103], {
        side: .42 + index * .008, fromY: .29 + index * .008, toY: rows.terminal + .08 + index * .008,
      }), index ? '#a78a5e' : '#587d9c');
    }
    register(scene, 'wires', wires, { cabinet: true, offset: [0, 0, .05], gesture: 'tool' });
    if (plan.seq === 9) {
      const communication = group(cabinet.inside);
      cabinetBus(communication, cabinetRoute([-.14, rows.control + .14, .17], [.27, rows.gateway - .14, .17], {
        side: .444, fromY: rows.gateway - .18, toY: rows.gateway - .18,
      }));
      register(scene, 'baLink', communication, { cabinet: true, gesture: 'pinch', offset: [0, 0, .07] });
    }
  }
  function buildAhuScene(plan) {
    const scene = { plan, root: group(root, [0, 0, 0], 'terminal-plan-' + plan.seq), mounts: [], removals: [], air: [], rotors: [], status: [] };
    scene.background = group(scene.root, [0, 0, 0], 'context-envelope'); roomEnvelope(scene.background, 12.8, 7);
    makeCabinets(scene);
    const unit = equipmentAsset(scene.root, 'ahu', [-1.5, .16, .3]); scene.ahu = unit; ready.push(unit.ready); unit.xray(true);
    refineEquipment(unit, 'ahu');
    scene.equipmentTitle = label(scene.root, '组合式空调器 AHU-01', [-1.5, 2.1, .8], 2.25);
    box(scene.root, [.1, .65, 4.9], [1.05, .325, -.7], '#d2ded7');
    label(scene.root, '设备间', [-4.8, 2.8, -.9], 1.3);
    label(scene.root, '典型使用区域', [3.7, 2.7, .4], 2.1);
    duct(scene.root, [[-3.9, 2.85, -1.5], [-3.9, 2.85, .3], [-3.9, 1.25, .3], [-3.6, 1.25, .3]], .42);
    duct(scene.root, [[.6, 1.25, .3], [1.35, 1.25, .3], [1.35, 2.95, .3], [1.35, 2.95, -2.55], [5.2, 2.95, -2.55]], .42);
    scene.returnDuct = duct(scene.root, [[5.2, 2.45, -1.5], [-3.9, 2.45, -1.5]], .33, .28);
    for (const horizontal of [-2.9, -.8, 1.9, 4.5]) ductHanger(scene.returnDuct, [horizontal, 2.45, -1.5], .33, .28);
    for (const horizontal of [2.5, 4.6]) ductHanger(scene.root, [horizontal, 2.95, -2.55], .42, .35);
    label(scene.root, plan.seq === 3 ? '回风 → 混合风' : '回风 → 测温 → 混合风', [-.1, 2.9, -1.45], 2.4, '#817648');
    for (const horizontal of [2.3, 4.7]) {
      box(scene.root, [1.55, .08, .7], [horizontal, .78, .1], '#dac4a3');
      for (const side of [-1, 1]) box(scene.root, [.05, .72, .5], [horizontal + side * .65, .38, .1], '#849694');
      box(scene.root, [.47, .4, .06], [horizontal, 1.04, -.06], '#60747d');
      box(scene.root, [.5, .06, .4], [horizontal, .48, .9], '#9cadad');
      duct(scene.root, [[horizontal, 2.95, -2.55], [horizontal, 2.75, -2.55]], .35);
    }
    const air = flow(scene.root, [[-3.8, 2.85, .58], [-3.8, 1.25, .58], [.73, 1.25, .58], [1.35, 2.95, .58], [1.35, 2.95, -2.25], [4.7, 2.95, -2.25], [4.7, 1.3, .1]], COLOR.air, 26); scene.air.push(air);
    scene.waterConnections = group(scene.root, [0, 0, 0], 'coil-water-pipes-and-supports');
    for (const [height, color] of [[.62, COLOR.supply], [1.04, COLOR.return]]) {
      if ([3, 4].includes(plan.seq) && height === 1.04) {
        path(scene.waterConnections, [[-5.85, height, 1.1], [-3.74, height, 1.1]], .055, color);
        path(scene.waterConnections, [[-3.26, height, 1.1], [-2.15, height, 1.1], [-2.15, height, 1.01]], .055, color);
        for (const side of [-1, 1]) pipeFlange(scene.waterConnections, [-3.5 + side * .24, height, 1.1], .15, -side);
      } else path(scene.waterConnections, [[-5.85, height, 1.1], [-2.15, height, 1.1], [-2.15, height, 1.01]], .055, color);
      for (const horizontal of [-5.25, -2.7]) pipeSupport(scene.waterConnections, [horizontal, .04, 1.1], height - .04, .055, height > .8);
      cylinder(scene.waterConnections, [-2.31, height, 1.1], [-2.24, height, 1.1], .074, surface('#c0c4bf', 1, .35), 6);
    }
    scene.water = flow(scene.root, [[-2.2, 1.13, 1.2], [-5.7, 1.13, 1.2]], COLOR.return, 12);
    const originalValve = valve(scene.root, [-3.5, 1.04, 1.1], false, [3, 4].includes(plan.seq) ? .366 : .42);
    if ([3, 4].includes(plan.seq)) {
      remove(scene, 'oldValveRemoved', originalValve.root);
      const replacement = valve(scene.root, [-3.5, 1.04, 1.1]); scene.valve = replacement;
      register(scene, 'valve', replacement.root, { offset: [0, .15, .8], gesture: 'grasp', replacement: 'oldValveRemoved' });
      if (plan.seq === 3) {
        replacement.root.name = 'coil-motorized-shutoff-valve';
        replacement.root.userData.equipmentName = '盘管电动开关阀';
        scene.supplyWater = flow(scene.root, [[-5.7, .7, 1.2], [-2.2, .7, 1.2]], COLOR.supply, 12);
        const valveWiring = group(scene.root, [0, 0, 0], 'coil-valve-control-conduit');
        path(valveWiring, [[-4.75, .2, -2.3], [-4.75, .12, -2.3], [-5.1, .12, -2.3], [-5.1, .12, 1.4], [-3.5, .12, 1.4], [-3.5, 1.36, 1.4], [-3.5, 1.36, 1.23]], .012, '#899997');
        register(scene, 'wires', valveWiring, { noHand: true, offset: [0, 0, 0] });
      }
    }
    if ([2, 4, 5, 7].includes(plan.seq)) {
      const sensor = sensorAsset(scene.root, 'duct', [-2.4, 2.45, -1.31], { scale: 1.45 }); ready.push(sensor.ready);
      scene.sensorSurface = group(scene.root, [0, 0, 0], 'probe-duct-wall-and-flange');
      box(scene.sensorSurface, [1.05, .28, .33], [-2.4, 2.45, -1.5], '#b6c5ca', .006);
      cylinder(scene.sensorSurface, [-2.4, 2.45, -1.36], [-2.4, 2.45, -1.26], .048, '#a9b6b9');
      box(scene.sensorSurface, [.17, .17, .012], [-2.4, 2.45, -1.319], surface('#aab7ba', 1, .47), .004);
      for (const horizontal of [-.064, .064]) for (const vertical of [-.064, .064]) fastener(scene.sensorSurface, [-2.4 + horizontal, 2.45 + vertical, -1.31], 'z', .009);
      register(scene, 'sensor', sensor.group, { offset: [0, 0, .45], gesture: 'pinch' });
      sensor.group.userData.equipmentName = '回风温度探头';
      const sensorWiring = group(scene.root);
      path(sensorWiring, [[-2.4, 2.45, -1.17], [-2.4, 2.8, -1.17], [-4.6, 2.8, -1.17], [-4.6, 2.8, -2.38], [-4.6, 1.2, -2.38]], .008, '#5d7293');
      register(scene, 'wires', sensorWiring, { noHand: true, offset: [0, 0, 0] });
    }
    if (plan.seq === 3) {
      const wall = group(scene.root, [5.1, 1.43, -3.44], 'typical-region-sensor-wall');
      box(wall, [1.1, 1.65, .08], [0, 0, 0], '#d7e0d9');
      box(wall, [.28, .28, .035], [0, 0, .06], '#bbc9c5');
      for (const horizontal of [-.105, .105]) for (const vertical of [-.105, .105]) fastener(wall, [horizontal, vertical, .081], 'z', .009);
      const sensor = product(wall, '4G温湿度', [0, 0, .16], .4);
      register(scene, 'roomSensor', sensor, { offset: [0, .04, .5], gesture: 'grasp' });
      scene.temperatureSensor = sensor;
      sensor.children.filter(object => object.isSprite).forEach(object => { object.userData.suppressLabel = true; });
      const supply = group(wall, [0, 0, 0], 'room-sensor-socket-power');
      box(supply, [.19, .19, .035], [0, -.56, .069], '#f0efe6', .014);
      box(supply, [.095, .13, .09], [0, -.56, .13], '#e4e6df', .012);
      path(supply, [[0, -.63, .14], [.12, -.63, .14], [.12, -.26, .14], [0, -.26, .14], [0, -.2, .16]], .004, '#73847e');
      register(scene, 'roomSensor', supply, { noHand: true, offset: [0, 0, .18] });
      const zone = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.7), new THREE.MeshBasicMaterial({ color: '#cf985f', transparent: true, opacity: .075, depthWrite: false }));
      zone.name = 'temperature-served-area'; zone.rotation.x = -Math.PI / 2; zone.position.set(3.2, .018, .1); scene.root.add(zone); scene.temperatureZone = zone;
      const radio = group(wall, [.31, .5, .18]);
      for (const radius of [.055, .1, .145]) {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, .008, 6, 24, Math.PI * .65), new THREE.MeshBasicMaterial({ color: COLOR.blue })); arc.rotation.z = Math.PI * .18; radio.add(arc);
      }
      register(scene, 'wireless', radio, { noHand: true });
      scene.roomSensorSurface = wall;
    }
    if (plan.seq === 6) {
      const oldFan = group(unit.group, [.62, .91, 0], 'original-belt-fan'); scene.oldFan = oldFan;
      const removalReady = unit.ready.then(() => {
        unit.group.updateMatrixWorld(true);
        extractOriginalFan(unit, oldFan);
        for (const part of unit.parts.filter(part => part.userData.role === 'rotor')) oldFan.attach(part);
        remove(scene, 'oldFanRemoved', oldFan, [0, .1, 1.35]);
      }); ready.push(removalReady);
      const ec = group(unit.group, [.62, .91, 0], 'EC-fan-array');
      scene.fanBase = group(unit.group, [.62, .22, 0], 'EC-mounting-base');
      box(scene.fanBase, [1.25, .09, .85], [0, 0, -.06], '#6c848d');
      for (const horizontal of [-.47, .47]) {
        box(scene.fanBase, [.13, .13, .57], [horizontal, .09, -.06], '#495f6b');
        cylinder(scene.fanBase, [horizontal, .14, -.06], [horizontal, .23, -.06], .025, '#a9b8bd');
      }
      fanFrameDetails(ec, 1.12, 1.18);
      for (const horizontal of [-.28, .28]) for (const vertical of [-.29, .29]) {
        const assembly = ecFan(ec, [horizontal, vertical, .02]); scene.rotors.push(assembly.rotor);
        for (const side of [-1, 1]) for (const level of [-1, 1]) {
          cylinder(ec, [horizontal + side * .218, vertical + level * .218, -.1], [horizontal + side * .218, vertical + level * .218, .04], .011, surface('#9dabb0', 1, .38), 12);
          fastener(ec, [horizontal + side * .218, vertical + level * .218, .04], 'z', .009);
        }
      }
      register(scene, 'ec', ec, { offset: [0, .55, 1.2], gesture: 'point', hoist: true, replacement: 'oldFanRemoved' });
      scene.ec = ec;
    }
    addControls(scene);
    scene.readout = label(scene.root, '', [-1.4, 2.2, .2], 2.05, COLOR.blue);
    scene.prototypes = [plan.seq === 3 ? scene.roomSensorSurface : unit.group];
    if (plan.seq === 3) { scene.prototypeScale = .9; scene.prototypeLift = .85; }
    return scene;
  }
  function buildRoomScene(plan) {
    const scene = { plan, root: group(root, [0, 0, 0], 'terminal-plan-' + plan.seq), mounts: [], removals: [], air: [], rotors: [], status: [], roomDevices: [] };
    scene.background = group(scene.root, [0, 0, 0], 'context-envelope'); roomEnvelope(scene.background, 12.8, 7);
    if (plan.seq !== 9) makeCabinets(scene);
    box(scene.root, [.1, .75, 5.5], [-2.8, .375, -.6], '#cbd8d2'); box(scene.root, [.1, .75, 5.5], [1.6, .375, -.6], '#cbd8d2');
    if (plan.seq === 9) {
      scene.baRooms = [];
      scene.upperFloor = group(scene.background, [0, 3.45, 0], 'BA-upper-floor-slab');
      const slab = box(scene.upperFloor, [8.8, .14, 6.25], [1.55, -.08, -.2], '#cbd6d1');
      slab.userData.cutawayOpacity = .18;
      slab.castShadow = false;
      for (const depth of [-3.25, 2.9]) box(scene.upperFloor, [8.8, .08, .04], [1.55, -.08, depth], '#c2cec8');
      box(scene.upperFloor, [8.8, 3.3, .1], [1.55, 1.65, -3.35], '#e1e7e2');
      for (const horizontal of [-2.75, 5.85]) box(scene.background, [.12, 3.4, .15], [horizontal, 1.7, -3.25], '#b7c8c4');
      scene.groupSummary = label(scene.root, '4 房 · 2 组', [-4.1, 2.7, .5], 2.4, COLOR.blue);
    }
    for (let index = 0; index < (plan.seq === 9 ? 4 : 2); index++) {
      const horizontal = -.7 + index % 2 * 4.4;
      const roomRoot = group(scene.root, [0, plan.seq === 9 ? Math.floor(index / 2) * 3.45 : 0, 0], 'room-' + index);
      const room = { root: roomRoot, name: `${3 + Math.floor(index / 2)}0${index % 2 + 1}` };
      box(roomRoot, [2.15, .3, 2.8], [horizontal, .2, .6], '#b8a48a'); box(roomRoot, [2.08, .25, 2.7], [horizontal, .47, .6], '#eeeee4');
      box(roomRoot, [2.05, .08, 1.2], [horizontal, .61, 1.25], index % 2 ? '#a7bcae' : '#b1c4d5'); box(roomRoot, [2.3, 1.15, .12], [horizontal, .64, -.86], '#cab698');
      for (const side of [-1, 1]) box(roomRoot, [.76, .16, .42], [horizontal + side * .52, .66, -.25], '#f6f4eb', .08);
      const fcu = equipmentAsset(roomRoot, 'fcu', [horizontal, 2.72, -2.1]); ready.push(fcu.ready); fcu.xray(true); scene.roomDevices.push(fcu); room.fcu = fcu;
      refineEquipment(fcu, 'fcu');
      const wall = group(roomRoot, [horizontal - 1.48, 1.4, -1.8], 'thermostat-wall'); room.wall = wall;
      box(wall, [.13, 2.8, 1.25], [0, 0, 0], '#e2e9e2');
      const mount = group(wall, [.08, -.02, .18], 'original-86-wall-box'); mount.rotation.y = Math.PI / 2;
      box(mount, [.19, .19, .02], [0, 0, 0], '#788d96');
      wallMountDetails(mount);
      for (const side of [-1, 1]) { box(mount, [.018, .2, .035], [side * .1, 0, .02], '#c4cecc'); cylinder(mount, [side * .074, 0, .01], [side * .074, 0, .035], .012, '#9caeb2'); }
      const old = group(mount, [0, 0, .05], 'original-room-thermostat'); box(old, [.22, .25, .055], [0, 0, 0], '#d8cfb9'); cylinder(old, [0, -.025, .02], [0, -.025, .065], .052, '#7b8c8a');
      box(old, [.17, .026, .006], [0, .077, .03], '#818d83', .003);
      for (let mark = 0; mark < 9; mark++) {
        const angle = -.78 + mark * .39;
        const tick = box(old, [.003, .012, .003], [Math.sin(angle) * .069, -.025 + Math.cos(angle) * .069, .03], '#5e706c', .001);
        tick.rotation.z = -angle;
      }
      box(old, [.004, .026, .005], [0, -.002, .068], '#e2e3ce', .001);
      label(old, plan.seq === 9 ? '原 BA 温控器' : '原温控器', [0, .22, .03], .85);
      if ([8, 9].includes(plan.seq)) {
        remove(scene, 'oldThermostatRemoved', old, [0, 0, .6]); scene.removals.at(-1).index = index;
        const base = group(mount, [0, 0, .055]); box(base, [.24, .24, .025], [0, 0, 0], '#e3e8e5');
        register(scene, 'thermostatBase', base, { offset: [0, 0, .45], gesture: 'tool', index });
        const replacement = product(mount, plan.seq === 9 ? 'F16G' : 'F18G', [0, 0, .11], .27);
        if (plan.seq === 9) replacement.userData.equipmentName = room.name + ' F16G';
        register(scene, 'thermostat', replacement, { offset: [0, 0, .48], gesture: 'grasp', replacement: 'oldThermostatRemoved', index });
        room.thermostat = replacement;
        room.display = replacement.children[0]?.userData.updateDisplay;
        const wiring = group(mount, [0, 0, .03]);
        for (const side of [-1, 1]) path(wiring, [[side * .04, -.07, .005], [side * .04, -.025, .04], [side * .065, .03, .06]], .006, side < 0 ? '#5881a6' : '#b58d5f');
        register(scene, plan.seq === 9 ? 'roomWires' : 'wires', wiring, { offset: [0, 0, .05], gesture: 'pinch', index });
      }
      const air = flow(roomRoot, [[horizontal, 2.62, -1.75], [horizontal, 1.6, .2], [horizontal, 1.1, 1.7]], COLOR.air, 10); scene.air.push(air);
      const status = label(roomRoot, '', [horizontal, 1.25, 2.1], plan.seq === 9 ? 2.7 : 2.05, COLOR.blue); scene.status.push(status); room.status = status;
      if (plan.seq === 9) {
        room.thermostat.children.filter(object => object.isSprite).forEach(object => { object.userData.suppressLabel = true; });
        const groupMaterial = new THREE.MeshBasicMaterial({ color: index < 2 ? '#5e91b2' : '#78a89b', transparent: true, opacity: .11, depthWrite: false });
        room.groupMarker = box(roomRoot, [4.05, .012, 5.6], [horizontal, .014, -.15], groupMaterial, 0);
        if (index % 2 === 0) room.groupLabel = label(roomRoot, `${3 + Math.floor(index / 2)}F 客房组`, [horizontal + 1.8, .3, 2.6], 2.1, index < 2 ? '#477b9e' : '#4e8276');
        const valveModel = valve(roomRoot, [horizontal + 1.5, 3.0, -2.1]); valveModel.root.scale.setScalar(.5);
        valveModel.root.userData.equipmentName = room.name + ' 风盘水阀'; room.valve = valveModel;
        for (const [height, color] of [[2.76, COLOR.supply], [3.0, COLOR.return]]) {
          if (index % 2 === 0) path(roomRoot, [[-2.6, height, -2.65], [5.6, height, -2.65]], .035, color);
          path(roomRoot, [[horizontal + 1.9, height, -2.65], [horizontal + 1.9, height, -2.1], [horizontal + 1.62, height, -2.1]], .035, color);
          path(roomRoot, [[horizontal + (height === 3 ? 1.38 : 1.62), height, -2.1], [horizontal + 1.1, height, -2.1]], .035, color);
        }
        room.water = flow(roomRoot, [[horizontal + 1.12, 3.07, -2.07], [horizontal + 1.85, 3.07, -2.07]], COLOR.return, 4);
        scene.baRooms.push(room);
      } else for (const [height, color] of [[2.95, COLOR.supply], [3.15, COLOR.return]]) path(roomRoot, [[-2.6, height, -2.65], [horizontal + .55, height, -2.65], [horizontal + .55, 2.86, -2.2]], .04, color);
      scene.thermostatMount ??= mount;
    }
    if (plan.seq === 9) {
      for (const [horizontal, height, color] of [[-3.05, 2.76, COLOR.supply], [-3.35, 3, COLOR.return]]) {
        path(scene.root, [[horizontal, .1, -2.65], [horizontal, height + 3.45, -2.65], [-2.6, height + 3.45, -2.65]], .045, color);
        path(scene.root, [[horizontal, height, -2.65], [-2.6, height, -2.65]], .045, color);
      }
    }
    addControls(scene);
    scene.prototypes = scene.roomDevices.map(device => device.group);
    return scene;
  }
  function waterCabinet(parent, position, modern) {
    const unit = group(parent, position, modern ? 'new-inverter-water-cooled-cabinet' : 'old-fixed-speed-water-cooled-cabinet');
    box(unit, [2.25, .13, 1.45], [0, .08, 0], '#7d939c');
    const casing = surface(modern ? '#c4d2cc' : '#bab7a5', 0, modern ? .46 : .64);
    for (const side of [-1, 1]) box(unit, [.025, 2.3, 1.35], [side * 1.063, 1.3, 0], casing, .004);
    box(unit, [2.15, .025, 1.35], [0, .163, 0], casing, .004);
    for (const side of [-1, 1]) {
      box(unit, [.72, .025, 1.35], [side * .715, 2.437, 0], casing, .004);
      box(unit, [.71, .025, .42], [0, 2.437, side * .465], casing, .004);
    }
    box(unit, [2.15, 2.3, .025], [0, 1.3, -.663], casing, .004);
    box(unit, [2.03, 2.17, .025], [0, 1.3, .39], '#3d4c51', .004);
    const front = new THREE.Shape();
    front.moveTo(-1.075, .15); front.lineTo(1.075, .15); front.lineTo(1.075, 2.45); front.lineTo(-1.075, 2.45); front.closePath();
    const fanOpening = new THREE.Path(); fanOpening.absarc(0, 1.94, .37, 0, Math.PI * 2, true); front.holes.push(fanOpening);
    const returnOpening = new THREE.Path();
    returnOpening.moveTo(-.95, .32); returnOpening.lineTo(-.95, 1.54); returnOpening.lineTo(.95, 1.54); returnOpening.lineTo(.95, .32); returnOpening.closePath(); front.holes.push(returnOpening);
    const frontPanel = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: .025, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 32 }), casing);
    frontPanel.position.z = .672; frontPanel.castShadow = frontPanel.receiveShadow = true; frontPanel.name = 'vented-sheet-metal-front'; unit.add(frontPanel);
    for (const side of [-1, 1]) box(unit, [.035, 1.29, .075], [side * .978, .93, .715], surface('#8da5aa', 1, .52), .004);
    for (const height of [.3, 1.56]) box(unit, [1.99, .035, .075], [0, height, .715], surface('#8da5aa', 1, .52), .004);
    for (let index = 0; index < 13; index++) {
      const louver = box(unit, [1.9, .036, .065], [0, .37 + index * .095, .731], surface('#8c9e9f', 1, .56), .003);
      louver.rotation.x = -.3;
    }
    duct(unit, [[0, 2.43, 0], [0, 3.1, 0], [0, 3.1, -1.05]], .7, .5);
    const rotor = fan(unit, [0, 1.94, .72], .36);
    waterCabinetDetails(unit, modern);
    label(unit, modern ? '新变频水冷柜机 · 选型示意' : '原定频水冷柜机', [0, 2.62, .85], 2.25, COLOR.blue);
    return { unit, rotor: rotor.rotor };
  }
  function buildReplacementScene(plan) {
    const scene = { plan, root: group(root, [0, 0, 0], 'terminal-plan-10'), mounts: [], removals: [], air: [], rotors: [], status: [] };
    scene.background = group(scene.root, [0, 0, 0], 'context-envelope'); roomEnvelope(scene.background, 9.2, 7);
    makeCabinets(scene); addControls(scene);
    box(scene.root, [3, .14, 2.2], [.3, .08, -.2], '#aebfba');
    const original = waterCabinet(scene.root, [.3, .14, -.2], false), replacement = waterCabinet(scene.root, [.3, .14, -.2], true);
    scene.rotors.push(original.rotor, replacement.rotor); remove(scene, 'oldUnitRemoved', original.unit, [-2.8, .4, .85]);
    register(scene, 'newUnit', replacement.unit, { offset: [0, 1.3, 1.35], gesture: 'point', hoist: true, replacement: 'oldUnitRemoved' });
    scene.newUnit = replacement.unit;
    const driveBay = exhibit.cabinet({ parent: replacement.unit, at: [1.15, .65, -.05], w: .65, h: 1.12, d: .32, name: '新机原厂变频电气舱', plate: ['原厂驱动', '型号按选型'], logo: false });
    driveBay.g.rotation.y = Math.PI / 2; scene.driveBay = driveBay;
    const drive = product(driveBay.inside, '变频器', [0, .55, .08], .45);
    drive.userData.equipmentName = '原厂变频驱动';
    register(scene, 'vfd', drive, { noHand: true, offset: [0, 0, 0] }); scene.drive = drive;
    const driveWiring = group(driveBay.inside);
    for (const [index, color] of ['#7c6055', '#697b92', '#778968'].entries()) {
      const horizontal = -.1 + index * .1;
      path(driveWiring, [[horizontal, .31, .12], [horizontal, .18, .12], [.22, .18, .12], [.22, .08, .12]], .004, color);
    }
    register(scene, 'vfd', driveWiring, { noHand: true, offset: [0, 0, 0] });
    const connections = group(scene.root);
    for (const [height, color] of [[.6, COLOR.supply], [1.02, COLOR.return]]) {
      path(connections, [[-3.3, height, -1], [-.92, height, -1], [-.92, height, -.45]], .075, color);
      pipeFlange(connections, [-1.18, height, -1], .125);
      pipeSupport(connections, [-2.55, .07, -1], height - .07, .075, height > .8);
    }
    path(connections, [[1.42, .32, -.5], [2.1, .32, -.5], [2.1, .08, 1.8]], .035, '#b0bab8');
    register(scene, 'connections', connections, { offset: [0, 0, .08], gesture: 'tool' });
    const communications = group(scene.root, [0, 0, 0], 'water-cabinet-communication-conduit');
    path(communications, [[-3.4, .22, -2.3], [-3.4, .1, -2.3], [2.3, .1, -2.3], [2.3, .1, -.3], [2.3, .9, -.3], [1.76, .9, -.3]], .015, '#8a9996');
    register(scene, 'wires', communications, { noHand: true, offset: [0, 0, 0] });
    const originalConnections = connections.clone(true); scene.root.add(originalConnections); remove(scene, 'oldUnitRemoved', originalConnections, [0, 0, .12]);
    const air = flow(scene.root, [[.3, 2.87, .08], [.3, 3.34, .08], [.3, 3.34, -1.25]], COLOR.air, 9); scene.air.push(air);
    scene.readout = label(scene.root, '同负荷、同舒适条件对比', [.4, 3.7, -.3], 2.8, COLOR.blue);
    scene.connectionLabel = label(scene.root, '供回水及冷凝水先核定', [-2.35, 1.5, .6], 2.2);
    scene.prototypes = [replacement.unit]; return scene;
  }
  for (const plan of TERMINAL_PLANS) {
    const scene = plan.kind === 'ahu' ? buildAhuScene(plan) : plan.kind === 'room' ? buildRoomScene(plan) : buildReplacementScene(plan);
    scene.root.visible = false;
    const signalRoot = group(scene.root, [0, 0, 0], 'causal-signal-chain');
    scene.signalLabels = plan.signal.map((value, index) => label(signalRoot, value, [-3.6 + index * 2.4, 3.9, .7], 2.1, COLOR.blue));
    scene.signal = [0, 1, 2].map(index => flow(signalRoot, [[-3.6 + index * 2.4, 3.63, .7], [-1.2 + index * 2.4, 3.63, .7]], '#d99a54', 3));
    scene.signalRoot = signalRoot;
    const support = group(scene.root, [0, 0, 0], 'installation-lifting-support');
    box(support, [1.8, .09, .7], [0, -.35, 0], '#638293');
    for (const side of [-1, 1]) path(support, [[side * .55, -.31, 0], [side * .55, 1.25, 0], [0, 1.6, 0]], .018, '#b6a582');
    scene.hoist = support;
    scene.backgroundMaterials = [];
    scene.background.traverse(child => {
      if (!child.material) return;
      child.material = child.material.clone();
      child.material.userData.cutawayOpacity = child.userData.cutawayOpacity ?? 1;
      scene.backgroundMaterials.push(child.material);
    });
    scenes.set(plan.seq, scene);
  }
  root.traverse(object => { if (object.userData.ready) ready.push(object.userData.ready); });
  await Promise.all(ready.filter(Boolean));
  root.traverse(object => { if (object.isCSS2DObject) { object.userData.hidden = true; object.element.style.display = 'none'; } });
  const contextMaterial = new THREE.MeshBasicMaterial({ color: '#d7e0e5', transparent: true, opacity: .055, depthWrite: false });
  for (const scene of scenes.values()) {
    scene.presentation = [];
    scene.root.traverse(object => { if (object.isMesh || object.isSprite) scene.presentation.push({ object, material: object.material, castShadow: object.castShadow }); });
  }
  const focusSignature = state => [state.seq, state.stage, state.step, state.way, library.tourI ?? 0].join(':');
  function focusScene(scene, state) {
    const stage = state.plan.stages[state.stage];
    const camera = productFocus?.signature === focusSignature(state) ? productFocus.camera : state.stage === 4 ? state.plan.steps[state.step]?.cam : stage?.tour?.[library.tourI ?? 0]?.cam ?? stage?.cam;
    const focusKey = [state.stage, camera, state.way].join(':');
    if (scene.focusKey === focusKey) return;
    scene.focusKey = focusKey;
    const subjects = [];
    if (['cabinet', 'cabinetPair', 'ba'].includes(camera) || camera === 'recommend' && [1, 7].includes(scene.plan.seq)) {
      if (scene.cabinets) subjects.push(scene.cabinets.original.g, scene.cabinets.adjacent.g);
    } else if (camera === 'thermostat') subjects.push(scene.thermostatMount?.parent);
    else if (camera === 'roomSensor') subjects.push(scene.roomSensorSurface);
    else if (camera === 'sensor') subjects.push(scene.sensorSurface, ...scene.mounts.filter(record => record.key === 'sensor').map(record => record.object));
    else if (camera === 'valve') subjects.push(scene.waterConnections, ...scene.mounts.filter(record => record.key === 'valve').map(record => record.object), ...scene.removals.filter(record => record.key === 'oldValveRemoved').map(record => record.object));
    else if (camera === 'fan') subjects.push(scene.oldFan, scene.ec, scene.fanBase);
    else if (camera === 'drive') subjects.push(scene.driveBay?.g);
    else if (camera === 'recommend') subjects.push(...scene.mounts.map(record => record.object), scene.ahu?.group, scene.returnDuct, scene.waterConnections, scene.sensorSurface, scene.cabinets?.original.g, scene.cabinets?.adjacent.g);
    if (subjects.length) subjects.push(scene.hoist);
    const kept = new Set(subjects.filter(Boolean)), focused = kept.size > 0;
    for (const entry of scene.presentation) {
      let inside = false;
      for (let ancestor = entry.object; ancestor && ancestor !== scene.root; ancestor = ancestor.parent) if (kept.has(ancestor)) { inside = true; break; }
      if (entry.object.isSprite) entry.object.visible = !entry.object.userData.suppressLabel && (!focused || inside);
      else {
        entry.object.material = focused && !inside ? contextMaterial : entry.material;
        entry.object.castShadow = (!focused || inside) && entry.castShadow;
      }
    }
  }
  function installedClone(prototype) {
    const mounts = new Map(active.mounts.map(record => [record.object, record]));
    const materials = new Map(active.presentation.map(entry => [entry.object, entry.material]));
    const cloneTree = object => {
      const data = object.userData;
      let copy;
      try {
        object.userData = { libraryMount: data.libraryMount, libraryRemoval: data.libraryRemoval };
        copy = object.clone(false);
      } finally { object.userData = data; }
      const mount = mounts.get(object);
      if (mount) { copy.position.copy(mount.home); copy.rotation.copy(mount.rotation); }
      if (materials.has(object)) copy.material = materials.get(object);
      for (const child of object.children) if (!child.isCSS2DObject && !child.isSprite) copy.add(cloneTree(child));
      return copy;
    };
    const model = cloneTree(prototype); model.visible = true;
    model.traverse(object => {
      if (object.userData.libraryRemoval) object.visible = false;
      else if (object.userData.libraryMount) object.visible = true;
    });
    return model;
  }
  function updateQuantity(scene, state) {
    const signature = JSON.stringify([state.seq, state.way, state.qty]);
    if (signature === quantitySignature) return;
    quantitySignature = signature;
    quantityRoot.clear(); quantityParts.length = 0;
    const sources = {
      FQ23S: 'control', FQ23: 'io', FQ24: 'control', FQ71: 'control', FQ71A: 'valveControl', FQ11: 'control', FQ12: 'edge', FQ31: 'communication',
      'FQ31-TX': 'uplink',
      F18G: 'thermostat', F16G: 'thermostat', '回风温度+变送器': 'sensor', '4G温湿度': 'roomSensor',
      '人体存在传感器': 'presence',
      '比例调节阀': 'valve', '冷热水电动开关阀': 'valve', '变频器': 'vfd', 'EC风机': 'ec', '新变频水冷柜机': 'newUnit',
    };
    const listing = scene.plan.bom(state.qty);
    listing.forEach(([name, amount], index) => {
      const electrical = { '电表': scene.services?.parts.meter, '空开与回路保护': scene.services?.parts.protection, '继电器与接线端子': scene.services, '24V 控制电源': scene.cabinets?.original.inside.getObjectByName('detail-DINPowerSupply') };
      const prototype = name === 'FQ23' ? scene.io : scene.mounts.find(record => record.key === sources[name])?.object ?? electrical[name];
      if (!prototype) return;
      const count = Math.max(0, Math.round(amount)), shown = Math.min(count, 6);
      const columns = Math.min(listing.length, 3), row = Math.floor(index / 3);
      const item = group(quantityRoot, [(index % 3 - (columns - 1) / 2) * 3.4, 0, row * 3.1], 'quantity-product-' + name);
      item.userData.quantity = count;
      item.userData.shown = shown;
      box(item, [3.12, .1, 2.64], [0, -.06, 0], '#d7e0dd');
      for (let copyIndex = 0; copyIndex < shown; copyIndex++) {
        const model = installedClone(prototype);
        model.position.set(0, 0, 0);
        model.rotation.set(0, 0, 0);
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3());
        const scale = Math.min((shown > 1 ? .82 : 1.7) / Math.max(size.x, size.z), 1.45 / size.y);
        const center = bounds.getCenter(new THREE.Vector3());
        model.scale.multiplyScalar(scale);
        model.position.set((shown > 1 ? copyIndex % 3 - (Math.min(shown, 3) - 1) / 2 : 0) * .97 - center.x * scale, .04 - bounds.min.y * scale, (Math.floor(copyIndex / 3) - (shown > 3 ? .5 : 0)) * 1.12 - center.z * scale);
        item.add(model);
      }
      label(item, name + ' × ' + count, [0, 1.82, -.35], 2.75, COLOR.blue);
      if (['FQ23S', 'FQ71', 'FQ31-TX'].includes(name)) label(item, '系列外形参考 · 子型号及接口待核', [0, .17, .98], 2.65);
      if (count > shown) label(item, '示意 ' + shown + ' 件 · 清单共 ' + count + ' 件', [0, .17, 1.28], 2.65);
      quantityParts.push(item);
    });
    label(quantityRoot, scene.plan.seq === 7 ? 'FQ12 按每 200 点一台；风机与组空分别计数' : '按产品分别计数 · 各类模型独立等比展示', [0, .12, Math.ceil(listing.length / 3) * 3.1 - 1.25], 5.4);
  }
  function stateProgress(state, key) {
    if (!state.installed.has(key)) return 0;
    return state.stage === 4 && state.anim.has(key) ? smooth((state.progress - .08) / .78) : 1;
  }
  function updateRepeatedDevices(scene, state, amount) {
    if (scene.plan.kind !== 'ahu') return;
    const primary = scene.plan.calc[0], count = Math.max(0, Math.min(3, (state.qty[primary.key] ?? primary.def) - 1));
    const visible = state.stage === 4 && state.anim.has('repeat') && amount > 0 && count > 0;
    if (!visible) { if (scene.repeated) scene.repeated.visible = false; return; }
    const signature = [state.seq, state.way, count].join(':');
    if (!scene.repeated || scene.repeatSignature !== signature) {
      scene.repeated?.removeFromParent(); scene.repeated = group(scene.root, [0, 0, 0], 'synchronized-secondary-devices'); scene.repeatSignature = signature;
      for (let index = 0; index < count; index++) {
        const item = group(scene.repeated, [1.8 + index * 1.5, .04, 2.15]);
        const model = installedClone(scene.prototypes[0]); model.position.set(0, scene.plan.seq === 3 ? .7 : 0, 0); model.scale.multiplyScalar(scene.plan.seq === 3 ? .6 : .3); item.add(model);
        if (scene.plan.kind === 'ahu' && scene.plan.seq !== 3) {
          const cabinet = installedClone(state.way === 'adjacent' ? scene.cabinets.adjacent.g : scene.cabinets.original.g); cabinet.position.set(-.85, 0, .1); cabinet.scale.setScalar(.3); item.add(cabinet);
        }
        label(item, scene.plan.item + ' ' + (index + 2) + ' · 同步', [0, 1.4, .25], 1.25, COLOR.blue);
      }
    }
    scene.repeated.visible = true; scene.repeated.scale.setScalar(.72 + amount * .28);
  }
  function apply(state) {
    active = scenes.get(Number(state.seq)); if (!active) return;
    for (const scene of scenes.values()) scene.root.visible = scene === active && state.stage !== 6;
    quantityRoot.visible = state.stage === 6; hand.group.visible = false;
    focusScene(active, state);
    if (state.stage === 6) { updateQuantity(active, state); return; }
    const now = performance.now(), delta = Math.min(.1, Math.max(0, (now - previousTime) / 1000)); previousTime = now;
    const effect = state.stage === 5 ? state.cloud?.action ?? smooth((state.fxTime - 2.1) / 2.2) : 0;
    const installed = state.stage === 3 || state.stage === 5;
    const operating = state.stage !== 4 && state.stage !== 2;
    if (operating && !state.reducedMotion) operatingTime += delta;
    const adjacent = state.way === 'adjacent';
    const dimBackground = [2, 3, 4].includes(state.stage);
    active.backgroundMaterials.forEach(material => {
      const opacity = Math.min(dimBackground ? .17 : 1, material.userData.cutawayOpacity);
      if (material.transparent !== (opacity < 1)) { material.transparent = opacity < 1; material.needsUpdate = true; }
      material.opacity = opacity; material.depthWrite = opacity === 1;
    });
    if (active.cabinets) {
      const { original, adjacent: next } = active.cabinets;
      original.g.visible = true; next.g.visible = adjacent && state.stage !== 1;
      original.open = [2, 3, 4, 6].includes(state.stage) || [3, 10].includes(active.plan.seq) && state.stage === 5; next.open = original.open;
      original.tag.userData.hidden = true; next.tag.userData.hidden = true;
    }
    if (active.driveBay) {
      active.driveBay.open = [3, 4, 5].includes(state.stage);
      active.driveBay.tag.userData.hidden = true;
    }
    const repeat = stateProgress(state, 'repeat');
    let handTarget = null;
    for (const record of active.mounts) {
      const { object, key } = record;
      if (record.cabinet) {
        const destination = adjacent ? active.cabinets.adjacent.inside : active.cabinets.original.inside;
        if (object.parent !== destination) destination.add(object);
      }
      const progress = stateProgress(state, key);
      const current = state.stage === 4 && state.anim.has(key);
      const secondary = (record.index ?? 0) > 0;
      const secondaryProgress = installed ? 1 : repeat;
      const amount = secondary ? secondaryProgress : progress;
      object.visible = amount > 0 || state.installed.has(key) && !secondary;
      object.position.copy(record.home).addScaledVector(vector(record.offset), 1 - amount);
      object.rotation.copy(record.rotation);
      if (record.din) object.rotation.x += .28 * (1 - amount);
      if (record.replacement && object.visible && state.stage !== 4) active.removals.filter(removal => removal.key === record.replacement).forEach(removal => { removal.object.visible = false; });
      if (current && !secondary && !record.noHand && !handTarget && state.progress < .98) handTarget = record;
    }
    for (const removal of active.removals) {
      const secondary = (removal.index ?? 0) > 0;
      let progress = stateProgress(state, removal.key);
      if (secondary) progress = installed ? 1 : repeat;
      if (installed) progress = 1;
      removal.object.visible = progress < 1;
      removal.object.position.copy(removal.home).addScaledVector(vector(removal.offset), smooth(progress));
      for (const entry of removal.materials) {
        const transparent = progress > .62 || entry.transparent;
        if (entry.material.transparent !== transparent) { entry.material.transparent = transparent; entry.material.needsUpdate = true; }
        entry.material.opacity = entry.opacity * (1 - smooth((progress - .62) / .38)); entry.material.depthWrite = progress < .72;
      }
      if (state.stage === 4 && state.anim.has(removal.key) && !secondary && state.progress < .98) handTarget = { key: removal.key, object: removal.object, gesture: active.plan.seq === 10 || active.plan.seq === 6 ? 'point' : 'grasp', hoist: active.plan.seq === 10 || active.plan.seq === 6, removing: true };
    }
    updateRepeatedDevices(active, state, repeat);
    const temperature = active.plan.seq === 3 && state.stage === 5 ? state.cloud?.temperature : null;
    const building = active.plan.seq === 9 && state.stage === 5 ? state.cloud?.building : null;
    active.baState = building;
    const speed = !operating ? 0 : temperature ? temperature.fanSpeed : [1, 2].includes(active.plan.seq) ? 1 - effect : [5, 6, 7, 10].includes(active.plan.seq) ? 1 - effect * .24 : 1;
    if (active.ahu) active.ahu.spin(state.reducedMotion ? 0 : delta * speed);
    active.rotors.forEach(rotor => { if (!state.reducedMotion && operating) rotor.rotation.z += delta * speed * 9; });
    active.air.forEach((air, index) => air.update(operatingTime, active.baRooms ? operating ? building?.rooms[index]?.output ?? 1 : 0 : active.plan.kind === 'room' ? operating ? index === 0 ? 1 - effect : 1 : 0 : speed));
    const waterFlow = !operating ? 0 : temperature ? temperature.valveOpening : active.plan.seq === 4 ? 1 - effect * .65 : speed > .02 ? 1 : 0;
    active.water?.update(operatingTime, waterFlow);
    active.supplyWater?.update(operatingTime, waterFlow);
    if (active.valve) active.valve.pointer.rotation.y = (temperature ? 1 - temperature.valveOpening : effect) * Math.PI * .5;
    if (active.temperatureSensor) {
      active.temperatureSensor.userData.equipmentStatus = temperature ? `${temperature.temperature.toFixed(1)} ℃ / ${temperature.humidity}% RH` : '';
      active.valve.root.userData.equipmentStatus = !operating ? '安装校验' : waterFlow <= .01 ? '关到位' : waterFlow >= .99 ? '开到位' : temperature?.cycle ? '关闭中' : '开启中';
      active.equipmentTitle.visible = state.stage === 5 ? false : active.readout.visible;
      active.temperatureZone.visible = state.stage === 5;
      active.temperatureZone.material.color.set(temperature && temperature.temperature <= 26 ? '#63aa9a' : '#cf985f');
      root.userData.temperatureLinkage = temperature ? { ...temperature, fanRunning: speed > .02, waterFlow, target: 'AHU-01', gateway: 'FQ31-TX', fanController: 'FQ23S', valveController: 'FQ71A' } : null;
    } else root.userData.temperatureLinkage = null;
    active.roomDevices?.forEach((device, index) => { if (!state.reducedMotion) device.spin(delta * (active.baRooms ? building?.rooms[index]?.output ?? 1 : 1), operating && (active.baRooms || index === 1 || effect < .98)); });
    if (active.baRooms) {
      const count = state.qty.rooms ?? 4;
      active.upperFloor.visible = count > 2;
      active.groupSummary.userData.update(`${count} 房 · ${state.stage === 1 ? '逐房操作' : Math.ceil(count / 2) + ' 个群组'}${count > 4 ? ' · 展示首四房' : ''}`);
      active.baRooms.forEach((room, index) => {
        const data = building?.rooms[index];
        for (const device of [room.thermostat, room.valve.root]) device.userData.nameplateHidden = state.stage === 1 || index > (building ? 1 : 0);
        room.root.visible = index < count;
        room.status.userData.update(`${room.name} · ${!operating ? '安装调试' : data?.status ?? (state.stage === 1 ? '原风盘运行' : '配套已就位')}`);
        room.thermostat.userData.equipmentStatus = data ? `${data.output > .02 ? '开' : '关'} / ${data.setpoint}℃` : '';
        const output = !operating ? 0 : data?.output ?? 1;
        room.display?.({ temperature: data?.temperature ?? 27, setpoint: data?.setpoint ?? 26, running: output > .02, powered: operating || state.installed.has('groupBinding') });
        room.groupMarker.visible = state.stage >= 3 || state.installed.has('groupBinding');
        if (room.groupMarker.material !== contextMaterial) room.groupMarker.material.opacity = data?.selected ? .16 : .08;
        if (room.groupLabel) room.groupLabel.visible = room.groupLabel.visible && room.groupMarker.visible;
        room.valve.pointer.rotation.y = (1 - output) * Math.PI / 2;
        room.valve.root.userData.equipmentStatus = !operating ? '校验' : output < .02 ? '关闭' : output > .98 ? '开启' : '动作中';
        room.water.update(operatingTime, output);
      });
      root.userData.baAutomation = { roomCount: count, visibleRooms: Math.min(4, count), pointCount: count * BA_ROOM_POINTS.length, pointTypes: BA_ROOM_POINTS, groupCount: Math.ceil(count / 2), gateway: null, thermostat: 'F16G', rooms: building?.rooms ?? [] };
    } else {
      root.userData.baAutomation = null;
      active.status.forEach((status, index) => status.userData.update((index ? '302 · 有人' : '301 · 空房') + (!operating ? ' / 断电安装' : index || effect < .98 ? ' / 正在供冷' : ' / 已停供')));
    }
    if (active.readout) {
      const text = !operating ? '停机隔离 · 现场安装' : active.plan.seq === 7 ? state.cloud?.offline ? '云端断开 · 本地仍运行' : state.cloud?.progress >= .82 ? '通信恢复 · 本地持续运行' : '本地逻辑 · 正常运行' : active.plan.seq === 4 ? `模拟水阀开度 ${Math.round(100 - effect * 65)}%` : active.plan.seq === 5 ? `模拟 ${Math.round(speed * 50)} Hz / ${(5.5 * speed ** 3).toFixed(1)} kW` : active.plan.seq === 6 ? `EC 转速 ${Math.round(speed * 100)}% · 内置驱动` : active.plan.seq === 10 ? effect > .4 ? '厂家变频控制 · 同工况比较' : '实际负荷与容量先核定' : speed < .02 ? '模拟：已停机 / 0.0 kW' : '模拟：送风运行 / 5.5 kW';
      active.readout.userData.update(text);
      if (temperature) active.readout.userData.update(speed <= .02 ? '风机已停 · 0.0 kW' : speed < .99 ? '风机启停过渡 · 示意' : '风机运行 · 5.5 kW（示意）');
    }
    active.signalRoot.visible = state.stage === 5 && !state.cloud;
    active.signal.forEach((signal, index) => signal.update(state.fxTime, active.plan.seq !== 10 && !state.fxDone && state.fxTime >= .35 + index * .7 && state.fxTime < 1.3 + index * .7 ? 1 : 0));
    active.signalLabels.forEach((signal, index) => {
      if (active.plan.seq === 10) { signal.position.set(.3, 3.85, .2); signal.visible = index === Math.min(3, Math.floor(state.fxTime / 1.2)); }
      else signal.visible = state.fxTime >= index * .65 || state.fxDone;
    });
    if (active.plan.seq === 10) {
      active.connectionLabel.visible = state.stage === 1;
      if (state.stage === 5) {
        active.readout.visible = true;
        active.readout.userData.update(`供风驱动 ${Math.round(speed * 50)} Hz · 原厂控制（示意）`);
      }
      root.userData.replacementControl = { line: 185, frequency: operating ? Math.round(speed * 50) : 0, uplink: 'FQ11', communication: 'FQ31', io: 'FQ23', factoryDrive: active.drive.visible && active.newUnit.visible, stage: state.stage };
    }
    active.hoist.visible = false;
    if (handTarget) {
      hand.group.visible = true; hand.pose(.9 * Math.sin(clamp(state.progress) * Math.PI), handTarget.gesture === 'tool', handTarget.gesture);
      hand.setOpacity(Math.min(1, state.progress * 8, (1 - state.progress) * 8));
      hand.group.rotation.set(-.1, -.18, -.15);
      handTarget.object.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(handTarget.object), point = bounds.getCenter(new THREE.Vector3()); point.z = bounds.max.z + .015;
      if (active.plan.seq === 8 || active.plan.seq === 9 && ['thermostat', 'thermostatBase', 'oldThermostatRemoved', 'roomWires'].includes(handTarget.key)) {
        hand.group.rotation.set(-.1, Math.PI / 2 - .18, -.15);
        point.copy(bounds.getCenter(new THREE.Vector3())); point.x = bounds.max.x + .015;
      }
      if (handTarget.hoist) {
        active.hoist.visible = true; active.hoist.position.copy(bounds.getCenter(new THREE.Vector3()));
        const size = bounds.getSize(new THREE.Vector3()); active.hoist.scale.set(Math.max(.7, size.x / 1.2), Math.max(.7, size.y / 1.3), Math.max(.6, size.z / .6));
        active.hoist.position.y = bounds.min.y + .35 * active.hoist.scale.y - .04;
        point.x = bounds.max.x + .06; point.y = bounds.min.y + size.y * .35;
      }
      hand.placeAt(point);
    }
  }
  const activeScene = () => scenes.get(Number(window.__lib?.S.seq ?? active?.plan.seq ?? 1));
  const cabinetBox = pair => { const scene = activeScene(); return new THREE.Box3().setFromObject(pair && library.way === 'adjacent' ? scene.cabinets.adjacent.g : scene.cabinets.original.g).expandByScalar(.22); };
  const views = {
    overview: () => ({ box: activeScene().plan.kind === 'replacement' ? extent([-4.2, 0, -3.1], [3.1, 4, 2.6]) : extent([-6.1, 0, -3.3], [5.9, activeScene().baRooms ? 7.25 : 3.6, 2.8]), dir: activeScene().baRooms ? [.4, .24, 1] : [.65, .48, 1], pad: 1.03 }),
    effect: () => ({ box: extent([-6.1, 0, -3.3], [5.9, activeScene().baRooms ? 7.25 : 4.15, 2.8]), dir: activeScene().baRooms ? [.4, .24, 1] : [.65, .44, 1], pad: 1.03 }),
    cabinet: () => ({ box: cabinetBox(true), dir: [.28, .10, 1], pad: 1.02 }),
    cabinetPair: () => ({ box: cabinetBox(false).union(cabinetBox(true)), dir: [.35, .14, 1], pad: 1.05 }),
    recommend: () => ({ box: [1, 7].includes(activeScene().plan.seq) ? cabinetBox(true) : extent([-4.5, .15, -.5], [.65, 2.8, 1.65]), dir: [.35, .32, 1], pad: 1.02 }),
    sensor: () => ({ box: extent([-3.0, 2.06, -1.65], [-1.8, 2.92, -.65]), dir: [.2, .12, 1], pad: 1.02 }),
    roomSensor: () => ({ box: extent([4.65, .98, -3.5], [5.55, 1.98, -2.75]), dir: [-.22, .12, 1], pad: 1.02 }),
    valve: () => ({ box: extent([-4.18, .7, .78], [-2.82, 1.73, 2.05]), dir: [.22, .27, 1], pad: 1.02 }),
    fan: () => ({ box: extent([-1.67, .28, -.2], [.13, 2.05, 1.82]), dir: [.27, .25, 1], pad: 1.02 }),
    drive: () => ({ box: new THREE.Box3().setFromObject(activeScene().driveBay.g).expandByScalar(.1), dir: [1, .18, .3], pad: 1.05 }),
    thermostat: () => ({ box: new THREE.Box3().setFromCenterAndSize(vector([-1.98, 1.42, -1.62]), vector([.72, .72, .72])), dir: [1, .08, .24], pad: 1.02 }),
    ba: () => ({ box: cabinetBox(true), dir: [.25, .15, 1], pad: 1.05 }),
    rooms: () => ({ box: extent([activeScene().baRooms ? -5.5 : -2.8, 0, -3.3], [5.9, activeScene().baRooms ? 7.25 : 3.7, 2.8]), dir: activeScene().baRooms ? [.4, .24, 1] : [.65, .48, 1], pad: 1.04 }),
    replacement: () => ({ box: extent([-4.2, 0, -3.1], [3.3, 4.2, 3]), dir: [.7, .38, 1], pad: 1.04 }),
    quantity: () => ({ box: new THREE.Box3().setFromObject(quantityRoot).expandByScalar(.15), dir: [.25, .55, 1], pad: 1.05 }),
  };
  const productViews = Object.fromEntries(Object.entries({ FQ23S: 'cabinet', FQ24: 'cabinet', FQ71: 'cabinet', FQ71A: 'cabinet', FQ12: 'cabinet', 'FQ31-TX': 'cabinet', '电表': 'cabinet', '空开与回路保护': 'cabinet', '24V 控制电源': 'cabinet', '继电器与接线端子': 'cabinet', FQ11: 'ba', F18G: 'thermostat', '变频器': 'cabinet', '回风温度+变送器': 'sensor', '4G温湿度': 'roomSensor', '比例调节阀': 'valve', '电动阀': 'valve', '冷热水电动开关阀': 'valve', 'EC风机': 'fan', '新变频水冷柜机': 'replacement' }).map(([id, camera]) => [id, state => { productFocus = { camera, signature: focusSignature(state) }; activeScene().focusKey = null; return camera; }]));
  const cloudAnchors = () => {
    const mounted = key => active?.mounts.find(record => record.key === key)?.object;
    const direct = mounted('thermostat') ?? mounted('roomSensor');
    if (active?.baRooms) return { group: active.baRooms.filter((room, index) => index < 2 && room.root.visible).map(room => ({ controller: room.thermostat, equipment: room.fcu.group })) };
    return {
      sensor: mounted('sensor') ?? direct ?? active?.communicator ?? active?.services?.parts.meter,
      gateway: active?.gateway ?? active?.controller ?? direct,
      controller: active?.edge ?? active?.communicator ?? active?.controller ?? direct,
      equipment: active?.valve?.root ?? active?.roomDevices?.[0]?.group ?? active?.drive ?? active?.ahu?.group,
      fan: active?.ahu?.group,
      valveController: active?.valveController,
    };
  };
  for (const id of ['FQ23', 'FQ31']) productViews[id] = state => { productFocus = { camera: 'cabinet', signature: focusSignature(state) }; activeScene().focusKey = null; return 'cabinet'; };
  productViews.F16G = productViews.F18G;
  const driveProductView = productViews['变频器'];
  productViews['变频器'] = state => {
    if (activeScene().plan.seq !== 10) return driveProductView(state);
    productFocus = { camera: 'drive', signature: focusSignature(state) }; activeScene().focusKey = null; return 'drive';
  };
  return { root, heroes: [root], ready: Promise.resolve(), views, doors: {}, apply, scenes, quantityParts, productViews, cloudAnchors };
}
