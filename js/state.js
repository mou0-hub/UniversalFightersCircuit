// 선수·공 상태와 장갑 위치
let seed=7;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;
let me={x:-6,y:0,vx:0,vy:0,h:0,swing:0,col:'#d23b45'},mate={x:-3,y:6,vx:0,vy:0,h:0,swing:0,col:'#d23b45'},foe={x:5,y:0,vx:0,vy:0,h:3.14,swing:0,col:'#3b3f9c'};
let p=me,ctl=me,input={x:0,y:0,boost:1},pend=null;
let b,trail=[],score=[0,0],wait=0,time=0,camMode=0;
function ball(x,y){b={x,y,z:W.r,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,knuckle:0,ph:0}}
ball(-4.8,0);
const $=id=>document.getElementById(id),say=t=>$('info').textContent=t;
const hand=s=>{const L=s==(p.hd||-1)?W[p.g||'long']:0,c=Math.cos(p.h),n=Math.sin(p.h);
 const go=p.lunge>time,sd=go?.2:.38,fw=go?.85:.15;
 const x=p.x-n*sd*s+c*fw,y=p.y+c*sd*s+n*fw;
 return{x,y,L,ex:x+Math.cos(p.h+(L?p.sa??.12*s:.12*s))*(L+.25+tall(p)),ey:y+Math.sin(p.h+(L?p.sa??.12*s:.12*s))*(L+.25+tall(p))}};
