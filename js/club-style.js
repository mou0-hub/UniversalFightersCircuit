// AI 구단 개성. 유형을 추가하거나 고치면 전술·영입에 자동 적용됩니다. economy.js 다음에 불러옵니다
// want 선호 능력치, young 어린 선수 선호, star 인기 선수 선호, keep 만료 선수를 붙잡는 비율, sign 스토브 영입 적극성
const STYLE={
 '공격 축구':{tactic:'공격',form:'1-3(공격)',want:['슛파워','골결정력','속도'],young:0,star:.1,keep:.7,sign:.5,desc:'전원이 올라와 슛을 노리고, 결정력 있는 선수를 영입'},
 '철벽 수비':{tactic:'수비',form:'3-1(수비)',want:['태클','블로킹','몸싸움'],young:-.1,star:0,keep:.85,sign:.3,desc:'내려서서 막고, 검증된 수비수를 오래 붙잡음'},
 '점유 패스':{tactic:'균형',form:'2-2',want:['짧은패스','판단','터치'],young:.1,star:0,keep:.75,sign:.4,desc:'패스로 풀어가며 판단과 터치가 좋은 선수를 선호'},
 '유망주 육성':{tactic:'균형',form:'1-2-1',want:['속도','가속도','민첩'],young:1.2,star:0,keep:.55,sign:.5,desc:'빠른 어린 선수를 모으고 노장은 내보냄'},
 '스타 수집':{tactic:'공격',form:'1-2-1',want:['골결정력','커브','긴패스'],young:0,star:.6,keep:.8,sign:.75,desc:'자금을 풀어 이름값 높은 선수를 영입'}
};
const styleKeys=Object.keys(STYLE);
const styleName=id=>{const c=C.clubs[id];return STYLE[c.style]?c.style:c.style=styleKeys[(id+C.seed)%styleKeys.length]};
const styleOf=id=>STYLE[styleName(id)];
// 이 구단이 보는 선수 점수
const fitScore=(id,q)=>{const s=styleOf(id),want=s.want.reduce((a,k)=>a+q.stat[k],0)/s.want.length;return ovr(q)+(want-ovr(q))*.6+s.young*(26-q.age)+s.star*q.pop/3};
const simStyle=id=>id===C.my?[CD.tacticSim[C.tactic],CD.formSim[C.form]]:[CD.tacticSim[styleOf(id).tactic],CD.formSim[styleOf(id).form]];
const keepChance=q=>C.mode==='manager'?lim(styleOf(q.club).keep-(q.age>30?styleOf(q.club).young*.3:0),.1,.95):.7;
aiWeek=function(){
 const log=[];
 for(const c of C.clubs.filter(c=>c.id!==C.my&&lrnd()<styleOf(c.id).sign)){
  const own=squad(c.id),byFit=(a,b)=>fitScore(c.id,b)-fitScore(c.id,a),out=own.filter(q=>!q.gk).sort(byFit).at(-1);
  const best=squad(null).filter(q=>!q.gk&&wageAsk(q,c.id)*14<=c.money).sort(byFit)[0];
  if(!best||(own.length>=8&&(!out||fitScore(c.id,best)<=fitScore(c.id,out))))continue;
  if(own.length>=8)out.club=null;
  Object.assign(best,{club:c.id,wage:wageAsk(best,c.id),years:rint(1,3)});
  log.push(`${c.name} (${styleName(c.id)}) ← ${best.name} ${ovr(best)}`);news(`${c.name}, ${best.name} 영입`)}
 return log};
playCareerMatch=layer('playCareerMatch','club-style',playCareerMatch,styleMatch=>function(){const ok=styleMatch();
 if(ok&&C.mode==='manager'){const m=nextMatch(),id=m.h===C.my?m.a:m.h,s=styleOf(id);coach.form[1]=s.form;coach.tactic[1]=s.tactic;say(`상대는 ${styleName(id)}: ${s.tactic}, ${s.form}`)}
 return ok});
MVIEW.cal=layer('MVIEW.cal','club-style',MVIEW.cal,styleCal=>()=>{styleCal();if(fmTab.cal!==1)return;const m=nextMatch(),id=m.h===C.my?m.a:m.h,s=styleOf(id);
 card(`상대 성향: ${styleName(id)}`,`<p>${s.desc}</p><p>${s.tactic} · ${s.form} · 선호 ${s.want.join(', ')}</p>`);
 card('리그 구단 성향',C.clubs.filter(c=>c.id!==C.my).map(c=>`<p><b>${c.name}</b> ${styleName(c.id)}</p>`).join(''))});
