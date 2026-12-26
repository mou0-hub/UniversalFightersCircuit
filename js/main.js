const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// 게임 루프
const upright=matchMedia('(orientation:portrait) and (max-width:900px)');
let prev=performance.now(),acc=0,tick=0;
// 모든 스크립트를 읽은 뒤에 시작. 다음 프레임을 먼저 예약해 오류가 나도 멈추지 않는다
addEventListener('DOMContentLoaded',()=>{prev=performance.now();requestAnimationFrame(function loop(now){
 requestAnimationFrame(loop);
 const dt=Math.min(.05,(now-prev)/1000);prev=now;if(freeze>0)freeze-=dt;else if(!upright.matches)acc+=dt*simSpeed;
 while(acc>=W.dt){step(W.dt);acc-=W.dt;if(++tick%5==0&&Math.hypot(b.vx,b.vy,b.vz)>3&&trail.length<150)trail.push([b.x,b.y,b.z])}
 camera(dt);g.save();shake*=Math.exp(-14*dt);const still=reducedMotion.matches?0:shake;g.translate((Math.random()-.5)*still,(Math.random()-.5)*still);draw();g.restore();document.getElementById('loading')?.remove();
})});
