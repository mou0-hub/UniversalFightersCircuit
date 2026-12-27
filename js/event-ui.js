// 이벤트 연출: 기본 카드를 상세 카드로 바꾼다. 선택은 원래 버튼을 눌러 처리
const EV_INFO={sponsor:['💼','후원사가 함께하자고 연락해 왔습니다. 현금과 팬심, 선수단 분위기를 따져 보세요.'],camp:['⛺','비시즌 시설을 빌릴 기회입니다. 비용을 들이면 선수단이 성장합니다.'],rift:['⚡','라커룸 공기가 심상치 않습니다. 방치하면 사기가 떨어집니다.'],supply:['📦','장비 업체가 강화 재료를 묶음으로 제안합니다.'],charity:['🤝','지역 자선 경기 초청장이 도착했습니다. 팬은 늘지만 선수들은 지칩니다.'],tv:['📺','방송국에서 출연을 요청했습니다.'],fan:['✍️','팬들이 사인회를 기다리고 있습니다.'],slump:['🌧','연패가 이어지며 팬들이 흔들립니다. 어떻게 대응할까요?']};
const EV_KEY={money:['자금','구단 예산'],fans:['팬','티켓 수입에 반영'],morale:['사기','훈련 성공률·재계약'],pop:['인기','높을수록 요구 주급 상승'],xp:['성장','선수 경험치'],shard:['강화 파편','장비 강화 재료'],core:['강화 코어','장비 강화 재료'],star:['보호석','강화 하락 방지']};
function evChips(f){const list=Object.entries(f).filter(([k,v])=>v&&EV_KEY[k]);if(!list.length)return '<em>변화 없음</em>';
 return list.map(([k,v])=>{const c=C.clubs[C.my];let extra=EV_KEY[k][1];
  if(k==='money'||k==='fans')extra=`${Math.round(c[k])} → ${Math.round(k==='fans'?Math.max(500,c[k]+v):c[k]+v)}`;
  if(k==='fans'&&C.mode==='manager')extra+=`, 홈 티켓 ${v>0?'+':''}${Math.round(v*CD.money.ticket)}`;
  return `<em class="${v>0?'gain':'loss'}"><b>${EV_KEY[k][0]} ${v>0?'+':''}${v}</b><small>${extra}</small></em>`}).join('')}
function evDress(){
 if(typeof C==='undefined'||!C)return;
 if(C.mode==='manager'&&!C.wageCut){for(const q of squad(C.my))q.wage=Math.min(q.wage,wageAsk(q,C.my));C.wageCut=1;save()}
 const e=C.pending?.length&&CD.events.find(e=>e.id===C.pending[0]);if(!e)return;
 const card=[...main.querySelectorAll('section')].find(s=>!s.classList.contains('ev')&&s.querySelector('h3')?.textContent===e.text);if(!card)return;
 const old=[...card.querySelectorAll('button')],[icon,desc]=EV_INFO[e.id]??['📣','선택에 따라 구단의 상황이 달라집니다.'];
 card.classList.add('ev');for(const n of card.children)n.hidden=true;
 card.append(el(`<div class="ev-top"><i>${icon}</i><h2>${esc(e.text)}</h2><p>${desc}</p></div>`));
 e.pick.forEach(([t,f],i)=>{const b=document.createElement('button');b.className='ev-pick';b.innerHTML=`<strong>${esc(t)}</strong><span>${evChips(f)}</span>`;b.onclick=()=>{old[i]?.click();toast(`${t} 선택 완료`)};card.append(b)});
}
new MutationObserver(evDress).observe(main,{childList:true,subtree:true});evDress();
