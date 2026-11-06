export function terminalBranch(floor, supplyPort, returnPort) {
  const valve = [3.35, floor + 2.48, -2.8];
  return {
    valve,
    supply: [[4.3,floor+2.66,1.6],[4.3,floor+2.48,1.6],[4.3,floor+2.48,-2.8],[2.4,floor+2.48,-2.8],[2.4,floor+2.72,-2.8],[1.23,floor+2.72,-2.8],[1.23,supplyPort[1],-2.8],supplyPort],
    return: [returnPort,[1.23,returnPort[1],returnPort[2]],[1.23,floor+2.6,returnPort[2]],[1.23,floor+2.6,-1.9],[4.6,floor+2.6,-1.9],[4.6,floor+2.6,1.2],[4.6,floor+2.56,1.2]],
    actuatorClearance: { center: [3.35,floor+2.65,-2.8], size: [.32,.28,.26] }
  };
}
