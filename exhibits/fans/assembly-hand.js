import * as THREE from "three";

export function createInstallerHand() {
  const group=new THREE.Group();
  group.name="soft-translucent-installation-hand";
  const surface=new THREE.MeshPhysicalMaterial({
    color:"#96bec8",transparent:true,opacity:.44,roughness:.82,
    metalness:0,depthWrite:false,side:THREE.FrontSide
  });
  const palmGeometry=new THREE.SphereGeometry(1,28,20);
  const palm=new THREE.Mesh(palmGeometry,surface);
  palm.position.set(.29,.015,.13);
  palm.scale.set(.23,.235,.10);
  group.add(palm);
  const wrist=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.23,8,20),surface);
  wrist.rotation.z=Math.PI/2;
  wrist.scale.set(1,1,.73);
  wrist.position.set(.56,.015,.14);
  group.add(wrist);
  function softDigit(base,length,radius,thumb=false) {
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(...base),
      new THREE.Vector3(base[0]-length*.4,base[1],base[2]),
      new THREE.Vector3(base[0]-length*.8,base[1],base[2]),
      new THREE.Vector3(base[0]-length,base[1],base[2])
    ]);
    const segments=22;
    const radial=12;
    const geometry=new THREE.TubeGeometry(path,segments,radius,radial,false);
    const digit=new THREE.Mesh(geometry,surface);
    group.add(digit);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(radius,14,10),surface);
    group.add(tip);
    const tangent=new THREE.Vector3();
    const normal=new THREE.Vector3();
    const binormal=new THREE.Vector3();
    const up=new THREE.Vector3(0,1,0);
    let lastGrip=-1;
    function update(grip,precision) {
      const shapeGrip=grip+(precision?.10:0);
      if(shapeGrip===lastGrip)return;
      lastGrip=shapeGrip;
      if(thumb){
        path.points[0].set(...base);
        path.points[1].set(base[0]-.10,base[1]-.04+grip*.08,base[2]-.10);
        path.points[2].set(base[0]-.20,base[1]+grip*.16,base[2]-.17);
        path.points[3].set(base[0]-.29+grip*.05,base[1]+grip*.22,base[2]-.16);
      } else {
        path.points[0].set(...base);
        path.points[1].set(base[0]-length*.43,base[1],base[2]-.025);
        path.points[2].set(base[0]-length*.81+shapeGrip*.07,base[1],base[2]-.04-shapeGrip*.10);
        path.points[3].set(base[0]-length+shapeGrip*.15,base[1],base[2]-.05-shapeGrip*.20);
      }
      path.updateArcLengths();
      const position=geometry.attributes.position;
      const normals=geometry.attributes.normal;
      for(let segment=0;segment<=segments;segment++){
        const amount=segment/segments;
        const center=path.getPointAt(amount);
        tangent.copy(path.getTangentAt(amount));
        normal.crossVectors(tangent,up).normalize();
        binormal.crossVectors(tangent,normal).normalize();
        const taper=1-amount*.21;
        for(let radialIndex=0;radialIndex<=radial;radialIndex++){
          const angle=radialIndex/radial*Math.PI*2;
          const radialNormal=normal.clone().multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle));
          const vertex=center.clone().addScaledVector(radialNormal,radius*taper);
          const vertexIndex=segment*(radial+1)+radialIndex;
          position.setXYZ(vertexIndex,vertex.x,vertex.y,vertex.z);
          normals.setXYZ(vertexIndex,radialNormal.x,radialNormal.y,radialNormal.z);
        }
      }
      position.needsUpdate=true;
      normals.needsUpdate=true;
      geometry.computeBoundingSphere();
      tip.position.copy(path.points[3]);
      tip.scale.setScalar(.79);
    }
    return update;
  }
  const fingers=[.35,.39,.37,.30].map((length,index)=>softDigit([.16,.175-index*.107,.14],length,index===3?.043:.05));
  const thumb=softDigit([.36,-.15,.12],.30,.065,true);
  function pose(grip,precision=false) {
    fingers.forEach(update=>update(grip,precision));
    thumb(grip,precision);
  }
  pose(0);
  return {group,pose};
}
