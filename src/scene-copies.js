import * as THREE from 'three';

export function sceneCopies(parent, name, sources, { omit = () => false } = {}) {
  const root = new THREE.Group();
  root.name = name;
  parent.add(root);
  const copies = [];
  const build = () => {
    const holder = new THREE.Group(), pairs = [], targets = new Map();
    holder.name = name + '-' + (copies.length + 2);
    const clone = source => {
      if (source.isCSS2DObject || source.isSprite || omit(source)) return null;
      const data = source.userData;
      let target;
      try { source.userData = {}; target = source.clone(false); }
      finally { source.userData = data; }
      pairs.push({ source, target });
      targets.set(source, target);
      for (const child of source.children) { const next = clone(child); if (next) target.add(next); }
      return target;
    };
    for (const source of sources()) { const target = clone(source); if (target) holder.add(target); }
    root.add(holder);
    const copy = { holder, pairs, targets, clone };
    copies.push(copy);
    return copy;
  };
  return {
    root,
    copies,
    update(count, position, adjust) {
      while (copies.length < count) build();
      root.visible = count > 0;
      copies.forEach((copy, index) => {
        copy.holder.visible = index < count;
        if (!copy.holder.visible) return;
        copy.holder.position.fromArray(position(index + 1));
        for (const pair of copy.pairs) {
          const { source, target } = pair;
          for (const child of source.children) if (!copy.targets.has(child)) {
            const added = copy.clone(child);
            if (added) target.add(added);
          }
          const parent = copy.targets.get(source.parent);
          if (parent && target.parent !== parent) parent.add(target);
          target.position.copy(source.position);
          target.quaternion.copy(source.quaternion);
          target.scale.copy(source.scale);
          target.visible = source.visible;
          if (source.material) target.material = source.material;
          adjust?.(pair, index + 1);
        }
      });
    },
  };
}
