export const HYDRONIC_FLOORS = [4.25,7.55,10.85,14.15];
export const CHILLED_RISERS = {supply:[4.55,-2.8],return:[4.3,-1.9],supplyBase:2.8,returnBase:.85,radius:.07};
export const COOLING_RISERS = {supply:[3.2,-4.4],return:[2.7,-4.4]};
export const PLANT_INVENTORY = 'B1：冷水机组 2、冷冻泵 2、冷却泵 2，分别一用一备；电动隔离阀 18（总管 2、两组设备各 8）、泵出口止回阀 4、Y 过滤器 4、低位手动泄水阀 2；变频展示 6 路（泵 4、主机配套 2），左侧控制柜 1；冷冻水供回水总立管 1 对，无独立分集水器。';
export const HYDRONIC_BRANCHES = HYDRONIC_FLOORS.map((floor,index)=>({
  id:index,floor,name:`${index+1}F`,radius:.036,
  supplyEnd:[CHILLED_RISERS.supply[0],floor+2.42,CHILLED_RISERS.supply[1]],
  returnStart:[CHILLED_RISERS.return[0],floor+2.6,CHILLED_RISERS.return[1]]
}));
export const RISER_SEGMENTS=HYDRONIC_BRANCHES.map((branch,index)=>({
  id:index,
  supply:[[CHILLED_RISERS.supply[0],index?HYDRONIC_BRANCHES[index-1].supplyEnd[1]:CHILLED_RISERS.supplyBase,CHILLED_RISERS.supply[1]],branch.supplyEnd],
  return:[branch.returnStart,[CHILLED_RISERS.return[0],index?HYDRONIC_BRANCHES[index-1].returnStart[1]:CHILLED_RISERS.returnBase,CHILLED_RISERS.return[1]]]
}));

export function hydronicPenetrations(elevation) {
  const centers=elevation<=HYDRONIC_FLOORS.at(-1)?[CHILLED_RISERS.supply,CHILLED_RISERS.return]:[];
  centers.push(COOLING_RISERS.supply,COOLING_RISERS.return);
  return centers.map(([horizontal,depth])=>({horizontal,depth,radius:.10,left:horizontal-.10,right:horizontal+.10,back:depth-.10,front:depth+.10}));
}
