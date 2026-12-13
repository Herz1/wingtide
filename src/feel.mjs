// The same time envelopes drive hull, camera, light, sound and the HUD.
// They advance on simulation ticks so replays and the two views agree.
import {clamp,lerp,smooth} from './courses.mjs';
export const DRIFT_READY=.285;
export const DRIFT_FULL=.69;
export const DRIFT_GRACE=.14;
export const gateColors={
 brass:[0xffa515,0xffe342,0xfff6c1],
 air:[0x007dfc,0x20faff,0xcfffff],
 triple:[0xff6211,0xffc829,0xffff87],
 jet:[0x1576ff,0x23dcff,0xa9fcff],
 drift:[0xf73586,0xff714a,0xffed72],
 red:[0x8c33ff,0xacff1b,0xebff8a]
};
export function prepareDrive(r){
 Object.assign(r,{
  kick:0,driveColor:'jet',lastGate:null,thud:0,pressure:0,
  strike:{age:10,length:0,amp:0,kind:'none'},triple:0,heat:0,settle:0,
  spool:0,spoolLock:0,rush:0,
  driftBuffer:0,snap:0,driftSide:0,chargeBefore:0,chargeAdd:0,
  hitAge:10,landAge:10,bankYaw:0,bankSide:0,cameraSway:0,visualPitch:0,
  draftMeter:0,ribbonClock:0,jetPush:0
 });
}
export function punch(r,kind,power,length,tone='jet'){
 const q=r.strike;
 if(q.age<.075&&q.amp>power)return;
 q.age=0;q.kind=kind;q.length=length;q.amp=power;
 r.driveColor=tone;
 r.kick=Math.max(r.kick,.24*power);
}
export function advanceDrive(r,dt){
 for(const key of ['spool','spoolLock','triple','rush','settle','driftBuffer','jetPush'])if(r[key]>0)r[key]=Math.max(0,r[key]-dt);
 const q=r.strike;
 q.age+=dt;
 const k=clamp(q.age/Math.max(.01,q.length));
 const attack=smooth(clamp(q.age/Math.min(.076,q.length*.21)));
 r.kick=q.amp*(.24+.76*attack)*(1-smooth(clamp((k-.14)/.86)));
 r.ringFlash=clamp(1-(r.hitAge+=dt)/.5);
 r.landAge+=dt;
 r.thud=clamp(1-r.landAge/.319);
 r.ribbonClock+=dt*(.19+clamp(r.v/80)*1.47+r.thrust*.53+r.kick*.94);
}
export function finishDrive(r,dt){
 if(r.bump>0){
  r.jetPush=r.spool=r.triple=r.rush=r.driftBuffer=r.drift=r.settle=0;
  r.strike.age=10;r.kick=0;
 }
 const pressure=r.bump>0?0:Math.max(r.turbine>0?.87:0,r.thrust,r.kick*.97);
 r.pressure=lerp(r.pressure,pressure,clamp(dt*(pressure>r.pressure?27:6.7)));
 r.heat=lerp(r.heat,Math.max(r.kick,.65*clamp(r.triple/.3),r.jetPush>0?.38:0),dt*17);
 r.snap=lerp(r.snap,r.sliding?1:0,dt*(r.sliding?12:5.5));
 r.draftMeter=lerp(r.draftMeter,r.wake?1:0,dt*(r.wake?5:3.8));
 r.bankYaw=lerp(r.bankYaw,r.yaw,dt*8.7);
 r.bankSide=lerp(r.bankSide,clamp(r.dx*.044,-1,1),dt*7.1);
 r.visualPitch=lerp(r.visualPitch,r.kick*.066+.016*r.thrust,dt*19);
 r.cameraSway=lerp(r.cameraSway,r.roll,dt*6.5);
}
export function ringReward(r,o,sky,perfect,chain,gain,offset,vertical,t){
 const palette=chain?'triple':sky?'air':'brass';
 const amp=chain?1.12:sky?.89:perfect?.76:.52;
 r.lastGate={i:o.index,s:o.s,x:o.x,y:o.y,t,offset,vertical,sky,perfect,chain,palette,amp,gain,count:r.stats.streak};
 r.chargeBefore=r.charge;r.chargeAdd=Math.min(gain,100-r.charge);
 r.hitAge=0;r.ringFlash=1;
 if(chain){r.triple=.86;r.rush=Math.max(.51,r.rush)}
 punch(r,chain?'triple':sky?'sky':'ring',amp,chain?.64:sky?.495:perfect?.435:.37,palette);
}
export function engage(r){
 r.spoolLock=.53;
 if(r.charge>=3.48||r.turbine>.14)r.jetPush=.22;
 punch(r,'jet',r.turbine>0?.68:.94,.49,'jet');
}
export function discharge(r,span){
 const hot=span>=DRIFT_FULL;
 r.settle=.38;
 r.turbine=Math.max(r.turbine,clamp(.44+span*.61,.58,1.15));
 r.rush=Math.max(r.rush,hot?.53:.34);
 r.v=clamp(r.v+(hot?8.3:5.4),0,98);
 punch(r,'drift',hot?1.08:.91,hot?.61:.49,hot?'drift':'jet');
}
export function surgeVisual(r,motion=1){
 const a=motion<.42?.13:motion;
 const hit=clamp(r.kick||0,0,1.13),p=r.pressure||0;
 return {kick:hit*a,power:p,shock:clamp((r.thud||0)**2)*a};
}
