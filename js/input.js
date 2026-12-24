// 키보드 커맨드
addEventListener('keydown',()=>audio??=new AudioContext(),{capture:true});addEventListener('pointerdown',()=>audio??=new AudioContext(),{capture:true});
const TKEY={'1':'수비','2':'균형','3':'공격'};
const code=e=>e.code.replace('Key','').toLowerCase();
// 누르고 있으면 게이지가 차고, 떼면 나간다
let charge=null,power=null;
const gauge=()=>charge?Math.min(1,(performance.now()-charge.t0)/1000/W.charge):null;
function fire(c){power=c.power;act(c.k,c.z,c.q);power=null}
onkeydown=e=>{const k=code(e);if(k.startsWith('arrow')||k=='space'){e.preventDefault();document.activeElement?.blur?.()}if(e.repeat)return;keys[k]=1;
 if(paused||spectating)return;
 if(k=='space')return tackle(true);
 const n=k.replace('digit','');if(TKEY[n]){coach.tactic[0]=TKEY[n];return say('감독 지시: '+TKEY[n])}
 if(k=='q'){bestMate(ctl).run=time+2.5;say('침투 요청')}
 if(k=='f')return act('f');
 if(k=='x'&&keys.z)return nutmeg();
 if(k=='c'&&holder!=ctl)return shoulder();
 if(!['s','w','a','d'].includes(k))return;
 const o=owner();if(o&&o.team<0)return act(k); // 수비는 누르는 즉시
 if(charge&&charge.key=='a'&&k=='s'){charge=null;ctl.swing=TUNE.feint.swing;foe.stun=time+TUNE.feint.stun;return say('패스 페인팅')}
 let kk=k,z=keys.z,q=keys.q;
 if(pend){clearTimeout(pend.id);if(k==pend.key&&(k=='d'||k=='a')){kk=k+k;z=z||pend.z;q=q||pend.q}else fire(pend);pend=null}
 charge={k:kk,key:k,t0:performance.now(),z,q}};
onkeyup=e=>{const k=code(e);if(k=='space')e.preventDefault?.();keys[k]=0;
 if(!charge||charge.key!=k)return;const c={...charge,power:gauge()};charge=null;
 if(c.k=='d'||(c.k=='a'&&wideZone(ctl)))pend={...c,id:setTimeout(()=>{pend=null;fire(c)},150)};else fire(c)};
onblur=()=>{keys={};charge=null};
$('panel').insertAdjacentHTML('afterbegin','<p>방향키 이동 · E 달리기(방향키 없이 E: 멈춤) · C 몸싸움 · Z+방향 드래그 · Z+X 넛맥<br>수비 중 D 누르고 있기: 압박 · C 누르고 있기: 게다리 수비<br>공격: S 패스, W 스루, QW 공중 스루, A 롱패스, ZS 드라이브 땅볼, ZQW 드라이브 공중, AS 페인팅<br>슛: D, ZD 감아차기, DD 땅볼, ZDD 땅볼 감아차기, QD 칩슛<br>F 개인기 · Q 침투 요청<br>수비: S 선수 전환, D 짧은 태클, Space 하드 태클, A 슬라이딩<br>동료가 공을 가지면 S: 패스 요청<br>S W A D는 길게 누를수록 세게. 너무 채우면 부정확</p>');
