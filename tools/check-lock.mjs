import assert from 'node:assert/strict';
import {CAST,MASTER_ID,getCast} from '../kit/locked-cast.js';
import {CARD_W,CARD_H,POSES,EXPRESSIONS} from '../kit/card-art.js';
assert.equal(Object.keys(CAST).length,16);
assert.equal(new Set(Object.values(CAST).map(c=>c.id)).size,16);
for(const c of Object.values(CAST)){assert(Object.isFrozen(c));assert.equal(c.master,MASTER_ID);assert.equal(c.turn,0);assert.equal(c.locked,true);}
assert.throws(()=>getCast('random'));
assert.equal(CARD_W,512);assert.equal(CARD_H,1024);assert(POSES.includes('walk'));assert(EXPRESSIONS.surprised);
console.log('PASS: 16 locked cast IDs, shared master, fixed face direction, 512x1024 art, pose/expression library. This does not certify WebGL or MP4 rendering.');
