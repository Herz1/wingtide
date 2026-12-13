// Bind actions by physical key code. Labels come only from this table,
// never directly from an event, a query string or untrusted saved data.
import {clamp} from './courses.mjs';
export const actions=['left','right','drift','brake','hop','jump','boost','item'];
export const actionNames={left:'向左',right:'向右',drift:'漂移',brake:'刹车',hop:'短跳',jump:'跃浪 / 空翻',boost:'推进',item:'道具',camera:'切换视角',retry:'重新出发',pause:'暂停',audio:'静音',full:'全屏',fps:'帧率'};
const defs=[['KeyA','KeyD','ShiftLeft','KeyS','KeyX','KeyW','Space','KeyE'],['ArrowLeft','ArrowRight','Comma','ArrowDown','Period','ArrowUp','Enter','ShiftRight']];
const aux={camera:'KeyC',retry:'KeyR',pause:'KeyP',audio:'KeyM',full:'KeyF',fps:'F2'};
export const common=Object.keys(aux);
const keyNames={Space:'空格',Enter:'回车',ShiftLeft:'左 Shift',ShiftRight:'右 Shift',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',ArrowUp:'↑',Comma:',',Period:'.',Slash:'/',Semicolon:'分号',Quote:'引号',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'反斜线',Backquote:'反引号',Backspace:'退格',Insert:'Ins',Delete:'Del',Home:'Home',End:'End',PageUp:'PgUp',PageDown:'PgDn',NumpadEnter:'小回车',NumpadAdd:'数字 +',NumpadDivide:'数字 /',NumpadMultiply:'数字 ×',NumpadSubtract:'数字 −',NumpadDecimal:'数字 .'};
for(let i=0;i<26;i++){const s=String.fromCharCode(65+i);keyNames['Key'+s]=s}
for(let i=0;i<10;i++){keyNames['Digit'+i]=''+i;keyNames['Numpad'+i]='Num '+i}
for(const i of [1,2,3,4,6,7,8,9,10])keyNames['F'+i]='F'+i;
export const padNames=['A','B','X','Y','LB','RB','LT','RT','Back','Start','L3','R3','十字上','十字下','十字左','十字右'];
const padBindings={left:14,right:15,drift:2,brake:6,hop:3,jump:0,boost:7,item:5,camera:11,pause:9};
export const padActions=Object.keys(padBindings);
export function defaultControls(){
 return {
  keys:defs.map(list=>Object.fromEntries(actions.map((k,i)=>[k,list[i]]))).concat({...aux}),
  pads:[{...padBindings},{...padBindings}],
  tuning:[0,1].map(()=>({profile:1,sensitivity:100,deadzone:12})),
  touch:{wide:{},tall:{},size:100,alpha:86}
 };
}
export function printable(code){return Object.hasOwn(keyNames,code)?keyNames[code]:''}
export function keyName(opt,player,k,controller=false,short=false){
 const cfg=opt?.controls||defaults;
 if(controller)return padNames[cfg.pads[player]?.[k]]||'';
 const name=printable(cfg.keys[player]?.[k]);
 return short?name.replace('左 Shift','L ⇧').replace('右 Shift','R ⇧').replace('小回车','Num ↵').replace('Num ','N').replace('回车','↵').replace('空格','␣'):name;
}
export function bind(cfg,device,i,action,key){
 const maps=cfg[device],map=maps?.[i],keyboard=device==='keys';
 if(!map||!Object.hasOwn(map,action)||!(keyboard?printable(key):Number.isInteger(key)&&key>=0&&key<padNames.length))return {error:'请选择字母、数字、方向键或常用按键'};
 const previous=map[action];
 if(previous===key)return {message:'保持原按键'};
 let message='';
 for(let n=0;n<maps.length;n++){
  if(!keyboard&&n!==i)continue;
  const occupied=Object.keys(maps[n]).find(k=>maps[n][k]===key);
  if(occupied){
   maps[n][occupied]=previous;
   message='已与 '+(n===2?'':(n+1)+'P ')+actionNames[occupied]+' 交换';
   break;
  }
 }
 map[action]=key;
 return {message:message||'已保存'};
}
export const defaults=defaultControls();
export function repairControls(saved){
 const cfg=defaultControls();
 if(!saved||typeof saved!=='object')return cfg;
 for(const field of ['keys','pads']){
  const keyboard=field==='keys',used=new Set();
  const clean=defaultControls()[field];
  let ok=true;
  for(const [i,map] of clean.entries()){
   if(!keyboard)used.clear();
   for(const k in map){
    const v=saved[field]?.[i]?.[k];
    if((keyboard?!printable(v):!(Number.isInteger(v)&&v>=0&&v<padNames.length))||used.has(v))ok=false;
    else{map[k]=v;used.add(v)}
   }
  }
  if(ok)cfg[field]=clean;
 }
 const bounded=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.round(clamp(v,lo,hi)):fallback;
 for(let i=0;i<2;i++){
  const o=saved.tuning?.[i];
  cfg.tuning[i]={profile:bounded(o?.profile,0,2,1),sensitivity:bounded(o?.sensitivity,65,135,100),deadzone:bounded(o?.deadzone,3,32,12)};
 }
 const t=saved.touch;
 cfg.touch.size=bounded(t?.size,70,130,100);cfg.touch.alpha=bounded(t?.alpha,35,100,86);
 for(const key of ['wide','tall'])for(const action of actions){
  const pos=t?.[key]?.[action];
  if(Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite))cfg.touch[key][action]=pos.map(v=>clamp(v,.01,.99));
 }
 return cfg;
}
export const shapeKey=()=>innerWidth>innerHeight?'wide':'tall';
export function layoutPads(parent,settings){
 if(!parent)return;
 const w=innerWidth,h=innerHeight,wide=w>h;
 const size=clamp(Math.min(wide?w*.088:w*.143,wide?h*.155:h*.084),44,112);
 const maxFit=Math.min(w/(wide?6.8:5.3),h/(wide?3.65:6.2));
 const base=Math.max(32,Math.min(size*settings.size*.01,maxFit));
 const x=Math.max(base*.86,w*.048),y=Math.min(h-base*.8,h-Math.max(base*1.08,h*.105));
 const row=base*1.15;
 const slots={left:[x,y],right:[x+row,y],brake:[x,y-row],drift:[x+row,y-row],boost:[w-x,y],jump:[w-x-row,y],item:[w-x,y-row],hop:[w-x-row,y-row]};
 if(!wide){
  slots.drift[0]-=.12*base;slots.hop[0]+=.12*base;
 }
 const stored=settings[shapeKey()];
 for(const el of parent.querySelectorAll('[data-pad],[data-editpad]')){
  const action=el.dataset.pad||el.dataset.editpad;
  const side=base*(action==='boost'?1.13:action==='item'||action==='brake'?.87:1);
  const pos=stored[action]?[stored[action][0]*w,stored[action][1]*h]:slots[action];
  const cx=clamp(pos[0],side*.5+4,w-side*.5-4),cy=clamp(pos[1],side*.5+4,h-side*.5-5);
  Object.assign(el.style,{left:(cx-side*.5)+'px',top:(cy-side*.5)+'px',right:'auto',bottom:'auto',width:side+'px',height:side+'px',opacity:String(settings.alpha/100)});
  el.style.setProperty('--size',side+'px');
 }
}
