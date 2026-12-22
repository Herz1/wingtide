import {Race,STEP} from './sim.mjs';
import {tracks,fleet,clamp} from './courses.mjs';
import {restore,keep,tapeFor,commit,sumBadges,newCup,isLocked,availableShips,saved} from './data.mjs';
import {layoutPads} from './bindings.mjs';
import {configure} from './configure.mjs';
import {Sound} from './sound.mjs';
import {showPage,showModal,refreshTape} from './views.mjs';
import {Logbook,Theatre,lenses} from './replay.mjs';
import {Input} from './input.mjs';
import {Stage,camNames,art} from './renderer.mjs';
import {Dash} from './hud.mjs';

const $=id=>document.getElementById(id);
const a={...restore(),page:'home',mode:'quick',from:'home',modal:'',stack:[],keyboard:false,musicPick:0,pilot:0,
 touch:false,uiTime:0,fps:60,race:null,cup:null,round:null,audioReady:false,drag:null,spin:0,spinV:0,
 preview:0,auto:1,scale:1,error:null};
const sound=new Sound(a.opts);
const controls=new Input(a,act,activate);
const hud=new Dash($('hud'));
let stage,needsPaint=true,lock=0,autoT=0,frameTime=0,acc=0,finishWait=0,real=0,frames=0;
let release=false;
let previous=performance.now(),lastDraw=0,playTime=0,boot=0,frozen=false,cancelLoad=0;
const nextFrame=()=>new Promise(ok=>requestAnimationFrame(()=>ok()));
// CSS can lazily load a unicode-range when it sees DOM text. Our title,
// live HUD and channel lettering also draw directly into SVG and Canvas.
const typeReady=Promise.all([...document.fonts].map(f=>f.load().catch(()=>null)));
function manualTouch(){
 return a.opts.touch===1||(a.opts.touch===0&&matchMedia('(pointer:coarse)').matches);
}
function activate(){
 if(!a.audioReady){a.audioReady=true;sound.start()}
 else if(sound.ctx?.state==='suspended'&&!document.hidden)sound.start();
}
function alertUser(msg){
 const el=$('toasts');
 clearTimeout(lock);el.textContent=msg;el.classList.add('show');
 lock=setTimeout(()=>el.classList.remove('show'),1800);
}
function startGL(){
 if(!stage){
  stage=new Stage($('gl'));
  const gl=stage.gl.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const desc=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
  a.soft=/swiftshader|llvmpipe|basic render|warp|software/i.test(desc);
  a.auto=a.soft?0:2;a.scale=a.soft?.84:1;
  $('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();pauseOnBlur();alertUser('图形设备已暂停，正在等待恢复')});
  $('gl').addEventListener('webglcontextrestored',()=>{needsPaint=true;alertUser('画面已恢复')});
 }
 return stage;
}
function resize(){
 a.w=innerWidth;a.h=innerHeight;
 const touch=manualTouch();
 if(touch!==a.touch){
  a.touch=touch;
  if(a.page==='race'&&!a.modal)showPage(a);
 }
 hud.size(a.w,a.h);
 layoutPads($('touches'),a.opts.controls.touch);
 layoutPads($('editorPads'),a.opts.controls.touch);
 if(stage){
  if(a.page==='hangar')stage.resize($('gl').clientWidth||a.w,$('gl').clientHeight||a.h,quality());
  else stage.resize(a.w,a.h,quality(),a.opts.quality===-1?a.scale:1);
 }
 needsPaint=true;
}
const quality=()=>a.opts.quality<0?a.auto:a.opts.quality;
const scope=()=>a.modal?$('overlay'):$('view');
function focusItem(el,force=false){
 const main=scope();
 if(!el)return;
 for(const o of main.querySelectorAll('.keyhigh'))o.classList.remove('keyhigh');
 if(a.page==='home'&&!a.modal&&el.classList?.contains('homeChoice')){
  main.querySelectorAll('.homeChoice').forEach(b=>b.classList.toggle('picked',b===el));
  a.mode=el.dataset.act.split('-')[1];
 }
 if(a.keyboard||force){
  el.focus({preventScroll:true});
  if(!el.classList.contains('homeChoice'))el.classList.add('keyhigh');
  if(a.modal)el.scrollIntoView({block:'nearest',inline:'nearest'});
 }
}
function choose(name){
 if(!name)return null;
 return scope().querySelector('[data-act="'+name+'"]');
}
const first=()=>scope().querySelector('[data-initial],.homeChoice.picked')||scope().querySelector('button:not(:disabled)');
const settingsAction=configure(a,{controls,showModal,focusItem,choose,keep,open,close,sound,saved});
function render(focus,animate=true){
 const root=$('view');
 a.touch=manualTouch();
 showPage(a);showModal(a);
 if(!animate)root.querySelector('.appear')?.classList.remove('appear');
 if(a.page!=='race'||a.modal)focusItem(choose(focus)||first());
 resize();
}
function modal(name,focus){
 a.modal=name;
 if(!name)a.stack=[];
 showModal(a);
 if(a.page==='race')sound.pause(!!name);
 focusItem(choose(focus)||first());
 if(!name){previous=performance.now();acc=0}
 controls.clear();needsPaint=true;
}
function open(name){
 if(a.modal===name)return;
 a.stack.push([a.modal,document.activeElement?.dataset?.act]);
 if(name==='credits')a.musicPick=0;
 modal(name);
}
function close(){
 const [prior,focus]=a.stack.pop()||[''];
 if(a.modal==='credits'){
  if(a.page==='race')sound.song('music'+a.config.track);else sound.song('menu');
 }
 modal(prior||'',focus);
}
function setPage(name,focus){
 a.page=name;a.modal='';a.stack=[];a.drag=null;
 clearTimeout(lock);$('toasts').classList.remove('show');
 controls.clear();sound.pause(false);
 if(!['race','review','loading'].includes(name))sound.song('menu');
 if(!['race','loading','hangar','review'].includes(name)&&stage&&(stage.race||stage.preview))stage.release();
 if(!['race','review','results','cupEnd'].includes(name)){a.race=null;a.tape=null}
 render(focus);
}
function home(){
 cancelLoad++;
 if(a.cup){a.config.track=a.backTrack??0;a.cup=null}
 sound.stopEngines();setPage('home');keep(a);
}
function setup(mode=a.mode){
 if(a.cup){a.config.track=a.backTrack??0;a.cup=null}
 a.mode=mode;
 if(mode==='cup'){a.backTrack=a.config.track;a.config.track=0;a.cup=newCup()}
 if(mode==='duo'&&a.config.hull===a.config.second)a.config.second=a.config.hull===1?0:1;
 sound.stopEngines();setPage('setup');preloadRoute(a.config.track);
}
function fail(reason){
 console.error(reason);a.error=String(reason);
 home();
 $('toasts').textContent='画面初始化失败。请用开启了硬件加速的新版 Chrome 或 Edge 打开。';
 $('toasts').classList.add('show');
}
async function hangar(pilot=0){
 a.from=a.page;a.pilot=pilot;
 a.preview=pilot?a.config.second:a.config.hull;
 a.spin=0;a.spinV=0;
 setPage('hangar');
 try{await startGL().showroom(a.preview);resize()}catch(e){fail(e)}
}
function back(){
 if(a.modal){close();return}
 switch(a.page){
  case 'setup':case 'log':home();break;
  case 'hangar':setPage(a.from,a.pilot?'hangar2':'hangar');break;
  case 'race':open('pause');break;
  case 'review':leaveFilm();break;
  case 'loading':if(a.cup?.track>0)break;cancelLoad++;setup();break;
  case 'results':if(a.mode==='cup')open('exit');else setup();break;
  case 'cupEnd':home();break;
 }
}
function navigate(dir){
 const buttons=[...scope().querySelectorAll('button:not(:disabled),input[type=range],summary')].filter(b=>b.offsetWidth>0&&b.offsetHeight>0);
 if(!buttons.length)return;
 const element=buttons.includes(document.activeElement)?document.activeElement:first();
 const horiz=dir==='Left'||dir==='Right',sign=dir==='Left'||dir==='Up'?-1:1;
 if(a.page==='home'&&!a.modal&&!horiz&&element?.matches('.homeChoice,.special')){
  const list=[...$('view').querySelectorAll('.homeChoice,.special')];const i=list.indexOf(element);
  focusItem(list[(i+sign+list.length)%list.length]);return;
 }
 if(a.page==='setup'&&!a.modal&&!horiz&&a.mode!=='cup'){
  const part=element?.dataset?.act||'';
  if(part==='go'||part.startsWith('route-')){
   switchRoute((a.config.track+sign+4)%4);
   focusItem(choose('go'));return;
  }
 }
 if(a.page==='hangar'&&!a.modal&&horiz&&(!element||element.dataset?.act==='equip'||element.classList.contains('tile'))){
  const list=availableShips(a.config.red);
  peek(list[(list.indexOf(a.preview)+sign+list.length)%list.length]);
  return;
 }
 if(!element){focusItem(buttons[0]);return}
 const centroid=b=>{const p=b.getBoundingClientRect();return [p.left+p.width/2,p.top+p.height/2]};
 const origin=centroid(element),k=horiz?0:1;
 let found=null,distance=Infinity;
 for(const b of buttons){
  if(b===element)continue;
  const v=centroid(b),x=(v[k]-origin[k])*sign,y=Math.abs(v[1-k]-origin[1-k]);
  if(x<4)continue;
  const score=x+y*2.42+y*y/(x+5)*.74;
  if(score<distance){found=b;distance=score}
 }
 focusItem(found||buttons[(buttons.indexOf(element)+buttons.length+sign)%buttons.length]);
}
function change(k,v){
 a.opts[k]=v;
 keep(a);sound.sync();
 if(k==='quality'){a.scale=a.soft?.84:1;a.auto=a.soft?0:2;autoT=0}
 if(k==='fps')$('perf').hidden=!v;
 if(a.page==='race'&&k==='touch'){
  a.touch=manualTouch();showPage(a);$('view').inert=!!a.modal;
 }
 if(a.modal==='settings'){
  const box=$('overlay').querySelector('.dialogBody'),offset=box?.scrollTop||0;
  showModal(a);const next=$('overlay').querySelector('.dialogBody');next.scrollTop=offset;
  focusItem(choose('opt:'+k+':'+v)||first());
 }else if(a.page==='review'){if(a.review)refreshTape(a)}
 else if(a.page!=='race'&&a.page!=='loading'&&(k==='muted'||k==='ghost'))render(k==='ghost'?'ghost':'audio',false);
 resize();
}
function preloadRoute(n){
 art(n).catch(()=>{});
 sound.preloadSong('music'+n);
}
function switchRoute(n){
 a.config.track=n;
 if(a.page==='setup'){
  render(a.keyboard?'go':undefined,false);preloadRoute(n);
 }
}
async function peek(i){
 a.preview=i;render(isLocked(fleet[i],a.data)?'peek-'+i:'equip',false);
 a.spinV=0;a.spin=0;
 try{await stage.showroom(i);resize()}catch(e){fail(e)}
}
async function begin(){
 const id=++cancelLoad;
 const cfg={...a.config,mode:a.mode,intro:!a.data.guided};
 if(a.mode==='cup')cfg.track=a.config.track=a.cup.track;
 const start=performance.now(),again=a.page==='race'||a.page==='results';
 if(a.mode!=='cup')keep(a);else keep({...a,config:{...a.config,track:a.backTrack}});
 sound.stopEngines();sound.song('');sound.pause(false);
 sound.preloadSong('music'+cfg.track);
 setPage('loading');await nextFrame();await nextFrame();
 if(id!==cancelLoad)return;
 try{
  const st=startGL();
  await Promise.all([art(cfg.track),typeReady,document.fonts.ready]);
  if(id!==cancelLoad)return;
  const config={...cfg,tape:cfg.mode==='solo'&&a.opts.ghost?tapeFor(cfg):null,seed:cfg.mode==='solo'?0:Math.floor(Math.random()*100000)};
  const race=new Race(config);a.tape=new Logbook(config);
  await st.raceMode(race);
  if(id!==cancelLoad)return;
  a.race=race;playTime=0;acc=0;finishWait=0;autoT=0;frames=0;real=0;
  resize();st.draw(0,a.opts);
  const pause=Math.max(0,(frozen?0:again?580:a.data.guided?1250:2450)-(performance.now()-start));
  await new Promise(res=>setTimeout(res,pause));
  if(id!==cancelLoad)return;
  setPage('race');sound.enginesFor(race);
  boot=performance.now();previous=boot;
  if(document.hidden)open('pause');
  drawGame();
 }catch(e){fail(e)}
}
function afterFinish(){
 if(a.page!=='race')return;
 const race=a.race;
 if(!a.tape?.results)a.tape?.end(race);
 race.classify();
 a.round=commit(a,race);sound.stopEngines();
 const win=race.order[0].human;
 setPage('results');
 if(finishWait<.1)sound.fanfare(win);if(a.round.unlocked.length)alertUser('新涂装 · '+a.round.unlocked.map(v=>v.name).join('、'));
}
async function review(){
 const id=++cancelLoad;
 setPage('review');sound.song('');
 const v=new Theatre(a.tape,stage,e=>sound.event(e));
 await stage.raceMode(v.g);if(id!==cancelLoad)return;
 a.review=v;resize();v.seek(0);v.draw(a.opts);
 refreshTape(a);sound.enginesFor(v.g);sound.song('music'+v.g.course.id);
 previous=performance.now();
}
function leaveFilm(){
 cancelLoad++;a.review=null;sound.stopEngines();setPage('results','review');
}
function playback(action){
 const v=a.review;if(!v)return;
 switch(action){
  case 'playback':v.play();break;
  case 'moment':v.next();break;
  case 'speed':v.speed=v.speed===1?.5:v.speed===.5?.25:v.speed===.25?2:1;break;
  case 'lens':v.lens=(v.lens+1)%lenses.length;break;
  case 'switchRacer':v.subject=(v.subject+1)%v.g.racers.length;break;
  case 'rewind':case 'forward':v.seek(v.time+(action==='forward'?3:-3));break;
  case 'cinema':v.hidden=!v.hidden;break;
 }
 if(v.hidden&&action!=='cinema'&&!v.playing)v.hidden=false;
 v.draw(a.opts);refreshTape(a);sound.pause(!v.playing);
}
function setTheme(next){
 const cfg=a.config;
 if(next===cfg.red)return;
 if(next){
  cfg.normalHull=cfg.hull;
  cfg.hull=cfg.specialHull??7;cfg.second=cfg.hull===8?9:8;
 }else{
  cfg.specialHull=cfg.hull;
  cfg.hull=cfg.normalHull??0;cfg.second=cfg.hull===1?2:1;
 }
 cfg.red=next;
 if(isLocked(fleet[cfg.hull],a.data))cfg.hull=next?7:0;
}
function act(action){
 if(!action)return;
 if(settingsAction(action))return;
 const v=document.activeElement;
 if(action==='accept'){
  a.keyboard=true;activate();
  const el=scope().contains(v)&&v.matches('button,summary')?v:first();
  el?.click();return;
 }
 if(action.startsWith('nav-')){
  a.keyboard=true;navigate(action.slice(4));sound.click('move');return;
 }
 if(action==='audio'){change('muted',!a.opts.muted);if(!a.opts.muted)sound.click();return}
 if(action==='full'){
  const current=!!document.fullscreenElement;
  const p=current?document.exitFullscreen():document.documentElement.requestFullscreen?.();
  p?.catch(()=>alertUser('此窗口不支持全屏'));return;
 }
 if(action==='fps'){change('fps',!a.opts.fps);return}
 if(action==='camera'){
  change('camera',(a.opts.camera+1)%3);
  if(a.page==='race')alertUser('视角 · '+camNames[a.opts.camera]);return;
 }
 if(action==='back'){sound.click('back');back();return}
 if(a.page==='review'){playback(action);return}
 if(action==='review'&&a.page==='results'){review().catch(fail);return}
 if(a.page==='loading')return;
 if(['help','settings','credits','pause','exit','world','manual'].includes(action)){open(action);sound.click('ok');return}
 if(action==='theme'){
  if(a.page!=='home'||a.modal)return;
  setTheme(!a.config.red);keep(a);render();sound.event({k:'theme',id:0});return;
 }
 if(action.startsWith('world:')){
  const [,key,x]=action.split(':'),v=x==='true'?true:x==='false'?false:Number(x);
  if(key==='red')setTheme(v);else a.config[key]=v;
  keep(a);render(action,false);$('overlay').querySelector('.dialog')?.classList.remove('pop');
  sound.click('move');return;
 }
 if(action.startsWith('opt:')){
  const [,k,val]=action.split(':');
  const target=val==='true'?true:val==='false'?false:Number(val);
  change(k,target);sound.click('move');return;
 }
 if(action.startsWith('trackSong-')){
  a.musicPick=Number(action.split('-')[1]);sound.song(a.musicPick?'music'+(a.musicPick-1):'menu');
  scope().querySelectorAll('.song').forEach(b=>b.classList.toggle('sel',b.dataset.act===action));return;
 }
 sound.click('ok');
 if(action.startsWith('mode-')){setup(action.split('-')[1]);return}
 if(action.startsWith('route-')){switchRoute(Number(action.split('-')[1]));return}
 if(action.startsWith('book-')){a.config.track=Number(action.split('-')[1]);setup('quick');return}
 if(action.startsWith('peek-')){peek(Number(action.split('-')[1]));return}
 switch(action){
  case 'go':case 'retry':begin();break;
  case 'setup':setup();break;
  case 'hangar':case 'hangar2':hangar(action==='hangar2'?1:0);break;
  case 'equip':{
   if(isLocked(fleet[a.preview],a.data))return;
   const one=a.pilot?'second':'hull',two=a.pilot?'hull':'second';
   if(a.config[two]===a.preview)a.config[two]=a.config[one];
   a.config[one]=a.preview;keep(a);setPage(a.from,'go');break;
  }
  case 'mirror':a.config.mirror=!a.config.mirror;render('mirror',false);break;
  case 'ghost':change('ghost',!a.opts.ghost);break;
  case 'level':a.config.difficulty=(a.config.difficulty+1)%3;render('level',false);break;
  case 'log':setPage('log');break;
  case 'resume':modal('');break;
  case 'home':if(a.mode==='cup'&&a.page!=='cupEnd'&&a.cup?.history.length)open('exit');else home();break;
  case 'leave':home();break;
  case 'advance':a.cup.track++;begin();break;
  case 'podium':setPage('cupEnd');sound.fanfare(a.cup.order[0].id===0);break;
 }
}
document.addEventListener('click',e=>{
 if(a.page==='review'&&e.target.closest('.review')&&!e.target.closest('button,input,.replaybar')){
  playback('cinema');return;
 }
 const b=e.target.closest('button[data-act]');
 if(b&&!b.disabled){activate();act(b.dataset.act)}
 if(e.target===$('overlay'))back();
});
document.addEventListener('input',e=>{
 if(e.target.id==='film'&&a.review){
  a.review.seek(+e.target.value);a.review.draw(a.opts);refreshTape(a);previous=performance.now();return;
 }
 const k=e.target.dataset.slider;if(!k)return;
 const n=+e.target.value;a.opts[k]=n;
 e.target.nextElementSibling.textContent=n;
 sound.sync();keep(a);
});
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled||e.pointerType==='touch'||b.contains(e.relatedTarget))return;
 if(a.page==='race'&&!a.modal)return;
 a.keyboard=false;
 const prior=scope().querySelector('.keyhigh');prior?.classList.remove('keyhigh');
 if(b.matches('.homeChoice'))focusItem(b);
 if(a.audioReady&&performance.now()-lockHover>80){sound.click('move');lockHover=performance.now()}
});
let lockHover=0;
document.addEventListener('focusin',e=>{
 const b=e.target.closest('.homeChoice');
 if(b&&a.keyboard&&!a.modal){
  $('view').querySelectorAll('.homeChoice').forEach(o=>o.classList.toggle('picked',o===b));
  a.mode=b.dataset.act.split('-')[1];
 }
});
document.addEventListener('pointerdown',e=>{
 a.keyboard=false;
 const el=e.target.closest('.modelZone');
 if(el){el.setPointerCapture(e.pointerId);a.drag={x:e.clientX,id:e.pointerId};a.spinV=0}
});
document.addEventListener('pointermove',e=>{
 if(a.drag?.id!==e.pointerId)return;
 const d=(e.clientX-a.drag.x)*6.3/a.w;a.spin-=d;a.spinV=-d;a.drag.x=e.clientX;
});
for(const k of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(k,e=>{if(a.drag?.id===e.pointerId)a.drag=null});
function pauseOnBlur(){
 controls.clear();
 if(a.page==='review'&&a.review?.playing)playback('playback');
 if(a.page==='race'&&!a.modal&&!a.race?.finished&&!frozen)open('pause');
}
window.addEventListener('blur',pauseOnBlur);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pauseOnBlur();sound.sleep(document.hidden);previous=performance.now();
});
document.addEventListener('fullscreenchange',()=>{
 resize();if(!['race','loading','review'].includes(a.page)&&!a.modal)render(undefined,false);
});
function events(){
 const sim=a.race;
 for(const e of sim.events){
  a.tape?.mark(sim.t,e);
  const r=sim.racers[e.id];
  if(['ring','bump','stamp','ready','item','shortcut','block'].includes(e.k))stage.fx.burst(r,e.k);
  if(e.k==='count'&&e.info===0)sound.song('music'+a.config.track);
  if(!frozen){sound.event(e);controls.feedback(e)}
 }
 sim.events.length=0;
}
function tick(input){
 const sim=a.race;
 a.tape?.push(input);
 sim.step(input);playTime+=STEP;
 if(sim.ticks%4===0)stage.fx.record();
 if(sim.events.length)events();
}
function drawGame(){
 stage.draw(playTime,a.opts);hud.draw(a.race,stage,a.opts,playTime,a.touch,controls.padActive);needsPaint=false;
 if(a.touch&&a.race.items&&!a.race.duo){
  const button=document.querySelector('#touches .item'),item=a.race.humans[0].item;
  if(button&&button.dataset.cargo!==String(item)){
   button.classList.toggle('ready',!!item);
   button.dataset.cargo=String(item);
  }
 }
 if(a.touch&&!a.race.duo){
  const r=a.race.humans[0],pad=$('touches');
  if(pad){
   const tag=r.triple>0?'burst':r.jet?'on':'idle';
   if(pad.dataset.jet!==tag)pad.dataset.jet=tag;
   const slide=r.drift>=.69?'hot':r.drift>=.285?'ready':'idle';
   pad.classList.toggle('hop-cooling',r.hopCool>0);
   pad.classList.toggle('in-hop',r.hopping);
   if(pad.dataset.bank!==slide)pad.dataset.bank=slide;
  }
 }
}
function performanceMeter(dt){
 real+=dt;frames++;
 if(real<.87)return;
 a.fps=Math.round(frames/real);real=0;frames=0;
 const info=$('perf');info.hidden=!a.opts.fps;
 if(a.opts.fps)info.textContent=a.fps+' FPS　'+['流畅','均衡','精细'][quality()]+'　'+stage.w+' × '+stage.h;
 if(a.opts.quality!==-1)return;
 autoT++;
 if(a.fps<(a.auto===2?52:38)&&autoT>=2){
  if(a.auto>0){a.auto--;a.scale=1}
  else if(a.scale>.55)a.scale=Math.max(.55,a.scale-.14);
  else return;
  resize();autoT=0;
 }else if(a.fps>=58&&autoT>7&&!a.soft){
  if(a.scale<1)a.scale=Math.min(1,a.scale+.12);
  else if(a.auto<1)a.auto++;
  else return;
  resize();autoT=0;
 }
}
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden)return;
 const dt=clamp((now-previous)/1000,0,.25);
 previous=now;a.uiTime+=dt;
 controls.poll();
 if(a.page==='review'&&a.review){
  const v=a.review;
  if(v.playing&&!frozen){
   v.seek(v.time+dt*v.speed,true);
   sound.motor(v.g);
   if(!v.playing){sound.pause(true);v.hidden=false}
  }
  if(needsPaint||v.playing&&!frozen||v.lastTime!==v.time){
   v.draw(a.opts);hud.film(v.g,a.opts);refreshTape(a);v.lastTime=v.time;needsPaint=false;
  }
  return;
 }
 if(a.page==='hangar'&&stage?.preview&&!a.modal&&now-lastDraw>30){
  lastDraw=now;
  if(!a.drag){a.spin+=a.spinV;a.spinV*=.85}
  stage.show($('gl').clientWidth,$('gl').clientHeight,a.uiTime,a.spin);
 }
 const race=a.race;
 if(a.page!=='race'||!race){
  $('perf').hidden=true;return;
 }
 if(a.modal||frozen){
  if(needsPaint)drawGame();return;
 }
 if(boot&&now-boot>950)performanceMeter(dt);
 if(!race.finished){
  acc+=dt;
  while(acc+1e-8>=STEP&&!race.finished){tick(controls.sample(race.duo));acc-=STEP}
  sound.motor(race);drawGame();
 }else{
  if(!finishWait){a.tape?.end(race);sound.fanfare(race.order[0].human);release=false}
  finishWait+=dt;acc+=dt;
  while(acc+1e-8>=STEP){race.coast();playTime+=STEP;acc-=STEP;if(race.ticks++%4===0)stage.fx.record()}
  race.events.length=0;sound.motor(race);
  // A fresh press skips ahead. Holding boost across the line does not.
  const press=controls.sample(race.duo).slice(0,race.humans.length).some(c=>c.gas);
  if(!press)release=true;
  if(finishWait>3.3||release&&press&&finishWait>.7)afterFinish();else drawGame();
 }
}
if(DEBUG_BUILD)window.__wing={
 state:a,get stage(){return stage},sound,controls,act,render,resize,
 freeze(flag=true){frozen=flag;previous=performance.now()},
 go:begin,
 finish:afterFinish,
 advance(n,arr,draw=true){
  for(let j=0;j<n&&!a.race.finished;j++)tick(typeof arr==='function'?arr(a.race,j):arr||[]);
  if(draw)drawGame();
 },draw:drawGame
};
render();
if('requestIdleCallback'in window)window.requestIdleCallback(()=>art(0).catch(()=>{}),{timeout:1300});
requestAnimationFrame(loop);
