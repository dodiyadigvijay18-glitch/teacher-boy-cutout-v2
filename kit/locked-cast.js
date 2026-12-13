// Do not edit the face geometry; change only wardrobe via new registered IDs.
export const MASTER_ID = 'TB_CUTOUT_MASTER_V1';
const make=(id,body,uniform,hat,hatColor,extra={})=>Object.freeze({id,master:MASTER_ID,locked:true,body,uniform,hat,hatColor,turn:0,...extra});
export const CAST=Object.freeze({
  RED:make('TB_RED_V1','#c74732','armor','none','#2b2429',{plate:'#d14e31'}),
  GREEN:make('TB_GREEN_V1','#279b82','robe','helmet','#343944',{sash:'#473630'}),
  WHITE:make('TB_WHITE_V1','#eee9da','robe','cone','#e8d9b4',{sash:'#b63f31'}),
  CAPTAIN:make('TB_CAPTAIN_V1','#982e64','robe','captain','#b63535',{sash:'#db3e35'}),
  BLUE:make('TB_BLUE_V1','#356caa','shirt','cap','#263e61'),
  GOLD:make('TB_GOLD_V1','#bd9344','armor','headband','#9f782e',{plate:'#c09249'}),
  DRIVER:make('TB_DRIVER_V2','#e9b735','casual','none','#725139',{hairStyle:'part',hairColor:'#735039'}),
  FRIEND:make('TB_FRIEND_V2','#6b9b43','casual','none','#624231',{hairStyle:'part',hairColor:'#624231'}),
  WORKER:make('TB_WORKER_V2','#4a83ab','overalls','moderncap','#c9433c',{hairStyle:'part',hairColor:'#6a4432'}),
  ENGINEER:make('TB_ENGINEER_V2','#238e84','vest','flatcap','#47799e',{hairStyle:'part',hairColor:'#6f503c'}),
  OFFICER:make('TB_OFFICER_V2','#344d70','police','policecap','#25384d',{hairStyle:'part'}),
  MANAGER:make('TB_MANAGER_V2','#f2eee5','tie','none','#49352c',{hairStyle:'part',hairColor:'#51372b'}),
  BUSINESS:make('TB_BUSINESS_V2','#c29b42','vest','bowler','#302d32',{hairStyle:'part'}),
  INMATE:make('TB_INMATE_V2','#7da3c4','casual','none','#b25b25',{hairStyle:'curls',hairColor:'#b25b25'}),
  SCIENTIST:make('TB_SCIENTIST_V2','#f4eee7','tie','none','#313038',{hairStyle:'bald',glasses:true}),
  TECHNICIAN:make('TB_TECHNICIAN_V2','#f0a83c','overalls','hardhat','#f2bb3e',{hairStyle:'part'})
});
export function getCast(role){if(!Object.hasOwn(CAST,role)) throw new Error('Unregistered character: '+role);return CAST[role];}
