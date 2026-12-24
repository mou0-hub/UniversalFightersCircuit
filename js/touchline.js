// 감독 모드 관전 화면: 경기 중 전술·포메이션·교체·배속. modes.js 다음에 불러옵니다
const bench_=document.createElement('div');bench_.id='touchline';bench_.hidden=true;document.body.append(bench_);
let subOpen=false,subOut=0;
function tbtn(to,text,fn,on){const e=document.createElement('button');e.textContent=text;if(on)e.className='on';e.onclick=()=>{fn();drawTouchline()};to.append(e);return e}
function drawTouchline(){
 bench_.innerHTML='';const row=()=>bench_.appendChild(document.createElement('div'));
 if(subOpen){
  const a=row(),b_=row();a.append('나갈 선수');b_.append('들어올 선수');
  field(1).forEach((q,i)=>tbtn(a,`${q.name} ${Math.round(q.sta*100)}%`,()=>subOut=i,i===subOut));
  if(used[1]<TUNE.sta.subs)bench[1].forEach((r,i)=>tbtn(b_,`${r[0]} · ${r[1]}`,()=>{substitute(1,field(1)[subOut],i);subOpen=false;paused=false}));
  tbtn(b_,'닫기',()=>{subOpen=false;paused=false});return}
 const a=row(),b_=row();
 for(const v of Object.keys(TACTIC))tbtn(a,v,()=>{coach.tactic[0]=v;say('전술 지시: '+v)},coach.tactic[0]===v);
 for(const v of Object.keys(FORM))tbtn(b_,v,()=>{coach.form[0]=v;say('포메이션 변경: '+v)},coach.form[0]===v);
 tbtn(a,`교체 (${TUNE.sta.subs-used[1]})`,()=>{if(!paused){subOpen=true;paused=true}});
 for(const n of[1,2,4])tbtn(a,n+'배속',()=>simSpeed=n,simSpeed===n);
}
function watchMatch(){
 spectating=true;simSpeed=1;subOpen=false;
 if(!playCareerMatch()){spectating=false;return}
 root.hidden=true;pad.hidden=true;bench_.hidden=false;document.body.classList.add('spectate');drawTouchline()}
const openBefore=openCareer;
openCareer=function(){spectating=false;simSpeed=1;bench_.hidden=true;document.body.classList.remove('spectate');openBefore()};
