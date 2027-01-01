// ===== ai-gauge =====
// AI도 게이지를 모은다(바디태클, 슛). gear-hd.js 다음에 불러옵니다
const isAI=q=>q!==ctl||spectating;
// 바디태클: 바로 나가지 않고, 정한 세기까지 모은 뒤 발동
function launch(q,kind,pow){
 if(kind!=='tackle'||pow!==undefined||!isAI(q))return gaugeLaunch(q,kind,pow);
 if(q.chg!=null||q.stun>time||q.fall>time||q.cool>time||q.dash)return false;
 q.chg=time;q.aiPow=aiPower(q);return true}
function botCharge(q){
 
 if(q.chg==null)return;
 // 넘어지거나 밀려 굳거나, 그 사이 공을 잡으면 취소
 if(holder===q||q.fall>time||q.stun>time||time-q.chg>chargeTime(q)+val('반응속도',q)||time<q.chg){q.chg=null;return}
 if(gaugeOf(q)>=q.aiPow){q.chg=null;gaugeLaunch(q,'tackle',q.aiPow)}
 else{input.boost*=.6;const o=nearestFoe(q),d=dist(q,o)||1;input.x=(o.x-q.x)/d;input.y=(o.y-q.y)/d}
}
// 슛: 거리로 필요한 세기를 정하고, 판단이 낮거나 압박받으면 빗나간다.
// 85%를 넘기면 사용자와 똑같이 부정확해진다(strike의 over 규칙)
function chargeShot(q,to,name){
 
 if(!q.wind||!name.includes('슛'))return;
 const need=.35+.65*Math.min(1,dist(q,to)/W.L),miss=(rnd()-.5)*(1-st(q,'판단'))*(.8+pressure(q));
 const pw=unit01(need+miss);
 q.wind.power=pw;q.wind.o.v=val('슛파워',q)*.85;q.wind.dur*=1+pw*1.2;
}
// 태클 게이지를 AI 머리 위에도 표시(슛 게이지는 기존 표시를 그대로 씀)
function drawAiCharge(){HUD?.();for(const q of players){if(q.chg==null||!isAI(q))continue;
 const c=cam([q.x,q.y,2.7]);if(c[2]<.5)continue;const[x,y]=scr(c),k=gaugeOf(q);
 g.fillStyle='#0f1b33';g.fillRect(x-24,y-5,48,8);g.fillStyle=k>.85?'#ff4d4d':'#ffb100';g.fillRect(x-22,y-3,44*k,4)}}

// 경기 HUD: 좌상단 로그 두 줄, 양쪽 아래 선수 정보(위에 게이지), 공 잡은·경합 선수 머리 표식
var HUD=(()=>{const css=document.createElement('style');css.textContent=`
.hud2{position:fixed;z-index:4;pointer-events:none;color:#fff;background:#0f1b33cc;border-radius:10px;padding:6px 10px;font-size:12px;display:none}
body.playing .hud2{display:block}body.playing #info{display:none!important}
#hlog{left:max(8px,env(safe-area-inset-left));top:8px;max-width:32%;line-height:1.5;white-space:nowrap;overflow:hidden}
#hlog p{margin:0;overflow:hidden;text-overflow:ellipsis}
.hp{bottom:max(8px,env(safe-area-inset-bottom));min-width:130px;border-bottom:3px solid}
#hp0{left:max(8px,env(safe-area-inset-left));border-color:#ffd23f}#hp1{right:max(8px,env(safe-area-inset-right));border-color:#ff4d4d;text-align:right}
body.playing:not(.spectate) #hp1{right:calc(206px + env(safe-area-inset-right,0px))}
.hp i{display:block;height:5px;background:#ffffff30;margin-bottom:3px}.hp i s{display:block;height:100%}`;document.head.append(css);
 const make=(id,cls)=>{const d=document.createElement('div');d.id=id;d.className='hud2 '+cls;document.body.append(d);return d};
 const log=make('hlog',''),box=[make('hp0','hp'),make('hp1','hp')],last=[null,null];
 new MutationObserver(()=>{const t=$('info').textContent;if(!t)return;const p=document.createElement('p');p.textContent=t;log.append(p);while(log.children.length>2)log.firstChild.remove();if(typeof logBox!=='undefined')logBox.style.display='none'}).observe($('info'),{childList:true,characterData:true,subtree:true});
 const bar=(v,c)=>`<i><s style="width:${Math.round(Math.max(0,Math.min(1,v??1))*100)}%;background:${c}"></s></i>`;
 return()=>{
  const near=holder?[holder]:players.filter(q=>b.z<2.2&&dist(q,b)<reach(q)+.8);
  for(const q of near){const c=cam([q.x,q.y,3.3+(q.z??0)]);if(c[2]<.5)continue;const[x,y]=scr(c);
   g.save();g.beginPath();g.moveTo(x-9,y-14);g.lineTo(x+9,y-14);g.lineTo(x,y);g.closePath();g.fillStyle=q.team===ctl.team?'#ffd23f':'#ff4d4d';g.strokeStyle='#0f1b33';g.lineWidth=2;g.stroke();g.fill();g.restore()}
  [ctl.team,-ctl.team].forEach((t,i)=>{
   const p=near.filter(q=>q.team===t).sort((a,c)=>dist(a,b)-dist(c,b))[0]??(i===0&&!spectating?ctl:last[i]?.team===t&&players.includes(last[i])?last[i]:players.find(q=>q.team===t&&!q.gk));
   if(!p)return;last[i]=p;const info=lookPlayer(p),html=bar(p.bal,'#ffb000')+bar(p.sta,'#5ee07a')+`<b>${esc(info?.name??p.name??'선수')}</b> · ${p.gk?'키퍼':p.tend??''}`;
   if(box[i].dataset.h!==html)box[i].innerHTML=box[i].dataset.h=html})}})();
;
// ===== ai-shot =====
// AI 슛 코스 선택: 키퍼 위치·이동, 수비 길, 내 능력치로 계산. ai-gauge.js 다음에 불러옵니다
// 슛 종류 추가: 항목을 넣으면 후보에 포함. spin 감기 방향, high 골대 위쪽을 노리는 정도, need 필요한 능력치
const SHOTS={
 '직선 슛':{spin:0,high:0,need:'골결정력'},
 '왼쪽 감아차기':{spin:1,high:0,need:'커브'},
 '오른쪽 감아차기':{spin:-1,high:0,need:'커브'},
 '띄우는 슛':{spin:0,high:1,need:'터치'}
};
function planShot(q){
 const o=q.wind.o,gx=q.team*W.L,k=players.find(p_=>p_.gk&&p_.team!==q.team),judge=st(q,'판단');
 const vel=(TUNE.hit.chargeMin+TUNE.hit.chargeGain*(q.wind.power??st(q,'판단')))*o.v,press=pressure(q),w=val('커브',q);
 // 키퍼의 타격 순간 예상 위치
 const kx=k?k.x+k.vx*q.wind.dur:gx,ky=k?k.y+k.vy*q.wind.dur:0;
 let best=null;
 for(const[name,S]of Object.entries(SHOTS)){
  const skill=st(q,S.need),side=S.spin*skill;
  // 익숙하지 않은 기술일수록, 압박받을수록 흔들린다
  const err=val('골결정력',q)*(1+(S.spin||S.high?1-skill:0))*(1+press);
  for(const dir of[-1,1]){
   const d0=Math.hypot(gx-b.x,b.y),spread=err*d0;
   const ty=dir*Math.max(0,W.goalW-W.r-spread*judge),dx=gx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;
   const bend=.5*W.magnus*TUNE.curl.boost*side*w*d*d/vel; // 회전으로 휘는 거리
   const f=Math.max(0,Math.min(1,((kx-b.x)*dx+(ky-b.y)*dy)/(d*d)));
   const lateral=((kx-b.x)*-dy+(ky-b.y)*dx)/d+bend*f*(1-f); // 키퍼에서 공 길까지
   const zt=S.high?Math.max(W.r,(W.goalH-W.r)*skill):W.r;
   const reach=k?(val('민첩',k)*Math.max(0,f*d/vel-val('반응속도',k)*.6)+girth(k)*W.r*4)*(1-zt/W.goalH/2):0;
   const beat=unit01(.5+(Math.abs(lateral)-reach)/(2*spread*f+W.r));
   const inside_=unit01(.5+(W.goalW-Math.abs(ty))/(2*spread+W.r));
   const open=lane(q,{x:gx,y:ty},q.team);
   const score=beat*inside_*(S.high?skill:open)*(1+(rnd()-.5)*(1-judge));
   // 포물선 공식으로 목표 높이에 맞는 발사각을 구한다
   const g_=W.g*d*d/(2*vel*vel),disc=d*d-4*g_*(g_+zt),el=S.high&&disc>0?Math.atan((d-Math.sqrt(disc))/(2*g_)):0;
   if(!best||score>best.score)best={score,name,ty,side,el,a:Math.atan2(dy,dx)-Math.atan(bend/d),err}}}
 return best}
// 스루패스 감기: 바깥으로 나갔다가 골문 쪽으로 감겨 들어온다. amt 는 옆회전 양(0~1)
function curlSide(q,tx,ty,amt){return((tx-b.x)*-ty-(ty-b.y)*(q.team*W.L-tx)<0?-1:1)*amt}
function curlPass(q,to){
 const o=q.wind?.o;if(!o?.s)return;
 const tx=to.x,ty=to.y,side=curlSide(q,tx,ty,st(q,'커브')),el=o.s[1],T=Math.hypot(tx-b.x,ty-b.y)/(o.v*Math.cos(el));
 o.s=[o.s[0],el,side,...o.s.slice(3)];o.a-=W.magnus*TUNE.curl.boost*side*val('커브',q)*T/2;
}
function aimShot(q,to,name){
 
 if(!q.wind||!name.includes('슛')||!isAI(q))return;
 const s=planShot(q),o=q.wind.o;
 o.s=[o.s[0],s.el,s.side,o.s[3],o.s[4],o.s[5]];o.a=s.a;q.to=[q.team*W.L,s.ty];q.shotKind=s.name;
 if(Math.abs(s.side)<.1&&trait(q,'감아차기 장인'))curlPass(q,{x:q.team*W.L,y:s.ty});
}
;
// ===== aerial =====
// 팔 장착 클로 자세, 공 띄우기(R), 크로스(측면에서 A / AA / QA / ZA), 공중 발리(D)
TUNE.cross={ // T: 체공 시간(길수록 높음), hz: 도착 높이, spin: 휘는 회전, post: 가까운 골대(+) 먼 골대(-)
 A:{name:'크로스',T:1.1,hz:1.3,spin:14,post:-.4},
 AA:{name:'낮은 크로스',T:.55,hz:.35,spin:6,post:.5},
 QA:{name:'얼리 크로스',T:.85,hz:1.1,spin:28,post:0},
 ZA:{name:'높은 크로스',T:1.6,hz:1.8,spin:9,post:-.7}
};
TUNE.air={wide:.4,deep:2,lift:[4.6,6.6],volleyZ:[.55,2.7],volleyReach:.7,jumpAt:1.4,queue:.9,
 shotMin:[.04,.13],  // 판단: 이 득점 기대값보다 낮으면 슛하지 않는다. 낮은 선수는 아무 데서나 때린다
 passGain:[2,1.15],  // 시야: 동료의 기회가 내 슛보다 이 배수 넘게 좋으면 내준다
 free:[.55,.2],      // 터치: 압박이 이보다 약하면 공을 받아 둔다
 // 몸 날리기. span: 가속도로 몸을 던져 더 닿는 거리(m, 키 비례), times: 내다보는 시간(초), high: 닿는 높이(키 비례)
 // cd: 반응속도별 다시 판단하기까지(초), down: 착지 뒤 쓰러져 있는 시간(넘어짐 대비), contest: 상대가 이 안이면 몸을 던져 받는다(m)
 dive:{span:[.8,2.2],times:[.2,.3,.42],high:1.7,cd:[3.5,2],down:.65,contest:2.5}};
const AR=TUNE.air;
const wideZone=q=>Math.abs(q.y)>W.S*AR.wide&&q.x*q.team>AR.deep;
// t 초 안에 달려갈 수 있는 거리: 반응속도만큼 늦게 출발해 가속도로 붙고 속도로 달린다
function runDist(o,t){const v=val('속도',o),a=val('가속도',o),u=v/a,left=Math.max(0,t-val('반응속도',o));return left<u?a*left*left/2:v*(left-u/2)}
// 크로스·앞 공간 패스가 나가는 순간: 받는 선수는 공 지점으로, 나머지는 자기 발로 닿는 곳 중 가장 좋은 빈 곳으로 뛴다
function runBox(q,tx,ty,T,mate){
 const t=q.team,taken=[];
 // 뛰는 시간 = 공이 가는 시간 + 반응 + 최고 속도까지 붙는 시간 (공보다 먼저 멈춰 서지 않는다)
 const span=o=>T+val('반응속도',o)+val('속도',o)/val('가속도',o);
 const go=(o,p)=>{o.cross={x:p.x,y:p.y,from:time+val('반응속도',o),until:time+span(o),shoot:true};taken.push(p)};
 if(mate)go(mate,{x:tx,y:ty});
 for(const o of field(t)){
  if(o===q||o===mate||o.safety||o.fall>time||o.stun>time||rnd()>=val('적극성',o))continue; // 적극성이 가담 확률
  const value=p=>{const free=Math.min(...field(-t).map(d=>dist(d,p)/val('속도',d)),...taken.map(s=>dist(s,p)/val('속도',o)));return xg(p,t,o)*free/(free+val('반응속도',o))};
  const R=runDist(o,span(o)),spots=Array.from({length:8},(_,i)=>({x:clip(o.x+Math.cos(i*Math.PI/4)*R,W.L-reach(o)),y:clip(o.y+Math.sin(i*Math.PI/4)*R,W.S-reach(o))}));
  go(o,spots.sort((a,c)=>value(c)-value(a))[0]); // 가담하면 닿는 곳 중 가장 좋은 빈 곳으로 반드시 뛴다
 }
}
function crossBall(q,key,pw=.5){
 const C_=TUNE.cross[key],t=q.team,side=Math.sign(q.y)||1;
 if(q.stun>time||q.wind||dist(q,b)>reach(q)+.3||b.z>1.2)return say('크로스: 공이 클로에 닿지 않습니다');
 const spot={x:t*(W.L-4),y:side*C_.post*W.goalW*2};
 // 판단이 높을수록 마크가 없는 동료를 고른다
 const free=o=>Math.min(6,...field(-t).map(r=>dist(r,o)));
 const mate_=field(t).filter(o=>o!=q).sort((a,c)=>(dist(a,spot)-free(a)*st(q,'판단')*1.5)-(dist(c,spot)-free(c)*st(q,'판단')*1.5))[0];
 // 받을 선수가 있는 쪽으로 반쯤 당긴다
 const T=C_.T*(1.1-.2*pw),ax=spot.x*.6+(mate_.x+mate_.vx*C_.T*.5)*.4,ay=spot.y*.6+(mate_.y+mate_.vy*C_.T*.5)*.4;
 // 받는 선수가 체공 시간 안에 달려갈 수 있는 곳까지만 보낸다
 const k_=Math.min(1,runDist(mate_,T)/(Math.hypot(ax-mate_.x,ay-mate_.y)||1)),tx=mate_.x+(ax-mate_.x)*k_,ty=mate_.y+(ay-mate_.y)*k_,dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);
 const bad=hardness(q,Math.atan2(dy,dx)),miss=(rnd()-.5)*2*val('긴패스',q)*bad;
 // 거리 오차와 힘의 한계: 슛파워가 낮으면 먼 크로스가 짧게 떨어진다
 const v=Math.min(d/T*(1+W.drag*d*.55)*(1+(rnd()-.5)*val('긴패스',q)*bad),val('슛파워',q)*.95);
 const turn=side*t>0?C_.spin:-C_.spin; // 골문 안쪽으로 감긴다
 const spin=-turn*(.3+1.5*st(q,'커브')**1.5),bend=W.magnus*TUNE.curl.boost*spin*T*.5;
 const a=Math.atan2(dy,dx)-bend+miss;
 b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.vz=(C_.hz-b.z+W.g*T*T/2)/T*(1+W.drag*d*.3);
 b.wx=b.wy=0;b.wz=spin;b.knuckle=0;b.ghost=time+.35;last=q;holder=carrier=null;trail=[];
 q.swing=.3;q.follow=time+.3;q.h=a;q.kickAt=time+.3;launchFx(q,'cross');
 runBox(q,tx,ty,T,mate_);say(C_.name+'!');
}
function liftBall(q){
 if(dead)return;
 if(q.stun>time||q.wind||q.liftCd>time||dist(q,b)>reach(q)||b.z>.6)return;
 const e=val('터치',q),u=st(q,'터치');
 b.vx=q.vx+Math.cos(q.h)*.7+(rnd()-.5)*e;b.vy=q.vy+Math.sin(q.h)*.7+(rnd()-.5)*e;b.vz=lerp(AR.lift,u);
 b.wx=b.wy=b.wz=0;b.ghost=time+.3;last=q;holder=carrier=null;q.liftCd=time+.8;q.touch=time+.6;q.swing=.35;q.kickAt=time+.25;snd(420,.1,.35);say('띄우기!');
}
// 어깨에서 팔과 채를 뻗어 실제로 닿는 거리 안인지
const batReach=q=>(.45+batOf(q).len)*hr(q);
const volleyable=q=>b.z>AR.volleyZ[0]&&b.z<AR.volleyZ[1]*hr(q)&&Math.hypot(b.x-q.x,b.y-q.y,b.z-(q.z??0)-1.3*hr(q))<batReach(q);
// 채가 맞힌 지점(몸 기준)을 기억해 팔과 채가 그곳을 향하게 한다
const markContact=q=>{q.hitPt={x:b.x-q.x,y:b.y-q.y,z:b.z}};
// 상황별 타격: wind 접촉까지 초, pow 세기, err 오차, back/follow 채 끝 위치[앞,옆(채 쪽 +),높이]
// 몸을 날리는 자세. star 개인기 등급, diff 난도(민첩·밸런스·터치와 비교), z 맞히는 공 높이(m), t 필요한 체공(초)
// pitch 앞뒤 회전(+ 머리가 앞), roll 옆으로 눕기(채 쪽 +), yaw 몸 돌리기(바퀴), lift 솟는 높이, feet 두 발[앞,옆,높이], land 서서 착지할 여지
TUNE.acro=[
 {name:'다이빙 슛!',star:1,diff:.2,z:[.2,1.6],t:0,pitch:1.4,roll:0,yaw:0,lift:.1,feet:[[-.2,.24,.28],[-.1,-.2,.06]],land:0,pow:1.05,err:1.35,back:[-.4,.9,1],follow:[1.2,-.2,.5]},
 {name:'슬라이딩 원터치!',star:1,diff:.15,z:[.2,.75],t:0,pitch:-1.2,roll:.25,yaw:0,lift:-.32,feet:[[.8,.12,.35],[.35,-.32,.15]],land:.3,pow:.95,err:1.15,back:[-.7,.8,.35],follow:[1,-.5,.8]},
 {name:'시저스 발리!',star:2,diff:.45,z:[.4,1.5],t:.18,pitch:.25,roll:1.35,yaw:0,lift:.4,scissor:.65,feet:[[0,.22,.3],[0,-.22,.3]],land:.35,pow:1.15,err:1.35,back:[-.8,1,1.5],follow:[.5,-1,.7]},
 {name:'토네이도 샷!',star:3,diff:.65,z:[.45,1.7],t:.2,pitch:.45,roll:.45,yaw:1,lift:.45,feet:[[-.2,.22,.45],[.1,-.22,.35]],land:.6,pow:1.25,err:1.45,back:[-.9,.9,1.2],follow:[.1,-1.15,1.1]},
 {name:'공중제비 스매시!',star:4,diff:.78,z:[.7,1.9],t:.28,pitch:Math.PI*2,roll:0,yaw:0,lift:.85,flip:true,feet:[[.18,.18,.48],[.12,-.18,.48]],land:.7,pow:1.35,err:1.55,back:[-.9,.4,2.2],follow:[1,0,.15]}];
// 개인기 등급으로 쓸 수 있는 자세 중에서 고른다. 높은 등급일수록 화려한 자세를 더 자주 고른다
function pickAcro(q,z,T){
 const sm=q.stat?smOf(q):3,list=TUNE.acro.filter(A=>sm>=A.star&&z>=A.z[0]&&z<=A.z[1]*hr(q)&&T>=A.t);
 const w=A=>A===TUNE.acro[0]?.5:A.star*A.star; // 곡예가 가능하면 기본 자세보다 먼저 고른다
 let r=rnd()*list.reduce((s,A)=>s+w(A),0);
 return list.find(A=>(r-=w(A))<0)??TUNE.acro[0];
}
// 난도가 능력보다 높을수록 자세가 무너지기 쉽다
const botchChance=(q,A)=>clip01(A.diff+.2-(st(q,'민첩')+st(q,'밸런스')+st(q,'터치'))/3-((q.stat?smOf(q):3)-A.star)*.1,.02,.65);
const clip01=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
TUNE.volley={
 spike:{name:'내려찍기!',wind:.16,pow:1.15,err:1.15,back:[-.45,.45,2.6],follow:[.95,-.15,.45],lean:.3},
 swing:{name:'풀스윙!',wind:.14,pow:1.2,err:1.1,back:[-.7,1.05,1.5],follow:[.2,-1,1.45],lean:.1},
 dive:{name:'다이빙 슛!',wind:.05,pow:1.05,err:1.35,back:[.2,.8,.9],follow:[1.2,-.2,.5],lean:0},
 scoop:{name:'',wind:.12,pow:.9,err:.95,back:[-.65,.55,.25],follow:[.75,.05,2.1],lean:.2},
 tap:{name:'',wind:.06,pow:.75,err:.8,back:[.15,.55,1.15],follow:[1,.15,1.25],lean:.08}};
const airAt=t=>({x:b.x+b.vx*t,y:b.y+b.vy*t,z:b.z+b.vz*t-W.g*t*t/2});
// 공중볼 선택: 슛, 동료에게 떨어뜨리기, 받아 두기, 기다리기
const goalOf=q=>({x:q.team*W.L,y:(q.y>0?-1:1)*W.goalW*.65});
const shotValue=(q,p)=>xg(p,q.team,q)*lane(p,goalOf(q),q.team,q);
function airChoice(q){
 const p=airAt(.12),shot=shotValue(q,p),min=lerp(AR.shotMin,st(q,'판단'))*(q.cross?.shoot&&q.cross.until>time?.6:1);
 const mates=field(q.team).filter(o=>o!==q&&!(o.fall>time)&&!(o.stun>time)&&sees(q,o)).map(o=>({o,v:xg(o,q.team,o)*lane(p,o,q.team,q)})).sort((a,c)=>c.v-a.v);
 if(mates[0]&&mates[0].v>min&&mates[0].v>shot*lerp(AR.passGain,st(q,'시야')))return{pass:{x:mates[0].o.x,y:mates[0].o.y}};
 if(shot>min||shot>min*.5&&trait(q,'원터치 피니셔'))return'shot';
 if(pressure(q)<lerp(AR.free,st(q,'터치')))return'trap';
 const m=bestMate(q);return m?{pass:{x:m.x,y:m.y}}:'trap';
}
// mode: 없으면 슛, true 면 걷어내기, {pass} 면 그 지점으로 내주기
function volley(q,mode){
 const clear=mode===true,pass=mode?.pass;
 const t=q.team,pressed=field(-t).some(o=>dist(o,q)<1.5);
 const kind=pressed?'tap':b.z>AR.jumpAt*hr(q)?'spike':b.z<1*hr(q)?'scoop':'swing',V=TUNE.volley[kind];
 const wind=V.wind*(1.2-st(q,'반응속도')*.4),p=airAt(wind),C_=TUNE.clear;
 // 걷어내기는 앞쪽 바깥, 슛은 골문 반대 구석
 const to=clear?{x:clip(q.x+t*lerp(C_.far,st(q,'긴패스')),W.L-1),y:(Math.sign(q.y)||1)*W.S*lerp(C_.wide,st(q,'판단'))}:pass??goalOf(q);
 q.h=Math.atan2(to.y-p.y,to.x-p.x);
 const lat=-(p.x-q.x)*Math.sin(q.h)+(p.y-q.y)*Math.cos(q.h); // 음수면 채 반대쪽 = 백핸드
 q.vs={kind,t0:time,hit:time+wind,end:time+wind+lerp(TUNE.act.swingRest,st(q,'민첩')),back:lat*q.hd<-.25,done:false,to:(clear||pass)&&to,pass:!!pass};
 q.hitPt={x:p.x-q.x,y:p.y-q.y,z:Math.max(.2,p.z)};q.volley=0;q.volleyT=q.vs.end;q.liftCd=time+wind+.5;
 if(kind=='spike'){q.z=.01;q.vz=2.6+st(q,'가속도')}
}
// 채가 공에 닿는 순간
function volleyHit(q){
 const S=q.vs,V=S.V??TUNE.volley[S.kind];S.done=true;
 if(!S.dive&&Math.hypot(b.x-q.x,b.y-q.y,b.z-(q.z??0)-1.3*hr(q))>batReach(q)*1.25)return; // 헛스윙
 markContact(q);
 const to=S.to||goalOf(q),d=Math.hypot(to.x-b.x,to.y-b.y),hard=Math.max(0,b.z-1)*.5+speedOf(q)*.04;
 const full=val('슛파워',q)*(.95+.15*st(q,'적극성'))*V.pow*(S.back?.8:1),v=S.pass?Math.min(full,d*ai(q,'passSpeed')+ai(q,'passAdd')):full*(S.to?lerp(TUNE.clear.pow,st(q,'슛파워')):1),err=(rnd()-.5)*2*val(S.to?'긴패스':d>10?'중거리슛':'골결정력',q)*(1.2+hard)*(1.4-st(q,'터치'))*V.err*(S.back?1.3:1);
 const duel=airDuel(q);if(!duel)return;
 const a=Math.atan2(to.y-b.y,to.x-b.x)+err*duel*(1.5-st(q,'반응속도')*.5-st(q,'밸런스')*.5),T=d/v;
 q.h=a;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.vz=(.55-b.z+W.g*T*T/2)/T+err*4;b.wx=-Math.sin(a)*20;b.wy=Math.cos(a)*20;b.wz=0;b.knuckle=0;
 last=q;holder=carrier=null;trail=[];q.cross=null;q.swing=.3;
 fx.push({x:b.x,y:b.y,z:b.z+1.2,word:S.pass?'원터치 패스!':b.z<.6&&!S.dive?'원터치!':S.dive&&S.to?'다이빙 클리어!':V.name,t:time,life:.8});launchFx(q,S.pass?'cross':'shot');react(q);
}
// 위험 지역에서 상대가 내가 공을 잡기 전에 닿을 것 같으면 걷어낸다
const danger=q=>Math.hypot(b.x+q.team*W.L,b.y)<=lerp(TUNE.clear.zone,st(q,'판단'));
function mustClear(q){
 if(!danger(q))return false;
 const need=lerp(TUNE.clear.settle,1-blend(q,'receive'));
 return field(-q.team).some(o=>!(o.fall>time||o.stun>time)&&reachTime(o,b)+val('반응속도',o)<need*2*(1-versus(q,'keep',o,'contain'))*wr(o)/wr(q))}
// 공을 죽여 발밑에 떨어뜨린다
function cushion(q){
 const k=.12+.3*(1-st(q,'터치'));b.vx=q.vx+(b.vx-q.vx)*k;b.vy=q.vy+(b.vy-q.vy)*k;b.vz=Math.min(0,b.vz*k);b.wx=b.wy=b.wz=0;b.knuckle=0;
 markContact(q);q.trapT=time+.4;q.liftCd=time+.5;last=q}
// 선 채로는 닿지 않는 뜬 공에 몸을 날린다. want: 사람이 D 로 시킨 슛
function tryDive(q,want){
 const D=AR.dive;
 if(holder||q.fly||q.z>0||q.wind||q.clinch||q.wr||q.diveCd>time||b.z<.35)return;
 const span=lerp(D.span,st(q,'가속도'))*hr(q)*(q.bal??1);
 // 공이 가장 높게 뜬 순간부터 노린다. 높을수록 쓸 수 있는 자세가 많다
 for(const T of[...D.times].sort((a,c)=>airAt(c).z-airAt(a).z)){
  const p=airAt(T);if(p.z<.2||p.z>D.high*hr(q))continue;
  const d=Math.hypot(p.x-q.x,p.y-q.y),need=d-batReach(q)*.6;
  if(need<=0||need>span||field(q.team).some(o=>dist(p,o)<batReach(o)*.8))continue;
  const kind=want?'shot':danger(q)?'clear':p.x*q.team>0&&shotValue(q,p)>lerp(AR.shotMin,st(q,'판단'))?'shot':field(-q.team).some(o=>dist(o,p)<D.contest)?'catch':null;
  if(!kind)return;
  q.diveCd=time+lerp(D.cd,st(q,'반응속도'));
  if(!want&&!trait(q,'몸 던지는 블로커')&&rnd()>val('적극성',q))return;
  const v=need/T,ux=(p.x-q.x)/d,uy=(p.y-q.y)/d;
  const A=kind==='shot'?pickAcro(q,p.z,T):TUNE.acro[0],botch=rnd()<botchChance(q,A);
  q.fly={kind,style:A,botch,t0:time,prev:Infinity,land:time+T+.08,vx:ux*v,vy:uy*v,ux,uy,done:false};q.h=Math.atan2(uy,ux);q.z=.01;q.vz=W.g*(T+.08)/2;
  q.stun=q.fly.land;q.cross=null;q.volley=0;q.hitPt=null;snd(170,.12,.3);return;
 }
}
function flyStep(q){
 const F=q.fly;
 if(q.fall>time){q.fly=null;return}
 if(time>=F.land){q.fly=null;q.z=0;
  // 깨끗하게 맞힌 동작은 균형이 좋으면 서서 내려앉는다. 무너지면 더 오래 눕는다
  if(!F.botch&&rnd()<F.style.land*st(q,'밸런스')){q.stun=time+.15;return}
  fall(q,F.ux,F.uy,AR.dive.down*(F.botch?1.7:1)*(1.3-.6*st(q,'밸런스')));return}
 q.vx=F.vx;q.vy=F.vy;
 if(F.done||holder)return;
 // 몸 가운데에서 공까지. 가장 가까워지는 순간에 맞혀 채가 공에 닿는다
 const k=(time-F.t0)/(F.land-F.t0),d=Math.hypot(b.x-q.x,b.y-q.y,b.z-q.z-(.7+F.style.lift*Math.sin(Math.PI*k))*hr(q));
 const near=d<(batReach(q)+lerp([.08,.3],st(q,'터치'))*hr(q))*(F.botch?.75:1),closest=d>F.prev||d<batReach(q)*.6;F.prev=d;
 if(!near||!closest)return;
 F.done=true;
 if(F.kind==='catch'){cushion(q);say('몸 날려 받기!');return}
 const C_=TUNE.clear,clear=F.kind==='clear';
 const A=F.style,clean=1-.35*Math.max(0,(st(q,'민첩')+st(q,'터치'))/2-A.diff);
 q.vs={kind:'dive',dive:true,V:{...TUNE.volley.dive,back:A.back,follow:A.follow,pow:A.pow*(F.botch?.75:1),err:A.err*(F.botch?1.8:clean),name:F.botch?'자세 무너짐!':A.name},t0:time-.05,hit:time,end:F.land,back:false,done:false,pass:false,
  to:clear&&{x:clip(q.x+q.team*lerp(C_.far,st(q,'긴패스')),W.L-1),y:(Math.sign(q.y)||1)*W.S*lerp(C_.wide,st(q,'판단'))}};
 markContact(q);q.volleyT=F.land;volleyHit(q);
 if(!clear&&last===q&&typeof noteKick==='function')noteKick(q,true);
}
function aerialStep(){
 for(const q of players){
  if(q.vs&&!q.vs.done){if(q.stun>time&&!q.fly||q.fall>time)q.vs.done=true;else if(time>=q.vs.hit)volleyHit(q)}
  if(q.fly){flyStep(q);continue}
  if(q.gk||q.stun>time||q.fall>time||q.liftCd>time)continue;
  if(b.ghost>time&&last!=q)continue;
  const human=q==ctl&&!spectating,near=volleyable(q)||Math.hypot(b.x-q.x,b.y-q.y)<batReach(q)+1&&(p=>p.z>AR.volleyZ[0]&&Math.hypot(p.x-q.x,p.y-q.y,p.z-1.3*hr(q))<batReach(q))(airAt(.12));
  const first=!human&&q.cross?.shoot&&q.cross.until>time&&last!==q&&last?.team===q.team&&b.x*q.team>0&&b.z<=AR.volleyZ[0]&&!(q.volleyT>time)&&dist(airAt(.12),q)<batReach(q)*.9;
  const trap=()=>{if(b.z>.7&&b.z<1.5&&b.vz<0&&volleyable(q)&&!(q.trapT>time)&&!(q.volleyT>time)){q.h=ang(q,b.x,b.y);cushion(q)}};
  if(human){
   if(q.volley>time){if(near)volley(q);else tryDive(q,true)}
   else trap()}
  else if(first)volley(q);
  else if(!near){if(!(b.ghost>time))tryDive(q)}
  else if(mustClear(q))volley(q,true);
  // 공중볼: 상황을 보고 슛·내주기·받기를 고른다
  else if(b.vz<2){const c=airChoice(q);if(c==='trap')trap();else volley(q,c==='shot'?undefined:c)}
 }
}
{
 function botCross(q){
   // 상대가 공을 끊었으면 침투를 멈추고 수비로 돌아온다
   if(q.cross&&time>=q.cross.from&&(holder?holder.team!==q.team:last&&last.team!==q.team))q.cross=null;
  if(q.cross?.until>time&&holder!=q)q.to=[q.cross.x,q.cross.y];
  else if(holder==q&&wideZone(q)&&!(q.liftCd>time)&&field(q.team).some(o=>o!=q&&o.x*q.team>W.L*.45&&Math.abs(o.y)<W.S*.4)){q.liftCd=time+2;crossBall(q,rnd()<st(q,'커브')*.5?'QA':'A')}}
 const act0=act;act=(k,z,q)=>{
  if((k=='a'||k=='aa')&&!paused&&wideZone(ctl)&&owner()?.team!==-1)return crossBall(ctl,z||keys.z?'ZA':q||keys.q?'QA':k=='aa'?'AA':'A',power??.5);
  return act0(k=='aa'?'a':k,z,q)};
 const down=onkeydown;onkeydown=e=>{const k=code(e);
  if(!paused&&!spectating&&!e.repeat){
   if(k=='r'){keys[k]=1;return liftBall(ctl)}
   // 지금 떠 있거나 곧 몸이 닿는 곳으로 떠올 공이면 발리·다이빙으로 예약한다
   const coming=!holder&&[.1,.2,.3,.45].some(T=>{const p=airAt(T);return p.z>AR.volleyZ[0]&&p.z<AR.dive.high*hr(ctl)&&Math.hypot(p.x-ctl.x,p.y-ctl.y)<batReach(ctl)+lerp(AR.dive.span,st(ctl,'가속도'))*hr(ctl)});
   if(k=='d'&&(coming||b.z>AR.volleyZ[0]&&dist(ctl,b)<8)){keys[k]=1;ctl.volley=time+AR.queue;return}}
  down(e)};
 function poseAim(q,P0){const P=P0,s=q.hd;
     const S=q.vs&&time<q.vs.end&&q.volleyT>time?q.vs:null;let swingAim=null;
   // 날아가는 동안: 채를 뒤로 감았다가 공 쪽으로 휘두른다
   if(q.fly&&!q.fly.done){const F=q.fly,A=F.style,h=hr(q),c=Math.cos(q.h),n=Math.sin(q.h),dx=b.x-q.x,dy=b.y-q.y,k=Math.min(1,(time-F.t0)/(F.land-F.t0)*1.5)**3,
     from=[A.back[0],A.back[1]*s,A.back[2]],to=[(dx*c+dy*n)/h,(-dx*n+dy*c)/girth(q),(b.z-(q.z??0))/h];
    swingAim=from.map((a,i)=>a+(to[i]-a)*k)}
   else if(S){const V=S.V??TUNE.volley[S.kind],h=hr(q),m=S.back?-s:s,c=Math.cos(q.h),n=Math.sin(q.h),p=q.hitPt;
    const A=[V.back[0],V.back[1]*m,V.back[2]],B=[(p.x*c+p.y*n)/h,(-p.x*n+p.y*c)/girth(q),(p.z-(q.z??0))/h],C_=[V.follow[0],V.follow[1]*m,V.follow[2]];
    const before=time<S.hit,k=before?((time-S.t0)/(S.hit-S.t0))**3:Math.min(1,(time-S.hit)/.12),F=before?A:B,T=before?B:C_;
    swingAim=F.map((a,i)=>a+(T[i]-a)*k);
    const w=before?1-k:-k; // 감았다가 풀며 어깨와 상체가 돌아간다
    P['sh'+s][0]-=.18*w;P['sh'+(-s)][0]+=.14*w;P.chest[0]+=V.lean*(before?k*.6:1);P.head[0]+=V.lean*.5}
// 클로를 찬 팔: 어깨에서 클로 끝이 갈 곳을 향해 곧게 겨눈다
  if(!(q.fall>time)&&!(q.slide>time)){
   const c=Math.cos(q.h),n=Math.sin(q.h),sh=P['sh'+s],hs=hr(q);
   let aim=null,blade=0;
   const hit=(q.volleyT>time||q.trapT>time)&&q.hitPt;
   if(swingAim){aim=swingAim;blade=batOf(q).len}
    else if(hit){aim=[(hit.x*c+hit.y*n)/hs,(-hit.x*n+hit.y*c)/girth(q),(hit.z-(q.z??0))/hs];blade=batOf(q).len}
   else if(q.kickAt>time)aim=[.9,s*.2,1.2];
   else if(q==holder&&!q.wind&&!q.dash){
    // 터치 순간에는 손목을 튕겨 공을 밀고, 그 사이에는 살짝 뒤로 거둔다
    const k=(time-(q.tapT??-1))/.16,ready=q.dr?Math.min(1,(time-q.dr.t0)/q.dr.beat)**3:0,flick=Math.max(ready,k>=0&&k<1?1-k*k:0),dx=b.x-q.x,dy=b.y-q.y;
    // 칠 때만 채가 공까지 가고, 평소에는 다음에 칠 쪽에 떠 있는다
    const side=q.dr?.side??0,rest=[.7,Math.sin(side)*.7,.28],ball=[dx*c+dy*n,-dx*n+dy*c,(b.z+.05)/hs];
    aim=rest.map((a,i)=>a+(ball[i]-a)*flick);P.chest[0]+=flick*.06;P.head[0]+=flick*.08}
   if(aim){const v=aim.map((a,i)=>a-sh[i]),l=Math.hypot(...v)||1,u=v.map(a=>a/l),r=Math.max(.2,Math.min(.68,l-blade));
    P['ha'+s]=sh.map((a,i)=>a+u[i]*r);P['el'+s]=sh.map((a,i)=>a+u[i]*r*.5-(i==2&&!hit?.06:0))}
  }
  return P}}
;
// ===== statfx =====
// 상황별 능력치 영향. 마지막에 불러옵니다. 숫자는 여기서 조정
TUNE.fx={
 near:2.6,            // 압박으로 치는 거리
 press:1.4,           // 압박 속 오차 (밸런스가 줄여 줌)
 hurry:1.1,           // 달리면서 찰 때 (터치)
 twist:1.0,           // 몸을 틀어 찰 때 (민첩)
 tired:.8,            // 지쳤을 때
 angle:.05,           // 슛·패스 추가 각도 오차(라디안)
 trap:{from:[7,9],     // 터치: 이보다 빠르게 오는 공은 완충해서 받는다
   keep:[.4,.05],        // 받기: 완충 뒤에 남는 속도
   dur:[.2,.11],         // 받기: 완충 시간(초)
   depth:[.85,.5],       // 받기: 공을 따라 물러나는 최대 거리 (키 비례)
   slack:[.1,.24],       // 터치: 받을 때 채 여유 거리 (키 비례)
   side:.15,             // 받기가 낮을수록 옆으로 튄다
   hot:[18,32]},         // 받기: 이보다 센 공은 채에서 튕겨 나간다 (m/s)
 air:{range:1.7,lose:.36}
};
const FX=TUNE.fx;
const heat=q=>Math.min(1,field(-q.team).reduce((s,o)=>s+Math.max(0,1-dist(o,q)/FX.near),0));
// 상황이 나쁠수록 커지는 오차 배수. a: 차려는 방향
function hardness(q,a){
 const run=Math.min(1,speedOf(q)/val('속도',q)),twist=Math.abs(wrap(a-q.h))/Math.PI;
 return 1+heat(q)*FX.press*(1.15-st(q,'밸런스'))+run*FX.hurry*(1.15-st(q,'터치'))+twist*FX.twist*(1.15-st(q,'민첩'))+(1-(q.sta??1))*FX.tired;
}
// 슛·패스: 타격 직후 상황 오차를 더한다
{function spreadHit(q,face){
 
 if(last!==q||trail.length)return;
 const sp=Math.hypot(b.vx,b.vy);if(sp<.5)return;
 const a0=Math.atan2(b.vy,b.vx),h=q.h;q.h=face;
 const bad=hardness(q,a0)-1;q.h=h;
 const a=a0+(rnd()-.5)*2*FX.angle*bad,v=sp*(1-bad*.04*rnd());
 b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;
}}
// 첫 터치
let touched=null;
function trapStep(){
 const q=holder,S=FX.trap;
 if(touched&&touched!==q)touched.catching=null;
 if(q&&q!==touched&&!q.gk&&!(q.swing>0)){
  const rel=Math.hypot(b.vx-q.vx,b.vy-q.vy);
  if(rel>lerp(S.from,st(q,'터치'))&&b.z<1)q.catching={t0:null};
 }
 touched=q;
 const c=q?.catching;if(!c)return;
 const T=st(q,'터치'),t=blend(q,'receive'),rx=b.vx-q.vx,ry=b.vy-q.vy,v=Math.hypot(rx,ry),off=(W.r+lerp(TUNE.stick.head,T))*lerp(TUNE.drib.seat,T);
 // 휘두르거나 넘어지거나 남이 건드리면 취소. 채에 닿기 전에 느려지면 드리블로 넘긴다
 if(q.swing>0||q.fall>time||q.stun>time||q.touch>time+W.dt*3||(c.t0==null?v<=lerp(S.from,T):last!==q)){q.catching=null;return}
 q.touch=Math.max(q.touch??0,time+W.dt*2);
 if(c.t0==null){ // 공이 오는 길목에 채를 대고 기다린다
  const ux=rx/v,uy=ry/v,s=Math.max(0,Math.min(reach(q),(q.x-b.x)*ux+(q.y-b.y)*uy))+off;
  if(!moveBlade(q,b.x+ux*s,b.y+uy*s,lerp(S.slack,T)*hr(q)))return;
  c.over=Math.max(0,v/lerp(S.hot,t)-1);
  c.keep=Math.min(.9,lerp(S.keep,t)*(1+heat(q)*(1-blend(q,'composure')))*(1+c.over*3)/Math.sqrt(girth(q)));
  c.dur=Math.min(lerp(S.dur,t)*girth(q),lerp(S.depth,t)*hr(q)*Math.log(1/c.keep)/(v*(1-c.keep)));
  c.t0=time;c.ux=ux;c.uy=uy;c.rel=v;last=q;q.dr=null;markContact(q);q.trapT=time+c.dur*2;
  if(q==ctl&&!spectating)snd(200,.07,Math.min(.3,v*.02));
  return;
 }
 const f=c.keep**(W.dt/c.dur); // 여러 순간에 나눠 힘을 죽이고, 채는 공과 함께 물러난다
 b.vx=q.vx+rx*f;b.vy=q.vy+ry*f;if(b.vz>0)b.vz*=f;b.wz=0;b.knuckle=0;
 moveBlade(q,b.x+c.ux*off,b.y+c.uy*off);
 if(time-c.t0>=c.dur){
  const side=(rnd()-.5)*c.rel*c.keep*S.side*(1-t)*(1+c.over*4);b.vx-=c.uy*side;b.vy+=c.ux*side;
  q.catching=null}
}
// 공중볼 경합: 몸무게, 키, 몸싸움, 가속도(점프)
const airPower=q=>mass(q)*hr(q)**3*(.4+st(q,'몸싸움'))*(.7+.6*st(q,'가속도'))*(.6+.4*(q.bal??1));
function airDuel(q){
 const o=field(-q.team).filter(o=>!(o.fall>time)&&dist(o,q)<FX.air.range).sort((a,c)=>airPower(c)-airPower(a))[0];
 if(!o)return 1;
 const r=airPower(q)/(airPower(q)+airPower(o)),l=dist(q,o)||1,nx=(o.x-q.x)/l,ny=(o.y-q.y)/l;
 o.z||=.01;o.vz=2.4;
 if(r<FX.air.lose){knock(q,-nx,-ny,.4);q.stun=time+.4;b.vx=nx*-4+(rnd()-.5)*5;b.vy=ny*-4+(rnd()-.5)*5;b.vz=3;last=o;burst(b.x,b.y,b.z,'',.6);return 0}
 knock(o,nx,ny,(r-FX.air.lose)*.8);return 1+(1-r)*2.5;
}
;
// ===== hd-match =====
// 경기 화면도 선수 화면과 같은 디테일(둥근 팔다리, 얼굴, 장비 장식)로 그리고, 머리 위에 이름을 띄운다.
// 관절 위치(rig.js)를 따라가므로 모든 동작이 그대로 움직인다. 마지막에 불러옵니다
;
// ===== bat =====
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
function clearBats(t){for(const q of players)q.batPid=null;}
function burdenStep(dt){
 for(const q of players){const b_=burden(q);if(b_>0&&Math.hypot(q.vx,q.vy)>val('속도',q)*.6)q.sta=Math.max(0,(q.sta??1)-b_*dt*.02*(1-st(q,'지구력')*.5))}}
// 스윙 시간: 무거울수록 오래 걸린다
const slow=q=>{if(q.wind&&!q.wind.bat){q.wind.bat=true;q.wind.dur*=Math.max(.6,1+burden(q))}};
function slowSwing(q,to,name){slow(q)}
const batUser=shot;shot=(...a)=>{batUser(...a);slow(ctl)};
// 타격: 길면 강하지만 흔들리고, 넓으면 덜 빗나간다
function batHit(q,d,o){
 
 if(last!==q||trail.length)return;
 const r=ratio(q),sp=Math.hypot(b.vx,b.vy);let a=Math.atan2(b.vy,b.vx),k=r.power;
 // 기본 타격식의 길이 보정은 상쇄하고 위의 힘 계산을 적용
 if(!o?.v){const f=L=>(W.arm+L)/(1+W.inertia*L*L);k*=f(B0.len)/f(d.len)}
 if(o)a=o.a+wrap(a-o.a)*Math.sqrt(r.len/r.wide);
 b.vx=Math.cos(a)*sp*k;b.vy=Math.sin(a)*sp*k}
// 짧은 채로 공을 몰면 낮은 자세라 충돌에 약하다
const batJolt=jolt;jolt=(q,o,nx,ny,force)=>batJolt(q,o,nx,ny,force*(o==holder?Math.max(.8,ratio(o).len**-.6):1)*ratio(q).mass**.25);
function poseLow(q,P0){const P=P0,low=q==holder?Math.max(0,1-ratio(q).len):0;
 if(low){P.hip[2]-=low*.4;P.chest[2]-=low*.55;P.head[2]-=low*.65;P.chest[0]+=low*.5;P.head[0]+=low*.7}return P}
// 감독 모드: 스쿼드 화면에서 선수별 장착
function squadBats(){
 const c=card('채 장착',Object.entries(BATS).map(([n,d])=>`<p><b>${n}</b> ${d.desc}</p>`).join(''));
 for(const q of squad(C.my))dropdown(c,`${esc(q.name)} · ${q.tend}`,Object.keys(BATS).map(n=>[n,n+(n===pickBat(q)?' (추천)':'')]),BATS[q.claw]?q.claw:pickBat(q),v=>{q.claw=v;save()})}
;
// ===== controls =====
// 직접 플레이: 공 밀착, Shift 바디체크·돌진, 모바일 컨트롤러. bat.js 다음에 불러옵니다
// ── 2) Shift: 짧게 누르면 돌진, 꾹 누르면 게이지를 모아 바디태클 (V, G는 사용 안 함)
{const down=onkeydown,up=onkeyup,G={code:'KeyG',preventDefault(){}};
 onkeydown=e=>{const k=code(e);if(k==='v'||k==='g')return;if(k.startsWith('shift'))return down({...G,repeat:e.repeat});down(e)};
 onkeyup=e=>{const k=code(e);if(k==='v'||k==='g')return;if(!k.startsWith('shift'))return up(e);
  if(ctl.chg!=null&&gaugeOf(ctl)<.25){ctl.chg=null;launch(ctl,'dash')}else up(G)}}
$('panel').insertAdjacentHTML('afterbegin','<p>Shift 짧게: 돌진 · Shift 꾹: 바디태클</p>');
// ── 3) 모바일 컨트롤러
const touchDevice=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const mc=document.createElement('div');mc.id='mc';mc.hidden=true;
mc.innerHTML='<div class="zone"><div class="base"><i></i></div></div>';document.body.append(mc);
const zone=mc.firstChild,base=zone.firstChild,knob=base.firstChild;
const key=(k,down)=>(down?onkeydown:onkeyup)({code:k==='space'?'Space':k==='shift'?'ShiftLeft':'Key'+k.toUpperCase(),repeat:false,preventDefault(){}});
let joy=null;
const steer=(x,y)=>{stick={x,y};const m=Math.hypot(x,y);keys.e=m>.95?1:0;keys.arrowup=y>.6?1:0;keys.arrowdown=y<-.6?1:0;
 knob.style.translate=`${x*40}px ${-y*40}px`;base.classList.toggle('sprint',m>.95)};
const drop=()=>{joy=null;steer(0,0);base.style.left=base.style.top=''};
zone.onpointerdown=e=>{if(joy)return;joy={id:e.pointerId,x:e.clientX,y:e.clientY};zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();base.style.left=e.clientX-r.left+'px';base.style.top=e.clientY-r.top+'px'};
zone.onpointermove=e=>{if(joy?.id!==e.pointerId)return;let x=(e.clientX-joy.x)/48,y=(joy.y-e.clientY)/48;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}steer(x,y)};
zone.onpointerup=zone.onpointercancel=e=>{if(joy?.id===e.pointerId)drop()};
// [키, 공격 이름, 수비 이름, 위치 클래스]
const BTNS=[['d','슛','태클','main'],['s','패스','전환','a'],['c','기술','게다리','b_'],['shift','돌진','돌진','c_']];
let skillDir='';
const moveCross=document.createElement('div');moveCross.className='cross';moveCross.hidden=true;mc.append(moveCross);
// 화면에서 그은 벡터를 경기장 바닥 벡터로 (누른 순간의 카메라 기준)
function ground(){const at=(x,y)=>scr(cam([x,y,0])),o=at(b.x,b.y),X=at(b.x+1,b.y),Y=at(b.x,b.y+1),ax=X[0]-o[0],ay=X[1]-o[1],bx=Y[0]-o[0],by=Y[1]-o[1],det=ax*by-bx*ay||1;
 return(x,y)=>[(x*by-bx*y)/det,(ax*y-x*ay)/det]}
// 긋기 해석: 끝점 방향·길이=세기, 직선에서 벗어난 정도=커브
function readSwipe(g_,n){const S=TUNE.swipe,path=g_.path,[x,y]=path[path.length-1],len=Math.hypot(x,y),sw=charge.sw;
 if(len<S.min){sw.a=null;sw.pow=S.tap;n.dataset.mod=g_.far?'✕ 취소':sw.loft?'▲ 띄움':'';return}
 g_.far=true;let dev=0;for(const[px,py]of path){const k=(x*py-y*px)/len;if(Math.abs(k)>Math.abs(dev))dev=k}
 const c=g_.to(x,y),m=g_.to(-y/len*dev,x/len*dev),turn=Math.sign(c[0]*m[1]-c[1]*m[0]),amt=unit01((Math.abs(dev)/len-S.bend)/(S.full-S.bend));
 sw.pow=unit01((len-S.min)/(S.max-S.min));sw.chord=Math.atan2(c[1],c[0]);sw.a=sw.chord+turn*amt*S.open;sw.side=-turn*amt*S.side;
 n.dataset.mod=(sw.loft?'▲ ':'')+(amt?'커브':'직선')}
function showCross(n){const r=n.getBoundingClientRect(),set=ctl.moveSet??TUNE.slots;moveCross.style.left=r.left+r.width/2+'px';moveCross.style.top=r.top+r.height/2+'px';
 moveCross.replaceChildren(...['↑','↓','←','→'].map(d=>{const e=document.createElement('span');e.dataset.d=d;e.textContent=set[d];return e}));moveCross.hidden=false}
function touchDefend(k,a){if(ctl.stun>time||ctl.fall>time)return;ctl.h=a;key(k,true);key(k,false)}
// 긋기 궤적: 손가락이 지나간 자리를 꼬리로 그리고, 지나간 점부터 사라진다
const ink=document.createElement('canvas'),inkG=ink.getContext('2d'),strokes=new Set();mc.append(ink);
function startStroke(x,y){if(!strokes.size){const d=devicePixelRatio||1;ink.width=innerWidth*d;ink.height=innerHeight*d;inkG.setTransform(d,0,0,d,0,0);requestAnimationFrame(drawStrokes)}
 const s_=[[x,y,performance.now()]];strokes.add(s_);return s_}
function drawStrokes(){const now=performance.now();inkG.clearRect(0,0,innerWidth,innerHeight);inkG.lineCap='round';
 for(const s_ of strokes){const head=s_.at(-1);if(!s_.live&&now-head[2]>TUNE.swipe.fade){strokes.delete(s_);continue}
  for(let i=1;i<s_.length;i++){const[x,y,t]=s_[i],a=1-(now-t)/TUNE.swipe.fade;if(a<=0)continue;
   for(const[w,c]of[[22,'255,177,0,'+a*.35],[9,'255,255,255,'+a]]){inkG.lineWidth=w*(.3+.7*a);inkG.strokeStyle=`rgba(${c})`;inkG.beginPath();inkG.moveTo(s_[i-1][0],s_[i-1][1]);inkG.lineTo(x,y);inkG.stroke()}}
  if(s_.live){inkG.fillStyle='#fff';inkG.beginPath();inkG.arc(head[0],head[1],11,0,7);inkG.fill()}}
 if(strokes.size)requestAnimationFrame(drawStrokes)}
// 긋기 결과로 패스 종류 결정: 길면 롱패스, 긋는 쪽에 동료가 있으면 패스, 빈 곳이면 스루
function passKind(sw){if(sw?.a==null)return's';if(sw.pow>=TUNE.swipe.longPow)return'a';
 return field(ctl.team).some(o=>o!==ctl&&Math.abs(wrap(ang(b,o.x,o.y)-sw.chord))<TUNE.swipe.mate)?'s':'w'}
const PASS_NAME={s:'패스',w:'스루',a:'롱패스'};
const tap=k=>{key(k,true);key(k,false)};
const btns=BTNS.map(([k,,,cls])=>{const n=document.createElement('button');n.className=cls;mc.append(n);let x0,y0,held=false,g_=null,timer,off,ln=null,def=false,done=false,t0,to,len=0,dir=0;n.dataset.k=k;
 const toBall=()=>ang(ctl,b.x,b.y);
 const defend=(key_,a,label)=>{done=true;n.dataset.mod=label;buzz();touchDefend(key_,a)};
 const end=cancel=>{if(!held)return;held=false;clearTimeout(timer);if(ln){ln.live=false;ln=null}n.classList.remove('on');n.dataset.mod='';
  if(k==='shift')return key(k,false);
  if(k==='c'){moveCross.hidden=true;
   if(def){if(done)key('b',false);else off=setTimeout(()=>key('c',false),cancel?0:TUNE.swipe.stance)} // 톡: 잠깐 게다리 자세 유지
   else if(!cancel&&!done)tap(skillDir?'f':'c');
   skillDir='';return}
  if(def){if(k==='d')keys.d=0;if(cancel||done)return;
   if(len>=TUNE.swipe.min)return defend(k==='d'?'d':'space',dir,'');
   if(k==='d'){if(performance.now()-t0<TUNE.swipe.press)defend('d',toBall(),'')}
   else if(typeof live!='undefined'&&live&&C?.mode==='career')defend('space',toBall(),'');else tap('s');
   return}
  if(g_&&charge?.key===k){if(cancel||g_.far&&charge.sw.a==null)charge=null;else if(k==='s')charge.k=passKind(charge.sw)} // 버튼으로 되돌아오면 취소
  g_=null;key(k,false)};
 n.onpointerdown=e=>{e.preventDefault();n.setPointerCapture(e.pointerId);x0=e.clientX;y0=e.clientY;held=true;g_=null;done=false;len=0;t0=performance.now();def=owner()?.team<0;n.classList.add('on');buzz();
  if(k==='shift')return key(k,true);
  ln=startStroke(x0,y0);ln.live=true;
  if(k==='c'){skillDir='';
   if(def){clearTimeout(off);key('c',true);timer=setTimeout(()=>{done=true;key('c',false);key('b',true);n.dataset.mod='블록';buzz()},TUNE.swipe.hold)}
   else{showCross(n);timer=setTimeout(()=>{if(skillDir)return;done=true;moveCross.hidden=true;tap('r');n.dataset.mod='▲ 띄우기';buzz()},TUNE.swipe.hold)}
   return}
  // 수비: 태클은 누르고 있으면 압박, 전환은 꾹 누르면 강태클
  if(def){to=ground();if(k==='d')keys.d=1;else timer=setTimeout(()=>{if(len<TUNE.swipe.min)defend('space',toBall(),'강태클')},TUNE.swipe.hold);return}
  key(k,true);
  if(charge?.key===k){charge.sw={pow:TUNE.swipe.tap,loft:false,a:null};g_={path:[[0,0]],to:ground(),far:false};
   timer=setTimeout(()=>{if(g_&&charge?.key===k&&!g_.far&&Math.hypot(...g_.path.at(-1))<TUNE.swipe.min){charge.sw.loft=true;n.dataset.mod='▲ 띄움';buzz()}},TUNE.swipe.hold)}};
 n.onpointermove=e=>{if(!held)return;const dx=e.clientX-x0,dy=e.clientY-y0;
  ln?.push([e.clientX,e.clientY,performance.now()]);
  if(k==='shift'||done)return;len=Math.hypot(dx,dy);
  if(k==='c'){if(def)return;skillDir=len<TUNE.swipe.min?'':Math.abs(dx)>=Math.abs(dy)?dx>0?'→':'←':dy<0?'↑':'↓';for(const s of moveCross.children)s.classList.toggle('on',s.dataset.d===skillDir);return}
  if(def){if(len<TUNE.swipe.min)return;const[wx,wy]=to(dx,dy);dir=Math.atan2(wy,wx);if(k==='d'){keys.d=0;if(len>=TUNE.swipe.slide)defend('a',dir,'슬라이딩')}return}
  if(g_&&charge?.key===k){g_.path.push([dx,dy]);readSwipe(g_,n);if(k==='s'&&charge.sw.a!=null)n.dataset.mod=(charge.sw.loft?'▲ ':'')+PASS_NAME[passKind(charge.sw)]}};
 n.onpointerup=()=>end(false);n.onpointercancel=()=>end(true);
 return n});
setInterval(()=>{const show=touchDevice&&!pad.hidden&&!paused&&!spectating;
 if(touchDevice&&!pad.hidden)pad.style.display='none';
 if(mc.hidden===show){mc.hidden=!show;if(!show){drop();for(const n of btns)n.onpointercancel()}}
 if(!show)return;const o=owner(),def=o&&o.team<0;
 BTNS.forEach(([k,a,d],i)=>{const career=typeof live!='undefined'&&live&&C?.mode==='career',t=k==='s'&&career?def?'강태클':o&&o!==ctl?'패스 요청':a:def?d:a,n=btns[i];if(n.textContent!==t)n.textContent=t;n.hidden=t==='—';
  // 게이지 링
  const v=k==='shift'?(ctl.chg!=null?gaugeOf(ctl):0):charge?.key===k?gauge():0;n.style.setProperty('--v',v*360+'deg');n.classList.toggle('over',v>.85)})},50);
;
// ===== contest =====
// 몸싸움 공용 판정. 새 기술은 규칙(rule)만 적으면 발동 조건, 체력, 판정이 그대로 적용된다. moves.js 앞에 불러옵니다
// rule: { need:'run'|'clinch', range, cost, cd, diff(높을수록 어려움), w:{요소:가중치} }
const clamp1=v=>Math.max(-1,Math.min(1,v));
const toward=(a,d)=>{const l=dist(a,d)||1;return((a.vx+(a.kx??0))*(d.x-a.x)+(a.vy+(a.ky??0))*(d.y-a.y))/l};
const nearCount=(team,x,skip)=>field(team).filter(o=>o!==skip&&!(o.fall>time)&&dist(o,x)<2).length;
// 요소: 공격 쪽이 유리하면 +, 불리하면 -. 요소를 추가하면 모든 기술에 반영된다
const FACTORS={
 힘:(a,d)=>(st(a,'몸싸움')-st(d,'몸싸움'))*2,
 체중:(a,d)=>Math.log(mass(a)/mass(d))*3,
 키:(a,d)=>(hr(a)-hr(d))*6,
 균형:(a,d)=>(a.bal??1)-(d.bal??1)+st(a,'밸런스')-st(d,'밸런스'),
 체력:(a,d)=>((a.sta??1)-(d.sta??1))*1.5,
 기세:(a,d)=>(toward(a,d)-toward(d,a))/8,
 // 뒤를 잡으면 유리, 정면은 불리
 위치:(a,d)=>-Math.cos(wrap(ang(d,a.x,a.y)-d.h))*.6,
 대비:(a,d)=>bracing(d)?-1:d.stun>time||d.wind||d.chg!=null?.7:0,
 읽기:(a,d)=>st(a,'판단')-st(d,'반응속도'),
 수적:(a,d)=>(nearCount(a.team,d,a)-nearCount(d.team,d,d))*.4
};
// 발동할 수 없는 이유. 가능하면 null
function blocked(a,d,r){
 if(a.wr||a.gk||a.stun>time||a.fall>time)return'지금은 움직일 수 없습니다';
 if(a.wrCd>time)return'숨을 고르는 중';
 if((a.sta??1)<r.cost+.1)return'체력 부족';
 if(!d||d.wr||d.gk||d.fall>time||dist(a,d)>r.range)return'상대가 너무 멉니다';
 if(r.need==='run'&&(toward(a,d)<val('속도',a)*.55||Math.abs(wrap(ang(a,d.x,d.y)-a.h))>.7))return'상대를 향해 달려가며 써야 합니다';
 if(r.need==='clinch'&&!(dist(a,d)<1||(dist(a,d)<1.4&&(a.jostle>time||d.jostle>time))))return'붙어서 경합할 때 써야 합니다';
 return null}
// 결과: success 성공, clash 뒤엉킴, resist 버팀(취소), counter 되치기. 아무리 불리해도 확률은 남는다
function contest(a,d,r){
 const parts=Object.entries(FACTORS).map(([n,f])=>[n,clamp1(f(a,d))*(r.w?.[n]??1)*.35]);
 const score=parts.reduce((s,[,v])=>s+v,0)-(r.diff??0),p=Math.max(.08,Math.min(.9,1/(1+Math.exp(-2.2*score))));
 const weak=parts.sort((x,y)=>x[1]-y[1])[0][0],roll=rnd();
 const result=roll<p?'success':roll<p+(1-p)*.3?'clash':p<.4&&rnd()<st(d,'밸런스')*.6?'counter':'resist';
 return{result,p,weak}}
;
// ===== moves =====
// 개인기(드리블·레슬링), 전용 동작, F+방향 설정. controls.js 다음에 불러옵니다
TUNE.moves.push(
 {name:'스텝 오버',g:1,side:1,ball:[0,1.2,0],body:[.8,2],feint:.3},
 {name:'시저스',g:2,side:1,ball:[-.3,2,0],body:[1.1,2.8],feint:.5},
 {name:'라 크로케타',g:3,side:1,ball:[1.57,5,0],body:[1.3,3.5],feint:.35},
 {name:'크루이프 턴',g:3,side:1,ball:[2.7,4,0],body:[2.4,2.5],feint:.5},
 {name:'팬텀 드리블',g:4,side:1,ball:[.7,4.5,0],body:[.6,4],feint:.45,then:[.14,-.7,7]},
 {name:'사포',g:4,ball:[0,4.5,5.2],body:[0,3.5],feint:.5},
 {name:'360 드래그',g:5,side:1,ball:[2.6,3,0],body:[.5,3],feint:.55,spin:.5,then:[.3,0,6]},
 {name:'리버스 엘라스티코',g:5,side:1,ball:[1,3.5,0],body:[-1,1.5],feint:.65,then:[.16,-1.3,6]});
// 레슬링: 키프레임 [진행, 앞 거리(상대와의 처음 거리 d 기준), 높이, 앞으로 숙인 각도]
const WRESTLE={
 클로스라인:{g:2,range:2.6,dur:.9,hit:.4,a:d=>[[0,0,0,0],[.4,d-.3,0,.2],[1,d+1.2,0,0]],v:d=>[[0,d,0,0],[.4,d,0,0],[.6,d+.4,.8,-1.2],[1,d+.7,0,-1.57]]},
 스피어:{g:3,range:3.5,dur:1,hit:.45,a:d=>[[0,0,0,0],[.2,-.2,0,.6],[.45,d-.3,.35,1.5],[1,d+.8,0,1.5]],v:d=>[[0,d,0,0],[.45,d,0,0],[.65,d+1,.6,-.9],[1,d+1.7,0,-1.57]]},
 수플렉스:{g:3,range:1.7,dur:1.3,hit:.75,a:d=>[[0,0,0,0],[.25,0,0,.35],[.55,0,0,-.6],[.75,0,0,-1.3],[1,0,0,0]],v:d=>[[0,.7,0,0],[.25,.4,.1,.2],[.55,0,1.6,3.14],[.75,-1,0,4.71],[1,-1.1,0,4.71]]},
 RKO:{g:4,range:2,dur:1.1,hit:.65,a:d=>[[0,0,0,0],[.35,.3,1,-.4],[.65,.2,0,-1.45],[.85,.2,0,-1.45],[1,.2,0,0]],v:d=>[[0,.7,0,0],[.35,.6,0,.2],[.65,.8,0,1.57],[1,.8,0,1.57]]},
 초크슬램:{g:5,range:1.7,dur:1.3,hit:.75,a:d=>[[0,0,0,0],[.55,0,0,-.2],[.75,0,0,.7],[1,0,0,0]],v:d=>[[0,.8,0,0],[.2,.7,.1,0],[.55,.6,1.4,-.3],[.75,.9,0,-1.57],[1,.9,0,-1.57]]}};
const MOVE_DESC={'옆으로 빼기':'수비를 피해 옆으로','바디 페인트':'몸을 크게 기울여 속이기','뒤로 당기기':'압박을 피해 뒤로','마르세유 턴':'팔 벌려 한 바퀴','띄워 넘기기':'점프하며 공 넘기기','엘라스티코':'클로를 휘둘러 꺾기','스텝 오버':'헛다리','시저스':'연속 헛다리','라 크로케타':'좌우로 빠르게','크루이프 턴':'차는 척 뒤로','팬텀 드리블':'두 번 터치 급가속','사포':'머리 위로 넘기기','360 드래그':'끌고 돌기','리버스 엘라스티코':'반대로 꺾기',
 클로스라인:'[달리며] 팔로 걸어 넘기기',스피어:'[달리며] 허리 들이받기',수플렉스:'[붙어서] 뒤로 넘겨 꽂기',RKO:'[붙어서] 목 잡고 내리꽂기',초크슬램:'[붙어서] 들어올려 찍기'};
TUNE.slots={'↑':'옆으로 빼기','↓':'뒤로 당기기','←':'바디 페인트','→':'스텝 오버'};
const SLOT_NAME={'↑':'위 ↑','↓':'아래 ↓','→':'앞 →','←':'뒤 ←'};
const gradeOfMove=n=>WRESTLE[n]?.g??TUNE.moves.find(m=>m.name===n)?.g??9;
const smOf=q=>q.sm??Math.max(1,Math.min(5,Math.round((((q.stat.터치??70)+(q.stat.민첩??70))/2-70)/8)+3));
const moveBanner=t=>{const d=el(`<div style="position:fixed;z-index:6;left:50%;top:22%;translate:-50%;pointer-events:none;font:40px 'Do Hyeon',sans-serif;color:#ffd400;white-space:nowrap;text-shadow:0 0 12px #000,3px 3px 0 #e5383b">${t}</div>`);document.body.append(d);d.animate([{scale:2,opacity:0},{scale:1,opacity:1,offset:.2},{opacity:1,offset:.75},{opacity:0}],900).onfinish=()=>d.remove()};
const shout=(q,name)=>{fx.push({x:q.x,y:q.y,z:2.4,word:name,t:time,life:1},{x:q.x,y:q.y,z:.05,ring:1,t:time,life:.5});if(q===ctl||spectating||WRESTLE[name])moveBanner(name+'!')};
// 드리블 개인기: 성공하면 전용 동작 시작
const basePerform=perform;
perform=(q,m,side)=>{if(!basePerform(q,m,side))return false;q.anim={name:m.name,t0:time,s:m.side?side:q.hd};shout(q,m.name);return true};
// 레슬링 규칙: 판정은 contest.js 공용 모듈. 새 기술은 여기 규칙과 WRESTLE 동작만 추가
const RULES={
 클로스라인:{need:'run',range:2.6,cost:.22,cd:8,diff:0,w:{기세:2,키:1.5},back:1,power:.6},
 스피어:{need:'run',range:3.5,cost:.28,cd:9,diff:.1,w:{기세:2,체중:1.5,키:-.5},back:1,power:.9},
 수플렉스:{need:'clinch',range:1.4,cost:.32,cd:9,diff:.15,w:{힘:2,체중:2,균형:1.5,기세:.3},back:-1,power:.6},
 RKO:{need:'clinch',range:1.4,cost:.36,cd:11,diff:.25,w:{읽기:2,위치:1.5,힘:.5,체중:.3},back:1,power:.4},
 초크슬램:{need:'clinch',range:1.4,cost:.42,cd:13,diff:.35,w:{힘:2.5,체중:2,키:2},back:1,power:.5}};
for(const n in WRESTLE)WRESTLE[n].range=RULES[n].range;
const targetOf=(q,r)=>field(-q.team).filter(o=>!o.wr&&!(o.fall>time)&&dist(q,o)<r.range).sort((a,c)=>dist(q,a)-dist(q,c))[0];
function grapple(q,name){
 const M_=WRESTLE[name],r=RULES[name],o=targetOf(q,r),why=blocked(q,o,r);
 if(why){if(q===ctl&&!spectating)say(`${name}: ${why}`);return false}
 const c=contest(q,o,r),d=dist(q,o),h=ang(q,o.x,o.y),dx=Math.cos(h),dy=Math.sin(h),run=r.need==='run';
 q.wrCd=time+r.cd;q.sta=Math.max(0,(q.sta??1)-r.cost);q.h=h;
 if(c.result!=='success'){
  // 실패도 상황에 따라 다르게: 뒤엉켜 함께 넘어지거나, 버티거나, 되치기 당한다
  o.sta=Math.max(0,(o.sta??1)-r.cost*.3);
  if(c.result==='clash'){fall(q,dx,dy);fall(o,dx,dy);burst(o.x,o.y,1,'',.7)}
  else if(c.result==='counter'){knock(q,-dx,-dy,.6,true);fall(q,-dx,-dy);burst(q.x,q.y,1,'',.9)}
  else{if(run)fall(q,dx,dy);else{q.stun=time+.9;q.bal=Math.max(0,(q.bal??1)-.35)}burst(o.x,o.y,1,'',.4)}
  return true}
 shout(q,name);
 const w={name,t0:time,dur:M_.dur,hit:M_.hit,h,x:q.x,y:q.y,done:false,checked:run,p:c.p,
  power:r.power*(.7+.6*c.p)*(run?.7+Math.min(1,toward(q,o)/10):1)};
 q.wr={...w,o,key:M_.a(d),att:true};o.wr={...w,o:q,key:M_.v(d)};
 for(const p_ of[q,o]){p_.stun=time+M_.dur+.1;p_.dash=p_.wind=null;p_.chg=null;p_.kx=p_.ky=p_.vx=p_.vy=0}
 if(holder===o){b.vx=(rnd()-.5)*5;b.vy=(rnd()-.5)*5;b.vz=2.5;holder=carrier=null;last=q}
 return true}
// 기술 도중 중단: 둘 다 풀려난다
function breakGrapple(q){
 const o=q.wr.o;for(const p_ of[q,o]){p_.wr=null;p_.z=0;p_.rig=null;p_.stun=time+.4}
 burst(q.x,q.y,1,'',.5)}
const frame=(keys_,k)=>{let i=1;while(i<keys_.length-1&&keys_[i][0]<k)i++;const a=keys_[i-1],c=keys_[i],u=unit01((k-a[0])/(c[0]-a[0]||1));return a.map((v,j)=>v+(c[j]-v)*u)};
function wrestleStep(){
 for(const q of players){const w=q.wr;if(!w)continue;const k=(time-w.t0)/w.dur;
  // 제3자의 돌진·충돌에 맞으면 기술이 끊긴다
  if(k<w.hit&&(q.fall>time||Math.hypot(q.kx??0,q.ky??0)>1.5)){breakGrapple(q);continue}
  // 들어올리는 순간 한 번 더 버티기: 판정이 낮았고 상대 체력이 남았을수록 잘 빠져나간다
  if(w.att&&!w.checked&&k>w.hit*.4){w.checked=true;if(rnd()<(1-w.p)*(w.o.sta??1)*.4){breakGrapple(q);continue}}
  if(k>=1||time<w.t0){q.wr=null;q.z=0;q.rig=null;
   if(!w.att){const s=RULES[w.name].back,dx=Math.cos(w.h)*s,dy=Math.sin(w.h)*s;
    // 던져진 힘만큼 미끄러져 벽이나 다른 선수와 부딪힌다(arcade.js 충돌 처리)
    knock(q,dx,dy,w.power);fall(q,dx,dy);q.fall=q.stun=Math.max(q.fall??0,time+.6+w.power*.6)}
   continue}
  const[,f,z,pitch]=frame(w.key,k);q.x=w.x+Math.cos(w.h)*f;q.y=w.y+Math.sin(w.h)*f;inside(q,.4);
  q.z=z;q.vz=0;q.vx=q.vy=q.kx=q.ky=0;q.h=w.att?w.h:w.h+Math.PI;q.pitch=pitch;q.rig=null;
  if(w.att&&!w.done&&k>=w.hit){w.done=true;burst(w.o.x,w.o.y,.6,'',1);shake=12+w.power*10;w.o.sta=Math.max(0,(w.o.sta??1)-w.power*.15)}
 }
}
// 동작: 전신을 숙이고 젖히고, 팔다리를 기술마다 다르게
function poseMove(q,P0){
 const P=P0,w=q.wr,A_=q.anim;
 if(w){const k=(time-w.t0)/w.dur,arm=(s,v)=>{P['ha'+s]=v;P['el'+s]=v.map((x,i)=>(x+P['sh'+s][i])/2)};
  for(const s of[1,-1]){
   if(!w.att){arm(s,[.15,s*.75,1.45+.25*Math.sin(time*18+s)]);P['ft'+s]=[.15*s*Math.sin(time*14),s*.25,.1]}
   else if(w.name==='클로스라인')arm(s,s>0?[.15,.9,1.45]:[-.3,-.4,1]);
   else if(w.name==='스피어')arm(s,[.8,s*.4,1.1]);
   else if(w.name==='수플렉스')arm(s,k<.45?[.65,s*.2,1]:[.1,s*.25,2]);
   else if(w.name==='RKO')arm(s,[.55,s*.12,k<.65?1.75:1.35]);
   else arm(s,s>0?[.55,.1,k<.65?2:.7]:[.2,-.5,1.1])}
  const c=Math.cos(q.pitch),n=Math.sin(q.pitch),low=Math.min(1,Math.abs(n))*(Math.abs(q.pitch)>1?.6:0);
  for(const key in P){const[x,y,z]=P[key];if(!Array.isArray(P[key]))continue;P[key]=[x*c+(z-.9)*n,y,Math.max(.08-(q.z??0),.9-x*n+(z-.9)*c-low)]}
  return P}
 if(!A_||time-A_.t0>.65||time<A_.t0)return P;
 const k=(time-A_.t0)/.65,up=Math.sin(k*Math.PI),s=A_.s,N=A_.name;
 const lean=(x,y)=>{for(const key of['chest','head','sh1','sh-1']){P[key][0]+=x*up;P[key][1]+=y*up}};
 if(N==='스텝 오버'||N==='시저스'){const t=k*Math.PI*(N==='시저스'?6:3);for(const n of[1,-1]){const a=t+(n>0?0:Math.PI),lift=Math.max(0,Math.sin(a));P['ft'+n]=[.3+.45*Math.cos(a)*lift,n*.2+.35*Math.sin(a*2)*lift,.1+.4*lift];P['kn'+n]=[.3*lift+.1,n*.22,.55+.2*lift]}lean(0,.25*Math.sin(t))}
 else if(N==='마르세유 턴'||N==='360 드래그'){for(const n of[1,-1]){P['ha'+n]=[0,n*.95,1.45];P['el'+n]=[0,n*.6,1.45]}P['ft'+-s]=[-.3*up,-s*.45*up,.5*up]}
 else if(N==='띄워 넘기기'||N==='사포'){for(const key in P)if(Array.isArray(P[key]))P[key][2]+=.55*up;P['ft'+s]=[-.6*up,s*.15,.2+1.1*up];for(const n of[1,-1])P['ha'+n]=[.1,n*.8,1.5+.5*up]}
 else if(N==='바디 페인트'){lean(0,s*.75);P['ft'+s]=[0,s*(.25+.6*up),.1];P['ha'+-s]=[0,-s*.9,1.3]}
 else if(N==='뒤로 당기기'||N==='크루이프 턴'){lean(-.5,0);P['ft'+s]=[.8*up-.2,-s*.25,.15+.5*up];P['ha'+-s]=[-.3,-s*.8,1.4]}
 else{const sw=Math.sin(k*Math.PI*3);lean(.3,.45*sw);P['ha'+q.hd]=[.75,.7*sw,.45];P['el'+q.hd]=[.45,.4*sw+q.hd*.2,.9]}
 
  // 개인기 중에는 동작이 무엇이든 채 든 팔은 공을 따라간다
  if(q.path){const c=Math.cos(q.h),n=Math.sin(q.h),s=q.hd,hs=hr(q),sh=P['sh'+s],dx=b.x-q.x,dy=b.y-q.y;
   const v=[(dx*c+dy*n)/hs-sh[0],(-dx*n+dy*c)/girth(q)-sh[1],(b.z-(q.z??0))/hs+.05-sh[2]],l=Math.hypot(...v)||1,r=Math.max(.2,Math.min(.68,l-batOf(q).len));
   P['ha'+s]=sh.map((a,i)=>a+v[i]/l*r);P['el'+s]=sh.map((a,i)=>a+v[i]/l*r*.5-(i==2?.06:0))}
  return P}
// 조작: F + 방향 (앞 →, 뒤 ←, 위 ↑, 아래 ↓). 방향 없이 누르면 앞
const dirKey=()=>skillDir||(Math.hypot(stick.x,stick.y)>.4?(Math.abs(stick.x)>=Math.abs(stick.y)?(stick.x>0?'→':'←'):(stick.y>0?'↑':'↓')):keys.arrowup?'↑':keys.arrowdown?'↓':keys.arrowleft?'←':'→');
skill=q=>{const name=(q.moveSet??TUNE.slots)[dirKey()],m=TUNE.moves.find(m=>m.name===name);
 if(WRESTLE[name])return grapple(q,name);
 if(m)perform(q,m,stick.y<0||keys.arrowdown?-q.hd:q.hd)};
{const down=onkeydown;onkeydown=e=>{if(code(e)!=='f')return down(e);if(!e.repeat&&!paused&&!spectating){keys.f=1;skill(ctl)}}}
// AI: 조건이 맞는 기술만, 성공 가능성을 판단해 가끔 쓴다. 판단이 낮으면 무리하게 시도
{function botWrestle(q){const h=holder;if(!h||h.team===q.team||q.wrCd>time||rnd()>W.dt*1.2*st(q,'적극성'))return;
 const list=Object.keys(WRESTLE).filter(n=>(q.moveSet?Object.values(q.moveSet).includes(n):WRESTLE[n].g<=(q.sm??3))&&!blocked(q,h,RULES[n])&&targetOf(q,RULES[n])===h&&(q.sta??1)>RULES[n].cost+.25*st(q,'판단'));
 if(list.length)grapple(q,list[Math.floor(rnd()*list.length)])}}
// 등급과 설정을 경기 선수에게 적용
function syncMoves(){if(!C)return;for(const q of players){if(q.movePid===q.pid)continue;q.movePid=q.pid;const d=C.players?.find(x=>x.pid===q.pid);if(!d)continue;
 q.sm=smOf(d);q.moveSet=d.moves?Object.fromEntries(Object.keys(TUNE.slots).map(k=>{const n=d.moves[k]??TUNE.slots[k];return[k,gradeOfMove(n)<=q.sm?n:'스텝 오버']})):null}}
{function clearMoves(t){for(const q of players)Object.assign(q,{movePid:null,moveSet:null,wr:null,anim:null,wrCd:0});}
 }
function skillPanel(q,box){
 box.classList.add('eq-skill');const sm=smOf(q),mine_=q.moves??TUNE.slots,all=[...TUNE.moves.map(m=>m.name),...Object.keys(WRESTLE)];
 box.append(el(`<p>개인기 등급 <b class="stars">${'★'.repeat(sm)}${'☆'.repeat(5-sm)}</b></p>`));
 for(const[k,label]of Object.entries(SLOT_NAME)){const l=el(`<label><span>${label}</span><select></select></label>`),s=l.lastChild;
  for(const[title,names]of[['드리블',TUNE.moves.map(m=>m.name)],['레슬링',Object.keys(WRESTLE)]]){const gr=document.createElement('optgroup');gr.label=title;for(const n of names)if(gradeOfMove(n)<=sm)gr.append(new Option(`${n} ★${gradeOfMove(n)}`,n));if(gr.children.length)s.append(gr)}
  s.value=gradeOfMove(mine_[k])<=sm?mine_[k]:'스텝 오버';
  s.onchange=()=>{q.moves={...TUNE.slots,...q.moves,[k]:s.value};save();render()};box.append(l,el(`<small>${MOVE_DESC[s.value]}</small>`))}
 box.append(el(`<details><summary>전체 개인기 ${all.length}종</summary>${all.sort((a,c)=>gradeOfMove(a)-gradeOfMove(c)).map(n=>`<p class="${gradeOfMove(n)>sm?'lock':''}">${gradeOfMove(n)>sm?'🔒 ':''}${WRESTLE[n]?'🤼 ':''}${n} ★${gradeOfMove(n)}<small>${MOVE_DESC[n]}</small></p>`).join('')}</details>`));
}
