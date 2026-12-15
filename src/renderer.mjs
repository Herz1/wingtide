import * as T from 'three';
import {uniforms,Sea} from './sea.mjs';
import {vessel,tuneJets} from './boat.mjs';
import {vec,disposeTree} from './mesh.mjs';
import {Channel} from './channel.mjs';
import {Spray} from './spray.mjs';
import {atmos} from './atmosphere.mjs';
import {exosuit} from './mech.mjs';
import {Encounters} from './encounters.mjs';
import {SlipLens} from './optics.mjs';
import {surgeVisual} from './feel.mjs';
import {rad,clamp,lerp,smooth} from './courses.mjs';

const textures=new Map();
export async function art(id){
 if(!textures.has(id))textures.set(id,new T.TextureLoader().loadAsync(window.MEDIA[id===4?'redsky':id===5?'stormsky':'sky'+id]).then(tex=>{
  tex.wrapS=T.RepeatWrapping;tex.userData.shared=true;
  return tex;
 }));
 return textures.get(id);
}
export function viewport(w,h,duo,index){
 if(!duo)return {x:0,y:0,w,h};
 return w/h>1.22?{x:Math.floor(w/2)*index,y:0,w:index?w-Math.floor(w/2):Math.floor(w/2),h}:
  {x:0,y:Math.floor(h/2)*index,w,h:index?h-Math.floor(h/2):Math.floor(h/2)};
}
const camNames=['追浪','高空','贴水'];
export {camNames};
export class Stage {
 constructor(canvas){
  this.gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:true,preserveDrawingBuffer:false});
  this.gl.autoClear=false;
  this.gl.setClearColor(0x88ddff,1);
  this.gl.info.autoReset=false;
  this.slipLens=new SlipLens();
  this.cams=[0,1].map(()=>new T.PerspectiveCamera(53,1,.24,1900));
  this.scene=new T.Scene();this.time=0;this.ptr=vec();
  this.scale=1;this.sizeKey='';
 }
 resize(w,h,quality=1,scale=1){
  const key=[w,h,quality,scale].join('-');
  if(key===this.sizeKey)return;
  this.sizeKey=key;
  this.quality=quality;this.scale=scale;
  const dpi=Math.min([.87,1.17,1.75][quality],window.devicePixelRatio||1);
  const ratio=Math.min(dpi,Math.sqrt([870000,1790000,3340000][quality]/(w*h)))*scale;
  this.w=Math.floor(w*ratio);this.h=Math.floor(h*ratio);
  this.gl.setSize(this.w,this.h,false);
 }
 release(){
  this.slipLens.clear();
  if(this.sea)this.sea.dispose();
  disposeTree(this.scene);
  this.sea=this.env=this.race=this.fx=this.boats=this.preview=this.shadow=this.encounters=null;
  this.gl.renderLists.dispose();
 }
 async raceMode(sim){
  const skies=sim.clock===1?[0,1,2,3,4,5]:[sim.seaState.A,5];
  this.maps=[];
  await Promise.all(skies.map(async i=>{this.maps[i]=await art(i)}));
  const sky=this.maps[sim.seaState.A];
  this.release();
  this.race=sim;this.time=0;
  const u=this.u=uniforms(sim.course.id,sky);
  u.uRed.value=sim.red?1:0;
  const scene=this.scene;
  this.sea=new Sea(scene,u);
  this.env=new Channel(scene,u,sim.course);
  this.encounters=new Encounters(this.env,sim);
  this.boats=sim.racers.map(r=>{
   const m=vessel(u,r.hull,r.human);
   if(sim.items){
    const suit=exosuit(u,r.hull);suit.visible=false;
    m.userData.suit=suit;m.add(suit);
   }
   scene.add(m);return m;
  });
  if(sim.ghost){this.shadow=vessel(u,sim.ghost.hull,false,true);scene.add(this.shadow)}
  this.fx=new Spray(scene,sim);
  this.fx.record();
 }
 async showroom(hull){
  const sky=await art(0);
  if(this.preview){
   if(this.preview.hull===hull)return;
   this.scene.remove(this.preview.boat);disposeTree(this.preview.boat);
  }else{
   this.release();
   this.u=uniforms(0,sky);
  }
  const boat=vessel(this.u,hull,true);
  this.scene.add(boat);
  this.preview={hull,boat};
 }
 show(w,h,t,yaw=0){
  if(!this.preview)return;
  const {gl,scene}=this,{boat}=this.preview;
  const cam=this.cams[0];
  cam.aspect=w/h;cam.fov=35;cam.near=.1;
  cam.position.set(0,4.92,-10.7);cam.lookAt(0,.91,0);cam.updateProjectionMatrix();
  const mag=Math.min(1,cam.aspect*.79);
  boat.scale.setScalar(mag);
  boat.position.y=.88*(1-mag)+.076*Math.sin(t*1.72);
  boat.rotation.set(.035, -.79+Math.sin(t*.49)*.16+yaw,.08+.044*Math.sin(.82*t),'YXZ');
  tuneJets(boat,{id:0,v:0,thrust:0},t);
  this.u.uTime.value=t;
  gl.info.reset();gl.setClearColor(0x000000,0);gl.setScissorTest(false);gl.setViewport(0,0,this.w,this.h);
  gl.clear();gl.render(scene,cam);
 }
 locate(m,r,t,motion=1){
  const f=this.race.course.at(r.s,r.x);
  const phase=t*3.14+r.id*1.67;
  const wave=.084*Math.sin(phase+f.x*.22)+.052*Math.sin(t*2.38+f.z*.51);
  const y=r.y+.08+wave+.068*r.thrust;
  const dive=(r.waterHit||0);
  m.position.set(f.x,y-dive*.145,f.z);
  const pop=(r.visualPitch||0)*Math.min(1.1,motion);
  m.position.y+=pop*1.51;
  m.rotation.set(r.pitch+pop+.02*Math.sin(t*2.38+f.z*.31)+Math.sin(dive*21)*.045,-f.h-r.yaw,r.lean+.012*Math.sin(phase),'YXZ');
  const suit=m.userData.suit;
  if(suit){
   const k=smooth(r.form||0),model=m.userData.model;
   suit.visible=k>.005;
   if(suit.visible){
    suit.userData.pose(k,t,r.roll);
    suit.scale.setScalar(.11+.89*k);suit.position.y=k*.58;
   }
   model.rotation.x=-k*.22;
   model.scale.set(1-.16*k,1-.31*k,1-.36*k);
   model.position.y=.18*k;
   m.rotation.z=lerp(m.rotation.z,r.roll*.63,k);
  }
  tuneJets(m,r,t,motion);
 }
 camera(r,cam,aspect,opts,t){
  const course=this.race.course;
  const mode=opts.camera||0;
  const speed=clamp(r.v/82),jet=r.thrust,motion=opts.motion??1;
  const base=course.at(r.s,r.x);
  const portrait=clamp((1.29-aspect)/.84);
  const lead=clamp((this.race.t+3.14)*.4);
  const intro=1-smooth(lead);
  const impulse=surgeVisual(r,motion),drop=impulse.shock;
  const energy=impulse.kick*(1-.23*portrait)*(mode===1?.77:1);
  const slide=r.snap*motion;
  const fov=[52.4,54,55][mode]+speed*5.35+jet*motion*6.2+portrait*11
    +energy*5.95+motion*(r.heat*1.21-r.snap*1.4+drop*.9);
  const radius=([11.56,14.62,8.94][mode]+portrait*6.32+intro*3.5+jet*.63+r.form*4)
    +energy*.47+slide*(r.carving?1.48:.39);
  const spring=Math.sin(r.landAge*28.0)*drop;
  const lift=[5.73,8.95,4.1][mode]+portrait*2.65+intro*3.14-speed*.34*motion+r.y*.918+r.form*4.05
     -.29*energy-.279*spring-.11*slide;
  const ahead=course.heading(r.s+21+speed*12);
  const heading=base.h+(ahead-base.h)*.38;
  const rot=heading+(r.bankYaw*.21+r.bankSide*.032)*Math.min(motion,1.3)+intro*.23;
  const yaw=heading+r.yaw*.138*Math.min(motion,1.18)+intro*.23;
  const x=base.x-Math.sin(rot)*radius;
  const z=base.z+Math.cos(rot)*radius;
  const bump=motion*(r.bump||0);
  cam.position.set(x+Math.sin(t*57)*bump*.48,lift+.12*bump*Math.sin(t*91)+.046*Math.sin(t*3.33),z+bump*.08);
  const pitch=[.164,.264,.134][mode]+portrait*.079+intro*.097+clamp(r.y*.006,0,.098)-jet*.034*motion
    -energy*.032+slide*.01-.011*spring;
  const roll=motion*(r.cameraSway*-.152+clamp(course.curve(r.s)*1.93,-.035,.035)+bump*Math.sin(72*t)*.095+r.snap*r.driftSide*.018);
  cam.aspect=aspect;cam.fov=fov;cam.near=.195;
  cam.rotation.set(-pitch,-yaw,roll,'YXZ');
  if(r.cheer>0)this.salute(r,cam,base,rot,radius,lift,motion);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 // After the line the boom swings past the beam and settles ahead of the bow.
 salute(r,cam,base,rot,radius,lift,motion){
  const k=smooth(clamp(r.cheer/1.75)),aim=smooth(clamp(r.cheer/.62));
  const turn=rot+(motion<.42?1.2:2.52)*k+.035*r.cheer*k,form=r.form||0,reach=lerp(radius,10.2+6.6*form,k);
  cam.position.set(base.x-Math.sin(turn)*reach,lerp(lift,2.75+.9*form,k)+r.y,base.z+Math.cos(turn)*reach);
  const from=cam.quaternion.clone();
  cam.up.set(0,1,0);cam.lookAt(base.x,lerp(1.7,1.95+2.5*form,k)+r.y,base.z);
  const to=cam.quaternion.clone();
  cam.quaternion.copy(from).slerp(to,aim);
  cam.fov=lerp(cam.fov,47,k);
 }
 // Return screen-space coordinates in the local HUD for a world-space signal.
 project(id,s,x,y){
  const c=this.race.course;
  const p=c.at(s,x,y);
  this.ptr.set(p.x,p.y,p.z).project(this.cams[id]);
  return {x:(1+this.ptr.x)*.5,y:(1-this.ptr.y)*.5,z:this.ptr.z};
 }
 draw(t,opts,director=null){
  const {race:sim,gl,scene,u,quality:q}=this;
  if(!sim)return;
  this.time=t;
  gl.info.reset();
  gl.setScissorTest(false);gl.setViewport(0,0,this.w,this.h);
  gl.setClearColor(0x8ce2ff,1);gl.clear();
  u.uTime.value=t;u.uDist.value=[442,595,748][q];u.uLow.value=q===0?1:0;
  atmos(sim,u,this.maps,q,opts);
  for(const r of sim.racers)this.locate(this.boats[r.id],r,t,opts.motion);
  if(this.shadow){
   this.locate(this.shadow,sim.ghost,t);
   this.shadow.visible=opts.ghost!==false&&sim.t>0&&Math.abs(sim.ghost.s-sim.racers[0].s)<172&&sim.t<sim.tape.time;
  }
  const views=director?[sim.racers[director.subject]]:sim.humans;
  for(const r of views){
   const cam=this.cams[director?0:r.id],area=viewport(this.w,this.h,sim.duo&&!director,director?0:r.id);
   const {x,w,h}=area,y=this.h-area.y-h;
   const ratio=w/h;
   const reverse=director?director.direct(r,cam,ratio,opts):r.cheer>.45;
   if(!director)this.camera(r,cam,ratio,opts,t);
   this.env.update(r,t,q,reverse,opts.motion);
   this.encounters.update(r,t,reverse);
   for(const other of sim.racers){
    const model=this.boats[other.id],ds=other.s-r.s;
    model.visible=other===r||ds>(director||reverse?-215:-6.45)&&ds<Math.min(q?260:173,u.uDist.value*.85);
    if(model.visible)for(const jt of model.userData.jets)jt.nozzle.visible=ds<(q?139:69);
   }
   this.fx.update(r,h,q,t,opts.motion);
   this.sea.update(gl,scene,cam,sim.duo&&!director?Math.max(0,q-1):q,w,h);
   gl.setViewport(x,y,w,h);gl.setScissor(x,y,w,h);gl.setScissorTest(true);
   gl.render(scene,cam);
   this.slipLens.paint(gl,r,cam,this,x,y,w,h,director?0:r.id,opts,t,reverse,!!director);
  }
  gl.setScissorTest(false);gl.setViewport(0,0,this.w,this.h);
 }
}
