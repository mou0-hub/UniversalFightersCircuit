// 화면 흐름: 하단 탭 5개, 홈 우선순위, 라운드 변화 요약, 스쿼드 체력 표시
const GROUPS=[['홈','⌂',[['홈','mhome',0]]],
 ['스쿼드','▦',[['스쿼드','msquad']]],
 ['선수','☺',[['선수','players']]],
 ['리그','♕',[['일정','cal'],['순위','mhome',1],['컵','mhome',2],['소식','mhome',3],['이적','market']]],
 ['더보기','≡',[['더보기','more'],['구단','club']]]];
const atPage=([,v,i])=>mtab===v&&(i==null||(fmTab.mhome??0)===i);
const goPage=([,v,i])=>{mtab=v;if(i!=null)fmTab.mhome=i;note=''};
// 이번 라운드 손익: 경기 결과와 상관없이 정해진 돈. 티켓은 홈 경기만, 승리·무승부 수당은 따로
function roundMoney(c){const m=C.schedule[C.round]?.find(m=>m.h===C.my||m.a===C.my),home=m?.h===C.my;
 const ticket=home?Math.round(c.fans*CD.money.ticket):0,stadium=Math.round(c.fans*.01*(C.fac?.stadium??0)),wage=squad(C.my).reduce((s,q)=>s+q.wage,0);
 return{home,ticket,stadium,wage,net:ticket+stadium+CD.money.sponsor-wage}}
MVIEW.more=()=>{const c=C.clubs[C.my],n=v=>Math.round(v).toLocaleString(),r=roundMoney(c),sign=v=>(v>0?'+':v<0?'−':'')+n(Math.abs(v)),word=v=>v>0?'흑자':v<0?'적자':'본전';
 const g=el(`<div class="fl-more"><header><small>${C.season}시즌 ${C.round+1}라운드</small><h2>${esc(c.name)}</h2></header><dl>${[['보유 자금',n(c.money)],['팬',n(c.fans)+'명'],[r.home?'홈 경기 티켓 수입':'티켓 수입 (원정)',sign(r.ticket)],...(r.stadium?[['경기장 시설 수입',sign(r.stadium)]]:[]),['라운드 후원금','+'+n(CD.money.sponsor)],['선수단 주급 합계',sign(-r.wage)]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><section class="fl-net ${r.net<0?'minus':''}"><small>이번 라운드 예상 손익 (패배 기준)</small><b>${word(r.net)} ${sign(r.net)}</b><p>${[['승리',CD.money.win],['무승부',CD.money.draw]].map(([k,v])=>`${k}하면 ${word(r.net+v)} ${sign(r.net+v)}`).join(' · ')}</p></section></div>`);
 const b=B('',()=>goPage(GROUPS[4][2][1]),'fl-link');b.innerHTML='<i>🏟</i><span><b>구단 관리</b><small>시설에 투자해 팬과 수입을 늘립니다</small></span>';g.append(b);main.append(g)};
// ── 라운드 변화: 훈련과 경기를 합쳐 지난번 이후 달라진 것
const snapshot=()=>Object.fromEntries(squad(C.my).map(q=>[q.pid,{s:{...q.stat},hurt:q.hurt??0}]));
// playRound는 덮어쓰지 않고, 화면을 그릴 때 라운드가 바뀌었는지 보고 비교한다
function trackChanges(){
 const key=C.season*100+C.round;if(C.snap?.key===key)return;
 if(C.snap?.d)C.changes=squad(C.my).map(q=>{const a=C.snap.d[q.pid];if(!a)return null;
  const d=Object.keys(q.stat).map(k=>[k,q.stat[k]-a.s[k]]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]),hurt=(q.hurt??0)>0&&!a.hurt;
  return d.length||hurt?{name:q.name,d,hurt}:null}).filter(Boolean);
 C.snap={key,d:snapshot()};save()}
function changeCard(){
 if(!C.changes?.length)return null;
 return el(`<section class="fl-changes"><h3>지난 라운드 변화</h3>${C.changes.map(c=>`<p><b>${esc(c.name)}</b>${c.hurt?'<i class="down">🚑 부상</i>':''}${c.d.slice(0,4).map(([k,v])=>`<i class="${v>0?'up':'down'}">${k} ${v>0?'+':''}${v}</i>`).join('')}${c.d.length>4?`<small>외 ${c.d.length-4}</small>`:''}</p>`).join('')}</section>`)}
// ── 홈: 진행도 → 다음 경기와 시작 버튼 → 할 일 → 변화 → 나머지
function arrangeHome(){
 const head=main.querySelector(':scope>.th-head');if(!head||(fmTab.mhome??0)!==0||C.pending.length)return;
 main.querySelector(':scope>.th-short')?.remove();
 const total=C.schedule.length,bar_=el(`<div class="fl-progress"><span>${Math.min(C.round,total)} / ${total} 라운드</span><i><b style="width:${Math.min(100,C.round/total*100)}%"></b></i></div>`);
 const next=main.querySelector(':scope>.fm-prep')??[...main.querySelectorAll(':scope>section')].find(s=>/다음|컵/.test(s.querySelector('h3')?.textContent??'')),dock_=main.querySelector(':scope>.dock');
 head.after(...[bar_,next,dock_].filter(Boolean));
 const ch=changeCard();if(ch){const todo=[...main.querySelectorAll(':scope>section')].find(s=>s.textContent.includes('확인할 일'));todo?todo.after(ch):main.append(ch)}}
// ── 스쿼드 카드: 체력과 부상
function squadMarks(){for(const n of main.querySelectorAll('.tk')){const name=n.querySelector('span')?.textContent,q=squad(C.my).find(q=>q.name===name);if(!q||n.querySelector('.fl-fit'))continue;
 n.append(el(`<em class="fl-fit ${q.fit<60?'low':''}">${q.hurt?'🚑':''} 체력 ${Math.round(q.fit)}</em>`))}}
renderStep('flow',()=>{
 if(appScreen!=='manager'||!C||spectating||C.fired)return;
 trackChanges();nav.innerHTML='';
 for(const[title,icon,pages]of GROUPS){const on=pages.some(atPage)||(title==='홈'&&['mgrow','shop'].includes(mtab));nav.append(B(`<b>${icon}</b><br>${title}`,()=>goPage(pages[0]),on?'on':''));
  // 리그·더보기 안에서는 위쪽 버튼으로 바로 이동
  if(on&&pages.length>1){const seg=el('<div class="fl-seg"></div>');for(const p of pages.slice(title==='더보기'?1:0))seg.append(B(p[0],()=>goPage(p),atPage(p)?'on':''));if(mtab!=='more')main.prepend(seg)}}
 if(mtab==='mhome')arrangeHome();if(mtab==='msquad')squadMarks()});
render();
