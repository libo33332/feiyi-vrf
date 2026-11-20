import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { box, cyl, mat, pipe, flange } from '../../src/scene-kit.js';
import { chiller, pump, M } from './kit/equipment.js';
import { createInstallerHand } from './plans/a8-installation-hand.js';
import { detailPart } from './realism-assets.js';
import { PRODUCTS } from '../../src/product-models.js';
import { cabinetServiceRow, catalogCabinetPart, cabinetBus } from '../../src/retrofit-cabinet.js';
import { cabinetCable, cabinetDuct, cabinetRoute } from '../../src/cabinet-wiring.js';
import { sceneCopies } from '../../src/scene-copies.js';

const clamp = value => THREE.MathUtils.clamp(value, 0, 1);
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };
const vector = coordinates => new THREE.Vector3(...coordinates);

function group(parent, name, position = [0, 0, 0]) {
  const result = new THREE.Group();
  result.name = name;
  result.position.set(...position);
  parent.add(result);
  return result;
}

function marker(parent, message, position, width = 2.8) {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 170;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const object = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  object.position.set(...position);
  object.scale.set(width, width * .17, 1);
  parent.add(object);
  let last = '';
  const update = text => {
    if (last === text) return;
    last = text;
    context.clearRect(0, 0, 1000, 170);
    context.fillStyle = '#ffffffee';
    context.beginPath();
    context.roundRect(4, 4, 992, 162, 22);
    context.fill();
    context.fillStyle = '#28475a';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '500 49px "Microsoft YaHei",sans-serif';
    context.fillText(text, 500, 85, 950);
    texture.needsUpdate = true;
  };
  update(message);
  return { object, update };
}

function pipeFlow(result, path, radius) {
  const dots = Array.from({ length: 7 }, () => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#d7fbff', transparent: true, opacity: .85, depthWrite: false }));
    result.add(dot);
    return dot;
  });
  return { result, tick(time, active, reverse = false) { dots.forEach((dot, index) => {
    dot.visible = active;
    const progress = ((time * .13 + index / dots.length) % 1 + 1) % 1;
    if (active) dot.position.copy(path.getPointAt(reverse ? 1 - progress : progress));
  }); } };
}

function route(parent, points, color, radius = .075, name = 'connected-pipe') {
  const result = group(parent, name);
  const mesh = pipe(result, points, radius, color);
  mesh.material = mat(color, { metal: .16, rough: .4 });
  return pipeFlow(result, mesh.geometry.parameters.path, radius);
}

function iceCoil(parent) {
  const result = group(parent, 'ice-bank-and-glycol-coil');
  const helix = Array.from({ length: 401 }, (_, index) => {
    const angle = Math.PI / 2 + index / 400 * Math.PI * 20;
    return new THREE.Vector3(.58 * Math.cos(angle), 2.4 - index / 400 * 1.78, .58 * Math.sin(angle));
  });
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(vector([0, 2.4, 1.09]), helix[0]));
  path.add(new THREE.CatmullRomCurve3(helix));
  path.add(new THREE.LineCurve3(helix.at(-1), vector([0, .62, 1.09])));
  const coil = new THREE.Mesh(new THREE.TubeGeometry(path, 720, .025, 8, false), mat('#b3a4d2', { metal: .65, rough: .35 }));
  coil.name = 'continuous-glycol-coil';
  result.add(coil);
  const iceMass = cyl(result, .65, 1.9, [0, 1.5, 0], mat('#b0ecf4', { transparent: true, opacity: .36, rough: .22 }), { segments: 40 });
  return { result, iceMass, flow: pipeFlow(result, path, .025) };
}

export async function buildStorageModel(X) {
  const root = group(X.world, 'storage-retrofit');
  const background = group(root, 'existing-plantroom');
  const floor = box(background, [12.8, .18, 6], [0, -.09, 0], mat('#e5e6e3', { rough: .93 }));
  const rearWall = box(background, [12.8, 1.35, .13], [0, .675, -2.7], mat('#ecf0f1', { rough: .94 }));
  const sideWall = box(background, [.13, 1.35, 6], [-6.35, .675, 0], mat('#e4eaec', { rough: .94 }));
  const machine = chiller(root, [-3.95, .14, -.75], { length: 3.3 });
  const machineReady = machine.ready.then(() => machine.g.traverse(object => {
    if (!object.isMesh) return;
    const refine = original => {
      const material = original.clone();
      const color = material.color;
      if (color && color.g > color.r * 1.2 && color.g > color.b * 1.15) {
        material.metalness = 0;
        material.roughness = .43;
      }
      return material;
    };
    object.material = Array.isArray(object.material) ? object.material.map(refine) : refine(object.material);
  }));
  const machineLabel = marker(root, '原主机 · 峰时直接供冷', [-4.15, 2.3, -1.2], 3.2);
  const icePlant = group(root, 'ice-specific-hydraulics');
  const lowTemperatureMachine = chiller(icePlant, [-3.8, .14, -4.5], { length: 3, color: '#7796b4' });
  lowTemperatureMachine.g.name = 'low-temperature-ice-chiller';
  const icePlantLabel = marker(icePlant, '低温制冰主机 · 工况待选型', [-3.8, 2.25, -4.5], 3.2);
  const foundation = group(root, 'storage-foundations');
  const tankHolder = group(root, 'installed-storage-tank', [0, .18, -.75]);
  box(foundation, [1.95, .18, 2.1], [0, .09, -.75], M.conc);
  const tankAsset = await new GLTFLoader().loadAsync(new URL('./assets/thermal-storage.glb', import.meta.url).href);
  tankHolder.add(tankAsset.scene);
  tankAsset.scene.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; object.material = object.material.clone(); } });
  const shells = [];
  tankAsset.scene.traverse(object => { if (object.isMesh && object.name.startsWith('OuterShell')) shells.push(object); });
  const stored = group(tankHolder, 'stored-cooling-cross-section');
  const strata = Array.from({ length: 10 }, (_, index) => {
    const disc = cyl(stored, .75, .205, [0, .55 + index * .205, 0], mat(index < 6 ? '#44bfe5' : '#dc9c55', { transparent: true, opacity: .72, rough: .4 }), { segments: 40 });
    return disc;
  });
  const iceBanks = [iceCoil(tankHolder)];
  const copies = [1, 2].map(index => {
    const holder = group(root, 'additional-storage-tank', [index * 2.3, .18, -3.9]);
    holder.add(tankAsset.scene.clone(true));
    iceBanks.push(iceCoil(holder));
    box(holder, [1.95, .18, 2.1], [0, -.09, 0], M.conc);
    const branches = group(holder, 'connected-storage-branches');
    holder.userData.branchFlows = [];
    for (const [height, color] of [[.62, '#358cdb'], [2.4, '#e49a58']]) {
      holder.userData.branchFlows.push(route(branches, [[0, height, 1.5], [0, height, 1.09]], color, .055));
      flange(branches, [0, height, 1.24], 'z', .055, '#9daeb2');
    }
    holder.userData.branches = branches;
    holder.visible = false;
    return holder;
  });
  const parallelHeaders = [2, 3].map(count => {
    const header = group(root, 'parallel-storage-headers-' + count);
    header.userData.flows = [];
    for (const [horizontal, height, color] of [[1, .8, '#358cdb'], [1.2, 2.58, '#e49a58']]) {
      header.userData.flows.push(route(header, [[horizontal, height, .34], [1.35, height, .34], [1.35, height, -2.4], [(count - 1) * 2.3, height, -2.4]], color, .065));
    }
    return header;
  });
  const rig = group(root, 'temporary-lifting-slings');
  for (const horizontal of [-.48, .48]) pipe(rig, [[horizontal, 2.96, -.75], [0, 4.3, -.75]], .018, '#b58a40');
  const tankLabel = marker(root, '水蓄冷 · 上温下冷', [0, 3.6, -.75], 2.6);
  const hydraulics = group(root, 'hydraulic-retrofit');
  const exchanger = group(hydraulics, 'plate-heat-exchanger', [3.05, .2, -.5]);
  for (let index = 0; index < 18; index++) box(exchanger, [.53, 1.3, .026], [0, .68, index * .033 - .3], mat(index % 2 ? '#b6c6c9' : '#7093a0', { metal: 1, rough: .34 }));
  for (const depth of [-.38, .38]) box(exchanger, [.66, 1.42, .07], [0, .71, depth], mat('#32658b', { metal: 0, rough: .36 }));
  for (const horizontal of [-.24, .24]) for (const height of [.24, 1.15]) cyl(exchanger, .019, .94, [horizontal, height, 0], M.steel, { axis: 'z', segments: 12 });
  for (const depth of [-.44, .44]) for (const horizontal of [-.24, .24]) for (const height of [.24, 1.15]) {
    cyl(exchanger, .034, .03, [horizontal, height, depth], mat('#929da1', { metal: 1, rough: .33 }), { axis: 'z', segments: 6 });
  }
  for (const depth of [-.43, .43]) for (const horizontal of [-.24, .24]) {
    const height = horizontal < 0 ? 1.15 : .24;
    cyl(exchanger, .075, .16, [horizontal, height, depth], M.steel, { axis: 'z' });
    flange(exchanger, [horizontal, height, Math.sign(depth) * .5], 'z', .075, '#9daeb2');
  }
  for (const horizontal of [-.28, .28]) {
    box(exchanger, [.14, .08, .95], [horizontal, .04, 0], M.steel);
    for (const depth of [-.4, .4]) cyl(exchanger, .015, .04, [horizontal, .09, depth], M.steel, { segments: 6 });
  }
  const exchangerLabel = marker(hydraulics, '板式换热器 · 回路隔离', [2.65, 2.6, -.45], 2.4);
  const pumpGroup = group(hydraulics, 'circulating-pump', [2.2, .19, 1.7]);
  box(pumpGroup, [1.15, .14, .7], [0, .07, 0], M.conc);
  const pumpUnit = pump(pumpGroup, [.12, .03533, 0], { length: 1.1, rotY: Math.PI * 1.5, color: '#3d6873', plinth: false });
  pumpUnit.g.updateWorldMatrix(true, true);
  const pumpBody = pumpUnit.g.children[0];
  const pumpInlet = hydraulics.worldToLocal(pumpBody.localToWorld(vector([.75, .32, 0]))).toArray();
  const pumpDischarge = hydraulics.worldToLocal(pumpBody.localToWorld(vector([.19, .587, 0]))).toArray();
  const chargeSupply = route(hydraulics, [machine.ports.evapOut, [machine.ports.evapOut[0], .8, .34], [0, .8, .34]], '#358cdb');
  const chargeReturn = route(hydraulics, [[0, 2.58, .34], [-1.5, 2.58, .34], [-1.5, 1.1, 1.15], [-2.92, 1.1, 1.15]], '#e49a58');
  const meteredReturn = route(hydraulics, [[-3.32, 1.1, 1.15], [machine.ports.evapIn[0], 1.1, 1.15], [machine.ports.evapIn[0], machine.ports.evapIn[1], 1.15], machine.ports.evapIn], '#e49a58');
  const tankSupply = route(hydraulics, [[0, .8, .34], [1, .8, .34]], '#358cdb');
  const tankReturn = route(hydraulics, [[1.2, 2.58, .34], [0, 2.58, .34]], '#e49a58');
  const dischargeSupply = route(hydraulics, [[1, .8, .34], [1, .58, 1.7], pumpInlet], '#358cdb');
  const pumpOutlet = route(hydraulics, [pumpDischarge, [pumpDischarge[0], 1.1, 1.7], [3.29, 1.1, 1.7], [3.29, .44, 0]], '#358cdb');
  const dischargeReturn = route(hydraulics, [[2.81, 1.35, 0], [1.2, 1.35, 0], [1.2, 2.58, .34]], '#e49a58');
  // Ice storage is a closed antifreeze circuit. Charging goes through the
  // separate low-temperature machine; discharging goes through the plate HX.
  // The building water remains on the opposite side of the exchanger.
  const glycol = group(hydraulics, 'antifreeze-charge-discharge-circuit');
  const coldGlycol = '#7162ba', warmGlycol = '#b381bd';
  const glycolLower = [1, .8, .34], glycolUpper = [1.35, 2.58, -2.4];
  const pumpTee = [3.29, 1.1, 1.7];
  const glycolPumpIn = route(glycol, [glycolLower, [1, .58, 1.7], pumpInlet], coldGlycol, .065, 'glycol-pump-inlet');
  const glycolMeterCenter = [2.94, 1.1, 1.7];
  const glycolPumpOut = route(glycol, [pumpDischarge, [pumpDischarge[0], 1.1, 1.7], [2.74, 1.1, 1.7]], coldGlycol, .065, 'glycol-pump-outlet');
  const glycolMeterOut = route(glycol, [[3.14, 1.1, 1.7], pumpTee], coldGlycol, .065, 'glycol-meter-outlet');
  const lowIn = lowTemperatureMachine.ports.evapIn, lowOut = lowTemperatureMachine.ports.evapOut;
  const glycolChargeIn = route(glycol, [pumpTee, [3.29, 1.1, 2.45], [-1.35, 1.1, 2.45], [-1.35, .38, 2.45], [-1.35, .38, -3.35], [-5.6, .38, -3.35], [-5.6, lowIn[1], -3.35], [-5.6, lowIn[1], lowIn[2]], lowIn], warmGlycol, .065, 'glycol-charge-to-chiller');
  const glycolChargeOut = route(glycol, [lowOut, [-5.8, lowOut[1], lowOut[2]], [-5.8, 2.58, lowOut[2]], [-5.8, 2.58, -2.4], glycolUpper], coldGlycol, .065, 'glycol-charge-from-chiller');
  const glycolDischargeIn = route(glycol, [pumpTee, [3.29, 1.1, 0], [3.29, .44, 0]], coldGlycol, .065, 'glycol-discharge-to-exchanger');
  const glycolDischargeOut = route(glycol, [[2.81, 1.35, 0], [2.81, 2.58, 0], [1.35, 2.58, 0], glycolUpper], warmGlycol, .065, 'glycol-discharge-from-exchanger');
  const glycolMainSupply = route(glycol, [glycolUpper, [1.35, 2.58, .34], [0, 2.58, .34]], coldGlycol, .065, 'glycol-tank-1-supply');
  const glycolMainReturn = route(glycol, [[0, .8, .34], glycolLower], warmGlycol, .065, 'glycol-tank-1-return');
  const glycolTankBranches = copies.map((copy, index) => {
    const horizontal = copy.position.x;
    return {
      supply: route(glycol, [[horizontal, 2.58, -2.4], [horizontal, 2.58, -2.81]], coldGlycol, .055, `glycol-tank-${index + 2}-supply`),
      returning: route(glycol, [[horizontal, .8, -2.81], [horizontal, .8, -2.4]], warmGlycol, .055, `glycol-tank-${index + 2}-return`),
    };
  });
  const glycolHeaders = [2, 3].map(count => ({
    supply: route(glycol, [glycolUpper, [(count - 1) * 2.3, 2.58, -2.4]], coldGlycol, .065, `glycol-${count}-tank-supply-header`),
    returning: route(glycol, [[(count - 1) * 2.3, .8, -2.4], [1, .8, -2.4], glycolLower], warmGlycol, .065, `glycol-${count}-tank-return-header`),
  }));
  const glycolValves = [
    { position: [1.8, 1.1, 2.45], charge: true },
    { position: [-4.8, 2.58, -2.4], charge: true },
    { position: [3.29, 1.1, .9], charge: false, rotate: true },
    { position: [2.0, 2.58, 0], charge: false },
  ].map(definition => {
    const holder = group(glycol, definition.charge ? 'ice-charge-isolation-valve' : 'ice-discharge-isolation-valve', definition.position);
    holder.rotation.y = definition.rotate ? Math.PI / 2 : 0;
    detailPart(holder, 'MotorizedGlobeValve', { scale: .68 });
    const indicator = box(holder, [.04, .012, .004], [0, .226, .051], mat('#359788', { rough: .5 }));
    return { ...definition, holder, indicator };
  });
  const glycolLabel = marker(glycol, '紫：防冻液闭环 · 板换隔离末端水', [2.25, 3.15, .3], 3.7);
  const load = group(root, 'building-cooling-load', [5.25, 0, -.6]);
  box(load, [1.4, 1.95, 1.2], [0, .98, 0], M.panel);
  for (let index = 0; index < 12; index++) box(load, [1.15, .028, .04], [0, .8 + index * .073, .62], M.dark);
  const loadLabel = marker(root, '建筑末端负荷', [5.2, 2.35, -.6], 1.9);
  const secondarySupply = route(hydraulics, [[3.29, .44, -1], [3.8, .44, -1], [3.8, .44, -1.45], [5.25, .44, -1.45], [5.25, .44, -.6]], '#358cdb');
  const secondaryReturn = route(hydraulics, [[5.25, 1.35, -.6], [5.25, 1.35, -1.7], [2.81, 1.35, -1.7], [2.81, 1.35, -1]], '#e49a58');
  const existingSupply = route(root, [machine.ports.evapOut, [machine.ports.evapOut[0], 1.9, machine.ports.evapOut[2]], [machine.ports.evapOut[0], 1.9, -2.2], [6.2, 1.9, -2.2], [6.2, 1.9, -.6], [6.2, .44, -.6], [5.25, .44, -.6]], '#358cdb');
  const existingReturn = route(root, [[5.25, 1.35, -.6], [5.25, 1.35, -2.5], [machine.ports.evapIn[0] - .3, 1.35, -2.5], [machine.ports.evapIn[0] - .3, machine.ports.evapIn[1], machine.ports.evapIn[2]], machine.ports.evapIn], '#e49a58');
  const valveGroups = [[-2.1, .8, .34], [1.35, .58, 1.7]].map(position => {
    const holder = group(hydraulics, 'motorised-switching-valve', position);
    detailPart(holder, 'MotorizedGlobeValve', { scale: .68 });
    const indicator = box(holder, [.04, .012, .004], [0, .226, .051], mat('#359788', { rough: .5 }));
    return { holder, indicator };
  });
  const sensors = group(root, 'storage-measurement-points');
  const temperatureSensors = [.88, 1.68, 2.48].map(height => detailPart(sensors, 'PipeTemperatureProbe', { position: [-.8, height, -.6], rotation: [0, 0, Math.PI / 2], scale: .8 }));
  temperatureSensors.push(detailPart(sensors, 'PipeTemperatureProbe', { position: [1.57, .68, 1.7], scale: .8 }), detailPart(sensors, 'PipeTemperatureProbe', { position: [1.8, 1.45, 0], scale: .8 }));
  const flowmeter = group(sensors, 'flow-meter', [-3.12, 1.1, 1.15]);
  const meterProduct = PRODUCTS.find(product => product.id === '流量计').build();
  meterProduct.name = 'public-product-流量计';
  meterProduct.scale.setScalar(.00075);
  flowmeter.add(meterProduct);
  const meterReady = meterProduct.userData.ready.then(() => {
    meterProduct.updateWorldMatrix(true, true);
    const inverse = flowmeter.matrixWorld.clone().invert(), lower = new THREE.Box3();
    const whole = new THREE.Box3().setFromObject(meterProduct).applyMatrix4(inverse);
    const width = whole.getSize(new THREE.Vector3()).x;
    const height = whole.getSize(new THREE.Vector3()).y;
    const middle = whole.getCenter(new THREE.Vector3());
    meterProduct.traverse(part => {
      if (!part.isMesh) return;
      const positions = part.geometry.attributes.position;
      const transform = new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld);
      const point = new THREE.Vector3();
      for (let index = 0; index < positions.count; index++) {
        point.fromBufferAttribute(positions, index).applyMatrix4(transform);
        if (point.y < whole.min.y + height * .6 && Math.abs(point.x - middle.x) > width * .45) lower.expandByPoint(point);
      }
    });
    if (lower.isEmpty()) throw new Error('流量计法兰基准未找到');
    const center = lower.getCenter(new THREE.Vector3());
    meterProduct.position.sub(center);
    const halfLength = lower.getSize(new THREE.Vector3()).x / 2;
    for (const side of [-1, 1]) {
      cyl(flowmeter, .06, .2 - halfLength, [side * (.2 + halfLength) / 2, 0, 0], M.steel, { axis: 'x' });
      flange(flowmeter, [side * halfLength, 0, 0], 'x', .06, '#9daeb2');
    }
    flowmeter.userData.ports = [[-.2, 0, 0], [.2, 0, 0]];
  });
  const cabinet = X.cabinet({ at: [-2.75, .2, 2.05], w: .95, h: 1.95, d: .3, parent: root, name: '蓄冷控制柜', rails: [.5, 1, 1.25, 1.67], plate: ['飞奕本地控制', '本地逻辑 · 统一上云'] });
  for (const horizontal of [-.3, -.18, -.06]) detailPart(cabinet.inside, 'MiniatureBreaker', { position: [horizontal, .88, .015], scale: 1.3 });
  detailPart(cabinet.inside, 'DINPowerSupply', { position: [.24, .88, .015], scale: 1.5 });
  detailPart(cabinet.inside, 'TerminalStrip', { position: [0, .2, .015], scale: 1.2 });
  detailPart(cabinet.inside, 'Contactor', { position: [.24, .5, .015], scale: 1.4 });
  for (const horizontal of [-.4, .4]) {
    cabinetDuct(cabinet.inside, [.06, 1.7, .075], [horizontal, .97, .05]);
  }
  for (const height of [.32, .69, 1.055, 1.39, 1.86]) cabinetDuct(cabinet.inside, [.76, .05, .075], [0, height, .05]);
  const controller = group(cabinet.inside, 'suggested-FQ11', [-.17, .51, .03]);
  const controllerProduct = X.product('FQ11', 2.1);
  controller.add(controllerProduct);
  const services = group(cabinet.inside, 'storage-io-and-metering');
  const electrical = cabinetServiceRow(services, { position: [0, 1.68, .04], width: .73 });
  const inputModule = catalogCabinetPart(services, 'FQ22', [-.19, 1.22, .08], [.24, .24, .14]);
  const outputModule = catalogCabinetPart(services, 'FQ23', [.17, 1.22, .08], [.24, .24, .14]);
  inputModule.userData.upstream = outputModule.userData.upstream = 'FQ11';
  const controllerLabel = marker(root, 'FQ11 · 建议本地控制 / 平台接入', [-2.75, 1.75, 2.05], 1.15);
  const wiring = group(cabinet.inside, 'separated-control-cables');
  cabinetBus(wiring, cabinetRoute([-.19, 1.12, .11], [-.17, .62, .11], { side: .4, fromY: 1.055, toY: .69, depth: .045 }));
  cabinetBus(wiring, cabinetRoute([.17, 1.12, .11], [-.15, .62, .11], { side: .392, fromY: 1.063, toY: .698, depth: .045 }));
  cabinetBus(wiring, cabinetRoute([-.23, 1.56, .11], [-.13, .62, .11], { side: .408, fromY: 1.52, toY: .682, depth: .045 }));
  for (const [index, horizontal] of [-.182, -.174, -.166, -.158].entries()) cabinetCable(wiring,
    cabinetRoute([horizontal, .5, .04], [-.05 + index * .032, .217, .076], {
      side: .39 + index * .007, fromY: .31 + index * .007, toY: .31 + index * .007, depth: .045,
    }), '#587d9c');
  const hand = createInstallerHand();
  hand.group.scale.setScalar(.7);
  root.add(hand.group);
  const effectLabel = marker(root, '夜间低谷蓄冷 → 白天高峰释冷', [.1, 4.05, .8], 5.3);
  const benefitLabel = marker(root, '移峰与电费优化 ≠ 保证节电', [.2, .25, 2.85], 4.4);
  let currentTime = 0;
  const cabinetCopies = sceneCopies(root, 'storage-control-cabinets', () => [cabinet.g]);
  const frame = (minimum, maximum, direction = [.25, .5, 1]) => () => ({ box: new THREE.Box3(vector(minimum), vector(maximum)), dir: direction, pad: 1.06 });
  const views = {
    overview: () => frame([-6.2, 0, icePlant.visible ? -5.8 : copies.some(copy => copy.visible) ? -5.1 : -2.7], [6, 4.3, 2.8 + cabinetCopies.copies.filter(copy => copy.holder.visible).length * 1.6], [.24, .55, 1])(),
    foundation: frame([-1.4, 0, -2], [1.4, .6, .7], [.3, .8, 1]),
    tank: frame([-1.4, 0, -1.8], [1.4, 4.8, .7], [.35, .32, 1]),
    hydraulics: () => icePlant.visible ? frame([-6, .15, -5.4], [5.6, 3.3, 2.65], [.35, .65, 1])() : frame([-.5, .2, -.3], [3.85, 3, 2.2], [.5, .45, 1])(),
    sensors: frame([-3.6, .4, -1.2], [1.7, 3.1, 2], [-.4, .3, 1]),
    cabinet: frame([-3.7, .15, 1.8], [-2.1, 2.3, 2.35], [.15, .2, 1]),
  };
  const apply = state => {
    currentTime = state.stage === 5 ? state.fxTime : state.elapsed;
    const amount = key => !state.installed.has(key) ? 0 : state.anim.has(key) && state.stage === 4 ? smooth(state.progress) : 1;
    const tankProgress = amount('tank');
    const hydraulicProgress = amount('hydraulics');
    const sensorProgress = amount('sensors');
    const isEffect = state.stage === 5;
    const operationTime = state.cloud?.operationTime ?? state.fxTime;
    const day = isEffect && operationTime >= 3.6;
    const dispatched = !state.cloud || state.cloud.cycle > 0 || state.cloud.action > 0;
    const isIce = state.way === 'ice';
    const detail = state.stage === 4;
    const cabinetDetail = detail && state.step >= 4;
    machine.g.visible = !cabinetDetail;
    load.visible = !cabinetDetail;
    machineLabel.object.visible = !detail;
    exchangerLabel.object.visible = !detail;
    loadLabel.object.visible = !detail;
    foundation.visible = amount('foundation') > 0 && !cabinetDetail;
    foundation.scale.y = Math.max(.01, amount('foundation'));
    tankHolder.visible = tankProgress > 0 && !cabinetDetail;
    tankHolder.position.y = .18 + (1 - tankProgress) * 1.5;
    rig.visible = state.stage === 4 && state.anim.has('tank') && tankProgress < .98;
    rig.position.y = (1 - tankProgress) * 1.5;
    tankLabel.object.visible = tankHolder.visible;
    tankLabel.update(isIce ? '冰蓄冷 · 盘管相变储冷' : '水蓄冷 · 上温下冷');
    hydraulics.visible = hydraulicProgress > 0 && !cabinetDetail;
    hydraulics.position.y = (1 - hydraulicProgress) * .35;
    icePlant.visible = isIce && hydraulics.visible;
    icePlant.position.y = hydraulics.position.y;
    icePlantLabel.object.visible = !detail;
    glycol.visible = isIce;
    glycolLabel.object.visible = !detail;
    const waterRoutes = [chargeSupply, chargeReturn, meteredReturn, tankSupply, tankReturn, dischargeSupply, pumpOutlet, dischargeReturn];
    waterRoutes.forEach(entry => { entry.result.visible = !isIce; });
    valveGroups.forEach((entry, index) => {
      entry.holder.visible = !isIce;
      const opened = !isEffect || dispatched && (day ? index === 1 : index === 0);
      entry.indicator.material.color.set(opened ? '#34a794' : '#c38d4d');
      entry.indicator.position.x = opened ? .018 : -.018;
    });
    sensors.visible = sensorProgress > 0 && !cabinetDetail;
    temperatureSensors.forEach((sensor, index) => {
      if (index < 3) sensor.position.x = -.8 - (1 - sensorProgress) * .3;
      else {
        sensor.position.fromArray(index === 3 ? [1.57, .68, 1.7] : isIce ? [1.35, 2.68, -1.5] : [1.8, 1.45, 0]);
        sensor.position.y += (1 - sensorProgress) * .3;
      }
    });
    flowmeter.position.fromArray(isIce ? glycolMeterCenter : [-3.12, 1.1, 1.15]);
    flowmeter.position.y += (1 - sensorProgress) * .3;
    controller.visible = amount('controller') > 0;
    controller.position.z = .03 + (1 - amount('controller')) * .24;
    services.visible = controller.visible;
    services.position.z = (1 - amount('controller')) * .24;
    controllerLabel.object.visible = controller.visible && state.stage === 4 && state.step >= 4;
    wiring.visible = amount('wires') > 0;
    wiring.children.forEach((cable, index) => {
      const progress = Math.max(0, Math.min(1, amount('wires') * wiring.children.length - index));
      cable.geometry.setDrawRange(0, Math.floor(cable.userData.indexCount * progress / 6) * 6);
    });
    cabinet.g.visible = state.stage > 1;
    cabinet.tag.visible = cabinet.g.visible && !controllerLabel.object.visible;
    const count = state.qty.tanks ?? 1;
    const rear = isIce && hydraulicProgress > 0 ? -5.8 : count > 1 && tankProgress > .8 ? -5.4 : -3;
    const front = 3 + ((state.qty.cabinets ?? 1) - 1) * 1.6;
    for (const surface of [floor, sideWall]) {
      surface.position.z = (rear + front) / 2;
      surface.scale.z = (front - rear) / 6;
    }
    rearWall.position.z = rear + .3;
    copies.forEach((copy, index) => {
      copy.visible = index < count - 1 && tankProgress > .8 && !cabinetDetail;
      copy.userData.branches.visible = !isIce && hydraulicProgress > .8;
      copy.userData.branchFlows.forEach((branch, branchIndex) => branch.tick(currentTime, isEffect && dispatched, branchIndex === 0 ? day : !day));
    });
    parallelHeaders.forEach((header, index) => {
      header.visible = !isIce && count === index + 2 && hydraulicProgress > .8 && !cabinetDetail;
      header.userData.flows.forEach((branch, branchIndex) => branch.tick(currentTime, isEffect && dispatched, branchIndex === 0 ? day : !day));
    });
    cabinetCopies.update((state.qty.cabinets ?? 1) - 1, index => [0, 0, index * 1.6]);
    for (const shell of shells) {
      if (shell.material.transparent !== isEffect) shell.material.needsUpdate = true;
      shell.material.transparent = isEffect;
      shell.material.opacity = isEffect ? .19 : 1;
      shell.material.depthWrite = !isEffect;
    }
    stored.visible = isEffect && !isIce;
    const reserve = day ? 1 - clamp((operationTime - 3.6) / 4.4) * .55 : .28 + clamp(operationTime / 3.4) * .72;
    strata.forEach((disc, index) => disc.material.color.set(index < reserve * 10 ? '#44bfe5' : '#dc9c55'));
    iceBanks.forEach(bank => {
      bank.result.visible = isIce && isEffect;
      bank.iceMass.scale.setScalar(.7 + reserve * .3);
      bank.flow.tick(currentTime, isEffect && isIce && dispatched);
    });
    const glycolActive = isEffect && isIce && dispatched;
    [glycolPumpIn, glycolPumpOut, glycolMeterOut, glycolMainSupply, glycolMainReturn].forEach(entry => entry.tick(currentTime, glycolActive));
    [glycolChargeIn, glycolChargeOut].forEach(entry => entry.tick(currentTime, glycolActive && !day));
    [glycolDischargeIn, glycolDischargeOut].forEach(entry => entry.tick(currentTime, glycolActive && day));
    glycolTankBranches.forEach((entry, index) => {
      for (const branch of Object.values(entry)) { branch.result.visible = index < count - 1; branch.tick(currentTime, glycolActive); }
    });
    glycolHeaders.forEach((entry, index) => {
      for (const branch of Object.values(entry)) { branch.result.visible = count === index + 2; branch.tick(currentTime, glycolActive); }
    });
    glycolValves.forEach(entry => {
      const opened = isEffect && dispatched && (entry.charge ? !day : day);
      entry.indicator.material.color.set(opened ? '#34a794' : '#c38d4d');
      entry.indicator.position.x = opened ? .018 : -.018;
    });
    chargeSupply.tick(currentTime, isEffect && dispatched && !day);
    chargeReturn.tick(currentTime, isEffect && dispatched && !day);
    meteredReturn.tick(currentTime, isEffect && dispatched && !day);
    tankSupply.tick(currentTime, isEffect && dispatched && (day || count > 1));
    tankReturn.tick(currentTime, isEffect && dispatched && (day || count > 1));
    dischargeSupply.tick(currentTime, isEffect && dispatched && day);
    pumpOutlet.tick(currentTime, isEffect && dispatched && day);
    dischargeReturn.tick(currentTime, isEffect && dispatched && day);
    secondarySupply.tick(currentTime, isEffect && dispatched && day);
    secondaryReturn.tick(currentTime, isEffect && dispatched && day);
    existingSupply.result.visible = state.stage === 1 || isEffect && (!dispatched || isIce && !day);
    existingReturn.result.visible = existingSupply.result.visible;
    existingSupply.tick(performance.now() / 1000, existingSupply.result.visible);
    existingReturn.tick(performance.now() / 1000, existingReturn.result.visible);
    machineLabel.update(isEffect && !dispatched ? '等待云端排程 · 主机原路供冷' : isIce ? isEffect && !day ? '原主机 · 夜间末端供冷' : '原主机 · 末端补冷备用' : isEffect ? (day ? '峰时 · 储冷优先，主机按需补冷' : '谷时 · 主机制冷蓄冷') : '原主机 · 峰时直接供冷');
    icePlantLabel.update(isEffect && dispatched ? day ? '放冷：低温主机隔离停机' : '蓄冰：低温主机与防冻液循环' : '低温制冰主机 · 工况待选型');
    exchangerLabel.update(isIce ? '板换 · 防冻液 / 末端水隔离' : '板式换热器 · 回路隔离');
    effectLabel.object.visible = isEffect;
    effectLabel.update(day ? `白天释冷 · 储冷余量 ${Math.round(reserve * 100)}%（示意）` : `夜间蓄冷 · 储冷量 ${Math.round(reserve * 100)}%（示意）`);
    benefitLabel.object.visible = isEffect || state.stage === 6;
    hand.group.visible = state.stage === 4 && state.progress < 1 && !state.reducedMotion && (state.anim.has('sensors') || state.anim.has('controller') || state.anim.has('wires'));
    if (hand.group.visible) {
      hand.pose(.8, true, state.anim.has('sensors') ? 'pinch' : 'tool');
      hand.setOpacity(smooth(state.progress / .15) * smooth((1 - state.progress) / .17));
      hand.placeAt(state.anim.has('sensors') ? vector([-.93 - (1 - sensorProgress) * .3, 1.68, -.6]) : vector([-2.9, .73, 2.15 + (1 - amount('controller')) * .24]));
    }
    root.userData.installation = { tankProgress, hydraulicProgress, sensorProgress, controllerProgress: amount('controller'), day, reserve, count, isIce };
  };
  const ready = [machineReady, lowTemperatureMachine.ready, pumpUnit.ready, controllerProduct.userData.ready, meterReady, electrical.userData.ready, inputModule.userData.ready, outputModule.userData.ready];
  root.traverse(object => { if (object.userData.componentKey) ready.push(object.userData.ready); });
  root.userData.pumpPorts = { inlet: pumpInlet, outlet: pumpDischarge };
  const cloudAnchors = () => ({ sensor: temperatureSensors[0], gateway: controller, controller: outputModule, equipment: glycol.visible ? glycolValves[root.userData.installation?.day ? 2 : 0].holder : valveGroups[0].holder });
  return { root, views, productViews: { FQ11: 'cabinet', FQ22: 'cabinet', FQ23: 'cabinet', '电表': 'cabinet', '空开与回路保护': 'cabinet', '24V 控制电源': 'cabinet', '继电器与接线端子': 'cabinet', '蓄冷罐': 'tank', '板式换热器': 'hydraulics', '循环泵': 'hydraulics', '电动阀': 'hydraulics', '温度传感器': 'sensors', '流量计': 'sensors', '控制柜及电气配套': 'cabinet' }, doors: { control: cabinet }, ready: Promise.all(ready), apply, cloudAnchors };
}
