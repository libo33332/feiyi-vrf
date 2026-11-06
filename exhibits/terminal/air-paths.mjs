import { AIR_RISERS } from './layout.mjs';

const supplyRiser=AIR_RISERS.supply,returnRiser=AIR_RISERS.return;

export const AIR_NODES={
 outside:[-2.8,2.25,-4.91],mix:[-2.8,2.25,-2.1],inlet:[-1.45,1.1,-2.1],outlet:[2.75,1.1,-2.1],
 returnGrilles:[[-.2,5.48,1.35],[4.6,5.48,1.35]],split:[-4.0,2.75,-3.65],exhaust:[5.35,2.75,-4.91],
 diffusers:[[-1.4,5.82,-.3],[3.25,5.82,-.3]],
 inletDamper:[-2.55,1.1,-2.1],outletDamper:[3.4,1.1,-2.1],
 inletPressure:[-1.85,1.34,-1.72],outletPressure:[3.06,1.34,-1.72]
};
export const AIR_COLORS={outdoor:"#16a885",supply:"#318bdf",return:"#d3a548",exhaust:"#cf7356",recirculated:"#d3a548",mixed:"#36aaa9"};
export const AIR_PATHS=[
 {id:"outdoor",flow:"outdoor",points:[AIR_NODES.outside,AIR_NODES.mix],size:[.44,.34]},
 {id:"mixed",flow:"mixed",points:[AIR_NODES.mix,[-3.35,2.25,-2.1],[-3.35,1.1,-2.1],AIR_NODES.inlet],size:[.46,.36]},
 {id:"treatment",flow:"mixed",points:[AIR_NODES.inlet,AIR_NODES.outlet],open:true},
 {id:"supply",flow:"supply",points:[AIR_NODES.outlet,[4.15,1.1,-2.1],[4.15,2.65,-2.1],[4.15,2.65,supplyRiser.depth],[supplyRiser.horizontal,2.65,supplyRiser.depth],[supplyRiser.horizontal,6.05,supplyRiser.depth],[supplyRiser.horizontal,6.05,2.35],[3.6,6.05,2.35]],size:[.56,.4]},
 ...AIR_NODES.diffusers.map((outlet,index)=>({id:`supply-${index}`,flow:"supply",share:.5,points:[[outlet[0],6.05,2.35],[outlet[0],6.05,outlet[2]],outlet],size:[.32,.26]})),
 ...AIR_NODES.returnGrilles.map((inlet,index)=>({id:`return-${index}`,flow:"return",share:.5,points:[inlet,[inlet[0],5.55,1.35],[inlet[0],5.55,3.1]],size:[.32,.26]})),
 {id:"return",flow:"return",points:[[4.6,5.55,3.1],[returnRiser.horizontal,5.55,3.1],[returnRiser.horizontal,5.55,returnRiser.depth],[returnRiser.horizontal,2.75,returnRiser.depth],[returnRiser.horizontal,2.75,-3.65],AIR_NODES.split],size:[.48,.34]},
 {id:"recirculated",flow:"recirculated",points:[AIR_NODES.split,[-2.8,2.75,-3.65],[-2.8,2.75,-2.1],AIR_NODES.mix],size:[.4,.3]},
 {id:"exhaust",flow:"exhaust",points:[AIR_NODES.split,[AIR_NODES.split[0],2.75,-4.3],[5.35,2.75,-4.3],AIR_NODES.exhaust],size:[.36,.28]}
];
