// 경기장 주변(관중석·광고판·조명탑)과 공. 색과 규모는 league-data.js에서 정합니다
function drawStands(T){
 const {L,S}=W,quad=(a,c,d,e,col)=>fill([a,c,d,e],col);
 // [시작점, 끝점, 바깥 방향]
 for(const[a,c,n]of[[[-L,S],[L,S],[0,1]],[[-L,-S],[L,-S],[0,-1]],[[-L,-S],[-L,S],[-1,0]],[[L,-S],[L,S],[1,0]]]){
  const at=(t,out,z)=>[a[0]+(c[0]-a[0])*t+n[0]*out,a[1]+(c[1]-a[1])*t+n[1]*out,z];
  // 카메라 쪽 관중석은 화면을 가리므로 낮게
  const near=n[1]===-flip,tiers=near?2:T.tiers,count=Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])*1.1);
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
