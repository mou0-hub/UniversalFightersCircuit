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
