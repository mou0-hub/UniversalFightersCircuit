// 직접 플레이: 공 밀착, Shift 바디체크·돌진, 모바일 컨트롤러. bat.js 다음에 불러옵니다
// ── 1) 내 선수의 공 밀착: 소유 중이거나 타격 준비 중이면 클로 앞에 붙여 둔다
const looseDribble=dribble;
dribble=()=>{
 const o=ctl,w=!!o.wind&&last===o&&(!holder||holder.team===o.team);
 if(spectating||o.stun>time||o.fall>time||o.dash||o.drag||keys.c||b.z>.7||!(w||holder===o)||dist(o,b)>reach(o)+(w?.9:0)
  ||(!w&&(o.swing>0||o.touch>time||b.ghost>time||Math.hypot(b.vx-o.vx,b.vy-o.vy)>7)))return looseDribble();
 const len=(W[o.g]+.6)/1.75,f=DRIB[keys.e&&!w?'달리기':'보통'][0]*len*.8,s=.4*o.hd*len,c=Math.cos(o.h),n=Math.sin(o.h),tx=o.x+c*f-n*s,ty=o.y+n*f+c*s;
 // 터치가 높을수록 단단히 붙고, 압박받으면 느슨해진다
 const k=Math.min(1,W.dt*(w?30:(10+10*st(o,'터치'))*(1-.45*heat(o))));
 b.vx+=(o.vx+(tx-b.x)*12-b.vx)*k;b.vy+=(o.vy+(ty-b.y)*12-b.vy)*k;b.wz=0;b.knuckle=0;last=o;target=[tx,ty];
 if(w){const m=Math.min(1,W.dt*12);b.x+=(tx-b.x)*m;b.y+=(ty-b.y)*m}
};
// ── 2) Shift: 짧게 누르면 돌진, 꾹 누르면 게이지를 모아 바디태클 (V, G는 사용 안 함)
{const down=onkeydown,up=onkeyup,G={code:'KeyG',preventDefault(){}};
 onkeydown=e=>{const k=code(e);if(k==='v'||k==='g')return;if(k.startsWith('shift'))return down({...G,repeat:e.repeat});down(e)};
 onkeyup=e=>{const k=code(e);if(k==='v'||k==='g')return;if(!k.startsWith('shift'))return up(e);
  if(ctl.chg!=null&&gaugeOf(ctl)<.25){ctl.chg=null;launch(ctl,'dash')}else up(G)}}
$('panel').insertAdjacentHTML('afterbegin','<p>Shift 짧게: 돌진 · Shift 꾹: 바디태클</p>');
// ── 3) 모바일 컨트롤러
const touchDevice=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const mc=document.createElement('div');mc.id='mc';mc.hidden=true;
mc.innerHTML='<div class="zone"><div class="base"><i></i></div></div>';document.body.append(mc);
const zone=mc.firstChild,base=zone.firstChild,knob=base.firstChild;
const key=(k,down)=>(down?onkeydown:onkeyup)({code:k==='space'?'Space':k==='shift'?'ShiftLeft':'Key'+k.toUpperCase(),repeat:false,preventDefault(){}});
let joy=null;
const steer=(x,y)=>{stick={x,y};const m=Math.hypot(x,y);keys.e=m>.95?1:0;keys.arrowup=y>.6?1:0;keys.arrowdown=y<-.6?1:0;
 knob.style.translate=`${x*40}px ${-y*40}px`;base.classList.toggle('sprint',m>.95)};
const drop=()=>{joy=null;steer(0,0);base.style.left=base.style.top=''};
zone.onpointerdown=e=>{if(joy)return;joy={id:e.pointerId,x:e.clientX,y:e.clientY};zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();base.style.left=e.clientX-r.left+'px';base.style.top=e.clientY-r.top+'px'};
zone.onpointermove=e=>{if(joy?.id!==e.pointerId)return;let x=(e.clientX-joy.x)/48,y=(joy.y-e.clientY)/48;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}steer(x,y)};
zone.onpointerup=zone.onpointercancel=e=>{if(joy?.id===e.pointerId)drop()};
// [키, 공격 이름, 수비 이름, 위치 클래스]
const BTNS=[['d','슛','태클','main'],['s','패스','전환','a'],['w','스루','—','b_'],['a','롱패스','슬라이딩','c_'],['shift','돌진','돌진','body'],['space','—','강태클','d_'],['r','띄우기','—','d_'],['f','개인기','개인기','e_'],['c','몸싸움','게다리','f_'],['b','블록','블록','g_']];
const btns=BTNS.map(([k,,,cls])=>{const n=document.createElement('button');n.className=cls;mc.append(n);let y0,held=false;
 n.onpointerdown=e=>{e.preventDefault();n.setPointerCapture(e.pointerId);y0=e.clientY;held=true;n.classList.add('on');buzz();key(k,true)};
 // 누른 채 위로 밀면 띄우기(칩·공중), 아래로 밀면 감아차기·드라이브
 n.onpointermove=e=>{if(!held||!charge||charge.key!==k)return;const dy=e.clientY-y0;charge.q=dy<-28;charge.z=dy>28;n.dataset.mod=dy<-28?'▲ 띄움':dy>28?'▼ 감아':''};
 n.onpointerup=n.onpointercancel=()=>{if(!held)return;held=false;n.classList.remove('on');n.dataset.mod='';key(k,false)};
 return n});
setInterval(()=>{const show=touchDevice&&!pad.hidden&&!paused&&!spectating;
 if(touchDevice&&!pad.hidden)pad.style.display='none';
 if(mc.hidden===show){mc.hidden=!show;if(!show){drop();for(const n of btns)n.onpointercancel()}}
 if(!show)return;const o=owner(),def=o&&o.team<0;
 BTNS.forEach(([k,a,d],i)=>{const t=def?d:a,n=btns[i];if(n.textContent!==t)n.textContent=t;n.hidden=t==='—';
  // 게이지 링
  const v=k==='shift'?(ctl.chg!=null?gaugeOf(ctl):0):charge?.key===k?gauge():0;n.style.setProperty('--v',v*360+'deg');n.classList.toggle('over',v>.85)})},50);
