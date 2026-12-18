/* ================================================================== */
/* battle.js — 전투 (엔진 · 2대2 증강 · 경기장 렌더러)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. battle-engine
    2. augments
    3. arena-renderer
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ battle-engine */
/* ================================================================== */
/* battle.js — 틱 기반 자동 전투 엔진 (DOM 의존 없음: 화면 전투/백그라운드 시뮬 공용)
   파이터마다 고유 패시브/스킬/궁극기(fighters.js)를 가지며, 엔진은 아래 공용 API 를 제공합니다.
   b.deal / b.cc / b.buff / b.heal / b.shield / b.knock / b.blink / b.slide / b.zone / b.later / b.inCircle / b.inCone / b.inLine ...
   시간 단위는 API 에서 모두 "초", 내부 틱은 50ms(20틱=1초). */

const Battle = (() => {
  const TPS = 20;
  const { dist, clamp, segDist, lerp } = Util;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const nearestOf = (u, list) => list.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b));
  const lowestOf = list => list.reduce((a, b) => (a.hp / a.maxHp <= b.hp / b.maxHp ? a : b));
  const ticks = s => Math.max(1, Math.round(s * TPS));
  const STRUCT_DEF = { id: 'obelisk', name: '오벨리스크', role: 'guardian', color: '#fbbf24', icon: '🗿', struct: true,
    stats: { hp: 1, mp: 0, aspd: 0.01, spd: 0, atk: 0, ap: 0, def: 30, res: 30, ten: 0, pen: 0, ls: 0, range: 0 },
    basic: { type: 'phys', atk: 0, ap: 0, proj: 'none' }, ai: { threat: 0.7 }, skills: [], ult: { id: 'struct_ult', name: '-', cd: 9999, desc: '', plan: () => null, cast() {} } };

  /* 다각형(점 목록 [[x,y],…]) 과 점 (x,y): 안쪽인지(inside) · 가장 가까운 테두리 점(cx,cy) 과 거리(d) */
  function polyNear(pts, x, y) {
    let inside = false, d = 1e9, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)), px = a[0] + dx * k, py = a[1] + dy * k, dd = Math.hypot(x - px, y - py);
      if (dd < d) { d = dd; cx = px; cy = py; }
    }
    return { inside, d, cx, cy };
  }
  const RING = { ring: true };      // 원형 경기장 밖을 뜻하는 벽 표식
class Battle {
    /* teams: [{name, fighters:[id x3], tactics:[...]}, {...}]   opts.manual: [bool,bool] 해당 팀 궁극기를 수동 발동 */
    constructor(teams, rule, onEvent, opts) {
      this.cfg = CONFIG.battle; this.rule = rule || null; this.onEvent = onEvent || null;
      /* 2대2 투기장: 이 전투만 맵을 줄인다(rule.arenaScale = [가로, 세로] 비율). 엔진은 전부 this.cfg.arena 를 쓰므로 길찾기·벽·스폰·AI 가 같이 줄어든다. 리그 전투(CONFIG.battle)는 그대로 */
      /* 2대2 투기장 '순수 모드'(rule.pure): 팀 전술·개인 전술·선수 성향(brain)·폼/멘탈·선수 능력치를 전부 걷어내고 캐릭터의 스킬·스탯·역할(F.ai)만으로 싸운다. 양 팀 모두 같은 기본값을 쓴다 */
      if (rule && rule.duel && rule.pure) teams = teams.map(t => ({ ...t, tactics: null, strategy: null, brains: null, brain: null, moods: null }));
      this.mc = rule && rule.duel ? CONFIG.duel.map : CONFIG.battle.map;      // 이 전투가 쓰는 맵 (2대2는 전용 경기장)
      if (rule && rule.duel && rule.arenaScale) { const A0 = CONFIG.duel.arena, k = rule.arenaScale; this.cfg = { ...CONFIG.battle, arena: { ...A0, w: Math.round(A0.w * k[0]), h: Math.round(A0.h * k[1]) } }; }
      this.manual = (opts && opts.manual) || [false, false];
      this.t = 0; this.over = false; this.res = null; this.teams = teams; this.units = []; this.zones = []; this.timers = [];
      const MC = this.mc;
      this.pt = !(rule && rule.duel) && MC.mode === 'point';      // 3대3 점령전 (point.js)
      this.map = {
        zones: MC.zones.map(z => ({ ...z })),
        pods: MC.pods.map(p => ({ ...p, readyAt: 0 })), obstacles: MC.obstacles.slice(), dead: (MC.dead || []).map(d => d.pts), safe: MC.safe, routes: MC.routes      // dead: 진입 금지 다각형(점 목록)
      };
      this.map.zones.forEach(z => { if (z.gate) z.locked = true; });      // 메인 지점은 처음에 봉인
      this.zonePods = this.map.zones.filter(z => z.deposit && z.base != null).map(z => ({ x: z.x, y: z.y, zone: z, base: z.base, heal: 0.4, cd: 0, big: false, get readyAt() { return z.dead ? 1e12 : 0; }, set readyAt(v) {} }));      // 내 제출 지점 = 계속 회복되는 회복 장소 (AI 가 메디팩처럼 찾아감)
      this.score = [0, 0]; this.capTime = [0, 0]; this.cores = []; this.coreSeq = 0; this.waveN = 0; this.nextWave = 0; this.suddenWinner = null; this.teamBuff = [null, null, null]; this.sudden = false; this.suddenAt = 0; this.suddenLoser = null; this.bossKills = [0, 0];
      this.rec = { kills: [], pts: [], boss: [], first: null, flips: [], lead: 0, suddenAt: 0, killVia: null, cores: [], orders: [], intents: {}, zones: [], mobs: [] };   // 경기 후 분석용 기록(추가만, 전투에 영향 없음)
      this.strat = [0, 1].map(i => this.readStrat(teams[i].strategy)); this.cur = [null, null]; this.teamDir = ['auto', 'auto'];
      this.ord = [null, null]; this.cmdAt = [0, 0]; this.aiAt = [0, 0]; this.autoCmd = [0, 1].map(i => teams[i].cmd || (opts && opts.cmd && opts.cmd[i]) || null); this.cp = [0, 1].map(() => ({ v: CONFIG.orders.cpStart, prog: 0 }));
      this.aiInit(); if (this.hmInit) this.hmInit(teams);
      const lairs = MC.lairs.slice();
      if (rule && rule.duel) { this.duel = true; this.map.obstacles = []; this.map.dead = []; this.map.pods.forEach(p => { p.readyAt = 1e12; }); }      // 2대2 투기장: 장애물 없는 빈 맵
      this.initAxis(); this.initNav(); if (!this.pt) this.initCores();
      this.bossPlan = (MC.bosses || []).map((b, i) => ({ ...b, lair: lairs[i % lairs.length], unit: null, spawned: false, warned: false, atTick: b.at != null ? ticks(b.at) : null }));
      teams.forEach((tm, ti) => tm.fighters.forEach((id, i) => this.units.push(this.makeUnit(CONFIG.fighters[id], ti, i, tm.fighters.length, tm.tactics && tm.tactics[i], (tm.brains && tm.brains[i]) || tm.brain, tm.moods && tm.moods[i]))));
      this.mobs = []; this.circ = !(rule && rule.duel) && this.mc.shape === 'circle';      // 원형 맵 · 몬스터(코어 공급원)
      if (!this.duel && !this.pt && this.mc.core.mode === 'mob') this.initMobs();
      for (const u of this.units) { const p = u.f.passive; if (p && p.init) p.init(this, u); }
      if (this.duel) this.startDuel(rule);
      if (this.pt) this.ptInit();
    }

    /* 2대2 투기장: 서든데스와 같은 '순수 교전' 상태로 시작(코어·보스·부활 없음). 전투 AI 는 그대로 사용합니다 */
    startDuel(rule) {
      const A = this.cfg.arena, kx = A.w / CONFIG.duel.arena.w, ky = A.h / CONFIG.duel.arena.h, gap = (rule.gap || 30) * kx, spread = (rule.spread || 13) * ky, prot = rule.protect == null ? 2.5 : rule.protect;
      this.sudden = true; this.suddenAt = 0; this.rec.suddenAt = 0; this.duelMax = rule.maxTicks || 2400; this.duelUlt = rule.ultMul || 1;
      /* 부활제(rule.respawn): 죽어도 부활하고, 제한 시간 동안 킬 점수(score)가 높은 팀이 승리 · 동점이면 연장(다음 킬 승리) */
      this.dr = rule.respawn ? Object.assign({ base: 5, perDeath: 0.5, max: 9, protect: 2.5, overtime: 20 }, rule.respawn === true ? {} : rule.respawn) : null;
      if (rule.aug && typeof Aug !== 'undefined') Aug.init(this, rule.aug);          // 2대2 증강 (augment.js)
      if (rule.ultStart != null) for (const u of this.units) if (u.team < 2 && !u.struct) this.setUlt(u, 100 * rule.ultStart);
      this.zones = []; this.cores = []; this.bossPlan.forEach(p => { p.spawned = true; });
      for (const t of [0, 1]) {
        const us = this.units.filter(u => u.team === t && !u.struct);
        us.forEach((u, i) => {
          const sp = this.pushOut(A.w / 2 + (t ? 1 : -1) * this.ringR0() * 0.82, A.h / 2 + (i - (us.length - 1) / 2) * this.ringR0() * 0.28);
          u.x = u.px = sp.x; u.y = u.py = sp.y; u.facing = t ? -1 : 1;
          if (prot > 0) this.buff(u, 'spawn', prot, { name: '전투 준비', quiet: true, f: { invuln: true } });
        });
      }
      this.aiSudden();
    }

    makeUnit(F, team, i, n, tactic, brainId, mood) {
      if (this.duel && this.rule && this.rule.pure) { tactic = null; brainId = null; mood = { form: 50, mental: 50, trouble: 0, slack: 0, sk: {} }; }          // 순수 모드: 선수·전술 영향 없음(폼 50·멘탈 50 = 보정 0, 세부 능력치 = 중간값)
      const s = F.stats, ru = this.rule || {}, fm = (team === 1 && ru.foe) || {}, role = { ...F.ai, range: s.range };      // fm: 균열침공 등에서 2번 팀에만 거는 배율 {hp,atk,ap,def}
      const spp = this.spawnPt(team, i, n), x = spp.x, y = spp.y;
      /* 선수 폼/멘탈 — AI(brain) 행동에만 영향. 전투 능력치에는 반영하지 않음 */
      const BR = CONFIG.brain, SK = BR.stat, brainKey = BR.levels[brainId] ? brainId : BR.default, baseBr = BR.levels[brainKey];
      const psk = (mood && mood.sk) || Pros.typical(brainKey);           // 선수 세부 능력치 (없으면 등급 평균)
      const nz = id => clamp(((psk[id] != null ? psk[id] : SK.center) - SK.center) / SK.range, -1, 1);
      /* 클러치·침착성: 폼/멘탈/트러블/태업의 '나쁜 쪽' 영향을 AI 행동(brain)에서만 줄이거나 키웁니다. 능력치(공격·방어 등) 계산에는 쓰이지 않습니다 */
      const gk = SK.fx.clutch && SK.fx.clutch[0] ? SK.fx.clutch[0][2] : 0, guard = clamp(nz('clutch') * gk, SK.limits.moodGuard[0], SK.limits.moodGuard[1]), pen = 1 - guard;
      const form = mood && mood.form != null ? mood.form : 55;
      const mental = mood && mood.mental != null ? mood.mental : 70;
      const trouble = mood && mood.trouble != null ? mood.trouble : 0;
      const slack = mood && mood.slack != null ? mood.slack : 0;
      const fN0 = (form - 50) / 50, mN0 = (mental - 50) / 50, tN0 = trouble / 100, sN0 = slack / 100;
      let fN = fN0, mN = mN0; const tN = tN0 * pen, sN = sN0 * pen;                                        // AI 행동 보정용
      if (fN < 0) fN *= pen; if (mN < 0) mN *= pen;
      /* 전투 능력치는 폼/멘탈/트러블/태업에 영향받지 않음 (AI 판단만 보정) */
      const offMul = 1;
      const defMulM = 1;
      const spdMulM = 1;
      const aspdMulM = 1;
      const u = {
        id: team + '-' + i, f: F, ch: F, team, role, x, y, px: x, py: y,
        atk: s.atk * (ru.atkMul || 1) * (fm.atk || 1) * offMul, ap: s.ap * (ru.apMul || 1) * (fm.ap || 1) * offMul,
        def: s.def * (ru.defMul || 1) * (fm.def || 1) * defMulM, res: s.res * (ru.defMul || 1) * (fm.def || 1) * defMulM,
        spd: s.spd / TPS * (ru.spdMul || 1) * spdMulM, aspd: s.aspd / TPS * (ru.aspdMul || 1) * aspdMulM,
        ten: s.ten, pen: s.pen, ls: s.ls, crit: s.crit || 0, critDmg: s.critDmg || 1.5, mpMul: ru.mpMul || 1,
        cd: rnd(0.2, 0.8), target: null, retarget: 0, alive: true, facing: team === 0 ? 1 : -1, side: Math.random() < 0.5 ? 1 : -1,
        tac: this.readTac(tactic), tacRaw: tactic, hitT: -1e9, hurtT: -1e9, hitBy: null, form: F.form0 || null, scale: 1, glow: null, gauge: null,
        brainId: brainKey, brain: null, ignore: null, chase: null, caution: 0, cautionOff: 0, waitSince: 0,
        rdy: {}, fb: null, fbCd: 0, stuck: 0, actT: 0, forceGo: 0, detour: null, lastOff: 0, lastOffT: 0, intent: -1,
        st: [], cds: {}, rc: {}, bm: [], ultG: 0, ultCd: 0, mem: {}, deaths: 0, respawnAt: 0, regroupUntil: 0, goal: null, dmg: 0, healed: 0, kills: 0, fxHit: -1e9, fxAtk: -1e9, fxDead: 1e12,
        mood: { form, mental, trouble, slack, style: mood && mood.style }, taken: 0, skN: 0, ultN: 0, carry: [], depProg: 0, depAt: '', deliv: 0, coresIn: 0, dpts: 0
      };
      /* brain 은 공유 객체를 건드리지 않도록 복사 후 폼/멘탈/트러블 → 세부 능력치 순으로 보정 */
      u.brain = Object.assign({}, SK.defaults, baseBr);
      u.brain.skillPatience = Math.max(0.15, baseBr.skillPatience * (1 + fN * 0.22 + mN * 0.12 - tN * 0.25));
      u.brain.retreatHp = clamp((baseBr.retreatHp || 0.3) + Math.max(0, -mN) * 0.06 + tN * 0.08 + (fN < 0 ? -fN * 0.03 : 0), 0.1, 0.55);
      u.brain.chaseT = Math.max(1.2, (baseBr.chaseT || 4) * (1 + tN * 0.4 - mN * 0.12 + (fN < 0 ? -fN * 0.1 : 0)));
      u.brain.leash = Math.max(18, (baseBr.leash || 32) * (1 + tN * 0.2 - mN * 0.08));
      u.brain.ratio = Math.max(1.05, (baseBr.ratio || 1.6) * (1 - tN * 0.28 + sN * 0.12));
      u.brain.recastHold = Math.max(0.2, baseBr.recastHold * (1 + fN * 0.15 + mN * 0.1 - tN * 0.2));
      for (const id in SK.fx) {
        const n = nz(id);
        for (const [k, mode, w] of SK.fx[id]) u.brain[k] = mode === 'mul' ? u.brain[k] * (1 + w * n) : u.brain[k] + w * n;
      }
      for (const k in SK.limits) u.brain[k] = clamp(u.brain[k], SK.limits[k][0], SK.limits[k][1]);
      const DG = SK.dg, jn = clamp(nz('judge') + (Math.min(0, mN) * 0.4 + Math.min(0, fN) * 0.2) * pen + Math.max(0, mN) * 0.08 + Math.max(0, fN) * 0.04, -1, 1), cn = nz('clutch'), on = nz('obj'), tmn = nz('team'), pn = nz('posn');
      u.dg = { j: jn, reach: DG.reach * clamp(1 + DG.reachJ * jn + DG.reachO * on, 0.5, 1.6), team: tmn, posn: pn, bias: 0, biasAt: 0 };
      u.sn = { j: jn, c: cn, o: on, t: tmn, p: pn, r: nz('react'), u: nz('ult'), a: nz('aim'), f: nz('fight') };
      const GR = CONFIG.mind.grade;
      let ovr = mood && mood.ovr != null ? mood.ovr : null;                 // 선수 ovr (없으면 세부 능력치 평균으로 추정, 둘 다 없으면 등급 고정값)
      if (ovr == null && mood && mood.sk) { const v = Object.values(mood.sk); if (v.length) ovr = v.reduce((a, b) => a + b, 0) / v.length; }
      let g0 = GR.gr[brainKey] != null ? GR.gr[brainKey] : 0.67;
      if (GR.ovrOn && ovr != null) { const P = GR.gOvr; g0 = ovr <= P[0][0] ? P[0][1] : ovr >= P[P.length - 1][0] ? P[P.length - 1][1] : (() => { let i = 1; while (ovr > P[i][0]) i++; return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (ovr - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); })(); }
      u.g = clamp(g0 + GR.jMix * jn, 0, 1);
      u.obey = 1 - (1 - GR.obeyC) * Math.pow(1 - u.g, 2); u.callT = 0; u.callOk = true;
      const SQ = CONFIG.brain.skillAI, qv = n => clamp(SQ.gW * u.g + (1 - SQ.gW) * (0.5 + 0.5 * n), 0, 1);
      u.sq = { pick: qv(nz('aim')), combo: qv(nz('judge')), ult: qv(nz('ult')), esc: qv(nz('posn')) };
      if (u.tacRaw) {
        const tr = u.tacRaw, keep = {}; for (const k of ['job', 'fight']) keep[k] = Math.random() <= u.obey ? tr[k] : null;
        u.tac = this.readTac(keep);
      }
      for (const k of ['mission', 'act', 'fight', 'pos', 'entry', 'aim']) if (u.tac[k]) u.tac[k + 'S'] = clamp(u.tac[k + 'S'] * (GR.lv[0] + (GR.lv[1] - GR.lv[0]) * u.g), 0, 1);
      u.dgCore = null; u.dgUntil = 0; u.dgCd = 0;
      const obj = psk.obj != null ? psk.obj : SK.center;
      if (obj >= SK.objHi) u.brain.ensureBoss = true; else if (obj <= SK.objLo) u.brain.ensureBoss = false;
      if (mood && mood.fb && typeof Feedback !== 'undefined') Feedback.apply(u, mood.fb);
      u.hp = u.maxHp = u.hpShow = Math.round(s.hp * this.cfg.hpScale * (ru.hpMul || 1) * (fm.hp || 1));
      u.mpMax = s.mp; u.mp = s.mp * this.cfg.mana.startRatio;
      const all = F.forms ? [].concat(...Object.values(F.forms)) : F.skills;
      all.forEach(k => { u.cds[k.id] = Math.round(k.cd * TPS * this.cfg.skillStartCdRatio); });
      this.setUlt(u, 100 * this.cfg.ultStart);
      return u;
    }
    /* 궁극기 게이지(0~100): 기본 공격·스킬 사용으로 충전(ult.timed 궁은 cd초마다 시간으로 충전 — 모드변환 궁). ultCd는 HUD·기존 판단식 호환용 남은량(0이면 준비 완료) */
    setUlt(u, g) { u.ultG = Math.max(0, Math.min(100, g)); u.ultCd = u.ultG >= 100 ? 0 : Math.max(1, Math.round((1 - u.ultG / 100) * ticks(u.f.ult.cd))); }
    ultGain(u, v) { if (u.f && u.f.ult && !u.f.ult.timed && u.alive) this.setUlt(u, u.ultG + v * (this.duelUlt || 1) * (this.augOn ? Aug.ultMul(this, u) : 1) * this.cfg.ultRefCd / u.f.ult.cd * ((this.cfg.ultCharge && this.cfg.ultCharge[u.f.id]) || 1)); }      // 센 궁극기(cd 큼)일수록 천천히 충전 + 파이터별 배율(CONFIG.battle.ultCharge)
    skillsOf(u) { const F = u.f; return { list: F.forms ? F.forms[u.form] : F.skills, ult: F.ult }; }

    readTac(raw) {
      const T = CONFIG.tactics, o = {}, idOf = (k, tbl) => { const v = raw && raw[k], id = Array.isArray(v) ? v[0] : v; return tbl[id] ? id : null; };
      const jid = idOf('job', T.jobs), fid = idOf('fight', T.fights);
      for (const c of T.internal) { o[c.id] = null; o[c.id + 'L'] = 4; o[c.id + 'S'] = T.power; }
      const put = d => { for (const k in d) if (k !== 'scorer') o[k] = d[k]; };
      if (jid) { put(T.jobs[jid]); if (T.jobs[jid].scorer) o.scorer = true; }
      if (fid) put(T.fights[fid]);
      o.jobId = jid; o.fightId = fid;
      return o;
    }

    readStrat(raw) {
      const T = CONFIG.tactics, o = {};
      for (const c of T.team) {
        const v = raw && raw[c.id], id0 = Array.isArray(v) ? v[0] : v, id = c.options.some(x => x.id === id0) ? id0 : c.neutral;
        o[c.id] = id; o[c.id + 'L'] = 4; o[c.id + 'S'] = T.power;
      }
      const sd = (T.stances[o.stance] || {}).d || {};
      if (o.zone === 'center' && sd.zone) o.zone = sd.zone;
      if (o.boss === 'smart' && sd.boss) o.boss = sd.boss;
      o.engage = sd.engage || null; o.formation = sd.form || 'auto';
      ['engage', 'formation'].forEach(id => { o[id + 'L'] = 4; o[id + 'S'] = T.power; });
      return o;
    }

    emit(ev) { ev.t = this.t; if (this.onEvent) this.onEvent(ev); }

    /* ---------- 조회 도우미 (스킬 코드에서 사용) ---------- */
    sec(s) { return ticks(s); }
    dist(a, b) { return dist(a, b); }
    nearest(u, list) { return list.length ? nearestOf(u, list) : null; }
    lowest(list) { return list.length ? lowestOf(list) : null; }
    hidden(u) { return u.st.some(s => s.hidden || s.stealth); }
    gone(u) { return u.st.some(s => s.hidden); }          // 완전 사라짐(상승 등). 은신(stealth)은 행동·제출·충돌에 영향 없음
    foes(u) { return this.units.filter(e => e.team !== u.team && e.alive && !this.hidden(e)); }
    friends(u) { return this.units.filter(a => a.team === u.team && a.alive && !a.struct); }
    inCircle(list, x, y, r) { return list.filter(e => Math.hypot(e.x - x, e.y - y) <= r + 1); }
    inLine(list, x1, y1, x2, y2, w) {
      let hit = list.filter(e => segDist(e.x, e.y, x1, y1, x2, y2) <= w + 1.2);
      const ss = hit.filter(e => e.struct);                  // 적 구조물(오벨리스크)이 길을 막으면 그 뒤쪽은 맞지 않음
      if (ss.length) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, k = e => ((e.x - x1) * dx + (e.y - y1) * dy) / l2, lim = Math.min(...ss.map(k)); hit = hit.filter(e => k(e) <= lim + 1e-6); }
      return hit;
    }
    inCone(list, u, tx, ty, range, half) {
      const a = Math.atan2(ty - u.y, tx - u.x);
      const out = list.filter(e => {
        const d = Math.hypot(e.x - u.x, e.y - u.y); if (d > range + 1) return false; if (d < 1.5) return true;
        let da = Math.atan2(e.y - u.y, e.x - u.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
        return Math.abs(da) <= half;
      });
      const ss = out.filter(e => e.struct); if (!ss.length) return out;     // 구조물 뒤에 있는 대상은 부채꼴 공격도 맞지 않음
      return out.filter(e => e.struct || !ss.some(s => Math.hypot(s.x - u.x, s.y - u.y) < Math.hypot(e.x - u.x, e.y - u.y) && segDist(s.x, s.y, u.x, u.y, e.x, e.y) <= 3.2));
    }
    dir(u, t) { const d = Math.hypot(t.x - u.x, t.y - u.y) || 1; return { x: (t.x - u.x) / d, y: (t.y - u.y) / d }; }
    has(u, key) { return u.st.some(s => s.key === key); }
    clampPos(x, y) {
      const A = this.cfg.arena, p = this.pushOut(clamp(x, 2, A.w - 2), clamp(y, 5, A.h - 2)); let q = { x: clamp(p.x, 2, A.w - 2), y: clamp(p.y, 5, A.h - 2) };
      if (this.circ) { const cx = A.w / 2, cy = A.h / 2, R = this.ringR0() - 2.2, d = Math.hypot(q.x - cx, q.y - cy); if (d > R) q = { x: cx + (q.x - cx) * R / d, y: cy + (q.y - cy) * R / d }; }      // 원형 맵 밖으로 나가지 않음
      return q;
    }
    /* ---------- 장애물 ---------- */
    /* 2대2 투기장 원형 경기장: 반지름은 짧은 변 기준, CONFIG.duel.ring 설정대로 시간이 지나면 줄어듦 */
    ringR0() { const A = this.cfg.arena; return Math.min(A.w, A.h) / 2 - 2; }
    ringR(t) { const g = (this.rule && this.rule.ring) || (CONFIG.duel && CONFIG.duel.ring) || { start: 600, end: 2200, min: 0.35 }; return this.ringR0() * lerp(1, g.min, clamp(((t == null ? this.t : t) - g.start) / Math.max(1, g.end - g.start), 0, 1)); }
    inObs(x, y, pad) {
      pad = pad === undefined ? 1.8 : pad;
      if (this.duel) { const A = this.cfg.arena; if (Math.hypot(x - A.w / 2, y - A.h / 2) > this.ringR() - (pad - 1.8)) return RING; }
      else if (this.circ) { const A = this.cfg.arena; if (Math.hypot(x - A.w / 2, y - A.h / 2) > this.ringR0() - (pad - 1.8)) return RING; }
      for (const d of this.map.dead || []) { const q = polyNear(d, x, y); if (q.inside || q.d < pad) return d; }      // 진입 금지 구역(다각형)
      for (const o of this.map.obstacles) {
        if (o.t === 'c') { if (Math.hypot(x - o.x, y - o.y) < o.r + pad) return o; }
        else if (o.t === 'p') { if (x > o.x0 - pad && x < o.x1b + pad && y > o.y0 - pad && y < o.y1b + pad && segDist(x, y, o.x1, o.y1, o.x2, o.y2) < o.w / 2 + pad) return o; }      // 암벽·바리케이드(두께 있는 선분)
        else if (x > o.x - pad && x < o.x + o.w + pad && y > o.y - pad && y < o.y + o.h + pad) return o;
      }
      return null;
    }
    pushOut(x, y) {
      for (let k = 0; k < 3; k++) {
        const o = this.inObs(x, y); if (!o) break;
        if (Array.isArray(o)) { const q = polyNear(o, x, y); let vx = q.inside ? q.cx - x : x - q.cx, vy = q.inside ? q.cy - y : y - q.cy, d = Math.hypot(vx, vy); if (d < 1e-3) { vx = 1; vy = 0; d = 1; } x = q.cx + vx / d * 1.9; y = q.cy + vy / d * 1.9; continue; }
        if (o === RING) { const A = this.cfg.arena, cx = A.w / 2, cy = A.h / 2, d = Math.hypot(x - cx, y - cy) || 0.01, r = this.ringR() - 0.1; x = cx + (x - cx) / d * r; y = cy + (y - cy) / d * r; continue; }
        if (o.t === 'c') { const d = Math.hypot(x - o.x, y - o.y) || 0.01, r = o.r + 1.9; x = o.x + (x - o.x) / d * r; y = o.y + (y - o.y) / d * r; }
        else if (o.t === 'p') {
          const dx = o.x2 - o.x1, dy = o.y2 - o.y1, l2 = dx * dx + dy * dy || 1, k = clamp(((x - o.x1) * dx + (y - o.y1) * dy) / l2, 0, 1), cx = o.x1 + dx * k, cy = o.y1 + dy * k;
          let vx = x - cx, vy = y - cy, d = Math.hypot(vx, vy); if (d < 1e-3) { const L = Math.sqrt(l2); vx = -dy / L; vy = dx / L; d = 1; }
          const r = o.w / 2 + 1.9; x = cx + vx / d * r; y = cy + vy / d * r;
        } else {
          const pad = 1.9, dl = x - (o.x - pad), dr = o.x + o.w + pad - x, dt = y - (o.y - pad), db = o.y + o.h + pad - y, m = Math.min(dl, dr, dt, db);
          if (m === dl) x = o.x - pad; else if (m === dr) x = o.x + o.w + pad; else if (m === dt) y = o.y - pad; else y = o.y + o.h + pad;
        }
      }
      return { x, y };
    }

    /* ---------- 유효 스탯 ---------- */
    eff(u, k) {
      let v = u[k]; const T = u.tac, p = u.f.passive;
      if (T.act === 'rush') { if (k === 'spd') v *= 1 + CONFIG.tactics.p.rushSpd * T.actL; else if (k === 'def') v *= 1 - CONFIG.tactics.p.rushDef * T.actL; }
      for (const s of u.st) { if (s.mul && s.mul[k]) v *= s.mul[k]; if (s.add && s.add[k]) v += s.add[k]; }
      const tb = this.teamBuff[u.team];
      if (tb && tb.until > this.t) { if (tb.mul && tb.mul[k]) v *= tb.mul[k]; if (tb.add && tb.add[k]) v += tb.add[k]; }
      if (p && p.stat) v = p.stat(this, u, k, v);
      if (this.augOn) v = Aug.stat(this, u, k, v);
      if (k === 'spd') for (const s of u.st) if (s.slow) v *= 1 - s.slow;
      if (k === 'spd' && u.laneSlow) v *= 1 - u.laneSlow;
      if (k === 'spd' && u.carry && u.carry.length && !u.st.some(s => s.noCarrySlow)) { const K = this.mc.core; v *= 1 - Math.min(K.slowMax, this.coreSlots(u) * K.slowPer); }
      return v;
    }
    gain(u, v) { u.mp = Math.min(u.mpMax, u.mp + v * (u.st.some(s => s.manaMul) ? CONFIG.statusFx.poison : 1)); }

    /* ---------- 상태이상 / 버프 ---------- */
    addStatus(src, t, st) {
      if (!t.alive) return null;
      const old = t.st.find(s => s.key === st.key);
      if (old && st.cc && old.dur > st.dur && (old.slow || 0) >= (st.slow || 0)) return old;
      t.st = t.st.filter(s => s.key !== st.key); t.st.push(st);
      if (!old && !st.quiet) this.emit({ type: 'status', src, dst: t, name: st.name, good: st.good !== false });
      return st;
    }
    /* cc: 상태이상(둔화/기절/속박/침묵/중독/화상/빙결/공포/경직). 강인함으로 지속시간 단축 */
    cc(src, t, key, dur, o) {
      o = o || {}; const def = CONFIG.status[key], F = CONFIG.statusFx;
      if (!t.alive || !def) return null;
      if (this.evades && this.evades.length && this.evaded(src, t)) return null;
      if (def.cc && t.st.some(x => x.ccImmune)) return null;
      if (def.cc) dur *= 1 - clamp(this.eff(t, 'ten'), 0, 0.85);
      if (dur < 0.08) return null;
      const st = { key, name: def.name, good: false, cc: def.cc, dur: ticks(dur), src, quiet: !!o.quiet };
      if (key === 'slow') st.slow = o.amt || F.slow;
      else if (key === 'freeze') { st.slow = F.freezeSlow; st.dmgOut = F.freezeDmg; }
      else if (key === 'poison') st.manaMul = F.poison;
      else if (key === 'burn') st.healMul = F.burn;
      else if (key === 'stun') st.stun = true;
      else if (key === 'root') st.root = true;
      else if (key === 'silence') st.silence = true;
      else if (key === 'fear') st.fear = true;
      else if (key === 'stagger') st.stagger = true;
      else if (key === 'bleed') { st.bleed = true; st.dmgIn = 1 + F.bleed; }
      else if (key === 'blind') st.blind = true;
      return this.addStatus(src, t, st);
    }
    /* buff: 임의 버프/디버프. o = {name, good, mul:{stat:배율}, add:{stat:가산}, f:{플래그...}, quiet, src} */
    buff(t, key, dur, o) {
      o = o || {};
      const st = Object.assign({ key, name: o.name || key, good: o.good !== false, dur: ticks(dur), mul: o.mul, add: o.add, quiet: o.quiet }, o.f || {});
      return this.addStatus(o.src || t, t, st);
    }
    stunned(u) { return u.st.some(s => s.stun || s.knock); }
    rooted(u) { return u.st.some(s => s.root || s.stagger || s.channel || s.stun || s.knock); }
    tickStatus(u) {
      for (const s of [...u.st]) {          // 복사본 순회: 지속피해로 상태가 바뀌어도 안전
        s.dur--;
        if (s.knock) { const n = this.clampPos(u.x + s.vx, u.y + s.vy); u.x = n.x; u.y = n.y; }
        if (s.regen) this.recover(u, u.maxHp * s.regen / TPS);
        /* 지속피해(계열 상태이상, element-fx.js): s.dot = { raw, every(틱), type, leech } — every 틱마다 s.src 가 준 피해로 처리 (패시브 연쇄 없음) */
        if (s.dot && u.alive && s.dot.every > 0 && s.dur > 0 && s.dur % s.dot.every === 0) {
          const d = s.dot, src = s.src || u, r = this.deal(src, u, { type: d.type || 'magic', raw: d.raw, via: s.name, dot: true, noPassive: true });
          if (d.leech && r.dealt > 0 && src.alive && src !== u) { const a = Math.round(this.recover(src, r.dealt * d.leech)); if (a > 0) { src.healed += a; this.emit({ type: 'heal', src, dst: src, amt: a, drain: true }); } }
        }
        if (s.onTick && u.alive) s.onTick(this, u, s);
      }
      const gone = u.st.filter(s => s.dur <= 0 || (s.shield !== undefined && s.shield <= 0));
      if (gone.length) { u.st = u.st.filter(s => !gone.includes(s)); gone.forEach(s => { if (s.onEnd) s.onEnd(this, u, s); }); }
    }

    /* ---------- 피해 ---------- */
    /* 원피해 계산: base + atk×계수 + ap×계수 (효과 스탯 기준) */
    raw(u, base, kAtk, kAp) { return (base || 0) + (kAtk || 0) * this.eff(u, 'atk') + (kAp || 0) * this.eff(u, 'ap'); }
    /* o: {type:'phys'|'magic'|'true', raw, via, skill, basic, splash, path, dot, proj, noLeech, noPassive} */
    deal(src, t, o) {
      if (!t.alive) return { dealt: 0, absorbed: 0, kill: false };
      if (this.evades && this.evades.length && !o.basic && !o.dot && this.evaded(src, t)) return { dealt: 0, absorbed: 0, kill: false, dodged: true };      // 스킬 회피
      const type = o.type || 'phys', cfg = this.cfg;
      let raw = o.raw * rnd(1 - cfg.damage.variance, 1 + cfg.damage.variance), didCrit = !!o.crit;      // o.crit 은 표시용(이미 배율 적용), 기본 공격/rollCrit 스킬은 치명타 확률로 판정
      if (!o.crit && (o.basic || o.rollCrit) && Math.random() < Math.min(1, this.eff(src, 'crit'))) { raw *= this.eff(src, 'critDmg'); didCrit = true; }
      const sp = src.f.passive;
      if (o.skill && sp && sp.skillMul) raw *= sp.skillMul(this, src, o);
      if (sp && sp.dmgMul) raw *= sp.dmgMul(this, src, t, o);
      for (const s of src.st) if (s.dmgOut) raw *= s.dmgOut;
      if (this.augOn) raw *= Aug.dmgOut(this, src, t, o);
      let dmg = raw;
      if (type !== 'true') {
        const pen = clamp(this.eff(src, 'pen'), 0, 0.9), armor = Math.max(0, this.eff(t, type === 'magic' ? 'res' : 'def') * (1 - pen));
        dmg = raw * 100 / (100 + armor);
      }
      if (this.augOn) dmg *= Aug.dmgIn(this, src, t, o);
      const base = { type: 'attack', src, dst: t, hit: true, dtype: type, via: o.via, splash: o.splash, path: o.path, dot: o.dot, proj: o.proj || 'none', basic: o.basic, crit: didCrit };
      if (t.st.some(s => s.invuln)) { this.emit({ ...base, dmg: 0, immune: true }); return { dealt: 0, absorbed: 0, kill: false, immune: true }; }
      if (t.st.some(s => s.projBlock) && ((o.basic && o.proj && o.proj !== 'melee' && o.proj !== 'none') || o.path)) { this.emit({ ...base, dmg: 0, blocked: true }); return { dealt: 0, absorbed: 0, kill: false, blocked: true }; }     // 투사체 방어(마풍벽)
      if (t.st.some(s => s.block)) { this.emit({ ...base, dmg: 0, blocked: true }); return { dealt: 0, absorbed: 0, kill: false, blocked: true }; }
      if (!o.pierce && !o.dot && this.zones.some(z => z.guard && z.until > this.t && z.guard(this, src, t, o))) { this.emit({ ...base, dmg: 0, blocked: true }); return { dealt: 0, absorbed: 0, kill: false, blocked: true }; }     // 방패 장판(zone.guard): 공격선이 방패를 가로지르면 막힘 (관통·지속피해 제외)
      for (const s of t.st) if (s.dmgIn && !(o.pierce && s.dmgIn < 1)) dmg *= s.dmgIn;     // pierce: 피해감소 효과 무시
      dmg = Math.max(1, Math.round(dmg));
      const bz = o.pierce ? null : this.zones.find(z => z.kind === 'barrier' && z.team === t.team && z.hpS > 0 && Math.hypot(t.x - z.x, t.y - z.y) <= z.r);
      if (bz) { const a = Math.min(bz.hpS, dmg); bz.hpS -= a; dmg -= a; if (bz.hpS <= 0) bz.until = 0; if (dmg <= 0) { this.emit({ ...base, dmg: 0, blocked: true }); return { dealt: 0, absorbed: a, kill: false, blocked: true }; } }
      let rest = dmg, absorbed = 0;
      for (const s of t.st) if (!o.pierce && s.shield > 0 && rest > 0) { const a = Math.min(s.shield, rest); s.shield -= a; rest -= a; absorbed += a; }
      const tpp = t.f.passive; if (tpp && tpp.preHit && rest > 0) rest = tpp.preHit(this, t, rest, src, o);
      t.hp -= rest; src.dmg += rest; t.taken = (t.taken || 0) + rest;
      if (rest > 0 && !t.struct) { const h = t.dmgHist || (t.dmgHist = []); h.push(this.t, rest); }      // 최근 피해 기록 (제출 이탈 판단용)
      if (src !== t) { this.spot(t.team, src); t.hitT = this.t; t.hitBy = src; if (!o.dot) { t.hurtT = this.t; this.gain(src, cfg.mana.onHit); } }
      this.gain(t, cfg.mana.onHurt);
      if (t.hp <= 0 && this.augOn && !t.struct) Aug.save(this, t, src);          // 불굴·불사조 등: 치명타 구제
      let kill = false;
      if (t.hp <= 0) { t.hp = 0; t.alive = false; kill = true; if (!t.struct) src.kills++; }
      const res = { dealt: rest, absorbed, kill, raw: dmg, type };
      this.emit({ ...base, dmg: rest, kill, absorbed });
      if (kill) { this.rec.killVia = o.via || (o.basic ? '기본 공격' : ''); this.onDeath(src, t); }
      /* 생명력 흡수 */
      const ls = this.eff(src, 'ls');
      if (ls > 0 && rest > 0 && src.alive && !o.noLeech && !t.struct) {
        const amt = Math.round(this.recover(src, rest * ls * (o.basic ? 1 : 0.6)));
        if (amt > 0) { src.healed += amt; this.emit({ type: 'heal', src, dst: src, amt, drain: true }); }
      }
      if (!o.noPassive && !t.struct) {
        if (sp && sp.onDealt) sp.onDealt(this, src, t, res, o);
        const tp = t.f.passive; if (tp && tp.onHurt && t.alive) tp.onHurt(this, t, src, res, o);
      }
      if (this.augOn && !t.struct) Aug.after(this, src, t, res, o);
      return res;
    }
    /* 처형: 방어/보호막 무시하고 즉사 (무적/막기는 무효) */
    execute(src, t, via) {
      if (!t.alive) return { kill: false };
      if (t.team === 2) return this.deal(src, t, { type: 'true', raw: t.maxHp * 0.1, via, skill: true });     // 보스는 처형 면역(최대 체력 10% 고정 피해로 대체)
      if (t.st.some(s => s.invuln || s.block)) { this.emit({ type: 'attack', src, dst: t, hit: true, dmg: 0, immune: true, via }); return { kill: false }; }
      const d = t.hp; t.hp = 0; t.alive = false; src.dmg += d; src.kills++;
      this.emit({ type: 'attack', src, dst: t, hit: true, dmg: Math.round(d), dtype: 'true', via, kill: true, execute: true });
      this.rec.killVia = via || '';
      this.onDeath(src, t);
      return { kill: true, dealt: d };
    }

    /* ---------- 치유 / 보호막 ---------- */
    healFactor(a) { let f = this.duel && this.rule && this.rule.healMul != null ? this.rule.healMul : 1; for (const s of a.st) if (s.healMul !== undefined) f *= s.healMul; return Math.max(0, f); }          // 2대2 규칙 rule.healMul(예: 0.7) × 상태이상 치유 감소
    recover(a, amt) { const got = Math.min(amt * this.healFactor(a), a.maxHp - a.hp); if (got > 0) a.hp += got; return Math.max(0, got); }
    heal(src, a, amt, via) {
      if (!a.alive) return 0;
      const f = this.healFactor(a), got = Math.min(Math.round(amt * f), Math.round(a.maxHp - a.hp));
      if (got <= 0) return 0;
      a.hp = Math.min(a.maxHp, a.hp + got); src.healed += got;
      this.emit({ type: 'heal', src, dst: a, amt: got, via, reduced: f < 1 });
      for (const w of this.units) { const p = w.alive && w !== a && w.team === a.team && w.f && w.f.passive; if (p && p.onAllyHeal) p.onAllyHeal(this, w, a, got, src); }
      return got;
    }
    shield(src, a, amt, dur, via) {
      if (!a.alive) return;
      this.addStatus(src, a, { key: 'shield_' + via, name: via + ' 보호막', good: true, dur: ticks(dur), shield: Math.round(amt) });
    }

    /* ---------- 이동 연출 ---------- */
    blink(u, x, y) {                       // 순간이동
      const ox = u.x, oy = u.y, p = this.clampPos(x, y); u.x = p.x; u.y = p.y; u.px = u.x; u.py = u.y;
      this.emit({ type: 'move', src: u, x1: ox, y1: oy, x2: u.x, y2: u.y, color: u.f.color });
    }
    slide(u, x, y) {                       // 빠르게 미끄러지는 이동 (장애물에 막히면 그 앞에서 멈춤)
      const ox = u.x, oy = u.y, dx = x - ox, dy = y - oy, n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
      let nx = ox, ny = oy;
      for (let i = 1; i <= n; i++) { const qx = ox + dx * i / n, qy = oy + dy * i / n; if (this.inObs(qx, qy)) break; nx = qx; ny = qy; }
      const p = this.clampPos(nx, ny); u.x = p.x; u.y = p.y;
      this.emit({ type: 'move', src: u, x1: ox, y1: oy, x2: u.x, y2: u.y, color: u.f.color });
    }
    knock(src, t, d, from) {               // 넉백: 짧은 시간 밀려나며 행동 불가
      if (!t.alive || t.st.some(s => s.invuln || s.ccImmune)) return;
      if (this.evades && this.evades.length && this.evaded(src, t)) return;
      const o = from || src, dd = Math.hypot(t.x - o.x, t.y - o.y) || 1, n = 7;
      const vx = (t.x - o.x) / dd * d / n, vy = (t.y - o.y) / dd * d / n;
      this.addStatus(src, t, { key: 'knock', name: '넉백', good: false, dur: n, knock: true, vx, vy, src });
    }
    later(sec, fn) { this.timers.push({ at: this.t + ticks(sec), fn }); }
    /* zone: {x,y,r,dur,owner,kind,color,every(초),onTick(z,b),follow} */
    zone(o) {
      const z = Object.assign({ team: o.owner ? o.owner.team : -1, t0: this.t, kind: 'fog', color: '#a35bff' }, o);
      z.until = this.t + ticks(o.dur); z.everyT = o.every ? ticks(o.every) : 0; this.zones.push(z); return z;
    }
    coreSlots(u) { return u.carry.reduce((s, c) => s + c.slots, 0); }
    coreValue(u) { return u.carry.reduce((s, c) => s + c.value, 0); }
    newCore(type, x, y, lockSec, known) {
      const d = this.mc.core[type];
      const c = { id: ++this.coreSeq, x, y, type, value: d.value, slots: d.slots, lockUntil: lockSec ? this.t + ticks(lockSec) : 0, known: [true, true] };
      this.cores.push(c); return c;
    }
    spawnOk(x, y) {
      const C = this.mc.core.spawnClear, A = this.cfg.arena;
      if (x < 8 || x > A.w - 8 || y < 10 || y > A.h - 10 || this.inObs(x, y, C.obs)) return false;
      for (const a of this.axis.slice(0, 2)) if (Math.hypot(x - a.hx, y - a.hy) < C.base) return false;
      for (const z of this.map.zones) { const lim = z.hub ? C.pit : z.deposit ? C.deposit : 0; if (lim && Math.hypot(x - z.x, y - z.y) < lim) return false; }
      return true;
    }
    initCores() {
      const K = this.mc.core, A = this.cfg.arena, h = this.axis[0];
      if (K.mode === 'mob') return;                                  // 몬스터 모드: 코어는 자연 생성되지 않음
      this.nextWave = ticks(K.wave.every);
      for (let n = 0; n < K.startSmall; n++) for (let k = 0; k < 60; k++) {
        const a = rnd(0, Math.PI * 2), r = rnd(K.startRing[0], K.startRing[1]), x = h.hx + Math.cos(a) * r, y = h.hy + Math.sin(a) * r;
        if (this.spawnOk(x, y) && this.spawnOk(A.w - x, A.h - y)) { this.newCore('small', x, y, 0, false); this.newCore('small', A.w - x, A.h - y, 0, false); break; }
      }
    }
    waveTick(K) {
      if (K.mode === 'mob') return;
      const W = K.wave;
      if (this.t < this.nextWave) return;
      const final = (this.cfg.maxTicks - this.t) / TPS <= W.finalSec, A = this.cfg.arena;
      this.nextWave = this.t + ticks(W.every * (final ? W.finalEveryMul : 1));
      if (this.cores.length + W.count > W.max) return;
      this.waveN++;
      for (let n = 0; n < W.count; n += 2) {
        let p = null;
        for (let k = 0; k < 60 && !p; k++) {
          const x = rnd(10, A.w - 10), y = rnd(12, A.h - 12);
          if (this.spawnOk(x, y) && this.spawnOk(A.w - x, A.h - y)) p = { x, y };
        }
        if (!p) continue;
        this.newCore('small', p.x, p.y, 0, false);
        this.newCore('small', A.w - p.x, A.h - p.y, 0, false);
      }
    }
    dropCores(u) {
      const K = this.mc.core, n = u.carry.length;
      u.carry.forEach((c, i) => {
        const a = Math.PI * 2 * i / n + Math.random() * 0.8, r = n > 1 ? K.scatterR * (0.5 + Math.random() * 0.5) : 0, p = this.clampPos(u.x + Math.cos(a) * r, u.y + Math.sin(a) * r);
        c.x = p.x; c.y = p.y; c.lockUntil = this.t + ticks(K.lockSec); c.known = [true, true]; this.cores.push(c);
      });
      this.rec.cores.push({ t: this.t, kind: 'drop', team: u.team, n });
      this.emit({ type: 'drop', team: u.team, unit: u, n, x: u.x, y: u.y });
      if (this.aiDrop) this.aiDrop(u, n);
      u.carry = []; u.depProg = 0; u.depAt = ''; u.bail = null; u.bailN = 0;
    }
    tickCores() {
      const K = this.mc.core, us = this.units.filter(u => u.team < 2 && u.alive && !u.struct && !this.gone(u));
      if (!this.sudden) this.waveTick(K);
      for (const c of this.cores.slice()) {
        if (c.lockUntil > this.t) continue;
        let best = null, bd = K.pickR;
        for (const u of us) { const d = Math.hypot(u.x - c.x, u.y - c.y); if (d <= bd && this.coreSlots(u) + c.slots <= K.carryCap) { bd = d; best = u; } }
        if (!best) continue;
        this.cores.splice(this.cores.indexOf(c), 1); best.carry.push(c);
        this.rec.cores.push({ t: this.t, kind: 'pick', team: best.team, n: 1 });
        this.emit({ type: 'pick', team: best.team, unit: best, core: c });
        if (this.aiPick) this.aiPick(best, c);                                   // 상대 팀이 '코어가 사라졌다'는 사실로 보유량을 추정
      }
      const deps = this.map.zones.filter(z => z.deposit && !z.dead && !z.locked);
      for (const u of us) {
        const z = u.carry.length && !this.stunned(u) ? deps.find(q => q.base !== u.team && Math.hypot(u.x - q.x, u.y - q.y) <= q.r && !(u.bail && u.bail.zid === q.id && this.t < u.bail.retryAt)) : null;
        if (!z) { u.depProg = 0; u.depAt = ''; continue; }
        if (u.depAt !== z.id) { u.depAt = z.id; u.depProg = 0; }
        if (u.hurtT > (u.depSeen || -1e9)) { u.depSeen = u.hurtT; u.depProg *= K.deposit.hitKeep; }      // 제출 중 피격: 진행도 일부 손실
        u.depProg += 1 / ((K.deposit.channelSec + (K.deposit.perCoreSec || 0) * (u.carry.length - 1)) * TPS);
        if (u.depProg < 1) continue;
        const n = u.carry.length, pts = Math.round((this.coreValue(u) + (n >= K.deposit.comboAt ? K.deposit.comboBonus : 0)) * this.depMul(z, u.team) * 100) / 100;
        u.carry = []; u.depProg = 0; u.depAt = ''; u.bail = null; u.bailN = 0; u.deliv++; u.coresIn += n; u.dpts += pts;
        this.scoreAdd(u.team, pts, 'deliver');
        if (z.hp) {      // 상대 제출 지점에 쌓인 점수가 hp 에 닿으면 파괴 (마지막 한 곳은 남김)
          z.taken = (z.taken || 0) + pts / this.depMul(z, u.team);
          if (z.taken >= z.hp && !z.dead && (!this.mc.core.goal.lastSafe || this.map.zones.filter(q => q.deposit && q.base === z.base && !q.dead).length > 1)) { z.dead = true; this.rec.zones.push({ t: this.t, team: u.team, id: z.id, gate: !!z.gate }); this.emit({ type: 'goalBreak', team: u.team, zone: z }); }
        }
        if (this.aiDeposit) this.aiDeposit(u.team, n);
        this.rec.cores.push({ t: this.t, kind: 'deposit', team: u.team, n: pts, u: u.id, z: z.id });
        this.emit({ type: 'deposit', team: u.team, unit: u, pts, n, x: z.x, y: z.y, zone: z });
        if (this.sudden && this.suddenWinner == null) this.suddenWinner = u.team;
      }
    }
    tickBase() {      // 내 제출 지점 안: 우리 팀 체력 회복 · 본진→제출 지점 길 안의 적은 느려짐 (파괴된 지점은 효과 없음)
      const G = this.mc.core.goal; if (!G) return;
      for (const z of this.map.zones) if (z.gate) z.locked = this.map.zones.filter(q => q.deposit && q.base === z.base && !q.gate && q.dead).length < G.gate;      // 메인 지점: 위·아래 지점이 G.gate 곳 파괴되기 전에는 봉인
      const zs = this.map.zones.filter(z => z.deposit && z.base != null && !z.dead);
      for (const u of this.units) {
        if (u.team > 1 || !u.alive || u.struct) continue;
        let slow = 0;
        for (const z of zs) {
          if (z.base === u.team) { if (G.heal && u.hp < u.maxHp && Math.hypot(u.x - z.x, u.y - z.y) <= z.r) this.recover(u, u.maxHp * G.heal / TPS); }
          else if (G.laneSlow) { const a = this.axis[z.base]; if (segDist(u.x, u.y, a.hx, a.hy, z.x, z.y) <= G.laneW) slow = G.laneSlow; }
        }
        u.laneSlow = slow ? slow * (1 - clamp(this.eff(u, 'ten'), 0, 0.85)) : 0;
      }
    }
    tickZones() {
      for (const z of this.zones) {
        if (z.follow && z.owner) { if (!z.owner.alive) { z.until = 0; continue; } z.x = z.owner.x; z.y = z.owner.y; }
        if (z.onTick && z.everyT && (this.t - z.t0) % z.everyT === 0) z.onTick(z, this);
      }
      const ended = this.zones.filter(z => z.until <= this.t);
      if (ended.length) { this.zones = this.zones.filter(z => z.until > this.t); ended.forEach(z => { if (z.onEnd) z.onEnd(z, this); }); }
    }
    tickTimers() {
      if (!this.timers.length) return;
      const due = this.timers.filter(x => x.at <= this.t); if (!due.length) return;
      this.timers = this.timers.filter(x => x.at > this.t);
      due.forEach(x => x.fn(this));
    }
    setForm(u, form) { u.form = form; const p = u.f.passive; if (p && p.onForm) p.onForm(this, u, form); }

    /* ---------- 스킬 실행 ---------- */
    canCast(u, sk, slot) {
      if (u.st.some(s => s.stun || s.knock || s.silence || s.stagger || s.channel || s.hidden)) return false;
      if (sk.move && u.st.some(s => s.root || s.noDash)) return false;
      if (slot === 'ult') { if (u.ultCd > 0) return false; } else if ((u.cds[sk.id] || 0) > 0 || u.mp < sk.cost) return false;
      if (sk.avail && !sk.avail(this, u)) return false;
      return true;
    }
    exec(u, sk, pl, slot, label) {
      u.fxAtk = this.t;
      if (u.team < 2) { if (slot === 'ult') u.ultN = (u.ultN || 0) + 1; else u.skN = (u.skN || 0) + 1; }
      if (slot === 'ult' && u.team < 2) this.onUlt(u);
      this.emit({ type: 'skill', slot, src: u, name: label || sk.name, kind: sk.sfx || 'nuke', color: u.f.color });
      const r = sk.cast(this, u, pl) || {};
      const p = u.f.passive; if (p && p.onSkill) p.onSkill(this, u, sk, slot);
      return r;
    }
    /* 스킬을 '쿨타임 되자마자' 쓰지 않고 상황(교전 중, 다수/저체력 적, 아군 전투, 마나 여유)을 보고 씁니다. 오래 기다리면(참을성) 그냥 씁니다. */
    worth(u, sk, slot, pl, enemies, allies) {
      if (u.rdy[sk.id] === undefined) u.rdy[sk.id] = this.t;
      const waited = this.t - u.rdy[sk.id], kind = sk.sfx || 'nuke', hpR = u.hp / u.maxHp;
      const U = this.useOf(sk) || {}, SQ = CONFIG.brain.skillAI, Q = u.sq || { pick: 0.5, combo: 0.5, ult: 0.5, esc: 0.5 };
      if (U.mode === 'escape') {
        const rr = Math.min(U.rMax || 99, (U.r || 10) * (SQ.escLo + SQ.escHi * Q.esc));
        return enemies.some(e => e.team < 2 && !e.struct && dist(u, e) <= rr);
      }
      const tg0 = pl && pl.t && !pl.ally && pl.t.alive && pl.t.team !== u.team ? pl.t : null;
      if (tg0 && hpR >= SQ.emergencyHp) {
        const m = this.useReady(u, sk, tg0, pl), need = U.need || 1, qh = slot === 'ult' ? Q.ult : Q.combo;
        if (m < need) {
          const base = U.hold != null ? U.hold : (sk.stack ? SQ.stackHold : 0), cap = Math.min(base, (sk.cd || 99) * SQ.cdCap);
          let soon = true;
          if (sk.stack) soon = (1 - m) * sk.stack.min / Math.max(0.05, this.eff(u, 'aspd') * TPS) <= cap;
          else if (U.exec != null) soon = tg0.hp <= tg0.maxHp * (U.exec + SQ.execNear);
          if (soon && cap > 0 && waited < ticks(cap * qh)) return false;
        } else if ((U.burst != null ? U.burst : !!(sk.stack || U.exec != null)) && qh >= SQ.burstQ) return true;
      }
      const iv = this.intentVerdict(u, sk, slot, pl, enemies, allies);
      if (iv === true) return true;
      if (iv === false) { const hm = CONFIG.mind.intent.holdMul[u.mind.it.v]; if (!hm || waited < ticks(u.brain.skillPatience * hm)) return false; }
      if (waited >= (slot === 'ult' ? ticks(u.brain.ultWait) : sk.move ? ticks(u.brain.skillPatience * 1.5) : ticks(u.brain.skillPatience)) || hpR < 0.35) return true;
      const tg = (pl && pl.t) || u.target || (enemies.length ? nearestOf(u, enemies) : null);
      const near = enemies.filter(e => dist(u, e) <= 24);
      const engaged = (u.hitBy && u.hitBy.alive && this.t - u.hitT < 50) || (u.target && u.target.alive && dist(u, u.target) <= u.role.range + 4);
      const allyFight = allies.some(a => a !== u && (this.t - a.hitT < 50 || (tg && a.target === tg)));
      const crowd = tg ? enemies.filter(e => e !== tg && dist(e, tg) <= 10).length >= 1 : false;
      const lowT = !!tg && tg.hp < tg.maxHp * 0.55, mpRich = u.mp >= u.mpMax * 0.8;
      if (kind === 'shield') return near.length > 0 && (hpR < 0.8 || engaged || allies.some(a => a.hp < a.maxHp * 0.6));
      if (kind === 'buff') return near.length > 0 && (engaged || allyFight || near.length >= 2);
      if (slot === 'ult') return crowd || lowT || (engaged && allyFight) || allies.some(a => a.hp < a.maxHp * 0.4) || near.length >= 2;
      if (sk.move) { if (!tg) return false; return dist(u, tg) > u.role.range + 2 || lowT || near.length >= 2 || hpR < 0.5; }
      return (engaged || allyFight) && (lowT || crowd || mpRich || allyFight);
    }
    useOf(sk) { return sk.use || (CONFIG.skillUse && CONFIG.skillUse[sk.id]) || null; }
    skillTags(k) {
      if (k.tags) return k.tags;
      const U = this.useOf(k) || {}, src = (typeof k.cast === 'function' ? k.cast.toString() : '') + ' ' + (k.desc || ''), has = r => r.test(src), T = [];
      const cc = has(/\.cc\(|\.knock\(|기절|속박|침묵|공포|빙결|둔화|넉백|끌어당|경직/), heal = has(/\.heal\(/), ally = has(/friends\(|allies|아군/);
      if (U.mode === 'escape') T.push('escape');
      else if (k.move || k.sfx === 'dash') {
        if (has(/멀어지|후퇴|도망|회피|이탈|피신|탈출|뒤로|반대 방향|away|flee|retreat|-\s*d\.x|-\s*d\.y/)) { T.push('escape'); if (has(/적에게|지정한 적|돌진|돌격|향해/)) T.push('gapclose'); } else T.push('gapclose');
      }
      if (k.sfx === 'shield') T.push(ally ? 'peel' : 'escape', ...(ally ? [] : ['amp']));
      else if (k.sfx === 'buff') T.push('amp');
      else if (k.sfx === 'debuff' && !cc) T.push('amp');
      if (cc) { T.push('control'); if (has(/ring\(b, u\.x, u\.y|inCircle\([^)]*u\.x, u\.y|주변/)) T.push('peel'); }
      if (/b\.zone\(|장판|지대/.test(src)) T.push('zone');
      if (heal && (k.sfx === 'buff' || k.sfx === 'shield' || has(/회복|치유/))) T.push('heal');
      if (has(/healMul|'burn'|"burn"|치유 감소|화상/)) T.push('antiheal');
      if (U.exec != null || U.low >= 2 || has(/처형|낮을수록/)) T.push('finisher');
      return (k.tags = [...new Set(T)]);
    }
    logIntent(u) {
      const s = u.mind && u.mind.it;
      if (!s || u.team > 1 || u.struct || s.at === u.itLog) return;
      u.itLog = s.at;
      const R = this.rec.intents, fid = u.f && u.f.id; if (!fid) return;
      const row = ((R[u.team] = R[u.team] || {})[fid] = R[u.team][fid] || {});
      row[s.v] = (row[s.v] || 0) + 1;
    }
    tacWants(u, tags) {
      const T = u.tac || {}, X = CONFIG.mind.intent, m = X.tacMin != null ? X.tacMin : 0.5;
      if (T.act === 'rush' && (T.actS || 0) >= m && tags.some(k => k === 'gapclose' || k === 'control' || k === 'amp' || k === 'finisher')) return true;
      if (T.mission === 'hunt' && (T.missionS || 0) >= m && tags.some(k => k === 'gapclose' || k === 'control' || k === 'finisher')) return true;
      if ((T.fight === 'support' || T.entry === 'support') && (T.fightS || 0) >= m && tags.some(k => k === 'peel' || k === 'heal')) return true;
      return false;
    }
    intentVerdict(u, sk, slot, pl, enemies, allies) {
      const X = CONFIG.mind.intent, s = u.mind && u.mind.it;
      if (!s || this.t - s.at > ticks(X.fresh)) return null;
      const P = X.pref[s.v], tags = this.skillTags(sk);
      if (!P || !tags.length) return null;
      const go = tags.filter(k => P.go.includes(k)), hold = tags.some(k => P.hold.includes(k));
      if (go.length) return this.intentFit(u, s, go, pl, enemies, allies) ? true : (hold && !this.tacWants(u, tags) ? false : null);
      return hold && !this.tacWants(u, tags) ? false : null;
    }
    intentFit(u, s, tags, pl, enemies, allies) {
      const X = CONFIG.mind.intent, tg = pl && pl.t && pl.t.alive ? pl.t : null, al = s.ally && s.ally.alive ? s.ally : null;
      const foes = enemies.filter(e => e.team < 2 && !e.struct && dist(u, e) <= X.nearR), onAlly = !!(pl && pl.ally), tgFoe = tg && !onAlly ? tg : null;
      const ccd = e => e.st.some(x => x.cc || x.stun || x.root);
      return tags.some(k => {
        if (k === 'escape') return s.v === 'survive' && foes.length > 0;
        if (k === 'peel') {
          if (s.v === 'survive') return foes.length > 0 && (!onAlly || tg === u);
          return !!al && (onAlly ? !!tg && (tg === al || dist(tg, al) <= X.peelFit) : dist(u, al) <= X.peelFit + 6);
        }
        if (k === 'control') {
          if (!tgFoe || ccd(tgFoe)) return false;
          if (s.v === 'survive') return dist(tgFoe, u) <= (tgFoe.role.range || 6) + 4;
          if (s.v === 'peel') return !!al && (tgFoe === al.hitBy || dist(tgFoe, al) <= X.peelFit);
          return true;
        }
        if (k === 'gapclose') return !!tgFoe && dist(u, tgFoe) > u.role.range + 2;
        if (k === 'heal') return allies.some(a => a.alive && a.hp < a.maxHp * X.healHp);
        if (k === 'finisher') return !!tgFoe && tgFoe.hp <= tgFoe.maxHp * X.finHp;
        return foes.length > 0;
      });
    }
    stackOf(sk, u, t) {
      const S = sk.stack; if (!S) return 1;
      const v = S.fn ? S.fn(t, this) : S.self ? S.self(u) : 0;
      return clamp(v / S.min, 0, 1);
    }
    useReady(u, sk, t, pl) {
      const U = this.useOf(sk) || {}; let m = this.stackOf(sk, u, t);
      if (U.exec != null) m = Math.min(m, t.hp <= t.maxHp * U.exec ? 1 : 0);
      if (U.ready) m = Math.min(m, U.ready(this, u, t, pl));
      return m;
    }
    skillPick(u, en, r, min) {
      const c = [];
      for (const e of en) { const d = dist(u, e); if (d <= r && d >= min) c.push(e); }
      if (!c.length) return null;
      const sk = this.curSk, U = (sk && this.useOf(sk)) || {}, H = CONFIG.brain.skillAI, q = u.sq ? u.sq.pick : 0.5;
      const T = this.tp && this.tp[u.team], fc = T && T.focus, fe = fc && fc.e && fc.e.alive ? fc.e : null;
      let best = null, bs = -1e9;
      for (const e of c) {
        const hpR = e.hp / e.maxHp;
        let s = -dist(u, e) / H.distDiv;
        if (e === u.target) s += H.target * (H.targetFloor + (1 - H.targetFloor) * q);
        if (e === fe) s += H.focus * q;
        s += H.finish * (1 - hpR) * q;
        if (U.want && U.want(this, u, e)) s += H.want * q;
        if (U.low) s += U.low * (1 - hpR) * q;
        if (U.exec != null && hpR <= U.exec) s += H.exec * q;
        if (sk && sk.stack) s += H.stack * q * this.stackOf(sk, u, e);
        if (U.back && e.role && e.role.backline) s += H.back * q;
        if (U.cc && e.st.some(x => x.cc || x.stun || x.root)) s -= H.ccPen * q;
        if (e.st.some(x => x.invuln)) s -= H.immune;
        if (s > bs) { bs = s; best = e; }
      }
      return best ? { t: best } : null;
    }
    trySkill(u, sk, slot, enemies, allies, strict, gate) {
      if (!this.canCast(u, sk, slot)) return false;
      this.curSk = sk;
      const pl = sk.plan(this, u, enemies, allies, strict);
      this.curSk = null;
      if (!pl) return false;
      if (gate && !this.worth(u, sk, slot, pl, enemies, allies)) return false;
      delete u.rdy[sk.id];
      if (slot === 'ult') { this.setUlt(u, 0); if (this.augOn) Aug.onUlt(this, u); } else { u.mp -= sk.cost; u.cds[sk.id] = ticks(sk.cd * (this.augOn ? Aug.cdMul(this, u) : 1)); this.ultGain(u, this.cfg.ultSkill); }
      /* 스킬은 항상 나갑니다. 노린 상대가 피할 수 있는 상황이면 조준 vs 회피를 그때그때 계산해, 회피에 성공하면 이번 스킬의 효과를 그 상대만 받지 않습니다 (궁극기 제외) */
      const wt = slot !== 'ult' && pl.t && !pl.ally && pl.t.alive && pl.t.team !== u.team && pl.t.team < 2 && pl.t.sn && CONFIG.brain.stat.whiffKinds.includes(sk.sfx || 'nuke') ? pl.t : null;
      if (wt && this.aimDodge && Math.random() < this.aimDodge(u, wt, sk)) this.hmEvade(u, wt);
      const r = this.exec(u, sk, pl, slot);
      if (r.cd !== undefined && slot !== 'ult') u.cds[sk.id] = ticks(r.cd * (this.augOn ? Aug.cdMul(this, u) : 1));
      if (r.recast) u.rc[sk.id] = { until: this.t + ticks(r.recast), at: this.t };
      return true;
    }
    tryRecast(u, sk, slot, enemies, allies, gate) {
      const rc = u.rc[sk.id]; if (!rc) return false;
      if (rc.until <= this.t) { delete u.rc[sk.id]; return false; }
      if (!sk.recast || u.st.some(s => s.stun || s.knock || s.silence || s.stagger || s.channel || s.hidden)) return false;
      if (sk.recast.move && u.st.some(s => s.root || s.noDash)) return false;
      const pl = sk.recast.plan(this, u, enemies, allies); if (!pl) return false;
      if (gate) {                                  // 바로 다시 쓰지 않고, 처치/다수/접근 같은 좋은 순간이나 만료 직전에 사용
        const age = this.t - (rc.at || 0), left = rc.until - this.t, tg = pl.t || u.target;
        if (age < ticks(0.5)) return false;
        const good = u.hp < u.maxHp * 0.4 || (tg && (tg.hp < tg.maxHp * 0.5 || enemies.filter(e => dist(e, tg) <= 9).length >= 2 || (sk.recast.move && dist(u, tg) > u.role.range + 4)));
        if (!good && left > ticks(u.brain.recastHold)) return false;
      }
      delete u.rc[sk.id];
      u.fxAtk = this.t;
      this.emit({ type: 'skill', slot, src: u, name: sk.name + ' (재시전)', kind: sk.sfx || 'dash', color: u.f.color });
      sk.recast.cast(this, u, pl);
      return true;
    }
    ultReady(u) {
      if (!u.alive || this.over) return false;
      const ult = u.f.ult;
      if (u.rc[ult.id] && u.rc[ult.id].until > this.t) return !u.st.some(s => s.stun || s.knock || s.silence || s.hidden);
      return this.canCast(u, ult, 'ult');
    }
    /* 플레이어 수동 궁극기 */
    castUlt(uid) {
      const u = this.units.find(x => x.id === uid);
      if (!u || !u.alive || this.over) return { ok: false, msg: '사용할 수 없습니다.' };
      const ult = u.f.ult, enemies = this.foes(u), allies = this.friends(u);
      if (u.rc[ult.id] && u.rc[ult.id].until > this.t) { if (this.tryRecast(u, ult, 'ult', enemies, allies)) return { ok: true }; return { ok: false, msg: '지금은 쓸 대상이 없습니다.' }; }
      if (u.st.some(s => s.stun || s.knock)) return { ok: false, msg: '행동 불가 상태입니다.' };
      if (u.st.some(s => s.silence)) return { ok: false, msg: '침묵 상태입니다.' };
      if (u.ultCd > 0) return { ok: false, msg: '재사용 대기 중입니다.' };
      if (ult.avail && !ult.avail(this, u)) return { ok: false, msg: ult.availMsg || '지금은 사용할 수 없습니다.' };
      if (!this.canCast(u, ult, 'ult')) return { ok: false, msg: '지금은 사용할 수 없습니다.' };
      return this.trySkill(u, ult, 'ult', enemies, allies, false) ? { ok: true } : { ok: false, msg: '지금은 쓸 대상이 없습니다.' };
    }

    /* ---------- 이동 / 포지셔닝 ---------- */
    blocked(u, nx, ny) {
      if (this.inObs(nx, ny)) return true;
      const m = this.cfg.unitRadius * 2 * 0.98;
      for (const e of this.units) {
        if (!e.alive || e === u || e.struct || this.hidden(e)) continue;
        const d = Math.hypot(nx - e.x, ny - e.y);
        if (e.team === u.team) { if (d < m * 0.85 && d < dist(u, e)) return true; continue; }       // 아군끼리도 겹쳐 비비지 않도록 비켜 감
        if (d < m && d < dist(u, e)) return true;
      }
      return false;
    }
    step(u, tx, ty, maxStep, away) {
      if (this.rooted(u)) return;
      let spd = Math.min(this.eff(u, 'spd'), maxStep);
      if (spd <= 0) return;
      u.intent = this.t;
      const A = this.cfg.arena, base = Math.atan2(ty - u.y, tx - u.x) + (away ? Math.PI : 0) + (u.detour && u.detour.until > this.t ? u.detour.ang : 0);
      let seq = [0, 0.7, -0.7, 1.3, -1.3, 1.9, -1.9];
      if (u.lastOff && this.t - u.lastOffT < 14) seq = [u.lastOff, ...seq.filter(o => o !== u.lastOff)];       // 돌아가던 방향을 유지해 좌우로 떨지 않게
      for (const off of seq) {
        const a = base + off * u.side, nx = clamp(u.x + Math.cos(a) * spd, 2, A.w - 2), ny = clamp(u.y + Math.sin(a) * spd, 5, A.h - 2);
        if (!this.blocked(u, nx, ny)) { u.x = nx; u.y = ny; u.actT = this.t; if (off) { u.lastOff = off; u.lastOffT = this.t; } else u.lastOff = 0; return; }
      }
    }
    kite(u, th) {
      const A = this.cfg.arena;
      let ax = u.x - th.x, ay = u.y - th.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
      if ((u.x < 9 && ax < 0) || (u.x > A.w - 9 && ax > 0)) { ax = 0; ay = u.y < th.y ? -1 : 1; if ((u.y < 8 && ay < 0) || (u.y > A.h - 6 && ay > 0)) ay = -ay; }
      else if ((u.y < 8 && ay < 0) || (u.y > A.h - 6 && ay > 0)) { ay = 0; ax = this.axis[u.team].fx >= 0 ? -1 : 1; }
      this.step(u, u.x + ax * 10, u.y + ay * 10, this.eff(u, 'spd'), false);
    }
    flee(u, src) {
      const A = this.cfg.arena, ax = u.x - src.x, ay = u.y - src.y, d = Math.hypot(ax, ay) || 1, spd = this.eff(u, 'spd');
      const nx = clamp(u.x + ax / d * spd, 2, A.w - 2), ny = clamp(u.y + ay / d * spd, 5, A.h - 2);
      if (!this.inObs(nx, ny)) { u.x = nx; u.y = ny; } else if (!this.inObs(nx, u.y)) u.x = nx; else if (!this.inObs(u.x, ny)) u.y = ny;
      u.facing = ax > 0 ? 1 : -1;
    }
    /* 재정비: 체력이 떨어졌거나 스킬이 모두 쿨타임인데 수적으로 밀릴 때 잠시 아군 쪽으로 물러납니다 (원거리는 물러나며 사격) */
    safePoint(u, allies, threats) {
      const A = this.cfg.arena, X = CONFIG.mind.retreat, ax = this.axis[u.team], rx = -ax.fx, ry = -ax.fy, cands = [];
      const cx = threats.length ? threats.reduce((a, e) => a + e.x, 0) / threats.length : u.x - rx * 10, cy = threats.length ? threats.reduce((a, e) => a + e.y, 0) / threats.length : u.y - ry * 10;
      const gap = this.retreatGap(threats), half = A.w / 2, depth = c => ((c.x - A.w / 2) * rx + (c.y - A.h / 2) * ry) / half;
      for (const a of allies) if (a !== u && a.alive && !this.gone(a) && a.hp > a.maxHp * 0.4) cands.push({ x: a.x + rx * 2, y: a.y + ry * 2, w: 1 });
      cands.push({ x: clamp(u.x + rx * X.step, 8, A.w - 8), y: clamp(u.y + ry * X.step + (A.h / 2 - u.y) * 0.2, 5, A.h - 5), w: 0.6 });
      if (u.hp < u.maxHp * 0.5) for (const p of this.stations(u.team)) if (p.readyAt <= this.t + this.sec(u.brain.waitPod ? 10 : 3) && !threats.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 14)) cands.push({ x: p.x, y: p.y, w: 1.3, pod: true });
      const pick = limit => {
        let best = null, bs = -1e9;
        for (const c of cands) {
          if (this.inObs(c.x, c.y, 2)) continue;
          if (limit && !c.pod && depth(c) > X.depthCap) continue;
          const sc = Math.min(gap, Math.hypot(c.x - cx, c.y - cy)) + c.w * 8 - Math.hypot(c.x - u.x, c.y - u.y) * 0.15;
          if (sc > bs) { bs = sc; best = c; }
        }
        return best;
      };
      return pick(u.hp > u.maxHp * X.deepHp) || pick(false);
    }
    retreatGap(threats) { const X = CONFIG.mind.retreat; return Math.max(X.gapMin, ...threats.map(e => (e.role.range || 6) + X.gapAdd)); }
    /* ---------- 두뇌 (AI 지능 단계 C~S) ----------
       추격 제한 / 회복·보스 우선 / 즉시 후퇴 / 수적 열세 시 대기 — 파라미터는 CONFIG.brain.levels */
    power(u) {
      const P = CONFIG.mind.grade.pw, dm = u.atk + u.ap, F = u.f, rg = (u.role && u.role.range) || 6;
      const off = u.atk * (1 - P.aspd + P.aspd * (u.aspd ? u.aspd * TPS : 1)) + u.ap + 20;
      const tough = 1 + (dm > 0 ? (u.atk * (u.def || 0) + u.ap * (u.res || 0)) / (dm * 100) : 0) * P.tough;
      let m = 1 + P.range * Math.max(0, Math.min(30, rg) - 6);
      if (u.ultCd <= 0) m *= 1 + P.ult;
      const sk = F && (F.forms ? F.forms[u.form] : F.skills);
      if (sk && u.cds && sk.some(k => (k.sfx === 'shield' || k.sup) && !(u.cds[k.id] > 0) && u.mp >= (k.cost || 0))) m *= 1 + P.sup;
      return off * Math.max(1, u.hp) * tough * m / 1000 / P.norm;
    }
    assess(u, enemies, allies) {
      const D = u.dg, DG = CONFIG.brain.stat.dg, fr = 32 + (D ? DG.foeJ * Math.max(0, D.j) : 0), mr = 28 + (D ? DG.mateR * D.team : 0);
      const foes = enemies.filter(e => e.team < 2 && !e.struct && !this.hidden(e) && dist(u, e) <= fr);
      const mates = allies.filter(a => a === u || (a.alive && !this.gone(a) && dist(u, a) <= mr)); if (!mates.includes(u)) mates.push(u);
      if (D && this.t >= D.biasAt) { D.biasAt = this.t + ticks(DG.biasSec); D.bias = (Math.random() * 2 - 1) * DG.noise * (1 - D.j) / 2; }
      const fp = foes.reduce((x, e) => x + this.power(e), 0) * (1 + (D ? D.bias : 0)), mp = mates.reduce((x, a) => x + this.power(a), 0) || 1;
      return { ratio: fp / mp, foes, mates };
    }
    stayVal(u, enemies, reach0) {
      const foes0 = enemies.filter(e => !e.struct && e.team < 2 && dist(u, e) <= reach0); let v = 0;
      for (const e of foes0) { const d0 = dist(u, e); v += (e.hp < e.maxHp * 0.28 && d0 <= u.role.range + 4) ? 3.5 : (d0 <= u.role.range + 2 ? 1.6 : 0.7); }
      if (u.hp < u.maxHp * 0.28) v *= 0.4;
      return { v, foes0 };
    }
    coreCand(u, enemies, allies, fits) {
      const D = u.dg, X = CONFIG.brain.stat.dg, team = u.team; let best = null, bs = -1e9;
      const foes = enemies.filter(e => e.team < 2 && !e.struct && !this.hidden(e));
      for (const c of this.cores) {
        if (!c.known[team] || !fits(c)) continue;
        const d = dist(u, c); if (d > D.reach) continue;
        let fp = 0, mp = this.power(u), race = 1e9;
        for (const e of foes) { const de = Math.hypot(e.x - c.x, e.y - c.y); if (de <= X.guardR) fp += this.power(e); if (de < race) race = de; }
        for (const a of allies) if (a !== u && a.alive && !this.gone(a) && Math.hypot(a.x - c.x, a.y - c.y) <= X.guardR + 8) mp += this.power(a);
        const r = fp > 0 ? fp / mp * (1 + D.bias) : 0;
        if (fp > 0 && r > X.contest * (1 + (X.contestNeed || 0) * Math.max(0, this.sit[team].need))) continue;      // 점수가 뒤질수록 적이 있는 코어도 감수하고 노림
        if (fp === 0 && d > 12 && race < d * X.race) continue;
        const sc = c.value * X.val - d / X.dist - X.guardPen * r + (c === u.dgCore ? 0.5 : 0);
        if (sc > bs) { bs = sc; best = c; }
      }
      return best ? { c: best, sc: bs } : null;
    }
    /* 바로 근처(grabR) 코어는 다른 목표 중이어도 주워 갑니다. 적이 나보다 코어에 가까우면 제외 */
    grabNear(u, enemies) {
      const K = this.mc.core; if (!K.grabR || this.sudden) return false;
      const slots = this.coreSlots(u); if (slots >= K.carryCap) return false;
      let best = null, bd = K.grabR;
      for (const c of this.cores) {
        if (!c.known[u.team] || c.lockUntil > this.t || slots + c.slots > K.carryCap) continue;
        const d = dist(u, c); if (d > bd) continue;
        if (enemies.some(e => e.team < 2 && !e.struct && e.alive && !this.hidden(e) && Math.hypot(e.x - c.x, e.y - c.y) < d)) continue;
        bd = d; best = c;
      }
      if (!best) return false;
      u.goal = { type: 'core', c: best }; u.target = null; u.chase = null; this.objective(u, enemies); return true;
    }
    /* 교전 중 코어 판단: 점수 필요도·한타 창·국지 전력비·지시(기조/임무)를 한 점수로 비교해 싸울지 코어로 빠질지 정합니다 */
    dgStep(u, enemies, allies, aggro) {
      const D = u.dg, X = CONFIG.brain.stat.dg, K = this.mc.core;
      if (!D || this.sudden) return false;
      const team = u.team, Sit = this.sit[team], slots = this.coreSlots(u), fits = c => this.cores.includes(c) && c.lockUntil <= this.t && slots + c.slots <= K.carryCap;
      if (u.dgCore && u.dgUntil > this.t && fits(u.dgCore)) {
        if (this.t - u.hitT < ticks(X.hitSec) && this.assess(u, enemies, allies).ratio > X.holdOdds * (1 - 0.3 * D.j)) { u.dgCore = null; u.dgUntil = 0; u.dgCd = this.t + ticks(X.cool); return false; }
        u.goal = { type: 'core', c: u.dgCore }; u.target = null; u.chase = null; this.objective(u, enemies); return true;
      }
      u.dgCore = null;
      if (this.t < u.dgCd || slots >= K.carryCap) return false;
      const st = this.stayVal(u, enemies, Math.max(aggro, 28)); if (!st.foes0.length) return false;
      const A = this.assess(u, enemies, allies), cand = this.coreCand(u, enemies, allies, fits); if (!cand) return false;
      const cur = this.cur[team], ms = this.mission(u, cur), W = cur ? cur.W : null;
      let gain = clamp(X.gain0 + Sit.need * X.gainNeed, X.gainMin, X.gainMax), stay = st.v * clamp(1.5 - X.oddsStay * A.ratio, 0.5, 1.3);
      if (Sit.need > 0) stay *= 1 - X.stayNeed * Sit.need;      // 점수가 뒤질수록 싸움 가치를 낮춰 코어를 우선
      if (Sit.win === 'open') stay += X.openStay * (0.6 + 0.4 * u.sn.t); else if (Sit.win === 'avoid') stay -= X.avoidStay;
      if (W) gain *= clamp(W.core / Math.max(0.6, W.kill), 0.6, 1.8);
      if (ms === 'collect') gain *= 1.25; else if (ms === 'hunt' || ms === 'ambush') stay *= 1.25;
      if (X.base * gain + cand.sc <= stay + X.margin * (1 - X.marginJ * D.j)) return false;
      u.dgCore = cand.c; u.dgUntil = this.t + ticks(X.hold);
      u.goal = { type: 'core', c: cand.c }; u.target = null; u.chase = null; this.objective(u, enemies); return true;
    }
    retreatMove(u, allies, threats) {
      const R = u.role, t = u.target, p = this.safePoint(u, allies, threats);
      if (R.range >= 10 && t && t.alive && !this.hidden(t) && dist(u, t) <= R.range && u.cd >= 1 && !u.st.some(s => s.disarm)) { u.cd -= 1; u.fxAtk = this.t; u.actT = this.t; this.attack(u, t); return; }
      if (threats.length && threats.every(e => dist(u, e) >= this.retreatGap(threats)) && this.t - u.hitT > 20) { u.actT = this.t; return; }
      if (p) { if (Math.abs(p.x - u.x) > 0.5) u.facing = p.x > u.x ? 1 : -1; this.stepNav(u, p.x, p.y, this.eff(u, 'spd')); }
    }
    podRun(u, near, enemies) {
      const B = u.brain; if (!B.podRun || this.sudden || u.hp > u.maxHp * 0.6) return false;
      if (u.hitBy && u.hitBy.alive && this.t - u.hitT < 30) return false;
      if (near.some(e => e.team < 2 && !e.struct && e.hp < e.maxHp * 0.3 && dist(u, e) <= u.role.range + 3)) return false;
      const ps = this.stations(u.team).filter(p => p.readyAt <= this.t + this.sec(2) && dist(u, p) <= B.podRun && !enemies.some(e => e.team < 2 && !e.struct && Math.hypot(e.x - p.x, e.y - p.y) < 8));
      if (!ps.length) return false;
      u.goal = { type: 'pod', pod: ps.reduce((a, p) => (dist(u, a) <= dist(u, p) ? a : p)) }; this.objective(u, enemies); return true;
    }

    engagedAlly(a) { return this.t - a.hitT < CONFIG.tactics.p.assistWindow || !!(a.target && a.target.alive && !this.hidden(a.target) && dist(a, a.target) <= a.role.range + 8); }
    holdLimit(u, allies) {
      const T = u.tac, TP = CONFIG.tactics.p, others = allies.filter(a => a !== u && a.tac.pos !== 'cover');
      if (!others.length) return null;
      const most = Math.max(...others.map(a => this.ahead(a)));
      if (T.pos === 'cover') return most - (TP.coverBack + TP.coverStep * T.posL);
      if (T.entry === 'first' || T.entry === 'flank') return null;
      if (T.entry === 'support') return most - (TP.coverBack + TP.coverStep * 3);
      if (T.entry === 'late' && !allies.some(a => a !== u && a.alive && this.engagedAlly(a))) return most - (TP.coverBack + TP.coverStep * 3);
      if (!u.role.backline) return null;
      if ((T.act === 'rush' && T.actS >= 0.5) || T.pos === 'front' || (T.fight === 'solo' && T.fightS >= 0.6)) return null;
      const fr = others.filter(a => a.role.front);
      if (!fr.length) return null;
      const gap = this.roleGap(u) + (this.tp[u.team].asn ? CONFIG.mind.fstate.exposeGap : 0);      // 역할 이동: 정도가 높을수록 전열 뒤 간격을 넓게
      return Math.max(...fr.map(a => this.ahead(a))) - gap;
    }
    posPoint(u, allies) {
      const T = u.tac, A = this.cfg.arena, TP = CONFIG.tactics.p, ax = this.axis[u.team];
      if (T.pos === 'front' || T.entry === 'first') { const fx = TP.frontBase + TP.frontStep * (T.posL - 1), k = ax.len * fx - this.ahead(u); return { x: u.x + ax.fx * k, y: u.y + ax.fy * k }; }
      if (T.pos === 'cover') {
        const lim = this.holdLimit(u, allies), k = lim == null ? 0 : lim - this.ahead(u), px = -ax.fy, py = ax.fx;
        const lat = (u.x - ax.hx) * px + (u.y - ax.hy) * py, sg = lat >= 0 ? 1 : -1;      // 중심 축의 어느 쪽 가장자리로 붙을지
        const d = Math.min(10, Math.max(0, A.h * 0.42 - Math.abs(lat)) * T.posS * 0.8);
        let pt = { x: u.x + ax.fx * k + px * sg * d, y: u.y + ax.fy * k + py * sg * d };
        const al = allies.filter(a => a !== u && a.alive && !this.gone(a));
        if (al.length) { const m = nearestOf(u, al), dd = Math.hypot(pt.x - m.x, pt.y - m.y); if (dd > 22) { const f = 22 / dd; pt = { x: m.x + (pt.x - m.x) * f, y: m.y + (pt.y - m.y) * f }; } }
        return { x: clamp(pt.x, 8, A.w - 8), y: clamp(pt.y, 8, A.h - 8) };
      }
      return null;
    }
    seekStep(u, t) {
      const p = u.f.passive; if (!p || !p.seek) return false;
      const r = p.seek(this, u, t); if (!r || !(Math.random() < r.w)) return false;
      const d = dist(u, r); if (d > 1) this.step(u, r.x, r.y, d, false);
      return true;
    }
    drift(u, allies) { const p = this.posPoint(u, allies); if (p && dist(u, p) > 3) this.step(u, p.x, p.y, dist(u, p), false); }
    move(u, t, d, enemies, allies) {
      const R = u.role, T = u.tac, TP = CONFIG.tactics.p;
      if ((T.fight === 'support' || T.entry === 'support') && d > R.range) {
        const a = this.assistTarget(u, allies);
        if (a && dist(u, a) > TP.assistBase + TP.assistStep * T.fightL) { this.stepNav(u, a.x, a.y, dist(u, a) - TP.assistBase); return; }
      }
      let kd = R.kite || 0;
      if (T.act === 'rush') kd *= 1 - T.actS;
      else if (T.act === 'retreat' && u.hp < u.maxHp * (TP.retreatHp0 + TP.retreatHpStep * T.actL)) kd = (R.kite || TP.retreatBase) * (1 + TP.retreatMul * T.actS) + TP.retreatAdd * T.actS;
      if (kd > 0) { const real = enemies.filter(e => !e.struct); if (real.length) { const th = nearestOf(u, real); if (dist(u, th) < kd) { this.kite(u, th); return; } } }
      let want = R.range * 0.9;
      if (T.act === 'rush') want = Math.max(3, R.range * (0.9 - 0.45 * T.actS));
      if (d <= want) { if (!this.seekStep(u, t)) this.drift(u, allies); return; }
      const lim = this.holdLimit(u, allies);
      if (lim != null && this.ahead(u) >= lim && u.forceGo <= this.t) { this.drift(u, allies); return; }
      const fl = this.flankPoint(u, t, want);
      if (fl) { this.stepNav(u, fl.x, fl.y, Math.max(0.2, dist(u, fl))); return; }
      const ap = this.approach(u, t, allies, want);
      this.stepNav(u, ap.x, ap.y, ap === t ? d - want * 0.95 : Math.max(0.2, dist(u, ap)));
    }
    /* 같은 적을 노리는 근접 아군끼리 서로 다른 각도로 접근해 한 점에 몰려 비비지 않게 합니다 */
    approach(u, t, allies, want) {
      if (want > 12) return t;
      const mates = allies.filter(a => a !== u && a.alive && a.target === t && dist(a, t) < want + 9);
      if (!mates.length) return t;
      const ids = [u, ...mates].sort((a, b) => (a.id < b.id ? -1 : 1)), k = ids.indexOf(u), n = ids.length, home = Math.atan2(-this.axis[u.team].fy, -this.axis[u.team].fx);
      const ang = home + (k - (n - 1) / 2) * 0.95, r = Math.max(2.5, want * 0.9), p = this.pushOut(t.x + Math.cos(ang) * r, t.y + Math.sin(ang) * r);
      return { x: p.x, y: p.y };
    }

    pick(u, enemies, allies) {
      const T = u.tac, TP = CONFIG.tactics.p;
      const maxAtk = Math.max(...enemies.map(e => e.atk + e.ap)), fc = this.tp[u.team].focus, fcE = fc && fc.e.alive ? fc.e : null;
      let best = null, bs = Infinity;
      for (const e of enemies) {
        const thr = (e.role.threat || 1) / (e.tac.pos === 'cover' ? 1 + TP.coverHide * e.tac.posL : 1);
        let s = dist(u, e) / thr;
        if (e.team === 2) s *= u.goal && u.goal.type === 'boss' ? 0.75 : u.goal && u.goal.type === 'stage' ? 4 : 1.6;
        else if (e.team === 3) { const mc = 0.5 + 0.5 * T.missionS; s *= u.goal && u.goal.type === 'camp' && u.goal.m === e.mobDef ? lerp(1, TP.mobGoal, mc) : e.mobT === u ? TP.mobHit : lerp(1, TP.mobIdle, 1 - 0.5 * (u.goal && u.goal.type === 'camp' ? mc : 0)); }      // 사냥 목표인 몬스터를 우선, 아니면 선수 쪽을 먼저
        if (T.aim === 'weak') s *= 1 - TP.aimBias * T.aimS * (1 - e.hp / e.maxHp);
        else if (T.aim === 'back') { if (e.role.backline) s *= 1 - TP.aimBias * T.aimS; }
        else if (T.aim === 'carry') s *= 1 - TP.aimBias * T.aimS * ((e.atk + e.ap) / maxAtk);
        else if (T.aim === 'capper') { if (e.team < 2 && e.target && e.target.team === 2 && e.target.alive) s *= 1 - TP.capperBias * T.aimS; }
        if (u.brain.finish > 0) s *= 1 - u.brain.finish * (1 - e.hp / e.maxHp);                                                    // 교전 능력: 체력이 깎인 적을 마무리
        if (u.brain.assist > 0 && allies.some(a => a !== u && this.t - a.hitT < 40 && a.hitBy === e)) s *= 1 - u.brain.assist;         // 팀워크: 아군을 때린 적을 먼저 견제
        if (e.carry && e.carry.length) s /= 1 + CONFIG.mind.carry.killCarry * this.coreValue(e) * (0.5 + 0.5 * u.sn.o);                 // 코어를 든 적 방해: 가치가 클수록, 오브젝트 감각이 높을수록 우선
        if (fcE && e === fcE) s *= Math.max(0.12, 1 - this.focusPull(u));
        if (T.fight === 'coop' && allies.some(a => a !== u && a.target === e)) s *= 1 - TP.coopBias * T.fightS;
        else if ((T.fight === 'support' || T.entry === 'support') && allies.some(a => a !== u && this.t - a.hitT < TP.assistWindow && a.hitBy === e)) s *= 1 - TP.supportBias * T.fightS;
        if (s < bs) { bs = s; best = e; }
      }
      if (best && !best.struct) { const blk = this.blocker(u, best); if (blk) return blk; }      // 대상으로 가는 길을 오벨리스크가 막고 있으면 먼저 부수러 감
      return best;
    }
    /* u 와 t 사이(직선)를 막고 있는 가장 가까운 적 구조물 */
    blocker(u, t) {
      let best = null, bd = 1e9; const dt = dist(u, t);
      for (const s of this.units) {
        if (!s.struct || !s.alive || s.team === u.team) continue;
        const ds = dist(u, s); if (ds >= dt) continue;
        if (segDist(s.x, s.y, u.x, u.y, t.x, t.y) <= 3.4 && ds < bd) { bd = ds; best = s; }
      }
      return best;
    }
    /* 구조물 생성: 체력을 가진 정지 유닛(+이동을 막는 원형 장애물). 적의 공격 대상이 되고, 직선/부채꼴 공격을 막아 줍니다. o: {name,x,y,hp,life(초),r,def,res} */
    spawnStruct(owner, o) {
      const u = this.makeUnit(STRUCT_DEF, owner.team, 0, 1, null);
      u.id = 'st' + (this.structN = (this.structN || 0) + 1); u.struct = true; u.owner = owner; u.ch = { ...STRUCT_DEF, name: o.name || STRUCT_DEF.name };
      u.x = u.px = o.x; u.y = u.py = o.y; u.maxHp = u.hp = Math.round(o.hp); u.def = o.def || 30; u.res = o.res || 30; u.facing = 1;
      u.st.push({ key: 'structarmor', name: '구조물', good: true, dur: 999999, ccImmune: true, quiet: true });
      const ob = { t: 'c', x: o.x, y: o.y, r: o.r || 2.4, obe: true, unit: u }; this.map.obstacles.push(ob); u.ob = ob;
      this.units.push(u); this.later(o.life || 14, bb => { if (u.alive) { u.hp = 0; u.alive = false; bb.onDeath(null, u); } });
      this.emit({ type: 'struct', phase: 'spawn', unit: u });
      return u;
    }

    /* ---------- 기본 공격 ---------- */
    attack(u, t) {
      const F = u.f, B = F.basic;
      this.ultGain(u, this.cfg.ultAtk);
      if (B.proj && B.proj !== 'melee' && B.proj !== 'none') { const blk = this.blocker(u, t); if (blk) t = blk; }      // 원거리 기본 공격은 구조물에 막힘
      if (u.st.some(s => s.blind)) { this.emit({ type: 'attack', src: u, dst: t, hit: false, miss: true, dmg: 0, dtype: B.type, proj: B.proj || 'none', basic: true }); return; }     // 실명: 기본 공격 빗나감
      const raw = this.raw(u, 0, B.atk, B.ap);
      const asSkill = u.st.some(s => s.basicAsSkill);
      const r = this.deal(u, t, { type: B.type, raw, basic: true, proj: B.proj, skill: asSkill, pierce: u.st.some(s => s.pierce) });
      const p = F.passive;
      if (p && p.onBasic) p.onBasic(this, u, t, r);
      if (u.bm.length) {
        const mods = u.bm.filter(m => m.until > this.t);
        u.bm = mods.filter(m => !m.once);
        mods.forEach(m => { if (t.alive || m.always) m.fn(this, u, t, r); });
      }
    }

    /* ---------- 길찾기: 장애물 격자 + A* (직선이 막혔을 때만 사용) ---------- */
    /* 팀 시작점(꼭짓점)과 '전진 방향' 축: 모든 앞/뒤·후퇴·진형 계산이 좌우 고정이 아니라 이 축을 기준으로 합니다 */
    spawnPt(team, i, n) {
      const sp = this.mc.spawns[team] || { x: 0, ys: [0] }, pl = (sp.by && sp.by[n]) || sp.pts, q = pl ? pl[i % pl.length] : [sp.x, sp.ys[i % sp.ys.length]];
      return { x: q[0] + rnd(-1, 1), y: q[1] + rnd(-1, 1) };
    }
    initAxis() {
      const c = t => { const sp = this.mc.spawns[t], ps = sp.pts || sp.ys.map(y => [sp.x, y]); return { x: ps.reduce((a, p) => a + p[0], 0) / ps.length, y: ps.reduce((a, p) => a + p[1], 0) / ps.length }; };
      const h = [c(0), c(1)];
      this.axis = [0, 1].map(t => { const o = h[1 - t], dx = o.x - h[t].x, dy = o.y - h[t].y, len = Math.hypot(dx, dy) || 1; return { hx: h[t].x, hy: h[t].y, fx: dx / len, fy: dy / len, len }; });
      this.axis[2] = this.axis[0];      // 중립 유닛(보스·구조물)은 어느 쪽 축을 써도 상관없게 대비
    }
    ahead(u) { const a = this.axis[u.team] || this.axis[0]; return (u.x - a.hx) * a.fx + (u.y - a.hy) * a.fy; }      // 자기 진영에서 적 진영 쪽으로 얼마나 나아갔는지
    initNav() {
      const A = this.cfg.arena, cs = 3, nx = Math.ceil(A.w / cs), ny = Math.ceil(A.h / cs), blocked = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) blocked[j * nx + i] = this.inObs(i * cs + cs / 2, j * cs + cs / 2, 2.8) ? 1 : 0;
      this.nav = { cs, nx, ny, blocked };
    }
    /* 내비 격자 기준으로 걸을 수 있는 칸인지 / 가장 가까운 걸을 수 있는 칸의 중심 (벽 테두리·좁은 틈에 목표가 잡혔을 때 쓰는 보정) */
    navFree(x, y) { const N = this.nav; if (!N) return !this.inObs(x, y, 2.3); const i = clamp(Math.floor(x / N.cs), 0, N.nx - 1), j = clamp(Math.floor(y / N.cs), 0, N.ny - 1); return !N.blocked[j * N.nx + i]; }
    freeSpot(x, y, maxR) {
      const N = this.nav; if (!N || this.navFree(x, y)) return { x, y };
      const cs = N.cs, cx = clamp(Math.floor(x / cs), 0, N.nx - 1), cy = clamp(Math.floor(y / cs), 0, N.ny - 1);
      let best = null, bd = 1e9;
      for (let r = 1; r <= (maxR || 8) && !best; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const a = cx + i, c = cy + j; if (a < 0 || c < 0 || a >= N.nx || c >= N.ny || N.blocked[c * N.nx + a]) continue;
        const px = (a + 0.5) * cs, py = (c + 0.5) * cs, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; }
      }
      return best || { x, y };
    }
    clearLine(x1, y1, x2, y2) {
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.5));
      for (let i = 1; i <= n; i++) if (this.inObs(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 2.3)) return false;
      return true;
    }
    astar(sx, sy, tx, ty) {
      const N = this.nav, cs = N.cs, nx = N.nx, ny = N.ny;
      const cell = (x, y) => Math.max(0, Math.min(ny - 1, Math.floor(y / cs))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(x / cs)));
      const free = c => {            // 막힌 칸이면 가장 가까운 빈 칸으로
        if (!N.blocked[c]) return c;
        const cx = c % nx, cy = (c / nx) | 0;
        for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const a = cx + dx, b = cy + dy; if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
          if (!N.blocked[b * nx + a]) return b * nx + a;
        }
        return c;
      };
      const start = free(cell(sx, sy)), goal = free(cell(tx, ty));
      if (start === goal) return [goal];
      const g = new Float32Array(nx * ny).fill(1e9), from = new Int32Array(nx * ny).fill(-1), closed = new Uint8Array(nx * ny);
      const gx = goal % nx, gy = (goal / nx) | 0, h = c => { const dx = Math.abs((c % nx) - gx), dy = Math.abs(((c / nx) | 0) - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
      const heap = [[h(start), start]];
      const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      g[start] = 0;
      while (heap.length) {
        const [, c] = pop(); if (closed[c]) continue; closed[c] = 1;
        if (c === goal) break;
        const cx = c % nx, cy = (c / nx) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const a = cx + dx, b = cy + dy; if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
          const n = b * nx + a; if (N.blocked[n] || closed[n]) continue;
          if (dx && dy && (N.blocked[cy * nx + a] || N.blocked[b * nx + cx])) continue;       // 대각선 모서리 통과 금지
          const ng = g[c] + (dx && dy ? 1.414 : 1);
          if (ng < g[n]) { g[n] = ng; from[n] = c; push([ng + h(n), n]); }
        }
      }
      if (from[goal] < 0) return null;
      const path = []; for (let c = goal; c !== -1; c = from[c]) path.push(c); path.reverse();
      return path;
    }
    /* 장애물이 가로막으면 경로의 "보이는 가장 먼 지점"을, 아니면 목표 지점을 반환 */
    navPoint(u, tx, ty) {
      if (this.clearLine(u.x, u.y, tx, ty)) { u.nav = null; return { x: tx, y: ty }; }
      const nv = u.nav;
      if (!nv || Math.hypot(nv.tx - tx, nv.ty - ty) > 6 || this.t - nv.t > 30) {
        const path = this.astar(u.x, u.y, tx, ty);
        u.nav = { tx, ty, t: this.t, path: path ? path.map(c => ({ x: (c % this.nav.nx + 0.5) * this.nav.cs, y: (((c / this.nav.nx) | 0) + 0.5) * this.nav.cs })) : null };
      }
      const pts = u.nav.path; if (!pts) return { x: tx, y: ty };
      for (let i = pts.length - 1; i >= 0; i--) if (this.clearLine(u.x, u.y, pts[i].x, pts[i].y)) return pts[i];
      return pts[0];
    }
    /* ---------- 시야 (AI 전용. 화면 렌더링에는 영향 없음) ----------
       팀 공유 시야 = 살아 있는 아군 주변 + 우리 제출 지점 주변, 벽(장애물) 너머는 안 보임. 한 번 본 적은 memorySec 동안 기억. */
    sightLine(x1, y1, x2, y2) {
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.5));
      for (let i = 1; i < n; i++) if (this.inObs(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 0)) return false;
      return true;
    }
    sees(team, x, y) {
      const V = CONFIG.battle.vision; if (this.duel || !V || !V.on) return true;
      const see = (p, r) => Math.hypot(p.x - x, p.y - y) <= r && this.sightLine(p.x, p.y, x, y);
      return this.teamUnits(team).some(a => see(a, V.unitR)) || this.ownZones(team).some(z => see(z, V.zoneR));
    }
    memo(team) { return (this.sight || (this.sight = [{}, {}]))[team]; }
    spot(team, e) { if (team < 2) (this.memo(team)[e.id] || (this.memo(team)[e.id] = {})).at = this.t; }
    knows(team, e) {                                       // 이 팀이 지금 상대 선수 e 의 위치를 아는가 (몬스터·구조물은 항상 앎)
      const V = CONFIG.battle.vision; if (this.duel || !V || !V.on || team > 1 || e.team > 1 || e.team === team || e.struct) return true;
      const m = this.memo(team), r = m[e.id] || (m[e.id] = {});
      if (r.chk !== this.t) { r.chk = this.t; if (this.sees(team, e.x, e.y)) r.at = this.t; }
      return r.at != null && this.t - r.at <= V.memorySec * TPS;
    }
    stepNav(u, tx, ty, maxStep) {
      const p0 = this.navPoint(u, tx, ty), p = this.hmAvoid ? this.hmAvoid(u, p0) : p0, d = Math.hypot(p.x - u.x, p.y - u.y);
      this.step(u, p.x, p.y, p.x === tx && p.y === ty ? maxStep : Math.min(maxStep, d), false);
    }

    /* ---------- 목표(코어·제출·회복) AI : 팀 전략 + 개인 지시 ---------- */
    /* 현재 운영 기조: 기본 기조 → 시간대 계획 → 앞섬/뒤처짐 규칙 → 상황 판단력(자동 조정) 순으로 덮어씁니다 */
    /* ---------- 팀 협동: 집결 후 진입 · 팀 포커스 · 궁 연계 · 역할 이동 · 회복팩 순환 ----------
       모든 항목의 중립값(각자 이동·각자 판단·연계 없음…)에서는 아래 로직이 아무것도 하지 않아 기존 동작과 같습니다. */
    teamUnits(team) { return this.units.filter(u => u.team === team && u.alive && !u.struct && !this.gone(u)); }
    /* ---------- 제출 중 이탈 ----------
       제출 채널 중 매 틱: 남은 제출 시간 동안 버틸 수 있는지(최근 피해량 기준)를 보고, 못 버티면 이탈 사유를 돌려줍니다 */
    recentDps(u, sec) {
      const h = u.dmgHist; if (!h || !h.length) return 0;
      const from = this.t - ticks(sec); while (h.length && h[0] < from) h.splice(0, 2);
      let s = 0; for (let i = 1; i < h.length; i += 2) s += h[i];
      return s / sec;
    }
    recentHits(u, sec) { const h = u.dmgHist; if (!h) return 0; const from = this.t - ticks(sec); let n = 0; for (let i = 0; i < h.length; i += 2) if (h[i] >= from) n++; return n; }
    /* 부활 직후 합류: 전술·목표보다 먼저 살아 있는 아군 중심으로 모입니다 (피격 시 act에서 해제) */
    regroupStep(u) {
      const o = this.teamUnits(u.team).filter(a => a !== u), p = o.length ? { x: o.reduce((s, a) => s + a.x, 0) / o.length, y: o.reduce((s, a) => s + a.y, 0) / o.length } : this.homeDep(u.team), d = dist(u, p);
      u.actT = this.t; if (d > 6) this.stepNav(u, p.x, p.y, Math.min(this.eff(u, 'spd'), d - 4));
      return true;
    }
    /* 탐색: 코어는 시야(senseR) 안에서만 알 수 있으므로, 맵을 격자 지점으로 나눠 가장 오래 못 본 곳을 순회 */
    scoutPick(team, us) {
      const A = this.cfg.arena, R = this.mc.core.senseR * 0.8;
      if (!this.scoutPts) { this.scoutPts = []; for (const fx of [0.17, 0.5, 0.83]) for (const fy of [0.2, 0.5, 0.8]) this.scoutPts.push(this.pushOut(A.w * fx, A.h * fy)); this.scoutAt = [0, 1].map(() => this.scoutPts.map(() => 0)); }
      const seen = this.scoutAt[team], cx = us.reduce((s, a) => s + a.x, 0) / us.length, cy = us.reduce((s, a) => s + a.y, 0) / us.length; let best = null, bs = -1e9;
      this.scoutPts.forEach((p, i) => {
        if (us.some(a => dist(a, p) <= R)) seen[i] = this.t;
        const sc = (this.t - seen[i]) / TPS - Math.hypot(p.x - cx, p.y - cy) * 0.15; if (sc > bs) { bs = sc; best = p; }
      });
      return best;
    }
    /* ---------- 경기 중 지휘(지시) ---------- */
    ordNow(team) { const o = this.ord[team]; return o && this.t >= o.applyAt && this.t < o.until ? o.id : 'auto'; }
    orderOf(u) { const o = u.ord; return o && this.t >= o.applyAt && this.t < o.until ? o : null; }
    bossSoon(sec) { return this.bossPlan.some(p => !p.spawned && p.atTick != null && p.atTick - this.t <= ticks(sec)); }
    forcedMission(u) { return this.ordNow(u.team) === 'kill' ? 'hunt' : null; }
    orderBlock(team, id, isUnit, u, arg) {
      const bossUp = !this.sudden && (this.units.some(b => b.team === 2 && b.alive) || this.bossSoon(40)), seeFoe = this.units.some(e => e.team === 1 - team && e.alive && !e.struct && !this.hidden(e));
      const known = this.cores.some(c => c.known[team]);
      if (!isUnit) {
        if (id === 'boss' && !bossUp) return '보스가 아직 멀었거나 나오지 않습니다.';
        if ((id === 'pushN' || id === 'pushS') && !this.laneOpen(team, id === 'pushN' ? 'n' : 's')) return '그 라인의 적 제출 지점이 이미 파괴됐습니다.';
        if (id === 'defend' && !this.ownZones(team).length) return '지킬 제출 지점이 남아 있지 않습니다.';
        if (id === 'camp' && !this.units.some(m => m.team === 3 && m.alive)) return '지금 잡을 수 있는 몬스터가 없습니다.';
        if (id === 'kill' && !seeFoe) return '보이는 적이 없습니다.';
        return null;
      }
      if (id === 'deposit' && !this.coreSlots(u)) return '들고 있는 코어가 없습니다.';
      if (id === 'escort') { const a = this.units.find(x => x.id === (arg && arg.target)); if (!a || !a.alive || a === u || a.team !== team) return '호위할 아군을 고르세요.'; }
      if (id === 'hunt') { const e = this.units.find(x => x.id === (arg && arg.target)); if (!e || !e.alive || e.team === team || e.team > 1 || this.hidden(e)) return '쫓을 적이 보이지 않습니다.'; }
      if (id === 'ultNow' && u.ultCd > 0) return '궁극기가 아직 준비되지 않았습니다.';
      return null;
    }
    /* order(팀, 'team', 지시id) · order(팀, 'unit', 지시id, { uid, target }) · id 'auto' 는 해제(무료) */
    order(team, scope, id, arg) {
      const OC = CONFIG.orders, fail = msg => ({ ok: false, msg }), isUnit = scope === 'unit';
      if (this.over || (team !== 0 && team !== 1)) return fail('지금은 지시할 수 없습니다.');
      const u = isUnit ? this.units.find(x => x.id === (arg && arg.uid)) : null;
      if (isUnit && (!u || u.team !== team || !u.alive)) return fail('지시할 수 없는 선수입니다.');
      if (id === 'auto') { if (isUnit) u.ord = null; else this.ord[team] = null; return { ok: true, free: true }; }
      const def = (isUnit ? OC.unit : OC.team).find(d => d.id === id); if (!def) return fail('알 수 없는 지시입니다.');
      const cur = isUnit ? u.ord : this.ord[team];
      if (cur && cur.id === id && this.t < cur.until && (!isUnit || cur.target === (arg && arg.target))) return fail('이미 진행 중인 지시입니다.');
      if (this.t < this.cmdAt[team]) return fail(`재지시 대기 중입니다 (${Math.ceil((this.cmdAt[team] - this.t) / TPS)}초).`);
      const cp = this.cp[team]; if (cp.v < def.cost) return fail('지휘 포인트가 부족합니다.');
      const why = this.orderBlock(team, id, isUnit, u, arg); if (why) return fail(why);
      const F = arg && arg.fast && OC.ai[arg.fast]; cp.v -= def.cost; this.cmdAt[team] = this.t + ticks(F && F.recall != null ? F.recall : OC.recallSec);
      const r = clamp(this.sit[team].r || 0, 0, 1), delay = F && F.lat != null ? F.lat : OC.delay.max - (OC.delay.max - OC.delay.min) * r;
      const o = { id, since: this.t, applyAt: this.t + ticks(delay), until: this.t + ticks(delay + (isUnit ? OC.unitSec : OC.teamSec)), target: (arg && arg.target) || null };
      if (isUnit) u.ord = o; else this.ord[team] = o;
      this.rec.orders.push({ t: this.t, team, scope, id, lead: Math.round(this.score[team] - this.score[1 - team]), boss: this.units.some(x => x.team === 2 && x.alive), sudden: this.sudden, pt: this.pt ? this.ptState() : undefined });
      this.emit({ type: 'order', team, scope, id, name: def.name, unit: u });
      return { ok: true, delay };
    }
    setDir(team, d) { return this.order(team, 'team', d); }
    tickOrders() {
      const OC = CONFIG.orders;
      for (const t of [0, 1]) {
        const c = this.cp[t]; if (c.v >= OC.cpMax) c.prog = 0; else if (++c.prog >= ticks(OC.regenSec)) { c.prog = 0; c.v++; }
        if (this.ord[t] && this.t >= this.ord[t].until) this.ord[t] = null;
      }
      for (const u of this.units) {
        const o = u.ord; if (!o) continue;
        if (!u.alive || this.t >= o.until) { u.ord = null; continue; }
        if (o.id === 'ultNow' && this.t >= o.applyAt && u.ultCd <= 0 && this.castUlt(u.id).ok) u.ord = null;
      }
      this.aiCommand(0); this.aiCommand(1);
    }
    /* AI 지휘관: 상황을 수치로 읽고 → 지시마다 기대 이득(점수 환산)을 계산해 → CP 사정에 맞춰 가장 큰 이득의 지시를 냅니다. 의미가 없어졌거나 멈춰 있는 지시는 무료로 해제합니다 */
    cmdLevel(team) {
      const lv = this.autoCmd[team]; if (!lv) return null;
      const t = this.teams && this.teams[team];
      return t && t.id === 'player' && !t.autoFull && CONFIG.orders.playerLv ? CONFIG.orders.playerLv : lv;      // autoFull: 자동진행 '실제 전투' 모드는 AI 와 같은 지휘 수준
    }
    aiCommand(team) {
      const lv = this.cmdLevel(team); if (!lv || this.over || this.t < this.aiAt[team]) return;
      const OC = CONFIG.orders, C = OC.cmd, A = OC.ai[lv] || OC.ai.normal; this.aiAt[team] = this.t + ticks(A.every);
      const S = this.cmdRead(team, A), V = this.cmdValue(team, S, A), o0 = this.ord[team];
      let cur = o0 && this.t < o0.until ? o0.id : 'auto';
      if (cur !== 'auto' && ((V[cur] || 0) < C.dropBelow || (S.idle >= C.idleSec && C.passive.includes(cur)))) { this.order(team, 'team', 'auto'); cur = 'auto'; }
      if (this.t < this.cmdAt[team]) return;
      const cp = this.cp[team].v, bar = (A.min + C.cpBar * (OC.cpMax - cp) / OC.cpMax) * (cp >= OC.cpMax ? C.fullBar : 1), hold = cur === 'auto' ? 0 : (V[cur] || 0) + C.switchGap * (A.gap == null ? 1 : A.gap);
      const nz = v => v * (1 + A.noise * (Math.random() * 2 - 1)), list = Object.keys(V).filter(id => id !== cur).map(id => ({ id, scope: 'team', v: nz(V[id]) }));
      if (A.unit) for (const q of this.cmdUnits(team, S, A)) list.push({ ...q, scope: 'unit', v: nz(q.v) });
      list.sort((a, b) => b.v - a.v);
      for (const q of list.slice(0, 3)) {
        if (q.v < Math.max(bar, hold) || (cp <= A.keep && q.v < C.urgent)) return;
        if ((q.scope === 'unit' ? this.order(team, 'unit', q.id, { uid: q.uid, fast: A.lat != null ? lv : null }) : this.order(team, 'team', q.id, { fast: A.lat != null ? lv : null })).ok) return;
      }
    }
    /* 현재 상황 읽기: 전력비 · 코어 · 보스 · 정체(멈춰 있음) */
    cmdRead(team, A) {
      const C = CONFIG.orders.cmd, K = this.mc.core, o = 1 - team, mem = (this.cmdMem || (this.cmdMem = [{}, {}]))[team];
      const live = i => this.units.filter(u => u.team === i && u.alive && !u.struct && !this.gone(u)), pw = l => l.reduce((q, u) => q + this.power(u), 0), cv = u => this.coreValue(u);
      const mine = live(team), foes = live(o), seen = A && A.sight ? foes : foes.filter(e => !this.hidden(e) && this.knows(team, e));
      const S = { mine, foes, seen, lead: this.score[team] - this.score[o], left: this.sudden ? 0 : (this.cfg.maxTicks - this.t) / TPS, myP: pw(mine), foeP: pw(foes) };
      S.myCar = mine.filter(u => cv(u) > 0).sort((a, b) => cv(b) - cv(a)); S.myC = S.myCar.reduce((q, u) => q + cv(u), 0);
      S.foeCar = seen.filter(e => cv(e) > 0); S.foeC = S.foeCar.reduce((q, e) => q + cv(e), 0);
      S.known = this.cores.filter(c => c.known[team] && c.lockUntil <= this.t);
      S.free = S.known.reduce((q, c) => {
        const dm = mine.length ? Math.min(...mine.map(u => dist(u, c))) : 1e9, de = seen.length ? Math.min(...seen.map(e => dist(e, c))) : 1e9;
        return q + c.value * (de < dm ? C.contested : 1) * clamp(1.2 - dm / C.reach, 0.25, 1);
      }, 0);
      const boss = this.sudden ? null : this.units.find(b => b.team === 2 && b.alive) || null, nx = !boss && !this.sudden ? this.bossPlan.find(p => !p.spawned && p.atTick != null && p.atTick - this.t <= ticks(C.soonSec)) : null, pl = boss ? boss.bossDef : nx;
      S.boss = boss; S.bossN = pl ? (pl.kind === 'late' ? K.boss.late : K.boss.first) : 0; S.hr = boss ? boss.hp / boss.maxHp : 1; S.myNear = []; S.foeNear = []; S.rate = 0; S.eta = 1e9; S.ttk = 1e9;
      if (boss) {
        S.myNear = mine.filter(u => dist(u, boss) <= C.near); S.foeNear = seen.filter(e => dist(e, boss) <= C.near);
        if (mem.boss !== boss) { mem.boss = boss; mem.bHp = boss.hp; mem.bAt = this.t; mem.rate = 0; }
        else if (this.t > mem.bAt) { mem.rate = mem.rate * 0.5 + Math.max(0, (mem.bHp - boss.hp) / ((this.t - mem.bAt) / TPS)) * 0.5; mem.bHp = boss.hp; mem.bAt = this.t; }
        S.rate = mem.rate; S.ttk = mem.rate > 0.5 ? boss.hp / mem.rate : 1e9;
        S.eta = mine.length ? Math.min(...mine.map(u => dist(u, boss) / Math.max(1, this.eff(u, 'spd') * TPS))) : 1e9;
      }
      let mv = 0, n = 0; const pp = mem.pos || {}, dt = mem.posAt ? (this.t - mem.posAt) / TPS : 0;
      for (const u of mine) { const p = pp[u.id]; if (p) { mv += Math.hypot(u.x - p.x, u.y - p.y); n++; } }
      const calm = !seen.some(e => mine.some(u => dist(u, e) <= C.calmR)) && !mine.some(u => u.depProg > 0);
      mem.idle = n && dt > 0 && mv / n / dt < C.idleSpd && calm ? (mem.idle || 0) + dt : 0;
      mem.pos = {}; for (const u of mine) mem.pos[u.id] = { x: u.x, y: u.y }; mem.posAt = this.t; S.idle = mem.idle;
      return S;
    }
    /* 팀 지시별 기대 이득 (점수 환산). 쓸 수 없는 지시는 빠집니다 */
    cmdValue(team, S, A) {
      const C = CONFIG.orders.cmd, V = {}; if (!S.mine.length) return V;
      const ra = 1 + C.appetite * clamp(-S.lead / C.needLead, -1, 1), wake = S.idle >= C.idleSec ? C.idleBoost : 0;
      const win = r => clamp((r - 0.5) * C.raceK * (A && A.sharp || 1) + 0.5, 0.05, 0.95), tv = this.sudden ? 1 : clamp((S.left - C.endCut) / C.endRamp, 0, 1);
      if (S.bossN) {
        const boss = S.boss, bv = S.bossN * C.bossCap + C.bossBuff, hr = S.hr, fP = S.foeNear.reduce((q, e) => q + this.power(e), 0);
        const w = win(S.myP / Math.max(1, S.myP + fP + C.joinFar * Math.max(0, S.foeP - fP))), timeOk = clamp((S.left - C.killSec * hr) / C.depSec, 0, 1);
        const working = !!boss && S.foeNear.length > 0 && !S.myNear.length && S.rate > 0.5, late = working && S.eta > S.ttk + C.etaSlack;
        let b = (bv * w - (1 - w) * C.bossLoss - C.carryPen * S.myC) * timeOk * (boss ? 1 : C.pre);
        if (working) b *= late ? C.lateMul : 1 + C.stealBoost * (1 - hr);
        V.boss = b > 0 ? b * ra + wake : b * ra;
      }
      if (!this.sudden && this.mc.core.mode === 'mob') {            // 몬스터 사냥: 가까이 있고 우리 전력으로 수월한 몬스터의 코어 기대값(상위 2마리)
        const CA = this.mc.core.ai.camp, vals = this.units.filter(m => m.team === 3 && m.alive && !this.hidden(m)).map(m => m.f.cores * this.campEase(S.mine, S.myP, m) * clamp(CA.nearBase - Math.min(...S.mine.map(u => dist(u, m))) / C.reach, 0, 1)).sort((a, p) => p - a);
        if (vals.length) V.camp = (vals[0] + (vals[1] || 0)) * C.camp * tv * ra + (tv > 0.5 && !S.known.length ? wake : 0);
      }
      if (!this.sudden) {
        const G = this.mc.core.ai.goal, zs = this.map.zones.filter(z => z.deposit && z.base !== team && !z.dead), shut = zs.some(q => q.gate && q.locked);
        [['pushN', 'n'], ['pushS', 's']].forEach(([id, sf]) => {
          const z = zs.find(q => q.id.endsWith('_' + sf)); if (!z) return;
          const prog = z.hp ? clamp((z.taken || 0) / z.hp, 0, 1) : 0;
          V[id] = C.push * (0.5 + prog * G.brk + (shut ? G.breakGate * 0.5 : 0)) * (1 + 0.25 * S.myC) * tv * ra;
        });
        if (S.foeC >= 1 && this.ownZones(team).length) V.defend = C.defend * S.foeC * (1 + 0.3 * clamp(S.lead / C.needLead, 0, 1)) * tv;
      }
      if (S.foeC >= 2 && !this.sudden) {
        const tg = S.foeCar.reduce((a, e) => (this.coreValue(e) > this.coreValue(a) ? e : a)), d = Math.min(...S.mine.map(u => dist(u, tg)));
        const w = win(S.myP / Math.max(1, S.myP + S.seen.filter(e => dist(e, tg) <= C.near).reduce((q, e) => q + this.power(e), 0)));
        V.kill = (S.foeC * C.kill * clamp(1.3 - d / C.reach, 0, 1) * w - (1 - w) * C.killLoss) * tv * ra;
        if (V.kill > 0) V.kill += wake;
      }
      if (S.mine.length > 1 && S.seen.length && !this.sudden) {      // 고립된 선수가 적 근처에 있으면 뭉쳐 싸우기
        const iso = S.mine.filter(u => !S.mine.some(a => a !== u && dist(a, u) <= C.isoR) && S.seen.some(e => dist(e, u) <= C.threatR));
        if (iso.length) V.group = iso.reduce((q, u) => q + C.soloLoss + this.coreValue(u) * C.riskFoe, 0);
      }
      if (S.lead >= 1 && !S.bossN && !this.sudden) V.hold = C.holdV * clamp(S.lead / C.needLead, 0.25, 1) * tv;      // 앞서 있고 보스 변수가 없을 때: 수집은 계속, 제출은 빠르게
      const X = this.cmdCx(team); if (X) for (const id in X) if (V[id] > 0) V[id] *= X[id];
      for (const id of Object.keys(V)) if (this.orderBlock(team, id, false)) delete V[id];
      return V;
    }
    /* 지시 보정: 상대 조합(암살자·후열·카이팅)과 상대 운영(교전·보스 태도)에 맞춰 팀 지시 가치를 곱함 — 판 시작 때 한 번 계산 */
    cxFeat(team) {
      const cc = this.cxFeatCache || (this.cxFeatCache = []); if (cc[team] !== undefined) return cc[team];
      cc[team] = null;
      try {
        const FD = id => CONFIG.fighters[id], mf = (this.teams[team].fighters || []).map(FD).filter(Boolean), of = (this.teams[1 - team].fighters || []).map(FD).filter(Boolean), os = this.strat[1 - team] || {};
        const n = (l, fn) => l.filter(fn).length;
        cc[team] = { asn: n(of, f => f.role === 'assassin'), back: n(of, f => f.ai && f.ai.backline), kite: n(of, f => f.ai && f.ai.kite >= 10), myBack: n(mf, f => f.ai && f.ai.backline), myAsn: n(mf, f => f.role === 'assassin'),
          aggr: { avoid: -1, careful: -0.5, balanced: 0, aggressive: 0.7, allout: 1 }[os.engage] || 0, boss: os.boss };
      } catch (e) { cc[team] = null; }
      return cc[team];
    }
    cmdCx(team) {
      const f = this.cxFeat(team); if (!f) return null;
      const CX = CONFIG.orders.cmd.cx, o = { group: 1, hold: 1, kill: 1, boss: 1, pushN: 1, pushS: 1, defend: 1 }, ag = Math.max(0, f.aggr);
      o.group += CX.asn * Math.min(2, f.asn) * (f.myBack ? 1 : 0.5) + CX.aggr * ag;
      o.hold += CX.asn * Math.min(2, f.asn) * 0.5 + CX.aggr * ag * 0.5;
      o.kill += CX.back * (f.back >= 2 ? 1 : 0) + CX.myAsn * (f.myAsn ? 1 : 0) - CX.kite * Math.min(2, f.kite) * 0.5 - CX.aggr * ag * 0.5;
      o.boss += f.boss === 'contest' || f.boss === 'steal' ? CX.boss : f.boss === 'yield' ? -CX.boss * 0.5 : 0;
      o.pushN += CX.wave * Math.max(0, -f.aggr); o.pushS = o.pushN; o.defend += CX.aggr * ag * 0.6;
      for (const k in o) o[k] = clamp(o[k], 0.6, 1.6);
      return o;
    }
    /* 전력 우위(Sit.edge)로 교전 거리가 늘어나는 정도를 상대 조합·성향으로 깎음: 후열은 우위여도 파고들지 않고(상대 암살자가 있으면 더), 상대가 교전을 먼저 여는 팀이면 무리하게 나가지 않음 */
    edgeGate(u) {
      const f = this.cxFeat(u.team), CX = CONFIG.orders.cmd.cx; if (!f) return 1;
      let g = 1; if (u.role.backline) g *= 1 - CX.backGate * (f.asn ? 1 : 0.6);
      g *= 1 - CX.aggrGate * Math.max(0, f.aggr);
      return clamp(g, 0.3, 1);
    }
    /* 개인 지시 후보: 마감 직전·위험한 운반자 제출, 보스 막판 궁 즉발 */
    cmdUnits(team, S, A) {
      const C = CONFIG.orders.cmd, out = []; if (this.sudden) return out;
      for (const u of S.myCar.slice(0, 2)) {
        const hurt = u.hp < u.maxHp * C.hurtHp && S.seen.some(e => dist(e, u) <= C.threatR), v = this.coreValue(u) * (S.left <= C.depLeft ? C.depEnd : hurt ? C.depHurt : 0);
        if (v > 0) out.push({ id: 'deposit', uid: u.id, v });
      }
      if (A && A.sight) for (const u of S.mine) if (u.hp < u.maxHp * C.podHp && !S.seen.some(e => dist(e, u) <= C.threatR) && this.coreValue(u) < 3) out.push({ id: 'pod', uid: u.id, v: C.podV * (1 - u.hp / u.maxHp) });
      if (S.boss && S.foeNear.length) for (const u of S.mine) if (u.ultCd <= 0 && dist(u, S.boss) <= u.role.range + C.ultReach) out.push({ id: 'ultNow', uid: u.id, v: C.ultBoss * (S.bossN * C.bossCap + C.bossBuff) * Math.max(0.2, 1.2 - S.hr) });
      return out.filter(q => !this.orderBlock(team, q.id, true, this.units.find(x => x.id === q.uid), { uid: q.uid }));
    }
    orderGoal(u, o, team) {
      const K = this.mc.core, M = this.map, near = (list, p) => list.reduce((a, c) => (dist(p, a) <= dist(p, c) ? a : c));
      if (o.id === 'deposit') { if (!this.coreSlots(u)) { u.ord = null; return null; } return { type: 'deposit', z: near(this.depZones(u.team), u), since: o.since }; }
      if (o.id === 'escort') { const a = this.units.find(x => x.id === o.target); if (!a || !a.alive) { u.ord = null; return null; } return { type: 'escort', a, since: o.since }; }
      if (o.id === 'hunt') { const e = this.units.find(x => x.id === o.target); if (!e || !e.alive) { u.ord = null; return null; } return this.hidden(e) ? null : { type: 'hunt', e, since: o.since }; }
      if (o.id === 'pod') { if (u.hp >= u.maxHp * 0.98) { u.ord = null; return null; } const ps = this.stations(u.team).filter(p => p.readyAt <= this.t + ticks(4)); return ps.length ? { type: 'pod', pod: near(ps, u), since: o.since } : null; }
      return null;
    }
    hy(team, key, on, keep) { const m = this.hys || (this.hys = {}), k = team + key; return (m[k] = m[k] ? keep : on); }
    mission(u, cur) { return this.forcedMission(u) || u.tac.mission || null; }
    ownZones(team) { return this.map.zones.filter(z => z.deposit && z.base === team && !z.dead); }      // 우리 제출 지점(남아 있는 것) — 상대가 코어를 내러 오는 곳 · 우리는 여기서 회복
    homeDep(team) { const a = this.axis[team], zs = this.ownZones(team); return zs.length ? zs.reduce((p, q) => (Math.hypot(a.hx - p.x, a.hy - p.y) <= Math.hypot(a.hx - q.x, a.hy - q.y) ? p : q)) : { id: 'home', x: a.hx, y: a.hy, r: this.mc.core.deposit.r }; }
    stations(team) { return this.zonePods && this.zonePods.length ? this.map.pods.concat(this.zonePods.filter(p => p.base === team && !p.zone.dead)) : this.map.pods; }      // 회복 장소: 메디팩 + 우리 제출 지점
    healSpot(u) { const zs = this.ownZones(u.team); return zs.length ? zs.reduce((p, q) => (Math.hypot(u.x - p.x, u.y - p.y) <= Math.hypot(u.x - q.x, u.y - q.y) ? p : q)) : this.homeDep(u.team); }      // 가장 가까운 우리 제출 지점(회복 장소)
    foeDep(team) { return this.hmFoeDep ? this.hmFoeDep(team) : this.homeDep(1 - team); }
    depZones(team) { return this.map.zones.filter(z => z.deposit && z.base !== team && !z.dead && !z.locked); }      // 팀이 제출할 수 있는 구역 (상대의 남은 제출 지점)
    laneOpen(team, sf) { return this.map.zones.some(z => z.deposit && z.base !== team && !z.dead && z.id.endsWith('_' + sf)); }
    sideOf(u, z, dx, dy, lim) { return clamp(((u.x - z.x) * -dy + (u.y - z.y) * dx) * 0.3, -lim, lim); }
    goalMul(z, cur, S) {
      const A = CONFIG.tactics.axes, KG = this.mc.core.ai.goal, zo = A.zone[cur.zone] || {}, sf = z.id.slice(-1);
      const kz = cur.zone === S.zone ? 0.35 + 0.65 * S.zoneS : 1;
      let m = 1;
      if (zo.lane === 'n' || zo.lane === 's') { if (sf !== 'm') m *= zo.lane === sf ? 1 + KG.laneFocus * kz : 1 - KG.laneOff * kz; }
      else if (zo.lane === 'both' && sf !== 'm') m *= 1 + KG.laneBoth * kz;
      return m;
    }
    depMul(z, team) { return z && z.mul && z.base !== team ? z.mul : 1; }      // 깊은 곳(중앙) 제출 배율
    ambushPoint(u, z) {
      const a = this.axis[1 - u.team], KA = this.mc.core.ai, l = Math.hypot(a.hx - z.x, a.hy - z.y) || 1, dx = (a.hx - z.x) / l, dy = (a.hy - z.y) / l;
      const d = Math.max(z.r + 2, KA.ambushFar - KA.ambushStep * u.tac.missionL), sd = this.sideOf(u, z, dx, dy, 5);
      return this.pushOut(z.x + dx * d - dy * sd, z.y + dy * d + dx * sd);
    }
    guardPoint(u, z) {
      const pit = this.map.zones.find(q => q.hub) || z, l = Math.hypot(pit.x - z.x, pit.y - z.y) || 1, dx = (pit.x - z.x) / l, dy = (pit.y - z.y) / l, d = this.mc.core.ai.guardOff, sd = this.sideOf(u, z, dx, dy, 6);
      return this.pushOut(z.x + dx * d - dy * sd, z.y + dy * d + dx * sd);
    }
    stagePoint(u) {
      const pit = this.map.zones.find(z => z.hub) || this.map.zones[0], ax = this.axis[u.team], base = Math.atan2(-ax.fy, -ax.fx), df = Math.atan2(u.y - pit.y, u.x - pit.x) - base;
      const a = base + clamp(Math.atan2(Math.sin(df), Math.cos(df)), -0.5, 0.5), R = pit.r + 16;
      return this.pushOut(pit.x + Math.cos(a) * R, pit.y + Math.sin(a) * R);
    }
    objective(u, enemies) {
      const g = u.goal, TP = CONFIG.tactics.p; let tx = null, ty = null;
      if (g && g.type === 'pod' && g.pod) { tx = g.pod.x; ty = g.pod.y; }
      else if (g && g.type === 'boss' && g.boss && g.boss.alive) { tx = g.boss.x; ty = g.boss.y; }
      else if (g && g.type === 'camp' && g.m) { const cu = g.m.unit; if (cu && cu.alive) { g.mu = cu; tx = cu.x; ty = cu.y; } else { tx = g.m.x; ty = g.m.y; } }      // 몬스터가 아직 없으면 부활 자리에서 기다림
      else if (g && g.type === 'hunt' && (g.e || enemies.length)) { const e = g.e && g.e.alive && !this.hidden(g.e) && this.knows(u.team, g.e) ? g.e : (enemies.length ? nearestOf(u, enemies) : null); if (e) { tx = e.x; ty = e.y; } }
      else if (g && g.type === 'escort' && g.a && g.a.alive) {
        const a = g.a; if (dist(u, a) <= TP.escortFar - TP.escortStep * u.tac.missionL) { if (Math.abs(a.x - u.x) > 0.5) u.facing = a.x > u.x ? 1 : -1; return; }
        tx = a.x - (a.facing || 1) * 3; ty = a.y;
      }
      else if (g && g.type === 'intercept' && g.pt) { if (dist(u, g.pt) <= (g.pt.r || 12)) { return; } tx = g.pt.x; ty = g.pt.y; }      // 상대 제출 구역 길목에서 기다린다 (적이 오면 일반 교전)
      else if (g && g.type === 'join') { const o = this.teamUnits(u.team).filter(a => a !== u); if (o.length) { tx = o.reduce((s, a) => s + a.x, 0) / o.length; ty = o.reduce((s, a) => s + a.y, 0) / o.length; } }
      else if (g && g.type === 'stage') { const p = this.stagePoint(u); tx = p.x; ty = p.y; }
      else if (g && g.type === 'scout' && g.pt) { tx = g.pt.x; ty = g.pt.y; }
      else if (g && g.type === 'core') { if (g.c && this.cores.includes(g.c)) { tx = g.c.x; ty = g.c.y; } }
      else if (g && g.type === 'deposit' && g.z) { tx = g.z.x; ty = g.z.y; if (Math.hypot(u.x - tx, u.y - ty) <= g.z.r * 0.5) return; }
      else if (g && g.type === 'ambush' && g.z) { const p = this.ambushPoint(u, g.z); tx = p.x; ty = p.y; }
      else if (g && g.type === 'guard' && g.z) { const e = g.e, p = e && e.alive && !this.hidden(e) && this.knows(u.team, e) && Math.hypot(e.x - g.z.x, e.y - g.z.y) <= 35 ? e : this.guardPoint(u, g.z); tx = p.x; ty = p.y; }      // 지점에 다가온 캐리어에게는 직접 붙는다
      if (tx == null) {
        const KC = this.mc.core, cs = this.cores.filter(c => c.known[u.team] && c.lockUntil <= this.t && this.coreSlots(u) + c.slots <= KC.carryCap);
        if (cs.length) { const c = nearestOf(u, cs); tx = c.x; ty = c.y; }
      }
      if (tx == null) {
        const z = this.homeDep(u.team), ax = this.axis[u.team];
        const off = 0, sd = this.sideOf(u, z, ax.fx, ax.fy, z.r * 0.38);
        tx = z.x + off * ax.fx - ax.fy * sd; ty = z.y + off * ax.fy + ax.fx * sd;
      }
      const d = Math.hypot(tx - u.x, ty - u.y);
      if (d > 1.5 && (!g || g.type !== 'pod') && enemies.some(e => e.team < 2 && !e.struct && (Math.hypot(e.x - tx, e.y - ty) <= 30 || dist(u, e) <= 30)) && this.gateHold(u)) return;
      if (d > 1.5) { if (Math.abs(tx - u.x) > 0.5) u.facing = tx > u.x ? 1 : -1; this.stepNav(u, tx, ty, d); }
    }
    duoPair(team, S, free, TP) {
      const P = this.tp[team]; if (S.formation !== 'duo' || free.length < 2) { P.duo = null; return null; }
      const kp = P.duo ? P.duo.map(id => free.findIndex(u => u.id === id)) : null;
      let pair = kp && kp[0] >= 0 && kp[1] >= 0 && dist(free[kp[0]], free[kp[1]]) <= TP.duoBreak ? kp : null;
      if (!pair) { let bd = TP.duoBreak; for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) { const d = dist(free[i], free[j]); if (d <= bd) { bd = d; pair = [i, j]; } } }
      P.duo = pair ? [free[pair[0]].id, free[pair[1]].id] : null;
      return pair;
    }
    assign(team) {
      const M = this.map, TP = CONFIG.tactics.p, S = this.strat[team], us = this.units.filter(u => u.team === team && u.alive && !u.struct && !this.gone(u));
      if (!us.length) return;
      const foes = this.units.filter(e => e.team !== team && e.alive && !this.hidden(e) && this.knows(team, e)), enemyUnits = foes.filter(e => e.team < 2);
      const cur = this.cur[team] = this.stratNow(team), W = cur.W, lead = cur.lead, dn = cur.dn;
      const SB = dn === 'boss' ? 'contest' : S.boss, BL = dn === 'boss' ? 7 : S.bossL, GRP = dn === 'group', FM = GRP ? 'group' : S.formation, FMS = GRP ? 1 : S.formationS;
      const AXN = CONFIG.tactics.axes, AF = AXN.formation[FM] || {}, ZA = (AXN.zone[cur.zone] || {}).ambush || 0;
      const boss = this.sudden ? null : this.units.find(b => b.team === 2 && b.alive), pit = M.zones.find(z => z.hub) || M.zones[0];
      const incoming = !boss && !this.sudden && this.bossPlan.some(p => !p.spawned && p.atTick != null && p.atTick - this.t <= ticks(p.warn + 3));
      const prep = !boss && !this.sudden && this.bossPrepV ? this.bossPrepV(team, us, pit) : 0;      // 보스 대비 긴박도(0~): 도착 시간·점수·구덩이 상황에서 연속 계산
      const free = [], escorts = [];
      for (const u of us) {
        const thr = clamp(u.brain.retreatHp + this.retreatSgn(S) * TP.retreatThrStep * S.retreatL + prep * CONFIG.mind.prep.heal, 0.06, 0.75);      // 뒤처져도 체력 낮은 채 더 싸우지 않음
        if (!this.sudden && u.hp < u.maxHp * thr) {
          const pods = this.stations(u.team).filter(p => p.readyAt <= this.t + this.sec(u.brain.waitPod ? 12 : 4) && Math.hypot(p.x - u.x, p.y - u.y) < TP.podReach * W.pod);
          if (pods.length) {
            const risk = p => Math.hypot(p.x - u.x, p.y - u.y) + (enemyUnits.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 14) ? 45 : 0);
            u.goal = { type: 'pod', pod: pods.reduce((a, b) => (risk(a) <= risk(b) ? a : b)) }; continue;
          }
        }
        const uo = this.orderOf(u);
        if (uo) { const og = this.orderGoal(u, uo, team); if (og) { u.goal = og; continue; } }
        if (dn === 'retreat') { u.goal = { type: 'guard', z: this.healSpot(u), since: this.t }; continue; }
        const lg = this.layerGoal(u, team, us); if (lg) { u.goal = lg; continue; }
        if (u.tac.mission === 'escort' && us.length > 1) { escorts.push(u); continue; }
        free.push(u);
      }
      for (const u of escorts) {
        const mates = us.filter(a => a !== u && a.tac.mission !== 'escort'), pool = mates.length ? mates : us.filter(a => a !== u);
        const esc = a => this.coreValue(a) * TP.escortCarry + (a.atk + a.ap) / 100; u.goal = { type: 'escort', a: pool.reduce((p, q) => (esc(p) >= esc(q) ? p : q)) };
      }
      if (!free.length) return;
      const K = this.mc.core, KA = K.ai, ccap = AF.ccap != null ? AF.ccap : KA.cap, crowdK = AF.crowd != null ? AF.crowd : KA.crowdMul;
      const carried = e => (e.carry || []).reduce((q, c) => q + c.value, 0), tm = K.timing[cur.dep] || K.timing.normal, dL = S.depositL - 4;
      const need = clamp(Math.round(tm.base + tm.step * dL), 1, K.carryCap), low = tm.low ? clamp(Math.round(tm.low + tm.lowStep * dL), 1, K.carryCap) : K.carryCap + 1;
      const known = this.cores.filter(c => c.known[team] && c.lockUntil <= this.t), hd = this.homeDep(team); let fd = this.foeDep(team);
      { const ln = (AXN.zone[cur.zone] || {}).lane, lz = ln === 'n' || ln === 's' ? this.map.zones.find(q => q.deposit && q.base !== team && !q.dead && q.id.endsWith('_' + ln)) : null; if (lz) fd = lz; }
      if (dn === 'camp' && K.mode === 'mob') {                 // 팀 지시 '몬스터 사냥': 각자 수월하고 가까운 몬스터로
        const mobs = this.units.filter(m => m.team === 3 && m.alive && !this.hidden(m));
        if (mobs.length) {
          for (const u of free.slice()) {
            let bm = null, bs = -1e9;
            for (const m of mobs) { const s = m.f.cores * this.campEase([u], this.power(u) * KA.camp.solo, m) - dist(u, m) / KA.distDiv; if (s > bs) { bs = s; bm = m; } }
            u.goal = { type: 'camp', m: bm.mobDef, mu: bm, since: this.t }; free.splice(free.indexOf(u), 1);
          }
          if (!free.length) return;
        }
      }
      const targets = [];
      for (const c of known) targets.push({ type: 'core', c, x: c.x, y: c.y, v: c.value * KA.coreMul * W.core * clamp(1 + KA.needCore * this.sit[team].need, 0.75, 1.35), cap: ccap, co: true });
      for (const z of M.zones) if (z.deposit && z.base !== team && !z.dead && !z.locked) targets.push({ type: 'deposit', z, x: z.x, y: z.y, v: 0, cap: 3, co: true, foes: enemyUnits.filter(e => Math.hypot(e.x - z.x, e.y - z.y) <= KA.depThreatR).length });
      const Dg = K.danger, foesAll = enemyUnits.filter(e => !e.struct && !this.hidden(e));
      const gv = Math.max(0, W.post - 1) * KA.guardMul;
      if (gv > 0.05) { const own = this.ownZones(team), gz = own.length ? own.reduce((bst, q) => { const th = enemyUnits.reduce((s, e) => s + (Math.hypot(e.x - q.x, e.y - q.y) <= q.r + 45 ? 1 + carried(e) * 0.2 : 0), 0); return th > bst.th ? { q, th } : bst; }, { q: hd, th: 0 }).q : hd; targets.push({ type: 'guard', z: gz, x: gz.x, y: gz.y, v: gv, cap: 2, co: true }); }
      if (this.guardTargets) this.guardTargets(team, enemyUnits, targets);
      const ambM = free.some(u => this.mission(u, cur) === 'ambush');
      if (ambM || ZA > 0) targets.push({ type: 'ambush', z: fd, x: fd.x, y: fd.y, v: KA.ambushV * (ambM ? 1 : ZA * TP.zoneAmbush), cap: 2, co: true });
      if (boss) {
        const bv = this.bossValue(team, boss, us, enemyUnits, W, SB, BL, dn); let v = bv.v, cap = bv.cap, stage = bv.stage;
        v *= clamp(1 - 0.1 * us.reduce((q, a) => q + this.coreValue(a), 0), 0.3, 1) * (lead >= 2 ? 0.6 : lead <= -2 ? 1.2 : 1);
        targets.push({ type: 'boss', boss, x: boss.x, y: boss.y, v, cap });
        if (stage) targets.push({ type: 'stage', x: pit.x, y: pit.y, v: stage * W.boss, cap: 3 });
      } else if (incoming || prep > 0) targets.push({ type: 'stage', x: pit.x, y: pit.y, v: 2 * W.boss * Math.max(incoming ? 1 : 0, prep * CONFIG.mind.prep.stage) * (SB === 'yield' ? TP.yieldMul : 1), cap: SB === 'yield' ? TP.yieldCap : 3 });
      if (K.mode === 'mob') {      // 몬스터 후보: 가치 − 가까움이 좋은 몇 마리만 (조합 탐색이 폭발하지 않게 인원+2 마리까지)
        const near = u => Math.min(...free.map(a => dist(a, u))), cand = [];
        for (const mu of this.units) { if (mu.team !== 3 || !mu.alive || this.hidden(mu)) continue; const v = this.campValue(team, mu, us, W, KA, lead), avg = us.reduce((q, a) => q + this.power(a), 0) / Math.max(1, us.length); cand.push({ type: 'camp', m: mu.mobDef, mu, x: mu.x, y: mu.y, v, cap: clamp(Math.ceil(this.power(mu) * KA.camp.capK / Math.max(1, avg)), 1, free.length), co: true, k: v - near(mu) / KA.distDiv }); }
        cand.sort((a, p) => p.k - a.k).slice(0, free.length + KA.camp.extra).forEach(tg => targets.push(tg));
        if (this.hmCampTargets) this.hmCampTargets(team, us, free, W, KA, lead, targets);      // 곧 부활할 몬스터 자리에 미리 도착
      }
      if (enemyUnits.length) {
        const prey = enemyUnits.map(e => ({ e, s: (1 - e.hp / e.maxHp) + (this.hmVuln ? this.hmVuln(e, team) : 0) + (enemyUnits.some(o => o !== e && dist(o, e) < 25) ? 0 : 0.4) + (e.role.backline ? KA.backPrey : 0) + carried(e) * KA.carryPrey * (dn === 'kill' ? 3 : 1) + (e.depProg > 0 ? CONFIG.mind.grade.hunt.interruptV : 0) })).sort((p, q) => q.s - p.s)[0].e;
        const v = Math.max(0, W.kill - 0.6) * 2.2 + (prey.hp < prey.maxHp * 0.35 ? 0.45 : 0) + (this.sudden ? 0.6 : 0) + (Math.abs(lead) >= 2 ? -0.2 : 0) + carried(prey) * KA.huntV + (prey.depProg > 0 ? CONFIG.mind.grade.hunt.interruptV : 0);
        if (v > 0.05 || free.some(u => this.mission(u, cur) === 'hunt')) targets.push({ type: 'hunt', e: prey, x: prey.x, y: prey.y, v: Math.max(v, 0.2), cap: dn === 'kill' ? 3 : W.kill > TP.huntCapKill && enemyUnits.length - us.length < TP.outnumGap ? 2 : 1 });
      }
      if (free.length && us.length > 1) targets.push({ type: 'join', x: us.reduce((q, a) => q + a.x, 0) / us.length, y: us.reduce((q, a) => q + a.y, 0) / us.length, v: KA.join, cap: 3 });
      if (free.length && !this.sudden) { const it = this.interceptTarget(team); if (it) targets.push(it); }          // 역전 위협: 보이지 않는 상대 캐리어의 제출 길목
      const Sn = this.sit[team], msit = 1 - 0.3 * clamp(Math.abs(lead) / 4, 0, 1), duoP = this.duoPair(team, S, free, TP);
      for (const tg of targets) {
        if (tg.type === 'boss' || tg.type === 'stage' || tg.type === 'join' || tg.type === 'intercept') continue;
        tg.fp = foesAll.reduce((q, e) => { const d = Math.hypot(e.x - tg.x, e.y - tg.y); return q + (d <= Dg.foeR ? this.power(e) : d <= Dg.reachR ? this.power(e) * Dg.reachW : 0); }, 0);
        tg.mates = us.map(a => ({ a, p: Math.hypot(a.x - tg.x, a.y - tg.y) <= Dg.mateR ? this.power(a) : 0 }));
      }
      const same = (g, tg) => !!g && g.type === tg.type && g.z === tg.z && g.c === tg.c && g.boss === tg.boss && g.pt === tg.pt && g.m === tg.m && g.e === tg.e;
      const left = (this.cfg.maxTicks - this.t) / TPS, urg = this.sudden ? 1 : Math.max(left <= KA.urgentSec ? KA.urgentMul : lead <= -1 && left <= KA.trailSec ? KA.trailMul : 1, 1 + KA.needUrg * Math.max(0, Sn.need));
      const depSc = (u, tg, dd) => {
        const slots = this.coreSlots(u); if (!slots || this.bankPlan) return -1e3;      // 제출 여부는 ai.js bankPlan 한 곳에서만 정한다
        const val = this.coreValue(u), foeU = enemyUnits.some(e => dist(u, e) <= KA.safeR);
        let v = slots >= K.carryCap ? KA.depFull : (slots >= this.depNeed(u, u.tac.scorer ? Math.max(1, need - 1) : need, foeU, known, urg, Sn, slots) || urg > 1 || (slots >= (u.tac.scorer ? 1 : low) && !foeU) || !known.length) ? val * KA.depMul * KA.depReady : val * KA.depMul * KA.depWait;
        const near = dd <= ((tg.z && tg.z.r) || 12) + 10;
        // 존에서 멀 때만 greed(더 모으기) 패널티 — 바로 옆이면 상식적으로 제출 후보
        if (u.tac.mission === 'collect' && slots < K.carryCap && !near) v *= 1 - KA.greed * u.tac.missionS;
        if (near && slots > 0) v += 2.5 + val * 0.8;
        const ms = this.mission(u, cur);
        v *= urg * (cur.st === 'collect' ? KA.collectDep : 1) * (ms === 'hunt' || ms === 'ambush' ? KA.fighterDep : 1);
        if (Sn.need < -0.25) v *= 1 + KA.leadDep * -Sn.need;
        if (tg.foes) v *= KA.depThreatMul;
        if (tg.z && tg.z.hp) v *= 1 + KA.goal.brk * clamp((tg.z.taken || 0) / tg.z.hp, 0, 1);
        if (tg.z && tg.z.base != null) v *= this.goalMul(tg.z, cur, S);
        return v - dd / KA.distDiv - (tg.foes ? KA.depThreatCost : 0);
      };
      if (!this.sudden && known.length < 2 && K.mode !== 'mob') { const sp = this.scoutPick(team, us); if (sp) targets.push({ type: 'scout', pt: sp, x: sp.x, y: sp.y, v: KA.scoutV * (known.length ? 0.6 : 1) * (1 + Math.max(0, Sn.need)), cap: 1 }); }      // 아는 코어가 적으면 구역 순회
      const mat = free.map(u => targets.map(tg => {
        const dd = Math.hypot(u.x - tg.x, u.y - tg.y), g = u.goal, T = u.tac, ms = this.mission(u, cur), mS = this.forcedMission(u) ? 1 : T.missionS, mk = (0.5 + 0.5 * mS) * msit; let sc;
        if (tg.type === 'core') sc = this.coreSlots(u) + tg.c.slots > K.carryCap ? -1e3 : tg.v - dd / KA.distDiv;
        else if (tg.type === 'deposit') sc = depSc(u, tg, dd);
        else if (tg.type === 'camp') sc = this.campPersonal(u, tg, KA) - dd / KA.distDiv;
        else if (tg.type === 'join') sc = dd < KA.joinMin ? -1e3 : tg.v * clamp(dd / KA.joinRef, 0.4, 1.2);
        else if (tg.type === 'intercept') sc = this.interceptScore(u, tg, dd);
        else if (tg.type === 'guard' && tg.e) sc = this.guardScore(u, tg, dd, KA.distDiv);
        else if (tg.type === 'ambush' && ms !== 'ambush' && !(ZA > 0)) sc = -1e3;
        else if (tg.type === 'hunt') { const h = this.huntEV(u, tg.e); sc = tg.v * h.gain - h.loss - dd / 150; if (h.p < CONFIG.mind.grade.hunt.vetoP) sc -= Dg.vetoPen; }
        else sc = tg.v - dd / 150;
        if (sc <= -1e3) return sc;
        if ((tg.type === 'boss' || tg.type === 'stage') && this.coreSlots(u)) sc -= this.coreValue(u) * KA.bossCarryPen;      // 코어 든 선수는 보스보다 제출 우선
        sc += this.goalAdj(u, tg);                                                                                    // 팀 목표(M.goal)를 개인 목표 점수에 반영
        if (tg.fp > 0 && tg.type !== 'hunt') {
          let mp = this.power(u); for (const m of tg.mates) if (m.a !== u) mp += m.p;
          const odds = tg.fp / mp, over = clamp(odds - Dg.safe, 0, Dg.cap), kr = this.riskK(S);
          sc -= (over * Dg.pen + (odds >= Dg.veto ? Dg.vetoPen : 0)) * kr * (1 + this.coreValue(u) * Dg.carryMul);
        }
        if (same(g, tg) && (tg.type !== 'hunt' || g.e === tg.e)) sc += 0.15;
        if (g && g.since != null && same(g, tg) && this.t - g.since < ticks(KA.hold)) sc += KA.holdBonus;
        if (tg.type === 'hunt' && u.f.role === 'assassin') sc += KA.assassinHunt;
        if (ms === 'collect') { if (tg.type === 'core' || tg.type === 'camp') sc += (TP.mCollect + TP.mCollectV * tg.v * mS) * mk * clamp(1.4 - dd / (TP.collectR0 + TP.collectRStep * T.missionL), 0, 1); else if (tg.type === 'hunt') sc -= TP.mHuntOff * mk; }
        else if (ms === 'ambush') { if (tg.type === 'ambush') sc += TP.mAmbush * mk; else if (tg.type === 'core') sc -= TP.mAmbushOff * mk; else if (tg.type === 'hunt') sc += TP.mHuntOff * mk; }
        else if (ms === 'hunt') { if (tg.type === 'hunt') sc += TP.mHunt * mk * clamp(1.4 - dd / (TP.huntRange0 + TP.huntRangeStep * T.missionL), 0, 1) + TP.mHuntCarry * carried(tg.e); else if (tg.type === 'core') sc -= TP.mHuntOff * mk; }
        else if (ms === 'boss') {
          if (boss || incoming) { if (tg.type === 'boss' || tg.type === 'stage') sc += TP.mBoss * mk * clamp(1.4 - dd / (TP.bossRange0 + TP.bossRangeStep * T.missionL), 0.2, 1); else sc -= TP.mBossOff * mk; }
          else if (tg.type === 'core') sc += TP.mBossWait * mk; else if (tg.type === 'hunt') sc -= TP.mBossOff * mk;
        }
        return sc;
      }));
      let best = null, bscore = -1e9; const pick = [];
      /* 인원이 많으면(5대5) 선수마다 점수가 높은 목표 몇 개만 조합 탐색 — 목표^인원 폭발 방지. 3대3 은 전부 탐색 */
      const KK = Math.min(targets.length, Math.max(2, Math.floor(Math.pow(KA.searchMax, 1 / free.length)))), cand = free.map((_, i) => targets.map((_, k) => k).sort((a, p) => mat[i][p] - mat[i][a]).slice(0, KK));
      const rec = (i, sc) => {
        if (i === free.length) {
          const cnt = targets.map(() => 0); pick.forEach(k => cnt[k]++); let tot = sc;
          cnt.forEach((c, k) => {
            if (c > 1 && targets[k].co) tot -= crowdK * (c - 1);
            if (c > targets[k].cap) tot -= 0.8 * (c - targets[k].cap);
            if (AF.bond && c > 1) tot += AF.bond * (0.5 + FMS) * c * (c - 1) / 2;
          });
          if (duoP) { const pk = pick[duoP[0]]; if (targets[pk].co && pk === pick[duoP[1]]) { tot += TP.duoBonus * (1 + targets[pk].v); free.forEach((_, n) => { if (n !== duoP[0] && n !== duoP[1] && pick[n] === pk) tot -= TP.duoApart; }); } }
          if (tot > bscore) { bscore = tot; best = pick.slice(); } return;
        }
        cand[i].forEach(k => { pick[i] = k; rec(i + 1, sc + mat[i][k]); });
      };
      rec(0, 0);
      free.forEach((u, i) => {
        const tg = targets[best[i]], g = u.goal;
        const ng = tg.type === 'core' ? { type: 'core', c: tg.c } : tg.type === 'boss' ? { type: 'boss', boss: tg.boss } : tg.type === 'camp' ? { type: 'camp', m: tg.m, mu: tg.mu } : tg.type === 'hunt' ? { type: 'hunt', e: tg.e } : tg.pt ? { type: tg.type, pt: tg.pt } : tg.z ? { type: tg.type, z: tg.z } : { type: tg.type };
        ng.since = same(g, ng) && (ng.type === 'hunt' || g.e === ng.e) && g.since != null ? g.since : this.t;
        u.goal = ng;
      });
      if (!this.sudden && (boss || incoming) && SB !== 'yield' && free.length >= 2 && free.some(u => u.brain.ensureBoss) && !free.some(u => u.goal.type === 'boss' || u.goal.type === 'stage') && !us.some(a => Math.hypot(a.x - pit.x, a.y - pit.y) <= pit.r + 16)) {
        let pu = null, ps = 1e9;
        for (const u of free) { if (!u.brain.ensureBoss || u.hp < u.maxHp * 0.4 || this.coreSlots(u) >= 2) continue; const d = Math.hypot(u.x - pit.x, u.y - pit.y); if (d < ps) { ps = d; pu = u; } }
        if (pu) pu.goal = { type: 'stage' };
      }
    }

    /* ---------- 사망 / 부활 / 점수 ---------- */
    scoreAdd(team, pts, why) {
      if (!pts) return;
      this.score[team] += pts;
      const R = this.rec, d = Math.round(this.score[0]) - Math.round(this.score[1]), s = d > 0 ? 1 : d < 0 ? -1 : 0;
      R.pts.push({ t: this.t, team, pts, why });
      if (s && R.lead && s !== R.lead) R.flips.push({ t: this.t, team: s > 0 ? 0 : 1, why });
      if (s) R.lead = s;
    }
    onDeath(src, t) {
      const MC = this.mc, R = this.dr || (this.pt ? CONFIG.point.respawn : this.cfg.respawn), via = this.rec.killVia; this.rec.killVia = null;
      if (t.struct) { t.target = null; t.st = []; const i = t.ob ? this.map.obstacles.indexOf(t.ob) : -1; if (i >= 0) this.map.obstacles.splice(i, 1); this.emit({ type: 'struct', phase: 'down', unit: t }); return; }
      if (t.team === 2) { t.target = null; t.st = []; this.bossDown(src, t); return; }
      if (t.team === 3) { t.target = null; t.st = []; this.mobDown(src, t); return; }
      if (this.augOn) Aug.onDeath(this, src, t);
      if (t.carry.length) this.dropCores(t);
      const firstKill = !this.rec.first;
      { const isoR = CONFIG.orders.cmd.isoR, K = { t: this.t, kt: src ? src.team : -1, k: src && src.team < 2 ? src.id : null, v: t.id, vt: t.team, via: via || '', iso: t.team < 2 && !t.struct && !this.units.some(a => a !== t && a.alive && !a.struct && a.team === t.team && Math.hypot(a.x - t.x, a.y - t.y) <= isoR) }; this.rec.kills.push(K); if (!this.rec.first) this.rec.first = K; }
      if (src && src.team < 2 && src.team !== t.team) {
        const BN = MC.bonus;
        this.scoreAdd(src.team, this.dr ? 1 : MC.killPoints, 'kill');
        if (!this.dr && firstKill) this.scoreAdd(src.team, BN.first, 'first');
        if (!this.dr && (t.streak || 0) >= BN.shutAt) this.scoreAdd(src.team, BN.shut, 'shutdown');
        src.streak = (src.streak || 0) + 1;
      }
      t.streak = 0;
      t.deaths++; t.target = null; t.goal = null;
      for (const s of t.st) if (s.onEnd) s.onEnd(this, t, s);
      t.st = []; t.bm = []; t.rc = {};
      t.respawnAt = this.t + this.sec(Math.min(R.max, R.base + R.perDeath * (t.deaths - 1)));
      if (!this.dr && src && src.team < 2 && src.team !== t.team && !this.units.some(u => u.team === t.team && u.alive && !u.struct)) { this.scoreAdd(src.team, MC.acePoints, 'ace'); this.emit({ type: 'ace', team: src.team }); }
    }
    respawn(u) {
      const F = u.f, i = Number(u.id.split('-')[1]) || 0, spp = this.dr ? this.duelSpawn(u) : this.spawnPt(u.team, i, this.units.filter(x => x.team === u.team && !x.struct).length);
      u.alive = true; u.hp = u.maxHp; u.mp = Math.max(u.mp, u.mpMax * 0.5);
      u.x = u.px = spp.x; u.y = u.py = spp.y; u.regroupUntil = this.dr ? 0 : this.t + ticks(2 + Math.random() * 2);      // 부활 직후 2~4초는 아군 합류
      u.fxDead = 1e12; u.cd = 0.5; u.st = []; u.target = null; u.mem = {}; u.scale = 1; u.glow = null; u.gauge = null;
      u.role = { ...F.ai, range: F.stats.range }; if (F.form0) u.form = F.form0;
      const p = F.passive; if (p && p.init) p.init(this, u); if (F.form0 && p && p.onForm) p.onForm(this, u, F.form0);
      this.buff(u, 'spawn', (this.dr || (this.pt ? CONFIG.point.respawn : this.cfg.respawn)).protect, { name: '재출격', quiet: true, f: { invuln: true } });
      this.emit({ type: 'aoe', x: u.x, y: u.y, radius: 7, color: CONFIG.ui.teamColors[u.team] });
      this.emit({ type: 'respawn', unit: u });
    }
    /* ---------- 중립 보스 ---------- */
    /* ---------- 몬스터 (team 3) : 맵의 camps 에 서 있다가, 선수가 다가오면 싸우고, 죽으면 코어를 떨굽니다 ---------- */
    initMobs() { for (const c of (this.mc.camps || [])) { const m = { ...c, unit: null, respawnAt: 0, deaths: 0 }; this.mobs.push(m); this.spawnMob(m); } }
    spawnMob(m) {
      const F = CONFIG.mobDefs[m.def], u = this.makeUnit(F, 3, 0, 1, null);
      u.id = 'mob-' + m.id; u.x = u.px = m.x; u.y = u.py = m.y; u.scale = F.scale; u.mobDef = m; u.facing = m.x < this.cfg.arena.w / 2 ? 1 : -1;
      const old = m.unit ? this.units.indexOf(m.unit) : -1; if (old >= 0) this.units[old] = u; else this.units.push(u);
      m.unit = u; m.respawnAt = 0; return u;
    }
    mobAct(u) {
      const m = u.mobDef, F = u.f, foes = this.units.filter(e => e.team < 2 && e.alive && !e.struct && !this.gone(e) && !this.hidden(e));
      u.cd = Math.min(u.cd + this.eff(u, 'aspd'), 1.5);
      const home = Math.hypot(u.x - m.x, u.y - m.y);
      let t = u.mobT && u.mobT.alive && !this.hidden(u.mobT) ? u.mobT : null;
      if (t && (dist(u, t) > F.leash || Math.hypot(t.x - m.x, t.y - m.y) > F.leash * 1.25)) t = null;               // 너무 멀리 끌려 나가면 포기하고 복귀
      if (!t) { const c = foes.filter(e => dist(u, e) <= F.aggro || (u.hitBy === e && this.t - u.hitT < 60 && dist(u, e) <= F.leash)); t = c.length ? nearestOf(u, c) : null; }
      u.mobT = t;
      if (!t) {
        if (home > 1.5) { u.facing = m.x >= u.x ? 1 : -1; this.stepNav(u, m.x, m.y, Math.min(this.eff(u, 'spd'), home)); u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.012); }
        else u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.003);
        return;
      }
      u.facing = t.x >= u.x ? 1 : -1;
      const d = dist(u, t);
      if (d > u.role.range) this.stepNav(u, t.x, t.y, Math.min(this.eff(u, 'spd'), d - u.role.range + 0.5));
      else if (u.cd >= 1) { u.cd -= 1; u.fxAtk = this.t; this.attack(u, t); }
    }
    mobDown(src, t) {
      const m = t.mobDef, F = t.f, n = F.cores, K = this.mc.core;
      for (let i = 0; i < n; i++) { const a = Math.PI * 2 * (i + rnd(-0.3, 0.3)) / n, r = n > 1 ? rnd(2.5, K.scatterR) : 0, p = this.clampPos(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r); this.newCore('small', p.x, p.y, 0.6, true); }
      m.respawnAt = this.t + ticks(F.respawn); m.deaths++;
      if (src && src.team < 2) src.mobKills = (src.mobKills || 0) + 1;
      this.rec.cores.push({ t: this.t, kind: 'drop', team: 3, n });
      this.rec.mobs.push({ t: this.t, team: src && src.team < 2 ? src.team : -1, n });
      this.emit({ type: 'mob', phase: 'down', unit: t, team: src ? src.team : -1, n });
    }
    /* 몬스터 사냥의 가치: 떨어질 코어 수 × 지금 팀 전력으로 얼마나 수월하게 잡는지 (상황에 따라 계산) */
    campSide(team, mu) {
      const c = this.cur[team]; if (!c || (c.campOwn === 1 && c.campFoe === 1)) return 1;
      const hub = this.map.zones.find(q => q.hub) || { x: 0, y: 0 }, ax = this.axis[team];
      return (mu.x - hub.x) * ax.fx + (mu.y - hub.y) * ax.fy > 0 ? c.campFoe : c.campOwn;
    }
    campValue(team, mu, us, W, KA, lead) {
      const my = us.reduce((s, a) => s + this.power(a), 0), mp = Math.max(1, this.power(mu)), need = this.sit[team].need;
      const ease = this.campEase(us, my, mu), CA = KA.camp;
      return mu.f.cores * KA.coreMul * W.core * clamp(1 + KA.needCore * need, 0.75, 1.35) * ease * (this.hmCampMul ? this.hmCampMul(team, mu) : 1) * this.campSide(team, mu) * (1 + CA.trail * clamp(-lead / CONFIG.orders.cmd.needLead, 0, 1));
    }
    /* 몬스터 사냥이 얼마나 수월한가: 내 전력 ÷ 몬스터 전력. 몬스터 전력은 선수마다 '판단력(evQ)'에 따라 다르게 읽습니다 — 낮을수록 잘못 짐작하고, 한 번 읽은 값은 그 몬스터가 죽을 때까지 유지 */
    campRead(u, mu) {
      const X = this.mc.core.ai.camp, m = u.mind || (u.mind = { bias: 0, at: 0 }), mm = m.mobRead || (m.mobRead = new Map());
      let r = mm.get(mu); if (r == null) { r = 1 + X.misjudge * (1 - (this.evQ ? this.evQ(u) : 1)) * (1 + (this.hmPress ? this.hmPress(u) : 0)) * (Math.random() * 2 - 1); mm.set(mu, r); }
      return r;
    }
    campEase(units, myP, mu) {
      const X = this.mc.core.ai.camp, rd = units.length ? units.reduce((q, a) => q + this.campRead(a, mu), 0) / units.length : 1;
      return clamp(myP / (this.power(mu) * rd * X.powMul + myP * X.selfMul), X.easeLo, X.easeHi);
    }
    campPersonal(u, tg, KA) {      // 팀이 정한 가치 × 내가 혼자 얼마나 잡을 만한가 − 다쳤을 때 · 코어를 들었을 때 감점
      const X = KA.camp, mu = tg.mu, solo = this.campEase([u], this.power(u) * X.solo, mu), team = Math.max(0.01, tg.v ? clamp(tg.v, X.easeLo, 1e3) : 1), hp = u.hp / u.maxHp;
      let sc = tg.v * lerp(1, solo / X.easeHi, X.soloW);
      sc -= tg.v * X.hurt * clamp((X.hurtHp - hp) / X.hurtHp, 0, 1);
      return sc - this.coreValue(u) * X.carryPen;
    }
    spawnBoss(pl) {
      const F = CONFIG.bossDefs[pl.def], u = this.makeUnit(F, 2, 0, 1, null);
      u.id = 'boss-' + pl.kind; u.x = u.px = pl.lair.x; u.y = u.py = pl.lair.y; u.scale = F.scale; u.bossDef = pl; u.facing = 1;
      if (pl.hpMul && pl.hpMul !== 1) u.maxHp = u.hp = Math.round(u.maxHp * pl.hpMul);
      u.st.push({ key: 'bossarmor', name: '고대 장갑', good: true, dur: 999999, ccImmune: true, quiet: true });
      this.units.push(u); pl.unit = u; pl.spawned = true;
      this.rec.boss.push({ t: this.t, ph: 'spawn', kind: pl.kind, def: pl.def });
      this.emit({ type: 'boss', phase: 'spawn', unit: u, kind: pl.kind });
    }
    bossAct(u) {
      const F = u.f, S = F.slam, foes = this.units.filter(e => e.team < 2 && e.alive && !this.hidden(e));
      u.cd = Math.min(u.cd + this.eff(u, 'aspd'), 1.5);
      const near = foes.filter(e => dist(u, e) <= 14);
      if (!near.length) { u.idle = (u.idle || 0) + 1; if (u.idle > 100) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.0012); return; }
      u.idle = 0;
      const t = nearestOf(u, near); u.facing = t.x >= u.x ? 1 : -1;
      if (this.t >= (u.mem.slamAt || 0) && near.some(e => dist(u, e) <= S.r * 0.9)) {
        u.mem.slamAt = this.t + ticks(S.every); u.fxAtk = this.t;
        this.zone({ x: u.x, y: u.y, r: S.r, dur: 0.8, owner: u, kind: 'warn', color: '#ef4444' });
        this.later(0.8, b => {
          if (!u.alive) return; b.emit({ type: 'aoe', x: u.x, y: u.y, radius: S.r, color: '#ef4444' });
          b.units.filter(e => e.team < 2 && e.alive && !b.hidden(e) && dist(u, e) <= S.r + 1).forEach(e => { b.deal(u, e, { type: 'phys', raw: S.raw + S.k * b.eff(u, 'atk'), via: '대지 강타', splash: true }); b.cc(u, e, 'stagger', 0.5); b.knock(u, e, 5); });
        });
      } else if (u.cd >= 1 && dist(u, t) <= u.role.range) { u.cd -= 1; u.fxAtk = this.t; this.attack(u, t); }
    }
    bossDown(src, t) {
      const pl = t.bossDef; if (!pl || !src || src.team > 1) return;
      const team = src.team, B = this.mc.core.boss, BF = B.buff, n = pl.kind === 'late' ? B.late : B.first;
      this.bossKills[team]++;
      const placed = [];
      for (let i = 0; i < n; i++) {
        let best = null, bs = -1;
        for (let k = 0; k < 30; k++) {
          const a = Math.PI * 2 * (i + rnd(-0.4, 0.4)) / n, r = rnd(B.scatterMin, B.scatterR), p = this.clampPos(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r);
          const g = placed.reduce((m, q) => Math.min(m, Math.hypot(q.x - p.x, q.y - p.y)), 1e9);
          if (g > bs) { bs = g; best = p; }
          if (g >= B.minGap) break;
        }
        placed.push(best);
        this.newCore('small', best.x, best.y, B.lockSec, true);
      }
      let buffed = 0;
      for (const u of this.units) {
        if (u.team !== team || !u.alive || u.struct || this.gone(u)) continue;
        this.buff(u, 'bossbuff', BF.sec, { name: '보스의 가호', mul: { atk: 1 + BF.atk, ap: 1 + BF.ap, spd: 1 + BF.spd }, f: { dmgIn: 1 + BF.taken, noCarrySlow: BF.noCarrySlow } });
        this.heal(u, u, u.maxHp * BF.healPct, '보스의 가호'); buffed++;
      }
      this.rec.boss.push({ t: this.t, ph: 'down', team, kind: pl.kind, def: pl.def, n });
      this.rec.cores.push({ t: this.t, kind: 'drop', team: 2, n });
      this.rec.cores.push({ t: this.t, kind: 'bossbuff', team, n: buffed });
      const nx = this.bossPlan.find(p => !p.spawned && p.after != null && p.atTick == null);
      if (nx) nx.atTick = this.t + ticks(nx.after);
      this.emit({ type: 'boss', phase: 'down', team, unit: t, kind: pl.kind, n, buffed, next: nx ? nx.after : 0 });
    }
    tickMap() {
      const M = this.map;
      for (const pl of this.bossPlan) {
        if (this.sudden || pl.spawned || pl.atTick == null) continue;
        if (!pl.warned && this.t >= pl.atTick - ticks(pl.warn)) { pl.warned = true; this.emit({ type: 'boss', phase: 'warn', plan: pl, kind: pl.kind }); }
        if (this.t >= pl.atTick) this.spawnBoss(pl);
      }
      for (const tm of [0, 1]) {
        const every = this.assignEvery(tm);
        if (this.t % every === 1) this.assign(tm);
      }
      for (const u of this.units) if ((!this.sudden || this.dr) && !u.alive && u.respawnAt && this.t >= u.respawnAt) { u.respawnAt = 0; this.respawn(u); }
      if (!this.sudden) for (const m of this.mobs) if (m.unit && !m.unit.alive && m.respawnAt && this.t >= m.respawnAt) this.spawnMob(m);      // 몬스터 부활(고정 시간)
      for (const p of M.pods) {
        if (this.t < p.readyAt) continue;
        const u = this.units.find(x => x.team < 2 && !x.struct && x.alive && !this.gone(x) && x.hp < x.maxHp * 0.97 && Math.hypot(x.x - p.x, x.y - p.y) <= 3.6);
        if (!u) continue;
        p.readyAt = this.t + this.sec(p.cd);
        this.heal(u, u, u.maxHp * p.heal, '회복 장치'); this.emit({ type: 'aoe', x: p.x, y: p.y, radius: 6, color: '#34d399' }); this.emit({ type: 'pod', pod: p, unit: u });
      }
    }
    startSudden() {
      const SD = this.mc.sudden;
      this.sudden = true; this.suddenAt = this.t; this.suddenLoser = null; this.rec.suddenAt = this.t;
      for (const b of this.units) if (b.team === 2 && b.alive) { b.alive = false; b.hp = 0; b.st = []; this.emit({ type: 'boss', phase: 'gone', unit: b }); }
      for (const b of this.units) if (b.team === 3 && b.alive) { b.alive = false; b.hp = 0; b.st = []; }      // 서든데스: 몬스터도 사라짐
      this.bossPlan.forEach(p => { p.spawned = true; });
      this.map.pods.forEach(p => { p.readyAt = 1e12; });
      this.zones = []; this.cores = [];
      const A = this.cfg.arena, gap = SD.gap || 24, spread = SD.spread || 9;
      for (const u of this.units) {
        if (u.team > 1 || u.struct) continue;
        u.carry = []; u.depProg = 0; u.depAt = ''; u.bail = null; u.bailN = 0;
        if (!u.alive) { u.respawnAt = 0; this.respawn(u); }
        for (const s of u.st) if (s.onEnd) s.onEnd(this, u, s);
        const i = Number(u.id.split('-')[1]) || 0, sp = this.pushOut(A.w / 2 + (u.team ? gap : -gap), A.h / 2 + (i - 1) * spread);
        u.st = []; u.bm = []; u.rc = {}; u.target = null; u.goal = null; u.fb = null; u.x = u.px = sp.x; u.y = u.py = sp.y;
        u.hp = Math.max(1, Math.round(u.maxHp * SD.hpRatio)); u.mp = u.mpMax;
        this.buff(u, 'spawn', SD.protect, { name: '서든데스', quiet: true, f: { invuln: true } });
      }
      this.aiSudden();
      this.emit({ type: 'sudden' });
    }
    suddenOk() {
      const kinds = this.mc.sudden.kinds, m = typeof Game !== 'undefined' && Game.match;
      return !kinds || !m || kinds.includes(m.kind);
    }

    duelEnd() {
      const s = this.score.map(Math.round);
      if (!this.ot) { if (this.t < this.duelMax) return; if (s[0] !== s[1]) { this.endMatch(); return; } this.ot = this.t + this.sec(this.dr.overtime); return; }
      if (s[0] !== s[1] || this.t >= this.ot) this.endMatch();
    }
    duelSpawn(u) {          // 부활 지점: 우리 쪽 링 안에서 살아 있는 적에게서 가장 먼 곳
      const A = this.cfg.arena, cx = A.w / 2, cy = A.h / 2, R = this.ringR() * 0.8, base = u.team ? 0 : Math.PI, foes = this.units.filter(e => e.team < 2 && e.team !== u.team && !e.struct && e.alive);
      let best = null, bs = -1e9;
      for (let k = -3; k <= 3; k++) { const a = base + k * 0.5, p = this.pushOut(cx + Math.cos(a) * R, cy + Math.sin(a) * R), d = foes.length ? Math.min(...foes.map(e => Math.hypot(e.x - p.x, e.y - p.y))) : 0, sc = d - Math.abs(k) * 1.5; if (sc > bs) { bs = sc; best = p; } }
      return best;
    }
    endMatch() {
      const alive = [0, 1].map(i => this.units.filter(u => u.team === i && u.alive).length);
      this.over = true; this.res = this.finish(alive); this.emit({ type: 'end', res: this.res });
    }
    clockText() {
      if (this.duel) { if (this.ot) return 'OT ' + Math.max(0, Math.ceil((this.ot - this.t) / TPS)); const l = Math.max(0, Math.ceil((this.duelMax - this.t) / TPS)); return Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0'); }
      if (this.sudden) return 'SUDDEN ' + ((this.t - this.suddenAt) / TPS).toFixed(1) + 's';
      const left = Math.max(0, (this.cfg.maxTicks - this.t) / TPS), m = Math.floor(left / 60), sc = Math.floor(left % 60);
      return m + ':' + String(sc).padStart(2, '0');
    }

    separate() {
      const min = this.cfg.unitRadius * 2, A = this.cfg.arena, us = this.units.filter(u => u.alive && !u.struct && !this.gone(u));
      for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) {
        const a = us[i], b = us[j], d = dist(a, b);
        if (d >= min) continue;
        const dx = d ? (a.x - b.x) / d : 1, dy = d ? (a.y - b.y) / d : 0, push = min - d, wa = b.team >= 2 ? 1 : a.team >= 2 ? 0 : 0.5, wb = 1 - wa;
        a.x = clamp(a.x + dx * push * wa, 2, A.w - 2); a.y = clamp(a.y + dy * push * wa, 5, A.h - 2);
        b.x = clamp(b.x - dx * push * wb, 2, A.w - 2); b.y = clamp(b.y - dy * push * wb, 5, A.h - 2);
      }
      for (const u of us) { const p = this.pushOut(u.x, u.y); u.x = p.x; u.y = p.y; }
    }

    tick() {
      if (this.over || this.hold) return;          // hold: 증강 선택 중 전투 정지
      this.t++;
      if (this.t % 10 === 0 && typeof Feedback !== 'undefined') Feedback.tick(this);
      for (const u of this.units) {
        u.px = u.x; u.py = u.y;
        if (!u.alive) continue;
        for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
        if (u.f && u.f.ult && u.f.ult.timed && u.ultG < 100) this.setUlt(u, u.ultG + 100 * (this.duelUlt || 1) / ticks(u.f.ult.cd));
        this.gain(u, u.mpMax * this.cfg.mana.regenPerSec / TPS * u.mpMul);
        const p = u.f.passive; if (p && p.tick) p.tick(this, u);
      }
      for (const u of this.units) if (u.alive) this.tickStatus(u);
      if (this.augOn) { Aug.tick(this); if (this.augAt && this.t >= this.augAt) { this.augAt = 0; this.hold = true; this.emit({ type: 'augPick' }); } }
      this.tickZones();
      if (this.pt) { this.tickTimers(); this.ptTick(); if (this.over) return; }
      else { this.tickCores(); this.tickBase(); this.tickTimers(); this.tickMap(); this.tickOrders(); this.teamPlan(0); this.teamPlan(1); }
      const order = this.units.filter(u => u.alive);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (const u of order) if (u.alive) { this.act(u); this.logIntent(u); }
      this.separate();
      for (const u of order) {                                                               // 제자리에서 비비는(막힌) 유닛은 방향을 바꿔 우회
        if (!u.alive || u.team > 1) continue;
        const moved = Math.hypot(u.x - u.px, u.y - u.py);
        if (u.intent === this.t) { if (moved < 0.2 * Math.max(0.1, this.eff(u, 'spd'))) u.stuck++; else u.stuck = Math.max(0, u.stuck - 2); } else u.stuck = Math.max(0, u.stuck - 1);
        if (u.stuck > 10) {
          u.stuck = 0; u.nav = null; u.side *= -1; u.detour = { until: this.t + ticks(1.0), ang: (Math.random() < 0.5 ? 1 : -1) * (1.0 + Math.random() * 0.6) };
          u.stuckN = this.t - (u.stuckAt || -1e9) < ticks(3) ? (u.stuckN || 0) + 1 : 1; u.stuckAt = this.t;
          if (u.stuckN >= 3) { u.stuckN = 0; const f = this.freeSpot(u.x, u.y, 8); if (Math.hypot(f.x - u.x, f.y - u.y) > 0.5) { const q = this.pushOut(f.x, f.y); u.x = q.x; u.y = q.y; } }      // 같은 자리에서 반복해서 끼면(3초 안에 3번) 가장 가까운 열린 칸으로 빼 줌
        }
      }
      this.stuckProbe();
      if (this.pt) { /* 종료는 ptTick 이 판정 */ } else if (this.dr) { this.duelEnd(); } else if (!this.sudden && this.t >= this.cfg.maxTicks) {
        if (Math.round(this.score[0]) === Math.round(this.score[1]) && this.suddenOk()) this.startSudden(); else this.endMatch();
      } else if (this.sudden) {
        if (this.suddenWinner == null) {
          const al = [0, 1].map(i => this.units.some(u => u.team === i && !u.struct && u.alive));
          if (!al[0] || !al[1]) {
            const dm = [0, 1].map(i => this.units.filter(u => u.team === i && !u.struct).reduce((s, u) => s + u.dmg, 0));
            this.suddenWinner = al[0] ? 0 : al[1] ? 1 : (dm[0] >= dm[1] ? 0 : 1); this.suddenLoser = 1 - this.suddenWinner;
          }
        }
        if (this.suddenWinner != null || this.t >= (this.duel ? this.duelMax : this.cfg.maxTicks + this.mc.sudden.maxTicks)) this.endMatch();
      }
    }

    /* 임시 진단: 풀피인데 구석에서 8초 넘게 멈춘 선수의 판단 상태를 콘솔에 남깁니다 (화면 전투에서만) */
    stuckProbe() {
      if (this.duel || !this.onEvent || this.t % 20 || globalThis.STUCK_DEBUG === false) return;
      const A = this.cfg.arena, E = 26;
      for (const u of this.units) {
        if (u.team > 1 || u.struct || !u.alive) continue;
        const m = u.sp || (u.sp = { x: u.x, y: u.y, t: this.t, log: -1e9 });
        if (Math.hypot(u.x - m.x, u.y - m.y) > 3) { m.x = u.x; m.y = u.y; m.t = this.t; continue; }
        const edge = u.x < E || u.x > A.w - E || u.y < E || u.y > A.h - E;
        if (!edge || u.hp < u.maxHp * 0.85 || u.depProg > 0 || this.t - m.t < ticks(8) || this.t - m.log < ticks(20)) continue;
        const fl = this.foes(u).filter(e => e.team < 2 && !e.struct), fo = fl.length ? nearestOf(u, fl) : null;
        if (fo && dist(u, fo) <= 20) continue;
        m.log = this.t;
        const g = u.goal, gp = g && [g.pod, g.c, g.z, g.pt, g.e, g.a, g.boss].find(Boolean), cur = this.cur && this.cur[u.team], T = u.tac || {}, sit = this.sit && this.sit[u.team];
        console.warn('[STUCK]', JSON.stringify({
          t: Math.round(this.t / TPS), u: u.id, f: u.f && u.f.id, hp: Math.round(u.hp / u.maxHp * 100), at: [Math.round(u.x), Math.round(u.y)], still: Math.round((this.t - m.t) / TPS),
          goal: g ? { type: g.type, at: gp ? [Math.round(gp.x), Math.round(gp.y)] : null, age: g.since != null ? Math.round((this.t - g.since) / TPS) : null } : null,
          target: u.target ? u.target.id : null, ord: u.ord ? u.ord.id : null, teamOrd: this.ordNow(u.team), dn: cur ? cur.dn : null, st: cur && cur.W ? cur.W : null,
          tac: { mission: T.mission, pos: T.pos, fight: T.fight, entry: T.entry, act: T.act }, retreatHp: u.brain && Math.round(u.brain.retreatHp * 100) / 100,
          hitAgo: Math.round((this.t - (u.hitT || 0)) / TPS), actAgo: Math.round((this.t - (u.actT || 0)) / TPS), stuck: u.stuck, dgCore: !!u.dgCore, carry: this.coreValue(u),
          foe: fo ? [fo.id, Math.round(dist(u, fo))] : null, sit: sit ? { need: sit.need, r: sit.r, win: sit.win } : null
        }));
      }
    }


    finish(alive) {
      const hp = [0, 1].map(i => {
        const us = this.units.filter(u => u.team === i && !u.struct);
        return us.reduce((s, u) => s + u.hp, 0) / us.reduce((s, u) => s + u.maxHp, 0);
      });
      let sc = this.score.map(v => Math.round(v));
      let winner = sc[0] === sc[1] ? -1 : (sc[0] > sc[1] ? 0 : 1);
      if (this.sudden) {
        if (this.suddenWinner != null) winner = this.suddenWinner;
        else if (Math.abs(hp[0] - hp[1]) >= 0.02) winner = hp[0] > hp[1] ? 0 : 1;
      }
      if (this.dr) {          // 부활제: 킬 점수 → 동점이면 총 피해량(차이 2% 미만이면 무승부)
        if (sc[0] !== sc[1]) winner = sc[0] > sc[1] ? 0 : 1;
        else { const dm = [0, 1].map(i => this.units.filter(u => u.team === i && !u.struct).reduce((s, u) => s + u.dmg, 0)); winner = Math.abs(dm[0] - dm[1]) < Math.max(dm[0], dm[1], 1) * 0.02 ? -1 : dm[0] > dm[1] ? 0 : 1; }
      }
      const units = this.units.filter(u => u.team < 2 && !u.struct).map(u => {
        const slot = Number(u.id.split('-')[1]) || 0, md = this.teams[u.team].moods, nick = (md && md[slot] && md[slot].nick) || '';
        return { id: u.id, team: u.team, slot, nick, ch: u.f, dmg: Math.round(u.dmg), healed: Math.round(u.healed), kills: u.kills, alive: u.alive,
          deaths: u.deaths, taken: Math.round(u.taken || 0), skills: u.skN || 0, ults: u.ultN || 0, deliv: u.deliv, coresIn: u.coresIn, dpts: u.dpts, fb: u.fbApplied || null };
      });
      const mv = Battle.pickMvp(units), TC = CONFIG.tactics;
      const tac = { st: this.strat.map(s => { const o = {}; TC.team.forEach(c => { o[c.id] = s[c.id]; }); return o; }),
        sl: [0, 1].map(i => this.units.filter(u => u.team === i && !u.struct).sort((a, b) => (Number(a.id.split('-')[1]) || 0) - (Number(b.id.split('-')[1]) || 0)).map(u => { const o = {}; TC.categories.forEach(c => { o[c.id] = (u.tac && u.tac[c.id + 'Id']) || c.neutral; }); return o; })) };
      return {
        tac,
        winner, hp, score: sc, scoreText: sc[0] + ':' + sc[1], mvpTeam: mv ? mv.team : -1, mvpFighter: mv ? mv.ch.id : '', mvpName: mv ? (mv.nick || mv.ch.name) : '',
        target: 0, capTime: [0, 0], bossKills: this.bossKills.slice(), sudden: this.sudden, suddenWinner: this.suddenWinner, suddenLoser: this.suddenLoser, ticks: this.t, timeout: true, respawn: !!this.dr, overtime: !!this.ot,
        units, rec: this.rec
      };
    }
  }

  Battle.mvpScore = u => u.dmg + u.healed + (u.dpts || 0) * CONFIG.battle.map.core.mvpPerPoint;
  Battle.pickMvp = units => units.reduce((a, u) => (Battle.mvpScore(u) > (a ? Battle.mvpScore(a) : -1) ? u : a), null);      // 피해+치유+제출 점수 환산 최대 (결과 창 ★ 와 같은 기준)
  Battle.simulate = (teams, rule) => { const b = new Battle(teams, rule); while (!b.over) b.tick(); return b.res; };
  return Battle;
})();


/* ================================================================== */
/* ▼▼ augments */
/* ================================================================== */
/* augment.js — 2대2 투기장 증강 (실버 < 골드 < 프리즘)
   · 로드 위치: battle.js 다음, arena.js 앞 (index.html)
   · 증강 정의는 아래 DEFS 에서 수정합니다. 수치는 각 항목의 숫자만 고치면 됩니다.
   · 전투 코어(battle.js)는 증강이 켜진 판(rule.aug)에서만 Aug.* 를 부릅니다. 리그·균열침공에는 영향이 없습니다.
   · 훅 종류: give(시작/선택 즉시) · stat(능력치 보정) · dmgOut(내가 주는 피해 배율) · dmgIn(내가 받는 피해 배율)
            hit(내가 때린 뒤) · hurt(내가 맞은 뒤) · save(치명타 직전 구제) · kill(내 팀 처치) · dead(내 팀 사망)
            ult(궁극기 시전) · tick(매 틱) · cdMul(스킬 쿨다운 배율) · ultMul(궁극기 충전 배율)
   · 모든 훅은 try/catch 로 감싸 증강 오류가 전투를 멈추지 않게 합니다.
   · 같은 등급 안에서도 세기가 제각각이지만 일부러 표시하지 않았습니다 — 해 보면서 찾는 재미. 상대 AI는 내가 고른 것과 같은 등급에서 무작위로 받습니다. */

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

  /* ---------- 실버 추가 ---------- */
  add('focus', 'silver', '🔎', '집중 사격', '같은 적을 연속으로 기본 공격할 때마다 피해가 +5%씩 쌓입니다 (최대 +25%). 대상이 바뀌면 처음부터 다시 쌓습니다.', 'grow', {
    hit(b, src, t, res, o, S) {
      if (!o.basic) return; const m = S.m || (S.m = {}), s = m[src.id] || (m[src.id] = { t: null, n: 0 });
      if (s.t === t) s.n = Math.min(5, s.n + 1); else { s.t = t; s.n = 1; }
    },
    dmgOut(b, src, t, o, S) { const s = S.m && S.m[src.id]; return o.basic && s && s.t === t ? 1 + 0.05 * s.n : 1; }
  });
  add('duelist', 'silver', '🤺', '일대일의 미학', '적이 한 명만 남으면 주는 피해 +20%, 받는 피해 -10%.', 'trig', {
    dmgOut(b, src) { return foes(b, src.team).length === 1 ? 1.2 : 1; },
    dmgIn(b, src, t) { return foes(b, t.team).length === 1 ? 0.9 : 1; }
  });
  add('lucky7', 'silver', '🍀', '행운의 7', '각 파이터의 7번째 기본 공격마다 직전 피해만큼의 추가 피해(방어 무시)가 한 번 더 들어갑니다.', 'trig', {
    hit(b, src, t, res, o, S) {
      if (!o.basic || !(res.dealt > 0)) return; const n = S.n || (S.n = {}); n[src.id] = (n[src.id] || 0) + 1;
      if (n[src.id] % 7 === 0) { say(b, src, '🍀 행운의 7'); b.deal(src, t, { type: 'true', raw: res.dealt, aug: 1, noPassive: 1, via: '행운의 7' }); }
    }
  });
  add('frostdust', 'silver', '❄', '서리 가루', '기본 공격이 30% 확률로 적을 1.2초간 25% 둔화시킵니다.', 'trig', {
    hit(b, src, t, res, o) { if (o.basic && res.dealt > 0 && Math.random() < 0.3) b.cc(src, t, 'slow', 1.2, { amt: 0.25 }); }
  });
  add('adrenaline', 'silver', '💉', '아드레날린', '체력이 50% 이하인 파이터는 공격력·주문력 +12%.', 'trig', {
    stat(b, u, k, v) { return (k === 'atk' || k === 'ap') && fr(u) <= 0.5 ? v * 1.12 : v; }
  });
  add('ironwill', 'silver', '🪖', '강철 의지', '강인함 +25%: 기절·속박 같은 제어를 받는 시간이 짧아집니다.', null, {
    stat(b, u, k, v) { return k === 'ten' ? v + 0.25 : v; }
  });
  add('thirst', 'silver', '🩸', '목마른 칼날', '생명력 흡수 +8%.', null, {
    stat(b, u, k, v) { return k === 'ls' ? v + 0.08 : v; }
  });
  add('sprint', 'silver', '👟', '출발선 질주', '증강을 얻은 뒤 8초 동안 이동 속도가 +35% 빨라집니다.', 'start', {
    give(b, t, S) { S.t0 = b.t; },
    stat(b, u, k, v, S) { return k === 'spd' && b.t - S.t0 < 160 ? v * 1.35 : v; }
  });
  add('hotpot', 'silver', '🍲', '따끈한 국물', '10초마다 체력 비율이 가장 낮은 파이터가 최대 체력의 5%를 회복합니다.', 'joke', {
    tick(b, t) { if (b.t % 200 || !b.t) return; const a = alive(b, t).sort((x, y) => fr(x) - fr(y))[0]; if (a) b.heal(a, a, a.maxHp * 0.05, '따끈한 국물'); }
  });
  add('rubberduck', 'silver', '🦆', '고무 오리', '맞을 때마다 12% 확률로 오리가 "꽥!" 하고 울어 공격자가 0.7초간 얼어붙습니다.', 'joke', {
    hurt(b, t, src, res, o) { if (res.dealt > 0 && !o.dot && src && src.alive && src !== t && Math.random() < 0.12) { say(b, t, '🦆 꽥!'); b.cc(t, src, 'stagger', 0.7); } }
  });
  add('tipjar', 'silver', '🫙', '팁 통', '적을 처치할 때마다 처치한 파이터의 궁극기 게이지가 +10% 찹니다.', 'joke', {
    kill(b, src) { b.setUlt(src, src.ultG + 10); }
  });

  /* ---------- 실버 추가 2 ---------- */
  add('pickpocket', 'silver', '🧤', '소매치기', '기본 공격이 20% 확률로 적의 마나 12%를 훔쳐 내 마나로 가져옵니다.', 'trig', {
    hit(b, src, t, res, o) { if (!o.basic || !(res.dealt > 0) || Math.random() > 0.2) return; const m = t.mpMax * 0.12; t.mp = Math.max(0, t.mp - m); b.gain(src, m); }
  });
  add('warmup', 'silver', '🏃', '예열', '증강을 얻은 뒤 20초에 걸쳐 공격 속도가 서서히 +25%까지 올라갑니다.', 'grow', {
    give(b, t, S) { S.t0 = b.t; },
    stat(b, u, k, v, S) { return k === 'aspd' ? v * (1 + 0.25 * Math.min(1, (b.t - S.t0) / 400)) : v; }
  });
  add('coolhead', 'silver', '🧊', '냉정한 머리', '마나가 가득 차 있는 동안(95% 이상) 받는 피해가 12% 줄어듭니다.', 'trig', {
    dmgIn(b, src, t) { return t.mp >= t.mpMax * 0.95 ? 0.88 : 1; }
  });
  add('padding', 'silver', '🧸', '두툼한 옷', '방어력·마법 저항이 12% 늘어납니다.', null, {
    stat(b, u, k, v) { return k === 'def' || k === 'res' ? v * 1.12 : v; }
  });
  add('isolated', 'silver', '🔭', '고립 사냥', '짝과 14 넘게 떨어져 있거나 혼자 남은 적에게 주는 피해가 +15%.', 'trig', {
    dmgOut(b, src, t) { const o = foes(b, src.team).find(e => e !== t); return !o || b.dist(t, o) > 14 ? 1.15 : 1; }
  });
  add('pulse', 'silver', '💓', '맥박', '5초마다 두 파이터가 서로 최대 체력의 3%씩을 채워 주고, 자신도 2%를 회복합니다.', 'syn', {
    tick(b, t) { if (b.t % 100 || !b.t) return; const a = alive(b, t); a.forEach(u => { const m = a.find(x => x !== u); if (m) b.heal(u, m, m.maxHp * 0.03, '맥박'); b.heal(u, u, u.maxHp * 0.02, '맥박'); }); }
  });
  add('shrapnel', 'silver', '🔩', '튀는 파편', '기본 공격이 15% 확률로 파편을 튀겨 8 이내의 다른 적에게 피해의 50%(방어 무시)를 줍니다.', 'trig', {
    hit(b, src, t, res, o) {
      if (!o.basic || !(res.dealt > 0) || Math.random() > 0.15) return; const e = foes(b, src.team).find(x => x !== t && b.dist(t, x) <= 8); if (!e) return;
      b.deal(src, e, { type: 'true', raw: res.dealt * 0.5, aug: 1, noPassive: 1, noLeech: 1, via: '튀는 파편' });
    }
  });
  add('spotlight', 'silver', '🔦', '스포트라이트', '적을 처치한 파이터는 이후 공격력·주문력이 +15% 늘어납니다.', 'grow', {
    kill(b, src, t, S) { (S.k || (S.k = {}))[src.id] = 1; say(b, src, '🔦 스포트라이트'); },
    stat(b, u, k, v, S) { return (k === 'atk' || k === 'ap') && S.k && S.k[u.id] ? v * 1.15 : v; }
  });
  add('reserve', 'silver', '🔋', '비상 전력', '마나가 바닥나면 마나 40%가 즉시 충전됩니다 (파이터별 1회).', 'trig', {
    tick(b, t, S) { alive(b, t).forEach(u => { if (u.mp < u.mpMax * 0.03 && once(S, u)) { b.gain(u, u.mpMax * 0.4); say(b, u, '비상 전력'); } }); }
  });
  add('greed', 'silver', '🪙', '욕심쟁이', '보호막이 있는 동안 주는 피해가 +12% 늘어납니다.', 'trig', {
    dmgOut(b, src) { return src.st.some(s => s.shield > 0) ? 1.12 : 1; }
  });
  add('tickle', 'silver', '🪶', '깃털 장난', '기본 공격이 8% 확률로 적을 0.6초간 공포에 빠뜨립니다.', 'joke', {
    hit(b, src, t, res, o) { if (o.basic && res.dealt > 0 && Math.random() < 0.08) b.cc(src, t, 'fear', 0.6); }
  });
  add('finisher', 'silver', '🔚', '마무리 한 입', '기본 공격을 맞은 적의 체력이 10% 아래이면 그 자리에서 처형됩니다.', 'trig', {
    hit(b, src, t, res, o) { if (o.basic && t.alive && fr(t) < 0.1) { say(b, src, '🔚 마무리'); b.execute(src, t, '마무리 한 입'); } }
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
  add('rampage', 'gold', '🐗', '폭주', '공격이 적중할 때마다 공격 속도 +5%가 쌓입니다 (최대 8번, 4초 동안 적중이 없으면 사라짐).', 'grow', {
    hit(b, src, t, res, o, S) {
      if (!(o.basic || o.skill) || !(res.dealt > 0)) return; const m = S.m || (S.m = {}), l = S.l || (S.l = {});
      if (b.t - (l[src.id] || -999) > 80) m[src.id] = 0; l[src.id] = b.t; m[src.id] = Math.min(8, (m[src.id] || 0) + 1);
      b.buff(src, 'aug_rampage', 4, { name: '폭주 ×' + m[src.id], mul: { aspd: 1 + 0.05 * m[src.id] }, quiet: true });
    }
  });
  add('spellblade', 'gold', '🗡', '주문검', '스킬을 적중시키면 그 파이터의 다음 기본 공격이 +80% 강해집니다.', 'trig', {
    hit(b, src, t, res, o, S) { if (o.skill && !o.basic && res.dealt > 0) (S.f || (S.f = {}))[src.id] = 1; },
    dmgOut(b, src, t, o, S) { if (o.basic && S.f && S.f[src.id]) { S.f[src.id] = 0; return 1.8; } return 1; }
  });
  add('echo', 'gold', '🔊', '메아리', '스킬 피해를 주면 1.5초 뒤 같은 피해의 50%가 방어 무시로 한 번 더 울려 퍼집니다.', 'trig', {
    hit(b, src, t, res, o) {
      if (!(o.skill && !o.basic) || !(res.dealt > 0)) return; const d = res.dealt;
      b.later(1.5, () => { if (t.alive && src.alive) b.deal(src, t, { type: 'true', raw: d * 0.5, aug: 1, noPassive: 1, noLeech: 1, via: '메아리' }); });
    }
  });
  add('timebomb', 'gold', '💣', '시한폭탄', '30초마다 체력이 가장 많은 적에게 시한폭탄이 붙어 4초 뒤 최대 체력 12%의 피해(방어 무시)로 터지고, 곁의 적도 절반을 맞습니다.', 'trig', {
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
  add('gravity', 'gold', '🌀', '중력 우물', '18초마다 각 파이터 주변 18 이내의 적이 끌려오고 1.5초간 30% 둔화됩니다.', 'trig', {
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
  add('swapfate', 'gold', '🔀', '위기의 맞교대', '한 파이터의 체력이 35% 아래로 떨어지면 (1회) 짝과 위치를 맞바꾸고 그 파이터가 최대 체력 25%의 보호막(6초)을 얻습니다.', 'syn', {
    tick(b, t, S) {
      if (S.done) return; const a = alive(b, t); if (a.length < 2) return; const w = a.find(u => fr(u) < 0.35); if (!w) return;
      S.done = 1; const o = a.find(u => u !== w), wx = w.x, wy = w.y, ox = o.x, oy = o.y;
      b.blink(w, ox, oy); b.blink(o, wx, wy); b.shield(w, w, w.maxHp * 0.25, 6, '맞교대'); say(b, w, '위기의 맞교대');
    }
  });
  add('barrier', 'gold', '🧱', '정각 방벽', '10초마다 1.5초 동안 두 파이터가 모든 피해를 막는 방벽에 감싸입니다.', 'trig', {
    tick(b, t) { if (b.t % 200 !== 100) return; alive(b, t).forEach(u => b.buff(u, 'aug_barrier', 1.5, { name: '정각 방벽', f: { block: true } })); }
  });
  add('lastlaugh', 'gold', '🤡', '마지막 웃음', '파이터가 쓰러질 때 반경 14 안의 적에게 최대 체력 35%의 마법 피해를 주며 폭발합니다. 같이 가자.', 'joke', {
    dead(b, t) {
      ring(b, t.x, t.y, 14, '#f43f5e');
      foes(b, t.team).filter(e => b.dist(t, e) <= 14).forEach(e => b.deal(t, e, { type: 'magic', raw: t.maxHp * 0.35, aug: 1, noPassive: 1, noLeech: 1, via: '마지막 웃음' }));
    }
  });
  add('underdog', 'gold', '🐕', '언더독', '우리 팀의 남은 체력 합이 적 팀보다 적은 동안 주는 피해 +15%, 받는 피해 -12%.', 'trig', {
    dmgOut(b, src) { const hp = tm => alive(b, tm).reduce((a, u) => a + u.hp, 0); return hp(src.team) < hp(1 - src.team) ? 1.15 : 1; },
    dmgIn(b, src, t) { const hp = tm => alive(b, tm).reduce((a, u) => a + u.hp, 0); return hp(t.team) < hp(1 - t.team) ? 0.88 : 1; }
  });
  add('harvest', 'gold', '🌾', '수확', '적을 처치할 때마다 팀 공격력·주문력이 영구히 +12% 쌓이고 처치한 파이터가 체력 10%를 회복합니다.', 'grow', {
    kill(b, src, t, S) { S.n = (S.n || 0) + 1; b.heal(src, src, src.maxHp * 0.1, '수확'); say(b, src, '수확 +' + S.n); },
    stat(b, u, k, v, S) { return (k === 'atk' || k === 'ap') && S.n ? v * (1 + 0.12 * S.n) : v; }
  });
  add('coinflip', 'gold', '🪙', '양날의 동전', '전투 시작 때 동전을 던집니다. 앞면이면 팀 공격력·주문력 +30%, 뒷면이면 -12%.', 'rand', {
    give(b, t, S) { S.heads = Math.random() < 0.5; const u = alive(b, t)[0]; if (u) say(b, u, S.heads ? '🪙 앞면!' : '🪙 뒷면…', S.heads); },
    stat(b, u, k, v, S) { return k === 'atk' || k === 'ap' ? v * (S.heads ? 1.3 : 0.88) : v; }
  });

  /* ---------- 골드 추가 2 ---------- */
  add('shadowclone', 'gold', '👤', '그림자 분신', '기본 공격이 20% 확률로 그림자를 남겨, 0.4초 뒤 같은 대상에게 피해의 70%(방어 무시)를 한 번 더 줍니다.', 'trig', {
    hit(b, src, t, res, o) {
      if (!o.basic || !(res.dealt > 0) || Math.random() > 0.2) return; const d = res.dealt;
      b.later(0.4, () => { if (t.alive && src.alive) { b.emit({ type: 'beam', x1: src.x, y1: src.y, x2: t.x, y2: t.y, w: 2, color: '#64748b' }); b.deal(src, t, { type: 'true', raw: d * 0.7, aug: 1, noPassive: 1, via: '그림자 분신' }); } });
    }
  });
  add('grapple', 'gold', '🪝', '갈고리', '15초마다 가장 멀리 있는 적(8 이상)을 4 앞까지 끌어당기고 1초간 속박합니다.', 'trig', {
    tick(b, t) {
      if (b.t % 300 || !b.t) return; const u = alive(b, t)[0]; if (!u) return;
      const f = foes(b, t).sort((a, c) => b.dist(u, c) - b.dist(u, a))[0]; if (!f || b.dist(u, f) < 8) return;
      b.emit({ type: 'beam', x1: u.x, y1: u.y, x2: f.x, y2: f.y, w: 3, color: '#cbd5e1' });
      const d = b.dist(u, f) || 1, k = (d - 4) / d; b.slide(f, f.x + (u.x - f.x) * k, f.y + (u.y - f.y) * k); b.cc(u, f, 'root', 1);
    }
  });
  add('frostnova', 'gold', '🥶', '빙결 파동', '궁극기를 쓰면 주변 14 이내의 적이 1.5초간 얼어붙습니다.', 'trig', {
    ult(b, u) { ring(b, u.x, u.y, 14, '#7dd3fc'); foes(b, u.team).filter(e => b.dist(u, e) <= 14).forEach(e => b.cc(u, e, 'freeze', 1.5)); }
  });
  add('powernap', 'gold', '😪', '낮잠', '5초 동안 피해를 받지 않으면 매초 최대 체력의 2.5%를 회복합니다.', 'trig', {
    tick(b, t) { if (b.t % 20) return; alive(b, t).forEach(u => { if (b.t - (u.hurtT || 0) >= 100) b.heal(u, u, u.maxHp * 0.025, '낮잠'); }); }
  });
  add('vengeance', 'gold', '😡', '복수의 화신', '짝이 쓰러지면 살아남은 파이터가 8초간 공격력·주문력 +60%, 이동 속도 +30%.', 'syn', {
    dead(b, t) { alive(b, t.team).forEach(u => { b.buff(u, 'aug_vengeance', 8, { name: '복수', mul: { atk: 1.6, ap: 1.6, spd: 1.3 } }); say(b, u, '😡 복수'); }); }
  });
  add('latebloom', 'gold', '🌺', '대기만성', '증강을 얻은 지 30초가 지나면 공격력·주문력 +20%, 생명력 흡수 +10%.', 'time', {
    give(b, t, S) { S.t0 = b.t; },
    stat(b, u, k, v, S) { if (b.t - S.t0 < 600) return v; return k === 'atk' || k === 'ap' ? v * 1.2 : k === 'ls' ? v + 0.1 : v; },
    tick(b, t, S) { if (b.t - S.t0 === 600) { const u = alive(b, t)[0]; if (u) say(b, u, '🌺 대기만성'); } }
  });
  add('fireaura', 'gold', '🔥', '불꽃 오라', '매초 각 파이터 주변 7 이내의 적에게 지속 피해를 줍니다.', 'trig', {
    tick(b, t) { if (b.t % 20) return; alive(b, t).forEach(u => foes(b, t).filter(e => b.dist(u, e) <= 7).forEach(e => b.deal(u, e, { type: 'magic', raw: b.raw(u, 8, 0.1, 0.12), aug: 1, noPassive: 1, noLeech: 1, dot: 1, via: '불꽃 오라' }))); }
  });
  add('pingpong', 'gold', '🏓', '핑퐁', '짝이 기본 공격을 적중시키면 내 다음 기본 공격이 +30% 강해집니다. 서로 번갈아 이어집니다.', 'syn', {
    hit(b, src, t, res, o, S) { if (!o.basic || !(res.dealt > 0)) return; const m = mate(b, src); if (m) (S.f || (S.f = {}))[m.id] = 1; },
    dmgOut(b, src, t, o, S) { if (o.basic && S.f && S.f[src.id]) { S.f[src.id] = 0; return 1.3; } return 1; }
  });
  add('lightningrod', 'gold', '⚡', '피뢰침', '받은 피해가 최대 체력의 20% 쌓일 때마다 12 이내의 모든 적에게 번개가 내리칩니다.', 'trig', {
    hurt(b, t, src, res, o, S) {
      if (!(res.dealt > 0)) return; const a = S.a || (S.a = {}); a[t.id] = (a[t.id] || 0) + res.dealt;
      if (a[t.id] < t.maxHp * 0.2) return; a[t.id] -= t.maxHp * 0.2;
      foes(b, t.team).filter(e => b.dist(t, e) <= 12).forEach(e => { ring(b, e.x, e.y, 4, '#fde047'); b.deal(t, e, { type: 'magic', raw: b.raw(t, 60, 0.4, 0.5), aug: 1, noPassive: 1, via: '피뢰침' }); });
    }
  });
  add('sacrifice', 'gold', '🕯', '희생', '한 파이터의 체력이 20% 아래로 떨어지면 (파이터별 1회) 체력 50% 이상인 짝이 자기 최대 체력의 15%를 바쳐 그 파이터를 30% 회복시킵니다.', 'syn', {
    tick(b, t, S) {
      const a = alive(b, t); if (a.length < 2) return; const w = a.find(u => fr(u) < 0.2 && !S.u[u.id]); if (!w) return;
      const o = a.find(u => u !== w); if (!o || fr(o) < 0.5 || !once(S, w)) return;
      o.hp -= Math.min(o.hp - 1, o.maxHp * 0.15); b.heal(o, w, w.maxHp * 0.3, '희생'); say(b, o, '🕯 희생');
    }
  });
  add('opening', 'gold', '🎬', '초반 폭풍', '증강을 얻은 뒤 12초 동안 주는 피해가 +25%.', 'start', {
    give(b, t, S) { S.t0 = b.t; },
    dmgOut(b, src, t, o, S) { return b.t - S.t0 < 240 ? 1.25 : 1; }
  });
  add('fatesplit', 'gold', '🎲', '운명의 배분', '증강을 얻을 때 두 파이터 중 무작위로 한 명은 최대 체력 +25%, 다른 한 명은 공격력·주문력 +20%를 받습니다.', 'rand', {
    give(b, t, S) {
      const a = team(b, t).sort(() => Math.random() - 0.5); if (a.length < 2) return; S.at = a[1].id; scaleHp(a[0], 1.25);
      say(b, a[0], '🎲 체력 +25%'); say(b, a[1], '🎲 공격 +20%');
    },
    stat(b, u, k, v, S) { return S.at === u.id && (k === 'atk' || k === 'ap') ? v * 1.2 : v; }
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
    give(b, t, S) { S.t0 = b.t; },
    kill(b, src, t, S) { if (!S.done && !S.fail && b.t - S.t0 <= 1200) { S.done = 1; say(b, src, '맹세 달성!'); } },
    tick(b, t, S) { if (!S.done && !S.fail && b.t - S.t0 > 1200) S.fail = 1; },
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
  add('timewarp', 'prism', '⏳', '시간 왜곡', '모든 스킬 쿨다운 -40%, 궁극기 충전 +20%. 대신 받는 피해가 12% 늘어납니다.', 'trade', {
    cdMul: () => 0.6, ultMul: () => 1.2,
    dmgIn: () => 1.12
  });
  add('hotcold', 'prism', '♨', '냉탕 온탕', '10초씩 번갈아 바뀝니다. 온탕: 공격력·주문력 +30% · 냉탕: 받는 피해 -25%.', 'time', {
    stat(b, u, k, v) { return (k === 'atk' || k === 'ap') && Math.floor(b.t / 200) % 2 === 0 ? v * 1.3 : v; },
    dmgIn(b) { return Math.floor(b.t / 200) % 2 === 1 ? 0.75 : 1; },
    tick(b, t) { if (b.t % 200) return; const u = alive(b, t)[0]; if (u) say(b, u, Math.floor(b.t / 200) % 2 === 0 ? '♨ 온탕: 공격 +30%' : '🧊 냉탕: 받는 피해 -25%'); }
  });
  add('allin', 'prism', '🃏', '올인', '두 파이터의 최대 체력이 40% 줄고 공격력·주문력이 +60% 늘어납니다. 처치하면 체력 40%를 회복합니다.', 'trade', {
    give(b, t) { team(b, t).forEach(u => scaleHp(u, 0.6)); },
    stat(b, u, k, v) { return k === 'atk' || k === 'ap' ? v * 1.6 : v; },
    kill(b, src) { b.heal(src, src, src.maxHp * 0.4, '올인'); }
  });
  add('meteor', 'prism', '☄', '유성우', '12초마다 체력이 가장 많은 적의 위치에 유성이 떨어집니다. 1.2초 뒤 반경 8 안의 적에게 큰 피해와 넉백.', 'trig', {
    tick(b, t) {
      if (b.t % 240 || !b.t) return; const src = alive(b, t)[0], f = foes(b, t).sort((a, c) => c.hp - a.hp)[0]; if (!src || !f) return;
      const px = f.x, py = f.y; ring(b, px, py, 8, '#fb923c');
      b.later(1.2, () => {
        ring(b, px, py, 8, '#f97316');
        foes(b, t).filter(e => Math.hypot(e.x - px, e.y - py) <= 8).forEach(e => { b.deal(src, e, { type: 'magic', raw: b.raw(src, 110, 0.7, 0.7), aug: 1, via: '유성우' }); b.knock(src, e, 4, { x: px, y: py }); });
      });
    }
  });
  add('timestop', 'prism', '⏸', '시간 정지', '우리 파이터 중 누구든 체력이 40% 아래로 떨어지면 (1회) 적 전원이 2초간 기절합니다.', 'time', {
    tick(b, t, S) {
      if (S.done) return; const a = alive(b, t); if (!a.some(u => fr(u) < 0.4)) return; S.done = 1;
      foes(b, t).forEach(e => b.cc(a[0], e, 'stun', 2)); say(b, a[0], '⏸ 시간 정지');
    }
  });
  add('inherit', 'prism', '📜', '남겨진 유산', '짝이 쓰러지면 살아남은 파이터가 짝의 공격력·주문력의 50%를 영구히 물려받고 체력 30%를 회복하며 궁극기가 완충됩니다.', 'syn', {
    dead(b, t, src, S) {
      const a = alive(b, t.team); if (!a.length) return; const B = S.b || (S.b = { atk: 0, ap: 0 });
      B.atk += b.eff(t, 'atk') * 0.5; B.ap += b.eff(t, 'ap') * 0.5;
      a.forEach(u => { b.heal(u, u, u.maxHp * 0.3, '유산'); b.setUlt(u, 100); say(b, u, '📜 유산 계승'); });
    },
    stat(b, u, k, v, S) { return S.b && k === 'atk' ? v + S.b.atk : S.b && k === 'ap' ? v + S.b.ap : v; }
  });
  add('roulette', 'prism', '🔫', '러시안 룰렛', '기본 공격이 적중할 때마다 1.5% 확률로 적이 즉사하고, 3% 확률로 총알이 되돌아와 내 최대 체력 15%를 잃습니다.', 'rand', {
    hit(b, src, t, res, o) {
      if (!o.basic || !(res.dealt > 0) || !t.alive) return; const r = Math.random();
      if (r < 0.015) { say(b, src, '🔫 탕!'); b.execute(src, t, '러시안 룰렛'); }
      else if (r < 0.045) { const c = Math.min(src.hp - 1, Math.round(src.maxHp * 0.15)); if (c > 0) { src.hp -= c; say(b, src, '🔫 빗나간 총알…', false); } }
    }
  });
  add('mirage', 'prism', '🌫', '신기루 망토', '받는 공격(지속 피해 제외)의 18%를 회피합니다. 회피하면 피해는 1만 들어갑니다.', null, {
    dmgIn(b, src, t, o) { if (o && o.dot) return 1; if (Math.random() < 0.18) { say(b, t, '🌫 회피!'); return 0; } return 1; }
  });

  /* ---------- 프리즘 추가 2 ---------- */
  add('mirrorworld', 'prism', '🪞', '거울 세계', '받은 피해(지속 피해 제외)의 35%를 공격자에게 방어 무시로 되돌려 줍니다.', 'trig', {
    hurt(b, t, src, res, o) { if (res.dealt > 0 && !o.dot && src && src.alive && src !== t) b.deal(t, src, { type: 'true', raw: res.dealt * 0.35, aug: 1, noPassive: 1, noLeech: 1, via: '거울 세계' }); }
  });
  add('bigbang', 'prism', '💥', '빅뱅', '증강을 얻은 지 45초가 되면 두 파이터의 궁극기가 완충되고 모든 쿨다운이 초기화됩니다.', 'time', {
    give(b, t, S) { S.t0 = b.t; },
    tick(b, t, S) {
      if (b.t - S.t0 !== 900) return;
      alive(b, t).forEach(u => { b.setUlt(u, 100); for (const id in u.cds) u.cds[id] = 0; ring(b, u.x, u.y, 10, '#f0abfc'); });
      const u = alive(b, t)[0]; if (u) say(b, u, '💥 빅뱅');
    }
  });
  add('yinyang', 'prism', '☯', '음양', '한 파이터는 받는 피해 -25%, 다른 파이터는 주는 피해 +25%. 10초마다 서로 역할이 바뀝니다.', 'syn', {
    dmgOut(b, src) { const i = team(b, src.team).indexOf(src); return (i + Math.floor(b.t / 200)) % 2 === 1 ? 1.25 : 1; },
    dmgIn(b, src, t) { const i = team(b, t.team).indexOf(t); return (i + Math.floor(b.t / 200)) % 2 === 0 ? 0.75 : 1; },
    tick(b, t) { if (b.t % 200) return; const u = alive(b, t)[0]; if (u) say(b, u, '☯ 역할 교대'); }
  });
  add('firstblood', 'prism', '🩸', '퍼스트 블러드', '이 판의 첫 처치를 우리 팀이 하면 팀 전원이 체력 30%를 회복하고 공격력·주문력이 영구히 +25%. 적이 먼저 처치하면 아무 일도 없습니다.', 'quest', {
    kill(b, src, t, S) {
      if (S.done || b.units.filter(u => !u.struct && !u.alive).length !== 1) return; S.done = 1;
      alive(b, src.team).forEach(u => b.heal(src, u, u.maxHp * 0.3, '퍼스트 블러드')); say(b, src, '🩸 퍼스트 블러드!');
    },
    stat(b, u, k, v, S) { return S.done && (k === 'atk' || k === 'ap') ? v * 1.25 : v; }
  });
  add('ghost', 'prism', '👻', '유령화', '파이터의 체력이 20% 아래로 떨어지면 (파이터별 1회) 3초간 모든 피해를 막고 이동 속도가 +50%.', 'trig', {
    tick(b, t, S) { alive(b, t).forEach(u => { if (fr(u) < 0.2 && once(S, u)) { b.buff(u, 'aug_ghost', 3, { name: '유령화', mul: { spd: 1.5 }, f: { block: true } }); say(b, u, '👻 유령화'); } }); }
  });
  add('tide', 'prism', '🌊', '밀물과 썰물', '짝보다 체력 비율이 높은 파이터는 공격력·주문력 +25%, 낮은 파이터는 받는 피해 -25%. 실시간으로 바뀝니다.', 'syn', {
    stat(b, u, k, v) { if (k !== 'atk' && k !== 'ap') return v; const m = mate(b, u); return m && fr(u) > fr(m) ? v * 1.25 : v; },
    dmgIn(b, src, t) { const m = mate(b, t); return m && fr(t) < fr(m) ? 0.75 : 1; }
  });
  add('rewind', 'prism', '⏪', '되감기', '파이터가 쓰러질 위기에 처하면 (파이터별 1회) 5초 전의 체력으로 되감깁니다 (최소 30%). 1.5초간 무적.', 'time', {
    tick(b, t, S) { if (b.t % 20) return; const h = S.h || (S.h = {}); alive(b, t).forEach(u => { const a = h[u.id] || (h[u.id] = []); a.push(u.hp); if (a.length > 6) a.shift(); }); },
    save(b, t, src, S) {
      if (!once(S, t)) return false; const a = (S.h && S.h[t.id]) || [];
      t.hp = Math.min(t.maxHp, Math.max(Math.round(t.maxHp * 0.3), a.length >= 6 ? Math.round(a[0]) : 0));
      b.buff(t, 'aug_rewind', 1.5, { name: '되감기', f: { invuln: true } }); ring(b, t.x, t.y, 8, '#93c5fd'); return true;
    }
  });
  add('conductor', 'prism', '🎻', '지휘자', '한 파이터가 궁극기를 쓰면 짝의 모든 스킬 쿨다운이 초기화됩니다.', 'syn', {
    ult(b, u) { const m = mate(b, u); if (!m) return; for (const id in m.cds) m.cds[id] = 0; say(b, m, '🎻 지휘'); }
  });
  add('chaos', 'prism', '🌀', '혼돈의 시대', '20초마다 무작위 규칙이 8초간 전장의 모든 파이터(적 포함)에게 적용됩니다: 질주 · 난투 · 철벽 · 느림보 · 쿨다운 초기화.', 'rand', {
    tick(b, t) {
      if (b.t % 400 || !b.t) return; const all = b.units.filter(u => u.team < 2 && !u.struct && u.alive); if (!all.length) return;
      const n = Math.floor(Math.random() * 5), nm = ['질주 시대', '난투 시대', '철벽 시대', '느림보 시대', '쿨다운 시대'][n];
      all.forEach(u => {
        if (n === 0) b.buff(u, 'aug_c0', 8, { name: nm, mul: { spd: 1.4 } });
        else if (n === 1) b.buff(u, 'aug_c1', 8, { name: nm, mul: { atk: 1.3, ap: 1.3 } });
        else if (n === 2) b.shield(u, u, u.maxHp * 0.2, 8, '혼돈');
        else if (n === 3) b.buff(u, 'aug_c3', 8, { name: nm, mul: { spd: 0.7 }, good: false });
        else for (const id in u.cds) u.cds[id] = 0;
      });
      say(b, all[0], '🌀 ' + nm);
    }
  });
  add('bloodoath', 'prism', '📕', '피의 서약', '적을 처치할 때마다 두 파이터의 최대 체력이 8% 늘고 체력 12%를 회복합니다. 대신 받는 피해가 10% 늘어납니다.', 'trade', {
    kill(b, src) { alive(b, src.team).forEach(u => { scaleHp(u, 1.08); b.heal(src, u, u.maxHp * 0.12, '피의 서약'); }); say(b, src, '📕 피의 서약'); },
    dmgIn: () => 1.1
  });
  add('spy', 'prism', '🕵', '산업 스파이', '증강을 얻을 때 공격력이 가장 높은 적 한 명의 공격력·주문력이 20% 깎이고, 우리 파이터 둘은 10% 늘어납니다.', 'trade', {
    give(b, t) {
      const f = foes(b, t).sort((a, c) => (b.eff(c, 'atk') + b.eff(c, 'ap')) - (b.eff(a, 'atk') + b.eff(a, 'ap')))[0];
      if (f) { b.buff(f, 'aug_spy', 600, { good: false, name: '산업 스파이', mul: { atk: 0.8, ap: 0.8 } }); say(b, f, '🕵 스파이 당함', false); }
    },
    stat(b, u, k, v) { return k === 'atk' || k === 'ap' ? v * 1.1 : v; }
  });
  add('lastdance', 'prism', '💃', '라스트 댄스', '체력이 30% 아래인 파이터는 공격 속도 +40%, 이동 속도 +30%, 치명타 확률 +20%.', 'trig', {
    stat(b, u, k, v) { if (fr(u) >= 0.3) return v; return k === 'aspd' ? v * 1.4 : k === 'spd' ? v * 1.3 : k === 'crit' ? v + 0.2 : v; }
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


/* ================================================================== */
/* ▼▼ arena-renderer */
/* ================================================================== */
/* arena.js — 캔버스 경기장 렌더링 / 이펙트 / 틱 루프 / 로그 포맷 */

const Arena = (() => {
  const SC = 6, SPS = 3;               // 유닛 1칸 = 6px, 도트 1칸 = 3px
  let cv, ctx, staticCv = null, battle = null, fx = [], raf = 0, last = 0, acc = 0, speed = 1;
  let running = false, paused = false, fast = false, hooks = {}, names = [], hudT = 0, endT = 0;
  const now = () => performance.now();
  const AR = () => (battle && battle.cfg && battle.cfg.arena) || CONFIG.battle.arena;          // 전투가 가진 맵 크기(2대2 투기장은 줄어든 맵)
  const tcol = t => CONFIG.ui.teamColors[t] || '#fbbf24';      // 2 = 중립(보스)
  const { clamp, lerp } = Util;
  const vsp = () => Math.sqrt(Math.max(1, speed));
  const STK = ['freeze', 'stun', 'burn', 'poison', 'bleed', 'root', 'silence', 'fear', 'blind', 'slow', 'stagger', 'knock', 'ignite', 'venom', 'lacer', 'shock', 'chill', 'frostbite', 'dread', 'radiance', 'gravity', 'jam', 'cracked', 'wet', 'gust', 'brittle'];          // 뒤쪽 12개는 계열(element-fx.js) 상태이상
  const STC = { freeze: '#bae6fd', stun: '#fde047', burn: '#fb923c', poison: '#84cc16', bleed: '#ef4444', root: '#a3e635', silence: '#c084fc', fear: '#e879f9', blind: '#94a3b8', slow: '#38bdf8', stagger: '#fbbf24', knock: '#f87171',
    ignite: '#fb923c', venom: '#84cc16', lacer: '#f43f5e', shock: '#fde047', chill: '#7dd3fc', frostbite: '#93c5fd', dread: '#a78bfa', radiance: '#fef08a', gravity: '#818cf8', gpull: '#818cf8', jam: '#22d3ee', cracked: '#d6a35c', wet: '#38bdf8', gust: '#6ee7b7', brittle: '#bae6fd' };
  function kindOf(s) {
    if (s.stun) return 'stun'; if (s.knock) return 'knock'; if (s.root) return 'root'; if (s.silence) return 'silence'; if (s.fear) return 'fear';
    if (s.stagger) return 'stagger'; if (s.blind) return 'blind'; if (s.bleed) return 'bleed'; if (STC[s.key]) return s.key; if (s.slow) return 'slow'; return null;
  }
  const tcv = document.createElement('canvas'), tcx = tcv.getContext('2d'); tcx.imageSmoothingEnabled = false;
  let slots = [];
  let duelCv = false, cam = null, floorCv = null;      // 2대2 투기장: 카메라 · 바닥 캐시
  let ro = null, relayoutQ = 0;      // 보이는 칸 크기가 바뀌면 캔버스 비율을 다시 맞춤

  function mount(canvas, opts) {
    cv = canvas; const A = CONFIG.battle.arena; duelCv = !!(opts && opts.duel); cam = null; floorCv = null;
    if (ro) { ro.disconnect(); ro = null; }
    PAD = PAD0;
    if (duelCv) { PAD = { l: 0, r: 0, t: 0, b: 0 }; cv.width = opts.w || 1120; cv.height = opts.h || 640; } else layout(true);
    staticCv = null;
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    if (!duelCv && cv.parentElement && typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => { if (!relayoutQ) relayoutQ = requestAnimationFrame(() => { relayoutQ = 0; if (cv && !duelCv && layout(false)) { staticCv = null; floorCv = null; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; } }); }); ro.observe(cv.parentElement); }
    const hit = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / cv.width, r.height / cv.height) || 1, ox = (r.width - cv.width * k) / 2, oy = (r.height - cv.height * k) / 2, mx = (e.clientX - r.left - ox) / k, my = (e.clientY - r.top - oy) / k; return slots.find(q => q.mine && mx >= q.x && mx <= q.x + q.w && my >= q.y && my <= q.y + q.h); };
    cv.onclick = e => { const q = hit(e); if (q && running && hooks.ult) hooks.ult(q.id); };
    cv.onmousemove = e => { const q = hit(e); cv.style.cursor = q && q.rdy ? 'pointer' : ''; };
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function unmount() { if (ro) { ro.disconnect(); ro = null; } if (cv) { cv.onclick = null; cv.onmousemove = null; } slots = []; cancelAnimationFrame(raf); clearTimeout(endT); battle = null; running = false; fx = []; }

  /* 경기 준비(유닛 배치만) → start() 로 시작 */
  function prepare(teams, rule, h, opts) {
    names = teams.map(t => t.name); staticCv = null; floorCv = null; cam = null; hooks = h || {}; fx = []; acc = 0; running = false; paused = false; fast = false;
    battle = new Battle(teams, rule, onEvent, opts);
    if (hooks.hud) hooks.hud(battle);
  }
  function start() {
    if (!battle || running) return;
    running = true; paused = false;
    if (hooks.log && !dbgMode()) hooks.log({ cat: 'sys', html: '<span class="lt">0.0s</span> 경기 시작' });
  }
  const setSpeed = s => { speed = s; };
  const setPaused = p => { paused = p; };
  /* 건너뛰기 시 자동 지시 사용 여부 (한 번 설정하면 브라우저에 저장되어 유지, 기본 사용) */
  const skipCmd = () => { try { return localStorage.getItem('skipAutoCmd') !== '0'; } catch (e) { return true; } };
  const setSkipCmd = v => { try { localStorage.setItem('skipAutoCmd', v ? '1' : '0'); } catch (e) { /* 저장 불가 환경은 무시 */ } };
  function skip() {
    if (!battle || !running) return;
    battle.manual = [false, false];      // 건너뛰기 시 궁극기는 자동 사용
    if (skipCmd()) battle.autoCmd = battle.autoCmd.map(c => c || 'normal');      // 지휘도 자동으로 맡김 (설정이 '사용'일 때만)
    fast = true; let n = 0;
    while (!battle.over && n++ < 20000) battle.tick();
    fast = false;
  }

  /* ---------- 로그 포맷 ---------- */
  const nm = u => `<b style="color:${tcol(u.team)}">${u.ch.name}</b>`;
  const DT = { phys: '물리', magic: '마법', true: '고정' };
  const dbgMode = () => { const D = CONFIG.point && CONFIG.point.debug; return !!(D && D.on && battle && battle.pt); };      // 점령전 디버그 로그 모드: 기존 전투 로그 대신 AI 판단 로그만 표시
  function fmt(ev) {
    if (ev.type === 'dbg') return dbgMode() ? { cat: ev.cat, html: ev.html } : null;
    if (dbgMode() && !(CONFIG.point.debug.keepPoint && ev.type === 'point')) return null;
        const KEEP = {
      attack: e => e.kill,                                          // 킬(마지막 타격)만
      boss: e => !['warn', 'spawn', 'gone'].includes(e.phase),      // 보스 처치만 (출현 예고·등장·퇴장은 제외)
      mob: () => true,                                              // 몬스터 처치(코어 드랍)
      deposit: () => true,                                          // 점수 제출
      point: () => true                                             // 점령전 상황(개방·점령·연장·전멸·승리)
    };
    if (!KEEP[ev.type] || !KEEP[ev.type](ev)) return null;
    const sec = `<span class="lt">${(ev.t * CONFIG.battle.tickMs / 1000).toFixed(1)}s</span> `;
    const via = ev.via ? ` <i class="via">${ev.via}</i>` : '';
    if (ev.type === 'attack') {
      if (ev.immune) return { cat: 'buff', html: `${sec}${nm(ev.dst)} <i class="adv">무적</i>${via}` };
      if (ev.blocked) return { cat: 'buff', html: `${sec}${nm(ev.dst)} <i class="adv">막아냄</i>${via}` };
      const tags = (ev.crit ? ' <i class="crit">치명타</i>' : '') + (ev.splash ? ' <i class="spl">광역</i>' : '') + (ev.path ? ' <i class="spl">관통</i>' : '')
        + (ev.execute ? ' <i class="crit">처형</i>' : '') + (ev.kill ? ' <i class="ko">쓰러짐</i>' : '');
      const dmg = ev.dmg > 0 ? `<em>-${ev.dmg}</em> <small>${DT[ev.dtype] || ''}</small>` : '<em class="hl">보호막 흡수</em>';
      return { cat: ev.kill ? 'ko' : ev.crit ? 'crit' : ev.via ? 'skill' : 'atk', html: `${sec}${nm(ev.src)} → ${nm(ev.dst)}${via} ${dmg}${tags}` };
    }
    if (ev.type === 'heal') return { cat: 'heal', html: `${sec}${nm(ev.src)} ${ev.drain ? '흡혈' : '치유'}${via} <em class="hl">+${ev.amt}</em>${ev.drain || ev.src === ev.dst ? '' : ' → ' + nm(ev.dst)}${ev.reduced ? ' <i class="dis">감소</i>' : ''}` };
    if (ev.type === 'skill') return { cat: 'skill', html: `${sec}${nm(ev.src)} <i class="sk-${ev.slot}">${ev.slot === 'ult' ? '궁극기' : '스킬'}</i> <b>${ev.name}</b> 발동` };
    if (ev.type === 'order') return { cat: 'sys', html: `${sec}<b style="color:${tcol(ev.team)}">${names[ev.team]}</b> 지시 <i class="crit">${ev.name}</i>${ev.unit ? ' → ' + nm(ev.unit) : ''}` };
    if (ev.type === 'ace') return { cat: 'sys', html: `${sec}<b style="color:${tcol(ev.team)}">${names[ev.team]}</b> 상대 전멸!` };
    if (ev.type === 'sudden') return { cat: 'sys', html: `${sec}<b>서든데스</b> — 전원 풀피로 중앙에서 맞붙습니다. 먼저 전멸하는 팀이 패배합니다! <i class="crit">SUDDEN DEATH</i>` };
    if (ev.type === 'boss') {
      if (ev.phase === 'warn') return { cat: 'sys', html: `${sec}<b>${CONFIG.bossDefs[ev.plan.def].name}</b> 출현 예고 — ${ev.plan.warn}초 뒤 중앙 구덩이에 나타납니다! (처치 시 코어 ${CONFIG.battle.map.core.boss[ev.plan.kind === 'late' ? 'late' : 'first']}개 드랍 + 팀 버프)` };
      if (ev.phase === 'spawn') return { cat: 'sys', html: `${sec}<b>${ev.unit.ch.name}</b> 등장! 막타를 치는 팀이 <i class="crit">코어 ${CONFIG.battle.map.core.boss[ev.unit.bossDef.kind === 'late' ? 'late' : 'first']}개</i>와 팀 버프를 얻습니다` };
      if (ev.phase === 'gone') return { cat: 'sys', html: `${sec}<b>${ev.unit.ch.name}</b> 퇴장 — 서든데스에서는 보스가 없습니다` };
      return { cat: 'sys', html: `${sec}<b style="color:${tcol(ev.team)}">${names[ev.team]}</b> <b>${ev.unit.ch.name}</b> 처치! <i class="crit">${ev.n}개 코어 드랍, 버프 발동</i>${ev.next ? ` · ${ev.next}초 뒤 다음 보스` : ''}` };
    }
    if (ev.type === 'mob') return { cat: 'sys', html: `${sec}${ev.team >= 0 ? `<b style="color:${tcol(ev.team)}">${names[ev.team]}</b> ` : ''}<b>${ev.unit.f.name}</b> 처치 <i class="crit">코어 ${ev.n}개 드랍</i>` };
    if (ev.type === 'deposit') return { cat: 'sys', html: `${sec}${nm(ev.unit)} <i class="crit">${ev.pts}점 제출</i>` };
    if (ev.type === 'point') { const T = ev.team != null ? `<b style="color:${tcol(ev.team)}">${names[ev.team]}</b> ` : ''; const m = { open: '점령 지점 <i class="crit">개방</i>', capture: T + (ev.first ? '첫 <i class="crit">점령</i>' : '<i class="crit">점령</i> 성공'), ot: T + '통제율 100% — <i class="crit">연장전</i>', wipe: T + '전멸', win: T + '<i class="crit">승리</i>' }; return m[ev.phase] ? { cat: 'sys', html: sec + m[ev.phase] } : null; }
    if (ev.type === 'drop') return { cat: 'sys', html: `${sec}${nm(ev.unit)} 코어 ${ev.n}개 드랍` };
    if (ev.type === 'respawn') return { cat: 'sys', html: `${sec}${nm(ev.unit)} 재출격` };
    if (ev.type === 'status') return { cat: 'buff', html: `${sec}${nm(ev.dst)} <i class="${ev.good ? 'adv' : 'dis'}">${ev.name}</i>` };
    return null;
  }

  /* ---------- 이벤트 → 로그 + 연출 ---------- */
  const DCOL = { phys: '#ffffff', magic: '#d8b4fe', true: '#fde047' };
  function onEvent(ev) {
    if (ev.type === 'augPick') { if (hooks.aug) hooks.aug(battle); return; }          // 증강 선택(2대2): 전투 정지 후 선택창
    if (ev.type === 'end') return;
    const line = fmt(ev); if (line && hooks.log) hooks.log(line);
    if (ev.type === 'dbg') return;
    const t = now();
    const prj = ev.type === 'attack' && ev.proj && ev.proj !== 'melee' && ev.proj !== 'none' && !ev.immune && !ev.blocked && ev.src && ev.dst;
    const pd = prj ? (ev.proj === 'xbow' ? clamp(Math.hypot(ev.dst.x - ev.src.x, ev.dst.y - ev.src.y) * SC / 3, 60, 150) : clamp(Math.hypot(ev.dst.x - ev.src.x, ev.dst.y - ev.src.y) * SC / 0.7, 300, 720)) / vsp() : 0, dly = fast ? 0 : pd;
    if (ev.type === 'attack') {
      ev.src.fxAtk = t;
      if (ev.hit && ev.dmg > 0) { ev.dst.fxHit = t + dly; }
      if (ev.kill) ev.dst.fxDead = fast ? -1e9 : t + dly;
    }
    if (fast) return;
    if (ev.type === 'sudden') { Sound.play('ult'); fx.push({ k: 'aoe', t0: t, dur: 1400, x: AR().w / 2 * SC, y: AR().h / 2 * SC, r: 34 * SC, color: '#f43f5e' }); return; }
    if (ev.type === 'boss') {
      if (ev.phase === 'spawn') { Sound.play('ult'); fx.push({ k: 'aoe', t0: t, dur: 1200, x: ev.unit.x * SC, y: ev.unit.y * SC, r: 12 * SC, color: ev.unit.f.color }); }
      else if (ev.phase === 'gone') return;
      else if (ev.phase === 'down') { Sound.play('coin'); fx.push({ k: 'aoe', t0: t, dur: 1200, x: ev.unit.x * SC, y: ev.unit.y * SC, r: 14 * SC, color: tcol(ev.team) }); fx.push({ k: 'shard', t0: t, dur: 1400, n: 36, d: 110, s: 4, x: ev.unit.x * SC, y: ev.unit.y * SC - 20, color: '#fde047' }); fx.push({ k: 'shard', t0: t, dur: 1100, n: 24, d: 70, s: 3, x: ev.unit.x * SC, y: ev.unit.y * SC - 20, color: tcol(ev.team) }); fx.push({ k: 'wave', t0: t, dur: 1400, x: ev.unit.x * SC, y: ev.unit.y * SC, r: 30 * SC, color: tcol(ev.team) }); }
      return;
    }
    if (ev.type === 'point') { if (ev.phase === 'capture') Sound.play('coin'); else if (ev.phase === 'ot' || ev.phase === 'win') Sound.play('ult'); return; }
    if (ev.type === 'dodge') { Sound.play('miss'); fx.push({ k: 'num', t0: t, dur: 900, x: px(ev.src), y: py(ev.src) - 34, text: '회피', color: '#7dd3fc', size: 13 }); return; }
    if (ev.type === 'goalBreak') { Sound.play('ult'); fx.push({ k: 'aoe', t0: t, dur: 1500, x: ev.zone.x * SC, y: ev.zone.y * SC, r: ev.zone.r * SC * 1.8, color: '#f43f5e' }); fx.push({ k: 'num', t0: t, dur: 1800, x: ev.zone.x * SC, y: ev.zone.y * SC - 30, text: '제출 지점 파괴!', color: '#fda4af', size: 18 }); return; }
    if (ev.type === 'deposit') { Sound.play('coin'); fx.push({ k: 'wave', t0: t, dur: 1100, x: ev.x * SC, y: ev.y * SC, r: ev.zone.r * SC, color: tcol(ev.team) }); fx.push({ k: 'num', t0: t, dur: 1300, x: ev.x * SC, y: ev.y * SC - 24, text: '+' + ev.pts, color: tcol(ev.team), size: 22 }); return; }
    if (ev.type === 'drop') { fx.push({ k: 'shard', t0: t, dur: 800, n: 8 + ev.n * 2, d: 34, s: 3, x: ev.x * SC, y: ev.y * SC - 14, color: '#fde047' }); return; }
    if (ev.type === 'ace' || ev.type === 'pod' || ev.type === 'respawn' || ev.type === 'struct' || ev.type === 'pick') return;
    Sound.fromEvent({ ...ev, ev: 0, miss: false });
    const px = u => lerp(u.px, u.x, 1) * SC, py = u => u.y * SC - 30;
    if (ev.type === 'skill') {
      fx.push({ k: 'num', t0: t, dur: 1300, x: px(ev.src), y: py(ev.src) - 40, text: ev.name, color: ev.color, size: ev.slot === 'ult' ? 19 : 15 });
      fx.push({ k: 'ring', t0: t, dur: ev.slot === 'ult' ? 1000 : 650, x: px(ev.src), y: ev.src.y * SC, color: ev.color, big: ev.slot === 'ult' });
      if (ev.tgt && ev.tgt !== ev.src) fx.push({ k: 'lock', t0: t, dur: ev.slot === 'ult' ? 1300 : 950, a: ev.src, b: ev.tgt, color: ev.color || '#fff' });
      return;
    }
    if (ev.type === 'move') {
      const d = Math.hypot(ev.x2 - ev.x1, ev.y2 - ev.y1) * SC; if (d < 4) return;
      ev.src.vis = { x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, t0: t, dur: clamp(d / 0.8, 260, 520) / vsp(), kind: ev.kind || 'slide' };
      fx.push({ k: 'dash', t0: t, dur: 900, x1: ev.x1 * SC, y1: ev.y1 * SC - 20, x2: ev.x2 * SC, y2: ev.y2 * SC - 20, color: ev.color, kind: ev.kind || 'slide' }); return;
    }
    if (ev.type === 'aoe') { fx.push({ k: 'aoe', t0: t, dur: 1000, x: ev.x * SC, y: ev.y * SC, r: ev.radius * SC, color: ev.color }); return; }
    if (ev.type === 'beam') { fx.push({ k: 'beam', t0: t, dur: 800, x1: ev.x1 * SC, y1: ev.y1 * SC - 14, x2: ev.x2 * SC, y2: ev.y2 * SC - 14, color: ev.color, w: ev.w ? 2 * (ev.w + 1.2) * SC : 18 }); return; }
    if (ev.type === 'cone') { fx.push({ k: 'cone', t0: t, dur: 900, x: ev.x * SC, y: ev.y * SC - 14, dir: ev.dir, r: ev.range * SC, half: ev.half, color: ev.color }); return; }
    if (ev.type === 'elfx') { const kd = ev.kind, big = !!ev.big, d = { arc: 450, gust: 600, steam: 1100, warp: 800, void: 800, gash: 500, impact: 450 }[kd] || 700; fx.push({ k: 'el', kind: kd, t0: t, dur: big ? d + 250 : d, x: ev.x * SC, y: ev.y * SC - 14, x2: (ev.x2 == null ? ev.x : ev.x2) * SC, y2: (ev.y2 == null ? ev.y : ev.y2) * SC - 14, color: ev.color, n: ev.n || 6, big }); return; }
    if (ev.type === 'bolt') { fx.push({ k: 'bolt', t0: t, dur: 600, x: ev.x * SC, y: ev.y * SC }); return; }
    if (ev.type === 'star') { fx.push({ k: 'star', t0: t, dur: 900, x: ev.x * SC, y: ev.y * SC }); return; }
    if (ev.type === 'status') { fx.push({ k: 'num', t0: t, dur: 1100, x: px(ev.dst), y: py(ev.dst) - 6, text: ev.name, color: ev.good ? '#86efac' : '#fda4af', size: 12 }); return; }
    if (ev.type === 'attack') {
      if (ev.immune || ev.blocked) { fx.push({ k: 'num', t0: t, dur: 700, x: px(ev.dst), y: py(ev.dst), text: ev.immune ? '무적' : '막음', color: '#7dd3fc', size: 13 }); return; }
      const ec = ev.dtype === 'magic' ? '#c084fc' : ev.dtype === 'true' ? '#fde047' : (ev.src.f.color || '#fff'), ht = t + dly;
      if (prj) fx.push({ k: 'proj', t0: t, dur: pd, x1: px(ev.src), y1: py(ev.src), x2: px(ev.dst), y2: py(ev.dst), color: ec, kind: ev.proj });
      if (ev.via) fx.push({ k: 'mark', t0: ht, dur: 700, b: ev.dst, color: ec });
      if (ev.dmg > 0) {
        fx.push({ k: 'burst', t0: ht, dur: 380, x: px(ev.dst), y: py(ev.dst), color: ec, big: ev.crit || ev.execute });
        fx.push({ k: 'num', t0: ht, dur: 900, x: px(ev.dst) + (Math.random() * 14 - 7), y: py(ev.dst) - 14, text: String(ev.dmg), color: ev.crit ? '#ffd166' : DCOL[ev.dtype] || '#fff', size: ev.crit || ev.execute ? 22 : ev.basic ? 13 : 16 });
      } else fx.push({ k: 'num', t0: ht, dur: 700, x: px(ev.dst), y: py(ev.dst), text: '흡수', color: '#7dd3fc', size: 12 });
    } else if (ev.type === 'heal') {
      fx.push({ k: 'ring', t0: t, dur: 600, x: px(ev.dst), y: ev.dst.y * SC, color: '#34d399' });
      fx.push({ k: 'num', t0: t, dur: 900, x: px(ev.dst), y: py(ev.dst) - 14, text: '+' + ev.amt, color: '#4ade80', size: 15 });
    }
  }

  /* ---------- 렌더 ---------- */
  /* ---------- 사이버펑크 옥상 시가지 ----------
     정적인 부분(바닥·도로·보스 플랫폼·진영 패드·외곽 도시)은 한 번만 그려 캐시하고,
     제출 지점·코어·회복팩·보스 예고처럼 상태가 있는 것만 매 프레임 그립니다. */
  const PAD0 = { l: 72, r: 72, t: 30, b: 66 };
  let PAD = PAD0;      // 경기장(맵) 둘레 여백(px) — layout() 이 화면 비율에 맞춰 정함: 가로 화면은 좌우, 세로 화면은 위아래가 넓어지고 그 자리에 선수 카드가 놓임
  /* 맵 크기(CONFIG.battle.arena)는 그대로 두고, 캔버스(보이는 화면)만 직사각형으로: 웹은 가로로 길게, 모바일은 세로로 길게.
     top = 점수판(HUD) 자리 · side/bottom = 최소 여백 · minAr/maxAr = 너무 길어지는 것 방지(그 밖은 위아래·좌우가 남음) */
  const STAGE = { top: 96, side: 28, bottom: 28, minAr: 0.62, maxAr: 2.1 };
  function layout(force) {
    const A = CONFIG.battle.arena, fw = A.w * SC, fh = A.h * SC, p = cv.parentElement;
    const cw = p ? p.clientWidth : 0, ch = p ? p.clientHeight : 0;
    let ar = cw > 40 && ch > 40 ? cw / ch : 1.6;
    ar = clamp(ar, STAGE.minAr, STAGE.maxAr);
    if (ar >= 0.8 && ar < 1) ar = 0.8; else if (ar >= 1 && ar < 1.3) ar = 1.3;      // 정사각형에 가까우면 카드 자리가 없으므로 살짝 길게
    const baseW = fw + STAGE.side * 2, baseH = fh + STAGE.top + STAGE.bottom;
    let W, H; if (ar >= baseW / baseH) { H = baseH; W = Math.round(H * ar); } else { W = baseW; H = Math.round(W / ar); }
    const ex = W - fw, ey = H - baseH, l = Math.floor(ex / 2), t = STAGE.top + Math.floor(ey / 2);
    const np = { l, r: ex - l, t, b: H - fh - t };
    const same = !force && cv.width === W && cv.height === H && np.l === PAD.l && np.t === PAD.t;
    PAD = np; if (same) return false;
    cv.width = W; cv.height = H; return true;
  }
  const NEON = ['#22d3ee', '#f472b6', '#a3e635', '#fbbf24', '#c084fc'];
  const COOL = ['#22d3ee', '#38bdf8', '#818cf8', '#2dd4bf'], WARM = ['#f472b6', '#fb7185', '#fbbf24', '#f97316'];
  const HASH = (a, b) => { let h = (Math.floor(a * 7) * 374761393 + Math.floor(b * 7) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const spawnC = t => { const sp = CONFIG.battle.map.spawns[t], ps = sp.pts || sp.ys.map(y => [sp.x, y]); return [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length]; };
  const coreC = () => { const z = (CONFIG.battle.map.zones || []).find(q => q.hub) || { x: CONFIG.battle.arena.w / 2, y: CONFIG.battle.arena.h / 2 }; return { x: z.x, y: z.y }; };      // 중앙 보스 구덩이 위치
  const sideT = (x, y) => { const a = spawnC(0), b = spawnC(1), dx = b[0] - a[0], dy = b[1] - a[1]; return Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); };      // 0 = 팀0 진영, 1 = 팀1 진영
  function hexPath(x, y, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62); } ctx.closePath(); }
  function hexReg(x, y, r, rot) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + (rot || 0); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function chip(x, y, a, b, col) {      // 홀로그램 명패
    ctx.save(); ctx.font = '800 14px Orbitron, "Noto Sans KR", sans-serif'; const w1 = ctx.measureText(a).width;
    ctx.font = '700 11px "Noto Sans KR", sans-serif'; const w2 = b ? ctx.measureText(b).width : 0, w = Math.max(w1, w2) + 30, h = b ? 40 : 26;
    rrect(x - w / 2, y, w, h, 4); ctx.fillStyle = 'rgba(6,10,28,.82)'; ctx.fill(); ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = '800 14px Orbitron, "Noto Sans KR", sans-serif'; ctx.fillText(a, x, y + (b ? 13 : h / 2 + 1));
    if (b) { ctx.fillStyle = col; ctx.font = '700 11px "Noto Sans KR", sans-serif'; ctx.fillText(b, x, y + 29); }
    ctx.restore();
  }

  /* ----- 외곽 도시 (캔버스 테두리 영역) ----- */
  function tower(x, y, w, h, seed, pal) {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#121a42'); g.addColorStop(1, '#070a1e'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const nc = pal[Math.floor(HASH(seed, 3) * pal.length)];
    ctx.fillStyle = nc + 'cc'; ctx.fillRect(x, y, w, 2); ctx.fillStyle = nc + '55'; ctx.fillRect(x, y, 2, h);
    for (let wy = y + 8; wy < y + h - 8; wy += 11) for (let wx = x + 6; wx < x + w - 8; wx += 10) {
      const q = HASH(wx + seed, wy);
      ctx.fillStyle = q > 0.5 ? (q > 0.82 ? pal[1] + 'cc' : q > 0.68 ? pal[0] + 'cc' : '#fcd34dbb') : '#0f1538'; ctx.fillRect(wx, wy, 5, 6);
    }
    if (HASH(seed, 9) > 0.55 && w > 26) { ctx.save(); ctx.shadowColor = nc; ctx.shadowBlur = 8; ctx.fillStyle = nc; ctx.fillRect(x + 6 + HASH(seed, 5) * (w - 20), y + 14 + HASH(seed, 6) * h * 0.3, 4, 26 + HASH(seed, 7) * 30); ctx.restore(); }
  }
  function drawCity() {
    const A = CONFIG.battle.arena, w = cv.width, h = cv.height, fx = PAD.l, fy = PAD.t, fw = A.w * SC, fh = A.h * SC, by = fy + fh;
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#040614'); sky.addColorStop(1, '#0d0a26'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    [[0.08, 0.3, '#22d3ee'], [0.92, 0.7, '#ec4899']].forEach(([a, b, c]) => { const rg = ctx.createRadialGradient(w * a, h * b, 0, w * a, h * b, w * 0.3); rg.addColorStop(0, c + '26'); rg.addColorStop(1, 'transparent'); ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h); });
    for (let x = -10, i = 0; x < w; i++) { const bw = 22 + HASH(i, 11) * 34, bh = 10 + HASH(i, 12) * 18; tower(x, fy - bh, bw, bh + 6, i + 100, HASH(i, 1) < 0.5 ? COOL : WARM); x += bw + 3; }      // 위쪽 먼 스카이라인
    [[0, fx, COOL, 1], [fx + fw, w, WARM, 2]].forEach(([x0, x1, pal, sd]) => {      // 좌(파랑 계열)·우(붉은 계열) 도시 열
      for (let y = -30, i = 0; y < h; i++) { const bh = 80 + HASH(i, sd * 7) * 120, bw = (x1 - x0) * (0.62 + HASH(sd, i) * 0.38); tower(x0 + (x1 - x0 - bw) * HASH(i, 3 + sd), y, bw, bh - 4, i * 3 + sd, pal); y += bh; }
    });
    for (let x = 0, i = 0; x < w; i++) { const bw = 40 + HASH(i, 21) * 60, bh = 24 + HASH(i, 22) * 14, top = by + 34 + (38 - bh); tower(x, top, bw, h - top + 2, i + 300, HASH(i, 2) < 0.5 ? COOL : WARM); x += bw + 4; }      // 앞쪽 건물
    ctx.fillStyle = '#080c1e'; ctx.fillRect(fx - 10, fy, 10, fh + 34); ctx.fillRect(fx + fw, fy, 10, fh + 34);      // 옥상 슬래브 측면
    const sf = ctx.createLinearGradient(0, by, 0, by + 34); sf.addColorStop(0, '#28365f'); sf.addColorStop(0.25, '#16203f'); sf.addColorStop(1, '#080c1c'); ctx.fillStyle = sf; ctx.fillRect(fx - 10, by, fw + 20, 34);      // 슬래브 정면
    ctx.fillStyle = 'rgba(125,211,252,.35)'; ctx.fillRect(fx - 10, by, fw + 20, 2);
    for (let x = fx + 60; x < fx + fw; x += 90) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, by + 2, 2, 32); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(x + 2, by + 2, 1, 32); }
    const nf = ctx.createLinearGradient(fx, 0, fx + fw, 0); nf.addColorStop(0, tcol(0)); nf.addColorStop(0.5, '#a78bfa'); nf.addColorStop(1, tcol(1));
    ctx.save(); ctx.shadowColor = '#a78bfa'; ctx.shadowBlur = 10; ctx.fillStyle = nf; ctx.globalAlpha = 0.85; ctx.fillRect(fx - 10, by + 24, fw + 20, 3); ctx.restore();
  }

  /* ----- 바닥 ----- */
  function drawFloor() {
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, T = 15 * SC, M = CONFIG.battle.map;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1b2846'); g.addColorStop(0.5, '#141e38'); g.addColorStop(1, '#101a34'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let x = 0, i = 0; x < W; x += T, i++) for (let y = 0, j = 0; y < H; y += T, j++) {      // 바닥 판(15유닛) + 볼트
      ctx.fillStyle = `rgba(255,255,255,${0.012 + HASH(i * 3 + 1, j * 5 + 2) * 0.03})`; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
      ctx.fillStyle = 'rgba(150,180,230,.22)'; [[x + 5, y + 5], [x + T - 6, y + 5], [x + 5, y + T - 6], [x + T - 6, y + T - 6]].forEach(p => ctx.fillRect(p[0], p[1], 2, 2));
    }
    ctx.strokeStyle = 'rgba(2,6,18,.8)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W; x += T) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 0; y <= H; y += T) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    [0, 1].forEach(t => { const c = spawnC(t), rg = ctx.createRadialGradient(c[0] * SC, c[1] * SC, 0, c[0] * SC, c[1] * SC, 50 * SC); rg.addColorStop(0, tcol(t) + '30'); rg.addColorStop(1, 'transparent'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); });
    const l = coreC(); if (l) { const rg = ctx.createRadialGradient(l.x * SC, l.y * SC, 0, l.x * SC, l.y * SC, 38 * SC); rg.addColorStop(0, '#f59e0b30'); rg.addColorStop(1, 'transparent'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72); vg.addColorStop(0, 'transparent'); vg.addColorStop(1, 'rgba(0,0,8,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  function drawRim() {      // 옥상 난간 + 네온 테두리 (모든 정적 요소 위)
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC;
    ctx.fillStyle = '#060a18'; ctx.fillRect(0, 0, W, 9); ctx.fillRect(0, H - 9, W, 9); ctx.fillRect(0, 0, 9, H); ctx.fillRect(W - 9, 0, 9, H);
    const eg = ctx.createLinearGradient(0, 0, W, H); eg.addColorStop(0, tcol(0)); eg.addColorStop(0.5, '#a78bfa'); eg.addColorStop(1, tcol(1));
    ctx.save(); ctx.strokeStyle = eg; ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 10; ctx.strokeRect(9.5, 9.5, W - 19, H - 19); ctx.restore();
  }
  /* ----- 로우폴리 원형 맵: 삼각형 면으로 나눈 바닥 · 육각 패드 · 각진 테두리 (원형 맵 전용) ----- */
  const rgbOf = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return [120, 140, 180]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, l) => `rgb(${Math.round(Math.min(255, c[0] * l))},${Math.round(Math.min(255, c[1] * l))},${Math.round(Math.min(255, c[2] * l))})`;
  const poly = (cx, cy, r, n, rot) => { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); };
  function drawPolyBg() {      // 배경: 어두운 그라데이션 + 큰 삼각 면 몇 장
    const w = cv.width, h = cv.height, g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#060a1c'); g.addColorStop(1, '#0d0a24'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = HASH(i, 11) * w, y = HASH(i, 13) * h, s = 80 + HASH(i, 17) * 180, a = HASH(i, 19) * 6.28; ctx.fillStyle = `rgba(120,140,255,${0.015 + HASH(i, 23) * 0.03})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.lineTo(x + Math.cos(a + 1.9) * s, y + Math.sin(a + 1.9) * s); ctx.closePath(); ctx.fill(); }
  }
  function drawPolyFloor(oly) {
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, cx = W / 2, cy = H / 2, R = (Math.min(A.w, A.h) / 2 - 1) * SC;
    const rings = Math.round(R / (15 * SC)), seg = Math.max(30, Math.round(R / (3.4 * SC) / 2) * 2), V = [];
    const inner = oly ? [26, 58, 78] : [22, 40, 70], outer = oly ? [16, 36, 62] : [15, 26, 52], warm = oly ? [90, 76, 40] : [64, 44, 92], c0 = rgbOf(tcol(0)), c1 = rgbOf(tcol(1));
    for (let k = 0; k <= rings; k++) { const row = []; for (let j = 0; j <= seg; j++) { const jj = j % seg, a = (jj + (k % 2) * 0.5) / seg * Math.PI * 2, r = k === 0 ? 0 : k === rings ? R : R * (k + (HASH(k * 91 + jj, 3) - 0.5) * 0.46) / rings, aj = (HASH(k * 57 + jj, 5) - 0.5) * 0.5 / seg * Math.PI * 2; row.push([cx + Math.cos(a + aj) * r, cy + Math.sin(a + aj) * r]); } V.push(row); }
    const tri = (p, q, s, key) => {
      const mx = (p[0] + q[0] + s[0]) / 3, my = (p[1] + q[1] + s[1]) / 3, t = Math.min(1, Math.hypot(mx - cx, my - cy) / R), side = (mx - cx) / R;
      let c = mixC(inner, outer, t); c = mixC(c, warm, Math.max(0, 0.32 - t) * 1.6); c = mixC(c, side < 0 ? c0 : c1, Math.abs(side) * 0.16 * (0.4 + t));
      ctx.fillStyle = css(c, 0.86 + 0.28 * HASH(key, 29)); ctx.strokeStyle = 'rgba(160,190,255,.07)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(s[0], s[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    for (let k = 0; k < rings; k++) for (let j = 0; j < seg; j++) { const a = V[k][j], b = V[k][j + 1], c = V[k + 1][j + 1], d = V[k + 1][j], key = k * 997 + j; if (k) tri(a, b, c, key); tri(a, c, d, key + 5000); }
    ctx.save(); ctx.strokeStyle = 'rgba(180,200,255,.16)'; ctx.lineWidth = 2; [0.84, 0.42].forEach(f => { poly(cx, cy, R * f, 48, 0); ctx.stroke(); }); ctx.restore();      // 은은한 기준 링
    [[0, 0.80], [1, 0.80]].forEach(([t, f]) => { const x = cx + (t ? 1 : -1) * R * f, g = ctx.createRadialGradient(x, cy, 0, x, cy, R * 0.34); g.addColorStop(0, tcol(t) + '44'); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });      // 진영 조명
    const v = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R * 1.05); v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(0,0,14,.45)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function drawPolyFloorRect(oly) {      // 직사각형 맵 바닥: 원형 맵과 같은 삼각 메쉬를 격자로 깔고, 길(레인)을 은은하게 표시
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, cx = W / 2, cy = H / 2, cell = 15 * SC, cols = Math.max(4, Math.round(W / cell)), rows = Math.max(3, Math.round(H / cell)), V = [];
    const inner = oly ? [26, 58, 78] : [22, 40, 70], outer = oly ? [16, 36, 62] : [15, 26, 52], warm = oly ? [90, 76, 40] : [64, 44, 92], c0 = rgbOf(tcol(0)), c1 = rgbOf(tcol(1));
    for (let k = 0; k <= rows; k++) { const row = []; for (let j = 0; j <= cols; j++) { let x = W * j / cols, y = H * k / rows; if (j > 0 && j < cols) x += (HASH(k * 91 + j, 3) - 0.5) * 0.46 * cell; if (k > 0 && k < rows) y += (HASH(k * 57 + j, 5) - 0.5) * 0.46 * cell; row.push([x, y]); } V.push(row); }
    const tri = (p, q, s, key) => {
      const mx = (p[0] + q[0] + s[0]) / 3, my = (p[1] + q[1] + s[1]) / 3, t = Math.min(1, Math.hypot((mx - cx) / cx, (my - cy) / cy)), side = (mx - cx) / cx;
      let c = mixC(inner, outer, t); c = mixC(c, warm, Math.max(0, 0.32 - t) * 1.6); c = mixC(c, side < 0 ? c0 : c1, Math.abs(side) * 0.16 * (0.4 + t));
      ctx.fillStyle = css(c, 0.86 + 0.28 * HASH(key, 29)); ctx.strokeStyle = 'rgba(160,190,255,.07)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(s[0], s[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    for (let k = 0; k < rows; k++) for (let j = 0; j < cols; j++) { const a = V[k][j], b = V[k][j + 1], c = V[k + 1][j + 1], d = V[k + 1][j], key = k * 997 + j; if ((j + k) % 2) { tri(a, b, d, key); tri(b, c, d, key + 5000); } else { tri(a, b, c, key); tri(a, c, d, key + 5000); } }
    const M = CONFIG.battle.map;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';      // 길(레인): 넓고 어두운 띠 + 중앙 점선
    (M.lanes || []).forEach(l => { ctx.beginPath(); l.pts.forEach((q, i) => (i ? ctx.lineTo(q[0] * SC, q[1] * SC) : ctx.moveTo(q[0] * SC, q[1] * SC))); ctx.strokeStyle = 'rgba(8,12,34,.34)'; ctx.lineWidth = (l.w || 6) * SC * 1.5; ctx.stroke(); ctx.strokeStyle = 'rgba(150,180,255,.20)'; ctx.lineWidth = 2; ctx.setLineDash([16, 14]); ctx.stroke(); ctx.setLineDash([]); });
    ctx.restore();
    [[0, 0.16], [1, 0.84]].forEach(([t, f]) => { const x = W * f, g = ctx.createRadialGradient(x, cy, 0, x, cy, H * 0.55); g.addColorStop(0, tcol(t) + '44'); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });      // 진영 조명
    const v = ctx.createRadialGradient(cx, cy, H * 0.45, cx, cy, W * 0.62); v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(0,0,14,.45)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  function drawRectRim() {      // 직사각형 맵 테두리: 어두운 난간 + 진영 색으로 변하는 네온 면
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, m = 9, step = 4 * SC;
    ctx.save(); ctx.strokeStyle = '#050816'; ctx.lineWidth = 24; ctx.strokeRect(0, 0, W, H);
    const seg2 = (xa, ya, xb, yb, i) => { const t = ((xa + xb) / 2) / W, c = mixC(rgbOf(tcol(0)), rgbOf(tcol(1)), t); ctx.strokeStyle = css(c, i % 2 ? 1.05 : 0.7); ctx.lineWidth = 3; ctx.shadowColor = css(c, 1); ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke(); };
    let i = 0; for (let x = m; x < W - m; x += step) { seg2(x, m, Math.min(W - m, x + step), m, i); seg2(x, H - m, Math.min(W - m, x + step), H - m, i); i++; }
    for (let y = m; y < H - m; y += step) { seg2(m, y, m, Math.min(H - m, y + step), i); seg2(W - m, y, W - m, Math.min(H - m, y + step), i); i++; }
    ctx.restore();
  }
  /* ----- 몬스터 자리: 처치하면 코어를 떨구는 곳 (작은 몬스터 = 초록 · 중립 몬스터 = 청록) ----- */
  function drawCamps() {
    (CONFIG.battle.map.camps || []).forEach(c => {
      const d = CONFIG.mobDefs[c.def], x = c.x * SC, y = c.y * SC, R = (c.def === 'neutral' ? 9 : c.def === 'mid' ? 7.5 : 6) * SC, k = rgbOf(d.color);
      ctx.save(); ctx.shadowColor = d.color; ctx.shadowBlur = 10; poly(x, y, R, 6, 0.52); ctx.fillStyle = `rgba(${k[0]},${k[1]},${k[2]},.14)`; ctx.fill(); ctx.shadowBlur = 0;
      for (let i = 0; i < 6; i++) { const a = 0.52 + i / 6 * 6.283, a2 = a + 1.047; ctx.fillStyle = `rgba(${k[0]},${k[1]},${k[2]},${i % 2 ? 0.1 : 0.2})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a2) * R, y + Math.sin(a2) * R); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = d.color; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; poly(x, y, R, 6, 0.52); ctx.stroke(); ctx.restore();
    });
  }
  function drawRingRim() {      // 원형 맵 테두리: 각진 난간 + 네온 면
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, R = (Math.min(A.w, A.h) / 2 - 1) * SC, N = 48;
    ctx.save(); ctx.strokeStyle = '#050816'; ctx.lineWidth = 24; poly(W / 2, H / 2, R, N, 0); ctx.stroke();
    for (let i = 0; i < N; i++) { const a = i / N * 6.283, a2 = (i + 1) / N * 6.283, t = (Math.cos(a) + 1) / 2, c = mixC(rgbOf(tcol(0)), rgbOf(tcol(1)), 1 - t); ctx.strokeStyle = css(c, i % 2 ? 1.05 : 0.7); ctx.lineWidth = 3; ctx.shadowColor = css(c, 1); ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * (R - 9), H / 2 + Math.sin(a) * (R - 9)); ctx.lineTo(W / 2 + Math.cos(a2) * (R - 9), H / 2 + Math.sin(a2) * (R - 9)); ctx.stroke(); }
    ctx.restore();
  }
  function drawParks() {      // 옥상 정원 (밟고 지나갈 수 있는 장식)
    (CONFIG.battle.map.parks || []).forEach((p, n) => {
      const x = p.x * SC, y = p.y * SC, w = p.w * SC, h = p.h * SC;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 4, y + 5, w, h);
      ctx.fillStyle = '#2a3a52'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#1f6b3a'); g.addColorStop(1, '#14452a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < Math.round(w * h / 90); i++) { ctx.fillStyle = HASH(i, n + 5) > 0.5 ? '#2f9e57' : '#0f3a22'; ctx.fillRect(x + 3 + HASH(n, i) * (w - 8), y + 3 + HASH(i, n + 9) * (h - 8), 3, 3); }
      for (let i = 0; i < Math.max(2, Math.round(w / 34)); i++) {      // 나무·덤불
        const bx = x + w * (0.18 + 0.64 * HASH(i, n + 2)), by = y + h * (0.3 + 0.4 * HASH(n + 3, i)), br = 9 + HASH(i, n) * 7;
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(bx + 3, by + br * 0.7, br, br * 0.5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(bx - br * 0.25, by - br * 0.3, br * 0.62, 0, 7); ctx.fill();
      }
    });
  }

  /* ----- 도로(네온 라인) ----- */
  function drawLanes() {
    const M = CONFIG.battle.map, ls = M.lanes || [], a = spawnC(0), b = spawnC(1);
    const path = pts => { ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0] * SC, p[1] * SC) : ctx.moveTo(p[0] * SC, p[1] * SC))); };
    const gr = ctx.createLinearGradient(a[0] * SC, a[1] * SC, b[0] * SC, b[1] * SC); gr.addColorStop(0.3, tcol(0)); gr.addColorStop(0.5, mix(tcol(0), tcol(1), 0.5)); gr.addColorStop(0.7, tcol(1));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ls.forEach(l => { path(l.pts); ctx.strokeStyle = gr; ctx.globalAlpha = 0.7; ctx.lineWidth = (l.w || 12) * SC + 6; ctx.shadowColor = '#7dd3fc'; ctx.shadowBlur = 12; ctx.stroke(); });      // 네온 연석
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    ls.forEach(l => { path(l.pts); ctx.strokeStyle = '#0a1024'; ctx.lineWidth = (l.w || 12) * SC - 2; ctx.stroke(); path(l.pts); ctx.strokeStyle = 'rgba(148,163,255,.05)'; ctx.lineWidth = (l.w || 12) * SC * 0.55; ctx.stroke(); });      // 아스팔트
    ls.forEach(l => { path(l.pts); ctx.strokeStyle = gr; ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.setLineDash([18, 14]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; });      // 중앙선
    ls.forEach(l => l.pts.slice(1, -1).forEach(p => {      // 육각 거점 표시
      const x = p[0] * SC, y = p[1] * SC, c = mix(tcol(0), tcol(1), sideT(p[0], p[1]));
      hexReg(x, y, 3.2 * SC, Math.PI / 6); ctx.fillStyle = '#0a1128'; ctx.fill(); ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke(); ctx.shadowBlur = 0;
      hexReg(x, y, 1.9 * SC, Math.PI / 6); ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
    }));
    ctx.restore();
  }

  /* ----- 중앙 보스 플랫폼 ----- */
  function drawCore() {
    const l = coreC();
    const cx = l.x * SC, cy = l.y * SC, R = 26 * SC, oct = k => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 4 * i + Math.PI / 8; ctx.lineTo(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k); } ctx.closePath(); };
    ctx.save();
    oct(1.12); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
    oct(1); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(244,63,94,.5)'); g.addColorStop(0.55, 'rgba(159,18,57,.26)'); g.addColorStop(1, 'rgba(50,8,22,.55)'); ctx.fillStyle = g; ctx.fill();
    ctx.save(); oct(0.97); ctx.clip(); const hr = 6.4 * SC, hw = Math.sqrt(3) * hr;      // 벌집 타일
    ctx.strokeStyle = 'rgba(253,164,175,.4)'; ctx.lineWidth = 1.8;
    for (let row = -6; row <= 6; row++) for (let col = -5; col <= 5; col++) { const x = cx + col * hw + (row & 1 ? hw / 2 : 0), y = cy + row * hr * 1.5; hexReg(x, y, hr * 0.96, Math.PI / 6); ctx.stroke(); }
    hexReg(cx, cy, hr * 0.96, Math.PI / 6); ctx.fillStyle = 'rgba(253,164,175,.22)'; ctx.fill();
    ctx.restore();
    ctx.shadowColor = '#fb7185'; ctx.shadowBlur = 16; ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 4; oct(1); ctx.stroke();
    ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.55; oct(0.93); ctx.stroke(); ctx.restore();
  }

  /* ----- 진영 시작 패드 ----- */
  function drawSpawns() {
    [0, 1].forEach(t => {
      const sp = CONFIG.battle.map.spawns[t], nn = battle && battle.teams ? battle.teams[t].fighters.length : 3, pts = (sp.by && sp.by[nn]) || sp.pts, c = spawnC(t), cx = c[0] * SC, cy = c[1] * SC, R = 11 * SC, col = tcol(t);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(cx + 4, cy + 6, R, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#16224a'); g.addColorStop(1, '#0a1128'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.arc(cx, cy, R * 0.82, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.5; pts.forEach(p => { hexReg(p[0] * SC, p[1] * SC + 3, 3.4 * SC, Math.PI / 6); ctx.stroke(); }); ctx.globalAlpha = 1;
      ctx.translate(cx, cy); ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.strokeStyle = col; ctx.fillStyle = col + '22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(26, -30); ctx.lineTo(26, 4); ctx.lineTo(0, 34); ctx.lineTo(-26, 4); ctx.closePath(); ctx.fill(); ctx.stroke();      // 방패 문장
      ctx.shadowBlur = 8; ctx.fillStyle = col; ctx.font = '800 36px Orbitron, "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t ? 'Ω' : 'A', 0, -4);
      ctx.restore();
      chip(cx, cy + R + 10, (names[t] || (t ? 'RED' : 'BLUE')) + ' 진영', t ? 'Ω-SPAWN' : 'A-SPAWN', col);
    });
  }

  /* ----- 올림픽 경기장: 야간 스타디움 (관중석 · 조명탑 · 트랙 · 줄무늬 잔디 · 오륜 문양). 맵 데이터는 olympics.js 의 arenaDef() ----- */
  function drawStadium() {
    const A = CONFIG.battle.arena, w = cv.width, h = cv.height, fx = PAD.l, fy = PAD.t, fw = A.w * SC, fh = A.h * SC;
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#04061a'); sky.addColorStop(1, '#150b33'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const stand = (x, y, sw, sh, vert) => {      // 계단식 관중석: 줄마다 밝기가 올라가고, 관중은 점으로
      ctx.fillStyle = '#080f2c'; ctx.fillRect(x, y, sw, sh);
      const rows = Math.max(1, Math.floor((vert ? sw : sh) / 9));
      for (let r = 0; r < rows; r++) {
        const o = r * 9, len = vert ? sh : sw;
        ctx.fillStyle = `rgba(${40 + r * 7},${58 + r * 5},${112 + r * 6},.38)`; if (vert) ctx.fillRect(x + o, y, 7, sh); else ctx.fillRect(x, y + o, sw, 7);
        for (let k = 3; k < len; k += 7) {
          const hv = HASH(r * 37 + k, vert ? 5 : 9); if (hv < 0.2) continue;
          ctx.globalAlpha = 0.5 + hv * 0.4; ctx.fillStyle = hv > 0.92 ? '#fde68a' : hv > 0.62 ? tcol(0) : hv > 0.34 ? tcol(1) : '#e2e8f0';
          if (vert) ctx.fillRect(x + o + 2, y + k, 3, 3); else ctx.fillRect(x + k, y + o + 2, 3, 3);
        }
        ctx.globalAlpha = 1;
      }
    };
    stand(0, 0, fx, h, true); stand(fx + fw, 0, w - fx - fw, h, true); stand(fx, 0, fw, fy, false); stand(fx, fy + fh, fw, h - fy - fh, false);
    [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]].forEach(([x, y]) => {      // 조명탑 불빛
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 170); rg.addColorStop(0, 'rgba(255,248,214,.5)'); rg.addColorStop(0.35, 'rgba(255,236,170,.14)'); rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg; ctx.fillRect(x - 170, y - 170, 340, 340); ctx.fillStyle = '#fff7d1'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
    });
    const nf = ctx.createLinearGradient(fx, 0, fx + fw, 0); nf.addColorStop(0, tcol(0)); nf.addColorStop(0.5, '#fde68a'); nf.addColorStop(1, tcol(1));
    ctx.save(); ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 12; ctx.fillStyle = nf; ctx.globalAlpha = 0.9; ctx.fillRect(fx - 4, fy + fh + 2, fw + 8, 3); ctx.fillRect(fx - 4, fy - 5, fw + 8, 3); ctx.restore();
  }
  function drawOlyFloor() {
    const A = CONFIG.battle.arena, W = A.w * SC, H = A.h * SC, cx = W / 2, cy = H / 2, T = 15 * SC;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0e3b34'); g.addColorStop(0.5, '#0b3040'); g.addColorStop(1, '#0d2a4a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let x = 0, i = 0; x < W; x += T, i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.08)'; ctx.fillRect(x, 0, T, H); }      // 잔디 줄무늬
    const circ = CONFIG.battle.map.shape === 'circle';
    const rr = (inset, col, lw, dash) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash || []); if (circ) { ctx.beginPath(); ctx.arc(cx, cy, Math.min(W, H) / 2 - inset, 0, 7); } else rrect(inset, inset, W - inset * 2, H - inset * 2, 90); ctx.stroke(); ctx.setLineDash([]); };
    rr(13 * SC, 'rgba(176,58,70,.55)', 20 * SC);                                   // 트랙(주황-적색 우레탄)
    rr(13 * SC, 'rgba(255,255,255,.55)', 2, [26, 18]); rr(8.5 * SC, 'rgba(255,255,255,.7)', 3); rr(17.5 * SC, 'rgba(255,255,255,.7)', 3);      // 레인 선
    [0, 1].forEach(t => { const c = spawnC(t), rg = ctx.createRadialGradient(c[0] * SC, c[1] * SC, 0, c[0] * SC, c[1] * SC, 56 * SC); rg.addColorStop(0, tcol(t) + '38'); rg.addColorStop(1, 'transparent'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); });
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, 30 * SC); ctx.lineTo(cx, H - 30 * SC); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 40 * SC, 0, 7); ctx.stroke();      // 센터 라인 · 서클
    const rg2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, 44 * SC); rg2.addColorStop(0, 'rgba(253,230,138,.28)'); rg2.addColorStop(1, 'transparent'); ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
    const R = 8.5 * SC; [['#4cc9ff', -1, -0.55], ['#f6d77a', 0, -0.55], ['#f4f4ff', 1, -0.55], ['#4ade80', -0.5, 0.05], ['#fb7185', 0.5, 0.05]].forEach(([c, dx, dy]) => {      // 오륜 문양
      ctx.globalAlpha = 0.3; ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx + dx * R * 2.1, cy + dy * R * 2.1 + R * 1.3, R, 0, 7); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(cx, cy, H * 0.35, cx, cy, W * 0.72); vg.addColorStop(0, 'transparent'); vg.addColorStop(1, 'rgba(0,0,12,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  function polyNear(pts, x, y) {      // 다각형 안쪽 여부(inside) · 테두리까지 거리(d) — 엔진 쪽 polyNear 와 같은 함수 (이 파일은 묶음별로 범위가 나뉘어 있어 여기에도 둠)
    let inside = false, d = 1e9, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)), px = a[0] + dx * k, py = a[1] + dy * k, dd = Math.hypot(x - px, y - py);
      if (dd < d) { d = dd; cx = px; cy = py; }
    }
    return { inside, d, cx, cy };
  }
  function drawDeadZones() {      // 안 쓰는 땅(진입 금지 구역): 어두운 바닥 위에 낮은 건물 군집을 채워 그림 (바닥 캔버스에 한 번만 그림)
    const A = CONFIG.battle.arena, zs = CONFIG.battle.map.dead || [];
    zs.forEach(zone => {
      const pts = zone.pts, east = pts[0][0] > A.w / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, A.w * SC, A.h * SC); ctx.clip();
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * SC, p[1] * SC) : ctx.moveTo(p[0] * SC, p[1] * SC))); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#03050c'; ctx.fillRect(0, 0, A.w * SC, A.h * SC);
      const neon = east ? '255,110,199' : '94,231,255', bld = [], step = 10;
      for (let gy = 0; gy < A.h; gy += step) for (let gx = 0; gx < A.w; gx += step) {
        const x = gx + 2 + HASH(gx, gy + 1) * 6, y = gy + 2 + HASH(gx + 5, gy) * 6, w = 4 + HASH(gx, gy + 9) * 4, d = 3 + HASH(gx + 3, gy + 4) * 3, h = 4 + HASH(gx + 8, gy + 2) * 9;
        const a = polyNear(pts, x, y), b = polyNear(pts, x, y - h - d);
        if (a.inside && b.inside && a.d > 6 && b.d > 4) bld.push({ x, y, w, d, h });
      }
      bld.sort((p, q) => p.y - q.y).forEach(o => {
        const x0 = (o.x - o.w / 2) * SC, x1 = (o.x + o.w / 2) * SC, yb = o.y * SC, ht = o.h * SC, dd = o.d * SC * 0.8;
        ctx.fillStyle = '#0a1230'; ctx.fillRect(x0, yb - ht, x1 - x0, ht);                      // 앞면
        ctx.fillStyle = '#121d44'; ctx.fillRect(x0, yb - ht - dd, x1 - x0, dd);                // 윗면
        ctx.strokeStyle = `rgba(${neon},.28)`; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, yb - ht - dd + 0.5, x1 - x0 - 1, ht + dd - 1);
        for (let k = 0; k < 3; k++) if (HASH(o.x * 3 + k, o.y) > 0.45) { ctx.fillStyle = `rgba(${neon},.55)`; ctx.fillRect(x0 + 2 + k * ((x1 - x0 - 4) / 3), yb - ht + 2 + HASH(o.x, k + o.y) * Math.max(1, ht - 6), 2, 2); }      // 창문 불빛
      });
      ctx.restore();
    });
  }

  function buildStatic() {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const real = ctx; ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    try {
      const circ = CONFIG.battle.map.shape === 'circle', rect = CONFIG.battle.map.shape === 'rect', A = CONFIG.battle.arena;
      const clipC = fn => { if (!circ) return fn(); ctx.save(); ctx.beginPath(); ctx.arc(A.w * SC / 2, A.h * SC / 2, (Math.min(A.w, A.h) / 2 - 1) * SC, 0, 7); ctx.clip(); fn(); ctx.restore(); };      // 원형 맵: 바닥은 원 안에만
      const oly = CONFIG.battle.map.theme === 'olympic';
      if (oly) drawStadium(); else if (circ || rect) drawPolyBg(); else drawCity();
      ctx.save(); ctx.translate(PAD.l, PAD.t);
      if (circ) clipC(() => drawPolyFloor(oly)); else if (rect) drawPolyFloorRect(oly); else clipC(() => { if (oly) drawOlyFloor(); else drawFloor(); drawParks(); drawLanes(); });
      if (rect) drawDeadZones();
      if (CONFIG.battle.map.mode === 'point') drawPointPlat(); else { drawCore(); drawCamps(); } drawSpawns(); if (circ) drawRingRim(); else if (rect) drawRectRim(); else drawRim();
      ctx.restore();
    } finally { ctx = real; }
    return c;
  }

  /* ----- 상태가 있는 맵 요소: 제출 지점 · 코어 · 회복 장치 · 보스 예고 ----- */
  function drawMapGround(t) {
    const M = battle.map, pulse = 0.5 + 0.5 * Math.sin(t * 0.006);
    const pit = M.zones.find(z => z.hub), boss = battle.units.find(u => u.team === 2 && u.alive);
    if (pit) {
      const x = pit.x * SC, y = pit.y * SC, r = pit.r * SC, hot = !!boss;
      ctx.save(); ctx.globalAlpha = hot ? 0.5 + 0.35 * pulse : 0.3; ctx.strokeStyle = hot ? '#ef4444' : '#fb7185'; ctx.lineWidth = 3; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 0.02;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
      chip(x, y + r + 8, 'THE PIT', hot ? 'BOSS' : '보스 구덩이', hot ? '#ef4444' : '#fb7185');
    }
    for (const pl of battle.bossPlan) {
      if (pl.spawned || pl.atTick == null) continue;
      const left = pl.atTick - battle.t; if (left > pl.warn * 20) continue;
      const d = CONFIG.bossDefs[pl.def], x = pl.lair.x * SC, y = pl.lair.y * SC;
      ctx.save(); ctx.strokeStyle = d.color; ctx.fillStyle = d.color; ctx.globalAlpha = 0.35 + 0.35 * pulse; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 0.03;
      ctx.beginPath(); ctx.arc(x, y, 8 * SC, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 0.9; ctx.textAlign = 'center'; ctx.font = '700 12px "Noto Sans KR", sans-serif';
      ctx.fillText(d.name + ' ' + Math.ceil(left / 20) + '초 후', x, y - 8 * SC - 8); ctx.restore();
    }
    for (const z of M.zones) if (z.deposit && z.base != null && !z.dead) {      // 본진 → 제출 지점 길 (이 안의 적은 느려짐)
      const a = spawnC(z.base), oc = tcol(z.base);
      ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 0.10; ctx.strokeStyle = oc; ctx.lineWidth = CONFIG.battle.map.core.goal.laneW * 2 * SC;
      ctx.beginPath(); ctx.moveTo(a[0] * SC, a[1] * SC); ctx.lineTo(z.x * SC, z.y * SC); ctx.stroke();
      ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ctx.setLineDash([6, 12]); ctx.lineDashOffset = -t * 0.02; ctx.stroke(); ctx.restore();
    }
    for (const z of M.zones) if (z.deposit) {
      const x = z.x * SC, y = z.y * SC, r = z.r * SC, ch = battle.units.filter(u => u.alive && u.depProg > 0 && u.depAt === z.id);
      const own = z.base != null, zc = own ? tcol(z.base) : '#67e8f9', rgb = rgbOf(zc), dead = !!z.dead;
      ctx.save();
      if (dead) {      // 파괴된 제출 지점: 회색 잔해 (효과 없음)
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.3); ctx.lineTo(x + r * 0.1, y + r * 0.1); ctx.lineTo(x + r * 0.5, y - r * 0.2); ctx.moveTo(x - r * 0.2, y + r * 0.5); ctx.lineTo(x + r * 0.1, y + r * 0.1); ctx.stroke(); ctx.restore();
        chip(x, y + r + 8, '파괴됨', z.name, '#94a3b8'); continue;
      }
      if (z.locked && z.base !== undefined) {      // 봉인된 메인 지점: 어둡게 + 자물쇠 (위·아래 지점이 파괴되면 열림)
        ctx.globalAlpha = 0.45; ctx.strokeStyle = zc; ctx.lineWidth = 2.5; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#0b1220'; ctx.fillRect(x - 7, y - 4, 14, 11); ctx.strokeStyle = zc; ctx.lineWidth = 2; ctx.strokeRect(x - 7, y - 4, 14, 11); ctx.beginPath(); ctx.arc(x, y - 4, 5, Math.PI, 0); ctx.stroke(); ctx.restore();
        chip(x, y - r - 44, '봉인', z.name + ' · 위·아래 지점 파괴 시 해제', '#94a3b8'); continue;
      }
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.28)`); g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.04)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.55 + 0.3 * pulse; ctx.strokeStyle = zc; ctx.lineWidth = 3; ctx.shadowColor = zc; ctx.shadowBlur = 12; ctx.setLineDash([14, 10]); ctx.lineDashOffset = t * 0.02; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.8; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, 7); ctx.stroke();
      if (z.hp) { const f = Math.min(1, (z.taken || 0) / z.hp); ctx.globalAlpha = 0.9; ctx.shadowBlur = 0; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.stroke(); ctx.strokeStyle = tcol(1 - z.base); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); }      // 파괴까지 쌓인 점수(상대 색)
      ch.forEach(u => { ctx.globalAlpha = 0.9; ctx.strokeStyle = tcol(u.team); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r + 8 + u.team * 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, u.depProg)); ctx.stroke(); });
      const bob = 3 * Math.sin(t * 0.004 + z.x); ctx.globalAlpha = 1; ctx.shadowBlur = 16; ctx.fillStyle = zc; hexReg(x, y - 12 - bob, 10, t * 0.001); ctx.fill(); ctx.fillStyle = '#ecfeff'; hexReg(x, y - 12 - bob, 4.5, -t * 0.001); ctx.fill();
      ctx.restore();
      chip(x, y - r - 44, own ? (z.mul > 1 ? 'GOAL ×' + z.mul : 'GOAL') : 'DEPOSIT', z.name, zc);
    }
    for (const c of battle.cores) {
      const x = c.x * SC, y = c.y * SC, locked = c.lockUntil > battle.t, bob = 2.5 * Math.sin(t * 0.004 + c.id), R = 6, col = '#fde047';
      ctx.save(); ctx.globalAlpha = locked ? 0.35 + 0.25 * Math.sin(t * 0.03) : 1;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ell(x, y + 3, R * 1.3, R * 0.5); ctx.fill();
      const g = ctx.createRadialGradient(x, y - 8 - bob, 0, x, y - 8 - bob, R * 2.6); g.addColorStop(0, 'rgba(253,224,71,.5)'); g.addColorStop(1, 'rgba(253,224,71,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8 - bob, R * 2.6, 0, 7); ctx.fill();
      ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 8 - bob, R, 0, 7); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(x - R * 0.25, y - 8 - bob - R * 0.25, R * 0.38, 0, 7); ctx.fill();
      ctx.restore();
    }
    for (const p of M.pods) {      // 홀로그램 메디팩
      const x = p.x * SC, y = p.y * SC, ready = battle.t >= p.readyAt, rs = p.big ? 14 : 10, rx = rs + 14, ry = rx * 0.6, bob = ready ? 3 * Math.sin(t * 0.004 + p.x) : 0;
      ctx.save(); ctx.globalAlpha = ready ? 1 : 0.5;
      ctx.fillStyle = '#081426'; ctx.beginPath(); ctx.ellipse(x, y + 6, rx, ry, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = ready ? '#34d399' : '#64748b'; ctx.lineWidth = 3; ctx.shadowColor = '#34d399'; ctx.shadowBlur = ready ? 10 + 8 * pulse : 0; ctx.beginPath(); ctx.ellipse(x, y + 6, rx, ry, 0, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(x, y + 6, rx * 0.68, ry * 0.68, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (ready) { const bg = ctx.createLinearGradient(0, y + 4, 0, y - 34); bg.addColorStop(0, 'rgba(52,211,153,.30)'); bg.addColorStop(1, 'rgba(52,211,153,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - rx * 0.6, y + 6); ctx.lineTo(x - rs * 0.5, y - 34); ctx.lineTo(x + rs * 0.5, y - 34); ctx.lineTo(x + rx * 0.6, y + 6); ctx.closePath(); ctx.fill(); }
      const cy = y - 16 - bob; ctx.fillStyle = ready ? '#6ee7b7' : '#94a3b8'; ctx.shadowColor = '#34d399'; ctx.shadowBlur = ready ? 12 : 0;
      ctx.fillRect(x - rs / 4, cy - rs * 0.55, rs / 2, rs * 1.1); ctx.fillRect(x - rs * 0.55, cy - rs / 4, rs * 1.1, rs / 2); ctx.shadowBlur = 0;
      if (!ready) { const k = 1 - (p.readyAt - battle.t) / (p.cd * 20); ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 6, rx + 5, ry + 3, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, k)); ctx.stroke(); }
      ctx.restore();
    }
  }
  const OH = 14;      // 장애물 기본 높이(px)
  const obsY = o => (o.t === 'c' ? o.y : o.t === 'p' ? Math.max(o.y1, o.y2) + o.w / 2 : o.y + o.h) * SC;      // 앞뒤 그리기 순서 기준(발밑 y)
  const obsSprites = new Map();
  /* 건물·기둥은 창문/네온이 많아 매 프레임 그리면 무거우므로, 구조물마다 한 번만 그려 스프라이트로 재사용합니다 */
  function obsSprite(o) {
    let sp = obsSprites.get(o); if (sp) return sp;
    if (o.t === 'p') { sp = polySprite(o); obsSprites.set(o, sp); return sp; }
    const z = o.z || OH, pad = 14, R = HASH(o.x, o.y), st = sideT(o.t === 'c' ? o.x : o.x + o.w / 2, o.t === 'c' ? o.y : o.y + o.h / 2), pal = st < 0.42 ? COOL : st > 0.58 ? WARM : NEON, neon = pal[Math.floor(R * pal.length)];      // 진영 쪽에 따라 파랑/빨강 네온
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (o.t === 'c') {
      const r = o.r * SC, W = r * 2 + pad * 2, H = pad + 18 + z + r * 0.7 + pad, cx = pad + r, top = pad + 18, base = top + z;
      c.width = W; c.height = H;
      g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(cx + 3, base + 3, r, r * 0.7, 0, 0, 7); g.fill();
      g.fillStyle = '#10153a'; g.fillRect(cx - r, top, r * 2, z); g.beginPath(); g.ellipse(cx, base, r, r * 0.7, 0, 0, Math.PI); g.fill();
      g.fillStyle = neon + '55'; g.fillRect(cx - r, top + z * 0.45, r * 2, 2);
      g.fillStyle = '#1d2456'; g.beginPath(); g.ellipse(cx, top, r, r * 0.7, 0, 0, 7); g.fill();
      g.shadowColor = neon; g.shadowBlur = 10; g.strokeStyle = neon; g.lineWidth = 2; g.stroke();
      g.fillStyle = neon + 'aa'; g.beginPath(); g.ellipse(cx, top, r * 0.45, r * 0.3, 0, 0, 7); g.fill();
      g.strokeStyle = neon; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, top - 14); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, top - 14, 2.5, 0, 7); g.fill();
      sp = { c, ox: cx, oy: base };
    } else {
      const w = o.w * SC, h = o.h * SC, W = w + pad * 2, H = pad + 16 + h + z + pad, ty = pad + 16, fy = ty + h;      // ty: 옥상 윗면 시작, fy: 정면 시작
      c.width = W; c.height = H;
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(pad + 4, ty + z + 4, w, h);
      g.fillStyle = '#0a0e28'; g.fillRect(pad, fy, w, z);                                           // 정면
      if (z >= 16) {
        for (let wx = pad + 4; wx < pad + w - 6; wx += 9) for (let wy = fy + 4; wy < fy + z - 5; wy += 8) {
          const q = HASH(wx + o.x, wy + o.y);
          g.fillStyle = q > 0.55 ? (q > 0.85 ? (st < 0.5 ? '#67e8f9cc' : '#f9a8d4cc') : q > 0.7 ? '#fdba74cc' : '#fde68acc') : '#151a40'; g.fillRect(wx, wy, 6, 4);
        }
      } else {                                                                                      // 낮은 방벽: 경고 줄무늬
        g.fillStyle = '#1b1f4a'; g.fillRect(pad, fy, w, z); g.fillStyle = '#fbbf2455';
        for (let sx = pad - z; sx < pad + w; sx += 10) { g.beginPath(); g.moveTo(sx, fy + z); g.lineTo(sx + 5, fy + z); g.lineTo(sx + 5 + z, fy); g.lineTo(sx + z, fy); g.closePath(); g.fill(); }
      }
      g.fillStyle = neon + 'cc'; g.fillRect(pad, fy, w, 2);                                       // 간판 네온 띠
      g.fillStyle = '#1a1f4d'; g.fillRect(pad, ty, w, h);                                           // 옥상
      g.fillStyle = '#262d6b'; g.fillRect(pad + 3, ty + 3, Math.max(0, w * 0.35), Math.max(0, h * 0.4));      // 환풍기
      g.save(); g.shadowColor = neon; g.shadowBlur = 8; g.strokeStyle = neon; g.lineWidth = 2; g.strokeRect(pad + 1, ty + 1, w - 2, h - 2); g.restore();
      if (z >= 22 && R > 0.35) { g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(pad + w * 0.8, ty); g.lineTo(pad + w * 0.8, ty - 13); g.stroke(); g.fillStyle = '#f87171'; g.beginPath(); g.arc(pad + w * 0.8, ty - 13, 2.2, 0, 7); g.fill(); }
      sp = { c, ox: pad, oy: ty + z };
    }
    obsSprites.set(o, sp); return sp;
  }

  /* 암벽(rock)·바리케이드(barrier): 두께 있는 선분을 한 덩어리로 그림 — 발자국(바닥 다각형)을 위로 z 만큼 들어 올린 각기둥. 바닥 메쉬처럼 삼각 면으로 쪼갠 로우폴리 암벽 */
  function polySprite(o) {
    const z = o.z || OH, w = o.w * SC, x1 = o.x1 * SC, y1 = o.y1 * SC, x2 = o.x2 * SC, y2 = o.y2 * SC;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, hw = w / 2, rock = o.st === 'rock';
    const R = (a, b) => HASH(o.x * 3 + a, o.y * 3 + b), st = sideT(o.x, o.y), pal = st < 0.42 ? COOL : st > 0.58 ? WARM : NEON, neon = pal[Math.floor(R(1, 2) * pal.length)];
    const steps = Math.max(2, Math.round(L / (rock ? 15 : 60))), left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const s = L * i / steps, bx = x1 + ux * s, by = y1 + uy * s, jl = rock ? 0.78 + 0.42 * R(i, 5) : 1, jr = rock ? 0.78 + 0.42 * R(i, 9) : 1;
      left.push([bx + nx * hw * jl, by + ny * hw * jl]); right.push([bx - nx * hw * jr, by - ny * hw * jr]);
    }
    const ext = hw * (rock ? 0.55 : 0.3), e0 = [x1 - ux * ext, y1 - uy * ext], e1 = [x2 + ux * ext, y2 + uy * ext];
    const F = [e0, ...left, e1, ...right.slice().reverse()], T = F.map(q => [q[0], q[1] - z]);
    const xs = F.map(q => q[0]), ys = F.map(q => q[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys) - z, maxY = Math.max(...ys), pad = 14;
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil(maxX - minX + pad * 2 + 8); c.height = Math.ceil(maxY - minY + pad * 2 + 8);
    const sh = q => [q[0] - minX + pad, q[1] - minY + pad], Fs = F.map(sh), Ts = T.map(sh), Ls = left.map(q => sh([q[0], q[1] - z])), Rs = right.map(q => sh([q[0], q[1] - z])), E0 = sh([e0[0], e0[1] - z]), E1 = sh([e1[0], e1[1] - z]);
    const path = pts => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); };
    g.fillStyle = 'rgba(0,0,0,.38)'; path(Fs.map(q => [q[0] + 5, q[1] + 5])); g.fill();                          // 그림자
    let area = 0; for (let i = 0; i < Fs.length; i++) { const a = Fs[i], b = Fs[(i + 1) % Fs.length]; area += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < Fs.length; i++) {                                                                       // 옆면: 화면 아래쪽을 향한 면만 보임
      const A = Fs[i], B = Fs[(i + 1) % Fs.length], A2 = Ts[i], B2 = Ts[(i + 1) % Ts.length], ex = B[0] - A[0], ey = B[1] - A[1], l = Math.hypot(ex, ey) || 1;
      const fx = area > 0 ? ey / l : -ey / l, fy = area > 0 ? -ex / l : ex / l; if (fy < 0.04) continue;
      const lit = Math.max(0, Math.min(1, 0.55 - fx * 0.45)), jit = 0.9 + 0.2 * HASH(i + o.x, o.y);
      const cr = rock ? [Math.round((24 + 26 * lit) * jit), Math.round((30 + 30 * lit) * jit), Math.round((66 + 40 * lit) * jit)] : [Math.round(22 + 18 * lit), Math.round(26 + 18 * lit), Math.round(70 + 30 * lit)];
      g.fillStyle = `rgb(${cr[0]},${cr[1]},${cr[2]})`; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(B2[0], B2[1]); g.lineTo(A2[0], A2[1]); g.closePath(); g.fill();
      if (rock) { g.strokeStyle = 'rgba(160,185,255,.16)'; g.lineWidth = 1; for (let k = 1; k <= 2; k++) { const t = k / 3 + (HASH(i * 3 + k, o.y) - 0.5) * 0.12; g.beginPath(); g.moveTo(A[0] + (A2[0] - A[0]) * t, A[1] + (A2[1] - A[1]) * t); g.lineTo(B[0] + (B2[0] - B[0]) * t, B[1] + (B2[1] - B[1]) * t); g.stroke(); } }
      else { g.save(); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(B2[0], B2[1]); g.lineTo(A2[0], A2[1]); g.closePath(); g.clip(); g.strokeStyle = 'rgba(251,191,36,.42)'; g.lineWidth = 5; const n = Math.max(2, Math.round(l / 9)); for (let k = -1; k <= n; k++) { const t = k / n; g.beginPath(); g.moveTo(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + z * 0.1); g.lineTo(A[0] + (B[0] - A[0]) * t + z * 0.55, A[1] + (B[1] - A[1]) * t - z * 0.9); g.stroke(); } g.restore(); }
    }
    if (rock) {                                                                                                   // 윗면: 삼각 면으로 쪼갠 암벽 질감
      const tri = (p, q, s2, key) => { const k = HASH(key + o.x, o.y + 7), cr = [Math.round(38 + 26 * k), Math.round(46 + 28 * k), Math.round(92 + 40 * k)]; g.fillStyle = `rgb(${cr[0]},${cr[1]},${cr[2]})`; g.strokeStyle = 'rgba(190,210,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(s2[0], s2[1]); g.closePath(); g.fill(); g.stroke(); };
      tri(E0, Ls[0], Rs[0], 1); tri(E1, Rs[steps], Ls[steps], 2);
      for (let i = 0; i < steps; i++) { tri(Ls[i], Rs[i], Ls[i + 1], i * 2 + 10); tri(Rs[i], Rs[i + 1], Ls[i + 1], i * 2 + 11); }
      g.save(); g.shadowColor = neon; g.shadowBlur = 8; g.strokeStyle = neon; g.globalAlpha = 0.6; g.lineWidth = 1.6; path(Ts); g.stroke(); g.restore();      // 윗면 테두리 네온
      g.save(); g.shadowColor = neon; g.shadowBlur = 10; g.strokeStyle = neon; g.globalAlpha = 0.85; g.lineWidth = 1.4;                                              // 균열 속에서 새어 나오는 결정 빛
      for (let i = 1; i < steps; i += 2) { const a = Ls[i], b = Rs[i], t = 0.3 + 0.4 * R(i, 3), mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t; g.beginPath(); g.moveTo(mx - ux * 4, my - uy * 4); g.lineTo(mx + ux * 5 + nx * 3, my + uy * 5 + ny * 3); g.stroke(); }
      g.restore();
    } else {                                                                                                     // 바리케이드 윗면: 철판 + 가운데 네온 띠 + 양 끝 기둥
      g.fillStyle = '#262d6b'; path(Ts); g.fill(); g.strokeStyle = '#0a0e28'; g.lineWidth = 1.5; g.stroke();
      const a = sh([x1 - ux * 0, y1 - uy * 0 - z]), b = sh([x2, y2 - z]);
      g.save(); g.shadowColor = neon; g.shadowBlur = 8; g.strokeStyle = neon; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
      [a, b].forEach(q => { g.fillStyle = '#1a1f4d'; g.beginPath(); g.arc(q[0], q[1], hw * 0.62, 0, 7); g.fill(); g.fillStyle = neon; g.beginPath(); g.arc(q[0], q[1], 2.2, 0, 7); g.fill(); });
    }
    return { c, dx: minX - pad, dy: minY - pad };
  }
  /* 스킬이 만든 바닥 효과(battle.zone): 반지름·색대로 은은하게 표시 (생성·소멸 때 서서히 나타나고 사라짐) · zone 에 hidden: true 를 주면 그리지 않음 */
  const ZONE_SKIP = new Set(['vr_dim', 'ln_wall']);        // 스킬이 직접 선·부채꼴로 그리는 바닥 효과는 원으로 또 그리지 않음
  function drawZones(t) {
    for (const z of battle.zones || []) {
      if (z.hidden || ZONE_SKIP.has(z.kind) || !(z.r > 0)) continue;
      const age = battle.t - z.t0 + 1, left = z.until - battle.t, a = Math.max(0, Math.min(1, age / 6, left / 8)); if (a <= 0) continue;
      const x = z.x * SC, y = z.y * SC, r = z.r * SC, col = z.color || '#a35bff', pulse = 0.5 + 0.5 * Math.sin(t * 0.006 + z.x), warn = z.kind === 'warn';
      ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col;
      ctx.globalAlpha = a * (warn ? 0.18 + 0.12 * pulse : 0.13); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.globalAlpha = a * (warn ? 0.85 : 0.55); ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 0.02; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      if (z.kind === 'barrier' && z.hpS > 0) { ctx.globalAlpha = a * 0.3; ctx.setLineDash([]); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawObstacle(o) {
    ctx.save();
    if (o.obe) {                      // 쿰의 오벨리스크
      const x = o.x * SC, y = o.y * SC, w = 11;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 13, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a98543'; ctx.fillRect(x - w, y - 42, w * 2, 42); ctx.fillStyle = '#d6b36a'; ctx.fillRect(x - w, y - 42, w, 42);
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(x - w, y - 42); ctx.lineTo(x, y - 56); ctx.lineTo(x + w, y - 42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b2a12'; ctx.fillRect(x - 2, y - 34, 4, 16); ctx.fillRect(x - 6, y - 28, 12, 3);
      const su = o.unit; if (su && su.alive) { const bw = 36, k = Math.max(0, su.hp / su.maxHp); ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x - bw / 2 - 1, y - 66, bw + 2, 7); ctx.fillStyle = tcol(su.team); ctx.fillRect(x - bw / 2, y - 65, bw * k, 5); }
    } else {
      const sp = obsSprite(o); if (o.t === 'p') ctx.drawImage(sp.c, sp.dx, sp.dy); else ctx.drawImage(sp.c, o.x * SC - sp.ox, o.y * SC - sp.oy);
    }
    ctx.restore();
  }
  /* ----- 점령전: 중앙 점령 지점 · 스폰 방 · 상단 점령 게이지 ----- */
  const ptOct = (x, y, R) => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 4 * i + Math.PI / 8; ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath(); };
  function drawPointPlat() {
    const M = CONFIG.battle.map, z = M.zones.find(q => q.point); if (!z) return;
    const x = z.x * SC, y = z.y * SC, R = z.r * SC;
    ctx.save();
    (M.safe || []).forEach((s, i) => { ctx.globalAlpha = 0.16; ctx.fillStyle = tcol(i); ctx.fillRect(s.x * SC, s.y * SC, s.w * SC, s.h * SC); });
    ctx.globalAlpha = 1; ptOct(x, y, R * 1.16); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    ptOct(x, y, R); const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(148,163,184,.34)'); g.addColorStop(1, 'rgba(51,65,85,.5)'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(226,232,240,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ptOct(x, y, R * 0.55); ctx.strokeStyle = 'rgba(226,232,240,.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  function drawPoint(t) {
    const pp = battle.pp; if (!pp) return;
    const x = pp.z.x * SC, y = pp.z.y * SC, R = pp.z.r * SC, lock = battle.t < pp.lockAt, st = battle.ptState();
    ctx.save();
    if (pp.owner >= 0) { ptOct(x, y, R); ctx.globalAlpha = 0.2 + 0.06 * Math.sin(t * 0.004); ctx.fillStyle = tcol(pp.owner); ctx.fill(); }
    if (pp.capT >= 0 && pp.prog > 0) { ctx.globalAlpha = 0.95; ctx.lineWidth = 6; ctx.strokeStyle = tcol(pp.capT); ctx.beginPath(); ctx.arc(x, y, R * 1.1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pp.prog / 100); ctx.stroke(); }
    ptOct(x, y, R); ctx.globalAlpha = 1; ctx.lineWidth = 3.5;
    ctx.strokeStyle = lock ? '#94a3b8' : st === 'contest' ? (Math.sin(t * 0.02) > 0 ? '#fbbf24' : '#fff') : pp.owner >= 0 ? tcol(pp.owner) : '#e2e8f0'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 ' + Math.round(R * 0.42) + 'px Orbitron, "Noto Sans KR", sans-serif'; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9;
    if (lock) ctx.fillText(String(Math.ceil((pp.lockAt - battle.t) / 20)), x, y); else if (st === 'contest') { ctx.font = '800 ' + Math.round(R * 0.3) + 'px "Noto Sans KR", sans-serif'; ctx.fillStyle = '#fbbf24'; ctx.fillText('교착', x, y); } else if (pp.ot) { ctx.font = '800 ' + Math.round(R * 0.3) + 'px "Noto Sans KR", sans-serif'; ctx.fillStyle = '#fb7185'; ctx.fillText('연장', x, y); }
    ctx.restore();
  }
  function drawPointHud() {
    const w = cv.width, cx = w / 2, y = 10, pp = battle.pp, st = battle.ptState();
    ctx.save(); ctx.fillStyle = 'rgba(8,12,32,.82)'; ctx.fillRect(cx - 200, y - 4, 400, 74); ctx.textBaseline = 'middle';
    [0, 1].forEach(t => {
      const sx = cx + (t ? 64 : -64), bw = 132, bx = t ? cx + 60 : cx - 60 - bw, fw = bw * pp.meter[t] / 100;
      ctx.textAlign = t ? 'left' : 'right'; ctx.fillStyle = tcol(t); ctx.font = '800 32px Orbitron, "Noto Sans KR", sans-serif'; ctx.fillText(Math.round(pp.meter[t]) + '%', sx, y + 20);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(bx, y + 42, bw, 9); ctx.fillStyle = tcol(t); ctx.fillRect(t ? bx : bx + bw - fw, y + 42, fw, 9);
      if (pp.owner === t) { ctx.font = '700 10px "Noto Sans KR", sans-serif'; ctx.fillStyle = '#ffd166'; ctx.fillText('점령', sx, y + 60); }
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '800 20px Orbitron, "Noto Sans KR", sans-serif'; ctx.fillText(battle.clockText(), cx, y + 14);
    ctx.font = '700 11px "Noto Sans KR", sans-serif'; let sub = '', col = '#ffd166';
    if (st === 'lock') sub = '개방 대기'; else if (st === 'contest') { sub = '교착'; col = '#fbbf24'; } else if (st === 'ot') { sub = '연장전'; col = '#fb7185'; } else if (st === 'capturing') { sub = Math.round(pp.prog) + '%'; col = tcol(pp.capT); } else if (st === 'neutral') sub = '중립';
    ctx.fillStyle = col; ctx.fillText(sub, cx, y + 36);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(cx - 28, y + 46, 56, 5); if (pp.prog > 0 && pp.capT >= 0) { ctx.fillStyle = tcol(pp.capT); ctx.fillRect(cx - 28, y + 46, 56 * pp.prog / 100, 5); }
    ctx.restore();
  }
  function drawScore() {
    if (battle.pt) return drawPointHud();
    const w = cv.width, h = cv.height, cx = w / 2, y = 10, boss = battle.units.find(u => u.team === 2 && u.alive);
    ctx.save();
    if (battle.sudden) { ctx.fillStyle = 'rgba(244,63,94,.07)'; ctx.fillRect(0, 0, w, h); }
    ctx.fillStyle = 'rgba(8,12,32,.8)'; ctx.fillRect(cx - 170, y - 4, 340, 64);
    ctx.textBaseline = 'middle';
    [0, 1].forEach(t => {
      ctx.textAlign = t ? 'left' : 'right'; ctx.fillStyle = tcol(t); ctx.font = '800 36px Orbitron, "Noto Sans KR", sans-serif';
      ctx.fillText(String(Math.round(battle.score[t])), cx + (t ? 74 : -74), y + 24);
      ctx.font = '700 10px "Noto Sans KR", sans-serif'; ctx.fillStyle = '#cbd5e1'; const bf = battle.units.reduce((m, u) => (u.team === t && u.alive ? Math.max(m, ...u.st.filter(s => s.key === 'bossbuff').map(s => s.dur)) : m), 0); ctx.fillText(bf > 0 ? '버프 ' + Math.ceil(bf / 20) + '초' : '보스 ' + battle.bossKills[t], cx + (t ? 74 : -74), y + 48);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = battle.sudden ? '#fb7185' : '#fff'; ctx.font = '800 24px Orbitron, "Noto Sans KR", sans-serif'; ctx.fillText(battle.clockText(), cx, y + 22);
    ctx.fillStyle = '#ffd166'; ctx.font = '700 11px "Noto Sans KR", sans-serif';
    let sub = '';
    if (battle.sudden) sub = '전멸하는 팀 패배';
    else if (!boss) { const pl = battle.bossPlan.find(p => !p.spawned); sub = pl ? (pl.atTick != null ? '보스 ' + Math.max(0, Math.ceil((pl.atTick - battle.t) / 20)) + '초 후' : '보스 처치 후 다음 보스 등장') : '보스 없음'; }
    else sub = boss.ch.name + ' (코어 ' + CONFIG.battle.map.core.boss[boss.bossDef.kind === 'late' ? 'late' : 'first'] + '개 + 버프)';
    ctx.fillText(sub, cx, y + 46);
    if (boss) {
      ctx.fillStyle = 'rgba(8,12,32,.7)'; ctx.fillRect(cx - 130, y + 66, 260, 12);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(cx - 124, y + 70, 248, 5);
      ctx.fillStyle = boss.f.color; ctx.fillRect(cx - 124, y + 70, 248 * Math.max(0, boss.hp / boss.maxHp), 5);
    }
    ctx.restore();
  }

  /* ---------- 유닛 렌더 ---------- */
  const UNIT_PX = 48;                      // 스프라이트 높이(px, 크기 1 기준). 캐릭터가 너무 크거나 작아 보이면 이 값만 조절하세요
  const imgCache = new Map();
  function spriteOf(u) {
    const key = u.f.id + '|' + (u.form || '');
    let im = imgCache.get(key);
    if (im === undefined) {
      try { im = new Image(); im.src = Sprites.url(u.f, u.form || undefined); } catch (e) { im = null; }
      imgCache.set(key, im);
    }
    return im && im.complete && im.naturalWidth ? im : null;
  }
  const ell = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); };

  function tintOver(im, w, H, col, a) {
    const W = Math.ceil(w), Hh = Math.ceil(H); if (tcv.width !== W || tcv.height !== Hh) { tcv.width = W; tcv.height = Hh; tcx.imageSmoothingEnabled = false; }
    tcx.globalCompositeOperation = 'source-over'; tcx.clearRect(0, 0, W, Hh); tcx.drawImage(im, 0, 0, W, Hh);
    tcx.globalCompositeOperation = 'source-atop'; tcx.fillStyle = col; tcx.fillRect(0, 0, W, Hh);
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * a; ctx.drawImage(tcv, -w / 2, -H, w, H); ctx.globalAlpha = ga;
  }
  const brk = (cx, cy, hw, hh, l) => { ctx.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { ctx.moveTo(cx + sx * hw, cy + sy * (hh - l)); ctx.lineTo(cx + sx * hw, cy + sy * hh); ctx.lineTo(cx + sx * (hw - l), cy + sy * hh); }); ctx.stroke(); };

  function drawUnit(u, alpha, t) {
    if (u.struct || battle.gone(u)) return;
    let fade = 1;
    if (!u.alive) { const k = (t - u.fxDead) / 600; if (k >= 1 || (k < 0 && u.fxDead - t > 1500)) return; fade = k < 0 ? 1 : 1 - k; }
    const sc = u.scale || 1, face = u.facing < 0 ? -1 : 1;
    let x = lerp(u.px, u.x, alpha) * SC, y = lerp(u.py, u.y, alpha) * SC, V = u.vis, ve = 1;
    if (V) {
      const k = (t - V.t0) / V.dur;
      if (k >= 1) { u.vis = null; V = null; }
      else {
        const vk = Math.max(0, k);
        if (V.kind === 'blink') { ve = vk < 0.5 ? 0 : 1; fade *= 0.2 + 0.8 * Math.abs(vk - 0.5) * 2; }
        else ve = 1 - Math.pow(1 - vk, 3);
        x = lerp(V.x1, V.x2, ve) * SC; y = lerp(V.y1, V.y2, ve) * SC;
      }
    }
    const moving = Math.hypot(u.x - u.px, u.y - u.py) > 0.01;
    const bob = u.alive && moving ? Math.abs(Math.sin(t * 0.02)) * 2 : 0;
    const dA = t - u.fxAtk, lunge = dA >= 0 && dA < 140 ? Math.sin(dA / 140 * Math.PI) * 5 * face : 0;
    const dH = t - u.fxHit, flash = dH >= 0 && dH < 120 ? 1 - dH / 120 : 0;
    const col = u.team >= 2 ? (u.f.color || '#fbbf24') : tcol(u.team);
    const H = UNIT_PX * sc;
    const deb = u.alive ? u.st.filter(s => s.good === false && s.dur < 9000) : [], ks = deb.map(kindOf), main = STK.find(k => ks.includes(k)) || null, tcl = main ? STC[main] : null;
    const shk = main === 'fear' || main === 'stagger' ? Math.sin(t * 0.09) * 2.5 : 0;
    const vis = battle.hidden(u) ? 0.35 : 1;

    ctx.save();
    ctx.globalAlpha = fade * vis;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ell(x, y + 2, 12 * sc, 4.5 * sc); ctx.fill();
    ctx.strokeStyle = tcl || col; ctx.lineWidth = 2; ctx.globalAlpha *= 0.85; ell(x, y + 2, 14 * sc, 5.5 * sc); ctx.stroke();
    ctx.globalAlpha = fade * vis;
    if (u.alive && u.st.some(s => s.key === 'bossbuff')) {
      ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineWidth = 3; ctx.globalAlpha = (0.55 + 0.3 * Math.sin(t * 0.008)) * fade * vis; ell(x, y + 2, (19 + 2 * Math.sin(t * 0.008)) * sc, 7.5 * sc); ctx.stroke();
      ctx.fillStyle = col; for (let i = 0; i < 5; i++) { const ph = (t * 0.001 + i * 0.2) % 1; ctx.globalAlpha = (1 - ph) * 0.8 * fade * vis; ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.4) * 14 * sc, y + 2 - ph * H * 0.8, 2.5, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = fade * vis;

    const im = spriteOf(u);
    const body = (bx, by, a, tint) => {
      ctx.save(); ctx.globalAlpha = a; ctx.translate(bx + lunge + shk, by + 2 - bob);
      if (typeof u.glow === 'string') { ctx.shadowColor = u.glow; ctx.shadowBlur = 14; }
      if (tint && main === 'freeze') { ctx.shadowColor = '#7dd3fc'; ctx.shadowBlur = 16; }
      if (im) {
        const w = H * im.naturalWidth / im.naturalHeight;
        ctx.scale(face, 1); ctx.drawImage(im, -w / 2, -H, w, H);
        if (tint && tcl) tintOver(im, w, H, tcl, main === 'blind' ? 0.55 : 0.4 + 0.12 * Math.sin(t * 0.012));
        if (tint && flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= flash * 0.7; ctx.drawImage(im, -w / 2, -H, w, H); }
      } else {
        ctx.fillStyle = tint && tcl ? tcl : col; ctx.beginPath(); ctx.arc(0, -H / 2, H * 0.3, 0, 7); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(H * 0.3) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(u.f.icon || '?', 0, -H / 2);
      }
      ctx.restore();
    };
    if (V && V.kind !== 'blink') for (let i = 3; i >= 1; i--) { const ge = Math.max(0, ve - 0.14 * i); if (ge < ve) body(lerp(V.x1, V.x2, ge) * SC, lerp(V.y1, V.y2, ge) * SC, fade * vis * (0.32 - i * 0.07), false); }
    body(x, y, fade * vis, true);

    if (u.alive) {
      const ty = y + 2 - H - bob, tk = t * 0.001, bodyY = y + 2 - H / 2;
      if (u.st.some(s => s.invuln)) { ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ell(x, y + 2, 17 * sc, 7 * sc); ctx.stroke(); ctx.setLineDash([]); }
      if (ks.includes('stun')) { ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = STC.stun; for (let i = 0; i < 3; i++) { const a = t * 0.008 + i * 2.094; ctx.fillText('★', x + Math.cos(a) * 14 * sc, ty + 4 + Math.sin(a) * 4); } }
      if (ks.includes('freeze')) { ctx.strokeStyle = '#e0f2fe'; ctx.fillStyle = 'rgba(186,230,253,.22)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * H * 0.42, bodyY + Math.sin(a) * H * 0.55); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (ks.includes('burn')) for (let i = 0; i < 5; i++) { const ph = (tk * 1.6 + i * 0.21) % 1; ctx.globalAlpha = (1 - ph) * 0.9 * fade; ctx.fillStyle = i % 2 ? '#fb923c' : '#fde047'; ctx.beginPath(); ctx.arc(x + (i - 2) * 5 + Math.sin(ph * 7 + i) * 3, y + 2 - ph * H, (1 - ph) * 4 + 1.5, 0, 7); ctx.fill(); }
      if (ks.includes('poison')) for (let i = 0; i < 4; i++) { const ph = (tk * 0.9 + i * 0.27) % 1; ctx.globalAlpha = (1 - ph) * 0.9 * fade; ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + (i - 1.5) * 7 + Math.sin(ph * 6 + i) * 3, y + 2 - ph * H * 0.9, 2 + (i % 2) * 1.5, 0, 7); ctx.stroke(); }
      if (ks.includes('bleed')) for (let i = 0; i < 4; i++) { const ph = (tk * 1.2 + i * 0.25) % 1; ctx.globalAlpha = (1 - ph) * fade; ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(x + (i - 1.5) * 6, bodyY - H * 0.2 + ph * H * 0.7, 1.6, 3, 0, 0, 7); ctx.fill(); }
      ctx.globalAlpha = fade * vis;
      if (ks.includes('root')) { ctx.strokeStyle = STC.root; ctx.lineWidth = 3; ell(x, y + 2, 17 * sc, 7 * sc); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.moveTo(x + Math.cos(a) * 15 * sc, y + 2 + Math.sin(a) * 6 * sc); ctx.lineTo(x + Math.cos(a) * 17 * sc, y + 2 + Math.sin(a) * 7 * sc - 8); } ctx.stroke(); }
      if (ks.includes('silence')) { const cx = x + 18 * sc, cy = ty + 6; ctx.strokeStyle = STC.silence; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.moveTo(cx - 4, cy + 4); ctx.lineTo(cx + 4, cy - 4); ctx.stroke(); }
      if (ks.includes('blind')) { ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - H * 0.22, y + 2 - H * 0.8, H * 0.44, H * 0.1); }
      if (ks.includes('slow')) { ctx.font = '800 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = STC.slow; ctx.globalAlpha = (0.5 + 0.5 * Math.sin(t * 0.01)) * fade; ctx.fillText('▼', x - 12 * sc, y + 10 + Math.sin(t * 0.01) * 2); ctx.fillText('▼', x + 12 * sc, y + 10 + Math.sin(t * 0.01) * 2); ctx.globalAlpha = fade * vis; }
      if (ks.includes('stagger') || ks.includes('knock')) { ctx.strokeStyle = STC[ks.includes('knock') ? 'knock' : 'stagger']; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < 2; i++) { const sx = x + (i ? 1 : -1) * 18 * sc; ctx.moveTo(sx, bodyY - 10); ctx.lineTo(sx + 4, bodyY - 2); ctx.lineTo(sx - 4, bodyY + 4); ctx.lineTo(sx, bodyY + 12); } ctx.stroke(); }
      if (ks.includes('fear')) { ctx.font = '800 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = STC.fear; ctx.fillText('!!', x - 18 * sc, ty + 8 + Math.sin(t * 0.03) * 2); }

      const bw = 34 * Math.min(sc, 1.6), bx = x - bw / 2, by = ty - 10;
      const k = Math.max(0, Math.min(1, u.hp / u.maxHp));
      const shield = u.st.reduce((a, s) => a + (s.shield > 0 ? s.shield : 0), 0);
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = k > 0.5 ? col : k > 0.25 ? '#fbbf24' : '#f43f5e'; ctx.fillRect(bx, by, bw * k, 5);
      if (shield > 0) { ctx.fillStyle = 'rgba(125,211,252,.9)'; const sw = Math.min(bw, bw * shield / u.maxHp); ctx.fillRect(bx, by, sw, 2); }
      if (u.team < 2) { ctx.font = '700 10px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(u.ch.name, x, ty - 12); ctx.fillStyle = col; ctx.fillText(u.ch.name, x, ty - 12); }
      if (u.carry && u.carry.length) {
        const n = battle.coreSlots(u); ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,.85)';
        for (let i = 0; i < n; i++) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(bx + bw + 6 + i * 7, by + 2.5, 3, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      if (u.depProg > 0) {
        const cx = x, cy = ty - 30; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,32,.85)'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.stroke();
        ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(cx, cy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, u.depProg)); ctx.stroke(); ctx.shadowBlur = 0;
      }
      const lb = deb.filter(s => s.name).slice(0, 3);
      ctx.font = '800 11px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lb.forEach((s, i) => {
        const c = STC[kindOf(s)] || '#fda4af', tx = s.name + ' ' + (s.dur * CONFIG.battle.tickMs / 1000).toFixed(1), w = ctx.measureText(tx).width + 12, ly = ty - 32 - i * 16;
        ctx.fillStyle = 'rgba(8,12,32,.82)'; rrect(x - w / 2, ly - 7, w, 14, 4); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = c; ctx.fillText(tx, x, ly + 0.5);
      });
    }
    ctx.restore();
  }

  /* ---------- 좌우 선수 패널 ---------- */
  function nickOf(u) {
    const sl = Number(u.id.split('-')[1]) || 0, tm = battle.teams[u.team], md = tm && tm.moods && tm.moods[sl];
    if (md && md.nick) return md.nick;
    const M = typeof Game !== 'undefined' ? Game.match : null;
    if (M && u.team === M.pIdx && Game.G && Game.G.club && Game.G.club.lineup) { const id = Game.G.club.lineup.filter(Boolean)[sl], p = id && Pros.get(Game.G, id); if (p && p.nick) return p.nick; }
    return '';
  }
  function fitText(str, maxW, size, weight) {
    let sz = size; ctx.font = weight + ' ' + sz + 'px "Noto Sans KR", sans-serif';
    while (sz > 8 && ctx.measureText(str).width > maxW) { sz--; ctx.font = weight + ' ' + sz + 'px "Noto Sans KR", sans-serif'; }
    while (str.length > 1 && ctx.measureText(str + '…').width > maxW && ctx.measureText(str).width > maxW) str = str.slice(0, -1);
    return str;
  }
  function drawSide(t) {
    slots = [];
    const A = CONFIG.battle.arena, H0 = A.h * SC, bw = 64, bh = 90, fz = bw - 10, BLK = bh + 27;      // 카드 한 장의 설계 크기(이름 포함 높이 BLK) — 아래에서 배율(cs)로 키워서 그림
    const side = PAD.l >= PAD.t || PAD.l >= 200;      // 가로 화면: 맵 좌우에 세로로 · 세로 화면: 맵 위/아래에 가로로
    const place = (team, i, n) => {
      if (side) {
        const cs = Math.max(1, Math.min(2.8, (PAD.l - 44) / (bw + 8), (H0 / n - 14) / BLK));
        const X = team ? cv.width - PAD.r + 22 : PAD.l - bw * cs - 22, cy = PAD.t + (i + 0.5) * H0 / n;
        return { cs, X, Y: cy - BLK * cs / 2 + 27 * cs };
      }
      const cell = (cv.width - STAGE.side * 2) / n, y0 = team ? PAD.t + H0 + 16 : 92, y1 = team ? cv.height - 16 : PAD.t - 16, bandH = Math.max(40, y1 - y0);
      const cs = Math.max(0.8, Math.min(2.8, (cell - 18) / bw, bandH / BLK));
      return { cs, X: STAGE.side + (i + 0.5) * cell - bw * cs / 2, Y: y0 + (bandH - BLK * cs) / 2 + 27 * cs };
    };
    [0, 1].forEach(team => {
      const us = battle.units.filter(u => u.team === team && !u.struct).sort((a, b) => (a.id < b.id ? -1 : 1));
      us.forEach((u, i) => {
        if (u._nk === undefined) u._nk = nickOf(u);
        const pl = place(team, i, us.length), cs = pl.cs, bx = pl.X / cs, by = pl.Y / cs, col = tcol(team), mine = !!battle.manual[team], dead = !u.alive;
        const rdy = mine && running && battle.ultReady(u); if (rdy && !u._rd) Sound.play('ultReady'); u._rd = !!rdy;
        ctx.save(); ctx.scale(cs, cs); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        const main = u._nk || u.ch.name; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.fillStyle = dead ? '#94a3b8' : col;
        const mt = fitText(main, bw, 12, 800), ny = u._nk ? by - 13 : by - 5;
        ctx.strokeText(mt, bx + bw / 2, ny); ctx.fillText(mt, bx + bw / 2, ny);
        if (u._nk) { ctx.fillStyle = '#cbd5e1'; ctx.font = '700 9px "Noto Sans KR", sans-serif'; ctx.strokeText(u.ch.name, bx + bw / 2, by - 3); ctx.fillText(u.ch.name, bx + bw / 2, by - 3); }
        ctx.globalAlpha = dead ? 0.5 : 1;
        if (rdy) { ctx.shadowColor = '#fde047'; ctx.shadowBlur = 8 + 6 * Math.sin(t * 0.012); }
        ctx.fillStyle = 'rgba(8,12,32,.9)'; rrect(bx, by, bw, bh, 5); ctx.fill();
        ctx.strokeStyle = rdy ? '#fde047' : col; ctx.lineWidth = rdy ? 2.5 : 1.5; ctx.stroke(); ctx.shadowBlur = 0;
        const im = spriteOf(u);
        if (im) { const sh = 32, sw = sh * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, bx + bw / 2 - sw / 2, by + 3, sw, sh); }
        if (mine) { ctx.fillStyle = rdy ? '#fde047' : '#64748b'; ctx.font = '800 9px Orbitron, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(i + 1), bx + 4, by + 12); ctx.textAlign = 'center'; }
        const kx = bx + 5, hy = by + 40, k = clamp(u.hp / u.maxHp, 0, 1), shield = u.st.reduce((a, s) => a + (s.shield > 0 ? s.shield : 0), 0);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(kx, hy, fz, 11);
        ctx.fillStyle = k > 0.5 ? col : k > 0.25 ? '#fbbf24' : '#f43f5e'; ctx.fillRect(kx, hy, fz * k, 11);
        if (shield > 0) { ctx.fillStyle = 'rgba(125,211,252,.9)'; ctx.fillRect(kx, hy, Math.min(fz, fz * shield / u.maxHp), 3); }
        ctx.font = '700 9px Orbitron, sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.fillStyle = '#fff'; ctx.strokeText(String(Math.ceil(u.hp)), bx + bw / 2, hy + 9); ctx.fillText(String(Math.ceil(u.hp)), bx + bw / 2, hy + 9);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(kx, by + 54, fz, 6);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(kx, by + 54, fz * clamp(u.mp / u.mpMax, 0, 1), 6);
        const up = clamp(1 - u.ultCd / (u.f.ult.cd * 1000 / CONFIG.battle.tickMs), 0, 1);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(kx, by + 63, fz, 8);
        ctx.fillStyle = rdy || up >= 1 ? '#fde047' : '#a78bfa'; ctx.fillRect(kx, by + 63, fz * up, 8);
        ctx.font = '800 7px "Noto Sans KR", sans-serif'; ctx.lineWidth = 2; ctx.fillStyle = '#fff'; ctx.strokeText(up >= 1 ? '궁극기 준비' : '궁극기', bx + bw / 2, by + 70); ctx.fillText(up >= 1 ? '궁극기 준비' : '궁극기', bx + bw / 2, by + 70);
        if (u.gauge && u.gauge.max) { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(kx, by + 75, fz, 6); ctx.fillStyle = u.gauge.color || '#fbbf24'; ctx.fillRect(kx, by + 75, fz * clamp(u.gauge.val / u.gauge.max, 0, 1), 6); }
        if (dead) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(8,12,32,.7)'; rrect(bx, by, bw, bh, 5); ctx.fill(); ctx.fillStyle = '#fda4af'; ctx.font = '800 10px "Noto Sans KR", sans-serif'; ctx.fillText('재출격', bx + bw / 2, by + bh / 2 - 2); ctx.fillText(Math.max(0, Math.ceil((u.respawnAt - battle.t) * CONFIG.battle.tickMs / 1000)) + '초', bx + bw / 2, by + bh / 2 + 11); }
        ctx.restore();
        slots.push({ id: u.id, x: pl.X, y: pl.Y - 27 * cs, w: bw * cs, h: BLK * cs, mine, rdy });
      });
    });
  }

  /* ---------- 이펙트 렌더 ---------- */
  /* 스킬·공격 이펙트 연하게: 투명도 · 선 굵기 · 번짐(glow) 배율 (1 = 원래대로, 작을수록 연하고 가늘게) */
  const FX_ALPHA = 0.55, FX_LINE = 0.55, FX_GLOW = 0.35;
  function drawFx(t) {
    fx = fx.filter(f => t - f.t0 < f.dur);
    for (const f of fx) {
      if (t < f.t0) continue;
      const k = Math.max(0, Math.min(1, (t - f.t0) / f.dur)), ease = 1 - (1 - k) * (1 - k), fa = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4, C = f.color || '#fff';
      ctx.save();
      if (f.k === 'num') {
        ctx.globalAlpha = 1 - k * k; ctx.font = '800 ' + f.size + 'px Orbitron, "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const y = f.y - ease * 30; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(f.text, f.x, y); ctx.fillStyle = C; ctx.fillText(f.text, f.x, y);
      } else if (f.k === 'ring') {
        const r = (f.big ? 52 : 30) * ease + 6; ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (f.big ? 5 : 3.5) * FX_LINE); ctx.shadowColor = C; ctx.shadowBlur = (12) * FX_GLOW; ell(f.x, f.y, r, r * 0.6); ctx.stroke();
      } else if (f.k === 'dash') {
        const dx = f.x2 - f.x1, dy = f.y2 - f.y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, a = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
        ctx.strokeStyle = C; ctx.fillStyle = C; ctx.shadowColor = C; ctx.shadowBlur = (12) * FX_GLOW; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (f.kind === 'blink') {
          ctx.globalAlpha = (a * 0.8) * FX_ALPHA; ctx.lineWidth = Math.max(0.8, (3) * FX_LINE); ell(f.x1, f.y1 + 20, 22 * (1 - k * 0.6), 9 * (1 - k * 0.6)); ctx.stroke(); ell(f.x2, f.y2 + 20, 10 + 22 * ease, 4 + 9 * ease); ctx.stroke();
          ctx.setLineDash([4, 8]); ctx.lineWidth = Math.max(0.8, (2) * FX_LINE); ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
        } else {
          ctx.globalAlpha = (a * 0.28) * FX_ALPHA; ctx.lineWidth = Math.max(0.8, (16) * FX_LINE); ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
          ctx.globalAlpha = (a * 0.9) * FX_ALPHA; ctx.lineWidth = Math.max(0.8, (3) * FX_LINE); ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
          const n = Math.max(1, Math.floor(d / 34)); ctx.lineWidth = Math.max(0.8, (3.5) * FX_LINE); ctx.beginPath();
          for (let i = 1; i <= n; i++) { const p = d * i / (n + 1), cx = f.x1 + ux * p, cy = f.y1 + uy * p; ctx.moveTo(cx - ux * 8 - uy * 7, cy - uy * 8 + ux * 7); ctx.lineTo(cx, cy); ctx.lineTo(cx - ux * 8 + uy * 7, cy - uy * 8 - ux * 7); }
          ctx.stroke(); ctx.lineWidth = Math.max(0.8, (3) * FX_LINE); ell(f.x1, f.y1 + 20, 16, 6); ctx.stroke(); ctx.globalAlpha = (a * 0.7) * FX_ALPHA; ell(f.x2, f.y2 + 20, 10 + 20 * ease, 4 + 8 * ease); ctx.stroke();
        }
      } else if (f.k === 'beam') {
        const len = Math.hypot(f.x2 - f.x1, f.y2 - f.y1), ang = Math.atan2(f.y2 - f.y1, f.x2 - f.x1);
        ctx.translate(f.x1, f.y1); ctx.rotate(ang);
        ctx.globalAlpha = (0.26 * fa) * FX_ALPHA; ctx.fillStyle = C; ctx.fillRect(0, -f.w / 2, len, f.w);
        ctx.globalAlpha = (0.95 * fa) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (2.5) * FX_LINE); ctx.shadowColor = C; ctx.shadowBlur = (10) * FX_GLOW; ctx.setLineDash([12, 7]); ctx.lineDashOffset = -t * 0.04; ctx.strokeRect(0, -f.w / 2, len, f.w); ctx.setLineDash([]);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(0.8, (4) * FX_LINE); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * Math.min(1, k * 4), 0); ctx.stroke();
      } else if (f.k === 'lock') {
        const a = f.a, b = f.b, x1 = a.x * SC, y1 = a.y * SC - 20, x2 = b.x * SC, y2 = b.y * SC - 20, sb = b.scale || 1;
        ctx.globalAlpha = (fa * 0.9) * FX_ALPHA; ctx.strokeStyle = C; ctx.fillStyle = C; ctx.shadowColor = C; ctx.shadowBlur = (10) * FX_GLOW; ctx.lineWidth = Math.max(0.8, (2.5) * FX_LINE);
        ctx.setLineDash([9, 6]); ctx.lineDashOffset = -k * 120; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = Math.max(0.8, (3) * FX_LINE); const rs = 1.5 - 0.5 * Math.min(1, k * 3); brk(x2, y2 - 4, 18 * sb * rs, 26 * sb * rs, 8);
        ell(x2, b.y * SC + 2, 20 * sb * rs, 8 * sb * rs); ctx.stroke(); ctx.beginPath(); ctx.arc(x2, y2 - 4, 3, 0, 7); ctx.fill();
      } else if (f.k === 'mark') {
        const b = f.b, sb = b.scale || 1, s2 = 1.4 - 0.4 * ease; ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.strokeStyle = C; ctx.shadowColor = C; ctx.shadowBlur = (10) * FX_GLOW; ctx.lineWidth = Math.max(0.8, (3) * FX_LINE);
        brk(b.x * SC, b.y * SC - 24, 17 * sb * s2, 25 * sb * s2, 7);
      } else if (f.k === 'trail') {
        ctx.globalAlpha = (0.9 * (1 - k)) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, ((f.w || 4) * (1 - k * 0.5)) * FX_LINE); ctx.lineCap = 'round'; ctx.shadowColor = C; ctx.shadowBlur = (10) * FX_GLOW;
        ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      } else if (f.k === 'aoe') {
        const r = f.r;
        ctx.fillStyle = C; ctx.globalAlpha = (0.22 * fa) * FX_ALPHA; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill();
        ctx.globalAlpha = (0.95 * fa) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (3.5) * FX_LINE); ctx.shadowColor = C; ctx.shadowBlur = (14) * FX_GLOW; ctx.setLineDash([12, 7]); ctx.lineDashOffset = -t * 0.03; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = (0.6 * (1 - k)) * FX_ALPHA; ctx.lineWidth = Math.max(0.8, (2) * FX_LINE); ctx.beginPath(); ctx.arc(f.x, f.y, r * ease, 0, 7); ctx.stroke();
      } else if (f.k === 'cone') {
        ctx.fillStyle = C; ctx.globalAlpha = (0.3 * fa) * FX_ALPHA; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.r, f.dir - f.half, f.dir + f.half); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = (0.95 * fa) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (3) * FX_LINE); ctx.shadowColor = C; ctx.shadowBlur = (12) * FX_GLOW; ctx.stroke();
        ctx.globalAlpha = (0.6 * (1 - k)) * FX_ALPHA; ctx.lineWidth = Math.max(0.8, (2) * FX_LINE); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * ease, f.dir - f.half, f.dir + f.half); ctx.stroke();
      } else if (f.k === 'bolt') {
        ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = Math.max(0.8, (4) * FX_LINE); ctx.lineJoin = 'round'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = (16) * FX_GLOW;
        ctx.beginPath(); let bx = f.x, by = f.y - 140; ctx.moveTo(bx, by);
        for (let i = 1; i <= 7; i++) { bx = f.x + (HASH(i + f.x, f.t0 % 97) - 0.5) * 24 * (i < 7 ? 1 : 0); by = f.y - 140 + i * 20; ctx.lineTo(bx, by); }
        ctx.stroke(); ctx.fillStyle = '#fef9c3'; ctx.globalAlpha = (0.5 * (1 - k)) * FX_ALPHA; ctx.beginPath(); ctx.arc(f.x, f.y, 22 * ease + 6, 0, 7); ctx.fill();
      } else if (f.k === 'star') {
        const R = 30 * (1 - k * 0.3), r = R * 0.28; ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.fillStyle = '#fde047'; ctx.shadowColor = '#fde047'; ctx.shadowBlur = (14) * FX_GLOW;
        ctx.translate(f.x, f.y); ctx.rotate(k * 1.4); ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = Math.PI / 4 * i, rr = i % 2 ? r : R; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      } else if (f.k === 'proj') {
        const x = lerp(f.x1, f.x2, k), y = lerp(f.y1, f.y2, k), ang = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.strokeStyle = C; ctx.fillStyle = C; ctx.shadowColor = C; ctx.shadowBlur = (16) * FX_GLOW; ctx.lineCap = 'round';
        if (/arrow|bolt|dart|needle|beam|xbow/.test(f.kind)) {
          ctx.lineWidth = Math.max(0.8, (4) * FX_LINE); ctx.beginPath(); ctx.moveTo(x - ca * 22, y - sa * 22); ctx.lineTo(x, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + ca * 5, y + sa * 5); ctx.lineTo(x - ca * 5 - sa * 5, y - sa * 5 + ca * 5); ctx.lineTo(x - ca * 5 + sa * 5, y - sa * 5 - ca * 5); ctx.closePath(); ctx.fill();
        } else {
          for (let i = 1; i <= 5; i++) { ctx.globalAlpha = (0.5 / i) * FX_ALPHA; ctx.beginPath(); ctx.arc(x - ca * i * 8, y - sa * i * 8, Math.max(1.5, 7 - i), 0, 7); ctx.fill(); }
          ctx.globalAlpha = (1) * FX_ALPHA; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = (0.8) * FX_ALPHA; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
        }
      } else if (f.k === 'shard') {
        ctx.fillStyle = C; ctx.shadowColor = C; ctx.shadowBlur = (8) * FX_GLOW; ctx.globalAlpha = (1 - k) * FX_ALPHA;
        for (let i = 0; i < f.n; i++) { const a = HASH(i, f.t0 % 97) * 6.283, d = f.d * (0.35 + 0.65 * HASH(i + 5, f.t0 % 89)) * ease; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.6 - Math.sin(k * Math.PI) * 14, (1 - k) * f.s + 1.5, 0, 7); ctx.fill(); }
      } else if (f.k === 'wave') {
        const r = f.r * (0.3 + 0.7 * ease); ctx.fillStyle = C; ctx.globalAlpha = (0.28 * (1 - k)) * FX_ALPHA; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill();
        ctx.globalAlpha = (0.9 * (1 - k)) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (4) * FX_LINE); ctx.shadowColor = C; ctx.shadowBlur = (14) * FX_GLOW; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.stroke();
      } else if (f.k === 'el') {
        const n = f.n, bg = f.big ? 1.5 : 1, h1 = i => HASH(i + 3, f.t0 % 97), h2 = i => HASH(i + 11, f.t0 % 89), PI2 = Math.PI * 2;
        ctx.fillStyle = C; ctx.strokeStyle = C; ctx.shadowColor = C; ctx.shadowBlur = 8 * FX_GLOW; ctx.globalAlpha = (1 - k * k) * FX_ALPHA; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const dia = (x, y, sz, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.55, 0); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.restore(); };
        const zig = (x1, y1, x2, y2, seg, amp, w) => { const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); for (let i = 1; i < seg; i++) { const j = (HASH(i * 3 + 1, f.t0 % 71) - 0.5) * amp; ctx.lineTo(x1 + dx * i / seg + nx * j, y1 + dy * i / seg + ny * j); } ctx.lineTo(x2, y2); ctx.stroke(); };
        switch (f.kind) {
          case 'ember':          // 불씨가 위로 흩날림
            for (let i = 0; i < n * bg; i++) { const a = h1(i) * PI2, r = 14 * bg * h2(i), x = f.x + Math.cos(a) * r * ease, y = f.y - 6 - ease * (16 + 22 * h2(i)) + Math.sin(a) * r * 0.3; ctx.fillStyle = i % 3 ? C : '#fde68a'; ctx.beginPath(); ctx.arc(x, y, (1 - k) * (2.6 * bg) + 0.8, 0, 7); ctx.fill(); }
            break;
          case 'frost':          // 얼음 결정이 사방으로
            for (let i = 0; i < n * bg; i++) { const a = h1(i) * PI2, r = (12 + 20 * h2(i)) * bg * ease; dia(f.x + Math.cos(a) * r, f.y - 6 + Math.sin(a) * r * 0.6, (1 - k) * (3 + 3 * h2(i + 4)) * bg + 1, a); }
            if (f.big) { ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 26 * ease, 11 * ease, 0, 0, 7); ctx.stroke(); }
            break;
          case 'spark':          // 사방으로 튀는 전기 가지
            for (let i = 0; i < n; i++) { const a = h1(i) * PI2, r0 = 4, r1 = (10 + 14 * h2(i)) * bg * (0.4 + 0.6 * ease); zig(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0, f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1, 4, 7, 2); }
            break;
          case 'arc':            // 두 지점을 잇는 번개
            ctx.globalAlpha = (1 - k) * FX_ALPHA; zig(f.x, f.y, f.x2, f.y2, 8, 14, 3); ctx.strokeStyle = '#fff'; zig(f.x, f.y, f.x2, f.y2, 8, 10, 1.4);
            break;
          case 'drip':           // 물방울이 떨어져 파문
            for (let i = 0; i < n; i++) { const x = f.x + (h1(i) - 0.5) * 24, y = f.y - 26 + Math.min(1, ease * 1.4) * (26 + 8 * h2(i)); ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x - 2, y - 1); ctx.lineTo(x + 2, y - 1); ctx.closePath(); ctx.fill(); }
            if (k > 0.35) { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 16 * ease, 6 * ease, 0, 0, 7); ctx.stroke(); }
            break;
          case 'gust': {         // 휘어지는 바람결
            const dx = f.x2 - f.x, dy = f.y2 - f.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
            for (let j = -1; j <= 1; j++) { ctx.lineWidth = 1.8; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 0.05; ctx.beginPath(); ctx.moveTo(f.x + nx * j * 5, f.y + ny * j * 5); ctx.quadraticCurveTo(f.x + dx / 2 + nx * (14 + j * 6), f.y + dy / 2 + ny * (14 + j * 6), f.x2, f.y2); ctx.stroke(); }
            ctx.setLineDash([]); break; }
          case 'rock':           // 파편이 튀고 먼지 고리
            for (let i = 0; i < n * bg; i++) { const x = f.x + (h1(i) - 0.5) * 34 * bg * ease, y = f.y + 4 - Math.sin(Math.min(1, k * 1.2) * Math.PI) * (10 + 18 * h2(i)); ctx.save(); ctx.translate(x, y); ctx.rotate(k * 4 + i); ctx.fillRect(-2.5, -2.5, 5 * (0.5 + h2(i + 2)), 4); ctx.restore(); }
            ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, 20 * bg * ease, 8 * bg * ease, 0, 0, 7); ctx.stroke();
            break;
          case 'spore':          // 독 방울이 떠오름
            for (let i = 0; i < n * bg; i++) { const x = f.x + (h1(i) - 0.5) * 28 * bg, y = f.y - 4 - ease * (14 + 20 * h2(i)), r = 2 + 3 * h2(i + 3); ctx.globalAlpha = (1 - k) * 0.5 * FX_ALPHA; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
            break;
          case 'void':           // 안으로 빨려드는 어둠 소용돌이
            for (let i = 0; i < n * bg; i++) { const a = h1(i) * PI2 + k * 5, r = (30 * bg) * (1 - ease) + 3 + 6 * h2(i); ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.6, 2.2 * bg * (1 - k) + 0.8, 0, 7); ctx.fill(); }
            ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(f.x, f.y, 26 * bg * (1 - ease) + 4, 11 * bg * (1 - ease) + 2, 0, 0, 7); ctx.stroke();
            break;
          case 'flare':          // 별빛 광선
            for (let i = 0; i < 6 + (f.big ? 4 : 0); i++) { const a = PI2 / (6 + (f.big ? 4 : 0)) * i + k * 0.6, r0 = 5, r1 = (14 + 16 * (i % 2)) * bg * ease + r0; ctx.lineWidth = i % 2 ? 1.4 : 2.4; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.8); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.8); ctx.stroke(); }
            ctx.globalAlpha = (1 - k) * 0.4 * FX_ALPHA; ctx.beginPath(); ctx.arc(f.x, f.y, 10 * bg * (1 - k * 0.5), 0, 7); ctx.fill();
            break;
          case 'warp':           // 안쪽으로 조여드는 궤도 고리
            for (let j = 0; j < 3; j++) { const r = (20 * bg) * (1 - ease) * (1 + j * 0.3) + 4; ctx.lineWidth = 1.6; ctx.globalAlpha = (1 - k) * (0.9 - j * 0.25) * FX_ALPHA; ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r * 0.55, (j - 1) * 0.5, 0, 7); ctx.stroke(); }
            break;
          case 'glitch':         // 어긋나는 사각 조각 + 줄무늬
            for (let i = 0; i < n * bg; i++) { const x = f.x + (h1(i) - 0.5) * 36 * bg, y = f.y - 20 + h2(i) * 26, w = 5 + 12 * h2(i + 3); ctx.fillStyle = i % 2 ? C : '#e0f2fe'; ctx.globalAlpha = (h1(i + 8) > k ? 0.85 : 0) * (1 - k) * FX_ALPHA; ctx.fillRect(x, y, w, 2.4); }
            break;
          case 'gash':           // 사선 베기 자국
            for (let j = 0; j < 3; j++) { const o = (j - 1) * 6, p = Math.min(1, k * 4 - j * 0.15); if (p > 0) { ctx.lineWidth = 3.2 - j * 0.6; ctx.beginPath(); ctx.moveTo(f.x - 15 + o, f.y - 20 - 8); ctx.lineTo(f.x - 15 + o + 30 * p, f.y - 20 - 8 + 28 * p); ctx.stroke(); } }
            break;
          case 'impact':         // 충격 고리 + 방사선
            ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(f.x, f.y, 24 * bg * ease + 4, 10 * bg * ease + 2, 0, 0, 7); ctx.stroke();
            for (let i = 0; i < 8; i++) { const a = PI2 / 8 * i + 0.4, r0 = 14 * bg * ease + 4, r1 = r0 + 8 * bg; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.6); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.6); ctx.stroke(); }
            break;
          case 'steam':          // 위로 번지는 증기
            for (let i = 0; i < n; i++) { const x = f.x + (h1(i) - 0.5) * 26, y = f.y - 4 - ease * (18 + 20 * h2(i)), r = 4 + 8 * ease * (0.5 + h2(i + 2)); ctx.globalAlpha = (1 - k) * 0.32 * FX_ALPHA; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
            break;
        }
      } else if (f.k === 'burst') {
        const n = f.big ? 10 : 6, r0 = (f.big ? 8 : 5) + 4 * ease, r1 = (f.big ? 26 : 16) * ease + r0;
        ctx.globalAlpha = (1 - k) * FX_ALPHA; ctx.strokeStyle = C; ctx.lineWidth = Math.max(0.8, (f.big ? 3 : 2) * FX_LINE); ctx.lineCap = 'round'; ctx.shadowColor = C; ctx.shadowBlur = (8) * FX_GLOW; ctx.beginPath();
        for (let i = 0; i < n; i++) { const a = Math.PI * 2 / n * i + f.t0 * 0.001; ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ---------- 2대2 투기장: 빈 맵 + 따라다니는 카메라 ---------- */
  const STARS = Array.from({ length: 70 }, (_, i) => { const h = k => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; return { x: h(1), y: h(2), r: 0.6 + h(3) * 1.6, p: 0.15 + h(4) * 0.5, tw: h(5) * 6 }; });
  /* 원형 경기장: 반지름은 현재 맵의 짧은 변 기준 · 시간이 지나면 ring 설정대로 줄어듦 */
  const ringR0 = () => battle.ringR0();      // 원형 경기장 반지름은 battle.js 가 관리
  const ringR = t => battle.ringR(t);
  const spawnX = team => AR().w / 2 + (team ? 1 : -1) * ringR0() * 0.82;
  function buildDuelFloor() {
    const A = AR(), W = A.w * SC, H = A.h * SC, R = ringR0() * SC, cx = W / 2, cy = H / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    const bg = g.createRadialGradient(cx, cy, 40, cx, cy, R); bg.addColorStop(0, '#16224a'); bg.addColorStop(0.55, '#0c1330'); bg.addColorStop(1, '#070a1c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const tl = g.createLinearGradient(cx - R, 0, cx + R, 0); tl.addColorStop(0, 'rgba(94,231,255,.16)'); tl.addColorStop(0.5, 'rgba(0,0,0,0)'); tl.addColorStop(1, 'rgba(255,110,199,.16)');
    g.fillStyle = tl; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(150,180,255,.07)'; g.lineWidth = 1; const gs = 60;
    for (let x = gs; x < W; x += gs) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = gs; y < H; y += gs) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(150,180,255,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - R * 0.9); g.lineTo(cx, cy + R * 0.9); g.stroke();
    [[0, '#5ee7ff'], [1, '#ff6ec7']].forEach(([team, col]) => {
      g.strokeStyle = col; g.globalAlpha = 0.28; g.lineWidth = 3;
      for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(spawnX(team) * SC, cy, k * 20, 0, 7); g.stroke(); }
      g.globalAlpha = 1;
    });
    g.restore();
    const eg = g.createLinearGradient(cx - R, 0, cx + R, 0); eg.addColorStop(0, '#5ee7ff'); eg.addColorStop(0.5, '#a78bfa'); eg.addColorStop(1, '#ff6ec7');
    g.strokeStyle = eg; g.lineWidth = 8; g.shadowColor = '#a78bfa'; g.shadowBlur = 24;
    g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.stroke();
    return c;
  }
  function drawDuelRune(t) {
    const A = AR(), cx = A.w * SC / 2, cy = A.h * SC / 2, a = t * 0.00035;
    ctx.save(); ctx.translate(cx, cy); const rf = Math.min(1, ringR0() * SC / 230); ctx.scale(rf, rf); ctx.lineWidth = 2;
    [[150, '#a78bfa', 0.22, 1], [210, '#5ee7ff', 0.14, -0.7], [90, '#ff6ec7', 0.16, 1.6]].forEach(([r, col, al, sp]) => {
      ctx.save(); ctx.rotate(a * sp * 3); ctx.strokeStyle = col; ctx.globalAlpha = al + 0.05 * Math.sin(t * 0.0016 + r); ctx.setLineDash([r * 0.5, r * 0.25, 6, r * 0.2]);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.restore();
    });
    ctx.globalAlpha = 0.12; ctx.strokeStyle = '#c7d2fe'; ctx.rotate(-a * 2);
    for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(60, 35); ctx.stroke(); }
    ctx.restore();
  }
  function renderDuel(alpha, t) {
    const A = AR(), W = cv.width, H = cv.height;
    if (!floorCv) floorCv = buildDuelFloor();
    const us = battle.units.filter(u => u.team < 2 && !u.struct && u.alive);
    const fit = Math.min(W / (A.w * SC), H / (A.h * SC));
    let tx = A.w / 2, ty = A.h / 2, tz = fit;
    if (us.length) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      us.forEach(u => { const x = lerp(u.px, u.x, alpha), y = lerp(u.py, u.y, alpha); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      const vw = Math.max(78, x1 - x0 + 46), vh = Math.max(52, y1 - y0 + 46);
      tz = clamp(Math.min(W / (vw * SC), H / (vh * SC)), fit, 1.7); tx = (x0 + x1) / 2; ty = (y0 + y1) / 2 - 2;
    }
    if (!cam) cam = { x: tx, y: ty, z: tz };
    const k = fast ? 1 : 0.07; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
    const hw = W / (2 * cam.z * SC), hh = H / (2 * cam.z * SC), m = 8;
    cam.x = clamp(cam.x, Math.min(A.w / 2, hw - m), Math.max(A.w / 2, A.w - hw + m)); cam.y = clamp(cam.y, Math.min(A.h / 2, hh - m), Math.max(A.h / 2, A.h - hh + m));
    ctx.fillStyle = '#04060f'; ctx.fillRect(0, 0, W, H);
    const nb = ctx.createRadialGradient(W * 0.2, H * 0.15, 0, W * 0.2, H * 0.15, W * 0.6); nb.addColorStop(0, 'rgba(94,231,255,.10)'); nb.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = nb; ctx.fillRect(0, 0, W, H);
    const nb2 = ctx.createRadialGradient(W * 0.85, H * 0.9, 0, W * 0.85, H * 0.9, W * 0.55); nb2.addColorStop(0, 'rgba(255,110,199,.10)'); nb2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = nb2; ctx.fillRect(0, 0, W, H);
    STARS.forEach(s => { const px = ((s.x * W - cam.x * SC * cam.z * s.p) % W + W) % W, py = ((s.y * H - cam.y * SC * cam.z * s.p) % H + H) % H; ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.002 + s.tw); ctx.fillStyle = '#cfe0ff'; ctx.fillRect(px, py, s.r, s.r); });
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x * SC, -cam.y * SC);
    ctx.drawImage(floorCv, 0, 0); drawDuelRune(t);
    const r0 = ringR0() * SC, r1 = ringR(battle.t) * SC, ox = A.w * SC / 2, oy = A.h * SC / 2;
    if (r1 < r0 - 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, r0 - 4, 0, 7); ctx.arc(ox, oy, r1, 0, 7); ctx.fillStyle = 'rgba(90,8,40,.6)'; ctx.fill('evenodd');
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 4; ctx.shadowColor = '#fb7185'; ctx.shadowBlur = 14; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -t * 0.03;
      ctx.beginPath(); ctx.arc(ox, oy, r1, 0, 7); ctx.stroke(); ctx.restore();
    }
    drawZones(t);
    const items = battle.units.map(u => ({ y: u.y * SC, draw: () => drawUnit(u, alpha, t) }));
    battle.map.obstacles.forEach(o => items.push({ y: obsY(o), draw: () => drawObstacle(o) }));      // 소환 구조물(spawnStruct)은 장애물 목록에 들어 있어서 여기서 그려야 보임
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    drawFx(t);
    ctx.restore();
  }

  /* ---------- 3대3 카메라: 싸움이 벌어지는 곳으로 확대 · 시점 이동 (2대2 투기장과 같은 방식) ----------
     CONFIG.battle.cam 으로 조절: on(끄면 예전처럼 맵 전체) · mode 'fight' = 가장 가까이 맞붙은 적끼리와 그 주변 유닛에 맞춤 / 'all' = 살아 있는 유닛 전부 · zmax 최대 확대 · pad 유닛 둘레 여유 · minW/minH 최소 화면 크기(맵 단위) · focus 맞붙은 곳 주변 몇 칸까지 함께 비출지 · follow 따라가는 속도(0~1) */
  const CAMC = () => Object.assign({ on: true, mode: 'fight', zmax: 1.6, pad: 40, minW: 90, minH: 60, focus: 40, follow: 0.07 }, (CONFIG.battle && CONFIG.battle.cam) || {});
  function camBox(alpha, C) {
    const us = battle.units.filter(u => !u.struct && u.alive && !battle.gone(u) && u.team <= 2); if (!us.length) return null;
    const pos = u => ({ x: lerp(u.px, u.x, alpha), y: lerp(u.py, u.y, alpha) });
    let set = us;
    if (C.mode === 'fight') {
      let best = null, bd = 1e9;
      for (const p of us) if (p.team === 0) for (const q of us) if (q.team === 1) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = [p, q]; } }
      if (best) { const cx = (best[0].x + best[1].x) / 2, cy = (best[0].y + best[1].y) / 2; set = us.filter(u => Math.hypot(u.x - cx, u.y - cy) <= C.focus + bd / 2); }
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    set.forEach(u => { const q = pos(u); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
    return { x0, y0, x1, y1 };
  }
  /* 카메라를 한 걸음 옮기고, 확대 중이면 true — 이때 맵 영역만 잘라서 확대해 그림 */
  function stepCam(alpha) {
    const A = AR(), C = CAMC(); if (!C.on) { cam = null; return false; }
    let tx = A.w / 2, ty = A.h / 2, tz = 1; const b = camBox(alpha, C);
    if (b) { const vw = Math.max(C.minW, b.x1 - b.x0 + C.pad), vh = Math.max(C.minH, b.y1 - b.y0 + C.pad); tz = clamp(Math.min(A.w / vw, A.h / vh), 1, C.zmax); tx = (b.x0 + b.x1) / 2; ty = (b.y0 + b.y1) / 2; }
    if (!cam) cam = { x: A.w / 2, y: A.h / 2, z: 1 };
    const k = fast ? 1 : C.follow; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
    const hw = A.w / (2 * cam.z), hh = A.h / (2 * cam.z); cam.x = clamp(cam.x, hw, A.w - hw); cam.y = clamp(cam.y, hh, A.h - hh);
    return cam.z > 1.004;
  }

  function render(alpha, t) {
    if (battle && battle.duel) return renderDuel(alpha, t);
    if (!staticCv) staticCv = buildStatic();
    ctx.drawImage(staticCv, 0, 0);
    if (!battle) return;
    const zoomed = stepCam(alpha);
    if (zoomed) {          // 맵 영역만 확대: 배경(바닥·도로)을 같은 배율로 다시 깔고 그 위에 유닛·효과를 그림
      const A = AR(), fw = A.w * SC, fh = A.h * SC;
      ctx.save(); ctx.beginPath(); ctx.rect(PAD.l, PAD.t, fw, fh); ctx.clip();
      ctx.translate(PAD.l + fw / 2, PAD.t + fh / 2); ctx.scale(cam.z, cam.z); ctx.translate(-(PAD.l + cam.x * SC), -(PAD.t + cam.y * SC));
      ctx.drawImage(staticCv, 0, 0);
    }
    ctx.save(); ctx.translate(PAD.l, PAD.t);
    drawMapGround(t);
    if (battle.pt) drawPoint(t);
    drawZones(t);
    const items = battle.units.map(u => ({ y: u.y * SC, draw: () => drawUnit(u, alpha, t) }));
    battle.map.obstacles.forEach(o => items.push({ y: obsY(o), draw: () => drawObstacle(o) }));
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    drawFx(t);
    ctx.restore();
    if (zoomed) ctx.restore();
    drawScore();
    drawSide(t);
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(100, ts - last); last = ts;
    const tick = CONFIG.battle.tickMs;
    if (battle && running && !paused && !battle.over) {
      acc += dt * speed; let n = 0;
      while (acc >= tick && !battle.over && !battle.hold && n++ < 24) { battle.tick(); acc -= tick; }
      if (battle.hold) acc = 0;
      if (n >= 24) acc = 0;
    }
    render(battle && running && !battle.over ? Math.min(1, acc / tick) : 1, now());
    hudT += dt;
    if (hudT > 100) { hudT = 0; if (battle && hooks.hud) hooks.hud(battle); }
    if (battle && battle.over && running) {
      running = false;
      if (hooks.hud) hooks.hud(battle);
      endT = setTimeout(() => { if (hooks.end && battle) hooks.end(battle.res); }, fast ? 0 : 1100);
    }
  }

  return { mount, unmount, prepare, start, setSpeed, setPaused, skip, skipCmd, setSkipCmd, castUlt: id => (battle && running && !paused ? battle.castUlt(id) : { ok: false, msg: '경기 진행 중에만 사용할 수 있습니다.' }), get battle() { return battle; }, get running() { return running; } };
})();

