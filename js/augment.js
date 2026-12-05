/* augment.js — 2대2 투기장 증강 (실버 < 골드 < 프리즘)
   · 로드 위치: battle.js 다음, arena.js 앞 (index.html)
   · 증강 정의는 아래 DEFS 에서 수정합니다. 수치는 각 항목의 숫자만 고치면 됩니다.
   · 전투 코어(battle.js)는 증강이 켜진 판(rule.aug)에서만 Aug.* 를 부릅니다. 리그·균열침공에는 영향이 없습니다.
   · 훅 종류: give(시작/선택 즉시) · stat(능력치 보정) · dmgOut(내가 주는 피해 배율) · dmgIn(내가 받는 피해 배율)
            hit(내가 때린 뒤) · hurt(내가 맞은 뒤) · save(치명타 직전 구제) · kill(내 팀 처치) · dead(내 팀 사망)
            ult(궁극기 시전) · tick(매 틱) · cdMul(스킬 쿨다운 배율) · ultMul(궁극기 충전 배율)
   · 모든 훅은 try/catch 로 감싸 증강 오류가 전투를 멈추지 않게 합니다. */

const Aug = (() => {
  const TIER = {
    silver: { name: '실버', en: 'SILVER', c: '#cbd5e1' },
    gold: { name: '골드', en: 'GOLD', c: '#facc15' },
    prism: { name: '프리즘', en: 'PRISM', c: '#e879f9' }
  };
  const TAG = { trade: '트레이드오프', trig: '트리거', quest: '퀘스트', rand: '도박', grow: '성장', syn: '듀오 시너지', start: '시작 효과' };

  /* ---------- 도우미 ---------- */
  const fr = u => u.hp / u.maxHp;
  const team = (b, t) => b.units.filter(u => u.team === t && !u.struct);
  const alive = (b, t) => team(b, t).filter(u => u.alive);
  const mate = (b, u) => b.units.find(a => a.team === u.team && a !== u && !a.struct && a.alive) || null;
  const foes = (b, t) => b.units.filter(u => u.team === 1 - t && !u.struct && u.alive);
  const say = (b, u, name, good) => b.emit({ type: 'status', src: u, dst: u, name, good: good !== false });
  const ring = (b, x, y, r, color) => b.emit({ type: 'aoe', x, y, radius: r, color });
  const scaleHp = (u, m) => { const r = u.hp / u.maxHp; u.maxHp = Math.round(u.maxHp * m); u.hp = Math.max(1, Math.min(u.maxHp, Math.round(u.maxHp * r))); };
  const once = (S, u) => { const k = u.id; if (S.u[k]) return false; S.u[k] = 1; return true; };
  const cdHalf = (u, k) => { for (const id in u.cds) if (u.cds[id] > 0) u.cds[id] = Math.floor(u.cds[id] * k); };

  /* ================= 증강 목록 ================= */
  const DEFS = {};
  const add = (id, tier, ico, name, desc, tag, o) => { DEFS[id] = Object.assign({ id, tier, ico, name, desc, tag }, o); };

  /* ---------- 실버: 작지만 개성 있는 효과 ---------- */
  add('bulwark', 'silver', '🛡', '든든한 시작', '전투 시작 시 두 파이터가 최대 체력 25%의 보호막을 얻습니다 (15초).', 'start', {
    give(b, t) { alive(b, t).forEach(u => b.shield(u, u, u.maxHp * 0.25, 15, '든든한 시작')); }
  });
  add('firststrike', 'silver', '⚡', '첫 일격', '각 파이터의 첫 번째 공격·스킬 피해가 +60% 강해집니다.', 'trig', {
    dmgOut(b, src, t, o, S) { if (!(o.basic || o.skill) || t.st.some(s => s.invuln) || !once(S, src)) return 1; return 1.6; }
  });
  add('hunter', 'silver', '🎯', '사냥꾼의 직감', '체력 50% 이하인 적에게 주는 피해가 +15% 증가합니다.', 'trig', {
    dmgOut(b, src, t) { return fr(t) <= 0.5 ? 1.15 : 1; }
  });
  add('firstaid', 'silver', '🩹', '응급 처치', '체력이 30% 아래로 떨어지면 한 번, 최대 체력 25%를 즉시 회복합니다 (파이터별 1회).', 'trig', {
    tick(b, t, S) { alive(b, t).forEach(u => { if (fr(u) < 0.3 && once(S, u)) { b.heal(u, u, u.maxHp * 0.25, '응급 처치'); say(b, u, '응급 처치'); } }); }
  });
  add('wellspring', 'silver', '💧', '마나 샘', '마나 회복이 +40% 빨라지고 스킬 쿨다운이 10% 줄어듭니다.', null, {
    give(b, t) { team(b, t).forEach(u => { u.mpMul *= 1.4; }); },
    cdMul: () => 0.9
  });
  add('eagle', 'silver', '👁', '날카로운 눈', '치명타 확률 +15%, 치명타 피해 +20%.', null, {
    stat(b, u, k, v) { return k === 'crit' ? v + 0.15 : k === 'critDmg' ? v + 0.2 : v; }
  });
  add('thorns', 'silver', '🌵', '가시 갑옷', '피격 시 받은 피해의 15%를 공격자에게 되돌립니다.', 'trig', {
    hurt(b, t, src, res, o) { if (res.dealt > 0 && !o.dot && src && src.alive && src !== t) b.deal(t, src, { type: 'true', raw: res.dealt * 0.15, aug: 1, noPassive: 1, noLeech: 1, via: '가시 갑옷' }); }
  });
  add('charger', 'silver', '🔋', '궁극기 충전기', '궁극기 게이지 충전 속도가 +35% 증가합니다.', null, {
    ultMul: () => 1.35
  });
  add('duoguard', 'silver', '🤝', '철벽 듀오', '짝이 살아 있는 동안 받는 피해가 8% 줄어듭니다.', 'syn', {
    dmgIn(b, src, t) { return mate(b, t) ? 0.92 : 1; }
  });

  /* ---------- 골드: 한 판의 색깔을 정하는 메커니즘 ---------- */
  add('bloodpact', 'gold', '🧛', '흡혈귀의 계약', '생명력 흡수 +20%. 대신 방어력·마법 저항이 10% 줄어듭니다.', 'trade', {
    stat(b, u, k, v) { return k === 'ls' ? v + 0.2 : (k === 'def' || k === 'res') ? v * 0.9 : v; }
  });
  add('glass', 'gold', '💎', '글래스 캐논', '공격력·주문력 +35%. 대신 최대 체력이 20% 줄어듭니다.', 'trade', {
    give(b, t) { team(b, t).forEach(u => scaleHp(u, 0.8)); },
    stat(b, u, k, v) { return (k === 'atk' || k === 'ap') ? v * 1.35 : v; }
  });
  add('titan', 'gold', '🫀', '거인의 심장', '최대 체력 +30%, 공격력 +8%. 대신 이동 속도가 8% 느려집니다.', 'trade', {
    give(b, t) { team(b, t).forEach(u => scaleHp(u, 1.3)); },
    stat(b, u, k, v) { return k === 'spd' ? v * 0.92 : k === 'atk' ? v * 1.08 : v; }
  });
  add('executioner', 'gold', '🪓', '처형자', '체력 30% 이하인 적에게 피해 +40%. 처치하면 처치한 파이터의 쿨다운이 절반이 됩니다.', 'trig', {
    dmgOut(b, src, t) { return fr(t) < 0.3 ? 1.4 : 1; },
    kill(b, src) { cdHalf(src, 0.5); say(b, src, '처형자'); }
  });
  add('feast', 'gold', '🍖', '피의 향연', '처치 시 4초간 공격 속도 +50%, 체력 15%를 회복합니다.', 'trig', {
    kill(b, src) { b.buff(src, 'aug_feast', 4, { name: '피의 향연', mul: { aspd: 1.5 } }); b.heal(src, src, src.maxHp * 0.15, '피의 향연'); }
  });
  add('chain', 'gold', '⛓', '연쇄 번개', '기본 공격이 30% 확률로 근처의 다른 적에게 번개를 튕깁니다 (피해의 90%).', 'trig', {
    hit(b, src, t, res, o) {
      if (!o.basic || o.aug || !(res.dealt > 0) || Math.random() > 0.3) return;
      const e = foes(b, src.team).filter(x => x !== t && b.dist(t, x) <= 16)[0]; if (!e) return;
      b.emit({ type: 'beam', x1: t.x, y1: t.y, x2: e.x, y2: e.y, w: 3, color: '#fde047' });
      b.deal(src, e, { type: 'magic', raw: res.dealt * 0.9, aug: 1, via: '연쇄 번개' });
    }
  });
  add('lastbreath', 'gold', '🕯', '불굴', '치명적인 피해를 입어도 한 번은 체력 5%로 버티고 2.5초간 무적이 됩니다 (파이터별 1회).', 'trig', {
    save(b, t, src, S) {
      if (!once(S, t)) return false;
      t.hp = Math.max(1, Math.round(t.maxHp * 0.05)); b.buff(t, 'aug_survive', 2.5, { name: '불굴', f: { invuln: true } }); return true;
    }
  });
  add('resonance', 'gold', '🔔', '공명', '짝과 12 이내로 가까이 있으면 공격력·주문력 +18%, 방어력·마법 저항 +15%.', 'syn', {
    stat(b, u, k, v) {
      if (k !== 'atk' && k !== 'ap' && k !== 'def' && k !== 'res') return v;
      const m = mate(b, u); if (!m || b.dist(u, m) > 12) return v;
      return v * (k === 'atk' || k === 'ap' ? 1.18 : 1.15);
    }
  });
  add('skillmaster', 'gold', '📘', '스킬 마스터', '스킬 쿨다운 -25%, 스킬 피해 +10%.', null, {
    cdMul: () => 0.75,
    dmgOut(b, src, t, o) { return o.skill && !o.basic ? 1.1 : 1; }
  });

  /* ---------- 프리즘: 규칙을 바꾸는 증강 ---------- */
  add('phoenix', 'prism', '🔥', '불사조', '파이터가 처음 쓰러질 때 체력 50%로 되살아나고 2초간 무적, 주변 적에게 폭발 피해를 줍니다 (파이터별 1회).', 'trig', {
    save(b, t, src, S) {
      if (!once(S, t)) return false;
      t.hp = Math.max(1, Math.round(t.maxHp * 0.5)); b.buff(t, 'aug_phoenix', 2, { name: '불사조', f: { invuln: true } });
      ring(b, t.x, t.y, 12, '#fb923c');
      foes(b, t.team).filter(e => b.dist(t, e) <= 12).forEach(e => b.deal(t, e, { type: 'magic', raw: b.raw(t, 70, 0.6, 0.6), aug: 1, via: '불사조' }));
      return true;
    }
  });
  add('encore', 'prism', '🎤', '앙코르', '궁극기를 쓰면 게이지가 60% 돌아오고, 3초간 공격 속도 +30%를 얻습니다.', 'trig', {
    ult(b, u) { b.buff(u, 'aug_encore', 3, { name: '앙코르', mul: { aspd: 1.3 } }); b.later(0.25, () => { if (u.alive) b.setUlt(u, 60); }); }
  });
  add('lifeflow', 'prism', '🌊', '생명의 흐름', '두 파이터의 체력이 서로 흐릅니다. 체력 비율이 높은 쪽이 낮은 쪽을 초당 최대 4%까지 채워 줍니다.', 'syn', {
    tick(b, t) {
      if (b.t % 20) return;
      const a = alive(b, t); if (a.length < 2) return;
      const hi = fr(a[0]) >= fr(a[1]) ? a[0] : a[1], lo = hi === a[0] ? a[1] : a[0], d = Math.min((fr(hi) - fr(lo)) / 2, 0.04);
      if (d < 0.01) return;
      hi.hp -= d * hi.maxHp; lo.hp += d * lo.maxHp;
    }
  });
  add('growth', 'prism', '🌱', '무한 성장', '10초마다 공격력·주문력 +5%, 최대 체력 +3%가 쌓입니다 (최대 12번).', 'grow', {
    give(b, t, S) { S.n = 0; },
    tick(b, t, S) {
      if (b.t % 200 || S.n >= 12) return; S.n++;
      alive(b, t).forEach(u => { const add3 = u.maxHp * 0.03; u.maxHp += add3; u.hp = Math.min(u.maxHp, u.hp + add3); });
    },
    stat(b, u, k, v, S) { return (k === 'atk' || k === 'ap') && S.n ? v * (1 + 0.05 * S.n) : v; }
  });
  add('bounty', 'prism', '💰', '현상금 사냥꾼', '적을 처치하면 팀 전원이 체력 30%를 회복하고 궁극기 게이지 +50%, 처치한 파이터는 쿨다운이 초기화됩니다.', 'trig', {
    kill(b, src, t) {
      alive(b, src.team).forEach(a => { b.heal(src, a, a.maxHp * 0.3, '현상금'); b.setUlt(a, a.ultG + 50); });
      for (const id in src.cds) src.cds[id] = 0; say(b, src, '현상금');
    }
  });
  add('stormeye', 'prism', '🌩', '폭풍의 눈', '5초마다 각 파이터 주변 16 이내의 모든 적에게 낙뢰가 떨어집니다.', 'trig', {
    tick(b, t) {
      if (b.t % 100) return;
      alive(b, t).forEach(u => foes(b, t).filter(e => b.dist(u, e) <= 16).forEach(e => {
        ring(b, e.x, e.y, 5, '#a5f3fc'); b.deal(u, e, { type: 'magic', raw: b.raw(u, 45, 0.55, 0.55), aug: 1, via: '폭풍의 눈' });
      }));
    }
  });
  add('gamble', 'prism', '🎰', '도박꾼의 운명', '15초마다 무작위 행운이 팀에 내립니다: 공격 +40% · 이동 +40% · 보호막 · 궁극기 완충 · 체력 25% 회복.', 'rand', {
    tick(b, t) {
      if (b.t % 300 || !b.t) return;
      const us = alive(b, t); if (!us.length) return;
      const n = Math.floor(Math.random() * 5), nm = ['공격 폭주', '질주', '철벽', '궁극기 완충', '재생'][n];
      us.forEach(u => {
        if (n === 0) b.buff(u, 'aug_g0', 6, { name: nm, mul: { atk: 1.4, ap: 1.4 } });
        else if (n === 1) b.buff(u, 'aug_g1', 6, { name: nm, mul: { spd: 1.4 } });
        else if (n === 2) b.shield(u, u, u.maxHp * 0.3, 8, '도박꾼');
        else if (n === 3) { if (u === us[0] || us.length === 1) b.setUlt(u, 100); }
        else b.heal(u, u, u.maxHp * 0.25, '도박꾼');
      });
      say(b, us[0], '🎰 ' + nm);
    }
  });
  add('oath', 'prism', '⚔', '선제 타격의 맹세', '퀘스트: 60초 안에 적을 한 명이라도 처치하면 팀 전원의 공격력·주문력·방어력·마법 저항이 +35% (영구). 실패하면 아무 일도 없습니다.', 'quest', {
    kill(b, src, t, S) { if (!S.done && !S.fail && b.t <= 1200) { S.done = 1; say(b, src, '맹세 달성!'); } },
    tick(b, t, S) { if (!S.done && !S.fail && b.t > 1200) S.fail = 1; },
    stat(b, u, k, v, S) { return S.done && (k === 'atk' || k === 'ap' || k === 'def' || k === 'res') ? v * 1.35 : v; }
  });
  add('doom', 'prism', '☠', '파멸의 선고', '체력 비율이 가장 낮은 적에게 표식이 새겨져 우리 팀이 주는 피해가 +30%. 표식 대상을 처치하면 처치한 파이터의 궁극기가 즉시 완충됩니다.', 'trig', {
    tick(b, t, S) {
      if (b.t % 20) return;
      const f = foes(b, t).sort((a, c) => fr(a) - fr(c))[0]; S.mark = f || null;
      if (f) b.buff(f, 'aug_mark', 1.5, { good: false, name: '파멸 표식', quiet: true });
    },
    dmgOut(b, src, t, o, S) { return S.mark && t === S.mark ? 1.3 : 1; },
    kill(b, src, t, S) { if (S.mark === t) { b.setUlt(src, 100); say(b, src, '파멸의 선고'); } }
  });

  /* ================= 엔진 ================= */
  const run = (fn, dflt) => { try { return fn(); } catch (e) { console.error('증강 오류', e); return dflt; } };
  const owned = (b, t) => (b.aug && b.aug[t]) || [];

  function init(b, cfg) { b.augOn = true; b.aug = [[], []]; b.augAt = (cfg && cfg.at) || 0; b.hold = false; }
  function give(b, t, id) {
    const d = DEFS[id]; if (!d || !b.augOn) return false;
    const e = { d, S: { u: {} } }; b.aug[t].push(e);
    if (d.give) run(() => d.give(b, t, e.S));
    return true;
  }
  function stat(b, u, k, v) {
    if (u.team > 1 || u.struct) return v;
    for (const e of owned(b, u.team)) if (e.d.stat) v = run(() => e.d.stat(b, u, k, v, e.S), v);
    return v;
  }
  function dmgOut(b, src, t, o) {
    let m = 1; if (src.team > 1) return m;
    for (const e of owned(b, src.team)) if (e.d.dmgOut) m *= run(() => e.d.dmgOut(b, src, t, o, e.S), 1);
    return m;
  }
  function dmgIn(b, src, t, o) {
    let m = 1; if (t.team > 1) return m;
    for (const e of owned(b, t.team)) if (e.d.dmgIn) m *= run(() => e.d.dmgIn(b, src, t, o, e.S), 1);
    return m;
  }
  function after(b, src, t, res, o) {
    if (o && o.aug) return;
    if (src.team < 2) for (const e of owned(b, src.team)) if (e.d.hit) run(() => e.d.hit(b, src, t, res, o, e.S));
    if (t.team < 2 && src !== t) for (const e of owned(b, t.team)) if (e.d.hurt) run(() => e.d.hurt(b, t, src, res, o, e.S));
  }
  function save(b, t, src) {
    if (t.team > 1) return false;
    for (const e of owned(b, t.team)) if (e.d.save && run(() => e.d.save(b, t, src, e.S), false)) return true;
    return false;
  }
  function onDeath(b, src, t) {
    if (t.team > 1) return;
    if (src && src.team < 2 && src.team !== t.team) for (const e of owned(b, src.team)) if (e.d.kill) run(() => e.d.kill(b, src, t, e.S));
    for (const e of owned(b, t.team)) if (e.d.dead) run(() => e.d.dead(b, t, src, e.S));
  }
  function onUlt(b, u) { if (u.team < 2) for (const e of owned(b, u.team)) if (e.d.ult) run(() => e.d.ult(b, u, e.S)); }
  function tick(b) { for (const t of [0, 1]) for (const e of owned(b, t)) if (e.d.tick) run(() => e.d.tick(b, t, e.S)); }
  function cdMul(b, u) { let m = 1; if (u.team > 1) return m; for (const e of owned(b, u.team)) if (e.d.cdMul) m *= e.d.cdMul(); return m; }
  function ultMul(b, u) { let m = 1; if (u.team > 1) return m; for (const e of owned(b, u.team)) if (e.d.ultMul) m *= e.d.ultMul(); return m; }

  /* ================= 제시 / 선택 ================= */
  const pickW = w => { let r = Math.random() * w.reduce((a, c) => a + c, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return 0; };
  const TIERS = ['silver', 'gold', 'prism'];
  const ofTier = (tier, ex) => Object.values(DEFS).filter(d => d.tier === tier && !(ex || []).includes(d.id));
  /* step: 0=시작 · 1=1분 / cfg.weights[step] = [실버, 골드, 프리즘] 가중치. 한 번에 같은 증강이 두 장 나오지 않고, 이미 가진 증강은 제외 */
  function roll(step, have, cfg) {
    const W = (cfg && cfg.weights && (cfg.weights[step] || cfg.weights[cfg.weights.length - 1])) || [56, 34, 10], n = (cfg && cfg.offers) || 3, out = [];
    for (let guard = 0; out.length < n && guard < 60; guard++) {
      const tier = TIERS[pickW(W)], pool = ofTier(tier, (have || []).concat(out.map(d => d.id)));
      if (pool.length) out.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    return out.sort((a, c) => TIERS.indexOf(a.tier) - TIERS.indexOf(c.tier)).map(d => d.id);
  }
  /* 상대 AI: 내가 고른 증강과 같은 등급에서 무작위 (이미 가진 증강 제외) */
  function ai(tier, have) {
    const pool = ofTier(tier, have); if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  return { DEFS, TIER, TAG, TIERS, get: id => DEFS[id], list: () => Object.values(DEFS), init, give, stat, dmgOut, dmgIn, after, save, onDeath, onUlt, tick, cdMul, ultMul, roll, ai };
})();
if (typeof module !== 'undefined') module.exports = Aug;
