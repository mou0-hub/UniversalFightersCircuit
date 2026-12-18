/* ================================================================== */
/* ai.js — 전투 AI (3대3 리그 AI · 2대2 투기장 AI)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. ai-league
    2. ai-duel
    3. human (사람처럼 판단하는 층 — 몬스터 타이머·스틸·경로·압박·시리즈 습관·스킬 조준 vs 회피)
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ ai-league */
/* ================================================================== */
(() => {
  const A = () => CONFIG.mind;
  const TPS = 1000 / CONFIG.battle.tickMs;
  const ticks = s => Math.max(1, Math.round(s * TPS));
  const { dist, clamp, segDist, lerp } = Util;
  const nearestOf = (u, list) => list.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b));
  const lowestOf = list => list.reduce((a, b) => (a.hp / a.maxHp <= b.hp / b.maxHp ? a : b));
  const carried = e => (e.carry || []).reduce((q, k) => q + k.value, 0);
  const half = v => clamp(0.5 + 0.5 * v, 0, 1);
  const ramp = (v, lo, hi) => clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1);       // 능력치를 문턱 대신 0~1 연속값으로
  const GR = () => CONFIG.mind.grade;
  const gOf = u => (u.g != null ? u.g : 0.67);
  const NOSTYLE = Object.freeze({});
  /* ===== 재설계: 모드 / 팀 목표 / 역할 ===== */
  const LD = { sec: 26, sight: 55, sightQ: 30, noticeBase: 0.25, noticeQ: 0.5, ambush: 24, minThr: 0.35, v: 2.4, cap2: 1.1 };   // 리드 운영: 보유량 추정 유지시간(초) · 시야 · 코어 사라짐 인지 확률 · 길목 거리 · 대응 문턱 · 가치
  const CARRY_MIN = 2;                                   // 이 가치 이상 들면 Carrier (Escort 강제 배정)
  const MD = {                                           // push: 템포 보정, aggro: 교전 거리 보정, hold: 최소 유지 시간(초)
    Protect:     { push: -0.45, aggro: -8, hold: [6, 9], clutch: -0.15 },
    Extend:      { push: -0.15, aggro: -3, hold: [5, 8], clutch: -0.05 },
    Contest:     { push: 0,     aggro: 0,  hold: [4, 7], clutch: 0.05 },
    Comeback:    { push: 0.35,  aggro: 6,  hold: [4, 7], clutch: 0.35 },
    Desperation: { push: 0.75,  aggro: 12,  hold: [4, 6], clutch: 0.6 },
    SuddenPrep:  { push: -0.2,  aggro: -2, hold: [3, 5], clutch: 0.15 }
  };

  Object.assign(Battle.prototype, {
    clock() { const total = this.cfg.maxTicks / TPS; return { total, left: this.sudden ? 0 : Math.max(0, (this.cfg.maxTicks - this.t) / TPS) }; },
    aiInit() {
      this.sit = [0, 1].map(() => ({ at: 0, edge: 0, need: 0, win: 'even', bias: 0, biasAt: 0, lead: 0, left: 0, j: 0, c: 0, t: 0, o: 0, p: 0, r: 0, a: 0, f: 0, u: 0, g: 0.67, gk: 0 }));
      this.rk = [0, 1].map(() => ({ picks: [], thr: 0, ep: 0, unseen: 0, noise: 1, nAt: 0, pt: { x: 0, y: 0, r: 12 } }));
      this.md = [0, 1].map(() => ({ mode: 'Contest', since: 0, until: 0, goal: 'FarmCores', gUntil: 0, sig: '', rAt: 0, gs: null }));
      this.tp = [0, 1].map(() => ({ focus: null, gate: { st: 'idle', since: 0, until: 0 }, chain: { until: 0, by: null }, pod: null, rearm: 0, duo: null, chase: null, escort: null, engage: false, tempo: null, planAt: 0 }));
    },
    aiSudden() { this.md.forEach(M => { M.until = 0; M.gUntil = 0; M.sig = ''; }); this.tp.forEach(P => { P.gate.st = 'idle'; P.pod = null; P.focus = null; P.chase = null; P.escort = null; P.engage = false; }); },

    /* ---------- Layer 1: Game State / 모드 ---------- */
    gameState(team) {
      const S = this.sit[team], { total, left } = this.clock();
      const us = this.teamUnits(team), foes = this.foesOf(team), boss = this.sudden ? null : this.units.find(b => b.team === 2 && b.alive);
      const bossState = boss ? (boss.hp < boss.maxHp * 0.4 ? 'lowHp' : 'active') : (!this.sudden && this.bossSoon(40) ? 'upcoming' : 'none');
      return {
        scoreDiff: this.score[team] - this.score[1 - team], timeRatio: total ? left / total : 0, left, powerRatio: S.edge,
        ourCores: us.reduce((q, a) => q + this.coreValue(a), 0), theirCores: foes.reduce((q, a) => q + carried(a), 0),
        bossState, boss, suddenRisk: this.sudden || (left > 0 && left <= 15), aliveCount: [us.length, foes.length]
      };
    },
    modeStep(team, T) {
      const M = this.md[team], S = this.sit[team], gs = M.gs = this.gameState(team);
      if (this.t >= M.until) {
        const u = 1 - gs.timeRatio, m = gs.scoreDiff + 2.5 * gs.powerRatio * (1 + 0.5 * u);
        const big = 4 - 1.5 * u, dire = 3.5 - 1.5 * u;
        let want;
        if (this.sudden) want = 'Contest';
        else if (gs.suddenRisk && Math.round(gs.scoreDiff) === 0) want = 'SuddenPrep';
        else if (m >= big) want = 'Protect';
        else if (m >= 1) want = 'Extend';
        else if (m > -1) want = 'Contest';
        else if (m <= -dire && gs.timeRatio < 0.3) want = 'Desperation';
        else want = 'Comeback';
        const h = MD[want].hold;
        if (want !== M.mode) M.since = this.t;
        M.mode = want; M.until = this.t + ticks(lerp(h[0], h[1], 1 - half(S.r)));
      }
      T.push += MD[M.mode].push * (T.bank || T.gamble ? 0.4 : 1);   // 기존 bank/gamble 과 같은 방향이면 이중 보정 완화
    },

    /* ---------- 보스 대비 ---------- */
    bossEta() {                                           // 다음 보스 스폰까지 남은 초 (없으면 null)
      let m = null;
      for (const p of this.bossPlan || []) if (!p.spawned && p.atTick != null) { const s = (p.atTick - this.t) / TPS; if (s >= 0 && (m == null || s < m)) m = s; }
      return m;
    },
    bossPrepV(team, us, pit) {                            // 긴박도 = (스폰까지 남은 시간 - 도착 소요시간)이 줄수록 ↑. 점수 열세 ↑, 구덩이를 적이 선점했으면 ↓
      const eta = this.bossEta(); if (eta == null || this.sudden || !us.length || eta >= this.clock().left) return 0;
      const X = A().prep, S = this.sit[team];
      const trav = us.reduce((s, a) => s + dist(a, pit) / Math.max(0.05, this.eff(a, 'spd') * TPS), 0) / us.length;
      const est = trav * (1 + X.safety) * (1 + X.err * S.bias * (1 - 0.5 * half(S.o)));   // 판단력·오브젝트가 높을수록 도착 시간을 정확히 계산
      const urg = clamp(1 - (eta - est) / X.horizon, 0, 1); if (urg <= 0) return 0;
      const myP = us.reduce((q, a) => q + this.power(a), 0) || 1, pitFp = this.foesOf(team).filter(e => Math.hypot(e.x - pit.x, e.y - pit.y) <= 30).reduce((q, e) => q + this.power(e), 0);
      const contest = 1 / (1 + Math.pow(pitFp / myP * X.avoid, 2));
      return urg * clamp(1 + X.need * S.need, 0.5, 1.5) * (0.4 + 0.6 * contest);
    },

    /* ---------- Layer 2·3: 팀 목표 + 역할 ---------- */
    /* ---------- 리드 운영: 시야 밖 상대 보유량 추정 → 역전 위협 → 길목 차단 ---------- */
    rkQ(team) { const S = this.sit[team]; return S ? clamp(0.5 * half(S.j) + 0.5 * S.g, 0, 1) : 0.5; },
    aiPick(u, c) {                                         // 상대 팀 입장에서: 코어가 사라졌다 = 누군가 주웠다 (알고 있던 코어면 거의 확실, 아니면 판단력에 따라 눈치챔)
      const obs = 1 - u.team, R = this.rk && this.rk[obs]; if (!R) return;
      if ((c.known && c.known[obs]) || Math.random() < LD.noticeBase + LD.noticeQ * this.rkQ(obs)) { R.picks.push({ t: this.t, x: c.x, y: c.y, id: u.id }); if (R.picks.length > 8) R.picks.shift(); }
    },
    aiDrop(u, n) { const R = this.rk && this.rk[1 - u.team]; if (!R) return; for (let i = R.picks.length - 1, k = n; i >= 0 && k > 0; i--) if (R.picks[i].id === u.id) { R.picks.splice(i, 1); k--; } },
    aiDeposit(team, n) { const R = this.rk && this.rk[1 - team]; if (R) R.picks.splice(0, Math.max(1, n)); },
    reckon(team, foes) {                                   // 상대가 지금 들고 있을 코어 점수 추정 + 그걸 제출하면 얼마나 위험한가
      const R = this.rk[team], q = this.rkQ(team), us = this.teamUnits(team), T = this.tp[team].tempo;
      R.picks = R.picks.filter(p => this.t - p.t <= ticks(LD.sec * (0.7 + 0.6 * q)));
      const sr = LD.sight + LD.sightQ * q;
      const vis = foes.reduce((a, e) => a + (us.some(m => dist(m, e) <= sr) ? this.coreValue(e) : 0), 0);
      const inf = R.picks.length, ep = Math.max(vis, inf * (0.85 + 0.15 * q));
      R.ep = ep; R.unseen = Math.max(0, inf - vis);
      if (this.t >= R.nAt) { R.nAt = this.t + ticks(1); R.noise = 1 + (Math.random() - 0.5) * 0.5 * (1 - q); }
      const lead = this.score[team] - this.score[1 - team], fr = T ? T.fr : 0, gap = lead - ep;
      const urg = lead < 0 ? 0.35 : lead === 0 ? 0.8 : gap <= 0 ? 1.4 : gap < 1.5 ? 1 : gap < 3 ? 0.6 : 0.3;
      const late = 1 + 0.8 * fr + (this.sudden ? 0.6 : 0);
      R.thr = ep < 0.5 ? 0 : urg * (0.6 + 0.4 * clamp(ep / 2, 0, 2)) * late * R.noise;
      if (R.unseen >= 1 && inf) {                          // 가장 최근에 줍힌 곳 → 상대 제출 구역 방향의 길목
        const a = R.picks[R.picks.length - 1], z = this.depZones(1 - team).reduce((p, q) => (Math.hypot(a.x - p.x, a.y - p.y) <= Math.hypot(a.x - q.x, a.y - q.y) ? p : q)), d = Math.hypot(a.x - z.x, a.y - z.y) || 1, k = Math.min(LD.ambush, d) / d;
        R.pt.x = z.x + (a.x - z.x) * k; R.pt.y = z.y + (a.y - z.y) * k; R.pt.r = 12;
      }
    },
    interceptTarget(team) {
      const R = this.rk[team]; if (!R || R.thr < LD.minThr || R.unseen < 1) return null;
      return { type: 'intercept', pt: R.pt, x: R.pt.x, y: R.pt.y, v: LD.v * Math.min(R.thr, 2) * clamp(R.ep / 2, 0.6, 1.6), cap: R.thr > LD.cap2 ? 2 : 1, co: false };
    },
    interceptScore(u, tg, dd) {
      if (this.coreSlots(u) >= 1 || u.hp < u.maxHp * 0.35) return -1e3;
      return tg.v * (1 + 0.3 * u.sn.o + 0.2 * Math.max(0, u.sn.c)) - dd / 120;
    },

    planMind(team, us, foes) {
      const M = this.md[team], P = this.tp[team], S = this.sit[team], gs = M.gs || this.gameState(team), edge = S.edge;
      const cv = us.reduce((q, a) => Math.max(q, this.coreValue(a)), 0), foeCar = foes.filter(e => carried(e) >= A().chase.minVal);
      const bossOn = gs.bossState === 'active' || gs.bossState === 'lowHp';
      this.reckon(team, foes);
      let want;
      if (this.sudden) want = 'ForceFight';
      else if (cv >= 3) want = 'SecureDeposit';
      else switch (M.mode) {
        case 'Protect': want = cv > 0 ? 'SecureDeposit' : 'FarmCores'; break;
        case 'Extend': want = cv >= CARRY_MIN ? 'SecureDeposit' : 'FarmCores'; break;
        case 'SuddenPrep': want = cv > 0 ? 'SecureDeposit' : 'FarmCores'; break;
        case 'Contest': want = bossOn && edge > -0.1 ? 'BossPlay' : foeCar.length && edge > this.egEdge(team, 0) ? 'HuntCarrier' : edge > this.egEdge(team, 0.25) ? 'ForceFight' : 'FarmCores'; break;
        case 'Comeback': want = foeCar.length ? 'HuntCarrier' : bossOn ? 'BossPlay' : edge > this.egEdge(team, -0.15) ? 'ForceFight' : 'FarmCores'; break;
        default: want = bossOn ? 'BossPlay' : foeCar.length && edge > this.egEdge(team, -0.3) ? 'HuntCarrier' : 'ForceFight';
      }
      const aliveFoe = this.units.filter(e => e.team === 1 - team && e.alive && !e.struct && e.team < 2).length, numAdv = us.length - aliveFoe;
      if (cv < 3 && want !== 'SecureDeposit' && M.mode !== 'Protect') {                    // 킬 직후 수적 우위면 주도권을 잡고, 열세면 모여서 버틴다
        if (numAdv >= 1) want = foeCar.length ? 'HuntCarrier' : bossOn ? 'BossPlay' : 'ForceFight';
        else if (numAdv <= -1 && M.mode !== 'Desperation') want = 'Stall';
      }
      if (want !== M.goal && (this.t >= M.gUntil || (want === 'SecureDeposit' && cv >= 3))) { M.goal = want; M.gUntil = this.t + ticks(4 + 3 * (1 - half(S.r))); M.sig = ''; }
      const G = M.goal;
      if (G === 'SecureDeposit' || G === 'Stall') P.engage = false;
      else if (G === 'ForceFight' && P.rearm <= this.t && foes.length) {
        P.engage = P.gate.st === 'go';
        if (!P.engage && P.gate.st === 'wait' && this.t - P.gate.since > ticks(1)) { P.gate.st = 'go'; P.gate.until = this.t + ticks(A().gate.goHit); P.engage = true; }
      }
      this.assignRoles(team, us, foes, M, foeCar);
    },
    assignRoles(team, us, foes, M, foeCar) {
      const carriers = us.filter(a => this.coreValue(a) >= CARRY_MIN).sort((a, b) => this.coreValue(b) - this.coreValue(a));
      const sig = carriers.map(a => a.id).join(',') + '|' + M.goal + '|' + us.length;
      if (sig === M.sig && this.t < M.rAt) return;
      M.sig = sig; M.rAt = this.t + ticks(3);
      for (const a of us) { a.cr = 'free'; a.crT = null; }
      const used = new Set();
      for (const c of carriers) { c.cr = 'carrier'; used.add(c); }
      if (carriers.length) {
        const top = carriers[0], threatened = foes.some(e => dist(e, top) <= 45);
        let need = Math.min(us.length - carriers.length, (this.coreValue(top) >= 4 || threatened) && us.length >= 3 ? 2 : 1);
        for (const c of carriers) {
          if (need <= 0) break;
          const pool = us.filter(a => !used.has(a) && a.hp > a.maxHp * 0.25 && !(a.goal && a.goal.type === 'pod'));
          if (!pool.length) break;
          const sc = a => -dist(a, c) / 18 + 0.9 * half(a.sn.t) + (a.role.front ? 0.3 : 0) + (a.cr === 'escort' && a.crT === c ? 0.8 : 0);
          const e = pool.reduce((p, q) => (sc(p) >= sc(q) ? p : q));
          e.cr = 'escort'; e.crT = c; used.add(e); need--;
        }
      }
      if (M.goal === 'HuntCarrier' && foeCar.length) {
        const cx = us.reduce((q, a) => q + a.x, 0) / us.length, cy = us.reduce((q, a) => q + a.y, 0) / us.length;
        const tg = foeCar.reduce((p, q) => (Math.hypot(p.x - cx, p.y - cy) - carried(p) * 8 <= Math.hypot(q.x - cx, q.y - cy) - carried(q) * 8 ? p : q));
        const hs = us.filter(a => !used.has(a) && a.hp > a.maxHp * 0.5 && this.coreSlots(a) < 2 && this.persBias(a).fight > -0.3).sort((p, q) => dist(p, tg) - dist(q, tg)).slice(0, 2);
        for (const h of hs) { h.cr = 'hunter'; h.crT = tg; }
      }
    },

    /* ---------- 코어 소지자: '지금 제출' vs '더 모으기' 를 한 곳에서 판단 ----------
       시간당 기대 득점(가치 × 살아서 도착할 확률 ÷ 걸리는 시간)을 비교합니다. 팀 배정(layerGoal)과 개인 판단(decide)이 같은 결과(u.bk)를 봅니다. */
    bankZone(u, prev) {                                    // 제출 지점: 거리 + 지키는 적. 정한 곳은 확실히 더 나은 곳이 있을 때만 바꾼다
      const B = CONFIG.mind.bank, foes = this.foesOf(u.team); let best = null, bk = 1e9;
      for (const z of this.map.zones) {
        if (!z.deposit || z.base === u.team || z.dead || z.locked || (u.bail && u.bail.zid === z.id && this.t < u.bail.retryAt)) continue;
        const th = foes.filter(e => Math.hypot(e.x - z.x, e.y - z.y) <= (z.r || 12) + 14).length;
        const k = (Math.hypot(u.x - z.x, u.y - z.y) + th * B.zoneFoe) / this.depMul(z, u.team) * (z === prev ? B.zoneKeep : 1);
        if (k < bk) { bk = k; best = z; }
      }
      return best;
    },
    bankRisk(u, pts) {                                     // 경로의 초당 위험도: 길 근처 적 전력 ÷ (나 + 곁의 아군), 체력이 낮을수록 큼
      const B = CONFIG.mind.bank, foes = this.foesOf(u.team);
      let mine = this.power(u), th = 0;
      for (const a of this.teamUnits(u.team)) if (a !== u && dist(a, u) <= B.allyR) mine += this.power(a);
      for (const e of foes) {
        let d = 1e9, px = u.x, py = u.y;
        for (const p of pts) { d = Math.min(d, segDist(e.x, e.y, px, py, p.x, p.y)); px = p.x; py = p.y; }
        if (d < B.threatR) th += this.power(e) * (1 - d / B.threatR);
      }
      return B.risk0 + B.risk * th / Math.max(1e-6, mine) * (1.6 - u.hp / u.maxHp);
    },
    bankPlan(u) {                                          // 반환: 제출하기로 했으면 지점, 아니면 null
      if (this.duel || !u.carry.length) { u.bk = null; return null; }
      const B = CONFIG.mind.bank, s = u.bk;
      if (s && this.t < s.at && (!s.on || (s.z && !s.z.dead && !s.z.locked && !(u.bail && u.bail.zid === s.z.id && this.t < u.bail.retryAt)))) return s.on ? s.z : null;
      const z = this.bankZone(u, s && s.z), at = this.t + ticks(B.every);
      if (!z) { u.bk = { on: false, z: null, at }; return null; }
      const K = CONFIG.battle.map.core, spd = Math.max(0.5, this.eff(u, 'spd') * TPS), val = this.coreValue(u), slots = this.coreSlots(u), left = this.sudden ? 1e9 : this.clock().left;
      const lead = this.score[u.team] - this.score[1 - u.team], care = clamp(1 + B.leadCare * lead / 6, 0.6, 1.6);     // 앞서면 잃는 게 아깝고, 뒤지면 더 모험
      const len = pts => { let n = 0, px = u.x, py = u.y; for (const p of pts) { n += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; } return n / spd; };
      const rate = (v, pts, extra) => { const t = len(pts) + extra + K.deposit.channelSec; return t > left ? 0 : v * Math.exp(-this.bankRisk(u, pts) * care * t) / (t + B.trip); };
      const now = rate(val, [z], 0);
      let more = 0;
      if (slots < K.carryCap) {
        for (const c of this.cores) if (c.known[u.team] && c.lockUntil <= this.t && slots + c.slots <= K.carryCap) more = Math.max(more, rate(val + c.value, [c, z], 0));
        if (u.hp > u.maxHp * B.campHp) for (const m of this.units) if (m.team === 3 && m.alive && !this.hidden(m)) more = Math.max(more, rate(val + m.f.cores * B.campShare, [m, z], B.campSec));
      }
      const q = this.evQ(u), bias = u.mind ? u.mind.bias : 0, cur = this.cur[u.team];
      const dep = cur && cur.dep === 'early' ? B.early : cur && cur.dep === 'full' ? B.full : 1;      // 팀 지시는 강제가 아니라 가중치
      const want = now * dep * (1 + B.err * (1 - q) * bias) * (1 + B.stack * Math.max(0, val - 1));
      const on = slots >= K.carryCap || len([z]) <= B.near || (s && s.on ? more <= want * B.keep : more <= want);
      u.bk = { on, z, at };
      return on ? z : null;
    },
    /* ---------- 제출 지점 방어: 코어를 든 상대가 우리 쪽 지점으로 오면 막으러 가는 후보 (팀 배정 점수표에서 다른 목표와 경쟁) ---------- */
    guardTargets(team, enemies, targets) {
      const D = CONFIG.mind.guard, zs = this.ownZones(team).filter(z => !z.locked), best = new Map();
      for (const e of enemies) {
        if (e.struct || this.hidden(e) || !e.carry.length) continue;
        for (const z of zs) {
          const d = Math.hypot(e.x - z.x, e.y - z.y); if (d > D.reach) continue;
          const v = D.v * (0.5 + this.coreValue(e)) * (1 - 0.6 * d / D.reach) * (e.depProg > 0 ? D.channel : 1), old = best.get(z);
          if (!old || v > old.v) best.set(z, { type: 'guard', z, e, x: z.x, y: z.y, v, eta: d / Math.max(0.5, this.eff(e, 'spd') * TPS), cap: 2, co: true });
        }
      }
      for (const t of best.values()) targets.push(t);
    },
    guardScore(u, tg, dd, div) {
      const D = CONFIG.mind.guard;
      if (this.coreValue(u) >= 2 || u.hp < u.maxHp * D.hpMin) return -1e3;
      if (dd / Math.max(0.5, this.eff(u, 'spd') * TPS) > tg.eta + CONFIG.battle.map.core.deposit.channelSec + D.slack) return -1e3;      // 늦으면 가지 않는다
      const p = this.power(u), win = p / Math.max(1e-6, p + this.power(tg.e));
      return tg.v * 2 * win - dd / div;
    },
    bankSet(u, z) { u.bk = { on: true, z, at: this.t + ticks(CONFIG.mind.bank.every) }; },

    /* ---------- Layer 4: 성향 = 가치 함수 편향 ---------- */
    perceive(u) {                                         // 팀 모드를 각자 읽는다: 판단력 낮으면 한 단계 잘못 읽고, 그 오독은 몇 초 유지됨
      const M = this.md[u.team], m = u.mind || (u.mind = { bias: 0, at: 0 });
      if (!M) return 'Contest';
      if (this.t < (m.pmUntil || 0) && m.pmFor === M.mode) return m.pm;
      const ord = ['Protect', 'Extend', 'Contest', 'Comeback', 'Desperation'], i = ord.indexOf(M.mode);
      let mode = M.mode;
      if (i >= 0 && Math.random() < 0.18 * (1 - half(u.sn.j)) * (1 - 0.5 * gOf(u))) mode = ord[clamp(i + (Math.random() < 0.5 ? -1 : 1), 0, 4)];
      m.pm = mode; m.pmFor = M.mode; m.pmUntil = this.t + ticks(5 + 4 * Math.random());
      return mode;
    },
    confOf(u) {                                           // 최근 킬/데스에 따른 자신감 (-1~1): 이긴 직후엔 과감, 죽은 직후엔 위축
      const m = u.mind || (u.mind = { bias: 0, at: 0 });
      if (m.k0 == null) { m.k0 = u.kills || 0; m.d0 = u.deaths || 0; m.conf = 0; m.cT = this.t; }
      m.conf = clamp(m.conf * Math.pow(0.5, (this.t - m.cT) / ticks(25)) + 0.3 * ((u.kills || 0) - m.k0) - 0.4 * ((u.deaths || 0) - m.d0), -1, 1);
      m.k0 = u.kills || 0; m.d0 = u.deaths || 0; m.cT = this.t;
      return m.conf;
    },
    persBias(u) {
      if (u.pbT === this.t) return u.pb;
      const N = u.sn, M = this.md[u.team], g = gOf(u), mk = MD[M ? this.perceive(u) : 'Contest'];
      const X = A().pers, q = this.evQ(u), Sit = this.sit[u.team];
      let b = X.style * N.f + mk.clutch * lerp(X.pLo, X.pHi, half(N.c));       // 교전능력은 '마무리 자신감'일 뿐 공격성이 아님 · 압박에 약할수록 분위기에 휘둘림
      b += X.hot * this.confOf(u) * (1 - X.hotQ * q);                          // 연속 킬로 들뜨는 정도는 판단이 좋을수록 줄어듦
      const ev = Sit ? clamp(X.edgeK * Sit.edge, -0.6, 0.6) : 0, cal = X.cal * q;
      b = b * (1 - cal) + ev * cal;                                            // 품질이 높을수록 '실제 우세/열세'를 따라 과감·신중해짐
      u.pbT = this.t; return (u.pb = { fight: clamp(b, -0.6, 0.9), obj: 1 + 0.3 * N.o, ally: 1 + 0.5 * N.t });
    },

    groupUp(u, c) {                                        // 홀로 떨어져 적을 마주쳤고 이길 것 같지 않으면 아군 쪽으로 붙는다 (판단력 낮으면 놓침)
      if (u.cr && u.cr !== 'free') return false;
      const qG = half(u.sn.j) * 0.5 + gOf(u) * 0.5;                     // 판단 품질: 높을수록 위험을 일찍 알아채고 합류, 낮을수록 한참 위험해진 뒤에야 움직임
      if (this.coreSlots(u) >= 1 || !c.near.length || c.mateIn.length || this.t - u.hitT < 30 || c.ratio <= 0.9 + GR().groupSlack * (1 - qG)) return false;
      if (c.nf && dist(u, c.nf) <= u.role.range + 2 && c.hpR > 0.5 && c.ratio <= 1.3) return false;
      const mates = c.mates.filter(a => a.alive); if (!mates.length) return false;
      const cx = mates.reduce((q, a) => q + a.x, 0) / mates.length, cy = mates.reduce((q, a) => q + a.y, 0) / mates.length;
      if (Math.hypot(cx - u.x, cy - u.y) <= 22) return false;
      u.actT = this.t; this.stepNav(u, cx, cy, this.eff(u, 'spd')); return true;
    },

    layerGoal(u, team, us) {
      const P = this.tp[team], M = this.md[team], own = this.coreSlots(u), pb = this.persBias(u), G = M.goal;
      const keep = (type, key, v) => (u.goal && u.goal.type === type && u.goal[key] === v ? u.goal.since : this.t);
      const bz = this.bankPlan(u);
      if (bz) return { type: 'deposit', z: bz, since: keep('deposit', 'z', bz) };
      if (u.cr === 'carrier') return null;
      if (u.cr === 'escort' && u.crT && u.crT.alive && this.coreValue(u.crT) >= CARRY_MIN) return { type: 'escort', a: u.crT, since: keep('escort', 'a', u.crT) };
      if (u.cr === 'hunter' && u.crT && u.crT.alive && !this.hidden(u.crT) && carried(u.crT) > 0 && own < 2 && u.hp > u.maxHp * 0.35 && this.huntEV(u, u.crT).p >= GR().hunt.engageP * 0.8 - 0.25 * pb.fight)
        return { type: 'hunt', e: u.crT, since: keep('hunt', 'e', u.crT) };
      if (G !== 'SecureDeposit' && G !== 'Stall' && P.chase && P.chase.ids.includes(u.id) && P.chase.e.alive) return { type: 'hunt', e: P.chase.e, since: keep('hunt', 'e', P.chase.e) };
      const tw = ramp(u.sn.t, GR().teamLo, GR().teamHi);
      if (tw > 0 && own <= 1) {                                     // team 성향: 위험한 아군 캐리어를 본능적으로 도움
        const r = (45 + 25 * u.sn.t * pb.ally / 1.5) * tw, cs = us.filter(a => a !== u && this.coreValue(a) >= CARRY_MIN && this.t - a.hitT < ticks(2.5) && dist(a, u) <= r);
        if (cs.length) return { type: 'escort', a: cs.reduce((p, q) => (this.coreValue(p) >= this.coreValue(q) ? p : q)), since: this.t };
      }
      const prot = this.perceive(u) === 'Protect' ? 0.15 : 0;
      const solo = pb.fight >= 0.35 && G !== 'SecureDeposit' && this.perceive(u) !== 'Protect';          // 성향이 강하면 팀 신호 없이도 직접 건다
      if ((P.engage || solo) && G !== 'Stall' && P.focus && P.focus.e.alive && own < 2 && u.hp > u.maxHp * 0.35 && this.follows(u) && this.huntEV(u, P.focus.e).p >= GR().hunt.engageP - 0.3 * pb.fight + prot)
        return { type: 'hunt', e: P.focus.e, since: keep('hunt', 'e', P.focus.e) };
      return null;
    },

    assignEvery(team) { const X = A().assign, r = half(this.sit[team].r); return Math.max(8, Math.round(X.every - X.everyR * r)); },
    focusPull(u) { const X = A().focus; return X.pull0 + X.pullT * (u.sn.t + 1) * 2; },
    roleGap(u) { const X = A().role; return X.gap0 + X.gapP * half(u.sn.p); },

    readSit(team) {
      const X = A().team, P = this.sit[team], us = this.teamUnits(team);
      if (!us.length) { P.win = 'avoid'; P.edge = -1; return; }
      const avg = k => us.reduce((s, a) => s + (a.sn ? a.sn[k] : 0), 0) / us.length;
      P.j = avg('j'); P.c = avg('c'); P.t = avg('t'); P.o = avg('o'); P.p = avg('p'); P.r = avg('r'); P.a = avg('a'); P.f = avg('f'); P.u = avg('u');
      if (!P.gk) { const ln = this.units.filter(e => e.team === team && !e.struct); if (ln.length) { P.g = ln.reduce((s, e) => s + gOf(e), 0) / ln.length; P.gk = 1; } }
      if (this.t < P.at) return;
      P.at = this.t + ticks(X.refresh * (1 - X.refreshR * half(P.r)));
      const all = this.units.filter(e => !e.struct && e.team < 2 && !this.gone(e)), me = all.filter(e => e.team === team), op = all.filter(e => e.team !== team);
      const pw = l => l.reduce((s, a) => s + (a.alive ? this.power(a) : 0), 0);
      const gap = l => l.filter(a => !a.alive && a.respawnAt - this.t > ticks(X.winSec)).length;
      const mine = pw(me), theirs = pw(op);
      if (this.t >= P.biasAt) { P.biasAt = this.t + ticks(2); P.bias = (Math.random() * 2 - 1) * X.noise * (1 - half(P.j)) * (1 - GR().noiseT * P.g); }
      P.edge = clamp((mine - theirs) / (mine + theirs || 1) + X.respawn * (gap(op) - gap(me)) + P.bias, -1, 1);
      const lead = this.score[team] - this.score[1 - team], { total, left } = this.clock();
      P.lead = lead; P.left = left;
      P.need = this.sudden ? 0 : clamp(-lead / ((X.needBase + X.needLeft * left / total) * (1 - X.needC * P.c)), -1, 1);
    },

    /* 아직 뒤집힐 수 있는 점수량: 남은 보스 코어 더미 + 상대가 든 코어 + 맵 위 코어의 일부 */
    swing(team, left) {
      const X = A().time, K = CONFIG.battle.map.core.boss, ms = CONFIG.battle.tickMs / 1000; let s = 0;
      if (left > X.pileMinSec) {
        for (const b of this.units) if (b.team === 2 && b.alive) s += (b.bossDef.kind === 'late' ? K.late : K.first) * X.pileShare;
        for (const p of this.bossPlan) {
          if (p.spawned) continue;
          const eta = p.atTick != null ? (p.atTick - this.t) * ms : (p.after || 0) + (p.warn || 0) + 20;
          if (left > eta + X.pileMinSec) s += (p.kind === 'late' ? K.late : K.first) * X.pileShare;
        }
      }
      for (const e of this.units) if (e.team === 1 - team && e.alive && !e.struct && this.knows(team, e)) s += this.coreValue(e);
      for (const c of this.cores) s += (c.value || 0) * X.mapShare;
      return s;
    },

    tempo(team) {
      const X = A().time, S = this.sit[team], { total, left } = this.clock(), el = total - left, fr = el / total;
      const lead = this.score[team] - this.score[1 - team];
      const Gr = GR(), lb = (X.lead0 - X.leadLate * fr) * (1 - X.leadJ * S.j) * (1 - Gr.bank * S.g), tb = Math.max(1, X.trail0 - X.trailLate * fr - X.trailC * Math.max(0, S.c)) * (1 - 0.15 * S.j) * (1 - Gr.gamble * S.g);
      const bank = !this.sudden && (this.hy(team, 'bank', lead >= lb, lead >= lb - 1.5) || (left > 0 && left <= X.bankSec && lead >= 1));
      const gamble = !this.sudden && this.hy(team, 'gam', lead <= -tb, lead <= -(tb - 1.5));
      const catchUp = !this.sudden && left < X.catchSec && lead <= -1;
      const sdGuard = this.sudden || (left > 0 && left <= X.sdPre && Math.round(lead) === 0);
      const threat = !this.sudden && lead < this.swing(team, left) * X.safeMul;      // 앞서 있어도 남은 판이 크면 계속 수집·보스 견제
      let push = el < X.early ? X.pushEarly : el >= X.late ? X.pushLate : 0;
      push += X.pushNeed * S.need * half(S.c);
      if (catchUp) push += X.pushCatch;
      if (bank && !threat) push = Math.min(push, X.pushLead);
      if (gamble) push = Math.max(push, X.pushGamble);
      if (sdGuard) push += X.sdPush;
      return { lead, left, el, fr, bank, threat, gamble, catchUp, sdGuard, push };
    },

    teamPlan(team) {
      const P = this.tp[team], us = this.teamUnits(team);
      this.readSit(team);
      if (!us.length) { P.focus = null; P.chase = null; P.escort = null; P.engage = false; P.gate.st = 'idle'; P.pod = null; return; }
      if (this.t < P.planAt && P.tempo) return;
      const Sit = this.sit[team], X = A().team;
      P.planAt = this.t + ticks(X.plan * (1 - X.planR * half(Sit.r)));
      const foes = this.foesOf(team);
      const T = P.tempo = this.tempo(team);
      this.modeStep(team, T);
      const th = (1 - X.openJ * Sit.j) * (1 - GR().open * Sit.g), edge = Sit.edge + X.pushEdge * T.push;
      Sit.win = edge >= X.open * th ? 'open' : edge <= -X.avoid * th ? 'avoid' : 'even';
      P.asn = foes.some(e => e.f.role === 'assassin' && us.some(a => dist(a, e) <= A().fstate.exposeR) && this.foeState(e, Sit.g).ult);
      this.planPod(team, us);
      this.planChase(team, us, foes);
      this.planFocus(team, us, foes);
      this.planGate(team, us, foes);
      this.planMind(team, us, foes);
    },

    planPod(team, us) {
      const X = A().pod, P = this.tp[team], S = this.sit[team];
      const runner = us.find(a => a.goal && a.goal.type === 'pod' && a.hp < a.maxHp * X.hpMax);
      if (runner) { P.pod = { id: runner.id, until: this.t + ticks(X.base + X.t * half(S.t)) }; return; }
      if (P.pod && P.pod.until > this.t) return;
      if (P.pod) { P.pod = null; P.rearm = this.t + ticks(X.rearm); }
    },

    planChase(team, us, foes) {
      const X0 = A().chase, S = this.sit[team], P = this.tp[team], thr = this.rk ? clamp(this.rk[team].thr, 0, 1.6) : 0;
      const X = Object.assign({}, X0, { minVal: Math.max(1, X0.minVal - (thr > 0.7 ? 1 : 0)), isoR: X0.isoR * (1 - 0.5 * Math.min(thr, 1)), reach: X0.reach * (1 + 0.5 * thr), maxOwn: X0.maxOwn + (thr > 1 ? 1 : 0), minHp: X0.minHp - 0.1 * Math.min(thr, 1) });      // 역전 위협이 크면 단독 1코어 캐리어도, 지원이 있어도 쫓는다
      let c = P.chase; const Gr = GR(), g = S.g, hw = ramp(g, Gr.hiLo, Gr.mustHi);
      if (c && (!c.e.alive || this.hidden(c.e) || this.gone(c.e) || carried(c.e) < X.minVal * 0.5 || this.t > c.until)) c = P.chase = null;
      if (this.sudden) { P.chase = null; return; }
      const cands = foes.filter(e => carried(e) >= X.minVal && (!foes.some(o => o !== e && dist(o, e) <= X.isoR * (1 - Gr.chaseIso * g)) || (!(CONFIG.mind.engage && CONFIG.mind.engage.off && CONFIG.mind.engage.off.mode) && this.egChaseOk(team, e, us, foes, X))));
      if (c && !cands.includes(c.e)) c = P.chase = null;
      if (!cands.length) return;
      const reach = X.reach + X.reachT * half(S.t) + Gr.chaseReach * g;
      const hunters = us.filter(a => this.coreValue(a) <= X.maxOwn + hw * Gr.chaseOwn && a.hp > a.maxHp * (X.minHp - Gr.chaseHp * g) && !(a.goal && a.goal.type === 'pod') && this.follows(a));
      if (!hunters.length) { P.chase = null; return; }
      let best = null, bs = -1e9;
      for (const e of cands) {
        const near = hunters.reduce((m, a) => Math.min(m, dist(a, e)), 1e9);
        if (near > reach) continue;
        const sc = carried(e) * 2 - near / 25 + (c && c.e === e ? 1 : 0);
        if (sc > bs) { bs = sc; best = e; }
      }
      if (!best) { P.chase = null; return; }
      const sup = foes.filter(o => o !== best && dist(o, best) <= X.supportR).reduce((q, o) => q + this.power(o), 0);
      const able = hunters.filter(a => dist(a, best) <= reach && (this.eff(a, 'spd') >= this.eff(best, 'spd') * X.spdMin || dist(a, best) <= a.role.range + X.near)).sort((p, q) => dist(p, best) - dist(q, best));
      if (!able.length) { P.chase = null; return; }
      const n = Math.min(X.max, able.length, 1 + (carried(best) >= X.dupVal - hw ? 1 : 0));
      const group = able.slice(0, n);
      if (sup > group.reduce((q, a) => q + this.power(a), 0) * (X.supportMul + Gr.chaseSup * g)) { P.chase = null; return; }
      P.chase = { e: best, ids: group.map(a => a.id), until: c && c.e === best ? c.until : this.t + ticks(X.hold + Gr.chaseHold * g) };
    },

    planFocus(team, us, foes) {
      const X = A().focus, S = this.sit[team], P = this.tp[team], f = P.focus;
      const cand = foes.filter(e => us.some(a => dist(a, e) <= X.within));
      if (!cand.length) { P.focus = null; return; }
      let keep = !!(f && f.e.alive && !this.hidden(f.e) && !this.gone(f.e) && us.some(a => dist(a, f.e) <= X.keep));
      if (keep && f.e.fb && !us.some(a => dist(a, f.e) <= 14)) keep = false;
      if (keep && this.t - f.since < ticks(X.stick)) return;
      const cx = us.reduce((a, b) => a + b.x, 0) / us.length, cy = us.reduce((a, b) => a + b.y, 0) / us.length, maxAtk = Math.max(...cand.map(e => e.atk + e.ap)) || 1;
      const weakAny = cand.some(e => e.hp < e.maxHp * X.weakHp), jit = clamp(half(S.j) + GR().jit * (S.g - 0.5), 0, 1), asn = us.some(a => a.f.role === 'assassin'), FS = A().fstate;
      const ban = us.some(a => [...this.skillsOf(a).list, a.f.ult].some(k => this.skillTags(k).includes('antiheal')));
      let best = null, bs = -1e9;
      for (const e of cand) {
        const d = Math.hypot(e.x - cx, e.y - cy), hpR = e.hp / e.maxHp;
        let sc = -d / 40 + (1 - hpR) * 3 * (weakAny ? 1 : 0.6) + (hpR < X.weakHp ? 1 : 0);
        sc += ((e.atk + e.ap) / maxAtk) * X.threat * (e.role.threat || 1) * (0.5 + 0.5 * jit);
        const sup = (e.f.skills || []).some(k => k.sfx === 'shield' || k.sfx === 'buff' || k.sfx === 'heal');
        sc += (e.role.backline ? X.back * (asn ? 1.3 : 1) * (0.4 + 0.6 * jit) + (sup ? 1 : 0) : 0) + carried(e) * X.carry;
        if (ban && this.foeState(e, S.g).heal) sc += FS.healBan * (0.4 + 0.6 * jit);
        if (f && f.e === e) sc += 0.5;
        if (sc > bs) { bs = sc; best = e; }
      }
      P.focus = f && f.e === best ? f : { e: best, since: this.t };
    },

    planGate(team, us, foes) {
      const X = A().gate, G = this.tp[team].gate, P = this.tp[team], S = this.sit[team], rearm = P.rearm > this.t;
      P.engage = false;
      const close = foes.filter(e => us.some(a => dist(a, e) <= X.trig));
      if (!close.length) { G.st = 'idle'; return; }
      const gu = us.filter(a => !(a.goal && a.goal.type === 'deposit') && this.coreSlots(a) < 2);
      const need = clamp(Math.round(2 + (close.length >= 3 ? 1 : 0) * half(S.j)), 2, 3), n = Math.min(need, gu.length);
      const rad = (X.rad - X.radT * half(S.t)) * (S.win === 'open' ? 1.35 : 1);
      const gathered = n <= 1 || gu.some(a => gu.filter(b => dist(a, b) <= rad).length >= n);
      let limit = X.base * (1 + X.patient * half(S.j) - X.rash * half(S.c) * (1 + Math.max(0, S.need)));
      limit *= S.win === 'open' ? X.openMul : S.win === 'avoid' ? X.avoidMul : 1;
      limit *= ({ Protect: 1.3, Extend: 1.1, Comeback: 0.8, Desperation: 0.6 })[this.md[team].mode] || 1;
      limit = Math.max(X.min, limit * (1 - GR().gateWait * S.g));
      const engaged = us.some(a => this.t - a.hitT < 30 || foes.some(e => dist(a, e) <= 16));
      const chained = P.chain.until > this.t;
      if (G.st === 'go') {
        if (engaged) G.until = Math.max(G.until, this.t + ticks(3));
        if (this.t >= G.until) { G.st = 'wait'; G.since = this.t; }
      } else {
        if (G.st === 'idle') { G.st = 'wait'; G.since = this.t; }
        const hold = !engaged && !chained && this.t - G.since < ticks(Math.min(limit, X.initSec * (0.5 + 0.5 * S.g))) && this.initWait(us);
        if (!hold && (gathered || engaged || chained || this.t - G.since > ticks(limit) || (S.win === 'open' && !rearm && gu.length < 2))) G.st = 'go', G.until = this.t + ticks(gathered || chained ? X.go : X.goHit);
      }
      P.engage = G.st === 'go' && (S.win === 'open' || chained) && !rearm;
    },

    follows(u) { if (!(this.t < (u.callT || 0))) { u.callT = this.t + ticks(GR().callSec); u.callOk = Math.random() < (u.obey != null ? u.obey : 1); } return u.callOk; },
    gateHold(u) {
      const G = this.tp[u.team].gate; if (G.st !== 'wait' || !this.follows(u)) return false;
      if (this.t - u.hitT < 30) return false;
      if (this.persBias(u).fight >= 0.3) return false;                      // 공격 성향이 강한 선수는 합류를 기다리지 않고 먼저 건다
      if (u.goal && (u.goal.type === 'deposit' || (u.goal.type === 'guard' && u.goal.e))) return false;
      if (this.coreSlots(u) >= 2) return false;
      const us = this.teamUnits(u.team); if (us.length < 2) return false;
      const oth = us.filter(a => a !== u), cx = oth.reduce((s, a) => s + a.x, 0) / oth.length, cy = oth.reduce((s, a) => s + a.y, 0) / oth.length, d = Math.hypot(cx - u.x, cy - u.y);
      u.actT = this.t;
      if (d > 6) this.stepNav(u, cx, cy, Math.min(this.eff(u, 'spd'), d - 4));
      return true;
    },
    podPull(u, enemies, allies) {
      const P = this.tp[u.team].pod; if (!P || P.until <= this.t || P.id === u.id || (u.goal && u.goal.type === 'pod') || !this.follows(u)) return false;
      if (this.t - u.hitT < 30) return false;
      const threats = enemies.filter(e => e.team < 2 && !e.struct && !this.hidden(e) && dist(u, e) <= 40);
      if (!threats.length || threats.some(e => dist(u, e) <= 14)) return false;
      const p = this.safePoint(u, allies, threats); if (!p) return false;
      u.actT = this.t; if (dist(u, p) > 1.5) this.stepNav(u, p.x, p.y, this.eff(u, 'spd'));
      return true;
    },
    onUlt(u) {
      const X = A().chain, S = this.sit[u.team];
      this.tp[u.team].chain = { until: this.t + ticks(X.base + X.t * half(S.t) + X.u * half(u.sn.u)), by: u.id };
    },
    roamTarget(u, enemies, aggro) {
      const X = A().role, P = this.tp[u.team];
      if (P.gate.st === 'wait') return null;
      let k = X.roam + X.roamP * half(u.sn.p);
      if (P.chain.until > this.t) k = Math.max(k, this.cur[u.team] && this.cur[u.team].lead >= 2 ? X.roam : X.chainRoam);
      const lim = aggro * k + 6; let best = null, bd = 1e9;
      for (const e of enemies) { if (e.team > 1 || e.struct || this.hidden(e)) continue; const d = dist(u, e); if (d <= lim && d < bd) { bd = d; best = e; } }
      return best;
    },
    flankPoint(u, t, want) {
      if (!(u.tac.entry === 'flank' || u.f.role === 'assassin') || t.struct || t.team > 1) return null;
      const d = dist(u, t); if (d < want + 14) { u.flank = null; return null; }
      const X = A().role; let fk = u.flank;
      if (!fk || fk.e !== t || this.t > fk.until) {
        const ax = this.axis[u.team], px = -ax.fy, py = ax.fx, off = X.flank0 + X.flankP * half(u.sn.p); let best = null, bs = 1e9;
        for (const sg of [1, -1]) {
          const p = this.pushOut(t.x + px * sg * off + ax.fx * 5, t.y + py * sg * off + ax.fy * 5);
          if (this.inObs(p.x, p.y, 2)) continue;
          const sc = dist(u, p) + Math.hypot(p.x - t.x, p.y - t.y) + (this.clearLine(u.x, u.y, p.x, p.y) ? 0 : 20);
          if (sc < bs) { bs = sc; best = { x: p.x, y: p.y }; }
        }
        fk = u.flank = best ? { e: t, x: best.x, y: best.y, until: this.t + ticks(2.5) } : null;
      }
      if (!fk || dist(u, fk) < 5) return null;
      return fk;
    },

    retreatSgn(S) { if (S.engage) return clamp((((CONFIG.tactics.axes.engage[S.engage] || {}).risk || 1) - 1) / 0.2, -1, 1); return S.retreat === 'careful' ? 1 : S.retreat === 'brave' ? -1 : 0; },
    riskK(S) { const Dg = CONFIG.battle.map.core.danger; if (S.engage) return (CONFIG.tactics.axes.engage[S.engage] || {}).risk || 1; return S.retreat === 'brave' ? Dg.brave : S.retreat === 'careful' ? Dg.careful : 1; },

    stratNow(team) {
      const S = this.strat[team], P = this.tp[team], TP = CONFIG.tactics, bossUp = this.units.some(b => b.team === 2 && b.alive);
      if (!P.tempo) this.teamPlan(team);
      const T = P.tempo, lead = this.score[team] - this.score[1 - team];
      let st = S.stance, lv = S.stanceL, dep = S.deposit, zn = S.zone, amb = false, ruled = false;
      const dn = this.ordNow(team);
      if (this.sudden) { st = 'slay'; lv = 6; ruled = true; }
      else if (dn === 'kill') { st = 'slay'; lv = 7; ruled = true; }
      else if (dn === 'boss') { st = 'boss'; lv = 7; ruled = true; }
      else if (dn === 'pushN' || dn === 'pushS') { zn = dn === 'pushN' ? 'top' : 'bottom'; st = 'balanced'; lv = 5; }
      else if (dn === 'defend') { st = 'defend'; lv = 6; dep = 'early'; zn = 'home'; ruled = true; }
      else if (dn === 'retreat') { st = 'defend'; lv = 7; dep = 'early'; ruled = true; }
      else if (dn === 'group') { st = 'balanced'; lv = 5; ruled = true; }                       // 뭉쳐 싸우기: 단독 교전 억제
      else if (dn === 'hold') { st = 'collect'; lv = 5; dep = 'early'; ruled = true; }             // 안전 수집: 수집은 계속, 빠른 제출 + 무리한 교전 억제
      const adj = [], kf = ruled ? 1 : lerp(GR().fol[0], GR().fol[1], this.sit[team].g);
      if (dn === 'hold' || dn === 'group') adj.push('group');
      if (!ruled) {
        if (T.bank) { adj.push('bank'); dep = 'early'; }
        else if (T.gamble) { const car = this.foesOf(team).some(e => carried(e) >= A().chase.minVal); adj.push('gamble', bossUp ? 'gambleBoss' : car ? 'gambleCarry' : 'gambleCore'); dep = 'early'; amb = !bossUp && car; }
        else if (T.sdGuard) adj.push('sdGuard');
        else if (T.catchUp) { adj.push('catchUp'); dep = 'early'; }
        else if (T.push < -0.15) adj.push('idle');
        const me = this.units.filter(e => e.team === team && e.alive && !e.struct), fo = this.units.filter(e => e.team === 1 - team && e.alive && !e.struct);
        if (fo.length - me.length >= TP.p.outnumGap) adj.push('outnum');
        if (me.filter(e => e.hp < e.maxHp * TP.p.lowHpThr).length >= TP.p.lowHpN) adj.push('lowHp');
      }
      const k = (0.35 + 0.65 * lv / TP.maxLevel) * kf, base = TP.stances[st] || TP.stances.balanced, W = {};
      for (const key of ['post', 'kill', 'boss', 'pod', 'core', 'aggro']) W[key] = key === 'aggro' ? base[key] * k : 1 + (base[key] - 1) * k;
      const fx = (o, f) => { for (const key in o) if (key in W) { if (key === 'aggro') W[key] += o[key] * f; else W[key] *= 1 + (o[key] - 1) * f; } };
      if (!ruled) { const AX = TP.axes; [AX.engage[S.engage], AX.zone[zn], AX.boss[S.boss]].forEach(o => o && fx(o, kf)); }
      adj.forEach(id => fx(TP.adj[id], 1));
      for (const key in TP.adj.limit) if (key in W) W[key] = clamp(W[key], TP.adj.limit[key][0], TP.adj.limit[key][1]);
      W.aggro += T.push * A().time.aggroPush;
      const MM = this.md[team]; if (MM && 'boss' in W) { if (MM.goal === 'BossPlay') W.boss *= 1.35; else if (MM.mode === 'Protect') W.boss *= 0.7; }
      if ('core' in W && lead > 0 && !this.sudden) W.core *= 1 + 0.18 * clamp(lead / 4, 0, 1);                // 앞서 있어도 코어 수집은 멈추지 않는다
      const sd = base.d || {};
      return { st, lv, W, lead, bossUp, dep, zone: zn, ambush: amb, dn, campOwn: sd.campOwn || 1, campFoe: sd.campFoe || 1 };
    },

    aggro(u) {
      const T = u.tac, TP = CONFIG.tactics.p, X = A(), cur = this.cur[u.team]; let a = this.cfg.aggro + (cur ? cur.W.aggro : 0);
      if (T.mission === 'hunt') a += TP.mHuntAggro * T.missionL;
      if (u.goal && u.goal.type === 'hunt') a += 8;
      if (u.role.front && !u.role.backline) a += X.role.front * (0.6 + 0.4 * half(u.sn.t));
      const Sit = this.sit[u.team]; if (Sit) a += X.aggroEdge * Sit.edge * (Sit.edge > 0 ? this.edgeGate(u) : 1);
      if (this.md) a += MD[this.perceive(u)].aggro + 7 * this.persBias(u).fight;
      const v = this.coreValue(u); if (v >= 2) a = Math.min(a, Math.max(u.role.range * 1.15, X.carry.aggroCap + 4 * (3 - Math.min(3, v))));
      if (u.cr === 'escort' && u.crT && u.crT.alive) a = Math.min(a, u.role.range * 1.15 + 8 + 8 * clamp(this.persBias(u).fight, 0, 1));
      return Math.max(a, u.role.range * 1.15);
    },

    ultPolicy(u, foesNear, allies) {
      const T = u.tac, S = this.strat[u.team], TP = CONFIG.tactics.p; let mode = T.ult, L = T.ultL, ok = true, strict = true, now = false;
      if (!mode && this.styleOf(u).ult) mode = this.styleOf(u).ult;
      if (mode === 'burst') { if (L >= 3) strict = false; }
      else if (mode === 'open') { ok = foesNear.some(e => e.team < 2); strict = false; now = true; }
      else if (mode === 'finish') ok = foesNear.some(e => e.team < 2 && e.hp < e.maxHp * A().intent.ultFinHp);
      else if (mode === 'clutch') ok = allies.some(a => a.hp < a.maxHp * (TP.clutchHp0 + TP.clutchHpStep * L));
      else if (mode === 'save') {
        const boss = this.units.some(b => b.team >= 2 && b.alive && dist(u, b) <= (b.team === 2 ? 26 : 16));
        ok = boss || foesNear.filter(e => e.team < 2).length >= 2 || allies.some(a => a.hp < a.maxHp * 0.4);
      }
      let chain = false;
      const ch = this.tp[u.team].chain;
      if (ch.until > this.t && ch.by !== u.id && mode !== 'clutch' && foesNear.some(e => e.team < 2)) {
        chain = true;
        if (mode === 'save') ok = true; else if (mode !== 'burst') strict = false;
      }
      if (this.t < (u.standT || 0)) { ok = true; strict = false; now = true; }               // 도망칠 수 없어 맞서는 중: 궁극기를 아끼지 않는다
      const win = this.sit[u.team].win;
      if ((mode == null || mode === 'normal') && (win === 'open' || (u.sn.u > 0.4 && foesNear.filter(e => e.team < 2).length >= 2))) strict = false;
      return { ok, strict, chain, now };
    },

    /* ---------- 시야 밖 적 기억 ---------- */
    ghostsOf(u, near, vis) {                              // 위협도 = 마지막 위치와 (그 적이 움직였을 수 있는 거리)로 계산. 판단력·등급은 기억 유지 시간만 좌우
      const G = A().ghost, N = u.sn, mem = (this.seen || (this.seen = [{}, {}]))[u.team], seen = new Set(near.map(e => e.id)), list = [];
      for (const e of near) mem[e.id] = { x: e.x, y: e.y, t: this.t };
      const q = 0.6 * half(N.j) + 0.4 * gOf(u), span = ticks(G.sec * (G.q0 + (1 - G.q0) * q)); let p = 0;
      for (const id in mem) {
        if (seen.has(id)) continue;
        const m = mem[id], age = this.t - m.t, e = this.units.find(x => x.id === id);
        if (!e || !e.alive || e.team === u.team || age > ticks(G.sec)) { delete mem[id]; continue; }      // 공용 기억이라 지우는 기준은 능력치와 무관
        const d = Math.hypot(u.x - m.x, u.y - m.y), closing = this.eff(e, 'spd') * age * G.drift;
        let w = clamp(1 - Math.max(0, d - closing - vis) / G.reach, 0, 1) * clamp(1 - age / span, 0, 1);
        if (d < vis && !this.hidden(e)) w *= G.stale + (1 - G.stale) * (d / vis);        // 마지막 위치가 시야 안인데 안 보이면 떠났을 가능성이 큼
        if (w < 0.03) continue;
        const pw = this.power(e); list.push({ e, x: m.x, y: m.y, w, pw }); p += pw * w * G.mul;
      }
      return { list, p };
    },
    sense(u, enemies, allies) {
      const X = A().sense, K = CONFIG.battle.map.core, N = u.sn, m = u.mind || (u.mind = { bias: 0, at: 0 }), Gr = GR(), g = gOf(u);
      if (this.t >= m.at) { m.at = this.t + ticks(X.refresh * (1 - X.refreshR * half(N.r))); m.bias = (Math.random() * 2 - 1) * X.noise * (1 - half(N.j)) * lerp(Gr.noise[0], Gr.noise[1], g); }
      const vis = Math.max(22, X.vis + X.visJ * Math.max(0, N.j) + Gr.vis * (g - 0.67)), mr = Math.max(16, X.mate + X.mateT * N.t + Gr.mate * (g - 0.67));
      const foes = enemies.filter(e => e.team < 2 && !e.struct && !this.hidden(e));
      const near = foes.filter(e => dist(u, e) <= vis), gh = this.ghostsOf(u, near, vis);
      const mates = allies.filter(a => a !== u && !this.gone(a));
      let mp = this.power(u); const mateIn = [];
      for (const a of mates) {
        const d = dist(u, a);
        if (d <= mr) { mp += this.power(a); mateIn.push(a); }
        else if (d <= mr * 1.6) mp += this.power(a) * clamp(1 - (d - mr) / (mr * 0.6), 0.2, 1) * 0.6;
      }
      let fp = 0; for (const e of near) fp += this.power(e);
      const ratio = fp ? (fp + gh.p) / mp * (1 + m.bias) : 0;                // 보이는 적이 있을 때만 '근처에 있을 법한 나머지'를 더해 견적
      const reachers = enemies.filter(e => !e.struct && dist(u, e) <= (e.role.range || 6) + 4);
      const dps = Math.max(this.recentDps(u, X.dpsSec), reachers.length * X.assume * u.maxHp);
      const n = u.carry.length, val = this.coreValue(u);
      let z = null, dd = 1e9, key = 1e9, foesZ = 0;
      if (n) for (const q of this.map.zones) {
        if (!q.deposit || q.base === u.team || q.dead || q.locked || (u.bail && u.bail.zid === q.id && this.t < u.bail.retryAt)) continue;
        const d = Math.hypot(u.x - q.x, u.y - q.y), th = foes.filter(e => Math.hypot(e.x - q.x, e.y - q.y) <= (q.r || K.deposit.r) + X.zoneR).length + gh.list.reduce((s, g) => s + (Math.hypot(g.x - q.x, g.y - q.y) <= (q.r || K.deposit.r) + X.zoneR ? g.w : 0), 0), k = d + th * X.zoneCost;
        if (k < key) { key = k; z = q; dd = d; foesZ = th; }
      }
      const spd = Math.max(0.05, this.eff(u, 'spd')) * TPS;
      let route = 0;
      if (z) {
        for (const e of foes) { const ds = segDist(e.x, e.y, u.x, u.y, z.x, z.y); if (ds <= X.routeR) route += this.power(e) / mp * (1 - ds / (X.routeR + 6)); }
        for (const g of gh.list) { const ds = segDist(g.x, g.y, u.x, u.y, z.x, z.y); if (ds <= X.routeR) route += g.pw / mp * g.w * (1 - ds / (X.routeR + 6)); }
      }
      return { foes, near, mates, mateIn, mp, fp, ratio, reachers, dps, ttd: dps > 0 ? u.hp / dps : 99, hpR: u.hp / u.maxHp, n, val, z, dd, tDep: z ? dd / spd : 99, foesZ, route, gh: gh.list, ghP: gh.p, nf: near.length ? nearestOf(u, near) : null, hurt: this.t - u.hitT < ticks(1.5) };
    },

    styleOf(u) { return (u.role && u.role.style) || NOSTYLE; },
    foeState(e, g) {
      const X = A().fstate; const c = e.fs;
      if (c && this.t < c.until) return c;
      const sk = (e.f && (e.f.forms ? e.f.forms[e.form] : e.f.skills)) || [], rd = k => !(e.cds && e.cds[k.id] > 0) && e.mp >= (k.cost || 0), er = X.err * (1 - g), fl = v => (Math.random() < er ? !v : v);
      let esc = false, cc = false, heal = false, anti = false;
      for (const k of sk) {
        const tg = this.skillTags(k);
        if (rd(k)) { if (k.move) esc = true; if (tg.includes('control')) cc = true; }
        if (tg.includes('heal')) heal = true;
        if (tg.includes('antiheal')) anti = true;
      }
      return (e.fs = { until: this.t + ticks(lerp(X.refresh[0], X.refresh[1], g)), esc: fl(esc), cc: fl(cc), ult: fl(e.ultCd <= 0), heal, anti });
    },
    engageSkills(a) { return this.skillsOf(a).list.filter(k => { const t = this.skillTags(k); return t.includes('gapclose') || t.includes('control'); }); },
    initWait(us) {
      const ks = us.filter(a => a.alive && this.styleOf(a).engage).map(a => [a, this.engageSkills(a)]).filter(q => q[1].length);
      return ks.length > 0 && ks.every(q => !q[1].some(k => !((q[0].cds[k.id] || 0) > 0) && q[0].mp >= (k.cost || 0)));
    },
    intentRaw(u, c, s) {
      const X = A().intent, Sy = this.styleOf(u), B = X.style[u.role.backline ? 'back' : 'front'], St = { surv: B.surv, peel: B.peel * (Sy.peel ? X.peelBoost : 1), eng: Sy.engage ? 1 : B.eng }, m = u.mind;
      const thr = St.surv * (1 + m.bias * X.hpFuzz);
      if (c.hpR <= thr && c.reachers.length > 0) return 'survive';
      if (!c.n) {
        let best = null, bs = 0;
        for (const a of c.mates) {
          if (!a.alive || dist(u, a) > X.peelR * St.peel) continue;
          const hit = this.t - a.hitT < ticks(X.hitSec) && a.hitBy && a.hitBy.alive, cv = carried(a);
          if (!hit && !cv) continue;
          if (!c.foes.some(e => dist(e, a) <= Math.max(X.threatR, (e.role.range || 6) + 4))) continue;
          const stk = Sy.stick === 'backline' ? a.role.backline : Sy.stick === 'carry' ? cv > 0 : Sy.stick === 'front' ? a.role.front : false;
          const sc = cv * X.carryW + (1 - a.hp / a.maxHp) + (hit ? 0.3 : 0) + (stk ? X.stickW : 0);
          if (sc > bs) { bs = sc; best = a; }
        }
        s.ally = best;
        if (best) return 'peel';
      } else s.ally = null;
      return St.eng && this.tp[u.team].gate.st === 'go' ? 'engage' : 'trade';
    },
    intentOf(u, c) {
      const X = A().intent, g = gOf(u), m = u.mind || (u.mind = { bias: 0, at: 0 });
      const s = m.it || (m.it = { v: 'trade', since: this.t, raw: 'trade', cs: this.t, roll: 1, ally: null, at: -1 });
      if (!u.intentN) u.intentN = { engage: 0, peel: 0, survive: 0, trade: 0 };
      if (s.at === this.t) return s.v;
      s.at = this.t;
      const raw = this.intentRaw(u, c, s), urgent = raw === 'survive' || raw === 'peel';
      if (raw !== s.raw) { s.raw = raw; s.cs = this.t; s.roll = Math.random(); }
      let want = raw;
      if (urgent && s.roll < lerp(X.miss[0], X.miss[1], g) && this.t - s.cs < ticks(X.missSec)) want = this.tp[u.team].gate.st === 'go' ? 'engage' : 'trade';
      const need = ticks(urgent ? lerp(X.lag[0], X.lag[1], g) : X.baseLag), cur = s.v === 'survive' || s.v === 'peel';
      if (want !== s.v && this.t - s.cs >= need && (!cur || this.t - s.since >= ticks(X.hold) || want === 'survive')) { s.v = want; s.since = this.t; u.intentN[want]++; }
      return s.v;
    },

    podFor(u, c) {
      const X = A().surv, reach = Math.max(X.podReach, u.brain.podRun);
      const ps = this.stations(u.team).filter(p => p.readyAt <= this.t + this.sec(u.brain.waitPod ? 12 : 4) && dist(u, p) <= reach && !c.foes.some(e => Math.hypot(e.x - p.x, e.y - p.y) < X.podBlock));
      return ps.length ? ps.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b)) : null;
    },
    kiteOk(u, c) {
      const R = A().retreat;
      return !c.n && c.hpR >= R.kiteHp && c.reachers.length <= 2 && c.mateIn.some(a => a.hp >= a.maxHp * R.kiteAllyHp);
    },
    startFb(u, why, sec) { u.fb = { why, until: this.t + ticks(sec), min: this.t + ticks(0.8) }; return { kind: 'flee' }; },
    fleeStand(u, c) {                                     // 도망(생존확률)과 맞서기(승리확률 + 처치 가치)를 기대값으로 비교. 판단력이 낮을수록 두 추정에 오차가 큼
      const F = A().flee, ch = c.reachers.filter(e => e.team < 2 && !e.struct && !this.hidden(e)).concat(c.near.filter(e => !c.reachers.includes(e) && dist(u, e) <= F.chaseR));
      if (!ch.length) return false;
      const my = Math.max(0.05, this.eff(u, 'spd')); let p = 1;
      for (const e of ch) {
        let q = clamp(F.base + F.spd * (my / Math.max(0.05, this.eff(e, 'spd')) - 1), 0.05, 1);
        if ((e.role.range || 6) >= F.rangedR) q *= F.rangedMul;
        p = Math.min(p, q);
      }
      p *= Math.pow(F.multi, Math.max(0, ch.length - 1));
      if (this.skillsOf(u).list.some(k => (k.move || this.skillTags(k).includes('escape')) && !((u.cds[k.id] || 0) > 0) && u.mp >= (k.cost || 0))) p += F.escBonus;
      if (c.mateIn.some(a => a.hp > a.maxHp * 0.4 && dist(a, u) <= F.allyR)) p += F.allyBonus;
      if (this.podFor(u, c)) p += F.podBonus;
      const pEsc = clamp(p * (1 - F.noise * (u.mind ? u.mind.bias : 0)), 0, 1);
      const pWin = 1 / (1 + Math.pow(Math.max(0.01, c.ratio) / A().carry.pw, 2));
      const K = (F.kill + (c.nf ? carried(c.nf) * F.killCarry : 0)) / (1 + F.carryD * Math.min(c.val, 5));
      return pEsc < pWin * (1 + K);                       // 도망치다 죽을 확률이 이기는 쪽보다 크면 맞선다
    },
    tryFb(u, c, why, sec) {
      if (this.t < (u.standT || 0)) return null;
      if (this.fleeStand(u, c)) { u.standT = this.t + ticks(A().flee.standSec); return null; }
      return this.startFb(u, why, sec);
    },

    survive(u, c) {
      const X = A().surv, K = CONFIG.battle.map.core, N = u.sn, Sit = this.sit[u.team], T = this.tp[u.team].tempo || {}, S = this.strat[u.team], B = u.brain;
      const thr = c.reachers.length > 0 || c.hurt;
      if (u.fb) {
        if (this.t > u.fb.until || (!thr && this.t > u.fb.min) || (u.fb.why === 'hp' && c.hpR > X.hpBack)) { u.fb = null; u.fbCd = this.t + ticks(X.fbCdSec); }
        else if (c.hurt && c.reachers.length && this.t > u.fb.min + ticks(A().flee.turnSec) && this.fleeStand(u, c)) { u.fb = null; u.fbCd = this.t + ticks(X.fbCdSec); u.standT = this.t + ticks(A().flee.standSec); return null; }   // 도망 중 따라잡혀 더는 못 벗어나면 돌아서서 싸운다
        else return { kind: 'flee' };
      }
      if (!c.near.length && !thr) { u.waitSince = 0; return null; }
      const sign = this.retreatSgn(S), doct = sign * S.retreatL / 7, pbS = this.persBias(u);
      const Gr = A().grade, g = gOf(u), nk = c.nf;
      const kill = !!nk && nk.hp < nk.maxHp * Gr.killHp && dist(u, nk) <= u.role.range + 4 && c.reachers.length <= 2 && c.hpR > 0.2 && c.ratio <= Gr.killRatio;
      const coming = c.mates.some(a => a.alive && a.hp > a.maxHp * 0.4 && !c.mateIn.includes(a) && dist(a, u) <= Gr.allyR);
      const aidN = c.mateIn.reduce((q, a) => (this.engagedAlly(a) ? q + this.power(a) * (1 - a.hp / a.maxHp) : q), 0) / Math.max(1e-6, this.power(u)), hold0 = clamp(g * Gr.hold * ((kill ? 1 : 0) + (coming ? Gr.allyW : 0)), 0, 0.45);
      const hold = clamp(hold0 + g * clamp(aidN, 0, 1) * (0.45 - hold0), 0, 0.45);
      let hpThr = clamp((B.retreatHp + doct * X.doctHp + (c.n ? X.hpCarry * Math.min(c.val, 5) : 0)) * (1 - hold) + Gr.earlyHp * (1 - g) - 0.06 * pbS.fight, 0.06, 0.75);
      if (c.reachers.length) hpThr = clamp(lerp(hpThr, this.exitHp(u, c), 0.6 * g + 0.4 * half(N.j)), 0.06, 0.75);       // 판단력·등급이 높을수록 고정 기준 대신 '지금 상황에서 빠져나가는 데 필요한 체력'을 쓴다
      if (c.ratio) hpThr = clamp(hpThr * clamp(c.ratio / A().carry.pw, 0.35, 1.25), 0.06, 0.75);       // 내가 우세하면(적 전력/내 전력이 작으면) 체력만으로 빠지지 않는다
      if (c.hpR < hpThr && thr && !(this.t < (u.fbCd || 0) && c.hpR >= hpThr * 0.9)) {
        if (u.goal && u.goal.type === 'boss' && c.hpR > B.retreatHp * 0.7) return null;
        const pod = this.podFor(u, c);
        if (pod) return { kind: 'pod', pod };
        return this.tryFb(u, c, 'hp', X.fbSec);
      }
      const safe = (1 - hold * 0.6) * (X.ttd + X.ttdP * N.p + (c.n ? X.ttdCarry * Math.min(c.val, 5) : 0) - X.ttdClutch * Math.max(0, Sit.need) * half(N.c) + (T.sdGuard ? X.ttdSd : 0) + doct * X.doct);
      const outnum = c.reachers.filter(e => e.team < 2).length > c.mateIn.filter(a => dist(a, u) <= 20).length + 1;
      const home = dist(u, this.homeDep(u.team)) <= K.caution.holdHome;
      if (thr && c.ttd < safe) {
        const nf = c.nf, win = c.ratio <= X.win * (1 + X.winJ * N.j) && c.hpR > 0.35;
        const fin = nf && nf.hp < nf.maxHp * X.finishHp && dist(u, nf) <= u.role.range + 3 && c.reachers.length <= 1 && c.hpR > 0.25;
        const dire = c.ttd < safe * Gr.dire * ramp(g, Gr.direLo, Gr.direHi);
        if ((win && !dire) || fin || (home && !c.n)) return null;
        if (dire) { const pd = this.podFor(u, c); if (pd) return { kind: 'pod', pod: pd }; }
        if (!dire && this.kiteOk(u, c) && u.role.range >= A().retreat.kiteRange) return { kind: 'kite' };
        return this.tryFb(u, c, 'ttd', X.fbSec * (dire ? 0.8 : 0.5));
      }
      const sk = this.skillsOf(u), allCd = sk.list.every(k => (u.cds[k.id] || 0) > ticks(1.2) || u.mp < k.cost) && u.ultCd > ticks(1.2);
      if (thr && allCd && c.hpR < X.cdHp && (outnum || u.role.backline) && !(u.tac.act === 'rush' && u.tac.actS >= 0.5)) return this.tryFb(u, c, 'cd', X.cdSec);
      if (thr && outnum && c.hpR < hpThr + X.outHp * (1.3 - Gr.outHp * g) && !(this.t < (u.fbCd || 0))) return this.tryFb(u, c, 'hp', X.fbSec);
      if (c.ratio > 0 && this.t >= (u.cautionOff || 0)) {
        let lim = B.ratio * (u.caution > this.t ? 0.85 : 1) * (1 + Gr.ratio * (g - 0.67)) * (1 + 0.3 * pbS.fight) * clamp(1 + X.softNeed * Sit.need + X.softEdge * Sit.edge, X.softLim[0], X.softLim[1]);
        if (c.near.length > c.mateIn.length + 1) lim *= this.retreatSgn(S) < 0 ? 0.8 : K.caution.outMul;
        if (c.near.length >= 2 && c.mateIn.length < 1) lim = Math.min(lim, K.danger.soloLim);
        if (c.ratio > lim) {
          const ne = c.nf;
          if (ne && ne.hp < ne.maxHp * 0.25 && dist(u, ne) <= u.role.range + 4 && c.hpR > 0.3) return null;
          if (!u.waitSince) u.waitSince = this.t;
          if (this.t - u.waitSince > ticks(X.softWait)) { u.waitSince = 0; u.cautionOff = this.t + ticks(X.softOff); return null; }
          u.caution = this.t + ticks(2);
          const safeD = Math.max(18, ...c.near.map(e => e.role.range + 8)) + X.safeP * N.p;
          if (ne && dist(u, ne) < safeD) return home ? null : this.kiteOk(u, c) ? { kind: 'kite' } : { kind: 'flee' };
          return { kind: 'wait' };
        }
      }
      u.waitSince = 0;
      return null;
    },

    decideCarry(u, c) {
      if (!c.n || !c.z) return null;
      const X = A().carry, N = u.sn, Sit = this.sit[u.team], zr = c.z.r || CONFIG.battle.map.core.deposit.r, Gr = A().grade, g = gOf(u), hw = ramp(g, Gr.hiLo, Gr.mustHi), lead = Math.max(0, -Sit.need);
      const foes0 = c.near.filter(e => dist(u, e) <= Math.max(28, (e.role.range || 6) + 8));
      if (!foes0.length && !c.reachers.length) { u.cdec = null; return null; }
      const go = { kind: 'deposit', z: c.z };
      const feas0 = c.tDep <= c.ttd * X.feas || !c.reachers.length, pReach = clamp(c.ttd / Math.max(0.2, c.tDep), 0, 1);
      const feasible = feas0 || (hw > 0 && c.val >= Gr.riskVal && pReach >= Gr.riskP + Gr.riskSlack * (1 - hw)), nearZ = c.dd <= zr + X.nearZone;
      const must = c.n >= X.must - hw || (c.n >= 2 && foes0.length >= X.mustFoes) || c.val >= X.mustVal - hw || (c.val >= 2 && lead * ramp(g, Gr.leadLo, Gr.leadHi) >= Gr.leadNeed), calmW = !c.reachers.length && feasible ? ramp(g, Gr.hiLo, Gr.calmG) : 0;
      const pSafe = clamp(1 - X.routeW * c.route - X.zoneW * c.foesZ, 0.15, 1) * (feas0 ? 1 : clamp(c.ttd / Math.max(0.2, c.tDep), 0.2, 1));
      let Vd = c.val * pSafe * (1 + X.needDep * Math.max(0, Sit.need) + X.leadDep * Math.max(0, -Sit.need) + X.objDep * N.o) * (1 + Gr.dep * (g - 0.67)) / (1 + X.time * c.tDep);
      const tg = foes0.length ? lowestOf(foes0) : null;
      const pWin = 1 / (1 + Math.pow(Math.max(0.01, c.ratio) / X.pw, 2));
      const pKill = tg ? pWin * (0.55 + 0.45 * (1 - tg.hp / tg.maxHp)) : 0;
      const pDie = (1 - pWin) * clamp(X.dieTtd / Math.max(0.5, c.ttd), 0.15, 1);
      let Vf = pKill * (X.kill + (tg ? carried(tg) * X.killCarry : 0)) * (1 + X.gamble * Math.max(0, Sit.need) * half(N.c)) - pDie * (c.val * X.loss + X.death);
      Vf *= nearZ ? X.nearMul : clamp(0.5 + (c.dd - zr - X.nearZone) / (X.nearZone * 4), 0.5, 1);
      if (Sit.need < 0) Vf *= 1 + Sit.need * X.leadFight;
      Vf *= 1 - Gr.leadCut * g * lead;
      Vf *= 1 - calmW;                                    // 안전하게 갈 수 있을 때 판단이 좋을수록 괜한 교전 유혹을 덜 받는다
      const margin = X.margin * (1 - X.marginJ * N.j);
      const pb = this.persBias(u); Vd *= pb.obj; Vf += pb.fight * margin * 1.5;
      if (c.val >= CARRY_MIN) Vf -= margin * 1.4 * (1 - clamp(pb.fight, 0, 0.9));
      const help = c.mateIn.some(a => a.hp > a.maxHp * X.allyHp && (this.engagedAlly(a) || dist(a, u) <= X.allyR * 0.6));
      let d;
      if (must) d = feasible ? go : help ? { kind: 'fight' } : c.mateIn.length ? { kind: 'flee' } : go;
      else if (Vd > Vf + margin) d = go;
      else if (Vf > Vd + margin) d = { kind: 'fight' };
      else d = help ? { kind: 'fight' } : feasible ? go : c.mateIn.length ? { kind: 'flee' } : go;
      const prev = u.cdec;
      if (prev && this.t < prev.until && prev.kind !== d.kind && !must) d = prev.kind === 'deposit' ? go : { kind: prev.kind };
      else u.cdec = { kind: d.kind, until: this.t + ticks(X.hold) };
      return d;
    },

    /* ---------- Layer 5: 코어 소지자 평가기 ----------
       규칙(문턱값) 대신 선택지를 짧게 앞서 굴려 '승리확률' 변화로 비교합니다. 선택지: 제출(구역별) · 아군 경유 제출 · 후퇴/회복팩 · 교전.
       q(등급+판단력)가 높을수록 멀리 보고, 안 보이는 적도 계산하고, 아군을 이용한 경로를 떠올리며, 위험 추정이 정밀합니다. 낮으면 가까운 것만 보고 놓칩니다. */
    evQ(u) { return clamp(0.6 * gOf(u) + 0.4 * half(u.sn.j), 0, 1); },
    evWp(lead, left) { const X = A().ev, sd = this.sudden ? X.sigSd : X.sig0 + X.sigT * Math.max(0, left); return 1 / (1 + Math.exp(-lead / sd)); },
    foeDps(e, u) {                                         // 적 한 명이 나에게 주는 초당 예상 피해 (기본 공격 + 스킬 보정)
      const B = e.f && e.f.basic; if (!B) return 0;
      const raw = this.raw(e, 0, B.atk, B.ap), pen = clamp(this.eff(e, 'pen'), 0, 0.9);
      const arm = B.type === 'true' ? 0 : Math.max(0, this.eff(u, B.type === 'magic' ? 'res' : 'def') * (1 - pen));
      return raw * 100 / (100 + arm) * this.eff(e, 'aspd') * TPS * (1 + A().ev.skillDps);
    },
    evThreats(u, c, q, reach) {                            // 판단 품질에 맞춰 고려할 위협 목록 (보이는 적 + 기억 속의 적)
      const X = A().ev, out = [];
      const push = (e, x, y, w, vis) => { const dps = this.foeDps(e, u); if (dps > 0 && w > 0.03) out.push({ x, y, r: (e.role && e.role.range) || 6, s: Math.max(0.05, this.eff(e, 'spd')) * TPS, dps, w, vis }); };
      for (const e of c.foes) if (dist(u, e) <= reach) push(e, e.x, e.y, 1, true);
      const gq = ramp(q, X.ghostQ, 0.8) * X.ghostW;
      if (gq > 0) for (const g of c.gh) if (Math.hypot(u.x - g.x, u.y - g.y) <= reach + 10) push(g.e, g.x, g.y, Math.min(1, g.w) * gq, false);
      return out;
    },
    evSim(u, pts, stayT, thr, mates, maxT) {               // 내가 경로를 따라 이동(도착 후 stayT초 정지)하는 동안 적이 따라붙으며 주는 예상 피해
      const X = A().ev, dt = X.dt, spd = Math.max(0.05, this.eff(u, 'spd')) * TPS;
      let px = u.x, py = u.y, wi = 0, t = 0, stay = 0, dmg = 0;
      const fs = thr.map(f => ({ x: f.x, y: f.y, r: f.r, s: f.s * (f.vis ? X.pursuit : X.ghostPursuit), dps: f.dps, w: f.w }));
      while (t < maxT) {
        let rem = spd * dt;
        while (rem > 1e-6 && wi < pts.length) {
          const tx = pts[wi].x, ty = pts[wi].y, d = Math.hypot(tx - px, ty - py);
          if (d <= rem) { px = tx; py = ty; rem -= d; wi++; } else { px += (tx - px) / d * rem; py += (ty - py) / d * rem; rem = 0; }
        }
        const moving = wi < pts.length; if (!moving) stay += dt;
        let nA = 0; for (const m of mates) if (Math.hypot(m.x - px, m.y - py) <= X.allyR) nA++;
        const shr = 1 / (1 + X.allyShare * nA);
        for (const f of fs) {
          const dx = px - f.x, dy = py - f.y, d = Math.hypot(dx, dy), rc = f.r * 0.85;
          if (d > rc) { const st = Math.min(d - rc, f.s * dt); f.x += dx / d * st; f.y += dy / d * st; }
          if (Math.hypot(px - f.x, py - f.y) <= f.r + 1.5) dmg += f.dps * dt * f.w * shr;
        }
        t += dt; if (!moving && stay >= stayT) break;
      }
      return { dmg, t };
    },
    carryPlan(u, c) {                                      // 반환: 결정({kind}) 또는 null(위협 없음 → 기존 흐름)
      const X = A().ev, K = CONFIG.battle.map.core, N = u.sn, Sit = this.sit[u.team], q = this.evQ(u);
      const thr = this.evThreats(u, c, q, lerp(X.reachLo, X.reachHi, q));
      if (!thr.length) { u.ev = null; return null; }
      const s = u.ev, sig = thr.length + '|' + c.reachers.length;
      if (s && this.t < s.at && s.sig === sig && !(c.hurt && this.t - s.t0 > ticks(0.25))) return s.d;
      const us = this.teamUnits(u.team), mates = us.filter(a => a !== u && a.hp > a.maxHp * 0.3).map(a => ({ x: a.x, y: a.y, a }));
      const lead = this.score[u.team] - this.score[1 - u.team], left = this.clock().left, val = c.val, n = c.n, hpR = c.hpR;
      const pts = val + (n >= K.deposit.comboAt ? K.deposit.comboBonus : 0), m = u.mind || (u.mind = { bias: 0, at: 0 });
      const H = lerp(X.hLo, X.hHi, q), spd = Math.max(0.05, this.eff(u, 'spd')) * TPS, kk = X.k0 + X.kQ * q;
      const surv = dmg => 1 / (1 + Math.exp(kk * (dmg * (1 + m.bias * 0.5) / Math.max(1, u.hp) - X.surv0)));
      const pGrab = clamp(X.grab0 + X.grabN * c.near.filter(e => dist(u, e) <= 30).length, 0, 0.95);
      const dieV = T => this.evWp(lead - X.deathPts - val * pGrab, left - T);
      const chan = K.deposit.channelSec + (K.deposit.perCoreSec || 0) * (n - 1);
      const opts = [], zones = this.map.zones.filter(z => z.deposit && z.base !== u.team && !z.dead && !z.locked && !(u.bail && u.bail.zid === z.id && this.t < u.bail.retryAt));
      const dep = (key, d, pts_, T0) => {                  // 제출 선택지: pts_ 경유지 목록 → 마지막이 제출 지점
        const last = pts_[pts_.length - 1];
        let len = 0, px = u.x, py = u.y; for (const p of pts_) { len += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; }
        const Tfull = len / spd + chan, r = this.evSim(u, pts_, chan, thr, mates, Math.min(Tfull, H) + 1e-3), p = surv(r.dmg);
        const gm = d.z && d.z.base != null ? this.goalMul(d.z, this.cur[u.team] || { zone: 'center', dep: 'normal' }, this.strat[u.team]) : 1;
          opts.push({ key, d, pS: p, ev: p * this.evWp(lead + pts * this.depMul(d.z, u.team) * gm, left - Tfull) + (1 - p) * dieV(r.t) });
      };
      for (const z of zones) {
        const zr = (z.r || K.deposit.r) * 0.8, dd = Math.hypot(u.x - z.x, u.y - z.y), k = dd > zr ? (dd - zr) / dd : 0;
        dep('dep:' + z.id, { kind: 'deposit', z }, [{ x: u.x + (z.x - u.x) * k, y: u.y + (z.y - u.y) * k }]);
      }
      if (q >= X.viaQ && opts.length && mates.length) {    // 아군 쪽으로 돌아서 제출: 좋은 판단은 '같이 가는' 경로를 떠올린다
        const bd = opts.reduce((a, b) => (a.ev >= b.ev ? a : b)), z = bd.d.z;
        let bm = null, bs = 1e9;
        for (const a of mates) { const dv = Math.hypot(a.x - u.x, a.y - u.y) + Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(u.x - z.x, u.y - z.y); if (dv < bs && dv <= X.viaMax) { bs = dv; bm = a; } }
        if (bm && bs > 6) {
          const zr = (z.r || K.deposit.r) * 0.8, dd = Math.hypot(bm.x - z.x, bm.y - z.y), k = dd > zr ? (dd - zr) / dd : 0;
          dep('via:' + z.id, { kind: 'route', via: { x: bm.x, y: bm.y }, z }, [{ x: bm.x, y: bm.y }, { x: bm.x + (z.x - bm.x) * k, y: bm.y + (z.y - bm.y) * k }]);
        }
      }
      const sp = this.safePoint(u, us, c.near);            // 후퇴 / 회복팩 / 아군 합류
      if (sp) {
        const len = Math.hypot(sp.x - u.x, sp.y - u.y), r = this.evSim(u, [{ x: sp.x, y: sp.y }], Math.max(0, H - len / spd), thr, mates, H), p = surv(r.dmg);
        const pod = sp.pod ? this.stations(u.team).find(o => o.x === sp.x && o.y === sp.y) : null;
        opts.push({ key: pod ? 'pod' : 'ret', d: pod ? { kind: 'pod', pod } : { kind: 'flee' }, pS: p, ev: p * (this.evWp(lead + val * X.hold, left - H * 0.5) + (pod ? X.podV * (1 - hpR) : 0)) + (1 - p) * dieV(H * 0.5) });
      }
      if (c.near.length) {                                 // 교전: 이길 확률(전력비) × (처치 가치 + 코어 유지) / 질 확률 × 죽음. 뒤질수록 클러치가 낮은 선수는 승산을 과대평가
        const pw = 1 / (1 + Math.pow(Math.max(0.01, c.ratio) / A().carry.pw, 2)), desp = Math.max(0, Sit.need) * (1 - (0.5 + 0.5 * N.c)), pW = clamp(pw + X.panic * desp * (1 - pw), 0, 1);
        const kill = X.kill + (c.nf ? carried(c.nf) * X.killCarry : 0);
        opts.push({ key: 'fight', d: { kind: 'fight' }, pS: pW, ev: pW * this.evWp(lead + kill + val * X.hold, left - X.fightSec) + (1 - pW) * dieV(X.fightSec) });
      }
      if (!opts.length) { u.ev = null; return null; }
      for (const o of opts) o.ev += this.goalEv(u, o.key);
      opts.sort((a, b) => b.ev - a.ev);
      let pick = opts[0]; const prev = s && opts.find(o => o.key === s.key), margin = lerp(X.swLo, X.swHi, q);
      if (prev && pick !== prev && pick.ev - prev.ev < margin) pick = prev;       // 한 번 정한 계획은 뚜렷하게 더 좋은 대안이 있을 때만 바꾼다
      if (pick.d.kind === 'fight') u.standT = this.t + ticks(A().flee.standSec);   // 맞서기로 했으면 궁극기를 아끼지 않는다
      u.ev = { key: pick.key, d: pick.d, sig, t0: this.t, at: this.t + ticks(lerp(X.evalSec[0], X.evalSec[1], clamp(0.5 * half(N.r) + 0.5 * q, 0, 1))), q, opts: opts.map(o => ({ k: o.key, ev: Math.round(o.ev * 1000) / 1000, p: Math.round(o.pS * 100) / 100 })) };
      return pick.d;
    },
    goalAdj(u, tg) {                                       // 팀 목표 → 개인 목표 점수 보너스 (battle.assign 에서 호출)
      const M = this.md && this.md[u.team], X = A().goalW; if (!M || !X) return 0;
      const own = this.coreValue(u), carrier = own >= CARRY_MIN, ty = tg.type, g = M.goal; let a = 0;
      if (g === 'SecureDeposit') { if (carrier) { if (ty === 'deposit') a += X.secDep; else if (ty === 'core' || ty === 'camp') a -= X.secCore; else if (ty === 'hunt') a -= X.secHunt; } }
      else if (g === 'FarmCores') { if (ty === 'core' || ty === 'camp') a += X.farm; }
      else if (g === 'HuntCarrier') { if (ty === 'hunt' && !carrier) a += X.hunt * (carried(tg.e) > 0 ? 1 : 0.4); }
      else if (g === 'ForceFight') { if (ty === 'hunt' && !carrier) a += X.force; }
      else if (g === 'BossPlay') { if ((ty === 'boss' || ty === 'stage') && !carrier) a += X.boss; }
      else if (g === 'Stall') { if (ty === 'hunt') a -= X.stallHunt; else if (ty === 'deposit' || ty === 'guard' || ty === 'join') a += X.stall; }
      return a * (X.f0 + X.fq * this.evQ(u));
    },
    goalEv(u, key) {                                       // 평가기용: 팀 목표가 제출/교전 선택지에 얹는 작은 보정
      const M = this.md && this.md[u.team], X = A().goalW; if (!M || !X) return 0;
      const w = X.f0 + X.fq * this.evQ(u), dep = key.startsWith('dep:') || key.startsWith('via:');
      if (M.goal === 'SecureDeposit') return (dep ? X.evDep : key === 'fight' ? -X.evFight : 0) * w;
      if (M.goal === 'HuntCarrier' || M.goal === 'ForceFight') return key === 'fight' ? X.evFight * w : 0;
      return 0;
    },
    depNeed(u, need, foeU, known, urg, Sn, slots) {         // 선수별 제출 기준: 안전하면 콤보까지 욕심, 위험하면 일찍 제출 (품질이 높을수록 이 판단을 함)
      const X = A().depT, K = CONFIG.battle.map.core; if (!X) return need;
      const q = this.evQ(u);
      if (foeU) return q >= X.riskQ ? Math.max(1, need - 1) : need;
      if (q >= X.comboQ && urg <= 1 && need < K.deposit.comboAt && slots >= need && slots < K.deposit.comboAt && u.hp >= u.maxHp * X.comboHp && Sn.need <= X.comboNeed
        && known.some(k => dist(u, k) <= X.knownR)) return K.deposit.comboAt;
      return need;
    },
    carryDisc(u, c) {                                      // 코어를 든 채 위협이 있으면 욕심 부려 줍거나 교전 중 코어를 챙기러 가지 않는다 (제출/후퇴 판단은 평가기)
      const X = A().ev; if (!X || !X.on || !c.n || c.val < X.grabVal) return false;
      return c.near.length > 0 || c.ghP > X.grabGhost;
    },
    grabOk(u, c) {                                         // 위협이 없어도 제출 방향에서 크게 벗어나는 코어는 줍지 않는다
      const X = A().ev; if (!X || !X.on || !c.n || c.val < X.grabVal || !c.z) return true;
      const K = CONFIG.battle.map.core, slots = this.coreSlots(u); let best = null, bd = K.grabR;
      for (const k of this.cores) { if (!k.known[u.team] || k.lockUntil > this.t || slots + k.slots > K.carryCap) continue; const d = dist(u, k); if (d < bd) { bd = d; best = k; } }
      if (!best) return true;
      return bd + Math.hypot(best.x - c.z.x, best.y - c.z.y) - c.dd <= X.detour + X.detourV * best.value;
    },

    decide(u, c) {
      const bz = this.bankPlan(u), d = this.decideRaw(u, c);
      if (d && (d.kind === 'deposit' || d.kind === 'route')) { this.bankSet(u, d.z); return d; }
      return !d && bz ? { kind: 'deposit', z: bz } : d;
    },
    decideRaw(u, c) {
      if (c.n && A().ev && A().ev.on) { const e = this.carryPlan(u, c); if (e) { u.fb = null; return e; } }       // 코어 소지자: 평가기가 판단 (위협이 없으면 null → 기존 흐름)
      const s = this.survive(u, c);
      if (s) {
        if ((s.kind === 'flee' || s.kind === 'wait') && c.n && c.z && c.tDep <= c.ttd * A().carry.feas) return { kind: 'deposit', z: c.z };
        return s;
      }
      return this.decideCarry(u, c);
    },

    runDecision(u, d, c, enemies, allies) {
      if (d.kind === 'fight') return false;
      if (d.kind === 'pod') { u.goal = { type: 'pod', pod: d.pod }; u.target = null; u.chase = null; this.objective(u, enemies); return true; }
      if (d.kind === 'route') {                           // 아군 쪽을 거쳐 제출: 경유지에 닿으면 제출로 전환
        if (dist(u, d.via) > 6) { u.actT = this.t; u.target = null; u.chase = null; this.stepNav(u, d.via.x, d.via.y, this.eff(u, 'spd')); return true; }
        d = { kind: 'deposit', z: d.z };
      }
      if (d.kind === 'deposit') { u.goal = { type: 'deposit', z: d.z, since: u.goal && u.goal.type === 'deposit' ? u.goal.since : this.t }; u.target = null; u.chase = null; this.objective(u, enemies); return true; }
      if (d.kind === 'flee') {
        const th = c.near.filter(e => dist(u, e) <= Math.max(26, (e.role.range || 6) + 10));
        u.actT = this.t; u.target = u.target && u.target.alive ? u.target : (th.length ? nearestOf(u, th) : null);
        this.retreatMove(u, allies, th.length ? th : c.near); return true;
      }
      if (d.kind === 'kite') {
        const nf = c.nf; if (!nf) return false;
        const dd = dist(u, nf), R = u.role; u.actT = this.t;
        if (R.range >= 10) {
          if (dd < R.range * A().retreat.kiteClose) { u.target = nf; this.retreatMove(u, allies, c.near); return true; }
          return false;
        }
        const m = c.mateIn.filter(q => q.hp > q.maxHp * 0.5);
        if (m.length && dd > R.range + 2) {
          const cx = m.reduce((s, q) => s + q.x, 0) / m.length, cy = m.reduce((s, q) => s + q.y, 0) / m.length;
          if (Math.hypot(cx - u.x, cy - u.y) > 8) { this.stepNav(u, cx, cy, this.eff(u, 'spd')); return true; }
        }
        return false;
      }
      if (d.kind === 'wait') {
        u.actT = this.t;
        const g = u.goal, pt = g && g.type === 'deposit' ? g.z : g && g.type === 'core' ? g.c : null;
        if (pt && !enemies.some(e => e.team < 2 && dist(e, pt) < (pt.r || 0) + 12)) { this.objective(u, enemies); return true; }
        const sp = this.safePoint(u, this.teamUnits(u.team), c.near);      // 갈 곳이 없으면 아군·안전한 쪽으로 자리를 잡는다
        if (sp && dist(u, sp) > 3) { this.stepNav(u, sp.x, sp.y, this.eff(u, 'spd')); return true; }
        return false;
      }
      return false;
    },

    channelRisk(u, c) {
      const K = CONFIG.battle.map.core, B = A().chan, N = u.sn, Sit = this.sit[u.team], T = this.tp[u.team].tempo || {};
      if ((u.bailN || 0) >= B.max || (!this.sudden && (this.cfg.maxTicks - this.t) / TPS <= B.lastSec)) return null;
      const inReach = c.reachers.filter(e => e.team < 2);
      if (!c.reachers.length && c.dps <= 0) return null;
      const rem = (1 - u.depProg) * (K.deposit.channelSec + (K.deposit.perCoreSec || 0) * (c.n - 1)), lam = this.recentHits(u, B.win) / B.win;
      const stuck = lam > 0 && Math.exp(-lam * rem) < B.minChance && c.hpR < B.earlyHp;
      const margin = clamp(B.margin * (1 - B.marginP * N.p + B.marginC * Math.max(0, Sit.need) * N.c) * (T.sdGuard ? B.sdMul : 1), 0.3, 1.3);
      if (rem <= c.ttd * margin && !stuck) return null;
      if (c.hpR <= B.panicHp) return 'panic';
      if (!c.mates.some(a => a.hp > a.maxHp * 0.4 && dist(u, a) <= B.allyR)) return null;
      const h = u.hitBy && u.hitBy.alive && !this.hidden(u.hitBy) && this.t - u.hurtT < ticks(1.5) ? u.hitBy : null;
      if (h && dist(u, h) <= u.role.range && h.hp < h.maxHp * 0.3 && inReach.length <= 1) return null;
      if (inReach.length <= 1 && h && this.power(h) <= this.power(u) * B.counterPow) return null;
      if (c.ratio < B.allyRatio) return null;
      return stuck && rem <= c.ttd * margin ? 'stuck' : inReach.length > 1 ? 'outnum' : 'die';
    },
    depAbort(u, why) {
      const B = A().chan, n = (u.bailN || 0) + 1;
      u.bailN = n; u.bail = { zid: u.depAt, why, fleeUntil: this.t + ticks(B.fleeSec), minAt: this.t + ticks(B.minWaitSec), retryAt: this.t + ticks(B.waitSec + (n - 1) * 2) };
      u.depProg = 0; u.depAt = ''; u.goal = null; u.target = null; u.chase = null;
    },
    bailStep(u, enemies, allies) {
      const b = u.bail; if (!b) return false;
      const B = A().chan;
      if (!u.carry.length || this.t >= b.retryAt) { u.bail = null; return false; }
      const z = this.map.zones.find(q => q.id === b.zid), foes = enemies.filter(e => e.team < 2 && !e.struct && !this.hidden(e));
      if (this.t >= b.minAt && z && !foes.some(e => dist(e, z) <= (z.r || 12) + B.clearR)) { u.bail = null; return false; }
      const near = foes.filter(e => dist(u, e) <= B.safeD);
      if (this.t < b.fleeUntil && near.length) { this.retreatMove(u, allies, near); u.actT = this.t; return true; }
      return false;                                        // 적이 곁에 없으면 서서 기다리지 않는다 (막힌 지점만 빼고 다른 행동)
    },

    huntEV(u, e) {
      const H = GR().hunt, g = gOf(u);
      let fp = this.power(e), mp = this.power(u);
      for (const o of this.units) {
        if (!o.alive || o.struct || o === u || o === e || o.team === 2) continue;
        if (o.team === u.team) { if (dist(o, e) <= H.mateR) mp += this.power(o); }
        else if (!this.hidden(o) && dist(o, e) <= H.foeR) fp += this.power(o);
      }
      const r = Math.max(0.05, mp / Math.max(0.05, fp)) * (1 + (Math.random() - 0.5) * H.noise * (1 - g) * (1 - 0.4 * half(u.sn.j)));
      const p = 1 / (1 + Math.exp(-H.k * Math.log(r)));
      const read = clamp((g - 0.2) / 0.6, 0, 1);
      const esc = this.foeState(e, g).esc;
      const gain = clamp(2 * p, 0, H.gainCap) * (esc ? 1 - H.escCut * read : 1);
      const cost = (H.deathBase + this.coreValue(u) * H.carryW) * lerp(H.careLo, H.careHi, g);
      return { p, gain, loss: (1 - p) * cost * H.costW };
    },
    foesOf(team) { return this.units.filter(e => e.team === 1 - team && e.alive && !e.struct && !this.hidden(e) && !this.gone(e) && this.knows(team, e)); },

    bossValue(team, boss, us, enemyUnits, W, SB, BL, dn) {
      const AB = A().boss, T = this.tp[team].tempo || {}, Sb = this.sit[team];
      const nearFoes = enemyUnits.filter(e => Math.hypot(e.x - boss.x, e.y - boss.y) <= 24).length, mineNear = us.filter(a => Math.hypot(a.x - boss.x, a.y - boss.y) <= 24).length;
      const hpR = boss.hp / boss.maxHp, hitting = nearFoes > 0 && hpR < 0.92;
      const pitFp = enemyUnits.filter(e => Math.hypot(e.x - boss.x, e.y - boss.y) <= 30).reduce((q, e) => q + this.power(e), 0), myP = us.reduce((q, a) => q + this.power(a), 0);
      const K = CONFIG.battle.map.core.boss;
      let v = (boss.bossDef.kind === 'late' ? K.valueLate : K.valueFirst) * W.boss, cap = 3, stage = 0;
      if (SB === 'steal') { v *= hitting && hpR < AB.stealHp ? 2.2 : 0.1; stage = 1.5; }
      else {
        if (SB === 'contest') { cap = dn === 'boss' ? 3 : clamp(Math.ceil(BL / 2.5), 1, 3); }
        if (T.bank && T.threat) { v *= AB.threatMul; stage = Math.max(stage, 1.2); }
        else if (T.bank) { v *= hitting && hpR < AB.bankHp ? AB.bankSteal : SB === 'contest' ? AB.bankContest : AB.bankMul; stage = Math.max(stage, 1.2); cap = Math.min(cap, 2); }
        else if (T.gamble) {
          if (pitFp > myP * AB.avoid) { v *= 0.5; stage = Math.max(stage, 1.5); } else { v *= AB.gambleMul; cap = 3; }
          if (hitting && hpR < AB.stealHp) { v *= 1.4; stage = Math.max(stage, 1.2); }
        }
        else {
          if (hitting && hpR < AB.stealHp) { v *= 1.4; stage = Math.max(stage, 1.2); }
          if (nearFoes >= 2 && mineNear < 2) v *= 0.75;
          if (pitFp > myP * AB.avoid && SB !== 'contest') { v *= 0.5; stage = Math.max(stage, 1.5); }
        }
      }
      if (SB === 'yield' && !(hitting && hpR < AB.stealHp) && !T.gamble) { v *= CONFIG.tactics.p.yieldMul; cap = Math.min(cap, CONFIG.tactics.p.yieldCap); }
      if (Sb.j > 0.2 && hitting) v *= 1.2;
      return { v, cap, stage, hitting, hpR };
    },

    act(u) {
      const cfg = this.cfg;
      if (u.team === 2) { this.bossAct(u); return; }
      if (u.team === 3) { this.mobAct(u); return; }
      if (u.struct) return;
      if (this.stunned(u) || this.gone(u)) return;
      const enemies = this.foes(u).filter(e => this.knows(u.team, e)), allies = this.friends(u);      // 시야에 있는(또는 방금 본) 상대만
      const fear = u.st.find(s => s.fear);
      if (fear) { const src = fear.src && fear.src.alive ? fear.src : (enemies.length ? nearestOf(u, enemies) : null); if (src) this.flee(u, src); return; }
      if (this.dodgeStep(u, enemies)) return;
      if (this.t < u.regroupUntil && this.t - u.hitT > 20 && this.regroupStep(u)) return;
      const c = this.sense(u, enemies, allies);
      this.intentOf(u, c);
      if (c.n && u.depProg > 0 && u.depAt) { const why = this.channelRisk(u, c); if (why) this.depAbort(u, why); }
      if (this.bailStep(u, enemies, allies)) return;
      if (c.n && u.depProg > 0 && u.depAt) {
        u.actT = this.t; u.cd = Math.min(u.cd + this.eff(u, 'aspd'), 1.5);
        const h = u.hitBy;
        if (h && h.alive && !this.hidden(h) && this.t - u.hurtT < ticks(1.2) && dist(u, h) <= u.role.range) {
          for (const k of this.skillsOf(u).list) if (!k.move && this.trySkill(u, k, 'skill', [h], allies, false, true)) return;
          if (u.cd >= 1 && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; this.attack(u, h); }
        }
        return;
      }
      u.cd = Math.min(u.cd + this.eff(u, 'aspd'), 1.5);
      if (u.st.some(s => s.channel)) { u.actT = this.t; return; }
      if (this.t - u.actT > 36) { u.forceGo = this.t + 50; u.actT = this.t; }
      const dec = this.decide(u, c), lock = !!dec && (dec.kind === 'deposit' || dec.kind === 'flee' || dec.kind === 'route');
      const sk = this.skillsOf(u), ult = sk.ult, aggro = this.aggro(u), reach = Math.max(aggro, 34);
      const foesNear = enemies.filter(e => !e.struct && dist(u, e) <= (e.team >= 2 ? 24 : reach));

      for (const k of [...sk.list, ult]) if (u.rc[k.id] && this.tryRecast(u, k, k === ult ? 'ult' : 'skill', enemies, allies, true)) return;

      if (foesNear.length || allies.some(a => a.hp < a.maxHp * 0.6)) {
        if (!this.manual[u.team] && u.ultCd <= 0 && !(this.orderOf(u) && this.orderOf(u).id === 'ultHold') && !(dec && dec.kind === 'deposit' && !c.reachers.length)) {
          const up = this.ultPolicy(u, foesNear, allies);
          if (up.ok && this.trySkill(u, ult, 'ult', foesNear, allies, up.strict, !(up.chain || up.now))) return;
        }
        for (const k of sk.list) { if (lock && k.move) continue; if (this.trySkill(u, k, 'skill', foesNear, allies, false, true)) return; }
      }
      if (dec && this.runDecision(u, dec, c, enemies, allies)) return;
      if (this.podPull(u, enemies, allies)) return;
      if (this.groupUp(u, c)) return;
      if (!(dec && dec.kind === 'fight')) {
        if (!(u.cr === 'escort' && u.crT && u.crT.alive) && this.grabOk(u, c) && this.grabNear(u, enemies)) return;
        if (!this.carryDisc(u, c) && this.dgStep(u, enemies, allies, aggro)) return;
      }

      const P = this.tp[u.team], CX = A().chase, N = u.sn;
      const near = enemies.filter(e => dist(u, e) <= (e.team >= 2 ? 15 : e.struct ? 14 : aggro)), hb = u.hitBy;
      if (hb && hb.alive && !this.hidden(hb) && this.knows(u.team, hb) && this.t - u.hitT < 60 && dist(u, hb) <= aggro + 20 && !near.includes(hb)) near.push(hb);
      const tg = u.target;
      if (tg && tg.alive && !this.hidden(tg) && this.knows(u.team, tg) && dist(u, tg) <= (tg.team >= 2 ? 20 : tg.struct ? 18 : aggro + 12) && !near.includes(tg)) near.push(tg);
      const huntLock = !!(P.chase && P.chase.ids.includes(u.id) && P.chase.e.alive && !this.hidden(P.chase.e) && this.knows(u.team, P.chase.e));
      if (huntLock && !near.includes(P.chase.e) && dist(u, P.chase.e) <= aggro + CX.reach) near.push(P.chase.e);
      const fcE = P.focus && P.focus.e.alive && !this.hidden(P.focus.e) && this.knows(u.team, P.focus.e) ? P.focus.e : null;
      if (fcE && !near.includes(fcE) && !(u.carry && u.carry.length) && allies.some(a => a !== u && dist(a, fcE) <= 24) && dist(u, fcE) <= aggro + 14 + 2 * (3 + 2 * half(N.t))) near.push(fcE);
      if (fcE !== u.focusSeen) { u.focusSeen = fcE; if (fcE) u.retarget = 0; }
      if (u.ignore && u.ignore.until > this.t) for (let i = near.length - 1; i >= 0; i--) if (near[i] === u.ignore.e && dist(u, near[i]) > u.role.range + 2) near.splice(i, 1);
      if (near.length && u.brain.podRun && this.podRun(u, near, enemies)) return;
      if (u.cr === 'escort' && u.crT && u.crT.alive && this.coreValue(u.crT) >= CARRY_MIN) {     // 호위: 캐리어에게서 먼 적은 쫓지 않는다
        const k = u.crT, pbE = this.persBias(u), lv = 14 + 8 * clamp(pbE.fight, 0, 1) - 4 * half(u.sn.t);
        for (let i = near.length - 1; i >= 0; i--) { const e = near[i]; if (e.team < 2 && !e.struct && dist(e, k) > lv + (e.role.range || 6) * 0.5 && !(u.hitBy === e && this.t - u.hitT < 30)) near.splice(i, 1); }
        if (!near.length && dist(u, k) > 16 && this.t - u.hitT > 30) { u.goal = { type: 'escort', a: k, since: this.t }; u.target = null; u.chase = null; this.objective(u, enemies); return; }
      }
      const he = this.helpTarget(u, enemies, allies, aggro);
      if (he && !near.includes(he.e) && (!near.length || he.v > this.stayValue(u, near, c))) { near.push(he.e); if (near.length > 1) { u.target = he.e; u.retarget = Math.round(cfg.retargetTicks * u.brain.retargetMul); } }
      if (!near.length) { const rt = this.roamTarget(u, enemies, aggro); if (rt) near.push(rt); }
      if (!near.length) { u.target = null; this.objective(u, enemies); return; }

      if (!u.target || !u.target.alive || this.hidden(u.target) || !near.includes(u.target) || --u.retarget <= 0) {
        u.target = this.pick(u, near, allies);
        const T = u.tac; u.retarget = Math.round(cfg.retargetTicks * u.brain.retargetMul * (T.fight === 'solo' ? 1 + CONFIG.tactics.p.soloStick * T.fightS : T.fight === 'coop' ? 1 - 0.5 * T.fightS : 1));
      }
      const t = u.target; if (!t) return;
      const d = dist(u, t);
      if (Math.abs(t.x - u.x) > 0.5) u.facing = t.x > u.x ? 1 : -1;
      if (t.team < 2 && !t.struct && d > u.role.range + 1.5 && !(u.hitBy === t && this.t - u.hitT < 40)) {
        const ch = (u.chase && u.chase.e === t) ? u.chase : (u.chase = { e: t, t0: this.t, dBest: d, x0: u.x, y0: u.y });
        if (d < ch.dBest - 0.4) { ch.dBest = d; ch.t0 = this.t; ch.x0 = u.x; ch.y0 = u.y; }
        const lockT = huntLock && P.chase.e === t, worth = clamp(1 / (1 + Math.pow(c.ratio / A().carry.pw, 2)) * clamp(1.3 - t.hp / t.maxHp + 0.3 * carried(t), 0, 1.6) / (1 + c.val), 0, 1);      // 추격 가치 = 잡을 확률 × 잡았을 때 가치(적 체력이 낮고 코어를 들수록↑) ÷ 내 코어 부담
        const chaseMul = lockT ? CX.stick : lerp(0.1, 1.2, worth), leashMul = chaseMul, ignoreSec = 3.5 + 1.5 * (1 - worth);
        if (!this.duel && (this.t - ch.t0 > ticks(u.brain.chaseT * chaseMul) || Math.hypot(u.x - ch.x0, u.y - ch.y0) > u.brain.leash * leashMul)) {      // 2대2 투기장은 추격 포기 없음
          u.ignore = { e: t, until: this.t + ticks(ignoreSec) }; u.chase = null; u.target = null; this.objective(u, enemies); return;
        }
      } else u.chase = null;
      if (u.cd >= 1 && d <= u.role.range && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, t); }
      else if (t.team < 2 && !t.struct && d > u.role.range + 6 && this.gateHold(u)) return;
      else {
        const bx = u.x, by = u.y;
        this.move(u, t, d, enemies, allies);
        /* 벽·몬스터·아군에 끼어 제자리인데 노리던 목표엔 못 닿을 때: 사거리 안에 있는 다른 적을 기본 공격 (고르는 기준은 기존 pick 그대로) */
        if (u.x === bx && u.y === by && u.cd >= 1 && !u.st.some(s => s.disarm)) {
          const inR = near.filter(e => e !== t && e.alive && !this.hidden(e) && this.knows(u.team, e) && dist(u, e) <= u.role.range), t2 = inR.length > 1 ? this.pick(u, inR, allies) : inR[0];
          if (t2) { if (Math.abs(t2.x - u.x) > 0.5) u.facing = t2.x > u.x ? 1 : -1; u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, t2); }
        }
      }
    },

    /* 아군 지원: 이길 확률 × 아군 위급도(+든 코어) × 도착 전에 아군이 버틸 비율 × 팀 상황(뒤처짐)을 내 위험·내가 든 코어와 비교 */
    helpTarget(u, enemies, allies, aggro) {
      const T = u.tac, TP = CONFIG.tactics.p, hpR = u.hp / u.maxHp, bias = u.mind ? u.mind.bias : 0, pw = A().carry.pw, K = A().carry.killCarry;
      const spd = Math.max(0.5, this.eff(u, 'spd') * TPS), need = Math.max(0, (this.sit[u.team] || {}).need || 0), cv = this.coreValue(u);
      const tac = T.fight === 'solo' ? 1 - T.fightS : T.fight === 'support' || T.entry === 'support' ? 1 + T.fightS : 1;
      let best = null, bv = 0;
      for (const a of allies) {
        if (a === u || !a.alive || this.gone(a)) continue;
        const h = a.hitBy && a.hitBy.alive && !this.hidden(a.hitBy) && this.t - a.hitT < TP.assistWindow ? a.hitBy : null;
        const k = a.target && a.target.alive && !this.hidden(a.target) && dist(a, a.target) <= a.role.range + 6 ? a.target : null, e = h || k;
        if (!e || e.team > 1 || e.struct) continue;
        const fp = enemies.reduce((s, x) => (x.team < 2 && !x.struct && !this.hidden(x) && dist(x, e) <= 18 ? s + this.power(x) : s), 0);
        const mine = allies.reduce((s, x) => (x !== u && x.alive && dist(x, e) <= 18 ? s + this.power(x) * x.hp / x.maxHp : s), this.power(u) * hpR);
        const pWin = 1 / (1 + Math.pow(fp / Math.max(1e-6, mine) * (1 + bias) / pw, 2));
        const tT = Math.max(0, dist(u, e) - u.role.range) / spd, ttd = a.hp / Math.max(1e-3, this.recentDps(a, A().sense.dpsSec)), f = 1 / (1 + tT / ttd);
        const urg = 1 - a.hp / a.maxHp + (h ? 0.3 : 0) + K * carried(a);
        const v = (pWin * (0.5 + urg) * (1 + need) - (1 - pWin) * (1.5 - hpR)) * f * tac / (1 + cv);
        if (v > bv) { bv = v; best = { e, v }; }
      }
      return best;
    },
    /* 지금 싸우는 상대를 계속 상대하는 가치 (아군 지원과 같은 단위) */
    stayValue(u, near, c) {
      const nf = c.nf || near[0], pWin = 1 / (1 + Math.pow(c.ratio / A().carry.pw, 2));
      return pWin * (0.5 + (nf ? 1 - nf.hp / nf.maxHp + A().carry.killCarry * carried(nf) : 0)) - (1 - pWin) * (1.5 - u.hp / u.maxHp);
    },
    /* 지원 대상: 방금 맞은 아군, 또는 팀 평균보다 체력이 눈에 띄게 낮은 아군 */
    assistTarget(u, allies) {
      const live = allies.filter(a => a.alive), avg = live.reduce((s, a) => s + a.hp / a.maxHp, 0) / Math.max(1, live.length);
      const list = allies.filter(a => a !== u && a.alive && ((this.t - a.hitT < CONFIG.tactics.p.assistWindow && a.hitBy && a.hitBy.alive) || a.hp < a.maxHp * avg * 0.9));
      return list.length ? lowestOf(list) : null;
    },
    /* 빠지는 동안 받을 피해 비율: 위협 dps × 사거리 밖으로 벗어나는 시간(거리 ÷ 내 속도) ÷ 최대체력. 판단 오차(mind.bias)만큼 과소/과대 추정 */
    exitHp(u, c) {
      const spd = Math.max(0.5, this.eff(u, 'spd') * TPS), gap = Math.max(...c.reachers.map(e => (e.role.range || 6) + 4 - dist(u, e)), 1);
      return c.dps * (gap / spd) * (1 - (u.mind ? u.mind.bias : 0)) / u.maxHp;
    },
    /* 위험 구역 회피: 알아채는 시점 = 남은 경고시간 × (1−관찰력[반응·등급]), 탈출 후보 방향 수 = 위치선정, 선택은 위험도+교전 간격으로 비교 */
    dodgeStep(u, enemies) {
      const seen = u.hzSeen || (u.hzSeen = new Map()), hz = this.zones.filter(z => z.until > this.t && z.r && z.kind !== 'barrier' && z.team !== u.team && (z.kind === 'warn' || z.onTick) && dist(u, z) < z.r + 1.5);
      for (const z of seen.keys()) if (!hz.includes(z)) seen.delete(z);
      const q = 0.5 * (half(u.sn.r) + gOf(u)), live = [];
      for (const z of hz) { if (!seen.has(z)) seen.set(z, this.t + (z.until - this.t) * (1 - q) * 0.8); if (this.t >= seen.get(z)) live.push(z); }
      if (!live.length || u.depProg > 0 || u.st.some(s => s.channel)) return false;
      const foes = enemies.filter(e => !e.struct && !this.hidden(e)), tg = u.target && u.target.alive ? u.target : foes.length ? nearestOf(u, foes) : null, want = u.role.range * 0.9;
      const risk = (x, y) => live.reduce((a, z) => a + Math.max(0, z.r + 1 - Math.hypot(x - z.x, y - z.y)), 0);
      const cost = (x, y) => risk(x, y) + (tg ? 0.15 * Math.abs(Math.hypot(x - tg.x, y - tg.y) - want) : 0);
      const step = Math.max(2, ...live.map(z => z.r - dist(u, z) + 1.5)), n = 6 + Math.round(6 * half(u.sn.p));
      let best = null, bc = cost(u.x, u.y);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, p = this.pushOut(u.x + Math.cos(a) * step, u.y + Math.sin(a) * step), c = cost(p.x, p.y); if (c < bc) { bc = c; best = p; } }
      if (!best) return false;
      u.actT = this.t; this.stepNav(u, best.x, best.y, step); return true;
    }
  });
})();


/* ================================================================== */
/* ▼▼ ai-duel */
/* ================================================================== */
/* ai-duel.js — 2대2 데스매치 전용 전투 AI 레이어 (v5: 캐릭터 구성을 이해하는 전투 AI)
   기존 전투 AI(ai.js)는 그대로 두고, Battle 이 duel(2대2 투기장) 모드일 때만 아래 판단으로 덮어씁니다.
   3대3 리그 전투에는 영향이 없습니다. (CONFIG.duelAI.on = false 로 끄면 예전 AI 로 돌아갑니다)

   ▶ 기본 원리(v2~): 유닛마다 매 순간 '지금 상태 그대로' 몇 가지 선택지(맞서 싸움 / 카이팅 / 빠졌다 복귀)를 짧게 미리 돌려 보고 가장 나은 쪽을 고릅니다.
        고정 체력 임계값 없음. 예측 값은 전부 실시간 상태(체력·위치·속도·사거리·공격속도·방어/저항·스킬 쿨/마나·남은 시간).

   ▶ v5 추가: '캐릭터 구성(kit)' 이해
      ① 스킬 구성 파악: 엔진의 skillTags(돌진/제어/치유/보호/마무리…)·useOf(처형 체력·스택 조건)·sk.cd·sk.stack 을 읽어 캐릭터마다 프로필을 만든다
      ② 실전 학습: 전투 중 실제로 들어간 스킬 피해(deal)와 시전 횟수·시전 거리(exec)를 모아, 처음엔 기본 추정치로 시작해 스킬 1회 피해·사거리를 점점 실제 값으로 바꾼다
      ③ 예측 시뮬레이션이 스킬을 직접 쓴다: 쿨이 돌아오면 사거리 안에서 시전, 제어기는 기절 효과, 돌진기는 거리를 좁힘, 처형기는 체력 조건, 스택기는 스택이 찰 시간 반영
      ④ 타겟 선정 통합(dRank): 처치 가능 · 사거리 안(근접은 붙은 적 우선) · 제어 상태 · 스택 상성 · 파트너를 때린 적 · 서포터/제어기 우선 처리 · 쫓아도 못 잡는 적 포기 · 상황이 바뀌면 즉시 갈아타기(평소엔 유지)
         평타·스킬 대상·카이팅/후퇴 사격이 모두 이 순위를 쓴다
      ⑤ 후퇴·카이팅 중에도 사거리 안 적이 있으면 반격(근접 포함) / 일반 공격 스킬은 쿨이 돌아오면 바로 사용(스택·처형 조건이 있는 스킬은 조건이 찰 때)
   ▶ v6 (ai.js 확인 후): ① act() 는 스킬을 이동 판단보다 먼저 시도하므로 카이팅/후퇴 중 스킬 양보 코드를 제거 ② pick 은 retargetTicks 마다만 불리므로 decide 에서 0.25초마다 순위를 다시 보고 대상을 갱신
        ③ 근접이 사거리 밖에서 멈추지 않도록 멈추는 거리를 사거리의 90% 이하로 제한
   ▶ v7: ① 후퇴 모델 — 후보는 '적 사거리 밖으로 완전히 벗어나고(도망치다 따라잡히지 않고) 다시 들어갈 수단(돌진기 준비 · 파트너 교전 · 적 스킬 쿨 소진)이 있을 때'만 만든다.
            복귀 시각은 교전에 기여하는 스킬(피해·제어·돌진)의 쿨만 쓰고, 후퇴 중 수단이 생기면 도착을 기다리지 않고 바로 복귀한다(복귀 직후엔 잠시 재후퇴 금지)
        ② 예측 현실화 — 예측 속 적/아군도 카이팅·후퇴(체력 바닥)·타겟 갈아타기를 하고, 돌진기는 성공률(dashHit)만큼만 붙고 피해도 깎는다
        ③ 타겟 전환 — 쫓아도 못 붙으면 더 빨리·더 확실히 포기하고, 파트너를 때리는 적을 더 우선한다
        ④ 2인 공동 계획 — 두 파이터의 타겟을 함께 정한다(앞을 묶는 쪽 + 후열을 치는 쪽 / 한 명을 같이 잡을 수 있을 때만 집중)
        ⑤ 순수 모드(CONFIG.duelAI.pure) — 폼·멘탈 보정 없는 중립 두뇌(whiff 등 고정) · 생존 의도에 따른 스킬 보류 끄기 · 암살자 우회 끄기 · 판단 노이즈 끄기
        ⑥ 디버그(CONFIG.duelAI.debug = true): 근접 유닛의 계획/타겟/후퇴 상태를 0.5초마다 콘솔에 출력
   ▶ v8: 부활제에서도 상황 판단 후퇴 + 아군 부활 대기 (고정 임계값 없음)
        ① 부활제(dr)일 때도 후퇴 후보를 연다. 싸우기/카이팅/후퇴는 여전히 dSim 점수로만 고른다
        ② 파트너가 죽어 부활 대기 중이면 부활 지점·안전 지점으로의 '대기 후퇴' 후보를 넣고, 예측에 아군 복귀 시점을 반영해 점수를 비교한다
        ③ 1대2(혼자)일 때 후퇴 복귀 수단으로 '아군 부활'을 인정하고, dRank 도 파트너 없이도 동작
        ④ 복귀 판단(dReturn)에 아군 부활 임박/복귀를 포함 — 체력% 고정이 아니라 전황·쿨·인원으로만 유동 판단
   ▶ v9: 킬 점수제(부활제)에 맞춘 판단 — 점수·남은 시간·킬 속도에서 '킬 한 번의 가치'를 계산해 모든 선택을 그 가치로 비교한다 (고정 임계값 없음)
        ① dMatch: 킬 속도(관측 + 지금 전력으로 본 잠재치)로 남은 시간의 승리확률을 구하고, 내 킬/적 킬의 한계 가치(vK/vD)를 낸다 — 앞서면 죽음이 더 비싸고(조심), 뒤지면 킬이 더 비싸다(공격)
        ② 예측 시뮬레이션이 부활을 포함한다: 죽은 유닛은 부활 시각에 보호막과 함께 돌아오고, 킬/데스를 세며, 아직 대기 중이면 남은 대기시간만큼의 손실(생산 손실)을 반영한다
        ③ 후보 점수 = vK × 낸 킬 − vD × 당한 킬 ± 체력 진행도 ± 부활 대기 손실. 앞선 상태에서 vD > vK 이면 끝까지 버티는(시간 끌기) 후퇴 후보도 연다
        ④ 선수 능력치(랭크전 rule.pro): 판단 품질 q(등급+판단력)가 낮을수록 점수·시간 읽기가 무뎌지고(가치 평균으로 수렴) 판단에 오차가 끼며, 클러치가 낮으면 뒤질 때 조급해지고,
           반응속도는 재판단 주기, 교전능력은 처치 우선도, 팀워크는 파트너 연계 가중을 바꾼다. 순수 모드(pure)에서는 모두 중립(q=1)이다
        ⑤ 궁극기: 남은 시간이 궁극기 쿨보다 짧으면 아끼지 않는다
   ▶ 한계: 패시브·치유·보호막 수치와 군중제어 지속시간은 코드에서 읽을 수 없어 예측에 직접 넣지 않았습니다(제어기는 기절 0.9초로 가정). 실제 시전 타이밍은 엔진(ai.js)이 결정합니다. */

CONFIG.duelAI = {
  on: true,
  pure: true,                                   // 순수 모드: 예측 판단만으로 움직이게 (성향·노이즈·우회·의도 보류 제거)
  debug: false,                                 // true 면 근접 유닛의 판단 상태를 콘솔에 출력
  dashHit: 0.75,                                // 예측 속 돌진기 성공률(거리를 좁히는 정도·피해에 곱함)
  retreat: { margin: 2, chaseSpd: 1.15, partnerHp: 0.25, spent: 1.0, hold: 1.5, minTime: 0.5 },   // margin 안전 여유 · chaseSpd 이 배율보다 빠른 적이 있으면 도망 금지 · spent 적 스킬이 이 초 이상 쿨이면 '소진' · hold 복귀 직후 재후퇴 금지(초) · minTime 후퇴 최소 유지(초)
  foeSim: { kiteHp: 0.4, fleeHp: 0.22, switchT: 2.0 },      // 예측 속 적: 원거리 카이팅 최소 체력 · 도망 체력 · 이 초 넘게 못 붙는 대상은 갈아탐
  chase: { win: 0.4, closing: 0.35, ban: 2.5, banMul: 0.12 },   // 추격 포기: 관측 창(초) · 접근 속도 비율 · 포기 유지(초) · 포기한 적 순위 배율
  partnerHit: [1.3, 1.5],                       // 파트너를 때리는 적 순위 배율 [일반, 제어/보호 보유]
  joint: { on: true, pull: 1.25, role: 0.15, focus: 0.2, overkill: 0.1 },     // 2인 공동 계획: 배정 대상 순위 배율 · 앞/뒤 분담 보너스 · 같이 잡기 보너스 · 과잉 집중 감점
  /* v8: 아군 부활 대기 — 고정 시간/체력 임계 없이, 부활까지 남은 시간과 인원 차로 후보만 만들고 최종은 dSim 점수로 고름 */
  waitAlly: { on: true, lookSec: 6, pad: 0.8 },  // on 대기 후보 사용 · lookSec 이 초 안에 부활하면 후보에 넣음 · pad 부활 직후 합류 여유(초)
  adapt: { on: true }                           // v9: 부활제에서 점수·시간·킬 가치 기반 판단 (false 면 v8 판단)
};

(() => {
  const TPS_ = () => 1000 / CONFIG.battle.tickMs, DT = 0.25, MAXRET = 4, STUN = 0.9, hyp = Math.hypot;
  const P = Battle.prototype, on = b => b.duel && CONFIG.duelAI.on;
  const wrap = (name, fn) => { const orig = P[name]; P[name] = function (...a) { return on(this) ? fn.call(this, orig, ...a) : orig.apply(this, a); }; };
  const sp = () => CONFIG.mind.ev.skillDps;
  const CA = () => CONFIG.duelAI, DASH = () => (CA().dashHit != null ? CA().dashHit : 1), FS = () => CA().foeSim, PURE = b => !!CA().pure && !(b && b.rule && b.rule.pro);          // 랭크전(rule.pro)은 선수 성향·컨디션을 그대로 반영
  const ccd = e => e.st.some(x => x.stun || x.root || x.cc || x.knock);
  const half = x => (x + 1) / 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ABL = b => !PURE(b), rtm = u => (u.brain && u.brain.retargetMul) || 1;
  const erf = x => { const g = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return g * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  const Phi = x => 0.5 * (1 + erf(x / Math.SQRT2));

  /* ---------- 실전 관측: 스킬이 실제로 낸 피해 · 시전 거리 (예측 값을 실제 값으로 바꿔 나가는 데 씀) ---------- */
  wrap('deal', function (orig, src, t, o) {
    const r = orig.call(this, src, t, o);
    try { if (o && !o.basic && src && src.team < 2 && !src.struct && t && t.team !== src.team && r && r.dealt > 0) src._skD = (src._skD || 0) + r.dealt; } catch (e) { /* 관측 실패는 무시 */ }
    return r;
  });
  wrap('exec', function (orig, u, sk, pl, ...rest) {
    try { const t = pl && pl.t; if (u && u.team < 2 && !u.struct && t && t.team !== u.team && t.x != null) { const d = hyp(u.x - t.x, u.y - t.y); u._cR = u._cR == null ? d : u._cR * 0.7 + d * 0.3; } } catch (e) { /* 무시 */ }
    return orig.call(this, u, sk, pl, ...rest);
  });

  /* ---------- 캐릭터 구성 프로필 ---------- */
  P.dKit = function (u) {
    if (u._dk && u._dk.form === u.form) return u._dk;
    const k = this.skillsOf(u), list = k.list.concat(k.ult ? [k.ult] : []), tg = new Set(), stackSk = [];
    list.forEach(s => { this.skillTags(s).forEach(x => tg.add(x)); if (s.stack) stackSk.push(s); });
    return (u._dk = { form: u.form, melee: (u.role.range || 6) < 10, tags: tg, ctrl: tg.has('control'), gap: tg.has('gapclose'), heal: tg.has('heal'), peel: tg.has('peel'), fin: tg.has('finisher'), stackSk });
  };

  /* ---------- 실시간 스냅샷 (한 틱에 한 번만 계산해 유닛들이 공유) ---------- */
  P.dSnaps = function () {
    if (this._sn && this._sn.t === this.t) return this._sn;
    const list = this.units.filter(x => x.team < 2 && !x.struct && x.alive && !this.gone(x)).map(x => this.dSnap(x)), by = new Map(list.map(x => [x.id, x]));
    const maxSum = [0, 1].map(k => this.units.filter(x => x.team === k && !x.struct).reduce((a, x) => a + x.maxHp, 0));
    for (const s of list) {                                            // 2차: 스킬 1회 피해(배수)·사거리를 실전 관측으로 보정
      const foes = list.filter(x => x.team !== s.team);
      let bh = 0; foes.forEach(f => { bh += this.dHit(s.u, f.u); }); s.bh = Math.max(1, foes.length ? bh / foes.length : 1);
      const casts = (s.u.skN || 0) + (s.u.ultN || 0), prior = s.cdS.map((c, i) => s.noD[i] ? 0 : sp() * s.rate * c / s.n), pos = prior.filter(x => x > 0);
      const pAvg = pos.length ? pos.reduce((a, b) => a + b, 0) / pos.length : 0;
      let f = 1; if (casts > 0 && pAvg > 0) { const obs = (s.u._skD || 0) / casts / s.bh, K0 = 2, bl = (pAvg * K0 + obs * casts) / (K0 + casts); f = Math.min(6, Math.max(0.15, bl / pAvg)); }
      s.mul = prior.map(x => x * f);                                   // 스킬 1회 피해 = 평타 몇 대분인가
      s.skDps = s.mul.reduce((a, m, i) => a + m / s.cdS[i], 0);        // 스킬이 평균적으로 더하는 화력(평타 대수/초)
      const cr = s.u._cR != null ? Math.max(s.range, s.u._cR * 1.25) : s.range + 3;
      s.sR = s.gap.map(g => g ? Math.max(cr, s.range + 7) : cr);       // 스킬 사거리(관측 또는 추정), 돌진기는 더 멀리서도 시전
      const ref = (s.u.target && s.u.target.alive && s.u.target.team !== s.team ? s.u.target : null) || (foes.length ? foes.reduce((a, b) => hyp(s.x - a.x, s.y - a.y) <= hyp(s.x - b.x, s.y - b.y) ? a : b).u : null);
      if (ref) { const k = this.skillsOf(s.u), arr = k.list.concat(k.ult ? [k.ult] : []); arr.forEach((sk, i) => { if (sk.stack && isFinite(s.rt[i])) s.rt[i] = Math.max(s.rt[i], (1 - this.stackOf(sk, s.u, ref)) * sk.stack.min / s.rate); }); }      // 스택기는 스택이 찰 시간 뒤부터
    }
    return (this._sn = { t: this.t, list, by, maxSum });
  };
  P.dSnap = function (u) {
    const k = this.skillsOf(u), list = k.list.concat(k.ult ? [k.ult] : []), TP = TPS_(), rt = [], cdS = [], noD = [], ctl = [], gap = [], ex = [];
    list.forEach(s => {
      const isU = s === k.ult, U = this.useOf(s) || {}, tg = this.skillTags(s), kind = s.sfx || 'nuke';
      rt.push(!isU && u.mp < (s.cost || 0) ? Infinity : Math.max(0, isU ? u.ultCd : (u.cds[s.id] || 0)) / TP);          // 다시 쓸 수 있기까지(초). 마나 부족이면 예측 구간 안에서는 못 씀
      cdS.push(Math.max(1, s.cd || (isU ? 60 : 8)));
      noD.push(tg.includes('heal') || kind === 'shield' || kind === 'buff' || (tg.includes('escape') && !tg.includes('gapclose')));        // 피해를 주지 않는 스킬
      ctl.push(tg.includes('control')); gap.push(tg.includes('gapclose')); ex.push(U.exec != null ? U.exec : null);
    });
    return { u, id: u.id, team: u.team, hp: u.hp, maxHp: u.maxHp, x: u.x, y: u.y, spd: Math.max(0.05, this.eff(u, 'spd')) * TP, range: u.role.range || 6, rate: Math.max(0.05, this.eff(u, 'aspd') * TP), cd: u.cd || 0, rt, cdS, noD, ctl, gap, ex, stun: ccd(u) ? 0.6 : 0, n: Math.max(1, list.length), kit: this.dKit(u), mul: list.map(() => 0), skDps: 0, sR: list.map(() => (u.role.range || 6) + 3), bh: 1 };
  };
  P.dHit = function (a, e) {                                          // a 의 기본 공격 1회가 e 에게 주는 피해
    const B = a.f && a.f.basic; if (!B) return 0;
    const raw = this.raw(a, 0, B.atk, B.ap), pen = Math.min(0.9, Math.max(0, this.eff(a, 'pen')));
    const arm = B.type === 'true' ? 0 : Math.max(0, this.eff(e, B.type === 'magic' ? 'res' : 'def') * (1 - pen));
    return raw * 100 / (100 + arm);
  };

  /* 카이팅 이동 방향: 적에게서 멀어지되, 벽까지 여유가 적이 한 번 공격하는 사이 닿는 거리(reach)보다 모자라면 그만큼 중앙 쪽 접선으로 돌아 나온다 */
  P.dAway = function (x, y, ex, ey, reach) {
    const A = this.cfg.arena; let ax = x - ex, ay = y - ey; const n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n;
    const R = this.ringR() - 1, px = x - A.w / 2, py = y - A.h / 2, bq = px * ax + py * ay, room = -bq + Math.sqrt(Math.max(0, bq * bq - (px * px + py * py - R * R)));          // 가는 방향으로 원형 경계까지 남은 거리
    if (room < reach) { const tx = -ay, ty = ax, sg = ((A.w / 2 - x) * tx + (A.h / 2 - y) * ty) >= 0 ? 1 : -1, k = 1 - room / Math.max(1e-6, reach); ax = ax * (1 - k) + tx * sg * k; ay = ay * (1 - k) + ty * sg * k; }
    return { x: ax, y: ay };
  };

  /* ---------- 예측 시뮬레이션 (스킬 포함) ---------- */
  P.dSim = function (snaps, pid, plan, T, maxSum, maxSteps, extra) {
    const A = this.cfg.arena, rz = extra ? this.dr : null, mk = s => ({ ...s, rt: s.rt.slice(), dth: (s.u && s.u.deaths) || 0, kd: 0, inv: 0, back: s.back != null ? s.back : null });
    const U = snaps.map(mk).concat((extra || []).map(mk)), me = U.find(x => x.id === pid), tm = me.team, K = [0, 0];
    const dh = (a, e) => this.dHit(a.u, e.u);
    let t = 0, steps = 0, t1 = null;
    for (; t < T && steps < maxSteps; t += DT, steps++) {
      if (rz) for (const a of U) if (a.hp <= 0 && a.back != null && t >= a.back) { a.hp = a.maxHp; a.x = a.sx; a.y = a.sy; a.inv = t + rz.protect; a.back = null; a.stun = 0; a.cd = 0; }          // 부활: 보호막과 함께 복귀
      const L = [U.filter(x => x.hp > 0 && x.team === 0), U.filter(x => x.hp > 0 && x.team === 1)];
      if (!L[0].length || !L[1].length) { if (rz && U.some(x => x.hp <= 0 && x.back != null)) continue; break; }
      const TG = [L[0].filter(e => !(e.inv > t)), L[1].filter(e => !(e.inv > t))];                    // 맞출 수 있는 유닛(부활 보호 중이면 제외)
      const focus = [0, 1].map(k => {                                  // 팀 집중 대상 = (남은 체력 / 우리 팀 화력[평타+스킬])이 가장 작은 적
        let best = null, bt = Infinity;
        for (const e of TG[1 - k]) { let dps = 0; for (const a of L[k]) dps += dh(a, e) * (a.rate + a.skDps); const q = e.hp / Math.max(1e-6, dps); if (q < bt) { bt = q; best = e; } }
        return best;
      });
      const dmg = new Map();
      for (const a of U) {
        if (a.hp <= 0 || a.stun > t) continue;                         // 기절 중이면 행동 못 함
        a.cd = Math.min(1.5, a.cd + a.rate * DT);
        let tg = focus[a.team]; const foes = TG[1 - a.team]; if (!foes.length || !tg) continue; let near = null, nd = Infinity;
        for (const e of foes) { const q = hyp(e.x - a.x, e.y - a.y); if (q < nd) { nd = q; near = e; } }
        if (tg && near && near !== tg && (hyp(tg.x - a.x, tg.y - a.y) - a.range) / a.spd > FS().switchT) tg = near;          // 쫓아도 한참 못 붙는 대상은 가까운 적으로 갈아탄다(실제 AI 도 그렇게 한다)
        const shoot = e => { if (a.cd >= 1) { a.cd -= 1; dmg.set(e, (dmg.get(e) || 0) + dh(a, e)); return true; } return false; };
        const cast = e => {                                            // 준비된 스킬 하나를 사거리 안의 e 에게 시전
          if (!e) return false; const d = hyp(e.x - a.x, e.y - a.y);
          for (let i = 0; i < a.rt.length; i++) {
            if (a.rt[i] > t || !(a.mul[i] > 0 || a.ctl[i]) || d > a.sR[i]) continue;
            if (a.ex[i] != null && e.hp > e.maxHp * a.ex[i]) continue;   // 처형기는 체력 조건이 찼을 때만
            const hit = a.gap[i] ? DASH() : 1;                               // 돌진기는 빗나가거나 막히므로 성공률만큼만 붙고 피해도 기대값으로 깎는다
            if (a.gap[i] && d > a.range) { const k = (d - a.range * 0.8) / d * hit; a.x += (e.x - a.x) * k; a.y += (e.y - a.y) * k; }          // 돌진기: 거리를 좁힌다
            dmg.set(e, (dmg.get(e) || 0) + a.mul[i] * dh(a, e) * hit);
            if (a.ctl[i]) e.stun = Math.max(e.stun || 0, t + STUN);     // 제어기: 기절 효과로 가정
            a.rt[i] = t + a.cdS[i]; return true;
          }
          return false;
        };
        const mv = (x, y) => { const q = hyp(x - a.x, y - a.y); if (q < 1e-6) return; const k = Math.min(1, a.spd * DT / q); a.x = Math.min(A.w - 2, Math.max(2, a.x + (x - a.x) * k)); a.y = Math.min(A.h - 2, Math.max(5, a.y + (y - a.y) * k)); const R = this.ringR() - 1, cx = A.w / 2, cy = A.h / 2, dd = hyp(a.x - cx, a.y - cy); if (dd > R) { a.x = cx + (a.x - cx) * R / dd; a.y = cy + (a.y - cy) * R / dd; } };
        if (cast(tg) || (near !== tg && cast(near))) continue;
        let mode = 'fight'; if (a === me && plan) mode = plan.mode === 'retreat' && t >= plan.ret ? 'fight' : plan.mode;
        else if (a !== me && a.team !== tm && near && a.hp < a.maxHp * FS().fleeHp && a.spd >= near.spd * 0.9) mode = 'foeFlee';          // 예측 속 적: 체력이 바닥나면 도망(후퇴)할 수 있다
        else if (a !== me && a.range >= 10 && a.hp > a.maxHp * FS().kiteHp) mode = 'kite';          // 예측 속 원거리(적·아군): 붙으면 카이팅한다 — 나와 같은 규칙
        if (mode === 'foeFlee') { if (nd <= a.range && shoot(near)) continue; const v = this.dAway(a.x, a.y, near.x, near.y, 20); mv(a.x + v.x * 10, a.y + v.y * 10); continue; }
        if (mode === 'retreat') { const tin = hyp(tg.x - a.x, tg.y - a.y) <= a.range ? tg : nd <= a.range ? near : null; if (tin && shoot(tin)) continue; mv(plan.to.x, plan.to.y); continue; }          // 후퇴 중에도 사거리 안이면 반격
        if (mode === 'kite') {
          const thr = near.range + near.spd / a.rate;                  // 적이 내 공격 한 번 하는 사이 따라붙을 수 있는 거리
          if (nd <= a.range && shoot(nd <= a.range && hyp(tg.x - a.x, tg.y - a.y) <= a.range ? tg : near)) continue;
          if (nd < thr) {
            const v = this.dAway(a.x, a.y, near.x, near.y, thr), q = Math.min(10, a.spd * DT);
            if (hyp(tg.x - (a.x + v.x * q), tg.y - (a.y + v.y * q)) <= a.range) { mv(a.x + v.x * 10, a.y + v.y * 10); continue; }          // 물러나도 대상을 계속 쏠 수 있을 때만 물러난다
            if (hyp(tg.x - a.x, tg.y - a.y) <= a.range) continue;                                                                                   // 사거리 가장자리: 더 물러나면 못 쏘니 제자리에서 쏜다
          }
        }
        if (hyp(tg.x - a.x, tg.y - a.y) <= a.range) shoot(tg); else if (near && nd <= a.range) shoot(near); else mv(tg.x, tg.y);      // 대상이 사거리 밖이어도 사거리 안의 적은 공격한다
      }
      for (const [e, v] of dmg) {
        if (e.inv > t) continue; e.hp -= v;
        if (rz && e.hp <= 0 && e.back == null) {                                                         // 킬: 집계하고 부활 시각·지점을 정한다
          K[1 - e.team]++; e.kd++; if (t1 == null) t1 = t; e.back = t + Math.min(rz.max, rz.base + rz.perDeath * (e.dth + e.kd - 1));
          let sp = null; try { sp = this.duelSpawn(e.u); } catch (err) { sp = null; } e.sx = sp ? sp.x : e.x; e.sy = sp ? sp.y : e.y;
        }
      }
    }
    const f = k => U.filter(x => x.team === k).reduce((s, x) => s + Math.max(0, x.hp), 0) / Math.max(1, maxSum[k]);
    const m = f(tm), o = f(1 - tm);
    return { score: o <= 0 ? 1 + m : m <= 0 ? -(1 + o) : m - o, t, K, U, t1: t1 == null ? T : t1 };    // 전멸시키면 +, 전멸당하면 −, 아니면 남은 체력 비율 차(시간 종료 판정과 같은 기준)
  };

  /* ---------- 후퇴 모델 ----------
     후퇴 후보는 ① 적 사거리 밖으로 완전히 벗어나고 ② 도망치는 동안 따라잡히지 않으며 ③ 다시 들어갈 수단이 있을 때만 만든다.
     수단 = 돌진기(피해·제어를 주는 이동기) 쿨 복귀 / 파트너가 적과 교전 중 / 적의 피해·제어 스킬이 모두 쿨 중(소진) / (부활제) 아군 부활 임박.
     반환: { tA 도착까지 시간, times 복귀 후보 시각들 } 또는 null */
  const engagedMate = (mates, foes, hpR) => mates.some(a => a.hp > a.maxHp * hpR && foes.some(f => hyp(a.x - f.x, a.y - f.y) <= a.range + 4));
  const foesSpent = (foes, sec) => foes.every(f => f.rt.every((r, i) => !(f.mul[i] > 0 || f.ctl[i]) || r > sec));
  /* 같은 팀에서 곧 부활할 파트너(초). 없으면 null */
  P.dMateRespawn = function (u) {
    if (!this.dr) return null;
    let best = null;
    for (const x of this.units) {
      if (x.team !== u.team || x.struct || x.alive || !(x.respawnAt > this.t)) continue;
      const sec = (x.respawnAt - this.t) / TPS_();
      if (!best || sec < best.sec) best = { u: x, sec };
    }
    return best;
  };
  P.dRetreat = function (u, me, snaps, safe, allyBack) {
    const R = CA().retreat, foes = snaps.filter(x => x.team !== u.team), mates = snaps.filter(x => x.team === u.team && x.id !== u.id);
    if (!foes.length) return null;
    const tA = hyp(safe.x - u.x, safe.y - u.y) / Math.max(0.05, me.spd);
    if (foes.some(f => hyp(safe.x - f.x, safe.y - f.y) < f.range + R.margin)) return null;           // ① 도착해도 적 사거리 안이면 도망이 아니다
    if (foes.some(f => !f.stun && f.spd > me.spd * R.chaseSpd)) return null;                        // ② 나보다 확실히 빠른 적에게서는 도망쳐도 등만 맞는다
    const times = [];
    me.gap.forEach((g, i) => { if (g && !me.noD[i] && isFinite(me.rt[i])) times.push(Math.max(tA, me.rt[i])); });      // ③-a 돌진기 준비
    if (engagedMate(mates, foes, R.partnerHp)) times.push(tA + 0.5);                                // ③-b 파트너가 교전 중
    if (foesSpent(foes, R.spent)) times.push(tA);                                                   // ③-c 적 스킬 쿨 소진
    if (allyBack != null && isFinite(allyBack)) times.push(Math.max(tA, allyBack));                 // ③-d 아군 부활(1대2 버티기)
    if (!times.length) return null;
    me.rt.forEach((r, i) => { if (isFinite(r) && r > tA && !me.noD[i] && (me.mul[i] > 0 || me.ctl[i] || me.gap[i])) times.push(r); });      // 교전에 기여하는 스킬의 쿨만 복귀 시각 후보로
    return { tA, times };
  };
  /* 후퇴 중 복귀 이득이 생겼는가: 돌진기 준비 / 파트너 교전 / 적 스킬 소진 / 아군 부활 임박·복귀 */
  P.dReturn = function (u) {
    const SN = this.dSnaps(), me = SN.by.get(u.id); if (!me) return false;
    const R = CA().retreat, foes = SN.list.filter(x => x.team !== u.team), mates = SN.list.filter(x => x.team === u.team && x.id !== u.id);
    if (!foes.length || !u._retSince || this.t - u._retSince < Math.round(R.minTime * TPS_())) return false;
    const near = Math.min(...foes.map(f => hyp(me.x - f.x, me.y - f.y)));
    const gapReady = me.gap.some((g, i) => g && !me.noD[i] && me.rt[i] <= 0.15) && near <= me.range + 15;
    if (gapReady || engagedMate(mates, foes, R.partnerHp) || foesSpent(foes, R.spent)) return true;
    const mr = this.dMateRespawn(u);
    if (mr && mr.sec <= 0.6) return true;                                                            // 곧 부활 → 합류 위치로 복귀
    if (mates.length && mates.some(a => a.hp > a.maxHp * 0.4)) return true;                          // 이미 살아 돌아온 파트너가 있으면 복귀
    return false;
  };

  /* ---------- 유닛별 판단 ---------- */
  P.duelPlan = function (u, c, allies) {
    const SN = this.dSnaps(), snaps = SN.list, maxSum = SN.maxSum, me = SN.by.get(u.id), Tmax = Math.max(DT, (this.duelMax - this.t) / TPS_());
    if (!me) return { mode: 'fight', score: 0 };
    const cand = [{ mode: 'fight' }];
    if (me.range >= 10) cand.push({ mode: 'kite' });
    const canRet = this.t >= (u._noRet || 0);
    const WA = CA().waitAlly || {}, mr = (WA.on !== false) ? this.dMateRespawn(u) : null;
    const allyBack = mr ? mr.sec + (WA.pad || 0.8) : null;                                           // 아군이 합류하기까지(초)
    // 부활제여도 후퇴 허용. 안전 지점 = 기존 safePoint · 아군 부활 대기면 부활 지점 쪽을 우선
    let safe = null;
    if (canRet) {
      if (mr && typeof this.duelSpawn === 'function') {
        try { safe = this.duelSpawn(mr.u); } catch (e) { safe = null; }
      }
      if (!safe) safe = this.safePoint(u, allies, c.foes);
    }
    const rm = safe ? this.dRetreat(u, me, snaps, safe, allyBack) : null;                           // 후퇴가 말이 되는 상황(완전 이탈 + 복귀 수단)일 때만 후보
    if (rm) {
      const set = new Set(rm.times), d = u.dd;
      if (d && d.mode === 'retreat' && d.until > this.t) set.add(Math.max(rm.tA, (d.until - this.t) / TPS_()));
      [...set].filter(r => r < Tmax).sort((a, b) => a - b).slice(0, MAXRET).forEach(r => cand.push({ mode: 'retreat', to: safe, ret: r }));
    }
    // 아군 부활이 lookSec 이내면 '대기 후퇴' 후보를 명시적으로 하나 더 (점수는 dSim이 결정)
    if (safe && mr && allyBack != null && allyBack <= (WA.lookSec || 6) && allyBack < Tmax) {
      const waitRet = Math.min(Tmax * 0.85, Math.max(rm ? rm.tA : 0.4, allyBack));
      if (!cand.some(p => p.mode === 'retreat' && Math.abs((p.ret || 0) - waitRet) < 0.3))
        cand.push({ mode: 'retreat', to: safe, ret: waitRet, wait: true });
    }
    const base = this.dSim(snaps, u.id, cand[0], Tmax, maxSum, 160);                                  // 맞서 싸울 때 승부가 나기까지 걸리는 시간
    const retMax = cand.reduce((m, p) => Math.max(m, p.ret || 0), 0), H = Math.min(Tmax, base.t + retMax), steps = Math.ceil(H / DT) + 1;     // 모든 선택지를 같은 시점(H)에서 비교
    const mine = snaps.filter(x => x.team === u.team), foe = snaps.find(x => x.team !== u.team);
    let out = 0; if (foe) for (const a of mine) out += this.dHit(a.u, foe.u) * (a.rate + a.skDps);
    const eps = out * DT / Math.max(1, maxSum[1 - u.team]);                                           // 한 스텝 화력만큼의 차이는 판단 흔들림으로 보고 이전 선택을 유지
    // 1대2(혼자)일 때 교전 예측이 크게 지면, 후퇴/대기 후보가 상대적으로 유리해지도록 미세 보정(고정 임계 아님 · 점수 차 기반)
    const alone = mine.length <= 1 && snaps.filter(x => x.team !== u.team).length >= 2;
    let best = null, bs = -Infinity;
    for (const p of cand) {
      let sc = p === cand[0] ? base.score : this.dSim(snaps, u.id, p, H, maxSum, steps).score;
      if (p === cand[0] && base.t > H) sc = this.dSim(snaps, u.id, p, H, maxSum, steps).score;
      if (u.dd && u.dd.mode === p.mode) sc += eps;
      // 혼자인데 맞싸움 점수가 이미 음수(전멸 쪽)면, 후퇴·대기 선택지에 생존 가치만 소폭 가산 — 수치 고정이 아니라 base 점수 부호에 연동
      if (alone && p.mode === 'retreat' && base.score < 0) sc += Math.min(0.25, -base.score * 0.15);
      if (sc > bs) { bs = sc; best = p; }
    }
    return { mode: best.mode, to: best.to, until: best.mode === 'retreat' ? this.t + Math.round(best.ret * TPS_()) : 0, score: bs, next: this.t + Math.max(1, Math.round(DT * TPS_() * rtm(u))), sig: snaps.length };
  };

  /* ---------- v9: 점수·시간·킬 속도 → 킬 한 번의 가치 ----------
     킬 속도 λ = (지금까지의 킬 + 1) ÷ (경과 시간 + 적 한 명을 쓰러뜨리는 데 걸리는 시간) — 관측에 '지금 전력으로 본 잠재 속도'를 한 번분 섞은 값
     남은 시간의 킬 차이 ≈ 정규분포(평균 d + (λ내 − λ적)·T, 분산 (λ내 + λ적)·T) → 승리확률 W(d) → 킬 가치 vK = W(d+1) − W(d), 죽음 비용 vD = W(d) − W(d−1)
     연장전(OT)은 다음 킬이 승부: 먼저 킬할 확률은 λ 비율, 시간 안에 아무도 못 하면 동률 */
  P.dMatch = function (team) {
    const cc = (this._dm = this._dm || {})[team]; if (cc && cc.t === this.t) return cc;
    const TP = TPS_(), SN = this.dSnaps(), sc = this.score.map(Math.round), el = Math.max(0, this.t / TP), ot = !!this.ot;
    const T = Math.max(0, ((ot ? this.ot : this.duelMax) - this.t) / TP), last = (this._dmTtk = this._dmTtk || [null, null]);
    const ttkOf = k => {                                                // 팀 k 가 적 한 명을 쓰러뜨리는 평균 시간(초)
      const mates = SN.list.filter(x => x.team === k), foes = SN.list.filter(x => x.team !== k); if (!mates.length || !foes.length) return last[k];
      let sum = 0; for (const e of foes) { let dps = 0; for (const a of mates) dps += this.dHit(a.u, e.u) * (a.rate + a.skDps); sum += e.maxHp / Math.max(1e-6, dps); }
      return (last[k] = sum / foes.length);
    };
    const lam = k => (sc[k] + 1) / (el + (ttkOf(k) || Math.max(1, el))), lm = lam(team), lf = lam(1 - team), d = sc[team] - sc[1 - team];
    const W = dd => {
      if (ot) { const lt = lm + lf, any = 1 - Math.exp(-lt * T), pm = lt > 0 ? lm / lt : 0.5; return dd > 0 ? 1 : dd < 0 ? 0 : pm * any + 0.5 * (1 - any); }
      const mu = dd + (lm - lf) * T, sg = Math.sqrt((lm + lf) * T + 0.25); return Phi(mu / sg);
    };
    const w0 = W(d), mu0 = d + (lm - lf) * T, sg0 = Math.sqrt((lm + lf) * T + 0.25);
    const n = Math.max(1, this.units.filter(x => x.team === team && !x.struct).length);
    return ((this._dm)[team] = { t: this.t, T, ot, d, lm, lf, W: w0, z: ot ? 2 * w0 - 1 : mu0 / sg0, vK: Math.max(1e-6, W(d + 1) - w0), vD: Math.max(1e-6, w0 - W(d - 1)), unitMe: lm / n, unitFoe: lf / n });
  };
  /* 유닛이 실제로 쓰는 가치: 판단 품질 q 가 낮을수록 점수·시간을 덜 읽어 두 가치가 평균으로 수렴, 클러치가 낮을수록 뒤질 때 조급해진다 (순수 모드는 q=1) */
  P.dVals = function (u, dm) {
    const ab = ABL(this) && u.sn, q = ab && typeof this.evQ === 'function' ? clamp(this.evQ(u), 0, 1) : 1, c = ab ? half(u.sn.c) : 1, vn = (dm.vK + dm.vD) / 2;
    const pan = (1 - c) * clamp(-dm.z, 0, 1);
    return { q, pan, vK: (q * dm.vK + (1 - q) * vn) * (1 + pan), vD: (q * dm.vD + (1 - q) * vn) * (1 - pan) };
  };
  /* 부활 대기 중인 유닛(양 팀)을 예측에 넣을 스냅샷으로: back = 남은 대기(초), 부활 지점 */
  P.dPend = function () {
    if (!this.dr) return [];
    if (this._pd && this._pd.t === this.t) return this._pd.list;
    const TP = TPS_(), list = [];
    for (const x of this.units) {
      if (x.team > 1 || x.struct || x.alive || !(x.respawnAt > this.t)) continue;
      let sp = null; try { sp = this.duelSpawn(x); } catch (e) { sp = null; }
      const sn = this.dSnap(x); sn.hp = 0; sn.stun = 0; sn.back = (x.respawnAt - this.t) / TP; sn.sx = sp ? sp.x : x.x; sn.sy = sp ? sp.y : x.y; list.push(sn);
    }
    this._pd = { t: this.t, list }; return list;
  };
  /* 예측 결과 → 가치: 낸 킬·당한 킬 + 살아 있는 유닛의 체력 진행도 + 지평선 끝에서 아직 부활 대기 중인 유닛의 남은 대기시간(그동안 못 낼 킬) */
  P.dEval = function (res, tm, vl, dm) {
    let s = vl.vK * res.K[tm] - vl.vD * res.K[1 - tm];
    for (const a of res.U) {
      const mine = a.team === tm;
      if (a.hp > 0) { const pr = 1 - a.hp / a.maxHp; s += mine ? -vl.vD * pr : vl.vK * pr; }
      else if (a.back != null) { const rem = Math.max(0, a.back - res.t); s += mine ? -vl.vK * dm.unitMe * rem : vl.vD * dm.unitFoe * rem; }
    }
    return s;
  };
  P.duelPlanV9 = function (u, c, allies) {
    const SN = this.dSnaps(), snaps = SN.list, maxSum = SN.maxSum, me = SN.by.get(u.id), TP = TPS_(), RZ = this.dr;
    const Tmax = Math.max(DT, ((this.ot || this.duelMax) - this.t) / TP);
    if (!me) return { mode: 'fight', score: 0 };
    const dm = this.dMatch(u.team), vl = this.dVals(u, dm), pend = this.dPend();
    const cand = [{ mode: 'fight' }];
    if (me.range >= 10) cand.push({ mode: 'kite' });
    const canRet = this.t >= (u._noRet || 0), WA = CA().waitAlly || {}, mr = WA.on !== false ? this.dMateRespawn(u) : null, allyBack = mr ? mr.sec + (WA.pad || 0.8) : null;
    let safe = null;
    if (canRet) { if (mr && typeof this.duelSpawn === 'function') { try { safe = this.duelSpawn(mr.u); } catch (e) { safe = null; } } if (!safe) safe = this.safePoint(u, allies, c.foes); }
    const rm = safe ? this.dRetreat(u, me, snaps, safe, allyBack) : null;
    if (rm) {
      const set = new Set(rm.times), d = u.dd;
      if (d && d.mode === 'retreat' && d.until > this.t) set.add(Math.max(rm.tA, (d.until - this.t) / TP));
      [...set].filter(r => r < Tmax).sort((a, b) => a - b).slice(0, MAXRET).forEach(r => cand.push({ mode: 'retreat', to: safe, ret: r }));
      if (vl.vD > vl.vK) cand.push({ mode: 'retreat', to: safe, ret: Tmax });                           // 앞서서 죽음이 더 비싸면: 시간이 끝날 때까지 버티는 선택지
    }
    if (safe && mr && allyBack != null && allyBack <= (WA.lookSec || 6) && allyBack < Tmax) {
      const waitRet = Math.min(Tmax * 0.85, Math.max(rm ? rm.tA : 0.4, allyBack));
      if (!cand.some(p => p.mode === 'retreat' && Math.abs((p.ret || 0) - waitRet) < 0.3)) cand.push({ mode: 'retreat', to: safe, ret: waitRet, wait: true });
    }
    const base = this.dSim(snaps, u.id, cand[0], Tmax, maxSum, 160, pend);
    const Rn = Math.min(RZ.max, RZ.base + RZ.perDeath * (u.deaths || 0)), retMax = cand.reduce((m, p) => Math.max(m, p.ret || 0), 0);
    const H = Math.min(Tmax, base.t1 + Rn + retMax), steps = Math.ceil(H / DT) + 1;                    // 첫 킬이 나기까지 + 그 뒤 부활 주기 + 후퇴 시간까지 같은 시점에서 비교
    const mine = snaps.filter(x => x.team === u.team), foe = snaps.find(x => x.team !== u.team);
    let out = 0; if (foe) for (const a of mine) out += this.dHit(a.u, foe.u) * (a.rate + a.skDps);
    const eps = vl.vK * out * DT / Math.max(1, maxSum[1 - u.team]);                                      // 한 스텝 화력만큼의 차이는 판단 흔들림으로 보고 이전 선택을 유지
    const sc = cand.map(p => this.dEval(this.dSim(snaps, u.id, p, H, maxSum, steps, pend), u.team, vl, dm));
    const spread = Math.max(...sc) - Math.min(...sc);
    let best = 0, bs = -Infinity;
    cand.forEach((p, i) => {
      let v = sc[i] + (u.dd && u.dd.mode === p.mode ? eps : 0) + (1 - vl.q) * spread * (Math.random() - 0.5);       // 판단 품질이 낮을수록 선택에 오차
      if (v > bs) { bs = v; best = i; }
    });
    const p = cand[best];
    return { mode: p.mode, to: p.to, until: p.mode === 'retreat' ? this.t + Math.round(p.ret * TP) : 0, score: sc[best], next: this.t + Math.max(1, Math.round(DT * TP * rtm(u))), sig: snaps.length };
  };
  { const v8 = P.duelPlan; P.duelPlan = function (...a) { return this.dr && (CA().adapt || {}).on !== false ? this.duelPlanV9(...a) : v8.apply(this, a); }; }

  /* ---------- 타겟 순위 (평타 · 스킬 대상 · 카이팅/후퇴 사격이 모두 이 순위를 쓴다) ----------
     기본 = (그 적이 우리 팀에 주는 화력 ÷ 우리 팀이 그 적을 쓰러뜨리는 시간) 에 상황 보정을 곱한다.
     보정: 처치 가능 · 사거리 안 · 제어 상태 · 스택 상성 · 파트너를 때린 적 · 제어기/치유 보유 적 · 쫓아도 못 잡는 적(감점)
     유지: 평소엔 지금 대상에 약간 가산점(떨림 방지), 다른 적을 처치할 수 있게 되거나 대상이 잡히지 않으면 가산점 없이 즉시 갈아탄다 */
  P.dRank = function (u, enemies, allies, nj) {          // nj: 공동 계획 계산용(공동 배정 보정을 건너뜀)
    const SN = this.dSnaps(), me = SN.by.get(u.id), TP = TPS_();
    const mates = allies.filter(a => a.alive && a.team === u.team && !a.struct && SN.by.get(a.id)), real = enemies.filter(e => !e.struct && e.alive && SN.by.get(e.id));
    if (!me || !real.length) return null;              // 파트너가 없어도(1대2) 순위는 계산 — 혼자 싸울 때 타겟 전환이 살아 있게
    const ab = ABL(this) && u.sn, fk = ab ? 2 * half(u.sn.f) : 1, tk = ab ? 2 * half(u.sn.t) : 1;                  // 능력치(교전능력·팀워크) — 중립이면 1
    const cur = u.target && u.target.alive && u.target.team !== u.team ? u.target : null;
    if (cur) {                                                         // 쫓아도 거리가 안 줄어드는 적은 잠시 포기
      const d = hyp(u.x - cur.x, u.y - cur.y), ch = u._ch;
      if (!ch || ch.id !== cur.id) u._ch = { id: cur.id, d, t: this.t };
      else if (this.t - ch.t >= CA().chase.win * TP) { const closing = (ch.d - d) / ((this.t - ch.t) / TP); if (d > me.range + 1 && closing < CA().chase.closing * me.spd) { (u._fut = u._fut || {})[cur.id] = this.t + CA().chase.ban * TP; u._rkT = 0; } ch.d = d; ch.t = this.t; }          // 못 붙는 적은 포기하고 즉시 순위를 다시 본다
    }
    const rows = real.map(e => {
      const eS = SN.by.get(e.id), d = hyp(u.x - e.x, u.y - e.y), travelMe = Math.max(0, d - me.range) / me.spd;
      let team = 0, imm = 0, thr = 0;
      const pool = mates.length ? mates : [u];                         // 혼자일 때도 본인 화력으로 순위 계산
      for (const a of pool) {
        const aS = SN.by.get(a.id); if (!aS) continue;
        const h = this.dHit(a, e), tr = Math.max(0, hyp(a.x - e.x, a.y - e.y) - aS.range) / aS.spd;
        team += h * (aS.rate + aS.skDps) / (1 + tr / 3);               // 멀리 있는 아군은 늦게 합류하므로 가중치를 낮춤
        imm += h * aS.rate * 1.2; aS.rt.forEach((r, i) => { if (aS.mul[i] > 0 && r <= tr + 0.5 && (aS.ex[i] == null || e.hp <= e.maxHp * aS.ex[i])) imm += aS.mul[i] * h; });      // 곧 낼 수 있는 한 방 피해
        thr += this.dHit(e, a) * (eS.rate + eS.skDps);
      }
      thr *= 1 + 0.35 * (eS.kit.ctrl ? 1 : 0) + 0.35 * (eS.kit.heal || eS.kit.peel ? 1 : 0);          // 제어기·치유/보호 보유 적은 더 위험
      const ttk = travelMe + e.hp / Math.max(1e-6, team);
      let s = thr / Math.max(1e-6, ttk);
      const kn = imm >= e.hp;
      if (kn) s *= 1 + 1.2 * fk; else if (imm >= 0.6 * e.hp) s *= 1 + 0.3 * fk;           // 처치 가능 / 거의 가능
      if (d <= me.range + 0.6) s *= 1.5;                               // 이미 사거리 안(근접은 붙은 적)
      if (ccd(e)) s *= me.kit.melee ? 1.3 : 1.15;                      // 제어 걸린 적은 못 피함
      else if (me.kit.ctrl && me.ctl.some((c, i) => c && me.rt[i] <= travelMe + 0.5)) s *= 1.1;          // 내가 제어로 열 수 있음
      if (e.st.some(x => x.invuln)) s *= 0.05;
      if (me.kit.stackSk.length) { let m = 0; for (const sk of me.kit.stackSk) m = Math.max(m, this.stackOf(sk, u, e)); s *= 1 + 0.35 * m; }        // 스택이 쌓인 적
      if (mates.some(a => a !== u && a.hitBy === e && this.t - a.hitT < 0.75 * TP)) s *= 1 + ((me.kit.ctrl || me.kit.peel ? CA().partnerHit[1] : CA().partnerHit[0]) - 1) * tk;                // 파트너를 때리는 적
      const fut = u._fut && u._fut[e.id] > this.t; if (fut) s *= CA().chase.banMul;
      return { e, s, kn, fut };
    });
    const jt = !nj && CA().joint.on ? this.dJoint(u.team) : null, jg = jt && jt.get(u.id);            // 2인 공동 계획이 정해 준 대상은 순위를 올린다(처치 가능 같은 상황 보정이 있으면 그쪽이 이긴다)
    if (jg) rows.forEach(r => { if (r.e === jg && !r.fut) r.s *= 1 + (CA().joint.pull - 1) * tk; });
    const cr = rows.find(r => r.e === cur);
    if (cr && !cr.fut && !rows.some(r => r !== cr && r.kn && !cr.kn)) cr.s *= 1.2;                  // 유지 가산점(이벤트가 없을 때만)
    return rows.sort((a, b) => b.s - a.s);
  };
  /* ---------- 2인 공동 계획 ----------
     두 파이터의 타겟을 같이 정한다. 각자의 순위(공동 보정 제외)를 바탕으로 (A→x, B→y) 조합을 비교:
       · 서로 다른 적: 앞(근접)은 가까운 적을 묶고 뒤(원거리)는 후열·제어/치유 적을 칠 때 보너스(role)
       · 같은 적: 한 명이 처치 가능(kn)할 때만 집중 보너스(focus), 아니면 과잉 집중 감점(overkill)
     결과는 틱마다 한 번만 계산해 팀 안에서 공유한다. */
  P.dJoint = function (team) {
    const c = (this._jt = this._jt || {})[team]; if (c && c.t === this.t) return c.map;
    const SN = this.dSnaps(), J = CA().joint, mates = SN.list.filter(x => x.team === team).map(x => x.u), foes = SN.list.filter(x => x.team !== team).map(x => x.u);
    let map = null;
    if (mates.length === 2 && foes.length >= 2) {
      const R = mates.map(m => this.dRank(m, foes, mates, true));
      if (R[0] && R[1]) {
        const kitOf = e => SN.by.get(e.id).kit, soft = e => !!(e.role.backline || kitOf(e).ctrl || kitOf(e).heal || kitOf(e).peel), meleeOf = m => SN.by.get(m.id).kit.melee;
        const frontIdx = meleeOf(mates[0]) && !meleeOf(mates[1]) ? 0 : meleeOf(mates[1]) && !meleeOf(mates[0]) ? 1 : -1;
        let best = null, bv = -Infinity;
        for (const x of R[0]) for (const y of R[1]) {
          let v = x.s + y.s;
          if (x.e !== y.e) {
            let fit = 0.5;
            if (frontIdx >= 0) { const f = frontIdx === 0 ? x : y, b = frontIdx === 0 ? y : x, fm = mates[frontIdx], other = foes.filter(e => e !== f.e).sort((p, q) => hyp(fm.x - p.x, fm.y - p.y) - hyp(fm.x - q.x, fm.y - q.y))[0];
              fit = (hyp(fm.x - f.e.x, fm.y - f.e.y) <= (other ? hyp(fm.x - other.x, fm.y - other.y) : 1e9) ? 0.5 : 0) + (soft(b.e) ? 0.5 : 0); }
            v *= 1 + J.role * fit;
          } else v *= x.kn || y.kn ? 1 + J.focus : 1 - J.overkill;
          if (v > bv) { bv = v; best = [x.e, y.e]; }
        }
        if (best) map = new Map([[mates[0].id, best[0]], [mates[1].id, best[1]]]);
      }
    }
    this._jt[team] = { t: this.t, map }; return map;
  };

  P.dAim = function (u, foes) {                                        // 지금 사거리 안에서 순위가 가장 높은 적
    const rk = this.dRank(u, foes, this.friends(u)); if (!rk) return null;
    const r = u.role.range || 6, row = rk.find(x => hyp(u.x - x.e.x, u.y - x.e.y) <= r && !this.hidden(x.e));
    return row ? row.e : null;
  };

  wrap('decide', function (orig, u, c) {
    if (!c.foes.length) { u.dd = null; return null; }
    const d = u.dd, SN = this.dSnaps();
    let plan = d;
    if (!d || this.t >= d.next || d.sig !== SN.list.length || (d.mode === 'retreat' && this.t >= d.until)) plan = u.dd = this.duelPlan(u, c, this.friends(u));     // 예측 간격마다, 또는 전황이 바뀌면(누가 쓰러짐) 다시 판단
    if (plan.mode === 'retreat') { if (!u._retSince) u._retSince = this.t; } else u._retSince = 0;
    if (plan.mode === 'retreat' && plan.until > this.t && this.dReturn(u)) {          // 후퇴 중 복귀 이득이 생기면 도착이나 쿨을 기다리지 않고 바로 복귀
      u._noRet = this.t + Math.round(CA().retreat.hold * TPS_()); u._retSince = 0;
      plan = u.dd = { mode: 'fight', score: plan.score, until: 0, next: this.t + Math.max(1, Math.round(DT * TPS_())), sig: plan.sig };
    }
    if (CA().debug) this.dLog(u, plan);
    if (!u._rkT || this.t >= u._rkT) {                                 // ai.js 는 retargetTicks 마다만 pick 을 부르므로, 여기서 0.25초마다 순위를 다시 보고 대상을 갱신(처치 기회·파트너 피격 등에 즉시 반응)
      u._rkT = this.t + Math.max(1, Math.round(DT * TPS_() * rtm(u)));
      const rk = this.dRank(u, c.foes, this.friends(u));
      if (rk) { const best = rk[0].e, blk = this.blocker(u, best), tg = blk || best; if (tg !== u.target) u.target = tg; }
    }
    if (plan.mode === 'kite') {                                        // 피할 대상 = 나에게 가장 먼저 닿는 적(거리·사거리·속도 고려)
      const reachT = e => Math.max(0, hyp(u.x - e.x, u.y - e.y) - (e.role.range || 6)) / Math.max(0.05, this.eff(e, 'spd'));
      const th = c.foes.slice().sort((a, b) => reachT(a) - reachT(b))[0]; return th ? { kind: 'kite', th } : { kind: 'fight' };
    }
    if (plan.mode === 'retreat' && plan.until > this.t) return { kind: 'flee', duel: 'retreat', to: plan.to };
    return { kind: 'fight' };
  });

  wrap('runDecision', function (orig, u, d, c, enemies, allies) {
    if (d.kind === 'fight') return false;
    const R = u.role;
    const shoot = tg => { if (tg && tg.alive && !this.hidden(tg) && hyp(u.x - tg.x, u.y - tg.y) <= R.range && u.cd >= 1 && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, tg); return true; } return false; };
    /* 스킬은 ai.js 의 act() 가 이동 판단보다 먼저 시도하므로 카이팅/후퇴 중에도 쓸 수 있으면 이미 나간다 → 여기서는 평타만 처리 */
    if (d.kind === 'flee' && d.duel === 'retreat') {
      u.actT = this.t;
      if (shoot(this.dAim(u, c.foes))) return true;                    // 후퇴 중이어도 사거리 안에 적이 있고 공격이 준비됐으면 반격(근접 포함)
      if (hyp(d.to.x - u.x, d.to.y - u.y) > 1.5) this.stepNav(u, d.to.x, d.to.y, this.eff(u, 'spd')); return true;
    }
    if (d.kind === 'kite') {
      const th = d.th; if (!th || !th.alive) return false; u.actT = this.t;
      if (shoot(this.dAim(u, c.foes) || (hyp(u.x - th.x, u.y - th.y) <= R.range ? th : null))) return true;
      const reach = (th.role.range || 6) + Math.max(0.05, this.eff(th, 'spd')) * TPS_() / Math.max(0.05, this.eff(u, 'aspd') * TPS_()), v = this.dAway(u.x, u.y, th.x, th.y, reach), ax = v.x, ay = v.y;
      if (hyp(u.x - th.x, u.y - th.y) >= reach) return false;                 // 적이 아직 한 번 공격하는 사이 닿을 거리 밖이면 물러날 이유가 없다 → 평소처럼 사거리 맞춰 공격
      const spd = this.eff(u, 'spd'), tg = u.target && u.target.alive && !this.hidden(u.target) && u.target.team !== u.team ? u.target : th;
      if (hyp(u.x + ax * spd - tg.x, u.y + ay * spd - tg.y) > R.range) {          // 물러나면 대상이 사거리 밖: 지금 쏠 수 있으면 제자리에서 쏘고, 이미 못 쏘면 사거리까지 붙는다
        if (hyp(u.x - tg.x, u.y - tg.y) <= R.range) return true;
        return false;
      }
      this.step(u, u.x + ax * 10, u.y + ay * 10, spd, false); return true;
    }
    return orig.call(this, u, d, c, enemies, allies);
  });

  /* 이동: 곧장 붙는다 (카이팅/후퇴는 위 예측 판단에서만) */
  /* 진입 타이밍: 파트너가 도착하기 전 혼자 싸우는 시간(w)의 사망 위험(체력·적 화력)과, 기다려서 늦어지는 손해(남은 시간·점수 상황·승률)를 승률 단위로 비교 */
  P.dEntry = function (u, t) {
    const SN = this.dSnaps(), me = SN.by.get(u.id), tg = SN.by.get(t.id), pa = this.friends(u).find(a => a !== u && a.alive && !a.struct && SN.by.get(a.id));
    if (!me || !tg || !pa) return null;
    const mp = SN.by.get(pa.id), rt = (a, e) => Math.max(0, hyp(a.x - e.x, a.y - e.y) - a.range) / a.spd, w = rt(mp, tg) - rt(me, tg);
    if (w <= 0) return null;
    const dps = SN.list.reduce((s, e) => (e.team !== u.team && e.u.alive ? s + this.dHit(e.u, u) * (e.rate + e.skDps) : s), 0), dm = this.dMatch(u.team), V = this.dVals(u, dm);
    return clamp(dps * w / Math.max(1, me.hp), 0, 1) * V.vD > w * dm.unitMe * V.vK * (1 - dm.W) ? { x: pa.x, y: pa.y } : null;
  };
  wrap('move', function (orig, u, t, d, enemies, allies) {
    const R = u.role, T = u.tac, TP = CONFIG.tactics.p, melee = (R.range || 6) < 10;
    if (!melee && (T.fight === 'support' || T.entry === 'support') && d > R.range) {          // 근접은 아군 곁에서 기다리지 않고 먼저 붙는다
      const a = this.assistTarget(u, allies);
      if (a && hyp(u.x - a.x, u.y - a.y) > TP.assistBase + TP.assistStep * T.fightL) { this.stepNav(u, a.x, a.y, hyp(u.x - a.x, u.y - a.y) - TP.assistBase); return; }
    }
    let want = melee ? Math.min(R.range * 0.9, Math.max(2.5, R.range * 0.8)) : R.range * (ABL(this) ? 0.8 + 0.2 * half(u.sn.p) : 0.9);          // 원거리: 위치선정이 높을수록 사거리 끝에서 싸운다          // 근접이 사거리 밖에서 멈춰 평타를 못 치는 일이 없게(멈추는 거리 ≤ 사거리의 90%)
    if (T.act === 'rush') want = Math.max(3, R.range * (0.9 - 0.45 * T.actS));
    if (d <= want) { this.seekStep(u, t); return; }
    const wait = d > want * 1.8 ? this.dEntry(u, t) : null;
    if (wait) { this.stepNav(u, wait.x, wait.y, Math.max(0, hyp(u.x - wait.x, u.y - wait.y) - R.range * 0.5)); return; }
    const fl = d > want * 1.8 ? this.flankPoint(u, t, want) : null;
    if (fl) { this.stepNav(u, fl.x, fl.y, Math.max(0.2, hyp(u.x - fl.x, u.y - fl.y))); return; }
    const ap = this.approach(u, t, allies, want);
    this.stepNav(u, ap.x, ap.y, ap === t ? d - want * 0.95 : Math.max(0.2, hyp(u.x - ap.x, u.y - ap.y)));
  });

  /* 타겟: 위 순위의 1등 */
  wrap('pick', function (orig, u, enemies, allies) {
    const rk = this.dRank(u, enemies, allies);
    if (!rk) return orig.call(this, u, enemies, allies);
    const best = rk[0].e, blk = this.blocker(u, best);      // 대상으로 가는 길을 구조물이 막고 있으면 먼저 부수러 감
    return blk || best;
  });

  /* 스킬 대상: 스킬 고유 조건(처형·스택·약점 등)이 없는 일반 공격 스킬은 평타와 같은 대상을 노린다 */
  wrap('skillPick', function (orig, u, en, r, min) {
    const o = orig.call(this, u, en, r, min), tg = u.target;
    if (!o || !tg || o.t === tg || !tg.alive || !en.includes(tg)) return o;
    const d = hyp(u.x - tg.x, u.y - tg.y); if (d > r || d < min || tg.st.some(x => x.invuln)) return o;
    const sk = this.curSk, U = (sk && this.useOf(sk)) || {};
    if (sk && (sk.stack || U.exec != null || U.want || U.low || U.ready || U.back || (U.cc && ccd(tg)))) return o;
    return { t: tg };
  });

  /* 스킬 사용 시점: 2대2는 판이 짧아 쿨이 돌아온 공격 스킬을 아끼면 손해 → 적이 교전 거리 안이면 바로 쓴다.
     (보호·버프·치유·도주기는 엔진 판단 그대로 / 스택·처형 스킬은 조건이 찼을 때 / 돌진기는 거리를 좁혀야 할 때 / 이미 제어된 적에겐 제어기 안 씀) */
  wrap('worth', function (orig, u, sk, slot, pl, enemies, allies) {
    if (orig.call(this, u, sk, slot, pl, enemies, allies)) return true;
    if (slot === 'ult') return false;
    const kind = sk.sfx || 'nuke', U = this.useOf(sk) || {}, tags = this.skillTags(sk);
    if (U.mode === 'escape' || kind === 'shield' || kind === 'buff' || tags.some(x => x === 'escape' || x === 'peel' || x === 'heal' || x === 'amp')) return false;
    const tg = pl && pl.t && !pl.ally && pl.t.alive && pl.t.team !== u.team && pl.t.team < 2 ? pl.t : null; if (!tg) return false;
    if (tags.includes('control') && ccd(tg)) return false;
    const d = hyp(u.x - tg.x, u.y - tg.y), rg = u.role.range || 6;
    if (sk.move) return d > rg + 1.5;
    if (sk.stack || U.exec != null || U.ready) return this.useReady(u, sk, tg, pl) >= (U.need || 1);
    return d <= rg + 6;
  });

  /* 궁극기: 맞서 싸워도 질 것으로 예측되면(점수<0), 또는 파트너가 위험한데 그 적이 가까우면 아끼지 않는다 */
  wrap('ultPolicy', function (orig, u, foesNear, allies) {
    const r = orig.call(this, u, foesNear, allies), real = foesNear.filter(e => e.team < 2);
    if (!real.length) return r;
    if (this.dr) { const ul = this.skillsOf(u).ult; if (ul && ul.cd && this.dMatch(u.team).T <= ul.cd) return { ok: true, strict: false, chain: r.chain, now: true }; }
    const danger = allies.some(a => a !== u && a.alive && a.hp < a.maxHp * 0.35 && real.some(e => hyp(e.x - a.x, e.y - a.y) <= (e.role.range || 6) + 4));
    if ((u.dd && u.dd.score < 0) || danger) return { ok: true, strict: false, chain: r.chain, now: true };
    return r;
  });


  /* ---------- 디버그: CONFIG.duelAI.debug = true — 근접 유닛이 후퇴·대기할 때의 상태를 0.5초마다 출력 ---------- */
  P.dLog = function (u, plan) {
    if ((u.role.range || 6) >= 10 || this.t < (u._dl || 0)) return;
    u._dl = this.t + Math.round(0.5 * TPS_());
    const tg = u.target, rt = (this.dSnaps().by.get(u.id) || { rt: [] }).rt.map(r => (isFinite(r) ? r.toFixed(1) : '∞')).join('/');
    console.log(`[duelAI] t=${(this.t / TPS_()).toFixed(1)}s ${(u.f && u.f.name) || u.id} mode=${plan.mode} score=${(plan.score || 0).toFixed(2)} hp=${Math.round(u.hp / u.maxHp * 100)}% tgt=${tg && tg.f ? tg.f.name : '-'}(${tg ? Math.round(Math.hypot(u.x - tg.x, u.y - tg.y)) : '-'}) ret=${plan.until ? ((plan.until - this.t) / TPS_()).toFixed(1) + 's' : '-'} noRet=${this.t < (u._noRet || 0)} cd=${rt} fut=${Object.keys(u._fut || {}).filter(k => u._fut[k] > this.t).length}`);
  };

  /* ---------- 순수 모드 ----------
     예측 판단(위 계획)만으로 움직이도록, 선수 성향·폼·멘탈이 만드는 변동을 모두 끈다.
       · 두뇌 중립 고정: brain(whiff·skillPatience·retreatHp …)을 기본 등급 값으로, 판단 능력치(sn/dg)를 0, 판단 노이즈(mind.bias)를 0 으로
       · 생존 의도에 따른 스킬 보류 끄기(intentVerdict)  · 암살자/측면 우회 끄기(flankPoint) */
  function purify(u) {
    if (u._pure) return; u._pure = 1;
    const BR = CONFIG.brain, base = (BR.levels && BR.levels[BR.default]) || {};
    u.brain = Object.assign({}, BR.stat.defaults, base);
    u.sn = { j: 0, c: 0, o: 0, t: 0, p: 0, r: 0, u: 0, a: 0, f: 0 };
    u.dg = Object.assign({}, u.dg || {}, { j: 0, team: 0, posn: 0, bias: 0, biasAt: Infinity });
    u.mind = Object.assign(u.mind || {}, { bias: 0, at: Infinity });
  }
  wrap('sense', function (orig, u, ...a) { if (PURE(this) && u.team < 2 && !u.struct) purify(u); return orig.call(this, u, ...a); });
  wrap('intentVerdict', function (orig, ...a) { return PURE(this) ? null : orig.apply(this, a); });
  wrap('flankPoint', function (orig, ...a) { return PURE(this) ? null : orig.apply(this, a); });

  /* 데스매치에선 소극적으로 만드는 판단들은 끈다 */
  wrap('aggro', () => 400);
  wrap('gateHold', () => false);
  wrap('groupUp', () => false);
  wrap('holdLimit', () => null);
  wrap('drift', () => {});
})();

/* ================================================================== */
/* ▼▼ human */
/* 사람처럼 판단하는 층
   기존 AI(팀 모드·목표·역할·성향·시야 밖 기억)는 그대로 두고, 아래 정보를 새로 읽어 점수에 얹습니다.
   · 몬스터 부활 타이머: 죽는 걸 본 몬스터만 알고, 추정은 판단력이 낮을수록 어긋납니다. 도착 시각이 부활 시각과 맞을 때 미리 가서 기다립니다.
   · 스틸·약점: 상대가 몬스터와 싸우느라 지쳤거나, 마무리 직전이면 노립니다. 궁극기 충전 상태는 판단력만큼만 정확히 읽습니다.
   · 경로: 코어를 들었거나 약할수록 몬스터 어그로 범위를 돌아서 갑니다.
   · 압박: 지고 있고 시간이 없고 방금 죽었고 적이 가까울수록 몬스터 전력을 잘못 읽습니다(클러치 능력치가 막아 줌).
   · 시리즈 습관: 같은 상대와 여러 판을 하면 상대가 즐겨 쓰는 제출 지점·몬스터를 기억해 매복·경쟁에 씁니다.
   모든 가중치는 CONFIG.human 에 있고, 선수 능력치(sn.j 판단 · sn.c 클러치 · evQ)가 정확도를 정합니다. */
(() => {
  const H = () => CONFIG.human, TPS = 1000 / CONFIG.battle.tickMs, ticks = s => Math.max(1, Math.round(s * TPS));
  const { dist, clamp, lerp, segDist } = Util, half = v => clamp(0.5 + 0.5 * v, 0, 1), SN = u => u.sn || {};
  const P = Battle.prototype;

  Object.assign(P, {
    hmInit(teams) {
      this.hab = [0, 1].map(() => ({ dep: {}, camp: {} }));       // 이번 판에서 각 팀이 한 일 (경기 후 상대가 기억)
      const hb = (typeof Game !== 'undefined' && Game.G && Game.G.habits) || {};
      this.hmLearn = teams.some(t => t && t.id === 'player');      // 내가 뛰는 경기에서만 습관을 배우고 씀
      this.intel = [0, 1].map(i => (this.hmLearn && teams[1 - i] && hb[teams[1 - i].id]) || null);      // 지난 판들에서 모은 상대의 습관
      this.hmMob = [{}, {}]; this.hmView = [{}, {}];             // 몬스터 부활 추정 · 상대 관측 오차(판단력이 낮을수록 큼)
    },
    /* ---------- 진영이 판마다 바뀌어도 습관이 맞도록: 항상 '왼쪽 진영 기준' 이름으로 기록하고 읽을 때 되돌림 ---------- */
    hmMirror(o, list) {
      const w = this.cfg.arena.w; let best = null, bd = 1e9;
      for (const q of list) { const d = Math.hypot(q.x - (w - o.x), q.y - o.y); if (d < bd) { bd = d; best = q; } }
      return best && bd <= H().intel.mirrorTol ? best : o;
    },
    hmFlip(team) { const a = this.axis && this.axis[team]; return !!a && a.hx > this.cfg.arena.w / 2; },
    hmKey(team, o, list) { return this.hmFlip(team) ? this.hmMirror(o, list).id : o.id; },
    hmFromKey(team, key, list) { const o = list.find(q => q.id === key); return o ? (this.hmFlip(team) ? this.hmMirror(o, list) : o) : null; },
    teamQ(team) { const us = this.teamUnits(team); return us.length ? us.reduce((s, a) => s + this.evQ(a), 0) / us.length : 0.5; },

    /* ---------- 압박: 지고 있고, 늦었고, 방금 죽었고, 적이 가까울수록 ---------- */
    hmPress(u) {
      const X = H().press, t = u.team, clk = this.clock(), lead = this.score[t] - this.score[1 - t];
      const behind = clamp(-lead / CONFIG.orders.cmd.needLead, 0, 1), late = clk.total ? 1 - clk.left / clk.total : 0, conf = (u.mind && u.mind.conf) || 0;
      const near = this.units.filter(e => e.team === 1 - t && e.alive && !e.struct && this.knows(t, e) && dist(e, u) <= X.nearR).length;
      return clamp((X.score * behind * (0.4 + 0.6 * late) + X.death * Math.max(0, -conf) + X.near * Math.min(1, near / 2)) * (1 - X.clutch * half(SN(u).c)), 0, 1);
    },
    hmSight(a) { const R0 = Math.min(this.cfg.arena.w, this.cfg.arena.h) / 2, X = H().sight; return R0 * (X.base + X.q * half(SN(a).j)) * (1 - X.tunnel * this.hmPress(a)); },
    hmSees(team, x, y) { return this.sees(team, x, y); },

    /* ---------- 몬스터 부활 타이머 ---------- */
    hmNoise(team) { return (Math.random() * 2 - 1) * H().timer.noise * (1 - this.teamQ(team)); },
    hmCampTargets(team, us, free, W, KA, lead, targets) {
      const X = H().timer, spd = free.reduce((s, a) => s + this.eff(a, 'spd'), 0) / Math.max(1, free.length), out = [];
      for (const camp of this.mobs) {
        const mu = camp.unit; if (!mu || mu.alive) continue; const b = this.hmMob[team][camp.id]; if (!b) continue;      // 죽는 걸 못 봤으면 모름
        const eta = (b.est - this.t) / TPS, travel = Math.min(...free.map(a => dist(a, camp))) / Math.max(1, spd);
        const early = Math.max(0, eta - travel - X.slack), timing = clamp(1 - early / X.horizon, 0, 1);      // 도착이 부활과 맞을수록 1 · 너무 일찍이면 0
        if (timing < 0.05) continue;
        const v = this.campValue(team, mu, us, W, KA, lead) * this.hmCampMul(team, mu, true) * timing;
        out.push({ type: 'camp', m: camp, mu, x: camp.x, y: camp.y, v, cap: Math.max(1, Math.min(free.length, 2)), co: true, wait: true, k: v });
      }
      out.sort((a, p) => p.k - a.k).slice(0, X.maxWait).forEach(tg => targets.push(tg));
    },
    /* 스틸(상대가 사냥 중이고 마무리 직전) · 지난 판에서 본 상대의 몬스터 습관 */
    hmCampMul(team, mu, dead) {
      const X = H(); let m = 1; const t = mu.mobT;
      if (!dead && t && t.alive && t.team < 2 && t.team !== team) m *= 1 + X.steal * (1 - mu.hp / mu.maxHp);
      const I = this.intel[team];
      if (I && mu.mobDef) { const tot = Object.values(I.camp || {}).reduce((s, v) => s + v, 0); if (tot > 0) m *= 1 + X.intel.camp * ((I.camp[this.hmKey(1 - team, mu.mobDef, this.mobs)] || 0) / tot) * this.teamQ(team); }
      return m;
    },

    /* ---------- 상대의 약한 순간 ---------- */
    hmObs(team, e) {       // 상대 궁극기 충전을 읽는 오차: 판단력이 낮을수록 크고, 몇 초마다 갱신
      const c = this.hmView[team], o = c[e.id] || (c[e.id] = { at: -1e9, b: 0 });
      if (this.t - o.at > ticks(H().ult.refresh)) { o.at = this.t; o.b = (Math.random() * 2 - 1) * (1 - this.teamQ(team)) * H().ult.err; }
      return o.b;
    },
    hmVuln(e, team) {
      const X = H(); let v = 0;
      if (this.units.some(m => m.team === 3 && m.alive && m.mobT === e)) v += X.busy * (0.3 + 1 - e.hp / e.maxHp);      // 몬스터와 싸우는 중: 체력·시선이 팔려 있음
      if (e.f && e.f.ult && !e.f.ult.timed) v += X.ult.w * (1 - clamp((e.ultG || 0) + this.hmObs(team, e), 0, 100) / 100);      // 궁극기가 없을수록 부담이 적은 상대
      return v;
    },

    /* ---------- 상대 습관: 가장 즐겨 쓰는 제출 지점에 매복 ---------- */
    hmFoeDep(team) {       // 상대가 실제로 제출할 수 있는 구역(자기 본진 제외) 중, 습관이 있으면 그곳 · 없으면 상대 진영에서 가까운 곳
      const o = 1 - team, zs = this.depZones(o), I = this.intel[team], a = this.axis[o];
      const near = zs.reduce((p, z) => (Math.hypot(a.hx - p.x, a.hy - p.y) <= Math.hypot(a.hx - z.x, a.hy - z.y) ? p : z));
      if (!I || !I.dep) return near;
      const all = this.map.zones.filter(z => z.deposit), w = zs.map(z => I.dep[this.hmKey(o, z, all)] || 0), tot = w.reduce((x, y) => x + y, 0);
      if (tot <= 0) return near;
      const bi = w.indexOf(Math.max(...w));
      return w[bi] / tot >= H().intel.min * (1.3 - this.teamQ(team)) ? zs[bi] : near;      // 판단력이 높을수록 적은 표본으로도 확신
    },

    /* ---------- 스킬 조준 vs 회피 ----------
       스킬은 항상 나갑니다. 대상이 이동 중이고 반응할 시간이 있을 때만 '피할 수' 있고, 시전자 조준·예측이 그 확률을 깎습니다.
       양쪽 모두 프로게이머 능력치(조준=brain.whiff · 반응 sn.r · 위치선정 sn.p · 게임 이해 g)와 그때의 상황(거리·속도·진행 방향·교전·압박·직전 회피)에서 매번 계산합니다. */
    aimDodge(u, t, sk) {
      const X = H().aim, N = t.sn || {}, kind = sk.sfx || 'nuke', lim = CONFIG.brain.stat.limits.whiff;
      const vx = (t.x - t.px) * TPS, vy = (t.y - t.py) * TPS, sp = Math.hypot(vx, vy), spd = Math.max(1, this.eff(t, 'spd')), mob = clamp(sp / spd, 0, 1.3);
      if (mob < 0.05 || t.st.some(x => x.stun || x.root || x.cc || x.knock)) return 0;            // 서 있거나 제어 상태면 피할 수 없음
      const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, lat = Math.abs(dx * vy - dy * vx) / (d * (sp || 1));      // 1 = 옆으로 움직임(피하기 쉬움) · 0 = 다가오거나 멀어짐
      const aim = 1 - clamp((u.brain.whiff - lim[0]) / Math.max(1e-6, lim[1] - lim[0]), 0, 1);      // 시전자 조준력(능력치·폼·멘탈이 반영된 brain)
      const dq = clamp(0.5 + 0.2 * ((N.p || 0) + (N.r || 0)) + 0.3 * ((t.g != null ? t.g : 0.67) - 0.67), 0, 1);      // 대상의 회피 능력
      const react = X.react * (1.4 - dq), window = d / (X.speed[kind] || X.speed.nuke);      // 반응 시간 · 스킬이 도달하는 시간
      const can = clamp((window - react) / (react + X.edge), 0, 1);
      const eng = this.units.some(e => e.team === u.team && e !== u && e.alive && e.target === t) ? 1 : 0;      // 여러 명이 노리면 주의가 분산됨
      const busy = this.t - (t.hitT || -1e9) < ticks(X.busyS) ? 1 : 0, tired = this.t - (t.hmDodged || -1e9) < ticks(X.tiredS) ? X.tired : 0;
      const turn = clamp(t.hmTurn || 0, 0, 1);      // 방향을 자주 바꾸는 상대는 예측하기 어려움
      const press = this.hmPress ? this.hmPress(t) : 0, upress = this.hmPress ? this.hmPress(u) : 0;
      let ev = mob * (X.lat0 + (1 - X.lat0) * lat) * can * dq * (X.kind[kind] != null ? X.kind[kind] : 1) * (1 - X.distract * (eng + busy) / 2) * (1 - tired) * (1 - X.press * press);
      const lead = clamp(aim * (1 - X.jitter * turn) * (1 - X.press * upress), 0, 1);      // 이동 방향을 읽고 미리 쏘는 정도
      return clamp(ev * (1 - X.lead * lead), 0, X.max);
    },
    hmEvade(u, t, p) {   // 판정이 '회피'로 나면 이 시전자의 이 대상에 대한 효과를 잠시 막고, 대상이 옆으로 비킴
      (this.evades = (this.evades || []).filter(e => e.until >= this.t)).push({ src: u, t, until: this.t + ticks(H().aim.window) });
      t.hmDodged = this.t; const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, sd = Math.sign((t.x - t.px) * -dy + (t.y - t.py) * dx) || (Math.random() < 0.5 ? 1 : -1), st = Math.min(2.5, this.eff(t, 'spd') / TPS * 6), q = this.pushOut(t.x - dy / d * sd * st, t.y + dx / d * sd * st);
      t.x = q.x; t.y = q.y; this.emit({ type: 'dodge', src: t, from: u });
    },
    evaded(src, t) { const L = this.evades; return !!(L && L.length && src && L.some(e => e.src === src && e.t === t && e.until >= this.t)); },

    /* ---------- 경로: 몬스터 어그로를 돌아서 ---------- */
    hmAvoid(u, p) {
      if (u.team > 1 || !this.mobs.length) return p;
      const X = H().avoid, K = CONFIG.battle.map.core.ai.camp, cv = this.coreValue(u), g = u.goal, carry = clamp(cv / 2, 0, 1); let q = p;
      for (const camp of this.mobs) {
        const m = camp.unit; if (!m || !m.alive || (g && g.type === 'camp' && g.m === camp)) continue;
        const R = m.f.aggro + X.pad; if (dist(u, m) <= R * 0.7) continue;                       // 이미 안쪽이면 돌아가도 소용없음
        if (segDist(m.x, m.y, u.x, u.y, q.x, q.y) >= R) continue;
        const ease = this.campEase([u], this.power(u) * K.solo, m), danger = 1 - clamp((ease - K.easeLo) / (K.easeHi - K.easeLo), 0, 1);
        if ((X.free + X.carry * carry) * (0.4 + 0.6 * danger) < X.min) continue;
        const dx = q.x - u.x, dy = q.y - u.y, L2 = dx * dx + dy * dy || 1, tt = clamp(((m.x - u.x) * dx + (m.y - u.y) * dy) / L2, 0, 1), cx = u.x + dx * tt, cy = u.y + dy * tt;
        if (tt <= 0) continue;                                              // 몬스터에서 멀어지는 방향이면 피할 필요 없음
        let ax = cx - m.x, ay = cy - m.y, al = Math.hypot(ax, ay); if (al < 0.5) { ax = -dy; ay = dx; al = Math.hypot(ax, ay) || 1; }
        q = this.pushOut(m.x + ax / al * (R + 1), m.y + ay / al * (R + 1));
        if (Math.hypot(q.x - u.x, q.y - u.y) < 3) {                         // 우회점이 제자리면 얼어붙는다 → 원 둘레를 따라 목표 쪽으로 돈다
          const a0 = Math.atan2(u.y - m.y, u.x - m.x), at = a => ({ x: m.x + Math.cos(a) * (R + 2), y: m.y + Math.sin(a) * (R + 2) }), l = at(a0 + 0.6), r = at(a0 - 0.6);
          const w = Math.hypot(l.x - p.x, l.y - p.y) < Math.hypot(r.x - p.x, r.y - p.y) ? l : r; q = this.pushOut(w.x, w.y);
        }
      }
      return q;
    }
  });

  /* 몬스터가 죽는 걸 본 팀만 부활 시각을 압니다 · 이번 판 행동 기록 */
  const md = P.mobDown;
  P.mobDown = function (src, t) {
    const camp = t.mobDef;
    if (camp && this.hmMob) {
      [0, 1].forEach(tm => { if ((src && src.team === tm) || this.hmSees(tm, t.x, t.y)) this.hmMob[tm][camp.id] = { at: this.t, est: this.t + ticks(t.f.respawn + this.hmNoise(tm)) }; });
      if (src && src.team < 2) { const c = this.hab[src.team].camp, k = this.hmKey(src.team, camp, this.mobs); c[k] = (c[k] || 0) + 1; }
    }
    return md.apply(this, arguments);
  };
  const tp = P.teamPlan;
  P.teamPlan = function (team) {
    if (this.hab && this.hmT !== this.t) { this.hmT = this.t; for (const u of this.units) { if (u.team > 1 || !u.alive) continue; { const vx = u.x - u.px, vy = u.y - u.py, m = Math.hypot(vx, vy); if (m > 0.02) { const h = Math.atan2(vy, vx), dh = u.hmH == null ? 0 : Math.abs(Math.atan2(Math.sin(h - u.hmH), Math.cos(h - u.hmH))) / Math.PI; u.hmTurn = (u.hmTurn || 0) * 0.9 + dh * 0.1 * 6; u.hmH = h; } else u.hmTurn = (u.hmTurn || 0) * 0.97; } if (u.depAt && u.hmDep !== u.depAt) { u.hmDep = u.depAt; const d = this.hab[u.team].dep, z = this.map.zones.find(q => q.id === u.depAt), k = z ? this.hmKey(u.team, z, this.map.zones.filter(q => q.deposit)) : u.depAt; d[k] = (d[k] || 0) + 1; } else if (!u.depAt) u.hmDep = ''; } }
    return tp.apply(this, arguments);
  };
  const em = P.endMatch;
  P.endMatch = function () {
    const r = em.apply(this, arguments);
    if (this.res && this.hab) { this.res.habit = this.hab; if (this.hmLearn && typeof Game !== 'undefined' && Game.G) Human.learn(Game.G, this.teams, this.hab); }
    return r;
  };

  /* 경기 후: 상대 팀별 습관을 누적 (표본이 쌓이면 오래된 것부터 흐려짐) */
  globalThis.Human = {
    learn(g, teams, hab) {
      if (!g || !hab) return; const H0 = g.habits = g.habits || {}, k = H().intel.keep;
      teams.forEach((tm, i) => {
        const h = H0[tm.id] = H0[tm.id] || { n: 0, dep: {}, camp: {} };
        ['dep', 'camp'].forEach(f => { for (const id in h[f]) h[f][id] *= k; for (const id in hab[i][f]) h[f][id] = (h[f][id] || 0) + hab[i][f][id]; });
        h.n = h.n * k + 1;
      });
    }
  };
})();

/* ================================================================== */
/* ▼▼ engage (시간·점수 상황판단 + 상황별 교전·지원·무시·사전 방어) */
/* ================================================================== */
/* 모든 판단을 같은 눈금 — "점수 기대값" — 으로 계산해 팀 배정(assign)에서 서로 비교합니다. 고정 문턱(예: '체력 30% 이하면')은 없고,
   그때그때의 점수 차 · 남은 시간 · 남은 제출 지점/파손도 · 상대가 든 코어·위치 · 적/아군 전력·체력·거리 · 상대가 몬스터를 치는 중인지로 값이 정해집니다.
   ■ 시간·점수 읽기(egRead): 승률(evWp)·판 가름 민감도(lev)·태도(stance: +뒤처짐=공격적, −앞섬=지키기)를 연속값으로 계산해
       싸움의 값 · 죽음의 값 · 사전 방어의 값 · 팀 목표 전환 문턱(ForceFight/HuntCarrier) · 추격 허용 전력비 · 남은 시간 안에 제출할 수 있는 목표인지 에 모두 반영합니다.
   ■ 판단력 차이: 점수차·남은 시간을 읽는 눈이 판단력(evQ)·기존 mind.bias 만큼 어긋나고(낮을수록 크게),
       남은 보스 더미·시야 밖 적 같은 '앞날의 변수'는 판단력이 높을 때만 반영하며, 시간 계산에도 그만큼만 의지합니다.
   조절: CONFIG.mind.engage 에 아래 키만 적으면 덮어씁니다 (없으면 기본값).
     horizon 방어 가치를 보는 앞날(초) · tempoMul 킬/데스 시간 가치 배율 · lurk 시야 밖 적 의심 배율 · mateR/foeR 전투 전력 합산 반경 · hold 도착이 늦어도 의미 있는 싸움 지속(초)
     post 사전 방어 가치 배율 · support 아군 지원 가치 배율 · helpR 노리는 목표 곁 적 범위 · farmSec 몬스터 한 마리 잡는 시간(스케일)
     off  조각별 끄기 {hunt, posts, judge, huntEV, guard, time, mode}  (예: off: { judge: 1 }) */
(() => {
  const TPS = 1000 / CONFIG.battle.tickMs, ticks = s => Math.max(1, Math.round(s * TPS));
  const { dist, clamp, lerp } = Util;
  const half = v => clamp(0.5 + 0.5 * v, 0, 1), ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const carried = e => (e.carry || []).reduce((q, k) => q + k.value, 0);
  const gOf = u => (u.g != null ? u.g : 0.67);
  const HK = () => CONFIG.mind.grade.hunt;
  const EG = () => Object.assign({ horizon: 30, tempoMul: 1.5, lurk: 0.6, mateR: 40, foeR: 30, hold: 10, post: 1, support: 1, helpR: 26, farmSec: 6, off: {} }, CONFIG.mind.engage || {});
  const P = Battle.prototype;

  Object.assign(P, {
    /* ---------- 시간·점수 읽기 ---------- */
    egRead(team, u) {
      const X = CONFIG.mind.ev, S = this.sit[team] || {}, q = u && u.sn ? this.evQ(u) : (this.rkQ ? this.rkQ(team) : 0.5), bias = u && u.mind ? u.mind.bias : (S.bias || 0);
      const left = this.clock().left, lead = this.score[team] - this.score[1 - team], sd = this.sudden ? X.sigSd : X.sig0 + X.sigT * left;
      const sw = this.sudden ? 0 : this.swing(team, left);
      const leadE = lead + bias * sd, leftE = Math.max(0, left * (1 + 0.6 * bias));                                   // 읽는 눈이 어긋난 만큼 점수차·남은 시간을 틀리게 어림
      const wp = 1 / (1 + Math.exp(-leadE / (sd + 0.5 * sw * ramp(q, 0.3, 0.8))));                                      // 남은 보스 더미 같은 변수는 판단력이 높을 때만 승률의 불확실성에 반영
      return { wp, lev: 4 * wp * (1 - wp), stance: clamp(1 - 2 * wp, -1, 1), left: leftE, q };
    },
    egEdge(team, base) { if (EG().off.mode) return base; const R = this.egRead(team); return base - 0.35 * R.stance * (0.4 + 0.6 * R.lev); },    // 팀 목표 문턱: 뒤처질수록·판이 팽팽할수록 낮아짐
    /* 지금 이 목표로 가서 점수를 내기까지 시간이 남아 있는가 (0~1): 갔다가 제출 지점까지 가는 시간 ≤ 남은 시간 */
    egFeas(u, x, y, work) {
      const zs = this.depZones(u.team); if (this.sudden || EG().off.time || !zs.length) return 1;
      const R = this.egRead(u.team, u); let dz = 1e9; for (const z of zs) dz = Math.min(dz, Math.hypot(x - z.x, y - z.y));
      const spd = Math.max(0.5, this.eff(u, 'spd') * TPS), cyc = (dist(u, { x, y }) + dz) / spd + work + CONFIG.battle.map.core.deposit.channelSec;
      return lerp(1, clamp((R.left - cyc) / (0.6 * cyc + 1), 0, 1), 0.35 + 0.65 * R.q);                                   // 판단력이 낮으면 시간 계산에 덜 의지
    },

    /* 한 명이 1초에 내는 점수: 이번 판의 실제 득점 속도와, 지금 몬스터를 잡았을 때 AI 자신의 가치 눈금(기회비용) 중 큰 쪽 */
    egRate(team) {
      const k = this.egRt || (this.egRt = {}), c = k[team]; if (c && c.t === this.t) return c.v;
      const n = Math.max(1, this.units.filter(u => u.team < 2 && !u.struct).length), real = (this.score[0] + this.score[1] + 1.5) / (this.t / TPS + 45) / n;
      const v = Math.max(real, (this.egOpp && this.egOpp[team]) || 0); k[team] = { t: this.t, v }; return v;
    },
    egReal() { const n = Math.max(1, this.units.filter(u => u.team < 2 && !u.struct).length); return (this.score[0] + this.score[1] + 1.5) / (this.t / TPS + 45) / n; },      // 실제로 난 점수 속도 (앞으로 몰려올 점수 추정용)
    egRespawn(e) { const R = this.dr || this.cfg.respawn; return Math.min(R.max, R.base + R.perDeath * (e.deaths || 0)); },
    egBack(e) { const a = this.axis && this.axis[e.team]; return a ? dist(e, { x: a.hx, y: a.hy }) / Math.max(0.5, this.eff(e, 'spd') * TPS) : 0; },

    /* ---------- 내가 e 와 싸우면: 승률(p) · 걸리는 시간(T) · 도착 시간(tArr) ---------- */
    egFight(u, e) {
      const X = EG(), H = HK(), team = u.team, S = this.sit[team] || {}, bias = u.mind ? u.mind.bias : (S.bias || 0);
      let mp = this.power(u), fp = this.power(e), known = 1, alive = 1;
      for (const o of this.units) {
        if (!o.alive || o.struct || o.team > 1 || o === u || o === e || this.gone(o)) continue;
        const d = dist(o, e);
        if (o.team === team) { if (d <= X.mateR) mp += this.power(o) * clamp(1.2 - d / X.mateR * 0.8, 0.35, 1); }
        else { alive++; if (this.knows(team, o) && !this.hidden(o)) { known++; if (d <= X.foeR) fp += this.power(o) * clamp(1.2 - d / X.foeR * 0.8, 0.35, 1); } }
      }
      const R0 = this.ringR0(), ax = this.axis && this.axis[e.team], unseen = Math.max(0, alive - known);
      if (unseen && ax) fp += unseen * (fp / Math.max(1, known)) * X.lurk * half(u.sn ? u.sn.j : 0) * clamp(1 - dist(e, { x: ax.hx, y: ax.hy }) / R0, 0.05, 1);      // 보이지 않는 적: 상대 본진 가까이일수록 근처에 있을 법함 (판단력이 높을수록 의심)
      if (this.hmVuln) fp /= 1 + 0.5 * this.hmVuln(e, team);                                                                                  // 몬스터를 치는 중이면 시선·체력이 팔려 있다
      const r = Math.max(0.05, mp / Math.max(0.05, fp)) * (1 + bias), p = 1 / (1 + Math.exp(-H.k * Math.log(r)));
      const spd = Math.max(0.5, this.eff(u, 'spd') * TPS), tArr = Math.max(0, dist(u, e) - ((u.role && u.role.range) || 6)) / spd;
      return { p, mp, fp, tArr, T: tArr + 2 + 4 * clamp(fp / Math.max(0.05, mp), 0.3, 2) };
    },
    /* 내가 죽으면 잃는 점수: 돌아올 때까지의 시간 가치 + 들고 있던 코어 중 상대가 주워 가는 몫. 앞서 있을수록 잃기 싫고, 뒤처질수록 감수한다 */
    egDeath(u, rate) {
      const R = this.egRead(u.team, u);
      return ((this.egRespawn(u) + this.egBack(u)) * rate * EG().tempoMul + this.coreValue(u) * 0.5) * clamp(1 - 0.5 * R.stance * (0.4 + 0.6 * R.lev), 0.5, 1.5);
    },

    /* ---------- e 를 쓰러뜨리면 우리 팀이 얻는 점수 ---------- */
    egKill(team, e, us, targets, rate, KA, u) {
      const X = EG(), R = this.egRead(team, u), cv = carried(e), foes = this.foesOf(team);
      const mine = us.filter(a => dist(a, e) <= X.mateR).length, theirs = foes.filter(o => o !== e && dist(o, e) <= X.foeR).length, share = (mine + 0.5) / (mine + theirs + 1);
      let press = (this.egRespawn(e) + this.egBack(e)) * rate * X.tempoMul, deny = 0;                                                            // press: 시간·주도권 / deny: 점수를 막는 값
      if (cv > 0) {                                                                                                                              // 코어를 든 적: 제출을 막고, 떨군 코어를 주워 쓴다
        const zs = this.depZones(1 - team); let zz = null, dz = 1e9; for (const z of zs) { const d = dist(e, z); if (d < dz) { dz = d; zz = z; } }
        let pDep = zz ? clamp(1 - dz / (this.ringR0() * 1.4), 0.25, 0.95) : 0.5;                                                                   // 제출 지점에 가까울수록 곧 낸다
        if (e.depProg > 0) pDep = Math.max(pDep, 0.6 + 0.4 * clamp(e.depProg, 0, 1));                                                                // 이미 제출 중이면 거의 확정
        deny += cv * (zz ? this.depMul(zz, 1 - team) : 1) * pDep + cv * share * (1 - pDep) * 0.7;
      }
      for (const m of this.units) if (m.team === 3 && m.alive && m.mobT === e) { press += (m.f.cores || 0) * (KA.coreMul || 1) * share; break; }     // 몬스터를 치는 중: 마무리 직전의 몫을 가로챈다
      for (const tg of targets) if ((tg.type === 'camp' || tg.type === 'core') && dist(tg, e) <= X.helpR) press += tg.v * 0.5 * clamp(1.2 - dist(tg, e) / X.helpR, 0.2, 1);     // 우리가 노리는 목표 곁의 적
      for (const a of us) {                                                                                                                      // 아군 구하기: 지금 e 에게 맞고 있는 아군이 질 확률 × 그 아군을 잃는 값
        if (!(a.hitBy === e && this.t - a.hitT < ticks(2)) && e.target !== a) continue;
        let mp = this.power(a), fp = this.power(e);
        for (const o of us) if (o !== a && dist(o, a) <= X.mateR) mp += this.power(o) * clamp(1.2 - dist(o, a) / X.mateR * 0.8, 0.35, 1);
        for (const o of foes) if (o !== e && dist(o, a) <= X.foeR) fp += this.power(o);
        deny += X.support * (1 / (1 + Math.pow(mp / Math.max(0.05, fp), 2))) * (carried(a) * 0.7 + (this.egRespawn(a) + this.egBack(a)) * rate * X.tempoMul);
      }
      const lv = 0.4 + 0.6 * R.lev;                                                                                                              // 뒤처질수록 압박의 값↑ / 앞서면 ↓ (코어를 막는 값은 앞설 때 오히려 ↑)
      return deny * clamp(1 - 0.3 * R.stance * lv, 0.8, 1.3) + press * clamp(1 + 0.9 * R.stance * lv, 0.4, 1.9);
    },

    egCrit(team, z) {                                      // 제출 지점 하나가 뚫리면 얼마나 아픈가: 남은 지점이 적을수록, 이미 많이 깎였을수록 ↑
      const all = this.map.zones.filter(q => q.deposit && q.base === team).length || 1, left = this.ownZones(team).length || 1;
      return (all / left) * (1 + (z.hp ? clamp((z.taken || 0) / z.hp, 0, 1) : 0));
    },
    /* 미리 지키러 가는 목표(길목): 상대가 들고 있는/들고 올 것으로 보이는 점수를 지점별로 나눠 계산 × 지점의 급함 × 지금 지켜야 하는 형세인가 */
    egPosts(team, us, free, W, KA, lead, targets) {
      const X = EG(), zs = this.ownZones(team).filter(z => !z.locked); if (!zs.length || !free.length || this.sudden) return;
      const ft = 1 - team, foeAll = this.units.filter(e => e.team === ft && e.alive && !e.struct); if (!foeAll.length) return;
      const Rd = this.egRead(team), R = this.rk[team] || {}, rate = this.egReal(), H = Math.min(X.horizon, Math.max(8, Rd.left));
      const Sf = this.sit[ft] || {}, urgF = 1 + Math.max(0, Sf.need || 0), known = this.foesOf(team), ax = this.axis[ft];
      const wz = (x, y) => { const w = zs.map(z => Math.exp(-dist(z, { x, y }) / 45)), s = w.reduce((a, b) => a + b, 0) || 1; return w.map(q => q / s); };
      const hand = zs.map(() => 0); let seen = 0;
      for (const e of known) { const c = carried(e); if (c > 0) { seen += c; wz(e.x, e.y).forEach((q, i) => { hand[i] += c * q; }); } }
      const unseen = Math.max(0, (R.ep || 0) - seen), pt = R.pt && R.unseen >= 1 ? R.pt : { x: ax.hx, y: ax.hy };
      wz(pt.x, pt.y).forEach((q, i) => { hand[i] += unseen * q; });                                                                              // 시야 밖에서 주운 걸로 추정되는 코어
      const inflow = rate * foeAll.length * H * 0.5 * urgF; wz(ax.hx, ax.hy).forEach((q, i) => { hand[i] += inflow * q; });                      // 앞으로 새로 들고 올 몫
      const defend = clamp(1 - 0.8 * Rd.stance * (0.4 + 0.6 * Rd.lev), 0.4, 1.8);                                                                // 앞설수록 지키고, 뒤처질수록 공격에 힘을 쏟는다
      const avgP = free.reduce((s, a) => s + this.power(a), 0) / free.length, foeP = known.reduce((s, e) => s + this.power(e), 0) || avgP * 0.7;
      const pit = this.map.zones.find(q => q.hub) || zs[0], pts = this.egPt || (this.egPt = {});
      zs.forEach((z, i) => {
        const v = hand[i] * this.egCrit(team, z) * (W.post || 1) * X.post * defend; if (v < 0.05) return;
        let p = pts[z.id]; if (!p) { const l = dist(pit, z) || 1, d = CONFIG.battle.map.core.ai.guardOff, q = this.pushOut(z.x + (pit.x - z.x) / l * d, z.y + (pit.y - z.y) / l * d); p = pts[z.id] = { x: q.x, y: q.y, r: 8 }; }
        const mateP = us.reduce((s, a) => s + (dist(a, z) <= 40 ? this.power(a) : 0), 0);
        targets.push({ type: 'intercept', post: true, z, pt: p, x: p.x, y: p.y, v, foeP: foeP * (1 + 0.5 * (hand[i] > 0)), mateP, cap: clamp(Math.ceil(foeP / Math.max(1, avgP) * 0.8), 1, 2), co: false });
      });
    },
    egTargets(team, us, free, W, KA, lead, targets) {
      if (!free.length) return;
      const OFF = EG().off, X = EG(), foes = this.foesOf(team), avgP = free.reduce((s, a) => s + this.power(a), 0) / free.length;
      /* 기회비용 = 지금 몬스터를 잡으러 갔을 때 1초당 얻는 점수 (AI 자신의 가치 눈금) — 싸우는 시간은 이만큼의 손해 */
      const opp = this.egOpp || (this.egOpp = [0, 0]); opp[team] = 0;
      for (const tg of targets) if (tg.type === 'camp') { const spd = Math.max(0.5, Math.min(...free.map(a => this.eff(a, 'spd') * TPS))), t = Math.min(...free.map(a => dist(a, tg))) / spd + X.farmSec; opp[team] = Math.max(opp[team], tg.v / t); }
      if (this.egRt && this.egRt[team]) this.egRt[team].t = -1;
      const rate = this.egRate(team);
      if (!OFF.time) for (const tg of targets) if (tg.type === 'core') tg.v *= Math.max(...free.map(a => this.egFeas(a, tg.x, tg.y, 0)));        // 남은 시간 안에 제출 못 할 코어는 값이 깎인다
      const cands = [];
      if (!OFF.hunt) for (const e of foes) {
        const v = this.egKill(team, e, us, targets, rate, KA); if (v < 0.05) continue;
        cands.push({ e, v, k: v - Math.min(...free.map(a => dist(a, e))) / 150 });
      }
      cands.sort((a, b) => b.k - a.k).slice(0, 3).forEach(c => {
        const fp = foes.reduce((s, o) => s + (dist(o, c.e) <= X.foeR ? this.power(o) : 0), 0);
        targets.push({ type: 'hunt', e: c.e, x: c.e.x, y: c.e.y, v: c.v * clamp(W.kill, 0.6, 1.6), cap: clamp(Math.ceil(fp * 1.1 / Math.max(1, avgP)), 1, Math.min(3, free.length)), eg: 1 });
      });
      if (!OFF.posts) this.egPosts(team, us, free, W, KA, lead, targets);
    },

    /* ---------- 싸움 중이 아닐 때: 눈앞의 적을 쫓을 만한가? 아니면 하던 일을 한다(무시) ----------
       하던 일(몬스터·코어)을 접고 싸웠을 때의 기대값이 음수이면 몇 초간 그 적을 무시. 이미 사거리 안이거나 나를 때린 적은 건드리지 않는다 */
    egJudge(u) {
      if (EG().off.judge) return;
      const g = u.goal; if (!g || !(g.type === 'camp' || g.type === 'core' || g.type === 'join')) return;
      if (this.coreValue(u) >= ((CONFIG.mind.chase && CONFIG.mind.chase.minVal) || 2)) return;
      const KA = CONFIG.battle.map.core.ai, rate = this.egRate(u.team), us = this.teamUnits(u.team), reach = this.aggro(u) + 8;
      for (const e of this.foesOf(u.team)) {
        const d = dist(u, e); if (d > reach || d <= ((u.role && u.role.range) || 6) + 2) continue;
        if (u.hitBy === e && this.t - u.hitT < ticks(2)) { if (u.ignore && u.ignore.e === e) u.ignore = null; continue; }
        const f = this.egFight(u, e), net = f.p * this.egKill(u.team, e, us, [], rate, KA, u) - (1 - f.p) * this.egDeath(u, rate) - f.T * rate;
        if (net < 0) u.ignore = { e, until: this.t + ticks(2) };
      }
    },
    /* 호위가 붙은 운반자도 쫓을 만한가: 고립 여부 대신 '우리 추격조 전력 ÷ 그 운반자+곁의 적 전력'이 요구 비율을 넘는가. 요구 비율은 형세(뒤처질수록 낮음)로 움직인다 */
    egChaseOk(team, e, us, foes, X) {
      const mine = us.reduce((s, a) => s + (this.coreValue(a) <= X.maxOwn && dist(a, e) <= X.reach ? this.power(a) : 0), 0);
      const theirs = foes.reduce((s, o) => s + (o === e || dist(o, e) <= X.isoR ? this.power(o) : 0), 0), R = this.egRead(team);
      return mine >= theirs * clamp(1.25 - 0.4 * R.stance * (0.4 + 0.6 * R.lev), 0.8, 1.6);
    }
  });

  /* ----- 기존 판단에 연결 ----- */
  const hc0 = P.hmCampTargets;
  P.hmCampTargets = function (team, us, free, W, KA, lead, targets) { if (hc0) hc0.apply(this, arguments); if (!this.duel) this.egTargets(team, us, free, W, KA, lead, targets); };

  const hv0 = P.huntEV;                                  // 쫓을 때: 이득 = 이길 확률 × 늦지 않게 도착할 가능성 / 손해 = 질 확률 × 내가 죽는 값 (같은 점수 눈금)
  P.huntEV = function (u, e) {
    if (this.duel || EG().off.huntEV) return hv0.apply(this, arguments);
    const f = this.egFight(u, e), g = gOf(u), read = clamp((g - 0.2) / 0.6, 0, 1), esc = this.foeState(e, g).esc ? 1 - HK().escCut * read : 1;
    return { p: f.p, gain: clamp(f.p * esc / (1 + f.tArr / EG().hold), 0, 1), loss: (1 - f.p) * this.egDeath(u, this.egRate(u.team)) };
  };

  const is0 = P.interceptScore;                          // 사전 방어 길목: 내가 막아낼 확률 × 막을 가치 − 거리
  P.interceptScore = function (u, tg, dd) {
    if (!tg.post) return is0.apply(this, arguments);
    if (this.coreSlots(u) >= 1) return -1e3;
    const mp = this.power(u) + tg.mateP, pStop = 1 / (1 + Math.pow(tg.foeP / Math.max(0.05, mp), 2)), bias = u.mind ? u.mind.bias : 0;
    return tg.v * pStop * (1 + bias) - dd / CONFIG.battle.map.core.ai.distDiv;
  };

  const gt0 = P.guardTargets;                            // 반응형 방어도 지점의 급함(남은 지점 수 · 파손도)을 곱한다
  P.guardTargets = function (team, enemies, targets) {
    const n0 = targets.length; gt0.apply(this, arguments);
    if (!this.duel) for (let i = n0; i < targets.length; i++) { const t = targets[i]; if (t.type === 'guard' && t.z) t.v *= this.egCrit(team, t.z) * EG().post; }
  };
  const gs0 = P.guardScore;                              // 제출이 끝나기 전에 도착할 수 있는지를 문턱이 아니라 연속값으로
  P.guardScore = function (u, tg, dd, div) {
    if (this.duel || EG().off.guard) return gs0.apply(this, arguments);
    const D = CONFIG.mind.guard; if (this.coreValue(u) >= 2) return -1e3;
    const late = dd / Math.max(0.5, this.eff(u, 'spd') * TPS) - (tg.eta + CONFIG.battle.map.core.deposit.channelSec), feas = clamp(1 - Math.max(0, late) / (D.slack + 3), 0, 1);
    if (feas <= 0) return -1e3;
    return tg.v * 2 * this.egFight(u, tg.e).p * feas - dd / div;
  };

  const cp0 = P.campPersonal;                            // 몬스터를 잡고 제출까지 갈 시간이 남았는가: 늦은 시각에는 먼 몬스터의 값이 깎인다
  P.campPersonal = function (u, tg, KA) {
    const sc = cp0.apply(this, arguments); if (this.duel || this.sudden || EG().off.time) return sc;
    return sc > 0 ? sc * this.egFeas(u, tg.x, tg.y, EG().farmSec) : sc;
  };

  const act0 = P.act;                                    // 몇 번에 한 번만 판단 (비용·떨림 방지)
  P.act = function (u) {
    if (!this.duel && u.team < 2 && !u.struct && u.alive && this.t >= (u.egAt || 0)) { u.egAt = this.t + ticks(0.5); this.egJudge(u); }
    return act0.apply(this, arguments);
  };
})();


/* ================================================================== */
/* ▼▼ point (3대3·5대5 점령전 엔진 · AI) */
/* ================================================================== */
/* ================================================================== */
/* point.js — 점령전(3대3 리그): 엔진 확장 + 전투 AI
   · 규칙은 CONFIG.point (점령 속도·통제율·연장전·부활), 맵은 config.js 의 buildPointMap
   · 올림픽(5대5)·2대2 투기장은 기존 엔진 그대로이고, 이 파일은 맵 mode === 'point' 일 때만 동작합니다
   · AI: 고정 문턱값 없이 '지점 가치 · 교전 승산 · 회복 가치 · 재집결 가치'를 연속 점수로 비교합니다 (선수 등급 u.g · 감각 u.sn · brain 이 정확도·성향을 정함) */
/* ================================================================== */
(() => {
  const TPS = 1000 / CONFIG.battle.tickMs, ticks = s => Math.max(1, Math.round(s * TPS));
  const { dist, clamp, lerp } = Util;
  const P = Battle.prototype, CP = () => CONFIG.point;
  const ramp = (v, lo, hi) => clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1);
  const sig = x => 1 / (1 + Math.exp(-x));
  const pOf = (a, b) => sig(CP().ai.pLog * Math.log((a + 0.05) / (b + 0.05)));      // 전력 a 가 b 를 이길 확률 (로그 비율의 시그모이드)
  const DK = { point: '점령', engage: '교전', assist: '합류', pick: '적진 견제', pack: '회복팩', spawn: '스폰 회복', rally: '재집결' };      // 디버그 로그용 선택지 이름

  /* ---------- 거리장: 지점·회복팩·스폰·우회로 첫 지점에서 각 칸까지의 걸어서 거리 ---------- */
  function field(b, x, y) {
    const N = b.nav, nx = N.nx, ny = N.ny, d = new Float64Array(nx * ny).fill(1e9), heap = [];
    const cell = (px, py) => Math.max(0, Math.min(ny - 1, Math.floor(py / N.cs))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(px / N.cs)));
    let s = cell(x, y);
    if (N.blocked[s]) { const cx = s % nx, cy = (s / nx) | 0; let done = false; for (let r = 1; r < 8 && !done; r++) for (let j = -r; j <= r && !done; j++) for (let i = -r; i <= r; i++) { const a = cx + i, c = cy + j; if (a < 0 || c < 0 || a >= nx || c >= ny) continue; if (!N.blocked[c * nx + a]) { s = c * nx + a; done = true; break; } } }
    const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    d[s] = 0; push([0, s]);
    while (heap.length) {
      const [g, c] = pop(); if (g > d[c]) continue;
      const cx = c % nx, cy = (c / nx) | 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue; const a = cx + i, e = cy + j; if (a < 0 || e < 0 || a >= nx || e >= ny) continue;
        const n = e * nx + a; if (N.blocked[n]) continue; if (i && j && (N.blocked[cy * nx + a] || N.blocked[e * nx + cx])) continue;
        const ng = g + (i && j ? 1.414 : 1); if (ng < d[n]) { d[n] = ng; push([ng, n]); }
      }
    }
    return d;
  }
  function fd(b, f, x, y) {
    const N = b.nav, cx = Math.max(0, Math.min(N.nx - 1, Math.floor(x / N.cs))), cy = Math.max(0, Math.min(N.ny - 1, Math.floor(y / N.cs)));
    let v = f[cy * N.nx + cx]; if (v < 1e8) return v * N.cs;
    for (let r = 1; r < 5; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = cx + i, c = cy + j; if (a < 0 || c < 0 || a >= N.nx || c >= N.ny) continue; const w = f[c * N.nx + a]; if (w < 1e8) return (w + r * 1.2) * N.cs; }
    return 1e3;
  }

  Object.assign(P, {
    /* ---------- 초기화 ---------- */
    ptInit() {
      const K = CP(), z = this.map.zones.find(q => q.point), W = this.cfg.arena.w;
      this.pp = { z, owner: -1, capT: -1, prog: 0, meter: [0, 0], on: [[], []], contest: false, ot: false, otAt: 0, winner: -1, lockAt: ticks(K.lockSec), opened: false, caps: [0, 0], holdT: [0, 0], contT: 0, otT: 0, firstCap: null, lastGain: [0, 0], smp: 0, sec: 0, rate: 0 };
      this.rec.pp = { s: [], caps: [], contest: [], wipes: [], ots: [] };
      this.rec.wipes = this.rec.pp.wipes;
      const F = { point: field(this, z.x, z.y), pod: this.map.pods.map(p => field(this, p.x, p.y)), spawn: [0, 1].map(t => field(this, this.axis[t].hx, this.axis[t].hy)), wp: {} };
      (this.map.routes || []).forEach(r => [0, 1].forEach(t => { F.wp[r.id + t] = r.wp[t].map(p => field(this, p.x, p.y)); }));
      this.pf = F; this.W = W;
      this.ptSitAt = [-1, -1]; this.ptS = [null, null];
      this.map.pods.forEach(p => { p.readyAt = 0; });
    },
    inSafe(team, x, y, pad) { const s = this.map.safe && this.map.safe[team]; pad = pad || 0; return !!s && x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad; },

    /* ---------- 매 틱: 부활 · 회복팩 · 스폰 회복 · 점령 ---------- */
    ptTick() {
      const K = CP(), pp = this.pp, z = pp.z, M = this.map;
      for (const u of this.units) {
        if (u.team > 1 || u.struct) continue;
        if (!u.alive && u.respawnAt && this.t >= u.respawnAt) { u.respawnAt = 0; this.respawn(u); }
        else if (u.alive && this.inSafe(u.team, u.x, u.y) && u.hp < u.maxHp) this.recover(u, u.maxHp * K.safeHeal / TPS);
      }
      for (const p of M.pods) {
        if (this.t < p.readyAt) continue;
        const u = this.units.find(x => x.team < 2 && !x.struct && x.alive && !this.gone(x) && x.hp < x.maxHp * 0.97 && Math.hypot(x.x - p.x, x.y - p.y) <= 3.6);
        if (!u) continue;
        p.readyAt = this.t + this.sec(p.cd);
        this.heal(u, u, u.maxHp * p.heal, '회복 장치'); this.emit({ type: 'aoe', x: p.x, y: p.y, radius: 6, color: '#34d399' }); this.emit({ type: 'pod', pod: p, unit: u });
      }
      for (const tm of [0, 1]) if (this.t % 10 === 3) this.ptRead(tm, true);
      if (this.ptDbgOn()) {
        const D = CP().debug;
        if (!pp.dbgHead) { pp.dbgHead = true; this.ptDbg('dbgE', `<b>디버그 로그 ON</b> — 팀 요약 ${D.team}초마다 · 선택이 바뀌면 즉시 · 마지막 교전 후 ${D.stall}초 이상이면 교착으로 보고 유닛 점수를 ${D.unit}초마다 출력 (CONFIG.point.debug 로 조절)`); }
        if (this.t % ticks(D.team) === 7) this.ptDbgTeam();
      }
      if (this.t % 10 === 5 && this.units.some(x => x.team < 2 && !x.struct && x.alive && this.t - (x.hitT || -1e9) < ticks(1.2))) pp.lastFight = this.t;
      const on = [[], []];
      for (const u of this.units) if (u.team < 2 && u.alive && !u.struct && !this.gone(u) && Math.hypot(u.x - z.x, u.y - z.y) <= z.r) { on[u.team].push(u); u.onT = (u.onT || 0) + 1; }
      pp.on = on; pp.contest = on[0].length > 0 && on[1].length > 0;
      if (this.t < pp.lockAt) { this.score[0] = this.score[1] = 0; this.ptSample(); return; }
      if (!pp.opened) { pp.opened = true; this.emit({ type: 'point', phase: 'open' }); }
      const gain = [0, 0];
      let T = -1; if (!pp.contest) T = on[0].length ? 0 : on[1].length ? 1 : -1;
      if (T >= 0) {
        const k = Math.min(K.rate.length - 1, on[T].length), rate = K.rate[k] / TPS; pp.rate = K.rate[k];
        const credit = v => on[T].forEach(u => { u.dpts = (u.dpts || 0) + v / on[T].length; });
        if (pp.owner === T) {
          if (pp.capT !== -1 && pp.prog > 0) { const d = Math.min(pp.prog, rate * K.revert); pp.prog -= d; credit(d); if (pp.prog <= 0) { pp.prog = 0; pp.capT = -1; } }
        } else if (pp.capT !== T && pp.prog > 0) { const d = Math.min(pp.prog, rate * K.revert); pp.prog -= d; credit(d); if (pp.prog <= 0) { pp.prog = 0; pp.capT = -1; } }
        else {
          pp.capT = T; pp.prog += rate; credit(rate);
          if (pp.prog >= 100) this.ptCapture(T);
        }
      } else if (!pp.contest && pp.prog > 0) { pp.prog = Math.max(0, pp.prog - K.decay / TPS); if (pp.prog <= 0) pp.capT = -1; }
      if (pp.owner >= 0) {
        const o = pp.owner; pp.holdT[o]++;
        const hs = !pp.contest ? 1 : (on[o].length > on[1 - o].length ? K.holdContest : 0);   // 교착이어도 점령한 팀의 인원이 더 많으면 조금 오름
        if (hs > 0) { const d = Math.min(100 - pp.meter[o], K.hold * hs / TPS); pp.meter[o] += d; gain[o] = d; pp.lastGain[o] += d; if (on[o].length) on[o].forEach(u => { u.dpts = (u.dpts || 0) + d / on[o].length; }); }
      }
      if (pp.contest) pp.contT++;
      for (const t of [0, 1]) this.score[t] = pp.meter[t];
      for (const t of [0, 1]) if (pp.meter[t] >= 100) {
        const threat = on[1 - t].length > 0 || (pp.capT === 1 - t && pp.prog > 0);
        if (threat) { if (!pp.ot) { pp.ot = true; pp.otAt = this.t; this.rec.pp.ots.push({ t: this.t, team: t }); this.emit({ type: 'point', phase: 'ot', team: t }); } }
        else { this.ptWin(t); return; }
      }
      if (pp.ot) pp.otT++;
      this.ptSample();
      if (this.t >= ticks(K.maxSec)) {
        const m = pp.meter, hp = [0, 1].map(i => this.units.filter(u => u.team === i && !u.struct).reduce((s, u) => s + u.hp, 0));
        this.ptWin(Math.abs(m[0] - m[1]) > 0.5 ? (m[0] > m[1] ? 0 : 1) : pp.owner >= 0 ? pp.owner : hp[0] >= hp[1] ? 0 : 1);
      }
    },
    ptCapture(T) {
      const pp = this.pp, prev = pp.owner;
      pp.owner = T; pp.prog = 0; pp.capT = -1; pp.caps[T]++;
      pp.on[T].forEach(u => { u.caps = (u.caps || 0) + 1; });
      if (pp.ot) { pp.ot = false; const o = 1 - T; pp.meter[o] = Math.min(pp.meter[o], 99); }
      if (!pp.firstCap) pp.firstCap = { t: this.t, team: T };
      this.rec.pp.caps.push({ t: this.t, team: T, prev, n: pp.on[T].length, m: pp.meter.map(Math.round) });
      this.rec.flips.push({ t: this.t, team: T, why: prev < 0 ? 'first' : 'capture' });
      this.emit({ type: 'point', phase: 'capture', team: T, first: prev < 0 });
      this.emit({ type: 'aoe', x: pp.z.x, y: pp.z.y, radius: pp.z.r, color: CONFIG.ui.teamColors[T] });
    },
    ptWin(t) { this.pp.winner = t; this.score[t] = Math.max(this.score[t], this.pp.meter[t]); this.emit({ type: 'point', phase: 'win', team: t }); this.endMatch(); },
    ptSample() {
      const K = CP(), pp = this.pp;
      if (this.t % ticks(K.sample) !== 0) return;
      const n = pp.on, R = this.rec.pp;
      R.s.push([Math.round(this.t / TPS), +pp.meter[0].toFixed(1), +pp.meter[1].toFixed(1), pp.owner, n[0].length, n[1].length, +pp.prog.toFixed(1), pp.capT, this.units.filter(u => u.team === 0 && u.alive).length, this.units.filter(u => u.team === 1 && u.alive).length]);
      for (const t of [0, 1]) if (pp.lastGain[t] > 0) { this.rec.pts.push({ t: this.t, team: t, pts: +pp.lastGain[t].toFixed(2), why: 'hold' }); pp.lastGain[t] = 0; }
      if (pp.contest) R.contest.push(this.t);
    },
    ptState() { const pp = this.pp; return pp.contest ? 'contest' : pp.ot ? 'ot' : this.t < pp.lockAt ? 'lock' : pp.capT >= 0 ? 'capturing' : pp.owner >= 0 ? 'held' : 'neutral'; },

    /* ---------- 디버그 로그 (CONFIG.point.debug.on) — 전투 로그 칸에 AI 판단을 출력 ---------- */
    ptDbgOn() { const D = CP().debug; return !!(D && D.on && this.onEvent && this.pt); },
    ptDbg(cat, html) { this.emit({ type: 'dbg', cat, html: `<span class="lt">${(this.t / TPS).toFixed(1)}s</span> ${html}` }); },
    ptDbgName(u) { return `<b style="color:${CONFIG.ui.teamColors[u.team]}">${(u.ch && u.ch.name) || (u.f && u.f.name) || u.id}</b>`; },
    ptDbgTeamName(tm) { return `<b style="color:${CONFIG.ui.teamColors[tm]}">${(this.teams[tm] && this.teams[tm].name) || ('팀' + tm)}</b>`; },
    ptDbgIdle() { const pp = this.pp; return this.t < pp.lockAt ? 0 : (this.t - (pp.lastFight || pp.lockAt || 0)) / TPS; },
    /* 팀 상황 요약: 지점 상태 · 통제율 · 마지막 교전 후 시간 + 팀별 생존·전력·긴급도·부활 대기·유닛별 현재 선택 */
    ptDbgTeam() {
      const pp = this.pp, D = CP().debug, idle = this.ptDbgIdle(), stall = this.t >= pp.lockAt && idle >= D.stall;
      const ST = { contest: '양 팀 교착', ot: '연장전', lock: '개방 전', capturing: '점령 진행', held: '점유 중', neutral: '중립' };
      let h = `<b>[${ST[this.ptState()]}]</b> 소유 ${pp.owner < 0 ? '없음' : this.ptDbgTeamName(pp.owner)} · 점령도 ${pp.prog.toFixed(0)}%${pp.capT >= 0 ? ' (' + this.ptDbgTeamName(pp.capT) + ')' : ''} · 통제율 ${pp.meter[0].toFixed(0)}:${pp.meter[1].toFixed(0)} · 지점 위 ${pp.on[0].length}:${pp.on[1].length} · 마지막 교전 후 ${idle.toFixed(1)}s${stall ? ' <i class="crit">교착</i>' : ''} · 압박 ${this.ptTempo().toFixed(2)}`;
      for (const tm of [0, 1]) {
        const S = this.ptRead(tm);
        const us = S.us.map(u => `${this.ptDbgName(u)} ${u.pd ? (DK[u.pd.k] || u.pd.k) : '-'}${u.pdK ? ' ' + ((this.t - u.pdK.since) / TPS).toFixed(0) + 's' : ''} <small>${Math.round(hpR(u) * 100)}%${Math.hypot(u.x - pp.z.x, u.y - pp.z.y) <= pp.z.r ? ' 지점' : ''}</small>`).join(' · ');
        h += `<br>${this.ptDbgTeamName(tm)} 생존 ${S.nU} · 전력 ${S.pU.toFixed(1)} (우세 ${Math.round(S.edge * 100)}%) · 긴급 ${S.urg.toFixed(2)} · 부활 대기 ${S.dU.length ? S.dU.map(x => x.toFixed(0) + 's').join(',') : '없음'} — ${us || '전원 사망'}`;
      }
      this.ptDbg('dbgT', h);
    },
    /* 유닛 판단: 선택이 바뀔 때 즉시, 교착 중에는 일정 간격으로 — 모든 선택지의 점수와 근거 수치를 함께 출력 */
    ptDbgDecide(u, d, c, S) {
      const D = CP().debug, stall = this.t >= this.pp.lockAt && this.ptDbgIdle() >= D.stall, prev = u.dbgK, chg = prev !== d.k;
      if (!chg && !(stall && this.t - (u.dbgAt || -1e9) >= ticks(D.unit))) return;
      u.dbgK = d.k; u.dbgAt = this.t;
      const x = d.dbg, f = v => (v == null ? '-' : v.toFixed(2));
      let body = '';
      if (x) {
        const list = x.opts.slice().sort((p, q) => q[1] - p[1]).map(([k, v]) => (k === d.k ? '<b>' : '') + (DK[k] || k) + ' ' + f(v) + (k === d.k ? '</b>' : '')).join(' · ');
        body = ` ← ${list}<br><small>승산 ${f(x.pPt)} · 지점가치 ${f(x.Vp)} · 죽음비용 ${f(x.deathCost)} · 위기 ${f(x.crisis)} · 압박 ${f(x.press)} · 모임 ${f(x.gath)} · 지점 아군 ${x.onAl} · 재집결 유지 ${x.dwell.toFixed(1)}s</small>`;
      } else body = ' <i>(지시·강제)</i>';
      const tg = d.hunt ? ' → ' + this.ptDbgName(d.hunt) : d.follow ? ' → ' + this.ptDbgName(d.follow) : '', kill = d.kill ? ' <i class="crit">킬각</i>' : '';
      const me = `<small>HP ${Math.round(hpR(u) * 100)}% · 지점까지 ${c.dPt.toFixed(0)} · 근처 적 ${c.near.length} · 교전 승률 ${f(c.pWin)}</small>`;
      this.ptDbg(chg ? 'dbgD' : 'dbgS', `${this.ptDbgName(u)} ${chg ? (prev ? (DK[prev] || prev) + ' → ' : '') : '유지 '}<b>▶ ${DK[d.k] || d.k}</b>${tg}${kill}${body}<br>${me}${stall && !chg ? ' <i class="crit">교착</i>' : ''}`);
    }
  });

  /* ---------- 기존 엔진 함수 보정 (점령전일 때만) ---------- */
  const wrap = (name, fn) => { const o = P[name]; P[name] = function (...a) { return this.pt ? fn.call(this, o, ...a) : o.apply(this, a); }; };
  wrap('eff', function (o, u, k) { const v = o.call(this, u, k); return k === 'spd' ? v * CP().speed : v; });
  wrap('ownZones', function () { return []; });
  wrap('clockText', function () { const s = Math.floor(this.t / TPS), pp = this.pp; if (this.t < pp.lockAt) return '개방 ' + Math.ceil((pp.lockAt - this.t) / TPS); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); });
  wrap('orderBlock', function (o, team, id, isUnit, u, arg) {
    if (!isUnit) return null;
    if (id === 'escort') { const a = this.units.find(x => x.id === (arg && arg.target)); if (!a || !a.alive || a === u || a.team !== team) return '호위할 아군을 고르세요.'; }
    if (id === 'hunt') { const e = this.units.find(x => x.id === (arg && arg.target)); if (!e || !e.alive || e.team === team || e.team > 1 || this.hidden(e)) return '쫓을 적이 보이지 않습니다.'; }
    return null;
  });
  wrap('forcedMission', function () { return null; });
  wrap('blocked', function (o, u, nx, ny) { if (u.team < 2 && this.inSafe(1 - u.team, nx, ny, 1)) return true; return o.call(this, u, nx, ny); });
  wrap('onDeath', function (o, src, t) {
    o.call(this, src, t);
    if (t.team > 1 || t.struct) return;
    const K = this.rec.kills[this.rec.kills.length - 1], z = this.pp.z;
    if (K && K.v === t.id) { K.x = Math.round(t.x); K.y = Math.round(t.y); K.pt = Math.hypot(t.x - z.x, t.y - z.y) <= z.r + 10 ? 1 : 0; K.o = this.pp.owner; K.m = this.pp.meter.map(Math.round); }
    if (!this.units.some(a => a.team === t.team && a.alive && !a.struct)) { this.rec.pp.wipes.push({ t: this.t, team: t.team, pt: K ? K.pt : 0, o: this.pp.owner }); this.emit({ type: 'point', phase: 'wipe', team: t.team }); }
  });
  wrap('finish', function (o, alive) {
    const pp = this.pp, hp = [0, 1].map(i => { const us = this.units.filter(u => u.team === i && !u.struct); return us.reduce((s, u) => s + u.hp, 0) / us.reduce((s, u) => s + u.maxHp, 0); });
    const sc = pp.meter.map(v => Math.round(v)), units = this.units.filter(u => u.team < 2 && !u.struct).map(u => {
      const slot = Number(u.id.split('-')[1]) || 0, md = this.teams[u.team].moods, nick = (md && md[slot] && md[slot].nick) || '';
      return { id: u.id, team: u.team, slot, nick, ch: u.f, dmg: Math.round(u.dmg), healed: Math.round(u.healed), kills: u.kills, alive: u.alive, deaths: u.deaths, taken: Math.round(u.taken || 0), skills: u.skN || 0, ults: u.ultN || 0, caps: u.caps || 0, onT: Math.round((u.onT || 0) / TPS), dpts: +(u.dpts || 0).toFixed(1), fb: u.fbApplied || null };
    });
    const mv = Battle.pickMvp(units), TC = CONFIG.tactics;
    const tac = { st: this.strat.map(s => { const x = {}; TC.team.forEach(c => { x[c.id] = s[c.id]; }); return x; }), sl: [0, 1].map(i => this.units.filter(u => u.team === i && !u.struct).sort((a, b) => (Number(a.id.split('-')[1]) || 0) - (Number(b.id.split('-')[1]) || 0)).map(u => { const x = {}; TC.categories.forEach(c => { x[c.id] = (u.tac && u.tac[c.id + 'Id']) || c.neutral; }); return x; })) };
    return {
      mode: 'point', tac, winner: pp.winner, hp, score: sc, scoreText: sc[0] + ':' + sc[1], mvpTeam: mv ? mv.team : -1, mvpFighter: mv ? mv.ch.id : '', mvpName: mv ? (mv.nick || mv.ch.name) : '',
      target: 100, capTime: [0, 0], bossKills: [0, 0], sudden: false, suddenWinner: null, suddenLoser: null, ticks: this.t, timeout: this.t >= ticks(CP().maxSec), respawn: false, overtime: pp.otT > 0,
      pt: { caps: pp.caps.slice(), hold: pp.holdT.map(v => Math.round(v / TPS)), contest: Math.round(pp.contT / TPS), ot: Math.round(pp.otT / TPS), first: pp.firstCap ? pp.firstCap.team : -1, firstAt: pp.firstCap ? Math.round(pp.firstCap.t / TPS) : -1 },
      units, rec: this.rec
    };
  });
  const mvp0 = Battle.mvpScore;
  Battle.mvpScore = u => (CONFIG.battle.map.mode === 'point' ? u.dmg + u.healed + (u.dpts || 0) * CONFIG.point.mvpPerPoint : mvp0(u));

  /* ================================================================== */
  /* 전투 AI                                                             */
  /* ================================================================== */
  const gOf = u => (u.g != null ? u.g : 0.67);
  const half = v => clamp(0.5 + 0.5 * v, 0, 1);
  const hpR = u => u.hp / Math.max(1, u.maxHp);
  const pw = (b, u) => b.power(u) * (0.25 + 0.75 * hpR(u));

  Object.assign(P, {
    /* 팀 상황판 (0.5초마다 갱신) */
    ptRead(team, force) {
      if (!force && this.ptS[team] && this.t - this.ptSitAt[team] < 5) return this.ptS[team];
      const pp = this.pp, f = 1 - team, z = pp.z, A = CP().ai;
      const us = this.units.filter(u => u.team === team && u.alive && !u.struct), fo = this.units.filter(u => u.team === f && u.alive && !u.struct);
      const known = new Set(this.foesOf(team).map(e => e.id));
      const pU = us.reduce((s, a) => s + pw(this, a), 0), pF = fo.reduce((s, e) => s + pw(this, e) * (known.has(e.id) ? 1 : 0.9), 0);
      const dead = tm => this.units.filter(u => u.team === tm && !u.alive && !u.struct && u.respawnAt).map(u => Math.max(0, (u.respawnAt - this.t) / TPS));
      const owner = pp.owner, mine = owner === team, foeOwn = owner === f, mM = pp.meter[team], mF = pp.meter[f];
      const lockLeft = Math.max(0, (pp.lockAt - this.t) / TPS);
      const onF = pp.on[f].length, onU = pp.on[team].length;
      const foeThreat = onF > 0 || (pp.capT === f && pp.prog > 0);
      let urg;                                          // 지금 지점이 얼마나 급한가 (0~1.4)
      if (foeOwn) urg = A.need.take + 0.9 * ramp(mF, 10, 90) + (pp.ot ? A.need.ot - 0.35 : 0);
      else if (owner < 0) urg = A.need.take + 0.15 * ramp(this.t, pp.lockAt - 100, pp.lockAt + 200);
      else urg = A.need.hold + 0.5 * ramp(mM, 10, 100) + (foeThreat ? 0.3 : 0) + (pp.ot ? 0.35 : 0);
      const S = {
        team, f, us, fo, nU: us.length, nF: fo.length, pU, pF, edge: (pU - pF) / Math.max(1e-6, pU + pF), mine, foeOwn, owner, mM, mF, lead: mM - mF, urg, lockLeft,
        onU, onF, foeThreat, dU: dead(team), dF: dead(f), ot: pp.ot, contest: pp.contest, prog: pp.prog, capT: pp.capT, fin: ramp(Math.max(mM, mF), 65, 100),
        near: this.ptFoeNear(team, 34), strat: Object.assign({}, this.strat[team]), ord: this.ordNow(team)
      };
      if (S.ord === 'group') S.strat.stance = 'steady'; if (S.ord === 'kill') S.strat.focus = 'weak';
      this.ptS[team] = S; this.ptSitAt[team] = this.t; return S;
    },
    ptFoeNear(team, r) { const z = this.pp.z; return this.foesOf(team).filter(e => !e.struct && Math.hypot(e.x - z.x, e.y - z.y) <= r + z.r); },

    /* 우회로 고르기: 걸리는 시간 + 위험(길목에 보이는 적) + 팀 성향 · 임무 · 분산 */
    ptRoute(u, S) {
      const rt = u.rt, keep = rt && this.t < rt.until; if (keep) return rt.r;
      const rs = this.map.routes, st = S.strat || {}, T = u.tac || {}, q = this.evQ(u), spd = Math.max(1, this.eff(u, 'spd') * TPS);
      const foes = this.foesOf(u.team).filter(e => !e.struct), mates = this.units.filter(a => a.team === u.team && a.alive && a !== u && !a.struct);
      let best = null, bs = -1e9;
      for (const r of rs) {
        const wp = r.wp[u.team], F = this.pf.wp[r.id + u.team];
        let len = fd(this, F[0], u.x, u.y);
        for (let i = 0; i + 1 < wp.length; i++) len += Math.hypot(wp[i + 1].x - wp[i].x, wp[i + 1].y - wp[i].y);
        len += fd(this, this.pf.point, wp[wp.length - 1].x, wp[wp.length - 1].y);
        let risk = 0; for (const e of foes) { const dm = Math.min(...wp.map(p => Math.hypot(p.x - e.x, p.y - e.y))); risk += Math.max(0, 1 - dm / 30) * this.power(e) * (0.4 + 0.6 * q); }
        const myP = Math.max(0.1, this.power(u)); let sc = -len / spd * 0.09 - risk / myP * 0.35;
        const pref = st.route || 'auto', od = S.ord; if (od === 'flankN') sc += r.id === 'N' ? 1.6 : -0.4; else if (od === 'flankS') sc += r.id === 'S' ? 1.6 : -0.4;
        if (pref === 'center') sc += r.id === 'C' ? 0.7 : -0.2;
        else if (pref === 'north') sc += r.id === 'N' ? 0.8 : r.id === 'C' ? 0 : -0.5;
        else if (pref === 'south') sc += r.id === 'S' ? 0.8 : r.id === 'C' ? 0 : -0.5;
        else if (pref === 'split') { const slot = Number(u.id.split('-')[1]) || 0; sc += (['N', 'C', 'S'][slot % 3] === r.id ? 0.9 : -0.1) - 0.3 * mates.filter(a => a.rt && a.rt.r === r.id).length; }
        const role = T.role;
        if (role === 'flank') sc += r.id === 'C' ? -0.5 : 0.5; else if (role === 'support' || role === 'anchor') sc += r.id === 'C' ? 0.3 : -0.1;
        const grp = (0.2 + 0.6 * half(u.sn.t)) * (st.stance === 'steady' || st.stance === 'counter' ? 1.3 : st.stance === 'aggressive' ? 0.7 : 1);
        sc += grp * 0.45 * mates.filter(a => a.rt && a.rt.r === r.id).length;
        sc += (Math.random() - 0.5) * CP().ai.noise * (1.2 - q);
        if (sc > bs) { bs = sc; best = r.id; }
      }
      u.rt = { r: best, until: this.t + ticks(3 + 3 * q), i: 0 }; return best;
    },
    ptWayTarget(u, S, pre) {
      const pp = this.pp, z = pp.z, r = this.map.routes.find(x => x.id === this.ptRoute(u, S)), wp = r.wp[u.team], F = this.pf.point;
      const dU = fd(this, F, u.x, u.y);
      if (dU <= z.r + 22) return { x: z.x, y: z.y, route: true };
      for (let i = 0; i < wp.length; i++) { const p = wp[i]; if (Math.hypot(p.x - u.x, p.y - u.y) > 9 && fd(this, F, p.x, p.y) < dU - 4) return { x: p.x, y: p.y, route: true, last: i === wp.length - 1 }; }
      return { x: z.x, y: z.y, route: true };
    },

    /* 지점 안에서 설 자리: 보이는 적의 사거리에 덜 노출되고, 아군과 가깝고, 내 사거리에 적이 들어오는 곳 */
    ptHoldSpot(u, c) {
      const z = this.pp.z, foes = c.foes, R = u.role.range || 6, q = this.evQ(u), cand = [{ x: z.x, y: z.y }];
      const n = 8 + Math.round(6 * q);
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; for (const rr of [0.45, 0.85]) cand.push({ x: z.x + Math.cos(a) * z.r * rr, y: z.y + Math.sin(a) * z.r * rr }); }
      const mates = c.mates.filter(a => a !== u), back = !!u.role.backline || R >= 14;
      const score = p => {
        let ex = 0, reach = 0;
        for (const e of foes) { const d = Math.hypot(p.x - e.x, p.y - e.y), er = (e.role.range || 6); ex += Math.max(0, 1 - d / (er + 10)) * this.foeDps(e, u); if (d <= R + 1) reach += 1; }
        let sc = -ex * (back ? 0.045 : 0.02) * (1 - 0.7 * (c.press || 0)) + reach * (back ? 0.2 : 0.5) - 0.02 * Math.hypot(p.x - u.x, p.y - u.y);      // 교착이 길수록(press↑) 적 사거리 노출을 덜 피함
        for (const a of mates) sc -= Math.max(0, Math.hypot(p.x - a.x, p.y - a.y) - 14) * 0.02;
        return sc;
      };
      let best = null, bs = -1e9;
      for (const p of cand) { if (!this.navFree(p.x, p.y)) continue; const sc = score(p); if (sc > bs) { bs = sc; best = p; } }      // 걸어서 닿을 수 있는 칸만 (벽 테두리 칸은 제외)
      const prev = u.hs && this.t < u.hs.until && this.navFree(u.hs.x, u.hs.y) ? u.hs : null;
      if (prev && best && score(prev) >= bs - 0.25) best = prev;                    // 점수 차가 작으면 자리를 유지 — 두 자리를 오가며 떠는 것 방지
      best = best || { x: z.x, y: z.y };
      if (!prev || prev.x !== best.x || prev.y !== best.y) u.hs = { x: best.x, y: best.y, until: this.t + ticks(1.2) };
      return best;
    },
    /* 재집결 지점: 고른 우회로의 웨이포인트 중 지점에서 걸어서 rally.dist 이상 떨어진 가장 가까운 곳 (내비 자유 칸으로 보정 · 잠시 유지)
       — 예전에는 '지점→스폰 방향 거리'로 좌표를 계산해 벽 속에 잡히는 일이 있었고, 그 자리에서 유닛이 벽을 비비며 움직이지 않았습니다 */
    ptRallyPoint(u, S) {
      const rid = u.rt ? u.rt.r : 'C';
      if (u.rp && this.t < u.rp.until && u.rp.r === rid) return u.rp.p;
      const r = this.map.routes.find(x => x.id === rid) || this.map.routes[0], wp = r.wp[u.team], D = CP().ai.rally.dist;
      let pick = wp[0], bd = 1e9;
      for (const p of wp) { const d = fd(this, this.pf.point, p.x, p.y); if (d >= D && d < bd) { bd = d; pick = p; } }
      const slot = Number(u.id.split('-')[1]) || 0, a = slot * 2.1, p = this.freeSpot(pick.x + Math.cos(a) * 4, pick.y + Math.sin(a) * 4, 6);
      u.rp = { p, r: rid, until: this.t + ticks(2.5) }; return p;
    },

    /* ---------- 개인 상황 판단 ---------- */
    ptSense(u, enemies, allies, S) {
      const pp = this.pp, z = pp.z, q = this.evQ(u), st = S.strat || {}, T = u.tac || {};
      const spd = Math.max(1, this.eff(u, 'spd') * TPS);
      let aggro = this.cfg.aggro + (st.stance === 'aggressive' ? 5 : st.stance === 'steady' ? -4 : 0) + (u.role.front && !u.role.backline ? 5 : 0) + 8 * (q - 0.5) + (T.fightId === 'engage' ? 4 : T.fightId === 'counter' ? -3 : 0);
      const press = this.ptTempo(); aggro += 3 + 6 * press;
      if (Math.hypot(u.x - z.x, u.y - z.y) <= z.r + 6) aggro += 6;
      aggro = Math.max(aggro, u.role.range * 1.15);
      const foes = enemies.filter(e => !e.struct && !this.hidden(e));
      const near = foes.filter(e => dist(u, e) <= aggro + 8);
      const ass = this.assess(u, enemies, allies), ratio = Math.max(1e-3, ass.ratio), pWin = pOf(1, ratio);
      const dps = near.reduce((s, e) => s + this.foeDps(e, u) * (dist(u, e) <= (e.role.range || 6) + 12 ? 1 : 0.35), 0);
      const ttd = u.hp / Math.max(1, dps);
      if (T.aim == null && st.focus && st.focus !== 'auto') u.tac.aim = st.focus === 'back' ? 'back' : st.focus === 'weak' ? 'weak' : 'near';
      const c = { press, q, spd, aggro, foes, near, ratio, pWin, ttd, mates: ass.mates, dps, st, T, dPt: fd(this, this.pf.point, u.x, u.y), onPt: Math.hypot(u.x - z.x, u.y - z.y) <= z.r };
      c.kill = this.ptKill(u, c, S);
      return c;
    },

    /* 킬각: 인원이 불리해도 '잡을 수 있는 적'이 있는지 따로 평가
       · 내 딜(+궁 · 스킬)과 합류할 아군 딜로 목표를 잡는 데 걸리는 시간
       · 목표가 아군과 떨어져 있는 정도 (고립)
       · 다른 적이 처치 시간 안에 도달하는지 (증원 전력)
       · 잡은 뒤 빠져나올 수 있는지 (증원 대비 내 쪽 전력 · 체력)
       판단 정확도는 evQ(선수 등급 u.g · 감각 u.sn) 가 정합니다 — 낮은 선수는 처치 확률을 부정확하게 어림합니다. */
    ptTempo() { const T = CP().ai.tempo || {}; return ramp((this.t - (this.pp.lastFight || this.pp.lockAt || 0)) / TPS, T.from || 5, T.to || 18); },
    ptRoam(a) {
      const T = a.tac || {}, h = x => half(x || 0);
      return Math.max(0.1, 0.5 + ({ slay: 0.35, objective: 0.1, defend: -0.35 }[a.mood && a.mood.style] || 0) + 0.3 * h(a.sn.f) + 0.15 * h(a.sn.j) + (T.role === 'flank' || T.role === 'hunt' ? 0.25 : T.role === 'anchor' || T.role === 'capture' ? -0.3 : 0));
    },
    ptCrisis(S, f) { return clamp(0.7 * S.fin + (S.ot ? 0.5 : 0) + (!S.mine && S.capT === f ? 0.25 : 0), 0, 1); },
    ptStyle(u, S) {
      const id = (u.mood && u.mood.style) || 'balanced', h = x => half(x || 0), k = CP().ai.sty || 0.1;
      const t = { objective: [h(u.sn.o), { point: 1, pack: 0.4, rally: 0.2 }, 1, 0], capture: [h(u.sn.o), { pack: 1, spawn: 0.5, point: 0.5 }, 1, 0],
        slay: [h(u.sn.f), { engage: 1, assist: 0.6 }, 1.2, 4], defend: [h(u.sn.p), { point: S.mine ? 1 : 0.3, spawn: 0.3, pack: 0.4, engage: -0.3 }, 0.85, -3] }[id];
      return t ? { amp: Math.min(0.14, k * (0.7 + 0.6 * t[0]) * (0.8 + 0.4 * gOf(u))), W: t[1], kill: t[2], leash: t[3] } : { amp: 0, W: {}, kill: 1, leash: 0 };
    },

    ptKill(u, c, S) {
      if (!c.foes.length) return null;
      const A = CP().ai, KA = A.kill || {}, win = KA.win || 3.2, q = c.q, R = u.role.range || 6;
      const sk = this.skillsOf(u), ultOn = u.ultCd <= 0;
      const burst = 1 + (ultOn ? (KA.ult || 0.55) : 0) + (KA.skill || 0.12) * sk.list.filter(k => !((u.cds[k.id] || 0) > 0) && u.mp >= (k.cost || 0)).length;      // 평균 딜 배율 (쿨이 돈 궁 · 쓸 수 있는 스킬)
      const myPow = Math.max(1e-3, pw(this, u)), mates = c.mates.filter(a => a !== u && a.alive);
      const unseen = Math.max(0, S.nF - c.foes.length), unseenPw = S.nF ? S.pF / S.nF * (KA.unseen || 0.35) * (1 - 0.5 * q) : 0;
      let best = null, bs = 0;
      for (const e of c.foes) {
        const d = dist(u, e); if (d > c.aggro + 16 + 30 * c.press) continue;
        const myDps = Math.max(1, this.foeDps(u, e)) * burst, ap = Math.max(0, d - R) / c.spd;
        let sup = 0, supPw = 0;                                              // 처치 시간 안에 같이 칠 수 있는 아군
        for (const a of mates) {
          const ea = Math.max(0, dist(a, e) - (a.role.range || 6)) / Math.max(1, this.eff(a, 'spd') * TPS);
          if (ea <= ap + 2.5) { sup += Math.max(1, this.foeDps(a, e)) * 0.7; supPw += pw(this, a); }
        }
        const tt = ap + e.hp / (myDps + sup);
        let reinf = unseen * unseenPw, dn = 60;
        for (const g of c.foes) {
          if (g === e) continue; dn = Math.min(dn, dist(g, e));
          const eg = Math.max(0, dist(g, e) - (g.role.range || 6)) / Math.max(1, this.eff(g, 'spd') * TPS);
          reinf += pw(this, g) * (1 - ramp(eg, 0.5 * tt, tt + 3));          // 처치 전에 도착할수록 크게 반영
        }
        const iso = ramp(dn, 8, 26);
        const rr = reinf / Math.max(1e-3, myPow + supPw * 0.8);
        const esc = (1 - ramp(rr, 0.35, 1.6)) * (0.5 + 0.5 * hpR(u));
        let kp = sig(3.2 * (1 - tt / win));
        kp = clamp(kp * (1 + (Math.random() - 0.5) * 0.5 * (1 - q)), 0, 1);
        const kv = clamp(pw(this, e) / Math.max(1e-3, S.pF), 0.1, 1);
        const sc = kp * kv * (0.5 + 0.5 * esc) * (0.6 + 0.4 * iso);
        if (sc > bs) { bs = sc; best = { e, kp, esc, iso, tt, kv }; }
      }
      return best;
    },

    /* 선택지 점수 비교 → 목표 하나를 고름 (한 번 고르면 판단 품질만큼 유지) */
    ptDecide(u, c, S) {
      const pp = this.pp, z = pp.z, A = CP().ai, q = c.q, T = c.T, st = c.st, team = u.team, f = 1 - team;
      const opts = [], hp = hpR(u), ord = S.ord, role = T.role, uo = this.orderOf(u);
      let dwell = 0;
      const SY = this.ptStyle(u, S), press = c.press * (S.mine ? 0.75 : 1);
      if (uo) {
        const tg = uo.target && this.units.find(x => x.id === uo.target);
        if (uo.id === 'capture') return { k: 'point', v: 9, forced: true };
        if (uo.id === 'pod') { let bp = null, bd = 1e9; this.map.pods.forEach((p, i) => { const d = fd(this, this.pf.pod[i], u.x, u.y) + Math.max(0, (p.readyAt - this.t) / TPS) * c.spd * 0.6; if (d < bd) { bd = d; bp = { x: p.x, y: p.y }; } }); if (bp) return { k: 'pack', v: 9, x: bp.x, y: bp.y, forced: true }; }
        if (uo.id === 'escort' && tg && tg.alive) return { k: 'rally', v: 9, follow: tg, forced: true };
        if (uo.id === 'hunt' && tg && tg.alive) return { k: 'engage', v: 9, hunt: tg, forced: true };
      }
      const respU = Math.max(0, ...[0].concat(S.dU)), myPow = pw(this, u);
      /* 지점에서 싸울 때의 승산: 아군(곧 도착할 아군 포함) 대 지점 주변의 적(곧 도착할 적 포함) */
      const arr = (x, y, sp) => fd(this, this.pf.point, x, y) / Math.max(1, sp);
      const etaMe = c.dPt / c.spd;
      let pu = myPow, pf = 0;
      for (const a of c.mates) if (a !== u) { const ea = arr(a.x, a.y, this.eff(a, 'spd') * TPS); if (ea <= etaMe + 4 + 6 * q) pu += pw(this, a); }
      for (const e of this.foesOf(team)) { if (e.struct) continue; const ee = arr(e.x, e.y, this.eff(e, 'spd') * TPS); if (ee <= etaMe + 3 + 4 * q) pf += pw(this, e); }
      /* 곧 부활해 합류할 아군·적: 양쪽 모두 '부활 대기 + 스폰→지점 이동 시간'으로 같은 기준을 적용 (예전에는 적만 더해서 아군이 죽어 있으면 승산이 항상 낮게 나왔습니다) */
      const spT = tm => fd(this, this.pf.spawn[tm], z.x, z.y) / c.spd * 0.85, spU = spT(team), spF = spT(f);
      const avgU = S.pU / Math.max(1, S.nU || 1), avgF = S.pF / Math.max(1, S.nF || 1);
      for (const d of S.dU) if (d + spU <= etaMe + 4 + 6 * q) pu += avgU * 0.8;
      for (const d of S.dF) if (d + spF <= etaMe + 3 + 4 * q) pf += avgF * 0.6 * (1 - q * 0.3);
      const pPt = pOf(pu, Math.max(pf, 1e-3) * (1 + (1 - q) * (Math.random() - 0.5) * 0.4));
      const onAl = S.onU - (c.onPt ? 1 : 0);
      let Vp = S.mine ? A.need.hold + 0.65 * (S.foeThreat ? 1 : S.near.length ? 0.6 : 0.2) * (1 + 0.5 * S.fin) : S.urg;
      if (S.ot) Vp += S.mine ? 0.5 : 0.8;
      Vp *= 1 + 0.6 * ((u.sn.o || 0) - 0.23);
      if (st.stance === 'aggressive') Vp *= 1.15; if (role === 'capture') Vp *= 1.25; else if (role === 'anchor') Vp *= 0.85;
      if (ord === 'push') Vp *= 1.5; else if (ord === 'regroup') Vp *= 0.5;
      const mf = S.mine && !S.contest && !S.foeThreat ? Math.max(0.25, 1 - 0.4 * onAl) : Math.max(0.5, 1 - 0.18 * Math.max(0, onAl));
      const brave = clamp(1 - u.brain.retreatHp * 1.2, 0.2, 1);                 // 위험을 감수하는 정도 (brain 성향)
      const deathCost = (0.25 + 0.04 * Math.min(10, respU + 6)) * (0.8 + 0.5 * (1 - brave)) * (S.mine ? 0.9 : 1) * (1 - 0.4 * press);
      const lockBlock = S.lockLeft > 0 ? ramp(c.dPt / c.spd, 0, S.lockLeft) : 0;
      const al2 = c.mates.filter(a => a !== u && a.alive), gath = al2.length ? al2.filter(a => dist(u, a) <= 16).length / al2.length : 0;
      const crisis = this.ptCrisis(S, f) * (0.6 + 0.4 * q), objP = S.mine ? 0 : clamp(0.4 + 0.6 * S.urg, 0, 1), solo = al2.length === 0 && !S.dU.length;
      let Upt = Vp * mf * (0.3 + 0.7 * pPt) - (1 - pPt) * deathCost * 0.6 * (1 - 0.5 * S.fin * (S.mine ? 0 : 1)) * (1 - 0.7 * crisis) * (solo ? 0.5 : 1);
      Upt += Vp * (0.15 * crisis + (solo && !S.mine ? 0.12 : 0) + (onAl > 0 && !S.mine ? 0.08 : 0) + (!S.mine && al2.length >= 2 && gath > 0.6 ? 0.1 : 0)) * (0.7 + 0.3 * q);
      if (Upt > 0) Upt *= 1 + 0.25 * objP;
      Upt += Vp * 0.12 * press * (S.mine ? 0 : 1);
      if (S.lockLeft > 0 && c.dPt / c.spd < S.lockLeft - 2) Upt *= 0.55 + 0.4 * lockBlock;      // 열리기 전에 일찍 도착: 입구 대기
      opts.push({ k: 'point', v: Upt, pPt });

      /* 교전: 가까운 적을 상대로 싸울 때의 이득 */
      if (c.near.length) {
        const wk = c.near.reduce((s, e) => s + (1 - e.hp / e.maxHp) * (dist(u, e) <= u.role.range + 8 ? 1 : 0.5), 0) / c.near.length;
        const onObj = c.near.some(e => Math.hypot(e.x - z.x, e.y - z.y) <= z.r + 4) ? Vp : 0;
        const bold = (T.fightId === 'engage' ? 0.08 : T.fightId === 'counter' ? -0.06 : 0) + (st.stance === 'aggressive' ? 0.06 : st.stance === 'steady' ? -0.05 : 0) + (T.role === 'hunt' ? 0.08 : 0) + (u.brain.ratio - 3.4) * 0.03 + 0.05 + 0.12 * press;
        const pLoc = clamp(c.pWin + bold, 0.02, 0.98), surv = ramp(c.ttd, 0.6, 3.2 + 2.5 * brave);
        const Ue = pLoc * (0.32 + 0.55 * wk + 0.6 * onObj) - (1 - pLoc) * deathCost * (1 - 0.4 * q * 0) * (0.5 + 0.5 * (1 - surv)) + (c.onPt ? 0.15 * Vp : 0) + 0.15 * press;
        opts.push({ k: 'engage', v: Ue });
      }
      /* 킬각: pLoc 가 낮아도(인원 열세) 잡을 수 있는 적이 있으면 교전 점수에 더함 */
      if (c.kill) {
        const K = c.kill, onK = Math.hypot(K.e.x - z.x, K.e.y - z.y) <= z.r + 4 ? Vp : 0;
        const gain = 0.35 + 0.6 * K.kv + 0.2 * onK, acc = 0.4 + 0.6 * clamp(q * 0.6 + gOf(u) * 0.4, 0, 1);
        let Uk = K.kp * (0.55 + 0.45 * K.esc) * gain - K.kp * (1 - K.esc) * deathCost * 0.5 - (1 - K.kp) * (1 - K.esc) * deathCost * 0.3;
        Uk = clamp(Uk * acc, 0, 0.9) * SY.kill * clamp(1 - (0.5 * objP + 0.3 * crisis) * (onK ? 0 : 1), 0.2, 1) * (1 + 0.5 * press);
        if (Uk > 0.02) {
          const eo = opts.find(o => o.k === 'engage');
          if (eo) { eo.v += Uk; if (Uk > 0.12) { eo.hunt = K.e; eo.kill = true; } }
          else opts.push({ k: 'engage', v: Uk, hunt: K.e, kill: true });
        }
      }

      /* 합류(assist): 싸우는 중인 아군(시야 밖이어도)에게 가서 같이 싸움 */
      {
        const AS = A.assist || {}, tau = AS.tau || 7, rng = AS.range || 80;
        let ba = null, bv = 0;
        for (const a of c.mates) {
          if (a === u || !a.alive || a.struct) continue;
          const fighting = this.t - (a.hitT || -1e9) < ticks(3) || this.t - (a.fxAtk || -1e9) < ticks(2.5);
          if (!fighting) continue;
          const da = dist(u, a); if (da > rng) continue;
          let pfl = 0, known = 0; for (const e of this.foesOf(team)) if (!e.struct && dist(e, a) <= 22) { pfl += pw(this, e); known++; }
          if (!known) pfl = S.pF / Math.max(1, S.nF || 1) * 0.8;
          let pml = pw(this, a); for (const m of c.mates) if (m !== u && m !== a && m.alive && dist(m, a) <= 14) pml += pw(this, m);
          const pAl = pOf(pml, Math.max(pfl, 1e-3)), pTog = pOf(pml + myPow, Math.max(pfl, 1e-3));
          const need = 0.25 + 0.5 * (1 - pAl) + 0.2 * (1 - hpR(a)), eta = da / c.spd * 1.15;
          let v = need * (0.35 + 0.65 * pTog) / (1 + eta / tau) - (1 - pTog) * deathCost * 0.35;
          if (c.onPt) v *= (S.contest || S.foeThreat) ? 0.45 : 1.2;
          if (ord === 'push') v *= 0.6; else if (ord === 'regroup') v *= 0.8; if (role === 'capture') v *= 0.7;
          if (v > bv) { bv = v; ba = a; }
        }
        if (ba) opts.push({ k: 'assist', v: bv, follow: ba });
      }

      {
        const PA = A.pick || {}, on2 = c.mates.filter(a => a !== u && a.alive && Math.hypot(a.x - z.x, a.y - z.y) <= z.r), my = this.ptRoam(u);
        const ok = !c.onPt || (on2.length >= 1 && on2.every(a => { const r = this.ptRoam(a); return my > r || (my === r && u.id > a.id); }));
        if (ok && !(c.near.length && c.pWin < 0.4) && ((S.mine && !S.foeThreat) || press > 0.5)) {
          const ea = this.axis[f], sa0 = this.axis[team]; let wx = lerp(z.x, ea.hx, 0.45), wy = lerp(z.y, ea.hy, 0.45), wd = 1e9;
          for (const p of this.map.pods) { if (Math.hypot(p.x - ea.hx, p.y - ea.hy) >= Math.hypot(p.x - sa0.hx, p.y - sa0.hy)) continue; const d = Math.hypot(p.x - u.x, p.y - u.y); if (d < wd) { wd = d; wx = p.x; wy = p.y; } }
          const eta = Math.hypot(wx - u.x, wy - u.y) / c.spd * 1.2, stay = u.pdK && u.pdK.k === 'pick' && this.t - u.pdK.last < ticks(3) ? (this.t - u.pdK.since) / TPS : 0;
          const v = ((PA.base || 0.32) + 0.4 * press) * my * (0.7 + 0.3 * q) / (1 + eta / 25) / (1 + Math.pow(stay / (PA.stay || 8), 2)) * (S.mine ? 1 : 0.6);
          opts.push({ k: 'pick', v, x: wx, y: wy });
        }
      }

      /* 회복: 팩 · 스폰 방 (잃은 체력 × 가까움 ÷ 기회비용) */
      const miss = 1 - hp;
      if (miss > 0.05) {
        const tau = (A.packTau + A.packTauQ * q) * clamp(u.brain.podRun / 41, 0.6, 1.8), risk = c.near.length ? 0.55 : 1, need = Math.pow(miss, 1.25) * (0.7 + 0.9 * (1 - brave)) + (c.ttd < 3 ? 0.35 * (1 - ramp(c.ttd, 0.8, 3)) : 0);
        let bp = null, bv = 0;
        this.map.pods.forEach((p, i) => {
          const d = fd(this, this.pf.pod[i], u.x, u.y), eta = d / c.spd, wait = Math.max(0, (p.readyAt - this.t) / TPS - eta);
          if (wait > 4 + 6 * q) return;
          if (this.foesOf(team).some(e => !e.struct && Math.hypot(e.x - p.x, e.y - p.y) < 10 + (e.role.range || 6) * 0.5)) return;
          const gain = Math.min(miss, p.heal) * (1 + (p.big ? 0.25 : 0));
          const v = (gain * 1.4 + need * 0.45) / (1 + (eta + wait) / tau) * risk;
          if (v > bv) { bv = v; bp = { x: p.x, y: p.y, i }; }
        });
        if (bp) opts.push({ k: 'pack', v: bv * (ord === 'push' ? 0.6 : 1), x: bp.x, y: bp.y, i: bp.i });
        const sa = this.axis[team], ds = fd(this, this.pf.spawn[team], u.x, u.y), etaS = ds / c.spd;
        if (!this.inSafe(team, u.x, u.y)) opts.push({ k: 'spawn', v: (Math.min(miss, 0.6) * 1.1 + need * 0.4) / (1 + etaS / (A.safeTau + 8 * q)) * risk * 0.85, x: sa.hx, y: sa.hy });
        else if (miss > 0.12) opts.push({ k: 'spawn', v: (miss * 1.2 + need * 0.3) * 0.95, x: sa.hx, y: sa.hy });
      }

      /* 재집결: 지점 쪽 승산이 낮을 때 재출격하는 아군을 기다렸다 같이 들어감 */
      {
        const wave = S.dU.reduce((s, d) => s + Math.exp(-d / A.rally.wave), 0) / Math.max(1, S.dU.length || 1) * Math.min(1, S.dU.length);
        const sepa = c.mates.filter(a => a !== u).length === 0 ? -0.25 : 0;     // 혼자면 기다릴 이유가 없으므로 오히려 감점 (예전엔 +0.25 라 혼자 뒤에 서 있었습니다)
        const wait = st.stance === 'counter' ? 1.25 : st.stance === 'aggressive' ? 0.75 : 1, rg = st.regroup === 'quick' ? 1.35 : st.regroup === 'stand' ? 0.6 : 1;
        let Ur = (1 - pPt) * Math.max(Vp, 0.4) * Math.max(0.1, 0.45 + 0.6 * wave + sepa) * wait * rg * (0.7 + 0.5 * q) * (ord === 'regroup' ? 3 : 1);
        if (role === 'support') Ur *= 1.15;
        const RA = A.rally || {}, patience = RA.patience || 4, maxWait = RA.maxWait || 8, pk = u.pdK && this.t - u.pdK.last < ticks(3) ? u.pdK : null;
        dwell = pk && pk.k === 'rally' ? (this.t - pk.since) / TPS : 0;
        /* 기다림 비용: 아군이 올 때까지의 시간 동안 상대 통제율이 오르는 손해 · 오는 아군이 실제로 있는지 · 이미 먼저 들어간 아군이 있는지 */
        const etaHelp = S.dU.length ? Math.min(...S.dU) + spU : Infinity, allies = c.mates.filter(a => a !== u && a.alive);
        const waitCost = (RA.cost || 0.35) * S.urg * ramp(etaHelp, 2, 14) * (S.foeOwn || S.capT === f ? 1 : 0.5);
        Ur -= waitCost;
        Ur *= (1 - 0.65 * gath * (dwell > 1.5 ? 1 : 0.4)) * (1 - 0.6 * crisis) * (1 - 0.5 * press);
        if (S.dU.length && Math.min(...S.dU) <= 4 && gath < 0.6 && this.inSafe(team, u.x, u.y)) Ur *= 1.3;
        if (!isFinite(etaHelp) && allies.length === 0) Ur *= 0.3;                  // 올 아군이 없음
        if (onAl > 0) Ur *= 0.35;                                                  // 이미 지점에 들어간 아군이 있음
        if (ord !== 'regroup') { Ur *= 1 / (1 + Math.pow(dwell / patience, 2)); if (dwell > maxWait) Ur *= 0.25; }   // 오래 같은 선택이면 깎음
        opts.push({ k: 'rally', v: Ur - (S.lockLeft > 0 ? 0.2 : 0) });
      }

      for (const o of opts) o.v += SY.amp * (SY.W[o.k] || 0);
      const ban = u.ban && this.t < u.ban.until ? u.ban.k : null;
      const cur = u.pd && this.t < u.pd.until ? u.pd.k : null, stick = A.stick + A.stickQ * q;
      let best = null, bs = -1e9;
      const stale = cur === 'rally' && dwell > ((A.rally && A.rally.maxWait) || 8) && ord !== 'regroup';
      for (const o of opts) { if (o.k === ban && opts.length > 1) continue; const s = o.v * (1 + 0.15 * (Math.random() - 0.5) * (1 - q)) + (cur === o.k && !(stale && o.k === 'rally') ? stick : 0); if (s > bs) { bs = s; best = o; } }
      if (best && this.ptDbgOn()) best.dbg = { opts: opts.map(o => [o.k, o.v]), pPt, Vp, deathCost, crisis, press, gath, onAl, dwell, mf };
      return best;
    },

    /* ---------- 행동 ---------- */
    ptAct(u) {
      if (u.team > 1 || u.struct) return;
      if (this.stunned(u) || this.gone(u)) return;
      const cfg = this.cfg, enemies = this.foes(u).filter(e => this.knows(u.team, e)), allies = this.friends(u);
      const fear = u.st.find(s => s.fear);
      if (fear) { const src = fear.src && fear.src.alive ? fear.src : (enemies.length ? enemies.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b)) : null); if (src) this.flee(u, src); return; }
      if (this.dodgeStep(u, enemies)) return;
      u.cd = Math.min(u.cd + this.eff(u, 'aspd'), 1.5);
      if (u.st.some(s => s.channel)) { u.actT = this.t; return; }
      if (this.t - u.actT > 36) { u.forceGo = this.t + 50; u.actT = this.t; }
      const S = this.ptRead(u.team), c = this.ptSense(u, enemies, allies, S);
      const pm = u.pm || (u.pm = { x: u.x, y: u.y, t: this.t, n: 0 }), pk0 = u.pd && u.pd.k, z0 = this.pp.z;
      if (Math.hypot(u.x - pm.x, u.y - pm.y) > 2.5) { pm.x = u.x; pm.y = u.y; pm.t = this.t; pm.n = 0; }
      else if (this.t - pm.t > ticks(3.6 - 1.5 * half(u.sn.r)) && !c.near.length && S.lockLeft <= 0 && Math.hypot(u.x - z0.x, u.y - z0.y) > z0.r && !(hpR(u) < 0.98 && (pk0 === 'pack' || pk0 === 'spawn'))) {
        pm.t = this.t; pm.n++; u.ban = { k: pk0, until: this.t + ticks(4) }; u.pd = null; u.nav = null; u.side *= -1;
        if (this.ptDbgOn()) this.ptDbg('dbgE', `${this.ptDbgName(u)} <i class="dis">끼임 감지</i> — '${DK[pk0] || pk0 || '-'}' 선택을 4초간 금지하고 우회${pm.n >= 2 ? ' · 위치 강제 이동' : ''}`);
        u.detour = { until: this.t + ticks(1), ang: (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random() * 0.6) };
        if (pm.n >= 2) { pm.n = 0; const fs = this.freeSpot(u.x, u.y, 8); if (Math.hypot(fs.x - u.x, fs.y - u.y) > 0.5) { const p = this.pushOut(fs.x, fs.y); u.x = p.x; u.y = p.y; } }
      }
      if (!u.pd || this.t >= u.pd.until || (u.hitT === this.t - 1)) {
        const d = this.ptDecide(u, c, S); u.pd = { ...d, until: this.t + ticks(CP().ai.every * (1.2 - 0.6 * half(u.sn.r)) + 0.1) };
        if (this.ptDbgOn()) this.ptDbgDecide(u, d, c, S);
        if (!u.pdK || u.pdK.k !== d.k || this.t - u.pdK.last >= ticks(3)) u.pdK = { k: d.k, since: this.t, last: this.t }; else u.pdK.last = this.t;     // 같은 선택을 이어 온 시간
        if (u.pd.k !== 'point') u.rt = u.rt && this.t < u.rt.until ? u.rt : null;
      }
      const dec = u.pd, sk = this.skillsOf(u), ult = sk.ult, foesNear = c.foes.filter(e => dist(u, e) <= Math.max(c.aggro, 34));
      for (const k of [...sk.list, ult]) if (u.rc[k.id] && this.tryRecast(u, k, k === ult ? 'ult' : 'skill', enemies, allies, true)) return;
      const lock = dec.k === 'pack' || dec.k === 'spawn';
      const zz = this.pp.z, loose = (foesNear.some(e => Math.hypot(e.x - zz.x, e.y - zz.y) <= zz.r + 8) || (c.onPt && foesNear.length > 0)) && Math.random() < 0.3 + 0.3 * this.ptCrisis(S, 1 - u.team) + 0.3 * half(u.sn.u);
      if (foesNear.length || allies.some(a => a.hp < a.maxHp * 0.6)) {
        if (!this.manual[u.team] && u.ultCd <= 0 && !(this.orderOf(u) && this.orderOf(u).id === 'ultHold')) {
          const up = this.ultPolicy(u, foesNear, allies);
          if (up.ok && this.trySkill(u, ult, 'ult', foesNear, allies, up.strict && !loose, !(up.chain || up.now || loose))) return;
        }
        for (const k of sk.list) { if (lock && k.move && !c.near.length) continue; if (this.trySkill(u, k, 'skill', foesNear, allies, false, !loose)) return; }
      }
      this.ptMove(u, dec, c, enemies, allies, S);
    },

    ptMove(u, dec, c, enemies, allies, S) {
      const cfg = this.cfg, z = this.pp.z, near = c.near;
      const go = (x, y, keep) => { if (Math.abs(x - u.x) > 0.5) u.facing = x > u.x ? 1 : -1; const d = Math.hypot(x - u.x, y - u.y); if (d > (keep || 1.2)) this.stepNav(u, x, y, Math.max(0.2, d - (keep || 0))); else u.actT = this.t; };
      const fight = () => {
        if (!near.length) return false;
        if (!u.target || !u.target.alive || this.hidden(u.target) || !near.includes(u.target) || --u.retarget <= 0) { u.target = this.pick(u, near, allies); u.retarget = Math.round(cfg.retargetTicks * u.brain.retargetMul); }
        const t = u.target; if (!t) return false; const d = dist(u, t);
        if (Math.abs(t.x - u.x) > 0.5) u.facing = t.x > u.x ? 1 : -1;
        if (u.cd >= 1 && d <= u.role.range && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, t); return true; }
        return false;
      };
      const k = dec.k;
      if (k === 'pack' || k === 'spawn') {
        if (c.near.length && c.near.some(e => dist(u, e) <= (e.role.range || 6) + 3) && u.role.range >= 10) fight();
        go(dec.x, dec.y, k === 'spawn' ? 3 : 0.8); return;
      }
      if (k === 'pick') { if (near.length && fight()) return; go(dec.x, dec.y, 4); return; }
      if (k === 'assist') {
        const a = dec.follow; if (!a || !a.alive) { go(z.x, z.y); return; }
        if (near.length && fight()) return;
        go(a.x, a.y, Math.max(5, (u.role.range || 6) * 0.7)); return;
      }
      if (k === 'rally' && dec.follow) {
        const f = dec.follow; if (near.length && fight()) return;
        go(f.x, f.y, 6); return;
      }
      if (k === 'rally') {
        const p = this.ptRallyPoint(u, S), mates = c.mates.filter(a => a !== u);
        if (c.near.length && dist(u, c.near[0]) <= u.role.range + 4) { if (fight()) return; }
        const cx = mates.length ? mates.reduce((s, a) => s + a.x, 0) / mates.length : p.x, cy = mates.length ? mates.reduce((s, a) => s + a.y, 0) / mates.length : p.y;
        const tq = this.freeSpot(lerp(p.x, cx, mates.length ? 0.4 : 0), lerp(p.y, cy, mates.length ? 0.4 : 0), 6), tx = tq.x, ty = tq.y;
        if (c.near.length && c.near.some(e => dist(u, e) <= (e.role.range || 6) + 6)) { const th = c.near.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b)); if (hpR(u) < 0.999 || c.ratio > 1) { this.retreatMove(u, allies, c.near); return; } this.kite(u, th); return; }
        go(tx, ty, 3); return;
      }
      if (k === 'engage' && (near.length || (dec.hunt && dec.hunt.alive && !this.hidden(dec.hunt)))) {
        if (dec.hunt && dec.hunt.alive && !this.hidden(dec.hunt)) { u.target = dec.hunt; u.retarget = 10; if (!near.includes(dec.hunt)) near.push(dec.hunt); }
        if (!u.target || !u.target.alive || this.hidden(u.target) || !near.includes(u.target) || --u.retarget <= 0) { u.target = this.pick(u, near, allies); u.retarget = Math.round(cfg.retargetTicks * u.brain.retargetMul); }
        const t = u.target; if (!t) { go(z.x, z.y); return; }
        const d = dist(u, t), hold = S.mine && !S.foeThreat ? 0 : 1;
        let chase = c.pWin * (1.3 - t.hp / t.maxHp) - (Math.hypot(t.x - z.x, t.y - z.y) / (CP().ai.chase.cost * clamp(u.brain.leash / 38.7, 0.5, 2))) * (S.mine ? 0.9 : 0.5) * (1 - 0.4 * c.q);
        let leashed = false;
        if (!(dec.kill && t === dec.hunt) && (c.onPt || Math.hypot(u.x - z.x, u.y - z.y) <= z.r + 6) && Math.hypot(t.x - z.x, t.y - z.y) - z.r > 5 + 0.4 * u.role.range + 4 * half(u.sn.p) + this.ptStyle(u, S).leash) { chase = Math.min(chase, c.onPt ? 0.1 : -0.05); leashed = true; }
        if (dec.kill && t === dec.hunt) chase = Math.max(chase, 0.3);      // 킬각을 본 목표는 끝까지 쫓음 (지점으로 되돌아가지 않음)
        if (dec.kill || c.press > 0.25 || c.onPt) u.forceGo = Math.max(u.forceGo || 0, this.t + 30);
        if (Math.abs(t.x - u.x) > 0.5) u.facing = t.x > u.x ? 1 : -1;
        if (u.cd >= 1 && d <= u.role.range && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, t); }
        /* 지점 위 대치 해소: chase 는 체력이 가득 찬 적에게 최대 승률×0.3 이라 문턱(0.25)을 거의 못 넘었음 → 이길 확률이 높을수록 · 교착이 길어질수록(압박) · 양 팀이 지점 위에 같이 있을수록 다가가는 쪽으로 기울임 (멀리 벗어난 목표를 쫓지 않는 leash 규칙은 그대로) */
        else if (c.onPt && d > u.role.range && chase + (leashed ? 0 : (c.pWin - 0.5) * 0.6 + 0.5 * c.press + (S.contest ? 0.15 : 0)) < 0.25) { const sp = this.ptHoldSpot(u, c); go(sp.x, sp.y, 1.5); }
        else if (chase < 0 && d > u.role.range + 6 && !(u.hitBy === t && this.t - u.hitT < 40)) go(z.x, z.y, 4);
        else this.move(u, t, d, enemies, allies);
        return;
      }
      /* point (기본) */
      const wt = this.ptWayTarget(u, S);
      if (c.onPt || Math.hypot(u.x - z.x, u.y - z.y) <= z.r + 2) {
        if (fight()) return;
        if (near.length && !c.onPt) { go(z.x, z.y); return; }
        const sp = near.length || c.foes.length ? this.ptHoldSpot(u, c) : { x: z.x, y: z.y };
        const t = near.length ? this.pick(u, near, allies) : null;
        if (t && dist(u, t) > u.role.range + 0.5 && dist(u, t) <= u.role.range + 14 && Math.hypot(t.x - z.x, t.y - z.y) <= z.r + 4 + 0.4 * u.role.range) { u.forceGo = Math.max(u.forceGo || 0, this.t + 30); this.move(u, t, dist(u, t), enemies, allies); }
        else go(sp.x, sp.y, 2.5);
        return;
      }
      if (near.length && c.pWin > 0.35 && near.some(e => dist(u, e) <= u.role.range + 2)) { if (fight()) return; }
      if (S.lockLeft > 0 && wt.last && c.dPt / c.spd < S.lockLeft - 1) { go(wt.x, wt.y, 6); return; }
      go(wt.x, wt.y, wt.route ? 0 : 1);
    }
  });
  wrap('act', function (o, u) { return this.ptAct(u); });
  wrap('assign', function () { });
  wrap('teamPlan', function () { });
  wrap('tickOrders', function (o) { return o.call(this); });
  wrap('stuckProbe', function () { });
})();
