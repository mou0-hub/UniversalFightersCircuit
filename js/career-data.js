// 커리어·감독 모드 조정 데이터. 항목을 추가하면 자동 적용
const CD={
 create:{base:55,points:200,min:30,max:85},
 clubs:['서울 스파크','부산 타이드','인천 게일','대구 블레이즈','광주 루멘','대전 코멧','수원 팔콘','제주 웨이브'],
 sur:'김이박최정강조윤장임한오서신권황'.split(''),
 giv:['도윤','서준','하준','지호','민재','현우','준서','건우','우진','선우','태양','시우','연우','재현','승민','유찬'],
 squad:{min:6,max:10},halfSeason:7,
 focus:{균형:null,공격:['슛파워','골결정력','중거리슛','커브'],패스:['짧은패스','긴패스','판단','터치'],신체:['속도','가속도','민첩','밸런스','몸싸움'],수비:['태클','슬라이딩','블로킹','적극성','반응속도']},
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
