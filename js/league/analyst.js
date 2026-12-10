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
