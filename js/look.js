// 체형·성별·꾸미기. 능력치에는 영향이 없다. 마지막에 불러옵니다
// 배수: 어깨, 가슴, 허리, 골반, 허벅지, 종아리, 팔
const PHYSIQUE=[['밸런스형',1,1,1,1,1,1,1],['넓은 어깨형',1.28,1.16,.94,.94,1,1,1.15],['하체 강화형',.95,1,1.05,1.16,1.4,1.25,.95],['장신 슬림형',.92,.85,.82,.86,.8,.84,.8],['대형 파워형',1.22,1.28,1.3,1.18,1.26,1.2,1.26],['단신 다부짐',1.12,1.16,1.1,1.1,1.2,1.16,1.14]];
const isFemale=q=>(q?.look?.sex??(q?.pid>0&&q.pid%3===0?'f':'m'))==='f';
function bodyOf(q){
 const h=q?.ht??178,w=q?.wt??74,i=!q?0:h>=184&&w<=78?3:w>=84&&h>=178?4:h<=172&&w>=70?5:(q.pid??0)%3;
 const[name,sh,chest,waist,hip,thigh,calf,arm]=PHYSIQUE[i],female=isFemale(q),f=female?[.86,.95,.86,1.07,1,.96,.84]:[1,1,1,1,1,1,1];
 return{name,female,sh:sh*f[0],chest:chest*f[1],waist:waist*f[2],hip:hip*f[3],thigh:thigh*f[4],calf:calf*f[5],arm:arm*f[6]}}
const lookPlayer=p=>C&&p.pid?C.players.find(q=>q.pid===p.pid):null;
// 꾸미기 상품: [id, 종류, 이름, 가격, 값]. 항목을 추가하면 상점에 자동 표시
const COSMETIC=[['h1','hair','숏컷',0,'short'],['h2','hair','버즈컷',100,'buzz'],['h3','hair','포니테일',150,'tail'],['h4','hair','장발',150,'long'],
 ['c1','haircolor','블랙',0,'#1c1a19'],['c2','haircolor','브라운',0,'#4a2f1d'],['c3','haircolor','애쉬 그레이',200,'#8d8f94'],['c4','haircolor','플래티넘',250,'#d8cba8'],['c5','haircolor','버건디',200,'#5e1f28'],
 ['k1','skin','라이트',0,'#eac3a2'],['k2','skin','미디엄',0,'#c99470'],['k3','skin','탠',0,'#a06c4a'],['k4','skin','딥',0,'#6d452f'],
 ['s1','shirt','차콜 저지',200,'#2b2f36'],['s2','shirt','네이비 저지',200,'#1f335c'],['s3','shirt','화이트 저지',250,'#e4e6ea'],['s4','shirt','와인 저지',250,'#6b1f2e'],
 ['p1','pants','블랙 쇼츠',150,'#17181c'],['p2','pants','그레이 쇼츠',150,'#5b616c'],
 ['a1','acc','아이 블랙',100,'eyeblack'],['a2','acc','손목 테이프',100,'tape'],['a3','acc','마우스가드',150,'guard']];
const KIND={hair:'헤어',haircolor:'머리색',skin:'피부톤',shirt:'상의',pants:'하의',acc:'액세서리'};
const cosValue=(q,kind)=>COSMETIC.find(c=>c[0]===q?.look?.[kind+'Id'])?.[4];
{const base=gearSkin;gearSkin=p=>{const K=base(p),q=lookPlayer(p);if(!q)return K;for(const[k,key]of[['shirt','shirt'],['pants','pants'],['skin','skin'],['haircolor','hair']]){const v=cosValue(q,k);if(v)K[key]=v}return K}}
// ── 선수 화면 모델 (gear-hd의 model을 대체)
model=(e,q)=>{
 const B_=bodyOf(q),o=[],P=(x,y,z,r,col,n=12)=>o.push([x,y,z,r,col,n]);
 const skin=cosValue(q,'skin')??'#c99470',hair=cosValue(q,'haircolor')??'#2b211b',shirt=cosValue(q,'shirt')??q?.kit?.shirt??'#8c2f39',pants=cosValue(q,'pants')??q?.kit?.pants??'#232a35';
 const style=q?.look?.hair??(B_.female?'tail':'short'),acc=cosValue(q,'acc');
 const col=(s,d)=>e[s]?eqCol(e[s]):d,trim=s=>EQ.grade[e[s].g??0][1];
 const oval=(x,y,z,rx,ry,h,c,n=10)=>P(x,y,z,[[-h,rx*.4,ry*.4],[-h*.6,rx*.86,ry*.86],[0,rx,ry],[h*.6,rx*.86,ry*.86],[h,rx*.35,ry*.35]],c,n);
 // 머리: 작은 눈, 코, 입
 oval(0,0,2.06,.19,.19,.23,skin,14);P(0,0,1.8,[[-.06,.095*B_.arm,.09],[.08,.08,.08]],skin);
 for(const s of[-1,1]){oval(s*.07,.172,2.085,.022,.012,.012,'#2a2320',6);P(s*.07,.18,2.125,[[0,.046,.008],[.012,.044,.008]],hair,4);oval(s*.19,0,2.05,.025,.04,.05,skin,6)}
 P(0,.18,2.02,[[-.035,.028,.028],[.045,.01,.012]],skin,6);P(0,.165,1.94,[[0,.045,.012],[.01,.046,.012]],acc==='guard'?'#e8e8e8':'#8a4f47',4);
 if(acc==='eyeblack')for(const s of[-1,1])P(s*.085,.178,2.045,[[0,.038,.006],[.016,.038,.006]],'#101014',4);
 if(e.head){const c=eqCol(e.head);P(0,-.012,2.11,[[0,.212,.214],[.09,.2,.204],[.165,.14,.145],[.2,.05,.05]],c,16);P(0,-.08,1.99,[[0,.15,.11],[.13,.206,.14]],c);
  for(const s of[-1,1]){oval(s*.198,0,2.04,.035,.075,.085,c,8);oval(s*.22,0,2.05,.012,.03,.034,'#0e0f12',8);P(s*.11,.095,1.9,[[0,.012,.012,.03],[.13,.012,.012,-.02]],'#111317',4)}
  P(0,-.012,2.19,[[0,.198,.202],[.018,.192,.197]],trim('head'),16);for(const x of[-.09,0,.09])P(x,.07,2.25,[[0,.016,.1],[.035,.01,.08]],'#4a505b',6)}
 else if(style!=='buzz'){P(0,-.018,2.15,[[0,.202,.2],[.08,.178,.176],[.14,.09,.09]],hair,14);P(0,-.09,2.02,[[0,.14,.1],[.14,.19,.13]],hair)}
 else P(0,-.012,2.17,[[0,.19,.19],[.07,.15,.15],[.105,.06,.06]],'#3a302a',14);
 if(style==='tail')P(0,-.23,1.95,[[-.24,.02,.02,-.09],[0,.07,.065,-.02],[.2,.05,.045,.03]],hair,8);
 if(style==='long')P(0,-.13,1.92,[[-.2,.13,.05,-.02],[.05,.19,.1],[.2,.17,.09,.03]],hair,10);
 // 몸통과 골반
 const c=B_.chest,w=B_.waist,S=B_.sh;
 P(0,0,1.36,[[-.34,.215*w,.14*w],[-.14,.23*w,.145*w],[.1,.3*c,.185*c],[.24,.335*S,.17*c],[.34,.27*S,.135],[.42,.11,.09]],shirt,16);
 P(0,0,1,[[-.1,.235*B_.hip,.15*B_.hip],[.04,.222*w,.146*w]],pants,16);P(0,0,1.02,[[0,.227*w,.151*w],[.045,.227*w,.151*w]],'#15161a',16);
 if(B_.female)for(const s of[-1,1])oval(s*.11,.11*c,1.47,.105,.075,.08,shirt);
 for(const s of[-1,1]){
  const ax=s*(.35*S+.045*B_.arm),a=B_.arm,t=B_.thigh,k=B_.calf,lx=s*.135*B_.hip;
  oval(s*.335*S,0,1.6,.11*a,.11*a,.11,shirt);P(ax,0,1.42,[[-.16,.062*a,.062*a],[0,.09*a,.092*a],[.17,.082*a,.085*a]],skin);
  P(ax,0,1.52,[[-.04,.092*a,.094*a],[.09,.098*a,.1*a]],shirt);P(ax+s*.02,.015,1.12,[[-.15,.042*a,.042*a],[.02,.064*a,.066*a],[.15,.063*a,.064*a]],skin);
  oval(ax+s*.025,.02,.9,.055,.065,.08,skin);for(let i=0;i<4;i++)P(ax+s*.025+(i-1.5)*.026,.055,.81,[[-.05,.009,.011],[.045,.012,.015]],skin,5);
  if(acc==='tape')P(ax+s*.023,.018,.985,[[0,.052,.053],[.06,.056,.058]],'#eceae4');
  P(lx,0,.74,[[-.2,.082*t,.085*t],[0,.115*t,.118*t],[.22,.13*t,.135*t]],skin);P(lx,0,.83,[[-.1,.12*t,.123*t],[.14,.138*t,.143*t]],pants);
  P(lx,0,.37,[[-.2,.05*k,.052*k],[.06,.092*k,.098*k,-.012],[.19,.075*k,.078*k]],skin);P(lx,0,.23,[[-.08,.064*k,.066*k],[.09,.076*k,.08*k]],'#1d1f24');
  // 신발: 밑창, 갑피, 끈, 뒤꿈치 컵
  const up=col('shoe','#2a2d33'),line=e.shoe?trim('shoe'):'#b9bec6';
  P(lx,.07,.033,[[-.012,.09,.2],[.022,.1,.215],[.048,.098,.21]],'#111216',14);P(lx,.075,.085,[[-.02,.096,.208],[0,.096,.208]],'#e7e8ea',14);
  P(lx,.07,.13,[[-.05,.09,.195],[.02,.082,.155,-.015],[.085,.072,.095,-.07]],up,14);P(lx,-.085,.15,[[-.06,.088,.05],[.06,.075,.042]],'#14161b');
  for(let i=0;i<3;i++)P(lx,.135-i*.04,.165+i*.022,[[0,.045,.008],[.009,.045,.008]],'#f0f0f0',4);
  P(lx+s*.087,.06,.11,[[-.012,.008,.13,.01],[.018,.008,.07,-.03]],line,6);
  if(e.bottom){const g=eqCol(e.bottom);P(lx,0,.56,[[-.13,.088*k,.093*k],[0,.11*k,.115*k],[.14,.108*t,.112*t]],g,14);oval(lx,.108*k,.565,.07*k,.04,.095,'#3d424c');
   for(const z of[.455,.665])P(lx,0,z,[[0,.11*t,.115*t],[.028,.11*t,.115*t]],'#0f1013');P(lx,.15*k,.57,[[-.05,.012,.006],[.05,.012,.006]],trim('bottom'),4)}
  if(e.top){const g=eqCol(e.top);P(s*.34*S,0,1.67,[[-.07,.15*a,.15],[0,.142*a,.145],[.05,.095,.11],[.072,.035,.05]],g,14);
   P(s*.395*S,0,1.55,[[-.035,.1*a,.11],[.035,.125*a,.128]],'#31353d');oval(s*.2*S,.135*c,1.58,.11,.045,.085,g);P(s*.34*S,0,1.72,[[0,.035,.14],[.012,.03,.12]],trim('top'),8)}}
 if(e.top){for(const y of[1,-1])P(0,y*.175*c,1.45,[[0,.2*c,.008],[.035,.2*c,.008]],'#15161a',4);P(0,0,1.735,[[0,.12,.11],[.045,.09,.085]],eqCol(e.top))}
 // 채: 팔뚝부터 손까지 감싸는 일체형 건틀릿과 날
 {const g=col('claw','#3a3f48'),ax=.35*S+.045*B_.arm+.022,x=ax+.008,a=Math.max(.9,B_.arm),tip=e.claw?trim('claw'):'#aab0b9';
  if(e.claw){P(ax,.015,1.1,[[-.16,.072*a,.075*a],[.02,.082*a,.086*a],[.15,.078*a,.08*a]],g,14);oval(x,.03,.9,.082,.09,.1,g,12);
   for(const z of[1,1.19])P(ax,.015,z,[[0,.087*a,.09*a],[.03,.087*a,.09*a]],'#0f1013',14);oval(x+.055,.08,.91,.03,.04,.06,'#565d69',8);P(ax+.08*a,.02,1.11,[[-.12,.008,.022],[.12,.008,.022]],tip,4)}
  P(x,.12,.76,[[-.11,.03,.03,.11],[.09,.042,.045]],g,8);P(x,.34,.55,[[-.12,.022,.028,.12],[.12,.032,.034,-.1]],'#23262d',8);
  P(x,.56,.36,[[-.11,.004,.012,.15],[-.02,.012,.045,.04],[.08,.018,.03,-.1]],tip,6)}
 const hs=1+((q?.ht??178)-178)/178*1.25;
 return o.map(([x,y,z,r,c_,n])=>[x,y,z*hs,r.map(([dz,...v])=>[dz*hs,...v]),c_,n])};
for(const k in icons)delete icons[k];
// ── 꾸미기 상점과 가방
const ownCos=c=>!c[3]||(C.cos??[]).includes(c[0]);
function wear(q,c){const[id,kind,,,v]=c;q.look??={};const on=q.look[kind+'Id']===id;
 q.look[kind+'Id']=on?null:id;if(kind==='hair')q.look.hair=on?undefined:v;save()}
function cosView(box,q,shop){
 box.className='eq-grid eq-cos';box.innerHTML='';
 if(!shop){const d=el('<div class="cos-row"></div>');for(const[v,t]of[['m','남성'],['f','여성']])d.append(B(t,()=>{(q.look??={}).sex=v;save()},isFemale(q)===(v==='f')?'on':''));box.append(el('<h4>성별</h4>'),d)}
 for(const[kind,title]of Object.entries(KIND)){const list=COSMETIC.filter(c=>c[1]===kind&&(shop?!ownCos(c):ownCos(c)));if(!list.length)continue;const d=el('<div class="cos-row"></div>');
  for(const c of list){const swatch=c[4].startsWith('#')?`<i style="background:${c[4]}"></i>`:'';
   d.append(B(`${swatch}${c[2]}${shop?`<small>◆ ${price(c[3])}</small>`:''}`,()=>{if(!shop)return wear(q,c);if(!spend(price(c[3])))return;(C.cos??=[]).push(c[0]);wear(q,c);toast(c[2]+' 구매')},q.look?.[kind+'Id']===c[0]?'on':''))}
  box.append(el(`<h4>${title}</h4>`),d)}
 if(!box.children.length)box.append(el('<p>모든 상품을 보유했습니다</p>'))}
{const base=render;render=()=>{
 // 없어진 장갑 부위는 채로 옮긴다
 if(C?.inv?.some(i=>i.s==='glove')){for(const i of C.inv)if(i.s==='glove')i.s='claw';for(const q of C.players)delete q.eq?.glove;save()}
 base();const tabs_=main.querySelector('.eq-tabs');if(!tabs_)return;
 const q=C.players.find(p=>p.pid===eqPid);if(!q)return;
 for(const[k,t]of[['cshop','꾸미기 샵'],['cbag','꾸미기 가방']])tabs_.append(B(t,()=>eqTab=k,eqTab===k?'on':''));
 if(eqTab==='cshop'||eqTab==='cbag'){for(const b of tabs_.children)b.classList.toggle('on',b.textContent===(eqTab==='cshop'?'꾸미기 샵':'꾸미기 가방'));cosView(main.querySelector('.eq-side').lastChild,q,eqTab==='cshop')}
 main.querySelector('.eq-stats h4')?.after(el(`<p class="eq-body">${isFemale(q)?'여성':'남성'} · ${q.ht}cm · ${q.wt}kg<br><b>${bodyOf(q).name}</b></p>`))}}
