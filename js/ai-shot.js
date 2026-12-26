// AI 슛 코스 선택: 키퍼 위치·이동, 수비 길, 내 능력치로 계산. ai-gauge.js 다음에 불러옵니다
// 슛 종류 추가: 항목을 넣으면 후보에 포함. spin 감기 방향, high 골대 위쪽을 노리는 정도, need 필요한 능력치
const SHOTS={
 '직선 슛':{spin:0,high:0,need:'골결정력'},
 '왼쪽 감아차기':{spin:1,high:0,need:'커브'},
 '오른쪽 감아차기':{spin:-1,high:0,need:'커브'},
 '띄우는 슛':{spin:0,high:1,need:'터치'}
};
function planShot(q){
 const o=q.wind.o,gx=q.team*W.L,k=players.find(p_=>p_.gk&&p_.team!==q.team),judge=st(q,'판단');
 const vel=(TUNE.hit.chargeMin+TUNE.hit.chargeGain*(q.wind.power??st(q,'판단')))*o.v,press=pressure(q),w=val('커브',q);
 // 키퍼의 타격 순간 예상 위치
 const kx=k?k.x+k.vx*q.wind.dur:gx,ky=k?k.y+k.vy*q.wind.dur:0;
 let best=null;
 for(const[name,S]of Object.entries(SHOTS)){
  const skill=st(q,S.need),side=S.spin*skill;
  // 익숙하지 않은 기술일수록, 압박받을수록 흔들린다
  const err=val('골결정력',q)*(1+(S.spin||S.high?1-skill:0))*(1+press);
  for(const dir of[-1,1]){
   const d0=Math.hypot(gx-b.x,b.y),spread=err*d0;
   const ty=dir*Math.max(0,W.goalW-W.r-spread*judge),dx=gx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
   const bend=.5*W.magnus*side*w*d*d/vel; // 회전으로 휘는 거리
   const f=Math.max(0,Math.min(1,((kx-b.x)*dx+(ky-b.y)*dy)/(d*d)));
   const lateral=((kx-b.x)*-dy+(ky-b.y)*dx)/d+bend*f*(1-f); // 키퍼에서 공 길까지
   const zt=S.high?Math.max(W.r,(W.goalH-W.r)*skill):W.r;
   const reach=k?(val('민첩',k)*Math.max(0,f*d/vel-val('반응속도',k)*.6)+girth(k)*W.r*4)*(1-zt/W.goalH/2):0;
   const beat=unit01(.5+(Math.abs(lateral)-reach)/(2*spread*f+W.r));
   const inside_=unit01(.5+(W.goalW-Math.abs(ty))/(2*spread+W.r));
   const open=lane(q,{x:gx,y:ty},q.team);
   const score=beat*inside_*(S.high?skill:open)*(1+(rnd()-.5)*(1-judge));
   // 포물선 공식으로 목표 높이에 맞는 발사각을 구한다
   const g_=W.g*d*d/(2*vel*vel),disc=d*d-4*g_*(g_+zt),el=S.high&&disc>0?Math.atan((d-Math.sqrt(disc))/(2*g_)):0;
   if(!best||score>best.score)best={score,name,ty,side,el,a:Math.atan2(dy,dx)-Math.atan(bend/d),err}}}
 return best}
kickAI=layer('kickAI','ai-shot',kickAI,aimKick=>function(q,to,name,v,err,el){
 const before=q.wind;aimKick(q,to,name,v,err,el);
 if(q.wind===before||!q.wind||!name.includes('슛')||!isAI(q))return;
 const s=planShot(q),o=q.wind.o;
 o.s=[o.s[0],s.el,s.side,o.s[3],o.s[4],o.s[5]];o.a=s.a;q.to=[q.team*W.L,s.ty];q.shotKind=s.name;
});
