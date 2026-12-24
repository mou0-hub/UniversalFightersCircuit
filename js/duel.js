// 경합: 부딪힘, 넘어짐, 몸싸움, 게다리 수비, 압박, 넛맥
const strength=q=>val('몸싸움',q)*wr(q)*(q.crab?TUNE.crab.power:1)*(q==ctl&&keys.c?1.5:1);
function fall(q,dx,dy){
 if(q.gk||q.fall>time)return;
 const d=TUNE.fall.time*(1.5-(q.stat??stat).밸런스/100)*wr(q)**-.3,l=Math.hypot(dx,dy)||1;
 q.fall=q.stun=time+d;q.fallDur=d;q.fallX=dx/l;q.fallY=dy/l;q.bal=TUNE.fall.getUp;q.wind=null;q.lunging=false;q.lunge=q.slide=0;
 if(holder==q)holder=null;snd(90,.18,.4);shake=Math.max(shake,5);
}
// q가 o를 (nx,ny) 방향으로 들이받는다
function jolt(q,o,nx,ny,force){
 const k=strength(q)/(strength(q)+strength(o));
 o.bal=Math.max(0,(o.bal??1)-force*k*2);o.vx+=nx*force*k*4;o.vy+=ny*force*k*4;
 if(o.bal<TUNE.fall.bal)fall(o,nx,ny);
}
function collide(a,c,nx,ny){
 const B=TUNE.bump,closing=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny,near=dist(a,b)<2||dist(c,b)<2;
 if(near){a.jostle=c.jostle=time+.15;a.jx=nx;a.jy=ny;c.jx=-nx;c.jy=-ny}
 if(closing>B.speed&&!(a.hit>time)&&!(c.hit>time)){a.hit=c.hit=time+B.cd;const f=(closing-B.speed)*B.impact+B.impact;jolt(a,c,nx,ny,f);jolt(c,a,-nx,-ny,f);snd(120,.07,.25)}
}
function shoulder(){
 const o=foe,d=dist(ctl,o);if(d>TUNE.bump.reach||ctl.stun>time||ctl.hit>time)return;
 ctl.hit=time+TUNE.bump.cd;const nx=(o.x-ctl.x)/d,ny=(o.y-ctl.y)/d;
 ctl.jostle=o.jostle=time+.35;ctl.jx=nx;ctl.jy=ny;o.jx=-nx;o.jy=-ny;
 o.vx+=nx*TUNE.bump.push*strength(ctl)/(strength(ctl)+strength(o));o.vy+=ny*TUNE.bump.push*strength(ctl)/(strength(ctl)+strength(o));
 jolt(ctl,o,nx,ny,TUNE.bump.press);snd(130,.1,.3);say('어깨 몸싸움');
}
function nutmeg(){
 const N=TUNE.nut;if(ctl.stun>time||ctl.nut>time||dist(ctl,b)>reach(ctl)||b.z>.6)return;
 const a=input.x||input.y?Math.atan2(input.y,input.x):ctl.h,c=Math.cos(a),n=Math.sin(a),sp=Math.hypot(ctl.vx,ctl.vy);
 b.vx=c*(sp+N.push);b.vy=n*(sp+N.push);b.wz=0;last=ctl;holder=null;ctl.h=a;ctl.vx=c*(sp+N.burst);ctl.vy=n*(sp+N.burst);
 ctl.nut=time+N.cd;ctl.touch=time+.45;b.ghost=time+N.ghost;
 let through=false;for(const o of field(-ctl.team))if(dist(o,ctl)<2.2&&Math.abs(wrap(ang(ctl,o.x,o.y)-a))<.5){o.stun=time+N.stun*(1.4-val('반응속도',o));through=true}
 say(through?'넛맥!':'치고 달리기');
}
// 조작 선수의 수비·드래그 이동. 직접 움직였으면 true
function special(dt){
 const q=ctl,theirs=owner()?.team<0,free=!(q.stun>time||q.slide>time||q.lunge>time);
 q.crab=free&&theirs&&!!keys.c;q.drag=free&&holder==q&&!!keys.z;
 if(!free)return false;
 if(q.crab){ // 공을 보고 낮게 옆걸음
  q.h=ang(q,b.x,b.y);const s=val('속도',q)*TUNE.crab.speed,k=Math.min(1,TUNE.crab.accel*dt);
  q.vx+=(input.x*s-q.vx)*k;q.vy+=(input.y*s-q.vy)*k;q.x+=q.vx*dt;q.y+=q.vy*dt;inside(q,.4);return true}
 if(q.drag&&(input.x||input.y)){
  const D=TUNE.drag,a=Math.atan2(input.y,input.x);
  if(Math.abs(wrap(a-q.h))<.8){input.boost=D.fwdBoost;return false}
  // 옆·뒤: 멈춰 서서 공을 끌어온 쪽으로 몸을 돌린다
  const k=Math.max(0,1-D.brake*dt);q.vx*=k;q.vy*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;
  const turn=D.turn*val('민첩',q)/7*dt;q.h+=Math.max(-turn,Math.min(turn,wrap(ang(q,b.x,b.y)-q.h)));inside(q,.4);return true}
 if(theirs&&keys.d){ // 압박
  const t=val('반응속도',q),x=b.x+b.vx*t-q.x,y=b.y+b.vy*t-q.y,l=Math.hypot(x,y)||1;input={x:x/l,y:y/l,boost:1};
  if(!(q.tackle>time)&&dist(q,b)<reach(q)-TUNE.press.margin&&Math.abs(wrap(ang(q,b.x,b.y)-q.h))<TUNE.press.arc){q.follow=time+.2;tackle(false)}}
 return false;
}
