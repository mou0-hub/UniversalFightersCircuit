// 리그 기록실: 이번 시즌 개인 순위
const REC=[
 ['득점왕','골',q=>q.goals||null],
 ['경기당 득점','골',q=>q.apps>=3&&q.goals?q.goals/q.apps:null,2],
 ['최다 승리','승',q=>q.wins||null],
 ['클린시트','경기',q=>q.gk&&q.cs?q.cs:null],
 ['최소 실점률','실점/경기',q=>q.gk&&q.ka>=3?q.ga/q.ka:null,2,true],
 ['평균 평점','점',q=>formOf(q),1],
 ['인기 스타','점',q=>q.pop?Math.round(q.pop):null]];
let recTab=0;
function recFace(q){try{const club=C.clubs[q.club];return portrait({id:q.cid??'',tend:q.tend,gk:q.gk,ht:q.ht??176,wt:q.wt??70},52,64,q.cid?q:{pid:q.pid,tend:q.tend,gk:q.gk,ht:q.ht??176,wt:q.wt??70,face:q.face,look:q.look??{},kit:{shirt:club.color??'#3d6da8'}})}catch(e){return el('<i class="rec-none">👤</i>')}}
MVIEW.records=()=>{
 const[title,unit,val,digits=0,low]=REC[recTab],box=el(`<div class="rec"><div class="rec-tabs"></div><h2>${C.season}시즌 ${title}</h2></div>`);
 REC.forEach((r,i)=>box.firstChild.append(B(r[0],()=>{recTab=i},i===recTab?'on':'')));
 const list=C.players.filter(q=>q.club!=null).map(q=>({q,v:val(q)})).filter(x=>x.v!=null).sort((a,b)=>(low?a.v-b.v:b.v-a.v)||a.q.apps-b.q.apps).slice(0,10);
 list.forEach((x,i)=>{const row=el(`<article class="${i?'':'first'} ${x.q.club===C.my?'mine':''}"><b>${i+1}</b><span><strong>${esc(x.q.name)}</strong><small>${esc(C.clubs[x.q.club].name)}, ${x.q.apps}경기</small></span><em>${x.v.toFixed(digits)}<small>${unit}</small></em></article>`);row.children[0].after(recFace(x.q));box.append(row)});
 if(!list.length)box.append(el('<p>아직 기록이 없습니다. 경기를 치르면 순위가 채워집니다.</p>'));
 main.append(box);
 const tabs=box.firstChild,on=tabs.children[recTab];tabs.scrollLeft=on.offsetLeft-(tabs.clientWidth-on.offsetWidth)/2};
GROUPS.find(g=>g[0]==='리그')[2].splice(3,0,['기록','records']);
render();
