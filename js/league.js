/* ================================================================== */
/* league.js — 리그 (밴픽 · 분석관 · 전술 · 일정 · 스카웃 · AI 피드백 · 뉴스/여론)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. draft
    2. analyst
    3. tactics
    4. ai-feedback
    5. league-schedule
    6. news
    7. scout-offers
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ draft */
/* ================================================================== */
/* draft.js — 밴픽 진행 / AI 밴픽 / AI 전술 */

const Draft = (() => {
  const ids = () => CONFIG.fighterOrder;
  const { clamp, pick } = Util;
  const wpick = (list, w) => { let tot = 0; w.forEach(x => tot += x); let r = Math.random() * tot; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r < 0) return list[i]; } return list[list.length - 1]; };

  /* ---------- 상태 ---------- */
  /* 팀 인원(SZ): 기본 3 · 올림픽 5. create() 가 밴픽을 시작할 때마다 정합니다 (올림픽의 순서·인원은 Olympics.draftRule()) */
  let SZ = 3;
  function create(fearless, opts) {
    const R = opts || (typeof Olympics !== 'undefined' && Olympics.draftRule ? Olympics.draftRule() : null);
    SZ = (R && R.size) || 3;
    const order = ((R && R.order) || CONFIG.draft.order).map(t => { const [s, k] = t.split(':'); return { team: s === 'A' ? 0 : 1, type: k }; });
    const banN = order.filter(o => o.type === 'ban' && o.team === 0).length || 1;
    return { order, step: 0, bans: [[], []], picks: [[], []], fearless: fearless ? fearless.slice() : [], done: false, size: SZ, banN };
  }
  const current = d => (d.step < d.order.length ? d.order[d.step] : null);
  const taken = d => [...d.bans[0], ...d.bans[1], ...d.picks[0], ...d.picks[1], ...(d.fearless || [])];      // fearless: 같은 시리즈 앞 세트에서 나온 파이터(사용 불가)
  const banned = d => [...d.bans[0], ...d.bans[1]];
  function apply(d, id) {
    const cur = current(d); if (!cur || taken(d).includes(id) || !CONFIG.fighters[id]) return false;
    (cur.type === 'ban' ? d.bans : d.picks)[cur.team].push(id);
    d.step++; if (d.step >= d.order.length) d.done = true;
    return true;
  }

  /* ---------- AI 밴픽 ----------
     픽 점수 = 선호(내 슬롯 선수의 선호 캐릭터 · 선호 역할) × [조합 균형 × 상대 조합 카운터]^지능 × 메타(최근 승률)
     밴 점수 = 상대가 쓸 법한 캐릭터(상대 선호) × 내 조합에 대한 카운터 위협 × 메타, 내 선호는 밴하지 않음
     점수^SHARP 로 가중 추첨 → 같은 팀·같은 상대면 비슷한 조합이 반복되고(메타), 완전히 같지는 않음 */
  const TUNE = { sharp: 2.2, meta: 5, smart: { easy: 0.35, normal: 0.65, hard: 1, master: 1.25 } };
  const featCache = {};
  function feat(id) {                                  // 파이터 특징(역할·전열/후열·방어 유형·기동성 등) — 한 번만 계산
    if (featCache[id]) return featCache[id];
    const f = CONFIG.fighters[id], s = f.stats || {}, ai = f.ai || {}, st = ai.style || {}, atk = s.atk || 0, ap = s.ap || 0;
    const back = !!ai.backline, peel = !!st.peel;
    return (featCache[id] = {
      id, role: f.role, front: !!ai.front, back, peel, engage: !!st.engage, kite: ai.kite || 0,
      assn: f.role === 'assassin', tank: f.role === 'guardian',
      mobile: (s.spd || 0) >= 9 || (f.skills || []).some(k => k && k.move),
      mag: clamp(ap / (atk + ap || 1), 0, 1), def: s.def || 0, res: s.res || 0, hp: s.hp || 0,
      carry: back && !peel && (atk >= 50 || ap >= 60)
    });
  }
  /* 선수·팀 정보(슬롯별 선호 캐릭터/역할) 붙이기. G 가 있어야 합니다. 내 팀은 Club.lineup, AI 팀은 t.pros 사용 */
  function profile(G, tm) {
    if (!tm || !G || tm.slots) return tm;
    let pros = [];
    try {
      if (tm.id === 'player' && typeof Club !== 'undefined' && Club.lineup) pros = Club.lineup(G) || [];
      else pros = (tm.pros || []).map(id => Pros.get(G, id));
    } catch (e) { pros = []; }
    const slots = Array.from({ length: Math.max(3, SZ) }, (_, i) => (pros[i] ? { role: pros[i].role, favs: (pros[i].favs || []).filter(x => CONFIG.fighters[x]) } : null));
    const fav = [...new Set([...(tm.fav || []), ...slots.flatMap(x => (x ? x.favs : []))])];
    return Object.assign({}, tm, { slots, fav });
  }
  const levelK = tm => TUNE.smart[tm && tm.level] || 1;
  const metaK = (G, id) => { const m = G && G.draftMeta && G.draftMeta[id]; return m ? clamp(Math.exp(TUNE.meta * ((m[0] + 6) / (m[1] + 12) - 0.5)), 0.6, 1.8) : 1; };
  /* 메타 학습: 실제 전투 결과로 파이터별 승/판수를 누적(G.draftMeta, 세이브에 같이 저장) */
  function learn(G, picks, winner) {
    if (!G || !(winner === 0 || winner === 1)) return;
    const m = G.draftMeta = G.draftMeta || {};
    [0, 1].forEach(t => (picks[t] || []).forEach(id => {
      const e = m[id] = m[id] || [0, 0]; e[1]++; if (t === winner) e[0]++;
      if (e[1] > 600) { e[0] *= 0.5; e[1] *= 0.5; }        // 오래된 기록은 반감 → 메타가 조금씩 바뀜
    }));
  }
  /* 상대(또는 상대로 예상되는) 조합 요약: 이미 뽑은 캐릭터는 1, 아직 안 뽑은 슬롯은 그 선수의 선호 캐릭터를 0.45 로 가정 */
  function view(tm, picks, takenIds) {
    const it = picks.map(id => ({ f: feat(id), w: 1 }));
    for (let k = picks.length; k < 3; k++) {
      const s = tm && tm.slots && tm.slots[k]; if (!s) continue;
      const c = (s.favs || []).filter(id => !takenIds.includes(id));
      c.forEach(id => it.push({ f: feat(id), w: 0.45 / c.length }));
    }
    const n = it.reduce((a, x) => a + x.w, 0); if (n <= 0.2) return null;
    const sum = fn => it.reduce((a, x) => a + x.w * fn(x.f), 0);
    return {
      n, back: sum(f => f.back ? 1 : 0), front: sum(f => (f.front || f.tank) ? 1 : 0), assn: sum(f => f.assn ? 1 : 0),
      kite: sum(f => f.kite >= 10 ? 1 : 0), mag: sum(f => f.mag) / n, def: sum(f => f.def) / n, res: sum(f => f.res) / n
    };
  }
  /* 카운터: 후보 f 가 상대 조합 A 에 얼마나 유리한가 (1 = 보통). why 배열을 주면 유리한 이유를 담아 줌, T<1 이면 단일 캐릭터용으로 기준을 낮춤 */
  function counter(f, A, why, T) {
    if (!A) return 1;
    T = T || 1;
    const add = s => { if (why && !why.includes(s)) why.push(s); };
    let k = 1, m;
    m = 1 + 0.4 * clamp((A.def - A.res) / 10, -1, 1) * (f.mag - 0.5) * 2; k *= m;
    if (m > 1.08) add(A.def > A.res ? '상대 방어력이 높아 마법 피해가 유리' : '상대 마법저항이 높아 물리 피해가 유리');
    m = 1 + 0.3 * clamp((A.mag - 0.5) * 2, -1, 1) * clamp((f.res - f.def) / 10, -1, 1); k *= m;
    if (m > 1.06) add(A.mag > 0.5 ? '상대 마법 화력에 마법저항으로 대응' : '상대 물리 화력에 방어력으로 대응');
    if (A.back >= 1.2 * T && (f.assn || (f.mobile && !f.back))) { k *= 1 + 0.22 * Math.min(2, A.back - 0.5); add('후열을 파고들 수 있음'); }
    if (A.assn >= 0.8) { if (f.peel || f.tank) { k *= 1.25; add('상대 암살자를 막아줄 수 있음'); } if (f.back && !f.peel && f.hp < 780) k *= 0.8; }
    if (A.front >= 1.8 * T) { if (f.back && f.kite >= 10) { k *= 1.25; add('두꺼운 전열 너머로 원거리 지속 화력'); } if (f.assn) k *= 0.8; }
    if (A.kite >= 1.8 * T) { if (f.mobile || f.engage) { k *= 1.2; add('카이팅 위주 상대를 쫓는 기동·돌진'); } else if (f.tank) k *= 0.85; }
    return clamp(k, 0.55, 2.2);
  }
  /* 조합 균형: f 를 더한 내 조합이 전열·후열·화력 유형·지원/캐리 궁합이 맞는가 */
  function comp(f, mine, left) {
    const T = mine.concat(f), n = T.length, cnt = fn => T.filter(fn).length, U = SZ > 3 ? 1 : 0;      // U: 5대5 는 한 유형이 하나 더 들어가도 괜찮음
    const front = cnt(x => x.front || x.tank), back = cnt(x => x.back), assn = cnt(x => x.assn), mages = cnt(x => x.role === 'mage'), guards = cnt(x => x.tank);
    let k = 1;
    if (!front) k *= left === 0 ? 0.12 : left === 1 ? 0.6 : 1;           // 마지막 픽까지 전열이 없으면 전열 우선
    else if (front >= 3 + U) k *= 0.45;
    if (back >= 3 + U) k *= 0.3;
    if (n === SZ && !back) k *= 0.8;
    if (assn >= 3 + U) k *= 0.2; else if (assn >= 2 + U) k *= 0.5;
    if (mages >= 3 + U) k *= 0.2; else if (mages >= 2 + U) k *= 0.6;
    if (guards >= 3 + U) k *= 0.3; else if (guards >= 2 + U) k *= 0.5;
    if (n === SZ) { const m = T.reduce((a, x) => a + x.mag, 0) / SZ; k *= (m < 0.12 || m > 0.85) ? 0.8 : 1.1; }   // 물리/마법 화력이 섞이면 가산
    if (f.peel) k *= mine.some(x => x.carry) ? 1.4 : (left === 0 ? 0.6 : 0.85);                          // 지원은 지킬 캐리가 있어야
    if (f.carry && mine.some(x => x.peel)) k *= 1.25;
    if (f.engage && mine.some(x => x.back)) k *= 1.1;
    return k;
  }
  /* 선호: 이번 슬롯 선수의 선호 캐릭터 > 선호 역할 > 다른 슬롯 선수의 선호 > 그 밖 */
  function pref(f, tm, slot) {
    if (!tm) return 1;
    const me = tm.slots && tm.slots[slot], fav = tm.fav || []; let x = 1;
    if (me) {
      if ((me.favs || []).includes(f.id)) x *= 6;
      else if (me.role === f.role) x *= 1.8;
      else x *= 0.75;
      if (!(me.favs || []).includes(f.id) && tm.slots.some((s, i) => i !== slot && s && (s.favs || []).includes(f.id))) x *= 1.5;
    }
    if (fav.includes(f.id)) x *= me ? 1.3 : 3;
    return x;
  }
  /* AI 선택. ctx = { G, opp } (선택) — G 가 있으면 선수 선호·메타를, opp 가 있으면 상대 조합 카운터를 씁니다 */
  function aiChoose(d, team, tm, usage, ctx) {
    ctx = ctx || {};
    const cur = current(d), tk = taken(d), avail = ids().filter(i => !tk.includes(i));
    if (!avail.length) return undefined;
    const G = ctx.G, me = profile(G, tm), opp = profile(G, ctx.opp), smart = levelK(tm), meFav = (me && me.fav) || [];
    const myPicks = d.picks[team], opPicks = d.picks[1 - team];
    let score;
    if (cur.type === 'ban') {
      const mine = view(me, [], tk), oppSlots = (opp && opp.slots) || [], oppFav = (opp && opp.fav) || [];
      score = avail.map(i => {
        const f = feat(i); let likely = 1;
        if (oppSlots.some(s => s && (s.favs || []).includes(i))) likely *= 3;              // 상대 선수의 선호 캐릭터
        else if (oppSlots.some(s => s && s.role === f.role)) likely *= 1.3;
        if (oppFav.includes(i)) likely *= 1.5;
        let own = meFav.includes(i) ? 0.1 : 1;                                              // 내 선호는 밴하지 않음
        const u = usage && usage[i] ? 1 + usage[i] * 1.0 : 1;
        return likely * Math.pow(counter(f, mine), smart) * metaK(G, i) * own * u;
      });
    } else {
      const slot = myPicks.length, left = SZ - 1 - slot, mineF = myPicks.map(feat), A = view(opp, opPicks, tk);
      score = avail.map(i => {
        const f = feat(i); let k = pref(f, me, slot);
        if (!(me && me.slots)) {                                                           // 선수 정보가 없는 팀(구버전 호출): 예전 규칙
          if (f.role === 'mage' && mineF.filter(x => x.role === 'mage').length >= 2) k *= 0.25;
          if (f.tank && mineF.filter(x => x.tank).length >= 2) k *= 0.3;
          if (f.role === 'mage' && !mineF.length) k *= 0.5;
          return k * metaK(G, i);
        }
        return k * Math.pow(comp(f, mineF, left) * counter(f, A), smart) * metaK(G, i);
      });
    }
    return wpick(avail, score.map(s => Math.pow(Math.max(s, 1e-4), TUNE.sharp)));
  }
  /* ---------- 스킬 구성 분석 ---------- */
  const kitCache = {}, KEYS = ['cc', 'gap', 'esc', 'heal', 'shield', 'peel', 'amp', 'zone', 'fin', 'aoe', 'poke', 'anti'];
  const KIT0 = () => { const o = { n: 0 }; KEYS.forEach(k => { o[k] = 0; }); return o; };
  function skTags(k) {
    if (k.tags) return k.tags;
    try { if (typeof Battle !== 'undefined' && Battle.prototype && Battle.prototype.skillTags) return Battle.prototype.skillTags.call(Battle.prototype, k) || []; } catch (e) { /* 간이 판정 */ }
    const src = (typeof k.cast === 'function' ? k.cast.toString() : '') + ' ' + (k.desc || ''), T = [];
    if (k.move || k.sfx === 'dash') T.push('gapclose');
    if (k.sfx === 'shield') T.push('peel');
    if (/\.cc\(|\.knock\(|기절|속박|침묵|공포|빙결|둔화|넉백|끌어당|경직/.test(src)) T.push('control');
    if (/\.heal\(|회복|치유/.test(src)) T.push('heal');
    return T;
  }
  function kitOf(id) {
    if (kitCache[id]) return kitCache[id];
    const F = CONFIG.fighters[id] || {}, all = F.forms ? [].concat(...Object.values(F.forms)) : (F.skills || []), K = KIT0();
    all.forEach(k => {
      if (!k) return;
      const w = /ult/.test(k.id || '') ? 1.5 : 1, T = skTags(k), has = t => T.includes(t);
      K.n++;
      if (has('control')) K.cc += w; if (has('gapclose')) K.gap += w; if (has('escape')) K.esc += w; if (has('heal')) K.heal += w;
      if (has('peel')) K.peel += w; if (has('amp')) K.amp += w; if (has('zone')) K.zone += w; if (has('finisher')) K.fin += w; if (has('antiheal')) K.anti += w;
      if (k.sfx === 'shield') K.shield += w;
      if (k.sfx === 'aoe' || has('zone')) K.aoe += w;
      if (k.sfx === 'nuke' || k.sfx === 'pierce') K.poke += w;
    });
    return (kitCache[id] = K);
  }
  function kitSum(picks, tm, takenIds) {
    const S = KIT0(); let n = 0;
    const add = (id, w) => { const K = kitOf(id); KEYS.forEach(k => { S[k] += K[k] * w; }); n += w; };
    picks.forEach(id => add(id, 1));
    if (tm && tm.slots) for (let k = picks.length; k < 3; k++) {
      const sl = tm.slots[k]; if (!sl) continue;
      const c = (sl.favs || []).filter(id => !takenIds.includes(id)); c.forEach(id => add(id, 0.45 / c.length));
    }
    S.n = n; return S;
  }
  function kitFit(f, M, O) {
    const K = kitOf(f.id); let k = 1;
    if (M && M.n >= 0.9) {
      if (M.cc < 1.2 && K.cc >= 1) k *= 1.2;
      if (M.gap + M.cc < 1.2 && (K.gap >= 1 || K.cc >= 1.5)) k *= 1.2;
      if (M.gap >= 2.5 && K.gap >= 1 && K.peel + K.shield + K.heal < 1) k *= 0.8;
      if (M.heal + M.shield + M.peel < 0.8 && K.heal + K.shield + K.peel >= 1) k *= 1.15;
      if (M.poke >= 3 && K.poke >= 2) k *= 0.85;
      if (M.cc >= 3.5 && K.cc >= 1.5) k *= 0.85;
      if (M.esc < 0.5 && K.esc >= 1 && f.back) k *= 1.1;
    }
    if (O && O.n >= 0.9) {
      if (O.cc >= 3) k *= K.esc + K.shield >= 1 ? 1.18 : f.back ? 0.85 : 1;
      if (O.heal + O.shield >= 2.5 && K.fin + K.anti >= 1) k *= 1.2;
      if (O.gap >= 2.5 && K.cc + K.peel >= 1.5) k *= 1.15;
      if (O.esc >= 2.5 && K.cc >= 1) k *= 1.15;
      if (O.poke >= 4 && K.gap >= 1) k *= 1.12;
    }
    return clamp(k, 0.6, 1.8);
  }
  /* 자동 밴픽(내 팀): 선호는 동점 가산만, 점수 = 조합 균형 × 상대 카운터 × 스킬 구성 궁합 × 메타 × 내 기록. 밴은 내 상위 후보를 아끼고 내 예상 조합에 위협적인 파이터를 금지 */
  const DEEP = { sharp: 3.2, smart: 1.2, fav: 1.12, oppFav: 2.2, oppRole: 1.15, own: 0.2 };
  function smartChoose(d, team, tm, usage, ctx) {
    ctx = ctx || {};
    const cur = current(d), tk = taken(d), avail = ids().filter(i => !tk.includes(i) && CONFIG.fighters[i] && !CONFIG.fighters[i].boss);
    if (!cur || !avail.length) return undefined;
    const G = ctx.G, H = ctx.hist || {}, me = profile(G, tm), opp = profile(G, ctx.opp);
    const myPicks = d.picks[team], opPicks = d.picks[1 - team], mineF = myPicks.map(feat), slot = myPicks.length, left = SZ - 1 - slot;
    const A = view(opp, opPicks, tk), O = kitSum(opPicks, opp, tk), M = kitSum(myPicks, null, tk);
    const fav = f => { const s = me && me.slots && me.slots[slot]; return s && (s.favs || []).includes(f.id) ? DEEP.fav : 1; };
    const rate = i => { const f = feat(i); return Math.pow(comp(f, mineF, left) * counter(f, A) * kitFit(f, M, O), DEEP.smart) * metaK(G, i) * (H.rate ? H.rate(i) : 1) * (opPicks.length && H.vs ? H.vs(i, opPicks) : 1) * fav(f); };
    let score;
    if (cur.type === 'pick') score = avail.map(rate);
    else {
      const ideal = avail.map(i => ({ i, s: rate(i) })).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.i);
      const pred = [...new Set(myPicks.concat(ideal))].slice(0, 3), mine = view(null, pred, []), mk = kitSum(pred, null, []);
      const oSlots = (opp && opp.slots) || [], oFav = (opp && opp.fav) || [];
      score = avail.map(i => {
        const f = feat(i); let likely = 1;
        if (oSlots.some(x => x && (x.favs || []).includes(i))) likely *= DEEP.oppFav; else if (oSlots.some(x => x && x.role === f.role)) likely *= DEEP.oppRole;
        if (oFav.includes(i)) likely *= 1.3;
        const thr = Math.pow(counter(f, mine) * kitFit(f, null, mk), DEEP.smart) * (H.threat ? H.threat(i, pred) : 1);
        return likely * thr * metaK(G, i) * (ideal.includes(i) ? DEEP.own : 1);
      });
    }
    return wpick(avail, score.map(x => Math.pow(Math.max(x, 1e-4), ctx.sharp || DEEP.sharp)));
  }
  /* 고도화 밴픽(AI 팀 공용): smartChoose 에 리그 난이도별 날카로움을 씌움. 조합·스킬셋·상대 조합을 읽되 hist(누적 통계)는 쓰지 않아 데이터가 스스로를 강화하지 않음 */
  const DEEP_LV = { easy: 0.6, normal: 0.8, hard: 1, master: 1.1 };
  function deepChoose(d, team, tm, usage, ctx) {
    ctx = ctx || {};
    return smartChoose(d, team, tm, usage, Object.assign({}, ctx, { sharp: DEEP.sharp * (DEEP_LV[tm && tm.level] || 1) }));
  }
  function matchup(mine, theirs) {
    const side = (a, b) => { const A = view(null, b, []); return a.filter(id => CONFIG.fighters[id]).map(id => { const w = []; return { id, k: counter(feat(id), A, w), why: w }; }); };
    const m = side(mine, theirs), o = side(theirs, mine), gm = l => Math.exp(l.reduce((s, r) => s + Math.log(r.k), 0) / Math.max(1, l.length));
    return { mine: m, theirs: o, mk: gm(m), tk: gm(o) };
  }
  /* ---------- 분석관 (밴픽 화면 조언) ---------- */
  const fname = id => (CONFIG.fighters[id] || {}).name || id;
  function traits(f) {
    const n = [];
    if (f.assn) n.push('암살자');
    if (f.tank) n.push('탱커');
    if (f.peel) n.push('지원형'); else if (f.carry) n.push('후열 캐리'); else if (f.back) n.push('후열');
    if (f.engage && !f.assn) n.push('돌진형');
    if (f.kite >= 10) n.push('카이팅');
    n.push(f.mag > 0.65 ? '마법 피해' : f.mag < 0.35 ? '물리 피해' : '혼합 피해');
    if (f.mobile && !f.assn) n.push('기동력');
    return n.slice(0, 4);
  }
  const weakness = f => f.res + 3 < f.def ? '마법 피해에 약함' : f.def + 3 < f.res ? '물리 피해에 약함' : (f.back && f.hp < 780 ? '낮은 체력 (암살자·돌진에 취약)' : '');
  function oppTags(A) {
    const t = [A.mag > 0.65 ? '마법 위주' : A.mag < 0.35 ? '물리 위주' : '물리·마법 혼합'];
    if (A.front >= 0.9) t.push('전열 ' + Math.round(A.front));
    if (A.back >= 0.9) t.push('후열 ' + Math.round(A.back));
    if (A.assn >= 0.9) t.push('암살자');
    if (A.kite >= 0.9) t.push('카이팅');
    return t;
  }
  /* 내 시점 분석: opp = 상대 픽 상성(약점·카운터·추천), threat = 내 선수 주력 파이터를 노리는 파이터(밴 판단용) */
  function analyze(G, d, team, tm, oppTm) {
    const cur = current(d);
    if (!cur || d.done) return { say: '밴픽이 끝났어요. 내 픽 슬롯을 눌러 순서를 정리하세요.', opp: null, threat: null };
    const me = profile(G, tm), tk = taken(d), bn = banned(d), avail = ids().filter(i => !tk.includes(i));
    const myPicks = d.picks[team], opPicks = d.picks[1 - team], mineF = myPicks.map(feat);
    const rank = (S, T, mul, n, ex) => avail.filter(c => c !== ex).map(c => {
      const w = [], f = feat(c);
      return { id: c, s: counter(f, S, w, T) * (mul ? mul(f) : 1), why: w.length ? w : [mul ? '내 조합과 균형이 좋음' : '종합 상성이 유리'] };
    }).sort((a, b) => b.s - a.s).slice(0, n);
    let opp = null;
    if (opPicks.length) {
      const A = view(null, opPicks, tk), left = SZ - 1 - myPicks.length;
      opp = {
        tags: oppTags(A),
        picks: opPicks.map(id => { const f = feat(id); return { id, notes: traits(f), weak: weakness(f), counters: rank(view(null, [id], []), 0.55, null, 2, id).filter(x => x.s > 1.08) }; }),
        recs: (typeof Analyst !== 'undefined'
          ? avail.map(c => { const x = Analyst.fit(c, myPicks, opPicks); return { id: c, s: x.s, why: x.why.length ? x.why.slice(0, 3) : ['종합 상성이 유리'] }; }).sort((a, b) => b.s - a.s).slice(0, 4)
          : rank(A, 1, myPicks.length < SZ ? f => comp(f, mineF, left) : null, 4)).filter(x => x.s > 1.05)
      };
    }
    let threat = null;
    if (me && me.slots && d.order.slice(d.step).some(o => o.team === team && o.type === 'ban')) {
      const rows = me.slots.map((s, i) => s && s.favs.length ? {
        slot: i,
        favs: s.favs.slice(0, 3).map(id => {
          const state = bn.includes(id) ? 'banned' : myPicks.includes(id) ? 'mine' : tk.includes(id) ? 'used' : 'ok';
          return { id, state, threats: state === 'ok' ? rank(view(null, [id], []), 0.55, null, 2, id).filter(x => x.s > 1.1) : [] };
        })
      } : null).filter(Boolean);
      const ours = myPicks.length ? myPicks : me.slots.map(s => s && s.favs[0]).filter(Boolean), K = kitSum(ours, null, []);
      threat = { rows, ban: rank(view(me, myPicks, tk), 1, null, 3).filter(x => x.s > 1.05).map(x => {
        if (typeof Analyst === 'undefined') return x;
        const kw = Analyst.kitWhy(x.id, null, K).map(t => t.replace(/상대/g, '우리'));
        return { ...x, why: kw.concat(x.why).slice(0, 3) };
      }) };
    }
    const mineTurn = cur.team === team;
    let say;
    if (mineTurn && cur.type === 'ban') say = threat && threat.ban.length ? `밴 차례예요. 우리 주력에게 가장 위협적인 파이터는 "${fname(threat.ban[0].id)}"입니다 — ${threat.ban[0].why[0]}.` : '밴 차례예요. 뚜렷한 위협은 없으니 상대가 아끼는 파이터를 노려 보세요.';
    else if (mineTurn) say = opp ? `상대는 ${opp.tags.join(', ')} 조합이에요.${opp.recs.length ? ` "${fname(opp.recs[0].id)}" 어떨까요? ${opp.recs[0].why[0]}.` : ''}` : '아직 상대 픽이 없어요. 전열·후열 균형부터 맞춰 보세요.';
    else say = threat ? '상대 차례예요. 우리 주력을 노릴 수 있는 파이터를 미리 확인해 두세요.' : '상대가 고르는 중이에요.';
    let combo = [];
    if (typeof Analyst !== 'undefined' && myPicks.length >= 2 && opPicks.length) {
      try { combo = Analyst.notes(myPicks, opPicks).filter(n => myPicks.length >= SZ || (n.k !== 'front' && n.k !== 'hp')).sort((a, b) => (a.t === 'bad' ? 0 : 1) - (b.t === 'bad' ? 0 : 1)).slice(0, 4); } catch (e) { combo = []; }
    }
    return { say, opp, threat, combo };
  }

  /* ---------- 밴픽 제안 (최종 추천): 내 차례면 지금, 상대 차례면 '내 다음 차례'의 밴/픽 후보를 종합 점수로 제안 ----------
     픽 = 우리 선수 선호(주력) × 조합 균형 × 상대 조합 상성 × 스킬 구성 궁합 × (상대가 먼저 가져갈 위험)
     밴 = 상대 선수 선호(그 선수의 주력) × 우리 예상 조합에 대한 위협 × (내 계획에 필요한 파이터는 제외)
     점수는 전부 그때그때의 조합·선호·남은 순서에서 계산합니다. pct 는 후보 중 1등 대비 상대 점수, parts 는 화면 막대(0~1) */
  const prosOf = (G, tm) => { try { return tm && tm.id === 'player' && typeof Club !== 'undefined' && Club.lineup ? (Club.lineup(G) || []) : ((tm && tm.pros) || []).map(id => Pros.get(G, id)); } catch (e) { return []; } };
  function advise(G, d, team, tm, oppTm) {
    const cur = current(d);
    if (!cur || d.done) return { phase: 'done', headline: '밴픽이 끝났어요. 내 픽 슬롯을 눌러 순서를 정리하세요.', top: [], watch: { mine: [], theirs: [] }, plan: [], tags: [] };
    const nextIdx = cur.team === team ? d.step : d.order.findIndex((o, i) => i >= d.step && o.team === team);
    if (nextIdx < 0) return { phase: 'wait', headline: '내 차례는 모두 끝났어요. 상대의 선택을 지켜보세요.', top: [], watch: { mine: [], theirs: [] }, plan: [], tags: [] };
    const act = d.order[nextIdx], mineNow = nextIdx === d.step, gap = d.order.slice(d.step, nextIdx).length;      // gap = 내 차례 전에 상대가 하는 행동 수
    const me = profile(G, tm), opp = profile(G, oppTm), tk = taken(d), avail = ids().filter(i => !tk.includes(i) && CONFIG.fighters[i] && !CONFIG.fighters[i].boss);
    const myPicks = d.picks[team], opPicks = d.picks[1 - team], mineF = myPicks.map(feat), slot = myPicks.length, left = SZ - 1 - slot;
    const A = view(opp, opPicks, tk), O = kitSum(opPicks, opp, tk), M = kitSum(myPicks, null, tk);
    const mySlots = (me && me.slots) || [], oSlots = (opp && opp.slots) || [], oFav = (opp && opp.fav) || [], myPros = prosOf(G, tm), opPros = prosOf(G, oppTm);
    const nick = (pros, k) => (pros[k] && pros[k].nick) || ('선수 ' + (k + 1));
    const norm = (x, lo, hi) => clamp((x - lo) / (hi - lo), 0, 1);
    const likelyOf = (i, f) => {                                    // 상대가 이 파이터를 노릴 가능성(주력 > 같은 역할 > 팀 선호)
      let l = 0.15, who = null;
      oSlots.forEach((s, k) => { if (s && (s.favs || []).includes(i)) { l = Math.max(l, 1); who = nick(opPros, k); } else if (s && s.role === f.role) l = Math.max(l, 0.4); });
      if (oFav.includes(i)) l = Math.max(l, 0.7);
      return { l, who };
    };
    let rows = [], pred = [];
    if (act.type === 'pick') {
      rows = avail.map(i => {
        const f = feat(i), w = [], fv = (() => { const s = mySlots[slot]; if (s && (s.favs || []).includes(i)) return 1; const o = mySlots.findIndex((x, k) => k !== slot && x && (x.favs || []).includes(i)); if (o >= 0) return 0.55; if (s && s.role === f.role) return 0.4; return 0.12; })();
        const cm = comp(f, mineF, left), ct = counter(f, A, w), kt = kitFit(f, M, O), lk = likelyOf(i, f), expo = gap ? lk.l : 0;
        const s = Math.pow(cm * ct * kt, DEEP.smart) * Math.pow(pref(f, me, slot), 0.45) * metaK(G, i) * (1 + 0.25 * expo);
        const why = [];
        if (fv === 1) why.push(`${nick(myPros, slot)} 선수의 주력 파이터`); else if (fv >= 0.55) why.push('우리 선수가 잘 다루는 파이터');
        if (cm >= 1.2) why.push('조합 균형을 채워 줌'); else if (cm < 0.6) why.push('⚠ 지금 조합과 겹쳐 균형이 무너질 수 있음');
        w.slice(0, 2).forEach(t => why.push(t));
        if (expo >= 0.7 && gap) why.push(`상대 ${lk.who ? lk.who + ' 선수의 ' : ''}주력 — 먼저 확보하면 견제도 됨`);
        return { id: i, s, parts: [['선호', fv], ['조합', norm(cm, 0.3, 1.5)], ['상성', norm(ct, 0.75, 1.5)], ['스킬', norm(kt, 0.8, 1.4)]], why, tag: expo >= 0.7 && gap ? '선제 확보' : fv === 1 ? '주력 픽' : ct >= 1.25 ? '카운터' : cm >= 1.2 ? '조합 보완' : '무난한 선택' };
      });
    } else {
      const rateOf = i => { const f = feat(i); return Math.pow(comp(f, mineF, left) * counter(f, A) * kitFit(f, M, O), DEEP.smart) * metaK(G, i); };
      const ideal = avail.map(i => ({ i, s: rateOf(i) })).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.i);
      pred = [...new Set(myPicks.concat(ideal))].slice(0, SZ);
      const mine = view(null, pred, []), mk = kitSum(pred, null, []);
      rows = avail.map(i => {
        const f = feat(i), lk = likelyOf(i, f), thr = counter(f, mine), kf = kitFit(f, null, mk), keep = ideal.includes(i) ? DEEP.own : 1;
        const s = lk.l * Math.pow(thr * kf, DEEP.smart) * metaK(G, i) * keep;
        const why = [];
        if (lk.l >= 1) why.push(`${lk.who ? lk.who + ' 선수' : '상대'}의 주력 파이터 — 막으면 판이 흔들림`); else if (lk.l >= 0.7) why.push('상대 팀이 즐겨 쓰는 파이터');
        if (typeof Analyst !== 'undefined') { try { Analyst.kitWhy(i, null, mk).slice(0, 2).forEach(t => why.push(t.replace(/상대/g, '우리'))); } catch (e) { /* 분석 실패는 무시 */ } }
        if (thr >= 1.2 && why.length < 3) why.push('우리 예상 조합에 상성이 유리한 파이터');
        if (keep < 1) why.push('⚠ 우리 계획에 필요한 파이터 — 밴 비추천');
        return { id: i, s, parts: [['우리 위협', norm(thr * kf, 0.7, 1.8)], ['상대 선호', lk.l], ['내 계획 보호', keep < 1 ? 0 : 1]], why, tag: lk.l >= 1 ? '핵심 차단' : thr * kf >= 1.4 ? '위협 제거' : '견제' };
      });
    }
    rows.sort((a, b) => b.s - a.s);
    const best = rows[0] ? rows[0].s : 1;
    const top = rows.slice(0, 3).map((r, k) => {
      let why = r.why;
      if (act.type === 'pick' && typeof Analyst !== 'undefined') { try { const x = Analyst.fit(r.id, myPicks, opPicks); why = r.why.concat((x.why || []).filter(t => !r.why.includes(t)).slice(0, 2)); } catch (e) { /* 분석 실패는 무시 */ } }
      return { id: r.id, rank: k + 1, pct: Math.round(100 * r.s / best), parts: r.parts.map(([label, v]) => ({ label, v: +clamp(v, 0, 1).toFixed(2) })), why: why.slice(0, 4), tag: r.tag };
    });
    /* 지켜볼 파이터: 내가 아직 열어 둔 주력(상대가 가져갈 수 있음) · 상대가 노릴 주력 */
    const remain = (slotsArr, from) => [...new Set(slotsArr.flatMap((s, k) => (s && k >= from ? (s.favs || []).slice(0, 2) : [])))].filter(i => avail.includes(i));
    const watch = { mine: gap || !mineNow ? remain(mySlots, slot).slice(0, 4) : [], theirs: remain(oSlots, opPicks.length).slice(0, 4) };
    /* 내 조합 진단 */
    const T = mineF, cnt = fn => T.filter(fn).length, plan = [];
    if (myPicks.length) {
      if (!cnt(x => x.front || x.tank)) plan.push({ t: 'bad', text: '전열이 없어요 — 탱커·전열 파이터가 필요합니다' });
      if (myPicks.length >= 2 && !cnt(x => x.back)) plan.push({ t: 'bad', text: '후열 화력이 없어요 — 원거리 딜러가 필요합니다' });
      if (cnt(x => x.assn) >= 2 + (SZ > 3 ? 1 : 0)) plan.push({ t: 'bad', text: '암살자가 많아 한 번 막히면 약해요' });
      if (cnt(x => x.peel) && cnt(x => x.carry)) plan.push({ t: 'good', text: '지원이 지킬 캐리가 있어 궁합이 좋아요' });
      if (cnt(x => x.front || x.tank) && cnt(x => x.back)) plan.push({ t: 'good', text: '전열·후열이 균형 잡혀 있어요' });
    }
    const tags = opPicks.length ? oppTags(view(null, opPicks, tk)) : [];
    const nm = id => fname(id), T0 = top[0];
    let headline;
    if (!T0) headline = '추천할 후보가 없어요.';
    else if (mineNow && act.type === 'ban') headline = `이번 밴은 "${nm(T0.id)}"을(를) 추천해요 — ${T0.why[0] || '가장 큰 위협'}`;
    else if (mineNow) headline = `이번 픽은 "${nm(T0.id)}"을(를) 추천해요 — ${T0.why[0] || '종합 점수가 가장 높음'}`;
    else headline = `상대 차례예요. 내 다음 ${act.type === 'ban' ? '밴' : '픽'} 후보를 미리 보세요 — 1순위 "${nm(T0.id)}"`;
    return { phase: mineNow ? act.type : 'wait', next: act.type, headline, top, watch, plan, tags, gap };
  }

  /* 전부 AI 인 경기를 즉시 결정 → [[ids],[ids]] (G 를 주면 선수 선호/메타까지 반영) */
  function auto(teamA, teamB, G) {
    const d = create(), tms = [teamA, teamB];
    while (!d.done) { const c = current(d); apply(d, deepChoose(d, c.team, tms[c.team], null, { G, opp: tms[1 - c.team] })); }
    return d.picks;
  }

  /* ---------- 전술 ---------- */
  const neutralTactic = () => { const o = {}; CONFIG.tactics.categories.forEach(c => o[c.id] = [c.neutral, 4]); return o; };
  function presetTactic() { return neutralTactic(); }
  function aiTactic() { return neutralTactic(); }
  const favorites = n => { const a = ids().slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

  return { create, size: () => SZ, current, taken, banned, apply, aiChoose, smartChoose, deepChoose, kitOf, kitSum, kitFit, counter, comp, view, skTags, feat, auto, profile, learn, analyze, advise, matchup, neutralTactic, presetTactic, aiTactic, favorites };
})();


/* ================================================================== */
/* ▼▼ analyst */
/* ================================================================== */
/* analyst.js — 분석 담당관 공용 엔진: 승률 숫자가 아니라 스킬 구성(제어·돌진·탈출·회복 등)과 능력치·조합으로 밴픽 상성을 설명합니다 */
const Analyst = (() => {
  const FD = id => CONFIG.fighters[id], nm = id => (FD(id) ? FD(id).name : id);
  const ok = ids => (ids || []).filter(i => FD(i));
  const feat = id => Draft.feat(id);
  const roster = () => CONFIG.fighterOrder.filter(i => FD(i) && !FD(i).boss);
  const r1 = n => Math.round(n * 10) / 10;
  const jong = n => { const c = String(n).charCodeAt(String(n).length - 1) - 0xAC00; return c >= 0 && c <= 11171 ? c % 28 !== 0 : null; };
  const iga = n => n + (jong(n) === null ? '이(가)' : jong(n) ? '이' : '가');
  const TAG = { cc: 'control', gap: 'gapclose', esc: 'escape', heal: 'heal', peel: 'peel', amp: 'amp', zone: 'zone', fin: 'finisher', anti: 'antiheal' };
  const KN = { cc: '제어', gap: '돌진·접근', esc: '탈출', heal: '회복', shield: '보호막', peel: '아군 보호', fin: '마무리', anti: '치유 감소' };

  function skillNames(id, key) {
    const F = FD(id) || {}, all = F.forms ? [].concat(...Object.values(F.forms)) : (F.skills || []);
    return all.filter(k => k && (key === 'shield' ? k.sfx === 'shield' : (Draft.skTags(k) || []).includes(TAG[key]))).map(k => k.name || k.id).slice(0, 1);
  }
  function who(ids, key, th) {
    const o = [];
    ids.forEach(id => { if (Draft.kitOf(id)[key] >= (th || 1)) { const s = skillNames(id, key); o.push(`${nm(id)}${s.length ? ' ‘' + s[0] + '’' : ''}`); } });
    return o.slice(0, 3).join(', ');
  }
  const kitSum = ids => Draft.kitSum(ids, null, []);
  const hpOf = ids => ids.reduce((s, i) => s + ((FD(i).stats || {}).hp || 0), 0);

  /* 두 조합의 스킬·능력치 상성 진단: [{ t:'bad'|'ok', k, text }] */
  function notes(mine, theirs) {
    mine = ok(mine); theirs = ok(theirs);
    const out = []; if (!mine.length || !theirs.length) return out;
    const M = kitSum(mine), O = kitSum(theirs), A = Draft.view(null, theirs, []), B = Draft.view(null, mine, []), mf = mine.map(feat);
    const add = (t, k, text) => out.push({ t, k, text });
    const dd = A.def - A.res, myMag = B.mag, mp = Math.round(myMag * 100);
    if (Math.abs(dd) >= 5) {
      const wantMag = dd > 0;
      if (wantMag && myMag < 0.35) add('bad', 'dmg', `상대는 방어력(${r1(A.def)})이 저항력(${r1(A.res)})보다 높아 마법 피해가 잘 들어가는데, 우리 화력은 물리가 ${100 - mp}%라 방어에 막힙니다.`);
      else if (!wantMag && myMag > 0.65) add('bad', 'dmg', `상대는 저항력(${r1(A.res)})이 방어력(${r1(A.def)})보다 높아 물리 피해가 유리한데, 우리 화력은 마법이 ${mp}%라 저항에 막힙니다.`);
      else if ((wantMag && myMag >= 0.5) || (!wantMag && myMag <= 0.5)) add('ok', 'dmg', `상대의 ${wantMag ? '낮은 저항력' : '낮은 방어력'}을 우리 ${wantMag ? '마법' : '물리'} 화력이 잘 찌릅니다.`);
    }
    const ed = B.def - B.res;
    if (A.mag > 0.65 && ed >= 5) add('bad', 'defty', `상대 화력은 마법이 ${Math.round(A.mag * 100)}%인데 우리는 방어력(${r1(B.def)})만 높고 저항력(${r1(B.res)})이 낮아 그대로 맞습니다.`);
    else if (A.mag < 0.35 && ed <= -5) add('bad', 'defty', `상대 화력은 물리가 ${100 - Math.round(A.mag * 100)}%인데 우리는 저항력(${r1(B.res)})만 높고 방어력(${r1(B.def)})이 낮아 그대로 맞습니다.`);
    if (O.cc >= 2.5 && M.esc + M.shield < 1) add('bad', 'cc', `상대 제어 스킬이 많은데(${who(theirs, 'cc')}) 우리 조합은 탈출·보호막이 거의 없어, 한 번 잡히면 교전이 끝날 때까지 맞습니다.`);
    else if (O.cc >= 2.5 && M.esc + M.shield >= 1.5) add('ok', 'cc', `상대 제어(${who(theirs, 'cc')})에 맞설 탈출·보호막(${who(mine, 'esc') || who(mine, 'shield')})이 있습니다.`);
    if (M.cc < 1 && (A.back >= 1.2 || O.gap >= 1.5)) add('bad', 'nocc', `우리 조합엔 제어 스킬이 거의 없어(합 ${r1(M.cc)}) 상대 ${A.back >= 1.2 ? '후열 딜러를' : '돌진을'} 끊을 수단이 부족합니다.`);
    else if (M.cc >= 2.5 && O.esc + O.shield < 1) add('ok', 'cc2', `우리 제어(${who(mine, 'cc')})에 비해 상대는 탈출·보호막이 거의 없어, 잡으면 확실하게 잡힙니다.`);
    const fragile = mf.filter(f => f.back && f.hp < 780);
    if ((O.gap >= 2 || A.assn >= 0.8) && fragile.length && M.peel + M.shield + M.cc < 1.5) add('bad', 'dive', `상대 돌진·암살(${who(theirs, 'gap')}) 대 우리 후열 ${fragile.map(f => `${nm(f.id)}(체력 ${f.hp})`).join(', ')} — 지켜줄 보호·제어가 부족해 후열이 먼저 터집니다.`);
    if (O.heal + O.shield >= 2.5 && M.fin + M.anti < 1) add('bad', 'sus', `상대 회복·보호막(${who(theirs, 'heal') || who(theirs, 'shield')})이 두터운데 우리는 결정타·치유 감소가 없어 딜이 소모됩니다.`);
    else if (O.heal + O.shield >= 2.5 && M.fin + M.anti >= 1) add('ok', 'sus', `상대 회복·보호막을 ${who(mine, 'anti') || who(mine, 'fin')}으로 끊을 수 있습니다.`);
    if (A.kite >= 1.8 && M.gap + M.cc < 1.5) add('bad', 'kite', `상대는 카이팅 위주인데 우리는 접근 수단(돌진·제어 합 ${r1(M.gap + M.cc)})이 부족해 쫓아도 닿지 않습니다.`);
    if (!mf.some(f => f.front || f.tank)) add('bad', 'front', '우리 조합에 전열이 없어 교전 시작과 동시에 후열이 노출됩니다.');
    const hm = hpOf(mine), ht = hpOf(theirs);
    if (hm < ht * 0.88) add('bad', 'hp', `총 체력이 ${hm} 대 ${ht}로 낮아, 교전이 길어지면 밀립니다. 짧은 교전·원거리 견제 위주가 맞습니다.`);
    else if (hm > ht * 1.12) add('ok', 'hp', `총 체력이 ${hm} 대 ${ht}로 높아 소모전에 유리합니다.`);
    return out;
  }

  /* 스킬 구성 때문에 이 파이터가 이득/위협인 이유 (Draft.kitFit 규칙과 같은 기준) */
  function kitWhy(id, M, O) {
    const K = Draft.kitOf(id), f = feat(id), w = [], n = nm(id), sk = key => { const s = skillNames(id, key); return s.length ? ` ‘${s[0]}’` : ''; };
    if (M && M.n >= 0.9) {
      if (M.cc < 1.2 && K.cc >= 1) w.push(`우리 조합에 부족한 제어를 보강(${n}${sk('cc')})`);
      if (M.gap + M.cc < 1.2 && (K.gap >= 1 || K.cc >= 1.5)) w.push(`우리에게 없는 접근 수단 보강(${n}${sk('gap')})`);
      if (M.heal + M.shield + M.peel < 0.8 && K.heal + K.shield + K.peel >= 1) w.push('회복·보호막이 없는 조합의 생존력 보강');
      if (M.esc < 0.5 && K.esc >= 1 && f.back) w.push(`탈출기${sk('esc')}로 후열 생존에 유리`);
    }
    if (O && O.n >= 0.9) {
      if (O.cc >= 3 && K.esc + K.shield >= 1) w.push('상대 제어를 탈출·보호막으로 흘릴 수 있음');
      if (O.heal + O.shield >= 2.5 && K.fin + K.anti >= 1) w.push('상대 회복·보호막을 끊는 마무리·치유 감소 보유');
      if (O.gap >= 2.5 && K.cc + K.peel >= 1.5) w.push('상대 돌진을 제어·보호로 받아칠 수 있음');
      if (O.esc >= 2.5 && K.cc >= 1) w.push('탈출기 많은 상대를 제어로 묶을 수 있음');
      if (O.poke >= 4 && K.gap >= 1) w.push('원거리 견제형 상대에게 돌진으로 붙을 수 있음');
    }
    return w;
  }

  /* id 를 others(나머지 내 픽)와 함께 theirs 상대로 냈을 때의 적합도 */
  function fit(id, others, theirs) {
    const A = Draft.view(null, theirs, []), O = kitSum(theirs), M = kitSum(others), f = feat(id), why = [];
    const c = Draft.counter(f, A, why), kf = Draft.kitFit(f, M, O), cp = Draft.comp(f, others.map(feat), 0);
    return { s: c * kf * cp, why: why.concat(kitWhy(id, M, O)) };
  }

  /* 교체 제안: 상대 조합 기준으로 가장 안 맞는 내 픽을 더 맞는 파이터로 */
  function swaps(mine, theirs, n) {
    mine = ok(mine); theirs = ok(theirs); if (!mine.length || !theirs.length) return [];
    const pool = roster().filter(i => !mine.includes(i) && !theirs.includes(i)), out = [];
    mine.forEach((id, k) => {
      const others = mine.filter((_, j) => j !== k), cur = fit(id, others, theirs);
      let best = null;
      pool.forEach(c => { const x = fit(c, others, theirs); if (!best || x.s > best.s) best = { id: c, s: x.s, why: x.why }; });
      if (best && best.s >= cur.s * 1.2 && best.why.length) out.push({ out: id, in: best.id, gain: best.s / cur.s, why: best.why.slice(0, 2) });
    });
    return out.sort((a, b) => b.gain - a.gain).slice(0, n || 2);
  }

  /* 위협도: 후보 c 가 내 조합 mine 에게 얼마나 불리한 상대인가 */
  function threat(c, mine) {
    mine = ok(mine); const A = Draft.view(null, mine, []), M = kitSum(mine), why = [];
    const s = Draft.counter(feat(c), A, why) * Draft.kitFit(feat(c), null, M);
    return { s, why: why.concat(kitWhy(c, null, M)).map(t => t.replace(/상대/g, '우리')) };
  }
  /* 밴 제안: pool 중 내 조합에 가장 위협적인 파이터 */
  function bans(mine, pool, n) {
    mine = ok(mine);
    return ok(pool).filter(c => !mine.includes(c)).map(c => ({ id: c, ...threat(c, mine) })).filter(x => x.s > 1.12 && x.why.length).sort((a, b) => b.s - a.s).slice(0, n || 2);
  }

  /* 리포트: 한 경기(row)에 대한 조합·스킬 조언 → [[tone, html], ...] */
  function forRow(row, ctx) {
    ctx = ctx || {};
    const out = [], mine = ok(row.me), theirs = ok(row.op); if (!mine.length || !theirs.length) return out;
    const ns = notes(mine, theirs), bad = ns.filter(x => x.t === 'bad'), good = ns.filter(x => x.t === 'ok');
    const lim = ctx.loss ? [3, 2] : [2, 1];
    bad.slice(0, lim[0]).forEach(x => out.push(['bad', `<b>조합·스킬 상성</b> — ${x.text}`]));
    if (ctx.loss && !bad.length) out.push(['ok', `<b>조합·스킬 상성</b> — 스킬 구성과 능력치로 본 상성은 나쁘지 않았습니다${good[0] ? ` (${good[0].text})` : ''}. 조합보다 전술·인게임 쪽 원인을 먼저 보세요.`]);
    if (ctx.loss || bad.length) swaps(mine, theirs, lim[1]).forEach(s => out.push(['bad', `<b>픽 제안</b> — 같은 상대라면 ${nm(s.out)} 대신 <u>${nm(s.in)}</u>: ${s.why.join(' · ')}`]));
    const th = bans(mine, theirs, 1)[0];
    if (th && ctx.loss) out.push(['bad', `<b>밴 제안</b> — 상대 ${iga(nm(th.id))} 우리 조합에 가장 위협적이었습니다: ${th.why.slice(0, 2).join(' · ')}. 다음엔 먼저 밴을 고려하세요.`]);
    const lost = (row.bo || []).filter(b => (ctx.favs || []).includes(b));
    if (lost.length && ctx.loss) out.push(['bad', `<b>밴 대응</b> — 상대가 우리 선호 파이터(${lost.map(nm).join(', ')})를 밴했습니다. 선호에 의존하지 않도록 같은 역할의 대체 픽을 미리 준비하세요.`]);
    return out;
  }

  return { notes, swaps, threat, bans, forRow, fit, kitWhy, skillNames, who };
})();


/* ================================================================== */
/* ▼▼ tactics */
/* ================================================================== */
/* tactics.js — 팀 스타일 프리셋 · 슬롯 전술 · AI 팀 전술 (draft.js 다음에 로드) */
(() => {
  const T = CONFIG.tactics, FD = id => CONFIG.fighters[id];
  const neutralTactic = () => { const o = {}; T.categories.forEach(c => { o[c.id] = [c.neutral, 4]; }); return o; };
  const AXIS_NEUTRAL = { engage: 'balanced', zone: 'center', formation: 'auto', deposit: 'normal', boss: 'smart', ultT: 'normal' };
  const neutralStrategy = () => {
    const o = {};
    T.team.forEach(c => { o[c.id] = [c.neutral, 4]; });
    Object.entries(AXIS_NEUTRAL).forEach(([k, v]) => { if (!o[k]) o[k] = [v, 4]; });
    return o;
  };
  const set = (o, id, v, lv) => { o[id] = [v, lv == null ? 4 : lv]; return o; };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const { pick } = Util;

  /* 팀 스타일 프리셋: set = 팀 축 */
  const PRESETS = {
    steady: {
      name: '안정 운영', desc: '우리 진영에서 신중하게 버티며 코어를 가득 채워 제출합니다.',
      set: { engage: ['careful', 4], zone: ['home', 4], formation: ['duo', 4], deposit: ['full', 4], boss: ['smart', 4], ultT: ['save', 4] }
    },
    attack: {
      name: '공격 교전', desc: '적진을 압박하며 먼저 교전을 열고, 코어는 틈틈이 바로 제출합니다.',
      set: { engage: ['aggressive', 4], zone: ['press', 4], formation: ['split', 4], deposit: ['early', 4], boss: ['steal', 4], ultT: ['burst', 4] }
    },
    brawl: {
      name: '한타 중심', desc: '중앙에 모여 큰 교전과 보스전에서 힘을 합쳐 싸웁니다.',
      set: { engage: ['balanced', 4], zone: ['center', 4], formation: ['group', 4], deposit: ['normal', 4], boss: ['contest', 4], ultT: ['save', 4] }
    },
    balanced: {
      name: '유연 밸런스', desc: '한쪽으로 치우치지 않고 상황에 맞춰 고르게 움직입니다.',
      set: { engage: ['balanced', 4], zone: ['center', 4], formation: ['auto', 4], deposit: ['normal', 4], boss: ['smart', 4], ultT: ['normal', 4] }
    }
  };

  function presetStrategy(name) {
    const s = neutralStrategy(), p = PRESETS[name];
    if (p) Object.entries(p.set).forEach(([k, v]) => { s[k] = v.slice(); });
    return s;
  }

  const presetSlot = () => neutralTactic();
  const presetTactic = () => neutralTactic();
  const presetSlots = (name, ids) => (ids || [0, 1, 2]).map(() => neutralTactic());
  const autoSlots = (name, ids) => ids.map(() => neutralTactic());
  const neutralSlots = () => [0, 1, 2].map(() => neutralTactic());

  function aiTeam(level, ids, opp) {
    let S;
    if (level === 'easy') {
      S = neutralStrategy();
      set(S, 'engage', pick(['careful', 'balanced', 'balanced', 'aggressive']), rnd(2, 5));
      set(S, 'zone', pick(['center', 'center', 'top', 'bottom'])); set(S, 'formation', pick(['auto', 'group', 'split']), rnd(2, 5));
      set(S, 'deposit', 'early', rnd(2, 5)); set(S, 'boss', 'yield');
    } else {
      const name = level === 'normal' ? 'balanced' : pick(['steady', 'attack', 'brawl', 'balanced']);
      S = presetStrategy(name);
      if (name === 'attack') { set(S, 'zone', pick(['press', 'top', 'bottom'])); if (level === 'master') set(S, 'deposit', pick(['early', 'break', 'finish'])); }
      if (name === 'brawl' && level === 'master') set(S, 'deposit', pick(['normal', 'deep']));
      if (level === 'master') set(S, 'ultT', 'save', 4);
    }
    return { strategy: S, tactics: ids.map(() => neutralTactic()) };
  }

  /* 정도는 모두 pre.level 로 고정 */
  function normalizeStrategy(S) {
    const P = T.pre, keys = new Set([...P.team, ...Object.keys(AXIS_NEUTRAL)]);
    keys.forEach(k => { if (S[k]) S[k][1] = P.level; }); return S;
  }
  function normalizeSlots(arr) {
    const P = T.pre; arr.forEach(t => T.categories.forEach(c => { if (t[c.id]) t[c.id][1] = P.level; })); return arr;
  }

  function slotsFor(G, ids) {
    const roles = G.slotRole || [];
    return normalizeSlots(ids.map((fid, i) => (roles[i] && roles[i] !== 'auto' && G.slotTactics && G.slotTactics[i] ? JSON.parse(JSON.stringify(G.slotTactics[i])) : neutralTactic())));
  }

  Object.assign(Draft, {
    neutralTactic, neutralStrategy, presetTactic, presetSlot, presetSlots, presetStrategy,
    aiTactic: presetTactic, aiTeam, strategyPresets: PRESETS, neutralSlots, normalizeStrategy, normalizeSlots, autoSlots, slotsFor
  });
})();


/* ================================================================== */
/* ▼▼ ai-feedback */
/* ================================================================== */
const Feedback = (() => {
  const CAP = 0.3, STEP = 0.4, DECAY = 0.87, SEASON = 0.35, DROP = 0.1;
  const { clamp } = Util;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { sel: 0, from: '', text: '', pending: null, miss: [], hints: [] };

  const AX = {
    bold: { name: '교전 적극성', hi: '더 과감하게', lo: '더 조심스럽게', fx: [['brain', 'ratio', 'mul', 1], ['brain', 'retreatHp', 'mul', -0.5]] },
    chase: { name: '추격', hi: '더 끈질기게 추격', lo: '추격 줄이기', fx: [['brain', 'chaseT', 'mul', 1], ['brain', 'leash', 'mul', 1]] },
    retreat: { name: '후퇴 시점', hi: '더 일찍 후퇴', lo: '더 오래 버티기', fx: [['brain', 'retreatHp', 'mul', 1]] },
    skill: { name: '스킬 회전', hi: '스킬 빠르게', lo: '스킬 아끼기', fx: [['brain', 'skillPatience', 'mul', -1], ['brain', 'recastHold', 'mul', -0.5]] },
    ult: { name: '궁극기 속도', hi: '궁 빠르게', lo: '궁 아끼기', fx: [['brain', 'ultWait', 'mul', -1]] },
    heal: { name: '회복 장치', hi: '더 자주 이용', lo: '덜 이용', fx: [['brain', 'podRun', 'mul', 1]] },
    obj: { name: '코어·보스 의식', hi: '더 챙기기', lo: '전투 위주', fx: [['sn', 'o', 'add', 1]] },
    team: { name: '팀 합류', hi: '동료와 더 뭉치기', lo: '독립적으로', fx: [['sn', 't', 'add', 1], ['brain', 'assist', 'add', 1]] },
    finish: { name: '마무리', hi: '막타 노리기', lo: '막타 덜 노리기', fx: [['brain', 'finish', 'add', 1]] },
    aim: { name: '스킬 정확도', hi: '더 정확하게', lo: '정확도 완화', fx: [['brain', 'whiff', 'add', -1]] },
    judge: { name: '침착한 판단', hi: '더 침착하게', lo: '더 즉흥적으로', fx: [['sn', 'j', 'add', 1]] },
    react: { name: '타겟 전환', hi: '더 빠르게 전환', lo: '타겟 유지', fx: [['brain', 'retargetMul', 'mul', -1], ['sn', 'r', 'add', 1]] },
    posn: { name: '위치 선정', hi: '더 안전한 위치', lo: '더 위험한 위치', fx: [['sn', 'p', 'add', 1]] },
    clutch: { name: '위기 침착함', hi: '위기에 더 강하게', lo: '위기에 흔들리기', fx: [['brain', 'moodGuard', 'add', 1], ['sn', 'c', 'add', 1]] },
    boss: { name: '보스 타이밍', hi: '놓치지 않기', lo: '신경 덜 쓰기', bool: 'ensureBoss' },
    podwait: { name: '회복 장치 대기', hi: '리젠까지 기다리기', lo: '기다리지 않기', bool: 'waitPod' },
    mcollect: { name: '코어 수집·탐색', hi: '맵을 넓게 쓰며 수집', lo: '수집 임무 해제', tac: ['mission', 'collect', null] },
    mambush: { name: '제출 매복', hi: '제출 길목 매복', lo: '매복 해제', tac: ['mission', 'ambush', null] },
    mhunt: { name: '운반자 사냥', hi: '코어 든 적 추격', lo: '사냥 해제', tac: ['mission', 'hunt', null] },
    mboss: { name: '보스 대기', hi: '보스에 우선 합류', lo: '보스 대기 해제', tac: ['mission', 'boss', null] },
    mescort: { name: '호위', hi: '아군 옆 지키기', lo: '호위 해제', tac: ['mission', 'escort', null] },
    act: { name: '교전 태도', hi: '돌진', lo: '카이팅', tac: ['act', 'rush', 'retreat'] },
    fcoop: { name: '집중 공격', hi: '아군과 같은 적 공격', lo: '집중 해제', tac: ['fight', 'coop', null] },
    fsup: { name: '아군 지원', hi: '위급한 아군 쪽 지원', lo: '지원 해제', tac: ['fight', 'support', null] },
    fsolo: { name: '고립 사냥', hi: '타겟 오래 유지', lo: '고립 사냥 해제', tac: ['fight', 'solo', null] },
    pos: { name: '대열 위치', hi: '전방', lo: '후방', tac: ['pos', 'front', 'cover'] },
    efirst: { name: '교전 진입', hi: '선진입', lo: '후진입', tac: ['entry', 'first', 'late'] },
    eflank: { name: '우회 공격', hi: '측면 우회', lo: '우회 해제', tac: ['entry', 'flank', null] },
    aimw: { name: '표적: 체력 낮은 적', hi: '처치 노리기', lo: '해제', tac: ['aim', 'weak', null] },
    aimb: { name: '표적: 후방 딜러', hi: '뒤쪽 딜러 우선', lo: '해제', tac: ['aim', 'back', null] },
    aimc: { name: '표적: 고화력', hi: '화력 높은 적 우선', lo: '해제', tac: ['aim', 'carry', null] },
    aimcap: { name: '표적: 보스 딜러', hi: '보스 치는 적 견제', lo: '해제', tac: ['aim', 'capper', null] },
    aimn: { name: '표적: 가까운 적', hi: '가까운 적 우선', lo: '해제', tac: ['aim', 'near', null] },
    ultsave: { name: '궁: 한타·보스', hi: '큰 교전에서만 사용', lo: '해제', tac: ['ult', 'save', null] },
    ultclutch: { name: '궁: 위기 대응', hi: '아군 위기 때 사용', lo: '해제', tac: ['ult', 'clutch', null] }
  };
  const KN = { ratio: '교전 허용', retreatHp: '후퇴 체력', chaseT: '추격 시간', leash: '추격 거리', skillPatience: '스킬 대기', recastHold: '재시전 대기', ultWait: '궁 대기', podRun: '회복 이동', assist: '지원', finish: '마무리', whiff: '빗나감', retargetMul: '전환 속도', moodGuard: '위기 방어', o: '목표 의식', t: '팀워크', j: '판단', p: '위치', r: '반응', c: '위기 대응' };
  const PCT = ['retreatHp', 'assist', 'finish', 'whiff'], SNK = ['o', 't', 'j', 'p', 'r', 'c'];
  const fmt = (k, v) => PCT.includes(k) ? Math.round(v * 100) + '%' : SNK.includes(k) ? v.toFixed(2) : v.toFixed(1);
  const WL = { late: '후반', early: '초반', lowhp: '체력 낮을 때', behind: '지고 있을 때', ahead: '이기고 있을 때', boss: '보스 등장 시' };
  const CONDS = [['lowhp', /(체력|피|hp)\s*(이|가)?\s*(없으면|없을|없어|낮으면|낮을|떨어지면|떨어질|부족|위험|빠지면|모자라)/i], ['late', /후반|막판|종반|마지막|끝날 ?때|막바지/], ['early', /초반|시작할 ?때|처음에|경기 ?초/], ['behind', /지고 ?있|뒤지|밀리고|밀릴 ?때|열세|역전|점수.{0,4}(뒤|밀|낮)/], ['ahead', /이기고 ?있|앞서|리드|굳히|점수.{0,4}(앞|높)/], ['boss', /보스.{0,4}(나오면|뜨면|등장|떴을|나올)/]];
  const HINT = /제출 ?(시점|타이밍)|(빨리|일찍|늦게|모아서) ?제출|제출.{0,4}(빨리|일찍|늦게|바로)|분산|흩어|집결|뭉쳐서 ?다|짝 ?운영|운영 기조|보스 방침/;

  // [주제, 표현, 항목, 방향, 불만(0 보통 / 1 그 자체가 불만 / 2 항상 그대로), 그룹]
  const GU = /궁극|궁(?!금)|얼티|ult/i, HP = /힐|회복|팩|장치/, CO = /코어|보스|제출|오브젝트|목표|점수/;
  const R = [
    [null, /소극|겁|몸을? ?사|방어적|수비적|움츠/, 'bold', -1, 1],
    [null, /무모|무리(?:해|하게|한)|막 ?싸|덤비|돌격/, 'bold', 1, 1],
    [null, /공격적|과감|적극|들이대|밀어붙|저돌|용감/, 'bold', 1, 0],
    [null, /조심|안전하게|신중하게 싸/, 'bold', -1, 0],
    [null, /쫓|추격|따라가|집요/, 'chase', 1, 0],
    [null, /죽(?!이|여)|데스/, 'retreat', 1, 2],
    [null, /버티|끝까지 싸|안 ?빠|안 ?도망|물러나지/, 'retreat', -1, 0],
    [null, /후퇴|도망|빠지|빠져|피하|살아남|체력 ?관리/, 'retreat', 1, 0],
    [GU, /한타|보스|모였|모이면|뭉쳤/, 'ultsave', 1, 0, 'ult'],
    [GU, /위기|위급|위험|아군 ?체력/, 'ultclutch', 1, 0, 'ult'],
    [GU, /아끼|아껴|모아|늦게|타이밍|신중|천천히/, 'ult', -1, 0],
    [GU, /낭비|남발/, 'ult', 1, 1],
    [GU, /빨리|바로|자주|많이|써|쓰/, 'ult', 1, 0],
    [/스킬|기술/, /아끼|아껴|모아|늦게|천천히/, 'skill', -1, 0],
    [/스킬|기술/, /낭비|남발|난사/, 'skill', 1, 1],
    [/스킬|기술/, /빨리|바로|자주|연속|쿨|회전|많이|써|쓰|사용/, 'skill', 1, 0],
    [HP, /기다|대기|리젠/, 'podwait', 1, 0, 'heal'],
    [HP, /덜|적게/, 'heal', -1, 0],
    [HP, /챙|먹|활용|이용|들러|가|쓰|많이|자주/, 'heal', 1, 0],
    [null, /운반자|코어 ?(든|가진)|사냥|추적자/, 'mhunt', 1, 0, 'mission'],
    [null, /매복|길목|입금하러/, 'mambush', 1, 0, 'mission'],
    [null, /호위|엄호|아군 옆|지켜|보호/, 'mescort', 1, 0, 'mission'],
    [/보스/, /대기|기다|합류|나오면|뜨면/, 'mboss', 1, 0, 'join'],
    [null, /코어.{0,16}(찾|모으|모아|줍|주워|탐색)|맵.{0,10}(넓|돌|누비|탐색)|넓게.{0,12}(찾|탐색|돌|다니)|탐색|돌아다니|수집/, 'mcollect', 1, 0, 'mission'],
    [/보스/, /놓치|무시|소홀|안 ?챙|못 ?챙/, 'boss', -1, 1, 'mission'],
    [/보스/, /타이밍|챙|신경/, 'boss', 1, 0, 'mission'],
    [CO, /놓치|무시|방치|소홀|안 ?챙|못 ?챙/, 'obj', -1, 1, 'mission'],
    [CO, /챙|집중|우선|신경|먹|잡|가져|운반|노려/, 'obj', 1, 0, 'mission'],
    [null, /후진입|나중에 (들어|합류|붙)|기다렸다|눈치 ?보고|늦게 (들어|합류)/, 'efirst', -1, 0, 'join'],
    [null, /선진입|먼저 (진입|들어|열|뛰어)|교전 ?(을 )?(열|시작)/, 'efirst', 1, 0, 'join'],
    [null, /우회|측면|옆으로|옆구리|뒤를 ?(치|돌)|돌아서/, 'eflank', 1, 0, 'join'],
    [null, /혼자|단독|따로|고립|튀/, 'team', -1, 1, 'join'],
    [null, /같이|합류|뭉|붙어|함께|모여|팀플|협력|동료|아군/, 'team', 1, 0, 'join'],
    [null, /집중 ?(공격|딜|포격)|같은 적|아군이 (때리|노리|치)|포커스|한 명씩/, 'fcoop', 1, 0, 'fight'],
    [null, /위급한 아군|맞는 아군|아군.{0,4}(도와|지원|구해)|지원/, 'fsup', 1, 0, 'fight'],
    [null, /1대1|일대일|고립 ?사냥|혼자 있는 적|외톨이/, 'fsolo', 1, 0, 'fight'],
    [null, /마무리|막타|처치|(?<!스)킬/, 'finish', 1, 0],
    [null, /빗나|헛|못 ?맞/, 'aim', 1, 1],
    [null, /정확|명중|조준|에임|스킬샷/, 'aim', 1, 0],
    [null, /성급|급하|충동|흥분/, 'judge', -1, 1],
    [null, /침착|신중|판단|냉정|눈치|상황/, 'judge', 1, 0],
    [null, /흔들|주눅|멘탈 ?(약|나가|털)/, 'clutch', -1, 1],
    [null, /멘탈|클러치|위기 ?(에|때)? ?(강|침착)|집중력/, 'clutch', 1, 0],
    [/타겟|대상|딜/, /고정|집착|유지|끈질/, 'react', -1, 0],
    [/타겟|대상|딜/, /바꾸|바꿔|전환|유연|빨리|옮/, 'react', 1, 0],
    [null, /보스 ?딜러|보스 (치는|때리는) 적|막타 ?(스틸|뺏)/, 'aimcap', 1, 0, 'tgt'],
    [null, /(체력|피).{0,3}(낮은|적은) 적|딸피|약한 적|피 ?빠진 적/, 'aimw', 1, 0, 'tgt'],
    [null, /후방 딜러|원딜|마법사|뒤쪽 딜러|딜러 (먼저|위주|우선)/, 'aimb', 1, 0, 'tgt'],
    [null, /고화력|딜 ?(센|높은)|캐리|아픈 적/, 'aimc', 1, 0, 'tgt'],
    [null, /가까운 적|근처 적|가장 가까운/, 'aimn', 1, 0, 'tgt'],
    [null, /돌진|먼저 붙|달려들|뛰어들|들이박/, 'act', 1, 0],
    [null, /카이팅|카이트|거리 ?(유지|조절|벌)|치고 ?빠|안 ?붙/, 'act', -1, 0],
    [null, /후방|뒤에서|뒷줄|엄폐|숨어|뒤쪽|뒤로/, 'pos', -1, 0],
    [null, /전방|선봉|앞(?:으로|에서|에|장)|전진|앞줄|탱킹|앞쪽/, 'pos', 1, 0],
    [null, /위치|포지션|안전거리/, 'posn', 1, 0]
  ];
  const WISH = /했으면|하면 좋|해줘|해 줘|해라|해봐|하자|하도록|해주세요|해 주세요|으로 해|게 해|으면 해|길 바|부탁|줘|더 |좀 더/;
  const COMP = /너무|지나치|과하|과도|지 ?마(?:라|요)?|말아|그만|줄여|줄이|[았었했였쳤]|던데|더라|네$|네요|아쉬|문제|답답|지$/;

  function parse(text) {
    const out = {}, miss = [], hints = [];
    String(text).split(/[.!?\n,~]+|말고|대신|지만|는데|그리고/).forEach(raw => {
      const c = raw.trim(); if (c.length < 2) return;
      const mul = /많이|훨씬|확실히|꼭|제발|매우|엄청|완전/.test(c) ? 1.8 : /조금|살짝|약간|좀만/.test(c) ? 0.5 : 1;
      const wish = WISH.test(c) && !/지 ?마|너무/.test(c), seen = {}, when = (CONDS.find(x => x[1].test(c)) || [null])[0], hit = [];
      for (const [subj, q, ax, d, inh, grp] of R) {
        const gk = grp || ax;
        if (seen[gk] || (subj && !subj.test(c)) || !q.test(c)) continue;
        seen[gk] = 1;
        const comp = inh === 2 ? false : !wish && (inh === 1 || COMP.test(c)), key = ax + (when ? '@' + when : '');
        const o = out[key] || (out[key] = { ax, when, d: 0, text: c.slice(0, 40) });
        o.d += (comp ? -d : d) * mul; if (o.text !== c.slice(0, 40)) o.text += ' / ' + c.slice(0, 20);
        hit.push(key);
      }
      const bk = 'bold' + (when ? '@' + when : '');
      if (when === 'lowhp' && out[bk] && out[bk].d < 0 && !out['retreat@lowhp']) out['retreat@lowhp'] = { ax: 'retreat', when, d: mul, text: c.slice(0, 40) };
      if (!hit.length) (HINT.test(c) ? hints : miss).push(c);
    });
    const items = Object.keys(out).filter(k => out[k].d).map(k => ({ key: k, ax: out[k].ax, when: out[k].when, d: clamp(out[k].d, -2, 2), text: out[k].text }));
    return { items, miss, hints };
  }

  const st = g => { const c = g.club; if (!c.fb) c.fb = { p: {}, sig: [] }; return c.fb; };
  const nick = (g, id) => { const p = Pros.get(g, id); return p ? p.nick : '선수'; };
  function sync(g) {
    const s = st(g), ids = (g.club.roster || []), lu = (g.club.lineup || []).filter(Boolean);
    for (const id in s.p) if (!ids.includes(id)) delete s.p[id];
    let reset = false;
    if (s.sig.length && lu.filter(id => !s.sig.includes(id)).length >= 2) { s.p = {}; reset = true; }
    s.sig = lu.slice();
    return reset;
  }
  const pack = (g, i) => { const id = g.club.lineup[i], e = id && st(g).p[id]; return e && Object.keys(e).length ? { id, a: JSON.parse(JSON.stringify(e)) } : null; };

  function attach(g, moods) {
    if (sync(g)) UI.toast('선수단이 많이 바뀌어 AI 피드백이 초기화되었습니다.', 'warn');
    const m = moods || [];
    return [0, 1, 2].map(i => ({ ...(m[i] || {}), fb: pack(g, i) }));
  }

  const lvOf = v => clamp(Math.round(2 + 4 * Math.abs(v)), 1, 6);
  const optName = (cat, id) => { const c = CONFIG.tactics.categories.find(x => x.id === cat), o = c && c.options.find(x => x.id === id); return c ? `${c.name}: ${o ? o.name : '기본'}` : ''; };
  const room = (tg, mode, base, lim) => mode === 'mul' ? Math.abs(base) * CAP : CAP * (tg === 'sn' ? 1 : (lim ? lim[1] - lim[0] : 1));
  const limOf = (tg, k) => tg === 'sn' ? [-1, 1] : CONFIG.brain.stat.limits[k];

  function refresh(u) {
    const act = u.fbEnts.filter(en => !en.when || en.on), sum = {}, bl = {}, tc = {};
    act.forEach(en => {
      (en.A.fx || []).forEach(([tg, k, mode, sg]) => { const id = tg + k; if (!(id in u.fbBase)) return; const b = u.fbBase[id]; sum[id] = (sum[id] || 0) + (mode === 'mul' ? b * CAP * en.v * sg : CAP * en.v * sg * (tg === 'sn' ? 1 : (limOf(tg, k) ? limOf(tg, k)[1] - limOf(tg, k)[0] : 1))); });
      if (en.A.bool) bl[en.A.bool] = en.v > 0;
      if (en.A.tac) tc[en.A.tac[0]] = en;
    });
    for (const id in u.fbBase) {
      if (id === 'tac') continue;
      if (id[0] === 'b' && id[1] === ':') { const k = id.slice(2); u.brain[k] = k in bl ? bl[k] : u.fbBase[id]; continue; }
      const tg = id.slice(0, 2) === 'sn' ? 'sn' : 'brain', k = id.slice(tg.length), o = tg === 'sn' ? u.sn : u.brain, b = u.fbBase[id], lim = limOf(tg, k), mode = (u.fbMode || {})[id], r = room(tg, mode, b, lim);
      let n = b + clamp(sum[id] || 0, -r, r); if (lim) n = clamp(n, lim[0], lim[1]); o[k] = n;
    }
    for (const cat in u.fbBase.tac) {
      const bs = u.fbBase.tac[cat], en = tc[cat];
      if (en) { const t = en.A.tac, id = en.v > 0 ? t[1] : t[2], lv = lvOf(en.v); u.tac[cat] = id; u.tac[cat + 'L'] = lv; u.tac[cat + 'S'] = lv / CONFIG.tactics.maxLevel; if (cat === 'aim' && id === 'near') u.tac.aim = null; }
      else { u.tac[cat] = bs.id; u.tac[cat + 'L'] = bs.L; u.tac[cat + 'S'] = bs.S; }
    }
    if (u.dg) { u.dg.j = u.sn.j; u.dg.team = u.sn.t; u.dg.posn = u.sn.p; }
  }

  function apply(u, fb) {
    const ents = [];
    Object.keys(fb.a).forEach(k => { const [ax, when] = k.split('@'), A = AX[ax], e = fb.a[k]; if (A && e.v) ents.push({ ax, when: when || null, A, v: e.v, e }); });
    if (!ents.length) return;
    ents.sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
    u.fbBase = { tac: {} }; u.fbMode = {}; u.fbEnts = ents;
    ents.forEach(en => {
      (en.A.fx || []).forEach(([tg, k, mode]) => { const o = tg === 'sn' ? u.sn : u.brain; if (o[k] == null) return; u.fbBase[tg + k] = o[k]; u.fbMode[tg + k] = mode; });
      if (en.A.bool) u.fbBase['b:' + en.A.bool] = u.brain[en.A.bool];
      if (en.A.tac) { const c = en.A.tac[0]; if (!(c in u.fbBase.tac)) u.fbBase.tac[c] = { id: u.tac[c], L: u.tac[c + 'L'], S: u.tac[c + 'S'] }; }
    });
    u.fbApplied = ents.map(en => {
      let d = '';
      if (en.A.fx) { const f = en.A.fx.find(([tg, k]) => (tg + k) in u.fbBase); if (f) { const [tg, k, mode, sg] = f, b = u.fbBase[tg + k], lim = limOf(tg, k), r = room(tg, mode, b, lim); let n = b + clamp(mode === 'mul' ? b * CAP * en.v * sg : CAP * en.v * sg * (tg === 'sn' ? 1 : (lim ? lim[1] - lim[0] : 1)), -r, r); if (lim) n = clamp(n, lim[0], lim[1]); d = `${KN[k]} ${fmt(k, b)}→${fmt(k, n)}`; } }
      else if (en.A.bool) d = `${en.A.name} ${en.v > 0 ? '켜짐' : '꺼짐'}`;
      else if (en.A.tac) d = `${optName(en.A.tac[0], en.v > 0 ? en.A.tac[1] : en.A.tac[2] || 'none')} Lv${lvOf(en.v)}`;
      en.r = { ax: en.ax, when: en.when, v: en.v, text: en.e.text, d, fired: !en.when };
      return en.r;
    });
    u.fbCond = ents.some(en => en.when);
    refresh(u);
  }

  const condOn = (w, b, u) => w === 'late' ? (b.sudden || b.t >= b.cfg.maxTicks * 0.6) : w === 'early' ? b.t < b.cfg.maxTicks * 0.3 : w === 'lowhp' ? u.hp < u.maxHp * 0.35 : w === 'behind' ? b.score[u.team] < b.score[1 - u.team] : w === 'ahead' ? b.score[u.team] > b.score[1 - u.team] : w === 'boss' ? b.units.some(x => x.team === 2 && x.alive) : false;
  function tick(b) {
    for (const u of b.units) {
      if (!u.fbCond || !u.alive) continue;
      let ch = false;
      for (const en of u.fbEnts) if (en.when) { const on = !!condOn(en.when, b, u); if (on !== !!en.on) { en.on = on; ch = true; if (on) en.r.fired = true; } }
      if (ch) refresh(u);
    }
  }

  function afterMatch(g, res, M, notes) {
    const s = st(g), lines = [];
    res.units.filter(u => u.team === M.pIdx).forEach(u => {
      const id = g.club.lineup[u.slot], e = id && s.p[id]; if (!e) return;
      if (u.fb) lines.push(`🧠 ${u.nick || nick(g, id)} 피드백 적용됨 — ` + u.fb.map(r => `${r.when ? '[' + WL[r.when] + (r.fired ? ' 발동' : ' 미발동') + '] ' : ''}${AX[r.ax].name} ${r.v > 0 ? '▲' : '▼'}${Math.round(Math.abs(r.v) * 100)}% (${r.d})`).join(' · '));
      let gone = 0;
      for (const ax in e) { e[ax].v *= DECAY; if (Math.abs(e[ax].v) < DROP) { delete e[ax]; gone++; } }
      if (gone) lines.push(`🧠 ${u.nick || nick(g, id)}: 오래된 피드백 ${gone}개의 효과가 사라졌습니다. 다시 알려주면 다시 반영됩니다.`);
      if (!Object.keys(e).length) delete s.p[id];
    });
    if (lines.length) notes.push(...lines);
  }

  function season(g) {
    const s = st(g);
    for (const id in s.p) { const e = s.p[id]; for (const ax in e) { e[ax].v *= SEASON; if (Math.abs(e[ax].v) < DROP) delete e[ax]; } if (!Object.keys(e).length) delete s.p[id]; }
  }

  function listHTML(g, id, withX) {
    const e = st(g).p[id], ks = e ? Object.keys(e) : [];
    if (!ks.length) return '<p class="note">반영 중인 피드백이 없습니다.</p>';
    return `<ul>${ks.map(ax => { const r = e[ax], A = AX[ax.split('@')[0]], w = ax.split('@')[1], up = r.v > 0; if (!A) return ''; return `<li>${w ? `<em>[${WL[w]}]</em> ` : ''}<b>${A.name}</b> ${up ? '▲' : '▼'} ${up ? A.hi : A.lo} <small>“${esc(r.text)}”</small><div class="fb-bar"><i class="${up ? '' : 'dn'}" style="width:${Math.round(Math.abs(r.v) * 100)}%"></i></div>${withX ? `<button class="fb-x" data-act="fbDel" data-id="${id}" data-ax="${ax}" title="이 항목 지우기">✕</button>` : ''}</li>`; }).join('')}</ul>`;
  }

  function panel(g) {
    if (!g || !g.club || !g.club.lineup) return '';
    sync(g);
    const cards = g.club.lineup.filter(Boolean).map(id => `<div class="fb-card"><h4>${esc(nick(g, id))}<button class="btn small ghost" data-act="fbResetOne" data-id="${id}">초기화</button></h4>${listHTML(g, id, true)}</div>`).join('');
    return `<section class="glass panel fb-panel"><div class="fb-head"><h3>🧠 AI 피드백 학습 · 현재 반영된 피드백</h3><div><button class="btn small primary" data-act="fbOpen">피드백 쓰기</button> <button class="btn small ghost" data-act="fbResetAll">전체 초기화</button></div></div>
      <p class="note">선수별로 적은 피드백대로 다음 경기부터 AI가 움직입니다. 항목당 최대 ±30%, 경기마다 약해져 5경기면 절반, 시즌이 바뀌면 크게 줄고, 선수단이 많이 바뀌면 초기화됩니다. 같은 불만을 다시 적으면 강해집니다.</p><div class="fb-cards">${cards || '<p class="empty">라인업을 먼저 채워주세요.</p>'}</div></section>`;
  }

  function pendHTML() {
    return `<div class="fb-card" style="margin:8px 0"><h4>이렇게 이해했어요 — 맞는지 확인하세요</h4><ul>${S.pending.map((it, i) => { const A = AX[it.ax], up = it.d > 0; return `<li>${it.when ? `<em>[${WL[it.when]}]</em> ` : ''}<b>${A.name}</b> ${up ? '▲' : '▼'} ${up ? A.hi : A.lo} <button class="fb-x" data-act="fbFlip" data-i="${i}" title="방향 반대로">⇄ 반대로</button><button class="fb-x" data-act="fbDrop" data-i="${i}" title="이 항목 빼기">✕</button></li>`; }).join('')}</ul>${S.miss && S.miss.length ? `<p class="note">이해하지 못한 부분: ${S.miss.map(m => '“' + esc(m) + '”').join(', ')}</p>` : ''}${S.hints && S.hints.length ? `<p class="note">팀 전술에서 정하는 항목이에요(전술 화면에서 설정): ${S.hints.map(m => '“' + esc(m) + '”').join(', ')}</p>` : ''}</div>`;
  }
  function render() {
    const g = Game.G, lu = g.club.lineup, id = lu[S.sel] || lu.find(Boolean);
    const tabs = lu.map((pid, i) => pid ? `<button class="btn small ${i === S.sel ? 'on' : ''}" data-act="fbPick" data-i="${i}">${esc(nick(g, pid))}</button>` : '').join('');
    UI.modal(`<h2>💬 선수 피드백</h2><p class="note">타자로 적으면 AI가 키워드를 읽어 다음 경기부터 반영합니다.</p><div class="fb-tabs">${tabs}</div>
      ${S.pending ? pendHTML() : ''}<textarea id="fbText" maxlength="150" placeholder="예) 후반엔 코어 더 넓게 맵 쓰면서 찾아. 체력 없으면 무리한 싸움 하지마">${esc(S.text)}</textarea>
      <p class="fb-ex">주제: 공격성·추격·후퇴·스킬·궁·회복 장치·코어 탐색/수집·매복·사냥·호위·보스·돌진/카이팅·집중/지원·전방/후방·진입/우회·표적·정확도·침착함·위치 / 조건: 초반·후반·체력 낮을 때·지고/이기고 있을 때·보스 등장 시</p>
      <h4>${esc(nick(g, id))} — 현재 반영 중</h4>${listHTML(g, id, false)}
      <div class="modal-actions">${S.pending ? '<button class="btn primary" data-act="fbApply">이대로 적용</button><button class="btn" data-act="fbCancel">다시 쓰기</button>' : '<button class="btn primary" data-act="fbSend">보내기</button>'}<button class="btn" data-act="fbBack">${S.from === 'result' ? '← 결과로' : '닫기'}</button></div>`, 'fb-modal', S.from !== 'result');
  }

  const grab = () => { const t = document.getElementById('fbText'); if (t) S.text = t.value; };
  const actions = {
    fbOpen(el) { S.pending = null; S.from = (el && el.dataset && el.dataset.from) || ''; S.text = ''; const lu = Game.G.club.lineup; if (!lu[S.sel]) S.sel = Math.max(0, lu.findIndex(Boolean)); render(); },
    fbPick(el) { grab(); S.pending = null; S.sel = +el.dataset.i; render(); },
    fbBack() { if (S.from === 'result') UI.reShowResult(); else UI.closeModal(); },
    fbSend() {
      grab(); const r = parse(S.text), items = r.items; S.miss = r.miss; S.hints = r.hints;
      if (!S.text.trim()) { UI.toast('피드백 내용을 입력해 주세요.', 'warn'); return; }
      if (!items.length) { UI.toast(r.hints.length ? '그건 팀 전술 화면에서 정하는 항목이에요.' : '내용을 이해하지 못했어요. 예: “후반엔 코어 넓게 찾아”, “체력 없으면 무리한 싸움 하지마”', 'warn'); return; }
      S.pending = items; render(); return;
    },
    fbFlip(el) { grab(); const it = S.pending[+el.dataset.i]; if (it) it.d = -it.d; render(); },
    fbDrop(el) { grab(); S.pending.splice(+el.dataset.i, 1); if (!S.pending.length) S.pending = null; render(); },
    fbCancel() { grab(); S.pending = null; render(); },
    fbApply() {
      const g = Game.G, id = g.club.lineup[S.sel], items = S.pending || []; S.pending = null;
      if (!items.length) { render(); return; }
      const e = st(g).p[id] || (st(g).p[id] = {});
      items.forEach(it => { const r = e[it.key] || (e[it.key] = { v: 0, text: it.text }); if (r.v * it.d < 0) r.v = 0; r.v = clamp(r.v + it.d * STEP, -1, 1); r.text = it.text; });
      Game.save(); S.text = '';
      UI.toast(`${nick(g, id)}에게 반영: ` + items.map(it => `${it.when ? WL[it.when] + ' ' : ''}${AX[it.ax].name} ${it.d > 0 ? '▲' : '▼'}`).join(' · ') + ' — 다음 경기부터 적용', 'good');
      render(); if (S.from !== 'result') UI.refresh();
    },
    fbDel(el) { const e = st(Game.G).p[el.dataset.id]; if (e) { delete e[el.dataset.ax]; if (!Object.keys(e).length) delete st(Game.G).p[el.dataset.id]; } Game.save(); UI.refresh(); },
    fbResetOne(el) { delete st(Game.G).p[el.dataset.id]; Game.save(); UI.refresh(); UI.toast('피드백을 초기화했습니다.', 'good'); },
    fbResetAll() { if (!confirm('모든 선수의 AI 피드백을 초기화할까요?')) return; st(Game.G).p = {}; Game.save(); UI.refresh(); UI.toast('모든 피드백을 초기화했습니다.', 'good'); }
  };

  return { parse, attach, apply, tick, afterMatch, season, panel, actions };
})();


/* ================================================================== */
/* ▼▼ league-schedule */
/* ================================================================== */
/* league.js — 리그별 정규시즌 일정/순위 + 토너먼트(플레이오프, MSI, 월드 챔피언십) */

const League = (() => {
  const L = () => CONFIG.league;
  const lgOf = G => CONFIG.leagues.find(l => l.id === G.leagueId) || CONFIG.leagues[0];
  const { shuffle } = Util;

  const team = (G, id) => G.league.teams.find(t => t.id === id) || (G.ext || {})[id] || { id, fav: [] };
  const name = (G, id) => (id == null ? '부전승' : id === 'player' && G.phase === 'olympics' && G.oly ? Olympics.teamName(G) : team(G, id).name || id);
  const tag = (G, id) => { const t = team(G, id), l = CONFIG.leagues.find(x => x.id === (t.lg || G.leagueId)); return l ? l.short : ''; };
  /* 밴픽 없이 즉시 진행하는 경기(AI 대 AI)용 입력 — AI 난이도는 팀이 속한 리그 기준 */
  function input(G, id, picks, opp) {
    const t = team(G, id);
    if (id === 'player') return { name: name(G, id), fighters: picks, tactics: Draft.slotsFor(G, picks), strategy: G.strategy, brains: brainsOf(G, id), moods: moodsOf(G, id), cmd: 'normal' };
    const ai = Draft.aiTeam(t.level || lgOf(G).diff, picks, opp);
    return { name: name(G, id), fighters: picks, tactics: ai.tactics, strategy: ai.strategy, brains: brainsOf(G, id), moods: moodsOf(G, id), cmd: t.level || lgOf(G).diff };
  }
  /* 슬롯(1/2/3번) 순서의 선수 등급 = 전투 AI 지능 단계. 내 팀은 라인업, AI 팀은 보유 선수, 국제대회 팀은 미리 뽑은 등급 */
  function brainsOf(G, id) {
    if (id === 'player') return G.club && Club.ready(G) ? Club.brains(G) : undefined;
    const t = team(G, id); return t.pros ? t.pros.map(p => Pros.grade(G, p)) : t.brains;
  }
  /* 슬롯별 폼/멘탈/트러블/태업 — 전투 AI 보정용 (내 팀 라인업 / AI 팀 pros 순서) */
  function moodsOf(G, id) {
    if (id === 'player') return G.club && Club.ready(G) ? Club.moods(G) : undefined;
    const t = team(G, id);
    if (!t.pros) return undefined;
    return t.pros.map(pid => {
      const p = Pros.get(G, pid);
      if (!p) return { form: 55, mental: 70, trouble: 0, slack: 0 };
      if (typeof News !== 'undefined' && News.ensureProMood) News.ensureProMood(p);
      if (p.fxb) Facility.clean(p);
      return { form: p.form ?? 55, mental: p.mental ?? 70, trouble: p.trouble ?? 0, slack: p.slack ?? 0, nick: p.nick, sk: Pros.skills(p), ovr: p.ovr };
    });
  }
  /* ---------- 피어리스: 같은 시리즈 앞 세트에서 나온 파이터는 양 팀 모두 사용 불가 ---------- */
  const boOf = (kind, size) => ((L().bestOf || {})[kind] || {})[size] || 1;
  const poolSize = () => CONFIG.fighterOrder.filter(f => CONFIG.fighters[f] && !CONFIG.fighters[f].boss).length;
  function fearlessOf(m) {
    let ex = ((m && m.used) || []).slice();
    const R = typeof Olympics !== 'undefined' && Olympics.draftRule ? Olympics.draftRule() : null, per = R ? R.size * 2 : 6, need = R ? R.order.length + 2 : 8;      // 한 세트가 쓴 픽 수 · 밴픽에 필요한 파이터 수
    while (ex.length && poolSize() - new Set(ex).size < need) ex = ex.slice(per);        // 파이터가 모자라면 가장 오래된 세트부터 풀어줌
    return ex;
  }
  function seriesLabel(m, me) {
    if (!m || !(m.bo > 1)) return '';
    const w = m.wins || [0, 0], my = m.b === me ? [w[1], w[0]] : w;
    return `BO${m.bo} ${my[0]}:${my[1]} · ${(m.games || []).length + 1}세트`;
  }
  function autoDraft(G, tA, tB, fear) {                            // Draft.auto 와 같은 고도화 밴픽(deepChoose)이지만 밴 목록도 돌려줍니다
    const d = Draft.create(fear), tms = [tA, tB];
    while (!d.done) { const c = Draft.current(d); Draft.apply(d, Draft.deepChoose(d, c.team, tms[c.team], null, { G, opp: tms[1 - c.team] })); }
    return d;
  }
  /* 빠른 모드(시즌 건너뛰기): AI 대 AI 경기는 전투 시뮬 대신 팀 전력 기반 확률로 즉시 결정 */
  let fastMode = false;
  const setFast = v => { fastMode = !!v; };
  const isFast = () => fastMode;
  /* 팀 전력: 선발 3명의 능력치(ovr)에 폼·멘탈을 가미한 평균. 정상 경기와 같은 선수 데이터를 사용 */
  function strength(G, id) {
    const t = team(G, id), ids = id === 'player' ? ((G.club && G.club.lineup) || []).filter(Boolean) : (t.pros || []);
    const mo = id === 'player' && G.club && typeof Club !== 'undefined' && Club.ready(G) ? Club.moods(G) : null;      // 내 팀: 실제 경기와 같은 시설 보정 폼/멘탈
    const ps = ids.map((x, i) => { const p = Pros.get(G, x); return p ? { p, m: (mo && mo[i]) || p } : null; }).filter(Boolean);
    let base;
    if (ps.length) base = ps.reduce((s, { p, m }) => s + p.ovr + ((m.form ?? 55) - 55) * 0.15 + ((m.mental ?? 70) - 70) * 0.08, 0) / ps.length;
    else {
      const gr = (t.brains || []).map(g => CONFIG.pro.grades[g]).filter(Boolean);          // 선수 데이터가 없으면 등급 평균
      base = gr.length ? gr.reduce((s, g) => s + (g.ovr[0] + g.ovr[1]) / 2, 0) / gr.length : 60;
    }
    return base;
  }
  function quick(G, aId, bId, picks) {
    let diff = strength(G, aId) - strength(G, bId);
    if (picks && picks[0] && picks[1] && picks[0].length && picks[1].length) { try { const m = Draft.matchup(picks[0], picks[1]); diff += 14 * Math.log(m.mk / m.tk); } catch (e) { /* 조합 정보 없으면 능력치만 */ } }
    const pA = Math.min(0.95, Math.max(0.05, 1 / (1 + Math.pow(10, -diff / 32))));      // 능력치 10 차이 ≈ 승률 67%
    const w = Math.random() < pA ? 0 : 1, r = Math.random(), hp = [0, 0], sc = [0, 0];
    hp[w] = 0.4 + 0.5 * r; hp[1 - w] = 0.1 + 0.3 * r; sc[w] = 12 + Math.floor(r * 8); sc[1 - w] = 4 + Math.floor(Math.random() * 8);
    return { winner: w, hp, score: sc, scoreText: sc[0] + ':' + sc[1], ticks: 3600 };
  }
  /* 내 경기(finishMatch)도 받을 수 있게 전투 결과와 같은 모양으로 채운 빠른 결과. fast:true 이며 units 는 전투 기록 없이 0 값(rec 도 없음) */
  function quickResult(G, aId, bId, picks) {
    const r = quick(G, aId, bId, picks), FD = CONFIG.fighters, pk = picks || [[], []], mv = (pk[r.winner] || [])[0] || '';
    r.picks = pk;
    r.units = [0, 1].flatMap(tm => (pk[tm] || []).map((f, i) => ({ id: tm + '-' + i, team: tm, slot: i, nick: '', ch: FD[f], dmg: 0, taken: 0, healed: 0, kills: 0, deaths: 0, alive: true, skills: 0, ults: 0, deliv: 0, coresIn: 0, dpts: 0, fb: null })));
    Object.assign(r, { mvpTeam: r.winner, mvpFighter: mv, mvpName: mv && FD[mv] ? FD[mv].name : '', target: 0, capTime: [0, 0], bossKills: [0, 0], sudden: false, suddenWinner: null, suddenLoser: null, timeout: true, fast: true });
    return r;
  }
  function simulate(G, aId, bId, rule, series) {
    const d = autoDraft(G, team(G, aId), team(G, bId), series ? fearlessOf(series) : null), p = d.picks;
    if (fastMode) {
      const res = quick(G, aId, bId, p); res.picks = p;
      Stats.record(G, { ids: [aId, bId], picks: p, bans: d.bans, winner: res.winner });
      return res;
    }
    const res = Battle.simulate([input(G, aId, p[0], p[1]), input(G, bId, p[1], p[0])], rule);
    Stats.record(G, { ids: [aId, bId], picks: p, bans: d.bans, winner: res.winner });       // 데이터 센터 집계
    Draft.learn(G, p, res.winner);                                                            // AI 밴픽 메타: 실제 전투 결과로 파이터별 승률 누적
    res.picks = p;
    return res;
  }

  /* ---------- 일정 (서클 메서드 라운드로빈을 홈/원정 바꿔가며 rounds 라운드가 될 때까지 반복 — 8팀·21라운드면 모든 팀이 서로 딱 3번) ---------- */
  function makeSchedule(ids, rounds) {
    const n = ids.length, arr = ids.slice(), base = [];
    for (let r = 0; r < n - 1; r++) {
      const m = [];
      for (let i = 0; i < n / 2; i++) { let a = arr[i], b = arr[n - 1 - i]; if (r % 2) [a, b] = [b, a]; m.push({ a, b, played: false }); }
      base.push(m);
      arr.splice(1, 0, arr.pop());
    }
    const out = [];
    for (let l = 0; out.length < rounds; l++) base.forEach(rd => out.push(rd.map(m => (l % 2 ? { a: m.b, b: m.a, played: false } : { a: m.a, b: m.b, played: false }))));
    return out.slice(0, rounds);
  }

  function newSeason(G) {
    const lg = lgOf(G);
    const names = shuffle(lg.teams.filter(n => n !== G.baseTeam));
    const teams = [{ id: 'player', name: G.teamName, isPlayer: true, fav: [], lg: lg.id }];
    for (let i = 0; i < L().teamCount - 1; i++) teams.push({ id: 'ai' + i, name: names[i] || ('팀 ' + (i + 1)), fav: Draft.favorites(L().aiFavorites), level: lg.diff, lg: lg.id });
    const ids = teams.map(t => t.id), standings = {};
    ids.forEach(id => standings[id] = { w: 0, d: 0, l: 0, pts: 0, diff: 0 });
    G.league = { teams, schedule: makeSchedule(ids, L().rounds), round: 0, standings, playerLog: [] };
    G.phase = 'season'; G.playoff = null; G.msi = null; G.worlds = null; G.olympics = null; G.oly = null; G.ext = {}; G.summary = null;
    Club.seasonSetup(G);                                          // AI 팀 프로게이머 배정 + 이적시장 갱신
    if (Olympics.isYear(G)) Olympics.begin(G);                   // 3시즌마다 올림픽 (정규리그·국제대회 대체)
  }

  function sorted(G) {
    const S = G.league.standings;
    return G.league.teams.map(t => ({ ...t, ...S[t.id] }))
      .sort((a, b) => b.pts - a.pts || b.diff - a.diff || b.w - a.w || a.name.localeCompare(b.name));
  }
  const rankOf = (G, id) => sorted(G).findIndex(t => t.id === id) + 1;

  function applyStanding(G, aId, bId, res) {
    const S = G.league.standings, a = S[aId], b = S[bId], diff = Math.round((res.hp[0] - res.hp[1]) * 100);
    a.diff += diff; b.diff -= diff;
    if (res.winner === 0) { a.w++; a.pts += L().ptsWin; b.l++; b.pts += L().ptsLoss; }
    else if (res.winner === 1) { b.w++; b.pts += L().ptsWin; a.l++; a.pts += L().ptsLoss; }
    else { a.d++; b.d++; a.pts += L().ptsDraw; b.pts += L().ptsDraw; }
  }

  const playerMatch = G => (G.league.schedule[G.league.round] || []).find(m => !m.played && (m.a === 'player' || m.b === 'player'));

  /* 플레이어 경기 결과를 반영하고 같은 라운드의 나머지 경기를 즉시 시뮬레이션 */
  function completeRound(G, pm, res) {
    pm.played = true; applyStanding(G, pm.a, pm.b, res);
    G.league.recent = [{ a: pm.a, b: pm.b, w: res.winner, s: res.score }];                       // 이번 라운드 결과 기록(뉴스용)
    for (const m of G.league.schedule[G.league.round]) {
      if (m.played) continue;
      const r = simulate(G, m.a, m.b);
      m.played = true; applyStanding(G, m.a, m.b, r); G.league.recent.push({ a: m.a, b: m.b, w: r.winner, s: r.score });
    }
    G.league.round++;
  }

  /* ---------- 국제대회 참가 팀: 내 리그는 현재 순위 상위, 다른 리그는 해당 리그 팀 중 무작위(강팀 순) ---------- */
  function intlField(G, n) {
    n = n || L().intlTeams; const rows = [];
    Object.values(G.ext || {}).forEach(t => (t.pros || []).forEach(pid => Pros.remove(G, pid)));
    G.ext = {};
    CONFIG.leagues.forEach((lg, li) => {
      if (lg.id === G.leagueId) { sorted(G).slice(0, n).forEach((t, i) => rows.push({ id: t.id, rank: i + 1, str: li })); return; }
      shuffle(lg.teams.slice()).slice(0, n).forEach((nm, i) => {
        const id = `x:${lg.id}:${i}`;
        const pros = Pros.genTeam(G, lg.diff, lg.id);
        pros.forEach(pid => { const p = Pros.get(G, pid); p.team = id; p.form = 35 + Math.floor(Math.random() * 50); p.mental = 50 + Math.floor(Math.random() * 45); });
        G.ext[id] = { id, name: nm, fav: Draft.favorites(L().aiFavorites), level: lg.diff, lg: lg.id, pros };
        rows.push({ id, rank: i + 1, str: li });
      });
    });
    return rows.sort((a, b) => a.rank - b.rank || b.str - a.str).map(r => r.id);
  }

  /* ---------- 토너먼트 (참가 팀이 2의 거듭제곱이 아니면 상위 시드가 부전승) ---------- */
  function seedOrder(n) { let o = [1, 2]; while (o.length < n) { const m = o.length * 2; o = o.flatMap(s => [s, m + 1 - s]); } return o; }

  function koFirst(kind, seedIds) {
    const n = Math.max(2, 1 << Math.ceil(Math.log2(seedIds.length))), ids = seedIds.slice(), order = seedOrder(n), first = [];
    while (ids.length < n) ids.push(null);
    for (let i = 0; i < n; i += 2) {
      const a = ids[order[i] - 1], b = ids[order[i + 1] - 1];
      first.push({ a: a || b, b: a ? b : null, winner: a && b ? null : (a || b), res: null, bo: boOf(kind, n), wins: [0, 0], games: [], used: [] });
    }
    return first;
  }
  function createTour(kind, name, seedIds, rule) {
    return { kind, name, rule, seeds: seedIds.slice(), rounds: [koFirst(kind, seedIds)], roundIdx: 0, champion: null };
  }
  /* 조별리그(조 내 단일 리그전, 조 상위 2팀이 토너먼트 진출). seedIds 는 순위순 — 포트별로 한 팀씩, 같은 리그 팀은 되도록 다른 조에 배정 */
  function createGroupTour(G, kind, name, seedIds, gCnt) {
    const lgId = id => team(G, id).lg || G.leagueId, per = Math.ceil(seedIds.length / gCnt);
    let groups;
    for (let tr = 0; tr < 300; tr++) {
      groups = Array.from({ length: gCnt }, () => []);
      for (let p = 0; p < per; p++) shuffle(seedIds.slice(p * gCnt, (p + 1) * gCnt)).forEach((id, i) => groups[i].push(id));
      if (groups.every(g => new Set(g.map(lgId)).size === g.length)) break;
    }
    const rr = ids => {
      const a = ids.slice(), out = []; if (a.length % 2) a.push(null);
      for (let r = 0; r < a.length - 1; r++) {
        const ms = [];
        for (let i = 0; i < a.length / 2; i++) { let x = a[i], y = a[a.length - 1 - i]; if (r % 2) [x, y] = [y, x]; if (x != null && y != null) ms.push([x, y]); }
        out.push(ms); a.splice(1, 0, a.pop());
      }
      return out;
    };
    const rrs = groups.map(rr), gCount = Math.max(...rrs.map(x => x.length));
    const rounds = Array.from({ length: gCount }, (_, r) => groups.flatMap((g, gi) => (rrs[gi][r] || []).map(([a, b]) => ({ a, b, g: gi, winner: null, res: null, bo: 1, wins: [0, 0], games: [], used: [] }))));
    return { kind, name, rule: null, seeds: seedIds.slice(), rounds, roundIdx: 0, champion: null, groups, gCount, qual: null, total: gCount + Math.ceil(Math.log2(gCnt * 2)) };
  }
  function groupTable(t) {
    const S = {};
    t.groups.forEach((g, gi) => g.forEach(id => { S[id] = { id, g: gi, w: 0, l: 0, diff: 0 }; }));
    t.rounds.slice(0, t.gCount).forEach(rd => rd.forEach(m => {
      if (m.winner == null) return;
      const wi = m.winner === m.a ? 0 : 1, lo = wi ? m.a : m.b, d = m.res ? Math.round((m.res.hp[wi] - m.res.hp[1 - wi]) * 100) : 0;
      S[m.winner].w++; S[m.winner].diff += d; S[lo].l++; S[lo].diff -= d;
    }));
    return t.groups.map(g => g.map(id => S[id]).sort((a, b) => b.w - a.w || b.diff - a.diff || t.seeds.indexOf(a.id) - t.seeds.indexOf(b.id)));
  }
  const roundName = (t, i) => { if (t.names) return t.names[i]; if (t.groups && i < t.gCount) return `조별리그 ${i + 1}차전`; const size = t.rounds[i].length * 2; return L().roundNames[size] || (size + '강'); };
  /* 사다리 토너먼트: seedIds 하위 두 팀이 먼저 붙고, 승자가 위 시드를 차례로 만나 1위와 결승 */
  function createLadder(kind, name, seedIds, names) {
    const n = seedIds.length, mk = (a, b, bo) => ({ a, b, winner: null, res: null, bo, wins: [0, 0], games: [], used: [] });
    return { kind, name, rule: null, seeds: seedIds.slice(), rounds: [[mk(seedIds[n - 2], seedIds[n - 1], boOf(kind, 4))]], roundIdx: 0, champion: null, ladder: seedIds.slice(0, n - 2).reverse(), names, total: n - 1 };
  }
  const tourPlayerMatch = t => t.rounds[t.roundIdx].find(m => m.winner == null && (m.a === 'player' || m.b === 'player'));
  const slim = r => ({ winner: r.winner, hp: r.hp, ticks: r.ticks });

  function tourResolve(t, m, res, picks) {
    const bo = m.bo || 1, w = res.winner === -1 ? (Math.random() < 0.5 ? 0 : 1) : res.winner;
    m.res = slim(res);
    m.wins = m.wins || [0, 0]; m.games = m.games || []; m.wins[w]++; m.games.push({ w });
    if (picks) m.used = (m.used || []).concat(picks[0] || [], picks[1] || []);
    if (bo === 1 || m.wins[w] >= Math.ceil(bo / 2)) m.winner = w === 0 ? m.a : m.b;
    return w;
  }
  function tourSimCurrent(G, t) {
    const prev = fastMode; if (t.kind === 'olympics') fastMode = true;       // 32개국 대회: AI 경기는 전력 기반 빠른 처리
    try {
      for (const m of t.rounds[t.roundIdx]) {
        if (m.a === 'player' || m.b === 'player') continue;
        while (m.winner == null) { const r = simulate(G, m.a, m.b, t.rule, m); tourResolve(t, m, r, r.picks); }
      }
    } finally { fastMode = prev; }
  }
  function tourAdvance(t) {
    const rd = t.rounds[t.roundIdx];
    if (rd.some(m => m.winner == null)) return;
    if (t.groups && t.roundIdx < t.gCount) {
      if (t.roundIdx + 1 < t.gCount) { t.roundIdx++; return; }
      const tb = groupTable(t), cmp = (a, b) => b.w - a.w || b.diff - a.diff, gOf = {};
      tb.forEach(g => g.forEach(r => { gOf[r.id] = r.g; }));
      const win = tb.map(g => g[0]).sort(cmp).map(r => r.id); let ru = tb.map(g => g[1]).sort(cmp).map(r => r.id), first;
      for (let tr = 0; tr < 200; tr++) {                                   // 1라운드에서 같은 조 팀끼리 다시 붙지 않게 2위 배치를 조정
        first = koFirst(t.kind, win.concat(ru));
        if (first.every(m => !m.b || gOf[m.a] !== gOf[m.b])) break;
        ru = shuffle(ru.slice());
      }
      t.qual = win.concat(ru); t.rounds.push(first); t.roundIdx++; return;
    }
    const w = rd.map(m => m.winner);
    if (t.ladder) {
      if (!t.ladder.length) { t.champion = w[0]; return; }
      const a = t.ladder.shift();
      t.rounds.push([{ a, b: w[0], winner: null, res: null, bo: boOf(t.kind, t.ladder.length ? 4 : 2), wins: [0, 0], games: [], used: [] }]); t.roundIdx++; return;
    }
    if (w.length === 1) { t.champion = w[0]; return; }
    const next = [];
    for (let i = 0; i < w.length; i += 2) next.push({ a: w[i], b: w[i + 1], winner: null, res: null, bo: boOf(t.kind, w.length), wins: [0, 0], games: [], used: [] });
    t.rounds.push(next); t.roundIdx++;
  }
  /* 내 팀이 탈락/진출 실패한 뒤 남은 경기: 전투 시뮬 없이 빠른 모드(전력 기반 확률)로 한 번에 처리 */
  function tourSimAll(G, t) {
    const prev = fastMode; fastMode = true;
    try { while (!t.champion) { tourSimCurrent(G, t); tourAdvance(t); } } finally { fastMode = prev; }
  }
  /* 내 팀이 1라운드 부전승이면 나머지 경기를 진행해 내 경기가 있는 라운드까지 넘깁니다 */
  function tourStart(G, t) { if (t.seeds.includes('player')) while (!t.champion && !tourPlayerMatch(t)) { tourSimCurrent(G, t); tourAdvance(t); } }

  /* ---------- 달력: 전반기 2~5월 · MSI 6월 · 후반기 7~10월(플레이오프 10월 말) · 월즈 11월 · 12~1월 휴식 ---------- */
  const CAL = { startYear: 2027 }, WD = ['일', '월', '화', '수', '목', '금', '토'];
  const yearOf = G => CAL.startYear + (G.season || 1) - 1;
  /* 현재 진행 상태에 해당하는 날짜 */
  function when(G) {
    const y = yearOf(G), ph = G.phase;
    if (ph === 'season') { const r = G.league.round, mid = L().midRound; return r < mid ? new Date(y, 1, 5 + 10 * r) : new Date(y, 6, 8 + 9 * (r - mid)); }
    if (ph === 'msi') return new Date(y, 5, 6 + 2 * (G.msi ? G.msi.roundIdx : 0));
    if (ph === 'playoff') return new Date(y, 9, 20 + 2 * (G.playoff ? G.playoff.roundIdx : 0));
    if (ph === 'worlds') return new Date(y, 10, 3 + 4 * (G.worlds ? G.worlds.roundIdx : 0));
    if (ph === 'olyPre') return new Date(y, 6, 1);
    if (ph === 'olympics') { const d = CONFIG.olympics.date; return new Date(y, d[0], d[1] + d[2] * (G.olympics ? G.olympics.roundIdx : 0)); }
    return new Date(y, 11, 15);
  }
  const fmtDate = (d, short) => (short ? `${d.getMonth() + 1}월 ${d.getDate()}일` : `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일(${WD[d.getDay()]})`);
  const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /* 시기 이름: 전반기 / MSI / 후반기 / 월드 챔피언십 / 휴식기 */
  function stage(G) {
    const ph = G.phase;
    if (ph === 'olyPre') return '올림픽 개막 전'; if (ph === 'olympics') return '올림픽'; if (ph === 'msi') return 'MSI'; if (ph === 'worlds') return '월드 챔피언십'; if (ph === 'playoff') return '후반기 플레이오프'; if (ph === 'seasonEnd') return '휴식기';
    return G.league.round < L().midRound ? '전반기' : '후반기';
  }

  return { team, name, tag, brainsOf, moodsOf, lgOf, when, fmtDate, isoDate, stage, yearOf, CAL, newSeason, sorted, rankOf, playerMatch, completeRound, intlField, createTour, createLadder, createGroupTour, groupTable, roundName, tourPlayerMatch, tourResolve, tourSimCurrent, tourAdvance, tourSimAll, tourStart, shuffle, fearlessOf, seriesLabel, setFast, isFast, quick, quickResult };
})();


/* ================================================================== */
/* ▼▼ news */
/* ================================================================== */
/* news.js — 뉴스 / 커뮤니티 여론 / 감독 평판 / 선수 폼·멘탈 (league.js 에서 분리. league.js 뒤에 로드) */

/* ============================================================
   News — 롤갤/펨코 톤 커뮤니티 여론 + 감독 평판 + 선수 폼/멘탈
   G.news 최신순 저장 / G.rep = { v:0~100, peak, last }
   선수 pro.form(0~100), pro.mental 에 경기 후 평가가 반영됩니다.
   항목: { id, date, type, scope, headline, body[], comments[], repDelta?, ratings? }
   ============================================================ */
const News = (() => {
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => a.slice().sort(() => Math.random() - 0.5);
  const chance = p => Math.random() < p;
  const { clamp } = Util;
  const hasB = w => { const c = w.charCodeAt(w.length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0) || (c >= 48 && c <= 57 && '013678'.includes(w[w.length - 1])); };
  const fill = (t, v) => t.replace(/\{(\w+)(?::([^}]+))?\}/g, (m, k, j) => {
    const w = String(v[k] != null ? v[k] : ''); if (!j) return w; const [a, b] = j.split('/');
    if (a === '으로') { const c = w.charCodeAt(w.length - 1), jong = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : (c >= 48 && c <= 57 && '036'.includes(w[w.length - 1]) ? 1 : 0); return w + (jong && jong !== 8 ? '으로' : '로'); }
    return w + (hasB(w) ? a : b);
  });
  const F = id => (CONFIG.fighters[id] || {}).name || id;
  const ROLE = { warrior: '전사', mage: '마법', guardian: '수호', assassin: '암살', hunter: '사냥' };
  const roleOf = ids => ids.reduce((o, id) => { const r = (CONFIG.fighters[id] || {}).role || 'warrior'; o[r] = (o[r] || 0) + 1; return o; }, {});
  const rk = (G, id) => League.rankOf(G, id);
  const rec = (G, id) => { const t = League.team(G, id); return t ? `${t.w}승 ${t.d}무 ${t.l}패` : ''; };

  /* ----- 평판 ----- */
  function ensureRep(G) {
    if (!G.rep || typeof G.rep.v !== 'number') G.rep = { v: 50, peak: 50, last: 0 };
    return G.rep;
  }
  function repLabel(v) {
    if (v >= 85) return '리그 전설';
    if (v >= 70) return '인정받는 감독';
    if (v >= 55) return '무난한 평가';
    if (v >= 40) return '미묘한 시선';
    if (v >= 25) return '까이는 중';
    return '매국노 취급';
  }
  function shiftRep(G, delta, why) {
    const r = ensureRep(G);
    const before = r.v;
    r.v = clamp(Math.round(r.v + delta), 0, 100);
    r.peak = Math.max(r.peak || 0, r.v);
    r.last = r.v - before;
    r.why = why || '';
    return r.last;
  }

  /* ----- 선수 폼/멘탈 ----- */
  function ensureProMood(p) {
    if (p.form == null) p.form = 55 + Math.floor(Math.random() * 16);
    if (p.mental == null) p.mental = 70;
    return p;
  }
  function bumpPro(G, id, dForm, dMental) {
    const p = Pros.get(G, id); if (!p) return null;
    ensureProMood(p);
    p.form = clamp(Math.round(p.form + dForm), 0, 100);
    p.mental = clamp(Math.round(p.mental + dMental), 0, 100);
    return p;
  }

  /* ----- 커뮤니티 닉/톤 (롤갤·펨코 감성) ----- */
  const NA = ['롤', '갤', '조이', '노틸', '바드', '텔', '칼바람', '솔랭', '챌', '다이아', '플레', '언랭', '자랭', '듀오', '버스', '버스기사', '버스비', '원툴', '메가', '우주', '코스믹', '네온', '궤도', '성운', '혜성'];
  const NB = ['충', '전사', '유저', '장인', '교육생', '해설', '분석', '관종', '또라이', '뉴비', '고인물', '관측자', '직관러', '팬', '안티', '부캐', '본캐', '망나니', '아저씨', '누나'];
  const nick = v => {
    if (chance(0.2)) return 'ㅇㅇ';
    if (chance(0.12)) return '익명_' + Math.floor(Math.random() * 9000 + 1000);
    if (v && v.team && chance(0.1)) return String(v.team).split(' ').pop().slice(0, 5) + '팬' + (chance(0.5) ? Math.floor(Math.random() * 90 + 10) : '');
    if (v && v.star && chance(0.08)) return v.star + '빠';
    return rnd(NA) + rnd(NB) + (chance(0.4) ? String(Math.floor(Math.random() * 90 + 10)) : '');
  };
  const TONES = { hype: '🔥', salty: '💢', analyst: '🧠', meme: 'ㅋㅋ', rival: '🆚', toxic: '☠️', cope: '🥲', cheer: '📣' };

  /* ============================================================
     상황 연동 — 대회/진출/응원/인터뷰 (v.cup·v.stage·v.star 등을 읽어 문맥에 맞는 반응 생성)
     v 필드: team opp mvp score star star2 cup stage streak big sudden rank who champ
     ============================================================ */
  const needsOk = (t, v) => [...t.matchAll(/\{(\w+)/g)].every(m => v[m[1]] != null && v[m[1]] !== '' && v[m[1]] !== 0);
  const pickT = (list, v) => { const ok = list.filter(t => needsOk(t, v)); return ok.length ? fill(rnd(ok), v).replace(/\s{2,}/g, ' ').trim() : null; };
  const josa = (w, a, b) => w + (hasB(w) ? a : b);
  const stars = G => {
    try {
      const l = ((G.club && G.club.lineup) || []).filter(Boolean).map(id => Pros.get(G, id)).filter(Boolean);
      return l.map(p => p.nick).filter(Boolean);
    } catch (e) { return []; }
  };
  const base = G => { const st = shuf(stars(G)); return { team: G.teamName, star: st[0] || '', star2: st[1] || '' }; };
  const stageOf = M => { try { return M && M.t ? (League.roundName(M.t, M.t.roundIdx) || '') : ''; } catch (e) { return ''; } };

  /* 대회 경기의 성격(조별리그·다전제 진행 중·시리즈 종료·단판)을 v 에 실어, 한 세트·한 경기 결과를 탈락/통과로 오해하지 않게 합니다 */
  const seriesOf = M => {
    const m = M && M.m;
    if (!m || M.kind === 'league' || !(m.bo > 1)) return null;
    const w = m.wins || [0, 0], me = w[M.pIdx] || 0, op = w[1 - M.pIdx] || 0;
    let a = 0, b = 0, behind = false, ahead = false;
    (m.games || []).forEach(g => { if (g.w === M.pIdx) a++; else b++; if (b > a) behind = true; if (a > b) ahead = true; });
    return { bo: m.bo, me, op, need: Math.ceil(m.bo / 2), done: m.winner != null, behind, ahead };
  };
  const matchCtx = (M, won) => {
    if (!M || M.kind === 'league' || !M.t) return {};
    const t = M.t, ri = t.roundIdx;
    if (t.groups && ri < t.gCount) {
      let row = null;
      try { const g = League.groupTable(t).find(x => x.some(r => r.id === 'player')); row = g && g.find(r => r.id === 'player'); } catch (e) {}
      const w = row ? row.w : 0, l = row ? row.l : 0, left = t.gCount - ri - 1;
      return { grp: 1, gw: w, gl: l, grec: `${w}승 ${l}패`, gleft: left, glast: left === 0 ? 1 : 0, gsafe: w >= 2 ? 1 : 0, gdanger: l >= 2 ? 1 : 0 };
    }
    const fn = t.ladder ? !t.ladder.length : (t.rounds[ri] || []).length === 1, sr = seriesOf(M);
    if (!sr) return { single: 1, fn: fn ? 1 : 0 };
    const v = { series: 1, fn: fn ? 1 : 0, bo: sr.bo, need: sr.need, ser: `${sr.me}:${sr.op}`, game: sr.me + sr.op };
    if (!sr.done) Object.assign(v, { mid: 1, tie: sr.me === sr.op ? 1 : 0, lead: sr.me > sr.op ? 1 : 0, trail: sr.me < sr.op ? 1 : 0, mp: sr.me === sr.need - 1 ? 1 : 0, ep: sr.op === sr.need - 1 ? 1 : 0, last: sr.me === sr.need - 1 && sr.op === sr.need - 1 ? 1 : 0, game: sr.me + sr.op + (won == null ? 1 : 0) });
    else Object.assign(v, { fin: 1, rev: won && sr.behind ? 1 : 0, choke: !won && sr.ahead ? 1 : 0, swp: sr.me === 0 || sr.op === 0 ? 1 : 0, deci: sr.me + sr.op === sr.bo ? 1 : 0 });
    return v;
  };
  const perfCtx = (G, res, M) => {
    const tp = sideMvp(res, M, false); if (!tp) return {};
    return { top: nickOf(G, M, tp) || (tp.ch && tp.ch.name) || '', pk: tp.kills || 0, pdl: tp.deliv || 0, phl: Math.round(tp.healed || 0), pdeath: tp.deaths || 0, clean: (tp.deaths || 0) === 0 ? 1 : 0 };
  };
  const achCtx = G => ({ titles: (G.trophies || []).length, rp: ensureRep(G).v, rec: G.streak >= 4 && G.streak === G.bestStreak ? 1 : 0 });

  /* 경기 직후 댓글용 문맥 풀: [조건, 톤, 템플릿들] — 조건이 맞는 것만 후보 */
  const CTX = [
    /* ----- 응원 (cheer) ----- */
    [(v, m) => m === 'win', 'cheer', ['{star} 선수 오늘도 파이팅!! 다음 경기도 부탁해요', '{star}, {star2} 믿고 있었다 ㅠㅠ 응원합니다', '{team} 화이팅 ㅠㅠ 이 기세로 쭉 가자', '{star} 선수 오늘 너무 멋있었어요 사랑합니다', '{team} 팬 된 게 자랑스럽다 다음 경기도 응원 간다']],
    [(v, m) => m === 'lose', 'cheer', ['괜찮아 {star} 선수 고개 들어 ㅠㅠ 응원함', '{team} 힘내라 팬들은 끝까지 간다', '{star2} 선수 다음엔 잘할 거야 파이팅', '졌지만 끝까지 싸워준 거 봤다 {team} 화이팅', '{star} 선수 수고했어요 푹 쉬고 다음 경기 갑시다']],
    [(v, m) => m === 'neutral', 'cheer', ['{team} 오늘 경기 파이팅! {star} 선수 컨디션 좋길', '{star}, {star2} 선수 잘 부탁합니다 응원 중', '오늘은 꼭 이기자 {team} 화이팅']],
    [(v, m) => v.cup && m === 'win', 'cheer', ['{cup}에서도 이겨줘서 고마워요 {star} 선수 파이팅 📣', '{cup} 끝까지 가자 {team} 화이팅!!', '{star} 선수 {cup} 무대에서도 빛난다 응원합니다']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'cheer', ['{cup}까지 올라온 것만으로도 고마웠다 {star} 선수 수고했어요', '{cup} 경험 헛되지 않을 거야 {team} 힘내라 ㅠㅠ', '{stage}까지 보여준 거 자랑스럽다 고개 들어요']],
    [(v, m) => v.cup && m === 'neutral', 'cheer', ['{cup} {stage} 파이팅!! {star} 선수 믿는다', '{team} {cup}에서 한 번 크게 놀아보자 응원합니다']],
    /* ----- 대회 (이긴 경우) ----- */
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'win', 'hype', ['{cup}에서 {team} 이겼다 ㅋㅋㅋ 국제전 가자', '{stage} 돌파 ㅅㅅ {team} 가즈아', '{star} 국제무대 체질인가 ㄷㄷ', '{cup} 이 기세면 우승각인데?', '{cup} 보는 맛 난다 ㄹㅇ']],
    [(v, m) => v.cup && m === 'win', 'analyst', ['{cup:은/는} 정보가 적어서 초반 교전 선점이 중요한데 오늘 잘 풀렸음', '국제전은 밴픽 변칙이 먹히는데 오늘이 그 케이스', '{stage}에서 {opp} 상대로 운영 우세가 확실했음']],
    [(v, m) => v.cup && !v.mid && m === 'win', 'meme', ['{cup} 우승 간다 ㅋㅋ 아님 말고', '해외 팬들 {team} 검색하고 있을 듯 ㅋㅋ', '{opp} 짐 싸는 소리 들린다 ㅋㅋㅋ']],
    [(v, m) => v.cup && m === 'win', 'salty', ['이긴 건 좋은데 {opp:이/가} 약했던 거 아님? 다음이 진짜임', '{stage}에서 이겼다고 들뜨면 바로 털린다']],
    [(v, m) => v.cup && m === 'win', 'cope', ['아직 한 경기 이겼을 뿐. {cup:은/는} 순식간에 끝남', '기대는 하되 들뜨지 말자 {stage}일 뿐이다']],
    [(v, m) => v.cup && m === 'win', 'rival', ['{opp} 팬들 {cup}에서 만나서 더 기분 좋다 ㅋㅋ']],
    /* ----- 대회 (진 경우) ----- */
    [(v, m) => v.cup && m === 'lose', 'salty', ['{cup}까지 와서 이 정도면 국제망신 아니냐', '{stage}에서 이러면 {cup} 진출한 의미가 없음', '{opp}한테 지다니 진짜 아쉽다']],
    [(v, m) => v.cup && m === 'lose', 'toxic', ['{cup}까지 가서 이게 뭐임 진짜', '국제전 와서 한타 이렇게 지는 거 실화냐']],
    [(v, m) => v.cup && m === 'lose', 'analyst', ['국제전 경험 차이가 한타 판단에서 보였음', '{stage}에서의 밴픽 대응이 한 박자 늦었음', '{opp}의 정보 싸움에서 밀린 경기']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'cope', ['{cup} 나간 것만으로도 성장임. 내년에 다시 가자', '경험치 쌓았다고 생각하자 {team} 화이팅', '국제전 첫 경험인데 선전한 거임']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'meme', ['{cup} 탈락 짤 벌써 돈다 ㅋㅋ', '비행기 일찍 타겠네 ㅠㅠ']],
    [(v, m) => v.cup && m === 'lose', 'rival', ['{opp} 팬들 {cup}에서 기고만장하겠네 ㅅㅂ']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'hype', ['{cup} 진출한 것만으로도 대단했다 다음 대회 기대한다']],
    /* ----- 대회 (경기 전/무승부) ----- */
    [(v, m) => v.cup && m === 'neutral', 'hype', ['{cup} {stage} 간다 ㄱㄱ 설레서 잠 못 잠 ㅋㅋ', '{team} 국제무대 기대된다 ㄹㅇ']],
    [(v, m) => v.cup && m === 'neutral', 'analyst', ['{opp} 최근 밴픽 보면 선픽 노릴 듯']],
    [(v, m) => v.cup && m === 'neutral', 'cope', ['이기든 지든 {star} 선수 응원함', '{cup} 즐기고 오자']],
    [(v, m) => v.cup && m === 'neutral', 'meme', ['{cup} 직관 못 가서 집에서 치킨 시킴 ㅋㅋ']],
    [(v, m) => v.cup && m === 'neutral', 'salty', ['{cup} 가서 이상한 픽 꺼내면 진짜 화낸다']],
    /* ----- 다전제 진행 중 (세트 승/패 — 시리즈는 아직 끝나지 않음) ----- */
    [(v, m) => v.mid && m === 'win', 'cheer', ['{game}세트 잡았다!! {star} 선수 잘했어요 다음 세트도 가자 ㅠㅠ', '시리즈 {ser}, 아직 몰라요 {team} 끝까지 응원합니다', '{star2} 선수 {game}세트 활약 멋졌어요 계속 가요']],
    [(v, m) => v.mid && m === 'win', 'hype', ['시리즈 {ser} ㅅㅅ 이 흐름 그대로 가자', '{game}세트 {mvp} 캐리 미쳤다 ㄷㄷ', '{opp} 벌써 흔들리는 거 보이냐 ㅋㅋ']],
    [(v, m) => v.mid && m === 'win', 'analyst', ['{game}세트는 {opp} 밴픽 대응이 한 박자 늦었음', '피어리스라 앞 세트 파이터는 못 씀. 남은 풀에서 누가 더 깊은지가 관건', '세트마다 기조를 바꾸는 쪽이 이기는 시리즈임']],
    [(v, m) => v.mid && m === 'win', 'meme', ['한 세트 먹었다고 벌써 우승 얘기하는 거 아님 ㅋㅋ', '{ser} 박제 ㅋㅋ 역전당하면 지워라']],
    [(v, m) => v.mid && m === 'win', 'salty', ['{ser} 앞섰다고 좋아하다 역스윕 맞는 게 국룰임', '아직 한 세트일 뿐이다 들뜨지 마라']],
    [(v, m) => v.mid && m === 'win', 'cope', ['시리즈는 끝나야 끝난 거다. 한 세트씩 가자']],
    [(v, m) => v.mid && m === 'win', 'rival', ['{opp} 팬들 벌써 조용하다 ㅋㅋ']],
    [(v, m) => v.mid && m === 'win', 'toxic', ['이길 거면 진작 이기지 왜 이렇게 불안하게 하냐']],
    [(v, m) => v.mid && v.mp && m === 'win', 'cheer', ['한 세트만 더!! {star} 선수 파이팅 ㅠㅠ', '매치 포인트다 {team} 끝내자']],
    [(v, m) => v.mid && v.mp && m === 'win', 'hype', ['매치 포인트다 ㄷㄷ 한 세트만 더', '{opp} 감독 표정 관리 안 됨 ㅋㅋ']],
    [(v, m) => v.mid && v.mp && m === 'win', 'analyst', ['매치 포인트 상황에선 {opp}가 몰려서 리스크 픽을 꺼낼 가능성이 큼']],
    [(v, m) => v.mid && v.mp && m === 'win', 'salty', ['리드 믿고 방심하면 바로 잡힌다']],
    [(v, m) => v.mid && v.trail && m === 'win', 'hype', ['벼랑 끝에서 한 세트 만회 ㄷㄷ 이제부터다']],
    [(v, m) => v.mid && m === 'lose', 'cheer', ['{game}세트 졌지만 아직 {ser}예요 {star} 선수 힘내요 ㅠㅠ', '한 세트 내준 거로 포기하기엔 일러요 {team} 화이팅', '{star2} 선수 다음 세트 믿는다']],
    [(v, m) => v.mid && m === 'lose', 'salty', ['{game}세트 내용이 너무 안 좋았음 다음엔 고쳐라', '밴픽 다시 짜야 함 같은 거 또 꺼내면 진짜 화냄']],
    [(v, m) => v.mid && m === 'lose', 'toxic', ['{game}세트 저따위로 하면서 시리즈를 이기겠다고?']],
    [(v, m) => v.mid && m === 'lose', 'analyst', ['{game}세트 패인은 {opp}의 보스 타이밍 선점. 피어리스라 같은 조합은 못 쓰니 새 조합이 필요함', '세트 사이 밴픽 수정이 시리즈를 가를 듯']],
    [(v, m) => v.mid && m === 'lose', 'meme', ['벌써 짐 싸는 거냐 ㅋㅋ 아직 아님', '{ser} 아직 원점 가능 ㅋㅋ']],
    [(v, m) => v.mid && m === 'lose', 'cope', ['시리즈는 길다 한 세트일 뿐']],
    [(v, m) => v.mid && m === 'lose', 'rival', ['{opp} 팬들 신났네 아직 안 끝났다']],
    [(v, m) => v.mid && m === 'lose', 'hype', ['이제부터가 진짜지 ㅋㅋ 반격 간다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'cheer', ['벼랑 끝이지만 {star} 선수 끝까지 믿는다 ㅠㅠ', '한 세트만 이기면 원점이에요 {team} 힘내요']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'hype', ['역스윕 가자 ㄱㄱ 이게 드라마지']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'analyst', ['탈락 위기에서는 리스크 큰 조합이 오히려 답일 수 있음']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'salty', ['여기까지 몰린 건 세트 사이 대응 실패다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'toxic', ['한 세트 남았는데 감독 사퇴각']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'meme', ['탈락 짤 미리 만들어두자 ㅋㅋ 아니 응원합니다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'cope', ['아직 끝난 거 아니다 마지막까지 보자']],
    [(v, m) => v.mid && v.tie && !v.last && m !== 'neutral', 'hype', ['시리즈 원점이다 {ser} 이제부터 승부']],
    [(v, m) => v.mid && v.last, 'cheer', ['최종 세트 {team} 파이팅!! {star} 선수 믿는다', '마지막 세트까지 왔다 끝까지 응원해요 ㅠㅠ']],
    [(v, m) => v.mid && v.last, 'hype', ['최종 세트 심장 터진다 ㄷㄷ', '이게 다전제의 맛이지 ㅋㅋ']],
    [(v, m) => v.mid && v.last, 'analyst', ['최종 세트는 남은 파이터 풀이 좁아 한 번의 판단이 승부를 가름']],
    [(v, m) => v.mid && v.last, 'meme', ['심장약 챙겨라 ㅋㅋ', '최종 세트 보다가 라면 불었다 ㅋㅋ']],
    [(v, m) => v.mid && v.last, 'salty', ['여기까지 끌고 온 책임은 감독에게 있음']],
    [(v, m) => v.mid && v.last, 'cope', ['이긴 쪽이 올라간다 단순하게 가자']],
    [(v, m) => v.mid && m === 'neutral', 'cheer', ['{game}세트 파이팅!! {star} 선수 믿어요', '시리즈 {ser} {team} 끝까지 응원합니다']],
    [(v, m) => v.mid && m === 'neutral', 'analyst', ['{game}세트는 피어리스 영향이 큼. 앞 세트에서 나온 파이터는 못 쓴다', '{opp}이(가) 세트 사이 밴픽을 어떻게 바꿀지가 관건']],
    [(v, m) => v.mid && m === 'neutral', 'hype', ['시리즈 {ser} {game}세트 간다 ㄱㄱ']],
    [(v, m) => v.mid && m === 'neutral', 'meme', ['{game}세트 전에 간식 사러 감 ㅋㅋ']],
    [(v, m) => v.mid && m === 'neutral', 'salty', ['{ser}에서 방심하면 바로 털림']],
    [(v, m) => v.mid && m === 'neutral', 'cope', ['한 세트씩 가자']],
    /* ----- 다전제 종료 (통과 / 탈락) ----- */
    [(v, m) => v.fin && !v.fn && m === 'win', 'cheer', ['{stage} 통과 축하해요 ㅠㅠ {star} 선수 고생했어요', '시리즈 {ser} 승리!! {team} 사랑합니다']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'hype', ['{ser} 시리즈 승 ㅅㅅㅅ 다음 라운드 간다', '{stage} 돌파 ㄷㄷ 이 기세면 우승각']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'analyst', ['시리즈 내내 밴픽 설계가 한 수 위였음', '피어리스 풀 관리에서 앞섰던 게 결정적']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'meme', ['{opp} 짐 싸는 소리 ㅋㅋㅋ']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'salty', ['이겼으니 됐다 근데 다음 상대가 더 세다']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'cope', ['시리즈 이겼다고 끝 아님 다음 라운드 보자']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'rival', ['{opp} 팬들 조용 ㅋㅋ']],
    [(v, m) => v.rev && m === 'win', 'hype', ['역스윕 ㄷㄷㄷ 이게 진짜 드라마다', '한 세트 뒤지다 뒤집었다 미쳤다']],
    [(v, m) => v.rev && m === 'win', 'meme', ['탈락 짤 폐기 ㅋㅋㅋ']],
    [(v, m) => v.rev && m === 'win', 'cheer', ['포기 안 한 {team} 사랑합니다 ㅠㅠ']],
    [(v, m) => v.rev && m === 'win', 'analyst', ['세트 사이 밴픽 조정이 먹혔음 — 상대가 대응 못 함']],
    [(v, m) => v.rev && m === 'win', 'rival', ['{opp} 팬들 멘탈 갈렸겠다']],
    [(v, m) => v.swp && v.fin && m === 'win', 'hype', ['{ser} 완승 ㅋㅋㅋ 학살 아니냐', '{opp} 상대로 스윕이라니 ㄷㄷ']],
    [(v, m) => v.swp && v.fin && m === 'win', 'meme', ['{opp} 감독 퇴근길 짤 각 ㅋㅋ']],
    [(v, m) => v.swp && v.fin && m === 'win', 'analyst', ['한 세트도 안 내준 건 밴 풀 깊이 차이']],
    [(v, m) => v.deci && v.fin && m === 'win', 'hype', ['풀세트 접전 끝 승리 ㅅㅅ 심장 아프다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'cheer', ['시리즈 끝까지 싸워줘서 고마워요 {star} 선수 수고했어요 ㅠㅠ', '{stage}까지 함께해서 행복했어요 {team}']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'salty', ['{ser} 패배… 한 세트라도 더 따놓고 졌어야지']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'analyst', ['시리즈 전체로 보면 밴 풀 깊이 차이가 났음']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'meme', ['{stage} 탈락 짤 나온다 ㅋㅋ']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'cope', ['{stage}까지 온 것만으로도 성장이다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'rival', ['{opp} 올라가네 배 아프다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'toxic', ['{ser}로 지는 거 실화냐']],
    [(v, m) => v.choke && m === 'lose', 'toxic', ['앞서가다 뒤집히는 건 감독 문제임', '리드 날리는 팀은 답 없다']],
    [(v, m) => v.choke && m === 'lose', 'salty', ['이겨놓은 시리즈를 이렇게 날리냐']],
    [(v, m) => v.choke && m === 'lose', 'analyst', ['리드 후 세트에서 조합 변화 없이 읽힌 게 패인']],
    [(v, m) => v.choke && m === 'lose', 'cheer', ['충격적이지만 {star} 선수 잘 싸웠어요 ㅠㅠ']],
    [(v, m) => v.swp && v.fin && m === 'lose', 'cope', ['{ser}은 아쉽지만 상대가 강했다 인정하자']],
    [(v, m) => v.deci && v.fin && m === 'lose', 'cheer', ['풀세트까지 간 거 자랑스러워요 ㅠㅠ']],
    /* ----- 결승 (우승 / 준우승) ----- */
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'win', 'hype', ['{cup} 우승 ㅅㅂ 믿기지 않는다 ㅋㅋㅋ', '결승 승리!! 이게 우승이다']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'win', 'cheer', ['{star} 선수 우승 축하해요 ㅠㅠㅠㅠ 평생 못 잊는다']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'lose', 'cope', ['결승까지 온 것만으로도 감동이다 고개 들어라']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'lose', 'cheer', ['준우승도 대단하다 {star} 선수 고생 많았어요 ㅠㅠ']],
    /* ----- 단판 토너먼트 ----- */
    [(v, m) => v.single && v.cup && m === 'neutral', 'analyst', ['{stage:은/는} 한 판 승부라 밴픽 한 방이 중요함']],
    [(v, m) => v.single && v.cup && m === 'win', 'salty', ['{cup:은/는} 한 판 지면 끝이라 방심하면 안 됨']],
    /* ----- 조별리그 (진출 경쟁) ----- */
    [(v, m) => v.grp && m === 'win', 'cheer', ['{stage} 승리 축하해요 ㅠㅠ 조별리그 {grec} 좋다 {star} 파이팅', '{team} 조별리그 {grec} 이대로 쭉 가요']],
    [(v, m) => v.grp && m === 'win', 'hype', ['조별리그 {grec} ㅅㅅ 토너먼트 가자']],
    [(v, m) => v.grp && m === 'win', 'analyst', ['조 상위 2팀이 올라가는 구조라 {grec}면 순항임']],
    [(v, m) => v.grp && m === 'win', 'meme', ['조별리그 1위 하면 사진 찍자 ㅋㅋ']],
    [(v, m) => v.grp && m === 'win', 'salty', ['조별리그는 몸풀기 본 게임은 토너먼트다']],
    [(v, m) => v.grp && v.gleft && m === 'win', 'cope', ['아직 남은 경기가 많다 방심 금지']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'hype', ['{grec}면 진출 거의 확정 ㄱㄱ']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'analyst', ['{grec}면 남은 경기는 상위 시드 싸움']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'cheer', ['토너먼트 가자 {team} 사랑해요']],
    [(v, m) => v.grp && m === 'lose', 'cheer', ['{stage} 졌지만 아직 조별리그예요 {star} 선수 힘내요 ㅠㅠ', '{team} 아직 안 끝났어요 끝까지 응원합니다']],
    [(v, m) => v.grp && m === 'lose', 'salty', ['조별리그부터 이러면 토너먼트는 볼 것도 없음']],
    [(v, m) => v.grp && m === 'lose', 'toxic', ['조별 {grec}? 진출 못 하면 감독 책임']],
    [(v, m) => v.grp && m === 'lose', 'analyst', ['조 상위 2팀 진출이라 남은 경기에서 만회해야 함']],
    [(v, m) => v.grp && v.gleft && m === 'lose', 'cope', ['아직 안 끝났다 남은 경기에 집중하자']],
    [(v, m) => v.grp && m === 'lose', 'meme', ['조별리그 탈락 짤 준비 중 ㅋㅋ 아니 응원합니다']],
    [(v, m) => v.grp && v.gdanger && m === 'lose', 'cheer', ['진출 빨간불이지만 끝까지 응원합니다 ㅠㅠ']],
    [(v, m) => v.grp && v.gdanger && m === 'lose', 'analyst', ['{grec}면 남은 경기를 다 이겨도 다른 경기 결과를 봐야 함']],
    [(v, m) => v.grp && v.glast && m === 'lose', 'cope', ['마지막 경기까지 졌다… 순위 집계를 보자']],
    [(v, m) => v.grp && m === 'neutral', 'cheer', ['{stage} 파이팅!! {star} 선수 믿는다']],
    [(v, m) => v.grp && m === 'neutral', 'analyst', ['조 상위 2팀이 올라가니 {grec}에서 승점 관리가 중요함']],
    [(v, m) => v.grp && m === 'neutral', 'hype', ['조별리그 {stage} 간다 ㄱㄱ']],
    [(v, m) => v.grp && m === 'neutral', 'meme', ['조별리그 직관 못 가서 치킨 시킴 ㅋㅋ']],
    /* ----- 선수 활약 ----- */
    [(v, m) => v.pk >= 4 && m === 'win', 'hype', ['{top} 처치 {pk}회 ㄷㄷ 킬각 미쳤다', '{top} 오늘 사냥 모드 인정']],
    [(v, m) => v.pk >= 4 && m === 'win', 'cheer', ['{top} 선수 오늘 너무 멋졌어요 ㅠㅠ 처치 {pk}회']],
    [(v, m) => v.pk >= 4 && m === 'win', 'meme', ['{top} 오늘 처치 {pk}회 ㅋㅋ 상대 입장에선 공포 영화']],
    [(v, m) => v.pk >= 4 && m === 'win', 'analyst', ['{top}의 처치 {pk}회가 점수 차의 본질. 교전 선공이 먹혔음']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'hype', ['{top} 코어 {pdl}회 제출 버스 기사 인정 ㅋㅋ']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'analyst', ['{top} 운반 {pdl}회 — 호위 동선이 좋았음']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'cheer', ['운반 호위해준 동료들도 고마워요 {top} 최고']],
    [(v, m) => v.clean && v.pk >= 2 && m === 'win', 'hype', ['{top} 데스 0 ㄷㄷㄷ 무결점']],
    [(v, m) => v.clean && v.pk >= 2 && m === 'win', 'meme', ['{top} 안 죽는 버튼 눌렀냐 ㅋㅋ']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'cheer', ['졌지만 {top} 선수 처치 {pk}회는 인정해요 ㅠㅠ']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'hype', ['{top} 혼자 다 했는데 ㅠㅠ 처치 {pk}회']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'analyst', ['{top} 개인 기량은 좋았는데 팀 단위 연결이 안 됐음']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'cope', ['{top} 활약은 건졌다 팀이 못 받쳐줬을 뿐']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'toxic', ['{mvp} 데스 {bd}회 실화냐 ㅋㅋ']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'salty', ['{mvp} 오늘 {bd}번 죽음 이러면 못 쓴다']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'cope', ['{mvp} 선수 데스는 많았지만 맡은 역할이 그랬음']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'cheer', ['{mvp} 선수 고개 들어요 ㅠㅠ 다음엔 잘할 거예요']],
    /* ----- 이룬 업적 (연승 기록 · 우승 경력 · 평판) ----- */
    [(v, m) => v.rec && m === 'win', 'hype', ['{streak}연승 구단 신기록 ㄷㄷ 역사 쓰는 중', '신기록 행진 {team} 미쳤다']],
    [(v, m) => v.rec && m === 'win', 'cheer', ['신기록 달성 {team} 팬이라 행복해요 ㅠㅠ']],
    [(v, m) => v.rec && m === 'win', 'analyst', ['연승 기록 경신 중이라 상대들이 분석을 강화할 시점']],
    [(v, m) => v.rec && m === 'win', 'meme', ['기록 깰 때마다 치킨 쏜다 ㅋㅋ']],
    [(v, m) => v.titles >= 1 && m === 'win', 'hype', ['우승 {titles}회 팀의 위엄 ㅋㅋ']],
    [(v, m) => v.titles >= 1 && m === 'win', 'analyst', ['우승 경험이 쌓여 큰 경기에서 침착함이 보임']],
    [(v, m) => v.titles >= 1 && v.cup && m === 'win', 'cheer', ['트로피 {titles}개 팀 응원하는 맛 ㅠㅠ']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'cope', ['우승 {titles}회 팀이 한 번 졌다고 흔들리지 않음']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'salty', ['우승 {titles}회 팀이 이래도 되냐']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'cheer', ['우승 팀의 자존심 보여줘요 ㅠㅠ']],
    [(v, m) => v.rp >= 70 && m === 'win', 'cheer', ['평판 {rp}의 감독님답다 믿고 본다']],
    [(v, m) => v.rp >= 70 && m === 'win', 'hype', ['이 감독 평판값 한다 ㅋㅋ']],
    [(v, m) => v.rp < 35 && m === 'lose', 'toxic', ['평판 {rp} 감독이 이러니까']],
    [(v, m) => v.rp < 35 && m === 'lose', 'cope', ['평판은 연승 한 번이면 회복한다']],
    /* ----- 서든데스 / 점수차 / 연승 / 순위 ----- */
    [v => v.sudden, 'meme', ['서든데스 심장 약한 사람은 보지 마라 ㅋㅋ', '마지막 한 점에 손 떨림 ㄷㄷ']],
    [v => v.sudden, 'analyst', ['서든데스까지 가면 운도 실력이다', '정규 시간에 점수 차 못 벌린 게 결국 문제였음']],
    [v => v.sudden, 'cope', ['서든데스 접전이었던 만큼 결과는 승복한다']],
    [(v, m) => v.big >= 6 && m === 'win', 'hype', ['{score}?? 학살 아니냐 ㅋㅋㅋ', '{opp} 감독 퇴근 준비하겠다 ㅋㅋ', '압도적이었다 {mvp} 인정']],
    [(v, m) => v.big >= 6 && m === 'win', 'meme', ['{opp} 팬 채팅창 정지됐겠다 ㅋㅋㅋ']],
    [(v, m) => v.big >= 6 && m === 'lose', 'toxic', ['{score:은/는} 진짜 아닌 듯', '이 정도 점수차면 경질 청원 가야 되는 거 아님?']],
    [(v, m) => v.big >= 6 && m === 'lose', 'cope', ['큰 점수차였지만 한 판일 뿐이다', '오늘은 빨리 잊고 다음에 보자']],
    [(v, m) => v.streak >= 3 && m === 'win', 'hype', ['{streak}연승 ㄷㄷㄷ 이 기세 간다', '{streak}연승이라니 {team} 미쳤다']],
    [(v, m) => v.streak >= 3 && m === 'win', 'analyst', ['{streak}연승 중이라 밴픽이 읽히는 것도 감안해야 함']],
    [(v, m) => v.streak >= 3 && m === 'win', 'salty', ['{streak}연승? 운이 아직 안 끝난 듯 ㅋㅋ']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'win', 'hype', ['{rank}위 굳히기 ㄱㄱ', '상위권 이 기세로 가자']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'win', 'analyst', ['{rank}위면 상위권 경쟁 구도 의식해야 함']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'lose', 'salty', ['{rank}위 팀이 이러면 안 되지']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'lose', 'cope', ['{rank}위는 아직 유지 중이니까 침착하자']],
    [(v, m) => v.rankLow && m === 'lose', 'toxic', ['{rank}위인데 이 팀 진짜 갈 데까지 가나']],
    [(v, m) => v.rankLow && m === 'lose', 'cope', ['{rank}위지만 연승 한 번이면 위로 감']],
    [(v, m) => v.rankLow && m === 'win', 'hype', ['{rank}위 탈출각 보인다 ㄱㄱ']],
    [(v, m) => m === 'win', 'hype', ['{mvp} 오늘 수훈선수 인정 ㅇㅈ', '{star} 오늘 컨디션 좋아 보였음']],
    [(v, m) => m === 'lose', 'salty', ['{star:은/는} 오늘 존재감이 없었는데 왜 계속 쓰냐']]
  ];
  function genCtx(tone, mood, v) {
    const pool = shuf(CTX.filter(e => e[1] === tone && e[0](v, mood)));
    for (const e of pool) { const s = pickT(e[2], v); if (s) return s; }
    return null;
  }

  const { EV, Q, C, FRAG, P, STANCE, BOSSP, SCOREP, HEAD } = NewsData;
  function eventComments(kind, v, n) {
    const pool = shuf((EV[kind] || []).filter(e => needsOk(e[1], v)));
    const ci = pool.findIndex(e => e[0] === 'cheer');
    if (ci > 0) pool.unshift(pool.splice(ci, 1)[0]);
    return pool.slice(0, n).map(([tone, t]) => ({ u: nick(v), tone, t: fill(t, v).replace(/\s{2,}/g, ' ').trim(), like: Math.floor(Math.random() * 60) + (tone === 'cheer' ? 25 : tone === 'toxic' ? 4 : 10) })).sort((a, b) => b.like - a.like);
  }

  function quoteFor(kind, v, su) {
    const pool = (Q[kind] || []).slice();
    const add = (k, w) => (Q[k] || []).forEach(x => { for (let i = 0; i < w; i++) pool.push(x); });
    if (kind === 'win' && su) {
      if (su.kills >= 3) add('winKill', 2);
      if ((su.deliv || 0) >= 2) add('winDeliv', 2);
      if (su.healed > su.dmg) add('winHeal', 2);
    }
    if (v.cup) add(kind + (v.mid ? 'Mid' : v.grp ? 'Grp' : 'Cup'), 3);
    if (v.fin) { add(kind + 'Fin', 3); if (kind === 'win' && v.rev) add('winRev', 4); if (kind === 'win' && v.swp) add('winSweep', 3); if (kind === 'lose' && v.choke) add('loseChoke', 4); }
    if (v.sudden) add(kind + 'Sud', 3);
    if (kind === 'win' && v.streak >= 3) add('winStreak', 2);
    const ok = pool.filter(x => needsOk(x[0] + x[1], v));
    const pick = rnd(ok.length ? ok : Q[kind]);
    return [fill(pick[0], v).replace(/\s{2,}/g, ' '), fill(pick[1], v).replace(/\s{2,}/g, ' ')];
  }


  function genComment(tone, mood, v) {
    const team = v.team || '우리 팀', opp = v.opp || '상대', mvp = v.mvp || '에이스', score = v.score || '';
    const e = () => rnd(FRAG.end);
    const pick2 = (a, b) => chance(0.5) ? rnd(a) : rnd(b);
    let s = '';
    if (tone === 'hype') {
      if (mood === 'win') s = chance(0.5)
        ? `${rnd(FRAG.hypeLead)} ${team} ${rnd(FRAG.teamWin)} ${e()}`
        : `${mvp} ${rnd(FRAG.playerGood)} ${e()}`;
      else if (mood === 'lose') s = `${team} 졌지만 ${mvp} ${rnd(['돈값함', '잘했다', '고생했다', '수고했다', '존재감은 있었음'])} ${e()}`;
      else s = `${team} 오늘 경기 기대된다 ${e()}`;
    } else if (tone === 'salty' || tone === 'toxic') {
      if (mood === 'lose') s = chance(0.45)
        ? `${rnd(FRAG.toxicLead)} ${team} ${rnd(FRAG.teamLose)} ${e()}`
        : chance(0.5) ? `${mvp} ${rnd(FRAG.playerBad)} ${e()}` : `${rnd(FRAG.coachBad)} ${e()}`;
      else if (mood === 'win') s = `이겼는데 ${rnd(['내용 더러움', '운빨이었음', '자만 금물'])} ${e()}`;
      else s = `${team} ${rnd(['불안한데', '또 구릴 듯', '기대 안 함'])} ${e()}`;
    } else if (tone === 'analyst') {
      if (mood === 'win') s = `${rnd(FRAG.analystWin)}.${score ? ' 스코어 ' + score + '.' : ''}`;
      else if (mood === 'lose') s = `${rnd(FRAG.analystLose)}.`;
      else s = `${rnd(['핵심은 코어 주변 싸움', '밴픽 이점이 관건', '제출 지점 두 곳 싸움 예상'])}.`;
    } else if (tone === 'meme') {
      if (mood === 'win') s = chance(0.5) ? `${mvp} 오늘 롤 잘하네? ${e()}` : `버스 타니까 편하다 ${e()}`;
      else if (mood === 'lose') s = chance(0.5) ? `감독님 롤 해본 적 있으심? ${e()}` : `${mvp} 버스비 환불각 ${e()}`;
      else s = `${rnd(['밴픽 보고 웃고 갑니다', '직관 갈까 말까', '오늘도 한 방 있냐'])} ${e()}`;
    } else if (tone === 'rival') {
      if (mood === 'win') s = `${opp} ${rnd(FRAG.rivalWin)} ${e()}`;
      else if (mood === 'lose') s = `${opp} ${rnd(FRAG.rivalLose)} ${e()}`;
      else s = `${opp}전이면 무조건 이겨야지 ${e()}`;
    } else if (tone === 'cope') {
      s = `${rnd(FRAG.cope)} ${e()}`;
    } else if (tone === 'cheer') {
      s = genCtx('cheer', mood, v) || `${team} 화이팅 ${e()}`;
    } else {
      s = mood === 'win' ? `${team} ${rnd(FRAG.teamWin)} ${e()}` : `${team} ${rnd(FRAG.teamLose)} ${e()}`;
    }
    // 템플릿 풀과 30% 섞어 더 다양하게
    if (chance(0.3) && C[tone] && C[tone][mood] && C[tone][mood].length) {
      const templ = rnd(C[tone][mood]);
      if ([...templ.matchAll(/\{(\w+)/g)].every(m => v[m[1]] != null && v[m[1]] !== '')) s = fill(templ, v);
    }
    return s;
  }
  function comments(mood, v, n, tones) {
    const ts = tones || (mood === 'win'
      ? ['hype', 'cheer', 'hype', 'meme', 'analyst', 'rival', 'salty', 'cheer', 'toxic']
      : mood === 'lose'
        ? ['salty', 'toxic', 'cheer', 'meme', 'analyst', 'cope', 'cheer', 'rival', 'hype']
        : ['analyst', 'cheer', 'meme', 'hype', 'salty', 'rival', 'cope']);
    const out = [], used = new Set();
    for (let i = 0; i < n; i++) {
      const tone = ts[i % ts.length];
      let text = '', guard = 0;
      do {
        const cx = (tone === 'cheer' || chance(0.5)) ? genCtx(tone, mood, v) : null;   // 상황(대회·연승·순위 등)에 맞는 문장 우선
        text = cx || genComment(tone, mood, v);
        guard++;
      } while (used.has(text) && guard < 10);
      used.add(text);
      out.push({
        u: nick(v),
        tone,
        t: text,
        like: Math.floor(Math.random() * (mood === 'win' && (tone === 'hype' || tone === 'meme' || tone === 'cheer') ? 80 : 40) + (tone === 'toxic' ? 5 : tone === 'cheer' ? 18 : 10))
      });
    }
    return out.sort((a, b) => b.like - a.like);
  }

  function push(G, it) {
    G.news = G.news || [];
    it.id = it.id || ('n' + Date.now().toString(36) + Math.floor(Math.random() * 1000));
    if (it.dupKey && G.news.some(n => n.dupKey === it.dupKey)) return null;
    G.news.unshift(it); if (G.news.length > 160) G.news.length = 160;
    return it;
  }
  const mk = (G, date, type, scope, headline, body, cm, extra) =>
    push(G, { date: League.isoDate(date), type, scope, headline, body: (body || []).filter(Boolean), comments: cm || [], ...(extra || {}) });

  /* 내 팀 유닛 중 피해+치유가 가장 큰(bad면 가장 작은) 유닛 — res.units 기준 */
  const sideMvp = (res, M, bad) => {
    if (!res || res.fast) return null;                       // 건너뛰기(빠른 결과)는 유닛별 기록이 없음
    const us = (res.units || []).filter(u => u.team === M.pIdx); if (!us.length) return null;
    return us.reduce((a, u) => ((bad ? u.dmg + u.healed < a.dmg + a.healed : u.dmg + u.healed > a.dmg + a.healed) ? u : a));
  };

  /* ----- 경기 후 선수 평가 + 폼/멘탈 ----- */
  function rateLineup(G, info) {
    const { won, draw, res, M } = info;
    const line = (G.club && G.club.lineup) ? G.club.lineup.filter(Boolean) : [];
    if (!line.length) return { lines: [], ratings: [] };
    const bs = sideMvp(res, M, false), mvpId = bs ? bs.ch.id : (res && res.mvpFighter);      // 내 팀 기준 최다 기여 파이터
    const ratings = [];
    const lines = [];
    line.forEach((pid, i) => {
      const p = Pros.get(G, pid); if (!p) return;
      ensureProMood(p);
      // 기본 변동
      let dF = draw ? rnd([-2, 0, 1]) : won ? rnd([2, 4, 6, 8]) : rnd([-8, -6, -4, -2]);
      let dM = draw ? rnd([-1, 0, 1]) : won ? rnd([1, 2, 3]) : rnd([-5, -3, -2, -1]);
      let tag = '무난';
      // MVP 추정: 매치 파이터 매핑 불명확하면 슬롯0/랜덤 가산
      const isHero = (mvpId && p.favs && p.favs.includes(mvpId)) || (won && i === 0 && chance(0.45)) || chance(0.15);
      const isGoat = !won && !draw && (i === 0 ? chance(0.35) : chance(0.25));
      if (isHero && (won || draw)) {
        dF += rnd([4, 6, 8]); dM += rnd([2, 3, 4]); tag = '캐리';
      } else if (isGoat) {
        dF -= rnd([4, 6, 9]); dM -= rnd([3, 5, 7]); tag = '비난';
      } else if (won) tag = chance(0.3) ? '준수' : '무난';
      else if (!draw) tag = chance(0.35) ? '아쉬움' : '부진';

      // 트러블/슬랙 성향이면 멘탈 출렁
      if (p.trouble > 55 && !won) dM -= 2;
      if (p.slack > 55 && won) dF -= 1;
      if (p.mental < 40 && !won) dF -= 2;

      const before = { form: p.form, mental: p.mental };
      bumpPro(G, pid, dF, dM);
      const row = { id: pid, nick: p.nick, tag, dForm: p.form - before.form, dMental: p.mental - before.mental, form: p.form, mental: p.mental };
      ratings.push(row);

      if (tag === '캐리') lines.push(rnd([
        `▶ ${p.nick}: 오늘 경기 완전 캐리. 커뮤니티에서도 "버스 기사" 소리 나옴. 폼 ${before.form}→${p.form}`,
        `▶ ${p.nick}: 한타마다 존재감. 팬들 사이 재평가 중. 멘탈 ${before.mental}→${p.mental}`
      ]));
      else if (tag === '비난') lines.push(rnd([
        `▶ ${p.nick}: 오늘 욕 많이 먹음. "왜 기용하냐" 댓글 폭주. 폼 ${before.form}→${p.form}`,
        `▶ ${p.nick}: 결정적 실수 도마. 본인도 표정 안 좋았음. 멘탈 ${before.mental}→${p.mental}`
      ]));
      else if (tag === '부진') lines.push(`▶ ${p.nick}: 존재감 부족. 다음 경기 출전 여부 의견 갈림. 폼 ${before.form}→${p.form}`);
      else if (tag === '준수') lines.push(`▶ ${p.nick}: 실수 없이 역할 수행. 무난한 고평가. 폼 ${before.form}→${p.form}`);
      else lines.push(`▶ ${p.nick}: 평범. 큰 말은 없음. 폼 ${p.form} / 멘탈 ${p.mental}`);
    });
    return { lines, ratings };
  }

  function applyMatchRep(G, info) {
    const { won, draw, res, M } = info;
    const streak = G.streak || 0;
    let d = 0, why = '';
    if (draw) { d = chance(0.5) ? 0 : -1; why = '무승부'; }
    else if (won) {
      d = 5 + (streak >= 3 ? 2 : 0) + (streak >= 5 ? 2 : 0);
      if (M && M.kind === 'playoff') d += 3;
      if (M && (M.kind === 'msi' || M.kind === 'worlds')) d += 4;
      why = streak >= 3 ? `${streak}연승 중 승리` : '승리';
    } else {
      d = -2;
      if (M && M.kind === 'playoff') d -= 1;
      if (M && (M.kind === 'msi' || M.kind === 'worlds')) d -= 2;
      why = '패배';
    }
    // 여론은 평판이 낮을수록 패배에 더 가혹, 높을수록 승리에 가산
    const r = ensureRep(G);
    if (won && r.v < 50) d += 1;          // 평판이 낮을수록 승리 시 회복이 빠름
    if (won && r.v > 70) d += 1;
    return shiftRep(G, d, why);
  }

  /* ----- 경기 전 ----- */
  function preview(G, M, date) {
    const me = G.teamName, opp = M.teams[1 - M.pIdx].name, oid = M.teams[1 - M.pIdx].id, label = M.label;
    const my = rk(G, 'player'), orank = rk(G, oid), st = G.streak, fav = (League.team(G, oid).fav || []).slice(0, 2).map(F);
    const rep = ensureRep(G);
    const v = { team: me, opp, label, streak: st, mvp: '에이스', score: '' };
    Object.assign(v, base(G), { cup: M.kind !== 'league' && M.t ? M.t.name : '', stage: stageOf(M) }, matchCtx(M, null));
    let head;
    if (st >= 3) head = rnd(['{streak}연승 {team}, 오늘도 이기면 여론 폭발각', '연승 중인데 {opp} 만나면 긴장된다는데 ㄱㄱ?', '{team} 상승세 vs {opp} — 커뮤니티 시선 집중']);
    else if (rep.v < 35) head = rnd(['여론 최악인 {team}, {opp}전에서 반등할까', '감독 까는 중인데 오늘 지면 진짜 끝임']);
    else if (orank && my && orank < my) head = rnd(['상위권 {opp} 상대로 반란 가능하냐', '{label}: 도전자 {team} 인식전']);
    else head = rnd(['{team} vs {opp} 프리뷰 — 코어 수집 싸움 예상', '오늘 {label}, 커뮤니티 반응은 미지근']);
    if (M.kind !== 'league') {
      const ch = ['{cup} {stage}: {team} vs {opp} — 팬들 응원 열기', '{team}, {cup} {stage} 돌입 — {opp} 상대 커뮤니티 기대 반 걱정 반'];
      if (v.star) ch.push('{cup} {stage} 프리뷰: {star} 선수 활약에 시선');
      if (v.series) ch.push('{cup} {stage} {game}세트: {team} vs {opp} — 시리즈 {ser}');
      if (v.grp) ch.push('{cup} {stage}: {team} vs {opp} — 조별리그 {grec}');
      head = rnd(ch);
    }
    const body = [
      fill('오늘 {team:과/와} {opp}의 {label}. 코어 수집전 메타에서 운영 한 끗이 갈린다.', v),
      my ? fill('{team} 현재 {r}위({rec}). 감독 평판 {rep}({lab}).', { team: me, r: my, rec: rec(G, 'player'), rep: rep.v, lab: repLabel(rep.v) }) : '',
      orank ? `${opp}${hasB(opp) ? '은' : '는'} ${orank}위(${rec(G, oid)}).` : '',
      fav.length ? `상대 최근 픽 경향: ${fav.join('·')}. 밴 우선순위로 꼽힌다.` : '',
      st >= 2 ? `${st}연승 중이라 팬층은 들뜬 분위기.` : (st === 0 && G.totals && G.totals.games ? '직전 패배 때문에 커뮤니티 칼침 예고.' : '개막 분위기. 기대 반 걱정 반.'),
      v.series ? fill('{cup} {stage}는 {bo}전제(먼저 {need}승). 피어리스라 앞 세트에서 나온 파이터는 다시 쓸 수 없다. 현재 시리즈 {ser}.', v) : '',
      v.grp ? fill('조별리그는 조 상위 2팀이 토너먼트에 오른다. 현재 {grec}.', v) : ''
    ];
    return mk(G, date, 'preview', M.kind === 'league' ? 'me' : 'intl', fill(head, v).replace(/\s{2,}/g, ' '), body, comments('neutral', v, 6), { dupKey: 'pv' + M.label + opp + League.isoDate(date) });
  }

  /* ----- 밴픽 후 ----- */
  function draft(G, M, date) {
    const me = G.teamName, oi = M.teams[1 - M.pIdx].name, mine = M.picks[M.pIdx], theirs = M.picks[1 - M.pIdx];
    const rc = roleOf(mine), top = Object.keys(rc).sort((a, b) => rc[b] - rc[a])[0];
    const comp = rc[top] >= 2 ? `${ROLE[top] || top} 편중 조합` : '밸런스 조합';
    const bans = [...(M.bans[0] || []), ...(M.bans[1] || [])].map(F);
    const v = { ...base(G), team: me, opp: oi, mvp: F(mine[0]), score: '', cup: M.kind !== 'league' && M.t ? M.t.name : '', stage: stageOf(M) };
    const head = rnd([
      `밴픽 분석: ${me} ${comp} 꺼냄`,
      `${mine.map(F).join('·')} 픽 — 커뮤니티 반응 분분`,
      bans.length ? `${bans[0]} 밴 이후 판 읽기` : `밴픽 종료, ${me} 선택 공개`
    ]);
    const body = [
      `${me} 픽: ${mine.map(F).join(', ')}. ${comp}으로 보는 쪽과 "또 저거?" 하는 쪽이 갈림.`,
      `${oi} 픽: ${theirs.map(F).join(', ')}.`,
      bans.length ? `밴 카드: ${bans.join(', ')}.` : '',
      chance(0.5) ? rnd(['선픽 이점을 살렸다는 평.', '후픽 운영으로 맞춰 간다는 해석.', '조합 시너지 미지수라는 분석 댓글 다수.']) : ''
    ];
    return mk(G, date, 'draft', 'me', head, body, comments('neutral', v, 6, ['analyst', 'cheer', 'meme', 'salty', 'hype', 'toxic']), { dupKey: 'dr' + M.label + League.isoDate(date) });
  }

  /* 대회 결과 헤드라인 — 조별리그 / 다전제 도중 / 시리즈 종료 / 결승 / 단판 토너먼트를 구분 */
  function cupHead(v, won) {
    const L = [], add = (...a) => L.push(...a);
    if (v.grp) {
      if (won) {
        add('{team}, {cup} {stage} 승리 — 조별리그 {grec}', '{cup} {stage}: {team}, {opp} 꺾고 조별리그 {grec}', '{team} {stage} 승! {mvp} 활약에 팬들 환호 — 조별리그 {grec}');
        if (v.gsafe) add('{team}, {cup} 조별리그 {grec} — 토너먼트 진출 청신호', '{stage} 승리로 {team} 진출 유력 — 조별리그 {grec}');
        if (v.glast) add('{team}, {cup} 조별리그 마지막 경기 승리 — 조 순위 집계만 남았다');
      } else {
        add('{team}, {cup} {stage}에서 {opp}에 패배 — 조별리그 {grec}, 아직 끝은 아니다', '{opp}에 덜미 잡힌 {team} — {cup} 조별리그 {grec}', '{cup} {stage} 패배… {team}, 남은 경기에서 만회할까');
        if (v.gdanger) add('{team}, {cup} 조별리그 {grec} — 진출 빨간불', '{stage} 패배로 {team} 진출 경쟁 위기 — {grec}');
        if (v.glast) add('{team}, {cup} 조별리그 마지막 경기 패배 — 진출은 조 순위 집계에 달렸다');
      }
    } else if (v.mid) {
      if (won) {
        add('{team}, {cup} {stage} {game}세트 승리 — 시리즈 {ser}', '{cup} {stage} {game}세트는 {team}의 몫 — {mvp} 활약');
        if (v.mp) add('{team}, {stage} 시리즈 승리까지 단 한 세트 — {ser}', '매치 포인트! {team}, {stage}에서 {ser}로 앞서다');
        if (v.last) add('{team}, {cup} {stage} 승부는 최종 세트로 — {ser}');
        else if (v.trail) add('{team}, {stage} 벼랑 끝에서 한 세트 만회 — {ser}');
        else if (v.tie) add('{cup} {stage} 시리즈 균형 — {ser}');
      } else {
        add('{team}, {cup} {stage} {game}세트 내줬다 — 시리즈 {ser}', '{opp}에 {game}세트 패배, 아직 시리즈는 끝나지 않았다 ({ser})');
        if (v.last) add('{team}, {stage} 시리즈 {ser} — 최종 세트 승부로 간다');
        else if (v.ep) add('{team}, {stage} 탈락 위기 — 한 세트만 더 내주면 끝 ({ser})', '벼랑 끝에 몰린 {team}… {stage} 시리즈 {ser}');
        else if (v.lead) add('{team}, {stage} {game}세트 패배 — 그래도 시리즈 {ser} 리드');
        else if (v.tie) add('{team}, {stage} 시리즈 원점 — {ser}');
      }
    } else if (v.fn) {
      if (won) {
        add('{team}, {cup} 결승에서 {opp} 꺾고 우승 확정!', '{cup} 정상에 선 {team} — 결승 {opp}전 승리');
        if (v.series) add('{team}, {cup} 결승 시리즈 {ser}로 우승');
      } else {
        add('{team}, {cup} 결승에서 {opp}에 패배 — 준우승', '{cup} 결승 문턱서 {opp}에 무릎 — {team} 준우승');
        if (v.series) add('{team}, {cup} 결승 시리즈 {ser}로 아쉬운 준우승');
      }
    } else if (v.fin) {
      if (won) {
        add('{team}, {cup} {stage} 시리즈 승리 ({ser}) — 다음 라운드 진출!', '{cup} {stage} 통과! {team}, {opp} 꺾고 {ser}');
        if (v.rev) add('{team}, {stage} 역전 시리즈! {ser}로 {opp} 잡았다', '벼랑 끝에서 살아났다 — {team}, {stage} 역스윕');
        if (v.swp) add('{team}, {stage} {ser} 완승 — {opp} 상대로 스윕');
        if (v.deci) add('{team}, {stage} 풀세트 접전 끝에 승리 ({ser})');
      } else {
        add('{team}, {cup} {stage}에서 {opp}에 시리즈 패배 ({ser}) — 여정 마감', '{cup} {stage} 탈락… {team}, {opp}에 {ser} 패배');
        if (v.choke) add('{team}, {stage} 리드를 지키지 못했다 — {ser} 역스윕 허용');
        if (v.swp) add('{team}, {stage}에서 {opp}에 {ser} 완패');
        if (v.deci) add('{team}, {stage} 풀세트 접전 끝 석패 ({ser})');
      }
    } else if (won) {
      add('{team}, {cup} {stage} 승리 — {opp} 꺾고 다음 라운드', '{cup} {stage} 돌파! {team}, {mvp} 활약으로 {opp} 제압', '{team} {cup} {stage} 통과 — 팬들 "다음도 가자!"');
    } else {
      add('{team}, {cup} {stage}에서 {opp}에 패배 — 여정 마감', '{cup} {stage} 탈락… {team}, {opp}에 덜미', '{opp}에 무릎 꿇은 {team} — {cup} 탈락 후폭풍');
    }
    return pickT(L, v);
  }
  /* 대회 결과 본문 한 줄 */
  function cupBody(v, won) {
    const jb = josa(v.team, '은', '는'), st = v.stage || '이번 경기', sg = josa(st, '을', '를');
    if (v.grp) return won
      ? `${v.cup} ${st}에서 승리해 조별리그 ${v.grec}이 됐다. ${v.gsafe ? '토너먼트 진출이 유력해졌다.' : v.glast ? '조 순위가 집계되면 진출 여부가 갈린다.' : `남은 ${v.gleft}경기에서 진출 경쟁이 이어진다.`}`
      : `${v.cup} ${st}에서 패해 조별리그 ${v.grec}이 됐다. ${v.gdanger ? '조 상위 2팀이 올라가는 구조라 진출 경쟁에 빨간불이 켜졌다.' : v.glast ? '조 순위 집계 결과를 지켜봐야 한다.' : '아직 남은 경기가 있어 진출 가능성은 열려 있다.'}`;
    if (v.mid) return won
      ? `${v.cup} ${st} ${v.game}세트를 가져갔다. 시리즈 스코어 ${v.ser}.${v.last ? ' 승부는 최종 세트로 향한다.' : v.mp ? ' 시리즈 승리까지 한 세트만 남았다.' : ' 아직 시리즈는 진행 중이다.'}`
      : `${v.cup} ${st} ${v.game}세트를 내줬다. 시리즈 스코어 ${v.ser}.${v.last ? ' 승부는 최종 세트로 향한다.' : v.ep ? ' 한 세트만 더 내주면 탈락이다.' : ' 아직 시리즈는 끝나지 않았다.'}`;
    if (v.fn) return won
      ? `${v.cup} 결승을 마무리했다${v.ser ? ` (시리즈 ${v.ser})` : ''}. ${jb} 정상에 올랐다.`
      : `${v.cup} 결승에서 ${v.opp}에 졌다${v.ser ? ` (시리즈 ${v.ser})` : ''}. ${jb} 준우승으로 대회를 마쳤다.`;
    if (v.fin) return won
      ? `${v.cup} ${sg} ${v.ser}로 통과해 다음 라운드에 올랐다.${v.rev ? ' 한 세트 뒤진 상황을 뒤집은 역전 시리즈였다.' : v.swp ? ' 한 세트도 내주지 않은 완승이었다.' : v.deci ? ' 최종 세트까지 가는 접전이었다.' : ''}`
      : `${v.cup} 여정은 ${st}에서 막을 내렸다 (시리즈 ${v.ser}).${v.choke ? ' 앞서가던 시리즈가 뒤집힌 점이 뼈아프다.' : v.deci ? ' 최종 세트까지 가는 접전이었지만 한 끗이 모자랐다.' : ''}`;
    return won
      ? `${v.cup} ${sg} 통과했다. 팬 커뮤니티에는 응원 글이 이어졌다.`
      : `${v.cup} 여정은 ${st}에서 막을 내렸다.`;
  }

  /* ----- 경기 결과 ----- */
  function result(G, info, date) {
    const { won, draw, res, M } = info;
    const me = G.teamName, opp = M.teams[1 - M.pIdx].name;
    const score = res && res.score ? `${res.score[M.pIdx]}:${res.score[1 - M.pIdx]}` : (res && res.scoreText) || (won ? '승' : draw ? '무' : '패');      // 내 팀 점수가 앞
    const su = sideMvp(res, M, !won && !draw);                  // 승/무: 내 팀 최다 기여 · 패배: 내 팀 최저 기여(기사에서 지적 대상)
    const mvp = su ? (nickOf(G, M, su) || su.ch.name) : ((res && res.mvpName) || (res && res.mvpFighter ? F(res.mvpFighter) : '에이스'));
    const v = { team: me, opp, mvp, score };
    const cupK = M.kind !== 'league';
    Object.assign(v, base(G), { cup: cupK && M.t ? M.t.name : '', stage: stageOf(M), streak: G.streak || 0, big: res && res.score ? Math.abs(res.score[0] - res.score[1]) : 0, sudden: !!(res && res.sudden) });
    if (!cupK) { v.rank = rk(G, 'player'); try { v.rankLow = v.rank >= Math.ceil(League.sorted(G).length * 0.7); } catch (e) {} }
    if (cupK) Object.assign(v, matchCtx(M, won), perfCtx(G, res, M), { bd: (!won && !draw && su) ? (su.deaths || 0) : 0 });
    Object.assign(v, achCtx(G));
    const mood = draw ? 'neutral' : won ? 'win' : 'lose';
    const repDelta = applyMatchRep(G, info);
    const rep = ensureRep(G);
    const rated = rateLineup(G, info);
    /* 경기 결과로 폼/멘탈이 변동된 뒤, 높은 확률로 기본값(55/70)으로 복구. 복구 안 되면 다음 경기 AI에 영향. 내 선수단 전체에만 적용(시설 기본값) */
    if (G.club && G.club.roster) {
      G.club.roster.forEach(pid => {
        const p = Pros.get(G, pid); if (!p) return;
        ensureProMood(p);
        if (Math.random() < 0.75) {          // 약 75% 확률로 원상복구 (기본값은 구장 시설 레벨만큼 상승)
          const bs = Facility.base(G);
          p.form = bs.form;
          p.mental = bs.mental; p.fxb = 1;
        }
      });
    }

    let head;
    if (draw) head = rnd([`{team} vs {opp}, 무승부 — 여론도 애매`, `점수 나눠 가짐 {score}. 양쪽 팬 조용`]);
    else if (won) head = rnd([
      `{team}, {opp} 잡고 승리 ㅅㅅ — {score}`,
      `{mvp} 캐리로 {team} 승! 커뮤니티 분위기 좋음`,
      G.streak >= 3 ? `{team} {streak}연승 질주 ㅋㅋㅋ`.replace('{streak}', G.streak) : `{team} 승리. 감독 평판 ${rep.v}로 ${repDelta >= 0 ? '상승' : '하락'}`
    ]);
    else head = rnd([
      `{team}, {opp}에 패배… 여론 싸늘`,
      `또 짐 ㅋㅋ {score} — 감독 무능 논란`,
      `{opp}에 덜미. 선수 개개인 평가 갈림`
    ]);
    if (cupK && !draw && (v.grp || v.series || chance(0.75))) head = cupHead(v, won) || head;

    const body = [
      fill(draw ? '{team:과/와} {opp:이/가} {score}로 비겼다.' : won ? '{team:은/는} {opp}를 꺾고 승리했다. 스코어 {score}.' : '{team:은/는} {opp}에 패했다. 스코어 {score}.', v),
      won ? fill('{mvp} 활약이 돋보였다는 반응이 많다.' , v) : (!draw ? fill('패인으로 {mvp} 쪽 동선/교전 선택이 도마에 올랐다.', v) : '결정타가 없던 경기라는 평.'),
      `감독 평판 ${rep.v} (${repLabel(rep.v)}) · 변동 ${repDelta >= 0 ? '+' : ''}${repDelta} — ${rep.why || ''}`,
      '【선수 평가】',
      ...rated.lines
    ];

    if (cupK && !draw) body.splice(1, 0, cupBody(v, won));
    const tones = mood === 'win'
      ? ['hype', 'cheer', 'meme', 'analyst', 'rival', 'salty', 'cheer', 'cope', 'toxic', 'hype']
      : mood === 'lose'
        ? ['salty', 'toxic', 'cheer', 'meme', 'analyst', 'cope', 'cheer', 'rival', 'hype', 'toxic']
        : ['analyst', 'cheer', 'meme', 'cope', 'salty', 'hype'];

    matchExtras(G, info, date, v, rated);                           // 인터뷰·논란·상대 반응·연승 기록 등 부가 소식 (결과 기사보다 먼저 쌓아 결과가 위에 보이게)
    return mk(G, date, 'result', M.kind === 'league' ? 'me' : 'intl', fill(head, v).replace(/\s{2,}/g, ' '), body, comments(mood, v, 10, tones), {
      hot: !draw,
      repDelta,
      ratings: rated.ratings,
      dupKey: 'rs' + M.label + opp + League.isoDate(date)
    });
  }

  /* ----- 경기 후 전투 분석 칼럼 (res.rec 기반 · 내 경기 전용) ----- */
  const AN = () => CONFIG.news.analysis;
  const tps = () => 1000 / CONFIG.battle.tickMs;
  const fmtT = t => { const s = Math.round(t / tps()); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  const S = (pool, v) => fill(rnd(pool), v).replace(/\s{2,}/g, ' ').trim();
  const num = n => Math.round(n).toLocaleString();
  const HOW = { deliver: '코어 제출' };
  const bossName = b => (CONFIG.bossDefs && CONFIG.bossDefs[b.def] && CONFIG.bossDefs[b.def].name) || (b.kind === 'mid' ? '중앙 보스' : '후반 보스');
  const optName = (list, c, id) => { const k = list.find(x => x.id === c), o = k && k.options.find(x => x.id === id); return o ? o.name : id; };
  const tacVal = (list, raw, c) => { const k = list.find(x => x.id === c), v = raw && raw[c]; return v && k && k.options.some(o => o.id === v[0]) ? v[0] : (k ? k.neutral : ''); };

  function nickOf(G, M, u) {
    if (u.nick) return u.nick;
    if (u.team !== M.pIdx) return '';
    const line = (G.club && G.club.lineup ? G.club.lineup : []).filter(Boolean), p = line[u.slot] && Pros.get(G, line[u.slot]);
    return (p && p.nick) || '';
  }
  const whoOf = (G, M, u) => { const nk = nickOf(G, M, u); return { who: nk || u.ch.name, chv: nk ? fill('{c:으로/로}', { c: u.ch.name }) : '', nick: nk, ch: u.ch.name }; };


  function wantAnalysis(res, M) {
    const A = AN(); if (!A || A.mode === 'off') return false;
    if (A.mode === 'all') return true;
    if (M.kind !== 'league' || res.sudden || Math.abs(res.score[0] - res.score[1]) >= A.bigDiff) return true;
    return A.mode === 'chance' && chance(A.chance);
  }

  function digest(G, info) {
    const { res, M } = info, R = res.rec, my = M.pIdx, op = 1 - my, A = AN();
    const us = res.units, mine = us.filter(u => u.team === my), theirs = us.filter(u => u.team === op), byId = {};
    us.forEach(u => { byId[u.id] = u; });
    const sum = (l, k) => l.reduce((s, u) => s + (u[k] || 0), 0), con = u => Battle.mvpScore(u);
    const lead = [0, 0], s = [0, 0];
    R.pts.forEach(e => { s[e.team] += e.pts; const d = s[0] - s[1]; lead[0] = Math.max(lead[0], d); lead[1] = Math.max(lead[1], -d); });
    let fight = null; const ks = R.kills, W = Math.round(A.fightSec * tps());
    for (let i = 0; i < ks.length; i++) {
      let j = i; while (j + 1 < ks.length && ks[j + 1].t - ks[i].t <= W) j++;
      const n = j - i + 1; if (n < A.fightMin) continue;
      const c = [0, 0]; for (let q = i; q <= j; q++) if (ks[q].kt === 0 || ks[q].kt === 1) c[ks[q].kt]++;
      const gap = Math.abs(c[0] - c[1]);
      if (!fight || n > fight.n || (n === fight.n && gap > fight.gap)) fight = { from: ks[i].t, to: ks[j].t, n, c, gap, win: c[0] === c[1] ? -1 : (c[0] > c[1] ? 0 : 1) };
    }
    const D = {
      G, M, res, R, my, op, me: G.teamName, opp: M.teams[op].name, mine, theirs, byId, con, lead, fight,
      pv: u => whoOf(G, M, u), nm: u => whoOf(G, M, u).who,
      mineTot: mine.reduce((q, u) => q + con(u), 0), mineTaken: sum(mine, 'taken'),
      k: [sum(mine, 'kills'), sum(theirs, 'kills')], d: [sum(mine, 'deaths'), sum(theirs, 'deaths')], u: [sum(mine, 'ults'), sum(theirs, 'ults')],
      dl: [sum(mine, 'deliv'), sum(theirs, 'deliv')], dp: [sum(mine, 'dpts'), sum(theirs, 'dpts')], b: [res.bossKills[my], res.bossKills[op]], hp: [Math.round(res.hp[my] * 100), Math.round(res.hp[op] * 100)], sc: [res.score[my], res.score[op]]
    };
    const lf = R.flips[R.flips.length - 1];
    D.lostLead = !!(lf && res.winner === op && lf.team === op && lead[my] >= A.leadGap);
    return D;
  }

  /* 승부처 후보 → 가중치 상위 2개를 시간순으로 */
  function moments(D) {
    const { res, R, my, op, lead } = D, A = AN(), out = [], wt = res.winner, side = t => (t === my ? D.me : D.opp), unit = id => (id ? D.byId[id] : null);
    if (res.sudden) {
      const dep = R.cores.find(e => e.kind === 'deposit' && e.t >= R.suddenAt), sd = dep;
      let txt;
      if (wt === -1) txt = S(P.sudDraw, {});
      else if (res.suddenWinner != null && dep) txt = S(P.sudDep, { t: fmtT(dep.t), who: dep.u && D.byId[dep.u] ? D.nm(D.byId[dep.u]) : (dep.team === my ? D.me : D.opp) });
      else txt = S(P.sudHp, { a: D.hp[0], b: D.hp[1] });
      out.push({ kind: 'sudden', w: 6, t: sd ? sd.t : R.suddenAt, txt, hv: {} });
    }
    const lf = R.flips[R.flips.length - 1];
    if (lf && wt >= 0 && lf.team === wt) {
      const behind = lead[1 - wt], big = behind >= A.leadGap, how = HOW[lf.why] || '득점', t = fmtT(lf.t);
      if (wt === my) out.push({ kind: big ? 'comeback' : 'close', w: big ? 5 : 3, t: lf.t, txt: S(big ? P.comeback : P.closeW, { side: D.me, def: behind, t, how }), hv: { t } });
      else out.push({ kind: big ? 'lostlead' : 'close', w: big ? 5 : 3, t: lf.t, txt: S(big ? P.lostLead : P.closeL, { me: D.me, opp: D.opp, lead: behind, t, how }), hv: { t } });
    }
    const bd = R.boss.filter(b => b.ph === 'down').sort((a, b) => a.t - b.t)[0];
    if (bd) { const t = fmtT(bd.t), boss = bossName(bd); out.push({ kind: 'boss', w: bd.team === wt ? 4 : 2.5, t: bd.t, txt: S(bd.team === wt ? P.bossW : P.bossL, { side: side(bd.team), t, boss, n: bd.n }), hv: { t, boss } }); }
    const f = D.fight;
    if (f && f.gap >= 1) out.push({ kind: 'fight', w: 3.5, t: f.from, txt: S(P.fight, { side: side(f.win), from: fmtT(f.from), to: fmtT(f.to), n: f.n, a: f.c[f.win], b: f.c[1 - f.win], ab: `${f.c[f.win]}:${f.c[1 - f.win]}` }), hv: { t: fmtT(f.from) } });
    if (!R.flips.length && wt >= 0 && Math.abs(res.score[0] - res.score[1]) >= 2) out.push({ kind: 'wire', w: 2, t: R.first ? R.first.t : 0, txt: S(P.wire, { side: side(wt) }), hv: {} });
    out.sort((a, b) => b.w - a.w || Math.random() - 0.5);
    const top = out[0] || null;
    return { top, list: out.slice(0, 2).sort((a, b) => a.t - b.t) };
  }

  function pTurning(D) {
    const { R, res, my } = D, parts = [], f = R.first, won = res.winner === my, draw = res.winner === -1;
    if (f) {
      const k = f.k && D.byId[f.k], vi = D.byId[f.v];
      parts.push(k && vi ? S(f.via && f.via !== '기본 공격' ? P.openKV : P.openK, { side: f.kt === my ? D.me : D.opp, t: fmtT(f.t), kil: D.nm(k), vic: D.nm(vi), via: f.via }) : vi ? S(P.openV, { t: fmtT(f.t), vic: D.nm(vi) }) : '');
    } else parts.push(S(P.openN, { me: D.me, opp: D.opp }));
    const mm = moments(D); mm.list.forEach(m => parts.push(m.txt));
    parts.push(S(draw ? P.endD : won ? P.endW : P.endL, { me: D.me, opp: D.opp, sc: `${D.sc[0]}:${D.sc[1]}`, bb: `${D.b[0]}:${D.b[1]}` }));
    return { text: parts.filter(Boolean).join(' '), top: mm.top };
  }

  function pPlayers(D) {
    const A = AN(), res = D.res, won = res.winner === D.my, draw = res.winner === -1, con = D.con, out = [];
    const best = D.mine.reduce((a, u) => (con(u) > con(a) ? u : a)), share = u => (D.mineTot ? con(u) / D.mineTot : 0);
    out.push(S(best.healed > best.dmg ? P.starH : P.starD, { ...D.pv(best), dmg: num(best.dmg), heal: num(best.healed), k: best.kills, d: best.deaths, pct: Math.round(share(best) * 100) }));
    const rest = D.mine.filter(u => u !== best), worst = rest.reduce((a, u) => (!a || share(u) - u.deaths * A.slumpDeath < share(a) - a.deaths * A.slumpDeath ? u : a), null);
    const slump = worst && (worst.deaths >= A.slumpDeaths || share(worst) <= A.slumpShare);
    if (slump) out.push(S(worst.deaths >= A.slumpDeaths ? P.badD : P.badS, { ...D.pv(worst), dmg: num(worst.dmg), d: worst.deaths, k: worst.kills, pct: Math.round(share(worst) * 100) }));
    else out.push(S(won || draw ? P.noBad : P.noBadL, {}));
    const tk = rest.filter(u => u !== worst).reduce((a, u) => (!a || u.taken > a.taken ? u : a), null);
    if (tk && D.mineTaken && tk.taken / D.mineTaken >= A.tankShare && tk.deaths <= 1) out.push(S(P.tank, { ...D.pv(tk), pct: Math.round(tk.taken / D.mineTaken * 100), taken: num(tk.taken), d: tk.deaths }));
    if (!won) {
      const os = D.theirs.reduce((a, u) => (con(u) > con(a) ? u : a));
      out.push(S(P.oppStar, { ...D.pv(os), opp: D.opp, dmg: num(os.dmg), k: os.kills }));
    }
    if (D.dl[0] + D.dl[1] > 0) out.push(S(P.dlv, { me: D.me, opp: D.opp, a: D.dl[0], b: D.dl[1], ap: D.dp[0], bp: D.dp[1] }));
    const dtop = D.mine.reduce((a, u) => (!a || (u.dpts || 0) > (a.dpts || 0) ? u : a), null);
    if (dtop && dtop.dpts > 0) out.push(S(P.dlvTop, { ...D.pv(dtop), n: dtop.deliv, pts: dtop.dpts }));
    else if (!D.dl[0]) out.push(S(P.dlv0, {}));
    if (D.u[0] === 0) out.push(S(P.ult0, {}));
    else if (D.u[1] - D.u[0] >= 2) out.push(S(P.ultLess, { a: D.u[0], b: D.u[1] }));
    else if (D.u[0] - D.u[1] >= 2) out.push(S(P.ultMore, { a: D.u[0], b: D.u[1] }));
    return out.join(' ');
  }

  /* 개인 지시가 결과와 이어졌는지: +면 성공, -면 실패, 0이면 언급 안 함 */
  function judgeTac(c, id, u, D, A) {
    const sh = D.mineTot ? (u.dmg + u.healed) / D.mineTot : 0, tk = D.mineTaken ? u.taken / D.mineTaken : 0;
    if (c === 'act' && id === 'rush') return u.deaths >= A.rushDeaths ? -2 : (u.kills >= 2 && u.deaths <= 1 ? 2 : 0);
    if (c === 'act' && id === 'retreat') return u.deaths <= 1 && sh >= 0.3 ? 2 : (sh < A.slumpShare ? -1 : 0);
    if (c === 'mission' && id === 'hunt') return u.kills >= 2 ? 2 : (u.kills === 0 && u.deaths >= 2 ? -2 : 0);
    if (c === 'mission' && id === 'collect') return u.coresIn >= 2 ? 2 : (u.coresIn === 0 && u.deaths >= 2 ? -2 : 0);
    if (c === 'mission' && id === 'ambush') return u.kills >= 1 ? 1 : (u.deaths >= A.rushDeaths ? -1 : 0);
    if (c === 'mission') return u.deaths <= 1 ? 1 : (u.deaths >= A.rushDeaths ? -1 : 0);
    if (c === 'pos' && id === 'front') return u.deaths >= A.rushDeaths ? -2 : (u.deaths <= 1 && tk >= A.tankShare ? 2 : 0);
    if (c === 'pos' && id === 'cover') return u.deaths <= 1 && sh >= 0.3 ? 2 : 0;
    if (c === 'aim') return u.kills >= 2 ? 1 : (u.kills === 0 && u.deaths >= 2 ? -1 : 0);
    if (c === 'ult' && id === 'burst') return u.ults >= 2 ? 1 : 0;
    if (c === 'ult' && (id === 'save' || id === 'clutch')) return u.ults === 0 ? -1 : 0;
    return 0;
  }

  /* 밴픽 카운터: 상성표(CONFIG.news.analysis.counter)로 양 팀 조합을 비교 */
  function counterRead(D) {
    const A = AN(), { M, my, op, res } = D, rl = id => (CONFIG.fighters[id] || {}).role, mf = M.picks[my] || [], tf = M.picks[op] || [], won = res.winner === my;
    let s = 0, good = null, bad = null;
    mf.forEach(a => tf.forEach(b => {
      const ra = rl(a), rb = rl(b);
      if ((A.counter[ra] || []).includes(rb)) { s++; good = good || [a, b]; }
      if ((A.counter[rb] || []).includes(ra)) { s--; bad = bad || [a, b]; }
    }));
    D.ctr = s;
    let t = s > 0 ? S(won ? P.ctrPW : P.ctrPL, { gA: F(good[0]), gB: F(good[1]) })
      : s < 0 ? S(won ? P.ctrNW : P.ctrNL, { bA: F(bad[1]), mA: F(bad[0]), opp: D.opp })
        : S(P.ctrE, {});
    const bans = ((M.bans && M.bans[my]) || []).map(F);
    if (bans.length && chance(0.5)) t += ' ' + S(P.ban, { ban: bans[0] });
    return t;
  }

  function pTactics(D) {
    const A = AN(), { M, res, my, op } = D, won = res.winner === my, ok = won || res.winner === -1, T = CONFIG.tactics, mt = M.teams[my], st = mt.strategy, out = [];
    const sv = id => tacVal(T.team, st, id), nmOf = id => optName(T.team, id, sv(id));
    const [kA, kB] = D.k, [bA, bB] = D.b;
    const stance = STANCE[sv('stance')] ? sv('stance') : 'balanced';
    const good = { slay: kA > kB, boss: bA > bB || (bA === bB && won), collect: D.dp[0] >= D.dp[1], defend: ok, balanced: won }[stance];
    let line = S(STANCE[stance][good ? 'g' : 'b'], { nm: nmOf('stance'), kk: `${kA}:${kB}`, bb: `${bA}:${bB}`, hpA: D.hp[0], hpB: D.hp[1], dA: D.d[0], dl: `${D.dl[0]}:${D.dl[1]}`, opp: D.opp });
    const os = optName(T.team, 'stance', tacVal(T.team, M.teams[op].strategy, 'stance'));
    if (os !== nmOf('stance')) line += ` 상대 ${D.opp}의 기조는 '${os}'.`;
    out.push(line);
    out.push(counterRead(D));
    const picks = [];
    D.mine.forEach(u => {
      const raw = mt.tactics && mt.tactics[u.slot]; if (!raw) return;
      ['act', 'mission', 'pos', 'aim', 'ult'].forEach(c => {
        const cat = T.categories.find(x => x.id === c), id = cat ? tacVal(T.categories, raw, c) : ''; if (!cat || id === cat.neutral) return;
        const sc = judgeTac(c, id, u, D, A); if (sc) picks.push({ u, c, id, sc, cat: cat.name });
      });
    });
    picks.sort((a, b) => Math.abs(b.sc) - Math.abs(a.sc) || Math.random() - 0.5);
    const used = new Set();
    picks.forEach(p => {
      if (used.size >= A.maxTactic || used.has(p.u.id)) return; used.add(p.u.id);
      out.push(S(p.sc > 0 ? P.tacG : P.tacB, { ...D.pv(p.u), opt: optName(T.categories, p.c, p.id), cat: p.cat, k: p.u.kills, d: p.u.deaths }));
    });
    if (!used.size) out.push(S(P.tacNone, {}));
    const bp = sv('boss');
    if (BOSSP[bp]) out.push(S(BOSSP[bp][{ contest: bA > bB, steal: bA >= 1, yield: kA > kB }[bp] ? 'g' : 'b'], { nm: nmOf('boss'), bA, bb: `${bA}:${bB}`, kk: `${kA}:${kB}` }));
    const ld = sv('lead'), tr = sv('trail');
    if (SCOREP[ld] && D.lead[my] >= 2) out.push(S(SCOREP[ld][won ? 'g' : 'b'], { nm: nmOf('lead') }));
    else if (SCOREP[tr] && D.lead[op] >= 2) out.push(S(SCOREP[tr][won ? 'g' : 'b'], { nm: nmOf('trail') }));
    const mo = ((res.rec && res.rec.orders) || []).filter(o => o.team === my);
    if (mo.length) {
      const OC = CONFIG.orders, nameOf = o => ((o.scope === 'team' ? OC.team : OC.unit).find(d => d.id === o.id) || {}).name || o.id;
      const rd = o => ({ boss: bA > bB, bossWait: bA >= 1, kill: kA > kB, wave: D.dp[0] >= D.dp[1], convoy: D.dp[0] >= D.dp[1], ambush: ok, retreat: ok })[o.id];
      const judged = mo.filter(o => rd(o) !== undefined), good = judged.filter(rd), bad = judged.filter(o => !rd(o));
      let t = `지휘 ${mo.length}회(${[...new Set(mo.map(nameOf))].slice(0, 3).join('·')}).`;
      if (good.length) t += ` '${nameOf(good[0])}' 지시가 통했다.`;
      if (bad.length) t += ` '${nameOf(bad[0])}' 지시는 성과가 아쉬웠다.`;
      out.push(t);
    }
    return out.join(' ');
  }

  function pNext(D) {
    const A = AN(), { G, M, res, my } = D, won = res.winner === my, draw = res.winner === -1, T = [];
    if (D.d[0] >= A.deathsHigh) T.push({ p: 5, txt: S(['재출격 공백을 줄이는 것이 최우선이다. 이번 경기 팀 데스는 {d}회였다.', '무리한 교전을 줄여 데스({d}회)부터 관리해야 한다.'], { d: D.d[0] }) });
    if (D.lostLead) T.push({ p: 4, txt: S(['앞서던 점수를 지키는 법이 숙제다. 리드 중 \'굳히기\' 지침을 검토해 볼 만하다.', '리드를 잡은 뒤 흐름을 놓친 장면을 되짚어야 한다.'], {}) });
    if (D.dl[0] < D.dl[1]) T.push({ p: 4, txt: S(['코어 제출에서 {ab:으로/로} 밀렸다. 운반자 호위와 제출 시점 설정을 다시 점검하자.', '제출 횟수({a}:{b})를 따라잡을 수집 동선이 필요하다.'], { a: D.dl[0], b: D.dl[1], ab: `${D.dl[0]}:${D.dl[1]}` }) });
    if (D.b[0] < D.b[1]) T.push({ p: 4, txt: S(['보스 싸움에서 {ab:으로/로} 밀렸다. 등장 시각에 맞춘 합류와 보스 방침을 다시 점검하자.', '보스 타이밍에서의 손해({a}:{b})를 줄이는 것이 과제다.'], { a: D.b[0], b: D.b[1], ab: `${D.b[0]}:${D.b[1]}` }) });
    if (res.sudden && !won && !draw) T.push({ p: 3, txt: S(['정규 시간 안에 점수 차를 벌려 서든데스를 피하는 운영이 필요하다.'], {}) });
    if (D.u[0] <= A.ultLow) T.push({ p: 3, txt: S(['궁극기 사용이 적었다. 궁 타이밍 설정과 자원 관리를 손볼 필요가 있다.', '궁극기를 아끼다 놓친 장면이 없었는지 확인해 보자.'], {}) });
    if (D.k[0] < D.k[1]) T.push({ p: 3, txt: S(['교전에서 {ab:으로/로} 밀린 만큼 포지션과 집중 지시를 다시 점검할 필요가 있다.', '처치 수({a}:{b})를 따라잡을 교전 구도가 필요하다.'], { a: D.k[0], b: D.k[1], ab: `${D.k[0]}:${D.k[1]}` }) });
    if (D.ctr < 0) T.push({ p: 2, txt: S(['밴픽 단계에서 상성 열세를 피하는 선택이 필요하다.', '다음엔 상대 조합을 의식한 밴 카드가 과제다.'], {}) });
    if (won) {
      const os = D.theirs.reduce((a, u) => (D.con(u) > D.con(a) ? u : a));
      T.push({ p: 1, txt: S(['지금의 운영을 유지하되 상대 {who:을/를} 더 일찍 끊을 방법을 찾아야 한다.', '흐름은 좋다. 승리에 취하지 말고 폼과 멘탈 관리에 신경 쓰자.'], { who: D.nm(os) }) });
    }
    if (!T.length) T.push({ p: 0, txt: S(['큰 약점은 보이지 않는다. 지금의 균형을 유지하면서 변수 관리에 집중하자.', '뚜렷한 숙제는 없다. 다음 경기도 같은 밸런스로 가면 된다.'], {}) });
    T.sort((a, b) => b.p - a.p || Math.random() - 0.5);
    let intro = '';
    if (M.kind === 'league') {
      const nm = League.playerMatch(G), oid = nm && (nm.a === 'player' ? nm.b : nm.a);
      if (oid) intro = S(['다음 상대는 {n}, 현재 {r}위({rec}).', '다음 경기는 {n:과/와}의 맞대결 — {r}위({rec}).'], { n: League.name(G, oid), r: rk(G, oid), rec: rec(G, oid) });
    }
    return [intro, ...T.slice(0, A.maxTask).map(x => x.txt)].filter(Boolean).join(' ');
  }

  function analysis(G, info, date) {
    const { won, draw, res, M } = info;
    if (!res || !res.rec || !res.units || !res.units.length || !M || !M.teams || !M.picks || !wantAnalysis(res, M)) return null;
    try {
      const D = digest(G, info), mood = draw ? 'neutral' : won ? 'win' : 'lose';
      const t1 = pTurning(D), body = ['【승부처】 ' + t1.text, '【수훈·부진】 ' + pPlayers(D), '【전술 평가】 ' + pTactics(D), '【다음 과제】 ' + pNext(D)];
      const top = t1.top, pool = HEAD[top ? top.kind : (draw ? 'draw' : won ? 'win' : 'lose')];
      const star = D.mine.reduce((a, u) => (D.con(u) > D.con(a) ? u : a)), head = S(pool, { me: D.me, opp: D.opp, ...(top ? top.hv : {}) });
      const v = { ...base(G), team: D.me, opp: D.opp, mvp: D.nm(star), score: `${D.sc[0]}:${D.sc[1]}` };
      return mk(G, date, 'analysis', 'me', head, body, comments(mood, v, 5, ['analyst', 'analyst', 'meme', mood === 'lose' ? 'salty' : 'hype', 'cope']), { dupKey: 'an' + M.label + D.opp + League.isoDate(date) });
    } catch (e) { console.warn('News.analysis 실패', e); return null; }
  }

  /* ----- 라운드 종료 ----- */
  function afterRound(G, date) {
    const rows = League.sorted(G), me = rows.findIndex(t => t.id === 'player') + 1;
    const lead = rows[0], v = { ...base(G), team: G.teamName, opp: lead.name, mvp: '', score: '' };
    const rep = ensureRep(G);
    // 순위 보너스/패널티 (소폭)
    if (me === 1) shiftRep(G, 1, '단독 선두 여론');
    const head = rnd([
      `${League.lgOf(G).name} ${G.league.round}라운드 마감 — 선두 ${lead.name}`,
      `순위표 갱신: ${G.teamName} ${me}위 / 평판 ${rep.v}`
    ]);
    const body = [
      `${G.league.round}라운드가 끝났다. 선두는 ${lead.name}(${lead.w}승 ${lead.l}패).`,
      `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위. 감독 평판은 ${rep.v}(${repLabel(rep.v)}).`,
      me <= 3 ? '상위권 싸움 깊게 물고 있다는 평.' : me >= Math.ceil(rows.length * 0.7) ? '강등권 공포 밈이 돌기 시작.' : '중위권 정체라는 냉정한 시선.'
    ];
    return mk(G, date, 'round', 'league', head, body, comments(me <= 3 ? 'win' : me >= rows.length - 2 ? 'lose' : 'neutral', v, 5));
  }

  /* ----- 경기 후 부가 소식: 수훈/감독 인터뷰, 부진 논란, 상대 반응, 연승 기록, 팬 커뮤니티 ----- */
  function matchExtras(G, info, date, v, rated) {
    const { won, draw, res, M } = info, cup = M.kind !== 'league', scope = cup ? 'intl' : 'me', key = M.label + v.opp + League.isoDate(date);
    const jb = josa(G.teamName, '은', '는');

    /* 1) 인터뷰 — 이기면 수훈 선수, 지면 감독 (대회는 항상) */
    if (cup || chance(won ? 0.6 : 0.4)) {
      if (won || draw) {
        const su = sideMvp(res, M, false);
        if (su) {
          const w = whoOf(G, M, su), vv = { ...v, who: w.who }, [h, t] = quoteFor('win', vv, su);
          const stat = `${w.who}${w.nick ? '(' + w.ch + ')' : ''} 이날 기록: 처치 ${su.kills}회 · 피해 ${num(su.dmg)} · 데스 ${su.deaths}회${su.deliv ? ' · 코어 제출 ' + su.deliv + '회' : ''}${su.healed ? ' · 치유 ' + num(su.healed) : ''}`;
          const [, ct] = quoteFor('coachWin', vv, null);
          mk(G, date, 'interview', scope, `[수훈 인터뷰] ${w.who}, "${h}"`, [
            `${G.teamName} ${w.who} 선수가 경기 후 인터뷰에서 ${fill('{opp:과/와}', vv)}의 ${v.mid ? v.game + '세트' : '경기'}를 돌아봤다.`,
            stat,
            `"${t}"`,
            `감독은 "${ct}"라고 덧붙였다.`
          ], eventComments('itvWin', vv, 6), { dupKey: 'iv' + key });
        }
      } else {
        const vv = { ...v }, [h, t] = quoteFor('lose', vv, null), bad = sideMvp(res, M, true), wb = bad ? whoOf(G, M, bad) : null;
        mk(G, date, 'interview', scope, `[감독 인터뷰] ${G.teamName} 감독, "${h}"`, [
          `${jb} ${v.opp}에게 ${v.mid ? v.game + '세트를 내준' : '패한'} 뒤 감독이 취재진 앞에 섰다.`,
          `"${t}"`,
          wb ? `${wb.who} 선수는 경기 직후 고개를 숙인 채 인터뷰를 사양했다.` : ''
        ], eventComments('itvLose', vv, 6), { dupKey: 'iv' + key });
      }
    }

    /* 2) 부진 논란 — 선수 평가가 '비난'일 때 */
    const bad = (rated.ratings || []).filter(r => r.tag === '비난');
    if (bad.length && chance(0.6)) {
      const r = rnd(bad), vv = { ...v, who: r.nick };
      mk(G, date, 'feature', 'me', `${r.nick} 부진 논란 — 팬들 "교체해라" vs "감싸자"`, [
        `${r.nick}의 이날 경기력을 두고 팬 커뮤니티에서 의견이 갈리고 있다.`,
        `경기 후 평가 기준 폼 ${r.form} · 멘탈 ${r.mental}.`,
        '교체를 요구하는 쪽과 "한 경기로 판단하지 말자"는 쪽이 팽팽히 맞서고 있다.'
      ], eventComments('controv', vv, 6), { dupKey: 'cv' + key });
    }

    /* 3) 상대팀 반응 */
    if (!draw && chance(cup ? 0.7 : 0.3)) {
      const vv = { ...v }, [h, t] = quoteFor(won ? 'oppWin' : 'oppLose', { ...v, team: G.teamName }, null);
      mk(G, date, 'interview', scope, `[상대 반응] ${v.opp} 감독, "${h}"`, [
        `${josa(v.opp, '은', '는')} 경기 후 공식 코멘트를 냈다.`,
        `"${t}"`
      ], eventComments('oppReact', vv, 5), { dupKey: 'op' + key });
    }

    /* 6) 다전제·조별리그 상황 기사 (매치 포인트 / 탈락 위기 / 최종 세트 / 역스윕 / 진출 경쟁) */
    if (v.mid && (v.mp || v.ep || v.last)) {
      const kind = v.last ? 'serLast' : v.mp ? 'serMp' : 'serEp', os = josa(v.opp, '을', '를');
      mk(G, date, 'feature', 'intl',
        v.last ? `${v.team}, ${v.cup} ${v.stage} 최종 세트로 — 시리즈 ${v.ser}` : v.mp ? `${v.team}, ${v.stage} 매치 포인트 — 시리즈 ${v.ser}` : `${v.team}, ${v.stage} 탈락 위기 — 시리즈 ${v.ser}`,
        v.last ? [`${v.cup} ${v.stage}가 최종 세트로 향한다.`, `시리즈 ${v.ser}. 이긴 쪽이 다음 라운드에 오른다.`, '피어리스 규칙으로 앞 세트 파이터는 쓸 수 없어 남은 풀에서의 선택이 승부를 가를 전망이다.']
          : v.mp ? [`${jb} ${os} 상대로 시리즈 ${v.ser}로 앞서며 승리까지 한 세트를 남겼다.`, '상대가 벼랑 끝에서 리스크 큰 픽을 꺼낼 수 있다는 분석이 나온다.', '커뮤니티는 기대와 불안이 섞인 분위기다.']
            : [`${jb} ${v.opp}에 시리즈 ${v.ser}로 몰렸다. 한 세트만 더 내주면 ${v.stage}에서 탈락한다.`, '세트 사이 밴픽 수정이 최대 변수로 꼽힌다.', '팬들은 "아직 끝나지 않았다"며 응원을 이어가고 있다.'],
        eventComments(kind, v, 6), { hot: true, dupKey: 'sr' + key + v.ser });
    }
    if (v.fin && !v.fn && (v.rev || v.choke || (v.swp && won))) {
      const kind = v.rev ? 'serRev' : v.choke ? 'serChoke' : 'serSweep';
      mk(G, date, 'feature', 'intl',
        v.rev ? `${v.team}, ${v.stage} 역전 시리즈 — ${v.ser}로 뒤집었다` : v.choke ? `${v.team}, ${v.stage} 리드 날렸다 — ${v.ser} 역전패` : `${v.team}, ${v.stage} ${v.ser} 완승`,
        v.rev ? [`${jb} 한 세트 뒤진 상황에서 ${v.opp}에 시리즈를 뒤집었다 (${v.ser}).`, '세트 사이 밴픽 조정이 먹혔다는 평가가 나온다.']
          : v.choke ? [`${jb} 앞서가던 시리즈를 ${v.opp}에 뒤집혔다 (${v.ser}).`, '리드를 잡은 뒤 세트에서 조합 변화가 없었다는 지적이 나온다.']
            : [`${jb} ${v.opp}를 한 세트도 내주지 않고 꺾었다 (${v.ser}).`, '피어리스 풀 관리까지 완벽했다는 평가다.'],
        eventComments(kind, v, 6), { hot: true, dupKey: 'sd' + key + v.ser });
    }
    if (v.grp && ((won && v.gsafe) || (!won && v.gdanger) || v.glast)) {
      const kind = v.glast ? 'grpLast' : won ? 'grpSafe' : 'grpDanger';
      mk(G, date, 'feature', 'intl',
        v.glast ? `${v.team}, ${v.cup} 조별리그 마지막 경기 종료 — ${v.grec}` : won ? `${v.team}, ${v.cup} 조별리그 ${v.grec} — 진출 유력` : `${v.team}, ${v.cup} 조별리그 ${v.grec} — 진출 경쟁 빨간불`,
        v.glast ? [`${jb} ${v.cup} 조별리그를 ${v.grec}로 마쳤다.`, '진출 여부는 조 순위 집계 결과로 결정된다.']
          : won ? [`${jb} ${v.opp}를 꺾고 조별리그 ${v.grec}가 됐다.`, '조 상위 2팀이 토너먼트에 오르는 만큼 진출 가능성이 높아졌다.']
            : [`${jb} ${josa(v.opp, '에게', '에게')} 지며 조별리그 ${v.grec}가 됐다.`, '조 상위 2팀이 올라가는 구조라 남은 경기가 사실상 승부처다.'],
        eventComments(kind, v, 6), { dupKey: 'gp' + key });
    }
    if (v.top && !v.mid && chance(cup ? 0.6 : 0.35) || (v.top && v.mid && chance(0.35))) {
      const kind = v.pk >= 4 ? 'perfKill' : v.pdl >= 3 ? 'perfDeliv' : v.clean && v.pk >= 2 && won ? 'perfClean' : null;
      if (kind) {
        const head = !won && kind === 'perfKill' ? `[활약] 패배 속 빛난 ${v.top} — 처치 ${v.pk}회` : kind === 'perfKill' ? `[활약] ${v.top}, 처치 ${v.pk}회로 ${v.opp}전 지배` : kind === 'perfDeliv' ? `[활약] ${v.top}, 코어 ${v.pdl}회 제출 — ${v.team}의 운반 머신` : `[활약] ${v.top}, 데스 0 — 무결점 경기`;
        mk(G, date, 'feature', scope, head, [
          `${v.top} 이날 기록: 처치 ${v.pk}회 · 코어 제출 ${v.pdl}회 · 데스 ${v.pdeath}회`,
          won ? '팬 커뮤니티에는 활약상을 담은 게시물이 이어졌다.' : '팀은 졌지만 개인 기량만큼은 인정해야 한다는 반응이 나온다.'
        ], eventComments(kind, { ...v, who: v.top }, 6), { dupKey: 'pf' + key });
      }
    }

    /* 4) 연승 기록 */
    if (won && !cup && [3, 5, 7, 10].includes(G.streak)) {
      const n = G.streak, vv = { ...v, streak: n };
      mk(G, date, 'feature', 'me', `${G.teamName}, ${n}연승 — ${n >= 5 ? '구단 기록 경신 분위기' : '상승세 본격화'}`, [
        `${jb} ${n}연승을 달리며 리그 판도를 흔들고 있다.`,
        v.rank ? `현재 ${v.rank}위(${rec(G, 'player')}).` : '',
        n >= 5 ? '커뮤니티는 벌써 우승 얘기를 꺼내기 시작했다.' : '팬들은 "이 기세 그대로"를 외치고 있다.'
      ], eventComments('streak', vv, 6), { dupKey: 'st' + key });
    }

    /* 5) 팬 커뮤니티 베스트글 */
    if (chance(cup ? 0.3 : 0.15)) {
      const who = (won && v.mvp && v.mvp !== '에이스') ? v.mvp : (v.star || v.team);
      mk(G, date, 'fan', scope, `[팬 커뮤니티] "${who} 짤" 베스트 등극`, [
        `경기 직후 올라온 "${who}" 관련 짤이 커뮤니티 베스트에 올랐다.`,
        '해외 팬들까지 퍼가며 조회수가 빠르게 늘고 있다.',
        won ? '이긴 날의 분위기가 그대로 담긴 게시물이라는 평.' : '진 날에도 웃을 수 있는 게 팬덤이라는 반응.'
      ], eventComments('fan', { ...v, who }, 5), { dupKey: 'fn' + key });
    }
  }

  /* ----- 대회 개막: 진출 성공/실패에 따라 다른 기사 ----- */
  function bubble(G, t) { try { const seeds = t.seeds || []; const r = League.sorted(G).find(x => !seeds.includes(x.id)); return r ? r.name : ''; } catch (e) { return ''; } }
  const KIND_LINE = { msi: 'MSI는 전반기를 마친 상위 팀들이 모이는 첫 국제 무대다.', worlds: '월드 챔피언십은 한 해 농사를 결정짓는 최종 무대다.', playoff: '정규시즌 상위 팀들이 우승 트로피를 놓고 맞붙는 포스트시즌이다.' };
  function tourStart(G, kind, t, date) {
    const inField = !!(t.seeds && t.seeds.includes('player')), me = G.teamName, jb = josa(me, '은', '는');
    const v = { ...base(G), cup: t.name, opp: bubble(G, t), mvp: '', score: '' };
    const field = (t.seeds || []).map(id => League.name(G, id)).filter(Boolean), rank = rk(G, 'player'), rep = ensureRep(G);
    const cut = kind === 'playoff' ? CONFIG.league.playoffTeams : CONFIG.league.intl[kind].teams;
    if (inField) {
      const [ch, ct] = quoteFor('qualCoach', v, null), [sh, st] = v.star ? quoteFor('qualStar', v, null) : [null, null];
      mk(G, date, 'interview', 'intl', `[진출 소감] ${sh ? `${v.star}, "${sh}"` : `감독, "${ch}"`}`, [
        `${me} ${t.name} 진출이 확정된 뒤 선수단이 소감을 전했다.`,
        sh ? `${v.star}: "${st}"` : '',
        `감독: "${ct}"`
      ], eventComments('itvWin', { ...v, who: v.star || '감독' }, 6));
      const head = rnd([`${me}, ${t.name} 진출 확정!`, `${t.name} 티켓 거머쥔 ${me} — 팬들 "가자!"`, `${me}, ${t.name} 본선 합류… 커뮤니티 축제 분위기`]);
      return mk(G, date, 'tour', 'intl', head, [
        `${t.name} 본선 진출 팀이 확정됐다. ${jb} ${kind === 'worlds' ? '정규시즌과 플레이오프를 거쳐' : `정규시즌 ${rank}위로`} 티켓을 따냈다.`,
        KIND_LINE[kind] || '',
        field.length ? `참가 팀: ${field.join(', ')}.` : '',
        v.star ? `팬들은 ${v.star} 선수를 중심으로 큰 기대감을 드러냈다.` : '',
        `감독 평판 ${rep.v}(${repLabel(rep.v)}). 국제 무대 여론은 냉정하다. 한 경기 한 경기가 평판에 직결된다.`
      ], eventComments('qualify', v, 8), { hot: true });
    }
    const [mh, mt] = quoteFor('missCoach', v, null);
    mk(G, date, 'interview', 'intl', `[감독 인터뷰] ${me} 감독, "${mh}"`, [`${me}의 ${t.name} 진출 실패 후 감독이 입장을 밝혔다.`, `"${mt}"`], eventComments('itvLose', v, 6));
    return mk(G, date, 'tour', 'intl', `${me}, ${t.name} 진출 실패 — 아쉬움 남긴 시즌`, [
      `${t.name} 진출 팀이 확정됐다. ${jb} ${kind === 'playoff' ? '상위권' : `상위 ${cut}팀`} 안에 들지 못했다.`,
      rank ? `정규시즌 ${rank}위(${rec(G, 'player')}).` : '',
      field.length ? `참가 팀: ${field.join(', ')}.` : '',
      `감독 평판 ${rep.v}(${repLabel(rep.v)}). 커뮤니티는 아쉬움과 응원이 엇갈렸다.`
    ], eventComments('miss', { ...v, cup: t.name }, 7), { hot: true });
  }
  function tourRound(G, t, ri, M, date) {
    const lines = (t.rounds[ri] || []).filter(m => m.winner).map(m => {
      const w = League.name(G, m.winner), l = League.name(G, m.winner === m.a ? m.b : m.a), sc = m.bo > 1 && m.wins ? ` (${Math.max(...m.wins)}:${Math.min(...m.wins)})` : ''; return `${w} def. ${l}${sc}`;
    });
    if (!lines.length) return null;
    let rn = ''; try { rn = League.roundName(t, ri); } catch (e) {}
    const pm = (t.rounds[ri] || []).find(m => m.a === 'player' || m.b === 'player'), me = G.teamName;
    const v = { ...base(G), cup: t.name, stage: rn, opp: '', mvp: '', score: '' };
    const grp = !!(t.groups && ri < t.gCount);
    const extra = !pm || !pm.winner ? '' : grp ? `${josa(me, '은', '는')} ${rn}에서 ${pm.winner === 'player' ? '승리' : '패배'}했다.` : pm.winner === 'player' ? `${josa(me, '은', '는')} ${josa(rn || '이번 라운드', '을', '를')} 통과해 다음 라운드에 올랐다.` : `${josa(me, '은', '는')} ${rn || '이번 라운드'}에서 여정을 마쳤다.`;
    const kind = grp || !pm || !pm.winner ? 'cupRound' : pm.winner === 'player' ? 'cupRoundWin' : 'cupRoundLose';
    return mk(G, date, 'tour', 'intl', `${t.name} ${rn || (ri + 1) + '라운드'} 결과`, [`${t.name} 경기가 종료되었다.`, extra, ...lines.slice(0, 6)], eventComments(kind, v, 6));
  }
  function placing(t) {
    if (t.champion === 'player') return { k: 'champ', stage: '' };
    for (let i = t.rounds.length - 1; i >= 0; i--) if (t.rounds[i].some(m => m.a === 'player' || m.b === 'player')) { let st = ''; try { st = t.groups && i < t.gCount ? '조별리그' : League.roundName(t, i); } catch (e) {} return { k: i === t.rounds.length - 1 ? 'runner' : 'out', stage: st }; }
    return { k: 'none', stage: '' };
  }
  function tourEnd(G, kind, date) {
    const t = G[kind], ch = t.champion, nm = League.name(G, ch), me = ch === 'player', pl = placing(t), mt = G.teamName, jb = josa(mt, '은', '는');
    const v = { ...base(G), cup: t.name, opp: nm, champ: nm, stage: pl.stage, mvp: '', score: '' };
    if (me) shiftRep(G, kind === 'worlds' ? 12 : kind === 'msi' ? 8 : 6, `${t.name} 우승`);
    else if (t.seeds && t.seeds.includes('player')) shiftRep(G, -1, `${t.name} 준우승 이하`);
    const rep = ensureRep(G);
    const itv = (kindQ, head, lines, cmKind, cv) => { const [h, q] = quoteFor(kindQ, cv, null); return mk(G, date, 'interview', 'intl', head(h), lines(q), eventComments(cmKind, cv, 6)); };
    if (pl.k === 'champ') {
      const [sh, sq] = v.star ? quoteFor('champStar', v, null) : [null, null], [ch2, cq] = quoteFor('champCoach', v, null);
      mk(G, date, 'interview', 'intl', `[우승 인터뷰] ${sh ? `${v.star}, "${sh}"` : `감독, "${ch2}"`}`, [
        `${t.name} 우승 직후 ${mt} 선수단이 소감을 전했다.`, sh ? `${v.star}: "${sq}"` : '', `감독: "${cq}"`
      ], eventComments('itvWin', { ...v, who: v.star || '감독' }, 6));
    } else if (pl.k === 'runner') {
      itv('runnerCoach', h => `[준우승 인터뷰] ${mt} 감독, "${h}"`, q => [`${t.name} 결승에서 ${nm}에 아쉽게 졌다.`, `"${q}"`], 'itvLose', v);
    } else if (pl.k === 'out') {
      itv('outCoach', h => `[감독 인터뷰] ${mt} 감독, "${h}"`, q => [`${jb} ${t.name} ${pl.stage}에서 탈락했다.`, `"${q}"`], 'itvLose', v);
    } else {
      itv('otherChamp', h => `[우승 인터뷰] ${fill(h, v)}`, q => [`${t.name} 정상에 오른 ${nm}의 인터뷰.`, `"${q}"`], 'others', v);
    }
    const head = pl.k === 'champ' ? rnd([`${mt}, ${t.name} 우승!! 여론 폭발`, `${t.name} 정상에 선 ${mt} — 커뮤니티 눈물바다`, `우승이다! ${mt}, ${t.name} 제패`])
      : pl.k === 'runner' ? rnd([`${mt}, ${t.name} 결승에서 ${nm}에 패배 — 준우승`, `아쉬운 준우승… ${mt}, 결승 문턱서 ${nm}에 무릎`])
        : pl.k === 'out' ? `${mt}, ${t.name} ${pl.stage} 탈락 — ${nm} 우승`
          : `${nm}, ${t.name} 정상 — ${jb} 다음을 기약`;
    const body = [
      `${t.name} 결승 종료. 우승은 ${nm}.`,
      pl.k === 'champ' ? '감독 평판이 크게 올랐다. 커뮤니티도 잠시 칭찬 모드.'
        : pl.k === 'runner' ? `${jb} 결승 무대까지 올랐지만 한 끗이 모자랐다.`
          : pl.k === 'out' ? `${jb} ${pl.stage}에서 여정을 마쳤다.` : '',
      pl.k !== 'none' ? `감독 평판 ${rep.v}(${repLabel(rep.v)}).` : '',
      (pl.k === 'champ' || pl.k === 'runner') && v.star ? `${v.star} 등 선수들을 향한 팬들의 헌사가 이어졌다.` : ''
    ];
    const cmKind = pl.k === 'none' ? 'others' : pl.k;
    return mk(G, date, 'tour', 'intl', head, body, eventComments(cmKind, v, cmKind === 'champ' ? 10 : 8), { hot: true });
  }
  function seasonEnd(G, date) {
    const rank = League.rankOf(G, 'player'), y = League.yearOf(G), v = { ...base(G), opp: '', mvp: '', score: '' };
    shiftRep(G, rank === 1 ? 5 : rank <= 3 ? 2 : rank >= 8 ? -1 : 0, `시즌 ${rank}위 정산`);
    const rep = ensureRep(G);
    return mk(G, date, 'season', 'me', `${y}년 시즌 종료 — ${G.teamName} ${rank}위 · 평판 ${rep.v}`, [
      `${y}년 시즌이 끝났다. 최종 ${rank}위.`,
      `감독 평판 ${rep.v}(${repLabel(rep.v)}).`,
      ...(G.seasonLines || []).map(l => l + '.')
    ], comments(rank <= 3 ? 'win' : 'lose', v, 6));
  }
  function seasonStart(G, date) {
    const y = League.yearOf(G), v = { ...base(G), opp: '', mvp: '', score: '' };
    ensureRep(G);
    // 시즌 시작 시 폼 완만 회귀
    if (G.club && G.club.roster) G.club.roster.forEach(id => {
      const p = Pros.get(G, id); if (!p) return;
      ensureProMood(p);
      p.form = clamp(Math.round(p.form * 0.85 + (50 + Facility.fx(G).form) * 0.15), 0, 100);
    });
    return mk(G, date, 'season', 'league', `${y}년 시즌 개막 — 여론은 리셋에 가깝다`, [
      `${y}년 ${League.lgOf(G).name} 리그 개막.`,
      `${G.teamName} 감독 평판 ${ensureRep(G).v}. 개막 전 기대와 조롱이 공존한다.`
    ], comments('neutral', v, 6, ['hype', 'analyst', 'salty', 'meme', 'cope']), { hot: true });
  }
  function halfEnd(G, date) {
    const lead = League.sorted(G)[0], v = { ...base(G), opp: '', mvp: '', score: '' };
    return mk(G, date, 'season', 'league', `전반기 종료 — 선두 ${lead.name}, MSI 앞두고 여론 분분`, [
      `전반기 종료. 선두 ${lead.name}. ${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${League.rankOf(G, 'player')}위.`,
      '국제전 앞두고 감독 역량 재평가 기사가 나온다.'
    ], comments('neutral', v, 5, ['analyst', 'hype', 'salty', 'meme', 'rival']));
  }
  /* 주제 고정 댓글 — 경기 일반 댓글 풀과 분리 */
  function topicComments(topic, v, n) {
    const team = v.team || '', opp = v.opp || '', champ = v.mvp || '', rate = v.score || '';
    const money = v.money || rate;
    const pools = {
      meta: [
        `${champ} 요즘 진짜 많이 보이긴 함. 밴 우선순위 올려야 하는 거 아니냐`,
        `픽률 ${rate}%면 급등 맞긴 한데, 승률이 따라오는지가 중요함`,
        `연습실에서 ${champ} 연습 영상 돈다던 얘기 있었는데 이거였나`,
        `${champ} 카운터 조합 연구 안 하면 다음 주부터 고생각`,
        `메타 탄다고 무조건 좋은 건 아님. 숙련도 없으면 독임`,
        `우리 팀도 ${champ} 숙련자 있나? 없으면 밴하는 게 나을 듯`,
        `데이터만 보면 납득됨. 감정으로 까지 말자`,
        `${opp}${hasB(opp) ? '이' : '가'} ${champ} 올리면 운영이 많이 달라지긴 함`,
        `밴픽 페이즈부터 ${champ} 체크하는 습관 들여야 함`,
        `급등 챔프는 한동안 과대평가되는 구간 있음. 냉정하게 보자`
      ],
      interview: [
        `우승만 본다는 말은 누구나 하지. 성적으로 증명해야지`,
        `${opp} 감독 인터뷰 톤 보니까 자신 있는 척하는데 성적은 애매했음`,
        `선수들 반응은 어떨지. 감독만 열정 넘치면 소용없음`,
        `말발은 좋은데 밴픽이 못 따라가면 말짱 도루묵`,
        `여론은 한 번만 지면 바로 뒤집힘. 발언 조심해야 함`,
        `${opp} 팬덤은 좋아하겠네. 우리 쪽은 일단 지켜보자`,
        `인터뷰용 멘트 치곤 무난함. 특별한 정보 없음`,
        `다음 빅매치 결과 보고 평가하자. 지금은 말뿐`
      ],
      leak: [
        `${champ} 연습 영상? 고의 유출인지 스파이인지부터 의문`,
        `동선 보면 신규 빌드 연습하는 것 같긴 함`,
        `과한 확대 금지. 연습이랑 실전은 다름`,
        `저 조합 실전 나오면 밴픽 난이도 확 올라감`,
        `${team} 측에서 해명 안 나오면 커뮤니티는 계속 해석할 듯`,
        `영상 퀄 보니까 연습실 캠 유출 쪽 무게가 실림`,
        `카운터 픽 미리 준비하는 팀이 이득 봄`
      ],
      rivalry: [
        `${team} vs ${opp} 관련이면 댓글창 항상 이렇게 됨`,
        `라이벌 팬덤 감성 싸움을 데이터 싸움으로 가져가자`,
        `루머에 발끈하는 거 자체가 라이벌 맞긴 함 ㅋㅋ`,
        `진위 불명인데 감정만 앞서면 양쪽 다 손해야`,
        `${opp} 쪽 커뮤니티도 난리라던데. 시즌 내내 이런 식일 듯`,
        `더비 감성은 인정. 근데 경기력으로 말하자`
      ],
      sponsor_offer: [
        `${opp}${hasB(opp) ? '이' : '가'} 우리 구단에 붙으려는 거면 평판이 어느 정도 회복됐다는 뜻`,
        `금액 ${money}이면 ${v.tier || '스폰서'}치곤 나쁘지 않은데`,
        `광고 붙는 건 좋은데, 성적이 안 받쳐주면 재계약도 없음`,
        `이제 자금 숨통 트이나. 이적시장에서 한 명 더 볼 수 있겠는데`,
        `브랜드 이미지 생각하면 ${opp} 쪽도 손해 보는 계약은 아닐 듯`,
        `수락할지 말지는 연봉 구조랑 맞춰 봐야 함`,
        `커뮤니티: 돈 들어온다 = 좋음. 단, 방심 금지`,
        `평판 ${v.rep || ''} 기준으로 제안 온 거라면 납득됨`
      ],
      sponsor_yes: [
        `${opp} 계약 확정이면 유니폼에 로고 붙겠구만`,
        `+${money} 입금이면 당장 적자 메꾸는 데 도움 됨`,
        `스폰서 붙었다고 성적이 오르는 건 아님. 착각 금물`,
        `이제 구단 운영 여유 생기면 로스터 보강 압박도 커짐`,
        `${opp} 측 보도자료 톤 보니까 장기 파트너 원하나 봄`,
        `팬덤 반응 괜찮네. 적어도 "왜 저런 브랜드" 소리는 없음`,
        `계약금 들어온 김에 연습 시설/분석 인력에 쓰면 좋겠다`
      ],
      sponsor_no: [
        `거절한 이유가 뭐임? 금액 문제인가 조건 문제인가`,
        `단기 자금보다 브랜드 이미지가 안 맞았을 수도`,
        `거절도 전략일 수 있음. 더 큰 스폰서 노리는 건가`,
        `자금 여유 있으면 모를까, 타이트하면 아쉬운 선택`,
        `${opp} 팬들은 황당해하겠다 ㅋㅋ`,
        `여론 반반인 게 정상. 정답은 없음`
      ]
    };
    const list = pools[topic] || pools.meta;
    const out = [], used = new Set();
    const tones = topic.startsWith('sponsor')
      ? ['analyst', 'hype', 'salty', 'meme', 'cope']
      : ['analyst', 'meme', 'salty', 'hype', 'rival', 'toxic'];
    for (let i = 0; i < n; i++) {
      let text = '', guard = 0;
      do { text = rnd(list); guard++; } while (used.has(text) && guard < 12);
      used.add(text);
      const tone = tones[i % tones.length];
      out.push({
        u: nick(),
        tone,
        t: text,
        like: Math.floor(Math.random() * 50) + (tone === 'analyst' ? 18 : 8)
      });
    }
    return out.sort((a, b) => b.like - a.like);
  }

  function gossip(G, date) {
    const ts = G.league.teams.filter(t => t.id !== 'player'); if (!ts.length) return null;
    const lg = G.leagueId;
    const items = [];

    /* 1) 실제 픽률 데이터 기반 메타 가십 (경기 수 충분할 때만) */
    try {
      if (typeof Stats !== 'undefined' && Stats.leagueRates) {
        const rates = Stats.leagueRates(G, lg);
        const pickPack = rates && rates.picks;
        const picks = (pickPack && pickPack.list) || [];
        const games = (pickPack && pickPack.g) || (Stats.get(G).lg[lg] && Stats.get(G).lg[lg].g) || 0;
        if (games >= 6 && picks.length) {
          const top = picks.slice(0, 5);
          const rising = top.filter(p => Math.round(p.rate * 100) >= 18);
          if (rising.length) {
            const p = rnd(rising);
            const nm = F(p.id);
            const pct = Math.round(p.rate * 100);
            items.push({
              topic: 'meta',
              head: `${League.lgOf(G).name} ${nm} 픽률 ${pct}% — 메타 안착?`,
              body: [
                `리그 집계 ${games}경기 기준 ${nm} 픽률이 ${pct}%로 상위권이다.`,
                `연습·밴픽 단계에서 체크 대상이 되고 있다.`,
                `단순 루머가 아니라 리그 기록에 기반한 동향이다.`
              ],
              v: { ...base(G), team: G.teamName, opp: '', mvp: nm, score: String(pct) }
            });
          }
          /* 특정 팀 픽 편중 */
          const t = rnd(ts);
          const tr = Stats.teamRates(G, lg, t.name);
          const tp = (tr && tr.picks && tr.picks.list) || [];
          if (tp.length && Math.round(tp[0].rate * 100) >= 30) {
            const p = tp[0];
            const pct = Math.round(p.rate * 100);
            items.push({
              topic: 'meta',
              head: `${t.name}, ${F(p.id)} 의존도 ${pct}% — 원툴 논란`,
              body: [
                `${t.name} 경기에서 ${F(p.id)} 픽 비중이 ${pct}%에 달한다.`,
                `숙련 픽이면 강점이지만, 밴 당하면 조합이 흔들린다는 지적이 나온다.`,
                `상대 팀 밴픽에서 최우선 견제 대상으로 꼽힐 전망이다.`
              ],
              v: { ...base(G), team: t.name, opp: G.teamName, mvp: F(p.id), score: String(pct) }
            });
          }
        }
      }
    } catch (e) { /* stats 없으면 아래 일반 가십만 */ }

    /* 2) 인터뷰 / 라이벌 루머 (데이터 무관, 댓글은 주제에 맞게) */
    {
      const t = rnd(ts);
      items.push({
        topic: 'interview',
        head: `${t.name} 감독 인터뷰 "목표는 우승뿐"`,
        body: [
          `${t.name} 감독이 공식 인터뷰에서 우승을 목표로 내걸었다.`,
          `선수 기용·밴픽 방향에 대한 구체적 언급은 없어 해석이 분분하다.`,
          `커뮤니티 반응은 "말은 누구나 한다" 쪽이 우세하다.`
        ],
        v: { ...base(G), team: G.teamName, opp: t.name, mvp: '', score: '' }
      });
      items.push({
        topic: 'rivalry',
        head: `${G.teamName}·${t.name} 관련 루머에 팬덤 반응 분분`,
        body: [
          `양 팀 팬 커뮤니티를 중심으로 출처 불명의 루머가 돌고 있다.`,
          `구단 차원의 공식 입장은 아직 없다.`,
          `라이벌 감성이 섞이면서 감정적 댓글이 늘고 있다.`
        ],
        v: { ...base(G), team: G.teamName, opp: t.name, mvp: '', score: '' }
      });
    }

    /* 3) 연습 영상 가십 — 실제 상위 픽 챔프를 소재로 */
    {
      let fid = rnd(Object.keys(CONFIG.fighters));
      try {
        if (typeof Stats !== 'undefined' && Stats.topBy) {
          const top = Stats.topBy(G, 'g', 5);
          if (top && top.length) fid = rnd(top).id || fid;
        }
      } catch (e) {}
      const t = rnd(ts);
      items.push({
        topic: 'leak',
        head: `[가십] ${t.name} ${F(fid)} 연습 영상 유출 의혹`,
        body: [
          `${t.name} 연습실로 추정되는 영상에서 ${F(fid)} 동선이 포착됐다는 주장이 나왔다.`,
          `진위는 확인되지 않았고, 구단 측 해명은 없다.`,
          `실전 반영 여부와 별개로 밴픽 견제 목록에 오를 가능성은 있다.`
        ],
        v: { ...base(G), team: t.name, opp: G.teamName, mvp: F(fid), score: '' }
      });
    }

    /* 4) 파워랭킹 칼럼 — 실제 순위표 기반 */
    try {
      const rows = League.sorted(G), me = League.rankOf(G, 'player');
      if (rows.length >= 4 && G.league.round >= 2) {
        const top = rows.slice(0, 5);
        items.push({
          topic: 'power',
          head: `[파워랭킹] ${top[0].name} 1위 — ${G.teamName} ${me}위`,
          body: [`${League.lgOf(G).name} ${G.league.round}라운드 기준 파워랭킹이 공개됐다.`, ...top.map((t, i) => `${i + 1}위 ${t.name} (${t.w}승 ${t.d}무 ${t.l}패)`),
            me > 5 ? `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위로 상위권 추격이 필요하다는 평.` : `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위에 이름을 올렸다.`],
          v: { ...base(G), team: G.teamName, opp: top[0].name, mvp: '', score: '' }
        });
      }
    } catch (e) {}

    /* 5) 팬덤 소식 */
    {
      const b = base(G);
      items.push({
        topic: 'fanfest',
        head: `${G.teamName} 팬들, 응원 현수막·플래카드로 화제`,
        body: [
          `${G.teamName} 팬 커뮤니티가 다음 경기에 맞춰 응원 현수막을 준비하고 있다.`,
          b.star ? `${b.star} 선수 이름이 들어간 플래카드가 특히 눈길을 끈다.` : '선수단 이름을 딴 응원 문구가 인기다.',
          '구단 측은 응원 문화에 감사를 전했다.'
        ],
        v: { ...b, team: G.teamName, opp: '', mvp: '', score: '' }
      });
    }

    /* 6) 선수 조명 — 주력 파이터 */
    try {
      const line = ((G.club && G.club.lineup) || []).filter(Boolean).map(id => Pros.get(G, id)).filter(p => p && p.nick && p.favs && p.favs.length);
      if (line.length) {
        const p = rnd(line), fav = p.favs[0], r = (CONFIG.fighters[fav] || {}).role;
        items.push({
          topic: 'spot',
          head: `[선수 조명] ${p.nick}, 시그니처 ${F(fav)} — 팬들이 꼽은 주력 카드`,
          body: [
            `${G.teamName} ${p.nick} 선수의 주력 카드는 ${F(fav)}.${r ? ` 역할군은 ${ROLE[r] || r}.` : ''}`,
            '숙련도가 높은 만큼 상대 밴 우선순위에 오를 가능성도 거론된다.',
            '팬 커뮤니티에서는 "이 픽은 믿고 본다"는 반응이 이어졌다.'
          ],
          v: { ...base(G), team: G.teamName, star: p.nick, opp: '', mvp: F(fav), score: '' }
        });
      }
    } catch (e) {}

    const it = rnd(items);
    return mk(G, date, 'gossip', 'league', it.head, it.body, EV[it.topic] ? eventComments(it.topic, it.v, 6) : topicComments(it.topic, it.v, 6), { topic: it.topic });
  }

  function sponsorOffer(G, offer, date) {
    const money = Pros.money(offer.amount);
    const v = { team: G.teamName, opp: offer.brand, mvp: '', score: money, money, tier: offer.tier, rep: offer.rep };
    return mk(G, date, 'gossip', 'me',
      `[스폰서] ${offer.brand}, ${G.teamName}에 ${offer.tier} 제안`,
      [
        `평판 ${offer.rep} 구단으로 평가받으며 ${offer.brand} 측이 ${offer.tier} 계약을 타진했다.`,
        `제안 금액 ${money}. 구단 관리 화면에서 수락/거절할 수 있다.`,
        '브랜드 노출 조건과 계약 기간은 비공개. 커뮤니티는 금액·타이밍에 집중하는 분위기다.'
      ],
      topicComments('sponsor_offer', v, 6),
      { hot: true, sponsorId: offer.id, topic: 'sponsor' }
    );
  }
  function sponsorDeal(G, offer, accepted, date) {
    const money = Pros.money(offer.amount);
    const v = { team: G.teamName, opp: offer.brand, mvp: '', score: money, money, tier: offer.tier, rep: offer.rep };
    if (accepted) {
      return mk(G, date, 'gossip', 'me',
        `${G.teamName}, ${offer.brand} ${offer.tier} 계약 체결 (+${money})`,
        [
          `${offer.brand}와 공식 계약을 맺었다.`,
          `계약금 ${money}이 구단 자금에 입금됐다.`,
          `${offer.tier} 등급 스폰서로, 시즌 운영 자금에 바로 반영된다.`
        ],
        topicComments('sponsor_yes', v, 6),
        { hot: true, topic: 'sponsor' }
      );
    }
    return mk(G, date, 'gossip', 'me',
      `${G.teamName}, ${offer.brand} ${offer.tier} 제안 거절`,
      [
        `${offer.brand}의 ${offer.tier} 제안(${money})을 거절했다.`,
        '구단 측은 구체적 사유를 밝히지 않았다.',
        '단기 자금보다 조건·이미지 문제를 봤다는 해석이 나온다.'
      ],
      topicComments('sponsor_no', v, 5),
      { topic: 'sponsor' }
    );
  }
  return {
    preview, draft, result, analysis, afterRound, tourStart, tourRound, tourEnd,
    seasonEnd, seasonStart, halfEnd, gossip, sponsorOffer, sponsorDeal, TONES,
    ensureRep, repLabel, shiftRep, ensureProMood
  };
})();


/* ================================================================== */
/* ▼▼ scout-offers */
/* ================================================================== */
/* scout.js — 시즌 종료 스카웃 제안: 감독 평판 + 시즌 성적(리그 순위 · 플레이오프 · MSI · 월드)으로 0~3팀의 제안이 옵니다.
   - 제안이 없으면 현재 팀 잔류만 가능합니다. 제안이 있으면 제안 온 팀 또는 현재 팀 잔류 중에서만 고를 수 있습니다.
   - 구단 등급(1~5)은 팀 이름으로 고정 산출되므로 리그가 같아도 팀마다 격이 다릅니다. */

const Scout = (() => {
  const { clamp } = Util;
  const LG = () => CONFIG.leagues;
  const lgIdx = id => Math.max(0, LG().findIndex(l => l.id === id));
  const TEAM_MUL = [0.9, 0.95, 1, 1.08, 1.16];                    // 구단 등급 1~5 → 구단주 지급 배율
  const TIER_LABEL = ['소규모 구단', '중소 구단', '중견 구단', '명문 구단', '최상위 구단'];

  /* 팀 이름 → 구단 등급 (같은 팀은 언제나 같은 등급) */
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  function teamTier(lgId, name) {
    const lg = LG().find(l => l.id === lgId); if (!lg) return 3;
    const ranked = lg.teams.map(n => ({ n, h: hash(lgId + '|' + n) })).sort((a, b) => a.h - b.h);   // 리그 안에서 5등급이 고르게 분포
    const i = ranked.findIndex(x => x.n === name); if (i < 0) return 3;
    return Math.min(5, 1 + Math.floor(i * 5 / ranked.length));
  }
  const teamMul = (lgId, name) => TEAM_MUL[teamTier(lgId, name) - 1] || 1;
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  /* 리그·구단 수준을 합친 0~100 점수 (리그 70% + 구단 30%) */
  const clubLevel = (lgId, name) => (lgIdx(lgId) / (LG().length - 1)) * 70 + ((teamTier(lgId, name) - 1) / 4) * 30;

  /* 국제대회/플레이오프 성적: { in, champ, depth(0~1) } */
  function tourResult(t) {
    if (!t || !t.seeds || !t.seeds.includes('player')) return { in: false, champ: false, depth: 0 };
    if (t.champion === 'player') return { in: true, champ: true, depth: 1 };
    let last = 0;
    t.rounds.forEach((rd, i) => { if (rd.some(m => m.a === 'player' || m.b === 'player')) last = i; });
    return { in: true, champ: false, depth: Math.min(0.95, (last + 1) / Math.max(1, t.rounds.length)) };
  }

  /* 선수단 전력 점수(0~10): 주전 3명의 평균 능력치를 C급 하한 ~ S급 상한 구간에 대응 */
  function squadPts(G) {
    try {
      const ovr = ((G.club && G.club.roster) || []).map(id => Pros.get(G, id)).filter(Boolean).map(p => p.ovr).sort((a, b) => b - a).slice(0, 3);
      if (!ovr.length) return 0;
      const g = CONFIG.pro.grades, lo = g.C.ovr[0], hi = g.S.ovr[1];
      return clamp((ovr.reduce((a, b) => a + b, 0) / ovr.length - lo) / Math.max(1, hi - lo), 0, 1) * 10;
    } catch (e) { return 0; }
  }

  /* 감독 가치(0~100): 우승 실적이 가장 크게 반영됩니다.
     평판은 최대 25점, 정규시즌 순위 최대 20점이고, 리그(플레이오프) 우승 28 · MSI 우승 24 · 월드 우승 36점이 붙습니다. 성적 합계에는 0.9를 곱합니다.
     우승이 하나도 없으면 상한 62점(최대 2팀), 우승 1회는 상한 85점이라 3팀 제안은 우승을 여러 번 해야 나옵니다. */
  function merit(G) {
    const rank = League.rankOf(G, 'player'), rep = (G.rep && typeof G.rep.v === 'number') ? G.rep.v : 50;
    const rankPts = [26, 22, 18, 14, 10, 7, 5, 3.5, 2, 1, 0, 0][Math.max(0, Math.min(11, rank - 1))];
    const po = tourResult(G.playoff), ms = tourResult(G.msi), wd = tourResult(G.worlds);
    let perf = rankPts + squadPts(G);                              // 정규시즌 순위 + 선수단 전력(최대 10점)
    if (po.in) perf += po.champ ? 28 : Math.round(po.depth * 4);
    if (ms.in) perf += ms.champ ? 24 : 2 + Math.round(ms.depth * 3);
    if (wd.in) perf += wd.champ ? 36 : 4 + Math.round(wd.depth * 6);
    const titles = [po.champ ? '리그 우승' : null, ms.champ ? 'MSI 우승' : null, wd.champ ? '월드 챔피언십 우승' : null].filter(Boolean);
    let val = Math.round(rep * 0.25 + perf * 0.9);
    val = Math.min(val, titles.length === 0 ? (rank <= 2 ? 70 : 62) : titles.length === 1 ? 85 : 100);   // 우승이 없어도 상위권이면 상한을 조금 높임
    return { value: Math.max(0, Math.min(100, val)), rank, rep, perf, titles };
  }

  function offerCount(m, rank, rep) {
    if (rank >= 11 && rep < 40) return 0;                         // 최하위권 + 나쁜 평판은 제안 없음
    const v = m.value, two = (a, b) => a + (Math.random() < 0.5 ? 0 : b - a);
    let n;
    if (v < 18) n = 0;
    else if (v < 40) n = two(2, 3);
    else if (v < 55) n = two(3, 4);
    else if (v < 68) n = two(4, 5);
    else n = two(5, 6);                                           // 일반적으로 5~6팀이 제안
    const floor = (m.titles.length >= 1 || rank <= 3) ? two(5, 6) : rank <= 5 ? 3 : 0;   // 우승·상위권은 5~6팀 보장
    return Math.max(n, floor);
  }

  /* 제안 생성: 감독 가치에 가까운 수준의 팀이 가중 추첨됩니다 (현재 팀은 제외).
     성적이 좋을수록 상위 구단까지 후보가 넓어지고, 상위권 감독은 더 높은 리그의 제안이 최소 1팀 포함됩니다.
     승격 단계 제한은 없습니다 — 성적만 받쳐주면 몇 단계 위 리그의 팀이든 제안이 올 수 있습니다. */
  function generate(G) {
    const m = merit(G), n = offerCount(m, m.rank, m.rep), ord = CONFIG.club.promotion.order, curI = ord.indexOf(G.leagueId);
    const elite = m.value >= 88 || m.titles.length >= 2 || (m.titles.length >= 1 && m.rank <= 2 && m.value >= 80);
    const stretch = 12 + clamp((m.value - 50) * 0.5, 0, 25);
    const pool = [], all = [];
    LG().forEach(l => l.teams.forEach((name, i) => {
      if (l.id === G.leagueId && name === G.baseTeam) return;
      const li = ord.indexOf(l.id);
      const lv = clubLevel(l.id, name), up = li > curI, c = { lg: l.id, team: name, i, level: lv, up };
      all.push(c);
      if (lv > m.value + stretch || lv < m.value - 50) return;
      // 상위 리그는 멀리 떨어질수록 조금씩 드물게
      c.w = up ? (Math.exp(-Math.pow((lv - (m.value + 3)) / 22, 2)) + 0.03) * Math.pow(0.7, li - curI - 1) : Math.exp(-Math.pow((lv - (m.value - 5)) / 18, 2)) + 0.02;
      pool.push(c);
    }));
    const draw = list => {
      const sum = list.reduce((a, x) => a + x.w, 0); let r = Math.random() * sum, k = 0;
      for (; k < list.length - 1; k++) { r -= list[k].w; if (r <= 0) break; }
      const c = list.splice(k, 1)[0], pi = pool.indexOf(c); if (pi >= 0) pool.splice(pi, 1);
      return c;
    };
    const picked = [];
    const upPool = pool.filter(x => x.up);
    const forceUp = n > 0 && upPool.length && (elite || (m.value >= 35 && m.rank <= 4 && Math.random() < clamp((m.value - 45) / 35 + (m.rank <= 2 ? 0.45 : 0), 0, 1)));
    if (forceUp) {                                                   // 상위 리그 제안 슬롯 (정상급 감독·제안 4팀 이상이면 2팀)
      picked.push(draw(upPool));
      if ((elite || m.value >= 70) && n >= 4 && upPool.length) picked.push(draw(upPool));
    }
    while (picked.length < n && pool.length) picked.push(draw(pool));
    if (picked.length < n) {                                          // 후보가 모자라면 수준이 가장 가까운 팀으로 보충
      all.filter(c => !picked.includes(c)).sort((a, b) => Math.abs(a.level - (m.value - 5)) - Math.abs(b.level - (m.value - 5)))
        .slice(0, n - picked.length).forEach(c => picked.push(c));
    }
        /* 성적이 좋으면(감독 평가 55점↑ · 3위 이내 · 우승 경험) 모든 리그에서 최소 1팀은 제안 보장
       — 하위 리그·하위 팀이어도 해당 리그에서 내 수준과 가장 가까운 팀이 온다 */
    const good = m.value >= 55 || m.rank <= 3 || m.titles.length >= 1;
    if (good) LG().forEach(l => {
      if (picked.some(c => c.lg === l.id)) return;
      const tgt = m.value - 5;
      const c = all.filter(x => x.lg === l.id && !picked.includes(x))
        .sort((a, b) => Math.abs(a.level - tgt) - Math.abs(b.level - tgt) || Math.random() - 0.5)[0];
      if (c) picked.push(c);
    });
    const offers = picked.map(c => ({ lg: c.lg, team: c.team, i: c.i, tier: teamTier(c.lg, c.team), level: Math.round(c.level), up: !!c.up }));
    offers.sort((a, b) => b.level - a.level);
    G.scout = { season: G.season, merit: m.value, rank: m.rank, rep: m.rep, titles: m.titles, offers, done: false };
    return G.scout;
  }

  /* 구단주 지급 기준값(4위 기준 정규시즌 보너스 포함, 평판·트로피 보너스 제외) — 제안 카드에 표시 */
  function payPreview(lgId, name) {
    const lg = LG().find(l => l.id === lgId), o = CONFIG.club.owner, mul = (o.leagueMul[lg.diff] || 1) * teamMul(lgId, name);
    return { base: Math.round(o.base * mul), rank4: Math.round((o.rank[3] || 0) * mul), mul: Math.round(mul * 100) / 100, funds: CONFIG.club.startFunds[lg.diff] || CONFIG.club.startFunds.normal };
  }

  /* 선택 가능한 팀인지 검사 — 시즌 종료 상태에서는 제안 온 팀 또는 현재 팀만 허용 */
  function allowed(G, lgId, name) {
    if (!G) return true;                                           // 첫 부임: 자유 선택
    if (G.phase !== 'seasonEnd') return false;
    if (lgId === G.leagueId && name === G.baseTeam) return true;   // 잔류
    const s = G.scout; return !!(s && !s.done && s.offers.some(o => o.lg === lgId && o.team === name));
  }
  const ensure = G => { if (G && G.phase === 'seasonEnd' && !G.scout) generate(G); return G && G.scout; };

  const C = () => CONFIG.scout;
  const FDX = id => CONFIG.fighters[id];
  const avgOf = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);

  const favOf = t => {
    const a = (t.fav || []).filter(f => FDX(f) && !FDX(f).boss);
    CONFIG.fighterOrder.forEach(f => { if (a.length < 3 && FDX(f) && !FDX(f).boss && !a.includes(f)) a.push(f); });
    return a.slice(0, 3);
  };
  const gradeOvr = g => { const r = CONFIG.pro.grades[g] || CONFIG.pro.grades.B; return (r.ovr[0] + r.ovr[1]) / 2; };
  const powerOf = (G, id) => { const b = League.brainsOf(G, id); return b && b.length ? avgOf(b.map(gradeOvr)) : null; };

  function skillAvg(G, id) {
    const m = League.moodsOf(G, id);
    if (!m || !m.length) return null;
    const out = {};
    CONFIG.pro.skills.forEach(s => { const v = m.filter(x => x.sk).map(x => x.sk[s.id]); out[s.id] = v.length ? avgOf(v) : null; });
    return Object.values(out).some(v => v == null) ? null : out;
  }

  function strengths(sk) {
    if (!sk) return { strong: [], weak: [] };
    const mean = avgOf(Object.values(sk)), list = CONFIG.pro.skills.map(s => ({ ...s, v: sk[s.id], d: sk[s.id] - mean })).sort((a, b) => b.d - a.d);
    return { strong: list.slice(0, 2).filter(x => x.d >= C().skillGap), weak: list.slice(-1).filter(x => x.d <= -C().skillGap) };
  }

  function optName(cat, v) {
    const c = CONFIG.tactics.team.find(x => x.id === cat), o = c && c.options.find(x => x.id === v);
    return { cat: c ? c.name : cat, name: o ? o.name : v, desc: o ? o.desc : '' };
  }

  function proNotes(G, t) {
    const out = [];
    (t.pros || []).forEach(pid => {
      const p = Pros.get(G, pid); if (!p) return;
      const R = C().risk;
      if (p.mental < R.mental) out.push(`${p.nick}: 멘탈이 불안합니다`);
      if (p.form < R.form) out.push(`${p.nick}: 폼이 낮습니다`);
      if (p.trouble >= R.trouble) out.push(`${p.nick}: 트러블 성향이 있습니다`);
      if (p.slack >= R.slack) out.push(`${p.nick}: 태업 성향이 있습니다`);
    });
    return out;
  }

  const kindOf = f => (f.role === 'assassin' ? 'asn' : f.ai && f.ai.backline ? 'back' : f.role === 'guardian' ? 'guard' : f.ai && f.ai.front ? 'front' : 'mid');
  function compOf(ids) {
    const fs = ids.map(FDX).filter(Boolean); if (!fs.length) return null;
    const n = k => fs.filter(f => kindOf(f) === k).length;
    return { n: fs.length, asn: n('asn') / 1.5, back: n('back') / 1.5, front: (n('front') + n('guard')) / 1.5, range: avgOf(fs.map(f => (f.stats && f.stats.range) || 8)) };
  }
  const tiltOf = (m, R) => (m && m.length ? m.filter(x => x.mental < R.mental || x.form < R.form).length / m.length : 0);
  const trblOf = (m, R) => (m && m.length ? m.filter(x => x.trouble >= R.trouble || x.slack >= R.slack).length / m.length : 0);

  function features(G, t, S, o) {
    const K = C(), R = K.risk, em = { avoid: -1, careful: -0.6, balanced: 0, aggressive: 0.7, allout: 1 }, pm = { home: -1, center: 0, press: 1 }, sm = { split: 1, auto: 0, duo: 0, group: -1 };
    const dm = { early: 1, normal: 0, full: -1 }, bm = { yield: -1, smart: 0, steal: 0.7, contest: 1 };
    const lv = Object.keys(CONFIG.ai.levels), li = lv.indexOf(o.level), raw = {}, F = {};
    const sk = k => { if (!o.sOpp || !o.sMe) return 0; raw[k] = Math.round(o.sMe[k] - o.sOpp[k]); return clamp(raw[k] / K.scale.skill, -1.5, 1.5); };
    raw.adv = o.gap;
    Object.assign(F, {
      adv: o.gap == null ? 0 : clamp(o.gap / K.scale.gap, -1.5, 1.5),
      oppAggro: em[S.engage && S.engage[0]] || 0, oppPress: pm[S.zone && S.zone[0]] || 0, oppSplit: sm[S.formation && S.formation[0]] || 0, oppEarly: dm[S.deposit && S.deposit[0]] || 0, oppBoss: bm[S.boss && S.boss[0]] || 0,
      oppAsn: o.cOpp ? o.cOpp.asn : 0, oppBack: o.cOpp ? o.cOpp.back : 0, oppFront: o.cOpp ? o.cOpp.front : 0,
      myAsn: o.cMe ? o.cMe.asn : 0, myBack: o.cMe ? o.cMe.back : 0, myFront: o.cMe ? o.cMe.front : 0,
      rng: o.cOpp && o.cMe ? clamp((o.cMe.range - o.cOpp.range) / 10, -1.2, 1.2) : 0,
      eAim: sk('aim'), eJudge: sk('judge'), eFight: sk('fight'), eReact: sk('react'), ePosn: sk('posn'), eUlt: sk('ult'), eObj: sk('obj'), eTeam: sk('team'), eClutch: sk('clutch'),
      tiltMy: tiltOf(o.mMe, R), tiltOpp: tiltOf(o.mOpp, R), trblMy: trblOf(o.mMe, R), lvF: lv.length > 1 && li >= 0 ? li / (lv.length - 1) * 2 - 1 : 0
    });
    return { F, raw };
  }

  /* 스킬 구성 보정: 돌진 성향·능력치 우위만으로 적극 운영을 고르지 않도록, 제어·탈출·체력·전열 같은 실제 구성으로 교전 적합도를 가감 */
  const hpSum = ids => ids.reduce((a, i) => a + ((FDX(i) && FDX(i).stats && FDX(i).stats.hp) || 0), 0);
  function kitCtx(my, opp) {
    my = (my || []).filter(FDX); opp = (opp || []).filter(FDX); if (!my.length || !opp.length) return null;
    const M = Draft.kitSum(my, null, []), O = Draft.kitSum(opp, null, []), fs = my.map(Draft.feat), hr = hpSum(my) / Math.max(1, hpSum(opp)), R = [], E = [];
    const rk = (v, t) => R.push({ v, t }), ed = (v, t) => E.push({ v, t }), w = (ids, k) => Analyst.who(ids, k);
    if (O.cc >= 2.5 && M.esc + M.shield < 1) rk(0.5, `상대 제어(${w(opp, 'cc')})에 맞설 탈출·보호막이 없어 먼저 붙으면 잡힙니다`);
    if (O.gap >= 2 && fs.some(f => f.back && f.hp < 780) && M.peel + M.shield + M.cc < 1.5) rk(0.5, `상대 돌진(${w(opp, 'gap')})에 우리 후열이 약해, 앞으로 나가면 후열이 먼저 터집니다`);
    if (hr < 0.9) rk(0.4, `총 체력이 상대의 ${Math.round(hr * 100)}%라 정면 교전이 길어지면 밀립니다`);
    if (O.heal + O.shield >= 2.5 && M.fin + M.anti < 1) rk(0.35, `상대 회복·보호막(${w(opp, 'heal') || w(opp, 'shield')})이 두터운데 결정타·치유 감소가 없어 딜이 소모됩니다`);
    if (!fs.some(f => f.front || f.tank)) rk(0.4, '우리 조합에 전열이 없어 교전 시작과 함께 후열이 노출됩니다');
    if (M.cc < 1) rk(0.3, '우리 제어 스킬이 거의 없어 붙어도 상대를 묶지 못합니다');
    if (M.cc >= 2.5 && O.esc + O.shield < 1) ed(0.5, `우리 제어(${w(my, 'cc')})에 비해 상대 탈출·보호막이 없어 잡으면 확실하게 잡힙니다`);
    if (M.gap >= 1.5 && M.cc >= 1.5) ed(0.3, '돌진과 제어를 모두 갖춰 붙은 뒤 잡아낼 수 있습니다');
    if (M.esc + M.shield >= 1.5 && O.cc >= 2.5) ed(0.3, `상대 제어를 우리 탈출·보호막(${w(my, 'esc') || w(my, 'shield')})으로 흘릴 수 있습니다`);
    if (O.heal + O.shield >= 2.5 && M.fin + M.anti >= 1) ed(0.3, `상대 회복·보호막을 ${w(my, 'anti') || w(my, 'fin')}으로 끊을 수 있습니다`);
    if (hr > 1.1) ed(0.35, `총 체력이 상대의 ${Math.round(hr * 100)}%로 높아 소모전·정면 교전에 유리합니다`);
    const sum = l => l.reduce((a, x) => a + x.v, 0);
    return { risk: sum(R), edge: sum(E), R, E };
  }
  const ENG = { avoid: -1, careful: -0.6, balanced: 0, aggressive: 0.7, allout: 1 }, ZN = { home: -1, center: 0, press: 1 };
  function kitAdj(axis, opt, k) {
    const s = axis === 'engage' ? ENG[opt] : axis === 'zone' ? ZN[opt] * 0.6 : null;
    if (!k || s == null) return { d: 0, w: [] };
    const dir = k.edge - k.risk; let d = s * dir;
    if (s > 0 && k.edge < 0.5) d -= 0.35 * s;                       // 받쳐주는 구성이 없으면 적극 운영 감점
    return { d, w: (dir >= 0 ? k.E : k.R).map(x => x.t) };
  }

  /* 축마다 모든 옵션의 점수(상대 성향·조합·능력치 격차·컨디션·기록 승률)를 계산해, 현재 설정보다 뚜렷하게 나은 옵션만 근거와 함께 제안 */
  function recommend(F, cur, ctx) {
    const K = C(), M = K.model, data = ctx.data || {}, raw = ctx.raw || {}, cand = [];
    const term = (axis, opt) => { const r = data[axis] && data[axis][opt]; if (!r || !r[0]) return { v: 0 }; const wr = (r[1] + K.prior * 0.5) / (r[0] + K.prior); return { v: (wr - 0.5) * K.dataK, wr, n: r[0] }; };
    const U = (axis, opt) => { const w = M[axis][opt] || {}; let u = (w._ || 0) + term(axis, opt).v + kitAdj(axis, opt, ctx.kit).d; for (const k in w) if (k !== '_') u += w[k] * (F[k] || 0); return u; };
    CONFIG.tactics.team.filter(c => M[c.id]).forEach(c => {
      const now = cur && cur[c.id] ? cur[c.id][0] : c.neutral, nowOk = M[c.id][now] ? now : c.neutral, uNow = U(c.id, nowOk);
      let best = null;
      c.options.filter(o => M[c.id][o.id] && o.id !== now).forEach(o => { const u = U(c.id, o.id); if (!best || u > best.u) best = { o, u }; });
      if (best && best.u - uNow >= K.margin) cand.push({ axis: c.id, cat: c.name, now, nowOk, to: best.o.id, toName: best.o.name, delta: best.u - uNow });
    });
    cand.sort((a, b) => b.delta - a.delta);
    const next = { ...Object.fromEntries(Object.keys(M).map(k => [k, cur && cur[k] ? cur[k][0] : (CONFIG.tactics.team.find(c => c.id === k) || {}).neutral])) }, out = [];
    for (const c of cand) {
      if (out.length >= K.top) break;
      const after = { ...next, [c.axis]: c.to };
      if (K.conflicts.some(([a, b]) => after[a[0]] === a[1] && after[b[0]] === b[1])) continue;
      next[c.axis] = c.to;
      const wT = M[c.axis][c.to] || {}, wN = M[c.axis][c.nowOk] || {}, tT = term(c.axis, c.to), tN = term(c.axis, c.nowOk), cs = [];
      new Set([...Object.keys(wT), ...Object.keys(wN)]).forEach(k => { if (k === '_') return; const v = ((wT[k] || 0) - (wN[k] || 0)) * (F[k] || 0); if (v >= 0.1 && Math.abs(F[k] || 0) >= 0.25 && K.feat[k]) cs.push({ k, v }); });
      if (tT.v - tN.v >= 0.1 && tT.n) cs.push({ k: '_data', v: tT.v - tN.v });
      cs.sort((a, b) => b.v - a.v);
      const kT = kitAdj(c.axis, c.to, ctx.kit), kN = kitAdj(c.axis, c.nowOk, ctx.kit), kw = kT.d - kN.d >= 0.1 ? kT.w.slice(0, 2) : [];
      const why = kw.concat(cs.slice(0, 3).map(({ k }) => {
        if (k === '_data') return `전체 기록상 '${c.toName}' 승률 ${Math.round(tT.wr * 100)}% (${tT.n}경기)`;
        const p = K.feat[k][F[k] > 0 ? 0 : 1] || '';
        return p.replace('{v}', raw[k] != null ? Math.abs(raw[k]) : '');
      })).filter(Boolean).slice(0, 3);
      const conf = ctx.conf * clamp(0.55 + c.delta / 1.6, 0.55, 1), label = conf >= 0.75 ? '높음' : conf >= 0.5 ? '보통' : '참고용';
      const eff = (K.effect[c.axis] || {})[c.to] || '', rk = (K.risk[c.axis] || {})[c.to] || '';
      out.push({ axis: c.axis, to: c.to, cat: c.cat, fromName: optName(c.axis, c.now).name, toName: c.toName, delta: Math.round(c.delta * 100) / 100, conf: Math.round(conf * 100) / 100,
        why: `근거 — ${why.length ? why.join(' · ') : '현재 설정보다 상대 대비 점수가 높음'}<br><small>기대 효과: ${eff}${rk ? ` · 주의: ${rk}` : ''} · 확신도 ${label}</small>` });
    }
    return out;
  }

  /* 건너뛰기 자동 운영: 상대 예상 운영·조합·능력치 격차로 축마다 맞는 옵션을 고름. 전력 우위(adv)는 비중을 줄이고 맹공·보스 적극은 자동으로 고르지 않음 */
  const PLAN = { advK: 0.45, margin: 0.25, ban: { engage: ['allout'], boss: ['contest'] }, axes: ['engage', 'zone', 'formation', 'deposit', 'boss', 'ultT'] };
  function plan(G, oppId, myIds, oppIds, base) {
    const K = C(), M = K.model, t = League.team(G, oppId), level = t.level || League.lgOf(G).diff, S = Draft.aiTeam(level, oppIds, myIds).strategy;
    const sOpp = skillAvg(G, oppId), sMe = skillAvg(G, 'player'), pOpp = powerOf(G, oppId), pMe = powerOf(G, 'player');
    const { F } = features(G, t, S, { gap: pOpp != null && pMe != null ? pMe - pOpp : null, sOpp, sMe, cOpp: compOf(oppIds), cMe: compOf(myIds), mOpp: League.moodsOf(G, oppId), mMe: League.moodsOf(G, 'player'), level });
    F.adv *= PLAN.advK; const kit = kitCtx(myIds, oppIds);
    let data = {}; try { data = Stats.tactics(G).team || {}; } catch (e) { data = {}; }
    const term = (a, o) => { const r = data[a] && data[a][o]; return r && r[0] ? ((r[1] + K.prior * 0.5) / (r[0] + K.prior) - 0.5) * K.dataK : 0; };
    const U = (a, o) => { const w = M[a][o] || {}; let u = (w._ || 0) + term(a, o) + kitAdj(a, o, kit).d; for (const k in w) if (k !== '_') u += w[k] * (F[k] || 0); return u; };
    const st = {}; Object.keys(base || {}).forEach(k => { st[k] = base[k].slice(); });
    const cur = {}; PLAN.axes.forEach(a => { const c = CONFIG.tactics.team.find(x => x.id === a); cur[a] = st[a] ? st[a][0] : c.neutral; });
    const next = { ...cur }, cand = [];
    PLAN.axes.filter(a => M[a]).forEach(a => {
      const c = CONFIG.tactics.team.find(x => x.id === a), now = cur[a], banned = (PLAN.ban[a] || []).includes(now), nowOk = M[a][now] ? now : c.neutral, uNow = U(a, nowOk);
      let best = null; c.options.filter(o => M[a][o.id] && !(PLAN.ban[a] || []).includes(o.id)).forEach(o => { const u = U(a, o.id); if (!best || u > best.u) best = { id: o.id, u }; });
      if (best && best.id !== now && (banned || best.u - uNow >= PLAN.margin)) cand.push({ a, from: now, to: best.id, d: banned ? 9 : best.u - uNow });
    });
    cand.sort((x, y) => y.d - x.d);
    const changes = [];
    cand.forEach(q => {
      const after = { ...next, [q.a]: q.to };
      if (K.conflicts.some(([x, y]) => after[x[0]] === x[1] && after[y[0]] === y[1])) return;
      next[q.a] = q.to; if (st[q.a]) st[q.a][0] = q.to; else st[q.a] = [q.to, 4];
      changes.push(`${optName(q.a, q.from).cat}: ${optName(q.a, q.from).name} → ${optName(q.a, q.to).name}`);
    });
    return { strategy: st, changes };
  }

  function insightsOf(F) {
    return C().insights.filter(x => (x.gte == null || (F[x.f] || 0) >= x.gte) && (x.lte == null || (F[x.f] || 0) <= x.lte)).sort((a, b) => Math.abs(F[b.f] || 0) - Math.abs(F[a.f] || 0)).slice(0, 4).map(x => x.text);
  }

  function analyze(G, id) {
    const t = League.team(G, id); if (!t || !t.name) return null;
    const lg = t.lg || G.leagueId, level = t.level || League.lgOf(G).diff;
    const tr = Stats.teamRates(G, lg, t.name), picks = tr.picks.g >= C().minGames ? tr.picks.list.slice(0, 3) : [];
    const known = picks.map(x => x.id), bans0 = known.length >= 2 ? known.slice(0, 2) : favOf(t).slice(0, 2);
    const oppIds = known.length >= 3 ? known : favOf(t);
    let myIds = [];
    try { myIds = ((G.club && G.club.roster) || []).map(pid => Pros.get(G, pid)).filter(Boolean).sort((a, b) => b.ovr - a.ovr).slice(0, 3).map(p => (p.favs || [])[0]).filter(Boolean); } catch (e) { myIds = []; }
    const ai = Draft.aiTeam(level, oppIds, myIds), S = ai.strategy;
    const strat = ['engage', 'zone', 'formation', 'deposit', 'boss'].filter(k => S[k]).map(k => ({ ...optName(k, S[k][0]), id: S[k][0], key: k }));
    const sOpp = skillAvg(G, id), sMe = skillAvg(G, 'player');
    const pOpp = powerOf(G, id), pMe = powerOf(G, 'player');
    const gap = pOpp != null && pMe != null ? Math.round((pMe - pOpp) * 10) / 10 : null;
    const mOpp = League.moodsOf(G, id), mMe = League.moodsOf(G, 'player'), cOpp = compOf(oppIds), cMe = compOf(myIds);
    const { F, raw } = features(G, t, S, { gap, sOpp, sMe, cOpp, cMe, mOpp, mMe, level });
    let data = {}; try { data = Stats.tactics(G).team || {}; } catch (e) { data = {}; }
    const conf = clamp(1 - (gap == null ? 0.3 : 0) - (!sOpp || !sMe ? 0.2 : 0) - (known.length < 3 ? 0.15 : 0) - (!cMe ? 0.1 : 0), 0.2, 1);
    const kit = kitCtx(myIds, oppIds), rec = recommend({ ...F, adv: F.adv * 0.45 }, G.strategy, { raw, data, conf, kit });
    const banWhy = Analyst.bans(myIds, [...new Set([...oppIds, ...favOf(t), ...known])], 2), matchup = { notes: Analyst.notes(myIds, oppIds), swaps: Analyst.swaps(myIds, oppIds, 2), mine: myIds, theirs: oppIds };
    const all = League.sorted(G), ri = all.findIndex(x => x.id === id);
    const pros = (t.pros || []).map(pid => Pros.get(G, pid)).filter(Boolean).map(p => ({ p, grade: p.grade, role: Pros.roleName(p.role), style: Pros.styleName(p.style), engage: (Pros.engage(p) || {}).name || '' }));
    return { id, name: t.name, comp: { opp: cOpp, me: cMe }, feat: F, tag: League.tag(G, id), level, lv: CONFIG.ai.levels[level], rank: ri >= 0 && (t.lg || G.leagueId) === G.leagueId ? ri + 1 : 0, strat, power: { opp: pOpp, me: pMe, gap }, skill: strengths(sOpp), mySkill: strengths(sMe), pros, notes: proNotes(G, t).concat(insightsOf(F)), bans: banWhy.length ? banWhy.map(x => x.id) : bans0, banWhy, matchup, sample: tr.picks.g, rec };
  }


  return { teamTier, teamMul, stars, TIER_LABEL, merit, generate, payPreview, allowed, ensure, clubLevel, analyze, recommend, plan, optName };
})();

