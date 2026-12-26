// 아케이드 몸싸움: 돌진(V), 바디블록(B 누르기), 바디태클(G). 결과는 질량·속도·능력치로 정해진다
TUNE.arcade={
 dash:{wind:.14,time:.42,speed:[6,11],cd:1.6},
 tackle:{wind:.08,time:.28,speed:[7,10],cd:2,miss:.8},
 brace:{power:[1.3,2.4],move:.3},
 result:{fly:.66,down:.54,push:.4}, // 충격 비율 경계
 knock:{speed:9,lift:4.5,drag:3,chain:3.5,reach:.95,wall:5.5},
 ai:{range:3.8,cd:2.5}
};
const A=TUNE.arcade,lerp=([lo,hi],v)=>lo+(hi-lo)*v,st=(q,k)=>(q.stat??stat)[k]/100;
const mass=q=>(q.wt??74)/74,speedOf=q=>Math.hypot(q.vx+(q.kx??0),q.vy+(q.ky??0));
const bracing=q=>q.brace>time;
// 미는 힘과 버티는 힘
const attack=(q,v,kind)=>mass(q)*(2+v)*(.5+st(q,'몸싸움'))*(kind=='tackle'?1.25:1)*(.8+.4*st(q,'적극성'));
const guard=(q,v)=>mass(q)*(6+v*.4)*(.4+st(q,'몸싸움')*.6+st(q,'밸런스')*.6)*(.4+.6*(q.bal??1))*hr(q)**-.6*(bracing(q)?lerp(A.brace.power,st(q,'블로킹')):1);
let fx=[];
function burst(x,y,z,word,power){
 for(let i=0;i<8+power*10;i++){const a=Math.random()*6.28,s=2+Math.random()*5*power;fx.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:Math.random()*5,t:time,life:.5})}
 fx.push({x,y,z,ring:power,t:time,life:.35});if(word)fx.push({x,y,z:z+1.2,word,t:time,life:.8});
 freeze=Math.max(freeze,.03+.07*power);shake=Math.max(shake,5+12*power);snd(70+40*power,.22,.6);if(typeof buzz=='function'&&dist({x,y},ctl)<2)buzz();
}
function knock(o,nx,ny,power,air){
 o.kx=nx*A.knock.speed*power;o.ky=ny*A.knock.speed*power;o.brace=0;o.dash=null;
 if(air){o.z=.01;o.vz=A.knock.lift*power}
 o.jolt={x:o.kx*.6,y:o.ky*.6};
}
function impact(q,o,nx,ny){
 const v=Math.max(0,(q.vx+(q.kx??0)-o.vx-(o.kx??0))*nx+(q.vy+(q.ky??0)-o.vy-(o.ky??0))*ny),kind=q.dash?.kind;
 const a=attack(q,v,kind)*(q.dash?.force??1),r=a/(a+guard(o,speedOf(o))),R=A.result,x=(q.x+o.x)/2,y=(q.y+o.y)/2;
 // 골키퍼는 밀리기만 한다
 if(o.gk){knock(o,nx,ny,r*.4);return burst(x,y,1,'',.3)}
 if(r>R.fly){knock(o,nx,ny,.5+r*.6,true);fall(o,nx,ny);o.fall=o.stun=o.fall+.5;burst(x,y,1.1,'날아갔다!',1)}
 else if(r>R.down){knock(o,nx,ny,r*.8);fall(o,nx,ny);burst(x,y,1,'쾅!',.7)}
 else if(r>R.push){knock(o,nx,ny,r*.7);o.stun=time+.3;o.bal=Math.max(0,o.bal-r*.6);burst(x,y,1,'밀림!',.4)}
 else{ // 버텨냈다: 들이받은 쪽이 튕긴다
  knock(q,-nx,-ny,(1-r)*.7);o.jolt={x:nx*2,y:ny*2};
  if(bracing(o)){fall(q,-nx,-ny);burst(x,y,1.1,'블로킹!',.8)}else{q.stun=time+.45;q.bal=Math.max(0,q.bal-.3);burst(x,y,1,'버텼다!',.5)}return}
 q.kx=nx*v*.2;q.ky=ny*v*.2;
}
function launch(q,kind){
 const K=A[kind];if(paused||q.gk||q.stun>time||q.fall>time||q.cool>time||q.dash||q.slide>time)return false;
 q.cool=time+K.cd;q.dash={kind,go:time+K.wind,end:time+K.wind+K.time,hit:new Set()};q.stun=q.dash.end;q.wind=null;q.sta=Math.max(0,(q.sta??1)-.04);
 snd(kind=='dash'?220:300,.12,.3);return true;
}
function arcadeStep(dt){
 for(const q of players){
  q.kx??=0;q.ky??=0;
  const d=q.dash;
  if(d){
   const K=A[d.kind];
   if(time<d.go){q.vx*=.9;q.vy*=.9}
   else if(time<d.end){
    const s=lerp(K.speed,(st(q,'속도')+st(q,'가속도'))/2)*mass(q)**-.2*(d.mul??1);q.kx=Math.cos(q.h)*s;q.ky=Math.sin(q.h)*s;q.vx=q.vy=0;
    if(d.kind=='tackle')q.z=(d.lift??.35)*Math.sin((time-d.go)/(d.end-d.go)*Math.PI);
    for(const o of field(-q.team).concat(players.filter(k=>k.gk&&k.team!=q.team)))if(!d.hit.has(o)&&!(o.fall>time)&&dist(q,o)<A.knock.reach){
     d.hit.add(o);const l=dist(q,o)||1;impact(q,o,(o.x-q.x)/l,(o.y-q.y)/l);
     if(holder==o&&o.fall>time){b.vx=Math.cos(q.h)*4;b.vy=Math.sin(q.h)*4;b.vz=2;holder=null;last=q}
    }
    if(d.kind=='dash'&&Math.random()<.4)fx.push({x:q.x,y:q.y,z:.1,vx:-q.kx*.2,vy:-q.ky*.2,vz:1,t:time,life:.3});
   }else{q.z=0;if(d.kind=='tackle'&&!d.hit.size){fall(q,Math.cos(q.h),Math.sin(q.h));q.fall=q.stun=time+K.miss*(1.4-st(q,'밸런스'))}q.kx*=.3;q.ky*=.3;q.dash=null}
  }
  if(q.z>0&&!q.dash){q.vz-=W.g*dt;q.z=Math.max(0,q.z+q.vz*dt);if(!q.z)burst(q.x,q.y,.1,'',.35)}
  const sp=Math.hypot(q.kx,q.ky);
  if(sp>.05){
   q.x+=q.kx*dt;q.y+=q.ky*dt;
   const n=inside(q,.4);
   if(n){const vn=q.kx*n[0]+q.ky*n[1];if(vn>0){q.kx-=1.7*vn*n[0];q.ky-=1.7*vn*n[1];if(vn>A.knock.wall){fall(q,-n[0],-n[1]);burst(q.x+n[0]*.4,q.y+n[1]*.4,1,'벽 꽝!',.7)}}}
   // 날아가는 선수가 다른 선수를 덮친다 (연쇄 충돌)
   if(!q.dash&&sp>A.knock.chain)for(const o of players)if(o!=q&&!o.gk&&dist(q,o)<.85&&!(o.chain>time)){
    q.chain=o.chain=time+.5;const l=dist(q,o)||1,nx=(o.x-q.x)/l,ny=(o.y-q.y)/l,share=mass(q)/(mass(q)+mass(o))*(bracing(o)?.4:1);
    knock(o,nx,ny,sp*share/A.knock.speed*1.4);if(share>.45){fall(o,nx,ny);burst(o.x,o.y,1,'연쇄 충돌!',.8)}q.kx*=1-share;q.ky*=1-share}
   if(!q.dash){const k=Math.exp(-A.knock.drag*(q.z>0?.3:1)*dt);q.kx*=k;q.ky*=k}
  }
  if(q==ctl&&!spectating&&keys.b&&!(q.stun>time)&&!q.dash){q.brace=time+.1}
  if(bracing(q)){q.vx*=1-(1-A.brace.move)*dt*8;q.vy*=1-(1-A.brace.move)*dt*8;q.h=ang(q,b.x,b.y)}
 }
}
// AI: 이길 수 있는 상대에게 돌진하고, 날아오는 돌진은 막아선다
function aiArcade(q){
 if(q.gk||q.stun>time||q.fall>time)return;
 const threat=field(-q.team).find(o=>o.dash&&dist(o,q)<3.5&&Math.abs(wrap(ang(o,q.x,q.y)-o.h))<.5);
 if(threat){q.seen??=time+val('반응속도',q)*.4;if(time>q.seen&&st(q,'블로킹')+st(q,'몸싸움')>1.1)q.brace=time+.3;return}
 q.seen=null;
 const h=holder;if(!h||h.team==q.team||h.gk||q.aiCool>time)return;
 const d=dist(q,h);if(d>A.ai.range||d<.8||Math.abs(wrap(ang(q,h.x,h.y)-q.h))>.35)return;
 const eager=st(q,'적극성')+TUNE.role[q.tend].press*.4,odds=attack(q,6,'dash')/(attack(q,6,'dash')+guard(h,speedOf(h)));
 if(odds*eager>.45){q.aiCool=time+A.ai.cd/eager;launch(q,d<1.8?'tackle':'dash')}
}
{bot=layer('bot','arcade',bot,bot0=>q=>{bot0(q);aiArcade(q)});
 actors=layer('actors','arcade',actors,actors0=>dt=>{actors0(dt);arcadeStep(dt)});
 kickoff=layer('kickoff','arcade',kickoff,kick0=>t=>{kick0(t);fx=[];for(const q of players)Object.assign(q,{kx:0,ky:0,z:0,vz:0,dash:null,chg:null,brace:0,cool:0,rig:null})});
 const key0=onkeydown;onkeydown=e=>{const k=code(e);
  if(['v','b','g'].includes(k)){if(!e.repeat&&!paused&&!spectating){keys[k]=1;if(k=='v')launch(ctl,'dash');if(k=='g')launch(ctl,'tackle')}return}key0(e)};
 draw=layer('draw','arcade',draw,draw0=>()=>{draw0();fx=fx.filter(e=>time-e.t<e.life&&time>=e.t);
  for(const e of fx){const age=time-e.t,k=age/e.life;
   if(e.ring){line(ring(e.x,e.y,e.z,.3+k*2*e.ring),`rgba(255,255,255,${1-k})`,6*(1-k)+1,true);continue}
   if(e.word){const c=cam([e.x,e.y,e.z+k*.6]);if(c[2]<.5)continue;const [x,y]=scr(c);g.font=`${26+8*Math.max(0,1-k*5)}px 'Do Hyeon',sans-serif`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#0f1b33';g.strokeText(e.word,x,y);g.fillStyle='#ffb100';g.fillText(e.word,x,y);continue}
   dotAt([e.x+e.vx*age,e.y+e.vy*age,Math.max(.03,e.z+e.vz*age-4.9*age*age)],.07*(1-k),'#fff')}
 })}
