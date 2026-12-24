// 감독 모드 육성 데이터. 항목을 추가하면 자동 적용
const FM={
 mat:{shard:'강화 파편',core:'강화 코어',star:'보호석'},
 // +1~+10 단계: [성공률%, 비용, 파편, 코어, 실패 시 하락]
 forge:[[95,100,2,0,0],[90,150,3,0,0],[80,220,4,0,0],[70,300,5,1,0],[60,400,6,1,0],[50,550,8,2,1],[40,750,10,2,1],[30,1000,12,3,1],[20,1400,15,4,1],[12,2000,20,5,1]],
 // 개인 훈련: stats 오르는 능력치, load 주당 체력 소모
 train:{휴식:{stats:[],load:-8},공격:{stats:['슛파워','골결정력','중거리슛','커브'],load:4},패스:{stats:['짧은패스','긴패스','판단','터치'],load:3},
  피지컬:{stats:['속도','가속도','민첩','밸런스','몸싸움','지구력'],load:6},수비:{stats:['태클','슬라이딩','블로킹','적극성','반응속도'],load:4}}
};
CD.facility.push({id:'academy',name:'유스 아카데미',desc:'유망주의 수준과 인원 증가',max:5,cost:1400,week:()=>{}});
const mgr=c=>c.C.mode==='manager';
CD.events.push(
 {id:'sponsor',text:'지역 기업의 후원 제안',when:mgr,pick:[['받는다',{money:700,morale:-2}],['팬 행사로 대신',{fans:300}]]},
 {id:'camp',text:'전지훈련 기회',when:c=>mgr(c)&&c.club.money>800,pick:[['보낸다 (600)',{money:-600,xp:2,morale:4}],['취소',{}]]},
 {id:'rift',text:'선수단 내 불화설',when:mgr,pick:[['회식을 연다 (300)',{money:-300,morale:8}],['지켜본다',{morale:-6}]]},
 {id:'supply',text:'장비 업체의 재료 판매',when:c=>mgr(c)&&c.club.money>500,pick:[['구매 (450)',{money:-450,shard:12,core:2}],['거절',{}]]},
 {id:'charity',text:'자선 경기 초청',when:mgr,pick:[['참가',{fans:500,pop:3,star:1,morale:-3}],['불참',{}]]}
);
