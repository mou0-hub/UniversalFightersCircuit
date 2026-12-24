// 주간 훈련 일정, 리그 캘린더, 강화소 화면. fm.js 다음에 불러옵니다
const DAYS=['월','화','수','목','금'];
// 훈련 추가: 항목을 넣으면 자동 적용. load 피로(음수는 회복)
const LESSON={
 '휴식':{icon:'🛌',load:-4,stats:[]},
 '슛 연습':{icon:'🎯',load:3,stats:['슛파워','골결정력','중거리슛','커브']},
 '패스 게임':{icon:'🔁',load:2,stats:['짧은패스','긴패스','판단','터치']},
 '스프린트':{icon:'⚡',load:4,stats:['속도','가속도','민첩']},
 '웨이트':{icon:'🏋️',load:4,stats:['몸싸움','밸런스','지구력']},
 '수비 전술':{icon:'🛡️',load:3,stats:['태클','슬라이딩','블로킹','적극성','반응속도']}
};
// 특성: lesson 훈련을 n번 성공하면 획득
const TRAIT=[['감아차기 장인','슛 연습',20,'커브'],['조율사','패스 게임',20,'판단'],['번개발','스프린트',20,'가속도'],['철벽 체구','웨이트',20,'몸싸움'],['읽는 수비','수비 전술',20,'반응속도']];
const PLAN={슈터:['슛 연습','스프린트','슛 연습','휴식','패스 게임'],스트라이커:['슛 연습','웨이트','스프린트','휴식','슛 연습'],커맨더:['패스 게임','수비 전술','패스 게임','휴식','슛 연습'],
 드리블러:['스프린트','패스 게임','스프린트','휴식','슛 연습'],파이터:['웨이트','수비 전술','웨이트','휴식','수비 전술'],기본:['수비 전술','패스 게임','스프린트','휴식','웨이트']};
const rec=q=>[...(PLAN[q.tend]??PLAN.기본)];
const weekPlan=q=>q.days??=rec(q);
function doWeek(q){
 q.log=[];q.delta={};const before={...q.stat};if(q.hurt>0){q.hurt--;q.fit=Math.min(q.fit,55);return}
 q.prog??={};q.done??={};q.traits??=[];
 weekPlan(q).forEach(name=>{const l=LESSON[name]??LESSON.휴식;q.fit=lim(q.fit-l.load,30,100);
  if(!l.stats.length){q.log.push('휴');return}
  if(lrnd()<l.load*(100-q.fit)/4000){q.hurt=rint(1,3);q.log.push('부상');news(`${q.name} 훈련 중 부상 (${q.hurt}주)`);return}
  const good=q.fit/100*(.5+(q.morale??70)/200),roll=lrnd(),res=roll<good*.2?'대':roll<good?'성':'실';q.log.push(res);if(res==='실'||q.hurt)return;
  q.done[name]=(q.done[name]??0)+1;
  const n=one(l.stats),room=Math.max(0,q.pot-ovr(q));
  q.prog[n]=(q.prog[n]??0)+(res==='대'?2:1)*Math.min(1,room/15)*(q.age<22?.3:q.age<28?.2:.08)*(1+(C.fac?.training??0)*.1);
  if(q.prog[n]>=1){q.prog[n]--;q.stat[n]=lim(q.stat[n]+1);q.up=(q.up??0)+1;if(q.up%5===0)q.point=(q.point??0)+1}});
 for(const[t,l,n,s]of TRAIT)if((q.done[l]??0)>=n&&!q.traits.includes(t)){q.traits.push(t);q.stat[s]=lim(q.stat[s]+4);news(`${q.name} 특성 획득: ${t}`)}
 for(const k in q.stat)if(q.stat[k]>before[k])q.delta[k]=q.stat[k]-before[k]}
const planWeek=managerWeek;
managerWeek=function(){for(const q of squad(C.my))delete q.plan;planWeek();C.prep=true};
// ── 훈련 주간: 경기 뒤에는 훈련·휴식·건너뛰기 중 하나를 골라야 다음 경기가 열린다
// 선택 추가: 항목을 넣으면 홈 버튼에 자동 반영
const PREP={
 '🏋️ 훈련 진행':{desc:'짜 둔 주간 일정대로 훈련. 성장하지만 체력이 들고 부상 위험이 있음',run(list){list.forEach(doWeek);
  const n=r=>list.reduce((a,q)=>a+(q.log??[]).filter(x=>x===r).length,0),hurt=list.filter(q=>q.hurt).map(q=>q.name);
  return`훈련 완료: 대성공 ${n('대')} · 성공 ${n('성')} · 실패 ${n('실')}${hurt.length?' · 부상 '+hurt.join(', '):''}`}},
 '🛌 전원 휴식':{desc:'성장은 없고 체력 +25, 사기 +4',run(list){for(const q of list){q.fit=lim(q.fit+25,30,100);q.morale=lim((q.morale??70)+4,0,100);q.log=[];if(q.hurt>0)q.hurt--}return'휴식 완료: 체력과 사기 회복'}},
 '⏭ 건너뛰기':{desc:'추가 효과 없이 다음 경기 준비',run(list){for(const q of list){q.log=[];if(q.hurt>0)q.hurt--}return'훈련 주간을 건너뜀'}}
};
const prepRound=playRound;playRound=m=>isMgr()&&C.prep?false:prepRound(m);
const prepWatch=watchMatch;watchMatch=()=>C.prep?toast('훈련 주간을 먼저 마쳐 주세요'):prepWatch();
const prepHome=MVIEW.mhome;
MVIEW.mhome=()=>{prepHome();if(!C.prep)return;
 main.querySelector(':scope>.dock')?.remove();if(C.pending.length||(fmTab.mhome??0)!==0)return;
 const list=squad(C.my),avg=Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length),hurt=list.filter(q=>q.hurt).length;
 const c=card('📋 훈련 주간',`<p>이번 주를 마쳐야 다음 경기가 열립니다</p>${bar('평균 체력',avg,100)}<p>부상 ${hurt}명</p>`);c.classList.add('fm-prep');
 for(const[n,p]of Object.entries(PREP))c.append(B(`${n}<small>${p.desc}</small>`,()=>{note=p.run(squad(C.my));C.prep=false;save()},n.includes('훈련')?'hot':''));
 c.append(B('훈련 일정 수정',()=>{mtab='mgrow';fmTab.mgrow=0}));
 main.querySelector('.fm-tabs').after(c)};
// ── 훈련 화면: 선수 → 훈련 선택 → 요일에 배치
let trainPid=null,brush='슛 연습';
GROW.훈련=()=>{
 const list=squad(C.my),q=list.find(x=>x.pid===trainPid)??list[0],days=weekPlan(q);
 const who=el('<div class="fm-row"></div>');for(const x of list)who.append(B(`<b>${esc(x.name)}</b><small><em>${ovr(x)}</em> · 체력 ${Math.round(x.fit)}${x.hurt?' 🚑':''}${x.point?' ⭐':''}</small>`,()=>trainPid=x.pid,x===q?'on':''));main.append(who);
 const c=card(`${esc(q.name)} 주간 일정`,`<p>${q.age}세 · ${q.tend} · 종합 <em>${ovr(q)}</em> / 잠재 ${q.pot}${q.hurt?` · 부상 ${q.hurt}주`:''}</p>${bar('체력',q.fit,100)}`),wk=el('<div class="fm-week"></div>');
 days.forEach((n,i)=>wk.append(B(`<small>${DAYS[i]}</small><i>${LESSON[n].icon}</i><b>${n}</b><em>${q.log?.[i]??''}</em>`,()=>{days[i]=brush;save()})));c.append(wk);
 c.append(B('추천 일정',()=>{q.days=rec(q);save()}),B('전원 추천 일정',()=>{for(const x of list)x.days=rec(x);save()},'hot'));
 const p=card('훈련 고르기 → 요일 누르기');for(const[n,l]of Object.entries(LESSON))p.append(B(`${l.icon} ${n}<small>${l.stats.join(' · ')||'체력 회복'} · 피로 ${l.load}</small>`,()=>brush=n,brush===n?'on':''));
 const g=card('성장',`<p>지난 주 결과: 대 대성공, 성 성공, 실 실패</p><p>특성: ${q.traits?.join(', ')||'없음'}</p>${TRAIT.map(([t,l,n])=>bar(t,Math.min(n,q.done?.[l]??0),n)).join('')}`);
 if(q.point){g.append(el(`<p><b>⭐ 특별 포인트 ${q.point}</b> · 올릴 능력치를 고르세요</p>`));for(const s of new Set(days.flatMap(n=>LESSON[n].stats)))g.append(B(`${s} <em>${q.stat[s]}</em>`,()=>{q.stat[s]=lim(q.stat[s]+1);q.point--;save()}))}};
// ── 강화소: 장비 사진 중심
const gcol=it=>EQ.grade[it.shop!=null?0:it.g][1];
GROW.강화=()=>{
 const m=mats(),inv=C.inv??[];
 main.append(el(`<div class="chips">${Object.entries(FM.mat).map(([k,n])=>`<span>${n} <b>${m[k]}</b></span>`).join('')}<span>자금 <b>${Math.round(C.clubs[C.my].money)}</b></span></div>`));
 if(!inv.length){card('강화할 장비 없음','<p>선수 화면에서 장비를 먼저 얻으세요</p>');return}
 const it=inv.find(x=>x.uid===pickUid)??inv[0],lv=it.up??0,step=FM.forge[lv],own=owner_(it);
 const c=card(eqName(it),`<div class="fm-hero" style="border-color:${gcol(it)}"><img src="${iconOf(it)}" alt=""><b>+${lv}</b></div><p>${EQ.slots[it.s][0]} · ${own?esc(own.name)+' 착용':'미착용'}</p><p>${Object.entries(eqMod(it)).map(([n,v])=>`${n} +${v}`).join(' · ')}</p>`);
 if(step){const rate=Math.min(100,step[0]+(it.fail??0));c.append(el(`<div>${bar(`+${lv+1} 성공률 %`,rate,100)}<p>비용 ${step[1]} · 파편 ${step[2]} · 코어 ${step[3]}${step[4]?' · 실패 시 하락':''}</p></div>`));
  c.append(B(guardOn?'🛡 보호석 사용':'보호석 미사용',()=>guardOn=!guardOn,guardOn?'on':''),B(`+${lv+1} 강화`,()=>forge(it,guardOn&&step[4]),'hot'))}
 const list=card('보유 장비'),grid=el('<div class="fm-items"></div>');list.append(grid);
 for(const x of inv)grid.append(B(`<img src="${iconOf(x)}" alt=""><b>+${x.up??0}</b><small>${EQ.slots[x.s][1]}<br>${owner_(x)?esc(owner_(x).name):'미착용'}</small>`,()=>pickUid=x.uid,x===it?'on':''))};
// ── 캘린더: 3월 첫 주부터 라운드마다 1주
const dayOf=r=>{const d=new Date(2027,2,6+r*7);return`${d.getMonth()+1}월 ${d.getDate()}일`};
const myGame=r=>C.schedule[r].find(m=>m.h===C.my||m.a===C.my);
const isWindow=r=>r===0||r===CD.halfSeason;
MVIEW.cal=()=>{
 const names=['일정','다음 상대','시즌 목표'];fmTab.cal??=0;
 if(fmTab.cal===0){const next=[0,CD.halfSeason].find(r=>r>C.round);
  card(`${C.season}시즌 · 오늘 ${dayOf(C.round)}`,`<p>${transferOpen()?'🟢 이적시장 열림':next!=null?`🔒 이적시장: ${dayOf(next)} 개장 (${next-C.round}주 뒤)`:'🔒 이적시장: 다음 시즌 개막 때'}</p>`);
  const c=card('전체 일정');C.schedule.forEach((_,r)=>{const m=myGame(r),home=m.h===C.my,s=m.score,d=s?(home?s[0]-s[1]:s[1]-s[0]):null;
   c.append(el(`<div class="fm-fix${r===C.round?' now':''}"><time>${dayOf(r)}<small>${r+1}R</small></time><b>${home?'홈':'원정'} · ${nm(home?m.a:m.h)}<small>${[CD.cup.rounds[r]&&'🏆 컵 '+CD.cup.rounds[r],isWindow(r)&&'💱 이적시장'].filter(Boolean).join(' · ')}</small></b><span class="${d==null?'':d>0?'w':d<0?'l':'d'}">${s?`${home?s[0]:s[1]}:${home?s[1]:s[0]} ${d>0?'승':d<0?'패':'무'}`:r===C.round?'다음':'예정'}</span></div>`))})}
 else if(fmTab.cal===1){const m=myGame(C.round),id=m.h===C.my?m.a:m.h,t=standings(),i=t.findIndex(x=>x.id===id),r=t[i],foe=squad(id).sort((a,b)=>ovr(b)-ovr(a)),avg=l=>Math.round(l.reduce((s,q)=>s+ovr(q),0)/(l.length||1));
  card(`${dayOf(C.round)} ${m.h===C.my?'홈':'원정'} vs ${nm(id)}`,`<p>${i+1}위 · ${r.w}승 ${r.d}무 ${r.l}패 · 득실 ${r.gf}:${r.ga}</p>${bar('우리 전력',avg(squad(C.my)))}${bar('상대 전력',avg(foe))}`);
  card('경계 선수',foe.slice(0,3).map(q=>`<p><b>${esc(q.name)}</b> ${ovr(q)} · ${q.gk?'키퍼':q.tend} · ${q.goals}골</p>`).join(''))}
 else{const rank=standings().findIndex(x=>x.id===C.my)+1;card('구단주 목표',`<p>리그 4위 이내. 현재 ${rank}위</p><p>달성하면 지원금 1500, 실패하면 팬 500 감소</p>`)}
 tabs('cal',names)};
const goalEnd=endSeason;
endSeason=function(){if(!isMgr())return goalEnd();const ok=standings().findIndex(x=>x.id===C.my)<goalRank();goalEnd();const c=C.clubs[C.my];if(ok)c.money+=1500;else c.fans=Math.max(500,c.fans-500);news(ok?'구단주 목표 달성 (+1500)':'구단주 목표 실패')};
const calRender=render;
render=function(){calRender();if(appScreen==='manager'&&C)nav.insertBefore(B('일정',()=>{mtab='cal'},mtab==='cal'?'on':''),nav.children[1])};
render();
// ── 선수 상태. 컨디션 단계는 [체력 하한, 이름, 색] 항목을 추가하면 자동 적용
const COND=[[90,'최상','#138a52'],[75,'좋음','#3a9d23'],[55,'보통','#c98a00'],[0,'지침','#d23b45']];
const condOf=q=>q.hurt?[0,'부상','#d23b45']:COND.find(c=>q.fit>=c[0]);
const moodOf=v=>v>=80?'😄 좋음':v>=55?'🙂 보통':'😟 불만';
const badge=q=>{const[,n,col]=condOf(q);return`<span class="fm-badge" style="background:${col}">${n}</span>`};
function statusPop(q){
 const m=el('<div class="sheet"><section></section></div>'),s=m.firstChild,back=C.round+(q.hurt??0),n=r=>(q.log??[]).filter(x=>x===r).length;
 s.innerHTML=`<h3>${esc(q.name)} <em>${ovr(q)}</em> ${badge(q)}</h3><p>${roleOf(q)[0]} · ${q.age}세 · ${q.ht}cm ${q.wt}kg</p>
 ${q.hurt?`<div class="fm-injury"><b>🚑 부상: ${q.hurt}주 남음</b><br>${back<C.schedule.length?`${dayOf(back)}쯤 복귀 예정`:'다음 시즌 복귀 예정'} · 회복 중에는 훈련 불가</div>`:''}
 ${bar('체력',q.fit,100)}${bar('사기',q.morale??70,100)}<p>${moodOf(q.morale??70)} · 시즌 ${q.apps}경기 ${q.goals}골</p><p>주급 ${q.wage} · 계약 ${q.years}년 · 잠재 ${q.pot}</p>
 <p>지난 훈련: ${q.log?.length?`대성공 ${n('대')} · 성공 ${n('성')} · 실패 ${n('실')}`:'없음'}</p><p>특성: ${q.traits?.join(', ')||'없음'}</p>
 ${legend()}<div class="fm-stats">${Object.keys(stat).map(k=>`<span>${k}<i>${q.delta?.[k]?'▲'+q.delta[k]:''}</i><b>${q.stat[k]??70}</b></span>`).join('')}</div>`;
 const btn=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=()=>{m.remove();fn();render()};s.append(b)};
 btn('훈련 일정',()=>{trainPid=q.pid;mtab='mgrow';fmTab.mgrow=0});btn('계약 · 이적 관리',()=>setTimeout(()=>detail(q)));btn('닫기',()=>{},'hot');root.append(m)}
function statusView(){
 const xi=slots(lineup(C.my)),gk=lineup(C.my).gk,starts=q=>q===gk||xi.includes(q),list=squad(C.my).sort((a,b)=>starts(b)-starts(a)||ovr(b)-ovr(a));
 main.append(el(`<div class="fm-sum"><span>평균 체력 <b>${Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length)}</b></span><span>부상 <b>${list.filter(q=>q.hurt).length}</b></span><span>지침 <b>${list.filter(q=>!q.hurt&&q.fit<55).length}</b></span></div>`));
 const g=el('<div class="fm-squad"></div>');main.append(g);
 for(const q of list)g.append(B(`${q.hurt?`<span class="fm-flag">🚑 ${q.hurt}주</span>`:''}<b>${esc(q.name)} <em>${ovr(q)}</em></b><small>${starts(q)?'선발':'벤치'} · ${q.gk?'키퍼':q.tend} · ${q.age}세</small>${bar('체력',q.fit,100)}<span>${badge(q)} ${moodOf(q.morale??70)}</span>`,()=>statusPop(q),q.hurt?'hurt':''))}
const squadBase=MVIEW.msquad;
MVIEW.msquad=()=>{
 squadBase();const t=fmTab.msquad??=0;
 const bats=[...main.querySelectorAll(':scope>section')].find(s=>s.querySelector('h3')?.textContent==='채 장착');
 if(t===0){main.innerHTML='';statusView()}else if(t===1)bats?.remove();else for(const x of[...main.children])if(x!==bats)x.remove();
 tabs('msquad',['선수 상태','포메이션·전술','채 장착'])};
// ── 능력치 색: [하한, 색, 이름] 구간을 추가하면 자동 적용
const TIER=[[100,'#e5383b','100+'],[90,'#e07b00','90'],[80,'#2456c8','80'],[70,'#138a52','70'],[60,'#111111','60'],[50,'#8a8f98','50'],[0,'#a9786b','~49']];
const tierOf=v=>TIER.find(t=>v>=t[0]);
const legend=()=>`<p class="fm-legend">${[...TIER].reverse().map(t=>`<em>${t[2]}</em>`).join('')}</p>`;
function paint(){for(const n of root.querySelectorAll('em,.tk b,.fm-stats b')){const t=n.textContent.trim(),v=parseInt(t);
 if(!/^(\d+\+?|~49)$/.test(t))continue;const col=tierOf(t==='~49'?0:v)[1];if(n.dataset.col===col)continue;n.dataset.col=col;n.classList.add('fm-n');n.style.color=col}}
new MutationObserver(paint).observe(root,{childList:true,subtree:true});paint();
