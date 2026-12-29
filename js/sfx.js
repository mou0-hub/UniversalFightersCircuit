// ===== 소리와 타격 효과 =====
// 녹음 파일 없이 합성: 몸싸움은 낮고 묵직하게, 슛은 짧고 날카롭게, 골은 관중 함성
// 모든 효과음은 압축기를 거친다: 겹쳐도 찢어지지 않고 타격이 단단하게 들린다
function mix(){if(mix.ctx!==audio){const c=audio.createDynamicsCompressor(),v=audio.createGain();c.threshold.value=-14;c.ratio.value=8;c.attack.value=.002;c.release.value=.12;v.gain.value=.45;c.connect(v).connect(audio.destination);mix.ctx=audio;mix.in=c}return mix.in}
const tone=(type,from,to,len,vol,delay=0)=>{if(!audio)return;const t=audio.currentTime+delay,o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(a).connect(mix());o.start(t);o.stop(t+len)};
function noise(filter,freq,len,vol,attack=.002){if(!audio)return;const t=audio.currentTime;
 noise.fill();
 const s=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();s.buffer=noise.buf;f.type=filter;f.frequency.value=freq;a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(vol,t+attack);a.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(a).connect(mix());s.start(t);s.stop(t+len)}
noise.fill=()=>{if(noise.buf)return;noise.buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);const d=noise.buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1};
// 필터 주파수가 흘러가는 잡음 한 토막
function sweep(type,from,to,len,vol,attack=.002,q=.7,delay=0){if(!audio)return;noise.fill();const t=audio.currentTime+delay,s=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();
 s.buffer=noise.buf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(vol,t+attack);a.gain.exponentialRampToValueAtTime(.001,t+len);
 s.connect(f).connect(a).connect(mix());s.start(t,Math.random()*2);s.stop(t+len)}
const sfx={
 thud(p=.6){if(audio&&audio.currentTime-(sfx.last??-1)<.12)return;sfx.last=audio?.currentTime;tone('sine',120,38,.2+p*.12,.35+p*.35);noise('lowpass',320,.14,.3+p*.3)},
 shot(p=1){noise('highpass',2600,.09,.35+p*.15);tone('square',1500,260,.07,.16);tone('sine',190,70,.1,.25)},
 // 아이스하키식 타격음. 값만 바꾸면 바로 반영됩니다
 // 촤아악: 채가 바닥을 긁는 소리 (준비 동작 길이만큼 점점 커지다가 타격 직전에 끝난다)
 scrape(len=.18){sweep('bandpass',1500,6200,len+.03,.55,len*.85,.8);sweep('highpass',4500,7500,len+.02,.22,len*.8)},
 // 팍: 딱 끊어지는 파열음 + 채의 울림 + 묵직한 저음 + 얼음 가르는 꼬리 + 펜스에 울리는 잔향
 slap(p=.5,pass=false){const k=pass?.7:1;
  sweep('highpass',2200,1800,.035,(.9+p*.5)*k,.001);sweep('bandpass',1900,700,.09,(1+p*.6)*k,.001,1.2);
  tone('triangle',pass?620:430,140,.07,(.35+p*.25)*k);tone('sine',160+p*40,42,.13+p*.12,(.55+p*.35)*k);
  sweep('bandpass',6500,2400,.16+p*.24,(.16+p*.2)*k,.012,.9);
  sweep('bandpass',1300,600,.12,(.12+p*.2)*k,.004,1,.085)},
 cheer(){noise('bandpass',850,2.8,.5,.45);noise('bandpass',1700,2.2,.22,.7);[520,660,780].forEach((h,i)=>tone('sawtooth',h,h*1.25,1.1,.035,.15+i*.09))}
};
// 타격: 소리, 접점 충격파, 타격 방향으로 튀는 파편, 공 궤적 잔상
function launchFx(v,a,pass){
 const p=Math.min(1,Math.max(0,(v-8)/22));sfx.slap(p,pass);b.streak=time+.25+p*.25;b.trace=[[b.x,b.y,b.z]];b.power=p;
 fx.push({x:b.x,y:b.y,z:b.z+.05,ring:.35+p*.8,t:time,life:.22});
 for(let i=0;i<5+p*12;i++){const d=a+(Math.random()-.5)*1.1,s=3+Math.random()*(4+p*8);fx.push({x:b.x,y:b.y,z:b.z+.1,vx:Math.cos(d)*s,vy:Math.sin(d)*s,vz:Math.random()*3,t:time,life:.22})}}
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
