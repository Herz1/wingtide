import {clamp} from './courses.mjs';
import {defaults,actions,common} from './bindings.mjs';
const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const alternate={KeyQ:[0,'item'],Slash:[1,'item'],Numpad0:[1,'item'],NumpadEnter:[1,'boost'],Numpad1:[1,'hop'],Numpad2:[1,'drift']};
const empty=()=>({left:0,right:0,jump:false,boost:false,brake:false});
export class Input{
 constructor(a,cmd,gesture){
  this.a=a;this.cmd=cmd;this.gesture=gesture;
  this.keys=new Set();this.tap=new Map();this.jumps=[0,0];this.g=[];this.hold=[];this.sticks=[];
  this.output=[{},{}];this.lastPad=false;
  this.prevPad=[0,0];this.delay=0;
  this.items=[0,0];
  this.hops=[0,0];this.prevButton=[[],[]];this.padActive=[false,false];
  this.driftFinger=null;
  window.addEventListener('pointermove',e=>{
   const drag=this.driftFinger;
   if(!drag||drag.id!==e.pointerId)return;
   const slide=(e.clientX-drag.origin)/drag.span;
   drag.value=Math.abs(slide)<.17?0:Math.sign(slide)*clamp((Math.abs(slide)-.17)/.83);
  });
  this.boosts=[0,0];this.bankKeys=[0,0];
  window.addEventListener('keydown',e=>this.key(e,true));
  window.addEventListener('keyup',e=>this.key(e,false));
  window.addEventListener('pointerdown',e=>this.touch(e,true));
  window.addEventListener('pointerup',e=>this.touch(e,false));
  window.addEventListener('pointercancel',e=>this.touch(e,false));
  window.addEventListener('lostpointercapture',e=>this.touch(e,false));
  window.addEventListener('contextmenu',e=>{if(a.page==='race')e.preventDefault()});
 }
 clear(){
  this.keys.clear();this.tap.clear();this.jumps.fill(0);
  this.driftFinger=null;
  this.items.fill(0);
  this.hops.fill(0);
  this.boosts.fill(0);this.bankKeys.fill(0);
  document.querySelectorAll('[data-pad].pressed').forEach(el=>el.classList.remove('pressed'));
 }
 key(e,down){
  const k=e.code;
  if(!down){this.keys.delete(k);return}
  if(this.a.capture){
   e.preventDefault();
   if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)this.cmd(k==='Escape'?'cancel-bind':'assign:keys:'+k);
   return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(this.a.page==='review'){
   const action={KeyC:'lens',KeyH:'cinema',KeyM:'audio',KeyF:'full',Space:'playback',Enter:'playback',ArrowLeft:'rewind',ArrowRight:'forward',KeyV:'switchRacer',KeyB:'moment',Escape:'back'}[k];
   if(action){
    e.preventDefault();
    if(!e.repeat||action==='rewind'||action==='forward')this.cmd(action);
    return;
   }
  }
  const range=e.target.matches?.('input[type="range"]');
  if(range&&['ArrowRight','ArrowLeft','End','Home'].includes(k))return;
  if(!e.repeat)this.gesture();
  this.lastPad=false;
  if(k==='KeyT'&&this.a.page==='home'&&!this.a.modal){if(!e.repeat)this.cmd('theme');return}
  const cfg=this.a.opts.controls||defaults;
  if(k==='Escape'){
   if(!e.repeat)this.cmd('back');
   e.preventDefault();return;
  }
  const binding=common.find(action=>cfg.keys[2][action]===k);
  if(binding&&((this.a.page==='race'&&!this.a.modal)||(!this.a.modal&&['full','audio','fps'].includes(binding)&&!['Enter','Space',...arrows].includes(k)))){
   if(!e.repeat)this.cmd(binding);e.preventDefault();return;
  }
  if(this.a.page==='race'&&!this.a.modal){
   if(k==='Tab'){e.preventDefault();return}
   const i=cfg.keys.findIndex(map=>Object.values(map).includes(k));
   const slot=i===-1?alternate[k]:[i,actions.find(action=>cfg.keys[i][action]===k)];
   if(slot){
    const [p,action]=slot;
    if(!e.repeat){
     const edges={item:this.items,hop:this.hops,jump:this.jumps,boost:this.boosts,brake:this.bankKeys};
     if(edges[action])edges[action][p]=1;
     this.padActive[this.a.race?.duo?p:0]=false;
    }
    this.keys.add(k);e.preventDefault();
   }
   return;
  }
  if(this.a.page==='loading')return;
  if(k==='Tab'){this.a.keyboard=true;return}
  if(arrows.includes(k)){
   e.preventDefault();
   if(e.repeat&&performance.now()-this.delay<115)return;
   this.delay=performance.now();this.cmd('nav-'+k.substring(5));return;
  }
  if(k==='Enter'||k==='NumpadEnter'||k==='Space'){
   if(e.target.matches?.('summary'))return;
   e.preventDefault();if(!e.repeat)this.cmd('accept');
  }
 }
 touch(e,down){
  const a=this.a;
  if(down){
   this.lastPad=false;this.gesture();
   const el=e.target.closest('[data-pad]');if(!el||a.modal||a.page!=='race')return;
   el.setPointerCapture(e.pointerId);
   this.tap.set(e.pointerId,el.dataset.pad);el.classList.add('pressed');
   if(el.dataset.pad==='drift')this.driftFinger={id:e.pointerId,span:Math.max(34,el.clientWidth*.78),origin:e.clientX,value:0};
   this.padActive[0]=false;
   if(el.dataset.pad==='jump')this.jumps[0]=1;
   if(el.dataset.pad==='hop')this.hops[0]=1;
   if(el.dataset.pad==='item')this.items[0]=1;
   if(el.dataset.pad==='boost')this.boosts[0]=1;
   if(el.dataset.pad==='brake')this.bankKeys[0]=1;
   e.preventDefault();
  }else{
   const key=this.tap.get(e.pointerId);
   if(!key)return;this.tap.delete(e.pointerId);
   if(e.pointerId===this.driftFinger?.id)this.driftFinger=null;
   if(![...this.tap.values()].includes(key))document.querySelector('[data-pad="'+key+'"]')?.classList.remove('pressed');
  }
 }
 poll(){
  let g=[];
  try{g=[...(navigator.getGamepads?.()||[])].filter(v=>v?.connected&&v.buttons.length>=10)}catch{}
  this.g=g;
  for(let i=0;i<Math.min(2,g.length);i++){
   const p=g[i],b=j=>!!p.buttons[j]?.pressed,x=p.axes[0]||0,y=p.axes[1]||0;
   const menu=this.a.page!=='race'||this.a.modal;
   const trigger=j=>b(j)||(p.buttons[j]?.value??0)>.26;
   const cfg=this.a.opts.controls||defaults,bind=cfg.pads[i];
   const physical=p.buttons.map((v,j)=>j===6||j===7?trigger(j):b(j));
   const start=physical.findIndex((v,j)=>v&&!this.prevButton[i]?.[j]);
   this.prevButton[i]=physical;
   const held=key=>!!physical[bind[key]];
   const has=(index)=>Object.values(bind).includes(index);
   const current=menu?[b(0),b(1),b(9),b(12)||y<-.64,b(13)||y>.64,b(14)||x<-.64,b(15)||x>.64,b(3),b(5)||b(4)]:
    [held('jump'),false,held('pause'),false,false,held('left'),held('right'),held('camera'),held('item')||(!has(4)&&b(4)),held('boost')||(!has(1)&&b(1)),held('brake'),held('hop'),held('drift')];
   const id=n=>current[n]&&!this.prevPad[i]?.[n];
   if(this.a.capture){
    this.prevPad[i]=current;
    if(start>=0&&this.a.capture.device==='pads')this.cmd('assign:pads:'+start);
    continue;
   }
   if(current.some(v=>v)||Math.abs(x)>.25||b(7)){
    this.lastPad=true;
    this.padActive[i]=true;
    if(!this.a.audioReady)this.gesture();
   }
   if(this.a.page==='review'){
    if(id(0)||id(2))this.cmd('playback');
    if(id(1))this.cmd('back');
    if(id(7))this.cmd('lens');
    if(id(8))this.cmd('switchRacer');
    if(id(5))this.cmd('rewind');if(id(6))this.cmd('forward');
   }else if(menu&&this.a.page!=='loading'){
    if(id(0)||id(2))this.cmd('accept');
    else if(id(1))this.cmd('back');
    else for(let j=3;j<7;j++)if(id(j))this.cmd('nav-'+['Up','Down','Left','Right'][j-3]);
   }else if(!menu){
    if(id(2))this.cmd('pause');
    if(id(7))this.cmd('camera');
    if(id(0))this.jumps[i]=1;
    if(id(8))this.items[i]=1;
    if(id(9))this.boosts[i]=1;
    if(id(10))this.bankKeys[i]=1;
    if(id(11))this.hops[i]=1;
   }
   this.prevPad[i]=current;
   if(!this.sticks[i])this.sticks[i]=empty();
   const dead=cfg.tuning[i].deadzone*.01,stick=clamp((Math.abs(x)-dead)/(.985-dead));
   this.sticks[i].steer=held('left')?-1:held('right')?1:Math.sign(x)*stick*(.77+.23*stick);
   this.sticks[i].brake=current[10];this.sticks[i].boost=current[9];this.sticks[i].drift=current[12];
  }
  for(let i=g.length;i<2;i++)this.padActive[i]=false;
 }
 feedback(e){
  if(!this.a.opts.rumble||!this.padActive[e.id]||this.a.modal||this.a.page!=='race')return;
  const actuator=this.g[e.id]?.vibrationActuator;
  if(!actuator?.playEffect)return;
  const pulse=e.k==='ring'?(e.info===3?[148,.43,.81]:e.info===2?[68,.18,.52]:[54,.12,.29]):
   e.k==='jet'?[104,.33,.59]:e.k==='bank'?[37,.06,.37]:e.k==='slide'?[94,.29,.66]:
   e.k==='hop'?[44,.08,.24]:e.k==='hopland'?[68,.26,.19]:e.k==='counter'?[49,.16,.49]:
   e.k==='land'?[105,.41,.29]:e.k==='bump'?[158,.56,.27]:e.k==='item'&&e.info===5?[191,.49,.65]:null;
  if(!pulse)return;
  try{
   const [duration,strongMagnitude,weakMagnitude]=pulse;
   const playing=actuator.playEffect('dual-rumble',{duration,startDelay:0,strongMagnitude,weakMagnitude});
   playing?.catch(()=>{});
  }catch{}
 }
 sample(duo){
  const one=this.keys;
  const cfg=this.a.opts.controls||defaults;
  const touched=k=>{for(const q of this.tap.values())if(k===q)return true;return false};
  for(let i=0;i<(duo?2:1);i++){
   const on=k=>one.has(cfg.keys[i][k])||!duo&&(one.has(cfg.keys[1][k])||touched(k));
   const pad=this.g[i]?this.sticks[i]:null;
   const value=this.output[i];
   const tune=cfg.tuning[i];
   value.profile=tune.profile;
   value.sensitivity=tune.sensitivity;
   const slide=!duo&&this.driftFinger?.value||0;
   value.steer=Math.fround(slide||clamp(Number(on('right'))-Number(on('left'))+(pad?.steer||0),-1,1));
   value.drift=!!(on('drift')||pad?.drift||((!duo||i===1)&&one.has('Numpad2')&&!cfg.keys.some(m=>Object.values(m).includes('Numpad2'))));
   value.hop=!!(this.hops[i]||!duo&&this.hops[1]);
   value.brake=!!(on('brake')||pad?.brake||this.bankKeys[i]||!duo&&this.bankKeys[1]);
   value.gas=!!(on('boost')||pad?.boost||this.boosts[i]||!duo&&this.boosts[1]||((!duo||i===1)&&one.has('NumpadEnter')&&!cfg.keys.some(m=>Object.values(m).includes('NumpadEnter'))));
   value.jump=!!(this.jumps[i]||!duo&&this.jumps[1]);
   value.item=!!(this.items[i]||!duo&&this.items[1]);
  }
  this.jumps.fill(0);this.hops.fill(0);this.items.fill(0);this.boosts.fill(0);this.bankKeys.fill(0);return this.output;
 }
}
