// 경기 진행: 전후반, 킥오프, 감독 메뉴
const HALF=90;
let half=1,clock=HALF,paused=true;
function kickoff(team){
 for(const q of players){const [fx,fy]=q.gk?[0,0]:FORM[coach.form[q.team>0?0:1]][q.slot];
  Object.assign(q,{x:q.gk?-q.team*(W.L-1):-q.team*(W.L*.45-fx*W.L*.35),y:fy*W.S*.6,vx:0,vy:0,h:q.team>0?0:Math.PI,wind:null,stun:0,slide:0,lunge:0,lunging:false,block:null,think:0,to:null,bal:1,fall:0,jostle:0,crab:false,drag:false,run:0,act:'',dive:0,saw:null,spin:null,next:null,skillCd:0})}
 const st=field(team)[0];st.x=-team*.9;st.y=0;ball(0,0);trail=[];holder=last=null;
}
function setup(){aiSubs();kickoff(restart.x>0?-1:1)}
function hud(){$('score').textContent=`${score[0]} : ${score[1]}  ${half==1?'전반':'후반'} ${Math.ceil(clock)}`}
function clockTick(dt){
 if(wait>0)return;clock-=dt;hud();if(clock>0)return;clock=0;
 if(half==1){half=2;clock=HALF;halftime();kickoff(-1);menu('하프타임','후반 시작')}
 else if(typeof endCareerMatch=='function'&&endCareerMatch());
 else menu(`경기 종료 ${score[0]} : ${score[1]}`,'새 경기',()=>{half=1;clock=HALF;score=[0,0];newGame();kickoff(1)});
}
function menu(title,label,before){
 paused=true;keys={};const m=$('menu');m.hidden=false;m.innerHTML=`<h2>${title}</h2>`;
 const pick=(text,list,now,set)=>{const l=document.createElement('label'),s=document.createElement('select');l.textContent=text;for(const n of list){const o=document.createElement('option');o.textContent=o.value=n;s.append(o)}s.value=now;s.onchange=()=>set(s.value);l.append(s);m.append(l)};
 pick('포메이션',Object.keys(FORM),coach.form[0],v=>coach.form[0]=v);
 pick('전술',Object.keys(TACTIC),coach.tactic[0],v=>coach.tactic[0]=v);
 if(!spectating)pick('내 성향',Object.keys(TEND),me.tend,v=>me.tend=v);
 benchMenu(m,title,label,before);
 const go=document.createElement('button');go.textContent=label;go.onclick=()=>{before?.();if(half==1&&clock==HALF)kickoff(1);m.hidden=true;go.blur();paused=false;hud()};m.append(go);
}
