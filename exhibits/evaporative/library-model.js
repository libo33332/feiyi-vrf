import { THREE, COLOR, clamp, smooth, surface, group, box, cylinder, pipe, fins, fan, product, valve, flow, mute, bounds } from './library-parts.js';
import { cabinetDuct, cabinetRoute } from '../../src/cabinet-wiring.js';
import { sceneCopies } from '../../src/scene-copies.js';
import { createInstallerHand } from './library-hand.js';
import { wetBulb } from './model.mjs';
import { PUMP_PORTS } from './water-layout.mjs';
import { outdoorDetails, corrugatedMedia, wetPadDetails, tankDetails, dischargeDetails, cabinetConstruction, fasteners } from './library-realism.js';
import { detailPart } from './realism-assets.js';
import { cabinetServiceRow, cabinetBus, oldCabinetMaterial, markOriginalCabinet } from '../../src/retrofit-cabinet.js';

export function operatingExample(seconds, complete = false) {
  const time = complete ? 6.8 : Math.max(0, seconds);
  const highHumidity = time >= 3.2 && time < 4.4;
  const lowWater = time >= 4.4 && time < 5.6;
  const temperature = highHumidity ? 32 : 38;
  const humidity = highHumidity ? 92 : 35;
  const water = lowWater ? 8 : 72;
  const available = temperature - wetBulb(temperature, humidity) >= 3 && water > 15;
  const permit = available && time >= 1.9;
  const wetness = permit ? smooth((time < 3.2 ? time - 1.9 : time - 5.6) / .6) : 0;
  const pump = permit ? .6 : 0;
  const compressor = 100 - 10.6 * wetness;
  return { temperature, humidity, water, highHumidity, lowWater, permit, wetness, pump, compressor, total: compressor + pump, intake: temperature - 6 * wetness,
    status: lowWater ? '低液位保护 · 停泵关阀' : highHumidity ? '高湿停用 · 外机照常散热' : time < 1.9 ? '确认外机与环境许可' : time >= 5.6 ? '补水、湿度回落 · 恢复许可' : '按需供水 · 进风蒸发预冷' };
}

function movingPart(object, amount, offset) {
  object.userData.home ??= object.position.clone();
  object.visible = amount > 0;
  object.position.copy(object.userData.home).addScaledVector(new THREE.Vector3(...offset), 1 - smooth(amount));
}

function unit(exhibit, parent, kind, index, ready) {
  const heatpump = kind === 'heatpump';
  const width = heatpump ? 2.8 : 1.9, height = heatpump ? 1.75 : 2.65, depth = heatpump ? 1.65 : 1.42;
  const horizontal = index % 3 * 4.5, row = Math.floor(index / 3);
  const root = group(parent, [horizontal, 0, -row * 4.5], `${kind}-unit-${index + 1}`);
  // A real raised mounting level supplies the head for a single-pump gravity return.
  // The 0.5 m rise is a teaching layout, not a site foundation specification.
  const mountingRise = .5;
  const original = group(root, [0, mountingRise, 0], 'original-outdoor-equipment');
  const plinth = box(original, [width + .18, mountingRise, depth + 1.2], [0, -mountingRise / 2, .3], '#aab4b6');
  plinth.name = 'raised-gravity-return-foundation';
  const caseMaterial = surface(COLOR.body, 0, .47), coilMaterial = surface('#879493', 1, .52);
  box(original, [width + .3, .13, depth + .5], [0, .065, 0], '#bbc4c6');
  for (const side of [-1, 1]) {
    box(original, [.18, .18, depth + .15], [side * (width / 2 - .24), .22, 0], '#667e86');
    box(original, [.12, height, depth], [side * width / 2, height / 2 + .31, 0], caseMaterial);
    box(original, [.035, height * .69, depth * .8], [side * (width / 2 + .063), height * .49 + .31, 0], COLOR.dark);
    fins(original, 45, [.027, .007, depth * .78], finIndex => ({ position: [side * (width / 2 + .088), .62 + finIndex * height * .0134, 0] }), coilMaterial);
  }
  box(original, [width, .15, depth], [0, .36, 0], caseMaterial);
  box(original, [width, .17, depth], [0, height + .3, 0], caseMaterial);
  box(original, [width - .18, height - .36, .06], [0, height / 2 + .3, depth / 2], COLOR.dark);
  fins(original, heatpump ? 136 : 90, [.009, height - .43, .038], finIndex => ({ position: [-width / 2 + .14 + finIndex * (width - .28) / (heatpump ? 135 : 89), height / 2 + .3, depth / 2 + .043] }), coilMaterial);
  outdoorDetails(original, width, height, depth, heatpump);
  const rotors = [-1, 1].map(side => fan(original, [side * width * .246, height + .39, 0], heatpump ? .55 : .365));
  const utility = group(original, [0, 0, 0], heatpump ? 'original-chilled-water-pipes' : 'original-refrigerant-pipes');
  for (const side of [-1, 1]) {
    const heightAt = .65 + (side + 1) * .22;
    const riserX = width / 2 + .4 + side * (heatpump ? .16 : .11);
    const points = [[side * .24, heightAt, -depth / 2], [side * .24, heightAt, -depth / 2 - .38], [riserX, heightAt, -depth / 2 - .38], [riserX, .18 - mountingRise, -depth / 2 - .38]];
    pipe(utility, points, heatpump ? .075 : side < 0 ? .035 : .022, heatpump ? side < 0 ? '#3476a2' : '#ce754a' : '#bd8052');
    if (heatpump) for (const offset of [0, .19]) cylinder(utility, [side * .24, heightAt, -depth / 2 - offset], [side * .24, heightAt, -depth / 2 - offset - .04], .11);
  }
  const name = exhibit.tag(root, `${heatpump ? '风冷热泵' : '多联机外机'} ${String(index + 1).padStart(2, '0')}`, [0, height + .92 + mountingRise, 0], 'tag tag-dim tag-lib');
  const connectionTag = exhibit.tag(root, heatpump ? '原冷冻水供回水' : '原冷媒气液管', [width / 2 + .44, 1.35 + mountingRise, -depth / 2 - .38], 'tag tag-dim tag-lib');
  const additions = group(root, [0, 0, 0], 'pre-cooling-retrofit');
  const front = depth / 2 + .4, padHeight = height - .34, padCenter = .55 + padHeight / 2;
  const support = group(additions, [0, mountingRise, front], 'retrofit-supports');
  for (const side of [-1, 1]) {
    box(support, [.22, .07, .38], [side * (width / 2 - .04), .17, -.08], COLOR.steel);
    box(support, [.07, height + .05, .07], [side * (width / 2 - .04), height / 2 + .2, 0], COLOR.steel);
    for (const level of [.65, height]) {
      box(support, [.08, .05, .36], [side * (width / 2 - .04), level, -.16], COLOR.steel);
      cylinder(support, [side * (width / 2 - .04), level, .035], [side * (width / 2 - .04), level, .06], .018, '#58696f', 6);
    }
  }
  box(support, [width, .08, .15], [0, .43, 0], COLOR.steel);
  const pad = group(additions, [0, mountingRise, front], 'wet-pad-assembly');
  const padMaterial = surface('#81715a', 0, .93);
  box(pad, [width - .12, padHeight, .09], [0, padCenter, -.015], padMaterial, .006);
  const ribMaterial = surface('#ad9472', 0, .88);
  corrugatedMedia(pad, width - .14, padHeight - .045, padCenter, ribMaterial);
  for (const side of [-1, 1]) box(pad, [.055, padHeight + .1, .17], [side * (width / 2 - .05), padCenter, 0], COLOR.steel);
  for (const level of [.51, .6 + padHeight]) box(pad, [width, .065, .18], [0, level, 0], COLOR.steel);
  box(pad, [width + .09, .035, .3], [0, .4, .035], COLOR.steel);
  box(pad, [width + .09, .14, .025], [0, .45, .185], COLOR.steel);
  for (const side of [-1, 1]) box(pad, [.025, .14, .3], [side * (width / 2 + .035), .45, .035], COLOR.steel);
  const surfaceWater = box(pad, [width, .018, .24], [0, .44, .035], new THREE.MeshStandardMaterial({ color: '#65c4c8', roughness: .22, transparent: true, opacity: .68 }));
  cylinder(pad, [-width / 2 + .08, height + .29, .12], [width / 2 - .08, height + .29, .12], .026, COLOR.supply);
  wetPadDetails(support, pad, width, height, padHeight, padCenter, front);
  const droplets = Array.from({ length: 20 }, (_, dropIndex) => {
    const column = dropIndex % 5, phase = Math.floor(dropIndex / 5) / 4;
    const particle = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 5), new THREE.MeshBasicMaterial({ color: '#72d4d7', transparent: true, opacity: .75 }));
    pad.add(particle);
    return { particle, column, phase };
  });
  const station = group(additions, [width / 2 + .62, 0, .48], 'circulating-water-station');
  box(station, [1.02, .08, 1.5], [0, .08, .24], '#adbcc0');
  const tank = group(station, [0, .12, -.21], 'water-tank');
  const tankBody = box(tank, [.67, .64, .57], [0, .32, 0], surface('#8d9b9e', 1, .46));
  const tankLid = box(tank, [.7, .04, .6], [0, .66, 0], COLOR.steel);
  cylinder(tank, [0, .68, 0], [0, .72, 0], .14);
  box(tank, [.055, .43, .025], [.2, .33, .3], '#385465');
  const levelWater = box(tank, [.033, .36, .012], [.2, .32, .32], '#65c4c8', 0);
  tankDetails(station, tank);
  const pump = product(station, 'pump', [0, .31, .66], [.69, .38, .38], ready);
  const waterRoutes = group(station, [0, 0, 0], 'evaporative-water-piping');
  const connectPump = pump.userData.ready.then(() => {
    pump.userData.assetModel.updateMatrix();
    const ports = Object.fromEntries(Object.entries(PUMP_PORTS).map(([name, point]) => [name, new THREE.Vector3(...point).applyMatrix4(pump.userData.assetModel.matrix).add(pump.position)]));
    pipe(waterRoutes, [[.335, .28, -.2], [.46, .28, -.2], [.46, ports.inlet.y, -.2], [.46, ports.inlet.y, ports.inlet.z], ports.inlet.toArray()], .027, COLOR.supply);
    pipe(waterRoutes, [ports.outlet.toArray(), [ports.outlet.x, .64, ports.outlet.z], [ports.outlet.x, .64, .36], [-.66, .64, .36], [-.66, .64, .66]], .027, COLOR.supply);
    const instrumentation = dischargeDetails(waterRoutes, [-.35, .64, .36]);
    station.userData.pumpPorts = { inlet: ports.inlet.toArray(), outlet: ports.outlet.toArray() };
    return instrumentation.userData.ready;
  });
  ready.push(connectPump);
  const feed = pipe(additions, [[width / 2 - .04, .64, 1.14], [width / 2 + .62, .64, 1.14], [width / 2 + .62, height + .29 + mountingRise, 1.14], [width / 2 + .62, height + .29 + mountingRise, front + .12], [width / 2 - .08, height + .29 + mountingRise, front + .12]], .027, COLOR.supply, 'water-feed');
  // Return on the left side of the tank, clear of the feed riser and pump.
  // The inlet remains above normal water level and below the tank lid.
  const recoveryPoints = [[width / 2 - .02, .43 + mountingRise, front], [width / 2 + .18, .91, front], [width / 2 + .18, .84, .27], [width / 2 + .30, .74, .27]];
  const recovery = pipe(additions, recoveryPoints, .035, COLOR.recovery, 'water-recovery');
  cylinder(tank, [-.38, .62, 0], [-.30, .62, 0], .048, COLOR.steel, 12);
  const recoveryFlow = flow(additions, recoveryPoints, '#dfc8ff', 5);
  const safety = group(additions, [0, 0, 0], 'filter-valve-and-sensors');
  const branchValve = valve(safety, [width / 2 + .62, 1.08, 1.14], ready);
  const filter = detailPart(safety, 'YStrainer', { position: [width / 2 + .18, .64, 1.14], scale: .65 });
  ready.push(filter.userData.ready);
  const levelSensor = group(safety, [width / 2 + .955, .55, .27], 'tank-float-level-switch');
  cylinder(levelSensor, [-.055, 0, 0], [.045, 0, 0], .026, COLOR.steel, 6);
  box(levelSensor, [.055, .07, .07], [.065, 0, 0], '#6b7f83', .008);
  const floatArm = group(levelSensor, [-.045, 0, 0], 'float-switch-arm');
  cylinder(floatArm, [0, 0, 0], [-.22, -.025, 0], .009, COLOR.steel, 12);
  const floatBall = new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 16), surface('#c5d2cf', .8, .35));
  floatBall.name = 'level-detection-float';
  floatBall.position.set(-.24, -.025, 0);
  floatBall.castShadow = true;
  floatArm.add(floatBall);
  const levelTag = exhibit.tag(levelSensor, '浮球液位 · 通用结构', [0, .22, .13], 'tag tag-dim tag-lib');
  const weather = group(safety, [width / 2 + .26, height + .62 + mountingRise, front + .12], 'outdoor-temperature-humidity-mount');
  product(weather, '室外温湿度传感器', [0, 0, .045], [.34, .43, .21], ready);
  box(weather, [.4, .02, .27], [0, .27, .04], '#e8eeeb', .004);
  box(weather, [.035, .24, .05], [0, -.29, -.024], COLOR.steel, .003);
  box(weather, [.25, .035, .08], [-.09, -.39, -.024], COLOR.steel, .003);
  fasteners(weather, [[-.18, -.369, -.024], [-.055, -.369, -.024]], 'y', .01);
  const fieldCables = group(additions, [0, 0, 0], 'weather-level-valve-field-cables');
  const junction = [width / 2 + .85, .51, .5];
  box(safety, [.17, .21, .095], junction, '#a7b4b3', .012);
  fasteners(safety, [-1, 1].flatMap(horizontal => [-1, 1].map(vertical => [junction[0] + horizontal * .062, junction[1] + vertical * .077, junction[2] + .054])), 'z', .006);
  pipe(fieldCables, [[width / 2 + .35, height + .385 + mountingRise, front + .135], [width / 2 + .35, height + .34 + mountingRise, front + .135], [width / 2 + .02, height + .34 + mountingRise, front + .135], [width / 2 + .02, .7, front + .135], [junction[0], .7, front + .135], [junction[0], .7, junction[2]], [junction[0], .615, junction[2]]], .009, '#4d6062');
  pipe(fieldCables, [[width / 2 + 1.05, .55, .27], [width / 2 + 1.05, .51, .27], [width / 2 + 1.05, .51, .48], [junction[0] + .08, .51, .48]], .007, '#4d6062');
  pipe(fieldCables, [[width / 2 + .62, 1.141, 1.285], [width / 2 + .88, 1.141, 1.285], [width / 2 + .88, .62, 1.285], [junction[0], .62, junction[2]]], .008, '#4d6062');
  const intake = flow(root, [[-.3, height * .54 + mountingRise, front + 1.35], [-.3, height * .54 + mountingRise, front + .16]], COLOR.hot, 7);
  const cooled = flow(root, [[-.3, height * .54 + mountingRise, front + .13], [-.3, height * .54 + mountingRise, depth / 2 - .1]], COLOR.cool, 5);
  const discharge = flow(root, [[width * .23, height + .66 + mountingRise, 0], [width * .23, height + 1.5 + mountingRise, 0]], COLOR.hot, 5);
  const waterFlow = flow(additions, [[width / 2 + .62, .66, 1.14], [width / 2 + .62, height + .29 + mountingRise, 1.14], [width / 2 + .62, height + .29 + mountingRise, front + .12], [0, height + .29 + mountingRise, front + .12]], '#a6f3fa', 9);
  const waterTag = exhibit.tag(root, '蓝：泵供水 · 紫：下坡重力回水', [width / 2 + .57, .12, front + .48], 'tag tag-dim tag-lib');
  return { root, original, name, connectionTag, width, height, depth, mountingRise, front, padHeight, padCenter, additions, support, pad, padMaterial, ribMaterial, surfaceWater, droplets, station, tank, tankBody, tankLid, pump, levelWater, levelSensor, floatArm, levelTag, filter, safety, branchValve, feed, recovery, recoveryFlow, weather, fieldCables, intake, cooled, discharge, waterFlow, waterTag, rotors };
}

function interfaceModule(parent, position, dimensions, name) {
  const root = group(parent, position, name);
  box(root, dimensions, [0, 0, 0], '#687a7f', .009);
  for (const side of [-1, 1]) {
    box(root, [dimensions[0] * .8, .04, .05], [0, side * dimensions[1] * .48, dimensions[2] * .43], '#88a79e', .003);
    for (let index = 0; index < 4; index++) cylinder(root, [(index - 1.5) * dimensions[0] * .18, side * dimensions[1] * .48, dimensions[2] * .6], [(index - 1.5) * dimensions[0] * .18, side * dimensions[1] * .48, dimensions[2] * .65], .007, '#bfc6c1', 10);
  }
  root.userData.interfaceUnverified = true;
  root.userData.ready = Promise.resolve(root);
  return root;
}

function cabinet(exhibit, parent, position, isNew, ready, kind) {
  const root = group(parent, position, isNew ? 'new-adjacent-cabinet' : 'existing-control-cabinet');
  const enclosureFinish = isNew ? surface(COLOR.body) : oldCabinetMaterial();
  if (!isNew) markOriginalCabinet({ g: root });
  box(root, [1.25, .12, .72], [0, .06, 0], '#a4b2b7');
  const shell = group(root);
  box(shell, [1.16, 2.33, .045], [0, 1.285, -.23], enclosureFinish);
  for (const side of [-1, 1]) box(shell, [.045, 2.37, .48], [side * .6, 1.295, 0], enclosureFinish);
  box(shell, [1.25, .06, .52], [0, 2.49, 0], enclosureFinish);
  box(shell, [1.2, .04, .5], [0, .12, 0], enclosureFinish);
  box(shell, [1.36, .05, .66], [0, 2.56, .02], COLOR.steel);
  const inside = group(root, [0, .15, -.19]);
  for (const side of [-1, 1]) cabinetDuct(inside, [.07, 2.18, .09], [side * .5, 1.16, .065]);
  for (const height of [.44, .92, 1.3, 1.58, 2.16]) cabinetDuct(inside, [.94, .055, .09], [0, height, .065]);
  const originalDevices = group(inside);
  const protection = [];
  for (let breakerIndex = 0; breakerIndex < 4; breakerIndex++) {
    const breaker = detailPart(originalDevices, 'MiniatureBreaker', { position: [-.35 + breakerIndex * .105, 1.42, .045], scale: 1.7 });
    ready.push(breaker.userData.ready);
    protection.push(breaker);
  }
  const contactor = detailPart(originalDevices, 'Contactor', { position: [.26, 1.42, .045], scale: 1.7 });
  const terminals = detailPart(originalDevices, 'TerminalStrip', { position: [0, .27, .045], scale: 2.35 });
  ready.push(contactor.userData.ready, terminals.userData.ready);
  const rails = group(inside, [0, 0, 0], 'new-din-rails');
  for (const height of [.72, 1.1]) {
    box(rails, [.9, .05, .018], [0, height, .055], COLOR.steel, .002);
    for (const edge of [-1, 1]) box(rails, [.9, .008, .027], [0, height + edge * .023, .07], '#bac4c7', .001);
    for (const horizontal of [-.39, .39]) cylinder(rails, [horizontal, height, .065], [horizontal, height, .09], .012, '#5f6a70', 6);
  }
  const devices = group(inside, [0, 0, 0], 'proposed-control-arrangement');
  const gateway = kind === 'vrf' ? product(devices, 'A02FG', [.17, 1.13, .17], [.48, .28, .17], ready) : interfaceModule(devices, [.17, 1.13, .17], [.4, .25, .14], 'unselected-heatpump-interface');
  const controller = product(devices, 'FQ11', [-.25, 1.12, .13], [.29, .26, .15], ready);
  const outputs = product(devices, 'FQ23', [.02, .72, .14], [.25, .25, .15], ready);
  const inputs = product(devices, 'FQ22', [.33, .72, .14], [.23, .25, .15], ready);
  outputs.userData.upstream = inputs.userData.upstream = 'FQ11';
  const services = cabinetServiceRow(devices, { position: [0, 1.96, .04], width: .84 });
  ready.push(services.userData.ready);
  const supply = group(devices, [-.27, .72, .13], '24v-din-supply');
  const supplyPart = detailPart(supply, 'DINPowerSupply', { position: [0, 0, -.07], scale: 1.8 });
  ready.push(supplyPart.userData.ready);
  const deviceLabels = group(inside);
  exhibit.tag(deviceLabels, 'FQ11 · 本地 / 上云', [-.25, .95, .19], 'tag tag-dim tag-lib');
  exhibit.tag(deviceLabels, kind === 'vrf' ? 'A02FG · 用户指定' : '机组接口 · 待选型', [.17, .95, .24], 'tag tag-dim tag-lib');
  exhibit.tag(deviceLabels, '24V', [-.28, .53, .2], 'tag tag-dim tag-lib');
  exhibit.tag(deviceLabels, 'FQ23 · 泵阀执行', [.02, .53, .21], 'tag tag-dim tag-lib');
  exhibit.tag(deviceLabels, 'FQ22 · 状态采集', [.33, .53, .21], 'tag tag-dim tag-lib');
  const wires = group(inside, [0, 0, 0], 'cabinet-wiring');
  const wiring = [];
  wiring.push(cabinetBus(wires, cabinetRoute([-.27, 1.84, .15], [-.25, 1.2, .15], {
    side: .5, fromY: 1.80, toY: 1.3, depth: .06,
  })));
  wiring.push(cabinetBus(wires, cabinetRoute([.33, .84, .15], [-.25, 1.02, .15], {
    side: .49, fromY: .92, toY: .92, depth: .06,
  })));
  ready.push(Promise.all([gateway.userData.ready, controller.userData.ready, outputs.userData.ready]).then(() => {
    const terminal = (device, point, multiplier = 1) => {
      const model = device.userData.assetModel;
      model.updateMatrix();
      return new THREE.Vector3(...point).multiplyScalar(multiplier).applyMatrix4(model.matrix).add(device.position).toArray();
    };
    const controllerPower = terminal(controller, [0, .134, .029], 1000);
    const controllerSignal = terminal(controller, [0, .017, .022], 1000);
    const interfacePort = (device, offset) => device.position.clone().add(new THREE.Vector3(...offset)).toArray();
    const gatewayPower = kind === 'vrf' ? terminal(gateway, [.364, .507, .214]) : interfacePort(gateway, [.072, .12, .085]);
    const gatewaySignal = kind === 'vrf' ? terminal(gateway, [-.603, -.515, .235]) : interfacePort(gateway, [-.072, -.12, .085]);
    const outputSignal = interfacePort(outputs, [-.0675, .12, .095]);
    const outputFirst = interfacePort(outputs, [-.0225, -.12, .095]);
    const outputSecond = interfacePort(outputs, [.0225, -.12, .095]);
    const detailedTerminal = (part, point, offset = new THREE.Vector3()) => {
      part.updateMatrix();
      return new THREE.Vector3(...point).applyMatrix4(part.matrix).add(offset).toArray();
    };
    const supplyPositive = detailedTerminal(supplyPart, [.015, .045, .018], supply.position);
    const supplyNegative = detailedTerminal(supplyPart, [-.015, .045, .018], supply.position);
    const supplyInput = detailedTerminal(supplyPart, [-.015, -.045, .018], supply.position);
    const firstTerminal = detailedTerminal(terminals, [.0756, .014, .0505]);
    const secondTerminal = detailedTerminal(terminals, [.0588, .014, .0505]);
    const breakerOutput = detailedTerminal(protection[0], [0, -.043, .025]);
    const pumpBreaker = detailedTerminal(protection[1], [0, -.043, .025]);
    const contactorInput = detailedTerminal(contactor, [0, .034, .059]);
    const contactorCoil = detailedTerminal(contactor, [0, -.034, .059]);
    const points = [
      cabinetRoute(supplyPositive, controllerPower, { side: -.5, fromY: .92, toY: 1.3, depth: .06 }),
      cabinetRoute(supplyNegative, gatewayPower, { side: -.49, fromY: .93, toY: 1.31, depth: .06 }),
      cabinetRoute(gatewaySignal, controllerSignal, { side: .5, fromY: .92, toY: .92, depth: .06 }),
      cabinetRoute(controllerSignal, outputSignal, { side: .49, fromY: .93, toY: .93, depth: .06 }),
      cabinetRoute(outputFirst, firstTerminal, { side: .5, fromY: .44, toY: .44, depth: .06 }),
      cabinetRoute(outputSecond, secondTerminal, { side: .49, fromY: .45, toY: .45, depth: .06 }),
      cabinetRoute(breakerOutput, supplyInput, { side: -.51, fromY: 1.3, toY: .44, depth: .06 }),
      cabinetRoute(pumpBreaker, contactorInput, { side: -.5, fromY: 1.31, toY: 1.58, depth: .06 }),
      cabinetRoute(firstTerminal, contactorCoil, { side: .51, fromY: .43, toY: 1.3, depth: .06 }),
    ];
    points.forEach((path, index) => wiring.push(cabinetBus(wires, path, ['#af655c', '#587d9c', '#548b86', '#548b86', '#a78a5e', '#548b86', '#52616c', '#52616c', '#a78a5e'][index], .003)));
  }));
  const door = group(root, [-.62, .13, .27], 'cabinet-door');
  box(door, [1.22, 2.35, .035], [.61, 1.175, 0], enclosureFinish);
  const meter = detailPart(door, 'DigitalMeter', { position: [.61, 1.1, -.069], scale: 1.6 });
  ready.push(meter.userData.ready);
  box(door, [.03, .19, .04], [1.11, .84, .035], '#475b63');
  cabinetConstruction(shell, inside, door, 2.35);
  exhibit.tag(door, isNew ? '飞奕 · 蒸发冷控制' : '原控制柜', [.61, 1.47, .04], 'tag tag-dim tag-lib');
  const title = exhibit.tag(root, isNew ? '并排新柜' : '原柜内加装', [0, 2.75, .02], 'tag tag-dim tag-lib');
  return { root, g: root, inside, door, shell, title, rails, originalDevices, devices, deviceLabels, gateway, controller, outputs, inputs, supply, services, wires, wiring, deviceParts: [controller, gateway, supply, outputs, inputs, services] };
}

function sling(parent) {
  const root = group(parent, [0, 0, 0], 'installation-sling');
  box(root, [1.1, .07, .075], [0, .65, 0], '#80939b');
  for (const side of [-1, 1]) cylinder(root, [side * .5, 0, 0], [side * .4, .65, 0], .014, '#cc9c4b', 8);
  cylinder(root, [-.4, .65, 0], [0, .98, 0], .012, '#cc9c4b', 8);
  cylinder(root, [.4, .65, 0], [0, .98, 0], .012, '#cc9c4b', 8);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 18, Math.PI * 1.5), surface('#607783', .6));
  hook.position.y = 1.03;
  root.add(hook);
  return root;
}

export function buildEvaporativeLibrary(exhibit, library) {
  const root = group(exhibit.world, [0, 0, 0], 'evaporative-scheme-library');
  const ready = [];
  const sets = ['heatpump', 'vrf'].map(kind => {
    const sceneRoot = group(root, [0, 0, 0], kind);
    const backdrop = group(sceneRoot, [0, 0, 0], 'quiet-roof-context');
    box(backdrop, [18, .16, 10], [2, -.12, -1.7], '#dce1e0');
    box(backdrop, [18, .3, .13], [2, .06, -6.7], '#c8d0cf');
    for (const horizontal of [-7, 11]) box(backdrop, [.13, .3, 10], [horizontal, .06, -1.7], '#c8d0cf');
    const units = Array.from({ length: 6 }, (_, index) => unit(exhibit, sceneRoot, kind, index, ready));
    const oldCabinet = cabinet(exhibit, sceneRoot, [-2.9, 0, -.3], false, ready, kind);
    const newCabinet = cabinet(exhibit, sceneRoot, [-4.4, 0, -.3], true, ready, kind);
    const newSpot = group(sceneRoot, [-4.4, .025, -.3], 'reserved-adjacent-cabinet-space');
    for (const side of [-1, 1]) {
      box(newSpot, [1.25, .014, .025], [0, 0, side * .37], '#7ba0ae', 0);
      box(newSpot, [.025, .014, .75], [side * .625, 0, 0], '#7ba0ae', 0);
    }
    const weatherTag = exhibit.tag(sceneRoot, '38 ℃ · 35% RH', [-.5, units[0].height + 1.3 + units[0].mountingRise, 1.5], 'tag tag-main tag-lib');
    const powerTag = exhibit.tag(sceneRoot, '估算：总计 100.0 kW', [0, .15, 2.55], 'tag tag-main tag-lib');
    const statusTag = exhibit.tag(sceneRoot, '高温空气直接进入冷凝器', [0, units[0].height + 1.66 + units[0].mountingRise, .15], 'tag tag-main tag-lib');
    const inletTag = exhibit.tag(sceneRoot, '进风', [-.5, 1 + units[0].mountingRise, units[0].front + .82], 'tag tag-dim tag-lib');
    const outletTag = exhibit.tag(sceneRoot, '顶部热风排出', [units[0].width * .23, units[0].height + 1.5 + units[0].mountingRise, 0], 'tag tag-dim tag-lib');
    const signalParent = group(sceneRoot, [0, 0, 0], 'ordered-control-signals');
    const signals = { old: [], new: [] };
    for (const [key, control] of [['old', oldCabinet], ['new', newCabinet]]) {
      const controlPoint = [control.root.position.x - .25, 1.27, -.01];
      const gatewayPoint = [control.root.position.x + .17, 1.28, .03];
      signals[key] = [
        flow(signalParent, [[units[0].width / 2 + .26, units[0].height + .65, units[0].front], [0, 3.6, .8], controlPoint], '#70b8a1', 7),
        flow(signalParent, [gatewayPoint, [gatewayPoint[0], 1.55, .25], [controlPoint[0], 1.55, .25], controlPoint], COLOR.signal, 5),
        flow(signalParent, [controlPoint, [-1.6, .45, .7], [units[0].width / 2 + .62, .45, 1.14]], COLOR.signal, 9),
      ];
    }
    const cabinetCopies = sceneCopies(sceneRoot, 'evaporative-control-cabinets', () => [oldCabinet.root, newCabinet.root]);
    return { kind, root: sceneRoot, backdrop, units, oldCabinet, newCabinet, newSpot, weatherTag, powerTag, statusTag, inletTag, outletTag, signalParent, signals, cabinetCopies };
  });
  const hand = createInstallerHand(root);
  const rig = sling(root);
  let current = sets[0], state = { stage: 1, way: 'old', qty: { outdoors: 2 } };
  const chosenCabinet = () => state.way === 'new' ? current.newCabinet : current.oldCabinet;
  const cameraBox = (objects, direction = [.65, .48, 1], padding = 1.12) => ({ box: bounds(...objects), dir: direction, pad: padding });
  const firstBox = () => new THREE.Box3(new THREE.Vector3(-1.8, .05, -1.5), new THREE.Vector3(current.units[0].width / 2 + 1.3, current.units[0].height + 1.9 + current.units[0].mountingRise, current.units[0].front + 1.2));
  const views = {
    overview: () => cameraBox([...current.units.filter((_, index) => index < (state.qty.outdoors ?? 2)).map(entry => entry.root), current.oldCabinet.root, ...current.cabinetCopies.copies.filter(copy => copy.holder.visible).map(copy => copy.holder)], [.7, .48, 1.15], 1.16),
    first: () => ({ box: firstBox(), dir: [.6, .35, 1], pad: 1.03 }),
    pad: () => ({ box: firstBox(), dir: [.46, .24, 1], pad: 1.02 }),
    water: () => cameraBox([current.units[0].station, current.units[0].safety, current.units[0].feed, current.units[0].recovery], [.65, .45, 1], 1.2),
    preset: () => cameraBox([current.units[0].original, current.oldCabinet.root, current.newSpot], [.55, .4, 1], 1.12),
    recommend: () => cameraBox([chosenCabinet().root], [.2, .2, 1], 1.26),
    cabinet: () => cameraBox([chosenCabinet().inside], [.12, .13, 1], 1.2),
    wiring: () => cameraBox([chosenCabinet().inside], [.11, .12, 1], 1.16),
    gateway: () => ({ box: bounds(chosenCabinet().gateway).expandByScalar(.13), dir: [.25, .16, 1], pad: 1.2 }),
    controller: () => ({ box: bounds(chosenCabinet().controller).expandByScalar(.12), dir: [.5, .18, 1], pad: 1.2 }),
    outputs: () => ({ box: bounds(chosenCabinet().outputs).expandByScalar(.13), dir: [.25, .16, 1], pad: 1.2 }),
    effect: () => views.overview(),
    quantity: () => views.overview(),
  };
  function phase(key, index = 0) {
    if ([3, 5, 6].includes(state.stage)) return key === 'commission' ? Number(state.stage === 5) : 1;
    if (state.stage !== 4) return 0;
    if (state.anim?.has(key)) return index ? smooth((state.progress - .65) / .35) : clamp(state.progress);
    return state.installed?.has(key) ? 1 : 0;
  }
  const updateTag = (tag, text) => { if (tag.element.innerHTML !== text) tag.element.innerHTML = text; };
  function apply(nextState) {
    state = nextState;
    current = sets[nextState.seq === 2 ? 1 : 0];
    sets.forEach(entry => { entry.root.visible = entry === current; });
    const count = state.qty.outdoors ?? 2;
    const installed = [3, 5, 6].includes(state.stage);
    const isInstallation = state.stage === 4;
    const closeCabinet = state.stage === 3 && (library.tourI ?? 0) > 0 || isInstallation && state.step >= 4 && state.step < 7;
    const effect = state.stage === 5;
    const effectTime = effect ? state.cloud?.operationTime ?? state.fxTime : isInstallation && state.anim?.has('commission') ? state.progress * 6.8 : 6.8;
    const example = effect || phase('commission') > 0 ? operatingExample(effectTime, effect && state.fxDone) : operatingExample(0);
    const seconds = effect ? state.fxTime : state.elapsed ?? 0;
    mute(current.backdrop, closeCabinet || isInstallation ? .28 : .8);
    current.units.forEach((equipment, index) => {
      equipment.root.visible = index < count;
      if (!equipment.root.visible) return;
      mute(equipment.original, closeCabinet ? .06 : isInstallation && index > 0 ? .2 : 1);
      mute(equipment.additions, closeCabinet ? .1 : isInstallation && index > 0 ? .24 : 1);
      equipment.name.visible = !closeCabinet && (!isInstallation || index === 0);
      equipment.connectionTag.visible = index === 0 && [1, 2].includes(state.stage);
      const supportPhase = phase('support', index), padPhase = phase('pad', index), stationPhase = phase('station', index), safetyPhase = phase('safety', index);
      movingPart(equipment.support, supportPhase, [0, .12, .58]);
      movingPart(equipment.pad, padPhase, [0, .38, .75]);
      movingPart(equipment.station, stationPhase, [0, .7, .2]);
      movingPart(equipment.safety, safetyPhase, [.35, .1, .45]);
      equipment.feed.visible = stationPhase > .7;
      equipment.recovery.visible = stationPhase > .7;
      for (const waterPipe of [equipment.feed, equipment.recovery]) waterPipe.geometry.setDrawRange(0, Math.floor(waterPipe.userData.indexCount * smooth((stationPhase - .7) / .3) / 3) * 3);
      equipment.waterTag.visible = index === 0 && (state.stage === 6 || isInstallation && state.step >= 2 && state.step <= 3);
      const active = example.permit && phase('commission') > 0;
      equipment.fieldCables.visible = phase('wires', index) > .8;
      equipment.padMaterial.color.set('#81715a').lerp(new THREE.Color('#5a6452'), example.wetness);
      equipment.ribMaterial.color.set('#ad9472').lerp(new THREE.Color('#89987b'), example.wetness);
      equipment.ribMaterial.roughness = .88 - example.wetness * .24;
      equipment.surfaceWater.visible = active;
      equipment.levelWater.scale.y = example.lowWater ? .12 : .9;
      equipment.floatArm.rotation.z = example.lowWater ? 1.1 : .1;
      const inspectFloat = index === 0 && isInstallation && state.anim.has('safety');
      for (const shell of [equipment.tankBody, equipment.tankLid]) {
        shell.material.transparent = inspectFloat;
        shell.material.opacity = inspectFloat ? .15 : 1;
        shell.material.depthWrite = !inspectFloat;
      }
      equipment.levelTag.visible = inspectFloat;
      equipment.branchValve.pointer.rotation.z = active ? 0 : Math.PI / 2;
      equipment.droplets.forEach(({ particle, column, phase: dropPhase }) => {
        particle.visible = active;
        particle.position.set(-equipment.width * .37 + column * equipment.width * .185, .57 + (1 - (seconds * .5 + dropPhase) % 1) * equipment.padHeight, .1);
      });
      const showAir = !closeCabinet && (!isInstallation || state.step === 7);
      equipment.intake.update(seconds, showAir);
      equipment.cooled.update(seconds, showAir && active);
      equipment.discharge.update(seconds, showAir);
      equipment.waterFlow.update(seconds, active && showAir, .43);
      equipment.recoveryFlow.update(seconds, active && showAir, .22);
      equipment.rotors.forEach(rotor => { rotor.rotation.y = seconds * 5.2; });
    });
    const selected = chosenCabinet();
    const railPhase = phase('rails'), devicePhase = phase('products'), wirePhase = phase('wires');
    current.oldCabinet.root.visible = true;
    current.newCabinet.root.visible = state.way === 'new' && (installed || phase('cabinet') > 0);
    current.newSpot.visible = state.way === 'new' && state.stage === 2;
    movingPart(current.newCabinet.root, current.newCabinet.root.visible ? (state.stage === 4 ? phase('cabinet') : 1) : 0, [0, .65, .18]);
    for (const control of [current.oldCabinet, current.newCabinet]) {
      const active = control === selected;
      control.originalDevices.visible = !active || !control.root.name.startsWith('new') || railPhase > .5;
      control.rails.visible = active && railPhase > 0;
      movingPart(control.rails, active ? railPhase : 0, [0, .06, .3]);
      control.devices.visible = active && devicePhase > 0;
      control.deviceLabels.visible = active && devicePhase >= .999 && (closeCabinet || state.stage === 6);
      control.wires.visible = active && wirePhase > 0;
      control.wiring.forEach((wire, index) => {
        const completion = smooth(wirePhase * control.wiring.length - index);
        wire.geometry.setDrawRange(0, Math.floor(wire.userData.indexCount * completion / 3) * 3);
      });
      control.deviceParts.forEach((device, index) => {
        const completion = clamp(devicePhase * control.deviceParts.length - index);
        movingPart(device, active ? completion : 0, [0, .07, .37]);
        device.rotation.x = -.16 * (1 - smooth(completion));
      });
      const open = active && (closeCabinet || state.stage === 2 && state.way !== 'new');
      control.door.rotation.y = open ? -Math.PI * .64 : 0;
      control.title.visible = state.stage === 2 || state.stage === 6;
      mute(control.root, !active && (closeCabinet || isInstallation) ? .07 : 1);
    }
    hand.root.visible = false;
    rig.visible = false;
    if (isInstallation && state.progress < 1 && state.anim?.size) {
      const first = current.units[0];
      let anchor = null, gesture = 'grasp';
      if (state.anim.has('support')) anchor = first.support.localToWorld(new THREE.Vector3(first.width / 2 - .04, .65, .05));
      if (state.anim.has('pad') || state.anim.has('station')) {
        const isPad = state.anim.has('pad');
        const object = isPad ? first.pad : first.station;
        anchor = object.localToWorld(new THREE.Vector3(isPad ? first.width / 2 - .05 : .3, isPad ? first.padCenter : .5, isPad ? .11 : -.18));
        const rigAnchor = object.localToWorld(new THREE.Vector3(0, isPad ? first.height + .34 : .81, 0));
        root.worldToLocal(rigAnchor);
        rig.position.copy(rigAnchor);
        rig.scale.set(isPad ? first.width * .8 : .65, .85, .85);
        rig.visible = state.progress < .9;
      }
      if (state.anim.has('safety')) anchor = first.safety.localToWorld(new THREE.Vector3(first.width / 2 + .62, 1.1, 1.29));
      if (state.anim.has('rails')) { anchor = selected.rails.localToWorld(new THREE.Vector3(.38, 1.1, .09)); gesture = 'tool'; }
      if (state.anim.has('products')) {
        const activeIndex = Math.min(selected.deviceParts.length - 1, Math.floor(state.progress * selected.deviceParts.length));
        anchor = selected.deviceParts[activeIndex].localToWorld(new THREE.Vector3(.02, 0, .1));
      }
      if (state.anim.has('wires')) {
        const wireIndex = Math.min(selected.wiring.length - 1, Math.floor(state.progress * selected.wiring.length));
        const wire = selected.wiring[wireIndex];
        anchor = wire.localToWorld(wire.userData.path.getPointAt(clamp(state.progress * selected.wiring.length - wireIndex)));
        gesture = 'pinch';
      }
      if (anchor) {
        root.worldToLocal(anchor);
        hand.root.visible = true;
        hand.root.rotation.set(0, -.12, -.14);
        hand.root.scale.setScalar(closeCabinet ? .42 : .72);
        hand.pose(.86, gesture);
        hand.setOpacity(smooth(state.progress / .08) * (1 - smooth((state.progress - .9) / .1)));
        hand.placeAt(anchor);
      }
    }
    current.weatherTag.visible = effect;
    current.powerTag.visible = effect || state.stage === 1;
    current.statusTag.visible = effect || state.stage === 1 || isInstallation && state.anim?.has('commission');
    current.inletTag.visible = !closeCabinet && [1, 5].includes(state.stage);
    current.outletTag.visible = !closeCabinet && [1, 5].includes(state.stage);
    updateTag(current.weatherTag, `${example.temperature} ℃ · ${example.humidity}% RH · 水位 ${example.water}%`);
    updateTag(current.powerTag, effect ? `单台估算：主机 ${example.compressor.toFixed(1)} + 泵 ${example.pump.toFixed(1)} = ${example.total.toFixed(1)} kW` : '单台估算基准：主机 100.0 kW');
    updateTag(current.statusTag, state.stage === 1 ? '高温进风 → 冷凝器 → 顶部排热' : example.status);
    updateTag(current.inletTag, example.permit ? `进风预冷：${example.temperature} → ${example.intake.toFixed(1)} ℃（示意）` : '进风：环境空气');
    current.signalParent.visible = !state.cloud;
    for (const [key, signals] of Object.entries(current.signals)) signals.forEach((signal, index) => {
      const active = effect && key === (state.way === 'new' ? 'new' : 'old') && (index === 0 ? effectTime < .85 : index === 1 ? effectTime >= .85 && effectTime < 1.4 : effectTime >= 1.4 && effectTime < 1.95);
      signal.update(effectTime, active, .8);
    });
    current.cabinetCopies.update((state.qty.cabinets ?? 1) - 1, index => [0, 0, -index * 1.6]);
    root.userData.validation = { seq: state.seq, stage: state.stage, visibleUnits: count, cabinets: state.qty.cabinets ?? 1, gateway: selected.gateway.userData.actualModel, controller: selected.controller.userData.actualModel, permit: example.permit, humidity: example.humidity, water: example.water, pumpPower: example.pump, totalPower: example.total, intake: example.intake };
  }
  const focusProduct = view => () => {
    if (window.__lib?.S.stage !== 3) window.__lib?.setStage(3);
    window.__lib?.tourGo(1);
    if (window.__lib) window.__lib.S.tour.auto = false;
    return view;
  };
  const cloudAnchors = () => ({ sensor: current.units[0].weather, gateway: chosenCabinet().controller, controller: chosenCabinet().outputs, equipment: current.units[0].pump });
  return { root, views, doors: {}, ready: Promise.all(ready), apply, sets, hand, rig, library, cloudAnchors,
    productViews: { 'A02S/F/EG': focusProduct('gateway'), A02FG: focusProduct('gateway'), FQ11: focusProduct('controller'), FQ22: focusProduct('cabinet'), FQ23: focusProduct('outputs'), '电表': focusProduct('cabinet'), '空开与回路保护': focusProduct('cabinet'), '24V 控制电源': focusProduct('cabinet'), '继电器与接线端子': focusProduct('cabinet'), '采集与执行接口模块': focusProduct('outputs'), '风冷热泵通信接口': focusProduct('gateway'),
      '湿帘与布水组件': 'pad', '循环水泵': 'water', '循环水箱': 'water', '电动阀': 'water', '浮球液位检测': 'water', '室外温湿度传感器': 'first', 'Y 型过滤器': 'water', '压力表': 'water', '电源与柜内保护': focusProduct('cabinet') } };
}
