// Runs in Node or serializes to a browser. It knows the local waterway and
// reacts to visual targets. It only returns steering, jump, drift and item input.
export function racePilot(sim,style='rings',id=0,delay=10,steady=false){
 const r=sim.humans[id],c=sim.course;
 if(!r||r.finish)return {};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const s=r.s,dx=r.dx;
 const v=Math.max(31,r.v);
 const tick=Math.floor(sim.ticks/delay);
 if(r.testInput&&r.testTick===tick)return {...r.testInput,jump:false,item:false};
 r.testTick=tick;
 const aimStamp=style.startsWith('stamp'),fast=style==='fast';
 let x=0;
 let focus=null;
 for(const o of c.objs){
  if(o.s<=s-2||o.s>s+135||o.k==='block'||o.k==='stamp')continue;
  if(o.k==='sky'&&!r.jumping)continue;
  if(r.y>5&&o.k==='ring'&&o.alt)continue;
  x=o.x;focus=o;break;
 }
 const near=c.forks.find(f=>f.a-s<160&&f.b-s>3);
 let dive=false;
 if(style==='routes'&&near){
  x=near.lane(clamp(s+31,near.a,near.b)).alt;
  focus=null;dive=true;
 }
 if(aimStamp){
  const key=Number(style.slice(-1)),o=c.objs.find(o=>o.k==='stamp'&&o.slot===key);
  if(o.s>=s-4&&o.s-s<(o.y>7?62:126)){
   x=o.x;focus=o;
  }
 }
 if(style==='power'){
  const box=sim.supplies.find(u=>u.s-s>-1&&u.s-s<116);
  if(box&&box.items.length>1){x=box.items[1].x;focus=null}
 }
 let jump=false;
 if(!dive){
  for(const o of c.objs){
   if(o.k!=='block'||o.s<s||o.s-s>58)continue;
   if(!r.jumping&&o.s-s<v*.62&&o.s-s>v*.18&&Math.abs(r.x+dx*.26-o.x)<6.74)jump=true;
  }
  if(sim.hazards)for(const o of sim.threats){
   const d=o.s-s;
   if(d<0||d>v*.61)continue;
   if(o.type==='gate'||o.type==='shark'||Math.abs(o.x-r.x)<6)if(!r.jumping)jump=true;
  }
 }
 if(aimStamp&&c.objs.some(o=>o.k==='ramp'&&o.s>s&&o.s-s<104))jump=false;
 if((aimStamp||fast)&&focus?.k==='ramp')jump=false;
 if(r.bubble>0)jump=true;
 if(r.canFlip&&r.air>.17)jump=true;
 const offset=x-r.x-dx*.16;
 const steer=style==='idle'?0:steady?clamp(offset*.171+c.curve(s)*12,-1,1):Math.abs(offset)<1.28?0:Math.sign(offset);
 const gas=sim.t>-.385;
 const item=!!r.item&&r.itemHold>.17;
 return r.testInput={steer,gas,jump:style==='idle'?false:jump,brake:false,item};
}
