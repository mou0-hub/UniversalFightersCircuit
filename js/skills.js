// 개인기 실행
const grade=q=>q.sm??TUNE.grade[q.name]??3;
// 선수가 설정한 개인기가 있으면 그것만 쓴다
const usable=q=>{const set=q.moveSet&&Object.values(q.moveSet),l=TUNE.moves.filter(m=>m.g<=grade(q)&&(!set||set.includes(m.name)));return l.length?l:[TUNE.moves[0]]};
function kickTo(q,a,v,z){b.vx=q.vx+Math.cos(a)*v;b.vy=q.vy+Math.sin(a)*v;b.vz=z;b.wz=0;b.knuckle=0;last=q;holder=null}
function perform(q,m,side){
 if(q.skillCd>time||q.stun>time||q.wind||dist(q,b)>reach(q)||b.z>.6)return false;
 const s=m.side?side:q.hd,h=q.h,n=m.g/5,miss=(val('터치',q)*n)*TUNE.skill.loose;
 kickTo(q,h+m.ball[0]*s+(rnd()-.5)*miss,m.ball[1],m.ball[2]);
 q.vx+=Math.cos(h+m.body[0]*s)*m.body[1];q.vy+=Math.sin(h+m.body[0]*s)*m.body[1];
 q.skillCd=time+TUNE.skill.cd;q.touch=time+.3;q.jostle=time+m.feint;q.jx=Math.cos(h-1.57*s);q.jy=Math.sin(h-1.57*s);
 q.spin=m.spin?{t:m.spin,w:s*6.283/m.spin}:null;q.next=m.then?{at:time+m.then[0],a:h+m.then[1]*s,v:m.then[2]}:null;
 if(m.ball[2])b.ghost=time+.4;
 // 앞의 상대는 반응속도가 느릴수록 오래 속는다
 for(const o of field(-q.team))if(dist(o,q)<TUNE.skill.range&&Math.abs(wrap(ang(q,o.x,o.y)-h))<TUNE.skill.arc)o.stun=Math.max(o.stun??0,time+m.feint*(.4+val('반응속도',o)*2)*(.5+n/2));
 q.act=m.name;snd(500,.08,.2);return true;
}
// 조작 선수: 방향키 + F. 좌우가 있는 기술은 누른 쪽이 몸의 어느 편인지 따라간다
function skill(q){
 // 방향키 또는 모바일 조이스틱 방향
 const key=[['arrowup','↑',stick.y>.5],['arrowdown','↓',stick.y<-.5],['arrowleft','←',stick.x<-.5],['arrowright','→',stick.x>.5]].filter(([k,,s])=>keys[k]||s).map(k=>k[1]).join('');
 const slots_=q.moveSet??TUNE.slots;
 const name=slots_[key]??slots_[key[0]??''],m=TUNE.moves.find(m=>m.name==name);
 if(!m)return;
 if(m.g>grade(q))return say(`${m.name}: 개인기 ${m.g}등급 필요 (현재 ${grade(q)})`);
 if(perform(q,m,(input.x||input.y)&&wrap(Math.atan2(input.y,input.x)-q.h)<0?-1:1))say('개인기: '+m.name);
}
function skillStep(q,dt){
 if(q.spin){q.h+=q.spin.w*dt;if((q.spin.t-=dt)<=0)q.spin=null}
 if(q.next&&time>q.next.at){if(dist(q,b)<reach(q)+.8)kickTo(q,q.next.a,q.next.v,0);q.next=null}
}
{const l=document.createElement('label'),s=document.createElement('select');l.textContent='개인기 등급';for(let i=1;i<=5;i++){const o=document.createElement('option');o.value=i;o.textContent='★'.repeat(i);s.append(o)}
 s.value=grade(sel);s.onchange=()=>sel.sm=+s.value;l.append(s);$('panel').append(l);
 $('panel').addEventListener('change',()=>s.value=grade(sel));
 const p_=document.createElement('p');p_.innerHTML='개인기<br>'+Object.entries(TUNE.slots).map(([k,n])=>`${k}${k?'+':''}F ${n} ${'★'.repeat(TUNE.moves.find(m=>m.name==n).g)}`).join('<br>');$('panel').append(p_)}
