import * as T from 'three';
import {clamp,lerp,rand,tau} from './courses.mjs';
import {mesh,vec} from './mesh.mjs';
import {oceanNoise} from './sea.mjs';
import {gateColors,DRIFT_READY,DRIFT_FULL} from './feel.mjs';

// Rewrite two dynamic buffers per frame. Neither the wake nor the spray allocates
// one scene object per particle. The wake samples the fixed physics timeline.
class Ink {
 constructor(scene,points=false){
  this.points=points;
  const N=points?6800:15840;
  this.positions=new Float32Array(3*N);this.colors=new Uint8Array(4*N);this.sizes=new Float32Array(N);
  const a=this.g=new T.BufferGeometry();
  a.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
  a.setAttribute('rgba',new T.BufferAttribute(this.colors,4,true).setUsage(T.DynamicDrawUsage));
  a.setAttribute('scale',new T.BufferAttribute(this.sizes,1).setUsage(T.DynamicDrawUsage));
  const m=new T.ShaderMaterial({
   uniforms:{uHeight:{value:700},tNoise:{value:oceanNoise()},uTime:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
    uniform float uHeight;attribute vec4 rgba;attribute float scale;varying vec4 vColor;varying vec3 vFoam;
    void main(){
     vColor=rgba;vFoam=vec3(position.xz,scale);
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(uHeight*scale/max(1.,-p.z),1.,72.);
    }`,
   fragmentShader:`
    varying vec4 vColor;varying vec3 vFoam;uniform float uTime;uniform sampler2D tNoise;
    void main(){
     gl_FragColor=vColor;
     #ifdef DOTS
     vec2 p=gl_PointCoord-.5;
     float d=dot(p,p);
     float core=1.-smoothstep(.0,.085,d),halo=1.-smoothstep(.02,.247,d);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),core*.62);
     gl_FragColor.a*=halo*halo*.72+core*.5;
     #else
     if(vFoam.z<.06){
      vec2 p=vFoam.xy;
      vec3 a=texture2D(tNoise,p*.29+uTime*vec2(.066,-.073)).rgb;
      vec3 b=texture2D(tNoise,p*vec2(.89,.48)+a.rg*.135).rgb;
      float surf=b.r*.28+b.g*.2+a.b*.34+a.g*.18;
      gl_FragColor.a*=.12+smoothstep(.34,.65,surf)*.96;
     }
     #endif
    }`,defines:points?{DOTS:1}:{}
  });
  this.o=points?new T.Points(a,m):new T.Mesh(a,m);
  this.o.frustumCulled=false;this.o.renderOrder=points?6:4;
  scene.add(this.o);this.n=0;
 }
 start(){this.n=0}
 v(x,y,z,c,a,s=.1){
  const i=this.n++,k=i*3,p=this.positions;
  p[k]=x;p[k+1]=y;p[k+2]=z;
  const j=i*4,q=this.colors;
  q[j]=c>>16;q[j+1]=c>>8&255;q[j+2]=c&255;q[j+3]=clamp(a*255,0,255);
  this.sizes[i]=s;
 }
 quad(a,b,c,d,col,alpha,feather=false){
  const edge=feather?.066:1,s=feather?.01:.1;
  this.v(...a,col,alpha*edge,s);this.v(...b,col,alpha,s);this.v(...c,col,alpha,s);
  this.v(...a,col,alpha*edge,s);this.v(...c,col,alpha,s);this.v(...d,col,alpha*edge,s);
 }
 end(h){
  if(this.n>this.sizes.length)console.error('FX buffer overflow',this.n);
  const len=Math.min(this.n,this.sizes.length);
  for(const attr of Object.values(this.g.attributes)){
   attr.clearUpdateRanges();attr.addUpdateRange(0,len*attr.itemSize);attr.needsUpdate=true;
  }
  this.o.material.uniforms.uHeight.value=h;
  this.g.setDrawRange(0,len);this.o.visible=len>0;
 }
}

function elt(c,r){
 const f=c.at(r.s,r.x);
 f.co=Math.cos(f.h+r.yaw);f.si=Math.sin(f.h+r.yaw);
 f.y=r.y;f.v=r.v;f.lean=r.mech?r.roll*.63:r.lean;f.thrust=r.thrust;f.pitch=r.pitch;
 f.kick=r.kick;f.heat=r.heat;f.dx=r.dx;f.tone=r.driveColor;f.drift=r.drift;f.glow=r.triple;
 f.span=[2.88,3.31,2.64][r.model]||2.88;
 return f;
}
function local(f,x,y,z){
 return [f.x+f.co*x-f.si*z,y,f.z+f.si*x+f.co*z];
}
export class Spray {
 constructor(scene,race){
  this.race=race;this.tri=new Ink(scene);this.dot=new Ink(scene,true);
  this.history=race.racers.map(()=>[]);
  this.horizon=race.course;
  this.spark=[];
  this.seed=rand(race.course.seed);
  const rnd=rand(541);
  this.grains=Array.from({length:260},()=>[rnd(),rnd(),rnd(),rnd()]);
 }
 record(){
  const sim=this.race;
  for(const r of sim.racers){
   const past=this.history[r.id];
   past.unshift(elt(sim.course,r));
   if(past.length>30)past.pop();
  }
 }
 burst(r,kind){
  if(kind==='ring')return;
  const p=elt(this.race.course,r);
  p.y+=1;
  this.spark.push({p,born:this.race.t,kind});
  if(this.spark.length>18)this.spark.shift();
 }
 shatter(r,view,quality,motion){
  const o=r.lastGate,age=r.hitAge,hero=r===view,sim=this.race;
  const paint=gateColors[o.palette],tr=this.tri,dots=this.dot;
  const power=o.amp,level=clamp(motion,.18,1.12),front=sim.course.at(o.s,o.x);
  const charge=clamp(1-age/.57),strength=charge*(hero?1:.6)*level;
  const n=hero?(quality>0?82:45):21;
  const radius=5.65,angle=(o.i*.27)%tau;
  for(let j=0;j<n;j++){
   const [u,v,b,z]=this.grains[j+31],a=j/n*tau+angle+.116*u;
   const life=.18+.35*b;
   if(age>life)continue;
   const progress=age/life,alpha=strength*clamp(1-progress*progress)*(.62+z*.38);
   // Chipped facets keep a fraction of the boat's velocity. The first
   // shards travel with it and the larger sectors peel off into the wake.
   const R=radius+age*(1.25+8.4*v)-(1-b)*.69;
   const th=a+age*(.42+z*.47);
   const cs=Math.cos(th),sn=Math.sin(th);
   const forward=(r.s-o.s)*(.95-.65*u*u);
   const pos=sim.course.at(o.s+forward,o.x+(r.x-o.x)*progress*.52);
   const py=o.y+age*(v*4-1)-age*age*7.2;
   const y=py+R*sn;
   if(y<.12)continue;
   const size=(.044+u*.134)*(1.1-progress)*(.82+.5*power);
   const pt=local(pos,cs*R,y,.17+age*z);
   const color=paint[j%3];
   dots.v(...pt,j%3?paint[2]:0xffffff,alpha,size*1.41);
   const length=(.24+2.77*z*z)*(1.+power)*clamp(age*21+.13);
   const pa=local(pos,cs*R-sn*size,y+cs*size,age*z);
   const pb=local(pos,cs*R+sn*size,y-cs*size,.11+age*z);
   const pc=local(pos,cs*(R+.27)+sn*.14,y+sn*.62,length);
   tr.v(...pa,color,alpha);tr.v(...pb,paint[2],alpha);tr.v(...pc,color,.02);
   if(hero&&j%4===1){
    const d=R+.26;
    tr.v(...pt,paint[1],alpha);tr.v(...pa,0xffffff,.81*alpha);
    tr.v(...local(pos,d*cs-sn*.32,y+.21*sn+.24*cs,-.097),color,.67*alpha);
   }
  }
  if(age<.29){
   const open=clamp(age/.29),fade=level*(1-open)**1.4;
   for(let j=0;j<16;j++){
    const a=tau*j/16+age*1.07,rr=5.4+age*(6+j%4);
    const da=.16+.079*Math.cos(j*11);
    const pt=(v,k,h)=>local(front,k*Math.cos(v),o.y+k*Math.sin(v),h);
    if(o.y+rr*Math.sin(a)<.35)continue;
    const disp=-Math.min(19,r.s-o.s)*(.6-.08*(j%4)),width=.19+.29*open;
    tr.quad(pt(a,rr,disp),pt(a+da,rr,disp),pt(a+da,rr+width,disp+.26),pt(a,rr+width,disp+.26),paint[1],fade);
    tr.quad(pt(a+.056,rr-.13,disp),pt(a+da,rr-.13,disp),pt(a+da,rr-.02,disp+.1),pt(a+.056,rr-.02,disp+.1),0xfffff1,.93*fade);
   }
  }
 }
 boil(r,t,quality,motion){
  const hero=r.human,pt=elt(this.race.course,r),gas=r.thrust;
  const slide=clamp(r.drift*2.1),heat=clamp(r.kick*(.38+.62*motion)+r.triple*.54);
  const intensity=clamp(gas*.74+heat+slide);
  const palette=gateColors[slide>.53?'drift':r.triple>0?'triple':heat>.14?r.driveColor:'jet'];
  const down=clamp(1-r.y*1.6),n=hero?(quality?42:27):8;
  for(const dir of [-1,1]){
   const tilt=dir*Math.cos(pt.lean),y=pt.y+1.07+Math.sin(pt.lean)*dir*pt.span-r.pitch*1.4;
   for(let j=0;j<n;j++){
    const [b,k,a,m]=this.grains[(j+(dir===1?36:0)+r.id*35)%260];
    const f=(b+r.ribbonClock*(.97+.58*k))%1;
    const l=(1.42+a*3.51)*f,x=pt.span*tilt+dir*(f*.78+(a-.5)*.26);
    const h=y+(k-.37)*(.32+2.14*f),z=1.51+l;
    if(h<.1)continue;
    const alpha=clamp((1-f)*intensity*(.46+.54*motion));
    const c=palette[j%3];
    const base=local(pt,x,h,z);
    this.dot.v(...base,c,alpha,.021+.095*m);
    if(j%2===0){
     this.tri.v(...base,palette[2],alpha);
     this.tri.v(...local(pt,x+dir*(.026+.041*a),h+.06,z),c,alpha);
     this.tri.v(...local(pt,x+dir*.06,h+.021,z+.16+1.56*m*f),c,0);
    }
    if(j%3===1&&down>.1){
     const k=dir*(1.68+a*2.69+f*(1.22+2.35*slide)),height=.24+.6*f*m;
     const near=local(pt,k,height,1.5+l*.94);
     this.tri.v(...near,0xd6feff,alpha*down);
     this.tri.v(...local(pt,k+dir*.098,height+.069,1.36+l*.94),0xf2feff,alpha*down);
     this.tri.v(...local(pt,k+dir*.52,height+.14,3.4+l),0x43dfff,0);
    }
   }
  }
 }
 update(view,h,quality,t,motion=1){
  const sim=this.race,tr=this.tri,dots=this.dot;
  tr.o.material.uniforms.uTime.value=t;
  tr.start();dots.start();
  for(const r of sim.racers){
   if(Math.abs(view.s-r.s)>180)continue;
   const past=this.history[r.id],f=elt(sim.course,r),speed=clamp(r.v/46),human=r===view;
   const power=r.thrust,fx=clamp((r.kick||0)*motion);
   // Soft painted shadow on the water, growing fainter as the boat lifts.
   const opacity=clamp(1-r.y*.062);
   for(let j=0;j<3;j++){
    const k=1+j*.28;
    const pt=a=>local(f,Math.sin(a)*1.46*k+.3*r.y,.207+j*.011,Math.cos(a)*2.98*k);
    for(let l=0;l<14;l++){
     const a=tau*l/14;
     tr.v(...local(f,.3*r.y,.212+j*.011,0),0x032044,.28*opacity);
     tr.v(...pt(a),0x032044,.13*opacity);tr.v(...pt(a+tau/14),0x032044,.13*opacity);
    }
   }
   if(r.v<3&&!r.finish)continue;
   const count=Math.min(past.length,quality>0?28:18);
   for(const side of [-1,1]){
    let last=null;
    for(let j=0;j<=count;j++){
     const a=j/30,c=j?past[j-1]:f;
     const k=(1-a)**1.37;
     const flare=(c.kick||0)*motion,skid=clamp(-side*c.dx/28,0,1);
     const offset=side*(1.32+a*(9.44+3*flare+4.21*skid)+Math.sin(j*1.41+t*12+side+r.id)*.29);
     const height=.23+.16*Math.sin(a*21+t*6+side)+k*(.43+flare*.49+skid*.35);
     const H=c.y+1.13+Math.sin(c.lean)*side*c.span-c.pitch*1.6;
     const reach=side*c.span*Math.cos(c.lean);
     const trailWidth=.072+c.thrust*.123+flare*.16;
     const trailCol=c.drift>=DRIFT_FULL?0xff6b31:c.drift>=DRIFT_READY?0xffe543:c.glow>.02?0xffc028:flare>.11?gateColors[c.tone][1]:0x49faff;
     const pts=[local(c,offset+side*(1.5+a),height*.58,1.2),local(c,offset-side*(.55+.44*Math.sin(j*2.21)),height,1.35),
      local(c,side*.39,.238,1.57),local(c,offset-side*(1.42+.74*Math.cos(t*19-j)),.215,1.6),
      local(c,reach,H,1.98),local(c,reach,H+trailWidth*k,1.98),
      local(c,reach+side*trailWidth*k*1.17,H+trailWidth*k*.24,1.98),
      local(c,reach+side*trailWidth*k*2.56,H+trailWidth*k*.73,1.98),
      local(c,offset+side*(1.25+skid),height*.97+.33,1.12)];
     if(last){
      if(c.y<=.64&&last.y<=.64){
       tr.quad(last[0],last[1],pts[1],pts[0],0xf4ffff,k*speed,true);
       tr.quad(last[2],last[1],pts[1],pts[2],0xcfffff,(.68+.26*Math.sin(j+t*3))*k*speed,true);
       if((j%3===0||quality>0&&j%2===0)&&count>9){
        const s=this.grains[j+(side>0?47:0)+(r.id*23)%92];
        for(let j=0;j<2;j++)dots.v(...local(c,offset+side*(s[j]*2.87-1.58),.26+.39*s[1],j*1.13),0xe7ffff,k*.69,(.09+s[2]*.42));
       }
      }
      if(j<18&&(c.thrust>.08||c.y>.6||c.drift>.12||flare>.06)){
       // Airborne ribbons pass right beside the lens. Thin them before they do.
       const near=human&&!r.cheer?clamp(c.y/2.2)*clamp((j/30*c.v-3)/7):0;
       const strength=(.32+.58*c.thrust+flare*.4+clamp(c.drift*1.84)*.45)*(1-j/18)*(1-.86*near);
       tr.quad(last[4],last[5],pts[5],pts[4],human?0xf3ffff:0xafffff,strength);
       tr.quad(last[4],last[6],pts[6],pts[4],trailCol,strength);
       if(human||quality>0)tr.quad(last[6],last[7],pts[7],pts[6],trailCol,strength*.4,true);
       if(c.y<.68&&last.y<.68&&j<11&&human)tr.quad(last[8],last[1],pts[1],pts[8],trailCol,strength*(.15+.46*flare),true);
      }
     }
     pts.y=c.y;last=pts;
    }
    if(r.y<.97){
     const n=human?(quality===0?70:120):(quality===0?15:36);
     const amp=clamp((1+.38*r.thrust+(r.sliding?.43:0)+fx*.4)*(1+side*r.roll*1.42),.33,2.39);
     for(let i=0;i<n;i++){
      const [g,a,b,c]=this.grains[i+(side>0?127:0)];
      const ratio=(g+t*(1.3+b*1.5)+r.ribbonClock*.196)%1;
      const x=side*(1.04+ratio*(2.54+c*4.46)*amp);
      const z=.09+ratio*(7.4+a*10.1)*speed;
      const pt=local(f,x,.16+Math.sin(ratio*3.87)*(.58+b*1.47)*amp*speed,z);
      const col=i%4?0xe2ffff:r.drift>=DRIFT_READY?0xffc14b:fx>.15?gateColors[r.driveColor][1]:0x7ad7fa;
      dots.v(...pt,col,speed*(1-ratio)*.95,(.034+c*c*.192)*(human?.79:1.39));
     }
    }
   }
   if(r.waterHit>.01){
    for(let i=0;i<60;i++){
     const [a,b,g,d]=this.grains[i],angle=a*tau;
     const k=r.waterHit*1.9,dist=2+4*(1-k)*b;
     const pt=local(f,Math.sin(angle)*dist,.21+d*k*2.7,Math.cos(angle)*dist+2);
     dots.v(...pt,0xf5ffff,k*.88,.17+b*.31);
    }
   }
  }
  for(const r of sim.racers){
   if(Math.abs(r.s-view.s)>120)continue;
   if(r.lastGate&&r.hitAge<.57)this.shatter(r,view,quality,motion);
   if((r.thrust>.19||r.drift>.16||r.kick>.12)&&r.v>9)this.boil(r,t,quality,motion);
  }
  for(const event of this.spark){
   const age=sim.t-event.born;if(age<0||age>.72)continue;
   const {p,kind}=event;
   for(let i=0;i<42;i++){
    const [a,b,c,d]=this.grains[i],k=a*tau;
    const r=kind==='bump'?1+b*age*8:3.73+age*b*9.47;
    const hit=kind==='bump',fade=1-age/.72,tint=hit?0xff5532:i%2?0xfff875:0xfff5cd;
    const y=p.y+Math.sin(k)*r+age*3-age*age*(hit?9:4),z=age*(6-18*d);
    dots.v(...local(p,r*Math.cos(k),y,z),tint,fade,.05+c*c*.21);
    // Each spark drags a short tapered streak back toward the impact.
    const back=r-(.5+1.9*b)*fade,w=.035+.05*c;
    tr.v(...local(p,r*Math.cos(k)-w*Math.sin(k),y+w*Math.cos(k),z),tint,fade);
    tr.v(...local(p,r*Math.cos(k)+w*Math.sin(k),y-w*Math.cos(k),z),0xffffff,fade);
    tr.v(...local(p,back*Math.cos(k),y+(back-r)*Math.sin(k),z),tint,0);
   }
  }
  for(const o of sim.course.objs){
   const ds=o.s-view.s;if(ds<0||ds>137||o.k==='block'||o.k==='ramp')continue;
   const f=sim.course.at(o.s,o.x,o.y);
   for(let i=0;i<14;i++){
    const [a,b,c]=this.grains[i],z=a*tau+t*(1.23+c);
    const radius=(o.k==='stamp'?2.51:5.91)+b;
    dots.v(...local(f,radius*Math.sin(z),o.y+radius*Math.cos(z),c-.43),i%2?0xffffe1:o.k==='sky'?0x33edff:0xffee6c,.5+.45*Math.sin(8*t+i),.12+c*.11);
   }
  }
  if(sim.course.id===3||view.s>sim.course.length-355){
   for(let j=0;j<4;j++){
    const u=t*.62+j*.287,age=u%1;
    const seed=Math.floor(u)+j*29.8;
    const s=Math.min(sim.course.length+31,sim.course.id===3?Math.floor(view.s/275)*275+324:sim.course.length);
    const f=sim.course.at(s,Math.sin(seed*33.1)*79,33+26*Math.abs(Math.sin(seed)));
    const c=[0xffbe45,0xff568e,0x6bffde,0xfff66a][j];
    for(let k=0;k<(quality?74:34);k++){
     const [a,b,z]=this.grains[k+j*7];
     const r=(.78+.27*b)*21*Math.sqrt(age);
     const x=f.x+Math.cos(a*tau)*r,y=f.y+Math.sin(a*tau)*r-13*age*age;
     dots.v(x,y,f.z+z*7,c,1-age,.79+b*.92);
    }
   }
  }
  tr.end(h);dots.end(h);
 }
}
