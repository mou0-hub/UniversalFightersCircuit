// ===== rules =====
// 키퍼, 체력, 교체, 진영 교대
let flip=1,level='보통',bench,used;
const fresh=()=>{bench={1:[...TUNE.bench[1]],'-1':[...TUNE.bench[-1]]};used={1:0,'-1':0};for(const q of players)q.sta=1};fresh();
function setLevel(v){level=v;const k=players.find(q=>q.gk&&q.team<0);k.base??=k.stat;k.stat=Object.fromEntries(Object.entries(k.base).map(([n,s])=>[n,Math.max(1,Math.min(100,s+TUNE.level[v]))]))}
function clearBall(q){const to=bestMate(q);b.wz=0;kickAI(q,to,'패스',val('슛파워',q)*ai(q,'gClear'),'긴패스',ai(q,'gLoft'))}
function keeper(q,dt){
 const G=TUNE.gk,gx=-q.team*W.L,toward=b.vx*-q.team,coming=toward>ai(q,'kComing'),T=coming?(q.x-b.x)/b.vx:9;
 if(coming)q.saw??=time;else q.saw=null;
 const hitY=b.y+b.vy*Math.max(0,T);
 if(q.dive>time){q.y=clip(q.y+q.dvy*dt,W.goalW+.3);q.vx=0;q.vy=q.dvy}
 else if(q.stun>time){q.vx=q.vy=0}
 else if(coming&&time-q.saw>val('반응속도',q)*(G.react??.6)&&T>0&&T<G.diveTime&&Math.abs(hitY-q.y)>G.stand&&Math.abs(hitY)<W.goalW+.4){
  q.dir=Math.sign(hitY-q.y);q.dive=time+G.diveTime;q.dvy=q.dir*Math.min(ai(q,'gDive'),Math.abs(hitY-q.y)/T);q.stun=q.dive+ai(q,'gRest')}
 else{
  if(!(q.think>time)){q.think=time+val('반응속도',q)*ai(q,'kThink');
   const depth=Math.min(ai(q,'kDepth'),Math.abs(b.x-gx)*ai(q,'kOut'));
   const loose=!holder&&Math.hypot(b.vx,b.vy)<ai(q,'kCatch')&&Math.abs(b.x-gx)<G.side&&Math.abs(b.y)<G.side;
   // 키퍼 구역에서 상대보다 먼저(비슷하게) 닿을 수 있는 흐른 공은 마중 나간다
   let get=null;if(!holder&&!(coming&&Math.abs(hitY)<W.goalW+.4)){const c=intercept(q);if(Math.abs(c.x-gx)<G.side&&Math.abs(c.y)<G.side&&field(-q.team).every(o=>c.t<=intercept(o).t+.35))get=[c.x,c.y]}
   q.to=get??(loose?[b.x,b.y]:[gx+q.team*depth,clip(coming?hitY:b.y*depth/(Math.abs(b.x-gx)||1),W.goalW)])}
  const max=val('민첩',q)*ai(q,'kSpeed')*dt,dx=q.to[0]-q.x,dy=q.to[1]-q.y,d=Math.hypot(dx,dy),k=d>max?max/d:1;
  q.vx=dx*k/dt;q.vy=dy*k/dt;q.x+=dx*k;q.y+=dy*k;q.h=ang(q,b.x,b.y)}
 const diving=q.dive>time,len=diving?ai(q,'gDiveLen'):0,near=Math.hypot(b.x-q.x,b.y-(q.y+Math.max(0,Math.min(len,(b.y-q.y)*(q.dir??1)))*(q.dir??1)));
 if(near<(diving?(G.diveReach??.45):ai(q,'kReach')*.6)&&b.z<(diving?G.high:ai(q,'kHigh'))){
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
function newGame(){turn(1);fresh()}
{const e=document.createElement('button');e.textContent='교체·작전';e.onclick=()=>{e.blur();if(!paused)menu('작전 타임','계속')};$('top').append(e)}
;
// ===== skills =====
// 개인기 실행
const grade=q=>q.sm??TUNE.grade[q.name]??3;
// 선수가 설정한 개인기가 있으면 그것만 쓴다
const usable=q=>{const set=q.moveSet&&Object.values(q.moveSet),l=TUNE.moves.filter(m=>m.g<=grade(q)&&(!set||set.includes(m.name)));return l.length?l:[TUNE.moves[0]]};
function kickTo(q,a,v,z){b.vx=q.vx+Math.cos(a)*v;b.vy=q.vy+Math.sin(a)*v;b.vz=z;b.wz=0;b.knuckle=0;last=q;holder=null}
function perform(q,m,side){
 if(q.skillCd>time||q.stun>time||q.wind||dist(q,b)>reach(q)||b.z>.6)return false;
 const s=m.side?side:q.hd,h=q.h,n=m.g/5,miss=(val('터치',q)*n)*TUNE.skill.loose;
 kickTo(q,h+m.ball[0]*s+(rnd()-.5)*miss,m.ball[1],m.ball[2]);
 q.vx+=Math.cos(h+m.body[0]*s)*m.body[1];q.vy+=Math.sin(h+m.body[0]*s)*m.body[1];
 q.skillCd=time+TUNE.skill.cd;q.touch=time+.3;q.jostle=time+m.feint;q.jx=Math.cos(h-1.57*s);q.jy=Math.sin(h-1.57*s);
 q.spin=m.spin?{t:m.spin,w:s*6.283/m.spin}:null;q.next=m.then?{at:time+m.then[0],a:h+m.then[1]*s,v:m.then[2]}:null;
 if(m.ball[2])b.ghost=time+.4;
 // 앞의 상대는 반응속도가 느릴수록 오래 속는다
 for(const o of field(-q.team))if(dist(o,q)<TUNE.skill.range&&Math.abs(wrap(ang(q,o.x,o.y)-h))<TUNE.skill.arc)o.stun=Math.max(o.stun??0,time+m.feint*(.4+val('반응속도',o)*2)*(.5+n/2));
 q.act=m.name;snd(500,.08,.2);return true;
}
// 조작 선수: 방향키 + F. 좌우가 있는 기술은 누른 쪽이 몸의 어느 편인지 따라간다
var skill;
function skillStep(q,dt){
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
const nearest=q=>Math.min(...field(-q.team).map(o=>dist(o,q)));
const pressure=q=>Math.max(0,1-nearest(q)/ai(q,'sense'));
function bestMate(q){return field(q.team).filter(o=>o!=q).sort((a,c)=>rate(c)-rate(a))[0];
 function rate(o){return lane(q,o,q.team)*ai(q,'openW')-Math.abs(wrap(ang(q,o.x,o.y)-q.h))}}
function xg(pt,team,q){const gx=team*W.L,d=Math.hypot(gx-pt.x,pt.y),a=Math.abs(wrap(Math.atan2(W.goalW-pt.y,gx-pt.x)-Math.atan2(-W.goalW-pt.y,gx-pt.x)));return Math.min(1,a*ai(q,'shotAngle'))*Math.exp(-d/(val('슛파워',q)*ai(q,'shotRange')))}
// AI 킥: 동작 시작 → 게이지 → 조준 → 무게 반영 → 크로스 표시
function kickAI(q,to,name,v,err,el){
 const before=q.wind;windUp(q,to,name,v,err,el);
 const started=q.wind!==before;
 if(started){chargeShot(q,to,name);aimShot(q,to,name)}
 slowSwing(q,to,name);
 if(started)markCross(q,to,name);
}
function windUp(q,to,name,v,err,el=0){if(q.wind||b.z>1.3)return;q.wind={t0:time,dur:ai(q,'kickTime'),name,o:{s:[1,el,0,.15,0,0],v,a:ang(b,to.x,to.y),e:err}};q.to=[to.x,to.y]}
// 선수 판단: 전술 반영 이동 → 차징 → 크로스 → 레슬링
function bot(q){botTactics(q);botCharge(q);botCross(q);botWrestle(q)}
function botMove(q){
 scrap(q);
 if(!(q.think>time)){q.think=time+val('반응속도',q)*(holder==q?ai(q,'holdThink')*(1-pressure(q)*.4):1);
  if(holder==q){q.to??=[q.team*W.L,0];decide(q)}else{q.to=place(q);
   const h=holder;if(h&&h.team!=q.team&&time>(q.tackle??0)&&dist(q,b)<reach(q)-ai(q,'pokeMargin')&&Math.abs(wrap(ang(q,b.x,b.y)-q.h))<ai(q,'pokeArc')){
    // 공이 몸에서 떨어졌거나, 급하거나, 성향이 거칠 때 발을 뻗는다
    if(dist(h,b)>ai(q,'expose')*(ai(q,'pokeReach')-TEND[q.tend].press*ai(q,'pokeBrave'))*(1-urgency(q.team))){q.tackle=time+ai(q,'pokeCd')/TEND[q.tend].press;q.follow=time+.2;const a=ang(q,b.x,b.y)+(rnd()-.5)*val('태클',q)/8,s=val('태클',q)*ai(q,'pokePower');b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;last=q;holder=null;h.touch=time+.3}}}}
 const dx=q.to[0]-q.x,dy=q.to[1]-q.y,d=Math.hypot(dx,dy)||1,m=Math.min(1,d/ai(q,'arrive')),jog=ai(q,'jog'),U=urgency(q.team);
 // 팀원 길 비켜주기: 가까운 팀원(특히 공 가진 선수)의 진행선에서 옆으로 빠진다
 let ix=dx/d*m,iy=dy/d*m;
 if(holder!==q)for(const o of field(q.team)){if(o===q)continue;const rx=q.x-o.x,ry=q.y-o.y,r=Math.hypot(rx,ry)||.01,R=o===holder?2.6:1.5;if(r>=R)continue;
  const w=1-r/R,sp=Math.hypot(o.vx,o.vy),s=Math.sign(o.vx*ry-o.vy*rx)||1;ix+=rx/r*w;iy+=ry/r*w;if(sp>.5){ix-=o.vy/sp*s*w*1.5;iy+=o.vx/sp*s*w*1.5}}
 const il=Math.max(1,Math.hypot(ix,iy));
 input={x:ix/il,y:iy/il,boost:holder==q?jog+(1-jog)*(1-pressure(q)*.5):d>ai(q,'sprintAt')*(1-U*.5)?1:jog};
}
function actors(dt){
 syncMoves();syncBats();
 const k=n=>keys[n]?1:0,x=k('arrowright')-k('arrowleft')+stick.x,y=k('arrowup')-k('arrowdown')+stick.y;
 const vx=x*flip,vy=y*flip;
 const near=field(-ctl.team).sort((a,c)=>dist(a,ctl)-dist(c,ctl))[0];foe=near;mate=bestMate(ctl);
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
 arcadeStep(dt);aerialStep();trapStep();burdenStep(dt);wrestleStep();recordPlay(dt);
}
;
// ===== brain =====
// 시야·예측·팀 역할
const sees=(q,o)=>dist(q,o)<ai(q,'aware')||Math.abs(wrap(ang(q,o.x,o.y)-q.h))<ai(q,'fov');
const soon=(o,t)=>({x:clip(o.x+o.vx*t,W.L-.5),y:clip(o.y+o.vy*t,W.S-.5)});
// 흐르는 공의 앞길: 실제 공 물리(fly, wall)를 그대로 미리 돌려 본다. 벽 반사, 마찰, 바운드 포함
const PATH={at:-1,pts:[]},PATH_DT=1/60,PATH_EVERY=3,PATH_SEC=2;
function ballPath(){
 if(PATH.at===time)return PATH.pts;
 const keep={...b},pts=[{t:0,x:b.x,y:b.y,z:b.z}];
 for(let i=1;i<=PATH_SEC/PATH_DT;i++){fly(PATH_DT);wall();if(i%PATH_EVERY===0)pts.push({t:i*PATH_DT,x:b.x,y:b.y,z:b.z})}
 Object.assign(b,keep);PATH.at=time;PATH.pts=pts;return pts}
// q가 가장 빨리 공을 잡을 수 있는 지점과 시간. 판단이 높을수록 더 먼 앞까지 읽는다
function intercept(q){
 const pts=ballPath(),see=ai(q,'readBall'),speed=val('속도',q),
  need=c=>Math.max(0,dist(q,c)-reach(q))/speed+Math.max(0,Math.abs(wrap(ang(q,c.x,c.y)-q.h))-1)/val('민첩',q)+(q.stun>time?.5:0);
 let last_=pts[0];
 for(const c of pts){if(c.t>see)break;last_=c;if(c.z<=1.2&&need(c)<=c.t)return{t:c.t,x:c.x,y:c.y}}
 return{t:last_.t+need(last_),x:last_.x,y:last_.y}}
// 선로가 열린 정도: 보이는 상대가 공이 지나갈 때 어디 있을지 내다본다
// 키퍼가 두 골 모서리를 모두 가릴수록 슛 점수를 낮춰 패스를 더 고려한다. 판단이 낮으면 덜 살핀다
function keeperOpen(q,t){
 const k=players.find(o=>o.team===-t&&o.gk);if(!k)return 1;
 const gap=y=>{const ux=W.L*t-q.x,uy=y-q.y,u=Math.max(0,Math.min(1,((k.x-q.x)*ux+(k.y-q.y)*uy)/(ux*ux+uy*uy||1)));return Math.hypot(q.x+ux*u-k.x,q.y+uy*u-k.y)};
 const open=Math.min(1,Math.max(gap(W.goalW*.8),gap(-W.goalW*.8))/(W.goalW*1.5));
 return 1-(1-open)*.6*val('판단',q)}
function lane(a,c,team,q=a){const who=q.stat?q:ctl;let m=1;const ux=c.x-a.x,uy=c.y-a.y,l=ux*ux+uy*uy||1,len=Math.sqrt(l),w=ai(who,'laneSpread'),see=ai(who,'foresee');
 for(const o of field(-team)){if(!sees(who,o))continue;
  const at=p_=>Math.max(0,Math.min(1,((p_.x-a.x)*ux+(p_.y-a.y)*uy)/l)),f=soon(o,at(o)*len/val('슛파워',who)*see*2),k=at(f);
  m=Math.min(m,Math.hypot(f.x-a.x-ux*k,f.y-a.y-uy*k)/(1+len*k*w))}return m}
function decide(q){
 const T=TEND[q.tend],R=TUNE.role[q.tend],t=q.team,opts=[],U=urgency(t),P=pressure(q),adv=ai(q,'advance')*(1+U);
 const add=(p,gain,loss,w,run,act)=>opts.push({u:p*gain*w-(1-p)*loss,run,act});
 const risk=pt=>(ai(q,'caution')+xg(pt,-t,q))*(1-U*.5);
 const goal={x:t*W.L,y:(rnd()-.5)*W.goalW*2*(1-val('골결정력',q)*2)},d=dist(q,goal),shot=d>W.L*.5?'중거리슛':'골결정력';
 add(lane(q,goal,t)*(1-val(shot,q)*2)*keeperOpen(q,t),xg(q,t,q)*ai(q,'goalGain')*(1+U*.5),risk(q),T.shoot,()=>kickAI(q,goal,'상대 슛',val('슛파워',q)*(ai(q,'shotMinPow')+(1-ai(q,'shotMinPow'))*Math.min(1,d/W.L)),shot),'슛');
 for(const o of field(t))if(o!=q&&!(o.fall>time)){
  const running=o.run>time,feet=soon(o,val('반응속도',q)),spots=[[feet,'패스',0]];
  if(running)spots.push([{x:clip(feet.x+t*ai(q,'ahead'),W.L-1),y:feet.y},'스루',ai(q,'through')]);
  for(const [to,act,bonus] of spots){const len=dist(q,to),kind=len<W.L*.6?'짧은패스':'긴패스';
   // 받는 동료가 상대보다 먼저 닿는가
   const first=Math.min(...field(-t).map(e=>dist(e,to)))-dist(o,to),win=Math.max(ai(q,'winFloor'),Math.min(1,ai(q,'winBase')+first*ai(q,'winStep')));
   add(lane(q,to,t)*(1-val(kind,q)*2)*win*(sees(q,o)?1:ai(q,'blind')),xg(to,t,o)+(to.x-q.x)*t*adv+ai(q,'passBase')+P*ai(q,'pressPass')+bonus,risk(to),T.pass*(T.len?.[kind]??1)*(o.lure??1),()=>kickAI(q,to,'패스',Math.min(len*ai(q,'passSpeed')+ai(q,'passAdd'),val('슛파워',q)),kind),act)}}
 const fan=ai(q,'fan'),far=Math.min(ai(q,'dribDist'),Math.max(1,nearest(q)*1.5));
 for(let i=-2;i<=2;i++){const h=(t>0?0:Math.PI)+i*fan,to={x:q.x+Math.cos(h)*far,y:q.y+Math.sin(h)*far};
  if(Math.abs(to.x)>W.L-1||Math.abs(to.y)>W.S-1)continue;
  add(lane(q,to,t)*(1-val('터치',q)*ai(q,'dribRisk'))*(1-P*ai(q,'dribPress')),xg(to,t,q)+(to.x-q.x)*t*adv+ai(q,'dribBase'),risk(q),T.drib,()=>{q.to=[to.x,to.y]},'드리블')}
 const man=field(-t).find(e=>dist(e,q)<ai(q,'nutRange')&&(e.x-q.x)*t>0);
 if(man&&R.nut&&!(q.nut>time))add(1-val('터치',q)*.3-val('반응속도',man)*.5,ai(q,'dribBase')+P,risk(q),T.drib*R.nut,()=>{
  const s=man.y>q.y?-1:1,a=ang(q,man.x,man.y)+s*ai(q,'nutAngle'),v=Math.hypot(q.vx,q.vy)+TUNE.nut.push;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;last=q;holder=null;q.nut=time+TUNE.nut.cd;q.touch=time+.45;b.ghost=time+TUNE.nut.ghost;q.to=[man.x+t*3,man.y+s*1.5]},'돌파');
 const mv=usable(q),m=mv[Math.floor(rnd()*mv.length)];
 if(man&&!(q.skillCd>time))add(1-val('터치',q)*m.g/5*.4,ai(q,'dribBase')+P*(.5+m.g/10),risk(q),T.drib,()=>{perform(q,m,man.y>q.y==q.team>0?-1:1);q.to=[q.x+q.team*3,q.y]},m.name);
 const temp=ai(q,'temp')*val('판단',q)*(1+P),w=opts.map(o=>Math.exp(o.u/temp)),sum=w.reduce((a,c)=>a+c,0);let r=rnd()*sum,i=0;while(i<w.length-1&&(r-=w[i])>0)i++;q.act=opts[i]?.act;opts[i]?.run();
}
// 공 없는 움직임: 압박 → 커버 → 마크 / 침투 → 지원
function place(q){
 const t=q.team,T=TEND[q.tend],R=TUNE.role[q.tend],side=t>0?0:1,[fx,fy]=FORM[coach.form[side]][q.slot],ours=(holder??last)?.team==t,U=urgency(t);
 const up=field(t).filter(o=>!(o.fall>time)),cut=holder?null:new Map(up.map(o=>[o,intercept(o)])),chase=[...up].sort((a,c)=>cut?cut.get(a).t-cut.get(c).t:eta(a)-eta(c));
 const ball_=soon(b,val('반응속도',q)*ai(q,'foresee')*2),mine={x:-t*W.L,y:0};
 const go=(act,x,y)=>{q.act=act;return[x,y]};
 if(holder!=q&&chase[0]==q&&(!holder||holder.team!=t)){const c=cut?.get(q)??ball_;return go(holder?'압박':'추격',c.x,c.y)}
 // 흐른 공: 1순위가 조작 선수이거나 공이 가까우면 2순위도 함께 간다
 if(!holder&&chase[1]==q&&(!spectating&&chase[0]==ctl||dist(q,b)<4)){const c=cut.get(q);return go('추격',c.x,c.y)}
 const ax=t*(fx+TACTIC[coach.tactic[side]]+R.high+U*.2)*W.L*ai(q,'anchor')+b.x*ai(q,'follow'),ay=fy*W.S*ai(q,'wide')*R.wide+b.y*ai(q,'shade')+(R.side??0)*W.S;
 if(ours)q.man=null;
 if(!ours){
  if(R.guard==='man'){const foes=field(-t),m=foes.includes(q.man)?q.man:(q.man=[...foes].sort((a,c)=>dist(a,q)-dist(c,q))[0]);
   if(m){const f=soon(m,val('반응속도',q));return go('대인마크',f.x+(mine.x-f.x)*ai(q,'markPull'),f.y+(mine.y-f.y)*ai(q,'markPull'))}}
  if(R.guard==='zone'){const z={x:clip(ax,W.L-2),y:clip(ay,W.S-1)},m=field(-t).filter(o=>dist(o,z)<W.S*ai(q,'zoneArea')).sort((a,c)=>dist(a,z)-dist(c,z))[0];
   return go('지역방어',m?m.x+(mine.x-m.x)*ai(q,'zonePull'):z.x,m?m.y*ai(q,'zoneTuck'):z.y)}
  if(holder&&R.press*(1+U)*T.press>ai(q,'double')&&chase[1]==q)return go('협공',ball_.x,ball_.y);
  const rest=up.filter(o=>o!=chase[0]).sort((a,c)=>dist(a,mine)+dist(a,b)-dist(c,mine)-dist(c,b));
  if(rest[0]==q){const k=ai(q,'cover');return go('커버',b.x+(mine.x-b.x)*k,b.y*(1-k))}
  // 위험한 상대부터 한 명씩 맡는다
  const free=rest.slice(1),foes=field(-t).filter(o=>o!=holder).sort((a,c)=>xg(c,-t,q)-xg(a,-t,q));
  for(const m of foes){if(!free.length)break;const who=free.sort((a,c)=>dist(a,m)-dist(c,m)).shift();
   if(who==q){const f=soon(m,val('반응속도',q)*ai(q,'foresee'));return go('마크',f.x+(mine.x-f.x)*ai(q,'markPull'),f.y*ai(q,'freeTuck'))}}
  return go('복귀',ax,ay)}
 const last_=Math.max(...field(-t).map(o=>o.x*t)),depth={x:t*Math.min(W.L-2,last_+ai(q,'ahead')),y:ay};
 if(q.run>time)return go('침투',depth.x,depth.y);
 if(holder&&holder!=q&&R.run&&!up.some(o=>o.run>time)&&pressure(holder)<R.run&&sees(holder,q)&&Math.min(...field(-t).map(o=>dist(o,depth)))>ai(q,'runSpace')/(T.run||1)){q.run=time+ai(q,'runTime');return go('침투',depth.x,depth.y)}
 const cx=ax+(b.x-ax)*R.come,cy=ay+(b.y-ay)*R.come,step=ai(q,'scan');let best,bs=-1e9;
 for(const dx of[-step,0,step])for(const dy of[-step,0,step]){const c={x:clip(cx+dx,W.L-1),y:clip(cy+dy,W.S-1)};
  const space=Math.min(...field(-t).map(o=>dist(o,c))),apart=Math.min(...up.filter(o=>o!=q).map(o=>dist(o,c))),s=lane(b,c,t,q)+Math.min(space/ai(q,'space'),1)+Math.min(apart/ai(q,'space'),1)+xg(c,t,q)*T.shoot*(1+U);if(s>bs){bs=s;best=c}}
 return go(q.tend=='슈터'?'슛 위치':R.come>.1?'지원':'자리 잡기',best.x,best.y);
}
// 압박 중 어깨 싸움
function scrap(q){
 const h=holder,R=TUNE.role[q.tend];if(!h||h.team==q.team||!R.bump||q.hit>time||q.stun>time)return;
 const d=dist(q,h);if(d>ai(q,'bumpArm'))return;
 const nx=(h.x-q.x)/d,ny=(h.y-q.y)/d;q.hit=time+ai(q,'bumpCd')/R.bump;q.jostle=h.jostle=time+.35;q.jx=nx;q.jy=ny;h.jx=-nx;h.jy=-ny;q.act='몸싸움';jolt(q,h,nx,ny,TUNE.bump.press*R.bump);
}
;
// ===== dribble =====
// 볼 소유, 채 자세, 터치 드리블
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
function dribble(){
 const D=TUNE.drib,w=!spectating&&!!ctl.wind&&last===ctl&&(!holder||holder.team===ctl.team),o=w?ctl:holder;
 target=null;if(!o||o.swing>0&&!w)return;
 const mine=o==ctl&&!spectating;
 if(o.drag){ // 채에 붙인 채 원을 그리며 끌어온다
  const len=(W[o.g]+.6)/1.75,at=ang(o,b.x,b.y),a=input.x||input.y?Math.atan2(input.y,input.x):o.h,to=at+Math.max(-.7,Math.min(.7,wrap(a-at))),R=TUNE.drag.reach*len,k=Math.min(1,TUNE.drag.grip*W.dt*(.5+st(o,'터치')));
  const tx=o.x+Math.cos(to)*R,ty=o.y+Math.sin(to)*R;target=[tx,ty];mode='드래그';o.dr=null;
  b.vx+=(o.vx+(tx-b.x)*7-b.vx)*k;b.vy+=(o.vy+(ty-b.y)*7-b.vy)*k;b.wz=0;last=o;return}
 if(!w&&(o.touch>time||b.ghost>time||b.z>.7||Math.hypot(b.vx-o.vx,b.vy-o.vy)>D.loose&&!(last===o&&o.dr&&time-o.dr.seen<.15)))return;
 const F=touchFeel(o),guard_=mine&&keys.c,sprint=mine&&keys.e&&!w?lerp(D.burst,st(o,'가속도')):1;
 if(w){ // 타격 준비: 공이 빠지지 않게 클로 앞에 붙인다
  const a=o.h+o.hd*D.wind.at[1],R=D.wind.at[0]*(W[o.g]+.6),tx=o.x+Math.cos(a)*R,ty=o.y+Math.sin(a)*R,k=Math.min(1,D.wind.grip*W.dt),m=Math.min(1,D.wind.snap*W.dt);
  b.vx+=(o.vx+(tx-b.x)*12-b.vx)*k;b.vy+=(o.vy+(ty-b.y)*12-b.vy)*k;b.wz=0;b.knuckle=0;b.x+=(tx-b.x)*m;b.y+=(ty-b.y)*m;last=o;target=[tx,ty];o.dr=null;return}
 const h=guard_?ang(foe==o?ctl:foe,o.x,o.y)-o.hd*1.2:o.h;
 let R=o.dr;
 // 새 터치: 간격이 찼거나, 소유가 끊겼거나, 방향을 크게 틀었을 때
 const tap=!R||time-R.seen>.15||time-R.t0>=R.beat||time-R.t0>R.beat*.35&&Math.abs(wrap(h-R.h))>lerp(D.turn,st(o,'민첩'));
 if(tap){o.beat=!o.beat;R=o.dr={t0:time,h,beat:F.beat*(sprint>1?1.12:1),push:F.push*sprint*(guard_?.3:1),side:o.hd*D.side+(o.beat?1:-1)*F.sway}}
 R.seen=time;
 // 포물선: 밀어냈다가 따라붙는다. 채가 닿는 거리를 넘지 않는다
 const u=Math.min(1,(time-R.t0)/R.beat),dist_=Math.min(reach(o)*.85,F.near+4*R.push*u*(1-u)),out=4*R.push*(1-2*u)/R.beat;
 // 공이 옆이나 뒤에 있으면 몸을 뚫지 않고 둘레를 따라 앞으로 감아 온다
 const at=ang(o,b.x,b.y),off=wrap(h+R.side-at),to=at+Math.max(-.8,Math.min(.8,off)),c=Math.cos(to),n=Math.sin(to);
 const tx=o.x+c*dist_,ty=o.y+n*dist_,turn=Math.max(-.8,Math.min(.8,off))*F.hook*dist_;
 let rx=c*out-n*turn*.5+(tx-b.x)*F.hook,ry=n*out+c*turn*.5+(ty-b.y)*F.hook;
 const cap=Math.min(1,D.max/(Math.hypot(rx,ry)||1)),vx=o.vx+rx*cap,vy=o.vy+ry*cap;
 if(tap){ // 툭: 한 번에 속도를 주고, 터치 오차와 소리·얼음 가루를 남긴다
  const back=wrap(at-o.h)*o.hd<-.6?1.8:1,e=val('터치',o)*(.2+F.sp/10)*back/(.3+.7*(o.bal??1));
  b.vx=vx+(rnd()-.5)*e;b.vy=vy+(rnd()-.5)*e;o.tapT=time;R.seen=time;
  fx.push({x:b.x,y:b.y,z:.08,vx:-c*1.5,vy:-n*1.5,vz:1.2,t:time,life:.18});
  if(mine)snd(360+F.run*160,.05,.1+F.run*.12)}
 else{const k=Math.min(1,F.grip*W.dt);b.vx+=(vx-b.vx)*k;b.vy+=(vy-b.vy)*k}
 b.wz=0;b.knuckle=0;last=o;
 if(mine){mode=guard_?'견제':keys.e?'달리기':'보통';target=[tx,ty]}
}
;
// ===== actions =====
// 패스, 슛, 태클, 블로킹
function pass(name,{lead=0,el=0,speed=1,top=0,side=0}){
 const t=bestMate(ctl),tx=Math.min(W.L-1,t.x+t.vx*TUNE.pass.lead+lead),ty=t.y+t.vy*TUNE.pass.lead,d=Math.hypot(tx-b.x,ty-b.y);
 const v=el?Math.sqrt(d*W.g/Math.sin(2*el))*TUNE.pass.arcBoost*speed:(d*TUNE.pass.dist+TUNE.pass.base)*speed;
 hit(name,{s:[1,el,side,top,0,0],v:Math.min(v,val('슛파워')),a:ang(b,tx,ty),e:d<TUNE.pass.short?'짧은패스':'긴패스'});
}
function shot(name,{el=.1,side=0,top=.2,gyro=0,bend=0,sp=1}){
 const y=keys.arrowup?flip:keys.arrowdown?-flip:ctl.y>0?-1:1,ty=y*W.goalW*TUNE.shot.corner,d=Math.hypot(W.L-b.x,ty-b.y),L=W.long;
 hit(name,{s:[sp,el,-y*side,top,gyro,0],v:val('슛파워')*sp*TUNE.shot.v,a:ang(b,W.L,ty)+y*bend,e:d>TUNE.shot.mid?'중거리슛':'골결정력'});
}
function tackle(hard){
 if(dead||ctl.stun>time||ctl.tackle>time||holder==ctl)return;
 ctl.follow=0;snd(hard?150:260,.1,.3);
 if(hard){ // 몸을 던져 뻗는다. 뻗는 동안은 방향을 바꿀 수 없다
  const burst=TUNE.hard.burst+val('태클')*TUNE.hard.burstStat;ctl.vx+=Math.cos(ctl.h)*burst;ctl.vy+=Math.sin(ctl.h)*burst;
  ctl.lunge=ctl.stun=time+TUNE.hard.time;ctl.tackle=time+TUNE.hard.cd;ctl.lunging=true;return}
 ctl.tackle=time+TUNE.poke.cd;
 if(dist(ctl,b)>reach(ctl)||Math.abs(wrap(ang(ctl,b.x,b.y)-ctl.h))>TUNE.poke.arc||b.z>1)return say('태클이 닿지 않음');
 const a=ang(ctl,b.x,b.y)+(rnd()-.5)*TUNE.poke.err,s=val('태클')*TUNE.poke.power;
 b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;last=ctl;holder=null;foe.touch=time+TUNE.poked.time;foe.stun=time+TUNE.poked.stun;say('태클 성공');
}
// 뻗는 동안 매 순간 클로 끝이 공이나 몸에 닿는지 본다
function lungeStep(q){
 p=q;const h=hand(q.hd);p=ctl;
 const rivals=field(-q.team),seg=(o)=>{const ux=h.ex-q.x,uy=h.ey-q.y,k=Math.max(0,Math.min(1,((o.x-q.x)*ux+(o.y-q.y)*uy)/(ux*ux+uy*uy)));return Math.hypot(o.x-q.x-ux*k,o.y-q.y-uy*k)};
 if(b.z<.9&&seg(b)<W.r+.25){
  const a=q.h+(rnd()-.5)*.8,s=val('태클',q)*TUNE.hard.power;b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.knuckle=0;last=q;holder=null;q.lunging=false;
  for(const o of rivals)if(dist(o,q)<TUNE.hard.hitR){o.bal=Math.max(0,(o.bal??1)-TUNE.hard.balLoss);o.stun=time+.4;if(o.bal<TUNE.fall.bal)fall(o,o.x-q.x,o.y-q.y)}
  freeze=.06;shake=8;return say('하드 태클 성공')}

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
 if(dead&&!['s','w','a'].includes(k))return;
 z=z||keys.z;q=q||keys.q;p=ctl;
 if(owner()?.team<0){
  if(k=='s'){if(typeof live!='undefined'&&live&&C?.mode==='career')return;ctl=field(1).filter(q=>q!=ctl).sort((a,c)=>dist(a,b)-dist(c,b))[0];return say('선수 전환')}
  if(k=='a'){ctl.slide=time+TUNE.slide.time;ctl.stun=time+TUNE.slide.down;ctl.slideBall=false;const s=val('슬라이딩');ctl.vx=Math.cos(ctl.h)*s;ctl.vy=Math.sin(ctl.h)*s;return say('슬라이딩 태클')}
  if(k=='d')return tackle(false);
  return;
 }
 if(k=='s')z?pass('드라이브 땅볼 패스',TUNE.pass.drive):pass('패스',{});
 if(k=='w'){if(z&&q)pass('드라이브 공중 패스',TUNE.pass.driveAir);else if(q)pass('공중 스루패스',TUNE.pass.air);else pass('스루패스',TUNE.pass.through)}
 if(k=='a')pass('롱패스',TUNE.pass.long);
 if(k=='d'){if(q)shot('칩슛',TUNE.shot.chip);else if(z)shot('감아차기',TUNE.shot.curl);else shot('슛',TUNE.shot.plain)}
 if(k=='dd'){if(z)shot('땅볼 감아차기',TUNE.shot.lowCurl);else shot('땅볼 슛',TUNE.shot.low)}
 if(k=='f')return skill(ctl);
}
;
// ===== duel =====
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
;
// ===== input =====
// 키보드 커맨드
addEventListener('keydown',()=>audio??=new AudioContext(),{capture:true});addEventListener('pointerdown',()=>audio??=new AudioContext(),{capture:true});
const TKEY={'1':'수비','2':'균형','3':'공격'};
const code=e=>e.code.replace('Key','').toLowerCase();
// 누르고 있으면 게이지가 차고, 떼면 나간다
let charge=null,power=null;
const gauge=()=>charge?Math.min(1,(performance.now()-charge.t0)/1000/W.charge):null;
function fire(c){power=c.power;act(c.k,c.z,c.q);power=null}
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
 if(c.k=='d'||(c.k=='a'&&wideZone(ctl)))pend={...c,id:setTimeout(()=>{pend=null;fire(c)},150)};else fire(c)};
onblur=()=>{keys={};charge=null};
$('panel').insertAdjacentHTML('afterbegin','<p>방향키 이동 · E 달리기(방향키 없이 E: 멈춤) · C 몸싸움 · Z+방향 드래그 · Z+X 넛맥<br>수비 중 D 누르고 있기: 압박 · C 누르고 있기: 게다리 수비<br>공격: S 패스, W 스루, QW 공중 스루, A 롱패스, ZS 드라이브 땅볼, ZQW 드라이브 공중, AS 페인팅<br>슛: D, ZD 감아차기, DD 땅볼, ZDD 땅볼 감아차기, QD 칩슛<br>F 개인기 · Q 침투 요청<br>수비: S 선수 전환, D 짧은 태클, Space 하드 태클, A 슬라이딩<br>동료가 공을 가지면 S: 패스 요청<br>S W A D는 길게 누를수록 세게. 너무 채우면 부정확</p>');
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
function burst(x,y,z,word,power){
 for(let i=0;i<8+power*10;i++){const a=Math.random()*6.28,s=2+Math.random()*5*power;fx.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:Math.random()*5,t:time,life:.5})}
 fx.push({x,y,z,ring:power,t:time,life:.35});if(word)fx.push({x,y,z:z+1.2,word,t:time,life:.8});
 freeze=Math.max(freeze,.03+.07*power);shake=Math.max(shake,5+12*power);snd(70+40*power,.22,.6);if(typeof buzz=='function'&&dist({x,y},ctl)<2)buzz();
}
function knock(o,nx,ny,power,air){
 o.kx=nx*A.knock.speed*power;o.ky=ny*A.knock.speed*power;o.brace=0;o.dash=null;
 if(air){o.z=.01;o.vz=A.knock.lift*power}
 o.jolt={x:o.kx*.6,y:o.ky*.6};
}
function impact(q,o,nx,ny){
 const v=Math.max(0,(q.vx+(q.kx??0)-o.vx-(o.kx??0))*nx+(q.vy+(q.ky??0)-o.vy-(o.ky??0))*ny),kind=q.dash?.kind;
 const a=attack(q,v,kind)*(q.dash?.force??1),r=a/(a+guard(o,speedOf(o))),R=A.result,x=(q.x+o.x)/2,y=(q.y+o.y)/2;
 // 골키퍼는 밀리기만 한다
 if(o.gk){knock(o,nx,ny,r*.4);return burst(x,y,1,'',.3)}
 if(r>R.fly){knock(o,nx,ny,.5+r*.6,true);fall(o,nx,ny);o.fall=o.stun=o.fall+.5;burst(x,y,1.1,'날아갔다!',1)}
 else if(r>R.down){knock(o,nx,ny,r*.8);fall(o,nx,ny);burst(x,y,1,'쾅!',.7)}
 else if(r>R.push){knock(o,nx,ny,r*.7);o.stun=time+.3;o.bal=Math.max(0,o.bal-r*.6);burst(x,y,1,'밀림!',.4)}
 else{ // 버텨냈다: 들이받은 쪽이 튕긴다
  knock(q,-nx,-ny,(1-r)*.7);o.jolt={x:nx*2,y:ny*2};
  if(bracing(o)){fall(q,-nx,-ny);burst(x,y,1.1,'블로킹!',.8)}else{q.stun=time+.45;q.bal=Math.max(0,q.bal-.3);burst(x,y,1,'버텼다!',.5)}return}
 q.kx=nx*v*.2;q.ky=ny*v*.2;
}
function startDash(q,kind){
 const K=A[kind];if(paused||q.gk||q.stun>time||q.fall>time||q.cool>time||q.dash||q.slide>time)return false;
 q.cool=time+K.cd;q.dash={kind,go:time+K.wind,end:time+K.wind+K.time,hit:new Set()};q.stun=q.dash.end;q.wind=null;q.sta=Math.max(0,(q.sta??1)-.04);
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
   if(n){const vn=q.kx*n[0]+q.ky*n[1];if(vn>0){q.kx-=1.7*vn*n[0];q.ky-=1.7*vn*n[1];if(vn>A.knock.wall){fall(q,-n[0],-n[1]);burst(q.x+n[0]*.4,q.y+n[1]*.4,1,'벽 꽝!',.7)}}}
   // 날아가는 선수가 다른 선수를 덮친다 (연쇄 충돌)
   if(!q.dash&&sp>A.knock.chain)for(const o of players)if(o!=q&&!o.gk&&dist(q,o)<.85&&!(o.chain>time)){
    q.chain=o.chain=time+.5;const l=dist(q,o)||1,nx=(o.x-q.x)/l,ny=(o.y-q.y)/l,share=mass(q)/(mass(q)+mass(o))*(bracing(o)?.4:1);
    knock(o,nx,ny,sp*share/A.knock.speed*1.4);if(share>.45){fall(o,nx,ny);burst(o.x,o.y,1,'연쇄 충돌!',.8)}q.kx*=1-share;q.ky*=1-share}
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
 if(threat){q.seen??=time+val('반응속도',q)*.4;if(time>q.seen&&st(q,'블로킹')+st(q,'몸싸움')>1.1)q.brace=time+.3;return}
 q.seen=null;
 const h=holder;if(!h||h.team==q.team||h.gk||q.aiCool>time)return;
 const d=dist(q,h);if(d>A.ai.range||d<.8||Math.abs(wrap(ang(q,h.x,h.y)-q.h))>.35)return;
 const eager=st(q,'적극성')+TUNE.role[q.tend].press*.4,odds=attack(q,6,'dash')/(attack(q,6,'dash')+guard(h,speedOf(h)));
 if(odds*eager>.45){q.aiCool=time+A.ai.cd/eager;launch(q,d<1.8?'tackle':'dash')}
}
{function botAct(q){botMove(q);aiArcade(q)}
 
 function resetArcade(t){fx=[];for(const q of players)Object.assign(q,{kx:0,ky:0,z:0,vz:0,dash:null,chg:null,brace:0,cool:0,rig:null})}
 const key0=onkeydown;onkeydown=e=>{const k=code(e);
  if(['v','b','g'].includes(k)){if(!e.repeat&&!paused&&!spectating){keys[k]=1;if(k=='v')launch(ctl,'dash');if(k=='g')launch(ctl,'tackle')}return}key0(e)};
 function drawFx(){fx=fx.filter(e=>time-e.t<e.life&&time>=e.t);
  for(const e of fx){const age=time-e.t,k=age/e.life;
   if(e.ring){line(ring(e.x,e.y,e.z,.3+k*2*e.ring),`rgba(255,255,255,${1-k})`,6*(1-k)+1,true);continue}
   if(e.word){const c=cam([e.x,e.y,e.z+k*.6]);if(c[2]<.5)continue;const [x,y]=scr(c);g.font=`${26+8*Math.max(0,1-k*5)}px 'Do Hyeon',sans-serif`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#0f1b33';g.strokeText(e.word,x,y);g.fillStyle='#ffb100';g.fillText(e.word,x,y);continue}
   dotAt([e.x+e.vx*age,e.y+e.vy*age,Math.max(.03,e.z+e.vz*age-4.9*age*age)],.07*(1-k),'#fff')}
 }}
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
function pose3(q){return poseMove(q,poseLow(q,poseAim(q,poseContact(q,poseDive(q,poseBase(q))))))}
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
 const planted=!down&&!(q.slide>time||q.lunge>time||q.dash||q.chg!=null||q.wr||q.anim&&time-q.anim.t0<.65||q.block&&time<q.block.until||q.volleyT>time||q.dive>time||q.jostle>time||q.z>0);
 const bv=down&&!rising?[0,0,0]:[q.vx+(q.kx??0),q.vy+(q.ky??0),0];
 const c=Math.cos(q.h),n=Math.sin(q.h),hs=hr(q),gw=girth(q),lift=q.z??0,P=pose3(q),T={};
 for(const k in P){const [f,l,z]=P[k];
  if(down&&!rising){const along=(z-.6)*1.1;T[k]=[q.x+q.fallX*along-q.fallY*l*1.4,q.y+q.fallY*along+q.fallX*l*1.4,.1+lift]}
  else T[k]=[q.x+c*f-n*l*gw,q.y+n*f+c*l*gw,z*hs+lift]}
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
 return R;
}
var drawPlayer;
// 키퍼 다이빙은 몸 전체를 눕힌다
{function poseDive(q,P0){const P=P0;if(q.dive>time){const c=Math.cos(q.h),n=Math.sin(q.h),side=(q.dir??1)*c>=0?1:-1;for(const k in P){const [f,l,z]=P[k];P[k]=[f*.3,l*.4+side*z*.9,.45+z*.35]}}return P}}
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
 else if(q.jostle>time&&!(q.fall>time)){ // 서로 밀기: 두 손이 상대 가슴을 민다
  const o=nearestFoe(q),c=Math.cos(q.h),n=Math.sin(q.h),f=(q.jx??c)*c+(q.jy??n)*n,l=-(q.jx??c)*n+(q.jy??n)*c;
  const win=strength(q)/(strength(q)+strength(o)),len=lerp(M.arm,st(q,'몸싸움'))*hs,z=1.25*hr(o)/hs;
  const beat=Math.sin(time*lerp(M.pump,st(q,'적극성'))+q.slot*2)*.14,lean=(win-.5)*.9+.15;
  P.chest[0]+=f*lean;P.chest[1]+=l*lean;P.head[0]+=f*lean*1.2;P.head[1]+=l*lean*1.2;
  for(const s of[1,-1]){const r=len+beat*s,side=s*.24;
   P['ha'+s]=[f*r-l*side,l*r+f*side,z];
   P['el'+s]=[f*r*.45-l*s*(.5-win*.2),l*r*.45+f*s*(.5-win*.2),z-.22]}
  P['ft1'][0]=.3;P['ft-1'][0]=-.45*win-.15}
 return P}
function drawCtlCharge(){if(ctl.chg==null||spectating)return;
 const c=cam([ctl.x,ctl.y,2.7]);if(c[2]<.5)return;const [x,y]=scr(c),v=gaugeOf(ctl);
 g.fillStyle='#0f1b33';g.fillRect(x-32,y-6,64,10);g.fillStyle=v>.85?'#ff4d4d':'#ffb100';g.fillRect(x-30,y-4,60*v,6)}
