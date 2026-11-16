import * as THREE from 'three';
import { installerHandGeometry } from './library-hand-geometry.js';

export function createInstallerHand(){
  const group=new THREE.Group();group.name='soft-translucent-installation-hand';
  const {geometry,contacts}=installerHandGeometry();
  const surface=new THREE.MeshPhysicalMaterial({color:'#7c9eae',vertexColors:true,transparent:true,opacity:.4,roughness:.86,metalness:0,clearcoat:0,depthWrite:false,side:THREE.FrontSide});
  const depthMaterial=new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,alphaTest:.04,colorWrite:false,depthWrite:true,side:THREE.FrontSide});
  const depth=new THREE.Mesh(geometry,depthMaterial);depth.name='installation-hand-depth';depth.renderOrder=98;depth.frustumCulled=false;
  const mesh=new THREE.Mesh(geometry,surface);mesh.name='installation-hand-surface';mesh.renderOrder=99;mesh.frustumCulled=false;group.add(depth,mesh);
  const contact=new THREE.Vector3();
  function blendPoses(weights){
    const total=Object.values(weights).reduce((sum,weight)=>sum+Math.max(0,Number(weight)||0),0)||1;
    contact.set(0,0,0);
    for(const [name,index]of Object.entries(mesh.morphTargetDictionary)){
      const weight=Math.max(0,Number(weights[name])||0)/total;
      mesh.morphTargetInfluences[index]=weight;depth.morphTargetInfluences[index]=weight;
      contact.addScaledVector(contacts[name],weight);
    }
  }
  function pose(grip=0,precision=false,gesture){
    const amount=THREE.MathUtils.clamp(Number(grip)||0,0,1);
    const style=gesture??(precision?'tool':'grasp');
    const weights={relaxed:1-amount,[style]:amount};
    if(style==='relaxed'){weights.relaxed=1;}
    blendPoses(weights);
  }
  function setOpacity(amount){surface.opacity=.4*THREE.MathUtils.clamp(amount,0,1);depth.visible=surface.opacity>.005;mesh.visible=depth.visible;}
  function contactPoint(){return contact.clone();}
  function placeAt(point){group.position.copy(point).sub(contact.clone().multiply(group.scale).applyQuaternion(group.quaternion));}
  pose(0);
  return {group,pose,blendPoses,setOpacity,contactPoint,placeAt,mesh};
}
