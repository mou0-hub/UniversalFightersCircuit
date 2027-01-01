// ===== fm-data =====
// 감독 모드 육성 데이터. 항목을 추가하면 자동 적용
const FM={
 mat:{shard:'강화 파편',core:'강화 코어',star:'보호석'},
 // +1~+10 단계: [성공률%, 비용, 파편, 코어, 실패 시 하락]
 forge:[[95,100,2,0,0],[90,150,3,0,0],[80,220,4,0,0],[70,300,5,1,0],[60,400,6,1,0],[50,550,8,2,1],[40,750,10,2,1],[30,1000,12,3,1],[20,1400,15,4,1],[12,2000,20,5,1]],
 // 개인 훈련: stats 오르는 능력치, load 주당 체력 소모
 train:{휴식:{stats:[],load:-8},공격:{stats:['슛파워','골결정력','중거리슛','커브','위치선정'],load:4},패스:{stats:['짧은패스','긴패스','판단','터치','시야'],load:3},
  피지컬:{stats:['속도','가속도','민첩','밸런스','몸싸움','지구력'],load:6},수비:{stats:['태클','슬라이딩','블로킹','적극성','반응속도','위치선정'],load:4}}
};
const mgr=c=>c.C.mode==='manager';
CD.events.push(
 {id:'sponsor',text:'지역 기업의 후원 제안',when:mgr,pick:[['받는다',{money:700,morale:-2}],['팬 행사로 대신',{fans:300}]]},
 {id:'camp',text:'전지훈련 기회',when:c=>mgr(c)&&c.club.money>800,pick:[['보낸다 (600)',{money:-600,xp:2,morale:4}],['취소',{}]]},
 {id:'rift',text:'선수단 내 불화설',when:mgr,pick:[['회식을 연다 (300)',{money:-300,morale:8}],['지켜본다',{morale:-6}]]},
 {id:'supply',text:'장비 업체의 재료 판매',when:c=>mgr(c)&&c.club.money>500,pick:[['구매 (450)',{money:-450,shard:12,core:2}],['거절',{}]]},
 {id:'charity',text:'자선 경기 초청',when:mgr,pick:[['참가',{fans:500,pop:3,star:1,morale:-3}],['불참',{}]]}
);
;
// ===== fm =====
// 감독 모드: 육성, 유스, 강화, 은퇴, 서브메뉴. 마지막에 불러옵니다
const isMgr=()=>C?.mode==='manager';
const mats=()=>C.mat??={shard:10,core:1,star:0};
const academy=()=>C.fac?.academy??0;
function intake(){
 C.youth??=[];
 for(let i=C.youth.length;i<3+(academy()>>1);i++){
  const q=makePlayer(null,{level:40+academy()*2+rint(0,6),age:rint(15,17),gk:lrnd()<.12});
  C.players.splice(C.players.indexOf(q),1);q.pot=lim(q.pot+rint(0,8+academy()*2));C.youth.push(q)}}
// 나이가 어리고 잠재력 여유와 체력이 있을수록 잘 오른다
function grow(q,stats,boost){
 if(!stats.length||ovr(q)>=q.pot)return;
 const p=(q.pot-ovr(q))/40*(q.age<22?1.4:q.age<28?1:.4)*(q.fit??100)/100*boost;
 if(lrnd()<p){const n=one(stats);q.stat[n]=lim(q.stat[n]+1);q.up=(q.up??0)+1}}
weekStep('fm',()=>{intake();
 for(const q of squad(C.my)){const t=FM.train[q.plan??'휴식']??FM.train.휴식;q.fit=lim(q.fit-t.load,30,100);grow(q,t.stats,(.8+facLv('training')*.06)*youthBoost(q))}
 for(const q of C.youth)grow(q,Object.keys(q.stat),1+academy()*.12);
 const g=C.schedule[C.round].find(m=>m.h===C.my||m.a===C.my),s=g?.score,win=s&&(g.h===C.my?s[0]>s[1]:s[1]>s[0]),m=mats();
 const shard=rint(2,4)+(win?3:0);m.shard+=shard;if(lrnd()<(win?.45:.2))m.core++;if(win&&lrnd()<.15)m.star++});
seasonStep('fm',kept=>{
 if(!kept)return;const{before}=kept;
 C.legends??=[];
 for(const q of before)if(!C.players.includes(q)){C.legends.unshift({name:q.name,age:q.age,ovr:ovr(q),apps:q.apps,goals:q.goals,season:C.season-1});news(`${q.name} 은퇴 (${q.age}세)`)}
 C.youth=(C.youth??[]).filter(q=>++q.age<=19);intake()},
 ()=>{if(C?.mode!=='manager')return;
 const before=squad(C.my);
 return{before}});
const chooseBase=choose;
choose=function(i){
 const f=CD.events.find(e=>e.id===C.pending[0])?.pick[i]?.[1];
 if(!chooseBase(i))return false;
 if(isMgr())for(const k in FM.mat)if(f[k])mats()[k]+=f[k];
 save();return true};
// ── 강화소
function forge(it,guard){const s=FM.forge[it.up??0];if(s)ask(`<b>${eqName(it)}</b> 강화<br>비용 ${s[1]} · 파편 ${s[2]} · 코어 ${s[3]}${guard?' · 보호석 1':''}`,()=>forgeNow(it,guard))}
function forgeNow(it,guard){
 const lv=it.up??0,step=FM.forge[lv],m=mats(),c=C.clubs[C.my];if(!step)return;
 const[rate,cost,shard,core,down]=step;
 if(c.money<cost||m.shard<shard||m.core<core||(guard&&!m.star))return toast('자금이나 재료가 부족합니다');
 c.money-=cost;m.shard-=shard;m.core-=core;if(guard)m.star--;
 if(Math.random()*100<rate+(it.fail??0)){it.up=lv+1;it.fail=0;toast(`✨ +${it.up} 강화 성공`)}
 else{it.fail=(it.fail??0)+3;if(down&&!guard)it.up=lv-1;toast(down&&!guard?'실패: 한 단계 하락':'강화 실패')}
 buzz(40);save()}
let guardOn=false,pickUid=null;
function forgeView(){
 const m=mats(),inv=C.inv??[];
 main.append(el(`<div class="chips">${Object.entries(FM.mat).map(([k,n])=>`<span>${n} <b>${m[k]}</b></span>`).join('')}<span>자금 <b>${Math.round(C.clubs[C.my].money)}</b></span></div>`));
 if(!inv.length){card('강화할 장비 없음','<p>장비 화면에서 먼저 장비를 얻으세요. 재료는 경기를 치르면 쌓입니다</p>');return}
 const it=inv.find(x=>x.uid===pickUid)??inv[0],step=FM.forge[it.up??0],c=card(eqName(it),`<p>${Object.entries(eqMod(it)).map(([n,v])=>`${n} +${v}`).join(' · ')}</p>`);
 if(step){const rate=Math.min(100,step[0]+(it.fail??0));
  c.append(el(`<div class="fm-bar"><i style="width:${rate}%"></i><b>성공 ${rate}%</b></div>`),el(`<p>비용 ${step[1]} · 파편 ${step[2]} · 코어 ${step[3]}${step[4]?' · 실패 시 1단계 하락':''}</p>`));
  c.append(B(`보호석 ${guardOn?'사용 중':'사용 안 함'}`,()=>guardOn=!guardOn,guardOn?'on':''),B(`+${(it.up??0)+1} 강화`,()=>forge(it,guardOn&&step[4]),'hot'))}
 else c.append(el('<p>최고 단계입니다</p>'));
 const list=card('보유 장비');for(const x of inv)list.append(B(eqName(x),()=>pickUid=x.uid,x===it?'on':''))}
// ── 육성 화면
const bar=(t,v,max=99)=>`<div class="fm-bar"><i style="width:${Math.min(100,v/max*100)}%"></i><b>${t} ${Math.round(v)}</b></div>`;
const GROW={
 훈련(){for(const q of squad(C.my)){const c=card(`${esc(q.name)} · ${tovr(q)}`,`<p>${q.age}세 · 잠재 ${q.pot} · 훈련 성장 +${q.up??0}${q.age>=33?' · 은퇴 임박':''}</p>${bar('체력',q.fit,100)}`),r=el('<div class="fm-chips"></div>');
   for(const n in FM.train)r.append(B(n,()=>{q.plan=n;save()},(q.plan??'휴식')===n?'on':''));c.append(r)}},
 유스(){intake();save();card('유스 아카데미',`<p>${academy()}단계. 19세를 넘기면 팀을 떠납니다</p>`);
  for(const q of C.youth){const c=card(`${esc(q.name)} <em>${ovr(q)}</em>`,`<p>${q.age}세 · ${q.gk?'키퍼':q.tend} · 잠재 ${q.pot}</p>${bar('성장',ovr(q),q.pot)}`);
   c.append(B('1군 승격',asking(`${q.name} 1군 승격`,()=>{if(squad(C.my).length>=CD.squad.max)return toast('선수단이 가득 찼습니다');C.youth.splice(C.youth.indexOf(q),1);Object.assign(q,{club:C.my,years:3,wage:wageAsk(q,C.my)});C.players.push(q);news(`${q.name} 1군 승격`);save()}),'hot'))}},
 강화:forgeView,
 '은퇴·전설'(){const l=C.legends??[];card('명예의 전당',l.map(p=>`<p><b>${esc(p.name)}</b> ${p.season}시즌 은퇴, ${p.age}세, 종합 ${p.ovr}, ${p.apps}경기 ${p.goals}골</p>`).join('')||'<p>아직 은퇴한 선수가 없습니다</p>')}
};
// ── 서브메뉴: 탭 또는 좌우 밀기
const fmTab={mgrow:0,mhome:0,club:0};
function fmTabs(v,names){const t=el('<div class="fm-tabs"></div>');names.forEach((n,i)=>t.append(B(n,()=>{fmTab[v]=i;main.scrollTop=0},fmTab[v]===i?'on':'')));main.prepend(t)}
MVIEW.mgrow=()=>{const names=Object.keys(GROW);GROW[names[fmTab.mgrow]]();fmTabs('mgrow',names)};
const PAGES={mhome:{경기:/다음/,순위:/순위/,컵:/컵/,소식:/소식/},club:{시설:/시설|경기장|훈련장|의무실|유스/,기록:/기록/,메뉴:/메뉴/}};
function pageSections(v){const groups=PAGES[v],all=[...main.querySelectorAll(':scope>section')];if(C.pending.length)return;
 const names=Object.keys(groups),of=s=>names.findIndex(n=>groups[n].test(s.querySelector('h2,h3')?.textContent??''));
 fmTab[v]??=0;for(const s of all){const i=of(s);if((i<0?0:i)!==fmTab[v])s.remove()}fmTabs(v,names)}
let tabSwipe=null;
main.addEventListener('pointerdown',e=>tabSwipe=isMgr()&&!e.target.closest('button,input,select,.board,canvas')?[e.clientX,e.clientY]:null);
main.addEventListener('pointerup',e=>{if(!tabSwipe)return;const dx=e.clientX-tabSwipe[0],dy=e.clientY-tabSwipe[1];tabSwipe=null;
 const n=main.querySelectorAll('.fm-tabs button').length;if(!n||Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;
 fmTab[mtab]=(fmTab[mtab]+(dx<0?1:n-1))%n;render()});
renderStep('fm',()=>{const on=appScreen==='manager'&&!!C;root.classList.toggle('fm',on);});
render();
;
// ===== fm-plan =====
// 주간 훈련 일정, 리그 캘린더, 강화소 화면. fm.js 다음에 불러옵니다
const DAYS=['월','화','수','목','금'];
// 훈련 추가: 항목을 넣으면 자동 적용. load 피로(음수는 회복)
const LESSON={
 '휴식':{icon:'🛌',load:-4,stats:[]},
 '슛 연습':{icon:'🎯',load:3,stats:['슛파워','골결정력','중거리슛','커브','위치선정']},
 '패스 게임':{icon:'🔁',load:2,stats:['짧은패스','긴패스','판단','터치','시야']},
 '스프린트':{icon:'⚡',load:4,stats:['속도','가속도','민첩']},
 '웨이트':{icon:'🏋️',load:4,stats:['몸싸움','밸런스','지구력']},
 '수비 전술':{icon:'🛡️',load:3,stats:['태클','슬라이딩','블로킹','적극성','반응속도','위치선정']}
};
// 특성: lesson 훈련을 n번 성공하면 획득
const TRAIT=[['감아차기 장인','슛 연습',20,'커브'],['원터치 피니셔','슛 연습',20,'골결정력'],['중거리 한 방','슛 연습',20,'중거리슛'],['먼 포스트 침투','슛 연습',20,'적극성'],['조율사','패스 게임',20,'판단'],['킬패서','패스 게임',20,'긴패스'],['내려오는 플레이메이커','패스 게임',20,'짧은패스'],['2대1 단짝','패스 게임',20,'짧은패스'],['번개발','스프린트',20,'가속도'],['끝까지 추격','스프린트',20,'적극성'],['오버래핑','스프린트',20,'속도'],['역습의 선봉','스프린트',20,'가속도'],['철벽 체구','웨이트',20,'몸싸움'],['포스트 플레이','웨이트',20,'밸런스'],['읽는 수비','수비 전술',20,'반응속도'],['몸 던지는 블로커','수비 전술',20,'적극성'],['수비 가담','수비 전술',20,'적극성'],['뒤 지킴이','수비 전술',20,'판단'],['전방 압박꾼','수비 전술',20,'적극성']];
const TRAIT_MAX=2;
// 특성 단계(1~3): 얻은 뒤 해당 훈련을 20번 성공할 때마다 오른다
const traitStep=(p,[t,l,n])=>Math.min(3,1+Math.floor(Math.max(0,(p.done?.[l]??0)-(p.got?.[t]??n))/n));
function traitLv(q,name){const p=typeof C!='undefined'&&C?.players?.find(o=>o.pid===q.pid);return p&&p.traits?.slice(0,TRAIT_MAX).includes(name)?traitStep(p,TRAIT.find(a=>a[0]===name)):0}
// 어떤 특성이 잘 나오는가: 성향과 포지션
const TRAIT_TEND={스트라이커:['원터치 피니셔','번개발','먼 포스트 침투','포스트 플레이'],슈터:['감아차기 장인','중거리 한 방','원터치 피니셔'],드리블러:['2대1 단짝','역습의 선봉','감아차기 장인'],
 커맨더:['조율사','킬패서','내려오는 플레이메이커'],파이터:['철벽 체구','전방 압박꾼','몸 던지는 블로커'],허슬러:['끝까지 추격','수비 가담','오버래핑']};
const TRAIT_POS={공격:['원터치 피니셔','먼 포스트 침투','전방 압박꾼','번개발'],미들:['조율사','2대1 단짝','수비 가담','내려오는 플레이메이커'],수비:['읽는 수비','뒤 지킴이','몸 던지는 블로커','오버래핑']};
// 선수와 특성마다 정해진 값이라 다시 불러와도 결과가 같다
const traitSeed=(q,t)=>{let h=2166136261;for(const c of q.pid+t+(q.name??''))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h=Math.imul(h^(h>>>15),2246822519)>>>0;return((h^(h>>>13))>>>0)/4294967296};
// 초기 능력치에서 강한 분야일수록, 성향·포지션에 맞을수록 잘 나온다. 맞지 않아도 가끔 나온다
function drawTrait(q,lesson){
 const base=q.base??q.stat,all=Object.values(base),mean=all.reduce((a,v)=>a+v,0)/all.length,pos=roleOf(q)[1];
 const weight=([t,,,st])=>Math.exp(((base[st]??mean)-mean)/8)*(TRAIT_TEND[q.tend]?.includes(t)?2.5:1)*(Object.entries(TRAIT_POS).some(([k,v])=>pos.includes(k)&&v.includes(t))?1.6:1);
 return TRAIT.filter(a=>a[1]===lesson&&!q.traits.includes(a[0])).map(a=>({a,k:traitSeed(q,a[0])**(1/weight(a))})).sort((x,y)=>y.k-x.k)[0]?.a}
// 훈련 성공 20번마다 그 훈련 계열에서 하나씩. 두 개를 얻으면 끝
function gainTraits(q){
 if(q.gk)return;
 for(const l of new Set(TRAIT.map(a=>a[1]))){
  const have=q.traits.filter(t=>TRAIT.find(a=>a[0]===t)?.[1]===l).length;
  if(q.traits.length>=TRAIT_MAX||have>=Math.floor((q.done[l]??0)/20))continue;
  const a=drawTrait(q,l);if(!a)continue;const[t,,,st]=a;
  q.traits.push(t);(q.got??={})[t]=q.done[l];q.stat[st]=lim(q.stat[st]+4);news(`${q.name} 특성 발현: ${t}`)}}
const PLAN={슈터:['슛 연습','스프린트','슛 연습','휴식','패스 게임'],스트라이커:['슛 연습','웨이트','스프린트','휴식','슛 연습'],커맨더:['패스 게임','수비 전술','패스 게임','휴식','슛 연습'],
 드리블러:['스프린트','패스 게임','스프린트','휴식','슛 연습'],파이터:['웨이트','수비 전술','웨이트','휴식','수비 전술'],기본:['수비 전술','패스 게임','스프린트','휴식','웨이트']};
const rec=q=>[...(PLAN[q.tend]??PLAN.기본)];
const weekPlan=q=>q.days??=rec(q);
weekStep('fm-plan',()=>{C.prep=true;delete C.week},
 ()=>{for(const q of squad(C.my))delete q.plan});
// ── 훈련 주간: 경기 뒤에는 훈련·휴식·건너뛰기 중 하나를 골라야 다음 경기가 열린다
// 선택 추가: 항목을 넣으면 홈 버튼에 자동 반영
const PREP={
 '🏋️ 훈련 진행':{get desc(){return C.week?.day?`${DAYS[C.week.day]??'금'}요일부터 이어서 · ${C.week.day}/5일 진행`:'하루에 한 명씩 직접 지도. 나머지는 팀 훈련'},run(){openDay();return null}},
 '🛌 전원 휴식':{desc:'성장은 없고 체력 +25, 사기 +4',run(list){if(C.week?.day){toast('이번 주 훈련이 진행 중입니다');return null}for(const q of list){q.fit=lim(q.fit+25,30,100);q.morale=lim((q.morale??70)+4,0,100);q.log=[];if(q.hurt>0)q.hurt--}return'휴식 완료: 체력과 사기 회복'}},
 '⏭ 건너뛰기':{desc:'추가 효과 없이 다음 경기 준비',run(list){if(C.week?.day){toast('남은 요일은 자동 진행으로 넘겨 주세요');return null}for(const q of list){q.log=[];if(q.hurt>0)q.hurt--}return'훈련 주간을 건너뜀'}}
};

function homePrep(){if(!C.prep)return;
 main.querySelector(':scope>.dock')?.remove();if(C.pending.length||(fmTab.mhome??0)!==0)return;
 const list=squad(C.my),avg=Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length),hurt=list.filter(q=>q.hurt).length;
 const c=card('📋 훈련 주간',`<p>이번 주를 마쳐야 다음 경기가 열립니다</p>${bar('평균 체력',avg,100)}<p>부상 ${hurt}명</p>`);c.classList.add('fm-prep');
 for(const[n,p]of Object.entries(PREP))c.append(B(`${n}<small>${p.desc}</small>`,()=>{const done=p.run(squad(C.my));if(done!=null){note=done;C.prep=false;save()}},n.includes('훈련')?'hot':''));
 main.querySelector('.fm-tabs').after(c)}
// ── 훈련 화면: 선수 → 훈련 선택 → 요일에 배치
let trainPid=null,brush='슛 연습';
GROW.훈련=()=>{
 const list=squad(C.my),q=list.find(x=>x.pid===trainPid)??list[0],days=weekPlan(q);
 const who=el('<div class="gr-pick"></div>');for(const x of list)who.append(B(`<b>${tovr(x)}</b>${esc(x.name)}<small>${x.hurt?'🚑':'체력 '+Math.round(x.fit)}${x.point?' ⭐':''}</small>`,()=>trainPid=x.pid,x===q?'on':''));main.append(who);
 const face=(x,w,h)=>{const ch=charOf(x);return portrait(ch??{id:'',tend:x.tend,ht:x.ht??176,wt:x.wt??70},w,h,ch?x:{pid:x.pid,tend:x.tend,ht:x.ht,wt:x.wt,look:{},kit:{shirt:'#c8363c'}})};
 if(typeof portrait==='function')list.forEach((x,i)=>who.children[i].prepend(face(x,64,80)));
 const c=card(`${esc(q.name)} 주간 일정`),top=el(`<div class="gr-hero"><figure></figure><div><p>${q.age}세 · ${q.tend}${q.hurt?` · 부상 ${q.hurt}주`:''}</p><p class="gr-ovr">종합 <b>${tovr(q)}</b> / 잠재 ${q.pot}</p>${bar('체력',q.fit,100)}</div></div>`),wk=el('<div class="fm-week"></div>');c.append(top);
 if(typeof portrait==='function')top.firstChild.append(face(q,104,128));
 // 남은 요일을 팀 훈련으로 가정해 체력을 이어서 계산 (개인 지도를 하면 더 지칩니다)
 let fit=q.fit;const from=C.week?.day??0,risky=days.map((n,i)=>{if(i<from||q.hurt)return false;fit=dtFit(fit,LESSON[n],1);return dtRisk(q,LESSON[n],fit)});
 days.forEach((n,i)=>wk.append(B(`<small>${DAYS[i]}</small><i>${LESSON[n].icon}</i><b>${n}</b><em>${q.log?.[i]??''}</em>${risky[i]?'<small class="risk">⚠위험</small>':''}`,()=>{days[i]=brush;save()})));c.append(wk);
 c.append(B('추천 일정',()=>{q.days=rec(q);save()}),B('전원 추천 일정',()=>{for(const x of list)x.days=rec(x);save()},'hot'));
 const p=card('훈련 고르기 → 요일 누르기');for(const[n,l]of Object.entries(LESSON))p.append(B(`${l.icon} ${n}<small>${l.stats.join(' · ')||'체력 회복'} · 피로 ${l.load}</small>`,()=>brush=n,brush===n?'on':''));
 const g=card('성장',`<p>지난 주 결과: 대 대성공, 성 성공, 실 실패</p><p>특성: ${q.traits?.join(', ')||'없음'}</p>${[...new Set(TRAIT.map(a=>a[1]))].map(l=>bar(l+' 성공',q.done?.[l]??0,60)).join('')}`);
 if(q.point){g.append(el(`<p><b>⭐ 특별 포인트 ${q.point}</b> · 올릴 능력치를 고르세요</p>`));for(const s of new Set(days.flatMap(n=>LESSON[n].stats)))g.append(B(`${s} <em>${q.stat[s]}</em>`,()=>{q.stat[s]=lim(q.stat[s]+1);q.point--;save()}))}};
// ── 강화소: 장비 사진 중심
const gcol=it=>EQ.grade[it.shop!=null?0:it.g][1];
GROW.강화=()=>{
 const m=mats(),inv=C.inv??[];
 main.append(el(`<div class="chips">${Object.entries(FM.mat).map(([k,n])=>`<span>${n} <b>${m[k]}</b></span>`).join('')}<span>자금 <b>${Math.round(C.clubs[C.my].money)}</b></span></div>`));
 if(!inv.length){card('강화할 장비 없음','<p>선수 화면에서 장비를 먼저 얻으세요</p>');return}
 const it=inv.find(x=>x.uid===pickUid)??inv[0],lv=it.up??0,step=FM.forge[lv],own=owner_(it);
 const c=card(eqName(it),`<div class="fm-hero" style="border-color:${gcol(it)}"><img src="${iconOf(it)}" alt=""><b>+${lv}</b></div><p>${EQ.slots[it.s][0]} · ${own?esc(own.name)+' 착용':'미착용'}</p><p>${Object.entries(eqMod(it)).map(([n,v])=>`${n} +${v}`).join(' · ')}</p>`);
 if(step){const rate=Math.min(100,step[0]+(it.fail??0));c.append(el(`<div>${bar(`+${lv+1} 성공률 %`,rate,100)}<p>비용 ${step[1]} · 파편 ${step[2]} · 코어 ${step[3]}${step[4]?' · 실패 시 하락':''}</p></div>`));
  c.append(B(guardOn?'🛡 보호석 사용':'보호석 미사용',()=>guardOn=!guardOn,guardOn?'on':''),B(`+${lv+1} 강화`,()=>forge(it,guardOn&&step[4]),'hot'))}
 for(const[t,fn]of starButtons(it))c.append(B(t,fn));
 const list=card('보유 장비'),grid=el('<div class="fm-items"></div>');list.append(grid);
 const groups=stacks(inv),sel=groups.find(([x])=>x===it);if(!sel){const g=groups.find(([x])=>!owner_(x)&&!owner_(it)&&idOf(x)===idOf(it)&&(x.up??0)===(it.up??0)&&(x.star??1)===(it.star??1)&&(x.fail??0)===(it.fail??0));if(g)g[0]=it}
 for(const[x,cnt]of groups){const b=B(`<img src="${iconOf(x)}" alt=""><b>+${x.up??0} ★${x.star??1}</b><small>${EQ.slots[x.s][1]}<br>${owner_(x)?esc(owner_(x).name):'미착용'}</small>${cnt>1?`<em class="cnt">×${cnt}</em>`:''}`,()=>pickUid=x.uid,x===it?'on':'');b.dataset.uid=x.uid;grid.append(b)}};
// ── 캘린더: 3월 첫 주부터 라운드마다 1주
const dayOf=r=>{const d=new Date(2027,2,6+r*7);return`${d.getMonth()+1}월 ${d.getDate()}일`};
const myGame=r=>C.schedule[r].find(m=>m.h===C.my||m.a===C.my);
const isWindow=r=>r===0||r===CD.halfSeason;
MVIEW.cal=()=>{calBase();calStyle();calOwner()};
const calBase=()=>{
 const names=['일정','다음 상대','시즌 목표'];fmTab.cal??=0;
 if(fmTab.cal===0){const next=[0,CD.halfSeason].find(r=>r>C.round);
  card(`${C.season}시즌 · 오늘 ${dayOf(C.round)}`,`<p>${transferOpen()?'🟢 이적시장 열림':next!=null?`🔒 이적시장: ${dayOf(next)} 개장 (${next-C.round}주 뒤)`:'🔒 이적시장: 다음 시즌 개막 때'}</p>`);
  const c=card('전체 일정');C.schedule.forEach((_,r)=>{const m=myGame(r),home=m.h===C.my,s=m.score,d=s?(home?s[0]-s[1]:s[1]-s[0]):null;
   c.append(el(`<div class="fm-fix${r===C.round?' now':''}"><time>${dayOf(r)}<small>${r+1}R</small></time><b>${home?'홈':'원정'} · ${nm(home?m.a:m.h)}<small>${[CD.cup.rounds[r]&&'🏆 컵 '+CD.cup.rounds[r],isWindow(r)&&'💱 이적시장'].filter(Boolean).join(' · ')}</small></b><span class="${d==null?'':d>0?'w':d<0?'l':'d'}">${s?`${home?s[0]:s[1]}:${home?s[1]:s[0]} ${d>0?'승':d<0?'패':'무'}`:r===C.round?'다음':'예정'}</span></div>`))})}
 else if(fmTab.cal===1){const m=myGame(C.round),id=m.h===C.my?m.a:m.h,t=standings(),i=t.findIndex(x=>x.id===id),r=t[i],foe=squad(id).sort((a,b)=>tovr(b)-tovr(a)),avg=l=>Math.round(l.reduce((s,q)=>s+tovr(q),0)/(l.length||1));
  card(`${dayOf(C.round)} ${m.h===C.my?'홈':'원정'} vs ${nm(id)}`,`<p>${i+1}위 · ${r.w}승 ${r.d}무 ${r.l}패 · 득실 ${r.gf}:${r.ga}</p>${bar('우리 전력',avg(squad(C.my)))}${bar('상대 전력',avg(foe))}`);
  card('경계 선수',foe.slice(0,3).map(q=>`<p><b>${esc(q.name)}</b> ${tovr(q)} · ${q.gk?'키퍼':q.tend} · ${q.goals}골</p>`).join(''))}
 else{const rank=standings().findIndex(x=>x.id===C.my)+1;card('구단주 목표',`<p>리그 4위 이내. 현재 ${rank}위</p><p>달성하면 지원금 1500, 실패하면 팬 500 감소</p>`)}
 fmTabs('cal',names)};
seasonStep('fm-plan',kept=>{
 if(!kept)return;const{ok}=kept;
 const c=C.clubs[C.my];if(ok)c.money+=1500;else c.fans=Math.max(500,c.fans-500);news(ok?'구단주 목표 달성 (+1500)':'구단주 목표 실패')},
 ()=>{if(C?.mode!=='manager')return;
 const ok=standings().findIndex(x=>x.id===C.my)<goalRank();
 return{ok}});
render();
// ── 선수 상태. 컨디션 단계는 [체력 하한, 이름, 색] 항목을 추가하면 자동 적용
const COND=[[90,'최상','#138a52'],[75,'좋음','#3a9d23'],[55,'보통','#c98a00'],[0,'지침','#d23b45']];
const condOf=q=>q.hurt?[0,'부상','#d23b45']:COND.find(c=>q.fit>=c[0]);
const moodOf=v=>v>=80?'😄 좋음':v>=55?'🙂 보통':'😟 불만';
const badge=q=>{const[,n,col]=condOf(q);return`<span class="fm-badge" style="background:${col}">${n}</span>`};
function statusPop(q){
 const m=el('<div class="sheet"><section></section></div>'),s=m.firstChild,back=C.round+(q.hurt??0),n=r=>(q.log??[]).filter(x=>x===r).length;
 s.innerHTML=`<h3>${esc(q.name)} <em>${tovr(q)}</em> ${badge(q)}</h3><p class="sq-role">포지션 <b>${roleOf(q)[0]}</b> · 성향 <b>${q.tend}</b></p><p>${q.age}세 · ${q.ht}cm ${q.wt}kg</p>
 ${q.hurt?`<div class="fm-injury"><b>🚑 부상: ${q.hurt}주 남음</b><br>${back<C.schedule.length?`${dayOf(back)}쯤 복귀 예정`:'다음 시즌 복귀 예정'} · 회복 중에는 훈련 불가</div>`:''}
 ${bar('체력',q.fit,100)}${bar('사기',q.morale??70,100)}<p>${moodOf(q.morale??70)} · 시즌 ${q.apps}경기 ${q.goals}골</p><p>주급 ${q.wage} · 계약 ${q.years}년 · 잠재 ${q.pot}</p>
 <p>지난 훈련: ${q.log?.length?`대성공 ${n('대')} · 성공 ${n('성')} · 실패 ${n('실')}`:'없음'}</p><p>특성: ${q.traits?.join(', ')||'없음'}</p>
 ${legend()}<div class="fm-stats">${Object.keys(stat).map(k=>`<span>${k}<i>${q.delta?.[k]?'▲'+q.delta[k]:''}</i><b>${gstat(q)[k]??70}${gstat(q)[k]>(q.stat[k]??70)?`<small>+${gstat(q)[k]-(q.stat[k]??70)}</small>`:''}</b></span>`).join('')}</div>`;
 const btn=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=()=>{m.remove();fn();render()};s.append(b)};
 btn('훈련 일정',()=>{trainPid=q.pid;mtab='mgrow';fmTab.mgrow=0});btn('계약 · 이적 관리',()=>setTimeout(()=>detail(q)));btn('닫기',()=>{},'hot');root.append(m)}
function statusView(){
 const xi=slots(lineup(C.my)),gk=lineup(C.my).gk,starts=q=>q===gk||xi.includes(q),list=squad(C.my).sort((a,b)=>starts(b)-starts(a)||tovr(b)-tovr(a));
 main.append(el(`<div class="fm-sum"><span>평균 체력 <b>${Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length)}</b></span><span>부상 <b>${list.filter(q=>q.hurt).length}</b></span><span>지침 <b>${list.filter(q=>!q.hurt&&q.fit<55).length}</b></span></div>`));
 const g=el('<div class="fm-squad"></div>');main.append(g);
 for(const q of list)g.append(B(`${q.hurt?`<span class="fm-flag">🚑 ${q.hurt}주</span>`:''}<b>${esc(q.name)} <em>${tovr(q)}</em></b><small>${roleOf(q)[0]} · ${q.tend} · ${q.age}세</small>${bar('체력',q.fit,100)}<span>${badge(q)} ${moodOf(q.morale??70)}</span>`,()=>statusPop(q),q.hurt?'hurt':''))}
function squadTabs(){
 const t=fmTab.msquad??=0;
 const bats=[...main.querySelectorAll(':scope>section')].find(s=>s.querySelector('h3')?.textContent==='채 장착');
 if(t===0){main.innerHTML='';statusView()}else if(t===1)bats?.remove();else for(const x of[...main.children])if(x!==bats)x.remove();
 fmTabs('msquad',['선수 상태','포메이션·전술','채 장착'])}
// ── 능력치 색: [하한, 색, 이름] 구간을 추가하면 자동 적용
const TIER=[[100,'#e5383b','100+'],[90,'#e07b00','90'],[80,'#2456c8','80'],[70,'#138a52','70'],[60,'#111111','60'],[50,'#8a8f98','50'],[0,'#a9786b','~49']];
const tierOf=v=>TIER.find(t=>v>=t[0]);
const legend=()=>`<p class="fm-legend">${[...TIER].reverse().map(t=>`<em>${t[2]}</em>`).join('')}</p>`;
function paint(){for(const n of root.querySelectorAll('em,.tk b,.fm-stats b')){const t=n.textContent.trim(),v=parseInt(t);
 if(!/^(\d+\+?|~49)$/.test(t))continue;const col=tierOf(t==='~49'?0:v)[1];if(n.dataset.col===col)continue;n.dataset.col=col;n.classList.add('fm-n');n.style.color=col}}
new MutationObserver(paint).observe(root,{childList:true,subtree:true});paint();
;
// ===== daily-train =====
// 하루 한 명 지도 훈련. fm-plan.js 뒤에 불러옵니다. 수치는 DT에서 조절
const DT={
 solo:3,        // 지도받는 선수의 성장 배수
 team:.55,      // 나머지 팀 훈련 성장 배수
 soloLoad:1.5,  // 개인 지도 피로 배수
 repeat:.5,     // 이틀 연속 지도하면 성장이 이만큼으로
 repeatLoad:4,  // 연속 지도 추가 피로
 auto:.75       // 자동 진행 때의 지도 성장 비율
};
const dtWeek=()=>C.week??={day:0,picks:[],before:{},team:0};
const dtBefore=q=>{const w=dtWeek();if(!w.before[q.pid]){w.before[q.pid]={...q.stat,hurt:q.hurt>0,ovr:ovr(q)};q.log=[];q.delta={};q.prog??={};q.done??={};q.traits??=[];q.base??={...q.stat}}return w.before[q.pid]};
// 부상 위험: 훈련을 마친 뒤 체력과 그날 부상이 날 수 있는지. 판정(dtTrain)과 화면 표시가 같이 씁니다
const dtFit=(fit,l,load)=>lim(fit-(l.load>0?l.load*load:l.load),30,100);
const dtRisk=(q,l,fit)=>l.stats.length>0&&fit<80&&squad(q.club).filter(x=>x.hurt).length<2;
// 선수 한 명의 하루. factor 성장 배수, load 피로 배수
function dtTrain(q,name,factor,load){
 const l=LESSON[name]??LESSON.휴식,d=dtBefore(q);
 if(d.hurt||q.hurt>0)return{res:'부상',gain:[]};
 q.fit=dtFit(q.fit,l,load*(l.load>0?1-facLv('training')*.03:1));
 if(!l.stats.length){q.log.push('휴');return{res:'휴',gain:[]}}
 if(dtRisk(q,l,q.fit)&&lrnd()<l.load*load*(100-q.fit)/14000*(1-facLv('medical')*.06)){q.hurt=lrnd()<facLv('medical')*.08?1:rint(1,2);q.log.push('부상');news(`${q.name} 훈련 중 부상 (${q.hurt}주)`);return{res:'부상',gain:[]}}
 const good=q.fit/100*(.5+(q.morale??70)/200)+facLv('training')*.02,roll=lrnd(),res=roll<good*.2?'대':roll<good?'성':'실';q.log.push(res);
 if(res==='실')return{res,gain:[]};
 q.done[name]=(q.done[name]??0)+1;
 const s=one(l.stats),gain=[];
 q.prog[s]=(q.prog[s]??0)+(res==='대'?2:1)*factor*Math.min(1,Math.max(0,q.pot-ovr(q))/15)*(q.age<22?.3:q.age<28?.2:.08)*(1+facLv('training')*.06)*youthBoost(q);
 while(q.prog[s]>=1){q.prog[s]--;q.stat[s]=lim(q.stat[s]+1);q.up=(q.up??0)+1;if(q.up%5===0)q.point=(q.point??0)+1;gain.push(s)}
 return{res,gain,stat:s}}
// 하루 진행: 지도 선수 + 나머지 팀 훈련
function dtDay(pid,name,auto){
 const w=dtWeek(),list=squad(C.my),q=list.find(x=>x.pid===pid),again=q&&w.picks.at(-1)===pid;
 let solo=null;
 if(q){if(again)q.fit=lim(q.fit-DT.repeatLoad*(facLv('training')>=10?.5:1),30,100);solo=dtTrain(q,name,DT.solo*(again?(facLv('training')>=10?(1+DT.repeat)/2:DT.repeat):1)*(auto?DT.auto:1),DT.soloLoad)}
 for(const x of list)if(x!==q)w.team+=dtTrain(x,weekPlan(x)[w.day]??'휴식',DT.team,1).gain.length;
 w.picks.push(q?pid:null);w.day++;save();
 return{q,solo,again,name}}
// 자동 선택: 어제와 다른 선수 중 성장 여유와 체력이 큰 선수
const dtAutoPick=()=>squad(C.my).filter(q=>!q.hurt).sort((a,b)=>{const v=q=>Math.max(0,q.pot-ovr(q)+1)*q.fit*(dtWeek().picks.at(-1)===q.pid?.3:1);return v(b)-v(a)})[0];
function dtFinish(){
 const w=dtWeek(),list=squad(C.my);
 for(const q of list){const d=dtBefore(q);
  if(d.hurt){q.hurt=Math.max(0,q.hurt-1);q.fit=Math.min(q.fit,55)}
  gainTraits(q);
  q.delta={};for(const k in q.stat)if(q.stat[k]>d[k])q.delta[k]=q.stat[k]-d[k]}
 const grew=list.filter(q=>Object.keys(q.delta).length),hurt=list.filter(q=>q.hurt);
 note=`훈련 주간 완료: ${grew.length}명 성장${grew.length?' ('+grew.map(q=>`${q.name} +${Object.values(q.delta).reduce((a,v)=>a+v,0)}`).join(', ')+')':''}${hurt.length?' · 부상 '+hurt.map(q=>q.name).join(', '):''}`;
 delete C.week;C.prep=false;save()}
const DT_RES={대:'✨ 대성공!',성:'성공',실:'실패',휴:'휴식',부상:'🚑 부상'};
function openDay(){
 document.querySelector('.dt-back')?.remove();
 const box=el('<div class="dt-back"><section></section></div>'),s=box.firstChild;root.append(box);
 const add=(to,html,fn)=>{const n=el(html);if(fn)n.onclick=fn;to.append(n);return n};
 const close=()=>{box.remove();render()};
 const head=title=>{const w=dtWeek();s.innerHTML=`<h3>${title}</h3>`;const strip=add(s,'<div class="dt-days"></div>');
  DAYS.forEach((d,i)=>{const q=C.players.find(x=>x.pid===w.picks[i]);add(strip,`<div class="${i<w.day?'done':i===w.day?'now':''}"><b>${d}</b><small>${q?esc(q.name):i<w.day?'팀':''}</small></div>`)})};
 const finish=()=>{dtFinish();close()};
 const rest=()=>{while(dtWeek().day<DAYS.length){const q=dtAutoPick();dtDay(q?.pid,q?weekPlan(q)[dtWeek().day]:'휴식',true)}finish()};
 const pickPlayer=()=>{const w=dtWeek();head(`${DAYS[w.day]}요일 · 누구를 지도할까요?`);
  const g=add(s,'<div class="dt-grid"></div>');
  for(const q of squad(C.my)){const b=add(g,`<button><b>${esc(q.name)}</b> <em>${tovr(q)}</em><small>${q.age}세 · ${q.pot<=tovr(q)?'성장 완료':'잠재 '+q.pot} · 체력 ${Math.round(q.fit)}</small><small>${q.hurt?'🚑 부상':w.picks.at(-1)===q.pid?'어제 지도함 · 효과 감소':''}</small></button>`,()=>pickLesson(q));b.disabled=q.hurt>0}
  add(s,'<button>남은 요일 자동 진행</button>',rest);add(s,'<button>나중에 이어서</button>',close)};
 const pickLesson=q=>{const w=dtWeek();head(`${esc(q.name)} · 훈련 선택`);
  const tired=w.picks.at(-1)===q.pid?DT.repeatLoad:0;
  for(const[n,l]of Object.entries(LESSON))add(s,`<button class="${weekPlan(q)[w.day]===n?'on':''}">${l.icon} ${n}<small>${l.stats.join(' · ')||'체력 회복'}${weekPlan(q)[w.day]===n?' · 오늘 일정':''}</small>${dtRisk(q,l,dtFit(lim(q.fit-tired,30,100),l,DT.soloLoad))?'<small class="risk">⚠ 부상 위험</small>':''}</button>`,()=>result(dtDay(q.pid,n)));
  add(s,'<button>선수 다시 고르기</button>',pickPlayer)};
 const result=({q,solo,again,name})=>{const done=dtWeek().day>=DAYS.length;head('훈련 결과');
  const card_=add(s,`<div class="dt-result ${solo.res==='대'?'great':''}"><i>${LESSON[name].icon}</i><b>${esc(q.name)} · ${DT_RES[solo.res]}</b></div>`);
  for(const k of new Set(solo.gain))add(card_,`<p class="dt-up">${k} <em>${q.stat[k]-solo.gain.filter(x=>x===k).length}</em> → <em>${q.stat[k]}</em></p>`);
  if(q.pot<=ovr(q))add(card_,'<small>잠재력에 도달해 능력치는 더 오르지 않습니다. 특성 훈련 횟수는 쌓입니다</small>');
  else if(solo.stat&&!solo.gain.length)add(card_,`<div class="dt-prog"><small>${solo.stat} 다음 성장까지 ${Math.round(q.prog[solo.stat]*100)}%</small><i style="width:${Math.min(100,q.prog[solo.stat]*100)}%"></i></div>`);
  if(again)add(card_,'<small>이틀 연속 지도라 효과가 줄었습니다</small>');
  add(s,`<button class="dt-go">${done?'훈련 주간 마치기':DAYS[dtWeek().day]+'요일로'}</button>`,done?finish:pickPlayer)};
 dtWeek().day>=DAYS.length?finish():pickPlayer()}
;
// ===== mgr-ux =====
// 감독 모드 보완: 부상자 자동 제외, 계약 만료 관리, 관전 안내 정리, 홈 상황판. 마지막에 불러옵니다
const inMgr=()=>appScreen==='manager'&&C?.mode==='manager';
// 1) 부상자는 선발·벤치에서 빠진다. 인원이 모자랄 때만 뛴다
{function coverInjured(id,l){if(C?.mode!=='manager')return l;
 const all=squad(id),fit=all.filter(q=>!q.hurt).sort((a,b)=>ovr(b)-ovr(a));
 const gk=l.gk.hurt?(fit.find(q=>q.gk&&q!==l.gk)??fit.find(q=>!l.field.includes(q))??l.gk):l.gk;
 const used_=new Set([gk,...l.field.filter(q=>!q.hurt)]),field=l.field.map(q=>{if(!q.hurt&&q!==gk)return q;const r=fit.find(o=>!o.gk&&!used_.has(o))??q;used_.add(r);return r});
 return{gk,field,bench:fit.filter(q=>!q.gk&&q!==gk&&!field.includes(q)).slice(0,3)}}}
// 2) 시즌이 끝날 때 떠난 선수를 기억해 알려 준다
seasonStep('mgr-ux',kept=>{
 if(!kept)return;const{before}=kept;
 C.departed=C.players.filter(q=>before.includes(q.pid)&&q.club!==C.my).map(q=>q.name);
 if(C.departed.length)news(`팀을 떠난 선수: ${C.departed.join(', ')}`)},
 ()=>{if(C?.mode!=='manager')return;
 const before=squad(C.my).map(q=>q.pid);
 return{before}});
const expiring=()=>squad(C.my).filter(q=>q.years<=1);
const wages=()=>squad(C.my).reduce((s,q)=>s+q.wage,0);
function contracts(){
 const m=el('<div class="sheet"><section class="mx-sheet"></section></div>'),s=m.firstChild;root.append(m);
 const draw_=()=>{s.innerHTML=`<h3>계약 관리</h3><p>주급 합계 <b>${wages()}</b> · 자금 <b>${Math.round(C.clubs[C.my].money)}</b></p>`;
  const list=squad(C.my).sort((a,b)=>a.years-b.years||tovr(b)-tovr(a));
  for(const q of list){const w=wageAsk(q,C.my),row=el(`<div class="mx-row${q.years<=1?' warn':''}"><div><b>${esc(q.name)}</b> <em>${tovr(q)}</em><small>${q.age}세 · ${q.gk?'키퍼':q.tend} · 남은 ${q.years}년 · 현재 주급 ${q.wage}</small></div></div>`);
   const b=el(`<button class="${q.years<=1?'hot':''}">2년 재계약<small>주급 ${w}</small></button>`);b.onclick=()=>{renew(q.pid,w);save();draw_()};row.append(b);s.append(row)}
  const foot=el('<div class="mx-foot"></div>');
  if(expiring().length){const all=el(`<button class="hot">만료 예정 ${expiring().length}명 모두 재계약</button>`);all.onclick=()=>{for(const q of expiring())renew(q.pid,wageAsk(q,C.my));save();draw_()};foot.append(all)}
  const x=el('<button>닫기</button>');x.onclick=()=>{m.remove();render()};foot.append(x);s.append(foot)};
 draw_()}
// 3) 홈 상황판
function dashboard(){
 const list=squad(C.my),hurt=list.filter(q=>q.hurt),tired=list.filter(q=>!q.hurt&&q.fit<55),exp=expiring(),rank=standings().findIndex(r=>r.id===C.my)+1,fit=Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length);
 // 이적시장 바로가기. 열림은 시즌 첫 라운드와 하프타임 라운드
 const open=transferOpen(),left=C.round<CD.halfSeason?`${CD.halfSeason-C.round}라운드 뒤 다시 열립니다`:'다음 시즌 시작 때 다시 열립니다';
 const top=el(`<button class="mx-market" style="display:flex;width:100%;align-items:center;gap:12px;padding:16px;text-align:left;border-radius:18px;color:#fff;background:${open?'#12603f':'#2a3142'};border:2px solid ${open?'#4be08f':'#59627a'}"><i style="font-style:normal;font-size:28px">${open?'🟢':'🔒'}</i><span style="flex:1"><b style="display:block;font-size:17px">이적시장 ${open?'열림':'닫힘'}</b><small>${open?'지금 선수를 영입할 수 있습니다':left}</small></span><u style="text-decoration:none;font-size:24px">›</u></button>`);
 top.onclick=()=>{mtab='market';render()};
 const box=el('<section class="mx-alerts"><h3>확인할 일</h3></section>');
 const alert=(icon,title,sub,go)=>{const b=el(`<button><i>${icon}</i><span><b>${title}</b><small>${sub}</small></span><u>›</u></button>`);b.onclick=()=>{go();render()};box.append(b)};
 const names=a=>a.slice(0,3).map(q=>esc(q.name)).join(', ')+(a.length>3?` 외 ${a.length-3}명`:'');
 const toSquad=()=>{mtab='msquad';fmTab.msquad=0};
 if(exp.length)alert('📝',`계약 만료 예정 ${exp.length}명`,`${names(exp)} · 스토브리그에서 결정`,()=>setTimeout(contracts));
 if(C.departed?.length)alert('👋',`지난 시즌 이탈 ${C.departed.length}명`,C.departed.map(esc).join(', ')+' · 누르면 확인 처리',()=>{C.departed=[];save()});
 if(hurt.length)alert('🚑',`부상 ${hurt.length}명 (선발 자동 제외)`,hurt.map(q=>`${esc(q.name)} ${q.hurt}주`).join(', '),toSquad);
 if(tired.length)alert('🥵',`지친 선수 ${tired.length}명`,names(tired)+' · 휴식 권장',()=>{mtab='mgrow';fmTab.mgrow=0});
 if(list.length<8)alert('👥','교체 자원 부족',`현재 ${list.length}명 · ${transferOpen()?'지금 영입 가능':'다음 이적 기간에 영입'}`,()=>mtab='market');
 if(box.children.length===1)box.append(el('<p class="mx-ok">✔ 지금 챙길 문제가 없습니다</p>'));
 return[top,box]}
renderStep('mgr-ux',()=>{main.classList.remove('mx-home');if(!inMgr())return;
 if(mtab==='mhome'&&(fmTab.mhome??0)===0&&!C.pending.length){
  main.classList.add('mx-home');main.querySelector(':scope>.chips')?.remove();main.querySelector(':scope>.banner')?.remove();
  if(main.querySelector(':scope>.fm-prep'))for(const s of main.querySelectorAll(':scope>section:not(.fm-prep)'))s.remove();
  const[top,box]=dashboard();main.querySelector(':scope>.fm-tabs').after(top,box)}
 if(mtab==='msquad')for(const b of main.querySelectorAll('.fm-squad>button')){const q=squad(C.my).find(q=>b.querySelector('b')?.textContent.startsWith(q.name+' '));if(q)b.append(el(`<small class="mx-years${q.years<=1?' warn':''}">계약 ${q.years}년 · 주급 ${q.wage}</small>`))}
 for(const t of main.querySelectorAll('.subs .tk'))if(t.querySelector('.fm-hurt'))t.classList.add('mx-out')});
// 4) 관전 중에는 조작 안내를 숨긴다
new MutationObserver(()=>{const i=$('info');i.style.visibility=spectating&&!/전술 지시|골|교체|블로킹|크로스|발리|태클 성공/.test(i.textContent)?'hidden':''}).observe($('info'),{childList:true,characterData:true,subtree:true});
render();
;
// ===== stove =====
// 스토브리그: 시즌 결산 → 재계약 → 이적시장 3주 → 개막 준비. mgr-ux.js 다음에 불러옵니다
const STOVE={weeks:3,raise:1.1,benched:1.2,benchApps:7,unhappy:45,discount:.9,loyal:75,aiSign:3,steps:['시즌 결산','재계약','이적시장','개막 준비']};
seasonStep('stove',kept=>{
 if(!kept)return;const{mine,rank,champ,season,info}=kept;
 const left=squad(C.my),has=id=>left.find(q=>q.pid===id);
 for(const i of info)if(i.exp&&has(i.pid))has(i.pid).years=0;
 C.departed=[];C.prep=false;
 C.stove={step:0,week:1,log:[],apps:Object.fromEntries(info.map(i=>[i.pid,i.apps])),
  report:{goal:C.goal?.season===season?C.goal.rank:4,season,rank,champ,money:Math.round(C.clubs[C.my].money),retired:info.filter(i=>!has(i.pid)).map(i=>i.name),
   scorers:[...info].sort((a,b)=>b.goals-a.goals).slice(0,3).filter(i=>i.goals),grown:[...info].sort((a,b)=>b.up-a.up).slice(0,3).filter(i=>i.up)}};
 mtab='mhome';fmTab.mhome=0},
 ()=>{if(C?.mode!=='manager')return;
 const mine=squad(C.my),rank=standings().findIndex(x=>x.id===C.my)+1,champ=C.clubs[standings()[0].id].name,season=C.season;
 const info=mine.map(q=>({pid:q.pid,name:q.name,apps:q.apps,goals:q.goals,up:q.up??0,exp:q.years<=1}));
 for(const q of mine)if(q.years<=1)q.years=2; // 결정 전까지는 팀에 남는다;
 return{mine,rank,champ,season,info}});
// 스토브리그 중에는 경기를 진행할 수 없다
{}
const pending=()=>squad(C.my).filter(q=>q.years<=0);
// 요구 주급: 기본 인상분, 출전이 적었으면 더 요구. 사기가 낮으면 거절
function demand(q){const benched=(C.stove.apps[q.pid]??0)<STOVE.benchApps,no=(q.morale??70)<STOVE.unhappy;
 return{no,wage:Math.ceil(wageAsk(q,C.my)*STOVE.raise*(benched?STOVE.benched:1)),why:no?'사기가 낮아 팀을 떠나려 함':benched?'출전 기회가 적어 더 높은 주급 요구':'성적에 따른 인상 요구'}}
function sign(q,wage){Object.assign(q,{wage,years:2,morale:lim((q.morale??70)+5,0,100)});news(`${q.name} 재계약 (주급 ${wage})`);save();render()}
var aiWeek;
function release_all(){for(const q of pending()){q.club=null;news(`${q.name} 계약 만료로 이탈`)}}
function nextStep(){
 const s=C.stove;
 if(s.step===1){release_all()}
 if(s.step===2&&s.week<=STOVE.weeks){s.log=aiWeek();s.week++;if(s.week<=STOVE.weeks){save();render();return}}
 s.step++;
 if(s.step>3){
  while(squad(C.my).length<CD.squad.min||!squad(C.my).some(q=>q.gk)){const q=makePlayer(C.my,{level:52,age:18,gk:!squad(C.my).some(q=>q.gk)});q.wage=wageAsk(q,C.my)}
  C.lineup=null;delete C.stove;news(`${C.season}시즌 준비 완료`)}
 mtab='mhome';save();render()}
const head=()=>{const s=C.stove,list=squad(C.my);return el(`<div class="st-head"><ol>${STOVE.steps.map((n,i)=>`<li class="${i===s.step?'on':i<s.step?'done':''}"><i>${i<s.step?'✓':i+1}</i>${n}${i===2&&s.step===2?` ${s.week}/${STOVE.weeks}주`:''}</li>`).join('')}</ol><p>자금 <b>${Math.round(C.clubs[C.my].money)}</b> · 주급 합계 <b>${list.reduce((a,q)=>a+q.wage,0)}</b> · 선수단 <b>${list.length}/${CD.squad.max}</b></p></div>`)};
const btn_=(t,fn,cls='')=>{const b=el(`<button class="${cls}">${t}</button>`);b.onclick=fn;return b};
function stoveHome(){
 const s=C.stove,r=s.report;main.innerHTML='';main.classList.remove('mx-home');main.classList.add('st-main');main.append(head());
  if(s.step===0&&!s.moved)main.append(btn_('🧳 거취 결정: 남거나 다른 팀으로',()=>modal('<h3>프리시즌 거취</h3><p>팀을 옮기면 시설과 유스는 새로 시작합니다. 장비·별가루·기록은 유지됩니다.</p>',[['현재 팀에 남기',()=>{}],...jobOffers()]),'hot'));
 const body=el('<div class="st-body"></div>'),foot=el('<div class="st-foot"></div>');main.append(body,foot);
 const box=(t,h)=>body.appendChild(el(`<section><h3>${t}</h3>${h}</section>`));
 const rows=(a,f)=>a.length?a.map(f).join(''):'<p>없음</p>';
 if(s.step===0){
  box(`${r.season}시즌 ${r.rank}위`,`<p>우승: ${r.champ}</p><p>구단주 목표 ${r.rank<=r.goal?'달성':'실패'}</p><p>현재 자금 <b>${r.money}</b></p>`);
  box('득점 · 성장',rows(r.scorers,i=>`<p><b>${esc(i.name)}</b> ${i.goals}골</p>`)+rows(r.grown,i=>`<p>${esc(i.name)} 능력치 +${i.up}</p>`));
  box('은퇴',rows(r.retired,n=>`<p>${esc(n)}</p>`));
  foot.append(btn_(`재계약 시작 (만료 ${pending().length}명)`,nextStep,'hot'))}
 else if(s.step===1){
  const list=pending(),wrap_=box(`만료 선수 ${list.length}명`,list.length?'':'<p>모든 결정을 마쳤습니다</p>');wrap_.className='st-wide';
  for(const q of list){const d=demand(q),low=Math.ceil(d.wage*STOVE.discount),row=el(`<div class="mx-row"><div><b>${esc(q.name)}</b> <em>${tovr(q)}</em><small>${q.age}세 · ${q.gk?'키퍼':q.tend} · 지난 시즌 ${s.apps[q.pid]??0}경기</small><small>${d.why}</small></div></div>`);
   if(!d.no){row.append(btn_(`요구 수락<small>주급 ${d.wage}</small>`,()=>sign(q,d.wage),'hot'),
     btn_(`낮춰 제안<small>주급 ${low}</small>`,()=>{if((q.morale??70)>=STOVE.loyal)sign(q,low);else{q.morale=lim((q.morale??70)-12,0,100);toast(`${q.name} 거절: 사기 하락`);save();render()}}))}
   row.append(btn_('보내기',()=>{q.club=null;news(`${q.name} 계약 만료로 이탈`);save();render()}));wrap_.append(row)}
  foot.append(btn_(list.length?`남은 ${list.length}명 내보내고 이적시장으로`:'이적시장으로',nextStep,list.length?'':'hot'))}
 else if(s.step===2){
  const free=squad(null).sort((a,b)=>ovr(b)-ovr(a)).slice(0,5);
  box('자유계약 주요 선수',rows(free,q=>`<p><b>${esc(q.name)}</b> ${tovr(q)} · ${q.gk?'키퍼':q.tend} · ${q.age}세</p>`));
  box('다른 구단 소식',s.log.length?rows(s.log,t=>`<p>${esc(t)}</p>`):'<p>주를 넘기면 AI 구단의 영입 소식이 나옵니다</p>');
  foot.append(btn_('선수 영입하러 가기',()=>{mtab='market';render()},'hot'),btn_(s.week<STOVE.weeks?'다음 주로':'이적시장 마감',nextStep))}
 else{
  const list=squad(C.my),gk=list.some(q=>q.gk);
  box('선수단 점검',`<p>${list.length>=8?'✔':'⚠'} 인원 ${list.length}명 (권장 8명)</p><p>${gk?'✔ 키퍼 있음':'⚠ 키퍼 없음'}</p>${list.length<CD.squad.min||!gk?'<p>부족한 자리는 18세 신인이 자동으로 채웁니다</p>':''}`);
  box('주전 후보',rows([...list].sort((a,b)=>tovr(b)-tovr(a)).slice(0,5),q=>`<p><b>${esc(q.name)}</b> ${tovr(q)} · 계약 ${q.years}년</p>`));
  foot.append(btn_('영입 더 하기',()=>{mtab='market';render()}),btn_(`${C.season}시즌 시작`,nextStep,'hot'))}
}
renderStep('stove',()=>{main.classList.remove('st-main');if(!(appScreen==='manager'&&C?.stove))return;
 if(mtab==='mhome')stoveHome();
 else main.prepend(btn_(`‹ 스토브리그로 돌아가기 (${STOVE.steps[C.stove.step]})`,()=>{mtab='mhome';render()},'st-back'))});
render();
;
// ===== report =====
// 경기 후 보고서. 관전 경기는 실제 플레이를 기록하고, 모의 경기는 전력으로 추정한다. stove.js 다음에 불러옵니다
let mrec=null;
const blank_=()=>({shot:0,on:0,pass:0,ok:0,steal:0,save:0});
const cnt=(q,k)=>{if(mrec&&q?.pid){(mrec.p[q.pid]??=blank_())[k]++;mrec.t[q.team>0?0:1][k]++}};
function noteKick(q,shot){
 if(!mrec)return;
 // 받자마자 다시 차면 앞선 패스를 여기서 판정한다
 const ps=mrec.pass;if(ps&&ps.q!==q){if(ps.q.team===q.team)cnt(ps.q,'ok');mrec.pass=null}mrec.holder=q;
 if(!shot){if(!(ps&&ps.q===q&&time<ps.until-3))cnt(q,'pass');mrec.pass={q,until:time+4};mrec.shot=null;return}
 cnt(q,'shot');const dx=q.team*W.L-b.x,hit=b.vx*q.team>0&&Math.abs(b.y+b.vy*dx/b.vx)<W.goalW;
 if(hit)cnt(q,'on');mrec.shot=hit?{q,until:time+3}:null;mrec.pass=null;
}
{const s=strike;function recordHit(q,name){if(last===q&&!trail.length)noteKick(q,!/패스|크로스/.test(name))}}
{const c=crossBall;crossBall=(q,k,w)=>{const t=last;c(q,k,w);if(last===q&&b.ghost>time)noteKick(q,false)}}
{const v=volley;volley=(q,clear)=>{v(q,clear);if(!clear&&last===q&&q.volleyT>time)noteKick(q,true)}}
function recordPlay(dt){if(!mrec)return;
 if(mrec.shot&&time<mrec.shot.until&&last?.gk&&last.team!==mrec.shot.q.team){cnt(last,'save');mrec.shot=null}
 const h=holder;if(!h)return;mrec.poss[h.team>0?0:1]+=dt;
 // 잠깐 스친 것은 세지 않고, 계속 잡고 있을 때만 소유가 바뀐 것으로 본다
 if(h!==mrec.cand){mrec.cand=h;mrec.since=time;return}
 if(time-mrec.since<.3||h===mrec.holder)return;
 const ps=mrec.pass;
 if(ps&&h!==ps.q){if(h.team===ps.q.team)cnt(ps.q,'ok');else cnt(h,'steal');mrec.pass=null}
 else if(!ps&&mrec.holder&&mrec.holder.team!==h.team)cnt(h,'steal');
 mrec.holder=h}
{}
{const s=simMatch;}
let simLast=null;
function buildReport(m,mine){
 const home=m.h===C.my,res=mine??simLast.r,side=home?0:1,score_=[res.score[side],res.score[1-side]],opp=C.clubs[home?m.a:m.h].name;
 const played=[res.played[side],res.played[1-side]],goals=pid=>res.goals.filter(x=>x===pid).length,find=pid=>C.players.find(q=>q.pid===pid);
 const avg=ids=>ids.reduce((s,id)=>s+(find(id)?ovr(find(id)):60),0)/(ids.length||1),diff=avg(played[0])-avg(played[1]);
 let team;
 if(mine&&mrec){const sum=mrec.poss[0]+mrec.poss[1]||1,po=Math.round(mrec.poss[0]/sum*100);
  team=[0,1].map(i=>({...mrec.t[i],poss:i?100-po:po,rate:mrec.t[i].pass?Math.round(mrec.t[i].ok/mrec.t[i].pass*100):0}))}
 else{const po=Math.round(lim(50+diff*1.2+rint(-4,4),32,68));
  // 범위는 관전 경기에서 기록된 값에 맞춘다
  team=[0,1].map(i=>{const g=score_[i],shot=g+rint(7,14),on=g+rint(3,7),rate=Math.round(lim(46+(i?-diff:diff)*.6+rint(-6,6),30,70)),pass=rint(38,62);
   return{poss:i?100-po:po,shot,on:Math.min(on,shot),pass,ok:Math.round(pass*rate/100),rate,steal:rint(16,28),save:0}});
  for(const i of[0,1])team[i].save=Math.max(0,team[1-i].on-score_[1-i])}
 const result=Math.sign(score_[0]-score_[1]);
 const list=(ids,i)=>ids.map(find).filter(Boolean).map(q=>{const e=(mine&&mrec?.p[q.pid])||null,g=goals(q.pid),r_=i?-result:result;
  let v=6+g+r_*.4-(q.gk?score_[1-i]*.25:0)+(q.gk&&!score_[1-i]?.6:0);
  v+=e?e.ok*.08-(e.pass-e.ok)*.08+e.on*.15+e.steal*.15+e.save*.3:(ovr(q)-avg(played[i]))*.04+rint(-4,4)/10;
  const rating=Math.round(lim(v,4,10)*10)/10;q.ratings=[...(q.ratings??[]),rating].slice(-5);
  return{name:q.name,pos:q.gk?'키퍼':q.tend,age:q.age,ht:q.ht,wt:q.wt,ovr:tovr(q),season:[q.apps??0,q.goals??0],form:q.ratings,g,rating,e}}).sort((a,z)=>z.rating-a.rating);
 const t=C.tac??{};
 C.report={v:2,opp,score:score_,team,players:list(played[0],0),rivals:list(played[1],1),tac:[t.mind,t.def,t.build,t.chance].filter(Boolean),est:!(mine&&mrec),seen:false};mrec=null;
}
let rpTab=0;
function showReport(){
 const r=C.report;if(r?.v!==2||document.querySelector('.rp'))return;r.seen=true;save();rpTab=0;
 const[a,c]=r.score,res=a>c?['승리','win']:a<c?['패배','lose']:['무승부','draw'];
 const all=[...r.players.map(q=>[q,C.clubs[C.my].name]),...r.rivals.map(q=>[q,r.opp])],[mom,club]=all.sort((x,y)=>y[0].rating-x[0].rating)[0]??[];
 const tone_=v=>v>=7?'good':v<5.5?'bad':'';
 const bar=(label,k,unit='')=>{const[x,y]=r.team.map(t=>t[k]),sum=x+y||1;return`<div class="rp-stat"><b class="${x>=y?'lead':''}">${x}${unit}</b><span>${label}</span><b class="${y>=x?'lead':''}">${y}${unit}</b><i style="--v:${x/sum*100}%"></i></div>`};
 const cell=(k,v)=>`<div><small>${k}</small><b>${v}</b></div>`;
 const card_=q=>`<details><summary><i>${q.pos}</i><span><b>${esc(q.name)}</b><small>${q.age}세 · ${q.ht}cm ${q.wt}kg · 능력 ${q.ovr}${q.g?` · ⚽ ${q.g}`:''}</small></span><u class="${tone_(q.rating)}">${q.rating.toFixed(1)}</u></summary><div class="rp-grid">${q.e?cell('슛 / 유효',`${q.e.shot} / ${q.e.on}`)+cell('패스',`${q.e.ok} / ${q.e.pass}`)+cell('뺏기',q.e.steal)+cell('선방',q.e.save):''}${cell('시즌 출전',q.season[0])}${cell('시즌 득점',q.season[1])}${cell('최근 평점',q.form.map(v=>v.toFixed(1)).join(' · '))}</div></details>`;
 const m=el('<div class="sheet rp"><section></section></div>'),s=m.firstChild;root.append(m);
 const draw_=()=>{const scorers=l=>l.filter(q=>q.g).map(q=>`${esc(q.name)}${q.g>1?' ×'+q.g:''}`).join(', ');
  s.innerHTML=`<header class="${res[1]}"><em>${res[0]}</em><div><span>${esc(C.clubs[C.my].name)}</span><strong>${a}<i>:</i>${c}</strong><span>${esc(r.opp)}</span></div><div class="rp-goals"><span>${scorers(r.players)}</span><span>${scorers(r.rivals)}</span></div></header><nav></nav><main></main>`;
  ['요약','우리 선수','상대 선수'].forEach((t,i)=>{const b=el(`<button class="${rpTab===i?'on':''}">${t}</button>`);b.onclick=()=>{rpTab=i;draw_()};s.querySelector('nav').append(b)});
  s.querySelector('main').innerHTML=rpTab?(rpTab===1?r.players:r.rivals).map(card_).join(''):
   `${mom?`<div class="rp-mom"><small>MAN OF THE MATCH</small><b>${esc(mom.name)}</b><span>${esc(club)} · ${mom.pos} · ${mom.age}세 · 능력 ${mom.ovr}</span><u>${mom.rating.toFixed(1)}</u></div>`:''}
   ${bar('점유율','poss','%')}${bar('슛','shot')}${bar('유효슛','on')}${bar('패스 시도','pass')}${bar('패스 성공','ok')}${bar('패스 성공률','rate','%')}${bar('공 뺏기','steal')}${bar('선방','save')}
   <p class="rp-note">사용 전술 · ${r.tac.join(' / ')}${r.est?'<br>모의 경기: 기록은 전력 기반 추정치':''}</p>`;
  const x=el('<button class="rp-ok">확인</button>');x.onclick=()=>m.remove();s.append(x)};
 draw_();
}
{const d=dashboard;dashboard=function(){const[top,box]=d();if(C.report?.v===2){const r=C.report,b=el(`<button><i>📊</i><span><b>지난 경기 보고서</b><small>${r.score[0]} : ${r.score[1]} ${esc(r.opp)}</small></span><u>›</u></button>`);b.onclick=showReport;box.querySelector('h3').after(b);box.querySelector('.mx-ok')?.remove()}return[top,box]}}
renderStep('report',()=>{document.querySelector('.rp')?.remove();if(!inMgr())return;
 if(C.report&&!C.report.seen)showReport();
 for(const b of main.querySelectorAll('.fm-squad>button')){const q=squad(C.my).find(q=>b.querySelector('b')?.textContent.startsWith(q.name+' '));if(q?.ratings?.length)b.append(el(`<small>최근 평점 ${(q.ratings.reduce((a,c)=>a+c,0)/q.ratings.length).toFixed(1)}</small>`))}});
render();
;
// ===== calib =====
// 관전 경기와 모의 결과의 균형값. 마지막에 불러옵니다
// 키퍼: 다이빙 속도·길이와 닿는 범위를 줄여 골이 더 나게 한다
Object.assign(TUNE.ai,{gDive:['민첩',3.5,5.8],gDiveLen:['블로킹',.75,1.2],kReach:['블로킹',.45,.9],kSpeed:['민첩',.34,.65],gReact:['반응속도',1.9,1.05],gStretch:['블로킹',.18,.3],kRush:['판단',.6,.4]});
// 패스를 받을 선수는 공이 올 자리로 마중 나간다
{function markCross(q,to,name){
 if(!name.includes('패스'))return;
 const o=field(q.team).filter(o=>o!==q).sort((a,c)=>dist(a,to)-dist(c,to))[0];
 if(o&&dist(o,to)<5)o.cross={x:to.x,y:to.y,until:time+1.3}}}
// 물리 충돌 범위(키퍼 판정과 겹치던 부분)와 골대 반폭
// react: 슛을 보고 뛰기까지의 지연 배수, diveReach: 다이빙 중 닿는 범위
Object.assign(TUNE.gk,{body:0,thick:.1});W.goalW=2.7;
// 모의 경기 득점률 (1이면 이전과 같음)
CD.simGoal=.72;
;
// ===== economy =====
// 감독 모드 돈의 균형. 수치는 여기서만 바꾸면 됩니다. 마지막에 불러옵니다
const ECON={
 wage:2.6,        // 주급 배수
 fee:1.8,         // 이적료(선수 가치) 배수
 facility:1.6,    // 시설 투자비 배수
 sponsor:390,     // 라운드마다 후원금
 ticket:.08,      // 홈 관중 1명당 수익
 win:80,draw:40,  // 경기 수당
 prize:[2600,2200,1900,1700,1500,1400,1300,1200], // 리그 순위 상금
 cupWin:250,cupChampion:1500,
 fanBase:4500,    // 팬 수가 돌아가려는 기준
 fanDrift:.06,    // 라운드마다 기준 쪽으로 당기는 비율(팬의 무한 증가·바닥 고정 방지)
 bailout:1500,    // 시즌 종료 때 자금이 이보다 적으면 구단주가 채워 줌
 rating:.12,      // 평점 1점당 요구 주급 변화
 ratingMid:6.5,ratingMin:3 // 기준 평점, 반영에 필요한 경기 수
};
Object.assign(CD.money,{sponsor:ECON.sponsor,ticket:ECON.ticket,win:ECON.win,draw:ECON.draw,prize:ECON.prize});
Object.assign(CD.cup,{win:ECON.cupWin,champion:ECON.cupChampion});
for(const f of CD.facility)f.cost=Math.round(f.cost*ECON.facility);
const formOf=q=>q.ratings?.length>=ECON.ratingMin?q.ratings.reduce((a,v)=>a+v,0)/q.ratings.length:null;
const formPay=q=>formOf(q)==null?1:lim(1+(formOf(q)-ECON.ratingMid)*ECON.rating,.85,1.35);
weekStep('economy',()=>{for(const c of C.clubs)c.fans=Math.round(c.fans+(ECON.fanBase-c.fans)*ECON.fanDrift)});
const ecoDemand=demand;
demand=function(q){const d=ecoDemand(q),r=formOf(q);if(r!=null&&!d.no&&Math.abs(formPay(q)-1)>=.05)d.why=`최근 평점 ${r.toFixed(1)}: ${r>ECON.ratingMid?'인상 폭을 더 요구':'낮은 요구액 제시'}`;return d};
seasonStep('economy',()=>{if(C.mode!=='manager')return;const c=C.clubs[C.my],gap=Math.round(ECON.bailout-c.money);if(gap>0){c.money=ECON.bailout;news(`구단주 긴급 지원 +${gap}`)}});
;
// ===== club-style =====
// AI 구단 개성. 유형을 추가하거나 고치면 전술·영입에 자동 적용됩니다. economy.js 다음에 불러옵니다
// want 선호 능력치, young 어린 선수 선호, star 인기 선수 선호, keep 만료 선수를 붙잡는 비율, sign 스토브 영입 적극성
const STYLE={
 '공격 축구':{tactic:'공격',form:'1-3(공격)',want:['슛파워','골결정력','속도'],young:0,star:.1,keep:.7,sign:.5,desc:'전원이 올라와 슛을 노리고, 결정력 있는 선수를 영입'},
 '철벽 수비':{tactic:'수비',form:'3-1(수비)',want:['태클','블로킹','몸싸움'],young:-.1,star:0,keep:.85,sign:.3,desc:'내려서서 막고, 검증된 수비수를 오래 붙잡음'},
 '점유 패스':{tactic:'균형',form:'2-2',want:['짧은패스','판단','터치'],young:.1,star:0,keep:.75,sign:.4,desc:'패스로 풀어가며 판단과 터치가 좋은 선수를 선호'},
 '유망주 육성':{tactic:'균형',form:'1-2-1',want:['속도','가속도','민첩'],young:1.2,star:0,keep:.55,sign:.5,desc:'빠른 어린 선수를 모으고 노장은 내보냄'},
 '스타 수집':{tactic:'공격',form:'1-2-1',want:['골결정력','커브','긴패스'],young:0,star:.6,keep:.8,sign:.75,desc:'자금을 풀어 이름값 높은 선수를 영입'}
};
const styleKeys=Object.keys(STYLE);
const styleName=id=>{const c=C.clubs[id];return STYLE[c.style]?c.style:c.style=styleKeys[(id+C.seed)%styleKeys.length]};
const styleOf=id=>STYLE[styleName(id)];
// 이 구단이 보는 선수 점수
const fitScore=(id,q)=>{const s=styleOf(id),want=s.want.reduce((a,k)=>a+q.stat[k],0)/s.want.length;return ovr(q)+(want-ovr(q))*.6+s.young*(26-q.age)+s.star*q.pop/3};
const simStyle=id=>id===C.my?[CD.tacticSim[C.tactic],CD.formSim[C.form]]:[CD.tacticSim[styleOf(id).tactic],CD.formSim[styleOf(id).form]];
const keepChance=q=>C.mode==='manager'?lim(styleOf(q.club).keep-(q.age>30?styleOf(q.club).young*.3:0),.1,.95):.7;
aiWeek=function(){
 const log=[];
 for(const c of C.clubs.filter(c=>c.id!==C.my&&lrnd()<styleOf(c.id).sign)){
  const own=squad(c.id),byFit=(a,b)=>fitScore(c.id,b)-fitScore(c.id,a),out=own.filter(q=>!q.gk).sort(byFit).at(-1);
  const best=squad(null).filter(q=>!q.gk&&wageAsk(q,c.id)*14<=c.money).sort(byFit)[0];
  if(!best||(own.length>=8&&(!out||fitScore(c.id,best)<=fitScore(c.id,out))))continue;
  if(own.length>=8)out.club=null;
  Object.assign(best,{club:c.id,wage:wageAsk(best,c.id),years:rint(1,3)});
  log.push(`${c.name} (${styleName(c.id)}) ← ${best.name} ${ovr(best)}`);news(`${c.name}, ${best.name} 영입`)}
 return log};
function briefOpponent(ok){
 if(ok&&C.mode==='manager'){const m=nextMatch(),id=m.h===C.my?m.a:m.h,s=styleOf(id);coach.form[1]=s.form;coach.tactic[1]=s.tactic;say(`상대는 ${styleName(id)}: ${s.tactic}, ${s.form}`)}
 }
function calStyle(){if(fmTab.cal!==1)return;const m=nextMatch(),id=m.h===C.my?m.a:m.h,s=styleOf(id);
 card(`상대 성향: ${styleName(id)}`,`<p>${s.desc}</p><p>${s.tactic} · ${s.form} · 선호 ${s.want.join(', ')}</p>`);
 card('리그 구단 성향',C.clubs.filter(c=>c.id!==C.my).map(c=>`<p><b>${c.name}</b> ${styleName(c.id)}</p>`).join(''))}
;
// ===== season-loop =====
// 구단주 목표·해임, 시즌 시상, 첫 플레이 안내. notice.js 앞에 불러옵니다
const OWNER={start:60,warn:40,fire:25,win:2,loss:-2,hit:12,over:4,miss:-12,cup:15,offers:3};
// 상 추가: pick(선수 목록) => 수상자
const best=(list,score)=>[...list].sort((a,b)=>score(b)-score(a))[0];
const AWARD=[
 {name:'득점왕',icon:'⚽',prize:500,pick:l=>best(l,q=>q.goals)},
 {name:'최우수 선수',icon:'🏆',prize:800,pick:l=>best(l,q=>q.goals*3+q.apps+ovr(q)+(formOf(q)??6)*4)},
 {name:'신인상',icon:'🌱',prize:300,pick:l=>best(l.filter(q=>q.age<=21),q=>ovr(q)+q.goals*2+q.apps)},
 {name:'최고 수문장',icon:'🧤',prize:300,pick:l=>best(l.filter(q=>q.gk),q=>-(C.table.find(t=>t.id===q.club)?.ga??99)*3+ovr(q))}
];
// 목표 순위: 시즌 초 선수단 전력 순위에 맞춰 정한다
function goalRank(){
 if(C.goal?.season!==C.season){const avg=id=>squad(id).reduce((a,q)=>a+ovr(q),0)/(squad(id).length||1);
  const power=C.clubs.map(c=>c.id).sort((a,b)=>avg(b)-avg(a)).indexOf(C.my)+1;C.goal={season:C.season,rank:lim(power+1,2,6)}}
 return C.goal.rank}
const trust=()=>C.trust??=OWNER.start;
function modal(html,buttons){
 const m=el(`<div class="lp-back"><section>${html}</section></div>`);
 for(const[t,fn]of buttons){const b=el(`<button>${t}</button>`);b.onclick=()=>{m.remove();fn();render()};m.firstChild.append(b)}
 document.body.append(m)}
function showAwards(){const a=C.awards?.[0];if(!a)return;
 modal(`<h3>${a.season}시즌 시상식</h3>${a.list.map(w=>`<p class="${w.mine?'mine':''}">${w.icon} ${w.name}<b>${esc(w.who)}</b><small>${esc(w.club)}${w.mine?` · 상금 +${w.prize}`:''}</small></p>`).join('')}`,[['확인',()=>{C.awardSeen=a.season;save()}]])}
// 프리시즌 감독 제안: 리그 목표를 달성하면 상위 리그에서, 아니면 비슷하거나 낮은 리그에서 온다
function jobOffers(){
 const lg=LEAGUES[C.league],r=C.stove?.report,good=r&&r.rank<=r.goal;
 const home=C.clubs.filter(c=>c.id!==C.my).sort((a,b)=>b.level-a.level).slice(0,3).map(c=>({lg:C.league,club:c.id}));
 const away=Object.entries(LEAGUES).filter(([k,l])=>k!==C.league&&(good?l.ovr>lg.ovr:l.ovr<=lg.ovr+2)).sort((a,b)=>Math.abs(a[1].ovr-lg.ovr)-Math.abs(b[1].ovr-lg.ovr)).slice(0,3).map(([k],i)=>({lg:k,club:(C.season*3+i)%8}));
 return[...home,...away].map(o=>[`${LEAGUES[o.lg].name} · ${o.lg===C.league?C.clubs[o.club].name:LEAGUES[o.lg].clubs[o.club]} 부임`,()=>pickProteges(o)])}
// 감독만 옮긴다. 장비·꾸미기·별가루·기록은 유지, 시설과 유스는 새 구단에서 다시 시작
// 애제자 동행: [정든 정도 = 사기 × morale + 함께한 기록 × bond − 새 리그보다 뛰어난 만큼 × gap] 이 need 이상이면 따라온다
const PROTEGE={morale:.6,bond:25,gap:4,need:50};
function loyalty(q,lg){const P=PROTEGE;return Math.round((q.morale??70)*P.morale+(q.bond??Math.min(2,(C.season-1)*.5))*P.bond-Math.max(0,ovr(q)-LEAGUES[lg].ovr-3)*P.gap)}
function pickProteges(o,picked=new Set()){
 const dest=C.clubs[o.club],wage=[...picked].reduce((a,q)=>a+q.wage,0),room=dest.money-wage*C.schedule.length;
 const list=squad(C.my).map(q=>{const v=loyalty(q,o.lg),on=picked.has(q),ok=on||v>=PROTEGE.need&&q.wage*C.schedule.length<=room;
  return[`${on?'✅':ok?'⬜':'🔒'} ${esc(q.name)} · 능력 ${Math.round(ovr(q))} · ${v<PROTEGE.need?'팀에 남고 싶어 함':ok?'주급 '+q.wage:'새 구단 자금 부족'}`,
   ()=>{if(ok)on?picked.delete(q):picked.add(q);setTimeout(()=>pickProteges(o,picked))}]});
 modal(`<h3>애제자 동행</h3><p>함께 갈 선수를 고르세요 (${picked.size}명)</p>`,[...list,['이대로 부임',()=>takeJob(o,[...picked])],['취소',()=>{}]])}
function takeJob({lg,club},keep=[]){
 const old=C.my;
 for(const q of C.players)delete q.protege;
 for(const q of squad(old))if(!keep.includes(q))delete q.eq;
 for(const q of keep){q.protege=true;q.club=club;q.years=2}
 if(lg!==C.league)moveLeague({id:lg,club});else C.my=club;
 if(keep.length&&old!==club)refill(C.clubs[old]);
 Object.assign(C,{lineup:null,youth:[],fac:{},trust:OWNER.start,goal:null,prep:false});C.pending=[];
 if(C.stove){C.stove.moved=true;C.stove.apps={}}
 news(`${C.clubs[C.my].name} 감독 부임`);mtab='mhome';save()}
// 경질은 게임 오버: 감독 모드 저장을 지우고 첫 화면으로
function showFired(){
 modal('<h3>📰 게임 오버</h3><p>구단주의 신뢰를 잃어 해임됐습니다. 처음부터 다시 시작해야 합니다.</p>',[['초기화하고 다시 시작',()=>{try{localStorage.removeItem(MKEY)}catch{}toTitle()}]])}
weekStep('season-loop',()=>{const g=C.schedule[C.round].find(m=>m.h===C.my||m.a===C.my),s=g.score;if(!s)return;
 const d=g.h===C.my?s[0]-s[1]:s[1]-s[0],before=trust();C.trust=lim(before+(d>0?OWNER.win:d<0?OWNER.loss:0),0,100);
 if(before>=OWNER.warn&&C.trust<OWNER.warn)news('구단주 경고: 성적이 나아지지 않으면 해임될 수 있음')});
seasonStep('season-loop',kept=>{
 if(!kept)return;const{season,target,rank,cup,list}=kept;
 for(const w of list)if(w.mine)C.clubs[C.my].money+=w.prize;
 C.awards=[{season,list},...(C.awards??[])].slice(0,20);
 C.trust=lim(trust()+(rank<=target?OWNER.hit+(target-rank)*OWNER.over:(rank-target)*OWNER.miss)+(cup?OWNER.cup:0),0,100);
 news(`구단주 평가: 목표 ${target}위, 결과 ${rank}위 (신뢰도 ${C.trust})`);
 // 3명으로 시작한 첫 시즌은 재건 기간: 해임하지 않는다
 if(C.rebuild){delete C.rebuild;if(C.trust<OWNER.warn){C.trust=OWNER.warn;news('구단주: 첫 시즌은 재건 기간으로 보고 기회를 더 줍니다')}}
 else if(C.trust<OWNER.fire){C.fired=true;delete C.stove}},
 ()=>{if(C?.mode!=='manager')return;
 const season=C.season,target=goalRank(),rank=standings().findIndex(x=>x.id===C.my)+1,cup=C.cup?.champion===C.my;
 const list=AWARD.map(a=>{const q=a.pick(C.players.filter(p_=>p_.club!=null));return q&&{name:a.name,icon:a.icon,prize:a.prize,who:q.name,mine:q.club===C.my,club:C.clubs[q.club].name}}).filter(Boolean);
 return{season,target,rank,cup,list}});

// ── 첫 플레이 안내. 단계 추가: [탭, 제목, 설명]
const GUIDE=[
 ['mhome','홈','경기를 진행하는 곳입니다. 경기 뒤에는 훈련·휴식·건너뛰기 중 하나를 골라야 다음 경기가 열립니다.'],
 ['cal','일정','시즌 대진, 상대 성향, 이적시장 기간, 구단주 목표를 확인합니다.'],
 ['msquad','스쿼드','선수 상태를 보고 포메이션과 전술, 채를 정합니다.'],
 ['market','이적','이적시장 기간에 선수를 영입합니다. 주급까지 감당할 수 있는지 보세요.'],
 ['mgrow','육성','주간 훈련 일정, 유스, 장비 강화를 관리합니다.'],
 ['club','구단','시설에 투자하면 수익, 성장, 회복이 좋아집니다.']
];
let guideAt=-1;
function showGuide(i){guideAt=i;const[tab_,title,text]=GUIDE[i];mtab=tab_;render();
 const done=()=>{C.guided=true;guideAt=-1;mtab='mhome';save()};
 modal(`<h3>${i+1}/${GUIDE.length} · ${title}</h3><p>${text}</p>`,i<GUIDE.length-1?[['다음',()=>showGuide(i+1)],['건너뛰기',done]]:[['시작하기',done]]);
 document.body.lastElementChild.classList.add('guide')}
function calOwner(){if(fmTab.cal!==2)return;for(const s of main.querySelectorAll(':scope>section'))s.remove();
 card('구단주 목표',`<p>리그 ${goalRank()}위 이내 · 현재 ${standings().findIndex(x=>x.id===C.my)+1}위</p>${bar('신뢰도',trust(),100)}<p>시즌이 끝날 때 ${OWNER.fire} 미만이면 해임됩니다</p>`);
 card('역대 시상',(C.awards??[]).map(a=>`<p><b>${a.season}시즌</b> ${a.list.map(w=>`${w.icon}${esc(w.who)}`).join(' ')}</p>`).join('')||'<p>첫 시즌을 마치면 기록됩니다</p>').append(B('안내 다시 보기',()=>setTimeout(()=>showGuide(0))))}
renderStep('season-loop',()=>{
 if(appScreen!=='manager'||!C||spectating||document.querySelector('.lp-back'))return;
 if(C.fired)showFired();
 else if(C.awards?.[0]&&C.awardSeen!==C.awards[0].season)showAwards();
 else if(!C.guided&&guideAt<0&&C.season===1&&C.round===0)showGuide(0)});
;
// ===== notice =====
// 처리 완료 확인 창. 마지막에 불러옵니다. 버튼마다 손대지 않고 바뀐 내용을 비교해 알립니다
const ntSnap=()=>({key:`${C.season}:${C.round}:${C.my}`,money:money(),prep:C.prep,
 squad:Object.fromEntries(squad(C.my).map(q=>[q.pid,{name:q.name,wage:q.wage,years:q.years,eq:JSON.stringify(q.eq??{}),claw:q.claw??'',days:(q.days??[]).join()}])),
 inv:Object.fromEntries((C.inv??[]).map(i=>[i.uid,{name:eqName(i),up:i.up??0,fail:i.fail??0}])),
 fac:{...C.fac},youth:(C.youth??[]).map(q=>q.pid),report:C.report});
// 알림 추가: (이전, 현재) => 문장 배열. 항목을 넣으면 자동 적용
const NOTICE=[
 (a,b)=>Object.entries(b.squad).flatMap(([id,q])=>{const o=a.squad[id];
  if(!o&&a.youth.includes(+id))return`⬆️ ${q.name} 1군 승격 완료`;
  if(!o)return`✍️ ${q.name} 영입 계약 완료 (주급 ${q.wage}, ${q.years}년)`;
  if(o.wage!==q.wage||o.years!==q.years)return`📝 ${q.name} 재계약 완료 (주급 ${q.wage}, ${q.years}년)`;
  const out=[];if(o.eq!==q.eq)out.push(`🧤 ${q.name} 장비 변경 완료`);
  if(o.claw!==q.claw)out.push(`🏏 ${q.name} 채 변경: ${q.claw}`);return out}),
 (a,b)=>{const n=Object.keys(b.squad).filter(id=>a.squad[id]?.days&&a.squad[id].days!==b.squad[id].days);return n.length?[n.length>1?`🗓 ${n.length}명의 훈련 일정 적용 완료`:`🗓 ${b.squad[n[0]].name} 훈련 일정 변경 완료`]:[]},
 (a,b)=>Object.keys(a.squad).filter(id=>!b.squad[id]).map(id=>`👋 ${a.squad[id].name} 선수가 팀을 떠났습니다`),
 (a,b)=>Object.entries(b.inv).flatMap(([id,i])=>{const o=a.inv[id];
  if(!o)return`🎁 ${i.name} 획득 완료`;
  if(i.up>o.up)return`✨ 강화 성공: ${i.name}`;
  return i.up<o.up?`💥 강화 실패, 단계 하락: ${i.name}`:i.fail>o.fail?`💥 강화 실패: ${i.name}`:[]}),
 (a,b)=>Object.keys(a.inv).filter(id=>!b.inv[id]).map(id=>`🗑 ${a.inv[id].name} 처분 완료`),
 (a,b)=>CD.facility.filter(f=>(b.fac[f.id]??0)>(a.fac[f.id]??0)).map(f=>`🏗 ${f.name} ${b.fac[f.id]}단계 투자 완료`),
 (a,b)=>a.prep&&!b.prep&&note?[`📋 ${note}`]:[]
];
let ntBase=null,ntCareer=null,ntWait=0,ntBox=null;
function showNotice(lines,diff){
 if(!ntBox?.isConnected){ntBox=el('<div class="nt-back"><div class="nt-box" role="alertdialog"><h3>✅ 처리 결과</h3><ul></ul><p></p><button>확인</button></div></div>');
  const mine=ntBox;mine.querySelector('button').onclick=()=>mine.remove();document.body.append(ntBox)}
 const ul=ntBox.querySelector('ul');for(const t of lines){const li=document.createElement('li');li.textContent=t;ul.append(li)}
 ntBox.querySelector('p').textContent=diff?`자금 ${diff>0?'+':''}${Math.round(diff)} · 남은 자금 ${Math.round(money())}`:''}
function ntCheck(){
 ntWait=0;if(!C?.clubs||spectating){ntBase=null;return}
 const now=ntSnap(),old=ntBase,same=ntCareer===C&&old?.key===now.key;ntBase=now;ntCareer=C;
 if(!same)return; // 새 게임, 불러오기, 경기 진행은 알림 대상이 아님
 const lines=NOTICE.flatMap(f=>f(old,now));if(lines.length)showNotice(lines,now.money-old.money)}
new MutationObserver(()=>{ntWait||=setTimeout(ntCheck,60)}).observe(root,{childList:true,subtree:true});
ntCheck();
;
// ===== injury =====
// 부상 선수 출전 금지. 선발·벤치·교체·모의·컵이 모두 lineup()을 쓰므로 여기서 거른다
const tempPlayer=(n,gk)=>({pid:-n,name:`임시 콜업 ${n}`,club:C.my,gk,age:18,stat:{...stat,...Object.fromEntries(Object.keys(stat).map(k=>[k,50]))},tend:Object.keys(TEND)[0],ht:178,wt:72,g:'short',form:0,fit:100,morale:70,temp:true});
{const base=lineup;function addTemps(id,l){if(C?.mode!=='manager'||id!==C.my)return l;
 let n=0;const gk=!l.gk||l.gk.hurt?tempPlayer(++n,true):l.gk,field=l.field.map(q=>q.hurt||q===l.gk&&q===gk?tempPlayer(++n,false):q);
 while(field.length<4)field.push(tempPlayer(++n,false));
 return{gk,field,bench:l.bench.filter(q=>!q.hurt&&q!==gk&&!field.includes(q))}}}
// 대체는 그 경기에만. 감독이 짠 선발은 남겨 두어 회복하면 돌아온다
{const base=sync;sync=()=>{const keep=C?.mode==='manager'&&C.lineup?[...C.lineup]:null;base();
 if(keep?.some(p=>squad(C.my).some(q=>q.pid===p&&q.hurt)))C.lineup=keep}}
{const base=MVIEW.msquad;function squadHurt(){const hurt=squad(C.my).filter(q=>q.hurt);if(!hurt.length)return;
 for(const n of main.querySelectorAll('.tk')){const q=hurt.find(q=>q.name===n.querySelector('span')?.textContent);if(q){n.classList.add('hurt');n.querySelector('i').textContent=`부상 ${q.hurt}주`}}
 main.prepend(el(`<p class="hurt-note">🚑 ${hurt.map(q=>`${esc(q.name)} (${q.hurt}주)`).join(', ')}: 회복 전까지 출전하지 않고 벤치 선수가 대신 뜁니다</p>`))}}
;
// ===== cupwatch =====
// 컵 경기 관전/결과만 보기. 컵 경기를 끝내기 전에는 다음 리그 경기를 진행할 수 없다
let cupGo=false;
const watchCup=()=>{C.cupLive=cupMatch();cupGo=true;watchMatch()};
// ===== 국제대회 (감독이 직접) =====
const dropTemp=()=>{C.players=C.players.filter(q=>!q.temp);C.clubs=C.clubs.filter(c=>!c.temp)};
const myIntl=()=>{const T=C.intlQueue[0],i=T.alive.findIndex(v=>v.mine);return{T,mine:T.alive[i],foe:T.alive[i^1]}};
// 경기용 임시 팀: 국가대표는 리그 전체에서 뽑고(원본은 그대로), 상대는 전력에 맞춰 만든다
function tempClub(team,national){
 const id=C.clubs.length;C.clubs.push({...C.clubs[C.my],id,name:team.name,level:team.power,money:0,temp:true});
 let list;
 if(national){const by=gk=>C.players.filter(q=>!!q.gk===gk&&!q.temp&&q.club!=null).sort((a,b)=>ovr(b)-ovr(a));
  list=[...by(false).slice(0,7),...by(true).slice(0,1)].map(q=>({...q,club:id,temp:true}));C.players.push(...list)}
 else for(let i=0;i<8;i++){const q=makePlayer(id,{gk:i===0,level:team.power});q.temp=true}
 return id}
function watchIntl(){
 dropTemp();const{T,foe}=myIntl(),h=T.id==='wc'?tempClub(myIntl().mine,true):C.my;
 C.intlLive={h,a:tempClub(foe)};cupGo=true;watchMatch()}
function playIntl(score){
 const T=C.intlQueue[0];
 do{const games=[];
  for(let i=0;i<T.alive.length;i+=2){const h=T.alive[i],a=T.alive[i+1];let g=tourneyGame(h,a);
   if(score&&(h.mine||a.mine)){const[x,y]=h.mine?score:[score[1],score[0]];let pk=null;
    if(x===y){pk=[3+rint(0,2),3+rint(0,2)];if(pk[0]===pk[1])pk[rint(0,1)]++}
    g={h:h.name,a:a.name,x,y,pk,mine:true,w:(pk?pk[0]>pk[1]:x>y)?h:a}}
   games.push(g)}
  T.alive=games.map(g=>g.w);T.rounds.push(games.map(({w,...g})=>({...g,w:w.name})));score=null;
 }while(T.alive.length>1&&!T.alive.some(v=>v.mine)); // 탈락하면 남은 경기는 바로 정리
 if(T.alive.length===1){C.intlQueue.shift();finishTourney(T,T.alive[0])}
}
function intlCard(){
 const{T,mine,foe}=myIntl(),card_=el(`<section class="cup-week"><small>🌍 국제대회</small><h3>${T.name} ${T.alive.length===2?'결승':T.alive.length+'강'}</h3><div class="vs"><b>${esc(mine.name)}</b><i>VS</i><b>${esc(foe.name)}</b></div><p>지면 탈락 · 무승부는 승부차기</p></section>`);
 for(const h of main.querySelectorAll('section>h3'))if(h.textContent==='다음 리그 경기')h.parentElement.remove();
 main.querySelector(':scope>.dock')?.remove();
 card_.append(B('▶ 경기 관전',watchIntl,'hot'),B('결과만 보기',()=>{delete C.intlLive;dropTemp();playIntl();save();render()}));main.prepend(card_)}
const skipCup=()=>{playCup(C.cupTie);note=C.news[0].t;save()};
// 대진표: 치른 경기는 기록에서, 아직 안 치른 다음 라운드는 남은 팀 순서에서 만든다
function cupBracket(){
 const cup=cupState(),names=Object.values(CD.cup.rounds);
 const col=(name,i)=>{const done=cup.log.filter(g=>g.name===name),count=4>>i;
  const next=!done.length&&cup.alive.length===count*2;
  return`<div class="cup-col"><h4>${name}</h4>${Array.from({length:count},(_,k)=>{const g=done[k]??(next?{h:cup.alive[k*2],a:cup.alive[k*2+1]}:{});
   const team=(id,score,pk)=>`<p class="${id===C.my?'me':''}${g.w!=null&&g.w!==id?' out':''}"><span>${id==null?'미정':nm(id)}</span><b>${score??''}${pk!=null?`<small>(${pk})</small>`:''}</b></p>`;
   return`<div class="cup-game">${team(g.h,g.x,g.pk?.[0])}${team(g.a,g.y,g.pk?.[1])}</div>`}).join('')}</div>`};
 const state=cup.champion!=null?`🏆 우승: ${nm(cup.champion)}`:cup.alive.includes(C.my)?'우리 팀 생존 중':'우리 팀 탈락';
 return`<p>${state}</p><div class="cup-tree">${names.map(col).join('')}</div>`}
// 컵 결과 팝업: 관전했든 결과만 봤든 홈에 돌아오면 한 번 알려 준다
function cupResult(){
 root.querySelector('.cup-back')?.remove();const g=C.cup?.show;if(!g)return;
 const win=g.w===C.my,final=g.name==='결승';
 const box=el(`<div class="cup-back"><section><small>🏆 컵 ${g.name} 결과</small><h3>${win?(final?'컵 우승!':'승리, 다음 라운드 진출'):(final?'준우승':'패배, 컵 탈락')}</h3><div class="vs"><b>${nm(g.h)}</b><i>${g.x} : ${g.y}</i><b>${nm(g.a)}</b></div>${g.pk?`<p>승부차기 ${g.pk[0]} : ${g.pk[1]}</p>`:''}</section></div>`);
 box.firstChild.append(B('확인',()=>{delete C.cup.show;box.remove();save()},'hot'));root.append(box)}
{const base=MVIEW.mhome;function homeCup(){cupResult();if(C.intlQueue?.length&&!C.fired)return intlCard();if(!C.cupTie||C.stove||C.pending.length||C.fired)return;
 const m=cupMatch(),card_=el(`<section class="cup-week"><small>🏆 컵 대회 주간</small><h3>컵 ${C.cupTie}</h3><div class="vs"><b>${nm(m.h)}</b><i>VS</i><b>${nm(m.a)}</b></div><p>${C.prep?'훈련 주간을 마치면 경기할 수 있습니다':'지면 탈락 · 무승부는 승부차기'}</p></section>`);
 for(const h of main.querySelectorAll('section>h3'))if(h.textContent==='다음 리그 경기')h.parentElement.remove();
 if(!C.prep){main.querySelector(':scope>.dock')?.remove();card_.append(B('▶ 컵 경기 관전',watchCup,'hot'),B('컵 결과만 보기',()=>{skipCup();render()}))}
 card_.append(B('대진표 보기',()=>{fmTab.mhome=2;mtab='mhome'}));main.prepend(card_)}}
;
// ===== backup =====
// 감독 저장 파일 내보내기·가져오기, 저장 실패 알림
let saveWarned=0;
{const base=save;save=()=>{const ok=base();if(!ok&&Date.now()-saveWarned>30000){saveWarned=Date.now();toast('저장 실패: 저장 공간을 확인하고 파일로 내보내 두세요')}return ok}}
function exportSave(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(C)],{type:'application/json'}));
 a.download=`jaeking-manager-${C.season}s-${C.round+1}r.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const validSave=d=>d?.v>=1&&d.v<=SAVE_VERSION&&d.mode==='manager'&&[d.clubs,d.players,d.schedule,d.table,d.news,d.pending].every(Array.isArray)&&!!d.clubs[d.my]&&d.players.every(q=>q&&typeof q.stat==='object');
function importSave(){
 const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
 i.onchange=async()=>{let d=null;try{d=JSON.parse(await i.files[0].text())}catch{}
  if(!validSave(d))return toast('감독 모드 저장 파일이 아닙니다');
  delete d.cupLive;upgrade(d);appScreen='manager';C=d;mtab='mhome';note='저장 파일을 불러왔습니다';save();render()};
 i.click()}
renderStep('backup',()=>{
 const v=main.dataset.v;
 if(appScreen==='manager'&&C&&v==='club'&&(fmTab.club??0)===2){const c=card('저장 백업','<p>파일로 보관하거나 다른 기기에서 이어 할 수 있습니다. 가져오면 현재 저장을 덮어씁니다</p>');c.append(B('파일로 내보내기',exportSave),B('파일 가져오기',importSave))}
 else if(appScreen==='title'||v==='new')main.append(B('📂 감독 저장 파일 가져오기',importSave,'backup-btn'))});
