import {Card} from './card.js';
import {getCast} from './locked-cast.js';
export function lockedCard(world,role,pos,opts={}){return world.addCard(new Card(getCast(role),opts)).at(...pos);}
