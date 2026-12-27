// 로우폴리 SD 캐릭터 (WebGL). 선수 화면, 카드, 도감의 그림을 대신합니다. 경기 화면은 기존 방식 그대로. 마지막에 불러옵니다
(()=>{
const rgb=h=>{const n=parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const tone=(h,k)=>'#'+rgb(h).map(v=>Math.round(Math.max(0,Math.min(1,k>0?v+(1-v)*k:v*(1+k)))*255).toString(16).padStart(2,'0')).join('');
let V,M,Q=1; // M: [시작 위치, 뼈대, 장비 부위], Q: 곡면 분할 비율
const at_=(bone,slot)=>M.push([V.length,bone,slot]);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function tri(a,b,c,col){const n=norm(cross(sub(b,a),sub(c,a))),k=rgb(col);for(const p of[a,b,c])V.push(...p,...n,...k)}
const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
// 둥근 모서리 단면(e가 클수록 각짐)을 A에서 B로 이어 붙인다. rings: [위치 0~1, 폭, 두께]
function loft(A,B,rings,col,{n=12,e=3,keep,paint,side:sd}={}){
 n=Math.max(6,Math.round(n*Q));const d=norm(sub(B,A)),side=sd||(Math.abs(d[0])>.9?[0,1,0]:[1,0,0]),u=norm(sub(side,d.map(v=>v*(side[0]*d[0]+side[1]*d[1])))),v=cross(d,u);
 const R=rings.map(([t,w,h])=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*6.28318,c=Math.cos(a),s=Math.sin(a),x=Math.sign(c)*Math.abs(c)**(2/e)*w,y=Math.sign(s)*Math.abs(s)**(2/e)*h;return A.map((p,k)=>p+(B[k]-p)*t+u[k]*x+v[k]*y)}));
 const face=(q)=>{const m=q[0].map((_,k)=>q.reduce((s,p)=>s+p[k],0)/q.length);if(keep&&!keep(m))return;const cc=paint?paint(m):col;q.length===4?quad(...q,cc):tri(...q,cc)};
 for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
 const mid=r=>R[r][0].map((_,k)=>R[r].reduce((s,p)=>s+p[k],0)/n),a0=mid(0),a1=mid(R.length-1);
 for(let i=0;i<n;i++){const j=(i+1)%n;face([a0,R[0][j],R[0][i]]);face([a1,R.at(-1)[i],R.at(-1)[j]])}
}
const tube=(A,B,a,b,col,o)=>loft(A,B,[[0,a*.8,a*.8],[.08,a,a],[.92,b,b],[1,b*.8,b*.8]],col,{n:10,e:2.6,...o});
const blob=(c,w,d,h,col,o={})=>loft([c[0],c[1],c[2]-h],[c[0],c[1],c[2]+h],[[0,w*.55,d*.55],[.1,w*.86,d*.86],[.3,w,d],[.7,w,d],[.9,w*.84,d*.84],[1,w*.5,d*.5]],col,o);
const spike=(a,b,r,col)=>loft(a,b,[[0,r,r*.7],[.45,r*.85,r*.55],[1,.006,.006]],col,{n:6,e:2});
function build(S){
 V=[];M=[];const{skin,hair,jersey,accent,gear:E}=S,white='#f3f4f7',grey='#a7adb7',dark=tone(jersey,-.35);
 for(const s of[-1,1]){const x=s*.17,G=E.shoe,up=G?G.c:white,sole=G?G.t:'#d9dde4';
  at_('ft'+s,G&&'shoe');
  blob([x,.07,.1],.125,.2,.085,up,{e:3.5,paint:m=>m[2]<.055?sole:m[2]<.12&&m[1]>.02?(G?tone(up,.35):accent):up});
  for(const z of[.13,.16])tube([x-.06,.245,z],[x+.06,.245,z],.012,.012,G?G.t:grey);
  if(G){tube([x,0,.13],[x,0,.27],.112,.108,up);tube([x,0,.245],[x,0,.275],.118,.118,G.t);if(G.g>=1)for(const k of[-1,1])tube([x+k*.122,-.08,.07],[x+k*.118,.14,.12],.012,.012,G.t);
    if(G.g>=2){blob([x,-.08,.13],.11,.075,.1,tone(up,-.3),{e:3});tube([x-.11,.07,.19],[x+.11,.07,.19],.028,.028,'#17191e')}
    if(G.g>=3){blob([x,.21,.085],.105,.075,.06,'#202228',{e:3});for(const k of[-.04,.04])blob([x+k,.25,.165],.014,.014,.014,G.t)}}
  at_('sk'+s);tube([x,0,.14],[x,0,.4],.093,.1,white,{paint:m=>m[2]>.31&&m[2]<.36?jersey:white});tube([x,0,.39],[x,0,.52],.092,.1,skin);
  if(E.bottom){const K=E.bottom;at_('sk'+s,'bottom');tube([x,0,.4],[x,0,.6],.108,.114,K.c);for(const z of[.41,.575])tube([x,0,z],[x,0,z+.025],.118,.12,'#15171c');
   blob([x,.1,.5],.075,.045,.085,tone(K.c,.25),{e:2.6});blob([x,.142,.5],.04,.014,.05,K.t);
   if(K.g>=2)blob([x,.125,.5],.092,.055,.105,tone(K.c,K.g>=4?-.08:.12),{e:3});
   if(K.g>=3)for(const k of[-.12,.12]){tube([x+k,0,.4],[x+k,0,.6],.019,.019,'#8f959f');blob([x+k*1.08,0,.5],.028,.034,.034,K.t)}
   if(K.g>=4)tube([x-.05,.182,.5],[x+.05,.182,.5],.011,.011,K.t)}
  at_('th'+s);tube([x,0,.5],[x,0,.63],.098,.11,skin);
  loft([x,0,.6],[s*.13,0,.86],[[0,.15,.155],[.12,.165,.17],[1,.14,.165]],jersey,{n:12,e:3.4,paint:m=>m[2]<.645?white:Math.abs(m[0])>.27?white:jersey})}
 at_('torso');
 loft([0,0,.79],[0,0,.93],S.body?.curve?[[0,.315,.19],[1,.235,.155]]:[[0,.265,.17],[1,.25,.16]],jersey,{n:16,e:3.4});
 const W=S.body?.curve?[[0,.25,.165],[.2,.205,.145],[.55,.27,.215],[.85,.295,.175],[1,.17,.12]]:S.sex==='남'?[[0,.265,.175],[.2,.26,.172],[.55,.315,.19],[.85,.36,.185],[1,.21,.135]]:[[0,.27,.175],[.2,.245,.165],[.55,.29,.185],[.85,.33,.18],[1,.19,.13]];
 loft([0,0,.9],[0,0,1.42],W,jersey,{n:36,e:3,paint:m=>{if(m[2]<.93)return white;if(m[2]>1.36&&m[1]>0&&Math.abs(m[0])<.1-(1.42-m[2])*.8)return skin;return jersey}});
 // 세로 줄무늬: 몸통 곡면을 따라 앞뒤에 얇게 붙인다
 for(const f of[-1,1])for(const x of[-.16,-.08,0,.08,.16]){const at=([t_,w,h])=>[f*(h*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/w,3)),1/3)+.007),.9+.52*t_];
  for(let i=0;i<3;i++){const[y0,z0]=at(W[i]),[y1,z1]=at(W[i+1]);quad([x-.017,y0,z0],[x+.017,y0,z0],[x+.017,y1,z1],[x-.017,y1,z1],white)}}
 tube([0,0,1.38],[0,0,1.52],.085,.085,skin);
 for(const s of[-1,1]){const sh=[s*.34,0,1.3],el=[s*.46,0,1.02],ha=[s*.55,.03,.77],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  at_('ua'+s);tube(sh,mix(sh,el,.75),.108,.09,jersey,{paint:m=>m[2]<1.13&&m[2]>1.1?white:jersey});tube(mix(sh,el,.6),el,.072,.066,skin);
  if(E.top){const T=E.top;at_('ua'+s,'top');
   loft([s*.27,0,1.405],[s*.47,0,1.24],[[0,.075,.15],[.25,.11,.185],[.8,.12,.19],[1,.085,.15]],T.c,{n:12,e:3});
   loft([s*.455,0,1.255],[s*.485,0,1.205],[[0,.115,.185],[1,.1,.165]],T.t,{n:12,e:3});blob([s*.39,.19,1.32],.024,.014,.024,grey);
   loft([s*.3,0,1.45],[s*.44,0,1.34],[[0,.02,.09],[.5,.03,.12],[1,.015,.08]],tone(T.c,.3),{n:8});
   if(T.g>=1)tube([s*.3,.19,1.38],[s*.12,.2,1.18],.022,.022,'#1b1d23');
   if(T.g>=2)blob([s*.4,0,1.4],.115,.19,.065,tone(T.c,T.g>=4?-.08:.14),{e:3});
   if(T.g>=3){loft([s*.47,0,1.2],[s*.52,0,1.11],[[0,.09,.15],[1,.075,.13]],T.c,{n:12,e:3});for(const y of[-.1,0,.1])tube([s*.33,y,1.47],[s*.49,y,1.38],.011,.011,T.t)}
   if(T.g>=4)tube([s*.3,.185,1.43],[s*.49,.185,1.3],.016,.016,T.t)}
  at_('fa'+s);tube(el,ha,.07,.058,skin);blob([s*.565,.035,.73],.068,.072,.066,skin);tube([s*.53,.07,.75],[s*.51,.1,.69],.025,.022,skin)}
 // 채: 전완의 밴드 두 개에 레일을 달고, 곧은 나무판을 팔 방향으로 고정한다. 그 손만 반장갑
 {const G=E.claw,el=[.46,0,1.02],ha=[.55,.03,.77],mix=t=>el.map((v,k)=>v+(ha[k]-v)*t),out=norm([.75,.66,.27]),wide=norm(cross(out,sub(ha,el)));
  const at=(t,o)=>mix(t).map((v,k)=>v+out[k]*o),blue=G?G.c:'#4d8fc4',white='#eef1f6',trim=G?G.t:'#c3cad6',leather='#5d4035',wood='#e2b57c';
  at_('claw',G&&'claw');
  for(const t of[.2,.7]){tube(mix(t),mix(t+.22),.094,.09,blue);tube(mix(t+.07),mix(t+.15),.101,.099,white)}
  tube(mix(.92),mix(1.02),.082,.082,leather);blob([.575,.038,.718],.081,.082,.078,leather,{e:3});
  for(const k of[-1,0,1])tube([.585+k*.042,.07,.69],[.592+k*.046,.085,.645],.022,.02,skin);
  // 레일, 끝 블록, 고정 클립, 육각 볼트
  loft(at(.12,.105),at(1,.105),[[0,.035,.03],[.1,.052,.036],[1,.045,.03]],white,{n:8,e:5,side:wide});
  loft(at(.12,.135),at(.34,.135),[[0,.085,.045],[.2,.108,.058],[1,.104,.052]],white,{n:8,e:5,side:wide});
  loft(at(.02,.135),at(.13,.135),[[0,.06,.03],[1,.09,.048]],blue,{n:8,e:5,side:wide});
  loft(at(.82,.137),at(.97,.137),[[0,.096,.047],[1,.096,.047]],blue,{n:8,e:5,side:wide});
  tube(at(.23,.18),at(.23,.215),.034,.03,G&&G.g>=2?trim:'#aab2c0',{n:6,e:2});
  const a=at(.3,.155),b=at(2.55,.155);
  loft(a,b,[[0,.05,.026],[.04,.078,.028],[.95,.082,.028],[1,.05,.022]],wood,{n:8,e:7,side:wide,paint:m=>{const t=Math.hypot(...sub(m,a))/Math.hypot(...sub(b,a));return G&&G.g>=2&&t>.86?trim:wood}});
  for(const x of[-.028,.032])tube(at(.45+x*4,.184),at(1.9+x*7,.184),.007,.004,'#c4925a',{n:6});
  if(G&&G.g>=1)for(let i=0;i<G.g+1;i++)tube(at(.5+i*.1,.19),at(.55+i*.1,.19),.03,.03,'#1b1d23',{n:6});
  if(G&&G.g>=3)loft(at(.12,.165),at(.5,.165),[[0,.07,.022],[1,.045,.016]],'#24252b',{n:8,e:5,side:wide});
  if(G&&G.g>=3)blob(at(.9,.19),.028,.028,.028,trim,{n:8,e:2})}
 at_('head');
 // 머리: 네모에 가깝게 둥근 상자
 const HZ=1.86;blob([0,0,HZ],.4,.33,.37,skin,{n:20,e:5});
 const F=.338,plate=(x,z,w,h,col,y=F,r=.3)=>{const p=[[-w+w*r,-h],[w-w*r,-h],[w,-h+h*r],[w,h-h*r],[w-w*r,h],[-w+w*r,h],[-w,h-h*r],[-w,-h+h*r]].map(([a,b])=>[x+a,y,z+b]);for(let i=1;i<7;i++)tri(p[0],p[i+1],p[i],col)};
 for(const s of[-1,1])plate(s*.255,HZ-.14,.058,.026,'#f29c98',F+.001,.7);
 drawFace(S.face,S.sex==='여',plate,(x1,z1,x2,z2,col,y)=>{const l=Math.hypot(x2-x1,z2-z1)||1,a=-(z2-z1)/l*.013,b=(x2-x1)/l*.013;quad([x1-a,y,z1-b],[x2-a,y,z2-b],[x2+a,y,z2+b],[x1+a,y,z1+b],col)},S.eyes);
 {const B=S.beard,c=tone(hair,-.1),y=F+.004;
  if(B==='stubble')for(let i=-4;i<=4;i++)for(const z of[-.235,-.265])plate(i*.045,HZ+z+(Math.abs(i)>2?.025:0),.007,.007,tone(skin,-.3),y);
  if(B==='mustache'||B==='goatee'||B==='full')for(const s of[-1,1])plate(s*.045,HZ-.128,.05,.014,c,y,.6);
  if(B==='goatee'||B==='full')plate(0,HZ-.265,.07,.038,c,y,.6);
  if(B==='full'){plate(0,HZ-.29,.19,.04,c,y,.6);for(const s of[-1,1])plate(s*.17,HZ-.235,.045,.045,c,y+.001,.8)}}
 // 고글, 목걸이. 모양은 deco-data.js 마지막 칸
 if(S.goggle){const c=S.goggle,k=S.goggleShape,y=F+.04;for(const s of[-1,1]){const x=s*.175,z=HZ-.02;
   const p=k==='round'?Array.from({length:10},(_,i)=>[x+Math.cos(i*.628)*.115,y,z+Math.sin(i*.628)*.108]):[[x-.11,y,z-.095],[x+.11,y,z-.095],[x+.11,y,z+.095],[x-.11,y,z+.095]];
   for(let i=0;i<p.length;i++)if(k!=='half'||i===2)tube(p[i],p[(i+1)%p.length],k==='half'?.028:.018,.018,c);
   if(k==='shades')plate(x,z,.11,.085,c,y,.5);tube([x+s*.11,y,z+.05],[s*.41,.05,z+.05],.016,.016,c)}
  if(k==='visor')for(const z of[-.115,.075])tube([-.3,y,HZ+z],[.3,y,HZ+z],.024,.024,c);tube([-.065,y,HZ+.03],[.065,y,HZ+.03],.014,.014,c)}
 if(S.neck){at_('torso');const c=S.neck,k=S.neckShape,hue=i=>c==='rainbow'?['#e8433f','#f59a2a','#f7d23e','#3fbf6a','#3a8ee8','#9a5be0'][i%6]:c;
  const path=(d,z)=>[[-.14,.1,1.43],[-.08,.2,1.34-d*.5],[0,.215,1.29-d],[.08,.2,1.34-d*.5],[.14,.1,1.43]].map(([x,y,h])=>[x,y+z,h]),line=(p,r)=>{for(let i=0;i<4;i++)tube(p[i],p[i+1],r,r,c)};
  if(k==='choker'){const p=Array.from({length:10},(_,i)=>[Math.cos(i*.628)*.096,Math.sin(i*.628)*.096,1.455]);for(let i=0;i<10;i++)tube(p[i],p[(i+1)%10],.022,.022,c);blob([0,.11,1.43],.025,.015,.025,'#e8edf5')}
  else if(k==='beads'){const p=path(0,.005);let n=0;for(let i=0;i<4;i++)for(const t of[0,.5])blob(p[i].map((v,j)=>v+(p[i+1][j]-v)*t),.03,.03,.03,hue(n++),{n:6,e:2})}
  else{line(path(0,0),.014);if(k==='double')line(path(.11,.008),.018);else if(k==='tag')for(const x of[-.025,.03])blob([x,.23,1.23],.028,.012,.06,c,{e:5});else blob([0,.23,1.26],.042,.02,.045,c,{n:8,e:2})}
  at_('head')}
 // 머리카락
 drawHair(S.style,hair,accent,HZ,{loft,blob,tone},E.head?.style);
 const H=E.head,full=H&&H.shop==null&&!H.style;
 if(H&&!full&&!H.style){at_('head','head');const c=H.c,pad=H.shop===1;
  loft([0,-.02,HZ+.19],[0,-.02,HZ+.5],[[0,.455,.385],[.45,.45,.38],[.8,.35,.3],[1,.15,.13]],c,{n:24,e:3.6});
  loft([0,-.02,HZ+.19],[0,-.02,HZ+.25],[[0,.465,.395],[1,.465,.395]],pad?tone(c,.35):grey,{n:24,e:3.6});
  for(const x of(H.shop===1?[-.2,0,.2]:[-.28,-.14,0,.14,.28]))tube([x,-.22,HZ+.5],[x,.2,HZ+.5],pad?.045:.018,pad?.045:.018,tone(c,.25));
  for(const s of[-1,1]){if(pad){blob([s*.45,0,HZ],.06,.14,.17,c);blob([s*.505,0,HZ],.015,.06,.07,H.t)}tube([s*.45,.04,HZ+.2],[s*.34,.27,HZ-.3],.018,.018,'#22252c');tube([s*.34,.27,HZ-.3],[0,.36,HZ-.35],.018,.018,'#22252c')}}
 if(full){at_('head','head');const cz=HZ+.22,shell=H.g>=3?H.c==='#16141c'?'#2a2733':H.c:white,open=m=>!(m[1]>.14&&m[2]<HZ+.34-Math.max(0,Math.abs(m[0])-.3)*1.2)&&m[2]>HZ-.3+(m[1]>0?.12:0);
  loft([0,-.02,HZ-.24],[0,-.02,cz+.5],[[0,.45,.37],[.16,.5,.43],[.55,.52,.46],[.78,.48,.42],[.93,.34,.3],[1,.14,.13]],shell,{n:32,e:3.4,keep:open,paint:m=>Math.abs(m[0])<.105&&m[2]>HZ?H.t:shell});
  for(let i=0;i<14;i++){const a=-.44+i*.0677,b=a+.0677,z=x=>HZ+.34-Math.max(0,Math.abs(x)-.3)*1.2,y=x=>.445-x*x*.45;tube([a,y(a),z(a)],[b,y(b),z(b)],.028,.028,H.t)}
  for(const s of[-1,1]){tube([s*.49,-.02,HZ+.02],[s*.575,-.02,HZ+.02],.14,.12,white,{n:8,e:2});tube([s*.57,-.02,HZ+.02],[s*.59,-.02,HZ+.02],.055,.055,H.t,{n:8,e:2});
   if(S.ears){blob([s*.36,-.02,HZ+.72],.115,.07,.11,shell,{n:8,e:2.2});blob([s*.36,.045,HZ+.715],.065,.02,.06,'#f0a0a4',{n:8,e:2})}}
  const bar=z=>{const p=[[-.5,.12],[-.36,.45],[-.13,.53],[.13,.53],[.36,.45],[.5,.12]].map(([x,y])=>[x,y,z-(y-.12)*.12]);for(let i=0;i<5;i++)tube(p[i],p[i+1],.019,.019,grey)};
  for(const z of[HZ+.46,HZ+.37,HZ+.28])bar(z);for(const x of[-.36,-.13,.13,.36])tube([x,.45+(Math.abs(x)<.2?.08:0),HZ+.24],[x,.45+(Math.abs(x)<.2?.08:0),HZ+.45],.017,.017,grey)}
 at_('head');
  if(full){at_('head','head');
   if(H.g>=1)for(const x of[-.24,.24])tube([x,-.2,HZ+.64],[x,.18,HZ+.66],.022,.022,'#1b1d23');
   if(H.g>=2)tube([-.3,.37,HZ+.5],[.3,.37,HZ+.5],.024,.024,H.t);
   if(H.g>=3)for(const s of[-1,1])tube([s*.47,-.2,HZ+.3],[s*.5,.14,HZ+.42],.02,.02,H.t);
   if(H.g>=4)loft([0,-.34,HZ-.1],[0,-.4,HZ+.3],[[0,.22,.04],[1,.3,.05]],'#c9c4b8',{n:12,e:3});
   at_('head')}
 for(const[slot,G]of Object.entries(E)){const f=G.style?GEAR_SHAPES[G.style]:G.g>=3&&G.shop==null?GRADE_SHAPES[slot]:null;if(f){f({at_,tube,loft,blob,tone,HZ},G);at_('head')}}
  if(S.grade>=4)for(const [x,z]of[[-.12,.03],[0,.11],[.12,.03]])spike([x,0,HZ+(full?.7:.43)+z-.06],[x*1.4,0,HZ+(full?.84:.57)+z],.045,'#ffd45a');
 for(const id of[S.acc,S.wear])if(ACC_SHAPES[id]){at_('head');ACC_SHAPES[id]({at_,tube,loft,blob,tone},HZ);at_('head')}
 // 체형: 몸은 키·체중·피지컬을 따르고, 머리는 거의 그대로 둔다
 const hs=(S.ht??168)/170,wd=Math.max(.9,Math.min(1.16,Math.sqrt((S.wt??60)/60/hs))),B=S.body,bones=[],slots=[];
 const fit=v=>Math.max(.92,Math.min(1.18,v??1)),L=1+(S.leg??0)*.09,A=1+(S.arm??0)*.1,lift=.84*(L-1),head=1+(hs-1)*.2,neck=1.45;
 for(let m=0,i=0;i<V.length;i+=9){while(m+1<M.length&&M[m+1][0]<=i)m++;const[,bone,slot]=M[m],k=bone.slice(0,2);bones.push(bone);slots.push(slot);
  if(S.match)continue;
  if(k==='he'){V[i]*=head;V[i+1]*=head;V[i+2]=neck*hs*.97+(V[i+2]-neck)*head+lift*hs*.97;continue}
  const side=bone.endsWith('-1')?-1:1,cx=k==='to'?0:k==='ua'||k==='fa'||k==='cl'?side*.46:side*.17,f=fit({to:B.chest,ua:B.arm,fa:B.arm,th:B.thigh,sk:B.calf,cl:B.arm}[k]);
   if(k==='ua'||k==='fa'){V[i]=side*.34+(V[i]-side*.34)*A;V[i+2]=1.3+(V[i+2]-1.3)*A}else if(k==='cl'){V[i]+=.21*(A-1);V[i+2]-=.53*(A-1)}
   if(k==='th'||k==='sk'){if(V[i+2]>.14)V[i+2]=.14+(V[i+2]-.14)*(.84*L-.14)/.7}else if(k!=='ft')V[i+2]+=lift;
  V[i]=(cx*(k==='to'?1:fit(B.sh))+(V[i]-cx)*f)*wd;V[i+1]*=f*wd;V[i+2]*=hs*.97}
 return{v:new Float32Array(V),bones,slots};
}
// 그리기
const gc=document.createElement('canvas'),gl=gc.getContext('webgl',{antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
if(!gl)return;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(35633,`attribute vec3 p,n,c;uniform vec2 rot,size;uniform float scale,cz;varying vec3 vc;varying vec3 vn;varying float vz;
 vec3 turn(vec3 v){return vec3(v.x*rot.x-v.y*rot.y,v.x*rot.y+v.y*rot.x,v.z);}
 void main(){vec3 q=turn(p);vn=turn(n);vc=c;vz=q.z;gl_Position=vec4(q.x*scale*2./size.x,(q.z-cz-q.y*.12)*scale*2./size.y,-(q.y+q.z*.12)*.25,1);}`));
gl.attachShader(pr,sh(35632,`precision mediump float;varying vec3 vc,vn;varying float vz;
 void main(){vec3 n=normalize(vn);if(dot(n,vec3(0.,1.,.12))<0.)n=-n;
 float key=max(dot(n,normalize(vec3(-.45,.65,.6))),0.),sky=.5+.5*n.z,rim=pow(1.-abs(n.y),3.)*max(n.x,0.);
 vec3 amb=mix(vec3(.70,.62,.63),vec3(.82,.84,.9),sky),col=vc*(amb+key*vec3(.22,.2,.18))+rim*vec3(.08,.1,.16);
 col*=.9+.1*smoothstep(0.,.9,vz);gl_FragColor=vec4(col,1);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
['p','n','c'].forEach((a,i)=>{const l=gl.getAttribLocation(pr,a);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,36,i*12)});
const U=n=>gl.getUniformLocation(pr,n),cache=new Map();
function paintChibi(cv,S,yaw,scale,cz){
 const key=JSON.stringify(S);let mesh=cache.get(key);if(!mesh){if(cache.size>60)cache.clear();cache.set(key,mesh=build(S).v)}
 const w=cv.width,h=cv.height;if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(16640);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);
 gl.uniform2f(U('rot'),Math.cos(yaw),Math.sin(yaw));gl.uniform2f(U('size'),w,h);gl.uniform1f(U('scale'),scale*.93);gl.uniform1f(U('cz'),cz);gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
 const g=cv.getContext('2d');g.clearRect(0,0,w,h);
 const sx=w/2,sy=h/2+cz*scale*.93;g.save();g.translate(sx,sy);g.scale(1,.24);const r=g.createRadialGradient(0,0,0,0,0,scale*.62);r.addColorStop(0,'#0007');r.addColorStop(1,'#0000');g.fillStyle=r;g.beginPath();g.arc(0,0,scale*.62,0,7);g.fill();g.restore();
 g.drawImage(gc,0,0);
}
const gearSpec=e=>Object.fromEntries(Object.entries(e??{}).filter(x=>x[1]).map(([k,it])=>{const alt=altLook(it);if(alt)return[k,{c:alt.col,t:'#c9ced8',g:0,shop:-1,style:alt.style}];const g=it.shop!=null?0:it.g??0;return[k,{c:eqCol(it),t:it.shop!=null?'#c9ced8':['#9aa0aa','#e3e6ec','#b8c8e0','#b9974f','#c9a24a'][g],g,shop:it.shop,style:it.shop!=null?EQ.shop[it.shop][4]:undefined}]}));
// 선수 번호로 정해지는 얼굴 개성: 눈 모양·위치, 눈썹, 입술, 주근깨, 점
function faceTraits(q,fc,female){
 const h=Math.imul((q?.pid??1)+7,2654435761)>>>0,pick=(n,k)=>(h>>>n)%k,[w,t]=fc.eye??[1,1],[a,b]=[[1,1],[1.14,.88],[.9,1.1],[1.06,1.06],[1.1,.8]][pick(3,5)];
 return{iris:fc.iris,shape:[w*a,t*b*(female?1.06:.9)],dx:[.16,.175,.19][pick(7,3)],dz:[-.018,0,.016][pick(11,3)],female,
  thick:!female&&pick(15,2)===0,lip:female&&isAdult(q)&&pick(17,3)>0?['#d6455f','#b83250','#e8697a'][pick(19,3)]:null,
  freckle:pick(21,6)===0,mole:pick(24,7)===0}}
function specOf(e,q){
 const c=typeof charOf==='function'?charOf(q):null,grade=c?.grade??q?.grade??0,jersey=uniformOf(q)?.[0]??q?.kit?.shirt??UNIFORM.my[0];
 if(!Object.keys(e??{}).length&&q&&C?.inv)e=worn(q);
 const fc=natFace(q);
  const female=q?isFemale(q):true;
  return{eyes:faceTraits(q,fc,female),beard:q&&isFemale(q)?'none':fc.beard??'none',skin:cosValue(q,'skin')??c?.skin??fc.skin??'#fbd3b4',hair:cosValue(q,'haircolor')??c?.hair??fc.hair??'#4a2f1d',style:q?.look?.hair??c?.style??'tail',sex:female?'여':'남',ht:c?.ht??q?.ht,wt:c?.wt??q?.wt,grade,jersey,
  accent:grade?c?.accent??jersey:jersey,ears:c?.id==='harin',body:q?bodyOf(q):{},face:q?.expr,arm:q?.arm??0,leg:q?.leg??0,gear:gearSpec(e),...decoLook(q)};
}
{const m=model;model=(e,q)=>{if(!q){const k=Object.keys(e)[0];if(!k)return[];const b=[0,0,0];b.icon=[specOf(e,null),k];return[b]}
  const a=m(e,q);a.chibi=specOf(e,q);return a};
 const d=draw3d;draw3d=(cv,parts,yaw,scale,cz)=>parts.chibi?paintChibi(cv,parts.chibi,yaw,scale,cz):parts[0]?.icon?paintIcon(cv,...parts[0].icon):d(cv,parts,yaw,scale,cz)}
// 장비 아이콘: 캐릭터에서 해당 부위만 떼어 화면에 맞춘다
function paintIcon(cv,S,slot){
 const{v,slots}=build(S),out=[],lo=[9,9,9],hi=[-9,-9,-9];
 slots.forEach((t,i)=>{if(t!==slot||(slot!=='head'&&slot!=='claw'&&!S.gear?.[slot]?.style&&v[i*9]<0))return;const p=[...v.slice(i*9,i*9+9)];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}out.push(p)});
 const mid=lo.map((x,k)=>(x+hi[k])/2),size=Math.max(...hi.map((x,k)=>x-lo[k]),.1);
 render_(cv,new Float32Array(out.flatMap(p=>[p[0]-mid[0],p[1]-mid[1],p[2]-mid[2],...p.slice(3)])),.6,cv.width*.82/size,0);
}
function render_(cv,mesh,yaw,scale,cz){
 const w=cv.width,h=cv.height;if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(16640);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);
 gl.uniform2f(U('rot'),Math.cos(yaw),Math.sin(yaw));gl.uniform2f(U('size'),w,h);gl.uniform1f(U('scale'),scale);gl.uniform1f(U('cz'),cz);gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
 const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(gc,0,0);
}
// ── 경기 화면: 같은 모델을 관절(rig.js)에 붙여 움직인다
const mc=document.createElement('canvas'),mg=mc.getContext('webgl',{antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true}),mp=mg.createProgram(),mcache=new Map();
for(const[t,src]of[[35633,'attribute vec3 p,c;varying vec3 v;void main(){v=c;gl_Position=vec4(p,1);}'],[35632,'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1);}']]){const o=mg.createShader(t);mg.shaderSource(o,src);mg.compileShader(o);mg.attachShader(mp,o)}
mg.linkProgram(mp);mg.useProgram(mp);mg.enable(mg.DEPTH_TEST);mg.bindBuffer(mg.ARRAY_BUFFER,mg.createBuffer());
['p','c'].forEach((a,i)=>{const l=mg.getAttribLocation(mp,a);mg.enableVertexAttribArray(l);mg.vertexAttribPointer(l,3,mg.FLOAT,false,24,i*12)});
const add3=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// 뼈대 좌표계: 시작점, 축, 옆, 앞
function frame(A,B,side){const axis=sub(B,A),d=norm(axis),s=norm(add3(side,d,-dot3(side,d))),f=cross(d,s);return{A,axis,d,s,f,len:Math.hypot(...axis)||1}}
drawPlayer=function(){
 const d=lookPlayer(p),lift=p.z??0,K=gearSkin(p),CH=charOf(d),GR=d?.grade??0;
 fill(ring(p.x,p.y,0,.45*Math.max(.5,1-lift*.4)),'#0004');if(p==ctl&&!spectating)line(ring(p.x,p.y,0,.65),'#ffb000',2,true);
 if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);if(GR>=4&&CH)line(ring(p.x,p.y,.04,.62+Math.sin(time*4)*.04),CH.accent,3,true);
 const S=specOf(gearOf(p),d??p);S.gear=gearSpec(gearOf(p));S.match=1;S.face=faceState(p);S.jersey=S.accent=K.shirt;if(CH?.accent&&GR)S.accent=CH.accent;if(!CH){S.skin=natFace(d).skin??K.skin;S.hair=K.hair??S.hair}
 const key=JSON.stringify(S);let mesh=mcache.get(key);if(!mesh){if(mcache.size>160)mcache.clear();Q=.5;mcache.set(key,mesh=build(S));Q=1}
 const J=simulate(p),j=k=>J[k].slice(0,3),right=[Math.sin(p.h),-Math.cos(p.h),0],fwd=[Math.cos(p.h),Math.sin(p.h),0],gw=girth(p),B=S.body,hand=p.hd>0?1:-1,bones={};
 const pair=(A0,B0,A,B_)=>[frame(A0,B0,[1,0,0]),frame(A,B_,right)];
 bones.torso=pair([0,0,.86],[0,0,1.3],j('hip'),j('chest'));
 bones.head=pair([0,0,1.45],[0,0,1.86],add3(j('chest'),sub(j('head'),j('chest')),.45),j('head'));
 for(const m of[-1,1]){const s=-m,hip=add3(j('hip'),right,m*.14*gw),kn=j('kn'+s),ft=j('ft'+s);
  bones['ua'+m]=pair([m*.34,0,1.3],[m*.46,0,1.02],j('sh'+s),j('el'+s));bones['fa'+m]=pair([m*.46,0,1.02],[m*.55,.03,.77],j('el'+s),j('ha'+s));
  bones['th'+m]=pair([m*.13,0,.86],[m*.17,0,.5],hip,kn);bones['sk'+m]=pair([m*.17,0,.5],[m*.17,0,.1],kn,ft);
  bones['ft'+m]=pair([m*.17,0,.1],[m*.17,0,.5],ft,add3(ft,[0,0,1],.4))}
 bones.claw=pair([.46,0,1.02],[.55,.03,.77],j('el'+hand),j('ha'+hand));if(hand>0)bones.claw[1].s=bones.claw[1].s.map(v=>-v);
 const fit=v=>Math.max(.92,Math.min(1.18,v??1)),W_={to:fit(B.chest),ua:fit(B.arm),fa:fit(B.arm),th:fit(B.thigh),sk:fit(B.calf),cl:fit(B.arm)},L=norm([-.4,-.5,.75]);
 const{v}=mesh,out=new Float32Array(v.length/9*6),T=g.getTransform(),cw=g.canvas.width,ch=g.canvas.height;let x0=cw,y0=ch,x1=0,y1=0;
 for(let i=0,o=0;i<v.length;i+=9,o+=6){const bone=mesh.bones[i/9],k=bone.slice(0,2),[r,w]=bones[bone];
  const q=[v[i]-r.A[0],v[i+1]-r.A[1],v[i+2]-r.A[2]],t=dot3(q,r.d),sc=k==='he'?.7:(W_[k]??1)*gw*.98,along=k==='he'||k==='ft'?t*sc:t*w.len/r.len;
  const P=add3(add3(add3(w.A,w.d,along),w.s,dot3(q,r.s)*sc),w.f,dot3(q,r.f)*sc);P[2]=Math.max(.02,P[2]);
  const n=[v[i+3],v[i+4],v[i+5]];let N=add3(add3([0,0,0],w.d,dot3(n,r.d)),w.s,dot3(n,r.s));N=add3(N,w.f,dot3(n,r.f));
  if(dot3(N,sub(eye,P))<0)N=[-N[0],-N[1],-N[2]];
  const c=cam(P),[sx,sy]=scr(c),px=T.a*sx+T.e,py=T.d*sy+T.f,lit=.72+.34*Math.max(0,dot3(N,L));
  x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);
  out[o]=px/cw*2-1;out[o+1]=1-py/ch*2;out[o+2]=c[2]/150-1;for(let n_=0;n_<3;n_++)out[o+3+n_]=Math.min(1,v[i+6+n_]*lit)}
 x0=Math.max(0,Math.floor(x0)-1);y0=Math.max(0,Math.floor(y0)-1);x1=Math.min(cw,Math.ceil(x1)+1);y1=Math.min(ch,Math.ceil(y1)+1);
 if(x1<=x0||y1<=y0||cam(j('chest'))[2]<.5)return;
 if(mc.width!==cw||mc.height!==ch){mc.width=cw;mc.height=ch}
 mg.viewport(0,0,cw,ch);mg.clearColor(0,0,0,0);mg.clear(16640);mg.bufferData(mg.ARRAY_BUFFER,out,mg.DYNAMIC_DRAW);mg.drawArrays(mg.TRIANGLES,0,out.length/6);
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(mc,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);g.restore();
};
for(const k in icons)delete icons[k];
window.paintChibi=paintChibi;window.chibiSpec=specOf;
if(appScreen==='manager')render();
})();
