import assert from 'node:assert/strict';
import {CAST} from '../kit/locked-cast.js';
import {POSES,EXPRESSIONS,GRIPS} from '../kit/card-art.js';
import {walkSegment,speechKeys,actTrack} from '../kit/performance-v2.js';
for(let i=0;i<8;i++){assert(POSES.includes('stride'+i));assert(GRIPS['stride'+i]);}
assert(EXPRESSIONS.talk);const card={pivot:{rotation:{z:0},position:{y:0}},at(...p){this.pos=p},set(p,e){this.pose=p;this.expr=e},update(){this.pivot.rotation.z=0;this.pivot.position.y=0},swaps(k){this.keys=k}};
walkSegment(card,{from:[0,0,0],to:[2,0,0],end:2});card.update(1);assert.deepEqual(card.pos,[1,0,0]);const pose=card.pose;card.update(0);card.update(1);assert.equal(card.pose,pose);card.update(2);assert.deepEqual(card.pos,[2,0,0]);assert.equal(card.pose,'stand');
const words=[{w:'a',start:.2,end:.4},{w:'b',start:.5,end:.9}];const keys=speechKeys(words);actTrack(card,keys);assert(keys.some(k=>k.expr==='talk'));assert.equal(keys.at(-1).expr,'neutral');assert.throws(()=>speechKeys([{start:.5,end:.2}]));assert.equal(Object.keys(CAST).length,16);console.log('PASS: gait timing, repeatable sampling, speech key validation, 16 registered cast roles. WebGL not tested.');
