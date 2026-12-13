import * as T from 'three';
import {Pen,mesh,put,canvasTex,label,blend,tint} from './mesh.mjs';
import {coastShader} from './sea.mjs';
import {terrain} from './land.mjs';
import {landmarks} from './landmarks.mjs';
import {makeForks} from './forks.mjs';
import {GateLight} from './gate-light.mjs';
import {forkAt,margin} from './routes.mjs';
import {tau,clamp,rand,lerp} from './courses.mjs';
const navy=0x092740,white=0xffffff,red=0xff3826,yellow=0xffea3a,mint=0x5dffee;
const sides=[-1,1];
function arrowY(g,x,y,z,d,w,h,c){
 const len=w*.5;
 const P=(a,b)=>[x+d*len*a,y+h*b*.5,z];
 g.quad(P(-1,-1),P(.04,-1),P(1,0),P(-.04,0),c);
 g.quad(P(-1,1),P(.04,1),P(1,0),P(-.04,0),c);
}
function wingMark(g,x,y,z,r,c){
 for(const d of sides){
  g.quad([x,y-.32*r,z],[x+d*1.34*r,y+.6*r,z],[x+d*.96*r,y+.02*r,z],[x,y-.68*r,z],c);
  g.tri([x+d*.31*r,y+.18*r,z],[x+d*.82*r,y+.39*r,z],[x+d*.12*r,y-.1*r,z],c);
 }
}
function railing(g,c,from,end){
 const night=c.id>1;
 const warn=night?0xff3681:red;
 const tone=night?0x44eaff:white;
 for(let side of sides){
  for(let s=from;s<end;s+=8){
   const a=c.at(s,margin(c,s,side)*side),b=c.at(s+8,margin(c,s+8,side)*side),k=s/8;
   const outside=side*c.curve(s+6)<-.0026;
   const col=forkAt(c,s)?.side===side?(k%2?0xa4ff33:0x174b57):k%2?warn:tone;
   g.set();
   const pt=(f,x,h)=>[f.x+side*x*f.co,h,f.z+side*x*f.si];
   g.quad(pt(a,0,.66),pt(b,0,.66),pt(b,.67,.66),pt(a,.67,.66),col);
   g.quad(pt(a,0,.68),pt(b,0,.68),pt(b,0,-.13),pt(a,0,-.13),tint(col,.83));
   if(k%2===0){
    g.set(a);
    g.cyl(0,-.27,0,1.02,1.18,navy,8,.81);
    g.cyl(0,.88,0,.74,.37,white,7,.66,0);
    g.cyl(0,1.25,0,.66,1.15,warn,7,.33,.69);
    g.cyl(0,2.24,0,.39,.35,night?mint:yellow,7,.29,0);
   }
   if(outside&&(k%4===0||Math.abs(c.curve(s))>.009&&k%2===0)){
    g.set(a,-side*.68);
    const w=8.2;
    g.box(0,4.2,0,w,3.51,.37,navy);
    for(let j=-1;j<=1;j++)arrowY(g,j*2.46,4.2,.21,-side,2.45,2.66,night?mint:yellow);
    g.box(0,5.98,0,w,.16,.38,warn,0);
    g.box(0,2.47,0,w,.14,.38,warn,0);
   }else if(k%9===0&&!outside){
    g.set(a,side*.16);
    const col=k%18?0xf94c1a:0x076c9c;
    g.cyl(side*.88,0,0,.113,8.8,navy,4);
    g.quad([side*.88,8.8,0],[side*2.92,8.2,-.8],[side*2.78,3.75,-.4],[side*.88,3.02,0],col);
    for(let i=0;i<3;i++){
     const h=4.6+i*.89;
     g.quad([side*.89,h,.02],[side*2.8,h+.82,-.49],[side*2.8,h+1.17,-.48],[side*.89,h+.32,.03],white);
    }
   }
  }
 }
 g.set();
}
function archway(env,g,s,goal=false){
 const course=env.course,f=course.at(s),w=course.edge(s)+2.6,y=19.8;
 g.set(f);
 const color=goal?0xff512c:0xff661d;
 for(const d of sides){
  g.cyl(d*w,-1,0,3.61,4,navy,10,3);
  g.cyl(d*w,2,0,2.54,15,white,9,2.54);
  g.cyl(d*w,4,0,2.64,1,color,9,2.64,0);
  g.cyl(d*w,6,0,2.64,6.36,color,9);
  g.rod([d*w,16,0],[d*(w-4),y,0],2.63,navy,9,2.69,1,true);
  g.rod([d*(w-4),y,0],[d*(w-2),y-2,0],2.67,color,9);
  for(let i=0;i<3;i++)g.cyl(d*w,12.28+i*.9,0,2.69,.39,navy,9);
  g.cyl(d*w,16,0,.27,8.1,navy,5);
  g.quad([d*w,24,0],[d*(w+9),23.61,-.91],[d*(w+6.8),22,-.8],[d*w,21,0],color);
 }
 g.box(0,y,0,2*w-5,5.45,4.6,navy);
 g.box(0,y-2.75,0,w*2-5,.39,4.67,goal?yellow:mint,0);
 g.box(0,y+2.77,0,w*2-5,.62,4.68,color);
 const tex=canvasTex(2048,256,(ctx,W,H)=>{
  ctx.fillStyle='#f4ffff';
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
   if((j+i)%2)continue;
   ctx.fillRect(2+i*64,j*64,64,64);ctx.fillRect(W-66-i*64,j*64,64,64);
  }
  ctx.save();ctx.translate(W*.5,205);ctx.transform(1.28,0,-.2,1,0,0);
  ctx.fillStyle='#fff';ctx.font='900 222px Race,Impact,sans-serif';ctx.textAlign='center';ctx.fillText(goal?'FINISH':'WINGTIDE',0,0);
  ctx.restore();
 });
 const m=label(tex,2*w-6.2,5.14);env.scene.add(m);put(m,course.at(s-2.335,0,y));
 env.static.push({o:m,s});
 g.set();
}
function ring(p,sky,wind){
 const a=sky?0x0cb8da:0xff8800,b=sky?mint:yellow,ink=sky?0x085a9d:0xbc5310;
 const n=48,R=5.86;
 p.band(0,0,-.12,R+.27,.89,ink,n);
 p.band(0,0,.042,R+.18,.67,a,n);
 p.band(0,0,.09,R+.014,.397,b,n);
 p.band(0,0,.106,R-.041,.11,0xffffee,n);
 p.band(0,0,.082,R-.56,.07,b,n);
 for(let j=0;j<8;j++){
  const l=tau*j/8;
  p.band(0,0,.14,R+.29,.99,ink,2,l-.037,l+.037);
  p.band(0,0,.158,R+.26,.59,white,2,l-.025,l+.025);
  p.band(0,0,.13,R+.43,.099,b,4,l+.12,l+.423);
 }
 for(const d of sides){
  const s=wind?1.62:1;
  p.quad([d*(R+.61),.665,.22],[d*(R+1.32),1.03,.22],[d*(R+.54),-.87,.22],[d*(R-.43),-.17,.22],ink);
  p.tri([d*5.52,.21,.23],[d*(R+.7),.92,.23],[d*(R+.33),-.49,.23],white);
  if(wind)for(let j=0;j<3;j++){
   const y=2.18-j*1.13,k=10-j*1.12;
   p.quad([d*6,y-.25,.21],[k*d,y+1.04,.21],[(k-.72)*d,y-.02,.21],[d*6,y-1,.21],j===0?yellow:mint);
  }
 }
 if(sky)wingMark(p,0,5.38,.28,1.42,white);
}
function ramp(p,wind,wave){
 const rnd=rand(19),c=wind?0x0089c9:0x1657b7;
 const a=wind?0x75fff0:0x79faff;
 const y=z=>.4+(9-z)*.145;
 const surface=(x,z,o)=>[x,y(z)+o,z];
 p.quad(surface(-5,-1,0),surface(5,-1,0),surface(5,10,0),surface(-5,10,0),c);
 for(let j=0;j<3;j++){
  const z=1.7+3*j;
  for(let side of sides){
   p.quad(surface(0,z-1.84,.05),surface(side*3.75,z,.05),surface(side*3.75,z+1.44,.05),surface(0,z-.4,.05),j%2?white:a);
  }
 }
 for(const side of sides){
  const x=side*5;
  p.quad([x,-.5,-1],surface(x,-1,0),surface(x,10,0),[x,-.5,10],navy);
  p.rod(surface(x,10,0),surface(x,-1,0),.41,wind?yellow:a,6,.49,0,true);
  for(let k=0;k<3;k++)p.cyl(x,.2,k*3.6,.61,2.5-k*.48,wind?0x11ddd8:0x3e95fc,6);
  if(wave){
   for(let j=0;j<13;j++)p.tri([x*.96,1.7,0],[x*1.68,.2,-2],[x*(1+.63*rnd()),1+rnd()*3.13,4*rnd()],j%2?0xb6fffe:0x18d9ec);
  }
 }
 p.box(0,.81,-.91,10,1.9,.3,navy);
}
function block(p){
 p.box(0,.77,0,7.42,2.21,3.1,navy);
 p.box(0,1.33,0,7.1,1.96,3.24,red,.33);
 p.box(0,2.23,0,7.34,.31,3.28,0xff7145,0);
 for(const d of sides){
  p.box(3.05*d,.92,0,.48,2.58,3.39,navy);
  p.box(3.05*d,2.36,0,.37,.28,3.42,yellow,0);
  p.rod([d*1.11,.36,1.694],[-d*1.11,2.21,1.694],.261,white,5,.261,0,true);
  p.rod([d*1.88,.43,1.67],[d*2.53,2.19,1.67],.187,white,5,.187,0,true);
  p.cyl(3.11*d,2.4,0,.29,.57,0xfff687,7,.26,0);
 }
}
function stamp(p){
 p.rod([0,0,-.34],[0,0,.34],2.45,0xff9500,12,2.45,1,true);
 for(let d of sides){
  p.band(0,0,d*.38,2.46,.21,0xffef56,24);
  p.band(0,0,d*.394,2.14,.106,white,24);
  p.band(0,0,d*.388,2.02,2.02,0xf04e20,20);
  wingMark(p,0,.14,.42*d,1.39,white);
  p.band(0,0,d*.42,.387,.391,0xfff692,12); // sun under the wing
 }
}
export class Channel {
 constructor(scene,u,c){
  this.scene=scene;this.u=u;this.course=c;this.static=[];this.movers=[];this.items=[];
  this.material=coastShader(u);
  this.gateLight=new GateLight(scene);
  const parts={};
  for(const [k,fn] of Object.entries({wind:p=>ring(p,true,true),sky:p=>ring(p,true,false),ring:p=>ring(p,false,false),block,stamp,blue:p=>ramp(p,false,c.id===2),ramp:p=>ramp(p,true,c.id===2)})){
   const pen=new Pen();fn(pen);parts[k]=pen.build();
  }
  for(const o of c.objs){
   const key=o.k==='sky'&&o.wind?'wind':o.k==='ramp'&&!o.wind?'blue':o.k;
   const m=mesh(parts[key],this.material,scene);put(m,c.at(o.s,o.x,o.y));
   this.items.push({m,o});
  }
  this.built=new Set();
  const p=new Pen();
  // archways are independent of streaming
  archway(this,p,-5);archway(this,p,c.length,true);
  mesh(p.build(),this.material,scene);
  makeForks(this);
  this.make(-1);for(let n=0;n<5;n++)this.make(n);
 }
 make(i){
  if(this.built.has(i)||i*160>this.course.length+260||i< -1)return;
  this.built.add(i);
  const a=i*160,b=a+160,p=new Pen();
  terrain(this,p,a,b,i);landmarks(this,p,a,b,i);
  if(a<this.course.length+40)railing(p,this.course,a,b);
  if(p.p.length)this.static.push({o:mesh(p.build(),this.material,this.scene),s:a+80,wide:true});
 }
 motion(p,s,f,init,animate){
  const m=mesh(p.build(),this.material,this.scene);
  put(m,f);m.rotation.order='YXZ';
  if(init)init(m);
  this.movers.push({o:m,s,animate});
 }
 warm(s){
  for(let i=Math.floor(s/160)-1;i<=Math.floor(s/160)+5;i++)this.make(i);
 }
 update(r,t,quality,back=false,motion=1){
  const view=this.u.uDist.value;
  this.gateLight.begin();
  const pos=r.s;
  this.warm(pos);
  if(back)for(let i=Math.floor(pos/160)-5;i<Math.floor(pos/160);i++)this.make(i);
  for(const {o,s,wide} of this.static)o.visible=s-pos>(back?-view-118:wide?(quality===0?-147:-198):-13)&&s-pos<view+(wide?(quality===0?98:175):22);
  for(const {o,s,animate} of this.movers){
   o.visible=s-pos>(back?-view:-96)&&s-pos<view+64;
   if(o.visible)animate(o,t,s-pos);
  }
  for(const {o,m} of this.items){
   const ds=o.s-pos;
   m.visible=ds>(back?-264:-15)&&ds<Math.min(view,o.k==='block'?390:322);
   if(!m.visible)continue;
   const pass=r.tags[o.index]===1;
   if(o.k==='ring'||o.k==='sky'){
    const crossing=pass&&r.lastGate?.i===o.index&&r.hitAge<.049;
    m.visible=(back||ds> -4.03)&&(!pass||crossing);
    m.position.y=o.y+.16*Math.sin(t*2.2+o.s*.15);
    m.scale.setScalar(crossing?1+r.hitAge*1.35:1);
    this.gateLight.add(m,o,r,t,ds,motion);
   }else if(o.k==='stamp'){
    m.visible=!pass;m.rotation.y=-this.course.heading(o.s)+Math.sin(t*2.85)*.82;
    m.position.y=o.y+.39*Math.sin(t*4.4);
   }else if(o.k==='block')m.position.y=.07*Math.sin(t*3.8+o.s);
  }
 }
}
