/* ai-duel.js — 2대2 데스매치 전용 전투 AI 레이어 (v2: 고정 임계값 없음)
   기존 전투 AI(ai.js)는 그대로 두고, Battle 이 duel(2대2 투기장) 모드일 때만 아래 판단으로 덮어씁니다.
   3대3 리그 전투에는 영향이 없습니다. (CONFIG.duelAI.on = false 로 끄면 예전 AI 로 돌아갑니다)

   ▶ 원리: 유닛마다 매 순간 '지금 상태 그대로' 몇 가지 선택지를 짧게 미리 돌려 보고(예측 시뮬레이션) 가장 나은 쪽을 고릅니다.
        선택지 = ① 맞서 싸움  ② 카이팅(원거리)  ③ 아군 쪽으로 빠졌다가 복귀 (복귀 시점은 쿨타임이 돌아오는 시각 등 실제 값으로 후보를 만듦)
        예측에 쓰는 값은 전부 실시간 상태: 체력 · 위치 · 이동속도 · 사거리 · 공격속도 · 방어/저항 · 스킬 쿨타임/마나 · 남은 시간.
        그래서 '체력 몇 % 이하면 후퇴' 같은 기준이 없고,
          · 스킬이 전부 쿨타임이고 곧 돌아오는데 맞고 있으면 → 빠졌다가 쿨이 돌아올 때 복귀
          · 도망쳐도 따라잡혀 맞기만 하면(속도·사거리 때문에) → 그냥 맞서 싸움 (근접이 원거리를 쫓는 상황 포함)
          · 파트너가 혼자 두 명을 상대하게 되면 빠지는 쪽 결과가 나빠져 → 남아서 싸움
          · 시간 종료가 가까우면 '남은 체력 비율' 판정까지 예측해서 앞서면 버티고 뒤지면 달려듦
        이 자연스럽게 나옵니다.
   ▶ 고정으로 남은 것: DT(예측 시간 간격=해상도), 복귀 후보 개수 상한(계산량 제한), 스킬 화력 보정은 기존 AI 와 같은 CONFIG.mind.ev.skillDps 사용.
   ▶ 한계: 기절/속박 같은 군중제어·치유·보호막 효과는 예측에 직접 넣지 않았습니다(화력·체력·거리·쿨타임 중심). */

/* v4 변경 요약
   ① 근접은 아군 곁에 붙어 대기(support 전술)하지 않고 먼저 붙는다
   ② 카이팅/후퇴 중에도 쓸 수 있는 스킬이 있으면 엔진 기본 루틴에 한 틱 넘겨 스킬을 쓰게 한다(기존엔 평타만 쐈음)
   ※ 넓은 맵에서 도망다니는 문제는 AI 보정이 아니라 맵 자체를 줄여서(duel.js rule.arenaScale · battle.js) 해결합니다 */
CONFIG.duelAI = { on: true };

(() => {
  const TPS_ = () => 1000 / CONFIG.battle.tickMs, DT = 0.25, MAXRET = 4, hyp = Math.hypot;
  const P = Battle.prototype, on = b => b.duel && CONFIG.duelAI.on;
  const wrap = (name, fn) => { const orig = P[name]; P[name] = function (...a) { return on(this) ? fn.call(this, orig, ...a) : orig.apply(this, a); }; };
  const sp = () => CONFIG.mind.ev.skillDps;

  /* ---------- 실시간 스냅샷 (한 틱에 한 번만 계산해 유닛들이 공유) ---------- */
  P.dSnaps = function () {
    if (this._sn && this._sn.t === this.t) return this._sn;
    const list = this.units.filter(x => x.team < 2 && !x.struct && x.alive && !this.gone(x)).map(x => this.dSnap(x)), by = new Map(list.map(x => [x.id, x]));
    const maxSum = [0, 1].map(k => this.units.filter(x => x.team === k && !x.struct).reduce((a, x) => a + x.maxHp, 0));
    return (this._sn = { t: this.t, list, by, maxSum });
  };
  /* ---------- 실시간 스냅샷 ---------- */
  P.dSnap = function (u) {
    const k = this.skillsOf(u), list = k.list.concat(k.ult ? [k.ult] : []);
    const rt = list.map(s => {                                        // 각 스킬이 다시 쓸 수 있게 되기까지(초). 마나 부족이면 예측 구간 안에서는 못 씀
      const isU = s === k.ult;
      if (!isU && u.mp < (s.cost || 0)) return Infinity;
      return Math.max(0, isU ? u.ultCd : (u.cds[s.id] || 0)) / TPS_();
    });
    return { u, id: u.id, team: u.team, hp: u.hp, maxHp: u.maxHp, x: u.x, y: u.y, spd: Math.max(0.05, this.eff(u, 'spd')) * TPS_(), range: u.role.range || 6, rate: Math.max(0.05, this.eff(u, 'aspd') * TPS_()), cd: u.cd || 0, rt, n: Math.max(1, list.length) };
  };
  P.dSkillReady = function (u) {                                      // 기본 스킬(궁극기 제외) 중 지금 바로 쓸 수 있는 게 있는가
    const k = this.skillsOf(u); return k.list.some(s => u.mp >= (s.cost || 0) && (u.cds[s.id] || 0) <= 0);
  };
  P.dHit = function (a, e) {                                          // a 의 기본 공격 1회가 e 에게 주는 피해
    const B = a.f && a.f.basic; if (!B) return 0;
    const raw = this.raw(a, 0, B.atk, B.ap), pen = Math.min(0.9, Math.max(0, this.eff(a, 'pen')));
    const arm = B.type === 'true' ? 0 : Math.max(0, this.eff(e, B.type === 'magic' ? 'res' : 'def') * (1 - pen));
    return raw * 100 / (100 + arm);
  };
  const ready = (s, t) => s.rt.reduce((n, r) => n + (r <= t ? 1 : 0), 0) / s.n;          // t 초 뒤 쓸 수 있는 스킬 비율

  /* 카이팅 이동 방향: 적에게서 멀어지되, 벽까지 여유가 적이 한 번 공격하는 사이 닿는 거리(reach)보다 모자라면 그만큼 중앙 쪽 접선으로 돌아 나온다 */
  P.dAway = function (x, y, ex, ey, reach) {
    const A = this.cfg.arena; let ax = x - ex, ay = y - ey; const n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n;
    const room = Math.min(ax < 0 ? x : A.w - x, ay < 0 ? y - 5 : A.h - y) / Math.max(1e-6, Math.max(Math.abs(ax), Math.abs(ay)));
    if (room < reach) { const tx = -ay, ty = ax, sg = ((A.w / 2 - x) * tx + (A.h / 2 - y) * ty) >= 0 ? 1 : -1, k = 1 - room / Math.max(1e-6, reach); ax = ax * (1 - k) + tx * sg * k; ay = ay * (1 - k) + ty * sg * k; }
    return { x: ax, y: ay };
  };
  /* ---------- 예측 시뮬레이션 ---------- */
  P.dSim = function (snaps, pid, plan, T, maxSum, maxSteps) {
    const A = this.cfg.arena, U = snaps.map(s => ({ ...s })), me = U.find(x => x.id === pid), tm = me.team;
    const hit = (a, e, t) => this.dHit(a.u, e.u) * (1 + sp() * ready(a, t));
    let t = 0, steps = 0;
    for (; t < T && steps < maxSteps; t += DT, steps++) {
      const L = [U.filter(x => x.hp > 0 && x.team === 0), U.filter(x => x.hp > 0 && x.team === 1)];
      if (!L[0].length || !L[1].length) break;
      const focus = [0, 1].map(k => {                                  // 팀 집중 대상 = (남은 체력 / 우리 팀 화력)이 가장 작은 적
        let best = null, bt = Infinity;
        for (const e of L[1 - k]) { let dps = 0; for (const a of L[k]) dps += hit(a, e, t) * a.rate; const q = e.hp / Math.max(1e-6, dps); if (q < bt) { bt = q; best = e; } }
        return best;
      });
      const dmg = new Map();
      for (const a of U) {
        if (a.hp <= 0) continue;
        a.cd = Math.min(1.5, a.cd + a.rate * DT);
        const tg = focus[a.team], foes = L[1 - a.team]; let near = null, nd = Infinity;
        for (const e of foes) { const q = hyp(e.x - a.x, e.y - a.y); if (q < nd) { nd = q; near = e; } }
        const shoot = e => { if (a.cd >= 1) { a.cd -= 1; dmg.set(e, (dmg.get(e) || 0) + hit(a, e, t)); return true; } return false; };
        const mv = (x, y) => { const q = hyp(x - a.x, y - a.y); if (q < 1e-6) return; const k = Math.min(1, a.spd * DT / q); a.x = Math.min(A.w - 2, Math.max(2, a.x + (x - a.x) * k)); a.y = Math.min(A.h - 2, Math.max(5, a.y + (y - a.y) * k)); };
        let mode = 'fight'; if (a === me && plan) mode = plan.mode === 'retreat' && t >= plan.ret ? 'fight' : plan.mode;
        if (mode === 'retreat') { if (a.range >= 10 && nd <= a.range && shoot(near)) continue; mv(plan.to.x, plan.to.y); continue; }
        if (mode === 'kite') {
          const thr = near.range + near.spd / a.rate;                  // 적이 내 공격 한 번 하는 사이 따라붙을 수 있는 거리
          if (nd <= a.range && shoot(nd <= a.range && hyp(tg.x - a.x, tg.y - a.y) <= a.range ? tg : near)) continue;
          if (nd < thr) { const v = this.dAway(a.x, a.y, near.x, near.y, thr); mv(a.x + v.x * 10, a.y + v.y * 10); continue; }
        }
        if (hyp(tg.x - a.x, tg.y - a.y) <= a.range) shoot(tg); else if (near && nd <= a.range) shoot(near); else mv(tg.x, tg.y);      // 대상이 사거리 밖이어도 사거리 안의 적은 공격한다
      }
      for (const [e, v] of dmg) e.hp -= v;
    }
    const f = k => U.filter(x => x.team === k).reduce((s, x) => s + Math.max(0, x.hp), 0) / Math.max(1, maxSum[k]);
    const m = f(tm), o = f(1 - tm);
    return { score: o <= 0 ? 1 + m : m <= 0 ? -(1 + o) : m - o, t };    // 전멸시키면 +, 전멸당하면 −, 아니면 남은 체력 비율 차(시간 종료 판정과 같은 기준)
  };

  /* ---------- 유닛별 판단 ---------- */
  P.duelPlan = function (u, c, allies) {
    const SN = this.dSnaps(), snaps = SN.list, maxSum = SN.maxSum, me = SN.by.get(u.id), Tmax = Math.max(DT, (this.duelMax - this.t) / TPS_());
    if (!me) return { mode: 'fight', score: 0 };
    const cand = [{ mode: 'fight' }];
    if (me.range >= 10) cand.push({ mode: 'kite' });
    const safe = this.safePoint(u, allies, c.foes);
    if (safe) {
      const tA = hyp(safe.x - u.x, safe.y - u.y) / me.spd, set = new Set([tA]), d = u.dd;
      me.rt.forEach(r => { if (isFinite(r) && r > tA && r < Tmax) set.add(r); });                     // 쿨타임이 돌아오는 시각마다 '그때 복귀' 후보
      if (d && d.mode === 'retreat' && d.until > this.t) set.add(Math.max(tA, (d.until - this.t) / TPS_()));
      [...set].sort((a, b) => a - b).slice(0, MAXRET).forEach(r => cand.push({ mode: 'retreat', to: safe, ret: r }));
    }
    const base = this.dSim(snaps, u.id, cand[0], Tmax, maxSum, 160);                                  // 맞서 싸울 때 승부가 나기까지 걸리는 시간
    const retMax = cand.reduce((m, p) => Math.max(m, p.ret || 0), 0), H = Math.min(Tmax, base.t + retMax), steps = Math.ceil(H / DT) + 1;     // 모든 선택지를 같은 시점(H)에서 비교
    const mine = snaps.filter(x => x.team === u.team), foe = snaps.find(x => x.team !== u.team);
    let out = 0; if (foe) for (const a of mine) out += this.dHit(a.u, foe.u) * a.rate;
    const eps = out * DT / Math.max(1, maxSum[1 - u.team]);                                           // 한 스텝 화력만큼의 차이는 판단 흔들림으로 보고 이전 선택을 유지
    let best = null, bs = -Infinity;
    for (const p of cand) {
      let sc = p === cand[0] ? base.score : this.dSim(snaps, u.id, p, H, maxSum, steps).score;
      if (p === cand[0] && base.t > H) sc = this.dSim(snaps, u.id, p, H, maxSum, steps).score;
      if (u.dd && u.dd.mode === p.mode) sc += eps;
      if (sc > bs) { bs = sc; best = p; }
    }
    return { mode: best.mode, to: best.to, until: best.mode === 'retreat' ? this.t + Math.round(best.ret * TPS_()) : 0, score: bs, next: this.t + Math.max(1, Math.round(DT * TPS_())), sig: snaps.length };
  };

  wrap('decide', function (orig, u, c) {
    if (!c.foes.length) { u.dd = null; return null; }
    const d = u.dd, SN = this.dSnaps();
    let plan = d;
    if (!d || this.t >= d.next || d.sig !== SN.list.length || (d.mode === 'retreat' && this.t >= d.until)) plan = u.dd = this.duelPlan(u, c, this.friends(u));     // 예측 간격마다, 또는 전황이 바뀌면(누가 쓰러짐) 다시 판단
    if (plan.mode === 'kite') { const th = c.foes.slice().sort((a, b) => hyp(u.x - a.x, u.y - a.y) - hyp(u.x - b.x, u.y - b.y))[0]; return th ? { kind: 'kite', th } : { kind: 'fight' }; }
    if (plan.mode === 'retreat' && plan.until > this.t) return { kind: 'flee', duel: 'retreat', to: plan.to };
    return { kind: 'fight' };
  });

  wrap('runDecision', function (orig, u, d, c, enemies, allies) {
    if (d.kind === 'fight') return false;
    const R = u.role, A = this.cfg.arena;
    const shoot = tg => { if (tg && tg.alive && !this.hidden(tg) && hyp(u.x - tg.x, u.y - tg.y) <= R.range && u.cd >= 1 && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, tg); return true; } return false; };
    /* 카이팅/후퇴는 평타만 쏘는 별도 루틴이라 스킬이 안 나갔다 → 스킬이 준비됐고 사거리 안에 적이 있으면 이번 틱은 엔진 기본 루틴(스킬 시전 포함)에 넘긴다. 연속으로 넘기지 않도록 간격을 둔다 */
    if ((d.kind === 'kite' || (d.kind === 'flee' && d.duel === 'retreat')) && this.t - (u._yT || -99) > 6 && c.foes.some(e => hyp(u.x - e.x, u.y - e.y) <= R.range) && this.dSkillReady(u)) { u._yT = this.t; return false; }
    if (d.kind === 'flee' && d.duel === 'retreat') {
      u.actT = this.t; const near = c.foes.slice().sort((a, b) => hyp(u.x - a.x, u.y - a.y) - hyp(u.x - b.x, u.y - b.y))[0];
      if (R.range >= 10 && shoot(near)) return true;
      if (hyp(d.to.x - u.x, d.to.y - u.y) > 1.5) this.stepNav(u, d.to.x, d.to.y, this.eff(u, 'spd')); return true;
    }
    if (d.kind === 'kite') {
      const th = d.th; if (!th || !th.alive) return false; u.actT = this.t; u.target = th;
      if (shoot(c.foes.find(e => hyp(u.x - e.x, u.y - e.y) <= R.range) || th)) return true;
      const reach = (th.role.range || 6) + Math.max(0.05, this.eff(th, 'spd')) * TPS_() / Math.max(0.05, this.eff(u, 'aspd') * TPS_()), v = this.dAway(u.x, u.y, th.x, th.y, reach), ax = v.x, ay = v.y;
      if (hyp(u.x - th.x, u.y - th.y) >= reach) return false;                 // 적이 아직 한 번 공격하는 사이 닿을 거리 밖이면 물러날 이유가 없다 → 평소처럼 사거리 맞춰 공격
      this.step(u, u.x + ax * 10, u.y + ay * 10, this.eff(u, 'spd'), false); return true;
    }
    return orig.call(this, u, d, c, enemies, allies);
  });

  /* 이동: 곧장 붙는다 (카이팅/후퇴는 위 예측 판단에서만) */
  wrap('move', function (orig, u, t, d, enemies, allies) {
    const R = u.role, T = u.tac, TP = CONFIG.tactics.p, melee = (R.range || 6) < 10;
    if (!melee && (T.fight === 'support' || T.entry === 'support') && d > R.range) {          // 근접은 아군 곁에서 기다리지 않고 먼저 붙는다
      const a = this.assistTarget(u, allies);
      if (a && hyp(u.x - a.x, u.y - a.y) > TP.assistBase + TP.assistStep * T.fightL) { this.stepNav(u, a.x, a.y, hyp(u.x - a.x, u.y - a.y) - TP.assistBase); return; }
    }
    let want = melee ? Math.max(2.5, R.range * 0.8) : R.range * 0.9;
    if (T.act === 'rush') want = Math.max(3, R.range * (0.9 - 0.45 * T.actS));
    if (d <= want) { this.seekStep(u, t); return; }
    const fl = d > want * 1.8 ? this.flankPoint(u, t, want) : null;
    if (fl) { this.stepNav(u, fl.x, fl.y, Math.max(0.2, hyp(u.x - fl.x, u.y - fl.y))); return; }
    const ap = this.approach(u, t, allies, want);
    this.stepNav(u, ap.x, ap.y, ap === t ? d - want * 0.95 : Math.max(0.2, hyp(u.x - ap.x, u.y - ap.y)));
  });

  /* 타겟: 우선순위 = (그 적이 우리 팀에 주는 화력) ÷ (우리 팀이 그 적을 쓰러뜨리는 데 걸리는 시간) — 부상·후열·집중 공격이 값에서 저절로 나옴 */
  wrap('pick', function (orig, u, enemies, allies) {
    const real = enemies.filter(e => !e.struct && e.alive);
    if (!real.length) return orig.call(this, u, enemies, allies);
    const SN = this.dSnaps(), mates = allies.filter(a => a.alive && !this.gone(a)), me = SN.by.get(u.id) || this.dSnap(u), rate = x => Math.max(0.05, this.eff(x, 'aspd') * TPS_());
    let best = null, bp = -1;
    for (const e of real) {
      let team = 0; for (const a of mates) team += this.dHit(a, e) * rate(a) * (1 + sp() * ready(SN.by.get(a.id) || this.dSnap(a), 0));
      const ttk = Math.max(0, hyp(u.x - e.x, u.y - e.y) - me.range) / me.spd + e.hp / Math.max(1e-6, team);
      let thr = 0; for (const a of mates) thr += this.dHit(e, a) * rate(e);
      let p = thr / Math.max(1e-6, ttk);
      if (u.target === e) p *= 1 + DT / Math.max(DT, ttk);                  // 이미 노리던 적은 진행한 만큼 약간 우대
      if (p > bp) { bp = p; best = e; }
    }
    if (best) { const blk = this.blocker(u, best); if (blk) return blk; }
    return best;
  });

  /* 궁극기: 맞서 싸워도 질 것으로 예측되면(점수<0) 아끼지 않는다 */
  wrap('ultPolicy', function (orig, u, foesNear, allies) {
    const r = orig.call(this, u, foesNear, allies);
    if (u.dd && u.dd.score < 0 && foesNear.some(e => e.team < 2)) return { ok: true, strict: false, chain: r.chain, now: true };
    return r;
  });

  /* 데스매치에선 소극적으로 만드는 판단들은 끈다 */
  wrap('aggro', () => 400);
  wrap('gateHold', () => false);
  wrap('groupUp', () => false);
  wrap('holdLimit', () => null);
  wrap('drift', () => {});
})();
