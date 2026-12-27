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
draw=layer('draw','ai-gauge',draw,gaugeDraw=>()=>{gaugeDraw();HUD?.();for(const q of players){if(q.chg==null||!isAI(q))continue;
 const c=cam([q.x,q.y,2.7]);if(c[2]<.5)continue;const[x,y]=scr(c),k=gaugeOf(q);
 g.fillStyle='#0f1b33';g.fillRect(x-24,y-5,48,8);g.fillStyle=k>.85?'#ff4d4d':'#ffb100';g.fillRect(x-22,y-3,44*k,4)}});

// 경기 HUD: 좌상단 로그 두 줄, 양쪽 아래 선수 정보(위에 게이지), 공 잡은·경합 선수 머리 표식
var HUD=(()=>{const css=document.createElement('style');css.textContent=`
.hud2{position:fixed;z-index:4;pointer-events:none;color:#fff;background:#0f1b33cc;border-radius:10px;padding:6px 10px;font-size:12px;display:none}
body.playing .hud2{display:block}body.playing #info{display:none!important}
#hlog{left:max(8px,env(safe-area-inset-left));top:8px;max-width:32%;line-height:1.5;white-space:nowrap;overflow:hidden}
#hlog p{margin:0;overflow:hidden;text-overflow:ellipsis}
.hp{bottom:max(8px,env(safe-area-inset-bottom));min-width:130px;border-bottom:3px solid}
#hp0{left:max(8px,env(safe-area-inset-left));border-color:#ffd23f}#hp1{right:max(8px,env(safe-area-inset-right));border-color:#ff4d4d;text-align:right}
body.playing:not(.spectate) #hp1{right:calc(206px + env(safe-area-inset-right,0px))}
.hp i{display:block;height:5px;background:#ffffff30;margin-bottom:3px}.hp i s{display:block;height:100%}`;document.head.append(css);
 const make=(id,cls)=>{const d=document.createElement('div');d.id=id;d.className='hud2 '+cls;document.body.append(d);return d};
 const log=make('hlog',''),box=[make('hp0','hp'),make('hp1','hp')],last=[null,null];
 new MutationObserver(()=>{const t=$('info').textContent;if(!t)return;const p=document.createElement('p');p.textContent=t;log.append(p);while(log.children.length>2)log.firstChild.remove();if(typeof logBox!=='undefined')logBox.style.display='none'}).observe($('info'),{childList:true,characterData:true,subtree:true});
 const bar=(v,c)=>`<i><s style="width:${Math.round(Math.max(0,Math.min(1,v??1))*100)}%;background:${c}"></s></i>`;
 return()=>{
  const near=holder?[holder]:players.filter(q=>b.z<2.2&&dist(q,b)<reach(q)+.8);
  for(const q of near){const c=cam([q.x,q.y,3.3+(q.z??0)]);if(c[2]<.5)continue;const[x,y]=scr(c);
   g.save();g.beginPath();g.moveTo(x-9,y-14);g.lineTo(x+9,y-14);g.lineTo(x,y);g.closePath();g.fillStyle=q.team===ctl.team?'#ffd23f':'#ff4d4d';g.strokeStyle='#0f1b33';g.lineWidth=2;g.stroke();g.fill();g.restore()}
  [ctl.team,-ctl.team].forEach((t,i)=>{
   const p=near.filter(q=>q.team===t).sort((a,c)=>dist(a,b)-dist(c,b))[0]??(i===0&&!spectating?ctl:last[i]?.team===t&&players.includes(last[i])?last[i]:players.find(q=>q.team===t&&!q.gk));
   if(!p)return;last[i]=p;const info=lookPlayer(p),html=bar(p.bal,'#ffb000')+bar(p.sta,'#5ee07a')+`<b>${esc(info?.name??p.name??'선수')}</b> · ${p.gk?'키퍼':p.tend??''}`;
   if(box[i].dataset.h!==html)box[i].innerHTML=box[i].dataset.h=html})}})();
