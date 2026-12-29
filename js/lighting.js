// ===== 경기장 조명 · 그림자 =====
// 값만 바꾸면 바로 반영됩니다. towers에 [x, y, 높이]를 추가하면 그림자 방향이 하나 더 생깁니다
const LIGHT={
 towers:[[-34,-23,70],[34,-23,70],[-34,23,70],[34,23,70]],
 shadow:.12,   // 조명 하나당 그림자 진하기
 contact:.42,  // 발밑 접지 그림자
 pool:.22,      // 잔디에 떨어지는 빛
 vignette:.42, // 화면 가장자리 어둡기
 // 그림자를 만드는 몸 부위 [관절, 관절, 굵기]
 body:[['hip','chest',.5],['chest','head',.34],['head','head',.42],...[1,-1].flatMap(s=>[['sh'+s,'el'+s,.2],['el'+s,'ha'+s,.17],['hip','kn'+s,.34],['kn'+s,'ft'+s,.3]])]
};
const shadeCv=document.createElement('canvas'),sg=shadeCv.getContext('2d');
// 바닥의 원을 화면 타원으로: 가운데가 진하고 밖으로 사라진다
function glow(x,y,r,stops){
 const c=cam([x,y,0]);if(c[2]<1)return;const[sx,sy]=scr(c),rx=r*f/c[2],ry=rx*Math.max(.2,Math.abs(F[2]));
 g.save();g.translate(sx,sy);g.scale(1,ry/rx);const grad=g.createRadialGradient(0,0,0,0,0,rx);
 stops.forEach(([at,col])=>grad.addColorStop(at,col));g.fillStyle=grad;g.beginPath();g.arc(0,0,rx,0,7);g.fill();g.restore()}
function drawLighting(){
 // 잔디에 떨어지는 조명
 g.save();g.globalCompositeOperation='soft-light';
 for(const x of[-.55,0,.55])for(const y of[-.4,.4])glow(x*W.L,y*W.S,W.S*.85,[[0,`rgba(255,250,225,${LIGHT.pool*2})`],[1,'rgba(255,250,225,0)']]);
 g.restore();
 // 조명탑 방향별 그림자. 1/3 해상도에 그려 늘리면 가장자리가 부드러워진다
 const w=Math.ceil(vw/3),h=Math.ceil(vh/3);if(shadeCv.width!==w||shadeCv.height!==h){shadeCv.width=w;shadeCv.height=h}
 for(const[lx,ly,lz]of LIGHT.towers){
  sg.setTransform(1,0,0,1,0,0);sg.clearRect(0,0,w,h);sg.setTransform(1/3,0,0,1/3,0,0);sg.lineCap='round';sg.strokeStyle='#04121a';
  const cast=v=>{const k=lz/(lz-Math.min(v[2],lz*.5));return cam([lx+(v[0]-lx)*k,ly+(v[1]-ly)*k,0])};
  const stroke=(a,c,width)=>{const A=cast(a),C_=cast(c);if(A[2]<6||C_[2]<6)return;sg.lineWidth=width*f/A[2];sg.beginPath();sg.moveTo(...scr(A));const[x,y]=scr(C_);sg.lineTo(x+.01,y);sg.stroke()};
  for(const q of players){const J=q.lit;if(J&&Math.hypot(J.hip[0]-q.x,J.hip[1]-q.y)<3)for(const[a,c,width]of LIGHT.body)stroke(J[a],J[c],width)}
  stroke([b.x,b.y,b.z],[b.x,b.y,b.z],W.r*3);
  g.globalAlpha=LIGHT.shadow;g.drawImage(shadeCv,0,0,w,h,0,0,w*3,h*3)}
 g.globalAlpha=1;
 // 발밑 접지 그림자: 떠 있을수록 옅어진다
 for(const q of players){const k=Math.max(.25,1-(q.z??0)*.6);glow(q.x,q.y,q.fall>time?1.1:.7,[[0,`rgba(0,8,12,${LIGHT.contact*k})`],[.45,`rgba(0,8,12,${LIGHT.contact*k*.55})`],[1,'rgba(0,8,12,0)']])}
}
// 조명탑 번짐과 화면 가장자리 음영
function drawGlow(){
 g.save();g.globalCompositeOperation='screen';
 for(const x of[-W.L-9,W.L+9]){const c=cam([x,(W.S+9)*flip,11]);if(c[2]<1)continue;const[sx,sy]=scr(c),r=5*f/c[2],grad=g.createRadialGradient(sx,sy,0,sx,sy,r);
  grad.addColorStop(0,'rgba(255,248,220,.75)');grad.addColorStop(.2,'rgba(255,240,200,.22)');grad.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=grad;g.fillRect(sx-r,sy-r,r*2,r*2)}
 g.restore();
 const v=g.createRadialGradient(vw/2,vh*.55,Math.min(vw,vh)*.35,vw/2,vh*.55,Math.hypot(vw,vh)*.62);
 v.addColorStop(0,'rgba(3,8,18,0)');v.addColorStop(1,`rgba(3,8,18,${LIGHT.vignette})`);g.fillStyle=v;g.fillRect(0,0,vw,vh)}
