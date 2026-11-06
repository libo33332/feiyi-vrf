import * as THREE from "three";

export function displaySurface(parent, width, height, position, { background = "#132d35", color = "#b5f3dc", maxFontSize = 100 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.max(32, Math.round(768 * height / width));
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.position.set(...position);
  parent.add(mesh);
  let previous = "";
  return {
    mesh,
    update(lines, tint = color) {
      const next = JSON.stringify([lines, tint]);
      if (next === previous) return;
      previous = next;
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = tint;
      context.textAlign = "center";
      context.textBaseline = "middle";
      const lineHeight = canvas.height / lines.length;
      lines.forEach((line, index) => {
        context.font = `${index === 0 ? 600 : 500} ${Math.min(maxFontSize, lineHeight * .59)}px "Microsoft YaHei",sans-serif`;
        context.fillText(line, canvas.width / 2, lineHeight * (index + .5), canvas.width * .92);
      });
      texture.needsUpdate = true;
    }
  };
}
