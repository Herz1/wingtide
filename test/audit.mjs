import {Race,STEP,readGhost,GHOST_HZ,paceDiff} from '../src/sim.mjs';
import {Course,tracks,fleet,clamp,rand} from '../src/courses.mjs';
import {onInside,margin,limits} from '../src/routes.mjs';
import {setupTide,danger,kits,climate} from '../src/tide.mjs';
import {racePilot} from './driver.mjs';
import {go} from './sim-run.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const results={timeTrials:0,finish:0,totalFrames:0,marks:[],lines:[],supply:new Array(8).fill(0),traps:0,skims:0,stamps:0,parries:0,humanTop:0,lap:[],clips:[],stats:{},gates:[],height:0,deltaX:0};
const fail=(msg,cfg)=>{throw Error(msg+' '+JSON.stringify(cfg))};
function run(conf,style='rings',delay=9){
 const sim=new Race(conf),r=sim.racers[0],o=sim.course;
 let elapsed=0,last=0,goal=100000,minY=0,maxY=0,lastX=r.x;
 for(let n=0;n<24500&&!sim.finished;n++){
  const input=sim.humans.map((x,i)=>racePilot(sim,i===1?'power':style,i,delay));
  sim.step(input);sim.events.length=0;elapsed+=STEP;
  if(sim.t>0 && r.s+1e-6<last)fail('Travel reversed',conf);
  last=r.s;
  if(!isFinite(r.x+r.y+r.s+r.v+r.charge))fail('invalid state',conf);
  if(r.x<2.947-margin(o,r.s,-1)||r.x>margin(o,r.s,1)-2.947)fail('buoy penetration '+r.s,conf);
  if(r.charge<0||r.charge>100.0000001||r.y<-.0001||r.v>98.01)fail('unbounded power '+JSON.stringify([r.charge,r.y,r.v]),conf);
  maxY=Math.max(maxY,r.y);
  const diff=Math.abs(lastX-r.x);
  results.deltaX=Math.max(results.deltaX,diff);lastX=r.x;
  if(sim.t>=0){
   for(const f of o.forks)if(r.s>f.a&&r.s<f.b){
    const a=f.lane(r.s);
    if(Math.abs(r.x*f.side-a.tip)<a.divider+2.844)fail('divider '+r.s,conf);
   }
   if(n%5===0)for(const x of sim.racers){
    if(!(x.x+x.s+x.y+x.v>=-45)||x.s>o.length+594)fail('racer invalid',conf);
   }
  }
  if(n%60===0){
   const a=sim.seaState;
   if(a.hour>24||a.hour<0||!isFinite(a.wind+a.amount+a.rain+a.fog+a.lightning+a.snow))fail('weather',conf);
  }
 }
 if(!sim.finished)fail('no finish',conf);
 results.height=Math.max(results.height,maxY);
 const t=sim.t;
 results.totalFrames+=sim.ticks;results.finish++;
 if(sim.solo){
  results.timeTrials++;
  assert.equal(sim.supplies.length,0);
  assert.equal(sim.racers.length,1);
  assert.ok(sim.record.frames.length>=r.finish*GHOST_HZ);
  const tail=readGhost(sim.record,r.finish+1);
  assert.ok(Math.abs(tail.s-r.s)<.025);
  for(let j=0;j<sim.record.frames.length-3;j+=18){
   const fr=readGhost(sim.record,j/GHOST_HZ);
   assert.ok(Math.abs(paceDiff(fr,sim.record,j/GHOST_HZ))<.01);
  }
 }
 const final=sim.classify();
 assert.ok(final.every((x,i)=>x.finish>0&&x.rank===i+1&&(i<1||x.finish>=final[i-1].finish)));
 assert.ok(final.every(x=>x.finish<160));
 const st=r.stats;
 st.uses.forEach((v,k)=>results.supply[k]+=v);
 results.traps+=st.traps;results.parries+=st.parries;results.skims+=st.skims;
 results.humanTop=Math.max(results.humanTop,st.top*3.6);
 const level=conf.difficulty;
 if(!sim.solo){
  const k=style+'/'+level;
  const a=results.stats[k]??={count:0,total:0,win:0,pos:0,tags:0};
  a.count++;a.total+=r.finish;a.win+=Number(r.rank===1);a.pos+=r.rank;a.tags+=st.tags;
 }
 return {time:r.finish,rank:r.rank,lines:r.lines,stamps:st.stamps,rec:sim.record,stats:st};
}
function auditRoutes(){
 for(const t of tracks)for(const mirrored of [false,true]){
  const c=new Course(t.id,mirrored);
  assert.equal(c.forks.length,3);
  for(const f of c.forks){
   assert.ok(f.delta>0);
   for(let s=f.a;s<=f.b;s++){
    const u=f.lane(s);assert.ok(u.outer-u.tip-u.divider>12);
    assert.ok(c.curve(s)*u.alt<.61);
   }
   results.lines.push([t.id,f.name,mirrored,f.delta]);
  }
  for(const s of c.bridges){
   const max=Math.max(margin(c,s,-1),margin(c,s,1));
   results.gates.push({id:t.id,s,max:Math.round(max)});
  }
  const base={track:t.id,mode:'solo',mirror:mirrored,weather:0,clock:1};
  const route=run(base,'routes');
  assert.equal(route.lines,7);
  const stamps=[];
  for(let i=0;i<3;i++){
   let stamped=false;
   for(const delay of [9,10,8,14,7,12,22,18]){
    const probe=run(base,'stamp'+i,delay);
    if(probe.stamps&(1<<i)){stamps.push(delay);stamped=true;break}
   }
   if(!stamped)fail('Stamp unreachable '+i,base);
  }
  results.marks.push({track:t.id,mirrored,stamps});results.stamps+=stamps.length;
  const a=run({...base,red:false,seed:3},'fast');
  const b=run({...base,red:true,seed:118},'fast');
  assert.equal(a.time,b.time);
  assert.deepEqual(a.rec.frames,b.rec.frames);
  for(let i=0;i<6;i++){
   const s=run({...base,clock:i,weather:i},'fast');
   results.lap.push([t.id,mirrored,i,Math.round(s.time*1000)]);
  }
 }
}
function items(){
 for(let i=1;i<8;i++){
  const sim=new Race({track:0,skip:true}),r=sim.humans[0];
  for(const other of sim.racers)other.v=56;
  r.item=i;sim.step([{item:true}]);
  assert.equal(r.stats.uses[i],1);
  if(i===1)assert.ok(r.nitro&&r.jumping&&r.v>70);
  if(i===2)assert.ok(r.shield>6);
  if(i===3)assert.ok(sim.balls.length===1);
  if(i===4)assert.ok(r.tractor>6);
  if(i===5)assert.ok(r.mech>5);
  if(i===6)assert.ok(r.pulse>0&&r.stats.tags>0);
  if(i===7)assert.ok(sim.racers.some(x=>x.ink>0));
 }
}
function timing(){
 for(const start of [-.33,-1.3]){
  const g=new Race({track:1});
  while(g.t<0)g.step([{gas:g.t>=start}]);
  assert.equal(g.humans[0].start,start>-.5?1:0);
 }
}
function collisions(){
 const sim=new Race({track:0,items:true,skip:true}),r=sim.humans[0];
 let block=sim.course.objs.find(o=>o.k==='block');
 r.s=block.s-8;r.index=block.index;r.x=block.x;r.v=97;
 for(let i=0;i<18;i++)sim.step([{}]);
 assert.equal(r.stats.collisions,1);assert.ok(r.v<60);assert.ok(r.jumping);
 const yes=new Race({track:0,skip:true}),s=yes.humans[0];s.s=block.s-11;s.index=block.index;s.x=block.x;s.v=85;s.shield=4;
 for(let i=0;i<18;i++)yes.step([{}]);assert.equal(s.stats.collisions,0);assert.equal(s.stats.parries,1);
}
timing();items();collisions();auditRoutes();
console.log('Reachability, replay, weather OK',results.marks,results.lines);
const total=process.argv.includes('--long')?216:60;
for(let j=0;j<total;j++){
 const test={track:j%4,seed:602+j*7,mode:j%4===Math.floor(j/4)%4?'duo':'quick',hull:j%11,second:(j+1)%3,mirror:Math.floor(j/4)%2>0,difficulty:j%3,
  weather:Math.floor(j/3)%6,clock:Math.floor(j/6)%6,red:(j%7)>=3};
 const style=['rings','fast','routes','power','idle'][j%5];
 run(test,style,style==='idle'?13:7+j%17);
 if(j%48===0)console.log('races completed',results.finish);
}
console.log('Aggregate',JSON.stringify({finish:results.finish,simTicks:results.totalFrames,traps:results.traps,skims:results.skims,items:results.supply,parries:results.parries,top:results.humanTop,jump:results.height,dx:results.deltaX},null,2));
console.table(Object.fromEntries(Object.entries(results.stats).map(([k,s])=>[k,{n:s.count,seconds:(s.total/s.count).toFixed(1),winRate:(s.win/s.count).toFixed(3),place:(s.pos/s.count).toFixed(1),tags:s.tags}])));
writeFileSync(new URL('./sim-audit.json',import.meta.url),JSON.stringify(results,null,2));
console.log('OK');
