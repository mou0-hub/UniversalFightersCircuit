/* augment.js — 2대2 투기장 증강 (실버 < 골드 < 프리즘)
   · 로드 위치: battle.js 다음, arena.js 앞 (index.html)
   · 증강 정의는 아래 DEFS 에서 수정합니다. 수치는 각 항목의 숫자만 고치면 됩니다.
   · 전투 코어(battle.js)는 증강이 켜진 판(rule.aug)에서만 Aug.* 를 부릅니다. 리그·균열침공에는 영향이 없습니다.
   · 훅 종류: give(시작/선택 즉시) · stat(능력치 보정) · dmgOut(내가 주는 피해 배율) · dmgIn(내가 받는 피해 배율)
            hit(내가 때린 뒤) · hurt(내가 맞은 뒤) · save(치명타 직전 구제) · kill(내 팀 처치) · dead(내 팀 사망)
            ult(궁극기 시전) · tick(매 틱) · cdMul(스킬 쿨다운 배율) · ultMul(궁극기 충전 배율)
   · 모든 훅은 try/catch 로 감싸 증강 오류가 전투를 멈추지 않게 합니다.
   · 같은 등급 안에도 강한 것·무난한 것·구린 것이 섞여 있습니다 (설명 끝의 [상]/[중]/[하]). 상대 AI는 내가 고른 것과 같은 등급에서 무작위로 받으므로 운도 승부에 끼어듭니다. */

const Aug = (() => {
  const TIER = {
    silver: { name: '실버', en: 'SILVER', c: '#cbd5e1' },
    gold: { name: '골드', en: 'GOLD', c: '#facc15' },
    prism: { name: '프리즘', en: 'PRISM', c: '#e879f9' }
  };
  const TAG = { trade: '트레이드오프', trig: '트리거', quest: '퀘스트', rand: '도박', grow: '성장', syn: '듀오 시너지', start: '시작 효과', joke: '장난감', time: '시간' };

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

  /* ---------- 실버 추가: 쓸 만한 것부터 장난감 수준까지 섞여 있습니다 ([상] 좋음 · [중] 무난 · [하] 구림/개그) ---------- */
  add('focus', 'silver', '🔎', '집중 사격', '같은 적을 연속으로 기본 공격할 때마다 피해가 +5%씩 쌓입니다 (최대 +25%). 대상이 바뀌면 처음부터 다시 쌓습니다. [상]', 'grow', {
    hit(b, src, t, res, o, S) {
      if (!o.basic) return; const m = S.m || (S.m = {}), s = m[src.id] || (m[src.id] = { t: null, n: 0 });
      if (s.t === t) s.n = Math.min(5, s.n + 1); else { s.t = t; s.n = 1; }
    },
    dmgOut(b, src, t, o, S) { const s = S.m && S.m[src.id]; return o.basic && s && s.t === t ? 1 + 0.05 * s.n : 1; }
  });
  add('duelist', 'silver', '🤺', '일대일의 미학', '적이 한 명만 남으면 주는 피해 +20%, 받는 피해 -10%. [상]', 'trig', {
    dmgOut(b, src) { return foes(b, src.team).length === 1 ? 1.2 : 1; },
    dmgIn(b, src, t) { return foes(b, t.team).length === 1 ? 0.9 : 1; }
  });
  add('lucky7', 'silver', '🍀', '행운의 7', '각 파이터의 7번째 기본 공격마다 직전 피해만큼의 추가 피해(방어 무시)가 한 번 더 들어갑니다. [중]', 'trig', {
    hit(b, src, t, res, o, S) {
      if (!o.basic || !(res.dealt > 0)) return; const n = S.n || (S.n = {}); n[src.id] = (n[src.id] || 0) + 1;
      if (n[src.id] % 7 === 0) { say(b, src, '🍀 행운의 7'); b.deal(src, t, { type: 'true', raw: res.dealt, aug: 1, noPassive: 1, via: '행운의 7' }); }
    }
  });
  add('frostdust', 'silver', '❄', '서리 가루', '기본 공격이 30% 확률로 적을 1.2초간 25% 둔화시킵니다. [중]', 'trig', {
    hit(b, src, t, res, o) { if (o.basic && res.dealt > 0 && Math.random() < 0.3) b.cc(src, t, 'slow', 1.2, { amt: 0.25 }); }
  });
  add('adrenaline', 'silver', '💉', '아드레날린', '체력이 50% 이하인 파이터는 공격력·주문력 +12%. [중]', 'trig', {
    stat(b, u, k, v) { return (k === 'atk' || k === 'ap') && fr(u) <= 0.5 ? v * 1.12 : v; }
  });
  add('ironwill', 'silver', '🪖', '강철 의지', '강인함 +25%: 기절·속박 같은 제어를 받는 시간이 짧아집니다. 제어가 없는 판엔 아무 효과도 없습니다. [중하]', null, {
    stat(b, u, k, v) { return k === 'ten' ? v + 0.25 : v; }
  });
  add('thirst', 'silver', '🩸', '목마른 칼날', '생명력 흡수 +8%. 흡수할 피해가 없으면 목이 마를 뿐입니다. [하]', null, {
    stat(b, u, k, v) { return k === 'ls' ? v + 0.08 : v; }
  });
  add('sprint', 'silver', '👟', '출발선 질주', '전투 시작 후 8초 동안만 이동 속도가 +35% 빨라집니다. 그게 전부입니다. [하]', 'start', {
    stat(b, u, k, v) { return k === 'spd' && b.t < 160 ? v * 1.35 : v; }
  });
  add('hotpot', 'silver', '🍲', '따끈한 국물', '10초마다 체력 비율이 가장 낮은 파이터가 최대 체력의 5%를 회복합니다. 전투 중에 국물이라니. [하]', 'joke', {
    tick(b, t) { if (b.t % 200 || !b.t) return; const a = alive(b, t).sort((x, y) => fr(x) - fr(y))[0]; if (a) b.heal(a, a, a.maxHp * 0.05, '따끈한 국물'); }
  });
  add('rubberduck', 'silver', '🦆', '고무 오리', '맞을 때마다 12% 확률로 오리가 "꽥!" 하고 울어 공격자가 0.7초간 얼어붙습니다. 운이 전부입니다. [하]', 'joke', {
    hurt(b, t, src, res, o) { if (res.dealt > 0 && !o.dot && src && src.alive && src !== t && Math.random() < 0.12) { say(b, t, '🦆 꽥!'); b.cc(t, src, 'stagger', 0.7); } }
  });
  add('tipjar', 'silver', '🫙', '팁 통', '적을 처치할 때마다 처치한 파이터의 궁극기 게이지가 +10% 찹니다. 2대2에서는 많아야 두 번입니다. [하]', 'joke', {
    kill(b, src) { b.setUlt(src, src.ultG + 10); }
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

  /* ---------- 골드 추가 ---------- */
  add('rampage', 'gold', '🐗', '폭주', '공격이 적중할 때마다 공격 속도 +5%가 쌓입니다 (최대 8번, 4초 동안 적중이 없으면 사라짐). [상]', 'grow', {
    hit(b, src, t, res, o, S) {
      if (!(o.basic || o.skill) || !(res.dealt > 0)) return; const m = S.m || (S.m = {}), l = S.l || (S.l = {});
      if (b.t - (l[src.id] || -999) > 80) m[src.id] = 0; l[src.id] = b.t; m[src.id] = Math.min(8, (m[src.id] || 0) + 1);
      b.buff(src, 'aug_rampage', 4, { name: '폭주 ×' + m[src.id], mul: { aspd: 1 + 0.05 * m[src.id] }, quiet: true });
    }
  });
  add('spellblade', 'gold', '🗡', '주문검', '스킬을 적중시키면 그 파이터의 다음 기본 공격이 +80% 강해집니다. [상]', 'trig', {
    hit(b, src, t, res, o, S) { if (o.skill && !o.basic && res.dealt > 0) (S.f || (S.f = {}))[src.id] = 1; },
    dmgOut(b, src, t, o, S) { if (o.basic && S.f && S.f[src.id]) { S.f[src.id] = 0; return 1.8; } return 1; }
  });
  add('echo', 'gold', '🔊', '메아리', '스킬 피해를 주면 1.5초 뒤 같은 피해의 50%가 방어 무시로 한 번 더 울려 퍼집니다. [상]', 'trig', {
    hit(b, src, t, res, o) {
      if (!(o.skill && !o.basic) || !(res.dealt > 0)) return; const d = res.dealt;
      b.later(1.5, () => { if (t.alive && src.alive) b.deal(src, t, { type: 'true', raw: d * 0.5, aug: 1, noPassive: 1, noLeech: 1, via: '메아리' }); });
    }
  });
  add('timebomb', 'gold', '💣', '시한폭탄', '30초마다 체력이 가장 많은 적에게 시한폭탄이 붙어 4초 뒤 최대 체력 12%의 피해(방어 무시)로 터지고, 곁의 적도 절반을 맞습니다. [중상]', 'trig', {
    tick(b, t) {
      if (b.t % 600 || !b.t) return; const src = alive(b, t)[0], f = foes(b, t).sort((a, c) => c.hp - a.hp)[0]; if (!src || !f) return;
      b.buff(f, 'aug_bomb', 4, { good: false, name: '시한폭탄' });
      b.later(4, () => {
        if (!f.alive) return; ring(b, f.x, f.y, 8, '#f97316');
        const a = alive(b, t)[0] || src; b.deal(a, f, { type: 'true', raw: f.maxHp * 0.12, aug: 1, noPassive: 1, noLeech: 1, via: '시한폭탄' });
        foes(b, t).filter(e => e !== f && b.dist(f, e) <= 8).forEach(e => b.deal(a, e, { type: 'true', raw: e.maxHp * 0.06, aug: 1, noPassive: 1, noLeech: 1, via: '시한폭탄' }));
      });
    }
  });
  add('gravity', 'gold', '🌀', '중력 우물', '18초마다 각 파이터 주변 18 이내의 적이 끌려오고 1.5초간 30% 둔화됩니다. 끌려가는 쪽이 후위일 때 특히 아픕니다. [중]', 'trig', {
    tick(b, t) {
      if (b.t % 360 || !b.t) return;
      alive(b, t).forEach(u => {
        ring(b, u.x, u.y, 18, '#a78bfa');
        foes(b, t).filter(e => { const d = b.dist(u, e); return d <= 18 && d > 4; }).forEach(e => {
          const d = b.dist(u, e) || 1, k = Math.min(7, d - 3) / d; b.slide(e, e.x + (u.x - e.x) * k, e.y + (u.y - e.y) * k); b.cc(u, e, 'slow', 1.5, { amt: 0.3 });
        });
      });
    }
  });
  add('swapfate', 'gold', '🔀', '위기의 맞교대', '한 파이터의 체력이 35% 아래로 떨어지면 (1회) 짝과 위치를 맞바꾸고 그 파이터가 최대 체력 25%의 보호막(6초)을 얻습니다. [중]', 'syn', {
    tick(b, t, S) {
      if (S.done) return; const a = alive(b, t); if (a.length < 2) return; const w = a.find(u => fr(u) < 0.35); if (!w) return;
      S.done = 1; const o = a.find(u => u !== w), wx = w.x, wy = w.y, ox = o.x, oy = o.y;
      b.blink(w, ox, oy); b.blink(o, wx, wy); b.shield(w, w, w.maxHp * 0.25, 6, '맞교대'); say(b, w, '위기의 맞교대');
    }
  });
  add('barrier', 'gold', '🧱', '정각 방벽', '10초마다 1.5초 동안 두 파이터가 모든 피해를 막는 방벽에 감싸입니다. 막히는 타이밍은 정해져 있어 운이 필요합니다. [중]', 'trig', {
    tick(b, t) { if (b.t % 200 !== 100) return; alive(b, t).forEach(u => b.buff(u, 'aug_barrier', 1.5, { name: '정각 방벽', f: { block: true } })); }
  });
  add('lastlaugh', 'gold', '🤡', '마지막 웃음', '파이터가 쓰러질 때 반경 14 안의 적에게 최대 체력 35%의 마법 피해를 주며 폭발합니다. 같이 가자. [중]', 'joke', {
    dead(b, t) {
      ring(b, t.x, t.y, 14, '#f43f5e');
      foes(b, t.team).filter(e => b.dist(t, e) <= 14).forEach(e => b.deal(t, e, { type: 'magic', raw: t.maxHp * 0.35, aug: 1, noPassive: 1, noLeech: 1, via: '마지막 웃음' }));
    }
  });
  add('underdog', 'gold', '🐕', '언더독', '우리 팀의 남은 체력 합이 적 팀보다 적은 동안 주는 피해 +15%, 받는 피해 -12%. 이기고 있으면 아무 효과도 없습니다. [중]', 'trig', {
    dmgOut(b, src) { const hp = tm => alive(b, tm).reduce((a, u) => a + u.hp, 0); return hp(src.team) < hp(1 - src.team) ? 1.15 : 1; },
    dmgIn(b, src, t) { const hp = tm => alive(b, tm).reduce((a, u) => a + u.hp, 0); return hp(t.team) < hp(1 - t.team) ? 0.88 : 1; }
  });
  add('harvest', 'gold', '🌾', '수확', '적을 처치할 때마다 팀 공격력·주문력이 영구히 +12% 쌓이고 처치한 파이터가 체력 10%를 회복합니다. [중]', 'grow', {
    kill(b, src, t, S) { S.n = (S.n || 0) + 1; b.heal(src, src, src.maxHp * 0.1, '수확'); say(b, src, '수확 +' + S.n); },
    stat(b, u, k, v, S) { return (k === 'atk' || k === 'ap') && S.n ? v * (1 + 0.12 * S.n) : v; }
  });
  add('coinflip', 'gold', '🪙', '양날의 동전', '전투 시작 때 동전을 던집니다. 앞면이면 팀 공격력·주문력 +30%, 뒷면이면 -12%. 평균은 이득이지만 뒷면이 나오면 쓰라립니다. [하~중]', 'rand', {
    give(b, t, S) { S.heads = Math.random() < 0.5; const u = alive(b, t)[0]; if (u) say(b, u, S.heads ? '🪙 앞면!' : '🪙 뒷면…', S.heads); },
    stat(b, u, k, v, S) { return k === 'atk' || k === 'ap' ? v * (S.heads ? 1.3 : 0.88) : v; }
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

  /* ---------- 프리즘 추가: 판 전체의 흐름을 바꾸는 것 ---------- */
  add('timewarp', 'prism', '⏳', '시간 왜곡', '모든 스킬 쿨다운 -40%, 궁극기 충전 +20%. 대신 받는 피해가 12% 늘어납니다. [상]', 'trade', {
    cdMul: () => 0.6, ultMul: () => 1.2,
    dmgIn: () => 1.12
  });
  add('hotcold', 'prism', '♨', '냉탕 온탕', '10초씩 번갈아 바뀝니다. 온탕: 공격력·주문력 +30% · 냉탕: 받는 피해 -25%. 지금이 어느 쪽인지 알고 싸우세요. [중상]', 'time', {
    stat(b, u, k, v) { return (k === 'atk' || k === 'ap') && Math.floor(b.t / 200) % 2 === 0 ? v * 1.3 : v; },
    dmgIn(b) { return Math.floor(b.t / 200) % 2 === 1 ? 0.75 : 1; },
    tick(b, t) { if (b.t % 200) return; const u = alive(b, t)[0]; if (u) say(b, u, Math.floor(b.t / 200) % 2 === 0 ? '♨ 온탕: 공격 +30%' : '🧊 냉탕: 받는 피해 -25%'); }
  });
  add('allin', 'prism', '🃏', '올인', '두 파이터의 최대 체력이 40% 줄고 공격력·주문력이 +60% 늘어납니다. 처치하면 체력 40%를 회복합니다. 먼저 쓰러뜨리지 못하면 끝입니다. [상·고위험]', 'trade', {
    give(b, t) { team(b, t).forEach(u => scaleHp(u, 0.6)); },
    stat(b, u, k, v) { return k === 'atk' || k === 'ap' ? v * 1.6 : v; },
    kill(b, src) { b.heal(src, src, src.maxHp * 0.4, '올인'); }
  });
  add('meteor', 'prism', '☄', '유성우', '12초마다 체력이 가장 많은 적의 위치에 유성이 떨어집니다. 1.2초 뒤 반경 8 안의 적에게 큰 피해와 넉백. 표시를 보고 피할 수 있습니다. [중상]', 'trig', {
    tick(b, t) {
      if (b.t % 240 || !b.t) return; const src = alive(b, t)[0], f = foes(b, t).sort((a, c) => c.hp - a.hp)[0]; if (!src || !f) return;
      const px = f.x, py = f.y; ring(b, px, py, 8, '#fb923c');
      b.later(1.2, () => {
        ring(b, px, py, 8, '#f97316');
        foes(b, t).filter(e => Math.hypot(e.x - px, e.y - py) <= 8).forEach(e => { b.deal(src, e, { type: 'magic', raw: b.raw(src, 110, 0.7, 0.7), aug: 1, via: '유성우' }); b.knock(src, e, 4, { x: px, y: py }); });
      });
    }
  });
  add('timestop', 'prism', '⏸', '시간 정지', '우리 파이터 중 누구든 체력이 40% 아래로 떨어지면 (1회) 적 전원이 2초간 기절합니다. 위기 탈출용 한 방입니다. [중상]', 'time', {
    tick(b, t, S) {
      if (S.done) return; const a = alive(b, t); if (!a.some(u => fr(u) < 0.4)) return; S.done = 1;
      foes(b, t).forEach(e => b.cc(a[0], e, 'stun', 2)); say(b, a[0], '⏸ 시간 정지');
    }
  });
  add('inherit', 'prism', '📜', '남겨진 유산', '짝이 쓰러지면 살아남은 파이터가 짝의 공격력·주문력의 50%를 영구히 물려받고 체력 30%를 회복하며 궁극기가 완충됩니다. 역전용입니다. [중]', 'syn', {
    dead(b, t, src, S) {
      const a = alive(b, t.team); if (!a.length) return; const B = S.b || (S.b = { atk: 0, ap: 0 });
      B.atk += b.eff(t, 'atk') * 0.5; B.ap += b.eff(t, 'ap') * 0.5;
      a.forEach(u => { b.heal(u, u, u.maxHp * 0.3, '유산'); b.setUlt(u, 100); say(b, u, '📜 유산 계승'); });
    },
    stat(b, u, k, v, S) { return S.b && k === 'atk' ? v + S.b.atk : S.b && k === 'ap' ? v + S.b.ap : v; }
  });
  add('roulette', 'prism', '🔫', '러시안 룰렛', '기본 공격이 적중할 때마다 1.5% 확률로 적이 즉사하고, 3% 확률로 총알이 되돌아와 내 최대 체력 15%를 잃습니다. 말 그대로 도박입니다. [도박]', 'rand', {
    hit(b, src, t, res, o) {
      if (!o.basic || !(res.dealt > 0) || !t.alive) return; const r = Math.random();
      if (r < 0.015) { say(b, src, '🔫 탕!'); b.execute(src, t, '러시안 룰렛'); }
      else if (r < 0.045) { const c = Math.min(src.hp - 1, Math.round(src.maxHp * 0.15)); if (c > 0) { src.hp -= c; say(b, src, '🔫 빗나간 총알…', false); } }
    }
  });
  add('mirage', 'prism', '🌫', '신기루 망토', '받는 공격(지속 피해 제외)의 18%를 회피합니다. 회피하면 피해는 1만 들어갑니다. 평범하고 안정적입니다. [중하]', null, {
    dmgIn(b, src, t, o) { if (o && o.dot) return 1; if (Math.random() < 0.18) { say(b, t, '🌫 회피!'); return 0; } return 1; }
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
