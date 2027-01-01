// ===== 몸싸움 모션 데이터 =====
// 항목 하나를 추가하면 자동으로 후보가 됩니다. score(c)가 가장 높은 모션을 고르고, 직전에 쓴 모션은 감점합니다(무작위 없음)
// c: front(1 앞으로, -1 뒤로 밀림) side(옆 정도) speed(충격 속도 0~1) bal agi str(능력치 0~1) heavy(체중/키)
const MOTIONS={
 // 넘어짐. at(k,f,l,z): 진행도 k에서 관절 위치를 [넘어지는 방향, 옆, 높이]로 돌려줍니다
 fall:{
  대자:{score:c=>.7+c.heavy*.3-c.agi*.4,at:(k,f,l,z)=>[(z-.6)*1.1,l*1.4,.1]},
  구르기:{score:c=>c.speed*.9+c.agi*.6-.3,at:(k,f,l,z)=>{const a=Math.min(1,k/.6)*12.57,r=(z-.7)*.55,w=l*.8;return[r*.8+k*.9,w*Math.cos(a)-r*Math.sin(a),.35+w*Math.sin(a)+r*Math.cos(a)]}},
  공중제비:{score:c=>c.speed*1.5-c.heavy*.4+(c.front<0?.1:0),at:(k,f,l,z)=>{const u=Math.min(1,k/.45),a=u*7.85,r=z-.7;return[r*Math.sin(a)+f*Math.cos(a)*.5,l,Math.max(.08,.3+r*Math.cos(a)*(1-u*.7)+Math.sin(u*Math.PI)*1.1)]}},
  '손 짚고 버티기':{score:c=>c.bal*.9+(c.front>0?.35:0)-c.speed*.6,at:(k,f,l,z,n)=>n.startsWith('ha')?[.95,l*1.2,.08]:n.startsWith('ft')?[-.35,l,.08]:n.startsWith('kn')?[.05,l,.1]:[z*.6-.2,l,z*.5]},
  엉덩방아:{score:c=>(c.front<0?.6:-.4)+c.heavy*.25-c.speed*.2,at:(k,f,l,z,n)=>n.startsWith('ft')?[-.75,l*1.5,.1]:n.startsWith('kn')?[-.4,l*1.4,.5]:n.startsWith('ha')?[.5,l*1.2,.1]:[(z-.6)*.6,l,.18+Math.max(0,z-.6)*.8]},
  '옆으로 쓰러짐':{score:c=>c.side*.9+.1,at:(k,f,l,z)=>[f*.6+l*.2,(z-.6)*1.1,.1+Math.abs(l)*.15]}
 },
 // 넘어지지 않고 버팀. pose(P,k,c,s): 선 자세를 고칩니다
 stagger:{
  비틀거림:{score:c=>.5+c.side*.3-c.bal*.3,pose:(P,k)=>{const w=Math.sin(k*9)*(1-k);for(const n of['chest','head']){P[n][1]+=w*.45}for(const s of[1,-1])P['ha'+s]=[w*.3*s,s*.85,1.25+w*s*.3]}},
  뒷걸음:{score:c=>(c.front<0?.7:0)+c.speed*.3,pose:(P,k,c,s)=>{const w=1-k;P.chest[0]-=.3*w;P.head[0]-=.45*w;P['ft'+s]=[-.6*w,s*.2,.08+Math.sin(k*Math.PI)*.25];for(const n of[1,-1])P['ha'+n]=[.55*w,n*.55,1.35]}},
  '무릎 꿇기':{score:c=>c.speed*.6+c.heavy*.3-c.str*.5,pose:(P,k)=>{const d=Math.sin(Math.min(1,k*1.25)*Math.PI)*.5;for(const n of['hip','chest','head','sh1','sh-1','el1','el-1','ha1','ha-1'])P[n][2]-=d;P.kn1=[.3,.2,.12];P.chest[0]+=d*.4;P.head[0]+=d*.6}},
  '어깨 버티기':{score:c=>c.str*.9+c.bal*.4-c.speed*.5,pose:(P,k,c,s)=>{const w=1-k;for(const n of['hip','chest','head'])P[n][2]-=.18*w;P.chest[0]+=.25*w;P['ft'+s]=[.35,s*.45,.08];P['ft'+-s]=[-.4,-s*.45,.08];for(const n of[1,-1])P['el'+n]=[.2,n*.5,1]}}
 },
 // 태클. angle: 상대의 등 뒤면 -1, 정면이면 1
 tackle:{
  '어깨 들이받기':{score:c=>c.angle*.7+c.str*.4,pose:(P,s)=>{P['sh'+s][0]+=.35;P.head[1]-=s*.25;P['ha'+s]=[.15,s*.35,1];P['el'+-s]=[0,-s*.3,.95];P['ha'+-s]=[.2,-s*.1,1.05];for(const n of['chest','head','sh1','sh-1'])P[n][2]-=.22}},
  '낚아채기':{score:c=>1-Math.abs(c.angle)*1.2+c.agi*.3,pose:(P,s)=>{P['ha'+s]=[.95,-s*.35,1.15];P['el'+s]=[.6,s*.55,1.2];P.chest[1]-=s*.25}},
  '매달려 끌어내리기':{score:c=>-c.angle*.9+c.heavy*.3,pose:P=>{for(const n of[1,-1]){P['ha'+n]=[1,n*.15,.85];P['el'+n]=[.65,n*.5,1.05];P['ft'+n]=[-.75,n*.2,.2]}P.chest[0]+=.3;P.chest[2]-=.25;P.head[2]-=.3}},
  '몸 날리기':{score:c=>c.speed*1.3+c.agi*.3-.5,pose:P=>{for(const k in P){const[f,l,z]=P[k];P[k]=[(z-.7)*.95+f*.3,l,.75+f*.2]}for(const n of[1,-1])P['ha'+n]=[1.15,n*.25,.85]}},
  '다리 걸기':{score:c=>(1-c.speed)*.7+c.agi*.8-c.str*.5,pose:(P,s)=>{for(const n of['hip','chest','head','sh1','sh-1'])P[n][2]-=.35;P.chest[0]-=.25;P['ft'+s]=[1,-s*.3,.12];P['kn'+s]=[.55,-s*.1,.3]}}
 }
};
const motionContext=(q,dx,dy)=>{const a=Math.atan2(dy,dx)-q.h,sp=Math.hypot(q.vx+(q.kx??0),q.vy+(q.ky??0));
 return{front:Math.cos(a),side:Math.abs(Math.sin(a)),speed:Math.min(1,sp/9),bal:st(q,'밸런스'),agi:st(q,'민첩'),str:st(q,'몸싸움'),heavy:wr(q)/hr(q)}};
function pickMotion(q,kind,c){
 const score=([name,m])=>m.score(c)-(q.lastMotion?.[kind]===name?.35:0),[name]=Object.entries(MOTIONS[kind]).sort((a,b)=>score(b)-score(a))[0];
 (q.lastMotion??={})[kind]=name;return name}
// 버팀 모션 시작
function stagger(q,dx,dy){
 if(q.gk||q.fall>time||q.react?.until>time)return;
 const c=motionContext(q,dx,dy);q.react={name:pickMotion(q,'stagger',c),c,t0:time,until:time+.7-c.bal*.3}}
// 선 자세의 버팀·태클 모션 적용
function poseReact(q,P){
 const r=q.react,d=q.dash;
 if(r&&r.until>time&&time>=r.t0)MOTIONS.stagger[r.name].pose(P,(time-r.t0)/(r.until-r.t0),r.c,q.hd);
 const k=q.clinch;
 if(k){const t=(time-k.t0)/k.dur,w=Math.sin((time-k.t0)*k.pump),shed=t>=k.at,rush=q===k.a;
  // 양쪽 다 넓게 디디고 다리를 굴러 버틴다. 밀리는 쪽은 상체가 젖혀진다
  for(const n of[1,-1]){const step=Math.max(0,n*w),f=P['ft'+n]=[(rush?-.6:-.5)+step*.6,n*.34,.09+step*.24];P['kn'+n]=kneeAt([0,n*.18,P.hip[2]-.14],f)}
  if(!rush)CLINCH[k.name].pose(P,q.hd,w);
  else if(shed)SHED[k.shed].pose(P,q.hd,w);
  else{lean(P,.45+w*.07,.24);for(const n of[1,-1]){P['ha'+n]=[.72,n*.26,1.02+n*w*.08];P['el'+n]=[.36,n*.55,.98]}}
  const lost=Math.max(0,rush?-k.m:k.m);lean(P,-lost*.45,0)}
 if(d?.kind==='tackle'&&time>=d.go){
  if(!d.motion){const o=field(-q.team).sort((a,b)=>dist(a,q)-dist(b,q))[0],c=motionContext(q,Math.cos(q.h),Math.sin(q.h));c.angle=o?-Math.cos(o.h-q.h):1;d.motion=pickMotion(q,'tackle',c)}
  MOTIONS.tackle[d.motion].pose(P,q.hd)}
 return P}

// ===== 추가 모션 =====
// 정면 몸싸움. m: win(0~1 우세), t(시간), z(상대 가슴 높이), at(앞,옆,높이: 상대 방향 기준), arm(팔 뻗는 길이)
const legs=(P,n,f,y,z=.1)=>{P['ft'+n]=[f,y,z];P['kn'+n]=kneeAt([P.hip[0],n*.18,P.hip[2]],P['ft'+n])};
const shift=(P,keys,f=0,l=0,z=0)=>{for(const k of keys){P[k][0]+=f;P[k][1]+=l;P[k][2]+=z}};
const UPPER=['chest','head','sh1','sh-1'];
MOTIONS.contest={
 '두 손 밀기':{score:c=>.55+c.str*.4+(c.win-.5),pose:(P,s,m)=>{for(const n of[1,-1]){const r=m.arm+Math.sin(m.t*11)*.12*n;P['ha'+n]=m.at(r,n*.22,m.z);P['el'+n]=m.at(r*.4,n*.55,m.z-.22)}legs(P,s,.32,s*.24);legs(P,-s,-.48,-s*.24)}},
 '어깨 맞대기':{score:c=>.3+c.str*.5+c.heavy*.3,pose:(P,s,m)=>{const g=Math.sin(m.t*7)*.05;shift(P,UPPER,.12+g,0,-.14);P['sh'+s]=m.at(.42+g,s*.2,m.z-.14);P['sh'+-s]=m.at(.04,-s*.34,m.z-.02);for(const n of[1,-1]){P['el'+n]=m.at(n===s?.22:-.1,n*.42,.92);P['ha'+n]=m.at(n===s?.36:.08,n*.28,.9)}legs(P,s,.22,s*.3);legs(P,-s,-.55,-s*.3)}},
 '손싸움':{score:c=>.3+c.agi*.75,pose:(P,s,m)=>{for(const n of[1,-1]){const a=Math.sin(m.t*13+(n>0?0:2.6));P['ha'+n]=m.at(.42+Math.max(0,a)*.3,n*(.22-a*.2),m.z+.1+a*.18);P['el'+n]=m.at(.18,n*.52,m.z-.2)}legs(P,s,.2+Math.sin(m.t*9)*.12,s*.28);legs(P,-s,-.24,-s*.28)}},
 '팔뚝 받치기':{score:c=>.35+c.bal*.6+(.5-c.win)*.5,pose:(P,s,m)=>{P['el'+s]=m.at(.4,s*.38,m.z-.06);P['ha'+s]=m.at(.52,s*.02,m.z);P['el'+-s]=m.at(-.18,-s*.7,1.05);P['ha'+-s]=m.at(-.3,-s*.85,1.15+Math.sin(m.t*8)*.1);shift(P,['chest','head'],-.08,-s*.08)}},
 '낮게 버티며 발 구르기':{score:c=>.25+c.bal*.4+c.str*.25+(.5-c.win),pose:(P,s,m)=>{shift(P,[...UPPER,'hip'],0,0,-.16);for(const n of[1,-1]){const a=Math.sin(m.t*15+(n>0?0:Math.PI));P['ha'+n]=m.at(.5,n*.3,m.z-.2);P['el'+n]=m.at(.2,n*.55,m.z-.35);legs(P,n,-.2+n*s*.22+a*.1,n*.38,.1+Math.max(0,a)*.14)}}},
 '발 넣어 견제':{score:c=>.2+c.agi*.5+c.bal*.25+(c.win-.5),pose:(P,s,m)=>{const a=Math.max(0,Math.sin(m.t*8));legs(P,s,.3+a*.45,s*(.2-a*.14),.1+a*.1);legs(P,-s,-.35,-s*.28);for(const n of[1,-1]){P['ha'+n]=m.at(.35,n*.55,m.z-.05);P['el'+n]=m.at(.08,n*.58,m.z-.2)}shift(P,['chest','head'],-.1*a)}}
};
// 접촉하는 동안 0.7초마다 다음 동작을 고른다. 최근에 쓴 두 동작은 감점해 번갈아 나온다
function contestPose(q,P,m,c){
 let j=q.jm;
 if(!j||time>j.until||time-j.seen>.3){const used=j?[j.name,j.prev]:[],score=([n,x])=>x.score(c)-(used[0]===n?.9:used[1]===n?.45:0),[name]=Object.entries(MOTIONS.contest).sort((a,b)=>score(b)-score(a))[0];j=q.jm={name,prev:j?.name,until:time+.7}}
 j.seen=time;MOTIONS.contest[j.name].pose(P,q.hd,m)}

// 일어나기: 누운 자세(a) → 중간 자세(b) → 지금 서 있는 자세
const sym=(o,side={})=>{const P={hip:o.hip,chest:o.chest,head:o.head};for(const n of[1,-1])for(const k of['sh','el','ha','kn','ft']){const[f,y,z]=o[k];P[k+n]=[f,y*n,z]}return Object.assign(P,side)};
const LIE_BACK=sym({hip:[0,0,.18],chest:[-.45,0,.18],head:[-.8,0,.2],sh:[-.55,.32,.18],el:[-.35,.55,.1],ha:[-.15,.65,.1],kn:[.4,.2,.35],ft:[.7,.22,.1]});
const LIE_FRONT=sym({hip:[0,0,.18],chest:[.45,0,.16],head:[.8,0,.2],sh:[.52,.32,.18],el:[.55,.55,.1],ha:[.8,.42,.08],kn:[-.4,.2,.14],ft:[-.75,.22,.1]});
MOTIONS.rise={
 '손 짚고 일어나기':{score:c=>.6+(c.front>0?.35:0),a:LIE_FRONT,b:sym({hip:[-.15,0,.55],chest:[.3,0,.65],head:[.62,0,.85],sh:[.35,.32,.66],el:[.5,.42,.35],ha:[.65,.36,.08],kn:[-.1,.24,.14],ft:[-.55,.24,.1]})},
 '한 무릎 딛고':{score:c=>.5+c.str*.3+(1-c.agi)*.3,a:LIE_BACK,b:sym({hip:[-.05,0,.55],chest:[.2,0,1.02],head:[.36,0,1.4],sh:[.2,.34,1.04],el:[.35,.45,.78],ha:[.45,.3,.62],kn:[.35,.22,.55],ft:[.4,.24,.1]},{'kn-1':[-.12,-.22,.12],'ft-1':[-.55,-.22,.1],ha1:[.38,.22,.6]})},
 '튕겨 일어나기':{score:c=>c.agi*1.5-c.heavy*.4+(c.front<0?.2:-.3),a:sym({hip:[0,0,.3],chest:[-.45,0,.2],head:[-.8,0,.18],sh:[-.55,.32,.2],el:[-.85,.4,.25],ha:[-.65,.34,.08],kn:[-.2,.18,.85],ft:[-.55,.2,.95]}),b:sym({hip:[.1,0,.9],chest:[-.2,0,1.3],head:[-.4,0,1.62],sh:[-.18,.34,1.3],el:[-.3,.62,1.4],ha:[-.15,.75,1.62],kn:[.45,.22,.6],ft:[.4,.24,.3]})},
 '옆으로 굴러 일어나기':{score:c=>.35+c.side*.7+c.agi*.2,a:sym({hip:[0,0,.2],chest:[0,.5,.2],head:[0,.85,.22],sh:[0,.45,.25],el:[.3,.4,.12],ha:[.45,.3,.08],kn:[.3,.2,.2],ft:[0,.3,.1]}),b:sym({hip:[0,.1,.5],chest:[.25,.2,.9],head:[.4,.25,1.25],sh:[.25,.34,.9],el:[.4,.55,.55],ha:[.45,.6,.15],kn:[.3,.3,.42],ft:[.15,.42,.1]})}
};
function poseRise(q,P){
 if(q.riseFor!==q.fall){q.riseFor=q.fall;q.riseName=pickMotion(q,'rise',motionContext(q,q.fallX??1,q.fallY??0))}
 const m=MOTIONS.rise[q.riseName],k=Math.max(0,Math.min(1,1-(q.fall-time)/((q.fallDur??1)*.4))),half=k<.5,u=half?k*2:k*2-1,e=u*u*(3-2*u);
 for(const n in P){const from=(half?m.a:m.b)[n],to=half?m.b[n]:P[n];if(from&&to)P[n]=from.map((v,i)=>v+(to[i]-v)*e)}
 return P}

// 나가떨어지기
Object.assign(MOTIONS.fall,{
 '등부터 날아가기':{score:c=>c.speed*1.7+(c.front<0?.3:-.5),at:(k,f,l,z,n)=>{const air=Math.sin(Math.min(1,k/.55)*Math.PI),limb=/^(ha|ft)/.test(n);return[(z-.65)*(n.startsWith('ft')?.5:1.05),l*(limb?1.7:1.1),.14+air*(limb?1.05:.6)+(n.startsWith('ha')?air*.25:0)]}},
 '회전하며 날아가기':{score:c=>c.speed*1.1+c.side*.9-.35,at:(k,f,l,z,n)=>{const u=Math.min(1,k/.6),a=u*6.283,r=z-.7,w=l*(n.startsWith('ha')?1.8-u*.5:1);return[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),.13+Math.sin(u*Math.PI)*.7]}},
 '앞으로 엎어지기':{score:c=>(c.front>0?.55+c.speed*.7:-.5),at:(k,f,l,z,n)=>{const u=Math.min(1,k/.35),b=Math.abs(Math.sin(Math.min(1,k/.7)*Math.PI*2))*(1-k)*.18;return n.startsWith('ha')?[1.05,l*1.3,.08+(1-u)*.8]:n.startsWith('ft')?[-.55,l,.1+b*2]:[(z-.4)*u,l,Math.max(.1,z*(1-u))+b]}}
});
// 부딪혔을 때 버팀
Object.assign(MOTIONS.stagger,{
 '가슴 충격':{score:c=>c.speed*.9+(c.front<0?.4:-.2)-c.bal*.2,pose:(P,k)=>{const w=Math.sin(Math.min(1,k*1.6)*Math.PI);shift(P,['chest','sh1','sh-1'],-.3*w);shift(P,['head'],-.5*w,0,-.04*w);for(const n of[1,-1]){P['ha'+n]=[.25+.3*w,n*(.55+.3*w),1+.55*w];P['el'+n]=[-.05,n*(.5+.15*w),.95+.25*w]}}},
 '어깨 돌아감':{score:c=>c.side*.8+c.speed*.4,pose:(P,k,c,s)=>{const w=Math.sin(Math.min(1,k*1.4)*Math.PI);shift(P,['sh'+s],-.15*w);shift(P,['sh'+-s],.1*w);shift(P,['chest','head'],-.08*w,-s*.2*w);P['ha'+s]=[-.55*w,s*.62,1.15];P['el'+s]=[-.3*w,s*.55,1.08];P['ha'+-s]=[.45,-s*.25,1.05];legs(P,s,-.45*w,s*.3,.1+.2*Math.sin(k*Math.PI))}},
 '웅크려 받기':{score:c=>c.str*.6+(c.front>0?.2:.45)-c.speed*.3,pose:(P,k)=>{const w=Math.sin(Math.min(1,k*1.3)*Math.PI);shift(P,[...UPPER,'hip'],0,0,-.22*w);shift(P,['head'],.15*w,0,-.08*w);for(const n of[1,-1]){P['el'+n]=[.3,n*.3,.9];P['ha'+n]=[.45,-n*.08,1.05-.1*w];legs(P,n,n*.18,n*.4)}}}
});
