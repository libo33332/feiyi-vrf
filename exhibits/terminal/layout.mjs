export const AIR_RISERS = {
  supply:{horizontal:-5.15,depth:.75,width:.56,thickness:.4},
  return:{horizontal:-6.05,depth:-.35,width:.48,thickness:.34}
};

export const TERMINAL_LAYOUT = {
  service: { left:-8.1, right:-4.2, front:1.5, cabinet:[-7.78,.6], cable:-7.78 },
  supply:-7.05, return:-7.25, drain:-7.6,
  rooms:[{number:"01",center:-3.2,thermostat:-2.85,sensor:-3.47},{number:"02",center:3.6,thermostat:2.2,sensor:1.67}],
  ahu:[.65,0,-2.1],
  penetrations:[
    {left:-7.17,right:-6.93,back:-2.92,front:-2.68},
    {left:-7.37,right:-7.13,back:-2.02,front:-1.78},
    {left:-7.69,right:-7.51,back:-2.29,front:-2.11},
    {left:-7.86,right:-7.70,back:1.12,front:1.28},
    ...Object.entries(AIR_RISERS).map(([kind,riser])=>({left:riser.horizontal-riser.width/2-.06,right:riser.horizontal+riser.width/2+.06,back:riser.depth-riser.thickness/2-.06,front:riser.depth+riser.thickness/2+.06,air:true,kind}))
  ]
};

export const leftPoint = point => [-2.75-point[0],point[1],point[2]];
