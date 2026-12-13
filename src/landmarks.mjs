import {Pen,put,tint,add,blend} from './mesh.mjs';
import {margin} from './routes.mjs';
import {rand,range,clamp,tau,rad,lerp} from './courses.mjs';
const navy=0x132b50,white=0xffffff,cherry=0xf83730;
function arch(g,rnd,ice){
 const n=18;
 for(const sign of [-1,1]){
  let prev;
  for(let i=0;i<=n;i++){
   const a=i*Math.PI/n;
   const w=range(rnd,10,17),inR=41+range(rnd,-2,2),outR=52+range(rnd,-.9,4);
   const pt=(r,z)=>[Math.cos(a)*r,Math.sin(a)*r*.86-1.3,sign*z];
   const row=[pt(inR,0),pt(inR,w*.68),pt(inR+4,w*.94),pt(outR,w),pt(outR+4,0)];
   if(prev)for(let j=0;j<4;j++){
    const c=(ice?[0x1d71b6,0x32cef6,0x9eebff,0xdeffff]:[0x6b2b49,0xac3634,0xe4582c,0xffaa47])[j];
    const k=range(rnd,.79,1.15);
    g.tri(prev[j],prev[j+1],row[j+1],tint(c,k));g.tri(prev[j],row[j],row[j+1],tint(c,k*.93));
   }
   prev=row;
   if(ice&&i>4&&i<14&&sign>0){
    const j=row[1];g.rod(j,add(j,[0,-range(rnd,3,9),0]),range(rnd,.54,1.43),0x83c3ff,5,0);
   }
  }
 }
}
function train(env,s,frame,height,night){
 const p=new Pen(),l=16;
 for(let j=0;j<6;j++){
  const x=(j-2.5)*(l+.49);
  p.box(x,0,0,l,3.51,3.91,night?0xb5caff:0xfff9de);
  p.box(x,-1.83,0,l*.91,.59,3.64,navy);
  p.box(x,-.98,0,l,.4,4,night?0xec1b64:0xff4721);
  for(let k=-3;k<=3;k++)p.box(x+k*2.16,.39,0,1.86,1.48,3.995,night?0xffe289:0x213456,0);
 }
 for(const side of [-1,1]){
  const x=49.1*side;
  p.rod([x,0,0],[x+side*6,-.91,0],2.21,0xe0ebfb,8,.96,1,true);
  p.rod([x,.34,0],[x+side*3,-.01,0],2,navy,6,.97,0,true);
 }
 env.motion(p,s,frame,null,(o,t,dist)=>{
  const dx=((t*34+s*.77)%454)-227;
  o.position.set(frame.x+dx*frame.co,height+2.93,frame.z+dx*frame.si);
 });
}
function bridge(env,s,g,num){
 const c=env.course,id=c.id,f=c.at(s);
 g.set(f);
 if((id===1&&num%2===0)||id===2&&(num===0||num===2||num===3)){
  g.set(f,0,Math.max(1,(margin(c,s)+7)/40));arch(g,rand(s),id===2);return;
 }
 const h=id===0?27:id===1?32:id===2?27:26,a=id===3?0x554693:0xeb3929,b=id===3?0xff46ac:0xff733c;
 const dark=id===3?0x1d225c:0x543254;
 const pylons=id===0||id===3&&(num===0||num===4||num===7||num===11);
 const span=pylons?168:148;
 g.box(0,h,0,span*2,1.85,9.6,dark);
 if(pylons){
  for(const side of [-1,1]){
   g.box(side*54,1.48,0,15,5.8,18,id===0?0xcec9bd:0x363858);
   for(const z of [-5.55,5.55]){
    g.box(side*54,h+13,z,4.01,2*h+26,3.73,a);
    g.box(side*54-1.48,h+13,z+1.87,.51,2*h+26,.43,b,0);
    if(id===3)g.box(side*54,h+13,z+1.862,.71,2*h+25,.53,0x59f5ff,0);
    g.cyl(side*54,h*2+26,z,.74,1.42,0xffff99,6);
   }
   for(let j=0;j<4;j++)g.box(side*54,j*17+11,0,3.45,2.51,11,a);
  }
  for(const z of [-5.43,5.43]){
   let prev;
   for(let k=-24;k<=24;k++){
    const x=k*6,y=x<-54||x>54?h+.8+(h+26)*((144-Math.abs(x))/90)**1.68:h+6+(h+20)*(x/54)**2;
    const pt=[x,y,z];
    if(prev)g.rod(prev,pt,.55,b,5);
    g.rod([x,h,z],pt,.164,id===0?cherry:0xff91ed,4);
    prev=pt;
   }
  }
 }else{
  for(const side of [-1,1])for(let k=0;k<4;k++){
   const x=side*(Math.max(41,margin(c,s,side)+10)+27*k);
   g.box(x,h*.5-1,0,4.3,h+1,6,id===2?0x6b85a2:dark);
   g.box(x,1,0,7,4,8,id===2?0xb5f4ff:0x56405b);
   for(const d of [-1,1])g.rod([x,h-11,0],[x+d*8,h-1,0],1.97,dark,5);
  }
 }
 for(const z of [-4.65,4.65]){
  g.box(0,h,z,span*2,1.74,.48,id===2?0x89d1fa:a);
  g.box(0,h+.97,z,span*2,.22,.48,id===3?0xff56e4:0xffc090,0);
  g.box(0,h+1.91,z,span*2,.17,.18,id===3?0x4fffff:0xf9e0cb,0);
  for(let i=-15;i<=15;i++)g.box(7*i,h+1.31,z,.17,1.32,.16,white);
 }
 for(const sign of [-1,1]){
  const x=sign*(span+71);
  // Tunnel portals mask both ends of the viaduct and the train's return loop.
  const c=[0x238067,0xad423c,0x56a4d0,0x39357e][id];
  if(id===3)g.box(x,h*.5+4,0,160,h+13,14.8,c);
  else{
   const top=[0x58bc46,0xfca353,0xb1f6ff,0xb942cd][id];
   const base=[0x5f807c,0x81314c,0x22759e,0x381766][id];
   g.box(x-sign*71,h*.5-.1,0,18,h+15,15.61,c);
   g.cyl(x-sign*26,-2,0,63,h+15,base,9,47);
   g.cyl(x-sign*26,h+13,0,47,7,c,9,31);
   g.cyl(x-sign*26,h+20,0,31,3,top,9,27);
   g.cyl(x+sign*55,-2,0,63,h+9,base,9,41);
   g.cyl(x+sign*55,h+7,0,41,13,c,9,29);
   g.cyl(x+sign*55,h+20,0,29,2,top,9,22);
  }
  g.box(x-sign*80.1,h+3,0,.42,6.8,7.65,0x182238);
  g.box(x-sign*80.2,h+6.78,0,.7,.87,9.54,white);
  for(let k of [-1,1])g.box(x-sign*80.2,h+2.75,4.34*k,.7,7.3,.85,white);
 }
 if(!pylons||id===3)train(env,s,f,h,id>1);
}
function wheel(env,g,s,side,size){
 const frame=env.course.at(s,side*(size+42),size+4.75);
 g.set(frame,side*.4);
 for(const z of [-6.3,6.3])for(const d of [-1,1]){
  g.rod([d*size*.51,-size-6,z],[0,0,z],1.58,0x47468a,7,.97);
  g.rod([d*size*.51,-size-6,z+1.38],[0,0,z+1],.29,0x54e7ff,5);
 }
 g.rod([0,0,-7],[0,0,7],size*.118,0x6d45bc,16,size*.118,1,true);
 g.band(0,0,7.2,.119*size,.021*size,0xff77c6);
 const p=new Pen(),n=36;
 for(let i=0;i<n;i++){
  const a=i*tau/n,k=i%3===0?0xffdc6b:i%3===1?0xff41d6:0x35edff;
  const v=(q,w,b)=>[Math.sin(q)*w,Math.cos(q)*w,b];
  const tip=v(a,size,0),next=v(a+tau/n,size,0);
  for(const z of [-3,3]){
   p.rod([0,0,z],v(a,size,z),.14,0xb58cfc,3,.19,0);
   p.rod(v(a,size,z),v(a+tau/n,size,z),.54,k,4,.54,0);
   p.rod(v(a,size,z),v(a+Math.PI/n,size*.876,z),.27,0xec39c2,3,.29,0);
   p.rod(v(a+Math.PI/n,size*.876,z),v(a+tau/n,size,z),.31,0x85ffee,3,.32,0);
  }
  const [x,y]=v(a,size+1.6,0);
  p.box(x,y,0,2.97,3.15,5.45,k,0);p.box(x,y,2.76,2.14,2.1,.16,0xfffed3,0);
  p.rod(v(a,size,-3),v(a,size,3),.37,k,4);
 }
 p.band(0,0,3,size*.874,.48,0xf7d1ff,72);
 env.motion(p,s,frame,o=>o.rotation.y-=side*.4,(o,t)=>{o.rotation.z=t*.062});
}
function tower(env,g,s,side){
 const f=env.course.at(s,side*117);
 g.set(f);
 for(let i=0;i<4;i++){
  const a=i*tau/4;
  g.rod([Math.cos(a)*21,0,Math.sin(a)*21],[0,117,0],3.51,0xfa48aa,6,1.1);
 }
 g.cyl(0,0,0,9,120,0x464481,11,2.61);
 for(const [r,y] of [[16,33],[13,90],[9,106]]){
  g.cyl(0,y,0,r*.91,5,0x814acf,16,r);
  g.cyl(0,y+5,0,r,1.5,0x5dfdff,16,r,0);
  g.cyl(0,y+3.1,0,r,1.33,0xffb3f9,16,r,0);
 }
 g.cyl(0,113,0,1.67,51,0xff5076,8,.25);
 for(let i=0;i<7;i++)g.cyl(0,120+i*6.35,0,1.86-i*.18,1.66,white,8);
}
function gulls(env,s,side,rnd){
 const p=new Pen();
 for(let i=0;i<8;i++){
  const x=i*1.84-6, z=Math.abs(x)*1.44,y=range(rnd,-1.5,1.9),w=range(rnd,.8,1.48);
  const color=env.course.id===0?0xfffeed:0x403570;
  for(const k of [-1,1]){
   p.tri([x,y,z-.21],[x+k*w*.63,y+.29,z],[x,y,z+.32],color);
   p.tri([x+k*w*.43,y+.24,z-.054],[x+k*w,y+.12,z+.32],[x+k*w*.57,y+.21,z+.27],0x495978);
  }
 }
 const f=env.course.at(s,side*9,14);
 env.motion(p,s,f,null,(o,t,d)=>{
  const y=Math.sin(t*1.2+s)*2;const cross=side*19*Math.sin(t*.28+s);
  o.position.set(f.x+cross*f.co,f.y+y,f.z+cross*f.si);
  o.rotation.z=Math.sin(t*.6+s)*.25;
 });
}
function whale(env,s,side){
 const p=new Pen();
 const colors=[0x18355e,0x294e77,0x3f6286,0xe0ecfa];
 let sign;
 for(sign of [-1,1]){
  const pt=(x,y,z)=>[sign*x,y,z];
  const cols=[[0,7,4,.9],[1.6,8.1,4.1,1.1],[3.45,9.58,5.21,1.7],[6.2,10.4,6.98,2.12],[9.61,10.95,8.6,2.48],[11.6,11.78,10.81,2.29],[12.41,12.17,12.03,2.16]];
  let prev;
  for(const [x,y,h,z] of cols){
   const row=[pt(x,y,z),pt(x,h+(y-h)*.9,z+.12),pt(x,h+(.3+.14*Math.sin(x))*(y-h),z+.14),pt(x,h,z-.7),pt(x,(y+h)/2,z-1.13)];
   if(prev)for(let k=0;k<5;k++){
    const m=(k+1)%5;p.quad(prev[k],row[k],row[m],prev[m],[colors[1],colors[3],colors[2],colors[0],colors[1]][k]);
   }
   prev=row;
  }
 }
 const body=[[0,-12,-5],[0,-3,-2],[0,1,-1],[0,4.7,0],[0,6.72,1]];
 for(let i=0;i<body.length-1;i++)p.rod(body[i],body[i+1],5-i,0x204470,10,4-i);
 const f=env.course.at(s,side*(margin(env.course,s,side)+22),0);
 const rng=rand(s);
 for(let i=0;i<38;i++){
  const x=range(rng,-10,10),h=Math.abs(x)*.52+3.6;
  p.rod([x,h,1.9],[x,h-range(rng,1,h),2.1],range(rng,.029,.093),0x8edbff,3,.01,0);
 }
 env.motion(p,s,f,o=>o.scale.setScalar(1.58),(o,t,dist)=>{
  const rise=clamp((293-dist)/197);
  const sink=clamp((77-dist)/88);
  o.position.y=-21*(1-rise)-sink*17+1.5*Math.sin(t*.89);
  o.rotation.x=-.18+.31*sink;o.rotation.z=side*(rise*.37-.14);
 });
}
export function landmarks(env,g,start,end,section){
 const c=env.course,id=c.id,rnd=rand(c.seed+section*41),flip=c.mirror?-1:1;
 const inside=s=>s>=start&&s<end;
 c.bridges.forEach((s,i)=>{if(inside(s))bridge(env,s,g,i)});
 if(id===3){
  for(const [s,d,r] of [[220,1,44],[1420,-1,51],[2788,1,42],[4140,-1,52]])if(inside(s))wheel(env,g,s,d*flip,r);
  for(const [s,d] of [[465,-1],[1911,1],[3350,-1],[4390,1]])if(inside(s))tower(env,g,s,d*flip);
 }
 if(id===2)for(const [s,d] of [[253,1],[848,-1],[1721,1],[2560,-1],[3460,1],[3905,-1]])if(inside(s))whale(env,s,d*flip);
 if(id<2&&section%3===1)gulls(env,start+75,section%2?1:-1,rnd);
 g.set();
}

export {bridge,wheel,arch,whale,gulls,tower as skyline};
