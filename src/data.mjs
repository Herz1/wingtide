import {clamp,tracks,fleet} from './courses.mjs';
import {scoreTable} from './sim.mjs';
import {repairControls} from './bindings.mjs';

export const levels=['休闲','标准','高手'];
export const modes={quick:'单场竞速',cup:'巡回杯赛',solo:'计时挑战',duo:'双人分屏'};
export const modeIcon={quick:'flag',cup:'cup',solo:'solo',duo:'users'};
export const optionDefaults={quality:-1,motion:1,camera:0,fps:false,touch:0,muted:false,music:61,effects:76,ghost:true,guide:true,rumble:false};
const empty=()=>({runs:0,won:0,top:0,rings:0,flips:0,bestCombo:0,stamps:[0,0,0,0],courses:[{},{},{},{}],cups:[0,0,0],routes:[0,0,0,0],secret:false,guided:false});
const k='wingtide.v1.';
const persist={};
let writable=true;
function read(key,def){
 try{
  const item=JSON.parse(localStorage.getItem(k+key));
  if(item!=null)return item;
 }catch{}
 return persist[key]??def;
}
function save(key,item){
 persist[key]=item;
 try{localStorage.setItem(k+key,JSON.stringify(item));return true}
 catch{writable=false;return false}
}
export const saved=()=>writable;
const setup=()=>({track:0,hull:0,second:1,mirror:false,difficulty:0,clock:0,weather:0,red:false,items:true,hazards:true,normalHull:0,specialHull:7});
const within=(i,m)=>Number.isInteger(i)&&i>=0&&i<m;
export function restore(){
 const data={...empty(),...read('book',{})};
 if(!Array.isArray(data.courses)||data.courses.length!==4||!Array.isArray(data.stamps)||data.stamps.length!==4||!Array.isArray(data.cups))Object.assign(data,empty());
 const opts={...optionDefaults,...read('prefs',{})};
 opts.controls=repairControls(opts.controls);
 for(const [name,val] of Object.entries(optionDefaults))if(typeof opts[name]!==typeof val)opts[name]=val;
 const config={...setup(),...read('ship',{})};
 if(!within(config.track,4)||![config.hull,config.second].every(x=>within(x,fleet.length))||!within(config.difficulty,3))Object.assign(config,setup());
 if(!within(config.weather,6))config.weather=0;
 if(!within(config.clock,6))config.clock=0;
 save('prefs',opts);
 return {opts,config,data};
}
export const keep=(a)=>{save('prefs',a.opts);save('ship',a.config)};
export const count=mask=>Number(!!(mask&1))+Number(!!(mask&2))+Number(!!(mask&4));
export const sumBadges=data=>data.stamps.reduce((a,b)=>a+count(b),0);
export function keyFor(mode,config){
 return (mode==='solo'?'t':'r'+config.difficulty+(config.items?'':'p')+(config.hazards?'':'f'))+(config.mirror?'m':'')+(config.weather?'w'+config.weather:'');
}
export const pb=(a,id=a.config.track)=>a.data.courses[id][keyFor(a.mode,a.config)];
export function tapeFor(cfg){
 const o=read('ghost.'+cfg.track+keyFor('solo',cfg),null);
 if(!o||!within(o.hull,fleet.length)||!Array.isArray(o.frames)||o.frames.length<2||!Number.isFinite(o.time))return null;
 if(!o.frames.every(a=>Array.isArray(a)&&a.length===7&&a.every(Number.isFinite)))return null;
 return o;
}
export function newCup(){
 return {track:0,total:[0,0,0,0,0,0],times:[0,0,0,0,0,0],order:[],history:[]};
}
export function commit(a,sim){
 const stats=a.data,config=a.config,c=sim.course,id=c.id,maskBefore=stats.stamps[id],num=sumBadges(stats);
 const record=stats.courses[id],r=sim.humans[0];
 const old=pb(a),best=!old||old.time>r.finish;
 if(!sim.duo){
  if(best)record[keyFor(a.mode,config)]={time:r.finish,hull:r.hull};
  if(sim.solo&&best&&sim.record)save('ghost.'+id+keyFor('solo',config),sim.record);
 }
 if(!sim.solo)record.rank=Math.min(record.rank||7,...sim.humans.map(h=>h.rank));
 stats.runs++;stats.guided=true;
 if(!sim.solo&&sim.order[0].human)stats.won++;
 for(const h of sim.humans){
  stats.stamps[id]|=h.stats.stamps;
  stats.top=Math.max(stats.top,Math.round(h.stats.top*3.6));
  stats.rings+=h.stats.rings;stats.flips+=h.stats.tricks;
  stats.bestCombo=Math.max(stats.bestCombo,h.stats.combo);
 }
 if(a.mode==='cup'){
  const cup=a.cup;
  for(const h of sim.order){
   cup.total[h.id]+=scoreTable[h.rank-1];cup.times[h.id]+=h.finish;
  }
  cup.order=sim.order.slice().sort((x,y)=>cup.total[y.id]-cup.total[x.id]||cup.times[x.id]-cup.times[y.id]);
  cup.history.push([r.rank,r.finish]);cup.track=id;
  if(id===tracks.length-1)stats.cups[config.difficulty]=Math.min(stats.cups[config.difficulty]||6,cup.order.indexOf(r)+1);
 }
 const unlocked=fleet.filter(f=>f.need>num&&f.need<=sumBadges(stats));
 for(const h of sim.humans){
  stats.routes[id]|=h.lines;
  if(sim.red&&!stats.secret&&h.stats.mechs&&h.stats.shortcuts){
   stats.secret=true;unlocked.push(fleet[10]);
  }
 }
 save('book',stats);
 return {newStamps:stats.stamps[id]^maskBefore,unlocked,best:!sim.duo&&best,old};
}
export const isLocked=(f,data)=>f.need>sumBadges(data)||!!(f.secret&&!data.secret);
export const availableShips=red=>red?[7,8,9,10,0,1,2]:[0,1,2,3,4,5,6];
export const medalTimes=(t)=>[Math.round(t.length/74.1*10)/10,Math.round(t.length/64*10)/10,Math.round(t.length/54.4*10)/10];
export const medal=(track,s)=>medalTimes(track).findIndex(t=>s<=t);
