import {Pen,mesh,canvasTex,label,put,blend,tint} from './mesh.mjs';
import {margin} from './routes.mjs';
import {clamp,smooth,rand,tau} from './courses.mjs';
const jet=0x2fffe8,lime=0xb5ff39,white=0xffffef,ink=0x053950;
function forkPoint(c,f,s,t,y){const p=c.at(s,f.side*(f.lane(s).tip+t),y);return [p.x,p.y,p.z]}
function sideStrip(c,f,g,s,t,col,off=0,h=1.36){
 const a=forkPoint(c,f,s,off,h),b=forkPoint(c,f,t,off,h);
 g.quad(a,b,forkPoint(c,f,t,off,-.48),forkPoint(c,f,s,off,-.48),col);
}
export function makeForks(env){
 const c=env.course,deep=[0x19575c,0x642843,0x0d528f,0x202572][c.id],red=c.red,accent=red?0xe3ff38:lime;
 const tint1=[0x158059,0x984131,0x58dfff,0x4435ac][c.id];
 for(const f of c.forks){
  const g=new Pen(),rnd=rand(f.a),q=f.side;
  const n=Math.ceil((f.b-f.a)/4);
  const edge=(s,k)=>forkPoint(c,f,s,k*f.lane(s).divider,.86);
  const peak=(s,k)=>{
   const h=1.4+Math.sin(Math.PI*clamp((s-f.a)/(f.b-f.a)))*(f.id===1?7:3.53);
   return forkPoint(c,f,s,k*.83,h);
  };
  for(let i=0;i<n;i++){
   const s=f.a+i/n*(f.b-f.a),t=f.a+(i+1)/n*(f.b-f.a);
   for(const k of [-1,1]){
    const a=edge(s,k),b=edge(t,k),m=peak(s,k),p=peak(t,k);
    const col=tint(tint1,.67+rnd()*.44);
    g.quad(a,b,p,m,col);
    g.quad(a,b,[b[0],-.46,b[2]],[a[0],-.46,a[2]],i%3?ink:accent);
    g.rod(a,b,.173,i%4?jet:white,4,.17,0);
   }
   g.quad(peak(s,1),peak(t,1),peak(t,-1),peak(s,-1),deep);
   if(i%6===2&&i<n-4){
    const a=peak(s,0);g.cyl(...a,.174,2.7,ink,5);
    g.cyl(a[0],a[1]+2.6,a[2],.59,.68,accent,6,.54,0);
   }
  }
  for(const s of [f.a,f.b]){
   const pt=forkPoint(c,f,s,0,0);
   g.cyl(...pt,2.39,2.08,ink,9,2.27);
   g.cyl(pt[0],2.08,pt[2],2.29,1.22,accent,9,1,0);
  }
  const beam=(s,middle)=>{
   const l=f.lane(s),d=l.alt;
   const frame=c.at(s,d);
   const w=(l.outer-l.tip-l.divider)/2-.39;
   g.set(frame);
   const h=middle?23.85:24.31;
   for(const dir of [-1,1]){
    g.box(dir*w,3.6,0,1.08,8.2,1.37,ink);
    g.box(dir*w,3.6,.72,.48,6.82,.071,accent,0);
    g.rod([dir*w,7.22,0],[dir*(w-1.7),h,0],.83,ink,6,.85,1,true);
    g.rod([dir*w,7.22,.73],[dir*(w-1.7),h,.73],.277,accent,4,.27,0,true);
    g.box(dir*w,.7,0,1.78,2.1,2.26,accent,0);
    for(let k=0;k<3;k++){
     const x=dir*(w-2.65),y=1.94+k*1.68;
     g.quad([x+dir*.78,y+.21,0],[x-dir*1.24,y+1.24,0],[x-dir*.13,y+.17,0],[x+dir*.78,y-.54,0],accent);
    }
   }
   g.box(0,h,0,2*w-1.4,1.3,1.37,ink);
   g.box(0,h-.59,0,2*w-1.34,.23,1.47,accent,0);
   if(!middle){
    g.box(0,h+.77,0,2*w-2.04,2.99,1.39,accent,0);
    g.box(0,h-1.02,0,2*w-2.01,.4,1.4,ink);
   }
   g.set();
  };
  beam(f.a,false);
  if(f.id===1||red){
   for(let s=f.a+29;s<f.b-13;s+=25)beam(s,true);
  }else{
   for(let s=f.a+43;s<f.b-15;s+=55){
    const l=f.lane(s);
    g.set(c.at(s,l.alt,3.72));
    for(let i=0;i<7;i++)g.band(0,0,0,6.68,.32,i%2?white:accent,6,-1.77+i*.51,-1.36+i*.51);
    g.set();
   }
  }
  beam(f.b-6,true);
  for(let s=f.a-69;s<f.b-26;s+=14){
   const m=clamp((s-f.a+104)/98);
   const x=f.lane(s).alt*m;
   const pt=(off,z,h)=>{const v=c.at(s+z,x+off,h);return [v.x,h,v.z]};
   for(const dir of [-1,1]){
    g.quad(pt(0,-.94,.32),pt(dir*2.85,-3.13,.32),pt(dir*2.85,-1.42,.32),pt(0,1.14,.32),accent);
   }
  }
  const meshFork=mesh(g.build(),env.material,env.scene);
  env.static.push({o:meshFork,s:f.mid,wide:true});
  const front=f.lane(f.a);
  const tex=canvasTex(768,174,(ctx,w,h)=>{
   ctx.fillStyle='#08354c';
   ctx.font='900 101px Sail, sans-serif';ctx.textAlign='center';
   ctx.fillText(f.name,w*.51,123);
   ctx.font='900 123px Race, sans-serif';
   ctx.fillText('»',67,123);ctx.fillText('«',708,123);
  });
  const m=label(tex,13.3,2.83);
  env.scene.add(m);put(m,c.at(f.a-.82,front.alt,25.15));env.static.push({o:m,s:f.a});
 }
}
