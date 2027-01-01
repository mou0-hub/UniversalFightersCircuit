// ===== rules =====
// 키퍼, 체력, 교체, 진영 교대
let flip=1,level='보통',bench,used;
const fresh=()=>{bench={1:[...TUNE.bench[1]],'-1':[...TUNE.bench[-1]]};used={1:0,'-1':0};for(const q of players)q.sta=1};fresh();
function setLevel(v){level=v;const k=players.find(q=>q.gk&&q.team<0);k.base??=k.stat;k.stat=Object.fromEntries(Object.entries(k.base).map(([n,s])=>[n,Math.max(1,Math.min(100,s+TUNE.level[v]))]))}
function clearBall(q){const to=bestMate(q);b.wz=0;kickAI(q,to,'패스',val('슛파워',q)*ai(q,'gClear'),'긴패스',ai(q,'gLoft'))}
function keeper(q,dt){
 const G=TUNE.gk,gx=-q.team*W.L,toward=b.vx*-q.team,coming=toward>ai(q,'kComing'),T=coming?(q.x-b.x)/b.vx:9;
 if(coming)q.saw??=time;else q.saw=null;
 const hitY=b.y+b.vy*Math.max(0,T)+st(q,'판단')*.5*W.magnus*TUNE.curl.boost*b.wz*b.vx*Math.min(1.5,Math.max(0,T))**2;
 if(q.dive>time){q.y=clip(q.y+q.dvy*dt,W.goalW+.3);q.vx=0;q.vy=q.dvy}
 else if(q.stun>time){q.vx=q.vy=0}
 else if(coming&&time-q.saw>val('반응속도',q)*ai(q,'gReact')&&T>0&&T<G.diveTime&&Math.abs(hitY-q.y)>G.stand&&Math.abs(hitY)<W.goalW+.4){
  q.dir=Math.sign(hitY-q.y);q.dive=time+G.diveTime;q.dvy=q.dir*Math.min(ai(q,'gDive'),Math.abs(hitY-q.y)/T);q.stun=q.dive+ai(q,'gRest')}
 else{
  if(!(q.think>time)){q.think=time+val('반응속도',q)*ai(q,'kThink');
   const depth=Math.min(ai(q,'kDepth'),Math.abs(b.x-gx)*ai(q,'kOut'));
   const loose=!holder&&Math.hypot(b.vx,b.vy)<ai(q,'kCatch')&&Math.abs(b.x-gx)<G.side&&Math.abs(b.y)<G.side;
   // 키퍼 구역에서 상대보다 먼저(비슷하게) 닿을 수 있는 흐른 공은 마중 나간다
   let get=null;if(!holder&&!(coming&&Math.abs(hitY)<W.goalW+.4)){const c=intercept(q);if(Math.abs(c.x-gx)<G.side&&Math.abs(c.y)<G.side&&field(-q.team).every(o=>c.t<=intercept(o).t+.35))get=[c.x,c.y]}
   // 드리블해 오는 상대와 골문 사이에 동료가 없고, 충분히 가까우면 나간다 (판단이 낮을수록 무리하게 나감)
   const h=holder,goal={x:gx,y:0};
   if(h&&h.team!==q.team&&dist(q,b)<dist(h,goal)*ai(q,'kRush')&&!field(q.team).some(o=>dist(o,goal)<dist(h,goal)&&dist(o,h)<dist(q,h)))get=[b.x,b.y];
   q.to=get??(loose?[b.x,b.y]:[gx+q.team*depth,clip(coming?hitY:b.y*depth/(Math.abs(b.x-gx)||1),W.goalW)])}
  // 관성: 목표 속도까지 가속도만큼만 바뀌고, 도착 전에는 설 수 있는 속도로 줄인다
  const dx=q.to[0]-q.x,dy=q.to[1]-q.y,d=Math.hypot(dx,dy)||1,acc=ai(q,'kAccel'),v=Math.min(val('민첩',q)*ai(q,'kSpeed'),Math.sqrt(2*acc*d),d/dt);
  const ex=dx/d*v-q.vx,ey=dy/d*v-q.vy,k=Math.min(1,acc*dt/(Math.hypot(ex,ey)||1));
  q.vx+=ex*k;q.vy+=ey*k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.h=ang(q,b.x,b.y)}
 const diving=q.dive>time,len=diving?ai(q,'gDiveLen'):0,near=Math.hypot(b.x-q.x,b.y-(q.y+Math.max(0,Math.min(len,(b.y-q.y)*(q.dir??1)))*(q.dir??1)));
 if(near<(diving?ai(q,'gStretch'):ai(q,'kReach')*.6)&&b.z<(diving?G.high:ai(q,'kHigh'))){
  const sp=Math.hypot(b.vx,b.vy);
  if(toward>ai(q,'gTrap')){const keep=ai(q,'gParry');b.vx=q.team*toward*keep;b.vy=(Math.sign(b.y-q.y)||1)*sp*keep;b.vz=Math.abs(b.vz)*keep+2;b.knuckle=0;last=q;say('선방! 쳐냈습니다');snd(180,.12,.5);shake=6}
  else if(toward>0&&coming){b.vx=q.team;b.vy*=.2;b.vz=0;b.knuckle=0;last=q;say('선방! 공을 죽였습니다');snd(150,.1,.4)}
  else if(!diving&&sp<ai(q,'kCatch')&&!q.wind){clearBall(q);say(q.team>0?'우리 키퍼 걷어내기':'상대 키퍼 걷어내기')}
 }
}
function tire(q,dt){
 const sp=Math.hypot(q.vx,q.vy),S=TUNE.sta;
 q.sta=Math.max(0,Math.min(1,(q.sta??1)+(sp<2?S.rest:-val('지구력',q)*(sp/8)**2)*dt));
 return S.floor+(1-S.floor)*q.sta;
}
const tiredest=t=>field(t).sort((a,c)=>a.sta-c.sta)[0];
function substitute(t,q=tiredest(t),i=0){
 if(used[t]>=TUNE.sta.subs||!bench[t][i])return;
 const [[name,tend,ht,wt,g,up,pid]]=bench[t].splice(i,1),old=q.name;used[t]++;
 Object.assign(q,{pid,name,tend,ht,wt,g,stat:{...stat,...up},sta:1,bal:1,fall:0,stun:0,sm:undefined});
 for(const o of document.querySelectorAll('#panel option'))if(o.value==old)o.textContent=name;
 say(`교체: ${old} → ${name}`);
}
function benchMenu(m,title,label,before){
 const add=(text,list)=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=text;list.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)});l.append(s);m.append(l);return s};
 const d=add('키퍼 난이도',Object.keys(TUNE.level).map(n=>[n,n]));d.value=level;if(spectating)d.parentElement.remove();d.onchange=()=>setLevel(d.value);
 if(used[1]>=TUNE.sta.subs||!bench[1].length)return;
 const out=add('나갈 선수',field(1).map((q,i)=>[i,`${q.name} (체력 ${Math.round(q.sta*100)}%)`])),into=add('들어올 선수',bench[1].map((r,i)=>[i,`${r[0]} · ${r[1]}`]));
 const go=document.createElement('button');go.textContent=`교체 (남은 ${TUNE.sta.subs-used[1]}명)`;go.onclick=()=>{substitute(1,field(1)[out.value],+into.value);menu(title,label,before)};m.append(go);
}
function turn(f){if(flip==f)return;flip=f;for(const v of[eye,look]){v[0]*=-1;v[1]*=-1}}
function aiSubs(){const q=tiredest(-1);if(q.sta<TUNE.sta.aiSub)substitute(-1,q)}
function halftime(){turn(-1);for(const q of players)q.sta=Math.min(1,q.sta+TUNE.sta.half);aiSubs()}
function newGame(){turn(1);fresh();hypeReset()}
{const e=document.createElement('button');e.textContent='교체·작전';e.onclick=()=>{e.blur();if(!paused)menu('작전 타임','계속')};$('top').append(e)}
;
// ===== skills =====
// 개인기 실행
const grade=q=>q.sm??TUNE.grade[q.name]??3;
// 선수가 설정한 개인기가 있으면 그것만 쓴다
const usable=q=>{const set=q.moveSet&&Object.values(q.moveSet),l=TUNE.moves.filter(m=>m.g<=grade(q)&&(!set||set.includes(m.name)));return l.length?l:[TUNE.moves[0]]};
// 복합 능력치(0~1). 체력과 중심이 떨어지면 함께 낮아진다
const tired=v=>TUNE.sta.floor+(1-TUNE.sta.floor)*(v??1);
const blend=(q,k)=>Math.max(0,Math.min(1,Object.entries(TUNE.mix[k]).reduce((s,[n,w])=>s+(q.stat??stat)[n]*w,0)/100*tired(q.sta)*tired(q.bal)));
const versus=(a,ka,c,kc)=>{const x=blend(a,ka)**2,y=blend(c,kc)**2;return x/(x+y||1)}; // 맞대결 우위: 같으면 0.5
const clean=m=>1-(1-m)**2; // 실수 없이 해낼 확률
const burstOf=(q,m)=>m.body[1]*(.3+blend(q,'burst'));
// 개인기를 쓰면 몸이 갈 곳(to)과 그 뒤 공을 따라갈 곳(next)
function movePlan(q,m,s){
 const T=m.feint+(m.spin??0),h=q.h,a=h+m.body[0]*s,d=m.then?h+m.then[1]*s:h+m.ball[0]*s,v=burstOf(q,m);
 const to={x:clip(q.x+(q.vx+Math.cos(a)*v)*T,W.L-1),y:clip(q.y+(q.vy+Math.sin(a)*v)*T,W.S-1)};
 return{T,to,next:{x:clip(to.x+Math.cos(d)*m.ball[1]*T,W.L-1),y:clip(to.y+Math.sin(d)*m.ball[1]*T,W.S-1)}};
}
function kickTo(q,a,v,z){b.vx=q.vx+Math.cos(a)*v;b.vy=q.vy+Math.sin(a)*v;b.vz=z;b.wz=0;b.knuckle=0;last=q;holder=carrier=null}
// 개인기 공 경로: [몸 기준 각도(+ 는 누른 쪽), 거리, 높이]
const PATHS={'바디 페인트':[[.9,.9,.08],[-.2,.95,.08]],'뒤로 당기기':[[.1,1.1,.08],[.3,.45,.08],[2.6,.8,.08]],
 '마르세유 턴':[[.3,.55,.08],[1.8,.7,.08],[3.1,.6,.08],[4.6,.75,.08],[6.3,1,.08]],'띄워 넘기기':[[0,.6,.3],[0,.9,2.1],[0,1.5,1.2]],
 '엘라스티코':[[.5,1,.08],[1.3,1.15,.12],[-.3,.7,.08],[-1.2,1,.08]],'스텝 오버':[[.5,.8,.08],[-.5,.8,.08],[.8,1,.08]],
 '시저스':[[.6,.8,.08],[-.6,.8,.08],[.6,.8,.08],[-.9,1,.08]],'라 크로케타':[[1,.7,.08],[-1,.7,.08],[-.4,1.1,.08]]};
function pathStep(q,dt){
 const P=q.path,k=(time-P.t0)/P.dur,n=P.pts.length-1;
 if(q.stun>time||q.fall>time||dist(q,b)>reach(q)+1){q.path=null;return} // 뺏기거나 끊김
 if(k>=1){b.vx=q.vx+Math.cos(P.out)*P.v;b.vy=q.vy+Math.sin(P.out)*P.v;q.tapT=time;q.path=null;return}
 const u=k*n,i=Math.min(n-1,u|0),f=(u-i)**2*(3-2*(u-i)),[a,r,z]=P.pts[i].map((v,j)=>v+(P.pts[i+1][j]-v)*f);
 const tx=q.x+q.vx*dt+Math.cos(P.h+a)*r,ty=q.y+q.vy*dt+Math.sin(P.h+a)*r,m=Math.min(1,30*dt);
 // 공은 채 끝이 움직일 수 있는 속도보다 빠르게 끌려오지 않는다
 const rx=(tx-b.x)*m/dt-q.vx,ry=(ty-b.y)*m/dt-q.vy,s=Math.min(1,lerp(TUNE.stick.speed,st(q,'민첩'))*lerp(TUNE.stick.touch,st(q,'터치'))/girth(q)/(Math.hypot(rx,ry)||1));
 b.vx=q.vx+rx*s;b.vy=q.vy+ry*s;b.vz=(z-b.z)*m/dt+W.g*dt;b.wz=0;b.knuckle=0;last=q;
}
function perform(q,m,side){
 if(dead||q.skillCd>time||q.stun>time||q.wind||dist(q,b)>reach(q)||b.z>.6)return false;
 hype(q.team,TUNE.hype.move*(1+m.g/5));
 const s=m.side?side:q.hd,h=q.h,n=m.g/5,miss=(1-blend(q,'dribble'))*2*n*TUNE.skill.loose,push=burstOf(q,m);
 const at=wrap(ang(q,b.x,b.y)-h),end=m.ball[0]*s+(rnd()-.5)*miss,pts=[[at,dist(q,b),b.z],...(PATHS[m.name]?.map(([a,r,z])=>[a*s,r,z])??[[end*.45,1,m.ball[2]?.9:.08],[end,1.05,m.ball[2]?1.4:.08]])];
 if(m.then)pts.push([m.then[1]*s,1.15,.08]);
 const last_=pts.at(-1);q.path={t0:time,dur:m.spin??(.3+n*.25)*lerp(TUNE.act.skillTime,st(q,'민첩')),h,pts,out:h+last_[0],v:m.then?m.then[2]:m.ball[1]*.7};last=q;
 q.vx+=Math.cos(h+m.body[0]*s)*push;q.vy+=Math.sin(h+m.body[0]*s)*push;
 q.skillCd=time+TUNE.skill.cd;q.touch=q.path.t0+q.path.dur+.05;q.jostle=time+m.feint;q.jx=Math.cos(h-1.57*s);q.jy=Math.sin(h-1.57*s);
 q.spin=m.spin?{t:m.spin,w:s*6.283/m.spin}:null;q.next=null;q.cutTurn=null;
 if(m.ball[2])b.ghost=time+.4;
 // 앞의 상대는 반응속도가 느릴수록 오래 속는다
 for(const o of field(-q.team))if(dist(o,q)<TUNE.skill.range&&Math.abs(wrap(ang(q,o.x,o.y)-h))<TUNE.skill.arc)o.stun=Math.max(o.stun??0,time+m.feint*(.4+val('반응속도',o)*2)*(.5+n/2)*(.5+versus(q,'dribble',o,'contain')));
 q.act=m.name;sfx.skill(hearing(q));return true;
}
// 조작 선수: 방향키 + F. 좌우가 있는 기술은 누른 쪽이 몸의 어느 편인지 따라간다
var skill;
function skillStep(q,dt){
 if(q.path)pathStep(q,dt);
 if(q.tk&&!q.tk.done&&time>=q.tk.hit)pokeHit(q);
 if(q.spin){q.h+=q.spin.w*dt;if((q.spin.t-=dt)<=0)q.spin=null}
 if(q.next&&time>q.next.at){if(dist(q,b)<reach(q)+.8)kickTo(q,q.next.a,q.next.v,0);q.next=null}
}
{const l=document.createElement('label'),s=document.createElement('select');l.textContent='개인기 등급';for(let i=1;i<=5;i++){const o=document.createElement('option');o.value=i;o.textContent='★'.repeat(i);s.append(o)}
 s.value=grade(sel);s.onchange=()=>sel.sm=+s.value;l.append(s);$('panel').append(l);
 $('panel').addEventListener('change',()=>s.value=grade(sel));
 const p_=document.createElement('p');p_.innerHTML='개인기<br>'+Object.entries(TUNE.slots).map(([k,n])=>`${k}${k?'+':''}F ${n} ${'★'.repeat(TUNE.moves.find(m=>m.name==n).g)}`).join('<br>');$('panel').append(p_)}
;
// ===== ai =====
// 선수 AI: 인지 → 예측 → 팀 역할 → 행동 가치 비교 → 실행. 판단값은 tune.js의 ai 표를 따른다
const dist=(a,c)=>Math.hypot(a.x-c.x,a.y-c.y),ang=(a,x,y)=>Math.atan2(y-a.y,x-a.x),clip=(v,m)=>Math.max(-m,Math.min(m,v));
const field=t=>players.filter(q=>q.team==t&&!q.gk);
const owner=()=>b.z>1?null:players.filter(q=>!q.gk&&dist(q,b)<reach(q)+val('속도',q)*val('반응속도',q)*.5).sort((a,c)=>dist(a,b)-dist(c,b))[0];
// 상황: 지고 있고 시간이 없을수록 급해진다(0~1), 가까운 상대만큼 압박을 느낀다(0~1)
const urgency=t=>{const i=t>0?0:1,behind=score[1-i]-score[i];return Math.max(0,Math.min(1,behind*(half==2?1:.4)*(1-clock/HALF*.7)))};
// 느끼는 거리: 등 뒤·굳은 상대는 멀게, 달려드는 상대는 가깝게. 읽지 못할수록 그냥 거리에 가깝다
function threatDist(q,o){
 const d=dist(q,o),read=ai(q,'pressRead'),h=Math.hypot(q.vx,q.vy)>1?Math.atan2(q.vy,q.vx):q.h;
 const behind=(1-Math.cos(wrap(ang(q,o.x,o.y)-h)))/2,down=o.fall>time||o.stun>time&&!(o.lunge>time||o.slide>time);
 const closing=Math.max(0,((o.vx-q.vx)*(q.x-o.x)+(o.vy-q.vy)*(q.y-o.y))/(d||1));
 return Math.max(0,d*(1+read*(behind*ai(q,'pressBehind')+(down?ai(q,'pressDown'):0)))-(down?0:read*closing*ai(q,'pressClose')))}
const pressure=q=>Math.max(0,1-Math.min(...field(-q.team).map(o=>threatDist(q,o)))/ai(q,'sense'));
function bestMate(q){return field(q.team).filter(o=>o!=q).sort((a,c)=>rate(c)-rate(a))[0];
 function rate(o){return lane(q,o,q.team)*ai(q,'openW')-Math.abs(wrap(ang(q,o.x,o.y)-q.h))}}
function xg(pt,team,q){const gx=team*W.L,d=Math.hypot(gx-pt.x,pt.y),a=Math.abs(wrap(Math.atan2(W.goalW-pt.y,gx-pt.x)-Math.atan2(-W.goalW-pt.y,gx-pt.x)));return Math.min(1,a*ai(q,'shotAngle'))*Math.exp(-d/(val('슛파워',q)*ai(q,'shotRange')))}
// AI 킥: 동작 시작 → 게이지 → 조준 → 무게 반영 → 크로스 표시
function kickAI(q,to,name,v,err,el){
 if(feverOn(q))v*=TUNE.hype.power;
 const before=q.wind;windUp(q,to,name,v,err,el);
 const started=q.wind!==before;
 if(started){chargeShot(q,to,name);aimShot(q,to,name);sfx.wind(q.wind,hearing(q))}
 slowSwing(q,to,name);
 if(started)markCross(q,to,name);
}
function windUp(q,to,name,v,err,el=0){if(q.wind||b.z>1.3)return;q.wind={t0:time,dur:ai(q,'kickTime'),name,o:{s:[1,el,0,.15,0,0],v,a:ang(b,to.x,to.y),e:err},aim:{x:to.x,y:to.y,a:ang(b,to.x,to.y)}};q.to=[to.x,to.y]}
// 선수 판단: 전술 반영 이동 → 차징 → 크로스 → 레슬링
function bot(q){botTactics(q);botCharge(q);botCross(q);botWrestle(q)}
// 몸을 던지는 순간의 맞대결: 지면 상대가 공을 감춰 조준이 빗나간다
const shieldAim=(q,k,h,a)=>rnd()<versus(q,k,h,'keep')?a:a+(rnd()<.5?-1:1)*(.4+blend(h,'keep')*.6);
// 몸을 던졌을 때 공에 닿을 가능성: 뻗는 길과 공이 갈 길이 가장 가까워지는 거리로 잰다
function lineUp(q,h,a,speed,dur,extra,width){
 let best=Infinity;
 for(let i=1;i<=6;i++){const T=dur*i/6,s=speed*T+extra*i/6;best=Math.min(best,Math.hypot(b.x+h.vx*T-q.x-Math.cos(a)*s,b.y+h.vy*T-q.y-Math.sin(a)*s))}
 return Math.max(0,1-best/width);
}
// 선수의 플레이스타일: 저장된 값이 없으면 선수 번호(없으면 이름)로 정해 늘 같다
function playstyle(q){
 let h=2166136261;for(const c of String(q.pid??q.name))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 h=Math.imul(h^(h>>>15),2246822519)>>>0;
 return{risk:(h&1023)/511.5-1,link:(h>>>16&1023)/511.5-1}}
// 특성은 경향이다: 단계와 관련 능력치로 정한 확률로 잠깐씩 켜진다
function trait(q,name){
 const lv=typeof traitLv==='function'?traitLv(q,name):0;if(!lv)return false;
 let k=(q.mood??={})[name];
 if(!(k?.until>time)||k.until>time+3)k=q.mood[name]={until:time+lerp([1,2],st(q,'판단')),on:rnd()<lv*.15+st(q,TRAIT.find(a=>a[0]===name)[3])*.3};
 return k.on}
// 선수별 가중치: T 공 가졌을 때와 압박, R 움직임. 감독 전술(q.tac)은 마지막에 곱한다
function persona(q){
 const P=TUNE.persona,s=q.stat??stat,all=Object.values(s),mean=all.reduce((a,v)=>a+v,0)/all.length;
 const edge=mix=>Object.entries(typeof mix=='string'?TUNE.mix[mix]:mix).reduce((a,[n,w])=>a+((s[n]??mean)-mean)*w,0)/100; // 내 평균 대비 강점
 const style=playstyle(q),tac=q.tac,limit=v=>1+clip(v-1,P.cap),base=TEND[q.tend],role=TUNE.role[q.tend];
 const factor=k=>{const b=P.body[k]??{};
  return limit(1+edge(P.mix[k]))*limit(hr(q)**(b.ht??0)*wr(q)**(b.wt??0))*limit(1+style.risk*(P.style.risk[k]??0)+style.link*(P.style.link[k]??0))*(tac?.[k]??1)};
 const shift=k=>{const a=P.add[k];return clip((edge(a.up)-edge(a.down))*a.k,a.cap)+(tac?.[k]??0)};
 const T={},R={high:role.high+shift('high'),come:Math.max(0,role.come+shift('come')+style.link*P.style.come),guard:tac?.guard??null,side:tac?.side??0};
 for(const k of['shoot','pass','drib','run','press'])T[k]=base[k]*factor(k);
 for(const k of['wide','run','press','nut','bump'])R[k]=role[k]*factor(k);
 if(tac)T.len={짧은패스:tac.short,긴패스:tac.long};
 return{T,R,style}}
// 수비 선택: 기다리기, 짧은 태클, 하드 태클, 슬라이딩을 성공 확률과 뚫렸을 때 위험으로 겨룬다
function defend(q){
 const h=holder;if(!h||h.team==q.team||h.gk||time<=q.tackle||q.stun>time||q.fall>time||q.slide>time||q.lunge>time||q.dash||q.chg!=null||b.z>1)return;
 const base=ai(q,'dribBase'),threat=xg(h,h.team,q)+base,win=threat+xg(b,q.team,h)+base;
 const cover=Math.min(...field(q.team).filter(o=>o!==q).map(o=>dist(o,h)/val('속도',o)));
 const bold=.5+blend(q,'aggression'),press=persona(q).T.press,temp=ai(q,'temp')*val('판단',q);
 const lead=ai(q,'readBall')*blend(q,'read'),aimAt=T=>Math.atan2(b.y+h.vy*T*Math.min(1,lead)-q.y,b.x+h.vx*T*Math.min(1,lead)-q.x)+(rnd()-.5)*(1-blend(q,'read'));
 const off=a=>Math.abs(wrap(a-q.h));
 // 실패하면 쓰러진 동안 상대가 전진하고, 다시 뺏을 기회도 놓친다
 const score=(p,down)=>{const run=val('속도',h)*Math.min(down,cover),gx=-q.team*W.L-h.x,gy=-h.y,g=Math.hypot(gx,gy)||1,beaten=xg({x:h.x+gx/g*run,y:h.y+gy/g*run},h.team,q)+base;
  return p*win-(1-p)*(beaten+win)*(down/(down+cover||1))*(1-urgency(q.team))/(bold*press)};
 const opts=[{u:0}];
 if(dist(q,b)<reach(q)&&off(ang(q,b.x,b.y))<ai(q,'pokeArc')){
  const gap=dist(h,b),p=Math.min(1,clean(versus(q,'poke',h,'keep'))*(.5+gap/(gap+dist(q,b)||1)));
  opts.push({u:score(p,ai(q,'pokeCd')/press),run:()=>{
   q.tackle=time+ai(q,'pokeCd')/press;startPoke(q,h,p)}})}
 if(!q.safety&&!trait(q,'읽는 수비')){const a=aimAt(TUNE.hard.time),burst=TUNE.hard.burst+val('태클',q)*TUNE.hard.burstStat;
  if(off(a)<ai(q,'pokeArc')){const p=lineUp(q,h,a,Math.hypot(q.vx,q.vy)+burst,TUNE.hard.time,reach(q),W.r+.25+blend(q,'hard'))**2*versus(q,'hard',h,'keep');
   opts.push({u:score(p,TUNE.hard.time+(1-blend(q,'hard'))*2),run:()=>{q.h=shieldAim(q,'hard',h,a);q.vx+=Math.cos(q.h)*burst;q.vy+=Math.sin(q.h)*burst;q.lunge=q.stun=time+TUNE.hard.time;q.tackle=time+TUNE.hard.cd;q.lunging=true}})}}
 if(!q.safety&&!trait(q,'읽는 수비')){const a=aimAt(TUNE.slide.time),v=val('슬라이딩',q);
  if(off(a)<ai(q,'pokeArc')){const p=lineUp(q,h,a,v,TUNE.slide.time,.9,.9+blend(q,'slide')*.5)**2*versus(q,'slide',h,'keep');
   opts.push({u:score(p,TUNE.slide.down),run:()=>{q.h=shieldAim(q,'slide',h,a);q.slide=time+TUNE.slide.time;q.stun=q.tackle=time+TUNE.slide.down;q.slideBall=false;q.vx=Math.cos(q.h)*v;q.vy=Math.sin(q.h)*v}})}}
 // 기다리는 것보다 나은 시도만 남긴다
 const good=opts.filter(o=>o.u>=0),w=good.map(o=>Math.exp(o.u/temp));let r=rnd()*w.reduce((a,c)=>a+c,0),k=0;while(k<w.length-1&&(r-=w[k])>0)k++;
 good[k].run?.();
}
// 길 비키기: [능력치 0, 능력치 1]
TUNE.yieldway={ahead:[.5,1.2],   // 시야: 동료의 몇 초 앞까지 내다보는가
 space:[2,2.9],            // 위치선정: 공 가진 동료의 길에서 벌리는 거리
 mate:[.9,1.4],              // 위치선정: 다른 동료와의 간격
 gain:[2.6,4.2],             // 위치선정: 비키는 힘
 soft:[.35,.8]};             // 위치선정: 길 가장자리에서 서서히 섞는 폭(거리 R 비율)
// 몸을 연 채 움직일 때 남는 힘: 앞 1, 뒤로 갈수록 줄고 받기가 좋을수록 덜 준다
const openEff=(q,off)=>1-(1-lerp(TUNE.ready.back,blend(q,'receive')))*(1-Math.cos(off))/2;
// 패스 받을 준비: 상대가 먼저 끼어들 수 없으면 공을 보며 앞쪽으로 몸을 연다. {h: 몸 각도, go: 갈 지점(null 이면 서서 받기)}
function receiveStance(q){
 if(holder||carrier||dead||q.act!=='추격'||last===q||last?.team!==q.team||q.stun>time||b.vx*(q.x-b.x)+b.vy*(q.y-b.y)<=0)return null;
 if(!(q.recv?.until>time&&q.recv.by===last)){const to=firstTouch(q);q.recv={by:last,until:time+val('반응속도',q),h:ang(q,to[0],to[1])}}
 const see=ang(q,b.x,b.y),h=see+clip(wrap(q.recv.h-see),lerp(TUNE.ready.open,blend(q,'receive')));
 const brake=TUNE.skate.stop-TUNE.skate.stopSlip*W.pSlip,stop={x:q.x+q.vx/brake,y:q.y+q.vy/brake},room=reach(q)*lerp(TUNE.ready.margin,blend(q,'receive'));
 const path=ballPath().filter(c=>c.z<=1.2),wait=path.find(c=>dist(stop,c)<=room);
 // 서서 받을 수 없으면, 몸을 연 속도로도 늦지 않는 첫 지점으로 간다
 const c=wait??path.find(c=>Math.max(0,dist(q,c)-reach(q))/(val('속도',q)*openEff(q,ang(q,c.x,c.y)-h))<=c.t);
 if(!c||field(-q.team).some(o=>!(o.stun>time||o.fall>time)&&intercept(o).t<c.t))return null;
 return{h,go:wait?null:[c.x,c.y]}}
function botMove(q){
 scrap(q);
 const knock_=q.knock>time&&carrier===q&&last===q,gap_=knock_||!holder&&carrier===q; // 내가 친 공을 따라가는 중
 if(!gap_&&!(q.think>time)){q.think=time+val('반응속도',q)*(holder==q?ai(q,'holdThink')*(q.tac?.think??1)*(1-pressure(q)*.4):1);
  q.onBall=holder==q;
  if(q.onBall){q.to??=[q.team*W.L,0];decide(q)}else{q.to=place(q);
   defend(q)}}
 // 넛맥 직후에는 공보다 먼저 수비수 옆을 돌아 나간다
 const rd=q.round?.until>time?q.round:null,ra=rd?ang(q,rd.man.x,rd.man.y):0,rr=rd?reach(rd.man):0;
 const chase_=gap_&&!knock_?intercept(q):null,aim=rd?[rd.man.x+(Math.cos(ra)-Math.sin(ra)*rd.side)*rr,rd.man.y+(Math.sin(ra)+Math.cos(ra)*rd.side)*rr]:chase_?[chase_.x,chase_.y]:q.to,held=holder??carrier;
 const run_=q.cross?.shoot&&q.cross.until>time&&time>=q.cross.from&&holder!==q&&holder?.team!==-q.team;
 if(run_){aim[0]=q.cross.x;aim[1]=q.cross.y}
 const dx=aim[0]-q.x,dy=aim[1]-q.y,d=Math.hypot(dx,dy)||1,m=run_?Math.min(1,d/reach(q)):gap_||rd?1:Math.min(1,d/ai(q,'arrive')),jog=ai(q,'jog'),U=urgency(q.team);
 // 팀원 길 비켜주기: 공 가진 동료는 앞으로 갈 길 전체를, 다른 동료는 겹치는 자리를 피한다
 let ix=dx/d*m,iy=dy/d*m;
 const Y=TUNE.yieldway,see=st(q,'시야'),pos=st(q,'위치선정');
 if(held!==q&&!(!held&&q.act==='추격'))for(const o of field(q.team)){if(o===q)continue;
  const lead=o===held?lerp(Y.ahead,see):0,far=o===held?reach(o):0,ex=o.vx*lead+Math.cos(o.h)*far,ey=o.vy*lead+Math.sin(o.h)*far;
  const k=Math.max(0,Math.min(1,((q.x-o.x)*ex+(q.y-o.y)*ey)/(ex*ex+ey*ey||1))),rx=q.x-o.x-ex*k,ry=q.y-o.y-ey*k,r=Math.hypot(rx,ry)||.01;
  const R=(o===held?lerp(Y.space,pos):lerp(Y.mate,pos))*(girth(q)+girth(o))/2;
  // 가려는 자리가 동료의 길 안이면 길 밖으로 옮긴다
  if(o===held){const u=Math.max(0,Math.min(1,((aim[0]-o.x)*ex+(aim[1]-o.y)*ey)/(ex*ex+ey*ey||1))),ax=aim[0]-o.x-ex*u,ay=aim[1]-o.y-ey*u,a=Math.hypot(ax,ay);
   if(a<R){const nx=a>.1?ax/a:rx/r,ny=a>.1?ay/a:ry/r,tx=o.x+ex*u+nx*R-q.x,ty=o.y+ey*u+ny*R-q.y,t=Math.hypot(tx,ty)||1,g=Math.min(1,t/ai(q,'arrive'));
    // 길 깊숙이 가려 할수록 비킬 방향의 비중을 키운다
    const n=Math.min(1,(R-a)/(R*lerp(Y.soft,pos))),mix=n*n*(3-2*n);ix+=(tx/t*g-ix)*mix;iy+=(ty/t*g-iy)*mix}}
  if(r<R){const w=(1-r/R)*(o===held?lerp(Y.gain,pos):1);ix+=rx/r*w;iy+=ry/r*w}}
 const il=Math.max(1,Math.hypot(ix,iy));
 input={x:ix/il,y:iy/il,boost:held==q?(knock_||q.cutRun>time?1:jog+(1-jog)*(1-pressure(q)*.5*(1-blend(q,'composure')))):run_||d>ai(q,'sprintAt')*(1-U*.5)?1:jog};
 const S=receiveStance(q);
 if(S?.go){const x=S.go[0]-q.x,y=S.go[1]-q.y,l=Math.hypot(x,y)||1;input={x:x/l,y:y/l,boost:1};q.stanceH=S.h;q.stanceAt=time}
 else if(S){input={x:0,y:0,boost:0};q.h+=clip(wrap(S.h-q.h),val('민첩',q)*W.dt)}
}
// 킥오프 대기: 모두 제자리. AI 키커는 잠깐 뒤 가장 좋은 동료에게 패스한다
function kickoffStep(){
 for(const q of players)q.vx=q.vy=0;
 const q=dead.taker;if(q===ctl&&!spectating||q.wind||time<dead.at)return;
 const to=bestMate(q);q.h=ang(q,to.x,to.y);dead.at=time+ai(q,'kickoffWait');
 kickAI(q,to,'패스',Math.min(dist(q,to)*ai(q,'passSpeed')+ai(q,'passAdd'),val('슛파워',q)),'짧은패스')}
function actors(dt){
 syncMoves();syncBats();
 const k=n=>keys[n]?1:0,x=k('arrowright')-k('arrowleft')+stick.x,y=k('arrowup')-k('arrowdown')+stick.y;
 const vx=x*flip,vy=y*flip;
 const near=field(-ctl.team).sort((a,c)=>dist(a,ctl)-dist(c,ctl))[0];foe=near;mate=bestMate(ctl);
 if(dead){kickoffStep();p=ctl;recordPlay(dt);return}
 for(p of players){
  if(p.gk){keeper(p,dt);continue}
  let moved=false;if(p==ctl&&!spectating){input={x:vx,y:vy,boost:k('z')?TUNE.move.drag:k('c')?TUNE.move.crab:k('e')?TUNE.move.sprint:TUNE.move.run};moved=special(dt)}else bot(p);
  if(p==ctl&&!spectating&&k('e')&&!x&&!y){p.vx*=1-TUNE.skate.eStop*dt;p.vy*=1-TUNE.skate.eStop*dt}
  if(p.slide>time||p.stun>time)input={x:0,y:0,boost:1};
  input.boost*=TUNE.move.tired+(1-TUNE.move.tired)*(p.bal??1);if(!moved){input.boost*=tire(p,dt);skate(dt)}
  skillStep(p,dt);
 }
 players.forEach((a,i)=>players.slice(i+1).forEach(c=>{const d=dist(a,c);if(d<TUNE.move.body&&d>0){
  const rel=Math.hypot(a.vx-c.vx,a.vy-c.vy),base=TUNE.move.drain+rel*TUNE.move.drainRel,sa=strength(a),sc=strength(c),nx=(c.x-a.x)/d,ny=(c.y-a.y)/d,o=TUNE.move.body-d;
  if(a.team!=c.team){collide(a,c,nx,ny);a.bal=Math.max(0,a.bal-base*sc);c.bal=Math.max(0,c.bal-base*sa)}
  a.x-=nx*o*sc/(sa+sc);a.y-=ny*o*sc/(sa+sc);c.x+=nx*o*sa/(sa+sc);c.y+=ny*o*sa/(sa+sc)}}));
 p=ctl;
 arcadeStep(dt);aerialStep();trapStep();burdenStep(dt);wrestleStep();clinchStep(dt);recordPlay(dt);
}
;
// ===== brain =====
// 시야·예측·팀 역할
const off_=(q,k)=>{const[m,lo,hi]=TUNE.off[k];return lo+(hi-lo)*blend(q,m)};
const sees=(q,o)=>dist(q,o)<off_(q,'aware')||Math.abs(wrap(ang(q,o.x,o.y)-q.h))<off_(q,'fov');
// 자리 오차: 위치선정이 낮을수록 좋은 자리에서 더 벗어난다. 잠깐 유지해 떨리지 않게 한다
function drift(q){
 if(!(q.drift?.until>time)||q.drift.until>time+2){const a=rnd()*Math.PI*2,r=rnd()*off_(q,'drift');q.drift={until:time+1.5,x:Math.cos(a)*r,y:Math.sin(a)*r}}
 return q.drift}
const soon=(o,t)=>({x:clip(o.x+o.vx*t,W.L-.5),y:clip(o.y+o.vy*t,W.S-.5)});
// 흐르는 공의 앞길: 실제 공 물리(fly, wall)를 그대로 미리 돌려 본다. 벽 반사, 마찰, 바운드 포함
const PATH={at:-1,pts:[]},PATH_DT=1/60,PATH_EVERY=3,PATH_SEC=2;
function ballPath(v){
 if(!v&&PATH.at===time)return PATH.pts;
 const keep={...b};if(v)Object.assign(b,{vx:v.vx,vy:v.vy,vz:0,wx:-v.vy/W.r,wy:v.vx/W.r,wz:0,knuckle:0}); // v: 이렇게 치면 어디로 갈지
 const pts=[{t:0,x:b.x,y:b.y,z:b.z}];
 for(let i=1;i<=PATH_SEC/PATH_DT;i++){fly(PATH_DT);wall();if(i%PATH_EVERY===0)pts.push({t:i*PATH_DT,x:b.x,y:b.y,z:b.z})}
 Object.assign(b,keep);if(!v){PATH.at=time;PATH.pts=pts}return pts}
// q가 가장 빨리 공을 잡을 수 있는 지점과 시간. 판단이 높을수록 더 먼 앞까지 읽는다
function intercept(q){
 const pts=ballPath(),see=ai(q,'readBall'),speed=val('속도',q),
  need=c=>Math.max(0,dist(q,c)-reach(q))/speed+Math.max(0,Math.abs(wrap(ang(q,c.x,c.y)-q.h))-1)/val('민첩',q)+(q.stun>time?.5:0);
 let last_=pts[0];
 for(const c of pts){if(c.t>see)break;last_=c;if(c.z<=1.2&&need(c)<=c.t)return{t:c.t,x:c.x,y:c.y}}
 return{t:last_.t+need(last_),x:last_.x,y:last_.y}}
// 선로가 열린 정도: 보이는 상대가 공이 지나갈 때 어디 있을지 내다본다
// 키퍼가 두 골 모서리를 모두 가릴수록 슛 점수를 낮춰 패스를 더 고려한다. 판단이 낮으면 덜 살핀다
function keeperOpen(q,t,from=q){
 // from 에서 찼을 때 키퍼를 넘길 확률: 공이 키퍼에게 닿는 동안 덮을 수 있는 폭과 내 조준 오차를 견준다
 const k=players.find(o=>o.team===-t&&o.gk);if(!k)return 1;
 const gx=W.L*t,v=val('슛파워',q)*(ai(q,'shotMinPow')+(1-ai(q,'shotMinPow'))*Math.min(1,Math.hypot(gx-from.x,from.y)/W.L));
 const within=(room,err)=>Math.max(0,Math.min(1,.5+room/(2*err||Number.EPSILON)));
 return Math.max(...[-1,1].map(side=>{const ty=side*W.goalW*TUNE.shot.corner,ux=gx-from.x,uy=ty-from.y,len=Math.hypot(ux,uy)||1,
   u=Math.max(0,Math.min(1,((k.x-from.x)*ux+(k.y-from.y)*uy)/(len*len))),gap=Math.hypot(from.x+ux*u-k.x,from.y+uy*u-k.y),run=u*len,
   reachT=(Math.exp(W.drag*run)-1)/(W.drag*v),cover=ai(k,'kReach')*.6+ai(k,'gDive')*Math.max(0,reachT-val('반응속도',k)*ai(k,'gReact')),miss=val('골결정력',q);
  return within(gap-cover,miss*run)*within(W.goalW-Math.abs(ty),miss*len)}))}
function lane(a,c,team,q=a,speed){const who=q.stat?q:ctl;let m=1;const ux=c.x-a.x,uy=c.y-a.y,l=ux*ux+uy*uy||1,len=Math.sqrt(l),w=ai(who,'laneSpread'),see=ai(who,'foresee');
 for(const o of field(-team)){if(!sees(who,o))continue;
  const at=p_=>Math.max(0,Math.min(1,((p_.x-a.x)*ux+(p_.y-a.y)*uy)/l)),f=soon(o,at(o)*len/(speed??val('슛파워',who))*see*2),k=at(f);
  // 상대의 채가 닿는 폭만큼 길이 좁다. 패서 곁·뒤의 상대는 덜 막는다
  const arm=!(o.fall>time)?reach(o)*ai(who,'laneRead')*Math.min(1,k*len/reach(o)):0;
  m=Math.min(m,Math.max(0,Math.hypot(f.x-a.x-ux*k,f.y-a.y-uy*k)-arm)/(1+len*k*w))}
 for(const o of field(team)){if(o===who||!sees(who,o)||dist(o,c)<reach(o))continue;
  const k=((o.x-a.x)*ux+(o.y-a.y)*uy)/l;if(k<=0||k>=1)continue;
  m=Math.min(m,1-Math.max(0,1-Math.hypot(o.x-a.x-ux*k,o.y-a.y-uy*k))*st(who,'판단'))}
 return m}
// 2대1: 짧게 주고 바로 앞으로 뛴다. 받은 선수는 잠시 돌려줄 곳으로 기억한다
function giveAndGo(q,o){
 if(!trait(q,'2대1 단짝')&&rnd()>blend(q,'runner')*blend(q,'link')*persona(q).T.run)return;
 q.run=time+off_(q,'runTime');q.runY=clip(q.y+(q.y>o.y?1:-1)*off_(q,'scan'),W.S-1);o.wall={who:q,until:q.run};
}
// 그 지점까지 걸리는 시간: 거리, 몸 돌리기, 지금 관성 되돌리기, 남은 체력. 체형은 val 에 들어 있다
function travel(q,c){
 const dx=c.x-q.x,dy=c.y-q.y,d=Math.hypot(dx,dy);
 return d/(val('속도',q)*tired(q.sta))+Math.max(0,Math.abs(wrap(ang(q,c.x,c.y)-q.h))-1)/val('민첩',q)+Math.max(0,-(q.vx*dx+q.vy*dy)/(d||1))/val('가속도',q)}
// 자리 점수 보정: 늦게 닿을수록 깎고, 직전 목표 근처면 더한다
function spotScore(q,c){
 const e=travel(q,c),H=lerp(TUNE.spot.horizon,blend(q,'runner'));
 const keep=q.spot&&time-q.spot.at<TUNE.spot.memory?Math.max(0,1-dist(c,q.spot)/off_(q,'scan'))*lerp(TUNE.spot.keep,blend(q,'composure')):0;
 return keep-e/(e+H)}
// 방향을 꺾어 제치기: 크게 꺾을수록, 드리블이 상대 수비보다 나을수록 상대의 발이 묶인다
function cut(q,h){
 if(q.cutCd>time||dist(q,b)>reach(q))return;
 const o=field(-q.team).filter(o=>!(o.stun>time)&&dist(o,q)<TUNE.skill.range).sort((a,c)=>dist(a,q)-dist(c,q))[0];if(!o)return;
 const turn=Math.abs(wrap(h-(Math.hypot(q.vx,q.vy)>1?Math.atan2(q.vy,q.vx):q.h))),away=(1-Math.cos(wrap(h-ang(q,o.x,o.y))))/2;
 const d=clip(wrap(h-q.h),lerp(TUNE.aim.turn,st(q,'민첩'))/girth(q)),dur=turnTime(q,q.h+d),cd=lerp(TUNE.cut.cd,st(q,'민첩'));
 // 지금 꺾을 가치: 꺾는 크기 × 수비가 닿기까지의 급함. 드리블이 낮을수록 오판한다. 회전에 드는 시간보다 작으면 평소 터치로 둔다
 const gap=dist(o,q),closing=Math.max(0,((o.vx-q.vx)*(q.x-o.x)+(o.vy-q.vy)*(q.y-o.y))/(gap||1));
 const window_=dur+val('반응속도',q),threat=window_/(window_+Math.max(0,gap-reach(o))/(closing+val('속도',o))),sharp=(1-Math.cos(turn))/2;
 if(sharp*threat*(1+(rnd()-.5)*2*(1-blend(q,'dribble')))<=dur/(dur+cd))return;
 const quick=blend(q,'burst'),push=lerp(TUNE.cut.push,quick)*away,win=versus(q,'dribble',o,'contain');
 q.cutCd=time+cd;q.cutRun=time+dur+lerp(TUNE.cut.time,quick)*away;
 // 몸은 skate 에서 나눠 돌리고, 공은 같은 시간 동안 감아 새 방향에 놓는다
 q.cutTurn={t0:time,dur,from:q.h,d,h,push,sharp,plant:lerp(TUNE.cut.plant,st(q,'밸런스')),done:0};
 const a0=wrap(ang(q,b.x,b.y)-q.h);
 q.path={t0:time,dur:Math.max(dur,lerp(TUNE.cut.carry,st(q,'터치'))),h:q.h,pts:[[a0,dist(q,b),b.z],[a0+wrap(d-a0),1,.08]],out:q.h+d,v:push*.5};q.touch=q.path.t0+q.path.dur+.05;last=q;
 if(rnd()<clean(win)*Math.min(1,turn/(Math.PI/2)))o.stun=Math.max(o.stun??0,time+val('반응속도',o)*(1+win))}
function decide(q){
 const{T,R,style}=persona(q),t=q.team,opts=[],U=urgency(t),P=pressure(q),calm=1-P*(1-blend(q,'composure')),temp=(trait(q,'조율사')?.6:1)*ai(q,'temp')*val('판단',q)*(1+P*TUNE.choke*(1-blend(q,'composure'))),adv=ai(q,'advance')*(1+U);
 const add=(p,gain,loss,w,run,act)=>opts.push({u:p*gain*w-(1-p)*loss,run,act});
 const draw=list=>{const w=list.map(o=>Math.exp(o.u/temp));let r=rnd()*w.reduce((a,c)=>a+c,0),i=0;while(i<w.length-1&&(r-=w[i])>0)i++;return list[i]};
 const risk=pt=>(ai(q,'caution')+xg(pt,-t,q))*(1-U*.5)*(1-style.risk*TUNE.persona.style.caution);
 const goal={x:t*W.L,y:(rnd()-.5)*W.goalW*2*(1-val('골결정력',q)*2)},d=dist(q,goal),shot=d>W.L*.5?'중거리슛':'골결정력';
 // 최대 슛 거리 밖이면 슛 후보를 넣지 않는다
 const range=lerp(TUNE.longShot.dist,st(q,'중거리슛'))*body('슛파워',q)*(1-(1-tired(q.sta))*TUNE.longShot.tired)*(1+U*TUNE.longShot.urgent)*(trait(q,'중거리 한 방')?1.3:1);
 if(d<=range)add(lane(q,goal,t)*clean(blend(q,shot=='중거리슛'?'mid':'finish'))*calm*keeperOpen(q,t),xg(q,t,q)*ai(q,'goalGain')*(1+U*.5),risk(q),T.shoot*(d>W.L*.5&&trait(q,'중거리 한 방')?1.5:1),()=>kickAI(q,goal,'상대 슛',val('슛파워',q)*(ai(q,'shotMinPow')+(1-ai(q,'shotMinPow'))*Math.min(1,d/W.L)),shot),'슛');
 const first_=opts.length; // 여기부터 패스 후보
 for(const o of field(t))if(o!=q&&!(o.fall>time)){
  const running=o.run>time&&sees(q,o),feet=soon(o,val('반응속도',q)),wall=q.wall?.who===o&&q.wall.until>time?blend(q,'link'):0,spots=[[feet,'패스',wall*ai(q,'passBase')]];
  if(running){const miss=(1-blend(q,'through'))*2;
    spots.push([{x:clip(feet.x+t*off_(q,'lead')+(rnd()-.5)*miss,W.L-1),y:clip(feet.y+(rnd()-.5)*miss,W.S-1)},'스루',off_(q,'bonus')*(1+style.risk*TUNE.persona.style.through)+wall*ai(q,'passBase')])}
  for(const [to,act,bonus] of spots){const len=dist(q,to),kind=len<W.L*.6?'짧은패스':'긴패스';
   // 받는 동료가 상대보다 먼저 닿는가
   const e=[...field(-t)].sort((a,c)=>dist(a,to)-dist(c,to))[0],first=dist(e,to)-dist(act==='스루'?feet:o,to),win=Math.min(1,Math.max(ai(q,'winFloor'),ai(q,'winBase')+first*ai(q,'winStep'))*(.5+versus(o,'receive',e,'contain')));
   // 긴 거리에서 땅볼 길이 막혀 있으면(길 확률 < 긴패스 실력) 띄워 보낸다
   const touch_=clean(blend(q,kind=='짧은패스'?'short':'long')),road=lane(q,to,t),air=kind=='긴패스'&&touch_>road,el=air?TUNE.pass.long.el:0;
   add((air?touch_:road)*touch_*win*(sees(q,o)?1:off_(q,'blind')),xg(to,t,o)+(to.x-q.x)*t*adv+ai(q,'passBase')+P*ai(q,'pressPass')+bonus+(act==='스루'&&trait(q,'킬패서')?ai(q,'passBase'):0),risk(to),T.pass*(T.len?.[kind]??1)*(o.lure??1),()=>{const D=TUNE.pass.driveAI,flat=len*ai(q,'passSpeed')+ai(q,'passAdd');
    // 드라이브: 길이 좁거나 스루일 때, 힘이 있는 선수일수록 자주 꽂는다
    const drive=!air&&len>D.min&&(act==='스루'||(to.x-q.x)*t>D.forward||road<lerp(D.road,st(q,'판단')))&&rnd()<st(q,'슛파워');
    kickAI(q,to,'패스',air?Math.min(Math.sqrt(len*W.g/Math.sin(2*el))*TUNE.pass.arcBoost,val('슛파워',q)):drive?Math.min(flat*lerp(D.speed,st(q,'슛파워')),val('슛파워',q)*TUNE.pass.drive.cap):Math.min(flat,val('슛파워',q)),kind,el);
    if(drive&&q.wind){q.wind.o.s=[q.wind.o.s[0],el,0,TUNE.pass.drive.top,0,0];fx.push({x:q.x,y:q.y,z:2.2,word:act==='스루'?'드라이브 스루!':'드라이브!',t:time,life:.7})}
    if(el||act==='스루')curlPass(q,to);if(q.wind&&(act==='스루'||dist(to,o)>reach(o)))runBox(q,to.x,to.y,q.wind.dur+Math.hypot(to.x-b.x,to.y-b.y)/q.wind.o.v,o);if(kind=='짧은패스')giveAndGo(q,o)},act)}}
 // 패스도 받을 사람이 많다고 유리하지 않게, 대표 하나를 뽑아 다른 행동과 겨룬다
 // 발밑 패스와 스루는 대표를 따로 뽑는다. 스루가 발밑 후보 여럿에 묻히지 않게 한다
 const passes=opts.splice(first_);for(const k of['패스','스루']){const l=passes.filter(o=>o.act===k);if(l.length)opts.push(draw(l))}
 // 골문 가는 길을 막는 필드 선수가 없으면(키퍼와 1대1) 돌파 성향 가산을 없애고, 키퍼 품으로는 몰고 가지 않는다
 const blocks=o=>{const ux=W.L*t-q.x,uy=-q.y,u=((o.x-q.x)*ux+(o.y-q.y)*uy)/(ux*ux+uy*uy||1);return u>0&&u<1&&Math.hypot(o.x-q.x-ux*u,o.y-q.y-uy*u)<W.goalW+reach(o)};
 const alone=!field(-t).some(blocks),keeper=players.find(o=>o.team===-t&&o.gk),dw=alone?Math.min(1,T.drib):T.drib;
 // 골 방향, 그 앞쪽의 상대, 진로 막힘(0~1). 뒤에서 쫓는 상대는 거리와 막힘에 넣지 않는다
 const gh=ang(q,t*W.L,0),face_=o=>Math.cos(wrap(ang(q,o.x,o.y)-gh)),front=field(-t).filter(o=>face_(o)>0);
 const block=Math.max(0,...front.filter(o=>sees(q,o)).map(o=>face_(o)*(1-dist(o,q)/ai(q,'sense'))));
 const fan=ai(q,'fan'),far=Math.max(reach(q),Math.min(ai(q,'dribDist'),...front.map(o=>dist(o,q)))),dirs=[];
 // 드리블 방향 고르기: 행동 점수 + 앞이 빈 만큼 골 방향 + 침착한 만큼 가던 방향 유지 + 능력이 낮을수록 흔들림
 const steer=()=>{const us=dirs.map(o=>o.u),lo=Math.min(...us),span=Math.max(...us)-lo||1;
  // 가산점(골 방향, 가던 방향)은 안전한 만큼만 받는다. 위험한 방향이 가산점으로 역전하지 않는다
  const top=Math.max(...dirs.map(o=>o.p))||1,safe=ai(q,'steerSafe');
  const rate=o=>{const add=(1-block)*Math.cos(wrap(o.h-gh))+(q.dribDir==null?0:blend(q,'composure')*Math.cos(wrap(o.h-q.dribDir)));
   return(o.u-lo)/span+(add>0?add*(o.p/top)**safe:add)+(rnd()-.5)*(1-blend(q,'dribble'))};
  const best=dirs.map(o=>({o,s:rate(o)})).sort((a,c)=>c.s-a.s)[0].o;q.dribDir=best.h;q.to=[best.to.x,best.to.y];cut(q,best.h)};
 // 압박: 속은(fooled) 상대와 굳은 상대는 제자리. relief 벗어나는 정도(-1~1), hold 가는 길에 안 뺏길 확률
 const rivals=field(-t),gap=(pt,T_,fooled)=>Math.min(...rivals.map(o=>dist(o.stun>time||fooled?.(o)?o:soon(o,T_),pt)));
 const relief=(pt,T_,fooled)=>P*ai(q,'escape')*clip((gap(pt,T_,fooled)-gap(q,0))/ai(q,'sense'),1);
 const hold=(to,T_,fooled)=>1-Math.max(0,...rivals.filter(o=>!(o.stun>time)&&sees(q,o)).map(o=>{
  const f=soon(o,T_*.5),ux=to.x-q.x,uy=to.y-q.y,k=Math.max(0,Math.min(1,((f.x-q.x)*ux+(f.y-q.y)*uy)/(ux*ux+uy*uy||1)));
  const close=Math.max(0,1-Math.hypot(f.x-q.x-ux*k,f.y-q.y-uy*k)/reach(o));
  return close*(1-versus(q,'dribble',o,'contain'))*(fooled?.(o)?1-versus(q,'dribble',o,'contain'):1)}));
 // 공을 몰고 to 에 갔을 때의 이득. 드리블과 개인기가 같은 식을 쓴다
 // 키퍼와 1대1이면 '거기서 차는 값'을 지금 슛과 같은 눈금(goalGain)으로 견준다
 const worth=to=>(alone?xg(to,t,q)*keeperOpen(q,t,to)*ai(q,'goalGain')*(1+U*.5):xg(to,t,q))+(to.x-q.x)*t*adv+ai(q,'dribBase');
 for(let i=-2;i<=2;i++){const h=gh+i*fan,to={x:q.x+Math.cos(h)*far,y:q.y+Math.sin(h)*far};
  if(Math.abs(to.x)>W.L-1||Math.abs(to.y)>W.S-1)continue;
  if(alone&&keeper&&dist(to,keeper)<reach(keeper))continue;
  // 도착 시간 = 달리기 + 몸 돌리기 + 지금 관성 되돌리기
   const near=nearestFoe(q),T_=far/val('속도',q)+turnTime(q,h)+Math.max(0,-(q.vx*Math.cos(h)+q.vy*Math.sin(h)))/val('가속도',q),p=lane(q,to,t,q,far/T_)*clean(blend(q,'dribble'))*calm*Math.min(1,.5+versus(q,'dribble',near,'contain'))*hold(to,T_);
  dirs.push({h,to,p,u:p*(worth(to)+relief(to,T_))*dw-(1-p)*risk(q)})}
 if(dirs.length)opts.push({u:Math.max(...dirs.map(o=>o.u)),run:steer,act:'드리블'});
 // 치고 달리기(넛맥): 원하는 방향으로 쳐 놓고 따라간다. 방향마다 누가 먼저 닿는지 따져 가장 좋은 곳을 고른다
 if(!(q.nut>time)&&front.some(o=>dist(o,q)<ai(q,'sense'))){
  // 짧게·중간·길게 (세기 범위는 스탯)
  const pushes=[0,.5,1].map(k=>ai(q,'nutPush')+(ai(q,'nutFar')-ai(q,'nutPush'))*k);
  const runs=[-2,-1,0,1,2].flatMap(i=>pushes.map(push=>{const a=gh+i*ai(q,'fan'),{pts,man,meet}=knockLook(q,a,push);if(!meet)return null;
   const first=Math.min(...players.filter(o=>o.team===-t&&!(o.stun>time)).map(o=>pts.find(c=>c.t>0&&reachTime(o,c)+val('반응속도',o)<=c.t)?.t??Infinity));
   const p=Math.max(0,Math.min(1,(first-meet.t)/val('반응속도',q)))*clean(blend(q,'dribble'))*calm*(man?clean(versus(q,'dribble',man,'contain')):1);
   return{a,push,u:p*(worth(meet)+ai(q,'dribBase')*P)*T.drib*R.nut-(1-p)*risk(q)}})).filter(Boolean).sort((a,c)=>c.u-a.u);
  if(runs.length)opts.push({u:runs[0].u,act:'돌파',run:()=>{
   const a=runs[0].a+(rnd()-.5)*(1-blend(q,'dribble'))*ai(q,'fan'),{meet}=nutKick(q,a,runs[0].push),to=meet??knockLook(q,a,runs[0].push).pts.at(-1);
   const go=ang(q,to.x,to.y),v=Math.hypot(q.vx,q.vy)+ai(q,'nutBurst');q.vx=Math.cos(go)*v;q.vy=Math.sin(go)*v;q.to=[to.x,to.y]}})}
 // 개인기: 쓸 수 있는 기술을 좌우까지 전부 평가해, 가장 나아 보이는 하나가 패스·슛·드리블과 겨룬다
 const foe_=field(-t).filter(o=>sees(q,o)&&dist(o,q)<TUNE.skill.range).sort((a,c)=>dist(a,q)-dist(c,q))[0];
 if(foe_&&!(q.skillCd>time)){
  const beat=versus(q,'dribble',foe_,'contain'),skillful=blend(q,'dribble');
  const fools=o=>dist(o,q)<TUNE.skill.range&&Math.abs(wrap(ang(q,o.x,o.y)-q.h))<TUNE.skill.arc; // perform 이 속이는 상대
  const tries=usable(q).flatMap(m=>(m.side?[-1,1]:[q.hd]).map(s=>{
   const {T:T_,to,next}=movePlan(q,m,s),control=clean(skillful*(1-m.g/5*(1-skillful)));
   const p=control*calm*Math.min(1,(m.ball[2]?1:lane(q,to,t,q,val('속도',q)))*(.5+beat))*hold(to,T_,fools);
   // 이득은 드리블과 같은 거리까지만 견주고, 따돌림 가산은 진로가 막혔을 때만 준다
   const k_=Math.min(1,far/(dist(q,to)||1)),gain=worth({x:q.x+(to.x-q.x)*k_,y:q.y+(to.y-q.y)*k_})+ai(q,'dribBase')*block*(fools(foe_)?beat:0)+relief(to,T_,fools);
   return{u:p*gain*dw-(1-p)*risk(q),m,s,next}}));
  const c=draw(tries);opts.push({u:c.u,run:()=>{if(perform(q,c.m,c.s))q.to=[c.next.x,c.next.y]},act:c.m.name})}
 const chosen=draw(opts);q.act=chosen?.act;chosen?.run();
}
// 동료 h 가 몰고 갈 앞길에 pt 가 있으면, 옆으로 비킨 지점을 돌려준다. 폭은 위치선정이 좋을수록 넓다
function clearLane(q,h,pt){
 const a=h.to?ang(h,h.to[0],h.to[1]):ang(h,h.team*W.L,0),ux=Math.cos(a),uy=Math.sin(a),w=ai(q,'sense')*blend(q,'position'),len=ai(h,'dribDist')+ai(q,'sense');
 const along=p_=>(p_.x-h.x)*ux+(p_.y-h.y)*uy,off=p_=>(p_.y-h.y)*ux-(p_.x-h.x)*uy,f=along(pt),l=off(pt);
 if(f<=0||f>=len||Math.abs(l)>=w)return null;
 const at=s=>[clip(h.x+ux*f-uy*s*w,W.L-reach(q)/2),clip(h.y+uy*f+ux*s*w,W.S-reach(q)/2)],side=Math.sign(l)||Math.sign(q.y-h.y)||1,near_=at(side);
 // 벽에 막혀 비킬 수 없으면 반대쪽으로
 return Math.abs(off({x:near_[0],y:near_[1]}))<w/2?at(-side):near_}
// 공 없는 움직임: 압박 → 커버 → 마크 / 침투 → 지원
function place(q){
 // 우리 팀이 몰고 있으면 터치 사이에도 그 선수가 공 주인이다
 const held=carrier?.team===q.team?carrier:holder;
 const t=q.team,{T,R}=persona(q),side=t>0?0:1,[fx,fy]=FORM[coach.form[side]][q.slot],ours=(held??last)?.team==t,U=urgency(t);
 const up=field(t).filter(o=>!(o.fall>time)),cut=held?null:new Map(up.map(o=>[o,intercept(o)])),chase=[...up].sort((a,c)=>cut?cut.get(a).t-cut.get(c).t:eta(a)-eta(c));
 const ball_=soon(b,val('반응속도',q)*ai(q,'foresee')*2),mine={x:-t*W.L,y:0},e=drift(q);
 const go=(act,x,y)=>{q.act=act;return(held&&held!==q&&held.team===t&&clearLane(q,held,{x,y}))||[x,y]};
 // 최후방: 우리 골문에 가장 가깝고 수비 성향인 AI 한 명은 뒤를 지킨다
 const depth=o=>dist(o,mine)+persona(o).R.high*W.L-(trait(o,'뒤 지킴이')?W.L*.4:0),safety=up.length>1?up.filter(o=>o!==held&&(o!==ctl||spectating)&&!(ours&&o.mood?.['오버래핑']?.on)).sort((a,c)=>depth(a)-depth(c))[0]:null;
 q.safety=q===safety;
 // 최후방이 멀리 있는 공 주인에게는 뛰쳐나가지 않고 다음 선수에게 압박을 넘긴다
 if(held&&held.team!==t&&safety&&chase[0]===safety&&chase[1]&&dist(safety,held)>ai(safety,'sense'))[chase[0],chase[1]]=[chase[1],chase[0]];
 if(held!=q&&chase[0]==q&&(!held||held.team!=t)){const c=cut?.get(q)??ball_;return go(held?'압박':'추격',c.x,c.y)}
 // 흐른 공: 1순위가 조작 선수이거나 공이 가까우면 2순위도 함께 간다
 if(!held&&chase[1]==q&&q!==safety&&(!spectating&&chase[0]==ctl||dist(q,b)<ai(q,'sense'))){const c=cut.get(q);return go('추격',c.x,c.y)}
 if(ours&&held&&held!==q&&trait(q,'오버래핑'))return go('오버래핑',clip(held.x+t*off_(q,'lead'),W.L-2),(Math.sign(q.y-held.y)||1)*W.S*.75);
 if(q===safety&&held!==q){const k=off_(q,'cover');return go('커버',b.x+(mine.x-b.x)*k+e.x,b.y*(1-k)+e.y)}
 const ax=t*(fx+TACTIC[coach.tactic[side]]+R.high+U*.2)*W.L*ai(q,'anchor')+b.x*ai(q,'follow'),ay=fy*W.S*ai(q,'wide')*R.wide+b.y*ai(q,'shade')+(R.side??0)*W.S;
 if(ours)q.man=null;
 if(ours&&!q.wasOurs)q.counter=time+2;
 q.wasOurs=ours;
 if(!ours){
  if(chase[0]!==q){
   if(held&&(held.x*t>0&&trait(q,'전방 압박꾼')||dist(q,held)<ai(q,'sense')*2&&trait(q,'끝까지 추격')))return go('협공',ball_.x,ball_.y);
   if(trait(q,'수비 가담'))return go('커버',(b.x+mine.x)/2,(b.y+q.y)/2);
   const lanes=held&&trait(q,'읽는 수비')?field(-t).filter(o=>o!==held).sort((a,c)=>dist(a,q)-dist(c,q))[0]:null;
   if(lanes)return go('차단',(held.x+lanes.x)/2,(held.y+lanes.y)/2);
  }
  if(R.guard==='man'){const foes=field(-t),m=foes.includes(q.man)?q.man:(q.man=[...foes].sort((a,c)=>dist(a,q)-dist(c,q))[0]);
   if(m){const f=soon(m,val('반응속도',q)),k=off_(q,'markPull'),c=m===held?0:off_(q,'cut');return go('대인마크',f.x+(mine.x-f.x)*k+(b.x-f.x)*c+e.x,f.y+(mine.y-f.y)*k+(b.y-f.y)*c+e.y)}}
  if(R.guard==='zone'){const z={x:clip(ax,W.L-2),y:clip(ay,W.S-1)},m=field(-t).filter(o=>dist(o,z)<W.S*ai(q,'zoneArea')).sort((a,c)=>dist(a,z)-dist(c,z))[0];
   return go('지역방어',(m?m.x+(mine.x-m.x)*ai(q,'zonePull'):z.x)+e.x,(m?m.y*ai(q,'zoneTuck'):z.y)+e.y)}
  if(held&&R.press*(1+U)*T.press>ai(q,'double')&&chase[1]==q&&dist(q,held)<ai(q,'sense'))return go('협공',ball_.x,ball_.y);
  const rest=up.filter(o=>o!=chase[0]&&o!==safety).sort((a,c)=>dist(a,mine)+dist(a,b)-dist(c,mine)-dist(c,b));
  if(!safety&&rest[0]==q){
    // 압박하던 동료가 벗겨진 걸 읽으면 커버가 바로 막아선다
    const c=chase[0],beaten=held&&c&&(c.stun>time||(c.x-held.x)*t>0),k=off_(q,'cover')*(beaten&&rnd()<clean(blend(q,'mark'))?.3:1);
    return go('커버',b.x+(mine.x-b.x)*k+e.x,b.y*(1-k)+e.y)}
  // 위험한 상대부터 한 명씩 맡는다
  const free=safety?rest:rest.slice(1),foes=field(-t).filter(o=>o!=held).sort((a,c)=>xg(c,-t,q)-xg(a,-t,q));
  for(const m of foes){if(!free.length)break;const who=free.sort((a,c)=>dist(a,m)-dist(c,m)).shift();
   if(who==q){const f=soon(m,val('반응속도',q)*blend(q,'mark')),c=off_(q,'cut');return go('마크',f.x+(mine.x-f.x)*off_(q,'markPull')+(b.x-f.x)*c+e.x,f.y*ai(q,'freeTuck')+(b.y-f.y)*c+e.y)}}
  return go('복귀',ax,ay)}
  // 침투: 수비 뒤 여러 지점 중 패스길과 공간이 가장 좋은 곳. 이미 뛰는 동료가 많을수록 덜 뛴다
 const last_=Math.max(...field(-t).map(o=>o.x*t)),deep=t*Math.min(W.L-2,last_+off_(q,'lead'));
 if(held!==q){
  if(b.x*t>W.L*.3&&Math.abs(b.y)>W.S*.4&&trait(q,'먼 포스트 침투'))return go('침투',t*(W.L-4),-Math.sign(b.y)*W.goalW*1.5);
  if(trait(q,'포스트 플레이'))return go('지원',t*W.L*.55,ay*.3);
  if(trait(q,'내려오는 플레이메이커'))return go('지원',clip(b.x-t*off_(q,'space'),W.L-2),ay*.5);
  if(q.counter>time&&trait(q,'역습의 선봉')||trait(q,'번개발'))return go('침투',deep,ay);
 }
 if(q.run>time)return go('침투',deep,q.runY??ay);
 if(held&&held!=q&&sees(q,held)){
  const spots=[-1,0,1].map(k=>({x:deep,y:clip(ay+k*off_(q,'space'),W.S-1)})).map(c=>{const e=travel(q,c),space=Math.min(...field(-t).map(o=>dist(soon(o,e*blend(q,'read')),c)));
   return{c,e,space,s:lane(held,c,t,q)+Math.min(space/off_(q,'space'),1)+xg(c,t,q)+spotScore(q,c)+(rnd()-.5)*(1-blend(q,'position'))}}).sort((a,c)=>c.s-a.s);
  const top=spots[0],busy=up.filter(o=>o.run>time).length;
  if(top.space>off_(q,'runSpace')/T.run&&rnd()<blend(q,'runner')**2*Math.min(1,R.run*T.run)*(1-pressure(held))*Math.min(1,off_(q,'runTime')/top.e)/(1+busy*2)){q.run=time+off_(q,'runTime');q.runY=top.c.y;q.spot={...top.c,at:time};return go('침투',deep,q.runY)}}
 const cx=ax+(b.x-ax)*R.come,cy=ay+(b.y-ay)*R.come,step=off_(q,'scan');let best,bs=-1e9;
 const cands=[-step,0,step].flatMap(dx=>[-step,0,step].map(dy=>({x:clip(cx+dx,W.L-1),y:clip(cy+dy,W.S-1)})));
 if(q.spot&&time-q.spot.at<TUNE.spot.memory)cands.push({x:q.spot.x,y:q.spot.y});
 for(const c of cands){
  const space=Math.min(...field(-t).map(o=>dist(o,c))),apart=Math.min(...up.filter(o=>o!=q).map(o=>dist(o,c))),s=lane(b,c,t,q)+Math.min(space/off_(q,'space'),1)+Math.min(apart/off_(q,'space'),1)+xg(c,t,q)*T.shoot*(1+U)+spotScore(q,c);if(s>bs){bs=s;best=c}}
 q.spot={...best,at:time};
 return go(q.tend=='슈터'?'슛 위치':R.come>.1?'지원':'자리 잡기',clip(best.x+e.x,W.L-1),clip(best.y+e.y,W.S-1));
}
// 압박 중 어깨 싸움
function scrap(q){
 const h=holder;if(!h||h.team==q.team||q.hit>time||q.stun>time)return;
 const d=dist(q,h);if(d>ai(q,'bumpArm'))return;
 const{R}=persona(q);
 const nx=(h.x-q.x)/d,ny=(h.y-q.y)/d;q.hit=time+ai(q,'bumpCd')/Math.max(1,R.bump);if(rnd()>R.bump)return; // 몸싸움 성향이 낮으면 기회가 와도 대부분 지나친다
 q.jostle=h.jostle=time+.35;q.jx=nx;q.jy=ny;h.jx=-nx;h.jy=-ny;q.act='몸싸움';jolt(q,h,nx,ny,TUNE.bump.press*R.bump);
}
;
// ===== dribble =====
// 볼 소유, 채 자세, 터치 드리블
let holder=null,carrier=null,ballState='자유구',mode='보통',target=null,freeze=0,shake=0,audio;
// 터치·걷어내기·태클 등 가벼운 접촉음. hz가 낮을수록 둔탁하다
function snd(hz,len,vol){clack(hz*3.2,Math.min(len,.09),vol)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),reach=q=>W.arm+W[q.g]+.45+tall(q);
// 공에 닿기까지의 시간: 거리 + 몸 돌리는 시간
// q 가 지점 c 에 닿는 데 걸리는 시간(달리기 + 몸 돌리기)
const reachTime=(q,c)=>Math.max(0,dist(q,c)-reach(q))/val('속도',q)+Math.max(0,Math.abs(wrap(ang(q,c.x,c.y)-q.h))-1)/val('민첩',q);
// 드리블 중 h 쪽으로 몸을 돌리는 시간: 민첩, 몸 폭, 현재 속도
const turnTime=(q,h)=>Math.abs(wrap(h-q.h))*girth(q)*(1+Math.hypot(q.vx,q.vy)/TUNE.skate.turnDrag)/lerp(TUNE.cut.rate,st(q,'민첩'));
const eta=q=>reachTime(q,b)+(q.stun>time?.5:0);
// 받는 순간의 첫 목표: 받기가 좋고 덜 당황할수록 상대 없는 골 방향을 읽고, 서툴면 바라보는 쪽으로 흘린다
function firstTouch(q){
 const F=TUNE.firstTouch,far=ai(q,'arrive'),gh=ang(q,q.team*W.L,0),fan=ai(q,'fan'),read=blend(q,'receive')*(1-pressure(q)*(1-blend(q,'composure')));
 const foes=field(-q.team).filter(o=>!(o.stun>time||o.fall>time)&&sees(q,o)).map(o=>soon(o,val('반응속도',q)));
 let best=q.h,top=-Infinity;
 for(const h of[q.h,...[-2,-1,0,1,2].map(i=>gh+i*fan)]){
  const x=q.x+Math.cos(h)*far,y=q.y+Math.sin(h)*far;if(h!==q.h&&(Math.abs(x)>W.L-1||Math.abs(y)>W.S-1))continue;
  // 그쪽 길에서 가장 가까운 상대까지의 여유
  const space=Math.min(1,...foes.map(o=>{const k=Math.max(0,Math.min(1,((o.x-q.x)*(x-q.x)+(o.y-q.y)*(y-q.y))/(far*far)));return Math.hypot(o.x-q.x-(x-q.x)*k,o.y-q.y-(y-q.y)*k)/ai(q,'sense')}));
  const s=read*(space*F.space+Math.cos(wrap(h-gh))*F.ahead)+(1-read)*(Math.cos(wrap(h-q.h))*F.keep+(rnd()-.5)*F.noise)-turnTime(q,h)*F.turn;
  if(s>top){top=s;best=h}}
 return[q.x+Math.cos(best)*far,q.y+Math.sin(best)*far]}
function possess(){
 const l=players.filter(q=>!q.gk).map(q=>({q,t:eta(q),d:dist(q,b)})).sort((a,c)=>a.t-c.t||a.d-c.d),a=l[0],o=l.find(x=>x.q.team!=a.q.team);
 const gap=o.t-a.t,react=val('반응속도',a.q);
 ballState=a.t>react?'자유구':gap>react?'지배':gap>.02?'터치권':a.d<o.d-.5?'터치권':'경합';
 // 지금 주인이 닿는 거리면 유지한다. 남이 뺏는 동작(주인 해제, 다른 접촉, 몸 던지기)은 바로 바뀐다
 const can=q=>!(q.stun>time)&&!(q.fall>time)&&!(b.beaten?.man===q&&b.beaten.until>time),h=l.find(x=>x.q===holder);
 // 지금 주인은 닿는 거리 경계에서 깜빡이지 않게 여유를 둔다
 const room=q=>reach(q)+(q===holder?lerp(TUNE.own.edge,blend(q,'keep')):0);
 let c=a;
 if(h&&h!==a&&h.d<room(h.q)&&can(h.q)&&(last===h.q||last===h.q.gotLast)&&!(a.q.slide>time||a.q.lunge>time)){
  const keep=blend(h.q,'keep');
  if(h.t-a.t<=lerp(TUNE.own.time,keep)&&h.d-a.d<=lerp(TUNE.own.near,keep)*girth(h.q))c=h}
 // 먼저 닿을 선수가 아직 채 밖이면 주인은 그대로다
 if(h&&c!==h&&!(c.d<reach(c.q))&&h.d<room(h.q)&&can(h.q))c=h;
 const got=b.z<1&&c.d<room(c.q)&&can(c.q)?c.q:null;
 if(got&&got!==holder)got.gotLast=last;
 holder=got;
 if(holder){
  // 공 없을 때 정한 목표는 버린다. 다음 판단은 첫 터치 능력에 따른 시간까지 앞당기기만 한다(뒤로 밀지 않음)
  const q=holder;if(!q.onBall){q.onBall=true;q.dribDir=null;q.think=Math.min(q.think||0,time+val('반응속도',q)*(1-blend(q,'receive')));q.to=firstTouch(q)}
  carrier=holder}
 // 소유 끝: 남이 건드렸거나, 넘어지거나 굳었거나, 다음 터치까지 따라갈 거리를 벗어남
 else if(carrier&&(last!==carrier||carrier.stun>time||carrier.fall>time||!(carrier.knock>time)&&dist(carrier,b)>reach(carrier)+val('속도',carrier)*touchFeel(carrier).beat))carrier=null;
}
function pose(q,dt){
 if(q.lunging)lungeStep(q);
 const s=q.hd,w=q.wind;let to=s*.35,rate=14;
 if(w){const k=(time-w.t0)/w.dur;to=k<.65?s*2.3:-s*.3;rate=k<.65?22:45;
  if(k>=1){q.wind=null;
   // 휘두르는 동안 움직인 공에 맞춰 겨눈 각을 고친다. 일부러 준 오차·커브 보정은 그대로다
   if(w.aim)w.o.a+=wrap(ang(b,w.aim.x,w.aim.y)-w.aim.a)*ai(q,'aimFix');
   p=q;strike(w.name,w.o,w.power);p=ctl}}
 else if(q.lunge>time){to=Math.max(-.4,Math.min(.4,wrap(ang(q,b.x,b.y)-q.h)));rate=10}
 else if(q.follow>time){to=-s*1.3;rate=35}
 else if(holder==q){const h=(p=q,hand(s));p=ctl;to=Math.max(-2.5,Math.min(2.5,wrap(Math.atan2(b.y-h.y,b.x-h.x)-q.h)))}
 q.sa=(q.sa??to)+wrap(to-(q.sa??to))*Math.min(1,rate*ctrlOf(q)*dt);
 q.bal=Math.min(1,(q.bal??1)+val('밸런스',q)*.07*dt);
}
// 선수마다 다른 드리블 감각. 능력치·체형·채·체력·압박이 연속으로 섞인다
function touchFeel(q){
 const D=TUNE.drib,T=st(q,'터치'),A=st(q,'민첩'),h=hr(q),heavy=wr(q)/h,sp=Math.hypot(q.vx,q.vy),run=Math.min(1,sp/D.speed);
 const tired=1-(q.sta??1),shake=heat(q)*D.press*(1.6-st(q,'밸런스')-st(q,'몸싸움')*.5);
 const reachK=.8+.2*(W[q.g]+.6)/1.75;
 return{run,sp,
  near:lerp(D.near,run)*reachK*h*heavy**.15,
  push:lerp(D.push,run)*lerp(D.control,T)*h*(1+tired*D.tired+shake*.6),
  beat:lerp(D.beat,run)*lerp(D.tempo,A)*h**.8*heavy**.25,
  grip:lerp(D.grip,T)*ctrlOf(q)*Math.max(.35,1-shake)*(.6+.4*(q.bal??1))/heavy**.2,
  hook:lerp(D.hook,A)*(.6+.4*st(q,'밸런스'))/(h*heavy**.5),
  sway:lerp(D.sway,T)*(1-run*.7)/girth(q)}}
// 채 끝은 정해진 속도로만 움직인다. 공에 닿아야 힘이 전달된다
// 채: [능력치 0, 능력치 1]
TUNE.stick={head:[.07,.18],   // 터치: 공 반지름에 더해지는 채 머리 폭
 touch:[.75,1.25],            // 터치 × 민첩 ÷ 몸 폭: 채 넘기는 속도
 speed:[8,14],                // 민첩: 채 끝 기본 속도
 lift:[.34,.2],                // 터치: 공 위로 넘길 때 드는 높이
 bend:[.18,.26]};              // 밸런스: 채를 뻗으며 상체를 숙이는 한도
function moveBlade(o,x,y,slack=0){
 const B=TUNE.drib.blade,max=reach(o)*B.range,fresh=!o.blade||time-o.bladeT>.15;
 if(fresh)o.blade=[o.x+Math.cos(o.h)*.7,o.y+Math.sin(o.h)*.7];
 let dx=x-o.x,dy=y-o.y;const d=Math.hypot(dx,dy)||1,k=Math.min(1,max/d);dx=o.x+dx*k-o.blade[0];dy=o.y+dy*k-o.blade[1];
 const n=Math.hypot(dx,dy),s=Math.min(1,lerp(TUNE.stick.speed,st(o,'민첩'))*lerp(TUNE.stick.touch,st(o,'터치'))/girth(o)*W.dt/(n||1));
 o.lift=Math.min(lerp(TUNE.stick.lift,st(o,'터치')),Math.max(0,n-.15)*.6); // 멀리 옮길 때는 채를 들어 넘긴다
 o.blade[0]+=dx*s+o.vx*W.dt;o.blade[1]+=dy*s+o.vy*W.dt;o.bladeT=time;
 return o.lift<.1&&Math.hypot(b.x-o.blade[0],b.y-o.blade[1])<W.r+lerp(TUNE.stick.head,st(o,'터치'))+slack&&b.z<.7}
// 드리블 방향: [능력치 0, 능력치 1]
TUNE.aim={turn:[1.1,2.3],   // 민첩 ÷ 몸 폭: 한 번에 몸 방향에서 꺾어 밀 수 있는 각도
 spread:[1.1,.45],          // 터치 × 키: 좌우 굴리기 폭
 run:[.85,.45],             // 터치: 전력으로 달릴 때 남는 좌우 폭
 wild:[1,.7]};              // 밸런스: 많이 꺾을 때 늘어나는 오차
// 가려는 방향: 조작 선수는 입력, AI 는 정한 목표
function intent(o,mine){
 if(!mine)return o.to?ang(o,o.to[0],o.to[1]):o.h;
 const k=n=>keys[n]?1:0,x=(k('arrowright')-k('arrowleft')+stick.x)*flip,y=(k('arrowup')-k('arrowdown')+stick.y)*flip;
 return Math.hypot(x,y)>.2?Math.atan2(y,x):o.h}
function dribble(){
 const D=TUNE.drib,w=!spectating&&!!ctl.wind&&last===ctl&&(!holder||holder.team===ctl.team),o=w?ctl:holder;
 target=null;if(!o||o.swing>0&&!w)return;
 const mine=o==ctl&&!spectating,T=st(o,'터치'),ag=st(o,'민첩'),lost=lerp(D.lost,T);
 if(o.drag){ // 채에 붙인 채 원을 그리며 끌어온다
  const len=(W[o.g]+.6)/1.75,at=ang(o,b.x,b.y),a=input.x||input.y?Math.atan2(input.y,input.x):o.h,to=at+Math.max(-.7,Math.min(.7,wrap(a-at))),R=TUNE.drag.reach*len,k=Math.min(1,TUNE.drag.grip*W.dt*(.5+st(o,'터치')));
  const tx=o.x+Math.cos(to)*R,ty=o.y+Math.sin(to)*R;target=[tx,ty];mode='드래그';o.dr=null;
  // 채를 공 바깥쪽에 대고 감아 돌린다. 공이 채에서 벗어나면 따라오지 않는다
  const turn=at+Math.max(-.35,Math.min(.35,wrap(a-at))),out=dist(o,b)+.12;
  if(moveBlade(o,o.x+Math.cos(turn)*out,o.y+Math.sin(turn)*out)){b.vx+=(o.vx+(tx-b.x)*6-b.vx)*k*.8;b.vy+=(o.vy+(ty-b.y)*6-b.vy)*k*.8;b.wz=0;last=o}return}
 if(!w&&(o.touch>time||b.ghost>time||b.z>.7||Math.hypot(b.vx-o.vx,b.vy-o.vy)>lerp(D.loose,T)&&!(last===o&&o.dr&&time-o.dr.seen<lost)))return;
 const F=touchFeel(o),guard_=mine&&keys.c,sprint=mine&&keys.e&&!w?lerp(D.burst,st(o,'가속도')):1;
 if(w){ // 타격 준비: 공이 빠지지 않게 클로 앞에 붙인다
  const a=o.h+o.hd*D.wind.at[1],R=D.wind.at[0]*(W[o.g]+.6),tx=o.x+Math.cos(a)*R,ty=o.y+Math.sin(a)*R,k=Math.min(1,D.wind.grip*.6*W.dt);
  target=[tx,ty];o.dr=null;if(moveBlade(o,b.x,b.y)){b.vx+=(o.vx+(tx-b.x)*9-b.vx)*k;b.vy+=(o.vy+(ty-b.y)*9-b.vy)*k;b.wz=0;b.knuckle=0;last=o}return}
 const A=TUNE.aim,bend=wrap(intent(o,mine)-o.h),limit=lerp(A.turn,st(o,'민첩'))/girth(o);
 const h=guard_?ang(foe==o?ctl:foe,o.x,o.y)-o.hd*1.2:o.h+Math.max(-limit,Math.min(limit,bend));
 let R=o.dr;
 // 새 박자: 간격이 찼거나, 소유가 끊겼거나, 방향을 크게 틀었을 때
 const tap=!R||time-R.seen>lost||time-R.t0>=R.beat||time-R.t0>R.beat*lerp(D.retap,ag)&&Math.abs(wrap(h-R.h))>lerp(D.turn,ag)*girth(o);
 if(tap){o.beat=!o.beat;R=o.dr={t0:time,h,seen:R?.seen,held:R?.held,kick:true,beat:F.beat*(sprint>1?1.12:1),push:F.push*sprint*(guard_?.3:1),sway:F.sway,
  spread:lerp(A.spread,T)*hr(o)*lerp([1,lerp(A.run,T)],F.run)}}
 const d=dist(o,b),can=d<=reach(o),ph=Math.min(1,(time-R.t0)/R.beat),at=ang(o,b.x,b.y),swing=lerp(D.swing,ag)/girth(o);
 if(can)R.seen=time;
 // 좌우 굴리기와 밀고 당기기는 박자 안에서 끊김 없이 이어진다
 R.side=(o.hd*D.side+(o.beat?1:-1)*Math.cos(Math.PI*ph)*R.sway)*R.spread;
 // 지금 방향의 자리로 몸을 감아 돌아간다
 const dir=at+clip(wrap(h+R.side-at),swing),len=Math.max(.35*girth(o)+W.r,Math.min(reach(o)*lerp(D.extend,T),F.near+R.push*Math.sin(Math.PI*ph))),
  px=o.x+Math.cos(dir)*len,py=o.y+Math.sin(dir)*len;
 // 채는 공을 보내려는 쪽의 반대편에 댄다 (밀 때는 뒤, 당길 때는 바깥)
 const soft=lerp(D.soft,T),ux=Math.cos(h)*soft+px-b.x,uy=Math.sin(h)*soft+py-b.y,ul=Math.hypot(ux,uy)||1,off=(W.r+lerp(TUNE.stick.head,T))*lerp(D.seat,T);
 const touching=moveBlade(o,b.x-ux/ul*off,b.y-uy/ul*off,lerp(D.slack,T))&&can;
 if(touching)R.held=time;
 if(can&&time-(R.held??-9)<lerp(D.grace,T)){ // 붙잡는 힘: 빨리 달릴수록 약하고, 친 직후에는 풀어 준다
  const ramp=Math.min(1,ph/lerp(D.release,T)),k=Math.min(1,F.grip*(1-F.run*(1-lerp(D.runHold,T)*ramp))*W.dt),
   rx=(px-b.x)*F.hook,ry=(py-b.y)*F.hook,cap=Math.min(1,lerp(D.max,T)/(Math.hypot(rx,ry)||1));
  b.vx+=(o.vx+rx*cap-b.vx)*k;b.vy+=(o.vy+ry*cap-b.vy)*k}
 const to=h+R.side,c=Math.cos(to),n=Math.sin(to),T_=R.beat,dist_=Math.min(reach(o)*lerp(D.extend,T),F.near+R.push);
 const tx=o.x+o.vx*T_+c*dist_,ty=o.y+o.vy*T_+n*dist_;
 if(touching&&R.kick){R.kick=false;
  if(F.run>0){ // 달릴수록 툭 쳐 보내는 힘이 커진다
   let rx=(tx-b.x)/T_*lerp(D.lead,T)-o.vx,ry=(ty-b.y)/T_*lerp(D.lead,T)-o.vy;const cap=Math.min(1,lerp(D.max,T)/(Math.hypot(rx,ry)||1));
   const back=wrap(at-o.h)*o.hd<-.6?1.8:1,e=val('터치',o)*(.35+F.sp/7)*back/(.3+.7*(o.bal??1))*(1+Math.abs(bend)/Math.PI*lerp(A.wild,st(o,'밸런스')));
   b.vx+=(o.vx+rx*cap+(rnd()-.5)*e-b.vx)*F.run;b.vy+=(o.vy+ry*cap+(rnd()-.5)*e-b.vy)*F.run;o.tapT=time;R.t0=time;
   fx.push({x:b.x,y:b.y,z:.08,vx:-c*1.5*F.run,vy:-n*1.5*F.run,vz:1.2*F.run,t:time,life:.18});
   if(mine)snd(360+F.run*160,.05,F.run*.2)}}
b.wz=0;b.knuckle=0;last=o;
 if(mine){mode=guard_?'견제':keys.e?'달리기':'보통';target=[tx,ty]}
}
;
// ===== actions =====
// 패스, 슛, 태클, 블로킹
function pass(name,{lead=0,el=0,speed=1,top=0,side=0,cap=1}){
 const sw=swipe,aimed=sw?.a!=null,t=bestMate(ctl),tx=Math.min(W.L-1,t.x+t.vx*TUNE.pass.lead+lead),ty=t.y+t.vy*TUNE.pass.lead;
 if(sw){power=null;if(sw.loft)el=TUNE.pass.air.el;if(aimed)side=sw.side} // 긋기: 세기는 거리에 이미 반영
 const d=aimed?TUNE.swipe.near+sw.pow*TUNE.swipe.range:Math.hypot(tx-b.x,ty-b.y);
 const v=el?Math.sqrt(d*W.g/Math.sin(2*el))*TUNE.pass.arcBoost*speed:(d*TUNE.pass.dist+TUNE.pass.base)*speed;
 let a=aimed?sw.a:ang(b,tx,ty);const speed_=Math.min(v,val('슛파워')*cap);
 if(!aimed&&name.includes('스루')){side=curlSide(ctl,tx,ty,st(ctl,'커브'));a-=W.magnus*TUNE.curl.boost*side*val('커브')*d/(speed_*Math.cos(el))/2;runBox(ctl,tx,ty,d/(speed_*Math.cos(el)),t)}
 hit(name,{s:[1,el,side,top,0,0],v:speed_,a,e:d<TUNE.pass.short?'짧은패스':'긴패스'});
}
function shot(name,{el=.1,side=0,top=.2,gyro=0,bend=0,sp=1}){
 const sw=swipe,aimed=sw?.a!=null,y=keys.arrowup?flip:keys.arrowdown?-flip:ctl.y>0?-1:1,ty=y*W.goalW*TUNE.shot.corner,d=Math.hypot(W.L-b.x,ty-b.y),L=W.long;
 if(sw?.loft)el=TUNE.swipe.shotLoft;
 hit(name,{s:[sp,el,aimed?sw.side:-y*side,top,gyro,0],v:val('슛파워')*sp*TUNE.shot.v*(feverOn(ctl)?TUNE.hype.power:1),a:aimed?sw.a:ang(b,W.L,ty)+y*bend*TUNE.curl.boost,e:d>TUNE.shot.mid?'중거리슛':'골결정력'});
}
// 짧은 태클: 채를 뺐다가 찌르고, 닿는 순간에만 공이 빠진다
// 동작 시간과 확률: [능력치 0, 능력치 1]
TUNE.act={pokeWind:[.19,.1],   // 반응속도: 찌르기까지
 pokeRest:[.28,.16],            // 민첩: 거두는 시간
 whiff:[.32,.1],                // 밸런스: 헛짚은 빈틈
 pull:[.1,.65],                 // 터치: 뺏은 공을 끌어올 확률
 pullTime:[.28,.18],            // 민첩: 끌어오는 시간
 skillTime:[1.18,.85],          // 민첩: 개인기 시간 배수
 swingRest:[.36,.22],          // 민첩: 타격 뒤 자세 회복
 step:[.45,.75],                // 태클: 짧은 태클에서 앞발을 내딛는 거리
 bend:{poke:[.45,.75],lunge:[.6,.95],slide:[.6,.9]}, // 밸런스: 상체를 던질 수 있는 거리
 jar:[.15,.4],                  // 태클: 뺏는 순간 충격 효과의 세기
 shown:.7};                     // 화면에 그려지는 채 길이(모델 고정값)
function startPoke(q,h,p){const hit=time+lerp(TUNE.act.pokeWind,st(q,'반응속도'));q.tk={h:p==null?q.h:null,t0:time,hit,end:hit+lerp(TUNE.act.pokeRest,st(q,'민첩')),foe:h,p,done:false}}
function pokeHit(q){
 const k=q.tk,h=k.foe,me=k.p==null;k.done=true;if(me)q.h=k.h; // 그은 방향 유지
 if(q.stun>time||q.fall>time)return;
 if(dist(q,b)>reach(q)+.1||b.z>1||me&&Math.abs(wrap(ang(q,b.x,b.y)-q.h))>TUNE.poke.arc||!me&&rnd()>k.p){
  q.stun=time+lerp(TUNE.act.whiff,st(q,'밸런스'));if(me)say('헛짚음!');return} // 헛짚으면 잠깐 빈틈
 last=q;holder=null;h.touch=time+TUNE.poked.time;
 if(me)h.stun=time+TUNE.poked.stun;
 stagger(h,h.x-q.x,h.y-q.y);burst(b.x,b.y,b.z+.1,'',lerp(TUNE.act.jar,st(q,'태클')));snd(240,.08,.35);
 if(rnd()<lerp(TUNE.act.pull,st(q,'터치'))){ // 채로 걸어 내 쪽으로 끌어온다
  const dur=lerp(TUNE.act.pullTime,st(q,'민첩'));q.path={t0:time,dur,h:q.h,pts:[[wrap(ang(q,b.x,b.y)-q.h),dist(q,b),b.z],[.6*q.hd,.6,.08]],out:q.h+.4*q.hd,v:1.5};q.touch=time+dur+.05;if(me)say('공 탈취!')}
 else{const a=ang(q,b.x,b.y)+(rnd()-.5)*TUNE.poke.err*(1-blend(q,'poke')),v=val('태클',q)*TUNE.poke.power;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;if(me)say('태클 성공')}
}
// 태클 중의 몸과 채 (몸 기준: 앞, 옆, 높이): 발을 내딛고, 팔이 모자라면 상체를 던져 채 끝을 공까지 보낸다
function tackleArm(q,P){
 const s=q.hd,c=Math.cos(q.h),n=Math.sin(q.h),hs=hr(q),ball=[((b.x-q.x)*c+(b.y-q.y)*n)/hs,(-(b.x-q.x)*n+(b.y-q.y)*c)/girth(q),b.z/hs+.05];
 const mid=(k,a,z)=>a.map((x,i)=>x+(z[i]-x)*k);
 let to=null,kind,drive=1; // drive: 몸을 실은 정도(0~1)
 if(q.slide>time){const t=1-Math.max(0,Math.min(1,(q.slide-time)/TUNE.slide.time)),a=2-2.6*t; // 바깥에서 안으로 바닥을 쓸기
  kind='slide';to=[1.55+Math.cos(a)*.55,s*Math.sin(a)*1.3,.04]}
 else if(q.lunge>time){kind='lunge';to=[Math.max(1.6,Math.min(2.1,ball[0])),Math.max(-.7,Math.min(.7,ball[1])),.08]} // 길게 뻗기
 else if(q.tk&&time<q.tk.end&&!q.path){const T=q.tk,back=[-.9,s*1.15,1.35];kind='poke';
  const aim=[Math.max(.5,Math.min(1.8,ball[0])),Math.max(-.8,Math.min(.8,ball[1])),Math.min(.6,ball[2])];
  if(time<T.hit){const e=((time-T.t0)/(T.hit-T.t0))**3;to=back.map((v,i)=>v+(aim[i]-v)*e);drive=e}
  else{const r=(time-T.hit)/(T.end-T.hit);to=aim;drive=1-r*r}
  const stride=lerp(TUNE.act.step,st(q,'태클'))*drive;
  P.hip=[P.hip[0]+stride*.35,P.hip[1],P.hip[2]-.2*drive];
  for(const d of[1,-1]){const ft=P['ft'+d];ft[0]+=d==s?stride:-stride*.6;P['kn'+d]=kneeAt([P.hip[0],d*.17,P.hip[2]],ft)}}
 if(!to)return;
 const len=TUNE.act.shown,far=Math.hypot(...to.map((v,i)=>v-P['sh'+s][i]));
 const short=Math.max(0,Math.min(far-len-.5,lerp(TUNE.act.bend[kind],st(q,'밸런스'))))*drive;
 if(short){const d=to.map((v,i)=>(v-P['sh'+s][i])/far*short);
  for(const[k,w]of[['hip',.3],['chest',.75],['head',.85],['sh'+s,1],['sh'+-s,.6],['el'+-s,.4],['ha'+-s,.3]])P[k]=P[k].map((v,i)=>i==2?Math.max(.25,v+d[i]*w):v+d[i]*w)}
 // 팔꿈치를 먼저 두고 아래팔과 채를 일직선으로 목표에 겨눈다. 가까우면 팔꿈치를 뒤로 빼고, 멀수록 팔을 편다
 const sh=P['sh'+s],unit3=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},v=to.map((a,i)=>a-sh[i]),
  ext=Math.max(0,Math.min(1,(Math.hypot(...v)-len)/.6)),w=unit3(mid(ext,unit3([-1,s*.4,.1]),unit3(v))),el=sh.map((a,i)=>a+w[i]*ARM.upper),d=unit3(to.map((a,i)=>a-el[i]));
 P['el'+s]=el;P['ha'+s]=el.map((a,i)=>a+d[i]*ARM.lower);
 // 반대 팔은 뒤로 젖혀 균형을 잡는다
 P['el'+-s]=mid(drive,P['el'+-s],[sh[0]-.55,-s*.6,sh[2]]);P['ha'+-s]=mid(drive,P['ha'+-s],[sh[0]-.85,-s*.75,sh[2]+.15])
}
function tackle(hard){
 if(dead||ctl.stun>time||ctl.tackle>time||holder==ctl)return;
 ctl.follow=0;snd(hard?150:260,.1,.3);
 if(hard){ // 몸을 던져 뻗는다. 뻗는 동안은 방향을 바꿀 수 없다
  const burst=TUNE.hard.burst+val('태클')*TUNE.hard.burstStat;ctl.vx+=Math.cos(ctl.h)*burst;ctl.vy+=Math.sin(ctl.h)*burst;
  ctl.lunge=ctl.stun=time+TUNE.hard.time;ctl.tackle=time+TUNE.hard.cd;ctl.lunging=true;return}
 ctl.tackle=time+TUNE.poke.cd;
 startPoke(ctl,foe,null);
}
// 뻗는 동안 매 순간 클로 끝이 공이나 몸에 닿는지 본다
function lungeStep(q){
 p=q;const h=hand(q.hd);p=ctl;
 const rivals=field(-q.team),seg=(o)=>{const ux=h.ex-q.x,uy=h.ey-q.y,k=Math.max(0,Math.min(1,((o.x-q.x)*ux+(o.y-q.y)*uy)/(ux*ux+uy*uy)));return Math.hypot(o.x-q.x-ux*k,o.y-q.y-uy*k)};
 if(b.z<.9&&seg(b)<W.r+.25){
  const a=q.h+(rnd()-.5)*.8,s=val('태클',q)*TUNE.hard.power;b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.knuckle=0;last=q;holder=null;q.lunging=false;
  for(const o of rivals)if(dist(o,q)<TUNE.hard.hitR){o.bal=Math.max(0,(o.bal??1)-TUNE.hard.balLoss);o.stun=time+.4;if(o.bal<TUNE.fall.bal)fall(o,o.x-q.x,o.y-q.y);else stagger(o,o.x-q.x,o.y-q.y)}
  burst(b.x,b.y,b.z+.1,'',lerp(TUNE.act.jar,st(q,'태클'))*2);return say('하드 태클 성공')}

 if(q.lunge-time<.03){q.lunging=false;
  // 공이 뻗은 방향의 옆이나 뒤에 있으면 역동작에 걸린다
  const wrong=Math.abs(wrap(ang(q,b.x,b.y)-q.h))>.9,cost=(wrong?1.1:.6)*(1.3-val('밸런스',q)/12);
  q.stun=time+cost;q.tackle=time+cost+.3;q.bal=Math.max(0,(q.bal??1)-(wrong?.6:.3));q.vx*=.4;q.vy*=.4;
  say(wrong?'역동작! 중심이 무너졌습니다':'하드 태클 실패')}
}
function react(by){
 const sp=Math.hypot(b.vx,b.vy);if(sp<TUNE.block.minSpeed)return;const ux=b.vx/sp,uy=b.vy/sp;
 for(const q of field(-by.team)){
  const s=(q.x-b.x)*ux+(q.y-b.y)*uy,off=(q.x-b.x)*-uy+(q.y-b.y)*ux,T=s/sp,delay=val('반응속도',q)*TUNE.block.delay;
  if(s<TUNE.block.near||T<delay||q.stun>time||q.slide>time||Math.abs(off)>val('블로킹',q)+val('속도',q)*TUNE.block.drift*(T-delay)*val('적극성',q))continue;
  const z=b.z+b.vz*T-W.g*T*T/2,side=off>0?1:-1,nx=uy*side,ny=-ux*side;
  q.h=Math.atan2(-uy,-ux);
  const lf=nx*-Math.sin(q.h)+ny*Math.cos(q.h);
  q.block={at:time+delay,until:time+T+TUNE.block.after,type:z<TUNE.block.legZ?'leg':z<TUNE.block.bodyZ?'body':'jump',side:lf>0?1:-1,nx,ny};
 }
}
function request(passer,drive){
 if(passer.wind)return;
 const tx=ctl.x+ctl.vx*TUNE.pass.lead,ty=ctl.y+ctl.vy*TUNE.pass.lead,d=Math.hypot(tx-b.x,ty-b.y);
 passer.wind={t0:time,dur:TUNE.pass.reqDur,name:'패스 요청',o:{s:[1,0,0,0,0,0],v:Math.min((d*TUNE.pass.dist+TUNE.pass.base)*(drive?TUNE.pass.request:1),val('슛파워',passer)),a:ang(b,tx,ty),e:d<TUNE.pass.short?'짧은패스':'긴패스'}};
}
function act(k,z,q){
 const mt=bestMate(ctl);
 if(k=='s'&&!dead&&((holder&&holder!=ctl&&holder.team==ctl.team)||(last==mt&&dist(mt,b)<4&&dist(ctl,b)>reach(ctl))))return request(holder??mt,z||keys.z);
 if(dead&&(!['s','w','a'].includes(k)||dead.taker.team<0))return;
 z=z||keys.z;q=q||keys.q;p=ctl;
 if(owner()?.team<0){
  if(k=='s'){if(typeof live!='undefined'&&live&&C?.mode==='career')return;ctl=field(1).filter(q=>q!=ctl).sort((a,c)=>dist(a,b)-dist(c,b))[0];return say('선수 전환')}
  if(k=='a'){ctl.slide=time+TUNE.slide.time;ctl.stun=time+TUNE.slide.down;ctl.slideBall=false;const s=val('슬라이딩');ctl.vx=Math.cos(ctl.h)*s;ctl.vy=Math.sin(ctl.h)*s;return say('슬라이딩 태클')}
  if(k=='d')return tackle(false);
  return;
 }
 if(k=='s')z?pass('드라이브 땅볼 패스',TUNE.pass.drive):pass('패스',{});
 if(k=='w'){if(z&&q)pass('드라이브 공중 패스',TUNE.pass.driveAir);else if(q)pass('공중 스루패스',TUNE.pass.air);else if(z){const D=TUNE.pass.driveThrough;pass('드라이브 스루패스',{...D,lead:lerp(D.lead,blend(ctl,'through'))})}else pass('스루패스',TUNE.pass.through)}
 if(k=='a')pass('롱패스',TUNE.pass.long);
 if(k=='d'){if(q)shot('칩슛',TUNE.shot.chip);else if(z)shot('감아차기',TUNE.shot.curl);else shot('슛',TUNE.shot.plain)}
 if(k=='dd'){if(z)shot('땅볼 감아차기',TUNE.shot.lowCurl);else shot('땅볼 슛',TUNE.shot.low)}
 if(k=='f')return skill(ctl);
}
;
// ===== duel =====
// 경합: 부딪힘, 넘어짐, 몸싸움, 게다리 수비, 압박, 넛맥
const strength=q=>(q===holder&&(trait(q,'철벽 체구')||trait(q,'포스트 플레이'))?1.2:1)*val('몸싸움',q)*wr(q)*(q.crab?TUNE.crab.power:1)*(q==ctl&&keys.c?1.5:1);
function fall(q,dx,dy,soft=1){ // soft<1: 스스로 몸을 날린 착지 (짧게 눕고 다치지 않는다)
 if(q.gk||q.fall>time)return;
 const d=TUNE.fall.time*(1.5-(q.stat??stat).밸런스/100)*wr(q)**-.3*soft,l=Math.hypot(dx,dy)||1;
 q.fall=q.stun=time+d;q.fallDur=d;q.fallX=dx/l;q.fallY=dy/l;q.bal=TUNE.fall.getUp;q.fallMotion=pickMotion(q,'fall',motionContext(q,dx,dy));q.react=null;q.wind=null;q.lunging=false;q.lunge=q.slide=0;
 if(holder==q)holder=null;sfx.thud(.8*soft);if(soft===1){hurt(q,.6);shake=Math.max(shake,5)}
}
// q가 o를 (nx,ny) 방향으로 들이받는다
function jolt(q,o,nx,ny,force){
 const k=strength(q)/(strength(q)+strength(o));
 o.bal=Math.max(0,(o.bal??1)-force*k*2);o.vx+=nx*force*k*4;o.vy+=ny*force*k*4;
 if(o.bal<TUNE.fall.bal)fall(o,nx,ny);else if(force*k>.08)stagger(o,nx,ny);
}
function collide(a,c,nx,ny){
 const B=TUNE.bump,closing=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny,near=dist(a,b)<2||dist(c,b)<2;
 if(near){a.jostle=c.jostle=time+.15;a.jx=nx;a.jy=ny;c.jx=-nx;c.jy=-ny}
 if(closing>B.speed&&!(a.hit>time)&&!(c.hit>time)){a.hit=c.hit=time+B.cd;const f=(closing-B.speed)*B.impact+B.impact;jolt(a,c,nx,ny,f);jolt(c,a,-nx,-ny,f);sfx.thud(.35)}
}
function shoulder(){
 if(dead)return;
 // 잡고 버티는 중에는 C를 연타해 힘을 보탠다
 const k=ctl.clinch;if(k){k.boost+=ctl===k.a?.12:-.12;return}
 const o=foe,d=dist(ctl,o);if(d>TUNE.bump.reach||ctl.stun>time||ctl.hit>time)return;
 ctl.hit=time+TUNE.bump.cd;const nx=(o.x-ctl.x)/d,ny=(o.y-ctl.y)/d;
 ctl.jostle=o.jostle=time+.35;ctl.jx=nx;ctl.jy=ny;o.jx=-nx;o.jy=-ny;
 o.vx+=nx*TUNE.bump.push*strength(ctl)/(strength(ctl)+strength(o));o.vy+=ny*TUNE.bump.push*strength(ctl)/(strength(ctl)+strength(o));
 jolt(ctl,o,nx,ny,TUNE.bump.press);sfx.thud(.5);hurt(o,.25);say('어깨 몸싸움');
}
// a 방향으로 치면: 공 길, 다리 사이를 지나게 되는 수비수(man), 내가 공을 따라잡는 지점(meet)
function knockLook(q,a,push){
 const v=Math.hypot(q.vx,q.vy)+push,vel={vx:Math.cos(a)*v,vy:Math.sin(a)*v},pts=ballPath(vel),until=ai(q,'nutGhost');
 const onLegs=o=>pts.some((c,i)=>{if(!i||c.t>until)return false;const s=pts[i-1],ux=c.x-s.x,uy=c.y-s.y,k=Math.max(0,Math.min(1,((o.x-s.x)*ux+(o.y-s.y)*uy)/(ux*ux+uy*uy||1)));return Math.hypot(o.x-s.x-ux*k,o.y-s.y-uy*k)<.35*girth(o)+W.r});
 return{vel,pts,man:field(-q.team).filter(onLegs).sort((c,d)=>dist(q,c)-dist(q,d))[0],// 손만 닿는 게 아니라 몸이 공까지 따라붙는 지점
  meet:pts.find(c=>c.t>=val('반응속도',q)&&reachTime(q,c)+reach(q)/val('속도',q)<=c.t)}}
// 치고 달리기 터치. 수비수를 지나는 길이면 스탯 대결로 다리 사이 통과를 정한다(통과해도 수비수 몸은 굳지 않는다)
function nutKick(q,a,push){
 const{vel,man,meet}=knockLook(q,a,push),through=!!man&&rnd()<clean(versus(q,'dribble',man,'contain'));
 b.vx=vel.vx;b.vy=vel.vy;b.wz=0;last=q;holder=null;q.nut=time+ai(q,'nutCd');q.knock=time+(meet?.t??ai(q,'nutCd'));q.touch=q.knock; // 따라붙기 전에는 다시 건드리지 않는다
 if(through){b.ghost=time+ai(q,'nutGhost');b.beaten={man,until:b.ghost}}
 if(man)q.round={man,side:wrap(ang(q,man.x,man.y)-a)>0?-1:1,until:time+ai(q,'nutGhost')};
 if(through)shout(q,'넛맥');
 return{through,meet}}
function nutmeg(){
 if(dead||ctl.stun>time||ctl.nut>time||dist(ctl,b)>reach(ctl)||b.z>.6)return;
 const a=input.x||input.y?Math.atan2(input.y,input.x):ctl.h,v=Math.hypot(ctl.vx,ctl.vy)+ai(ctl,'nutBurst'),{through}=nutKick(ctl,a,ai(ctl,keys.e?'nutFar':'nutPush')); // 달리기(E)를 누르면 길게
 ctl.h=a;ctl.vx=Math.cos(a)*v;ctl.vy=Math.sin(a)*v;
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
;
// ===== input =====
// 키보드 커맨드
addEventListener('keydown',()=>audio??=new AudioContext(),{capture:true});addEventListener('pointerdown',()=>audio??=new AudioContext(),{capture:true});
const TKEY={'1':'수비','2':'균형','3':'공격'};
const code=e=>e.code.replace('Key','').toLowerCase();
// 누르고 있으면 게이지가 차고, 떼면 나간다
let charge=null,power=null,swipe=null; // swipe: 터치 긋기 {pow,loft,a,chord,side}
const gauge=()=>charge?charge.sw?charge.sw.pow:Math.min(1,(performance.now()-charge.t0)/1000/W.charge):null;
function fire(c){power=c.power;swipe=c.sw;act(c.k,c.z,c.q);power=swipe=null}
onkeydown=e=>{const k=code(e);if(k.startsWith('arrow')||k=='space'){e.preventDefault();document.activeElement?.blur?.()}if(e.repeat)return;keys[k]=1;
 if(paused||spectating)return;
 if(k=='space')return tackle(true);
 const n=k.replace('digit','');if(TKEY[n]){coach.tactic[0]=TKEY[n];return say('감독 지시: '+TKEY[n])}
 if(k=='q'){bestMate(ctl).run=time+2.5;say('침투 요청')}
 if(k=='f')return act('f');
 if(k=='x'&&keys.z)return nutmeg();
 if(k=='c'&&holder!=ctl)return shoulder();
 if(!['s','w','a','d'].includes(k))return;
 const o=owner();if(o&&o.team<0)return act(k); // 수비는 누르는 즉시
 if(charge&&charge.key=='a'&&k=='s'){charge=null;ctl.swing=TUNE.feint.swing;foe.stun=time+TUNE.feint.stun;return say('패스 페인팅')}
 let kk=k,z=keys.z,q=keys.q;
 if(pend){clearTimeout(pend.id);if(k==pend.key&&(k=='d'||k=='a')){kk=k+k;z=z||pend.z;q=q||pend.q}else fire(pend);pend=null}
 charge={k:kk,key:k,t0:performance.now(),z,q}};
onkeyup=e=>{const k=code(e);if(k=='space')e.preventDefault?.();keys[k]=0;
 if(!charge||charge.key!=k)return;const c={...charge,power:gauge()};charge=null;
 if(!c.sw&&(c.k=='d'||(c.k=='a'&&wideZone(ctl))))pend={...c,id:setTimeout(()=>{pend=null;fire(c)},150)};else fire(c)};
onblur=()=>{keys={};charge=null};
$('panel').insertAdjacentHTML('afterbegin','<p>방향키 이동 · E 달리기(방향키 없이 E: 멈춤) · C 몸싸움 · Z+방향 드래그 · Z+X 넛맥<br>수비 중 D 누르고 있기: 압박 · C 누르고 있기: 게다리 수비<br>공격: S 패스, W 스루, QW 공중 스루, A 롱패스, ZS 드라이브 땅볼, ZW 드라이브 스루, ZQW 드라이브 공중, AS 페인팅<br>슛: D, ZD 감아차기, DD 땅볼, ZDD 땅볼 감아차기, QD 칩슛<br>F 개인기 · Q 침투 요청<br>수비: S 선수 전환, D 짧은 태클, Space 하드 태클, A 슬라이딩<br>동료가 공을 가지면 S: 패스 요청<br>S W A D는 길게 누를수록 세게. 너무 채우면 부정확</p>');
;
// ===== arcade =====
// 아케이드 몸싸움: 돌진(V), 바디블록(B 누르기), 바디태클(G). 결과는 질량·속도·능력치로 정해진다
TUNE.arcade={
 dash:{wind:.14,time:.42,speed:[6,11],cd:1.6},
 tackle:{wind:.08,time:.28,speed:[7,10],cd:2,miss:.8},
 brace:{power:[1.3,2.4],move:.3},
 result:{fly:.66,down:.54,push:.4}, // 충격 비율 경계
 knock:{speed:9,lift:4.5,drag:3,chain:3.5,reach:.95,wall:5.5},
 ai:{range:3.8,cd:2.5}
};
const A=TUNE.arcade,lerp=([lo,hi],v)=>lo+(hi-lo)*v,st=(q,k)=>(q.stat??stat)[k]/100;
const mass=q=>(q.wt??74)/74,speedOf=q=>Math.hypot(q.vx+(q.kx??0),q.vy+(q.ky??0));
const bracing=q=>q.brace>time;
// 미는 힘과 버티는 힘
const attack=(q,v,kind)=>mass(q)*(2+v)*(.5+st(q,'몸싸움'))*(kind=='tackle'?1.25:1)*(.8+.4*st(q,'적극성'));
const guard=(q,v)=>mass(q)*(6+v*.4)*(.4+st(q,'몸싸움')*.6+st(q,'밸런스')*.6)*(.4+.6*(q.bal??1))*hr(q)**-.6*(bracing(q)?lerp(A.brace.power,st(q,'블로킹')):1);
let fx=[];
// ===== 열기·피버 =====
TUNE.hype={need:100,fever:8,window:4,step:.25,max:3,hit:20,move:8,goal:45,cd:.45,power:1.15,slow:.3,slowMs:1300};
const hy={v:{},end:{},combo:0,last:0,team:0,slow:0,text:'',until:0};
const feverOn=q=>(hy.end[q.team]??0)>time;
const flashText=(text,ms=1100)=>{hy.text=text;hy.until=performance.now()+ms};
function hypeReset(){Object.assign(hy,{v:{},end:{},combo:0,last:0,team:0,slow:0,until:0})}
function hype(t,pts){const H=TUNE.hype;
 hy.combo=t==hy.team&&time-hy.last<H.window?hy.combo+1:1;hy.team=t;hy.last=time;
 if(!((hy.end[t]??0)>time)){hy.v[t]=(hy.v[t]??0)+pts*Math.min(H.max,1+(hy.combo-1)*H.step);
  if(hy.v[t]>=H.need){hy.v[t]=0;hy.end[t]=time+H.fever;flashText(t>0?'우리 팀 피버!':'상대 피버!');snd(520,.3,.6)}}
}
function hypeGoal(t){const x=t*W.L;
 hype(t,TUNE.hype.goal);flashText(t>0?'골!!':'실점…',1600);hy.slow=performance.now()+TUNE.hype.slowMs;
 for(const y of[-W.goalW,0,W.goalW])burst(x,y,1.5,'',1);
}
// 피버 UI: 양 옆 끝 세로 중앙(왼쪽 우리, 오른쪽 상대). 피버 중에는 그쪽 화면 가장자리가 빛난다
function drawHype(){const H=TUNE.hype,now=performance.now(),calm=reducedMotion.matches,beat=calm?1:.5+.5*Math.sin(now/110);g.save();g.textBaseline='middle';
 const put=(s,x,y,size,col,al='center')=>{g.font=`${size}px 'Do Hyeon',sans-serif`;g.textAlign=al;g.lineWidth=Math.max(4,size/8);g.strokeStyle='#0f1b33';g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y)};
 const bw=Math.max(16,Math.min(26,vw*.022)),pad=$('pad'),box=pad&&!pad.hidden?pad.getBoundingClientRect():null;
 for(const [t,col,side] of[[1,'#ffb100',-1],[-1,'#ff4d6d',1]]){
  const on=(hy.end[t]??0)>time,k=Math.max(0,Math.min(1,on?(hy.end[t]-time)/H.fever:(hy.v[t]??0)/H.need)),x=side<0?12:vw-12-bw,mid=x+bw/2;
  let bh=Math.min(300,vh*.36),y=(vh-bh)/2;
  // 버튼 패드가 같은 쪽을 가리면 그 위로 올린다
  if(box?.height&&box.left<x+bw&&box.right>x&&box.top<y+bh+30){y=Math.max(70,box.top-bh-34);bh=Math.max(60,Math.min(bh,box.top-34-y))}
  if(on){
   const edge=side<0?0:vw,w=vw*.2,glow=g.createLinearGradient(edge,0,edge-side*w,0);glow.addColorStop(0,col+(beat>.5?'b0':'80'));glow.addColorStop(1,col+'00');
   g.fillStyle=glow;g.fillRect(side<0?0:vw-w,0,w,vh);
   g.strokeStyle=col;g.lineWidth=6+6*beat;g.strokeRect(0,0,vw,vh)}
  g.save();if(on){g.shadowColor=col;g.shadowBlur=14+18*beat}
  g.fillStyle='#0f1b33dd';g.fillRect(x-4,y-4,bw+8,bh+8);g.restore();
  g.fillStyle=on&&!calm&&now%240<120?'#fff':col;g.fillRect(x,y+bh*(1-k),bw,bh*k);
  if(on&&!calm){g.fillStyle='#ffffff88';for(let s=(now/6)%28;s<bh*k;s+=28)g.fillRect(x,y+bh-s,bw,6)} // 위로 흐르는 줄무늬
  g.strokeStyle=on?'#fff':col;g.lineWidth=2;g.strokeRect(x-4,y-4,bw+8,bh+8);
  const tx=side<0?6:vw-6,al=side<0?'left':'right';
  put(on?'FEVER!':t>0?'우리':'상대',tx,y-20,on?24+4*beat:16,on?col:'#fff',al);
  if(on)put(`${Math.ceil(hy.end[t]-time)}초`,tx,y+bh+22,22,'#fff',al);}
 if(now<hy.until)put(hy.text,vw/2,vh*.34,Math.min(64,vw*.09),'#fff');
 g.restore();
}
function burst(x,y,z,word,power){
 for(let i=0;i<8+power*10;i++){const a=Math.random()*6.28,s=2+Math.random()*5*power;fx.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:Math.random()*5,t:time,life:.5})}
 fx.push({x,y,z,ring:power,t:time,life:.35});if(word)fx.push({x,y,z:z+1.2,word,t:time,life:.8});
 freeze=Math.max(freeze,.03+.07*power);shake=Math.max(shake,5+12*power);sfx.thud(power);
}
function knock(o,nx,ny,power,air){
 o.kx=nx*A.knock.speed*power;o.ky=ny*A.knock.speed*power;o.brace=0;o.dash=null;
 if(air){o.z=.01;o.vz=A.knock.lift*power}
 o.jolt={x:o.kx*.6,y:o.ky*.6};hurt(o,Math.min(1,power));
}
function impact(q,o,nx,ny){
 const v=Math.max(0,(q.vx+(q.kx??0)-o.vx-(o.kx??0))*nx+(q.vy+(q.ky??0)-o.vy-(o.ky??0))*ny),kind=q.dash?.kind;
 const a=attack(q,v,kind)*(q.dash?.force??1),r=a/(a+guard(o,speedOf(o))),R=A.result,x=(q.x+o.x)/2,y=(q.y+o.y)/2;
 if(!o.gk){if(r>R.push)hype(q.team,TUNE.hype.hit*r);else hype(o.team,TUNE.hype.hit*(1-r))}
 // 골키퍼는 밀리기만 한다
 if(o.gk){knock(o,nx,ny,r*.4);return burst(x,y,1,'',.3)}
 if(r>R.fly){knock(o,nx,ny,.5+r*.6,true);fall(o,nx,ny);o.fall=o.stun=o.fall+.5;burst(x,y,1.1,'',1)}
 else if(r>R.down){knock(o,nx,ny,r*.8);fall(o,nx,ny);burst(x,y,1,'',.7)}
 else if(r>R.push){knock(o,nx,ny,r*.7);stagger(o,nx,ny);o.stun=time+.3;o.bal=Math.max(0,o.bal-r*.6);burst(x,y,1,'',.4)}
 else{ // 버텨냈다: 들이받은 쪽이 튕긴다
  knock(q,-nx,-ny,(1-r)*.7);o.jolt={x:nx*2,y:ny*2};
  if(bracing(o)){fall(q,-nx,-ny);burst(x,y,1.1,'',.8)}else{stagger(q,-nx,-ny);stagger(o,nx,ny);q.stun=time+.45;q.bal=Math.max(0,q.bal-.3);burst(x,y,1,'',.5)}return}
 q.kx=nx*v*.2;q.ky=ny*v*.2;
}
function startDash(q,kind){
 const K=A[kind];if(paused||q.gk||q.stun>time||q.fall>time||q.cool>time||q.dash||q.slide>time)return false;
 q.cool=time+K.cd*(feverOn(q)?TUNE.hype.cd:1);q.dash={kind,go:time+K.wind,end:time+K.wind+K.time,hit:new Set()};q.stun=q.dash.end;q.wind=null;if(!feverOn(q))q.sta=Math.max(0,(q.sta??1)-.04);
 snd(kind=='dash'?220:300,.12,.3);return true;
}
function arcadeStep(dt){
 for(const q of players){
  q.kx??=0;q.ky??=0;
  const d=q.dash;
  if(d){
   const K=A[d.kind];
   if(time<d.go){q.vx*=.9;q.vy*=.9}
   else if(time<d.end){
    const s=lerp(K.speed,(st(q,'속도')+st(q,'가속도'))/2)*mass(q)**-.2*(d.mul??1);q.kx=Math.cos(q.h)*s;q.ky=Math.sin(q.h)*s;q.vx=q.vy=0;
    if(d.kind=='tackle')q.z=(d.lift??.35)*Math.sin((time-d.go)/(d.end-d.go)*Math.PI);
    for(const o of field(-q.team).concat(players.filter(k=>k.gk&&k.team!=q.team)))if(!d.hit.has(o)&&!(o.fall>time)&&dist(q,o)<A.knock.reach){
     d.hit.add(o);const l=dist(q,o)||1;impact(q,o,(o.x-q.x)/l,(o.y-q.y)/l);
     if(holder==o&&o.fall>time){b.vx=Math.cos(q.h)*4;b.vy=Math.sin(q.h)*4;b.vz=2;holder=null;last=q}
    }
    if(d.kind=='dash'&&Math.random()<.4)fx.push({x:q.x,y:q.y,z:.1,vx:-q.kx*.2,vy:-q.ky*.2,vz:1,t:time,life:.3});
   }else{q.z=0;if(d.kind=='tackle'&&!d.hit.size){fall(q,Math.cos(q.h),Math.sin(q.h));q.fall=q.stun=time+K.miss*(1.4-st(q,'밸런스'))}q.kx*=.3;q.ky*=.3;q.dash=null}
  }
  if(q.z>0&&!q.dash){q.vz-=W.g*dt;q.z=Math.max(0,q.z+q.vz*dt);if(!q.z)burst(q.x,q.y,.1,'',.35)}
  const sp=Math.hypot(q.kx,q.ky);
  if(sp>.05){
   q.x+=q.kx*dt;q.y+=q.ky*dt;
   const n=inside(q,.4);
   if(n){const vn=q.kx*n[0]+q.ky*n[1];if(vn>0){q.kx-=1.7*vn*n[0];q.ky-=1.7*vn*n[1];if(vn>A.knock.wall){fall(q,-n[0],-n[1]);burst(q.x+n[0]*.4,q.y+n[1]*.4,1,'',.7)}else if(vn>2)stagger(q,-n[0],-n[1]);}}
   // 날아가는 선수가 다른 선수를 덮친다 (연쇄 충돌)
   if(!q.dash&&sp>A.knock.chain)for(const o of players)if(o!=q&&!o.gk&&dist(q,o)<.85&&!(o.chain>time)){
    q.chain=o.chain=time+.5;const l=dist(q,o)||1,nx=(o.x-q.x)/l,ny=(o.y-q.y)/l,share=mass(q)/(mass(q)+mass(o))*(bracing(o)?.4:1);
    knock(o,nx,ny,sp*share/A.knock.speed*1.4);if(share>.45){fall(o,nx,ny);burst(o.x,o.y,1,'',.8)}q.kx*=1-share;q.ky*=1-share}
   if(!q.dash){const k=Math.exp(-A.knock.drag*(q.z>0?.3:1)*dt);q.kx*=k;q.ky*=k}
  }
  if(q==ctl&&!spectating&&keys.b&&!(q.stun>time)&&!q.dash){q.brace=time+.1}
  if(bracing(q)){q.vx*=1-(1-A.brace.move)*dt*8;q.vy*=1-(1-A.brace.move)*dt*8;q.h=ang(q,b.x,b.y)}
 }
}
// AI: 이길 수 있는 상대에게 돌진하고, 날아오는 돌진은 막아선다
function aiArcade(q){
 if(q.gk||q.stun>time||q.fall>time)return;
 const threat=field(-q.team).find(o=>o.dash&&dist(o,q)<3.5&&Math.abs(wrap(ang(o,q.x,q.y)-o.h))<.5);
 if(threat){q.seen??=time+val('반응속도',q)*.4;if(time>q.seen){if(rnd()<clean(blend(q,'brace')))q.brace=time+.3;q.seen=time+val('반응속도',q)}return}
 q.seen=null;
 const h=holder;if(!h||h.team==q.team||h.gk||q.aiCool>time)return;
 const d=dist(q,h);if(d>A.ai.range||d<TUNE.move.body||Math.abs(wrap(ang(q,h.x,h.y)-q.h))>.15+blend(q,'read')*.3)return;
 const eager=blend(q,'aggression')*(1+persona(q).R.press*.4),odds=attack(q,6,'dash')/(attack(q,6,'dash')+guard(h,speedOf(h)));
 if(rnd()<odds*eager){q.aiCool=time+A.ai.cd*(1.5-blend(q,'aggression'));launch(q,d<lerp(A.tackle.speed,blend(q,'burst'))*A.tackle.time?'tackle':'dash')}
 else q.aiCool=time+val('반응속도',q);
}
{function botAct(q){botMove(q);aiArcade(q)}
 
 function resetArcade(t){fx=[];for(const q of players)Object.assign(q,{kx:0,ky:0,z:0,vz:0,dash:null,chg:null,brace:0,cool:0,rig:null,cutTurn:null})}
 const key0=onkeydown;onkeydown=e=>{const k=code(e);
  if(['v','b','g'].includes(k)){if(!e.repeat&&!paused&&!spectating){keys[k]=1;if(k=='v')launch(ctl,'dash');if(k=='g')launch(ctl,'tackle')}return}key0(e)};
 function drawFx(){fx=fx.filter(e=>time-e.t<e.life&&time>=e.t);
  for(const e of fx){const age=time-e.t,k=age/e.life;
   if(e.ring){line(ring(e.x,e.y,e.z,.3+k*2*e.ring),`rgba(255,255,255,${1-k})`,6*(1-k)+1,true);continue}
   if(e.word){const c=cam([e.x,e.y,e.z+k*.6]);if(c[2]<.5)continue;const [x,y]=scr(c);g.font=`${26+8*Math.max(0,1-k*5)}px 'Do Hyeon',sans-serif`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#0f1b33';g.strokeText(e.word,x,y);g.fillStyle='#ffb100';g.fillText(e.word,x,y);continue}
   if(e.star){drawStar(e,age,k);continue}
   dotAt([e.x+e.vx*age,e.y+e.vy*age,Math.max(.03,e.z+e.vz*age-4.9*age*age)],.07*(1-k),'#fff')}
  drawHype()}}
;
// ===== rig =====
// 관절 캐릭터: 목표 자세를 스프링으로 따라가고, 충격을 받으면 출렁이며, 넘어지면 중력에 맡긴다
const BONES=[['hip','chest'],['chest','head'],...[1,-1].flatMap(s=>[['chest','sh'+s],['sh'+s,'el'+s],['el'+s,'ha'+s],['hip','kn'+s],['kn'+s,'ft'+s]])];
const RIG={k:420,damp:30,loose:18,looseDamp:3,fallG:14};
// 걸음과 중심. 범위는 [최소, 최대]
TUNE.gait={
 stride:[.34,.8],   // 디딤발이 버티는 거리 (천천히, 전력)
 duty:[.6,.36],     // 한 주기 중 발이 땅에 있는 비율 (걷기, 전력)
 quick:[1.15,.88],  // 민첩이 높을수록 잔걸음
 top:6,             // 전력 보폭이 되는 속도
 side:.5,           // 옆걸음에서 줄이는 보폭
 back:.25,          // 뒷걸음에서 줄이는 보폭
 lift:[.05,.26],    // 발 드는 높이
 lean:.022,         // 가속도 1당 쏠림
 leanMax:.28,
 settle:[6,14],     // 밸런스가 높을수록 쏠림을 빨리 잡는다
 leg:.68            // 다리 길이 (무릎 꺾임 계산)
};
function gaitOf(q){
 const G=TUNE.gait,sp=Math.hypot(q.vx,q.vy),run=Math.min(1,sp/G.top),c=Math.cos(q.h),n=Math.sin(q.h);
 const uf=sp?(q.vx*c+q.vy*n)/sp:1,ul=sp?(q.vy*c-q.vx*n)/sp:0;
 const stride=lerp(G.stride,run)*hr(q)*lerp(G.quick,st(q,'민첩'))*(1-Math.abs(ul)*G.side)*(1-Math.max(0,-uf)*G.back);
 return{sp,run,uf,ul,stride,duty:lerp(G.duty,run)}}
// 발 하나: 디딜 때는 몸이 간 만큼 뒤로 밀려 땅에 붙어 있고, 뗄 때는 들어서 앞으로 옮긴다
function footAt(ph,{stride,duty}){
 const u=((ph%1)+1)%1;if(u<duty)return{at:stride*(.5-u/duty),up:0};
 const k=(u-duty)/(1-duty);return{at:stride*(k*k*(3-2*k)-.5),up:Math.sin(k*Math.PI)}}
// 엉덩이와 발 위치로 무릎을 앞으로 꺾는다
function kneeAt(h,f){
 const v=f.map((x,i)=>x-h[i]),d=Math.hypot(...v)||1,u=v.map(x=>x/d),out=[1-u[0]*u[0],-u[0]*u[1],-u[0]*u[2]],l=Math.hypot(...out)||1;
 const bend=Math.sqrt(Math.max(0,(TUNE.gait.leg/2)**2-(d/2)**2));
 return h.map((x,i)=>x+v[i]/2+out[i]/l*bend)}
// 자세: 기본 → 다이빙 → 몸싸움 → 채 겨누기 → 긴 채 → 기술
function pose3(q){return poseReact(q,poseMove(q,poseLow(q,poseAim(q,poseContact(q,poseDive(q,poseBase(q)))))))}
function poseBase(q){ // [앞, 왼쪽, 높이]
 const P={},d=q.dash,go=d&&time>=d.go,W_=gaitOf(q),{sp,run,uf,ul}=W_,ph=q.gait??0,move=unit01(sp/.6);
 let lean=.06+run*.22*uf,hip=.72,wide=.15+Math.abs(ul)*.07*move,arm=0;
 if(q.brace>time||q.crab){hip=.55;wide=.42;lean=.2;arm=1}
 if(d&&!go){hip=.55;lean=-.15}
 if(go){hip=.62;lean=.6}
 // 출발·정지·회전 때의 쏠림
 const G=TUNE.gait,c=Math.cos(q.h),n=Math.sin(q.h),ax=q.ax??0,ay=q.ay??0,lim=v=>Math.max(-G.leanMax,Math.min(G.leanMax,v*G.lean));
 const tip=lim(ax*c+ay*n),roll=lim(ay*c-ax*n);lean+=tip;
 hip+=.025*run*Math.cos(ph*Math.PI*4)*move-Math.abs(tip)*.25;
 P.hip=[0,0,hip];P.chest=[lean,roll,hip+.55-Math.abs(lean)*.25];P.head=[lean*1.5,roll*1.4,hip+.95-Math.abs(lean)*.45];
 const heavy=wr(q)/hr(q),lift=lerp(G.lift,run)*move;
 for(const s of[1,-1]){
  const f=footAt(ph+(s>0?0:.5),W_),at=f.at*move,sw=at*uf;
  P['ft'+s]=[at*uf,s*wide*1.1*heavy+at*ul/girth(q),.1+f.up*lift];
  P['kn'+s]=kneeAt([0,s*wide,hip],P['ft'+s]);
  P['sh'+s]=[lean,s*.34,hip+.52-lean*.25];
  P['sh'+s][1]+=roll;
  P['el'+s]=arm?[.15,s*.7,.95]:go?[s==q.hd?.5:.25,s*.3,.95]:[lean*.5-sw*.45,s*.48+roll*.6,hip+.2];
  P['ha'+s]=arm?[.35,s*.9,.8]:go?[s==q.hd?.85:.55,s*.18,.95]:[.15+lean*.4-sw*.8,s*.46+roll*.5,hip-.05+run*.12];
 }
 if(q.slide>time||(go&&d.kind=='tackle'))for(const n in P){const [f,l,z]=P[n];P[n]=[z*-.9+f+.4,l,.2+f*.2+(n.startsWith('ft')?0:.1)]}
 if(q.slide>time)for(const s of[1,-1])P['ft'+s]=[1.15,s*.2,.12];
 if(q.lunge>time){P.ft1=[.8,.2,.1];P['ft-1']=[-.9,-.25,.1];P.chest=[.6,0,.95];P.head=[.85,0,1.3]}
 tackleArm(q,P);
 const bl=q.block&&time>q.block.at&&time<q.block.until?q.block:null;
 if(bl){if(bl.type=='leg'){P['ft'+bl.side]=[0,bl.side*.9,.14]}else for(const s of[1,-1])P['ha'+s]=[.2,s*.95,bl.type=='jump'?1.95:1]}
 if(q.wind){const k=Math.min(1,(time-q.wind.t0)/q.wind.dur);P['ha'+q.hd]=[k<.65?-.5:.6,q.hd*.6,.75]}
 return P;
}
function simulate(q){
 const dt=Math.min(.05,Math.max(0,time-(q.rigT??time))),down=q.fall>time,rising=down&&q.fall-time<(q.fallDur??1)*.4;
 q.rigT=time;
 // 걸음 위상은 이동 거리로, 쏠림은 속도 변화로 구한다
 const g_=gaitOf(q);q.gait=((q.gait??q.slot*.23)+g_.sp*dt*g_.duty/g_.stride)%1;
 if(dt>0){const k=Math.min(1,lerp(TUNE.gait.settle,st(q,'밸런스'))/wr(q)*dt);
  for(const [a,v] of[['ax','vx'],['ay','vy']]){const raw=Math.max(-20,Math.min(20,(q[v]-(q['p'+v]??q[v]))/dt));q[a]=(q[a]??0)+(raw-(q[a]??0))*k;q['p'+v]=q[v]}}
 // 서서 움직일 때만 발을 목표 위치에 고정한다
 const planted=!down&&!(q.slide>time||q.lunge>time||q.dash||q.chg!=null||q.wr||q.anim&&time-q.anim.t0<.65||q.block&&time<q.block.until||q.volleyT>time||q.trapT>time||q.dive>time||q.jostle>time||q.clinch||q.z>0);
 const bv=down&&!rising?[0,0,0]:[q.vx+(q.kx??0),q.vy+(q.ky??0),0];
 const c=Math.cos(q.h),n=Math.sin(q.h),hs=hr(q),gw=girth(q),lift=q.z??0,P=rising?poseRise(q,pose3(q)):pose3(q),T={};
 for(const k in P){const [f,l,z]=P[k];
  if(down&&!rising){const[along,across,h]=MOTIONS.fall[q.fallMotion??'대자'].at(1-(q.fall-time)/(q.fallDur??1),f,l,z,k);T[k]=[q.x+q.fallX*along-q.fallY*across,q.y+q.fallY*along+q.fallX*across,h+lift]}
  else T[k]=[q.x+c*f-n*l*gw,q.y+n*f+c*l*gw,z*hs+lift]}
 if(time-(q.bladeT??-9)<.1&&!(q.fall>time)&&!(q.swing>0)&&!q.path&&!(q.tk&&time<q.tk.end)){
  // 채 끝이 채 위치에 닿도록 손을 두고, 팔이 모자라면 상체를 숙인다
  const len=batOf(q).len*hs,sh=T['sh'+q.hd],to=[q.blade[0],q.blade[1],.07+(q.lift??0)+(q.z??0)];
  let v=to.map((a,i)=>a-sh[i]),l=Math.hypot(...v)||1;const short=Math.min(lerp(TUNE.stick.bend,st(q,'밸런스'))*hs,Math.max(0,l-len-.68*hs));
  if(short){const d=v.map(a=>a/l*short);for(const[k,w]of[['chest',.7],['head',.9],['sh1',1],['sh-1',.7]])if(T[k])T[k]=T[k].map((a,i)=>a+d[i]*w);
   v=to.map((a,i)=>a-T['sh'+q.hd][i]);l=Math.hypot(...v)||1}
  const s_=T['sh'+q.hd],r=Math.max(.2*hs,Math.min(.68*hs,l-len));
  T['ha'+q.hd]=s_.map((a,i)=>a+v[i]/l*r);T['el'+q.hd]=s_.map((a,i)=>a+v[i]/l*r*.5-(i==2?.05:0))}
 let R=q.rig;if(!R||Math.hypot(R.hip[0]-q.x,R.hip[1]-q.y)>3){R=q.rig={};q.ax=q.ay=0;for(const k in T)R[k]=[...T[k],0,0,0]}
 if(q.jolt){for(const k in R){const w=k=='head'?1.6:k=='chest'?1.2:k.startsWith('ft')?.2:1;R[k][3]+=q.jolt.x*w;R[k][4]+=q.jolt.y*w;R[k][5]+=Math.random()*2}q.jolt=null}
 const stiff=down&&!rising?RIG.loose:RIG.k,damp=down&&!rising?RIG.looseDamp:RIG.damp,steps=Math.ceil(dt/.008)||0;
 for(let s=0;s<steps;s++){const h=dt/steps;
  for(const k in R){const r=R[k];for(let i=0;i<3;i++){r[i+3]+=((T[k][i]-r[i])*stiff-(r[i+3]-bv[i])*damp-(down&&!rising&&i==2?RIG.fallG:0))*h;r[i]+=r[i+3]*h}
   if(r[2]<.08){r[2]=.08;r[5]=Math.max(0,-r[5]*.3);r[3]*=.9;r[4]*=.9}}
  for(const [a,z] of BONES){const A_=R[a],B=R[z],len=Math.hypot(...[0,1,2].map(i=>T[a][i]-T[z][i])),d=Math.hypot(B[0]-A_[0],B[1]-A_[1],B[2]-A_[2])||1,fix=(d-len)/d*.3;
   for(let i=0;i<3;i++){const m=(B[i]-A_[i])*fix;A_[i]+=m;B[i]-=m}}
 }
 if(planted)for(const k of['ft1','ft-1'])R[k]=[...T[k],bv[0],bv[1],0];
 // 채가 공에 닿는 순간은 팔이 늦게 따라오지 않게 바로 맞춘다
 if(q.fly||q.path||q.tk&&time<q.tk.end||q.lunge>time||q.slide>time||time-q.tapT<.07||q.hitPt&&(q.vs&&time<q.vs.end&&q.volleyT>time||q.volleyT>time+.3||q.trapT>time+.15))for(const key of q.fly?Object.keys(T):q.tk&&time<q.tk.end||q.lunge>time||q.slide>time?['hip','chest','head','sh1','sh-1','el'+q.hd,'ha'+q.hd]:['el'+q.hd,'ha'+q.hd])R[key].splice(0,3,...T[key]);
 return q.lit=fixArms(R,hs);
}
// 팔 길이 고정: 어떤 자세든 위팔·아래팔(과 채)이 늘어나지 않는다. 닿지 않는 손은 그 방향으로 뻗은 데까지만 간다
// 용수철 상태(R)는 건드리지 않고 그릴 좌표만 고친다
const ARM={upper:.34,lower:.3};
function fixArms(R,hs){
 const J={...R},a=ARM.upper*hs,c=ARM.lower*hs,dot_=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
 for(const s of[1,-1]){
  const sh=R['sh'+s],el=R['el'+s],ha=R['ha'+s],to=[0,1,2].map(i=>ha[i]-sh[i]),raw=Math.hypot(...to)||1e-6,u=to.map(v=>v/raw),
   d=Math.max(Math.abs(a-c)+.01,Math.min(a+c-.005,raw)),x=(a*a-c*c+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));
  // 팔꿈치는 원래 자세가 가리키던 쪽으로 굽힌다
  let o=[0,1,2].map(i=>el[i]-sh[i]);const k=dot_(o,u);o=o.map((v,i)=>v-u[i]*k);
  if(Math.hypot(...o)<1e-4)o=[u[0]*u[2],u[1]*u[2],u[2]*u[2]-1];
  const l=Math.hypot(...o)||1;
  J['el'+s]=sh.slice(0,3).map((v,i)=>v+u[i]*x+o[i]/l*h);
  J['ha'+s]=sh.slice(0,3).map((v,i)=>v+u[i]*d)}
 return J}
var drawPlayer;
// 키퍼 다이빙은 몸 전체를 눕힌다. 필드 선수가 몸을 날리면 머리부터 앞으로 뻗는다
// 자세 표(TUNE.acro)대로 허리를 축으로 돌린다. 무너진 자세는 팔다리가 허우적댄다
function poseAcro(q,P){
 const F=q.fly,A=F.style,k=Math.max(0,Math.min(1,(time-F.t0)/(F.land-F.t0))),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const in_=ease(k*2.5),spin=ease(k/.85),arc=Math.sin(Math.PI*k),side=q.hd;
 const pitch=A.pitch*(A.flip?spin:in_),roll=A.roll*side*(A.flip?1:in_),yaw=A.yaw*Math.PI*2*spin*side;
 for(const [i,s] of[[0,1],[1,-1]]){
  const t=A.feet[i],ft=[t[0]+(A.scissor?s*A.scissor*Math.sin(k*Math.PI*2):0),t[1],t[2]],now=P['ft'+s];
  P['ft'+s]=now.map((v,j)=>v+(ft[j]-v)*in_);
  P['kn'+s]=[P['ft'+s][0]*.5+(A.flip?.25:.1),s*.17,(.7+P['ft'+s][2])/2]}
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll),cy=Math.cos(yaw),sy=Math.sin(yaw);
 let n=0;
 for(const key in P){let [f,l,z]=P[key];z-=.7;
  if(F.botch&&/^(ha|el|ft)/.test(key)){const w=Math.sin(time*28+n++*2.1)*.22*in_;f+=w;l-=w*.7}
  [f,z]=[f*cp+z*sp,z*cp-f*sp];[l,z]=[l*cr+z*sr,z*cr-l*sr];[f,l]=[f*cy-l*sy,f*sy+l*cy];
  P[key]=[f,l,Math.max(.08,z+.7+A.lift*arc)]}
}
{function poseDive(q,P0){const P=P0;if(q.fly)poseAcro(q,P);if(q.dive>time){const c=Math.cos(q.h),n=Math.sin(q.h),side=(q.dir??1)*c>=0?1:-1;for(const k in P){const [f,l,z]=P[k];P[k]=[f*.3,l*.4+side*z*.9,.45+z*.35]}}return P}}
;
// ===== motion =====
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
function gaugeLaunch(q,kind,pow){
 const sp=Math.hypot(q.vx,q.vy),sta=q.sta??1;
 if(!startDash(q,kind))return false;
 if(kind!='tackle')return true;
 pow??=aiPower(q);
 const d=q.dash,run=unit01(sp/val('속도',q)),eff=pow*(.4+.6*sta),body=wr(q)/hr(q);
 d.pow=eff;d.end=d.go+A.tackle.time*lerp(M.reach,eff)*(.8+.4*run);
 d.mul=lerp(M.speed,eff);d.force=lerp(M.force,eff)*(.85+.3*run*body);
 d.lift=lerp(M.lift,run*eff)/body;
 q.stun=d.end;q.sta=Math.max(0,sta-lerp(M.cost,pow)*wr(q)/(.5+st(q,'지구력')));
 return true}
// 조작: G(바디태클)를 누르고 있으면 차징, 떼면 발동
const down0=onkeydown,up0=onkeyup;
onkeydown=e=>{if(code(e)=='g'){if(!e.repeat&&!paused&&!spectating&&!(ctl.stun>time)&&!(ctl.cool>time))ctl.chg=time;return}down0(e)};
onkeyup=e=>{if(code(e)=='g'){if(ctl.chg!=null){const p_=gaugeOf(ctl);ctl.chg=null;launch(ctl,'tackle',p_)}return}up0(e)};
// 맞붙으면 공 위치와 상관없이 서로 민다
const collide0=collide;
collide=(a,c,nx,ny)=>{collide0(a,c,nx,ny);a.jostle=c.jostle=time+.2;a.jx=nx;a.jy=ny;c.jx=-nx;c.jy=-ny};
function poseContact(q,P0){
 const P=P0,hs=hr(q),heavy=wr(q)/hs,chg=gaugeOf(q),d=q.dash;
 const run=unit01(Math.hypot(q.vx,q.vy)/val('속도',q));
 // 체형·능력: 무거우면 팔을 넓게 벌리고, 빠르면 더 숙인다
 for(const s of[1,-1]){P['el'+s][1]*=heavy;P['ha'+s][0]*=.6+st(q,'가속도')*.6}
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
 else if(q.jostle>time&&!q.clinch&&!(q.fall>time)){ // 서로 밀기: 두 손이 상대 가슴을 민다
  const o=nearestFoe(q),c=Math.cos(q.h),n=Math.sin(q.h),f=(q.jx??c)*c+(q.jy??n)*n,l=-(q.jx??c)*n+(q.jy??n)*c;
  const win=strength(q)/(strength(q)+strength(o)),len=lerp(M.arm,st(q,'몸싸움'))*hs,z=1.25*hr(o)/hs;
  const beat=Math.sin(time*lerp(M.pump,st(q,'적극성'))+q.slot*2)*.14,lean=(win-.5)*.9+.15;
  P.chest[0]+=f*lean;P.chest[1]+=l*lean;P.head[0]+=f*lean*1.2;P.head[1]+=l*lean*1.2;
  P['ft1'][0]=.3;P['ft-1'][0]=-.45*win-.15;
  if(f>=.5)contestPose(q,P,{win,t:time+q.slot,z,arm:len,at:(r,side,h)=>[f*r-l*side,l*r+f*side,h]},{win,str:st(q,'몸싸움'),agi:st(q,'민첩'),bal:st(q,'밸런스'),heavy:wr(q)/hr(q)-1});
  else for(const s of[1,-1]){
   if(f<-.5){P['el'+s]=[-.12,s*.52,z-.25];P['ha'+s]=[-.28,s*.5,z-.42];continue} // 등 뒤: 팔꿈치를 뒤로 빼고 버틴다
   if(s!==(l>0?1:-1))continue; // 옆: 상대 쪽 팔만 쓴다
   const r=len+beat*s,side=s*.24;
   P['ha'+s]=[f*r-l*side,l*r+f*side,z];
   P['el'+s]=[f*r*.45-l*s*(.5-win*.2),l*r*.45+f*s*(.5-win*.2),z-.22]}}
 return P}
function drawCtlCharge(){if(ctl.chg==null||spectating)return;
 const c=cam([ctl.x,ctl.y,2.7]);if(c[2]<.5)return;const [x,y]=scr(c),v=gaugeOf(ctl);
 g.fillStyle='#0f1b33';g.fillRect(x-32,y-6,64,10);g.fillStyle=v>.85?'#ff4d4d':'#ffb100';g.fillRect(x-30,y-4,60*v,6)}
