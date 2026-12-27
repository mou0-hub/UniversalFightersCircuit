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
