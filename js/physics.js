// 스케이팅, 충돌, 공 비행, 벽, 판정
let stick={x:0,y:0},keys={};
function skate(dt){
 let ix=input.x,iy=input.y;
 const m=Math.min(1,Math.hypot(ix,iy)),sp=Math.hypot(p.vx,p.vy);
 if(m>.1){let d=Math.atan2(iy,ix)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));
  const turn=val('민첩')*(2-W.pSlip)/(1+sp/TUNE.skate.turnDrag)*dt;p.h+=Math.max(-turn,Math.min(turn,d));
  const push=val('가속도')*(2.2-1.2*W.pSlip)*input.boost*m*Math.max(0,Math.cos(d))*dt;p.vx+=Math.cos(p.h)*push;p.vy+=Math.sin(p.h)*push;
  if(Math.cos(d)<-.3){const k=1-val('밸런스')*TUNE.skate.brake*dt;p.vx*=k;p.vy*=k}}
 const c=Math.cos(p.h),n=Math.sin(p.h);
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
  if(limb(p.x-c*.9,p.y-n*.9,p.x+c*1.2,p.y+n*1.2,.2,.65)|limb(p.x-c*.4,p.y-n*.4,p.x-n*o*.95,p.y+c*o*.95,.12,.5))p.slideBall=true;
  for(const q of field(-p.team))if(Math.hypot(p.x+c*.9-q.x,p.y+n*.9-q.y)<TUNE.slide.fallR)fall(q,c,n);
  return}
 const k=p.block;if(k&&time>k.at&&time<k.until){const len=val('블로킹');if(limb(p.x,p.y,p.x+k.nx*len,p.y+k.ny*len,.16,k.type=='jump'?2.2:k.type=='leg'?.55:1.5))say('블로킹!')}
 if(b.z>1.2||p.swing>0)return;
 for(const s of p==holder?[]:[p.hd||-1]){const h=hand(s),ux=h.ex-h.x,uy=h.ey-h.y,t=Math.max(0,Math.min(1,((b.x-h.x)*ux+(b.y-h.y)*uy)/(ux*ux+uy*uy)));
  const dx=b.x-h.x-ux*t,dy=b.y-h.y-uy*t,d=Math.hypot(dx,dy),min=W.r+.06;
  if(d<min&&d>0){push(dx/d,dy/d,min-d,.2);b.knuckle=0;b.wz*=.5}}
 const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy);const rad=.35*girth(p)+W.r;if(d<rad&&d>0&&!(b.ghost>time&&p.team!=last?.team))push(dx/d,dy/d,rad-d,.35);
}
function fly(dt){
 const v=Math.hypot(b.vx,b.vy,b.vz),r=W.r,air=b.z>r+.01;
 let ax=-W.drag*v*b.vx+W.magnus*(b.wy*b.vz-b.wz*b.vy),ay=-W.drag*v*b.vy+W.magnus*(b.wz*b.vx-b.wx*b.vz),az=-W.g-W.drag*v*b.vz+W.magnus*(b.wx*b.vy-b.wy*b.vx);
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
 if(ax>W.L+W.r&&ay<W.goalW&&b.z<W.goalH){score[b.x>0?0:1]++;if(typeof liveGoal=='function')liveGoal(b.x>0?1:-1,last);hud();say('골!');wait=1.5}
}
let restart=null;
function step(dt){
 if(paused)return;time+=dt;clockTick(dt);if(paused)return;actors(dt);
 if(wait>0){wait-=dt;if(wait<=0)setup();return}
 possess();for(const q of players)pose(q,dt);for(p of players)contact();p=ctl;dribble();fly(dt);rules();
 if(wait>0){restart={x:b.x,y:b.y,goal:Math.abs(b.x)>W.L&&Math.abs(b.y)<W.goalW&&b.z<W.goalH}}
}
