// 상점: 장비·뽑기·꾸미기를 선수 화면에서 분리. theme.js 다음에 불러옵니다
let shopPid=null;
const shopQ=()=>squad(C.my).find(q=>q.pid===shopPid)??squad(C.my)[0];
// 상점 탭 추가: 항목을 넣으면 자동 적용
const SHOP={
 '장비'(){const g=el('<div class="sp-grid"></div>');main.append(g);
  for(const[s,name,cost]of EQ.shop){const i=EQ.shop.findIndex(x=>x[1]===name),it={s,g:0,shop:i},p=price(cost);
   const b=B(`${card_(it)}<small>${Object.entries(eqMod(it)).map(([n,v])=>n+' +'+v).join(' · ')}</small><em class="sp-price">◆ ${p}</em>`,()=>{if(spend(p)){gain(it);toast(name+' 구매');save()}},money()<p?'sp-item poor':'sp-item');g.append(b)}},
 '뽑기'(){const c=card('장비 뽑기',`<p>${EQ.grade.map(([n,col,r])=>`<i style="color:${col}">${n} ${r}%</i>`).join(' · ')}</p><p>전설 이상 확정까지 ${EQ.pity-(C.pity??0)}회 · 10회는 마지막 1개 고급 이상</p>`);
  c.append(B(`1회 ◆ ${price(EQ.pull)}`,()=>setTimeout(()=>pulls(1))),B(`10회 ◆ ${price(EQ.pull*9)}`,()=>setTimeout(()=>pulls(10)),'hot'))},
 '꾸미기'(){const q=shopQ(),who=el('<div class="fm-row"></div>');for(const x of squad(C.my))who.append(B(esc(x.name),()=>shopPid=x.pid,x===q?'on':''));main.append(who);
  const c=card(`${esc(q.name)} 꾸미기 · 구매하면 바로 착용`),box=el('<div></div>');c.append(box);cosView(box,q,true)}
};
MVIEW.shop=()=>{const names=Object.keys(SHOP);fmTab.shop??=0;
 main.append(el(`<div class="fm-sum"><span>보유 재화 <b>◆ ${Math.round(money())}</b></span></div>`));SHOP[names[fmTab.shop]]();tabs('shop',names)};
// 감독 모드 선수 화면에는 보유품만 남긴다
const shopRender=render;
render=function(){if(C?.mode==='manager'&&['shop','gacha','cshop'].includes(eqTab))eqTab='inv';shopRender();
 if(appScreen!=='manager'||!C||spectating)return;
 for(const b of main.querySelectorAll('.eq-tabs button'))if(['상점','뽑기','꾸미기 샵'].includes(b.textContent))b.remove();
 // 순위·컵·소식 탭에는 해당 내용만
 if(mtab==='mhome'&&(fmTab.mhome??0)!==0)for(const n of main.querySelectorAll(':scope>:is(.banner,.chips,.dock)'))n.remove();
 const row=main.querySelector(':scope>.th-short');if(row)row.append(B('🛒 상점',()=>mtab='shop','hot'));
 if(mtab==='players'||main.classList.contains('eq-on'))main.querySelector('.eq-side')?.prepend(B('🛒 상점 가기',()=>mtab='shop'))};
render();
