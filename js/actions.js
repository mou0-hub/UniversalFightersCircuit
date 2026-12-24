// 패스, 슛, 태클, 블로킹
function pass(name,{lead=0,el=0,speed=1,top=0,side=0}){
 const t=bestMate(ctl),tx=Math.min(W.L-1,t.x+t.vx*TUNE.pass.lead+lead),ty=t.y+t.vy*TUNE.pass.lead,d=Math.hypot(tx-b.x,ty-b.y);
 const v=el?Math.sqrt(d*W.g/Math.sin(2*el))*TUNE.pass.arcBoost*speed:(d*TUNE.pass.dist+TUNE.pass.base)*speed;
 hit(name,{s:[1,el,side,top,0,0],v:Math.min(v,val('슛파워')),a:ang(b,tx,ty),e:d<TUNE.pass.short?'짧은패스':'긴패스'});
}
function shot(name,{el=.1,side=0,top=.2,gyro=0,bend=0,sp=1}){
 const y=keys.arrowup?flip:keys.arrowdown?-flip:ctl.y>0?-1:1,ty=y*W.goalW*TUNE.shot.corner,d=Math.hypot(W.L-b.x,ty-b.y),L=W.long;
 hit(name,{s:[sp,el,-y*side,top,gyro,0],v:val('슛파워')*sp*TUNE.shot.v,a:ang(b,W.L,ty)+y*bend,e:d>TUNE.shot.mid?'중거리슛':'골결정력'});
}
function tackle(hard){
 if(dead||ctl.stun>time||ctl.tackle>time||holder==ctl)return;
 ctl.follow=0;snd(hard?150:260,.1,.3);
 if(hard){ // 몸을 던져 뻗는다. 뻗는 동안은 방향을 바꿀 수 없다
  const burst=TUNE.hard.burst+val('태클')*TUNE.hard.burstStat;ctl.vx+=Math.cos(ctl.h)*burst;ctl.vy+=Math.sin(ctl.h)*burst;
  ctl.lunge=ctl.stun=time+TUNE.hard.time;ctl.tackle=time+TUNE.hard.cd;ctl.lunging=true;return}
 ctl.tackle=time+TUNE.poke.cd;
 if(dist(ctl,b)>reach(ctl)||Math.abs(wrap(ang(ctl,b.x,b.y)-ctl.h))>TUNE.poke.arc||b.z>1)return say('태클이 닿지 않음');
 const a=ang(ctl,b.x,b.y)+(rnd()-.5)*TUNE.poke.err,s=val('태클')*TUNE.poke.power;
 b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;last=ctl;holder=null;foe.touch=time+TUNE.poked.time;foe.stun=time+TUNE.poked.stun;say('태클 성공');
}
// 뻗는 동안 매 순간 클로 끝이 공이나 몸에 닿는지 본다
function lungeStep(q){
 p=q;const h=hand(q.hd);p=ctl;
 const rivals=field(-q.team),seg=(o)=>{const ux=h.ex-q.x,uy=h.ey-q.y,k=Math.max(0,Math.min(1,((o.x-q.x)*ux+(o.y-q.y)*uy)/(ux*ux+uy*uy)));return Math.hypot(o.x-q.x-ux*k,o.y-q.y-uy*k)};
 if(b.z<.9&&seg(b)<W.r+.25){
  const a=q.h+(rnd()-.5)*.8,s=val('태클',q)*TUNE.hard.power;b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.knuckle=0;last=q;holder=null;q.lunging=false;
  for(const o of rivals)if(dist(o,q)<TUNE.hard.hitR){o.bal=Math.max(0,(o.bal??1)-TUNE.hard.balLoss);o.stun=time+.4;if(o.bal<TUNE.fall.bal)fall(o,o.x-q.x,o.y-q.y)}
  freeze=.06;shake=8;return say('하드 태클 성공')}

 if(q.lunge-time<.03){q.lunging=false;
  // 공이 뻗은 방향의 옆이나 뒤에 있으면 역동작에 걸린다
  const wrong=Math.abs(wrap(ang(q,b.x,b.y)-q.h))>.9,cost=(wrong?1.1:.6)*(1.3-val('밸런스',q)/12);
  q.stun=time+cost;q.tackle=time+cost+.3;q.bal=Math.max(0,(q.bal??1)-(wrong?.6:.3));q.vx*=.4;q.vy*=.4;
  say(wrong?'역동작! 중심이 무너졌습니다':'하드 태클 실패')}
}
function react(by){
 const sp=Math.hypot(b.vx,b.vy);if(sp<TUNE.block.minSpeed)return;const ux=b.vx/sp,uy=b.vy/sp;
 for(const q of field(-by.team)){
  const s=(q.x-b.x)*ux+(q.y-b.y)*uy,off=(q.x-b.x)*-uy+(q.y-b.y)*ux,T=s/sp,delay=val('반응속도',q)*TUNE.block.delay;
  if(s<TUNE.block.near||T<delay||q.stun>time||q.slide>time||Math.abs(off)>val('블로킹',q)+val('속도',q)*TUNE.block.drift*(T-delay)*val('적극성',q))continue;
  const z=b.z+b.vz*T-W.g*T*T/2,side=off>0?1:-1,nx=uy*side,ny=-ux*side;
  q.h=Math.atan2(-uy,-ux);
  const lf=nx*-Math.sin(q.h)+ny*Math.cos(q.h);
  q.block={at:time+delay,until:time+T+TUNE.block.after,type:z<TUNE.block.legZ?'leg':z<TUNE.block.bodyZ?'body':'jump',side:lf>0?1:-1,nx,ny};
 }
}
function request(passer,drive){
 if(passer.wind)return;
 const tx=ctl.x+ctl.vx*TUNE.pass.lead,ty=ctl.y+ctl.vy*TUNE.pass.lead,d=Math.hypot(tx-b.x,ty-b.y);
 passer.wind={t0:time,dur:TUNE.pass.reqDur,name:'패스 요청',o:{s:[1,0,0,0,0,0],v:Math.min((d*TUNE.pass.dist+TUNE.pass.base)*(drive?TUNE.pass.request:1),val('슛파워',passer)),a:ang(b,tx,ty),e:d<TUNE.pass.short?'짧은패스':'긴패스'}};
}
function act(k,z,q){
 const mt=bestMate(ctl);
 if(k=='s'&&!dead&&((holder&&holder!=ctl&&holder.team==ctl.team)||(last==mt&&dist(mt,b)<4&&dist(ctl,b)>reach(ctl))))return request(holder??mt,z||keys.z);
 if(dead&&!['s','w','a'].includes(k))return;
 z=z||keys.z;q=q||keys.q;p=ctl;
 if(owner()?.team<0){
  if(k=='s'){if(typeof live!='undefined'&&live&&C?.mode==='career')return;ctl=field(1).filter(q=>q!=ctl).sort((a,c)=>dist(a,b)-dist(c,b))[0];return say('선수 전환')}
  if(k=='a'){ctl.slide=time+TUNE.slide.time;ctl.stun=time+TUNE.slide.down;ctl.slideBall=false;const s=val('슬라이딩');ctl.vx=Math.cos(ctl.h)*s;ctl.vy=Math.sin(ctl.h)*s;return say('슬라이딩 태클')}
  if(k=='d')return tackle(false);
  return;
 }
 if(k=='s')z?pass('드라이브 땅볼 패스',TUNE.pass.drive):pass('패스',{});
 if(k=='w'){if(z&&q)pass('드라이브 공중 패스',TUNE.pass.driveAir);else if(q)pass('공중 스루패스',TUNE.pass.air);else pass('스루패스',TUNE.pass.through)}
 if(k=='a')pass('롱패스',TUNE.pass.long);
 if(k=='d'){if(q)shot('칩슛',TUNE.shot.chip);else if(z)shot('감아차기',TUNE.shot.curl);else shot('슛',TUNE.shot.plain)}
 if(k=='dd'){if(z)shot('땅볼 감아차기',TUNE.shot.lowCurl);else shot('땅볼 슛',TUNE.shot.low)}
 if(k=='f')return skill(ctl);
}
