import { THREE, group, box, cylinder, path, rail, surface } from './library-geometry.js';
import { cabinetCable, cabinetDuct, cabinetRoute } from '../../src/cabinet-wiring.js';
import { detailPart } from './realism-assets.js';

const steel = surface('#a5afb3', 1, .37);
const zinc = surface('#aeb8bc', 1, .55);
const rubber = surface('#343b3c', 0, .86);
const paint = surface('#aebfbe', 0, .46);
const dark = surface('#41535c', 0, .53);

export function fastener(parent, position, axis = 'z', radius = .012) {
  const root = group(parent, position, 'hex-bolt-and-washer');
  if (axis === 'x') root.rotation.y = Math.PI / 2;
  if (axis === 'y') root.rotation.x = -Math.PI / 2;
  cylinder(root, [0, 0, -.002], [0, 0, .002], radius * 1.45, zinc, 16);
  cylinder(root, [0, 0, .002], [0, 0, radius * .7], radius, steel, 6);
  return root;
}

export function pipeFlange(parent, position, radius = .15, gasketSide = 0) {
  const root = group(parent, position, 'bolted-pipe-flange');
  cylinder(root, [-.028, 0, 0], [.028, 0, 0], radius, zinc, 32);
  cylinder(root, [-.004, 0, 0], [.004, 0, 0], radius * 1.015, rubber, 32);
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4;
    for (const side of [-1, 1]) {
      const bolt = fastener(root, [side * .03, Math.sin(angle) * radius * .79, Math.cos(angle) * radius * .79], 'x', radius * .075);
      if (side < 0) bolt.rotation.y = -Math.PI / 2;
    }
  }
  if (gasketSide) {
    const outline = new THREE.Shape(); outline.absarc(0, 0, radius * .95, 0, Math.PI * 2);
    const bore = new THREE.Path(); bore.absarc(0, 0, .058, 0, Math.PI * 2, true); outline.holes.push(bore);
    const gasket = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: .002, bevelEnabled: false, curveSegments: 24 }), rubber);
    gasket.rotation.y = gasketSide * Math.PI / 2; gasket.position.x = gasketSide * .028;
    gasket.name = 'mating-face-gasket'; root.add(gasket);
  }
  return root;
}

export function pipeSupport(parent, position, height, radius = .055, upright = true) {
  const root = group(parent, position, 'anchored-pipe-saddle');
  if (upright) {
    box(root, [.24, .028, .24], [0, .014, -.19], zinc, .005);
    cylinder(root, [0, .028, -.19], [0, height - radius - .03, -.19], .021, steel, 12);
    for (const side of [-1, 1]) {
      fastener(root, [side * .078, .029, -.112], 'y', .012);
      fastener(root, [side * .078, .029, -.268], 'y', .012);
    }
  }
  box(root, [.05, .04, .21], [0, height - radius - .04, -.1], zinc, .003);
  box(root, [.13, .026, .15], [0, height - radius - .024, 0], zinc, .003);
  const saddle = new THREE.Mesh(new THREE.TorusGeometry(radius + .009, .009, 8, 28), zinc);
  saddle.rotation.y = Math.PI / 2; saddle.position.y = height; root.add(saddle);
  for (const side of [-1, 1]) {
    cylinder(root, [0, height - radius - .04, side * (radius + .016)], [0, height, side * (radius + .016)], .006, steel, 8);
  }
  return root;
}

export function cabinetDetails(cabinet, rows = { supply: 1.86, terminal: .34 }) {
  const root = group(cabinet.inside, [0, 0, 0], 'cabinet-construction-and-services');
  rail(root, [0, rows.supply, .028], .83);
  rail(root, [0, rows.terminal, .028], .83);
  detailPart(root, 'MiniatureBreaker', { position: [-.29, rows.supply, .052], scale: 1.5 });
  detailPart(root, 'Contactor', { position: [-.075, rows.supply, .052], scale: 1.5 });
  detailPart(root, 'DINPowerSupply', { position: [.22, rows.supply, .052], scale: 1.35 });
  detailPart(root, 'TerminalStrip', { position: [-.2, rows.terminal, .052] });
  detailPart(root, 'TerminalStrip', { position: [.16, rows.terminal, .052] });
  for (const side of [-1, 1]) {
    cabinetDuct(root, [.065, cabinet.h - .24, .09], [side * .46, cabinet.h / 2, .061]);
    for (const height of [.1, cabinet.h - .1]) fastener(root, [side * .39, height, .006], 'z', .013);
  }
  for (const height of [rows.supply - .18, rows.gateway - .18, rows.control - .18, rows.terminal + .1].filter(Number.isFinite)) {
    if (height === rows.control - .18 && Math.abs(height - rows.terminal - .1) < .06) continue;
    cabinetDuct(root, [.86, .05, .09], [0, height, .061]);
  }
  for (const height of [.22, cabinet.h / 2, cabinet.h - .22]) {
    cylinder(cabinet.g, [-.55, height - .065, .245], [-.55, height + .065, .245], .019, steel, 14);
    box(cabinet.pivot, [.04, .1, .015], [.027, height, -.009], zinc, .003);
  }
  box(root, [.62, .025, .016], [0, .065, .035], surface('#ac8150', 1, .38), .002);
  for (let index = 0; index < 7; index++) {
    fastener(root, [-.26 + index * .087, .065, .047], 'z', .009);
    cylinder(cabinet.g, [-.34 + index * .11, -.016, .02], [-.34 + index * .11, .025, .02], .025, rubber, 12);
  }
  for (const [index, horizontal] of [-.29, -.075, .2].entries()) {
    cabinetCable(root, cabinetRoute([horizontal, rows.supply - .065, .12], [-.25 + index * .16, rows.terminal + .014, .103], {
      side: -.46 + index * .008, fromY: rows.supply - .18 + index * .007, toY: rows.terminal + .1 + index * .007,
    }), index === 1 ? '#79644e' : '#587d9c');
  }
  cabinetCable(root, [[-.4, .065, .04], [-.46, .065, .04], [-.46, .035, .04]], '#859348', .003);
  for (const side of [-1, 1]) box(cabinet.g, [.095, .035, .47], [side * .47, -.018, 0], rubber, .005);
  return root;
}

export function refineEquipment(asset, kind) {
  const root = group(asset.group, [0, 0, 0], kind + '-construction-details');
  const ready = asset.ready.then(() => {
    for (const part of asset.parts) {
      for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
        if (/galvanized|aluminum|nickel|copper/.test(part.name)) { material.metalness = 1; material.roughness = /aluminum/.test(part.name) ? .5 : .38; }
        if (/powder_coat|actuator_polymer|rubber/.test(part.name)) { material.metalness = 0; material.roughness = /rubber/.test(part.name) ? .86 : .5; }
        if (part.userData.role === 'cover' && (/actuator_polymer|nickel_union/.test(part.name) || kind === 'ahu' && /galvanized_steel/.test(part.name))) {
          material.transparent = false; material.opacity = 1; material.depthWrite = true; material.needsUpdate = true;
        }
      }
    }
  });
  root.userData.ready = ready;
  if (kind === 'ahu') {
    for (const horizontal of [-1.91, -.87, .27, 1.91]) {
      for (const depth of [-.57, .57]) {
        box(root, [.22, .12, .2], [horizontal, -.06, depth], rubber, .012);
        box(root, [.29, .025, .25], [horizontal, -.132, depth], zinc, .004);
        fastener(root, [horizontal - .092, -.117, depth], 'y', .014);
        fastener(root, [horizontal + .092, -.117, depth], 'y', .014);
      }
    }
    for (const horizontal of [-1.75, -1.04, -.02, 1.52]) {
      box(root, [.02, 1.46, .026], [horizontal, .96, .754], rubber, .002);
      for (const height of [.31, 1.62]) fastener(root, [horizontal, height, .775], 'z', .011);
    }
    for (const horizontal of [-1.91, 1.91]) for (const depth of [-.58, .58]) {
      const eye = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 8, 20), zinc);
      eye.position.set(horizontal, 1.77, depth); root.add(eye);
      box(root, [.14, .023, .12], [horizontal, 1.733, depth], zinc, .004);
    }
    box(root, [1.18, .035, 1.22], [-.5, .24, 0], zinc, .008);
    path(root, [[-.45, .22, .63], [-.45, .12, .83], [-.45, -.06, .83]], .024, '#d0d2c9');
  } else {
    for (const horizontal of [-.48, .48]) for (const depth of [-.23, .23]) {
      box(root, [.17, .018, .09], [horizontal, .24, depth], zinc, .003);
      cylinder(root, [horizontal, .25, depth], [horizontal, .68, depth], .009, steel, 10);
      fastener(root, [horizontal, .27, depth], 'y', .015);
      box(root, [.1, .014, .08], [horizontal, .68, depth], zinc, .003);
    }
    box(root, [1.11, .02, .69], [0, -.05, 0], zinc, .003);
    path(root, [[.54, -.035, .25], [.7, -.035, .25], [.7, -.15, .25]], .012, '#ced1c7');
    for (const horizontal of [-.38, -.13, .13, .38]) fastener(root, [horizontal, .16, .327], 'z', .007);
  }
  return root;
}

export function wallMountDetails(parent, size = .2) {
  const root = group(parent, [0, 0, 0], 'recessed-wall-box-detail');
  box(root, [size * .82, size * .82, .009], [0, 0, .013], dark, .004);
  for (const side of [-1, 1]) {
    box(root, [size, .014, .032], [0, side * size * .48, .018], zinc, .003);
    fastener(root, [side * size * .36, 0, .038], 'z', .009);
  }
  return root;
}

export function ductHanger(parent, position, width, height, top = 3.43) {
  const root = group(parent, position, 'threaded-duct-trapeze');
  box(root, [width + .19, .028, .07], [0, -height / 2 - .028, 0], zinc, .003);
  box(root, [width + .03, .012, .065], [0, -height / 2 - .01, 0], rubber, .002);
  for (const side of [-1, 1]) {
    const horizontal = side * (width / 2 + .065);
    cylinder(root, [horizontal, -height / 2 - .05, 0], [horizontal, top - position[1], 0], .007, steel, 10);
    fastener(root, [horizontal, -height / 2 - .015, 0], 'y', .014);
    box(root, [.1, .015, .09], [horizontal, top - position[1], 0], zinc, .003);
  }
  return root;
}

export function fanFrameDetails(parent, width, height, depth = .23) {
  const root = group(parent, [0, 0, 0], 'bolted-fan-module-frame');
  for (const side of [-1, 1]) {
    box(root, [width, .045, depth], [0, side * height / 2, -.17], zinc, .003);
    box(root, [.045, height, depth], [side * width / 2, 0, -.17], zinc, .003);
    for (const vertical of [-1, 1]) fastener(root, [side * (width / 2 - .055), vertical * (height / 2 - .055), -.02], 'z', .013);
  }
  box(root, [.13, .22, .11], [width / 2 - .1, 0, -.32], dark, .015);
  path(root, [[width / 2 - .1, -.12, -.32], [width / 2 - .1, -height / 2 + .08, -.32], [0, -height / 2 + .08, -.32]], .012, '#343d45');
  return root;
}

export function ecFan(parent, position) {
  const root = group(parent, position, 'blender-ec-fan-module');
  const rotor = group(root, [0, 0, 0], 'ec-fan-rotor');
  const detail = detailPart(root, 'ECFan');
  root.userData.ready = detail.userData.ready.then(() => {
    const blades = detail.getObjectByName('ECFanRotor');
    if (!blades) throw new Error('EC 风机缺少独立叶轮');
    detail.updateWorldMatrix(true, true); rotor.attach(blades);
    return root;
  });
  return { root, rotor };
}

export function extractOriginalFan(asset, target) {
  const selectedNames = new Set(['GEO-ahu-fixed-epoxy_blue', 'GEO-ahu-fixed-galvanized_steel', 'GEO-ahu-fixed-rubber_gasket']);
  const region = new THREE.Box3(new THREE.Vector3(.02, .19, -.57), new THREE.Vector3(1.23, 1.34, .73));
  const audit = [];
  function compactGeometry(source, faces) {
    const indices = source.index?.array, used = new Map(), resultIndices = [];
    for (const face of faces) for (let corner = 0; corner < 3; corner++) {
      const original = indices ? indices[face * 3 + corner] : face * 3 + corner;
      if (!used.has(original)) used.set(original, used.size);
      resultIndices.push(used.get(original));
    }
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) {
      const original = attribute.isInterleavedBufferAttribute ? attribute.data.array : attribute.array;
      const stride = attribute.isInterleavedBufferAttribute ? attribute.data.stride : attribute.itemSize, offset = attribute.isInterleavedBufferAttribute ? attribute.offset : 0;
      const values = new original.constructor(used.size * attribute.itemSize);
      for (const [before, after] of used) for (let component = 0; component < attribute.itemSize; component++) values[after * attribute.itemSize + component] = original[before * stride + offset + component];
      geometry.setAttribute(name, new THREE.BufferAttribute(values, attribute.itemSize, attribute.normalized));
    }
    geometry.setIndex(resultIndices); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    return geometry;
  }
  for (const part of asset.parts.filter(object => selectedNames.has(object.name))) {
    const geometry = part.geometry, positions = geometry.attributes.position, indices = geometry.index?.array;
    const owners = [], welded = [], lookup = new Map();
    for (let index = 0; index < positions.count; index++) {
      const key = [positions.getX(index), positions.getY(index), positions.getZ(index)].map(value => Math.round(value / 1e-5)).join(':');
      if (!lookup.has(key)) { lookup.set(key, owners.length); owners.push(owners.length); }
      welded.push(lookup.get(key));
    }
    const find = original => {
      let index = original;
      while (owners[index] !== index) { owners[index] = owners[owners[index]]; index = owners[index]; }
      return index;
    };
    const count = (indices?.length ?? positions.count) / 3;
    for (let face = 0; face < count; face++) {
      const anchor = find(welded[indices ? indices[face * 3] : face * 3]);
      for (let corner = 1; corner < 3; corner++) owners[find(welded[indices ? indices[face * 3 + corner] : face * 3 + corner])] = anchor;
    }
    const components = new Map();
    for (let face = 0; face < count; face++) {
      const key = find(welded[indices ? indices[face * 3] : face * 3]);
      if (!components.has(key)) components.set(key, { faces: [], bounds: new THREE.Box3() });
      const component = components.get(key); component.faces.push(face);
      for (let corner = 0; corner < 3; corner++) component.bounds.expandByPoint(new THREE.Vector3().fromBufferAttribute(positions, indices ? indices[face * 3 + corner] : face * 3 + corner));
    }
    const removed = [], retained = [], chosen = [];
    for (const component of components.values()) {
      if (region.containsBox(component.bounds)) { removed.push(...component.faces); chosen.push(component); }
      else retained.push(...component.faces);
    }
    if (!removed.length) continue;
    const moved = new THREE.Mesh(compactGeometry(geometry, removed), part.material);
    moved.name = 'original-fan-' + part.name.split('fixed-')[1]; moved.position.copy(part.position); moved.quaternion.copy(part.quaternion); moved.scale.copy(part.scale);
    moved.castShadow = part.castShadow; moved.receiveShadow = part.receiveShadow;
    moved.userData.originalFanComponent = true; part.parent.add(moved); target.attach(moved);
    part.geometry = compactGeometry(geometry, retained);
    audit.push({ source: part.name, components: chosen.length, removedTriangles: removed.length, retainedTriangles: retained.length });
  }
  target.userData.originalFanExtraction = audit;
  return audit;
}

export function waterCabinetDetails(parent, modern) {
  const root = group(parent, [0, 0, 0], 'water-cooled-cabinet-service-details');
  const casing = surface(modern ? '#c3d0ca' : '#b7b8a8', 0, modern ? .46 : .67);
  for (const side of [-1, 1]) {
    box(root, [.025, 2.19, 1.21], [side * 1.082, 1.31, 0], casing, .004);
    box(root, [.035, 2.2, .024], [side * 1.107, 1.31, .29], rubber, .002);
    for (const height of [.38, 1.38, 2.28]) for (const depth of [-.47, .48]) fastener(root, [side * 1.11, height, depth], 'x', .014);
    box(root, [.21, .06, 1.1], [side * .86, -.005, 0], rubber, .008);
    for (const depth of [-.49, .49]) fastener(root, [side * .86, .035, depth], 'y', .017);
  }
  box(root, [2.04, .01, .025], [0, 1.565, .707], rubber, .002);
  box(root, [2.04, .034, .025], [0, .264, .707], rubber, .002);
  for (const horizontal of [-.84, .84]) {
    box(root, [.09, .21, .034], [horizontal, 1.39, .77], dark, .012);
    box(root, [.025, .14, .05], [horizontal, 1.39, .795], steel, .01);
    for (const height of [.31, 1.59, 2.36]) fastener(root, [horizontal, height, .734], 'z', .014);
  }
  const panel = group(root, [.75, 2.09, .69], 'unit-controller-display');
  box(panel, [.29, .29, .04], [0, 0, 0], dark, .012);
  detailPart(panel, 'DigitalMeter', { position: [0, .015, .022], scale: 1.65 });
  for (const side of [-1, 1]) cylinder(panel, [side * .065, -.11, .02], [side * .065, -.11, .04], .018, side < 0 ? '#657d69' : '#af594d', 16);
  for (const height of [.46, .88]) {
    cylinder(root, [-1.21, height, -.25], [-1.07, height, -.25], .073, zinc, 24);
    pipeFlange(root, [-1.17, height, -.25], .112);
  }
  for (const side of [-1, 1]) {
    box(root, [.77, .025, .045], [0, 2.463, side * .273], paint, .004);
    box(root, [.045, .025, .55], [side * .373, 2.463, 0], paint, .004);
  }
  for (const horizontal of [-.89, .89]) for (const depth of [-.48, .48]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.047, .012, 8, 24), zinc);
    eye.position.set(horizontal, 2.49, depth); root.add(eye);
  }
  return root;
}
