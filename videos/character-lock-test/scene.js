// Original ten-second visual-only quality gate. No narration, paid calls, or fact claims.
import * as THREE from 'three';
import { World, film, makeSky, addDaylight, fitSun, makeSandFloor, keyedCamera, frameShot } from 'cutout';
import { lockedCard } from '/kit/locked-card.js';
function mesh(w,g,c,x,y,z,rotation=0){const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.87}));m.position.set(x,y,z);m.rotation.y=rotation;m.castShadow=true;m.receiveShadow=true;w.scene.add(m);return m;}
function camp(){
 const w=new World({grade:'night'});w.scene.fog=new THREE.FogExp2('#33415c',.023);
 w.scene.add(makeSky({zenith:'#131d35',horizon:'#52617e',stars:true}));
 const {sun}=addDaylight(w.scene,{dir:[-0.45,0.8,0.4],sun:1.6,hemi:1.0,color:'#cbdcff'});w.sun=sun;fitSun(sun,[0,0],12);
 const floor=makeSandFloor({size:160,repeatM:5});floor.material.color.set('#8c735c');w.scene.add(floor);
 // Three-dimensional triangular tents, barrels, crates, log benches and banners.
 for (const [x,z,c] of [[-3.2,-5.5,'#79726e'],[2.8,-6.5,'#514c4b'],[0.1,-10,'#71604b']]){
  const sh=new THREE.Shape();sh.moveTo(-1.7,0);sh.lineTo(1.7,0);sh.lineTo(0,2.1);sh.closePath();
  const tent=mesh(w,new THREE.ExtrudeGeometry(sh,{depth:3.4,bevelEnabled:false}),c,x,0,z-1.7);tent.rotation.y=.12;
  mesh(w,new THREE.BoxGeometry(.55,.65,.6),'#745332',x-1.7,.325,z+2.2);
 }
 for(const x of [-2.8,2.7]){
  mesh(w,new THREE.CylinderGeometry(.045,.055,3.3,9),'#755738',x,1.65,-2.8);
  mesh(w,new THREE.BoxGeometry(.46,.85,.025),'#842f30',x+.23,2.7,-2.8);
  mesh(w,new THREE.CylinderGeometry(.25,.27,.6,16),'#815b34',x,.3,-1.9);
 }
 const moon=new THREE.Mesh(new THREE.SphereGeometry(3,24,16),new THREE.MeshBasicMaterial({color:'#fffae8',fog:false}));moon.position.set(-10,18,-75);w.scene.add(moon);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(w,new THREE.DodecahedronGeometry(.11,0),'#353b45',.44*Math.cos(a),.10,-.8+.44*Math.sin(a));}
 for(const a of [0,1.7,3.1]){const m=mesh(w,new THREE.CylinderGeometry(.055,.07,.64,8),'#503627',0,.08,-.8);m.rotation.set(Math.PI/2,0,a);}
 const fire=new THREE.Group();fire.position.set(0,.08,-.8);w.scene.add(fire);
 const hot=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff9b28').multiplyScalar(3)}),warm=new THREE.MeshBasicMaterial({color:new THREE.Color('#fff1ac').multiplyScalar(3)});
 for(let j=0;j<5;j++){const f=new THREE.Mesh(new THREE.ConeGeometry(.14,.48,8),j%2?hot:warm);f.position.set(.13*Math.cos(j*2.4),.23,.12*Math.sin(j*2.4));fire.add(f);}
 const light=new THREE.PointLight('#ff9a35',14,7,1.6);light.position.set(0,.5,-.8);w.scene.add(light);
 w.onUpdate(t=>{fire.children.forEach((f,i)=>{f.scale.y=.75+.3*Math.sin(t*19+i*2)+.13*Math.sin(t*33+i);f.rotation.z=.10*Math.sin(t*11+i)});light.intensity=14+3*Math.sin(t*17);});
 return w;
}
function shot1(){const w=camp();const a=lockedCard(w,'RED',[-.68,0,.1],{pose:'stand',expr:'neutral'}),b=lockedCard(w,'GREEN',[.68,0,-.1],{pose:'stand',expr:'neutral'});a.swaps([{t:0,pose:'stand',expr:'neutral'},{t:1.1,pose:'point',expr:'happy'},{t:2.5,pose:'stand',expr:'smug'}]);b.swaps([{t:0,pose:'stand',expr:'neutral'},{t:1.5,pose:'shrug',expr:'surprised'}]);w.cameraFn=keyedCamera([{t:0,pos:[.25,1.6,5.3],look:[0,1.02,0],fov:50},{t:3.3,pos:[-.15,1.5,4.3],look:[0,1.03,0],fov:50}],{drift:[.03,0,0]});return w;}
function shot2(){const w=camp();const a=lockedCard(w,'CAPTAIN',[.4,0,0],{pose:'stand',expr:'neutral'}),b=lockedCard(w,'WHITE',[-.8,0,-.15],{pose:'hold',expr:'neutral'});a.swaps([{t:0,pose:'stand',expr:'neutral'},{t:.7,pose:'raise',expr:'angry'},{t:2,pose:'hips',expr:'smug'}]);b.swaps([{t:0,pose:'hold',expr:'neutral'},{t:1.1,pose:'stunned',expr:'surprised'}]);w.cameraFn=keyedCamera([{t:0,pos:[-.45,1.48,4.1],look:[-.1,1.12,0],fov:52},{t:3,pos:[.4,1.32,3.8],look:[-.05,1.13,0],fov:51}]);return w;}
function shot3(){const w=camp();const a=lockedCard(w,'RED',[-.72,0,.1],{pose:'stand',expr:'neutral'}),b=lockedCard(w,'GREEN',[.72,0,-.1],{pose:'stand',expr:'neutral'});a.swaps([{t:0,pose:'stand',expr:'neutral'},{t:.8,pose:'cheer',expr:'happy'}]);b.swaps([{t:0,pose:'stand',expr:'neutral'},{t:1.2,pose:'wave',expr:'happy'}]);w.cameraFn=keyedCamera([{t:0,pos:[.1,1.45,4.5],look:[0,1.03,0],fov:50},{t:3.2,pos:[.65,1.65,5.3],look:[0,1,0],fov:52}]);return w;}
export default film({shots:[{from:0,to:3.5,build:shot1},{from:3.5,to:6.7,build:shot2},{from:6.7,to:10,build:shot3}],caption:false});
