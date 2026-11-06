import {THREE,canvasTexture} from '../../src/scene-kit.js';

export function installPlantDrives(exhibit,cabinet,interior){
 const inspect=cabinet.inspect;
 cabinet.inspect=()=>{
  inspect();
  const [horizontal,elevation,depth]=cabinet.g.position.toArray();
  exhibit.setView([horizontal+.2,elevation+cabinet.h*.55,depth+5.4],[horizontal,elevation+cabinet.h*.52,depth]);
 };
 const names=['CH-01 主机配套','CH-02 主机配套','CHWP-01 冷冻泵','CHWP-02 冷冻泵','CWP-01 冷却泵','CWP-02 冷却泵'];
 const driveItems=interior.userData.items.filter(item=>item.kind==='vfd');
 const locations=driveItems.map(item=>({item,top:item.y*.001})).sort((first,second)=>second.top-first.top||first.item.x-second.item.x);
 const screens=locations.map(({item},index)=>{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=224;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.285,.125),new THREE.MeshBasicMaterial({map:texture}));
  screen.position.set(item.x*.001,item.y*.001+.125,item.box.max.z+.014);
  screen.name='plant-drive-'+index;screen.userData.equipment=names[index];interior.add(screen);
  const titleTexture=canvasTexture(640,100,context=>{context.fillStyle='#edf1ec';context.fillRect(0,0,640,100);context.fillStyle='#355b59';context.font='500 45px Microsoft YaHei, sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(names[index],320,50);});
  const title=new THREE.Mesh(new THREE.PlaneGeometry(.46,.072),new THREE.MeshBasicMaterial({map:titleTexture}));
  title.position.set(item.x*.001,item.y*.001-.29,item.box.max.z+.014);interior.add(title);
  return {screen,canvas,texture};
 });
 let previous='';
 exhibit.onFrame((delta,result)=>{
  const key=result.driveHz.join(',');if(key===previous)return;previous=key;
  screens.forEach(({screen,canvas,texture},index)=>{
   const frequency=result.driveHz[index],context=canvas.getContext('2d');
   context.fillStyle=frequency?'#153d37':'#263639';context.fillRect(0,0,512,224);
   context.fillStyle=frequency?'#a9f3cf':'#a4b5b8';context.textAlign='center';
   context.font='600 74px sans-serif';context.fillText(frequency.toFixed(1)+' Hz',256,108);
   context.font='500 38px Microsoft YaHei, sans-serif';context.fillText(frequency?'运行 · 模拟':'备用 / 停止',256,180);
   texture.needsUpdate=true;screen.userData.frequency=frequency;
  });
 });
 cabinet.g.userData.driveCount=screens.length;
 cabinet.g.userData.driveAssignments=names;
}
