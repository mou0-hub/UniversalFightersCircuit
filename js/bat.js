// 채 길이·폭에 따른 물리와 장착. 마지막에 불러옵니다
const B0=BATS['블레이드'];
const batOf=q=>BATS[q.claw]??B0;
const massOf=d=>d.len*(.3+d.width*2);
const ratio=q=>{const d=batOf(q);return{len:d.len/B0.len,wide:d.width/B0.width,mass:massOf(d)/massOf(B0),power:((W.arm+d.len)/(W.arm+B0.len))**.5*(massOf(d)/massOf(B0))**.15}};
// 힘이 좋으면 무거운 채의 부담이 줄어든다
const burden=q=>(ratio(q).mass-1)/(.5+st(q,'몸싸움'));
const ctrlOf=q=>{const r=ratio(q);return r.len**-.6*r.wide**.2};
const pickBat=q=>Object.keys(BATS).find(n=>BATS[n].fit.includes(q.tend))??'블레이드';
function syncBats(){for(const q of players){
 if(q.batPid!==(q.pid??0)){q.batPid=q.pid??0;const d=C?.players?.find(x=>x.pid===q.pid);if(d)q.claw=d.claw}
 if(!BATS[q.claw])q.claw=pickBat(q);
 q.g=q.claw}}
kickoff=layer('kickoff','bat',kickoff,batKick=>t=>{for(const q of players)q.batPid=null;batKick(t);syncBats()});
actors=layer('actors','bat',actors,batActors=>dt=>{syncBats();batActors(dt);
 for(const q of players){const b_=burden(q);if(b_>0&&Math.hypot(q.vx,q.vy)>val('속도',q)*.6)q.sta=Math.max(0,(q.sta??1)-b_*dt*.02*(1-st(q,'지구력')*.5))}});
// 스윙 시간: 무거울수록 오래 걸린다
const slow=q=>{if(q.wind&&!q.wind.bat){q.wind.bat=true;q.wind.dur*=Math.max(.6,1+burden(q))}};
kickAI=layer('kickAI','bat',kickAI,batShot=>function(q,...a){batShot(q,...a);slow(q)});
const batUser=shot;shot=(...a)=>{batUser(...a);slow(ctl)};
// 타격: 길면 강하지만 흔들리고, 넓으면 덜 빗나간다
strike=layer('strike','bat',strike,batStrike=>(name,o,pw)=>{
 const q=p,d=batOf(q);batStrike(name,o,pw);
 if(last!==q||trail.length)return;
 const r=ratio(q),sp=Math.hypot(b.vx,b.vy);let a=Math.atan2(b.vy,b.vx),k=r.power;
 // 기본 타격식의 길이 보정은 상쇄하고 위의 힘 계산을 적용
 if(!o?.v){const f=L=>(W.arm+L)/(1+W.inertia*L*L);k*=f(B0.len)/f(d.len)}
 if(o)a=o.a+wrap(a-o.a)*Math.sqrt(r.len/r.wide);
 b.vx=Math.cos(a)*sp*k;b.vy=Math.sin(a)*sp*k});
// 짧은 채로 공을 몰면 낮은 자세라 충돌에 약하다
const batJolt=jolt;jolt=(q,o,nx,ny,force)=>batJolt(q,o,nx,ny,force*(o==holder?Math.max(.8,ratio(o).len**-.6):1)*ratio(q).mass**.25);
pose3=layer('pose3','bat',pose3,batPose=>q=>{const P=batPose(q),low=q==holder?Math.max(0,1-ratio(q).len):0;
 if(low){P.hip[2]-=low*.4;P.chest[2]-=low*.55;P.head[2]-=low*.65;P.chest[0]+=low*.5;P.head[0]+=low*.7}return P});
// 감독 모드: 스쿼드 화면에서 선수별 장착
MVIEW.msquad=layer('MVIEW.msquad','bat',MVIEW.msquad,batSquad=>function(){
 batSquad();const c=card('채 장착',Object.entries(BATS).map(([n,d])=>`<p><b>${n}</b> ${d.desc}</p>`).join(''));
 for(const q of squad(C.my))dropdown(c,`${esc(q.name)} · ${q.tend}`,Object.keys(BATS).map(n=>[n,n+(n===pickBat(q)?' (추천)':'')]),BATS[q.claw]?q.claw:pickBat(q),v=>{q.claw=v;save()})});
