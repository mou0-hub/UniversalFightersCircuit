// 도전과제. [항목, 목표들, 이름, 설명]을 추가하면 자동 적용됩니다
const ACH=[['goals',[1,10,25,50,100,200,300],'골잡이','통산 {}골'],['apps',[1,10,30,50,100,200,300],'개근','통산 {}경기 출전'],
 ['ovr',[60,65,70,75,80,85,90],'성장','능력치 {} 달성'],['season',[2,3,5,10,15,20],'베테랑','{}시즌 진입'],
 ['pop',[10,30,60,90],'스타','인기 {}'],['wallet',[500,3000,10000,50000],'부자','누적 주급 {}'],
 ['titles',[1,3,5,10],'우승 청부사','리그 우승 {}회'],['cl',[1,3,5],'대륙의 왕','챔피언스리그 우승 {}회'],
 ['wc',[1,2,3],'세계 정상','월드컵 우승 {}회'],['visited',[2,3,5,8],'저니맨','{}개 리그 경험']]
 .flatMap(([k,ns,name,d])=>ns.map((n,i)=>({id:k+n,name:`${name} ${i+1}`,desc:d.replace('{}',n),test:s=>s[k]>=n})))
 .concat(Object.entries(LEAGUES).map(([id,l])=>({id:'champ_'+id,name:`${l.name} 정복`,desc:`${l.name} 리그 우승`,test:s=>s.won.includes(id)})));
function achStats(){
 const q=C.players.find(q=>q.pid===C.me),past=k=>C.history.reduce((a,h)=>a+(h.me?.[k]??0),0),cups=id=>(C.tourneys??[]).filter(t=>t.id===id&&t.mine).length;
 return{goals:q?past('goals')+q.goals:0,apps:q?past('apps')+q.apps:0,ovr:q?ovr(q):0,pop:q?.pop??0,wallet:C.wallet??0,season:C.season,
  titles:C.history.filter(h=>h.rank===1).length,cl:cups('cl'),wc:cups('wc'),visited:(C.visited??[C.league]).length,won:C.won??[]}}
function popup(cls,html){const box=document.createElement('div');box.className='tourney '+cls;box.innerHTML=html;document.body.append(box);return box}
function checkAch(){
 if(!C)return;const s=achStats(),got=C.ach??={},fresh=ACH.filter(a=>!got[a.id]&&a.test(s));
 for(const a of fresh){got[a.id]=C.season;a.reward?.();news(`🏅 도전과제 달성: ${a.name}`)}
 if(fresh.length)save()}
function showAch(){
 const box=popup('ach',`<h2>도전과제 ${Object.keys(C.ach).length}/${ACH.length}</h2>`+setSummary()+ACH.map(a=>`<p class="${C.ach[a.id]?'win':''}"><span>${C.ach[a.id]?'🏅':'🔒'} ${a.name}</span><b>${a.desc}</b></p>`).join('')+'<button>닫기</button>');
 box.querySelector('button').onclick=()=>box.remove()}
// 해외 이적: 내 능력치가 (리그 ovr - 4) 이상인 리그에서 제안
function abroadOffers(){
 const q=C.players.find(q=>q.pid===C.me);if(C.mode!=='career'||!q)return;
 C.abroad=Object.entries(LEAGUES).filter(([k,l])=>k!==C.league&&ovr(q)>=l.ovr-4).sort((a,b)=>b[1].ovr-a[1].ovr).slice(0,4).map(([id])=>({id,club:rint(0,7)}))}
function moveLeague({id,club}){
 const q=C.players.find(q=>q.pid===C.me),names=LEAGUES[id].clubs;
 C.visited=[...new Set([...(C.visited??[C.league]),C.league,id])];C.league=id;
 for(const p of C.players)if(p.pid!==C.me){Object.assign(p,nameFor(id));const n=natFace(p);if(p.face)p.face={...p.face,skin:n.skin,hair:n.hair}}
 C.clubs.forEach((c,i)=>{c.name=names[i];c.rival={}});
 C.my=q.club=club;q.years=2;C.offers=[];levelAI();q.wage=wageAsk(q,club);C.schedule=makeSchedule();
 news(`✈ ${names[club]} 이적`)}
function showAbroad(){
 if(!C?.abroad?.length||document.querySelector('.tourney'))return;
 const box=popup('abroad','<h2>해외 구단의 제안</h2>'+C.abroad.map((o,i)=>`<section><p class="win"><span>${LEAGUES[o.id].name} · ${LEAGUES[o.id].clubs[o.club]}</span><b>AI ${LEAGUES[o.id].ovr}</b></p><button data-i="${i}">이적</button></section>`).join('')+'<button data-i="-1">잔류</button>');
 box.onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;if(i>=0)moveLeague(C.abroad[i]);C.abroad=[];save();box.remove();render()}}
function homeExtras(){
 checkAch();showAbroad();
 const main_=document.querySelector('.banner')?.parentElement;
 if(C&&main_&&!main_.querySelector('.ach-open')){const b=document.createElement('button');b.className='ach-open';b.textContent=`🏅 도전과제 ${Object.keys(C.ach).length}/${ACH.length}`;b.onclick=showAch;main_.querySelector('.banner').after(b)}}
