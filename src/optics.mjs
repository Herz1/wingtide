import * as T from 'three';
import {clamp,tau,rand} from './courses.mjs';
import {gateColors,surgeVisual} from './feel.mjs';
import {vec,rgb} from './mesh.mjs';

// A short exposure stretched away from the direction of travel. The outer
// water and shore get the longest streaks; the nearest gate, hull and player
// prompts keep a sharp silhouette. The source buffer is local to each view.
export class SlipLens {
 constructor(){
  this.scene=new T.Scene();this.camera=new T.Camera();this.targets=[];
  const uniforms=this.uniforms={screen:{value:null},direction:{value:new T.Vector2(.5,.62)},hull:{value:new T.Vector2(.5,.31)},
    width:{value:.16},impulse:{value:0},pace:{value:0},jet:{value:0},gain:{value:0},tint:{value:vec()},time:{value:0},ratio:{value:1}};
  this.mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,blending:T.NoBlending,
   vertexShader:`
    varying vec2 pos;
    void main(){pos=uv;gl_Position=vec4(position.xy,0.,1.);}
   `,fragmentShader:`
    uniform sampler2D screen;
    uniform vec2 direction,hull;
    uniform vec3 tint;
    uniform float impulse,pace,jet,gain,time,width,ratio;
    varying vec2 pos;
    void main(){
      vec2 v=pos-direction;
      vec2 rim=(pos-.5)*2.;
      float outer=smoothstep(.34,1.34,dot(rim,rim));
      vec2 nearBoat=vec2((pos.x-hull.x)*ratio,(pos.y-hull.y)*1.67);
      float clear=smoothstep(width*.86,width*1.52,length(nearBoat));
      float speed=clamp(.32*pace+.31*jet+.75*impulse,0.,1.24);
      float k=outer*clear*gain;
      vec3 c=texture2D(screen,pos).rgb;
      if(k>.005 && speed>.045){
        float l=k*(.011*pace+.029*jet+.073*impulse);
        vec2 dir=v*l;
        // A triangular shutter profile. Wider trails peak just past impact.
        vec3 sum=c*2.35;
        for(int j=1;j<=7;j++){
          float s=float(j)/7.;
          sum+=texture2D(screen,clamp(pos-dir*s,.001,.999)).rgb*(1.58-.92*s);
        }
        vec3 blur=sum/9.73;
        vec3 fringe=vec3(texture2D(screen,clamp(pos+dir*.048,.001,.999)).r,c.g,
                         texture2D(screen,clamp(pos-dir*.057,.001,.999)).b);
        c=mix(c,blur,clamp(speed*1.11,0.,.88));
        c+=(fringe-texture2D(screen,pos).rgb)*(.14+.25*impulse);
        c+=tint*k*(.017*jet+.091*impulse);
        c*=1.-k*(.062+.052*pace);
      }
      gl_FragColor=vec4(c,1.);
    }`});
  this.plane=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.plane.frustumCulled=false;
  this.scene.add(this.plane);this.offset=new T.Vector2();
 }
 paint(gl,r,cam,stage,x,y,w,h,idx,opts,t,rev,preview){
  const q=stage.quality,m=opts.motion??1;
  if(q===0||m<.44||rev||r.finish)return;
  const {kick,power}=surgeVisual(r,1),pace=clamp((r.v-48)/49);
  if(power<.07&&kick<.05&&pace<.57)return;
  if(stage.race.duo&&!preview&&kick<.025&&r.heat<.12)return;
  const shade=preview?.38:1;
  const u=this.uniforms;
  let frame=this.targets[idx];
  if(!frame||frame.image.width!==w||frame.image.height!==h){
   frame?.dispose();frame=this.targets[idx]=new T.FramebufferTexture(w,h);
   frame.minFilter=frame.magFilter=T.LinearFilter;
  }
  this.offset.set(x,y);
  gl.copyFramebufferToTexture(frame,this.offset);
  u.screen.value=frame;u.ratio.value=w/h;
  const f=stage.race.course.at(r.s+47,r.x+r.dx*.18,Math.max(.78,r.y*.37));
  const p=stage.ptr.set(f.x,f.y,f.z).project(cam);
  u.direction.value.set(clamp((1+p.x)*.5,.26,.74),clamp((1+p.y)*.5,.42,.78));
  const hull=stage.boats[r.id].position;
  p.copy(hull);p.y+=1.13+r.form*1.53;p.project(cam);
  u.hull.value.set((1+p.x)*.5,(1+p.y)*.5);
  u.width.value=clamp(3.67/(Math.max(3,hull.distanceTo(cam.position))*Math.tan(cam.fov*Math.PI/360)*2),.105,.35);
  u.gain.value=shade*(q===1?.83:1)*m;u.pace.value=pace;u.impulse.value=kick;u.jet.value=power;
  u.tint.value.copy(rgb(gateColors[r.driveColor||'jet'][1]));u.time.value=t;
  gl.render(this.scene,this.camera);
 }
 clear(){for(const frame of this.targets)frame?.dispose();this.targets=[]}
}
