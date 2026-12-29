// ===== 비비기·잡아당기기 승부 (1~2초) =====
// 항목을 추가하면 자동 후보가 됩니다. score(c)가 높은 동작을 고르고, pose(P,s,w)는 A(거는 쪽)의 자세입니다
const CLINCH={
 '유니폼 잡아당기기':{gap:1,score:c=>c.behind*1.2+(1-c.str)*.3,pose:(P,s,w)=>{P['ha'+s]=[.95,0,1.25];P['el'+s]=[.6,s*.35,1.2];for(const n of['chest','head'])P[n][0]-=.25+w*.12}},
 '팔 걸기':{gap:.8,score:c=>c.side*.9+c.agi*.4,pose:(P,s,w)=>{P['ha'+-s]=[.6,s*.25,1.15];P['el'+-s]=[.45,-s*.5,1.2];P.chest[1]+=s*(.18+w*.08)}},
 '어깨 밀기':{gap:.75,score:c=>c.str*.9+c.heavy*.2,pose:(P,s,w)=>{for(const n of['chest','head','sh1','sh-1']){P[n][0]+=.3+w*.1;P[n][2]-=.22}P['ft'+s]=[-.55,s*.25,.08];P['ft'+-s]=[.2,-s*.25,.08]}},
 '채 걸고 힘겨루기':{gap:1.35,score:c=>c.front*.8+c.skill*.6,pose:(P,s,w)=>{P['ha'+s]=[.75,-s*.1,1.2+w*.25];P['el'+s]=[.45,s*.35,1.05];P['ha'+-s]=[.55,-s*.1,1];P.hip[2]-=.15;P.chest[2]-=.1}}
};
const grit=q=>strength(q)*(.6+.4*(q.sta??1))*(.7+.3*(q.bal??1));
const busy=q=>q.gk||q.clinch||q.wr||q.dash||q.fall>time||q.stun>time||q.dive>time||q.wind||q.z>0||q.rest>time;
function startClinch(a,d){
 const toA=ang(d,a.x,a.y)-d.h,c={behind:Math.max(0,-Math.cos(toA)),front:Math.max(0,Math.cos(toA)),side:Math.abs(Math.sin(toA)),str:st(a,'몸싸움'),agi:st(a,'민첩'),skill:st(a,'터치'),heavy:wr(a)/hr(a)};
 const[name]=Object.entries(CLINCH).sort((x,y)=>(y[1].score(c)-(a.lastClinch===y[0]?.35:0))-(x[1].score(c)-(a.lastClinch===x[0]?.35:0)))[0];
 const even=1-Math.min(1,Math.abs(grit(a)-grit(d))/(grit(a)+grit(d))*4);
 const k={a,d,name,t0:time,dur:1+even,m:0,boost:0,x:(a.x+d.x)/2,y:(a.y+d.y)/2,h:ang(a,d.x,d.y)};
 a.clinch=d.clinch=k;a.lastClinch=name;say(name);sfx.thud(.3)}
function endClinch(k,settle){
 const{a,d,m}=k;a.clinch=d.clinch=null;a.rest=d.rest=time+TUNE.bump.cd*18;
 if(!settle)return;
 const[win,lose]=m>=0?[a,d]:[d,a],nx=(lose.x-win.x)||1,ny=lose.y-win.y,l=Math.hypot(nx,ny);
 if(Math.abs(m)>.7){fall(lose,nx,ny);hurt(lose,.7);sfx.thud(1)}
 else if(Math.abs(m)>.15){lose.stun=time+.35;stagger(lose,nx,ny);lose.vx+=nx/l*3;lose.vy+=ny/l*3;sfx.thud(.6)}
 else{for(const[q,s]of[[win,-1],[lose,1]]){q.vx+=nx/l*s*2.5;q.vy+=ny/l*s*2.5}say('뿌리쳤다')}}
function clinchStep(dt){
 for(const q of players){const k=q.clinch;
  if(k){if(q!==k.a)continue;const{a,d}=k,t=(time-k.t0)/k.dur;
   if(t<0||[a,d].some(o=>o.fall>time||o.wr||o.dive>time||Math.hypot(o.kx??0,o.ky??0)>1.5)||dist(a,d)>3){endClinch(k);continue}
   // 힘 차이만큼 밀리고, 민첩 차이만큼 주고받으며 흔들린다
   const edge=(grit(a)-grit(d))/(grit(a)+grit(d))*3+k.boost,sway=Math.sin(t*k.dur*7)*(.25+(st(d,'민첩')-st(a,'민첩'))*.2);
   k.m=Math.max(-1,Math.min(1,edge*t+sway*(1-t)));
   const ux=Math.cos(k.h),uy=Math.sin(k.h),gap=CLINCH[k.name].gap/2;k.x+=ux*k.m*dt*1.6;k.y+=uy*k.m*dt*1.6;
   for(const[o,s]of[[a,-1],[d,1]]){o.x=k.x+ux*gap*s;o.y=k.y+uy*gap*s;inside(o,.4);o.vx=o.vy=0;o.h=s<0?k.h:k.h+Math.PI;o.stun=Math.max(o.stun??0,time+.05);o.sta=Math.max(0,(o.sta??1)-dt*.04)}
   if(t>=1)endClinch(k,true);
   continue}
  // 시작: 공 근처에서 맞붙어 잠깐 비빈 뒤, 판단이 좋을수록 이길 만할 때만 건다
  if(busy(q)||dist(q,b)>4){q.rub=0;continue}
  const o=field(-q.team).find(o=>!busy(o)&&dist(q,o)<1.35);
  q.rub=o?(q.rub??0)+dt:0;
  // 슛 기회는 끊지 않는다: 골문 앞 지역에서는 붙잡지 않고 중원에서만 승부
  if(Math.abs(b.x)>W.L*.45){q.rub=0;continue}
  if(o&&q.rub>.3-st(q,'판단')*.15&&grit(q)/(grit(q)+grit(o))>.4+st(q,'판단')*.1){q.rub=0;startClinch(q,o)}}}
