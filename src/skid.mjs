import {clamp,lerp} from './courses.mjs';
import {punch,discharge,DRIFT_READY,DRIFT_FULL,DRIFT_GRACE} from './feel.mjs';

export const HOP_TIME=.62,HOP_COOL=.86,HOP_HIGH=3.18;
export const HOP_GRAVITY=8*HOP_HIGH/(HOP_TIME*HOP_TIME);
export const profiles=[
 {name:'稳健',grip:1.23,yaw:.83,assist:.68,slide:.83,time:.305,tip:'回正快，反打宽容，适合初上手。'},
 {name:'均衡',grip:1,yaw:1,assist:.38,slide:1,time:.25,tip:'保留少量惯性，适合连续穿环。'},
 {name:'灵活',grip:.87,yaw:1.16,assist:.13,slide:1.13,time:.22,tip:'甩尾更明显，适合快速切弯。'}
];
export function setupSkid(r){
 Object.assign(r,{hopping:false,wasHop:false,hopQueue:0,hopCool:0,hopTime:0,hopPower:0,hopSide:0,
  lockedDrift:0,sideTimer:0,driftAngle:0,counter:0,caught:false,carving:false,driftLock:0,
  lastSlide:-10,prevSide:0,driftSeries:0,tech:0,turnProfile:1,hopReady:0});
 Object.assign(r.stats,{hops:0,counters:0,chains:0,hopSlides:0,bestDrift:0});
}
export function cancelSkid(r){
 r.drift=r.driftBuffer=r.driftSide=r.lockedDrift=r.sideTimer=r.counter=0;
 r.caught=r.carving=r.sliding=false;
}
export function resetFlight(r){
 r.hopping=false;r.hopPower=r.hopSide=r.hopTime=r.hopQueue=0;
}
export function pollHop(sim,r,c,dt){
 if(r.hopCool>0)r.hopCool=Math.max(0,r.hopCool-dt);
 if(r.hopReady>0)r.hopReady=Math.max(0,r.hopReady-dt);
 r.hopQueue=Math.max(0,r.hopQueue-dt);
 if(c.hop&&!r.wasHop)r.hopQueue=.116;
 r.wasHop=!!c.hop;
 if(r.hopQueue<=0||r.hopCool>0||r.jumping||r.v<8||r.bump>0||r.bubble>0||c.jump)return;
 r.hopPower=r.drift>=DRIFT_READY?r.drift:0;
 r.hopSide=r.driftSide;
 r.hopTime=0;r.hopping=r.jumping=true;r.forced=false;
 r.air=0;r.airMax=HOP_TIME;r.vy=HOP_GRAVITY*HOP_TIME*.5;r.hopCool=HOP_COOL;
 r.canFlip=false;r.flip=0;r.hopQueue=0;
 r.stats.hops++;
 if(r.hopPower){
  sim.announce(r,'跳漂','落水时喷射','#7efeff',4,.56);
  r.dx*=.74;
 }
 cancelSkid(r);
 punch(r,'hop',r.hopPower?.51:.31,.29,'air');sim.emit(r,'hop',r.hopPower?1:0);
}
function reward(sim,r,span,side,isHop){
 const hot=span>=DRIFT_FULL,chain=side*r.prevSide<0&&sim.t-r.lastSlide<1.86;
 r.driftSeries=chain?Math.min(9,r.driftSeries+1):1;
 r.stats.bestDrift=Math.max(r.stats.bestDrift,r.driftSeries);
 r.lastSlide=sim.t;r.prevSide=side;
 const counter=r.caught&&!isHop;
 r.stats.slides++;discharge(r,span);
 if(chain)r.stats.chains++;
 if(counter)r.stats.counters++;
 if(isHop)r.stats.hopSlides++;
 const bonus=(chain?2:0)+(isHop?2.8:counter?2.5:0);
 if(bonus>0){
  r.v=Math.min(98,r.v+bonus);r.charge=Math.min(100,r.charge+bonus*2.6);
  r.turbine=Math.max(r.turbine,.82+.45*Number(hot)+bonus*.049);
  r.rush=Math.max(.56,r.rush);r.tech=.76;
  punch(r,isHop?'hopjet':'snap',1.16,.57,isHop?'air':'drift');
 }
 const name=isHop?'落水喷射':counter?'反打喷射':chain?'连漂 ×'+r.driftSeries:hot?'极限压弯':'压弯加速';
 const note=chain&&(isHop||counter)?'连漂 ×'+r.driftSeries:hot?'满蓄出弯':isHop?'跳漂成功':'出弯推进';
 sim.announce(r,name,note,hot||chain?'#ffda73':'#78faff',bonus?4:2,.81);
 sim.emit(r,'slide',bonus?3:hot?2:1);
}
export function wetLanding(sim,r){
 const special=r.hopPower>0;
 if(special){
  reward(sim,r,r.hopPower,r.hopSide,true);
  r.driftLock=.105;
 }else punch(r,'hopland',.29,.25,'air');
 r.hopReady=.315;r.waterHit=special?.47:.26;
 resetFlight(r);sim.emit(r,'hopland',special?1:0);
}
// Bank the stern until release. Short opposite-lock input cancels lateral
// momentum without discarding the charge. Sustained reversal initiates a new slide.
export function skid(sim,r,input,dt,steer,brake,profile){
 r.tech=Math.max(0,r.tech-dt);
 r.driftLock=Math.max(0,r.driftLock-dt);
 if(r.bump>0||r.jumping||r.v<=20||r.driftLock>0){
  cancelSkid(r);return;
 }
 const dedicated=!!input.drift;
 const held=dedicated||brake;
 const sufficient=Math.abs(steer)>.245;
 if(!held){
  if(r.drift>=DRIFT_READY&&r.driftBuffer>0)reward(sim,r,r.drift,r.driftSide,false);
  cancelSkid(r);return;
 }
 if(!r.driftSide){
  if(!sufficient&&!dedicated)return;
  let dir=sufficient?Math.sign(steer):Math.sign(r.dx);
  if(!sufficient&&Math.abs(r.dx)<3){
   const ahead=sim.course.heading(r.s+59)-sim.course.heading(r.s);
   if(Math.abs(ahead)<.055)return;
   dir=Math.sign(ahead);
  }
  r.driftSide=dir;
  if(dedicated)r.dx+=r.driftSide*2.85;
 }
 const reverse=sufficient&&r.driftSide*steer<0;
 if(reverse){
  r.counter+=dt;
  if(r.drift>=DRIFT_READY&&r.counter>=.048&&!r.caught){
   r.caught=true;r.dx*=.62;
   sim.emit(r,'counter');
  }
  if(r.counter>profile.time){
   r.driftSide=-r.driftSide;r.caught=false;r.counter=0;
   r.drift=Math.min(.17,r.drift*.32);
  }
 }else{
  r.counter=0;
  if(sufficient)r.caught=false;
 }
 if(!sufficient&&!dedicated){
  r.sliding=false;r.carving=false;
  if(!r.driftBuffer)cancelSkid(r);
  return;
 }
 r.carving=dedicated;r.sliding=true;r.driftBuffer=dedicated?.21:DRIFT_GRACE;
 r.sideTimer+=dt;
 const prev=r.drift;
 const driftRate=reverse?.63:sufficient?1:.68;
 r.drift=Math.min(1.44,r.drift+dt*driftRate);
 r.charge=Math.min(100,r.charge+dt*(dedicated?13:18)*driftRate);
 if(prev<DRIFT_READY&&r.drift>=DRIFT_READY)sim.emit(r,'bank',1);
 if(prev<DRIFT_FULL&&r.drift>=DRIFT_FULL)sim.emit(r,'bank',2);
}
export function skidForces(c,r,steer,p,curve,dt){
 const sign=r.driftSide;
 const factor=clamp(r.drift/.21);
 const desired=r.sliding?sign*(.22+.31*factor)*(r.caught?.6:1)*p.yaw:0;
 r.driftAngle=lerp(r.driftAngle,desired,dt*(r.caught?16:r.sliding?9.75:14.4));
 if(!r.sliding)return r.steer;
 if(r.counter>0)return r.steer*.86;
 const tip=c.heading(r.s+38)-c.heading(r.s);
 const inertia=.36*sign+clamp(tip*.7,-.25,.25);
 let force=steer===0?inertia:r.steer;
 if(!r.carving)return force;
 force=.78*force+.089*sign;
 // Ease off the outward velocity near an edge. Never select a route here.
 const approaching=clamp((Math.abs(r.x)-c.edge(r.s)+10)/7);
 if(force*r.x>0)force*=1-approaching*p.assist;
 return clamp(force*p.slide,-1.27,1.27);
}
