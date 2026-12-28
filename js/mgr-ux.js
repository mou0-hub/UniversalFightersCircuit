// 감독 모드 보완: 부상자 자동 제외, 계약 만료 관리, 관전 안내 정리, 홈 상황판. 마지막에 불러옵니다
const inMgr=()=>appScreen==='manager'&&C?.mode==='manager';
// 1) 부상자는 선발·벤치에서 빠진다. 인원이 모자랄 때만 뛴다
{lineup=layer('lineup','mgr-ux',lineup,base=>id=>{const l=base(id);if(C?.mode!=='manager')return l;
 const all=squad(id),fit=all.filter(q=>!q.hurt).sort((a,b)=>ovr(b)-ovr(a));
 const gk=l.gk.hurt?(fit.find(q=>q.gk&&q!==l.gk)??fit.find(q=>!l.field.includes(q))??l.gk):l.gk;
 const used_=new Set([gk,...l.field.filter(q=>!q.hurt)]),field=l.field.map(q=>{if(!q.hurt&&q!==gk)return q;const r=fit.find(o=>!o.gk&&!used_.has(o))??q;used_.add(r);return r});
 return{gk,field,bench:fit.filter(q=>!q.gk&&q!==gk&&!field.includes(q)).slice(0,3)}})}
// 2) 시즌이 끝날 때 떠난 선수를 기억해 알려 준다
seasonStep('mgr-ux',kept=>{
 if(!kept)return;const{before}=kept;
 C.departed=C.players.filter(q=>before.includes(q.pid)&&q.club!==C.my).map(q=>q.name);
 if(C.departed.length)news(`팀을 떠난 선수: ${C.departed.join(', ')}`)},
 ()=>{if(C?.mode!=='manager')return;
 const before=squad(C.my).map(q=>q.pid);
 return{before}});
const expiring=()=>squad(C.my).filter(q=>q.years<=1);
const wages=()=>squad(C.my).reduce((s,q)=>s+q.wage,0);
function contracts(){
 const m=el('<div class="sheet"><section class="mx-sheet"></section></div>'),s=m.firstChild;root.append(m);
 const draw_=()=>{s.innerHTML=`<h3>계약 관리</h3><p>주급 합계 <b>${wages()}</b> · 자금 <b>${Math.round(C.clubs[C.my].money)}</b></p>`;
  const list=squad(C.my).sort((a,b)=>a.years-b.years||ovr(b)-ovr(a));
  for(const q of list){const w=wageAsk(q,C.my),row=el(`<div class="mx-row${q.years<=1?' warn':''}"><div><b>${esc(q.name)}</b> <em>${ovr(q)}</em><small>${q.age}세 · ${q.gk?'키퍼':q.tend} · 남은 ${q.years}년 · 현재 주급 ${q.wage}</small></div></div>`);
   const b=el(`<button class="${q.years<=1?'hot':''}">2년 재계약<small>주급 ${w}</small></button>`);b.onclick=()=>{renew(q.pid,w);save();draw_()};row.append(b);s.append(row)}
  const foot=el('<div class="mx-foot"></div>');
  if(expiring().length){const all=el(`<button class="hot">만료 예정 ${expiring().length}명 모두 재계약</button>`);all.onclick=()=>{for(const q of expiring())renew(q.pid,wageAsk(q,C.my));save();draw_()};foot.append(all)}
  const x=el('<button>닫기</button>');x.onclick=()=>{m.remove();render()};foot.append(x);s.append(foot)};
 draw_()}
// 3) 홈 상황판
function dashboard(){
 const list=squad(C.my),hurt=list.filter(q=>q.hurt),tired=list.filter(q=>!q.hurt&&q.fit<55),exp=expiring(),rank=standings().findIndex(r=>r.id===C.my)+1,fit=Math.round(list.reduce((a,q)=>a+q.fit,0)/list.length);
 // 이적시장 바로가기. 열림은 시즌 첫 라운드와 하프타임 라운드
 const open=transferOpen(),left=C.round<CD.halfSeason?`${CD.halfSeason-C.round}라운드 뒤 다시 열립니다`:'다음 시즌 시작 때 다시 열립니다';
 const top=el(`<button class="mx-market" style="display:flex;width:100%;align-items:center;gap:12px;padding:16px;text-align:left;border-radius:18px;color:#fff;background:${open?'#12603f':'#2a3142'};border:2px solid ${open?'#4be08f':'#59627a'}"><i style="font-style:normal;font-size:28px">${open?'🟢':'🔒'}</i><span style="flex:1"><b style="display:block;font-size:17px">이적시장 ${open?'열림':'닫힘'}</b><small>${open?'지금 선수를 영입할 수 있습니다':left}</small></span><u style="text-decoration:none;font-size:24px">›</u></button>`);
 top.onclick=()=>{mtab='market';render()};
 const box=el('<section class="mx-alerts"><h3>확인할 일</h3></section>');
 const alert=(icon,title,sub,go)=>{const b=el(`<button><i>${icon}</i><span><b>${title}</b><small>${sub}</small></span><u>›</u></button>`);b.onclick=()=>{go();render()};box.append(b)};
 const names=a=>a.slice(0,3).map(q=>esc(q.name)).join(', ')+(a.length>3?` 외 ${a.length-3}명`:'');
 const toSquad=()=>{mtab='msquad';fmTab.msquad=0};
 if(exp.length)alert('📝',`계약 만료 예정 ${exp.length}명`,`${names(exp)} · 스토브리그에서 결정`,()=>setTimeout(contracts));
 if(C.departed?.length)alert('👋',`지난 시즌 이탈 ${C.departed.length}명`,C.departed.map(esc).join(', ')+' · 누르면 확인 처리',()=>{C.departed=[];save()});
 if(hurt.length)alert('🚑',`부상 ${hurt.length}명 (선발 자동 제외)`,hurt.map(q=>`${esc(q.name)} ${q.hurt}주`).join(', '),toSquad);
 if(tired.length)alert('🥵',`지친 선수 ${tired.length}명`,names(tired)+' · 휴식 권장',()=>{mtab='mgrow';fmTab.mgrow=0});
 if(list.length<8)alert('👥','교체 자원 부족',`현재 ${list.length}명 · ${transferOpen()?'지금 영입 가능':'다음 이적 기간에 영입'}`,()=>mtab='market');
 if(box.children.length===1)box.append(el('<p class="mx-ok">✔ 지금 챙길 문제가 없습니다</p>'));
 return[top,box]}
renderStep('mgr-ux',()=>{main.classList.remove('mx-home');if(!inMgr())return;
 if(mtab==='mhome'&&(fmTab.mhome??0)===0&&!C.pending.length){
  main.classList.add('mx-home');main.querySelector(':scope>.chips')?.remove();main.querySelector(':scope>.banner')?.remove();
  if(main.querySelector(':scope>.fm-prep'))for(const s of main.querySelectorAll(':scope>section:not(.fm-prep)'))s.remove();
  const[top,box]=dashboard();main.querySelector(':scope>.fm-tabs').after(top,box)}
 if(mtab==='msquad')for(const b of main.querySelectorAll('.fm-squad>button')){const q=squad(C.my).find(q=>b.querySelector('b')?.textContent.startsWith(q.name+' '));if(q)b.append(el(`<small class="mx-years${q.years<=1?' warn':''}">계약 ${q.years}년 · 주급 ${q.wage}</small>`))}
 for(const t of main.querySelectorAll('.subs .tk'))if(t.querySelector('.fm-hurt'))t.classList.add('mx-out')});
// 4) 관전 중에는 조작 안내를 숨긴다
new MutationObserver(()=>{const i=$('info');i.style.visibility=spectating&&!/전술 지시|골|교체|블로킹|크로스|발리|태클 성공/.test(i.textContent)?'hidden':''}).observe($('info'),{childList:true,characterData:true,subtree:true});
render();
