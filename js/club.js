/* ================================================================== */
/* club.js — 구단 (선수 데이터 · 이적시장 · 구단 운영 · 관리 화면 · 구장 꾸미기)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. pro-gamers
    2. transfer-market
    3. club-manager
    4. club-market-screens
    5. facility
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ pro-gamers */
/* ================================================================== */
/* pros.js — 프로게이머 데이터: 등급(C~S) · 선호 역할군/캐릭터/플레이 · 멘탈/트러블/태업 · 연봉/계약
   G.pros = { seq, by: { id: pro } } 에 모든 선수(내 선수단·시장·AI 팀)가 들어 있습니다.
   국적: 리그별 leagueMix 비율로 현지/외국인 혼합 (실제 LoL 프로씬처럼). */

const Pros = (() => {
  const P = () => CONFIG.pro;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const { clamp, pick, shuffle } = Util;
  const state = G => (G.pros = G.pros || { seq: 0, by: {} });
  const get = (G, id) => { const p = state(G).by[id]; if (p && p.god) pin(p); else if (p && (p.pot == null || !p.arc)) ensurePot(p); return p; };
  const fighterPool = role => CONFIG.fighterOrder.filter(f => CONFIG.fighters[f] && !CONFIG.fighters[f].boss && (!role || CONFIG.fighters[f].role === role));
  const round10 = n => Math.round(n / 10) * 10;

  function pickNation(lgId) {
    const N = P().names;
    const mix = (N.leagueMix && N.leagueMix[lgId]) || (N.leagueMix && N.leagueMix.kr) || { kr: 1 };
    let r = Math.random(), acc = 0;
    for (const [nat, w] of Object.entries(mix)) {
      acc += w;
      if (r < acc) return nat;
    }
    return Object.keys(mix)[0] || 'kr';
  }

  function nationPool(nat) {
    const N = P().names;
    const local = (N.nation && N.nation[nat]) || (N.nation && N.nation.kr) || {};
    const glob = N.globalNick || N.nick || [], nick = [...(local.nick || []), ...(nat === 'kr' ? glob : glob.filter(n => !/[가-힣]/.test(n)))];
    return {
      nick: nick.length ? nick : ['Pro'],
      sur: local.sur || N.sur || ['Kim'],
      given: local.given || N.given || ['Min'],
      tail: N.tail || ['Jr', 'X', '7', '99'],
      noSpace: !!local.noSpace || nat === 'jp' || nat === 'cn' || nat === 'kr'
    };
  }

  function nickname(G, nat) {
    const pool = nationPool(nat);
    const used = new Set(Object.values(state(G).by).map(p => p.nick));
    for (let i = 0; i < 50; i++) {
      const n = pick(pool.nick) + (Math.random() < 0.22 ? pick(pool.tail) : '');
      if (!used.has(n)) return n;
    }
    return pick(pool.nick) + rnd(2, 99);
  }

  function realName(nat) {
    const pool = nationPool(nat);
    const sep = pool.noSpace ? '' : ' ';
    return pick(pool.sur) + sep + pick(pool.given);
  }

  /* ---------- 세부 능력치 ---------- */
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const seeded = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* 선수 id·닉네임·능력치로 시드를 고정해, 구버전 세이브 선수도 항상 같은 값이 나오고 한 번 만들면 p.sk 에 저장됩니다 */
  function skills(p) {
    if (p.sk) return p.sk;
    const R = seeded(hash(p.id + '|' + p.nick + '|' + p.ovr)), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), cl = v => Math.max(15, Math.min(99, v));
    const ids = P().skills.map(s => s.id), cfg = P().rarity, sk = {};
    if (R() < ((P().skillGen.perfectChance || {})[p.grade] || 0)) {
      ids.forEach(id => { sk[id] = cl(Math.max(cfg.perfectMin, p.ovr + ri(-1, 3))); });          // 완벽한 재능: 약점이 없음
    } else {
      const order = ids.slice().sort(() => R() - 0.5);
      ids.forEach(id => {
        let v = p.ovr + ri(-4, 4);
        if (order.indexOf(id) < 2) v += ri(4, 10);                  // 강점 2개
        else if (order.indexOf(id) < 4) v -= ri(6, 16);             // 약점 2개
        sk[id] = cl(v);
      });
      if (R() < (P().skillGen.specialistChance || 0)) {             // 특화 재능: 등급이 낮아도 한 분야만큼은 돋보이는 선수
        const id = ids[ri(0, ids.length - 1)]; sk[id] = cl(Math.max(sk[id], p.ovr + ri(18, 30)));
      }
      const low = ids.reduce((m, id) => (sk[id] < sk[m] ? id : m), ids[0]);
      if (sk[low] >= cfg.perfectMin) sk[low] = ri(cfg.perfectMin - 8, cfg.perfectMin - 1);   // 일반 선수는 완벽 등급이 되지 않도록
    }
    p.sk = sk; return sk;
  }
  /* 세부 능력치가 없는 선수(국제대회 팀 등)는 등급 평균값을 씁니다 */
  function typical(grade) {
    const g = P().grades[grade] || P().grades.A, v = Math.round((g.ovr[0] + g.ovr[1]) / 2), sk = {};
    P().skills.forEach(s => { sk[s.id] = v; }); return sk;
  }
  function engage(p) {
    const sk = skills(p), vals = Object.values(sk), avg = vals.reduce((s, x) => s + x, 0) / vals.length; let best = null, bs = -1e9;
    P().engage.forEach(e => { const sc = Object.entries(e.w).reduce((s, [k, w]) => s + ((sk[k] || 0) - avg) * w, 0); if (sc > bs) { bs = sc; best = e; } });
    return best;
  }
  function rarity(p) {
    const sk = skills(p), v = Object.values(sk), cfg = P().rarity, avg = v.reduce((s, x) => s + x, 0) / v.length;
    if (Math.min(...v) >= cfg.perfectMin) return { id: 'perfect', name: '완벽한 재능', icon: '✨' };
    if (avg >= cfg.aceAvg) return { id: 'ace', name: '에이스', icon: '👑' };
    return null;
  }

  /* ---------- 잠재력 / 성장 ---------- */
  function pickArc(R) {
    const arcs = P().arcs, tot = arcs.reduce((t, a) => t + a.w, 0); let r = R() * tot;
    for (const a of arcs) { r -= a.w; if (r <= 0) return a; }
    return arcs[0];
  }
  const arcOf = p => P().arcs.find(a => a.id === p.arc) || P().arcs[0];
  function ensureArc(p) {
    if (p.arc) return;
    const R = seeded(hash(p.id + '|arc|' + p.nick)); p.arc = pickArc(R).id; p.shx = Math.floor(R() * 5) - 2;
  }
  function potFor(ovr, age, R, arc) {
    const cfg = P().potential, row = cfg.gap.find(a => age <= a[0]) || cfg.gap[cfg.gap.length - 1], lo = row[1][0], hi = row[1][1];
    let gap = lo + Math.floor(R() * (hi - lo + 1)); gap = Math.round(gap * (arc ? arc.potMul : 1));
    if (R() < cfg.gemChance) gap = Math.round(gap * cfg.gemMul);
    return Math.min(cfg.cap, Math.max(ovr, ovr + gap));
  }
  /* 전설의 원석: 낮은 등급의 어린 선수가 아주 드물게 S급 잠재력을 가짐 (해당 없으면 null) */
  function legendPot(grade, age, R) {
    const L = P().potential.legend;
    if (!L || !L.grades.includes(grade) || age > L.maxAge || R() >= L.chance) return null;
    return L.pot[0] + Math.floor(R() * (L.pot[1] - L.pot[0] + 1));
  }
  function ensurePot(p) {
    ensureArc(p);
    if (p.pot != null && p.pot >= p.ovr) return p.pot;
    const lp = legendPot(p.grade, p.age || 24, seeded(hash(p.id + '|legend|' + p.ovr)));
    if (lp != null) p.legend = true;
    p.pot = lp != null ? Math.min(P().potential.cap, Math.max(p.ovr, lp)) : potFor(p.ovr, p.age || 24, seeded(hash(p.id + '|pot|' + p.ovr)), arcOf(p));
    return p.pot;
  }
  const premium = p => Math.min(P().potential.premiumMax, Math.max(0, (p.pot || p.ovr) - p.ovr) * P().potential.premium);
  function marketSalary(p) {
    const gr = P().grades[p.grade], t = clamp((p.ovr - gr.ovr[0]) / Math.max(1, gr.ovr[1] - gr.ovr[0]), 0, 1);
    return round10((gr.salary[0] + (gr.salary[1] - gr.salary[0]) * (0.75 * t + 0.125)) * (1 + premium(p)));
  }
  function develop(G, p, ctx = {}) {
    if (p.god) { pin(p); return { id: p.id, nick: p.nick, age: p.age, from: p.ovr, to: p.ovr, d: 0, pot: p.pot, grade: p.grade, oldGrade: p.grade, promoted: false, note: '' }; }
    ensurePot(p); skills(p);
    const D = P().growth, share = ctx.share == null ? 0.5 : ctx.share, from = p.ovr, oldGrade = p.grade;
    const arc = arcOf(p), eff = p.age - arc.shift - (p.shx || 0);
    const range = (D.age.find(a => eff <= a[0]) || D.age[D.age.length - 1])[1];
    let d = range[0] + Math.random() * (range[1] - range[0]), note = '';
    if (d > 0) d *= arc.up; else d *= arc.down;
    if (arc.vol) d += (Math.random() * 2 - 1) * arc.vol;
    for (const sp of arc.spikes) {
      if (p.age >= sp.ages[0] && p.age <= sp.ages[1] && Math.random() < sp.chance) {
        const jump = sp.d[0] + Math.random() * (sp.d[1] - sp.d[0]); d += jump;
        if (jump > 0) { p.pot = Math.min(99, Math.max(p.pot, Math.round(p.ovr + d))); note = '폭발적 성장!'; } else note = '급격한 하락';
        break;
      }
    }
    if (d > 0) {
      if (G.club && (G.club.roster || []).includes(p.id)) d *= 1 + Facility.fx(G).grow;                 // 매니저 육성 보너스
      d *= share >= D.playHi ? D.playHiMul : share < D.playLo ? D.playLoMul : 1;
      if (ctx.rank && ctx.rank <= D.rankTop) d *= D.rankTopMul; else if (ctx.rank && ctx.rank >= D.rankLow) d *= D.rankLowMul;
      if (p.mental >= D.mentalHi) d *= D.mentalHiMul;
      if (p.legend) d *= (P().potential.legend || {}).growMul || 1;                              // 전설의 원석 성장 가속
    } else if (share < D.playLo && eff >= 30) d -= 0.5;
    const fl = Math.floor(d); d = fl + (Math.random() < d - fl ? 1 : 0);
    let to = p.ovr + d; if (d > 0) to = Math.min(to, p.pot); to = clamp(to, 20, 99);
    d = to - p.ovr; p.ovr = to; p.dev = d;
    if (d !== 0) { const sk = p.sk; Object.keys(sk).forEach(id => { sk[id] = clamp(sk[id] + d + (Math.random() < 0.4 ? rnd(-1, 1) : 0), 15, 99); }); }
    p.sn = (p.sn || 0) + 1;
    p.pot = Math.max(p.ovr, eff >= 27 ? p.pot - 1 : p.pot);
    let promoted = false;
    const order = ['C', 'B', 'A', 'S'], nx = order[order.indexOf(p.grade) + 1];
    if (nx && p.ovr >= P().grades[nx].ovr[0] + D.promoteMargin && Math.random() < D.promoteChance) {
      p.grade = nx; if (!(G.club && (G.club.roster || []).includes(p.id))) p.salary = Math.max(p.salary, P().grades[nx].salary[0]); promoted = true;      // 내 선수는 승급해도 연봉 유지
    }
    return { id: p.id, nick: p.nick, age: p.age, from, to: p.ovr, d, pot: p.pot, grade: p.grade, oldGrade, promoted, note };
  }

  function gen(G, grade, opts = {}) {
    const st = state(G), gr = P().grades[grade], id = 'p' + (++st.seq);
    const lgId = opts.lg || G.leagueId || 'kr';
    const nat = opts.nation || pickNation(lgId);
    const role = opts.role || pick(Object.keys(CONFIG.roles)), pool = fighterPool(role);
    const favs = shuffle(pool.slice()).slice(0, 2); const other = pick(fighterPool().filter(f => !favs.includes(f))); if (other) favs.push(other);
    const ovr = rnd(gr.ovr[0], gr.ovr[1]), t = (ovr - gr.ovr[0]) / Math.max(1, gr.ovr[1] - gr.ovr[0]);
    const troubleMaker = Math.random() < 0.14, slacker = Math.random() < 0.12;
    const age = opts.age || rnd(17, 30), arc = pickArc(Math.random), lp = legendPot(grade, age, Math.random), pot = lp != null ? Math.min(P().potential.cap, Math.max(ovr, lp)) : potFor(ovr, age, Math.random, arc);
    const pro = {
      id, nick: nickname(G, nat), real: realName(nat), nation: nat,
      age, grade, ovr, pot, legend: lp != null, arc: arc.id, shx: rnd(-2, 2), sn: 0,
      role, favs, style: pick(P().styles).id,
      mental: rnd(62, 95), form: rnd(48, 68), trouble: troubleMaker ? rnd(60, 92) : rnd(0, 34), slack: slacker ? rnd(60, 92) : rnd(0, 34),
      salary: round10((gr.salary[0] + (gr.salary[1] - gr.salary[0]) * (0.75 * t + 0.25 * Math.random())) * (1 + Math.min(P().potential.premiumMax, (pot - ovr) * P().potential.premium))), years: rnd(P().contract[0], P().contract[1]),
      team: null, listed: false, fee: 0, games: 0, wins: 0, sg: 0, sw: 0, tn: 0
    };
    skills(pro); st.by[id] = pro; return pro;
  }
  /* ---------- SSS(god) 선수: 시험·데이터 수집용. 계약 무제한 · 나이 고정 · 능력치 최대 · 캡 제외 · 만족도/폼 최상 ----------
     p.god 가 true 면 Pros.get() 이 읽힐 때마다 아래 값으로 복원하므로, 어디서 건드려도 다음 접근에서 원상복구됩니다. */
  function pin(p) {
    p.god = true; p.ovr = 99; p.pot = 99; p.age = 22; p.years = 9999; p.salary = 0;
    p.form = 100; p.mental = 100; p.trouble = 0; p.slack = 0; p.moodAdj = 100; p.dev = 0; p.refused = null; p.listed = false;
    p.sk = p.sk || {}; P().skills.forEach(s => { p.sk[s.id] = 99; });
    return p;
  }
  function genGod(G, opts = {}) { return pin(gen(G, 'S', opts)); }
  const remove = (G, id) => { delete state(G).by[id]; };
  const grade = (G, id) => { const p = get(G, id); return p ? p.grade : CONFIG.brain.default; };

  function mixGrade(level) {
    const mix = P().aiMix[level] || P().aiMix.normal;
    let r = Math.random(), acc = 0;
    for (const g of ['C', 'B', 'A', 'S']) { acc += mix[g] || 0; if (r < acc) return g; }
    return 'B';
  }
  function startGrade(level) {
    const mix = (CONFIG.club.startMix || {})[level] || CONFIG.club.startMix.normal;
    let r = Math.random(), acc = 0;
    for (const g of ['C', 'B', 'A', 'S']) { acc += mix[g] || 0; if (r < acc) return g; }
    return 'C';
  }
  const mixBrains = level => [mixGrade(level), mixGrade(level), mixGrade(level)];

  function genTeam(G, level, lgId) {
    const lg = lgId || G.leagueId || 'kr', cap = (P().names.foreignMax || {})[lg];
    let foreign = 0;
    return [0, 1, 2].map(() => {
      let nation = pickNation(lg);
      if (!Countries.isLocal(lg, nation)) { if (cap != null && foreign >= cap) nation = Countries.local(lg); else foreign++; }
      return gen(G, mixGrade(level), { lg, nation }).id;
    });
  }

  function purge(G) {
    const keep = new Set();
    (G.club ? G.club.roster : []).forEach(id => keep.add(id));
    if (G.club) { (G.club.leavers || []).forEach(l => keep.add(l.id)); (G.club.pool || []).forEach(id => keep.add(id)); }
    ((G.market && G.market.fa) || []).forEach(id => keep.add(id));
    if (G.league) G.league.teams.forEach(t => (t.pros || []).forEach(id => keep.add(id)));
    Object.values(G.ext || {}).forEach(t => (t.pros || []).forEach(id => keep.add(id)));
    if (G.oly) [...(G.oly.cands || []), ...(G.oly.squad || []), ...Object.values(G.oly.pools || {}).flat()].forEach(id => keep.add(id));
    const by = state(G).by; Object.keys(by).forEach(id => { if (!keep.has(id)) delete by[id]; });
  }

  const roleName = r => (CONFIG.roles[r] ? CONFIG.roles[r].name : r);
  const styleName = s => { const x = P().styles.find(v => v.id === s); return x ? x.name : s; };
  const money = n => Math.round(n).toLocaleString('ko-KR') + ' ' + CONFIG.club.currency;
  const nationName = n => ({ sea: '동남아', na: '북미', eu: '유럽' }[n] || Countries.name(n));
  const flag = n => ({ sea: '🌏', na: '🌎', eu: '🌍' }[n] || Countries.flag(n));

  return { genGod, arcOf, ensurePot, develop, marketSalary, startGrade, skills, typical, engage, rarity, state, get, gen, remove, grade, genTeam, mixBrains, mixGrade, purge, roleName, styleName, money, nationName, flag, shuffle, rnd, pick };
})();


/* ================================================================== */
/* ▼▼ transfer-market */
/* ================================================================== */
/* market.js — FA 시장 / 이적 시장 / 영입·방출·재계약
   G.market = { fa:[선수id], round } — 이적 시장은 AI 팀 선수 중 listed 표시가 있는 선수입니다. */

const Market = (() => {
  const M = () => CONFIG.pro.market;
  const ensure = G => (G.market = G.market || { fa: [], round: -99 });
  const by = (tbl, g) => (typeof tbl === 'number' ? tbl : (tbl && tbl[g]) || 0);
  const lvOf = G => G.difficulty || 'normal';
  const faGrade = G => {
    const mix = M().faMix[lvOf(G)] || M().faMix.normal; let r = Math.random(), a = 0;
    for (const g of ['C', 'B', 'A', 'S']) { a += mix[g] || 0; if (r < a) return g; }
    return 'C';
  };
  const signFee = p => Math.round(p.salary * by(M().signMul, p.grade) / 10) * 10;
  const releaseFee = p => Math.round(p.salary * Math.max(0, p.years - 1) * M().releaseMul / 10) * 10 + Math.round(p.salary * 0.1 / 10) * 10;
  const renewFee = p => Math.round(p.salary * by(M().renewMul, p.grade) / 10) * 10;
  const listFee = p => { const f = M().feeMul[p.grade] || M().feeMul.B; return Math.round(p.salary * (f[0] + Math.random() * (f[1] - f[0])) / 10) * 10; };

  function refresh(G, full) {
    const m = ensure(G), by_ = Pros.state(G).by, maxS = (M().faMaxS || {})[lvOf(G)];
    m.fa = m.fa.filter(id => { if (!by_[id]) return false; if (full || Math.random() < 0.3) { delete by_[id]; return false; } return true; });
    const cntS = () => m.fa.filter(id => by_[id] && by_[id].grade === 'S').length;
    while (m.fa.length < M().faSize) {
      let g = faGrade(G); if (g === 'S' && maxS != null && cntS() >= maxS) g = 'A';
      const p = Pros.gen(G, g); p.years = Pros.rnd(1, 3); m.fa.push(p.id);
    }
    G.league.teams.forEach(t => (t.pros || []).forEach(id => { if (by_[id]) by_[id].listed = false; }));
    const cand = []; G.league.teams.forEach(t => { if (!t.isPlayer) (t.pros || []).forEach(id => { if (by_[id]) cand.push({ t, id }); }); });
    Pros.shuffle(cand).slice(0, M().listedSize).forEach(({ id }) => { const p = by_[id]; p.listed = true; p.fee = listFee(p); });
    m.round = G.league.round;
  }
  const listed = G => { const out = []; G.league.teams.forEach(t => { if (t.isPlayer) return; (t.pros || []).forEach(id => { const p = Pros.get(G, id); if (p && p.listed) out.push({ p, team: t }); }); }); return out; };

  function canAfford(G, cost) { return G.club.funds >= cost; }
  function rosterFull(G) { return G.club.roster.length >= CONFIG.club.maxRoster; }
  function capFail(G, add, minus, own) {
    const cap = Club.cap(G), after = Club.payroll(G) - (minus || 0) + add;
    if (after <= cap) return null;
    if (own) { const hard = Club.hardCap(G); return after <= hard ? null : `하드캡 초과입니다. (선발 연봉 합 ${Pros.money(after)} / 재계약 한도 ${Pros.money(hard)})`; }
    return `셀러리캡 초과입니다. (선발 연봉 합 ${Pros.money(after)} / 상한 ${Pros.money(cap)})`;
  }

  function signFA(G, id) {
    const p = Pros.get(G, id), m = ensure(G); if (!p || !m.fa.includes(id)) return { ok: false, msg: '이미 다른 팀과 계약한 선수입니다.' };
    if (rosterFull(G)) return { ok: false, msg: `선수단은 최대 ${CONFIG.club.maxRoster}명입니다.` };
    const fee = signFee(p); if (!canAfford(G, fee)) return { ok: false, msg: `계약금이 부족합니다. (필요 ${Pros.money(fee)})` };
    G.club.funds -= fee; m.fa = m.fa.filter(x => x !== id); p.team = 'player'; p.sg = 0; p.sw = 0; p.tn = 0; G.club.roster.push(id);
    return { ok: true, msg: `${p.nick} 영입 완료 (계약금 ${Pros.money(fee)})` };
  }
  function buyListed(G, id) {
    const p = Pros.get(G, id), t = G.league.teams.find(x => (x.pros || []).includes(id)); if (!p || !t) return { ok: false, msg: '이적 대상이 아닙니다.' };
    if (rosterFull(G)) return { ok: false, msg: `선수단은 최대 ${CONFIG.club.maxRoster}명입니다.` };
    const transfer = p.fee, fee = transfer + signFee(p); if (!canAfford(G, fee)) return { ok: false, msg: `자금이 부족합니다. (이적료+계약금 ${Pros.money(fee)})` };
    G.club.funds -= fee; t.pros = t.pros.filter(x => x !== id);
    const rep = Pros.gen(G, p.grade === 'S' ? 'A' : p.grade === 'A' ? 'B' : 'C'); t.pros.push(rep.id); rep.team = t.id;
    p.listed = false; p.fee = 0; p.team = 'player'; p.sg = 0; p.sw = 0; p.tn = 0; G.club.roster.push(id);
    return { ok: true, msg: `${p.nick} 이적 완료 (이적료 ${Pros.money(transfer)} + 계약금 ${Pros.money(signFee(p))})` };
  }
  function release(G, id) {
    const p = Pros.get(G, id); if (!p || !G.club.roster.includes(id)) return { ok: false, msg: '선수단에 없는 선수입니다.' };
    const fee = releaseFee(p); if (!canAfford(G, fee)) return { ok: false, msg: `위약금이 부족합니다. (필요 ${Pros.money(fee)})` };
    G.club.funds -= fee; G.club.roster = G.club.roster.filter(x => x !== id); G.club.lineup = G.club.lineup.map(x => (x === id ? null : x));
    p.team = null; ensure(G).fa.push(id);
    return { ok: true, msg: `${p.nick} 방출 (위약금 ${Pros.money(fee)})` };
  }
  /* 보유 선수 판매: 시장 연봉 기준 대금을 받고, 다른 AI 팀으로 이적합니다 (그 팀의 최약체는 FA로 방출) */
  const sellPrice = p => Math.round(Pros.marketSalary(p) * by(M().sellMul, p.grade) / 10) * 10;
  function sell(G, id) {
    const p = Pros.get(G, id), c = G.club; if (!p || !c.roster.includes(id)) return { ok: false, msg: '선수단에 없는 선수입니다.' };
    const min = M().sellMinRoster || 3, lim = M().sellMax || 0;
    if (c.roster.length <= min) return { ok: false, msg: `선수단이 최소 ${min}명은 있어야 판매할 수 있습니다.` };
    if (!c.sold || c.sold.season !== G.season) c.sold = { season: G.season, n: 0 };
    if (lim && c.sold.n >= lim) return { ok: false, msg: `이번 시즌 판매 한도(${lim}명)를 모두 사용했습니다.` };
    const weakest = t => t.pros.map(x => Pros.get(G, x)).filter(Boolean).reduce((m, x) => (!m || x.ovr < m.ovr ? x : m), null);
    const buyers = G.league.teams.filter(t => !t.isPlayer && t.pros && t.pros.length); if (!buyers.length) return { ok: false, msg: '선수를 받을 팀이 없습니다.' };
    const better = buyers.filter(t => { const w = weakest(t); return w && w.ovr < p.ovr; }), t = Pros.pick(better.length ? better : buyers), out = weakest(t);
    const price = sellPrice(p);
    c.funds += price; c.sold.n++; c.roster = c.roster.filter(x => x !== id); c.lineup = c.lineup.map(x => (x === id ? null : x));
    if (out) { t.pros = t.pros.filter(x => x !== out.id); out.team = null; out.listed = false; out.fee = 0; out.years = Pros.rnd(1, 2); ensure(G).fa.push(out.id); }
    t.pros.push(id); p.team = t.id; p.listed = false; p.fee = 0; p.sg = 0; p.sw = 0;
    return { ok: true, msg: `${p.nick} 판매 완료 → ${League.name(G, t.id)} (+${Pros.money(price)})` };
  }
  /* 재계약 연봉: 성장·시장가치와 무관하게 현재 연봉에서 renewRaise(2%)만 인상 */
  function renewSalary(p) { return Math.round(p.salary * (1 + M().renewRaise) / 10) * 10; }
  /* 재계약 가능 시점: 정규 시즌이 midFrac(기본 절반) 이상 진행된 뒤. 리그 정보가 없으면 항상 열림 */
  function renewWindow(G) {
    const R = CONFIG.pro.renew, lg = G.league, total = lg && lg.schedule ? lg.schedule.length : 0;
    if (!total) return { open: true, from: 0, now: 0, total: 0 };
    const from = Math.ceil(total * R.midFrac), now = lg.round || 0;
    return { open: now >= from, from, now, total };
  }
  function renew(G, id, yrs) {
    const p = Pros.get(G, id); if (!p || !G.club.roster.includes(id)) return { ok: false, msg: '선수단에 없는 선수입니다.' };
    const R = CONFIG.pro.renew, w = renewWindow(G), n = Math.max(R.years[0], Math.min(R.years[1], Math.round(+yrs) || R.years[0]));
    if (!w.open) return { ok: false, msg: `재계약은 시즌 중반부터 가능합니다. (${w.from}라운드 이후 · 현재 ${w.now}/${w.total})` };
    if (p.refusedRound != null && w.now < p.refusedRound + R.cooldown) return { ok: false, msg: `${p.nick} 선수가 재계약을 거부한 직후입니다. ${p.refusedRound + R.cooldown - w.now}라운드 뒤에 다시 시도할 수 있습니다.` };
    const fee = renewFee(p), ns = renewSalary(p);
    const cf = G.club.lineup.includes(id) ? capFail(G, Club.capSal(p, ns), Club.capSal(p), true) : null; if (cf) return { ok: false, msg: `재계약 제한 — ${cf}` };
    if (!canAfford(G, fee)) return { ok: false, msg: `재계약금이 부족합니다. (필요 ${Pros.money(fee)})` };
    const mo = Club.mood(G, p), B = CONFIG.pro.morale, chance = Math.max(0, Math.min(R.maxRefuse, (B.refuseBelow - mo.score) / B.refuseBelow));
    if (chance > 0 && Math.random() < chance) { p.refused = G.season; p.refusedRound = w.now; return { ok: false, msg: `${p.nick} 선수가 재계약을 거부했습니다. (${mo.why}) ${R.cooldown}라운드 뒤 다시 시도할 수 있습니다.` }; }
    G.club.funds -= fee; p.years = n; p.salary = ns; p.refused = null; p.refusedRound = null;
    const rr = Club.renewRoom(G, 0, 0);
    return { ok: true, msg: `${p.nick} 재계약 (${n}년, 연봉 ${Pros.money(p.salary)})${rr.over ? ` · 캡 초과분에 사치세가 부과됩니다 (현재 기준 시즌당 약 ${Pros.money(rr.tax)})` : ''}` };
  }
  return { refresh, listed, signFA, buyListed, release, sell, sellPrice, renew, renewWindow, signFee, releaseFee, renewFee, renewSalary, ensure };
})();


/* ================================================================== */
/* ▼▼ club-manager */
/* ================================================================== */
/* club.js — 구단 관리: 자금 · 선수단 · 라인업(1/2/3번) · 시즌 정산(구단주 지급 − 연봉) + 화면에서 쓰는 액션 */

const Club = (() => {
  const C = () => CONFIG.club;


  /* ---------- 팬 · 티켓 수입 ---------- */
  const FN = () => CONFIG.fans;
  const diffOf = G => G.difficulty || (League.lgOf(G) && League.lgOf(G).diff) || 'normal';
  const repOf = G => (G.rep && typeof G.rep.v === 'number') ? G.rep.v : 50;
  const stadium = G => FN().stadium[diffOf(G)] || FN().stadium.normal;
  const fanMax = G => Math.round(stadium(G) * (1 + repOf(G) / FN().repCapDiv));
  const fanStart = G => Math.round((FN().start[Scout.teamTier(G.leagueId, G.baseTeam) - 1] || FN().start[2]) * (FN().leagueMul[diffOf(G)] || 1));
  const rand = (a, b) => a + Math.random() * (b - a);
  const newTix = G => ({ season: G.season || 1, reg: 0, all: 0, games: 0, regGames: 0, viewers: 0, cap: 0, last: null });
  function clampFans(G) {
    const c = G.club, hi = fanMax(G), lo = Math.min(hi, Math.max(FN().floor, Math.round((c.fanPeak || 0) * FN().floorPeak)));
    c.fans = clamp(Math.round(c.fans), lo, hi); c.fanPeak = Math.max(c.fanPeak || 0, c.fans);
  }
  function moveFans(G, d) { const c = G.club, b = c.fans; c.fans = b + d; clampFans(G); return c.fans - b; }
  function ensureFans(G) {
    const c = G.club; if (!c) return;
    if (c.fans == null) { c.fans = Math.round(fanStart(G) * (0.8 + repOf(G) / 100 * 0.8)); c.fanPeak = c.fans; }
    if (c.fanPeak == null) c.fanPeak = c.fans;
    if (!Array.isArray(c.recent)) c.recent = [];
    if (!c.tix) c.tix = newTix(G);
    if (c.fansStart == null) c.fansStart = c.fans;
    if (c.lossStreak == null) c.lossStreak = 0;
    clampFans(G);
  }
  const recentRate = c => { const r = (c.recent || []).slice(-FN().mob.recent); return r.length ? r.reduce((t, x) => t + x, 0) / r.length : 0.5; };
  function ticketFor(G, kind) {
    const F = FN(), c = G.club, cap = stadium(G), mob = F.mob.base + F.mob.form * recentRate(c);
    const viewers = Math.round(Math.min(cap, c.fans * mob));
    return { viewers, cap, income: round10(round10(viewers / 100 * (F.unit[diffOf(G)] || 1)) * (F.kindMul[kind] || 1) * (1 + Facility.fx(G).tix)) };
  }
  function fanPct(G, o) {
    const F = FN(), c = G.club; let pct = 0;
    if (o.draw) pct = rand(F.draw.min, F.draw.max);
    else if (o.won) {
      pct = o.kind === 'league' ? rand(F.win.min, F.win.max) : rand(F.tour.min, F.tour.max);
      if (o.oppRank > 0 && o.myRank > 0 && o.oppRank < o.myRank) pct += F.win.upset;
      if ((G.streak || 0) >= F.win.streakAt) pct += F.win.streak;
    } else if (Math.random() >= F.loss.none) {
      pct = -rand(F.loss.min, F.loss.max);
      if ((c.lossStreak || 0) >= F.loss.streakAt) pct = -Math.min(F.loss.cap, -pct * F.loss.streakMul);
    }
    return pct;
  }
  /* 경기 직후: 티켓 수입 입금 + 팬 증감. o = { kind, home, won(경기 단위), draw, myRank, oppRank } */
  function afterMatch(G, o) {
    ensureFans(G); const c = G.club, F = FN();
    c.recent = [...c.recent, o.draw ? 0.5 : o.won ? 1 : 0].slice(-F.mob.recent);
    c.lossStreak = !o.won && !o.draw ? (c.lossStreak || 0) + 1 : 0;
    let winPay = 0;
    if (o.won) { const ow = C().owner, mul = ow.leagueMul[League.lgOf(G).diff] || 1; winPay = round10((ow.winPay[o.kind] || 0) * mul); c.funds += winPay; c.winInc = (c.winInc || 0) + winPay; }
    let ticket = null;
    if (o.home) {
      ticket = ticketFor(G, o.kind); c.funds += ticket.income; ticket.extra = Facility.matchIncome(G, ticket); c.funds += ticket.extra; c.facInc = (c.facInc || 0) + ticket.extra;
      const t = c.tix; t.all += ticket.income; t.games++; t.viewers += ticket.viewers; t.cap += ticket.cap; t.last = ticket.income;
      if (o.kind === 'league') { t.reg += ticket.income; t.regGames++; }
    }
    const fp = fanPct(G, o), before = c.fans, pct = fp > 0 ? fp * (1 + Facility.fx(G).fan) : fp;
    let d = Math.round(before * pct); if (pct !== 0 && Math.abs(d) < F.minDelta) d = Math.sign(pct) * F.minDelta;
    d = moveFans(G, d); c.fanLast = d;
    return { ticket, winPay, fans: { d, pct: before ? d / before : 0, after: c.fans } };
  }
  /* 대회 우승 즉시 상금 */
  function champPay(G, kind) {
    const ow = C().owner, mul = ow.leagueMul[League.lgOf(G).diff] || 1, amt = round10((ow.champPay[kind === 'playoff' ? 'league' : kind] || 0) * mul);
    G.club.funds += amt; G.club.winInc = (G.club.winInc || 0) + amt; return amt;
  }
  function fanTitle(G, key) {
    ensureFans(G); const c = G.club, before = c.fans, pct = FN().title[key] || 0;
    const d = moveFans(G, Math.round(before * pct)); c.fanLast = d;
    return { d, pct: before ? d / before : 0, after: c.fans };
  }
  function fanSeason(G) {
    ensureFans(G); const F = FN(), c = G.club, rank = League.rankOf(G, 'player'), n = G.league.teams.length; let pct = 0;
    if (rank > n - F.season.bottom) pct = F.season.bottomPct; else if (rank <= F.season.top) pct = F.season.topPct;
    const before = c.fans, d = pct ? moveFans(G, Math.round(before * pct)) : 0; c.fanLast = d;
    return { d, pct: before ? d / before : 0, after: c.fans, rank };
  }
  function fanInfo(G) {
    ensureFans(G); const c = G.club, t = c.tix;
    return { fans: c.fans, max: fanMax(G), peak: c.fanPeak, last: c.fanLast || 0, seasonGain: c.fans - (c.fansStart || c.fans), tix: t.all, tixReg: t.reg, games: t.games, avg: t.games ? Math.round(t.all / t.games) : 0, fill: t.cap ? t.viewers / t.cap : 0, stadium: stadium(G) };
  }

  /* 새 커리어: 구단 자금 + 리그 난이도에 맞는 기본 선수단 5명 지급 (G.league 이전에 호출)
     등급은 AI와 같은 aiMix를 쓰고, 시작/지급 크레딧이 리그 수준에 맞게 책정되어 있음 */
  const { clamp } = Util;
  const round10 = n => Math.round(n / 10) * 10;
  const capOfDiff = d => (C().cap || {})[d] || C().cap.normal;
  const KR = () => C().capRule;
  /* 캡 반영 연봉: 한 구단에서 오래 뛴 선수(p.tn 시즌)일수록 감면. sal 을 주면 그 연봉 기준으로 계산(재계약 예상용) */
  const capSal = (p, sal) => { if (p.god) return 0; const T = KR().tenure || {}; return round10((sal == null ? p.salary : sal) * (1 - Math.min(T.max == null ? 0.4 : T.max, (p.tn || 0) * (T.perSeason == null ? 0.08 : T.perSeason)))); };
  const capBase = G => capOfDiff(diffOf(G));
  function nextCap(G) {
    const ord = C().promotion.order, base = capBase(G);
    for (let i = ord.indexOf(G.leagueId) + 1; i > 0 && i < ord.length; i++) { const lg = CONFIG.leagues.find(l => l.id === ord[i]); if (lg && capOfDiff(lg.diff) > base) return capOfDiff(lg.diff); }
    return Infinity;
  }
  const capMaxGrow = G => { const nx = nextCap(G); return nx === Infinity ? KR().maxGrow : Math.max(0, Math.min(KR().maxGrow, nx * KR().nextRatio / capBase(G) - 1)); };
  const capGrow = G => Math.min((G.club && G.club.capGrow) || 0, capMaxGrow(G));
  const cap = G => round10(capBase(G) * (1 + capGrow(G) + (typeof Olympics !== 'undefined' ? Olympics.capBonus(G) : 0)));
  const hardCap = G => round10(cap(G) * (1 + KR().hardOver));
  const capFloor = G => round10(cap(G) * KR().floor);
  const capLeft = G => cap(G) - payroll(G);
  const taxOf = (G, pay) => round10(Math.max(0, pay - cap(G)) * KR().tax);
  function capInfo(G) {
    const c = G.club, pay = payroll(G), cp = cap(G), avg = c.pN ? c.pSum / c.pN : pay;
    return { cap: cp, base: capBase(G), grow: capGrow(G), maxGrow: capMaxGrow(G), hard: hardCap(G), floor: capFloor(G), pay, left: cp - pay, avg, taxNow: taxOf(G, pay), atMax: capGrow(G) >= capMaxGrow(G) - 1e-9 };
  }
  /* 시즌 정산 때 캡 성장: 기본 + 순위·우승 + 수입(경상 수입 / 기준) → 상한 maxStep, 총 성장은 maxGrow·다음 단계 캡 × nextRatio 이하 */
  function capSeason(G, rec, rank) {
    const K = KR(), S = K.step, o = C().owner, mul = o.leagueMul[League.lgOf(G).diff] || 1, ref = (o.base + (o.rank[3] || 0)) * mul * K.refUp, c = G.club;
    let step = S.base; if (rank >= 1 && rank <= S.topRank) step += S.top;
    [['playoff', S.league], ['msi', S.msi], ['worlds', S.worlds]].forEach(([k, v]) => { if (G[k] && G[k].champion === 'player') step += v; });
    step = clamp(step + clamp((ref ? rec / ref : 1) - 1, -1, 1) * K.revW, 0, K.maxStep);
    const from = cap(G), mx = capMaxGrow(G), g0 = Math.min(c.capGrow || 0, mx), g1 = Math.min(mx, g0 + step);
    c.capGrow = g1; return { from, to: cap(G), step: g1 - g0, atMax: g1 >= mx - 1e-9 };
  }
  /* 자기 선수 재계약: 소프트캡 초과를 하드캡까지 허용(사치세 부과) */
  function renewRoom(G, add, minus) {
    const after = payroll(G) - (minus || 0) + add, cp = cap(G), hard = hardCap(G);
    return { after, ok: after <= hard, over: after > cp, tax: taxOf(G, after), hard, cap: cp };
  }

  /* 새 커리어: opts.carry = 승계 선수(이전 구단 객체), opts.pool = 미승계 선수(FA 풀로 환원), opts.carryFee, opts.keepFunds */
  function init(G, opts = {}) {
    G.pros = { seq: 0, by: {} }; G.market = { fa: [], round: -99 };
    const funds = (C().startFunds[G.difficulty] || C().startFunds.normal) + (opts.keepFunds || 0) - (opts.carryFee || 0);
    G.club = { funds, fans: 0, fanPeak: 0, recent: [], lossStreak: 0, roster: [], lineup: [null, null, null], finance: null, sponsorEarned: 0, sponsorCD: 0, pendingSponsor: null, ownerGoal: null, sg: 0, sgSeason: null, leavers: [], pool: [], capGrow: 0, sIn: 0, pSum: 0, pN: 0 };
    const level = G.difficulty || 'normal', lgId = G.leagueId || 'kr', by = G.pros.by;
    const copy = (src, team) => { const p = JSON.parse(JSON.stringify(src)); p.id = 'p' + (++G.pros.seq); p.team = team; p.sg = 0; p.sw = 0; p.tn = 0; p.refused = null; p.listed = false; p.fee = 0; by[p.id] = p; return p; };
    const carried = (opts.carry || []).map(src => copy(src, 'player'));
    (opts.pool || []).forEach(src => { const p = copy(src, null); G.club.pool.push(p.id); });
    const starters = [], limit = cap(G);
    let pay = carried.reduce((t, p) => t + p.salary, 0);
    /* 시험용 SSS 선수: CONFIG.club.godStart 명(승계된 god 포함)을 서로 다른 역할군으로 배정 */
    const roles = Pros.shuffle(Object.keys(CONFIG.roles));
    const gods = Array.from({ length: Math.max(0, (C().godStart || 0) - carried.filter(p => p.god).length) }, (_, i) => { const p = Pros.genGod(G, { lg: lgId, role: roles[i % roles.length] }); p.team = 'player'; return p; });
    for (let i = 0; i < Math.max(0, C().startSize - carried.length - gods.length); i++) {
      let p = Pros.gen(G, Pros.startGrade(level), { lg: lgId });
      if (pay + p.salary > limit) { Pros.remove(G, p.id); p = Pros.gen(G, 'C', { lg: lgId }); }
      if (pay + p.salary > limit) { Pros.remove(G, p.id); continue; }
      p.team = 'player'; pay += p.salary; starters.push(p);
    }
    const all = [...carried, ...gods, ...starters].sort((a, b) => b.ovr - a.ovr);
    G.club.roster = all.map(p => p.id);
    G.club.lineup = [0, 1, 2].map(i => (all[i] ? all[i].id : null));
    ensureRoster(G);
    G.club.fans = Math.round(fanStart(G) * (1 + (opts.moved ? FN().carryRep * repOf(G) / 100 : 0))); G.club.fanPeak = G.club.fans; G.club.fansStart = G.club.fans; G.club.tix = newTix(G);
    clampFans(G);
  }

  /* 시즌 시작마다: 리그 AI 팀 선수 배정 + 시장 갱신 */
  function seasonSetup(G) {
    const lg = League.lgOf(G);
    G.league.teams.forEach(t => {
      if (t.isPlayer) return;
      const teamLg = t.lg || lg.id;
      t.pros = Pros.genTeam(G, t.level || lg.diff, teamLg);
      t.pros.forEach(id => {
        const p = Pros.get(G, id); p.team = t.id;
        /* 시즌마다 폼·멘탈 재배치 (완전 랜덤에 가깝게 흔들림) */
        p.form = 35 + Math.floor(Math.random() * 50);
        p.mental = 50 + Math.floor(Math.random() * 45);
      });
    });
    /* 지난 시즌 이적을 선택한 내 선수들은 해당 AI 팀의 가장 약한 선수 자리를 대체합니다 */
    (G.club.leavers || []).forEach(l => {
      const p = Pros.get(G, l.id), t = G.league.teams.find(x => x.id === l.tid && !x.isPlayer); if (!p || !t || !t.pros || !t.pros.length) return;
      let wi = 0; t.pros.forEach((id, i) => { if (Pros.get(G, id).ovr < Pros.get(G, t.pros[wi]).ovr) wi = i; });
      Pros.remove(G, t.pros[wi]); t.pros[wi] = p.id; p.team = t.id; p.listed = false;
    });
    G.club.leavers = [];
    if (G.club.sgSeason !== G.season) { G.club.sg = 0; G.club.pSum = 0; G.club.pN = 0; G.club.sgSeason = G.season; roster(G).forEach(p => { p.sg = 0; p.sw = 0; p.moodAdj = 0; }); }
    Pros.purge(G); Market.refresh(G, true);
    /* 승계하지 못한 선수는 FA 풀로 환원 */
    (G.club.pool || []).forEach(id => { const p = Pros.get(G, id); if (p) { p.team = null; p.years = Pros.rnd(1, 2); Market.ensure(G).fa.push(id); } });
    G.club.pool = [];
    ensureRoster(G);
    if (!G.club.ownerGoal || G.club.ownerGoal.season !== G.season || !G.club.extraGoals) assignGoal(G);
    ensureFans(G);
    if (G.club.tix.season !== G.season) { G.club.tix = newTix(G); G.club.fansStart = G.club.fans; }
  }

  /* 구버전 세이브 보정 */
  function migrate(G) {
    if (!G.club) { G.pros = G.pros || { seq: 0, by: {} }; G.market = G.market || { fa: [], round: -99 }; G.club = { funds: C().startFunds[G.difficulty] || C().startFunds.normal, roster: [], lineup: [null, null, null], finance: null }; }
    if (G.pros && G.club.roster && G.club.lineup) ensureRoster(G);
    if (G.league) ensureFans(G);
    if (G.club.ownerGoal === undefined) G.club.ownerGoal = null;
    if (G.club.sponsorEarned == null) G.club.sponsorEarned = 0;
    if (G.club.sg == null) G.club.sg = 0;
    if (G.club.capGrow == null) G.club.capGrow = 0;
    if (G.club.sIn == null) G.club.sIn = 0;
    if (G.club.pN == null) { G.club.pSum = 0; G.club.pN = 0; }
    if (!G.club.leavers) G.club.leavers = [];
    if (!G.club.pool) G.club.pool = [];
    if (G.pros) Object.values(G.pros.by).forEach(p => { if (p.nation && !Countries.by[p.nation]) p.nation = Countries.fix(p.nation, G.leagueId); Pros.ensurePot(p); if (p.sg == null) { p.sg = 0; p.sw = 0; } if (p.tn == null) p.tn = 0; });
    if (G.league && G.league.teams.some(t => !t.isPlayer && !t.pros)) seasonSetup(G);
    // 구버전 세이브: 시즌 중인데 목표가 없으면 즉시 배정
    if (!G.club.ownerGoal && G.phase === 'season' && G.league) {
      try { assignGoal(G); } catch (e) { /* 함수 정의 전 로드 순서 대비 */ }
    } else if (G.phase === 'season' && G.league) topUpGoals(G);
  }

  const roster = G => G.club.roster.map(id => Pros.get(G, id)).filter(Boolean);
  const lineup = G => G.club.lineup.map(id => (id ? Pros.get(G, id) : null));
  const ready = G => !!G.club && G.club.lineup.every(id => id && (G.phase === 'olympics' && G.oly ? G.oly.squad.includes(id) : G.club.roster.includes(id)));
  const brains = G => G.club.lineup.map(id => Pros.grade(G, id));
  const moods = G => G.club.lineup.map(id => {
    const p = Pros.get(G, id);
    if (!p) return { form: 55, mental: 70, trouble: 0, slack: 0 };
    if (typeof News !== 'undefined' && News.ensureProMood) News.ensureProMood(p);
    const fv = Facility.eff(G, p);
    if (p.god) return { form: 100, mental: 100, trouble: 0, slack: 0, nick: p.nick, sk: p.sk, style: p.style };
    return { form: fv.form, mental: fv.mental, trouble: fv.trouble, slack: p.slack ?? 0, nick: p.nick, sk: fv.sk, style: p.style };
  });
  /* 셀러리캡 대상 연봉 = 선발(라인업) 3명의 캡 반영 연봉 합. 실제 지급 연봉(벤치 포함 전원)은 wage */
  const payroll = G => lineup(G).filter(Boolean).reduce((s, p) => s + capSal(p), 0);
  const wage = G => roster(G).reduce((s, p) => s + p.salary, 0);

  function setSlot(G, id, slot) {
    if (!G.club.roster.includes(id)) return { ok: false, msg: '선수단에 없는 선수입니다.' };
    const lu = G.club.lineup.map(x => (x === id ? null : x)); lu[slot] = id;
    const after = lu.reduce((s, x) => { const p = x && Pros.get(G, x); return s + (p ? capSal(p) : 0); }, 0), before = payroll(G);
    if (after > cap(G) && after > before) return { ok: false, msg: `셀러리캡 초과로 선발에 넣을 수 없습니다. (선발 연봉 합 ${Pros.money(after)} / 상한 ${Pros.money(cap(G))})` };
    G.club.lineup = lu; return { ok: true };
  }
  /* 드래그 배치: from = 'bench' | 슬롯번호, to = 슬롯번호 | 'bench'. 슬롯끼리는 서로 교체, 선발 → 벤치는 빼기 */
  function moveSlot(G, id, from, to) {
    if (!G.club.roster.includes(id)) return { ok: false, msg: '선수단에 없는 선수입니다.' };
    const old = G.club.lineup.slice(), lu = old.slice();
    if (to === 'bench') { const i = lu.indexOf(id); if (i >= 0) lu[i] = null; }
    else {
      const t = +to, other = lu[t], fi = lu.indexOf(id);
      if (other === id) return { ok: true };
      lu[t] = id; if (fi >= 0) lu[fi] = other || null;                   // 선발끼리면 자리 교체, 벤치에서 왔으면 기존 선수는 벤치로
    }
    const pay = l => l.reduce((s, x) => { const p = x && Pros.get(G, x); return s + (p ? capSal(p) : 0); }, 0), after = pay(lu), before = pay(old);
    if (after > cap(G) && after > before) return { ok: false, msg: `셀러리캡 초과로 배치할 수 없습니다. (선발 연봉 합 ${Pros.money(after)} / 상한 ${Pros.money(cap(G))})` };
    G.club.lineup = lu; return { ok: true };
  }
  function clearSlot(G, slot) { G.club.lineup[slot] = null; }
  function autoFill(G) {
    const free = roster(G).filter(p => !G.club.lineup.includes(p.id)).sort((a, b) => b.ovr - a.ovr), lu = G.club.lineup.slice();
    for (let i = 0; i < lu.length; i++) {
      if (lu[i] || !free.length) continue;
      const pay = lu.reduce((s, x) => { const p = x && Pros.get(G, x); return s + (p ? capSal(p) : 0); }, 0);
      let k = free.findIndex(p => pay + capSal(p) <= cap(G));                 // 캡 안에서 능력이 가장 높은 선수
      if (k < 0) k = free.reduce((m, p, j) => (capSal(p) < capSal(free[m]) ? j : m), 0);   // 맞는 선수가 없으면 가장 싼 선수(경기 불능 방지)
      lu[i] = free.splice(k, 1)[0].id;
    }
    G.club.lineup = lu;
  }

  /* 안전장치: 선수단이 3명 미만이면(계약 만료 + 자금 부족 등) 무료 C급 신인을 보충해 경기 불능을 막습니다 */
  function ensureRoster(G) {
    const made = []; if (G.phase === 'olympics' && G.oly) return made;       // 올림픽 중에는 대표팀 라인업을 건드리지 않음
    while (G.club.roster.length < 3) {
      const p = Pros.gen(G, 'C', { lg: G.leagueId || 'kr' });
      p.team = 'player'; p.years = 1; G.club.roster.push(p.id); made.push(p);
    }
    G.club.lineup = G.club.lineup.map(id => (id && G.club.roster.includes(id) ? id : null));
    autoFill(G);
    return made;
  }

  /* ----- 선수 만족도 / 출전 기록 ----- */
  function trackGame(G, won) {
    if (!G.club) return;
    G.club.sg = (G.club.sg || 0) + 1; G.club.pSum = (G.club.pSum || 0) + payroll(G); G.club.pN = (G.club.pN || 0) + 1;
    G.club.lineup.forEach(id => { const p = id && Pros.get(G, id); if (p) { p.sg = (p.sg || 0) + 1; if (won) p.sw = (p.sw || 0) + 1; } });
    const B = CONFIG.pro.morale;
    G.club.roster.forEach(id => { const p = !G.club.lineup.includes(id) && Pros.get(G, id); if (p && Math.random() < B.recover) p.moodAdj = Math.min(B.recoverMax, (p.moodAdj || 0) + B.recoverStep + Facility.fx(G).recover); });
  }
  function shareOf(G, p) {
    const tg = G.club.sg || 0;
    if (tg < 4) return G.club.lineup.includes(p.id) ? 0.75 : 0.3;
    return Math.min(1, (p.sg || 0) / tg);
  }
  function mood(G, p) {
    if (p.god) return { score: 100, parts: { play: 0, team: 0, pay: 0, growth: 0, title: 0, trait: 0, adj: 0 }, why: '전반적인 분위기', share: 1 };
    const B = CONFIG.pro.morale, n = CONFIG.league.teamCount || 12, rank = League.rankOf(G, 'player') || Math.ceil(n / 2);
    const fv = Facility.eff(G, p), share = shareOf(G, p), young = p.age <= 22 || (p.pot - p.ovr) >= 8, vet = p.age >= 27, star = p.grade === 'A' || p.grade === 'S';
    const parts = {
      play: Math.max((share - 0.5) * B.play * (young ? 1.35 : 1), -B.benchFloor),
      team: ((n + 1) / 2 - rank) / ((n - 1) / 2) * B.team * ((vet || star) ? 1.3 : 1),
      pay: clamp((p.salary / Math.max(1, Pros.marketSalary(p)) - 1) * B.pay, B.payMin, B.payMax) * (star ? 1.2 : 1),
      growth: clamp((p.dev || 0) * B.growth, -B.growthMax, B.growthMax),
      title: G.playoff && G.playoff.champion === 'player' ? B.title : 0,
      trait: (fv.trouble >= 60 ? -B.trouble : 0) + (fv.mental >= 85 ? 3 : 0),
      adj: p.moodAdj || 0
    };
    const score = clamp(Math.round(B.base + Object.values(parts).reduce((t, v) => t + v, 0)), 0, 100);
    const names = { play: '출전 기회 부족', team: '팀 성적 부진', pay: '연봉 대우 불만', growth: '성장 정체' };
    let why = '', low = 0; Object.keys(names).forEach(k => { if (parts[k] < low) { low = parts[k]; why = names[k]; } });
    return { score, parts, why: why || '전반적인 분위기', share };
  }
  function rivalOf(G, rank) {
    const all = League.sorted(G).filter(t => t.id !== 'player'), better = League.sorted(G).slice(0, Math.max(0, rank - 1)).filter(t => t.id !== 'player');
    const pool = better.length ? better : all.slice(0, 4); return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function sendAway(G, p, rank) {
    const t = rivalOf(G, rank); if (!t) return null;
    G.club.roster = G.club.roster.filter(x => x !== p.id); G.club.lineup = G.club.lineup.map(x => (x === p.id ? null : x));
    p.team = t.id; (G.club.leavers = G.club.leavers || []).push({ id: p.id, tid: t.id });
    return League.name(G, t.id);
  }

  function ownerPay(G, rank) {
    const o = C().owner, mul = o.leagueMul[League.lgOf(G).diff] || 1;
    const rk = rank >= 1 && rank <= o.rank.length ? o.rank[rank - 1] : 0;
    const lines = [{ k: '구단주 기본 지급', v: Math.round(o.base * mul) }, { k: `정규시즌 ${rank}위 보너스`, v: Math.round(rk * mul) }];
    [['playoff', 'league', '리그 우승'], ['msi', 'msi', 'MSI 우승'], ['worlds', 'worlds', '월드 챔피언십 우승']].forEach(([key, tk, name]) => {
      if (G[key] && G[key].champion === 'player') lines.push({ k: `${name} 보너스`, v: Math.round(o.trophy[tk] * mul) });
    });
    /* 평판 보너스: 55↑ 소폭, 70↑ 본격, 85↑ 대형 */
    const rep = (G.rep && typeof G.rep.v === 'number') ? G.rep.v : 50;
    let repMul = 0, repLabel = '';
    if (rep >= 85) { repMul = 0.28; repLabel = '평판 최고 보너스'; }
    else if (rep >= 70) { repMul = 0.16; repLabel = '평판 우대 보너스'; }
    else if (rep >= 55) { repMul = 0.07; repLabel = '평판 소폭 보너스'; }
    if (repMul > 0) {
      const baseSum = lines.reduce((s, x) => s + x.v, 0);
      lines.push({ k: `${repLabel} (${rep})`, v: Math.round(baseSum * repMul) });
    }
    return lines;
  }

  function settle(G) {
    const rank = League.rankOf(G, 'player'), pay = ownerPay(G, rank).slice();
    const fs = fanSeason(G), fi = fanInfo(G), tix = G.club.tix, ticketSum = tix.all;
    const sponsorSum = G.club.sponsorEarned || 0;
    if (sponsorSum > 0) pay.push({ k: '시즌 스폰서·광고 수입', v: sponsorSum });
    if (ticketSum > 0) pay.push({ k: `시즌 티켓 수입 (${tix.games}경기)`, v: ticketSum });
    const facSum = G.club.facInc || 0; if (facSum > 0) pay.push({ k: '시즌 시설 부가 수입', v: facSum });
    const income = pay.reduce((s, x) => s + x.v, 0), cost = wage(G), capNow = cap(G), out = [], K = KR(), cc = G.club;
    const avgPay = cc.pN ? cc.pSum / cc.pN : payroll(G), tax = taxOf(G, avgPay), floorV = capFloor(G);
    const pen = (cc.sIn || 0) >= K.floorGrace && avgPay < floorV ? round10((floorV - avgPay) * K.floorPen) : 0;
    const before = G.club.funds, paid = sponsorSum + ticketSum + facSum;        // 스폰서·티켓은 이미 입금됨
    G.club.funds += (income - paid) - cost - tax - pen;
    const cs = capSeason(G, pay.filter(x => !/우승 보너스/.test(x.k)).reduce((s, x) => s + x.v, 0), rank); cc.sIn = (cc.sIn || 0) + 1;
    const B = CONFIG.pro.morale, ros = roster(G), left = [], expired = [];
    const growth = ros.map(p => Pros.develop(G, p, { share: shareOf(G, p), rank }));
    const mo = {}; ros.forEach(p => { mo[p.id] = mood(G, p); });
    ros.forEach(p => { p.years--; p.age++; p.tn = (p.tn || 0) + 1; });
    Olympics.retireRun(G, ros).forEach(l => out.push(l));
    /* 이적 요구: 계약이 남았어도 대우가 나쁘면 더 좋은 팀으로 떠납니다 (이적 보상금 수령) */
    let asked = 0;
    ros.filter(p => p.years > 0 && mo[p.id].score < B.demandBelow).sort((a, b) => mo[a.id].score - mo[b.id].score).forEach(p => {
      if (asked >= B.demandMax || Math.random() >= B.demandChance) return;
      const to = sendAway(G, p, rank); if (!to) return;
      const fee = round10(p.salary * B.demandFeeMul); G.club.funds += fee; asked++;
      left.push({ nick: p.nick, to, why: mo[p.id].why, fee, kind: 'demand' });
    });
    /* 계약 만료: 불만족·재계약 거부 선수는 다른 팀으로, 나머지는 FA 시장으로 */
    ros.forEach(p => {
      if (p.years > 0 || !G.club.roster.includes(p.id)) return;
      p.years = 2; expired.push(p);
      const to = (mo[p.id].score < B.refuseBelow || p.refused === G.season) ? sendAway(G, p, rank) : null;
      if (to) { left.push({ nick: p.nick, to, why: mo[p.id].why, kind: 'expire' }); return; }
      G.club.roster = G.club.roster.filter(x => x !== p.id); G.club.lineup = G.club.lineup.map(x => (x === p.id ? null : x)); p.team = null; Market.ensure(G).fa.push(p.id);
    });
    const toFA = expired.filter(p => p.team === null);
    const rookies = ensureRoster(G);
    const evs = allGoals(G).map(g => evaluateGoal(G, g)).filter(Boolean);
    evs.filter(e => e.success).forEach(ev => pay.push({ k: `구단주 목표 달성 (${ev.goal.label})`, v: ev.bonus }));
    const chDone = checkChallenges(G);
    G.club.finance = { season: G.season, income: pay, cost, before, after: G.club.funds, expired: toFA.map(p => p.nick), sponsor: sponsorSum, cap: capNow, avgPay, tax, pen, capTo: cs.to, growth, left };
    out.push(`💰 구단주 지급 +${Pros.money(income - paid)} · 연봉 −${Pros.money(cost)} → 자금 ${Pros.money(G.club.funds)}`);
    out.push(`🎟 티켓 수입 합계 +${Pros.money(ticketSum)} (이미 입금됨) · 경기당 평균 ${Pros.money(fi.avg)} · 관중률 ${Math.round(fi.fill * 100)}%`);
    out.push(`👥 팬 ${fi.seasonGain >= 0 ? '+' : ''}${fi.seasonGain.toLocaleString('ko-KR')}명 (시즌 시작 ${(G.club.fansStart || 0).toLocaleString('ko-KR')} → ${fi.fans.toLocaleString('ko-KR')})${fs.d ? ` · 시즌 순위 반영 ${fs.d > 0 ? '+' : ''}${fs.d.toLocaleString('ko-KR')}` : ''}`);
    out.push(`📊 셀러리캡 사용(선발 3명 · 시즌 평균) ${Pros.money(Math.round(avgPay))} / ${Pros.money(capNow)} (${avgPay > capNow ? '초과' : '여유 ' + Pros.money(Math.round(capNow - avgPay))})`);
    if (tax > 0) out.push(`💸 사치세 −${Pros.money(tax)} (캡 초과분 ${Pros.money(Math.round(avgPay - capNow))}의 ${Math.round(K.tax * 100)}%)`);
    if (pen > 0) out.push(`📉 최소 연봉 미달 벌금 −${Pros.money(pen)} (하한 ${Pros.money(floorV)} · 시즌 평균 ${Pros.money(Math.round(avgPay))})`);
    out.push(cs.step > 0.0005 ? `📈 셀러리캡 상승 ${Pros.money(cs.from)} → ${Pros.money(cs.to)} (+${(cs.step * 100).toFixed(1)}%)${cs.atMax ? ' · 이 리그의 성장 한계' : ''}` : `📈 셀러리캡 ${Pros.money(cs.to)} · 이 리그의 성장 한계에 도달했습니다. 상위 리그로 승격하면 더 큰 캡을 쓸 수 있습니다.`);
    growth.forEach(g => out.push(`📈 ${g.nick} ${g.from}→${g.to} (${g.d >= 0 ? '+' : ''}${g.d}) · 잠재 ${g.pot}${g.promoted ? ` · ${g.oldGrade}급→${g.grade}급 승급!` : ''}${g.note ? ' · ' + g.note : ''}`));
    evs.forEach((ev, i) => out.push(ev.success ? `🎯 시즌 목표 「${ev.goal.label}」 달성! 보너스 +${Pros.money(ev.bonus)}` : `🎯 시즌 목표 「${ev.goal.label}」 미달성${i === 0 ? ' — 평판이 하락했습니다.' : ''}`));
    chDone.forEach(c => out.push(`🏅 도전과제 「${c.name}」 달성 — 구단 관리 > 도전과제에서 보상 수령`));
    if (sponsorSum > 0) out.push(`📣 시즌 스폰서·광고 누적 +${Pros.money(sponsorSum)} (이미 입금됨)`);
    left.forEach(l => out.push(l.kind === 'demand' ? `🚪 ${l.nick} 선수가 이적을 요구해 ${l.to}(으)로 떠났습니다. (${l.why}) 보상금 +${Pros.money(l.fee)}` : `🚪 ${l.nick} 선수가 재계약 없이 ${l.to}(으)로 떠났습니다. (${l.why})`));
    if (toFA.length) out.push(`📄 계약 만료로 FA 시장에 나간 선수: ${toFA.map(p => p.nick).join(', ')}`);
    if (rookies.length) out.push(`🆘 선수단이 부족해 구단이 신인 ${rookies.map(p => p.nick).join(', ')} 선수를 보충했습니다.`);
    if (G.club.funds < 0) out.push(`⚠ 구단 자금이 마이너스입니다. 선수 영입이 제한됩니다.`);
    G.club.sponsorEarned = 0; G.club.facInc = 0;
    return out;
  }

  /* ----- 시작 리그 / 승격 / 이동 승계 ----- */
  const tierOf = (G, id) => C().promotion.order.indexOf(id);
  const startAllowed = lgId => (C().startLeagues || []).includes(lgId);
  function moveCheck(G, lgId) {
    const P = C().promotion, cur = P.order.indexOf(G.leagueId), tgt = P.order.indexOf(lgId), lg = CONFIG.leagues.find(l => l.id === lgId);
    if (tgt < 0 || !lg) return { kind: 'same', ok: true, rows: [] };
    if (tgt <= cur) return { kind: tgt === cur ? 'same' : 'down', ok: true, rows: [] };
    return { kind: 'up', ok: true, rows: [], lg };                 // 승격 조건 없음: 순위·능력·자금·캡·단계 제한 모두 폐지 (스카웃 제안 팀이면 이동 가능)
  }
  function promoLines(G) {
    const P = C().promotion, nx = P.order[P.order.indexOf(G.leagueId) + 1]; if (!nx) return ['⬆ 최상위 리그입니다.'];
    const chk = moveCheck(G, nx), lg = CONFIG.leagues.find(l => l.id === nx);
    return chk.ok ? [`⬆ ${lg.name} 리그 승격 조건을 충족했습니다. (스카웃 제안 시 이동 가능)`] : [`⬆ ${lg.name} 리그 승격 조건 미달: ${chk.rows.filter(r => !r.ok).map(r => r.txt).join(' / ')}`];
  }
  function carryPlan(G, lgId, ids) {
    const lg = CONFIG.leagues.find(l => l.id === lgId), K = C().carry, capN = capOfDiff(lg.diff), reasons = [];
    const picks = [...new Set(ids)].filter(id => G.club.roster.includes(id)), ps = picks.map(id => Pros.get(G, id));
    const pay = ps.reduce((t, p) => t + p.salary, 0), fee = ps.reduce((t, p) => t + round10(p.salary * K.feeMul), 0);
    const start = C().startFunds[lg.diff] || C().startFunds.normal, keep = round10(Math.min(Math.max(0, G.club.funds) * K.fundsKeep, start * K.keepCap));
    const funds = start + keep - fee;
    if (picks.length > K.max) reasons.push(`승계는 최대 ${K.max}명입니다.`);
    if (pay > capN) reasons.push(`셀러리캡 초과 (연봉 ${Pros.money(pay)} / 상한 ${Pros.money(capN)})`);
    if (funds < 0) reasons.push(`승계 비용이 부족합니다. (필요 ${Pros.money(fee)})`);
    return { picks, pay, cap: capN, fee, keep, funds, ok: !reasons.length, msg: reasons[0] || '', reasons };
  }
  function carryDefault(G, lgId) {
    const sel = []; roster(G).slice().sort((a, b) => b.ovr - a.ovr).forEach(p => { if (carryPlan(G, lgId, [...sel, p.id]).ok) sel.push(p.id); }); return sel;
  }

  /* ----- 구단주 시즌 목표 ----- */
  const GOAL_N = 5;
  const allGoals = G => [G.club.ownerGoal, ...(G.club.extraGoals || [])].filter(Boolean);
  function goalPool(G) {
    const pools = (C().goals && C().goals.pools) || {};
    const diff = G.difficulty || (League.lgOf(G) && League.lgOf(G).diff) || 'normal';
    const noImport = ((CONFIG.pro.names || {}).foreignMax || {})[G.leagueId] === 0;
    return (pools[diff] || pools.normal || []).filter(g => !(noImport && g.type === 'import'));
  }
  const buildGoal = (G, p) => ({ id: p.id, type: p.type, target: p.target, grade: p.grade, bonusMul: p.bonusMul, base: G.club.funds, label: p.label, desc: p.desc, status: 'active', pressure: 0, warned: false, season: G.season, setAt: G.league ? G.league.round : 0 });
  function assignGoal(G) {
    const pool = goalPool(G), prev = allGoals(G).map(g => g.id);
    if (!pool.length) { G.club.ownerGoal = null; G.club.extraGoals = []; return null; }
    const sh = League.shuffle(pool.slice()), picks = [...sh.filter(p => !prev.includes(p.id)), ...sh.filter(p => prev.includes(p.id))].slice(0, GOAL_N);
    G.club.ownerGoal = buildGoal(G, picks[0]);
    G.club.extraGoals = picks.slice(1).map(p => buildGoal(G, p));
    return G.club.ownerGoal;
  }
  function topUpGoals(G) {
    const have = allGoals(G); if (!have.length || have.length >= GOAL_N) return;
    const ids = have.map(g => g.id); G.club.extraGoals = G.club.extraGoals || [];
    League.shuffle(goalPool(G).filter(p => !ids.includes(p.id))).slice(0, GOAL_N - have.length).forEach(p => G.club.extraGoals.push(buildGoal(G, p)));
  }

  function goalProgress(G, goal) {
    const g = goal || (G.club && G.club.ownerGoal);
    if (!g || g.status !== 'active') return null;
    const rank = League.rankOf(G, 'player');
    const st = G.league && G.league.standings && G.league.standings.player;
    const wins = st ? st.w : 0;
    const total = (CONFIG.league && CONFIG.league.rounds) || 24;
    const round = G.league ? G.league.round : 0;
    const mid = (CONFIG.league && CONFIG.league.midRound) || 12;
    let current = 0, ok = false, hint = '';
    switch (g.type) {
      case 'rank':
        current = rank || 99;
        ok = rank > 0 && rank <= g.target;
        hint = `현재 ${rank}위 / 목표 ${g.target}위 이내`;
        break;
      case 'wins':
        current = wins;
        ok = wins >= g.target;
        hint = `현재 ${wins}승 / 목표 ${g.target}승`;
        break;
      case 'playoff':
        current = rank || 99;
        ok = rank > 0 && rank <= (CONFIG.league.playoffTeams || 8);
        hint = `현재 ${rank}위 · 플레이오프권 ${CONFIG.league.playoffTeams || 8}위 이내`;
        break;
      case 'msi':
        current = rank || 99;
        ok = rank > 0 && rank <= CONFIG.league.intl.msi.teams;
        // 전반기 종료 전엔 중간 순위로 추정
        hint = round < mid
          ? `전반 ${rank}위 · MSI 시드 ${CONFIG.league.intl.msi.teams}위 이내 필요`
          : `현재 ${rank}위 · MSI 시드 ${CONFIG.league.intl.msi.teams}위 이내`;
        break;
      case 'playoff_win':
        ok = !!(G.playoff && G.playoff.champion === 'player');
        hint = G.playoff
          ? (G.playoff.champion === 'player' ? '플레이오프 우승 달성' : (G.playoff.champion ? '플레이오프 탈락' : '플레이오프 진행 중'))
          : `현재 ${rank}위 · 일단 플레이오프 진출이 선행 조건`;
        break;
      case 'worlds':
        current = rank || 99;
        ok = !!(G.worlds && G.worlds.seeds && G.worlds.seeds.includes('player')) || (rank > 0 && rank <= CONFIG.league.intl.worlds.teams);
        hint = `현재 ${rank}위 · 월드 진출권 ${CONFIG.league.intl.worlds.teams}위 이내`;
        break;
      case 'fundsUp':
        current = Math.round(G.club.funds - (g.base || 0));
        ok = current >= g.target;
        hint = `시즌 시작 대비 ${current >= 0 ? '+' : ''}${current} / 목표 +${g.target} 크레딧`;
        break;
      case 'grade': {
        const GR = { C: 0, B: 1, A: 2, S: 3 };
        current = roster(G).filter(p => GR[p.grade] >= GR[g.grade || 'A']).length;
        ok = current >= g.target;
        hint = `${g.grade || 'A'}급 이상 선수 ${current}명 / 목표 ${g.target}명`;
        break;
      }
      case 'homegrown': {
        const ln = lineup(G).filter(Boolean);
        current = ln.filter(p => Countries.isLocal(G.leagueId, p.nation)).length;
        ok = ln.length === 3 && current === 3;
        hint = `라인업 현지 국적 ${current}/3명`;
        break;
      }
      case 'import': {
        const ln = lineup(G).filter(Boolean);
        current = ln.filter(p => !Countries.isLocal(G.leagueId, p.nation)).length;
        ok = current >= g.target;
        hint = `라인업 외국인 ${current}명 / 목표 ${g.target}명`;
        break;
      }
      default:
        hint = g.label;
    }
    let pct = ok ? 100 : 0;
    if (!ok) {
      const lim = g.type === 'playoff' ? (CONFIG.league.playoffTeams || 8) : (g.type === 'msi' || g.type === 'worlds') ? CONFIG.league.intl[g.type].teams : g.target, n = (G.league && G.league.teams.length) || 12;
      if (['rank', 'playoff', 'msi', 'worlds'].includes(g.type)) pct = (n - rank) / Math.max(1, n - lim) * 100;
      else if (['wins', 'grade', 'import'].includes(g.type)) pct = g.target ? current / g.target * 100 : 0;
      else if (g.type === 'fundsUp') pct = Math.max(0, current) / g.target * 100;
      else if (g.type === 'homegrown') pct = current / 3 * 100;
      else if (g.type === 'playoff_win') pct = G.playoff && !G.playoff.champion ? 50 : 0;
      pct = Math.max(0, Math.min(99, Math.round(pct)));
    }
    // 페이스 추정: 시즌 중반 이후 목표 대비 처지면 위험
    let risk = 'on'; // on | warn | danger
    if (g.type === 'rank' || g.type === 'playoff' || g.type === 'msi' || g.type === 'worlds') {
      if (rank > g.target + 3 && round >= Math.floor(total * 0.4)) risk = 'danger';
      else if (rank > g.target && round >= Math.floor(total * 0.35)) risk = 'warn';
      else if (ok) risk = 'on';
    } else if (g.type === 'wins') {
      const pace = total ? (wins / Math.max(1, round)) * total : 0;
      if (round >= 6 && pace < g.target * 0.75) risk = 'danger';
      else if (round >= 4 && pace < g.target * 0.9) risk = 'warn';
      else if (ok) risk = 'on';
    } else if (g.type === 'playoff_win') {
      if (G.phase === 'season' && rank > (CONFIG.league.playoffTeams || 8) && round >= Math.floor(total * 0.5)) risk = 'danger';
      else if (G.phase === 'season' && rank > 4 && round >= Math.floor(total * 0.4)) risk = 'warn';
    }
    return { goal: g, rank, wins, current, ok, hint, risk, round, total, pct };
  }

  function checkPressure(G) {
    const prog = goalProgress(G);
    if (!prog || !G.club.ownerGoal) return null;
    const g = G.club.ownerGoal;
    if (g.status !== 'active') return null;
    // 위험/경고일 때만 압박 카운트 증가, 뉴스용 플래그
    if (prog.risk === 'danger') g.pressure = Math.min(5, (g.pressure || 0) + 1);
    else if (prog.risk === 'warn') g.pressure = Math.min(5, (g.pressure || 0) + 0.5);
    else g.pressure = Math.max(0, (g.pressure || 0) - 0.25);
    // 연속 위험이거나 경고 구간에서 간헐 뉴스
    const shouldWarn = prog.risk === 'danger' || (prog.risk === 'warn' && (g.pressure >= 1.5) && Math.random() < 0.45);
    if (!shouldWarn) return null;
    g.warned = true;
    return prog;
  }

  function evaluateGoal(G, goal) {
    const g = goal || (G.club && G.club.ownerGoal);
    if (!g || g.status !== 'active') return null;
    const prog = goalProgress(G, g), main = g === G.club.ownerGoal;
    let success = false;
    if (g.type === 'rank') success = prog && prog.rank > 0 && prog.rank <= g.target;
    else if (g.type === 'wins') {
      const st = G.league && G.league.standings && G.league.standings.player;
      success = !!(st && st.w >= g.target);
    } else if (g.type === 'playoff') success = prog && prog.rank > 0 && prog.rank <= (CONFIG.league.playoffTeams || 8);
    else if (g.type === 'msi') {
      // MSI 시드 = 전반기 종료 시점 상위 intlTeams. 기록 없으면 최종 순위로 대체
      const intlN = CONFIG.league.intl.msi.teams;
      if (G.msi && G.msi.seeds && G.msi.seeds.includes('player')) success = true;
      else success = prog && prog.rank > 0 && prog.rank <= intlN;
    } else if (g.type === 'playoff_win') success = !!(G.playoff && G.playoff.champion === 'player');
    else success = !!(prog && prog.ok);
    g.status = success ? 'success' : 'fail';
    const cfg = C().goals || {};
    let bonus = 0;
    if (success) {
      const o = C().owner, mul = o.leagueMul[League.lgOf(G).diff] || 1;
      bonus = Math.round(o.base * mul * (g.bonusMul || cfg.bonusMul || 0.35) / 10) * 10;
      G.club.funds += bonus; G.club.goalWins = (G.club.goalWins || 0) + 1;
      if (main && typeof News !== 'undefined' && News.shiftRep) News.shiftRep(G, cfg.successRep || 5, '구단주 목표 달성');
    } else {
      if (main && typeof News !== 'undefined' && News.shiftRep) News.shiftRep(G, cfg.failRep || -4, '구단주 목표 실패');
    }
    return { goal: g, success, bonus, prog };
  }

  const goalReward = (G, g) => { const o = C().owner, mul = o.leagueMul[League.lgOf(G).diff] || 1; return Math.round(o.base * mul * ((g && g.bonusMul) || (C().goals || {}).bonusMul || 0.35) / 10) * 10; };

  const CHV = {
    trophy: (G, c) => G.trophies.filter(t => t.k === c.k).length,
    leagues: G => new Set(G.trophies.filter(t => t.k === 'league').map(t => t.lg)).size,
    streak: G => G.bestStreak || 0,
    wins: G => (G.totals && G.totals.wins) || 0,
    goals: G => G.club.goalWins || 0,
    rare: G => roster(G).filter(p => Pros.rarity(p)).length,
    funds: G => Math.round(G.club.funds),
    foreign: G => roster(G).filter(p => p.nation && !Countries.isLocal(G.leagueId, p.nation)).length,
    seasons: G => G.season || 1,
    medals: G => ((G.olym && G.olym.medals) || []).length,
    olyPlay: G => ((G.olym && G.olym.history) || []).length
  };
  /* 같은 대회를 연속 시즌 우승한 최대 횟수 (리핏·쓰리핏) */
  CHV.repeat = (G, c) => {
    const ss = [...new Set(G.trophies.filter(t => t.k === c.k).map(t => t.season))].sort((x, y) => x - y);
    let best = 0, run = 0;
    ss.forEach((v, i) => { run = i && v === ss[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
    return best;
  };
  const chValue = (G, c) => (CHV[c.type] ? CHV[c.type](G, c) : 0);
  /* 시리즈(tiers)를 단계별 항목으로 펼칩니다. 단계 없는 옛 항목도 그대로 지원 */
  const chFlat = () => (CONFIG.challenges || []).flatMap(s => (s.tiers
    ? s.tiers.map((t, i) => ({ icon: s.icon, type: s.type, k: s.k, ...t, id: t.id || `${s.id}_${t.n}`, desc: typeof s.desc === 'function' ? s.desc(t.n) : s.desc, series: s.id, tier: i + 1 }))
    : [{ ...s, series: s.id }]));
  /* 시리즈당 한 칸: 수령 전 첫 단계를 보여주고, 보상을 받으면 다음 단계로 바뀝니다 */
  function challenges(G) {
    const done = G.club.ch = G.club.ch || {}, by = {}, order = [];
    chFlat().forEach(c => { if (!by[c.series]) { by[c.series] = []; order.push(c.series); } by[c.series].push(c); });
    return order.map(k => {
      const tiers = by[k], open = tiers.find(c => done[c.id] == null), c = open || tiers[tiers.length - 1], v = chValue(G, c);
      return { ...c, value: v, total: tiers.length, claimed: tiers.filter(t => done[t.id] != null).length, ready: !!open && v >= c.n, finished: !open };
    });
  }
  function checkChallenges(G) {
    if (!G.club) return [];
    const seen = G.club.chSeen = G.club.chSeen || {}, out = [];
    challenges(G).forEach(c => { if (c.ready && !seen[c.id]) { seen[c.id] = 1; out.push(c); } });
    return out;
  }
  function claimChallenge(G, id) {
    const c = challenges(G).find(x => x.id === id);
    if (!c || !c.ready) return { ok: false, msg: '아직 달성하지 못했습니다.' };
    G.club.ch[c.id] = G.season || 1; G.club.funds += c.reward;
    return { ok: true, msg: `🏅 ${c.name} 보상 +${Pros.money(c.reward)}` };
  }

  /* ----- 스폰서 / 광고 제안 ----- */
  function ensureSponsor(G) {
    if (!G.club) return;
    if (G.club.sponsorEarned == null) G.club.sponsorEarned = 0;
    if (G.club.sponsorCD == null) G.club.sponsorCD = 0;
    if (!G.club.pendingSponsor) G.club.pendingSponsor = null;
  }
  function sponsorTier(rep) {
    const tiers = (CONFIG.sponsor && CONFIG.sponsor.tierMul) || [];
    let t = tiers[0] || { rep: 55, mul: 1, label: '소형 광고' };
    tiers.forEach(x => { if (rep >= x.rep) t = x; });
    return t;
  }
  function sponsorChance(rep) {
    const rows = (CONFIG.sponsor && CONFIG.sponsor.chance) || [];
    let p = 0;
    rows.forEach(x => { if (rep >= x.rep) p = x.p; });
    return p;
  }
  function trySponsor(G) {
    ensureSponsor(G);
    const S = CONFIG.sponsor; if (!S) return null;
    if (G.club.pendingSponsor) return null;                    // 미응답 제안 있으면 스킵
    if ((G.club.sponsorCD || 0) > 0) { G.club.sponsorCD--; return null; }
    const rep = (G.rep && G.rep.v) || 50;
    if (rep < (S.minRep || 55)) return null;
    if (Math.random() > sponsorChance(rep)) return null;
    const tier = sponsorTier(rep);
    const lgMul = (S.leagueMul && S.leagueMul[League.lgOf(G).diff]) || 1;
    const jitter = 0.85 + Math.random() * 0.3;
    const amount = Math.round((S.base || 400) * tier.mul * lgMul * jitter / 10) * 10;
    const brands = S.brands || ['스폰서'];
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const offer = {
      id: 'sp' + Date.now().toString(36),
      brand, amount, tier: tier.label, rep,
      round: G.league ? G.league.round : 0
    };
    G.club.pendingSponsor = offer;
    if (typeof News !== 'undefined' && News.sponsorOffer) News.sponsorOffer(G, offer, League.when(G));
    return offer;
  }
  function acceptSponsor(G) {
    ensureSponsor(G);
    const o = G.club.pendingSponsor; if (!o) return { ok: false, msg: '대기 중인 스폰서 제안이 없습니다.' };
    G.club.funds += o.amount;
    G.club.sponsorEarned = (G.club.sponsorEarned || 0) + o.amount;
    G.club.sponsorCD = (CONFIG.sponsor && CONFIG.sponsor.cooldownRounds) || 3;
    G.club.pendingSponsor = null;
    if (typeof News !== 'undefined' && News.sponsorDeal) News.sponsorDeal(G, o, true, League.when(G));
    return { ok: true, msg: `${o.brand} ${o.tier} 계약! +${Pros.money(o.amount)}` };
  }
  function declineSponsor(G) {
    ensureSponsor(G);
    const o = G.club.pendingSponsor; if (!o) return { ok: false, msg: '대기 중인 스폰서 제안이 없습니다.' };
    G.club.sponsorCD = Math.max(1, Math.floor(((CONFIG.sponsor && CONFIG.sponsor.cooldownRounds) || 3) / 2));
    G.club.pendingSponsor = null;
    if (typeof News !== 'undefined' && News.sponsorDeal) News.sponsorDeal(G, o, false, League.when(G));
    return { ok: true, msg: `${o.brand} 제안을 거절했습니다.` };
  }

  const done = (r) => { if (r && r.msg) UI.toast(r.msg, r.ok ? 'good' : 'warn'); Game.save(); UI.refresh(); };
  const actions = {
    proSlot(el) { const g = Game.G; done(setSlot(g, el.dataset.id, +el.dataset.slot)); },
    proMove(el) { done(moveSlot(Game.G, el.dataset.id, el.dataset.from, el.dataset.to)); },
    proClear(el) { clearSlot(Game.G, +el.dataset.slot); done(); },
    proAuto() { autoFill(Game.G); done(); },
    proSign(el) { done(Market.signFA(Game.G, el.dataset.id)); },
    proBuy(el) { done(Market.buyListed(Game.G, el.dataset.id)); },
    proRelease(el) {
      const g = Game.G, p = Pros.get(g, el.dataset.id); if (!p) return;
      if (!confirm(`${p.nick} 선수를 방출하면 위약금 ${Pros.money(Market.releaseFee(p))}이 듭니다. 방출할까요?`)) return;
      done(Market.release(g, p.id));
    },
    proSell(el) {
      const g = Game.G, p = Pros.get(g, el.dataset.id); if (!p) return;
      if (!confirm(`${p.nick} 선수를 판매할까요? 판매 대금 ${Pros.money(Market.sellPrice(p))}을 받고 다른 팀으로 이적합니다.`)) return;
      done(Market.sell(g, p.id));
    },
    proRenew(el) { done(Market.renew(Game.G, el.dataset.id, el.dataset.yrs)); },
    mkTab(el) { ProUI.mk({ tab: el.dataset.tab }); },
    mkGrade(el) { ProUI.mk({ grade: el.dataset.g }); },
    carryToggle(el) {
      const c = Game.carry; if (!c) return; const id = el.dataset.id;
      if (c.sel.has(id)) c.sel.delete(id);
      else { const t = carryPlan(Game.G, c.lg, [...c.sel, id]); if (!t.ok) { UI.toast(t.msg, 'warn'); return; } c.sel.add(id); }
      ProUI.carry();
    },
    carryNone() { if (Game.carry) { Game.carry.sel.clear(); ProUI.carry(); } },
    carryAuto() { if (Game.carry) { Game.carry.sel = new Set(carryDefault(Game.G, Game.carry.lg)); ProUI.carry(); } },
    carryGo() { const c = Game.carry; if (!c) return; Game.carry = null; Game.takeOffer(c.lg, c.team, [...c.sel]); },
    spAccept() { done(acceptSponsor(Game.G)); },
    spDecline() { done(declineSponsor(Game.G)); },
    clubTab(el) { ProUI.mk({ cTab: el.dataset.tab }); },
    duelPro(el) { const g = Game.G; if (!g.club || !roster(g).some(p => p.id === el.dataset.id)) return; g.club.duelPro = el.dataset.id; done({ ok: true, msg: '2대2 선수로 배치했어요.' }); },
    duelProClear() { delete Game.G.club.duelPro; done({ ok: true, msg: '2대2 선수 칸을 비웠어요.' }); },
    chClaim(el) { done(claimChallenge(Game.G, el.dataset.id)); }
  };

  return { afterMatch, champPay, fanTitle, fanInfo, ensureFans, capInfo, hardCap, capFloor, renewRoom, cap, capLeft, mood, trackGame, moveCheck, promoLines, startAllowed, carryPlan, carryDefault, tierOf, init, seasonSetup, migrate, challenges, checkChallenges, claimChallenge, allGoals, goalReward, ensureRoster, roster, lineup, ready, brains, moods, payroll, wage, capSal, setSlot, moveSlot, autoFill, ownerPay, settle, assignGoal, goalProgress, checkPressure, evaluateGoal, trySponsor, acceptSponsor, declineSponsor, actions };
})();


/* ================================================================== */
/* ▼▼ club-market-screens */
/* ================================================================== */
/* proui.js — 구단 관리 / 이적시장 화면 (ui.js 의 addView 로 등록) */

const ProUI = (() => {
  const G = () => Game.G, FD = id => CONFIG.fighters[id], money = n => Pros.money(n);
  const st = { tab: 'fa', grade: 'all', cTab: 'goal', sel: null };
  const GR = ['S', 'A', 'B', 'C'];
  const flipped = new Set();                       // 뒤집어 둔 카드 키 '위치:선수id' (같은 선수라도 선발 / 선수단 / 시장 카드는 따로 뒤집힘)
  const tier = v => (v >= 90 ? 's' : v >= 75 ? 'a' : v >= 60 ? 'b' : 'c');
  const gcol = p => (p.god ? '#fb7185' : CONFIG.pro.grades[p.grade].color), gname = p => (p.god ? 'SSS' : p.grade);
  const pmini = id => { const f = FD(id); if (!f) return ''; return `<span class="pmini" style="--ec:${f.color}" title="${f.name}"><img class="px" src="${Sprites.url(f)}" alt=""></span>`; };
  const bar = (v, cls) => `<i class="pbar ${cls || ''}"><u style="width:${Math.max(3, Math.min(100, v))}%"></u></i>`;
  const arcTag = p => { if (!p.arc) return ''; const a = Pros.arcOf(p); return (p.sn || 0) >= CONFIG.pro.growth.seasonsToReveal ? `<span class="ptag" title="${a.desc}">${a.icon} ${a.name}</span>` : '<span class="ptag" title="함께 뛴 시즌이 쌓이면 성장 유형이 드러납니다">❔ 성향 미확인</span>'; };
  const tags = p => [arcTag(p), p.trouble >= 60 ? '<span class="ptag bad">트러블 메이커</span>' : '', p.slack >= 60 ? '<span class="ptag bad">태업 성향</span>' : '', p.mental >= 85 ? '<span class="ptag good">강철 멘탈</span>' : '', (p.form != null && p.form >= 75) ? '<span class="ptag good">상승세</span>' : '', (p.form != null && p.form < 35) ? '<span class="ptag bad">슬럼프</span>' : ''].join('');

  const capBar = (used, capV) => `<i class="cap-bar ${used > capV ? 'over' : used > capV * 0.85 ? 'warn' : ''}"><u style="width:${Math.max(2, Math.min(100, used / Math.max(1, capV) * 100))}%"></u></i>`;
  const moodChip = p => { const m = Club.mood(G(), p); return `<span class="ptag ${m.score < 45 ? 'bad' : m.score >= 75 ? 'good' : ''}" title="${m.why}">만족도 ${m.score}</span>`; };

  function backFace(p) {
    const sk = Pros.skills(p), en = Pros.engage(p), ra = Pros.rarity(p), r = CONFIG.roles[p.role], defs = CONFIG.pro.skills;
    const sorted = defs.slice().sort((x, y) => sk[y.id] - sk[x.id]);
    const best = sorted.slice(0, 2).map(d => d.name).join(' · '), worst = sorted[sorted.length - 1].name;
    const avg = Math.round(defs.reduce((t, d) => t + sk[d.id], 0) / defs.length);
    const rows = defs.map(d => `<div class="sk-row" title="${d.desc}"><span>${d.icon} ${d.name}</span><b class="t-${tier(sk[d.id])}">${sk[d.id]}</b>${bar(sk[d.id], 't-' + tier(sk[d.id]))}</div>`).join('');
    return `<div class="pro-card back ${ra ? 'rare-' + ra.id : ''}" style="--gc:${gcol(p)}">
      <div class="back-head"><div class="pro-grade mini"><b>${gname(p)}</b></div>
        <h4>${p.nick}<small>${p.real} · ${p.nation ? Pros.flag(p.nation) + ' ' + Pros.nationName(p.nation) + ' · ' : ''}${p.age}세</small></h4>
        ${ra ? `<span class="rare-badge ${ra.id}">${ra.icon} ${ra.name}</span>` : ''}
        <span class="avg-chip" title="세부 능력치 평균">평균 <b>${avg}</b></span><span class="avg-chip" title="성장 한계">잠재 <b>${p.pot != null ? p.pot : p.ovr}</b></span>
        <span class="flip-hint">↺ 클릭하면 돌아갑니다</span></div>
      <div class="back-info">
        <span title="선호 플레이">🎮 플레이 성향 <b>${Pros.styleName(p.style)}</b></span>
        <span title="${en.desc}">⚔️ 교전 스타일 <b>${en.name}</b></span>
        <span>${r.icon} 선호 역할 <b>${r.name}</b></span>
        <span class="good">▲ 강점 <b>${best}</b></span><span class="bad">▼ 약점 <b>${worst}</b></span>
        <span class="pro-favs" title="선호 캐릭터">${p.favs.map(pmini).join('')}</span></div>
      <div class="sk-grid">${rows}</div></div>`;
  }

  function card(p, actions, o = {}) {
    const r = CONFIG.roles[p.role], ra = Pros.rarity(p), fk = (o.scope || 'x') + ':' + p.id, on = flipped.has(fk);
    const g0 = Game.G, mine = !!(g0 && g0.club && (g0.club.roster || []).includes(p.id));
    if (!mine && p.fxb) Facility.clean(p);
    const pv = mine ? { ...p, ...(({ form, mental, trouble }) => ({ form, mental, trouble }))(Facility.eff(g0, p)) } : p;
    const front = `<div class="pro-card front ${o.cls || ''} ${ra ? 'rare-' + ra.id : ''}" style="--gc:${gcol(p)}">
      <span class="flip-ico">↻</span>
      <div class="pro-grade"><b>${gname(p)}</b><small>${p.god ? 'SSS급' : CONFIG.pro.grades[p.grade].name}</small></div>
      <div class="pro-main"><h4>${p.nick}<small>${p.real} · ${p.nation ? Pros.flag(p.nation) + ' ' + Pros.nationName(p.nation) + ' · ' : ''}${p.age}세</small>${ra ? `<span class="rare-badge ${ra.id}">${ra.icon} ${ra.name}</span>` : ''}</h4>
        <div class="pro-pref"><span title="선호 역할군">${r.icon} ${r.name}</span><span title="선호 플레이">🎮 ${Pros.styleName(p.style)}</span><span class="pro-favs" title="선호 캐릭터">${p.favs.map(pmini).join('')}</span></div>
        <div class="pro-tags">${tags(pv)}</div></div>
      <div class="pro-ovr"><b>${p.ovr}</b><small>잠재 ${p.pot != null ? p.pot : p.ovr}</small></div>
      <div class="pro-stat"><div><small>능력</small><b>${p.ovr}</b><span class="pot-line">잠재 <b>${p.pot != null ? p.pot : p.ovr}</b></span></div>
        <div><small>폼 ${pv.form != null ? pv.form : '-'}</small>${bar(pv.form != null ? pv.form : 50, (pv.form != null && pv.form < 40) ? 'bad' : '')}</div>
        <div><small>멘탈 ${pv.mental}</small>${bar(pv.mental, pv.mental < 45 ? 'bad' : '')}</div>
        <div><small>트러블 ${pv.trouble}</small>${bar(pv.trouble, 'warn')}</div></div>
      <div class="pro-money"><b>${money(p.salary)}</b><small>연봉 · 계약 ${p.god ? '무제한' : p.years + '년'}</small>${o.extra || ''}</div>
      <div class="pro-act">${actions || ''}</div></div>`;
    if (o.front) return front.replace('<span class="flip-ico">↻</span>', '');
    return `<div class="pro-flip ${on ? 'flipped' : ''}" data-fk="${fk}" title="클릭하면 세부 능력치를 볼 수 있습니다"><div class="pro-inner">${front}${backFace(p)}</div></div>`;
  }

  /* ---------- 선수단 보드: 선발 3 + 2대2 슬롯 / 보유선수 썸네일 스트립 / 선택 선수 상세 ---------- */
  const roleIco = p => (CONFIG.roles[p.role] || {}).icon || '';
  const dlId = () => { const c = G().club; return c.duelPro && c.roster.includes(c.duelPro) ? c.duelPro : null; };
  function chip(p, from) {
    const m = Club.mood(G(), p), cls = m.score < 45 ? 'bad' : m.score >= 75 ? 'good' : '';
    return `<div class="rb-chip ${st.sel === p.id ? 'sel' : ''}" style="--gc:${gcol(p)}" data-pid="${p.id}" data-from="${from}" role="button" tabindex="0" aria-label="${p.nick} ${p.ovr}">
      <span class="rb-g">${gname(p)}</span><b class="rb-n">${p.nick}</b><span class="rb-o">${p.ovr}</span>
      <span class="rb-r">${roleIco(p)}<i class="rb-mood ${cls}" title="만족도 ${m.score}"></i>${p.years <= 1 ? '<i class="rb-warn" title="계약 임박">⏳</i>' : ''}${dlId() === p.id ? '<i class="rb-dl" title="2대2 출전">2v2</i>' : ''}</span></div>`;
  }
  const slotBox = (label, key, p) => `<div class="rb-slot ${p ? 'on' : ''} ${key === 'dl' ? 'dl' : ''}" data-slot="${key}"><span class="rb-sl">${label}</span>${p ? chip(p, key) : '<div class="rb-empty"><b>＋</b><small>비어 있음</small></div>'}</div>`;

  function rosterBoard(g, lu, ros, tiles) {
    const c = g.club, dp = dlId() ? Pros.get(g, dlId()) : null;
    const luIds = lu.filter(Boolean).map(p => p.id), benchList = ros.filter(p => !luIds.includes(p.id)).sort((a, b) => b.ovr - a.ovr);
    if (!st.sel || !ros.some(p => p.id === st.sel)) st.sel = (lu.find(Boolean) || benchList[0] || {}).id || null;
    const sp = st.sel ? Pros.get(g, st.sel) : null;
    let detail = '<p class="empty">선수를 선택하면 상세 정보가 여기에 표시됩니다.</p>';
    if (sp) {
      const cur = lu.findIndex(x => x && x.id === sp.id), rOver = cur >= 0 && Club.payroll(g) - Club.capSal(sp) + Club.capSal(sp, Market.renewSalary(sp)) > Club.cap(g);
      const seg = `<span class="rb-seg">${[0, 1, 2].map(i => `<button class="btn small ${cur === i ? 'primary' : ''}" data-act="proSlot" data-id="${sp.id}" data-slot="${i}">${i + 1}번</button>`).join('')}<button class="btn small ${dlId() === sp.id ? 'primary' : ''}" data-act="duelPro" data-id="${sp.id}" title="2대2 투기장 선수로 배치">2대2</button></span>`;
      const out = cur >= 0 ? `<button class="btn small ghost" data-act="proMove" data-id="${sp.id}" data-from="${cur}" data-to="bench">선발 빼기</button>` : '';
      const RW = Market.renewWindow(g), RC = CONFIG.pro.renew, wait = sp.refusedRound != null && RW.now < sp.refusedRound + RC.cooldown, lock = !RW.open || wait;
      const yrsBtn = Array.from({ length: RC.years[1] - RC.years[0] + 1 }, (_, k) => RC.years[0] + k).map(n => `<button class="btn small ${lock ? 'dis' : ''}" data-act="proRenew" data-id="${sp.id}" data-yrs="${n}" title="${n}년 재계약 · 재계약금 ${money(Market.renewFee(sp))} · 새 연봉 ${money(Market.renewSalary(sp))}${rOver ? ' · 캡 초과 → 사치세 부과' : ''}">${n}년</button>`).join('');
      const renewRow = sp.years <= 1 ? `<span class="rb-renew"><small>재계약${!RW.open ? ` · ${RW.from}라운드부터 (현재 ${RW.now})` : wait ? ` · ${sp.refusedRound + RC.cooldown - RW.now}라운드 뒤 재시도` : ''}${rOver ? ' ⚠' : ''}</small><span class="rb-seg">${yrsBtn}</span></span>` : '';
      const more = `${renewRow}${out}<button class="btn small ghost" data-act="proSell" data-id="${sp.id}" title="판매 대금 ${money(Market.sellPrice(sp))}">판매</button><button class="btn small ghost" data-act="proRelease" data-id="${sp.id}">방출</button>`;
      detail = card(sp, `${seg}<span class="rb-more-act">${more}</span>`, { scope: 'ro', extra: (sp.years <= 1 ? '<span class="ptag bad">계약 임박</span> ' : '') + ((sp.tn || 0) > 0 ? `<span class="ptag">보유 ${sp.tn}시즌 · 캡 ${money(Club.capSal(sp))}</span> ` : '') + moodChip(sp) });
    }
    return `<div class="rb-grid">
      <div class="rb-left">
        <div class="glass panel rb-panel"><div class="rb-hd"><h3>선발 라인업 <small>1번→2번→3번 픽 담당</small></h3><button class="btn small" data-act="proAuto">자동 채우기</button></div>
          <div class="rb-board ${st.sel ? 'has-sel' : ''}">${[0, 1, 2].map(i => slotBox(`${i + 1}번`, i, lu[i])).join('')}${slotBox('2대2', 'dl', dp)}</div>
          <div class="rb-benchwrap" data-slot="bench"><div class="rb-hd sub"><h3>보유 선수 <small>${benchList.length}명 · 좌우로 넘겨 보기</small></h3></div>
            <div class="rb-bench">${benchList.map(p => `<div class="rb-bi">${chip(p, 'bench')}</div>`).join('') || '<p class="rb-none">대기 선수가 없습니다. 이적시장에서 영입하세요.</p>'}</div></div>
          <p class="rb-tip">선수를 <b>꾹 눌러 끌어서</b> 자리에 놓거나, 선수를 누른 뒤 빈 자리를 눌러 배치하세요. 선발끼리 끌면 자리가 바뀌고, 선발을 보유 선수 쪽으로 끌면 빠집니다.</p>${ros.length < 3 ? '<p class="note">경기를 하려면 최소 3명이 필요합니다.</p>' : ''}</div>
        ${tiles}
      </div>
      <div class="rb-right"><div class="glass panel rb-panel rb-detail"><div class="rb-hd"><h3>선택한 선수 <small>카드를 누르면 세부 능력치</small></h3></div>${detail}</div></div></div>`;
  }

  function club() {
    const g = G(), c = g.club, ros = Club.roster(g), lu = Club.lineup(g), rank = League.rankOf(g, 'player'), fi = Club.fanInfo(g);
    const exp = Club.ownerPay(g, rank).reduce((s, x) => s + x.v, 0), pay = Club.payroll(g), wage = Club.wage(g), net = exp - wage, ci = Club.capInfo(g), capV = ci.cap, capLeft = capV - pay;
    const tile = (k, v, sub, cls) => `<div class="dc-tile ${cls || ''}"><small>${k}</small><b>${v}</b><span>${sub || ''}</span></div>`;
    const dpId = dlId();
    const fin = c.finance ? `<div class="glass panel"><h3>지난 시즌 정산 (시즌 ${c.finance.season})</h3><ul class="notes">${c.finance.income.map(x => `<li>${x.k} <b>+${money(x.v)}</b></li>`).join('')}<li>선수단 연봉 <b>−${money(c.finance.cost)}</b></li><li>셀러리캡 <b>${money(Math.round(c.finance.avgPay || c.finance.cost))} / ${money(c.finance.cap || Club.cap(g))}</b></li>${c.finance.tax ? `<li>사치세 <b>−${money(c.finance.tax)}</b></li>` : ''}${c.finance.pen ? `<li>최소 연봉 미달 벌금 <b>−${money(c.finance.pen)}</b></li>` : ''}${c.finance.capTo ? `<li>다음 시즌 셀러리캡 <b>${money(c.finance.capTo)}</b></li>` : ''}${(c.finance.growth || []).map(x => `<li>${x.nick} 성장 <b>${x.from} → ${x.to}</b> (잠재 ${x.pot})${x.promoted ? ` · ${x.oldGrade}→${x.grade}급 승급` : ''}</li>`).join('')}${(c.finance.left || []).map(x => `<li>${x.nick} 이적 → ${x.to} (${x.why})</li>`).join('')}<li>자금 ${money(c.finance.before)} → <b>${money(c.finance.after)}</b></li></ul></div>` : '';
    const sp = c.pendingSponsor;
    const spBox = sp ? `<div class="glass panel" style="border-color:var(--gold)"><h3>📣 스폰서 제안</h3>
      <p><b>${sp.brand}</b> · ${sp.tier} · 제안금 <b style="color:var(--gold)">${money(sp.amount)}</b> (평판 ${sp.rep} 기준)</p>
      <div class="pro-act" style="justify-content:flex-start;margin-top:8px">
        <button class="btn primary" data-act="spAccept">수락</button>
        <button class="btn ghost" data-act="spDecline">거절</button>
      </div></div>` : '';
    const gs = Club.allGoals(g), gOk = gs.filter(x => x.status === 'success').length;
    const goalCard = (og, i) => {
      const prog = Club.goalProgress(g, og), risk = prog ? prog.risk : 'on', ok = og.status === 'success', fail = og.status === 'fail';
      const badge = ok ? 'success' : fail ? 'fail' : risk, name = ok ? '달성' : fail ? '실패' : risk === 'danger' ? '위험' : risk === 'warn' ? '주의' : '순항';
      const cls = ok ? 'pos' : fail || risk === 'danger' ? 'neg' : risk === 'warn' ? 'warn' : '';
      return `<div class="glass panel owner-goal ${cls}"><div class="og-head"><h3>${i ? '🎯' : '⭐'} ${og.label}</h3><span class="og-badge ${badge}">${name}</span></div>
        <p class="og-hint">${prog ? prog.hint : og.desc || ''}</p>${bar(prog ? prog.pct : ok ? 100 : 0)}
        <small>달성 시 +${money(Club.goalReward(g, og))}${og.desc ? ' · ' + og.desc : ''}</small></div>`;
    };
    const goalBody = gs.length ? `<div class="goal-head"><h3>🎯 시즌 목표 <small>${gOk}/${gs.length} 달성</small></h3><small>시즌 종료 시 평가 · ⭐ 핵심 목표만 평판에 반영</small></div><div class="goal-list">${gs.map(goalCard).join('')}</div>` : '<p class="empty glass panel">이번 시즌 목표가 없습니다.</p>';
    const chs = Club.challenges(g), rdy = chs.filter(x => x.ready).length, nf = n => n.toLocaleString('ko-KR');
    const chCard = x => `<div class="ch-item ${x.finished ? 'done' : ''} ${x.ready ? 'ready' : ''}"><b>${x.icon} ${x.name}</b><small>${x.desc}</small>${bar(Math.round(Math.min(1, x.value / x.n) * 100))}<em>${x.finished ? '모든 단계 달성' : `${nf(Math.min(x.value, x.n))}/${nf(x.n)} · 보상 ${money(x.reward)}`}</em>
      <div class="ch-foot"><small>${x.claimed}/${x.total}단계</small>${x.finished ? '' : `<button class="btn small ${x.ready ? 'primary' : 'dis'}" ${x.ready ? '' : 'disabled'} data-act="chClaim" data-id="${x.id}">보상받기</button>`}</div></div>`;
    const chBody = `<div class="glass panel"><h3>🏅 도전과제 <small>${chs.reduce((t, x) => t + x.claimed, 0)}/${chs.reduce((t, x) => t + x.total, 0)}단계</small></h3><div class="ch-grid">${chs.map(chCard).join('')}</div></div>`;
    const kpi = (k, v, sub, cls, extra) => `<div class="rb-k ${cls || ''}"><small>${k}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}${extra || ''}</div>`;
    const tiles = `<div class="glass panel rb-panel"><div class="rb-kpis">${kpi('구단 자금', money(c.funds), '시즌 종료 시 정산', c.funds < 0 ? 'neg' : '')}${kpi('선발 연봉 / 캡', `${money(pay)}<em> / ${money(capV)}</em>`, capLeft >= 0 ? '여유 ' + money(capLeft) : '초과 ' + money(-capLeft), capLeft < 0 ? 'neg' : '', capBar(pay, capV))}${kpi('예상 순수익', (net >= 0 ? '+' : '') + money(net), '지급 − 총 연봉', net < 0 ? 'neg' : 'pos')}${kpi('선수단', `${ros.length}<em> / ${CONFIG.club.maxRoster}명</em>`, '총 연봉 ' + money(wage))}</div>
      <details class="rb-fold"><summary>구단 지표 · 규칙 더보기</summary><div class="dc-tiles">${tile('예상 구단주 지급', money(exp), `현재 ${rank}위 기준`)}${tile('팬 수', fi.fans.toLocaleString('ko-KR') + '명', `최대 ${fi.max.toLocaleString('ko-KR')}명 · 이번 시즌 ${fi.seasonGain >= 0 ? '+' : ''}${fi.seasonGain.toLocaleString('ko-KR')}`)}${tile('시즌 티켓 수입', money(fi.tix), `${fi.games}경기 · 평균 ${money(fi.avg)} · 관중 ${Math.round(fi.fill * 100)}%`)}${tile('캡 상세', `상한 ${money(capV)}${ci.grow > 0.0005 ? ` (+${(ci.grow * 100).toFixed(0)}%${ci.atMax ? ' 한계' : ''})` : ''}`, `${capLeft < 0 ? `사치세 예상 시즌당 ${money(ci.taxNow)} · ` : ''}재계약 한도 ${money(ci.hard)} · 최소 연봉 ${money(ci.floor)}`)}</div>
      <p class="note">이적시장·FA 시장에서 프로게이머를 영입해 3명을 라인업(1·2·3번)에 배치하세요. 1번이 첫 번째 픽, 2번이 두 번째 픽, 3번이 세 번째 픽 파이터를 맡고, 등급(C~S)이 높을수록 전투 AI가 정교합니다. 선수단은 최대 ${CONFIG.club.maxRoster}명, 셀러리캡은 선발 3명에게만 적용되며 한 구단에서 오래 뛸수록 캡 반영 연봉이 줄어듭니다. 2대2 선수는 3명 라인업과 별개로 2대2 투기장 랭크전에 출전합니다.</p></details></div>`;
    const rosterBody = `<h2 class="rb-title">👥 선수단 관리</h2>${rosterBoard(g, lu, ros, tiles)}${typeof Feedback !== 'undefined' ? Feedback.panel(g) : ''}${fin}`;
    const tabs = [['goal', '🎯 시즌 목표'], ['roster', '👥 선수단 관리'], ['fac', '🏟 구장 꾸미기'], ['ch', '🏅 도전과제' + (rdy ? ` 🔔${rdy}` : '')], ['officer', '🎖 담당관' + (typeof Duel !== 'undefined' && Duel.hasNew() ? ' 🔔' : '')]];
    if (!tabs.some(t => t[0] === st.cTab)) st.cTab = 'goal';
    const officerBox = () => (typeof Duel !== 'undefined' ? `<div class="dl">${Duel.officerBookHTML(true)}</div>` : '<p class="empty glass panel">2대2 투기장 데이터가 없습니다.</p>');          // 2대2 담당관 해금 목록 (리그 세이브와 별개 데이터)
    const body = st.cTab === 'fac' ? Facility.screen(true) : st.cTab === 'officer' ? officerBox() : { goal: goalBody, roster: rosterBody, ch: chBody }[st.cTab];
    return `<section class="pro-view"><div class="glass panel team-head"><div class="club-main">${UI.teamLogo(g.baseTeam, 72)}<div><b class="club-team">${g.teamName}</b><small class="club-lg">${(CONFIG.leagues.find(l => l.id === g.leagueId) || {}).name || ''} 리그</small><h2>${CONFIG.nav.club}</h2></div></div>
      <div class="mk-funds"><small>구단 자금</small><b>${money(c.funds)}</b></div></div>
      ${spBox}<nav class="dc-tabs">${tabs.map(([id, n]) => `<button class="dc-tab ${st.cTab === id ? 'on' : ''}" data-act="clubTab" data-tab="${id}">${n}</button>`).join('')}</nav>${body}</section>`;
  }

  function market() {
    const g = G(), m = Market.ensure(g), c = g.club;
    let list = st.tab === 'fa' ? m.fa.map(id => ({ p: Pros.get(g, id) })).filter(x => x.p) : Market.listed(g);
    if (st.grade !== 'all') list = list.filter(x => x.p.grade === st.grade);
    list.sort((a, b) => GR.indexOf(a.p.grade) - GR.indexOf(b.p.grade) || b.p.ovr - a.p.ovr);
    const full = c.roster.length >= CONFIG.club.maxRoster;
    const cards = list.map(({ p, team }) => {
      const cost = st.tab === 'fa' ? Market.signFee(p) : p.fee + Market.signFee(p), capOk = true, ok = c.funds >= cost && !full && capOk;
      const btn = `<button class="btn ${ok ? 'primary' : 'dis'}" ${ok ? '' : 'disabled'} data-act="${st.tab === 'fa' ? 'proSign' : 'proBuy'}" data-id="${p.id}">${capOk ? (st.tab === 'fa' ? '영입' : '이적') + ' · ' + money(cost) : '캡 초과 · 연봉 ' + money(p.salary)}</button>`;
      return card(p, btn, { scope: 'mk', extra: team ? `<small>소속 ${team.name}</small>` : '<small>자유계약(FA)</small>' }); }).join('');
    const tabs = [['fa', 'FA 시장'], ['tr', '이적 시장']].map(([id, n]) => `<button class="dc-tab ${st.tab === id ? 'on' : ''}" data-act="mkTab" data-tab="${id}">${n}</button>`).join('');
    const chips = ['all', ...GR].map(x => `<button class="chip ${st.grade === x ? 'on' : ''}" data-act="mkGrade" data-g="${x}">${x === 'all' ? '전체' : x + '급'}</button>`).join('');
    return `<section class="pro-view"><div class="glass panel team-head"><div><h2>${CONFIG.nav.market}</h2><p>FA 시장은 계약금만, 이적 시장은 이적료 + 계약금이 듭니다. 선수의 선호 역할군·캐릭터·플레이가 팀과 맞을수록 유리합니다. 시장은 ${CONFIG.pro.market.refreshRounds}라운드마다 갱신됩니다.</p></div>
      <div class="mk-funds"><small>구단 자금</small><b>${money(c.funds)}</b><small>선수단 ${c.roster.length}/${CONFIG.club.maxRoster}</small><small>선발 셀러리캡 ${money(Club.payroll(g))} / ${money(Club.cap(g))}${Club.capInfo(g).grow > 0.0005 ? ` (+${(Club.capInfo(g).grow * 100).toFixed(0)}%)` : ''}</small>${capBar(Club.payroll(g), Club.cap(g))}</div></div>
      <nav class="dc-tabs">${tabs}</nav><div class="filter-row"><h3>${list.length}명</h3><div class="chips">${chips}</div></div>
      <div class="pro-list">${cards || '<p class="empty">조건에 맞는 선수가 없습니다.</p>'}</div></section>`;
  }

  function carry() {
    const c = Game.carry, g = G(); if (!c) return;
    const lg = CONFIG.leagues.find(l => l.id === c.lg), plan = Club.carryPlan(g, c.lg, [...c.sel]), chk = Club.moveCheck(g, c.lg), K = CONFIG.club.carry;
    const rows = Club.roster(g).slice().sort((a, b) => b.ovr - a.ovr).map(p => {
      const on = c.sel.has(p.id), fee = Math.round(p.salary * K.feeMul / 10) * 10;
      return `<button class="cy-row ${on ? 'on' : ''}" data-act="carryToggle" data-id="${p.id}"><span class="cy-chk">${on ? '✔' : ''}</span><span><b>${p.nick}</b> · ${p.grade}급 · 능력 ${p.ovr} / 잠재 ${p.pot} · ${p.age}세</span><span>연봉 ${money(p.salary)}</span><span>비용 ${money(fee)}</span></button>`;
    }).join('');
    const promo = chk.kind === 'up' ? `<ul class="mv-list">${chk.rows.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✔' : '✖'} ${r.txt}</li>`).join('')}</ul>` : '';
    UI.modal(`<div class="cy-wrap"><div class="tm-head"><h3>${lg.name} 리그 · ${c.team} 부임 — 선수 승계</h3><small>최대 ${K.max}명까지 새 구단으로 데려갈 수 있습니다. 나머지는 FA 시장으로 나갑니다.</small></div>
      ${promo}<div class="cy-list">${rows}</div>
      <div class="cy-sum"><span>승계 ${plan.picks.length}/${K.max}명 · 승계 비용 <b>${money(plan.fee)}</b> · 이월 자금 +${money(plan.keep)}</span>
        <span>연봉 합 <b class="${plan.pay > plan.cap ? 'bad' : ''}">${money(plan.pay)}</b> / 새 리그 캡 ${money(plan.cap)}</span>${capBar(plan.pay, plan.cap)}
        <span>부임 시 자금 <b>${money(plan.funds)}</b></span></div>
      <div class="modal-actions"><button class="btn ghost" data-act="carryNone">승계 없이 새 선수단</button><button class="btn" data-act="carryAuto">추천 선택</button><button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="carryGo" ${plan.ok ? '' : 'disabled'}>${plan.picks.length ? '선택한 선수 승계하고 부임' : '새 선수단으로 부임'}</button></div></div>`, 'tm-box', true);
  }
  function moveBlocked(lg, team, chk) {
    UI.modal(`<div class="cy-wrap"><div class="tm-head"><h3>${lg.name} 리그 · ${team} — 승격 조건 미달</h3><small>한 단계씩, 성적과 선수단·재정 기반을 갖춰야 상위 리그로 갈 수 있습니다.</small></div>
      <ul class="mv-list">${chk.rows.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✔' : '✖'} ${r.txt}</li>`).join('')}</ul>
      <div class="modal-actions"><button class="btn" data-act="closeModal">닫기</button></div></div>`, 'tm-box', true);
  }

  UI.addView('club', club); UI.addView('market', market);
  /* 카드 클릭 → 앞/뒤 전환 (버튼을 누를 때는 제외). 클릭한 카드 하나만 뒤집힙니다 */
  document.addEventListener('click', e => {
    const w = e.target.closest && e.target.closest('.pro-flip'); if (!w || e.target.closest('button, a, input')) return;
    const fk = w.dataset.fk, on = !w.classList.contains('flipped');
    w.classList.toggle('flipped', on);
    if (on) flipped.add(fk); else flipped.delete(fk);
  });

  /* ---------- 선수단 보드 상호작용: 길게 눌러 드래그(터치) / 끌기(마우스) / 탭으로 선택·배치 ---------- */
  const rbx = { d: null, timer: 0, sup: false, ghost: null, over: null };
  const benchEl = () => document.querySelector('.rb-bench');
  function rbAct(name, ds) {
    const b = benchEl(), x = b ? b.scrollLeft : 0, y = window.scrollY;
    Game.act(name, { dataset: ds });
    const nb = benchEl(); if (nb) nb.scrollLeft = x; window.scrollTo(0, y);
  }
  function rbSelect(id) { st.sel = id; const b = benchEl(), x = b ? b.scrollLeft : 0, y = window.scrollY; UI.refresh(); const nb = benchEl(); if (nb) nb.scrollLeft = x; window.scrollTo(0, y); }
  function rbDrop(id, from, to) {
    if (!to || String(from) === String(to)) return;
    if (to === 'dl') return rbAct('duelPro', { id });
    if (from === 'dl') return to === 'bench' ? rbAct('duelProClear', {}) : rbAct('proMove', { id, from: 'bench', to });
    if (to === 'bench' && from === 'bench') return;
    rbAct('proMove', { id, from, to });
  }
  function rbZone(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest ? (el.closest('.rb-slot') || el.closest('.rb-benchwrap')) : null; }
  function rbStart() {
    const d = rbx.d; if (!d || d.on) return; d.on = true;
    const r = d.c.getBoundingClientRect(), g = d.c.cloneNode(true);
    g.className = 'rb-chip rb-ghost'; g.style.cssText += `;width:${r.width}px;height:${r.height}px;left:0;top:0`; document.body.appendChild(g); rbx.ghost = g; d.w = r.width; d.h = r.height;
    d.c.classList.add('drag-src'); document.body.classList.add('rb-dragging');
    if (navigator.vibrate) navigator.vibrate(10);
    rbMove(d.lx, d.ly);
  }
  function rbMove(x, y) {
    const d = rbx.d; if (!d || !d.on) return;
    rbx.ghost.style.transform = `translate(${x - d.w / 2}px, ${y - d.h / 2 - 14}px) scale(1.08) rotate(-2deg)`;
    const z = rbZone(x, y); if (z !== rbx.over) { if (rbx.over) rbx.over.classList.remove('over'); rbx.over = z; if (z) z.classList.add('over'); }
  }
  function rbEnd(drop) {
    clearTimeout(rbx.timer); const d = rbx.d; rbx.d = null;
    if (rbx.over) rbx.over.classList.remove('over');
    const z = rbx.over; rbx.over = null;
    if (!d || !d.on) return;
    if (rbx.ghost) rbx.ghost.remove(); rbx.ghost = null; d.c.classList.remove('drag-src'); document.body.classList.remove('rb-dragging');
    rbx.sup = true; setTimeout(() => { rbx.sup = false; }, 60);
    if (drop && z) rbDrop(d.id, d.from, z.dataset.slot);
  }
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest('.rb-chip:not(.rb-ghost)'); if (!c || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const touch = e.pointerType !== 'mouse';
    rbx.d = { c, id: c.dataset.pid, from: c.dataset.from, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, on: false, touch };
    if (touch) rbx.timer = setTimeout(rbStart, 240);
  });
  document.addEventListener('pointermove', e => {
    const d = rbx.d; if (!d) return; d.lx = e.clientX; d.ly = e.clientY;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (!d.on) { if (d.touch) { if (dist > 9) { clearTimeout(rbx.timer); rbx.d = null; } } else if (dist > 5) rbStart(); }
    else rbMove(e.clientX, e.clientY);
  });
  document.addEventListener('pointerup', () => rbEnd(true));
  document.addEventListener('pointercancel', () => rbEnd(false));
  document.addEventListener('touchmove', e => { if (rbx.d && rbx.d.on && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.rb-chip')) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (rbx.sup) return;
    const c = e.target.closest && e.target.closest('.rb-chip');
    if (c) { rbSelect(c.dataset.pid); return; }
    const slot = e.target.closest && e.target.closest('.rb-slot:not(.on)');
    if (slot && st.sel) { const cur = Club.lineup(G()).findIndex(x => x && x.id === st.sel); rbDrop(st.sel, cur >= 0 ? cur : (dlId() === st.sel ? 'dl' : 'bench'), slot.dataset.slot); }
  });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.rb-chip'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); rbSelect(c.dataset.pid); } });
  UI.onStatus(g => {
    let c = document.getElementById('fundsChip');
    if (!c) { c = document.createElement('span'); c.id = 'fundsChip'; c.className = 'pill'; const ref = document.getElementById('seasonChip'); ref.parentNode.insertBefore(c, ref); }
    let rc = document.getElementById('repChip');
    if (!rc) { rc = document.createElement('span'); rc.id = 'repChip'; rc.className = 'pill'; const ref = document.getElementById('seasonChip'); ref.parentNode.insertBefore(rc, ref); }
    let fc = document.getElementById('fanChip');
    if (!fc) { fc = document.createElement('span'); fc.id = 'fanChip'; fc.className = 'pill'; const ref = document.getElementById('seasonChip'); ref.parentNode.insertBefore(fc, ref); }
    if (g.club) { const fi = Club.fanInfo(g); fc.textContent = `👥 ${fi.fans.toLocaleString('ko-KR')}${fi.last ? (fi.last > 0 ? ' ▲' : ' ▼') : ''}`; fc.title = `팬 최대 ${fi.max.toLocaleString('ko-KR')}명 · 수용 인원 ${fi.stadium.toLocaleString('ko-KR')}명`; fc.classList.toggle('hot', fi.last > 0); } else fc.textContent = '';
    c.textContent = g.club ? `💰 ${money(g.club.funds)}` : ''; c.classList.toggle('hot', !!g.club && g.club.funds < 0);
    const rep = (typeof News !== 'undefined' && News.ensureRep) ? News.ensureRep(g) : (g.rep || { v: 50, last: 0 });
    rc.textContent = '평판 ' + rep.v + (rep.last ? (rep.last > 0 ? ' ▲' : ' ▼') : '');
    rc.title = (News.repLabel ? News.repLabel(rep.v) : '') + (g.club && g.club.pendingSponsor ? ' · 스폰서 제안 대기' : '');
    rc.classList.toggle('hot', rep.v >= 70);
    rc.style.outline = (g.club && g.club.pendingSponsor) ? '1px solid var(--gold)' : '';
  });
  return { mk: p => { Object.assign(st, p); UI.refresh(); }, card, carry, moveBlocked, capBar };
})();


/* ================================================================== */
/* ▼▼ facility */
/* ================================================================== */
/* facility.js — 구장 꾸미기 (G.club.facilities = { shop: 2, ... }) */

const Facility = (() => {
  const FC = () => CONFIG.facility, money = n => Pros.money(n);
  const lv = (g, id) => ((g && g.club && g.club.facilities) || {})[id] || 0;
  const diff = g => g.difficulty || (League.lgOf(g) || {}).diff || 'normal';
  const costOf = (g, id) => { const d = FC().defs[id], l = lv(g, id); return l >= d.max ? null : Math.round(d.cost[l] * (FC().costScale || 1) * (FC().costMul[diff(g)] || 1) / 10) * 10; };

  /* ---------- 효과 ---------- */
  const ZERO = { inc: 0, fan: 0, tix: 0, form: 0, formFloor: 0, mental: 0, mentalFloor: 0, trouble: 0, recover: 0, chem: 0, grow: 0 };
  function fx(g) {
    const o = { ...ZERO, sk: {} }, m = mgSum(g);
    FC().order.forEach(id => { const l = lv(g, id), c = FC().defs[id].fx; Object.keys(c).forEach(k => { o[k] += c[k] * l; }); });
    Object.keys(m).forEach(k => { if (k === 'sk') Object.assign(o.sk, m.sk); else o[k] = (o[k] || 0) + m[k]; });
    return o;
  }
  const troubleMul = g => Math.max(FC().troubleMin, 1 - fx(g).trouble);
  const B0 = () => ({ form: 55, mental: 70, ...FC().base });
  const shift = (g, b0) => {
    const b1 = base(g), df = b1.form - b0.form, dm = b1.mental - b0.mental; if (!df && !dm) return;
    ((g.club && g.club.roster) || []).forEach(id => { const p = Pros.get(g, id); if (!p) return; p.form = Math.max(0, Math.min(100, (p.form ?? 55) + df)); p.mental = Math.max(0, Math.min(100, (p.mental ?? 70) + dm)); p.fxb = 1; });
  };
  const clean = p => { const b = B0(); p.form = Math.min(p.form ?? b.form, b.form); p.mental = Math.min(p.mental ?? b.mental, b.mental); delete p.fxb; };
  const base = g => { const x = fx(g), b = B0(); return { form: Math.min(100, Math.round(b.form + x.form)), mental: Math.min(100, Math.round(b.mental + x.mental)) }; };
  function eff(g, p) {
    const x = fx(g), B = FC().base, sk = Pros.skills(p);
    const up = (v, add, fl) => Math.round(Math.min(100, Math.max(v, fl) + add));
    return {
      form: up(p.form ?? 55, 0, x.formFloor ? B.formFloor + x.formFloor : 0),
      mental: up(p.mental ?? 70, 0, x.mentalFloor ? B.mentalFloor + x.mentalFloor : 0),
      trouble: Math.round((p.trouble ?? 0) * troubleMul(g)),
      sk: (() => { const s = { ...sk }; if (x.chem) s.team = Math.min(99, (s.team || 0) + x.chem); Object.keys(x.sk).forEach(k => { s[k] = Math.min(99, (s[k] || 0) + x.sk[k]); }); return s; })()
    };
  }
  const matchIncome = (g, ticket) => Math.round(ticket.income * fx(g).inc / 10) * 10;

  function buy(g, id) {
    const d = FC().defs[id]; if (!d || !g.club) return { ok: false, msg: '시설 정보를 찾을 수 없습니다.' };
    const c = costOf(g, id);
    if (c == null) return { ok: false, msg: `${d.name}은(는) 이미 최대 레벨입니다.` };
    if (g.club.funds < c) return { ok: false, msg: `자금이 부족합니다. (필요 ${money(c)})` };
    const b0 = base(g); g.club.funds -= c; const f = g.club.facilities = g.club.facilities || {}; f[id] = (f[id] || 0) + 1; pop = id; shift(g, b0);
    return { ok: true, msg: `${d.name} ${f[id] === 1 ? '건설' : 'Lv.' + f[id] + ' 업그레이드'} 완료 (−${money(c)})` };
  }

  /* ---------- 아이소메트릭 도트 ---------- */
  const N = 14, W = 240, H = 190, OX = 120, OY = 48;
  const LOT = { shop: [5, .5], goods: [8, .5], cafe: [11, .5], training: [.5, 4], dorm: [.5, 7.5], fanzone: [11.5, 4], lounge: [11.5, 7.5], medical: [5, 11.5] };
  const shade = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = a < 0 ? 255 : 0, q = Math.abs(a), m = v => Math.round((f - v) * q + v); return '#' + ((1 << 24) + (m(n >> 16 & 255) << 16) + (m(n >> 8 & 255) << 8) + m(n & 255)).toString(16).slice(1); };
  const tri = c => [shade(c, -.16), c, shade(c, .24)];
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const sp = (gx, gy, z = 0) => [Math.round(OX + (gx - gy) * 8), Math.round(OY + (gx + gy) * 4 - z)];

  function ctx2d(w, h, ox, oy) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
    const P = (gx, gy, z = 0) => [Math.round(ox + (gx - gy) * 8), Math.round(oy + (gx + gy) * 4 - z)];
    const px = (a, b, pw, ph, c) => { x.fillStyle = c; x.fillRect(a, b, pw, ph); };
    const poly = (pts, c) => {
      x.fillStyle = c;
      const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let y = y0; y < y1; y++) {
        const yy = y + .5; let lo = 1e9, hi = -1e9;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) { const xx = a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); lo = Math.min(lo, xx); hi = Math.max(hi, xx); }
        }
        if (hi >= lo) { const l = Math.round(lo); x.fillRect(l, y, Math.max(1, Math.round(hi) - l), 1); }
      }
    };
    const line = (a, b, c) => {
      let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      x.fillStyle = c;
      for (;;) { x.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    };
    const tile = (gx, gy, tw, td, z, c) => poly([P(gx, gy, z), P(gx + tw, gy, z), P(gx + tw, gy + td, z), P(gx, gy + td, z)], c);
    const box = (gx, gy, bw, bd, z0, bh, c) => {
      poly([P(gx, gy + bd, z0), P(gx + bw, gy + bd, z0), P(gx + bw, gy + bd, z0 + bh), P(gx, gy + bd, z0 + bh)], c[1]);
      poly([P(gx + bw, gy, z0), P(gx + bw, gy + bd, z0), P(gx + bw, gy + bd, z0 + bh), P(gx + bw, gy, z0 + bh)], c[2]);
      poly([P(gx, gy, z0 + bh), P(gx + bw, gy, z0 + bh), P(gx + bw, gy + bd, z0 + bh), P(gx, gy + bd, z0 + bh)], c[0]);
      if (bh > 1) { const hi = shade(c[0], -.22); line(P(gx, gy + bd, z0 + bh), P(gx + bw, gy + bd, z0 + bh), hi); line(P(gx + bw, gy, z0 + bh), P(gx + bw, gy + bd, z0 + bh), hi); }
    };
    const diamond = (cx, cy, r, c) => poly([[cx, cy - (r >> 1)], [cx + r, cy], [cx, cy + (r >> 1)], [cx - r, cy]], c);
    return { cv, x, P, px, poly, line, tile, box, diamond };
  }

  /* ----- 시설 건물 ----- */
  function shell(S, o, l, mx) {
    const i = Math.round((l - 1) * 4 / Math.max(1, mx - 1)), f = [.9, 1.1, 1.35, 1.6, 1.85][i], fl = [1, 1, 2, 2, 3][i], fh = 7;
    const m = (2 - f) / 2, hgt = fl * fh, top = 1 + hgt;
    const L = (t, z) => S.P(m + t * f, m + f, z), R = (t, z) => S.P(m + f, m + t * f, z);
    S.box(0, 0, 2, 2, 0, 1, tri(o.pad || '#4a5393'));
    S.box(m, m, f, f, 1, hgt, tri(o.wall));
    for (let k = 1; k < fl; k++) { S.line(L(0, 1 + k * fh), L(1, 1 + k * fh), shade(o.wall, .3)); S.line(R(0, 1 + k * fh), R(1, 1 + k * fh), shade(o.wall, .45)); }
    const nc = Math.max(2, Math.round(f * 2.2));
    for (let k = 0; k < fl; k++) for (let c = 0; c < nc; c++) {
      const t = (c + .5) / nc;
      if (!(k === 0 && Math.abs(t - .5) < .2)) { const p = L(t, 1 + k * fh + 3.5); S.px(p[0] - 1, p[1] - 1, 2, 3, o.win); }
      const q = R(t, 1 + k * fh + 3.5); S.px(q[0] - 1, q[1] - 1, 2, 3, shade(o.win, .3));
    }
    const d = L(.5, 1); S.px(d[0] - 2, d[1] - 5, 4, 5, '#10162e'); S.px(d[0] - 1, d[1] - 4, 2, 4, '#27346a');
    S.box(m - .08, m - .08, f + .16, f + .16, top, 2, tri(o.roof)); S.box(m + .2, m + .2, f - .4, f - .4, top + 2, 3, tri(shade(o.roof, .1)));
    return { m, f, fl, fh, top, L, R };
  }
  const awn = (S, g, cols) => { const n = Math.max(3, Math.round(g.f * 5)); for (let c = 0; c < n; c++) { const t = (c + .5) / n, p = g.L(t, g.fh), q = g.R(t, g.fh), col = cols[c % 2]; S.px(p[0] - 1, p[1], 2, 3, col); S.px(q[0] - 1, q[1], 2, 3, shade(col, .25)); } };
  const sign = (S, g, c, z) => S.box(g.m + .25, g.m + g.f * .45, g.f - .5, .12, z == null ? g.top + 5 : z, 4, tri(c));
  const spark = (S, pts) => pts.forEach(([a, b, c]) => { S.px(a, b, 1, 1, c); S.px(a - 1, b, 3, 1, c); S.px(a, b - 1, 1, 3, c); });

  const ART = {
    shop: (S, l, mx) => {
      const g = shell(S, { wall: '#ffe0b2', roof: '#e8590c', win: '#7dd3fc' }, l, mx);
      awn(S, g, ['#ef4444', '#fff']);
      if (l >= 2) S.box(g.m + g.f + .05, g.m + g.f - .4, .3, .3, 1, 3, tri('#c2410c'));
      if (l >= 3) sign(S, g, '#fde047');
      if (l >= 4) S.box(g.m + g.f - .05, g.m + g.f + .02, .12, .12, 1, 13, tri('#f472b6'));
      if (l >= 5) { S.box(g.m + .3, g.m + .3, .08, .08, g.top + 5, 9, tri('#9ca3af')); S.box(g.m + .38, g.m + .3, .5, .04, g.top + 10, 4, tri('#ef4444')); }
    },
    goods: (S, l, mx) => {
      const g = shell(S, { wall: '#d8c7ff', roof: '#7c3aed', win: '#fde68a', pad: '#5b3fa8' }, l, mx);
      awn(S, g, ['#f472b6', '#fff']);
      for (let k = 0; k < Math.min(l, 4); k++) { const p = g.R(.15 + k * .22, g.fh + 1.5 + (g.fl > 1 ? g.fh : 0)); S.px(p[0], p[1], 2, 4, ['#ef4444', '#38bdf8', '#fde047', '#34d399'][k]); }
      if (l >= 3) sign(S, g, '#f472b6');
      if (l >= 4) [[g.m - .15, g.m + g.f, '#f472b6'], [g.m + g.f + .1, g.m + g.f - .3, '#38bdf8']].forEach(([a, b, c]) => { const p = S.P(a, b, 13); S.px(p[0] - 1, p[1] - 2, 3, 3, c); S.px(p[0], p[1] + 1, 1, 8, '#e5e7eb'); });
      if (l >= 5) spark(S, [[10, 12, '#fff'], [52, 16, '#fde047'], [24, 4, '#f9a8d4'], [44, 30, '#fff']]);
    },
    cafe: (S, l, mx) => {
      const g = shell(S, { wall: '#e0b890', roof: '#8a3b12', win: '#fff7ed', pad: '#6b4f3a' }, l, mx);
      awn(S, g, ['#2f855a', '#fff']);
      if (l >= 2 && g.f < 1.5) { S.box(1.55, 1.55, .25, .25, 1, 3, tri('#78350f')); S.box(1.45, 1.45, .45, .45, 5, 1, tri('#ef4444')); }
      if (l >= 3) { S.box(g.m + g.f - .45, g.m + .15, .25, .25, g.top + 2, 6, tri('#92400e')); const p = S.P(g.m + g.f - .35, g.m + .25, g.top + 10); S.px(p[0], p[1], 1, 1, '#e5e7eb'); S.px(p[0] + 1, p[1] - 2, 1, 1, '#e5e7eb'); }
      if (l >= 4) for (let k = 0; k < 7; k++) { const p = g.L(k / 6, g.fh + 2); S.px(p[0], p[1], 1, 1, k % 2 ? '#fde047' : '#f472b6'); }
    },
    fanzone: (S, l) => {
      S.box(0, 0, 2, 2, 0, 1, tri('#5b3fa8'));
      if (l <= 1) { S.box(.4, .4, 1.2, 1.2, 1, 5, tri('#f472b6')); S.box(.3, .3, 1.4, 1.4, 6, 2, tri('#fde047')); S.box(.6, .6, .8, .8, 8, 2, tri('#f472b6')); S.box(.95, .95, .08, .08, 10, 7, tri('#9ca3af')); return; }
      S.box(.2, .15, 1.6, .8, 1, 3, tri('#312e81'));
      [[.2, .15], [1.72, .15], [.2, .87], [1.72, .87]].forEach(([a, b]) => S.box(a, b, .08, .08, 4, 11, tri('#9ca3af')));
      S.box(.2, .15, 1.6, .08, 15, 1, tri('#9ca3af'));
      for (let k = 0; k < 5; k++) { const p = S.P(.3 + k * .35, .96, 14); S.px(p[0], p[1], 2, 2, ['#f472b6', '#38bdf8', '#fde047', '#34d399', '#ef4444'][k]); }
      if (l >= 3) { S.box(.45, .2, 1.1, .06, 4, 9, tri('#0b1230')); S.box(.5, .27, 1.0, .02, 5, 7, tri('#38bdf8')); }
      if (l >= 4) { S.box(.15, 1.25, .5, .5, 1, 3, tri('#f472b6')); S.box(1.35, 1.25, .5, .5, 1, 3, tri('#fde047')); S.box(.1, 1.2, .6, .6, 4, 1, tri('#ef4444')); S.box(1.3, 1.2, .6, .6, 4, 1, tri('#38bdf8')); }
      for (let k = 0; k < l * 3; k++) { const p = S.P(.5 + (k * 37 % 11) / 8, 1.1 + (k * 53 % 7) / 12, 1); S.px(p[0], p[1] - 3, 2, 3, ['#f87171', '#60a5fa', '#fbbf24', '#e5e7eb', '#34d399'][k % 5]); }
      if (l >= 5) spark(S, [[14, 6, '#fff'], [50, 8, '#f9a8d4'], [32, 2, '#fde047']]);
    },
    training: (S, l) => {
      S.box(0, 0, 2, 2, 0, 1, tri('#2f7d57'));
      for (let i = 0; i < 4; i++) S.tile(0, i * .5, 2, .5, 1, i % 2 ? '#3fa070' : '#349262');
      const ln = (a, b, c, d) => S.line(S.P(a, b, 1), S.P(c, d, 1), '#d6fff0');
      ln(.1, .1, 1.9, .1); ln(1.9, .1, 1.9, 1.9); ln(1.9, 1.9, .1, 1.9); ln(.1, 1.9, .1, .1); ln(1, .1, 1, 1.9);
      [[.3, 1.6], [.7, 1.7], [1.4, 1.5]].forEach(([a, b]) => S.box(a, b, .12, .12, 1, 2, tri('#f97316')));
      if (l >= 2) { [[1.78, .55], [1.78, 1.35]].forEach(([a, b]) => S.box(a, b, .07, .07, 1, 7, tri('#e5e7eb'))); S.box(1.78, .55, .07, .87, 7, 1, tri('#e5e7eb')); }
      if (l >= 3) { S.box(.08, .08, .85, .85, 1, 9, tri('#5b6b8c')); S.box(.04, .04, .93, .93, 10, 2, tri('#38bdf8')); const d = S.P(.5, .93, 1); S.px(d[0] - 2, d[1] - 5, 4, 5, '#10162e'); }
      if (l >= 4) [[.05, 1.9], [1.9, .05]].forEach(([a, b]) => { S.box(a, b, .08, .08, 1, 16, tri('#9ca3af')); S.box(a - .08, b - .08, .24, .24, 17, 2, tri('#fef08a')); });
      if (l >= 5) { S.box(0, 0, 1, 1, 12, 2, tri('#7dd3fc')); S.box(.12, .12, .76, .76, 14, 2, tri('#a5e8ff')); S.box(.26, .26, .48, .48, 16, 2, tri('#d6f6ff')); }
    },
    dorm: (S, l, mx) => {
      const g = shell(S, { wall: '#9fb3d1', roof: '#475569', win: '#ffe58a', pad: '#3f4b78' }, l, mx);
      for (let k = 1; k < g.fl; k++) S.line(g.L(0, 1 + k * g.fh + 1), g.L(1, 1 + k * g.fh + 1), '#e5e7eb');
      if (l >= 3) S.box(g.m + g.f - .45, g.m + .15, .25, .25, g.top + 2, 6, tri('#64748b'));
      if (l >= 4) { S.box(g.m + .3, g.m + .3, .05, .05, g.top + 5, 10, tri('#9ca3af')); const p = S.P(g.m + .3, g.m + .3, g.top + 16); S.px(p[0], p[1], 1, 1, '#ef4444'); }
      if (l >= 5) S.box(g.m + .7, g.m + .7, .4, .4, g.top + 5, 4, tri('#38bdf8'));
    },
    medical: (S, l, mx) => {
      const g = shell(S, { wall: '#f4f8fb', roof: '#cbd5e1', win: '#8cc8ff', pad: '#4b5f86' }, l, mx);
      let z = g.top + 5, gy = g.m + g.f * .45;
      if (l >= 4) { S.box(g.m + .1, g.m + .1, g.f - .2, g.f - .2, z, 1, tri('#64748b')); const c = S.P(g.m + g.f / 2, g.m + g.f / 2 + .15, z + 1); S.px(c[0] - 2, c[1] - 1, 1, 3, '#fff'); S.px(c[0] + 1, c[1] - 1, 1, 3, '#fff'); S.px(c[0] - 1, c[1], 2, 1, '#fff'); z += 1; gy = g.m + .25; }
      S.box(g.m + .3, gy, g.f - .6, .12, z, 6, tri('#ffffff'));
      const c = S.P(g.m + .3 + (g.f - .6) / 2, gy + .12, z + 3); S.px(c[0] - 1, c[1] - 2, 3, 5, '#ef4444'); S.px(c[0] - 2, c[1] - 1, 5, 3, '#ef4444');
      if (l >= 3) { S.box(2.05, .9, .5, .3, 0, 3, tri('#ffffff')); S.box(2.04, .89, .52, .32, 1, 1, tri('#ef4444')); }
    },
    lounge: (S, l, mx) => {
      const g = shell(S, { wall: '#1f6f78', roof: '#0f4c5c', win: '#ffd166', pad: '#2b3b6b' }, l, mx);
      S.line(g.L(0, g.fh - .5), g.L(1, g.fh - .5), '#22d3ee'); S.line(g.R(0, g.fh - .5), g.R(1, g.fh - .5), '#0ea5b7');
      if (l >= 3) { S.box(g.m + .1, g.m + .1, g.f - .2, g.f - .2, g.top + 5, 1, tri('#334155')); S.box(g.m + .2, g.m + .25, .5, .2, g.top + 6, 2, tri('#f472b6')); S.box(g.m + g.f - .7, g.m + .55, .2, .5, g.top + 6, 2, tri('#a78bfa')); }
      if (l >= 4) for (let k = 0; k < 3; k++) S.box(g.m + .2 + k * .4, g.m + g.f - .45, .3, .3, g.top + 6, 3, tri('#22c55e'));
      if (l >= 5) { const p = S.P(g.m - .2, g.m + g.f, 0); S.px(p[0] - 1, p[1] - 12, 2, 12, '#78350f'); S.diamond(p[0], p[1] - 14, 7, '#22c55e'); S.diamond(p[0], p[1] - 17, 4, '#86efac'); }
    }
  };

  function site(S) {
    S.box(0, 0, 2, 2, 0, 1, tri('#6b5b45'));
    S.box(.3, .4, .5, .5, 1, 4, tri('#c2410c')); S.box(.45, .5, .3, .3, 5, 3, tri('#ea580c')); S.box(1.2, .35, .35, .35, 1, 3, tri('#9ca3af'));
    S.box(1.5, 1.4, .15, .15, 1, 24, tri('#facc15'));
    S.line(S.P(1.55, 1.45, 25), S.P(.5, .7, 23), '#facc15'); S.line(S.P(.9, 1.0, 23), S.P(.9, 1.0, 16), '#e5e7eb'); S.box(.82, .92, .16, .16, 14, 2, tri('#ef4444'));
    [[.1, .1], [1.9, .1], [1.9, 1.9], [.1, 1.9]].forEach(([a, b]) => S.box(a - .05, b - .05, .1, .1, 1, 5, tri('#facc15')));
    [[[.1, 1.9], [1.9, 1.9]], [[1.9, .1], [1.9, 1.9]]].forEach(([a, b]) => {
      const p = S.P(a[0], a[1], 5), q = S.P(b[0], b[1], 5); S.line(p, q, '#fde047');
      for (let t = 0; t < 1; t += .12) S.px(Math.round(p[0] + (q[0] - p[0]) * t), Math.round(p[1] + (q[1] - p[1]) * t), 2, 1, '#10162e');
    });
  }

  const spriteCv = new Map();
  const facCanvas = (id, l) => { const k = id + ':' + l; if (!spriteCv.has(k)) { const S = ctx2d(64, 80, 32, 52); if (l) ART[id](S, l, FC().defs[id].max); else site(S); spriteCv.set(k, S.cv); } return spriteCv.get(k); };
  const spriteUrl = (id, l) => facCanvas(id, l).toDataURL();

  /* ----- 씬 ----- */
  const inLot = (gx, gy, pad) => Object.values(LOT).some(([a, b]) => gx >= a - pad && gx <= a + 2 + pad && gy >= b - pad && gy <= b + 2 + pad);
  const CROWD = ['#f87171', '#60a5fa', '#fbbf24', '#e5e7eb', '#34d399', '#f472b6'];

  function drawSpace(S, R) {
    ['#070a24', '#0a0e2e', '#0e1338', '#131944', '#181f50', '#1d255a'].forEach((c, i) => S.px(0, i * 32, W, 32, c));
    [[44, 150, 'rgba(168,85,247,.10)'], [200, 40, 'rgba(34,211,238,.09)'], [196, 150, 'rgba(236,72,153,.08)'], [120, 20, 'rgba(99,102,241,.08)']].forEach(([cx, cy, c]) => { for (let i = 0; i < 70; i++) S.px(cx + Math.floor((R() - .5) * 70), cy + Math.floor((R() - .5) * 32), 3 + Math.floor(R() * 7), 2 + Math.floor(R() * 3), c); });
    for (let i = 0; i < 100; i++) S.px(Math.floor(R() * W), Math.floor(R() * H), 1, 1, R() < .2 ? '#fff' : '#8ea0ff');
    const cx = 30, cy = 30;
    for (let dy = -12; dy <= 12; dy++) { const h = Math.floor(Math.sqrt(144 - dy * dy)); S.px(cx - h, cy + dy, h * 2 + 1, 1, dy < -4 ? '#f0abfc' : dy < 4 ? '#c084fc' : '#7c3aed'); }
    for (let a = 0; a < 6.3; a += .08) { const x = Math.round(cx + Math.cos(a) * 20), y = Math.round(cy + Math.sin(a) * 5); if (Math.sin(a) > 0 || Math.abs(x - cx) > 12) S.px(x, y, 1, 1, '#fde68a'); }
  }

  function drawPeople(S, R, n) {
    const out = [];
    for (let t = 0; t < 400 && out.length < n; t++) {
      const gx = 1.6 + R() * 11, gy = 1.6 + R() * 11, inRing = (gx >= 2 && gx <= 3 || gx >= 11 && gx <= 12) && gy >= 2 && gy <= 12 || (gy >= 2 && gy <= 3 || gy >= 11 && gy <= 12) && gx >= 2 && gx <= 12;
      if (!inRing || inLot(gx, gy, .3)) continue;
      const c = CROWD[Math.floor(R() * CROWD.length)];
      out.push({ k: gx + gy, f: () => { const p = S.P(gx, gy); S.px(p[0], p[1] - 4, 2, 1, '#f5cfa3'); S.px(p[0], p[1] - 3, 2, 2, c); S.px(p[0], p[1] - 1, 2, 1, '#1f2937'); } });
    }
    return out;
  }

  const sceneCache = new Map();
  function scene(levels, sel, fb) {
    const key = levels.join('.') + '|' + sel + '|' + fb;
    if (sceneCache.has(key)) return sceneCache.get(key);
    const S = ctx2d(W, H, OX, OY), R = rng(21), ids = FC().order;
    drawSpace(S, rng(11));
    const a = S.P(0, N), b = S.P(N, N), c = S.P(N, 0), T = 10, ap = b[1] + T + 18;
    S.poly([[a[0], a[1] + T], [b[0], b[1] + T], [OX, ap]], '#161b45'); S.poly([[b[0], b[1] + T], [c[0], c[1] + T], [OX, ap]], '#10143a');
    S.poly([a, b, [b[0], b[1] + T], [a[0], a[1] + T]], '#1b2150'); S.poly([b, c, [c[0], c[1] + T], [b[0], b[1] + T]], '#12163a');
    S.line(a, b, '#38bdf8'); S.line(b, c, '#38bdf8'); S.line([a[0], a[1] + T], [b[0], b[1] + T], '#6d44c9'); S.line([b[0], b[1] + T], [c[0], c[1] + T], '#4c2f94');
    for (let i = 0; i < 9; i++) S.px(OX - 24 + Math.floor(R() * 48), b[1] + T + 2 + Math.floor(R() * 12), 1, 2, i % 2 ? '#22d3ee' : '#c084fc');
    for (let gx = 0; gx < N; gx++) for (let gy = 0; gy < N; gy++) {
      const path = ((gx === 2 || gx === 11) && gy >= 2 && gy <= 11) || ((gy === 2 || gy === 11) && gx >= 2 && gx <= 11);
      S.tile(gx, gy, 1, 1, 0, path ? ((gx + gy) % 2 ? '#4c5799' : '#46508f') : ((gx + gy) % 2 ? '#2a3366' : '#252d5c'));
    }
    S.poly([S.P(3, 11, 0), S.P(11, 11, 0), S.P(11, 11, 2), S.P(3, 11, 2)], '#2b3157'); S.poly([S.P(11, 3, 0), S.P(11, 11, 0), S.P(11, 11, 2), S.P(11, 3, 2)], '#1e2347');
    for (let gx = 3; gx < 11; gx++) for (let gy = 3; gy < 11; gy++) S.tile(gx, gy, 1, 1, 2, (gx + gy) % 2 ? '#6a74b8' : '#5f69ab');
    for (let gx = 5; gx < 10; gx++) S.tile(gx, 5, 1, 4, 2, gx % 2 ? '#1fb37f' : '#19a06f');
    const ln = (p, q, r, s) => S.line(S.P(p, q, 2), S.P(r, s, 2), '#d6fff0');
    ln(5.2, 5.2, 9.8, 5.2); ln(9.8, 5.2, 9.8, 8.8); ln(9.8, 8.8, 5.2, 8.8); ln(5.2, 8.8, 5.2, 5.2); ln(7.5, 5.2, 7.5, 8.8);
    ln(5.2, 6, 6.2, 6); ln(6.2, 6, 6.2, 8); ln(6.2, 8, 5.2, 8); ln(9.8, 6, 8.8, 6); ln(8.8, 6, 8.8, 8); ln(8.8, 8, 9.8, 8);
    for (let t = 0, pr = null; t <= 6.4; t += .25) { const p = S.P(7.5 + Math.cos(t) * .9, 7 + Math.sin(t) * .9, 2); if (pr) S.line(pr, p, '#d6fff0'); pr = p; }

    const objs = [], dens = 2 + fb;
    const stand = (gx, gy, h, col) => objs.push({ k: gx + gy + 2, f: () => {
      S.box(gx, gy, 1, 1, 2, h, tri(col));
      const r = rng(gx * 31 + gy * 7);
      for (let i = 0; i < dens; i++) { const p = S.P(gx + .15 + r() * .7, gy + .15 + r() * .7, 2 + h); S.px(p[0] - 1, p[1] - 1, 2, 2, CROWD[Math.floor(r() * CROWD.length)]); }
    } });
    for (let gx = 4; gx <= 9; gx++) stand(gx, 4, 5, '#8b5cf6');
    for (let gx = 3; gx <= 10; gx++) stand(gx, 3, 10, '#6d44c9');
    for (let gy = 5; gy <= 8; gy++) stand(4, gy, 5, '#8b5cf6');
    for (let gy = 4; gy <= 9; gy++) stand(3, gy, 10, '#6d44c9');
    for (let gx = 5; gx <= 9; gx++) stand(gx, 9, 3, '#e879f9');
    for (let gy = 5; gy <= 8; gy++) stand(10, gy, 3, '#e879f9');
    objs.push({ k: 12.2, f: () => {
      S.box(5, 3, 4, .15, 12, 9, tri('#2a1e6a'));
      const pt = (t, z) => S.P(5 + t * 4, 3.15, z);
      S.poly([pt(.04, 13), pt(.5, 13), pt(.5, 20), pt(.04, 20)], '#d946ef'); S.poly([pt(.5, 13), pt(.96, 13), pt(.96, 20), pt(.5, 20)], '#22d3ee');
      const s = pt(.5, 16.5); S.px(s[0] - 1, s[1] - 1, 3, 3, '#fff'); S.px(s[0], s[1] - 2, 1, 5, '#fff');
    } });
    [[2.6, 2.6], [11.3, 2.6], [2.6, 11.3], [11.3, 11.3]].forEach(([gx, gy]) => objs.push({ k: gx + gy + .3, f: () => { S.box(gx, gy, .2, .2, 0, 28, tri('#9ca3af')); S.box(gx - .15, gy - .15, .5, .5, 28, 3, tri('#fef9c3')); } }));
    [5.05, 9.85].forEach(gx => objs.push({ k: gx + 7.5, f: () => { S.box(gx, 6.7, .1, .6, 2, 3, tri('#f1f5f9')); } }));
    drawPeople(S, rng(5), 18 + fb * 6).forEach(o => objs.push(o));
    const tr = rng(9); let placed = 0;
    for (let t = 0; t < 300 && placed < 14; t++) {
      const gx = .4 + tr() * 13.2, gy = .4 + tr() * 13.2;
      if (inLot(gx, gy, .7) || (gx > 1.7 && gx < 12.3 && gy > 1.7 && gy < 12.3)) continue;
      const kind = tr() < .4; placed++;
      objs.push({ k: gx + gy, f: () => {
        const p = S.P(gx, gy), cc = kind ? ['#3b2a7a', '#5b3fa8', '#8b5cf6'] : ['#14532d', '#15803d', '#22c55e'];
        S.px(p[0] - 3, p[1] - 1, 6, 2, 'rgba(0,0,0,.25)'); S.px(p[0] - 1, p[1] - 4, 2, 4, '#5b3a1e');
        S.diamond(p[0], p[1] - 6, 7, cc[0]); S.diamond(p[0], p[1] - 10, 5, cc[1]); S.diamond(p[0], p[1] - 13, 3, cc[2]);
      } });
    }
    ids.forEach((id, i) => { const [gx, gy] = LOT[id], p = S.P(gx, gy); objs.push({ k: gx + gy + 4, f: () => S.x.drawImage(facCanvas(id, levels[i]), p[0] - 32, p[1] - 52) }); });
    objs.sort((p, q) => p.k - q.k).forEach(o => o.f());
    if (sel && LOT[sel]) {
      const [gx, gy] = LOT[sel], q = [[gx, gy], [gx + 2, gy], [gx + 2, gy + 2], [gx, gy + 2]].map(([u, v]) => S.P(u, v, 1));
      for (let k = 0; k < 4; k++) { S.line(q[k], q[(k + 1) % 4], '#6ee7ff'); S.line([q[k][0], q[k][1] + 1], [q[(k + 1) % 4][0], q[(k + 1) % 4][1] + 1], 'rgba(110,231,255,.5)'); }
    }
    const url = S.cv.toDataURL();
    if (sceneCache.size > 12) sceneCache.clear();
    sceneCache.set(key, url);
    return url;
  }

  /* ---------- 화면 ---------- */
  const pct = v => Math.round(v * 100), n1 = v => +v.toFixed(1);
  const LBL = {
    inc: v => `부가 수입 +${pct(v)}%`, fan: v => `팬 증가 +${pct(v)}%`, tix: v => `티켓 수입 +${pct(v)}%`,
    form: v => `기본 폼 +${n1(v)}`, formFloor: v => `폼 하한 +${n1(v)}`, mental: v => `기본 멘탈 +${n1(v)}`, mentalFloor: v => `멘탈 하한 +${n1(v)}`,
    trouble: v => `트러블 −${pct(v)}%`, recover: v => `회복 +${n1(v)}`, chem: v => `팀워크 +${n1(v)}`, grow: v => `육성 성장 +${pct(v)}%`
  };
  const fxText = (c, l) => Object.keys(c).map(k => LBL[k](c[k] * l)).join(' · ');
  let sel = 'shop', pop = null;
  const FIX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';          // 투명 1px (정지 이미지 준비 전 자리표시 — gif 가 재생되지 않게)

  const buyBtn = (g, id) => {
    const c = costOf(g, id), l = lv(g, id);
    if (c == null) return '<button class="btn dis" disabled>최대 레벨</button>';
    return `<button class="btn ${g.club.funds >= c ? 'primary' : 'dis'}" data-act="facBuy" data-id="${id}">${l ? '업그레이드' : '건설'} · ${money(c)}</button>`;
  };
  const MG = () => FC().managers.list;
  /* 매니저 사진은 하나(LK.still) · GIF 는 번호 순서(LK.list, 파일 img/manager/manager{n}.gif) — config-mascot.js 의 CONFIG.mascot.look */
  const LK = () => Object.assign({ still: 'img/manager/manager.png', gif: 'img/manager/manager{n}.gif', thumb: '', gifMs: 6000, list: [] }, (CONFIG.mascot && CONFIG.mascot.look) || {});
  const gifOf = n => LK().list[n - 1], gifSrc = n => LK().gif.replace('{n}', n), qa = v => String(v == null ? '' : v).replace(/"/g, '&quot;');
  /* ---------- 썸네일(상점)은 정지 이미지 ----------
     CONFIG.mascot.look.thumb 에 'img/manager/manager{n}.png' 처럼 적으면 그 png 를 그대로 사용 · 비워 두면 gif 의 첫 프레임을 한 번 캡처해서 사용(파일 추가 불필요) */
  const FZ = {};          // gif 번호 → 첫 프레임 dataURL (null: 만드는 중 · '': 실패)
  function freeze(n) {
    if (FZ[n] !== undefined) return; FZ[n] = null;
    const im = new Image();
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); FZ[n] = c.toDataURL('image/png'); } catch (e) { FZ[n] = ''; } };          // file:// 처럼 캡처가 막히면 실패 처리
    im.onerror = () => { FZ[n] = ''; };
    im.src = gifSrc(n);
  }
  const freezeAll = () => { if (!LK().thumb) LK().list.forEach((m, i) => freeze(i + 1)); };
  const thumbOf = n => { const t = LK().thumb; if (t) return t.replace('{n}', n); freeze(n); return FZ[n] || (FZ[n] === '' ? LK().still : FIX); };
  window.addEventListener('load', () => setTimeout(freezeAll, 1500));          // 상점을 열기 전에 미리 만들어 둠

  /* ---------- 사진을 누르면 gif 가 재생되고 끝나면 png 로 복귀 (duel.js 의 특전 GIF 와 같은 방식) ---------- */
  const gifBlob = {}, gifBad = {};
  let gifUrl = '', gifT = 0, gifBusy = false;
  async function gifBlobSrc(n) {          // 한 번 받은 gif 를 매번 새 주소로 만들어 항상 첫 프레임부터 재생
    const url = gifSrc(n);
    try {
      if (!gifBlob[n]) { const r = await fetch(url); if (!r.ok) { gifBad[n] = 1; return null; } gifBlob[n] = await r.blob(); }
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      return (gifUrl = URL.createObjectURL(gifBlob[n]));
    } catch (e) { return url + (url.includes('?') ? '&' : '?') + 'r=' + Date.now(); }          // fetch 가 막히면 주소만 바꿔 대체
  }
  function preGif(n) { if (!n || gifBlob[n] || gifBad[n]) return; fetch(gifSrc(n)).then(r => (r.ok ? r.blob() : (gifBad[n] = 1, null))).then(b => { if (b) gifBlob[n] = b; }).catch(() => { /* 미리받기 실패는 무시 */ }); }
  async function playGif(box) {
    const n = mgState(Game.G).gif, img = box && box.querySelector('img'); if (!n || gifBad[n] || gifBusy || !img) return;
    gifBusy = true;
    const png = img.getAttribute('src'), src = await gifBlobSrc(n);
    if (!src) { gifBusy = false; return; }
    const back = () => { clearTimeout(gifT); gifBusy = false; img.onload = img.onerror = null; box.classList.remove('gif'); if (img.isConnected) img.src = png; };
    img.onerror = () => { gifBad[n] = 1; back(); };
    img.onload = () => { clearTimeout(gifT); box.classList.add('gif'); gifT = setTimeout(back, LK().gifMs || 6000); };
    img.src = src;
  }
  const mgState = g => {
    const s = (g.mgr = g.mgr || { have: [1], cur: 1 }); s.have = s.have.filter(n => MG()[n - 1]); if (!s.have.includes(1)) s.have.unshift(1); s.cur = 1;
    s.gifs = (s.gifs || []).filter(n => gifOf(n)); if (s.gif && !s.gifs.includes(s.gif)) s.gif = 0; return s;
  };
  const mgSum = g => { const t = { sk: {} }; mgState(g).have.forEach(n => { const m = (MG()[n - 1] || {}).fx || {}; Object.keys(m).forEach(k => { if (k === 'sk') Object.keys(m.sk).forEach(q => { t.sk[q] = (t.sk[q] || 0) + m.sk[q]; }); else t[k] = (t[k] || 0) + m[k]; }); }); return t; };
  const mgName = n => (MG()[n - 1] || {}).name || `매니저 ${n}`;
  const skName = k => (CONFIG.pro.skills.find(s => s.id === k) || { name: k }).name;
  const nick = () => { try { return localStorage.getItem('cosmic_manager') || ''; } catch (e) { return ''; } };

  function popup(g, id) {
    const d = FC().defs[id], l = lv(g, id), c = costOf(g, id);
    return `<div class="fac-pop-head"><img class="px" src="${spriteUrl(id, l)}" alt=""><div><b>${d.icon} ${d.name}</b><small>Lv.${l} / ${d.max}</small><i class="fac-pips">${Array.from({ length: d.max }, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i></div></div>
      <p class="fac-pop-desc">${d.desc}</p>
      <dl class="fac-pop-fx"><div><dt>현재</dt><dd>${l ? fxText(d.fx, l) : '효과 없음'}</dd></div>${l < d.max ? `<div class="next"><dt>Lv.${l + 1}</dt><dd>${fxText(d.fx, l + 1)}</dd></div>` : ''}</dl>
      <div class="fac-pop-foot"><small>보유 ${money(g.club.funds)}${c != null ? ` · 필요 ${money(c)}` : ''}</small>${buyBtn(g, id)}</div>`;
  }

  function screen() {
    clearTimeout(gifT); gifBusy = false;          // 화면이 다시 그려지면 재생 중이던 gif 는 png 로 복귀
    const g = Game.G, c = g && g.club;
    if (!c) return '<section class="glass panel"><p class="empty">구단 정보가 없습니다.</p></section>';
    const ids = FC().order, defs = FC().defs, x = fx(g), bs = base(g), lu = Club.lineup(g).filter(Boolean);
    const avg = f => (lu.length ? Math.round(lu.reduce((s, p) => s + f(p), 0) / lu.length) : null);
    const chip = (k, v) => `<span class="fac-chip"><small>${k}</small><b>${v}</b></span>`;
    const pair = (k, a, b) => (a == null ? '' : chip(k, a === b ? a : `${a} → ${b}`));
    const chips = [
      chip('폼 기본값', bs.form === B0().form ? bs.form : `${B0().form} → ${bs.form}`),
      chip('멘탈 기본값', bs.mental === B0().mental ? bs.mental : `${B0().mental} → ${bs.mental}`),
      pair('트러블', avg(p => p.trouble ?? 0), avg(p => eff(g, p).trouble)),
      x.inc ? chip('부가 수입', `+${pct(x.inc)}%`) : '', x.tix ? chip('티켓 수입', `+${pct(x.tix)}%`) : '', x.fan ? chip('팬 증가', `+${pct(x.fan)}%`) : '',
      x.recover ? chip('컨디션 회복', `+${n1(x.recover)}`) : '', x.chem ? chip('팀워크', `+${n1(x.chem)}`) : '', x.grow ? chip('육성 성장', `+${pct(x.grow)}%`) : '',
      ...Object.keys(x.sk).map(k => chip(skName(k), `+${x.sk[k]}`))
    ].join('');
    const order = ids.slice().sort((p, q) => LOT[p][0] + LOT[p][1] - LOT[q][0] - LOT[q][1]);
    const spots = order.map(id => {
      const l = lv(g, id), [gx, gy] = LOT[id], p = sp(gx + 1, gy + 1);
      return `<button class="fac-spot ${sel === id ? 'on' : ''} ${l ? '' : 'empty'}" style="left:${((p[0] - 18) / W * 100).toFixed(2)}%;top:${((p[1] - 38) / H * 100).toFixed(2)}%;width:${(36 / W * 100).toFixed(2)}%;height:${(48 / H * 100).toFixed(2)}%" data-act="facSel" data-id="${id}" title="${defs[id].name}"><b class="fac-lv">${l ? 'Lv.' + l : defs[id].name}</b></button>`;
    }).join('');
    const drop = pop && lv(g, pop) ? (() => { const [gx, gy] = LOT[pop], p0 = sp(gx, gy); return `<img class="fac-drop" src="${spriteUrl(pop, lv(g, pop))}" style="left:${((p0[0] - 32) / W * 100).toFixed(2)}%;top:${((p0[1] - 52) / H * 100).toFixed(2)}%;width:${(64 / W * 100).toFixed(2)}%" alt="">`; })() : '';
    const sc = scene(ids.map(id => lv(g, id)), sel, Math.min(6, Math.floor((c.fans || 0) / 2000)));
    const ms = mgState(g), cm = MG()[0];
    pop = null; preGif(ms.gif);
    return `<section class="fac-view"><div class="glass panel team-head"><div><h2>🏟 구장 꾸미기</h2><p>시설을 눌러 건설하고 업그레이드하세요.</p></div><button class="btn" data-act="nav" data-view="club">← 구단 관리</button></div>
      <div class="fac-layout">
        <aside class="glass fac-mgr"><div class="fac-mgr-img ${ms.gif ? 'has-gif' : ''}" ${ms.gif ? 'data-act="mgrPlay"' : ''}><img src="${mgrLook(g).src}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>🧑‍💼</span></div><div class="fac-mgr-info"><b>${mgName(1)}</b><small>${cm.role}</small><small class="fac-mgr-hint">${ms.gif ? '사진을 누르면 GIF가 재생돼요 · GIF는 상점에서 바꿀 수 있어요' : '🔒 GIF는 상점에서 살 수 있어요 · 구입하면 사진을 눌러 재생할 수 있어요'}</small><button class="btn small" data-shop="open" data-cat="mgr">🛍 GIF 상점</button><small>${nick() ? nick() + ' 감독 · ' : ''}${g.teamName || ''}</small><em>💰 ${money(c.funds)}</em></div></aside>
        <div class="fac-right"><div class="fac-effects">${chips || '<span class="fac-none">적용 중인 효과가 없습니다.</span>'}</div><div class="fac-scene"><img class="fac-bg" src="${sc}" alt="">${drop}${spots}</div></div>
      </div></section>`;
  }

  const done = r => {
    if (r && r.msg) UI.toast(r.msg, r.ok ? 'good' : 'warn');
    Game.save(); UI.refresh();
    const box = document.querySelector('#modal .fac-modal'); if (box) box.innerHTML = popup(Game.G, sel);
  };
  const actions = {
    facSel(el) { sel = el.dataset.id; UI.refresh(); UI.modal(popup(Game.G, sel), 'fac-modal'); },
    facBuy(el) { sel = el.dataset.id; done(buy(Game.G, sel)); },
    mgrPlay(el) { playGif(el); }
  };

  UI.addView('facility', screen);
  const mgrLook = g => { const s = mgState(g), o = Olympics.look(g); return { no: 1, src: o.still || LK().still, name: mgName(1), n: 1, gif: s.gif || 0, gifSrc: o.gif || (s.gif ? gifSrc(s.gif) : ''), gifMs: LK().gifMs }; };
  (window.ShopCats = window.ShopCats || []).push({          // 상점 › 구단 매니저: GIF 구입·착용(착용한 GIF 가 매니저 사진을 눌렀을 때 재생됨)
    id: 'mgr', icon: '🧑‍💼', name: '구단 매니저', sub: '구입 후 착용하면 매니저 사진을 눌렀을 때 GIF가 재생돼요 · 썸네일은 정지 이미지예요',
    items: () => { const g = Game.G, s = g && g.club ? mgState(g) : { gifs: [], gif: 0 }; return LK().list.map((m, i) => ({ id: i + 1, name: m.name || `GIF ${i + 1}`, desc: m.desc || '', price: m.price || 0, img: thumbOf(i + 1), tag: 'GIF', owned: s.gifs.includes(i + 1), on: s.gif === i + 1 })); },
    buy: id => { const s = mgState(Game.G); if (!s.gifs.includes(id)) s.gifs.push(id); if (!s.gif) s.gif = id; },
    wear: id => { const s = mgState(Game.G); if (s.gifs.includes(+id)) { s.gif = +id; Game.save(); UI.refresh(); } },
    hidden: () => !LK().list.length
  });
  return { screen, mgrLook, lv, fx, eff, base, clean, mgrFx: mgSum, troubleMul, matchIncome, costOf, buy, actions };
})();

