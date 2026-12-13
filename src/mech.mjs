// The skimmer unfolds into a winged offshore race exosuit. Local joints share
// the hull's colors and receive a short, reversible transform animation.
import * as T from 'three';
import {Pen,mesh,tint,add,vec} from './mesh.mjs';
import {paint,lightTexture} from './boat.mjs';
import {fleet,clamp,smooth,tau} from './courses.mjs';
const steel=0x243755,ink=0x10172b,alloy=0xc0d7dc;
const sides=[-1,1];
function shell(g,y0,y1,low,high,c,side=0){
 const row=(y,[x,w,d,z=0])=>{
  const pos=[[.58,1],[1,.61],[1,-.61],[.53,-1],[-.53,-1],[-1,-.61],[-1,.61],[-.58,1]];
  return pos.map(([u,v])=>[x+u*w,y+u*side,z+v*d]);
 };
 const a=row(y0,low),b=row(y1,high);
 g.poly(a,steel);g.poly(b,tint(c,1.074));
 for(let j=0;j<a.length;j++){
  const n=(j+1)%a.length;
  g.quad(a[j],b[j],b[n],a[n],tint(c,j===1||j===5?.74:j===7?.97:1));
 }
}
function turbine(p,x,y,z,w,acc,light){
 const part=(h,r,a,k,color)=>p.rod([x,y,z+w*h],[x,y,z+w*(h+a)],w*r,color,12,k*w,1,true);
 part(0,1,.41,1,acc);part(.418,.96,.43,.84,ink);part(.86,.81,.136,.83,alloy);
 part(1,.74,.11,.69,ink);
 p.mode=3;part(1.12,.61,.11,.58,light);part(1.231,.33,.061,.32,0xf6ffff);p.mode=0;
}
function foil(p,s,body,hue,lume){
 const at=(x,y,z)=>[x*s,y,z];
 const a=at(.24,.23,0),b=at(2.92,1.3,.5),c=at(1.69,-.1,.48),
   d=at(.23,-.6,.2),e=at(.63,.29,.34);
 p.quad(a,b,c,d,body);p.tri(a,e,d,hue);p.tri(e,b,c,body);p.tri(e,d,c,tint(body,.67));
 p.tri(at(.54,-.38,.38),at(2.55,1.06,.65),at(1.51,-.31,.6),hue);
 p.rod(a,b,.13,steel,5,.045);p.mode=3;p.rod(at(1.77,.29,.62),b,.06,lume,5,.025,0);p.mode=0;
 p.tri(at(.12,-.31,.51),at(2.14,-.17,.73),at(1.21,-.58,.68),steel);
 p.tri(at(.18,-.37,.54),at(1.87,-.21,.76),at(1.29,-.41,.75),body);
}
function part(parent,m,draw,x=0,y=0,z=0){
 const p=new Pen(true);draw(p);
 const o=mesh(p.build(),m,parent);o.position.set(x,y,z);return o;
}
export function exosuit(u,index){
 const f=fleet[index],b=f.base,h=f.paint,l=f.trim;
 const mat=paint(u,false);
 const group=new T.Group();
 const root=part(group,mat,p=>{
  shell(p,0,.86,[0,.66,.4],[0,.88,.58],steel);
  shell(p,.58,1.63,[0,.67,.48],[0,1.29,.77],b);
  shell(p,1.64,1.97,[0,1.29,.77],[0,.91,.42],h);
  p.box(0,.18,0,1.52,.39,1.02,h);
  p.box(0,.94,.68,1.41,1.25,.64,ink);
  p.box(0,1.16,.93,.62,1.11,.32,b);
  p.mode=3;p.box(0,1.11,1.11,.19,.67,.057,l,0);p.mode=0;
  p.mode=2;
  shell(p,.89,1.61,[0,.176,.21,-.56],[0,.62,.299,-.59],0x17375c);
  p.mode=0;
  for(const s of sides){
   p.box(.83*s,1.26,.91,.84,1.71,.81,b);
   p.box(s*.83,1.38,1.331,.584,.8,.08,ink);
   for(let j=0;j<4;j++)p.box(.83*s,1.13+.18*j,1.39,.49,.064,.061,j===2?l:alloy);
   turbine(p,.83*s,.606,1.12,.42,h,l);
   p.rod([s*.67,1.91,.98],[s*1.32,3.06,1.33],.18,h,4,.06,1,true);
  }
 },0,2.45,.27);
 const head=part(root,mat,p=>{
  p.cyl(0,0,0,.317,.42,ink,7);
  shell(p,.224,.75,[0,.409,.37,-.06],[0,.579,.46,0],b);
  shell(p,.75,1.02,[0,.566,.46],[0,.356,.349,.072],b);
  p.box(0,.51,.39,.64,.31,.217,ink);
  p.mode=3;p.box(0,.545,.504,.47,.086,.033,l,0);p.mode=0;
  p.mode=2;p.box(0,.646,-.431,.81,.288,.155,0x0b4762);p.mode=0;
  p.mode=3;p.box(0,.659,-.519,.701,.077,.093,l,0);p.mode=0;
  p.rod([-.64,.543,0],[.64,.543,0],.233,h,7,.233,1,true);
  p.box(0,1.039,.07,.176,.056,.4,h);
 },0,1.81,-.14);
 const joints=[];
 const halo=new T.SpriteMaterial({map:lightTexture(),blending:T.AdditiveBlending,transparent:true,color:l,depthWrite:false});
 for(const s of sides){
  const arm=part(root,mat,p=>{
   p.rod([0,.12,0],[s*.33,-.89,.41],.253,steel,6,.25);
   shell(p,-.54,.44,[.05*s,.43,.413],[s*.29,.71,.642],b,s*.181);
   shell(p,.326,.52,[.21*s,.73,.67],[.23*s,.61,.521],h,s*.18);
   p.rod([0,.11,.49],[s*.411,-.29,.51],.135,l,5,.101);
   p.rod([.15*s,-.82,.41],[.53*s,-.84,.41],.289,ink,7,.279,1,true);
  },s*1.39,1.57,0);
  const fist=part(arm,mat,p=>{
   shell(p,-1.09,-.14,[.15*s,.341,.31],[0,.43,.41],b,.105*s);
   p.box(s*.139,-.846,.33,.772,.156,.14,h);
   p.box(s*.156,-1.14,-.16,.478,.332,.581,ink);
   for(let j=0;j<3;j++)p.box(s*.15,-1.16,-.38-j*.143,.52,.294,.107,steel);
  },.33*s,-.82,.392);
  const leg=part(root,mat,p=>{
   p.rod([0,0,0],[s*.226,-1.23,.22],.363,alloy,7,.265);
   shell(p,-.971,-.249,[s*.21,.37,.343,.22],[0,.532,.472,0],b,s*.13);
   p.rod([s*.478,-1.09,.207],[-s*.132,-1.09,.207],.326,steel,8,.314,1,true);
  },s*.492,.04,0);
  const foot=part(leg,mat,p=>{
   shell(p,-1.343,-.08,[s*.109,.309,.311,.12],[0,.469,.523],b,.09*s);
   shell(p,-1.169,-.76,[s*.139,.431,.39,.11],[s*.128,.488,.45,.08],h);
   turbine(p,.095*s,-.641,.342,.329,steel,l);
   p.rod([.117*s,-1.24,.364],[.119*s,-1.36,-.81],.36,ink,6,.16,1,true);
   p.box(.09*s,-1.26,-.186,.59,.141,.74,h);
  },s*.215,-1.09,.24);
  const wing=part(root,mat,p=>foil(p,s,b,h,l),s*.85,1.69,1.04);
  const glow=new T.Sprite(halo);glow.position.set(.83*s,.606,1.68);root.add(glow);
  joints.push({s,leg,foot,fist,arm,wing,glow});
 }
 group.userData.pose=(f,t,bank=0)=>{
  const a=smooth(f);
  root.position.y=1.13+a*1.59+Math.sin(t*5)*.105;
  root.rotation.x=-.22*a;root.rotation.z=bank*.18;
  head.rotation.y=-bank*.8;
  for(const {s,leg,foot,fist,arm,wing,glow} of joints){
   const cycle=Math.sin(t*4.45)*s;
   wing.rotation.z=s*(-1.13+1.14*a+.103*cycle);
   wing.rotation.y=-s*(1.24-1.01*a+bank*s*.36);
   arm.rotation.z=s*(.22+.29*a+.06*cycle);
   arm.rotation.x=-.7-.28*a+cycle*.127;
   fist.rotation.x=1.07+.47*a-.16*cycle;
   leg.rotation.x=-.99-.07*cycle+.93*a;
   leg.rotation.z=s*(.062+.18*a);
   foot.rotation.x=-.45-.04*cycle+.11*s;
   glow.scale.setScalar((1.39+.19*Math.sin(27*t))*a);
  }
 };
 return group;
}
