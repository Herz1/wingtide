import {Race} from '../src/sim.mjs';
import {Logbook} from '../src/replay.mjs';
import {defaultControls,repairControls,bind} from '../src/bindings.mjs';
import assert from 'node:assert/strict';
function trial(controls,opts={}){
 const cfg={track:0,mode:'solo',skip:true,weather:1,...opts};
 const sim=new Race(cfg),r=sim.humans[0],log=new Logbook(cfg);
 const events=[];
 let max=0;
 r.v=61;
 for(let [len,c] of controls)for(let j=0;j<len;j++){
  sim.step([c]);log.push([c]);max=Math.max(max,r.y);
  for(const e of sim.events)events.push([e.k,e.info]);sim.events.length=0;
 }
 const match=new Race(cfg);match.humans[0].v=61;
 for(let i=0;i<log.head/2;i++)match.step(log.input(i,[{}]));
 for(const k of ['x','s','v','y','drift','charge'])assert.equal(r[k],match.humans[0][k],k);
 return {r,max,events};
}
const d={drift:true,steer:1},b={drift:true,steer:-1};
const single=trial([[49,d],[10,{}]]),counter=trial([[48,d],[10,b],[1,{}]]),hop=trial([[1,{hop:true}],[74,{}]]),long=trial([[1,{jump:true}],[130,{}]]),trick=trial([[48,d],[1,{hop:true}],[77,{}]]),series=trial([[42,d],[8,{}],[49,b],[4,{}]]);
assert.equal(single.r.stats.slides,1);
assert.equal(counter.r.stats.counters,1);
assert.equal(series.r.stats.chains,1);
assert.equal(trick.r.stats.hopSlides,1);
assert.equal(hop.r.jumping,false);assert.ok(hop.max>3&&hop.max<3.2);assert.ok(long.max>5.4);
const t=trial([[1,{hop:true}],[86,{hop:true}]]);
assert.equal(t.r.stats.hops,1);
const second=trial([[1,{hop:true}],[95,{}],[1,{hop:true}],[9,{}]]);
assert.equal(second.r.stats.hops,2);
for(const profile of [0,1,2]){
 const v=trial([[42,{steer:-1,drift:true,profile,sensitivity:122}],[15,{steer:1,profile,sensitivity:81}]]);assert.ok(v.r.stats.slides===1);
}
const c=defaultControls();bind(c,'keys',0,'hop','Space');assert.equal(c.keys[0].boost,'KeyX');
bind(c,'keys',0,'left','ArrowLeft');assert.equal(c.keys[1].left,'KeyA');
bind(c,'keys',0,'jump','KeyC');assert.equal(c.keys[2].camera,'KeyW');
bind(c,'pads',1,'drift',7);assert.equal(c.pads[1].boost,2);
assert.deepEqual(repairControls(c),c);
console.log('Counter, link, hop, normal leap, hop jet, cooldown, profiles, remapping, replay OK',counter.r.call,series.r.call,trick.r.call,hop.max,long.max);
