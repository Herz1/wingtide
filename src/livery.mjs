import * as T from 'three';
import {marks} from './marks.mjs';
import {canvasTex} from './mesh.mjs';
import {fleet,HEX} from './courses.mjs';
const cache=new Map();
export const crests=['feather','bolt','meteor','droplet','sun','butterfly','compass','atom-2','flame','diamond','assembly'];
export const itemMark=['help-hexagon','bolt','shield-check','chart-bubble','magnet','assembly','direction-arrows','ghost-2'];
export function symbol(name,css=''){
 return '<svg viewBox="0 0 24 24" class="ico '+css+'" fill="currentColor" aria-hidden="true"><path d="'+marks[name]+'"/></svg>';
}
export function print(g,name,x,y,s,col,rot=0){
 if(!cache.has(name))cache.set(name,new Path2D(marks[name]));
 g.save();g.translate(x,y);g.rotate(rot);g.scale(s/24,s/24);g.translate(-12,-12);g.fillStyle=col;g.fill(cache.get(name));g.restore();
}
const ink='#101f34',paper='#fffcf3';
export function racingPrint(index){
 const f=fleet[index];
 return canvasTex(1024,768,(g,w,h)=>{
  // Top view x spans ±4m, z spans ±4.5m. The lower strip is a lateral
  // projection for the dark flotation rails. Alpha is a paint mask.
  const base=HEX(f.base),accent=HEX(f.paint),light=HEX(f.trim);
  const dark=[2,5,7,10].includes(index);
  const text=dark?paper:ink;
  const badge=crests[index],red=f.alarm;
  function polygon(c,points){
   g.fillStyle=c;g.beginPath();for(const [i,j] of points)g.lineTo(i,j);g.closePath();g.fill();
  }
  function letters(value,size,x,y,c,align='center',slant=-.154){
   g.save();g.translate(x,y);g.transform(1,0,slant,1,0,0);g.fillStyle=c;
   g.font='900 '+size+'px Race,Impact,sans-serif';g.textAlign=align;g.fillText(value,0,0);g.restore();
  }
  function lines(x,y,w,h,count,col,sign=-1){
   for(let k=0;k<count;k++){
    const scl=w/count,a=x+k*scl;
    polygon(col,[[a,y],[a+scl*.58,y],[a+scl*.58+sign*h*.47,y+h],[a+sign*h*.47,y+h]]);
   }
  }
  g.save();g.beginPath();g.rect(0,0,w,576);g.clip();
  for(const side of [-1,1]){
   g.save();g.translate(512,288);g.scale(side,1);
   const dx=(f.type===1?1.28:f.type===2?.82:1.03)*128;
   // Bow chevrons, chine flashes, broken pinstripes, port/starboard ID.
   const bias=f.type===1?24:f.type===2?-18:0;
   g.save();g.translate(dx,bias);
   if(f.type===0){
    polygon(text,[[-31,-48],[-13,-160],[-9,-174],[-17,-121],[-24,-59],[-31,-13]]);
    polygon(accent,[[9,-46],[24,-139],[46,-106],[36,-90],[29,-35]]);
    polygon(base,[[7,-100],[20,-164],[22,-142],[12,-101]]);
   }
   if(f.type===1){
    for(let k=-3;k<=3;k++)polygon(accent,[[k*11,-133],[k*11+9,-118],[k*11-9,-64],[k*11-14,-72]]);
    polygon(ink,[[-53,4],[-45,-33],[43,-128],[30,-36],[17,-29],[-4,57]]);
   }
   if(f.type===2){
    for(let dx of [0,14,34])polygon(accent,[[dx-35,-43],[dx-11,-168],[dx+13,-101],[dx+5,-62]]);
    polygon(text,[[-19,-126],[18,-168],[21,-149],[-34,-97]]);
   }
   polygon(ink,[[27,-50],[54,-97],[47,-44],[38,1],[22,40]]);
   polygon(light,[[34,-43],[40,-57],[40,-39],[29,-13]]);
   g.restore();
   // Wing outboard chevrons and engine identification stripes.
   const outer=128*(f.type===1?3.31:f.type===2?2.64:2.88);
   const zBias=f.type===1?-15:f.type===2?39:0;
   g.save();g.translate(outer,zBias);
   g.fillStyle=accent;g.fillRect(-42,37,84,12);
   g.fillStyle=text;g.fillRect(-42,52,84,5);g.fillRect(-42,18,84,3);
   lines(-35,61,77,11,red?6:4,text);
   print(g,badge,0,-6,38,text);
   g.restore();
   polygon(accent,[[outer-90,32],[outer-78,18],[outer-50,32],[outer-57,52]]);
   if(red)lines(182,72,154,22,7,'#060910');
   g.restore();
   const x=512+side*dx;
   g.save();g.translate(x,0);
   g.fillStyle=ink;g.fillRect(-35,332,70,51);
   g.fillStyle=accent;g.fillRect(-35,332,70,4);
   letters('WT',19,1,354,paper);
   letters(f.no,25,0,378,'#f2fcff','center',-.19);
   g.restore();
  }
  // Club emblem in a circular nose patch and a compressed stencil number.
  g.fillStyle=paper;g.beginPath();g.arc(512,146,29,0,Math.PI*2);g.fill();
  print(g,badge,512,146,45,ink,-.1);
  g.fillStyle=ink;g.fillRect(498,179,28,4);
  g.save();g.translate(512,113);g.rotate(Math.PI);letters(f.no,27,0,10,ink);g.restore();
  g.fillStyle=ink;g.fillRect(470,409,84,10);
  letters(red?'TIDE / R':'WINGTIDE',11,512,418,light);
  g.restore();
  for(const side of [-1,1]){
   g.save();g.translate(512,624+(side<0?95:0));
   g.scale(-side,1);
   polygon(accent,[[-436,-16],[-269,-45],[238,-49],[451,28],[192,8],[-256,-7]]);
   polygon(ink,[[-399,-16],[-110,-34],[124,-29],[161,39],[-273,42]]);
   polygon(light,[[114,-35],[155,-35],[270,5],[184,-4]]);
   for(let k=0;k<3;k++)polygon(ink,[[222+k*32,32],[255+k*32,4],[278+k*32,4],[244+k*32,32]]);
   print(g,badge,-168,5,60,paper);
   letters(f.no,73,-80,31,paper);
   letters(red?'RE:8':'WT',46,36,25,light);
   g.restore();
  }
 });
}
