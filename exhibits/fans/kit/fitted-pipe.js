import * as THREE from "three";
import { pipe as basePipe } from "../../../src/scene-kit.js";

export function pipe(parent, points, radius, color, options={}) {
  if(color==="#2b2f33") {const route=new THREE.Group();route.name="concealed-power-route";parent.add(route);return route;}
  const { gaps=[], ...settings } = options;
  if (!gaps.length) return basePipe(parent,points,radius,color,settings);
  const expanded = [points[0]];
  for (const end of points.slice(1)) {
    let current = expanded.at(-1);
    for (const axis of [0,2,1]) {
      if (current[axis] === end[axis]) continue;
      current = [...current];
      current[axis] = end[axis];
      expanded.push(current);
    }
  }
  const runs = [];
  let run = [expanded[0]];
  for (let index=1;index<expanded.length;index++) {
    const start = new THREE.Vector3(...expanded[index-1]);
    const end = new THREE.Vector3(...expanded[index]);
    const delta = end.clone().sub(start);
    const distance = delta.length();
    const direction = delta.clone().normalize();
    const intervals = gaps.map(gap=>{
      const offset = new THREE.Vector3(...gap.at).sub(start);
      const along = offset.dot(direction);
      const separation = offset.clone().addScaledVector(direction,-along).length();
      return separation<.001 && along>=0 && along<=distance ? [along-gap.length/2,along+gap.length/2] : null;
    }).filter(Boolean).sort((first,second)=>first[0]-second[0]);
    let previous = 0;
    for (const [begin,finish] of intervals) {
      if(begin<previous-.001 || begin<0 || finish>distance) throw new Error("Inline fitting overlaps a bend or another fitting");
      run.push(start.clone().addScaledVector(direction,begin).toArray());
      if(run.length>1) runs.push(run);
      run=[start.clone().addScaledVector(direction,finish).toArray()];
      previous=finish;
    }
    run.push(end.toArray());
  }
  if(run.length>1) runs.push(run);
  const group = new THREE.Group();
  group.name = "fitted-pipe";
  group.userData.gaps = gaps;
  parent.add(group);
  runs.forEach(points=>basePipe(group,points,radius,color,settings));
  return group;
}
