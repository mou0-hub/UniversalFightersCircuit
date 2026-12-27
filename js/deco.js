// 꾸미기: 뽑기·로테이션 상점·옷장. 상품은 deco-data.js
const DECO_KIND={hair:'헤어',goggle:'고글',neck:'목걸이',acc:'얼굴·귀 장식',wear:'몸 장식',dye:'염색약'};
const decoItem=id=>DECO.items.find(x=>x[0]===id);
const decoStat=it=>it[1]==='dye'?{}:Object.fromEntries(DECO.bonus[it[3]].map((v,i)=>[it[5][i],v+(i?0:decoLv(it[0])-1)]));
const decoText=it=>Object.entries(decoStat(it)).map(([n,v])=>n+' +'+v).join(' · ')||'효과 없음';
for(const[n,c]of[...DECO.basicDye,...DECO.items.filter(x=>x[1]==='dye').map(x=>[x[2],x[4]])])COSMETIC.push(['dye'+c,'haircolor',n,0,c]);
function decoLook(q){const g=decoItem(q?.deco?.goggle),n=decoItem(q?.deco?.neck);const a=decoItem(q?.deco?.acc),w=decoItem(q?.deco?.wear);return{...a&&{acc:a[6]},...w&&{wear:w[6]},...g&&{goggle:g[4],goggleShape:g[6]},...n&&{neck:n[4],neckShape:n[6]}}}
// 처음에는 모두 성별에 맞는 기본 머리
function decoInit(){if(!C)return;let n=0;const basic=Object.keys(HAIR).filter(k=>HAIR[k].basic);
 for(const q of C.players){if(q.deco)continue;const l=basic.filter(k=>HAIR[k].sex===(isFemale(q)?'f':'m'));q.look??={};
  q.look.hair=l[Math.random()*l.length|0];delete q.look.hairId;delete q.look.haircolorId;q.deco={};n++}
 if(n){C.deco??=[];save()}}
// 능력치: 장비 보너스에 꾸미기를 더한다
{const base=bonus;bonus=q=>{const r=base(q);for(const id of[q.look?.hair,q.deco?.goggle,q.deco?.neck,q.deco?.acc,q.deco?.wear]){const it=decoItem(id);if(it)for(const[n,v]of Object.entries(decoStat(it)))r.b[n]=(r.b[n]??0)+v}return r}}
withGear=fn=>{const keep=squad(C.my).filter(q=>(q.eq||q.deco)&&(C.mode==='manager'||q.pid===C.me)).map(q=>[q,q.stat]);for(const[q]of keep)q.stat=boosted(q);try{return fn()}finally{for(const[q,s]of keep)q.stat=s}};
function decoWear(q,id){const[,kind,,,col]=decoItem(id);q.look??={};
 if(kind==='hair')q.look.hair=id;else if(kind==='dye')q.look.haircolorId='dye'+col;else q.deco[kind]=q.deco[kind]===id?null:id;save()}
// 썸네일: 캐릭터에 해당 상품만 입혀 머리(목걸이는 목)를 확대해 그린다. [배율, 중심 높이]
const THUMB={hair:[105,1.88],goggle:[150,1.85],neck:[230,1.38],acc:[135,1.85],wear:[68,1.05],dye:[105,1.88]},thumbs={};
function decoThumb(id,kind,hair,color,deco={}){
 if(thumbs[id]||!window.paintChibi)return thumbs[id]??'';
 const cv=document.createElement('canvas');cv.width=cv.height=144;
 const S=chibiSpec({},{pid:1,look:{hair},deco});S.hair=color;paintChibi(cv,S,-.35,...THUMB[kind]);return thumbs[id]=cv.toDataURL()}
const itemThumb=it=>{const[id,kind,,,col]=it;return decoThumb(id,kind,kind==='hair'?id:kind==='neck'?'bald':'bm2',kind==='dye'?col:'#6b4128',{[kind]:id})};
const thumbImg=src=>`<img src="${src}" alt="" style="display:block;width:72px;height:72px;margin:0 auto">`;
const decoChip=(it,sub)=>`<span style="display:flex;flex-direction:column;align-items:center">${thumbImg(itemThumb(it))}<b style="color:${EQ.grade[it[3]][1]}">${it[2]}</b>${canStar(it)?starText(decoLv(it[0])):''}<small>${DECO_KIND[it[1]]} · ${EQ.grade[it[3]][0]}<br>${sub??decoText(it)}</small></span>`;
function decoRoll(rnd=Math.random){let r=rnd()*100,g=0;while(g<4&&(r-=DECO.rate[g])>=0)g++;const l=DECO.items.filter(x=>x[3]===g);return l[rnd()*l.length|0]}
function decoPulls(n){ask(`꾸미기 ${n}회 뽑기 ◆ ${price(DECO.pull*(n>1?9:1))}`,()=>decoPullsNow(n))}
function decoPullsNow(n){if(!spend(price(DECO.pull*(n>1?9:1))))return;
 const html=Array.from({length:n},()=>{const it=decoRoll(),note=decoGive(it[0]);return`<div class="eq-item" style="--g:${EQ.grade[it[3]][1]}">${decoChip(it,note)}</div>`}).join('');
 save();pop(`<h3>꾸미기 획득</h3><div class="eq-reveal">${html}</div>`,[])}
// 옷장: 선수 관리 화면에서 보유품을 착용
function closet(box,q){
 const row=(title,list)=>{const d=el('<div class="cos-row"></div>');d.append(...list);box.append(el(`<h4>${title}</h4>`),d)};
 const dye=col=>q.look?.haircolorId==='dye'+col;
 row('기본 머리',[['bald',{name:'빡빡이'}],...Object.entries(HAIR).filter(([,h])=>h.basic&&h.sex===(isFemale(q)?'f':'m'))].map(([k,h])=>B(`<span style="display:flex;flex-direction:column;align-items:center">${thumbImg(decoThumb('basic-'+k,'hair',k,'#6b4128'))}${h.name}</span>`,()=>{(q.look??={}).hair=k;save()},q.look?.hair===k?'on':'')));
 row('기본 염색',DECO.basicDye.map(([n,col])=>B(`<i style="background:${col}"></i>${n}`,()=>{(q.look??={}).haircolorId='dye'+col;save()},dye(col)?'on':'')));
 for(const[kind,title]of Object.entries(DECO_KIND)){
  const list=DECO.items.filter(x=>x[1]===kind&&C.deco?.includes(x[0])&&(kind!=='hair'||hairFor(isFemale(q)?'f':'m').includes(x[0])));
  row(title,list.length?list.map(it=>B(decoChip(it),()=>decoWear(q,it[0]),(kind==='hair'?q.look?.hair===it[0]:kind==='dye'?dye(it[4]):q.deco?.[kind]===it[0])?'on':'')):[el('<small>뽑기나 로테이션에서 얻을 수 있어요</small>')])}}
{const base=cosView;cosView=(box,q,shop)=>{base(box,q,shop);if(!shop){closet(box,q);starRow(box)}}}
// 뽑기 탭: 장비 뽑기와 꾸미기 뽑기만
function decoGacha(){
 const g=card('꾸미기 뽑기',`<p>${EQ.grade.map(([n,c],i)=>`<i style="color:${c}">${n} ${DECO.rate[i]}%</i>`).join(' · ')}</p>`);
 g.append(B(`1회 ◆ ${price(DECO.pull)}`,()=>setTimeout(()=>decoPulls(1))),B(`10회 ◆ ${price(DECO.pull*9)}`,()=>setTimeout(()=>decoPulls(10)),'hot'));main.append(g)}
// 로테이션 상점
SHOP['로테이션']=()=>{
 const turn=Math.floor(C.round/DECO.every),key=C.season+'-'+turn+'-4';
 if(C.rot?.key!==key){C.rot={key,sold:[]};const seen=new Set();while(seen.size<DECO.show.deco)seen.add(decoRoll()[0]);C.rot.deco=[...seen];
  const slot=Object.keys(EQ.slots);const fixed=new Set();while(fixed.size<DECO.show.shopGear){const j=Math.random()*EQ.shop.length|0;if(!EQ.shop[j][5])fixed.add(j)}
  C.rot.gear=[...[...fixed].map(i=>({s:EQ.shop[i][0],g:0,shop:i})),...Array.from({length:DECO.show.rareGear}).map(()=>{let r=Math.random()*100,g=0;while(g<4&&(r-=EQ.grade[g][2])>=0)g++;return{s:slot[Math.random()*slot.length|0],g,type:Object.keys(TYPES)[Math.random()*3|0],v:Math.random()<.5?1:0}})];save()}
 const c=card('로테이션 상점',`<p>${DECO.every-C.round%DECO.every}경기 뒤 상품이 바뀝니다</p>`),box=el('<div class="sp-grid"></div>');c.append(box);main.append(c);
 const add=(id,html,cost,have,buy)=>{const sold=have||C.rot.sold.includes(id);box.append(B(`${html}<em class="sp-price">${sold?'보유':'◆ '+cost}</em>`,()=>{if(!sold)ask(`${html}<br>구매 ◆ ${cost}`,()=>{if(!spend(cost))return;C.rot.sold.push(id);buy();save();toast('구매했습니다')})},sold||money()<cost?'sp-item poor':'sp-item'))};
 for(const id of C.rot.deco){const it=decoItem(id);add(id,decoChip(it),price(DECO.price[it[3]]),decoFull(id),()=>decoGive(id))}
 C.rot.gear.forEach((o,i)=>add('gear'+i,`${card_(o)}<small>${EQ.grade[o.g][0]} · ${Object.entries(eqMod(o)).map(([n,v])=>n+' +'+v).join(' · ')}</small>`,price(o.shop!=null?EQ.shop[o.shop][2]:DECO.price[o.g]+200),starDust(o)>0,()=>gain({...o})))};
// 상점 탭: 로테이션, 뽑기
{const rotation=SHOP['로테이션'],gacha=SHOP['뽑기'];for(const k of Object.keys(SHOP))delete SHOP[k];
 Object.assign(SHOP,{'로테이션':rotation,'뽑기':()=>{gacha();decoGacha()},'별가루 상점':dustCard})}
renderStep('deco',()=>{},decoInit);
render();
