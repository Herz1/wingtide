import {icon} from './artwork.mjs';
import {profiles} from './skid.mjs';
import {actions,actionNames,common,padActions,keyName,padNames,shapeKey} from './bindings.mjs';
const btn=(cmd,txt,cls='',attrs='')=>'<button type="button" data-act="'+cmd+'" class="'+cls+'" '+attrs+'>'+txt+'</button>';
const modeBtn=(cmd,txt,state)=>btn(cmd,txt,state?'active':'','aria-pressed="'+state+'"');
const info={left:['left','左'],right:['right','右'],brake:['stop','刹车'],drift:['restart','漂移'],jump:['jump','跃浪'],hop:['arrow','短跳'],boost:['boost','推进'],item:['star','道具']};
export function stickButtons(a,editing=false){
 return actions.filter(k=>editing||k!=='item'||a.race.items).map(k=>{
  const [symbol,name]=info[k];
  return '<button type="button" class="tap '+k+'" '+(editing?'data-editpad':'data-pad')+'="'+k+'" aria-label="'+(editing?'拖动':'')+name+'">'+icon(symbol)+'<small>'+name+'</small></button>';
 }).join('');
}
const slider=(name,key,n,min,max)=>'<div class="optionrow"><label for="drag-'+key+'">'+name+'</label><input type="range" data-fine="'+key+'" id="drag-'+key+'" min="'+min+'" max="'+max+'" value="'+n+'"><output>'+n+'%</output></div>';
export function mappingUI(a){
 const cfg=a.opts.controls,tab=a.tab||'keys',who=a.editPlayer||0;
 const nav=[['keys','键盘'],['pads','手柄'],['feel','手感'],['touch','触屏']].map(([k,v])=>modeBtn('tab:'+k,v,k===tab)).join('');
 const players=[0,1].map(i=>modeBtn('person:'+i,(i+1)+'P',i===who)).join('');
 const keys=(id,action)=>{
  const val=keyName(a.opts,id,action,tab==='pads');
  const focus=a.capture?.i===id&&a.capture?.action===action;
  return btn('bind:'+tab+':'+id+':'+action,focus?'按下新键':val,'mapKey'+(focus?' binding':''),'aria-label="'+(id===2?'通用':(id+1)+'P')+actionNames[action]+' '+val+'"');
 };
 const line=k=>'<div><strong>'+actionNames[k]+'</strong>'+keys(0,k)+keys(1,k)+'</div>';
 const title='<div class="mapHead"><b>动作</b><b>1P</b><b>2P</b></div>';
 let body='',hint='';
 if(tab==='keys'||tab==='pads'){
  const names=tab==='keys'?actions:padActions;
  const grid='<div class="mapgrid">'+title+names.map(line).join('')+'</div>';
  if(tab==='keys'){
   body=grid+'<details class="moreKeys" '+(a.moreKeys?'open':'')+'><summary>通用快捷键</summary><div class="globalKeys">'+common.map(k=>'<div>'+actionNames[k]+keys(2,k)+'</div>').join('')+'</div></details>';
   hint='点一个键位，再按新键。已占用的键会自动交换。Esc 取消。';
  }else{
   body=grid;
   hint='点一个键位后按手柄按钮，或在下方选择。左摇杆始终可以转向。';
   if(a.capture)body+='<div class="padChoices">'+padNames.map((v,i)=>btn('assign:pads:'+i,v,'smallbtn')).join('')+'</div>';
  }
 }else if(tab==='feel'){
  const t=cfg.tuning[who];
  body='<div class="tuneHead"><b>驾驶手感</b><div>'+players+'</div></div>'+
   '<div class="tuneModes">'+profiles.map((p,i)=>modeBtn('tuning:'+i,p.name,t.profile===i)).join('')+'</div>'+
   '<p class="tuneDesc">'+profiles[t.profile].tip+'</p>'+
   slider('转向灵敏度','sensitivity',t.sensitivity,65,135)+slider('摇杆死区','deadzone',t.deadzone,3,32)+
   '<div class="lessons"><p><b>反打喷射</b>　漂移蓄到黄色，短暂按反方向，再松漂移。</p><p><b>连续漂移</b>　出弯后接另一侧漂移，1.86 秒内再次松开。</p><p><b>跳漂</b>　黄条或橙条时按短跳，落水触发喷射。</p></div>';
  hint='灵敏度作用于键盘、手柄和触屏。死区可以过滤摇杆的轻微偏移。';
 }else{
  body='<div class="tuneHead"><b>触屏按钮</b><span>'+(shapeKey()==='wide'?'横屏':'竖屏')+'</span></div>'+
    slider('按钮尺寸','size',cfg.touch.size,70,130)+slider('不透明度','alpha',cfg.touch.alpha,35,100)+
    btn('layout',icon('gamepad')+'拖动排布','launch-layout')+
    '<p class="tuneDesc">横、竖屏位置分别保存。进入比赛时可在设置中选择触屏按键是否显示。</p>';
  hint='按住漂移按钮向左或向右滑即可单指转向，另一只手可以控制短跳和推进。';
 }
 if(a.capture)hint='正在修改 '+(a.capture.i===2?'通用':(a.capture.i+1)+'P')+' 的「'+actionNames[a.capture.action]+'」，按 Esc 取消';
 return '<nav class="mapTabs">'+nav+'</nav><div class="mapContent">'+body+'</div><p class="mapNote" role="status">'+(a.bindNotice||hint)+'</p><div class="more">'+btn('reset-map','恢复本页默认','smallbtn')+
 (a.capture?btn('cancel-bind','取消改键','smallbtn ok'):btn('back','完成','smallbtn ok','data-initial'))+'</div>';
}
export function touchEditor(a){
 return '<div class="layoutTools"><strong>拖动按钮</strong>'+btn('mirror-layout','左右互换','smallbtn')+btn('reset-layout','重置','smallbtn')+btn('close-layout','完成','smallbtn ok','data-initial')+'</div>'+
 '<div id="editorPads">'+stickButtons(a,true)+'</div><div class="padCaption">'+(a.editNotice||'横竖屏分别保存 · 松手生效')+'</div>';
}
export function raceKeyGuide(a){
 const name=(p,k)=>keyName(a.opts,p,k);
 const lines=[['转向','left','right'],['漂移','drift'],['刹车','brake'],['短跳','hop'],['跃浪 / 空翻','jump'],['推进','boost'],['道具','item']];
 return lines.map(([l,k,other])=>'<div><span>'+l+'</span>'+[0,1].map(i=>'<span>'+name(i,k)+(other?' '+name(i,other):'')+'</span>').join('')+'<span>'+(other?'左摇杆':keyName(a.opts,0,k,true))+'</span></div>').join('');
}
export function raceHints(a){
 const label=(i,k)=>'<kbd>'+keyName(a.opts,i,k)+'</kbd>';
 const p=i=>'<span><b>'+(i+1)+'P</b> '+[...['left','right','drift','hop','jump','boost','item']].map(k=>label(i,k)).join('')+'</span>';
 if(a.mode==='duo')return '<div class="control-legend pairLegend">'+p(0)+p(1)+'</div>';
 return '<div class="control-legend">'+['drift','hop','jump','boost','item'].map(k=>'<span>'+label(0,k)+actionNames[k].split(' /')[0]+'</span>').join('')+'</div>';
}
