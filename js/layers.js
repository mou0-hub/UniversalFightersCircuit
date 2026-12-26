// 함수에 기능을 덧씌우는 순서는 모두 여기에 있습니다. 위에서 아래가 아니라 목록의 뒤쪽일수록 바깥쪽입니다
// 덧씌우기: 이름=layer('이름','파일',이름,원래함수=>새함수)  (목록에 없거나 순서가 다르면 바로 오류)
const LAYERS={
 'bot':['arcade','manager-plus','ai-gauge','aerial','moves'],
 'actors':['arcade','aerial','statfx','bat','moves','report'],
 'kickoff':['arcade','bat','moves'],
 'draw':['arcade','motion','ai-gauge'],
 'pose3':['rig','motion','aerial','bat','moves'],
 'launch':['motion','ai-gauge'],
 'watchMatch':['manager-plus','fm-plan','stove','season-loop','cupwatch','theme'],
 'simMatch':['equip','report'],
 'playCareerMatch':['equip','report','club-style'],
 'kickAI':['ai-gauge','ai-shot','bat','calib'],
 'strike':['statfx','bat','report'],
 'MVIEW.msquad':['bat','fm-plan','injury','theme'],
 'MVIEW.mhome':['fm','fm-plan','cupwatch'],
 'lineup':['mgr-ux','injury'],
 'MVIEW.cal':['club-style','season-loop'],
 'MVIEW.club':['fm']
};
const layered={};
function layer(name,file,current,make){
 const n=layered[name]??=0;
 if(LAYERS[name]?.[n]!==file)throw new Error(`layers.js의 순서와 다름: ${name} ${file}`);
 layered[name]++;return make(current)}
