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
{const s=strike;strike=layer('strike','report',strike,()=>(name,o,pw)=>{const q=p;s(name,o,pw);if(last===q&&!trail.length)noteKick(q,!/패스|크로스/.test(name))})}
{const c=crossBall;crossBall=(q,k,w)=>{const t=last;c(q,k,w);if(last===q&&b.ghost>time)noteKick(q,false)}}
{const v=volley;volley=q=>{v(q);if(last===q&&q.volleyT>time)noteKick(q,true)}}
{const a=actors;actors=layer('actors','report',actors,()=>dt=>{a(dt);if(!mrec)return;
 if(mrec.shot&&time<mrec.shot.until&&last?.gk&&last.team!==mrec.shot.q.team){cnt(last,'save');mrec.shot=null}
 const h=holder;if(!h)return;mrec.poss[h.team>0?0:1]+=dt;
 // 잠깐 스친 것은 세지 않고, 계속 잡고 있을 때만 소유가 바뀐 것으로 본다
 if(h!==mrec.cand){mrec.cand=h;mrec.since=time;return}
 if(time-mrec.since<.3||h===mrec.holder)return;
 const ps=mrec.pass;
 if(ps&&h!==ps.q){if(h.team===ps.q.team)cnt(ps.q,'ok');else cnt(h,'steal');mrec.pass=null}
 else if(!ps&&mrec.holder&&mrec.holder.team!==h.team)cnt(h,'steal');
 mrec.holder=h})}
{playCareerMatch=layer('playCareerMatch','report',playCareerMatch,pc=>function(){const ok=pc();mrec=ok&&C.mode==='manager'?{p:{},t:[blank_(),blank_()],poss:[0,0]}:null;return ok})}
{const s=simMatch;simMatch=layer('simMatch','report',simMatch,()=>m=>{const r=s(m);if(m.h===C.my||m.a===C.my)simLast={m,r};return r})}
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
  return{name:q.name,pos:q.gk?'키퍼':q.tend,age:q.age,ht:q.ht,wt:q.wt,ovr:ovr(q),season:[q.apps??0,q.goals??0],form:q.ratings,g,rating,e}}).sort((a,z)=>z.rating-a.rating);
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
