// 머리 스타일 데이터. 항목을 추가하면 랜덤 생성과 그림에 자동 적용됩니다
// sex: 'm' 남성, 'f' 여성, 'u' 공용. 좌표는 머리 중심 기준 [x, 앞뒤 y, 높이 z]
const HAIR={
 sports:{name:'숏 스포츠',sex:'m',draw:h=>{h.cap(.02);for(const x of[-.27,-.09,.09,.27])for(const y of[-.16,.08])h.lock([x,y,.38],[x*1.12,y+.03,.51],[x*1.2,y+.1,.56],.11);h.bangs([[-.24,-.27,.23],[0,.02,.25],[.24,.29,.23]],.11)}},
 dandy:{name:'댄디 컷',sex:'m',draw:h=>{h.cap(.04);h.bangs([[-.26,-.33,.12],[-.12,-.18,.15],[.03,-.06,.14],[.17,.09,.17],[.29,.3,.11]],.13);h.sides(-.06)}},
 parted:{name:'가르마 컷',sex:'m',draw:h=>{h.cap(.05);for(const s of[-1,1]){h.lock([s*.03,.18,.46],[s*.2,.4,.37],[s*.37,.37,.07],.15);h.lock([s*.08,.08,.46],[s*.36,.27,.33],[s*.43,.2,.02],.13)}h.sides(-.05)}},
 regent:{name:'리젠트 포마드',sex:'m',draw:h=>{h.cap(.01);for(const x of[-.2,0,.2])h.lock([x,.3,.33],[x*1.1+.04,.34,.6],[x+.14,-.24,.46],.16);h.sides(-.02)}},
 twin:{name:'트윈테일',sex:'f',draw:h=>{h.cap(.03);h.fringe();for(const s of[-1,1]){h.tie([s*.46,-.08,.24]);h.lock([s*.45,-.08,.24],[s*.68,-.08,-.08],[s*.6,-.02,-.62],.16);h.lock([s*.36,.24,.22],[s*.44,.3,-.08],[s*.4,.3,-.3],.07)}}},
 bob:{name:'단발머리',sex:'f',draw:h=>{h.cap(.03);h.fringe();h.curtain(-.34)}},
 tail:{name:'포니테일',sex:'f',draw:h=>{h.cap(.03);h.fringe();h.sides(-.2);h.tie([0,-.34,.36]);h.lock([0,-.36,.37],[.34,-.56,.3],[.54,-.3,-.45],.21)}},
 bun:{name:'만두머리',sex:'f',draw:h=>{h.cap(.03);h.bangs([[-.08,-.33,.1],[.08,.33,.1]],.17);h.sides(-.22);for(const s of[-1,1])h.ball([s*.36,-.06,.48],.17)}},
 wolf:{name:'울프 컷',sex:'u',draw:h=>{h.cap(.04);h.bangs([[-.2,-.3,.08],[-.05,.04,.13],[.18,.27,.09]],.13);h.sides(-.18);for(const x of[-.3,-.1,.1,.3])h.lock([x,-.3,.1],[x*1.3,-.38,-.25],[x*1.9,-.34,-.52],.14)}},
 long:{name:'롱 헤어',sex:'u',draw:h=>{h.cap(.03);h.fringe();h.curtain(-.78)}},
 perm:{name:'투블럭 펌',sex:'u',draw:h=>{h.cap(.14);for(const [x,y,z] of[[-.27,.2,.38],[0,.24,.43],[.27,.2,.38],[-.3,-.08,.4],[0,-.03,.5],[.3,-.08,.4],[-.15,-.25,.42],[.15,-.25,.42]])h.ball([x,y,z],.16);h.bangs([[-.22,-.14,.22],[.02,.12,.24],[.25,.33,.2]],.11)}},
 braid:{name:'땋은 머리',sex:'u',draw:h=>{h.cap(.03);h.fringe();h.sides(-.1);for(const s of[-1,1]){for(let i=0;i<4;i++)h.ball([s*(.42+i*.025),.02+i*.02,-.22-i*.14],.12-i*.012);h.tie([s*.52,.09,-.74]);h.lock([s*.52,.09,-.74],[s*.54,.1,-.8],[s*.55,.11,-.9],.07)}}},
 // 기본 머리 (남 3, 여 3)
 bm1:{name:'기본 숏',sex:'m',basic:1,draw:h=>{h.cap(.01);h.bangs([[-.14,-.15,.23],[.14,.15,.23]],.11)}},
 bm2:{name:'기본 바가지',sex:'m',basic:1,draw:h=>{h.cap(.03);h.fringe()}},
 bm3:{name:'기본 옆넘김',sex:'m',basic:1,draw:h=>{h.cap(.02);h.bangs([[-.2,.02,.27],[0,.21,.24],[.2,.34,.19]],.13)}},
 bf1:{name:'기본 단발',sex:'f',basic:1,draw:h=>{h.cap(.03);h.fringe();h.curtain(-.28)}},
 bf2:{name:'기본 묶음',sex:'f',basic:1,draw:h=>{h.cap(.02);h.fringe();h.tie([0,-.42,.05]);h.lock([0,-.43,.05],[0,-.52,-.15],[0,-.46,-.42],.15)}},
 bf3:{name:'기본 생머리',sex:'f',basic:1,draw:h=>{h.cap(.02);h.bangs([[-.1,-.34,.12],[.1,.34,.12]],.16);h.curtain(-.55)}},
 // 희귀 스타일
 topknot:{name:'사무라이 탑넛',sex:'u',draw:h=>{h.cap(.01);h.tie([0,-.08,.5]);h.ball([0,-.1,.6],.15);h.lock([.3,.25,.32],[.45,.28,.05],[.42,.3,-.25],.07)}},
 viking:{name:'바이킹 브레이드',sex:'u',draw:h=>{h.cap(.08);h.curtain(-.5);for(const s of[-1,0,1])for(let i=0;i<5;i++)h.ball([s*.2,.3-i*.15,.47-Math.abs(i-2)*.02],.09)}},
 flower:{name:'플라워 브레이드',sex:'f',draw:h=>{h.cap(.04);h.sides(-.25);for(let i=0;i<7;i++){const x=(i-3)*.13,z=.47-Math.abs(x)*.3;h.blossom([x,.18,z],['#e2453c','#f59a2a','#f7d23e'][i%3])}}},
 dread:{name:'라스타 드레드',sex:'u',draw:h=>{h.cap(.05);for(let i=0;i<11;i++){const a=2.85+i*.372,x=Math.cos(a),y=Math.sin(a);h.lock([x*.34,y*.28,.4],[x*.52,y*.42,0],[x*.5,y*.4,-.6],.08)}h.band()}}
};
// 추가 스타일. 비슷한 모양은 도우미로 만든다
{const add=(k,name,sex,draw)=>HAIR[k]={name,sex,draw};
const locks=(h,list,r)=>{for(const[a,b,c]of list)h.lock(a,b,c,r)};
const balls=(h,n,rad,z,r,from=0,to=6.283)=>{for(let i=0;i<n;i++){const a=from+(to-from)*i/n;h.ball([Math.cos(a)*rad,Math.sin(a)*rad*.85,z],r)}};
add('ivy','아이비리그 컷','m',h=>{h.cap(.02);locks(h,[-.18,0,.18].map(x=>[[x,.2,.4],[x,.38,.45],[x+.05,.36,.34]]),.11)});
add('crew','크롭 컷','m',h=>{h.cap(.08);h.bangs([-.27,-.14,0,.14,.27].map(x=>[x,x,.26]),.08)});
add('pixie','픽시 컷','u',h=>{h.cap(.03);h.bangs([[-.3,-.42,.08],[-.14,-.26,.13],[.02,-.1,.18],[.18,.08,.22]],.11);h.sides(.02)});
add('pomade','포마드 컷','m',h=>{h.cap(0);locks(h,[-.24,-.08,.08,.24].map(x=>[[x,.34,.34],[x,.1,.56],[x,-.3,.4]]),.11)});
add('gail','가일 컷','m',h=>{h.cap(.03);locks(h,[[[-.1,.2,.45],[.08,.42,.48],[.32,.38,.2]],[[-.14,.2,.44],[-.34,.36,.38],[-.42,.28,.18]]],.17)});
add('leaf','리프 컷','u',h=>{h.cap(.04);for(const s of[-1,1])locks(h,[[[s*.04,.2,.47],[s*.34,.42,.3],[s*.5,.24,-.05]],[[s*.2,.04,.46],[s*.5,.12,.1],[s*.52,-.14,-.2]]],.15)});
add('hush','허쉬 컷','u',h=>{h.cap(.04);h.fringe();h.curtain(-.36);for(const s of[-1,1])h.lock([s*.44,.1,-.1],[s*.52,.12,-.34],[s*.66,.14,-.46],.1)});
add('side','사이드 테일','f',h=>{h.cap(.03);h.fringe();h.tie([.47,-.1,.22]);h.lock([.48,-.1,.22],[.76,-.06,-.05],[.62,.08,-.55],.2)});
add('wave','웨이브 롱','f',h=>{h.cap(.04);h.bangs([[-.2,-.4,.14],[.2,.4,.14]],.15);h.curtain(-.6);for(const s of[-1,1])for(let i=0;i<5;i++)h.ball([s*(.46+(i%2)*.06),.08,.1-i*.17],.13)});
add('hippie','히피 펌','u',h=>{h.cap(.08);h.fringe();for(let j=0;j<4;j++)balls(h,9,.47,.26-j*.17,.12,2.6,6.9)});
add('lowbun','로우 번','f',h=>{h.cap(.03);h.bangs([[-.1,-.38,.08],[.1,.38,.08]],.15);h.sides(-.15);h.ball([0,-.44,-.02],.24)});
add('mohican','모히칸','u',h=>{for(let i=0;i<6;i++){const y=.3-i*.14;h.lock([0,y,.34],[0,y,.56],[0,y-.08,.7-Math.abs(i-2)*.04],.11)}});
add('bigafro','아프로','u',h=>{h.cap(.14);h.ball([0,-.05,.5],.34);balls(h,11,.4,.4,.2);balls(h,8,.45,.15,.17,2.7,6.8)});
add('drill','드릴 트윈','f',h=>{h.cap(.03);h.fringe();for(const s of[-1,1]){h.tie([s*.48,-.06,.26]);for(let i=0;i<6;i++)h.ball([s*(.58+(i%2)*.05),-.04,.12-i*.15],.17-i*.018)}});
add('rococo','로코코 업두','f',h=>{h.cap(.04);h.ball([0,-.1,.6],.34);h.ball([0,-.02,.86],.22);balls(h,10,.4,.38,.14);for(const s of[-1,1])for(let i=0;i<3;i++)h.ball([s*.46,.1,-.05-i*.14],.09);h.tie([.3,.2,.6])});
add('elf','엘븐 브레이드','u',h=>{h.cap(.03);h.bangs([[-.1,-.4,.1],[.1,.4,.1]],.13);h.curtain(-.72);for(const s of[-1,1])for(let i=0;i<7;i++)h.ball([s*.46,.2,.14-i*.12],.08);for(let i=-3;i<=3;i++)h.blossom([i*.12,.34-Math.abs(i)*.03,.38],'#dfe6ef')});
}
const HAIR_OLD={short:'sports',crop:'dandy',side:'parted',swept:'regent',spike:'sports',mohawk:'regent',afro:'perm'};
const hairFor=sex=>Object.keys(HAIR).filter(k=>[sex,'u'].includes(HAIR[k].sex));
function drawHair(st,hair,accent,HZ,{loft,blob,tone}){
 const P=([x,y,z])=>[x,y,HZ+z],dark=tone(hair,-.1),shade=x=>x<0?dark:hair;
 const h={
  cap(f){loft([0,-.02,HZ+.1],[0,-.02,HZ+.47],[[0,.425,.355],[.4,.445,.372],[.75,.38,.315],[1,.17,.15]],hair,{n:14,e:3,keep:m=>!(m[1]>.28&&m[2]<HZ+.24+f*.5)})},
  lock(a,b,c,r){const col=shade(a[0]);loft(P(a),P(b),[[0,r*.8,r*.5],[1,r,r*.55]],col,{n:6,e:2});loft(P(b),P(c),[[0,r,r*.55],[.6,r*.72,r*.4],[1,r*.2,r*.14]],col,{n:6,e:2})},
  bangs(list,r){for(const[x,tx,tz]of list)h.lock([x*.7,.14,.45],[x,.39,.33],[tx,.385,tz],r)},
  fringe(){h.bangs([[-.27,-.31,.13],[-.09,-.11,.16],[.09,.08,.15],[.27,.31,.13]],.12)},
  sides(z){for(const s of[-1,1])h.lock([s*.37,.12,.3],[s*.45,.16,.06],[s*.41,.2,z],.11)},
  curtain(z){loft([0,-.3,HZ+z],[0,-.2,HZ+.34],[[0,.36,.07],[.12,.46,.12],[.6,.48,.17],[1,.41,.2]],hair,{n:18,e:3.2});
   for(const s of[-1,1])loft([s*.43,.02,HZ+z],[s*.38,.08,HZ+.3],[[0,.055,.11],[.14,.09,.19],[1,.085,.21]],hair,{n:12,e:3})},
  ball(c,r){blob(P(c),r,r,r*.9,shade(c[0]),{n:7,e:2})},
  blossom(c,col){blob(P(c),.085,.085,.075,col,{n:6,e:2})},
  band(){loft([0,-.02,HZ+.25],[0,-.02,HZ+.33],[[0,.46,.385],[1,.45,.375]],'#2f8f4e',{n:20,e:3})},
  tie(c){blob(P(c),.07,.07,.06,accent,{n:6,e:2})}};
 if(st==='bald')return;
 loft([0,-.2,HZ-.26],[0,-.2,HZ+.2],[[0,.3,.12],[.3,.41,.17],[1,.43,.18]],dark,{n:12,e:3});
 (HAIR[HAIR_OLD[st]??st]?.draw??(g=>{if(st!=='buzz')g.fringe()}))(h);
}
