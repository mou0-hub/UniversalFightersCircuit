// 커리어·감독 모드 엔진. 화면(DOM)에 의존하지 않는다. 모든 함수는 상태 C를 바꾼다
let C=null;
const SAVE_KEY='jaeking-save-v1';
const lrnd=()=>{C.seed=(C.seed*48271)%2147483647;return C.seed/2147483647};
const rint=(a,b)=>a+Math.floor(lrnd()*(b-a+1)),one=a=>a[rint(0,a.length-1)],lim=(v,a=1,b=99)=>Math.max(a,Math.min(b,v));
const keys_=()=>Object.keys(stat);
const ovr=q=>{const k=q.gk?['반응속도','반응속도','민첩','판단']:keys_();return Math.round(k.reduce((s,n)=>s+(q.stat[n]??70),0)/k.length)};
const squad=id=>C.players.filter(q=>q.club===id);
const value=q=>Math.round(Math.max(50,(ovr(q)-40)**2*(q.age<24?1.6:q.age>30?.6:1))*ECON.fee);
const wageAsk=(q,id)=>Math.round((10+value(q)/ECON.fee/60)*ECON.wage*formPay(q)*(1+q.pop/300)*Math.max(.7,1.25-C.clubs[id].fans/40000));
const news=t=>{C.news.unshift({s:C.season,r:C.round,t});C.news.length=Math.min(C.news.length,60)};

function makePlayer(club,{gk=false,level=62,age}={}){
 age??=rint(17,32);
 const s=Object.fromEntries(keys_().map(n=>[n,lim(level+rint(-12,12))]));
 if(gk)s.반응속도=lim(level+rint(0,12));
 const q={pid:++C.pid,...nameFor(C.league??pickedLeague),club,gk,age,stat:s,tend:one(Object.keys(TEND)),ht:rint(166,194),wt:rint(62,92),g:lrnd()<.5?'short':'long',
  pot:lim(level+(age<24?rint(6,24):rint(0,6))),xp:{},form:0,morale:70,fit:100,pop:rint(0,15),wage:0,years:rint(1,3),apps:0,goals:0};
 C.players.push(q);return genPlayer(q)}

// 내 선수 생성 제한: 항목당 min~max, base보다 올린 합계가 points 이하(내리면 점수 환급)
function checkBuild(stats){
 const L=CD.create;let used=0;
 for(const n of keys_()){const v=stats[n]??L.base;if(!Number.isInteger(v)||v<L.min||v>L.max)return{ok:false,why:`${n}: ${L.min}~${L.max}`};used+=v-L.base}
 return{ok:used<=L.points,left:L.points-used,why:used>L.points?`점수 ${used-L.points} 초과`:''}}

// o: {mode:'career'|'manager', club:0~7, seed, player:{name,tend,ht,wt,g,age,stat}}
function newCareer(o){
 if(o.mode==='career'){const r=checkBuild(o.player?.stat??{});if(!r.ok)throw Error(r.why)}
 C={v:1,mode:o.mode,my:o.club??0,seed:(o.seed??Date.now())%2147483646+1,pid:0,season:1,round:0,players:[],news:[],pending:[],history:[],offers:[],lineup:null,focus:'균형',over:false};
 C.clubs=CD.clubs.map((name,id)=>({id,name,money:CD.money.start,fans:rint(2000,7000),level:rint(57,67),rival:{},streak:0}));
 for(const c of C.clubs){for(let i=0,n=o.mode==='manager'&&c.id===C.my?5:7;i<n;i++)makePlayer(c.id,{level:c.level});makePlayer(c.id,{level:c.level,gk:true})}
 if(o.mode==='career'){
  const q=makePlayer(C.my,{level:60,age:o.player.age??18});
  Object.assign(q,{...o.player,age:q.age,stat:Object.fromEntries(keys_().map(n=>[n,o.player.stat?.[n]??CD.create.base])),pot:rint(84,94),years:2});
  C.me=q.pid}
 for(const q of C.players)q.wage=wageAsk(q,q.club);
 for(let i=0;i<20;i++)makePlayer(null,{level:rint(48,62),gk:i<3});
 startSeason();
 C.genV=1;
 return C}

// 더블 라운드 로빈(원형 방식)
function makeSchedule(){
 const ids=C.clubs.map(c=>c.id).sort(()=>lrnd()-.5),n=ids.length,half=[];
 for(let r=0;r<n-1;r++){half.push(Array.from({length:n/2},(_,i)=>{const a=ids[i],b=ids[n-1-i];return r%2?{h:b,a}:{h:a,a:b}}));ids.splice(1,0,ids.pop())}
 return[...half,...half.map(r=>r.map(m=>({h:m.a,a:m.h})))]}
// 리그별 고정 AI 능력치(league-data.js의 ovr). 시즌이 지나도 올라가지 않는다
function levelAI(){
 const lg=LEAGUES[C.league]??LEAGUES.kr;
 for(const c of C.clubs){const mine=C.mode==='manager'&&c.id===C.my;if(mine&&C.season>1)continue;
  const s=squad(c.id).filter(q=>q.pid!==C.me);if(!s.length)continue;
  const best=s.map(ovr).sort((a,b)=>b-a).slice(0,5),d=Math.round(lg.ovr-(mine?4:0)+(c.level-62)*.4-best.reduce((a,v)=>a+v,0)/best.length);
  for(const q of s){for(const k in q.stat)q.stat[k]=lim(q.stat[k]+d);q.pot=Math.max(q.pot,ovr(q))}}}
function startSeason(){
 C.league??=pickedLeague;levelAI();
 C.round=0;C.schedule=makeSchedule();C.table=C.clubs.map(c=>({id:c.id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}));
 for(const q of C.players){q.apps=q.goals=q.wins=q.cs=q.ga=q.ka=0;q.fit=100}
 news(`${C.season}시즌 개막`)}
const standings=()=>[...C.table].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf);

// 선발: 키퍼 1 + 필드 4 + 벤치 3. 감독 모드는 C.lineup(pid 4개) 우선
function lineup(id){
 const score=q=>ovr(q)+q.form*2+(q.fit-100)*.25+(q.morale-70)*.08;
 const all=squad(id).sort((a,b)=>score(b)-score(a)),gk=(id===C.my&&all.find(q=>q.pid===C.keeper))||all.find(q=>q.gk)||all[all.length-1],out=all.filter(q=>q!==gk);
 let field=id===C.my&&C.lineup?C.lineup.map(p=>out.find(q=>q.pid===p)).filter(Boolean):[],pool=out;
 // 커리어: 내 선발 여부는 감독(실력)이 정하고, 나머지 자리는 사용자가 배치
 if(id===C.my&&C.mode==='career'){const me=out.find(q=>q.pid===C.me),on=out.indexOf(me)<4;pool=out.filter(q=>q!==me);field=field.filter(q=>q!==me).slice(0,on?3:4);if(on&&me)field.unshift(me)}
 field=[...new Set([...field,...pool])].slice(0,4);
 return{gk,field,bench:out.filter(q=>!field.includes(q)).slice(0,3)}}
function setLineup(pids){
 if(C.mode!=='manager'||new Set(pids).size!==4||!pids.every(p=>squad(C.my).some(q=>q.pid===p&&!q.gk)))return false;
 C.lineup=[...pids];return true}

function simMatch(m){
 const L=[m.h,m.a].map(lineup);
 const power=(l,i)=>[...l.field,l.gk].reduce((s,q)=>s+ovr(q)+q.form*2-(100-q.fit)*.15,0)/5+(i?0:2);
 const P=L.map(power),sc=[0,0],goals=[];
 for(let i=0;i<2;i++){let chance=lim(.16+(P[i]-P[1-i])*.008,.04,.4);
  if(C.mode==='manager'){const ids=[m.h,m.a];for(const x of simStyle(ids[i]))if(x)chance*=x[0];for(const x of simStyle(ids[1-i]))if(x)chance*=x[1]}
  for(let k=0;k<14;k++)if(lrnd()<chance*(CD.simGoal??1)){sc[i]++;
   const w=L[i].field.map(q=>q.stat.골결정력*TEND[q.tend].shoot);let r=lrnd()*w.reduce((a,b)=>a+b,0),j=0;while((r-=w[j])>0)j++;
   goals.push(L[i].field[j].pid)}}
 return{score:sc,goals,played:L.map(l=>[...l.field,l.gk].map(q=>q.pid))}}

// 결과 반영: 순위, 출전, 피로, 사기, 인기, 팬, 수입, 라이벌
function applyResult(m,res){
 const [x,y]=res.score;m.score=res.score;
 [[m.h,x,y],[m.a,y,x]].forEach(([id,f,a],i)=>{
  const t=C.table.find(t=>t.id===id),c=C.clubs[id],opp=i?m.h:m.a,r=f>a?1:f<a?-1:0,derby=(c.rival[opp]??0)>=6?2:1;
  t.p++;t.gf+=f;t.ga+=a;t[r>0?'w':r<0?'l':'d']++;t.pts+=r>0?3:r?0:1;
  c.streak=r>0?Math.max(1,c.streak+1):r<0?Math.min(-1,c.streak-1):0;
  c.fans=Math.max(500,c.fans+(r*120+f*10)*derby);
  c.money+=(r>0?CD.money.win:r?0:CD.money.draw)+(i?0:Math.round(c.fans*CD.money.ticket));
  if(c.id===C.my&&!i&&C.mode==='manager')news(`🎟 홈 경기 티켓 수입 +${Math.round(c.fans*CD.money.ticket)} (팬 ${Math.round(c.fans)}명)`);
  c.rival[opp]=(c.rival[opp]??0)+(Math.abs(f-a)<=1?1:0);
  for(const q of squad(id)){
   const on=res.played[i].includes(q.pid),g=res.goals.filter(p=>p===q.pid).length;
   if(on){if(r>0)q.wins=(q.wins??0)+1;if(q.gk){q.ka=(q.ka??0)+1;q.ga=(q.ga??0)+a;if(!a)q.cs=(q.cs??0)+1}q.apps++;q.goals+=g;q.fit=lim(q.fit-rint(8,16),30,100);q.form=lim(q.form*.6+r+g*.5,-5,5);q.pop=lim(q.pop+(g+(r>0?.5:0))*derby,0,100);q.xp._=(q.xp._??0)+.12}
   q.morale=lim(q.morale+(on?2+r*3:-2+r),0,100)}})}

// 주간 성장: 나이·잠재력·출전·훈련 방향. 30세 초과는 신체 하락
function train(q){
 const mine=q.club===C.my&&(C.mode==='manager'||q.pid===C.me),set=mine?CD.focus[C.focus]:null;
 const room=Math.max(0,q.pot-ovr(q)),rate=room*.02*(q.age<22?1.5:q.age<27?1:q.age<31?.4:0)+(q.xp._??0);
 q.xp._=0;q.xp.g=(q.xp.g??0)+rate;
 while(q.xp.g>=.35){q.xp.g-=.35;const n=set&&lrnd()<.7?one(set):one(keys_());q.stat[n]=lim((q.stat[n]??70)+1)}
 if(q.age>30&&lrnd()<(q.age-30)*.08){const n=one(CD.focus.신체);q.stat[n]=lim(q.stat[n]-1)}
 q.fit=lim(q.fit+18,30,100)}

const transferOpen=()=>C.round===0||C.round===CD.halfSeason;
// 감독 모드 영입. 이적료 + 요구 주급. 수락 여부는 주급·구단 인기·현재 처지로 판단
function offer(pid,wage,years=2){
 const q=C.players.find(q=>q.pid===pid),c=C.clubs[C.my],fee=q?.club==null?0:value(q);
 if(C.mode!=='manager'||!q||q.club===C.my||!transferOpen())return{ok:false,why:'지금은 제안할 수 없음'};
 if(squad(C.my).length>=CD.squad.max)return{ok:false,why:'선수단이 가득 참'};
 if(q.club!=null&&squad(q.club).length<=CD.squad.min)return{ok:false,why:'상대 구단이 거절'};
 if(c.money<fee+wage*14)return{ok:false,why:'자금 부족'};
 const need=wageAsk(q,C.my)*(q.club==null?1:1.15+(q.morale-70)/200);
 if(wage<need)return{ok:false,why:'주급 불만',ask:Math.ceil(need)};
 c.money-=fee;if(q.club!=null)C.clubs[q.club].money+=fee;
 Object.assign(q,{club:C.my,wage,years,morale:80});news(`${q.name} 영입`);return{ok:true}}
function release(pid){
 const q=squad(C.my).find(q=>q.pid===pid);
 if(C.mode!=='manager'||!q||squad(C.my).length<=CD.squad.min)return false;
 C.clubs[C.my].money-=q.wage*2;q.club=null;news(`${q.name} 방출`);return true}
function renew(pid,wage,years=2){
 const q=squad(C.my).find(q=>q.pid===pid);
 if(C.mode!=='manager'||!q||wage<wageAsk(q,C.my))return false;
 Object.assign(q,{wage,years});return true}

// AI 구단: 빈자리와 키퍼를 채운다(예산 안에서 가장 나은 자유계약)
function refill(c){
 const need=()=>!squad(c.id).some(q=>q.gk)?'gk':squad(c.id).length<8?'any':null;
 for(let t;(t=need());){
  const q=squad(null).filter(q=>t!=='gk'||q.gk).sort((a,b)=>C.mode==='manager'?fitScore(c.id,b)-fitScore(c.id,a):ovr(b)-ovr(a)).find(q=>wageAsk(q,c.id)*14<=c.money)??makePlayer(null,{level:52,gk:t==='gk',age:18});
  Object.assign(q,{club:c.id,wage:wageAsk(q,c.id),years:rint(1,3)})}}

function rollEvent(){
 if(C.pending.length||lrnd()>.3)return;
 const club=C.clubs[C.my],me=C.players.find(q=>q.pid===C.me)??{pop:Math.max(...squad(C.my).map(q=>q.pop))};
 const list=CD.events.filter(e=>e.when({club,me,C}));if(list.length)C.pending.push(one(list).id)}
function choose(i){
 const e=CD.events.find(e=>e.id===C.pending[0]),f=e?.pick[i]?.[1];if(!f)return false;
 const c=C.clubs[C.my],who=C.mode==='career'?[C.players.find(q=>q.pid===C.me)]:squad(C.my);
 c.fans=Math.max(500,c.fans+(f.fans??0));c.money+=f.money??0;
 for(const q of who){q.pop=lim(q.pop+(f.pop??0),0,100);q.morale=lim(q.morale+(f.morale??0),0,100);q.xp._=(q.xp._??0)+(f.xp??0)*.35}
 news(`${e.text}: ${e.pick[i][0]}`);C.pending.shift();return true}

const nextMatch=()=>C.schedule[C.round]?.find(m=>m.h===C.my||m.a===C.my);
// 한 라운드 진행. mine = 직접 뛴 경기 결과(없으면 모의)
function baseRound(mine){
 if(C.over||C.pending.length||C.offers.length)return false;
 const my=nextMatch();
 for(const m of C.schedule[C.round])applyResult(m,m===my&&mine?mine:simMatch(m));
 for(const q of C.players){train(q);if(q.club!=null)C.clubs[q.club].money-=q.wage}
 for(const c of C.clubs)c.money+=CD.money.sponsor;
 if(C.me)C.wallet=(C.wallet??0)+C.players.find(q=>q.pid===C.me).wage;
 if(C.mode==='manager')managerWeek();
 C.round++;
 if(C.round>=C.schedule.length)endSeason();else rollEvent();
 save();return true}

function baseSeason(){
 const t=standings();t.forEach((r,i)=>{C.clubs[r.id].money+=CD.money.prize[i];C.clubs[r.id].fans+=(4-i)*300});
 const scorer=[...C.players].sort((a,b)=>b.goals-a.goals)[0],mine=C.players.find(q=>q.pid===C.me);
 C.history.push({season:C.season,champion:t[0].id,championName:C.clubs[t[0].id].name,rank:t.findIndex(r=>r.id===C.my)+1,scorer:[scorer.name,scorer.goals],me:mine&&{apps:mine.apps,goals:mine.goals,ovr:ovr(mine)}});
 news(`우승: ${C.clubs[t[0].id].name}`);
 for(const q of[...C.players]){
  q.age++;if(q.club!=null)q.years--;
  if(q.pid!==C.me&&q.age>33&&lrnd()<(q.age-33)*.3){C.players.splice(C.players.indexOf(q),1);continue}
  if(q.club!=null&&q.years<=0&&q.pid!==C.me){
   const stay=q.club===C.my&&C.mode==='manager'?false:lrnd()<keepChance(q);
   if(stay){q.years=rint(1,3);q.wage=wageAsk(q,q.club)}else{news(`${q.name} 계약 만료`);q.club=null}}}
 for(const c of C.clubs)if(!(c.id===C.my&&C.mode==='manager'))refill(c);
 if(C.mode==='manager'){const c=C.clubs[C.my];while(squad(C.my).length<CD.squad.min||!squad(C.my).some(q=>q.gk)){const q=makePlayer(C.my,{level:52,age:18,gk:!squad(C.my).some(q=>q.gk)});q.wage=wageAsk(q,c.id)}}
 else if(mine.years<=0){
  C.offers=C.clubs.filter(c=>c.id===C.my||c.level<=ovr(mine)+mine.pop/10).map(c=>({club:c.id,wage:wageAsk(mine,c.id),years:rint(1,3)}));
  if(!C.offers.length)C.offers=[{club:C.my,wage:mine.wage,years:1}];}
 while(squad(null).length<20)makePlayer(null,{level:rint(48,62),age:rint(17,22),gk:lrnd()<.15});
 C.season++;startSeason()}
function acceptOffer(club){
 const o=C.offers.find(o=>o.club===club);if(!o)return false;
 const q=C.players.find(q=>q.pid===C.me);Object.assign(q,o);C.my=club;C.offers=[];refill(C.clubs[club]);news(`${q.name}, ${C.clubs[club].name}과 계약`);save();return true}

// 라이벌: 구단은 접전 누적, 개인은 다른 팀의 비슷한 또래·실력자
const rivalClub=()=>{const r=Object.entries(C.clubs[C.my].rival).sort((a,b)=>b[1]-a[1])[0];return r&&C.clubs[r[0]]};
function rivalPlayer(){
 const me=C.players.find(q=>q.pid===C.me);if(!me)return null;
 const gap=q=>Math.abs(ovr(q)-ovr(me))+Math.abs(q.age-me.age);
 return C.players.filter(q=>q.club!=null&&q.club!==C.my&&!q.gk).sort((a,b)=>gap(a)-gap(b))[0]}

// 저장 버전. 저장 형식을 바꾸면 숫자를 올리고 MIGRATE[이전 버전]에 변환 함수를 넣는다
const SAVE_VERSION=1,MIGRATE={};
const saveKey=()=>C.mode==='manager'?SAVE_KEY+'-manager':SAVE_KEY;
// 저장 실패 안내는 backup.js에서 한다
function save(){try{localStorage.setItem(saveKey(),JSON.stringify(C))}catch{return false}return true}
function load(text){
 try{const raw=text??localStorage.getItem(SAVE_KEY),d=JSON.parse(raw);
  if(!(d?.v>=1&&d.v<=SAVE_VERSION))return false;
  if(d.v<SAVE_VERSION){try{localStorage.setItem(SAVE_KEY+'-backup-v'+d.v,raw)}catch{}
   while(d.v<SAVE_VERSION){MIGRATE[d.v]?.(d);d.v++}}
  C=d;C.league??='kr';return true}catch{return false}}
