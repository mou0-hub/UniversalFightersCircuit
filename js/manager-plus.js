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
bot=layer('bot','manager-plus',bot,botBase=>function(q){
 if(q.team<0||C?.mode!=='manager'||!C.tac?.def){q.lure=1;return botBase(q)}
 if(holder){const ours=holder.team>0;if(hadBall&&!ours)lostAt=time;hadBall=ours}
 const t=C.tac,T=TEND[q.tend],R=TUNE.role[q.tend],H=TUNE.ai.holdThink,role=q.gk?null:roleAt(q.slot),m=MIND[t.mind],attacking=(holder??last)?.team>0;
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
 TEND[q.tend]={...T,press:T.press*v.press,pass:T.pass*v.pass,drib:T.drib*v.drib,shoot:T.shoot*v.shoot,run:T.run*v.run,len:{짧은패스:v.short,긴패스:v.long}};
 TUNE.role[q.tend]={...R,guard,side,nut:nut>1?(R.nut||.6)*nut:R.nut,high:R.high+v.high,wide:R.wide*v.wide,press:R.press*v.press,run:R.run*v.run};
 TUNE.ai.holdThink=[H[0],H[1]*v.think,H[2]*v.think];
 try{botBase(q)}finally{TEND[q.tend]=T;TUNE.role[q.tend]=R;TUNE.ai.holdThink=H}
});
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
const token=(q,label)=>el(`<div class="tk"><i>${label}</i><u>${q.tend}</u><b>${ovr(q)}</b><span>${esc(q.name)}</span>${q.hurt?'<em class="fm-hurt">🚑</em>':''}</div>`);
MVIEW.msquad=function(){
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
let outIx=0;
drawTouchline=function(){
 const y=bench_.querySelector('.body')?.scrollTop??0;bench_.innerHTML='<button class="grip" aria-label="벤치 열기">‹<br>벤치</button><div class="body"></div>';
 bench_.firstChild.onclick=()=>drawer(!bench_.classList.contains('open'));
 const body=bench_.lastChild,row=t=>{body.append(el(`<h4>${t}</h4>`));return body.appendChild(el('<p></p>'))};
 const s=row('배속');for(const n of[1,2,4])tbtn(s,n+'배속',()=>simSpeed=n,simSpeed===n);
 const tb=el('<div></div>');body.append(tb);const again=()=>{sync();save();say('전술 변경');drawTouchline()};tacUI(tb,again);roleUI(tb,again);
 const a=row(`교체 · 남은 ${TUNE.sta.subs-used[1]}명`);field(1).forEach((q,i)=>tbtn(a,`${q.name} ${Math.round(q.sta*100)}%`,()=>outIx=i,i===outIx));
 const b_=row('들어올 선수');if(used[1]<TUNE.sta.subs)bench[1].forEach((r,i)=>tbtn(b_,`${r[0]} · ${r[1]}`,()=>substitute(1,field(1)[outIx],i)));
 body.scrollTop=y};
function drawer(open){if(open)drawTouchline();bench_.classList.toggle('open',open)}
let sw=null;
addEventListener('pointerdown',e=>{sw=bench_.hidden||e.target.closest('#menu')?null:[e.clientX,e.clientY,bench_.contains(e.target)]},true);
addEventListener('pointerup',e=>{if(!sw)return;const[x,y,inside]=sw,dx=e.clientX-x;sw=null;if(Math.abs(dx)<Math.abs(e.clientY-y))return;
 if(!inside&&x>innerWidth-60&&dx<-30)drawer(true);else if(inside&&dx>50)drawer(false)},true);
$('c').addEventListener('pointerdown',()=>bench_.classList.remove('open'));
watchMatch=layer('watchMatch','manager-plus',watchMatch,watchBase=>function(){sync();bench_.classList.remove('open');watchBase()});
// ── 이적 시장
let filt='전체';
const FIL={전체:()=>true,키퍼:q=>q.gk,자유계약:q=>q.club==null,'23세 이하':q=>q.age<=23,'예산 내':q=>(q.club==null?0:value(q))<=C.clubs[C.my].money};
const ROLE={주전:.95,로테이션:1.05,후보:1.2};
const talk=q=>{C.nego??={};const id=C.season+'-'+C.round;let n=C.nego[q.pid];if(n?.id!==id)n=C.nego[q.pid]={id,fee:q.club==null?0:null,left:3,wleft:3,msg:''};return n};
function detail(q){
 const m=el('<div class="sheet"><section></section></div>'),s=m.firstChild;root.append(m);
 const form={fee:Math.round(value(q)),wage:wageAsk(q,C.my),years:2,role:'로테이션'};
 const btn=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=()=>{buzz();fn()};return b};
 const num=(t,key,step)=>{const d=el(`<div class="step"><span>${t}</span></div>`);d.append(btn('−',()=>{form[key]=Math.max(1,form[key]-step);draw_()}),el(`<b>${form[key]}</b>`),btn('+',()=>{form[key]+=step;draw_()}));s.append(d)};
 function draw_(){
  const y=s.scrollTop,own=q.club===C.my,c=C.clubs[C.my];s.innerHTML=`<h3>${esc(q.name)} <em>${ovr(q)}</em></h3><p>${q.age}세 · ${q.gk?'키퍼':q.tend} · ${q.ht}cm ${q.wt}kg · ${q.club==null?'자유계약':nm(q.club)}</p><p>시장가치 ${value(q)} · 주급 ${q.wage} · 계약 ${q.years}년 · ${q.apps}경기 ${q.goals}골 · 잠재력 ${Math.max(ovr(q),q.pot-3)}~${q.pot+3} · 사기 ${Math.round(q.morale)}</p>${radar(q.stat)}<details><summary>세부 능력치</summary>${bars(q.stat)}</details>`;
  if(own){const w=wageAsk(q,C.my),bid=Math.round(value(q)*(.85+(q.pid%5)*.07));
   s.append(btn(`재계약 (주급 ${w}, 2년)`,()=>{renew(q.pid,w);save();draw_()}));
   s.append(btn('방출',()=>{if(release(q.pid)){sync();save();m.remove();render()}},'danger'));
   if(transferOpen()&&squad(C.my).length>CD.squad.min&&(!q.gk||squad(C.my).filter(p=>p.gk).length>1)){const to=C.clubs.filter(x=>x.id!==C.my&&x.money>=bid)[q.pid%5];
    if(to)s.append(btn(`${to.name}의 제안 ${bid} 수락`,()=>{c.money+=bid;to.money-=bid;q.club=to.id;news(`${q.name} → ${to.name} (${bid})`);sync();save();m.remove();render()}))}}
  else if(!transferOpen())s.append(el('<p>이적 시장이 닫혀 있습니다</p>'));
  else{const n=talk(q);s.append(el(`<h4>${n.fee==null?'1단계 · 구단과 이적료 협상':'2단계 · 선수와 계약 협상'} (자금 ${Math.round(c.money)})</h4>`));
   if(n.msg)s.append(el(`<p class="msg">${n.msg}</p>`));
   if(n.left<1||n.wleft<1)s.append(el('<p>협상 결렬. 다음 라운드 이후의 이적 기간에 다시 시도하세요</p>'));
   else if(n.fee==null){const ask=Math.round(value(q)*(1.05+q.years*.08));num('제안 이적료','fee',Math.max(10,Math.round(ask*.05)));
    s.append(btn('이적료 제안',()=>{if(squad(q.club).length<=CD.squad.min)n.msg='상대 구단: 선수가 부족해 팔 수 없습니다';
     else if(form.fee>=ask*.95){n.fee=form.fee;n.msg=`이적료 ${form.fee} 합의`}
     else{n.left--;n.msg=form.fee<ask*.6?'상대 구단: 터무니없는 금액입니다':`상대 구단 역제안: ${Math.round((ask+form.fee)/2<ask*.95?ask:(ask+form.fee)/2)}`}save();draw_()},'hot'))}
   else{num('주급','wage',Math.max(1,Math.round(form.wage*.05)));num('계약 연수','years',1);form.years=Math.min(5,form.years);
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
 for(const q of all.sort((a,b)=>ovr(b)-ovr(a)).slice(0,30))list.append(B(`${esc(q.name)} <em>${ovr(q)}</em><small>${q.gk?'키퍼':q.tend} · ${q.age}세 · ${q.club==null?'자유계약':nm(q.club)} · 가치 ${value(q)}</small>`,()=>setTimeout(()=>detail(q)),'row'))};
renderStep('manager-plus',()=>{for(const p of main.querySelectorAll('p'))if(p.textContent.includes('커스텀, 커스텀'))p.textContent=p.textContent.replace('커스텀, 커스텀',shape(C.spots)+' 포메이션')},
 ()=>{sync()});
