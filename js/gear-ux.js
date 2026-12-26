// 선수 관리 화면 개선: 캐릭터 위 요약, 돋보기 상세창, 강화 분류, 목록 스크롤 유지. shop.js 다음에 불러옵니다
function playerSheet(q){
 const m=el('<div class="sheet"><section></section></div>'),s=m.firstChild,{set,rare}=bonus(q);
 const col=statCol(q);col.querySelector('.eq-acts')?.remove();
 // 능력치 숫자를 em으로 감싸면 fm-plan.js의 구간 색(TIER)이 자동 적용된다
 for(const n of col.querySelectorAll('.eq-list p+p span:not(:first-child)')){const v=n.firstChild,e_=el(`<em>${v.textContent}</em>`);v.replaceWith(e_)}
 for(const n of col.querySelectorAll('.eq-ovr'))n.innerHTML=`종합 <em>${ovr(q)}</em> → <em>${ovr({...q,stat:boosted(q)})}</em>`;
 s.append(el(`<h3>${esc(q.name)} 상세 능력치</h3>`),el(`<p>희귀 이상 ${rare}개 · 세트 효과 ${set?'전 능력치 +'+set:'없음'}</p>`),el(legend()),col);
 const b=el('<button class="hot">닫기</button>');b.onclick=()=>m.remove();s.append(b);root.append(m)}
let forgeCat='all';
const forgeBase=GROW.강화;
GROW.강화=()=>{
 const inv=C.inv??[],match=x=>forgeCat==='all'||x.s===forgeCat;
 // 고른 분류에 없는 장비가 선택돼 있으면 그 분류의 첫 장비를 보여준다
 if(!match(inv.find(x=>x.uid===pickUid)??inv[0]??{}))pickUid=inv.find(match)?.uid??pickUid;
 forgeBase();const grid=main.querySelector('.fm-items');if(!grid)return;
 [...grid.children].map((n,i)=>[n,inv[i]]).sort((a,b)=>b[1].g-a[1].g||(b[1].up??0)-(a[1].up??0)).forEach(([n,x])=>match(x)?grid.append(n):n.remove());
 const cats=el('<div class="gx-cats"></div>');
 for(const[k,t]of[['all','전체'],...Object.entries(EQ.slots).map(([k,v])=>[k,v[0]])])cats.append(B(`${t} <small>${inv.filter(x=>k==='all'||x.s===k).length}</small>`,()=>forgeCat=k,forgeCat===k?'on':''));
 grid.before(cats);if(!grid.children.length)grid.append(el('<p>이 분류의 장비가 없습니다</p>'))};
const LISTS='.eq-grid,.fm-items';
renderStep('gear-ux',({at,key})=>{
 const stage=main.querySelector('.eq-stage');
 if(stage&&C){const q=C.players.find(x=>x.pid===eqPid)??mine(),after={...q,stat:boosted(q)};
  stage.querySelector('.eq-total')?.remove();main.querySelector('.eq-stats .eq-list')?.remove();
  for(const n of main.querySelectorAll('.eq-stats>:is(h4,.eq-ovr,.eq-body)'))n.remove();
  stage.append(el(`<div class="gx-info"><em class="gx-ovr">${ovr(after)}</em><div><b>${esc(q.name)}</b><small>${[...new Set([...roleOf(q)[0].split(' · '),q.gk?'키퍼':q.tend])].join(' · ')} · ${q.age}세 · ${q.ht}cm ${q.wt}kg</small></div></div>`));
  const zoom=el('<button class="gx-zoom" aria-label="상세 능력치 보기">🔍</button>');zoom.onclick=()=>playerSheet(q);stage.append(zoom)}
 const list=main.querySelector(LISTS);if(list&&key===main.dataset.v+mtab+eqPid+eqTab+eqFil+forgeCat)list.scrollTop=at},
 ()=>{const at=main.querySelector(LISTS)?.scrollTop??0,key=main.dataset.v+mtab+eqPid+eqTab+eqFil+forgeCat;return{at,key}});
render();
