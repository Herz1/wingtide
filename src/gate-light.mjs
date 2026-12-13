import * as T from 'three';
import {clamp,smooth} from './courses.mjs';
import {mesh,put,rgb,vec} from './mesh.mjs';
import {gateColors} from './feel.mjs';

// Optical surface co-located with the plane used by the crossing test.
// Eight tapered sectors burn out separately after the bow passes through.
// A hollow center keeps the racing line and opponents visible.
function luminous(geometry,scene){
 const u={base:{value:vec()},light:{value:vec()},shine:{value:vec()},
  clock:{value:0},age:{value:-1},focus:{value:0},energy:{value:0},calm:{value:1},armed:{value:0},air:{value:0}};
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`
   varying vec2 p; varying float elevation;
   void main(){
    vec4 at=modelMatrix*vec4(position,1.);
    p=position.xy;elevation=at.y;
    gl_Position=projectionMatrix*viewMatrix*at;
   }`,
  fragmentShader:`
   varying vec2 p;varying float elevation;
   uniform vec3 base,light,shine;
   uniform float clock,age,focus,energy,calm,armed,air;
   const float PI=3.14159265;
   float band(float r,float center,float w){
    return 1.-smoothstep(w*.38,w,abs(r-center));
   }
   void main(){
    if(elevation<.02)discard;
    float r=length(p);
    if(r<2.66||r>9.66)discard;
    float a=atan(p.y,p.x);
    float hit=max(0.,age);
    float angle=a*1.2732395;
    float phase=abs(fract(angle+.5)-.5);
    float pressure=clamp(1.-hit*4.9,0.,1.);
    vec3 col=vec3(0.);
    float aGlow=0.;
    if(age<0.){
     float w=abs(r-5.67);
     float sun=exp(-w*2.81)*(.39+focus*.51+armed*.2);
     float orbit=fract(angle*.5-clock*.71);
     float skim=max(0.,1.-abs(orbit-.5)*7.);
     float glimmer=band(r,6.52,.112)*skim+band(r,5.01,.065)*smoothstep(.12,.37,orbit)*.78;
     float tick=step(phase,.155)*band(r,4.99-.22*focus,.081+.062*focus);
     float compass=abs(fract(a*.63661977+.5)-.5);
     float inward=band(r,4.27+.68*smoothstep(0.,.056,compass),.151)*step(compass,.056);
     col=base*sun*.83+shine*(glimmer+tick*(.75+.19*focus))+light*inward*focus;
     float coil=abs(fract(angle-.82*clock)-.44);
     if(armed>.5)col+=light*(.98*band(r,6.97,.115)*step(coil,.23)+.64*band(r,6.78,.053));
     aGlow=(.65+.33*energy)*(.83+.17*calm);
    }else{
     float t=hit;
     float ring=5.69+hit*(7.+6.*energy);
     float spread=1.-smoothstep(.017,.21,t);
     float seg=abs(fract(angle+t*.83+.5)-.5);
     float arc=1.-smoothstep(.29*spread,.34*spread+.017,seg);
     float trail=band(r,ring-.31,.71)*(.42+.58*arc);
     float streak=band(r,ring,.19)*(.88+.31*arc);
     float echo=band(r,4.77+t*16.,.051+.073*spread);
     float tones=fract(angle*3.1-.66*t);
     float flash=band(r,5.59,.21+1.85*t)*max(.0,1.-t*14.);
     col=shine*(.83*flash+streak+echo*.91)+light*trail
         +base*exp(-abs(r-ring)*1.38)*.64
         +light*(1.-smoothstep(.02,.11,abs(tones-.5)))*band(r,ring+.76,.46);
     aGlow=pressure*(.56+.36*energy)*(.22+.78*calm);
    }
    gl_FragColor=vec4(col,clamp(aGlow,0.,1.));
   }`
 });
 const m=mesh(geometry,material,scene);m.renderOrder=3;m.visible=false;
 return {m,u};
}
export class GateLight {
 constructor(scene){
  const geo=new T.PlaneGeometry(19.5,19.5);
  this.pool=Array.from({length:6},()=>luminous(geo,scene));
 }
 begin(){this.next=0;for(const v of this.pool)v.m.visible=false}
 add(m,o,r,t,ds,motion){
  const gate=r.lastGate,pass=r.tags[o.index]===1;
  const age=pass&&gate&&gate.i===o.index?r.hitAge:-1;
  if(pass&&(age<0||age>.203)||ds>118||ds< -15||this.next===this.pool.length)return;
  if(!pass&&ds<0)return;
  const v=this.pool[this.next++],u=v.u;
  const sky=o.k==='sky',triple=r.stats.streak%3===2&&!pass;
  const palette=gateColors[pass?gate.palette:sky?'air':triple?'triple':'brass'];
  u.base.value.copy(rgb(palette[0]));u.light.value.copy(rgb(palette[1]));u.shine.value.copy(rgb(palette[2]));
  const center=r.x+r.dx*clamp(ds/Math.max(r.v,12),0,.155);
  const altitude=sky?clamp((r.y-1)/5):clamp(1-r.y/7);
  u.focus.value=smooth(clamp((4.33-Math.abs(o.x-center))/2.11))*clamp(1-ds/72)*altitude;
  u.armed.value=Number(triple);u.clock.value=t;
  u.age.value=age;u.energy.value=pass?gate.amp:clamp(1-ds/124);
  u.calm.value=clamp(motion);u.air.value=sky?1:0;
  v.m.visible=true;v.m.position.copy(m.position);v.m.quaternion.copy(m.quaternion);
  v.m.translateZ(.24);
 }
}
