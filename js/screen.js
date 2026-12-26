// 화면 그리기는 여기 한 곳에서만 합니다. 다른 파일은 render를 덮어쓰지 말고 renderStep으로 단계를 등록하세요
// 순서: before는 아래 목록의 뒤에서 앞으로 → 기본 화면(drawBase) → after는 앞에서 뒤로
const RENDER_STEPS=['manager-plus','equip','fm','fm-plan','mgr-ux','stove','report','season-loop','backup','look','theme','shop','gear-ux','chars','flow'];
const renderHooks={};
let drawBase=drawCareer; // modes.js가 첫 화면·감독 화면까지 그리는 함수로 바꿉니다
// before가 돌려준 값은 같은 단계의 after가 받습니다(스크롤 위치 등)
function renderStep(name,after,before){
 if(!RENDER_STEPS.includes(name))throw new Error(`RENDER_STEPS에 없는 단계: ${name}`);
 renderHooks[name]={after,before}}
function render(){
 const steps=RENDER_STEPS.filter(n=>renderHooks[n]),kept={};
 for(const n of[...steps].reverse())kept[n]=renderHooks[n].before?.();
 drawBase();
 for(const n of steps)renderHooks[n].after(kept[n])}
