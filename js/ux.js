// UX 계층: 스크롤 유지, 긴 목록 접기, 바텀시트, 항목 상세. 함수를 겹쳐 쓰지 않고 화면 변화를 관찰한다. 마지막에 불러옵니다
(()=>{
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const viewKey=()=>appScreen+':'+(typeof mtab!=='undefined'&&appScreen==='manager'?mtab+':'+(fmTab[mtab]??0):tab)+':'+($$('.fm-row>.on,.seg>.on,.cx-filter>.on',main).map(x=>x.textContent).join('|'));
// 1) 스크롤 유지: 누르기 직전 위치를 기억했다가 같은 화면이면 되돌린다
const scrollers=()=>[main,...$$('*',main),...$$('.sheet *,.sheet')].filter(x=>x.scrollTop||x.scrollLeft);
const path=x=>x===main?'main':(x.closest('.sheet')?'.sheet ':'#career main ')+x.tagName.toLowerCase()+(x.classList[0]?'.'+x.classList[0]:'');
let snap=null;
const remember=()=>{const s=scrollers().map(x=>[path(x),$$(path(x)).indexOf(x),x.scrollTop,x.scrollLeft]);snap={key:viewKey(),s};setTimeout(restore,0);setTimeout(restore,80)};
function restore(){if(!snap)return;const same=viewKey().split(':').slice(0,3).join()===snap.key.split(':').slice(0,3).join();
 for(const[p,i,t,l]of snap.s){const x=p==='main'?main:$$(p)[i];if(x&&(same||l)){if(same)x.scrollTop=t;x.scrollLeft=l}}}
for(const ev of['click','drop','pointerup'])document.addEventListener(ev,remember,true);
// 2) 바텀시트
function sheet(title,nodes,cls=''){
 const m=el(`<div class="sheet ux-sheet ${cls}"><section><header><h3>${title}</h3><button aria-label="닫기">✕</button></header><div class="ux-body"></div></section></div>`),body=m.querySelector('.ux-body');
 body.append(...nodes);const close=()=>{m.remove();redraw()};m.querySelector('header button').onclick=close;
 // 항목을 고르면 화면이 새로 그려지므로 시트는 닫는다
 body.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>m.remove(),0)});
 root.append(m);return m}
const redraw=()=>{try{render()}catch{}};
document.addEventListener('click',e=>{const s=e.target.classList?.contains('sheet')&&e.target;if(s){s.remove();redraw()}},false);
addEventListener('keydown',e=>{if(e.key==='Escape'){const s=$$('.sheet').pop();if(s){s.remove();redraw()}}});
const more=(label,fn)=>{const b=el(`<button class="ux-more">${label}<span>›</span></button>`);b.onclick=fn;return b};
// 목록은 앞의 n개만 두고 나머지는 시트에서 본다
function fold(box,sel,n,title,start=0){
 const items=$$(sel,box);if(items.length<=n+1)return;
 const from=Math.max(0,Math.min(start,items.length-n));
 items.forEach((it,i)=>{if(i<from||i>=from+n)it.classList.add('ux-hide')});
 box.append(more(`${title} 전체 ${items.length}개 보기`,()=>sheet(title,items.map(it=>{const c=it.cloneNode(true);c.classList.remove('ux-hide');c.onclick=()=>{it.click()};return c}))));
}
// 3) 화면별 정리
function tidy(){
 if(!main||root.hidden)return;
 const view=appScreen==='manager'?mtab:tab,sub=appScreen==='manager'?fmTab[mtab]??0:0;main.dataset.ux=view+'-'+sub;
 // 게임 첫 진입 때 머리 부분이 두 번 그려지는 문제 정리
 for(const c of['.th-head','.fl-progress'])$$(':scope>'+c,main).slice(1).forEach(x=>x.remove());
 const secs=$$(':scope>section',main);
 for(const s of secs){
  if(s.querySelectorAll(':scope>button.row').length>7)fold(s,':scope>button.row',6,view==='market'?'선수':'목록');
  const fx=s.querySelectorAll(':scope>.fm-fix');if(fx.length>6){const next=[...fx].findIndex(x=>/다음/.test(x.textContent));fold(s,':scope>.fm-fix',4,'시즌 일정',next-1)}
 }
 // 훈련: 훈련 종류와 능력치는 버튼 뒤로
 if(view==='mgrow'&&sub===0&&secs.length>=3){
  const[,drill,stat]=secs,cur=drill.querySelector('button.on')?.childNodes[0]?.textContent?.trim()??'선택 안 함';
  for(const[s,label,title]of[[drill,`훈련 고르기: ${cur}`,'훈련 고르기'],[stat,'선수 능력치 보기','능력치']]){
   const kids=[...s.children].filter(c=>c.tagName!=='H3');s.classList.add('ux-hide');
   secs[0].append(more(label,()=>sheet(title,kids)))}}
 // 꾸미기: 분류를 탭으로
 const list=main.querySelector('.pv-list');
 if(list){const groups=[];for(const c of list.children){if(!c.querySelector('button')&&c.tagName!=='BUTTON')groups.push([c]);else groups.at(-1)?.push(c)}
  if(groups.length>1){const bar=el('<div class="ux-tabs"></div>'),show=i=>{sessionStorage.uxCat=i;groups.forEach((g,j)=>g.forEach((c,k)=>c.classList.toggle('ux-hide',j!==i||k===0)));$$('button',bar).forEach((b,j)=>b.classList.toggle('on',i===j))};
   groups.forEach((g,i)=>{const b=el(`<button>${g[0].textContent.trim()}</button>`);b.onclick=e=>{e.stopPropagation();show(i)};bar.append(b)});list.prepend(bar);show(Math.min(+sessionStorage.uxCat||0,groups.length-1))}}
 // 도감: 작은 격자, 누르면 상세
 for(const card of $$('.cx-grid>.cc',main)){card.tabIndex=0;card.setAttribute('role','button');card.onclick=e=>{if(e.target.closest('button'))return;
   const c=CHARS.find(c=>c.name===card.querySelector('b')?.textContent);if(!c)return;
   const info=el(`<div class="ux-detail g${c.grade}"><p>${EQ.grade[c.grade][0]} · ${c.sex} · ${c.gk?'골키퍼':c.tend}</p><h4>${c.trait}</h4><p>${c.note}</p><dl><dt>체격</dt><dd>${c.ht}cm ${c.wt}kg</dd><dt>강점</dt><dd>${c.up.join(', ')}</dd><dt>약점</dt><dd>${c.down}</dd></dl></div>`);
   info.prepend(portrait(c,170,230));sheet(c.name,[info])}}
 // 홈 매치업: 그림 파일이 없으면 에이스 모델을 보여준다
 const vs=main.querySelector('.th-vs');
 if(vs&&appScreen==='manager'){const m=nextMatch?.(),ids=m?(m.h===C.my?[m.h,m.a]:[m.a,m.h]):null;
  if(ids)[vs.firstElementChild,vs.lastElementChild].forEach((slot,i)=>{if(slot.querySelector('canvas')||slot.querySelector('img')?.naturalWidth)return;
   const q=squad(ids[i]).filter(q=>!q.gk).sort((a,b)=>ovr(b)-ovr(a))[0];if(!q)return;const c=charOf(q);
   const cv=portrait(c??{id:'',tend:q.tend,ht:q.ht??176,wt:q.wt??70},104,128,c?q:{pid:q.pid,tend:q.tend,ht:q.ht,wt:q.wt,look:{},kit:{shirt:i?'#2456c8':'#c8363c'}});slot.prepend(cv);slot.classList.add('ux-ace')})}
}
for(const n of['train','market','club']){const im=new Image();im.onload=()=>document.documentElement.classList.add('has-'+n);im.src=`img/banner_${n}.jpg`}
let obs;const run=()=>{obs.disconnect();try{tidy()}catch(e){console.warn('ux',e)}restore();obs.observe(main,{childList:true})};
obs=new MutationObserver(run);run();
})();
