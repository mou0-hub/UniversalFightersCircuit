// 상점 꾸미기 미리보기: 눌러서 입어 보고, 마음에 들면 구매. shop.js 다음에 불러옵니다
let pvTry={},pvYaw=-.45,pvPid=null,pvScroll=0;
// 입어 보는 중인 항목을 얹은 임시 선수(저장되지 않음)
function pvPlayer(q){
 const look={...q.look};for(const[kind,c]of Object.entries(pvTry)){look[kind+'Id']=c[0];if(kind==='hair')look.hair=c[4]}
 return{...q,look,kit:q.kit??{shirt:C.clubs[C.my].color??'#3d6da8'}}}
SHOP['꾸미기']=()=>{
 const q=shopQ();if(pvPid!==q.pid){pvPid=q.pid;pvTry={}}
 const who=el('<div class="fm-row"></div>');for(const x of squad(C.my))who.append(B(esc(x.name),()=>shopPid=x.pid,x===q?'on':''));
 const wrap_=el('<div class="pv"><div class="pv-view"><canvas width="360" height="440" aria-label="꾸미기 미리보기, 좌우로 끌어 회전"></canvas><div class="pv-acts"></div></div><div class="pv-list"></div></div>');
 const[view,list]=wrap_.children,cv=view.firstChild,acts=view.lastChild;main.append(who,wrap_);
 const shape=model(worn(q),pvPlayer(q)),look=()=>draw3d(cv,shape,pvYaw,172,1.2);
 let x0=null;cv.onpointerdown=e=>{x0=e.clientX;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(x0==null)return;pvYaw+=(e.clientX-x0)*.012;x0=e.clientX;look()};
 cv.onpointerup=cv.onpointercancel=()=>x0=null;look();
 const tried=Object.values(pvTry),need=tried.filter(c=>!ownCos(c)),cost=need.reduce((a,c)=>a+price(c[3]),0);
 if(tried.length)acts.append(B(cost?`구매하고 착용 ◆ ${cost}`:'착용하기',()=>{
   if(cost&&!spend(cost))return;(C.cos??=[]).push(...need.map(c=>c[0]));
   for(const c of tried)if(q.look?.[c[1]+'Id']!==c[0])wear(q,c);pvTry={};save();toast('착용했습니다')},'hot'),
  B('원래대로',()=>pvTry={}));
 else acts.append(el('<small>상품을 누르면 입어 볼 수 있어요</small>'));
 for(const[kind,title]of Object.entries(KIND)){const row=el('<div class="cos-row"></div>');
  for(const c of COSMETIC.filter(c=>c[1]===kind)){const on=pvTry[kind]?pvTry[kind]===c:q.look?.[kind+'Id']===c[0];
   row.append(B(`${c[4].startsWith('#')?`<i style="background:${c[4]}"></i>`:''}${c[2]}<small>${ownCos(c)?'보유':'◆ '+price(c[3])}</small>`,()=>{if(pvTry[kind]===c)delete pvTry[kind];else pvTry[kind]=c},on?'on':''))}
  list.append(el(`<h4>${title}</h4>`),row)}
 list.onscroll=()=>pvScroll=list.scrollTop;requestAnimationFrame(()=>list.scrollTop=pvScroll)};
render();
