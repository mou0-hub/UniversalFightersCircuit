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
const dtBefore=q=>{const w=dtWeek();if(!w.before[q.pid]){w.before[q.pid]={...q.stat,hurt:q.hurt>0,ovr:ovr(q)};q.log=[];q.delta={};q.prog??={};q.done??={};q.traits??=[]}return w.before[q.pid]};
// 부상 위험: 훈련을 마친 뒤 체력과 그날 부상이 날 수 있는지. 판정(dtTrain)과 화면 표시가 같이 씁니다
const dtFit=(fit,l,load)=>lim(fit-(l.load>0?l.load*load:l.load),30,100);
const dtRisk=(q,l,fit)=>l.stats.length>0&&fit<80&&squad(q.club).filter(x=>x.hurt).length<2;
// 선수 한 명의 하루. factor 성장 배수, load 피로 배수
function dtTrain(q,name,factor,load){
 const l=LESSON[name]??LESSON.휴식,d=dtBefore(q);
 if(d.hurt||q.hurt>0)return{res:'부상',gain:[]};
 q.fit=dtFit(q.fit,l,load);
 if(!l.stats.length){q.log.push('휴');return{res:'휴',gain:[]}}
 if(dtRisk(q,l,q.fit)&&lrnd()<l.load*load*(100-q.fit)/14000){q.hurt=rint(1,2);q.log.push('부상');news(`${q.name} 훈련 중 부상 (${q.hurt}주)`);return{res:'부상',gain:[]}}
 const good=q.fit/100*(.5+(q.morale??70)/200),roll=lrnd(),res=roll<good*.2?'대':roll<good?'성':'실';q.log.push(res);
 if(res==='실')return{res,gain:[]};
 q.done[name]=(q.done[name]??0)+1;
 const s=one(l.stats),gain=[];
 q.prog[s]=(q.prog[s]??0)+(res==='대'?2:1)*factor*Math.min(1,Math.max(0,q.pot-ovr(q))/15)*(q.age<22?.3:q.age<28?.2:.08)*(1+(C.fac?.training??0)*.1);
 while(q.prog[s]>=1){q.prog[s]--;q.stat[s]=lim(q.stat[s]+1);q.up=(q.up??0)+1;if(q.up%5===0)q.point=(q.point??0)+1;gain.push(s)}
 return{res,gain,stat:s}}
// 하루 진행: 지도 선수 + 나머지 팀 훈련
function dtDay(pid,name,auto){
 const w=dtWeek(),list=squad(C.my),q=list.find(x=>x.pid===pid),again=q&&w.picks.at(-1)===pid;
 let solo=null;
 if(q){if(again)q.fit=lim(q.fit-DT.repeatLoad,30,100);solo=dtTrain(q,name,DT.solo*(again?DT.repeat:1)*(auto?DT.auto:1),DT.soloLoad)}
 for(const x of list)if(x!==q)w.team+=dtTrain(x,weekPlan(x)[w.day]??'휴식',DT.team,1).gain.length;
 w.picks.push(q?pid:null);w.day++;save();
 return{q,solo,again,name}}
// 자동 선택: 어제와 다른 선수 중 성장 여유와 체력이 큰 선수
const dtAutoPick=()=>squad(C.my).filter(q=>!q.hurt).sort((a,b)=>{const v=q=>Math.max(0,q.pot-ovr(q)+1)*q.fit*(dtWeek().picks.at(-1)===q.pid?.3:1);return v(b)-v(a)})[0];
function dtFinish(){
 const w=dtWeek(),list=squad(C.my);
 for(const q of list){const d=dtBefore(q);
  if(d.hurt){q.hurt=Math.max(0,q.hurt-1);q.fit=Math.min(q.fit,55)}
  for(const[t,l,n,s]of TRAIT)if((q.done[l]??0)>=n&&!q.traits.includes(t)){q.traits.push(t);q.stat[s]=lim(q.stat[s]+4);news(`${q.name} 특성 획득: ${t}`)}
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
  for(const q of squad(C.my)){const b=add(g,`<button><b>${esc(q.name)}</b> <em>${ovr(q)}</em><small>${q.age}세 · ${q.pot<=ovr(q)?'성장 완료':'잠재 '+q.pot} · 체력 ${Math.round(q.fit)}</small><small>${q.hurt?'🚑 부상':w.picks.at(-1)===q.pid?'어제 지도함 · 효과 감소':''}</small></button>`,()=>pickLesson(q));b.disabled=q.hurt>0}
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
