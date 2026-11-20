import * as THREE from 'three';
import { coolingTower, box, cyl, mat, M } from './kit/equipment.js';
import { publicProduct, productReady } from './kit/public-products.js';
import { createInstallerHand } from './a8-installation-hand.js';
import { detailPart } from './realism-assets.js';
import { cabinetEnvelope } from '../../src/cabinet-layout.js';
import { sceneCopies } from '../../src/scene-copies.js';
import { towerStaging } from '../../data/tower-staging.js';
import { cabinetCableCurve, cabinetRoute } from '../../src/cabinet-wiring.js';
import { cabinetServiceRow, catalogCabinetPart, cabinetBus, oldCabinetMaterial, markOriginalCabinet } from '../../src/retrofit-cabinet.js';
import { detailedPipe, flangeJoint, manualIsolation, pipeCurve, pipeSupport, refineCabinet, refineCoolingTower, refineProbeMount, refineTowerPlumbing, refineWeatherMount } from './tower-realism.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const bounded = clamp(value); return bounded * bounded * (3 - 2 * bounded); };
const point = coordinates => new THREE.Vector3(...coordinates);
const cold = '#1fb5a8';
const warm = '#7a5af0';
const green = '#35a96c';
const orange = '#e9a23b';

function group(parent, name, position = [0, 0, 0]) {
  const object = new THREE.Group();
  object.name = name;
  object.position.set(...position);
  parent.add(object);
  return object;
}

function between(parent, start, end, radius, material) {
  const first = point(start), last = point(end);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 16), material);
  mesh.position.copy(first).lerp(last, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), last.clone().sub(first).normalize());
  mesh.scale.y = first.distanceTo(last);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function conduit(parent, coordinates, radius, color) {
  return detailedPipe(parent, coordinates, radius, color);
}

function waterDirection(parent, coordinates, color, radius = .065) {
  const holder = group(parent, 'water-flow-direction');
  const curve = pipeCurve(coordinates, radius);
  const length = curve.getLength();
  const geometry = new THREE.ConeGeometry(.026, .1, 8);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false, depthTest: false, toneMapped: false });
  const markers = Array.from({ length: Math.max(1, Math.min(12, Math.ceil(length / 1.05))) }, () => { const marker = new THREE.Mesh(geometry, material); marker.renderOrder = 2; holder.add(marker); return marker; });
  return { holder, update(time, running) {
    holder.visible = running;
    markers.forEach((marker, index) => {
      const progress = .04 + .92 * ((index / markers.length + time * .42 / length) % 1);
      marker.position.copy(curve.getPointAt(progress));
      marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(progress));
    });
  } };
}

function faceLabel(parent, text, position, width = .27, height = .065, foreground = '#2d4260', background = '#f5f6f4') {
  const canvas = document.createElement('canvas');
  canvas.width = width < .1 ? 256 : 720;
  canvas.height = Math.round(canvas.width * height / width);
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let previous;
  const draw = content => {
    if (content === previous) return;
    previous = content;
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = foreground;
    context.font = `600 ${Math.round(canvas.height * .53)}px "Microsoft YaHei", sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(content, canvas.width / 2, canvas.height / 2, canvas.width * .95);
    texture.needsUpdate = true;
  };
  draw(text);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.userData.setText = draw;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function wire(parent, coordinates, color = green, radius = .004, routed = false) {
  const makeCurve = points => routed ? cabinetCableCurve(points, .009) : new THREE.CatmullRomCurve3(points.map(point), false, 'centripetal');
  let curve = makeCurve(coordinates);
  let geometry = new THREE.TubeGeometry(curve, 100, radius, 6, false);
  const mesh = new THREE.Mesh(geometry, mat(color, { rough: .62 }));
  mesh.name = 'terminated-signal-cable';
  mesh.userData.cabinetCable = routed;
  mesh.userData.route = coordinates;
  parent.add(mesh);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(radius * 2.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#b0f5c7', toneMapped: false }));
  parent.add(dot);
  dot.visible = false;
  return {
    mesh, get curve() { return curve; },
    route(points) {
      curve = makeCurve(points);
      mesh.userData.route = points;
      geometry.dispose();
      geometry = new THREE.TubeGeometry(curve, 100, radius, 6, false);
      mesh.geometry = geometry;
    },
    set(amount) { mesh.visible = amount > 0; geometry.setDrawRange(0, Math.floor(geometry.index.count * clamp(amount) / 6) * 6); },
    pulse(amount) { dot.visible = amount != null && amount >= 0 && amount <= 1; if (dot.visible) dot.position.copy(curve.getPointAt(amount)); },
  };
}

function signal(parent, color) {
  const geometry = new THREE.BufferGeometry();
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: .32, depthWrite: false }));
  const dots = Array.from({ length: 2 }, () => new THREE.Mesh(new THREE.SphereGeometry(.027, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false, toneMapped: false })));
  const holder = group(parent, 'sequenced-control-signal');
  holder.add(line, ...dots);
  holder.visible = false;
  let previous = '';
  let curve;
  return (from, to, amount) => {
    holder.visible = amount != null && amount >= 0 && amount <= 1;
    if (!holder.visible) return;
    const signature = [...from, ...to].join(',');
    if (signature !== previous) {
      const start = point(from), finish = point(to);
      const midpoint = start.clone().lerp(finish, .5);
      midpoint.y = Math.max(start.y, finish.y) + .32;
      curve = new THREE.QuadraticBezierCurve3(start, midpoint, finish);
      geometry.setFromPoints(curve.getPoints(48));
      previous = signature;
    }
    const fade = smooth(amount / .12) * smooth((1 - amount) / .16);
    line.material.opacity = .26 * fade;
    dots.forEach((dot, index) => {
      const travel = clamp(amount * 1.12 - index * .12);
      dot.position.copy(curve.getPoint(travel));
      dot.material.opacity = fade * .88;
    });
  };
}

function icon(parent, headline, detail, position, width, tint = '#15599d') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 240;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.strokeStyle = '#d9e3ec';
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(4, 4, 760, 232, 28);
  context.fill();
  context.stroke();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = tint;
  context.font = '600 56px "Microsoft YaHei", sans-serif';
  context.fillText(headline, 384, 83, 700);
  context.fillStyle = '#66768a';
  context.font = '34px "Microsoft YaHei", sans-serif';
  context.fillText(detail, 384, 165, 700);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sprite.position.set(...position);
  sprite.scale.set(width, width * 240 / 768, 1);
  sprite.renderOrder = 10;
  parent.add(sprite);
  return sprite;
}

function cloudIcon(parent, position) {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 360;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 35, 0, 320);
  gradient.addColorStop(0, '#5aa8ff');
  gradient.addColorStop(1, '#0151a4');
  context.fillStyle = gradient;
  context.beginPath();
  for (const [horizontal, vertical, radius] of [[180, 208, 86], [288, 144, 108], [408, 187, 90]]) {
    context.moveTo(horizontal + radius, vertical);
    context.arc(horizontal, vertical, radius, 0, Math.PI * 2);
  }
  context.roundRect(96, 180, 408, 122, 61);
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = '600 54px "Microsoft YaHei", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('飞奕云平台', 300, 242);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sprite.position.set(...position);
  sprite.scale.set(1.7, 1.02, 1);
  sprite.renderOrder = 10;
  parent.add(sprite);
  return sprite;
}

function returnProbe(parent, index, ready) {
  const position = [-.3, .317, 1.35];
  const base = group(parent, `return-water-system-${index + 1}`, position);
  if (index) faceLabel(base, `系统 ${index + 1}`, [0, -.18, .08], .42, .1);
  cyl(base, .038, .1, [0, .073, 0], M.steel, { segments: 20 });
  const collar = cyl(base, .053, .042, [0, .13, 0], mat('#a5a9a8', { metal: 1, rough: .3 }), { segments: 6 });
  refineProbeMount(base);
  const sensor = group(base, 'inserted-return-temperature-probe', [0, .12, 0]);
  sensor.userData.equipmentName = '出塔水温探头';
  const model = detailPart(sensor, 'PipeTemperatureProbe', { position: [0, -.035, 0] });
  ready.push(model.userData.ready);
  cyl(base, .025, .04, [0, .165, 0], mat('#b6c1c2', { metal: 1, rough: .34 }), { segments: 20 });
  const lead = wire(base, [[.067, .235, .006], [.13, .22, .006], [.15, .12, 0], [.15, -.1, -.02]], '#5b6770', .003);
  return { base, sensor, collar, lead };
}

export function buildTowerLibrary(X, LIB) {
  const root = group(X.world, 'tower-plan-library');
  root.userData.lib = true;
  const background = group(root, 'existing-rooftop');
  const roofMaterial = mat('#e1e5e5', { rough: .94 });
  const ghost = new THREE.MeshBasicMaterial({ color: '#d9e0e7', transparent: true, opacity: .14, depthWrite: false });
  const deck = box(background, [1, .2, 7.7], [0, -.13, -.25], roofMaterial);
  const parapet = box(background, [1, .35, .12], [0, .12, -4.05], mat('#cdd5d7'));
  const farEdge = box(background, [.12, .35, 7.7], [0, .12, -.25], mat('#cdd5d7'));
  const rightEdge = box(background, [.12, .35, 7.7], [5.15, .12, -.25], mat('#cdd5d7'));
  const originalCabinet = X.cabinet({ parent: root, at: [1.85, .35, 1.82], w: 1.7, h: 2.35, d: .48, stand: .35, plate: ['冷却塔风机', '原有控制柜'], name: '原有风机控制柜', fly: true, logo: false, shell: oldCabinetMaterial(), doorMat: oldCabinetMaterial() });
  markOriginalCabinet(originalCabinet);
  const addedCabinet = X.cabinet({ parent: root, at: [3.74, .35, 1.82], w: 1.7, h: 2.35, d: .48, stand: .35, plate: ['飞奕控制', '新增控制箱'], name: '原柜旁新增控制箱', fly: true });
  originalCabinet.g.name = 'retained-original-protection-cabinet';
  addedCabinet.g.name = 'adjacent-added-control-cabinet';
  originalCabinet.tag.userData.hidden = true;
  addedCabinet.tag.userData.hidden = true;
  const sizeOriginal = cabinetEnvelope(originalCabinet), sizeAdded = cabinetEnvelope(addedCabinet);
  const electrical = group(originalCabinet.inside, 'retained-breakers-contactors-and-drives');
  const protections = [], drives = [], contactors = [], ready = [];
  for (let index = 0; index < 8; index++) {
    const horizontal = -.59 + index % 4 * .38;
    const elevation = index < 4 ? 1.65 : 1.31;
    const protection = group(electrical, `retained-fan-protection-${index + 1}`, [horizontal, elevation, .055]);
    const breaker = detailPart(protection, 'MiniatureBreaker', { scale: 1.25 });
    ready.push(breaker.userData.ready);
    faceLabel(protection, `QF${index + 1}`, [0, .028, .081], .055, .015);
    protections.push(protection);
    const contactor = group(electrical, `retained-contactor-${index + 1}`, [horizontal, elevation - .19, .05]);
    const contactorModel = detailPart(contactor, 'Contactor', { scale: 1.2 });
    ready.push(contactorModel.userData.ready);
    faceLabel(contactor, `KM${index + 1}`, [0, .024, .093], .048, .012);
    contactors.push(contactor);
    const drive = group(electrical, `retained-existing-vfd-${index + 1}`, [horizontal, elevation - .175, .035]);
    const model = publicProduct('变频器', .78);
    model.position.y = -.075;
    drive.add(model);
    ready.push(productReady(model));
    drive.userData.display = faceLabel(drive, '50.0 Hz', [0, .028, .144], .0385, .018, '#97e0b9', '#143337');
    drives.push(drive);
  }
  for (const parent of [electrical, addedCabinet.inside]) {
    const strip = detailPart(parent, 'TerminalStrip', { position: [0, .1341, -.0212], scale: 1.85 });
    ready.push(strip.userData.ready);
  }
  const protectionCaption = faceLabel(electrical, '原保护回路保留', [0, 1.85, .07], .44, .055);
  const earth = wire(originalCabinet.g, [[-.7, .16, -.18], [-.74, .2, .1], [-.83, .18, .2]], '#76a848', .005);
  earth.set(1);
  const cabinetDetails = [originalCabinet, addedCabinet].map(refineCabinet);
  const doorViews = [originalCabinet, addedCabinet].map(cabinet => {
    const surfaces = cabinet.pivot.children.filter(object => object.isMesh &&
      (object.geometry?.parameters?.width > cabinet.w * .9 || object.geometry?.type === 'PlaneGeometry'));
    return { cabinet, surfaces: surfaces.map(object => {
      const original = object.material;
      object.material = original.clone();
      return { object, material: object.material, opacity: original.opacity, transparent: original.transparent,
        depthWrite: original.depthWrite, castShadow: object.castShadow, decal: object.geometry.type === 'PlaneGeometry' };
    }) };
  });
  const driveTag = X.tag(originalCabinet.g, '', [0, originalCabinet.h + .18, .3], 'tag tag-main tag-lib');

  const retrofit = group(originalCabinet.inside, 'retrofit-rail-components');
  const uplink = catalogCabinetPart(retrofit, 'FQ31-TX', [.57, .32, .09], [.22, .22, .15]);
  uplink.userData.role = 'cloud-gateway';
  const services = cabinetServiceRow(retrofit, { position: [0, 2.09, .04], width: .78 });
  const communications = group(retrofit, 'io-to-gateway-communication');
  cabinetBus(communications, [[-.53, .76, .1], [-.7, .76, .1], [-.7, .2, .1], [.57, .2, .1], [.57, .28, .1]]);
  cabinetBus(communications, [[-.36, 1.98, .12], [.74, 1.98, .12], [.74, .32, .12], [.65, .32, .12]]);
  ready.push(uplink.userData.ready, services.userData.ready);
  const railGroup = group(retrofit, 'installed-din-rails');
  for (const elevation of [.72, .43]) {
    box(railGroup, [1.33, .045, .01], [0, elevation, .005], M.steel);
    box(railGroup, [1.33, .008, .022], [0, elevation + .019, .01], M.steel);
    box(railGroup, [1.33, .008, .022], [0, elevation - .019, .01], M.steel);
    for (const horizontal of [-.6, .6]) cyl(railGroup, .01, .006, [horizontal, elevation, .015], M.steel, { axis: 'z', segments: 12 });
  }
  const controllers = [[], []];
  for (const [family, identifier] of ['FQ23', 'FQ24'].entries()) {
    for (let index = 0; index < 8; index++) {
      const holder = group(retrofit, `${identifier === 'FQ23' ? 'FQ23S' : 'FQ24'}-fan-controller-${index + 1}`);
      holder.userData.target = new THREE.Vector3(-.53 + index % 4 * .29, index < 4 ? .63 : .34, .025);
      const model = publicProduct(identifier, identifier === 'FQ24' ? 1.75 : 1.55);
      holder.userData.modelClassification = identifier === 'FQ24' ? 'retained-public-product' : 'FQ23S-functional-example';
      holder.userData.upstream = 'FQ31-TX';
      holder.add(model);
      ready.push(productReady(model));
      faceLabel(holder, identifier === 'FQ23' ? 'FQ23S' : 'FQ24', [0, .065, .125], .13, .035, '#1150a0');
      const light = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), new THREE.MeshBasicMaterial({ color: '#87928a', toneMapped: false }));
      light.position.set(.065, .12, .125);
      holder.add(light);
      controllers[family].push({ holder, light });
    }
  }
  const power = group(retrofit, '24V-control-power-supply', [.57, .63, .03]);
  const powerModel = detailPart(power, 'DINPowerSupply', { position: [0, .08, 0], scale: 1.3 });
  ready.push(powerModel.userData.ready);
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), new THREE.MeshBasicMaterial({ color: '#85948b', toneMapped: false }));
  powerLed.position.set(.0247, .0917, .0722);
  power.add(powerLed);
  const railPoses = railGroup.children.map(object => ({ object, position: object.position.clone() }));
  const wires = controllers[0].map((record, index) => {
    const target = record.holder.userData.target;
    const terminalX = (index * 2 - 7.5) * .03108;
    return [
      wire(retrofit, [[target.x - .025, target.y, .09], [target.x - .025, .25, .09], [terminalX, .25, .09], [terminalX, .16, .075]], '#548b86', .0026, true),
      wire(retrofit, [[target.x + .025, target.y, .09], [target.x + .025, .24, .09], [terminalX + .03108, .24, .09], [terminalX + .03108, .16, .075]], '#8294aa', .0026, true),
    ];
  });
  const supplyWires = [
    wire(retrofit, [[.55, .62, .12], [.55, .55, .07], [-.54, .55, .07], [-.54, .63, .1]], '#af655c', .0026, true),
    wire(retrofit, [[.59, .62, .12], [.59, .53, .07], [-.50, .53, .07], [-.50, .63, .1]], '#52616c', .0026, true),
  ];

  const towers = Array.from({ length: 8 }, (_, index) => {
    const holder = group(root, `cooling-tower-${index + 1}`, [-1.8 - index * 2.7, 0, -1.65]);
    box(holder, [2.18, .13, 2.18], [0, .065, 0], mat('#b8c0c4', { rough: .9 }));
    const tower = coolingTower(holder, [0, .13, 0]);
    refineCoolingTower(tower);
    const inlet = tower.inlets;
    conduit(holder, [[0, .86, 2.2], [0, 2.78, 2.2], [0, 2.78, 1.15]], .065, warm);
    for (const side of [0, 1]) conduit(holder, [[0, 2.78, 1.15], [inlet[side][0], 2.78, 1.15], [inlet[side][0], inlet[side][1], 1.15], inlet[side]], .055, warm);
    conduit(holder, [tower.outlet, [0, tower.outlet[1], 3]], .075, cold);
    const water = [
      waterDirection(holder, [[0, .86, 2.2], [0, 2.78, 2.2], [0, 2.78, 1.15]], '#d0c4ff'),
      ...inlet.map(port => waterDirection(holder, [[0, 2.78, 1.15], [port[0], 2.78, 1.15], [port[0], port[1], 1.15], port], '#d0c4ff', .055)),
      waterDirection(holder, [tower.outlet, [0, tower.outlet[1], 3]], '#b4f5ea', .075),
    ];
    refineTowerPlumbing(holder, tower);
    manualIsolation(holder, [0, 1.25, 2.2]);
    const status = group(holder, 'fan-operation-indicator');
    const statusMaterial = new THREE.MeshBasicMaterial({ color: '#369dca', transparent: true, opacity: .8, toneMapped: false });
    const statusRing = new THREE.Mesh(new THREE.TorusGeometry(.73, .017, 8, 48), statusMaterial);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.y = tower.top + .59;
    status.add(statusRing);
    const airflow = group(status, 'running-fan-airflow', [0, tower.top + .65, 0]);
    const airMaterial = new THREE.MeshBasicMaterial({ color: '#77bcd5', transparent: true, opacity: .65, depthWrite: false, toneMapped: false });
    for (const offset of [-.3, 0, .3]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .2, 8), airMaterial);
      shaft.position.set(offset, .1, .18);
      airflow.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.045, .09, 12), airMaterial);
      tip.position.set(offset, .245, .18);
      airflow.add(tip);
    }
    const tag = X.tag(holder, `${index + 1}# 冷却塔`, [0, 3.1, .05], 'tag tag-main tag-lib');
    return { ...tower, holder, tag, status, statusMaterial, airflow, airMaterial, airPhase: 0, water };
  });
  const header = group(root, 'existing-return-water-header');
  const returnHeader = between(header, [-1.8, .86, .55], [.6, .86, .55], .085, mat(warm, { rough: .45 }));
  const outletHeader = between(header, [-1.8, .317, 1.35], [.6, .317, 1.35], .085, mat(cold, { rough: .45 }));
  conduit(header, [[.6, .86, .55], [.6, -.1, .55]], .085, warm);
  conduit(header, [[.6, .317, 1.35], [.6, -.1, 1.35]], .085, cold);
  flangeJoint(header, [.42, .86, .55], .085, 'x');
  flangeJoint(header, [.42, .317, 1.35], .085, 'x');
  pipeSupport(header, [-.1, .86, .55], .085);
  pipeSupport(header, [-.1, .317, 1.35], .085);
  const probes = Array.from({ length: 6 }, (_, index) => returnProbe(root, index, ready));
  const systemBranches = Array.from({ length: 6 }, (_, index) => {
    const circuit = group(root, 'cooling-system-circuit-' + (index + 1));
    const supply = between(circuit, [-1, .86, .55], [0, .86, .55], .065, mat(warm));
    const outlet = between(circuit, [-1, .317, 1.35], [0, .317, 1.35], .065, mat(cold));
    const drops = group(circuit, 'system-risers');
    conduit(drops, [[0, -.1, .55], [0, .86, .55], [-.5, .86, .55]], .065, warm);
    conduit(drops, [[-.5, .317, 1.35], [0, .317, 1.35], [0, -.1, 1.35]], .065, cold);
    const caption = X.tag(circuit, `系统 ${index + 1} · 接主机冷凝器<br><small>热回水 → 冷却塔 → 冷供水</small>`, [-.3, .12, 1.8], 'tag tag-dim tag-lib');
    return { circuit, supply, outlet, caption, water: [], length: 0 };
  });
  const probeTag = X.tag(probes[0].base, '出塔水温 + 变送器 · 1 套 / 系统', [.12, .54, .02], 'tag tag-main tag-lib');
  const returnLead = wire(root, [[.30, .76, .53], [.39, .2, .55], [1.12, .2, .55], [1.14, .2, 1.82], [1.14, .52, 1.85]], '#608975', .005);
  const bridging = wire(root, [[2.57, .53, 1.9], [2.69, .23, 1.9], [2.84, .23, 1.9], [2.95, .53, 1.9]], '#608975', .005);

  const weatherBase = group(root, 'outdoor-weather-measurement', [3.75, .05, -3.1]);
  box(weatherBase, [.4, .08, .4], [0, .04, 0], mat('#bcc6ca'));
  cyl(weatherBase, .025, 1.55, [0, .8, 0], M.steel, { segments: 16 });
  const weather = group(weatherBase, '4g-outdoor-temperature-humidity', [0, 1.22, .06]);
  const weatherModel = publicProduct('室外温湿度传感器', 1.35);
  weather.add(weatherModel);
  ready.push(productReady(weatherModel));
  box(weather, [.33, .35, .012], [0, .175, -.025], mat('#d5ddda'));
  for (const elevation of [.03, .2]) {
    const clampMesh = new THREE.Mesh(new THREE.TorusGeometry(.034, .006, 8, 20), M.steel);
    clampMesh.rotation.x = Math.PI / 2;
    clampMesh.position.set(0, elevation, -.05);
    weather.add(clampMesh);
  }
  refineWeatherMount(weatherBase, weather);
  const weatherTag = X.tag(weatherBase, '4G 室外温湿度 · 1 套 / 项目', [0, 1.85, 0], 'tag tag-main tag-lib');
  const sourceForecast = icon(root, '天气预报', '转凉趋势 · 演示数据', [3.9, 3.35, -.6], 1.7, '#b1772b');
  const sourceHumidity = icon(root, '室外温湿度', '30 ℃ · 60% RH · 示意', [3.9, 3.35, -.6], 1.7);
  const sourceWetBulb = icon(root, '湿球数据 · 来源待核', '24 ℃ · 演示输入', [3.9, 3.35, -.6], 1.7);
  const cloud = cloudIcon(root, [1.0, 3.9, .5]);
  const sourceSignal = signal(root, orange);
  const temperatureSignal = signal(root, '#3993c6');
  const commandSignal = signal(root, orange);
  const cabinetSignal = signal(root, green);
  const uplinkSignal = signal(root, '#5b9ec6');
  const localSignal = signal(root, green);
  const commandTag = X.tag(root, '', [1.1, 2.92, 2.2], 'tag tag-main tag-lib');
  const protectionTag = X.tag(originalCabinet.g, '原风机保护与本地操作保留', [0, 2.15, 0], 'tag tag-main tag-lib');
  const controllerTag = X.tag(retrofit, '', [0, .94, .19], 'tag tag-main tag-lib');
  const hand = createInstallerHand();
  hand.group.scale.setScalar(.72);
  root.add(hand.group);
  const tool = group(root, 'terminal-screwdriver');
  cyl(tool, .012, .18, [0, 0, .08], mat('#bcc6ca', { metal: .85, rough: .25 }), { axis: 'z', segments: 12 });
  cyl(tool, .026, .13, [0, 0, .235], mat('#b5c7d4', { rough: .65 }), { axis: 'z', segments: 16 });
  tool.visible = false;
  let latest = { seq: 1, stage: 1, qty: { fans: 3, systems: 1 }, way: 'existing' };
  let previousTime = performance.now();
  const originalMaterials = new Map();
  const mutedGroups = new Map();

  function mute(object, value) {
    if (mutedGroups.get(object) === value) return;
    mutedGroups.set(object, value);
    object.traverse(child => {
      if (!child.isMesh) return;
      if (!originalMaterials.has(child)) originalMaterials.set(child, child.material);
      child.material = value ? ghost : originalMaterials.get(child);
      child.castShadow = !value;
    });
  }

  function amount(state, key) {
    if (!state.installed.has(key)) return 0;
    return state.anim.has(key) ? smooth((state.progress - .10) / .72) : 1;
  }

  function showTag(tag, visible) {
    tag.visible = visible;
    tag.userData.hidden = !visible;
  }

  function tagContent(tag, content) {
    if (tag.userData.content === content) return;
    tag.userData.content = content;
    tag.element.innerHTML = content;
  }

  function worldPoint(object, local) {
    object.updateWorldMatrix(true, false);
    return object.localToWorld(point(local));
  }

  function driveHand(state, activeCabinet) {
    const installing = state.stage === 4 && state.progress > .04 && state.progress < .94;
    hand.group.visible = installing;
    tool.visible = false;
    if (!installing) return;
    const phase = state.progress;
    const reach = smooth(phase / .18) * smooth((1 - phase) / .15);
    const offset = (1 - reach) * .32;
    let target;
    let gesture = 'grasp';
    hand.group.rotation.set(.08, -.12, -.12);
    if (state.anim.has('probe')) {
      target = worldPoint(probes[0].sensor, [.035, .12, .02]);
      hand.group.rotation.set(.15, -.2, -.65);
      gesture = 'pinch';
    } else if (state.anim.has('weather')) {
      target = worldPoint(weather, [.07, .1, .1]);
      hand.group.rotation.set(.05, -.1, -.25);
    } else if (state.anim.has('rail')) {
      target = worldPoint(retrofit, [.12, controlLayout.ioY + .09, .05]);
      gesture = 'pinch';
    } else if (state.anim.has('controller')) {
      target = worldPoint(controllers[state.seq === 3 ? 1 : 0][0].holder, [.06, .07, .13]);
    } else if (state.anim.has('wire')) {
      const cable = wires[0][0];
      const connection = clamp((phase - .12) / .58);
      target = worldPoint(retrofit, cable.curve.getPointAt(connection).toArray());
      gesture = phase < .72 ? 'pinch' : 'tool';
      if (phase >= .72) {
        target = worldPoint(activeCabinet.inside, [-.28, .16, .11]);
        tool.visible = true;
        tool.position.copy(target);
        tool.rotation.z = Math.sin((phase - .72) * 70) * .33;
        target.z += .23;
      }
    } else if (state.anim.has('uplink') || state.anim.has('services')) {
      target = phase < .5 ? worldPoint(uplink, [0, 0, .14]) : worldPoint(services, [-.25, 0, .2]);
    } else if (state.anim.has('safe')) {
      target = worldPoint(protections[0], [0, 0, .14]);
      gesture = 'point';
    } else {
      hand.group.visible = false;
      return;
    }
    target.z += offset;
    hand.pose(.88 * reach, gesture === 'tool', gesture);
    hand.setOpacity(reach * .82);
    hand.placeAt(target);
  }

  let cabinetLayoutKey = '';
  let controlLayout = { powerX: .57, ioY: .63, gatewayX: .57, gatewayY: .32 };
  function layoutCabinets(fans, controls, external) {
    const key = `${fans}:${controls}:${external}`;
    if (key === cabinetLayoutKey) return;
    cabinetLayoutKey = key;
    const columns = Math.min(4, controls), rows = Math.ceil(controls / 4);
    const controlWidth = Math.max(1.05, columns * .27 + .5), controlHeight = 1.54 + (rows - 1) * .3;
    const powerWidth = Math.max(1.05, Math.min(4, fans) * .3 + .34);
    const originalWidth = external ? powerWidth : Math.max(controlWidth, powerWidth);
    const originalHeight = external ? Math.max(1.05, .38 + Math.ceil(fans / 4) * .51) : controlHeight + Math.ceil(fans / 4) * .51 + .08;
    sizeOriginal(originalWidth, originalHeight);
    sizeAdded(controlWidth, controlHeight);
    earth.route([[-originalWidth / 2 + .12, .16, -.18], [-originalWidth / 2 + .08, .2, .1], [-originalWidth / 2 + .04, .18, .2]]);
    addedCabinet.g.position.x = originalCabinet.g.position.x + originalWidth / 2 + controlWidth / 2 + .28;
    const width = external ? controlWidth : originalWidth;
    const powerX = width / 2 - .22, ioY = controlHeight - .9;
    const channels = [.24, ioY - .1, ioY + .21, controlHeight - .6];
    if (rows > 1 && ioY - .4 > .28) channels.push(ioY - .4);
    cabinetDetails[0].userData.resize(external ? [] : channels);
    cabinetDetails[1].userData.resize(channels);
    controlLayout = { powerX, ioY, gatewayX: powerX, gatewayY: .31 };
    services.position.y = controlHeight - .25;
    controllerTag.position.y = ioY + .34;
    protectionCaption.position.y = originalHeight - .075;
    for (let index = 0; index < 8; index++) {
      const row = Math.floor(index / 4), rowCount = Math.min(4, fans - row * 4);
      const horizontal = (index % 4 - (Math.max(1, rowCount) - 1) / 2) * .3;
      const elevation = originalHeight - .23 - row * .51;
      protections[index].position.set(horizontal, elevation, .055);
      contactors[index].position.set(horizontal, elevation - .23, .05);
      drives[index].position.set(horizontal, elevation - .23, .035);
      const target = new THREE.Vector3(-width / 2 + .23 + index % 4 * .27, ioY - Math.floor(index / 4) * .3, .025);
      controllers.forEach(bank => bank[index].holder.userData.target.copy(target));
      const terminalX = (index * 2 - 7.5) * .03108;
      wires[index].forEach((cable, wireIndex) => {
        const horizontal = target.x + (wireIndex ? .025 : -.025), terminal = terminalX + wireIndex * .03108;
        cable.route(cabinetRoute([horizontal, target.y, .09], [terminal, .16, .075], {
          side: width / 2 - .11 - wireIndex * .008, fromY: target.y - .1 + wireIndex * .008, toY: .24 + wireIndex * .008, depth: .05,
        }));
      });
    }
    railGroup.scale.x = (width - .28) / 1.33;
    for (const { object, position } of railPoses) {
      const top = position.y > .6;
      object.position.y = position.y - (top ? .72 : .43) + ioY + .09 - (top ? 0 : .3);
      object.visible = top || rows > 1;
    }
    power.position.x = powerX;
    for (let index = 0; index < supplyWires.length; index++) {
      const horizontal = powerX + (index ? -.0195 : .0195), target = controllers[0][0].holder.userData.target;
      supplyWires[index].route(cabinetRoute([horizontal, ioY + .1385, .064], [target.x + (index ? .025 : -.025), ioY + .13, .1], {
        side: -width / 2 + .11 + index * .008, fromY: ioY + .21 + index * .008, toY: ioY + .21 + index * .008, depth: .05,
      }));
    }
    communications.traverse(object => { if (object.geometry) object.geometry.dispose(); }); communications.clear();
    cabinetBus(communications, cabinetRoute([-width / 2 + .23, ioY + .13, .1], [powerX, .28, .1], {
      side: width / 2 - .11, fromY: ioY + .21, toY: .24, depth: .05,
    }));
    cabinetBus(communications, cabinetRoute([-.25, controlHeight - .35, .12], [powerX + .08, .31, .12], {
      side: width / 2 - .12, fromY: controlHeight - .39, toY: .24, depth: .05,
    }));
    const oldEdge = originalCabinet.g.position.x + originalWidth / 2 - .1;
    const newEdge = addedCabinet.g.position.x - controlWidth / 2 + .1;
    bridging.route([[oldEdge, .51, 1.9], [oldEdge, .22, 1.9], [newEdge, .22, 1.9], [newEdge, .51, 1.9]]);
    const entry = originalCabinet.g.position.x - originalWidth / 2 + .14;
    returnLead.route([[-.15, .217, 1.33], [-.06, .2, 1.35], [entry, .2, 1.35], [entry, .2, 1.82], [entry, .51, 1.85]]);
  }

  const cabinetCopies = sceneCopies(root, 'tower-control-cabinets', () => [originalCabinet.g, addedCabinet.g]);
  function apply(state) {
    latest = state;
    const now = performance.now();
    const delta = Math.min(.06, Math.max(0, (now - previousTime) / 1000));
    previousTime = now;
    const staging = towerStaging(state.qty);
    const systemCount = staging.systems, fanCount = staging.fans;
    const cabinetCount = state.qty.cabinets ?? 1;
    const external = state.way === 'new';
    const activeCabinet = external ? addedCabinet : originalCabinet;
    if (retrofit.parent !== activeCabinet.inside) activeCabinet.inside.add(retrofit);
    retrofit.position.set(0, 0, 0);
    const family = state.seq === 3 ? 1 : 0;
    const controllerLabel = family ? 'FQ24' : 'FQ23S（功能示意）';
    const controllerCount = family ? Math.ceil(fanCount / 2) : fanCount;
    layoutCabinets(fanCount, controllerCount, external);
    const left = -1.8 - (fanCount - 1) * 2.7;
    deck.scale.x = 6.9 - left;
    deck.position.x = (5.15 + left - 1.75) / 2;
    parapet.scale.x = 6.9 - left;
    parapet.position.x = deck.position.x;
    farEdge.position.x = left - 1.75;
    const backDepth = Math.min(-4.1, 1.12 - (cabinetCount - 1) * 2.2);
    deck.scale.z = (3.6 - backDepth) / 7.7;
    deck.position.z = (3.6 + backDepth) / 2;
    parapet.position.z = backDepth + .06;
    for (const edge of [farEdge, rightEdge]) {
      edge.scale.z = deck.scale.z;
      edge.position.z = deck.position.z;
    }
    const headerLength = .6 - left;
    for (const pipe of [returnHeader, outletHeader]) {
      pipe.scale.y = headerLength;
      pipe.position.x = (left + .6) / 2;
    }
    header.visible = false;
    systemBranches.forEach((system, index) => {
      system.circuit.visible = index < systemCount;
      if (!system.circuit.visible) return;
      const members = staging.branches[index];
      const minimum = -1.8 - members.at(-1) * 2.7;
      const maximum = index === 0 ? .6 : -1.8 - members[0] * 2.7 + 1.6;
      const length = maximum - minimum;
      system.circuit.position.x = maximum;
      for (const [pipe, height, depth] of [[system.supply, .86, .55], [system.outlet, .317, 1.35]]) {
        pipe.scale.y = length - .5;
        pipe.position.set(-(length + .5) / 2, height, depth);
      }
      probes[index].base.position.set(maximum - .9, .317, 1.35);
      if (system.length !== length) {
        for (const animation of system.water) { animation.holder.traverse(object => { object.geometry?.dispose(); object.material?.dispose(); }); animation.holder.removeFromParent(); }
        system.water = [waterDirection(system.circuit, [[0, -.1, .55], [0, .86, .55], [-length, .86, .55]], '#b6a5ff'), waterDirection(system.circuit, [[-length, .317, 1.35], [0, .317, 1.35], [0, -.1, 1.35]], '#8ce3d8')];
        system.length = length;
      }
      const flowing = [1, 5, 6].includes(state.stage) || state.installed.has('commission');
      for (const animation of system.water) animation.update(state.reducedMotion ? 0 : now / 1000, flowing);
      showTag(system.caption, [1, 5, 6].includes(state.stage));
    });
    const close = [2, 3, 4].includes(state.stage);
    mute(background, close);
    const activeStep = LIB.plan?.steps?.[state.step];
    const focus = state.stage === 4 ? activeStep?.cam : state.stage === 3 || state.stage === 2 ? 'cabinet' : null;
    const online = state.stage === 5 || state.stage === 6 || state.installed.has('commission');
    const response = state.stage === 5 ? state.cloud?.action ?? smooth((state.fxTime - 3.05) / 1.05) : online ? 1 : 0;
    towers.forEach((tower, index) => {
      tower.holder.visible = index < fanCount;
      const flowing = [1, 5, 6].includes(state.stage) || state.installed.has('commission');
      for (const animation of tower.water) animation.update(state.reducedMotion ? 0 : now / 1000, flowing);
      mute(tower.holder, close);
      let speed = 1;
      if (state.stage === 4 || state.stage === 2 || state.stage === 3) speed = online ? (family ? .8 : staging.standby.includes(index) ? 0 : 1) : 0;
      else if (family) speed = 1 - .2 * response;
      else if (staging.standby.includes(index)) speed = 1 - response;
      if (!state.reducedMotion) tower.rotor.rotation.y += delta * 9.5 * speed;
      tower.status.visible = state.stage === 5;
      tower.statusMaterial.color.set(speed < .05 ? '#929ea6' : '#369dca');
      tower.airflow.visible = speed > .05;
      if (!state.reducedMotion) tower.airPhase = (tower.airPhase + delta * speed * .7) % 1;
      tower.airflow.position.y = tower.top + .65 + (state.reducedMotion ? .05 : tower.airPhase * .12);
      tower.airMaterial.opacity = .6 * speed;
      const reading = family ? `${Math.round(speed * 50)} Hz` : speed < .05 ? '待机' : '运行';
      tagContent(tower.tag, `${index + 1}# 冷却塔 <b>${reading}</b>`);
      showTag(tower.tag, index < fanCount && !close && (fanCount <= 5 || index === 0 || index === fanCount - 1));
    });
    mute(header, close && focus !== 'probe');
    protections.forEach((protection, index) => { protection.visible = index < fanCount; });
    contactors.forEach((contactor, index) => { contactor.visible = !family && index < fanCount; });
    drives.forEach((drive, index) => {
      drive.visible = !!family && index < fanCount;
      drive.userData.display.userData.setText(`${(50 - 10 * response).toFixed(1)} Hz`);
    });
    doorViews.forEach(({ cabinet, surfaces }) => {
      const reveal = !!family && !cabinet.open;
      for (const entry of surfaces) {
        const { object, material } = entry;
        const target = reveal ? (entry.decal ? .04 : .13) : entry.opacity;
        material.opacity = state.reducedMotion ? target : THREE.MathUtils.damp(material.opacity, target, 9, delta);
        if (Math.abs(material.opacity - target) < .002) material.opacity = target;
        const faded = material.opacity < entry.opacity;
        const transparent = faded || entry.transparent;
        if (material.transparent !== transparent) { material.transparent = transparent; material.needsUpdate = true; }
        material.depthWrite = faded ? false : entry.depthWrite;
        object.castShadow = faded ? false : entry.castShadow;
      }
    });
    driveTag.position.y = originalCabinet.h + .18;
    tagContent(driveTag, `原有变频器 <b>× ${fanCount} · ${(50 - 10 * response).toFixed(0)} Hz</b><br><small>柜门透视示意 · ${online ? 'FQ24 调速' : '原固定频率'}</small>`);
    showTag(driveTag, !!family && !originalCabinet.open && ([1, 5, 6].includes(state.stage) || state.installed.has('commission')));
    const cabinetAmount = amount(state, 'cabinet');
    addedCabinet.g.visible = external && cabinetAmount > 0;
    addedCabinet.g.position.z = 1.82 + (1 - cabinetAmount) * .36;
    addedCabinet.tag.userData.hidden = true;
    originalCabinet.tag.userData.hidden = true;
    const railAmount = amount(state, 'rail');
    railGroup.visible = railAmount > 0;
    railGroup.position.set(.06 * (1 - railAmount), .04 * (1 - railAmount), .2 * (1 - railAmount));
    const controllerAmount = amount(state, 'controller');
    const uplinkAmount = amount(state, 'uplink'), serviceAmount = amount(state, 'services');
    uplink.visible = uplinkAmount > 0;
    uplink.position.set(controlLayout.gatewayX, controlLayout.gatewayY + .05 * (1 - uplinkAmount), .09 + .28 * (1 - uplinkAmount));
    uplink.rotation.x = -.17 * (1 - uplinkAmount);
    services.visible = serviceAmount > 0;
    services.position.z = .04 + .28 * (1 - serviceAmount);
    communications.visible = amount(state, 'wire') > 0;
    const repeatAmount = amount(state, 'replicate');
    controllers.forEach((records, bank) => records.forEach(({ holder, light }, index) => {
      const travel = index ? repeatAmount : controllerAmount;
      holder.visible = bank === family && index < controllerCount && travel > 0;
      holder.position.copy(holder.userData.target);
      holder.position.y += .055 * (1 - travel);
      holder.position.z += .26 * (1 - travel);
      holder.rotation.x = -.17 * (1 - travel);
      light.material.color.set(online ? '#60c886' : '#84918a');
    }));
    power.visible = controllerAmount > 0;
    power.position.z = .03 + (1 - controllerAmount) * .26;
    power.position.y = controlLayout.ioY + .055 * (1 - controllerAmount);
    power.rotation.x = -.17 * (1 - controllerAmount);
    powerLed.material.color.set(online ? '#6ec98b' : '#85948b');
    wires.forEach((pair, index) => pair.forEach((cable, wireIndex) => {
      const progress = index ? repeatAmount : amount(state, 'wire');
      cable.set(index < controllerCount ? clamp(progress * 1.3 - wireIndex * .15) : 0);
      cable.pulse(null);
    }));
    supplyWires.forEach(cable => { cable.set(amount(state, 'wire')); cable.pulse(null); });
    const probeAmount = amount(state, 'probe');
    probes.forEach((probe, index) => {
      const travel = index ? repeatAmount : probeAmount;
      probe.base.visible = index < systemCount;
      probe.sensor.visible = travel > 0;
      probe.sensor.position.y = .12 + .32 * (1 - travel);
      probe.collar.rotation.y = index ? 0 : Math.PI * 1.6 * smooth((travel - .55) / .45);
      probe.lead.set(travel);
    });
    returnLead.set(amount(state, 'wire'));
    returnLead.pulse(null);
    bridging.set(external ? amount(state, 'wire') : 0);
    bridging.pulse(null);
    const weatherAmount = state.seq === 2 ? amount(state, 'weather') : 0;
    weatherBase.visible = weatherAmount > 0;
    weather.position.z = .06 + (1 - weatherAmount) * .25;
    weather.position.y = 1.22 + (1 - weatherAmount) * .08;
    showTag(weatherTag, weatherAmount > 0 && (focus === 'weather' || state.stage === 6));
    showTag(probeTag, probeAmount > 0 && (focus === 'probe' || state.stage === 6));
    showTag(protectionTag, state.stage === 2 || state.stage === 4 && state.anim.has('safe'));
    const productVisible = controllerAmount > 0 && (state.stage === 3 || state.stage === 4 && ['cabinet', 'addedCabinet', 'cabinetRow'].includes(focus));
    showTag(controllerTag, productVisible);
    tagContent(controllerTag, state.stage === 4 && repeatAmount < 1 ? `${controllerLabel} · 首套安装示范` : `${controllerLabel} <b>× ${controllerCount}</b> · ${family ? '每 2 台风机 1 个' : '每台风机 1 个'}`);
    const effect = state.stage === 5;
    const sourceCards = [sourceForecast, sourceHumidity, sourceWetBulb];
    sourceCards.forEach((card, index) => { card.visible = effect && !state.cloud && index === state.seq - 1; });
    cloud.visible = effect && !state.cloud || state.stage === 4 && state.installed.has('commission');
    const controlPoint = worldPoint(controllers[family][0].holder, [0, .12, .13]).toArray();
    const gatewayPoint = worldPoint(uplink, [0, 0, .09]).toArray();
    const localTarget = worldPoint(family ? drives[0] : contactors[0], [0, 0, .14]).toArray();
    const effectTime = state.stage === 5 && !state.cloud ? state.fxTime : state.stage === 4 && state.anim.has('commission') ? state.elapsed * 1.4 : -1;
    const phase = (start, finish) => effectTime >= start && effectTime <= finish ? (effectTime - start) / (finish - start) : null;
    sourceSignal([3.9, 3.35, -.6], [1, 3.9, .5], phase(.05, 1.05));
    temperatureSignal(worldPoint(probes[0].sensor, [0, .1, 0]).toArray(), gatewayPoint, phase(.3, .85));
    uplinkSignal(gatewayPoint, [1, 3.9, .5], phase(.85, 1.6));
    commandSignal([1, 3.9, .5], gatewayPoint, phase(1.65, 2.25));
    cabinetSignal(gatewayPoint, controlPoint, phase(2.25, 2.7));
    localSignal(controlPoint, localTarget, phase(2.7, 3.25));
    if (effectTime >= 2.75 && effectTime <= 3.25) wires[0][0].pulse(clamp((effectTime - 2.75) / .5));
    showTag(commandTag, effect && !state.cloud && state.fxTime > 2.8);
    const targets = staging.standby.map(index => `${index + 1}#`).join('、');
    tagContent(commandTag, family ? `FQ24 → 原变频器 <b>${Math.round(50 - 10 * response)} Hz</b><br><small>逼近度目标参与调节 · 运行示意</small>` : targets ? `FQ23S → ${targets} 风机 <b>${response > .85 ? '待机' : '减台指令下发'}</b><br><small>各系统保留运行风机 · 水路持续循环</small>` : '各系统仅一台风机<br><small>保持运行，本次不执行减台</small>');
    driveHand(state, activeCabinet);
    const distributed = new Map();
    for (const bank of controllers) bank.forEach(({ holder }, index) => distributed.set(holder, index));
    for (const devices of [protections, contactors, drives]) devices.forEach((object, index) => distributed.set(object, family ? Math.floor(index / 2) : index));
    cabinetCopies.update(cabinetCount - 1, index => [0, 0, -index * 2.2], ({ source, target }, index) => {
      if (distributed.has(source)) target.visible = source.visible && distributed.get(source) % cabinetCount === index;
      target.castShadow = source.castShadow;
    });
    for (const [object, index] of distributed) object.visible = object.visible && index % cabinetCount === 0;
    root.updateMatrixWorld(true);
    root.userData.snapshot = { seq: state.seq, stage: state.stage, fans: fanCount, systems: systemCount, controllers: controllerCount, way: state.way, progress: state.progress, existingProtection: true, existingDrives: family ? fanCount : 0 };
  }

  const frame = (minimum, maximum, direction = [.65, .5, 1]) => ({ box: new THREE.Box3(point(minimum), point(maximum)), dir: direction, pad: 1.08 });
  const views = {
    overview: () => frame([-1.8 - ((latest.qty.fans || 3) - 1) * 2.7 - 1.2, .05, Math.min(-4.1, 1.12 - ((latest.qty.cabinets ?? 1) - 1) * 2.2)], [5.3, 3.45, 3.65], [.7, .65, 1]),
    quantity: () => views.overview(),
    cabinet: () => frame([1.85 - originalCabinet.w, .25, 1.4], [1.85 + originalCabinet.w / 2 + .12, originalCabinet.h + .5, 2.6], [.12, .12, 1]),
    addedCabinet: () => frame([addedCabinet.g.position.x - addedCabinet.w, .25, 1.4], [addedCabinet.g.position.x + addedCabinet.w / 2 + .12, addedCabinet.h + .5, 2.6], [.12, .12, 1]),
    cabinetRow: () => frame([1.85 - originalCabinet.w, .25, 1.4], [latest.way === 'new' ? addedCabinet.g.position.x + addedCabinet.w / 2 + .12 : 1.97 + originalCabinet.w / 2, Math.max(originalCabinet.h, latest.way === 'new' ? addedCabinet.h : 0) + .5, 2.65], [.2, .18, 1]),
    probe: () => frame([-.9, .12, 1.02], [.25, 1.25, 1.75], [-.6, .35, 1]),
    weather: () => frame([3.1, .7, -3.7], [4.35, 2.23, -2.4], [.45, .3, 1]),
    effect: () => views.overview(),
  };
  const productViews = {
    FQ23: () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    FQ24: () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    'FQ31-TX': () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    '电表': () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    '空开与回路保护': () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    '24V 控制电源': () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    '继电器与接线端子': () => latest.way === 'new' ? 'addedCabinet' : 'cabinet',
    '温度传感器': 'probe',
    '4G温湿度': 'weather',
    '室外温湿度传感器': 'weather',
  };
  const cloudAnchors = () => ({ sensor: probes[0].sensor, auxiliarySensor: latest.seq === 2 ? weather : null, gateway: uplink, controller: controllers[latest.seq === 3 ? 1 : 0][0].holder, equipment: towers[0].holder });
  return { root, views, productViews, doors: { original: originalCabinet, added: addedCabinet }, ready: Promise.all(ready), apply, cloudAnchors };
}
