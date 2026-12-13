import {Race,STEP} from '../src/sim.mjs';
import {racePilot} from './driver.mjs';
import {tracks} from '../src/courses.mjs';
export function go(config,style='rings',delay=10,silent=false){
 const r=new Race(config),h=r.humans[0],s=h.stats;
 const skips=[];
 let previous=0;
 for(let n=0;n<24000&&!r.finished;n++){
  r.step([racePilot(r,style,0,delay)]);
  if(s.collisions>previous){skips.push([Math.round(h.s),Math.round(h.x),h.call]);previous=s.collisions}
  r.events.length=0;
 }
 r.classify();
 const cpu=r.order.find(h=>h.ai);
 if(!silent)console.log('time',h.finish.toFixed(2),'rank',h.rank,'cpu',cpu?.finish.toFixed(1),'rings',s.rings,'skips',h.lines,'mech',s.mechs,'boxes',s.crates,'stamp',s.stamps,'hits',s.collisions,process.argv.includes('--hits')?skips:'');
 return r;
}
if(process.argv[1]?.endsWith('sim-run.mjs'))for(const tr of tracks){
 console.log(tr.name);
 for(const style of ['rings','routes','power','stamp0','stamp1','stamp2']){
  process.stdout.write(style+' ');
  go({track:tr.id,mode:style.startsWith('stamp')||style==='routes'?'solo':'quick',difficulty:0},style);
 }
}
