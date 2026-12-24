// 감독 모드 돈의 균형. 수치는 여기서만 바꾸면 됩니다. 마지막에 불러옵니다
const ECON={
 wage:3.3,        // 주급 배수
 fee:1.8,         // 이적료(선수 가치) 배수
 facility:1.6,    // 시설 투자비 배수
 sponsor:390,     // 라운드마다 후원금
 ticket:.08,      // 홈 관중 1명당 수익
 win:80,draw:40,  // 경기 수당
 prize:[2600,2200,1900,1700,1500,1400,1300,1200], // 리그 순위 상금
 cupWin:250,cupChampion:1500,
 fanBase:4500,    // 팬 수가 돌아가려는 기준
 fanDrift:.06,    // 라운드마다 기준 쪽으로 당기는 비율(팬의 무한 증가·바닥 고정 방지)
 bailout:1500,    // 시즌 종료 때 자금이 이보다 적으면 구단주가 채워 줌
 rating:.12,      // 평점 1점당 요구 주급 변화
 ratingMid:6.5,ratingMin:3 // 기준 평점, 반영에 필요한 경기 수
};
Object.assign(CD.money,{sponsor:ECON.sponsor,ticket:ECON.ticket,win:ECON.win,draw:ECON.draw,prize:ECON.prize});
Object.assign(CD.cup,{win:ECON.cupWin,champion:ECON.cupChampion});
for(const f of CD.facility)f.cost=Math.round(f.cost*ECON.facility);
const formOf=q=>q.ratings?.length>=ECON.ratingMin?q.ratings.reduce((a,v)=>a+v,0)/q.ratings.length:null;
const formPay=q=>formOf(q)==null?1:lim(1+(formOf(q)-ECON.ratingMid)*ECON.rating,.85,1.35);
const ecoWeek=managerWeek;
managerWeek=function(){ecoWeek();for(const c of C.clubs)c.fans=Math.round(c.fans+(ECON.fanBase-c.fans)*ECON.fanDrift)};
const ecoDemand=demand;
demand=function(q){const d=ecoDemand(q),r=formOf(q);if(r!=null&&!d.no&&Math.abs(formPay(q)-1)>=.05)d.why=`최근 평점 ${r.toFixed(1)}: ${r>ECON.ratingMid?'인상 폭을 더 요구':'낮은 요구액 제시'}`;return d};
const ecoEnd=endSeason;
endSeason=function(){ecoEnd();if(C.mode!=='manager')return;const c=C.clubs[C.my],gap=Math.round(ECON.bailout-c.money);if(gap>0){c.money=ECON.bailout;news(`구단주 긴급 지원 +${gap}`)}};
