import {forksFor} from './routes.mjs';
// Distances in metres. Each bearing is an absolute clockwise heading, in degrees.
export const tracks=[
 {
  id:0,name:"风车群岛",en:"BREEZE ISLES",region:"南风洋",condition:"晴空",level:1,
  length:3380, width:25, seed:1764, accent:"#22e5ef",target:57, song:"乘风放晴",
  line:"贴着灯塔切入内弯，第三座红桥后是冲刺直道。",
  turns:[[0,0],[225,0],[410,37],[650,37],[875,-26],[1000,-26],[1175,-63],[1410,-11],[1640,-11],[1810,48],[2000,48],[2240,-32],[2480,-32],[2650,22],[2760,22],[2910,-14],[3180,13],[3380,13]],
  bridges:[500,1470,2990],
  // Three ring arcs. The middle point in each triplet can be a high ring.
  lines:[[105,0,4,10],[413,11,5,-3],[753,-9,-13,-13],[1025,-10,-6,6],[1340,9,9,4],[1710,3,12,14],[2075,-8,-12,-14],[2430,-12,-1,10],[2755,9,-1,-9],[3090,-8,0,6]],
  ramps:[[610,-6],[1530,3],[2290,-12],[2925,-8]],
  flows:{1530:[6],2290:[-8,-2],2925:[-6,0,6]},
  stamps:[[505,-3,2.6],[1647,6,12],[2625,10,2.6]],
  blocks:[[936,6],[1235,-9],[1610,-11],[1890,-4],[2130,9],[2340,7],[2610,-5],[2880,11],[3055,9]],
  landmark:[[-1,154,1],[1,773,.9],[1,1405,1],[-1,2110,1],[1,2730,1],[-1,3270,1]],
 },
 {
  id:1,name:"赤霞峡谷",en:"EMBER GORGE",region:"红河谷",condition:"落日",level:2,
  length:3840,width:23,seed:5581,accent:"#ff9845",target:66,song:"落日穿梭",
  line:"红岩拱门下的连续弯道，留一点推进力给出弯。",
  turns:[[0,0],[170,0],[372,-54],[480,-54],[670,6],[810,6],[1000,65],[1210,16],[1380,16],[1575,-52],[1760,-52],[1980,32],[2080,32],[2300,-31],[2430,-31],[2650,54],[2800,54],[3000,-12],[3260,-12],[3440,40],[3590,0],[3840,0]],
  bridges:[410,1310,2210,3260],
  lines:[[108,0,-5,-10],[420,-9,-3,7],[823,9,12,9],[1080,1,-11,-13],[1410,-8,-12,-9],[1790,-4,7,12],[2090,7,-5,-11],[2420,-4,5,13],[2775,10,-3,-13],[3160,-7,-1,10],[3490,4,-3,-12],[3660,-12,-6,2]],
  ramps:[[637,5],[1230,-11],[1625,-6],[2290,-11],[2980,-13],[3340,11]],
  flows:{1230:[-7,-2,5],1625:[-4,4],2980:[-9,-2,6],3340:[10,6]},
  stamps:[[586,-8,2.6],[1418,5,12],[2710,10,2.6]],
  blocks:[[311,4],[475,12],[712,-10],[875,-8],[978,-4],[1160,7],[1290,4],[1510,4],[1684,9],[1850,-12],[2010,-1],[2185,5],[2345,5],[2470,-11],[2650,-6],[2750,-4],[2888,6],[3040,4],[3205,12],[3400,-5],[3568,11],[3710,9]],
  landmark:[],
 },
 {
  id:2,name:"极光冰湾",en:"AURORA FJORD",region:"北极圈",condition:"极光",level:3,
  length:4170,width:22,seed:4258,accent:"#58ffc2",target:73,song:"浮冰信号",
  line:"小心冰柱间的急弯。鲸尾扬起来时，看准下一个跳台。",
  turns:[[0,0],[130,0],[322,44],[480,44],[672,-28],[840,18],[995,18],[1210,-65],[1320,-65],[1510,22],[1680,48],[1810,48],[2050,-50],[2230,-50],[2450,31],[2560,31],[2740,-38],[2840,-38],[3020,12],[3110,12],[3280,64],[3490,-5],[3600,-5],[3770,-68],[4000,4],[4170,4]],
  bridges:[390,980,1755,2520,3130,3530],
  lines:[[99,0,3,10],[424,9,0,-9],[707,1,8,8],[1015,6,-5,-12],[1300,-10,0,10],[1600,12,5,0],[1900,-6,-11,-12],[2190,-6,1,9],[2450,11,3,-5],[2820,-8,0,10],[3180,10,9,3],[3370,-9,-11,-5],[3700,-11,-8,5],[3960,11,7,2]],
  ramps:[[278,9],[578,-11],[857,6],[1150,-12],[1475,11],[1740,-1],[2065,-12],[2590,-7],[3000,9],[3535,-7],[3855,9]],
  flows:{857:[8,3],1475:[10,6,0],2065:[-9,-1],3000:[4,0,6,11],3855:[8,2,-4]},
  stamps:[[777,-1,2.6],[1882,-10,2.6],[3239,6,12]],
  blocks:[[305,-9],[455,13],[550,10],[660,4],[750,-8],[944,-7],[1065,12],[1180,3],[1295,7],[1400,-8],[1520,-9],[1685,-10],[1790,13],[1970,3],[2110,3],[2280,-12],[2365,-5],[2505,-11],[2660,8],[2760,1],[2850,12],[3063,-9],[3185,-5],[3300,-12],[3455,9],[3560,9],[3670,4],[3780,13],[3890,-8],[4000,-11]],
  landmark:[],
 },
 {
  id:3,name:"月港霓虹",en:"MOONLIGHT PORT",region:"不夜港",condition:"月夜",level:4,
  length:4560,width:21,seed:8101,accent:"#ff74d6",target:80,song:"末班星轨",
  line:"穿过摩天轮脚下的水道，用连续空翻抢下夜赛冠军。",
  turns:[[0,0],[167,0],[332,-49],[470,-49],[632,26],[794,-30],[895,-30],[1128,61],[1270,61],[1460,-27],[1595,-27],[1770,25],[1895,25],[2075,-60],[2150,-60],[2360,33],[2450,33],[2600,-25],[2730,-25],[2940,54],[3075,54],[3320,-60],[3440,-60],[3650,39],[3750,39],[3920,-35],[4020,-35],[4270,45],[4400,8],[4560,8]],
  bridges:[362,806,1170,1540,1850,2150,2390,2700,3030,3415,3690,3980,4370],
  lines:[[104,0,-5,-9],[387,-8,-3,9],[664,5,-5,-10],[859,-6,2,10],[1140,9,8,1],[1440,-11,-8,-3],[1730,10,11,0],[2020,-11,-12,-9],[2320,8,10,2],[2560,-7,-11,-5],[2860,10,12,6],[3155,0,-10,-11],[3455,-8,2,10],[3760,2,-7,-11],[4075,0,10,11],[4330,-8,-8,-3]],
  ramps:[[270,-10],[545,10],[1000,11],[1300,-4],[1595,6],[1880,-4],[2170,-1],[2685,-4],[3000,6],[3300,-10],[3610,10],[3900,-11],[4220,9]],
  flows:{545:[9,4,-3],1000:[9,3,-2],1595:[8,1],2170:[5,10,6,-1],2685:[-1,6,11],3900:[-9,-2,6,12],4220:[6,-1,-7,-6]},
  stamps:[[731,-3,12],[1990,8,2.6],[4500,-5,12]],
  blocks:[[290,4],[397,9],[460,-11],[622,-6],[710,11],[820,8],[955,-9],[1030,-5],[1170,-6],[1294,11],[1380,10],[1480,8],[1600,-9],[1695,-5],[1800,-12],[1940,9],[2050,4],[2215,12],[2250,-13],[2400,-11],[2510,11],[2600,7],[2752,11],[2810,-8],[2930,-9],[3050,-12],[3130,12],[3260,6],[3370,5],[3520,-11],[3660,-6],[3750,-14],[3830,10],[3950,4],[4040,13],[4170,-8],[4280,-7],[4390,10],[4480,12]],
  landmark:[],
 }
];

export const fleet=[
 {name:"白隼",en:"KESTREL",no:"07",type:0,base:0xfaf9ed,paint:0xff481b,trim:0x19edff,style:"均衡型",spec:"轻快稳定，适合初次出海",max:56.2,acc:1,grip:1,lift:1, stats:[76,78,80]},
 {name:"电鳐",en:"MANTA",no:"22",type:1,base:0xffd22b,paint:0x152948,trim:0x36fff3,style:"灵巧型",spec:"转向敏捷，空中也能修正航线",max:54.6,acc:1.14,grip:1.18,lift:1.35,stats:[67,88,98]},
 {name:"夜鲨",en:"MAKO",no:"91",type:2,base:0x283068,paint:0xff2863,trim:0x6efaff,style:"极速型",spec:"直道极速更高，转弯要提早",max:59.4,acc:.90,grip:.87,lift:.86,stats:[97,69,64]},
 {no:"55",name:"薄荷汽水",en:"SODA",type:1,base:0x12d5a7,paint:0x14578e,trim:0xfffa93,need:3},
 {no:"16",name:"红珊瑚",en:"CORAL",type:0,base:0xef4556,paint:0xfffbee,trim:0xffd565,need:6},
 {no:"43",name:"紫电",en:"VIOLET",type:2,base:0x834bf6,paint:0xfdeffd,trim:0xff94ee,need:9},
 {no:"82",name:"海风纪念版",en:"CLUB SPECIAL",type:0,base:0x149afa,paint:0xffc225,trim:0xf7ffff,need:12},
 {no:"08",name:"紫潮",en:"UNDERTOW",type:0,base:0x7730b0,paint:0xbeff27,trim:0xff6f18,alarm:true},
 {no:"09",name:"熔火",en:"FIRE FIN",type:1,base:0xeb2119,paint:0xff8433,trim:0xa6ff71,alarm:true},
 {no:"06",name:"白昼",en:"PALE RAY",type:2,base:0xf1eee8,paint:0x428ae4,trim:0xff4637,alarm:true},
 {no:"00",name:"零时",en:"ECLIPSE",type:2,base:0x1a1432,paint:0xffe7cb,trim:0xff6935,alarm:true,secret:true}
];
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>t*t*(3-2*t);
export const rad=Math.PI/180;
export const tau=Math.PI*2;
export function rand(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
export const range=(rnd,a,b)=>lerp(a,b,rnd());
export const pick=(rnd,arr)=>arr[Math.floor(rnd()*arr.length)];
export const HEX=c=>'#'+c.toString(16).padStart(6,'0');
export const pad=(v,n=2)=>String(v).padStart(n,'0');
export function timeStr(s,short=false){
 if(s==null||!isFinite(s)) return short?'--:--.--':'--:--.---';
 const ms=Math.max(0,Math.round(s*1000));
 return pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+'.'+pad(ms%1000,3).slice(0,short?2:3);
}
export const distStr=l=>(l/1000).toFixed(2)+' km';

export class Course {
 constructor(id,mirror=false) {
  const def=tracks[id]; Object.assign(this,def);
  this.mirror=mirror;
  const sign=mirror?-1:1;
  this.objs=[];
  const add=(k,s,x,y=0,meta={})=>this.objs.push({k,s,x:x*sign,y,...meta});
  for(const [s,a,b,c] of def.lines){
   add('ring',s,a,2.9);add('ring',s+48,b,2.9);add('ring',s+96,c,2.9);
  }
  for(const [s,x] of def.ramps){
   const route=def.flows[s]||[];
   add('ramp',s,x,0,{wind:route.length>0});
   add('sky',s+46,x,11.6,{wind:route.length>0,first:true});
   route.forEach((d,i)=>add('sky',s+46+56*(i+1),d,11.8,{wind:i<route.length-1,bonus:true}));
   for(const o of this.objs)if(o.k==='ring'&&route.length>0&&o.s>s+40&&o.s<=s+96+56*route.length)o.alt=true;
  }
  def.stamps.forEach(([s,x,y],i)=>add('stamp',s,x,y,{slot:i}));
  for(const [s,x] of def.blocks)add('block',s,x);
  this.objs.sort((a,b)=>a.s-b.s);
  this.objs.forEach((o,i)=>o.index=i);
  this.rings=this.objs.filter(o=>o.k==='sky'||o.k==='ring');
  this.offset=160;
  const size=this.length+this.offset+650;
  const X=this.X=new Float64Array(size),Z=this.Z=new Float64Array(size),A=this.A=new Float64Array(size),W=this.W=new Float64Array(size);
  let x=0,z=this.offset,j=1,last=0;
  for(let i=0;i<size;i++){
   const s=i-this.offset;
   if(j<this.turns.length-1 && s>this.turns[j][0])j++;
   const [p,a]=this.turns[j-1], [q,b]=this.turns[j];
   const h=sign*lerp(a,b,smooth(clamp((s-p)/(q-p))))*rad;
   if(i){x+=Math.sin((h+last)/2);z-=Math.cos((h+last)/2)}
   X[i]=x;Z[i]=z;A[i]=last=h;
   W[i]=this.width+1.8*Math.sin(s*.013+id)+Math.sin(s*.021-id)+3*clamp(1-s/240);
  }
  this.forks=forksFor(this);
 }
 // A local orthonormal frame. Side offsets are positive on the driver's right.
 at(s,d=0,y=0,out={}){
  const n=clamp(s+this.offset,0,this.X.length-2), i=Math.floor(n),t=n-i;
  const h=lerp(this.A[i],this.A[i+1],t),co=Math.cos(h),si=Math.sin(h);
  out.x=lerp(this.X[i],this.X[i+1],t)+d*co;
  out.z=lerp(this.Z[i],this.Z[i+1],t)+d*si;
  out.y=y;out.h=h;out.co=co;out.si=si;out.w=lerp(this.W[i],this.W[i+1],t);
  return out;
 }
 heading(s){return this.A[clamp(Math.round(s)+this.offset,0,this.A.length-1)]}
 curve(s){return (this.heading(s+4)-this.heading(s-4))/8}
 edge(s){return this.W[clamp(Math.round(s)+this.offset,0,this.W.length-1)]}
}
