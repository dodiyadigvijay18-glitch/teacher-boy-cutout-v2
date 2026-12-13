import * as THREE from 'three';
import { keyedCamera } from './camera.js';
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
// Seeded absolute-time sparks/dust/rain in WORLD coordinates; independent of frame order.
export function particles(world,{origin=[0,0,0],count=64,color='#ffcb65',size=.045,spread=1.2,height=1.8,life=1.2,start=0,end=99,mode='spark',seed=81}={}){
 const rand=rng(seed),data=Array.from({length:count},()=>[rand(),rand(),rand(),rand()]);const pos=new Float32Array(count*3);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const mat=new THREE.PointsMaterial({color,size,transparent:true,opacity:.85,depthWrite:false,blending:mode==='spark'?THREE.AdditiveBlending:THREE.NormalBlending});const obj=new THREE.Points(geo,mat);obj.frustumCulled=false;world.scene.add(obj);
 world.onUpdate(t=>{obj.visible=t>=start&&t<end;if(!obj.visible)return;for(let i=0;i<count;i++){const [a,b,c,d]=data[i],u=((t-start)/life+a)%1,ang=b*Math.PI*2;let x,y,z;if(mode==='rain'){x=(b-.5)*spread*2;z=(c-.5)*spread*2;y=height*(1-u);}else{x=Math.cos(ang)*spread*u*(.3+c);z=Math.sin(ang)*spread*u*(.3+c);y=height*(mode==='dust'?.3*u:4*u*(1-u))*(.3+d);}pos.set([origin[0]+x,origin[1]+y,origin[2]+z],i*3);}geo.attributes.position.needsUpdate=true;});return obj;
}
export function cameraWithImpact(keys,{impacts=[],wobble=.12,seed=0}={}){const base=keyedCamera(keys,{wobble,seed});return (t,cam)=>{base(t,cam);for(const e of impacts){const d=t-e.t;if(d>=0&&d<(e.duration??.22)){const k=(1-d/(e.duration??.22))*(e.strength??.025);cam.rotateZ(k*Math.sin(d*87));cam.rotateX(k*.5*Math.sin(d*105));}}};}
