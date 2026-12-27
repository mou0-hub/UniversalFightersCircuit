// 감독 모드: 육성, 유스, 강화, 은퇴, 서브메뉴. 마지막에 불러옵니다
const isMgr=()=>C?.mode==='manager';
const mats=()=>C.mat??={shard:10,core:1,star:0};
const academy=()=>C.fac?.academy??0;
function intake(){
 C.youth??=[];
 for(let i=C.youth.length;i<3+academy();i++){
  const q=makePlayer(null,{level:40+academy()*3+rint(0,6),age:rint(15,17),gk:lrnd()<.12});
  C.players.splice(C.players.indexOf(q),1);q.pot=lim(q.pot+rint(0,8+academy()*2));C.youth.push(q)}}
// 나이가 어리고 잠재력 여유와 체력이 있을수록 잘 오른다
function grow(q,stats,boost){
 if(!stats.length||ovr(q)>=q.pot)return;
 const p=(q.pot-ovr(q))/40*(q.age<22?1.4:q.age<28?1:.4)*(q.fit??100)/100*boost;
 if(lrnd()<p){const n=one(stats);q.stat[n]=lim(q.stat[n]+1);q.up=(q.up??0)+1}}
weekStep('fm',()=>{intake();
 for(const q of squad(C.my)){const t=FM.train[q.plan??'휴식']??FM.train.휴식;q.fit=lim(q.fit-t.load,30,100);grow(q,t.stats,.8+(C.fac?.training??0)*.1)}
 for(const q of C.youth)grow(q,Object.keys(q.stat),1+academy()*.15);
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
 훈련(){for(const q of squad(C.my)){const c=card(`${esc(q.name)} · ${ovr(q)}`,`<p>${q.age}세 · 잠재 ${q.pot} · 훈련 성장 +${q.up??0}${q.age>=33?' · 은퇴 임박':''}</p>${bar('체력',q.fit,100)}`),r=el('<div class="fm-chips"></div>');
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
const paged=(v,groups)=>{MVIEW[v]=layer('MVIEW.'+v,'fm',MVIEW[v],base=>()=>{base();const all=[...main.querySelectorAll(':scope>section')];if(C.pending.length)return;
 const names=Object.keys(groups),of=s=>names.findIndex(n=>groups[n].test(s.querySelector('h2,h3')?.textContent??''));
 fmTab[v]??=0;for(const s of all){const i=of(s);if((i<0?0:i)!==fmTab[v])s.remove()}fmTabs(v,names)})};
paged('mhome',{경기:/다음/,순위:/순위/,컵:/컵/,소식:/소식/});
paged('club',{시설:/시설|경기장|훈련장|의무실|유스/,기록:/기록/,메뉴:/메뉴/});
let swipe=null;
main.addEventListener('pointerdown',e=>swipe=isMgr()&&!e.target.closest('button,input,select,.board,canvas')?[e.clientX,e.clientY]:null);
main.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
 const n=main.querySelectorAll('.fm-tabs button').length;if(!n||Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;
 fmTab[mtab]=(fmTab[mtab]+(dx<0?1:n-1))%n;render()});
renderStep('fm',()=>{const on=appScreen==='manager'&&!!C;root.classList.toggle('fm',on);
 if(on)nav.append(B('육성',()=>{mtab='mgrow'},mtab==='mgrow'?'on':''))});
render();
