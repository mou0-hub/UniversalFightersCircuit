// 차징 태클과 체형·능력치 모션. rig.js 다음에 불러옵니다. 범위는 [최소, 최대]
TUNE.motion={
 charge:[.45,.9],   // 게이지가 다 차는 시간(가속도 높을수록 짧음)
 reach:[.7,1.7],    // 게이지에 따른 돌진 시간 배수
 speed:[.85,1.25],  // 게이지에 따른 속도 배수
 force:[.75,1.45],  // 게이지에 따른 충격 배수
 lift:[.15,.95],    // 달리는 속도에 따른 비행 높이
 cost:[.05,.24],    // 게이지에 따른 체력 소모
 arm:[.55,.95],     // 밀 때 팔 뻗는 길이(몸싸움)
 pump:[7,15]        // 밀 때 손을 주고받는 빠르기(적극성)
};
const M=TUNE.motion,unit01=v=>Math.max(0,Math.min(1,v));
const chargeTime=q=>lerp(M.charge,1-st(q,'가속도'));
const gaugeOf=q=>q.chg==null?0:unit01((time-q.chg)/chargeTime(q));
const nearestFoe=q=>field(-q.team).sort((a,c)=>dist(a,q)-dist(c,q))[0];
// AI의 게이지: 거리와 상대의 버티는 힘, 남은 체력으로 정하고 판단이 낮을수록 빗나간다
function aiPower(q){
 const o=nearestFoe(q),need=(dist(q,o)/A.ai.range+guard(o,speedOf(o))/(attack(q,speedOf(q),'tackle')+guard(o,speedOf(o))))/2;
 return unit01(need*(.5+.5*(q.sta??1))+(rnd()-.5)*(1-st(q,'판단')))}
launch=layer('launch','motion',launch,launch0=>(q,kind,pow)=>{
 const sp=Math.hypot(q.vx,q.vy),sta=q.sta??1;
 if(!launch0(q,kind))return false;
 if(kind!='tackle')return true;
 pow??=aiPower(q);
 const d=q.dash,run=unit01(sp/val('속도',q)),eff=pow*(.4+.6*sta),body=wr(q)/hr(q);
 d.pow=eff;d.end=d.go+A.tackle.time*lerp(M.reach,eff)*(.8+.4*run);
 d.mul=lerp(M.speed,eff);d.force=lerp(M.force,eff)*(.85+.3*run*body);
 d.lift=lerp(M.lift,run*eff)/body;
 q.stun=d.end;q.sta=Math.max(0,sta-lerp(M.cost,pow)*wr(q)/(.5+st(q,'지구력')));
 return true});
// 조작: G(바디태클)를 누르고 있으면 차징, 떼면 발동
const down0=onkeydown,up0=onkeyup;
onkeydown=e=>{if(code(e)=='g'){if(!e.repeat&&!paused&&!spectating&&!(ctl.stun>time)&&!(ctl.cool>time))ctl.chg=time;return}down0(e)};
onkeyup=e=>{if(code(e)=='g'){if(ctl.chg!=null){const p_=gaugeOf(ctl);ctl.chg=null;launch(ctl,'tackle',p_)}return}up0(e)};
// 맞붙으면 공 위치와 상관없이 서로 민다
const collide0=collide;
collide=(a,c,nx,ny)=>{collide0(a,c,nx,ny);a.jostle=c.jostle=time+.2;a.jx=nx;a.jy=ny;c.jx=-nx;c.jy=-ny};
pose3=layer('pose3','motion',pose3,pose1=>q=>{
 const P=pose1(q),hs=hr(q),heavy=wr(q)/hs,chg=gaugeOf(q),d=q.dash;
 const run=unit01(Math.hypot(q.vx,q.vy)/val('속도',q));
 // 체형·능력: 무거우면 넓게 딛고, 빠르면 더 숙인다
 for(const s of[1,-1]){P['ft'+s][1]*=heavy;P['el'+s][1]*=heavy;P['ha'+s][0]*=.6+st(q,'가속도')*.6}
 P.chest[0]+=run*(st(q,'속도')-.5)*.3;P.head[0]+=run*(st(q,'속도')-.5)*.4;
 if(chg){ // 차징: 낮게 웅크리고 어깨를 뒤로 뺀다
  const low=chg*.28;P.hip[2]-=low;P.chest[2]-=low;P.head[2]-=low*1.2;P.chest[0]-=chg*.15;
  for(const s of[1,-1]){P['ft'+s][0]=s*q.hd*.35*chg;P['ha'+s]=[-.35*chg,s*.4,.8-low]}}
 if(d?.kind=='tackle'&&time>=d.go){ // 날아서 어깨부터 들이받는다
  const k=.5+(d.pow??.5)*.5,s=q.hd;
  P.hip=[0,0,.75];P.chest=[.55*k,0,1.05];P.head=[.65*k,-s*.2,1.3];
  P['sh'+s]=[.85*k,s*.2,1.12];P['el'+s]=[.6*k,s*.36,.82];P['ha'+s]=[.8*k,s*.08,.95];
  P['sh'+-s]=[.35*k,-s*.34,1.15];P['el'+-s]=[0,-s*.65,1.1];P['ha'+-s]=[-.4*k,-s*.75,1.2];
  for(const n of[1,-1]){P['kn'+n]=[-.3*k,n*.18,n==s?.55:.4];P['ft'+n]=[-.75*k,n*.22,n==s?.5:.22]}}
 else if(q.jostle>time&&!(q.fall>time)){ // 서로 밀기: 두 손이 상대 가슴을 민다
  const o=nearestFoe(q),c=Math.cos(q.h),n=Math.sin(q.h),f=(q.jx??c)*c+(q.jy??n)*n,l=-(q.jx??c)*n+(q.jy??n)*c;
  const win=strength(q)/(strength(q)+strength(o)),len=lerp(M.arm,st(q,'몸싸움'))*hs,z=1.25*hr(o)/hs;
  const beat=Math.sin(time*lerp(M.pump,st(q,'적극성'))+q.slot*2)*.14,lean=(win-.5)*.9+.15;
  P.chest[0]+=f*lean;P.chest[1]+=l*lean;P.head[0]+=f*lean*1.2;P.head[1]+=l*lean*1.2;
  for(const s of[1,-1]){const r=len+beat*s,side=s*.24;
   P['ha'+s]=[f*r-l*side,l*r+f*side,z];
   P['el'+s]=[f*r*.45-l*s*(.5-win*.2),l*r*.45+f*s*(.5-win*.2),z-.22]}
  P['ft1'][0]=.3;P['ft-1'][0]=-.45*win-.15}
 return P});
// 다리가 짧거나 가속이 좋으면 발이 더 바쁘다
const sim0=simulate;
simulate=q=>{const s=q.step??0,R=sim0(q);q.step=s+(q.step-s)*(.7+.6*st(q,'가속도'))/hr(q);return R};
draw=layer('draw','motion',draw,draw1=>()=>{draw1();if(ctl.chg==null||spectating)return;
 const c=cam([ctl.x,ctl.y,2.7]);if(c[2]<.5)return;const [x,y]=scr(c),v=gaugeOf(ctl);
 g.fillStyle='#0f1b33';g.fillRect(x-32,y-6,64,10);g.fillStyle=v>.85?'#ff4d4d':'#ffb100';g.fillRect(x-30,y-4,60*v,6)});
