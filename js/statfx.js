// 상황별 능력치 영향. 마지막에 불러옵니다. 숫자는 여기서 조정
TUNE.fx={
 near:2.6,            // 압박으로 치는 거리
 press:1.4,           // 압박 속 오차 (밸런스가 줄여 줌)
 hurry:1.1,           // 달리면서 찰 때 (터치)
 twist:1.0,           // 몸을 틀어 찰 때 (민첩)
 tired:.8,            // 지쳤을 때
 angle:.05,           // 슛·패스 추가 각도 오차(라디안)
 trap:{from:6,keep:[.65,.12],side:.3}, // 첫 터치: 터치가 낮을수록 공이 튄다
 air:{range:1.7,lose:.36}
};
const FX=TUNE.fx;
const heat=q=>Math.min(1,field(-q.team).reduce((s,o)=>s+Math.max(0,1-dist(o,q)/FX.near),0));
// 상황이 나쁠수록 커지는 오차 배수. a: 차려는 방향
function hardness(q,a){
 const run=Math.min(1,speedOf(q)/val('속도',q)),twist=Math.abs(wrap(a-q.h))/Math.PI;
 return 1+heat(q)*FX.press*(1.15-st(q,'밸런스'))+run*FX.hurry*(1.15-st(q,'터치'))+twist*FX.twist*(1.15-st(q,'민첩'))+(1-(q.sta??1))*FX.tired;
}
// 슛·패스: 타격 직후 상황 오차를 더한다
{strike=layer('strike','statfx',strike,strike0=>(name,o,pw)=>{
 const q=p,face=q.h;strike0(name,o,pw);
 if(last!==q||trail.length)return;
 const sp=Math.hypot(b.vx,b.vy);if(sp<.5)return;
 const a0=Math.atan2(b.vy,b.vx),h=q.h;q.h=face;
 const bad=hardness(q,a0)-1;q.h=h;
 const a=a0+(rnd()-.5)*2*FX.angle*bad,v=sp*(1-bad*.04*rnd());
 b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;
})}
// 첫 터치
let touched=null;
{actors=layer('actors','statfx',actors,actors0=>dt=>{actors0(dt);
 const q=holder;
 if(q&&q!==touched&&!q.gk&&!(q.swing>0)){
  const rx=b.vx-q.vx,ry=b.vy-q.vy,rel=Math.hypot(rx,ry);
  if(rel>FX.trap.from&&b.z<1){
   const t=st(q,'터치'),keep=lerp(FX.trap.keep,t)*(1+heat(q)*(1-st(q,'반응속도'))),side=(rnd()-.5)*rel*FX.trap.side*(1-t);
   b.vx=q.vx+rx*keep-ry/rel*side;b.vy=q.vy+ry*keep+rx/rel*side;q.touch=time+.12;b.knuckle=0;last=q;
  }
 }
 touched=q;
})}
// 공중볼 경합: 몸무게, 키, 몸싸움, 가속도(점프)
const airPower=q=>mass(q)*hr(q)**3*(.4+st(q,'몸싸움'))*(.7+.6*st(q,'가속도'))*(.6+.4*(q.bal??1));
function airDuel(q){
 const o=field(-q.team).filter(o=>!(o.fall>time)&&dist(o,q)<FX.air.range).sort((a,c)=>airPower(c)-airPower(a))[0];
 if(!o)return 1;
 const r=airPower(q)/(airPower(q)+airPower(o)),l=dist(q,o)||1,nx=(o.x-q.x)/l,ny=(o.y-q.y)/l;
 o.z||=.01;o.vz=2.4;
 if(r<FX.air.lose){knock(q,-nx,-ny,.4);q.stun=time+.4;b.vx=nx*-4+(rnd()-.5)*5;b.vy=ny*-4+(rnd()-.5)*5;b.vz=3;last=o;burst(b.x,b.y,b.z,'공중볼 차단!',.6);return 0}
 knock(o,nx,ny,(r-FX.air.lose)*.8);return 1+(1-r)*2.5;
}
