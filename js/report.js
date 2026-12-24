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
{const s=strike;strike=(name,o,pw)=>{const q=p;s(name,o,pw);if(last===q&&!trail.length)noteKick(q,!/패스|크로스/.test(name))}}
{const c=crossBall;crossBall=(q,k,w)=>{const t=last;c(q,k,w);if(last===q&&b.ghost>time)noteKick(q,false)}}
{const v=volley;volley=q=>{v(q);if(last===q&&q.volleyT>time)noteKick(q,true)}}
{const a=actors;actors=dt=>{a(dt);if(!mrec)return;
 if(mrec.shot&&time<mrec.shot.until&&last?.gk&&last.team!==mrec.shot.q.team){cnt(last,'save');mrec.shot=null}
 const h=holder;if(!h)return;mrec.poss[h.team>0?0:1]+=dt;
 // 잠깐 스친 것은 세지 않고, 계속 잡고 있을 때만 소유가 바뀐 것으로 본다
 if(h!==mrec.cand){mrec.cand=h;mrec.since=time;return}
 if(time-mrec.since<.3||h===mrec.holder)return;
 const ps=mrec.pass;
 if(ps&&h!==ps.q){if(h.team===ps.q.team)cnt(ps.q,'ok');else cnt(h,'steal');mrec.pass=null}
 else if(!ps&&mrec.holder&&mrec.holder.team!==h.team)cnt(h,'steal');
 mrec.holder=h}}
{const pc=playCareerMatch;playCareerMatch=function(){const ok=pc();mrec=ok&&C.mode==='manager'?{p:{},t:[blank_(),blank_()],poss:[0,0]}:null;return ok}}
{const s=simMatch;simMatch=m=>{const r=s(m);if(m.h===C.my||m.a===C.my)simLast={m,r};return r}}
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
 const players_=played[0].map(find).filter(Boolean).map(q=>{const e=(mine&&mrec?.p[q.pid])||null,g=goals(q.pid);
  let v=6+g*1+result*.4-(q.gk?score_[1]*.25:0)+(q.gk&&!score_[1]?.6:0);
  v+=e?e.ok*.08-(e.pass-e.ok)*.08+e.on*.15+e.steal*.15+e.save*.3:(ovr(q)-avg(played[0]))*.04+rint(-4,4)/10;
  const rating=Math.round(lim(v,4,10)*10)/10;q.ratings=[...(q.ratings??[]),rating].slice(-5);
  return{name:q.name,pos:q.gk?'키퍼':q.tend,g,rating,e}}).sort((a,z)=>z.rating-a.rating);
 C.report={opp,score:score_,team,players:players_,est:!(mine&&mrec),seen:false};mrec=null;
}
{const r=playRound;playRound=function(mine){const m=C&&C.mode==='manager'?nextMatch():null,ok=r(mine);if(ok&&m){buildReport(m,mine);save()}return ok}}
function showReport(){
 const r=C.report;if(!r||document.querySelector('.rp'))return;r.seen=true;save();
 const res=r.score[0]>r.score[1]?'승리':r.score[0]<r.score[1]?'패배':'무승부',best=r.players[0];
 const bar=(label,key,unit='')=>{const [a,c]=r.team.map(t=>t[key]),sum=a+c||1;return`<div class="rp-stat"><b>${a}${unit}</b><span>${label}</span><b>${c}${unit}</b><i style="--v:${a/sum*100}%"></i></div>`};
 const m=el(`<div class="sheet rp"><section><header class="${res==='승리'?'win':res==='패배'?'lose':''}"><span>${esc(C.clubs[C.my].name)}</span><strong>${r.score[0]} : ${r.score[1]}</strong><span>${esc(r.opp)}</span></header>
 <p class="rp-mom">${res} · 최우수 선수 <b>${esc(best?.name??'-')}</b> ${best?.rating.toFixed(1)??''}${r.est?' · <em>모의 경기: 기록은 전력 기반 추정치</em>':''}</p>
 <div class="rp-cols"><div>${bar('점유율','poss','%')}${bar('슛','shot')}${bar('유효슛','on')}${bar('패스 성공률','rate','%')}${bar('공 뺏기','steal')}${bar('선방','save')}</div>
 <ol>${r.players.map(q=>`<li><span><b>${esc(q.name)}</b><small>${q.pos}${q.g?` · ⚽ ${q.g}`:''}${q.e?.pass?` · 패스 ${q.e.ok}/${q.e.pass}`:''}</small></span><u class="${q.rating>=7?'good':q.rating<5.5?'bad':''}">${q.rating.toFixed(1)}</u></li>`).join('')}</ol></div></section></div>`);
 const x=el('<button class="hot">확인</button>');x.onclick=()=>m.remove();m.firstChild.append(x);root.append(m);
}
{const d=dashboard;dashboard=function(){const[top,box]=d();if(C.report){const r=C.report,b=el(`<button><i>📊</i><span><b>지난 경기 보고서</b><small>${r.score[0]} : ${r.score[1]} ${esc(r.opp)}</small></span><u>›</u></button>`);b.onclick=showReport;box.querySelector('h3').after(b);box.querySelector('.mx-ok')?.remove()}return[top,box]}}
{const base=render;render=function(){base();document.querySelector('.rp')?.remove();if(!inMgr())return;
 if(C.report&&!C.report.seen)showReport();
 for(const b of main.querySelectorAll('.fm-squad>button')){const q=squad(C.my).find(q=>b.querySelector('b')?.textContent.startsWith(q.name+' '));if(q?.ratings?.length)b.append(el(`<small>최근 평점 ${(q.ratings.reduce((a,c)=>a+c,0)/q.ratings.length).toFixed(1)}</small>`))}}}
render();
