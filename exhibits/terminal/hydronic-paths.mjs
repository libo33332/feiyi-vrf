export function ahuWaterPaths(ports) {
  return {
    supply:[[-7.05,.6,-2.8],[-7.05,.6,-.75],[ports.sup[0],.6,-.75],ports.sup],
    return:[ports.ret,[ports.ret[0],1.2,-1.0],[-1.2,1.2,-1.0],[-1.2,.85,-1.0],[-7.25,.85,-1.0],[-7.25,.85,-1.9]]
  };
}
