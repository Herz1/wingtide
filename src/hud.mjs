import {viewport} from './renderer.mjs';
import {timeStr,clamp,lerp,tau,rad,rand,fleet,HEX} from './courses.mjs';
import {paceDiff} from './sim.mjs';
import {medalTimes} from './data.mjs';
import {rainFX} from './atmosphere.mjs';
import {kits,nameKit,danger,activeKit} from './tide.mjs';
import {print,itemMark} from './livery.mjs';
import {onInside} from './routes.mjs';
import {keyName} from './bindings.mjs';
import {DRIFT_READY,DRIFT_FULL,gateColors} from './feel.mjs';

const ink='#06274b',paper='#fffefa',yellow='#ffe641',orange='#ff5728',mint='#60fff1';
const chinese='Sail,"Microsoft YaHei",sans-serif';
const latin='Race,Impact,sans-serif';
const rng=rand(172);
const rays=Array.from({length:84},()=>[rng()*tau,rng(),rng(),rng()]);
function path(g,a,c,stroke,width=1){
 g.beginPath();
 for(let i=0;i<a.length;i++)i?g.lineTo(...a[i]):g.moveTo(...a[i]);
 if(c){g.closePath();g.fillStyle=c;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function disk(g,x,y,r,c,stroke,w=1){
 g.beginPath();g.arc(x,y,r,0,tau);
 if(c){g.fillStyle=c;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function text(g,s,x,y,size,c=paper,align='left',outline=0,cn=false,slant=true,wt=900){
 g.save();g.translate(x,y);if(slant)g.transform(1,0,-.154,1,0,0);
 g.font=wt+' '+size+'px '+(cn?chinese:latin);g.textAlign=align;g.textBaseline='alphabetic';
 if(outline){
  g.strokeStyle=ink;g.lineJoin='round';g.lineWidth=outline;
  g.strokeText(s,0,outline*.23);g.strokeText(s,0,0);
 }
 g.fillStyle=c;g.fillText(s,0,0);g.restore();
}
function panel(g,x,y,w,h,c=ink,lean=8){
 path(g,[[x+lean,y],[x+w+lean,y],[x+w,y+h],[x,y+h]],c);
}
function badge(g,x,y,ok){
 disk(g,x,y,14,ok?orange:'#07284cb5',ok?yellow:'#dbf5ffb8',2);
 path(g,[[x-10,y-4],[x-5,y-3],[x,y+2],[x+5,y-3],[x+10,y-4],[x,y+7]],ok?paper:'#a9c5e6be');
 disk(g,x,y-4,2.45,ok?yellow:'#a9c5e6be');
}
function check(g,x,y,w){
 for(let row=0;row<3;row++)for(let col=0;col<4;col++){
  g.fillStyle=(row+col)%2?ink:paper;g.fillRect(x+w*col,y+w*row,w+.21,w+.21);
 }
}
function wheel(g,r,s,t,compact,active,motion){
 g.save();g.scale(s,s);
 const impact=clamp(r.kick*motion),full=r.triple>.01;
 const velocity=Math.round(r.v*3.6),color=full?'#ffcb36':r.thrust>.39?mint:yellow;
 if(!compact){
  for(let k=0;k<39;k++){
   const a=(-169+4.9*k)*rad;
   const f=((k%5===0||k===38)?11:6)+5*impact*clamp(1-Math.abs(k-velocity/340*39)*.17);
   const right=k<velocity/340*39;
   const p=d=>[Math.cos(a)*d,Math.sin(a)*d];
   path(g,[p(92+f),p(87)],null,'#032347bc',5.8);
   path(g,[p(91+f),p(88)],null,right?k>31?orange:color:'#ffffffa3',3.4);
  }
 }
 text(g,String(velocity),-7,18,86+impact*5,full?'#fff7bd':paper,'center',7);
 text(g,'KM/H',-6,43,22,color,'center',4);
 panel(g,-125,54,210,25,'#052348eb');
 const charge=clamp(r.charge/100);
 for(let i=0;i<10;i++){
  panel(g,-88+i*16.58,59,14.6,15,'#355479',5);
  const f=clamp(charge*10-i);
  if(f>0)panel(g,-88+i*16.58,59,14.6*f,15,color,5);
  if(f>0&&r.hitAge<.36&&r.chargeBefore<=(i+1)*10){
   g.globalAlpha=.91*(1-r.hitAge/.36);panel(g,-88+i*16.58,57,14.6*f,18,'#ffffff',5);g.globalAlpha=1;
  }
 }
 path(g,[[-107,56],[-115,68],[-109,68],[-113,77],[-99,64],[-106,64],[-102,56]],color);
 if(r.turbine>.04){
  const n=Math.min(1,r.turbine*4);
  g.globalAlpha=n;text(g,full?'BURST':'MAX',-24,103,23,color,'center',4);
 }else if(!compact&&active)text(g,r.locked?'RECHARGE':'BOOST',-21,100,19,r.locked?'#ff9562':r.jet?mint:paper,'center',3);
 g.restore();
}
function streaks(g,w,h,r,t,motion){
 const impulse=clamp(r.kick,0,1.1),power=clamp((.46*r.thrust+.66*impulse+.21*clamp((r.v-67)/22)+.22*r.heat)*motion,0,1.33);
 if(power<.09||r.finish)return;
 const cx=w*(.5+.05*r.bankSide),cy=h*(.372+r.y*.0036);
 const palette=gateColors[r.triple>0?'triple':impulse>.067?r.driveColor:'jet'];
 const core=HEX(palette[1]),pale=HEX(palette[2]);
 g.save();
 const grad=g.createRadialGradient(cx,cy,Math.min(w,h)*.21,cx,cy,Math.max(w,h)*.694);
 grad.addColorStop(0,core+'00');grad.addColorStop(.49,core+'09');grad.addColorStop(1,core+'98');
 g.globalAlpha=clamp(power*(.27+.41*impulse));g.fillStyle=grad;g.fillRect(0,0,w,h);
 const q=motion<.42?15:Math.min(rays.length,61+Math.floor(impulse*22));
 for(let i=0;i<q;i++){
  const [angle,a,b,c]=rays[i];
  const phase=(a+r.ribbonClock*(.92+.83*b))%1;
  const leading=.52+phase*.69+.16*c;
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const dx=ux*w*.652,dy=uy*h*.687;
  const dist=(.073+.2*c+.18*impulse)*power;
  const width=(.28+.83*b+.8*impulse)*power;
  g.globalAlpha=clamp(power*(.13+c*.57)*Math.sin(phase*Math.PI)*(.47+.53*impulse));
  g.beginPath();
  g.moveTo(cx+dx*leading,cy+dy*leading);
  g.lineTo(cx+dx*(leading+dist)-width*uy,cy+dy*(leading+dist)+width*ux);
  g.lineTo(cx+dx*(leading+dist*1.32),cy+dy*(leading+dist*1.32));
  g.closePath();g.fillStyle=i%3===0?core:i%2===0?pale:paper;g.fill();
 }
 g.restore();
}
function driftMeter(g,r,w,h,t,motion){
 if((!r.drift&&r.settle<=0)||r.finish)return;
 const hot=r.drift>=DRIFT_FULL||r.settle>0&&r.driveColor==='drift';
 const primed=r.drift>=DRIFT_READY||r.settle>0;
 const color=r.caught?'#ff8bcd':hot?'#ff882e':primed?yellow:mint;
 const fill=r.settle>0?1:clamp(r.drift/(primed?DRIFT_FULL:DRIFT_READY));
 const y=h*(w/h<1?.754:.874);
 g.save();g.translate(w*.5,y);
 g.globalAlpha=r.settle>0?clamp(r.settle/.32):clamp(r.drift/.091);
 const long=65+(r.settle>0?32*(1-r.settle/.38)*motion:0);
 for(let side of [-1,1]){
  const tip=long*side;
  const lane=(f,stroke,width)=>{
   const x=tip*f;
   path(g,[[side*6,0],[side*6+x*.67,-4*f],[side*6+x,-11*f]],null,stroke,width);
  };
  lane(1,'#002445c9',9);lane(1,primed?'#20e1ff':'#5887a5',5);lane(fill,color,5.2);
  if(primed){
   for(let i=0;i<(hot?3:2);i++){
    const x=side*(long+17+i*11);
    path(g,[[x,-5],[x+side*6,-13],[x,-19]],null,color,3.4);
   }
  }
 }
 disk(g,0,0,6.53,ink);disk(g,0,0,primed?4.52:3.14,color);
 g.restore();
}
function ringScore(g,r,w,h,small,motion){
 const hit=r.lastGate;
 if(!hit||r.hitAge>.76||!r.shout||!['穿环','完美穿环','高空穿环'].includes(r.call)&&!r.call.startsWith('连穿')&&!r.call.startsWith('接风'))return false;
 const x=w*.5,y=h*(small?.235:.228),elapsed=r.hitAge;
 const amt=clamp(1-elapsed/.26)*motion;
 const color=hit.sky?mint:hit.chain?'#ffdb43':hit.perfect?'#fff589':'#fffded';
 const alpha=Math.min(clamp(r.shout*5.2),clamp((.75-elapsed)*6.21));
 const size=(small?29:hit.chain?42:34)*(1+.16*amt);
 const n=hit.chain?3:hit.count%3;
 g.save();g.translate(x,y);g.globalAlpha=alpha;
 const length=size*(r.call.length>4?2.21:1.99);
 for(let side of [-1,1]){
  g.save();g.scale(side,1);
  const x0=length+12+2*amt;
  for(let i=0;i<(hit.chain?3:1);i++){
   const dy=i*7,extra=8+15*amt;
   path(g,[[x0,-size*.46+dy],[x0+extra+(hit.chain?25:12)-i*9,-size*.46+dy],[x0+2,-size*.46+dy+4]],color);
  }
  g.restore();
 }
 text(g,r.call,0,0,size,color,'center',6,true);
 if(!small)text(g,r.call2,0,26,18.4,paper,'center',4,true,false,800);
 const top=-size-13;
 for(let i=0;i<3;i++){
  const px=19*(i-1),active=i<n,amp=active&&n===i+1?amt*1.22:0;
  disk(g,px,top,6.3+amp,'#06243ccf',ink,2.64);
  disk(g,px,top,5.05+amp,null,active?color:'#8da5b9',2.65);
  if(hit.chain)disk(g,px,top,2.87,i===1?'#fffdf4':'#ffe569');
 }
 g.restore();return true;
}
function pathAhead(g,r,c,all,scale){
 const unit=.43;
 const first=c.at(r.s,r.x);
 function xy(s,x){
  const p=c.at(s,x);
  return [((p.x-first.x)*first.co+(p.z-first.z)*first.si)*unit*.87,-(s-r.s)*unit];
 }
 g.save();g.scale(scale,scale);
 const p=[];
 for(let i=-25;i<=330;i+=7)p.push(xy(Math.min(r.s+i,c.length),0));
 g.lineJoin='round';g.lineCap='round';
 path(g,p,null,'#06274b91',19);
 path(g,p,null,'#fafeffe0',12.2);
 path(g,p,null,'#0879a6be',7.4);
 for(const f of c.forks){
  if(f.entry-r.s>330||f.exit<r.s-25)continue;
  const lane=[];
  for(let s=Math.max(f.entry,r.s-25);s<Math.min(f.exit,r.s+330);s+=5){
   const k=f.lane(s);lane.push(xy(s,k.alt*k.inlet));
  }
  if(lane.length>1){path(g,lane,null,ink,9);path(g,lane,null,'#b6ff32',5.3)}
 }
 for(const q of all){
  const ds=q.s-r.s;
  if(ds< -24||ds>327||r===q)continue;
  const [x,y]=xy(q.s,q.x);
  disk(g,x,y,5.1,q.human?mint:HEX(fleet[q.hull].base),ink,1.6);
 }
 path(g,[[0,-11],[9.9,9.3],[0,6.2],[-9.9,9.3],[0,-11]],yellow,ink,2.9);
 g.restore();
}
function bar(g,r,w,h,c,sim,space){
 const wid=clamp(w*.39,156,480),x0=w*.51-wid/2,y=34;
 const at=s=>x0+clamp(s/c.length)*wid;
 panel(g,x0-1,y,wid+2,9,'#082345bd',2);
 panel(g,x0+1,y+1,wid*clamp(r.s/c.length),7,yellow,1);
 for(let j=1;j<4;j++)g.fillStyle='#faffff80',g.fillRect(x0+wid*j/4,y+1,1.8,7);
 for(const other of sim.order){
  if(other===r)continue;
  disk(g,at(other.s),y+4.5,other.human?6.8:4.7,other.human?mint:paper,ink,1.81);
 }
 if(sim.ghost&&space)disk(g,at(sim.ghost.s),y+4.5,6,mint,ink,2);
 const x=at(r.s);
 path(g,[[x,y+11],[x-6,y+5],[x-6,y-6],[x+6,y-6],[x+6,y+5],[x,y+11]],yellow,ink,3.12);
 check(g,x0+wid,y-8,5.1);
 if(!sim.duo&&w>865){
  const dist=Math.max(0,c.length-Math.floor(r.s));
  text(g,(dist>999?(dist/1000).toFixed(2)+' km':dist+' m'),w*.51,y+34,23,paper,'center',4);
 }
}
function message(g,r,w,h,t,sim,opt,small,touch,controller){
 const x=w*.5;
 if(r.finish){
  const u=r.cheer||0,win=r.rank===1,k=1-(1-clamp(u/.26))**3;
  if(r.rank<=3&&u)confetti(g,w,h,u,opt.motion);
  if(u<.95){
   g.globalAlpha=clamp((.95-u)*7);
   text(g,'冲线！',x,h*.4,65*(1.55-.55*(u?k:1)),yellow,'center',9,true);g.globalAlpha=1;
  }else{
   const e=1-(1-clamp((u-.95)/.3))**3,y=h*(small?.2:.225);
   g.globalAlpha=e;
   text(g,win?'冠军！':'第 '+r.rank+' 名',x,y,(small?56:84)*(1.5-.5*e),win?yellow:paper,'center',11,true);
   text(g,timeStr(r.finish),x,y+(small?42:52),small?31:42,paper,'center',6);
   g.globalAlpha=1;
  }
  return;
 }
 if(t<.65){
  const count=t<0?Math.min(3,Math.ceil(-t)):0;
  const glow=t>=-.55;
  const label=t<0?String(count):'GO!';
  const size=(small?113:130)+16*clamp(1-(t+count)*4);
  const s=Math.min(1,Math.max(0,(.65-t)*5));
  g.globalAlpha=s;
  text(g,label,x,h*.409+size*.33,size,glow?yellow:paper,'center',11);
  if(t<-.02){
   const key=touch?'推进':keyName(opt,r.id,'boost',controller);
   const hint=r.start?'完美！':glow?'按下'+key+'！':'「1」变黄时按'+key;
   text(g,hint,x,h*.418+size*.62,small?21:24,glow?yellow:paper,'center',5,true);
  }
  g.globalAlpha=1;
  return;
 }
 const pop=r.shout>0;
 if(pop&&!ringScore(g,r,w,h,small,opt.motion)){
  const scale=1+.17*clamp(1-(r.flash-r.shout)*6);
  g.globalAlpha=clamp(r.shout*4);
  const y=h*(small?.231:.235);
  text(g,r.call,x,y,(small?31:38)*scale,r.color,'center',6,true);
  if(w>680)text(g,r.call2,x,y+29,18.8,paper,'center',4,true,false,800);
  g.globalAlpha=1;
 }
 if(!opt.guide)return;
 let msg='',c=paper;
 const k=touch?'跃浪':keyName(opt,r.id,'jump',controller),busy=sim.duo||small;
 const hop=touch?'短跳':keyName(opt,r.id,'hop',controller);
 const obstacle=sim.course.objs.find(o=>o.k==='block'&&o.s-r.s>6&&o.s-r.s<Math.max(39,r.v*1.19)&&Math.abs(o.x-r.x-r.dx*.09)<6.8);
 if(r.bubble>.04)msg=k+'  挣脱';
 else if(r.foeTimer>.02)msg=r.shield?'即将格挡':'泡泡接近！';
 else if(r.whirl>.23&&!r.jumping)msg=k+'  跳出漩涡';
 else if(obstacle&&!r.jumping&&!onInside(r)&&!r.mech){
  const left=(obstacle.s-r.s)/Math.max(1,r.v);
  msg=left<.47&&left>.187&&r.hopCool<=0?hop+'  短跳':r.cool>0?'绕开浮箱':k+'  跃起';c='#ffed79';
 }else if(r.canFlip&&r.airMax-r.air>.51){msg=k+'  翻滚';c=mint}
 else if(r.caught)msg='松开 · 反打喷射';
 else if(!busy&&r.sliding&&r.drift>=DRIFT_READY)msg=r.carving?(r.drift>=DRIFT_FULL?'松开喷射　或 '+hop+' 跳漂':'松开加速　或短按反方向'):r.drift>DRIFT_FULL?'松刹 · 极限压弯':'松刹 · 出弯加速';
 else if(!busy&&sim.course.id===0&&r.s<95)msg=touch?'左右转向 · 穿过金环':controller?'左摇杆转向 · 穿过金环':keyName(opt,r.id,'left')+' / '+keyName(opt,r.id,'right')+'  转向 · 穿过金环';
 else if(!busy&&sim.course.id===0&&r.s>235&&r.s<393&&!r.sliding)msg='方向 + '+(touch?'漂移':keyName(opt,r.id,'drift',controller))+'　松开喷射';
 else if(!busy&&r.s>443&&r.s<601&&sim.course.id===0)msg='对准蓝色跳台';
 else if(r.item&&r.itemCue>.15&&r.stats.powers===0)msg=(touch?'点道具':keyName(opt,r.id,'item',controller))+'  '+nameKit(r.item,sim.red);
 else if(!busy&&!r.mech){
  const f=sim.course.forks.find(o=>o.a-r.s>12&&o.a-r.s<152);
  if(f){msg=f.side===1?'近路  →':'←  近路';c='#d5ff58'}
 }
 if(msg){
  const y=h*.6;
  text(g,msg,x,y,small?20:23,c,'center',5,true,false);
 }
}
function cargo(g,sim,r,t,w,h,small,touch,pad,opt){
 if(!sim.items)return;
 const px=small?56:67,py=small?201:216;
 const n=r.roulette>0?1+Math.floor(t*17)%7:r.item;
 const color=n?kits[n].tint:paper;
 const key=touch?'道具':keyName(opt,r.id,'item',pad,true);
 const active=activeKit(r);
 const empty=!n&&!active;
 g.save();g.translate(px,py);g.scale(small?.76:.92,small?.76:.92);
 if(empty)g.globalAlpha=.66;
 g.beginPath();g.roundRect(-41,-41,82,82,18);g.fillStyle=sim.red?'#330916de':'#052042df';g.fill();
 g.lineWidth=3.2;g.strokeStyle=sim.red?'#ff4f36':color;g.stroke();
 print(g,itemMark[n],0,-3,54,n?color:'#f2ffff91',r.roulette>0?t*5:0);
 panel(g,-21,26,38,24,n?color:'#97b7cc',5);
 text(g,key,0,45,key.length>1?15:20,ink,'center',0,touch,false);
 if(r.item){
  const name=nameKit(r.item,sim.red);
  if(!small){
   text(g,name,56,-7,23,color,'left',4,true);
   if(r.itemCue>.02)text(g,['','飞跃加速','抵消冲击','束缚前艇','吸环充能','变形冲刺','震开对手','干扰前艇'][r.item],56,20,17,paper,'left',4,true,false);
  }else text(g,name,0,81,21,color,'center',4,true);
 }
 if(active){
  const kit=kits[active],u=clamp(r[kit.key]/kit.duration);
  const y=small&&r.item?111:73;
  if(small)panel(g,-43,y,82,9,ink,3);else panel(g,-42,y,123,11,ink,3);
  panel(g,-40,y+2,(small?78:119)*u,small?5:7,kit.tint,3);
  text(g,nameKit(active,sim.red),-37,y+37,small?20:21,kit.tint,'left',4,true);
 }
 g.restore();
}
function dangerCue(g,sim,r,stage,w,h,t){
 if(r.mech>0||onInside(r)||r.finish)return;
 for(const o of sim.threats){
  const ds=o.s-r.s;
  if(ds<18||ds>Math.min(166,Math.max(95,r.v*2.21)))continue;
  const p=danger(o,Math.max(0,sim.t)),proj=stage.project(r.id,o.s,p.x,o.type==='shark'?p.y+5.5:5.5);
  if(proj.x<.05||proj.x>.95||proj.y<.08||proj.y>.7||proj.z>1)continue;
  const x=proj.x*w,y=proj.y*h-5*Math.sin(t*6),tag=o.type==='shark'?'鲨鱼':o.type==='vortex'?'漩涡':'水闸';
  g.save();g.translate(x,y);
  const scale=clamp(1.16-ds*.0025,.7,1.08);g.scale(scale,scale);
  if(sim.red){
   panel(g,-55,-41,109,30,'#af1009',0);
   text(g,'警戒　'+tag,0,-19,16,'white','center',0,true,false);
  }else{
   panel(g,-35,-37,65,26,o.type==='gate'?ink:'#ae260f',5);
   text(g,tag,0,-17,16,paper,'center',0,true);
  }
  path(g,[[-9,-7],[9,-7],[0,3]],o.type==='gate'?mint:orange,paper,2);
  g.restore();
 }
}
// A thrown blot: lobed rim, satellite drops along the throw, runs that lengthen.
function splat(g,x,y,rad,j,age){
 const ray=k=>rays[(j*13+k)%rays.length];
 g.save();g.translate(x,y);
 const body=g.createRadialGradient(-rad*.3,-rad*.4,rad*.1,0,0,rad*1.5);
 body.addColorStop(0,'#3d2f74');body.addColorStop(.45,'#1d1740');body.addColorStop(1,'#0c0a20');
 g.fillStyle=body;g.beginPath();
 const n=26,p=[];
 for(let i=0;i<n;i++){
  const q=ray(i),spike=q[1]>.66?.1+.85*q[2]**2:.09*q[2]-.04;
  const a=tau*(i+.5*q[3])/n,R=rad*(.92+spike);
  p.push([Math.cos(a)*R,Math.sin(a)*R]);
 }
 for(let i=0;i<n;i++){
  const [ax,ay]=p[i],[bx,by]=p[(i+1)%n];
  if(!i)g.moveTo((p[n-1][0]+ax)/2,(p[n-1][1]+ay)/2);
  g.quadraticCurveTo(ax,ay,(ax+bx)/2,(ay+by)/2);
 }
 g.fill();
 for(let i=0;i<3;i++){
  const q=ray(i+30),dx=rad*(q[1]-.5)*1.25,len=rad*(.75+q[2]*1.5)*(.25+.75*age),wd=rad*(.07+.06*q[3]);
  g.beginPath();g.moveTo(dx-wd*1.7,rad*.45);
  g.quadraticCurveTo(dx-wd*.7,rad*.8,dx-wd*.7,rad*.7+len);
  g.arc(dx,rad*.7+len,wd,Math.PI,0,true);
  g.quadraticCurveTo(dx+wd*.7,rad*.8,dx+wd*1.7,rad*.45);g.fill();
 }
 for(let i=0;i<8;i++){
  const q=ray(i+40),a=q[0],d=rad*(1.45+.8*q[1]);
  g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d,rad*(.07+.13*q[2]),rad*(.05+.07*q[2]),a,0,tau);g.fill();
 }
 g.fillStyle='#a99cff';g.globalAlpha*=.34;
 g.beginPath();g.ellipse(-rad*.36,-rad*.44,rad*.26,rad*.085,-.6,0,tau);g.fill();
 g.restore();
}
const paperbits=['#ffe641','#ff5728','#60fff1','#fffefa','#ff7bc0'];
function confetti(g,w,h,t,motion){
 const n=motion<.42?40:150;
 for(let i=0;i<n;i++){
  const [a,b,c,d]=rays[i%rays.length],k=(i*.6180339)%1,side=i%2?1:-1;
  const u=t-.16-.22*c;if(u<0)continue;
  // Two cannons from the lower corners, then a slow flutter.
  const drag=1-Math.exp(-2.3*u);
  const x=w*(.5-side*.56)+side*w*(.1+.62*k)*drag+Math.sin(u*3+a)*11;
  const y=h*1.02-h*(.62+.62*b)*drag+h*.115*u*u*(.6+.6*d);
  if(y>h+20)continue;
  g.save();g.translate(x,y);g.rotate(a+u*(2+5*c)*side);g.scale(1,Math.cos(u*(5+6*d)+a));
  g.globalAlpha=clamp((3.5-u)*2);g.fillStyle=paperbits[i%5];
  g.fillRect(-5-3*b,-3.4,10+6*b,6.8);g.restore();
 }
}
// Course title, shown on the grid and gone before the light turns yellow.
function titleCard(g,c,w,h,t,small){
 if(t>-.62||small)return;
 const k=1-(1-clamp((t+3.06)/.42))**3,out=clamp((-.62-t)/.24);
 g.save();g.globalAlpha=Math.min(k,out);g.translate(-70*(1-k)-46*(1-out),h*.8);
 panel(g,38,-39,7,91,yellow,14);
 text(g,c.en,66,-22,21,yellow,'left',4);
 text(g,c.name,62,27,50,paper,'left',8,true);
 text(g,(c.length/1000).toFixed(2)+' km',60,54,23,mint,'left',4);
 g.restore();
}
function lens(g,w,h,t,r,sim,opts){
 rainFX(g,w,h,Math.max(0,sim.t),sim.seaState,sim.red,opts.motion);
 if(r.ink>0){
  g.save();g.globalAlpha=clamp(r.ink*2.4)*.95;
  for(let j=0;j<9;j++){
   const a=rays[j][0],rad=w*(.026+rays[j][2]*.054);
   splat(g,w*.5+w*.39*Math.cos(a),h*.41+h*.36*Math.sin(a),rad,j,clamp((1.9-r.ink)/1.9));
  }
  g.restore();
 }
 if(r.bubble>0||r.shield>0||r.deflected>0||r.mech>0){
  const k=r.bubble>0?'#fa66d5':r.mech>0?'#9eff3e':'#43fcff';
  const border=g.createRadialGradient(w*.5,h*.45,h*.14,w*.5,h*.45,Math.max(w,h)*.58);
  border.addColorStop(0,k+'00');border.addColorStop(.68,k+'04');border.addColorStop(1,k+'66');
  g.fillStyle=border;g.fillRect(0,0,w,h);
 }
}
export class Dash{
 constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('2d');this.el=canvas}
 film(sim,opts){
  const g=this.g,w=g.canvas.width,h=g.canvas.height;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
  g.save();g.scale(h/720,h/720);
  rainFX(g,720*w/h,720,sim.t,sim.seaState,sim.red,opts.motion);g.restore();
 }
 size(w,h){
  const factor=Math.min(window.devicePixelRatio||1,1.64,Math.sqrt(3100000/(w*h)));
  if(this.w!==w||this.h!==h||this.factor!==factor){
   this.w=w;this.h=h;this.factor=factor;this.canvas.width=Math.round(w*factor);this.canvas.height=Math.round(h*factor);
  }
 }
 draw(sim,st,opts,t,touch,padActive=false){
  const {g,factor}=this;
  const width=g.canvas.width,height=g.canvas.height;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,height);
  for(const r of sim.humans){
   const area=viewport(width,height,sim.duo,r.id);
   const scale=Math.min(area.h/720,area.w/(sim.duo?648:743));
   const w=area.w/scale,h=area.h/scale;
   g.setTransform(scale,0,0,scale,area.x,area.y);
   g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
   const showTouch=touch&&!sim.duo,skinny=w<970,vert=h>926;
   const mobile=showTouch||vert;
   const course=sim.course;
   lens(g,w,h,t,r,sim,opts);
   streaks(g,w,h,r,t,opts.motion);
   if(r.bump>0){
    const grad=g.createRadialGradient(w*.5,h*.45,h*.17,w*.5,h*.45,w*.54);
    grad.addColorStop(0,'#fd8b3800');grad.addColorStop(1,'#ff4917');
    g.fillStyle=grad;g.globalAlpha=r.bump*.68;g.fillRect(0,0,w,h);g.globalAlpha=1;
   }
   const vignette=g.createLinearGradient(0,0,0,152);
   vignette.addColorStop(0,'rgba(0,23,57,.42)');vignette.addColorStop(1,'#00234900');
   g.fillStyle=vignette;g.fillRect(0,0,w,152);
   bar(g,r,w,h,course,sim,opts.ghost);
   const right=w-(sim.duo&&r.id===0&&width/height>1.22?24:skinny?87:101);
   if(sim.solo){
    text(g,'TIME TRIAL',25,56,36,yellow,'left',5);
    if(sim.ghost&&opts.ghost&&sim.t>.1){
     const diff=paceDiff(r,sim.tape,sim.t);
     text(g,(diff<0?'−':'+')+Math.abs(diff).toFixed(2),25,97,34,diff>0?'#ffb68b':mint,'left',5);
    }else text(g,'金牌 '+timeStr(medalTimes(course)[0],true),24,84,18,paper,'left',4,true);
   }else{
    text(g,r.rank,29,86,83,r.rank===1?yellow:paper,'left',7);
    text(g,'/ 6',82,80,39,paper,'left',5);
    if(sim.duo){
     panel(g,27,104,52,26,r.id?mint:yellow,4);
     text(g,r.name,54,124,22,ink,'center');
    }
   }
   text(g,timeStr(Math.max(0,r.finish||sim.t),skinny),right,skinny?73:59,skinny?30:36,paper,'right',5);
   if(!skinny&&!sim.duo)text(g,course.name,right,89,18.8,paper,'right',4,true,false,800);
   const bx=sim.duo?102:37;
   for(let i=0;i<3;i++)badge(g,bx+34*i,sim.duo?117:123,r.stats.stamps&(1<<i));
   if(r.stats.streak>=2)text(g,'×'+r.stats.streak,sim.duo?bx+88:142,134,32,yellow,'left',4);
   if(!skinny){
    const a=sim.seaState,v=Math.floor(a.hour*60),clock=String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
    text(g,clock+'  '+a.name,right,117,17,paper,'right',3,true,false,800);
   }
   if(sim.red){
    g.fillStyle='#fa2619';g.fillRect(0,0,6,97);
    g.fillStyle='#fff';g.fillRect(7,0,2,97);
    if(!skinny&&!r.finish&&r.hitAge>.84){panel(g,w*.5-70,83,140,22,'#cd1714',0);text(g,'R E D   /   0 8',w*.5,100,17,paper,'center',0,false,false)}
   }
   const controller=Array.isArray(padActive)?padActive[r.id]:padActive;
   if(!r.finish)cargo(g,sim,r,t,w,h,skinny,showTouch,controller,opts);
   if(!showTouch&&!skinny&&opts.guide&&!r.finish&&(sim.t>-.45||sim.duo)){g.save();g.translate(96,h-65);pathAhead(g,r,course,sim.racers,.97);g.restore()}
   if(!r.finish){
    g.save();
    if(mobile)g.translate(w*.5,h-(vert?292:94));
    else g.translate(w-(skinny?107:141),h-(skinny?92:131));
    wheel(g,r,mobile?.78:skinny?.73:1,t,mobile,!skinny,opts.motion);
    g.restore();
    let hint='';
    if(r.slip>0&&!r.jumping)hint='尾流 +';
    if(r.sliding)hint=r.caught?'反打':r.carving?'漂移':'压弯';
    if(r.wing>0)hint='接风 ×'+r.wing;
    if(r.turbine>.1&&!r.sliding)hint='涡轮';
    if(r.hopping)hint=r.hopPower?'跳漂':'短跳';
    if(hint)text(g,hint,mobile?w*.5:w-(skinny?114:147),h-(mobile?(vert?361:148):skinny?178:251),21,mint,'center',4,true);
    if(r.hopCool>.02){
     const x=mobile?w*.5:w*.5,y=h-47;
     panel(g,x-43,y,86,5,'#09264795',1);panel(g,x-43,y,86*clamp(1-r.hopCool/.86),5,yellow,1);
    }
    if(r.cool>.03&&!r.jumping){
     const x=mobile?w*.5:w*.5,y=h-32;
     panel(g,x-43,y,86,5,'#09264780',1);panel(g,x-43,y,86*clamp(1-r.cool/1.26),5,mint,1);
    }
   }
   // Keep a physical warning attached to the float instead of the screen center.
   for(const o of course.objs){
    if(o.k!=='block'||o.s-r.s<14||o.s-r.s>104||Math.abs(o.x-r.x)>7.1||r.jumping||!opts.guide)continue;
    const p=st.project(r.id,o.s,o.x,3.6);
    if(p.z>1||p.z<0||p.x<0||p.x>1)continue;
    const x=p.x*w,y=p.y*h-4*Math.sin(t*13);
    path(g,[[x-11,y-10],[x+11,y-10],[x,y+3],[x-11,y-10]],'#ff5427',paper,2);
   }
   if(opts.guide)dangerCue(g,sim,r,st,w,h,t);
   driftMeter(g,r,w,h,t,opts.motion);
   if(!sim.duo)titleCard(g,course,w,h,sim.t,skinny);
   message(g,r,w,h,sim.t,sim,opts,skinny,showTouch,controller);
   g.restore();
  }
  g.setTransform(1,0,0,1,0,0);
  if(sim.duo){
   g.fillStyle=paper;
   if(width/height>1.22)g.fillRect(Math.floor(width/2)-1,0,3,height);
   else g.fillRect(0,Math.floor(height/2)-1,width,3);
  }
 }
}
