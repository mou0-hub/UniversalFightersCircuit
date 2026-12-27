// 랜덤 선수 생성: 성향 → 체형 → 능력치 → 외형. 숫자는 gen-data.js에서 조절
const bell=()=>lrnd()+lrnd()+lrnd()-1.5; // 대략 -1.5~1.5, 평균 근처가 자주 나옴
const faceOf=q=>({skin:natFace(q).skin??one(GEN.skin),hair:natFace(q).hair??one(GEN.hairColor),style:one(hairFor(isFemale(q)?'f':'m'))});
function genPlayer(q){
 const T=GEN.type[q.gk?'gk':q.tend]??{body:[176,22.5],up:[],down:[]},[h,bmi]=T.body;
 q.ht=Math.round(lim(h+bell()*9,160,200));
 q.wt=Math.round(lim((bmi+bell()*2)*(q.ht/100)**2,50,105));
 q.arm=+bell().toFixed(2);q.leg=+bell().toFixed(2);
 const add=(k,v)=>{if(k in q.stat)q.stat[k]=lim(Math.round(q.stat[k]+v))};
 for(const k of T.up)add(k,6);for(const k of T.down)add(k,-6);
 const body={height:(q.ht-176)/10,heavy:(q.wt/(q.ht/100)**2-22.5)/2,arm:q.arm,leg:q.leg};
 for(const[part,list]of Object.entries(GEN.effect))for(const[k,v]of Object.entries(list))add(k,v*body[part]);
 q.face=faceOf(q);
 return q}
// 성별은 게임의 기존 판정을 따르고, 성별에 맞지 않는 머리는 맞는 것으로 바꿔 보여 준다
function charOf(q){
 if(!q?.face)return null;
 const f=isFemale(q),list=hairFor(f?'f':'m');
 return{...q.face,sex:f?'여':'남',style:list.includes(q.face.style)?q.face.style:list[(q.pid??0)%list.length]}}
function portrait(c,w=96,h=132,q){const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;cv.style.cssText=`width:${w}px;height:${h}px`;draw3d(cv,model({},q??{tend:c.tend,ht:c.ht,wt:c.wt,look:{},kit:{shirt:C.clubs[C.my].color??'#3d6da8'}}),-.45,h*.66,1.2);return cv}
// 예전(뽑기 방식) 저장을 한 번만 바꾼다. 이름·능력치는 유지
function migrateGacha(){
 if(!C||C.genV)return;
 for(const q of C.players){delete q.cid;delete q.grade;delete q.star;q.face??=faceOf(q)}
 if(C.mode==='manager'){
  C.clubs[C.my].money+=C.scout??0;
  for(const _ of C.locker??[])makePlayer(null,{level:rint(52,62)});
  while(squad(C.my).length<8){const q=makePlayer(C.my,{level:C.clubs[C.my].level,gk:!squad(C.my).some(p=>p.gk)});q.wage=wageAsk(q,C.my)}}
 for(const k of['charInit','shards','wild','locker','cpity','scout','fresh'])delete C[k];
 C.genV=1;save()}
renderStep('gen',()=>{},()=>{migrateGacha();balanceSex()});
