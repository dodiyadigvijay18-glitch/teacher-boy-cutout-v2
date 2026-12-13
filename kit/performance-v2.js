// Deterministic performance tracks. No external generator or identity mutation.
import { POSES, EXPRESSIONS } from './card-art.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
export function walkSegment(card,{from,to,start=0,end,expr='neutral',cycles=1.7}){
 if(!(end>start)||!Array.isArray(from)||!Array.isArray(to))throw Error('Invalid walk segment');
 // Pure time sampling: safe for motion blur and out-of-order frames. No accumulated deltas.
 const old=card.update.bind(card);card.update=t=>{const u=clamp((t-start)/(end-start));card.at(...lerp(from,to,u));old(t);if(t>=start&&t<end){const f=Math.floor((t-start)*cycles*8)%8;card.set('stride'+f,expr);card.pivot.rotation.z+=.035*Math.sin((t-start)*cycles*Math.PI*2);card.pivot.position.y+=.012*(1-Math.cos((t-start)*cycles*Math.PI*4));}else card.set('stand',expr);};return card;
}
export function actTrack(card,keys){
 let last=-Infinity;for(const k of keys){if(!Number.isFinite(k.t)||k.t<last||!POSES.includes(k.pose)||!EXPRESSIONS[k.expr])throw Error('Invalid performance key');last=k.t;}
 card.swaps(keys);return card;
}
// Actual word times in seconds, not fabricated word timing. Mouth flap is not phoneme lip sync.
export function speechKeys(words,{pose='stand',offset=0}={}){
 if(!POSES.includes(pose))throw Error('Unknown pose');
 const keys=[{t:0,pose,expr:'neutral'}];let last=0;
 for(const w of words){if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<last||w.end<=w.start)throw Error('Invalid aligned words');last=w.end;const a=w.start-offset,b=w.end-offset;if(b<=0)continue;keys.push({t:Math.max(0,a),pose,expr:'talk'});for(let t=a+.13;t<b-.06;t+=.26){if(t>=0)keys.push({t,pose,expr:'neutral'},{t:t+.065,pose,expr:'talk'});}keys.push({t:Math.max(0,b),pose,expr:'neutral'});}
 return keys.sort((a,b)=>a.t-b.t);
}
