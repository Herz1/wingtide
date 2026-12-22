import {clamp,lerp,rand} from './courses.mjs';
import media from './media.json' with {type:'json'};

async function loadSample(ctx,file){
 const response=await fetch('./media/'+file);
 if(!response.ok)throw Error('Audio HTTP '+response.status);
 return ctx.decodeAudioData(await response.arrayBuffer());
}

const mod=(param,value,ctx,fade=.06)=>{
 if(param)param.setTargetAtTime(value,ctx.currentTime,fade);
};
function link(src,out){src.connect(out);return src}
export class Sound {
 constructor(settings){this.opt=settings;this.cache=new Map();this.engines=[];this.serial=0;this.paused=false;this.busy=false;this.track='';this.combo=0;this.lastRing=-10}
 start(){
  if(!window.AudioContext||this.noAudio)return;
  if(this.ctx){
   if(this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume().catch(()=>{});
   return;
  }
  try{
   const c=this.ctx=new AudioContext({latencyHint:'interactive'});
   const compressor=link(c.createDynamicsCompressor(),c.destination);
   compressor.threshold.value=-10;compressor.knee.value=5;compressor.ratio.value=5;compressor.attack.value=.004;compressor.release.value=.18;
   this.master=link(c.createGain(),compressor);
   this.sidechain=link(c.createGain(),this.master);
   this.music=link(c.createGain(),this.sidechain);
   this.sfx=link(c.createGain(),this.master);
   this.raceFX=link(c.createGain(),this.sfx);
   this.buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
   const data=this.buffer.getChannelData(0),rnd=rand(597);
   for(let i=0;i<data.length;i++)data[i]=rnd()*2-1;
   this.sync(true);
   this.sample('splash');this.sample('wash');
   if(!this.track)this.song('menu');
   if(c.state==='suspended')c.resume().catch(()=>{});
  }catch(e){this.noAudio=true;this.ctx=null}
 }
 sync(instant=false){
  const c=this.ctx;if(!c)return;
  const set=(node,x)=>{if(instant)node.gain.value=x;else mod(node.gain,x,c,.046)};
  set(this.master,this.opt.muted?0:.83);
  set(this.music,(this.opt.music/100)*(this.paused?.35:.85));
  set(this.sfx,this.opt.effects/100);
  set(this.raceFX,this.paused?0:1);
 }
 pause(state){
  this.paused=state;this.sync();
  if(this.ctx){
   const a=this.sidechain.gain;a.cancelScheduledValues(this.ctx.currentTime);
   a.setTargetAtTime(1,this.ctx.currentTime,.044);
  }
 }
 sleep(state){
  if(!this.ctx)return;
  (state?this.ctx.suspend():this.ctx.resume()).catch(()=>{});
 }
 async sample(tag){
  const file=media[tag]?.file;
  if(!this.ctx||!file)return null;
  if(!this.cache.has(tag)){
   const request=loadSample(this.ctx,file).catch(()=>{
    // A later selection may already have started another request for this tag.
    if(this.cache.get(tag)===request)this.cache.delete(tag);
    return null;
   });
   this.cache.set(tag,request);
  }
  return this.cache.get(tag);
 }
 preloadSong(name){
  // Evict on selection so a slow menu download cannot evict the next course.
  for(const key of this.cache.keys())if(key.startsWith('music')&&key!==name)this.cache.delete(key);
  return this.sample(name);
 }
 async song(name){
  const c=this.ctx;if(!c||this.track===name)return;
  this.track=name;
  const serial=++this.serial;
  if(this.musicNode){
   const {src,gain}=this.musicNode;
   mod(gain.gain,0,c,.12);src.stop(c.currentTime+.54);
   this.musicNode=null;
  }
  if(!name)return;
  const buf=await this.preloadSong(name);
  if(this.serial!==serial)return;
  if(!buf){this.track='';return}
  const gain=link(c.createGain(),this.music),src=link(c.createBufferSource(),gain);
  src.buffer=buf;src.loop=true;gain.gain.value=0;
  mod(gain.gain,({menu:.62,music0:.63,music1:.72,music2:.66,music3:.68})[name]??.68,c,.14);src.start();
  this.musicNode={src,gain};
 }
 gain(v,out=this.sfx){
  const node=link(this.ctx.createGain(),out);
  node.gain.value=v;return node;
 }
 osc(freq,type,out){
  const osc=link(this.ctx.createOscillator(),out);osc.type=type;osc.frequency.value=freq;return osc;
 }
 noise(type,cut,res,out){
  const c=this.ctx;
  const filter=link(c.createBiquadFilter(),out);
  filter.type=type;filter.frequency.value=cut;filter.Q.value=res;
  const n=link(c.createBufferSource(),filter);n.buffer=this.buffer;n.loop=true;
  return {source:n,filter};
 }
 bead(f,end,d,g,type='sine',delay=0,out=this.sfx){
  if(!this.ctx||this.opt.muted)return;
  const t=this.ctx.currentTime+delay,m=this.gain(0,out),s=this.osc(f,type,m);
  m.gain.setValueAtTime(.0001,t);m.gain.linearRampToValueAtTime(g,t+Math.min(.008,d*.11));
  m.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(end,t+d*.86);
  s.start(t);s.stop(t+d+.02);
 }
 hiss(f0,f1,d,g,res=.63,delay=0,out=this.sfx){
  if(!this.ctx||this.opt.muted)return;
  const t=this.ctx.currentTime+delay,m=this.gain(0,out),{source,filter}=this.noise('bandpass',f0,res,m);
  filter.frequency.setValueAtTime(f0,t);filter.frequency.exponentialRampToValueAtTime(f1,t+d);
  m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(g,t+d*.13);m.gain.exponentialRampToValueAtTime(.0001,t+d);
  source.start(t);source.stop(t+d);
 }
 async wav(tag,g=.65,rate=1){
  if(!this.ctx||this.opt.muted)return;
  const b=await this.sample(tag);if(!b||this.paused)return;
  const play=link(this.ctx.createBufferSource(),this.gain(g,this.raceFX));
  play.buffer=b;play.playbackRate.value=rate;play.start();
 }
 click(kind='ok'){
  if(kind==='move'){this.bead(606,794,.085,.064);this.hiss(6100,2890,.054,.068);return}
  if(kind==='back'){this.bead(650,440,.153,.14,'triangle');return}
  this.bead(656,692,.125,.13,'triangle');this.bead(988,991,.158,.08,'sine',.058);
 }
 fanfare(gold=false){
  if(!this.ctx)return;
  const seq=gold?[523,659,784,1046,1318,1568,2093]:[440,554,659,880,988];
  seq.forEach((f,i)=>{this.bead(f,f,.49,.119,'triangle',.083*i);this.bead(f*.5,f*.5,.27,.096,'sine',.083*i)});
  this.hiss(311,4500,.96,.127,.66,.248);
 }
 impulse(amount,out,withWind=true){
  const t=this.ctx.currentTime;
  this.bead(148,46,.212,.234*amount,'sine',0,out);
  this.bead(294,121,.112,.093*amount,'triangle',0,out);
  this.hiss(4150,650,.166,.285*amount,.65,0,out);
  if(withWind){
   this.hiss(286,1750,.377,.25*amount,.93,.016,out);
   this.hiss(2720,194,.46,.173*amount,.71,.063,out);
  }
  const a=this.sidechain.gain;
  a.cancelScheduledValues(t);a.setTargetAtTime(1-Math.min(.245,amount*.225)*this.opt.effects/100,t,.012);
  a.setTargetAtTime(1,t+.075,.109);
 }
 event(e){
  const c=this.ctx;if(!c||this.paused||this.opt.muted)return;
  const g=this.engines.length>1?.74:1;
  const out=this.engines[e.id]?.pan||this.raceFX;
  switch(e.k){
   case 'count':{
    if(e.info>3)break;
    const f=e.info>0?523:1046;
    this.bead(f,f,e.info?.32:.58,.218,'sine');
    this.bead(f*2,f*2,e.info?.12:.34,.066,'triangle');
    if(!e.info)this.hiss(227,1930,.43,.247);
    break;
   }
   case 'ring':{
    const chain=e.info===3,bright=e.sky||e.info===2;
    const f=[659.25,783.99,987.77,783.99,987.77,1318.51][Math.max(0,(e.chain||1)-1)%6];
    this.impulse(g*(chain?1.04:bright?.59:.38),out,chain||e.sky);
    this.bead(f*1.061,f,.31,.112*g,'sine',0,out);
    this.bead(f*2.004,f*2,.186,.036*g,'sine',.005,out);
    this.bead(f*.5,f*.5,.263,.086*g,'triangle',.028,out);
    this.hiss(4400,1040,.235,.094*g,.81,.023,out);
    if(bright)this.bead(f*1.498,f*1.5,.29,.051*g,'sine',.048,out);
    if(chain){
     this.bead(1318.51,1318.51,.35,.107*g,'sine',.064,out);
     this.bead(1567.98,1567.98,.41,.072*g,'sine',.119,out);
     this.hiss(420,3670,.583,.256*g,.87,.007,out);
     this.bead(118,453,.51,.13*g,'triangle',.02,out);
    }
    break;
   }
   case 'jet':
    this.impulse(.83*g,out);this.bead(73,307,.439,.17*g,'triangle',0,out);
    this.bead(356,691,.62,.028*g,'sine',.076,out);this.hiss(450,2458,.505,.238*g,.88,.016,out);break;
   case 'bank':{
    const f=e.info===2?1175:784;
    this.bead(f,f*.968,.151,.091*g,'sine',0,out);this.bead(f*1.5,f*1.5,.189,.042*g,'triangle',.037,out);break;
   }
   case 'counter':this.bead(1076,1620,.145,.105*g,'triangle',0,out);this.hiss(2300,500,.16,.14*g,.84,.01,out);break;
   case 'hop':this.bead(175,475,.152,.11*g,'triangle',0,out);this.hiss(341,1713,.235,.184*g,.93,.008,out);break;
   case 'hopland':this.wav('splash',.87*g,1.52);this.bead(138,44,.163,.146*g,'sine',0,out);break;
   case 'launch':case 'jump':this.hiss(350,2473,.62,.22*g);this.bead(135,487,.38,.121*g,'triangle');this.wav('splash',.58*g,1.64);break;
   case 'flip':this.hiss(3750,445,.51,.22*g,1.4);this.bead(383,873,.24,.053*g);break;
   case 'land':this.wav('splash',1.66*g,.94+e.info*.31);this.hiss(480,3500,.43,.26*g);this.bead(150,39,.34,.23*g);if(e.info)this.bead(494,988,.31,.094*g,'triangle');break;
   case 'bump':this.hiss(1184,176,.56,.59*g);this.bead(162,34,.45,.49*g,'triangle');this.wav('splash',1.08*g,1.2);break;
   case 'slide':case 'pass':
    if(e.k==='slide'&&e.info)this.impulse((e.info===2?1:.72)*g,out);
    this.hiss(380,2260,.39,.25*g,.73,0,out);this.bead(262,383,.24,.076*g,'sine',0,out);break;
   case 'wind':this.hiss(1673,537,.65,.21*g);this.bead(523,1046,.28,.059*g);break;
   case 'stamp':[784,988,1175,1568].forEach((f,i)=>this.bead(f,f,.46,.164*g,'sine',i*.066));break;
   case 'finish':this.hiss(551,5234,1.3,.26*g);break;
   case 'theme':this.bead(392,313,.33,.21,'triangle');this.bead(587,587,.3,.084,'sine',.12);this.hiss(640,180,.54,.144);break;
   case 'pickup':for(let i=0;i<5;i++)this.bead(540+143*i,624+164*i,.108,.059*g,'triangle',.068*i);break;
   case 'ready':this.bead(1380,1380,.22,.094*g);this.bead(1840,1840,.26,.061*g,'sine',.061);break;
   case 'shortcut':this.bead(390,784,.33,.096*g,'triangle');this.hiss(288,3560,.38,.13*g);break;
   case 'slow':this.bead(518,93,.48,.167*g,'triangle');this.hiss(633,136,.43,.22*g);break;
   case 'block':case 'tag':this.bead(960,236,.185,.127*g);this.bead(1125,1421,.25,.075*g,'sine',.058);break;
   case 'item':
    if(e.info===5){
     for(let i=0;i<4;i++){this.hiss(1580-i*172,441,.18,.228*g,1.17,i*.082);this.bead(200+i*98,80+i*87,.198,.136*g,'sawtooth',i*.08)}
     this.bead(117,661,.67,.087*g,'triangle',.21);
    }else if(e.info===1){this.bead(156,945,.43,.16*g,'triangle');this.hiss(201,4100,.78,.36*g)}
    else{this.bead(296+e.info*44,945,.28,.145*g,'sine');this.hiss(963,542,.39,.28*g);this.bead(136,268,.19,.129*g,'sine',.11)}
    break;
  }
 }
 enginesFor(race){
  this.stopEngines();
  if(!this.ctx)return;
  this.combo=0;this.lastRing=-10;
  const c=this.ctx;
  for(const r of race.humans){
   const pan=link(c.createStereoPanner(),this.raceFX);
   pan.pan.value=race.duo?(r.id?.49:-.49):0;
   const group=this.gain(0,pan);
   const rumble=this.gain(.086,group),impulse=this.gain(.045,group);
   const low=link(c.createBiquadFilter(),impulse);low.type='lowpass';low.frequency.value=346;
   const turbine=this.gain(.007,group);
   const body=this.osc(61,'triangle',rumble),rotor=this.osc(92,'sawtooth',low),high=this.osc(263,'sine',turbine);
   const air=this.gain(0,group),sea=this.gain(0,group),wash=this.gain(0,group);
   const wind=this.noise('bandpass',606,.67,air),white=this.noise('highpass',2500,.63,sea);
   const sources=[body,rotor,high,wind.source,white.source];sources.forEach(s=>s.start());
   const slip=this.gain(0,group),airfoil=this.noise('bandpass',1580,1.24,slip);
   airfoil.source.start();sources.push(airfoil.source);
   const e={id:r.id,group,pan,rumble,impulse,low,body,rotor,turbine,high,air,sea,wind,wash,sources,slip,airfoil};
   this.engines.push(e);
   this.sample('wash').then(buf=>{
    if(!buf||!this.engines.includes(e))return;
    const src=link(c.createBufferSource(),wash);
    src.buffer=buf;src.loop=true;src.start();e.wave=src;sources.push(src);
   });
  }
 }
 motor(race){
  const c=this.ctx;if(!c||this.paused||this.opt.muted)return;
  for(const e of this.engines){
   const r=race.racers[e.id];if(!r)continue;
   const speed=clamp(r.v/90),thrust=r.thrust,wet=clamp(1-r.y*.9);
   const snap=clamp(r.kick||0),spin=clamp(r.drift/.68);
   const rev=1+(speed*2.32)+thrust*.41+.044*Math.sin(race.t*11.4)+r.model*.18+snap*.28;
   mod(e.slip.gain,(.145*r.snap+.051*spin+.042*r.draftMeter)*wet,c,.049);
   mod(e.airfoil.filter.frequency,1100+970*spin+332*r.snap+72*Math.sin(race.t*27),c,.054);
   mod(e.group.gain,r.finish?.26:race.duo?.65:1,c);
   mod(e.body.frequency,33.2*rev,c,.11);mod(e.rotor.frequency,58.68*rev,c,.082);
   mod(e.low.frequency,237+speed*424,c);mod(e.rumble.gain,.086-speed*.021,c);
   mod(e.high.frequency,230+speed*430+thrust*113+190*snap,c,.076);
   mod(e.turbine.gain,.003+thrust*.006+snap*.004,c,.051);
   mod(e.wind.filter.frequency,474+speed*577+375*thrust,c,.089);
   mod(e.air.gain,.021+.129*speed+.078*thrust+.094*snap+(1-wet)*.077,c,.052);
   mod(e.sea.gain,(.003+.014*speed+.022*Math.abs(r.roll))*wet,c);
   mod(e.wash.gain,(.095+.71*speed+.26*Math.abs(r.dx/30))*wet,c);
   if(e.wave)mod(e.wave.playbackRate,.81+.37*speed,c,.29);
  }
 }
 stopEngines(){
  if(this.ctx)for(const e of this.engines){
   mod(e.group.gain,0,this.ctx,.038);for(const s of e.sources)s.stop(this.ctx.currentTime+.19);
  }
  this.engines=[];
 }
}
