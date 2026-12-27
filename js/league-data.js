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
