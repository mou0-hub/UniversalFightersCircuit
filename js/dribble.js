// 볼 소유, 채 자세, 터치 드리블
// 드리블 위치 [앞, 낀 손 쪽, 터치 간격]
const DRIB=TUNE.dribPos;
let holder=null,ballState='자유구',mode='보통',target=null,freeze=0,shake=0,audio;
function snd(hz,len,vol){if(!audio)return;const o=audio.createOscillator(),a=audio.createGain(),n=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(hz,n);o.frequency.exponentialRampToValueAtTime(hz*.4,n+len);a.gain.setValueAtTime(vol,n);a.gain.exponentialRampToValueAtTime(.001,n+len);o.connect(a).connect(audio.destination);o.start(n);o.stop(n+len)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),reach=q=>W.arm+W[q.g]+.45+tall(q);
// 공에 닿기까지의 시간: 거리 + 몸 돌리는 시간
const eta=q=>Math.max(0,dist(q,b)-reach(q))/val('속도',q)+Math.max(0,Math.abs(wrap(ang(q,b.x,b.y)-q.h))-1)/val('민첩',q)+(q.stun>time?.5:0);
function possess(){
 const l=players.filter(q=>!q.gk).map(q=>({q,t:eta(q),d:dist(q,b)})).sort((a,c)=>a.t-c.t||a.d-c.d),a=l[0],o=l.find(x=>x.q.team!=a.q.team);
 const gap=o.t-a.t,react=val('반응속도',a.q);
 ballState=a.t>react?'자유구':gap>react?'지배':gap>.02?'터치권':a.d<o.d-.5?'터치권':'경합';
 holder=b.z<1&&a.d<reach(a.q)&&!(a.q.stun>time)?a.q:null;
}
function pose(q,dt){
 if(q.lunging)lungeStep(q);
 const s=q.hd,w=q.wind;let to=s*.35,rate=14;
 if(w){const k=(time-w.t0)/w.dur;to=k<.65?s*2.3:-s*.3;rate=k<.65?22:45;
  if(k>=1){q.wind=null;p=q;strike(w.name,w.o,w.power);p=ctl}}
 else if(q.lunge>time){to=Math.max(-.4,Math.min(.4,wrap(ang(q,b.x,b.y)-q.h)));rate=10}
 else if(q.follow>time){to=-s*1.3;rate=35}
 else if(holder==q){const h=(p=q,hand(s));p=ctl;to=Math.max(-2.5,Math.min(2.5,wrap(Math.atan2(b.y-h.y,b.x-h.x)-q.h)))}
 q.sa=(q.sa??to)+wrap(to-(q.sa??to))*Math.min(1,rate*(q.g=='short'?1.3:1)*dt);
 q.bal=Math.min(1,(q.bal??1)+val('밸런스',q)*.07*dt);
}
function dribble(){
 const o=holder;target=null;if(!o||o.swing>0)return;
 const mine=o==ctl&&!spectating,sp=Math.hypot(o.vx,o.vy),turn=mine&&(input.x||input.y)?Math.abs(wrap(Math.atan2(input.y,input.x)-o.h)):0;
 const md=mine&&keys.c?'견제':turn>1?'급회전':mine&&keys.z?'드래그':sp<1?'정지':mine&&keys.e?'달리기':'보통';
 let [fwd,side,T]=DRIB[md];const len=(W[o.g]+.6)/1.75;fwd*=len*(TUNE.drib.far-TUNE.drib.farTouch*(o.stat??stat).터치/100);T*=hr(o);side*=girth(o);
 if(md=='보통'||md=='드래그')side*=o.beat?1.5:.4; // 채를 좌우로 옮기는 리듬
 side*=o.hd*len;
 const h=md=='견제'?ang(foe==o?ctl:foe,o.x,o.y)-o.hd*1.2:o.h,c=Math.cos(h),n=Math.sin(h);
 let tx=o.x+c*fwd-n*side,ty=o.y+n*fwd+c*side;
 if(o.drag){ // 채에 붙인 채 원을 그리며 끌어온다
  const at=ang(o,b.x,b.y),a=input.x||input.y?Math.atan2(input.y,input.x):o.h,to=at+Math.max(-.7,Math.min(.7,wrap(a-at))),R=TUNE.drag.reach*len,k=Math.min(1,TUNE.drag.grip*W.dt*(.5+(o.stat??stat).터치/100));
  tx=o.x+Math.cos(to)*R;ty=o.y+Math.sin(to)*R;target=[tx,ty];mode='드래그';
  b.vx+=(o.vx+(tx-b.x)*7-b.vx)*k;b.vy+=(o.vy+(ty-b.y)*7-b.vy)*k;b.wz=0;last=o;return}
 if(mine){mode=md;target=[tx,ty]}
 if(o.touch>time)return;
 let dx=o.vx+(tx-b.x)/T-b.vx,dy=o.vy+(ty-b.y)/T-b.vy;const d=Math.hypot(dx,dy),max=Math.max(9,sp*1.5);if(d>max){dx*=max/d;dy*=max/d}
 const back=wrap(ang(o,b.x,b.y)-o.h)*o.hd<-.6?1.8:1,e=val('터치',o)*(.3+sp/8)*back/(.3+.7*o.bal);
 b.vx+=dx+(rnd()-.5)*e;b.vy+=dy+(rnd()-.5)*e;b.wz=0;b.knuckle=0;last=o;o.beat=!o.beat;o.touch=time+T;if(mine)snd(420,.04,.12);
}
