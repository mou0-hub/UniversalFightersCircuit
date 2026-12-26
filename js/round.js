// 라운드 진행(playRound)은 여기 한 곳에서만 정합니다. 덮어쓰지 마세요
// 진행을 막는 조건: 새 조건은 여기에 한 줄 추가 (하나라도 참이면 라운드가 진행되지 않음)
const ROUND_BLOCKERS=[
 ()=>C?.cupTie,                        // 우리 컵 경기가 남아 있음
 ()=>C?.fired,                         // 해임됨
 ()=>C?.stove,                         // 스토브리그 진행 중
 ()=>C?.mode==='manager'&&C.prep       // 훈련 주간을 마치지 않음
];
function playRound(mine){
 if(ROUND_BLOCKERS.some(blocked=>blocked()))return false;
 const m=C&&C.mode==='manager'?nextMatch():null,ok=baseRound(mine); // baseRound: league.js
 if(ok&&m){buildReport(m,mine);save()} // 감독 모드 경기 보고서: report.js
 return ok}
