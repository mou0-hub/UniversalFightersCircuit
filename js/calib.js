// 관전 경기와 모의 결과의 균형값. 마지막에 불러옵니다
// 키퍼: 다이빙 속도·길이와 닿는 범위를 줄여 골이 더 나게 한다
Object.assign(TUNE.ai,{gDive:['민첩',3.5,5.6],gDiveLen:['블로킹',.8,1.15],kReach:['블로킹',.45,.7],kSpeed:['민첩',.2,.32]});
// 첫 터치: 빠른 패스도 덜 튕기게
TUNE.fx.trap={from:8,keep:[.35,.06],side:.15};
// 패스를 받을 선수는 공이 올 자리로 마중 나간다
{kickAI=layer('kickAI','calib',kickAI,kick=>function(q,to,name,...rest){const before=q.wind;kick(q,to,name,...rest);
 if(q.wind===before||!name.includes('패스'))return;
 const o=field(q.team).filter(o=>o!==q).sort((a,c)=>dist(a,to)-dist(c,to))[0];
 if(o&&dist(o,to)<5)o.cross={x:to.x,y:to.y,until:time+1.3}})}
// 물리 충돌 범위(키퍼 판정과 겹치던 부분)와 골대 반폭
// react: 슛을 보고 뛰기까지의 지연 배수, diveReach: 다이빙 중 닿는 범위
Object.assign(TUNE.gk,{react:1.5,diveReach:.22,body:0,thick:.1});W.goalW=2.7;
// 모의 경기 득점률 (1이면 이전과 같음)
CD.simGoal=.72;
