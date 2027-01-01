// ===== 소리와 타격 효과 =====
// 녹음 파일 없이 합성: 몸싸움은 낮고 묵직하게, 슛은 짧고 날카롭게, 골은 관중 함성
// 모든 효과음은 압축기를 거친다: 겹쳐도 찢어지지 않고 타격이 단단하게 들린다
function mix(){if(mix.ctx!==audio){const c=audio.createDynamicsCompressor(),v=audio.createGain();c.threshold.value=-10;c.ratio.value=4;c.attack.value=.002;c.release.value=.12;v.gain.value=.45;c.connect(v).connect(audio.destination);mix.ctx=audio;mix.in=c}return mix.in}
const tone=(type,from,to,len,vol,delay=0)=>{if(!audio)return;const t=audio.currentTime+delay,o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(a).connect(mix());o.start(t);o.stop(t+len)};
function noise(filter,freq,len,vol,attack=.002){if(!audio)return;const t=audio.currentTime;
 noise.fill();
 const s=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();s.buffer=noise.buf;f.type=filter;f.frequency.value=freq;a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(vol,t+attack);a.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(a).connect(mix());s.start(t);s.stop(t+len)}
noise.fill=()=>{if(noise.buf)return;noise.buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);const d=noise.buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1};
// 나무·플라스틱이 부딪는 소리: 음정 있는 발진음 없이 잡음만 걸러서 '딱·톡'을 만든다
function clack(hz,len,vol){const r=.92+Math.random()*.16;sweep('highpass',4200,3000,.012,vol*1.2,.001);sweep('bandpass',hz*r,hz*r*.8,len,vol*6,.001,3);sweep('lowpass',hz*r*.6,120,len*1.3,vol*2.4,.001)}
// 필터 주파수가 흘러가는 잡음 한 토막
function sweep(type,from,to,len,vol,attack=.002,q=.7,delay=0){if(!audio)return;noise.fill();const t=audio.currentTime+delay,s=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();
 s.buffer=noise.buf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(vol,t+attack);a.gain.exponentialRampToValueAtTime(.001,t+len);
 s.connect(f).connect(a).connect(mix());s.start(t,Math.random()*2);s.stop(t+len)}
const sfx={
 // 몸싸움: 높은 소리를 빼고 낮게 눌리는 '퍽'. 셀 때만 진동
 thud(p=.6){if(audio&&audio.currentTime-(sfx.last??-1)<.12)return;sfx.last=audio?.currentTime;tone('sine',95,30,.24+p*.14,.5+p*.45);tone('triangle',160,55,.09,.2+p*.25);noise('lowpass',170,.16+p*.08,.45+p*.4);if(p>=.75)buzz(35)},
 // 개인기: 짧게 두 번 스치는 '휙휙'
 skill(att=1){sweep('bandpass',900,3800,.1,.22*att,.05,2.5);sweep('bandpass',1500,5200,.11,.2*att,.05,2.5,.09)},
 // 아이스하키식 타격음. 값만 바꾸면 바로 반영됩니다
 // 촤아악: 채가 바닥을 긁는 소리 (준비 동작 길이만큼 점점 커지다가 타격 직전에 끝난다)
 scrape(len=.18,vol=1){sweep('bandpass',600,2600,len+.05,.9*vol,len*.8,.9);sweep('lowpass',500,900,len+.04,.35*vol,len*.7);sweep('highpass',3800,6000,len+.02,.1*vol,len*.8)},
 // 큰 동작(긴 채)이거나 센 파워일 때만 바닥을 쓴다
 wind(w,vol=1){if((w.power??0)>=.5||w.dur>=.18)sfx.scrape(w.dur,vol)},
 // 딱(클릭) + 몸통(채 울림) 은 항상, 저음과 잔향은 셀 때만. 무거운 선수일수록 낮은 소리
 slap(p=.5,kind='shot',att=1,heavy=1){const k=Math.max(0,(p-TUNE.hit.weak)/(1-TUNE.hit.weak)),f=1/Math.sqrt(heavy);
  // 패스: 맑고 짧은 '톡' / 크로스: 감겨 날아가는 '슈웅' / 슛: 아래의 타격음
  if(kind==='pass'){ // 속이 빈 공을 때리는 '퍽': 터치음보다 낮고 길고 크다
   sweep('highpass',2400,1800,.014,(.4+p*.3)*att,.001);sweep('bandpass',950*f,360*f,.085+p*.04,(2.4+p*1.6)*att,.001,2.5);tone('sine',175*f,75*f,.055,(.3+p*.3)*att);return}
  if(kind==='cross'){clack(1100*f,.07,.7*att);sweep('bandpass',500,3600,.42,.4*att,.18,1.6);return}
  sweep('highpass',2600,2000,.022+p*.015,(.22+p*.5)*att,.001);
  tone('triangle',430*f,140*f,.045+p*.045,(.14+p*.36)*att);
  sweep('bandpass',1900,700,.05+p*.06,(.1+p*p*.8)*att,.001,1.2);
  if(!k)return;
  tone('sine',(150+k*50)*f,42*f,.1+k*.16,(.2+k*.75)*att);
  sweep('bandpass',6500,2400,.14+k*.24,k*.34*att,.012,.9);
  sweep('bandpass',1300,600,.12,k*.3*att,.004,1,.085)},
 cheer(){noise('bandpass',850,2.8,.5,.45);noise('bandpass',1700,2.2,.22,.7);[520,660,780].forEach((h,i)=>tone('sawtooth',h,h*1.25,1.1,.035,.15+i*.09))}
};
// 타격이 들리고 보이는 크기: 내 타격은 1, 남의 타격은 멀수록 작게
const hearing=q=>{const H=TUNE.hit;return spectating?H.other[1]:q===ctl?1:lerp(H.other,1-Math.min(1,dist(q,ctl)/W.L))};
// 타격: 소리, 화면 멈춤·흔들림, 접점 충격파, 타격 방향으로 튀는 파편, 공 궤적 잔상
// 화면 연출: 강슛에만 카메라 당김·진동. '움직임 줄이기'면 카메라는 끈다
let punch={until:0,power:0};
function launchFx(q,kind){
 const H=TUNE.hit,att=hearing(q),v=Math.hypot(b.vx,b.vy,b.vz),a=Math.atan2(b.vy,b.vx),lo=CURVE.슛파워[0]*H.span[0],hi=CURVE.슛파워[1]*H.span[1],
  p=Math.min(1,Math.max(0,(v*wr(q)**H.mass-lo)/(hi-lo))),k=Math.max(0,(p-H.weak)/(1-H.weak));
 sfx.slap(p,kind,att,wr(q));
  if(kind==='shot'&&(spectating||q===ctl)){
   buzz(k?[25,30,50]:20);
   if(p>.35&&!reducedMotion.matches&&!OPT.calm){punch={until:time+.6,power:p}}}
 if(k){if(spectating||q===ctl)freeze=Math.max(freeze,lerp(H.freeze,k)*att);shake=Math.max(shake,lerp(H.shake,k)*att)}
 b.streak=time+.25+p*.25;b.trace=[[b.x,b.y,b.z]];b.power=p;
 fx.push({x:b.x,y:b.y,z:b.z+.05,ring:(.2+p*.95)*att,t:time,life:.22});
 for(let i=0;i<(3+p*14)*att;i++){const d=a+(Math.random()-.5)*1.1,s=3+Math.random()*(4+p*8);fx.push({x:b.x,y:b.y,z:b.z+.1,vx:Math.cos(d)*s,vy:Math.sin(d)*s,vz:Math.random()*3,t:time,life:.22})}}
function drawStreak(){
 if(!(b.streak>time))return;const T=b.trace,z=T[T.length-1];if(Math.hypot(b.x-z[0],b.y-z[1])>.15){T.push([b.x,b.y,b.z]);if(T.length>9)T.shift()}
 g.save();g.globalCompositeOperation='screen';
 for(let i=1;i<T.length;i++){const k=i/T.length;line([T[i-1],T[i]],`rgba(255,${190+60*k|0},${80+120*b.power|0},${k*.85})`,1+k*(4+b.power*8))}g.restore()}
// 맞은 선수가 번쩍이고 별 파편이 튄다
function hurt(q,power=.6){
 if(q.hurtAt<=time&&time-q.hurtAt<.5)return;q.hurtAt=time;
 q.flash=time+.1+power*.12;
 if(fx.filter(e=>e.star).length>=16)return;
 for(let i=0,n=3+Math.round(power*2);i<n;i++){const a=i/n*6.283+Math.random()*.5,s=1.5+power*3;fx.push({x:q.x,y:q.y,z:1.3,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:2+Math.random()*3,star:.12+power*.08,t:time,life:.55})}}
function drawFlash(q){
 if(!(q.flash>time))return;const c=cam([q.x,q.y,1+(q.z??0)]);if(c[2]<.5)return;const[x,y]=scr(c),[,y2]=scr(cam([q.x,q.y,2.1+(q.z??0)])),r=Math.max(12,Math.abs(y-y2));
 g.beginPath();g.arc(x,y,r*.7,0,7);g.fillStyle='#fff6b088';g.fill()}
function drawStar(e,age,k){
 const c=cam([e.x+e.vx*age,e.y+e.vy*age,Math.max(.1,e.z+e.vz*age-4.9*age*age)]);if(c[2]<.5)return;const[x,y]=scr(c),r=Math.min(18,(1-k*.6)*e.star*1300/c[2]);
 g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5+age*9,d=i%2?r*.45:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d)}g.closePath();g.fillStyle='#ffe14d';g.fill()}
// 내 선수와 공 강조
function drawFocus(){
 drawStreak();
 const pulse=Math.sin(performance.now()/180)*.05;
 line(ring(b.x,b.y,.03,W.r*2.6+pulse),'#fff',3,true);
 if(spectating)return;
 line(ring(ctl.x,ctl.y,.03,.72+pulse),'#ffd21f',4,true);
 const c=cam([ctl.x,ctl.y,3.45+(ctl.z??0)]);if(c[2]<.5)return;const[x,y]=scr(c),u=y+pulse*60;
 g.beginPath();g.moveTo(x-9,u-14);g.lineTo(x+9,u-14);g.lineTo(x,u);g.closePath();g.fillStyle='#ffd21f';g.fill();g.lineWidth=2;g.strokeStyle='#10272f';g.stroke()}
