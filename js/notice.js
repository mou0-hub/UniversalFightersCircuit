// 처리 완료 확인 창. 마지막에 불러옵니다. 버튼마다 손대지 않고 바뀐 내용을 비교해 알립니다
const ntSnap=()=>({key:`${C.season}:${C.round}:${C.my}`,money:money(),prep:C.prep,
 squad:Object.fromEntries(squad(C.my).map(q=>[q.pid,{name:q.name,wage:q.wage,years:q.years,eq:JSON.stringify(q.eq??{}),claw:q.claw??'',days:(q.days??[]).join()}])),
 inv:Object.fromEntries((C.inv??[]).map(i=>[i.uid,{name:eqName(i),up:i.up??0,fail:i.fail??0}])),
 fac:{...C.fac},youth:(C.youth??[]).map(q=>q.pid),report:C.report});
// 알림 추가: (이전, 현재) => 문장 배열. 항목을 넣으면 자동 적용
const NOTICE=[
 (a,b)=>Object.entries(b.squad).flatMap(([id,q])=>{const o=a.squad[id];
  if(!o&&a.youth.includes(+id))return`⬆️ ${q.name} 1군 승격 완료`;
  if(!o)return`✍️ ${q.name} 영입 계약 완료 (주급 ${q.wage}, ${q.years}년)`;
  if(o.wage!==q.wage||o.years!==q.years)return`📝 ${q.name} 재계약 완료 (주급 ${q.wage}, ${q.years}년)`;
  const out=[];if(o.eq!==q.eq)out.push(`🧤 ${q.name} 장비 변경 완료`);
  if(o.claw!==q.claw)out.push(`🏏 ${q.name} 채 변경: ${q.claw}`);return out}),
 (a,b)=>{const n=Object.keys(b.squad).filter(id=>a.squad[id]?.days&&a.squad[id].days!==b.squad[id].days);return n.length?[n.length>1?`🗓 ${n.length}명의 훈련 일정 적용 완료`:`🗓 ${b.squad[n[0]].name} 훈련 일정 변경 완료`]:[]},
 (a,b)=>Object.keys(a.squad).filter(id=>!b.squad[id]).map(id=>`👋 ${a.squad[id].name} 선수가 팀을 떠났습니다`),
 (a,b)=>Object.entries(b.inv).flatMap(([id,i])=>{const o=a.inv[id];
  if(!o)return`🎁 ${i.name} 획득 완료`;
  if(i.up>o.up)return`✨ 강화 성공: ${i.name}`;
  return i.up<o.up?`💥 강화 실패, 단계 하락: ${i.name}`:i.fail>o.fail?`💥 강화 실패: ${i.name}`:[]}),
 (a,b)=>Object.keys(a.inv).filter(id=>!b.inv[id]).map(id=>`🗑 ${a.inv[id].name} 처분 완료`),
 (a,b)=>CD.facility.filter(f=>(b.fac[f.id]??0)>(a.fac[f.id]??0)).map(f=>`🏗 ${f.name} ${b.fac[f.id]}단계 투자 완료`),
 (a,b)=>a.prep&&!b.prep&&note?[`📋 ${note}`]:[]
];
let ntBase=null,ntCareer=null,ntWait=0,ntBox=null;
function showNotice(lines,diff){
 if(!ntBox?.isConnected){ntBox=el('<div class="nt-back"><div class="nt-box" role="alertdialog"><h3>✅ 처리 결과</h3><ul></ul><p></p><button>확인</button></div></div>');
  const mine=ntBox;mine.querySelector('button').onclick=()=>mine.remove();document.body.append(ntBox)}
 const ul=ntBox.querySelector('ul');for(const t of lines){const li=document.createElement('li');li.textContent=t;ul.append(li)}
 ntBox.querySelector('p').textContent=diff?`자금 ${diff>0?'+':''}${Math.round(diff)} · 남은 자금 ${Math.round(money())}`:''}
function ntCheck(){
 ntWait=0;if(!C?.clubs||spectating){ntBase=null;return}
 const now=ntSnap(),old=ntBase,same=ntCareer===C&&old?.key===now.key;ntBase=now;ntCareer=C;
 if(!same)return; // 새 게임, 불러오기, 경기 진행은 알림 대상이 아님
 const lines=NOTICE.flatMap(f=>f(old,now));if(lines.length)showNotice(lines,now.money-old.money)}
new MutationObserver(()=>{ntWait||=setTimeout(ntCheck,60)}).observe(root,{childList:true,subtree:true});
ntCheck();
