// AI·태클·경합·드리블 계수. 조정은 여기서만 합니다.
const TUNE={
 poke:{err:1,power:.8,arc:1.6,cd:.35}, // 짧은 태클
 hard:{burst:2.5,burstStat:.4,time:.4,cd:.9,power:1.5,hitR:1.8,balLoss:.4},
 slide:{time:.65,down:1.1,fallR:.7},
 bump:{speed:3.2,impact:.09,press:.3,push:2.4,cd:.7,reach:1.2},
 fall:{bal:.3,time:1.3,getUp:.6},
 crab:{speed:.55,accel:7,power:1.7},
 nut:{push:5,burst:2.5,cd:1.2,ghost:.5,stun:.35},
 drag:{turn:5,brake:6,reach:.85,grip:14,fwdBoost:.5},
 drib:{far:1.35,farTouch:.5},
 // AI 판단값: [기준 능력치, 능력치 0일 때, 100일 때]
 ai:{
  laneSpread:['판단',.3,.14],openW:['판단',.8,2.4],shotAngle:['판단',2.4,1.5],shotRange:['슛파워',.4,.55],
  goalGain:['적극성',1.8,2.5],passBase:['판단',.2,.1],advance:['판단',.006,.018],dribBase:['터치',.04,.14],
  caution:['판단',.01,.09],pressPass:['판단',0,.35],temp:['판단',.5,.12],fan:['민첩',.45,.75],dribDist:['터치',2.5,5],sense:['판단',2,5],
  kickTime:['반응속도',.22,.11],holdThink:['판단',2,1.3],
  pokeMargin:['태클',0,.45],pokeArc:['민첩',.7,1.2],pokeCd:['적극성',2.6,1.9],pokePower:['태클',.55,.8],expose:['판단',0,.85],
  double:['판단',1.6,1.1],anchor:['판단',.8,.55],follow:['판단',.3,.65],wide:['판단',.95,.7],shade:['판단',.05,.3],mark:['판단',.25,.5],goalSide:['판단',.3,1.6],
  scan:['판단',2,3.5],space:['판단',2.5,6],arrive:['민첩',3,1.4],jog:['적극성',.55,.75],sprintAt:['판단',7,3],
  kThink:['판단',.9,.5],kDepth:['판단',1,2.4],kOut:['판단',.1,.22],kComing:['반응속도',8,4],kSpeed:['민첩',.45,.7],
  kReach:['블로킹',1,1.5],kHigh:['블로킹',1,1.4],kCatch:['터치',5,9],kThrow:['슛파워',.5,.7],kLoft:['판단',.15,.35]
 },
 press:{margin:.2,arc:1},
 // 드리블 위치 [앞, 낀 손 쪽, 터치 간격]
 dribPos:{보통:[1.05,.5,.2],달리기:[2,.35,.34],드래그:[.65,.55,.11],견제:[.05,.9,.13],급회전:[.7,.4,.11],정지:[.85,.45,.16]}
};
const ai=(q,k)=>{const [n,lo,hi]=TUNE.ai[k];return lo+(hi-lo)*(q.stat??stat)[n]/100};
// 동작 수치
Object.assign(TUNE,{
 pass:{lead:.5,arcBoost:1.08,dist:.9,base:6,short:12,through:{lead:5,speed:1.1},air:{el:.55,lead:5},drive:{speed:1.5,top:.4},driveAir:{el:.25,speed:1.05,side:.3,lead:3},long:{el:.6},request:1.4,reqDur:.12},
 shot:{corner:.75,v:.85,mid:10,plain:{},chip:{el:.6,sp:.6,top:-.2},curl:{el:.14,side:1,top:0,bend:.2,sp:.95},lowCurl:{el:0,side:.8,top:0,gyro:1,bend:.16},low:{el:0}},
 feint:{swing:.3,stun:.5},trick:{angle:1.6,v:5,time:.3},poked:{time:.3,stun:.25},
 block:{minSpeed:8,delay:.5,near:.8,drift:.4,after:.3,legZ:.45,bodyZ:1.25},
 hit:{wind:.08,windLen:.08,reach:.4,maxZ:1.4,chargeMin:.65,chargeGain:.55,passMin:.82,passGain:.4,over:.85,overErr:1.9,follow:.22,swing:.25},
 skate:{turnDrag:8,glide:.25,stop:6,stopSlip:5.75,edge:.6,brake:.3,wallBack:1.2,eStop:4},
 move:{drag:.5,crab:.6,sprint:1,run:.75,tired:.45,body:.8,drain:.004,drainRel:.003}
});
// 시야·예측·팀 역할 판단값
Object.assign(TUNE.ai,{
 fov:['판단',1.4,2.5],aware:['판단',2,4.5],blind:['판단',.2,.6],foresee:['판단',0,1],ahead:['판단',1,4],through:['판단',0,.25],
 runSpace:['판단',4,2],runTime:['적극성',1.4,2.6],cover:['판단',.2,.4],nutRange:['터치',1.2,2.4],bumpArm:['몸싸움',.7,1.2],bumpCd:['적극성',2.8,1.6]
});
// 예전에 코드에 박혀 있던 판단값. 능력치 70이면 이전과 같은 값이 됩니다
Object.assign(TUNE.ai,{
 markPull:['판단',.13,.03],zonePull:['판단',.22,.12],zoneTuck:['판단',.97,.87],freeTuck:['판단',.99,.89],zoneArea:['판단',.31,.51],
 winBase:['판단',.63,.73],winStep:['판단',.08,.18],winFloor:['판단',.27,.17],
 passSpeed:['짧은패스',.76,.96],passAdd:['짧은패스',4.6,6.6],shotMinPow:['슛파워',.56,.76],
 dribRisk:['터치',.44,.24],dribPress:['밸런스',.44,.24],nutAngle:['민첩',.21,.41],
 pokeReach:['적극성',1.19,1.49],pokeBrave:['적극성',.29,.59],
 readBall:['판단',.4,1.9] // 흐르는 공을 몇 초 앞까지 읽는가
});
// 성향별 움직임. high 전진, come 공에 다가감, wide 벌림, run 침투, press 압박, nut 돌파, bump 몸싸움
TUNE.role={
 스트라이커:{high:.3,come:0,wide:.7,run:1,press:.3,nut:.3,bump:0},
 슈터:{high:.1,come:0,wide:1.3,run:.3,press:.2,nut:0,bump:0},
 드리블러:{high:0,come:.35,wide:1,run:.4,press:.5,nut:1,bump:0},
 커맨더:{high:-.25,come:.2,wide:.6,run:0,press:.4,nut:0,bump:0},
 파이터:{high:-.1,come:.1,wide:.8,run:0,press:1,nut:0,bump:1},
 허슬러:{high:-.15,come:.15,wide:1,run:.6,press:.8,nut:0,bump:.4}
};
// 키퍼
Object.assign(TUNE.ai,{gDive:['민첩',4.5,7],gDiveLen:['블로킹',1,1.5],gRest:['밸런스',.9,.4],gTrap:['터치',8,14],gParry:['블로킹',.6,.4],gClear:['슛파워',.55,.8],gLoft:['판단',.3,.6]});
TUNE.gk={diveTime:.45,stand:.6,high:1.55,side:5};
TUNE.level={쉬움:-18,보통:0,어려움:15};
// 체력: 능력치 지구력(높을수록 덜 지침)
stat.지구력=70;CURVE.지구력=[.04,.016];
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
TUNE.skill={cd:.9,range:2.6,arc:1.3,loose:.5};
// 선수별 개인기 등급 1~5 (없으면 3)
TUNE.grade={'나':5,커맨더:3,슈터:3,허슬러:2,'상대 스트라이커':4,'상대 커맨더':3,'상대 파이터':1,'상대 슈터':3,'신예 스트라이커':4,'베테랑 커맨더':4,'철벽 파이터':1,'상대 교체 허슬러':2,'상대 교체 드리블러':5,'상대 교체 슈터':3};
// 방향키+F 배치 (개인기 설정창이 이 표를 바꾸면 됩니다)
TUNE.slots={'':'옆으로 빼기','↑':'띄워 넘기기','↓':'뒤로 당기기','←':'바디 페인트','→':'마르세유 턴','↑→':'엘라스티코'};
