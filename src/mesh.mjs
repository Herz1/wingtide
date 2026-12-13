import * as T from 'three';
import {tau,clamp} from './courses.mjs';
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const rgb=c=>vec((c>>16)/255,((c>>8)&255)/255,(c&255)/255);
export function tint(c,k) {
 return (clamp(Math.round((c>>16)*k),0,255)<<16)|(clamp(Math.round((c>>8&255)*k),0,255)<<8)|clamp(Math.round((c&255)*k),0,255);
}
export function blend(a,b,t) {
 const u=1-t;
 return ((u*(a>>16)+t*(b>>16))<<16)|((u*(a>>8&255)+t*(b>>8&255))<<8)|Math.round(u*(a&255)+t*(b&255));
}
export const mesh=(geo,mat,parent)=>{
 const m=new T.Mesh(geo,mat);
 if(parent)parent.add(m);
 return m;
};
export function canvasTex(w,h,draw) {
 const c=document.createElement('canvas'); c.width=w;c.height=h;
 const g=c.getContext('2d');
 draw(g,w,h);
 const tex=new T.CanvasTexture(c);
 tex.anisotropy=4;
 return tex;
}
export function put(obj,f){
 obj.position.set(f.x,f.y,f.z);obj.rotation.y=-f.h;
 return obj;
}
// Offline-style mesh batching. All dimensions below are in the local coastal
// frame. Static geometry is flattened by chunk, so 200 trees share one draw.
export class Pen {
 constructor(detail=false){
  this.p=[];this.c=[];this.norm=detail?[]:null;this.skin=detail?[]:null;
  this.mode=0;this.set();
 }
 set(f,yaw=0,scale=1) {
  this.X=f?.x||0;this.Y=f?.y||0;this.Z=f?.z||0;
  const a=(f?.h||0)+yaw;
  this.co=Math.cos(a);this.si=Math.sin(a);this.sz=scale;
  return this;
 }
 point(x,y,z){return [this.X+(this.co*x-this.si*z)*this.sz,this.Y+y*this.sz,this.Z+(this.si*x+this.co*z)*this.sz]}
 vert(a,c,n){
  const [x,y,z]=a;
  this.p.push(this.X+(this.co*x-this.si*z)*this.sz,this.Y+y*this.sz,this.Z+(this.si*x+this.co*z)*this.sz);
  this.c.push(c>>16,c>>8&255,c&255);
  if(this.norm){this.norm.push(this.co*n[0]-this.si*n[2],n[1],this.si*n[0]+this.co*n[2]);this.skin.push(this.mode)}
 }
 tri(a,b,c,k,na,nb,nc){
  if(this.norm&&!na)na=nb=nc=faceNormal(a,b,c);
  this.vert(a,k,na);this.vert(b,k,nb);this.vert(c,k,nc);
 }
 quad(a,b,c,d,k,na,nb,nc,nd){
  if(this.norm&&!na)na=nb=nc=nd=faceNormal(a,b,c);
  this.tri(a,b,c,k,na,nb,nc);this.tri(a,c,d,k,na,nc,nd);
 }
 poly(points,c){
  for(let i=2;i<points.length;i++)this.tri(points[0],points[i-1],points[i],c);
 }
 box(x,y,z,w,h,d,c,shade=1,rot=0){
  const cs=Math.cos(rot),sn=Math.sin(rot);
  const at=(i,j,k)=>[x+(cs*w*i-sn*d*k)*.5,y+h*j*.5,z+(sn*w*i+cs*d*k)*.5];
  const a=at(-1,-1,1),b=at(1,-1,1),e=at(-1,1,1),f=at(1,1,1),
    g=at(-1,-1,-1),k=at(1,-1,-1),m=at(-1,1,-1),n=at(1,1,-1);
  this.quad(a,b,f,e,tint(c,1-.09*shade));this.quad(k,g,m,n,tint(c,1-.19*shade));
  this.quad(g,a,e,m,tint(c,1-.30*shade));this.quad(b,k,n,f,tint(c,1-.035*shade));
  this.quad(e,f,n,m,tint(c,1+.08*shade));this.quad(g,k,b,a,tint(c,1-.43*shade));
 }
 cyl(x,y,z,r,h,c,N=8,rt=r,lit=1,cap=true){
  let a=[x+r,y,z],b=[x+rt,y+h,z];
  for(let i=1;i<=N;i++){
   const t=i*tau/N,co=Math.cos(t),sn=Math.sin(t);
   const p=[x+r*co,y,z+r*sn],q=[x+rt*co,y+h,z+rt*sn];
   const col=lit?tint(c,1+lit*(.17*Math.cos(t-1.25)-.115)):c;
   if(rt<=.001)this.tri(a,b,p,col);else this.quad(a,b,q,p,col);
   if(cap&&r>0)this.tri([x,y,z],a,p,tint(c,1-.36*lit));
   if(cap&&rt>0)this.tri([x,y+h,z],q,b,tint(c,1+.08*lit));
   a=p;b=q;
  }
 }
 rod(a,b,r,c,n=5,rb=r,lit=1,end=false) {
  const v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[1])>.87?[0,0,1]:[0,1,0])),w=cross(u,v);
  let q=add(a,mul(u,r)),p=add(b,mul(u,rb));
  for(let i=1;i<=n;i++){
   const k=i*tau/n,dir=add(mul(u,Math.cos(k)),mul(w,Math.sin(k)));
   const e=add(a,mul(dir,r)),f=add(b,mul(dir,rb));
   const shade=1+lit*(.13*dir[0]+.16*dir[1]+.08*dir[2]-.09);
   if(rb===0)this.tri(q,p,e,tint(c,shade));else this.quad(q,p,f,e,tint(c,shade));
   if(end){this.tri(a,q,e,c);this.tri(b,f,p,c)}
   q=e;p=f;
  }
 }
 band(x,y,z,r,w,c,N=48,start=0,end=tau,vertical=true){
  const at=(a,t)=>vertical?[x+Math.sin(a)*t,y+Math.cos(a)*t,z]:[x+Math.sin(a)*t,y,z+Math.cos(a)*t];
  let a=at(start,r),b=at(start,r-w);
  for(let i=1;i<=N;i++){
   const t=start+(end-start)*i/N, q=at(t,r),p=at(t,r-w);
   this.quad(a,b,p,q,c);a=q;b=p;
  }
 }
 build(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  geo.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
  if(this.norm){
   geo.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));
   geo.setAttribute('skin',new T.Float32BufferAttribute(this.skin,1));
  }
  geo.computeBoundingSphere();
  return geo;
 }
}
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/(Math.hypot(...a)||1));
export const faceNormal=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)));
export function disposeTree(root){
 const set=new Set();
 root.traverse(o=>{
  if(o.geometry)set.add(o.geometry);
  if(o.material)for(const m of [o.material].flat()){
   set.add(m);if(m.map)set.add(m.map);
   if(m.uniforms)for(const v of Object.values(m.uniforms))if(v.value?.isTexture&&!v.value.userData.shared)set.add(v.value);
  }
 });
 set.forEach(m=>m.dispose());root.clear();
}
export function label(tex,w,h){
 const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,alphaTest:.02,polygonOffset:true,polygonOffsetFactor:-1}));
 tex.colorSpace=T.SRGBColorSpace;return m;
}
