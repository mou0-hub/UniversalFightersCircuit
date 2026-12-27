// 국제 대회. TOURNEYS에 항목을 더 쓰면 개최·대진·화면에 자동 적용됩니다
// every: 몇 시즌마다, teams(top): 참가 8팀 [{name,power,mine}], prize: 우승 상금, ui: [배경, 글자, 강조]
const TOURNEYS={
 cl:{name:'챔피언스리그',every:1,prize:5000,ui:['radial-gradient(circle at 50% -20%,#2b3fa8,#050a24 70%)','#eef1ff','#aebcff'],
  teams:top=>[...top.slice(0,3),...Object.entries(LEAGUES).filter(([k])=>k!==C.league).sort((a,b)=>b[1].ovr+lrnd()*10-a[1].ovr-lrnd()*10).slice(0,5).map(([,l])=>({name:l.clubs[rint(0,2)],power:l.ovr+rint(-2,4)}))]},
 wc:{name:'월드컵',every:4,prize:3000,ui:['repeating-linear-gradient(115deg,#0b5d3b 0 48px,#0a5435 48px 96px)','#fffbe8','#ffd24a'],
  teams:()=>[...Object.entries(LEAGUES).sort((a,b)=>(b[0]===C.league)-(a[0]===C.league)||b[1].ovr+lrnd()*16-a[1].ovr-lrnd()*16).slice(0,7).map(([k,l])=>({name:l.name,power:l.ovr+rint(-3,3),mine:k===C.league&&C.mode==='career'&&ovr(C.players.find(q=>q.pid===C.me))>=l.ovr-3})),{name:'아르헨티나',power:80+rint(-3,3)}]}
};
function tourneyGame(h,a){
 const goals=d=>{let n=0;for(let i=0;i<12;i++)n+=lrnd()<lim(.14+d*.006,.03,.35);return n};
 const x=goals(h.power-a.power),y=goals(a.power-h.power);let pk=null;
 if(x===y){pk=[3+rint(0,2),3+rint(0,2)];if(pk[0]===pk[1])pk[rint(0,1)]++}
 return{h:h.name,a:a.name,x,y,pk,w:(pk?pk[0]>pk[1]:x>y)?h:a,mine:!!(h.mine||a.mine)}}
function runTourney(id,season,top){
 const t=TOURNEYS[id];let alive=t.teams(top).map(v=>[lrnd(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);const rounds=[];
 while(alive.length>1){const games=[];for(let i=0;i<alive.length;i+=2)games.push(tourneyGame(alive[i],alive[i+1]));alive=games.map(m=>m.w);rounds.push(games.map(({w,...m})=>({...m,w:w.name})))}
 const champ=alive[0];if(champ.mine)C.clubs[C.my].money+=t.prize;
 news(`${t.name} 우승: ${champ.name}`);(C.tourneys??=[]).push({id,season,rounds,champ:champ.name,mine:!!champ.mine});(C.tShow??=[]).push(C.tourneys.length-1)}
seasonStep('world',kept=>{if(kept.title)C.won=[...new Set([...(C.won??[]),C.league])];for(const[id,t]of Object.entries(TOURNEYS))if(kept.season%t.every===0)runTourney(id,kept.season,kept.top);abroadOffers()},
 ()=>(logLeague(),{season:C.season,title:standings()[0].id===C.my,top:standings().map(r=>({name:C.clubs[r.id].name,mine:r.id===C.my,power:Math.round(lineup(r.id).field.reduce((s,q)=>s+ovr(q),0)/4)}))}));
function showTourney(){
 if(!C?.tShow?.length||document.querySelector('.tourney'))return;
 const r=C.tourneys[C.tShow[0]],t=TOURNEYS[r.id],box=document.createElement('div');box.className='tourney '+r.id;
 ['bg','ink','hi'].forEach((k,i)=>box.style.setProperty('--t-'+k,t.ui[i]));
 const team=(m,n,s,p)=>`<p class="${m.w===n?'win':''}"><span>${esc(n)}</span><b>${s}${p!=null?` (${p})`:''}</b></p>`;
 box.innerHTML=`<h2>${r.season}시즌 ${t.name}</h2>`+r.rounds.map((g,i)=>`<h4>${['8강','4강','결승'][i]}</h4>`+g.map(m=>`<section class="${m.mine?'mine':''}">${team(m,m.h,m.x,m.pk?.[0])}${team(m,m.a,m.y,m.pk?.[1])}</section>`).join('')).join('')+`<h3>🏆 ${esc(r.champ)}${r.mine?' (우리 팀 우승)':''}</h3><button>확인</button>`;
 box.querySelector('button').onclick=()=>{C.tShow.shift();save();box.remove();showTourney();homeExtras()};
 document.body.append(box)}
