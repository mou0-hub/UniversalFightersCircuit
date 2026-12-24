// 감독 모드 데이터. 항목을 추가하면 자동 적용
// 전술·포메이션: [내 득점 확률 배수, 상대 득점 확률 배수]
CD.tacticSim={수비:[.85,.82],균형:[1,1],공격:[1.18,1.15]};
CD.formSim={'1-2-1':[1,1],'2-2':[1.02,1.01],'3-1(수비)':[.9,.88],'1-3(공격)':[1.12,1.12]};
// 컵: 라운드 번호(0부터)와 우승·진출 상금
CD.cup={rounds:{3:'8강',7:'4강',11:'결승'},win:400,champion:2500};
// 시설: week는 매 라운드 실행 (lv 단계, c 구단, list 선수단)
CD.facility=[
 {id:'stadium',name:'경기장',desc:'라운드마다 입장 수익 증가',max:5,cost:1500,week:(lv,c)=>c.money+=Math.round(c.fans*.01*lv)},
 {id:'training',name:'훈련장',desc:'선수 성장 속도 증가',max:5,cost:1200,week:(lv,c,list)=>list.forEach(q=>q.xp._=(q.xp._??0)+.04*lv)},
 {id:'medical',name:'의무실',desc:'체력 회복 증가',max:5,cost:900,week:(lv,c,list)=>list.forEach(q=>q.fit=lim(q.fit+2*lv,30,100))}
];
