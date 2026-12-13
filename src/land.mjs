import * as T from 'three';
import {margin} from './routes.mjs';
import {Pen,blend,tint,put,mesh,add,mul} from './mesh.mjs';
import {tau,lerp,rad,rand,range,pick,clamp} from './courses.mjs';

const white=0xfaffff,slate=0x284159,ice=0xb6ebff,pearl=0xfff0ce;
const rockSets=[
 [0x144767,0x57717c,0x939285,0xd5c8aa,0x168365,0x48b955],
 [0x542349,0x984459,0xc4513b,0xf78646,0xae3837,0xfe9d4c],
 [0x12689b,0x1594ba,0x26b8ed,0x63d9ff,0xb3f6ff,0xecffff],
 [0x252d64,0x322a71,0x534091,0x774ba0,0x312369,0x286591]
];
function crown(g,x,y,z,r,h,colors,rnd,N=6){
 const a=rnd()*6,tip=[x+r*.22,y+h,z+r*.18],root=[x,y,z],ps=[];
 for(let j=0;j<N;j++){
  const t=a+j*tau/N;
  ps.push([x+Math.cos(t)*r,y+h*range(rnd,.32,.76),z+Math.sin(t)*r]);
 }
 for(let j=0;j<N;j++){
  const k=(j+1)%N;
  g.tri(root,ps[j],ps[k],colors[0]);g.tri(tip,ps[j],ps[k],colors[rnd()>.5?1:2]);
 }
}
function pine(g,x,y,z,h,rnd){
 g.cyl(x,y,z,h*.047,h*.34,0x535274,4);
 for(let j=0;j<3;j++){
  const w=h*(.218-j*.044);
  const base=y+h*(.13+j*.22);
  g.cyl(x,base,z,w,h*.46,pick(rnd,[0x17416a,0x137386,0x324479]),6,0);
  g.cyl(x,base+h*.073,z,w*.91,h*.421,0xb5e6ff,6,0);
 }
}
function palm(g,x,y,z,h,rnd){
 const tilt=range(rnd,-.26,.26)*h;
 g.rod([x,y,z],[x+tilt*.35,y+.5*h,z],.033*h,0x695355,5,.023*h);
 g.rod([x+tilt*.35,y+.5*h,z],[x+tilt,y+h,z],.024*h,0x97684a,5,.02*h);
 x+=tilt;y+=h;
 for(let j=0;j<9;j++){
  const a=j*tau/9+.14*rnd(),w=h*range(rnd,.29,.58),dx=w*Math.cos(a),dz=w*Math.sin(a);
  const p=[x+dx*.46,y+range(rnd,.08,.245)*h,z+dz*.46];
  const q=[x+dx,y+range(rnd,-.25,.17)*h,z+dz];
  const c=pick(rnd,[0x3ea248,0x3b9346,0x7dc433,0x339052,0x258746,0xafdb48]);
  for(const s of [-.145,.145]){
   const f=add(p,[dz*s,-h*.064,-dx*s]);
   g.tri([x,y,z],p,f,s>0?c:tint(c,.76));g.tri(p,f,q,s>0?tint(c,.86):c);
  }
 }
}
function house(g,x,y,z,w,snow,rnd){
 const d=w*.78,h=w*.56,side=snow?pick(rnd,[0xbb3743,0xf05c39,0x42397d]):pick(rnd,[pearl,white,0xffdfa6]);
 const roof=snow?0xdafbff:pick(rnd,[0xdd4d37,0xff7928,0xe86d37]);
 g.box(x,y+h*.5,z,w,h,d,side);
 g.box(x,y+h,z,w*1.09,.16,d*1.12,snow?0x3a4670:0xb9543c);
 g.box(x-w*.26,y+h*1.4,z-.13*w,w*.12,w*.42,w*.11,slate);
 for(const s of [-1,1]){
  const a=[x-.56*w,y+h,z+s*d*.59],b=[x+.56*w,y+h,z+s*d*.59];
  const c=[x+.56*w,y+h+w*.29,z],e=[x-.56*w,y+h+w*.29,z];
  g.quad(a,b,c,e,tint(roof,s<0?.77:1));g.tri(a,e,[a[0],y+h,z],side);g.tri(b,c,[b[0],y+h,z],side);
  for(let k=-1;k<=1;k++){
   g.box(x+k*w*.29,y+h*.48,z+s*d*.505,w*.14,h*.47,.06,snow?0xffd179:0x30567a,0);
  }
  g.box(x+s*w*.504,y+h*.55,z,w*.02,h*.45,w*.19,snow?0xffde73:slate,0);
 }
}
function tower(g,h=26){
 const red=0xf34032,w=4;
 g.cyl(0,0,0,w+2,1,slate,12);
 for(let j=0;j<5;j++)g.cyl(0,h*j/5+.74,0,w-j*.28,h/5,j%2?red:white,12,w-(j+1)*.28);
 for(let k=0;k<4;k++){
  g.box(0,h*(k+.68)*.2,3.78-k*.28,1.03,2.2,.34,slate);
 }
 g.cyl(0,h+.4,0,3.86,1.1,slate,14,3.97);
 g.cyl(0,h+1.5,0,2.87,4.1,0xffe583,12);
 g.cyl(0,h+5.2,0,3.43,2.91,red,12,.51);
 g.cyl(0,h+7.8,0,.19,2.8,slate,6);
 for(let k=0;k<12;k++){
  const t=k*tau/12;
  g.cyl(Math.cos(t)*2.85,h+1,Math.sin(t)*2.85,.12,4.7,slate,4);
 }
}
// A ring mesh with irregular strata. Heights and radii differ for sedimentary
// mesas, blue ice, limestone stacks and the headlands behind the city.
function island(g,rnd,id,r,h,far=false,flat=false){
 const cs=rockSets[id],N=far?9:(id===2?12:15);
 const offX=id===2&&!flat?range(rnd,-.5,.5)*r:0,offset=rnd()*tau;
 const profile=Array.from({length:N},()=>range(rnd,.85,1.14));
 const rows=id===1?[[0,1.07,0],[.14,.93,1],[.27,.75,2],[.31,.73,4],[.59,.68,2],[.66,.62,3],[.83,.61,2],[.86,.595,4],[.98,.59,3],[1,.49,5]]:
  id===2&&!flat?[[0,1.05,0],[.12,.85,1],[.72,.45,2],[.98,.14,4],[1,.07,5]]:
  [[0,1.1,0],[.105,.975,1],[.26,.922,2],[.67,.79,2],[.84,.73,3],[.88,.755,4],[1,.53,5]];
 const skip=far&&id!==2;
 let prev,foot;
 for(let i=0;i<rows.length;i++){
  if(skip&&i%2===0&&i!==0)continue;
  const [k,size,p]=rows[i];
  const top=i===rows.length-1;
  const row=profile.map((v,j)=>{
   const a=j*tau/N+offset;
   const radius=size*r*v*range(rnd,.935,1.05);
   const by=top&&flat?1:k*range(rnd,id===1?.985:.85,id===1?1.015:1.06);
   return [radius*Math.cos(a)+offX*k,i===0?-1.3:h*by,radius*Math.sin(a)];
  });
  if(prev){
   for(let j=0;j<N;j++){
    const m=(j+1)%N;
    const light=clamp(.86+Math.cos(j*tau/N+offset-1.81)*.31,.52,1.21);
    const sun=light>1;
    let col=cs[p];
    if(id===2&&p<5)col=pick(rnd,cs.slice(Math.max(0,p-2),Math.min(6,p+2)));
    if(id===0&&p===3&&rnd()<.37)col=cs[4];
    if(id===1&&sun)col=blend(col,0xffc56c,.23);
    const color=tint(col,light*range(rnd,.89,1.12));
    g.tri(prev[j],prev[m],row[j],color);g.tri(row[j],row[m],prev[m],tint(color,range(rnd,.86,1.14)));
    if(id===0&&!far&&i===3){
     const x=row[j][0],z=row[j][2],y=row[j][1];
     const size=r*range(rnd,.058,.178);
     if(rnd()<.71){
      const point=[x*1.16,.84*y,z*1.16];
      const foot=[x*1.28,.22,z*1.28];
      g.tri(prev[j],foot,point,tint(color,1.26));g.tri(prev[m],foot,point,tint(color,.94));
      g.tri(row[j],point,prev[m],tint(color,.78));
     }
     if(rnd()<.72)crown(g,x*1.061,y*.28,z*1.061,size*1.35,size*.98,[0x0c6651,0x149055,0x52b54e],rnd);
     if(rnd()<.63)crown(g,x*.966,y*.94,z*.966,size*1.55,size,[0x116d4e,0x2cac58,0x8bc33e],rnd);
    }
   }
  }else foot=row;
  if(top)for(let j=0;j<N;j++)g.tri(row[j],row[(j+1)%N],[offX,h,0],tint(cs[5],range(rnd,.88,1.10)));
  prev=row;
 }
 if(!far)for(let j=0;j<N;j++){
  const m=(j+1)%N,a=foot[j],b=foot[m];
  const v=(p,k)=>[p[0]*k,.245,p[2]*k];
  g.quad(v(a,.92),v(b,.93),v(b,1.018),v(a,1.02),[0x85f7ec,0xffb584,0x65e7ff,0x7086ef][id]);
  if(rnd()>.27)g.tri(v(a,1.01),v(b,1.015),v(a,1.08),id===1?pearl:0xd4ffff);
 }
}
function mill(env,g,frame,s,y,scale=1){
 g.set(frame,0,scale);
 const h=y/scale;
 g.cyl(0,h,0,1.87,35,white,9,.81);g.cyl(0,h,0,2.22,2,slate,10);
 g.box(0,h+35,0,2.9,2.67,5.22,0xf4f7ee);
 const p=new Pen();
 for(let j=0;j<3;j++){
  const a=j*tau/3;
  const pt=(x,y,z)=>[x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a),z];
  const f=pt(-.34,0,0),h=pt(.49,0,.15),k=pt(1.73,6,0),tip=pt(-.08,20,-.56);
  p.quad(f,h,k,pt(-.55,7,0),0xbad2e9);
  p.quad(pt(-.55,7,0),k,pt(.6,17,-.41),pt(-.22,17,-.4),white);
  p.tri(pt(-.22,17,-.4),pt(.6,17,-.41),tip,0xff573c);
 }
 p.rod([0,0,-.54],[0,0,1.48],1.44,white,8,.32,1,true);
 env.motion(p,s,{...frame,y:frame.y+y+scale*35,z:frame.z+3*scale},o=>{o.scale.setScalar(scale)},(o,t)=>o.rotation.z=.17*s+t*.68);
}
function balloon(env,s,f,rnd,scale){
 const p=new Pen(),N=16;
 const red=pick(rnd,[0xff4f35,0x24629b,0x22caca,0xec5574,0x814dac,0xfb5f1f]);
 const gold=pick(rnd,[0xffce53,0xffefac,0xfef1da]);
 let prev;
 for(const [y,r] of [[0,1.87],[5,5.5],[9.5,7.71],[12,7.9],[15.4,7],[18.5,4.2],[19.68,.7]]){
  const ring=[];
  for(let i=0;i<N;i++)ring.push([Math.cos(i*tau/N)*r,y,Math.sin(i*tau/N)*r]);
  if(prev)for(let i=0;i<N;i++){
   const j=(i+1)%N,amt=.89+.17*Math.sin(i*tau/N);
   p.quad(prev[i],prev[j],ring[j],ring[i],tint((i%2===0)!==(y===9.5)?red:gold,amt));
  }
  prev=ring;
 }
 p.box(0,-3.4,0,2.45,1.39,2.42,0x834e3c);
 p.box(0,-1.3,0,1.22,1.9,1.22,0xffdd32,0);
 for(const x of [-1,1])for(const z of [-1,1])p.rod([x*1.1,-3,z*1.1],[x*1.45,0,z*1.45],.072,slate,3);
 env.motion(p,s,f,o=>o.scale.setScalar(scale),(o,t)=>{o.position.y=f.y+Math.sin(t*.35+s)*3;o.position.x=f.x+Math.sin(t*.087+s)*8});
}
function sail(g,x,y,z,size,c){
 const t=size;
 g.rod([x-2.8*t,y+.31*t,z],[x+2.8*t,y+.48*t,z],.89*t,white,6,.21*t,1,true);
 g.cyl(x,y,z,.071*t,7.1*t,slate,5);
 g.tri([x-.1*t,y+7*t,z],[x-.1*t,y+1.49*t,z],[x-2.49*t,y+1.49*t,z],white);
 g.tri([x+.11*t,y+6.6*t,z],[x+.12*t,y+1.24*t,z],[x+2.12*t,y+1.24*t,z],c);
}
function midrise(g,rnd,x,y,z,w,d,h,detail){
 const panel=pick(rnd,[0x17265a,0x363078,0x1d477a,0x262957,0x372362,0x22468d]);
 const neon=pick(rnd,[0x32e1ff,0xff4cb9,0xfbbc66,0xb756ff,0x48ffee,0xf472b8]);
 g.box(x,y+h*.5,z,w,h,d,panel);
 if(rnd()>.45)g.box(x,y+h+.15*h*.5,z,w*.79,h*.15,d*.79,tint(panel,.7));
 if(rnd()>.58){
  g.cyl(x,h+y,z,.38,h*.32,0x314064,5,.17);
  g.box(x,y+h*1.32,z,.59,1,.59,0xff447a,0);
 }
 const rows=Math.floor(h/(detail?3.21:6));
 for(let i=1;i<rows;i++){
  if(rnd()>.80)continue;
  const col=rnd()>.85?0xffecad:tint(neon,range(rnd,.46,.89)),len=w*range(rnd,.28,.94);
  const offset=(w-len)*range(rnd,-.41,.41);
  const Y=y+h*(i/rows);
  g.quad([x+offset-len/2,Y,z+d*.502],[x+offset+len/2,Y,z+d*.502],[x+offset+len/2,Y+.77,z+d*.502],[x+offset-len/2,Y+.77,z+d*.502],col);
  if(detail)for(const a of [-1,1]){
   const edge=x+w*.502*a;
   g.quad([edge,Y,z-d*.42],[edge,Y,z+d*.46],[edge,Y+.52,z+d*.46],[edge,Y+.52,z-d*.42],col);
  }
 }
 g.box(x,y+h-.27,z,w+.51,.74,d+.51,neon,0);
 if(detail)g.box(x-w*.448,y+h*.5,z+d*.503,.42,h,.24,neon,0);
}
function pier(g,rnd,h,snow){
 g.box(0,h,0,23,1.1,9,snow?ice:0x51518b);
 for(let k=-2;k<=2;k++)for(let j of [-1,1])g.cyl(k*5,-1,j*3.34,.43,h+1,0x533747,6);
 if(snow)for(let k=-1;k<=1;k++)house(g,k*6.3,h+.55,0,5.5,true,rnd);
 else {
  for(let k=-1;k<=1;k++)g.box(k*7,h+3,0,6.62,5,7,pick(rnd,[0xff705d,0x354eaa,0x7c90c0]));
  g.box(0,h+.1,4.54,23,.26,.23,0x8effff,0);
 }
}
// Reject placement if another portion of the river would cut through the island.
function safeRadius(c,f,s){
 let r=1e5;
 for(let t=Math.max(-40,s-450);t<s+450&&t<c.length+145;t+=10){
  const i=Math.floor(t+c.offset);
  const dx=f.x-c.X[i],dz=f.z-c.Z[i];
  const side=Math.sign(dx*Math.cos(c.A[i])+dz*Math.sin(c.A[i]));
  r=Math.min(r,Math.hypot(dx,dz)-margin(c,t,side));
 }
 return r;
}
export function terrain(env,g,start,end,section){
 const c=env.course,id=c.id,rnd=rand(c.seed*177+section*911);
 const flip=c.mirror?-1:1;
 for(const d of [-1,1]){
  const side=d*flip;
  const S=start+range(rnd,12,48);
  // Back layer of silhouettes gives the changing horizon depth.
  const f=c.at(S,side*range(rnd,162,229));
  const R=Math.min(91,safeRadius(c,f,S)*.73);
  if(R>22&&id!==3&&(id!==0||rnd()>.33)&&!c.bridges.some(b=>Math.abs(b-S)<R*.86)){
   g.set(f);island(g,rnd,id,R,range(rnd,28,id===0?88:154),true);
  }
  if(id===3){
   for(let k=0;k<7;k++){
    const s=start+range(rnd,0,170),fg=c.at(s,side*range(rnd,86,224));
    if(safeRadius(c,fg,s)<25||c.bridges.some(b=>Math.abs(b-s)<22))continue;
    g.set(fg);midrise(g,rnd,0,0,0,range(rnd,13,27),range(rnd,15,29),range(rnd,32,142),false);
   }
   for(let k=0;k<4;k++){
    const s=start+k*40,fg=c.at(s,side*range(rnd,49,80));
    if(safeRadius(c,fg,s)<16||c.bridges.some(b=>Math.abs(b-s)<19)||[220,1420,2788,4140].some(b=>Math.abs(b-s)<40))continue;
    g.set(fg);midrise(g,rnd,0,0,0,range(rnd,11,22),19,range(rnd,17,83),true);
   }
   if((section+d)%3===1){g.set(c.at(S,side*(margin(c,S,side)+17)),side*1.57);pier(g,rnd,3,false)}
   continue;
  }
  if(id===0&&(section*3+d+1)%4===0){
   g.set(c.at(S,side*(margin(c,S,side)+28)),rnd()-.5);
   sail(g,0,0,0,1.6,0xff8a29);sail(g,d*10,0,10,1.14,0xff3348);
   continue;
  }
  for(let k=0,n=id===0?2:3;k<n;k++){
   const s=start+(k+range(rnd,.16,.71))*(end-start)/n;
   if(id===0&&c.landmark.some(a=>Math.abs(a[1]-s)<50&&d===a[0]))continue;
   if(id===1&&k===2&&rnd()<.49)continue;
   if(id===2&&s%680<97)continue;
   const village=id===2&&(section+k+d)%5===2;
   if(id===2&&[[253,1],[848,-1],[1721,1],[2560,-1],[3460,1],[3905,-1]].some(([b,ds])=>ds===d&&Math.abs(b-s)<75))continue;
   const radius=range(rnd,id===0?17:11,id===1?42:37);
   const frame=c.at(s,side*(c.edge(s)+1.22*radius+range(rnd,3,id===1?25:27)));
   const clearance=Math.min(...c.bridges.map(b=>Math.abs(b-s)));
   const r=Math.min(safeRadius(c,frame,s)/1.34,radius,(clearance-5)*.76);
   if(r<7)continue;
   const h=village?10:range(rnd,id===0?6:9,id===0?Math.min(44,r*1.68):id===1?Math.min(96,r*3.85):71);
   g.set(frame);
   island(g,rnd,id,r,h,false,village||id===0);
   if(id===2){
    if(village){
     for(let m=0;m<9;m++)pine(g,range(rnd,-.41,.42)*r,h*.955,range(rnd,-.34,.34)*r,range(rnd,6,15),rnd);
     g.set(c.at(s,side*(margin(c,s,side)+14)),side*Math.PI*.5);
     pier(g,rnd,3,true);
    }
   }else if(id===0){
    for(let i=0;i<25;i++){
     const a=rnd()*tau,w=r*range(rnd,.21,.64),x=Math.cos(a)*w,z=Math.sin(a)*w;
     crown(g,x,h*.74,z,r*range(rnd,.101,.25),range(rnd,4.1,9.3)+h*.12,[0x116c54,0x389644,pick(rnd,[0x74be42,0x46ac36,0x2eac7d])],rnd);
    }
    for(let t=0;t<3;t++)palm(g,side*(.11*t-.1)*r,h*.96,r*(t*.25-.21),range(rnd,5,10),rnd);
    if((section+d+k)%3===1){
     mill(env,g,frame,s,h,range(rnd,.84,1.35));
    }else if(rnd()<.49){
     house(g,0,h,0,7,false,rnd);
     if(r>21)house(g,-7,h,-1,6,false,rnd);
    }
   }else{
    for(let m=0;m<4;m++){
     const x=range(rnd,-.39,.39)*r,z=range(rnd,-.31,.31)*r;
     crown(g,x,h*.97,z,2,3,[0x5b3151,0x865139,0xdda734],rnd);
    }
   }
  }
  // Low shoals are intentionally separated from the marked course.
  for(let j=0;j<4;j++){
   const s=start+range(rnd,0,end-start);
   const frame=c.at(s,side*(margin(c,s,side)+range(rnd,9,18)));
   g.set(frame);
   const r=range(rnd,1,4.6);
   crown(g,0,-1,0,r,r+.7,id===2?[0x34abdd,ice,white]:rockSets[id].slice(1,4),rnd);
   if(id===2)g.cyl(0,-.85,0,r*1.27,1.1,ice,5,r*1.19);
  }
  if(id===1&&rnd()<.87)balloon(env,S,c.at(S,side*range(rnd,26,108),range(rnd,28,78)),rnd,range(rnd,.75,1.69));
 }
 for(const [side,s,z] of c.landmark)if(s>=start&&s<end){
  const f=c.at(s,side*flip*(margin(c,s,side*flip)+41));
  g.set(f,0,z);island(g,rnd,0,25,12,false,true);
  const a=c.at(s,side*flip*(margin(c,s,side*flip)+41),12);g.set(a);tower(g);
  house(g,-.32*25,0,3,6,false,rnd);
  palm(g,6,0,4,9,rnd);palm(g,4,0,6,7,rnd);
 }
 g.set();
}

// Exposed for the in-engine title sequence and the course postcards.
export {island,mill,palm,tower as lighthouse,house,midrise,crown,pine,sail,balloon};