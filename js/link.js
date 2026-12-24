// 리그 ↔ 실제 경기 연결. 콘솔/UI에서 playCareerMatch() 호출
let live=null,spectating=false,simSpeed=1; // 감독 관전 여부, 배속
function playCareerMatch(){
 const m=C.cupLive??nextMatch();if(!m||C.pending.length||C.offers.length)return false;
 const sides={1:C.my,'-1':m.h===C.my?m.a:m.h},L={};
 let sub=false;
 for(const t of[1,-1]){
  const l=L[t]=lineup(sides[t]),on=players.filter(q=>q.team===t&&!q.gk);
  // 커리어: 조작 선수(me = on[0])는 내 선수, 자리는 선호 포지션
  if(t===1&&C.mode==='career'){let order=slots(l),i=order.findIndex(q=>q.pid===C.me);
   // 벤치면 후반 교체 투입: 선호 포지션의 선발과 바꾼다
   if(i<0){const mine=C.players.find(q=>q.pid===C.me);sub=true;i=mine.pos??0;l.bench=[order[i],...l.bench.filter(q=>q!==mine)].slice(0,3);order=order.map((q,n)=>n===i?mine:q)}
   l.field=[order[i],...order.filter((_,n)=>n!==i)];const rest=[0,1,2,3].filter(n=>n!==i);on.forEach((q,n)=>q.slot=n?rest[n-1]:i)}
  else{if(t===1)l.field=slots(l);on.forEach((q,n)=>q.slot=n)}
  const put=(q,d)=>Object.assign(q,{pid:d.pid,name:d.name,tend:d.tend,ht:d.ht,wt:d.wt,g:d.g,stat:{...stat,...d.stat},sm:undefined});
  on.forEach((q,n)=>put(q,l.field[n]));put(players.find(q=>q.team===t&&q.gk),l.gk);
  if(t===1&&C.mode==='career'){const d=l.field[0],k=d.kit??{},m=CD.gear.find(i=>i.id===k.shoe)?.mod??{};
   for(const n in m)me.stat[n]=Math.min(100,me.stat[n]+m[n]);Object.assign(me,{hd:d.hd??-1,claw:d.claw});Object.assign(me.skin,{shirt:k.shirt??me.skin.shirt,pants:k.pants??me.skin.pants,hair:k.hair??me.skin.hair,stick:k.stick??me.skin.stick})}
  TUNE.bench[t]=l.bench.map(d=>[d.name,d.tend,d.ht,d.wt,d.g,d.stat,d.pid]);}
 live={m,home:m.h===C.my,goals:[],played:[1,-1].map(t=>new Set([...L[t].field,L[t].gk].map(q=>q.pid)))};
 half=sub?2:1;clock=HALF;score=sub?[rint(0,2),rint(0,2)]:[0,0];newGame();ctl=p=me;if(C.mode==='manager'){coach.form[0]=C.form;coach.tactic[0]=C.tactic}if(C.mode==='career'){used[1]=TUNE.sta.subs;coach.form[0]=C.form??'1-2-1'}kickoff(1);hud();
 menu(`${C.clubs[sides[1]].name} vs ${C.clubs[sides[-1]].name}`,sub?'후반 교체 투입':'경기 시작');return true}
function liveGoal(team,q){if(live&&q?.team===team)live.goals.push(q.pid)}
function endCareerMatch(){
 if(!live)return false;
 for(const q of players)if(q.pid)live.played[q.team>0?0:1].add(q.pid);
 const side=a=>live.home?a:[a[1],a[0]];
 if(C.cupLive){delete C.cupLive;playCup(C.cupTie,side([...score]));save()}
 else playRound({score:side([...score]),goals:live.goals,played:side(live.played.map(s=>[...s]))});
 live=null;menu(`경기 종료 ${score[0]} : ${score[1]}`,'확인',()=>{half=1;clock=HALF;score=[0,0];newGame();setTimeout(openCareer)});return true}
