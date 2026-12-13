import {layoutPads,defaultControls,shapeKey,actions,bind} from './bindings.mjs';
import {clamp} from './courses.mjs';
export function configure(a,{controls,showModal,focusItem,choose,keep,open,close,sound,saved}){
 const overlay=document.getElementById('overlay');
 let dragging=null;
 const cfg=()=>a.opts.controls;
 function redraw(focus,save=false){
  const offset=overlay.querySelector('.dialogBody')?.scrollTop??0;
  controls.clear();
  if(save){keep(a);if(!saved())a.bindNotice='本次生效，浏览器未允许保存。'}
  showModal(a);
  const b=overlay.querySelector('.dialogBody');
  if(b)b.scrollTop=offset;
  overlay.querySelector('.dialog')?.classList.remove('pop');
  if(focus)focusItem(choose(focus));
  layoutPads(document.getElementById('editorPads'),cfg().touch);
  layoutPads(document.getElementById('touches'),cfg().touch);
 }
 const resetCapture=()=>{a.capture=null;a.bindNotice=''};
 overlay.addEventListener('pointerdown',e=>{
  const node=e.target.closest('[data-editpad]');
  if(!node||a.modal!=='layout'||dragging)return;
  const b=node.getBoundingClientRect();
  dragging={pointer:e.pointerId,node,key:node.dataset.editpad,x:e.clientX-b.x-b.width/2,y:e.clientY-b.y-b.height/2};
  node.setPointerCapture(e.pointerId);e.preventDefault();
 });
 overlay.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerId!==dragging.pointer)return;
  const {x,y,node}=dragging,w=node.offsetWidth/2,h=node.offsetHeight/2;
  const pos=[clamp(e.clientX-x,w+4,innerWidth-w-4),clamp(e.clientY-y,h+4,innerHeight-h-5)];
  node.style.left=pos[0]-w+'px';node.style.top=pos[1]-h+'px';
  node.style.zIndex=2;
 });
 function drop(e){
  if(!dragging||e.pointerId!==dragging.pointer)return;
  const {node,key}=dragging;dragging=null;
  if(a.modal!=='layout'||!node.isConnected)return;
  const pos=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]};
  const [x,y,s]=pos(node),deck=cfg().touch[shapeKey()];
  const others=[...overlay.querySelectorAll('[data-editpad]')].filter(b=>b!==node);
  const conflict=others.find(other=>{
   const [dx,dy,w]=pos(other);
   return Math.hypot(x-dx,y-dy)<(w+s)*.42;
  });
  if(conflict||y<overlay.querySelector('.layoutTools').getBoundingClientRect().bottom+s*.5||x>innerWidth-88&&y<88){
   a.editNotice='与其他按钮重叠，已放回原位';
  }else{
   deck[key]=[x/innerWidth,y/innerHeight];a.editNotice='位置已保存';
  }
  redraw('',true);
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(k,drop);
 overlay.addEventListener('input',e=>{
  const key=e.target.dataset.fine;if(!key)return;
  const target=['size','alpha'].includes(key)?cfg().touch:cfg().tuning[a.editPlayer||0];
  target[key]=+e.target.value;
  e.target.nextElementSibling.textContent=target[key]+'%';
  keep(a);layoutPads(document.getElementById('touches'),cfg().touch);
 });
 overlay.addEventListener('toggle',e=>{if(e.target.classList.contains('moreKeys'))a.moreKeys=e.target.open},true);
 return action=>{
  const [cmd,k,id,which]=action.split(':');
  if(cmd==='controls'){
   resetCapture();a.tab='keys';a.editPlayer=0;a.moreKeys=false;
   open('controls');return true;
  }
  if(a.modal!=='controls'&&a.modal!=='layout')return false;
  if(cmd==='back'||cmd==='close-layout'){
   if(a.capture){resetCapture();redraw('tab:'+a.tab);return true}
   dragging=null;resetCapture();close();return true;
  }
  if(cmd==='cancel-bind'){resetCapture();redraw('tab:'+a.tab);return true}
  if(cmd==='assign'){
   const capture=a.capture;
   if(!capture)return true;
   if(k!==capture.device){a.bindNotice='请按手柄按钮，Esc 可取消';redraw('');return true}
   const v=k==='keys'?id:Number(id);
   const res=bind(cfg(),k,capture.i,capture.action,v);
   if(res.error){a.bindNotice=res.error;redraw('');return true}
   resetCapture();a.bindNotice=res.message;
   sound.click('ok');
   redraw('bind:'+k+':'+capture.i+':'+capture.action,true);
   return true;
  }
  if(cmd==='bind'){
   a.bindNotice='';a.capture={device:k,i:Number(id),action:which};
   if(a.capture.i===2)a.moreKeys=true;
   redraw(action);
   if(k==='pads')overlay.querySelector('.padChoices')?.scrollIntoView({block:'nearest'});
   return true;
  }
  if(cmd==='tab'||cmd==='person'||cmd==='tuning'){
   resetCapture();
   if(cmd==='tab')a.tab=k;
   if(cmd==='person')a.editPlayer=Number(k);
   if(cmd==='tuning')cfg().tuning[a.editPlayer||0].profile=Number(k);
   if(cmd==='tab')overlay.querySelector('.dialogBody').scrollTop=0;
   sound.click('move');redraw(action,cmd==='tuning');return true;
  }
  if(cmd==='reset-map'){
   const page=a.tab==='feel'?'tuning':a.tab;
   cfg()[page]=defaultControls()[page];resetCapture();a.bindNotice='已恢复本页默认值';
   redraw(action,true);return true;
  }
  if(cmd==='layout'){
   a.editNotice='';open('layout');layoutPads(document.getElementById('editorPads'),cfg().touch);return true;
  }
  if(cmd==='mirror-layout'||cmd==='reset-layout'){
   const deck=cfg().touch[shapeKey()]={};
   if(cmd==='mirror-layout')for(const el of overlay.querySelectorAll('[data-editpad]')){
    const b=el.getBoundingClientRect();
    deck[el.dataset.editpad]=[1-(b.x+b.width*.5)/innerWidth,(b.y+b.height*.5)/innerHeight];
   }
   a.editNotice=cmd==='mirror-layout'?'已左右互换':'已恢复默认位置';redraw(action,true);return true;
  }
  return false;
 };
}
