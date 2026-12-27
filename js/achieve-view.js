// 도전과제 화면 (더보기)
(()=>{
const squadOvr=()=>Math.max(0,...squad(C.my).map(ovr));
for(const[k,name,desc,ns,val]of[
 ['m_title','우승 감독','리그 우승 {}회',[1,3,5],()=>C.history.filter(h=>h.rank===1).length],
 ['m_season','장수 감독','{}시즌 진입',[2,5,10],()=>C.season],
 ['m_fans','인기 구단','팬 {}명',[2000,5000,10000],()=>Math.round(C.clubs[C.my].fans)],
 ['m_money','알짜 구단','보유 자금 {}',[5000,20000,50000],()=>Math.round(C.clubs[C.my].money)],
 ['m_star','에이스 육성','능력치 {} 선수 보유',[65,75,85],squadOvr]])
 ns.forEach((n,i)=>ACH.push({id:k+n,name:`${name} ${i+1}`,desc:desc.replace('{}',n),goal:n,val,test:()=>C.mode==='manager'&&val()>=n}));
let tab=0;const TABS=['전체','달성','미달성'];
MVIEW.ach=()=>{checkAch();const got=C.ach??={},man=C.mode==='manager';
 const list=ACH.filter(a=>man?!/^(goals|apps|ovr|pop|wallet|visited|season|titles)\d/.test(a.id):!a.id.startsWith('m_'));
 const n=list.filter(a=>got[a.id]).length,box=el(`<div class="av"><header><h2>도전과제</h2><b>${n} / ${list.length}</b><progress max="${list.length}" value="${n}"></progress></header><div class="av-tabs"></div></div>`);
 TABS.forEach((t,i)=>box.lastChild.append(B(t,()=>{tab=i},i===tab?'on':'')));
 for(const a of list.filter(a=>!tab||!!got[a.id]===(tab===1))){const v=a.val?Math.min(a.val(),a.goal):0;
  box.append(el(`<article class="${got[a.id]?'done':''}"><i>${got[a.id]?'🏅':'🔒'}</i><span><strong>${esc(a.name)}</strong><small>${esc(a.desc)}</small>${a.val&&!got[a.id]?`<progress max="${a.goal}" value="${v}"></progress><small>${v} / ${a.goal}</small>`:''}</span></article>`))}
 main.append(box)};
const page=['도전과제','ach'],more=MVIEW.more;GROUPS[4][2].push(page);
MVIEW.more=()=>{more();const b=B('',()=>goPage(page),'fl-link');b.innerHTML='<i>🏅</i><span><b>도전과제</b><small>달성 현황과 진행도를 확인합니다</small></span>';main.querySelector('.fl-more').append(b)};
render();
})();
