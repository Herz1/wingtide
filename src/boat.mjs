import * as T from 'three';
import {Pen,mesh,canvasTex,unit,tint,vec} from './mesh.mjs';
import {fleet,clamp,lerp,rad,tau} from './courses.mjs';
import {racingPrint} from './livery.mjs';
import {gateColors} from './feel.mjs';

const ink=0x12223d,carbon=0x233446,teal=0x125674,silver=0xb9d1dc;
export function paint(u,ghost,index=-1){
 return new T.ShaderMaterial({
  uniforms:{...u,uGhost:{value:ghost?1:0},uBadge:{value:index>=0?racingPrint(index):null}},
  defines:index>=0?{LIVERY:1}:{},vertexColors:true,side:T.DoubleSide,
  transparent:!!ghost,depthWrite:!ghost,
  vertexShader:`
   attribute float skin; varying vec3 vCol,vN,vPos,vLoc;varying vec3 vLocalNormal;
   varying float vSkin;
   void main(){
    vec4 pos=modelMatrix*vec4(position,1.);
    vPos=pos.xyz;vLoc=position;vN=mat3(modelMatrix)*normal;vLocalNormal=normal;
    vCol=color;vSkin=skin;
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
  fragmentShader:`
   uniform vec3 uLight,uSun,uHaze;
   uniform float uGhost,uDist,uID,uTimeBlend,uHit;
   uniform vec3 uPulse;
   uniform sampler2D uMap,uMap2;
   varying vec3 vCol,vN,vPos,vLoc;varying vec3 vLocalNormal;
   varying float vSkin;uniform sampler2D uBadge;
   void main(){
    vec3 n=normalize(vN);vec3 e=normalize(cameraPosition-vPos);
    if(dot(e,n)<0.)n=-n;
    float d=dot(n,e),rim=pow(max(0.,1.-d),3.);
    vec3 r=reflect(-e,n);
    vec2 uv=vec2(atan(r.x,-r.z)*.159155+.5,clamp(.016+r.y*.714,.016,.97));
    vec3 env=texture2D(uMap,uv).rgb;
    if(uTimeBlend>.001)env=mix(env,texture2D(uMap2,uv).rgb,uTimeBlend);
    if(r.y<0.)env=mix(vec3(.02,.21,.28),vec3(.06,.57,.76),max(0.,1.+r.y));
    vec3 key=normalize(vec3(-.51,.86,.44));
    float l=.65+.17*n.y+.24*max(0.,dot(key,n))+.09*smoothstep(-.1,.16,dot(n,uSun));
    float a=max(0.,dot(r,key)),b=max(0.,dot(r,uSun));
    float spec=pow(a,60.)*.44+pow(b,150.)*.64+pow(b,18.)*.15;
    vec3 coat=vCol;
    #ifdef LIVERY
    if(vSkin<.5){
     vec2 decalUV=vec2(.5+vLoc.x/8.,1.-(288.+vLoc.z*64.)/768.);
     float top=smoothstep(.27,.67,abs(vLocalNormal.y))*step(.49,vLoc.y)*step(vLoc.y,1.47);
     vec4 paintInk=texture2D(uBadge,decalUV);
     coat=mix(coat,paintInk.rgb,paintInk.a*top);
     if(abs(vLocalNormal.x)>.52&&vLoc.y<1.08&&vLoc.y>.34&&abs(vLoc.x)>.76&&abs(vLoc.x)<1.92){
      vec2 sideUV=vec2(.5+vLoc.z*.119,1.-((vLoc.x<0.?719.:624.)-(vLoc.y-.71)*125.)/768.);
      vec4 decal=texture2D(uBadge,sideUV);
      coat=mix(coat,decal.rgb,decal.a*smoothstep(.52,.72,abs(vLocalNormal.x)));
     }
    }
    #endif
    vec3 base=coat*l*mix(vec3(1.),uLight,.23);
    base+=vec3(.046,.076,.115)*(1.-max(0.,n.y));
    vec3 col=base;
    if(vSkin<.5){
     col=mix(base,env,rim*.38)+vec3(spec)+rim*vec3(.16,.21,.26);
     col+=vec3(.055,.068,.07)*smoothstep(.69,.75,r.y);
    }else if(vSkin<1.5){
     col=base*.75+env*(.12+.23*rim)+.82*spec;
    }else if(vSkin<2.5){
     col=mix(vec3(.012,.058,.13),vec3(.042,.48,.59),max(0.,n.y)*.73);
     col=mix(col,env,.38+rim*.43)+spec*1.6;
     col+=vec3(.03,.26,.31)*smoothstep(.59,.61,r.y);
     col*=.84+.16*smoothstep(.015,.025,abs(fract(vLoc.z*.45)-.6));
    }else{
     col=vCol*1.2;
    }
    if(uHit>.015){
     float streak=1.-smoothstep(.08,.94,abs(vLoc.z-(1.-uHit)*8.+3.7));
     col+=uPulse*(uHit*(rim*.69+.23*spec+.051)+streak*.24*uHit);
    }
    col=mix(col,uHaze,smoothstep(50.,uDist,length(cameraPosition-vPos)));
    if(uGhost>.5){
     col=mix(vec3(.16,.68,.97),vec3(.63,1.,1.),col.r+rim*.5);
     gl_FragColor=vec4(col,.14+.36*rim+.075*step(.7,fract(gl_FragCoord.y*.25)));
    }else gl_FragColor=vec4(col,1.);
   }`
 });
}
// Cross-sections are [fore/aft, half beam, vertical radius, waterline, lateral shift].
function body(p,rows,N,color,mode=0,squash=1){
 const V=[],norm=[];
 p.mode=mode;
 for(let i=0;i<rows.length;i++){
  const [z,w,h,y,x=0]=rows[i];
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
  V[i]=[];norm[i]=[];
  for(let j=0;j<N;j++){
   let co=Math.cos(tau*j/N),si=Math.sin(tau*j/N);
   const pow=q=>Math.sign(q)*Math.pow(Math.abs(q),squash);
   V[i].push([x+w*pow(si),y+h*pow(co),z]);
   let nx=pow(si),ny=pow(co)*Math.pow(w/Math.max(.01,h),.65);
   const nz=-(((b[4]||0)-(a[4]||0)+(b[1]-a[1])*pow(si))*nx+(b[3]-a[3]+(b[2]-a[2])*pow(co))*ny)/(b[0]-a[0]);
   norm[i].push(unit([nx,ny,nz]));
  }
  if(!i)continue;
  for(let j=0;j<N;j++){
   const k=(j+1)%N,clr=typeof color==='function'?color(i,j,Math.cos((j+.5)*tau/N),Math.min(j,N-1-j)):color;
   p.quad(V[i-1][j],V[i-1][k],V[i][k],V[i][j],clr,norm[i-1][j],norm[i-1][k],norm[i][k],norm[i][j]);
  }
 }
 const cap=typeof color==='function'?ink:color;
 p.poly(V[0],cap);p.poly(V.at(-1),cap);p.mode=0;
}
// Hand-drawn racing numerals on the wing and rear deck.
const bits=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
function raceNumber(p,no,x,y,z,w,d,c,tilt=0) {
 const coords=[[0,0,.8,.18],[.62,0,.8,.55],[.62,.46,.8,1],[0,.82,.8,1],[0,.46,.18,1],[0,0,.18,.54],[0,.41,.8,.59]];
 const pt=(i,j,n)=>[x+(i+n-.97-.22*(j-.5))*w*.5,y+(j-.5)*tilt,z+(j-.5)*d];
 for(let n=0;n<2;n++)for(let i=0;i<7;i++)if(bits[no[n]][i]==='1'){
  const [a,b,c1,d1]=coords[i];p.quad(pt(a,b,n),pt(c1,b,n),pt(c1,d1,n),pt(a,d1,n),c);
 }
}
function shape(p,outline,y,h,c,bottom=carbon){
 const a=outline.map(([x,z,v=0])=>[x,y+v,z]),b=a.map(([x,y,z])=>[x,y-h,z]);
 p.poly(a,c);p.poly(b,bottom);
 for(let i=0;i<a.length;i++){const k=(i+1)%a.length;p.quad(a[i],b[i],b[k],a[k],i===0?c:bottom)}
}
function fin(p,s,variant,shell,stripe,trim){
 const spike=variant===2,wide=variant===1;
 const coords=spike?[[.1,1.12],[1.92,2.48],[2.37,2.45],[2.22,1.78],[2.65,1.14]]:wide?[[.19,1.08],[1.94,1.95],[2.4,1.92],[2.23,1.07]]:[[.35,1.07],[1.84,2.31],[2.37,2.38],[2.16,1.85],[2.43,1.13]];
 const at=([z,y],off=0)=>[s*(.79+off+(y-1.09)*(wide?.57:spike?.34:.24)),y,z];
 const a=coords.map(q=>at(q,-.072)),b=coords.map(q=>at(q,.072));
 p.poly(a,shell);p.poly(b,shell);
 for(let j=0;j<a.length;j++)p.quad(a[j],a[(j+1)%a.length],b[(j+1)%a.length],b[j],j===0?stripe:ink);
 for(let sign of [-1,1]){
  const o=sign*.078;
  p.poly([[.55,1.16],[coords[1][0]+.01,coords[1][1]-.035],[coords[2][0]-.11,coords[2][1]-.058],[1.17,1.16]].map(v=>at(v,o)),stripe);
  p.poly([[1.34,1.25],[1.63,1.51],[2.16,1.51],[2.22,1.25]].map(v=>at(v,o)),carbon);
 }
 p.mode=3;p.rod(at(coords[1]),at(coords[2]),.031,trim,4);p.mode=0;
}
export function makeHull(index,low=false){
 const f=fleet[index],p=new Pen(true),{base,paint:accent,trim,type}=f;
 const n=low?12:24,wide=type===1,shark=type===2;
 const colors=(i,j,c,d)=>c<-.34?ink:c<0?carbon:d<(n===12?1:2)?accent:base;
 body(p,[[-3.24,.14,.08,.54],[-2.94,.53,.22,.57],[-2.06,.76,.33,.67],[-.85,1.01,.51,.78],[.14,1.23,.55,.84],[1.04,1.18,.51,.85],[2.11,.94,.48,.81],[2.68,.82,.31,.81]],n,colors,0,.74);
 // Canopy, black rubber surround and upper cockpit glass.
 body(p,[[-1.93,.05,.03,1],[-1.14,.59,.19,1.12],[-.23,.78,.37,1.21],[.52,.77,.34,1.19],[1.51,.57,.13,1.24],[1.87,.12,.04,1.26]],n,ink,1);
 body(p,[[-1.75,.09,.06,1.05],[-1.33,.37,.25,1.13],[-.73,.62,.45,1.18],[-.15,.709,.58,1.2],[.39,.71,.57,1.23],[.98,.623,.434,1.24],[1.44,.49,.21,1.28],[1.85,.08,.035,1.3]],n,teal,2);
 body(p,[[1.07,.65,.065,1.28],[1.45,.54,.24,1.25],[2.07,.38,.145,1.26],[2.47,.25,.084,1.14]],n,base);
 for(const s of [-1,1]){
  const shift=shark?.82:wide?1.28:1.03;
  // Two knife-edge planing floats, with a dark sole, a stripe and inset navigation lights.
  const points=[[-3.88,.022,.042,.516,.91],[-3.39,.24,.121,.51,.92],[-2.38,.375,.268,.53,.94],[-1.16,.466,.409,.571,1.00],[.24,.524,.587,.65,1.03],[1.53,.522,.57,.654,1.06],[2.48,.493,.48,.63,1.05],[2.94,.41,.33,.626,1.04]];
  body(p,points.map(([z,w,h,y,x])=>[z*(z>0?1:wide?.86:shark?1.09:1),w,h,y,s*shift*x]),n,(i,j,c,d)=>c<-.35?ink:c<.04?carbon:d<(low?1:2)?accent:c<.39?accent:base,0,.74);
  if(!low){
   for(let i=0;i<4;i++){
    p.mode=1;p.box(s*(shift+.008),.939+i*.042,-1.42+i*.151,.23,.043,.071,carbon,0,.12*s);p.mode=0;
   }
   p.mode=3;p.rod([s*shift*.89,.51,-3.65],[s*(shift+.246),.52,-2.82],.032,trim,5,.052,0);p.mode=0;
  }
  const far=wide?3.31:shark?2.64:2.88;
  const reach=wide?-.18:shark?.86:.26;
  // Wing panels have a colored leading edge and a dark cutout trailing edge.
  shape(p,[[s*.75,-1],[s*far,reach,.11],[s*far,1.79,.11],[s*1.66,1.91],[s*.84,1.8]],1,.185,base,carbon);
  shape(p,[[s*.91,-.98],[s*far,reach-.02,.114],[s*far,reach+.24,.114],[s*.91,-.48]],1.014,.108,accent,accent);
  shape(p,[[s*1.11,1.36],[s*far,1.21,.11],[s*far,1.56,.11],[s*1.09,1.67]],1.05,.044,accent,ink);
  if(!low){
   raceNumber(p,f.no,s*(shark?1.89:wide?2.18:1.953),1.112,shark?1.02:.786,shark?.71:.82,shark?.48:.73,base===0x283068?0xf0fcff:ink);
   for(let j=0;j<3;j++)p.box(s*(1.58+.091*j),1.1,1.64,.052,.02,.24,carbon,0,.28*s);
   for(let j=0;j<5;j++)p.box(s*1.373,1.125-j*.009,1.1+j*.136,.29,.052,.068,ink,0);
  }
  const x=s*far,r=shark?.41:.341;
  const pod=wide?-.29:shark?.64:0;
  body(p,[[-.84+pod,.26,.198,1.03,x],[-.61+pod,r,.313,1.03,x],[-.24+pod,r*1.24,.349,1.04,x],[.97+pod,r*1.12,.356,1.05,x],[1.71+pod,r,.295,1.065,x],[2.11+pod,.265,.253,1.074,x]],low?8:16,(i,j,c)=>i===1||i===5?ink:c>.66?base:c<0?carbon:accent,0,.748);
  p.mode=3;p.box(x,1.042,-.847+pod,.38,.062,.044,trim,0);p.mode=0;
  // Turbine, nacelle shroud, nozzle, exhaust and radial cooling slats.
  const engine=(x,y,z,size)=>{
   const tube=(z0,z1,r,rb,c,mode)=>{
    p.mode=mode;p.rod([x,y,z+z0*size],[x,y,z+z1*size],r*size,c,low?8:16,rb*size,0,true);p.mode=0;
   };
   tube(-.49,-.1,.494,.517,base,0);tube(-.115,.04,.505,.502,accent,0);
   tube(.041,.16,.48,.426,ink,1);tube(.164,.214,.416,.389,silver,1);
   tube(.22,.24,.348,.345,ink,0);tube(.247,.255,.297,.29,trim,3);
   tube(.257,.27,.192,.187,teal,1);tube(.28,.285,.14,.131,0xe2ffff,3);
   if(!low)for(let j=0;j<10;j++){
    const a=j*tau*.1,px=x+Math.sin(a)*.423*size,py=y+Math.cos(a)*.423*size;
    p.rod([px,py,z+.08*size],[px,py,z+.208*size],.029*size,carbon,4);
   }
  };
  engine(s*.982,.761,2.751,.943);engine(x,1.07,2.03+pod,.599);
  fin(p,s,type,base,accent,trim);
  if(!low){
   p.box(s*.506,1.27,2.28,.21,.06,.68,ink,0);
   for(let g=0;g<4;g++)p.box(s*.51,1.321,2.049+g*.136,.166,.024,.048,silver,0);
  }
  p.mode=3;p.box(s*.65,1.16,2.714,.62,.07,.056,0xff431f,0);p.mode=0;
  if(shark||wide){
   shape(p,[[s*1.1,1.2],[s*1.9,2.17,.27],[s*1.87,2.7,.27],[s*1,2.24]],1.18,.068,accent,carbon);
  }
 }
 p.box(0,.95,2.695,.955,.49,.199,ink,0);
 p.mode=3;p.box(0,1.037,2.804,.629,.063,.032,trim,0);p.mode=0;
 if(!low)for(let j=-3;j<4;j++)p.box(j*.131,.704,2.747,.062,.198,.125,carbon,0);
 // Raised rear plane, with hull number at the center.
 for(const s of [-1,1])p.box(s*.61,1.353,2.34,.075,.46,.17,carbon,0);
 shape(p,[[-1.339,2.19],[-.75,2.02],[.75,2.02],[1.339,2.19],[1.33,2.63],[-1.33,2.63]],1.611,.068,base,accent);
 if(!low){
  raceNumber(p,f.no,0,1.621,2.324,.59,.419,shark?0xf3fdff:ink);
  for(const s of [-1,1])p.box(s*.81,1.623,2.33,.13,.018,.51,accent,0,-.3*s);
 }
 return p.build();
}
let glowTex;
export function lightTexture(){
 if(!glowTex){
  glowTex=canvasTex(128,128,g=>{
   const gradient=g.createRadialGradient(64,64,0,64,64,64);
   for(const [s,k] of [[0,1],[.15,.86],[.34,.41],[.57,.122],[1,0]])gradient.addColorStop(s,'rgba(255,255,255,'+k+')');
   g.fillStyle=gradient;g.fillRect(0,0,128,128);
  });
  glowTex.userData.shared=true;
 }
 return glowTex;
}
export function vessel(u,index,hero=true,ghost=false){
 const group=new T.Group();
 const own={...u,uHit:{value:0},uPulse:{value:vec(0,0,0)}};
 const model=mesh(makeHull(index,!hero),paint(own,ghost,hero&&!ghost?index:-1),group);
 group.userData={model,jets:[]};
 if(ghost)return group;
 const plume=canvasTex(256,64,(ctx,w,h)=>{
  for(let i=0;i<w;i++){
   const t=i/w,alpha=(1-t)**1.7;
   const r=h*(.46-.36*t);
   const grad=ctx.createLinearGradient(0,h/2-r,0,h/2+r);
   for(const [k,color] of [[0,'0,126,255,0'],[.3,'26,199,255,.8'],[.5,'255,255,255,1'],[.7,'20,204,255,.8'],[1,'32,104,255,0']])grad.addColorStop(k,'rgba('+color+')');
   ctx.fillStyle=grad;ctx.globalAlpha=alpha;ctx.fillRect(i,0,1,h);
  }
 });
 const mat=new T.MeshBasicMaterial({map:plume,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});
 const glow=new T.SpriteMaterial({map:lightTexture(),blending:T.AdditiveBlending,color:0x24dbff,transparent:true,depthWrite:false});
 for(const s of [-1,1]){
  const nozzle=new T.Group();group.add(nozzle);
  nozzle.position.set(.982*s,.761,3.023);
  for(const a of [0,Math.PI/2]){
   const g=new T.PlaneGeometry(1,.93);g.translate(.5,0,0);g.rotateY(-Math.PI/2);g.rotateZ(a);
   mesh(g,mat,nozzle);
  }
  const halo=new T.Sprite(glow);halo.scale.set(1.24,1.24,1);halo.position.z=.041;nozzle.add(halo);
  group.userData.jets.push({nozzle,halo,mat});
 }
 return group;
}
export function tuneJets(group,r,t,motion=1){
 const thrust=r.thrust,pulse=clamp((r.kick||0)*(.6+.4*motion)),hot=clamp((r.triple||0)*2.7);
 const palette=gateColors[r.driveColor||'jet'];
 const h=group.userData.model.material.uniforms;
 h.uHit.value=clamp(Math.max(pulse,(r.heat||0)*.38,(r.ringFlash||0)*.85),0,1);
 const tint=palette[1];
 h.uPulse.value.set((tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255);
 for(const {nozzle,halo,mat} of group.userData.jets){
  if(r.form!==undefined){
   nozzle.position.z=3.023-r.form*1.18;
   nozzle.position.y=.761+r.form*.31;
  }
  const pow=Math.max(thrust,(r.heat||0)*.55);
  nozzle.scale.z=(.14+.23*clamp(r.v/55)+pow*3.6+1.73*pulse+.57*hot)*(1+.085*Math.sin(t*62+r.id));
  nozzle.scale.x=nozzle.scale.y=.86+.31*thrust+.29*pulse;
  mat.color.set(hot>.05?0xffeca7:0xffffff);
  const k=.78+thrust*.93+pulse*.4;
  halo.scale.set(k*1.32,k,1);
  halo.material.color.setHex(hot>.05?0xffad21:pulse>.08?palette[1]:0x24dbff);
 }
}
