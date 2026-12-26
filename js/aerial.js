// 팔 장착 클로 자세, 공 띄우기(R), 크로스(측면에서 A / AA / QA / ZA), 공중 발리(D)
TUNE.cross={ // T: 체공 시간(길수록 높음), hz: 도착 높이, spin: 휘는 회전, post: 가까운 골대(+) 먼 골대(-)
 A:{name:'크로스',T:1.1,hz:1.3,spin:14,post:-.4},
 AA:{name:'낮은 크로스',T:.55,hz:.35,spin:6,post:.5},
 QA:{name:'얼리 크로스',T:.85,hz:1.1,spin:28,post:0},
 ZA:{name:'높은 크로스',T:1.6,hz:1.8,spin:9,post:-.7}
};
TUNE.air={wide:.4,deep:2,lift:[4.6,6.6],volleyZ:[.55,2.7],volleyReach:.7,jumpAt:1.4,queue:.9};
const AR=TUNE.air;
const wideZone=q=>Math.abs(q.y)>W.S*AR.wide&&q.x*q.team>AR.deep;
function crossBall(q,key,pw=.5){
 const C_=TUNE.cross[key],t=q.team,side=Math.sign(q.y)||1;
 if(q.stun>time||q.wind||dist(q,b)>reach(q)+.3||b.z>1.2)return say('크로스: 공이 클로에 닿지 않습니다');
 const spot={x:t*(W.L-4),y:side*C_.post*W.goalW*2};
 // 판단이 높을수록 마크가 없는 동료를 고른다
 const free=o=>Math.min(6,...field(-t).map(r=>dist(r,o)));
 const mate_=field(t).filter(o=>o!=q).sort((a,c)=>(dist(a,spot)-free(a)*st(q,'판단')*1.5)-(dist(c,spot)-free(c)*st(q,'판단')*1.5))[0];
 // 받을 선수가 있는 쪽으로 반쯤 당긴다
 const tx=spot.x*.6+(mate_.x+mate_.vx*C_.T*.5)*.4,ty=spot.y*.6+(mate_.y+mate_.vy*C_.T*.5)*.4;
 const T=C_.T*(1.1-.2*pw),dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
 const bad=hardness(q,Math.atan2(dy,dx)),miss=(rnd()-.5)*2*val('긴패스',q)*bad;
 // 거리 오차와 힘의 한계: 슛파워가 낮으면 먼 크로스가 짧게 떨어진다
 const v=Math.min(d/T*(1+W.drag*d*.55)*(1+(rnd()-.5)*val('긴패스',q)*bad),val('슛파워',q)*.95);
 const turn=side*t>0?C_.spin:-C_.spin; // 골문 안쪽으로 감긴다
 const spin=-turn*(.3+1.5*st(q,'커브')**1.5),bend=W.magnus*spin*T*.5;
 const a=Math.atan2(dy,dx)-bend+miss;
 b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.vz=(C_.hz-b.z+W.g*T*T/2)/T*(1+W.drag*d*.3);
 b.wx=b.wy=0;b.wz=spin;b.knuckle=0;b.ghost=time+.35;last=q;holder=null;trail=[];
 q.swing=.3;q.follow=time+.3;q.h=a;q.kickAt=time+.3;snd(150,.16,.45);
 mate_.cross={x:tx,y:ty,until:time+T+.5};say(C_.name+'!');
}
function liftBall(q){
 if(q.stun>time||q.wind||q.liftCd>time||dist(q,b)>reach(q)||b.z>.6)return;
 const e=val('터치',q),u=st(q,'터치');
 b.vx=q.vx+Math.cos(q.h)*.7+(rnd()-.5)*e;b.vy=q.vy+Math.sin(q.h)*.7+(rnd()-.5)*e;b.vz=lerp(AR.lift,u);
 b.wx=b.wy=b.wz=0;b.ghost=time+.3;last=q;holder=null;q.liftCd=time+.8;q.touch=time+.6;q.swing=.35;q.kickAt=time+.25;snd(420,.1,.35);say('띄우기!');
}
const volleyable=q=>b.z>AR.volleyZ[0]&&b.z<AR.volleyZ[1]*hr(q)&&dist(q,b)<reach(q)+AR.volleyReach*(.5+st(q,'반응속도'));
function volley(q){
 const t=q.team,gy=(q.y>0?-1:1)*W.goalW*.65,d=Math.hypot(t*W.L-b.x,gy-b.y),hard=Math.max(0,b.z-1)*.5+speedOf(q)*.04;
 const v=val('슛파워',q)*(.95+.15*st(q,'적극성')),err=(rnd()-.5)*2*val(d>10?'중거리슛':'골결정력',q)*(1.2+hard)*(1.4-st(q,'터치'));
  const duel=airDuel(q);if(!duel){q.volley=0;q.liftCd=time+.6;return}
 const a=Math.atan2(gy-b.y,t*W.L-b.x)+err*duel*(1.5-st(q,'반응속도')*.5-st(q,'밸런스')*.5),T=d/v;
 if(b.z>AR.jumpAt){q.z=.01;q.vz=2.6+st(q,'가속도')}
 q.h=a;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.vz=(.55-b.z+W.g*T*T/2)/T+err*4;b.wx=-Math.sin(a)*20;b.wy=Math.cos(a)*20;b.wz=0;b.knuckle=0;
 last=q;holder=null;trail=[];q.volley=0;q.cross=null;q.volleyT=time+.4;q.swing=.4;q.liftCd=time+.5;
 burst(b.x,b.y,b.z,'발리!',.75);react(q);
}
function aerialStep(){
 for(const q of players){
  if(q.gk||q.stun>time||q.fall>time||q.liftCd>time)continue;
  const human=q==ctl&&!spectating,shoot=human?q.volley>time:b.x*q.team>W.L*.3&&b.vz<2&&(q.cross?.until>time||last?.team==q.team);
  if(shoot&&volleyable(q)&&!(b.ghost>time&&last!=q))volley(q);
 }
}
{actors=layer('actors','aerial',actors,actors0=>dt=>{actors0(dt);aerialStep()});
 bot=layer('bot','aerial',bot,bot0=>function(q){bot0(q);
  if(q.cross?.until>time&&holder!=q)q.to=[q.cross.x,q.cross.y];
  else if(holder==q&&wideZone(q)&&!(q.liftCd>time)&&field(q.team).some(o=>o!=q&&o.x*q.team>W.L*.45&&Math.abs(o.y)<W.S*.4)){q.liftCd=time+2;crossBall(q,rnd()<st(q,'커브')*.5?'QA':'A')}});
 const act0=act;act=(k,z,q)=>{
  if((k=='a'||k=='aa')&&!paused&&wideZone(ctl)&&owner()?.team!==-1)return crossBall(ctl,z||keys.z?'ZA':q||keys.q?'QA':k=='aa'?'AA':'A',power??.5);
  return act0(k=='aa'?'a':k,z,q)};
 const down=onkeydown;onkeydown=e=>{const k=code(e);
  if(!paused&&!spectating&&!e.repeat){
   if(k=='r'){keys[k]=1;return liftBall(ctl)}
   if(k=='d'&&b.z>AR.volleyZ[0]&&dist(ctl,b)<8){keys[k]=1;ctl.volley=time+AR.queue;return}}
  down(e)};
 pose3=layer('pose3','aerial',pose3,pose0=>q=>{const P=pose0(q),s=q.hd;
  if(q.volleyT>time){P['ft'+-s]=[.75,-s*.1,1.05];P['kn'+-s]=[.45,-s*.15,.85];P.chest[0]-=.3;P.head[0]-=.45}
  // 클로를 찬 팔: 어깨에서 클로 끝이 갈 곳을 향해 곧게 겨눈다
  if(!(q.fall>time)&&!(q.slide>time)){
   const c=Math.cos(q.h),n=Math.sin(q.h),sh=P['sh'+s],hs=hr(q);
   let aim=null;
   if(q.volleyT>time||q.kickAt>time)aim=[.9,s*.2,q.volleyT>time?1.5:1.2];
   else if(q==holder&&!q.wind&&!q.dash){const dx=b.x-q.x,dy=b.y-q.y;aim=[dx*c+dy*n,-dx*n+dy*c,(b.z+.05)/hs]}
   if(aim){const v=aim.map((a,i)=>a-sh[i]),l=Math.hypot(...v)||1,u=v.map(a=>a/l),r=Math.min(.68,l);
    P['ha'+s]=sh.map((a,i)=>a+u[i]*r);P['el'+s]=sh.map((a,i)=>a+u[i]*r*.5-(i==2?.06:0))}
  }
  return P})}
