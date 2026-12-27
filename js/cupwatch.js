// 컵 경기 관전/결과만 보기. 컵 경기를 끝내기 전에는 다음 리그 경기를 진행할 수 없다
let cupGo=false;
{const base=watchMatch;watchMatch=layer('watchMatch','cupwatch',watchMatch,()=>()=>{if(C?.cupTie&&!cupGo)return toast('컵 경기를 먼저 치러 주세요');cupGo=false;base();if(!live)delete C.cupLive})}
const watchCup=()=>{C.cupLive=cupMatch();cupGo=true;watchMatch()};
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
{const base=MVIEW.mhome;MVIEW.mhome=layer('MVIEW.mhome','cupwatch',MVIEW.mhome,()=>()=>{base();cupResult();if(!C.cupTie||C.stove||C.pending.length||C.fired)return;
 const m=cupMatch(),card_=el(`<section class="cup-week"><small>🏆 컵 대회 주간</small><h3>컵 ${C.cupTie}</h3><div class="vs"><b>${nm(m.h)}</b><i>VS</i><b>${nm(m.a)}</b></div><p>${C.prep?'훈련 주간을 마치면 경기할 수 있습니다':'지면 탈락 · 무승부는 승부차기'}</p></section>`);
 for(const h of main.querySelectorAll('section>h3'))if(h.textContent==='다음 리그 경기')h.parentElement.remove();
 if(!C.prep){main.querySelector(':scope>.dock')?.remove();card_.append(B('▶ 컵 경기 관전',watchCup,'hot'),B('컵 결과만 보기',()=>{skipCup();render()}))}
 card_.append(B('대진표 보기',()=>{fmTab.mhome=2;mtab='mhome'}));main.prepend(card_)})}
