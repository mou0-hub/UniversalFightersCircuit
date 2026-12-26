// AI도 게이지를 모은다(바디태클, 슛). gear-hd.js 다음에 불러옵니다
const isAI=q=>q!==ctl||spectating;
// 바디태클: 바로 나가지 않고, 정한 세기까지 모은 뒤 발동
const gaugeLaunch=launch;
launch=layer('launch','ai-gauge',launch,()=>(q,kind,pow)=>{
 if(kind!=='tackle'||pow!==undefined||!isAI(q))return gaugeLaunch(q,kind,pow);
 if(q.chg!=null||q.stun>time||q.fall>time||q.cool>time||q.dash)return false;
 q.chg=time;q.aiPow=aiPower(q);return true});
bot=layer('bot','ai-gauge',bot,gaugeBot=>function(q){
 gaugeBot(q);
 if(q.chg==null)return;
 // 넘어지거나 밀려 굳으면 취소
 if(q.fall>time||q.stun>time||time-q.chg>2||time<q.chg){q.chg=null;return}
 if(gaugeOf(q)>=q.aiPow){q.chg=null;gaugeLaunch(q,'tackle',q.aiPow)}
 else{input.boost*=.6;const o=nearestFoe(q),d=dist(q,o)||1;input.x=(o.x-q.x)/d;input.y=(o.y-q.y)/d}
});
// 슛: 거리로 필요한 세기를 정하고, 판단이 낮거나 압박받으면 빗나간다.
// 85%를 넘기면 사용자와 똑같이 부정확해진다(strike의 over 규칙)
kickAI=layer('kickAI','ai-gauge',kickAI,gaugeKick=>function(q,to,name,v,err,el){
 const before=q.wind;gaugeKick(q,to,name,v,err,el);
 if(q.wind===before||!q.wind||!name.includes('슛'))return;
 const need=.35+.65*Math.min(1,dist(q,to)/W.L),miss=(rnd()-.5)*(1-st(q,'판단'))*(.8+pressure(q));
 const pw=unit01(need+miss);
 q.wind.power=pw;q.wind.o.v=val('슛파워',q)*.85;q.wind.dur*=1+pw*1.2;
});
// 태클 게이지를 AI 머리 위에도 표시(슛 게이지는 기존 표시를 그대로 씀)
draw=layer('draw','ai-gauge',draw,gaugeDraw=>()=>{gaugeDraw();for(const q of players){if(q.chg==null||!isAI(q))continue;
 const c=cam([q.x,q.y,2.7]);if(c[2]<.5)continue;const[x,y]=scr(c),k=gaugeOf(q);
 g.fillStyle='#0f1b33';g.fillRect(x-24,y-5,48,8);g.fillStyle=k>.85?'#ff4d4d':'#ffb100';g.fillRect(x-22,y-3,44*k,4)}});
