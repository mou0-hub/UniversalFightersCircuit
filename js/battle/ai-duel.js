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
    return { mode: best.mode, to: best.to, until: best.mode === 'retreat' ? this.t + Math.round(best.ret * TPS_()) : 0, score: bs, next: this.t + Math.max(1, Math.round(DT * TPS_())), sig: snaps.length };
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
  wrap('move', function (orig, u, t, d, enemies, allies) {
    const R = u.role, T = u.tac, TP = CONFIG.tactics.p, melee = (R.range || 6) < 10;
    if (!melee && (T.fight === 'support' || T.entry === 'support') && d > R.range) {          // 근접은 아군 곁에서 기다리지 않고 먼저 붙는다
      const a = this.assistTarget(u, allies);
      if (a && hyp(u.x - a.x, u.y - a.y) > TP.assistBase + TP.assistStep * T.fightL) { this.stepNav(u, a.x, a.y, hyp(u.x - a.x, u.y - a.y) - TP.assistBase); return; }
    }
    let want = melee ? Math.min(R.range * 0.9, Math.max(2.5, R.range * 0.8)) : R.range * 0.9;          // 근접이 사거리 밖에서 멈춰 평타를 못 치는 일이 없게(멈추는 거리 ≤ 사거리의 90%)
    if (T.act === 'rush') want = Math.max(3, R.range * (0.9 - 0.45 * T.actS));
    if (d <= want) { this.seekStep(u, t); return; }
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
