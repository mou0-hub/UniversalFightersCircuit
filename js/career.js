// ===== career-ui =====
// 커리어 화면과 터치 패드. 화면 추가는 VIEW에 함수 하나를 넣는다
const OPT={left:false,size:64,text:15,calm:false,contrast:false,buzz:true,pro:false};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('jaeking-opt')))}catch{}
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const esc=s=>String(s).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const root=el('<div id="career"><main></main><nav></nav></div>'),pad=el('<div id="pad" hidden></div>');document.body.append(root,pad);
const main=root.firstChild,nav=root.lastChild,buzz=(n=12)=>OPT.buzz&&navigator.vibrate?.(n);
let tab='home',draft=null,pick=null;
const mine=()=>C.players.find(q=>q.pid===C.me);
function applyOpt(){const s=document.body.style;s.setProperty('--btn',OPT.size+'px');s.setProperty('--fs',OPT.text+'px');for(const k of['left','calm','contrast'])document.body.classList.toggle(k,OPT[k]);try{localStorage.setItem('jaeking-opt',JSON.stringify(OPT))}catch{}}
// 버튼: 누름 진동 + 처리 후 다시 그림
function B(text,fn,cls=''){const b=el(`<button class="${cls}">${text}</button>`);if(cls.split(' ').includes('on'))b.setAttribute('aria-current','true');b.onclick=()=>{buzz();fn();if(!root.hidden)render()};return b}
const card=(title,html='')=>{const c=el(`<section><h3>${title}</h3>${html}</section>`);main.append(c);return c};
const dock=()=>{const d=el('<div class="dock"></div>');main.append(d);return d};
function dropdown(to,label,list,now,set){const l=el(`<label>${label}<select>${list.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`),s=l.lastChild;s.value=now;s.onchange=()=>{set(s.value);render()};to.append(l)}
function range(to,label,min,max,now,set){const l=el(`<label>${label} <b>${now}</b><input type="range" min="${min}" max="${max}" value="${now}"></label>`);l.lastChild.oninput=e=>{l.querySelector('b').textContent=e.target.value;set(+e.target.value)};to.append(l)}
const bars=s=>Object.keys(stat).map(n=>`<p class="bar">${n}<i style="--v:${s[n]}%"></i><b>${s[n]}</b></p>`).join('');

const freshDraft=()=>({name:'',age:18,nation:CD.nations[0],pos:0,tend:'스트라이커',ht:178,wt:74,g:'short',club:0,stat:{}});
function start(d){newCareer({mode:'career',club:+d.club,player:{...d,name:d.name.trim()||'신인',pos:+d.pos,age:+d.age}});C.form='1-2-1';save();tab='home'}
const VIEW={
 create(){
  const d=draft??=freshDraft();banner('쟤킹','나만의 선수로 리그를 시작하세요');const c=card('새 선수');
  const n=el(`<label>이름<input maxlength="10" value="${esc(d.name)}" placeholder="신인"></label>`);n.lastChild.oninput=e=>d.name=e.target.value;c.append(n);
  dropdown(c,'국적',CD.nations.map(v=>[v,v]),d.nation,v=>d.nation=v);
  range(c,'나이',17,30,d.age,v=>d.age=v);range(c,'키',160,200,d.ht,v=>d.ht=v);range(c,'몸무게',55,110,d.wt,v=>d.wt=v);
  dropdown(c,'선호 포지션',CD.pos.map((v,i)=>[i,v]),d.pos,v=>d.pos=v);
  dropdown(c,'성향',Object.keys(TEND).map(v=>[v,v]),d.tend,v=>d.tend=v);
  dropdown(c,'리그',Object.entries(LEAGUES).filter(([,v])=>v.start).map(([k,v])=>[k,`${v.name} (AI ${v.ovr})`]),pickedLeague,v=>{pickLeague(v);render()});
  dropdown(c,'입단 구단',CD.clubs.map((v,i)=>[i,v]),d.club,v=>d.club=v);
  const s=card('세부 스탯'),left=el('<p class="sticky"></p>'),go=B('커리어 시작',()=>start(d),'hot');s.append(left);
  const check=()=>{const r=checkBuild(d.stat);left.textContent=r.ok?`남은 점수 ${r.left}`:'⚠ '+r.why;go.disabled=!r.ok};
  for(const k in stat)range(s,k,CD.create.min,CD.create.max,d.stat[k]??CD.create.base,v=>{d.stat[k]=v;check()});
  dock().append(B('바로 시작',()=>start(freshDraft())),go);check()},
 home(){
  const q=mine(),m=nextMatch(),c=C.clubs[C.my];
  banner(`${c.name}`,`${C.season}시즌 ${C.round+1}라운드`);
  main.append(el(`<div class="chips"><span>♥ 팬 <b>${Math.round(c.fans)}</b></span><span>★ 인기 <b>${Math.round(q.pop)}</b></span><span>◆ 지갑 <b>${C.wallet??0}</b></span><span>✦ 별가루 <b>${C.dust??0}</b></span></div>`));
  if(C.offers.length){const o=card('계약 제안');for(const f of C.offers)o.append(B(`${C.clubs[f.club].name}<small>주급 ${f.wage}, ${f.years}년</small>`,()=>acceptOffer(f.club)));return}
  if(C.pending.length){const e=CD.events.find(e=>e.id===C.pending[0]),o=card(e.text);e.pick.forEach(([t],i)=>o.append(B(t,()=>choose(i))));return}
  const starter=lineup(C.my).field.some(p=>p.pid===C.me),opp=C.clubs[m.h===C.my?m.a:m.h];
  card(rivalClub()===opp?'⚔ 라이벌전':'다음 경기',`<div class="vs"><b>${c.name}</b><i>VS</i><b>${opp.name}</b></div><p>${m.h===C.my?'홈 경기':'원정 경기'}, ${starter?'● 선발 출전':'○ 벤치 (후반 교체 출전)'}</p>`);
  const table=standings().map((r,i)=>`<tr class="${r.id===C.my?'me':''}"><td>${i+1}<td>${C.clubs[r.id].name}<td>${r.w}-${r.d}-${r.l}<td>${r.pts}`).join('');
  card('순위',`<table>${table}</table>`).className='table';main.querySelector('section').className='match';
  if(OPT.pro){const r=rivalPlayer();card('라이벌과 소식',`<p>${esc(r.name)} (${C.clubs[r.club].name}) ${ovr(r)}</p>`+C.news.slice(0,5).map(n=>`<p>${esc(n.t)}</p>`).join(''))}
  const d=dock();d.append(B('모의 진행',()=>playRound()));d.append(B(starter?'▶ 직접 뛰기':'▶ 교체로 뛰기',play,'hot'))},
 me(){const q=mine();main.append(playerCard(q,'hero'));
  tabs([['개요',()=>card('능력 균형',radar(gstat(q))+`<p>${q.apps}경기 ${q.goals}골, 체력 ${q.fit}, 사기 ${Math.round(q.morale)}</p>`)],
   ['능력치',()=>card('세부 능력치',bars(q.stat))],
   ['훈련',()=>{const t=card('훈련 방향'),g=el('<div class="grid"></div>');for(const v of Object.keys(CD.focus))g.append(B(v,()=>{C.focus=v;save()},C.focus===v?'on':''));t.append(g)}]])},
 squad(){const q=mine(),L=lineup(C.my),order=slots(L),f=FORM[C.form??='1-2-1'],seg=el('<div class="seg"></div>');
  for(const v of Object.keys(FORM))seg.append(B(v,()=>{C.form=v;save()},C.form===v?'on':''));main.append(seg);
  const field=el('<div class="pitch"></div>');order.forEach((p,i)=>{const n=playerCard(p,'mini');n.style.left=50+f[i][0]*68+'%';n.style.top=50+f[i][1]*58+'%';drag(n,p,i,()=>info(p));field.append(n)});main.append(field);
  const bench=card('대기 선수 (끌어서 교체)'),row=el('<div class="bench"></div>');bench.append(row);
  for(const p of squad(C.my).filter(p=>!order.includes(p)&&!p.gk)){const n=playerCard(p,'mini');drag(n,p,-1,()=>info(p));row.append(n)}
  bench.append(B(`키퍼 ${esc(L.gk.name)} ${tovr(L.gk)}`,()=>info(L.gk)))},
 gear(){const q=mine(),k=q.kit??={shoe:'base',own:['base']};k.shirt??='#d23b45';k.stick??='#ffb000';k.pants??='#24505e';k.hair??='#4a2f1d';
  const doll=el(`<div class="doll">${avatar(q,k)}</div>`);
  for(const[id,t,pos]of[['hair','머리','l1'],['stick','채','r1'],['hand','장갑 손','r2'],['shoe','신발','r3']])doll.append(B(`${ICON[id]}<small>${t}</small>`,()=>{slot=id},`slot ${pos}${slot===id?' on':''}`));
  doll.dataset.drop='doll';main.append(doll);
  const s=card({hair:'머리 색',shirt:'상의 색',pants:'하의 색',stick:'채',hand:'장갑 손',shoe:'신발 (끌어서 장착)'}[slot]),g=el('<div class="grid"></div>');s.append(g);
  if(slot==='shoe')for(const i of CD.gear){const has=k.own.includes(i.id),wear=()=>has?wearNow():ask(`${i.name} 구매 ◆ ${i.price}`,wearNow),wearNow=()=>{if(!has){if((C.wallet??0)<i.price)return;C.wallet-=i.price;k.own.push(i.id)}k.shoe=i.id;save();buzz(30)};
    const n=el(`<div class="item${k.shoe===i.id?' on':''}">${ICON.shoe}<b>${i.name}</b><small>${Object.entries(i.mod).map(([n,v])=>n+'+'+v).join(' ')||'기본'}</small><small>${k.shoe===i.id?'✔ 장착 중':has?'보유':buying===i.id?'⚠ 한 번 더 눌러 구매':'◆ '+i.price}</small></div>`);drag(n,i.id,'item',()=>{wear();render()},wear);g.append(n)}
  else if(slot==='hand')for(const[v,t]of[[-1,'오른손'],[1,'왼손']])g.append(B(t,()=>{q.hd=v;save()},(q.hd??-1)===v?'on':''));
  else{if(slot==='stick'){for(const v of Object.keys(CLAWS))g.append(B(`${v}: ${BATS[v].desc}`,()=>{q.claw=v;save()},q.claw===v?'on':''))}
   for(const col of['#ff3d81','#ffd400','#38e1ff','#7c5cff','#2ee57a','#d23b45','#24505e','#4a2f1d','#f4f7fb','#15151c']){const b=B(k[slot]===col?'✔':'',()=>{k[slot]=col;save()},'dot');b.style.background=col;b.setAttribute('aria-label','색 '+col);g.append(b)}}},
 opt(){const c=card('조작·접근성');for(const[k,t]of[['left','왼손 배치'],['calm','움직임 줄이기'],['contrast','고대비'],['buzz','진동'],['pro','고급 정보 표시']])c.append(B(`${t}: ${OPT[k]?'✔ 켬':'✕ 끔'}`,()=>{OPT[k]=!OPT[k];applyOpt()}));
  range(c,'버튼 크기',52,80,OPT.size,v=>{OPT.size=v;applyOpt()});range(c,'글자 크기',13,21,OPT.text,v=>{OPT.text=v;applyOpt()});
  const d=card('위험 구역');d.append(B('새 커리어 (저장 덮어씀)',()=>{if(wipe){C=null;draft=null;wipe=false}else wipe=true},'danger'));if(wipe)d.append(el('<p>⚠ 한 번 더 누르면 새로 만듭니다</p>'))}
};
let wipe=false,buying=null,slot='shoe',tabIx=0;
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON={home:svg('M3 11 12 3l9 8v10h-6v-6H9v6H3z'),me:svg('M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 10c1-10 17-10 18 0z'),squad:svg('M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z'),gear:svg('m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'),opt:svg('M3 5h18v3H3zm0 6h18v3H3zm0 6h18v3H3z'),
 hair:svg('M4 12C4 0 20 0 20 12l-4-4H8z'),shirt:svg('M8 3 2 7l3 5 2-1v10h10V11l2 1 3-5-6-4-4 3z'),pants:svg('M6 3h12l1 18h-5l-2-11-2 11H5z'),stick:svg('M17 2l4 3-10 15-7 2 1-5 5 1z'),hand:svg('M6 11V5h3v6V3h3v8V4h3v8l4-2 1 3-7 9H8z'),shoe:svg('M2 9h7l3 4 9 3v4H2z')};
function banner(title,tabIx){if(typeof showTourney==='function')setTimeout(()=>{showTourney();homeExtras()});main.append(el(`<header class="banner"><div><h2>${title}</h2><p>${tabIx}</p></div></header>`))}
const playerCard=(p,cls)=>Object.assign(el(`<div class="pc ${cls}${p.pid===C.me?' mine':''}"><b>${tovr(p)}</b><em>${p.gk?'키퍼':p.pid===C.me?'★ 나':p.tend}</em><span>${NAMES[p.nat]?.[0]??''} ${esc(p.name)}</span>${cls==='hero'?`<small>${p.nation??'대한민국'}, ${p.age}세, ${CD.pos[p.pos??0]}<br>${p.ht}cm ${p.wt}kg, ${p.tend}</small>`:''}</div>`),{pid:p.pid});
function radar(s){const G={공격:CD.focus.공격,패스:['짧은패스','긴패스'],드리블:['터치','민첩','밸런스'],수비:['태클','슬라이딩','블로킹'],속도:['속도','가속도'],판단:['판단','반응속도','적극성','위치선정','시야']},e=Object.entries(G),at=(i,r)=>[100+Math.sin(i*Math.PI/3)*r,100-Math.cos(i*Math.PI/3)*r],vals=e.map(([,k])=>Math.round(k.reduce((a,n)=>a+s[n],0)/k.length));
 const poly=f=>e.map((_,i)=>at(i,f(i)).join(',')).join(' ');
 return`<svg class="radar" viewBox="-20 -5 240 210"><polygon points="${poly(()=>75)}"/><polygon class="v" points="${poly(i=>vals[i]*.75)}"/>${e.map(([n],i)=>{const[x,y]=at(i,92);return`<text x="${x}" y="${y}">${n} ${vals[i]}</text>`}).join('')}</svg>`}
// 블록형 3D 캐릭터: 면마다 밝기를 달리해 입체감
function avatar(q,k){const box=(x,y,w,h,c,d=10)=>`<path fill="${c}" d="M${x} ${y}h${w}v${h}h${-w}z"/><path fill="${c}" style="filter:brightness(1.35)" d="M${x} ${y}l${d} ${-d}h${w}l${-d} ${d}z"/><path fill="${c}" style="filter:brightness(.6)" d="M${x+w} ${y}l${d} ${-d}v${h}l${-d} ${d}z"/>`,skin='#e8b48c',shoe={base:'#1b1b22',sprint:'#ff3d81',grip:'#2ee57a',power:'#ffd400'}[k.shoe]??'#1b1b22',right=(q.hd??-1)<0;
 return`<svg class="avatar" viewBox="0 0 200 250"><ellipse cx="102" cy="232" rx="60" ry="10" fill="#0006"/>${box(72,160,24,58,k.pants)}${box(106,160,24,58,k.pants)}${box(66,214,32,16,shoe)}${box(104,214,32,16,shoe)}${box(48,96,20,62,k.shirt)}${box(70,94,62,68,k.shirt)}${box(134,96,20,62,k.shirt)}${box(68,32,64,56,skin,12)}${box(68,32,64,18,k.hair,12)}<path fill="#222" d="M82 60h9v9h-9zm28 0h9v9h-9z"/><g transform="${right?'':'translate(204 0) scale(-1 1)'}">${box(47,152,22,18,'#333')}<path stroke="${k.stick}" stroke-width="9" stroke-linecap="round" d="M55 168 ${q.g==='long'?'8 228':'28 205'}"/></g></svg>`}
function tabs(list){const seg=el('<div class="seg"></div>');list.forEach(([t],i)=>seg.append(B(t,()=>tabIx=i,i===tabIx?'on':'')));main.append(seg);list[tabIx][1]()}
function info(p){const m=el(`<div class="sheet"><section><h3>${esc(p.name)} ${tovr(p)}</h3><p>${p.age}세, ${p.tend}</p>${radar(gstat(p))}<button>닫기</button></section></div>`);m.onclick=e=>{if(e.target===m||e.target.tagName==='BUTTON')m.remove()};root.append(m)}
// 끌어 놓기: 8px 미만 이동은 탭
function drag(n,what,from,tap,drop=tap){n.classList.add('drag');let at,ghost;const end=()=>{ghost?.remove();ghost=at=null};
 n.onpointerdown=e=>{at=[e.clientX,e.clientY];n.setPointerCapture(e.pointerId)};
 n.onpointermove=e=>{if(!at)return;if(!ghost){if(Math.hypot(e.clientX-at[0],e.clientY-at[1])<8)return;ghost=n.cloneNode(true);ghost.classList.add('ghost');root.append(ghost);buzz()}ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'};
 n.onpointercancel=end;
 n.onpointerup=e=>{if(!at)return;const moved=ghost;end();if(!moved)return tap();const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop],.pc');if(!to)return;if(from==='item'){if(to.dataset.drop){drop();render()}}else if(to.pid)move(what,from,to.pid)}}
// 선수 a를 선수 pid 자리로: 선발끼리는 맞바꾸고, 벤치와는 교체
function move(a,from,pid){const order=slots(lineup(C.my)),j=order.findIndex(p=>p.pid===pid),b=squad(C.my).find(p=>p.pid===pid);
 if(a===b||!b||b.gk)return;const i=order.indexOf(a);
 if(i<0&&j<0)return;if((i<0&&b.pid===C.me)||(j<0&&a.pid===C.me))return info({...mine(),name:'선발 여부는 감독이 정합니다'});
 if(j>=0)order[j]=a;if(i>=0)order[i]=b;
 const me=order.findIndex(p=>p.pid===C.me);if(me>=0)mine().pos=me;C.lineup=order.map(p=>p.pid);save();buzz(30);render()}
// 구매는 두 번 눌러 확정

// 포메이션 자리 순서로 선발 정렬: 내 선수는 선호 포지션
function slots(L){const at=p=>{const i=C.lineup?.indexOf(p.pid)??-1;return i<0?9:i},a=[...L.field].sort((x,y)=>at(x)-at(y)),i=a.findIndex(p=>p.pid===C.me);if(i>=0){const[m]=a.splice(i,1);a.splice(m.pos??0,0,m)}return a}
function drawCareer(){
 const has=C&&C.mode==='career',v=has?tab:'create',y=main.dataset.v===v?main.scrollTop:0;main.innerHTML='';main.dataset.v=v;VIEW[v]();main.scrollTop=y;
 nav.innerHTML='';if(has)for(const[k,t]of[['home','⌂ 홈'],['me','◉ 선수'],['squad','▦ 스쿼드'],['gear','✦ 장비'],['opt','⚙ 설정']])nav.append(B(ICON[k]+'<small>'+t.slice(2)+'</small>',()=>{tab=k;wipe=false;tabIx=0},k===tab?'on':''))}
function openCareer(){paused=true;root.hidden=false;pad.hidden=true;render()}
function play(){if(!playCareerMatch())return;document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});root.hidden=true;pad.hidden=false}
// 터치 패드: 키 입력을 그대로 흉내. 공 소유에 따라 이름이 바뀐다
const PAD=[['d','슛','태클'],['s','패스','—'],['w','스루','—'],['a','롱패스','슬라이딩'],['f','개인기','—'],['e','달리기','달리기'],['c','몸싸움','게다리'],['space','—','강태클'],['v','돌진','돌진'],['b','바디블록','바디블록'],['g','바디태클','바디태클'],['r','띄우기','띄우기']];
const send=(k,down)=>(down?onkeydown:onkeyup)({code:k.length>1?'Space':'Key'+k.toUpperCase(),preventDefault(){},repeat:false});
const keyBtns=PAD.map(([k])=>{const b=el('<button></button>');b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);buzz();send(k,true)};b.onpointerup=b.onpointercancel=()=>send(k,false);pad.append(b);return b});
setInterval(()=>{if(pad.hidden)return;pad.classList.toggle('dim',paused);const o=owner(),def=o&&o.team<0;PAD.forEach(([,a,d],i)=>{const t=def?d:a;if(keyBtns[i].textContent!==t)keyBtns[i].textContent=t;keyBtns[i].hidden=t==='—'})},150);
document.body.classList.add('career-on');applyOpt();
;
// ===== screen =====
// 화면 그리기는 여기 한 곳에서만 합니다. 다른 파일은 render를 덮어쓰지 말고 renderStep으로 단계를 등록하세요
// 순서: before는 아래 목록의 뒤에서 앞으로 → 기본 화면(drawBase) → after는 앞에서 뒤로
const RENDER_STEPS=['manager-plus','equip','fm','mgr-ux','stove','report','season-loop','backup','look','theme','shop','gear-ux','gen','flow','p2','deco'];
const renderHooks={};
let drawBase=drawCareer; // modes.js가 첫 화면·감독 화면까지 그리는 함수로 바꿉니다
// before가 돌려준 값은 같은 단계의 after가 받습니다(스크롤 위치 등)
function renderStep(name,after,before){
 if(!RENDER_STEPS.includes(name))throw new Error(`RENDER_STEPS에 없는 단계: ${name}`);
 renderHooks[name]={after,before}}
// 그리는 도중에 render()가 다시 불리면 화면이 두 번 쌓인다. 지금 그리기를 끝낸 뒤 한 번 더 그린다
let drawing=false,again=false;
function render(){
 if(drawing){again=true;return}
 drawing=true;
 try{let n=0;do{again=false;drawOnce()}while(again&&++n<3)}finally{drawing=false;again=false}}
function drawOnce(){
 const steps=RENDER_STEPS.filter(n=>renderHooks[n]),kept={};
 for(const n of[...steps].reverse())kept[n]=renderHooks[n].before?.();
 drawBase();
 for(const n of steps)renderHooks[n].after(kept[n])}
;
// ===== mode-data =====
// 감독 모드 데이터. 항목을 추가하면 자동 적용
// 전술·포메이션: [내 득점 확률 배수, 상대 득점 확률 배수]
CD.tacticSim={수비:[.85,.82],균형:[1,1],공격:[1.18,1.15]};
CD.formSim={'1-2-1':[1,1],'2-2':[1.02,1.01],'3-1(수비)':[.9,.88],'1-3(공격)':[1.12,1.12]};
// 컵: 라운드 번호(0부터)와 우승·진출 상금
CD.cup={rounds:{3:'8강',7:'4강',11:'결승'},win:400,champion:2500};
// 시설: info(lv)는 적용 효과 문구, week는 매 라운드 실행
const facLv=id=>C?.fac?.[id]??0;
const youthBoost=q=>q.age<=19&&q.club===C.my?1+facLv('academy')*.06:1;
const homeStadiumLv=()=>C?.mode==='manager'&&C.schedule?.[C.round]?.some(m=>m.h===C.my)?facLv('stadium'):0;
CD.facility=[
 {id:'stadium',name:'경기장',icon:'🏟',max:10,cost:1500,final:'홈 어드밴티지: 리그 홈 라운드에 전 능력치 +3',tiers:['동네 링크','지역 경기장','대형 아레나','드림 돔'],
  info:l=>[`홈 경기마다 팬 +${l*30}명`,`티켓 값 +${l*5}%`],week:()=>{}},
 {id:'academy',name:'유스훈련장',icon:'🌱',max:10,cost:1400,tiers:['공터 교실','유스 캠프','엘리트 아카데미','스타 요람'],
  info:l=>[`유망주 ${3+(l>>1)}명, 생성 능력치 +${l*2}`,`잠재력 상한 +${l*2}`,`유스 성장 +${l*12}%`,`19세 이하 1군 훈련·경기 성장 +${l*6}%`],week:()=>{}},
 {id:'training',name:'훈련장',icon:'🏋',max:10,cost:1200,final:'연속 지도 패널티 절반',tiers:['간이 훈련장','트레이닝 센터','과학 훈련동','퍼포먼스 랩'],
  info:l=>[`훈련 성공률 +${l*2}%p`,`성장 효율 +${l*6}%`,`체력 소모 -${l*3}%`],week:(lv,c,list)=>list.forEach(q=>q.xp._=(q.xp._??0)+.02*lv)},
 {id:'medical',name:'의무실',icon:'✚',max:10,cost:900,tiers:['구급 상자','치료실','메디컬 센터','스포츠 병원'],
  info:l=>[`훈련 부상 확률 -${l*6}%`,`1주 부상으로 끝날 추가 확률 ${l*8}%`,`매 라운드 체력 회복 +${l}`],week:(lv,c,list)=>list.forEach(q=>q.fit=lim(q.fit+lv,30,100))}
];
const facCost=f=>Math.round(f.cost*(1+facLv(f.id)*.35));
// 단계가 오를수록 건물이 커지고 장식이 늘어나는 시설 그림
function facArt(id,lv){
 const R=(x,y,w,h,c,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`,T=(x,y,t,n=18)=>`<text x="${x}" y="${y}" font-size="${n}" text-anchor="middle">${t}</text>`,
  each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),col={stadium:'#ffb020',academy:'#3ddc84',training:'#4da3ff',medical:'#ff5d6c'}[id];
 let s=R(0,0,320,180,lv>=7?'#141a3a':'#27476b',0)+R(0,140,320,40,'#2f6b3f',0)+each(lv,i=>`<circle cx="${18+i*31}" cy="${14+i%3*9}" r="1.6" fill="#fff"/>`);
 if(id==='stadium'){const n=1+(lv>>1);s+=each(n,i=>R(60-i*8,128-i*13,200+i*16,12,i%2?'#8fa0bd':'#c3cde0'))+R(90,134,140,20,'#dff3f7',8);
  if(lv>=5)s+=R(52-n*8,122-n*13,216+n*16,7,col);if(lv>=8)s+=R(130,26,60,24,'#05070c')+T(160,44,'2 : 0',14).replace('<text','<text fill="#ffb020"')}
 else{const w=90+lv*13,fl=1+Math.floor(lv/3),x=160-w/2,top=140-fl*26;
  s+=R(x,top,w,fl*26,'#d9e0ee')+R(x-5,top-8,w+10,10,col)+each(fl,j=>each(Math.floor(w/28),i=>R(x+9+i*28,top+8+j*26,14,11,'#3a5a8c')));
  if(id==='medical')s+=R(152,top-34,16,28,col)+R(146,top-28,28,16,col)}
 if(lv>=3)s+=[14,306].map(x=>R(x-2,52,4,90,'#aab3c5')+R(x-11,44,22,11,'#fff6b0')).join('');
 const deco={stadium:['🚩','🎪','🎆'],academy:['⚽','🚌','🌟'],training:['🏃','🚴','🏆'],medical:['🚑','🏊','🧬']}[id];
 s+=deco.map((d,i)=>lv>=[2,6,10][i]?T([52,268,160][i],i<2?166:176,d,i<2?22:16):'').join('');
 return`<svg class="fac-art" viewBox="0 0 320 180" role="img" aria-label="시설 ${lv}단계 모습">${s}</svg>`}
const facStage=(f,lv)=>f.tiers[lv>=10?3:lv>=6?2:lv>=3?1:0];
function facSheet(f){
 const c=C.clubs[C.my],lv=facLv(f.id),cost=facCost(f),m=el('<div class="sheet"><section></section></div>'),s=m.firstChild;
 const list=l=>`<ul>${f.info(l).map(t=>`<li>${t}</li>`).join('')}</ul>`;
 s.innerHTML=`${facArt(f.id,lv)}<h3>${f.name} <em>Lv.${lv}</em></h3><p>${facStage(f,lv)} · 자금 ${Math.round(c.money)}</p><div class="fac-pips">${Array.from({length:f.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</div><h4>현재 효과</h4>${list(lv)}${lv<f.max?`<h4>다음 단계</h4>${list(lv+1)}`:''}${f.final?`<p class="fac-final">${lv>=f.max?'✅':'🔒'} 최종 보상 · ${f.final}</p>`:''}`;
 if(lv<f.max){const b=B(`업그레이드 ◆ ${cost}`,()=>{m.remove();ask(`${f.name} Lv.${lv+1} 업그레이드 ◆ ${cost}`,()=>{if(c.money<cost)return;c.money-=cost;(C.fac??={})[f.id]=lv+1;save();setTimeout(()=>facSheet(f))})},'hot');b.disabled=c.money<cost;s.append(b)}
 const x=el('<button>닫기</button>');x.onclick=()=>m.remove();s.append(x);root.append(m)}
;
// ===== modes =====
// 첫 화면(모드 선택)과 감독 모드. career-ui.js 다음에 불러옵니다
const MKEY=SAVE_KEY+'-manager';
let appScreen='title',mtab='mhome',note='',asked={},clubDraft={club:0,name:''};
const keyOf=m=>m==='manager'?MKEY:SAVE_KEY;
function enter(mode){appScreen=mode;C=null;draft=null;tab='home';mtab='mhome';note='';asked={};
 let t=null;try{t=localStorage.getItem(keyOf(mode))}catch{}if(t)load(t)}
const toTitle=()=>{document.querySelectorAll('.tourney').forEach(x=>x.remove());appScreen='title';C=null};

// 컵: 8강부터 단판 승부, 무승부는 승부차기
function cupState(){if(C.cup?.season!==C.season)C.cup={season:C.season,alive:C.clubs.map(c=>c.id).sort(()=>lrnd()-.5),log:[],champion:null};return C.cup}
function baseWeek(){
 const c=C.clubs[C.my];for(const f of CD.facility){const lv=C.fac?.[f.id]??0;if(lv)f.week(lv,c,squad(C.my))}
 const name=CD.cup.rounds[C.round];if(!name)return;
 // 우리 팀이 남아 있으면 관전/결과만 보기를 고를 때까지 라운드를 미룬다
 if(cupState().alive.includes(C.my))C.cupTie=name;else playCup(name)}
// mine: 우리 컵 경기의 [홈, 원정] 점수. 없으면 모의
function playCup(name,mine){
 const cup=cupState(),next=[];
 for(let i=0;i<cup.alive.length;i+=2){const m={h:cup.alive[i],a:cup.alive[i+1]},my=m.h===C.my||m.a===C.my,[x,y]=my&&mine?mine:simMatch(m).score;
  // 무승부는 승부차기: 5번씩, 같으면 서든데스
  let pk=null;if(x===y){pk=[0,0];for(let k=0;k<5||pk[0]===pk[1];k++){pk[0]+=lrnd()<.75;pk[1]+=lrnd()<.75}}
  const w=(pk?pk[0]>pk[1]:x>y)?m.h:m.a;next.push(w);C.clubs[w].money+=CD.cup.win;
  if(my)news(`컵 ${name}: ${C.clubs[m.h].name} ${x}:${y} ${C.clubs[m.a].name}${pk?` (승부차기 ${pk[0]}:${pk[1]})`:''}, ${C.clubs[w].name} 승`);
  cup.log.push({name,h:m.h,a:m.a,x,y,w,pk});if(my)cup.show=cup.log.at(-1)}
 cup.alive=next;delete C.cupTie;
 if(next.length===1){cup.champion=next[0];C.clubs[next[0]].money+=CD.cup.champion;news(`컵 우승: ${C.clubs[next[0]].name}`)}}
function cupMatch(){const a=cupState().alive,i=a.indexOf(C.my)&~1;return{h:a[i],a:a[i+1]}}

const nm=id=>C.clubs[id].name;
const newsCard=()=>card('소식',C.news.slice(0,6).map(n=>`<p>${n.s}시즌 ${esc(n.t)}</p>`).join(''));
function clubBoard(){
  const c=C.clubs[C.my];C.fac??={};const box=card('구단 시설',`<p>자금 ${Math.round(c.money)}</p>`);
  const grid=el('<div class="fac-grid"></div>');box.append(grid);
  for(const f of CD.facility){const lv=facLv(f.id);grid.append(B(`${facArt(f.id,lv)}<b>${f.icon} ${f.name}</b><small>Lv.${lv}/${f.max} · ${facStage(f,lv)}</small>`,()=>setTimeout(()=>facSheet(f))))}
  card('역대 기록',C.history.map(h=>`<p>${h.season}시즌 ${h.rank}위, 리그 우승 ${esc(h.championName??nm(h.champion))}${h.scorer?` · 득점왕 ${esc(h.scorer[0])} ${h.scorer[1]}골`:''}</p>`).join('')||'<p>첫 시즌을 마치면 기록됩니다</p>');
  const d=card('메뉴');d.append(B('첫 화면',toTitle),B(wipe?'한 번 더 누르면 새로 시작':'새 구단 (저장 덮어씀)',()=>{if(wipe){C=null;wipe=false}else wipe=true},'danger'))}
function homeBoard(){
  const c=C.clubs[C.my],m=nextMatch(),cup=cupState();
  banner(c.name,`${C.season}시즌 ${C.round+1}라운드`);
  main.append(el(`<div class="chips"><span>자금 <b>${Math.round(c.money)}</b></span><span>팬 <b>${Math.round(c.fans)}</b></span></div>`));
  if(C.pending.length){const e=CD.events.find(e=>e.id===C.pending[0]),o=card(e.text);e.pick.forEach(([t],i)=>o.append(B(t,()=>choose(i))));return}
  card('다음 리그 경기',`<div class="vs"><b>${c.name}</b><i>VS</i><b>${nm(m.h===C.my?m.a:m.h)}</b></div><p>${m.h===C.my?'홈':'원정'} 경기, ${C.form}, ${C.tactic}</p>`);
  card('리그 순위',`<table>${standings().map((r,i)=>`<tr class="${r.id===C.my?'me':''}"><td>${i+1}<td>${nm(r.id)}<td>${r.w}-${r.d}-${r.l}<td>${r.gf}:${r.ga}<td>${r.pts}`).join('')}</table>`);
  card('컵 대회',cupBracket());
  newsCard();dock().append(B('▶ 시합 준비',()=>{mtab='prep'},'hot'))
  if(note)main.prepend(el(`<section><h3>${note}</h3></section>`))}
const MVIEW={
 prep(){
  if(C.cupTie||C.intlQueue?.length){card('먼저 치를 대회 경기가 있습니다').append(B('홈에서 확인',()=>{mtab='mhome'},'hot'));return}
  const m=nextMatch(),foe=m.h===C.my?m.a:m.h,five=id=>{const l=lineup(id);return[...slots(l),l.gk].filter(Boolean)},power=l=>Math.round(l.reduce((a,q)=>a+ovr(q),0)/l.length),mine=five(C.my),other=five(foe),gap=power(mine)-power(other),ace=[...other].sort((a,b)=>ovr(b)-ovr(a))[0];
  card('1. 상대 전력',`<div class="pr-vs"><div><b>${power(mine)}</b>${C.clubs[C.my].name}</div><i>VS</i><div><b>${power(other)}</b>${nm(foe)}</div></div><p>${gap>2?'우리가 앞섭니다':gap<-2?'상대가 앞섭니다':'팽팽합니다'}. 경계할 선수: ${esc(ace.name)} (${ovr(ace)})</p>`);
  const c=card('2. 선발과 전술',`<div class="pr-five">${mine.map(q=>`<span class="${q.fit<60?'low':''}"><b>${ovr(q)}</b>${esc(q.name)}<small>${q===mine[mine.length-1]?'키퍼':'체력 '+Math.round(q.fit)}</small></span>`).join('')}</div>`);
  c.append(B('선발·전술 바꾸기',()=>{mtab='msquad';fmTab.msquad=0}));
  dock().append(B('▶ 3. 경기 시작',()=>{mtab='mhome';watchMatch()},'hot'),B('결과만 보기',()=>{const r=C.round,s=C.season;playRound();const g=C.season===s&&C.schedule[r].find(m=>m.h===C.my||m.a===C.my);note=g?`${nm(g.h)} ${g.score[0]} : ${g.score[1]} ${nm(g.a)}`:'시즌이 끝났습니다';mtab='mhome'}))},
 new(){
  banner('감독 부임','맡을 구단을 정하세요');const c=card('새 구단');
  dropdown(c,'리그',Object.entries(LEAGUES).filter(([,v])=>v.start).map(([k,v])=>[k,`${v.name} (AI ${v.ovr})`]),pickedLeague,v=>{pickLeague(v);render()});
  dropdown(c,'연고 구단',CD.clubs.map((v,i)=>[i,v]),clubDraft.club,v=>clubDraft.club=+v);
  const n=el(`<label>구단 이름 (비우면 기본 이름)<input maxlength="12" value="${esc(clubDraft.name)}"></label>`);n.lastChild.oninput=e=>clubDraft.name=e.target.value;c.append(n);
  dock().append(B('첫 화면',toTitle),B('감독 시작',()=>{newCareer({mode:'manager',club:clubDraft.club});const name=clubDraft.name.replace(/[<>&"]/g,'').trim();if(name)C.clubs[C.my].name=name;Object.assign(C,{form:'1-2-1',tactic:'균형',fac:{}});save()},'hot'))},
 mhome(){homeBoard();pageSections('mhome');homePrep();homeCup()},
 msquad(){VIEW.squad();const seg=el('<div class="seg"></div>');for(const v of Object.keys(CD.tacticSim))seg.append(B(v,()=>{C.tactic=v;save()},C.tactic===v?'on':''));main.prepend(seg)},
 market(){
  const open=transferOpen();card(open?'이적 시장 열림':'이적 시장 닫힘',`<p>${open?'':'개막 전과 '+(CD.halfSeason+1)+'라운드 전에 열립니다. '}자금 ${Math.round(C.clubs[C.my].money)}</p>${note?`<p>${esc(note)}</p>`:''}`);
  const own=card('내 선수 계약');
  for(const q of squad(C.my)){const w=wageAsk(q,C.my),row=el(`<p>${esc(q.name)} ${tovr(q)}, ${q.age}세, 주급 ${q.wage}, 남은 ${q.years}년</p>`);
   row.append(B(`재계약 (${w})`,()=>{renew(q.pid,w);save()}),B('방출',()=>{note=release(q.pid)?`${q.name} 방출`:'최소 인원이라 방출할 수 없음';save()},'danger'));own.append(row)}
  if(!open)return;const list=card('영입 후보');
  for(const q of C.players.filter(q=>q.club!==C.my).sort((a,b)=>tovr(b)-tovr(a)).slice(0,20)){const w=asked[q.pid]??wageAsk(q,C.my),fee=q.club==null?0:value(q);
   list.append(B(`${esc(q.name)} ${tovr(q)}<small>${q.gk?'키퍼':q.tend}, ${q.age}세, ${q.club==null?'자유계약':nm(q.club)}, 이적료 ${fee}, 주급 ${w}</small>`,asking(`<b>${q.name}</b> 영입<br>이적료 ${fee} · 주급 ${w}`,()=>{const r=offer(q.pid,w);if(r.ask)asked[q.pid]=r.ask;note=r.ok?`${q.name} 영입 완료`:`${q.name}: ${r.why}${r.ask?` (요구 ${r.ask}, 다시 누르면 수락)`:''}`;save()})))}},
 club(){clubBoard();pageSections('club')}
};
const baseOpt=VIEW.opt;VIEW.opt=()=>{baseOpt();card('모드').append(B('첫 화면',toTitle))};

drawBase=function(){
 root.classList.toggle('title-on',appScreen==='title');
 if(appScreen==='career'){drawCareer();if(!C||C.mode!=='career')main.append(B('첫 화면',toTitle));return}
 const v=appScreen==='title'?'title':C?mtab:'new',y=main.dataset.v===v?main.scrollTop:0;main.innerHTML='';nav.innerHTML='';main.dataset.v=v;
 if(v==='title'){const t=el('<div class="modes"></div>');
  for(const[m,name,desc]of[['manager','감독 모드','스쿼드와 구단을 꾸리고 리그와 컵에 도전'],['career','커리어 모드','직접 선수가 되어 커리어를 이어가기']]){
   let has=false;try{has=!!localStorage.getItem(keyOf(m))}catch{}
   t.append(B(`<b>${name}</b><span>${desc}</span><small>${has?'이어하기':'새로 시작'}</small>`,()=>enter(m),m))}
  main.append(t);return}
 MVIEW[v]();main.scrollTop=y;
 if(C&&v!=='new')for(const[k,t]of[['mhome','홈'],['msquad','스쿼드'],['market','이적'],['club','구단']])nav.append(B(t,()=>{mtab=k;note='';wipe=false},k===mtab?'on':''))};
openCareer();
;
// ===== week =====
// 한 라운드가 끝날 때 하는 일(managerWeek)은 여기 한 곳에서만 정합니다. 덮어쓰지 말고 weekStep으로 등록하세요
// 순서: before는 목록의 뒤에서 앞으로 → 기본 처리(baseWeek: 시설, 컵) → after는 앞에서 뒤로
const WEEK_STEPS=[
 'fm',          // 유스 영입, 선수 회복, 유스 성장, 강화 재료
 'fm-plan',     // 훈련 주간 시작
 'economy',     // 팬 수 조정
 'season-loop'  // 구단주 신뢰도
];
const weekHooks={};
function weekStep(name,after,before){
 if(!WEEK_STEPS.includes(name))throw new Error(`WEEK_STEPS에 없는 단계: ${name}`);
 weekHooks[name]={after,before}}
function managerWeek(){
 const steps=WEEK_STEPS.filter(n=>weekHooks[n]);
 for(const n of[...steps].reverse())weekHooks[n].before?.();
 baseWeek();
 for(const n of steps)weekHooks[n].after()}
;
// ===== touchline =====
// 감독 모드 관전 화면: 경기 중 전술·포메이션·교체·배속. modes.js 다음에 불러옵니다
const bench_=document.createElement('div');bench_.id='touchline';bench_.hidden=true;document.body.append(bench_);
function tbtn(to,text,fn,on){const e=document.createElement('button');e.textContent=text;if(on)e.className='on';e.onclick=()=>{fn();drawTouchline()};to.append(e);return e}
// 관전 시작: 막는 조건 → 준비 → 경기 → 화면 정리
function watchMatch(){
 openWatch();
 syncPlay();
}
function openWatch(){
 if(C?.cupTie&&!cupGo)return toast('컵 경기를 먼저 치러 주세요');
 cupGo=false;
 startWatch();
 if(!live)delete C.cupLive;
}
function startWatch(){
 if(C.fired)return showFired();
 if(C?.stove)return toast('스토브리그를 먼저 마쳐 주세요');
 if(C.prep)return toast('훈련 주간을 먼저 마쳐 주세요');
 sync();bench_.classList.remove('open');
 spectating=true;simSpeed=1;
 if(!playCareerMatch()){spectating=false;return}
 root.hidden=true;pad.hidden=true;bench_.hidden=false;document.body.classList.add('spectate');drawTouchline();
}
const openBefore=openCareer;
openCareer=function(){spectating=false;simSpeed=1;bench_.hidden=true;document.body.classList.remove('spectate');openBefore()};
;
// ===== manager-plus =====
// 감독 모드 확장: 드래그 포메이션, 전술, 슬라이드 벤치, 이적 협상. touchline.js 다음에 불러옵니다
const hide_=(o,v)=>Object.defineProperty(o,'커스텀',{value:v,writable:true,enumerable:false,configurable:true});
hide_(FORM,[[.45,0],[0,-.6],[0,.6],[-.5,0]]);hide_(TACTIC,0);hide_(CD.formSim,[1,1]);hide_(CD.tacticSim,[1,1]);
const posName=([x,y])=>{const s=y>.3?'L':y<-.3?'R':'';return x>.2?(s?s+'W':'ST'):x<-.2?(s?s+'B':'CB'):(s?s+'M':'CM')};
const shape=a=>[a.filter(p=>p[0]<-.2),a.filter(p=>Math.abs(p[0])<=.2),a.filter(p=>p[0]>.2)].map(l=>l.length).join('-');
function sync(){
 if(C?.mode!=='manager')return;
 C.spots??=(FORM[C.form]??FORM['1-2-1']).map(p=>[...p]);if(!C.tac?.def)C.tac={def:'밸런스',dw:3,dd:3,build:'밸런스',chance:'밸런스',aw:3,mind:'보통'};C.role??={};delete C.ind;
 C.lineup=slots(lineup(C.my)).map(q=>q.pid);C.form=C.tactic='커스텀';FORM.커스텀=C.spots;
 const x=C.spots.reduce((s,p)=>s+p[0],0)/4,t=C.tac,m=MIND[t.mind],all=(t.build==='전원공격')+(t.chance==='전원공격');
 CD.formSim.커스텀=[1+x*.3,1+x*.25];CD.tacticSim.커스텀=[1+m*.12+all*.05,1+m*.1+all*.06+(t.dd-3)*.02-(t.def==='후퇴'?.05:0)];
}
// ── 전술 항목 → 경기 AI. 우리 팀 선수가 판단하는 동안만 수치를 바꾼다
const DEF=['후퇴','밸런스','상대 실수 시 압박','공 뺏겼을 때 압박','지속 압박'],ATK=['밸런스','짧은패스','긴패스','전원공격'],MIND={수비적:-1,보통:0,공격적:1};
// 포지션 전술: 선수가 아니라 자리(slot)에 저장한다. 자리를 다른 라인으로 옮기면 그 라인의 선택을 쓴다
const ROLES={공격:['타게터','침투','돌파'],미들:['공격 가담','수비 가담','사이드 돌파'],수비:['적극적인 차단','대인마크','지역방어']};
const lineOf=i=>{const x=C.spots[i][0];return x>.2?'공격':x<-.2?'수비':'미들'};
const roleAt=i=>C.role?.[i]?.[lineOf(i)];
function roleUI(box,after){
 const xi=slots(lineup(C.my));
 C.spots.forEach((spot,i)=>{const line=lineOf(i),s=el(`<div class="tc"><h3>${posName(spot)} · ${line} <small>${esc(xi[i]?.name??'')}</small></h3></div>`),g=el('<div class="tc-chips"></div>');box.append(s);s.append(g);
  for(const n of ROLES[line])g.append(B(n,()=>{(C.role[i]??={})[line]=roleAt(i)===n?null:n;after()},roleAt(i)===n?'on':''))});
}
let lostAt=-99,hadBall=false;
function botTactics(q){
 if(q.team<0||C?.mode!=='manager'||!C.tac?.def){q.lure=1;q.tac=null;return botAct(q)}
 if(holder){const ours=holder.team>0;if(hadBall&&!ours)lostAt=time;hadBall=ours}
 const t=C.tac,role=q.gk?null:roleAt(q.slot),m=MIND[t.mind],attacking=(holder??last)?.team>0;
 const v={press:1,pass:1,drib:1,shoot:1+m*.15,run:1+m*.2,high:m*.15,wide:1,short:1,long:1,think:1};
 if(attacking){const plan=q.x*q.team<0?t.build:t.chance;
  if(plan==='짧은패스'){v.pass*=1.35;v.short=1.5;v.long=.5;v.drib*=.85}
  if(plan==='긴패스'){v.short=.7;v.long=1.8;v.run*=1.3;v.think=.8}
  if(plan==='전원공격'){v.high+=.25;v.run*=1.5;v.shoot*=1.25;v.think=.85}
  v.wide=.4+t.aw*.2}
 else{const mistake=!holder||(holder.team<0&&Math.cos(holder.h)>0);
  const on=t.def==='지속 압박'||(t.def==='상대 실수 시 압박'&&mistake)||(t.def==='공 뺏겼을 때 압박'&&time-lostAt<6);
  if(t.def==='후퇴'){v.press*=.5;v.high-=.25}else if(on){v.press*=1.8;v.high+=.1}else if(t.def!=='밸런스')v.press*=.8;
  v.wide=.4+t.dw*.2;v.high+=(t.dd-3)*.12}
 let guard=null,side=0,nut=1;q.lure=1;
 if(role==='타게터'){q.lure=1.8;v.wide*=.5;v.run*=.4;v.shoot*=1.3;if(attacking)v.high+=.2}
 if(role==='침투'){v.run*=2;if(attacking)v.high+=.15}
 if(role==='돌파'){v.drib*=1.8;nut=1.6}
 if(role==='공격 가담'&&attacking){v.high+=.3;v.run*=1.5;v.shoot*=1.2}
 if(role==='수비 가담'){v.high-=.25;v.press*=1.3;v.run*=.6}
 if(role==='사이드 돌파'&&attacking){v.drib*=1.5;v.run*=1.2;v.wide*=1.5;side=(C.spots[q.slot][1]<0?-1:1)*.45;nut=1.3}
 if(role==='적극적인 차단'){v.press*=1.7;if(!attacking)v.high+=.1}
 if(role==='대인마크')guard='man';
 if(role==='지역방어')guard='zone';
 q.tac={...v,nut,guard,side};botAct(q);
}
// 전술 선택 UI (감독실과 경기 중 벤치가 함께 쓴다)
function tacUI(box,after){
 const t=C.tac,group=h=>{const s=el(`<div class="tc"><h3>${h}</h3></div>`);box.append(s);return s};
 const pick=(s,label,k,list)=>{s.append(el(`<h4>${label}</h4>`));const g=el('<div class="tc-chips"></div>');s.append(g);for(const n of list)g.append(B(n,()=>{t[k]=n;after()},t[k]===n?'on':''))};
 const step=(s,label,k)=>{s.append(el(`<h4>${label} <b>${t[k]}</b></h4>`));const g=el('<div class="tc-step"></div>');s.append(g);for(let n=1;n<=5;n++)g.append(B(n,()=>{t[k]=n;after()},n<=t[k]?'on':''))};
 const d=group('🛡️ 수비');pick(d,'수비 스타일','def',DEF);step(d,'폭','dw');step(d,'깊이','dd');
 const a=group('⚔️ 공격');pick(a,'빌드업 플레이','build',ATK);pick(a,'기회 만들기','chance',ATK);step(a,'폭','aw');
 pick(group('🧭 팀 성향'),'경기 운영','mind',Object.keys(MIND));
}
// ── 포메이션 / 전술 화면
let sqTab=0;
function dragTok(n,onEnd,onTap){
 let moved=false;n.onclick=()=>{if(!moved)onTap()};
 n.onpointerdown=e=>{const x0=e.clientX,y0=e.clientY,r=n.getBoundingClientRect();moved=false;n.setPointerCapture(e.pointerId);
  n.onpointermove=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(Math.hypot(dx,dy)>6)moved=true;if(moved){n.classList.add('lift');n.style.translate=`${dx}px ${dy}px`}};
  n.onpointerup=n.onpointercancel=ev=>{n.onpointermove=n.onpointerup=n.onpointercancel=null;n.style.translate='';n.classList.remove('lift');if(ev.type!=='pointerup')return;if(moved)onEnd(ev,r.left+r.width/2+ev.clientX-x0,r.top+r.height/2+ev.clientY-y0)}}
}
const token=(q,label)=>el(`<div class="tk"><i>${label}</i><u>${q.tend}</u><b>${tovr(q)}</b><span>${esc(q.name)}</span>${q.hurt?'<em class="fm-hurt">🚑</em>':''}</div>`);
MVIEW.msquad=()=>{squadBoard();squadBats();squadTabs();squadHurt();squadEleven()};
const squadBoard=function(){
 sync();const seg=el('<div class="seg"></div>');['포메이션','팀 전술','개인 전술'].forEach((t,i)=>seg.append(B(t,()=>sqTab=i,sqTab===i?'on':'')));main.append(seg);
 const changed=()=>{sync();save();render()};
 if(sqTab===1)return tacUI(main,changed);
 if(sqTab===2){main.append(el('<p class="tc-note">선수가 바뀌어도 자리에 유지됩니다. 선택한 항목을 다시 누르면 기본으로 돌아갑니다.</p>'));return roleUI(main,changed)}
 const order=slots(lineup(C.my)),wrap_=el('<div class="board"></div>'),field_=el('<div class="turf"></div>'),side=el('<div class="subs"><small>벤치 · 선수 위로 끌어 교체</small></div>');
 main.append(el(`<div class="shape">${shape(C.spots)} <small>오른쪽이 공격 방향 · 키퍼 ${esc(lineup(C.my).gk.name)}</small></div>`),wrap_);wrap_.append(field_,side);
 const lineup_gk=lineup(C.my).gk.pid,done=()=>{sync();save();render()};
 const near=(x,y)=>[...field_.children].findIndex(n=>{const r=n.getBoundingClientRect();return Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y)<34});
 order.forEach((q,i)=>{const [x,y]=C.spots[i],n=token(q,posName(C.spots[i]));n.style.left=50+x*45+'%';n.style.top=50-y*40+'%';field_.append(n);
  dragTok(n,(e,cx,cy)=>{const j=[...field_.children].findIndex((o,k)=>{const r=o.getBoundingClientRect();return k!==i&&Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy)<34});
   if(j===4){C.keeper=q.pid;C.lineup[i]=lineup_gk}
   else if(j>=0)[C.lineup[i],C.lineup[j]]=[C.lineup[j],C.lineup[i]];
   else{const r=field_.getBoundingClientRect();if(cx<r.left||cx>r.right||cy<r.top||cy>r.bottom)return;C.spots[i]=[lim(((cx-r.left)/r.width-.5)/.45,-.65,.9),lim((.5-(cy-r.top)/r.height)/.4,-1,1)]}
   done()},()=>statusPop(q))});
 const keeper=lineup(C.my).gk,gkTok=token(keeper,'GK');gkTok.classList.add('keeper');gkTok.style.left='8%';gkTok.style.top='50%';field_.append(gkTok);
 dragTok(gkTok,(e,x,y)=>{const j=near(x,y);if(j>=0&&j<4){C.keeper=C.lineup[j];C.lineup[j]=keeper.pid;done()}},()=>statusPop(keeper));
 for(const q of squad(C.my).filter(q=>q!==keeper&&!order.includes(q))){const n=token(q,'벤치');side.append(n);
  dragTok(n,(e,x,y)=>{const j=near(x,y);if(j===4){C.keeper=q.pid;done()}else if(j>=0){C.lineup[j]=q.pid;done()}},()=>statusPop(q))}
};
// ── 경기 중 슬라이드 벤치
let outIx=0,liveTab='수비';
function drawTouchline(){
 const y=bench_.querySelector('.body')?.scrollTop??0,left=TUNE.sta.subs-used[1];
 bench_.innerHTML='<button class="grip" aria-label="벤치 열기">‹<br>벤치</button><div class="tabs" role="tablist"></div><div class="body"></div>';
 bench_.firstChild.onclick=()=>drawer(!bench_.classList.contains('open'));
 const[,tabs,body]=bench_.children,row=t=>{body.append(el(`<h4>${t}</h4>`));return body.appendChild(el('<p></p>'))};
 for(const n of['수비','공격','역할','교체'])tbtn(tabs,n,()=>liveTab=n,liveTab===n);
 const again=()=>{sync();save();say('전술 변경');drawTouchline()};
 if(liveTab==='역할')roleUI(body,again);
 else if(liveTab==='교체'){
  const a=row('나갈 선수 · 체력');field(1).forEach((q,i)=>{const v=Math.round(q.sta*100);tbtn(a,'',()=>outIx=i,i===outIx).innerHTML=`${esc(q.name)}<em class="${v<55?'low':''}">${v}</em>`});
  const b_=row(`들어올 선수 · 남은 교체 ${left}번`);if(left>0)bench[1].forEach((r,i)=>tbtn(b_,`${r[0]} · ${r[1]}`,()=>substitute(1,field(1)[outIx],i)))}
 else{tacUI(body,again);const[def,atk,mind]=body.children;(liveTab==='수비'?[atk]:[def,mind]).forEach(n=>n.remove())}
 body.scrollTop=y}
// 교체 탭의 체력 숫자만 갱신 (버튼을 다시 만들지 않아 터치가 씹히지 않는다)
setInterval(()=>{if(spectating&&liveTab==='교체'&&bench_.classList.contains('open'))bench_.querySelectorAll('em').forEach((e,i)=>{const v=Math.round(field(1)[i].sta*100);e.textContent=v;e.className=v<55?'low':''})},600);
function drawer(open){if(open)drawTouchline();bench_.classList.toggle('open',open)}
let sw=null;
addEventListener('pointerdown',e=>{sw=bench_.hidden||e.target.closest('#menu')?null:[e.clientX,e.clientY,bench_.contains(e.target)]},true);
addEventListener('pointerup',e=>{if(!sw)return;const[x,y,inside]=sw,dx=e.clientX-x;sw=null;if(Math.abs(dx)<Math.abs(e.clientY-y))return;
 if(!inside&&x>innerWidth-60&&dx<-30)drawer(true);else if(inside&&dx>50)drawer(false)},true);
$('c').addEventListener('pointerdown',()=>bench_.classList.remove('open'));

// ── 이적 시장
let filt='전체';
const FIL={전체:()=>true,키퍼:q=>q.gk,자유계약:q=>q.club==null,'23세 이하':q=>q.age<=23,'예산 내':q=>(q.club==null?0:value(q))<=C.clubs[C.my].money};
const ROLE={주전:.95,로테이션:1.05,후보:1.2};
const talk=q=>{C.nego??={};const id=C.season+'-'+C.round;let n=C.nego[q.pid];if(n?.id!==id)n=C.nego[q.pid]={id,fee:q.club==null?0:null,left:3,wleft:3,msg:''};return n};
function detail(q){
 const m=el('<div class="sheet"><section></section></div>'),s=m.firstChild;root.append(m);
 const form={fee:Math.round(value(q)),wage:wageAsk(q,C.my),years:2,role:'로테이션'};
 const btn=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=()=>{buzz();fn()};return b};
 // ±1 버튼과 직접 입력. 입력 중에는 다시 그리지 않아 커서가 유지된다
 const num=(t,key,max=Infinity)=>{const d=el(`<div class="step"><span>${t}</span></div>`),i=el(`<input type="number" inputmode="numeric" min="1" step="1" value="${form[key]}" aria-label="${t}">`),fit=v=>Math.min(max,Math.max(1,Math.floor(+v)||1));
  i.oninput=()=>form[key]=fit(i.value);i.onchange=()=>i.value=form[key];i.onfocus=()=>i.select();
  const add=v=>{form[key]=fit(form[key]+v);i.value=form[key]};d.append(btn('−',()=>add(-1)),i,btn('+',()=>add(1)));s.append(d)};
 function draw_(){
  const y=s.scrollTop,own=q.club===C.my,c=C.clubs[C.my];s.innerHTML=`<h3>${esc(q.name)} <em>${tovr(q)}</em></h3><p>${q.age}세 · ${q.gk?'키퍼':q.tend} · ${q.ht}cm ${q.wt}kg · ${q.club==null?'자유계약':nm(q.club)}</p><p>시장가치 ${value(q)} · 주급 ${q.wage} · 계약 ${q.years}년 · ${q.apps}경기 ${q.goals}골 · 잠재력 ${Math.max(ovr(q),q.pot-3)}~${q.pot+3} · 사기 ${Math.round(q.morale)}</p>${radar(gstat(q))}<details><summary>세부 능력치</summary>${bars(gstat(q))}</details>`;
  if(own){const w=wageAsk(q,C.my),bid=Math.round(value(q)*(.85+(q.pid%5)*.07));
   s.append(btn(`재계약 (주급 ${w}, 2년)`,()=>{renew(q.pid,w);save();draw_()}));
   s.append(btn('방출',()=>{if(release(q.pid)){sync();save();m.remove();render()}},'danger'));
   if(transferOpen()&&squad(C.my).length>CD.squad.min&&(!q.gk||squad(C.my).filter(p=>p.gk).length>1)){const to=C.clubs.filter(x=>x.id!==C.my&&x.money>=bid)[q.pid%5];
    if(to)s.append(btn(`${to.name}의 제안 ${bid} 수락`,()=>{c.money+=bid;to.money-=bid;q.club=to.id;news(`${q.name} → ${to.name} (${bid})`);sync();save();m.remove();render()}))}}
  else if(!transferOpen())s.append(el('<p>이적 시장이 닫혀 있습니다</p>'));
  else{const n=talk(q);s.append(el(`<h4>${n.fee==null?'1단계 · 구단과 이적료 협상':'2단계 · 선수와 계약 협상'} (자금 ${Math.round(c.money)})</h4>`));
   if(n.msg)s.append(el(`<p class="msg">${n.msg}</p>`));
   if(n.left<1||n.wleft<1)s.append(el('<p>협상 결렬. 다음 라운드 이후의 이적 기간에 다시 시도하세요</p>'));
   else if(n.fee==null){const ask=Math.round(value(q)*(1.05+q.years*.08));num('제안 이적료','fee');
    s.append(btn('이적료 제안',()=>{if(squad(q.club).length<=CD.squad.min)n.msg='상대 구단: 선수가 부족해 팔 수 없습니다';
     else if(form.fee>=ask*.95){n.fee=form.fee;n.msg=`이적료 ${form.fee} 합의`}
     else{n.left--;n.msg=form.fee<ask*.6?'상대 구단: 터무니없는 금액입니다':`상대 구단 역제안: ${Math.round((ask+form.fee)/2<ask*.95?ask:(ask+form.fee)/2)}`}save();draw_()},'hot'))}
   else{num('주급','wage');num('계약 연수','years',5);
    const r=el('<div class="grid"></div>');for(const k in ROLE)r.append(btn(k,()=>{form.role=k;draw_()},form.role===k?'on':''));s.append(r);
    s.append(btn('계약 제안',()=>{const need=Math.ceil(wageAsk(q,C.my)*ROLE[form.role]*(q.club==null?1:1.12)*(q.age>30&&form.years<2?1.1:1));
     if(squad(C.my).length>=CD.squad.max)n.msg='선수단이 가득 찼습니다';
     else if(c.money<n.fee+form.wage*14)n.msg='자금 부족 (이적료 + 14주 주급 필요)';
     else if(form.wage>=need){return ask(`<b>${q.name}</b> 영입<br>이적료 ${n.fee} · 주급 ${form.wage} · ${form.years}년`,()=>{c.money-=n.fee;if(q.club!=null)C.clubs[q.club].money+=n.fee;Object.assign(q,{club:C.my,wage:form.wage,years:form.years,morale:form.role==='주전'?88:78,promise:form.role});news(`${q.name} 영입 (이적료 ${n.fee})`);delete C.nego[q.pid];sync();save();m.remove();return render()})}
     else{n.wleft--;n.msg=`선수: ${form.role}(이)라면 주급 ${Math.ceil((need+Math.max(need,form.wage))/2)} 이상을 원합니다`}save();draw_()},'hot'))}}
  s.append(btn('닫기',()=>{m.remove();render()}));s.scrollTop=y}
 draw_()}
MVIEW.market=function(){
 card(transferOpen()?'이적 시장 열림':'이적 시장 닫힘',`<p>자금 ${Math.round(C.clubs[C.my].money)} · 선수단 ${squad(C.my).length}/${CD.squad.max}</p>`);
 const seg=el('<div class="seg"></div>');for(const k of[...Object.keys(FIL),'내 선수'])seg.append(B(k,()=>filt=k,filt===k?'on':''));main.append(seg);
 const list=card(filt),all=filt==='내 선수'?squad(C.my):C.players.filter(q=>q.club!==C.my&&FIL[filt](q));
 for(const q of all.sort((a,b)=>tovr(b)-tovr(a)).slice(0,30))list.append(B(`${esc(q.name)} <em>${tovr(q)}</em><small>${q.gk?'키퍼':q.tend} · ${q.age}세 · ${q.club==null?'자유계약':nm(q.club)} · 가치 ${value(q)}</small>`,()=>setTimeout(()=>detail(q)),'row'))};
renderStep('manager-plus',()=>{for(const p of main.querySelectorAll('p'))if(p.textContent.includes('커스텀, 커스텀'))p.textContent=p.textContent.replace('커스텀, 커스텀',shape(C.spots)+' 포메이션')},
 ()=>{sync()});
