// 구단주 목표·해임, 시즌 시상, 첫 플레이 안내. notice.js 앞에 불러옵니다
const OWNER={start:60,warn:40,fire:25,win:2,loss:-2,hit:12,over:4,miss:-12,cup:15,offers:3};
// 상 추가: pick(선수 목록) => 수상자
const best=(list,score)=>[...list].sort((a,b)=>score(b)-score(a))[0];
const AWARD=[
 {name:'득점왕',icon:'⚽',prize:500,pick:l=>best(l,q=>q.goals)},
 {name:'최우수 선수',icon:'🏆',prize:800,pick:l=>best(l,q=>q.goals*3+q.apps+ovr(q)+(formOf(q)??6)*4)},
 {name:'신인상',icon:'🌱',prize:300,pick:l=>best(l.filter(q=>q.age<=21),q=>ovr(q)+q.goals*2+q.apps)},
 {name:'최고 수문장',icon:'🧤',prize:300,pick:l=>best(l.filter(q=>q.gk),q=>-(C.table.find(t=>t.id===q.club)?.ga??99)*3+ovr(q))}
];
// 목표 순위: 시즌 초 선수단 전력 순위에 맞춰 정한다
function goalRank(){
 if(C.goal?.season!==C.season){const avg=id=>squad(id).reduce((a,q)=>a+ovr(q),0)/(squad(id).length||1);
  const power=C.clubs.map(c=>c.id).sort((a,b)=>avg(b)-avg(a)).indexOf(C.my)+1;C.goal={season:C.season,rank:lim(power+1,2,6)}}
 return C.goal.rank}
const trust=()=>C.trust??=OWNER.start;
function modal(html,buttons){
 const m=el(`<div class="lp-back"><section>${html}</section></div>`);
 for(const[t,fn]of buttons){const b=el(`<button>${t}</button>`);b.onclick=()=>{m.remove();fn();render()};m.firstChild.append(b)}
 document.body.append(m)}
function showAwards(){const a=C.awards?.[0];if(!a)return;
 modal(`<h3>${a.season}시즌 시상식</h3>${a.list.map(w=>`<p class="${w.mine?'mine':''}">${w.icon} ${w.name}<b>${esc(w.who)}</b><small>${esc(w.club)}${w.mine?` · 상금 +${w.prize}`:''}</small></p>`).join('')}`,[['확인',()=>{C.awardSeen=a.season;save()}]])}
function showFired(){
 const offers=C.clubs.filter(c=>c.id!==C.my).sort((a,b)=>standings().length&&a.level-b.level).slice(0,OWNER.offers);
 modal('<h3>📰 감독 해임</h3><p>구단주의 신뢰를 잃었습니다. 다음 구단을 고르세요.</p>',
  offers.map(c=>[`${c.name} 부임`,()=>{Object.assign(C,{my:c.id,lineup:null,youth:[],fac:{},trust:OWNER.start,goal:null,fired:false,prep:false});C.pending=[];news(`${c.name} 감독 부임`);mtab='mhome';save()}]).concat([['첫 화면',toTitle]]))}
weekStep('season-loop',()=>{const g=C.schedule[C.round].find(m=>m.h===C.my||m.a===C.my),s=g.score;if(!s)return;
 const d=g.h===C.my?s[0]-s[1]:s[1]-s[0],before=trust();C.trust=lim(before+(d>0?OWNER.win:d<0?OWNER.loss:0),0,100);
 if(before>=OWNER.warn&&C.trust<OWNER.warn)news('구단주 경고: 성적이 나아지지 않으면 해임될 수 있음')});
seasonStep('season-loop',kept=>{
 if(!kept)return;const{season,target,rank,cup,list}=kept;
 for(const w of list)if(w.mine)C.clubs[C.my].money+=w.prize;
 C.awards=[{season,list},...(C.awards??[])].slice(0,20);
 C.trust=lim(trust()+(rank<=target?OWNER.hit+(target-rank)*OWNER.over:(rank-target)*OWNER.miss)+(cup?OWNER.cup:0),0,100);
 news(`구단주 평가: 목표 ${target}위, 결과 ${rank}위 (신뢰도 ${C.trust})`);
 // 3명으로 시작한 첫 시즌은 재건 기간: 해임하지 않는다
 if(C.rebuild){delete C.rebuild;if(C.trust<OWNER.warn){C.trust=OWNER.warn;news('구단주: 첫 시즌은 재건 기간으로 보고 기회를 더 줍니다')}}
 else if(C.trust<OWNER.fire){C.fired=true;delete C.stove}},
 ()=>{if(C?.mode!=='manager')return;
 const season=C.season,target=goalRank(),rank=standings().findIndex(x=>x.id===C.my)+1,cup=C.cup?.champion===C.my;
 const list=AWARD.map(a=>{const q=a.pick(C.players.filter(p_=>p_.club!=null));return q&&{name:a.name,icon:a.icon,prize:a.prize,who:q.name,mine:q.club===C.my,club:C.clubs[q.club].name}}).filter(Boolean);
 return{season,target,rank,cup,list}});
watchMatch=layer('watchMatch','season-loop',watchMatch,loopWatch=>()=>C.fired?showFired():loopWatch());
// ── 첫 플레이 안내. 단계 추가: [탭, 제목, 설명]
const GUIDE=[
 ['mhome','홈','경기를 진행하는 곳입니다. 경기 뒤에는 훈련·휴식·건너뛰기 중 하나를 골라야 다음 경기가 열립니다.'],
 ['cal','일정','시즌 대진, 상대 성향, 이적시장 기간, 구단주 목표를 확인합니다.'],
 ['msquad','스쿼드','선수 상태를 보고 포메이션과 전술, 채를 정합니다.'],
 ['market','이적','이적시장 기간에 선수를 영입합니다. 주급까지 감당할 수 있는지 보세요.'],
 ['mgrow','육성','주간 훈련 일정, 유스, 장비 강화를 관리합니다.'],
 ['club','구단','시설에 투자하면 수익, 성장, 회복이 좋아집니다.']
];
let guideAt=-1;
function showGuide(i){guideAt=i;const[tab_,title,text]=GUIDE[i];mtab=tab_;render();
 const done=()=>{C.guided=true;guideAt=-1;mtab='mhome';save()};
 modal(`<h3>${i+1}/${GUIDE.length} · ${title}</h3><p>${text}</p>`,i<GUIDE.length-1?[['다음',()=>showGuide(i+1)],['건너뛰기',done]]:[['시작하기',done]]);
 document.body.lastElementChild.classList.add('guide')}
MVIEW.cal=layer('MVIEW.cal','season-loop',MVIEW.cal,loopCal=>()=>{loopCal();if(fmTab.cal!==2)return;for(const s of main.querySelectorAll(':scope>section'))s.remove();
 card('구단주 목표',`<p>리그 ${goalRank()}위 이내 · 현재 ${standings().findIndex(x=>x.id===C.my)+1}위</p>${bar('신뢰도',trust(),100)}<p>시즌이 끝날 때 ${OWNER.fire} 미만이면 해임됩니다</p>`);
 card('역대 시상',(C.awards??[]).map(a=>`<p><b>${a.season}시즌</b> ${a.list.map(w=>`${w.icon}${esc(w.who)}`).join(' ')}</p>`).join('')||'<p>첫 시즌을 마치면 기록됩니다</p>').append(B('안내 다시 보기',()=>setTimeout(()=>showGuide(0))))});
renderStep('season-loop',()=>{
 if(appScreen!=='manager'||!C||spectating||document.querySelector('.lp-back'))return;
 if(C.fired)showFired();
 else if(C.awards?.[0]&&C.awardSeen!==C.awards[0].season)showAwards();
 else if(!C.guided&&guideAt<0&&C.season===1&&C.round===0)showGuide(0)});
