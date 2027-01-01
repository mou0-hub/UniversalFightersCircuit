// ===== claws =====
// 채 데이터(크리켓 배트형). 항목을 추가하면 모양, 물리, 장착 목록에 자동 반영
// len 길이, width 날 폭, fit 어울리는 성향
const BATS={
 '블레이드':{len:.9,width:.24,fit:['허슬러','커맨더'],desc:'균형형'},
 '숏 블레이드':{len:.62,width:.2,fit:['드리블러'],desc:'컨트롤, 빠른 스윙 / 낮은 자세라 몸싸움에 불안'},
 '롱 블레이드':{len:1.3,width:.22,fit:['슈터','스트라이커'],desc:'강한 슛, 긴 수비 범위 / 느린 스윙, 정확도와 체력 부담'},
 '와이드 블레이드':{len:.92,width:.36,fit:['파이터'],desc:'넓은 타격면으로 안정적 / 무거움'}
};
const CLAWS={};
for(const[n,d]of Object.entries(BATS)){
 W[n]=d.len; const w=d.width;
 CLAWS[n]=[[-.08,.14,0,0,.27,.27,'#3a3f4b'],[.14,.34,0,0,.08,.08,'#20242c'],[.34,.42,0,0,w*.65,.08,'#d9b37a'],
  [.42,.96,0,0,w,.08,'#d9b37a'],[.96,1,0,0,w*.85,.08,'stick']];
}
;
// ===== render =====
// 카메라, 경기장, 상자 캐릭터
// 카메라
const cv=$('c'),g=cv.getContext('2d');let vw,vh,eye=[0,-20,13],look=[0,0,0],F,R,U,f;
function resize(){vw=innerWidth;vh=innerHeight;const d=devicePixelRatio||1;cv.width=vw*d;cv.height=vh*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);resize();
const sub=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2]],dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
let zoom=0;
function camera(dt){
 const fc=spectating?b:p,tx=b.x*.75+fc.x*.25,ty=b.y*.75+fc.y*.25,sp=Math.hypot(b.vx,b.vy);
 const mine=!spectating&&typeof live!='undefined'&&live&&C?.mode==='career';
 const [te,tl]=mine?[[ctl.x*.85+b.x*.15,ctl.y*.7-18*flip,11.5],[ctl.x*.85+b.x*.15,ctl.y*.85+b.y*.15,0]]:[[[tx*.8,-21*flip,13],[tx,ty*.4,0]],[[tx-fc.vx*.15,ty-10*flip,5.5],[tx,ty+flip,.5]],[[0,-30*flip,34],[0,-flip,0]]][camMode];
 const k=1-Math.exp(-(time<punch.until?7:3.5)*dt);eye=eye.map((v,i)=>v+(te[i]-v)*k);look=look.map((v,i)=>v+(tl[i]-v)*k*1.4);
 F=unit(sub(look,eye));R=unit(cross(F,[0,0,1]));U=cross(R,F);
 const hot=time<punch.until;zoom+=((hot?punch.power*.28:0)-zoom)*(1-Math.exp(-9*dt));
 f=(1+zoom)*(camMode==2?Math.min(vw*.95,vh*1.8):Math.max(Math.min(vw*.95,vh*1.8),vh*.95)*(1-Math.min(sp,25)*.004));
}
const cam=q=>{const d=sub(q,eye);return[dot(d,R),dot(d,U),dot(d,F)]},scr=c=>[vw/2+c[0]*f/c[2],vh/2-c[1]*f/c[2]];
function path(pts,closed){
 let c=pts.map(cam),out=[];
 for(let i=0;i<c.length;i++){const a=c[i],n=c[(i+1)%c.length],last=!closed&&i==c.length-1;
  if(a[2]>.5)out.push(a);
  if(!last&&(a[2]>.5)!=(n[2]>.5)){const t=(.5-a[2])/(n[2]-a[2]);out.push(a.map((v,j)=>v+(n[j]-v)*t))}}
 g.beginPath();out.forEach((q,i)=>g[i?'lineTo':'moveTo'](...scr(q)));if(closed)g.closePath();
}
// 공 꼬리: 공에 가까울수록 굵고 진하다. 회전이 강하면 빛나는 분홍 꼬리
function comet(){
 const t=trail.slice(-TUNE.curl.tail),n=t.length,hot=Math.abs(b.wz)>TUNE.curl.glow,rgb=hot?'255,70,160':'255,150,20';
 g.lineCap='round';
 for(let i=0;i<5;i++){const part=t.slice(Math.floor(n*i/5),Math.floor(n*(i+1)/5)+1),u=(i+1)/5;if(part.length<2)continue;
  if(hot)line(part,`rgba(${rgb},${u*.28})`,3+u*11);line(part,`rgba(${rgb},${.15+u*.8})`,1+u*3)}
 if(hot&&n>1)line(t.slice(-Math.ceil(n/3)),'#ffffffcc',1.5);g.lineCap='butt';
}
function line(pts,col,w,closed){path(pts,closed);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function fill(pts,col){path(pts,true);g.fillStyle=col;g.fill()}
const ring=(x,y,z,r)=>Array.from({length:20},(_,i)=>[x+Math.cos(i*.314)*r,y+Math.sin(i*.314)*r,z]);
function dotAt(q,r,col){const c=cam(q);if(c[2]<.5)return;g.beginPath();g.arc(...scr(c),r*f/c[2],0,7);g.fillStyle=col;g.fill()}
function seg(a,c,w,col){const d=cam(a)[2];if(d>.5){g.lineCap='round';line([a,c],col,w*f/d)}}
// 모든 부위는 두 점을 잇는 상자. 모양은 여기, 색은 SKIN에서 바꾼다
function box(A,B,wa,wb,col,ref){
 const d=unit(sub(B,A)),k=dot(ref,d),u=unit(ref.map((v,i)=>v-d[i]*k+(i==2?1e-4:0))),v=cross(d,u);
 const P=[A,B].flatMap(o=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>o.map((x,i)=>x+u[i]*a*wa/2+v[i]*c*wb/2)));
 const mid=A.map((x,i)=>(x+B[i])/2);
 for(const [ids,shade] of[[[0,1,2,3],.2],[[4,5,6,7],.1],[[0,1,5,4],0],[[1,2,6,5],.3],[[2,3,7,6],.15],[[3,0,4,7],.3]]){
  const q=ids.map(n=>P[n]),fc=[0,1,2].map(i=>(q[0][i]+q[2][i])/2),n=sub(fc,mid);
  if(dot(n,sub(eye,fc))<=0)continue;fill(q,col);if(n[2]<=Math.hypot(n[0],n[1]))fill(q,`rgba(0,0,0,${shade+.05})`)}
}
var drawPlayer;
function goal(x){const d=Math.sign(x)*1.2,w=W.goalW,h=W.goalH;
 for(let y=-w;y<=w;y+=w/4)line([[x,y,h],[x+d,y,h],[x+d,y,0]],'#1d444088',1);
 line([[x,-w,0],[x,-w,h],[x,w,h],[x,w,0]],'#d23b45',4)}
function draw(){drawScene();drawFx();drawCtlCharge();drawAiCharge()}
// 피버 선수: 발밑의 빛나는 원과 위로 솟는 불꽃 (선수보다 먼저 그려 몸을 가리지 않는다)
function drawAura(q){
 const col=q.team>0?'#ffb100':'#ff4d6d',t=reducedMotion.matches?0:time,beat=.5+.5*Math.sin(t*9);
 fill(ring(q.x,q.y,.02,.75+.12*beat),col+'55');line(ring(q.x,q.y,.03,.75+.12*beat),col,4,true);line(ring(q.x,q.y,.03,1.05+.2*beat),col+'88',2,true);
 for(let i=0;i<7;i++){const a=i*.9+t*2,rise=(t*1.6+i/7)%1,x=q.x+Math.cos(a)*.55,y=q.y+Math.sin(a)*.55,z=rise*2.2;seg([x,y,z],[x,y,z+.5*(1-rise)],.1*(1-rise)+.03,i%2?col:'#fff3b0')}
}
// 바닥 색을 절반 가까이 어둡게 (색마다 한 번만 계산)
const dimmed={},dim=c=>dimmed[c]??=(g.fillStyle=c,'#'+g.fillStyle.slice(1,7).match(/../g).map(h=>Math.round(parseInt(h,16)*.55).toString(16).padStart(2,'0')).join(''));
function drawScene(){
 const lg=curLeague(),T=lg.stadium;g.fillStyle=T.sky;g.fillRect(0,0,vw,vh);
 const {L,S}=W,R_=W.corner,edge=x=>Math.abs(x)>L-R_?S-R_+Math.sqrt(Math.max(0,R_*R_-(Math.abs(x)-L+R_)**2)):S;
 const band=(a,c)=>{const xs=Array.from({length:33},(_,i)=>a+(c-a)*i/32);return[...xs.map(x=>[x,-edge(x),0]),...xs.reverse().map(x=>[x,edge(x),0])]};
 const rim=[];for(const [sx,sy,from] of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=10;i++){const a=(from+i/10)*Math.PI/2;rim.push([sx*(L-R_)+Math.cos(a)*R_,sy*(S-R_)+Math.sin(a)*R_,0])}
 drawStands(T);
 fill(band(-L,L),dim(T.grass[0]));
 for(let x=-L;x<L;x+=8)fill(band(x,x+4),dim(T.grass[1]));
 line(rim,T.rim,4,true);line(rim.map(q=>[q[0],q[1],.8]),'#eef6f7aa',2,true);
 for(let i=0;i<rim.length;i+=2)line([rim[i],[rim[i][0],rim[i][1],.8]],'#eef6f755',1);line([[0,-S,0],[0,S,0]],T.line,3);line(ring(0,0,0,3),T.line,2,true);
 for(const s of[-1,1])line([[s*L,-5,0],[s*(L-5),-5,0],[s*(L-5),5,0],[s*L,5,0]],T.line,2);
 goal(-L);goal(L);
 if(trail.length>1){line(trail.map(q=>[q[0],q[1],.01]),'#10272f44',2);comet()}
 if(typeof drawLighting==='function')drawLighting();
 const bd=()=>drawBallSkin(lg.ball);
 [...players,{y:b.y,ball:1}].sort((a,c)=>(c.y-a.y)*flip).forEach(q=>{if(q.ball)bd();else{p=q;if(feverOn(q))drawAura(q);drawPlayer();drawFlash(q)}});p=ctl;if(typeof drawGlow==='function')drawGlow();drawFocus();
 if(target)line(ring(target[0],target[1],.02,.14),'#d23b45',2,true);
 if(!spectating){const c=cam([ctl.x,ctl.y,2.95]),[sx,sy]=scr(c);g.fillStyle='#10272f';g.fillRect(sx-22,sy,44,5);g.fillStyle='#ffb000';g.fillRect(sx-22,sy,44*(ctl.bal??1),5);
 {const c=cam([b.x,b.y,b.z]),[bx,by]=scr(c);if(c[2]<.5||bx<0||bx>vw||by<0||by>vh){ // 화면 밖 공 위치
  const a=Math.atan2(-c[1],c[0]),k=Math.min((vw/2-24)/Math.abs(Math.cos(a)||1e-6),(vh/2-24)/Math.abs(Math.sin(a)||1e-6)),x=vw/2+Math.cos(a)*k,y=vh/2+Math.sin(a)*k;
  g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#ffd400';g.beginPath();g.moveTo(14,0);g.lineTo(-8,-10);g.lineTo(-8,10);g.fill();g.restore()}}
 const sw=charge?.sw;if(sw?.a!=null){const len=3+sw.pow*9,at=(a,l)=>[b.x+Math.cos(a)*l,b.y+Math.sin(a)*l],c=at(sw.a,len/2),e=at(sw.chord,len),pts=[];
  for(let i=0;i<=12;i++){const t=i/12;pts.push(scr(cam([(1-t)**2*b.x+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*b.y+2*t*(1-t)*c[1]+t*t*e[1],.05])))}
  g.save();g.strokeStyle=sw.loft?'#5ec8ff':'#ffd400';g.lineWidth=5;g.lineCap='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.beginPath();g.arc(...pts[12],6,0,7);g.stroke();g.restore()}
 g.font='14px sans-serif';g.textAlign='center';const bars=players.filter(q=>q.wind||(q==ctl&&charge)).map(q=>[q,q==ctl&&charge?gauge():q.wind.power??Math.min(1,(time-q.wind.t0)/q.wind.dur)]);
 for(const [q,v] of bars){const [px,py]=scr(cam([q.x,q.y,1.1])),x=px<vw/2?px+26:px-36;g.fillStyle='#10272fdd';g.fillRect(x-2,py-32,14,64);g.fillStyle=v>.85?'#ff4d4d':v>.55?'#ffb000':'#5ee07a';g.fillRect(x,py+30-60*v,10,60*v);g.fillStyle='#fff';g.fillRect(x-2,py+30-60*.85,14,1)}
 g.fillStyle='#fff';g.fillText(ballState+(holder==ctl?' · '+mode:''),sx,sy-6);
 g.fillStyle='#10272f';g.fillRect(sx-22,sy+6,44,3);g.fillStyle='#5ee07a';g.fillRect(sx-22,sy+6,44*(ctl.sta??1),3);}
}
;
// ===== stadium =====
// 경기장 주변(관중석·광고판·조명탑)과 공. 색과 규모는 league-data.js에서 정합니다
function drawStands(T){
 const {L,S}=W,quad=(a,c,d,e,col)=>fill([a,c,d,e],col);
 // [시작점, 끝점, 바깥 방향]
 for(const[a,c,n]of[[[-L,S],[L,S],[0,1]],[[-L,-S],[L,-S],[0,-1]],[[-L,-S],[-L,S],[-1,0]],[[L,-S],[L,S],[1,0]]]){
  const at=(t,out,z)=>[a[0]+(c[0]-a[0])*t+n[0]*out,a[1]+(c[1]-a[1])*t+n[1]*out,z];
  // 카메라 쪽 관중석은 화면을 가리므로 낮게
  const near=n[1]===-flip,tiers=near?2:T.tiers+(typeof homeStadiumLv==='function'?homeStadiumLv()>>1:0),count=Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])*1.1);
  for(let r=tiers-1;r>=0;r--){const o=2+r*.9,z=.5+r*.55;
   quad(at(-.05,o,z),at(1.05,o,z),at(1.05,o+.9,z+.55),at(-.05,o+.9,z+.55),r%2?'#2b3038':'#363c46');
   for(let i=0;i<count;i++){const h=(i*7+r*13)%11;if(h<2)continue;
    const q=cam(at((i+.5)/count,o+.45,z+.55+(h>8?Math.abs(Math.sin(time*5+i))*.15:0)));
    if(q[2]<1)continue;const[x,y]=scr(q),s=.42*f/q[2];g.fillStyle=T.crowd[h%T.crowd.length];g.fillRect(x-s/2,y-s,s,s*1.3)}}
  if(T.roof&&!near){const o=2+tiers*.9,z=.5+tiers*.55+1.4;quad(at(-.05,o+.6,z),at(1.05,o+.6,z),at(1.05,o-2,z+.3),at(-.05,o-2,z+.3),'#c9d1dccc')}
  // 광고판
  if(!near)for(let i=0;i<10;i++)quad(at(i/10,1.2,0),at((i+1)/10,1.2,0),at((i+1)/10,1.2,.7),at(i/10,1.2,.7),i%2?T.rim:T.crowd[0]);
 }
 for(const x of[-L-9,L+9]){const y=(S+9)*flip;line([[x,y,0],[x,y,11]],'#667',4);for(let i=-2;i<=2;i++)dotAt([x+i*.6,y,11],.28,'#fffbe0')}
}
function drawBallSkin([base,mark]){
 const r=W.r*1.6,pos=[b.x,b.y,b.z];dotAt(pos,r,base);
 const c=cam(pos);if(c[2]<.5)return;const[x,y]=scr(c),R2=r*f/c[2],spin=(b.x+b.y)*3;
 g.fillStyle=mark;for(let i=0;i<3;i++){const a=spin+i*2.09;g.beginPath();g.arc(x+Math.cos(a)*R2*.55,y+Math.sin(a)*R2*.55,R2*.28,0,7);g.fill()}
}
;
// ===== ui =====
// 버튼, 터치 조작, 선수 설정
// 조작
const btn=(t,fn)=>{const e=document.createElement('button');e.textContent=t;e.onclick=fn;$('acts').append(e)};
Object.keys(HITS).forEach(n=>btn(n,()=>hit(n)));
btn('공 가져오기',()=>{wait=0;dead=null;trail=[];ball(p.x+Math.cos(p.h)*1.2,p.y+Math.sin(p.h)*1.2)});
btn('골대 조준',()=>{p.h=Math.atan2(-p.y,W.L-p.x);p.vx=p.vy=0;say('오른쪽 골대를 향해 섰습니다')});
$('cam').onclick=e=>{camMode=(camMode+1)%3;e.target.textContent=['중계','근접','전술'][camMode]};

for(const [label,key] of [['선수 미끄러짐','pSlip'],['공 미끄러짐','bSlip']]){const l=document.createElement('label');l.innerHTML=`${label}<input type="range" min="0" max="100" value="${W[key]*100}">`;l.lastChild.oninput=e=>W[key]=e.target.value/100;$('panel').prepend(l)}
for(const [label,change] of [['장갑 종류 바꾸기',()=>{const n=Object.keys(BATS);ctl.claw=n[(n.indexOf(ctl.claw)+1)%n.length]}],['끼는 손 바꾸기',()=>ctl.hd=-ctl.hd]]){const e=document.createElement('button');e.textContent=label;e.onclick=()=>{change();say(`조작 선수: ${ctl.hd>0?'왼손':'오른손'} ${ctl.g=='short'?'짧은':'긴'} 장갑`)};$('panel').append(e)}
let from=null;
cv.onpointerdown=e=>{if(document.body.classList.contains('left')?e.clientX>vw*.35:e.clientX<vw*.65){from=[e.clientX,e.clientY,e.pointerId];cv.setPointerCapture(e.pointerId)}};
cv.onpointermove=e=>{if(from&&e.pointerId==from[2])stick={x:Math.max(-1,Math.min(1,(e.clientX-from[0])/50)),y:Math.max(-1,Math.min(1,(from[1]-e.clientY)/50))}};
cv.onpointerup=cv.onpointercancel=e=>{if(from&&e.pointerId==from[2]){from=null;stick={x:0,y:0}}};
// 선수별 능력치: 공통값에서 출발해 개성만 덮어쓴다
let sel=me;
{const pick=document.createElement('select'),who=Object.fromEntries(players.filter(q=>!q.gk).map(q=>[q.name,q])),inputs={};
for(const n in who){const o=document.createElement('option');o.textContent=o.value=n;pick.append(o)}
pick.setAttribute('aria-label','능력치를 바꿀 선수');$('panel').append(pick);
for(const k in stat){const l=document.createElement('label');l.innerHTML=`${k} <b></b><input type="range" min="1" max="100">`;const r=l.lastChild,num=r.previousSibling;r.oninput=()=>{sel.stat[k]=+r.value;num.textContent=r.value};inputs[k]=()=>{r.value=sel.stat[k];num.textContent=sel.stat[k]};$('panel').append(l)}
for(const [label,key,min,max] of[['키(cm)','ht',160,200],['몸무게(kg)','wt',55,110]]){const l=document.createElement('label');l.innerHTML=`${label} <b></b><input type="range" min="${min}" max="${max}">`;const r=l.lastChild,num=r.previousSibling;r.oninput=()=>{sel[key]=+r.value;num.textContent=r.value};inputs[key]=()=>{r.value=sel[key];num.textContent=sel[key]};$('panel').append(l)}
{const l=document.createElement('label'),c=document.createElement('select');for(const n in CLAWS){const o=document.createElement('option');o.textContent=o.value=n;c.append(o)}c.onchange=()=>sel.claw=c.value;inputs.claw=()=>c.value=sel.claw??'블레이드';l.textContent='클로 모양';l.append(c);$('panel').append(l)}
pick.onchange=()=>{sel=who[pick.value];for(const k in inputs)inputs[k]()};for(const k in inputs)inputs[k]()}
for(const [label,key] of[['채','stick']]){const l=document.createElement('label');l.innerHTML=`${label} 색<input type="color" value="${me.skin[key]}">`;l.lastChild.oninput=e=>sel.skin[key]=e.target.value;$('panel').append(l)}
