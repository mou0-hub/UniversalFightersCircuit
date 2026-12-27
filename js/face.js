// 표정 데이터. 위에서부터 조건(when)이 먼저 맞는 표정을 씁니다. 항목을 추가하면 자동 적용됩니다
// d.eye(x,z,w,h,색) 사각 판, d.line(x1,z1,x2,z2,색) 선. 좌표는 얼굴 가운데 기준
const INK='#2a1613',RED='#8e2f2c';
const eyes=d=>{for(const s of[-1,1]){const x=s*(d.look?.dx??.175),z=d.look?.dz??0;const[w,h]=d.look?.shape??[1,1];
 if(d.look?.female){const top=z-.02+.088*h;d.line(x-s*.05*w,top,x+s*.075*w,top+.008,INK);for(const[a,u,v]of[[.045,.04,.04],[.07,.055,.012]])d.line(x+s*a*w,top,x+s*(a+u)*w,top+v,INK)}
 d.eye(x,z-.02,.066*w,.088*h,INK);d.eye(x,z-.06*h,.048*w,.032*h,d.look?.iris??'#6b3a2c',1);d.eye(x-.022,z+.028,.022,.026,'#fff',2);d.eye(x+.024,z-.05,.01,.012,'#fff',2)}};
const brows=(d,inner,outer)=>{for(const s of[-1,1]){const z=d.look?.dz??0;for(const o of d.look?.thick?[0,.017,.032]:[0])d.line(s*.09,inner+z+o,s*.25,outer+z+o,INK)}};
const smile=d=>{const c=d.look?.lip;if(c){d.eye(0,-.172,.062,.014,c);d.eye(0,-.198,.046,.017,c)}
 d.line(-.08,-.15,0,-.19,c??RED);d.line(0,-.19,.08,-.15,c??RED)};
const FACE={
 surprised:{when:p=>p.fall>time&&time-p.faceFall<.4,draw(d){brows(d,.14,.13);for(const s of[-1,1]){d.eye(s*.175,-.01,.082,.104,'#fff');d.eye(s*.175,-.01,.036,.048,INK,1)}d.eye(0,-.19,.05,.062,RED)}},
 hurt:{when:p=>p.fall>time,draw(d){brows(d,.13,.09);for(const s of[-1,1]){const x=s*.175;d.line(x-.055,.04,x+.055,-.07,INK);d.line(x-.055,-.07,x+.055,.04,INK)}d.line(-.07,-.2,-.02,-.17,RED);d.line(-.02,-.17,.03,-.2,RED);d.line(.03,-.2,.08,-.17,RED)}},
 happy:{when:p=>p.faceHappy>time,draw(d){brows(d,.13,.12);for(const s of[-1,1]){const x=s*.175;d.line(x-.065,-.04,x,.035,INK);d.line(x,.035,x+.065,-.04,INK)}d.eye(0,-.17,.09,.028,RED);d.eye(0,-.205,.06,.022,RED,1)}},
 effort:{when:p=>p.stun>time||p.brace>time||p.crab||p.dash,draw(d){brows(d,.04,.13);for(const s of[-1,1]){const x=s*.175;d.line(x-s*.055,-.04,x+s*.055,0,INK);d.line(x-s*.055,-.04,x+s*.055,-.08,INK)}d.eye(0,-.175,.085,.034,RED);d.eye(0,-.175,.072,.018,'#fff',1)}},
 focus:{when:p=>p.wind||p.swing>0,draw(d){eyes(d);brows(d,.07,.12);d.eye(0,-.175,.055,.012,RED)}},
 tired:{when:p=>(p.sta??1)<.35,draw(d){brows(d,.13,.08);for(const s of[-1,1]){d.eye(s*.175,-.05,.064,.045,INK);d.line(s*.1,0,s*.25,0,INK)}d.eye(0,-.18,.045,.035,RED);d.eye(.31,.05,.022,.04,'#8fd4ff',2)}},
 normal:{when:()=>true,draw(d,female){eyes(d);if(female)brows(d,.078,.072);else brows(d,.12,.12);smile(d)}}
};
// 넘어지는 순간을 기록하고, 가장 가까운 상대를 잠깐 웃게 한다
const faceSeen=new Set();
function faceState(p){
 if(faceSeen.size>30)faceSeen.clear();faceSeen.add(p);
 if(p.fall>time&&!(p.faceEnd>time)){p.faceFall=time;
  const near=[...faceSeen].filter(o=>o.team!==p.team&&!(o.fall>time)&&Math.hypot(o.x-p.x,o.y-p.y)<2.5).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if(near)near.faceHappy=time+1.2}
 p.faceEnd=p.fall;
 return Object.keys(FACE).find(k=>FACE[k].when(p))}
function drawFace(name,female,plate,line,look){
 const HZ=1.86,F=.338,d={look,eye:(x,z,w,h,col,layer=0)=>plate(x,HZ+z,w,h,col,F+layer*.003),line:(x1,z1,x2,z2,col)=>line(x1,HZ+z1,x2,HZ+z2,col,F+.007)};
 (FACE[name]??FACE.normal).draw(d,female);
 if(look?.freckle)for(const s of[-1,1])for(const[x,z]of[[.22,-.115],[.255,-.135],[.29,-.112]])d.eye(s*x,z,.008,.008,'#b0704a',2);
 if(look?.mole)d.eye(.12,-.2,.011,.011,INK,2)}
