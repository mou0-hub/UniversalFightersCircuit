// 고유 캐릭터: 도감, 외형, 선수 뽑기(천장·중복 조각), 3성 승급. sd.js 다음에 불러옵니다
// [id, 이름, 성별, 등급, 성향, 키, 몸무게, 피부, 머리색, 머리모양, 포인트색, 특성, 설명, 올림, 내림]
const CHAR_ROWS=[
['harin','강하린','여',0,'스트라이커',164,54,'#f6d2b8','#d98a9a','tail','#e5738a','첫걸음','출발이 빠른 침투형','가속도 골결정력','몸싸움'],
['junho','서준호','남',0,'커맨더',176,68,'#eabf98','#2e2a28','side','#e8b020','조율','시야가 넓은 주장감','짧은패스 판단','속도'],
['taegu','마태구','남',0,'파이터',186,94,'#c98e66','#4a3022','crop','#d85a3a','버티기','밀리지 않는 큰 몸','몸싸움 태클','민첩'],
['dami','오다미','여',0,'허슬러',160,56,'#e3ab80','#8a5a34','bob','#3aa57a','투지','끝까지 따라붙는다','지구력 블로킹','슛파워'],
['sora','윤소라','여',0,'파이터',178,70,'#f2c9a6','#4a5266','bun','#4d8dff','각 좁히기','침착한 골문지기','블로킹 반응속도','긴패스'],
['leo','한레오','남',1,'드리블러',170,60,'#f8dcc4','#c9863a','spike','#ff8a3d','잔발','좁은 곳을 빠져나간다','터치 민첩','태클'],
['nari','백나리','여',1,'슈터',167,57,'#fbe3d0','#6a3f7a','long','#a778e8','먼 거리','중거리에서 정확하다','중거리슛 커브','가속도'],
['dohun','임도훈','남',1,'허슬러',182,80,'#b9784f','#1f1b1a','afro','#2fbf8f','벽','슛길에 몸을 던진다','블로킹 슬라이딩','커브'],
['yuna','채유나','여',1,'커맨더',158,50,'#f4cfae','#a83f2e','twin','#ff6b5a','지휘','짧은 패스를 잇는다','짧은패스 반응속도','몸싸움'],
['minsu','고민수','남',1,'파이터',190,88,'#eec39c','#5b6470','crop','#6aa0c8','높은 손','긴 팔의 골키퍼','블로킹 몸싸움','속도'],
['ian','류이안','남',2,'스트라이커',178,70,'#f3d3bd','#dfe6ee','swept','#35c6d8','역습','빈 뒷공간을 찌른다','속도 골결정력','태클'],
['seri','문세리','여',2,'드리블러',163,52,'#a96f4c','#f2b63c','braid','#ffc53d','리듬','드리블로 흔든다','터치 커브','몸싸움'],
['kang','강무진','남',2,'파이터',193,102,'#8f5a3c','#101010','mohawk','#e0483c','돌진','부딪치면 날려 버린다','몸싸움 적극성','민첩'],
['haeun','신하은','여',2,'커맨더',170,58,'#f9ddc8','#233f7a','long','#5a8cff','긴 연결','한 번에 반대편으로','긴패스 판단','슬라이딩'],
['roa','정로아','여',2,'허슬러',172,63,'#d59a70','#d8d0c4','bob','#44d0a0','철벽 반사','가까운 슛에 강하다','반응속도 민첩','긴패스'],
['cheon','천우현','남',3,'슈터',184,76,'#f1ccae','#c8323c','swept','#ff3d55','대포','골대를 뚫는 슛','슛파워 중거리슛','태클'],
['ariel','아리엘','여',3,'드리블러',168,55,'#fde6d6','#7fd8e8','twin','#7ae8ff','물결','몸을 흘리며 제친다','민첩 터치','몸싸움'],
['baek','백산','남',3,'파이터',196,98,'#c4865e','#e9e4da','side','#ffb000','산맥','골문을 가득 채운다','블로킹 반응속도','가속도'],
['seol','설이서','여',4,'스트라이커',166,53,'#fbe0d2','#f4f0ff','long','#c9a8ff','빙결 질주','링크에서 가장 빠르다','속도 가속도 골결정력','몸싸움'],
['gyeom','태겸','남',4,'커맨더',181,74,'#d9a57c','#141a33','swept','#ffd24a','지배자','경기의 흐름을 읽는다','긴패스 판단 짧은패스','슬라이딩'],
['yujin','남유진','여',0,'슈터',169,58,'#f3cdb0','#3b2b28','bun','#b9c84a','첫 조준','차분하게 골문을 노린다','골결정력 중거리슛','태클'],
['dohyun','김도현','남',0,'스트라이커',178,70,'#eabf98','#1f1c1b','crop','#e0574f','돌진','빈틈을 향해 달린다','속도 골결정력','긴패스'],
['seoyeon','이서연','여',0,'커맨더',167,57,'#f6d2b8','#4a2f1d','bob','#6aa8e8','살핌','동료 위치를 먼저 본다','판단 짧은패스','몸싸움'],
['minho','박민호','남',0,'파이터',182,84,'#c98e66','#2e2a28','spike','#c9702f','뚝심','부딪혀도 버틴다','몸싸움 밸런스','민첩'],
['jiwoo','최지우','여',0,'드리블러',162,52,'#f8dcc4','#8a5a34','twin','#f08fc0','살금','좁은 틈을 파고든다','터치 민첩','태클'],
['gunwoo','정건우','남',0,'허슬러',174,68,'#e3ab80','#3b2b28','side','#48b57c','성실','끝까지 뛴다','지구력 적극성','커브'],
['harang','문하랑','여',0,'슈터',171,61,'#f2c9a6','#c9863a','long','#e8c14a','노림','먼 거리도 노린다','중거리슛 슛파워','태클'],
['taemin','유태민','남',0,'드리블러',169,63,'#dfae86','#24324f','afro','#3fd0c0','흔들기','몸짓으로 속인다','민첩 커브','블로킹'],
['baenari','배나리','여',0,'파이터',174,66,'#e6b692','#b4452f','braid','#ff8a5c','끈질김','태클을 아끼지 않는다','태클 슬라이딩','골결정력'],
['seungho','조승호','남',0,'커맨더',180,74,'#f4d2b6','#5a4636','swept','#8b9bd6','길 찾기','긴 패스를 즐긴다','긴패스 판단','가속도'],
['syuna','신유나','여',0,'파이터',172,64,'#f6d2b8','#2a2430','bun','#7fd0ff','손끝','반응이 빠른 골문지기','반응속도 블로킹','긴패스'],
['daeho','장대호','남',0,'파이터',190,90,'#c99470','#1c1a19','crop','#9aa4b4','벽','큰 몸으로 골문을 막는다','블로킹 몸싸움','민첩'],
['suwan','고수완','남',0,'허슬러',176,69,'#eabf98','#6a4a30','mohawk','#d8a23a','몸 던지기','몸을 던져 막아낸다','반응속도 적극성','슛파워'],
['jaemin','한재민','남',0,'스트라이커',183,77,'#f4d2b6','#3a2a20','swept','#f06a4a','솟구침','문전에서 한 박자 빠르다','골결정력 가속도','태클'],
['chaewon','송채원','여',0,'커맨더',164,55,'#f8dcc4','#1f1c2b','long','#9b8cf0','연결고리','짧게 주고 다시 받는다','짧은패스 터치','슛파워'],
['donghyuk','임동혁','남',0,'허슬러',168,65,'#c99470','#2e2a28','crop','#58b8e0','쉼 없음','압박을 멈추지 않는다','지구력 속도','커브'],
['sumin','권수민','여',0,'슈터',176,63,'#eabf98','#b4452f','tail','#f2a93b','감아 차기','휘어지는 슛을 즐긴다','커브 중거리슛','몸싸움'],
['hyunsik','구현식','남',0,'파이터',187,85,'#a06c4a','#1c1a19','afro','#7ac96a','긴 팔','골문 구석까지 손이 닿는다','반응속도 블로킹','가속도'],
['taeo','차태오','남',1,'스트라이커',180,73,'#dfae86','#24324f','spike','#2fc4c4','문전 본능','흐른 공을 놓치지 않는다','골결정력 반응속도','긴패스'],
['bomi','진보미','여',2,'파이터',176,72,'#e6b692','#b4452f','braid','#ff7a59','맞불','몸싸움을 피하지 않는다','몸싸움 태클','커브'],
['rain','도레인','남',3,'커맨더',178,69,'#f4d2b6','#5f8fd9','side','#4dd2ff','빗길 패스','수비 사이로 패스를 꽂는다','짧은패스 긴패스 판단','몸싸움'],
['nova','노바','여',4,'드리블러',165,54,'#fadccb','#ff6fae','twin','#ff7ad0','잔상','방향 전환이 보이지 않는다','민첩 터치 가속도','블로킹']];
const CHARS=CHAR_ROWS.map(([id,name,sex,grade,tend,ht,wt,skin,hair,style,accent,trait,note,up,down],i)=>({id,name,sex,grade,tend,ht,wt,skin,hair,style,accent,trait,note,up:up.split(' '),down,gk:['sora','minsu','roa','baek','syuna','daeho','suwan','hyunsik'].includes(id)}));
const charOf=q=>q?.cid?CHARS.find(c=>c.id===q.cid):null;
const CG={rate:[60,27,10,2.7,.3],base:[52,57,63,70,78],shard:[5,10,20,40,80],cost:500,legend:50,top:150,star:[[20,1000,3],[50,3000,4]]};
function applyChar(q,c,keep){
 if(!keep)for(const k in q.stat)q.stat[k]=lim(CG.base[c.grade]+rint(-4,4));
 for(const k of c.up)if(k in q.stat)q.stat[k]=lim(q.stat[k]+8);if(c.down in q.stat)q.stat[c.down]=lim(q.stat[c.down]-6);
 Object.assign(q,{cid:c.id,name:c.name,tend:c.tend,gk:c.gk,ht:c.ht,wt:c.wt,grade:c.grade,star:q.star??1,look:{}});
}
// 선발 5인: 내 구단의 선수 5명을 1성 일반 캐릭터로 바꾼다
function initChars(){
 if(C.charInit)return;
 Object.assign(C,{charInit:true,shards:{},wild:0,locker:[],cpity:{l:0,t:0}});
 if(C.fresh)startSquad();
 else{const s=squad(C.my),gk=s.find(q=>q.gk),field=s.filter(q=>!q.gk).slice(0,4);
  for(const c of CHARS.slice(0,5)){const q=c.gk?gk:field.shift();if(q)applyChar(q,c,true)}}
 C.lineup=null;save();
}
const START={keeper:1,field:2,pull:5}; // 시작 인원과 묶음 뽑기 인원
function startSquad(){
 const pick=(gk,n)=>CHARS.filter(c=>c.grade===0&&c.gk===gk).sort(()=>Math.random()-.5).slice(0,n);
 C.players=C.players.filter(q=>q.club!==C.my);
 for(const c of[...pick(true,START.keeper),...pick(false,START.field)])join_(c);
 C.scout=CG.cost*START.pull;C.rebuild=true;delete C.fresh}
const owns=id=>squad(C.my).some(q=>q.cid===id)||C.locker.includes(id);
function join_(c){const q=makePlayer(C.my,{level:CG.base[c.grade],age:18+rint(0,6),gk:c.gk});applyChar(q,c);q.wage=wageAsk(q,C.my);q.years=3;return q}
function rollChar(min){
 const p_=C.cpity;p_.l++;p_.t++;let r=Math.random()*100,g=0;while(g<4&&(r-=CG.rate[g])>=0)g++;
 g=Math.max(g,min??0,p_.t>=CG.top?4:p_.l>=CG.legend?3:0);if(g>=3)p_.l=0;if(g>=4)p_.t=0;
 const pool=CHARS.filter(c=>c.grade===g),c=pool[Math.random()*pool.length|0];let note;
 if(owns(c.id)){const q=squad(C.my).find(q=>q.cid===c.id),n=CG.shard[g];if((q?.star??1)>=3){C.wild+=n;note=`만능 조각 +${n}`}else{C.shards[c.id]=(C.shards[c.id]??0)+n;note=`조각 +${n}`}}
 else if(squad(C.my).length<CD.squad.max){join_(c);note='새 선수 합류'}else{C.locker.push(c.id);note='보관함으로'}
 return{c,note};
}
function portrait(c,w=96,h=132,q){const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;cv.style.cssText=`width:${w}px;height:${h}px`;draw3d(cv,model({},q??{cid:c.id,tend:c.tend,gk:c.gk,ht:c.ht,wt:c.wt,look:{},kit:{shirt:C.clubs[C.my].color??'#3d6da8'}}),-.45,h*.66,1.2);return cv}
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function cardOf(c,sub,q){const d=el(`<div class="cc g${c.grade}"></div>`);d.append(portrait(c,88,118,q),el(`<div><b>${c.name}</b><em>${EQ.grade[c.grade][0]} · ${c.sex} · ${c.gk?'골키퍼':c.tend}</em><small>${c.trait}: ${c.note}</small>${sub?`<small class="cc-sub">${sub}</small>`:''}</div>`));return d}
function pullChars(n){
 const cost=price(CG.cost*n),aid=Math.min(C.scout??0,cost);if(!spend(cost-aid))return;C.scout=(C.scout??0)-aid;const got=[];for(let i=0;i<n;i++)got.push(rollChar(n===START.pull&&i===n-1&&!got.some(x=>x.c.grade>=2)?2:0));save();render();
 const m=el('<div class="sheet cc-pop"><section><h3>영입 결과</h3><div class="cc-grid"></div></section></div>'),box=m.querySelector('.cc-grid');
 for(const{c,note}of got.sort((a,b)=>b.c.grade-a.c.grade))box.append(cardOf(c,note));
 const x=el('<button class="hot">확인</button>');x.onclick=()=>m.remove();m.firstChild.append(x);root.append(m);
}
const block=(title,html='')=>{const s=el(`<section class="cc-sec"><h3>${title}</h3>${html}</section>`);main.append(s);return s};
SHOP['선수 뽑기']=()=>{initChars();
 const s=block('선수 영입',`<p>${CG.rate.map((r,i)=>`<i style="color:${EQ.grade[i][1]}">${EQ.grade[i][0]} ${r}%</i>`).join(' · ')}</p><p>전설 이상 확정까지 ${CG.legend-C.cpity.l}회 · 초월 확정까지 ${CG.top-C.cpity.t}회 · ${START.pull}명 영입은 희귀 이상 1명 보장</p><p>이미 가진 선수는 조각으로 바뀝니다</p>`);
 s.append(B(`1명 영입 ◆ ${price(CG.cost)}`,()=>setTimeout(()=>pullChars(1))),B(`${START.pull}명 영입 ◆ ${price(CG.cost*START.pull)}`,()=>setTimeout(()=>pullChars(START.pull)),'hot'));
 if(C.scout>0)s.append(el(`<p>🎁 첫 영입 지원금 ◆ ${C.scout} (선수 뽑기에 먼저 사용)</p>`));
 if(C.locker.length){const l=block(`보관함 ${C.locker.length}명`);for(const id of C.locker){const c=CHARS.find(c=>c.id===id);l.append(B(`${c.name} 합류`,()=>{if(squad(C.my).length>=CD.squad.max)return toast('선수단이 가득 찼습니다');C.locker=C.locker.filter(x=>x!==id);join_(c);save()}))}}
};
SHOP['승급']=()=>{initChars();const s=block(`내 캐릭터 · 만능 조각 ${C.wild}`,'<div class="cc-grid"></div>').querySelector('.cc-grid');
 for(const q of squad(C.my).filter(q=>q.cid)){const c=charOf(q),st=q.star??1,have=C.shards[c.id]??0,[need,cost,plus]=CG.star[st-1]??[];
  const d=cardOf(c,`${stars(st)} ${need?`· 조각 ${have}/${need}`:'· 최대'}`,q);
  if(need)d.lastChild.append(B(`${st+1}성 승급 ◆ ${price(cost)}`,()=>{if(have+C.wild<need)return toast('조각이 부족합니다');if(!spend(price(cost)))return;C.shards[c.id]=Math.max(0,have-need);C.wild-=Math.max(0,need-have);q.star=st+1;for(const k in q.stat)q.stat[k]=lim(q.stat[k]+plus);save();toast(`${c.name} ${q.star}성 달성`)}));
  s.append(d)}};
renderStep('chars',()=>{
 if(appScreen!=='manager'||!C||spectating)return;
 for(const q of C.players){const c=q.cid&&CHARS.find(c=>c.name===q.name);if(c&&c.id!==q.cid){q.cid=c.id;q.gk=c.gk;q.grade=c.grade}}
 if(mtab==='mhome'&&C.scout>0&&!(fmTab.mhome??0)){const s=el(`<section class="cc-sec"><h3>🎁 첫 영입 지원금 ◆ ${C.scout}</h3><p>선수가 ${squad(C.my).length}명뿐입니다. ${START.pull}명을 영입해 팀을 채우세요</p></section>`);
  s.append(B('선수 뽑기로 가기',()=>{mtab='shop';fmTab.shop=Object.keys(SHOP).indexOf('선수 뽑기')},'hot'));main.prepend(s)}
 for(const b of main.querySelectorAll('.fm-squad>button')){const q=squad(C.my).find(q=>q.cid&&b.querySelector('b')?.textContent.startsWith(q.name+' '));if(q)b.append(el(`<small style="color:${EQ.grade[q.grade][1]}">${EQ.grade[q.grade][0]} ${stars(q.star??1)}</small>`))}},
 ()=>{if(appScreen==='manager'&&C&&!C.charInit)initChars()});
render();
