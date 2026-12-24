// 버튼, 터치 조작, 선수 설정
// 조작
const btn=(t,fn)=>{const e=document.createElement('button');e.textContent=t;e.onclick=fn;$('acts').append(e)};
Object.keys(HITS).forEach(n=>btn(n,()=>hit(n)));
btn('공 가져오기',()=>{wait=0;dead=null;trail=[];ball(p.x+Math.cos(p.h)*1.2,p.y+Math.sin(p.h)*1.2)});
btn('골대 조준',()=>{p.h=Math.atan2(-p.y,W.L-p.x);p.vx=p.vy=0;say('오른쪽 골대를 향해 섰습니다')});
$('cam').onclick=e=>{camMode=(camMode+1)%3;e.target.textContent=['중계','근접','전술'][camMode]};

for(const [label,key] of [['선수 미끄러짐','pSlip'],['공 미끄러짐','bSlip']]){const l=document.createElement('label');l.innerHTML=`${label}<input type="range" min="0" max="100" value="${W[key]*100}">`;l.lastChild.oninput=e=>W[key]=e.target.value/100;$('panel').prepend(l)}
for(const [label,change] of [['장갑 종류 바꾸기',()=>{const n=Object.keys(BATS);ctl.claw=n[(n.indexOf(ctl.claw)+1)%n.length]}],['끼는 손 바꾸기',()=>ctl.hd=-ctl.hd]]){const e=document.createElement('button');e.textContent=label;e.onclick=()=>{change();say(`조작 선수: ${ctl.hd>0?'왼손':'오른손'} ${ctl.g=='short'?'짧은':'긴'} 장갑`)};$('panel').append(e)}
let from=null;
cv.onpointerdown=e=>{if(document.body.classList.contains('left')?e.clientX>vw*.35:e.clientX<vw*.65){from=[e.clientX,e.clientY,e.pointerId];cv.setPointerCapture(e.pointerId)}};
cv.onpointermove=e=>{if(from&&e.pointerId==from[2])stick={x:Math.max(-1,Math.min(1,(e.clientX-from[0])/50)),y:Math.max(-1,Math.min(1,(from[1]-e.clientY)/50))}};
cv.onpointerup=cv.onpointercancel=e=>{if(from&&e.pointerId==from[2]){from=null;stick={x:0,y:0}}};
// 선수별 능력치: 공통값에서 출발해 개성만 덮어쓴다
let sel=me;
{const pick=document.createElement('select'),who=Object.fromEntries(players.filter(q=>!q.gk).map(q=>[q.name,q])),inputs={};
for(const n in who){const o=document.createElement('option');o.textContent=o.value=n;pick.append(o)}
pick.setAttribute('aria-label','능력치를 바꿀 선수');$('panel').append(pick);
for(const k in stat){const l=document.createElement('label');l.innerHTML=`${k} <b></b><input type="range" min="1" max="100">`;const r=l.lastChild,num=r.previousSibling;r.oninput=()=>{sel.stat[k]=+r.value;num.textContent=r.value};inputs[k]=()=>{r.value=sel.stat[k];num.textContent=sel.stat[k]};$('panel').append(l)}
for(const [label,key,min,max] of[['키(cm)','ht',160,200],['몸무게(kg)','wt',55,110]]){const l=document.createElement('label');l.innerHTML=`${label} <b></b><input type="range" min="${min}" max="${max}">`;const r=l.lastChild,num=r.previousSibling;r.oninput=()=>{sel[key]=+r.value;num.textContent=r.value};inputs[key]=()=>{r.value=sel[key];num.textContent=sel[key]};$('panel').append(l)}
{const l=document.createElement('label'),c=document.createElement('select');for(const n in CLAWS){const o=document.createElement('option');o.textContent=o.value=n;c.append(o)}c.onchange=()=>sel.claw=c.value;inputs.claw=()=>c.value=sel.claw??'블레이드';l.textContent='클로 모양';l.append(c);$('panel').append(l)}
pick.onchange=()=>{sel=who[pick.value];for(const k in inputs)inputs[k]()};for(const k in inputs)inputs[k]()}
for(const [label,key] of[['셔츠','shirt'],['바지','pants'],['채','stick']]){const l=document.createElement('label');l.innerHTML=`${label} 색<input type="color" value="${me.skin[key]}">`;l.lastChild.oninput=e=>sel.skin[key]=e.target.value;$('panel').append(l)}
