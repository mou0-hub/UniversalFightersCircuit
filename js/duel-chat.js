/* duel-chat.js — 2대2 랭크전 경기 화면의 실시간 채팅 · 담당관 반응 (duel.js 와 불러오는 순서 무관)
   문구 추가: L(선수) · V(관전자) · OFF(담당관: 호감 단계 0 동료·친구 / 1 썸·연인 / 2 깊은 사이 순서의 배열) 에 한 줄씩 넣으면 됩니다 */
const DuelChat = (() => {
  const TPS = () => 1000 / CONFIG.battle.tickMs, pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = {          // 선수 채팅: 이벤트 → { norm 일반 · troll 트롤 · pro 고수 }
    start: { norm: ['ㅎㅇ gl', 'gl hf', '잘 부탁드려요'], troll: ['ㅋㅋ 오늘 컨디션 최악인데?', '내가 캐리함 ㅇㅈ?'], pro: ['gl hf', 'ready'] },
    kill: { norm: ['ㅋㅋ ㄴㅇㅅ', '굿', 'ㅎㅎ 잡았다'], troll: ['ㅋㅋㅋ 이게 되네', '실수로 잡음'], pro: ['ez', 'nice', '정리'] },
    death: { norm: ['ㅠㅠ', '아 실수', '미안'], troll: ['ㅋㅋㅋ 일부러 죽음', '아 렉걸림'], pro: ['nt', '잠깐 정리', '다음 교전 가자'] },
    ult: { norm: ['궁 간다', '궁극기!'], troll: ['궁 눌렀다(의도 아님)', 'ㅋㅋ 이거 뭐누르지'], pro: ['ult', '궁 사용'] },
    lead: { norm: ['앞섰다 ㄱㄱ', '이대로 가자'], troll: ['ㅋㅋ 이기고 있네 이게 맞나'], pro: ['lead 유지', '이대로 정리'] },
    trail: { norm: ['뒤진다 ㅠ', '집중하자'], troll: ['ㅋㅋ 다 내 탓'], pro: ['한 번만 잡으면 역전'] },
    ring: { norm: ['링 좁아진다', '이제 붙어야겠다'], troll: ['ㅋㅋ 벽이 다가온다'], pro: ['링 줄어든다 압박'] },
    ot: { norm: ['연장 ㄷㄷ', '다음 킬이 승부'], troll: ['ㅋㅋㅋ 연장 가즈아'], pro: ['다음 킬 승부'] },
    last: { norm: ['30초 남았다', '막판 집중'], troll: ['ㅋㅋ 시간 왜 이리 빠름'], pro: ['30s'] },
    emo: { norm: ['ㅋㅋ', 'ㅇㅇ', '굿'], troll: ['ㅋㅋㅋㅋ', '뭐함ㅋ'], pro: ['ㅇㅇ'] }
  };
  const V = { start: ['오 시작한다', '누가 이길까'], kill: ['ㄷㄷ', '킬각이다', '미쳤다 ㅋㅋ'], death: ['아 아깝다', 'ㅠㅠ'], streak: ['연속킬 ㄷㄷㄷ', '이거 못 막는데?'], lead: ['역전이다!', '흐름 넘어갔다'], ot: ['연장 간다!!', '손에 땀 ㄷㄷ'] };
  const VN = ['관전러', '지나가던사람', '랭크구경꾼', 'GG장인', '새벽관전'];
  const OFF = {          // 담당관 반응: 이벤트 → [단계0, 단계1, 단계2] 각 문구 배열
    start: [['준비됐으면 시작해요. 응원할게요!', '좋은 경기 부탁드려요.'], ['긴장되죠? 나도 떨려요… 잘해요!', '옆에서 지켜볼게요. 파이팅!'], ['자기, 편하게 해요. 이겨도 져도 내 편이에요.', '자기 멋진 모습 기대할게요.']],
    kill: [['좋아요! 한 점 가져왔어요.', '깔끔한 킬이에요.'], ['와, 멋져요! 방금 심장 뛰었어요.', '그 손놀림… 반할 뻔했어요.'], ['역시 자기야! 지금 달려가서 안아주고 싶어요.', '킬 하나에 내 심장이 두 번 뛰었어요.']],
    death: [['괜찮아요, 곧 부활해요.', '아쉽지만 다시 가요.'], ['괜찮아요! 금방 돌아올 거죠?', '속상해하지 마요. 나 여기 있어요.'], ['괜찮아, 자기. 부활하면 내가 응원해줄게요.', '잠깐 쉬었다 와요. 기다릴게요.']],
    streak: [['연속 킬이네요! 기록 갱신 중이에요.', '불붙었어요!'], ['멈추지 마요! 지금 너무 멋있어요!', '대박… 계속 그렇게 해줘요.'], ['자기 오늘 반칙이에요. 너무 멋있잖아요.', '이 기세면 오늘 밤엔 내가 소원 들어줄게요.']],
    lead: [['앞서고 있어요. 이대로 가요.', '점수 앞섰어요! 집중!'], ['우리가 앞서요! 이대로 이기자요!', '좋아요, 흐름 탔어요!'], ['앞서가고 있어요, 자기! 조금만 더!', '이기면 오늘은 내가 소원 들어줄게요.']],
    trail: [['뒤처졌어요. 침착하게 가요.', '아직 시간 충분해요.'], ['괜찮아요, 따라잡을 수 있어요!', '나 믿고 힘내요!'], ['괜찮아, 자기라면 뒤집을 수 있어요.', '조금만 더 힘내줘요. 지켜보고 있어요.']],
    ult: [['궁극기네요! 타이밍 좋아요.', '결정적인 한 방이에요.'], ['와, 궁극기! 멋져요!', '그거 터뜨릴 때 제일 멋있어요.'], ['궁극기 쓰는 자기 모습, 진짜 최고예요.', '가요, 자기! 다 쓸어버려요!']],
    ot: [['연장이에요! 다음 킬이 승부를 가려요.', '마지막 집중해요!'], ['연장이라니… 심장 터질 것 같아요!', '끝까지 같이 가요!'], ['연장이야, 자기! 숨도 못 쉬겠어요.', '이기든 지든 자기는 내 영웅이에요.']],
    last: [['30초 남았어요!', '막판이에요, 집중!'], ['30초! 끝까지 힘내요!', '조금만 더요, 파이팅!'], ['30초 남았어요, 자기! 힘내요!', '마지막까지 눈 떼지 않을게요.']],
    emo: [['채팅 봤어요. 응원 고마워요.', '분위기 좋네요.'], ['나한테 하는 거예요? 후후, 고마워요.', '그런 거 보내면 더 힘나요.'], ['귀엽게 굴지 마요, 집중 못 해요.', '자기가 보내면 뭐든 좋아요.']]
  };
  const MOOD = { start: '😊', kill: ['😆', '😍', '🥰'], death: ['😢', '🥺', '🥺'], lead: ['😊', '😍', '🥰'], trail: ['😟', '😥', '🥺'], ult: '🤩', streak: '🔥', ot: '😮', last: '😬', emo: ['😊', '😘', '💕'] };
  let st = null;

  const persona = p => (p.flag === 'troll' ? 'troll' : p.flag === 'genius' || p.grade === 'S' ? 'pro' : 'norm');
  const msgHTML = m => (m.w === 'sys' ? `<div class="dc-m sys">${esc(m.text)}</div>` : `<div class="dc-m ${m.w === 'v' ? 'v' : 't' + m.team}"><b>${m.grade ? `<i class="dc-g">${m.grade}</i>` : ''}${esc(m.nick)}</b>${esc(m.text)}</div>`);
  function add(m) {
    st.log.push(m); if (st.log.length > 60) st.log.shift();
    const el = document.getElementById('dcLog'); if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    el.insertAdjacentHTML('beforeend', msgHTML(m)); while (el.children.length > 60) el.firstChild.remove();
    if (near) el.scrollTop = el.scrollHeight;
  }
  function later(ms, m) { const s = st; if (!s) return; const n = performance.now(); s.recent = s.recent.filter(t => n - t < 4000); if (s.recent.length >= 6) return; s.recent.push(n); setTimeout(() => { if (st === s && !s.over) add(m); }, ms); }
  const say = (p, kind, prob, ms) => { if (!p || Math.random() > prob) return; const set = L[kind], t = p.team; later(ms + Math.random() * 500, { w: 'p', team: t, nick: p.nick, grade: p.grade, text: pick(set[persona(p)] || set.norm) }); };
  const view = (kind, prob, ms) => { if (Math.random() > prob) return; later(ms + Math.random() * 600, { w: 'v', nick: pick(VN), text: pick(V[kind]) }); };
  const sys = text => later(0, { w: 'sys', text });
  function off(kind, force) {          // 담당관 반응(너무 자주 바뀌지 않게 간격 유지)
    const n = performance.now(); if (!st || (!force && n - st.offAt < 3500)) return; st.offAt = n;
    const pool = OFF[kind] && OFF[kind][st.tier]; if (!pool) return; const mo = MOOD[kind];
    st.say = pick(pool); st.mood = Array.isArray(mo) ? mo[st.tier] : mo;
    const a = document.getElementById('dcSay'), b = document.getElementById('dcMood'), f = document.getElementById('dcFig');
    if (a) { a.textContent = st.say; a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); }
    if (b) b.textContent = st.mood; if (f) { f.classList.remove('rx'); void f.offsetWidth; f.classList.add('rx'); }
  }
  const who = u => { const i = parseInt(String(u.id).split('-')[1], 10) || 0, p = st.pl[u.team] && st.pl[u.team][i]; return p ? Object.assign({ team: u.team }, p) : null; };
  const mate = u => { const i = parseInt(String(u.id).split('-')[1], 10) || 0, p = st.pl[u.team] && st.pl[u.team][1 - i]; return p ? Object.assign({ team: u.team }, p) : null; };

  function start(ctx) {
    st = { pl: ctx.players, tier: ctx.stage < 3 ? 0 : ctx.stage < 6 ? 1 : 2, log: [], u: {}, recent: [], lead: -1, offAt: 0, say: '', mood: '😊', t0: false, ring: false, ot: false, marks: {}, over: false };
    const el = document.getElementById('dcLog'); if (el) el.innerHTML = '';
    st.say = pick(OFF.start[st.tier]); st.mood = MOOD.start;
    const a = document.getElementById('dcSay'), b = document.getElementById('dcMood'); if (a) a.textContent = st.say; if (b) b.textContent = st.mood;
  }
  function frame(b) {
    if (!st || st.over) return; const ev = [], K = [0, 0];
    b.units.forEach(u => {
      if (u.team > 1 || u.struct) return; const k = u.kills || 0, d = u.deaths || 0, ul = u.ultN || 0, p = st.u[u.id] || (st.u[u.id] = { k, d, ul, run: 0 }); K[u.team] += k;
      if (k > p.k) { p.run += k - p.k; ev.push({ t: 'kill', u, n: p.run }); p.k = k; }
      if (d > p.d) { p.run = 0; ev.push({ t: 'death', u }); p.d = d; }
      if (ul > p.ul) { ev.push({ t: 'ult', u }); p.ul = ul; }
    });
    if (!st.t0 && b.t > 30) { st.t0 = true; say(st.pl[0][0] && Object.assign({ team: 0 }, st.pl[0][0]), 'start', 0.9, 200); say(Object.assign({ team: 1 }, st.pl[1][Math.round(Math.random())] || st.pl[1][0]), 'start', 0.7, 900); view('start', 0.7, 1500); off('start', true); }
    ev.forEach(e => {
      const p = who(e.u), mine = e.u.team === 0;
      if (e.t === 'kill') {
        say(p, 'kill', 0.5, 500); say(mate(e.u), 'emo', 0.25, 1100); view('kill', 0.4, 900);
        if (e.n >= 3) { view('streak', 0.8, 700); if (mine) off('streak'); } else if (mine) off('kill');
      } else if (e.t === 'death') { say(p, 'death', 0.55, 600); if (mine) off('death'); view('death', 0.15, 1000); }
      else if (e.t === 'ult') { say(p, 'ult', 0.35, 250); if (mine) off('ult'); }
    });
    const lead = K[0] > K[1] ? 0 : K[1] > K[0] ? 1 : -1;
    if (lead !== st.lead && lead >= 0 && (K[0] + K[1] > 0)) {
      const t = lead, p0 = st.pl[t][Math.round(Math.random())] || st.pl[t][0], p1 = st.pl[1 - t][Math.round(Math.random())] || st.pl[1 - t][0];
      say(Object.assign({ team: t }, p0), 'lead', 0.6, 900); say(Object.assign({ team: 1 - t }, p1), 'trail', 0.5, 1300); view('lead', 0.6, 800);
      off(t === 0 ? 'lead' : 'trail');
    }
    st.lead = lead;
    const left = Math.ceil((b.duelMax - b.t) / TPS());
    if (left <= 30 && left > 0 && !st.marks.l30) { st.marks.l30 = 1; sys('남은 시간 30초'); say(Object.assign({ team: 0 }, st.pl[0][Math.round(Math.random())] || st.pl[0][0]), 'last', 0.6, 400); off('last'); }
    const rs = (b.rule && b.rule.ring && b.rule.ring.start) || (CONFIG.duel && CONFIG.duel.ring && CONFIG.duel.ring.start) || 0;
    if (rs && !st.ring && b.t >= rs) { st.ring = true; sys('경기장이 좁아지기 시작합니다'); say(Object.assign({ team: 1 }, st.pl[1][Math.round(Math.random())] || st.pl[1][0]), 'ring', 0.6, 800); }
    if (b.ot && !st.ot) { st.ot = true; sys('연장전 — 다음 킬을 낸 팀이 승리'); say(Object.assign({ team: 0 }, st.pl[0][0]), 'ot', 0.8, 500); view('ot', 0.8, 900); off('ot', true); }
  }
  function emote(e) {          // 내 이모티콘: 동료·담당관이 가끔 반응
    if (!st || st.over) return; const me = st.pl[0][0]; add({ w: 'p', team: 0, nick: me.nick, grade: me.grade, text: e });
    say(Object.assign({ team: 0 }, st.pl[0][1] || me), 'emo', 0.6, 700); if (Math.random() < 0.8) off('emo', true);
  }
  const stop = () => { if (st) st.over = true; };
  const chatHTML = () => `<aside class="dl-chat glass"><header><b>실시간 채팅</b><small>LIVE</small></header><div class="dc-log" id="dcLog">${st ? st.log.map(msgHTML).join('') : ''}</div><div class="dc-emo">${['👍', '🔥', '😂', '😭'].map(e => `<button type="button" data-duel="cemo" data-e="${e}">${e}</button>`).join('')}</div></aside>`;
  const officerHTML = o => `<aside class="dl-offi glass"><div class="dl-of-fig" id="dcFig" data-duel="ofgif" title="${o.gif ? '누르면 GIF 재생' : ''}"><img src="${esc(o.pic)}" alt="" onerror="this.hidden=true"><b class="dl-of-name">${esc(o.name)}</b>${o.gif ? '<em class="dl-of-gif">🎞 GIF</em>' : ''}<i class="dl-of-mood" id="dcMood">${st ? st.mood : '😊'}</i><div class="dl-of-say" id="dcSay">${esc(st ? st.say : '')}</div></div></aside>`;
  return { start, frame, emote, stop, chatHTML, officerHTML };
})();
