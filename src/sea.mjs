import * as T from 'three';
import {mesh,vec,rgb} from './mesh.mjs';
import {clamp,rand,smooth,lerp} from './courses.mjs';

export const palettes=[
 // haze,    depth,    swell,     glint,    foam,      sun direction, light, shaft
 [0x9fdfee,0x0259a0,0x03d8d4,0xfffddd,0xc6ffff,[.53,.52,-.72],0xfff9ea,0.7],
 [0xfeac81,0x342f73,0xdc5652,0xffe694,0xffdfac,[.44,.117,-.91],0xffc78b,1.35],
 [0x438cc5,0x06185c,0x00a9c0,0x73feec,0x9cfaff,[-.18,.38,-.91],0xb4edff,1],
 [0xb072bc,0x0a1251,0x4753b9,0xffc3ea,0x7ae7ff,[.44,.38,-.86],0xffcfed,.84],
 [0xf16338,0x65020c,0xff3824,0xffdf93,0xffffda,[.20,.22,-.92],0xffaa7a,.88],
 [0x87a5b8,0x102452,0x087f8f,0xffecce,0xd8edff,[.29,.51,-.84],0xccdefa,.45]
];
export function uniforms(id,sky){
 const p=palettes[id];
 return {uHaze:{value:rgb(p[0])},uDeep:{value:rgb(p[1])},uWave:{value:rgb(p[2])},uGlow:{value:rgb(p[3])},
  uFoam:{value:rgb(p[4])},uSun:{value:vec(...p[5]).normalize()},uLight:{value:rgb(p[6])},uStrength:{value:p[7]},
  uMap:{value:sky},uMap2:{value:sky},uCloud:{value:sky},uTimeBlend:{value:0},uCloudMix:{value:0},
  uHit:{value:0},uPulse:{value:vec(0,0,0)},
  uTone:{value:vec(1,1,1)},uFlash:{value:0},uNight:{value:0},uRain:{value:0},uRed:{value:0},
  uTime:{value:0},uID:{value:id},uDist:{value:625},uReflect:{value:0},uLow:{value:0}};
}
const base=`
 uniform vec3 uHaze,uLight,uGlow,uSun,uFoam,uWave,uDeep;
 uniform float uDist,uTime,uID,uReflect,uLow;
 uniform sampler2D uMap,uMap2,uCloud;
 uniform float uTimeBlend,uCloudMix,uFlash,uNight,uRain,uRed;
 uniform vec3 uTone;
 vec3 skyAt(vec3 dir){
  float h=atan(dir.x,-dir.z)/6.283185+0.5;
  float t=atan(dir.y,length(dir.xz))*.63662;
  vec2 uv=vec2(h,clamp(t,.001,.995));
  vec3 c=texture2D(uMap,uv).rgb;
  if(uTimeBlend>.0001)c=mix(c,texture2D(uMap2,uv).rgb,uTimeBlend);
  if(uCloudMix>.001)c=mix(c,texture2D(uCloud,uv).rgb*mix(vec3(1.),vec3(.38,.48,.74),uNight),uCloudMix);
  c+=uFlash;
  return mix(uHaze,c,smoothstep(-.046,.006,dir.y));
 }
 float fogAt(float d){
  float n=max(0.,(d-34.)/uDist);
  return min(1.,(1.-exp(-n*n*2.38))+.09*n+.12*smoothstep(.73,1.,n));
 }
`;
export const skyShader=(u)=>new T.ShaderMaterial({
 uniforms:u,side:T.DoubleSide,depthWrite:false,depthTest:true,
 vertexShader:`
 varying vec3 vDirection;
 void main(){
   gl_Position=vec4(position.xy,1.,1.);
   vDirection=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
 }`,
 fragmentShader:base+`
 varying vec3 vDirection;
 void main(){
  vec3 d=normalize(vDirection);
  vec3 sky=skyAt(d);
  if(uID<.5){
   float sun=clamp(dot(d,uSun),0.,1.);
   sky+=vec3(.54,.52,.32)*(pow(sun,36.)*.58+pow(sun,230.)*.72)*(1.-uTimeBlend)*(1.-uCloudMix);
  }
  gl_FragColor=vec4(sky,1.);
 }`
});
export const coastShader=u=>new T.ShaderMaterial({
 uniforms:u,vertexColors:true,side:T.DoubleSide,
 vertexShader:base+`
 varying vec3 vColor;
 varying float vHeight;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vHeight=w.y;
  float d=length(cameraPosition-w.xyz);
  float f=fogAt(d);
  vec3 c=color;
  float lum=max(max(c.r,c.g),c.b);
  float neon=smoothstep(.89,1.,lum)*smoothstep(.16,.59,lum-min(min(c.r,c.g),c.b));
  if(uRed>.5){
    float grey=dot(c,vec3(.25,.58,.17));
    c=mix(c,vec3(grey*.9+.064,grey*.53+.031,grey*.5+.091),.71*(1.-neon));
  }
  c*=mix(uTone,vec3(1.),neon*.93);
  if(uRed>.5)c=mix(c,vec3(1.,.56,.21),.155*neon);
  c=mix(c*.8,c,smoothstep(-1.1,.85,w.y));
  vec3 haze=mix(uHaze,uLight,.13*smoothstep(0.,68.,w.y));
  vColor=mix(c,haze,f);
  gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`
 varying vec3 vColor;
 varying float vHeight;
 void main(){
   if(vHeight<-.32) discard;
   gl_FragColor=vec4(vColor,1.);
 }`
});
let noise;
// Periodic value noise and two normal channels. Reusable across all four seas.
export function oceanNoise(){
 if(noise)return noise;
 const n=256,buf=new Uint8Array(n*n*4),h=new Float32Array(n*n);
 const rnd=rand(304);
 for(let k=0;k<6;k++){
  const l=4<<k,step=n/l,q=Array.from({length:l*l},()=>rnd()*2-1);
  const at=(x,y)=>q[(x%l)+(y%l)*l];
  const amp=Math.pow(.58,k);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i/step,y=j/step,x0=Math.floor(x),y0=Math.floor(y);
   const fx=smooth(x-x0),fy=smooth(y-y0);
   h[i+j*n]+=amp*lerp(lerp(at(x0,y0),at(x0+1,y0),fx),lerp(at(x0,y0+1),at(x0+1,y0+1),fx),fy);
  }
 }
 const at=(x,y)=>h[(x&255)+n*(y&255)];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=(i+j*n)*4;
  buf[k]=clamp(128+(at(i+1,j)-at(i-1,j))*700,0,255);
  buf[k+1]=clamp(128+(at(i,j+1)-at(i,j-1))*700,0,255);
  buf[k+2]=clamp(128+at(i,j)*80,0,255);
  buf[k+3]=rnd()*255;
 }
 noise=new T.DataTexture(buf,n,n,T.RGBAFormat,T.UnsignedByteType);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.minFilter=T.LinearMipmapLinearFilter;noise.magFilter=T.LinearFilter;
 noise.generateMipmaps=true;noise.needsUpdate=true;noise.userData.shared=true;
 return noise;
}
const oceanShader=(u,mir,proj)=>new T.ShaderMaterial({
 uniforms:{...u,tNoise:{value:oceanNoise()},tMirror:{value:mir},uMat:{value:proj}},
 vertexShader:base+`
 uniform mat4 uMat;
 varying vec3 vWorld;
 varying vec4 vMirror;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  vec2 p=world.xz;
  float chop=sin(.69*p.x+.41*p.y+uTime*2.)*.057
          +sin(.17*p.x-.66*p.y+uTime*2.8)*.051
          +sin(.182*p.y+uTime*1.58)*.095;
  world.y+=chop*(1.+.39*uRain);
  vWorld=world.xyz;
  vMirror=uMat*world;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:base+`
 varying vec3 vWorld;
 varying vec4 vMirror;
 uniform sampler2D tNoise,tMirror;
 uniform float uStrength;
 void main(){
  vec2 p=vWorld.xz;float t=uTime;
  vec3 ray=vWorld-cameraPosition;float d=length(ray);ray/=d;
  vec3 a=texture2D(tNoise,p*vec2(.022,.033)+vec2(.011,-.033)*t).rgb;
  vec3 b=texture2D(tNoise,p*vec2(.048,.111)+a.gr*.023+vec2(.013,.023)*t).rgb;
  if(uLow>.5){
   vec2 s=(a.xy-.5)*.37+(b.yx-.5)*.33;
   float h=a.z*.76+b.z*.41-.063+s.y*.528;
   vec3 c=mix(uDeep,uWave,clamp(h,0.,1.));
   vec3 n=normalize(vec3(s.x,1.,s.y));
   vec3 r=reflect(ray,n);
   float q=max(.0,1.+dot(ray,n));
   c=mix(c,uHaze,clamp(.057+.48*q*q*q,0.,.67));
   float l=max(0.,dot(r,uSun));
   float k=l*l;k*=k;k*=k;k*=k;
   float foam=smoothstep(.724,.91,.52*a.r+.48*b.g+h*.142);
   c+=uGlow*(k*k*(.15+k*k*k*k*1.74))*uStrength+uFlash*.4;
   c=mix(c,uFoam,foam*(1.-smoothstep(16.,155.,d)));
   gl_FragColor=vec4(mix(c,uHaze,smoothstep(.22*uDist,1.44*uDist,d)),1.);return;
  }
  vec3 f=texture2D(tNoise,p*vec2(.143,.232)+b.rg*.016-vec2(.04,.052)*t).rgb;
  vec2 slopes=((a.xy-.5)*.37+(b.yx-.5)*.32+(f.xy-.5)*.15);
  float farMix=smoothstep(21.,185.,d);
  slopes*=mix(1.,.42,farMix)*(1.+.46*uRain);
  vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
  float facing=max(0.,-dot(ray,normal));
  vec3 refl=reflect(ray,normal);
  float rim=pow(1.-facing,3.45);
  vec3 sky=skyAt(normalize(vec3(refl.x,abs(refl.y)*.77,refl.z)));
  if(uReflect>.5){
   vec2 uv=vMirror.xy/vMirror.w*.5+.5;
   uv+=slopes*vec2(.26,.66)*(.27+.73*smoothstep(.0,.38,abs(ray.y)));
   float edge=smoothstep(.0,.085,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   sky=mix(sky,texture2D(tMirror,clamp(uv,vec2(.001),vec2(.999))).rgb,edge);
  }
  float pool=texture2D(tNoise,p*.0049).b;
  float h=a.b*.38+b.b*.26+f.b*.11+pool*.52-.17;
  vec3 c=mix(uDeep,uWave,clamp(h+slopes.y*.76,0.,1.));
  c=mix(c,sky,clamp(.18+.62*rim+.11*(2.*h-.8),.18,.88));
  // Draw short strokes of scattered light and mix in the broad reflection path.
  float facingSun=clamp(dot(refl,uSun),0.,1.);
  float path=clamp(dot(normalize(ray.xz),normalize(uSun.xz)),0.,1.);
  float spec=pow(facingSun,230.)+pow(facingSun,38.)*.15;
  float grain=max(0.,b.g*.4+f.r*.4+a.g*.2-.34);
  spec+=pow(path,42.)*grain*grain*(uID==1.?8.7:3.4);
  c+=uGlow*uStrength*spec+vec3(uFlash*.47);
  float breaker=dot(vec3(a.r,b.r,f.g),vec3(.44,.33,.23))+.16*h;
  float foam=smoothstep(.80,.875,breaker)+smoothstep(.87,.93,f.b+.15*b.r)*.48;
  c=mix(c,uFoam,clamp(foam*(1.-farMix)*.90,0.,.9));
  c=mix(c,uHaze,smoothstep(uDist*.26,uDist*1.52,d));
  gl_FragColor=vec4(c,1.);
 }`
});
function grid(segments=112){
 const g=new T.PlaneGeometry(2,2,segments,segments);g.rotateX(-Math.PI*.5);
 const pos=g.getAttribute('position');
 const fn=x=>x*39+x*x*x*178+x**7*1080;
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,fn(pos.getX(i)),0,fn(pos.getZ(i)));
 return g;
}
const target=vec(),up=vec(),mirrorY=v=>{v.y=-v.y;return v};
export class Sea {
 constructor(scene,u){
  this.u=u;
  this.sky=mesh(new T.PlaneGeometry(2,2),skyShader(u),scene);this.sky.frustumCulled=false;this.sky.renderOrder=5;
  this.proj=new T.Matrix4();
  this.rt=new T.WebGLRenderTarget(480,270,{depthBuffer:true,stencilBuffer:false});
  this.rt.texture.userData.shared=true;
  this.grids=[grid(42),grid(78),grid(114)];
  this.water=mesh(this.grids[1],oceanShader(u,this.rt.texture,this.proj),scene);
  this.water.frustumCulled=false;this.water.renderOrder=2;
  this.mirrorCam=new T.PerspectiveCamera();
 }
 update(renderer,scene,cam,quality,vw,vh){
  const u=this.u,water=this.water;
  water.geometry=this.grids[quality];
  water.position.set(Math.round(cam.position.x*.05)*20,0,Math.round(cam.position.z*.05)*20);
  u.uReflect.value=0;
  if(quality<1)return;
  const rw=Math.min(quality===2?840:458,Math.ceil(vw*.68)),rh=Math.round(rw*vh/vw);
  this.rt.setSize(rw,rh);
  const m=this.mirrorCam;m.copy(cam,false);
  mirrorY(m.position);
  target.set(0,0,-1).applyQuaternion(cam.quaternion);mirrorY(target).add(m.position);
  up.set(0,1,0).applyQuaternion(cam.quaternion);mirrorY(up);
  m.up.copy(up);m.lookAt(target);m.updateMatrixWorld();
  this.proj.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
  water.visible=false;
  const scissor=renderer.getScissorTest();
  renderer.setScissorTest(false);renderer.setRenderTarget(this.rt);
  renderer.clear();renderer.render(scene,m);
  renderer.setRenderTarget(null);renderer.setScissorTest(scissor);
  water.visible=true;u.uReflect.value=1;
 }
 dispose(){this.rt.dispose();this.grids.forEach(g=>g.dispose())}
}
