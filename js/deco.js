// ===== deco-data =====
// 꾸미기 데이터. 한 줄 추가하면 뽑기·로테이션·옷장에 자동 적용됩니다
// 등급: 0 일반, 1 고급, 2 희귀, 3 전설, 4 초월
const DECO={
 pull:200, every:4,
 show:{deco:2,shopGear:1,rareGear:1}, // 로테이션에 보이는 개수: 꾸미기, 일반 장비, 랜덤 등급 장비                 // 1회 가격, 상점이 바뀌는 경기 수
 rate:[60,25,10,4,1],               // 등급별 확률(%)
 price:[250,500,1100,2600,6000],    // 로테이션 직접 구매가
 bonus:[[1],[1,1],[2,1],[2,1,1],[2,2,1]], // 미세 능력치 (염색약은 없음)
 basicDye:[['검정','#1c1a19'],['갈색','#4a2f1d'],['빨강','#e03030'],['노랑','#f2c524'],['파랑','#2a62d8']],
 // [id, 종류, 이름, 등급, 색(헤어는 생략), 올려주는 능력치]
 items:[
  ['sports','hair','숏 스포츠',0,'',['속도','가속도','민첩']],['dandy','hair','댄디 컷',0,'',['판단','짧은패스','터치']],
  ['bob','hair','단발머리',0,'',['터치','민첩','판단']],['tail','hair','포니테일',0,'',['가속도','속도','지구력']],
  ['parted','hair','가르마 컷',1,'',['긴패스','판단','커브']],['bun','hair','만두머리',1,'',['민첩','밸런스','터치']],
  ['wolf','hair','울프 컷',1,'',['적극성','몸싸움','속도']],['long','hair','롱 헤어',1,'',['커브','터치','긴패스']],
  ['regent','hair','리젠트 포마드',2,'',['몸싸움','슛파워','적극성']],['twin','hair','트윈테일',2,'',['민첩','반응속도','가속도']],
  ['perm','hair','투블럭 펌',2,'',['골결정력','터치','판단']],['braid','hair','땋은 머리',2,'',['지구력','밸런스','태클']],
  ['topknot','hair','사무라이 탑넛',3,'',['골결정력','반응속도','밸런스']],['viking','hair','바이킹 브레이드',3,'',['몸싸움','태클','지구력']],
  ['flower','hair','플라워 브레이드',3,'',['짧은패스','커브','판단']],['dread','hair','라스타 드레드',4,'',['속도','터치','슛파워']],
  ['g1','goggle','블랙 고글',0,'#22252c',['판단','반응속도','블로킹']],['g2','goggle','블루 고글',1,'#2f7fe0',['반응속도','판단','짧은패스']],
  ['g3','goggle','레드 고글',2,'#e0413c',['반응속도','골결정력','중거리슛']],['g4','goggle','골드 고글',3,'#f0b429',['판단','긴패스','중거리슛']],
  ['g5','goggle','프리즘 고글',4,'#d45cff',['반응속도','판단','골결정력']],
  ['n1','neck','가죽 목걸이',0,'#6b4128',['지구력','적극성','밸런스']],['n2','neck','실버 체인',1,'#cfd6e0',['밸런스','지구력','태클']],
  ['n3','neck','에메랄드 펜던트',2,'#2fc47a',['지구력','커브','짧은패스']],['n4','neck','골드 체인',3,'#f5c542',['슛파워','몸싸움','지구력']],
  ['n5','neck','별의 결정',4,'#7ae8ff',['지구력','속도','슛파워']],
  ['d1','dye','애쉬 그레이',0,'#8d8f94'],['d2','dye','버건디',0,'#6e1f2e'],['d3','dye','핑크',1,'#f09aae'],['d4','dye','민트',1,'#6fd1b5'],
  ['d5','dye','라벤더',2,'#a98bd6'],['d6','dye','플래티넘',3,'#e6d9b4'],['d7','dye','네온 라임',4,'#b6ff2e']]};
// 추가 상품. 능력치 묶음: a 기동 p 패스 s 슛 d 수비 t 기술 r 감각
// [id, 종류, 이름, 등급, 색, 능력치 묶음, 모양]
{const T={a:['속도','가속도','민첩'],p:['짧은패스','긴패스','판단'],s:['슛파워','골결정력','중거리슛'],d:['태클','블로킹','몸싸움'],t:['터치','커브','밸런스'],r:['반응속도','판단','지구력']};
const add=(kind,rows)=>{for(const[id,name,g,col,t,shape]of rows)DECO.items.push([id,kind,name,g,col,T[t],shape])};
add('hair',[['ivy','아이비리그 컷',0,'','a'],['crew','크롭 컷',0,'','d'],['pixie','픽시 컷',0,'','r'],['pomade','포마드 컷',1,'','s'],['gail','가일 컷',1,'','t'],['leaf','리프 컷',1,'','p'],['hush','허쉬 컷',1,'','a'],['side','사이드 테일',1,'','t'],
 ['wave','웨이브 롱',2,'','p'],['hippie','히피 펌',2,'','r'],['lowbun','로우 번',2,'','p'],['mohican','모히칸',2,'','d'],['bigafro','아프로',3,'','d'],['drill','드릴 트윈',3,'','s'],['rococo','로코코 업두',4,'','t'],['elf','엘븐 브레이드',4,'','r']]);
add('goggle',[['g6','블랙 원형 고글',0,'#22252c','r','round'],['g7','화이트 반테',0,'#e9edf3','p','half'],['g8','그린 원형 고글',1,'#2fae66','p','round'],['g9','오렌지 반테',1,'#f28a2a','a','half'],['g10','선글라스',2,'#15171d','s','shades'],['g11','핑크 원형 고글',2,'#f06ba8','t','round'],['g12','블루 바이저',3,'#3aa0ff','r','visor'],['g13','미러 선글라스',3,'#8fd8ff','s','shades'],['g14','네온 바이저',4,'#4dffb0','a','visor']]);
add('neck',[['n6','블랙 초커',0,'#1c1d22','d','choker'],['n7','나무 구슬',0,'#a8743f','p','beads'],['n8','레드 초커',1,'#d63a3a','s','choker'],['n9','군번줄',1,'#b9c0ca','d','tag'],['n10','진주 목걸이',2,'#f4efe6','p','beads'],['n11','루비 펜던트',2,'#e0294f','s'],['n12','더블 골드 체인',3,'#f5c542','d','double'],['n13','사파이어 펜던트',3,'#3567e8','r'],['n14','무지개 구슬',4,'rainbow','a','beads']]);
add('dye',[['d8','다크 브라운',0,'#33201a'],['d9','카키',0,'#6f7446'],['d10','코랄',1,'#f2735e'],['d11','스카이',1,'#7cc4f0'],['d12','네이비',1,'#26365f'],['d13','와인 레드',1,'#9b1f45'],['d14','청록',2,'#159c9c'],['d15','딥 퍼플',2,'#6a35a8'],['d16','피치',2,'#ffb48f'],['d17','실버',3,'#d5dbe4'],['d18','로즈 골드',3,'#e8a598'],['d19','아이스 블루',4,'#c8f1ff'],['d20','마젠타',4,'#ff2fb0']]);
DECO.basicDye.push(['초록','#2b9d4a'],['주황','#f07a1c'],['흰색','#eef0f4']);}
// 성급: 장비·고글·목걸이. need는 다음 별에 필요한 같은 상품 수
const STAR={max:5,need:[1,1,2,2],
 dust:[5,10,25,60,150],                       // 등급별 조각 환산량
 trade:[['star','보호석',40],['core','강화 코어',25]]}; // [재료, 이름, 필요 조각]
;
// ===== style-new =====
// 추가 헤어 12종과 악세사리 12종. deco-data.js 바로 다음에 불러옵니다
var ACC_SHAPES={};
{
const K='#14161b',W_='#eef0f4',M='#c3cad4',X=[-1,1];
const path=(t,p,r,c)=>{for(let i=0;i<p.length-1;i++)t.tube(p[i],p[i+1],r,r,c)};
const rows=(h,xs,r)=>{for(const x of xs){const top=.49-x*x*.45;for(const[y,z]of[[.34,.34],[.23,top-.02],[.08,top+.02],[-.09,top+.02],[-.24,top-.04],[-.36,.3],[-.41,.14]])h.ball([x,y,z],r)}};
const HR=[
 ['슬릭백 언더컷','옆은 짧게, 위는 뒤로',h=>{h.cap(-.02);for(const x of[-.17,0,.17])h.lock([x,.34,.4],[x,.04,.63],[x,-.42,.34],.15)}],
 ['콘로우','촘촘히 땋은 줄',h=>{h.cap(-.04);rows(h,[-.3,-.15,0,.15,.3],.062)}],
 ['커튼 뱅','가운데 가르마 긴 앞머리',h=>{h.cap(.04);for(const s of X){h.lock([s*.03,.24,.47],[s*.3,.44,.3],[s*.47,.3,-.18],.15);h.lock([s*.2,0,.47],[s*.48,.02,.14],[s*.5,-.1,-.34],.17)}h.curtain(-.34)}],
 ['하이 포니 언더컷','높게 올려 묶은 꼬리',h=>{h.cap(0);h.tie([0,-.14,.55]);h.lock([0,-.16,.57],[0,-.55,.82],[0,-.72,.05],.22);h.bangs([[-.16,-.36,.2]],.11)}],
 ['하프업 번','위만 묶고 아래는 풀기',h=>{h.cap(.04);h.bangs([[-.12,-.38,.1],[.12,.38,.1]],.13);h.curtain(-.5);h.ball([0,-.14,.62],.17);h.tie([0,-.08,.52])}],
 ['해파리 컷','둥근 윗단 + 긴 뒷머리',h=>{h.cap(.08);h.fringe();for(const s of X){h.lock([s*.34,.1,.3],[s*.52,.14,.02],[s*.52,.16,-.14],.17);for(const i of[0,1])h.lock([s*(.18+i*.15),-.3,0],[s*(.22+i*.16),-.34,-.4],[s*(.2+i*.18),-.3,-.74],.075)}}],
 ['트위스트 펌','짧게 꼬아 올린 다발',h=>{h.cap(.02);for(let j=0;j<3;j++)for(let i=0;i<8;i++){const a=i*.785+j*.4,r=.36-j*.12,x=Math.cos(a)*r,y=Math.sin(a)*r*.85,z=.36+j*.1;h.lock([x,y,z],[x*1.12,y*1.12,z+.1],[x*1.2,y*1.2,z+.15],.075)}}],
 ['비대칭 보브','한쪽만 길게',h=>{h.cap(.04);h.bangs([[-.18,.1,.18],[0,.28,.14],[.14,.4,.06]],.14);h.lock([.4,.08,.24],[.53,.16,-.14],[.42,.26,-.48],.16);h.lock([-.38,.06,.28],[-.48,.08,.08],[-.44,.1,-.02],.13);h.curtain(-.22)}],
 ['낮은 트윈 번','귀 아래 두 덩이',h=>{h.cap(.03);h.fringe();h.sides(-.1);for(const s of X){h.ball([s*.38,-.32,-.16],.18);h.tie([s*.46,-.18,-.08])}}],
 ['올백 장발','이마 드러내고 어깨까지',h=>{h.cap(.02);for(const x of[-.24,-.08,.08,.24])h.lock([x,.32,.36],[x*1.1,-.02,.59],[x*1.3,-.44,.14],.12);h.curtain(-.7)}],
 ['사이드 페이드 탑','납작하게 솟은 윗머리',h=>{h.cap(-.06);for(const x of[-.2,-.07,.07,.2])for(const y of[-.16,0,.16])h.lock([x,y,.36],[x,y,.56],[x,y,.64],.1)}],
 ['울프 롱 테일','층진 머리 + 가는 꼬리',h=>{h.cap(.05);h.bangs([[-.22,-.34,.06],[-.04,.02,.12],[.2,.32,.08]],.13);h.sides(-.24);h.tie([0,-.42,-.18]);h.lock([0,-.43,-.2],[.08,-.5,-.55],[.02,-.42,-.92],.11)}]];
const AC=[
 ['링 귀걸이','은색 고리',(t,z)=>{for(const s of X){const p=Array.from({length:11},(_,i)=>[s*.47,.04+Math.cos(i*.628)*.07,z-.2+Math.sin(i*.628)*.07]);path(t,p,.016,M)}}],
 ['십자 드롭 귀걸이','한쪽만 길게',(t,z)=>{t.tube([-.47,.05,z-.1],[-.47,.05,z-.3],.012,.012,M);t.tube([-.47,.05,z-.22],[-.47,.05,z-.36],.022,.022,M);t.tube([-.47,0,z-.26],[-.47,.1,z-.26],.022,.022,M);t.blob([.465,.04,z-.11],.02,.03,.03,M)}],
 ['콧등 테이프','호흡 보조 밴드',(t,z)=>{t.tube([-.07,.355,z-.085],[.07,.355,z-.085],.022,.022,'#f2e2c8')}],
 ['아이블랙','눈 밑 검은 선',(t,z)=>{for(const s of X)t.tube([s*.1,.352,z-.115],[s*.25,.345,z-.1],.024,.024,K)}],
 ['스포츠 마스크','코·입을 덮는 천',(t,z)=>{path(t,[[-.36,.24,z-.18],[-.18,.37,z-.19],[0,.4,z-.19],[.18,.37,z-.19],[.36,.24,z-.18]],.11,'#23262e');for(const s of X)t.tube([s*.36,.24,z-.13],[s*.46,0,z-.02],.014,.014,K)}],
 ['목걸이형 헤드폰','목에 걸친 헤드셋',(t,z)=>{t.at_('torso','acc');path(t,[[-.24,.13,1.42],[-.2,-.12,1.5],[0,-.18,1.52],[.2,-.12,1.5],[.24,.13,1.42]],.032,'#2b2f39');for(const s of X){t.blob([s*.23,.18,1.37],.085,.06,.095,'#2b2f39',{e:2.4});t.blob([s*.23,.243,1.37],.045,.012,.052,'#e8552f')}}],
 ['넥 워머','턱 아래 골지 원통',(t,z)=>{t.at_('torso','acc');t.loft([0,0,1.37],[0,0,1.56],[[0,.2,.17],[.5,.17,.15],[1,.16,.14]],'#3a4658',{n:22,e:2.4});for(const h of[1.42,1.48])t.loft([0,0,h],[0,0,h+.014],[[0,.19,.167],[1,.19,.167]],'#222a36',{n:22,e:2.4})}],
 ['손목 밴드','반대쪽 손목 타월 밴드',(t,z)=>{t.at_('fa-1','acc');t.tube([-.525,.01,1.0],[-.535,.012,.9],.098,.096,'#f2f3f5');t.tube([-.529,.011,.96],[-.531,.011,.93],.103,.103,'#1f4fbf')},-1],
 ['주장 완장','위팔에 두른 C 완장',(t,z)=>{t.at_('ua-1','acc');t.tube([-.425,0,1.27],[-.46,0,1.17],.128,.122,'#ffd23c');path(t,[[-.41,.135,1.245],[-.455,.135,1.25],[-.47,.135,1.215],[-.445,.135,1.19],[-.4,.135,1.2]],.014,K)},-1],
 ['압박 암 슬리브','팔 전체 덧소매',(t,z)=>{t.at_('ua-1','acc');t.tube([-.4,0,1.3],[-.47,0,1.14],.104,.082,'#1c1f27');t.at_('fa-1','acc');t.tube([-.465,0,1.16],[-.535,.012,.9],.082,.082,'#1c1f27');t.tube([-.522,.01,.95],[-.535,.012,.9],.09,.09,W_)},-1],
 ['힙색','허리에 두른 작은 가방',(t,z)=>{t.at_('torso','acc');t.loft([0,0,.93],[0,0,.99],[[0,.285,.195],[1,.285,.195]],K,{n:24,e:3});t.blob([.13,.23,.93],.13,.065,.085,'#c4672e',{e:4});t.tube([.04,.297,.96],[.22,.297,.96],.01,.01,K)}],
 ['종아리 니삭스','줄무늬 긴 양말',(t,z)=>{for(const s of X){const x=s*.17;t.at_('sk'+s,'acc');t.tube([x,0,.14],[x,0,.52],.101,.108,'#20242e');for(const h of[.43,.47])t.tube([x,0,h],[x,0,h+.022],.113,.113,W_)}}]];
const T={a:['속도','가속도','민첩'],p:['짧은패스','긴패스','판단'],s:['슛파워','골결정력','중거리슛'],d:['태클','블로킹','몸싸움'],t:['터치','커브','밸런스'],r:['반응속도','판단','지구력']};
const HG=[1, 1, 0, 1, 2, 2, 2, 1, 1, 2, 0, 3],HS='stradrtptpdr',AG=[1, 2, 0, 0, 1, 2, 1, 0, 2, 0, 1, 0],AS='rtadprdptsad';
HR.forEach(([name,,draw],i)=>{HAIR['hx'+i]={name,sex:'u',draw};DECO.items.push(['hx'+i,'hair',name,HG[i],'',T[HS[i]]])});
// 앞 5개는 얼굴·귀(acc), 나머지는 몸 장식(wear). 종류마다 하나씩 착용합니다
AC.forEach(([name,,fn],i)=>{const id='acx'+i;ACC_SHAPES[id]=fn;DECO.items.push([id,i<5?'acc':'wear',name,AG[i],'#888888',T[AS[i]],id])});
}
;
// ===== confirm =====
// 구매·소모 전 확인창. ask(문구, 확인하면 실행할 일)
function ask(msg,yes){
 const m=el(`<div class="sheet eq-pop" style="z-index:9999"><section><h3>확인</h3><p>${msg}</p></section></div>`);
 for(const[t,fn,cls]of[['확인',yes,'hot'],['취소',null,'']]){const b=el(`<button class="${cls}">${t}</button>`);
  b.onclick=()=>{m.remove();if(fn){fn();render()}};m.firstChild.append(b)}
 setTimeout(()=>root.append(m))}
const asking=(msg,fn)=>()=>ask(msg,fn);
;
// ===== star =====
// 성급과 별가루. 숫자는 deco-data.js의 STAR
const starOf=it=>it.star??1,starText=n=>`<span style="color:#ffb020">${'★'.repeat(n)}${'☆'.repeat(STAR.max-n)}</span>`;
const eqKey=it=>it.shop!=null?'shop'+it.shop:[it.s,it.g,it.type].join()+(it.v?',v':'');
const addDust=n=>{C.dust=(C.dust??0)+n;return n};
{const base=eqMod;eqMod=it=>{const m=base(it),n=starOf(it)-1;Object.keys(m).slice(0,2).forEach(k=>m[k]+=n);return m}}
function starButtons(it){
 const lv=starOf(it);if(lv>=STAR.max)return[];
 const need=STAR.need[lv-1],mats_=C.inv.filter(i=>i!==it&&i.uid!==it.uid&&eqKey(i)===eqKey(it)&&!owner_(i)).sort((a,b)=>starOf(a)-starOf(b)||(a.up??0)-(b.up??0));
 return[[`★ 성급 올리기 (${mats_.length}/${need})`,()=>{if(mats_.length<need)return toast('같은 장비가 부족합니다');
  ask(`<b>${eqName(it)}</b> → ★${lv+1}<br>소모: ${mats_.slice(0,need).map(eqName).join(', ')}`,()=>{
  for(const m of mats_.slice(0,need))C.inv.splice(C.inv.indexOf(m),1);it.star=lv+1;
  save();toast(`★${it.star} 달성`)})}]]}
// 고글·목걸이: C.star는 성급, C.dup은 모아 둔 중복분
const decoLv=id=>C?.star?.[id]??1,canStar=it=>['goggle','neck','acc','wear'].includes(it[1]);
const decoFull=id=>{const it=decoItem(id);return!!C.deco?.includes(id)&&(!canStar(it)||(C.dup?.[id]??0)>=STAR.need.slice(decoLv(id)-1).reduce((a,v)=>a+v,0))};
// 지급하고 결과 문구를 돌려준다
function decoGive(id){C.deco??=[];
 if(!C.deco.includes(id)){C.deco.push(id);return null}
 (C.dup??={})[id]=(C.dup[id]??0)+1;return`보유 ×${1+C.dup[id]}`}
function decoStarUp(id){const lv=decoLv(id),need=STAR.need[lv-1];
 if((C.dup?.[id]??0)<need)return toast('같은 상품이 부족합니다');
 ask(`${decoItem(id)[2]} → ★${lv+1}<br>중복분 ${need}개를 사용합니다`,()=>{C.dup[id]-=need;(C.star??={})[id]=lv+1;save();toast(`★${lv+1} 달성`)})}
// 별가루 상점: [재료, 이름, 필요 별가루, 받는 개수]
const DUST_SHOP=[['star','보호석',40,1],['core','강화 코어',25,1],['shard','강화 파편',10,5]];
function dustCard(){
 const c=card(`✦ 보유 별가루 ${C.dust??0}`,'<p>장비를 분해해 모은 별가루를 강화 재료로 교환합니다</p>');
 for(const[key,name,cost,n]of DUST_SHOP)c.append(B(`${name} ${n}개 · 별가루 ${cost}<br><small>보유 ${mats()[key]??0}</small>`,()=>{if((C.dust??0)<cost)return toast('별가루가 부족합니다');ask(`별가루 ${cost}개로 ${name} ${n}개 교환`,()=>{if((C.dust??0)<cost)return;C.dust-=cost;mats()[key]=(mats()[key]??0)+n;save()})}));main.append(c)}
// 선수 성급: 장비를 분해해 모은 별가루로 올린다. 성급마다 모든 능력치 +2
const PSTAR={cost:[30,60,120,200],plus:2};
const gearDust=it=>STAR.dust[it.g??0]*starOf(it);
function playerStarUp(q){
 const lv=q.star??1,cost=PSTAR.cost[lv-1];
 if(!cost)return toast('이미 최대 성급입니다');
 if((C.dust??0)<cost)return toast(`별가루가 부족합니다 (${C.dust??0}/${cost}). 장비를 분해해 모으세요`);
 ask(`<b>${esc(q.name)}</b> ★${lv} → ★${lv+1}<br>별가루 ${cost}개를 사용해 모든 능력치 +${PSTAR.plus}`,()=>{
  if((C.dust??0)<cost||(q.star??1)!==lv)return;C.dust-=cost;q.star=lv+1;
  for(const k in q.stat)q.stat[k]=lim(q.stat[k]+PSTAR.plus);
  save();toast(`${q.name} ★${q.star} 달성`)})}
const playerStarButton=q=>{const lv=q.star??1,cost=PSTAR.cost[lv-1];
 const b=B(`${starText(lv)}<br><small>${cost?`성급 올리기 · 별가루 ${C.dust??0}/${cost}`:'최대 성급'}</small>`,()=>setTimeout(()=>playerStarUp(q)));
 b.style.cssText='position:absolute;left:8px;bottom:8px;z-index:2';return b};
;
// ===== deco =====
// 꾸미기: 뽑기·로테이션 상점·옷장. 상품은 deco-data.js
const DECO_KIND={hair:'헤어',goggle:'고글',neck:'목걸이',acc:'얼굴·귀 장식',wear:'몸 장식',dye:'염색약'};
const decoItem=id=>DECO.items.find(x=>x[0]===id);
const decoStat=it=>it[1]==='dye'?{}:Object.fromEntries(DECO.bonus[it[3]].map((v,i)=>[it[5][i],v+(i?0:decoLv(it[0])-1)]));
const decoText=it=>Object.entries(decoStat(it)).map(([n,v])=>n+' +'+v).join(' · ')||'효과 없음';
for(const[n,c]of[...DECO.basicDye,...DECO.items.filter(x=>x[1]==='dye').map(x=>[x[2],x[4]])])COSMETIC.push(['dye'+c,'haircolor',n,0,c]);
function decoLook(q){const g=decoItem(q?.deco?.goggle),n=decoItem(q?.deco?.neck);const a=decoItem(q?.deco?.acc),w=decoItem(q?.deco?.wear);return{...a&&{acc:a[6]},...w&&{wear:w[6]},...g&&{goggle:g[4],goggleShape:g[6]},...n&&{neck:n[4],neckShape:n[6]}}}
// 처음에는 모두 성별에 맞는 기본 머리
function decoInit(){if(!C)return;let n=0;const basic=Object.keys(HAIR).filter(k=>HAIR[k].basic);
 for(const q of C.players){if(q.deco)continue;const l=basic.filter(k=>HAIR[k].sex===(isFemale(q)?'f':'m'));q.look??={};
  q.look.hair=l[Math.random()*l.length|0];delete q.look.hairId;delete q.look.haircolorId;q.deco={};n++}
 if(n){C.deco??=[];save()}}
// 능력치: 장비 보너스에 꾸미기를 더한다
{const base=bonus;bonus=q=>{const r=base(q);for(const id of[q.look?.hair,q.deco?.goggle,q.deco?.neck,q.deco?.acc,q.deco?.wear]){const it=decoItem(id);if(it)for(const[n,v]of Object.entries(decoStat(it)))r.b[n]=(r.b[n]??0)+v}return r}}
withGear=fn=>{const keep=squad(C.my).filter(q=>(q.eq||q.deco)&&(C.mode==='manager'||q.pid===C.me)).map(q=>[q,q.stat]);for(const[q]of keep)q.stat=boosted(q);
 if(homeStadiumLv()>=10)for(const q of squad(C.my)){if(!keep.some(k=>k[0]===q))keep.push([q,q.stat]);q.stat=Object.fromEntries(Object.entries(q.stat).map(([n,v])=>[n,Math.min(110,v+3)]))}
 gearOn=true;try{return fn()}finally{gearOn=false;for(const[q,s]of keep)q.stat=s}};
function decoWear(q,id){const[,kind,,,col]=decoItem(id);q.look??={};
 if(kind==='hair')q.look.hair=id;else if(kind==='dye')q.look.haircolorId='dye'+col;else q.deco[kind]=q.deco[kind]===id?null:id;save()}
// 썸네일: 캐릭터에 해당 상품만 입혀 머리(목걸이는 목)를 확대해 그린다. [배율, 중심 높이]
const THUMB={hair:[105,1.88],goggle:[150,1.85],neck:[230,1.38],acc:[135,1.85],wear:[68,1.05],dye:[105,1.88]},thumbs={};
function decoThumb(id,kind,hair,color,deco={}){
 if(thumbs[id]||!window.paintChibi)return thumbs[id]??'';
 const cv=document.createElement('canvas');cv.width=cv.height=144;
 const S=chibiSpec({},{pid:1,look:{hair},deco});S.hair=color;paintChibi(cv,S,-.35,...THUMB[kind]);return thumbs[id]=cv.toDataURL()}
const itemThumb=it=>{const[id,kind,,,col]=it;return decoThumb(id,kind,kind==='hair'?id:kind==='neck'?'bald':'bm2',kind==='dye'?col:'#6b4128',{[kind]:id})};
const thumbImg=src=>`<img src="${src}" alt="" style="display:block;width:72px;height:72px;margin:0 auto">`;
const decoChip=(it,sub)=>`<span style="display:flex;flex-direction:column;align-items:center">${thumbImg(itemThumb(it))}<b style="color:${EQ.grade[it[3]][1]}">${it[2]}</b>${canStar(it)?starText(decoLv(it[0])):''}<small>${DECO_KIND[it[1]]} · ${EQ.grade[it[3]][0]}<br>${sub??decoText(it)}</small></span>`;
function decoRoll(rnd=Math.random){let r=rnd()*100,g=0;while(g<4&&(r-=DECO.rate[g])>=0)g++;const l=DECO.items.filter(x=>x[3]===g);return l[rnd()*l.length|0]}
function decoPulls(n){ask(`꾸미기 ${n}회 뽑기 ◆ ${price(DECO.pull*(n>1?9:1))}`,()=>decoPullsNow(n))}
function decoPullsNow(n){if(!spend(price(DECO.pull*(n>1?9:1))))return;
 const html=Array.from({length:n},()=>{const it=decoRoll(),note=decoGive(it[0]);return`<div class="eq-item" style="--g:${EQ.grade[it[3]][1]}">${decoChip(it,note)}</div>`}).join('');
 save();pop(`<h3>꾸미기 획득</h3><div class="eq-reveal">${html}</div>`,[])}
// 옷장: 선수 관리 화면에서 보유품을 착용
const carAt={};
// 한 줄 캐러셀: 밀거나 끌어서 탐색. 다시 그려도 보던 위치를 유지
function carousel(box,title,list,count){
 const row=el('<div class="cos-row car"></div>');row.append(...list);box.append(el(`<h4>${title}${count?`<small>${count}</small>`:''}</h4>`),row);
 const edge=()=>{row.classList.toggle('l',row.scrollLeft>2);row.classList.toggle('r',row.scrollLeft+row.clientWidth<row.scrollWidth-2)};
 row.scrollLeft=carAt[title]??0;edge();row.onscroll=()=>{carAt[title]=row.scrollLeft;edge()};
 row.ondragstart=()=>false;
 // 마우스는 끌어서 넘긴다. 끈 뒤의 클릭은 무시
 row.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button)return;const x=e.clientX,at=row.scrollLeft;let moved=false;
  const move=ev=>{const d=ev.clientX-x;if(Math.abs(d)>6)moved=true;if(moved)row.scrollLeft=at-d};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(!moved)return;
   const stop=c=>{c.stopPropagation();c.preventDefault()};row.addEventListener('click',stop,true);setTimeout(()=>row.removeEventListener('click',stop,true))};
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)}}
const decoOn=(q,[id,kind,,,col])=>kind==='hair'?q.look?.hair===id:kind==='dye'?q.look?.haircolorId==='dye'+col:q.deco?.[kind]===id;
// 꾸미기 상세창: 장착·성급 올리기·분해
function decoPop(q,id){const it=decoItem(id),[,kind,name,g]=it,lv=decoLv(id),dup=C.dup?.[id]??0,on=decoOn(q,it),who=C.players.filter(p=>decoOn(p,it)),dust=STAR.dust[g]*(dup?1:lv);
 pop(`<div class="eq-big" style="--g:${EQ.grade[g][1]}">${thumbImg(itemThumb(it))}<b>${name}</b>${canStar(it)?starText(lv):''}</div><p>${EQ.grade[g][0]} · ${DECO_KIND[kind]} · 보유 ${1+dup}개${who.length?' · '+who.map(p=>esc(p.name)).join(', ')+' 착용':''}</p><p>${decoText(it)}</p>`,
  [...(canStar(it)&&lv<STAR.max?[[`★ 성급 올리기 (${dup}/${STAR.need[lv-1]})`,()=>decoStarUp(id)]]:[]),
   [on?'해제':'장착',()=>{if(on&&kind==='hair'){q.look.hair=Object.keys(HAIR).find(k=>HAIR[k].basic&&HAIR[k].sex===(isFemale(q)?'f':'m'));save()}else if(on&&kind==='dye'){delete q.look.haircolorId;save()}else decoWear(q,id)},'hot'],
   ...(dup||!who.length?[[`${dup?'중복분 1개 ':''}분해 (별가루 +${dust})`,asking(`<b>${name}</b> ${dup?'중복분 1개':''} 분해<br>별가루 ${dust}개를 받습니다`,()=>{if(dup)C.dup[id]--;else{const k=C.deco.indexOf(id);if(k<0)return;C.deco.splice(k,1);delete C.star?.[id]}addDust(dust);save()}),'danger']]:[])])}
function closet(box,q){
 const dye=col=>q.look?.haircolorId==='dye'+col;
 carousel(box,'기본 머리',[['bald',{name:'빡빡이'}],...Object.entries(HAIR).filter(([,h])=>h.basic&&h.sex===(isFemale(q)?'f':'m'))].map(([k,h])=>B(`<span style="display:flex;flex-direction:column;align-items:center">${thumbImg(decoThumb('basic-'+k,'hair',k,'#6b4128'))}${h.name}</span>`,()=>{(q.look??={}).hair=k;save()},q.look?.hair===k?'on':'')));
 carousel(box,'기본 염색',DECO.basicDye.map(([n,col])=>B(`<i style="background:${col}"></i>${n}`,()=>{(q.look??={}).haircolorId='dye'+col;save()},dye(col)?'on':'')));
 for(const[kind,title]of Object.entries(DECO_KIND)){
  const list=DECO.items.filter(x=>x[1]===kind&&C.deco?.includes(x[0])&&(kind!=='hair'||hairFor(isFemale(q)?'f':'m').includes(x[0])));
  carousel(box,title,list.length?list.map(it=>{const dup=C.dup?.[it[0]]??0,on=decoOn(q,it),b=B(`${thumbImg(itemThumb(it))}<b>${it[2]}</b>${canStar(it)?starText(decoLv(it[0])):''}<small>${decoText(it)}</small>${dup?`<em class="cnt">×${1+dup}</em>`:''}`,()=>setTimeout(()=>decoPop(q,it[0])),`eq-item${on?' worn':''}`);b.style.setProperty('--g',EQ.grade[it[3]][1]);return b}):[el('<small>뽑기나 로테이션에서 얻을 수 있어요</small>')],list.length)}}
{const base=cosView;cosView=(box,q,shop)=>{base(box,q,shop);if(!shop)closet(box,q)}}
// 뽑기 탭: 장비 뽑기와 꾸미기 뽑기만
function decoGacha(){
 const g=card('꾸미기 뽑기',`<p>${EQ.grade.map(([n,c],i)=>`<i style="color:${c}">${n} ${DECO.rate[i]}%</i>`).join(' · ')}</p>`);
 g.append(B(`1회 ◆ ${price(DECO.pull)}`,()=>setTimeout(()=>decoPulls(1))),B(`10회 ◆ ${price(DECO.pull*9)}`,()=>setTimeout(()=>decoPulls(10)),'hot'));main.append(g)}
// 로테이션 상점
SHOP['로테이션']=()=>{
 const turn=Math.floor(C.round/DECO.every),key=C.season+'-'+turn+'-4';
 if(C.rot?.key!==key){C.rot={key,sold:[]};const seen=new Set();while(seen.size<DECO.show.deco)seen.add(decoRoll()[0]);C.rot.deco=[...seen];
  const slot=Object.keys(EQ.slots);const fixed=new Set();while(fixed.size<DECO.show.shopGear){const j=Math.random()*EQ.shop.length|0;if(!EQ.shop[j][5])fixed.add(j)}
  C.rot.gear=[...[...fixed].map(i=>({s:EQ.shop[i][0],g:0,shop:i})),...Array.from({length:DECO.show.rareGear}).map(()=>{let r=Math.random()*100,g=0;while(g<4&&(r-=EQ.grade[g][2])>=0)g++;return{s:slot[Math.random()*slot.length|0],g,type:Object.keys(TYPES)[Math.random()*3|0],v:Math.random()<.5?1:0}})];save()}
 const c=card('로테이션 상점',`<p>${DECO.every-C.round%DECO.every}경기 뒤 상품이 바뀝니다</p>`),box=el('<div class="sp-grid"></div>');c.append(box);main.append(c);
 const add=(id,html,cost,have,buy)=>{const sold=have||C.rot.sold.includes(id);box.append(B(`${html}<em class="sp-price">${sold?'보유':'◆ '+cost}</em>`,()=>{if(!sold)ask(`${html}<br>구매 ◆ ${cost}`,()=>{if(!spend(cost))return;C.rot.sold.push(id);buy();save();toast('구매했습니다')})},sold||money()<cost?'sp-item poor':'sp-item'))};
 for(const id of C.rot.deco){const it=decoItem(id);add(id,decoChip(it),price(DECO.price[it[3]]),false,()=>decoGive(id))}
 C.rot.gear.forEach((o,i)=>add('gear'+i,`${card_(o)}<small>${EQ.grade[o.g][0]} · ${Object.entries(eqMod(o)).map(([n,v])=>n+' +'+v).join(' · ')}</small>`,price(o.shop!=null?EQ.shop[o.shop][2]:DECO.price[o.g]+200),false,()=>gain({...o})))};
// 상점 탭: 로테이션, 뽑기
{const rotation=SHOP['로테이션'],gacha=SHOP['뽑기'];for(const k of Object.keys(SHOP))delete SHOP[k];
 Object.assign(SHOP,{'로테이션':rotation,'뽑기':()=>{gacha();decoGacha()},'별가루 상점':dustCard})}
renderStep('deco',()=>{},decoInit);
render();
;
// ===== event-ui =====
// 이벤트 연출: 기본 카드를 상세 카드로 바꾼다. 선택은 원래 버튼을 눌러 처리
const EV_INFO={sponsor:['💼','후원사가 함께하자고 연락해 왔습니다. 현금과 팬심, 선수단 분위기를 따져 보세요.'],camp:['⛺','비시즌 시설을 빌릴 기회입니다. 비용을 들이면 선수단이 성장합니다.'],rift:['⚡','라커룸 공기가 심상치 않습니다. 방치하면 사기가 떨어집니다.'],supply:['📦','장비 업체가 강화 재료를 묶음으로 제안합니다.'],charity:['🤝','지역 자선 경기 초청장이 도착했습니다. 팬은 늘지만 선수들은 지칩니다.'],tv:['📺','방송국에서 출연을 요청했습니다.'],fan:['✍️','팬들이 사인회를 기다리고 있습니다.'],slump:['🌧','연패가 이어지며 팬들이 흔들립니다. 어떻게 대응할까요?']};
const EV_KEY={money:['자금','구단 예산'],fans:['팬','티켓 수입에 반영'],morale:['사기','훈련 성공률·재계약'],pop:['인기','높을수록 요구 주급 상승'],xp:['성장','선수 경험치'],shard:['강화 파편','장비 강화 재료'],core:['강화 코어','장비 강화 재료'],star:['보호석','강화 하락 방지']};
function evChips(f){const list=Object.entries(f).filter(([k,v])=>v&&EV_KEY[k]);if(!list.length)return '<em>변화 없음</em>';
 return list.map(([k,v])=>{const c=C.clubs[C.my];let extra=EV_KEY[k][1];
  if(k==='money'||k==='fans')extra=`${Math.round(c[k])} → ${Math.round(k==='fans'?Math.max(500,c[k]+v):c[k]+v)}`;
  if(k==='fans'&&C.mode==='manager')extra+=`, 홈 티켓 ${v>0?'+':''}${Math.round(v*CD.money.ticket)}`;
  return `<em class="${v>0?'gain':'loss'}"><b>${EV_KEY[k][0]} ${v>0?'+':''}${v}</b><small>${extra}</small></em>`}).join('')}
function evDress(){
 if(typeof C==='undefined'||!C)return;
 if(C.mode==='manager'&&!C.wageCut){for(const q of squad(C.my))q.wage=Math.min(q.wage,wageAsk(q,C.my));C.wageCut=1;save()}
 const e=C.pending?.length&&CD.events.find(e=>e.id===C.pending[0]);if(!e)return;
 const card=[...main.querySelectorAll('section')].find(s=>!s.classList.contains('ev')&&s.querySelector('h3')?.textContent===e.text);if(!card)return;
 const old=[...card.querySelectorAll('button')],[icon,desc]=EV_INFO[e.id]??['📣','선택에 따라 구단의 상황이 달라집니다.'];
 card.classList.add('ev');for(const n of card.children)n.hidden=true;
 card.append(el(`<div class="ev-top"><i>${icon}</i><h2>${esc(e.text)}</h2><p>${desc}</p></div>`));
 e.pick.forEach(([t,f],i)=>{const b=document.createElement('button');b.className='ev-pick';b.innerHTML=`<strong>${esc(t)}</strong><span>${evChips(f)}</span>`;b.onclick=()=>{old[i]?.click();toast(`${t} 선택 완료`)};card.append(b)});
}
new MutationObserver(evDress).observe(main,{childList:true,subtree:true});evDress();
;
// ===== records =====
// 리그 기록실: 이번 시즌 개인 순위
const REC=[
 ['득점왕','골',q=>q.goals||null],
 ['경기당 득점','골',q=>q.apps>=3&&q.goals?q.goals/q.apps:null,2],
 ['최다 승리','승',q=>q.wins||null],
 ['클린시트','경기',q=>q.gk&&q.cs?q.cs:null],
 ['최소 실점률','실점/경기',q=>q.gk&&q.ka>=3?q.ga/q.ka:null,2,true],
 ['평균 평점','점',q=>formOf(q),1],
 ['인기 스타','점',q=>q.pop?Math.round(q.pop):null]];
let recTab=0;
function recFace(q){try{const club=C.clubs[q.club];return portrait({id:q.cid??'',tend:q.tend,gk:q.gk,ht:q.ht??176,wt:q.wt??70},52,64,q.cid?q:{pid:q.pid,tend:q.tend,gk:q.gk,ht:q.ht??176,wt:q.wt??70,face:q.face,look:q.look??{},kit:{shirt:club.color??'#3d6da8'}})}catch(e){return el('<i class="rec-none">👤</i>')}}
MVIEW.records=()=>{
 const[title,unit,val,digits=0,low]=REC[recTab],box=el(`<div class="rec"><div class="rec-tabs"></div><h2>${C.season}시즌 ${title}</h2></div>`);
 REC.forEach((r,i)=>box.firstChild.append(B(r[0],()=>{recTab=i},i===recTab?'on':'')));
 const list=C.players.filter(q=>q.club!=null).map(q=>({q,v:val(q)})).filter(x=>x.v!=null).sort((a,b)=>(low?a.v-b.v:b.v-a.v)||a.q.apps-b.q.apps).slice(0,10);
 list.forEach((x,i)=>{const row=el(`<article class="${i?'':'first'} ${x.q.club===C.my?'mine':''}"><b>${i+1}</b><span><strong>${esc(x.q.name)}</strong><small>${esc(C.clubs[x.q.club].name)}, ${x.q.apps}경기</small></span><em>${x.v.toFixed(digits)}<small>${unit}</small></em></article>`);row.children[0].after(recFace(x.q));box.append(row)});
 if(!list.length)box.append(el('<p>아직 기록이 없습니다. 경기를 치르면 순위가 채워집니다.</p>'));
 main.append(box);
 const tabs=box.firstChild,on=tabs.children[recTab];tabs.scrollLeft=on.offsetLeft-(tabs.clientWidth-on.offsetWidth)/2};
GROUPS.find(g=>g[0]==='리그')[2].splice(3,0,['기록','records']);
render();
;
// ===== tourney =====
// 국제 대회. TOURNEYS에 항목을 더 쓰면 개최·대진·화면에 자동 적용됩니다
// every: 몇 시즌마다, teams(top): 참가 8팀 [{name,power,mine}], prize: 우승 상금, ui: [배경, 글자, 강조]
// 챔피언스리그는 내 리그가 속한 대륙에서 열린다
const REGIONS=[['아시아',['kr','cn','jp','au','sa']],['유럽',['en','es','de','it','nl','pt','tr']],['아메리카',['us','br']]];
const myRegion=()=>REGIONS.find(r=>r[1].includes(C?.league))??REGIONS[0];
const TOURNEYS={
 cl:{get name(){return myRegion()[0]+' 챔피언스리그'},every:1,prize:5000,ui:['radial-gradient(circle at 50% -20%,#2b3fa8,#050a24 70%)','#eef1ff','#aebcff'],
  teams:top=>{const others=myRegion()[1].filter(k=>k!==C.league).map(k=>[lrnd(),LEAGUES[k]]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
   return[...top.slice(0,3),...Array.from({length:5},(_,i)=>{const l=others[i%others.length];return{name:l.clubs[i/others.length|0],power:l.ovr+rint(-2,4)}})]}},
 wc:{name:'월드컵',every:4,prize:3000,ui:['repeating-linear-gradient(115deg,#0b5d3b 0 48px,#0a5435 48px 96px)','#fffbe8','#ffd24a'],
  teams:top=>[...Object.entries(LEAGUES).sort((a,b)=>(b[0]===C.league)-(a[0]===C.league)||b[1].ovr+lrnd()*16-a[1].ovr-lrnd()*16).slice(0,7).map(([k,l])=>({name:l.name,power:l.ovr+rint(-3,3),mine:k===C.league&&(C.mode==='career'?ovr(C.players.find(q=>q.pid===C.me))>=l.ovr-3:top.slice(0,3).some(v=>v.mine))})),{name:'아르헨티나',power:80+rint(-3,3)}]}
};
function tourneyGame(h,a){
 const goals=d=>{let n=0;for(let i=0;i<12;i++)n+=lrnd()<lim(.14+d*.006,.03,.35);return n};
 const x=goals(h.power-a.power),y=goals(a.power-h.power);let pk=null;
 if(x===y){pk=[3+rint(0,2),3+rint(0,2)];if(pk[0]===pk[1])pk[rint(0,1)]++}
 return{h:h.name,a:a.name,x,y,pk,w:(pk?pk[0]>pk[1]:x>y)?h:a,mine:!!(h.mine||a.mine)}}
function runTourney(id,season,top){
 const t=TOURNEYS[id];let alive=t.teams(top).map(v=>[lrnd(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);const rounds=[];
 // 감독 모드에서 우리 팀이 나가면 직접 치르도록 남겨 둔다
 if(C.mode==='manager'&&alive.some(v=>v.mine))return void(C.intlQueue??=[]).push({id,name:t.name,season,alive,rounds});
 while(alive.length>1){const games=[];for(let i=0;i<alive.length;i+=2)games.push(tourneyGame(alive[i],alive[i+1]));alive=games.map(m=>m.w);rounds.push(games.map(({w,...m})=>({...m,w:w.name})))}
 finishTourney({id,name:t.name,season,rounds},alive[0])}
function finishTourney({id,name,season,rounds},champ){const t=TOURNEYS[id];
 if(champ.mine)C.clubs[C.my].money+=t.prize;
 news(`${name} 우승: ${champ.name}`);(C.tourneys??=[]).push({id,name,season,rounds,champ:champ.name,mine:!!champ.mine});(C.tShow??=[]).push(C.tourneys.length-1)}
seasonStep('world',kept=>{if(C.mode==='manager')for(const q of squad(C.my))q.bond=(q.bond??0)+q.apps/Math.max(1,C.schedule.length)+q.goals/20;if(kept.title)C.won=[...new Set([...(C.won??[]),C.league])];for(const[id,t]of Object.entries(TOURNEYS))if(kept.season%t.every===0)runTourney(id,kept.season,kept.top);abroadOffers()},
 ()=>(logLeague(),{season:C.season,title:standings()[0].id===C.my,top:standings().map(r=>({name:C.clubs[r.id].name,mine:r.id===C.my,power:Math.round(lineup(r.id).field.reduce((s,q)=>s+tovr(q),0)/4)}))}));
function showTourney(){
 if(!C?.tShow?.length||document.querySelector('.tourney'))return;
 const r=C.tourneys[C.tShow[0]],t=TOURNEYS[r.id],box=document.createElement('div');box.className='tourney '+r.id;
 ['bg','ink','hi'].forEach((k,i)=>box.style.setProperty('--t-'+k,t.ui[i]));
 const team=(m,n,s,p)=>`<p class="${m.w===n?'win':''}"><span>${esc(n)}</span><b>${s}${p!=null?` (${p})`:''}</b></p>`;
 box.innerHTML=`<h2>${r.season}시즌 ${r.name??t.name}</h2>`+r.rounds.map((g,i)=>`<h4>${['8강','4강','결승'][i]}</h4>`+g.map(m=>`<section class="${m.mine?'mine':''}">${team(m,m.h,m.x,m.pk?.[0])}${team(m,m.a,m.y,m.pk?.[1])}</section>`).join('')).join('')+`<h3>🏆 ${esc(r.champ)}${r.mine?' (우리 팀 우승)':''}</h3><button>확인</button>`;
 box.querySelector('button').onclick=()=>{if(!C?.tShow)return box.remove();C.tShow.shift();save();box.remove();showTourney();homeExtras()};
 document.body.append(box)}
;
// ===== achieve =====
// 도전과제. [항목, 목표들, 이름, 설명]을 추가하면 자동 적용됩니다
const ACH=[['goals',[1,10,25,50,100,200,300],'골잡이','통산 {}골'],['apps',[1,10,30,50,100,200,300],'개근','통산 {}경기 출전'],
 ['ovr',[60,65,70,75,80,85,90],'성장','능력치 {} 달성'],['season',[2,3,5,10,15,20],'베테랑','{}시즌 진입'],
 ['pop',[10,30,60,90],'스타','인기 {}'],['wallet',[500,3000,10000,50000],'부자','누적 주급 {}'],
 ['titles',[1,3,5,10],'우승 청부사','리그 우승 {}회'],['cl',[1,3,5],'대륙의 왕','챔피언스리그 우승 {}회'],
 ['wc',[1,2,3],'세계 정상','월드컵 우승 {}회'],['visited',[2,3,5,8],'저니맨','{}개 리그 경험']]
 .flatMap(([k,ns,name,d])=>ns.map((n,i)=>({id:k+n,name:`${name} ${i+1}`,desc:d.replace('{}',n),test:s=>s[k]>=n})))
 .concat(Object.entries(LEAGUES).map(([id,l])=>({id:'champ_'+id,name:`${l.name} 정복`,desc:`${l.name} 리그 우승`,test:s=>s.won.includes(id)})));
// 내 팀 경기 기록 (도전과제용, 이번 업데이트부터 셉니다)
function countMatch(m,x,y){
 if(m.h!==C.my&&m.a!==C.my)return;const home=m.h===C.my,f=home?x:y,a=home?y:x,n=C.cnt??={},add=(k,v=1)=>n[k]=(n[k]??0)+v;
 add('goal',f);if(f>a){add('win');add('run');if(!a)add('shutout');if(f-a>=3)add('big');if(!home)add('away')}else n.run=0;
 if(!a)add('clean');n.best=Math.max(n.best??0,n.run??0)}
for(const[k,name,desc,ns,val]of[
 ['w_win','승리','통산 {}승',[1,3,5,10,20,35,50,100]],['w_best','연승 행진','{}연승 달성',[2,3,5,7,10],'best'],
 ['w_goal','화력 팀','팀 통산 {}득점',[5,15,30,60,120,250],'goal'],['w_clean','철벽','무실점 경기 {}회',[1,3,5,10,20],'clean'],
 ['w_big','대승','3점 차 이상 승리 {}회',[1,3,5,10],'big'],['w_shut','완벽한 승리','무실점 승리 {}회',[1,3,5,10],'shutout'],
 ['w_away','원정 강자','원정 승리 {}회',[1,3,5,10,20],'away'],
 ['w_pstar','별을 향해','★{} 선수 만들기',[2,3,4,5],()=>Math.max(1,...squad(C.my).map(q=>q.star??1))],
 ['w_gear','수집가','장비 {}개 보유',[5,10,20,40],()=>(C.inv??[]).length]]){
 const get=typeof val==='function'?val:()=>C.cnt?.[val??'win']??0;
 ns.forEach((n,i)=>ACH.push({id:k+'_'+n,name:`${name} ${i+1}`,desc:desc.replace('{}',n),goal:n,val:get,test:()=>get()>=n}))}
function achStats(){
 const q=C.players.find(q=>q.pid===C.me),past=k=>C.history.reduce((a,h)=>a+(h.me?.[k]??0),0),cups=id=>(C.tourneys??[]).filter(t=>t.id===id&&t.mine).length;
 return{goals:q?past('goals')+q.goals:0,apps:q?past('apps')+q.apps:0,ovr:q?ovr(q):0,pop:q?.pop??0,wallet:C.wallet??0,season:C.season,
  titles:C.history.filter(h=>h.rank===1).length,cl:cups('cl'),wc:cups('wc'),visited:(C.visited??[C.league]).length,won:C.won??[]}}
function popup(cls,html){const box=document.createElement('div');box.className='tourney '+cls;box.innerHTML=html;document.body.append(box);return box}
function checkAch(){
 if(!C)return;const s=achStats(),got=C.ach??={},fresh=ACH.filter(a=>!got[a.id]&&a.test(s));
 for(const a of fresh){got[a.id]=C.season;a.reward?.();news(`🏅 도전과제 달성: ${a.name}`)}
 if(fresh.length)save()}
function showAch(){
 const box=popup('ach',`<h2>도전과제 ${Object.keys(C.ach).length}/${ACH.length}</h2>`+setSummary()+ACH.map(a=>`<p class="${C.ach[a.id]?'win':''}"><span>${C.ach[a.id]?'🏅':'🔒'} ${a.name}</span><b>${a.desc}</b></p>`).join('')+'<button>닫기</button>');
 box.querySelector('button').onclick=()=>box.remove()}
// 해외 이적: 내 능력치가 (리그 ovr - 4) 이상인 리그에서 제안
function abroadOffers(){
 const q=C.players.find(q=>q.pid===C.me);if(C.mode!=='career'||!q)return;
 C.abroad=Object.entries(LEAGUES).filter(([k,l])=>k!==C.league&&ovr(q)>=l.ovr-4).sort((a,b)=>b[1].ovr-a[1].ovr).slice(0,4).map(([id])=>({id,club:rint(0,7)}))}
function moveLeague({id,club}){
 const q=C.players.find(q=>q.pid===C.me),names=LEAGUES[id].clubs;
 C.visited=[...new Set([...(C.visited??[C.league]),C.league,id])];C.league=id;
 for(const p of C.players)if(p.pid!==C.me&&!p.protege){Object.assign(p,nameFor(id));const n=natFace(p);if(p.face)p.face={...p.face,skin:n.skin,hair:n.hair}}
 C.clubs.forEach((c,i)=>{c.name=names[i];c.rival={}});
 C.my=club;if(q){q.club=club;q.years=2}C.offers=[];levelAI(true);if(q)q.wage=wageAsk(q,club);C.schedule=makeSchedule();
 news(`✈ ${names[club]} 이적`)}
function showAbroad(){
 if(!C?.abroad?.length||document.querySelector('.tourney'))return;
 const box=popup('abroad','<h2>해외 구단의 제안</h2>'+C.abroad.map((o,i)=>`<section><p class="win"><span>${LEAGUES[o.id].name} · ${LEAGUES[o.id].clubs[o.club]}</span><b>AI ${LEAGUES[o.id].ovr}</b></p><button data-i="${i}">이적</button></section>`).join('')+'<button data-i="-1">잔류</button>');
 box.onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;if(i>=0)moveLeague(C.abroad[i]);C.abroad=[];save();box.remove();render()}}
function homeExtras(){
 checkAch();showAbroad();
 const main_=document.querySelector('.banner')?.parentElement;
 if(C&&main_&&!main_.querySelector('.ach-open')){const b=document.createElement('button');b.className='ach-open';b.textContent=`🏅 도전과제`;b.onclick=showAch;main_.querySelector('.banner').after(b)}}
;
// ===== nation-set =====
// 나라 세트: 5부위 수집품. 상점·로테이션에는 안 나오고 그 리그의 도전과제 보상으로만 얻습니다 (세트 효과 없음)
// [주 색, 보조 색, 셋째 색]. 문양은 EMBLEM에 있습니다
const SET_COLOR={kr:['#f4f5f7','#1d4fa8','#d32f3c'],jp:['#8f1d22','#e2b23c','#f4f5f7'],cn:['#11806a','#e2b23c','#c4141f'],au:['#1f5c3a','#ffcd00','#f4f5f7'],
 en:['#dfe3ea','#c8102e','#aeb6c2'],us:['#17306b','#f4f5f7','#d32f3c'],es:['#a5121f','#f2c14e','#f4d98a'],de:['#2b2e35','#c8202c','#f0b51f'],it:['#14653a','#f4f5f7','#c4141f'],
 nl:['#e8731a','#f4f5f7','#21468b'],pt:['#14532d','#d9ad4a','#c4141f'],br:['#128a3e','#ffd21f','#1d6fd6'],tr:['#a3151d','#f4f5f7','#e2b23c'],sa:['#0f5c38','#e8c36a','#c79a5b']};
// (도구, 가운데 x,y,z, 크기, 색)
const dot_=(t,x,y,z,r,c)=>t.blob([x,y,z],r,r*.45,r,c,{e:2});
const bar_=(t,x,y,z,a,b,c,w=.2)=>t.tube([x+a[0],y,z+a[1]],[x+b[0],y,z+b[1]],w*Math.abs(a[0]||a[1]||b[0])+.004,.008,c);
const stripes=(t,x,y,z,r,cs)=>cs.forEach((c,i)=>t.tube([x-r,y,z+(1-i)*r*.55],[x+r,y,z+(1-i)*r*.55],r*.27,r*.27,c));
const rays=(t,x,y,z,r,n,c)=>{for(let i=0;i<n;i++){const a=i*6.283/n;t.tube([x,y,z],[x+Math.sin(a)*r*1.5,y,z+Math.cos(a)*r*1.5],r*.22,.004,c)}};
const EMBLEM={
 kr:(t,x,y,z,r,c)=>t.blob([x,y,z],r,r*.45,r,c[1],{paint:m=>m[2]>z+(m[0]-x)*.35?c[2]:c[1]}),
 jp:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r,c[2]);dot_(t,x,y+r*.25,z,r*.6,'#c4141f')},
 cn:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r*.7,c[2]);for(const s of[-1,1])t.tube([x+s*r*.4,y,z],[x+s*r*1.5,y,z+r*1.5],r*.3,.004,c[1])},
 au:(t,x,y,z,r,c)=>[[0,1],[-.8,0],[.8,.2],[0,-1],[.35,-.35]].forEach(([a,b])=>dot_(t,x+a*r,y,z+b*r,r*.28,c[1])),
 en:(t,x,y,z,r,c)=>{t.tube([x-r,y,z],[x+r,y,z],r*.28,r*.28,c[1]);t.tube([x,y,z-r],[x,y,z+r],r*.28,r*.28,c[1])},
 us:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,5,c[1]);dot_(t,x,y,z,r*.45,c[1])},
 es:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,10,c[1]);dot_(t,x,y+r*.2,z,r*.55,c[2])},
 de:(t,x,y,z,r)=>stripes(t,x,y,z,r,['#15171c','#c8202c','#f0b51f']),
 it:(t,x,y,z,r,c)=>[c[0],c[1],c[2]].forEach((k,i)=>t.tube([x+(i-1)*r*.65,y,z-r],[x+(i-1)*r*.65,y,z+r],r*.32,r*.32,k)),
 nl:(t,x,y,z,r,c)=>{for(const s of[-1,0,1])t.tube([x+s*r*.25,y,z-r*.2],[x+s*r*.75,y,z+r*1.1],r*.4,.006,c[0]);t.tube([x,y,z-r*1.3],[x,y,z],r*.14,r*.14,'#2e7d32')},
 pt:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,4,c[1]);dot_(t,x,y+r*.2,z,r*.45,c[2])},
 br:(t,x,y,z,r,c)=>{rays(t,x,y,z,r*.9,4,c[1]);t.blob([x,y,z],r*.9,r*.35,r*.6,c[1],{e:1.2});dot_(t,x,y+r*.3,z,r*.38,c[2])},
 tr:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r*1.15,c[2]);dot_(t,x,y+r*.25,z,r*.75,c[0]);dot_(t,x,y+r*.5,z,r*.28,c[1])},
 sa:(t,x,y,z,r,c)=>{t.tube([x,y,z-r*1.2],[x,y,z+r*.4],r*.2,r*.16,c[2]);for(const a of[-1.4,-.7,0,.7,1.4])t.tube([x,y,z+r*.4],[x+Math.sin(a)*r*1.3,y,z+r*.4+Math.cos(a)*r*.9],r*.25,.004,c[1])}
};
const SET_PART={
 head(t,c,E){const z=t.HZ;t.at_('head','head');dome(t,c[0],.64);t.loft([0,-.02,z+.21],[0,-.02,z+.27],[[0,.475,.405],[1,.47,.4]],c[1],{n:24,e:3.4});
  for(const s of[-1,1]){t.blob([s*.455,0,z],.065,.17,.2,c[0]);t.tube([s*.47,-.05,z+.25],[s*.7,-.3,z+.62],.05,.006,c[1])}t.tube([0,-.05,z+.62],[0,-.22,z+.95],.07,.008,c[2]);E(t,0,.39,z+.43,.085,c)},
 top(t,c,E){for(const s of[-1,1]){t.at_('ua'+s,'top');for(let i=0;i<2;i++){t.blob([s*(.41+i*.05),0,1.44-i*.1],.14,.22,.055,c[0],{e:3});t.blob([s*(.43+i*.05),0,1.405-i*.1],.142,.222,.014,c[1],{e:3})}}
  t.at_('torso','top');t.loft([0,.17,1.05],[0,.17,1.37],[[0,.14,.04],[.7,.23,.055],[1,.17,.04]],c[0],{n:14,e:4});E(t,0,.235,1.22,.085,c)},
 bottom(t,c,E){sides(t,'sk','bottom',s=>{const x=s*.17;t.loft([x,.085,.16],[x,.09,.46],[[0,.06,.035],[.8,.095,.055],[1,.08,.045]],c[0],{n:10,e:3});t.blob([x,.11,.52],.1,.065,.095,c[1],{e:3});t.tube([x,0,.2],[x,0,.235],.115,.115,c[2]);E(t,x,.175,.52,.048,c)})},
 claw(t,c,E){t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.118,.104,c[0]);for(const[a,b]of[[[.465,.005,.995],[.474,.008,.97]],[[.528,.024,.83],[.537,.027,.807]]])t.tube(a,b,.128,.124,c[1]);E(t,.6,.11,.9,.055,c)},
 shoe(t,c,E){sides(t,'ft','shoe',s=>{const x=s*.17;t.blob([x,.07,.1],.135,.215,.092,c[0],{e:3.5});t.blob([x,.07,.03],.145,.228,.028,c[1],{e:3.5});t.tube([x,0,.14],[x,0,.33],.118,.112,c[0]);t.tube([x,0,.31],[x,0,.35],.128,.128,c[1]);E(t,x,.13,.25,.045,c)})}
};
const PART_NAME={head:'투구',top:'갑옷',bottom:'각반',claw:'완갑',shoe:'부츠'};
// 부위별 획득 조건: [항목, 목표, 설명]
const SET_GOAL={shoe:['apps',5,'리그 5경기 출전'],bottom:['apps',15,'리그 15경기 출전'],claw:['goals',10,'리그 10골'],top:['goals',30,'리그 30골'],head:['title',1,'리그 우승']};
function leagueNow(){
 if(C.mode==='career'){const q=C.players.find(q=>q.pid===C.me);return{apps:q.apps||0,goals:q.goals||0}}
 const t=C.table.find(t=>t.id===C.my);return{apps:t.p,goals:t.gf}}
function logLeague(){const n=leagueNow(),r=((C.lg??={})[C.league]??={apps:0,goals:0});r.apps+=n.apps;r.goals+=n.goals}
function leagueStat(id,key){
 if(key==='title')return(C.won??[]).includes(id)?1:0;
 return(C.lg?.[id]?.[key]??0)+(C.league===id?leagueNow()[key]:0)}
// 상점에 있던 대표 장비 14개도 세트 부위가 된다
for(const row of EQ.shop)if(SET_COLOR[row[4]])row[5]=row[4];
for(const[nat,c]of Object.entries(SET_COLOR)){
 for(const slot in SET_PART){
  if(EQ.shop.some(r=>r[5]===nat&&r[0]===slot))continue;
  const style=`set_${nat}_${slot}`;
  EQ.shop.push([slot,`${LEAGUES[nat].name} ${PART_NAME[slot]}`,700,c[0],style,nat]);
  GEAR_SHAPES[style]=t=>SET_PART[slot](t,c,EMBLEM[nat])}
 for(const[slot,[key,n,desc]]of Object.entries(SET_GOAL)){
  const i=EQ.shop.findIndex(r=>r[5]===nat&&r[0]===slot);
  ACH.push({id:`set_${nat}_${slot}`,name:`${LEAGUES[nat].name} 세트 ${PART_NAME[slot]}`,desc:`${LEAGUES[nat].name} ${desc}`,test:()=>leagueStat(nat,key)>=n,
   reward:()=>{if(!(C.inv??[]).some(o=>o.shop===i)){gain({s:slot,g:0,shop:i});news(`🎁 ${EQ.shop[i][1]} 획득`)}}})}}
const setSummary=()=>'<section>'+Object.keys(SET_COLOR).map(n=>`<p class="${Object.keys(SET_GOAL).every(s=>C.ach[`set_${n}_${s}`])?'win':''}"><span>${LEAGUES[n].name} 세트</span><b>${Object.keys(SET_GOAL).filter(s=>C.ach[`set_${n}_${s}`]).length}/5</b></p>`).join('')+'</section>';
;
// ===== gear-new =====
// 추가 장비 외형 8종 (상점). 저장 파일이 번호로 기억하므로 gear 파일 중 맨 뒤에서 불러옵니다
{
const K='#14161b',M='#8f97a3';
const D=[
 ['head','H1','하프 바이저 헬멧','하키식 셸 + 눈 가리개','#22304a','dvisor',(t,G)=>{const z=t.HZ;t.at_('head','head');
  t.loft([0,-.03,z+.17],[0,-.03,z+.52],[[0,.475,.405],[.4,.47,.4],[.75,.38,.32],[1,.15,.13]],G.c,{n:28,e:3.2});
  t.loft([0,-.03,z+.17],[0,-.03,z+.22],[[0,.485,.415],[1,.485,.415]],K,{n:28,e:3.2});
  for(const x of[-.17,.17])t.tube([x,-.22,z+.5],[x,.2,z+.5],.03,.03,K);
  const p=[[-.45,.2],[-.28,.41],[0,.46],[.28,.41],[.45,.2]];for(let i=0;i<4;i++){const[a,b]=[p[i],p[i+1]];t.tube([a[0],a[1],z+.085],[b[0],b[1],z+.085],.07,.07,'#5d7f99')}
  for(const s of[-1,1]){t.blob([s*.46,-.02,z-.01],.05,.13,.16,G.c);t.tube([s*.43,.03,z-.15],[0,.34,z-.34],.018,.018,K)}}],
 ['head','H2','복싱형 패드 헤드기어','광대·턱을 감싸는 가죽 패드','#5a3327','dbox',(t,G)=>{const z=t.HZ;t.at_('head','head');
  t.loft([0,-.02,z+.2],[0,-.02,z+.47],[[0,.47,.4],[.55,.44,.37],[1,.2,.18]],G.c,{n:24,e:4});
  t.loft([0,-.02,z+.2],[0,-.02,z+.29],[[0,.49,.42],[1,.49,.42]],t.tone(G.c,.18),{n:24,e:4});
  for(const s of[-1,1]){t.blob([s*.465,0,z-.03],.07,.19,.23,G.c);t.blob([s*.53,0,z-.03],.012,.07,.08,K);t.blob([s*.38,.24,z-.17],.09,.09,.11,G.c);t.tube([s*.38,.24,z-.26],[s*.09,.34,z-.36],.035,.035,K)}
  t.blob([0,.34,z-.36],.11,.05,.045,G.c)}],
 ['top','T1','퀼팅 패딩 베스트','누빔 조끼, 지퍼 여밈','#2f353d','dvest',(t,G)=>{t.at_('torso','top');
  t.loft([0,0,.97],[0,0,1.4],[[0,.285,.205],[.45,.305,.225],[1,.335,.225]],G.c,{n:28,e:3.2});
  for(const z of[1.07,1.17,1.27])t.loft([0,0,z],[0,0,z+.012],[[0,.318,.236],[1,.318,.236]],K,{n:28,e:3.2});
  t.tube([0,.238,.98],[0,.242,1.37],.012,.012,M);t.tube([-.11,.19,1.42],[.11,.19,1.42],.028,.028,K);
  for(const s of[-1,1])t.blob([s*.3,0,1.43],.12,.17,.045,t.tone(G.c,.12),{e:3})}],
 ['top','T2','스트랩 하네스 가드','얇은 어깨판 + X자 벨트','#6b4a32','dharness',(t,G)=>{t.at_('torso','top');
  for(const s of[-1,1]){t.tube([s*.26,.225,1.38],[-s*.2,.235,1.03],.038,.038,G.c);t.tube([s*.26,-.215,1.38],[-s*.2,-.22,1.03],.038,.038,G.c);t.tube([s*.26,.21,1.38],[s*.28,-.2,1.4],.045,.045,G.c)}
  t.blob([0,.262,1.2],.065,.025,.065,K,{e:4});t.blob([0,.285,1.2],.028,.012,.028,M);
  t.loft([0,0,.95],[0,0,1.02],[[0,.285,.2],[1,.285,.2]],K,{n:24,e:3});
  for(const s of[-1,1]){t.at_('ua'+s,'top');t.loft([s*.27,0,1.44],[s*.47,0,1.3],[[0,.05,.14],[.4,.08,.17],[1,.05,.13]],G.c,{n:12,e:3});t.blob([s*.4,.165,1.36],.022,.014,.022,M)}}],
 ['claw','C1','레이스업 가죽 건틀릿','끈으로 조이는 긴 가죽 소매','#7a4a2a','dlace',(t,G)=>{t.at_('claw','claw');
  t.tube([.462,.004,1.02],[.54,.028,.8],.13,.11,G.c);
  for(let i=0;i<4;i++){const u=.12+i*.22,x=.462+.078*u,y=.135-.012*u,z=1.02-.22*u;t.tube([x-.05,y,z+.025],[x+.05,y,z-.025],.011,.011,'#e8dcc4');t.tube([x-.05,y,z-.025],[x+.05,y,z+.025],.011,.011,'#e8dcc4')}
  for(const u of[0,1]){const a=[.462+.078*u,.004+.024*u,1.02-.22*u];t.tube(a,[a[0]+.007,a[1]+.002,a[2]-.03],.14-.02*u,.14-.02*u,t.tone(G.c,-.35))}}],
 ['claw','C2','분절 카본 건틀릿','겹판 3장 + 손등 보강','#1c2026','dcarbon',(t,G)=>{t.at_('claw','claw');
  t.tube([.462,.004,1.02],[.54,.028,.8],.1,.09,'#3a3f48');
  for(let i=0;i<3;i++){const u=i*.34,a=[.462+.078*u,.004+.024*u,1.02-.22*u];t.loft(a,[a[0]+.026,a[1]+.008,a[2]-.072],[[0,.125,.125],[1,.155,.155]],G.c,{n:8,e:2.4});t.tube([a[0]+.026,a[1]+.008,a[2]-.07],[a[0]+.029,a[1]+.009,a[2]-.082],.158,.158,'#c0392b')}
  t.blob([.55,.11,.79],.075,.05,.06,G.c,{e:4})}],
 ['bottom','B1','벌집 패드 슬리브','압박 밴드 + 육각 패드','#20252e','dhex',(t,G)=>{for(const s of[-1,1]){const x=s*.17;t.at_('sk'+s,'bottom');
  t.tube([x,0,.3],[x,0,.66],.112,.12,G.c);for(const z of[.3,.64])t.tube([x,0,z],[x,0,z+.025],.123,.123,'#d8dce3');
  for(const[dx,dz]of[[0,0],[-.062,.052],[.062,.052],[-.062,-.052],[.062,-.052],[0,.105],[0,-.105]])t.loft([x+dx,.1,.49+dz],[x+dx,.15-Math.abs(dx)*.35,.49+dz],[[0,.036,.036],[1,.03,.03]],'#59616e',{n:6,e:2})}}],
 ['shoe','S1','다이얼 조임 부츠','끈 대신 다이얼, 단단한 앞코','#d9dce1','ddial',(t,G)=>{for(const s of[-1,1]){const x=s*.17;t.at_('ft'+s,'shoe');
  t.tube([x,0,.14],[x,0,.33],.118,.114,G.c);t.tube([x,0,.31],[x,0,.345],.124,.124,K);
  t.blob([x,.235,.085],.112,.072,.062,K,{e:3});
  t.tube([x+s*.1,.02,.25],[x+s*.155,.02,.25],.05,.05,K);t.tube([x+s*.155,.02,.25],[x+s*.17,.02,.25],.028,.028,'#e8552f');
  for(const[a,b]of[[[x+s*.1,.07,.25],[x-s*.05,.18,.17]],[[x+s*.1,.07,.25],[x-s*.06,.13,.25]]])t.tube(a,b,.012,.012,'#e8552f')}}]
];
const PRICE={'dvisor': 650, 'dbox': 550, 'dvest': 600, 'dharness': 550, 'dlace': 500, 'dcarbon': 650, 'dhex': 500, 'ddial': 600};
for(const[slot,,name,,col,style,fn]of D){GEAR_SHAPES[style]=fn;EQ.shop.push([slot,name,PRICE[style],col,style])}
// 머리를 덮는 헬멧은 머리카락을 뒤쪽만 남깁니다
const base=drawHair,HELMS=['dvisor','dbox'];
drawHair=(style,hair,accent,HZ,t,helm)=>{if(!HELMS.includes(helm))return base(style,hair,accent,HZ,t);
 for(const s of[-1,1])t.blob([s*.3,-.27,HZ-.05],.12,.11,.18,hair);t.blob([0,-.3,HZ-.06],.3,.1,.17,hair)};
}
// chibi.js 가 전설·초월 뽑기 장비에서 참조하는 표. 정의가 없으면 캐릭터 그리기가 멈춥니다
var GRADE_SHAPES={};

// 등급별 뽑기 장비의 두 번째 외형 25종. it.v 가 있는 장비만 이 모양을 씁니다 (기존 장비는 그대로)
var GVAR={};
{
const K='#14161b',W_='#e8eaee',M='#8f97a3',GC=['#9aa7bd','#3ddc84','#3aa0ff','#ffb020','#ff4fd8'];
const X=[-1,1];
const band=(t,a,b,rx,ry,c,o={})=>t.loft(a,b,[[0,rx,ry],[1,rx,ry]],c,{n:28,e:3.2,...o});
const path=(t,p,r,c)=>{for(let i=0;i<p.length-1;i++)t.tube(p[i],p[i+1],r,r,c)};
const arm=u=>[.462+.078*u,.004+.024*u,1.02-.22*u];
const legs=(t,slot,bone,f)=>{for(const s of X){t.at_(bone+s,slot);f(s*.17,s)}};
const G={
head:[
 ['니트 비니','접어 올린 밴드','#3b414c',(t,c,a,z)=>{t.loft([0,-.02,z+.2],[0,-.02,z+.58],[[0,.47,.4],[.5,.43,.37],[.82,.3,.26],[1,.08,.07]],c,{n:24,e:2.8});band(t,[0,-.02,z+.2],[0,-.02,z+.32],.488,.418,t.tone(c,.15));t.blob([.2,.4,z+.26],.05,.014,.035,a)}],
 ['통풍 사이클 헬멧','갈비살 모양 환기구','#e4e6ea',(t,c,a,z)=>{band(t,[0,-.04,z+.2],[0,-.04,z+.3],.49,.43,K);for(const x of[-.32,-.16,0,.16,.32]){const h=.53-x*x*.9;path(t,[[x,.33,z+.3],[x,.14,z+h],[x,-.2,z+h],[x*.8,-.48,z+.26]],.055,c)}t.tube([-.2,.36,z+.31],[.2,.36,z+.31],.03,.03,a);for(const s of X)path(t,[[s*.45,0,z+.2],[s*.32,.27,z-.3],[0,.36,z-.35]],.016,K)}],
 ['클라이밍 헬멧','둥근 셸 + 짧은 챙','#d0582c',(t,c,a,z)=>{t.loft([0,-.03,z+.18],[0,-.03,z+.6],[[0,.5,.43],[.35,.51,.44],[.7,.4,.35],[1,.13,.12]],c,{n:28,e:2.4});band(t,[0,-.03,z+.18],[0,-.03,z+.23],.52,.45,K);t.blob([0,.41,z+.22],.25,.09,.028,c,{e:3});for(const s of X){for(const y of[-.14,.04])t.tube([s*.48,y,z+.34],[s*.45,y+.1,z+.4],.022,.022,K);t.blob([s*.51,-.04,z+.26],.02,.06,.03,a);path(t,[[s*.46,.02,z+.2],[s*.3,.28,z-.3],[0,.36,z-.35]],.02,K)}}],
 ['에어로 테일 헬멧','뒤로 뻗는 유선형 + 실드','#1d2740',(t,c,a,z)=>{t.loft([0,-.03,z+.16],[0,-.03,z+.54],[[0,.49,.42],[.5,.47,.4],[.8,.34,.3],[1,.12,.12]],c,{n:28,e:2.8});t.loft([0,-.25,z+.37],[0,-.86,z+.1],[[0,.33,.17],[.6,.16,.09],[1,.02,.02]],c,{n:14,e:2.4});path(t,[[0,.4,z+.34],[0,.12,z+.56],[0,-.3,z+.55],[0,-.82,z+.14]],.022,a);path(t,[[-.45,.2,z+.11],[-.27,.41,z+.1],[0,.45,z+.1],[.27,.41,z+.1],[.45,.2,z+.11]],.085,'#c88a2e');for(const s of X)t.blob([s*.46,-.03,z],.05,.14,.18,c)}],
 ['풀페이스 실드 헬멧','턱까지 덮는 레이싱형','#f1f2f5',(t,c,a,z)=>{t.loft([0,-.02,z-.34],[0,-.02,z+.56],[[0,.36,.32],[.15,.5,.44],[.55,.54,.48],[.8,.46,.4],[1,.12,.11]],c,{n:32,e:3,keep:m=>!(m[1]>.16&&m[2]>z-.2&&m[2]<z+.2)});path(t,[[-.47,.19,z],[-.3,.43,z],[0,.49,z],[.3,.43,z],[.47,.19,z]],.19,'#222a36');band(t,[0,-.02,z+.21],[0,-.02,z+.24],.548,.488,a);t.blob([0,.46,z-.27],.2,.05,.06,K,{e:3});path(t,[[0,.34,z+.42],[0,.1,z+.58],[0,-.35,z+.5]],.04,a)}]],
top:[
 ['메시 훈련 조끼','번호판 붙은 얇은 조끼','#c9d63a',(t,c,a)=>{band(t,[0,0,.98],[0,0,1.34],.305,.215,c);for(const s of X){path(t,[[s*.2,.215,1.33],[s*.19,.14,1.44],[s*.19,-.13,1.44],[s*.2,-.215,1.33]],.045,c)}t.blob([0,.225,1.17],.13,.012,.09,W_,{e:6});t.blob([0,.238,1.17],.03,.006,.06,K,{e:6});band(t,[0,0,.98],[0,0,1.005],.312,.222,a)}],
 ['패드 컴프레션 셔츠','어깨·옆구리 패드 삽입','#22262e',(t,c,a)=>{band(t,[0,0,.95],[0,0,1.41],.295,.212,c);for(const s of X){for(const z of[1.04,1.14,1.24])t.blob([s*.255,.14,z],.055,.085,.036,'#525b69',{e:3});path(t,[[s*.1,.225,1.4],[s*.17,.22,.97]],.012,a);t.at_('ua'+s,'top');t.blob([s*.41,0,1.36],.11,.19,.085,'#525b69',{e:2.4});t.at_('torso','top')}}],
 ['모터크로스 흉판','분절된 가슴·배 판','#e6e8ec',(t,c,a)=>{t.loft([0,.17,1.2],[0,.17,1.42],[[0,.2,.07],[.6,.29,.09],[1,.22,.06]],c,{n:12,e:4});for(const[z,w]of[[1.1,.2],[1.0,.17]])t.blob([0,.2,z],w,.055,.045,c,{e:4});t.blob([0,.265,1.31],.06,.015,.07,a,{n:6});for(const s of X){path(t,[[s*.22,.18,1.42],[s*.24,-.18,1.42]],.055,K);path(t,[[s*.2,.2,1.05],[s*.31,0,1.05],[s*.2,-.2,1.05]],.025,K);t.at_('ua'+s,'top');for(const i of[0,1])t.blob([s*(.39+i*.07),0,1.41-i*.11],.11,.19,.055,c,{e:3});t.at_('torso','top')}}],
 ['카본 하프 재킷','높은 깃 + 짧은 기장','#191c22',(t,c,a)=>{t.loft([0,0,1.08],[0,0,1.43],[[0,.29,.21],[.5,.33,.235],[1,.36,.23]],c,{n:28,e:3.2});t.loft([0,0,1.41],[0,0,1.56],[[0,.17,.14],[1,.14,.125]],c,{n:20,keep:m=>!(m[1]>.07&&Math.abs(m[0])<.07)});path(t,[[0,.24,1.09],[0,.25,1.42]],.014,a);for(const s of X){path(t,[[s*.07,.245,1.38],[s*.26,.21,1.14]],.018,'#59606c');band(t,[0,0,1.08],[0,0,1.11],.3,.22,a);t.at_('ua'+s,'top');t.loft([s*.27,0,1.46],[s*.52,0,1.22],[[0,.08,.17],[.6,.13,.21],[1,.09,.15]],c,{n:8,e:3});t.tube([s*.3,.19,1.43],[s*.5,.19,1.24],.02,.02,a);t.at_('torso','top')}}],
 ['외골격 지지 프레임','척추·어깨를 잇는 골조','#aeb6c2',(t,c,a)=>{for(const s of X){path(t,[[0,-.25,1.02],[s*.12,-.25,1.3],[s*.3,-.16,1.46],[s*.28,.14,1.45],[s*.11,.24,1.24],[s*.27,.19,1.03]],.028,c);t.blob([s*.11,.265,1.24],.045,.02,.045,a,{n:6});t.at_('ua'+s,'top');t.blob([s*.43,0,1.39],.1,.17,.09,K,{e:3});t.blob([s*.53,0,1.38],.02,.07,.05,a);path(t,[[s*.45,-.14,1.38],[s*.53,-.1,1.16]],.022,c);t.at_('torso','top')}for(const z of[1.05,1.15,1.25,1.35])t.blob([0,-.265,z],.07,.04,.035,K,{e:4});band(t,[0,0,.95],[0,0,1.02],.295,.215,K)}]],
bottom:[
 ['슬개건 밴드','무릎 아래 가는 띠','#2a2e36',(t,c,a)=>legs(t,'bottom','sk',x=>{t.tube([x,0,.42],[x,0,.475],.11,.11,c);t.blob([x,.11,.447],.05,.022,.026,a)})],
 ['스케이트 니 캡','둥근 돔 패드','#23262e',(t,c,a)=>legs(t,'bottom','sk',x=>{t.tube([x,0,.38],[x,0,.6],.11,.118,'#4a505b');t.blob([x,.1,.5],.1,.085,.095,c,{e:2});t.blob([x,.185,.5],.035,.012,.035,a);for(const z of[.39,.58])t.tube([x,0,z],[x,0,z+.028],.125,.125,K)})],
 ['롱 소프트셸 가드','무릎부터 정강이 일체형','#3d4757',(t,c,a)=>legs(t,'bottom','sk',x=>{t.loft([x,.08,.18],[x,.09,.6],[[0,.065,.035],[.55,.095,.06],[.75,.12,.09],[1,.085,.05]],c,{n:12,e:3});for(const z of[.25,.31,.37])t.tube([x-.06,.14,z],[x+.06,.14,z],.014,.014,K);t.tube([x,.19,.46],[x,.16,.57],.016,.016,a);for(const z of[.22,.57])t.tube([x,0,z],[x,0,z+.03],.118,.12,K)})],
 ['카본 윙 각반','각진 정강이판 + 옆날개','#15181e',(t,c,a)=>legs(t,'bottom','sk',(x,s)=>{t.loft([x,.09,.16],[x,.1,.58],[[0,.05,.03],[.7,.11,.075],[1,.06,.04]],c,{n:6,e:2});path(t,[[x,.13,.17],[x,.18,.46],[x,.14,.58]],.014,a);t.loft([x+s*.11,0,.33],[x+s*.17,-.05,.66],[[0,.02,.075],[.7,.025,.085],[1,.008,.02]],c,{n:6,e:2});for(const z of[.24,.47])t.tube([x,0,z],[x,0,z+.035],.115,.115,'#59606c')})],
 ['레그 외골격','허벅지~발목 지지대','#b5bdc9',(t,c,a)=>{for(const s of X){const x=s*.17,o=x+s*.14;t.at_('th'+s,'bottom');t.tube([o,0,.52],[o,0,.74],.028,.028,c);t.tube([x,0,.62],[x,0,.69],.135,.14,K);t.at_('sk'+s,'bottom');t.tube([o,0,.18],[o,0,.48],.03,.03,c);t.tube([o-s*.03,0,.5],[o+s*.035,0,.5],.082,.082,K);t.tube([o+s*.035,0,.5],[o+s*.05,0,.5],.045,.045,a);t.loft([x,.095,.24],[x,.1,.45],[[0,.06,.03],[1,.09,.05]],c,{n:8,e:3});for(const z of[.2,.36])t.tube([x,0,z],[x,0,z+.04],.116,.116,K)}}]],
claw:[
 ['손목 테이핑','감아 붙인 흰 테이프','#e9e6dc',(t,c,a)=>{for(let i=0;i<4;i++){const u=.56+i*.11;t.tube(arm(u),arm(u+.095),.102,.102,i%2?t.tone(c,-.12):c)}t.tube(arm(.8),arm(.83),.108,.108,a)}],
 ['벨크로 3단 슬리브','천 소매 + 조임 띠','#2c4a42',(t,c,a)=>{t.tube(arm(0),arm(1),.11,.1,c);for(const u of[.12,.45,.78]){t.tube(arm(u),arm(u+.12),.127,.124,K);const p=arm(u+.06);t.blob([p[0],p[1]+.125,p[2]],.045,.016,.022,a,{e:5})}}],
 ['엘보 하드셸','팔꿈치 컵 + 단단한 통','#3a4a78',(t,c,a)=>{t.blob(arm(-.08),.145,.15,.1,c,{e:2.2});t.tube(arm(.15),arm(.95),.142,.118,c);for(const u of[.14,.9])t.tube(arm(u),arm(u+.07),.152-.02*u,.152-.02*u,K);const p=arm(.3),q=arm(.8);t.tube([p[0],p[1]+.14,p[2]],[q[0],q[1]+.12,q[2]],.03,.03,a)}],
 ['스켈레톤 프레임','뼈대와 고리만 남긴 구조','#c3cad4',(t,c,a)=>{t.tube(arm(0),arm(1),.085,.08,K);for(const u of[0,.45,.9])t.tube(arm(u),arm(u+.08),.14,.14,c);for(const[dx,dy]of[[.14,0],[-.14,0],[0,.14],[0,-.14]]){const p=arm(.03),q=arm(.95);t.tube([p[0]+dx,p[1]+dy,p[2]],[q[0]+dx,q[1]+dy,q[2]],.026,.026,c)}t.blob([arm(.49)[0],arm(.49)[1]+.15,arm(.49)[2]],.04,.022,.04,a,{n:6})}],
 ['유압 지지 완갑','외장판 + 실린더 2개','#20232b',(t,c,a)=>{t.loft(arm(0),arm(1),[[0,.145,.145],[.3,.165,.165],[1,.12,.12]],c,{n:8,e:3});for(const d of[-.11,.11]){const p=arm(-.05),q=arm(.55),r=arm(1.02);t.tube([p[0]+d,p[1]+.15,p[2]],[q[0]+d,q[1]+.17,q[2]],.038,.038,M);t.tube([q[0]+d,q[1]+.17,q[2]],[r[0]+d*.8,r[1]+.13,r[2]],.02,.02,W_)}for(const u of[.05,.88])t.tube(arm(u),arm(u+.07),.17-.04*u,.17-.04*u,a)}]],
shoe:[
 ['캔버스 로우','흰 고무 앞코 스니커즈','#41618a',(t,c,a)=>legs(t,'shoe','ft',x=>{t.tube([x,0,.13],[x,0,.19],.113,.11,c);t.blob([x,.14,.1],.118,.13,.055,c,{e:2.6});t.blob([x,.25,.085],.11,.065,.055,W_,{e:2.6});t.blob([x,.07,.035],.132,.215,.028,W_,{e:4});t.blob([x,.17,.165],.035,.05,.01,a)})],
 ['트레일 러그화','두꺼운 톱니 밑창','#566b3c',(t,c,a)=>legs(t,'shoe','ft',(x,s)=>{t.tube([x,0,.14],[x,0,.24],.115,.11,c);t.blob([x,.12,.12],.122,.17,.065,c,{e:3});t.blob([x,.08,.048],.142,.235,.035,K,{e:4});for(const y of[-.1,.0,.1,.2,.28])t.blob([x,y,.012],.148,.026,.02,'#3a3d44',{e:4});t.tube([x+s*.125,-.04,.12],[x+s*.125,.17,.12],.016,.016,a)})],
 ['레슬링 롱 부츠','발목 위까지 얇게','#1f3f8c',(t,c,a)=>legs(t,'shoe','ft',(x,s)=>{t.tube([x,0,.12],[x,0,.43],.114,.106,c);t.blob([x,.12,.095],.115,.165,.055,c,{e:3});t.blob([x,.07,.035],.12,.21,.02,K,{e:4});for(const z of[.17,.23,.29,.35])t.tube([x-.05,.115,z],[x+.05,.115,z+.035],.01,.01,W_);t.tube([x,0,.405],[x,0,.445],.118,.118,a);t.tube([x+s*.115,0,.13],[x+s*.108,0,.4],.014,.014,a)})],
 ['버클 고정 부츠','하드셸 + 금속 버클 3개','#2b2e35',(t,c,a)=>legs(t,'shoe','ft',(x,s)=>{t.tube([x,0,.12],[x,0,.36],.13,.128,c);t.blob([x,.13,.105],.132,.175,.072,c,{e:4});t.blob([x,.08,.033],.142,.235,.026,K,{e:5});for(const[y,z]of[[.135,.32],[.14,.23],[.2,.18]]){t.tube([x-.09,y,z],[x+.09,y,z],.02,.02,M);t.blob([x+s*.11,y-.02,z],.035,.03,.026,a,{e:5})}})],
 ['카본 스프링 부츠','뒤꿈치 판스프링','#e9eaee',(t,c,a)=>legs(t,'shoe','ft',(x,s)=>{t.tube([x,0,.17],[x,0,.34],.116,.112,c);t.blob([x,.13,.145],.116,.165,.062,c,{e:2.6});t.blob([x,.14,.075],.13,.175,.016,K,{e:5});path(t,[[x,.2,.08],[x,-.06,.08],[x,-.21,.13],[x,-.19,.2],[x,-.08,.25]],.036,K);path(t,[[x,-.06,.035],[x,.24,.02]],.035,K);path(t,[[x+s*.12,-.08,.25],[x+s*.13,.06,.16],[x+s*.11,.22,.15]],.02,a)})]]};
for(const[slot,list]of Object.entries(G)){GVAR[slot]=list.map(([name,,col,fn],g)=>{const style=`g_${slot}_${g}`;
 GEAR_SHAPES[style]=(t,o)=>{t.at_(slot==='head'?'head':slot==='top'?'torso':slot==='claw'?'claw':'torso',slot);fn(t,o.c,GC[g],t.HZ)};
 return{name,col,style}})}
const base2=drawHair;drawHair=(style,hair,accent,HZ,t,helm)=>{if(!/^g_head_/.test(helm??''))return base2(style,hair,accent,HZ,t,helm);
 for(const s of[-1,1])t.blob([s*.3,-.27,HZ-.05],.12,.11,.18,hair);t.blob([0,-.3,HZ-.06],.3,.1,.17,hair)};
}
;
// ===== nation-art =====
// 나라 세트 외형 재디자인. nation-set.js 다음에 불러옵니다 (상품 번호·획득 조건은 그대로)
(()=>{
const G='#e2b23c',W='#f4f5f7',K='#17191e',S='#aab2bd',WOOD='#a8743f';
const M=(f)=>{f(-1);f(1)};
const path=(t,p,r,c,end=.006)=>{for(let i=1;i<p.length;i++)t.tube(p[i-1],p[i],r,i===p.length-1?end:r,c)};
const eyes=(t,y,z,c,x=.11)=>M(s=>{t.blob([s*x,y,z],.048,.025,.034,c,{e:2});t.blob([s*x,y+.025,z],.012,.01,.03,K)});
const fangs=(t,y,z)=>M(s=>{for(const x of[.07,.19])t.tube([s*x,y,z],[s*x,y+.02,z-.1],.026,.003,W)});
const beast=(t,z,fur,muz)=>{t.blob([0,.27,z+.43],.34,.17,.2,fur,{e:2.6});t.blob([0,.43,z+.34],.17,.09,.09,muz,{e:2.6});t.blob([0,.52,z+.38],.055,.03,.035,K);eyes(t,.42,z+.48,'#ffd21f');fangs(t,.46,z+.29);M(s=>{t.blob([s*.3,.12,z+.67],.11,.05,.12,fur,{e:2});t.blob([s*.3,.17,z+.66],.055,.02,.065,muz,{e:2})})};
// col: 주색/보조/셋째, sh: 어깨 모양, wp: 무기, head: 투구 장식
const T={
 kr:{col:[W,K,'#1d4fa8'],sh:'fur',wp:'paddle',head(t,z){beast(t,z,W,'#e8e2d8');for(const x of[-.13,0,.13])t.tube([x,.47,z+.55],[x*1.5,.32,z+.72],.042,.012,K);M(s=>{for(const d of[0,.14,.28])path(t,[[s*.5,-.05,z+.44-d],[s*.49,.2,z+.36-d],[s*.27,.45,z+.4-d]],.042,K,.008)})}},
 jp:{col:['#22232a',G,'#a5121f'],sh:'lame',wp:'katana',head(t,z){for(let i=0;i<3;i++)t.loft([0,-.07-i*.04,z+.17-i*.11],[0,-.07-i*.04,z+.21-i*.11],[[0,.53+i*.07,.44+i*.05],[1,.5+i*.07,.42+i*.05]],i%2?G:'#22232a',{n:24,e:2.6});M(s=>path(t,[[s*.06,.39,z+.45],[s*.3,.4,z+.7],[s*.4,.33,z+1.05]],.045,G));t.blob([0,.41,z+.45],.09,.04,.09,'#a5121f',{e:2});t.blob([0,.39,z-.2],.27,.08,.11,K,{e:3})}},
 cn:{col:['#b3151d',G,'#11806a'],sh:'scale',wp:'mace',head(t,z){beast(t,z,'#b3151d',G);t.blob([0,.55,z+.37],.2,.17,.075,'#b3151d',{e:3});fangs(t,.68,z+.33);M(s=>{t.blob([s*.07,.71,z+.42],.035,.03,.035,G);t.blob([s*.15,.43,z+.57],.11,.05,.04,'#11806a')});M(s=>{path(t,[[s*.2,.1,z+.65],[s*.38,-.05,z+.95],[s*.32,-.2,z+1.15]],.06,G);path(t,[[s*.14,.5,z+.36],[s*.42,.52,z+.42],[s*.62,.4,z+.66]],.022,G)});for(let i=0;i<7;i++)t.tube([0,.14-i*.1,z+.66-i*i*.008],[0,.06-i*.12,z+.92-i*i*.012],.07,.006,i%2?G:'#ff7a1a')}},
 us:{col:['#17306b',W,'#d32f3c'],sh:'plate',wp:'baton',head(t,z){for(const[x,c]of[[-.13,'#d32f3c'],[0,W],[.13,'#d32f3c']])path(t,[[x,.39,z+.33],[x,.24,z+.62],[x,-.04,z+.68],[x,-.32,z+.55]],.05,c,.05);M(s=>{for(let i=0;i<5;i++){const a=i*1.2566;t.tube([s*.47,0,z+.22],[s*.49,Math.sin(a)*.17,z+.22+Math.cos(a)*.17],.055,.003,W)}})}},
 en:{col:['#a5121f',G,W],sh:'crown',wp:'sword',head(t,z){for(let i=0;i<14;i++){const r=i*.449;t.tube([Math.sin(r)*.18,.05,z+1.02+Math.cos(r)*.18],[Math.sin(r)*.45,0,z+1.02+Math.cos(r)*.42],.1,.01,'#c9952a')}t.blob([0,.1,z+1.02],.27,.2,.27,G);t.blob([0,.29,z+.95],.13,.08,.09,'#f6d98a');eyes(t,.29,z+1.09,K,.09);t.blob([0,.37,z+.99],.055,.03,.04,WOOD);path(t,[[0,-.14,z+.75],[0,-.36,z+.9],[0,-.3,z+1.1]],.035,G,.07);M(s=>t.tube([s*.3,.3,z+.45],[s*.34,.3,z+.66],.045,.004,G))}},
 de:{col:['#4a4f58',K,S],sh:'block',wp:'hammer',head(t,z){t.blob([0,.34,z-.17],.34,.14,.13,'#4a4f58',{e:5});for(const x of[-.15,-.05,.05,.15])t.tube([x,.48,z-.11],[x,.48,z-.24],.018,.018,K);t.blob([0,.38,z+.4],.14,.04,.12,G,{e:3});t.blob([0,.43,z+.4],.035,.02,.08,K);M(s=>{t.tube([0,.43,z+.42],[s*.11,.42,z+.48],.03,.008,K);t.tube([s*.45,0,z+.05],[s*.6,0,z+.05],.13,.11,S);t.blob([s*.26,.3,z+.56],.035,.035,.035,S)});t.tube([0,-.02,z+.6],[0,-.02,z+.82],.09,.05,S)}},
 au:{col:['#7a4f26','#ffcd00','#1f5c3a'],sh:'fur',wp:'boomerang',head(t,z){beast(t,z,'#b57a45','#e8c9a0');M(s=>{t.blob([s*.25,0,z+.92],.085,.05,.3,'#b57a45',{e:2});t.blob([s*.25,.045,z+.92],.04,.02,.22,'#e8a890',{e:2})})}},
 es:{col:['#7d0f18',G,K],sh:'crown',wp:'sword',head(t,z){beast(t,z,'#26211f','#6b5a52');M(s=>path(t,[[s*.34,.12,z+.55],[s*.68,.14,z+.62],[s*.74,.2,z+.98]],.085,'#f1e6cc'));t.tube([-.07,.53,z+.3],[.07,.53,z+.3],.03,.03,G)}},
 it:{col:['#b8862b','#c4141f',W],sh:'lame',wp:'sword',head(t,z){for(let i=0;i<13;i++){const a=(i-6)*.19,y=Math.sin(a)*.42,h=z+.55+Math.cos(a)*.1;t.tube([0,y,h],[0,y*1.3,h+.36],.07,.025,'#c4141f')}M(s=>t.blob([s*.42,.2,z-.08],.05,.12,.2,'#b8862b',{e:3}));t.blob([0,.39,z+.33],.3,.035,.04,G,{e:4})}},
 nl:{col:['#e8731a',W,'#21468b'],sh:'fur',wp:'paddle',head(t,z){for(let i=0;i<18;i++){const a=i*.349,x=Math.sin(a),v=Math.cos(a);t.tube([x*.34,.18,z+.3+v*.34],[x*.68,.02,z+.3+v*.62],.11,.008,i%2?'#e8731a':'#b4500c')}beast(t,z,'#f0a44a','#f7dcb4')}},
 pt:{col:['#14532d','#d9ad4a','#a5121f'],sh:'plate',wp:'anchor',head(t,z){t.blob([0,0,z+.72],.22,.48,.15,WOOD,{e:3});for(const[y,h]of[[-.16,.52],[.14,.7]]){t.tube([0,y,z+.75],[0,y,z+.82+h],.022,.018,WOOD);t.blob([0,y+.04,z+.8+h*.55],.4,.035,h*.4,W,{e:4});t.blob([0,y+.075,z+.8+h*.55],.07,.012,h*.34,'#a5121f');t.blob([0,y+.075,z+.8+h*.55],.29,.012,.065,'#a5121f')}}},
 br:{col:['#128a3e','#ffd21f','#1d6fd6'],sh:'feather',wp:'paddle',head(t,z){const c=['#128a3e','#ffd21f','#1d6fd6'];for(let i=0;i<11;i++){const a=(i-5)*.25,x=Math.sin(a),v=Math.cos(a);t.tube([x*.35,-.08,z+.45+v*.15],[x*.95,-.2,z+.55+v*.7],.1,.012,c[i%3])}t.blob([0,.3,z+.47],.17,.13,.14,K);path(t,[[0,.42,z+.47],[0,.66,z+.5],[0,.76,z+.32]],.1,'#ff9a1f');eyes(t,.42,z+.53,W,.1)}},
 tr:{col:['#a3151d',W,G],sh:'crown',wp:'scimitar',head(t,z){t.loft([0,-.02,z+.55],[0,-.02,z+.98],[[0,.34,.3],[.55,.25,.23],[1,.02,.02]],S,{n:20,e:2});for(const h of[.25,.36])t.loft([0,-.02,z+h],[0,-.02,z+h+.1],[[0,.49,.42],[1,.47,.4]],h>.3?'#a3151d':W,{n:24,e:2.6});t.tube([0,-.02,z+.95],[0,-.02,z+1.18],.02,.02,G);path(t,[[0,.4,z+.4],[0,.4,z+.75],[.14,.3,z+1]],.045,'#a3151d')}},
 sa:{col:['#0f5c38','#e8c36a',W],sh:'feather',wp:'scimitar',head(t,z){t.blob([0,.26,z+.52],.2,.2,.19,'#8a6136',{e:2});path(t,[[0,.42,z+.52],[0,.58,z+.48],[0,.57,z+.34]],.075,'#e8c36a');eyes(t,.43,z+.58,'#ffd21f');M(s=>{for(let i=0;i<4;i++)path(t,[[s*.4,-.02-i*.06,z+.38-i*.04],[s*(.78-i*.03),-.14-i*.08,z+.62-i*.08],[s*(.9-i*.05),-.24-i*.09,z+.98-i*.16]],.07,i%2?W:'#8a6136')})}}
};
const weapon=(t,d)=>{const[c,a]=d.col,p=[.6,.09,.9],q=[.74,.15,.45],at=k=>p.map((v,i)=>v+(q[i]-v)*k);
 t.tube(p,at(.3),.035,.035,K);
 ({paddle:()=>{t.tube(at(.25),q,.045,.09,WOOD);t.tube(at(.55),at(.66),.085,.09,a)},
 katana:()=>{t.tube(at(.27),at(.33),.09,.09,G);path(t,[at(.3),at(.8),[.84,.17,.29]],.032,'#e8edf3')},
 sword:()=>{t.tube([.53,.09,.82],[.79,.13,.89],.032,.032,G);t.tube(at(.28),q,.055,.012,'#dfe5ec')},
 scimitar:()=>{path(t,[at(.27),at(.65),at(.92),[.9,.19,.5]],.055,'#dfe5ec');t.tube(at(.24),at(.3),.09,.09,G)},
 mace:()=>{t.tube(at(.2),q,.03,.03,G);t.blob(q,.12,.12,.12,c,{e:2});for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]])t.tube(q,[q[0]+x*.18,q[1],q[2]+z*.18],.045,.003,G)},
 hammer:()=>{t.tube(at(.2),q,.035,.035,S);t.blob(q,.17,.11,.1,'#4a4f58',{e:6});t.blob(q,.04,.12,.105,K)},
 baton:()=>{t.tube(at(.25),q,.06,.06,K);for(const k of[.45,.7])t.tube(at(k),at(k+.07),.07,.07,'#4fd8ff')},
 boomerang:()=>path(t,[[.62,.1,.82],[.72,.15,.48],[.98,.18,.6]],.06,WOOD,.025),
 anchor:()=>{t.tube(at(.2),q,.03,.03,d.col[1]);path(t,[[.6,.13,.6],q,[.9,.17,.56]],.045,d.col[1])}})[d.wp]()};
const shoulder=(t,s,d)=>{const[c,a,b]=d.col,x=s*.44;
 if(d.sh==='lame')for(let i=0;i<4;i++){const u=s*(.39+i*.05),z=1.5-i*.085;t.blob([u,0,z],.14,.24,.033,c,{e:5});t.blob([u,0,z-.033],.142,.242,.01,a,{e:5})}
 else if(d.sh==='block'){t.blob([x,0,1.47],.21,.25,.12,c,{e:7});t.blob([x+s*.07,0,1.37],.17,.23,.05,b,{e:7});for(const y of[-.14,.14])t.blob([x,y,1.6],.035,.035,.035,S)}
 else{t.blob([x,0,1.45],.19,.23,.11,c,{e:2.6});t.blob([x,0,1.39],.2,.24,.022,a,{e:2.6});
  if(d.sh==='fur')for(let i=0;i<7;i++){const y=-.21+i*.07;t.tube([x+s*.08,y,1.48],[x+s*.27,y*1.15,1.37],.055,.004,i%2?c:W)}
  if(d.sh==='scale')for(let i=0;i<4;i++)t.tube([x+s*.04,-.15+i*.1,1.52],[x+s*.22,-.17+i*.11,1.7],.055,.004,a);
  if(d.sh==='plate'){t.blob([x,0,1.57],.1,.21,.02,b,{e:4});t.blob([x+s*.05,.23,1.45],.05,.02,.05,a)}
  if(d.sh==='crown'){t.blob([x,.05,1.57],.085,.085,.07,a,{e:2});t.tube([x,.05,1.6],[x+s*.05,.05,1.75],.035,.003,a)}
  if(d.sh==='feather')for(let i=0;i<5;i++)t.tube([x,-.16+i*.08,1.49],[x+s*(.3+(i%2)*.06),-.2+i*.1,1.56-i*.02],.05,.004,[c,a,b][i%3])}};
const PART={
 head(t,d){const z=t.HZ,[c,a]=d.col;t.at_('head','head');dome(t,c,.66);t.loft([0,-.02,z+.19],[0,-.02,z+.26],[[0,.485,.415],[1,.475,.405]],a,{n:24,e:3.4});
  M(s=>{t.blob([s*.455,0,z-.02],.07,.18,.23,c);path(t,[[s*.45,.14,z-.05],[s*.31,.47,z-.1],[0,.51,z-.1]],.03,S,.03);path(t,[[s*.44,.1,z-.21],[s*.28,.45,z-.23],[0,.49,z-.23]],.03,S,.03);t.tube([s*.19,.49,z-.09],[s*.18,.47,z-.23],.026,.026,S)});d.head(t,z)},
 top(t,d){const[c,a,b]=d.col;M(s=>{t.at_('ua'+s,'top');shoulder(t,s,d)});t.at_('torso','top');t.loft([0,.17,1.05],[0,.17,1.37],[[0,.15,.045],[.7,.25,.065],[1,.18,.045]],c,{n:14,e:4});t.blob([0,.245,1.21],.085,.03,.085,a,{e:2});t.blob([0,.27,1.21],.045,.02,.045,b,{e:2});t.loft([0,0,1.02],[0,0,1.08],[[0,.27,.2],[1,.27,.2]],a,{n:18,e:3})},
 claw(t,d){const[c,a]=d.col;t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.14,.12,c);for(const[p,q]of[[[.464,.004,.995],[.474,.007,.97]],[[.527,.024,.83],[.537,.027,.807]]])t.tube(p,q,.152,.146,a);weapon(t,d)},
 bottom(t,d){const[c,a]=d.col;M(s=>{const x=s*.17;t.at_('sk'+s,'bottom');t.loft([x,.085,.16],[x,.09,.46],[[0,.065,.04],[.8,.105,.065],[1,.085,.05]],c,{n:10,e:3});t.blob([x,.12,.52],.115,.085,.105,a,{e:2.4});t.blob([x,.2,.52],.04,.03,.04,c,{e:2});t.tube([x,0,.2],[x,0,.24],.12,.12,a)})},
 shoe(t,d){const[c,a]=d.col;M(s=>{const x=s*.17;t.at_('ft'+s,'shoe');t.blob([x,.07,.1],.14,.22,.095,c,{e:3.5});t.blob([x,.07,.03],.15,.235,.03,a,{e:3.5});t.tube([x,0,.14],[x,0,.34],.122,.115,c);
  if(d.sh==='fur')for(let i=0;i<8;i++){const r=i*.785,u=Math.sin(r),v=Math.cos(r);t.blob([x+u*.11,v*.11,.34],.05,.05,.04,W,{e:2})}else t.tube([x,0,.32],[x,0,.37],.135,.135,a);
  t.blob([x,.25,.11],.075,.06,.055,a,{e:2})})}};
for(const r of EQ.shop){const d=T[r[5]];if(d&&PART[r[0]]){GEAR_SHAPES[r[4]]=t=>PART[r[0]](t,d);r[3]=d.col[0]}}
const m=model;model=(e,q)=>{const a=m(e,q),h=a.chibi?.gear?.head;if(h&&EQ.shop[h.shop]?.[5])a.chibi.style='bald';return a};
})();
;
// ===== achieve-view =====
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
// 전술 장비: 저장된 상점 번호가 밀리지 않게 맨 끝에 추가
EQ.shop.push(['head','와이드뷰 헤드기어',600,'#0f5c6e'],['top','라인 리더 숄더 가드',650,'#5a2d82'],['bottom','포지셔닝 니 가드',550,'#14532d'],['claw','플레이메이커 건틀릿',650,'#1e40af'],['claw','골 헌터 건틀릿',700,'#991b1b'],['shoe','공간 침투 부츠',700,'#f5b301'],['shoe','커버 수비 부츠',600,'#334155']);
