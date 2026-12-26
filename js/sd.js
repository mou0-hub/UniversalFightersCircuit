// 감독 모드 SD 로우폴리 캐릭터 (약 2.8등신). 역할별 장비, 장착 등급에 따라 레이어가 늘어난다. 마지막에 불러옵니다
const SD_ROLE={
 striker:{name:'스트라이커',hair:'#d98a9a',style:'tail',band:1,blade:[.5,.075],pad:.6},
 commander:{name:'커맨더',hair:'#2e2a28',style:'short',armband:1,blade:[.7,.065],pad:.8},
 fighter:{name:'파이터',hair:'#5a3a28',style:'crop',guard:1,blade:[.55,.1],pad:1.35},
 hustler:{name:'허슬러',hair:'#8a5a34',style:'bob',band:1,knee:1,blade:[.6,.08],pad:.9},
 keeper:{name:'골키퍼',hair:'#4a5266',style:'bob',helmet:1,knee:1,chest:1,blade:[.62,.14],pad:1.2}};
const sdRole=q=>SD_ROLE[q?.gk?'keeper':{커맨더:'commander',파이터:'fighter',허슬러:'hustler'}[q?.tend]??'striker'];
function hairBoxes(st){if(st==='buzz')return[[0,-.03,.35,.76,.68,.05]];const b_=[[0,-.03,.35,.79,.7,.14],[0,.31,.26,.76,.06,.12],[0,-.31,.06,.78,.1,.56],[-.385,-.06,.08,.06,.52,.48],[.385,-.06,.08,.06,.52,.48]],two=f=>[f(-1),f(1)];
 const x={tail:[[.36,-.4,.3,.3,.3,.3],[.54,-.34,.02,.24,.24,.42],[.6,-.3,-.28,.16,.16,.3]],long:[[0,-.34,-.46,.98,.12,.7],...two(s=>[s*.45,.1,-.34,.15,.34,.9])],bob:two(s=>[s*.43,.02,-.2,.17,.5,.36]),twin:[...two(s=>[s*.55,-.1,.18,.3,.28,.3]),...two(s=>[s*.66,-.08,-.22,.22,.22,.55])],
  bun:[[0,-.1,.54,.4,.36,.3],[0,-.1,.73,.22,.2,.1]],spike:[[-.22,0,.48,.18,.2,.18],[.05,-.08,.52,.2,.2,.24],[.26,.08,.46,.16,.18,.16]],side:[[.16,.33,.2,.42,.05,.18]],swept:[[-.12,.3,.45,.5,.2,.14],[.22,.33,.2,.3,.05,.2]],
  braid:[[.44,.06,-.12,.2,.2,.24],[.47,.14,-.37,.18,.18,.22],[.49,.2,-.58,.14,.14,.18]],afro:[[0,-.02,.46,.92,.82,.26],...two(s=>[s*.44,-.06,.2,.16,.6,.4])],mohawk:[[0,-.02,.52,.16,.66,.24]]}[st]??[];
 // 뾰족한 앞머리 가닥: 7번째 값은 위쪽 배율(클수록 아래가 뾰족)
 const locks=[[-.27,.345,.17,.08,.05,.2,2.4],[-.07,.35,.21,.09,.05,.13,2.2],[.13,.35,.19,.08,.05,.17,2.4],[.3,.34,.21,.06,.05,.13,2]];
 return st==='mohawk'?[b_[0],...x]:[...b_,...x,...(st==='swept'?[]:locks)]}
const sdOn=()=>C?.mode==='manager';
const muted=h=>{const n=parseInt(h.slice(1),16),c=[16,8,0].map(s=>n>>s&255),m=(c[0]+c[1]+c[2])/3;return'#'+c.map(v=>(v*.72+m*.28|0).toString(16).padStart(2,'0')).join('')};
const gradeOf=(e,s)=>e[s]?.g??-1,trimOf=(e,s)=>EQ.grade[Math.max(0,gradeOf(e,s))][1];
// ── 선수·장비 화면 모델 (z 방향 상자)
{const base=model;model=(e,q)=>{if(!sdOn())return base(e,q);
 const R=sdRole(q),o=[],CH=charOf(q),GR=q?.grade??0,AC=CH?.accent??'#e9ebee',skin=cosValue(q,'skin')??CH?.skin??'#f0c4a0',hair=cosValue(q,'haircolor')??CH?.hair??R.hair,shirt=cosValue(q,'shirt')??muted(q?.kit?.shirt??'#3d6da8'),pants=cosValue(q,'pants')??'#3a4152',white='#e9ebee',dark='#2b2f38';
 const B_=(x,y,z,w,d,h,c,top=1,dy=0)=>o.push([x,y,z,[[-h/2,w*.707,d*.707],[h/2,w*.707*top,d*.707*top,dy]],c,4]);
 for(const s of[-1,1]){B_(s*.16,.04,.07,.21,.3,.14,white);B_(s*.16,0,.27,.17,.18,.28,white);B_(s*.16,0,.34,.175,.185,.04,shirt);B_(s*.16,0,.47,.18,.19,.22,skin);
  if(R.knee||gradeOf(e,'bottom')>=0)B_(s*.16,.02,.46,.2,.22,.11,e.bottom?trimOf(e,'bottom'):dark);B_(s*.15,0,.63,.24,.25,.27,pants);
  if(gradeOf(e,'shoe')>=1)B_(s*.16,.04,.03,.225,.32,.05,trimOf(e,'shoe'))}
 B_(0,0,1.02,.56,.34,.54,shirt,1.08);for(const x of[-.17,0,.17])B_(x,.178,1.02,.035,.01,.52,white);
 if(R.chest)B_(0,.19,1.03,.4,.05,.36,dark);if(gradeOf(e,'top')>=2)B_(0,.2,1.14,.3,.03,.09,trimOf(e,'top'));
 for(const s of[-1,1]){B_(s*.37,0,1.14,.19,.24,.24,shirt);const w=.21*R.pad;B_(s*.37,0,1.29,w,.28*R.pad,.11,e.top?trimOf(e,'top'):white,.75);
  if(gradeOf(e,'top')>=3)B_(s*.39,0,1.37,w*.8,.22,.06,trimOf(e,'top'),.6);B_(s*.4,.02,.91,.14,.16,.24,skin);B_(s*.4,.04,.73,.15,.17,.14,dark)}
 if(R.armband)B_(-.37,0,1.12,.2,.25,.07,'#e8b020');
 // 팔뚝 장착 건틀릿과 나무 날
 const[len,w]=R.blade,c=gradeOf(e,'claw');B_(.41,.05,.86,.2,.22,.24,c>=0?trimOf(e,'claw'):white);B_(.41,.05,.8,.21,.23,.05,dark);
 o.push([.43,.1,.8,[[-len*.75,w*.9*.707,.04,len*.5],[0,w*.55*.707,.04,.02]],'#c8a06a',4]);
 if(c>=2)B_(.43,.18,.68,w+.02,.09,.05,trimOf(e,'claw'));
 // 큰 머리, 네모 눈, 볼터치
 B_(0,0,1.76,.74,.64,.66,skin);
 for(const s of[-1,1]){B_(s*.17,.325,1.74,.09,.012,.13,'#3a2018');B_(s*.19,.333,1.77,.028,.008,.035,'#fff');B_(s*.25,.325,1.62,.1,.01,.05,'#f0a49c')}
 B_(0,.325,1.57,R.guard?.16:.1,.01,R.guard?.05:.03,R.guard?'#dfe4ea':'#8a3f3a');
 B_(0,0,1.37,.23,.21,.24,skin);
 const acc=cosValue(q,'acc');
 if(acc==='eyeblack')for(const s of[-1,1])B_(s*.19,.335,1.66,.13,.012,.03,'#15151a');
 if(acc==='guard')B_(0,.338,1.57,.17,.012,.05,'#eef1f5');
 if(acc==='tape')for(const s of[-1,1])B_(s*.4,.04,.815,.165,.185,.05,'#f2f0ea');
 for(const [x,y,z,w,d,h,top] of hairBoxes(q?.look?.hair??CH?.style??R.style))B_(x,y,1.76+z,w,d,h,hair,top);
 // 등급이 높을수록 눈매, 장식, 포인트 색이 늘어난다
 if(CH?.sex==='여')for(const s of[-1,1])B_(s*.19,.336,1.82,.13,.008,.025,'#2a1810');
 if(CH?.sex==='남')for(const s of[-1,1])B_(s*.17,.337,1.855,.15,.008,.04,'#3a2418');
 if(GR>=1)B_(0,.18,1.27,.26,.012,.05,AC);
 if(GR>=2){B_(.22,.35,2.02,.09,.01,.12,AC);for(const s of[-1,1])B_(s*.15,.34,1.71,.022,.008,.025,'#fff')}
 if(GR>=3){B_(.29,.35,2.12,.16,.012,.05,'#fff');for(const s of[-1,1]){B_(s*.41,.02,1.6,.04,.06,.08,AC);B_(s*.37,0,1.31,.27,.34,.13,AC,.7);B_(s*.4,.05,.89,.19,.22,.2,AC);B_(s*.16,.205,.07,.22,.012,.11,AC)}
  for(const x of[-.17,.17])B_(x,.184,1.02,.05,.01,.52,AC)}
 if(GR>=4){B_(0,.19,1.08,.13,.012,.13,AC);for(const s of[-1,1]){B_(s*.47,0,1.43,.13,.2,.16,'#fff',.35);B_(s*.31,.33,1.56,.09,.05,.14,AC)}B_(0,.195,1.08,.06,.012,.06,'#fff');for(const s of[-1,1])B_(s*.17,.12,.34,.2,.2,.03,AC)}
 if(!CH&&R.band&&!e.head)B_(0,.345,2.01,.8,.011,.075,white);
 if(R.helmet||gradeOf(e,'head')>=0){const hc=e.head?trimOf(e,'head'):white;B_(0,-.02,2.17,.84,.74,.2,white,.78);B_(0,-.02,2.3,.2,.6,.07,hc);for(const s of[-1,1])B_(s*.43,0,1.84,.08,.3,.34,white);
  if(R.helmet){for(const z of[1.93,1.53,1.4])B_(0,.4,z,.8,.03,.035,'#8b929c');for(const x of[-.38,-.13,.13,.38])B_(x,.4,1.66,.03,.03,.56,'#8b929c')}}
 if(q?.ht){const hs=q.ht/176,gw=((q.wt??70)/70/hs)**.85;for(const k of o){
  // 머리(얼굴·머리카락·헬멧)는 체형과 상관없이 같은 크기. 목 높이를 따라 위아래로만 옮긴다
  const head=k[2]>=1.49&&!(Math.abs(k[0])>.38&&Math.abs(k[1])<.1&&k[2]<1.7);
  if(head){k[2]+=1.5*(hs-1);continue}
  k[0]*=gw;k[1]*=gw;k[2]*=hs;k[3]=k[3].map(([z,x,y,d=0])=>[z*hs,x*gw,y*gw,d*gw])}}
 o.sd=true;return o}}
// 큰 면 위의 눈·줄무늬가 가려지지 않도록 상자 단위로 뒤에서 앞으로 그린다
{const base=draw3d;draw3d=function(cv,parts,yaw,scale,cz){
 if(!parts.sd)return base(cv,parts,yaw,scale,cz);
 const g=cv.getContext('2d'),c=Math.cos(yaw),n=Math.sin(yaw),P=(x,y,z)=>{const X=x*c-y*n,Y=x*n+y*c;return[cv.width/2+X*scale,cv.height/2-(z-cz-Y*.18)*scale]};
 const list=parts.map(([x,y,z,rings,col],i)=>{const [a,b_]=rings,flat=b_[2]<.012||a[2]<.012,hair=y<-.2&&z>1.4;
  const face_=flat&&y>.15;
  return{hide:face_&&c<=.2,key:x*n+y*c+z*.35+(face_?1:0)+(hair?-.5*c:0),i,x,y,z,rings,col}}).filter(k=>!k.hide).sort((a,z)=>a.key-z.key||a.i-z.i);
 g.clearRect(0,0,cv.width,cv.height);
 for(const{x,y,z,rings,col}of list){const h=parseInt(col.length<7?[...col.slice(1)].map(d=>d+d).join(''):col.slice(1),16);
  const [lo,hi]=rings,hz=(hi[0]-lo[0])/2,thin=Math.min(hz,lo[1]*.707,lo[2]*.707)<.032;
  const at=u=>{const k=(u+1)/2,m=i=>(lo[i]??0)+((hi[i]??0)-(lo[i]??0))*k;return[m(0),m(1)*.707,m(2)*.707,m(3)]};
  // 얇은 장식은 상자, 나머지는 모서리를 깎은 다면체. 큰 덩어리(머리, 몸통)는 면을 더 나눈다
  const big=!thin&&hz>.15&&lo[1]>.3,bands=thin?[[-1,1],[1,1]]:big?[[-1,.62],[-.82,.88],[-.45,1],[.1,1.035],[.55,.99],[.84,.87],[1,.6]]:[[-1,.72],[-.68,1],[.68,1],[1,.72]];
  const R=bands.map(([u,s])=>{const [dz,hw,hd,dy]=at(u),c_=thin?0:Math.min(hw,hd)*(big?.5:.42),W_=hw*s,D=hd*s,q=c_*s;
   const pts=thin?[[W_,D],[-W_,D],[-W_,-D],[W_,-D]]:big?[[W_,D-q],[W_-q*.3,D-q*.3],[W_-q,D],[-W_+q,D],[-W_+q*.3,D-q*.3],[-W_,D-q],[-W_,-D+q],[-W_+q*.3,-D+q*.3],[-W_+q,-D],[W_-q,-D],[W_-q*.3,-D+q*.3],[W_,-D+q]]:[[W_,D-q],[W_-q,D],[-W_+q,D],[-W_,D-q],[-W_,-D+q],[-W_+q,-D],[W_-q,-D],[W_,-D+q]];
   return pts.map(([px,py])=>[x+px,y+dy+py,z+dz])});
  const mid=[x,y+((lo[3]??0)+(hi[3]??0))/2,z+(lo[0]+hi[0])/2];
  const face=q=>{const m=[0,1,2].map(i=>q.reduce((s,p)=>s+p[i],0)/q.length),e1=q[1].map((v,i)=>v-q[0][i]),e2=q[2].map((v,i)=>v-q[0][i]);
   let N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];if(N[0]*(m[0]-mid[0])+N[1]*(m[1]-mid[1])+N[2]*(m[2]-mid[2])<0)N=N.map(v=>-v);
   const l=Math.hypot(...N)||1,nx=(N[0]*c-N[1]*n)/l,ny=(N[0]*n+N[1]*c)/l,nz=N[2]/l;if(ny+nz*.18<=0)return;
   const k=.6+.52*Math.max(0,-nx*.45+ny*.62+nz*.64);
   g.beginPath();q.forEach((p,i)=>g[i?'lineTo':'moveTo'](...P(...p)));g.closePath();g.fillStyle=g.strokeStyle=`rgb(${[16,8,0].map(s=>Math.min(255,(h>>s&255)*k)|0)})`;g.lineWidth=.8;g.fill();g.stroke()};
  const M=R[0].length;for(let r=0;r<R.length-1;r++)for(let i=0;i<M;i++){const j=(i+1)%M;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
  face(R[0]);face(R.at(-1))}
}}
// ── 경기 화면: 관절을 SD 비율로 옮겨 상자로 그린다
{const base=drawPlayer;drawPlayer=function(){
 if(!sdOn())return base();
 const d=C.players.find(x=>x.pid===p.pid),R=sdRole(d??p),e=gearOf(p),CH=charOf(d),GR=d?.grade??0,K={...gearSkin(p),...(CH&&{skin:cosValue(d,'skin')??CH.skin})},J=simulate(p),lift=p.z??0,hs=hr(p),gw=girth(p),parts=[];
 fill(ring(p.x,p.y,0,.5),'#0004');if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);
 const v=k=>{const q=J[k].slice(0,3),z=q[2]-lift,h=.72*hs;q[2]=lift+(z<h?z*.72:h*.72+(z-h)*.8);return q};
 const add=(a,z,w,t,c)=>parts.push([a,z,w,t,c]),mid=(a,z,t)=>a.map((x,i)=>x+(z[i]-x)*t),up=(a,n)=>[a[0],a[1],a[2]+n],f=[Math.cos(p.h),Math.sin(p.h),0],l=[-f[1],f[0],0],mv=(a,x,y)=>[a[0]+f[0]*x+l[0]*y,a[1]+f[1]*x+l[1]*y,a[2]];
 const hip=v('hip'),ch=v('chest'),hd=v('head');
 add(mid(hip,ch,-.15),mid(hip,ch,.15),.44*gw,.3,K.pants);add(mid(hip,ch,.15),mid(hip,ch,1.12),.54*gw,.34,K.shirt);
 for(const y of[-.14,.14])add(mv(mid(hip,ch,.2),.18,y),mv(mid(hip,ch,1.05),.18,y),.035,.02,'#e9ebee');
 const h0=up(hd,-.2),h1=up(hd,.34),hair=cosValue(d,'haircolor')??CH?.hair??R.hair;add(mid(hip,ch,1.02),up(h0,.06),.22,.2,K.skin);add(h0,h1,.62,.56,K.skin);
 for(const [x,y,z,w,dd,h] of hairBoxes(d?.look?.hair??CH?.style??R.style)){const c0=mv(mid(h0,h1,.5),y*.84,x*.84);add(up(c0,(z-h/2)*.84),up(c0,(z+h/2)*.84),w*.84,dd*.84,hair)}
 for(const s of[-1,1])add(mv(mid(h0,h1,.38),.29,s*.13),mv(mid(h0,h1,.6),.29,s*.13),GR>=2?.09:.075,.02,'#3a2018');
 if(GR>=3){add(up(ch,.08),up(ch,.14),.6*gw,.38,CH.accent)}
 if(GR>=4)line(ring(p.x,p.y,.04,.62+Math.sin(time*4)*.04),CH.accent,3,true);
 if(!CH&&R.band)add(mid(h0,h1,.76),mid(h0,h1,.86),.68,.62,'#e9ebee');
 if(R.helmet||e.head){add(mid(h0,h1,.86),mid(h0,h1,1.26),.7,.64,'#e9ebee');add(mid(h0,h1,1.2),mid(h0,h1,1.34),.18,.5,e.head?trimOf(e,'head'):K.shirt);
  if(R.helmet)for(const t of[.12,.4])add(mv(mid(h0,h1,t),.34,-.3),mv(mid(h0,h1,t),.34,.3),.035,.035,'#8b929c')}
 for(const s of[1,-1]){const sh=v('sh'+s),el=v('el'+s),ha=v('ha'+s),kn=v('kn'+s),ft=v('ft'+s);
  add(sh,mid(sh,el,.75),.19,.19,K.shirt);add(mid(sh,el,.75),ha,.14,.14,K.skin);add(mid(el,ha,.75),mid(el,ha,1.12),.17,.17,'#2b2f38');
  add(up(sh,.02),up(sh,.14),.23*R.pad,.27*R.pad,e.top?trimOf(e,'top'):'#e9ebee');
  add(mv(hip,0,s*.14*gw),kn,.23,.23,K.pants);add(up(kn,-.07),up(kn,.07),.19,.19,K.skin);add(kn,mid(kn,ft,.45),.17,.17,K.skin);add(mid(kn,ft,.45),ft,.18,.18,'#e9ebee');add(mv(ft,-.11,0),mv(ft,.2,0),.22,.14,K.shoe);
  if(R.knee||e.bottom)add(mid(hip,kn,.86),mid(kn,ft,.12),.2,.2,e.bottom?trimOf(e,'bottom'):'#2b2f38')}
 const el=v('el'+p.hd),ha=v('ha'+p.hd),u=unit(sub(ha,el)),[len,w]=R.blade,at=a=>{const q=ha.map((x,i)=>x+u[i]*a);q[2]=Math.max(.07,q[2]);return q};
 add(mid(el,ha,.25),mid(el,ha,1.1),.22,.22,e.claw?trimOf(e,'claw'):'#e9ebee');add(at(.02),at(W[p.g]*len*1.5+.25),w*1.6,.07,'#c8a06a');
 const far=q=>{const m=sub(mid(q[0],q[1],.5),eye);return dot(m,m)};parts.sort((a,z)=>far(z)-far(a)).forEach(q=>lowbox(...q,l));
}}
// 경기 화면용 다면체: 가까운 선수의 큰 부위만 모서리를 깎고, 작거나 먼 것은 상자로 그려 부담을 줄인다
const SD_LIGHT=unit([-.4,-.5,.75]);
function lowbox(A,B,wa,wb,col,ref){
 if(Math.min(wa,wb)<.1||cam(A)[2]>24)return box(A,B,wa,wb,col,ref);
 const d=unit(sub(B,A)),k=dot(ref,d),u=unit(ref.map((v,i)=>v-d[i]*k+(i==2?1e-4:0))),v=cross(d,u),big=wa>.45,h=parseInt(col.length<7?[...col.slice(1)].map(x=>x+x).join(''):col.slice(1),16);
 const R=(big?[[0,.7],[.17,.97],[.5,1.03],[.83,.96],[1,.66]]:[[0,.74],[.2,1],[.8,1],[1,.74]]).map(([t,s])=>{const o=A.map((x,i)=>x+(B[i]-x)*t),a=wa/2*s,b_=wb/2*s,q=Math.min(a,b_)*.45;
  return[[a,b_-q],[a-q,b_],[-a+q,b_],[-a,b_-q],[-a,-b_+q],[-a+q,-b_],[a-q,-b_],[a,-b_+q]].map(([x,y])=>o.map((c,i)=>c+u[i]*x+v[i]*y))});
 const mid=A.map((x,i)=>(x+B[i])/2);
 const face=q=>{const m=[0,1,2].map(i=>q.reduce((s,p_)=>s+p_[i],0)/q.length);let N=cross(sub(q[1],q[0]),sub(q[2],q[0]));if(dot(N,sub(m,mid))<0)N=N.map(x=>-x);
  if(dot(N,sub(eye,m))<=0)return;const l=.62+.5*Math.max(0,dot(unit(N),SD_LIGHT));
  path(q,true);g.fillStyle=g.strokeStyle=`rgb(${[16,8,0].map(s=>Math.min(255,(h>>s&255)*l)|0)})`;g.lineWidth=.7;g.fill();g.stroke()};
 for(let r=0;r<R.length-1;r++)for(let i=0;i<8;i++){const j=(i+1)%8;face([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}
 face(R[0]);face(R.at(-1));
}
