import { THREE, box, cyl, mat } from "../../../src/scene-kit.js";

export function fitFq11Face(parent, horizontal, height, size) {
  const width = size.x * .86;
  const panelHeight = size.y * .8;
  const group = new THREE.Group();
  group.name = "FQ11-photo-reference-ventilation-face";
  group.position.set(horizontal, height, size.z + .0006);
  parent.add(group);
  box(group, [width, panelHeight, .0005], [0, 0, -.0002], mat("#263138", { rough: .8 }));
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -panelHeight / 2);
  shape.lineTo(width / 2, -panelHeight / 2);
  shape.lineTo(width / 2, panelHeight / 2);
  shape.lineTo(-width / 2, panelHeight / 2);
  shape.closePath();
  const spacing = width / 12;
  const radius = spacing * .39;
  for (let row = -9; row <= 9; row += 1) {
    for (let column = -4; column <= 4; column += 1) {
      const centerX = (column + Math.abs(row % 2) * .5) * spacing;
      const centerY = row * spacing * .87;
      if (Math.abs(centerY) + radius > panelHeight * .4) continue;
      const hole = new THREE.Path();
      for (let corner = 0; corner < 6; corner += 1) {
        const angle = -corner * Math.PI / 3 + Math.PI / 6;
        const pointX = centerX + Math.cos(angle) * radius;
        const pointY = centerY + Math.sin(angle) * radius;
        if (corner === 0) hole.moveTo(pointX, pointY);
        else hole.lineTo(pointX, pointY);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .0008, bevelEnabled: false, curveSegments: 1 }), mat("#aebbc0", { rough: .38, metal: .55 }));
  face.castShadow = true;
  face.receiveShadow = true;
  face.userData.keep = true;
  group.add(face);
  for (const side of [-1, 1]) for (const vertical of [-1, 1]) {
    const point = [side * width * .41, vertical * panelHeight * .45, .0012];
    cyl(group, .002, .001, point, mat("#435057", { metal: .65 }), { axis: "z", segments: 10 });
    box(group, [.0026, .0005, .0004], [point[0], point[1], .0019], mat("#17262b"));
  }
}
