// 장비: 상점, 등급 뽑기, 강화, 360도 캐릭터, 드래그 장착. manager-plus.js 다음에 불러옵니다
const EQ={slots:{head:['헤드기어','스크럼 캡',['판단','반응속도']],top:['어깨','숄더 가드',['몸싸움','밸런스']],bottom:['무릎','니 가드',['지구력','민첩']],claw:['채','암 건틀릿',['슛파워','골결정력']],shoe:['신발','부츠',['속도','가속도']]},
 grade:[['일반','#9aa7bd',60,2],['고급','#3ddc84',25,4],['희귀','#3aa0ff',10,6],['전설','#ffb020',4,9],['초월','#ff4fd8',1,13]],
 shop:[['head','메시 스크럼 캡',250,'#2a2e35'],['head','폼 패딩 헤드기어',400,'#1d2b4a'],['top','라이트 숄더 가드',350,'#262a31'],['top','하드셸 숄더 가드',500,'#3a4049'],['bottom','니트 무릎 슬리브',300,'#23262d'],['claw','트레이닝 건틀릿',250,'#4a3a2e'],['claw','합성 가죽 건틀릿',400,'#23303a'],['claw','카본 건틀릿',500,'#1b1d22'],['shoe','러닝 부츠',350,'#d9dce1'],['shoe','접지 부츠',450,'#1c1f26']],
 pull:300,pity:50};
// 옵션 성향: 첫 옵션은 부위 고유, 나머지는 성향에서. 등급이 높을수록 옵션이 많다(2·3·4·5·7개)
const TYPES={공격:['슛파워','골결정력','중거리슛','커브','속도','가속도','터치','민첩'],미들:['짧은패스','긴패스','판단','터치','지구력','민첩','커브','반응속도'],수비:['태클','슬라이딩','블로킹','몸싸움','적극성','밸런스','반응속도','지구력']};
const typeOf=it=>it.type??Object.keys(TYPES)[(it.uid??it.shop??0)%3];
function eqMod(it){
 const g=it.shop!=null?0:it.g,base=(it.shop!=null?1+(EQ.shop[it.shop][2]>=400):EQ.grade[g][3]),first=EQ.slots[it.s][2][(it.uid??it.shop??0)%2],pool=TYPES[typeOf(it)].filter(n=>n!==first),names=[first];
 let seed=((it.uid??it.shop??0)*7919+13)%2147483647;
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
function withGear(fn){const keep=squad(C.my).filter(q=>q.eq&&(C.mode==='manager'||q.pid===C.me)).map(q=>[q,q.stat]);for(const[q]of keep)q.stat=boosted(q);try{return fn()}finally{for(const[q,s]of keep)q.stat=s}}
simMatch=layer('simMatch','equip',simMatch,eqSim0=>m=>withGear(()=>eqSim0(m)));
playCareerMatch=layer('playCareerMatch','equip',playCareerMatch,eqPlay0=>()=>C?withGear(eqPlay0):eqPlay0());
// 경기 화면 외형 (rig.js에서 호출)
const gearOf=p=>C&&p.team>0&&p.pid&&(C.mode==='manager'||p.pid===C.me)?worn(C.players.find(q=>q.pid===p.pid)):{};
function gearSkin(p){const e=gearOf(p),K={...p.skin};if(e.shoe)K.shoe=eqCol(e.shoe);if(e.claw)K.stick=eqCol(e.claw);return K}
function gearParts(p,add,v){const e=gearOf(p),up=(a,d)=>[a[0],a[1],a[2]+d];
 if(e.head)add(up(v('head'),.12),up(v('head'),.24),.46,.46,eqCol(e.head));
 for(const s of[1,-1]){if(e.glove)add(v('ha'+s),up(v('ha'+s),.1),.2,.2,eqCol(e.glove));if(e.top?.g>=2)add(v('sh'+s),up(v('sh'+s),.12),.28,.28,EQ.grade[e.top.g][1])}
 const top=Math.max(0,...Object.values(e).map(i=>i.g));if(top>=3)line(ring(p.x,p.y,.04,.7+Math.sin(time*5)*.06),EQ.grade[top][1],3,true)}
// ── 블록 3D 모델: [x 좌우, y 앞뒤, z 높이, 폭, 깊이, 높이, 색]
function model(e,q){const K={skin:'#e8b48c',hair:'#4a2f1d',shirt:'#d23b45',pants:'#24505e',shoe:'#1b1b22',...q?.kit&&{shirt:q.kit.shirt,pants:q.kit.pants,hair:q.kit.hair}},col=(s,d)=>e[s]?eqCol(e[s]):d??K.shirt,gr=s=>e[s]?.g??-1,tr=s=>EQ.grade[Math.max(0,gr(s))][1],o=[],a=(...x)=>o.push(x);
 const sh=col('top',K.shirt),pt=col('bottom',K.pants),so=col('shoe',K.shoe),gl=col('glove',K.skin);
 a(0,0,1.95,.5,.46,.48,K.skin);a(0,-.02,2.22,.54,.5,.12,K.hair);for(const s of[-1,1])a(s*.12,.235,1.98,.07,.02,.08,'#1b1b22');
 a(0,0,1.32,.7,.38,.74,sh);a(0,0,.9,.66,.36,.12,pt);
 for(const s of[-1,1]){a(s*.48,0,1.5,.22,.26,.34,sh);a(s*.5,0,1.16,.17,.2,.36,K.skin);a(s*.51,.02,.9,.21,.23,.18,gl);
  a(s*.18,0,.54,.27,.3,.62,pt);a(s*.18,.07,.12,.3,.46,.22,so);
  if(e.shoe){a(s*.18,.07,.02,.33,.5,.06,tr('shoe'));if(gr('shoe')>=3)a(s*.36,-.06,.2,.04,.24,.14,tr('shoe'))}
  if(gr('bottom')>=1)a(s*.18,.17,.56,.22,.05,.18,tr('bottom'));
  if(e.glove){a(s*.51,.02,1.03,.23,.25,.07,tr('glove'));if(gr('glove')>=2)for(const k of[-.06,.06])a(s*.51+k,.17,.9,.04,.1,.04,tr('glove'))}
  if(gr('top')>=2)a(s*.5,0,1.72,.32,.36,.14,tr('top'));if(gr('top')>=4)a(s*.62,0,1.86,.08,.14,.22,'#fff')}
 if(e.top){a(0,.2,1.45,.34,.03,.26,tr('top'));a(0,.22,1.45,.1,.02,.1,'#fff')}
 if(e.head){const c=eqCol(e.head);if(e.head.shop===0)a(0,0,2.12,.54,.5,.09,c);else{a(0,-.02,2.26,.58,.54,.2,c);a(0,-.22,2.02,.58,.14,.34,c);a(0,.25,2.17,.44,.06,.07,tr('head'))}
  if(gr('head')>=3)a(0,0,2.43,.08,.4,.16,tr('head'));if(gr('head')>=4)for(const s of[-1,1])a(s*.34,0,2.34,.07,.12,.3,'#fff')}
 const c=col('claw','#ffb000');a(.53,.3,.82,.09,.4,.09,'#333');a(.53,.66,.62,.07,.4,.07,c);a(.53,.92,.38,.07,.2,.07,c);a(.53,.98,.22,.2,.12,.09,gr('claw')>=2?tr('claw'):c);
 if(gr('top')>=4)for(const s of[-1,1])for(let i=0;i<3;i++)a(s*(.3+i*.17),-.3-i*.03,1.7+i*.1,.16,.04,.5-i*.09,tr('top'));
 return o}
function draw3d(cv,boxes,yaw,scale,cz){const g=cv.getContext('2d'),c=Math.cos(yaw),n=Math.sin(yaw),faces=[],shade=(h,k)=>{const x=parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16);return`rgb(${[16,8,0].map(s=>Math.min(255,(x>>s&255)*k)|0)})`};
 for(const[x,y,z,w,d,h,col]of boxes){const P=[];for(let i=0;i<8;i++){const X=x+(i&1?w:-w)/2,Y=y+(i&2?d:-d)/2,Z=z+(i&4?h:-h)/2,rx=X*c-Y*n,ry=X*n+Y*c;P.push([cv.width/2+rx*scale,cv.height/2-(Z-cz-ry*.18)*scale,ry+Z*.18])}
  for(const[ids,nx,ny,nz]of[[[0,1,3,2],0,0,-1],[[4,5,7,6],0,0,1],[[0,1,5,4],0,-1,0],[[2,3,7,6],0,1,0],[[0,2,6,4],-1,0,0],[[1,3,7,5],1,0,0]]){const fx=nx*c-ny*n,fy=nx*n+ny*c;if(fy+nz*.18<=0)continue;
   faces.push([ids.reduce((s,i)=>s+P[i][2],0)/4,ids.map(i=>P[i]),shade(col,nz>0?1.25:.55+.45*Math.max(0,fy)+.15*Math.max(0,-fx))])}}
 g.clearRect(0,0,cv.width,cv.height);for(const[,p,f]of faces.sort((a,b)=>a[0]-b[0])){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=g.strokeStyle=f;g.fill();g.stroke()}}
const icons={},iconOf=it=>icons[it.s+it.g+'/'+it.shop+'/'+(it.v??0)]??=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=80;
 const base=model({},null),full=model({[it.s]:it},null),key=new Set(base.map(String)),own=full.filter(b=>!key.has(String(b)));
 const z=own.map(b=>b[2]),mid=(Math.max(...z)+Math.min(...z))/2;draw3d(cv,own,.6,{head:95,top:65,bottom:75,glove:58,claw:65,shoe:80}[it.s],mid);return cv.toDataURL()})();
// ── 화면
let eqPid=null,eqTab='inv',eqFil='all',yaw=.5,spin=0;
const money=()=>C.mode==='manager'?C.clubs[C.my].money:C.wallet??0;
const price=v=>Math.round(C.mode==='manager'?v:v/5);
const spend=v=>{if(money()<v){toast('재화가 부족합니다');return false}if(C.mode==='manager')C.clubs[C.my].money-=v;else C.wallet=money()-v;return true};
const toast=t=>{const d=el(`<div class="eq-toast">${t}</div>`);root.append(d);setTimeout(()=>d.remove(),1600)};
const gain=o=>{const d=starDust(o);if(d){addDust(d);return{uid:0,up:0,...o,dust:d}}const it={uid:C.euid=(C.euid??0)+1,up:0,...o};(C.inv??=[]).push(it);return it};
const card_=it=>`<img src="${iconOf(it)}" alt=""><b>${eqName(it)}</b>${it.dust?`<small>→ 별가루 +${it.dust}</small>`:''}`;
function equip(q,it){const prev=owner_(it);if(prev)delete prev.eq[it.s];(q.eq??={})[it.s]=it.uid;buzz(30);save();render()}
function pop(html,buttons){const m=el(`<div class="sheet eq-pop"><section>${html}</section></div>`);for(const[t,fn,cls]of[...buttons,['닫기',()=>{}]]){const b=el(`<button class="${cls??''}">${t}</button>`);b.onclick=()=>{m.remove();fn();render()};m.firstChild.append(b)}root.append(m)}
function itemPop(q,it){const on=q.eq?.[it.s]===it.uid,who=owner_(it),cost=price(150*(it.g+1)*((it.up??0)+1)),rate=90-(it.up??0)*15;
 pop(`<div class="eq-big" style="--g:${EQ.grade[it.g][1]}">${card_(it)}</div><p>${EQ.grade[it.g][0]} · ${EQ.slots[it.s][0]}${who?' · '+esc(who.name)+' 착용':''}</p><p>${Object.entries(eqMod(it)).map(([n,v])=>`${n} +${v}`).join(' · ')}</p>`,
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
 Object.keys(EQ.slots).forEach((s,i)=>{const it=e[s],b=B(it?card_(it):`<span>${EQ.slots[s][0]}</span>`,()=>{if(it)setTimeout(()=>itemPop(q,it));else{eqFil=s;eqTab='inv'}},`eq-slot p${i} ${it?'full':''}`);b.dataset.slot=s;if(it)b.style.setProperty('--g',EQ.grade[it.g][1]);stage.append(b)});
 stage.append(playerStarButton(q));
 stage.append(B('📊 전체 능력치',()=>setTimeout(()=>statsPop(q)),'eq-total'));
 cv.onpointerdown=ev=>{let x=ev.clientX;cancelAnimationFrame(spin);cv.setPointerCapture(ev.pointerId);let v=0;cv.onpointermove=m=>{v=(m.clientX-x)*.012;x=m.clientX;yaw+=v;look()};
  cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null;const glide=()=>{if(Math.abs(v)<.004||!cv.isConnected)return;yaw+=v*=.93;look();spin=requestAnimationFrame(glide)};glide()}};
 const side=el('<div class="eq-side"></div>'),tabs_=el(`<div class="eq-tabs"></div>`);for(const[k,t]of[['inv','인벤토리'],['shop','상점'],['gacha','뽑기'],['skill','개인기']])tabs_.append(B(t,()=>eqTab=k,eqTab===k?'on':''));
 side.append(el(`<div class="eq-money">보유 재화 <b>◆ ${Math.round(money())}</b></div>`),tabs_);
 const grid=el('<div class="eq-grid"></div>');
 if(eqTab==='inv'){const f=el('<div class="eq-bar"></div>');for(const[k,t]of[['all','전체'],...Object.entries(EQ.slots).map(([k,v])=>[k,v[0]])])f.append(B(t,()=>eqFil=k,eqFil===k?'on':''));side.append(f);
  for(const it of C.inv.filter(i=>eqFil==='all'||i.s===eqFil).sort((a,b)=>b.g-a.g)){const n=el(`<div class="eq-item g${it.g}" style="--g:${EQ.grade[it.g][1]}">${card_(it)}<small>${owner_(it)?'착용 · '+esc(owner_(it).name):EQ.grade[it.g][0]}</small></div>`);eqDrag(n,q,it);grid.append(n)}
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
