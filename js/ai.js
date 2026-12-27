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
function kickAI(q,to,name,v,err,el=0){if(q.wind||b.z>1.3)return;q.wind={t0:time,dur:ai(q,'kickTime'),name,o:{s:[1,el,0,.15,0,0],v,a:ang(b,to.x,to.y),e:err}};q.to=[to.x,to.y]}
function bot(q){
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
}
