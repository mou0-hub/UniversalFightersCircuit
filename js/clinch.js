// ===== 막아서기 ↔ 뿌리치고 뚫기 (충돌 → 밀어붙이기 → 뿌리치기) =====
// 항목을 추가하면 자동 후보가 됩니다. score(c)가 높은 동작을 고릅니다. s: 손잡이 방향, w: 반복 흔들림(-1~1)
// CLINCH: 막는 쪽. c 는 뚫는 쪽 진행 방향에서 본 막는 쪽 위치(front, side, behind)와 막는 쪽 능력
const CLINCH={
 '가슴 받아 막기':{gap:.85,score:c=>c.front*1.1+c.str*.5,pose:(P,s,w)=>{lean(P,.42+w*.08,.22);for(const n of[1,-1]){P['ha'+n]=[.8+w*.1,n*.24,1.22];P['el'+n]=[.42,n*.55,1.1]}}},
 '어깨 들이박기':{gap:.62,score:c=>c.front*.8+c.heavy*.6+c.str*.3,pose:(P,s,w)=>{lean(P,.62+w*.06,.34);P['sh'+s][0]+=.22;P['ha'+s]=[.55,s*.2,.9];P['el'+s]=[.3,s*.6,.95];P['ha'+-s]=[.75,-s*.4,1.05]}},
 '팔 뻗어 가로막기':{gap:.95,score:c=>c.side*1.1+c.agi*.4,pose:(P,s,w)=>{lean(P,.24,.14);P.chest[1]+=s*.22;P['ha'+-s]=[.95,s*(.35+w*.1),1.28];P['el'+-s]=[.55,-s*.15,1.25];P['ha'+s]=[.6,s*.6,.95]}},
 '유니폼 잡아채기':{gap:.9,score:c=>c.behind*1.6+(1-c.str)*.2,pose:(P,s,w)=>{lean(P,-.34-w*.08,.2);for(const n of[1,-1]){P['ha'+n]=[.85,n*.14,1.08+w*.05];P['el'+n]=[.42,n*.42,1.05]}}}
};
// SHED: 뚫는 쪽. spin: 뿌리치며 몸을 돌리는 바퀴 수
const SHED={
 '밀어붙여 뚫기':{score:c=>c.front*.7+c.str*.9+c.heavy*.3,pose:(P,s,w)=>{lean(P,.3,.1);for(const n of[1,-1]){P['ha'+n]=[.85,n*.3,1.45];P['el'+n]=[.45,n*.55,1.2]}}},
 '팔 쳐내고 넘기':{score:c=>c.front*.4+c.side*.5+c.agi*.8+c.skill*.3,pose:(P,s,w)=>{lean(P,.3,.05);P.chest[1]-=s*.3;P['ha'+s]=[.45,-s*.45,1.85];P['el'+s]=[.25,s*.15,1.65];P['ha'+-s]=[.6,-s*.2,.8]}},
 '몸 돌려 빠지기':{spin:1,score:c=>c.side*.5+c.agi*.6+c.bal*.6,pose:(P,s,w)=>{lean(P,.2,.18);for(const n of[1,-1]){P['ha'+n]=[.15,n*.75,1.05];P['el'+n]=[.05,n*.6,1.15]}}},
 '끌고 달리기':{score:c=>c.behind*1.3+c.str*.5,pose:(P,s,w)=>{lean(P,.55,.16);for(const n of[1,-1]){P['ha'+n]=[.3+n*w*.5,n*.5,1.05];P['el'+n]=[n*w*.25,n*.55,1.05]}}}
};
// 범위는 [능력치 0, 능력치 1]. dur, impact, drive 는 상황 값에 곱하는 범위
TUNE.clinch={dur:[1,1.9],        // 힘이 비슷할수록 길다
 shed:[.66,.42],   // 판단: 뿌리치기를 시도하는 시점(진행 비율)
 pump:[9,17],      // 적극성: 다리를 구르는 빠르기
 impact:[.05,.16], // 몸싸움: 부딪치는 순간 밀리는 정도(접근 속도당)
 drive:[1.6,3],    // 몸싸움: 밀려 이동하는 속도
 fall:[.3,.65],   // 밸런스: 이만큼 밀리면 넘어진다
 stagger:[.03,.18], // 밸런스: 이만큼 밀리면 휘청인다
 burst:[3,6.5],    // 순간 가속: 뿌리치고 튀어 나가는 속도
 knock:[2.5,5]};   // 몸싸움: 진 쪽이 튕겨 나가는 속도
// 상체를 f 만큼 숙이고 h 만큼 낮춘다
function lean(P,f,h){P.chest[0]+=f;P.head[0]+=f*1.35;P.hip[2]-=h;for(const n of['chest','head','sh1','sh-1'])P[n][2]-=h+Math.abs(f)*.18;P.sh1[0]+=f;P['sh-1'][0]+=f}
const grit=q=>strength(q)*(.6+.4*(q.sta??1))*(.7+.3*(q.bal??1));
const busy=q=>q.gk||q.clinch||q.wr||q.dash||q.fall>time||q.stun>time||q.dive>time||q.wind||q.z>0||q.rest>time;
// 가려는 방향과 상대 쪽이 겹치는 정도. 공을 가진 선수가 가장 앞선다
const urge=(q,o)=>(q===holder||q===carrier?2:0)+(q.to?Math.cos(ang(q,q.to[0],q.to[1])-ang(q,o.x,o.y)):0);
function burstDust(x,y,n){for(let i=0;i<n;i++){const a=i*6.283/n;fx.push({x,y,z:.1,vx:Math.cos(a)*2.4,vy:Math.sin(a)*2.4,vz:1.4,t:time,life:.3})}}
function pickMove(table,c,last){return Object.entries(table).sort((x,y)=>(y[1].score(c)-(last===y[0]?.35:0))-(x[1].score(c)-(last===x[0]?.35:0)))[0][0]}
// q 가 o 를 막거나, o 를 뚫으려 하거나: 가려는 쪽이 a(뚫는 쪽), 남은 쪽이 d(막는 쪽)
function startClinch(q,o){
 const[a,d]=urge(q,o)>=urge(o,q)?[q,o]:[o,q],T=TUNE.clinch;
 const u=ang(a,d.x,d.y),h=a.to?ang(a,a.to[0],a.to[1]):a.h,rel=u-h;
 const where={front:Math.max(0,Math.cos(rel)),side:Math.abs(Math.sin(rel)),behind:Math.max(0,-Math.cos(rel))};
 const of=p=>({...where,str:st(p,'몸싸움'),agi:st(p,'민첩'),skill:st(p,'터치'),bal:st(p,'밸런스'),heavy:wr(p)/hr(p)});
 const name=pickMove(CLINCH,of(d),d.lastClinch),shed=pickMove(SHED,of(a),a.lastShed);
 const even=1-Math.min(1,Math.abs(grit(a)-grit(d))/(grit(a)+grit(d))*4);
 const closing=Math.max(0,(a.vx-d.vx)*Math.cos(u)+(a.vy-d.vy)*Math.sin(u));
 const hit=closing*(lerp(T.impact,st(a,'몸싸움'))*wr(a)-lerp(T.impact,st(d,'몸싸움'))*wr(d)*where.front);
 const k={a,d,name,shed,t0:time,dur:lerp(T.dur,even),at:lerp(T.shed,st(a,'판단')),pump:lerp(T.pump,st(a,'적극성')),m:0,boost:0,hit,x:(a.x+d.x)/2,y:(a.y+d.y)/2,u,h};
 a.clinch=d.clinch=k;a.lastShed=shed;d.lastClinch=name;say(`${name} ↔ ${shed}`);
 const power=Math.min(1,closing/val('속도',a));
 shake=Math.max(shake,5+10*power);burstDust(k.x,k.y,6+Math.round(8*power));sfx.thud(.5+.5*power)}
function endClinch(k,settle){
 const{a,d,m,h}=k,T=TUNE.clinch;a.clinch=d.clinch=null;a.rest=d.rest=time+TUNE.bump.cd*18;
 if(!settle)return;
 const[win,lose]=m>=0?[a,d]:[d,a],l=Math.hypot(lose.x-win.x,lose.y-win.y)||1,nx=(lose.x-win.x)/l,ny=(lose.y-win.y)/l;
 const power=Math.abs(m),knock=lerp(T.knock,st(win,'몸싸움'));
 if(power>lerp(T.fall,st(lose,'밸런스'))){fall(lose,nx,ny);hurt(lose,.7);lose.vx+=nx*knock;lose.vy+=ny*knock;shake=Math.max(shake,15);burstDust(lose.x,lose.y,12);sfx.thud(1)}
 else if(power>lerp(T.stagger,st(lose,'밸런스'))){lose.stun=time+.35;stagger(lose,nx,ny);lose.vx+=nx*knock*power*1.5;lose.vy+=ny*knock*power*1.5;sfx.thud(.6)}
 else{for(const[q,s]of[[win,-1],[lose,1]]){q.vx+=nx*s*knock*.6;q.vy+=ny*s*knock*.6;stagger(q,nx*s,ny*s)}shake=Math.max(shake,9);burstDust(k.x,k.y,8);sfx.thud(.8);say('서로 튕겨 나갔다')}
 if(win===a){const go=lerp(T.burst,blend(a,'burst'));a.vx+=Math.cos(h)*go;a.vy+=Math.sin(h)*go;a.h=h;a.stun=0;say(`${k.shed} 성공`)}
 else say(`${k.name}에 막혔다`)}
function clinchStep(dt){
 for(const q of players){const k=q.clinch;
  if(k){if(q!==k.a)continue;const{a,d}=k,T=TUNE.clinch,t=(time-k.t0)/k.dur;
   if(t<0||[a,d].some(o=>o.fall>time||o.wr||o.dive>time||Math.hypot(o.kx??0,o.ky??0)>1.5)||dist(a,d)>3){endClinch(k);continue}
   // 충돌로 밀린 뒤 힘 차이가 쌓인다. 뿌리치는 구간에서는 뚫는 쪽의 민첩·밸런스가 더해진다
   const s=Math.max(0,(t-k.at)/(1-k.at)),edge=(grit(a)-grit(d))/(grit(a)+grit(d))*3+k.boost;
   const slip=s*((st(a,'민첩')+st(a,'밸런스'))-(st(d,'밸런스')+st(d,'몸싸움')))*.5,surge=Math.sin((time-k.t0)*k.pump)*.2*(1-s);
   k.m=Math.max(-1,Math.min(1,edge*t+slip+k.hit*(1-t)+surge));
   const v=k.m*lerp(T.drive,st(k.m>0?a:d,'몸싸움'))*dt,gap=CLINCH[k.name].gap/2,ux=Math.cos(k.u),uy=Math.sin(k.u);
   k.x+=Math.cos(k.h)*v;k.y+=Math.sin(k.h)*v;
   // 뿌리칠 때는 막는 쪽을 옆으로 흘려 보낸다
   const slide=s*Math.max(0,k.m)*gap*1.4*a.hd;
   for(const[o,n]of[[a,-1],[d,1]]){
    // 맞붙는 자리까지는 제 발 속도로 다가간다
    const mx=k.x+ux*gap*n-(n<0?0:uy*slide)-o.x,my=k.y+uy*gap*n+(n<0?0:ux*slide)-o.y,step=Math.min(1,val('속도',o)*dt/(Math.hypot(mx,my)||1));o.x+=mx*step;o.y+=my*step;inside(o,.4);o.vx=o.vy=0;o.stun=Math.max(o.stun??0,time+.05);o.sta=Math.max(0,(o.sta??1)-dt*.04)}
   a.h=k.h+(SHED[k.shed].spin??0)*6.283*s*a.hd;d.h=ang(d,a.x,a.y);
   if(t>=1)endClinch(k,true);
   continue}
  // 시작: 공 근처에서 맞붙어 잠깐 비빈 뒤, 판단이 좋을수록 이길 만할 때만 건다
  if(busy(q)||dist(q,b)>4){q.rub=0;continue}
  const o=field(-q.team).find(o=>!busy(o)&&dist(q,o)<1.35);
  q.rub=o?(q.rub??0)+dt:0;
  // 슛 기회는 끊지 않는다: 골문 앞 지역에서는 붙잡지 않고 중원에서만 승부
  if(Math.abs(b.x)>W.L*.45){q.rub=0;continue}
  if(o&&q.rub>.3-st(q,'판단')*.15&&grit(q)/(grit(q)+grit(o))>.4+st(q,'판단')*.1){q.rub=0;startClinch(q,o)}}}
