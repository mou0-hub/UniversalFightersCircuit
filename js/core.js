// ===== layers =====
;
// ===== config =====
// 설정: 세계 상수, 능력치 곡선, 체격, 구질
// 세계의 규칙과 능력치 변환. 조정은 여기서만 한다.
const W={charge:.7,pSlip:.25,bSlip:.25,corner:5,wallBounce:.72,wallMu:.15,L:25,S:14,goalW:2.2,goalH:1.6,r:.12,g:9.8,drag:.0157,magnus:.0095,mu:.32,roll:.5,bounce:.55,dt:1/240,arm:.6,short:.6,long:1.15,inertia:1.2};
const CURVE={판단:[.5,.08],속도:[5,11],가속도:[3,10],민첩:[2,7],밸런스:[2,9],슛파워:[18,34],골결정력:[.14,.01],커브:[25,85],터치:[1.6,.15],짧은패스:[.1,.008],긴패스:[.16,.015],중거리슛:[.14,.012],태클:[5,11],슬라이딩:[7,12],몸싸움:[.2,1],반응속도:[.55,.1],적극성:[.6,1],블로킹:[.35,1.15]};
const stat={판단:70,속도:70,가속도:70,민첩:70,밸런스:70,슛파워:70,골결정력:70,커브:70,터치:70,짧은패스:70,긴패스:70,중거리슛:70,태클:70,슬라이딩:70,몸싸움:70,반응속도:70,적극성:70,블로킹:70};
// 체격 영향: 능력치 배율 = 키비율^a × 몸무게비율^b
const BODY={속도:[.3,-.2],가속도:[-.1,-.6],민첩:[-.8,-.4],밸런스:[-.6,.4],몸싸움:[.2,1.4],슛파워:[.3,.25],태클:[.3,.1],블로킹:[1,0],슬라이딩:[.2,0]};
const hr=q=>(q.ht??178)/178,wr=q=>(q.wt??74)/74,body=(k,q)=>BODY[k]?hr(q)**BODY[k][0]*wr(q)**BODY[k][1]:1;
const tall=q=>(hr(q)-1)*.9,girth=q=>Math.sqrt(wr(q)/hr(q));
const val=(k,q=p)=>(CURVE[k][0]+(CURVE[k][1]-CURVE[k][0])*(q.stat??stat)[k]/100)*body(k,q);
// 장갑은 선수당 하나: p.g = 종류, p.hd = 끼는 손(1 왼손, -1 오른손)
// 구질 = 타격 방식: 속도비, 띄움각, 옆회전, 앞회전, 진행축 회전, 조준 보정
const HITS={'감아 차기':[.85,.14,1,0,0,-.22],'낙차 커브':[.75,.42,.1,1,0,0],'무회전':[.95,.17,0,0,0,0],'땅볼 커브':[.9,0,-.8,0,1,.16],'강슛':[1,.1,0,.25,0,0],'짧은 패스':[.45,0,0,-.1,0,0]};
;
// ===== tune =====
// AI·태클·경합·드리블 계수. 조정은 여기서만 합니다.
const TUNE={
 poke:{err:1,power:.8,arc:1.6,cd:.35}, // 짧은 태클
 hard:{burst:2.5,burstStat:.4,time:.4,cd:.9,power:1.5,hitR:1.8,balLoss:.4},
 slide:{time:.65,down:1.1,fallR:.7},
 bump:{speed:3.2,impact:.09,press:.3,push:2.4,cd:.7,reach:1.2},
 fall:{bal:.3,time:1.3,getUp:.6},
 crab:{speed:.55,accel:7,power:1.7},
 drag:{turn:5,brake:6,reach:.85,grip:14,fwdBoost:.5},
 // 드리블: 툭 치고 따라붙기. 범위는 [최소, 최대]
 drib:{
  blade:{range:1}, // 채: 뻗는 범위(사거리 배수)
  near:[.68,.82],     // 터치하는 거리 (정지, 전력)
  push:[.14,.6],      // 밀어내는 거리 (정지, 전력)
  beat:[.22,.44],     // 터치 간격 초 (정지, 전력)
  control:[1.45,.7],  // 터치 능력치에 따른 밀어내는 거리 배수
  tempo:[1.18,.84],   // 민첩에 따른 간격 배수
  grip:[8,18],        // 터치: 공을 붙잡는 힘 (낮으면 더 미끄러진다)
  hook:[7,16],        // 민첩: 방향을 틀 때 공을 감아 오는 빠르기
  sway:[.5,.32],      // 터치에 따른 좌우 굴리기 폭(라디안)
  side:.3,            // 클로를 낀 쪽으로 치우친 각도
  burst:[1.12,1.3],   // 가속도에 따른 달리기(E) 밀어내기 배수
  press:.5,           // 압박받을 때 흔들리는 정도 (밸런스·몸싸움이 줄인다)
  tired:.35,          // 지쳤을 때 늘어나는 터치 폭
  turn:[.5,.25],      // 민첩 × 몸 폭: 이 각도 넘게 돌면 바로 다시 건다
  retap:[.3,.15],     // 민첩: 다시 걸 수 있을 때까지 (터치 간격 비율)
  seat:[.75,.5],      // 터치: 공에 댄 채의 간격 (접촉 반경 비율, 작을수록 밀착)
  slack:[.03,.12],    // 터치: 닿은 것으로 치는 여유 거리
  grace:[.05,.14],    // 터치: 잠깐 떨어져도 붙잡는 시간(초)
  lost:[.12,.2],      // 터치: 이 시간 넘게 사거리를 벗어나면 처음부터
  soft:[.35,.2],      // 터치: 채가 공 뒤를 유지하려는 정도
  swing:[.6,1.5],     // 민첩 ÷ 몸 폭: 한 번에 공을 감아 돌리는 각도
  extend:[.64,.76],   // 터치: 공을 내놓는 최대 거리 (사거리 비율)
  runHold:[.12,.4],   // 터치: 전력으로 달릴 때 남는 붙잡는 힘
  release:[.8,.45],   // 터치: 치고 나서 다시 붙잡기까지 (터치 간격 비율)
  lead:[1.16,1.08],   // 터치: 달리며 칠 때 앞서 보내는 배수
  body:[.14,0],       // 터치: 공을 가진 선수 몸에 튕기는 정도
  speed:9,            // 전력으로 보는 속도
  max:[6.5,8.5],      // 터치: 드리블 중 몸에 대한 공 속도 상한
  loose:[7.5,10.5],   // 터치: 남의 공이 이보다 빠르면 잡지 못한다
  wind:{at:[.75,.4],grip:30,snap:12} // 타격 준비 중에는 클로 앞에 붙인다
 },
 // AI 판단값: [기준 능력치, 능력치 0일 때, 100일 때]
 ai:{
  laneSpread:['판단',.3,.14],openW:['판단',.8,2.4],shotAngle:['판단',2.4,1.5],shotRange:['슛파워',.4,.55],
  goalGain:['적극성',1.8,2.5],passBase:['판단',.2,.1],advance:['판단',.006,.018],dribBase:['터치',.04,.14],
  caution:['판단',.01,.09],pressPass:['판단',0,.35],temp:['판단',.5,.12],fan:['민첩',.45,.75],dribDist:['터치',2.5,5],sense:['판단',2,5],
  kickTime:['반응속도',.22,.11],holdThink:['판단',2,1.3],
  laneRead:['판단',.3,.95],        // 패스길에서 상대의 채가 닿는 거리를 얼마나 계산에 넣는가
  pressRead:['시야',.2,1],         // 압박에서 상대의 앞뒤·경직·달려드는 속도를 얼마나 읽는가
  pressBehind:['판단',0,1.2],      // 뒤쪽 상대를 얼마나 덜 급하게 느끼는가
  pressDown:['판단',.2,2.5],       // 굳거나 넘어진 상대를 얼마나 덜 급하게 느끼는가
  pressClose:['반응속도',.1,.45],  // 달려드는 상대를 몇 초 앞까지 내다보는가
  steerSafe:['판단',.5,3],         // 위험한 방향의 가산점을 얼마나 깎는가
  aimFix:['반응속도',.2,.9],       // 휘두르는 동안 바뀐 공 위치를 타격 때 바로잡는 비율
  pokeArc:['민첩',.7,1.2],pokeCd:['적극성',2.6,1.9],
  double:['판단',1.6,1.1],anchor:['판단',.8,.55],follow:['판단',.3,.65],wide:['판단',.95,.7],shade:['판단',.05,.3],mark:['판단',.25,.5],goalSide:['판단',.3,1.6],
  arrive:['민첩',3,1.4],jog:['적극성',.55,.75],sprintAt:['판단',7,3],
  kThink:['판단',.9,.5],kDepth:['판단',1,2.4],kOut:['판단',.1,.22],kComing:['반응속도',8,4],kSpeed:['민첩',.45,.7],
  kAccel:['민첩',18,40],            // 키퍼가 1초에 바꿀 수 있는 속도(m/s)
  kReach:['블로킹',1,1.5],kHigh:['블로킹',1,1.4],kCatch:['터치',5,9],kThrow:['슛파워',.5,.7],kLoft:['판단',.15,.35]
 },
 press:{margin:.2,arc:1}
};
TUNE.off={aware:['vision',2,4.5],fov:['vision',1.4,2.5],blind:['vision',.2,.6],
 lead:['through',1,4],bonus:['through',0,.25],runTime:['runner',1.4,2.6],runSpace:['runner',4,2],
 scan:['position',2,3.5],space:['position',2.5,6],drift:['position',3,0],cover:['mark',.2,.4],markPull:['mark',.13,.03],cut:['mark',0,.3]};
const ai=(q,k)=>{const [n,lo,hi]=TUNE.ai[k];return lo+(hi-lo)*(q.stat??stat)[n]/100};
// 동작 수치
Object.assign(TUNE,{
 pass:{lead:.5,arcBoost:1.08,dist:.9,base:6,short:12,through:{lead:5,speed:1.1},air:{el:.55,lead:5},drive:{speed:1.9,top:.4,cap:1.1},          // cap: 슛파워 대비 속도 상한
  driveThrough:{lead:[7,12],speed:1.65,top:.4,cap:1.1}, // lead: 스루 능력에 따라 동료 앞으로 보내는 거리(m)
  driveAI:{min:5,forward:3,speed:[1.35,1.85],road:[.7,.95]},  // AI: 이 거리(m)부터, 앞으로 이만큼(m) 찌르거나 길이 이보다 좁으면(판단) 세게 꽂는다
  driveAir:{el:.25,speed:1.05,side:.3,lead:3},long:{el:.6},request:1.4,reqDur:.12},
 shot:{corner:.75,v:.85,mid:10,plain:{},chip:{el:.6,sp:.6,top:-.2},curl:{el:.14,side:1,top:0,bend:.2,sp:.95},lowCurl:{el:0,side:.8,top:0,gyro:1,bend:.16},low:{el:0}},
 feint:{swing:.3,stun:.5},trick:{angle:1.6,v:5,time:.3},poked:{time:.3,stun:.25},
 block:{minSpeed:8,delay:.5,near:.8,drift:.4,after:.3,legZ:.45,bodyZ:1.25},
 hit:{wind:.08,windLen:.08,reach:.4,maxZ:1.4,chargeMin:.65,chargeGain:.55,passMin:.82,passGain:.4,over:.85,overErr:1.9,follow:.22,swing:.25,
  span:[.42,.85], // 타격 세기 0~1 의 기준 속도 (슛파워 곡선 양 끝에 대한 비율)
  mass:.5,        // 체중이 타격 세기에 주는 영향
  weak:.25,       // 이 세기 아래는 화면 멈춤·흔들림·저음 없음
  freeze:[.025,.1],shake:[3,16], // 세기에 따른 화면 멈춤(초)과 흔들림
  other:[.15,.55]},// 남의 타격: [멀 때, 가까울 때] 크기 비율
 skate:{turnDrag:8,glide:.25,stop:6,stopSlip:5.75,edge:.6,brake:.3,wallBack:1.2,eStop:4},
 move:{drag:.5,crab:.6,sprint:1,run:.75,tired:.45,body:.8,drain:.004,drainRel:.003}
});
// 시야·예측·팀 역할 판단값
Object.assign(TUNE.ai,{
 foresee:['판단',0,1],
 nutPush:['터치',6,4],nutFar:['가속도',10,15],nutBurst:['가속도',1.5,3.5],nutCd:['민첩',1.6,.8],nutGhost:['터치',.35,.65], // 치고 달리기: 치는 세기, 폭발력, 재사용, 다리 사이 통과 시간
 goalRest:['지구력',.04,.1],kickoffWait:['판단',1.2,.6], // 골 직후 체력 회복량, 킥오프 전 뜸
 nutRange:['터치',1.2,2.4],bumpArm:['몸싸움',.7,1.2],bumpCd:['적극성',2.8,1.6]
});
// 예전에 코드에 박혀 있던 판단값. 능력치 70이면 이전과 같은 값이 됩니다
Object.assign(TUNE.ai,{
 zonePull:['판단',.22,.12],zoneTuck:['판단',.97,.87],freeTuck:['판단',.99,.89],zoneArea:['판단',.31,.51],
 winBase:['판단',.63,.73],winStep:['판단',.08,.18],winFloor:['판단',.27,.17],
 passSpeed:['짧은패스',.76,.96],passAdd:['짧은패스',4.6,6.6],shotMinPow:['슛파워',.56,.76],
 dribRisk:['터치',.44,.24],dribPress:['밸런스',.44,.24],nutAngle:['민첩',.21,.41],
 readBall:['판단',.4,1.9] // 흐르는 공을 몇 초 앞까지 읽는가
});
// 성향별 움직임의 타고난 출발점. high 전진, come 공에 다가감, wide 벌림, run 침투, press 압박, nut 돌파, bump 몸싸움
// 실제 선수 값은 persona(q)가 스탯·체형·플레이스타일을 섞어 만듭니다
TUNE.role={
 스트라이커:{high:.3,come:0,wide:.7,run:1,press:.3,nut:.3,bump:.1},
 슈터:{high:.1,come:0,wide:1.3,run:.3,press:.2,nut:.1,bump:.1},
 드리블러:{high:0,come:.35,wide:1,run:.4,press:.5,nut:1,bump:.1},
 커맨더:{high:-.25,come:.2,wide:.6,run:.2,press:.4,nut:.1,bump:.1},
 파이터:{high:-.1,come:.1,wide:.8,run:.2,press:1,nut:.1,bump:1},
 허슬러:{high:-.15,come:.15,wide:1,run:.6,press:.8,nut:.1,bump:.4}
};
// 선수별 가중치 = 성향 기본값 × 스탯 × 체형 × 플레이스타일. 각 보정은 ±cap 안에서만 움직인다
TUNE.persona={cap:.25,
 // 배수: 내 평균보다 강한 분야일수록 더 하려 한다. 이름은 TUNE.mix, 객체는 직접 비중
 mix:{shoot:{골결정력:.5,중거리슛:.5},pass:{짧은패스:.5,긴패스:.5},drib:'dribble',run:{위치선정:.3,적극성:.3,지구력:.25,가속도:.15},
  press:{적극성:.45,지구력:.35,판단:.2},nut:'burst',bump:{몸싸움:1},wide:{속도:1}},
 body:{run:{wt:-.5,ht:.3},nut:{ht:-1.5},bump:{wt:.8}}, // 키비율·몸무게비율의 지수
 // 더하기: 두 분야의 강점 차이만큼 전진(high), 공에 다가감(come)
 add:{high:{up:'finish',down:'contain',k:.5,cap:.12},come:{up:'link',down:'runner',k:.5,cap:.12}},
 // 플레이스타일 두 축(-1~1): risk 모험↔안정, link 연계↔개인
 style:{caution:.3,through:.3,risk:{shoot:.1,run:.1,nut:.15},link:{pass:.15,drib:-.15,shoot:-.1,nut:-.15},come:.1}
};
// 압박에서 벗어나는 것의 가치
Object.assign(TUNE.ai,{escape:['터치',.2,.6]});
// 드리블 탈압박(방향 꺾어 제치기): [능력치 0, 능력치 1]
TUNE.cut={push:[1,3.2],  // 가속·민첩: 치고 나가는 속도
 time:[.35,.8],          // 가속·민첩: 전력으로 달아나는 시간(초)
 cd:[1.8,.8],            // 민첩: 다시 꺾기까지(초)
  carry:[.3,.18],         // 터치: 공을 감아 옮기는 시간(초)
  rate:[6,12],            // 민첩 ÷ 몸 폭: 꺾을 때 몸이 도는 속도(라디안/초)
  plant:[.5,.3],          // 밸런스: 회전 중 디딤발로 감속하는 비율
  brake:[7,3.5]};         // 밸런스: 디딤발에서 속도가 죽는 정도
// 공 없는 자리: [능력치 0, 능력치 1]
TUNE.spot={horizon:[.8,2],  // 침투 의지: 이 시간(초)이면 늦음 감점이 절반
 keep:[.15,.6],             // 침착함: 직전 목표를 유지하는 가산
 memory:1.5};               // 직전 목표를 기억하는 시간(초)
// 장거리 슛: 최대 거리(m)는 중거리슛 [능력치 0, 100] × 슛파워 체형(키·몸무게) × 남은 체력.
// urgent: 급할 때 늘어나는 비율, tired: 지침이 거리에 반영되는 정도 (0 없음, 1 그대로)
TUNE.longShot={dist:[14,24],urgent:.15,tired:.4};
TUNE.choke=.8;  // 압박 때 판단이 흔들리는 최대 배수 (침착함이 낮을수록 크다)
// 소유 유지: 상대가 이만큼 더 빨리(초) 닿거나 더 가까워야(m) 주인이 바뀐다. [키핑 0, 키핑 100], 거리는 몸 폭에 비례
TUNE.own={time:[.04,.14],near:[.35,.8],edge:[.06,.22]}; // edge: 주인이 잠깐 벗어나도 놓치지 않는 여유 거리(m)
// 첫 터치 방향: 빈 곳·골 방향을 읽는 비중, 몸 돌리는 시간의 감점(초당), 못 읽을 때 바라보는 쪽을 따르는 정도와 흔들림
TUNE.firstTouch={space:1.6,ahead:.8,turn:.5,keep:.6,noise:.8};
// 패스 받을 준비: [받기 0, 받기 100]
TUNE.ready={margin:[.6,.95], // 멈춰도 공이 사거리의 이 비율 안으로 오면 자리를 잡는다
 open:[.6,1.9],              // 공 쪽에서 앞쪽으로 몸을 여는 최대 각도(라디안)
 back:[.45,.75]};            // 몸과 반대로 움직일 때 남는 힘 (옆은 그 중간)
// 수비 지역 걷어내기: [능력치 0, 100]
TUNE.clear={zone:[11,17],     // 판단: 우리 골문에서 이 거리 안이 위험 지역
 settle:[.3,.9],              // 공을 받아 잡는 데 필요한 시간(초). 받기가 서툴수록 길다
 far:[8,16],wide:[.45,.8],    // 긴패스: 앞으로 보내는 거리 / 판단: 바깥으로 벌리는 폭(링크 반폭 비율)
 pow:[.55,.75]};              // 슛파워: 때리는 세기 비율
// 키퍼
Object.assign(TUNE.ai,{gDive:['민첩',4.5,7],gDiveLen:['블로킹',1,1.5],gRest:['밸런스',.9,.4],gTrap:['터치',8,14],gParry:['블로킹',.6,.4],gClear:['슛파워',.55,.8],gLoft:['판단',.3,.6]});
TUNE.gk={diveTime:.45,stand:.6,high:1.55,side:5};
TUNE.level={쉬움:-18,보통:0,어려움:15};
// 체력: 능력치 지구력(높을수록 덜 지침)
stat.지구력=70;CURVE.지구력=[.04,.016];
stat.위치선정=70;stat.시야=70; // 오프더볼 자리 잡기, 동료와 패스길 보기
TUNE.sta={floor:.65,rest:.012,half:.35,aiSub:.65,subs:3};
// 교체 선수: 한 줄 추가하면 벤치에 들어갑니다
TUNE.bench={
 1:[['신예 스트라이커','스트라이커',179,73,'short',{속도:82}],['베테랑 커맨더','커맨더',174,71,'long',{판단:88,지구력:55}],['철벽 파이터','파이터',188,88,'long',{태클:84}]],
 '-1':[['상대 교체 허슬러','허슬러',181,78,'long',{지구력:88}],['상대 교체 드리블러','드리블러',175,70,'long',{터치:86}],['상대 교체 슈터','슈터',180,74,'short',{중거리슛:86}]]
};
// 개인기: 한 줄 추가하면 조작·AI·도움말에 자동 적용. 각도는 몸 기준(라디안), side:1 은 누른 좌우를 따름
// g 등급, ball [각도, 세기, 띄움], body [각도, 가속], feint 속임 시간, spin 회전 시간, then [지연, 각도, 세기]
TUNE.moves=[
 {name:'옆으로 빼기',g:1,ball:[1.6,4,0],body:[1.6,1],feint:.2},
 {name:'바디 페인트',g:2,side:1,ball:[0,.5,0],body:[1.5,2.5],feint:.45},
 {name:'뒤로 당기기',g:2,ball:[3.14,3,0],body:[3.14,1],feint:.3},
 {name:'마르세유 턴',g:3,side:1,ball:[1.9,3.5,0],body:[.9,2.5],feint:.4,spin:.42},
 {name:'띄워 넘기기',g:4,ball:[0,6,3.6],body:[0,3],feint:.35},
 {name:'엘라스티코',g:5,side:1,ball:[-1,3.5,0],body:[1,1.5],feint:.6,then:[.16,1.3,6]}
];
// 터치 긋기: 최소·최대 길이(px), 띄움 대기(ms), 커브 인정 휨 비율, 탭 세기, 패스 거리(m)
// 감아차기(아케이드): boost 휘는 물리 배수, glow 강한 회전 표시 기준, tail 꼬리 점 수
TUNE.curl={boost:1.6,glow:18,tail:70};
TUNE.swipe={min:24,max:104,hold:300,bend:.15,full:.35,tap:.6,near:4,range:26,side:.9,open:.2,shotLoft:.28,press:200,fade:220,slide:80,longPow:.7,mate:.3,stance:600};
TUNE.skill={cd:.9,range:2.6,arc:1.3,loose:.5};
// 복합 능력치: 동작마다 함께 보는 스탯과 비중(합 1). 판단과 성공률은 모두 여기를 거친다
TUNE.mix={
 dribble:{터치:.4,민첩:.25,밸런스:.15,판단:.1,가속도:.1}, // 개인기·드리블
 contain:{태클:.35,반응속도:.25,판단:.2,민첩:.1,몸싸움:.1}, // 막는 수비
 burst:{가속도:.5,민첩:.3,속도:.2}, // 개인기 뒤 치고 나가기
 composure:{판단:.4,밸런스:.35,몸싸움:.15,터치:.1}, // 압박 속 침착함
 short:{짧은패스:.6,판단:.2,터치:.2},
 long:{긴패스:.6,판단:.2,슛파워:.1,터치:.1},
 receive:{터치:.4,반응속도:.2,몸싸움:.2,민첩:.2},
 poke:{태클:.55,반응속도:.2,판단:.15,민첩:.1}, // 짧은 태클
 hard:{태클:.5,가속도:.2,밸런스:.15,판단:.15}, // 몸을 던지는 하드 태클
 slide:{슬라이딩:.6,판단:.2,가속도:.1,밸런스:.1},
 keep:{터치:.35,밸런스:.3,몸싸움:.2,민첩:.15}, // 공 지키기
 read:{판단:.55,반응속도:.45}, // 공이 갈 곳 읽기
 aggression:{적극성:.7,판단:.15,몸싸움:.15},
 brace:{블로킹:.35,몸싸움:.35,반응속도:.3},
 vision:{시야:.6,판단:.25,반응속도:.15}, // 동료와 상대를 보는 범위
 position:{위치선정:.6,판단:.2,시야:.2}, // 공 없을 때 자리 잡기
 runner:{위치선정:.4,적극성:.35,반응속도:.15,가속도:.1}, // 침투
 through:{시야:.45,긴패스:.35,판단:.2}, // 뛰는 동료를 보고 앞에 넣기
 link:{시야:.4,짧은패스:.35,반응속도:.25}, // 주고받기
 mark:{위치선정:.5,판단:.3,반응속도:.2}, // 마크와 커버
 finish:{골결정력:.6,터치:.15,판단:.15,밸런스:.1},
 mid:{중거리슛:.6,슛파워:.2,밸런스:.1,판단:.1}
};
// 선수별 개인기 등급 1~5 (없으면 3)
TUNE.grade={'나':5,커맨더:3,슈터:3,허슬러:2,'상대 스트라이커':4,'상대 커맨더':3,'상대 파이터':1,'상대 슈터':3,'신예 스트라이커':4,'베테랑 커맨더':4,'철벽 파이터':1,'상대 교체 허슬러':2,'상대 교체 드리블러':5,'상대 교체 슈터':3};
// 방향키+F 배치 (개인기 설정창이 이 표를 바꾸면 됩니다)
TUNE.slots={'':'옆으로 빼기','↑':'띄워 넘기기','↓':'뒤로 당기기','←':'바디 페인트','→':'마르세유 턴','↑→':'엘라스티코'};
;
// ===== state =====
// 선수·공 상태와 장갑 위치
let seed=1+Math.floor(Math.random()*2147483646);const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;
let me={x:-6,y:0,vx:0,vy:0,h:0,swing:0,col:'#d23b45'},mate={x:-3,y:6,vx:0,vy:0,h:0,swing:0,col:'#d23b45'},foe={x:5,y:0,vx:0,vy:0,h:3.14,swing:0,col:'#3b3f9c'};
let p=me,ctl=me,input={x:0,y:0,boost:1},pend=null;
let b,trail=[],score=[0,0],wait=0,time=0,camMode=0;
function ball(x,y){b={x,y,z:W.r,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,knuckle:0,ph:0}}
ball(-4.8,0);
const $=id=>document.getElementById(id),say=t=>$('info').textContent=t;
const hand=s=>{const L=s==(p.hd||-1)?W[p.g||'long']:0,c=Math.cos(p.h),n=Math.sin(p.h);
 const go=p.lunge>time,sd=go?.2:.38,fw=go?.85:.15;
 const x=p.x-n*sd*s+c*fw,y=p.y+c*sd*s+n*fw;
 return{x,y,L,ex:x+Math.cos(p.h+(L?p.sa??.12*s:.12*s))*(L+.25+tall(p)),ey:y+Math.sin(p.h+(L?p.sa??.12*s:.12*s))*(L+.25+tall(p))}};
;
// ===== match =====
let dead=null,last=null;
// 득점 후 재개, 백스윙과 타격
function hit(name,o){
 if(paused)return;
 if(ctl.wind)return;const L=W[ctl.g];ctl.wind={t0:time,dur:TUNE.hit.wind+TUNE.hit.windLen*L*L,name,o,power};sfx.wind(ctl.wind);
}
// 타격: 기본 타구 → 터치 오차 → 채 무게·길이 → 기록
function strike(name,o,pw){
 const q=p,face=q.h,d=batOf(q);
 if(!hitBall(name,o,pw))return;
 spreadHit(q,face);batHit(q,d,o);recordHit(q,name);
 // 채 보정까지 끝난 최종 공 속도로 소리·화면·안내를 만든다
 launchFx(q,name.includes('패스')?'pass':'shot');
 say(`${name}: 시속 ${Math.round(Math.hypot(b.vx,b.vy,b.vz)*3.6)}km, ${q.hd>0?'왼손':'오른손'} ${q.claw}`);
}
function hitBall(name,o,pw){
 const dx=b.x-p.x,dy=b.y-p.y,L=W[p.g||'long'];
 if(Math.hypot(dx,dy)>W.arm+L+TUNE.hit.reach||b.z>TUNE.hit.maxZ)return say('공이 장갑에 닿지 않습니다. 가까이 가거나 ‘공 가져오기’를 누르세요.');
 const [sp,el,side_,top,gyro,aim]=o?o.s:HITS[name];
 const v=(pw==null?1:!name.includes('패스')?TUNE.hit.chargeMin+TUNE.hit.chargeGain*pw:TUNE.hit.passMin+TUNE.hit.passGain*pw)*(o&&o.v?o.v:val('슛파워')*(W.arm+L)/(1+W.inertia*L*L)*sp),a=(o?o.a:p.h+aim)+(rnd()-.5)*2*val(o?o.e:'골결정력')*(.7+L*.4)*(pw>TUNE.hit.over?TUNE.hit.overErr:1),w=val('커브');
 b.vx=Math.cos(a)*Math.cos(el)*v;b.vy=Math.sin(a)*Math.cos(el)*v;b.vz=Math.sin(el)*v;
 b.wx=-Math.sin(a)*top*w+Math.cos(a)*gyro*w*1.3;b.wy=Math.cos(a)*top*w+Math.sin(a)*gyro*w*1.3;b.wz=side_*w;
 b.knuckle=name=='무회전'?1:0;b.ph=rnd()*6;trail=[];p.swing=TUNE.hit.swing;last=p;p.follow=time+TUNE.hit.follow;holder=carrier=null;dead=null;if(!name.includes('패스'))react(p);
 return true;
}
;
// ===== team =====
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
;
// ===== game =====
// 경기 진행: 전후반, 킥오프, 감독 메뉴
const HALF=90;
let half=1,clock=HALF,paused=true;
// 킥오프: 상태 초기화 → 배치 → 장비·기술 반영
function kickoff(team){clearMoves(team);clearBats(team);placeKickoff(team);resetArcade(team);syncBats();syncMoves()}
function placeKickoff(team){
 for(const q of players){const [fx,fy]=q.gk?[0,0]:FORM[coach.form[q.team>0?0:1]][q.slot];
  Object.assign(q,{x:q.gk?-q.team*(W.L-1):-q.team*(W.L*.45-fx*W.L*.35),y:fy*W.S*.6,vx:0,vy:0,h:q.team>0?0:Math.PI,wind:null,fly:null,diveCd:0,stun:0,slide:0,lunge:0,lunging:false,block:null,think:0,to:null,bal:1,fall:0,jostle:0,crab:false,drag:false,run:0,act:'',dive:0,saw:null,spin:null,next:null,skillCd:0,spot:null})}
 const st=field(team)[0];st.x=-team*.9;st.y=0;ball(0,0);trail=[];holder=carrier=last=null;
 // 킥오프: 키커가 동료에게 패스하기 전에는 아무도 움직이지 않는다
 dead={taker:st,at:time+ai(st,'kickoffWait')};if(st.team>0&&!spectating)ctl=st;
}
function setup(){aiSubs();kickoff(restart.x>0?-1:1)}
function hud(){$('score').textContent=`${score[0]} : ${score[1]}  ${half==1?'전반':'후반'} ${Math.ceil(clock)}`}
function clockTick(dt){
 if(wait>0||dead)return;clock-=dt;hud();if(clock>0)return;clock=0;
 if(half==1){half=2;clock=HALF;halftime();kickoff(-1);menu('하프타임','후반 시작')}
 else if(typeof endCareerMatch=='function'&&endCareerMatch());
 else menu(`경기 종료 ${score[0]} : ${score[1]}`,'새 경기',()=>{half=1;clock=HALF;score=[0,0];newGame();kickoff(1)});
}
function menu(title,label,before){
 paused=true;keys={};const m=$('menu');m.hidden=false;m.innerHTML=`<h2>${title}</h2>`;
 const pick=(text,list,now,set)=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=text;for(const n of list){const o=document.createElement('option');o.textContent=o.value=n;s.append(o)}s.value=now;s.onchange=()=>set(s.value);l.append(s);m.append(l)};
 pick('포메이션',Object.keys(FORM),coach.form[0],v=>coach.form[0]=v);
 pick('전술',Object.keys(TACTIC),coach.tactic[0],v=>coach.tactic[0]=v);
 if(!spectating)pick('내 성향',Object.keys(TEND),me.tend,v=>me.tend=v);
 benchMenu(m,title,label,before);
 const go=document.createElement('button');go.textContent=label;go.onclick=()=>{before?.();if(half==1&&clock==HALF)kickoff(1);m.hidden=true;go.blur();paused=false;hud()};m.append(go);
}
;
// ===== physics =====
// 스케이팅, 충돌, 공 비행, 벽, 판정
let stick={x:0,y:0},keys={};
function skate(dt){
 let ix=input.x,iy=input.y;
 const m=Math.min(1,Math.hypot(ix,iy)),sp=Math.hypot(p.vx,p.vy);
 const ct=p.cutTurn; // 꺾기: 디딤발로 감속하며 몸을 돌린 뒤 새 방향으로 치고 나간다
  if(ct){
   if(p.stun>time||p.fall>time||p.slide>time||p.lunge>time)p.cutTurn=null;
   else{
    const k=Math.min(1,(time-ct.t0)/ct.dur);p.h=ct.from+ct.d*k*k*(3-2*k);
    if(k<ct.plant){const s=Math.max(0,1-lerp(TUNE.cut.brake,st(p,'밸런스'))*ct.sharp*dt);p.vx*=s;p.vy*=s}
    const go=Math.max(0,(k-ct.plant)/(1-ct.plant)),add=ct.push*(go-ct.done);ct.done=go;p.vx+=Math.cos(ct.h)*add;p.vy+=Math.sin(ct.h)*add;
    if(k>=1)p.cutTurn=null}}
 // 패스를 받는 AI 는 몸(p.h)과 이동 방향을 나눈다: 몸은 stanceH 로 돌고, 날은 가는 쪽을 딛는다
 const open=p.stanceAt===time&&!p.cutTurn,go=m>.1?Math.atan2(iy,ix):p.h;
 if(m>.1){let d=(open?p.stanceH:go)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));
  const turn=val('민첩')*(2-W.pSlip)/(1+sp/TUNE.skate.turnDrag)*dt;if(!p.cutTurn)p.h+=Math.max(-turn,Math.min(turn,d));
  const eff=open?openEff(p,go-p.h):Math.max(0,Math.cos(d)),way=open?go:p.h,over=open&&p.vx*ix+p.vy*iy>0&&sp>val('속도')*input.boost*eff;
  const push=over?0:val('가속도')*(2.2-1.2*W.pSlip)*input.boost*m*eff*dt;p.vx+=Math.cos(way)*push;p.vy+=Math.sin(way)*push;
  if(open?p.vx*ix+p.vy*iy<0:Math.cos(d)<-.3){const k=1-val('밸런스')*TUNE.skate.brake*dt;p.vx*=k;p.vy*=k}}
 const blade=open?go:p.h,c=Math.cos(blade),n=Math.sin(blade);
 let f=p.vx*c+p.vy*n,l=-p.vx*n+p.vy*c;
 f*=Math.max(0,1-(m>.1||p.slide>time||p.lunge>time?TUNE.skate.glide:TUNE.skate.stop-TUNE.skate.stopSlip*W.pSlip)*dt);l*=Math.max(0,1-val('밸런스')*TUNE.skate.edge*(2.4-1.8*W.pSlip)*dt); // 활주는 오래, 옆 미끄럼은 날이 잡는다
 p.vx=f*c-l*n;p.vy=f*n+l*c;
 const s=Math.hypot(p.vx,p.vy),max=p.slide>time||p.lunge>time?val('슬라이딩'):val('속도')*input.boost;if(s>max){p.vx*=max/s;p.vy*=max/s}
 p.x+=p.vx*dt;p.y+=p.vy*dt;
 const hitWall=inside(p,.4);if(hitWall){const [nx,ny]=hitWall,vn=p.vx*nx+p.vy*ny;if(vn>0){p.vx-=TUNE.skate.wallBack*vn*nx;p.vy-=TUNE.skate.wallBack*vn*ny}}
 p.swing=Math.max(0,p.swing-dt);
}
function push(nx,ny,depth,e){
 last=p;b.x+=nx*depth;b.y+=ny*depth;const vn=(b.vx-p.vx)*nx+(b.vy-p.vy)*ny;
 if(vn<0){b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny}
}
function limb(ax,ay,bx,by,rad,zmax){
 if(b.z>zmax)return;const ux=bx-ax,uy=by-ay,k=Math.max(0,Math.min(1,((b.x-ax)*ux+(b.y-ay)*uy)/(ux*ux+uy*uy||1))),dx=b.x-ax-ux*k,dy=b.y-ay-uy*k,d=Math.hypot(dx,dy),m=W.r+rad;
 if(d<m&&d>0){push(dx/d,dy/d,m-d,.35);b.knuckle=0;snd(160,.08,.3);return true}
}
function contact(){
 if(p.gk){const c=-Math.sin(p.h),n=Math.cos(p.h),len=val('블로킹',p)*(TUNE.gk.body??.8);if(limb(p.x-c*len,p.y-n*len,p.x+c*len,p.y+n*len,TUNE.gk.thick??.3,1.7))last=p;return}
 if(p.slide>time){const c=Math.cos(p.h),n=Math.sin(p.h),o=-p.hd;
  if(limb(p.x-c*.9,p.y-n*.9,p.x+c*1.2,p.y+n*1.2,.2,.65)|limb(p.x-c*.4,p.y-n*.4,p.x-n*o*.95,p.y+c*o*.95,.12,.5)){if(!p.slideBall)burst(b.x,b.y,b.z+.1,'',lerp(TUNE.act.jar,st(p,'슬라이딩'))*1.6);p.slideBall=true}
  for(const q of field(-p.team))if(Math.hypot(p.x+c*.9-q.x,p.y+n*.9-q.y)<TUNE.slide.fallR)fall(q,c,n);
  return}
 const k=p.block;if(k&&time>k.at&&time<k.until){const len=val('블로킹');if(limb(p.x,p.y,p.x+k.nx*len,p.y+k.ny*len,.16,k.type=='jump'?2.2:k.type=='leg'?.55:1.5))say('블로킹!')}
 if(b.z>1.2||p.swing>0)return;
 for(const s of p==holder?[]:[p.hd||-1]){const h=hand(s),ux=h.ex-h.x,uy=h.ey-h.y,t=Math.max(0,Math.min(1,((b.x-h.x)*ux+(b.y-h.y)*uy)/(ux*ux+uy*uy)));
  const dx=b.x-h.x-ux*t,dy=b.y-h.y-uy*t,d=Math.hypot(dx,dy),min=W.r+.06;
  if(d<min&&d>0){push(dx/d,dy/d,min-d,.2);b.knuckle=0;b.wz*=.5}}
 const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy);const rad=.35*girth(p)+W.r;if(d<rad&&d>0&&!(b.ghost>time&&p.team!=last?.team))push(dx/d,dy/d,rad-d,p==holder?lerp(TUNE.drib.body,st(p,'터치')):.35);
}
function fly(dt){
 const v=Math.hypot(b.vx,b.vy,b.vz),r=W.r,air=b.z>r+.01;
 let ax=-W.drag*v*b.vx+W.magnus*(b.wy*b.vz-TUNE.curl.boost*b.wz*b.vy),ay=-W.drag*v*b.vy+W.magnus*(TUNE.curl.boost*b.wz*b.vx-b.wx*b.vz),az=-W.g-W.drag*v*b.vz+W.magnus*(b.wx*b.vy-b.wy*b.vx);
 if(b.knuckle&&air&&v>8){const k=(v/20)**2*9,o=Math.sin(time*11+b.ph)+.6*Math.sin(time*17+b.ph*2);ax-=b.vy/v*o*k;ay+=b.vx/v*o*k;az+=Math.sin(time*13+b.ph)*k*.4}
 b.vx+=ax*dt;b.vy+=ay*dt;b.vz+=az*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 b.wx*=1-.15*dt;b.wy*=1-.15*dt;b.wz*=1-.15*dt;
 if(b.z<=r){b.z=r;
  const hard=b.vz<-.6,n=hard?-(1+W.bounce)*b.vz:W.g*dt;b.vz=hard?-b.vz*W.bounce:0;
  const ux=b.vx-b.wy*r,uy=b.vy+b.wx*r,u=Math.hypot(ux,uy);
  if(u>.05){const j=Math.min((W.mu+.2*(1-W.bSlip))*n,u/3.5),jx=-ux/u*j,jy=-uy/u*j;b.vx+=jx;b.vy+=jy;b.wx+=jy/(.4*r);b.wy-=jx/(.4*r)}
  else{const s=Math.hypot(b.vx,b.vy),k=s?Math.max(0,s-(W.roll+3.5*(1-W.bSlip))*dt)/s:0;b.vx*=k;b.vy*=k;b.wx=-b.vy/r;b.wy=b.vx/r;b.wz*=1-dt}
 }
}
// 둥근 사각형 벽: 벗어난 물체를 안으로 돌려놓고 바깥 방향을 돌려준다
function inside(o,r){
 const cl=(v,m)=>Math.max(-m,Math.min(m,v)),cx=cl(o.x,W.L-W.corner),cy=cl(o.y,W.S-W.corner),dx=o.x-cx,dy=o.y-cy,d=Math.hypot(dx,dy),m=W.corner-r;
 if(d<=m)return null;const nx=dx/d,ny=dy/d;o.x=cx+nx*m;o.y=cy+ny*m;return[nx,ny];
}
function wall(){
 if(Math.abs(b.y)<W.goalW&&b.z<W.goalH&&Math.abs(b.x)>W.L-W.r)return; // 골 입구
 const n=inside(b,W.r);if(!n)return;const [nx,ny]=n,vn=b.vx*nx+b.vy*ny;if(vn<=0)return;
 let vt=-b.vx*ny+b.vy*nx;const slip=vt+b.wz*W.r,max=W.wallMu*(1+W.wallBounce)*vn,j=-Math.sign(slip)*Math.min(Math.abs(slip)/3.5,max),out=-vn*W.wallBounce;
 vt+=j;b.wz+=j/(.4*W.r);b.vx=out*nx-vt*ny;b.vy=out*ny+vt*nx;b.knuckle=0;
}
function rules(){
 wall();
 const ax=Math.abs(b.x),ay=Math.abs(b.y);
 for(const x of[-W.L,W.L])for(const y of[-W.goalW,W.goalW]){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),m=W.r+.08;
  if(d<m&&d>0&&b.z<W.goalH){const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;b.x=x+nx*m;b.y=y+ny*m;if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny;say('골대 맞음')}}}
 if(ax>W.L+W.r&&ay<W.goalW&&b.z<W.goalH){score[b.x>0?0:1]++;hypeGoal(b.x>0?1:-1);if(typeof liveGoal=='function')liveGoal(b.x>0?1:-1,last);hud();say('골!');sfx.cheer();wait=1.5;
  for(const q of players){q.vx=q.vy=0;q.wind=null;q.sta=Math.min(1,(q.sta??1)+ai(q,'goalRest'))}}
}
let restart=null;
function step(dt){
 if(paused)return;time+=dt;clockTick(dt);if(paused)return;
 if(wait>0){wait-=dt;if(wait<=0)setup();return} // 골 직후에는 선수와 공이 모두 멈춘다
 actors(dt);
 possess();for(const q of players)pose(q,dt);for(p of players)contact();p=ctl;if(!dead)dribble();fly(dt);rules();
 if(wait>0){restart={x:b.x,y:b.y,goal:Math.abs(b.x)>W.L&&Math.abs(b.y)<W.goalW&&b.z<W.goalH}}
}
