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
