export function cabinetEnvelope(cabinet) {
  const base = { w: cabinet.w, h: cabinet.h };
  const shell = cabinet.g.children.filter(object => object.isMesh).map(object => ({ object, position: object.position.clone(), scale: object.scale.clone() }));
  const door = cabinet.pivot.children.map(object => ({ object, position: object.position.clone(), scale: object.scale.clone() }));
  return (width, height) => {
    if (cabinet.w === width && cabinet.h === height) return;
    const sx = width / base.w, sy = height / base.h;
    for (const { object, position, scale } of shell) {
      object.position.set(position.x * sx, position.y < 0 ? position.y : position.y * sy, position.z);
      object.scale.set(scale.x * sx, scale.y * (position.y < 0 ? 1 : sy), scale.z);
    }
    cabinet.pivot.position.x = -width / 2;
    for (const { object, position, scale } of door) {
      object.position.set(position.x * sx, position.y * sy, position.z);
      const plate = object.geometry?.type === 'PlaneGeometry';
      const isDoor = object.geometry?.parameters?.width > base.w * .9;
      object.scale.set(scale.x * (isDoor ? sx : plate ? Math.min(sx, sy) : 1), scale.y * (isDoor ? sy : plate ? Math.min(sx, sy) : 1), scale.z);
    }
    cabinet.w = width; cabinet.h = height;
    cabinet.tag.position.y = height + .18;
    cabinet.g.userData.enclosure = { width, height, depth: cabinet.d };
  };
}
