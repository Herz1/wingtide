import {clamp,lerp,rand} from './courses.mjs';
import {palettes} from './sea.mjs';
import {vec,rgb} from './mesh.mjs';
const lightTable=palettes.map((p,i)=>({
 haze:rgb(p[0]),deep:rgb(p[1]),wave:rgb(p[2]),glow:rgb(p[3]),foam:rgb(p[4]),
 sun:vec(...p[5]).normalize(),light:rgb(p[6]),strength:p[7],
 shade:[vec(1,1,1),vec(1.03,.788,.709),vec(.45,.69,.884),vec(.696,.561,.854),vec(1,.495,.48),vec(.534,.668,.763)][i]
}));
const mist=vec(.63,.759,.803),brick=vec(.73,.18,.138),sunset=vec(.56,.064,.071),red=vec(.94,.204,.119);
const nightFog=vec(.227,.358,.56);
export function atmos(sim,u,maps,quality,opts){
 const a=sim.seaState;
 const {A,B,amount,rain,fog,snow,storm,lightning}=a;
 const skyA=lightTable[A],skyB=lightTable[B],cloud=lightTable[5];
 const overcast=Math.max(storm*.97,rain*.83,snow*.27,fog*.34);
 const isNight=n=>n===2||n===3?1:0;
 const night=lerp(isNight(A),isNight(B),amount);
 const flash=lightning*(opts.motion<.45?.038:.226);
 const f=overcast*(1-night*.34)*(sim.red?.68:1);
 const shade=(n,key,power=1)=>u[n].value.copy(skyA[key]).lerp(skyB[key],amount).lerp(cloud[key],f*power);
 const haze=shade('uHaze','haze').lerp(night>.5?nightFog:mist,(fog*.76+snow*.19));
 const ocean=shade('uDeep','deep');
 const wave=shade('uWave','wave');
 shade('uSun','sun',.71).normalize();shade('uLight','light',.68);
 shade('uGlow','glow',.67);shade('uFoam','foam',.53);
 const tint=shade('uTone','shade',.92);
 if(sim.red){
  ocean.lerp(sunset,.8);wave.lerp(red,.82);
  haze.lerp(brick,.25);
 }
 u.uNight.value=night;u.uRain.value=rain;
 u.uTimeBlend.value=amount;
 u.uMap.value=maps[A];u.uMap2.value=maps[B];u.uCloud.value=maps[5];
 u.uCloudMix.value=overcast*(sim.red?.75:1);
 u.uFlash.value=flash;u.uHaze.value.addScalar(flash*.84);tint.addScalar(flash);
 u.uStrength.value=lerp(skyA.strength,skyB.strength,amount)*(1-.73*overcast);
 u.uDist.value=[357,595,748][quality]*(1-fog*.59-rain*.16-snow*.143);
 u.uID.value=A;
}
const rnd=rand(909);
const drops=Array.from({length:540},()=>[rnd(),rnd(),rnd(),rnd()]);
export function rainFX(g,w,h,t,a,red,motion){
 const {rain,snow,fog,wind,lightning,flashT}=a;
 if(rain+snow+fog<.003)return;
 g.save();
 if(rain>.02){
  for(let i=0;i<3;i++){
   g.strokeStyle='rgba(197,237,255,'+(rain*(.23+i*.065))+')';g.lineWidth=.73+i*.43;
   g.beginPath();
   for(let j=i;j<drops.length*rain;j+=3){
    const [x,y,v,z]=drops[j];
    const yy=((y+t*(1.33+v*1.52))%1)*h;
    const X=((x+.34*(yy/h)+Math.cos(t*.34)*.14+1)%1)*w;
    const len=11+34*z;
    g.moveTo(X,yy);g.lineTo(X+len*(.33+wind*.059),yy+len);
   }
   g.stroke();
  }
 }
 if(snow>.02){
  g.fillStyle=red?'#ffe0d9':'#faffff';
  for(let j=0;j<drops.length*snow;j++){
   const [x,y,v,z]=drops[j],a=v*6.283;
   const dist=((y+t*(.32+z*.44))%1);
   const X=w*.5+Math.cos(a)*w*.78*dist+Math.sin(t+j)*9;
   const Y=h*.348+Math.sin(a)*h*.78*dist+dist*dist*h*.28;
   g.globalAlpha=(.47+v*.53)*snow;
   g.beginPath();g.arc(X,Y,(.81+2.44*x)*(.32+.94*dist),0,6.283);g.fill();
  }
 }
 if(fog>.1){
  g.globalAlpha=fog*.13;g.fillStyle='#b0cddb';g.fillRect(0,0,w,h);
 }
 if(lightning>.106&&motion>.4){
  const phase=Math.floor((t+2.1)/9.62);
  const x=w*(.63+.21*Math.sin(phase*77));
  const rng=rand(134+phase);
  g.lineWidth=2.72;g.strokeStyle='#f6ffff';g.globalAlpha=lightning*.91;
  g.beginPath();g.moveTo(x,-20);
  for(let i=0;i<15;i++)g.lineTo(x+(rng()-.5)*55+i*3.68,i*.024*h);
  g.stroke();g.globalAlpha=lightning*.055;g.fillStyle='#e2f5ff';g.fillRect(0,0,w,h);
 }
 g.restore();
}
