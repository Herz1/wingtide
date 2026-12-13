import * as T from 'three';
import {Pen,put,mesh,vec,canvasTex,tint,add,label} from './mesh.mjs';
import {rand,clamp,lerp,tau,rad,fleet} from './courses.mjs';
import {danger,kits,activeKit} from './tide.mjs';
import {coastShader} from './sea.mjs';
import {print,itemMark} from './livery.mjs';
import {margin,forkAt} from './routes.mjs';

const blue=0x155b91,navy=0x101b3c,white=0xf8ffff,honey=0xffee44,orange=0xff4f24;
function board(w,h,draw){
 const tex=canvasTex(w,h,draw);tex.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true,depthWrite:true,alphaTest:.24});
}
function crateGraphic(red,mech){
 return board(256,256,(g,W,H)=>{
  const bg=red?'#871231':mech?'#1b345b':'#0935a3';
  const fg=mech?'#ddff3b':red?'#ffead0':'#fffc89';
  const bg2=mech?'#7b27c3':red?'#ff2414':'#0087fc';
  const edge=mech?'#96ff28':red?'#ffbd58':'#41ffef';
  const rect=(x,y,w,h,r,color)=>{
   g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
  };
  rect(0,0,W,H,33,bg);
  rect(6,6,244,244,30,edge);
  const grad=g.createLinearGradient(10,0,244,230);
  grad.addColorStop(0,bg2);grad.addColorStop(.62,bg);grad.addColorStop(1,bg2);
  rect(14,14,228,228,24,grad);
  g.beginPath();g.moveTo(26,89);g.lineTo(197,22);g.lineTo(239,30);g.lineTo(28,171);g.fillStyle='#ffffff29';g.fill();
  for(const x of [21,204])for(const y of [24,204])rect(x,y,29,27,6,fg);
  print(g,mech?'assembly':'help-hexagon',128,128,186,fg,.04);
  if(red)for(let i=0;i<9;i++){
   g.save();g.transform(1,0,-.31,1,0,0);rect(128+i*14,219,8,14,0,'#ffb646');g.restore();
  }
 });
}
function boxPart(red,rare){
 const group=new T.Group(),size=4.2;
 const mat=crateGraphic(red,rare);
 const base=mesh(new T.BoxGeometry(size,size,size),mat,group);
 const key=rare?0xc7ff13:red?0xff683d:0x4dfcf7;
 const edges=new T.LineSegments(new T.EdgesGeometry(base.geometry),new T.LineBasicMaterial({color:key}));
 group.add(edges);
 return group;
}
function sharkShape(g,red){
 const d=red?0x282036:0x194268,flesh=red?0x792368:0x5b96b2;
 const skin=red?0x5b3c80:0x2e6585,belly=red?0xe7d8cf:0xe0f4f0;
 const N=12;
 let prev;
 // Directed along +X, nose, gill slit, shoulder, peduncle. Lateral fin sweep.
 for(const [x,r,mid] of [[5.55,.06,0],[4.86,.72,0],[3.94,1.18,0],[2.32,1.56,0],[.57,1.62,.13],[-1.35,1.41,.17],[-2.99,.89,.03],[-4.4,.413,0],[-4.99,.34,0]]){
  const row=[];
  for(let i=0;i<N;i++){
   const a=i*tau/N;row.push([x,mid+Math.cos(a)*r,Math.sin(a)*r*.92]);
  }
  if(prev)for(let i=0;i<N;i++){
   const k=(i+1)%N,top=Math.cos((i+.5)*tau/N);
   const col=top<-.29?belly:top<.23?flesh:top<.8?skin:d;
   g.quad(prev[i],prev[k],row[k],row[i],tint(col,.98+.1*Math.sin(i+.7)));
  }
  prev=row;
 }
 for(const s of [-1,1]){
  g.tri([1.8,.02,1.23*s],[-.57,-.49,1.21*s],[-1.69,-1.43,4.04*s],flesh);
  g.tri([1.8,.02,1.23*s],[-.57,.18,1.46*s],[-1.69,-1.43,4.04*s],skin);
  g.tri([1.11,1.55,.316*s],[-1.48,1.44,.21*s],[-1.63,4.8,.07*s],skin);
  g.tri([.26,2.7,.28*s],[-1.52,2.77,.194*s],[-1.63,4.8,.09*s],d);
  g.tri([.48,2.52,.31*s],[-1.51,2.53,.212*s],[-1.54,2.97,.202*s],red?0xc6ff38:0xff7332);
  const center=[3.91,.315,1.052*s];
  g.rod(center,[3.92,.317,1.219*s],.316,navy,8,.29,0,true);
  g.rod([3.98,.384,1.241*s],[3.98,.38,1.255*s],.134,red?0xf7ff24:white,7,.137,0,true);
  g.quad([5.26,0,.522*s],[4.21,-.357,1.11*s],[3.29,-.56,1.26*s],[3.64,-.81,1.14*s],0x772637);
  for(let k=0;k<4;k++){
   const x=3.63+k*.31,z=(1.3-k*.08)*s,y=-.534+k*.075;
   g.tri([x,y,z],[x+.24,y+.062,z-.055*s],[x+.08,y-.22,z-.03*s],white);
  }
  for(let k=0;k<3;k++){
   const x=2.03+k*.28;
   g.rod([x,.46,1.44*s],[x-.19,-.37,1.4*s],.057,d,4,.027);
  }
  if(red){
   g.rod([-1,2,.66*s],[-2.16,4.1,.92*s],.15,orange,4,.032);
   for(let k=0;k<4;k++)g.box(-k*.73,.37,1.55*s,.42,1.27,.17,k%2?honey:0xee4b34);
  }
 }
 g.tri([1.11,1.55,-.316],[1.11,1.55,.316],[-1.63,4.8,0],d);
}
function tailShape(g,red){
 const c=red?0xdc342d:0x2b5172;
 for(const s of [-1,1]){
  const a=[.12,.28*s,0],b=[-1.61,2.64*s,0],c1=[-1.3,.33*s,0],d=[-.89,.09,-.35],e=[-.89,.09,.35];
  for(const v of [d,e]){
   g.tri(a,b,v,c);g.tri(b,c1,v,tint(c,1.21));g.tri(c1,a,v,c);
  }
 }
}
function spiral(red){
 const col=red?0xff4317:0x162f8a;
 const ring=new Pen(),n=64;
 // Shifting dark funnel, light foam arms and highly visible outer danger ring.
 for(let i=0;i<9;i++){
  const r=10-i*1.1;
  ring.band(0,.07+i*.039,0,r,1.21,tint(col,.43+.071*r),n,0,tau,false);
 }
 for(let j=0;j<6;j++){
  const p=(t,k)=>[Math.cos(t*3.61+j*tau/6)*(1+t*10+k),.515+Math.sin(t*6.3)*.12,Math.sin(t*3.61+j*tau/6)*(1+t*10+k)];
  for(let i=0;i<25;i++){
   const a=i/25,b=(i+1)/25,k=.54+.26*Math.sin(a*6.3);
   ring.quad(p(a,0),p(b,0),p(b,k),p(a,k),i%8?red?0xffb528:0x27bcf5:white);
   if(i>8&&i%3!==0)ring.quad(p(a,k),p(b,k),p(b,k+.187),p(a,k+.168),white);
  }
  ring.band(0,.65,0,10.03,.43,orange,9,tau*j/6,tau*j/6+.75,false);
  ring.band(0,.65,0,10.13,.18,white,10,tau*j/6+.16,tau*j/6+.811,false);
 }
 ring.band(0,.62,0,2.36,2.37,0x070c27,32,0,tau,false);
 return ring.build();
}
function spritz(p,color=0xe5ffff){
 const rng=rand(299);
 for(let i=0;i<35;i++){
  const a=rng()*tau,r=2+rng()*2.82,x=Math.sin(a),z=Math.cos(a)*.69;
  p.tri([1.62*x,0,1.62*z],[x*r,.09+rng()**2*2.46,z*r],[x*2+.53,0,z*2+.69],i%2?color:0x80cfeb);
 }
 for(let j=0;j<6;j++)p.band(0,.31,0,5.2,.22,color,6,j*tau/6,j*tau/6+.9,false);
}
function gate(g,red){
 // Inner edge begins at local coordinate 9.5. Two halves scale outward from
 // the opening to meet the buoys as the lock moves from side to side.
 g.box(.5,1.41,0,1,3.15,1.87,0x1b263f);
 g.box(.5,3.04,0,1,.38,2.02,red?0xadff39:honey,0);
 for(let i=0;i<8;i++){
  const x=.121*i+.013;
  g.quad([x,.17,.95],[x+.056,.17,.95],[x+.117,2.78,.95],[x+.062,2.78,.95],red?orange:0xffb633);
 }
 g.box(.02,2.28,0,.043,4.73,2.31,0xfe3d37,0);
 for(let i=0;i<3;i++)g.box(.019,i*1.43+1.04,0,.049,.43,2.47,0xf8ffff,0);
 g.cyl(.021,4.6,0,.025,1.09,orange,5,.027,0);
}
function decor(g,c,env){
 const rng=rand(1826+c.seed);
 for(let s=96,i=0;s<c.length+250;s+=227,i++){
  const side=(i%2===0?-1:1)*(c.mirror?-1:1);
  const x=side*(margin(c,s,side)+76);
  g.set(c.at(s,x));
  const height=63+rng()*87;
  for(let j=0;j<5;j++){
   const h=height*(.52+.72*rng());
   const d=(j-2)*14;
   g.box(d,h*.5,0,11,h,14,0x291934);
   g.box(d,h-.2,0,11.3,1.16,14.38,0xd62327,0);
   g.box(d+4.28,h*.72,7.15,.59,h*.56,.14,0xf65126,0);
   for(let p=0;p<11;p++){
    g.box(d-1,h*.58+h*p*.032,7.1,6.53,.44,.17,p%4?0xf45622:0xffd99a,0);
   }
  }
  if(i%3===0){
   const p=new Pen(),h=34;
   p.band(0,0,0,h,1.4,0xff9422,72);
   p.band(0,0,-.2,h+4,.34,0xfffa92,72);
   for(let k=0;k<8;k++)p.band(0,0,.12,h+2,1.2,0xff3a1b,7,k*tau/8,k*tau/8+.35);
   const pos=c.at(s,side*26,58);
   env.motion(p,s,pos,null,(o,t,d)=>{o.rotation.z=t*.42;o.position.y=pos.y+Math.sin(t+s)*3});
   const orb=new Pen(),vs=[[0,22,0],[0,-22,0]];
   for(let k=0;k<7;k++){
    const ang=i=>[Math.cos(i*tau/7)*16,0,Math.sin(i*tau/7)*16],a=ang(k),b=ang(k+1);
    orb.tri(vs[0],a,b,k%2?0x201535:0x332933);
    orb.tri(vs[1],a,b,k%2?0x280e21:0x100a19);
    orb.rod(a,b,.63,0xff500d,4,.61,0);
    orb.rod(a,vs[0],.18,0xff2e10,4,.24,0);
   }
   env.motion(orb,s,pos,null,(o,t,d)=>{o.rotation.y=t*.58;o.position.y=pos.y+Math.sin(t+s)*3});
  }
 }
}
const asGeo=draw=>{const p=new Pen();draw(p);return p.build()};
function shellMat(color){
 return new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(color)}},depthWrite:false,transparent:true,side:T.FrontSide,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 vN;varying vec3 vDir;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vDir=normalize(-p.xyz);
    gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform vec3 tint;varying vec3 vN;varying vec3 vDir;
   void main(){
    float f=pow(1.-max(0.,dot(normalize(vN),normalize(vDir))),2.18);
    float gleam=pow(max(0.,dot(normalize(vN),normalize(vec3(-.4,.81,.4)))),32.);
    gl_FragColor=vec4(tint*vec3(1.3)+gleam+f*.47,.052+f*.87+gleam);
   }`
 });
}
export class Encounters {
 constructor(env,sim){
  const {scene,material}=env,c=sim.course,red=sim.red;
  this.sim=sim;this.crates=[];this.dangers=[];this.balls=[];
  this.extras=[];this.pop=[];
  const cases=[boxPart(red,false),boxPart(red,true)];
  for(const row of sim.supplies)for(const obj of row.items){
   const cargo=cases[obj.rare?1:0].clone();
   put(cargo,c.at(row.s,obj.x,obj.y));scene.add(cargo);
   this.crates.push({row,obj,cargo});
  }
  const shark=asGeo(p=>sharkShape(p,red)),tail=asGeo(p=>tailShape(p,red)),spray=asGeo(p=>spritz(p)),vortex=spiral(red),lock=asGeo(p=>gate(p,red));
  for(const o of sim.threats){
   const piece=new T.Group();
   scene.add(piece);
   const model={piece,o};
   if(o.type==='shark'){
    model.core=mesh(shark,material,piece);
    model.tail=mesh(tail,material,model.core);model.tail.position.x=-4.65;
    model.wake=mesh(spray,material,piece);
   }else if(o.type==='vortex'){
    model.core=mesh(vortex,material,piece);
   }else{
    model.gates=[mesh(lock,material,piece),mesh(lock,material,piece)];
   }
   this.dangers.push(model);
  }
  if(red){
   const pen=new Pen();decor(pen,c,env);mesh(pen.build(),material,scene);
  }
  const globe=new T.SphereGeometry(1,24,15);
  const mat=shellMat(0x60ffde),pink=shellMat(0xff9bf8);
  this.shieldMat=mat;
  const field=asGeo(p=>{
   p.band(0,.18,0,5.42,.116,0x7affff,48,0,tau,false);
   for(let j=0;j<6;j++)p.band(0,.23,0,4.15,.21,0xffe765,6,j*tau/6,j*tau/6+.62,false);
  });
  const wave=asGeo(p=>{
   for(let k=0;k<3;k++){
    p.band(0,.37+k*.23,0,1+.14*k,.021,0xfdf7d5,48,0,tau,false);
    p.band(0,.4+k*.32,0,.964+.14*k,.051,red?0xffbe23:0x23faff,48,0,tau,false);
   }
  });
  for(const r of sim.racers){
   const globeFx=mesh(globe,mat,scene),magnet=mesh(field,material,scene),pulse=mesh(wave,material,scene);
   const shot=mesh(globe,pink,scene);this.balls.push(shot);
   this.extras.push({r,globeFx,magnet,pulse});
  }
 }
 update(view,t,back=false){
  const sim=this.sim,c=sim.course;
  for(const {row,obj,cargo} of this.crates){
   const d=row.s-view.s;
   cargo.visible=d>(back?-196:-2)&&d<243&&!view.supply[row.i];
   if(!cargo.visible)continue;
   const phase=t*1.93+row.phase+obj.x*.07;
   cargo.rotation.y=-c.heading(row.s)+Math.sin(phase)*.73;
   cargo.rotation.x=.15+.15*Math.cos(phase);
   cargo.rotation.z=.11*Math.sin(phase+.8);
   cargo.position.y=obj.y+.33*Math.cos(phase+.3);
  }
  for(const m of this.dangers){
   const {piece,o}=m,d=o.s-view.s;
   piece.visible=d>(back?-249:-21)&&d<321;
   if(!piece.visible)continue;
   const p=danger(o,Math.max(0,sim.t));
   put(piece,c.at(o.s,p.x));
   if(o.type==='shark'){
    m.core.position.y=p.y;
    m.core.rotation.set(0,p.angle<0?Math.PI:0,p.pitch,'YXZ');
    m.tail.rotation.y=Math.sin(t*11.4)*.59;
    m.wake.scale.setScalar(.81+p.y*.104);
    m.wake.rotation.y=t*1.9;
   }else if(o.type==='vortex'){
    m.core.rotation.y=p.angle;m.core.scale.setScalar(p.r/10);
   }else{
    const w=c.edge(o.s)-.45;
    for(let j=0;j<2;j++){
     const side=j?1:-1;
     m.gates[j].position.x=side*(p.r+2.28);
     m.gates[j].scale.x=side*(w-p.r-2.28-p.x*side);
    }
   }
  }
  for(const {r,globeFx,magnet,pulse} of this.extras){
   const near=Math.abs(r.s-view.s)<183;
   globeFx.visible=near&&(r.shield>0||r.bubble>0);
   if(globeFx.visible){
    put(globeFx,c.at(r.s,r.x,r.y+.91));
    globeFx.material=r.bubble>0?this.balls[0].material:this.shieldMat;
    globeFx.scale.set(4.56,3.04+.164*Math.sin(t*6),4.67);
   }
   magnet.visible=near&&r.tractor>0;
   if(magnet.visible){put(magnet,c.at(r.s,r.x,r.y+.69));magnet.rotation.y=t*3.46}
   pulse.visible=near&&r.pulse>0;
   if(pulse.visible){
    put(pulse,c.at(r.s,r.x));const size=1+(1-r.pulse)*50;
    pulse.scale.set(size,1,size);
   }
  }
  this.balls.forEach((ball,i)=>{
   const e=sim.balls[i];ball.visible=!!e;
   if(!e)return;
   const q=sim.racers[e.to],a=clamp((sim.t-e.start)/e.life);
   put(ball,c.at(lerp(e.s,q.s,a),lerp(e.x,q.x,a),lerp(e.y,q.y+1.09,a)+Math.sin(Math.PI*a)*6.21));
   ball.scale.setScalar(1.17+.81*a);
  });
 }
}

export {decor};
