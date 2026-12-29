// ===== equip =====
// 장비: 상점, 등급 뽑기, 강화, 360도 캐릭터, 드래그 장착. manager-plus.js 다음에 불러옵니다
const EQ={slots:{head:['헤드기어','스크럼 캡',['판단','시야']],top:['어깨','숄더 가드',['몸싸움','밸런스']],bottom:['무릎','니 가드',['지구력','민첩']],claw:['채','암 건틀릿',['슛파워','골결정력']],shoe:['신발','부츠',['속도','가속도']]},
 grade:[['일반','#9aa7bd',60,2],['고급','#3ddc84',25,4],['희귀','#3aa0ff',10,6],['전설','#ffb020',4,9],['초월','#ff4fd8',1,13]],
 shop:[['head','메시 스크럼 캡',250,'#2a2e35'],['head','폼 패딩 헤드기어',400,'#1d2b4a'],['top','라이트 숄더 가드',350,'#262a31'],['top','하드셸 숄더 가드',500,'#3a4049'],['bottom','니트 무릎 슬리브',300,'#23262d'],['claw','트레이닝 건틀릿',250,'#4a3a2e'],['claw','합성 가죽 건틀릿',400,'#23303a'],['claw','카본 건틀릿',500,'#1b1d22'],['shoe','러닝 부츠',350,'#d9dce1'],['shoe','접지 부츠',450,'#1c1f26']],
 pull:300,pity:50};
// 옵션 성향: 첫 옵션은 부위 고유, 나머지는 성향에서. 등급이 높을수록 옵션이 많다(2·3·4·5·7개)
const TYPES={공격:['위치선정','슛파워','골결정력','중거리슛','커브','속도','가속도','터치','민첩'],미들:['시야','위치선정','짧은패스','긴패스','판단','터치','지구력','민첩','커브','반응속도'],수비:['위치선정','태클','슬라이딩','블로킹','몸싸움','적극성','밸런스','반응속도','지구력']};
// 능력치가 고정된 전술 장비
const SHOP_FX={'와이드뷰 헤드기어':{시야:4,판단:3,위치선정:2},'라인 리더 숄더 가드':{시야:3,몸싸움:3,반응속도:2},'포지셔닝 니 가드':{위치선정:4,민첩:2,지구력:2},'플레이메이커 건틀릿':{시야:3,짧은패스:3,긴패스:3},'골 헌터 건틀릿':{골결정력:4,위치선정:3,반응속도:2},'공간 침투 부츠':{위치선정:3,가속도:3,속도:2},'커버 수비 부츠':{위치선정:4,태클:2,반응속도:2}};
const typeOf=it=>it.type??Object.keys(TYPES)[(it.shop??it.uid??0)%3];
// 같은 종류의 장비는 옵션이 같아서 인벤토리에 겹쳐 쌓을 수 있다
const idOf=it=>it.shop!=null?'shop'+it.shop:[it.s,it.g,typeOf(it),it.v?1:0].join();
const hashOf=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))%2147483647,7);
// 착용 중인 것은 따로, 나머지는 종류·강화·성급이 같으면 한 칸 [대표, 개수]
function stacks(list){const m=new Map();for(const it of list){const k=owner_(it)?'w'+it.uid:[idOf(it),it.up??0,it.star??1,it.fail??0].join('|'),v=m.get(k);if(v)v[1]++;else m.set(k,[it,1])}return[...m.values()]}
function eqMod(it){
 const fixed=it.shop!=null&&SHOP_FX[EQ.shop[it.shop][1]];
 if(fixed)return Object.fromEntries(Object.entries(fixed).map(([n,v])=>[n,v+(it.up??0)]));
 const g=it.shop!=null?0:it.g,base=(it.shop!=null?1+(EQ.shop[it.shop][2]>=400):EQ.grade[g][3]),h=hashOf(idOf(it)),first=EQ.slots[it.s][2][h%2],pool=TYPES[typeOf(it)].filter(n=>n!==first),names=[first];
 let seed=h||1;
 while(names.length<[2,3,4,5,7][g]){seed=seed*48271%2147483647;names.push(pool.splice(seed%pool.length,1)[0])}
 return Object.fromEntries(names.map((n,i)=>[n,(i<2?base:Math.max(1,Math.round(base*.6)))+(it.up??0)]))}
const eqName=it=>(it.shop!=null?EQ.shop[it.shop][1]:`${typeOf(it)} ${EQ.grade[it.g][0]} ${altLook(it)?.name??EQ.slots[it.s][1]}`)+(it.up?` +${it.up}`:'')+` ★${it.star??1}`;
// 포지션, 자동 장착, 능력치 비교
function roleOf(q){
 if(C.mode!=='manager'){const i=q.pos??0;return[CD.pos[i],['공격','미들','미들','수비'][i]]}
 const L=lineup(C.my);if(L.gk===q)return['GK 선발','수비'];
 const i=slots(L).indexOf(q);
 if(i>=0){const[x]=C.spots[i];return[posName(C.spots[i])+' 선발',x>.2?'공격':x<-.2?'수비':'미들']}
 return['벤치',['파이터','허슬러'].includes(q.tend)?'수비':['커맨더','드리블러'].includes(q.tend)?'미들':'공격']}
function autoEquip(q){
 const t=roleOf(q)[1],score=it=>Object.entries(eqMod(it)).reduce((a,[n,v])=>a+v*(TYPES[t].includes(n)?1.5:1),0);
 for(const s in EQ.slots){const best=C.inv.filter(i=>i.s===s&&[undefined,q].includes(owner_(i))).sort((a,b)=>score(b)-score(a))[0];if(best)(q.eq??={})[s]=best.uid}
 save();buzz(30);toast(`${t} 위주로 자동 장착`)}
function statCol(q){
 const after=boosted(q),box=el('<div class="eq-stats"></div>'),acts=el('<div class="eq-acts"></div>');
 acts.append(B('⚡ 자동 장착',()=>autoEquip(q)),B('모두 해제',()=>{q.eq={};save();toast('모두 해제했습니다')}));
 box.append(acts,el(`<h4>${roleOf(q)[0]} · ${q.tend}</h4>`),el(`<p class="eq-ovr">종합 ${ovr(q)} → <b>${ovr({...q,stat:after})}</b></p>`),
  el(`<div class="eq-list"><p><span>능력치</span><span>기본</span><span>장착</span></p>${Object.keys(stat).map(n=>{const a=q.stat[n]??70,d=after[n]-a;return`<p class="${d?'up':''}"><span>${n}</span><span>${a}</span><span>${after[n]}${d?`<small>+${d}</small>`:''}</span></p>`}).join('')}</div>`));
 return box}
const altLook=it=>it.shop==null&&it.v?GVAR[it.s][it.g]:null;
const eqCol=it=>altLook(it)?.col??(it.shop!=null?EQ.shop[it.shop][3]:['#6b7079','#2f5d4a','#1f3f73','#26262c','#e4e1d8'][it.g]);
const worn=q=>Object.fromEntries(Object.entries(q?.eq??{}).map(([s,u])=>[s,C.inv?.find(i=>i.uid===u)]).filter(x=>x[1]));
const owner_=it=>squad(C.my).find(q=>q.eq?.[it.s]===it.uid);
function bonus(q){const w=Object.values(worn(q)),b={};for(const it of w)for(const[n,v]of Object.entries(eqMod(it)))b[n]=(b[n]??0)+v;
 const rare=w.filter(i=>i.g>=2).length,set=rare>=6?4:rare>=4?2:0;if(set)for(const n in stat)b[n]=(b[n]??0)+set;return{b,set,rare}}
const boosted=q=>{const{b}=bonus(q);return Object.fromEntries(Object.keys(stat).map(n=>[n,Math.min(110,(q.stat[n]??70)+(b[n]??0))]))};
// 경기와 모의 경기에만 장비 능력치를 얹고, 끝나면 원래 값으로 돌린다
var withGear;


// 경기 화면 외형 (rig.js에서 호출)
const gearOf=p=>C&&p.team>0&&p.pid&&(C.mode==='manager'||p.pid===C.me)?worn(C.players.find(q=>q.pid===p.pid)):{};
function gearSkin(p){const e=gearOf(p),K={...p.skin};if(e.shoe)K.shoe=eqCol(e.shoe);if(e.claw)K.stick=eqCol(e.claw);return K}
function gearParts(p,add,v){const e=gearOf(p),up=(a,d)=>[a[0],a[1],a[2]+d];
 if(e.head)add(up(v('head'),.12),up(v('head'),.24),.46,.46,eqCol(e.head));
 for(const s of[1,-1]){if(e.glove)add(v('ha'+s),up(v('ha'+s),.1),.2,.2,eqCol(e.glove));if(e.top?.g>=2)add(v('sh'+s),up(v('sh'+s),.12),.28,.28,EQ.grade[e.top.g][1])}
 const top=Math.max(0,...Object.values(e).map(i=>i.g));if(top>=3)line(ring(p.x,p.y,.04,.7+Math.sin(time*5)*.06),EQ.grade[top][1],3,true)}
// ── 블록 3D 모델: [x 좌우, y 앞뒤, z 높이, 폭, 깊이, 높이, 색]
var model;
var draw3d;
const icons={},iconOf=it=>icons[it.s+it.g+'/'+it.shop+'/'+(it.v??0)]??=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=80;
 const base=model({},null),full=model({[it.s]:it},null),key=new Set(base.map(String)),own=full.filter(b=>!key.has(String(b)));
 const z=own.map(b=>b[2]),mid=(Math.max(...z)+Math.min(...z))/2;draw3d(cv,own,.6,{head:95,top:65,bottom:75,glove:58,claw:65,shoe:80}[it.s],mid);return cv.toDataURL()})();
// ── 화면
let eqPid=null,eqTab='inv',eqFil='all',yaw=.5,spin=0;
const money=()=>C.mode==='manager'?C.clubs[C.my].money:C.wallet??0;
const price=v=>Math.round(C.mode==='manager'?v:v/5);
const spend=v=>{if(money()<v){toast('재화가 부족합니다');return false}if(C.mode==='manager')C.clubs[C.my].money-=v;else C.wallet=money()-v;return true};
const toast=t=>{const d=el(`<div class="eq-toast">${t}</div>`);root.append(d);setTimeout(()=>d.remove(),1600)};
const gain=o=>{const it={uid:C.euid=(C.euid??0)+1,up:0,...o};(C.inv??=[]).push(it);return it};
const card_=it=>`<img src="${iconOf(it)}" alt=""><b>${eqName(it)}</b>`;
function equip(q,it){const prev=owner_(it);if(prev)delete prev.eq[it.s];(q.eq??={})[it.s]=it.uid;buzz(30);save();render()}
function pop(html,buttons){const m=el(`<div class="sheet eq-pop"><section>${html}</section></div>`);for(const[t,fn,cls]of[...buttons,['닫기',()=>{}]]){const b=el(`<button class="${cls??''}">${t}</button>`);b.onclick=()=>{m.remove();fn();render()};m.firstChild.append(b)}root.append(m)}
function itemPop(q,it){const on=q.eq?.[it.s]===it.uid,who=owner_(it),cost=price(150*(it.g+1)*((it.up??0)+1)),rate=90-(it.up??0)*15;
 pop(`<div class="eq-big" style="--g:${EQ.grade[it.g][1]}">${card_(it)}</div><p>${EQ.grade[it.g][0]} · ${EQ.slots[it.s][0]}${who?' · '+esc(who.name)+' 착용':` · 같은 장비 ${C.inv.filter(i=>!owner_(i)&&idOf(i)===idOf(it)).length}개`}</p><p>${Object.entries(eqMod(it)).map(([n,v])=>`${n} +${v}`).join(' · ')}</p>`,
  [...starButtons(it),[on?'해제':'장착',()=>{if(on){delete q.eq[it.s];save()}else equip(q,it)},'hot'],
   ...(C.mode==='manager'?[['강화소로',()=>{pickUid=it.uid;fmTab.mgrow=2;mtab='mgrow'}]]:(it.up??0)<5?[[`강화 ${cost} (성공 ${rate}%)`,asking(`강화 ◆ ${cost} (성공 ${rate}%)`,()=>{if(!spend(cost))return;const ok=Math.random()*100<rate;if(ok)it.up=(it.up??0)+1;toast(ok?'✨ 강화 성공':'강화 실패 (장비는 유지)');save();setTimeout(()=>itemPop(q,it))})]]:[]),
   ...(who?[]:[[`분해 (별가루 +${gearDust(it)})`,asking(`<b>${eqName(it)}</b> 분해<br>장비가 사라지고 별가루 ${gearDust(it)}개를 받습니다`,()=>{const k=C.inv.indexOf(it);if(k<0)return;addDust(gearDust(it));C.inv.splice(k,1);save()}),'danger']])])}
function roll(min=0){C.pity=(C.pity??0)+1;if(C.pity>=EQ.pity)min=Math.max(min,3);let r=Math.random()*100,g=0;while(g<4&&(r-=EQ.grade[g][2])>=0)g++;g=Math.max(g,min);if(g>=3)C.pity=0;const s=Object.keys(EQ.slots);return gain({s:s[Math.random()*s.length|0],g,type:Object.keys(TYPES)[Math.random()*3|0],v:Math.random()<.5?1:0})}
function pulls(n){ask(`장비 ${n}회 뽑기 ◆ ${price(EQ.pull*(n>1?9:1))}`,()=>pullsNow(n))}
function pullsNow(n){if(!spend(price(EQ.pull*(n>1?9:1))))return;const got=Array.from({length:n},(_,i)=>roll(n>1&&i===n-1?1:0));save();
 pop(`<h3>획득 장비</h3><div class="eq-reveal">${got.map((it,i)=>`<div class="eq-item g${it.g}" style="--g:${EQ.grade[it.g][1]};--d:${i*.12}s">${card_(it)}</div>`).join('')}</div>`,[]);buzz(60)}
function statsPop(q){const{b,set,rare}=bonus(q),after={...q,stat:boosted(q)};
 pop(`<h3>${esc(q.name)} 장비 능력치</h3><p>종합 ${ovr(q)} → <b>${ovr(after)}</b></p><p>희귀 이상 ${rare}개 · 세트 효과 ${set?'전 능력치 +'+set:'없음'} (4개 +2, 6개 +4)</p>${Object.keys(stat).filter(n=>b[n]).map(n=>`<p class="eq-row">${n}<span>${q.stat[n]??70}</span><b>+${b[n]}</b></p>`).join('')||'<p>장착한 장비가 없습니다</p>'}`,[])}
function eqDrag(n,q,it){let dragged=false;n.onclick=()=>{if(!dragged)itemPop(q,it)};n.onpointerdown=e=>{dragged=false;const x=e.clientX,y=e.clientY;let gh;n.setPointerCapture(e.pointerId);const zone=$$=>document.querySelector('.eq-stage').classList.toggle('aim',$$);
 n.onpointermove=ev=>{if(!gh){if(Math.hypot(ev.clientX-x,ev.clientY-y)<8)return;dragged=true;gh=el(`<img class="eq-ghost" src="${iconOf(it)}">`);root.append(gh);zone(true);document.querySelector(`[data-slot=${it.s}]`).classList.add('target')}gh.style.left=ev.clientX+'px';gh.style.top=ev.clientY+'px'};
 n.onpointerup=n.onpointercancel=ev=>{n.onpointermove=n.onpointerup=n.onpointercancel=null;const moved=gh;gh?.remove();if(ev.type!=='pointerup'){if(moved)render();return}if(!moved)return;zone(false);
  if(document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.eq-stage'))equip(q,it);else render()}}}
function eqView(){
 const list=C.mode==='manager'?squad(C.my):[mine()],q=list.find(p=>p.pid===eqPid)??list[0],e=worn(q);eqPid=q.pid;C.inv??=[];
 if(q.kit&&q.kit.shoe!=='base'){C.wallet=money()+({sprint:300,grip:300,power:500}[q.kit.shoe]??0);q.kit.shoe='base';save()}
 const bar=el('<div class="eq-bar"></div>');for(const p of list)bar.append(B(`${esc(p.name)} <b>${ovr({...p,stat:boosted(p)})}</b>`,()=>eqPid=p.pid,p.pid===q.pid?'on':''));
 const stage=el(`<div class="eq-stage"><canvas width="360" height="440" aria-label="캐릭터 360도 보기"></canvas><small>좌우로 끌어 회전</small></div>`),cv=stage.firstChild,look=()=>draw3d(cv,model(e,q),yaw,155,1.24);
 Object.keys(EQ.slots).forEach((s,i)=>{const it=e[s],b=B(it?card_(it)+`<em class="eq-lv">+${it.up??0}</em><i class="eq-st">★${it.star??1}</i>`:`<span>${EQ.slots[s][0]}</span>`,()=>{if(it)setTimeout(()=>itemPop(q,it));else{eqFil=s;eqTab='inv'}},`eq-slot p${i} ${it?'full':''}`);b.dataset.slot=s;if(it)b.style.setProperty('--g',EQ.grade[it.g][1]);stage.append(b)});
 stage.append(playerStarButton(q));
 stage.append(B('📊 전체 능력치',()=>setTimeout(()=>statsPop(q)),'eq-total'));
 cv.onpointerdown=ev=>{let x=ev.clientX;cancelAnimationFrame(spin);cv.setPointerCapture(ev.pointerId);let v=0;cv.onpointermove=m=>{v=(m.clientX-x)*.012;x=m.clientX;yaw+=v;look()};
  cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null;const glide=()=>{if(Math.abs(v)<.004||!cv.isConnected)return;yaw+=v*=.93;look();spin=requestAnimationFrame(glide)};glide()}};
 const side=el('<div class="eq-side"></div>'),tabs_=el(`<div class="eq-tabs"></div>`);for(const[k,t]of[['inv','인벤토리'],['shop','상점'],['gacha','뽑기'],['skill','개인기']])tabs_.append(B(t,()=>eqTab=k,eqTab===k?'on':''));
 side.append(el(`<div class="eq-money">보유 재화 <b>◆ ${Math.round(money())}</b></div>`),tabs_);
 const grid=el('<div class="eq-grid"></div>');
 if(eqTab==='inv'){const f=el('<div class="eq-bar"></div>');for(const[k,t]of[['all','전체'],...Object.entries(EQ.slots).map(([k,v])=>[k,v[0]])])f.append(B(t,()=>eqFil=k,eqFil===k?'on':''));side.append(f);
  for(const[it,cnt]of stacks(C.inv.filter(i=>eqFil==='all'||i.s===eqFil)).sort((a,b)=>b[0].g-a[0].g)){const n=el(`<div class="eq-item g${it.g}" style="--g:${EQ.grade[it.g][1]}">${card_(it)}<small>${owner_(it)?'착용 · '+esc(owner_(it).name):EQ.grade[it.g][0]}</small>${cnt>1?`<em class="cnt">×${cnt}</em>`:''}</div>`);eqDrag(n,q,it);grid.append(n)}
  if(!grid.children.length)grid.append(el('<p>장비가 없습니다. 상점이나 뽑기를 이용하세요</p>'))}
 else if(eqTab==='shop')EQ.shop.forEach(([s,name,cost,,,set],i)=>{if(set)return;const it={s,g:0,shop:i};grid.append(B(`${card_(it)}<small>${Object.entries(eqMod(it)).map(([n,v])=>n+'+'+v).join(' ')}</small><small>◆ ${price(cost)}</small>`,asking(`${name} 구매 ◆ ${price(cost)}`,()=>{if(spend(price(cost))){gain(it);toast(name+' 구매');save()}}),'eq-item'))});
 else if(eqTab==='skill')skillPanel(q,grid);
 else{grid.className='eq-gacha';grid.append(el(`<p>${EQ.grade.map(([n,c,r])=>`<i style="color:${c}">${n} ${r}%</i>`).join(' · ')}</p>`),el(`<p>전설 이상 확정까지 ${EQ.pity-(C.pity??0)}회 · 10회는 마지막 1개 고급 이상</p>`),B(`1회 ◆ ${price(EQ.pull)}`,()=>setTimeout(()=>pulls(1))),B(`10회 ◆ ${price(EQ.pull*9)}`,()=>setTimeout(()=>pulls(10)),'hot'))}
 side.append(grid);const wrap_=el('<div class="eq"></div>');wrap_.append(stage,statCol(q),side);main.append(bar,wrap_);look()}
// 커리어의 기존 꾸미기(색, 클로 모양, 손)는 전환 버튼으로 유지. 옛 신발 판매는 새 상점으로 대체
CD.gear.splice(1);
const styleView=VIEW.gear;let styling=false;
VIEW.gear=()=>{const t=el('<div class="eq-bar"></div>');for(const[v,n]of[[false,'장비'],[true,'꾸미기']])t.append(B(n,()=>styling=v,styling===v?'on':''));if(styling){styleView();main.prepend(t)}else{main.append(t);eqView()}};MVIEW.players=eqView;
renderStep('equip',({sc,sl})=>{const g_=main.querySelector('.eq-grid');if(g_)g_.scrollTop=sc;const l_=main.querySelector('.eq-list');if(l_)l_.scrollTop=sl;
 main.classList.toggle('eq-on',!!g_||!!main.querySelector('.eq'));
 if(appScreen==='manager'&&C&&nav.children.length)nav.append(B('선수',()=>{mtab='players';note=''},mtab==='players'?'on':''))},
 ()=>{const sc=main.querySelector('.eq-grid')?.scrollTop??0,sl=main.querySelector('.eq-list')?.scrollTop??0;return{sc,sl}});
;
// ===== gear-shapes =====
// 모양이 다른 장비. EQ.shop 뒤에 [부위, 이름, 가격, 색, 모양]을 추가하고 GEAR_SHAPES에 모양을 그리면 상점·아이콘·캐릭터에 적용됩니다
// 저장 파일이 번호로 상품을 기억하므로 새 상품은 반드시 목록 맨 뒤에 넣습니다
EQ.shop.push(
 ['head','스포츠 헤드밴드',200,'#c7ccd4','band'],['head','이어가드 캡',350,'#1f2a44','earcap'],['head','브로우 가드',550,'#2b2d33','mask'],
 ['top','크로스 체스트 프로텍터',600,'#2c3038','chest'],['top','원숄더 가드',450,'#3b2f2a','pauldron'],
 ['bottom','힌지 니 브레이스',550,'#23262d','brace'],['bottom','롱 정강이 가드',450,'#e1e3e8','shin'],
 ['claw','풀 포어암 가드',550,'#2a2d34','forearm'],
 ['shoe','하이탑 부츠',500,'#20232b','hightop'],['shoe','벨크로 스트랩 부츠',400,'#e8e9ec','strap']);
const DARK='#15171c',METAL='#9aa1ab';
// t: 도형 도구, G: 장비 색
const GEAR_SHAPES={
 band(t,G){t.at_('head','head');t.loft([0,-.01,t.HZ+.17],[0,-.01,t.HZ+.29],[[0,.462,.395],[1,.455,.39]],G.c,{n:24,e:3.6});t.loft([0,-.01,t.HZ+.215],[0,-.01,t.HZ+.245],[[0,.468,.401],[1,.468,.401]],DARK,{n:24,e:3.6})},
 earcap(t,G){const z=t.HZ;t.at_('head','head');t.loft([0,-.02,z+.2],[0,-.02,z+.5],[[0,.455,.385],[.6,.42,.36],[1,.16,.14]],G.c,{n:24,e:3.4});
  for(const s of[-1,1]){t.blob([s*.455,0,z-.02],.07,.17,.2,G.c);t.blob([s*.52,0,z-.02],.015,.07,.08,METAL)}t.tube([-.3,-.36,z+.22],[.3,-.36,z+.22],.04,.04,DARK)},
 mask(t,G){const z=t.HZ;t.at_('head','head');for(const s of[-1,1]){t.tube([s*.45,0,z+.16],[s*.3,.37,z+.1],.03,.03,G.c);t.tube([s*.3,.37,z+.1],[s*.07,.41,z+.09],.04,.04,G.c);t.tube([s*.45,0,z+.16],[s*.4,-.3,z+.1],.03,.03,DARK)}
  t.tube([-.07,.41,z+.09],[.07,.41,z+.09],.04,.04,G.c);t.tube([0,.41,z+.09],[0,.43,z-.09],.035,.025,G.c)},
 chest(t,G){t.at_('torso','top');t.loft([0,.17,1.05],[0,.17,1.36],[[0,.14,.04],[.7,.23,.055],[1,.16,.04]],G.c,{n:12,e:4});
  for(const s of[-1,1]){t.tube([s*.19,.2,1.33],[-s*.19,.215,1.06],.022,.022,DARK);t.tube([s*.19,.19,1.34],[s*.25,0,1.44],.035,.035,DARK)}t.blob([0,.24,1.2],.04,.02,.04,METAL)},
 pauldron(t,G){t.at_('ua-1','top');for(const[i,r]of[[0,.19],[1,.165],[2,.14]])t.blob([-.42-i*.045,0,1.42-i*.09],r*.85,r+.03,.055,i%2?t.tone(G.c,.2):G.c,{e:3});
  t.at_('torso','top');t.tube([-.3,.2,1.36],[.22,.19,1.02],.025,.025,DARK)},
 brace(t,G){for(const s of[-1,1]){const x=s*.17;t.at_('sk'+s,'bottom');for(const k of[-.125,.125]){t.tube([x+k,0,.27],[x+k,0,.73],.022,.022,METAL);t.blob([x+k*1.1,0,.5],.035,.055,.055,G.c)}
  for(const z of[.29,.7])t.tube([x,0,z],[x,0,z+.05],.128,.128,DARK)}},
 shin(t,G){for(const s of[-1,1]){const x=s*.17;t.at_('sk'+s,'bottom');t.loft([x,.085,.16],[x,.085,.56],[[0,.06,.035],[.75,.09,.055],[1,.07,.04]],G.c,{n:10,e:3});t.tube([x,.145,.2],[x,.15,.5],.012,.012,METAL);
  for(const z of[.22,.38])t.tube([x,0,z],[x,0,z+.035],.113,.113,DARK)}},
 forearm(t,G){t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.125,.11,G.c);for(const k of[0,1,2])t.tube([.47+k*.025,.012+k*.007,.985-k*.07],[.478+k*.025,.014+k*.007,.965-k*.07],.135,.132,METAL);t.blob([.455,0,1.04],.1,.11,.07,G.c)},
 hightop(t,G){for(const s of[-1,1]){const x=s*.17;t.at_('ft'+s,'shoe');t.tube([x,0,.14],[x,0,.38],.118,.112,G.c);t.tube([x,0,.36],[x,0,.4],.125,.125,METAL);for(const z of[.2,.26,.32])t.tube([x-.05,.115,z],[x+.05,.115,z],.014,.014,'#fff')}},
 strap(t,G){for(const s of[-1,1]){const x=s*.17;t.at_('ft'+s,'shoe');for(const[y,z]of[[.1,.2],[.19,.17]])t.tube([x-.12,y,z-.03],[x+.12,y,z-.03],.035,.035,DARK);t.tube([x,0,.2],[x,0,.29],.115,.112,G.c);t.tube([x,0,.245],[x,0,.29],.122,.122,DARK)}}
};
;
// ===== nation-gear =====
// 나라 컨셉 장비. gear-shapes.js 다음에 불러옵니다. 새 상품은 저장 번호가 밀리지 않게 맨 뒤에 추가하세요
EQ.shop.push(
 ['top','태극 흉갑',900,'#f4f5f7','kr'],['top','사무라이 어깨갑',950,'#8f1d22','jp'],['claw','청룡 비늘 완갑',950,'#11806a','cn'],['head','아웃백 챙모자',600,'#8a6136','au'],
 ['head','기사의 깃 투구',950,'#aeb6c2','en'],['top','풋볼 숄더패드',850,'#17306b','us'],['top','투우사 금술 견장',950,'#a5121f','es'],['bottom','강철 각반',850,'#565d68','de'],
 ['head','로마 군단 투구',950,'#b8862b','it'],['shoe','나막신 부츠',600,'#e3a53c','nl'],['claw','항해사 나침반 완갑',800,'#5b3a26','pt'],['head','카니발 깃털 머리띠',900,'#1f9e4b','br'],
 ['bottom','원형 방패 무릎갑',850,'#a3151d','tr'],['shoe','사막 곡선 부츠',800,'#c79a5b','sa']);
const dome=(t,c,h=.52)=>t.loft([0,-.02,t.HZ+.19],[0,-.02,t.HZ+h],[[0,.458,.388],[.5,.43,.36],[.82,.31,.27],[1,.12,.1]],c,{n:24,e:3.2});
const sides=(t,part,slot,f)=>{for(const s of[-1,1]){t.at_(part+s,slot);f(s)}};
Object.assign(GEAR_SHAPES,{
 kr(t,G){t.at_('torso','top');t.loft([0,.18,1.04],[0,.18,1.37],[[0,.15,.04],[.7,.24,.055],[1,.17,.04]],G.c,{n:14,e:4});t.blob([0,.235,1.2],.095,.025,.095,'#1d4fa8',{paint:m=>m[2]>1.2+m[0]*.35?'#d32f3c':'#1d4fa8'});
  for(const x of[-.16,.16])for(const z of[1.1,1.14,1.3,1.34])t.tube([x-.035,.235,z],[x+.035,.235,z],.009,.009,'#17191e')},
 jp(t,G){sides(t,'ua','top',s=>{for(let i=0;i<5;i++){const z=1.47-i*.085,x=s*(.38+i*.035);t.blob([x,0,z],.12,.21,.032,G.c,{e:5});t.blob([x+s*.01,0,z-.032],.122,.212,.008,'#e2b23c',{e:5})}})},
 cn(t,G){t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.11,.1,G.c);for(let i=0;i<5;i++){const x=.47+i*.018,z=.98-i*.042;t.blob([x+.075,.05,z],.05,.055,.038,i%2?'#e2b23c':t.tone(G.c,.25),{e:2.4})}
  for(const k of[-.05,.05])t.tube([.46,k,1.03],[.4,k*2,1.14],.03,.005,'#e2b23c')},
 au(t,G){const z=t.HZ;t.at_('head','head');t.loft([0,-.02,z+.3],[0,-.02,z+.34],[[0,.7,.63],[1,.7,.63]],G.c,{n:28,e:2.2});dome(t,G.c,.66);t.loft([0,-.02,z+.34],[0,-.02,z+.42],[[0,.465,.395],[1,.45,.385]],'#2b1d12',{n:24,e:3.2})},
 en(t,G){const z=t.HZ;t.at_('head','head');dome(t,G.c,.62);t.tube([0,.36,z+.22],[0,.36,z+.55],.035,.025,'#e2b23c');for(const s of[-1,1])t.blob([s*.45,0,z],.06,.17,.22,G.c);
  for(let i=0;i<5;i++)t.tube([0,.05-i*.07,z+.6],[0,-.12-i*.13,z+.98-i*.09],.075,.01,i%2?'#e4343f':'#b3121d')},
 us(t,G){sides(t,'ua','top',s=>{t.blob([s*.4,0,1.43],.2,.25,.11,G.c,{e:3});for(const k of[-.07,0,.07])t.blob([s*.4+s*k,0,1.535],.018,.19,.012,k?'#f4f5f7':'#d32f3c',{e:3})});t.at_('torso','top');t.loft([0,0,1.33],[0,0,1.45],[[0,.33,.22],[1,.2,.16]],G.c,{n:20,e:3})},
 es(t,G){sides(t,'ua','top',s=>{t.blob([s*.41,0,1.45],.17,.2,.06,G.c,{e:3});t.blob([s*.41,0,1.5],.1,.12,.03,'#f2c14e');for(let i=0;i<7;i++){const y=-.18+i*.06;t.tube([s*.55,y,1.43],[s*.57,y,1.24],.017,.012,'#f2c14e')}})},
 de(t,G){sides(t,'sk','bottom',s=>{const x=s*.17;t.loft([x,.08,.15],[x,.08,.62],[[0,.07,.04],[.7,.115,.07],[1,.06,.04]],G.c,{n:6,e:2});[['#15171c',.3],['#c8202c',.34],['#f0b51f',.38]].forEach(([c,z])=>t.tube([x-.09,.15,z],[x+.09,.15,z],.018,.018,c))})},
 it(t,G){const z=t.HZ;t.at_('head','head');dome(t,G.c,.6);for(const s of[-1,1])t.blob([s*.45,.08,z-.04],.04,.1,.2,G.c);
  t.tube([-.42,0,z+.6],[.42,0,z+.6],.035,.035,G.c);for(let i=0;i<13;i++){const x=-.42+i*.07;t.tube([x,0,z+.62],[x*1.12,-.03,z+.93-x*x*.55],.042,.02,'#c4141f')}},
 nl(t,G){sides(t,'ft','shoe',s=>{const x=s*.17;t.blob([x,.08,.11],.145,.235,.11,G.c,{e:2.4});t.tube([x,.27,.11],[x,.39,.2],.075,.012,G.c);t.blob([x,.02,.215],.085,.09,.02,'#6e4a1c');t.blob([x,.2,.215],.04,.05,.012,'#d32f3c')})},
 pt(t,G){t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.115,.102,G.c);t.blob([.58,.07,.91],.075,.075,.075,'#d9ad4a',{e:2});t.blob([.625,.11,.93],.045,.045,.045,'#f3efe0');t.tube([.65,.13,.9],[.66,.14,.975],.012,.003,'#c4141f')},
 br(t,G){const z=t.HZ;t.at_('head','head');t.loft([0,-.01,z+.19],[0,-.01,z+.29],[[0,.465,.398],[1,.458,.393]],'#f2c14e',{n:24,e:3.6});
  const cs=[G.c,'#ffd21f','#1d6fd6','#ffd21f',G.c];for(let i=0;i<9;i++){const a=(i-4)*.24;t.tube([Math.sin(a)*.4,-.05,z+.3+Math.cos(a)*.18],[Math.sin(a)*.92,-.18,z+.4+Math.cos(a)*.72],.085,.008,cs[i%5])}t.blob([0,.42,z+.27],.05,.02,.05,'#1d6fd6')},
 tr(t,G){sides(t,'sk','bottom',s=>{const x=s*.17;t.tube([x,.09,.5],[x,.14,.5],.15,.145,'#e2b23c');t.tube([x,.12,.5],[x,.16,.5],.12,.11,G.c);t.tube([x,.14,.5],[x,.2,.5],.045,.012,'#e2b23c');t.tube([x,0,.48],[x,0,.52],.12,.12,'#2b1d12')})},
 sa(t,G){sides(t,'ft','shoe',s=>{const x=s*.17;t.blob([x,.06,.1],.14,.22,.095,G.c,{e:3});t.tube([x,.26,.1],[x,.36,.14],.07,.04,G.c);t.tube([x,.36,.14],[x,.34,.25],.04,.006,'#f2c14e');t.tube([x,0,.12],[x,0,.34],.12,.115,G.c);for(const z of[.2,.33])t.tube([x,0,z],[x,0,z+.025],.128,.128,'#1f6b45')})}
});
;
// ===== gear-hd =====
// 고디테일 캐릭터(선수 화면·아이콘)와 간소화 경기 장식. equip.js 다음에 불러옵니다
// 부품: [x 좌우, y 앞뒤, z 중심, 단면들[높이, 가로반경, 세로반경, 앞뒤이동], 색, 각수]

draw3d=function(cv,parts,yaw,scale,cz){
 const x_=cv.getContext('2d'),c=Math.cos(yaw),n=Math.sin(yaw),faces=[];
 const rgb=h=>{const v=parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16);return[v>>16&255,v>>8&255,v&255]};
 for(const[x,y,z,rings,col,m]of parts){const base=rgb(col);
  const R=rings.map(([dz,rx,ry,dy=0])=>Array.from({length:m},(_,i)=>{const a=(i+.5)*2*Math.PI/m,X=x+Math.cos(a)*rx,Y=y+dy+Math.sin(a)*ry;return[X*c-Y*n,X*n+Y*c,z+dz]}));
  const mid=R.flat().reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(v=>v/(m*R.length));
  const face=pts=>{const f=pts.reduce((s,p)=>[s[0]+p[0]/pts.length,s[1]+p[1]/pts.length,s[2]+p[2]/pts.length],[0,0,0]),u=[0,1,2].map(i=>pts[2][i]-pts[0][i]),v=[0,1,2].map(i=>pts[pts.length-1][i]-pts[1][i]);
   let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...N)||1,flip=N[0]*(f[0]-mid[0])+N[1]*(f[1]-mid[1])+N[2]*(f[2]-mid[2])<0?-1:1;N=N.map(t=>t*flip/l);
   if(N[1]+N[2]*.18<=0)return;
   const lit=.5+.55*Math.max(0,-N[0]*.45+N[1]*.65+N[2]*.6),gloss=Math.max(0,-N[0]*.3+N[1]*.8+N[2]*.5)**18*70;
   faces.push([f[1]+f[2]*.18,pts.map(p=>[cv.width/2+p[0]*scale,cv.height/2-(p[2]-cz-p[1]*.18)*scale]),`rgb(${base.map(t=>Math.min(255,t*lit+gloss)|0)})`])};
  for(let r=0;r<R.length-1;r++)for(let i=0;i<m;i++){const j=(i+1)%m;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
  face(R[0]);face(R[R.length-1])}
 x_.clearRect(0,0,cv.width,cv.height);x_.lineJoin='round';x_.lineWidth=.7;
 for(const[,p,f]of faces.sort((a,b)=>a[0]-b[0])){x_.beginPath();p.forEach(([X,Y],i)=>i?x_.lineTo(X,Y):x_.moveTo(X,Y));x_.closePath();x_.fillStyle=x_.strokeStyle=f;x_.fill();x_.stroke()}};
// 경기 화면은 멀리서 보이는 것만 더한다
const partsBase=gearParts;
gearParts=function(p,add,v){partsBase(p,add,v);const e=gearOf(p),up=(a,d)=>[a[0],a[1],a[2]+d];
 for(const s of[1,-1]){if(e.shoe)add(up(v('ft'+s),.02),up(v('ft'+s),.14),.24,.24,EQ.grade[e.shoe.g][1]);if(e.bottom?.g>=1)add(v('kn'+s),up(v('kn'+s),.1),.27,.27,EQ.grade[e.bottom.g][1])}
 if(e.head?.g>=3)add(up(v('head'),.25),up(v('head'),.42),.1,.3,EQ.grade[e.head.g][1])};
