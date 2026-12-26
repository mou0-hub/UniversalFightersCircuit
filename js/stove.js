// 스토브리그: 시즌 결산 → 재계약 → 이적시장 3주 → 개막 준비. mgr-ux.js 다음에 불러옵니다
const STOVE={weeks:3,raise:1.1,benched:1.2,benchApps:7,unhappy:45,discount:.9,loyal:75,aiSign:3,steps:['시즌 결산','재계약','이적시장','개막 준비']};
seasonStep('stove',kept=>{
 if(!kept)return;const{mine,rank,champ,season,info}=kept;
 const left=squad(C.my),has=id=>left.find(q=>q.pid===id);
 for(const i of info)if(i.exp&&has(i.pid))has(i.pid).years=0;
 C.departed=[];C.prep=false;
 C.stove={step:0,week:1,log:[],apps:Object.fromEntries(info.map(i=>[i.pid,i.apps])),
  report:{goal:C.goal?.season===season?C.goal.rank:4,season,rank,champ,money:Math.round(C.clubs[C.my].money),retired:info.filter(i=>!has(i.pid)).map(i=>i.name),
   scorers:[...info].sort((a,b)=>b.goals-a.goals).slice(0,3).filter(i=>i.goals),grown:[...info].sort((a,b)=>b.up-a.up).slice(0,3).filter(i=>i.up)}};
 mtab='mhome';fmTab.mhome=0},
 ()=>{if(C?.mode!=='manager')return;
 const mine=squad(C.my),rank=standings().findIndex(x=>x.id===C.my)+1,champ=C.clubs[standings()[0].id].name,season=C.season;
 const info=mine.map(q=>({pid:q.pid,name:q.name,apps:q.apps,goals:q.goals,up:q.up??0,exp:q.years<=1}));
 for(const q of mine)if(q.years<=1)q.years=2; // 결정 전까지는 팀에 남는다;
 return{mine,rank,champ,season,info}});
// 스토브리그 중에는 경기를 진행할 수 없다
{watchMatch=layer('watchMatch','stove',watchMatch,w=>()=>C?.stove?toast('스토브리그를 먼저 마쳐 주세요'):w())}
const pending=()=>squad(C.my).filter(q=>q.years<=0);
// 요구 주급: 기본 인상분, 출전이 적었으면 더 요구. 사기가 낮으면 거절
function demand(q){const benched=(C.stove.apps[q.pid]??0)<STOVE.benchApps,no=(q.morale??70)<STOVE.unhappy;
 return{no,wage:Math.ceil(wageAsk(q,C.my)*STOVE.raise*(benched?STOVE.benched:1)),why:no?'사기가 낮아 팀을 떠나려 함':benched?'출전 기회가 적어 더 높은 주급 요구':'성적에 따른 인상 요구'}}
function sign(q,wage){Object.assign(q,{wage,years:2,morale:lim((q.morale??70)+5,0,100)});news(`${q.name} 재계약 (주급 ${wage})`);save();render()}
function aiWeek(){
 const log=[];
 for(const c of C.clubs.filter(c=>c.id!==C.my).sort(()=>lrnd()-.5).slice(0,STOVE.aiSign)){
  const own=squad(c.id),worst=own.filter(q=>!q.gk).sort((a,b)=>ovr(a)-ovr(b))[0],best=squad(null).filter(q=>!q.gk).sort((a,b)=>ovr(b)-ovr(a))[0];
  if(!best||(own.length>=8&&(!worst||ovr(best)<=ovr(worst)))||c.money<wageAsk(best,c.id)*14)continue;
  if(own.length>=8)worst.club=null;
  Object.assign(best,{club:c.id,wage:wageAsk(best,c.id),years:rint(1,3)});log.push(`${c.name} ← ${best.name} ${ovr(best)}`);news(`${c.name}, ${best.name} 영입`)}
 return log}
function release_all(){for(const q of pending()){q.club=null;news(`${q.name} 계약 만료로 이탈`)}}
function nextStep(){
 const s=C.stove;
 if(s.step===1){release_all()}
 if(s.step===2&&s.week<=STOVE.weeks){s.log=aiWeek();s.week++;if(s.week<=STOVE.weeks){save();render();return}}
 s.step++;
 if(s.step>3){
  while(squad(C.my).length<CD.squad.min||!squad(C.my).some(q=>q.gk)){const q=makePlayer(C.my,{level:52,age:18,gk:!squad(C.my).some(q=>q.gk)});q.wage=wageAsk(q,C.my)}
  C.lineup=null;delete C.stove;news(`${C.season}시즌 준비 완료`)}
 mtab='mhome';save();render()}
const head=()=>{const s=C.stove,list=squad(C.my);return el(`<div class="st-head"><ol>${STOVE.steps.map((n,i)=>`<li class="${i===s.step?'on':i<s.step?'done':''}"><i>${i<s.step?'✓':i+1}</i>${n}${i===2&&s.step===2?` ${s.week}/${STOVE.weeks}주`:''}</li>`).join('')}</ol><p>자금 <b>${Math.round(C.clubs[C.my].money)}</b> · 주급 합계 <b>${list.reduce((a,q)=>a+q.wage,0)}</b> · 선수단 <b>${list.length}/${CD.squad.max}</b></p></div>`)};
const btn_=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=fn;return b};
function stoveHome(){
 const s=C.stove,r=s.report;main.innerHTML='';main.classList.remove('mx-home');main.classList.add('st-main');main.append(head());
 const body=el('<div class="st-body"></div>'),foot=el('<div class="st-foot"></div>');main.append(body,foot);
 const box=(t,h)=>body.appendChild(el(`<section><h3>${t}</h3>${h}</section>`));
 const rows=(a,f)=>a.length?a.map(f).join(''):'<p>없음</p>';
 if(s.step===0){
  box(`${r.season}시즌 ${r.rank}위`,`<p>우승: ${r.champ}</p><p>구단주 목표 ${r.rank<=r.goal?'달성':'실패'}</p><p>현재 자금 <b>${r.money}</b></p>`);
  box('득점 · 성장',rows(r.scorers,i=>`<p><b>${esc(i.name)}</b> ${i.goals}골</p>`)+rows(r.grown,i=>`<p>${esc(i.name)} 능력치 +${i.up}</p>`));
  box('은퇴',rows(r.retired,n=>`<p>${esc(n)}</p>`));
  foot.append(btn_(`재계약 시작 (만료 ${pending().length}명)`,nextStep,'hot'))}
 else if(s.step===1){
  const list=pending(),wrap_=box(`만료 선수 ${list.length}명`,list.length?'':'<p>모든 결정을 마쳤습니다</p>');wrap_.className='st-wide';
  for(const q of list){const d=demand(q),low=Math.ceil(d.wage*STOVE.discount),row=el(`<div class="mx-row"><div><b>${esc(q.name)}</b> <em>${ovr(q)}</em><small>${q.age}세 · ${q.gk?'키퍼':q.tend} · 지난 시즌 ${s.apps[q.pid]??0}경기</small><small>${d.why}</small></div></div>`);
   if(!d.no){row.append(btn_(`요구 수락<small>주급 ${d.wage}</small>`,()=>sign(q,d.wage),'hot'),
     btn_(`낮춰 제안<small>주급 ${low}</small>`,()=>{if((q.morale??70)>=STOVE.loyal)sign(q,low);else{q.morale=lim((q.morale??70)-12,0,100);toast(`${q.name} 거절: 사기 하락`);save();render()}}))}
   row.append(btn_('보내기',()=>{q.club=null;news(`${q.name} 계약 만료로 이탈`);save();render()}));wrap_.append(row)}
  foot.append(btn_(list.length?`남은 ${list.length}명 내보내고 이적시장으로`:'이적시장으로',nextStep,list.length?'':'hot'))}
 else if(s.step===2){
  const free=squad(null).sort((a,b)=>ovr(b)-ovr(a)).slice(0,5);
  box('자유계약 주요 선수',rows(free,q=>`<p><b>${esc(q.name)}</b> ${ovr(q)} · ${q.gk?'키퍼':q.tend} · ${q.age}세</p>`));
  box('다른 구단 소식',s.log.length?rows(s.log,t=>`<p>${esc(t)}</p>`):'<p>주를 넘기면 AI 구단의 영입 소식이 나옵니다</p>');
  foot.append(btn_('선수 영입하러 가기',()=>{mtab='market';render()},'hot'),btn_(s.week<STOVE.weeks?'다음 주로':'이적시장 마감',nextStep))}
 else{
  const list=squad(C.my),gk=list.some(q=>q.gk);
  box('선수단 점검',`<p>${list.length>=8?'✔':'⚠'} 인원 ${list.length}명 (권장 8명)</p><p>${gk?'✔ 키퍼 있음':'⚠ 키퍼 없음'}</p>${list.length<CD.squad.min||!gk?'<p>부족한 자리는 18세 신인이 자동으로 채웁니다</p>':''}`);
  box('주전 후보',rows([...list].sort((a,b)=>ovr(b)-ovr(a)).slice(0,5),q=>`<p><b>${esc(q.name)}</b> ${ovr(q)} · 계약 ${q.years}년</p>`));
  foot.append(btn_('영입 더 하기',()=>{mtab='market';render()}),btn_(`${C.season}시즌 시작`,nextStep,'hot'))}
}
renderStep('stove',()=>{main.classList.remove('st-main');if(!(appScreen==='manager'&&C?.stove))return;
 if(mtab==='mhome')stoveHome();
 else main.prepend(btn_(`‹ 스토브리그로 돌아가기 (${STOVE.steps[C.stove.step]})`,()=>{mtab='mhome';render()},'st-back'))});
render();
