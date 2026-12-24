let dead=null,last=null;
// 득점 후 재개, 백스윙과 타격
function hit(name,o){
 if(paused)return;
 if(ctl.wind)return;const L=W[ctl.g];ctl.wind={t0:time,dur:TUNE.hit.wind+TUNE.hit.windLen*L*L,name,o,power};
}
function strike(name,o,pw){
 const dx=b.x-p.x,dy=b.y-p.y,L=W[p.g||'long'];
 if(Math.hypot(dx,dy)>W.arm+L+TUNE.hit.reach||b.z>TUNE.hit.maxZ)return say('공이 장갑에 닿지 않습니다. 가까이 가거나 ‘공 가져오기’를 누르세요.');
 const [sp,el,side_,top,gyro,aim]=o?o.s:HITS[name];
 const v=(pw==null?1:!name.includes('패스')?TUNE.hit.chargeMin+TUNE.hit.chargeGain*pw:TUNE.hit.passMin+TUNE.hit.passGain*pw)*(o&&o.v?o.v:val('슛파워')*(W.arm+L)/(1+W.inertia*L*L)*sp),a=(o?o.a:p.h+aim)+(rnd()-.5)*2*val(o?o.e:'골결정력')*(.7+L*.4)*(pw>TUNE.hit.over?TUNE.hit.overErr:1),w=val('커브');
 b.vx=Math.cos(a)*Math.cos(el)*v;b.vy=Math.sin(a)*Math.cos(el)*v;b.vz=Math.sin(el)*v;
 b.wx=-Math.sin(a)*top*w+Math.cos(a)*gyro*w*1.3;b.wy=Math.cos(a)*top*w+Math.sin(a)*gyro*w*1.3;b.wz=side_*w;
 b.knuckle=name=='무회전'?1:0;b.ph=rnd()*6;trail=[];p.swing=TUNE.hit.swing;last=p;p.follow=time+TUNE.hit.follow;holder=null;freeze=Math.min(.09,v*.003);shake=v*.35;snd(90+v*4,.12,.5);if(!name.includes('패스'))react(p);
 say(`${name}: 시속 ${Math.round(v*3.6)}km, ${p.hd>0?'왼손':'오른손'} ${L==W.short?'짧은':'긴'} 장갑`);
}
