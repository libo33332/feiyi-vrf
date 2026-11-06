export function towerBranches(horizontal, height, inlets) {
  const split = [horizontal, height, -0.12];
  return {
    inletValve: [horizontal, height, 0.35],
    stem: [[horizontal, height, 0.95], split],
    split,
    branches: inlets.map(inlet => [split, [inlet[0], height, split[2]], [inlet[0], height, inlet[2]], inlet])
  };
}
