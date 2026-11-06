import { THREE, mat } from "../../../src/scene-kit.js";
import { PRODUCTS } from "../../../src/product-models.js";
import { publicProduct, productReady } from "./public-products.js";

const rows = {
  tower:[['FQ31',-.5,.47],['FQ32',-.42,.47],['FQ22',-.34,.47],['FQ23',-.18,.47],['FQ24',0,.47]],
  terminal:[['FQ31',-.4,.45],['FQ32',-.32,.45],['FQ22',-.24,.45],['FQ23',-.08,.45],['FQ24',.1,.45],['FQ12',.32,.45]],
  valves:[['FQ31',-.7,.7],['FQ32',-.52,.7],['FQ22',-.34,.7],['FQ23',-.08,.7],['FQ11',.28,.7],['FQ71A',.65,.7]],
  floorValve:[['FQ71A',0,.24]],
  room:[]
};
const connectors = {
  FQ31: [[-.003,.114,.046],[.003,.114,.046],[-.003,.011,.046],[.003,.011,.046]],
  FQ32: [[-.003,.112,.038],[.003,.112,.038],[-.003,.009,.041],[.003,.009,.041]],
  FQ22: [[-.003,.114,.046],[.003,.114,.046],[-.003,.011,.046],[.003,.011,.046]],
  FQ23: [[-.021,.097,.022],[-.017,.097,.022],[-.026,.005,.043],[-.008,.005,.043],[.01,.005,.043],[.028,.005,.043]],
  FQ24: [[-.025,.094,.048],[.025,.094,.048],[-.025,.009,.048],[.025,.009,.048]],
  FQ11: [[0,.017,.022],[.005,.017,.022],[0,.134,.029]],
  FQ71A: [[-.095,.071,.020],[-.095,.029,.020],[.095,.071,.020],[.095,.029,.020]]
};
const colors=['#bd3e35','#2457c5','#32383c','#758088'];

function conductor(parent, points, color) {
  const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  const cable=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.0012,6,false),mat(color));
  cable.userData.keep=true;
  parent.add(cable);
}

export function mountCabinetProducts(cabinet, kind, ducts) {
  const assembly=new THREE.Group();
  assembly.name='actual-cabinet-products';
  assembly.position.set(0,cabinet.h/2,-cabinet.d/2+.026);
  cabinet.g.add(assembly);
  const records=[];
  const ready=Promise.all(rows[kind].map(([id,horizontal,height])=>new Promise((resolve,reject)=>{
    const definition=PRODUCTS.find(product=>product.id===id);
    const model=publicProduct(id,1.4);
    model.name='cabinet-'+id;
    model.scale.setScalar(.0014);
    function install() {
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model);
      const center=bounds.getCenter(new THREE.Vector3());
      const size=bounds.getSize(new THREE.Vector3());
      model.position.set(horizontal-center.x,height-center.y,-bounds.min.z);
      model.userData.modelSource=definition.source;
      model.userData.uniformScale=1.4;
      model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;part.userData.keep=true;part.renderOrder=23;}});
      assembly.add(model);
      const points=connectors[id] ?? [];
      const links=[];
      points.forEach((point,index)=>{
        const start=point.map((value,axis)=>value*1.4+model.position.getComponent(axis));
        const side=point[1]>.06?1:-1;
        const available=ducts.map(value=>value*.001).filter(value=>side*(value-start[1])>.018);
        if(!available.length)return;
        const duct=available.sort((first,second)=>Math.abs(first-start[1])-Math.abs(second-start[1]))[0]-side*.021;
        const outlet=id==='FQ71A'?[start[0]+Math.sign(point[0])*.024,start[1],start[2]]:[start[0],start[1],start[2]+.012];
        conductor(assembly,[start,outlet,[outlet[0],duct,.024]],colors[index%colors.length]);
        links.push({start,end:[outlet[0],duct,.024]});
      });
      records.push({id,source:definition.source,size:size.toArray(),uniformScale:1.4,connections:links});
      resolve(model);
    }
    productReady(model).then(install).catch(reject);
  })));
  ready.catch(error=>console.error(error));
  cabinet.g.userData.productModels=records;
  return {assembly,ready};
}
