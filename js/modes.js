// 첫 화면(모드 선택)과 감독 모드. career-ui.js 다음에 불러옵니다
const MKEY=SAVE_KEY+'-manager';
let appScreen='title',mtab='mhome',note='',asked={},clubDraft={club:0,name:''};
const keyOf=m=>m==='manager'?MKEY:SAVE_KEY;
function enter(mode){appScreen=mode;C=null;draft=null;tab='home';mtab='mhome';note='';asked={};
 let t=null;try{t=localStorage.getItem(keyOf(mode))}catch{}if(t)load(t)}
const toTitle=()=>{appScreen='title';C=null};

// 컵: 8강부터 단판 승부, 무승부는 승부차기
function cupState(){if(C.cup?.season!==C.season)C.cup={season:C.season,alive:C.clubs.map(c=>c.id).sort(()=>lrnd()-.5),log:[],champion:null};return C.cup}
function baseWeek(){
 const c=C.clubs[C.my];for(const f of CD.facility){const lv=C.fac?.[f.id]??0;if(lv)f.week(lv,c,squad(C.my))}
 const name=CD.cup.rounds[C.round];if(!name)return;
 // 우리 팀이 남아 있으면 관전/결과만 보기를 고를 때까지 라운드를 미룬다
 if(cupState().alive.includes(C.my))C.cupTie=name;else playCup(name)}
// mine: 우리 컵 경기의 [홈, 원정] 점수. 없으면 모의
function playCup(name,mine){
 const cup=cupState(),next=[];
 for(let i=0;i<cup.alive.length;i+=2){const m={h:cup.alive[i],a:cup.alive[i+1]},my=m.h===C.my||m.a===C.my,[x,y]=my&&mine?mine:simMatch(m).score;
  // 무승부는 승부차기: 5번씩, 같으면 서든데스
  let pk=null;if(x===y){pk=[0,0];for(let k=0;k<5||pk[0]===pk[1];k++){pk[0]+=lrnd()<.75;pk[1]+=lrnd()<.75}}
  const w=(pk?pk[0]>pk[1]:x>y)?m.h:m.a;next.push(w);C.clubs[w].money+=CD.cup.win;
  if(my)news(`컵 ${name}: ${C.clubs[m.h].name} ${x}:${y} ${C.clubs[m.a].name}${pk?` (승부차기 ${pk[0]}:${pk[1]})`:''}, ${C.clubs[w].name} 승`);
  cup.log.push({name,h:m.h,a:m.a,x,y,w,pk});if(my)cup.show=cup.log.at(-1)}
 cup.alive=next;delete C.cupTie;
 if(next.length===1){cup.champion=next[0];C.clubs[next[0]].money+=CD.cup.champion;news(`컵 우승: ${C.clubs[next[0]].name}`)}}
function cupMatch(){const a=cupState().alive,i=a.indexOf(C.my)&~1;return{h:a[i],a:a[i+1]}}

const nm=id=>C.clubs[id].name;
const newsCard=()=>card('소식',C.news.slice(0,6).map(n=>`<p>${n.s}시즌 ${esc(n.t)}</p>`).join(''));
const MVIEW={
 new(){
  banner('title','감독 부임','맡을 구단을 정하세요');const c=card('새 구단');
  dropdown(c,'리그',Object.entries(LEAGUES).filter(([,v])=>v.start).map(([k,v])=>[k,`${v.name} (AI ${v.ovr})`]),pickedLeague,v=>{pickLeague(v);render()});
  dropdown(c,'연고 구단',CD.clubs.map((v,i)=>[i,v]),clubDraft.club,v=>clubDraft.club=+v);
  const n=el(`<label>구단 이름 (비우면 기본 이름)<input maxlength="12" value="${esc(clubDraft.name)}"></label>`);n.lastChild.oninput=e=>clubDraft.name=e.target.value;c.append(n);
  dock().append(B('첫 화면',toTitle),B('감독 시작',()=>{newCareer({mode:'manager',club:clubDraft.club});const name=clubDraft.name.replace(/[<>&"]/g,'').trim();if(name)C.clubs[C.my].name=name;Object.assign(C,{form:'1-2-1',tactic:'균형',fac:{}});save()},'hot'))},
 mhome(){
  const c=C.clubs[C.my],m=nextMatch(),cup=cupState();
  banner('home',c.name,`${C.season}시즌 ${C.round+1}라운드`);
  main.append(el(`<div class="chips"><span>자금 <b>${Math.round(c.money)}</b></span><span>팬 <b>${Math.round(c.fans)}</b></span></div>`));
  if(C.pending.length){const e=CD.events.find(e=>e.id===C.pending[0]),o=card(e.text);e.pick.forEach(([t],i)=>o.append(B(t,()=>choose(i))));return}
  card('다음 리그 경기',`<div class="vs"><b>${c.name}</b><i>VS</i><b>${nm(m.h===C.my?m.a:m.h)}</b></div><p>${m.h===C.my?'홈':'원정'} 경기, ${C.form}, ${C.tactic}</p>`);
  card('리그 순위',`<table>${standings().map((r,i)=>`<tr class="${r.id===C.my?'me':''}"><td>${i+1}<td>${nm(r.id)}<td>${r.w}-${r.d}-${r.l}<td>${r.gf}:${r.ga}<td>${r.pts}`).join('')}</table>`);
  card('컵 대회',cupBracket());
  newsCard();dock().append(B('▶ 경기 시뮬레이션',watchMatch,'hot'),B('결과만 보기',()=>{const r=C.round,s=C.season;playRound();const g=C.season===s&&C.schedule[r].find(m=>m.h===C.my||m.a===C.my);note=g?`${nm(g.h)} ${g.score[0]} : ${g.score[1]} ${nm(g.a)}`:'시즌이 끝났습니다'}));
  if(note)main.prepend(el(`<section><h3>${note}</h3></section>`))},
 msquad(){VIEW.squad();const seg=el('<div class="seg"></div>');for(const v of Object.keys(CD.tacticSim))seg.append(B(v,()=>{C.tactic=v;save()},C.tactic===v?'on':''));main.prepend(seg)},
 market(){
  const open=transferOpen();card(open?'이적 시장 열림':'이적 시장 닫힘',`<p>${open?'':'개막 전과 '+(CD.halfSeason+1)+'라운드 전에 열립니다. '}자금 ${Math.round(C.clubs[C.my].money)}</p>${note?`<p>${esc(note)}</p>`:''}`);
  const own=card('내 선수 계약');
  for(const q of squad(C.my)){const w=wageAsk(q,C.my),row=el(`<p>${esc(q.name)} ${ovr(q)}, ${q.age}세, 주급 ${q.wage}, 남은 ${q.years}년</p>`);
   row.append(B(`재계약 (${w})`,()=>{renew(q.pid,w);save()}),B('방출',()=>{note=release(q.pid)?`${q.name} 방출`:'최소 인원이라 방출할 수 없음';save()},'danger'));own.append(row)}
  if(!open)return;const list=card('영입 후보');
  for(const q of C.players.filter(q=>q.club!==C.my).sort((a,b)=>ovr(b)-ovr(a)).slice(0,20)){const w=asked[q.pid]??wageAsk(q,C.my),fee=q.club==null?0:value(q);
   list.append(B(`${esc(q.name)} ${ovr(q)}<small>${q.gk?'키퍼':q.tend}, ${q.age}세, ${q.club==null?'자유계약':nm(q.club)}, 이적료 ${fee}, 주급 ${w}</small>`,asking(`<b>${q.name}</b> 영입<br>이적료 ${fee} · 주급 ${w}`,()=>{const r=offer(q.pid,w);if(r.ask)asked[q.pid]=r.ask;note=r.ok?`${q.name} 영입 완료`:`${q.name}: ${r.why}${r.ask?` (요구 ${r.ask}, 다시 누르면 수락)`:''}`;save()})))}},
 club(){
  const c=C.clubs[C.my];C.fac??={};card('구단 시설',`<p>자금 ${Math.round(c.money)}</p>`);
  for(const f of CD.facility){const lv=C.fac[f.id]??0,cost=f.cost*(lv+1),s=card(`${f.name} ${lv}/${f.max}`,`<p>${f.desc}</p>`);
   const b=B(lv<f.max?`투자 (${cost})`:'최고 단계',asking(`시설 투자 ◆ ${cost}`,()=>{c.money-=cost;C.fac[f.id]=lv+1;save()}));b.disabled=lv>=f.max||c.money<cost;s.append(b)}
  card('역대 기록',C.history.map(h=>`<p>${h.season}시즌 ${h.rank}위, 리그 우승 ${esc(h.championName??nm(h.champion))}${h.scorer?` · 득점왕 ${esc(h.scorer[0])} ${h.scorer[1]}골`:''}</p>`).join('')||'<p>첫 시즌을 마치면 기록됩니다</p>');
  const d=card('메뉴');d.append(B('첫 화면',toTitle),B(wipe?'한 번 더 누르면 새로 시작':'새 구단 (저장 덮어씀)',()=>{if(wipe){C=null;wipe=false}else wipe=true},'danger'))}
};
const baseOpt=VIEW.opt;VIEW.opt=()=>{baseOpt();card('모드').append(B('첫 화면',toTitle))};

drawBase=function(){
 root.classList.toggle('title-on',appScreen==='title');
 if(appScreen==='career'){drawCareer();if(!C||C.mode!=='career')main.append(B('첫 화면',toTitle));return}
 const v=appScreen==='title'?'title':C?mtab:'new',y=main.dataset.v===v?main.scrollTop:0;main.innerHTML='';nav.innerHTML='';main.dataset.v=v;
 if(v==='title'){const t=el('<div class="modes"></div>');
  for(const[m,name,desc]of[['manager','감독 모드','스쿼드와 구단을 꾸리고 리그와 컵에 도전'],['career','커리어 모드','직접 선수가 되어 커리어를 이어가기']]){
   let has=false;try{has=!!localStorage.getItem(keyOf(m))}catch{}
   t.append(B(`<b>${name}</b><span>${desc}</span><small>${has?'이어하기':'새로 시작'}</small>`,()=>enter(m),m))}
  main.append(t);return}
 MVIEW[v]();main.scrollTop=y;
 if(C&&v!=='new')for(const[k,t]of[['mhome','홈'],['msquad','스쿼드'],['market','이적'],['club','구단']])nav.append(B(t,()=>{mtab=k;note='';wipe=false},k===mtab?'on':''))};
openCareer();
