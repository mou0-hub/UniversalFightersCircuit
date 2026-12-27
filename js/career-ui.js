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
  const d=draft??=freshDraft();banner('title','쟤킹','나만의 선수로 리그를 시작하세요');const c=card('새 선수');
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
  banner('home',`${c.name}`,`${C.season}시즌 ${C.round+1}라운드`);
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
  tabs([['개요',()=>card('능력 균형',radar(q.stat)+`<p>${q.apps}경기 ${q.goals}골, 체력 ${q.fit}, 사기 ${Math.round(q.morale)}</p>`)],
   ['능력치',()=>card('세부 능력치',bars(q.stat))],
   ['훈련',()=>{const t=card('훈련 방향'),g=el('<div class="grid"></div>');for(const v of Object.keys(CD.focus))g.append(B(v,()=>{C.focus=v;save()},C.focus===v?'on':''));t.append(g)}]])},
 squad(){const q=mine(),L=lineup(C.my),order=slots(L),f=FORM[C.form??='1-2-1'],seg=el('<div class="seg"></div>');
  for(const v of Object.keys(FORM))seg.append(B(v,()=>{C.form=v;save()},C.form===v?'on':''));main.append(seg);
  const field=el('<div class="pitch"></div>');order.forEach((p,i)=>{const n=playerCard(p,'mini');n.style.left=50+f[i][0]*68+'%';n.style.top=50+f[i][1]*58+'%';drag(n,p,i,()=>info(p));field.append(n)});main.append(field);
  const bench=card('대기 선수 (끌어서 교체)'),row=el('<div class="bench"></div>');bench.append(row);
  for(const p of squad(C.my).filter(p=>!order.includes(p)&&!p.gk)){const n=playerCard(p,'mini');drag(n,p,-1,()=>info(p));row.append(n)}
  bench.append(B(`키퍼 ${esc(L.gk.name)} ${ovr(L.gk)}`,()=>info(L.gk)))},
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
function banner(file,title,tabIx){lgTheme();if(typeof showTourney==='function')setTimeout(()=>{showTourney();homeExtras()});main.append(el(`<header class="banner"><img src="img/${file}.jpg" alt="" onerror="this.remove()"><div><h2>${title}</h2><p>${tabIx}</p></div></header>`))}
const playerCard=(p,cls)=>Object.assign(el(`<div class="pc ${cls}${p.pid===C.me?' mine':''}"><b>${ovr(p)}</b><em>${p.gk?'키퍼':p.pid===C.me?'★ 나':p.tend}</em><span>${NAMES[p.nat]?.[0]??''} ${esc(p.name)}</span>${cls==='hero'?`<small>${p.nation??'대한민국'}, ${p.age}세, ${CD.pos[p.pos??0]}<br>${p.ht}cm ${p.wt}kg, ${p.tend}</small>`:''}</div>`),{pid:p.pid});
function radar(s){const G={공격:CD.focus.공격,패스:['짧은패스','긴패스'],드리블:['터치','민첩','밸런스'],수비:['태클','슬라이딩','블로킹'],속도:['속도','가속도'],판단:['판단','반응속도','적극성']},e=Object.entries(G),at=(i,r)=>[100+Math.sin(i*Math.PI/3)*r,100-Math.cos(i*Math.PI/3)*r],vals=e.map(([,k])=>Math.round(k.reduce((a,n)=>a+s[n],0)/k.length));
 const poly=f=>e.map((_,i)=>at(i,f(i)).join(',')).join(' ');
 return`<svg class="radar" viewBox="-20 -5 240 210"><polygon points="${poly(()=>75)}"/><polygon class="v" points="${poly(i=>vals[i]*.75)}"/>${e.map(([n],i)=>{const[x,y]=at(i,92);return`<text x="${x}" y="${y}">${n} ${vals[i]}</text>`}).join('')}</svg>`}
// 블록형 3D 캐릭터: 면마다 밝기를 달리해 입체감
function avatar(q,k){const box=(x,y,w,h,c,d=10)=>`<path fill="${c}" d="M${x} ${y}h${w}v${h}h${-w}z"/><path fill="${c}" style="filter:brightness(1.35)" d="M${x} ${y}l${d} ${-d}h${w}l${-d} ${d}z"/><path fill="${c}" style="filter:brightness(.6)" d="M${x+w} ${y}l${d} ${-d}v${h}l${-d} ${d}z"/>`,skin='#e8b48c',shoe={base:'#1b1b22',sprint:'#ff3d81',grip:'#2ee57a',power:'#ffd400'}[k.shoe]??'#1b1b22',right=(q.hd??-1)<0;
 return`<svg class="avatar" viewBox="0 0 200 250"><ellipse cx="102" cy="232" rx="60" ry="10" fill="#0006"/>${box(72,160,24,58,k.pants)}${box(106,160,24,58,k.pants)}${box(66,214,32,16,shoe)}${box(104,214,32,16,shoe)}${box(48,96,20,62,k.shirt)}${box(70,94,62,68,k.shirt)}${box(134,96,20,62,k.shirt)}${box(68,32,64,56,skin,12)}${box(68,32,64,18,k.hair,12)}<path fill="#222" d="M82 60h9v9h-9zm28 0h9v9h-9z"/><g transform="${right?'':'translate(204 0) scale(-1 1)'}">${box(47,152,22,18,'#333')}<path stroke="${k.stick}" stroke-width="9" stroke-linecap="round" d="M55 168 ${q.g==='long'?'8 228':'28 205'}"/></g></svg>`}
function tabs(list){const seg=el('<div class="seg"></div>');list.forEach(([t],i)=>seg.append(B(t,()=>tabIx=i,i===tabIx?'on':'')));main.append(seg);list[tabIx][1]()}
function info(p){const m=el(`<div class="sheet"><section><h3>${esc(p.name)} ${ovr(p)}</h3><p>${p.age}세, ${p.tend}</p>${radar(p.stat)}<button>닫기</button></section></div>`);m.onclick=e=>{if(e.target===m||e.target.tagName==='BUTTON')m.remove()};root.append(m)}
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
const confirmBuy=i=>{if(buying===i.id){buying=null;return true}buying=i.id;return false};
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
