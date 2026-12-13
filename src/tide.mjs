import {clamp,lerp,rand,range,tau,smooth} from './courses.mjs';
import {resetFlight} from './skid.mjs';
import {forkAt,onInside} from './routes.mjs';

export const skies=['随航线','昼夜流转','正午','晚霞','月夜','极光'];
export const weatherNames=['多变','晴朗','阵雨','浓雾','飞雪','雷暴'];
export const weatherIcons=['wind','sun','rain','fog','snow','storm'];
export const kits=[
 // Duration in seconds. Timed effects stack independently from the single cargo slot.
 null,
 {key:'nitro',name:'氮气飞跃',red:'火箭翼',tint:'#47ebff',duration:2.55,desc:'满能量起飞，越过浮箱和漩涡'},
 {key:'shield',name:'泡泡盾',red:'折光罩',tint:'#67ffb3',duration:6.8,desc:'挡住一次撞击或干扰'},
 {key:'orb',name:'泡泡弹',red:'束缚泡',tint:'#ff98ce',duration:0,desc:'追上前方一艇，裹住它减速'},
 {key:'tractor',name:'吸星磁铁',red:'引力场',tint:'#ffbd42',duration:7,desc:'隔空吸收光环、徽章和能源'},
 {key:'mech',name:'海燕机甲',red:'夜巡机甲',tint:'#c3ff39',duration:5.32,desc:'变形成竞速机甲，高速冲过障碍'},
 {key:'pulse',name:'海浪鼓',red:'共振脉冲',tint:'#ff8062',duration:0,desc:'震开身边的赛艇，挣脱泡泡'},
 {key:'ink',name:'墨鱼快递',red:'黑潮墨团',tint:'#bbacff',duration:0,desc:'前方两艇沾上墨汁，短暂失速'}
];
export const nameKit=(n,alarm)=>n?alarm?kits[n].red:kits[n].name:'';
export const activeKit=r=>r.mech>0?5:r.nitro>0?1:r.shield>0?2:r.tractor>0?4:0;
const plans=[
 {box:[275,715,1270,1945,2513,2860,3220],shark:[[837,1],[1788,-1],[2728,1]],vortex:[[1142,7],[2035,1],[2607,-9]],gate:[3010]},
 {box:[205,690,1106,1390,1875,2404,3106,3595],shark:[[529,-1],[1225,1],[2063,1],[2770,-1],[3380,1]],vortex:[[847,4],[1515,-7],[2192,-7],[2614,3],[3230,2]],gate:[1741,2970]},
 {box:[177,483,907,1427,1820,2456,2804,3344,3910],shark:[[363,1],[1048,-1],[1630,-1],[2160,1],[3115,-1],[3470,1]],vortex:[[610,5],[1214,-2],[1915,10],[2360,-6],[2701,-11],[3256,2],[3810,0]],gate:[1528,3011,3725]},
 {box:[188,549,961,1405,1814,2240,2722,3068,3574,3990,4398],shark:[[391,-1],[863,1],[1351,-1],[2106,1],[2733,-1],[3321,1],[3759,1],[4280,-1]],vortex:[[659,-5],[1069,2],[1633,10],[2028,-1],[2533,6],[2873,4],[3187,-6],[3590,1],[4187,2]],gate:[1164,2299,3052,3997]}
];
export function resetPower(r,seed){
 Object.assign(r,{branch:-1,funnel:-1,funnelBias:0,lines:0,item:0,drawn:0,roulette:0,shield:0,mech:0,nitro:0,tractor:0,
  pulse:0,ink:0,bubble:0,fired:0,lastItem:0,used:false,itemCue:0,catchWait:0,stunLock:0,foeTimer:0,
  skim:0,airUp:0,form:0,sparks:0,hitStamp:0,deflected:0,tagged:[],supply:[],die:rand(seed+r.id*3199),rouletteClock:0,
  crack:0,whirl:0,itemHold:0,cue:'',cueTime:0,autoShot:0,lastMiss:-1});
 Object.assign(r.stats,{shortcuts:0,crates:0,powers:0,mechs:0,parries:0,traps:0,skims:0,tags:0,uses:[0,0,0,0,0,0,0,0]});
}
export function setupTide(sim,options){
 const c=sim.course,plan=plans[c.id],flip=c.mirror?-1:1;
 sim.red=c.red=!!options.red;
 sim.clock=options.clock||0;
 sim.weather=options.weather||0;
 const solo=sim.solo;
 sim.items=!solo&&options.items!==false;
 sim.hazards=solo||options.hazards!==false;
 sim.supplies=[];sim.threats=[];sim.balls=[];sim.waves=[];
 sim.warmup=!!options.intro&&c.id===0&&sim.difficulty===0;
 const seed=(solo?0:options.seed||0)*241+c.seed;
 const rng=rand(seed);
 const fixed=solo?rand(c.seed):rng;
 const addThreat=(type,s,x,d=0)=>{
  const n=sim.threats.length;
  const o={type,s,x,d,n,phase:fixed()*tau,speed:1.05+fixed()*.25,
   ra:type==='vortex'?9.6:type==='shark'?5.4:5.2};
  sim.threats.push(o);
 };
 if(sim.hazards){
  for(const [s,side] of plan.shark)addThreat('shark',s,0,side*flip);
  for(const [s,x] of plan.vortex)addThreat('vortex',s,x*flip,flip*(fixed()>.5?1:-1));
  for(const s of plan.gate)addThreat('gate',s,0,flip);
  sim.threats.sort((a,b)=>a.s-b.s);
 }
 if(sim.items){
  for(const [i,s] of plan.box.entries()){
   const f=forkAt(c,s);
   const row={s,i,items:[],phase:rng()*tau};
   const alt=sim.red&&i===1?5:0;
   const add=(x,rare=0,y=2.78)=>row.items.push({x,y,rare});
   const spacing=c.id===0?11.72:10.83;
   let shift=range(rng,-1.79,1.79);
   for(const x of [-spacing,0,spacing])add((x+shift)*flip,alt);
   if(f&&s>=f.a&&s<f.b)add(f.lane(s).alt,5);
   sim.supplies.push(row);
  }
  for(const f of c.forks){
   if(sim.supplies.some(row=>row.s>=f.a&&row.s<=f.b))continue;
   const s=Math.round(f.mid);
   sim.supplies.push({s,i:sim.supplies.length,items:[{x:f.lane(s).alt,y:2.7,rare:5}],phase:rng()*tau});
  }
  sim.supplies.sort((a,b)=>a.s-b.s);
 }
 sim.racers.forEach(r=>resetPower(r,seed+170112));
 sim.seaState=climate(sim,0,{});
}
export function climate(sim,t,out){
 const c=sim.course;
 const f=clamp(t/(c.length/67),0,1.1);
 // For all competitors the weather and light are functions of race time.
 let A=c.id,B=c.id,amount=0,hour=[12,18,2,21][A];
 if(sim.red&&sim.clock===0){A=B=4;hour=18}
 if(sim.clock===1){
  const phase=clamp((f-.039)/.894)*4;
  const stages=sim.red?[0,4,3,2,0]:[0,1,3,2,0],h=[12,18,22,28,36];
  const i=Math.min(3,Math.floor(phase));
  A=stages[i];B=stages[i+1];amount=smooth(phase-i);hour=lerp(h[i],h[i+1],phase-i)%24;
 }else if(sim.clock>1){
  A=B=[0,0,0,1,3,2][sim.clock];hour=[12,12,12,18,22,2][sim.clock];
 }
 const w=sim.weather;
 let rain=0,snow=0,fog=0,storm=0;
 const pulse=(a,b,e)=>smooth(clamp((f-a)/e))*smooth(clamp((b-f)/e));
 if(w===0){
  const v=c.id;
  const shower=pulse(.23+.03*v,.64+.02*v,.153);
  const cloud=pulse(.58,.89,.117);
  if(v===2)snow=clamp(.22+shower*.99+cloud*.29);
  else if(v===1)fog=shower*.54;
  else{
   rain=shower*(v===3?.94:.63);
   storm=shower*(v===3?.83:.16);
  }
  fog+=cloud*(v===2?.73:.32);
 }else if(w===2)rain=.63+.26*Math.cos(t*.43);
 else if(w===3)fog=.86+.105*Math.sin(t*.59);
 else if(w===4)snow=.88+.12*Math.cos(t*.33);
 else if(w===5){rain=.99;storm=.95;fog=.27}
 const flashT=(Math.max(0,t)+2.1)%9.62;
 const lightning=storm*(flashT<.46?Math.exp(-10*flashT)+.42*Math.exp(-23*Math.abs(flashT-.31)):0);
 const wind=(rain*.44+storm*.84+snow*.23+fog*.08)*(Math.sin(t*1.23+c.id)+.54*Math.sin(t*.58+c.seed));
 let name=storm>.52?'雷暴':rain>.11?'阵雨':snow>.11?'飞雪':fog>.21?'海雾':'晴朗';
 return Object.assign(out,{A,B,amount,hour,rain,snow,fog,storm,wind,lightning,name,flashT});
}
export function danger(o,time,out={}){
 if(o.type==='shark'){
  const phase=(time*o.speed*.36+o.phase/tau)%1;
  const v=phase*tau;
  out.x=14.1*Math.sin(v)*o.d;out.y=.51+3.53*Math.pow(Math.max(0,Math.cos(v)),1.88);
  out.angle=Math.cos(v)*o.d>=0?1:-1;
  out.pitch=clamp(-Math.sin(v)*Math.max(.19,Math.cos(v))*.86,-.62,.62);
  out.r=4.92;out.h=out.y+1.78;
 }else if(o.type==='vortex'){
  out.x=o.x+2.15*Math.sin(time*.91+o.phase);
  out.y=0;out.angle=o.d*time*2.35;out.r=o.ra+.97*Math.cos(o.phase+time*2.27);out.h=1.88;
 }else{
  out.x=Math.sin(time*.98*o.speed+o.phase)*8.21*o.d;out.y=0;
  out.angle=time;out.r=7.1;out.h=3.78;
 }
 return out;
}
function pickItem(sim,r,forced){
 if(forced)return forced;
 const behind=r.rank>=4;
 const dice=behind?[19,10,18,10,20,12,11]:r.rank===1?[14,31,3,17,8,24,3]:[17,16,18,14,10,12,13];
 let n=r.die()*100;
 if(sim.red&&r.stats.crates===2)return 5;
 if(sim.warmup&&r.stats.crates===1)return 1;
 if(r.stats.crates===4&&r.stats.mechs===0)return 5;
 for(let i=0;i<7;i++){
  n-=dice[i];if(n<=0)return i+1;
 }
 return 1;
}
function itemGain(sim,r,forced){
 if(r.item||r.roulette>0){
  r.charge=Math.min(100,r.charge+17);
  sim.emit(r,'reserve');return;
 }
 r.stats.crates++;r.drawn=pickItem(sim,r,forced);
 r.roulette=.47;r.rouletteClock=0;r.used=false;
 r.catchWait=.3+r.die()*.75;
 sim.emit(r,'pickup',r.drawn);
}
function ward(r){return r.mech>0||r.guard>.04}
export function defend(sim,r){
 if(ward(r))return true;
 if(r.shield>0){
  r.shield=0;r.stats.parries++;r.guard=.82;r.deflected=.68;
  sim.announce(r,'挡住了！','护盾抵消冲击','#75ffcd',4,.91);
  sim.emit(r,'block');return true;
 }
 return false;
}
function tag(sim,victim,sender,kind){
 if(victim.finish||victim.stunLock>0||defend(sim,victim))return false;
 victim.stunLock=3.31;
 victim.v*=kind==='pulse'?.81:kind==='ink'?.86:.66;
 victim.turbine=0;
 if(kind==='orb')victim.bubble=1.17;
 if(kind==='ink')victim.ink=1.89;
 if(kind==='pulse'){
  victim.dx+=victim.x>sender.x?14:-14;
  victim.crack=.57;
 }
 sender.stats.tags++;
 sim.announce(victim,kind==='ink'?'墨鱼来袭':kind==='orb'?'被泡泡困住':'浪头袭来',kind==='orb'?'按跃浪挣脱':sender.name+' 的干扰','#ffc67a',4,1.12);
 sim.emit(victim,'slow');sim.emit(sender,'tag');
 return true;
}
function use(sim,r){
 const i=r.item;if(!i||r.finish)return;
 const kit=kits[i], foes=sim.order.filter(x=>!x.finish&&x!==r&&x.s>r.s).reverse();
 let cue='';
 if(i===1){
  if(!r.jumping)sim.lift(r,true);
  else{r.vy=Math.min(25,Math.max(3,22-1.6*r.y));r.airMax=r.air+(r.vy+Math.sqrt(r.vy**2+76*r.y))/38}
  if(r.hopping){resetFlight(r);r.canFlip=true}
  r.charge=100;r.v=Math.max(r.v,80);r.nitro=kit.duration;
  r.turbine=kit.duration;r.airUp=.82;
  cue='越过低处障碍';
 }else if(i===2){
  r.shield=kit.duration;r.bubble=r.ink=r.crack=0;
  cue='抵挡一次冲击';
 }else if(i===3){
  const target=foes[0];
  if(target&&target.s-r.s<260){
   const dt=clamp((target.s-r.s)/112,.37,1.85);
   sim.balls.push({from:r.id,to:target.id,start:sim.t,life:dt,x:r.x,s:r.s,y:r.y+1.6});
   target.foeTimer=dt;
   cue='追上 '+target.name;
  }else{
   r.shield=4.7;cue='前方无人 · 变成护盾';
  }
 }else if(i===4){
  r.tractor=kit.duration;cue='自动吸收光环';
 }else if(i===5){
  r.mech=kit.duration;
  r.turbine=kit.duration;r.charge=100;r.bump=r.ink=r.bubble=r.crack=r.foeTimer=0;
  r.v=Math.max(r.v,77);r.stats.mechs++;
  cue='高速 · 免疫干扰';
 }else if(i===6){
  r.pulse=.98;r.bubble=0;r.turbine=1.05;
  let affected=0;
  for(const x of sim.racers)if(x!==r&&Math.hypot(x.x-r.x,x.s-r.s)<58)affected+=Number(tag(sim,x,r,'pulse'));
  cue=affected?'震开 '+affected+' 艘赛艇':'借浪推进';
 }else if(i===7){
  let n=0;
  for(const x of foes.slice(0,2))if(x.s-r.s<271)n+=Number(tag(sim,x,r,'ink'));
  if(!n)r.tractor=4.78;cue=n?'干扰 '+n+' 位对手':'无人沾墨 · 吸收光环';
 }
 r.item=0;r.fired=.58;r.lastItem=i;r.stats.powers++;r.stats.uses[i]++;r.itemHold=0;
 sim.announce(r,nameKit(i,sim.red),cue,kit.tint,5,1.31);sim.emit(r,'item',i);
}
export function updateWorld(sim,dt){
 climate(sim,sim.t,sim.seaState);
 for(let i=sim.balls.length-1;i>=0;i--){
  const ball=sim.balls[i],target=sim.racers[ball.to];
  if(sim.t-ball.start>=ball.life||target.finish){
   target.foeTimer=0;
   if(!target.finish)tag(sim,target,sim.racers[ball.from],'orb');
   sim.balls.splice(i,1);
  }
 }
}
const effects=['shield','mech','nitro','tractor','bubble','pulse','ink','usedTime','stunLock','itemCue','catchWait','fired','airUp','deflected','skim','crack','whirl','cueTime'];
export function tickItems(sim,r,input,dt){
 for(const k of effects)if(r[k]>0)r[k]=Math.max(0,r[k]-dt);
 r.form=clamp(r.form+(r.mech>.36?1:-1)*dt*2.91);
 if(r.roulette>0){
  r.rouletteClock+=dt;r.roulette=Math.max(0,r.roulette-dt);
  if(!r.roulette){
   r.item=r.drawn;r.drawn=0;r.itemCue=1.7;
   sim.emit(r,'ready',r.item);
  }
 }
 if(r.item)r.itemHold+=dt;
 if(input.item&&r.roulette>.001)r.used=true;
 const auto=r.ai&&r.item>0&&r.catchWait<=0&&(r.ai.level>0||r.itemHold>1.03)&&(!r.mech||r.mech<.16);
 if((input.item||r.used||auto)&&r.item){use(sim,r);r.used=false}
 if(r.bubble>0&&(input.jump||input.hop)){r.bubble=0;r.turbine=.31;sim.emit(r,'block')}
}
const point={};
function warningHit(sim,r,o,z){
 if(defend(sim,r))return;
 r.stats.traps++;r.stats.collisions++;r.stats.streak=0;
 r.guard=1;r.bump=.26;r.turbine=.0;r.crack=.32;r.v*=o.type==='shark'?.56:.62;
 r.dx+=r.x>z.x?11:-11;
 r.charge=Math.max(0,r.charge-9);
 const shark=o.type==='shark';
 sim.announce(r,shark?'鲨鱼出水':'撞到水闸',shark?'避开背鳍':'走中间或跃起','#ffbf81',3,.98);
 sim.emit(r,'bump',1);
}
export function crossTide(sim,r,prevS,prevX,prevY,dt){
 for(const row of sim.supplies){
  if(row.s>r.s)break;
  if(row.s<prevS||r.supply[row.i])continue;
  const u=clamp((row.s-prevS)/Math.max(.0001,r.s-prevS));
  const x=lerp(prevX,r.x,u),y=lerp(prevY,r.y,u)+1;
  for(const obj of row.items){
   const hit=Math.abs(obj.x-x)<(r.tractor>0?17.7:5.11)&&Math.abs(y-obj.y)<(r.tractor>0?14:4.68);
   if(hit){r.supply[row.i]=1;itemGain(sim,r,obj.rare);break}
  }
 }
 for(const o of sim.threats){
  const d=o.s-r.s;
  if(d>22)break;
  if(d< -22||r.tagged[o.n]||onInside(r))continue;
  const p=danger(o,sim.t,point),dx=r.x-p.x;
  if(o.type==='vortex'){
   const distance=Math.hypot(dx,d),f=clamp(1-distance/(p.r*1.85));
   if(r.y<1.8&&f>0&&!ward(r)){
    const inside=distance<p.r*.449;
    if(!r.shield){
     r.dx+=clamp((-dx*4.6-o.d*d*2.88)*f,-30,30)*dt;
     r.v=Math.max(10,r.v*(1-f*f*dt*1.35));r.whirl=Math.max(r.whirl,f);
    }
    if(inside){
     r.tagged[o.n]=1;
     if(!defend(sim,r)){
      r.v*=.67;r.turbine=0;r.stats.streak=0;r.stats.traps++;r.crack=.44;
      sim.announce(r,'卷入漩涡','跃浪脱离','#ffe294',4,1);
      sim.emit(r,'slow');
     }
    }else if(Math.abs(d)<1&&Math.abs(dx)>p.r*.73&&Math.abs(dx)<p.r*1.41){
     r.tagged[o.n]=1;r.skim=1.2;r.stats.skims++;r.turbine=Math.max(.91,r.turbine);
     sim.announce(r,'擦浪！','借流加速','#77f8ff',3,1);
     sim.emit(r,'slide');
    }
   }
   continue;
  }
  if(Math.abs(d)>(o.type==='gate'?3.14:4.46)||r.y>p.h)continue;
  if(o.type==='gate'?Math.abs(dx)>p.r:Math.abs(dx)<p.r+2.22){
   r.tagged[o.n]=1;
   warningHit(sim,r,o,p);
  }
 }
}
