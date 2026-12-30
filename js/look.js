// ===== look =====
// 체형·꾸미기. 성별은 이름으로 정해집니다. 능력치에는 영향이 없다. 마지막에 불러옵니다
// 배수: 어깨, 가슴, 허리, 골반, 허벅지, 종아리, 팔
const chainOf=id=>id.startsWith('set_')?id.slice(0,id.lastIndexOf('_')):id.startsWith('champ_')?'champ':id.replace(/_?\d+$/,'');
const PHYSIQUE=[['밸런스형',1,1,1,1,1,1,1],['넓은 어깨형',1.28,1.16,.94,.94,1,1,1.15],['하체 강화형',.95,1,1.05,1.16,1.4,1.25,.95],['장신 슬림형',.92,.85,.82,.86,.8,.84,.8],['대형 파워형',1.22,1.28,1.3,1.18,1.26,1.2,1.26],['단신 다부짐',1.12,1.16,1.1,1.1,1.2,1.16,1.14]];
const isFemale=q=>isFemaleName(q?.name);
const isAdult=q=>!(q?.age<18); // 성인만 여성 곡선 체형·립스틱 적용
function bodyOf(q){
 const h=q?.ht??178,w=q?.wt??74,i=!q?0:h>=184&&w<=78?3:w>=84&&h>=178?4:h<=172&&w>=70?5:(q.pid??0)%3;
 const[name,sh,chest,waist,hip,thigh,calf,arm]=PHYSIQUE[i],female=isFemale(q),f=female&&isAdult(q)?[.86,.95,.86,1.07,1,.96,.84]:[1,1,1,1,1,1,1];
 return{name,female,curve:female&&isAdult(q),sh:sh*f[0],chest:chest*f[1],waist:waist*f[2],hip:hip*f[3],thigh:thigh*f[4],calf:calf*f[5],arm:arm*f[6]}}
const lookPlayer=p=>C&&p.pid?C.players.find(q=>q.pid===p.pid):null;
// 염색약은 deco.js에서 채운다. 피부톤은 선수 기본값, 상·하의는 팀 유니폼으로 고정
const COSMETIC=[],KIND={};
const cosValue=(q,kind)=>COSMETIC.find(c=>c[0]===q?.look?.[kind+'Id'])?.[4];
{const base=gearSkin;gearSkin=p=>{const K=base(p),q=lookPlayer(p);if(!q)return K;for(const[k,key]of[['shirt','shirt'],['pants','pants'],['skin','skin'],['haircolor','hair']]){const v=cosValue(q,k);if(v)K[key]=v}return K}}
// ── 선수 화면 모델 (gear-hd의 model을 대체)
model=(e,q)=>{
 const B_=bodyOf(q),o=[],P=(x,y,z,r,col,n=12)=>o.push([x,y,z,r,col,n]);
 const skin=cosValue(q,'skin')??'#c99470',hair=cosValue(q,'haircolor')??'#2b211b',shirt=cosValue(q,'shirt')??q?.kit?.shirt??'#8c2f39',pants=cosValue(q,'pants')??q?.kit?.pants??'#232a35';
 const style=q?.look?.hair??(B_.female?'tail':'short'),acc=cosValue(q,'acc');
 const col=(s,d)=>e[s]?eqCol(e[s]):d,trim=s=>EQ.grade[e[s].g??0][1];
 const oval=(x,y,z,rx,ry,h,c,n=10)=>P(x,y,z,[[-h,rx*.4,ry*.4],[-h*.6,rx*.86,ry*.86],[0,rx,ry],[h*.6,rx*.86,ry*.86],[h,rx*.35,ry*.35]],c,n);
 // 머리: 작은 눈, 코, 입
 oval(0,0,2.06,.19,.19,.23,skin,14);P(0,0,1.8,[[-.06,.095*B_.arm,.09],[.08,.08,.08]],skin);
 for(const s of[-1,1]){oval(s*.07,.172,2.085,.022,.012,.012,'#2a2320',6);P(s*.07,.18,2.125,[[0,.046,.008],[.012,.044,.008]],hair,4);oval(s*.19,0,2.05,.025,.04,.05,skin,6)}
 P(0,.18,2.02,[[-.035,.028,.028],[.045,.01,.012]],skin,6);P(0,.165,1.94,[[0,.045,.012],[.01,.046,.012]],acc==='guard'?'#e8e8e8':'#8a4f47',4);
 if(acc==='eyeblack')for(const s of[-1,1])P(s*.085,.178,2.045,[[0,.038,.006],[.016,.038,.006]],'#101014',4);
 if(e.head){const c=eqCol(e.head);P(0,-.012,2.11,[[0,.212,.214],[.09,.2,.204],[.165,.14,.145],[.2,.05,.05]],c,16);P(0,-.08,1.99,[[0,.15,.11],[.13,.206,.14]],c);
  for(const s of[-1,1]){oval(s*.198,0,2.04,.035,.075,.085,c,8);oval(s*.22,0,2.05,.012,.03,.034,'#0e0f12',8);P(s*.11,.095,1.9,[[0,.012,.012,.03],[.13,.012,.012,-.02]],'#111317',4)}
  P(0,-.012,2.19,[[0,.198,.202],[.018,.192,.197]],trim('head'),16);for(const x of[-.09,0,.09])P(x,.07,2.25,[[0,.016,.1],[.035,.01,.08]],'#4a505b',6)}
 else if(style!=='buzz'){P(0,-.018,2.15,[[0,.202,.2],[.08,.178,.176],[.14,.09,.09]],hair,14);P(0,-.09,2.02,[[0,.14,.1],[.14,.19,.13]],hair)}
 else P(0,-.012,2.17,[[0,.19,.19],[.07,.15,.15],[.105,.06,.06]],'#3a302a',14);
 if(style==='tail')P(0,-.23,1.95,[[-.24,.02,.02,-.09],[0,.07,.065,-.02],[.2,.05,.045,.03]],hair,8);
 if(style==='long')P(0,-.13,1.92,[[-.2,.13,.05,-.02],[.05,.19,.1],[.2,.17,.09,.03]],hair,10);
 // 몸통과 골반
 const c=B_.chest,w=B_.waist,S=B_.sh;
 P(0,0,1.36,[[-.34,.215*w,.14*w],[-.14,.23*w,.145*w],[.1,.3*c,.185*c],[.24,.335*S,.17*c],[.34,.27*S,.135],[.42,.11,.09]],shirt,16);
 P(0,0,1,[[-.1,.235*B_.hip,.15*B_.hip],[.04,.222*w,.146*w]],pants,16);P(0,0,1.02,[[0,.227*w,.151*w],[.045,.227*w,.151*w]],'#15161a',16);
 if(B_.curve)for(const s of[-1,1])oval(s*.11,.11*c,1.47,.105,.075,.08,shirt);
 for(const s of[-1,1]){
  const ax=s*(.35*S+.045*B_.arm),a=B_.arm,t=B_.thigh,k=B_.calf,lx=s*.135*B_.hip;
  oval(s*.335*S,0,1.6,.11*a,.11*a,.11,shirt);P(ax,0,1.42,[[-.16,.062*a,.062*a],[0,.09*a,.092*a],[.17,.082*a,.085*a]],skin);
  P(ax,0,1.52,[[-.04,.092*a,.094*a],[.09,.098*a,.1*a]],shirt);P(ax+s*.02,.015,1.12,[[-.15,.042*a,.042*a],[.02,.064*a,.066*a],[.15,.063*a,.064*a]],skin);
  oval(ax+s*.025,.02,.9,.055,.065,.08,skin);for(let i=0;i<4;i++)P(ax+s*.025+(i-1.5)*.026,.055,.81,[[-.05,.009,.011],[.045,.012,.015]],skin,5);
  if(acc==='tape')P(ax+s*.023,.018,.985,[[0,.052,.053],[.06,.056,.058]],'#eceae4');
  P(lx,0,.74,[[-.2,.082*t,.085*t],[0,.115*t,.118*t],[.22,.13*t,.135*t]],skin);P(lx,0,.83,[[-.1,.12*t,.123*t],[.14,.138*t,.143*t]],pants);
  P(lx,0,.37,[[-.2,.05*k,.052*k],[.06,.092*k,.098*k,-.012],[.19,.075*k,.078*k]],skin);P(lx,0,.23,[[-.08,.064*k,.066*k],[.09,.076*k,.08*k]],'#1d1f24');
  // 신발: 밑창, 갑피, 끈, 뒤꿈치 컵
  const up=col('shoe','#2a2d33'),line=e.shoe?trim('shoe'):'#b9bec6';
  P(lx,.07,.033,[[-.012,.09,.2],[.022,.1,.215],[.048,.098,.21]],'#111216',14);P(lx,.075,.085,[[-.02,.096,.208],[0,.096,.208]],'#e7e8ea',14);
  P(lx,.07,.13,[[-.05,.09,.195],[.02,.082,.155,-.015],[.085,.072,.095,-.07]],up,14);P(lx,-.085,.15,[[-.06,.088,.05],[.06,.075,.042]],'#14161b');
  for(let i=0;i<3;i++)P(lx,.135-i*.04,.165+i*.022,[[0,.045,.008],[.009,.045,.008]],'#f0f0f0',4);
  P(lx+s*.087,.06,.11,[[-.012,.008,.13,.01],[.018,.008,.07,-.03]],line,6);
  if(e.bottom){const g=eqCol(e.bottom);P(lx,0,.56,[[-.13,.088*k,.093*k],[0,.11*k,.115*k],[.14,.108*t,.112*t]],g,14);oval(lx,.108*k,.565,.07*k,.04,.095,'#3d424c');
   for(const z of[.455,.665])P(lx,0,z,[[0,.11*t,.115*t],[.028,.11*t,.115*t]],'#0f1013');P(lx,.15*k,.57,[[-.05,.012,.006],[.05,.012,.006]],trim('bottom'),4)}
  if(e.top){const g=eqCol(e.top);P(s*.338*S,0,1.625,[[-.075,.122*a,.122*a],[0,.125*a,.126],[.07,.102,.108],[.115,.05,.055]],g,16);P(s*.338*S,0,1.548,[[0,.126*a,.126*a],[.014,.126*a,.126*a]],'#111216',16)}}
 if(e.top){for(const y of[1,-1])P(0,y*.178*c,1.45,[[0,.17*c,.006],[.03,.17*c,.006]],'#15161a',4)}
 // 채: 팔뚝부터 손까지 감싸는 일체형 건틀릿과 날
 {const g=col('claw','#3a3f48'),ax=.35*S+.045*B_.arm+.022,x=ax+.008,a=Math.max(.9,B_.arm),tip=e.claw?trim('claw'):'#aab0b9';
  if(e.claw){P(ax,.015,1.1,[[-.16,.072*a,.075*a],[.02,.082*a,.086*a],[.15,.078*a,.08*a]],g,14);oval(x,.03,.9,.082,.09,.1,g,12);
   for(const z of[1,1.19])P(ax,.015,z,[[0,.087*a,.09*a],[.03,.087*a,.09*a]],'#0f1013',14);oval(x+.055,.08,.91,.03,.04,.06,'#565d69',8);P(ax+.08*a,.02,1.11,[[-.12,.008,.022],[.12,.008,.022]],tip,4)}
  P(x,.12,.76,[[-.11,.03,.03,.11],[.09,.042,.045]],g,8);P(x,.34,.55,[[-.12,.022,.028,.12],[.12,.032,.034,-.1]],'#23262d',8);
  P(x,.56,.36,[[-.11,.004,.012,.15],[-.02,.012,.045,.04],[.08,.018,.03,-.1]],tip,6)}
 const hs=1+((q?.ht??178)-178)/178*1.25;
 return o.map(([x,y,z,r,c_,n])=>[x,y,z*hs,r.map(([dz,...v])=>[dz*hs,...v]),c_,n])};
for(const k in icons)delete icons[k];
// ── 꾸미기 상점과 가방
const ownCos=c=>!c[3]||(C.cos??[]).includes(c[0]);
function wear(q,c){const[id,kind,,,v]=c;q.look??={};const on=q.look[kind+'Id']===id;
 q.look[kind+'Id']=on?null:id;if(kind==='hair')q.look.hair=on?undefined:v;save()}
function cosView(box,q,shop){
 box.className='eq-grid eq-cos';box.innerHTML='';
 for(const[kind,title]of Object.entries(KIND)){const list=COSMETIC.filter(c=>c[1]===kind&&(shop?!ownCos(c):ownCos(c)));if(!list.length)continue;const d=el('<div class="cos-row"></div>');
  for(const c of list){const swatch=c[4].startsWith('#')?`<i style="background:${c[4]}"></i>`:'';
   d.append(B(`${swatch}${c[2]}${shop?`<small>◆ ${price(c[3])}</small>`:''}`,()=>{if(!shop)return wear(q,c);if(!spend(price(c[3])))return;(C.cos??=[]).push(c[0]);wear(q,c);toast(c[2]+' 구매')},q.look?.[kind+'Id']===c[0]?'on':''))}
  box.append(el(`<h4>${title}</h4>`),d)}
 if(shop&&!box.children.length)box.append(el('<p>모든 상품을 보유했습니다</p>'))}
renderStep('look',()=>{const tabs_=main.querySelector('.eq-tabs');if(!tabs_)return;
 const q=C.players.find(p=>p.pid===eqPid);if(!q)return;
 for(const[k,t]of[['cbag','옷장']])tabs_.append(B(t,()=>eqTab=k,eqTab===k?'on':''));
 if(eqTab==='cshop'||eqTab==='cbag'){for(const b of tabs_.children)b.classList.toggle('on',b.textContent===(eqTab==='cshop'?'꾸미기 샵':'옷장'));cosView(main.querySelector('.eq-side').lastChild,q,eqTab==='cshop')}
 main.querySelector('.eq-stats h4')?.after(el(`<p class="eq-body">${isFemale(q)?'여성':'남성'} · ${q.ht}cm · ${q.wt}kg<br><b>${bodyOf(q).name}</b></p>`))},
 ()=>{// 없어진 장갑 부위는 채로 옮긴다
 if(C?.inv?.some(i=>i.s==='glove')){for(const i of C.inv)if(i.s==='glove')i.s='claw';for(const q of C.players)delete q.eq?.glove;save()}});
;
// ===== theme =====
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

// ── 경기 결과와 시상식 그림
function resultCard(){const r=C.report;if(!r||document.querySelector('.th-result'))return;
 const[a,b]=r.score,key=a>b?'win':a<b?'lose':'draw',best=[...r.players].sort((x,y)=>y.rating-x.rating)[0];
 const box=el(`<div class="th-result"><figure style="background-image:url(img/result_${key}.jpg)"></figure><h2>${{win:'승리',lose:'패배',draw:'무승부'}[key]}</h2><strong>${a} : ${b}</strong><p>${esc(C.clubs[C.my].name)}, ${esc(r.opp)}</p>${best?`<p>최우수 선수 <b>${esc(best.name)}</b> ${best.rating.toFixed(1)}</p>`:''}<button>보고서 보기</button></div>`);
 box.querySelector('button').onclick=()=>box.remove();document.body.append(box)}
new MutationObserver(list=>{for(const x of list)for(const n of x.addedNodes){if(n.classList?.contains('rp'))resultCard();
 if(n.classList?.contains('lp-back')&&n.querySelector('h3')?.textContent.includes('시상식'))n.firstChild.prepend(el('<img class="th-trophy" src="img/trophy.jpg" alt="" onerror="this.remove()">'))}}).observe(document.body,{childList:true,subtree:true});
render();
// 포메이션 탭 아래에 선발 명단
function squadEleven(){if(!main.querySelector(':scope>.board'))return;
 const L=lineup(C.my),c=card('선발 명단');c.classList.add('th-xi');
 [[L.gk,'키퍼'],...slots(L).map((q,i)=>[q,posName(C.spots[i])])].forEach(([q,pos])=>c.append(B(`<b>${pos}</b><span>${esc(q.name)}<small>${q.tend} · 체력 ${Math.round(q.fit)}</small></span><em>${tovr(q)}</em>`,()=>statusPop(q))))}
;
// ===== shop =====
// 상점: 장비·뽑기·꾸미기를 선수 화면에서 분리. theme.js 다음에 불러옵니다
let shopPid=null;
const shopQ=()=>squad(C.my).find(q=>q.pid===shopPid)??squad(C.my)[0];
// 상점 탭 추가: 항목을 넣으면 자동 적용
const SHOP={
 '장비'(){const g=el('<div class="sp-grid"></div>');main.append(g);
  for(const[s,name,cost,,,set]of EQ.shop){if(set)continue;const i=EQ.shop.findIndex(x=>x[1]===name),it={s,g:0,shop:i},p=price(cost);
   const b=B(`${card_(it)}<small>${Object.entries(eqMod(it)).map(([n,v])=>n+' +'+v).join(' · ')}</small><em class="sp-price">◆ ${p}</em>`,()=>{if(spend(p)){gain(it);toast(name+' 구매');save()}},money()<p?'sp-item poor':'sp-item');g.append(b)}},
 '뽑기'(){const c=card('장비 뽑기',`<p>${EQ.grade.map(([n,col,r])=>`<i style="color:${col}">${n} ${r}%</i>`).join(' · ')}</p><p>전설 이상 확정까지 ${EQ.pity-(C.pity??0)}회 · 10회는 마지막 1개 고급 이상</p>`);
  c.append(B(`1회 ◆ ${price(EQ.pull)}`,()=>setTimeout(()=>pulls(1))),B(`10회 ◆ ${price(EQ.pull*9)}`,()=>setTimeout(()=>pulls(10)),'hot'))},
 '꾸미기'(){const q=shopQ(),who=el('<div class="fm-row"></div>');for(const x of squad(C.my))who.append(B(esc(x.name),()=>shopPid=x.pid,x===q?'on':''));main.append(who);
  const c=card(`${esc(q.name)} 꾸미기 · 구매하면 바로 착용`),box=el('<div></div>');c.append(box);cosView(box,q,true)}
};
MVIEW.shop=()=>{const names=Object.keys(SHOP);fmTab.shop??=0;
 main.append(el(`<div class="fm-sum"><span>보유 재화 <b>◆ ${Math.round(money())}</b></span></div>`));SHOP[names[fmTab.shop]]();fmTabs('shop',names)};
// 감독 모드 선수 화면에는 보유품만 남긴다
renderStep('shop',()=>{
 if(appScreen!=='manager'||!C||spectating)return;
 for(const b of main.querySelectorAll('.eq-tabs button'))if(['상점','뽑기','꾸미기 샵'].includes(b.textContent))b.remove();
 // 순위·컵·소식 탭에는 해당 내용만
 if(mtab==='mhome'&&(fmTab.mhome??0)!==0)for(const n of main.querySelectorAll(':scope>:is(.banner,.chips,.dock)'))n.remove();
 const row=main.querySelector(':scope>.th-short');if(row)row.append(B('🛒 상점',()=>mtab='shop','hot'));
 if(mtab==='players'||main.classList.contains('eq-on'))main.querySelector('.eq-side')?.prepend(B('🛒 상점 가기',()=>mtab='shop'))},
 ()=>{if(C?.mode==='manager'&&['shop','gacha','cshop'].includes(eqTab))eqTab='inv'});
render();
;
// ===== gear-ux =====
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
 [...grid.children].map(n=>[n,inv.find(x=>x.uid==n.dataset.uid)]).sort((a,b)=>b[1].g-a[1].g||(b[1].up??0)-(a[1].up??0)).forEach(([n,x])=>match(x)?grid.append(n):n.remove());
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
;
// ===== sd =====
// 감독 모드 SD 로우폴리 캐릭터 (약 2.8등신). 역할별 장비, 장착 등급에 따라 레이어가 늘어난다. 마지막에 불러옵니다
const SD_ROLE={
 striker:{name:'스트라이커',hair:'#d98a9a',style:'tail',band:1,blade:[.5,.075],pad:.6},
 commander:{name:'커맨더',hair:'#2e2a28',style:'short',armband:1,blade:[.7,.065],pad:.8},
 fighter:{name:'파이터',hair:'#5a3a28',style:'crop',guard:1,blade:[.55,.1],pad:1.35},
 hustler:{name:'허슬러',hair:'#8a5a34',style:'bob',band:1,knee:1,blade:[.6,.08],pad:.9},
 keeper:{name:'골키퍼',hair:'#4a5266',style:'bob',helmet:1,knee:1,chest:1,blade:[.62,.14],pad:1.2}};
const sdRole=q=>SD_ROLE[q?.gk?'keeper':{커맨더:'commander',파이터:'fighter',허슬러:'hustler'}[q?.tend]??'striker'];
function hairBoxes(st){if(st==='buzz')return[[0,-.03,.35,.76,.68,.05]];const b_=[[0,-.03,.35,.79,.7,.14],[0,.31,.26,.76,.06,.12],[0,-.31,.06,.78,.1,.56],[-.385,-.06,.08,.06,.52,.48],[.385,-.06,.08,.06,.52,.48]],two=f=>[f(-1),f(1)];
 const x={tail:[[.36,-.4,.3,.3,.3,.3],[.54,-.34,.02,.24,.24,.42],[.6,-.3,-.28,.16,.16,.3]],long:[[0,-.34,-.46,.98,.12,.7],...two(s=>[s*.45,.1,-.34,.15,.34,.9])],bob:two(s=>[s*.43,.02,-.2,.17,.5,.36]),twin:[...two(s=>[s*.55,-.1,.18,.3,.28,.3]),...two(s=>[s*.66,-.08,-.22,.22,.22,.55])],
  bun:[[0,-.1,.54,.4,.36,.3],[0,-.1,.73,.22,.2,.1]],spike:[[-.22,0,.48,.18,.2,.18],[.05,-.08,.52,.2,.2,.24],[.26,.08,.46,.16,.18,.16]],side:[[.16,.33,.2,.42,.05,.18]],swept:[[-.12,.3,.45,.5,.2,.14],[.22,.33,.2,.3,.05,.2]],
  braid:[[.44,.06,-.12,.2,.2,.24],[.47,.14,-.37,.18,.18,.22],[.49,.2,-.58,.14,.14,.18]],afro:[[0,-.02,.46,.92,.82,.26],...two(s=>[s*.44,-.06,.2,.16,.6,.4])],mohawk:[[0,-.02,.52,.16,.66,.24]]}[st]??[];
 // 뾰족한 앞머리 가닥: 7번째 값은 위쪽 배율(클수록 아래가 뾰족)
 const locks=[[-.27,.345,.17,.08,.05,.2,2.4],[-.07,.35,.21,.09,.05,.13,2.2],[.13,.35,.19,.08,.05,.17,2.4],[.3,.34,.21,.06,.05,.13,2]];
 return st==='mohawk'?[b_[0],...x]:[...b_,...x,...(st==='swept'?[]:locks)]}
const sdOn=()=>C?.mode==='manager';
const muted=h=>{const n=parseInt(h.slice(1),16),c=[16,8,0].map(s=>n>>s&255),m=(c[0]+c[1]+c[2])/3;return'#'+c.map(v=>(v*.72+m*.28|0).toString(16).padStart(2,'0')).join('')};
const gradeOf=(e,s)=>e[s]?.g??-1,trimOf=(e,s)=>EQ.grade[Math.max(0,gradeOf(e,s))][1];
// ── 선수·장비 화면 모델 (z 방향 상자)
{const base=model;model=(e,q)=>{if(!sdOn())return base(e,q);
 const R=sdRole(q),o=[],CH=charOf(q),GR=q?.grade??0,AC=CH?.accent??'#e9ebee',skin=cosValue(q,'skin')??CH?.skin??'#f0c4a0',hair=cosValue(q,'haircolor')??CH?.hair??R.hair,shirt=cosValue(q,'shirt')??muted(q?.kit?.shirt??'#3d6da8'),pants=cosValue(q,'pants')??'#3a4152',white='#e9ebee',dark='#2b2f38';
 const B_=(x,y,z,w,d,h,c,top=1,dy=0)=>o.push([x,y,z,[[-h/2,w*.707,d*.707],[h/2,w*.707*top,d*.707*top,dy]],c,4]);
 for(const s of[-1,1]){B_(s*.16,.04,.07,.21,.3,.14,white);B_(s*.16,0,.27,.17,.18,.28,white);B_(s*.16,0,.34,.175,.185,.04,shirt);B_(s*.16,0,.47,.18,.19,.22,skin);
  if(R.knee||gradeOf(e,'bottom')>=0)B_(s*.16,.02,.46,.2,.22,.11,e.bottom?trimOf(e,'bottom'):dark);B_(s*.15,0,.63,.24,.25,.27,pants);
  if(gradeOf(e,'shoe')>=1)B_(s*.16,.04,.03,.225,.32,.05,trimOf(e,'shoe'))}
 B_(0,0,1.02,.56,.34,.54,shirt,1.08);for(const x of[-.17,0,.17])B_(x,.178,1.02,.035,.01,.52,white);
 if(R.chest)B_(0,.19,1.03,.4,.05,.36,dark);if(gradeOf(e,'top')>=2)B_(0,.2,1.14,.3,.03,.09,trimOf(e,'top'));
 for(const s of[-1,1]){B_(s*.37,0,1.14,.19,.24,.24,shirt);const w=.21*R.pad;B_(s*.37,0,1.29,w,.28*R.pad,.11,e.top?trimOf(e,'top'):white,.75);
  if(gradeOf(e,'top')>=3)B_(s*.39,0,1.37,w*.8,.22,.06,trimOf(e,'top'),.6);B_(s*.4,.02,.91,.14,.16,.24,skin);B_(s*.4,.04,.73,.15,.17,.14,dark)}
 if(R.armband)B_(-.37,0,1.12,.2,.25,.07,'#e8b020');
 // 팔뚝 장착 건틀릿과 나무 날
 const[len,w]=R.blade,c=gradeOf(e,'claw');B_(.41,.05,.86,.2,.22,.24,c>=0?trimOf(e,'claw'):white);B_(.41,.05,.8,.21,.23,.05,dark);
 o.push([.43,.1,.8,[[-len*.75,w*.9*.707,.04,len*.5],[0,w*.55*.707,.04,.02]],'#c8a06a',4]);
 if(c>=2)B_(.43,.18,.68,w+.02,.09,.05,trimOf(e,'claw'));
 // 큰 머리, 네모 눈, 볼터치
 B_(0,0,1.76,.74,.64,.66,skin);
 for(const s of[-1,1]){B_(s*.17,.325,1.74,.09,.012,.13,'#3a2018');B_(s*.19,.333,1.77,.028,.008,.035,'#fff');B_(s*.25,.325,1.62,.1,.01,.05,'#f0a49c')}
 B_(0,.325,1.57,R.guard?.16:.1,.01,R.guard?.05:.03,R.guard?'#dfe4ea':'#8a3f3a');
 B_(0,0,1.37,.23,.21,.24,skin);
 const acc=cosValue(q,'acc');
 if(acc==='eyeblack')for(const s of[-1,1])B_(s*.19,.335,1.66,.13,.012,.03,'#15151a');
 if(acc==='guard')B_(0,.338,1.57,.17,.012,.05,'#eef1f5');
 if(acc==='tape')for(const s of[-1,1])B_(s*.4,.04,.815,.165,.185,.05,'#f2f0ea');
 for(const [x,y,z,w,d,h,top] of hairBoxes(q?.look?.hair??CH?.style??R.style))B_(x,y,1.76+z,w,d,h,hair,top);
 // 등급이 높을수록 눈매, 장식, 포인트 색이 늘어난다
 if(CH?.sex==='여')for(const s of[-1,1])B_(s*.19,.336,1.82,.13,.008,.025,'#2a1810');
 if(CH?.sex==='남')for(const s of[-1,1])B_(s*.17,.337,1.855,.15,.008,.04,'#3a2418');
 if(GR>=1)B_(0,.18,1.27,.26,.012,.05,AC);
 if(GR>=2){B_(.22,.35,2.02,.09,.01,.12,AC);for(const s of[-1,1])B_(s*.15,.34,1.71,.022,.008,.025,'#fff')}
 if(GR>=3){B_(.29,.35,2.12,.16,.012,.05,'#fff');for(const s of[-1,1]){B_(s*.41,.02,1.6,.04,.06,.08,AC);B_(s*.37,0,1.31,.27,.34,.13,AC,.7);B_(s*.4,.05,.89,.19,.22,.2,AC);B_(s*.16,.205,.07,.22,.012,.11,AC)}
  for(const x of[-.17,.17])B_(x,.184,1.02,.05,.01,.52,AC)}
 if(GR>=4){B_(0,.19,1.08,.13,.012,.13,AC);for(const s of[-1,1]){B_(s*.47,0,1.43,.13,.2,.16,'#fff',.35);B_(s*.31,.33,1.56,.09,.05,.14,AC)}B_(0,.195,1.08,.06,.012,.06,'#fff');for(const s of[-1,1])B_(s*.17,.12,.34,.2,.2,.03,AC)}
 if(!CH&&R.band&&!e.head)B_(0,.345,2.01,.8,.011,.075,white);
 if(R.helmet||gradeOf(e,'head')>=0){const hc=e.head?trimOf(e,'head'):white;B_(0,-.02,2.17,.84,.74,.2,white,.78);B_(0,-.02,2.3,.2,.6,.07,hc);for(const s of[-1,1])B_(s*.43,0,1.84,.08,.3,.34,white);
  if(R.helmet){for(const z of[1.93,1.53,1.4])B_(0,.4,z,.8,.03,.035,'#8b929c');for(const x of[-.38,-.13,.13,.38])B_(x,.4,1.66,.03,.03,.56,'#8b929c')}}
 if(q?.ht){const hs=q.ht/176,gw=((q.wt??70)/70/hs)**.85;for(const k of o){
  // 머리(얼굴·머리카락·헬멧)는 체형과 상관없이 같은 크기. 목 높이를 따라 위아래로만 옮긴다
  const head=k[2]>=1.49&&!(Math.abs(k[0])>.38&&Math.abs(k[1])<.1&&k[2]<1.7);
  if(head){k[2]+=1.5*(hs-1);continue}
  k[0]*=gw;k[1]*=gw;k[2]*=hs;k[3]=k[3].map(([z,x,y,d=0])=>[z*hs,x*gw,y*gw,d*gw])}}
 o.sd=true;return o}}
// 큰 면 위의 눈·줄무늬가 가려지지 않도록 상자 단위로 뒤에서 앞으로 그린다
{const base=draw3d;draw3d=function(cv,parts,yaw,scale,cz){
 if(!parts.sd)return base(cv,parts,yaw,scale,cz);
 const g=cv.getContext('2d'),c=Math.cos(yaw),n=Math.sin(yaw),P=(x,y,z)=>{const X=x*c-y*n,Y=x*n+y*c;return[cv.width/2+X*scale,cv.height/2-(z-cz-Y*.18)*scale]};
 const list=parts.map(([x,y,z,rings,col],i)=>{const [a,b_]=rings,flat=b_[2]<.012||a[2]<.012,hair=y<-.2&&z>1.4;
  const face_=flat&&y>.15;
  return{hide:face_&&c<=.2,key:x*n+y*c+z*.35+(face_?1:0)+(hair?-.5*c:0),i,x,y,z,rings,col}}).filter(k=>!k.hide).sort((a,z)=>a.key-z.key||a.i-z.i);
 g.clearRect(0,0,cv.width,cv.height);
 for(const{x,y,z,rings,col}of list){const h=parseInt(col.length<7?[...col.slice(1)].map(d=>d+d).join(''):col.slice(1),16);
  const [lo,hi]=rings,hz=(hi[0]-lo[0])/2,thin=Math.min(hz,lo[1]*.707,lo[2]*.707)<.032;
  const at=u=>{const k=(u+1)/2,m=i=>(lo[i]??0)+((hi[i]??0)-(lo[i]??0))*k;return[m(0),m(1)*.707,m(2)*.707,m(3)]};
  // 얇은 장식은 상자, 나머지는 모서리를 깎은 다면체. 큰 덩어리(머리, 몸통)는 면을 더 나눈다
  const big=!thin&&hz>.15&&lo[1]>.3,bands=thin?[[-1,1],[1,1]]:big?[[-1,.62],[-.82,.88],[-.45,1],[.1,1.035],[.55,.99],[.84,.87],[1,.6]]:[[-1,.72],[-.68,1],[.68,1],[1,.72]];
  const R=bands.map(([u,s])=>{const [dz,hw,hd,dy]=at(u),c_=thin?0:Math.min(hw,hd)*(big?.5:.42),W_=hw*s,D=hd*s,q=c_*s;
   const pts=thin?[[W_,D],[-W_,D],[-W_,-D],[W_,-D]]:big?[[W_,D-q],[W_-q*.3,D-q*.3],[W_-q,D],[-W_+q,D],[-W_+q*.3,D-q*.3],[-W_,D-q],[-W_,-D+q],[-W_+q*.3,-D+q*.3],[-W_+q,-D],[W_-q,-D],[W_-q*.3,-D+q*.3],[W_,-D+q]]:[[W_,D-q],[W_-q,D],[-W_+q,D],[-W_,D-q],[-W_,-D+q],[-W_+q,-D],[W_-q,-D],[W_,-D+q]];
   return pts.map(([px,py])=>[x+px,y+dy+py,z+dz])});
  const mid=[x,y+((lo[3]??0)+(hi[3]??0))/2,z+(lo[0]+hi[0])/2];
  const face=q=>{const m=[0,1,2].map(i=>q.reduce((s,p)=>s+p[i],0)/q.length),e1=q[1].map((v,i)=>v-q[0][i]),e2=q[2].map((v,i)=>v-q[0][i]);
   let N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];if(N[0]*(m[0]-mid[0])+N[1]*(m[1]-mid[1])+N[2]*(m[2]-mid[2])<0)N=N.map(v=>-v);
   const l=Math.hypot(...N)||1,nx=(N[0]*c-N[1]*n)/l,ny=(N[0]*n+N[1]*c)/l,nz=N[2]/l;if(ny+nz*.18<=0)return;
   const k=.6+.52*Math.max(0,-nx*.45+ny*.62+nz*.64);
   g.beginPath();q.forEach((p,i)=>g[i?'lineTo':'moveTo'](...P(...p)));g.closePath();g.fillStyle=g.strokeStyle=`rgb(${[16,8,0].map(s=>Math.min(255,(h>>s&255)*k)|0)})`;g.lineWidth=.8;g.fill();g.stroke()};
  const M=R[0].length;for(let r=0;r<R.length-1;r++)for(let i=0;i<M;i++){const j=(i+1)%M;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
  face(R[0]);face(R.at(-1))}
}}
// ── 경기 화면: 관절을 SD 비율로 옮겨 상자로 그린다
{const base=drawPlayer;drawPlayer=function(){
 if(!sdOn())return base();
 const d=C.players.find(x=>x.pid===p.pid),R=sdRole(d??p),e=gearOf(p),CH=charOf(d),GR=d?.grade??0,K={...gearSkin(p),...(CH&&{skin:cosValue(d,'skin')??CH.skin})},J=simulate(p),lift=p.z??0,hs=hr(p),gw=girth(p),parts=[];
 fill(ring(p.x,p.y,0,.5),'#0004');if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);
 const v=k=>{const q=J[k].slice(0,3),z=q[2]-lift,h=.72*hs;q[2]=lift+(z<h?z*.72:h*.72+(z-h)*.8);return q};
 const add=(a,z,w,t,c)=>parts.push([a,z,w,t,c]),mid=(a,z,t)=>a.map((x,i)=>x+(z[i]-x)*t),up=(a,n)=>[a[0],a[1],a[2]+n],f=[Math.cos(p.h),Math.sin(p.h),0],l=[-f[1],f[0],0],mv=(a,x,y)=>[a[0]+f[0]*x+l[0]*y,a[1]+f[1]*x+l[1]*y,a[2]];
 const hip=v('hip'),ch=v('chest'),hd=v('head');
 add(mid(hip,ch,-.15),mid(hip,ch,.15),.44*gw,.3,K.pants);add(mid(hip,ch,.15),mid(hip,ch,1.12),.54*gw,.34,K.shirt);
 for(const y of[-.14,.14])add(mv(mid(hip,ch,.2),.18,y),mv(mid(hip,ch,1.05),.18,y),.035,.02,'#e9ebee');
 const h0=up(hd,-.2),h1=up(hd,.34),hair=cosValue(d,'haircolor')??CH?.hair??R.hair;add(mid(hip,ch,1.02),up(h0,.06),.22,.2,K.skin);add(h0,h1,.62,.56,K.skin);
 for(const [x,y,z,w,dd,h] of hairBoxes(d?.look?.hair??CH?.style??R.style)){const c0=mv(mid(h0,h1,.5),y*.84,x*.84);add(up(c0,(z-h/2)*.84),up(c0,(z+h/2)*.84),w*.84,dd*.84,hair)}
 for(const s of[-1,1])add(mv(mid(h0,h1,.38),.29,s*.13),mv(mid(h0,h1,.6),.29,s*.13),GR>=2?.09:.075,.02,'#3a2018');
 if(GR>=3){add(up(ch,.08),up(ch,.14),.6*gw,.38,CH.accent)}
 if(GR>=4)line(ring(p.x,p.y,.04,.62+Math.sin(time*4)*.04),CH.accent,3,true);
 if(!CH&&R.band)add(mid(h0,h1,.76),mid(h0,h1,.86),.68,.62,'#e9ebee');
 if(R.helmet||e.head){add(mid(h0,h1,.86),mid(h0,h1,1.26),.7,.64,'#e9ebee');add(mid(h0,h1,1.2),mid(h0,h1,1.34),.18,.5,e.head?trimOf(e,'head'):K.shirt);
  if(R.helmet)for(const t of[.12,.4])add(mv(mid(h0,h1,t),.34,-.3),mv(mid(h0,h1,t),.34,.3),.035,.035,'#8b929c')}
 for(const s of[1,-1]){const sh=v('sh'+s),el=v('el'+s),ha=v('ha'+s),kn=v('kn'+s),ft=v('ft'+s);
  add(sh,mid(sh,el,.75),.19,.19,K.shirt);add(mid(sh,el,.75),ha,.14,.14,K.skin);add(mid(el,ha,.75),mid(el,ha,1.12),.17,.17,'#2b2f38');
  add(up(sh,.02),up(sh,.14),.23*R.pad,.27*R.pad,e.top?trimOf(e,'top'):'#e9ebee');
  add(mv(hip,0,s*.14*gw),kn,.23,.23,K.pants);add(up(kn,-.07),up(kn,.07),.19,.19,K.skin);add(kn,mid(kn,ft,.45),.17,.17,K.skin);add(mid(kn,ft,.45),ft,.18,.18,'#e9ebee');add(mv(ft,-.11,0),mv(ft,.2,0),.22,.14,K.shoe);
  if(R.knee||e.bottom)add(mid(hip,kn,.86),mid(kn,ft,.12),.2,.2,e.bottom?trimOf(e,'bottom'):'#2b2f38')}
 const el=v('el'+p.hd),ha=v('ha'+p.hd),u=unit(sub(ha,el)),[len,w]=R.blade,at=a=>{const q=ha.map((x,i)=>x+u[i]*a);q[2]=Math.max(.07,q[2]);return q};
 add(mid(el,ha,.25),mid(el,ha,1.1),.22,.22,e.claw?trimOf(e,'claw'):'#e9ebee');add(at(.02),at(W[p.g]*len*1.5+.25),w*1.6,.07,'#c8a06a');
 const far=q=>{const m=sub(mid(q[0],q[1],.5),eye);return dot(m,m)};parts.sort((a,z)=>far(z)-far(a)).forEach(q=>lowbox(...q,l));
}}
// 경기 화면용 다면체: 가까운 선수의 큰 부위만 모서리를 깎고, 작거나 먼 것은 상자로 그려 부담을 줄인다
const SD_LIGHT=unit([-.4,-.5,.75]);
function lowbox(A,B,wa,wb,col,ref){
 if(Math.min(wa,wb)<.1||cam(A)[2]>24)return box(A,B,wa,wb,col,ref);
 const d=unit(sub(B,A)),k=dot(ref,d),u=unit(ref.map((v,i)=>v-d[i]*k+(i==2?1e-4:0))),v=cross(d,u),big=wa>.45,h=parseInt(col.length<7?[...col.slice(1)].map(x=>x+x).join(''):col.slice(1),16);
 const R=(big?[[0,.7],[.17,.97],[.5,1.03],[.83,.96],[1,.66]]:[[0,.74],[.2,1],[.8,1],[1,.74]]).map(([t,s])=>{const o=A.map((x,i)=>x+(B[i]-x)*t),a=wa/2*s,b_=wb/2*s,q=Math.min(a,b_)*.45;
  return[[a,b_-q],[a-q,b_],[-a+q,b_],[-a,b_-q],[-a,-b_+q],[-a+q,-b_],[a-q,-b_],[a,-b_+q]].map(([x,y])=>o.map((c,i)=>c+u[i]*x+v[i]*y))});
 const mid=A.map((x,i)=>(x+B[i])/2);
 const face=q=>{const m=[0,1,2].map(i=>q.reduce((s,p_)=>s+p_[i],0)/q.length);let N=cross(sub(q[1],q[0]),sub(q[2],q[0]));if(dot(N,sub(m,mid))<0)N=N.map(x=>-x);
  if(dot(N,sub(eye,m))<=0)return;const l=.62+.5*Math.max(0,dot(unit(N),SD_LIGHT));
  path(q,true);g.fillStyle=g.strokeStyle=`rgb(${[16,8,0].map(s=>Math.min(255,(h>>s&255)*l)|0)})`;g.lineWidth=.7;g.fill();g.stroke()};
 for(let r=0;r<R.length-1;r++)for(let i=0;i<8;i++){const j=(i+1)%8;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
 face(R[0]);face(R.at(-1));
}
;
// ===== gen-data =====
// 랜덤 선수 생성 데이터. 항목을 추가하면 자동 적용됩니다
const GEN={
 skin:['#fde6d6','#f8dcc4','#f2c9a6','#eabf98','#dfae86','#c98e66','#a96f4c','#8f5a3c'],
 hairColor:['#1c1a19','#2e2a28','#4a2f1d','#8a5a34','#c9863a','#d8cba8','#5b6470','#5e1f28'],
 // 성향별 [평균 키, 근육량(BMI)], 잘하는 능력치, 부족한 능력치
 type:{
  gk:{body:[186,23],up:['반응속도','블로킹'],down:['속도']},
  스트라이커:{body:[177,22],up:['가속도','골결정력','위치선정'],down:['태클']},
  커맨더:{body:[175,22],up:['짧은패스','긴패스','판단','시야'],down:['몸싸움']},
  파이터:{body:[184,25],up:['몸싸움','태클'],down:['민첩']},
  허슬러:{body:[174,23],up:['지구력','적극성'],down:['커브']},
  슈터:{body:[178,22.5],up:['슛파워','중거리슛'],down:['태클']},
  드리블러:{body:[170,21],up:['터치','민첩'],down:['몸싸움']}},
 // 체형 보정: 값이 1 커질 때 능력치 변화 (장단점이 맞바뀜)
 effect:{
  height:{몸싸움:3,블로킹:2,민첩:-2,밸런스:-2},
  heavy:{몸싸움:4,슛파워:2,가속도:-3,민첩:-2,지구력:-1},
  arm:{블로킹:3,몸싸움:1,터치:-3},
  leg:{속도:4,슬라이딩:2,가속도:-3,밸런스:-2}}
};
;
// ===== gen =====
// 랜덤 선수 생성: 성향 → 체형 → 능력치 → 외형. 숫자는 gen-data.js에서 조절
const bell=()=>lrnd()+lrnd()+lrnd()-1.5; // 대략 -1.5~1.5, 평균 근처가 자주 나옴
const faceOf=q=>({skin:natFace(q).skin??one(GEN.skin),hair:natFace(q).hair??one(GEN.hairColor),style:one(hairFor(isFemale(q)?'f':'m'))});
function genPlayer(q){
 const T=GEN.type[q.gk?'gk':q.tend]??{body:[176,22.5],up:[],down:[]},[h,bmi]=T.body;
 q.ht=Math.round(lim(h+bell()*9,160,200));
 q.wt=Math.round(lim((bmi+bell()*2)*(q.ht/100)**2,50,105));
 q.arm=+bell().toFixed(2);q.leg=+bell().toFixed(2);
 const add=(k,v)=>{if(k in q.stat)q.stat[k]=lim(Math.round(q.stat[k]+v))};
 for(const k of T.up)add(k,6);for(const k of T.down)add(k,-6);
 const body={height:(q.ht-176)/10,heavy:(q.wt/(q.ht/100)**2-22.5)/2,arm:q.arm,leg:q.leg};
 for(const[part,list]of Object.entries(GEN.effect))for(const[k,v]of Object.entries(list))add(k,v*body[part]);
 q.face=faceOf(q);
 return q}
// 성별은 게임의 기존 판정을 따르고, 성별에 맞지 않는 머리는 맞는 것으로 바꿔 보여 준다
function charOf(q){
 if(!q?.face)return null;
 const f=isFemale(q),list=hairFor(f?'f':'m');
 return{...q.face,sex:f?'여':'남',style:list.includes(q.face.style)?q.face.style:list[(q.pid??0)%list.length]}}
function portrait(c,w=96,h=132,q){const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;cv.style.cssText=`width:${w}px;height:${h}px`;draw3d(cv,model({},q??{tend:c.tend,ht:c.ht,wt:c.wt,look:{},kit:{shirt:C.clubs[C.my].color??'#3d6da8'}}),-.45,h*.66,1.2);return cv}
// 예전(뽑기 방식) 저장을 한 번만 바꾼다. 이름·능력치는 유지
function migrateGacha(){
 if(!C||C.genV)return;
 for(const q of C.players){delete q.cid;delete q.grade;delete q.star;q.face??=faceOf(q)}
 if(C.mode==='manager'){
  C.clubs[C.my].money+=C.scout??0;
  for(const _ of C.locker??[])makePlayer(null,{level:rint(52,62)});
  while(squad(C.my).length<8){const q=makePlayer(C.my,{level:C.clubs[C.my].level,gk:!squad(C.my).some(p=>p.gk)});q.wage=wageAsk(q,C.my)}}
 for(const k of['charInit','shards','wild','locker','cpity','scout','fresh'])delete C[k];
 C.genV=1;save()}
renderStep('gen',()=>{},()=>{migrateGacha();balanceSex()});
;
// ===== flow =====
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
 const ticket=home?ticketOf(c,C.my):0,wage=squad(C.my).reduce((s,q)=>s+q.wage,0);
 return{home,ticket,wage,net:ticket+CD.money.sponsor-wage}}
MVIEW.more=()=>{const c=C.clubs[C.my],n=v=>Math.round(v).toLocaleString(),r=roundMoney(c),sign=v=>(v>0?'+':v<0?'−':'')+n(Math.abs(v)),word=v=>v>0?'흑자':v<0?'적자':'본전';
 const g=el(`<div class="fl-more"><header><small>${C.season}시즌 ${C.round+1}라운드</small><h2>${esc(c.name)}</h2></header><dl>${[['보유 자금',n(c.money)],['팬',n(c.fans)+'명'],[r.home?'홈 경기 티켓 수입':'티켓 수입 (원정)',sign(r.ticket)],['라운드 후원금','+'+n(CD.money.sponsor)],['선수단 주급 합계',sign(-r.wage)]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><section class="fl-net ${r.net<0?'minus':''}"><small>이번 라운드 예상 손익 (패배 기준)</small><b>${word(r.net)} ${sign(r.net)}</b><p>${[['승리',CD.money.win],['무승부',CD.money.draw]].map(([k,v])=>`${k}하면 ${word(r.net+v)} ${sign(r.net+v)}`).join(' · ')}</p></section></div>`);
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
;
// ===== ux =====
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
;
// ===== hair =====
// 머리 스타일 데이터. 항목을 추가하면 랜덤 생성과 그림에 자동 적용됩니다
// sex: 'm' 남성, 'f' 여성, 'u' 공용. 좌표는 머리 중심 기준 [x, 앞뒤 y, 높이 z]
const HAIR={
 sports:{name:'숏 스포츠',sex:'m',draw:h=>{h.cap(.02);for(const x of[-.27,-.09,.09,.27])for(const y of[-.16,.08])h.lock([x,y,.38],[x*1.12,y+.03,.51],[x*1.2,y+.1,.56],.11);h.bangs([[-.24,-.27,.23],[0,.02,.25],[.24,.29,.23]],.11)}},
 dandy:{name:'댄디 컷',sex:'m',draw:h=>{h.cap(.04);h.bangs([[-.26,-.33,.12],[-.12,-.18,.15],[.03,-.06,.14],[.17,.09,.17],[.29,.3,.11]],.13);h.sides(-.06)}},
 parted:{name:'가르마 컷',sex:'m',draw:h=>{h.cap(.05);for(const s of[-1,1]){h.lock([s*.03,.18,.46],[s*.2,.4,.37],[s*.37,.37,.07],.15);h.lock([s*.08,.08,.46],[s*.36,.27,.33],[s*.43,.2,.02],.13)}h.sides(-.05)}},
 regent:{name:'리젠트 포마드',sex:'m',draw:h=>{h.cap(.01);for(const x of[-.2,0,.2])h.lock([x,.3,.33],[x*1.1+.04,.34,.6],[x+.14,-.24,.46],.16);h.sides(-.02)}},
 twin:{name:'트윈테일',sex:'f',draw:h=>{h.cap(.03);h.fringe();for(const s of[-1,1]){h.tie([s*.46,-.08,.24]);h.lock([s*.45,-.08,.24],[s*.68,-.08,-.08],[s*.6,-.02,-.62],.16);h.lock([s*.36,.24,.22],[s*.44,.3,-.08],[s*.4,.3,-.3],.07)}}},
 bob:{name:'단발머리',sex:'f',draw:h=>{h.cap(.03);h.fringe();h.curtain(-.34)}},
 tail:{name:'포니테일',sex:'f',draw:h=>{h.cap(.03);h.fringe();h.sides(-.2);h.tie([0,-.34,.36]);h.lock([0,-.36,.37],[.34,-.56,.3],[.54,-.3,-.45],.21)}},
 bun:{name:'만두머리',sex:'f',draw:h=>{h.cap(.03);h.bangs([[-.08,-.33,.1],[.08,.33,.1]],.17);h.sides(-.22);for(const s of[-1,1])h.ball([s*.36,-.06,.48],.17)}},
 wolf:{name:'울프 컷',sex:'u',draw:h=>{h.cap(.04);h.bangs([[-.2,-.3,.08],[-.05,.04,.13],[.18,.27,.09]],.13);h.sides(-.18);for(const x of[-.3,-.1,.1,.3])h.lock([x,-.3,.1],[x*1.3,-.38,-.25],[x*1.9,-.34,-.52],.14)}},
 long:{name:'롱 헤어',sex:'u',draw:h=>{h.cap(.03);h.fringe();h.curtain(-.78)}},
 perm:{name:'투블럭 펌',sex:'u',draw:h=>{h.cap(.14);for(const [x,y,z] of[[-.27,.2,.38],[0,.24,.43],[.27,.2,.38],[-.3,-.08,.4],[0,-.03,.5],[.3,-.08,.4],[-.15,-.25,.42],[.15,-.25,.42]])h.ball([x,y,z],.16);h.bangs([[-.22,-.14,.22],[.02,.12,.24],[.25,.33,.2]],.11)}},
 braid:{name:'땋은 머리',sex:'u',draw:h=>{h.cap(.03);h.fringe();h.sides(-.1);for(const s of[-1,1]){for(let i=0;i<4;i++)h.ball([s*(.42+i*.025),.02+i*.02,-.22-i*.14],.12-i*.012);h.tie([s*.52,.09,-.74]);h.lock([s*.52,.09,-.74],[s*.54,.1,-.8],[s*.55,.11,-.9],.07)}}},
 // 기본 머리 (남 3, 여 3)
 bm1:{name:'기본 숏',sex:'m',basic:1,draw:h=>{h.cap(.01);h.bangs([[-.14,-.15,.23],[.14,.15,.23]],.11)}},
 bm2:{name:'기본 바가지',sex:'m',basic:1,draw:h=>{h.cap(.03);h.fringe()}},
 bm3:{name:'기본 옆넘김',sex:'m',basic:1,draw:h=>{h.cap(.02);h.bangs([[-.2,.02,.27],[0,.21,.24],[.2,.34,.19]],.13)}},
 bf1:{name:'기본 단발',sex:'f',basic:1,draw:h=>{h.cap(.03);h.fringe();h.curtain(-.28)}},
 bf2:{name:'기본 묶음',sex:'f',basic:1,draw:h=>{h.cap(.02);h.fringe();h.tie([0,-.42,.05]);h.lock([0,-.43,.05],[0,-.52,-.15],[0,-.46,-.42],.15)}},
 bf3:{name:'기본 생머리',sex:'f',basic:1,draw:h=>{h.cap(.02);h.bangs([[-.1,-.34,.12],[.1,.34,.12]],.16);h.curtain(-.55)}},
 // 희귀 스타일
 topknot:{name:'사무라이 탑넛',sex:'u',draw:h=>{h.cap(.01);h.tie([0,-.08,.5]);h.ball([0,-.1,.6],.15);h.lock([.3,.25,.32],[.45,.28,.05],[.42,.3,-.25],.07)}},
 viking:{name:'바이킹 브레이드',sex:'u',draw:h=>{h.cap(.08);h.curtain(-.5);for(const s of[-1,0,1])for(let i=0;i<5;i++)h.ball([s*.2,.3-i*.15,.47-Math.abs(i-2)*.02],.09)}},
 flower:{name:'플라워 브레이드',sex:'f',draw:h=>{h.cap(.04);h.sides(-.25);for(let i=0;i<7;i++){const x=(i-3)*.13,z=.47-Math.abs(x)*.3;h.blossom([x,.18,z],['#e2453c','#f59a2a','#f7d23e'][i%3])}}},
 dread:{name:'라스타 드레드',sex:'u',draw:h=>{h.cap(.05);for(let i=0;i<11;i++){const a=2.85+i*.372,x=Math.cos(a),y=Math.sin(a);h.lock([x*.34,y*.28,.4],[x*.52,y*.42,0],[x*.5,y*.4,-.6],.08)}h.band()}}
};
// 추가 스타일. 비슷한 모양은 도우미로 만든다
{const add=(k,name,sex,draw)=>HAIR[k]={name,sex,draw};
const locks=(h,list,r)=>{for(const[a,b,c]of list)h.lock(a,b,c,r)};
const balls=(h,n,rad,z,r,from=0,to=6.283)=>{for(let i=0;i<n;i++){const a=from+(to-from)*i/n;h.ball([Math.cos(a)*rad,Math.sin(a)*rad*.85,z],r)}};
add('ivy','아이비리그 컷','m',h=>{h.cap(.02);locks(h,[-.18,0,.18].map(x=>[[x,.2,.4],[x,.38,.45],[x+.05,.36,.34]]),.11)});
add('crew','크롭 컷','m',h=>{h.cap(.08);h.bangs([-.27,-.14,0,.14,.27].map(x=>[x,x,.26]),.08)});
add('pixie','픽시 컷','u',h=>{h.cap(.03);h.bangs([[-.3,-.42,.08],[-.14,-.26,.13],[.02,-.1,.18],[.18,.08,.22]],.11);h.sides(.02)});
add('pomade','포마드 컷','m',h=>{h.cap(0);locks(h,[-.24,-.08,.08,.24].map(x=>[[x,.34,.34],[x,.1,.56],[x,-.3,.4]]),.11)});
add('gail','가일 컷','m',h=>{h.cap(.03);locks(h,[[[-.1,.2,.45],[.08,.42,.48],[.32,.38,.2]],[[-.14,.2,.44],[-.34,.36,.38],[-.42,.28,.18]]],.17)});
add('leaf','리프 컷','u',h=>{h.cap(.04);for(const s of[-1,1])locks(h,[[[s*.04,.2,.47],[s*.34,.42,.3],[s*.5,.24,-.05]],[[s*.2,.04,.46],[s*.5,.12,.1],[s*.52,-.14,-.2]]],.15)});
add('hush','허쉬 컷','u',h=>{h.cap(.04);h.fringe();h.curtain(-.36);for(const s of[-1,1])h.lock([s*.44,.1,-.1],[s*.52,.12,-.34],[s*.66,.14,-.46],.1)});
add('side','사이드 테일','f',h=>{h.cap(.03);h.fringe();h.tie([.47,-.1,.22]);h.lock([.48,-.1,.22],[.76,-.06,-.05],[.62,.08,-.55],.2)});
add('wave','웨이브 롱','f',h=>{h.cap(.04);h.bangs([[-.2,-.4,.14],[.2,.4,.14]],.15);h.curtain(-.6);for(const s of[-1,1])for(let i=0;i<5;i++)h.ball([s*(.46+(i%2)*.06),.08,.1-i*.17],.13)});
add('hippie','히피 펌','u',h=>{h.cap(.08);h.fringe();for(let j=0;j<4;j++)balls(h,9,.47,.26-j*.17,.12,2.6,6.9)});
add('lowbun','로우 번','f',h=>{h.cap(.03);h.bangs([[-.1,-.38,.08],[.1,.38,.08]],.15);h.sides(-.15);h.ball([0,-.44,-.02],.24)});
add('mohican','모히칸','u',h=>{for(let i=0;i<6;i++){const y=.3-i*.14;h.lock([0,y,.34],[0,y,.56],[0,y-.08,.7-Math.abs(i-2)*.04],.11)}});
add('bigafro','아프로','u',h=>{h.cap(.14);h.ball([0,-.05,.5],.34);balls(h,11,.4,.4,.2);balls(h,8,.45,.15,.17,2.7,6.8)});
add('drill','드릴 트윈','f',h=>{h.cap(.03);h.fringe();for(const s of[-1,1]){h.tie([s*.48,-.06,.26]);for(let i=0;i<6;i++)h.ball([s*(.58+(i%2)*.05),-.04,.12-i*.15],.17-i*.018)}});
add('rococo','로코코 업두','f',h=>{h.cap(.04);h.ball([0,-.1,.6],.34);h.ball([0,-.02,.86],.22);balls(h,10,.4,.38,.14);for(const s of[-1,1])for(let i=0;i<3;i++)h.ball([s*.46,.1,-.05-i*.14],.09);h.tie([.3,.2,.6])});
add('elf','엘븐 브레이드','u',h=>{h.cap(.03);h.bangs([[-.1,-.4,.1],[.1,.4,.1]],.13);h.curtain(-.72);for(const s of[-1,1])for(let i=0;i<7;i++)h.ball([s*.46,.2,.14-i*.12],.08);for(let i=-3;i<=3;i++)h.blossom([i*.12,.34-Math.abs(i)*.03,.38],'#dfe6ef')});
}
const HAIR_OLD={short:'sports',crop:'dandy',side:'parted',swept:'regent',spike:'sports',mohawk:'regent',afro:'perm'};
const hairFor=sex=>Object.keys(HAIR).filter(k=>[sex,'u'].includes(HAIR[k].sex));
function drawHair(st,hair,accent,HZ,{loft,blob,tone}){
 const P=([x,y,z])=>[x,y,HZ+z],dark=tone(hair,-.1),shade=x=>x<0?dark:hair;
 const h={
  cap(f){loft([0,-.02,HZ+.1],[0,-.02,HZ+.47],[[0,.425,.355],[.4,.445,.372],[.75,.38,.315],[1,.17,.15]],hair,{n:14,e:3,keep:m=>!(m[1]>.28&&m[2]<HZ+.24+f*.5)})},
  lock(a,b,c,r){const col=shade(a[0]);loft(P(a),P(b),[[0,r*.8,r*.5],[1,r,r*.55]],col,{n:6,e:2});loft(P(b),P(c),[[0,r,r*.55],[.6,r*.72,r*.4],[1,r*.2,r*.14]],col,{n:6,e:2})},
  bangs(list,r){for(const[x,tx,tz]of list)h.lock([x*.7,.14,.45],[x,.39,.33],[tx,.385,tz],r)},
  fringe(){h.bangs([[-.27,-.31,.13],[-.09,-.11,.16],[.09,.08,.15],[.27,.31,.13]],.12)},
  sides(z){for(const s of[-1,1])h.lock([s*.37,.12,.3],[s*.45,.16,.06],[s*.41,.2,z],.11)},
  curtain(z){loft([0,-.3,HZ+z],[0,-.2,HZ+.34],[[0,.36,.07],[.12,.46,.12],[.6,.48,.17],[1,.41,.2]],hair,{n:18,e:3.2});
   for(const s of[-1,1])loft([s*.43,.02,HZ+z],[s*.38,.08,HZ+.3],[[0,.055,.11],[.14,.09,.19],[1,.085,.21]],hair,{n:12,e:3})},
  ball(c,r){blob(P(c),r,r,r*.9,shade(c[0]),{n:7,e:2})},
  blossom(c,col){blob(P(c),.085,.085,.075,col,{n:6,e:2})},
  band(){loft([0,-.02,HZ+.25],[0,-.02,HZ+.33],[[0,.46,.385],[1,.45,.375]],'#2f8f4e',{n:20,e:3})},
  tie(c){blob(P(c),.07,.07,.06,accent,{n:6,e:2})}};
 if(st==='bald')return;
 loft([0,-.2,HZ-.26],[0,-.2,HZ+.2],[[0,.3,.12],[.3,.41,.17],[1,.43,.18]],dark,{n:12,e:3});
 (HAIR[HAIR_OLD[st]??st]?.draw??(g=>{if(st!=='buzz')g.fringe()}))(h);
}
;
// ===== face =====
// 표정 데이터. 위에서부터 조건(when)이 먼저 맞는 표정을 씁니다. 항목을 추가하면 자동 적용됩니다
// d.eye(x,z,w,h,색) 사각 판, d.line(x1,z1,x2,z2,색) 선. 좌표는 얼굴 가운데 기준
const INK='#2a1613',RED='#8e2f2c';
const eyes=d=>{for(const s of[-1,1]){const x=s*(d.look?.dx??.175),z=d.look?.dz??0;const[w,h]=d.look?.shape??[1,1];
 if(d.look?.female){const top=z-.02+.088*h;d.line(x-s*.05*w,top,x+s*.075*w,top+.008,INK);for(const[a,u,v]of[[.045,.04,.04],[.07,.055,.012]])d.line(x+s*a*w,top,x+s*(a+u)*w,top+v,INK)}
 d.eye(x,z-.02,.066*w,.088*h,INK);d.eye(x,z-.06*h,.048*w,.032*h,d.look?.iris??'#6b3a2c',1);d.eye(x-.022,z+.028,.022,.026,'#fff',2);d.eye(x+.024,z-.05,.01,.012,'#fff',2)}};
const brows=(d,inner,outer)=>{for(const s of[-1,1]){const z=d.look?.dz??0;for(const o of d.look?.thick?[0,.017,.032]:[0])d.line(s*.09,inner+z+o,s*.25,outer+z+o,INK)}};
const smile=d=>{const c=d.look?.lip;if(c){d.eye(0,-.172,.062,.014,c);d.eye(0,-.198,.046,.017,c)}
 d.line(-.08,-.15,0,-.19,c??RED);d.line(0,-.19,.08,-.15,c??RED)};
const FACE={
 surprised:{when:p=>p.fall>time&&time-p.faceFall<.4,draw(d){brows(d,.14,.13);for(const s of[-1,1]){d.eye(s*.175,-.01,.082,.104,'#fff');d.eye(s*.175,-.01,.036,.048,INK,1)}d.eye(0,-.19,.05,.062,RED)}},
 hurt:{when:p=>p.fall>time,draw(d){brows(d,.13,.09);for(const s of[-1,1]){const x=s*.175;d.line(x-.055,.04,x+.055,-.07,INK);d.line(x-.055,-.07,x+.055,.04,INK)}d.line(-.07,-.2,-.02,-.17,RED);d.line(-.02,-.17,.03,-.2,RED);d.line(.03,-.2,.08,-.17,RED)}},
 happy:{when:p=>p.faceHappy>time,draw(d){brows(d,.13,.12);for(const s of[-1,1]){const x=s*.175;d.line(x-.065,-.04,x,.035,INK);d.line(x,.035,x+.065,-.04,INK)}d.eye(0,-.17,.09,.028,RED);d.eye(0,-.205,.06,.022,RED,1)}},
 effort:{when:p=>p.stun>time||p.brace>time||p.crab||p.dash,draw(d){brows(d,.04,.13);for(const s of[-1,1]){const x=s*.175;d.line(x-s*.055,-.04,x+s*.055,0,INK);d.line(x-s*.055,-.04,x+s*.055,-.08,INK)}d.eye(0,-.175,.085,.034,RED);d.eye(0,-.175,.072,.018,'#fff',1)}},
 focus:{when:p=>p.wind||p.swing>0,draw(d){eyes(d);brows(d,.07,.12);d.eye(0,-.175,.055,.012,RED)}},
 tired:{when:p=>(p.sta??1)<.35,draw(d){brows(d,.13,.08);for(const s of[-1,1]){d.eye(s*.175,-.05,.064,.045,INK);d.line(s*.1,0,s*.25,0,INK)}d.eye(0,-.18,.045,.035,RED);d.eye(.31,.05,.022,.04,'#8fd4ff',2)}},
 normal:{when:()=>true,draw(d,female){eyes(d);if(female)brows(d,.078,.072);else brows(d,.12,.12);smile(d)}}
};
// 넘어지는 순간을 기록하고, 가장 가까운 상대를 잠깐 웃게 한다
const faceSeen=new Set();
function faceState(p){
 if(faceSeen.size>30)faceSeen.clear();faceSeen.add(p);
 if(p.fall>time&&!(p.faceEnd>time)){p.faceFall=time;
  const near=[...faceSeen].filter(o=>o.team!==p.team&&!(o.fall>time)&&Math.hypot(o.x-p.x,o.y-p.y)<2.5).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if(near)near.faceHappy=time+1.2}
 p.faceEnd=p.fall;
 return Object.keys(FACE).find(k=>FACE[k].when(p))}
function drawFace(name,female,plate,line,look){
 const HZ=1.86,F=.338,d={look,eye:(x,z,w,h,col,layer=0)=>plate(x,HZ+z,w,h,col,F+layer*.003),line:(x1,z1,x2,z2,col)=>line(x1,HZ+z1,x2,HZ+z2,col,F+.007)};
 (FACE[name]??FACE.normal).draw(d,female);
 if(look?.freckle)for(const s of[-1,1])for(const[x,z]of[[.22,-.115],[.255,-.135],[.29,-.112]])d.eye(s*x,z,.008,.008,'#b0704a',2);
 if(look?.mole)d.eye(.12,-.2,.011,.011,INK,2)}
;
// ===== face-data =====
// 얼굴: 국적 계열별 피부·머리·눈동자 색. 선수 번호로 고르므로 저장 파일을 바꾸지 않아도 항상 같은 얼굴입니다
const FACE_POOL={
 east:{skin:['#fbd9bd','#f3c9a5','#e9b98f'],hair:['#1c1716','#2b1f1a','#3d2a20'],iris:['#3a241c','#5a362a']},
 euro:{skin:['#fbdccb','#f4cbb0','#e8b594','#8d5a3b'],hair:['#c9a15a','#7a4f2c','#4a2f1d','#a4492a','#1f1a18'],iris:['#3d6fa8','#4f7d4a','#6b3a2c','#6d7884']},
 latin:{skin:['#f0c4a0','#d9a277','#b97c52','#8a5636'],hair:['#1a1412','#33221a','#5a3b26'],iris:['#3a241c','#6b3a2c','#4f6b45']},
 mid:{skin:['#e8bb92','#d5a176','#bd855b'],hair:['#120f0e','#241813','#3a271c'],iris:['#2d1c16','#5a362a']},
 africa:{skin:['#8a5636','#6f4128','#55301f'],hair:['#0f0c0b','#1d1512'],iris:['#241712','#3a241c']}};
const FACE_NAT={kr:'east',jp:'east',cn:'east',en:'euro',us:'euro',au:'euro',de:'euro',nl:'euro',it:'euro',fr:'euro',es:'latin',pt:'latin',br:'latin',ar:'latin',tr:'mid',sa:'mid',ng:'africa'};
const BEARDS=['none','none','none','stubble','mustache','goatee','full'],EYE_SHAPES=[[1,1],[1.1,.82],[.92,1.08],[1.08,.92]];
function natFace(q){
 if(!q?.pid)return{};
 const P=FACE_POOL[FACE_NAT[q.nat]??'east'],pick=(a,k)=>a[(q.pid*k+(q.pid>>2))%a.length];
 return{skin:pick(P.skin,7),hair:pick(P.hair,11),iris:pick(P.iris,13),eye:pick(EYE_SHAPES,5),beard:!isFemale(q)&&q.age>=21?pick(BEARDS,3):'none'}}
;
// ===== chibi =====
// 로우폴리 SD 캐릭터 (WebGL). 선수 화면, 카드, 도감의 그림을 대신합니다. 경기 화면은 기존 방식 그대로. 마지막에 불러옵니다
(()=>{
const rgb=h=>{const n=parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const tone=(h,k)=>'#'+rgb(h).map(v=>Math.round(Math.max(0,Math.min(1,k>0?v+(1-v)*k:v*(1+k)))*255).toString(16).padStart(2,'0')).join('');
let V,M,Q=1; // M: [시작 위치, 뼈대, 장비 부위], Q: 곡면 분할 비율
const at_=(bone,slot)=>M.push([V.length,bone,slot]);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function tri(a,b,c,col){const n=norm(cross(sub(b,a),sub(c,a))),k=rgb(col);for(const p of[a,b,c])V.push(...p,...n,...k)}
const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
// 둥근 모서리 단면(e가 클수록 각짐)을 A에서 B로 이어 붙인다. rings: [위치 0~1, 폭, 두께]
function loft(A,B,rings,col,{n=12,e=3,keep,paint,side:sd}={}){
 n=Math.max(6,Math.round(n*Q));const d=norm(sub(B,A)),side=sd||(Math.abs(d[0])>.9?[0,1,0]:[1,0,0]),u=norm(sub(side,d.map(v=>v*(side[0]*d[0]+side[1]*d[1])))),v=cross(d,u);
 const R=rings.map(([t,w,h])=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*6.28318,c=Math.cos(a),s=Math.sin(a),x=Math.sign(c)*Math.abs(c)**(2/e)*w,y=Math.sign(s)*Math.abs(s)**(2/e)*h;return A.map((p,k)=>p+(B[k]-p)*t+u[k]*x+v[k]*y)}));
 const face=(q)=>{const m=q[0].map((_,k)=>q.reduce((s,p)=>s+p[k],0)/q.length);if(keep&&!keep(m))return;const cc=paint?paint(m):col;q.length===4?quad(...q,cc):tri(...q,cc)};
 for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
 const mid=r=>R[r][0].map((_,k)=>R[r].reduce((s,p)=>s+p[k],0)/n),a0=mid(0),a1=mid(R.length-1);
 for(let i=0;i<n;i++){const j=(i+1)%n;face([a0,R[0][j],R[0][i]]);face([a1,R.at(-1)[i],R.at(-1)[j]])}
}
const tube=(A,B,a,b,col,o)=>loft(A,B,[[0,a*.8,a*.8],[.08,a,a],[.92,b,b],[1,b*.8,b*.8]],col,{n:10,e:2.6,...o});
const blob=(c,w,d,h,col,o={})=>loft([c[0],c[1],c[2]-h],[c[0],c[1],c[2]+h],[[0,w*.55,d*.55],[.1,w*.86,d*.86],[.3,w,d],[.7,w,d],[.9,w*.84,d*.84],[1,w*.5,d*.5]],col,o);
const spike=(a,b,r,col)=>loft(a,b,[[0,r,r*.7],[.45,r*.85,r*.55],[1,.006,.006]],col,{n:6,e:2});
function build(S){
 V=[];M=[];const{skin,hair,jersey,accent,gear:E}=S,white='#f3f4f7',grey='#a7adb7',dark=tone(jersey,-.35);
 for(const s of[-1,1]){const x=s*.17,G=E.shoe,up=G?G.c:white,sole=G?G.t:'#d9dde4';
  at_('ft'+s,G&&'shoe');
  blob([x,.07,.1],.125,.2,.085,up,{e:3.5,paint:m=>m[2]<.055?sole:m[2]<.12&&m[1]>.02?(G?tone(up,.35):accent):up});
  for(const z of[.13,.16])tube([x-.06,.245,z],[x+.06,.245,z],.012,.012,G?G.t:grey);
  if(G){tube([x,0,.13],[x,0,.27],.112,.108,up);tube([x,0,.245],[x,0,.275],.118,.118,G.t);if(G.g>=1)for(const k of[-1,1])tube([x+k*.122,-.08,.07],[x+k*.118,.14,.12],.012,.012,G.t);
    if(G.g>=2){blob([x,-.08,.1],.11,.075,.075,tone(up,-.3),{e:3});tube([x-.11,.07,.19],[x+.11,.07,.19],.028,.028,'#17191e')}
    if(G.g>=3){blob([x,.21,.085],.105,.075,.06,'#202228',{e:3});for(const k of[-.04,.04])blob([x+k,.25,.165],.014,.014,.014,G.t)}}
  at_('sk'+s);tube([x,0,.14],[x,0,.4],.093,.1,white,{paint:m=>m[2]>.31&&m[2]<.36?jersey:white});tube([x,0,.39],[x,0,.52],.092,.1,skin);
  if(E.bottom){const K=E.bottom;at_('sk'+s,'bottom');tube([x,0,.4],[x,0,.6],.108,.114,K.c);for(const z of[.41,.575])tube([x,0,z],[x,0,z+.025],.118,.12,'#15171c');
   blob([x,.1,.5],.075,.045,.085,tone(K.c,.25),{e:2.6});blob([x,.142,.5],.04,.014,.05,K.t);
   if(K.g>=2)blob([x,.125,.5],.092,.055,.105,tone(K.c,K.g>=4?-.08:.12),{e:3});
   if(K.g>=3)for(const k of[-.12,.12]){tube([x+k,0,.4],[x+k,0,.6],.019,.019,'#8f959f');blob([x+k*1.08,0,.5],.028,.034,.034,K.t)}
   if(K.g>=4)tube([x-.05,.182,.5],[x+.05,.182,.5],.011,.011,K.t)}
  at_('th'+s);tube([x,0,.5],[x,0,.63],.098,.11,skin);
  loft([x,0,.6],[s*.13,0,.86],[[0,.15,.155],[.12,.165,.17],[1,.14,.165]],jersey,{n:12,e:3.4,paint:m=>m[2]<.645?white:Math.abs(m[0])>.27?white:jersey})}
 at_('torso');
 loft([0,0,.79],[0,0,.93],S.body?.curve?[[0,.315,.19],[1,.235,.155]]:[[0,.265,.17],[1,.25,.16]],jersey,{n:16,e:3.4});
 const W=S.body?.curve?[[0,.25,.165],[.2,.205,.145],[.55,.27,.215],[.85,.295,.175],[1,.17,.12]]:S.sex==='남'?[[0,.265,.175],[.2,.26,.172],[.55,.315,.19],[.85,.36,.185],[1,.21,.135]]:[[0,.27,.175],[.2,.245,.165],[.55,.29,.185],[.85,.33,.18],[1,.19,.13]];
 loft([0,0,.9],[0,0,1.42],W,jersey,{n:36,e:3,paint:m=>{if(m[2]<.93)return white;if(m[2]>1.36&&m[1]>0&&Math.abs(m[0])<.1-(1.42-m[2])*.8)return skin;return jersey}});
 // 세로 줄무늬: 몸통 곡면을 따라 앞뒤에 얇게 붙인다
 for(const f of[-1,1])for(const x of[-.16,-.08,0,.08,.16]){const at=([t_,w,h])=>[f*(h*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/w,3)),1/3)+.007),.9+.52*t_];
  for(let i=0;i<3;i++){const[y0,z0]=at(W[i]),[y1,z1]=at(W[i+1]);quad([x-.017,y0,z0],[x+.017,y0,z0],[x+.017,y1,z1],[x-.017,y1,z1],white)}}
 tube([0,0,1.38],[0,0,1.52],.085,.085,skin);
 for(const s of[-1,1]){const sh=[s*.34,0,1.3],el=[s*.46,0,1.02],ha=[s*.55,.03,.77],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  at_('ua'+s);tube(sh,mix(sh,el,.75),.108,.09,jersey,{paint:m=>m[2]<1.13&&m[2]>1.1?white:jersey});tube(mix(sh,el,.6),el,.072,.066,skin);
  if(E.top){const T=E.top;at_('ua'+s,'top');
   loft([s*.27,0,1.405],[s*.47,0,1.24],[[0,.075,.15],[.25,.11,.185],[.8,.12,.19],[1,.085,.15]],T.c,{n:12,e:3});
   loft([s*.455,0,1.255],[s*.485,0,1.205],[[0,.115,.185],[1,.1,.165]],T.t,{n:12,e:3});blob([s*.39,.19,1.32],.024,.014,.024,grey);
   loft([s*.3,0,1.45],[s*.44,0,1.34],[[0,.02,.09],[.5,.03,.12],[1,.015,.08]],tone(T.c,.3),{n:8});
   if(T.g>=1)tube([s*.3,.19,1.38],[s*.12,.2,1.18],.022,.022,'#1b1d23');
   if(T.g>=2)blob([s*.4,0,1.4],.115,.19,.065,tone(T.c,T.g>=4?-.08:.14),{e:3});
   if(T.g>=3){loft([s*.47,0,1.2],[s*.52,0,1.11],[[0,.09,.15],[1,.075,.13]],T.c,{n:12,e:3});for(const y of[-.1,0,.1])tube([s*.33,y,1.47],[s*.49,y,1.38],.011,.011,T.t)}
   if(T.g>=4)tube([s*.3,.185,1.43],[s*.49,.185,1.3],.016,.016,T.t)}
  at_('fa'+s);tube(el,ha,.07,.058,skin);blob([s*.565,.035,.73],.068,.072,.066,skin);tube([s*.53,.07,.75],[s*.51,.1,.69],.025,.022,skin)}
 // 채: 전완의 밴드 두 개에 레일을 달고, 곧은 나무판을 팔 방향으로 고정한다. 그 손만 반장갑
 {const G=E.claw,el=[.46,0,1.02],ha=[.55,.03,.77],mix=t=>el.map((v,k)=>v+(ha[k]-v)*t),out=norm([.75,.66,.27]),wide=norm(cross(out,sub(ha,el)));
  const at=(t,o)=>mix(t).map((v,k)=>v+out[k]*o),blue=G?G.c:'#4d8fc4',white='#eef1f6',trim=G?G.t:'#c3cad6',leather='#5d4035',wood='#e2b57c';
  at_('claw',G&&'claw');
  for(const t of[.2,.7]){tube(mix(t),mix(t+.22),.094,.09,blue);tube(mix(t+.07),mix(t+.15),.101,.099,white)}
  tube(mix(.92),mix(1.02),.082,.082,leather);blob([.575,.038,.718],.081,.082,.078,leather,{e:3});
  for(const k of[-1,0,1])tube([.585+k*.042,.07,.69],[.592+k*.046,.085,.645],.022,.02,skin);
  // 레일, 끝 블록, 고정 클립, 육각 볼트
  loft(at(.12,.105),at(1,.105),[[0,.035,.03],[.1,.052,.036],[1,.045,.03]],white,{n:8,e:5,side:wide});
  loft(at(.12,.135),at(.34,.135),[[0,.085,.045],[.2,.108,.058],[1,.104,.052]],white,{n:8,e:5,side:wide});
  loft(at(.02,.135),at(.13,.135),[[0,.06,.03],[1,.09,.048]],blue,{n:8,e:5,side:wide});
  loft(at(.82,.137),at(.97,.137),[[0,.096,.047],[1,.096,.047]],blue,{n:8,e:5,side:wide});
  tube(at(.23,.18),at(.23,.215),.034,.03,G&&G.g>=2?trim:'#aab2c0',{n:6,e:2});
  const a=at(.3,.155),b=at(2.55,.155);
  loft(a,b,[[0,.05,.026],[.04,.078,.028],[.95,.082,.028],[1,.05,.022]],wood,{n:8,e:7,side:wide,paint:m=>{const t=Math.hypot(...sub(m,a))/Math.hypot(...sub(b,a));return G&&G.g>=2&&t>.86?trim:wood}});
  for(const x of[-.028,.032])tube(at(.45+x*4,.184),at(1.9+x*7,.184),.007,.004,'#c4925a',{n:6});
  if(G&&G.g>=1)for(let i=0;i<G.g+1;i++)tube(at(.5+i*.1,.19),at(.55+i*.1,.19),.03,.03,'#1b1d23',{n:6});
  if(G&&G.g>=3)loft(at(.12,.165),at(.5,.165),[[0,.07,.022],[1,.045,.016]],'#24252b',{n:8,e:5,side:wide});
  if(G&&G.g>=3)blob(at(.9,.19),.028,.028,.028,trim,{n:8,e:2})}
 at_('head');
 // 머리: 네모에 가깝게 둥근 상자
 const HZ=1.86;blob([0,0,HZ],.4,.33,.37,skin,{n:20,e:5});
 const F=.338,plate=(x,z,w,h,col,y=F,r=.3)=>{const p=[[-w+w*r,-h],[w-w*r,-h],[w,-h+h*r],[w,h-h*r],[w-w*r,h],[-w+w*r,h],[-w,h-h*r],[-w,-h+h*r]].map(([a,b])=>[x+a,y,z+b]);for(let i=1;i<7;i++)tri(p[0],p[i+1],p[i],col)};
 for(const s of[-1,1])plate(s*.255,HZ-.14,.058,.026,'#f29c98',F+.001,.7);
 drawFace(S.face,S.sex==='여',plate,(x1,z1,x2,z2,col,y)=>{const l=Math.hypot(x2-x1,z2-z1)||1,a=-(z2-z1)/l*.013,b=(x2-x1)/l*.013;quad([x1-a,y,z1-b],[x2-a,y,z2-b],[x2+a,y,z2+b],[x1+a,y,z1+b],col)},S.eyes);
 {const B=S.beard,c=tone(hair,-.1),y=F+.004;
  if(B==='stubble')for(let i=-4;i<=4;i++)for(const z of[-.235,-.265])plate(i*.045,HZ+z+(Math.abs(i)>2?.025:0),.007,.007,tone(skin,-.3),y);
  if(B==='mustache'||B==='goatee'||B==='full')for(const s of[-1,1])plate(s*.045,HZ-.128,.05,.014,c,y,.6);
  if(B==='goatee'||B==='full')plate(0,HZ-.265,.07,.038,c,y,.6);
  if(B==='full'){plate(0,HZ-.29,.19,.04,c,y,.6);for(const s of[-1,1])plate(s*.17,HZ-.235,.045,.045,c,y+.001,.8)}}
 // 고글, 목걸이. 모양은 deco-data.js 마지막 칸
 if(S.goggle){const c=S.goggle,k=S.goggleShape,y=F+.04;for(const s of[-1,1]){const x=s*.175,z=HZ-.02;
   const p=k==='round'?Array.from({length:10},(_,i)=>[x+Math.cos(i*.628)*.115,y,z+Math.sin(i*.628)*.108]):[[x-.11,y,z-.095],[x+.11,y,z-.095],[x+.11,y,z+.095],[x-.11,y,z+.095]];
   for(let i=0;i<p.length;i++)if(k!=='half'||i===2)tube(p[i],p[(i+1)%p.length],k==='half'?.028:.018,.018,c);
   if(k==='shades')plate(x,z,.11,.085,c,y,.5);tube([x+s*.11,y,z+.05],[s*.41,.05,z+.05],.016,.016,c)}
  if(k==='visor')for(const z of[-.115,.075])tube([-.3,y,HZ+z],[.3,y,HZ+z],.024,.024,c);tube([-.065,y,HZ+.03],[.065,y,HZ+.03],.014,.014,c)}
 if(S.neck){at_('torso');const c=S.neck,k=S.neckShape,hue=i=>c==='rainbow'?['#e8433f','#f59a2a','#f7d23e','#3fbf6a','#3a8ee8','#9a5be0'][i%6]:c;
  const path=(d,z)=>[[-.14,.1,1.43],[-.08,.2,1.34-d*.5],[0,.215,1.29-d],[.08,.2,1.34-d*.5],[.14,.1,1.43]].map(([x,y,h])=>[x,y+z,h]),line=(p,r)=>{for(let i=0;i<4;i++)tube(p[i],p[i+1],r,r,c)};
  if(k==='choker'){const p=Array.from({length:10},(_,i)=>[Math.cos(i*.628)*.096,Math.sin(i*.628)*.096,1.455]);for(let i=0;i<10;i++)tube(p[i],p[(i+1)%10],.022,.022,c);blob([0,.11,1.43],.025,.015,.025,'#e8edf5')}
  else if(k==='beads'){const p=path(0,.005);let n=0;for(let i=0;i<4;i++)for(const t of[0,.5])blob(p[i].map((v,j)=>v+(p[i+1][j]-v)*t),.03,.03,.03,hue(n++),{n:6,e:2})}
  else{line(path(0,0),.014);if(k==='double')line(path(.11,.008),.018);else if(k==='tag')for(const x of[-.025,.03])blob([x,.23,1.23],.028,.012,.06,c,{e:5});else blob([0,.23,1.26],.042,.02,.045,c,{n:8,e:2})}
  at_('head')}
 // 머리카락
 drawHair(S.style,hair,accent,HZ,{loft,blob,tone},E.head?.style);
 const H=E.head,full=H&&H.shop==null&&!H.style;
 if(H&&!full&&!H.style){at_('head','head');const c=H.c,pad=H.shop===1;
  loft([0,-.02,HZ+.19],[0,-.02,HZ+.5],[[0,.455,.385],[.45,.45,.38],[.8,.35,.3],[1,.15,.13]],c,{n:24,e:3.6});
  loft([0,-.02,HZ+.19],[0,-.02,HZ+.25],[[0,.465,.395],[1,.465,.395]],pad?tone(c,.35):grey,{n:24,e:3.6});
  for(const x of(H.shop===1?[-.2,0,.2]:[-.28,-.14,0,.14,.28]))tube([x,-.22,HZ+.5],[x,.2,HZ+.5],pad?.045:.018,pad?.045:.018,tone(c,.25));
  for(const s of[-1,1]){if(pad){blob([s*.45,0,HZ],.06,.14,.17,c);blob([s*.505,0,HZ],.015,.06,.07,H.t)}tube([s*.45,.04,HZ+.2],[s*.34,.27,HZ-.3],.018,.018,'#22252c');tube([s*.34,.27,HZ-.3],[0,.36,HZ-.35],.018,.018,'#22252c')}}
 if(full){at_('head','head');const cz=HZ+.22,shell=H.g>=3?H.c==='#16141c'?'#2a2733':H.c:white,open=m=>!(m[1]>.14&&m[2]<HZ+.34-Math.max(0,Math.abs(m[0])-.3)*1.2)&&m[2]>HZ-.3+(m[1]>0?.12:0);
  loft([0,-.02,HZ-.24],[0,-.02,cz+.5],[[0,.45,.37],[.16,.5,.43],[.55,.52,.46],[.78,.48,.42],[.93,.34,.3],[1,.14,.13]],shell,{n:32,e:3.4,keep:open,paint:m=>Math.abs(m[0])<.105&&m[2]>HZ?H.t:shell});
  for(let i=0;i<14;i++){const a=-.44+i*.0677,b=a+.0677,z=x=>HZ+.34-Math.max(0,Math.abs(x)-.3)*1.2,y=x=>.445-x*x*.45;tube([a,y(a),z(a)],[b,y(b),z(b)],.028,.028,H.t)}
  for(const s of[-1,1]){tube([s*.49,-.02,HZ+.02],[s*.575,-.02,HZ+.02],.14,.12,white,{n:8,e:2});tube([s*.57,-.02,HZ+.02],[s*.59,-.02,HZ+.02],.055,.055,H.t,{n:8,e:2});
   if(S.ears){blob([s*.36,-.02,HZ+.72],.115,.07,.11,shell,{n:8,e:2.2});blob([s*.36,.045,HZ+.715],.065,.02,.06,'#f0a0a4',{n:8,e:2})}}
  const bar=z=>{const p=[[-.5,.12],[-.36,.45],[-.13,.53],[.13,.53],[.36,.45],[.5,.12]].map(([x,y])=>[x,y,z-(y-.12)*.12]);for(let i=0;i<5;i++)tube(p[i],p[i+1],.019,.019,grey)};
  for(const z of[HZ+.46,HZ+.37,HZ+.28])bar(z);for(const x of[-.36,-.13,.13,.36])tube([x,.45+(Math.abs(x)<.2?.08:0),HZ+.24],[x,.45+(Math.abs(x)<.2?.08:0),HZ+.45],.017,.017,grey)}
 at_('head');
  if(full){at_('head','head');
   if(H.g>=1)for(const x of[-.24,.24])tube([x,-.2,HZ+.64],[x,.18,HZ+.66],.022,.022,'#1b1d23');
   if(H.g>=2)tube([-.3,.37,HZ+.5],[.3,.37,HZ+.5],.024,.024,H.t);
   if(H.g>=3)for(const s of[-1,1])tube([s*.47,-.2,HZ+.3],[s*.5,.14,HZ+.42],.02,.02,H.t);
   if(H.g>=4)loft([0,-.34,HZ-.1],[0,-.4,HZ+.3],[[0,.22,.04],[1,.3,.05]],'#c9c4b8',{n:12,e:3});
   at_('head')}
 for(const[slot,G]of Object.entries(E)){const f=G.style?GEAR_SHAPES[G.style]:G.g>=3&&G.shop==null?GRADE_SHAPES[slot]:null;if(f){f({at_,tube,loft,blob,tone,HZ},G);at_('head')}}
  if(S.grade>=4)for(const [x,z]of[[-.12,.03],[0,.11],[.12,.03]])spike([x,0,HZ+(full?.7:.43)+z-.06],[x*1.4,0,HZ+(full?.84:.57)+z],.045,'#ffd45a');
 for(const id of[S.acc,S.wear])if(ACC_SHAPES[id]){at_('head');ACC_SHAPES[id]({at_,tube,loft,blob,tone},HZ);at_('head')}
 // 체형: 몸은 키·체중·피지컬을 따르고, 머리는 거의 그대로 둔다
 const hs=(S.ht??168)/170,wd=Math.max(.9,Math.min(1.16,Math.sqrt((S.wt??60)/60/hs))),B=S.body,bones=[],slots=[];
 const fit=v=>Math.max(.92,Math.min(1.18,v??1)),L=1+(S.leg??0)*.09,A=1+(S.arm??0)*.1,lift=.84*(L-1),head=1+(hs-1)*.2,neck=1.45;
 for(let m=0,i=0;i<V.length;i+=9){while(m+1<M.length&&M[m+1][0]<=i)m++;const[,bone,slot]=M[m],k=bone.slice(0,2);bones.push(bone);slots.push(slot);
  if(S.match)continue;
  if(k==='he'){V[i]*=head;V[i+1]*=head;V[i+2]=neck*hs*.97+(V[i+2]-neck)*head+lift*hs*.97;continue}
  const side=bone.endsWith('-1')?-1:1,cx=k==='to'?0:k==='ua'||k==='fa'||k==='cl'?side*.46:side*.17,f=fit({to:B.chest,ua:B.arm,fa:B.arm,th:B.thigh,sk:B.calf,cl:B.arm}[k]);
   if(k==='ua'||k==='fa'){V[i]=side*.34+(V[i]-side*.34)*A;V[i+2]=1.3+(V[i+2]-1.3)*A}else if(k==='cl'){V[i]+=.21*(A-1);V[i+2]-=.53*(A-1)}
   if(k==='th'||k==='sk'){if(V[i+2]>.14)V[i+2]=.14+(V[i+2]-.14)*(.84*L-.14)/.7}else if(k!=='ft')V[i+2]+=lift;
  V[i]=(cx*(k==='to'?1:fit(B.sh))+(V[i]-cx)*f)*wd;V[i+1]*=f*wd;V[i+2]*=hs*.97}
 return{v:new Float32Array(V),bones,slots};
}
// 그리기
const gc=document.createElement('canvas'),gl=gc.getContext('webgl',{antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
if(!gl)return;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(35633,`attribute vec3 p,n,c;uniform vec2 rot,size;uniform float scale,cz;varying vec3 vc;varying vec3 vn;varying float vz;
 vec3 turn(vec3 v){return vec3(v.x*rot.x-v.y*rot.y,v.x*rot.y+v.y*rot.x,v.z);}
 void main(){vec3 q=turn(p);vn=turn(n);vc=c;vz=q.z;gl_Position=vec4(q.x*scale*2./size.x,(q.z-cz-q.y*.12)*scale*2./size.y,-(q.y+q.z*.12)*.25,1);}`));
gl.attachShader(pr,sh(35632,`precision mediump float;varying vec3 vc,vn;varying float vz;
 void main(){vec3 n=normalize(vn);if(dot(n,vec3(0.,1.,.12))<0.)n=-n;
 float key=max(dot(n,normalize(vec3(-.45,.65,.6))),0.),sky=.5+.5*n.z,rim=pow(1.-abs(n.y),3.)*max(n.x,0.);
 vec3 amb=mix(vec3(.70,.62,.63),vec3(.82,.84,.9),sky),col=vc*(amb+key*vec3(.22,.2,.18))+rim*vec3(.08,.1,.16);
 col*=.9+.1*smoothstep(0.,.9,vz);gl_FragColor=vec4(col,1);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
['p','n','c'].forEach((a,i)=>{const l=gl.getAttribLocation(pr,a);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,36,i*12)});
const U=n=>gl.getUniformLocation(pr,n),cache=new Map();
function paintChibi(cv,S,yaw,scale,cz){
 const key=JSON.stringify(S);let mesh=cache.get(key);if(!mesh){if(cache.size>60)cache.clear();cache.set(key,mesh=build(S).v)}
 const w=cv.width,h=cv.height;if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(16640);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);
 gl.uniform2f(U('rot'),Math.cos(yaw),Math.sin(yaw));gl.uniform2f(U('size'),w,h);gl.uniform1f(U('scale'),scale*.93);gl.uniform1f(U('cz'),cz);gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
 const g=cv.getContext('2d');g.clearRect(0,0,w,h);
 const sx=w/2,sy=h/2+cz*scale*.93;g.save();g.translate(sx,sy);g.scale(1,.24);const r=g.createRadialGradient(0,0,0,0,0,scale*.62);r.addColorStop(0,'#0007');r.addColorStop(1,'#0000');g.fillStyle=r;g.beginPath();g.arc(0,0,scale*.62,0,7);g.fill();g.restore();
 g.drawImage(gc,0,0);
}
const gearSpec=e=>Object.fromEntries(Object.entries(e??{}).filter(x=>x[1]).map(([k,it])=>{const alt=altLook(it);if(alt)return[k,{c:alt.col,t:'#c9ced8',g:0,shop:-1,style:alt.style}];const g=it.shop!=null?0:it.g??0;return[k,{c:eqCol(it),t:it.shop!=null?'#c9ced8':['#9aa0aa','#e3e6ec','#b8c8e0','#b9974f','#c9a24a'][g],g,shop:it.shop,style:it.shop!=null?EQ.shop[it.shop][4]:undefined}]}));
// 선수 번호로 정해지는 얼굴 개성: 눈 모양·위치, 눈썹, 입술, 주근깨, 점
function faceTraits(q,fc,female){
 const h=Math.imul((q?.pid??1)+7,2654435761)>>>0,pick=(n,k)=>(h>>>n)%k,[w,t]=fc.eye??[1,1],[a,b]=[[1,1],[1.14,.88],[.9,1.1],[1.06,1.06],[1.1,.8]][pick(3,5)];
 return{iris:fc.iris,shape:[w*a,t*b*(female?1.06:.9)],dx:[.16,.175,.19][pick(7,3)],dz:[-.018,0,.016][pick(11,3)],female,
  thick:!female&&pick(15,2)===0,lip:female&&isAdult(q)&&pick(17,3)>0?['#d6455f','#b83250','#e8697a'][pick(19,3)]:null,
  freckle:pick(21,6)===0,mole:pick(24,7)===0}}
function specOf(e,q){
 const c=typeof charOf==='function'?charOf(q):null,grade=c?.grade??q?.grade??0,jersey=uniformOf(q)?.[0]??q?.kit?.shirt??UNIFORM.my[0];
 if(!Object.keys(e??{}).length&&q&&C?.inv)e=worn(q);
 const fc=natFace(q);
  const female=q?isFemale(q):true;
  return{eyes:faceTraits(q,fc,female),beard:q&&isFemale(q)?'none':fc.beard??'none',skin:cosValue(q,'skin')??c?.skin??fc.skin??'#fbd3b4',hair:cosValue(q,'haircolor')??c?.hair??fc.hair??'#4a2f1d',style:q?.look?.hair??c?.style??'tail',sex:female?'여':'남',ht:c?.ht??q?.ht,wt:c?.wt??q?.wt,grade,jersey,
  accent:grade?c?.accent??jersey:jersey,ears:c?.id==='harin',body:q?bodyOf(q):{},face:q?.expr,arm:q?.arm??0,leg:q?.leg??0,gear:gearSpec(e),...decoLook(q)};
}
{const m=model;model=(e,q)=>{if(!q){const k=Object.keys(e)[0];if(!k)return[];const b=[0,0,0];b.icon=[specOf(e,null),k];return[b]}
  const a=m(e,q);a.chibi=specOf(e,q);return a};
 const d=draw3d;draw3d=(cv,parts,yaw,scale,cz)=>parts.chibi?paintChibi(cv,parts.chibi,yaw,scale,cz):parts[0]?.icon?paintIcon(cv,...parts[0].icon):d(cv,parts,yaw,scale,cz)}
// 장비 아이콘: 캐릭터에서 해당 부위만 떼어 화면에 맞춘다
function paintIcon(cv,S,slot){
 const{v,slots}=build(S),out=[],lo=[9,9,9],hi=[-9,-9,-9];
 slots.forEach((t,i)=>{if(t!==slot||(slot!=='head'&&slot!=='claw'&&!S.gear?.[slot]?.style&&v[i*9]<0))return;const p=[...v.slice(i*9,i*9+9)];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}out.push(p)});
 const mid=lo.map((x,k)=>(x+hi[k])/2),size=Math.max(...hi.map((x,k)=>x-lo[k]),.1);
 render_(cv,new Float32Array(out.flatMap(p=>[p[0]-mid[0],p[1]-mid[1],p[2]-mid[2],...p.slice(3)])),.6,cv.width*.82/size,0);
}
function render_(cv,mesh,yaw,scale,cz){
 const w=cv.width,h=cv.height;if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(16640);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);
 gl.uniform2f(U('rot'),Math.cos(yaw),Math.sin(yaw));gl.uniform2f(U('size'),w,h);gl.uniform1f(U('scale'),scale);gl.uniform1f(U('cz'),cz);gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
 const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(gc,0,0);
}
// ── 경기 화면: 같은 모델을 관절(rig.js)에 붙여 움직인다
const mc=document.createElement('canvas'),mg=mc.getContext('webgl',{antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true}),mp=mg.createProgram(),mcache=new Map();
for(const[t,src]of[[35633,'attribute vec3 p,c,n;attribute float h;varying vec3 vc,vn;varying float vh;void main(){vc=c;vn=n;vh=h;gl_Position=vec4(p,1);}'],[35632,'precision mediump float;uniform vec3 V;varying vec3 vc,vn;varying float vh;void main(){vec3 N=normalize(vn),base=pow(vc,vec3(2.2)),K=normalize(vec3(-.45,-.55,.7)),B=normalize(vec3(.6,.5,.45));vec3 amb=mix(vec3(.16,.22,.14),vec3(.42,.5,.66),N.z*.5+.5);float key=clamp((dot(N,K)+.25)/1.25,0.,1.),back=max(dot(N,B),0.),rim=pow(1.-clamp(dot(N,V),0.,1.),3.),sp=pow(max(dot(N,normalize(K+V)),0.),36.);float ao=mix(.62,1.,smoothstep(0.,1.3,vh));vec3 col=base*(amb+vec3(1.02,.95,.84)*key+vec3(.25,.36,.6)*back)*ao+vec3(1.,.95,.85)*sp*.07+vec3(.5,.68,1.)*rim*(.05+back*.35);col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}']]){const o=mg.createShader(t);mg.shaderSource(o,src);mg.compileShader(o);mg.attachShader(mp,o)}
mg.linkProgram(mp);mg.useProgram(mp);mg.enable(mg.DEPTH_TEST);mg.bindBuffer(mg.ARRAY_BUFFER,mg.createBuffer());
['p','c','n','h'].forEach((a,i)=>{const l=mg.getAttribLocation(mp,a);mg.enableVertexAttribArray(l);mg.vertexAttribPointer(l,i<3?3:1,mg.FLOAT,false,40,i*12)});
const viewU=mg.getUniformLocation(mp,'V');
const add3=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// 뼈대 좌표계: 시작점, 축, 옆, 앞
function frame(A,B,side){const axis=sub(B,A),d=norm(axis),s=norm(add3(side,d,-dot3(side,d))),f=cross(d,s);return{A,axis,d,s,f,len:Math.hypot(...axis)||1}}
// 근접 카메라: hide 보다 가까우면 안 보이고 solid 부터 또렷하다. cut 안쪽 삼각형은 그리지 않는다
const NEAR={hide:6.6,solid:8.6,cut:1.5};
drawPlayer=function(){
 const d=lookPlayer(p),lift=p.z??0,K=gearSkin(p),CH=charOf(d),GR=d?.grade??0;
 if(p==ctl&&!spectating)line(ring(p.x,p.y,0,.65),'#ffb000',2,true);
 if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);if(GR>=4&&CH)line(ring(p.x,p.y,.04,.62+Math.sin(time*4)*.04),CH.accent,3,true);
 const S=specOf(gearOf(p),d??p);S.gear=gearSpec(gearOf(p));S.match=1;S.face=faceState(p);S.jersey=S.accent=K.shirt;if(CH?.accent&&GR)S.accent=CH.accent;if(!CH){S.skin=natFace(d).skin??K.skin;S.hair=K.hair??S.hair}
 const key=JSON.stringify(S);let mesh=mcache.get(key);if(!mesh){if(mcache.size>160)mcache.clear();Q=.5;mcache.set(key,mesh=build(S));Q=1}
 const J=simulate(p),j=k=>J[k].slice(0,3),right=[Math.sin(p.h),-Math.cos(p.h),0],fwd=[Math.cos(p.h),Math.sin(p.h),0],gw=girth(p),B=S.body,hand=p.hd>0?1:-1,bones={};
 const pair=(A0,B0,A,B_)=>[frame(A0,B0,[1,0,0]),frame(A,B_,right)];
 bones.torso=pair([0,0,.86],[0,0,1.3],j('hip'),j('chest'));
 bones.head=pair([0,0,1.45],[0,0,1.86],add3(j('chest'),sub(j('head'),j('chest')),.45),j('head'));
 // 다리는 몸의 좌우를 기준으로 잡아야 옆으로 넘어져도 뒤틀리지 않는다
 const side=sub(j('sh-1'),j('sh1')),leg=(A0,B0,A,B_)=>[frame(A0,B0,[1,0,0]),frame(A,B_,side)],clamp01=v=>Math.max(0,Math.min(1,v));
 for(const m of[-1,1]){const s=-m,hip=add3(j('hip'),right,m*.14*gw),kn=j('kn'+s),ft=j('ft'+s);
  bones['ua'+m]=pair([m*.34,0,1.3],[m*.46,0,1.02],j('sh'+s),j('el'+s));bones['fa'+m]=pair([m*.46,0,1.02],[m*.55,.03,.77],j('el'+s),j('ha'+s));
  bones['th'+m]=pair([m*.13,0,.86],[m*.17,0,.5],hip,kn);bones['sk'+m]=leg([m*.17,0,.5],[m*.17,0,.1],kn,ft);
  // 서 있으면 밑창은 바닥과 평평하고, 눕거나 뜨면 발 전체가 정강이를 따른다. 목이 긴 부분은 늘 정강이를 따른다
  const shin=norm(sub(kn,ft)),follow=Math.max(clamp01((.65-shin[2])/.4),clamp01((ft[2]-.1*hr(p)-.05)/.25)),up=norm(add3(add3([0,0,0],[0,0,1],1-follow),shin,follow));
  bones['ft'+m]=leg([m*.17,0,.1],[m*.17,0,.5],ft,add3(ft,up,.4));bones['bt'+m]=leg([m*.17,0,.1],[m*.17,0,.5],ft,add3(ft,shin,.4))}
 bones.claw=pair([.46,0,1.02],[.55,.03,.77],j('el'+hand),j('ha'+hand));if(hand>0)bones.claw[1].s=bones.claw[1].s.map(v=>-v);
 // 공을 다루는 중이면 채를 손목에서 공 앞의 채 위치로 돌린다 (길이는 그대로)
 if(time-(p.bladeT??-9)<.1&&!(p.fall>time)&&!(p.swing>0)){const w=bones.claw[1],ha=j('ha'+hand),d=norm([p.blade[0]-ha[0],p.blade[1]-ha[1],.07+(p.lift??0)+(p.z??0)-ha[2]]),s_=norm(add3(w.s,d,-dot3(w.s,d)));
  Object.assign(w,{A:add3(ha,d,-w.len),d,s:s_,f:cross(d,s_)})}
 const fit=v=>Math.max(.92,Math.min(1.18,v??1)),W_={to:fit(B.chest),ua:fit(B.arm),fa:fit(B.arm),th:fit(B.thigh),sk:fit(B.calf),cl:fit(B.arm)};
 // 카메라 바로 앞 선수는 서서히 투명하게, 다 사라지면 그리지 않는다
 const fade=p==ctl&&!spectating?1:clamp01((cam(j('chest'))[2]-NEAR.hide)/(NEAR.solid-NEAR.hide)),behind=new Set();if(fade<=0)return;
 const{v}=mesh,out=new Float32Array(v.length/9*10),T=g.getTransform(),cw=g.canvas.width,ch=g.canvas.height;let x0=cw,y0=ch,x1=0,y1=0;
 for(let i=0,o=0;i<v.length;i+=9,o+=10){const bone=mesh.bones[i/9],k=bone.slice(0,2),[r,w]=bones[bone];
  const q=[v[i]-r.A[0],v[i+1]-r.A[1],v[i+2]-r.A[2]],t=dot3(q,r.d),sc=k==='he'?.7:(W_[k]??1)*gw*.98,along=k==='he'||k==='ft'?t*sc:t*w.len/r.len;
  const at=w_=>add3(add3(add3(w_.A,w_.d,along),w_.s,dot3(q,r.s)*sc),w_.f,dot3(q,r.f)*sc),n=[v[i+3],v[i+4],v[i+5]],nr=w_=>add3(add3(add3([0,0,0],w_.d,dot3(n,r.d)),w_.s,dot3(n,r.s)),w_.f,dot3(n,r.f));
  let P=at(w),N=nr(w);const high=k==='ft'?clamp01((v[i+2]-.12)/.08):0;
  if(high){const sw=bones['bt'+bone.slice(2)][1],mix=(a,c)=>a.map((x_,n_)=>x_+(c[n_]-x_)*high);P=mix(P,at(sw));N=mix(N,nr(sw))}
  P[2]=Math.max(.02,P[2]);
  if(dot3(N,sub(eye,P))<0)N=[-N[0],-N[1],-N[2]];
  const c=cam(P),[sx,sy]=scr(c),px=T.a*sx+T.e,py=T.d*sy+T.f;
  if(c[2]<NEAR.cut)behind.add(o/30|0);else{x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py)}
  out[o]=px/cw*2-1;out[o+1]=1-py/ch*2;out[o+2]=c[2]/150-1;for(let n_=0;n_<3;n_++){out[o+3+n_]=v[i+6+n_];out[o+6+n_]=N[n_]}out[o+9]=P[2]}
 for(const t_ of behind)out.fill(0,t_*30,t_*30+30); // 카메라에 걸친 삼각형은 버린다
 x0=Math.max(0,Math.floor(x0)-1);y0=Math.max(0,Math.floor(y0)-1);x1=Math.min(cw,Math.ceil(x1)+1);y1=Math.min(ch,Math.ceil(y1)+1);
 if(x1<=x0||y1<=y0||cam(j('chest'))[2]<.5)return;
 if(mc.width!==cw||mc.height!==ch){mc.width=cw;mc.height=ch}
 mg.viewport(0,0,cw,ch);mg.clearColor(0,0,0,0);mg.clear(16640);mg.bufferData(mg.ARRAY_BUFFER,out,mg.DYNAMIC_DRAW);mg.uniform3f(viewU,-F[0],-F[1],-F[2]);mg.drawArrays(mg.TRIANGLES,0,out.length/10);
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha*=fade;g.drawImage(mc,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);g.restore();
};
for(const k in icons)delete icons[k];
window.paintChibi=paintChibi;window.chibiSpec=specOf;
if(appScreen==='manager')render();
})();
;
// ===== p2 =====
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
const card_=(q,sub,right,fn)=>{const b=el(`<button class="mk-card"><span class="mk-info"><b>${esc(q.name)}</b><small>${sub}</small></span><span class="mk-right"><em class="${tovr(q)>=70?'hi':''}">${tovr(q)}</em><small>${right}</small></span></button>`);b.prepend(face(q));if(fn)b.onclick=fn;return b};
// 상대 전력
function scout(id){
 const club=C.clubs[id],l=lineup(id),xi=[l.gk,...l.field],avg=Math.round(xi.reduce((a,q)=>a+tovr(q),0)/xi.length),mine=lineup(C.my),my=Math.round([mine.gk,...mine.field].reduce((a,q)=>a+tovr(q),0)/(mine.field.length+1));
 const rank=standings().findIndex(r=>r.id===id)+1,best=[...xi].sort((a,b)=>tovr(b)-tovr(a))[0],box=sheet(`${esc(club.name)} 전력`);
 box.append(el(`<div class="sc-top"><div><small>리그</small><b>${rank}위</b></div><div><small>선발 평균</small><b>${avg}</b></div><div><small>우리와 차이</small><b class="${my>=avg?'good':'bad'}">${my-avg>0?'+':''}${my-avg}</b></div></div>`),
  el(`<p class="sc-note">요주의 선수: <b>${esc(best.name)}</b> (${pos(best)}, ${tovr(best)})</p>`));
 const detail_=q=>card_(q,`${pos(q)} · ${q.age}세 · ${q.ht??'-'}cm`,`골 ${q.goals??0}`);
 box.append(el('<h4>선발</h4>'),...xi.map(detail_),el('<h4>교체</h4>'),...l.bench.map(detail_));
}
window.scoutClub=scout;
// 이적시장
let mk={sort:'능력치',n:12,q:''};
const SORT={능력치:(a,b)=>tovr(b)-tovr(a),'낮은 가치':(a,b)=>value(a)-value(b),'어린 순':(a,b)=>a.age-b.age};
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
 // 다음 도전과제: 받을 보상이 있으면 먼저, 없으면 가장 가까운 것
 checkAch();const got=C.ach??{},claim=C.claim??{},mine=ACH.filter(a=>!/^(goals|apps|ovr|pop|wallet|visited|season|titles)\d/.test(a.id)&&!claim[a.id]);
 const rate=a=>Math.min(a.val(),a.goal)/a.goal,ready=mine.find(a=>got[a.id]),next=ready??mine.filter(a=>a.val&&!got[a.id]).sort((x,y)=>rate(y)-rate(x))[0];
 if(next){const reward=Math.min(100,10*(Object.keys(claim).filter(id=>chainOf(id)===chainOf(next.id)).length+1));
  const goal=el('<div class="hm-row"></div>'),b=el(`<button><i>${ready?'🎁':'🎯'}</i><span><b>${esc(next.name)}</b><small>${ready?`달성! ✦ ${reward} 받기`:`${esc(next.desc)} · ${Math.min(next.val(),next.goal)}/${next.goal} · 보상 ✦ ${reward}`}</small></span></button>`);
  b.onclick=go('ach');goal.append(b);row.before(goal)}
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
