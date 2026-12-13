// Re-simulate the same inputs and random seed. All competitors, kit rolls and
// weather are part of the original race, including both human controllers.
import {Race,STEP} from './sim.mjs';
import {clamp,smooth,lerp,timeStr} from './courses.mjs';
import {margin,forkAt} from './routes.mjs';
export const lenses=['转播','追浪','迎面','航拍','侧跟'];
const leader=(cfg)=>new Race(cfg);
export class Logbook {
 constructor(config){
  this.config=config;
  this.n=config.mode==='duo'?2:1;
  this.head=0;this.data=new Float32Array(400*120*this.n*2);
  this.moments=[];this.last=-3;this.duration=0;this.offset=Math.round(3.16/STEP);
 }
 push(input){
  if(this.head+this.n*2>this.data.length){
   const d=new Float32Array(this.data.length*2);d.set(this.data);this.data=d;
  }
  for(let i=0;i<this.n;i++){
   const c=input[i]||{};
   this.data[this.head++]=c.steer||0;
   this.data[this.head++]=(+!!c.gas)+2*!!c.brake+4*!!c.jump+8*!!c.item+16*!!c.drift+32*!!c.hop+64*(c.profile??1)+256*(c.sensitivity??100);
  }
 }
 mark(t,e){
  if(t<.5||t<this.last+1.23)return;
  if(e.k==='item'&&[1,5,6].includes(e.info)||e.k==='stamp'||e.k==='shortcut'||e.k==='wind'||e.k==='pass'&&e.info>1||e.k==='ring'&&e.info===3||e.k==='slide'&&e.info>=2){
   this.moments.push({t,id:e.id,k:e.k,i:e.info});this.last=t;
  }
 }
 end(sim){
  this.duration=sim.t;this.results=sim.humans.map(r=>r.finish);
  this.data=this.data.slice(0,this.head);
 }
 input(i,out){
  for(let j=0;j<this.n;j++){
   const k=(i*this.n+j)*2,bits=this.data[k+1];
   out[j].steer=this.data[k];out[j].gas=!!(bits&1);out[j].brake=!!(bits&2);
   out[j].jump=!!(bits&4);out[j].item=!!(bits&8);
   out[j].drift=!!(bits&16);out[j].hop=!!(bits&32);out[j].profile=(bits>>6)&3;out[j].sensitivity=bits>>8;
  }
  return out;
 }
}
export class Theatre {
 constructor(tape,stage,fx=()=>{}){
  this.tape=tape;this.stage=stage;this.g=leader(tape.config);this.speed=1;
  this.playing=true;this.time=0;this.subject=0;this.lens=0;
  this.index=0;this.pad=[{},{}];this.hook=fx;
 }
 restart(){
  this.g=leader(this.tape.config);this.index=0;
  const st=this.stage;
  st.race=this.g;st.fx.race=this.g;st.encounters.sim=this.g;
  st.encounters.extras.forEach((e,i)=>e.r=this.g.racers[i]);
  st.fx.history=this.g.racers.map(()=>[]);st.fx.spark=[];
 }
 seek(t,live=false){
  if(this.g.t>t+STEP)this.restart();
  this.time=clamp(t,0,this.tape.duration);
  const tick=Math.round(this.time/STEP);
  const g=this.g;
  while(!g.finished&&g.ticks<tick&&this.index<this.tape.head/(this.tape.n*2)){
   g.step(this.tape.input(this.index++,this.pad));
   if(g.ticks>tick-128&&g.ticks%4===0)this.stage.fx.record();
   for(const e of g.events){
    if(g.ticks>tick-96&&['ring','bump','stamp','ready','item','shortcut','block'].includes(e.k))this.stage.fx.burst(g.racers[e.id],e.k);
    if(live&&e.id===this.subject)this.hook(e);
   }
   g.events.length=0;
  }
  if(this.time>=this.tape.duration)this.playing=false;
 }
 next(){
  const moments=this.tape.moments;
  const jump=moments.find(o=>o.t>this.time+1.52);
  if(jump){this.subject=jump.id;this.seek(jump.t-1.02)}
  else this.seek(this.time<this.tape.duration-3?this.tape.duration-2.61:0);
  this.playing=true;
 }
 play(){
  if(!this.playing&&this.time>this.tape.duration-STEP*2)this.seek(0);
  this.playing=!this.playing;
 }
 // Monotonic follow, three-quarter bow, overhead and tracking shots. Aim in
 // Frenet coordinates, then trim the camera boom against both channel banks.
 direct(r,cam,aspect,opts){
  const live=this.g,course=live.course,t=this.time;
  const segment=t/4.25;
  const phase=segment%1;
  let lens=this.lens;
  if(!lens)lens=[2,1,4,3,1,2,1,4,3,2][Math.floor(segment)%10];
  const inside=r.branch>=0&&r.branch<10;
  const stage=this.stage;
  const start=course.at(r.s,r.x,r.y);
  const port=course.mirror?-1:1;
  const k=r.form;
  if(lens===1){
   stage.camera(r,cam,aspect,opts,t);return false;
  }
  const orient=course.heading(r.s)+r.yaw*.44;
  const move=Math.sin(t*.63);
  const side=port;
  const pitch=clamp(1-aspect,0,.71);
  let lateral,distance,height,fov;
  if(lens===2){
   distance=(12.33+3.86*k+pitch*8)*(1-.078*Math.cos(t*.76));
   lateral=side*(5.61*move);height=3.14+1.16*Math.cos(t*.77)+3.83*k;
   fov=46+pitch*19;
  }else if(lens===3){
   distance=-16.82;lateral=port*7; height=23.5+k*2;fov=55.82+pitch*16;
  }else{
   distance=6.1+3.25*Math.sin(t*.64);
   lateral=side*(12.42+3.89*k+pitch*8);height=5.11+1.52*Math.sin(t*.68)+2.9*k;fov=46.9+pitch*20;
  }
  const s=r.s+distance;
  const safety=margin(course,s,Math.sign(r.x+lateral))-2.28;
  let d=clamp(r.x+lateral,-safety,safety);
  const fork=forkAt(course,s);
  if(fork&&s>fork.a-6&&s<fork.b+5){
   const u=fork.lane(s);
   const m=u.tip-fork.side*d;
   if(inside||m<5&&u.tip-r.x*fork.side<1.5)d=fork.side*Math.max(d*fork.side,u.tip+u.divider+2.4);
   else if(m<6)d=fork.side*(u.tip-u.divider-3.4);
   if(inside&&lens===4)height+=5;
  }
  if(lens===3){
   const next=Math.min(...course.bridges.map(b=>Math.abs(b-s)),...course.forks.flatMap(f=>[Math.abs(s-f.a),Math.abs(s-f.b)]));
   height=lerp(14.36,height,smooth(clamp((next-23)/47)));
  }
  const p=course.at(s,d);
  const target=course.at(r.s+(lens===3?5.1:0),r.x,r.y+1.25+k*1.87);
  const radius=11.3+4.11*k+pitch*5;
  const rise=Math.sqrt(Math.max(0,radius*radius-(target.x-p.x)**2-(target.z-p.z)**2));
  let camY=Math.min(36.9,Math.max(height,r.y+height*.85,rise>0?target.y+rise:0));
  if(course.bridges.some(b=>Math.abs(b-s)<24)||fork?.id===1)camY=Math.min(camY,21.25);
  cam.position.set(p.x,camY,p.z);
  cam.up.set(0,1,0);
  cam.lookAt(target.x,target.y-(this.hidden?0:.58),target.z);
  if(lens!==3)cam.rotateZ(.053*move);
  cam.aspect=aspect;cam.fov=fov;cam.near=.204;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  return distance>0;
 }
 draw(opts){
  this.stage.draw(this.time+this.tape.offset*STEP,opts,this);
 }
}
