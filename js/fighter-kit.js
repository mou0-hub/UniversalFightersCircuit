/* fighter-kit.js — 파이터 스킬 코드(fighters / fighters2 / fighters3)가 함께 쓰는 도우미 모음 (fighters.js 보다 먼저 로드)
   사용: 파일 위쪽에서 `const { foeIn, cone } = FKit;`
   모두 엔진(b)·유닛(u)만 받는 순수 함수라서 파일별 사본 없이 한 곳에 둡니다.
   상황 판단: FKit.sit(위협·압박·후보 지점 점수) · weakFoe · clusterPick — 모든 파이터가 같은 기준으로 표적/위치를 고릅니다.
   ※ fighters3.js 의 hit 은 관통(pierce) 처리가 더해져 달라서 그 파일에 남겨 두었습니다. */

const FKit = (() => {
  /* ---------- 상황 판단 도우미 (모든 파이터 공용) ----------
     고정 거리 규칙 대신, 후보마다 점수를 매겨 그때그때 가장 좋은 선택을 고릅니다. 스킬을 "언제" 쓰는지는 엔진(battle.js worth)이, "누구/어디에"는 여기서 계산합니다. */
  const sit = {
    foes: (b, u) => b.foes(u).filter(e => !e.struct),
    mates: (b, u) => b.friends(u),
    val: e => 1 + (1 - e.hp / e.maxHp) * 0.8 + (e.role && e.role.backline ? 0.3 : 0),                                  // 적의 우선도: 체력이 낮고 후열일수록 높음
    threat(b, u, foes) { return foes.reduce((s, e) => s + Math.max(0, 1 - Math.max(0, b.dist(u, e) - ((e.role && e.role.range) || 6)) / 14), 0); },    // 적이 자기 사거리에 가까울수록 큼
    pressed(b, u, foes) { return sit.mates(b, u).filter(a => a !== u && foes.some(e => b.dist(a, e) <= ((e.role && e.role.range) || 6) + 3)).length; },   // 위협받는 아군 수
    open(b, x, y) { const p = b.clampPos(x, y); return Math.hypot(p.x - x, p.y - y) < 0.5 && !b.inObs(x, y, 1.2); },                                // 벽·장애물에 막히지 않은 지점인가
    /* 반경 r 원 안의 적 가치(− 아군 피해 가중)가 가장 큰 중심 */
    spot(b, u, foes, range, r, allyW, onFoes) {      // onFoes: 중심을 적의 위치로만 제한(결과 c = 그 적)
      const mates = allyW ? sit.mates(b, u) : [], cs = []; let best = null;
      foes.forEach(e => { cs.push({ x: e.x, y: e.y, c: e }); if (!onFoes) foes.forEach(f => { if (f !== e) cs.push({ x: (e.x + f.x) / 2, y: (e.y + f.y) / 2, c: null }); }); });
      cs.forEach(c => {
        if (Math.hypot(c.x - u.x, c.y - u.y) > range) return;
        let s = 0, n = 0, near = null, nd = 1e9;
        foes.forEach(e => { const d = Math.hypot(e.x - c.x, e.y - c.y); if (d <= r) { s += sit.val(e); n++; if (d < nd) { nd = d; near = e; } } });
        mates.forEach(a => { if (a !== u && Math.hypot(a.x - c.x, a.y - c.y) <= r) s -= allyW; });
        const dc = Math.hypot(c.x - u.x, c.y - u.y) / 1000;      // 같은 가치면 가까운 중심
        if (n && (!best || s - dc > best.s - best.dc)) best = { x: c.x, y: c.y, s, n, t: near, c: c.c || near, dc };
      });
      return best;
    },
    /* 이동 도착 지점: 16방향 × 2거리. w = {safe 안전거리, opp 도착지 적 수, coh 아군 근접, rng 목표와의 이상 거리 유지} 가중치 */
    dash(b, u, foes, L, r, w, tg) {
      const ms = sit.mates(b, u).filter(a => a !== u), cen = ms.length ? { x: ms.reduce((s, a) => s + a.x, 0) / ms.length, y: ms.reduce((s, a) => s + a.y, 0) / ms.length } : null; let best = null;
      for (let k = 0; k < 16; k++) for (const f of [0.55, 1]) {
        const a = k * Math.PI / 8, x = u.x + Math.cos(a) * L * f, y = u.y + Math.sin(a) * L * f; if (!sit.open(b, x, y)) continue;
        const safe = foes.length ? Math.min(...foes.map(e => Math.hypot(e.x - x, e.y - y) - ((e.role && e.role.range) || 6))) : 12;
        let s = w.safe * Math.max(-1, Math.min(1, safe / 12)), hit = 0;
        foes.forEach(e => { if (Math.hypot(e.x - x, e.y - y) <= r) hit += sit.val(e); });
        s += w.opp * Math.min(3, hit) / 3;
        if (cen) s -= w.coh * Math.min(1, Math.hypot(cen.x - x, cen.y - y) / 30);
        if (tg && w.rng) s -= w.rng * Math.min(1, Math.abs(Math.hypot(tg.x - x, tg.y - y) - w.rngD) / 15);
        if (!best || s > best.s) best = { x, y, s };
      }
      return best;
    }
  };
  /* 후퇴(−1) … 돌입(+1) 성향: 위험(주변 위협·내 체력)과 기회(아군 교전·약한 표적·먼 표적)의 차이 */
  sit.lean = (b, u, foes, tg) => {
    const danger = sit.threat(b, u, foes) * 0.8 + (1 - u.hp / u.maxHp) * 1.6;
    const opp = (sit.pressed(b, u, foes) ? 0.7 : 0) + (tg && tg.hp < tg.maxHp * 0.5 ? 0.9 : 0) + (tg && b.dist(u, tg) > (u.role.range || 8) + 3 ? 0.5 : 0);
    return Math.max(-1, Math.min(1, (opp - danger) / 2));
  };


  return Object.freeze({
  /* ---------- 계획(plan) 도우미 ---------- */
  foeIn: (r, min) => (b, u, en) => b.skillPick(u, en, r, min || 0),
  anyIn: r => (b, u, en) => (en.some(e => b.dist(u, e) <= r) ? {} : null),

  /* 범위(range) 안에서, 주변 r 안의 적 가치(수 + 체력 낮음/후열 가산)가 가장 큰 적 — 같은 가치면 가까운 쪽 */
  clusterPick: (b, u, en, range, r) => { const sp = sit.spot(b, u, en, range, r, 0, true); return sp ? { t: sp.c, n: sp.n } : null; },

  /* 범위 [min, r] 안에서 가장 노릴 가치가 높은 적 (낮은 체력·후열·제압된 적 우선, 가까울수록 가산). ok(e) 로 제외 조건 추가 */
  weakFoe: (r, min, ok) => (b, u, en) => {
    const c = en.filter(e => { const d = b.dist(u, e); return d <= r && d >= (min || 0) && !b.hidden(e) && (!ok || ok(e)); }), pool = c.filter(e => !e.struct), L = pool.length ? pool : c;
    let best = null, bs = -1e9;
    for (const e of L) { const s = sit.val(e) + (e.st.some(x => x.cc || x.stun || x.root) ? 0.3 : 0) - b.dist(u, e) / (r * 2.2); if (s > bs) { bs = s; best = e; } }
    return best ? { t: best } : null;
  },

  /* 상황 판단 도우미 모음 (값 계산용): FKit.sit.* */
  sit,

  /* ---------- 피해 / 연출 ---------- */
  hit: (b, u, e, type, raw, via, extra) => b.deal(u, e, { type, raw, via, skill: true, ...(extra || {}) }),
  beam: (b, u, x2, y2, w, color) => b.emit({ type: 'beam', x1: u.x, y1: u.y, x2, y2, w, color }),
  cone: (b, u, t, range, half, color) => { const d = b.dir(u, t); b.emit({ type: 'cone', x: u.x, y: u.y, dir: Math.atan2(d.y, d.x), range, half, color }); },
  ring: (b, x, y, r, color) => b.emit({ type: 'aoe', x, y, radius: r, color }),

  /* ---------- 이동 / 위치 ---------- */
  lineEnd: (b, u, t, len) => { const d = b.dir(u, t); return b.clampPos(u.x + d.x * len, u.y + d.y * len); },
  /* t 방향으로 최대 maxDist 만큼(대상 앞 stopGap 에서 멈춤) 이동할 도착점 */
  dashTo: (b, u, t, maxDist, stopGap) => {
    const d = b.dir(u, t), go = Math.max(0, Math.min(maxDist, b.dist(u, t) - (stopGap || 0)));
    return b.clampPos(u.x + d.x * go, u.y + d.y * go);
  },

  /* 시전 중 이동·행동 잠금 */
  lock: (b, u, sec) => b.buff(u, 'channel', sec, { name: '시전 중', f: { channel: true }, quiet: true })
});
})();
