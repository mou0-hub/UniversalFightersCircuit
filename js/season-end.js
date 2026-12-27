// 시즌 종료(endSeason)는 여기 한 곳에서만 정합니다. 덮어쓰지 말고 seasonStep으로 등록하세요
// 순서: before는 목록의 뒤에서 앞으로 → 기본 처리(baseSeason: 상금, 나이, 계약, 새 시즌) → after는 앞에서 뒤로
// before는 지워지기 전의 순위·선수단을 읽는 곳이고, 돌려준 값을 같은 단계의 after가 받습니다
const SEASON_STEPS=[
 'fm',          // 은퇴 기록, 유스 나이
 'fm-plan',     // 구단주 목표 상금
 'mgr-ux',      // 팀을 떠난 선수
 'stove',       // 스토브리그 준비
 'economy',     // 긴급 지원
 'season-loop', // 시상, 구단주 평가와 해임
 'world'        // 국제 대회: tourney.js
];
const seasonHooks={};
function seasonStep(name,after,before){
 if(!SEASON_STEPS.includes(name))throw new Error(`SEASON_STEPS에 없는 단계: ${name}`);
 seasonHooks[name]={after,before}}
function endSeason(){
 const steps=SEASON_STEPS.filter(n=>seasonHooks[n]),kept={};
 for(const n of[...steps].reverse())kept[n]=seasonHooks[n].before?.();
 baseSeason();
 for(const n of steps)seasonHooks[n].after(kept[n])}
