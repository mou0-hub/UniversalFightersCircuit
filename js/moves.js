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
const shout=(q,name)=>{fx.push({x:q.x,y:q.y,z:2.4,word:name,t:time,life:1},{x:q.x,y:q.y,z:.05,ring:1,t:time,life:.5});if(q===ctl&&!spectating||WRESTLE[name])moveBanner(name+'!')};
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
  if(c.result==='clash'){fall(q,dx,dy);fall(o,dx,dy);burst(o.x,o.y,1,'뒤엉켰다!',.7)}
  else if(c.result==='counter'){knock(q,-dx,-dy,.6,true);fall(q,-dx,-dy);burst(q.x,q.y,1,'되치기!',.9)}
  else{if(run)fall(q,dx,dy);else{q.stun=time+.9;q.bal=Math.max(0,(q.bal??1)-.35)}burst(o.x,o.y,1,`버텼다! (${c.weak} 열세)`,.4)}
  return true}
 shout(q,name);
 const w={name,t0:time,dur:M_.dur,hit:M_.hit,h,x:q.x,y:q.y,done:false,checked:run,p:c.p,
  power:r.power*(.7+.6*c.p)*(run?.7+Math.min(1,toward(q,o)/10):1)};
 q.wr={...w,o,key:M_.a(d),att:true};o.wr={...w,o:q,key:M_.v(d)};
 for(const p_ of[q,o]){p_.stun=time+M_.dur+.1;p_.dash=p_.wind=null;p_.chg=null;p_.kx=p_.ky=p_.vx=p_.vy=0}
 if(holder===o){b.vx=(rnd()-.5)*5;b.vy=(rnd()-.5)*5;b.vz=2.5;holder=null;last=q}
 return true}
// 기술 도중 중단: 둘 다 풀려난다
function breakGrapple(q,word){
 const o=q.wr.o;for(const p_ of[q,o]){p_.wr=null;p_.z=0;p_.rig=null;p_.stun=time+.4}
 burst(q.x,q.y,1,word,.5)}
const frame=(keys_,k)=>{let i=1;while(i<keys_.length-1&&keys_[i][0]<k)i++;const a=keys_[i-1],c=keys_[i],u=unit01((k-a[0])/(c[0]-a[0]||1));return a.map((v,j)=>v+(c[j]-v)*u)};
function wrestleStep(){
 for(const q of players){const w=q.wr;if(!w)continue;const k=(time-w.t0)/w.dur;
  // 제3자의 돌진·충돌에 맞으면 기술이 끊긴다
  if(k<w.hit&&(q.fall>time||Math.hypot(q.kx??0,q.ky??0)>1.5)){breakGrapple(q,'끊겼다!');continue}
  // 들어올리는 순간 한 번 더 버티기: 판정이 낮았고 상대 체력이 남았을수록 잘 빠져나간다
  if(w.att&&!w.checked&&k>w.hit*.4){w.checked=true;if(rnd()<(1-w.p)*(w.o.sta??1)*.4){breakGrapple(q,'빠져나갔다!');continue}}
  if(k>=1||time<w.t0){q.wr=null;q.z=0;q.rig=null;
   if(!w.att){const s=RULES[w.name].back,dx=Math.cos(w.h)*s,dy=Math.sin(w.h)*s;
    // 던져진 힘만큼 미끄러져 벽이나 다른 선수와 부딪힌다(arcade.js 충돌 처리)
    knock(q,dx,dy,w.power);fall(q,dx,dy);q.fall=q.stun=Math.max(q.fall??0,time+.6+w.power*.6)}
   continue}
  const[,f,z,pitch]=frame(w.key,k);q.x=w.x+Math.cos(w.h)*f;q.y=w.y+Math.sin(w.h)*f;inside(q,.4);
  q.z=z;q.vz=0;q.vx=q.vy=q.kx=q.ky=0;q.h=w.att?w.h:w.h+Math.PI;q.pitch=pitch;q.rig=null;
  if(w.att&&!w.done&&k>=w.hit){w.done=true;burst(w.o.x,w.o.y,.6,'쾅!',1);shake=12+w.power*10;w.o.sta=Math.max(0,(w.o.sta??1)-w.power*.15)}
 }
}
// 동작: 전신을 숙이고 젖히고, 팔다리를 기술마다 다르게
pose3=layer('pose3','moves',pose3,movePose=>q=>{
 const P=movePose(q),w=q.wr,A_=q.anim;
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
 return P});
// 조작: F + 방향 (앞 →, 뒤 ←, 위 ↑, 아래 ↓). 방향 없이 누르면 앞
const dirKey=()=>Math.hypot(stick.x,stick.y)>.4?(Math.abs(stick.x)>=Math.abs(stick.y)?(stick.x>0?'→':'←'):(stick.y>0?'↑':'↓')):keys.arrowup?'↑':keys.arrowdown?'↓':keys.arrowleft?'←':'→';
skill=q=>{const name=(q.moveSet??TUNE.slots)[dirKey()],m=TUNE.moves.find(m=>m.name===name);
 if(WRESTLE[name])return grapple(q,name);
 if(m)perform(q,m,stick.y<0||keys.arrowdown?-q.hd:q.hd)};
{const down=onkeydown;onkeydown=e=>{if(code(e)!=='f')return down(e);if(!e.repeat&&!paused&&!spectating){keys.f=1;skill(ctl)}}}
// AI: 조건이 맞는 기술만, 성공 가능성을 판단해 가끔 쓴다. 판단이 낮으면 무리하게 시도
{bot=layer('bot','moves',bot,b0=>function(q){b0(q);const h=holder;if(!h||h.team===q.team||q.wrCd>time||rnd()>W.dt*1.2*st(q,'적극성'))return;
 const list=Object.keys(WRESTLE).filter(n=>(q.moveSet?Object.values(q.moveSet).includes(n):WRESTLE[n].g<=(q.sm??3))&&!blocked(q,h,RULES[n])&&targetOf(q,RULES[n])===h&&(q.sta??1)>RULES[n].cost+.25*st(q,'판단'));
 if(list.length)grapple(q,list[Math.floor(rnd()*list.length)])})}
// 등급과 설정을 경기 선수에게 적용
function syncMoves(){if(!C)return;for(const q of players){if(q.movePid===q.pid)continue;q.movePid=q.pid;const d=C.players?.find(x=>x.pid===q.pid);if(!d)continue;
 q.sm=smOf(d);q.moveSet=d.moves?Object.fromEntries(Object.keys(TUNE.slots).map(k=>{const n=d.moves[k]??TUNE.slots[k];return[k,gradeOfMove(n)<=q.sm?n:'스텝 오버']})):null}}
{kickoff=layer('kickoff','moves',kickoff,k0=>t=>{for(const q of players)Object.assign(q,{movePid:null,moveSet:null,wr:null,anim:null,wrCd:0});k0(t);syncMoves()});
 actors=layer('actors','moves',actors,a0=>dt=>{syncMoves();a0(dt);wrestleStep()})}
function skillPanel(q,box){
 box.classList.add('eq-skill');const sm=smOf(q),mine_=q.moves??TUNE.slots,all=[...TUNE.moves.map(m=>m.name),...Object.keys(WRESTLE)];
 box.append(el(`<p>개인기 등급 <b class="stars">${'★'.repeat(sm)}${'☆'.repeat(5-sm)}</b></p>`));
 if(sm<5){const cost=price(400*sm*sm);box.append(B(`훈련해서 ★${sm+1} 올리기 ◆ ${cost}`,asking(`개인기 훈련 ◆ ${cost}`,()=>{if(spend(cost)){q.sm=sm+1;save();toast('개인기 등급 상승!')}})))}
 for(const[k,label]of Object.entries(SLOT_NAME)){const l=el(`<label><span>${label}</span><select></select></label>`),s=l.lastChild;
  for(const[title,names]of[['드리블',TUNE.moves.map(m=>m.name)],['레슬링',Object.keys(WRESTLE)]]){const gr=document.createElement('optgroup');gr.label=title;for(const n of names)if(gradeOfMove(n)<=sm)gr.append(new Option(`${n} ★${gradeOfMove(n)}`,n));if(gr.children.length)s.append(gr)}
  s.value=gradeOfMove(mine_[k])<=sm?mine_[k]:'스텝 오버';
  s.onchange=()=>{q.moves={...TUNE.slots,...q.moves,[k]:s.value};save();render()};box.append(l,el(`<small>${MOVE_DESC[s.value]}</small>`))}
 box.append(el(`<details><summary>전체 개인기 ${all.length}종</summary>${all.sort((a,c)=>gradeOfMove(a)-gradeOfMove(c)).map(n=>`<p class="${gradeOfMove(n)>sm?'lock':''}">${gradeOfMove(n)>sm?'🔒 ':''}${WRESTLE[n]?'🤼 ':''}${n} ★${gradeOfMove(n)}<small>${MOVE_DESC[n]}</small></p>`).join('')}</details>`));
}
