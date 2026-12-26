// 부상 선수 출전 금지. 선발·벤치·교체·모의·컵이 모두 lineup()을 쓰므로 여기서 거른다
const tempPlayer=(n,gk)=>({pid:-n,name:`임시 콜업 ${n}`,club:C.my,gk,age:18,stat:{...stat,...Object.fromEntries(Object.keys(stat).map(k=>[k,50]))},tend:Object.keys(TEND)[0],ht:178,wt:72,g:'short',form:0,fit:100,morale:70,temp:true});
{const base=lineup;lineup=layer('lineup','injury',lineup,()=>id=>{const l=base(id);if(C?.mode!=='manager'||id!==C.my)return l;
 let n=0;const gk=!l.gk||l.gk.hurt?tempPlayer(++n,true):l.gk,field=l.field.map(q=>q.hurt||q===l.gk&&q===gk?tempPlayer(++n,false):q);
 while(field.length<4)field.push(tempPlayer(++n,false));
 return{gk,field,bench:l.bench.filter(q=>!q.hurt&&q!==gk&&!field.includes(q))}})}
// 대체는 그 경기에만. 감독이 짠 선발은 남겨 두어 회복하면 돌아온다
{const base=sync;sync=()=>{const keep=C?.mode==='manager'&&C.lineup?[...C.lineup]:null;base();
 if(keep?.some(p=>squad(C.my).some(q=>q.pid===p&&q.hurt)))C.lineup=keep}}
{const base=MVIEW.msquad;MVIEW.msquad=layer('MVIEW.msquad','injury',MVIEW.msquad,()=>()=>{base();const hurt=squad(C.my).filter(q=>q.hurt);if(!hurt.length)return;
 for(const n of main.querySelectorAll('.tk')){const q=hurt.find(q=>q.name===n.querySelector('span')?.textContent);if(q){n.classList.add('hurt');n.querySelector('i').textContent=`부상 ${q.hurt}주`}}
 main.prepend(el(`<p class="hurt-note">🚑 ${hurt.map(q=>`${esc(q.name)} (${q.hurt}주)`).join(', ')}: 회복 전까지 출전하지 않고 벤치 선수가 대신 뜁니다</p>`))})}
