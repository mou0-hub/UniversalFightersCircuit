// 상대 전력 보기, 이적시장 재구성, 홈의 상점·육성 바로가기, 글자 대비 보정
(()=>{
const inM=()=>appScreen==='manager'&&C;
const pos=q=>q.gk?'골키퍼':q.tend;
const hash=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function face(q,w=60,h=72){
 const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;cv.style.cssText=`width:${w}px;height:${h}px`;
 try{const s=chibiSpec({},q.look?q:{...q,look:{}});
  // 고유 캐릭터가 아닌 선수는 번호에 따라 머리와 피부를 다르게
  if(!q.cid&&!q.face){const n=hash(q.pid),pick=(a,k)=>a[(n>>>k)%a.length];Object.assign(s,{hair:pick(['#2e2a28','#6b4128','#c9863a','#a83f2e','#5b6470','#1f1b1a'],2),skin:pick(['#fbd3b4','#eabf98','#c98e66','#f6d2b8'],5),style:pick(['short','bob','spike','tail','swept'],8),sex:pick(['남','여'],11)})}
  s.jersey=s.stripe=uniformOf(q)?.[0]??UNIFORM.away[0];if(!s.grade)s.accent=s.jersey;
  paintChibi(cv,s,-.4,h*1.12,1.75)}catch{}
 return cv}
function sheet(title,cls=''){
 const m=el(`<div class="sheet ux-sheet ${cls}"><section><header><h3>${title}</h3><button aria-label="닫기">✕</button></header><div class="ux-body"></div></section></div>`);
 m.querySelector('header button').onclick=()=>m.remove();root.append(m);return m.querySelector('.ux-body')}
const card_=(q,sub,right,fn)=>{const b=el(`<button class="mk-card"><span class="mk-info"><b>${esc(q.name)}</b><small>${sub}</small></span><span class="mk-right"><em class="${ovr(q)>=70?'hi':''}">${ovr(q)}</em><small>${right}</small></span></button>`);b.prepend(face(q));if(fn)b.onclick=fn;return b};
// 상대 전력
function scout(id){
 const club=C.clubs[id],l=lineup(id),xi=[l.gk,...l.field],avg=Math.round(xi.reduce((a,q)=>a+ovr(q),0)/xi.length),mine=lineup(C.my),my=Math.round([mine.gk,...mine.field].reduce((a,q)=>a+ovr(q),0)/(mine.field.length+1));
 const rank=standings().findIndex(r=>r.id===id)+1,best=[...xi].sort((a,b)=>ovr(b)-ovr(a))[0],box=sheet(`${esc(club.name)} 전력`);
 box.append(el(`<div class="sc-top"><div><small>리그</small><b>${rank}위</b></div><div><small>선발 평균</small><b>${avg}</b></div><div><small>우리와 차이</small><b class="${my>=avg?'good':'bad'}">${my-avg>0?'+':''}${my-avg}</b></div></div>`),
  el(`<p class="sc-note">요주의 선수: <b>${esc(best.name)}</b> (${pos(best)}, ${ovr(best)})</p>`));
 const detail_=q=>card_(q,`${pos(q)} · ${q.age}세 · ${q.ht??'-'}cm`,`골 ${q.goals??0}`);
 box.append(el('<h4>선발</h4>'),...xi.map(detail_),el('<h4>교체</h4>'),...l.bench.map(detail_));
}
window.scoutClub=scout;
// 이적시장
let mk={sort:'능력치',n:12,q:''};
const SORT={능력치:(a,b)=>ovr(b)-ovr(a),'낮은 가치':(a,b)=>value(a)-value(b),'어린 순':(a,b)=>a.age-b.age};
function market(){
 for(const c of[...main.children])if(!c.matches('.st-back,.fl-seg'))c.remove();
 const open=transferOpen(),money_=Math.round(C.clubs[C.my].money);
 main.append(el(`<div class="mk-head"><div><small>이적 예산</small><b>◆ ${money_}</b></div><div><small>선수단</small><b>${squad(C.my).length}<i>/${CD.squad.max}</i></b></div><span class="${open?'open':''}">${open?'시장 열림':'시장 닫힘'}</span></div>`));
 const chips=(list,cur,fn,cls)=>{const row=el(`<div class="mk-chips ${cls}"></div>`);for(const k of list){const b=el(`<button class="${k===cur?'on':''}">${k}</button>`);b.onclick=()=>{fn(k);mk.n=12;render()};row.append(b)}return row};
 const find=el(`<input class="mk-search" type="search" placeholder="선수 이름 검색" aria-label="선수 이름 검색" value="${esc(mk.q)}">`),list=el('<div class="mk-list"></div>');
 main.append(chips([...Object.keys(FIL),'내 선수'],filt,k=>filt=k,''),find,chips(Object.keys(SORT),mk.sort,k=>mk.sort=k,'sub'),list);
 const fill=()=>{const all=(filt==='내 선수'?squad(C.my):C.players.filter(q=>q.club!==C.my&&FIL[filt](q))).filter(q=>q.name.includes(mk.q)).sort(SORT[mk.sort]);
  list.replaceChildren(el(`<p class="mk-count">${all.length}명</p>`),...all.slice(0,mk.n).map(q=>{const free=q.club==null,v=value(q),mine=q.club===C.my;
   return card_(q,`${pos(q)} · ${q.age}세 · ${free?'자유계약':esc(nm(q.club))}`,mine?`주급 ${q.wage}`:free?'이적료 없음':`<span class="${v>money_?'bad':''}">◆ ${v}</span>`,()=>setTimeout(()=>detail(q)))}));
  if(all.length>mk.n){const more=el('<button class="ux-more">더 보기<span>›</span></button>');more.onclick=()=>{mk.n+=12;fill()};list.append(more)}};
 find.oninput=()=>{mk.q=find.value.trim();mk.n=12;fill()};fill();
}
// 홈 바로가기와 상대 전력 버튼
function home(){
 const m=C.cupTie?cupMatch():nextMatch(),foe=m?(m.h===C.my?m.a:m.h):null,dock=main.querySelector(':scope>.dock')??main.querySelector(':scope>section');
 const row=el('<div class="hm-row"></div>');
 const tile=(icon,title,sub,fn)=>{const b=el(`<button><i>${icon}</i><span><b>${title}</b><small>${sub}</small></span></button>`);b.onclick=fn;row.append(b)};
 const go=t=>()=>{mtab=t;fmTab[t]=0;render();main.scrollTop=0};
 tile('🛍','상점',`◆ ${Math.round(C.clubs[C.my].money)}`,go('shop'));tile('🏋','육성','훈련 · 성장',go('mgrow'));
 if(foe!=null)tile('🔎','상대 전력',esc(C.clubs[foe].name),()=>scout(foe));
 if(dock)dock.after(row);else main.prepend(row);
}
// 글자 대비 보정: 배경과 글자색이 비슷하면 읽히는 색으로 바꾼다
const nums=c=>(c.match(/[\d.]+/g)??[]).map(Number);
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const bgOf=e=>{for(;e;e=e.parentElement){const s=getComputedStyle(e),g=s.backgroundImage.match(/rgba?\([^)]*\)/),c=nums(s.backgroundColor);if(c.length===3||c[3]>.5)return c;if(g&&!s.backgroundImage.includes('url'))return nums(g[0])}return[10,14,20]};
function contrast(){
 for(const e of document.querySelectorAll('#career *,#menu *')){
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.offsetParent)continue;
  if(e.dataset.cf){e.style.removeProperty('color');delete e.dataset.cf}
  const c=nums(getComputedStyle(e).color),b=lum(bgOf(e)),a=lum(c),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  if(ratio<3){e.style.setProperty('color',b>.18?'#0a0e14':'#f4f7fb','important');e.dataset.cf=1}}
}
let timer;const later=()=>{clearTimeout(timer);timer=setTimeout(contrast,60)};
new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
renderStep('p2',()=>{if(inM()){
 if(mtab==='market')market();
 else if(mtab==='mhome'&&(fmTab.mhome??0)===0&&!C.stove&&!C.pending.length)home();
 else if(mtab==='cal'&&fmTab.cal===1){const m=nextMatch();if(m){const b=el('<button class="ux-more">상대 선발과 교체 명단 보기<span>›</span></button>');b.onclick=()=>scout(m.h===C.my?m.a:m.h);main.querySelector('.fm-tabs')?.after(b)}}
 }later()});
render();
})();
