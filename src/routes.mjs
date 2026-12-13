// A fork clips into the inside of a long bend. Coordinates are metres in
// the same Frenet frame as the main route, so a shortcut stays continuous
// across both merges. The solid divider is the visible island between them.
import {clamp,lerp,smooth} from './courses.mjs';
const routePlan=[
 [[975,1179,-1,'潮音礁'],[1630,1834,1,'白帆水道'],[2036,2248,-1,'燕尾洞']],
 [[520,786,1,'红石缺口'],[1430,1671,-1,'日落矿井'],[2483,2730,1,'峡谷飞桥']],
 [[512,724,-1,'蓝冰裂隙'],[1854,2038,-1,'鲸落冰洞'],[2848,3039,1,'极光眼']],
 [[465,692,1,'夜航支线'],[1317,1510,-1,'流星高架'],[3130,3312,-1,'星环隧道']]
];
export function forksFor(c){
 const dir=c.mirror?-1:1;
 return routePlan[c.id].map(([a,b,sg,name],id)=>{
  const side=dir*sg;
  const fork={a,b,side,name,id,entry:a-103,exit:b+83,mid:(a+b)*.5};
  const lane=s=>{
   const u=clamp((s-a)/(b-a));
   const curve=clamp((s-fork.entry)/(a-fork.entry))*clamp((fork.exit-s)/(fork.exit-b));
   const hump=Math.sin(u*Math.PI);
   const w=c.edge(s);
   const sep=2.37+1.32*hump;
   const e=w-3.75+4.66*hump;
   const outer=w+(13.8+5.68*hump)*smooth(curve);
   return {u,side,enter:s>=a&&s<b,inlet:curve,tip:e,outer,
     center:(outer+e+sep)*.5,divider:sep,alt:side*Math.min(outer-4.15,(outer+e+sep)*.5)};
  };
  fork.lane=lane;
  let actual=0,last;
  for(let n=0;n<=100;n++){
   const s=lerp(a,b,n/100),p=c.at(s,lane(s).alt);
   if(last)actual+=Math.hypot(last.x-p.x,last.z-p.z);
   last=p;
  }
  fork.delta=Math.round(b-a-actual);
  return fork;
 });
}
export function forkAt(c,s){
 for(let i=0;i<c.forks.length;i++){
  const f=c.forks[i];
  if(s>=f.entry&&s<=f.exit)return f;
 }
 return null;
}
export function margin(c,s,d=0){
 const f=forkAt(c,s);
 return (f&&(!d||d===f.side))?f.lane(s).outer:c.edge(s);
}
export function limits(c,r,penalize,sim){
 const radius=r.model===1?3.89:r.model===0?3.49:3.34;
 const width=c.edge(r.s)-radius,f=forkAt(c,r.s);
 if(!f){
  r.branch=-1;r.funnel=-1;
  return [-width,width];
 }
 const b=f.lane(r.s),side=f.side;
 let min=-width,max=b.outer-radius;
 // Begin parting the water before the solid tip. Hold the selected stream,
 // then ease both hulls apart so entering a fork never snaps the camera.
 if(r.s>f.a-34&&r.s<f.a){
  const clear=smooth(clamp((r.s-f.a+34)/34))*(b.divider+radius);
  if(r.funnel!==f.id&&r.funnel!==10+f.id){
   // Reserve a little steering lead for a craft already heading into a lane.
   // Slide the start of the funnel to the current contact point, then taper.
   r.funnel=f.id+((r.x+clamp(r.dx*.182,-4.6,4.6))*side>b.tip?0:10);
   r.funnelBias=clamp(r.x*side-b.tip,-4.65,4.65);
  }
  const guide=b.tip+r.funnelBias*(1-clear/(b.divider+radius));
  if(r.funnel===f.id)min=guide+clear;else max=guide-clear;
  r.branch=-1;
  return side===1?[min,max]:[-max,-min];
 }
 if(b.enter){
  let branch=r.branch;
  if(branch!==f.id&&branch!==f.id+10){
   const alt=r.x*side>=b.tip;
   branch=r.branch=f.id+(alt?0:10);
   if(alt){
    r.stats.shortcuts++;r.lines|=1<<f.id;
    sim.announce(r,'近路 · '+f.name,'内道缩短 '+f.delta+' m','#93ff66',4,1.37);
    sim.emit(r,'shortcut');r.turbine=Math.max(r.turbine,.78);
   }
  }
  if(branch===f.id){
   min=b.tip+b.divider+radius;
   if(penalize){
    r.charge=Math.min(100,r.charge+19/120);
    // A gentle downstream current bends towards the far mouth.
    const bank=clamp((b.center-r.x*side)*.0046,-.05,.05);
    r.dx+=side*bank;
   }
  }else max=b.tip-b.divider-radius;
 }else{
  if(r.branch===f.id){
   sim.emit(r,'pass',2);r.turbine=Math.max(1.03,r.turbine);
   r.charge=Math.min(100,r.charge+12);
  }
  r.branch=-1;r.funnel=-1;
 }
 return side===1?[min,max]:[-max,-min];
}
export function onInside(r){return r.branch>=0&&r.branch<10}
export function aiFork(c,r,goal){
 const f=forkAt(c,r.s);
 if(!f)return goal;
 const side=f.side;
 if(r.branch===f.id)return f.lane(r.s+18).alt;
 if(r.branch===f.id+10)return side*Math.min(side*goal,f.lane(r.s+18).tip-6.55);
 if(r.s>=f.b)return goal;
 const pursuit=(f.id+r.id+c.id*2)%5;
 if(pursuit===0||pursuit===3&&r.ai.level===2)return f.lane(f.a).alt;
 return goal;
}
