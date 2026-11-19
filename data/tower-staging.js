export function towerStaging(quantity = {}) {
  const systems = Math.max(1, Math.min(6, Math.round(Number(quantity.systems) || 1)));
  const fans = Math.max(systems, Math.min(8, Math.round(Number(quantity.fans) || 3)));
  const branches = Array.from({ length: systems }, () => []);
  for (let index = 0; index < fans; index++) branches[Math.floor(index * systems / fans)].push(index);
  const standby = branches.flatMap(members => members.length > 1 ? [members[0]] : []);
  return { systems, fans, branches, standby };
}
