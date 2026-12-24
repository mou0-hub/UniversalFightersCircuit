// 경기 화면도 선수 화면과 같은 디테일(둥근 팔다리, 얼굴, 장비 장식)로 그리고, 머리 위에 이름을 띄운다.
// 관절 위치(rig.js)를 따라가므로 모든 동작이 그대로 움직인다. 마지막에 불러옵니다
const HD={light:unit([-.4,-.5,.75]),rgb:{}};
const rgbOf=h=>HD.rgb[h]??=(v=>[v>>16&255,v>>8&255,v&255])(parseInt(h.length<7?[...h.slice(1)].map(d=>d+d).join(''):h.slice(1),16));
const va=(a,b_,k=1)=>[a[0]+b_[0]*k,a[1]+b_[1]*k,a[2]+b_[2]*k];
drawPlayer=function(){
 const lift=p.z??0;
 fill(ring(p.x,p.y,0,.45*Math.max(.5,1-lift*.4)),'#0004');if(p==ctl&&!spectating)line(ring(p.x,p.y,0,.65),'#ffb000',2,true);
 if(p.brace>time)line(ring(p.x,p.y,.05,.85),'#2e8bff',4,true);
 const R=simulate(p),B_=bodyOf(lookPlayer(p)),off=k=>/^(sh|el|ha)/.test(k)?(k.endsWith('-1')?-1:1)*(B_.sh-1)*.34:0,v=k=>{const o=off(k);return[R[k][0]-Math.sin(p.h)*o,R[k][1]+Math.cos(p.h)*o,R[k][2]]},K=gearSkin(p),e=gearOf(p),gw=girth(p),faces=[];
 const left=[-Math.sin(p.h),Math.cos(p.h),0],fwd=[Math.cos(p.h),Math.sin(p.h),0],grade=s=>EQ.grade[e[s]?.g??0][1];
 const depth=cam(v('chest'))[2],N=depth<22?9:6; // 멀면 면 수를 줄인다
 function loft(A,B_,rings,col,n=N){
  const axis=sub(B_,A),d=unit(Math.hypot(...axis)>1e-4?axis:[0,0,1]),k=dot(left,d);
  const s=unit(left.map((x,i)=>x-d[i]*k+(i==2?1e-4:0))),t=cross(d,s),base=rgbOf(col);
  const C_=rings.map(([u])=>va(A,axis,u)),P_=rings.map(([,rx,ry],r)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*6.2832/n;return va(va(C_[r],s,Math.cos(a)*rx*gw),t,Math.sin(a)*(ry??rx)*gw)}));
  const face=(q,out)=>{const m=[0,1,2].map(i=>q.reduce((sum,x)=>sum+x[i],0)/q.length),see=sub(eye,m),nr=out??sub(m,m);
   if(dot(nr,see)<=0)return;const l=Math.hypot(...nr)||1,lit=.62+.48*Math.max(0,dot(nr,HD.light)/l);
   faces.push([dot(see,see),q,`rgb(${base.map(c=>Math.min(255,c*lit)|0)})`])};
  for(let r=0;r<rings.length-1;r++){const axisMid=va(C_[r],sub(C_[r+1],C_[r]),.5);
   for(let i=0;i<n;i++){const j=(i+1)%n,q=[P_[r][i],P_[r][j],P_[r+1][j],P_[r+1][i]],m=va(va(q[0],sub(q[2],q[0]),.5),[0,0,0]);face(q,sub(m,axisMid))}}
  const dir=Math.sign(dot(sub(C_.at(-1),C_[0]),d))||1;
  face(P_[0],d.map(x=>-x*dir));face(P_.at(-1),d.map(x=>x*dir));
 }
 const tube=(A,B_,a,b_,col,n)=>loft(A,B_,[[0,a,a],[.5,(a+b_)*.53],[1,b_,b_]],col,n);
 const ball=(c,rx,ry,h,col,up=[0,0,1],n)=>loft(va(c,up,-h),va(c,up,h),[[0,rx*.45,ry*.45],[.2,rx*.86,ry*.86],[.5,rx,ry],[.8,rx*.86,ry*.86],[1,rx*.4,ry*.4]],col,n);
 // 몸통: 골반 → 허리 → 넓은 어깨
 const hip=v('hip'),chest=v('chest'),head=v('head'),up=unit(sub(head,chest)),k=dot(fwd,up),front=unit(fwd.map((x,i)=>x-up[i]*k));
 loft(hip,chest,[[-.14,.24,.16],[.08,.26,.175]],K.pants);
 loft(hip,chest,[[.08,.27,.18],[.15,.27,.18]],'#20222b');
 loft(hip,chest,[[.15,.25*B_.waist,.17*B_.waist],[.45,.26*B_.waist,.175],[.9,.37*B_.chest,.21*B_.chest],[1.12,.35*B_.sh,.19],[1.27,.16,.12]],K.shirt);
 if(e.top){const c=va(va(hip,sub(chest,hip),.9),front,.21*gw);ball(c,.08,.03,.09,grade('top'),up,6)}
 // 머리와 얼굴
 const face_=va(head,up,.06),side=unit(cross(up,front)),at=(f,s,u)=>va(va(va(face_,front,f),side,s),up,u);
 tube(va(chest,up,.08),va(head,up,-.1),.09,.085,K.skin,6);
 ball(face_,.22,.21,.23,K.skin,up,10);
 if(dot(front,sub(eye,face_))>0){for(const s of[-1,1]){ball(at(.2*gw,s*.085*gw,.02),.03,.02,.028,'#22222c',up,5);ball(at(.19*gw,s*.085*gw,.085),.055,.02,.016,K.hair,up,4)}
  ball(at(.215*gw,0,-.04),.028,.028,.035,'#d99e76',up,5);ball(at(.195*gw,0,-.11),.055,.012,.012,'#8a3f3a',up,4)}
 for(const s of[-1,1])ball(at(0,s*.215*gw,0),.035,.045,.055,K.skin,up,5);
 const style=lookPlayer(p)?.look?.hair??(B_.female?'tail':'short');
 if(e.head){const c=eqCol(e.head);loft(va(face_,up,.04),va(face_,up,.27),[[0,.245,.238],[.5,.232,.225],[.85,.16,.155],[1,.05,.05]],c,10);
  for(const s of[-1,1])ball(at(-.02,s*.215*gw,-.01),.06,.04,.09,c,up,6);loft(va(face_,up,.15),va(face_,up,.175),[[0,.24,.232],[1,.228,.22]],grade('head'),10)}
 else if(style!=='buzz')loft(va(va(face_,front,-.02),up,.09),va(va(face_,front,-.03),up,.27),[[0,.235,.22],[.55,.2,.19],[1,.09,.09]],K.hair,10);
 if(style==='tail')tube(at(-.2,0,.06),at(-.34,0,-.3),.085,.03,K.hair,6);if(style==='long')tube(at(-.14,0,.06),at(-.18,0,-.34),.2,.13,K.hair,8);
 // 팔다리
 for(const s of[1,-1]){
  const sh=v('sh'+s),el=v('el'+s),ha=v('ha'+s),kn=v('kn'+s),ft=v('ft'+s);
  ball(sh,.125,.125,.12,K.shirt);tube(sh,el,.11*B_.arm,.085*B_.arm,K.shirt);tube(el,ha,.088*B_.arm,.062*B_.arm,K.skin);
  ball(ha,.082,.09,.09,K.skin);
  if(e.claw&&s===p.hd){tube(va(el,sub(ha,el),.2),va(el,sub(ha,el),1.1),.14,.12,eqCol(e.claw));tube(va(el,sub(ha,el),.82),va(el,sub(ha,el),.9),.135,.135,grade('claw'))}
  if(e.top){ball(va(sh,[0,0,.05]),.17,.17,.11,eqCol(e.top));ball(va(sh,[0,0,.13]),.11,.11,.035,grade('top'))}
  tube(hip.map((x,i)=>x+left[i]*s*.14*gw),kn,.14*B_.thigh,.103*B_.thigh,K.pants);tube(kn,ft,.106*B_.calf,.072*B_.calf,K.pants);
  if(e.bottom){tube(va(kn,[0,0,.12]),va(kn,[0,0,-.12]),.125*B_.calf,.115*B_.calf,eqCol(e.bottom));ball(va(kn,fwd,.09*gw),.07,.05,.085,grade('bottom'))}
  const toe=va(va(ft,fwd,.2),[0,0,-.02]),heel=va(va(ft,fwd,-.11),[0,0,0]);
  loft(heel,toe,[[0,.095,.09],[.4,.12,.11],[.8,.115,.075],[1,.07,.04]],K.shoe,N);
  loft(va(heel,[0,0,-.08]),va(toe,[0,0,-.06]),[[0,.115,.025],[.6,.13,.025],[1,.08,.02]],e.shoe?grade('shoe'):'#e9edf5',6);
 }
 // 팔뚝 장착 클로: 손목 보호대와 날
 const el=v('el'+p.hd),ha=v('ha'+p.hd),u=unit(sub(ha,el)),len=W[p.g]+.2,flat=Math.hypot(u[0],u[1])||1,side2=[-u[1]/flat,u[0]/flat,0];
 const tip=(a,o=0)=>{const q=va(va(ha,u,len*a),side2,o);q[2]=Math.max(.06,q[2]);return q};
 tube(va(el,sub(ha,el),.3),va(el,sub(ha,el),1.08),.125,.11,'#30333d');
 tube(va(el,sub(ha,el),.45),va(el,sub(ha,el),.6),.14,.14,K.stick);
 // 채 모양은 claws.js 데이터를 그대로 그린다. 장비가 있으면 끝부분이 등급 색
 const shape=CLAWS[p.claw]??CLAWS['블레이드'];
 shape.forEach(([a0,a1,side,up_,w,h,col],n)=>loft(va(tip(Math.max(0,a0),side),[0,0,up_]),va(tip(a1,side),[0,0,up_]),[[0,w/2,h/2],[1,w/2,h/2]],e.claw&&n===shape.length-1?grade('claw'):K[col]??col,8));
 faces.sort((a,b_)=>b_[0]-a[0]);
 g.lineWidth=.8;for(const[,q,col]of faces){path(q,true);g.fillStyle=g.strokeStyle=col;g.fill();g.stroke()}
 const top=Math.max(0,...Object.values(e).map(i=>i.g));if(top>=3)line(ring(p.x,p.y,.04,.7+Math.sin(time*5)*.06),EQ.grade[top][1],3,true);
};
// 머리 위 이름: 우리 팀 빨강, 상대 파랑, 조작 선수 노랑
function nameTags(){
 g.font="13px 'Do Hyeon',sans-serif";g.textAlign='center';g.textBaseline='middle';
 for(const q of players){const c=cam([q.x,q.y,(q.fall>time?1:2.2*hr(q))+(q.z??0)]);if(c[2]<.5)continue;
  const [x,y]=scr(c),me_=q==ctl&&!spectating,text=(me_?'▼ ':'')+q.name,w=g.measureText(text).width+14;
  g.fillStyle=me_?'#ffb100':q.team>0?'#e5383b':'#2456c8';g.beginPath();g.roundRect(x-w/2,y-9,w,18,9);g.fill();
  g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke();g.fillStyle=me_?'#0f1b33':'#fff';g.fillText(text,x,y+1)}
 g.textBaseline='alphabetic';
}
