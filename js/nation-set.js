// 나라 세트: 5부위 수집품. 상점·로테이션에는 안 나오고 그 리그의 도전과제 보상으로만 얻습니다 (세트 효과 없음)
// [주 색, 보조 색, 셋째 색]. 문양은 EMBLEM에 있습니다
const SET_COLOR={kr:['#f4f5f7','#1d4fa8','#d32f3c'],jp:['#8f1d22','#e2b23c','#f4f5f7'],cn:['#11806a','#e2b23c','#c4141f'],au:['#1f5c3a','#ffcd00','#f4f5f7'],
 en:['#dfe3ea','#c8102e','#aeb6c2'],us:['#17306b','#f4f5f7','#d32f3c'],es:['#a5121f','#f2c14e','#f4d98a'],de:['#2b2e35','#c8202c','#f0b51f'],it:['#14653a','#f4f5f7','#c4141f'],
 nl:['#e8731a','#f4f5f7','#21468b'],pt:['#14532d','#d9ad4a','#c4141f'],br:['#128a3e','#ffd21f','#1d6fd6'],tr:['#a3151d','#f4f5f7','#e2b23c'],sa:['#0f5c38','#e8c36a','#c79a5b']};
// (도구, 가운데 x,y,z, 크기, 색)
const dot_=(t,x,y,z,r,c)=>t.blob([x,y,z],r,r*.45,r,c,{e:2});
const bar_=(t,x,y,z,a,b,c,w=.2)=>t.tube([x+a[0],y,z+a[1]],[x+b[0],y,z+b[1]],w*Math.abs(a[0]||a[1]||b[0])+.004,.008,c);
const stripes=(t,x,y,z,r,cs)=>cs.forEach((c,i)=>t.tube([x-r,y,z+(1-i)*r*.55],[x+r,y,z+(1-i)*r*.55],r*.27,r*.27,c));
const rays=(t,x,y,z,r,n,c)=>{for(let i=0;i<n;i++){const a=i*6.283/n;t.tube([x,y,z],[x+Math.sin(a)*r*1.5,y,z+Math.cos(a)*r*1.5],r*.22,.004,c)}};
const EMBLEM={
 kr:(t,x,y,z,r,c)=>t.blob([x,y,z],r,r*.45,r,c[1],{paint:m=>m[2]>z+(m[0]-x)*.35?c[2]:c[1]}),
 jp:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r,c[2]);dot_(t,x,y+r*.25,z,r*.6,'#c4141f')},
 cn:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r*.7,c[2]);for(const s of[-1,1])t.tube([x+s*r*.4,y,z],[x+s*r*1.5,y,z+r*1.5],r*.3,.004,c[1])},
 au:(t,x,y,z,r,c)=>[[0,1],[-.8,0],[.8,.2],[0,-1],[.35,-.35]].forEach(([a,b])=>dot_(t,x+a*r,y,z+b*r,r*.28,c[1])),
 en:(t,x,y,z,r,c)=>{t.tube([x-r,y,z],[x+r,y,z],r*.28,r*.28,c[1]);t.tube([x,y,z-r],[x,y,z+r],r*.28,r*.28,c[1])},
 us:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,5,c[1]);dot_(t,x,y,z,r*.45,c[1])},
 es:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,10,c[1]);dot_(t,x,y+r*.2,z,r*.55,c[2])},
 de:(t,x,y,z,r)=>stripes(t,x,y,z,r,['#15171c','#c8202c','#f0b51f']),
 it:(t,x,y,z,r,c)=>[c[0],c[1],c[2]].forEach((k,i)=>t.tube([x+(i-1)*r*.65,y,z-r],[x+(i-1)*r*.65,y,z+r],r*.32,r*.32,k)),
 nl:(t,x,y,z,r,c)=>{for(const s of[-1,0,1])t.tube([x+s*r*.25,y,z-r*.2],[x+s*r*.75,y,z+r*1.1],r*.4,.006,c[0]);t.tube([x,y,z-r*1.3],[x,y,z],r*.14,r*.14,'#2e7d32')},
 pt:(t,x,y,z,r,c)=>{rays(t,x,y,z,r,4,c[1]);dot_(t,x,y+r*.2,z,r*.45,c[2])},
 br:(t,x,y,z,r,c)=>{rays(t,x,y,z,r*.9,4,c[1]);t.blob([x,y,z],r*.9,r*.35,r*.6,c[1],{e:1.2});dot_(t,x,y+r*.3,z,r*.38,c[2])},
 tr:(t,x,y,z,r,c)=>{dot_(t,x,y,z,r*1.15,c[2]);dot_(t,x,y+r*.25,z,r*.75,c[0]);dot_(t,x,y+r*.5,z,r*.28,c[1])},
 sa:(t,x,y,z,r,c)=>{t.tube([x,y,z-r*1.2],[x,y,z+r*.4],r*.2,r*.16,c[2]);for(const a of[-1.4,-.7,0,.7,1.4])t.tube([x,y,z+r*.4],[x+Math.sin(a)*r*1.3,y,z+r*.4+Math.cos(a)*r*.9],r*.25,.004,c[1])}
};
const SET_PART={
 head(t,c,E){const z=t.HZ;t.at_('head','head');dome(t,c[0],.64);t.loft([0,-.02,z+.21],[0,-.02,z+.27],[[0,.475,.405],[1,.47,.4]],c[1],{n:24,e:3.4});
  for(const s of[-1,1]){t.blob([s*.455,0,z],.065,.17,.2,c[0]);t.tube([s*.47,-.05,z+.25],[s*.7,-.3,z+.62],.05,.006,c[1])}t.tube([0,-.05,z+.62],[0,-.22,z+.95],.07,.008,c[2]);E(t,0,.39,z+.43,.085,c)},
 top(t,c,E){for(const s of[-1,1]){t.at_('ua'+s,'top');for(let i=0;i<2;i++){t.blob([s*(.41+i*.05),0,1.44-i*.1],.14,.22,.055,c[0],{e:3});t.blob([s*(.43+i*.05),0,1.405-i*.1],.142,.222,.014,c[1],{e:3})}}
  t.at_('torso','top');t.loft([0,.17,1.05],[0,.17,1.37],[[0,.14,.04],[.7,.23,.055],[1,.17,.04]],c[0],{n:14,e:4});E(t,0,.235,1.22,.085,c)},
 bottom(t,c,E){sides(t,'sk','bottom',s=>{const x=s*.17;t.loft([x,.085,.16],[x,.09,.46],[[0,.06,.035],[.8,.095,.055],[1,.08,.045]],c[0],{n:10,e:3});t.blob([x,.11,.52],.1,.065,.095,c[1],{e:3});t.tube([x,0,.2],[x,0,.235],.115,.115,c[2]);E(t,x,.175,.52,.048,c)})},
 claw(t,c,E){t.at_('claw','claw');t.tube([.462,.004,1.0],[.54,.028,.8],.118,.104,c[0]);for(const[a,b]of[[[.465,.005,.995],[.474,.008,.97]],[[.528,.024,.83],[.537,.027,.807]]])t.tube(a,b,.128,.124,c[1]);E(t,.6,.11,.9,.055,c)},
 shoe(t,c,E){sides(t,'ft','shoe',s=>{const x=s*.17;t.blob([x,.07,.1],.135,.215,.092,c[0],{e:3.5});t.blob([x,.07,.03],.145,.228,.028,c[1],{e:3.5});t.tube([x,0,.14],[x,0,.33],.118,.112,c[0]);t.tube([x,0,.31],[x,0,.35],.128,.128,c[1]);E(t,x,.13,.25,.045,c)})}
};
const PART_NAME={head:'투구',top:'갑옷',bottom:'각반',claw:'완갑',shoe:'부츠'};
// 부위별 획득 조건: [항목, 목표, 설명]
const SET_GOAL={shoe:['apps',5,'리그 5경기 출전'],bottom:['apps',15,'리그 15경기 출전'],claw:['goals',10,'리그 10골'],top:['goals',30,'리그 30골'],head:['title',1,'리그 우승']};
function leagueNow(){
 if(C.mode==='career'){const q=C.players.find(q=>q.pid===C.me);return{apps:q.apps||0,goals:q.goals||0}}
 const t=C.table.find(t=>t.id===C.my);return{apps:t.p,goals:t.gf}}
function logLeague(){const n=leagueNow(),r=((C.lg??={})[C.league]??={apps:0,goals:0});r.apps+=n.apps;r.goals+=n.goals}
function leagueStat(id,key){
 if(key==='title')return(C.won??[]).includes(id)?1:0;
 return(C.lg?.[id]?.[key]??0)+(C.league===id?leagueNow()[key]:0)}
// 상점에 있던 대표 장비 14개도 세트 부위가 된다
for(const row of EQ.shop)if(SET_COLOR[row[4]])row[5]=row[4];
for(const[nat,c]of Object.entries(SET_COLOR)){
 for(const slot in SET_PART){
  if(EQ.shop.some(r=>r[5]===nat&&r[0]===slot))continue;
  const style=`set_${nat}_${slot}`;
  EQ.shop.push([slot,`${LEAGUES[nat].name} ${PART_NAME[slot]}`,700,c[0],style,nat]);
  GEAR_SHAPES[style]=t=>SET_PART[slot](t,c,EMBLEM[nat])}
 for(const[slot,[key,n,desc]]of Object.entries(SET_GOAL)){
  const i=EQ.shop.findIndex(r=>r[5]===nat&&r[0]===slot);
  ACH.push({id:`set_${nat}_${slot}`,name:`${LEAGUES[nat].name} 세트 ${PART_NAME[slot]}`,desc:`${LEAGUES[nat].name} ${desc}`,test:()=>leagueStat(nat,key)>=n,
   reward:()=>{if(!(C.inv??[]).some(o=>o.shop===i)){gain({s:slot,g:0,shop:i});news(`🎁 ${EQ.shop[i][1]} 획득`)}}})}}
const setSummary=()=>'<section>'+Object.keys(SET_COLOR).map(n=>`<p class="${Object.keys(SET_GOAL).every(s=>C.ach[`set_${n}_${s}`])?'win':''}"><span>${LEAGUES[n].name} 세트</span><b>${Object.keys(SET_GOAL).filter(s=>C.ach[`set_${n}_${s}`]).length}/5</b></p>`).join('')+'</section>';
