// 카메라, 경기장, 상자 캐릭터
// 카메라
const cv=$('c'),g=cv.getContext('2d');let vw,vh,eye=[0,-20,13],look=[0,0,0],F,R,U,f;
function resize(){vw=innerWidth;vh=innerHeight;const d=devicePixelRatio||1;cv.width=vw*d;cv.height=vh*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);resize();
const sub=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2]],dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
function camera(dt){
 const fc=spectating?b:p,tx=b.x*.75+fc.x*.25,ty=b.y*.75+fc.y*.25,sp=Math.hypot(b.vx,b.vy);
 const [te,tl]=[[[tx*.8,-21*flip,13],[tx,ty*.4,0]],[[tx-fc.vx*.15,ty-10*flip,5.5],[tx,ty+flip,.5]],[[0,-30*flip,34],[0,-flip,0]]][camMode];
 const k=1-Math.exp(-3.5*dt);eye=eye.map((v,i)=>v+(te[i]-v)*k);look=look.map((v,i)=>v+(tl[i]-v)*k*1.4);
 F=unit(sub(look,eye));R=unit(cross(F,[0,0,1]));U=cross(R,F);
 f=camMode==2?Math.min(vw*.95,vh*1.8):Math.max(Math.min(vw*.95,vh*1.8),vh*.95)*(1-Math.min(sp,25)*.004);
}
const cam=q=>{const d=sub(q,eye);return[dot(d,R),dot(d,U),dot(d,F)]},scr=c=>[vw/2+c[0]*f/c[2],vh/2-c[1]*f/c[2]];
function path(pts,closed){
 let c=pts.map(cam),out=[];
 for(let i=0;i<c.length;i++){const a=c[i],n=c[(i+1)%c.length],last=!closed&&i==c.length-1;
  if(a[2]>.5)out.push(a);
  if(!last&&(a[2]>.5)!=(n[2]>.5)){const t=(.5-a[2])/(n[2]-a[2]);out.push(a.map((v,j)=>v+(n[j]-v)*t))}}
 g.beginPath();out.forEach((q,i)=>g[i?'lineTo':'moveTo'](...scr(q)));if(closed)g.closePath();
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
function drawPlayer(){
 fill(ring(p.x,p.y,0,.45),'#0004');if(p==ctl&&!spectating)line(ring(p.x,p.y,0,.65),'#ffb000',2,true);
 const c=Math.cos(p.h),n=Math.sin(p.h),K=p.skin,left=[-n,c,0],parts=[];
 const hs=hr(p),gw=girth(p),P=(fw,lf,z)=>[p.x+c*fw-n*lf*gw,p.y+n*fw+c*lf*gw,z*hs];
 const add=(a,z,wa,wb,col)=>parts.push([a,z,wa*gw,wb*gw,col]);
 const slide=p.slide>time,bl=p.block&&time>p.block.at&&time<p.block.until?p.block:null;
 const H=hand(p.hd),other=-p.hd;
 const down=p.fall>time,J=p.jostle>time?.22:0,jx=J*(p.jx??0),jy=J*(p.jy??0);
 if(p.dive>time){ // 몸을 옆으로 눕혀 다이빙
  const D=(d,z,s=0)=>[p.x+s,p.y+p.dir*d,z];
  for(const s of[-.14,.14])add(D(-.6,.4,s),D(.05,.7,s),.22,.22,K.pants);
  add(D(.05,.7),D(.75,.9),.56,.3,K.shirt);add(D(.8,.92),D(1.12,1),.38,.38,K.skin);
  for(const s of[-.22,.22])add(D(.6,.9,s),D(1.55,1.05,s),.18,.18,K.stick);
 }else if(down){ // 넘어졌다가 무릎을 짚고 일어난다
  const rise=Math.max(0,1-(p.fall-time)/(p.fallDur*.4)),D=(d,s,z)=>[p.x+p.fallX*d-p.fallY*s,p.y+p.fallY*d+p.fallX*s,z*hs];
  for(const s of[1,-1])add(D(-.5+rise*.3,s*.18,.14),D(.1,s*.14,.2+rise*.3),.22,.22,K.pants);
  add(D(.1,0,.22+rise*.35),D(.75,0,.22+rise*.9),.55,.3,K.shirt);add(D(.8,0,.25+rise*.95),D(1.1,0,.25+rise*1.3),.37,.37,K.skin);
  for(const s of[1,-1])add(D(.6,s*.35,.25+rise*.7),D(.9,s*.75,.08),.16,.16,K.shirt);
 }else if(p.crab){ // 게다리: 넓고 낮게, 팔을 벌린다
  for(const s of[1,-1]){add(P(0,s*.14,.55),P(.22,s*.45,.36),.22,.22,K.pants);add(P(.22,s*.45,.36),P(.02,s*.55,.1),.2,.2,K.pants);add(P(-.1,s*.56,.07),P(.26,s*.6,.07),.22,.13,K.shoe);
   add(P(.08,s*.33,1),s==p.hd?[H.x,H.y,.55*hs]:P(.15,s*.85,.7),.16,.16,K.shirt)}
  add(P(0,0,.55),P(.22,0,1.1),.58,.3,K.shirt);add(P(.24,0,1.12),P(.26,0,1.48),.38,.38,K.skin);
 }else if(slide){ // 누워서 미끄러지며 다리와 팔로 막는다
  for(const s of[1,-1]){add(P(0,s*.15,.2),P(.95,s*.2+(s==p.hd?.15*s:0),.12),.22,.22,K.pants);add(P(.9,s*.2,.14),P(1.2,s*.22,.14),.24,.2,K.shoe)}
  add(P(0,0,.22),P(-.65,0,.38),.55,.3,K.shirt);add(P(-.7,0,.45),P(-1,0,.55),.36,.36,K.skin);
  add(P(-.55,other*.3,.3),P(-.2,other*.95,.12),.16,.16,K.shirt);
 }else if(p.lunge>time){ // 앞다리를 굽혀 내딛고 몸을 던져 팔을 뻗는다
  add(P(0,p.hd*.16,.6),P(.65,p.hd*.2,.12),.22,.22,K.pants);add(P(.55,p.hd*.2,.08),P(.9,p.hd*.2,.08),.22,.13,K.shoe);
  add(P(0,-p.hd*.16,.6),P(-.85,-p.hd*.25,.14),.22,.22,K.pants);add(P(-1.05,-p.hd*.26,.09),P(-.75,-p.hd*.25,.09),.22,.13,K.shoe);
  add(P(0,0,.6),P(.6,0,.95),.55,.3,K.shirt);add(P(.68,0,.92),P(.78,0,1.3),.37,.37,K.skin);
  add(P(.5,p.hd*.3,.95),[H.x,H.y,.45*hs],.17,.17,K.shirt);add(P(.35,other*.34,.88),P(-.35,other*.7,.95),.16,.16,K.shirt);
 }else{
  const kick=bl&&bl.type=='leg'?bl.side:0,drop=kick?.2:0,up=bl&&bl.type=='jump'?.35:0;
  for(const s of[1,-1]){const out=s==kick?s*.85:s*.17,fz=s==kick?.14:.1+up;
   add(P(0,s*.15,.72-drop+up),P(.02,out,fz),.21,.21,K.pants);add(P(-.12,out,fz-.03),P(.26,out,fz-.03),.22,.13,K.shoe)}
  const top=(fw,z)=>{const q=P(fw,0,z);q[0]+=jx;q[1]+=jy;return q};add(P(0,0,.72-drop+up),top(.06,1.35-drop+up),.56,.3,K.shirt);
  add(top(.07,1.37-drop+up),top(.08,1.75-drop+up),.38,.38,K.skin);add(top(.06,1.72-drop+up),top(.07,1.82-drop+up),.41,.41,K.hair);
  const reachOut=bl&&bl.type!='leg';
  add(P(.04,other*.36,1.25+up),reachOut?P(.15,other*.95,bl.type=='jump'?1.9:1):P(.14,other*.44,.72),.16,.16,K.shirt);
  const hz=bl&&bl.type=='jump'?1.8:.62-drop;
  add(P(.04,p.hd*.36,1.25-drop+up),[H.x,H.y,hz*hs],.16,.16,K.shirt);
 }
 if(!down&&!(p.dive>time)){
 // 너클 연장식 채: 손등 블록에서 곧게 이어진다
 const hz=p.lunge>time?.45:slide?.18:bl&&bl.type=='jump'?1.8:.62,dx=H.ex-H.x,dy=H.ey-H.y,l=Math.hypot(dx,dy)||1;
 const k0=[H.x,H.y,hz*hs],k1=[H.x+dx/l*.16,H.y+dy/l*.16,hz*hs-.04];
 // 드리블·드래그 중에는 채 끝이 공에 붙어 따라간다
 const on=p==holder&&!p.wind&&!(p.follow>time),lift=on&&!p.drag&&p.touch-time<.08?.16:0;
 const tip=on?[b.x-(b.x-H.x)*.06,b.y-(b.y-H.y)*.06,b.z+(p.drag?.12:.04+lift)]:[H.ex,H.ey,slide?.12:bl&&bl.type=='jump'?2:.12],vx=tip[0]-k0[0],vy=tip[1]-k0[1],vl=Math.hypot(vx,vy)||1;
 const at=(a,side,up)=>[k0[0]+vx*a-vy/vl*side,k0[1]+vy*a+vx/vl*side,k0[2]+(tip[2]-k0[2])*a+up];
 for(const [a0,a1,side,up,w,h,col] of CLAWS[p.claw]??CLAWS['블레이드'])add(at(a0,side,up),at(a1,side,up),w,h,K[col]??col);
 }
 const far=q=>{const m=sub(q[0].map((x,i)=>(x+q[1][i])/2),eye);return dot(m,m)};
 parts.sort((a,z)=>far(z)-far(a)).forEach(q=>box(...q,left));
}
function goal(x){const d=Math.sign(x)*1.2,w=W.goalW,h=W.goalH;
 for(let y=-w;y<=w;y+=w/4)line([[x,y,h],[x+d,y,h],[x+d,y,0]],'#1d444088',1);
 line([[x,-w,0],[x,-w,h],[x,w,h],[x,w,0]],'#d23b45',4)}
function draw(){
 g.fillStyle='#10272f';g.fillRect(0,0,vw,vh);
 const {L,S}=W,R_=W.corner,edge=x=>Math.abs(x)>L-R_?S-R_+Math.sqrt(Math.max(0,R_*R_-(Math.abs(x)-L+R_)**2)):S;
 const band=(a,c)=>{const xs=Array.from({length:33},(_,i)=>a+(c-a)*i/32);return[...xs.map(x=>[x,-edge(x),0]),...xs.reverse().map(x=>[x,edge(x),0])]};
 const rim=[];for(const [sx,sy,from] of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=10;i++){const a=(from+i/10)*Math.PI/2;rim.push([sx*(L-R_)+Math.cos(a)*R_,sy*(S-R_)+Math.sin(a)*R_,0])}
 fill(band(-L,L),'#d5e5e9');
 for(let x=-L;x<L;x+=8)fill(band(x,x+4),'#c9dde3');
 line(rim,'#ffb000',4,true);line(rim.map(q=>[q[0],q[1],.8]),'#eef6f7aa',2,true);
 for(let i=0;i<rim.length;i+=2)line([rim[i],[rim[i][0],rim[i][1],.8]],'#eef6f755',1);line([[0,-S,0],[0,S,0]],'#d23b45',3);line(ring(0,0,0,3),'#2e6fd0',2,true);
 for(const s of[-1,1])line([[s*L,-5,0],[s*(L-5),-5,0],[s*(L-5),5,0],[s*L,5,0]],'#d23b45',2);
 goal(-L);goal(L);
 if(trail.length>1){line(trail.map(q=>[q[0],q[1],.01]),'#10272f44',2);line(trail,'#e07800',2)}
 fill(ring(b.x,b.y,0,W.r*1.5),'#0005');
 const bd=()=>dotAt([b.x,b.y,b.z],W.r*1.6,'#ffb000');
 [...players,{y:b.y,ball:1}].sort((a,c)=>(c.y-a.y)*flip).forEach(q=>{if(q.ball)bd();else{p=q;drawPlayer()}});p=ctl;
 g.font='11px sans-serif';g.textAlign='center';for(const q of players)if(!q.gk&&(q!=ctl||spectating)){const c=cam([q.x,q.y,2.15*hr(q)]);if(c[2]<.5)continue;const [x,y]=scr(c),s=q.tend+(q.fall>time?'':' · '+(q.act??''));g.lineWidth=3;g.strokeStyle='#10272f';g.strokeText(s,x,y);g.fillStyle=q.team>0?'#ffd7da':'#cfd2ff';g.fillText(s,x,y)}
 if(target)line(ring(target[0],target[1],.02,.14),'#d23b45',2,true);
 if(!spectating){const c=cam([ctl.x,ctl.y,2.3]),[sx,sy]=scr(c);g.fillStyle='#10272f';g.fillRect(sx-22,sy,44,5);g.fillStyle='#ffb000';g.fillRect(sx-22,sy,44*(ctl.bal??1),5);
 g.font='14px sans-serif';g.textAlign='center';const bars=players.filter(q=>q.wind||(q==ctl&&charge)).map(q=>[q,q==ctl&&charge?gauge():q.wind.power??Math.min(1,(time-q.wind.t0)/q.wind.dur)]);
 for(const [q,v] of bars){const [px,py]=scr(cam([q.x,q.y,1.1])),x=px<vw/2?px+26:px-36;g.fillStyle='#10272fdd';g.fillRect(x-2,py-32,14,64);g.fillStyle=v>.85?'#ff4d4d':v>.55?'#ffb000':'#5ee07a';g.fillRect(x,py+30-60*v,10,60*v);g.fillStyle='#fff';g.fillRect(x-2,py+30-60*.85,14,1)}
 g.fillStyle='#10272f';g.fillText(ballState+(holder==ctl?' · '+mode:''),sx,sy-6);
 g.fillStyle='#10272f';g.fillRect(sx-22,sy+6,44,3);g.fillStyle='#5ee07a';g.fillRect(sx-22,sy+6,44*(ctl.sta??1),3);}
}
