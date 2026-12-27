// 성급과 조각. 숫자는 deco-data.js의 STAR
const starOf=it=>it.star??1,starText=n=>`<span style="color:#ffb020">${'★'.repeat(n)}${'☆'.repeat(STAR.max-n)}</span>`;
const eqKey=it=>it.shop!=null?'shop'+it.shop:[it.s,it.g,it.type].join();
const addDust=n=>{C.dust=(C.dust??0)+n;return n};
// 같은 장비가 이미 최대 성급이면 지급 대신 바꿔 줄 조각 수
const starDust=o=>(C.inv??[]).some(i=>eqKey(i)===eqKey(o)&&starOf(i)>=STAR.max)?STAR.dust[o.g??0]:0;
{const base=eqMod;eqMod=it=>{const m=base(it),n=starOf(it)-1;Object.keys(m).slice(0,2).forEach(k=>m[k]+=n);return m}}
function starButtons(it){
 const lv=starOf(it);if(lv>=STAR.max)return[];
 const need=STAR.need[lv-1],mats_=C.inv.filter(i=>i!==it&&i.uid!==it.uid&&eqKey(i)===eqKey(it)&&!owner_(i)).sort((a,b)=>starOf(a)-starOf(b)||(a.up??0)-(b.up??0));
 return[[`★ 성급 올리기 (${mats_.length}/${need})`,()=>{if(mats_.length<need)return toast('같은 장비가 부족합니다');
  ask(`<b>${eqName(it)}</b> → ★${lv+1}<br>소모: ${mats_.slice(0,need).map(eqName).join(', ')}${lv+1>=STAR.max?'<br>남는 같은 장비는 조각으로 바뀝니다':''}`,()=>{
  for(const m of mats_.slice(0,need))C.inv.splice(C.inv.indexOf(m),1);it.star=lv+1;
  if(it.star>=STAR.max)for(const m of C.inv.filter(i=>i!==it&&eqKey(i)===eqKey(it)&&!owner_(i))){addDust(STAR.dust[m.g??0]);C.inv.splice(C.inv.indexOf(m),1)}
  save();toast(`★${it.star} 달성`)})}]]}
// 고글·목걸이: C.star는 성급, C.dup은 모아 둔 중복분
const decoLv=id=>C?.star?.[id]??1,canStar=it=>['goggle','neck'].includes(it[1]);
const decoFull=id=>{const it=decoItem(id);return!!C.deco?.includes(id)&&(!canStar(it)||(C.dup?.[id]??0)>=STAR.need.slice(decoLv(id)-1).reduce((a,v)=>a+v,0))};
// 지급하고 결과 문구를 돌려준다
function decoGive(id){C.deco??=[];
 if(!C.deco.includes(id)){C.deco.push(id);return null}
 if(decoFull(id))return`조각 +${addDust(STAR.dust[decoItem(id)[3]])}`;
 (C.dup??={})[id]=(C.dup[id]??0)+1;return`성급 재료 ${C.dup[id]}개`}
function decoStarUp(id){const lv=decoLv(id),need=STAR.need[lv-1];
 if((C.dup?.[id]??0)<need)return toast('같은 상품이 부족합니다');
 ask(`${decoItem(id)[2]} → ★${lv+1}<br>중복분 ${need}개를 사용합니다`,()=>{C.dup[id]-=need;(C.star??={})[id]=lv+1;save();toast(`★${lv+1} 달성`)})}
function dustCard(){
 const c=card(`조각 ${C.dust??0}`,'<p>최대 성급 장비와 중복 헤어·염색약이 조각으로 바뀝니다</p>');
 for(const[key,name,cost]of STAR.trade)c.append(B(`${name} 1개 (조각 ${cost}) · 보유 ${mats()[key]}`,()=>{if((C.dust??0)<cost)return toast('조각이 부족합니다');ask(`조각 ${cost}개로 ${name} 1개 교환`,()=>{C.dust-=cost;mats()[key]++;save()})}));main.append(c)}
function starRow(box){
 const up=DECO.items.filter(it=>canStar(it)&&C.deco?.includes(it[0])&&decoLv(it[0])<STAR.max);if(!up.length)return;
 const d=el('<div class="cos-row"></div>');
 d.append(...up.map(it=>B(`<span>${it[2]} ${starText(decoLv(it[0]))} <small>${C.dup?.[it[0]]??0}/${STAR.need[decoLv(it[0])-1]}</small></span>`,()=>decoStarUp(it[0]))));
 box.append(el('<h4>성급 올리기</h4>'),d)}
