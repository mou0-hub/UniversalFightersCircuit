// 관절 캐릭터: 목표 자세를 스프링으로 따라가고, 충격을 받으면 출렁이며, 넘어지면 중력에 맡긴다
const BONES=[['hip','chest'],['chest','head'],...[1,-1].flatMap(s=>[['chest','sh'+s],['sh'+s,'el'+s],['el'+s,'ha'+s],['hip','kn'+s],['kn'+s,'ft'+s]])];
const RIG={k:420,damp:30,loose:18,looseDamp:3,fallG:14};
function pose3(q){ // [앞, 왼쪽, 높이]
 const P={},d=q.dash,go=d&&time>=d.go,sp=Math.hypot(q.vx,q.vy),run=Math.min(1,sp/6),ph=(q.step??0);
 let lean=.06+run*.22,hip=.72,wide=.15,arm=0;
 if(q.brace>time||q.crab){hip=.55;wide=.42;lean=.2;arm=1}
 if(d&&!go){hip=.55;lean=-.15}
 if(go){hip=.62;lean=.6}
 P.hip=[0,0,hip];P.chest=[lean,0,hip+.55-lean*.25];P.head=[lean*1.5,0,hip+.95-lean*.45];
 for(const s of[1,-1]){
  const sw=Math.sin(ph+(s>0?0:Math.PI))*run;
  P['ft'+s]=[sw*.5,s*wide*1.1,.1+Math.max(0,Math.cos(ph+(s>0?0:Math.PI)))*run*.22];
  P['kn'+s]=[sw*.25+.14,s*wide,hip*.55];
  P['sh'+s]=[lean,s*.34,hip+.52-lean*.25];
  P['el'+s]=arm?[.15,s*.7,.95]:go?[s==q.hd?.5:.25,s*.3,.95]:[-sw*.3,s*.48,hip+.2];
  P['ha'+s]=arm?[.35,s*.9,.8]:go?[s==q.hd?.85:.55,s*.18,.95]:[-sw*.5+.15,s*.46,hip-.05];
 }
 if(q.slide>time||(go&&d.kind=='tackle'))for(const n in P){const [f,l,z]=P[n];P[n]=[z*-.9+f+.4,l,.2+f*.2+(n.startsWith('ft')?0:.1)]}
 if(q.slide>time)for(const s of[1,-1])P['ft'+s]=[1.15,s*.2,.12];
 if(q.lunge>time){P.ft1=[.8,.2,.1];P['ft-1']=[-.9,-.25,.1];P.chest=[.6,0,.95];P.head=[.85,0,1.3]}
 const bl=q.block&&time>q.block.at&&time<q.block.until?q.block:null;
 if(bl){if(bl.type=='leg'){P['ft'+bl.side]=[0,bl.side*.9,.14]}else for(const s of[1,-1])P['ha'+s]=[.2,s*.95,bl.type=='jump'?1.95:1]}
 if(q.wind){const k=Math.min(1,(time-q.wind.t0)/q.wind.dur);P['ha'+q.hd]=[k<.65?-.5:.6,q.hd*.6,.75]}
 return P;
}
function simulate(q){
 const dt=Math.min(.05,Math.max(0,time-(q.rigT??time))),down=q.fall>time,rising=down&&q.fall-time<(q.fallDur??1)*.4;
 q.rigT=time;q.step=(q.step??0)+Math.hypot(q.vx,q.vy)*dt*2.6;
 const c=Math.cos(q.h),n=Math.sin(q.h),hs=hr(q),gw=girth(q),lift=q.z??0,P=pose3(q),T={};
 for(const k in P){const [f,l,z]=P[k];
  if(down&&!rising){const along=(z-.6)*1.1;T[k]=[q.x+q.fallX*along-q.fallY*l*1.4,q.y+q.fallY*along+q.fallX*l*1.4,.1+lift]}
  else T[k]=[q.x+c*f-n*l*gw,q.y+n*f+c*l*gw,z*hs+lift]}
 let R=q.rig;if(!R||Math.hypot(R.hip[0]-q.x,R.hip[1]-q.y)>3){R=q.rig={};for(const k in T)R[k]=[...T[k],0,0,0]}
 if(q.jolt){for(const k in R){const w=k=='head'?1.6:k=='chest'?1.2:k.startsWith('ft')?.2:1;R[k][3]+=q.jolt.x*w;R[k][4]+=q.jolt.y*w;R[k][5]+=Math.random()*2}q.jolt=null}
 const stiff=down&&!rising?RIG.loose:RIG.k,damp=down&&!rising?RIG.looseDamp:RIG.damp,steps=Math.ceil(dt/.008)||0;
 for(let s=0;s<steps;s++){const h=dt/steps;
  for(const k in R){const r=R[k];for(let i=0;i<3;i++){r[i+3]+=((T[k][i]-r[i])*stiff-r[i+3]*damp-(down&&!rising&&i==2?RIG.fallG:0))*h;r[i]+=r[i+3]*h}
   if(r[2]<.08){r[2]=.08;r[5]=Math.max(0,-r[5]*.3);r[3]*=.9;r[4]*=.9}}
  for(const [a,z] of BONES){const A_=R[a],B=R[z],len=Math.hypot(...[0,1,2].map(i=>T[a][i]-T[z][i])),d=Math.hypot(B[0]-A_[0],B[1]-A_[1],B[2]-A_[2])||1,fix=(d-len)/d*.3;
   for(let i=0;i<3;i++){const m=(B[i]-A_[i])*fix;A_[i]+=m;B[i]-=m}}
 }
 return R;
}
function drawPlayer(){
 const lift=p.z??0;
 fill(ring(p.x,p.y,0,.45*Math.max(.5,1-lift*.4)),'#0004');if(p==ctl&&!spectating)line(ring(p.x,p.y,0,.65),'#ffb000',2,true);
 if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);
 const c=Math.cos(p.h),n=Math.sin(p.h),K=typeof gearSkin=="function"?gearSkin(p):p.skin,left=[-n,c,0],parts=[],gw=girth(p);
 const add=(a,z,w,h,col)=>parts.push([a,z,w*gw,h*gw,col]),R=simulate(p),v=k=>R[k].slice(0,3),mid=(a,z,t)=>a.map((x,i)=>x+(z[i]-x)*t);
 add(v('hip'),v('chest'),.54,.3,K.shirt);
 const neck=mid(v('chest'),v('head'),.15),top=mid(v('chest'),v('head'),1.1);add(neck,top,.38,.38,K.skin);add(mid(neck,top,.82),mid(neck,top,1.1),.41,.41,K.hair);
 for(const s of[1,-1]){
  add(v('hip'),v('kn'+s),.23,.23,K.pants);add(v('kn'+s),v('ft'+s),.19,.19,K.pants);
  const f=v('ft'+s);add([f[0]-c*.12,f[1]-n*.12,f[2]-.03],[f[0]+c*.24,f[1]+n*.24,f[2]-.03],.22,.13,K.shoe);
  add(v('sh'+s),v('el'+s),.18,.18,K.shirt);add(v('el'+s),v('ha'+s),.14,.14,K.skin);
 }
 if(!(p.fall>time)){ // 손에 이어진 클로
  const k0=v('ha'+p.hd),H=hand(p.hd),on=p==holder&&!p.wind&&!p.dash&&!(p.follow>time);
  const dir=[H.ex-H.x,H.ey-H.y],l=Math.hypot(...dir)||1,len=W[p.g]+.25;
  const tip=on?[b.x-(b.x-k0[0])*.06,b.y-(b.y-k0[1])*.06,b.z+.1]:[k0[0]+dir[0]/l*len,k0[1]+dir[1]/l*len,.12+lift];
  const vx=tip[0]-k0[0],vy=tip[1]-k0[1],vl=Math.hypot(vx,vy)||1,at=(a,side,up)=>[k0[0]+vx*a-vy/vl*side,k0[1]+vy*a+vx/vl*side,k0[2]+(tip[2]-k0[2])*a+up];
  for(const [a0,a1,side,up,w,h,col] of CLAWS[p.claw]??CLAWS['블레이드'])add(at(a0,side,up),at(a1,side,up),w,h,K[col]??col);
 }
 if(typeof gearParts=="function")gearParts(p,add,v);
 const far=q=>{const m=sub(q[0].map((x,i)=>(x+q[1][i])/2),eye);return dot(m,m)};
 parts.sort((a,z)=>far(z)-far(a)).forEach(q=>box(...q,left));
}
// 키퍼 다이빙은 몸 전체를 눕힌다
{const pose0=pose3;pose3=q=>{const P=pose0(q);if(q.dive>time){const c=Math.cos(q.h),n=Math.sin(q.h),side=(q.dir??1)*c>=0?1:-1;for(const k in P){const [f,l,z]=P[k];P[k]=[f*.3,l*.4+side*z*.9,.45+z*.35]}}return P}}
