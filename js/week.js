// 한 라운드가 끝날 때 하는 일(managerWeek)은 여기 한 곳에서만 정합니다. 덮어쓰지 말고 weekStep으로 등록하세요
// 순서: before는 목록의 뒤에서 앞으로 → 기본 처리(baseWeek: 시설, 컵) → after는 앞에서 뒤로
const WEEK_STEPS=[
 'fm',          // 유스 영입, 선수 회복, 유스 성장, 강화 재료
 'fm-plan',     // 훈련 주간 시작
 'economy',     // 팬 수 조정
 'season-loop'  // 구단주 신뢰도
];
const weekHooks={};
function weekStep(name,after,before){
 if(!WEEK_STEPS.includes(name))throw new Error(`WEEK_STEPS에 없는 단계: ${name}`);
 weekHooks[name]={after,before}}
function managerWeek(){
 const steps=WEEK_STEPS.filter(n=>weekHooks[n]);
 for(const n of[...steps].reverse())weekHooks[n].before?.();
 baseWeek();
 for(const n of steps)weekHooks[n].after()}
