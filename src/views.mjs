import {icon,titleArt,badges,stamp} from './artwork.mjs';
import {tracks,fleet,pad,distStr,timeStr,HEX,Course} from './courses.mjs';
import {levels,modes,modeIcon,sumBadges,pb,count,medal,medalTimes,saved,isLocked,availableShips} from './data.mjs';
import {skies,weatherNames,kits,nameKit} from './tide.mjs';
import {symbol,itemMark,crests} from './livery.mjs';
import {scoreTable} from './sim.mjs';
import {camNames} from './renderer.mjs';
import {lenses} from './replay.mjs';
import {mappingUI,touchEditor,raceKeyGuide,raceHints,stickButtons} from './control-view.mjs';
import {keyName} from './bindings.mjs';
const $=id=>document.getElementById(id);
const pri='data-initial';
export const button=(act,content,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+content+'</button>';
const ic=(act,id,name,cls='',attrs='')=>button(act,icon(id),'square '+cls,'aria-label="'+name+'" title="'+name+'" '+attrs);
const key=k=>'<kbd>'+k+'</kbd>';
const smart=(name,k)=>'<em>'+name+'</em>'+key(k);
const first=()=>'<span class="checker"></span>';
const pic=(id,alt='')=>'<img draggable="false" alt="'+alt+'" src="'+window.MEDIA['card'+id]+'"/>';
const side=(action,name,cls='',attrs='')=>button(action,'<span>'+name+'</span>'+icon('speed'),'rush '+cls,attrs);
function utilities(a,all=true){
 const mute=a.opts.muted,fs=!!document.fullscreenElement;
 return '<div class="utility">'+ic('audio',mute?'mute':'audio',mute?'打开声音 (M)':'静音 (M)')+
 (all?ic('settings','setup','设置'):'')+(document.fullscreenEnabled?ic('full',fs?'exitfull':'full',fs?'退出全屏 (F)':'全屏 (F)'):'')+'</div>';
}
const pageHead=name=>'<div class="pagehead">'+ic('back','back','返回 (Esc)')+'<h1>'+name+'</h1></div>';
const modeNames=[['quick','单场竞速'],['cup','巡回杯赛'],['solo','计时挑战'],['duo','双人分屏']];
const BGM=['Handler','Speed King','Desert journey','レーススタート！','Hallucination'];
function feature(a){
 const red=a.config.red;
 return button('theme','<img alt="" src="'+window.MEDIA[red?'hero':'alarm']+'"/><span class="ftCopy"><b>'+(red?'夏日海岸':'EVA 灵感涂装')+'</b><small>'+(red?'返回原版海域':'赤潮警报 · 非官方')+'</small></span><span class="hotkey">T</span>','special','title="切换主题 (T)"');
}
const charts={};
function routeChart(id,mirror){
 const key=id+'-'+mirror;
 if(charts[key])return charts[key];
 const c=new Course(id,mirror),p=[];
 for(let i=0;i<=180;i++)p.push(c.at(c.length*i/180));
 const dx=p[180].x,dz=p[180].z,base=Math.hypot(dx,dz);
 const toXY=v=>[16+(dx*v.x+dz*v.z)/(base*base)*364,(-dz*v.x+dx*v.z)/base];
 const points=p.map(toXY),y=points.map(q=>q[1]),mn=Math.min(...y),mx=Math.max(...y);
 const pt=v=>{const [x,a]=toXY(v);return x.toFixed(1)+','+(59+(a-(mn+mx)*.5)*Math.min(.176,86/(mx-mn))).toFixed(1)};
 const line=p.map(pt).join(' ');
 const cuts=c.forks.map(f=>'<polyline points="'+Array.from({length:25},(_,j)=>{const s=f.a+(f.b-f.a)*j/24;return pt(c.at(s,f.lane(s).alt*2.18*Math.sin(Math.PI*j/24)))}).join(' ')+'" stroke="#d4ff46" stroke-width="3.4"/>').join('');
 return charts[key]='<div class="chart"><svg viewBox="0 0 400 122" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline stroke="#08172caa" stroke-width="9" points="'+line+'"/><polyline stroke="white" stroke-width="4.2" points="'+line+'"/>'+cuts+'<circle cx="16" cy="'+pt(p[0]).split(',')[1]+'" r="6.4" fill="#ff5633" stroke="white" stroke-width="3"/><g transform="translate(380 '+pt(p[180]).split(',')[1]+')"><path stroke="white" stroke-width="2" d="M0 2V-17"/><path fill="#fff" d="M0-17H16V-5H0Z"/><path fill="#002441" d="M0-17h4v4H0zm8 0h4v4H8zm-4 4h4v4H4zm8 0h4v4h-4zM0-9h4v4H0zm8 0h4v4H8z"/></g></svg></div>';
}
function home(a){
 const total=sumBadges(a.data);
 const red=a.config.red;
 const nav=modeNames.map(([k,s])=>button('mode-'+k,icon(modeIcon[k])+'<span>'+s+'</span>'+icon('right','end'),'homeChoice'+(a.mode===k?' picked':''),k===a.mode?pri:'')).join('');
 return `<section class="home appear">
 <div class="cover-sheen"></div>
 <div class="crest">${red?'<div class="redmark"><small>WINGTIDE <i>／</i> 08</small><h1>浪尖飞行社</h1><strong>赤潮警报</strong><em>EVA 灵感涂装 · 非官方</em></div>':titleArt()}</div>
 <nav class="homeNav" aria-label="选择比赛">${nav}</nav>
 ${utilities(a)}
 ${feature(a)}
 <div class="foot-left">${button('help',icon('gamepad')+'操作指南','flat')}
 ${button('log',icon('chart')+'飞行日志 <b>'+total+'/12</b>','flat')}</div>
 <div class="radio">${button('hangar',icon('helm')+'<i>艇库　'+fleet[a.config.hull].no+'</i><strong>'+fleet[a.config.hull].name+'</strong>'+icon('right'),'ship-tag','title="查看赛艇"')}</div>
 <span class="glint s1"></span><span class="glint s2"></span><span class="glint s3"></span>
 </section>`;
}
const strips=(n,max=4)=>'<span class="strips">'+Array.from({length:max},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</span>';
function stages(a){
 const cup=a.mode==='cup',duo=a.mode==='duo',solo=a.mode==='solo',j=a.config.track,t=tracks[j],record=pb(a);
 let routes=tracks.map((c,i)=>{
  const act=button('route-'+i,'<span class="route-no">'+pad(i+1)+'</span><span class="route-data"><strong>'+c.name+'</strong><small>'+distStr(c.length)+'</small></span>'+badges(a.data.stamps[i]),'route'+(j===i?' chosen':''),cup?'disabled':('aria-pressed="'+(i===j)+'"'));
  return act;
 }).join('');
 const ship=(id,h)=>button('hangar'+(id?'2':''),'<span class="vessel-sample" style="--body:'+HEX(fleet[h].base)+';--hue:'+HEX(fleet[h].paint)+'">'+fleet[h].no+'</span><span><small>'+(duo?(id?'2P':'1P')+' · ':'')+'赛艇</small><strong>'+fleet[h].name+'</strong></span>'+icon('right'),'config-boat config-opt');
 const variant=button('mirror',icon('mirror')+'<span><small>航道</small><strong>'+(a.config.mirror?'镜像':'正向')+'</strong></span>','config-opt flip'+(a.config.mirror?' active':''));
 const diff=solo?button('ghost',icon('solo')+'<span><small>影子艇</small><strong>'+(a.opts.ghost?'开启':'关闭')+'</strong></span>','config-opt'):
 button('level','<span><small>对手</small><strong>'+levels[a.config.difficulty]+'</strong></span>'+icon('right'),'config-opt level','title="切换对手难度"');
 const foot=duo?[0,1].map(i=>(i+1)+'P　漂移 '+keyName(a.opts,i,'drift')+'　短跳 '+keyName(a.opts,i,'hop')+'　推进 '+keyName(a.opts,i,'boost')).join('　　 '):cup?'全 4 站累计积分，积分相同则总用时短者胜。':solo?'单人计时 · 固定障碍节奏，不投放道具箱。':'6 艘赛艇，率先冲线夺冠。';
 const skiesNow=a.config.clock?skies[a.config.clock]:a.config.red?'赤潮':t.condition;
 const env=button('world',symbol(a.config.red?'atom-2':'cloud')+'<span><small>海况与规则</small><strong>'+skiesNow+' · '+weatherNames[a.config.weather]+'</strong></span>'+icon('right'),'config-opt sea-opt');
 return `<section class="lobby appear" style="--accent:${t.accent}">
  <div class="print"></div>${pageHead(modes[a.mode])}${utilities(a)}
  <div class="ticket">
    <h2>${cup?'赛程':'选择航线'}<b>${cup?'4 站':'0'+(j+1)+' / 04'}</b></h2>
    <nav class="routes">${routes}</nav>
  </div>
  ${routeChart(j,a.config.mirror)}
  <div class="courseTitle">
   <div class="chips">${a.config.red?'赤潮海域':t.region}<i></i>${distStr(t.length)}<i></i>弯道 ${strips(t.level)}${a.config.mirror?'<i></i>镜像':''}</div>
   <h2>${t.name}</h2><div class="track-en">${t.en}</div>
   <div class="best">${icon(solo?'medal':'solo')}${solo?'金牌 '+timeStr(medalTimes(t)[0],true)+'　':'快赛 '}${duo?'分屏同场':'最佳 '+timeStr(record?.time,true)}</div>
  </div>
  <div class="bar-floor"><div class="options ${duo?'two':''}">${ship(0,a.config.hull)}${duo?ship(1,a.config.second):''}${diff}${duo?'':variant}${env}</div>
  ${side('go',cup?'首站出发':'出发','go',pri)}
  <div class="lobby-note">${foot}</div></div>
 </section>`;
}
const statsLabel=['极速','加速','转向'];
function hangar(a){
 const h=fleet[a.preview],base=fleet[h.type],unlock=isLocked(h,a.data);
 const nav=availableShips(a.config.red).map(i=>fleet[i]).map(f=>{const i=fleet.indexOf(f);return button('peek-'+i,'<span class="paint" style="--body:'+HEX(f.base)+';--hue:'+HEX(f.paint)+'"><b>'+f.no+'</b></span>'+(isLocked(f,a.data)?icon('lock'):''),
  'tile'+(i===a.preview?' current':''),'aria-label="'+f.name+'" aria-pressed="'+(i===a.preview)+'"')}).join('');
 return `<section class="hangar appear">
   <div class="print"></div>${pageHead(a.mode==='duo'&&a.from!=='home'?(a.pilot?'2P 选艇':'1P 选艇'):'艇库')}${utilities(a)}
   <div class="spotlight"><span>${h.no}</span></div>
   <div class="modelZone" aria-label="拖动旋转赛艇"><small>拖动旋转</small></div>
   <div class="shipInfo">
    <div class="chips">${symbol(crests[a.preview])} ${base.style} ${h.need||h.alarm?'　'+base.name+' 涂装':''}</div>
    <h2 class="${h.name.length>3?'sm':''}">${h.name}</h2><div class="track-en">${h.en}</div>
    <p>${base.spec}</p>
    <ul>${base.stats.map((n,i)=>'<li><span>'+statsLabel[i]+'</span><i><em style="width:'+n+'%"></em></i></li>').join('')}</ul>
   </div>
   <div class="bar-floor"><nav class="paints">${nav}</nav>
    ${unlock?'<div class="locked">'+icon('lock')+(h.secret?'隐藏涂装':'集齐 '+h.need+' 枚徽章')+'</div>':side('equip','选用','go',pri)}
    <div class="lobby-note">${h.secret&&!a.data.secret?'在赤潮警报中，同一局驶入近路并使用机甲。':icon('wing')+' 已收集 '+sumBadges(a.data)+' / 12 枚海鸥徽章'}</div>
   </div>
 </section>`;
}
function recordBook(a){
 const d=a.data,stamps=sumBadges(d);
 const target=fleet.find(f=>f.need>stamps);
 const pairs=[['完赛',d.runs],['夺冠',d.won],['最长连穿',d.bestCombo],['空翻',d.flips],['极速',d.top+' <small>km/h</small>']];
 const cards=tracks.map(t=>{
  const k=d.courses[t.id],record=Object.entries(k).filter(([name])=>/^t(w\d+)?$/.test(name)).map(x=>x[1]).sort((a,b)=>a.time-b.time)[0],med=medal(t,record?.time??Infinity);
  return button('book-'+t.id,pic(t.id)+'<div class="printFill"></div><strong>'+t.name+'</strong>'+badges(d.stamps[t.id])+'<div class="stamp-record">'+icon('flag')+(k.rank?'第 '+k.rank+' 名':'未参赛')+'<br>'+icon('solo')+timeStr(record?.time,true)+(med>=0?'<b>'+['金','银','铜'][med]+'</b>':'')+'</div>','postal','aria-label="前往'+t.name+'"');
 }).join('');
 return `<section class="journal appear">
   ${pageHead('飞行日志')}${utilities(a)}
   <div class="journal-body">
    <div class="metrics">${pairs.map(([k,n])=>'<div><strong>'+n+'</strong><small>'+k+'</small></div>').join('')}</div>
    <div class="stampsTitle">${stamp()} 海鸥徽章 <b>${stamps} / 12</b>　发现近路 <b>${d.routes.reduce((s,n)=>s+count(n),0)} / 12</b><span>${target?'再收集 '+(target.need-stamps)+' 枚解锁「'+target.name+'」':d.secret?'全部涂装已解锁':'夏日涂装已集齐'}</span></div>
    <div class="posts">${cards}</div>
    <div class="medals">${icon('cup')}杯赛最佳　${d.cups.map((n,i)=>'<span>'+levels[i]+'　'+(n?'第 '+n+' 名':'—')+'</span>').join('')}</div>
   </div>
   <div class="foot-left">${button('credits',icon('info')+'制作信息','flat')} <span class="localnote">${saved()?'本机记录 · 计时显示正向成绩':'当前浏览器未能保存进度'}</span></div>
   <div class="radio">${button('hangar',icon('helm')+'艇库'+icon('right'),'flat',pri)}</div>
 </section>`;
}
function loading(a){
 const t=tracks[a.config.track],cup=a.mode==='cup';
 const tip=a.config.red&&a.mode!=='solo'&&a.config.items?'驶入绿色近路，打开紫色补给箱。试试把引擎变成双翼。':['绿色门架是近路。穿过金环补充能量，连穿三环自动加速。','绕过漩涡中心，擦过白色外圈可以加速。','跟上带翼蓝环的气流，飞过浮箱和鲨鱼。','穿过水闸的开口，或是提前跃起。'][t.id];
 return `<section class="loading">
  <div class="loadingbox">
   <div class="chips">${modes[a.mode]}${cup?'　第 '+(t.id+1)+' 站':''}　 /　${distStr(t.length)}</div>
   <h1>${t.name}</h1>
   <p>${tip}</p>
   <div class="loadline"><i></i></div>
   ${a.touch&&a.mode!=='duo'?'<small>左手转向漂移，右手短跳、跃浪和推进。</small>':raceHints(a)}
  </div></section>`;
}
function raceScreen(a){
 return '<section class="racing">'+ic('pause','pause','暂停 (Esc)','in-pause')+'<div id="touches" '+(a.touch&&a.mode!=='duo'?'':'hidden')+'>'+stickButtons(a)+'</div></section>';
}
function result(a){
 const c=a.race.course,r=a.race.humans[0],h=a.race.humans;
 const {solo,duo}=a.race,cup=a.mode==='cup',summary=a.page==='cupEnd',last=c.id===3;
 const rank=summary?a.cup.order.indexOf(r)+1:r.rank;
 const pilot=duo&&h[1].rank<rank?h[1]:r;
 const medalNo=medal(c,r.finish);
 const heading=summary?(rank===1?'总冠军':'总第 '+rank+' 名'):solo?(medalNo>=0?['金牌','银牌','铜牌'][medalNo]:'抵达终点'):duo?pilot.name+' 胜出':rank===1?'冠军！':'第 '+rank+' 名';
 const {unlocked,newStamps,best,old}=a.round;
 const lineup=summary?a.cup.order:a.race.order;
 const list=lineup.map((s,i)=>{
  const f=fleet[s.hull];
  return '<div class="finishrow'+(s.human?' me'+s.id:'')+'"><b>'+pad(i+1)+'</b><i style="--body:'+HEX(f.base)+';--hue:'+HEX(f.paint)+'">'+f.no+'</i><strong>'+s.name+'</strong><span>'+timeStr(summary?a.cup.times[s.id]:s.finish)+'</span>'+(cup?'<em>'+(summary?a.cup.total[s.id]:'+'+scoreTable[i])+'</em>':'')+'</div>';
 }).join('');
 const versus=old?(r.finish<old.time?'−':'+')+Math.abs(r.finish-old.time).toFixed(3)+' 秒':'首次完成';
 const score=summary?a.cup.total[0]+' 分':timeStr(pilot.finish);
 const st=pilot.stats;
 const album=unlocked.length?'解锁「'+unlocked[0].name+'」':newStamps?'获得 '+count(newStamps)+' 枚新徽章':'海鸥徽章';
 const table=solo?'<div class="clockboard">'+medalTimes(c).map((n,i)=>'<div class="finishrow'+(medalNo===i?' me0':'')+'">'+icon('medal')+'<strong>'+['金牌','银牌','铜牌'][i]+'</strong><span>'+timeStr(n)+'</span>'+(n>=r.finish?icon('check'):'')+'</div>').join('')+'<p>个人最佳　'+timeStr(pb(a)?.time)+'</p></div>':list;
 const next=summary?'home':cup?last?'podium':'advance':'retry';
 return `<section class="results appear">
  <div class="resultCore">
   <div class="performance">
    <div class="chips">${summary?'巡回杯赛　 /　综合排名':(cup?'第 '+(c.id+1)+' 站':modes[a.mode])+'　 /　'+c.name}</div>
    <h1>${heading}</h1>
    <div class="clock">${score}</div>
    ${!duo&&!summary?'<div class="versus">'+(best?'<b>新纪录</b>':'')+' '+versus+'</div>':''}
    ${!summary?'<div class="milestones"><span><strong>'+st.rings+'</strong> 穿环</span><span><strong>'+st.tricks+'</strong> 空翻</span><span><strong>'+st.slides+'</strong> 漂移</span><span><strong>'+Math.round(st.top*3.6)+'</strong> km/h</span></div><div class="earned">'+badges(h.reduce((n,v)=>n|v.stats.stamps,0))+'<b>'+album+'</b></div>':'<div class="tourhistory">'+a.cup.history.map(([n],i)=>'<span>'+tracks[i].name+'　<b>'+n+'</b></span>').join('')+'</div>'}
   </div>
   <div class="scoreboard"><h2>${summary?'总积分':solo?'目标时间':'完赛成绩'}${first()}</h2>${table}</div>
   <nav class="endActions">${!summary?button('home',icon('home')+'主菜单','flat'):''}${!cup?button('setup',icon('flag')+'更换航线','flat'):''}
   ${!summary&&a.tape?button('review',icon('camera')+'回放','flat watch'):''}
   ${side(next,summary?'主菜单':cup?last?'查看总分':'下一站':'再来一局','',pri)}</nav>
  </div>
 </section>`;
}
function replayPage(a){
 const duration=a.tape.duration;
 const marks=a.tape.moments.map(e=>'<i style="left:'+clampPercent(e.t/duration)+'%"></i>').join('');
 return `<section class="review"><div class="cinetop">${pageHead('比赛回放')}
 <div class="utility">${ic('cinema','full','隐藏界面 (H)')}${ic('audio',a.opts.muted?'mute':'audio','声音 (M)')}</div></div>
 <div class="replaybar">
 <div class="replaypos"><time id="elapsed">00:00.00</time><div class="runline"><div class="markers">${marks}</div>
 <input type="range" id="film" aria-label="回放进度" min="0" step="0.01" value="0" max="${duration}"/></div><time>${timeStr(duration,true)}</time></div>
 <div class="transports">${ic('playback','pause','播放 / 暂停 (空格)')}${button('speed','1×','flat')}${button('lens',icon('camera')+lenses[0],'flat')}
 ${button('switchRacer',icon('helm')+'07','flat')}${button('moment',icon('speed')+'下一精彩点','flat')}</div></div>
 <div class="film-wait">${icon('camera')}</div></section>`;
}
function clampPercent(f){return Math.max(0,Math.min(100,100*f)).toFixed(3)}
export function refreshTape(a){
 const v=a.review;if(!v)return;
 const film=$('film');if(!film)return;
 film.value=v.time;
 $('elapsed').textContent=timeStr(v.time,true);
 const btn=id=>document.querySelector('.review [data-act="'+id+'"]');
 const id=[v.lens,v.playing,v.speed,v.subject,a.opts.muted,v.hidden].join('-');
 if(v.lastDisplay!==id){
  v.lastDisplay=id;
  const r=v.g.racers[v.subject];
  btn('lens').innerHTML=icon('camera')+lenses[v.lens];
  btn('switchRacer').innerHTML=icon('helm')+fleet[r.hull].no+' '+r.name;
  btn('playback').innerHTML=icon(v.playing?'pause':'play');
  btn('speed').textContent=v.speed+'×';
  btn('audio').innerHTML=icon(a.opts.muted?'mute':'audio');
  btn('switchRacer').hidden=v.g.solo;
  document.querySelector('.review').classList.toggle('zen',!!v.hidden);
  document.querySelector('.film-wait').hidden=true;
 }
}
export function showPage(a){
 const bg=$('backdrop'),p=a.page;
 const f={home,setup:stages,hangar,log:recordBook,loading,race:raceScreen,review:replayPage,results:result,cupEnd:result}[p];
 $('app').dataset.screen=p;
 $('app').classList.toggle('red',!!a.config.red);
 document.body.classList.toggle('touch',a.touch);
 const artKey=p==='home'||p==='log'?a.config.red?'alarm':'hero':p==='race'||p==='hangar'||p==='review'?'':(a.config.red?'redcard':'card')+a.config.track;
 if(bg.dataset.pic!==artKey){
  bg.style.backgroundImage=artKey?'url("'+window.MEDIA[artKey]+'")':'none';bg.dataset.pic=artKey;
 }
 $('view').innerHTML=f(a);
}

const option=(a,k,title,labels,values=labels.map((_,i)=>i))=>'<div class="optionrow"><label>'+title+'</label><div>'+labels.map((l,i)=>button('opt:'+k+':'+values[i],l,a.opts[k]===values[i]?'sel':'','aria-pressed="'+(a.opts[k]===values[i])+'"')).join('')+'</div></div>';
const volume=(a,k,title)=>'<div class="optionrow"><label for="'+k+'">'+title+'</label><input id="'+k+'" data-slider="'+k+'" type="range" min="0" max="100" step="1" value="'+a.opts[k]+'"><output>'+a.opts[k]+'</output></div>';
const toggle=(a,k,name)=>option(a,k,name,['关','开'],[false,true]);
function options(a){
 return button('controls',icon('gamepad')+'按键与手感'+icon('right'),'mappingJump','data-initial')+'<div class="prefs">'+option(a,'quality','画质',['自动','流畅','均衡','精细'],[-1,0,1,2])+option(a,'camera','视角',camNames)+option(a,'motion','镜头动感',['柔和','标准','强烈'],[.2,1,1.48])+option(a,'touch','触屏按键',['自动','显示','隐藏'])+toggle(a,'guide','赛道提示')+toggle(a,'rumble','手柄振动')+toggle(a,'fps','显示帧率')+toggle(a,'muted','静音')+volume(a,'music','音乐')+volume(a,'effects','音效')+'</div><div class="more">'+button('credits',icon('info')+'制作信息','smallbtn')+button('back','完成','smallbtn ok')+'</div>';
}
function help(a){
 const rows=raceKeyGuide(a);
 return `<div class="lesson">
  <div class="keymap"><div><span>动作</span><span>1P</span><span>2P</span><span>标准手柄</span></div>${rows}</div>
  <p>赛艇自动前进。单人可用两组按键。双人共用键盘或各接一只手柄。</p>
  ${button('controls',icon('gamepad')+'按键与手感','mappingJump',pri)}
  <ul>
   <li>${icon('flag')}<span><b>起航</b>　倒数「1」闪黄后按推进，抢先冲出去。</span></li>
   <li>${icon('boost')}<span><b>穿环</b>　对准环心，内圈亮起时穿过可多充能。每连穿三环触发一次涡轮爆发，按住推进也有效。</span></li>
   <li>${icon('restart')}<span><b>漂移</b>　转向时按住漂移，蓄黄后松开加速，蓄橙更强。短按反方向再松漂移触发反打喷射。来回切弯可连漂。</span></li>
   <li>${icon('arrow')}<span><b>短跳</b>　提前约 0.3 秒跳过低浮箱。漂移蓄黄后按短跳，落水会喷射加速。</span></li>
   <li>${icon('jump')}<span><b>跃浪</b>　跳过红浮箱。上蓝跳台会自动起飞，空中再按跃浪键翻滚，落地加速。</span></li>
   <li>${icon('wing')}<span><b>接风</b>　飞过带翼蓝环延长滞空。收集海鸥徽章解锁新涂装。</span></li>
   <li>${symbol('compass')}<span><b>近路</b>　绿色门架通往内道。贴漩涡外缘能加速，避开鲨鱼和水闸。</span></li>
  </ul>
  ${button('manual',symbol('help-hexagon')+'道具图鉴','smallbtn')}
  <div class="shortcut">${smart('暂停','Esc')}${smart('视角',keyName(a.opts,2,'camera'))}${smart('全屏',keyName(a.opts,2,'full'))}${smart('静音',keyName(a.opts,2,'audio'))}${smart('帧率',keyName(a.opts,2,'fps'))}</div>
 </div>`;
}
function pausePanel(a){
 return '<div class="pauseboard"><p>'+modes[a.mode]+'　 /　'+tracks[a.config.track].name+'</p>'+side('resume','继续比赛','',pri)+button('help',icon('gamepad')+'操作指南','menubtn')+button('settings',icon('setup')+'设置','menubtn')+button('retry',icon('restart')+'重跑本站','menubtn')+button('home',icon('home')+'回到主菜单','menubtn')+'</div>';
}
function credits(a){
 return `<div class="credits">
 <h3>浪尖飞行社 <i>WINGTIDE</i></h3>
 <p>原创水上街机竞速 · 1.3<br>封面与航线均由游戏引擎渲染。赤潮警报为非官方致敬，使用原创艇体和机甲。</p>
 <h3>音楽：魔王魂　<i>maou.audio</i></h3>
 <div class="playlist">${BGM.map((name,i)=>button('trackSong-'+i,'<b>'+pad(i+1)+'</b>'+name+icon('play'),'smallbtn song'+(a.musicPick===i?' sel':''))).join('')}</div>
 <p>海浪录音　transitking · Water Waves（CC0）<br>环境贴图　Poly Haven（CC0）<br>队徽与道具图标　Tabler Icons（MIT）<br>三维渲染　Three.js（MIT）<br>字体　Noto Sans SC / Barlow Condensed（OFL）</p>
 <details><summary>第三方许可原文</summary><pre id="licenseCopy"></pre></details>
 </div>`;
}
function worldOptions(a){
 const group=(k,labels,title,values)=>option({opts:a.config},k,title,labels,values).replaceAll('opt:','world:');
 return '<div class="worldOptions">'+group('red',['夏日海岸','EVA 灵感 · 赤潮'],'主题',[false,true])
 +group('clock',skies,'时间')+group('weather',weatherNames,'天气')+(a.mode==='duo'?group('mirror',['正向','镜像'],'航道',[false,true]):'')
 +(a.mode==='solo'?'<p>计时赛不设道具箱，障碍按固定节奏出现。每种天气单独计时。</p>':group('items',['关闭','开启'],'道具箱',[false,true])+group('hazards',['关闭','开启'],'突发障碍',[false,true]))
 +'<div class="more">'+button('manual',symbol('help-hexagon')+'道具图鉴','smallbtn')+button('back','完成','smallbtn ok',pri)+'</div></div>';
}
function manual(a){
 return '<div class="kitbook">'+kits.slice(1).map((kit,i)=>'<div><i style="--t:'+kit.tint+'">'+symbol(itemMark[i+1])+'</i><span><strong>'+nameKit(i+1,a.config.red)+'</strong><small>'+kit.desc+'</small></span></div>').join('')+'</div><p class="booknote">每次能带一件道具。1P 按 '+keyName(a.opts,0,'item')+' 使用，2P 按 '+keyName(a.opts,1,'item')+'。近路紫箱固定出机甲。被泡泡裹住可按跃浪或短跳挣脱。</p>';
}
export function showModal(a){
 const o=$('overlay'),m=a.modal;
 o.hidden=!m;$('view').inert=!!m;
 if(!m){o.innerHTML='';return}
 const data={controls:['按键与手感',mappingUI],layout:['触屏布局',touchEditor],world:['海况与规则',worldOptions],manual:['道具图鉴',manual],settings:['设置',options],pause:['暂停',pausePanel],help:['操作指南',help],credits:['制作信息',credits],exit:['离开杯赛',()=>'<p class="confirmCopy">本次巡回积分会清空，已收集的徽章和完赛纪录保留。</p><div class="more">'+button('back','留下','smallbtn ok',pri)+button('leave','离开','smallbtn')+'</div>']}[m];
 o.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+data[0]+'" class="dialog pop '+m+'"><header><h2>'+data[0]+'</h2>'+ic('back','close','关闭')+'</header><div class="dialogBody">'+data[1](a)+'</div></section>';
 if(m==='credits')$('licenseCopy').textContent=$('lic').textContent;
}
