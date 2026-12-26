// 컵 경기 관전/결과만 보기. 컵 경기를 끝내기 전에는 다음 리그 경기를 진행할 수 없다
let cupGo=false;
{const base=watchMatch;watchMatch=layer('watchMatch','cupwatch',watchMatch,()=>()=>{if(C?.cupTie&&!cupGo)return toast('컵 경기를 먼저 치러 주세요');cupGo=false;base();if(!live)delete C.cupLive})}
const watchCup=()=>{C.cupLive=cupMatch();cupGo=true;watchMatch()};
const skipCup=()=>{playCup(C.cupTie);note=C.news[0].t;save()};
{const base=MVIEW.mhome;MVIEW.mhome=layer('MVIEW.mhome','cupwatch',MVIEW.mhome,()=>()=>{base();if(!C.cupTie||C.prep||C.stove||C.pending.length||C.fired)return;
 const m=cupMatch();main.querySelector(':scope>.dock')?.remove();
 main.prepend(el(`<section><h3>컵 ${C.cupTie}</h3><div class="vs"><b>${nm(m.h)}</b><i>VS</i><b>${nm(m.a)}</b></div><p>단판 승부 · 무승부는 승부차기</p></section>`));
 dock().append(B('▶ 컵 경기 관전',watchCup,'hot'),B('컵 결과만 보기',skipCup))})}
