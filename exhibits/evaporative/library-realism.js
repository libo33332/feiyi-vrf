import { THREE, COLOR, surface, group, box, cylinder, pipe, fins } from './library-parts.js';
import { detailPart } from './realism-assets.js';

function instances(parent, geometry, material, placements, name) {
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  const transform = new THREE.Object3D();
  placements.forEach((placement, index) => {
    transform.position.set(...placement.position);
    transform.rotation.set(...(placement.rotation ?? [0, 0, 0]));
    transform.scale.set(...(placement.scale ?? [1, 1, 1]));
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

export function fasteners(parent, points, axis = 'z', radius = .011) {
  const rotation = axis === 'y' ? [0, 0, 0] : axis === 'x' ? [0, 0, -Math.PI / 2] : [Math.PI / 2, 0, 0];
  const placements = points.map(position => ({ position, rotation }));
  instances(parent, new THREE.CylinderGeometry(radius * 1.45, radius * 1.45, radius * .2, 12), surface('#a6adb0', 1, .36), placements, 'fastener-washers');
  instances(parent, new THREE.CylinderGeometry(radius, radius, radius * .65, 6), surface('#bbc2c4', 1, .3), placements, 'hexagonal-fastener-heads');
}

function plaque(parent, text, dimensions, position, color = '#d1d5d1') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, 512, 192);
  context.strokeStyle = '#535e60';
  context.lineWidth = 4;
  context.strokeRect(8, 8, 496, 176);
  context.fillStyle = '#26343b';
  context.textAlign = 'center';
  context.font = 'bold 31px Arial';
  context.fillText(text, 256, 70);
  context.font = '19px Arial';
  context.fillText('SERVICE ACCESS', 256, 122);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(...dimensions), new THREE.MeshStandardMaterial({ map: texture, roughness: .65, metalness: 0 }));
  plate.position.set(...position);
  parent.add(plate);
  return plate;
}

export function outdoorDetails(parent, width, height, depth, heatpump) {
  const assembly = group(parent, [0, 0, 0], 'outdoor-casing-construction');
  const painted = surface('#d8dedb', 0, .47);
  const metal = surface('#9faeb0', 1, .5);
  const rubber = surface('#28383c', 0, .91);
  const screwPoints = [];
  for (const horizontal of [-width / 2 + .055, width / 2 - .055]) {
    box(assembly, [.075, height - .08, .08], [horizontal, height / 2 + .32, depth / 2 + .035], painted, .008);
    for (const vertical of [.51, height * .57, height + .15]) screwPoints.push([horizontal, vertical, depth / 2 + .082]);
    for (const forward of [-depth / 2 + .17, depth / 2 - .17]) {
      box(assembly, [.24, .05, .24], [horizontal, .115, forward], rubber, .012);
      box(assembly, [.29, .025, .27], [horizontal, .15, forward], metal, .003);
      fasteners(assembly, [[horizontal, .17, forward]], 'y', .019);
    }
  }
  for (const vertical of [.46, height + .18]) {
    box(assembly, [width - .1, .045, .07], [0, vertical, depth / 2 + .055], painted, .004);
    for (const horizontal of [-width * .31, 0, width * .31]) screwPoints.push([horizontal, vertical, depth / 2 + .098]);
  }
  fasteners(assembly, screwPoints);
  box(assembly, [.006, .002, depth - .13], [0, height + .386, 0], rubber, 0);
  box(assembly, [.032, height - .34, .025], [heatpump ? 0 : width * .27, height / 2 + .3, depth / 2 + .09], metal, .002);
  const coilTubes = group(assembly, [0, 0, depth / 2 + .015], 'condenser-copper-return-bends');
  for (let tubeIndex = 0; tubeIndex < 8; tubeIndex++) {
    const vertical = .63 + tubeIndex * (height - .63) / 8;
    cylinder(coilTubes, [-width / 2 + .12, vertical, -.028], [width / 2 - .12, vertical, -.028], .017, surface('#8d6851', 1, .59), 10);
  }
  for (const side of [-1, 1]) {
    const edge = side * (width / 2 + .071);
    for (const forward of [-depth / 2 + .08, depth / 2 - .08]) box(assembly, [.015, height - .14, .045], [edge, height / 2 + .31, forward], painted, .003);
    fasteners(assembly, [.54, height * .58, height + .15].flatMap(vertical => [-depth / 2 + .08, depth / 2 - .08].map(forward => [edge + side * .012, vertical, forward])), 'x');
  }
  const service = group(assembly, [0, height * .48 + .31, -depth / 2 - .042], 'rear-electrical-service-panel');
  box(service, [width * .62, height * .64, .045], [0, 0, 0], painted, .009);
  fasteners(service, [-1, 1].flatMap(side => [-1, 1].map(vertical => [side * width * .28, vertical * height * .28, -.029])));
  const servicePlate = plaque(service, heatpump ? 'AIR COOLED HEAT PUMP' : 'OUTDOOR CONDENSING UNIT', [.34, .13], [0, height * .13, -.03]);
  servicePlate.rotation.y = Math.PI;
  fins(service, 9, [width * .24, .012, .014], slotIndex => ({ position: [0, -.08 - slotIndex * .027, -.033] }), rubber);
  for (const side of [-1, 1]) {
    const horizontal = side * .24, vertical = .65 + (side + 1) * .22;
    const coupling = group(assembly, [horizontal, vertical, -depth / 2 - .06], 'original-pipe-service-coupling');
    cylinder(coupling, [0, 0, -.05], [0, 0, .025], heatpump ? .105 : .052, metal, 6);
    if (heatpump) {
      const boltPoints = Array.from({ length: 6 }, (_, boltIndex) => {
        const angle = boltIndex * Math.PI / 3;
        return [Math.cos(angle) * .086, Math.sin(angle) * .086, -.055];
      });
      fasteners(coupling, boltPoints, 'z', .011);
    }
  }
  return assembly;
}

export function corrugatedMedia(parent, width, height, center, material) {
  const placements = [];
  const spacing = .048;
  for (const slope of [-1, 1]) {
    for (let offset = -width / 2 - height / 2; offset < width / 2 + height / 2; offset += spacing) {
      const minimum = Math.max(-height / 2, slope > 0 ? -width / 2 - offset : offset - width / 2);
      const maximum = Math.min(height / 2, slope > 0 ? width / 2 - offset : offset + width / 2);
      if (maximum - minimum < .018) continue;
      const vertical = (minimum + maximum) / 2;
      placements.push({ position: [offset + slope * vertical, center + vertical, slope > 0 ? .071 : .094], rotation: [0, 0, -slope * Math.PI / 4], scale: [1, (maximum - minimum) * Math.SQRT2, 1] });
    }
  }
  return instances(parent, new THREE.BoxGeometry(.009, 1, .035), material, placements, 'cross-corrugated-cellulose-channels');
}

export function wetPadDetails(support, pad, width, height, padHeight, center, front) {
  const metal = surface('#aab7b8', 1, .42);
  const bracketPoints = [];
  for (const side of [-1, 1]) {
    const horizontal = side * (width / 2 - .04);
    box(support, [.055, .24, .27], [horizontal, .31, -.085], metal, .003);
    cylinder(support, [horizontal, .23, -.27], [horizontal, .51, 0], .018, metal, 8);
    for (const forward of [-.2, .04]) bracketPoints.push([horizontal, .214, forward]);
    for (const vertical of [.57, center, .56 + padHeight]) {
      box(pad, [.082, .105, .018], [horizontal, vertical, .105], metal, .004);
      fasteners(pad, [[horizontal, vertical, .121]], 'z', .012);
    }
  }
  fasteners(support, bracketPoints, 'y', .017);
  for (const vertical of [Math.max(1.42, height * .6), height + .16]) {
    box(support, [.71, .035, .07], [width / 2 + .295, vertical, 1.14 - front], metal, .004);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 6, 20), metal);
    clamp.position.set(width / 2 + .62, vertical + .025, 1.14 - front);
    clamp.rotation.x = Math.PI / 2;
    support.add(clamp);
    fasteners(support, [[width / 2 + .62, vertical + .025, 1.14 - front - .052]], 'y', .009);
  }
  box(pad, [width + .09, .14, .025], [0, .45, -.115], metal, .003);
  box(pad, [width + .1, .035, .035], [0, .532, .186], metal, .005);
  box(pad, [width + .1, .035, .035], [0, .532, -.116], metal, .005);
  const cover = group(pad, [0, height + .29, .11], 'wet-pad-distribution-header');
  box(cover, [width + .02, .025, .21], [0, .064, -.015], metal, .004);
  box(cover, [width + .02, .095, .02], [0, .023, .095], metal, .004);
  for (const side of [-1, 1]) {
    box(cover, [.022, .095, .2], [side * width / 2, .025, -.01], metal, .003);
    cylinder(cover, [side * (width / 2 - .085), 0, 0], [side * (width / 2 + .015), 0, 0], .04, metal, 6);
  }
  const nozzlePoints = Array.from({ length: Math.round(width * 6) }, (_, nozzleIndex) => ({ position: [-width / 2 + .15 + nozzleIndex * (width - .3) / (Math.round(width * 6) - 1), -.03, 0] }));
  instances(cover, new THREE.CylinderGeometry(.013, .01, .045, 10), surface('#374c50', 0, .73), nozzlePoints, 'downward-distribution-nozzles');
  cylinder(pad, [width / 2 - .035, .43, 0], [width / 2 + .1, .43, 0], .052, metal, 6);
}

export function tankDetails(station, tank) {
  const steel = surface('#a2adb0', 1, .4);
  const rubber = surface('#344246', 0, .87);
  box(tank, [.676, .014, .575], [0, .04, 0], steel, .003);
  for (const vertical of [.18, .48]) {
    box(tank, [.676, .016, .008], [0, vertical, .288], steel, .002);
    box(tank, [.008, .016, .575], [.339, vertical, 0], steel, .002);
  }
  fasteners(tank, [-1, 1].flatMap(horizontal => [-1, 1].map(forward => [horizontal * .29, .686, forward * .245])), 'y', .014);
  for (const side of [-1, 1]) {
    cylinder(tank, [side * .075, .72, 0], [side * .075, .765, 0], .012, steel, 10);
    cylinder(tank, [-.075, .765, 0], [.075, .765, 0], .012, steel, 10);
    box(tank, [.09, .035, .07], [.2, .12 + (side + 1) * .21, .31], rubber, .006);
  }
  for (let markIndex = 0; markIndex < 7; markIndex++) box(tank, [.027, .006, .007], [.254, .16 + markIndex * .055, .31], '#eff1e7', .001);
  cylinder(tank, [.31, .16, .01], [.4, .16, .01], .044, steel, 6);
  cylinder(tank, [0, .14, .27], [0, .14, .34], .053, steel, 6);
  cylinder(tank, [-.19, .63, -.12], [-.19, .77, -.12], .027, steel, 6);
  pipe(tank, [[-.19, .77, -.12], [-.19, .86, -.12], [-.27, .86, -.12], [-.27, .78, -.12]], .019, steel, 'tank-vent-gooseneck');
  pipe(tank, [[-.23, .42, -.28], [-.23, .42, -.41], [-.23, .17, -.41]], .021, steel, 'make-up-water-inlet');
  cylinder(tank, [-.23, .42, -.27], [-.23, .42, -.33], .038, steel, 6);
  cylinder(tank, [-.23, .29, -.41], [-.23, .36, -.41], .038, steel, 6);
  box(tank, [.11, .012, .027], [-.23, .355, -.36], '#477b87', .005);
  box(station, [.73, .035, .5], [0, .16, .66], steel, .005);
  for (const horizontal of [-.27, .27]) {
    box(station, [.12, .05, .34], [horizontal, .2, .66], rubber, .008);
    fasteners(station, [[horizontal, .23, .53], [horizontal, .23, .79]], 'y', .015);
  }
}

export function dischargeDetails(parent, position) {
  const metal = surface('#a5b2b3', 1, .35);
  const assembly = group(parent, position, 'pump-discharge-check-valve-and-gauge');
  cylinder(assembly, [-.08, 0, 0], [.08, 0, 0], .044, metal, 6);
  cylinder(assembly, [-.05, 0, 0], [.05, 0, 0], .055, metal, 18);
  cylinder(assembly, [0, .02, 0], [0, .074, 0], .037, metal, 6);
  box(assembly, [.047, .008, .012], [0, .082, 0], '#273d42', .001);
  cylinder(assembly, [-.21, 0, 0], [-.21, .075, 0], .014, metal, 10);
  cylinder(assembly, [-.21, .058, 0], [-.21, .085, 0], .024, metal, 6);
  const gauge = detailPart(assembly, 'PressureGauge', { position: [-.21, .18, 0], scale: 1.2 });
  assembly.userData.ready = gauge.userData.ready;
  return assembly;
}

export function cabinetConstruction(shell, inside, door, height = 1.8) {
  const extra = height - 1.8;
  const zinc = surface('#abb8b9', 1, .42);
  const insulation = surface('#d1d6cf', 0, .72);
  const dark = surface('#33444a', 0, .76);
  for (const side of [-1, 1]) {
    box(shell, [.028, 1.77 + extra, .03], [side * .563, 1.02 + extra / 2, .236], dark, .005);
    const slotPlacements = Array.from({ length: 34 + Math.floor(extra / .044) }, (_, slotIndex) => ({ position: [side * .501, .28 + slotIndex * .044, -.1] }));
    instances(shell, new THREE.BoxGeometry(.046, .014, .012), dark, slotPlacements, 'slotted-wiring-duct');
    for (const vertical of [.17, 1.9 + extra]) box(shell, [.025, .03, .42], [side * .563, vertical, .005], zinc, .003);
  }
  fasteners(inside, [-.44, .44].flatMap(horizontal => [.07, .82 + extra / 2, 1.61 + extra].map(vertical => [horizontal, vertical, .012])), 'z', .012);
  for (const vertical of [.14, 1.88 + extra]) box(shell, [1.13, .028, .03], [0, vertical, .236], dark, .004);
  box(door, [1.13, 1.71 + extra, .014], [.61, .9 + extra / 2, -.025], zinc, .006);
  for (const vertical of [.2, .88 + extra / 2, 1.56 + extra]) cylinder(door, [.035, vertical, -.022], [.035, vertical + .13, -.022], .021, zinc, 12);
  for (const horizontal of [.055, 1.165]) box(door, [.022, 1.68 + extra, .018], [horizontal, .9 + extra / 2, -.04], dark, .005);
  for (const vertical of [.065, 1.735 + extra]) box(door, [1.12, .022, .018], [.61, vertical, -.04], dark, .005);
  fasteners(door, [.1, 1.12].flatMap(horizontal => [.12, 1.68 + extra].map(vertical => [horizontal, vertical, -.043])), 'z', .011);
  for (let glandIndex = 0; glandIndex < 5; glandIndex++) {
    const horizontal = -.36 + glandIndex * .18;
    cylinder(shell, [horizontal, .08, .07], [horizontal, .15, .07], .029, dark, 6);
    cylinder(shell, [horizontal, .061, .07], [horizontal, .09, .07], .021, insulation, 12);
  }
  pipe(door, [[.11, .17, -.061], [.23, .1, -.07], [.28, .22, -.068]], .006, '#89a84b', 'door-protective-earth-bond');
  for (const horizontal of [.42, .61, .8]) {
    cylinder(door, [horizontal, .76, .02], [horizontal, .76, .056], .035, dark, 20);
    cylinder(door, [horizontal, .76, .057], [horizontal, .76, .071], .024, surface(horizontal === .42 ? '#6d9370' : horizontal === .61 ? '#a25742' : '#516671', 0, .38), 20);
  }
}
