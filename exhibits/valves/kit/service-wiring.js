import { THREE } from "../../../src/scene-kit.js";

export function routeServiceWires(detail, ducts, height, scale) {
  return detail.ready.then(() => {
    const upper = Math.min(...ducts.filter(value => value * .001 > height)) * .001 - .014;
    const lower = Math.max(...ducts.filter(value => value * .001 < height)) * .001 + .014;
    if (!Number.isFinite(upper) || !Number.isFinite(lower)) return;
    detail.group.updateWorldMatrix(true, true);
    const inverse = detail.group.matrixWorld.clone().invert();
    detail.parts.filter(part => /wire_|pe_yellow|rubber_gasket/.test(part.name)).forEach(part => {
      const transform = new THREE.Matrix4().multiplyMatrices(inverse, part.matrixWorld);
      const undo = transform.clone().invert();
      const geometry = part.geometry.clone();
      const positions = geometry.attributes.position;
      const points = Array.from({ length: positions.count }, (_, index) => new THREE.Vector3().fromBufferAttribute(positions, index).applyMatrix4(transform));
      let minimum = Infinity, maximum = -Infinity;
      for (const point of points) {
        minimum = Math.min(minimum, point.y);
        maximum = Math.max(maximum, point.y);
      }
      points.forEach((point, index) => {
        if (point.y > .09 && maximum > .09) point.y = .09 + (point.y - .09) * ((upper - height) / scale - .09) / (maximum - .09);
        if (point.y < -.09 && minimum < -.09) point.y = -.09 + (point.y + .09) * ((lower - height) / scale + .09) / (minimum + .09);
        point.applyMatrix4(undo);
        positions.setXYZ(index, point.x, point.y, point.z);
      });
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      part.geometry = geometry;
    });
    detail.group.userData.wireDucts = [lower, upper];
  });
}
