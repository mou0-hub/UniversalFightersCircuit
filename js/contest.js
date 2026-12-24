// 몸싸움 공용 판정. 새 기술은 규칙(rule)만 적으면 발동 조건, 체력, 판정이 그대로 적용된다. moves.js 앞에 불러옵니다
// rule: { need:'run'|'clinch', range, cost, cd, diff(높을수록 어려움), w:{요소:가중치} }
const clamp1=v=>Math.max(-1,Math.min(1,v));
const toward=(a,d)=>{const l=dist(a,d)||1;return((a.vx+(a.kx??0))*(d.x-a.x)+(a.vy+(a.ky??0))*(d.y-a.y))/l};
const nearCount=(team,x,skip)=>field(team).filter(o=>o!==skip&&!(o.fall>time)&&dist(o,x)<2).length;
// 요소: 공격 쪽이 유리하면 +, 불리하면 -. 요소를 추가하면 모든 기술에 반영된다
const FACTORS={
 힘:(a,d)=>(st(a,'몸싸움')-st(d,'몸싸움'))*2,
 체중:(a,d)=>Math.log(mass(a)/mass(d))*3,
 키:(a,d)=>(hr(a)-hr(d))*6,
 균형:(a,d)=>(a.bal??1)-(d.bal??1)+st(a,'밸런스')-st(d,'밸런스'),
 체력:(a,d)=>((a.sta??1)-(d.sta??1))*1.5,
 기세:(a,d)=>(toward(a,d)-toward(d,a))/8,
 // 뒤를 잡으면 유리, 정면은 불리
 위치:(a,d)=>-Math.cos(wrap(ang(d,a.x,a.y)-d.h))*.6,
 대비:(a,d)=>bracing(d)?-1:d.stun>time||d.wind||d.chg!=null?.7:0,
 읽기:(a,d)=>st(a,'판단')-st(d,'반응속도'),
 수적:(a,d)=>(nearCount(a.team,d,a)-nearCount(d.team,d,d))*.4
};
// 발동할 수 없는 이유. 가능하면 null
function blocked(a,d,r){
 if(a.wr||a.gk||a.stun>time||a.fall>time)return'지금은 움직일 수 없습니다';
 if(a.wrCd>time)return'숨을 고르는 중';
 if((a.sta??1)<r.cost+.1)return'체력 부족';
 if(!d||d.wr||d.gk||d.fall>time||dist(a,d)>r.range)return'상대가 너무 멉니다';
 if(r.need==='run'&&(toward(a,d)<val('속도',a)*.55||Math.abs(wrap(ang(a,d.x,d.y)-a.h))>.7))return'상대를 향해 달려가며 써야 합니다';
 if(r.need==='clinch'&&!(dist(a,d)<1||(dist(a,d)<1.4&&(a.jostle>time||d.jostle>time))))return'붙어서 경합할 때 써야 합니다';
 return null}
// 결과: success 성공, clash 뒤엉킴, resist 버팀(취소), counter 되치기. 아무리 불리해도 확률은 남는다
function contest(a,d,r){
 const parts=Object.entries(FACTORS).map(([n,f])=>[n,clamp1(f(a,d))*(r.w?.[n]??1)*.35]);
 const score=parts.reduce((s,[,v])=>s+v,0)-(r.diff??0),p=Math.max(.08,Math.min(.9,1/(1+Math.exp(-2.2*score))));
 const weak=parts.sort((x,y)=>x[1]-y[1])[0][0],roll=rnd();
 const result=roll<p?'success':roll<p+(1-p)*.3?'clash':p<.4&&rnd()<st(d,'밸런스')*.6?'counter':'resist';
 return{result,p,weak}}
