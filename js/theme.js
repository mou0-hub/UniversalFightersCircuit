// UI 리디자인: 화면 구성만 바꿉니다(경기 로직·3D 연출은 그대로). 마지막에 불러옵니다
// 구단 그림 이름: img/ace_{값}.png
const TEAM_IMG={스파크:'spark',타이드:'tide',게일:'gale',블레이즈:'blaze',루멘:'lumen',코멧:'comet',팔콘:'falcon',웨이브:'wave'};
const aceImg=name=>`img/ace_${TEAM_IMG[name.split(' ').at(-1)]??'spark'}.png`;
const initials=name=>(TEAM_IMG[name.split(' ').at(-1)]??name).slice(0,2).toUpperCase();
// 하단 탭: [이름, 아이콘, 화면, 홈 하위 탭]
const TABS=[['홈','⌂','mhome',0],['경기','◎','cal'],['순위','▥','mhome',1],['컵','♕','mhome',2],['소식','▤','mhome',3]];
const SHORT=[['스쿼드','msquad'],['이적','market'],['구단','club'],['육성','mgrow']];
renderStep('theme',()=>{
 if(appScreen!=='manager'||!C||spectating)return;
 // 기존 탭 중 새 구성에 없는 화면(선수·장비)은 바로가기로 옮긴다
 const old=[...nav.querySelectorAll('button')],gear=old.find(b=>b.textContent.trim()==='선수');
 nav.innerHTML='';
 for(const[t,icon,v,i]of TABS)nav.append(B(`<b>${icon}</b><br>${t}`,()=>{mtab=v;if(i!=null)fmTab.mhome=i;note=''},mtab===v&&(i==null||(fmTab.mhome??0)===i)?'on':''));
 if(mtab!=='mhome')return;
 const c=C.clubs[C.my],head=el(`<div class="th-head"><i>${initials(c.name)}</i><div><small>${esc(c.name)} 감독님</small><b>${C.season}시즌 ${C.round+1}라운드</b><small>◆ 자금 ${Math.round(c.money)} · ♥ 팬 ${Math.round(c.fans)} · ✦ 별가루 ${C.dust??0}</small><small>🏆 ${standings().findIndex(r=>r.id===C.my)+1}위 (목표 ${goalRank()}위) · 👥 ${squad(C.my).length}명 · 🚑 부상 ${squad(C.my).filter(q=>q.hurt).length} · 💪 체력 ${Math.round(squad(C.my).reduce((a,q)=>a+q.fit,0)/squad(C.my).length)} · 주급 ${wages()}</small></div></div>`);
 head.append(B('🔔',()=>fmTab.mhome=3));main.prepend(head);
 if((fmTab.mhome??0)!==0||C.pending.length)return;
 const m=nextMatch(),foe=C.clubs[m.h===C.my?m.a:m.h].name,vs=el(`<div class="th-vs">${[c.name,foe].map(n=>`<figure><img src="${aceImg(n)}" alt="" onerror="this.remove()"><figcaption>${esc(n)}</figcaption></figure>`).join(`<b>VS<br><small>${m.h===C.my?'홈':'원정'} 경기</small></b>`)}</div>`);
 const host=main.querySelector(':scope>.fm-prep')??[...main.querySelectorAll(':scope>section')].find(s=>s.querySelector('h3')?.textContent.includes('다음'));
 if(host){host.querySelector('.vs')?.remove();host.querySelector('h3')?.after(vs)}
 const row=el('<div class="th-short"></div>');for(const[t,v]of SHORT)row.append(B(t,()=>mtab=v));
 if(gear)row.append(B('선수',()=>gear.click()));main.append(row)});
// ── 경기 화면: 점수판, 최근 상황, 미니 바
const live_=el('<div id="th-live" hidden><div class="th-board"></div><div class="th-log"></div><div class="th-bar"></div></div>');document.body.append(live_);
const[board,logBox,barBox]=live_.children;
for(const[t,fn]of[['카메라',()=>$('cam').click()],['배속 1x',b=>{simSpeed=simSpeed>=4?1:simSpeed*2;b.textContent=`배속 ${simSpeed}x`;drawTouchline()}],['교체·작전',()=>drawer(!bench_.classList.contains('open'))]]){
 const b=el(`<button>${t}</button>`);b.onclick=()=>fn(b);barBox.append(b)}
const drawScore=()=>{if(!spectating||!C)return;const m=nextMatch();if(!m)return;const foe=C.clubs[m.h===C.my?m.a:m.h].name,[sc,...rest]=$('score').textContent.split(/\s(?=전|후|연)/);
 board.innerHTML=`<i>${initials(C.clubs[C.my].name)}</i><b>${sc}</b><span><small>LIVE</small><br>${rest.join(' ')}</span><i>${initials(foe)}</i>`};
new MutationObserver(drawScore).observe($('score'),{childList:true,characterData:true,subtree:true});
new MutationObserver(()=>{const t=$('info').textContent;if(!spectating||!t)return;logBox.prepend(el(`<p>${esc(t)}</p>`));while(logBox.children.length>3)logBox.lastChild.remove()}).observe($('info'),{childList:true,characterData:true,subtree:true});
function drawStamina(){const body=bench_.querySelector('.body');if(!body)return;let box=body.querySelector('.th-stas');
 if(!box){box=el('<div class="th-stas"></div>');body.prepend(box)}
 box.innerHTML='<h4>선수 체력</h4>'+field(1).map(q=>{const v=Math.round(q.sta*100);return`<div class="th-sta"><span>${esc(q.name)}</span><span><i class="${v<55?'low':''}" style="display:block;width:${v}%"></i></span><b>${v}</b></div>`}).join('')}
setInterval(()=>{if(spectating&&bench_.classList.contains('open'))drawStamina()},600);
function syncPlay(){const playing=root.hidden;document.body.classList.toggle('playing',playing);
 const on=playing&&spectating;if(on&&live_.hidden){logBox.innerHTML='';barBox.children[1].textContent='배속 1x';live_.hidden=false;drawScore();drawer(false)}else if(!on)live_.hidden=true}
new MutationObserver(syncPlay).observe(root,{attributes:true,attributeFilter:['hidden']});
watchMatch=layer('watchMatch','theme',watchMatch,themeWatch=>()=>{themeWatch();syncPlay()});
// ── 경기 결과와 시상식 그림
function resultCard(){const r=C.report;if(!r||document.querySelector('.th-result'))return;
 const[a,b]=r.score,key=a>b?'win':a<b?'lose':'draw',best=[...r.players].sort((x,y)=>y.rating-x.rating)[0];
 const box=el(`<div class="th-result"><figure style="background-image:url(img/result_${key}.jpg)"></figure><h2>${{win:'승리',lose:'패배',draw:'무승부'}[key]}</h2><strong>${a} : ${b}</strong><p>${esc(C.clubs[C.my].name)}, ${esc(r.opp)}</p>${best?`<p>최우수 선수 <b>${esc(best.name)}</b> ${best.rating.toFixed(1)}</p>`:''}<button>보고서 보기</button></div>`);
 box.querySelector('button').onclick=()=>box.remove();document.body.append(box)}
new MutationObserver(list=>{for(const x of list)for(const n of x.addedNodes){if(n.classList?.contains('rp'))resultCard();
 if(n.classList?.contains('lp-back')&&n.querySelector('h3')?.textContent.includes('시상식'))n.firstChild.prepend(el('<img class="th-trophy" src="img/trophy.jpg" alt="" onerror="this.remove()">'))}}).observe(document.body,{childList:true,subtree:true});
render();
// 포메이션 탭 아래에 선발 명단
MVIEW.msquad=layer('MVIEW.msquad','theme',MVIEW.msquad,themeSquad=>()=>{themeSquad();if(!main.querySelector(':scope>.board'))return;
 const L=lineup(C.my),c=card('선발 명단');c.classList.add('th-xi');
 [[L.gk,'키퍼'],...slots(L).map((q,i)=>[q,posName(C.spots[i])])].forEach(([q,pos])=>c.append(B(`<b>${pos}</b><span>${esc(q.name)}<small>${q.tend} · 체력 ${Math.round(q.fit)}</small></span><em>${ovr(q)}</em>`,()=>statusPop(q))))});
