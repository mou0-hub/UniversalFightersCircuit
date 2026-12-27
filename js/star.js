// 성급과 별가루. 숫자는 deco-data.js의 STAR
const starOf=it=>it.star??1,starText=n=>`<span style="color:#ffb020">${'★'.repeat(n)}${'☆'.repeat(STAR.max-n)}</span>`;
const eqKey=it=>it.shop!=null?'shop'+it.shop:[it.s,it.g,it.type].join()+(it.v?',v':'');
const addDust=n=>{C.dust=(C.dust??0)+n;return n};
// 같은 장비가 이미 최대 성급이면 지급 대신 바꿔 줄 별가루 수
const starDust=o=>(C.inv??[]).some(i=>eqKey(i)===eqKey(o)&&starOf(i)>=STAR.max)?STAR.dust[o.g??0]:0;
{const base=eqMod;eqMod=it=>{const m=base(it),n=starOf(it)-1;Object.keys(m).slice(0,2).forEach(k=>m[k]+=n);return m}}
function starButtons(it){
 const lv=starOf(it);if(lv>=STAR.max)return[];
 const need=STAR.need[lv-1],mats_=C.inv.filter(i=>i!==it&&i.uid!==it.uid&&eqKey(i)===eqKey(it)&&!owner_(i)).sort((a,b)=>starOf(a)-starOf(b)||(a.up??0)-(b.up??0));
 return[[`★ 성급 올리기 (${mats_.length}/${need})`,()=>{if(mats_.length<need)return toast('같은 장비가 부족합니다');
  ask(`<b>${eqName(it)}</b> → ★${lv+1}<br>소모: ${mats_.slice(0,need).map(eqName).join(', ')}${lv+1>=STAR.max?'<br>남는 같은 장비는 별가루로 바뀝니다':''}`,()=>{
  for(const m of mats_.slice(0,need))C.inv.splice(C.inv.indexOf(m),1);it.star=lv+1;
  if(it.star>=STAR.max)for(const m of C.inv.filter(i=>i!==it&&eqKey(i)===eqKey(it)&&!owner_(i))){addDust(STAR.dust[m.g??0]);C.inv.splice(C.inv.indexOf(m),1)}
  save();toast(`★${it.star} 달성`)})}]]}
// 고글·목걸이: C.star는 성급, C.dup은 모아 둔 중복분
const decoLv=id=>C?.star?.[id]??1,canStar=it=>['goggle','neck','acc','wear'].includes(it[1]);
const decoFull=id=>{const it=decoItem(id);return!!C.deco?.includes(id)&&(!canStar(it)||(C.dup?.[id]??0)>=STAR.need.slice(decoLv(id)-1).reduce((a,v)=>a+v,0))};
// 지급하고 결과 문구를 돌려준다
function decoGive(id){C.deco??=[];
 if(!C.deco.includes(id)){C.deco.push(id);return null}
 if(decoFull(id))return`별가루 +${addDust(STAR.dust[decoItem(id)[3]])}`;
 (C.dup??={})[id]=(C.dup[id]??0)+1;return`성급 재료 ${C.dup[id]}개`}
function decoStarUp(id){const lv=decoLv(id),need=STAR.need[lv-1];
 if((C.dup?.[id]??0)<need)return toast('같은 상품이 부족합니다');
 ask(`${decoItem(id)[2]} → ★${lv+1}<br>중복분 ${need}개를 사용합니다`,()=>{C.dup[id]-=need;(C.star??={})[id]=lv+1;save();toast(`★${lv+1} 달성`)})}
// 별가루 상점: [재료, 이름, 필요 별가루, 받는 개수]
const DUST_SHOP=[['star','보호석',40,1],['core','강화 코어',25,1],['shard','강화 파편',10,5]];
function dustCard(){
 const c=card(`✦ 보유 별가루 ${C.dust??0}`,'<p>장비를 분해해 모은 별가루를 강화 재료로 교환합니다</p>');
 for(const[key,name,cost,n]of DUST_SHOP)c.append(B(`${name} ${n}개 · 별가루 ${cost}<br><small>보유 ${mats()[key]??0}</small>`,()=>{if((C.dust??0)<cost)return toast('별가루가 부족합니다');ask(`별가루 ${cost}개로 ${name} ${n}개 교환`,()=>{if((C.dust??0)<cost)return;C.dust-=cost;mats()[key]=(mats()[key]??0)+n;save()})}));main.append(c)}
function starRow(box){
 const up=DECO.items.filter(it=>canStar(it)&&C.deco?.includes(it[0])&&decoLv(it[0])<STAR.max);if(!up.length)return;
 const d=el('<div class="cos-row"></div>');
 d.append(...up.map(it=>B(`<span>${it[2]} ${starText(decoLv(it[0]))} <small>${C.dup?.[it[0]]??0}/${STAR.need[decoLv(it[0])-1]}</small></span>`,()=>decoStarUp(it[0]))));
 box.append(el('<h4>성급 올리기</h4>'),d)}

// 선수 성급: 장비를 분해해 모은 별가루로 올린다. 성급마다 모든 능력치 +2
const PSTAR={cost:[30,60,120,200],plus:2};
const gearDust=it=>STAR.dust[it.g??0]*starOf(it);
function playerStarUp(q){
 const lv=q.star??1,cost=PSTAR.cost[lv-1];
 if(!cost)return toast('이미 최대 성급입니다');
 if((C.dust??0)<cost)return toast(`별가루가 부족합니다 (${C.dust??0}/${cost}). 장비를 분해해 모으세요`);
 ask(`<b>${esc(q.name)}</b> ★${lv} → ★${lv+1}<br>별가루 ${cost}개를 사용해 모든 능력치 +${PSTAR.plus}`,()=>{
  if((C.dust??0)<cost||(q.star??1)!==lv)return;C.dust-=cost;q.star=lv+1;
  for(const k in q.stat)q.stat[k]=lim(q.stat[k]+PSTAR.plus);
  save();toast(`${q.name} ★${q.star} 달성`)})}
const playerStarButton=q=>{const lv=q.star??1,cost=PSTAR.cost[lv-1];
 const b=B(`${starText(lv)}<br><small>${cost?`성급 올리기 · 별가루 ${C.dust??0}/${cost}`:'최대 성급'}</small>`,()=>setTimeout(()=>playerStarUp(q)));
 b.style.cssText='position:absolute;left:8px;bottom:8px;z-index:2';return b};
