// 도감: 모든 캐릭터 정보 조회. 미보유는 회색. chars.js 다음에 불러옵니다
let codexGrade=-1;
TABS.push(['도감','▣','codex']);
const codexState=c=>squad(C.my).some(q=>q.cid===c.id)?'보유':C.locker.includes(c.id)?'보관함':'미보유';
// 능력치: 보유 중이면 현재 값, 아니면 영입 시 예상 범위
function codexStats(c,q){
 return Object.keys(stat).map(k=>{const mid=CG.base[c.grade]+(c.up.includes(k)?8:0)-(c.down===k?6:0),mark=c.up.includes(k)?'up':c.down===k?'down':'';
  return`<p class="${mark}"><span>${k}</span><b>${q?q.stat[k]:`${lim(mid-4)}~${lim(mid+4)}`}</b></p>`}).join('')}
function codexDetail(c){
 const q=squad(C.my).find(q=>q.cid===c.id),state=codexState(c),who=q??{cid:c.id,tend:c.tend,gk:c.gk,ht:c.ht,wt:c.wt,look:{},kit:{shirt:C.clubs[C.my].color??'#3d6da8'}};
 const m=el(`<div class="sheet cx-pop"><section class="g${c.grade}"><div class="cx-view ${state==='미보유'?'no':''}"><canvas width="360" height="480" aria-label="${c.name} 360도 보기"></canvas><small>좌우로 끌어 회전</small></div>
  <div class="cx-info"><h3>${c.name} <em style="color:${EQ.grade[c.grade][1]}">${EQ.grade[c.grade][0]}</em></h3><p>${c.sex} · ${c.gk?'골키퍼':c.tend} · ${c.ht}cm ${c.wt}kg</p><p><b>${c.trait}</b> · ${c.note}</p>
  <p>${state}${q?` · ${stars(q.star??1)} · 종합 ${ovr(q)}`:' · 선수 뽑기에서 영입'}</p><h4>${q?'현재 능력치':'영입 시 예상 능력치'}</h4><div class="cx-stats">${codexStats(c,q)}</div></div></section></div>`);
 const cv=m.querySelector('canvas'),shape=model({},who);let yaw=-.45,x=null;
 const look=()=>draw3d(cv,shape,yaw,170,1.2);
 cv.onpointerdown=e=>{x=e.clientX;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(x==null)return;yaw+=(e.clientX-x)*.012;x=e.clientX;look()};
 cv.onpointerup=cv.onpointercancel=()=>x=null;
 const close=el('<button class="hot cx-close">닫기</button>');close.onclick=()=>m.remove();m.firstChild.append(close);root.append(m);look()}
MVIEW.codex=()=>{initChars();
 const have=CHARS.filter(c=>codexState(c)!=='미보유').length;
 main.append(el(`<div class="cx-head"><h3>캐릭터 도감</h3><b>${have} / ${CHARS.length}</b></div>`));
 const bar=el('<div class="cx-filter"></div>');[[-1,'전체'],...EQ.grade.map((g,i)=>[i,g[0]])].forEach(([v,t])=>bar.append(B(t,()=>codexGrade=v,codexGrade===v?'on':'')));
 const grid=el('<div class="cc-grid cx-grid"></div>');main.append(bar,grid);
 for(const c of CHARS.filter(c=>codexGrade<0||c.grade===codexGrade).sort((a,b)=>a.grade-b.grade)){
  const state=codexState(c),d=cardOf(c,`${c.ht}cm ${c.wt}kg · ${state}`);if(state==='미보유')d.classList.add('no');d.onclick=()=>codexDetail(c);grid.append(d)}};
render();
