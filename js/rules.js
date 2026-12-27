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
