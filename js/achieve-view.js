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
// 수치만 다른 과제는 한 칸에 묶고, 보상을 받으면 다음 단계가 보인다
let tab=0;const TABS=['전체','받을 보상','완료'];
const chainOf=id=>id.startsWith('set_')?id.slice(0,id.lastIndexOf('_')):id.startsWith('champ_')?'champ':id.replace(/_?\d+$/,'');
function achBox(redraw){checkAch();const got=C.ach??={},claim=C.claim??={},man=C.mode==='manager',chains={};
 for(const a of ACH)if(man?!/^(goals|apps|ovr|pop|wallet|visited|season|titles)\d/.test(a.id):!a.id.startsWith('m_'))(chains[chainOf(a.id)]??=[]).push(a);
 const rows=Object.values(chains).map(list=>{const a=list.find(a=>got[a.id]&&!claim[a.id])??list.find(a=>!claim[a.id]),done=list.filter(a=>claim[a.id]).length;
  return{a:a??list.at(-1),done,len:list.length,over:!a,ready:!!a&&!!got[a.id]}}).sort((x,y)=>y.ready-x.ready||x.over-y.over);
 const n=rows.reduce((s,r)=>s+r.done,0),total=rows.reduce((s,r)=>s+r.len,0);
 const box=el(`<div class="av"><header><h2>도전과제</h2><b>${n} / ${total} · ✦ 별가루 ${C.dust??0}</b><progress max="${total}" value="${n}"></progress></header><div class="av-tabs"></div></div>`);
 TABS.forEach((t,i)=>box.lastChild.append(B(t,()=>{tab=i;redraw?.()},i===tab?'on':'')));
 for(const{a,done,len,over,ready}of rows){if(tab===1&&!ready||tab===2&&!done)continue;
  const v=a.val?Math.min(a.val(),a.goal):0,reward=Math.min(100,10*(done+1));
  const row=el(`<article class="${over?'done':''}"><i>${over?'🏅':ready?'🎁':'🔒'}</i><span><strong>${esc(a.name)}</strong><small>${esc(a.desc)}${len>1?` · ${done}/${len}단계`:''}</small>${a.val&&!over?`<progress max="${a.goal}" value="${v}"></progress><small>${v} / ${a.goal}</small>`:''}</span></article>`);
  if(ready)row.append(B(`보상받기<br><small>✦ ${reward}</small>`,()=>{if(claim[a.id])return;claim[a.id]=1;addDust(reward);save();redraw?.()},'hot'));
  box.append(row)}
 return box}
MVIEW.ach=()=>main.append(achBox());
showAch=()=>{const p=popup('ach','<div></div><button>닫기</button>'),draw_=()=>p.firstChild.replaceChildren(achBox(draw_));draw_();p.querySelector(':scope>button').onclick=()=>p.remove()};
const page=['도전과제','ach'],more=MVIEW.more;GROUPS[4][2].push(page);
MVIEW.more=()=>{more();const b=B('',()=>goPage(page),'fl-link');b.innerHTML='<i>🏅</i><span><b>도전과제</b><small>달성 현황과 진행도를 확인합니다</small></span>';main.querySelector('.fl-more').append(b)};
render();
})();
