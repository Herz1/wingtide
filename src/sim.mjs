import {Course, fleet, clamp, lerp, tau, rand} from './courses.mjs';
import {aiFork,limits,onInside,margin,forkAt} from './routes.mjs';
import {setupTide,tickItems,crossTide,defend,updateWorld,danger} from './tide.mjs';
import {advanceDrive,finishDrive,prepareDrive,punch,ringReward,engage,discharge,DRIFT_READY,DRIFT_GRACE,DRIFT_FULL} from './feel.mjs';
import {setupSkid,cancelSkid,pollHop,resetFlight,wetLanding,skid,skidForces,profiles,HOP_GRAVITY} from './skid.mjs';

export const STEP=1/120, GRAVITY=38, GHOST_HZ=12;
export const cpuNames=['阿岬','朵拉','里昂','小岛','夏树'];
export const scoreTable=[12,9,7,5,3,1];
const DELAY=3.16;
const timers=['guard','turbine','bump','waterHit','cool','slip','shout','flash','wallTime','trailTime','foeTimer'];
const idle={steer:0,gas:false,brake:false,jump:false};
const freshStats=()=>({rings:0,perfect:0,streak:0,combo:0,slides:0,tricks:0,ramps:0,draft:0,collisions:0,top:0,boostTime:0,sky:0,passes:0,links:0,stamps:0});
export function racer(i,hull,s,x,human=true){
 return {id:i,hull,model:fleet[hull].type,human,name:human?(i?'2P':'你'):cpuNames[(i-1+5)%5],
  s,x,v:0,dx:0,y:0,vy:0,roll:0,pitch:0,yaw:0,lean:0,steer:0,
  air:0,airMax:0,rotTime:0,flip:0,flipDir:1,canFlip:false,jumping:false,forced:false,
  charge:60,thrust:0,jet:false,locked:false,sliding:false,drift:0,wake:false,slip:0,
  start:0,wasGas:false,wasJump:false,finish:0,rank:0,index:0,nextTag:0,
  call:'',call2:'',color:'',force:0,shout:0,
  guard:0,turbine:0,bump:0,waterHit:0,cool:0,flash:0,wallTime:0,trailTime:0,ringFlash:0,foeTimer:0,
  stats:freshStats(),tags:[],ai:null,passed:[],wing:0,wingPulse:0,chainPass:0,lastPass:-6};
}
export function ghostFrame(r){
 return [r.s,r.x,r.y,r.lean,r.yaw,r.pitch,r.thrust].map(n=>Math.round(n*100)/100);
}
export function readGhost(tape,time,out={}){
 if(!tape?.frames?.length)return null;
 const step=clamp(time*GHOST_HZ,0,tape.frames.length-1), i=Math.floor(step), f=step-i;
 const a=tape.frames[i],b=tape.frames[i+1]||a;
 out.s=lerp(a[0],b[0],f);out.x=lerp(a[1],b[1],f);out.y=lerp(a[2],b[2],f);
 out.lean=a[3]+Math.atan2(Math.sin(b[3]-a[3]),Math.cos(b[3]-a[3]))*f;
 out.yaw=lerp(a[4],b[4],f);out.pitch=lerp(a[5],b[5],f);out.thrust=lerp(a[6],b[6],f);
 out.id=-1;out.hull=tape.hull;out.v=(b[0]-a[0])*GHOST_HZ;out.ghost=true;
 return out;
}
export function paceDiff(r,tape,time){
 if(!tape)return 0;
 const a=tape.frames;
 let u=0,v=a.length-1;
 while(v-u>1){let i=(u+v)>>1;if(a[i][0]>r.s)v=i;else u=i}
 const p=(u+clamp((r.s-a[u][0])/Math.max(.001,a[v][0]-a[u][0])))/GHOST_HZ;
 return time-p;
}
function makePilot(slot,level,rnd) {
 // Different racing lines, throttle schedules and recovery speeds. No teleports.
 const skill=[.56,.22,.85,.42,1][slot];
 return {level,skill,lane:[-10,9,-3,13,3][slot],rnd,aim:0,wait:0,jump:false,jet:false,
  phase:rnd()*tau,risk:rnd()*.45+.3,throttle:[.897,.98,1.04][level]*(.901+.094*skill),surge:0,
  input:{...idle}};
}
function pilot(r,sim){
 const a=r.ai,course=sim.course,ctrl=a.input;
 const {skill,level}=a;
 const next=r.s+r.v*.64;
 const turn=course.curve(next);
 a.wait-=STEP;
 if(a.wait<=0){
  a.wait=.075+(2-level)*.033+.086*(1-skill)+a.rnd()*.05;
  a.jump=false;
  let goal=clamp(a.lane*.63+Math.cos(a.phase+sim.t*.56)*6+turn*450,-14,14);
  for(let j=r.index;j<course.objs.length;j++){
   const o=course.objs[j],ds=o.s-r.s;
   if(ds>96)break;
   if(ds<3||o.k==='block'||o.k==='sky'||o.k==='stamp'||(r.wing&&o.alt))continue;
   const riddle=Math.sin(o.s*.018+a.phase);
   if(riddle<(.22+skill*.74+level*.21-Math.abs(o.x-goal)*.036)){
    goal=lerp(goal,o.x,.66+.13*level);
   }
   break;
  }
  goal+=Math.sin(a.phase*11+sim.t*1.75)*(4-level)*1.52;
  for(const q of sim.racers){
   if(q===r||q.finish)continue;
   const gap=q.s-r.s;
   if(gap<=0||gap>28||Math.abs(q.y-r.y)>3)continue;
   if(Math.abs(goal-q.x)<6.5){
    const dir=q.x>11?-1:q.x< -11?1:(r.x<q.x?-1:1);
    goal=q.x+dir*6.9;
   }
  }
  for(let j=r.index;j<course.objs.length;j++){
   const o=course.objs[j],d=o.s-r.s;
   if(d>76)break;
   if(o.k!=='block'||d<0)continue;
   if(Math.abs(goal-o.x)<7.2)goal=o.x+(o.x>10?-1:o.x< -10?1:(r.x>=o.x?1:-1))*8;
   if(Math.abs(r.x+r.dx*.22-o.x)<6.8 && d<r.v*.64 && d>r.v*.23 && !r.jumping && a.rnd()<.2+.14*level+skill*.25)a.jump=true;
   break;
  }
  for(const o of sim.threats){
   const ds=o.s-r.s;
   if(ds>100)break;
   if(ds<0||onInside(r)||r.shield||r.mech)continue;
   const p=danger(o,sim.t+ds/Math.max(24,r.v));
   if(o.type==='gate')goal=lerp(goal,p.x,.72+.1*level);
   else if(Math.abs(goal-p.x)<8)goal=p.x+(p.x>7?-1:p.x< -7?1:goal>p.x?1:-1)*10;
   if(!r.jumping&&ds<r.v*.58&&ds>r.v*.21&&a.rnd()<.16+.27*level)a.jump=true;
  }
  a.aim=aiFork(course,r,clamp(goal,3.5-course.edge(next),course.edge(next)-3.5));
  if(r.v>30&&r.charge>57+21*(1-skill) && (Math.sin(sim.t*1.31+a.phase)>.82-level*.17-skill*.28 || course.length-r.s<220))a.jet=true;
  if(r.charge<8+(2-level)*9||r.bump>.1)a.jet=false;
 }
 ctrl.steer=clamp((a.aim-r.x-r.dx*.17)*.127+course.curve(r.s)*13,-1,1);
 ctrl.gas=a.jet;ctrl.brake=Math.abs(turn)>.012&&r.v>64;
 ctrl.jump=a.jump||(r.canFlip&&r.air>.22&&r.airMax>1.3&&level>0);
 return ctrl;
}
export class Race {
 constructor(options={}){
  const {track=0,mode='quick',difficulty=1,hull=0,second=1,mirror=false,tape=null,seed=0,skip=false}=options;
  this.course=new Course(track,mirror);this.mode=mode;this.difficulty=difficulty;
  this.duo=mode==='duo';this.solo=mode==='solo';
  this.rnd=rand(this.course.seed+seed*503);
  const ship=racer(0,hull,0,this.duo?-6.3:0);
  this.humans=[ship];this.racers=[ship];
  if(this.duo){
   ship.name='1P';const other=racer(1,second,0,6.3);
   this.humans.push(other);this.racers.push(other);
  }
  if(!this.solo){
   const others=(options.red?[7,8,9,5,3,2,4,1,6,0]:[1,2,3,4,5,6,0]).filter(i=>i!==hull&&(!this.duo||i!==second));
   for(let i=this.racers.length;i<6;i++){
    const k=i-1;
    const r=racer(i,others[k%others.length],[16,16,8,8,16][k],[-14,14,-7.4,7.4,0][k]*(mirror?-1:1),false);
    r.ai=makePilot(k,difficulty,rand(this.course.seed+32*seed+37*k));
    this.racers.push(r);
   }
  }
  this.t=skip?0:-DELAY;this.ticks=skip?0:-Math.round(DELAY/STEP);
  this.finished=false;this.winnerAt=null;this.events=[];this.order=this.racers.slice();
  setupTide(this,options);
  this.racers.forEach(r=>{prepareDrive(r);setupSkid(r)});
  this.tape=this.solo?tape:null;this.ghost=readGhost(this.tape,0);
  this.record=this.solo?{hull,frames:[ghostFrame(ship)]}:null;
  this.rank();
 }
 rank(){
  this.order.sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.s-a.s||a.id-b.id);
  this.order.forEach((r,i)=>r.rank=i+1);
 }
 emit(r,k,info=0){
  if(r.human&&this.events.length<96)this.events.push({id:r.id,k,info,chain:r.stats.streak,sky:k==='ring'&&r.lastGate?.sky});
 }
 announce(r,msg,detail='',color='#fff578',priority=1,duration=1){
  if(!r.human||r.shout>.54&&r.force>priority)return;
  r.call=msg;r.call2=detail;r.color=color;r.force=priority;r.shout=duration;r.flash=duration;
 }
 lift(r,ramp=false,crash=false){
  resetFlight(r);
  r.jumping=true;r.forced=crash;r.air=0;r.rotTime=0;r.flip=0;
  r.vy=crash?17.5:ramp?29.25:20.4;r.airMax=2*r.vy/GRAVITY;
  r.canFlip=!crash;r.cool=crash?1.24:ramp?1.85:2.32;
  if(ramp){
   r.stats.ramps++;r.v=clamp(r.v+4,51,98);r.charge=clamp(r.charge+10,0,100);
   punch(r,'launch',.81,.49,'air');
   this.emit(r,'launch');
  }else if(!crash)this.emit(r,'jump');
 }
 land(r){
  const trick=r.flip>0;
  const hop=r.hopping;
  r.landAge=0;
  r.waterHit=trick?.58:.35;r.jumping=false;r.canFlip=false;r.rotTime=r.flip=0;r.y=r.vy=0;
  r.air=r.airMax=0;r.forced=false;r.wing=0;r.wingPulse=0;
  if(hop){wetLanding(this,r);return}
  if(trick){
   r.stats.tricks++;r.charge=clamp(r.charge+14,0,100);r.turbine=Math.max(r.turbine,.56);
   punch(r,'splash',.79,.46,'air');
   this.announce(r,'凌空翻滚','落水加速   +14','#60ffeb',2,.94);
  }
  this.emit(r,'land',trick?1:0);
 }
 hit(r,hard){
  if(r.guard>0)return;
  r.stats.collisions++;r.stats.streak=0;
  r.v*=hard?.42:.69;r.turbine=0;r.guard=hard?.93:.58;r.bump=hard?.42:.26;
  r.charge=Math.max(0,r.charge-(hard?10:4));r.drift=0;
  cancelSkid(r);r.hopPower=0;r.lastSlide=-10;r.driftSeries=0;
  this.emit(r,'bump',hard?1:.55);
  if(hard)this.announce(r,'碰到浮箱','提前跃起或绕行','#ffad7b',3,1.04);
 }
 collect(r,sky,perfect,o,x,z){
  const st=r.stats;
  st.rings++;st.streak++;st.combo=Math.max(st.combo,st.streak);if(sky)st.sky++;
  if(perfect)st.perfect++;
  const chain=st.streak%3===0, gain=sky?32:perfect?23:17;
  ringReward(r,o,sky,perfect,chain,gain,x,z,this.t);
  r.charge=clamp(r.charge+gain,0,100);
  const ceiling=r.mech||r.nitro?98:chain?96:sky?93:91;
  r.v=Math.min(98,Math.max(r.v,Math.min(ceiling,r.v+(sky?6.5:perfect?5:2.6)+(chain?3.6:0))));
  if(chain){
   r.turbine=Math.max(r.turbine,1.22);
   this.announce(r,'连穿 ×'+st.streak,'涡轮爆发','#ffec51',3,.85);
  }else{
   this.announce(r,sky?'高空穿环':perfect?'完美穿环':'穿环',r.chargeAdd<.95?'能量已满':'能量 +'+Math.round(r.chargeAdd),sky?'#83faff':perfect?'#fff47c':'#fff',1,.59);
  }
  this.emit(r,'ring',chain?3:sky?4:perfect?2:1);
 }
 objects(r,prevS,prevX,prevY){
  const list=this.course.objs;
  for(let i=r.index;i<list.length;i++){
   const o=list[i];if(o.s>r.s+7)break;
   const block=o.k==='block',ramp=o.k==='ramp';
   if(block){
    // Sweep both ends of the float on every physics step. A hard impact kicks
    // the hull up and away. The protected interval is tied to this float only.
    if(r.s>=o.s-5.4&&prevS<=o.s+4.8&&!r.tags[i]&&!onInside(r)){
     const dx=r.x-o.x;
     if(Math.abs(dx)<5.85){
      if(r.y<2.3){
       r.tags[i]=-1;
       if(defend(this,r))continue;
       this.hit(r,true);
       const dir=dx<0?-1:1;
       r.dx=dir*14;r.lean=dir*.22;
       this.lift(r,false,true);r.y=Math.max(1.24,r.y);r.airMax+=r.y/18;
      }else if(r.y>3&&r.s>=o.s)r.tags[i]=1;
     }
    }
    if(r.s>o.s+5.4)r.index=Math.max(i+1,r.index);
    continue;
   }
   if(r.s<o.s)break;
   r.index=i+1;
   if(prevS>o.s)continue;
   const u=clamp((o.s-prevS)/Math.max(.00001,r.s-prevS)),x=lerp(prevX,r.x,u)-o.x,y=lerp(prevY,r.y,u);
   if(ramp){
    if(Math.abs(x)<=5.65&&y<1.8){r.tags[i]=1;this.lift(r,true)}
   }else if(o.k==='stamp'){
    if(x*x+(y+1.07-o.y)**2<(r.tractor>0?306.25:19.36)){
     r.stats.stamps|=1<<o.slot;r.tags[i]=1;
     r.charge=Math.min(100,r.charge+24);
     this.announce(r,'海鸥徽章','能量 +24','#fff074',4,1.25);this.emit(r,'stamp',o.slot);
    }
   }else {
    const sky=o.k==='sky',z=y+1.04-o.y;
    if(x*x+z*z<=(r.tractor>0?306.25:5.68*5.68)){
     r.tags[i]=1;this.collect(r,sky,Math.abs(x)<2.18&&Math.abs(z)<3.25,o,x,z);
     if(o.wind&&r.jumping&&r.y>4.8){
      // Catch a prescribed updraft. Velocity aims for the following ring, but
      // the pilot is still responsible for every lateral correction.
      const flight=56/clamp(r.v+4,49,92);
      r.vy=Math.min(clamp(GRAVITY*flight*.5+(10.9-r.y)/flight,5,26),Math.sqrt(2*GRAVITY*Math.max(0,13.43-r.y)));
      r.airMax=r.air+(r.vy+Math.sqrt(r.vy*r.vy+2*GRAVITY*r.y))/GRAVITY;
      r.forced=false;r.wing++;r.wingPulse=.51;
      r.stats.links++;r.turbine=Math.max(r.turbine,.77);
      this.announce(r,'接风 ×'+r.wing,'保持腾空','#73fff9',3,.87);this.emit(r,'wind');
     }
    }else{
     r.tags[i]=-1;
     if(!onInside(r)&&(!o.bonus||r.wing)&&(!o.alt||y<5&&!r.wing))r.stats.streak=0;
    }
   }
  }
 }
 drive(r,input){
  const dt=STEP,c=this.course;
  advanceDrive(r,dt);
  tickItems(this,r,input,dt);
  if(r.airUp>.807&&r.nitro>2.5)punch(r,'nitro',1.1,.63,'air');
  if(r.mech>5.308)punch(r,'suit',1.05,.77,this.red?'red':'jet');
  r.wingPulse=Math.max(0,r.wingPulse-dt);
  if(r.wing&&r.flip>=1&&r.airMax-r.air>.64){
   r.flip=0;r.canFlip=true;r.stats.tricks++;
   r.charge=Math.min(100,r.charge+8);r.turbine=Math.max(.48,r.turbine);
   this.emit(r,'slide');
  }
  for(const k of timers)if(r[k]>0)r[k]=Math.max(0,r[k]-dt);
  const prevS=r.s,prevX=r.x,prevY=r.y,stats=r.stats,boat=fleet[r.model];
  r.turnProfile=profiles[input.profile]?input.profile:1;
  const profile=profiles[r.turnProfile];
  pollHop(this,r,input,dt);
  const brake=!!input.brake,press=input.jump&&!r.wasJump;
  const hold=brake||!!input.drift&&!r.jumping&&r.driftLock<=0&&(r.driftSide!==0||Math.abs(input.steer||0)>.24);
  if(input.gas&&!r.wasGas&&r.charge>=3.48&&r.bump<=0)r.spool=.116;
  if(hold)r.spool=r.jetPush=0;
  const gas=!!input.gas||r.spool>0;
  r.wasJump=!!input.jump;r.wasGas=!!input.gas;
  if(press&&!r.jumping&&r.cool<=0&&r.v>8)this.lift(r);
  else if(press&&r.jumping&&r.canFlip&&r.airMax-r.air>.52){
   r.flipDir=input.steer<-.05?-1:input.steer>.05?1:r.dx<0?-1:1;
   r.flip=.001;r.canFlip=false;r.rotTime=Math.min(.71,r.airMax-r.air-.05);this.emit(r,'flip');
  }
  // Turbine charge from the wake is partial and only inside a cone behind a leader.
  r.wake=false;
  for(const q of this.racers){
   if(q===r||q.finish)continue;
   const d=q.s-r.s;
   if(d>5&&d<46&&Math.abs(q.x-r.x)<2.8+d*.065&&r.y<1&&q.y<1&&r.v>24){r.wake=true;break}
  }
  if(r.wake){
   r.slip=.3;stats.draft+=dt;r.charge=Math.min(100,r.charge+dt*11);
  }
  if(!gas||r.charge>=14)r.locked=false;
  const oldJet=r.jet;
  r.jet=!!(gas&&!hold&&!r.locked&&r.charge>.001&&r.bump<=0);
  if(r.jet&&r.turbine<=0){
   r.charge=Math.max(0,r.charge-dt*29);
   if(!r.charge)r.locked=true;
  }else if(!r.jet)r.charge=Math.min(100,r.charge+dt*1.25);
  const boost=(r.jet||r.turbine>0)&&!hold&&r.bump<=0;
  if(boost)stats.boostTime+=dt;
  if(!oldJet&&r.jet&&r.spoolLock<=0){engage(r);this.emit(r,'jet')}
  r.thrust=lerp(r.thrust,boost?1:0,dt*(boost?18.5:hold?14:6.1));
  const steer=input.steer||0;
  const reverse=r.steer*steer<0,center=Math.abs(steer)<.068;
  const sensitivity=clamp((input.sensitivity??100)/100,.65,1.35);
  const response=(reverse?24:center?19:r.jumping&&!r.hopping?11.6:17.4)*(center?profile.grip:profile.yaw*sensitivity);
  r.steer=lerp(r.steer,steer,dt*response);
  const curve=c.curve(r.s);
  skid(this,r,input,dt,steer,brake,profile);
  const turning=skidForces(c,r,steer,profile,curve,dt);
  const aim=r.ai?r.ai.throttle:1;
  const extra=Math.max(8.2*clamp(r.rush/.37),4.8*clamp(r.triple/.39),r.jet?4.7*clamp(r.jetPush/.16):0);
  const maxV=(boat.max*aim+(boost?(r.ai?23:26)+extra:0)+(r.wake?3.3:0)+(r.mech>0?15:r.nitro>0?11:0))*(r.bubble?.62:r.ink?.89:1);
  let a=boat.acc*(boost?34:23.6)*(1-(r.v/maxV)**2);
  if(boost&&r.v<maxV){
   const fuel=Math.max(r.jet?clamp(r.jetPush/.21):0,clamp(r.rush/.45));
   a+=boat.acc*32*fuel*clamp((maxV-r.v)/16);
  }
  if(r.v>maxV&&!boost)a=Math.max(-17,a*.76);
  if(brake&&!r.jumping)a=r.sliding?Math.min(a,(40-r.v)*2.1):-32;
  else if(r.carving)a=Math.min(a,(53-r.v)*1.18);
  a-=Math.abs(r.dx)*.11+Math.abs(curve)*r.v*2.2;
  if(r.bump>0)a=Math.min(0,a);
  r.v=clamp(r.v+a*dt,brake?Math.min(r.v,12):0,98);
  // Side-slip builds with the square of speed on bends. Braking changes damping
  // as well as the target velocity, so the racer can carve back to the inside.
  const lateral=clamp(r.v*.49+5,6,27)*(r.sliding?1.17:1)*boat.grip*(r.human?[.928,1,1.07][r.turnProfile]*(.55+.45*sensitivity):1);
  const drag=(r.hopping?5.37:r.jumping?3.41*boat.lift:r.carving?r.counter>0?10.84:4.79:r.sliding?7.46:6.55)*boat.grip*(1-this.seaState.rain*.13-this.seaState.snow*.12)
    *(r.human&&r.dx*steer<0?1.36:r.human&&center?1.13:1)*profile.grip;
  const force=curve*r.v*r.v*(r.jumping?.52:r.sliding?.21:.45);
  r.dx+=((lateral*turning-r.dx)*drag-force+this.seaState.wind*(r.jumping?6:3)*(c.mirror?-1:1))*dt;
  r.x+=r.dx*dt;
  const cut=clamp(1/(1-curve*r.x),.89,onInside(r)?1.53:1.13);
  const vAlong=r.v*cut*(1-.115*(r.dx/31)**2);
  r.s+=vAlong*dt;
  if(r.jumping){
   const gravity=r.hopping?HOP_GRAVITY:GRAVITY;
   r.air+=dt;r.y+=r.vy*dt-.5*gravity*dt*dt;r.vy-=gravity*dt;
   if(r.airMax-r.air<.52)r.canFlip=false;
   if(r.flip>0)r.flip=Math.min(1,r.flip+dt/r.rotTime);
   if(r.y<=0)this.land(r);
  }
  const lx=clamp(r.dx/24,-1.4,1.4);
  r.yaw=lerp(r.yaw,.255*lx+.127*r.steer+r.driftAngle*(r.carving?.87:.55),dt*12.3);
  const up=r.jumping?clamp(r.vy*.012,-.26,.3):boost?.056:brake?-.038:0;
  r.pitch=lerp(r.pitch,up,dt*9);
  r.roll=lerp(r.roll,-lx*(r.sliding?.284:.175)-r.steer*.148-clamp(curve*r.v*.18,-.16,.16),dt*11.35);
  const phase=r.flip*r.flip*(3-2*r.flip);
  r.lean=r.roll-phase*r.flipDir*tau;
  this.wall(r,true);
  this.objects(r,prevS,prevX,prevY);
  crossTide(this,r,prevS,prevX,prevY,dt);
  if(r.human&&this.t>2.5)for(const foe of this.racers){
   if(foe===r||foe.finish)continue;
   const lead=r.s-foe.s;
   if(lead< -6)r.passed[foe.id]=0;
   if(lead>4&&r.passed[foe.id]===0){
    r.passed[foe.id]=1;
    if(Math.abs(foe.x-r.x)<13&&r.v>foe.v+1.5){
     stats.passes++;r.chainPass=this.t-r.lastPass<2.4?r.chainPass+1:1;r.lastPass=this.t;
     r.charge=Math.min(100,r.charge+7*r.chainPass);
     if(r.chainPass>=2){r.turbine=Math.max(.52,r.turbine);this.announce(r,'连超 ×'+r.chainPass,'破风提速','#70ffea',2,.89)}
     this.emit(r,'pass',r.chainPass);
    }
   }
  }
  stats.top=Math.max(stats.top,r.v);
  finishDrive(r,dt);
  if(r.s>=c.length){
   r.finish=this.t-(r.s-c.length)/Math.max(1,r.s-prevS)*dt;
   if(this.winnerAt===null)this.winnerAt=r.finish;
   this.emit(r,'finish');
  }
 }
 wall(r,impact){
  const [lo,hi]=limits(this.course,r,impact,this);
  if(r.x<lo||r.x>hi){
   const dir=r.x<lo?-1:1;
   const f=forkAt(this.course,r.s),parting=f&&r.s<f.a&&r.s>f.a-34&&Math.abs(r.x*f.side-f.lane(r.s).tip)<8.28;
   if(!parting&&impact&&r.wallTime<=0&&(r.dx*dir>2||Math.abs(r.steer)>.6)&&!defend(this,r)){
    this.hit(r,false);r.wallTime=.83;
   }
   r.x=dir<0?lo:hi;r.dx=-dir*(parting?Math.max(1.4,r.dx*-dir):impact?clamp(Math.abs(r.dx)*.46,3,11):2);
   if(impact&&!parting)r.steer*=.18;
  }
 }
 separate(){
  const a=this.racers;
  for(let i=0;i<a.length-1;i++){
   const r=a[i];if(r.finish)continue;
   for(let j=i+1;j<a.length;j++){
    const q=a[j];if(q.finish)continue;
    const gap=q.s-r.s;
    if(Math.abs(gap)>7.35||Math.abs(r.y-q.y)>2.12||r.mech>0||q.mech>0||onInside(r)!==onInside(q))continue;
    // Rounded hull with room for the horizontal stabilizers at the stern.
    const width=(Math.abs(gap)<2.7?6.05:4.62)*Math.sqrt(1-gap*gap/56);
    const dx=q.x-r.x;
    if(Math.abs(dx)>=width)continue;
    const dir=Math.abs(dx)<.03?(r.x>0?-1:1):Math.sign(dx);
    const n=width-Math.abs(dx);
    const spring=clamp((r.dx-q.dx)*dir*.30+Math.abs(r.v-q.v)*.09,.28,10);
    q.x+=n*.51*dir;r.x-=n*.51*dir;
    q.dx+=dir*spring;r.dx-=dir*spring;
    if(Math.abs(gap)>4){
     const back=gap>0?r:q,lead=back===r?q:r;
     const impulse=Math.max(0,back.v-lead.v)*.25;
     back.v-=impulse;lead.v=Math.min(98,lead.v+impulse*.65);
    }
    this.wall(r,false);this.wall(q,false);
   }
  }
 }
 step(controls=[]){
  if(this.finished)return;
  const old=this.t;
  this.t=(++this.ticks)*STEP;
  if(old<0){
   if(Math.ceil(-old)!==Math.ceil(-this.t))this.emit(this.racers[0],'count',Math.ceil(-this.t));
   for(const r of this.humans){
    const c=controls[r.id]||idle;
    if(c.gas&&!r.wasGas && this.t>-.55)r.start=1;
    r.wasGas=c.gas;r.wasJump=c.jump;r.wasHop=!!c.hop;
   }
   if(this.t>=0){
    for(const r of this.racers){
     if(r.start||(!r.human&&r.ai.level===2&&r.ai.skill>.7)){
      r.v=19;r.turbine=1.1;punch(r,'start',1,.67,'jet');
      this.announce(r,'完美起航','涡轮爆发','#ffe65a',2,1.35);
     }else r.v=4;
    }
   }
   return;
  }
  updateWorld(this,STEP);
  for(const r of this.racers){
   if(r.finish){
    r.v=Math.max(0,r.v-12*STEP);r.s+=r.v*STEP;
    r.x*=.998;r.lean*=.94;r.y*=.94;r.pitch*=.95;r.yaw*=.95;r.thrust*=.93;
    continue;
   }
   this.drive(r,r.human?(controls[r.id]||idle):pilot(r,this));
  }
  this.separate();this.rank();
  if(this.record&&this.ticks%(120/GHOST_HZ)===0)this.record.frames.push(ghostFrame(this.racers[0]));
  if(this.ghost)this.ghost=readGhost(this.tape,this.t,this.ghost);
  if(this.humans.every(r=>r.finish)){
   this.finished=true;
   if(this.record){this.record.time=this.humans[0].finish;this.record.frames.push(ghostFrame(this.humans[0]))}
  }
 }
 // One live step of the celebration. Rivals advance exactly as classify() would
 // advance them, so the standings do not depend on how long it is shown.
 coast(){
  this.t+=STEP;
  updateWorld(this,STEP);
  for(const r of this.racers){
   if(!r.finish)this.drive(r,pilot(r,this));
   else if(r.human){
    r.cheer=(r.cheer||0)+STEP;
    r.v*=1-STEP*.95;r.s+=r.v*STEP;
    r.x*=.996;r.lean*=.94;r.roll*=.94;r.y*=.94;r.pitch*=.95;r.yaw*=.95;r.dx*=.95;
    r.thrust*=.985;r.turbine=r.kick=r.heat=0;r.jumping=false;
    r.hitAge+=STEP;r.landAge+=STEP;
   }
  }
  this.separate();this.rank();
 }
 // Run remaining CPU opponents through the same fixed-step physics after the
 // humans cross. No time estimates enter the championship standings.
 classify(){
  let n=0;
  while(this.racers.some(r=>!r.finish)&&n++<120*140){
   this.t+=STEP;
   updateWorld(this,STEP);
   for(const r of this.racers)if(!r.finish&&!r.human)this.drive(r,pilot(r,this));
   this.separate();
  }
  this.rank();
  return this.order;
 }
}
