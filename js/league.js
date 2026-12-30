// ===== career-data =====
// 커리어·감독 모드 조정 데이터. 항목을 추가하면 자동 적용
const CD={
 create:{base:55,points:200,min:30,max:85},
 clubs:['서울 스파크','부산 타이드','인천 게일','대구 블레이즈','광주 루멘','대전 코멧','수원 팔콘','제주 웨이브'],
 sur:'김이박최정강조윤장임한오서신권황'.split(''),
 giv:['도윤','서준','하준','지호','민재','현우','준서','건우','우진','선우','태양','시우','연우','재현','승민','유찬'],
 squad:{min:6,max:10},halfSeason:7,
 focus:{균형:null,공격:['슛파워','골결정력','중거리슛','커브','위치선정'],패스:['짧은패스','긴패스','판단','터치','시야'],신체:['속도','가속도','민첩','밸런스','몸싸움'],수비:['태클','슬라이딩','블로킹','적극성','반응속도','위치선정']},
 money:{start:5000,sponsor:120,ticket:.08,win:120,draw:50,prize:[3000,1800,1200,800,500,400,300,200]},
 // when: 발생 조건, pick: 선택지 [설명, {인기 pop, 팬 fans, 사기 morale, 돈 money, 성장 xp}]
 events:[
  {id:'tv',text:'방송 출연 제안',when:c=>c.me.pop>25,pick:[['출연한다',{pop:6,fans:200,morale:-3}],['훈련에 집중',{xp:1}]]},
  {id:'fan',text:'팬 사인회 요청',when:c=>c.club.fans>3000,pick:[['연다',{pop:2,fans:350}],['거절',{fans:-100}]]},
  {id:'camp',text:'특별 훈련 캠프',when:()=>true,pick:[['참가',{xp:2,money:-200,morale:-2}],['휴식',{morale:8}]]},
  {id:'slump',text:'연패에 팬들이 흔들린다',when:c=>c.club.streak<=-3,pick:[['공개 사과',{fans:100,pop:-2}],['정면 돌파',{morale:6,fans:-150}]]},
  {id:'sponsor',text:'후원사 광고 촬영',when:c=>c.club.fans>6000,pick:[['촬영',{money:700,morale:-3}],['거절',{morale:3}]]}]
};
CD.pos=['전방','좌측','우측','후방'];
CD.nations=['대한민국','일본','브라질','잉글랜드','스페인','프랑스','아르헨티나','미국'];
CD.gear=[{id:'base',name:'기본화',price:0,mod:{}},{id:'sprint',name:'질주화',price:300,mod:{속도:4,가속도:3}},{id:'grip',name:'접지화',price:300,mod:{밸런스:5,민첩:3}},{id:'power',name:'강타화',price:500,mod:{슛파워:5,몸싸움:3}}];
;
// ===== league-data =====
// 리그 추가: 아래에 한 항목만 더 쓰면 선택 목록·AI 능력치·UI 색·구장·공에 자동 적용됩니다
// ovr: AI 평균 능력치(고정), ui: [강조색, 배경], stadium: sky, 잔디 2색, 선, 테두리, 관중색, tiers 관중석 단수, roof
const LEAGUES={
 kr:{name:'대한민국',ovr:58,clubs:['서울 스파크','부산 타이드','인천 게일','대구 블레이즈','광주 루멘','대전 코멧','수원 팔콘','제주 웨이브'],ui:['#c8ff2e','#0a0e14'],ball:['#ffb000','#1b1b1b'],
  stadium:{sky:'#10272f',grass:['#d5e5e9','#c9dde3'],line:'#d23b45',rim:'#ffb000',crowd:['#d23b45','#2e6fd0','#eee'],tiers:4,roof:false}},
 en:{name:'잉글랜드',ovr:80,clubs:['런던 라이온즈','맨체스터 포지','리버풀 타이즈','버밍엄 벨스','리즈 로지스','뉴캐슬 매그파이','브리스톨 앵커','셰필드 블레이즈'],ui:['#00ffa3','#1b0a2e'],ball:['#ffffff','#6a1fb0'],
  stadium:{sky:'#1a1030',grass:['#4f9a4a','#46893f'],line:'#f4f4f4',rim:'#6a1fb0',crowd:['#c8102e','#fff','#6a1fb0'],tiers:7,roof:true}},
 es:{name:'스페인',ovr:78,clubs:['마드리드 코로나','바르셀로나 마레','세비야 솔','발렌시아 나랑하','빌바오 로블레','말라가 코스타','사라고사 레온','그라나다 루나'],ui:['#ffc83d','#24090d'],ball:['#ffe14d','#c8102e'],
  stadium:{sky:'#e0824a',grass:['#6aa84f','#5c9744'],line:'#fff6d5',rim:'#c8102e',crowd:['#c8102e','#ffc400','#7a0019'],tiers:8,roof:false}},
 de:{name:'독일',ovr:77,clubs:['뮌헨 아들러','도르트문트 볼트','베를린 베어','함부르크 하펜','쾰른 돔','프랑크푸르트 팔케','슈투트가르트 로스','브레멘 안커'],ui:['#ff3b3b','#101010'],ball:['#ffffff','#e2001a'],
  stadium:{sky:'#07070a',grass:['#3f8a45','#367a3c'],line:'#ffffff',rim:'#ffce00',crowd:['#ffce00','#111','#e2001a'],tiers:9,roof:true}},
 it:{name:'이탈리아',ovr:76,clubs:['밀라노 디아볼로','토리노 토로','로마 루파','나폴리 베수비오','피렌체 질리오','제노바 그리포','볼로냐 토레','베네치아 레오네'],ui:['#4da3ff','#061a2e'],ball:['#f7f7f7','#008c45'],
  stadium:{sky:'#0b2a4a',grass:['#5a9e55','#4d8c49'],line:'#eef7ff',rim:'#0066cc',crowd:['#008c45','#fff','#cd212a'],tiers:6,roof:false}},
 nl:{name:'네덜란드',ovr:71,clubs:['암스테르담 카날','로테르담 도크','에인트호번 리흐트','위트레흐트 토런','알크마르 카스','흐로닝언 노르트','아른헴 브뤼흐','트벤터 로스'],ui:['#ff7a1a','#0d1420'],ball:['#ff7a1a','#ffffff'],
  stadium:{sky:'#8fbbe0',grass:['#58a84c','#4c9642'],line:'#ffffff',rim:'#ff7a1a',crowd:['#ff7a1a','#ff9d4d','#21468b'],tiers:5,roof:true}}
};
let pickedLeague='kr';
const curLeague=()=>LEAGUES[C?.league??pickedLeague]??LEAGUES.kr;
function pickLeague(id){pickedLeague=id;CD.clubs.splice(0,CD.clubs.length,...LEAGUES[id].clubs)}
function lgTheme(){const[a,bg]=curLeague().ui,s=document.documentElement.style;s.setProperty('--neon',a);s.setProperty('--amber',a);s.setProperty('--bg',bg)}
// [이름, ovr, 구단, 강조색, 배경, 공, 하늘, 잔디, 선, 테두리, 관중색, 단수, 지붕]
for(const[id,name,ovr,clubs,a,bg,ball,sky,g1,g2,line,rim,crowd,tiers,roof]of[
 ['cn','중국',56,'베이징 드래곤,상하이 펄,광저우 타이거,청두 판다,선전 웨이브,톈진 앵커,우한 크레인,다롄 마린','#ffd23f','#2a0b0b','#ffd23f','#3a1212','#4e9150','#458347','#fff','#d81e06','#d81e06,#ffd23f',5,false],
 ['au','호주',55,'시드니 샤크,멜버른 루,브리즈번 선,퍼스 스완,애들레이드 크로우,골드코스트 서프,캔버라 코알라,호바트 데빌','#ffcd00','#05251a','#ffcd00','#7ec8e3','#7aa843','#6d9a39','#fff','#00843d','#00843d,#ffcd00',3,false],
 ['jp','일본',62,'도쿄 사쿠라,오사카 도라,요코하마 마린,교토 미야비,삿포로 유키,후쿠오카 타카,나고야 샤치,고베 카제','#ff6b81','#101426','#ffffff','#1d2545','#3f9152','#388449','#fff','#bc002d','#bc002d,#fff,#1d2a6b',5,true],
 ['tr','터키',65,'이스탄불 아슬란,앙카라 카르탈,이즈미르 카나리아,트라브존 프르트나,부르사 티므사흐,안탈리아 귀네시,콘야 셀축,아다나 심셰크','#ff4d4d','#1a0606','#e30a17','#2b0d0d','#4a8b48','#41803f','#fff','#e30a17','#e30a17,#fff',7,false],
 ['us','미국',66,'뉴욕 리버티,LA 스타스,시카고 윈드,마이애미 팜,시애틀 파인,보스턴 하버,댈러스 론스타,덴버 피크','#5ab0ff','#0a1430','#3c6dff','#13204a','#3d9a5c','#2f8a4e','#fff','#b31942','#b31942,#fff,#3c3b6e',6,true],
 ['sa','사우디',68,'리야드 팔콘,제다 마리나,담만 펄,메카 오아시스,메디나 팜,타이프 로즈,아브하 마운틴,타부크 듄','#e8c36a','#06251b','#e8c36a','#c98a4b','#4f9d55','#469150','#fff','#006c35','#006c35,#fff,#e8c36a',6,true],
 ['pt','포르투갈',72,'리스보아 아길라,포르투 드라가오,브라가 게헤이루,코임브라 토레,파루 솔,마데이라 일랴,기마랑이스 헤이,아베이루 바르쿠','#ff5f45','#0c2416','#006600','#f29e6d','#58a04e','#4f9346','#fff','#c60b1e','#c60b1e,#006600,#ffcc00',6,false],
 ['br','브라질',74,'리우 삼바,상파울루 온사,산투스 페이시,살바도르 아셰,포르투알레그리 가우슈,벨루 갈루,헤시피 레앙,마나우스 자카레','#ffdf00','#062a14','#ffdf00','#1f8fd6','#3fa046','#359040','#fff','#009c3b','#ffdf00,#009c3b,#002776',8,false]
])LEAGUES[id]={name,ovr,clubs:clubs.split(','),ui:[a,bg],ball:[ball,'#222'],stadium:{sky,grass:[g1,g2],line,rim,crowd:crowd.split(','),tiers,roof}};
for(const id of['kr','cn','au','jp','tr'])LEAGUES[id].start=true; // 처음 시작할 수 있는 리그
;
// ===== name-data =====
// [국기, 성, 이름, 성을 앞에 쓰는지]. 국가를 추가하면 외국인 선수로도 등장합니다
const NAMES={
kr:['🇰🇷','김 이 박 최 정 강 조 윤 임 한','민준 지호 도윤 하준 우진 시우 현우 지훈 태양',1],
jp:['🇯🇵','사토 스즈키 다카하시 다나카 와타나베 이토 야마모토 나카무라','하루토 렌 유토 소타 유키 가이토 리쿠 다이키',1],
cn:['🇨🇳','왕 리 장 류 천 양 황 자오','웨이 하오 쯔쉬안 위천 밍 레이 쥔제 톈위',1],
au:['🇦🇺','스미스 존스 윌리엄스 브라운 윌슨 테일러','잭 올리버 노아 리암 쿠퍼 라클런'],
en:['🏴󠁧󠁢󠁥󠁮󠁧󠁿','워커 라이트 그린 홀 우드 클라크','해리 조지 찰리 알피 오스카 프레디'],
us:['🇺🇸','존슨 밀러 데이비스 앤더슨 토머스 잭슨','타일러 메이슨 이선 로건 헌터 브랜던'],
es:['🇪🇸','가르시아 로페스 마르티네스 산체스 페레스 로메로','우고 마르틴 루카스 파블로 알바로 디에고'],
de:['🇩🇪','뮐러 슈미트 슈나이더 피셔 베버 바그너','루카스 레온 요나스 펠릭스 막스 니클라스'],
it:['🇮🇹','로시 루소 페라리 에스포지토 비앙키 콜롬보','마르코 루카 마테오 로렌초 다비데 안드레아'],
nl:['🇳🇱','더용 얀선 더프리스 판데이크 바커르 비서르','단 셈 밀란 라스 브람 티머'],
pt:['🇵🇹','실바 산투스 페레이라 코스타 올리베이라 알메이다','주앙 디오구 후이 티아구 곤살루 누누'],
br:['🇧🇷','소우자 리마 카르발류 히베이루 고메스 바르보자','가브리에우 마테우스 페드루 카이우 비니 호드리구'],
tr:['🇹🇷','일마즈 카야 데미르 첼리크 샤힌 아이딘','유수프 에미르 무스타파 아흐메트 케렘 부라크'],
sa:['🇸🇦','알하르비 알카타니 알가미디 알도사리 알샴라니 알주하니','압둘라 파이살 살레 투르키 칼리드 나와프'],
ar:['🇦🇷','곤살레스 페르난데스 디아스 알바레스 아코스타 메디나','티아고 산티아고 호아킨 마테오 프랑코 나우엘'],
fr:['🇫🇷','마르탱 베르나르 뒤부아 모로 로랑 르루아','위고 루이 쥘 아르튀르 테오 앙투안'],
ng:['🇳🇬','오카포르 아데바요 이브라힘 에제 발로군','치디 에메카 투데 세군 오비나']
};
const FOREIGN_RATE=.25,FEMALE_RATE=1/2;
const FEMALE={kr:'서연 서윤 지아 하린 수아 지우 예린 채원 소라',jp:'유이 아오이 히나 사쿠라 미오 리코',cn:'쯔한 신이 위퉁 멍야 자이 샤오',
au:'올리비아 샬럿 아멜리아 클로이 그레이스',en:'에밀리 소피 루시 제시카 프레야',us:'에마 애바 매디슨 애슐리 하퍼',es:'루시아 소피아 마르타 파울라 카르멘',
de:'한나 레아 미아 클라라 레니',it:'줄리아 키아라 프란체스카 알리체 마르티나',nl:'에바 로테 산네 플뢰르 노어',pt:'마리아 베아트리스 마틸드 레오노르 이네스',
br:'아나 줄리아나 라리사 카밀라 가브리엘라',tr:'제이넵 엘리프 데프네 아이셰 멜리스',sa:'파티마 누라 사라 림 라야',ar:'발렌티나 카밀라 마르티나 훌리에타 아구스티나',
fr:'엠마 클로에 마농 레아 카미유',ng:'아마카 은고지 치오마 푼케 아데올라'};
const femaleGiven=Object.values(FEMALE).join(' ').split(' ');
const isFemaleName=n=>{if(!n)return false;const p=n.split(' ');return p.length>1?femaleGiven.includes(p[0]):Object.values(NAMES).some(([,s])=>s.split(" ").some(x=>n.startsWith(x)&&femaleGiven.includes(n.slice(x.length))))};
function nameFor(league){
 const home=NAMES[league]?league:'kr';
 for(let t=0;;t++){
  const nat=lrnd()<FOREIGN_RATE?one(Object.keys(NAMES).filter(k=>k!==home)):home,[,s,g,first]=NAMES[nat];
  const sur=one(s.split(' ')),giv=one((lrnd()<FEMALE_RATE?FEMALE[nat]??g:g).split(' ')),name=first?sur+giv:`${giv} ${sur}`;
  if(t>9||!C.players.some(q=>q.name===name))return{name,nat}}}

// 기존 저장: 팀마다 절반이 여성이 되도록 이름(성은 유지)을 한 번만 바꾼다. 내 선수는 제외
function balanceSex(){
 if(!C?.players||C.sexV)return;
 const used=new Set(C.players.map(q=>q.name)),teams={};
 for(const q of C.players)(teams[q.club]??=[]).push(q);
 for(const list of Object.values(teams)){
  let need=Math.floor(list.length/2)-list.filter(q=>isFemaleName(q.name)).length;
  for(const q of list){
   if(need<=0)break;
   if(q.pid===C.me||isFemaleName(q.name))continue;
   const nat=NAMES[q.nat]?q.nat:'kr',[,s,,first]=NAMES[nat],sur=first?s.split(' ').find(x=>q.name.startsWith(x)):q.name.split(' ').slice(1).join(' ');
   if(!sur)continue;
   const name=FEMALE[nat].split(' ').map(g=>first?sur+g:`${g} ${sur}`).find(n=>!used.has(n));
   if(name){q.name=name;used.add(name);need--}}}
 C.sexV=1;save()}
;
// ===== league =====
// 커리어·감독 모드 엔진. 화면(DOM)에 의존하지 않는다. 모든 함수는 상태 C를 바꾼다
let C=null;
const SAVE_KEY='jaeking-save-v1';
const lrnd=()=>{C.seed=(C.seed*48271)%2147483647;return C.seed/2147483647};
const rint=(a,b)=>a+Math.floor(lrnd()*(b-a+1)),one=a=>a[rint(0,a.length-1)],lim=(v,a=1,b=99)=>Math.max(a,Math.min(b,v));
const keys_=()=>Object.keys(stat);
const ovr=q=>{const k=q.gk?['반응속도','반응속도','민첩','판단']:keys_();return Math.round(k.reduce((s,n)=>s+(q.stat[n]??70),0)/k.length)};
const squad=id=>C.players.filter(q=>q.club===id);
// 화면 표시용 장비 포함 능력치. 경기 중(withGear)에는 q.stat에 이미 더해져 있어 다시 더하지 않는다
let gearOn=false;
const gstat=q=>!gearOn&&typeof boosted==='function'&&q.club===C.my&&(C.mode==='manager'||q.pid===C.me)?boosted(q):q.stat;
const tovr=q=>ovr({...q,stat:gstat(q)});
const value=q=>Math.round(Math.max(50,(ovr(q)-40)**2*(q.age<24?1.6:q.age>30?.6:1))*ECON.fee);
const wageAsk=(q,id)=>Math.round((10+value(q)/ECON.fee/60)*ECON.wage*formPay(q)*(1+q.pop/300)*Math.max(.7,1.25-C.clubs[id].fans/40000));
const news=t=>{C.news.unshift({s:C.season,r:C.round,t});C.news.length=Math.min(C.news.length,60)};

function makePlayer(club,{gk=false,level=62,age}={}){
 age??=rint(17,32);
 const s=Object.fromEntries(keys_().map(n=>[n,lim(level+rint(-12,12))]));
 if(gk)s.반응속도=lim(level+rint(0,12));
 const q={pid:++C.pid,...nameFor(C.league??pickedLeague),club,gk,age,stat:s,tend:one(Object.keys(TEND)),ht:rint(166,194),wt:rint(62,92),g:lrnd()<.5?'short':'long',
  pot:lim(level+(age<24?rint(6,24):rint(0,6))),xp:{},form:0,morale:70,fit:100,pop:rint(0,15),wage:0,years:rint(1,3),apps:0,goals:0};
 C.players.push(q);return genPlayer(q)}

// 내 선수 생성 제한: 항목당 min~max, base보다 올린 합계가 points 이하(내리면 점수 환급)
function checkBuild(stats){
 const L=CD.create;let used=0;
 for(const n of keys_()){const v=stats[n]??L.base;if(!Number.isInteger(v)||v<L.min||v>L.max)return{ok:false,why:`${n}: ${L.min}~${L.max}`};used+=v-L.base}
 return{ok:used<=L.points,left:L.points-used,why:used>L.points?`점수 ${used-L.points} 초과`:''}}

// o: {mode:'career'|'manager', club:0~7, seed, player:{name,tend,ht,wt,g,age,stat}}
function newCareer(o){
 if(o.mode==='career'){const r=checkBuild(o.player?.stat??{});if(!r.ok)throw Error(r.why)}
 C={v:SAVE_VERSION,mode:o.mode,my:o.club??0,seed:(o.seed??Date.now())%2147483646+1,pid:0,season:1,round:0,players:[],news:[],pending:[],history:[],offers:[],lineup:null,focus:'균형',over:false};
 C.clubs=CD.clubs.map((name,id)=>({id,name,money:CD.money.start,fans:rint(2000,7000),level:rint(57,67),rival:{},streak:0}));
 for(const c of C.clubs){for(let i=0,n=o.mode==='manager'&&c.id===C.my?5:7;i<n;i++)makePlayer(c.id,{level:c.level});makePlayer(c.id,{level:c.level,gk:true})}
 if(o.mode==='career'){
  const q=makePlayer(C.my,{level:60,age:o.player.age??18});
  Object.assign(q,{...o.player,age:q.age,stat:Object.fromEntries(keys_().map(n=>[n,o.player.stat?.[n]??CD.create.base])),pot:rint(84,94),years:2});
  C.me=q.pid}
 for(const q of C.players)q.wage=wageAsk(q,q.club);
 for(let i=0;i<20;i++)makePlayer(null,{level:rint(48,62),gk:i<3});
 startSeason();
 C.genV=1;
 return C}

// 더블 라운드 로빈(원형 방식)
function makeSchedule(){
 const ids=C.clubs.map(c=>c.id).sort(()=>lrnd()-.5),n=ids.length,half=[];
 for(let r=0;r<n-1;r++){half.push(Array.from({length:n/2},(_,i)=>{const a=ids[i],b=ids[n-1-i];return r%2?{h:b,a}:{h:a,a:b}}));ids.splice(1,0,ids.pop())}
 return[...half,...half.map(r=>r.map(m=>({h:m.a,a:m.h})))]}
// 리그별 고정 AI 능력치(league-data.js의 ovr). 시즌이 지나도 올라가지 않는다
function levelAI(all){
 const lg=LEAGUES[C.league]??LEAGUES.kr;
 for(const c of C.clubs){const mine=C.mode==='manager'&&c.id===C.my;if(mine&&C.season>1&&!all)continue;
  const s=squad(c.id).filter(q=>q.pid!==C.me&&!q.protege);if(!s.length)continue;
  const best=s.map(ovr).sort((a,b)=>b-a).slice(0,5),d=Math.round(lg.ovr-(mine?4:0)+(c.level-62)*.4-best.reduce((a,v)=>a+v,0)/best.length);
  for(const q of s){for(const k in q.stat)q.stat[k]=lim(q.stat[k]+d);q.pot=Math.max(q.pot,ovr(q))}}}
function startSeason(){
 C.league??=pickedLeague;levelAI();
 C.round=0;C.schedule=makeSchedule();C.table=C.clubs.map(c=>({id:c.id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}));
 for(const q of C.players){q.apps=q.goals=q.wins=q.cs=q.ga=q.ka=0;q.fit=100}
 news(`${C.season}시즌 개막`)}
const standings=()=>[...C.table].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf);

// 선발: 키퍼 1 + 필드 4 + 벤치 3. 감독 모드는 C.lineup(pid 4개) 우선
function lineup(id){return addTemps(id,coverInjured(id,pickLineup(id)))}
function pickLineup(id){
 const score=q=>ovr(q)+q.form*2+(q.fit-100)*.25+(q.morale-70)*.08;
 const all=squad(id).sort((a,b)=>score(b)-score(a)),gk=(id===C.my&&all.find(q=>q.pid===C.keeper))||all.find(q=>q.gk)||all[all.length-1],out=all.filter(q=>q!==gk);
 let field=id===C.my&&C.lineup?C.lineup.map(p=>out.find(q=>q.pid===p)).filter(Boolean):[],pool=out;
 // 커리어: 내 선발 여부는 감독(실력)이 정하고, 나머지 자리는 사용자가 배치
 if(id===C.my&&C.mode==='career'){const me=out.find(q=>q.pid===C.me),on=out.indexOf(me)<4;pool=out.filter(q=>q!==me);field=field.filter(q=>q!==me).slice(0,on?3:4);if(on&&me)field.unshift(me)}
 field=[...new Set([...field,...pool])].slice(0,4);
 return{gk,field,bench:out.filter(q=>!field.includes(q)).slice(0,3)}}

function simMatch(m){
 const r=withGear(()=>playSim(m));
 if(m.h===C.my||m.a===C.my)simLast={m,r};
 return r}
function playSim(m){
 const L=[m.h,m.a].map(lineup);
 const power=(l,i)=>[...l.field,l.gk].reduce((s,q)=>s+ovr(q)+q.form*2-(100-q.fit)*.15,0)/5+(i?0:2);
 const P=L.map(power),sc=[0,0],goals=[];
 for(let i=0;i<2;i++){let chance=lim(.16+(P[i]-P[1-i])*.008,.04,.4);
  if(C.mode==='manager'){const ids=[m.h,m.a];for(const x of simStyle(ids[i]))if(x)chance*=x[0];for(const x of simStyle(ids[1-i]))if(x)chance*=x[1]}
  for(let k=0;k<14;k++)if(lrnd()<chance*(CD.simGoal??1)){sc[i]++;
   const w=L[i].field.map(q=>q.stat.골결정력*TEND[q.tend].shoot);let r=lrnd()*w.reduce((a,b)=>a+b,0),j=0;while((r-=w[j])>0)j++;
   goals.push(L[i].field[j].pid)}}
 return{score:sc,goals,played:L.map(l=>[...l.field,l.gk].map(q=>q.pid))}}

const ticketOf=(c,id)=>Math.round(c.fans*CD.money.ticket*(id===C.my?1+(C.fac?.stadium??0)*.05:1));
// 결과 반영: 순위, 출전, 피로, 사기, 인기, 팬, 수입, 라이벌
function applyResult(m,res){
 const [x,y]=res.score;m.score=res.score;countMatch(m,x,y);
 [[m.h,x,y],[m.a,y,x]].forEach(([id,f,a],i)=>{
  const t=C.table.find(t=>t.id===id),c=C.clubs[id],opp=i?m.h:m.a,r=f>a?1:f<a?-1:0,derby=(c.rival[opp]??0)>=6?2:1;
  t.p++;t.gf+=f;t.ga+=a;t[r>0?'w':r<0?'l':'d']++;t.pts+=r>0?3:r?0:1;
  c.streak=r>0?Math.max(1,c.streak+1):r<0?Math.min(-1,c.streak-1):0;
  c.fans=Math.max(500,c.fans+(r*120+f*10)*derby);
  c.money+=(r>0?CD.money.win:r?0:CD.money.draw)+(i?0:ticketOf(c,id));
  if(!i&&id===C.my)c.fans+=(C.fac?.stadium??0)*30;
  if(c.id===C.my&&!i&&C.mode==='manager')news(`🎟 홈 경기 티켓 수입 +${ticketOf(c,id)} (팬 ${Math.round(c.fans)}명)`);
  c.rival[opp]=(c.rival[opp]??0)+(Math.abs(f-a)<=1?1:0);
  for(const q of squad(id)){
   const on=res.played[i].includes(q.pid),g=res.goals.filter(p=>p===q.pid).length;
   if(on){if(r>0)q.wins=(q.wins??0)+1;if(q.gk){q.ka=(q.ka??0)+1;q.ga=(q.ga??0)+a;if(!a)q.cs=(q.cs??0)+1}q.apps++;q.goals+=g;q.fit=lim(q.fit-rint(8,16),30,100);q.form=lim(q.form*.6+r+g*.5,-5,5);q.pop=lim(q.pop+(g+(r>0?.5:0))*derby,0,100);q.xp._=(q.xp._??0)+.12*(typeof youthBoost==='function'?youthBoost(q):1)}
   q.morale=lim(q.morale+(on?2+r*3:-2+r),0,100)}})}

// 주간 성장: 나이·잠재력·출전·훈련 방향. 30세 초과는 신체 하락
function train(q){
 const mine=q.club===C.my&&(C.mode==='manager'||q.pid===C.me),set=mine?CD.focus[C.focus]:null;
 const room=Math.max(0,q.pot-ovr(q)),rate=room*.02*(q.age<22?1.5:q.age<27?1:q.age<31?.4:0)+(q.xp._??0);
 q.xp._=0;q.xp.g=(q.xp.g??0)+rate;
 while(q.xp.g>=.35){q.xp.g-=.35;const n=set&&lrnd()<.7?one(set):one(keys_());q.stat[n]=lim((q.stat[n]??70)+1)}
 if(q.age>30&&lrnd()<(q.age-30)*.08){const n=one(CD.focus.신체);q.stat[n]=lim(q.stat[n]-1)}
 q.fit=lim(q.fit+18,30,100)}

const transferOpen=()=>C.round===0||C.round===CD.halfSeason;
// 감독 모드 영입. 이적료 + 요구 주급. 수락 여부는 주급·구단 인기·현재 처지로 판단
function offer(pid,wage,years=2){
 const q=C.players.find(q=>q.pid===pid),c=C.clubs[C.my],fee=q?.club==null?0:value(q);
 if(C.mode!=='manager'||!q||q.club===C.my||!transferOpen())return{ok:false,why:'지금은 제안할 수 없음'};
 if(squad(C.my).length>=CD.squad.max)return{ok:false,why:'선수단이 가득 참'};
 if(q.club!=null&&squad(q.club).length<=CD.squad.min)return{ok:false,why:'상대 구단이 거절'};
 if(c.money<fee+wage*14)return{ok:false,why:'자금 부족'};
 const need=wageAsk(q,C.my)*(q.club==null?1:1.15+(q.morale-70)/200);
 if(wage<need)return{ok:false,why:'주급 불만',ask:Math.ceil(need)};
 c.money-=fee;if(q.club!=null)C.clubs[q.club].money+=fee;
 Object.assign(q,{club:C.my,wage,years,morale:80});news(`${q.name} 영입`);return{ok:true}}
function release(pid){
 const q=squad(C.my).find(q=>q.pid===pid);
 if(C.mode!=='manager'||!q||squad(C.my).length<=CD.squad.min)return false;
 C.clubs[C.my].money-=q.wage*2;q.club=null;news(`${q.name} 방출`);return true}
function renew(pid,wage,years=2){
 const q=squad(C.my).find(q=>q.pid===pid);
 if(C.mode!=='manager'||!q||wage<wageAsk(q,C.my))return false;
 Object.assign(q,{wage,years});return true}

// AI 구단: 빈자리와 키퍼를 채운다(예산 안에서 가장 나은 자유계약)
function refill(c){
 const need=()=>!squad(c.id).some(q=>q.gk)?'gk':squad(c.id).length<8?'any':null;
 for(let t;(t=need());){
  const q=squad(null).filter(q=>t!=='gk'||q.gk).sort((a,b)=>C.mode==='manager'?fitScore(c.id,b)-fitScore(c.id,a):ovr(b)-ovr(a)).find(q=>wageAsk(q,c.id)*14<=c.money)??makePlayer(null,{level:52,gk:t==='gk',age:18});
  Object.assign(q,{club:c.id,wage:wageAsk(q,c.id),years:rint(1,3)})}}

function rollEvent(){
 if(C.pending.length||lrnd()>.3)return;
 const club=C.clubs[C.my],me=C.players.find(q=>q.pid===C.me)??{pop:Math.max(...squad(C.my).map(q=>q.pop))};
 const list=CD.events.filter(e=>e.when({club,me,C}));if(list.length)C.pending.push(one(list).id)}
function choose(i){
 const e=CD.events.find(e=>e.id===C.pending[0]),f=e?.pick[i]?.[1];if(!f)return false;
 const c=C.clubs[C.my],who=C.mode==='career'?[C.players.find(q=>q.pid===C.me)]:squad(C.my);
 c.fans=Math.max(500,c.fans+(f.fans??0));c.money+=f.money??0;
 for(const q of who){q.pop=lim(q.pop+(f.pop??0),0,100);q.morale=lim(q.morale+(f.morale??0),0,100);q.xp._=(q.xp._??0)+(f.xp??0)*.35}
 news(`${e.text}: ${e.pick[i][0]}`);C.pending.shift();return true}

const nextMatch=()=>C.schedule[C.round]?.find(m=>m.h===C.my||m.a===C.my);
// 한 라운드 진행. mine = 직접 뛴 경기 결과(없으면 모의)
function baseRound(mine){
 if(C.over||C.pending.length||C.offers.length)return false;
 const my=nextMatch();
 for(const m of C.schedule[C.round])applyResult(m,m===my&&mine?mine:simMatch(m));
 for(const q of C.players){train(q);if(q.club!=null)C.clubs[q.club].money-=q.wage}
 for(const c of C.clubs)c.money+=CD.money.sponsor;
 if(C.me)C.wallet=(C.wallet??0)+C.players.find(q=>q.pid===C.me).wage;
 if(C.mode==='manager')managerWeek();
 C.round++;
 if(C.round>=C.schedule.length)endSeason();else rollEvent();
 save();return true}

function baseSeason(){
 const t=standings();t.forEach((r,i)=>{C.clubs[r.id].money+=CD.money.prize[i];C.clubs[r.id].fans+=(4-i)*300});
 const scorer=[...C.players].sort((a,b)=>b.goals-a.goals)[0],mine=C.players.find(q=>q.pid===C.me);
 C.history.push({season:C.season,champion:t[0].id,championName:C.clubs[t[0].id].name,rank:t.findIndex(r=>r.id===C.my)+1,scorer:[scorer.name,scorer.goals],me:mine&&{apps:mine.apps,goals:mine.goals,ovr:ovr(mine)}});
 news(`우승: ${C.clubs[t[0].id].name}`);
 for(const q of[...C.players]){
  q.age++;if(q.club!=null)q.years--;
  if(q.pid!==C.me&&q.age>33&&lrnd()<(q.age-33)*.3){C.players.splice(C.players.indexOf(q),1);continue}
  if(q.club!=null&&q.years<=0&&q.pid!==C.me){
   const stay=q.club===C.my&&C.mode==='manager'?false:lrnd()<keepChance(q);
   if(stay){q.years=rint(1,3);q.wage=wageAsk(q,q.club)}else{news(`${q.name} 계약 만료`);q.club=null}}}
 for(const c of C.clubs)if(!(c.id===C.my&&C.mode==='manager'))refill(c);
 if(C.mode==='manager'){const c=C.clubs[C.my];while(squad(C.my).length<CD.squad.min||!squad(C.my).some(q=>q.gk)){const q=makePlayer(C.my,{level:52,age:18,gk:!squad(C.my).some(q=>q.gk)});q.wage=wageAsk(q,c.id)}}
 else if(mine.years<=0){
  C.offers=C.clubs.filter(c=>c.id===C.my||c.level<=ovr(mine)+mine.pop/10).map(c=>({club:c.id,wage:wageAsk(mine,c.id),years:rint(1,3)}));
  if(!C.offers.length)C.offers=[{club:C.my,wage:mine.wage,years:1}];}
 while(squad(null).length<20)makePlayer(null,{level:rint(48,62),age:rint(17,22),gk:lrnd()<.15});
 C.season++;startSeason()}
function acceptOffer(club){
 const o=C.offers.find(o=>o.club===club);if(!o)return false;
 const q=C.players.find(q=>q.pid===C.me);Object.assign(q,o);C.my=club;C.offers=[];refill(C.clubs[club]);news(`${q.name}, ${C.clubs[club].name}과 계약`);save();return true}

// 라이벌: 구단은 접전 누적, 개인은 다른 팀의 비슷한 또래·실력자
const rivalClub=()=>{const r=Object.entries(C.clubs[C.my].rival).sort((a,b)=>b[1]-a[1])[0];return r&&C.clubs[r[0]]};
function rivalPlayer(){
 const me=C.players.find(q=>q.pid===C.me);if(!me)return null;
 const gap=q=>Math.abs(ovr(q)-ovr(me))+Math.abs(q.age-me.age);
 return C.players.filter(q=>q.club!=null&&q.club!==C.my&&!q.gk).sort((a,b)=>gap(a)-gap(b))[0]}

// 저장 버전. 저장 형식을 바꾸면 숫자를 올리고 MIGRATE[이전 버전]에 변환 함수를 넣는다
const SAVE_VERSION=2,MIGRATE={};
// v1 → v2: 위치선정·시야가 없는 선수는 가진 능력치에서 계산해 채운다
const DERIVED={위치선정:{판단:.5,반응속도:.3,적극성:.2},시야:{판단:.4,짧은패스:.3,긴패스:.3}};
MIGRATE[1]=function fill(o){
 if(!o||typeof o!=='object')return;
 const s=o.stat;if(s&&typeof s==='object'&&s.판단!=null)for(const[n,mix]of Object.entries(DERIVED))s[n]??=Math.round(Object.entries(mix).reduce((a,[k,w])=>a+(s[k]??70)*w,0));
 for(const v of Object.values(o))fill(v)};
const upgrade=d=>{while(d.v<SAVE_VERSION){MIGRATE[d.v]?.(d);d.v++}};
const saveKey=()=>C.mode==='manager'?SAVE_KEY+'-manager':SAVE_KEY;
// 저장 실패 안내는 backup.js에서 한다
function save(){try{localStorage.setItem(saveKey(),JSON.stringify(C))}catch{return false}return true}
function load(text){
 try{const raw=text??localStorage.getItem(SAVE_KEY),d=JSON.parse(raw);
  if(!(d?.v>=1&&d.v<=SAVE_VERSION))return false;
  if(d.v<SAVE_VERSION){try{localStorage.setItem(SAVE_KEY+'-backup-v'+d.v,raw)}catch{}
   upgrade(d)}
  C=d;C.league??='kr';return true}catch{return false}}
;
// ===== season-end =====
// 시즌 종료(endSeason)는 여기 한 곳에서만 정합니다. 덮어쓰지 말고 seasonStep으로 등록하세요
// 순서: before는 목록의 뒤에서 앞으로 → 기본 처리(baseSeason: 상금, 나이, 계약, 새 시즌) → after는 앞에서 뒤로
// before는 지워지기 전의 순위·선수단을 읽는 곳이고, 돌려준 값을 같은 단계의 after가 받습니다
const SEASON_STEPS=[
 'fm',          // 은퇴 기록, 유스 나이
 'fm-plan',     // 구단주 목표 상금
 'mgr-ux',      // 팀을 떠난 선수
 'stove',       // 스토브리그 준비
 'economy',     // 긴급 지원
 'season-loop', // 시상, 구단주 평가와 해임
 'world'        // 국제 대회: tourney.js
];
const seasonHooks={};
function seasonStep(name,after,before){
 if(!SEASON_STEPS.includes(name))throw new Error(`SEASON_STEPS에 없는 단계: ${name}`);
 seasonHooks[name]={after,before}}
function endSeason(){
 const steps=SEASON_STEPS.filter(n=>seasonHooks[n]),kept={};
 for(const n of[...steps].reverse())kept[n]=seasonHooks[n].before?.();
 baseSeason();
 for(const n of steps)seasonHooks[n].after(kept[n])}
;
// ===== round =====
// 라운드 진행(playRound)은 여기 한 곳에서만 정합니다. 덮어쓰지 마세요
// 진행을 막는 조건: 새 조건은 여기에 한 줄 추가 (하나라도 참이면 라운드가 진행되지 않음)
const ROUND_BLOCKERS=[
 ()=>C?.cupTie,                        // 우리 컵 경기가 남아 있음
 ()=>C?.intlQueue?.length,             // 국제대회 경기가 남아 있음
 ()=>C?.fired,                         // 해임됨
 ()=>C?.stove,                         // 스토브리그 진행 중
 ()=>C?.mode==='manager'&&C.prep       // 훈련 주간을 마치지 않음
];
function playRound(mine){
 if(ROUND_BLOCKERS.some(blocked=>blocked()))return false;
 const m=C&&C.mode==='manager'?nextMatch():null,ok=baseRound(mine); // baseRound: league.js
 if(ok&&m){buildReport(m,mine);save()} // 감독 모드 경기 보고서: report.js
 return ok}
;
// ===== link =====
// 리그 ↔ 실제 경기 연결. 콘솔/UI에서 playCareerMatch() 호출
let live=null,spectating=false,simSpeed=1; // 감독 관전 여부, 배속
function playCareerMatch(){
 const ok=C?withGear(setupMatch):setupMatch();
 mrec=ok&&C.mode==='manager'?{p:{},t:[blank_(),blank_()],poss:[0,0]}:null;
 briefOpponent(ok);
 return ok}
function setupMatch(){
 const m=C.intlLive??C.cupLive??nextMatch(),mineId=C.intlLive?.h??C.my;if(!m||C.pending.length||C.offers.length)return false;
 const sides={1:mineId,'-1':m.h===mineId?m.a:m.h},L={};
 let sub=false;
 for(const t of[1,-1]){
  const l=L[t]=lineup(sides[t]),on=players.filter(q=>q.team===t&&!q.gk);
  // 커리어: 조작 선수(me = on[0])는 내 선수, 자리는 선호 포지션
  if(t===1&&C.mode==='career'){let order=slots(l),i=order.findIndex(q=>q.pid===C.me);
   // 벤치면 후반 교체 투입: 선호 포지션의 선발과 바꾼다
   if(i<0){const mine=C.players.find(q=>q.pid===C.me);sub=true;i=mine.pos??0;l.bench=[order[i],...l.bench.filter(q=>q!==mine)].slice(0,3);order=order.map((q,n)=>n===i?mine:q)}
   l.field=[order[i],...order.filter((_,n)=>n!==i)];const rest=[0,1,2,3].filter(n=>n!==i);on.forEach((q,n)=>q.slot=n?rest[n-1]:i)}
  else{if(t===1)l.field=slots(l);on.forEach((q,n)=>q.slot=n)}
  const put=(q,d)=>Object.assign(q,{pid:d.pid,name:d.name,tend:d.tend,ht:d.ht,wt:d.wt,g:d.g,stat:{...stat,...d.stat},sm:undefined});
  on.forEach((q,n)=>put(q,l.field[n]));put(players.find(q=>q.team===t&&q.gk),l.gk);
  if(t===1&&C.mode==='career'){const d=l.field[0],k=d.kit??{},m=CD.gear.find(i=>i.id===k.shoe)?.mod??{};
   for(const n in m)me.stat[n]=Math.min(100,me.stat[n]+m[n]);Object.assign(me,{hd:d.hd??-1,claw:d.claw});Object.assign(me.skin,{hair:k.hair??me.skin.hair,stick:k.stick??me.skin.stick})}
  TUNE.bench[t]=l.bench.map(d=>[d.name,d.tend,d.ht,d.wt,d.g,d.stat,d.pid]);}
 live={m,home:m.h===mineId,goals:[],played:[1,-1].map(t=>new Set([...L[t].field,L[t].gk].map(q=>q.pid)))};
 half=sub?2:1;clock=HALF;score=sub?[rint(0,2),rint(0,2)]:[0,0];newGame();ctl=p=me;if(C.mode==='manager'){coach.form[0]=C.form;coach.tactic[0]=C.tactic}if(C.mode==='career'){used[1]=TUNE.sta.subs;coach.form[0]=C.form??'1-2-1'}kickoff(1);hud();
 menu(`${C.clubs[sides[1]].name} vs ${C.clubs[sides[-1]].name}`,sub?'후반 교체 투입':'경기 시작');return true}
function liveGoal(team,q){if(live&&q?.team===team)live.goals.push(q.pid)}
function endCareerMatch(){
 if(!live)return false;
 for(const q of players)if(q.pid)live.played[q.team>0?0:1].add(q.pid);
 const side=a=>live.home?a:[a[1],a[0]];
 if(C.intlLive){delete C.intlLive;playIntl(side([...score]));dropTemp();save()}
 else if(C.cupLive){delete C.cupLive;playCup(C.cupTie,side([...score]));save()}
 else playRound({score:side([...score]),goals:live.goals,played:side(live.played.map(s=>[...s]))});
 live=null;menu(`경기 종료 ${score[0]} : ${score[1]}`,'확인',()=>{half=1;clock=HALF;score=[0,0];newGame();setTimeout(openCareer)});return true}
;
// ===== main =====
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// 게임 루프
const upright=matchMedia('(orientation:portrait) and (max-width:900px)');
let prev=performance.now(),acc=0,tick=0;
// 모든 스크립트를 읽은 뒤에 시작. 다음 프레임을 먼저 예약해 오류가 나도 멈추지 않는다
addEventListener('DOMContentLoaded',()=>{prev=performance.now();requestAnimationFrame(function loop(now){
 requestAnimationFrame(loop);
 const dt=Math.min(.05,(now-prev)/1000);prev=now;if(freeze>0)freeze-=dt;else if(!upright.matches)acc+=dt*simSpeed*(now<hy.slow?TUNE.hype.slow:1);
 while(acc>=W.dt){step(W.dt);acc-=W.dt;if(++tick%5==0&&Math.hypot(b.vx,b.vy,b.vz)>3&&trail.length<150)trail.push([b.x,b.y,b.z])}
 camera(dt);g.save();shake*=Math.exp(-14*dt);const still=reducedMotion.matches?0:shake;g.translate((Math.random()-.5)*still,(Math.random()-.5)*still);draw();g.restore();document.getElementById('loading')?.remove();
})});
