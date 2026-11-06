import {COOLING_RISERS,CHILLED_RISERS} from './hydronic-layout.mjs';

export const PLANT_LAYOUT={
 chillers:[[-3.5,.16,-2.4],[-3.5,.16,.9]],
 chilledPumps:[[1.7,0,-3.4],[1.7,0,.1]],
 coolingPumps:[[1.7,0,-1.8],[1.7,0,1.7]],
 cabinet:{at:[-7.65,.18,2.25],rotY:0,w:2,h:2.8,d:.46},
 supplyIsolation:[2.8,3.1,2.85],returnIsolation:[4.3,1.6,-1.9]
};

const route=(id,network,points,extras={})=>({id,network,points,radius:network.startsWith('cooling')?.065:.07,...extras});

export function plantWaterRoutes(units,tower,roof){
 const split=[-4.7,roof+2.9,-.75];
 const common=[
  route('supply-main','chilledSupply',[[-5.6,3.1,units[0].plant.ports.evapOut[2]],[-5.6,3.1,2.85],[4.55,3.1,2.85],[4.55,3.1,-2.8],[4.55,CHILLED_RISERS.supplyBase,-2.8]]),
  route('return-main','chilledReturn',[[4.3,.85,units[0].chilledPump.inlet[2]],[4.3,.85,units[1].chilledPump.inlet[2]]]),
  route('cooling-supply-main','coolingSupply',[tower.outlet,[tower.outlet[0],tower.outlet[1],.75],[COOLING_RISERS.supply[0],tower.outlet[1],.75],[COOLING_RISERS.supply[0],tower.outlet[1],-4.4],[COOLING_RISERS.supply[0],.65,-4.4],[5.1,.65,-4.4],[5.1,.65,units[1].coolingPump.inlet[2]]]),
  route('cooling-return-main','coolingReturn',[[-7,2.65,units[1].plant.ports.condOut[2]-.38],[-7,2.65,-4.4],[COOLING_RISERS.return[0],2.65,-4.4],[COOLING_RISERS.return[0],roof+2.9,-4.4],[-4.7,roof+2.9,-4.4],split]),
  ...(tower.inlets??[tower.inlet]).map((inlet,index)=>route('tower-feed-'+index,'coolingReturn',[split,[inlet[0],roof+2.9,split[2]],inlet],{radius:.045}))
 ];
 const branches=units.map(({plant,chilledPump,coolingPump},index)=>{
  const ports=plant.ports,chilledDepth=chilledPump.outlet[2],coolingDepth=coolingPump.outlet[2];
  return [
   route('evap-out-'+index,'chilledSupply',[ports.evapOut,[-5.6,ports.evapOut[1],ports.evapOut[2]],[-5.6,3.1,ports.evapOut[2]]],{valves:[{at:[-5.6,2.35,ports.evapOut[2]],along:'y',role:'蒸发器出水'}]}),
   route('chilled-suction-'+index,'chilledReturn',[[4.3,.85,chilledPump.inlet[2]],[4.3,chilledPump.inlet[1],chilledPump.inlet[2]],chilledPump.inlet],{valves:[{at:[2.98,chilledPump.inlet[1],chilledPump.inlet[2]],role:'冷冻泵入口'}],strainers:[[3.7,chilledPump.inlet[1],chilledPump.inlet[2]]]}),
   route('chilled-discharge-'+index,'chilledDischarge'+index,[chilledPump.outlet,[chilledPump.outlet[0],1.65,chilledDepth],[-6.1,1.65,chilledDepth],[-6.1,1.65,ports.evapIn[2]],[-6.1,ports.evapIn[1],ports.evapIn[2]],ports.evapIn],{valves:[{at:[.5,1.65,chilledDepth],role:'冷冻泵出口'},{at:[-4.5,1.65,chilledDepth],role:'蒸发器进水'}],checks:[[1.1,1.65,chilledDepth]]}),
   route('cond-out-'+index,'coolingReturn',[ports.condOut,[-5.35,ports.condOut[1],ports.condOut[2]],[-5.35,ports.condOut[1],ports.condOut[2]-.38],[-7,ports.condOut[1],ports.condOut[2]-.38],[-7,2.65,ports.condOut[2]-.38]],{valves:[{at:[-7,1.75,ports.condOut[2]-.38],along:'y',role:'冷凝器出水'}]}),
   route('cooling-suction-'+index,'coolingSupply',[[5.1,.65,coolingPump.inlet[2]],[5.1,coolingPump.inlet[1],coolingPump.inlet[2]],coolingPump.inlet],{valves:[{at:[2.98,coolingPump.inlet[1],coolingPump.inlet[2]],role:'冷却泵入口'}],strainers:[[3.7,coolingPump.inlet[1],coolingPump.inlet[2]]]}),
   route('cooling-discharge-'+index,'coolingDischarge'+index,[coolingPump.outlet,[coolingPump.outlet[0],2.15,coolingDepth],[-6.6,2.15,coolingDepth],[-6.6,2.15,ports.condIn[2]],[-6.6,ports.condIn[1],ports.condIn[2]],ports.condIn],{valves:[{at:[.5,2.15,coolingDepth],role:'冷却泵出口'},{at:[-4.5,2.15,coolingDepth],role:'冷凝器进水'}],checks:[[1.1,2.15,coolingDepth]]})
  ];
 });
 return {common,branches};
}
