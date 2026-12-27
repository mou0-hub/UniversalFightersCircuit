// 팀 구성. 성향은 AI가 무엇을 가치 있게 보는지를 바꾸는 가중치
const TEND={스트라이커:{shoot:1.3,pass:.8,drib:1,run:1.7,press:.8},슈터:{shoot:1.7,pass:1,drib:.7,run:1,press:.7},드리블러:{shoot:1,pass:.8,drib:1.7,run:1,press:.9},커맨더:{shoot:.7,pass:1.7,drib:.8,run:.8,press:.9},파이터:{shoot:.8,pass:1,drib:.8,run:.7,press:1.8},허슬러:{shoot:1,pass:1.1,drib:.9,run:1.2,press:1.4}};
// 포메이션 자리: [앞뒤, 좌우] (-1~1, 앞이 +)
const FORM={'1-2-1':[[.45,0],[0,-.6],[0,.6],[-.5,0]],'2-2':[[.4,-.4],[.4,.4],[-.4,-.4],[-.4,.4]],'3-1(수비)':[[.3,0],[-.35,-.6],[-.55,0],[-.35,.6]],'1-3(공격)':[[.6,0],[.3,-.6],[.3,.6],[-.3,0]]};
const TACTIC={수비:-.25,균형:0,공격:.25};
const coach={form:['1-2-1','2-2'],tactic:['균형','균형']};
const SKIN=(shirt,pants)=>({shirt,pants,shoe:'#1b1b22',skin:'#e8b48c',hair:'#4a2f1d',stick:'#ffb000'});
// 팀 유니폼 [상의, 하의]. 경기 화면과 선수 그림이 함께 씁니다
const UNIFORM={my:['#d23b45','#24505e'],away:['#3b3f9c','#22243f'],myGK:['#f2a900','#222'],awayGK:['#1f9d74','#222']};
const uniformOf=q=>q?.club==null?null:UNIFORM[(q.club===C.my?'my':'away')+(q.gk?'GK':'')];
const players=[me];
function init(q,team,slot,name,tend,ht,wt,g,up){
 Object.assign(q,{team,slot,name,tend,ht,wt,g,hd:-1,bal:1,swing:0,vx:0,vy:0,x:-team*(3+slot*3),y:(slot-1.5)*3,h:team>0?0:Math.PI,stat:{...stat,...up},skin:SKIN(...UNIFORM[team>0?'my':'away'])});
 if(!players.includes(q))players.push(q);return q}
const blank=()=>({});
init(me,1,0,'나','드리블러',178,72,'long',{터치:85,민첩:82});
init(mate,1,1,'커맨더','커맨더',172,66,'short',{짧은패스:90,긴패스:88,판단:85});
init(blank(),1,2,'슈터','슈터',180,75,'short',{중거리슛:88,커브:86});
init(blank(),1,3,'허슬러','허슬러',184,82,'long',{태클:80,블로킹:84,속도:66});
init(foe,-1,0,'상대 스트라이커','스트라이커',182,76,'short',{속도:84,골결정력:84});
init(blank(),-1,1,'상대 커맨더','커맨더',175,70,'long',{짧은패스:84,판단:80});
init(blank(),-1,2,'상대 파이터','파이터',190,94,'long',{몸싸움:88,태클:85,속도:62});
init(blank(),-1,3,'상대 슈터','슈터',178,73,'short',{중거리슛:84});
for(const team of[1,-1]){const k=init(blank(),team,4,team>0?'우리 키퍼':'상대 키퍼','허슬러',188,85,'short',{반응속도:75});k.gk=true;k.x=-team*(W.L-1);k.y=0;k.skin=SKIN(...UNIFORM[team>0?'myGK':'awayGK'])}
