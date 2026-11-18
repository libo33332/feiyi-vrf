import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const bounded=clamp(value);return bounded*bounded*(3-2*bounded);};
const blend=(first,second,radius)=>{const amount=clamp(.5+.5*(second-first)/radius);return second+(first-second)*amount-radius*amount*(1-amount);};
const fingers=[
  {name:'index',points:[[.15,.139,.08],[.016,.148,.08],[-.077,.147,.074],[-.149,.144,.066]],radii:[.034,.032,.027,.023]},
  {name:'middle',points:[[.13,.048,.08],[-.014,.049,.08],[-.115,.047,.073],[-.189,.044,.063]],radii:[.036,.033,.029,.024]},
  {name:'ring',points:[[.145,-.045,.077],[.01,-.051,.075],[-.08,-.06,.067],[-.148,-.067,.058]],radii:[.034,.031,.027,.022]},
  {name:'little',points:[[.18,-.127,.064],[.07,-.143,.063],[-.002,-.155,.055],[-.055,-.163,.048]],radii:[.029,.026,.023,.019]},
  {name:'thumb',points:[[.35,-.12,.071],[.254,-.211,.066],[.154,-.246,.052],[.075,-.231,.035]],radii:[.06,.042,.034,.027]}
].map(finger=>({...finger,points:finger.points.map(point=>new THREE.Vector3(...point))}));
const ellipsoids=[
  [[.282,.006,.072],[.187,.165,.069]],
  [[.192,.018,.075],[.107,.161,.062]],
  [[.335,-.091,.048],[.113,.09,.067]],
  [[.34,.089,.066],[.105,.073,.057]],
  [[.473,.004,.068],[.122,.095,.054]],
  [[.616,.009,.065],[.177,.112,.059]]
];
const segments=fingers.flatMap((finger,digit)=>finger.points.slice(0,-1).map((start,joint)=>{
  const delta=finger.points[joint+1].clone().sub(start);
  return {digit,joint,start,delta,lengthSquared:delta.lengthSq(),startRadius:finger.radii[joint],endRadius:finger.radii[joint+1]};
}));
let template;

function segmentDistance(position,segment){
  const offset=position.clone().sub(segment.start);
  const amount=clamp(offset.dot(segment.delta)/segment.lengthSquared);
  const center=segment.start.clone().addScaledVector(segment.delta,amount);
  const radius=THREE.MathUtils.lerp(segment.startRadius,segment.endRadius,amount)*(1+.035*Math.cos(amount*Math.PI*2));
  const difference=position.clone().sub(center);difference.z/=.87;
  return {distance:difference.length()-radius,amount,center,radius};
}

function makeSurface(){
  const resolution=96,material=new THREE.MeshBasicMaterial();
  const cubes=new MarchingCubes(resolution,material,false,false,40000);
  const center=[.28,-.035,.055],extent=[.59,.36,.19];
  cubes.isolation=0;
  for(let depth=0;depth<resolution;depth++)for(let vertical=0;vertical<resolution;vertical++)for(let horizontal=0;horizontal<resolution;horizontal++){
    const position=[center[0]+(horizontal/resolution*2-1)*extent[0],center[1]+(vertical/resolution*2-1)*extent[1],center[2]+(depth/resolution*2-1)*extent[2]];
    let distance=1;
    for(const [origin,radii]of ellipsoids){
      const normalized=position.map((value,axis)=>(value-origin[axis])/radii[axis]);
      const length=Math.hypot(...normalized);
      const gradient=Math.hypot(...normalized.map((value,axis)=>value/radii[axis]));
      distance=blend(distance,gradient>1e-8?length*(length-1)/gradient:-Math.min(...radii),.022);
    }
    for(const segment of segments){
      const offsetX=position[0]-segment.start.x,offsetY=position[1]-segment.start.y,offsetZ=position[2]-segment.start.z;
      const amount=clamp((offsetX*segment.delta.x+offsetY*segment.delta.y+offsetZ*segment.delta.z)/segment.lengthSquared);
      const radius=THREE.MathUtils.lerp(segment.startRadius,segment.endRadius,amount)*(1+.035*Math.cos(amount*Math.PI*2));
      const radial=Math.hypot(offsetX-segment.delta.x*amount,offsetY-segment.delta.y*amount,(offsetZ-segment.delta.z*amount)/.87)-radius;
      distance=blend(distance,radial,.012);
    }
    distance=Math.max(distance,position[0]-.747);
    cubes.field[depth*resolution*resolution+vertical*resolution+horizontal]=-distance;
  }
  cubes.update();
  const geometry=new THREE.BufferGeometry();
  const positions=cubes.geometry.attributes.position.array.slice(0,cubes.count*3);
  for(let index=0;index<positions.length;index++)positions[index]=positions[index]*extent[index%3]+center[index%3];
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const welded=mergeVertices(geometry,.00001);
  const neighbors=Array.from({length:welded.attributes.position.count},()=>new Set());
  for(let triangle=0;triangle<welded.index.count;triangle+=3){
    const vertices=[0,1,2].map(corner=>welded.index.getX(triangle+corner));
    for(const vertex of vertices)for(const adjacent of vertices)if(vertex!==adjacent)neighbors[vertex].add(adjacent);
  }
  for(let pass=0;pass<2;pass++){
    const original=welded.attributes.position.array.slice();
    neighbors.forEach((adjacent,index)=>{
      for(let axis=0;axis<3;axis++){
        let total=0;for(const vertex of adjacent)total+=original[vertex*3+axis];
        welded.attributes.position.array[index*3+axis]=THREE.MathUtils.lerp(original[index*3+axis],total/adjacent.size,.24);
      }
    });
  }
  welded.computeVertexNormals();
  geometry.dispose();cubes.geometry.dispose();material.dispose();
  return welded;
}

function transformsFor(gesture){
  const poses={
    relaxed:{flex:[.045,.09,.055],thumb:[.02,.08,.09],opposition:0,spread:0},
    grasp:{flex:[.7,1.32,.86],thumb:[.22,.45,.32],opposition:-.76,spread:.02},
    pinch:{flex:[.9,1.25,.8],index:[.65,1.25,.82],thumb:[.35,.2,.2],opposition:-1.1,spread:.16,adduction:-.35},
    tool:{flex:[.92,1.43,.88],thumb:[.14,.55,.43],opposition:-.94,spread:.02},
    point:{flex:[.94,1.32,.9],index:[.02,.035,.02],thumb:[.14,.45,.27],opposition:-.65,spread:0}
  };
  const pose=poses[gesture];
  return fingers.map((finger,digit)=>{
    const matrices=[];
    let parent=new THREE.Matrix4();
    for(let joint=0;joint<3;joint++){
      const offset=finger.points[joint].clone();if(joint)offset.sub(finger.points[joint-1]);
      const local=new THREE.Matrix4().makeTranslation(offset.x,offset.y,offset.z);
      const angles=digit===4?pose.thumb:digit===0&&pose.index?pose.index:pose.flex;
      if(joint===0){
        if(digit===0)local.multiply(new THREE.Matrix4().makeRotationX(pose.adduction??0));
        local.multiply(new THREE.Matrix4().makeRotationZ(digit===4?pose.opposition:digit===0?pose.spread:0));
      }
      local.multiply(new THREE.Matrix4().makeRotationY(-angles[joint]*(digit===3?1.05:1)));
      parent=parent.clone().multiply(local);
      matrices.push(parent.clone().multiply(new THREE.Matrix4().makeTranslation(-finger.points[joint].x,-finger.points[joint].y,-finger.points[joint].z)));
    }
    return matrices;
  });
}

function bindingFor(position){
  const bindings=fingers.map((finger,digit)=>{
    let closest=null;
    for(const segment of segments.filter(candidate=>candidate.digit===digit)){
      const sample=segmentDistance(position,segment);
      if(!closest||sample.distance<closest.distance)closest={...sample,...segment};
    }
    const direction=finger.points[1].clone().sub(finger.points[0]).normalize();
    const along=position.clone().sub(finger.points[0]).dot(direction);
    const influence=smooth((along+.025)/.095)*(1-smooth((closest.distance+.002)/.045));
    const weights=[0,0,0];weights[closest.joint]=1;
    if(closest.amount<.3&&closest.joint>0){const amount=.5*(1-smooth(closest.amount/.3));weights[closest.joint]-=amount;weights[closest.joint-1]=amount;}
    if(closest.amount>.7&&closest.joint<2){const amount=.5*smooth((closest.amount-.7)/.3);weights[closest.joint]-=amount;weights[closest.joint+1]=amount;}
    return {digit,weights,influence,sample:closest};
  });
  const total=bindings.reduce((sum,binding)=>sum+binding.influence,0);
  if(total>1)bindings.forEach(binding=>{binding.influence/=total;});
  return {digits:bindings.filter(binding=>binding.influence>.00001),sample:bindings.reduce((closest,binding)=>binding.sample.distance<closest.distance?binding.sample:closest,bindings[0].sample)};
}

function makeTemplate(){
  const geometry=makeSurface(),position=geometry.attributes.position;
  const bindings=[],colors=new Float32Array(position.count*4);
  for(let index=0;index<position.count;index++){
    const vertex=new THREE.Vector3().fromBufferAttribute(position,index),binding=bindingFor(vertex);bindings.push(binding);
    const nail=binding.sample.joint===2&&binding.sample.amount>.38&&vertex.z>binding.sample.center.z+binding.sample.radius*.56;
    colors.set(nail?[.96,.99,1,smooth((.747-vertex.x)/.12)]:[.8,.91,.94,smooth((.747-vertex.x)/.12)],index*4);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,4));
  geometry.morphAttributes.position=[];geometry.morphAttributes.normal=[];
  const contacts={};
  for(const gesture of ['relaxed','grasp','pinch','tool','point']){
    const transforms=transformsFor(gesture),posed=new Float32Array(position.array.length);
    for(let index=0;index<position.count;index++){
      const original=new THREE.Vector3().fromBufferAttribute(position,index),binding=bindings[index];
      const destination=original.clone().multiplyScalar(1-binding.digits.reduce((sum,digit)=>sum+digit.influence,0));
      for(const digit of binding.digits)for(let joint=0;joint<3;joint++)if(digit.weights[joint])destination.addScaledVector(original.clone().applyMatrix4(transforms[digit.digit][joint]),digit.influence*digit.weights[joint]);
      posed.set(destination.toArray(),index*3);
    }
    const poseGeometry=new THREE.BufferGeometry();poseGeometry.setIndex(geometry.index.clone());poseGeometry.setAttribute('position',new THREE.BufferAttribute(posed,3));poseGeometry.computeVertexNormals();
    poseGeometry.attributes.position.name=gesture;poseGeometry.attributes.normal.name=gesture;
    geometry.morphAttributes.position.push(poseGeometry.attributes.position);geometry.morphAttributes.normal.push(poseGeometry.attributes.normal);
    const indexTip=fingers[0].points[3].clone().applyMatrix4(transforms[0][2]);
    const thumbTip=fingers[4].points[3].clone().applyMatrix4(transforms[4][2]);
    contacts[gesture]=gesture==='point'?indexTip:gesture==='tool'?new THREE.Vector3(.145,.035,-.028):gesture==='relaxed'?new THREE.Vector3(.06,.04,.04):indexTip.clone().add(thumbTip).multiplyScalar(.5);
    poseGeometry.dispose();
  }
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {geometry,contacts};
}

export function installerHandGeometry(){
  template??=makeTemplate();
  return {geometry:template.geometry.clone(),contacts:Object.fromEntries(Object.entries(template.contacts).map(([key,point])=>[key,point.clone()]))};
}
