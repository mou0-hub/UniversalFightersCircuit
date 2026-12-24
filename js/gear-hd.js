// 고디테일 캐릭터(선수 화면·아이콘)와 간소화 경기 장식. equip.js 다음에 불러옵니다
// 부품: [x 좌우, y 앞뒤, z 중심, 단면들[높이, 가로반경, 세로반경, 앞뒤이동], 색, 각수]
model=function(e,q){
 const k=q?.kit,skin='#e8b48c',hair=k?.hair??'#4a2f1d',shirt=k?.shirt??'#d23b45',pants=k?.pants??'#24505e';
 const g=s=>e[s]?.g??-1,C_=(s,d)=>e[s]?eqCol(e[s]):d,T=s=>EQ.grade[Math.max(0,g(s))][1],o=[];
 const P=(x,y,z,rings,col,n=10)=>o.push([x,y,z,rings,col,n]);
 const ball=(x,y,z,rx,ry,h,col,n=10)=>P(x,y,z,[[-h,rx*.45,ry*.45],[-h*.6,rx*.86,ry*.86],[0,rx,ry],[h*.6,rx*.86,ry*.86],[h,rx*.4,ry*.4]],col,n);
 const tube=(x,y,z,h,a,b,col,n=9)=>P(x,y,z,[[-h/2,b,b],[0,(a+b)*.54,(a+b)*.54],[h/2,a,a]],col,n);
 // 머리
 ball(0,0,2.02,.25,.23,.27,skin,12);tube(0,0,1.73,.14,.09,.1,skin);
 for(const s of[-1,1]){ball(s*.09,.22,2.04,.032,.02,.028,'#22222c',6);P(s*.09,.22,2.1,[[0,.055,.015],[.022,.05,.015]],hair,4);ball(s*.25,0,2.01,.035,.05,.06,skin,6)}
 ball(0,.232,1.98,.028,.03,.04,'#d99e76',6);P(0,.215,1.9,[[0,.055,.012],[.016,.06,.012]],'#8a3f3a',4);
 if(!e.head||e.head.shop===0){P(0,-.02,2.14,[[0,.265,.25],[.1,.23,.22],[.18,.11,.11]],hair,12);for(let i=-2;i<=2;i++)P(i*.085,.17,2.19,[[0,.035,.03,.06],[.11,.05,.05,0]],hair,5)}
 // 몸통: 어깨에서 허리로 좁아짐
 const sh=C_('top',shirt),pt=C_('bottom',pants);
 P(0,0,1.3,[[-.33,.25,.17],[-.1,.27,.18],[.2,.37,.21],[.34,.36,.19],[.42,.17,.13]],sh,12);
 P(0,0,.95,[[-.1,.27,.18],[.03,.26,.175]],pt,12);P(0,0,1.0,[[0,.275,.185],[.06,.275,.185]],'#20222b',12);ball(0,.19,1.03,.055,.025,.04,g('bottom')>=2?T('bottom'):'#c9ced8',6);
 for(const s of[-1,1]){
  // 팔과 손
  ball(s*.42,0,1.6,.13,.13,.12,sh);tube(s*.47,0,1.41,.34,.11,.085,sh);tube(s*.52,.01,1.12,.32,.085,.063,skin);
  const hc=C_('glove',skin);ball(s*.54,.03,.9,.085,.095,.095,hc);for(let i=0;i<3;i++)tube(s*(.49+i*.043),.085,.8,.11,.024,.018,hc,5);tube(s*.46,.1,.87,.09,.026,.022,hc,5);
  if(e.glove){tube(s*.53,.015,1.04,.16,.11,.08,hc);P(s*.53,.015,1.11,[[0,.115,.115],[.035,.118,.118]],T('glove'));
   if(g('glove')>=2)ball(s*.54,.13,.91,.06,.03,.05,T('glove'),6);if(g('glove')>=3)P(s*.64,0,1.04,[[-.02,.02,.05],[.2,.005,.01,-.08]],T('glove'),4)}
  // 다리
  tube(s*.16,0,.74,.38,.145,.105,pt);tube(s*.17,0,.39,.36,.108,.075,pt);
  if(g('bottom')>=1){ball(s*.17,.09,.57,.085,.06,.09,T('bottom'),8);P(s*.29,0,.72,[[-.14,.012,.04],[.14,.012,.05]],T('bottom'),4)}
  const so=C_('shoe','#1b1b22');P(s*.18,0,.14,[[-.09,.12,.22,.08],[-.02,.115,.19,.07],[.06,.095,.11,0],[.14,.1,.11,0]],so,10);
  P(s*.18,.08,.035,[[0,.128,.235],[.035,.128,.235]],e.shoe?T('shoe'):'#e9edf5',10);
  if(e.shoe){for(const z of[.13,.18])P(s*.18,.12,z,[[0,.065,.012],[.018,.065,.012]],'#fff',4);P(s*.18,0,.27,[[0,.112,.12],[.035,.115,.125]],T('shoe'));
   if(g('shoe')>=3)for(let i=0;i<3;i++)P(s*(.3+i*.02),-.04-i*.05,.17+i*.05,[[0,.012,.05],[.17-i*.03,.004,.008,-.12]],T('shoe'),4)}
  // 상의 장식
  if(e.top){P(s*.12,.19,1.4,[[-.2,.018,.02,-.02],[.16,.026,.02,.01]],T('top'),4)}
  if(g('top')>=2){ball(s*.45,0,1.68,.19,.18,.11,eqCol(e.top));P(s*.45,0,1.64,[[0,.195,.185],[.035,.195,.185]],T('top'))}
  if(g('top')>=3)P(s*.53,0,1.76,[[0,.05,.07],[.2,.005,.008,-.05]],T('top'),4);
  if(g('top')>=4)for(let i=0;i<4;i++)P(s*(.36+i*.17),-.27,1.55+i*.13,[[-.3+i*.05,.008,.008],[0,.09,.015],[.25,.02,.01]],i%2?'#fff':T('top'),4)}
 if(e.top){ball(0,.215,1.42,.085,.035,.095,T('top'),g('top')>=3?8:4);ball(0,.245,1.42,.038,.02,.042,'#fff',6);P(0,0,1.71,[[0,.19,.15],[.07,.15,.13]],T('top'),12)}
 // 투구
 if(e.head){const c=eqCol(e.head);
  if(e.head.shop===0){P(0,0,2.12,[[0,.265,.247],[.07,.262,.243]],c,12);ball(0,.25,2.155,.04,.02,.03,'#fff',6)}
  else{P(0,-.015,2.12,[[0,.29,.27],[.1,.28,.26],[.2,.21,.2],[.27,.08,.08]],c,14);P(0,-.1,1.96,[[0,.23,.16],[.18,.285,.19]],c,12);
   P(0,.01,2.12,[[0,.3,.28],[.04,.3,.28]],T('head'),14);for(const s of[-1,1])ball(s*.28,0,2.02,.05,.09,.1,T('head'),8);
   if(g('head')>=2)P(0,.255,2.055,[[0,.18,.022],[.065,.2,.025]],'#38e1ff',8);
   if(g('head')>=3)for(let i=0;i<5;i++)P(0,.15-i*.085,2.34,[[-.02,.025,.05],[.18-Math.abs(i-2)*.035,.006,.012,-.07]],T('head'),4);
   if(g('head')>=4)for(const s of[-1,1]){tube(s*.31,0,2.3,.14,.04,.07,'#fff6c9');P(s*.36,0,2.44,[[-.08,.042,.042],[.17,.004,.004,-.08]],'#ffd34d',6)}}}
 // 클로: 손잡이, 관절, 날
 const c=C_('claw','#ffb000'),tip=g('claw')>=2?T('claw'):'#e9edf5';
 tube(.522,.01,1.1,.3,.125,.1,'#30333d');P(.522,.01,1.16,[[0,.135,.135],[.05,.135,.135]],c);ball(.54,.05,.91,.11,.12,.11,'#30333d',8);
 const shape=CLAWS[q?.claw]??CLAWS['블레이드'];
 shape.slice(1).forEach(([a0,a1,side,,w,h,col],n)=>P(.54+side*.6,.16,.86-a1*.55*(W[q?.claw]??.9)/.9,[[0,w/2,h/2],[(a1-a0)*.55*(W[q?.claw]??.9)/.9,w/2,h/2]],n===shape.length-2&&g('claw')>=2?tip:col==='stick'||col==='shirt'?c:col,8));
 if(g('claw')>=4)ball(.54,.34,.5,.07,.07,.07,'#fff',6);
 return o};
draw3d=function(cv,parts,yaw,scale,cz){
 const x_=cv.getContext('2d'),c=Math.cos(yaw),n=Math.sin(yaw),faces=[];
 const rgb=h=>{const v=parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16);return[v>>16&255,v>>8&255,v&255]};
 for(const[x,y,z,rings,col,m]of parts){const base=rgb(col);
  const R=rings.map(([dz,rx,ry,dy=0])=>Array.from({length:m},(_,i)=>{const a=(i+.5)*2*Math.PI/m,X=x+Math.cos(a)*rx,Y=y+dy+Math.sin(a)*ry;return[X*c-Y*n,X*n+Y*c,z+dz]}));
  const mid=R.flat().reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(v=>v/(m*R.length));
  const face=pts=>{const f=pts.reduce((s,p)=>[s[0]+p[0]/pts.length,s[1]+p[1]/pts.length,s[2]+p[2]/pts.length],[0,0,0]),u=[0,1,2].map(i=>pts[2][i]-pts[0][i]),v=[0,1,2].map(i=>pts[pts.length-1][i]-pts[1][i]);
   let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...N)||1,flip=N[0]*(f[0]-mid[0])+N[1]*(f[1]-mid[1])+N[2]*(f[2]-mid[2])<0?-1:1;N=N.map(t=>t*flip/l);
   if(N[1]+N[2]*.18<=0)return;
   const lit=.5+.55*Math.max(0,-N[0]*.45+N[1]*.65+N[2]*.6),gloss=Math.max(0,-N[0]*.3+N[1]*.8+N[2]*.5)**18*70;
   faces.push([f[1]+f[2]*.18,pts.map(p=>[cv.width/2+p[0]*scale,cv.height/2-(p[2]-cz-p[1]*.18)*scale]),`rgb(${base.map(t=>Math.min(255,t*lit+gloss)|0)})`])};
  for(let r=0;r<R.length-1;r++)for(let i=0;i<m;i++){const j=(i+1)%m;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
  face(R[0]);face(R[R.length-1])}
 x_.clearRect(0,0,cv.width,cv.height);x_.lineJoin='round';x_.lineWidth=.7;
 for(const[,p,f]of faces.sort((a,b)=>a[0]-b[0])){x_.beginPath();p.forEach(([X,Y],i)=>i?x_.lineTo(X,Y):x_.moveTo(X,Y));x_.closePath();x_.fillStyle=x_.strokeStyle=f;x_.fill();x_.stroke()}};
// 경기 화면은 멀리서 보이는 것만 더한다
const partsBase=gearParts;
gearParts=function(p,add,v){partsBase(p,add,v);const e=gearOf(p),up=(a,d)=>[a[0],a[1],a[2]+d];
 for(const s of[1,-1]){if(e.shoe)add(up(v('ft'+s),.02),up(v('ft'+s),.14),.24,.24,EQ.grade[e.shoe.g][1]);if(e.bottom?.g>=1)add(v('kn'+s),up(v('kn'+s),.1),.27,.27,EQ.grade[e.bottom.g][1])}
 if(e.head?.g>=3)add(up(v('head'),.25),up(v('head'),.42),.1,.3,EQ.grade[e.head.g][1])};
