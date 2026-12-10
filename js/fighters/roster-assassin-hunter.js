/* fighters3.js — 암살자 6명 (31 크러쉬 · 32 바이저 · 33 다크나이트 · 34 셰도 · 35 레드후드 · 36 사신)
   구조/수치 조절 방법은 fighters.js 와 동일합니다. (스킬 안의 b.raw(u, 기본, 공격력계수, 주문력계수) 값을 고치면 됩니다)
   새로 쓰는 엔진 기능
   - 상태이상 '출혈'(config.js) : 받는 피해 +8%.  b.cc(u, 대상, 'bleed', 초)
   - 은신(stealth) 플래그 : 적의 타게팅/범위 스킬 대상에서 제외, 본인은 정상 행동. (battle.js hidden())
   - pierce 옵션/상태 : 보호막·피해감소 효과를 무시. (battle.js deal())
   새 파이터를 추가하려면 맨 아래 NEW 배열에 id 만 넣으면 도감/밴픽/AI 에 자동 반영됩니다. */

(() => {
  const FD = CONFIG.fighters;

  /* ---------- 도우미 ---------- */
  const { foeIn, anyIn, lineEnd, cone, ring, dashTo, lock, sit, weakFoe } = FKit;
  const hit = (b, u, e, type, raw, via, extra) => b.deal(u, e, { type, raw, via, skill: true, pierce: u.st.some(s => s.pierce), ...(extra || {}) });
  const slash = (b, x1, y1, x2, y2, w, color) => b.emit({ type: 'beam', x1, y1, x2, y2, w, color });
  const meleeBasic = { type: 'phys', atk: 1, ap: 0, proj: 'melee' };
  const bleeding = t => t.st.some(s => s.key === 'bleed');
  const bleed = (b, u, t, sec) => b.cc(u, t, 'bleed', sec);
  const missing = t => 1 - t.hp / t.maxHp;

  /* ================= 31. 크러쉬 ================= */
  FD.crush = {
    id: 'crush', name: '크러쉬', role: 'assassin', color: '#ef4444', title: '영혼을 수확하는 뼈톱 악마',
    concept: '"모가지를 따주마...큭큭"',
    stats: { hp: 860, mp: 240, aspd: 0.95, spd: 8.7, atk: 56, ap: 0, def: 29, res: 23, ten: 0.05, pen: 0.12, ls: 0.23, range: 6 },
    basic: meleeBasic, ai: { threat: 0.95, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['weak', 'back'] },
    look: { pal: { b: '#e7e5e4', B: '#a8a29e', r: '#dc2626', h: '#7f1d1d', k: '#111827', e: '#fde047', s: '#cbd5e1', S: '#64748b' },
      rows: [
        '..hh........hh..',
        '..hhh.bbbb.hhh..',
        '...hhbbbbbbhh...',
        '....bbbbbbbb....',
        '....bkkbbkkb....',
        '....bkebbekb....',
        '....bbbkkbbb....',
        '.....bkbkbkb....',
        '......bbbb....S.',
        '...rbbbbbbbr..sS',
        '..rrbBbBbBbrr.sS',
        '..r.bBbBbBb.r.sS',
        '....bbbbbbb..sS.',
        '.....bbkbb..sS..',
        '....bb..bb.sS...',
        '....bb..bb..S...',
        '...bbb..bbb.....',
        '...kkk..kkk.....'],
      weapon: '' },
    passive: { name: '집념', desc: '최근 6초 안에 자신에게 피해를 준 적에게 주는 피해가 20% 증가합니다.',
      onHurt(b, u, src, res) { if (src && res.dealt > 0) (u.mem.grudge = u.mem.grudge || {})[src.id] = b.t + b.sec(6); },
      dmgMul(b, u, t) { const g = u.mem.grudge; return g && g[t.id] > b.t ? 1.2 : 1; } },
    skills: [
      { id: 'cu_s1', name: '찢기', cost: 35, cd: 6, range: 9, sfx: 'aoe', desc: '전방의 적을 베어 피해를 주고 출혈시킵니다(4초, 받는 피해 +8%). 이미 출혈 중인 적에게는 치명 피해(×1.5)를 줍니다.', plan: foeIn(9),
        cast(b, u, pl) {
          const t = pl.t; cone(b, u, t, 11, 0.95, '#ef4444');
          b.inCone(b.foes(u), u, t.x, t.y, 11, 0.95).forEach(e => { const bl = bleeding(e); hit(b, u, e, 'phys', b.raw(u, 29, 1.02) * (bl ? 1.5 : 1), '찢기', { splash: true, crit: bl }); bleed(b, u, e, 4); });
        } },
      { id: 'cu_s2', name: '혈의각인', cost: 45, cd: 10, range: 24, move: true, sfx: 'dash', desc: '앞의 적에게 뛰어들어 뼈톱을 찍고 출혈시킨 뒤(5초) 원래 자리로 돌아옵니다. 출혈 중인 적에게는 치명 피해(×1.5)를 줍니다.', plan: foeIn(24),
        cast(b, u, pl) {
          const t = pl.t, ox = u.x, oy = u.y, e = dashTo(b, u, t, 24, 3); b.slide(u, e.x, e.y); lock(b, u, 0.45);
          const bl = bleeding(t); ring(b, t.x, t.y, 5, '#ef4444');
          hit(b, u, t, 'phys', b.raw(u, 50, 1.26) * (bl ? 1.5 : 1), '혈의각인', { crit: bl }); bleed(b, u, t, 5);
          b.later(0.45, bb => { if (u.alive && !bb.gone(u)) bb.blink(u, ox, oy); });
        } }
    ],
    ult: { id: 'cu_ult', name: '필살격', cd: 36, range: 30, move: true, sfx: 'dash', desc: '지정한 방향으로 돌진하며 경로의 적을 벱니다. 체력이 40% 이하인 적에게는 2배의 피해를 줍니다.',
      plan: weakFoe(30),
      cast(b, u, pl) {
        const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 34, -7); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 5, '#ef4444');
        b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.5).forEach(x => { const low = x.hp < x.maxHp * 0.4; hit(b, u, x, 'phys', b.raw(u, 90, 1.56) * (low ? 2 : 1), '필살격', { path: true, crit: low }); });
      } }
  };

  /* ================= 32. 바이저 ================= */
  FD.viser = {
    id: 'viser', name: '바이저', role: 'assassin', color: '#84cc16', title: '낫을 휘두르는 가시 괴생명체',
    concept: '"키야야아악!!!"',
    stats: { hp: 790, mp: 220, aspd: 1.0, spd: 9.0, atk: 50, ap: 0, def: 24, res: 20, ten: 0, pen: 0.12, ls: 0.21, range: 7 },
    basic: meleeBasic, ai: { threat: 0.9, style: { ult: 'open' } },
    tac: { act: ['rush', 'basic'], fight: ['solo'], aim: ['weak', 'carry'] },
    look: { pal: { g: '#65a30d', G: '#365314', l: '#bef264', y: '#fde047', k: '#0a0f08', w: '#e2e8f0', s: '#94a3b8', t: '#d9f99d' },
      rows: [
        '......GGGG......',
        '.....GggggG.....',
        '....GggggggG....',
        '....gyyggyygg...',
        '....gggkkggg....',
        '.....gkwkwkg....',
        '..t...gggg...t..',
        'w.t.GggggggG.t.w',
        'ww.tGgGggGgGt.ww',
        '.ww.gggggggg.ww.',
        '..ws.GggggG.sw..',
        '...s..gggggg..s.',
        '......gGggGg....',
        '.....gg....gg...',
        '.....gg....gg...',
        '....tgg....ggt..',
        '....ggg....ggg..',
        '...GGGG....GGGG.'],
      weapon: '' },
    passive: { name: '경고', desc: '주변(20)의 적이 적을수록 주는 피해가 늘어납니다. 1명: +20% / 2명: +10% / 3명 이상: 없음.',
      dmgMul(b, u, t) { const n = b.foes(u).filter(e => b.dist(u, e) <= 20).length; return n <= 1 ? 1.2 : n === 2 ? 1.1 : 1; },
      tick(b, u) { if (u.role.range !== u.f.stats.range && !u.st.some(s => s.key === 'vz_ult')) { u.role.range = u.f.stats.range; u.glow = null; } } },
    skills: [
      { id: 'vz_s1', name: '브레이크크루', cost: 35, cd: 6, range: 9, sfx: 'aoe', desc: '전방을 베어 피해를 줍니다. 대상이 잃은 체력에 비례해 피해가 최대 +90% 증가합니다.', plan: foeIn(9),
        cast(b, u, pl) {
          const t = pl.t; cone(b, u, t, 11, 1.0, '#a3e635');
          b.inCone(b.foes(u), u, t.x, t.y, 11, 1.0).forEach(e => hit(b, u, e, 'phys', b.raw(u, 26, 1.02) * (1 + 0.9 * missing(e)), '브레이크크루', { splash: true, crit: missing(e) > 0.6 }));
        } },
      { id: 'vz_s2', name: '무자비', cost: 45, cd: 10, range: 28, move: true, sfx: 'dash', desc: '주변에서 체력 비율이 가장 낮은 적에게 도약해 피해를 줍니다(잃은 체력 비례 최대 +70%). 착지 지점 주변의 적도 피해를 입습니다.',
        plan: weakFoe(28),
        cast(b, u, pl) {
          const t = pl.t, ox = u.x, oy = u.y, e = dashTo(b, u, t, 28, 2.5); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#a3e635'); ring(b, u.x, u.y, 7, '#a3e635');
          hit(b, u, t, 'phys', b.raw(u, 48, 1.2) * (1 + 0.7 * missing(t)), '무자비');
          b.inCircle(b.foes(u), u.x, u.y, 7).filter(x => x !== t).forEach(x => hit(b, u, x, 'phys', b.raw(u, 24, 0.6), '무자비', { splash: true }));
        } }
    ],
    ult: { id: 'vz_ult', name: '학살', cd: 38, range: 14, sfx: 'buff', desc: '7초간 사거리가 늘어나고 공격력·공격속도가 30% 증가합니다. 이 동안 모든 공격이 보호막과 피해감소 효과를 무시합니다.', plan: anyIn(14),
      cast(b, u) {
        u.role.range = u.f.stats.range + 4; u.glow = '#a3e635'; ring(b, u.x, u.y, 12, '#a3e635');
        b.buff(u, 'vz_ult', 7, { name: '학살', mul: { atk: 1.3, aspd: 1.3 }, f: { pierce: true, onEnd(bb, uu) { uu.role.range = uu.f.stats.range; uu.glow = null; } } });
      } }
  };

  /* ================= 33. 다크나이트 ================= */
  const wound = t => { const s = t.st.find(x => x.key === 'dk_wound'); return s ? s.stacks : 0; };
  FD.darkknight = {
    id: 'darkknight', name: '다크나이트', role: 'assassin', color: '#818cf8', title: '어둠에 잠식된 칼날',
    concept: '"인과를 끊어내겠어..."',
    stats: { hp: 880, mp: 250, aspd: 0.95, spd: 8.6, atk: 56, ap: 0, def: 29, res: 26, ten: 0.08, pen: 0.12, ls: 0.18, range: 6 },
    basic: meleeBasic, ai: { threat: 1.0, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['back', 'carry'] },
    look: { pal: { a: '#1e1b4b', A: '#312e81', p: '#6366f1', P: '#a5b4fc', k: '#05030d', e: '#f43f5e', s: '#4f46e5', S: '#c7d2fe' },
      rows: [
        '......aaaa......',
        '.....aAAAAa.....',
        '.....aAAAAa.....',
        '.....akeekak....',
        '.....aaaaaaa....',
        '....pAaaaaaAp...',
        '..ppAaaaaaaApp.S',
        '..pAaaAAAAaaAp.s',
        '...kaaAPPAaak.sS',
        '....aaaAAaaa.sS.',
        '....kaaaaaak.sS.',
        '.....aaaaaa..S..',
        '.....aa..aa..s..',
        '.....aa..aa.....',
        '....aAa..aAa....',
        '....aAa..aAa....',
        '...aaAa..aAaa...',
        '...kkkk..kkkk...'],
      weapon: '' },
    passive: { name: '어둠의상처', desc: '기본 공격이 적에게 상처를 1중첩 남깁니다(최대 5, 8초). 상처 5중첩인 적에게 스킬이 적중하면 상처를 모두 소모하고 적을 1초간 경직시킵니다.',
      onDealt(b, u, t, res, o) {
        if (o.noPassive || !t.alive) return;
        if (o.basic) { const n = Math.min(5, wound(t) + 1); b.buff(t, 'dk_wound', 8, { name: n >= 5 ? '상처 MAX' : '상처 ' + n, good: false, src: u, quiet: n < 5, f: { stacks: n } }); }
        else if (o.skill && wound(t) >= 5) { t.st = t.st.filter(s => s.key !== 'dk_wound'); b.cc(u, t, 'stagger', 1.0); }
      } },
    skills: [
      { id: 'dk3_s1', stack: { fn: wound, min: 5 }, name: '흑.참', cost: 40, cd: 6, range: 10, sfx: 'aoe', desc: '전방의 넓은 범위를 베어 피해를 줍니다. 적의 보호막과 피해감소 효과를 무시합니다.', plan: foeIn(10),
        cast(b, u, pl) {
          const t = pl.t; cone(b, u, t, 13, 1.3, '#6366f1');
          b.inCone(b.foes(u), u, t.x, t.y, 13, 1.3).forEach(e => hit(b, u, e, 'phys', b.raw(u, 39, 1.21), '흑.참', { splash: true, pierce: true }));
        } },
      { id: 'dk3_s2', stack: { fn: wound, min: 5 }, name: '흑.운', cost: 35, cd: 8, range: 26, move: true, sfx: 'dash', desc: '지정한 방향으로 빠르게 이동하며 경로의 적을 베어 피해를 줍니다.', plan: foeIn(26),
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 22, -5); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#6366f1');
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 3).forEach(x => hit(b, u, x, 'phys', b.raw(u, 41, 1.09), '흑.운', { path: true }));
        } }
    ],
    ult: { id: 'dk3_ult', name: '강제처형', cd: 36, range: 16, move: true, sfx: 'nuke', desc: '일정 거리의 적에게 달려들어 1.1초간 제압한 뒤 참수해 큰 피해를 주고 출혈시킵니다(5초). 제압 중 경직·기절·침묵당하면 처형이 취소됩니다. 체력 35% 이하 적에게는 ×1.3.', plan: foeIn(16),
      cast(b, u, pl) {
        const t = pl.t; if (b.dist(u, t) > 5) { const e = dashTo(b, u, t, 16, 3); b.slide(u, e.x, e.y); }
        b.cc(u, t, 'stun', 1.1); lock(b, u, 1.1); ring(b, t.x, t.y, 6, '#6366f1');
        b.later(1.1, bb => {
          if (!u.alive || !t.alive || u.st.some(s => s.stun || s.stagger || s.silence || s.knock)) return;
          const low = t.hp < t.maxHp * 0.35; ring(bb, t.x, t.y, 8, '#f43f5e');
          hit(bb, u, t, 'phys', bb.raw(u, 126, 1.84) * (low ? 1.3 : 1), '강제처형', { pierce: true, crit: true }); bleed(bb, u, t, 5);
        });
      } }
  };

  /* ================= 34. 셰도 ================= */
  const isStealth = u => u.st.some(s => s.stealth);
  const inJam = (b, u) => b.zones.some(z => z.tag === 'jam' && z.owner === u && Math.hypot(u.x - z.x, u.y - z.y) <= z.r);
  const goStealth = (b, u, key, dur, quiet) => b.buff(u, key, dur, { name: '은신', f: { stealth: true }, quiet });
  const reveal = (b, u) => {
    if (!isStealth(u)) return;
    u.st = u.st.filter(s => !s.stealth); u.mem.moved = 0; u.mem.revT = b.t;
    if (inJam(b, u)) u.mem.jamBack = b.t + b.sec(1.1);      // 재머 안에서는 잠깐 보였다가 다시 은신
  };
  const blade = (b, u, t, k) => {
    const ox = u.x, oy = u.y, e = dashTo(b, u, t, 26, 2.5); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 3, '#94a3b8');
    hit(b, u, t, 'phys', b.raw(u, 43, 1.14) * k, '어둠칼날');
  };
  const STEALTH_CHARGE = 26;
  FD.shadow = {
    id: 'shadow', name: '셰도', role: 'assassin', color: '#94a3b8', title: '그림자 단도의 청년',
    concept: '"더이상 약했던 내가 아니야."',
    stats: { hp: 760, mp: 260, aspd: 1.0, spd: 9.6, atk: 56, ap: 0, def: 22, res: 20, ten: 0, pen: 0.16, ls: 0.15, range: 6 },
    basic: meleeBasic, ai: { threat: 0.8, style: { ult: 'open' } },
    tac: { act: ['rush', 'basic'], fight: ['solo'], aim: ['back', 'weak'] },
    look: { pal: { h: '#1f2937', H: '#374151', s: '#cbd5e1', k: '#030712', e: '#38bdf8', c: '#64748b', d: '#e2e8f0', D: '#94a3b8' },
      rows: [
        '.....hhhhh......',
        '....hHHHHHh.....',
        '...hHHHHHHHh....',
        '...hHsssssHh....',
        '...hHsessesHh...',
        '...hHsssssHh....',
        '....hcccccch....',
        '...hhHcccchHh...',
        'd.hHhHhhhhHhH..d',
        'D.hhHhhhhhhHh..D',
        'dss.hhhhhhhh.ssd',
        '.d..hhhhhhhh..d.',
        '....hhHhhHhh....',
        '.....hhh.hhh....',
        '.....hh...hh....',
        '.....hh...hh....',
        '....Hhh...hhH...',
        '....kkk...kkk...'],
      weapon: '' },
    passive: { name: '그림자단도', desc: '일정 거리(26)를 움직이면 은신합니다. 은신 중에는 적에게 감지되지 않고 첫 공격 피해가 25% 증가합니다. 공격하거나 공격받으면 해제되며, 적이 5 이내로 다가오면 들킵니다.',
      dmgMul(b, u) { return isStealth(u) ? 1.25 : 1; },
      onDealt(b, u) { reveal(b, u); },
      onHurt(b, u) { reveal(b, u); },
      onSkill(b, u, sk) { if (sk.id === 'sh_s1' && b.has(u, 'sh_pact')) u.mp = Math.min(u.mpMax, u.mp + sk.cost); },
      tick(b, u) {
        const m = u.mem; if (m.lx === undefined) { m.lx = u.x; m.ly = u.y; m.moved = 0; }
        const d = Math.hypot(u.x - m.lx, u.y - m.ly); m.lx = u.x; m.ly = u.y;
        if (!isStealth(u)) {
          m.moved += d;
          if (m.moved >= STEALTH_CHARGE && b.t - (m.revT || -1e9) > b.sec(2.5) && !u.st.some(s => s.stun || s.knock)) { m.moved = 0; goStealth(b, u, 'sh_stealth', 600, false); }
        } else if (!inJam(b, u) && b.units.some(e => e.team !== u.team && e.alive && !b.gone(e) && b.dist(u, e) <= 5)) reveal(b, u);
        if (b.has(u, 'sh_pact')) { if (u.cds.sh_s1 > 0) u.cds.sh_s1 = Math.max(0, u.cds.sh_s1 - 2); if (u.mp < 35) u.mp = 35; }       // 계약: 어둠칼날 쿨 3배 빠르게, 마나 소모 없음
        u.gauge = { label: isStealth(u) ? '은신' : '은신 충전', val: isStealth(u) ? STEALTH_CHARGE : Math.min(STEALTH_CHARGE, m.moved), max: STEALTH_CHARGE, color: '#94a3b8' };
      } },
    skills: [
      { id: 'sh_s1', name: '어둠칼날', cost: 35, cd: 7, range: 26, move: true, sfx: 'dash', desc: '지정한 적에게 돌진해 피해를 줍니다. 은신 상태에서 시전해 적중하면 4초 안에 한 번 더 사용할 수 있습니다.', plan: foeIn(26),
        cast(b, u, pl) { const st = isStealth(u); blade(b, u, pl.t, 1); return st ? { recast: 4 } : {}; },
        recast: { move: true, plan: foeIn(26), cast(b, u, pl) { blade(b, u, pl.t, 0.9); } } },
      { id: 'sh_s2', tags: ['zone', 'escape'], name: '셰도재머', cost: 50, cd: 13, range: 24, sfx: 'aoe', desc: '6초간 어둠 영역을 만듭니다. 영역 안에서 셰도는 계속 은신하며, 공격하거나 공격받으면 잠깐 보였다가 다시 은신합니다.', plan: anyIn(24),
        cast(b, u) {
          ring(b, u.x, u.y, 9, '#475569'); u.mem.jamBack = 0; goStealth(b, u, 'sh_zone', 0.6, true);
          b.zone({ x: u.x, y: u.y, r: 9, dur: 6, owner: u, kind: 'fog', color: '#475569', tag: 'jam', every: 0.25,
            onTick(z, bb) { const o = z.owner; if (!o.alive || Math.hypot(o.x - z.x, o.y - z.y) > z.r || bb.t < (o.mem.jamBack || 0)) return; goStealth(bb, o, 'sh_zone', 0.6, true); } });
        } }
    ],
    ult: { id: 'sh_ult', name: '어둠과계약', cd: 34, range: 30, sfx: 'buff', desc: '8초간 어둠칼날의 재사용 대기시간이 크게 줄고(약 1/3) 마나를 소모하지 않습니다. 시전 즉시 어둠칼날이 준비됩니다.',
      plan: (b, u, en) => (en.some(e => b.dist(u, e) <= 30) ? {} : null),
      cast(b, u) { b.buff(u, 'sh_pact', 8, { name: '어둠과 계약' }); u.cds.sh_s1 = 0; ring(b, u.x, u.y, 8, '#94a3b8'); } }
  };

  /* ================= 35. 레드후드 ================= */
  const behind = (u, t) => (u.x - t.x) * (t.facing || 1) < 0;                 // 대상이 바라보는 방향의 반대편 = 후방
  const ccd = t => t.st.some(s => s.cc || s.stun || s.knock);
  FD.redhood = {
    id: 'redhood', name: '레드후드', role: 'assassin', color: '#e11d48', title: '총검을 쓰는 암살 용병',
    concept: '"실전은 연습처럼, 연습도 연습처럼"',
    stats: { hp: 800, mp: 250, aspd: 1.0, spd: 9.2, atk: 55, ap: 0, def: 24, res: 21, ten: 0, pen: 0.14, ls: 0.21, range: 6 },
    basic: meleeBasic, ai: { threat: 0.9, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['back', 'weak'] },
    look: { pal: { r: '#b91c1c', R: '#7f1d1d', s: '#e5c9a8', k: '#111827', e: '#fde047', g: '#374151', G: '#1f2937', m: '#cbd5e1', M: '#64748b', y: '#f59e0b', w: '#e5e7eb' },
      rows: [
        '......rrrr......',
        '.....rRRRRr.....',
        '....rRRRRRRr....',
        '....rRssssRr....',
        '....rRsesseRr...',
        '....rRwwwwRr....',
        '...rrRggggRrr...',
        '..rrggggggggrr..',
        '.sggyggggggygg.m',
        '.sgggggGGgggg.mM',
        '..gyggGGGGgygsmM',
        '...gggGGGGggg.M.',
        '....gggggggg....',
        '....ggg..ggg....',
        '....GGG..GGG....',
        '....GGG..GGG....',
        '...GGGG..GGGG...',
        '...kkkk..kkkk...'],
      weapon: '' },
    passive: { name: '특수암살기술', desc: '적의 후방을 공격하면 피해가 20% 증가하고, 둔화·기절 등 CC에 걸린 적에게도 20% 증가합니다. 둘 다 해당하면 35% 증가합니다.',
      dmgMul(b, u, t) { const a = behind(u, t), c = ccd(t); return a && c ? 1.35 : (a || c) ? 1.2 : 1; } },
    skills: [
      { id: 'rh_s1', name: '급습', cost: 35, cd: 9, range: 26, move: true, sfx: 'dash', desc: '지정한 방향으로 신속하게 이동합니다. 3초 안에 다시 시전하면 칼로 돌진해 경로의 적에게 피해를 주고 출혈시킵니다(4초).', plan: foeIn(26),
        cast(b, u, pl) { const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 12, 4); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 3, '#e11d48'); return { recast: 3 }; },
        recast: { move: true, plan: foeIn(26),
          cast(b, u, pl) {
            const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 24, -4); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 5, '#e11d48');
            b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.2).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 50, 1.2), '급습', { path: true }); bleed(b, u, x, 4); });
          } } },
      { id: 'rh_s2', name: '전술폭파', cost: 40, cd: 11, range: 18, move: true, sfx: 'aoe', desc: '뒤로 물러나며 전방으로 폭탄을 던져 작은 범위에 피해를 주고 기절시킵니다(0.8초). 4초 안에 다시 시전하면 전방의 적을 총으로 사격해 피해를 줍니다.', plan: foeIn(18),
        cast(b, u, pl) {
          const t = pl.t, c = { x: t.x, y: t.y }, d = b.dir(u, t); b.slide(u, u.x - d.x * 9, u.y - d.y * 9);
          ring(b, c.x, c.y, 5.5, '#f97316'); b.emit({ type: 'star', x: c.x, y: c.y });
          b.inCircle(b.foes(u), c.x, c.y, 5.5).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 41, 0.96), '전술폭파', { splash: true }); b.cc(u, e, 'stun', 0.8); });
          return { recast: 4 };
        },
        recast: { plan: foeIn(18),
          cast(b, u, pl) { const t = pl.t; cone(b, u, t, 18, 0.5, '#fbbf24'); b.inCone(b.foes(u), u, t.x, t.y, 18, 0.5).forEach(e => hit(b, u, e, 'phys', b.raw(u, 34, 1.08), '총격', { splash: true })); } } }
    ],
    ult: { id: 'rh_ult', tags: ['gapclose'], name: '의뢰완료', cd: 34, range: 26, move: true, sfx: 'dash', desc: '적을 지정해 순식간에 등 뒤로 이동합니다. 6초 안의 다음 기본 공격에 치명 피해가 더해집니다.',
      plan: weakFoe(26),
      cast(b, u, pl) {
        const t = pl.t; b.blink(u, t.x - (t.facing || 1) * 3.5, t.y); ring(b, t.x, t.y, 6, '#e11d48'); u.target = t; u.cd = Math.max(u.cd, 1);
        u.bm.push({ until: b.t + b.sec(6), once: true, fn(bb, uu, tt) { hit(bb, uu, tt, 'phys', bb.raw(uu, 114, 1.56), '의뢰완료', { crit: true }); ring(bb, tt.x, tt.y, 5, '#e11d48'); } });
      } }
  };

  /* ================= 36. 사신 ================= */
  const HF_MAX = 8;
  const addHF = (b, u, n) => { u.mem.hf = Math.min(HF_MAX, (u.mem.hf || 0) + n); u.mem.hfT = b.t + b.sec(8); };
  FD.reaper = {
    id: 'reaper', name: '사신', role: 'assassin', color: '#a21caf', title: '마법의 낫을 쓰는 지옥의 사신',
    concept: '"다음 희생자는 누구인가?"',
    stats: { hp: 780, mp: 300, aspd: 0.9, spd: 8.6, atk: 30, ap: 70, def: 22, res: 28, ten: 0, pen: 0.12, ls: 0.2, range: 6 },
    basic: { type: 'magic', atk: 0.4, ap: 0.6, proj: 'melee' }, ai: { threat: 0.9, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['carry', 'back'] },
    look: { pal: { h: '#2d1b3d', H: '#4c1d95', r: '#dc2626', f: '#fb923c', k: '#0b0220', e: '#f43f5e', b: '#e7e5e4', s: '#78350f', m: '#cbd5e1', M: '#64748b' },
      rows: [
        '.....hhhh.mmmmm.',
        '...hhHHHHhh..Mm.',
        '...hHHHHHHh...s.',
        '...hHkkkkHh...s.',
        '...hHkeekHh...s.',
        '...hHkbbkHh...s.',
        '....hHbkbkHh..s.',
        '...hhHHHHHHhh.s.',
        '..hhHrHHHHrHhhbs',
        '..hHHHrHHrHHHhbs',
        '.hhHHHHHHHHHHh.s',
        '.hHHfHHHHHHfHh.s',
        'hhHfffHHHHfffHhs',
        '.hHffHHHHHHffHhs',
        '..hHfHHHHHHfHh.s',
        '...hfHHHHHHfh..s',
        '....hffHHffh...s',
        '.....ff.ff.....s'],
      weapon: '' },
    passive: { name: '지옥기력', desc: '기본 공격이 적중할 때마다 주문력이 6% 상승합니다(최대 8중첩, 최대 +48%). 8초 동안 쌓지 못하면 서서히 줄어듭니다.',
      stat(b, u, k, v) { return k === 'ap' ? v * (1 + 0.06 * (u.mem.hf || 0)) : v; },
      onDealt(b, u, t, res, o) { if (o.basic && !o.noPassive) addHF(b, u, 1); },
      tick(b, u) {
        const m = u.mem; if (m.hf > 0 && b.t >= m.hfT) { m.hf--; m.hfT = b.t + b.sec(1.5); }
        u.gauge = { label: '지옥기력', val: m.hf || 0, max: HF_MAX, color: '#c026d3' };
      } },
    skills: [
      { id: 'rp_s1', name: '지옥가시', cost: 40, cd: 7, range: 26, sfx: 'aoe', desc: '지정한 위치에 잠시 뒤 어둠가시를 솟아내 범위 안의 적에게 피해를 줍니다. 적중하면 지옥기력이 2중첩 쌓입니다.', plan: foeIn(26),
        cast(b, u, pl) {
          const c = { x: pl.t.x, y: pl.t.y }; b.zone({ x: c.x, y: c.y, r: 6, dur: 0.6, owner: u, kind: 'warn', color: '#a21caf' });
          b.later(0.6, bb => {
            if (!u.alive) return; ring(bb, c.x, c.y, 6, '#a21caf'); bb.emit({ type: 'star', x: c.x, y: c.y });
            const list = bb.inCircle(bb.foes(u), c.x, c.y, 6); list.forEach(e => hit(bb, u, e, 'magic', bb.raw(u, 48, 0, 1.14), '지옥가시', { splash: true }));
            if (list.length) addHF(bb, u, 2);
          });
        } },
      { id: 'rp_s2', name: '마풍벽', cost: 35, cd: 10, range: 10, sfx: 'shield', desc: '주변의 적에게 피해를 주고 2.5초간 날아오는 투사체(원거리 기본 공격·광선형 스킬)를 막아냅니다.', plan: anyIn(10),
        cast(b, u) {
          ring(b, u.x, u.y, 10, '#c026d3'); b.inCircle(b.foes(u), u.x, u.y, 10).forEach(e => hit(b, u, e, 'magic', b.raw(u, 34, 0, 0.72), '마풍벽', { splash: true }));
          b.buff(u, 'rp_wall', 2.5, { name: '마풍벽', f: { projBlock: true } });
        } }
    ],
    ult: { id: 'rp_ult', name: '데스사이드', cd: 36, range: 40, move: true, sfx: 'dash', desc: '지정한 방향으로 지형과 적을 모두 통과해 날아가, 처음 맞은 적에게 큰 피해를 주고 그 앞에서 멈춥니다.',
      plan: foeIn(40),
      cast(b, u, pl) {
        const A = b.cfg.arena, ox = u.x, oy = u.y, d = b.dir(u, pl.t), L = 42, ex = ox + d.x * L, ey = oy + d.y * L;
        const first = b.inLine(b.foes(u), ox, oy, ex, ey, 2.5).sort((p, q) => b.dist(u, p) - b.dist(u, q))[0];
        const go = first ? Math.max(0, b.dist(u, first) - 3) : L;
        let nx = Math.max(2, Math.min(A.w - 2, ox + d.x * go)), ny = Math.max(5, Math.min(A.h - 2, oy + d.y * go));
        const p = b.pushOut(nx, ny); u.x = p.x; u.y = p.y;
        b.emit({ type: 'move', src: u, x1: ox, y1: oy, x2: u.x, y2: u.y, color: u.f.color }); slash(b, ox, oy, u.x, u.y, 6, '#c026d3');
        if (first) { ring(b, first.x, first.y, 7, '#c026d3'); hit(b, u, first, 'magic', b.raw(u, 102, 0.36, 1.5), '데스사이드', { crit: true }); }
      } }
  };


  /* ================= 37~40. 사냥꾼 (프레스 · 제이드 · 다크 · 바이오머신) =================
     새 엔진 기능: 치명타(stats.crit / critDmg, 기본 공격 자동 판정 · 스킬은 rollCrit:true), disarm 플래그(기본 공격 불가 = 재장전) */
  const beamU = (b, u, x2, y2, w, color) => slash(b, u.x, u.y, x2, y2, w, color);
  const rangedBasic = { type: 'phys', atk: 1, ap: 0, proj: 'bolt' };
  /* 탄환: u.mem.ammo / ammoMax, 0 이 되면 재장전(기본 공격 불가) 후 가득 참 */
  const ammoInit = (u, max, reload) => { u.mem.ammo = max; u.mem.ammoMax = max; u.mem.reloadSec = reload; };
  const reloading = (b, u) => u.st.some(s => s.key === 'reload');
  const useAmmo = (b, u, n) => {
    u.mem.ammo = Math.max(0, u.mem.ammo - n);
    if (u.mem.ammo <= 0 && !reloading(b, u)) { u.mem.rlEnd = b.t + b.sec(u.mem.reloadSec); b.buff(u, 'reload', u.mem.reloadSec, { name: '재장전', f: { disarm: true, onEnd: (bb, uu) => { uu.mem.ammo = uu.mem.ammoMax; } } }); }
  };
  const ammoGauge = (b, u, color) => { u.gauge = reloading(b, u) ? { label: '재장전', val: u.mem.reloadSec * 20 - Math.max(0, u.mem.rlEnd - b.t), max: u.mem.reloadSec * 20, color: '#94a3b8' } : { label: '탄환', val: u.mem.ammo, max: u.mem.ammoMax, color }; };

  /* ---------- 37. 프레스 ---------- */
  FD.press = {
    id: 'press', name: '프레스', role: 'hunter', color: '#fde047', title: '빛의 포를 쓰는 천계전사',
    concept: '"신성한 빛! 어둠 척결!"',
    stats: { hp: 710, mp: 300, aspd: 0.95, spd: 8.2, atk: 54, ap: 40, def: 16, res: 17, ten: 0.05, pen: 0.10, ls: 0, range: 23, crit: 0.10, critDmg: 1.5 },
    basic: { type: 'phys', atk: 0.8, ap: 0.4, proj: 'bolt' }, ai: { backline: true, kite: 12, threat: 0.9, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['none', 'cover'], aim: ['carry', 'near'] },
  look: { res: 2, pal: { w: '#f8fafc', W: '#cbd5e1', v: '#94a3b8', l: '#fef9c3', y: '#fde047', Y: '#f59e0b', G: '#b45309', g: '#fbbf24', h: '#fde68a', H: '#eab308', s: '#f2c9a0', S: '#c98f5f', a: '#fde1c4', c: '#67e8f9', C: '#0891b2', k: '#475569', b: '#92400e', K: '#1e293b' },
  rows: [
    '..........yyyyyyyyyyyy..........',
    '........yy............yy........',
    '..........YYYYYYYYYYYY..........',
    '.........h.hhhhhhhhhh.h.........',
    '..wg.....hhhhhhhhhhhhhh.....gw..',
    '.wwlg....hhhhHhhhhHhhhh....glww.',
    '.wwwlw...hhhhsssssshhhh...wlwww.',
    '.wwwlww..hhsbbbssbbbshh..wwlwww.',
    'wWwwwlww.hhsccwsswccshh.wwlwwwWw',
    'wwWwwwlwghhsssssssssshhgwlwwwWww',
    'wwwWlwlww.hsssSSSSsssh.wwlwlWwww',
    'wwwwWlwlwg.hssssssssh.gwlwlWwwww',
    'llwyWwlwlw...ssssss...wlwlwWywll',
    'Wwllyyggggg..SSSSSS..gggggyyllwW',
    'wWWggwlwwwggggggggggggwwwlwggWWw',
    'wwwgwlllwwgWWWWwwWWWWgwwlllwgwww',
    'wwwgwwlcwgwwwwlcclwwwwgwclwwgwww',
    'wwwgwwwwwgwWWwwCCwwWWwgwwwwwgwww',
    'wwwwgwwwwwgwwWWwwWWwwgwwwwwgwwww',
    'WWWWSsaswWgwwwwwwwwwwgWwsasSWWWW',
    '.wwwSSasWW.gggwwwwggg.WWsaSSwww.',
    '.wwwSsasWW....gggg....WWsasSwww.',
    '.wwwSsaswSsaaasSSsaaasSwsaslwwwl',
    '.wwWSsssWSSSSSSSSSSSSSSWsssSkkk.',
    '..WwggggwSsaaasSSsaaawwwwwwwkkcc',
    '..wwWwcwWSSSSSSccSSSYgggYYYYkklw',
    '..wwWwwwWgggggcwwcggYgccYYYYkkcw',
    '...wggggWGGGGGccccGGYgggYYYYkklw',
    '...WsssswgggggwccwgggGGssssGkkcc',
    '....SSSS.wwwWwwccwwWwwwSSSSSkkk.',
    '.....wW...wwWwwccwwWww.Ssss....l',
    '..........gggggccggggg..........',
    '..........Sssas..sassS..........',
    '..........Sssss..ssssS..........',
    '..........Ygggg..ggggY..........',
    '..........WWWWW..WWWWW..........'],
  weapon: '' },
    passive: { name: '광명성', desc: '스킬이 적중하면 3초간 공격속도가 25% 상승합니다.',
      onDealt(b, u, t, res, o) { if (o.skill && !o.noPassive) b.buff(u, 'lightstar', 3, { name: '광명성', mul: { aspd: 1.25 }, quiet: true }); } },
    skills: [
      { id: 'pr_s1', name: '빛의움직임', cost: 35, cd: 7, range: 20, move: true, sfx: 'dash', desc: '짧은 거리를 이동하고, 주변 범위 안의 적(최대 3명)을 자동으로 공격하는 빛을 발사합니다.', plan: foeIn(20),
        cast(b, u, pl) {
          const n = pl.t, away = b.dist(u, n) < 10, d = b.dir(u, n), k = away ? -9 : 5, p = b.clampPos(u.x + d.x * k, u.y + d.y * k); b.slide(u, p.x, p.y);
          b.foes(u).filter(e => b.dist(u, e) <= 22).sort((p1, p2) => b.dist(u, p1) - b.dist(u, p2)).slice(0, 3).forEach(e => { beamU(b, u, e.x, e.y, 2, '#fde047'); hit(b, u, e, 'magic', b.raw(u, 26, 0.5, 0.5), '빛의움직임'); });
        } },
      { id: 'pr_s2', name: '광명탄', cost: 30, cd: 6, range: 30, sfx: 'nuke', desc: '빛을 쏘아 직선상의 적에게 피해를 줍니다. 적중시키면 기본스킬 쿨타임이 1.2초 감소합니다.', plan: foeIn(30),
        cast(b, u, pl) {
          const e = lineEnd(b, u, pl.t, 32); beamU(b, u, e.x, e.y, 3, '#fde047');
          const hs = b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3); hs.forEach(x => hit(b, u, x, 'magic', b.raw(u, 38, 0.8, 0.45), '광명탄', { path: true }));
          if (hs.length) for (const k of ['pr_s1', 'pr_s2']) u.cds[k] = Math.max(0, (u.cds[k] || 0) - b.sec(1.2));
        } }
    ],
    ult: { id: 'pr_ult', name: '광명포', cd: 36, range: 55, sfx: 'nuke', desc: '빛을 잠시 모았다가 발사합니다. 긴 거리를 날아가며 지나가는 모든 적에게 큰 피해를 줍니다.', plan: foeIn(55),
      cast(b, u, pl) {
        lock(b, u, 0.9); const t = pl.t; ring(b, u.x, u.y, 6, '#fde047');
        b.later(0.9, bb => {
          if (!u.alive || bb.stunned(u)) return; const tg = t.alive ? t : bb.nearest(u, bb.foes(u)); if (!tg) return;
          const e = lineEnd(bb, u, tg, 64); beamU(bb, u, e.x, e.y, 6, '#fef08a');
          bb.inLine(bb.foes(u), u.x, u.y, e.x, e.y, 5.5).forEach(x => hit(bb, u, x, 'magic', bb.raw(u, 95, 0.9, 0.9), '광명포', { path: true }));
        });
      } }
  };

  /* ---------- 38. 제이드 ---------- */
  FD.jade = {
    id: 'jade', name: '제이드', role: 'hunter', color: '#22d3ee', title: '사이버네틱 진압대',
    concept: '"제이드 진압기동 출격대기."',
    stats: { hp: 690, mp: 200, aspd: 1.15, spd: 7.8, atk: 52, ap: 0, def: 14, res: 18, ten: 0.05, pen: 0.12, ls: 0, range: 25, crit: 0.15, critDmg: 1.5 },
    basic: rangedBasic, ai: { backline: true, kite: 12, threat: 0.95, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['none', 'cover'], aim: ['carry'] },
    look: { res: 2,
      pal: { D: '#2b303b', M: '#59616e', T: '#9aa4b2', Q: '#ffd0c4', O: '#ff9a3c', C: '#22d3ee', G: '#34d399', N: '#4ade80', S: '#d9a47c', s: '#b07f5c' },
      rows: [
        '..........DDDDDDDDDDDD..........',
        '.........DMMMTTTTTTMMMD.........',
        '........DMMMMTMMMMTMMMMD........',
        '........DMMDDDDDDDDDDMMD........',
        '.......DMDKRRRQQQQRRRKDMD.......',
        '.......DMDKKRRRRRRRRKKDMD.......',
        '........DMDSSSSSSSSSSDMD........',
        '........DDSSSSssssSSSSDD........',
        '.........DMSSSKKKKSSSMD.........',
        '..........DMMMMMMMMMMD..........',
        '...........KCKKGGKKCK...........',
        '....DMMMMDDMKCCGGCCKMDDMMMMD....',
        '...DMTTMMDDDMMMMMMMMDDDMMTTMD...',
        '...DMTMMMDDMMMTTTTMMMDDMMMTMD...',
        '...DMMMMMDDMMTMMMMTMMDDMKKMMD...',
        '...DMCNMDDMMMTTTTTTMMMDDNCMMD...',
        '...DCNCNDDMMDMMMMMMDMMDDMMMMD...',
        '...DCNNCDDMMMMMMMMMMMMDDMMMMD...',
        '..KKKKXXXXXXXXXXXXRXXXXXXXXXXK..',
        '..KMMMXXXXXXXXOOOXXXXXXXXXXXXXK..',
        '..KKKMMMXXXXXXXXKKKKKKKXXXXXXX..',
        '...DMMMMDDKKDMMMMMMDKKDDMMMMD...',
        '......DD..DKKKKKKYYKKKKD..DD....',
        '.....DKKKKDKKMMMMMMKKDKKKKD.....',
        '.....DKKKKDKKKDDDDKKKDKKKKD.....',
        '.......DMMMMMMMDDMMMMMMMD.......',
        '.......DMMTMMMMDDMMMMTMMD.......',
        '.......DMCNMMMMDDMMMMNCMD.......',
        '.......DTTTTTTTDDTTTTTTTD.......',
        '.......DMMMMMMMDDMMMMMMMD.......',
        '.......DMMGGMMMDDMMMGGMMD.......',
        '.......DMMMMMMMDDMMMMMMMD.......',
        '......DKKKKKKKKDDKKKKKKKKD......',
        '....DKKKKKKKKKKDDKKKKKKKKKKD....',
        '....DDDDDDDDDDDDDDDDDDDDDDDD....'],
      weapon: '' },
    passive: { name: '정밀조준경', desc: '기본 공격 시 30% 확률로 추가 피해를 줍니다. 탄환 25발을 쓰며(기본 공격 1발), 모두 쓰면 3.5초간 재장전합니다.',
      init(b, u) { ammoInit(u, 25, 3.5); },
      onBasic(b, u, t) {
        useAmmo(b, u, 1);
        if (t.alive && Math.random() < 0.3) { ring(b, t.x, t.y, 3, '#22d3ee'); b.deal(u, t, { type: 'phys', raw: b.raw(u, 30, 0.7), via: '정밀조준경', noPassive: true, pierce: u.st.some(s => s.pierce) }); }
      },
      tick(b, u) { ammoGauge(b, u, '#22d3ee'); } },
    skills: [
      { id: 'jd_s1', name: '천공탄환', cost: 30, cd: 8, range: 36, sfx: 'pierce', avail: (b, u) => u.mem.ammo >= 12, desc: '탄환 12발을 소모해 강력한 한 발을 발사합니다. 사거리 안의 적들을 모두 관통합니다.', plan: foeIn(36),
        cast(b, u, pl) {
          useAmmo(b, u, 12); const e = lineEnd(b, u, pl.t, 38); beamU(b, u, e.x, e.y, 3.5, '#67e8f9');
          b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => hit(b, u, x, 'phys', b.raw(u, 70, 1.7), '천공탄환', { path: true, rollCrit: true }));
        } },
      { id: 'jd_s2', tags: ['escape', 'heal'], name: '생체복구', cost: 30, cd: 10, range: 28, sfx: 'buff', desc: '3초 동안 이동속도가 30% 증가하고 체력을 지속 회복합니다.',
        plan: (b, u, en) => (en.some(e => b.dist(u, e) <= 28) && (u.hp < u.maxHp * 0.9 || en.some(e => b.dist(u, e) <= 10)) ? {} : null),
        cast(b, u) { b.buff(u, 'biorecover', 3, { name: '생체복구', mul: { spd: 1.3 }, f: { regen: 0.08 } }); ring(b, u.x, u.y, 5, '#34d399'); } }
    ],
    ult: { id: 'jd_ult', name: '초정밀타격', cd: 34, range: 30, sfx: 'buff', desc: '8초 동안 기본 공격 피해(+25%)와 치명타 확률(+20%p)·치명타 피해(+50%p)가 상승합니다.', plan: anyIn(30),
      cast(b, u) { b.buff(u, 'precision', 8, { name: '초정밀타격', mul: { atk: 1.25 }, add: { crit: 0.2, critDmg: 0.5 } }); ring(b, u.x, u.y, 6, '#22d3ee'); } }
  };

  /* ---------- 39. 다크 ---------- */
  const clearAll = (b, e) => {
    const keep = ['revive', 'hero_air', 'bossarmor'];
    e.st.filter(s => !keep.includes(s.key)).forEach(s => { if (s.onEnd) s.onEnd(b, e, s); });
    e.st = e.st.filter(s => keep.includes(s.key));
  };
  FD.dark = {
    id: 'dark', name: '다크', role: 'hunter', color: '#ef4444', title: '어둠의 리볼버 싸이코 범죄자',
    concept: '"결국 모든 진실을 밝혀질거야."',
    stats: { hp: 700, mp: 180, aspd: 0.8, spd: 8.0, atk: 62, ap: 0, def: 17, res: 16, ten: 0, pen: 0.10, ls: 0, range: 24, crit: 0.30, critDmg: 1.5 },
    basic: rangedBasic, ai: { backline: true, kite: 13, threat: 1.0, style: { ult: 'save' } },
    tac: { act: ['basic', 'retreat'], fight: ['solo'], pos: ['cover', 'none'], aim: ['weak', 'carry'] },
        look: { res: 2,
      pal: { D: '#07060d', j: '#2a2230', J: '#3d3346', L: '#5a4c66', m: '#6b5a4a', w: '#e7e5e4', k: '#0b0b12', r: '#ef4444', R: '#7f1d1d', h: '#1a1822', H: '#3b3b55',
            p: '#1f1d2b', P: '#2d2a3d', b: '#111018', B: '#2b2733', y: '#facc15', g: '#6b7280', x: '#8b95a5', X: '#374151', v: '#7c3aed', V: '#4c1d95', u: '#c084fc', s: '#d6c0a8' },
      rows: [
        '...........h..h..h..h...........',
        '..........hhhhhhhhhhhh..........',
        '........hhhhHhhmmhHhhhhh........',
        '........hhhhhmgmmgmhhhhh........',
        '........hhhgmwwmmwwmghhh........',
        '.......hhh.mwwwmmwwwm.hhh.......',
        '........hh.kRkwwwwkRk.hh........',
        '...........krkwwwwkrk...........',
        '...........kkkwkkwkkk.......u...',
        '...V.......mwwwkkwwwm.....V.....',
        '............wkwkwkwk....v.....v.',
        '............mmmmmmmm..V.........',
        '.......jjJJJJkkkkkkJJJJjj.......',
        '.....JjjjgLjjJJkkJJjjgjj........',
        '.....JjjjLLjJJjgkjJJjjgj........',
        '.....JjjjjgjJJjkkjJJjjjj........',
        '.....JjjjjjjJJjgkjJJjjj.........',
        '.....JjjjjjjJjjkkjJjJjj.........',
        '.....JjjjjjjRRjgkjjjjjj.........',
        '.....Jjjj.jjRjjkkjjjjj........V.',
        '.....Jjjj.JJJjjgkjjjjj..........',
        '.....Jjjj.JJJjjkkjjjjj.......u..',
        '.....kkkk..jjjjgkjjjj...V.......',
        '.....kkkk..jjjjkkjjjj......v....',
        '......kkk.kkkkykkykkkk..........',
        '......kkk.kkkkykkykkkk..........',
        '......kkk.pppppppppppp..........',
        '......s.g.pppppppppppp..........',
        '........g.pPPppppppppp..V.......',
        '....V...g.pPPpppppPPPp..........',
        '........g.pPPpp..pPPPp....v.....',
        '.....V....ppppp..pPPPp..........',
        '..........ppppp..ppppp..........',
        '...v.....bbbbbbbbbbbbbb....V....',
        '.........BBBBBBBBBBBBBB.........',
        '.........DbbbbbbbbbbbbD.........'],
      weapon: '10,7,X;11,7,X;12,7,X;25,7,v;26,7,v;27,7,v;28,7,V;10,8,X;11,8,X;12,8,X;13,8,g;20,8,j;21,8,j;22,8,j;24,8,V;25,8,u;26,8,v;27,8,u;28,8,u;11,9,X;12,9,X;13,9,X;20,9,j;21,9,j;22,9,j;23,9,V;24,9,y;25,9,y;26,9,v;27,9,V;28,9,v;11,10,X;12,10,X;13,10,X;14,10,X;15,10,x;16,10,x;17,10,x;18,10,x;19,10,x;20,10,x;21,10,g;22,10,g;23,10,g;24,10,g;25,10,g;26,10,g;27,10,g;28,10,g;29,10,k;11,11,X;12,11,X;13,11,X;14,11,x;15,11,k;16,11,k;17,11,x;18,11,x;19,11,k;20,11,k;21,11,x;22,11,x;23,11,x;24,11,x;25,11,x;26,11,x;27,11,x;28,11,u;29,11,k;13,12,X;14,12,g;15,12,k;16,12,k;17,12,x;18,12,x;19,12,k;20,12,k;21,12,x;22,12,x;23,12,x;24,12,x;25,12,x;26,12,x;27,12,x;28,12,v;29,12,k;13,13,x;14,13,x;15,13,x;16,13,x;17,13,V;18,13,v;19,13,x;20,13,x;21,13,X;22,13,X;23,13,X;24,13,X;25,13,X;26,13,X;27,13,X;28,13,X;29,13,k;13,14,x;14,14,k;15,14,k;16,14,x;17,14,v;18,14,V;19,14,x;20,14,k;21,14,k;22,14,x;23,14,j;24,14,j;13,15,X;14,15,g;15,15,k;16,15,x;17,15,x;18,15,x;19,15,x;20,15,k;21,15,g;22,15,X;23,15,j;24,15,j;13,16,X;14,16,x;15,16,k;16,16,k;17,16,x;18,16,x;19,16,k;20,16,k;21,16,x;22,16,X;23,16,j;24,16,j;13,17,X;14,17,X;15,17,X;16,17,k;17,17,x;18,17,x;19,17,k;20,17,k;21,17,X;22,17,X;23,17,j;13,18,X;14,18,y;15,18,X;17,18,k;18,18,k;19,18,k;20,18,k;21,18,j;13,19,X;14,19,X;15,19,X;16,19,X;17,19,X;18,19,X;19,19,X;20,19,k;16,20,X;17,20,x;18,20,x;19,20,X;16,21,X;17,21,x;18,21,x;19,21,X;16,22,X;17,22,x;18,22,x;19,22,X;16,23,g;17,23,X;18,23,X;19,23,X' },
    passive: { name: '추적자의 총', desc: '치명타 피해량이 대폭(+70%p) 상승합니다. 탄환 6발을 쓰며(기본 공격 1발), 모두 쓰면 2.8초간 재장전합니다.',
      init(b, u) { ammoInit(u, 6, 2.8); },
      stat(b, u, k, v) { return k === 'critDmg' ? v + 0.7 : v; },
      onBasic(b, u) { useAmmo(b, u, 1); },
      tick(b, u) { ammoGauge(b, u, '#ef4444'); } },
    skills: [
      { id: 'dk_r1', name: '복수의 한발', cost: 40, cd: 7, range: 30, sfx: 'nuke', avail: (b, u) => u.mem.ammo >= 1, desc: '정신을 집중(0.7초)해 강력한 한 발을 쏩니다. 치명타로 적중할 수 있으며, 치명타라면 피해량이 대폭 상승합니다.', plan: foeIn(30),
        cast(b, u, pl) {
          lock(b, u, 0.7); useAmmo(b, u, 1); const t = pl.t;
          b.later(0.7, bb => {
            if (!u.alive || bb.stunned(u)) return; const tg = t.alive ? t : bb.nearest(u, bb.foes(u)); if (!tg) return;
            const crit = Math.random() < Math.min(1, bb.eff(u, 'crit') + 0.2); beamU(bb, u, tg.x, tg.y, 3, crit ? '#fde047' : '#ef4444');
            hit(bb, u, tg, 'phys', bb.raw(u, 90, 1.5) * (crit ? bb.eff(u, 'critDmg') * 1.35 : 1), '복수의 한발', { crit });
          });
        } },
      { id: 'dk_r2', name: '암흑이동', cost: 30, cd: 9, range: 30, move: true, sfx: 'dash', desc: '지정한 위치로 순간이동하고 탄환을 즉시 재장전합니다. (적이 가까우면 멀어지는 쪽으로)', plan: (b, u, en) => { const t = b.nearest(u, en.filter(e => b.dist(u, e) <= 30)); return t ? { t } : null; },
        cast(b, u, pl) {
          const t = pl.t, d = b.dir(u, t), close = b.dist(u, t) < 10, k = close ? -16 : Math.max(0, b.dist(u, t) - 14);
          b.blink(u, u.x + d.x * k, u.y + d.y * k); u.st = u.st.filter(s => s.key !== 'reload'); u.mem.ammo = u.mem.ammoMax; ring(b, u.x, u.y, 5, '#ef4444');
        } }
    ],
    ult: { id: 'da_ult', name: '클리어월드', cd: 38, range: 16, sfx: 'debuff', desc: '탄환을 쏘아 주변 범위 안의 모든 유닛(아군·적 모두, 자신 제외)의 버프와 디버프를 해제하고 잠시(1.5초) 멈추게 합니다.',
      plan: (b, u, en, al, strict) => { const n = en.filter(e => b.dist(u, e) <= 16).length; return n >= (strict ? 2 : 1) ? {} : null; },
      cast(b, u) {
        ring(b, u.x, u.y, 16, '#e5e7eb');
        b.units.filter(e => e !== u && e.team < 2 && e.alive && !b.gone(e) && b.dist(u, e) <= 16).forEach(e => { clearAll(b, e); b.cc(u, e, 'stun', 1.5); });
      } }
  };

  /* ---------- 40. 바이오머신 ---------- */
  const fpAdd = (u, v) => { u.mem.fp = Math.min(100, (u.mem.fp || 0) + v); if (u.mem.fp >= 100) u.mem.charged = true; };
  FD.biomachine = {
    id: 'biomachine', name: '바이오머신', role: 'hunter', color: '#f97316', title: '비밀기업 전투개체',
    concept: '"살상모드 가동."',
    stats: { hp: 820, mp: 200, aspd: 1.0, spd: 8.0, atk: 56, ap: 20, def: 20, res: 21, ten: 0.10, pen: 0.08, ls: 0.1, range: 19, crit: 0.05, critDmg: 1.5 },
    basic: rangedBasic, ai: { kite: 5, threat: 1.1, style: { ult: 'open' } },
    tac: { act: ['basic', 'rush'], fight: ['coop'], pos: ['front', 'none'] },
    look: { pal: { o: '#ea580c', O: '#9a3412', g: '#64748b', G: '#334155', r: '#ef4444', k: '#0f172a', y: '#facc15', w: '#e2e8f0' },
      rows: [
        '......GGGG......',
        '....GGggggGG....',
        '...GggGGGGggG...',
        '..GggkkGGkkggG..',
        '..GgrrkGGkrrgG..',
        '..GggkkGGkkggG..',
        '...GGGGGGGGGG...',
        '.GGooooooooooGG.',
        'GggOoyyooyyoOggG',
        'GgGOoyryyryoOGgG',
        'GgGoOoyyyyoOoGgG',
        'kkGoooOOOOoooGkk',
        '.kGoooOOOOoooGk.',
        '..GgGggggggGgG..',
        '..GGg..GG..gGG..',
        '..GGg..GG..gGG..',
        '.GGGg..GG..gGGG.',
        '.kkkk..kk..kkkk.'],
      weapon: '' },
    passive: { name: '전투기계', desc: '이동, 기본 공격, 스킬 사용 시 화력이 충전됩니다. 화력이 가득 차면 다음 기본스킬이 강화되어 나가고, 그 뒤 화력을 모두 소모합니다.',
      init(b, u) { u.mem.fp = 0; u.mem.charged = false; },
      onBasic(b, u) { fpAdd(u, 4); },
      onSkill(b, u) { if (u.mem.just) { u.mem.just = false; return; } fpAdd(u, 8); },
      tick(b, u) {
        const m = u.mem; if (m.lx !== undefined && Math.hypot(u.x - m.lx, u.y - m.ly) > 0.15) fpAdd(u, 0.45); m.lx = u.x; m.ly = u.y;
        u.gauge = { label: m.charged ? '강화 준비' : '화력', val: m.fp || 0, max: 100, color: m.charged ? '#fde047' : '#f97316' }; u.glow = m.charged ? '#f97316' : null;
      } },
    skills: [
      { id: 'bm_s1', tags: ['control', 'peel'], name: '스매쉬샷', cost: 30, cd: 6, range: 12, sfx: 'nuke', desc: '샷건을 두 발 발사해 전방 범위에 피해를 줍니다. 강화: 범위 상승 및 적 넉백.', plan: foeIn(13),
        cast(b, u, pl) {
          const en = !!u.mem.charged, R = en ? 17 : 12, half = en ? 0.85 : 0.55; if (en) { u.mem.charged = false; u.mem.fp = 0; u.mem.just = true; }
          cone(b, u, pl.t, R, half, en ? '#fde047' : '#f97316');
          b.inCone(b.foes(u), u, pl.t.x, pl.t.y, R, half).forEach(e => { for (let i = 0; i < 2; i++) hit(b, u, e, 'phys', b.raw(u, 22, 0.55) * (en ? 1.25 : 1), '스매쉬샷', { splash: true }); if (en) b.knock(u, e, 8); });
        } },
      { id: 'bm_s2', name: '전술용특수무기', cost: 35, cd: 8, range: 26, sfx: 'nuke', desc: '무작위로 1개를 발사합니다. ① 전기포: 피해 및 기절 ② 화염방사: 전방 지속 피해 및 화상 ③ 냉각포: 맞은 적 빙결, 주변 둔화. 강화: 피해량 상승.', plan: foeIn(26),
        cast(b, u, pl) {
          const en = !!u.mem.charged, k = en ? 1.4 : 1, t = pl.t, w = Math.floor(Math.random() * 3); if (en) { u.mem.charged = false; u.mem.fp = 0; u.mem.just = true; }
          if (w === 0) {
            const e = lineEnd(b, u, t, 28); beamU(b, u, e.x, e.y, 3.5, '#facc15');
            b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 45, 0.8) * k, '전기포', { path: true }); b.cc(u, x, 'stun', en ? 1.5 : 1.0); });
          } else if (w === 1) {
            lock(b, u, 1.6); const d = b.dir(u, t), tx = u.x + d.x * 10, ty = u.y + d.y * 10;
            for (let i = 0; i < 8; i++) b.later(i * 0.2, bb => { if (!u.alive || bb.stunned(u)) return; cone(bb, u, { x: tx, y: ty }, 14, 0.5, '#fb923c'); bb.inCone(bb.foes(u), u, tx, ty, 14, 0.5).forEach(x => { hit(bb, u, x, 'magic', bb.raw(u, 8, 0.2, 0.3) * k, '화염방사', { splash: true, dot: true }); bb.cc(u, x, 'burn', 3, { quiet: true }); }); });
          } else {
            beamU(b, u, t.x, t.y, 3, '#7dd3fc'); hit(b, u, t, 'magic', b.raw(u, 40, 0.5, 0.6) * k, '냉각포'); b.cc(u, t, 'freeze', 1.4);
            ring(b, t.x, t.y, 9, '#7dd3fc'); b.inCircle(b.foes(u), t.x, t.y, 9).filter(x => x !== t).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 18, 0.25, 0.3) * k, '냉각포', { splash: true }); b.cc(u, x, 'slow', 2.5, { amt: 0.4 }); });
          }
        } }
    ],
    ult: { id: 'bm_ult', name: '무차별요격', cd: 36, range: 30, sfx: 'aoe', desc: '자신 주변으로 미사일 여러 발을 날립니다. 주변 적을 나누어 공격하고, 적이 한 명뿐이면 모두 그 한 명에게 날아갑니다.', plan: anyIn(30),
      cast(b, u) {
        const fs = b.foes(u).filter(e => b.dist(u, e) <= 30); if (!fs.length) return;
        for (let i = 0; i < 8; i++) b.later(i * 0.12, bb => { if (!u.alive) return; const t = fs.filter(e => e.alive)[i % Math.max(1, fs.filter(e => e.alive).length)]; if (!t) return; beamU(bb, u, t.x, t.y, 2, '#fb923c'); ring(bb, t.x, t.y, 3, '#fb923c'); hit(bb, u, t, 'phys', bb.raw(u, 18, 0.4, 0.2), '무차별요격', { splash: true }); });
      } }
  };

  /* ================= 사냥꾼 41~43 ================= */
  const segD = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1; let t = ((px - x1) * dx + (py - y1) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x1 - dx * t, py - y1 - dy * t); };
  const firstInLine = (b, u, x2, y2, w) => b.inLine(b.foes(u), u.x, u.y, x2, y2, w).sort((p, q) => b.dist(u, p) - b.dist(u, q))[0];

  /* ---------- 41. 프로스트 ---------- */
  FD.frost = {
    id: 'frost', name: '프로스트', role: 'hunter', color: '#67e8f9', title: '얼음 결정의 사수',
    concept: '"더이상 우리를 괴롭히지 마!!"',
    stats: { hp: 740, mp: 260, aspd: 1.0, spd: 7.8, atk: 50, ap: 20, def: 12, res: 11, ten: 0, pen: 0.08, ls: 0, range: 21, crit: 0.05, critDmg: 1.5 },
    basic: rangedBasic, ai: { backline: true, kite: 12, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['cover'], aim: ['near', 'weak'] },
    look: {
  res: 2,
  pal: {
    B: '#1e5a9e', b: '#123a6b', A: '#7dd3fc',                  // 재킷 / 재킷 음영 / 하늘색 포인트
    N: '#e8f4ff', F: '#cfe1ef', f: '#93b5cf',                  // 목도리 / 모피 단 / 모피 음영
    H: '#e0f2fe', h: '#8fc9ee',                                // 머리 / 머리 음영
    S: '#ffe0c8', s: '#e8b894', E: '#101428', I: '#38bdf8',   // 피부 / 피부 음영 / 눈 / 홍채
    p: '#ffb3c7', P: '#e87fa0',                                // 볼터치 / 입
    G: '#2b4f7a',                                              // 장갑
    L: '#2a3f66', l: '#1b2a47', D: '#0f2338',                  // 바지 / 바지 음영 / 부츠
    Q: '#f0ffff', C: '#a5f3fc', c: '#22a6d6'                   // 결정 하이라이트 / 본체 / 음영
  },
  rows: [
    '.......H..H.H..................',
    '......HHhHHhHH..................',
    '.....hHHHHHHHHh.................',
    '.....HHHhHHhHHH.................',
    '.....HHSSSSSSHH.................',
    '.....HhSESSEShH.................',
    '.....HhSISSIShH.................',
    '......hpSSSSph..................',
    '......hSSPPSSh..................',
    '........sSSs........QQ..........',
    '......NNANNANN.....cQQc..QQ.....',
    '.....NANNNNNNAN.....QQ..cQQc....',
    '...bBBNNBBBBBBBBB......cCQQCc.A.',
    '...bBBNABAABBBBBBAGG..cCCQQCCc..',
    '...bBBNNBAABBBBBBAGG..cCCQQCCc..',
    '...bBBBBBAABBBB........cCQQCc...',
    '...bBBBBBAABBBB.....QQ..cQQc....',
    '...GGAAAAQQAAAA....cQQc..QQ.....',
    '...GGFFfFFFFfFF.....QQ..........',
    '......LLl..lLL..................',
    '......LLl..lLL..................',
    '......LLl..lLL..................',
    '......LLl..lLL..................',
    '......LLl..lLL..................',
    '.....FFFF..FFFF.................',
    '.....DDDD..DDDD.................',
    '.....DDDD..DDDD.................',
    '....DDDDD..DDDDD................'
  ]
},
    passive: { name: '얼음덩어리', desc: '기본 공격이 적을 1.5초간 15% 둔화시킵니다. 얼음지대 위에서는 이동속도가 크게 늘어납니다.',
      onBasic(b, u, t) { if (t.alive) b.cc(u, t, 'slow', 1.5, { amt: 0.15, quiet: true }); },
      tick(b, u) {
        const z = u.mem.ice; if (!z || z.until <= b.t || b.t % 5) return;
        if (segD(u.x, u.y, z.x1, z.y1, z.x2, z.y2) <= 3.6) b.buff(u, 'fr_haste', 0.4, { name: '얼음질주', mul: { spd: 1.4 }, quiet: true });
        b.foes(u).forEach(e => { if (segD(e.x, e.y, z.x1, z.y1, z.x2, z.y2) <= 3.6) b.cc(u, e, 'slow', 0.6, { amt: 0.3, quiet: true }); });
      } },
    skills: [
      { id: 'fr_s1', name: '얼음지대', cost: 35, cd: 9, range: 22, sfx: 'aoe', desc: '전방 일직선으로 얼음지대를 만들어 피해를 주고 적을 둔화시킵니다. 5초간 유지되며, 그 안에서 적은 계속 둔화되고 프로스트는 이동속도가 40% 증가합니다.', plan: foeIn(22),
        cast(b, u, pl) {
          const e = lineEnd(b, u, pl.t, 22), x1 = u.x, y1 = u.y; u.mem.ice = { x1, y1, x2: e.x, y2: e.y, until: b.t + b.sec(5) };
          beamU(b, u, e.x, e.y, 5, '#7dd3fc');
          [0.25, 0.55, 0.85].forEach(k => b.zone({ x: x1 + (e.x - x1) * k, y: y1 + (e.y - y1) * k, r: 4.2, dur: 5, owner: u, kind: 'fog', color: '#7dd3fc' }));
          b.inLine(b.foes(u), x1, y1, e.x, e.y, 3.6).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 28, 0.3, 0.6), '얼음지대', { path: true }); b.cc(u, x, 'slow', 3, { amt: 0.35 }); });
        } },
      { id: 'fr_s2', name: '얼음난사', cost: 40, cd: 8, range: 26, sfx: 'nuke', desc: '얼음 조각 8발을 연달아 난사합니다. 한 적이 4발 이상 맞으면 1.3초간 빙결됩니다.', plan: foeIn(26),
        cast(b, u, pl) {
          const t0 = pl.t, cnt = new Map();
          for (let i = 0; i < 8; i++) b.later(i * 0.12, bb => {
            if (!u.alive || bb.stunned(u)) return;
            const x = t0.alive && !bb.hidden(t0) ? t0 : bb.nearest(u, bb.foes(u).filter(e => bb.dist(u, e) <= 28)); if (!x) return;
            beamU(bb, u, x.x, x.y, 1.6, '#a5f3fc'); hit(bb, u, x, 'magic', bb.raw(u, 9, 0.35, 0.3), '얼음난사', { splash: true });
            const n = (cnt.get(x) || 0) + 1; cnt.set(x, n); if (n === 4) bb.cc(u, x, 'freeze', 1.3);
          });
        } }
    ],
    ult: { id: 'fr_ult', name: '아이스애로우', cd: 36, range: 44, sfx: 'nuke', desc: '멀리 거대한 얼음 화살을 날려 처음 맞은 적에게 큰 피해를 주고 1.6초간 기절시킵니다.', plan: foeIn(44),
      cast(b, u, pl) {
        const e = lineEnd(b, u, pl.t, 46), f = firstInLine(b, u, e.x, e.y, 2.5);
        beamU(b, u, f ? f.x : e.x, f ? f.y : e.y, 4, '#67e8f9');
        if (f) { ring(b, f.x, f.y, 7, '#67e8f9'); hit(b, u, f, 'magic', b.raw(u, 85, 0.4, 0.9), '아이스애로우', { crit: true }); b.cc(u, f, 'stun', 1.6); }
      } }
  };

  /* ---------- 42. 샤이닝 ---------- */
  const imgN = t => { const s = t.st.find(x => x.key === 'sn_img'); return s ? s.stacks : 0; };
  const addImg = (b, u, t, n) => { if (!t.alive) return; const k = Math.min(8, imgN(t) + n); b.buff(t, 'sn_img', 8, { name: '잔상 ' + k, good: false, src: u, quiet: true, f: { stacks: k } }); };
  FD.shining = {
    id: 'shining', name: '샤이닝', role: 'hunter', color: '#fde047', title: '빛을 다루는 천계의 고위천사',
    concept: '"감히 누가 이 위대한 힘에 대적하는가?"',
    stats: { hp: 700, mp: 300, aspd: 1.0, spd: 8.0, atk: 40, ap: 56, def: 14, res: 22, ten: 0, pen: 0.08, ls: 0, range: 22, crit: 0.05, critDmg: 1.5 },
    basic: { type: 'magic', atk: 0.3, ap: 0.7, proj: 'bolt' }, ai: { backline: true, kite: 11, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['cover'], aim: ['carry', 'near'] },
    look: { pal: { g: '#fcd34d', G: '#f59e0b', w: '#f8fafc', W: '#cbd5e1', s: '#fde4d0', y: '#fef08a', e: '#38bdf8' },
      rows: [
        '.....gggggg.....',
        '....yyyyyyyy....',
        '...yyyyyyyyyy...',
        '...yyssssssyy...',
        '...ysesssesyy...',
        '....ssssssss....',
        'ww..wwgwwgww..ww',
        'WWw.wwwwwwww.wWW',
        'WWwwwgwwwwgwwWWW',
        '.WWwwwwwwwwwwWW.',
        '..WWsGwwwwGsWW..',
        '...Wwwwwwwwwww..',
        '....wwwGGwww....',
        '....wwwwwwww....',
        '....www..www....',
        '....www..www....',
        '...gggg..gggg...',
        '...gGgg..ggGg...'],
      weapon: '' },
    passive: { name: '잔상', desc: '기본 공격이 적에게 잔상을 1중첩 남깁니다(최대 8, 8초). 잔상이 있는 적에게 스킬이 적중하면 중첩만큼 방어를 무시하는 추가 피해를 주고 잔상이 사라집니다.',
      onBasic(b, u, t) { addImg(b, u, t, 1); },
      onDealt(b, u, t, res, o) {
        if (o.noPassive || !o.skill || !t.alive) return; const n = imgN(t); if (!n) return;
        t.st = t.st.filter(s => s.key !== 'sn_img'); ring(b, t.x, t.y, 3, '#fde047');
        b.deal(u, t, { type: 'true', raw: b.raw(u, 7, 0, 0.24) * n, via: '잔상', skill: true, splash: true, noPassive: true });
      } },
    skills: [
      { id: 'sn_s1', stack: { fn: imgN, min: 3 }, name: '신의위광', cost: 40, cd: 7, range: 28, sfx: 'nuke', desc: '지정한 위치에 잠시 뒤 땅에서 빛을 쏟아내 범위 안의 적에게 피해를 줍니다.', plan: foeIn(28),
        cast(b, u, pl) {
          const c = { x: pl.t.x, y: pl.t.y }; b.zone({ x: c.x, y: c.y, r: 7, dur: 0.7, owner: u, kind: 'warn', color: '#fde047' });
          b.later(0.7, bb => { if (!u.alive) return; ring(bb, c.x, c.y, 7, '#fde047'); bb.emit({ type: 'star', x: c.x, y: c.y }); bb.inCircle(bb.foes(u), c.x, c.y, 7).forEach(e => hit(bb, u, e, 'magic', bb.raw(u, 45, 0.1, 0.95), '신의위광', { splash: true })); });
        } },
      { id: 'sn_s2', name: '광신화', cost: 35, cd: 14, range: 12, sfx: 'buff', desc: '시전 즉시 주변 적을 2.5초간 실명(기본 공격이 빗나감)시키고, 4초간 이동속도와 공격속도가 25% 증가합니다.', plan: anyIn(12),
        cast(b, u) {
          ring(b, u.x, u.y, 12, '#fde047'); b.inCircle(b.foes(u), u.x, u.y, 12).forEach(e => b.cc(u, e, 'blind', 2.5));
          b.buff(u, 'sn_haste', 4, { name: '광신화', mul: { spd: 1.25, aspd: 1.25 } }); u.glow = '#fde047'; b.later(4, () => { u.glow = null; });
        } }
    ],
    ult: { id: 'sn_ult', name: '라이트닝보텍스', cd: 34, range: 30, sfx: 'nuke', desc: '빛을 10발 발사해 주변 적들을 맞춥니다. 맞은 적에게는 잔상이 1중첩씩 쌓입니다(이 스킬은 잔상을 터뜨리지 않습니다).', plan: anyIn(30),
      cast(b, u) {
        const fs = b.foes(u).filter(e => b.dist(u, e) <= 30); if (!fs.length) return; ring(b, u.x, u.y, 10, '#fde047');
        for (let i = 0; i < 10; i++) b.later(i * 0.12, bb => {
          if (!u.alive || bb.stunned(u)) return; const l = fs.filter(e => e.alive && !bb.hidden(e)), t = l[i % Math.max(1, l.length)]; if (!t) return;
          beamU(bb, u, t.x, t.y, 2, '#fde047'); ring(bb, t.x, t.y, 3, '#fde047'); hit(bb, u, t, 'magic', bb.raw(u, 12, 0.1, 0.32), '라이트닝보텍스', { splash: true, noPassive: true }); addImg(bb, u, t, 1);
        });
      } }
  };

  /* ---------- 43. 스팀맨 (건샷모드 ↔ 펀치모드) ---------- */
  const SM_PAL = { h: '#44403c', s: '#d6b08c', c: '#78350f', C: '#451a03', m: '#94a3b8', M: '#475569', o: '#fb923c', y: '#d97706', k: '#1c1917', g: '#e2e8f0' };
  const smFx = (b, u, t) => { u.mem.mvT = 0; if (t.alive) { ring(b, t.x, t.y, 4, '#fb923c'); hit(b, u, t, 'phys', b.raw(u, 26, 0.7), '전투기동', { noPassive: true }); } };
  FD.steamman = {
    id: 'steamman', name: '스팀맨', role: 'hunter', color: '#fb923c', title: '기계팔의 방랑전사',
    concept: '"도시의 정의는 나야."',
    stats: { hp: 820, mp: 220, aspd: 0.95, spd: 8.0, atk: 51, ap: 0, def: 28, res: 22, ten: 0.05, pen: 0.10, ls: 0.08, range: 18, crit: 0.05, critDmg: 1.5 },
    basic: rangedBasic, ai: { backline: true, kite: 10, threat: 1.05, style: {} }, form0: 'gun',
    tac: { act: ['basic', 'rush'], fight: ['coop', 'solo'], pos: ['none'], aim: ['carry', 'near'] },
    look: { res: 2,
      pal: { D: '#1a120a', h: '#5b3f24', Y: '#d4a04a', y: '#8a5a1a', H: '#3a2a1a', s: '#e0b48a', S: '#b98c63', g: '#67e8f9', x: '#94a3b8', X: '#475569',
            w: '#e5e7eb', K: '#2a1b10', r: '#b91c1c', c: '#6b4423', C: '#3f2a14', p: '#7c8f4a', k: '#2a1b10', o: '#fb923c' },
      rows: [
        '.......DhhhhhhhD................',
        '.......DHhHhHhhD................',
        '.......DhhhhhhhD................',
        '.......DhhhhhhhD................',
        '.....DDDYYYYYYYDDD..............',
        '....DhhhhhhhhhhhhhD.............',
        '.....DDDDDDDDDDDDD..............',
        '.....DHsssssssssHD..............',
        '...w.DHxwgxxxwgxHD..............',
        '....wDHxggsssggxHD..............',
        '...w..DssssKssssD.....w..w......',
        '...Dw.DSSSKKKSSSDD..w.....w.....',
        '..DYXDrrrrrrrrrrrrD..w...w......',
        '...DXDrrrrrrrrrrrXxxwx...XX.....',
        '..DcccccccCCCCcccxYYxx...XX.....',
        '..DcccccccCYYCcccxYYx....XX..XXX',
        '..DcccccccCCCCcccxyyyyyyyyyyyXXo',
        '..DcccccccCYYCccccYYYyYYyYYyYXXD',
        '..DcccccppCCCCccccYYYyYYyYYyYXoD',
        '..DcccccppCYYCccccYYYyYYyYYyYXoD',
        '..DYYYccccCCCCccccYYYyYYyYYyYXXD',
        '..DxxxccccCYYCppccyyyyyyyyyyyXXo',
        '..DxxxCCCcCCCCppcssxxxx......XXw',
        '..DxxxkkkkYYYYkkkssxxxx.......w.',
        '..DsssCCCcCCCCcccccD............',
        '..DsssccccCCCCcccccD............',
        '...DDDDCCCCCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '......DCpppCDCCCCCD.............',
        '......DCpppCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '.....DkkkkkkDkkkkkkD............',
        '.....DkkkkkkDkkkkkkD............',
        '.....DyykkkkDkkkkyyD............'],
      weapon: '' },
    looks: { punch: { res: 2,
      pal: { D: '#1a120a', h: '#5b3f24', Y: '#d4a04a', y: '#8a5a1a', H: '#3a2a1a', s: '#e0b48a', S: '#b98c63', g: '#67e8f9', x: '#94a3b8', X: '#475569',
            w: '#e5e7eb', K: '#2a1b10', r: '#b91c1c', c: '#6b4423', C: '#3f2a14', p: '#7c8f4a', k: '#2a1b10', o: '#fb923c' },
      rows: [
        '.......DhhhhhhhD................',
        '.......DHhHhHhhD................',
        '.......DhhhhhhhD................',
        '.......DhhhhhhhD................',
        '.....DDDYYYYYYYDDD..............',
        '....DhhhhhhhhhhhhhD.............',
        '.....DDDDDDDDDDDDD..............',
        '.....DHsssssssssHD..............',
        '...w.DHxwgxxxwgxHD..............',
        '....wDHxggsssggxHD..............',
        '...w..DssssKssssD......w........',
        '...Dw.DSSSKKKSSSDD...w..........',
        '..DYXDrrrrrrrrrrrrD...w..w......',
        '...DXDrrrrrrrrrrrxxxxw.w........',
        '..DcccccccCCCCcccxYYx...w.XXXXXX',
        '..DcccccccCYYCcccxYYxyyyy.XxxxyY',
        '..DcccccccCCCCcccxYYXYXYXYXXXXyy',
        '..DcccccccCYYCcccxxxXYXYXYXxxxyY',
        '..DcccccppCCCCcccccDXYXYXYXXXXyy',
        '..DcccccppCYYCcccccDXYXYXYXxxxyY',
        '..DYYYccccCCCCcccccD.yyyy.XXXXyy',
        '..DxxxccccCYYCppcccD..w...XXXXXX',
        '..DxxxCCCcCCCCppcccD.w.w........',
        '..DxxxkkkkYYYYkkkkcD....w.......',
        '..DsssCCCcCCCCcccccD............',
        '..DsssccccCCCCcccccD............',
        '...DDDDCCCCCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '......DCpppCDCCCCCD.............',
        '......DCpppCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '......DCCCCCDCCCCCD.............',
        '.....DkkkkkkDkkkkkkD............',
        '.....DkkkkkkDkkkkkkD............',
        '.....DyykkkkDkkkkyyD............'],
      weapon: '' } },
    passive: { name: '전투기동', desc: '스킬을 사용하면 6초 안의 다음 기본 공격이 추가 피해를 줍니다. 펀치 모드에서는 방어력이 25% 증가합니다.',
      stat(b, u, k, v) { return u.form === 'punch' && k === 'def' ? v * 1.25 : v; },
      onSkill(b, u, sk) { if (sk.id !== 'sm_ult') u.mem.mvT = b.t + b.sec(6); },
      onBasic(b, u, t) { if ((u.mem.mvT || 0) > b.t) smFx(b, u, t); },
      onHurt(b, u, src, res) { if (u.st.some(s => s.key === 'sm_guard')) u.mem.stored = (u.mem.stored || 0) + (res.dealt || 0); },
      tick(b, u) { u.gauge = { label: u.form === 'punch' ? '펀치 모드' : '건샷 모드', val: (u.mem.mvT || 0) > b.t ? 1 : 0, max: 1, color: u.form === 'punch' ? '#fbbf24' : '#fb923c' }; },
      onForm(b, u, form) {
        if (form === 'punch') { u.role.range = 6; u.role.kite = 0; u.role.backline = false; u.role.front = true; u.glow = '#fbbf24'; }
        else { u.role.range = u.f.stats.range; u.role.kite = 10; u.role.backline = true; u.role.front = false; u.glow = null; }
      } },
    forms: {
      gun: [
        { id: 'sm_g1', name: '섬광포', cost: 35, cd: 7, range: 34, sfx: 'nuke', desc: '[건샷] 전방 멀리 포를 쏘아 직선상의 적 모두에게 피해를 줍니다.', plan: foeIn(34),
          cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 36); beamU(b, u, e.x, e.y, 4, '#fb923c'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => hit(b, u, x, 'phys', b.raw(u, 42, 0.9), '섬광포', { path: true })); } },
        { id: 'sm_g2', name: '스나이핑', cost: 40, cd: 10, range: 44, sfx: 'nuke', desc: '[건샷] 멀리 있는 적을 정밀 저격해 큰 피해를 줍니다. 치명타가 터질 수 있습니다.',
          plan: weakFoe(44),
          cast(b, u, pl) { const t = pl.t; beamU(b, u, t.x, t.y, 2, '#fde047'); ring(b, t.x, t.y, 3, '#fde047'); hit(b, u, t, 'phys', b.raw(u, 64, 1.25), '스나이핑', { rollCrit: true }); } }
      ],
      punch: [
        { id: 'sm_p1', name: '대쉬펀치', cost: 35, cd: 8, range: 20, move: true, sfx: 'dash', desc: '[펀치] 전방으로 돌진해 경로의 적에게 피해를 주고 경직시킵니다.', plan: foeIn(20),
          cast(b, u, pl) {
            const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 20, -3); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#fbbf24');
            b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.4).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 44, 1.0), '대쉬펀치', { path: true }); b.cc(u, x, 'stagger', 0.8); });
          } },
        { id: 'sm_p2', name: '프로텍트', cost: 30, cd: 11, range: 12, sfx: 'shield', desc: '[펀치] 2.5초간 받는 피해를 50% 줄이며 피해를 비축합니다. 끝나면 비축한 피해만큼 전방 범위를 펀치해 피해를 줍니다.', plan: anyIn(14),
          cast(b, u) {
            u.mem.stored = 0; ring(b, u.x, u.y, 6, '#fbbf24');
            b.buff(u, 'sm_guard', 2.5, { name: '프로텍트', f: { dmgIn: 0.5, onEnd(bb, uu) {
              const st = uu.mem.stored || 0; uu.mem.stored = 0; if (!uu.alive) return;
              const t = bb.nearest(uu, bb.foes(uu).filter(e => bb.dist(uu, e) <= 14)); ring(bb, uu.x, uu.y, 6, '#fbbf24'); if (!t) return;
              cone(bb, uu, t, 13, 0.9, '#fbbf24');
              bb.inCone(bb.foes(uu), uu, t.x, t.y, 13, 0.9).forEach(e => { hit(bb, uu, e, 'phys', bb.raw(uu, 28, 0.6) + st * 1.2, '프로텍트', { splash: true }); });
            } } });
          } }
      ]
    },
    ult: { id: 'sm_ult', name: '모드변환', cd: 6.5, timed: true, range: 60, sfx: 'buff', desc: '전투 모드를 변환합니다. 건샷 모드: 원거리 사격 / 펀치 모드: 근접 돌진·방어력 +25%. 재사용 대기시간이 짧습니다.',
      plan: (b, u, en, al, strict) => {
        const n = b.nearest(u, en); if (!n) return null; const d = b.dist(u, n), to = u.form === 'gun' ? 'punch' : 'gun';
        if (!strict) return { to };
        if (u.form === 'gun') return d < 10 && u.hp > u.maxHp * 0.45 ? { to } : null;
        return d > 22 || (u.hp < u.maxHp * 0.35 && d < 14) ? { to } : null;
      },
      cast(b, u, pl) { b.setForm(u, pl.to); ring(b, u.x, u.y, 8, pl.to === 'punch' ? '#fbbf24' : '#fb923c'); } }
  };

  /* ---------- 44. 이트레인 ---------- */
  const eyePos = (b, u, i) => { const a = b.t * 0.09 + i * 2.094; return { x: u.x + Math.cos(a) * 4, y: u.y + Math.sin(a) * 4 }; };
  const supOn = (b, u) => !!(u.mem.sup && u.mem.sup.until > b.t && u.mem.sup.a.alive);
  const eyesN = (b, u) => (supOn(b, u) ? 1 : 3);
  const eyeShot = (b, u, t, n, from) => {
    if (!t || !t.alive || b.hidden(t)) return;
    for (let i = 0; i < n; i++) { const p = from || eyePos(b, u, i); slash(b, p.x, p.y, t.x, t.y, 1.2, '#22d3ee'); hit(b, u, t, 'magic', b.raw(u, 3, 0.05, 0.1), '공허의 눈', { noPassive: true, splash: true }); }
  };
  FD.itrain = {
    id: 'itrain', name: '이트레인', role: 'hunter', color: '#22d3ee', title: '외계 전투구체',
    concept: '"공허가 부른다..."',
    stats: { hp: 740, mp: 280, aspd: 1.0, spd: 7.5, atk: 48, ap: 40, def: 20, res: 14, ten: 0, pen: 0.08, ls: 0, range: 23, crit: 0.05, critDmg: 1.5 },
    basic: { type: 'magic', atk: 0.5, ap: 0.5, proj: 'bolt' }, ai: { backline: true, kite: 11, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['support', 'coop'], pos: ['cover'], aim: ['near', 'carry'] },
    look: { pal: { m: '#475569', M: '#1e293b', p: '#7c3aed', P: '#a78bfa', e: '#22d3ee', E: '#ecfeff', g: '#4ade80' },
      rows: [
        '................',
        '..e..........e..',
        '.eEe...MMMM.eEe.',
        '..e...MMmmMM.e..',
        '.....MmmmmmM....',
        '....MmmPPmmmM...',
        '...MmmPPPPmmmM..',
        '...MmPPeeePmmM..',
        '...MmPeEEEPmmM..',
        '...MmPPeeePmmM..',
        '...MmmPPPPmmmM..',
        '....MmmmmmmmM...',
        '.....MMmmmmMM...',
        '......MMMMMM....',
        '.....g.gg.g.....',
        '......g....g....',
        '................',
        '................'],
      weapon: '' },
    passive: { name: '공허의눈', desc: '주변에 공허의 눈 3개가 떠다니며, 기본 공격과 분광포를 쓸 때 같은 대상에게 함께 발사합니다. 지원으로 아군을 도울 때는 눈이 1개만 남습니다.',
      onBasic(b, u, t) { eyeShot(b, u, t, eyesN(b, u)); },
      tick(b, u) {
        if (b.t % 6 === 0) for (let i = 0; i < eyesN(b, u); i++) { const p = eyePos(b, u, i); slash(b, p.x, p.y, p.x + 0.05, p.y, 1.8, '#22d3ee'); }      // 소리가 나지 않는 'beam' 점으로 눈을 표현 ('aoe' 이벤트는 폭발음이 재생됨)
        if (supOn(b, u) && b.t % 10 === 0) { const a = u.mem.sup.a, t = a.target; if (t && t.alive && !b.hidden(t)) eyeShot(b, u, t, 2, { x: a.x, y: a.y - 3 }); }
        u.gauge = { label: supOn(b, u) ? '지원 중' : '공허의 눈', val: eyesN(b, u), max: 3, color: '#22d3ee' };
      } },
    skills: [
      { id: 'it_s1', name: '분광포', cost: 35, cd: 7, range: 24, sfx: 'nuke', desc: '레이저를 뿜어 직선상의 적에게 피해를 주고 5초간 부식시킵니다(방어력·저항력 20% 감소). 공허의 눈도 함께 발사합니다.', plan: foeIn(24),
        cast(b, u, pl) {
          const e = lineEnd(b, u, pl.t, 26); beamU(b, u, e.x, e.y, 3.5, '#22d3ee');
          b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.2).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 34, 0.2, 0.7), '분광포', { path: true }); b.buff(x, 'it_corr', 5, { name: '부식', good: false, src: u, mul: { def: 0.8, res: 0.8 } }); });
          eyeShot(b, u, pl.t, eyesN(b, u));
        } },
      { id: 'it_s2', name: '지원', cost: 30, cd: 12, range: 30, sfx: 'buff', desc: '아군에게 시전하면 6초간 공허의 눈 2개를 보내 그 아군이 공격하는 대상을 자동으로 공격합니다. 자신에게 시전하면 보호막을 생성합니다.',
        plan: (b, u, en, al) => {
          const c = (al || []).filter(a => a !== u && a.alive && b.dist(u, a) <= 30 && a.target && a.target.alive && !(u.mem.sup && u.mem.sup.until > b.t));
          if (c.length) return { a: c[0] };
          return en.some(e => b.dist(u, e) <= 20) ? { a: u } : null;
        },
        cast(b, u, pl) {
          const a = pl.a || u;
          if (a === u) { ring(b, u.x, u.y, 6, '#22d3ee'); b.buff(u, 'it_shield', 5, { name: '공허 보호막', f: { shield: b.raw(u, 55, 0, 0.7) } }); return; }
          u.mem.sup = { a, until: b.t + b.sec(6) }; ring(b, a.x, a.y, 6, '#22d3ee'); b.buff(a, 'it_eye', 6, { name: '공허의 눈 지원', src: u });
        } }
    ],
    ult: { id: 'it_ult', name: '알파머신건모드', cd: 38, range: 22, sfx: 'buff', desc: '4.5초간 이동할 수 없게 되는 대신 공격속도가 2.6배로 증가합니다.', plan: anyIn(22),
      cast(b, u) { ring(b, u.x, u.y, 8, '#22d3ee'); b.buff(u, 'it_gun', 4.5, { name: '알파머신건', mul: { aspd: 2.6 }, f: { root: true, onEnd(bb, uu) { uu.glow = null; } } }); u.glow = '#22d3ee'; } }
  };

  /* ---------- 45. 그레인져 (화살 자원 AI 포함) ---------- */
  const AR_MAX = 5, AR_REGEN = 1.4, EMP_COST = 3;
  const arN = u => (u.mem.ar === undefined ? AR_MAX : u.mem.ar);
  FD.grainger = {
    id: 'grainger', name: '그레인져', role: 'hunter', color: '#a855f7', title: '어둠에 잠식된 궁수',
    concept: '"모든것을 끝내고 돌아갈게..."',
    stats: { hp: 730, mp: 230, aspd: 1.05, spd: 8.2, atk: 60, ap: 0, def: 15, res: 15, ten: 0, pen: 0.15, ls: 0.06, range: 25, crit: 0.12, critDmg: 1.6 },
    basic: rangedBasic, ai: { backline: true, kite: 14, threat: 1.05, style: { ult: 'finish' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop', 'solo'], pos: ['cover'], aim: ['carry', 'weak'] },
    look: { pal: { h: '#1f1b2e', H: '#3b2a5a', s: '#cbd5e1', e: '#a855f7', b: '#4c1d95', B: '#7c3aed', t: '#e9d5ff', k: '#0a0612', c: '#2e1065', C: '#4c1d95' },
      rows: [
        '.....hhhhh......',
        '....hhHHHhh.....',
        '...hhHHHHHhh....',
        '...hHssssssh....',
        '...hHsessesHh.bB',
        '...hHssssssHh.bt',
        '....hcccccch.Bt.',
        '...hhcccCcchhBt.',
        '.shcccccccccc.sB',
        '.shccccCCcccc.sB',
        '..hcccCCCCccc.Bt',
        '..hhcccccccch.Bt',
        '...hccccccch..bB',
        '....cccccccc....',
        '....ccc..ccc....',
        '....CCC..CCC....',
        '...kkkk..kkkk...',
        '...kkkk..kkkk...'],
      weapon: '' },
    passive: { name: '어둠의화살', desc: '기본 공격은 화살을 1개 소모합니다(최대 5개, 1.4초마다 1개 충전). 화살이 없으면 기본 공격을 할 수 없습니다. AI는 흑.영이 준비되어 있으면 화살을 3개까지 모은 뒤 스킬을 사용합니다.',
      init(b, u) { u.mem.ar = AR_MAX; u.mem.arT = 0; },
      onBasic(b, u) {
        if (u.mem.emp) {                                                  // 흑.영 강화 기본 공격: 화살 3개 소모, 관통 + 추가 피해
          u.mem.emp = false; u.mem.ar = Math.max(0, arN(u) - (EMP_COST - 1)); u.st = u.st.filter(s => s.key !== 'gr_emp'); u.role.range = u.f.stats.range;
          const t = u.target; if (!t || !t.alive) return; const d = b.dir(u, t), ex = u.x + d.x * (u.f.stats.range + 12), ey = u.y + d.y * (u.f.stats.range + 12);
          slash(b, u.x, u.y, ex, ey, 3.5, '#a855f7');
          b.inLine(b.foes(u), u.x, u.y, ex, ey, 2.6).forEach(x => hit(b, u, x, 'phys', b.raw(u, 28, 0.7), '흑.영', { path: true, pierce: true, noPassive: true }));
        }
        u.mem.ar = Math.max(0, arN(u) - 1);
      },
      tick(b, u) {
        const m = u.mem; if (m.ar === undefined) m.ar = AR_MAX;
        if (m.ar < AR_MAX && ++m.arT >= b.sec(AR_REGEN)) { m.arT = 0; m.ar++; }
        if (m.emp && !u.st.some(s => s.key === 'gr_emp')) { m.emp = false; u.role.range = u.f.stats.range; }
        const skillReady = !m.emp && (u.cds.gr_s1 || 0) <= 0 && u.mp >= 40;
        // 자원 AI: 화살이 없거나, 흑.영이 준비됐는데 화살이 3개 미만이면 기본 공격을 아끼고 모읍니다 (화살이 가득 차 낭비될 때는 쏨)
        const hold = m.ar <= 0 || (skillReady && m.ar < EMP_COST && !u.st.some(s => s.key === 'gr_burst'));
        if (hold) b.buff(u, 'gr_hold', 0.15, { name: '조준', f: { disarm: true }, quiet: true });
        u.gauge = { label: m.emp ? '흑.영 준비' : '화살', val: m.ar, max: AR_MAX, color: m.emp ? '#e9d5ff' : '#a855f7' }; u.glow = m.emp ? '#a855f7' : null;
      } },
    skills: [
      { id: 'gr_s1', name: '흑.영', cost: 40, cd: 8, range: 22, sfx: 'buff', desc: '다음 기본 공격을 강화합니다. 강화된 기본 공격은 화살을 3개 소모하며 사거리가 늘고, 적들을 관통하고, 방어효과(보호막·피해감소)를 무시하며 추가 피해를 줍니다. 화살이 3개 이상 필요합니다.',
        avail: (b, u) => arN(u) >= EMP_COST, plan: foeIn(23),
        cast(b, u) { u.mem.emp = true; u.role.range = u.f.stats.range + 6; ring(b, u.x, u.y, 5, '#a855f7'); b.buff(u, 'gr_emp', 8, { name: '흑.영', f: { pierce: true } }); } },
      { id: 'gr_s2', name: '어둠발산', cost: 35, cd: 9, range: 22, sfx: 'aoe', desc: '자신 주변으로 어둠의 화살 10발을 생성해 사방으로 발사합니다. 화살은 소모하지 않습니다.', plan: foeIn(24),
        cast(b, u) {
          ring(b, u.x, u.y, 4, '#a855f7');
          for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.2, e = b.clampPos(u.x + Math.cos(a) * 25, u.y + Math.sin(a) * 25); slash(b, u.x, u.y, e.x, e.y, 1.8, '#a855f7'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 2.0).forEach(x => hit(b, u, x, 'phys', b.raw(u, 10, 0.4), '어둠발산', { path: true })); }
        } }
    ],
    ult: { id: 'gr_ult', name: '암흑찢기', cd: 36, range: 24, sfx: 'nuke', desc: '화살을 순간적으로 5개 모두 충전한 뒤 연속으로 빠르게 난사합니다. 모든 화살이 치명타로 적용됩니다.',
      plan: (b, u, en, al, strict) => { const t = b.nearest(u, en.filter(e => b.dist(u, e) <= 24)); if (!t) return null; return !strict || arN(u) <= 2 || t.hp < t.maxHp * 0.5 ? { t } : null; },
      cast(b, u, pl) {
        u.mem.ar = AR_MAX; lock(b, u, 0.8); b.buff(u, 'gr_burst', 1.2, { name: '암흑찢기', quiet: true }); u.glow = '#a855f7';
        for (let i = 0; i < 5; i++) b.later(i * 0.14, bb => {
          if (!u.alive || bb.stunned(u)) return; let t = pl.t.alive && !bb.hidden(pl.t) ? pl.t : bb.nearest(u, bb.foes(u).filter(e => bb.dist(u, e) <= 26)); if (!t) return;
          slash(bb, u.x, u.y, t.x, t.y, 2.2, '#e9d5ff'); ring(bb, t.x, t.y, 2.5, '#a855f7');
          bb.deal(u, t, { type: 'phys', raw: bb.raw(u, 14, 1.05) * bb.eff(u, 'critDmg'), via: '암흑찢기', skill: true, crit: true, proj: 'bolt', pierce: u.st.some(s => s.pierce) });
          u.mem.ar = Math.max(0, arN(u) - 1);
        });
        b.later(0.8, () => { u.glow = null; });
      } }
  };

  const air = (b, u, e, sec) => {
    if (!e.alive || e.st.some(s => s.ccImmune || s.invuln)) return;
    const d = sec * (1 - Math.min(0.85, b.eff(e, 'ten'))); if (d < 0.08) return;
    b.buff(e, 'airborne', d, { name: '에어본', good: false, f: { stun: true, cc: true }, src: u });
  };
  const amStk = t => { const s = t.st.find(x => x.key === 'antimatter'); return s ? (s.stk || 0) : 0; };
  const hardCC = u => u.st.some(s => s.stun || s.knock || s.stagger || s.fear || s.key === 'freeze');

  FD.angel = {
    id: 'angel', name: '엔젤', role: 'mage', color: '#fde68a', title: '천계의 여신',
    concept: '\"길을 잃은 자여, 빛 아래로 오라\"',
    stats: { hp: 680, mp: 340, aspd: 0.85, spd: 8.0, atk: 28, ap: 72, def: 10, res: 8, ten: 0.05, pen: 0.05, ls: 0, range: 22 },
    basic: { type: 'magic', atk: 0.3, ap: 0.7, proj: 'bolt' }, ai: { backline: true, kite: 12, threat: 0.7, style: { peel: true, stick: 'carry', ult: 'save' } },
    tac: { act: ['basic', 'retreat'], fight: ['support', 'coop'], pos: ['cover', 'none'], aim: ['carry', 'near'] },
    look: { res: 2, pal: { w: '#f8fafc', W: '#cbd5e1', v: '#94a3b8', l: '#fef9c3', y: '#fde047', Y: '#f59e0b', h: '#fde68a', H: '#eab308', s: '#fde5cf', S: '#f1c4a0', e: '#3b82f6', k: '#92400e', p: '#fda4af', m: '#e11d48', d: '#fff7ed', D: '#e2d6c4', c: '#38bdf8', C: '#0284c7', g: '#fbbf24', G: '#b45309' },
  rows: [
    '..........yyyyyyyyyyyy..........',
    '.....l..yy............yy..l.....',
    '..........YYYYYYYYYYYY..........',
    '............hhhhhhhh............',
    '........l.hhhhhhhhhhhh.l........',
    '..l......hhhhhhhhhhhhhh......l..',
    '.lll....hhhhhhhhhhhhhhhh....lll.',
    '.wlll..hhhhhhHhhhhHhhhhhh..lllw.',
    'wwwwlw.hhhhhhhsssshhhhhhh.wlwwww',
    'wWwwlwwhhhhskksssskkshhhhwwlwwWw',
    'wlWwwlhhhhsseesssseesshhhhlwwWlw',
    'wwlWwwhhhhspsssssssspshhhhwwWlww',
    'wwwlWwhhhhsssssmmssssshhhhwWlwww',
    'WwwwwWhhhhhSssssssssShhhhhWwwwwW',
    'lWWwwwhHhhhHSSssssSSHhhhHhwwwWWl',
    'wwlWlwhHhhHHHSSssSSHHHhhHhwlWlww',
    'wwwwWWlWlddddSSSSSSddddlWlWWwwww',
    'wwlwwwWWddggddddddddggddWWwwwwww',
    'WWWwwwwddddggddddddggddddwwwwWWW',
    '.wwWWWdddddggddddddggdddddWWWww.',
    '.wwwwwDdddddggddddggdddddDwwwlw.',
    '.wwwwdDdDdddggddddggdddDdDdwwww.',
    '.wwWWdDdDddDdDgddgDdDddDdDdWWww.',
    '..WwwdDdDddDdDgddgDdDddDdDdwwW..',
    '..wwdDdDdddggggggggggdddDdDdww..',
    '..wwdDdDdddgggCccCgggdddDdDdww..',
    '...wWDgwdddDdDCllCDdDdddwgDWw...',
    '...WwsssddDdDdCccCdDdDddssswW...',
    '....sssssdDdDdCCCCdDdDdsssss....',
    '.....SssddDdDddddddDdDddssS.....',
    '......WdggggggggggggggggdW......',
    '.......wGGGGGGGGGGGGGGGGw.......',
    '...........ssss..ssss...........',
    '...........ssss..ssss...........',
    '...........gyyggggyyg...........',
    '...........gggggggggg...........'],
  weapon: '' },
    passive: { name: '은총', desc: '엔젤 근처(18)의 아군이 받는 회복량과 보호막 수치가 15% 증가합니다.', healAura: { r: 18, mul: 1.15 } },
    skills: [
      { id: 'an_s1', tags: ['heal'], name: '치유의바람', cost: 40, cd: 8, range: 16, sfx: 'buff', desc: '주변으로 빛을 펼쳐 범위 안의 아군(자신 포함)을 회복시킵니다.',
        plan: (b, u, en, al) => (al.some(a => b.dist(u, a) <= 16 && a.hp < a.maxHp * 0.85) ? {} : null),
        cast(b, u) { ring(b, u.x, u.y, 16, '#fde68a'); b.inCircle(b.friends(u), u.x, u.y, 16).forEach(a => b.heal(u, a, b.raw(u, 45, 0, 0.75), '치유의바람')); } },
      { id: 'an_s2', name: '구원자', cost: 45, cd: 10, range: 28, move: true, sfx: 'shield', desc: '아군 쪽으로 이동해 자신과 주변 아군에게 보호막을 부여합니다.',
        plan: (b, u, en, al) => { const a = b.lowest(al.filter(x => x !== u && x.alive && b.dist(u, x) <= 28 && b.dist(u, x) > 4)); return a ? { a } : null; },
        cast(b, u, pl) {
          const a = pl.a; if (!a.alive) return;
          const e = dashTo(b, u, a, 28, 3); b.slide(u, e.x, e.y); ring(b, a.x, a.y, 9, '#fde68a');
          b.inCircle(b.friends(u), a.x, a.y, 9).forEach(x => b.shield(u, x, b.raw(u, 55, 0, 0.6), 3.5, '구원자'));
          b.shield(u, u, b.raw(u, 55, 0, 0.6), 3.5, '구원자');
        } }
    ],
    ult: { id: 'an_ult', name: '성역', cd: 40, range: 24, sfx: 'shield', desc: '자신 주변에 넓은 성역을 펼쳐 범위 안의 모든 아군에게 보호막을 부여합니다.',
      plan: (b, u, en, al, strict) => {
        const n = al.filter(a => b.dist(u, a) <= 24); if (!n.length) return null;
        if (strict && !(n.length >= 2 && en.some(e => b.dist(u, e) <= 34)) && !n.some(a => a.hp < a.maxHp * 0.5)) return null;
        return {};
      },
      cast(b, u) {
        ring(b, u.x, u.y, 24, '#fef9c3'); ring(b, u.x, u.y, 14, '#fde68a');
        b.inCircle(b.friends(u), u.x, u.y, 24).forEach(a => b.shield(u, a, b.raw(u, 130, 0, 1.0), 5, '성역'));
      } }
  };

  FD.oba = {
    id: 'oba', name: '오바', role: 'warrior', color: '#f97316', title: '무적무패의 프로레슬러',
    concept: '\"내 앞에서 무릎 꿇어라!\"',
    stats: { hp: 1000, mp: 220, aspd: 0.9, spd: 8.1, atk: 63, ap: 0, def: 34, res: 24, ten: 0.12, pen: 0.05, ls: 0.28, range: 6 },
    basic: meleeBasic, ai: { front: true, threat: 1.0, style: { engage: true, ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['near', 'weak'] },
    look: { res: 2, pal: { h: '#111827', s: '#6b4423', a: '#8a5a33', S: '#3f2614', e: '#f8fafc', k: '#0b0f19', o: '#f97316', O: '#fde047', g: '#fbbf24', G: '#b45309', t: '#ea580c', T: '#9a3412', r: '#dc2626', b: '#1f2937', B: '#4b5563', m: '#7f1d1d' },
  rows: [
    '...........hhhhhhhhhh...........',
    '..........hhhhhhhhhhhh..........',
    '.........hhhhhhhhhhhhhh.........',
    '.........hhsssssssssshh.........',
    '.........sskkkksskkkkss.........',
    '.........sskeeksskeekss.........',
    '.........ssssssssssssss.........',
    '.........sssssSSSSsssss.........',
    '.........ssssSssssSssss.........',
    '.........sssshhhhhhssss.........',
    '.........sssssmmmmsssss.........',
    '..........ssshhhhhhsss..........',
    '..........sssssSSsssss..........',
    '......sssssssssSSsssssssss......',
    '....saaasssssss..sssssssaaas....',
    '...saaaassaaaaaSSaaaaassaaaas...',
    '...saaaasaaaaaaSSaaaaaasaaaas...',
    '...ssssasaaaaaaSSaaaaaasassss...',
    '...aaaassaaaaaaSSaaaaaassaaaa...',
    '..saaaassSSSSSSSSSSSSSSssaaaas..',
    '..saaaassSSSSSSSSSSSSSSssaaaas..',
    '..saaaassSsaaaaSSaaaasSssaaaas..',
    '..sssssssSsssssSSsssssSsssssss..',
    '..sssssssSsaaaaSSaaaasSsssssss..',
    '..sssssSsSsssssSSsssssSsSsssss..',
    '..sSsas.sSsaggggggggasSs.sasSs..',
    '..sSsss.ggggOrrrrrrOgggg.sssSs..',
    '..sSsss.ggggOrrrrrrOgggg.sssSs..',
    '..OOOOO.GGGGOrrrrrrOGGGG.OOOOO..',
    '..ggggg.oooooooTTooooooo.ggggg..',
    '..GGGGG.OttTtttTTtttTttO.GGGGG..',
    '..sssss.OttTtttTTtttTttO.sssss..',
    '..SsssS..OOOOOO..OOOOOO..SsssS..',
    '.........TTTTTT..TTTTTT.........',
    '.........oBBBBo..oBBBBo.........',
    '.........kkkkkk..kkkkkk.........'],
  weapon: '' },
    passive: { name: '오바에너지', desc: '아군이 지고 있을수록, 자신의 체력이 낮을수록, 주변에 아군이 없을수록 공격력·방어력·저항력·이동속도가 상승합니다. (최대 +50%)',
      stat(b, u, k, v) {
        if (k !== 'atk' && k !== 'def' && k !== 'res' && k !== 'spd') return v;
        const sc = b.score || [0, 0], behind = Math.max(0, Math.min(1, (sc[1 - u.team] - sc[u.team]) / 30));
        const lost = 1 - u.hp / u.maxHp, alone = b.units.some(a => a !== u && a.team === u.team && a.alive && !a.struct && Math.hypot(a.x - u.x, a.y - u.y) <= 25) ? 0 : 1;
        const bonus = 0.15 * behind + 0.2 * lost + 0.15 * alone;
        return k === 'spd' ? v * (1 + bonus * 0.4) : v * (1 + bonus);
      } },
    skills: [
      { id: 'ob_s1', tags: ['gapclose', 'control'], name: '라이징어퍼컷', cost: 35, cd: 8, range: 16, move: true, sfx: 'dash', desc: '달려가면서 어퍼컷을 날려 적중한 적에게 피해를 주고 공중으로 띄웁니다(에어본).', plan: foeIn(16),
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 16, -2); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#f97316');
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 38, 1.2), '라이징어퍼컷', { path: true }); air(b, u, x, 1.0); });
        } },
      { id: 'ob_s2', name: '피자토스', cost: 45, cd: 11, range: 10, sfx: 'nuke', desc: '전방의 단일 적을 제압해 멀리 날려버립니다. 적이 날아간 후 땅에 떨어지면 피해를 줍니다.', plan: foeIn(10),
        cast(b, u, pl) {
          const t = pl.t; lock(b, u, 0.3); ring(b, t.x, t.y, 5, '#f97316');
          b.knock(u, t, 36, u);
          b.later(0.45, bb => { if (!t.alive) return; ring(bb, t.x, t.y, 6, '#f97316'); hit(bb, u, t, 'phys', bb.raw(u, 100, 1.2), '피자토스'); bb.cc(u, t, 'stagger', 0.5); });
        } }
    ],
    ult: { id: 'ob_ult', name: '폴프롬그레이스', cd: 38, range: 12, sfx: 'nuke', desc: '전방의 단일 적을 제압해 높이 들어 올린 뒤 땅에 내리꽂아 큰 피해를 줍니다.', plan: foeIn(12),
      cast(b, u, pl) {
        const t = pl.t; lock(b, u, 0.9); ring(b, t.x, t.y, 5, '#fde047'); air(b, u, t, 1.0);
        b.later(0.85, bb => {
          if (!u.alive || bb.stunned(u)) return; const tg = t.alive ? t : null; if (!tg) return;
          ring(bb, tg.x, tg.y, 9, '#ef4444'); hit(bb, u, tg, 'phys', bb.raw(u, 160, 1.6), '폴프롬그레이스'); bb.cc(u, tg, 'stun', 1.0);
        });
      } }
  };

  FD.stardust = {
    id: 'stardust', name: '스타더스트', role: 'assassin', color: '#a78bfa', title: '별의 기운으로 적을 녹이는 어둠의 형체',
    concept: '\"별은 빛나기 위해 죽는다\"',
    stats: { hp: 800, mp: 260, aspd: 1.0, spd: 9.2, atk: 30, ap: 64, def: 24, res: 24, ten: 0, pen: 0.12, ls: 0.28, range: 6 },
    basic: { type: 'magic', atk: 0.5, ap: 0.6, proj: 'melee' }, ai: { threat: 0.95, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['weak', 'back'] },
    look: { res: 2, pal: { n: '#120b3a', N: '#2a1f6e', u: '#3f2f9c', U: '#5b46c9', v: '#7c3aed', p: '#c084fc', m: '#f0abfc', w: '#ffffff', y: '#fde047', c: '#67e8f9', C: '#0891b2', V: '#4c1d95' },
  rows: [
    '......c.........................',
    '...........v..v..v..v....w......',
    '........v..vvvp..pvvv..v........',
    '.w......vv.vvvp..pvvv.vv........',
    '.........vvpvpp..ppvpvv.........',
    '.........vvNNNNNNNNNNvv.......y.',
    '......vvvvvNnnnnnnnnNvvvvv......',
    '.......vvvpcwwcnncwwcpvvv.......',
    '........vppCwwCnnCwwCppv........',
    '.........vpNnnnnnnnnNpv.........',
    '....v.....vNcwnnnnwcNv.....v....',
    '....vv.....NnnVVVVnnN.....vv....',
    '.....vv....NNNNNNNNNN....vv.....',
    '..vvppvvUUUUUUUNNUUUUyUUvvppvv..',
    '....pwvvUUUUUUU..UUUUUUUvvwp....',
    '.....vvvUUUUUUUccUUUUUUUvvv.....',
    '....vvv.UUUUwUUccUUUUUUU.vvv....',
    '...vNuuuuyuuuuyppyuuuuyuuuuNv...',
    'y...NUuuNNppuppccppuppNNuuUN....',
    '....NUuuNNuuyuuccuuyuuNNuuUN....',
    '....NUuuNNupuuuccuuupuNNuuUN....',
    '....NpuuNNupuuuccuuwpuNNuupN....',
    '....NwuuNNyuuuwccuuuuyNNuuUN...c',
    '....NUuuNNuppuuccuuppuNNuuUN....',
    '....NUuuNNNNNyNccNyNNNNNuuUN....',
    '....vvvvNNNNNNNyyNNNNNNNvvvv....',
    '....vvvvppppppywwyppppppvvvv....',
    '....ccc.VNcuuuNyyNuuuuNV.ccc....',
    '...cwwcc.NUUUUNyyNUUUUN.ccwwc...',
    '...cwwwc.NuuuuN..NuuuuN.cwwwc...',
    '.w.ccwcc.NuuuuN..NuuyuN.ccwcc...',
    '....ccc..wuuuuN..NuuuuN..ccc....',
    '.........NNNNNN..NNNNNN.........',
    '.........yVVVVN..NVVVVy.......y.',
    '.......p..p..c....c..p..c.......',
    '...........yp.w..w.py...........'],
  weapon: '' },
    passive: { name: '반물질', desc: '스타더스트에게 피해를 입은 적에게 반물질 스택(최대 8, 8초)이 쌓입니다. 스택 하나당 방어력과 저항력이 4% 감소합니다.',
      onDealt(b, u, t, res, o) {
        if (!(res.dealt > 0) || t.struct) return;
        const m = (u.mem.am = u.mem.am || {}); if (m[t.id] > b.t) return; m[t.id] = b.t + b.sec(0.4);
        const n = Math.min(8, amStk(t) + 1), k = 1 - 0.04 * n;
        b.buff(t, 'antimatter', 8, { name: '반물질 ×' + n, good: false, mul: { def: k, res: k }, f: { stk: n }, src: u });
      } },
    skills: [
      { id: 'sd_s1', name: '스타쉽페인', cost: 40, cd: 9, range: 40, move: true, sfx: 'pierce', desc: '전방 아주 긴 거리를 순식간에 돌진하며 지나친 적들에게 피해를 줍니다.', plan: foeIn(40),
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 48, -14); b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 5, '#a78bfa');
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.5).forEach(x => hit(b, u, x, 'magic', b.raw(u, 45, 0.38, 0.94), '스타쉽페인', { path: true }));
        } },
      { id: 'sd_s2', name: '더스트스톰', cost: 40, cd: 10, range: 9, sfx: 'aoe', desc: '잠시 멈춰 회전하며 주변 범위의 적에게 매 틱 피해를 줍니다. 도중에 군중 제어를 받으면 중단됩니다.', plan: foeIn(9),
        cast(b, u) {
          b.buff(u, 'sd_spin', 1.6, { name: '더스트스톰', quiet: true, f: { channel: true } }); ring(b, u.x, u.y, 9, '#a78bfa');
          let stop = false;
          for (let i = 1; i <= 8; i++) b.later(0.2 * i, bb => {
            if (stop || !u.alive) return;
            if (hardCC(u)) { stop = true; u.st = u.st.filter(s => s.key !== 'sd_spin'); return; }
            ring(bb, u.x, u.y, 9, '#c084fc');
            bb.inCircle(bb.foes(u), u.x, u.y, 9).forEach(x => hit(bb, u, x, 'magic', bb.raw(u, 15, 0.19, 0.5), '더스트스톰', { splash: true }));
            if (i === 8) u.st = u.st.filter(s => s.key !== 'sd_spin');
          });
        } }
    ],
    ult: { id: 'sd_ult', stack: { fn: amStk, min: 4 }, name: '중성자폭발', cd: 38, range: 28, sfx: 'nuke', desc: '전방의 둥근 범위를 폭발시켜 피해를 줍니다. 적이 가진 반물질 스택 하나당 추가 피해를 줍니다.', plan: foeIn(28),
      cast(b, u, pl) {
        const d = b.dir(u, pl.t), l = Math.min(b.dist(u, pl.t), 22), c = b.clampPos(u.x + d.x * l, u.y + d.y * l);
        lock(b, u, 0.6); ring(b, c.x, c.y, 11, '#c4b5fd');
        b.later(0.6, bb => {
          if (!u.alive || bb.stunned(u)) return; ring(bb, c.x, c.y, 11, '#a78bfa'); ring(bb, c.x, c.y, 6, '#ffffff');
          bb.inCircle(bb.foes(u), c.x, c.y, 11).forEach(x => { const n = amStk(x); hit(bb, u, x, 'magic', bb.raw(u, 100 + 28 * n, 0.25, 1.12 + 0.15 * n), '중성자폭발', { splash: true }); });
        });
      } }
  };

  const RN_MAX = 8, CC_MAX = 12;
  const rnSync = (b, u) => { u.role.range = u.f.stats.range + (u.mem.rn || 0) * 0.4 + (u.form === 'fallen' ? 1.5 : 0) + (b.has(u, 'rn_blade') ? 1 : 0); };
  const ccPain = (b, u) => {
    const m = u.mem; if (b.t - (m.pT || -99) < b.sec(0.25)) return;
    m.pT = b.t; m.pn = (m.pn || 0) + 1;
    if (m.pn < CC_MAX) return;
    m.pn = 0; ring(b, u.x, u.y, 11, '#f43f5e'); ring(b, u.x, u.y, 6, '#fecdd3');
    b.inCircle(b.foes(u), u.x, u.y, 11).forEach(e => hit(b, u, e, 'magic', b.raw(u, 55, 0.3, 0.5), '고통의환희', { splash: true }));
    b.heal(u, u, 60 + u.maxHp * 0.07, '고통의환희');
  };

  /* ================= 48. 레니게이드 ================= */
  FD.renegade = {
    id: 'renegade', name: '레니게이드', role: 'mage', color: '#a78bfa', title: '마법의 칼을 벼리는 타락천사',
    concept: '\"신이 버린 게 아니다, 내가 버린 것이다\"',
    stats: { hp: 840, mp: 300, aspd: 0.92, spd: 8.2, atk: 24, ap: 66, def: 26, res: 24, ten: 0.06, pen: 0.10, ls: 0.21, range: 10.5 },
    basic: { type: 'magic', atk: 0.3, ap: 0.7, proj: 'melee' }, ai: { threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['weak', 'near'] },
    look: { res: 2, pal: { n: '#0c0814', N: '#241a3c', V: '#4c1d95', v: '#a78bfa', h: '#f4d36a', H: '#fff3b0', s: '#f6d9bd', S: '#d9a87c', w: '#f8fafc', W: '#cbd5e1', y: '#fbbf24', Y: '#fff7c2', p: '#8b5cf6', k: '#0b0818', r: '#ef4444', m: '#9a3412' },
      rows: [
        '............yy.yYy.yy...........',
        '..............yhhhy.............',
        '.VV..........hHhhhHh............',
        '.VV.........HhHhHhHhh...........',
        '.VnVV......hhhhhhhhhhh..........',
        '.VVNnV.....hhhhhhhhhhh..........',
        '..VnNVV...hhhhhhhhhhhhh.........',
        '..VnnNNV..hhhhsssshhhh..........',
        '..VnnnNV..hhsSssssSshh..........',
        '..VNNnnNV.h.skrssrkshh..........',
        '.VnnnNNnV.h.SssssssS.h..........',
        'VnnnnnNnnVh.sssmmSss.h..........',
        'VNNNnnnNNNh.sssssssshh....V.....',
        'VnnnNNNNnNV..ssssss.....N.......',
        'VnnnnnYnNyyyyyyyyyyyyyyN.Y......',
        '.VnnnnNwwwwwwwwyywwwwwwww.......',
        '.VnNNNNwwwwwWwwyywwWw.wwwN......',
        '.VNnnnNwwwwwWwwyywwWw.www.......',
        '.VnnnnNwwwwwWwwyywwWw.www.......',
        '.VnnNNnwwwwwWwwyywwWw.www..V....',
        'VnnNnnnwwwwwWwwyywwWw.www.......',
        'VNNnnnNwwwwwWwwyywwWw.www.v.....',
        'VnnnnNNwwwpppppYYpppppwww.vp....',
        '.VnnnVnyyyppppppppppppyyy.vp....',
        '.VVnVVnyyywwwwwyywwwwwyyy.vp....',
        '..VnV.VssswWwwwyywwwWwsss.vp....',
        '...V...ssswWwwwyywwwWwsss.vp....',
        '.......V.wwWwwwyywwwWww...vp....',
        '.........wwWwwwyywwwWwww..v.....',
        '....N....wwWwwwyywwwWwww..V.....',
        '.........wwWwwwyywwwWwww........',
        '........yyyyyyyyyyyyyyyyy.......',
        '...........kkkk..kkkk...........',
        '...........kkkk..kkkk...........'],
      weapon: '' },
    looks: { fallen: { res: 2, pal: { n: '#05030c', N: '#1a1030', V: '#7c3aed', v: '#c084fc', a: '#2e1065', d: '#8a6a1e', D: '#d9b34a', g: '#8b7aa8', u: '#1b1233', r: '#ef4444', R: '#fecaca', k: '#05030c', m: '#7f1d1d' },
      rows: [
        'VV.........rr..r.r.rr.........VV',
        'VNV..........r.dddr...........VV',
        'VnVV.........ddddddd........VVnV',
        'VnNnV.......DddDddDdd......VnNnV',
        'VVnNVV.....ddddddddddd....VVNnV.',
        '.VnnNNV....ddddddddddd...VNNnnV.',
        '.VnnnNV...ddddddddddddd..VNnnnV.',
        '.VnnnnNV..ddddggggdddd..VNnnnnV.',
        '.VNNnnnNV.ddgrggggrgdd.VNnnnNNV.',
        'VVnnNNnnV.darRRggRRgddaVnnNNnnVV',
        'VnnnnnNnnadaggggggrgadaanNnnnnnV',
        'VNNnnnnNaadagrgkkkggadaaannnnNNV',
        'VnnNNNNNaadaggggggggddaaaNNNNnnV',
        'VnnnnnnaaadaaggggggaadaaaannnnnV',
        'VnnnnnnaaVVVVVVVVVVVVVVaaannnnnV',
        'VnnnnNNuuuuuuuuVVuuuuVuuuaNnnnnV',
        'VnNNNnnuuuuuuruVVuuuuauuuanNNNnV',
        'VNnnnnNuuuuuuuuVVuruuauuuannnnNV',
        'VnnnnvauuuuuuruVVuuuuauuuavnnnnV',
        'VnnnnvnuuuuuuuuVVuruuauuuavnnnnV',
        'VnnNNvnuuuuuuruVVuuuuauuuavNNnnV',
        'VnNnnvNuuuuuuuuVVuruuauuuavnnNnV',
        'VNnnnvNuuuNNNNNNNNNNNNuuuavnnnNV',
        'VnnnnvNuuuNNNNNNNNNNNNuuuavnnnnV',
        '.Vnnnvnuuuuuuuuuuuuuuuuuunvnnna.',
        '.VVnVvnggguuuuuuuuuuuugggnvNnVV.',
        '.aVnVvVgrgruuuuuuuuuuugrgVvVVV..',
        '...V.vVggguuuuuuuuuruugggVv.V...',
        '.....RVruuuuuuruuuuuuuuurVR.....',
        '.......Vuuuuuuuuuuuuuuuuu....a..',
        '..a....Vuruuuuuuuuuuuuruu.......',
        '...............VV...............',
        '.....a.....kkkk..kkkk.....a.....',
        '...........kkkk..kkkk...........'],
      weapon: '' } },
    passive: { name: '변절의검', desc: '자신이 적을 처치하거나 처치에 관여할 때마다 공격 속도(+4.5%)와 사거리(+0.4)가 증가합니다. (최대 8중첩, 사망해도 유지되며 해당 경기 동안 영구적으로 누적)',
      init(b, u) { u.mem.rn = u.rnKeep || 0; u.mem.rh = {}; u.mem.ki = b.rec.kills.length; },
      onDealt(b, u, t, res) { if (res.dealt > 0 && !t.struct) (u.mem.rh = u.mem.rh || {})[t.id] = b.t; },
      stat(b, u, k, v) { return k === 'aspd' ? v * (1 + 0.045 * (u.mem ? u.mem.rn || 0 : 0)) : v; },
      onForm(b, u, form) { if (form === 'fallen') { u.scale = 1.3; u.glow = '#7c3aed'; } else { u.scale = 1; u.glow = b.has(u, 'rn_blade') ? '#a78bfa' : null; } },
      tick(b, u) {
        const m = u.mem, ks = b.rec.kills; if (m.ki === undefined || m.ki > ks.length) m.ki = ks.length;
        for (; m.ki < ks.length; m.ki++) {
          const K = ks[m.ki]; if (K.kt !== u.team) continue;
          const h = m.rh && m.rh[K.v];
          if (K.k === u.id || (h && b.t - h <= b.sec(6))) m.rn = Math.min(RN_MAX, (m.rn || 0) + 1);
        }
        u.rnKeep = m.rn || 0; rnSync(b, u);
        u.gauge = { label: '변절', val: m.rn || 0, max: RN_MAX, color: '#a78bfa' };
      } },
    skills: [
      { id: 'rn_s1', name: '이단의칼날', cost: 40, cd: 12, range: 10, sfx: 'buff', desc: '6초 동안 마법대검을 소환해 싸웁니다. 기본 공격이 적중할 때마다 추가 고정 피해를 줍니다.', plan: anyIn(10),
        cast(b, u) {
          b.buff(u, 'rn_blade', 6, { name: '마법대검', f: { onEnd(bb, uu) { if (uu.form !== 'fallen') uu.glow = null; } } });
          if (u.form !== 'fallen') u.glow = '#a78bfa'; ring(b, u.x, u.y, 6, '#a78bfa');
          u.bm.push({ until: b.t + b.sec(6), fn(bb, uu, tt) { hit(bb, uu, tt, 'true', bb.raw(uu, 22, 0, 0.3), '이단의칼날', { noLeech: true }); ring(bb, tt.x, tt.y, 3, '#c4b5fd'); } });
        } },
      { id: 'rn_s2', name: '찢어진성약', cost: 50, cd: 11, range: 12, sfx: 'aoe', desc: '양손에 마법검을 소환해 전방을 X자로 그어 피해를 주고 체력을 회복합니다. 두 칼날이 교차하는 지점의 적에게는 치명 피해(×1.7)를 줍니다.', plan: foeIn(12),
        cast(b, u, pl) {
          const d = b.dir(u, pl.t), p = { x: -d.y, y: d.x }, cx = u.x + d.x * 8, cy = u.y + d.y * 8, fs = b.foes(u);
          const a1 = [cx - d.x * 8 - p.x * 8, cy - d.y * 8 - p.y * 8, cx + d.x * 8 + p.x * 8, cy + d.y * 8 + p.y * 8];
          const a2 = [cx - d.x * 8 + p.x * 8, cy - d.y * 8 + p.y * 8, cx + d.x * 8 - p.x * 8, cy + d.y * 8 - p.y * 8];
          slash(b, ...a1, 4, '#a78bfa'); slash(b, ...a2, 4, '#c4b5fd'); ring(b, cx, cy, 5, '#ede9fe');
          const h1 = b.inLine(fs, ...a1, 2.6), h2 = b.inLine(fs, ...a2, 2.6), all = [...new Set([...h1, ...h2])];
          all.forEach(e => { const x = (h1.includes(e) && h2.includes(e)) || Math.hypot(e.x - cx, e.y - cy) <= 4.8; hit(b, u, e, 'magic', b.raw(u, 50, 0, 0.78) * (x ? 1.7 : 1), '찢어진성약', { splash: true, crit: x }); });
          b.heal(u, u, b.raw(u, 28, 0, 0.3) + Math.min(3, all.length) * 14, '찢어진성약');
        } }
    ],
    ult: { id: 'rn_ult', name: '완전타락', cd: 46, range: 14, sfx: 'nuke', desc: '9초 동안 완전한 타락천사로 현현합니다. 시전 즉시 주변 적에게 피해를 주고 공포에 빠뜨리며, 지속 시간 동안 생명력 흡수가 크게 오르고 방어력·저항력·공격 속도가 증가합니다.',
      plan: (b, u, en, al, strict) => {
        const n = en.filter(e => b.dist(u, e) <= 14); if (!n.length) return null;
        if (strict && !(n.length >= 2 || u.hp < u.maxHp * 0.6 || n.some(e => e.hp < e.maxHp * 0.45))) return null;
        return {};
      },
      cast(b, u) {
        b.setForm(u, 'fallen'); ring(b, u.x, u.y, 13, '#7c3aed'); ring(b, u.x, u.y, 7, '#0c0814');
        b.inCircle(b.foes(u), u.x, u.y, 13).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 70, 0, 0.8), '완전타락', { splash: true }); b.cc(u, e, 'fear', 1.6); });
        b.buff(u, 'rn_fall', 9, { name: '완전타락', add: { ls: 0.34 }, mul: { def: 1.12, res: 1.12, aspd: 1.1 }, f: { onEnd(bb, uu) { bb.setForm(uu, 'normal'); } } });
      } }
  };

  /* ================= 49. 카르세르 ================= */
  FD.carcer = {
    id: 'carcer', name: '카르세르', role: 'guardian', color: '#94a3b8', title: '우주감옥의 흉악범',
    concept: '\"고통이야말로 내가 살아있다는 증거지\"',
    stats: { hp: 1160, mp: 220, aspd: 0.75, spd: 7.2, atk: 54, ap: 34, def: 40, res: 36, ten: 0.22, pen: 0.06, ls: 0, range: 7 },
    basic: meleeBasic, ai: { front: true, threat: 1.3, style: { peel: true, stick: 'backline', ult: 'save' } },
    tac: { act: ['basic'], fight: ['coop'], pos: ['front'] },
    look: { res: 2, pal: { s: '#c7a58c', S: '#8f6e5a', w: '#e5e7eb', W: '#9ca3af', n: '#1f2a44', y: '#fbbf24', m: '#94a3b8', M: '#475569', X: '#334155', k: '#0b1020', e: '#f8fafc', R: '#b91c1c' },
      rows: [
        '................s...............',
        '.............sssssss............',
        '............sssssssRs...........',
        '............sssssssRs...........',
        '...........ssSSssSSRRs..........',
        '...........skkkkkkkkRs..........',
        '...........SseksskesSs..........',
        '...........sssssssssss..........',
        '............ssekkesss...........',
        '............sskkkksss...........',
        '............ssssssss............',
        '...........SSSSSsSSSS...........',
        '.....sss...SSSSSSSSSS...sss.....',
        '....sSssswwwnnnnnnnnwwwsssSs....',
        '...ssSsssswwnnnnnnnnwwssssSss...',
        '...sSSssssywwwwnnwwwwyssssSSs...',
        '...ssSsssswnnnwnnwnnnwssssSss...',
        '...ssSsSsswwwwnnnnwwwwssSsSss...',
        '...ssSsssswwwwwyywwwwwssssSss...',
        '....sSsssWwwwwnnnnwwwwWsssSs....',
        '...WWWWWWWWwwwwwwwwwwWWWWWWWW...',
        '...wnnwwwwwwwwywwywwwwwwwwnnw...',
        '...wnnwwwwwnnnnnnnnnnwwwwwnnw...',
        '...wwwwwwwwnnnnyynnnnwwwwwwww...',
        '...mmm..nnnnnnnyynnnnnnn........',
        '...mmm....nnnnnn.nnnnnn.........',
        '....M.....nnnnnn.nnnnnn.........',
        '...m......nnnnnn.nnnnnn.........',
        '...m......mmmmmm.mmmmmm....XWX..',
        '..M.....M.mmmmmm.mmmmmmm..XWXXX.',
        '.m.....m.MMMMMMM.MMMMMM.M.XXXXX.',
        '.M....M...nnnnnn.nnnnnn..mXXXXX.',
        '.........kkkkkkkkkkkkkk....XXX..',
        '.........kkkkkkkkkkkkkk...kkkkk.'],
      weapon: '' },
    passive: { name: '고통의환희', desc: '피해를 받을 때마다 고통이 중첩됩니다. 12중첩이 되면 주변 적에게 피해를 주고 자신의 체력을 회복한 뒤 초기화됩니다.',
      onHurt(b, u, src, res) { if (res.dealt > 0) ccPain(b, u); },
      tick(b, u) {
        const m = u.mem, s = m.soak;
        if (s) b.friends(u).forEach(a => {
          if (a === u || !a.st.some(x => x.key === 'cs_link')) return;
          const cur = a.taken || 0, prev = s.last[a.id]; s.last[a.id] = cur;
          if (prev === undefined || cur <= prev) return;
          const x = (cur - prev) * 0.25; u.hp = Math.max(1, u.hp - x); u.taken = (u.taken || 0) + x; s.total += x; ccPain(b, u);
        });
        u.gauge = s ? { label: '흡수', val: Math.min(300, Math.round(s.total)), max: 300, color: '#38bdf8' } : { label: '고통', val: m.pn || 0, max: CC_MAX, color: '#f43f5e' };
      } },
    skills: [
      { id: 'cs_s1', name: '에너지흡수', cost: 50, cd: 14, range: 14, sfx: 'shield', desc: '4.5초 동안 주변(14) 아군이 받는 피해가 20% 감소하고, 그 일부를 카르세르가 대신 받습니다. 끝나면 대신 받은 피해에 비례한 피해를 주변 적에게 줍니다.',
        plan: (b, u, en, al) => (al.some(a => a !== u && b.dist(u, a) <= 14) && en.some(e => b.dist(u, e) <= 22) ? {} : null),
        cast(b, u) {
          const s = u.mem.soak = { last: {}, total: 0 }; ring(b, u.x, u.y, 14, '#38bdf8');
          b.inCircle(b.friends(u), u.x, u.y, 14).forEach(a => { if (a === u) return; s.last[a.id] = a.taken || 0; b.buff(a, 'cs_link', 4.5, { name: '에너지 연결', f: { dmgIn: 0.8 }, src: u }); });
          b.buff(u, 'cs_main', 4.5, { name: '에너지흡수', f: { onEnd(bb, uu) {
            const t = uu.mem.soak; uu.mem.soak = null; if (!t || !uu.alive) return;
            const dmg = Math.min(420, 40 + t.total * 1.4); ring(bb, uu.x, uu.y, 12, '#38bdf8'); ring(bb, uu.x, uu.y, 6, '#e0f2fe');
            bb.inCircle(bb.foes(uu), uu.x, uu.y, 12).forEach(e => hit(bb, uu, e, 'magic', dmg, '에너지흡수', { splash: true }));
          } } });
        } },
      { id: 'cs_s2', name: '벽부수기', cost: 45, cd: 13, range: 32, move: true, sfx: 'dash', desc: '1초 동안 멈춰 에너지를 모으며(받는 피해 45% 감소) 지정한 위치로 돌진해 경로의 적에게 피해를 주고 기절시킵니다.', plan: foeIn(32, 8),
        cast(b, u, pl) {
          const cx = pl.t.x, cy = pl.t.y; lock(b, u, 1.0);
          b.buff(u, 'cs_brace', 1.0, { name: '에너지 응축', f: { dmgIn: 0.55 } });
          slash(b, u.x, u.y, cx, cy, 4, '#94a3b8'); ring(b, u.x, u.y, 6, '#94a3b8');
          b.later(1.0, bb => {
            if (!u.alive || bb.stunned(u)) return;
            const ox = u.x, oy = u.y, e = dashTo(bb, u, { x: cx, y: cy }, 36, -4); bb.slide(u, e.x, e.y); slash(bb, ox, oy, u.x, u.y, 5, '#cbd5e1');
            bb.inLine(bb.foes(u), ox, oy, u.x, u.y, 3.6).forEach(x => { hit(bb, u, x, 'phys', bb.raw(u, 48, 0.9, 0.3), '벽부수기', { path: true }); bb.cc(u, x, 'stun', 1.3); });
          });
        } }
    ],
    ult: { id: 'cs_ult', tags: ['escape', 'heal'], name: '끝없는굶주림', cd: 44, range: 24, sfx: 'buff', desc: '7초 동안 최대 체력의 약 52%에 달하는 체력을 지속적으로 회복합니다.',
      plan: (b, u, en) => (u.hp < u.maxHp * 0.65 && en.some(e => b.dist(u, e) <= 24) ? {} : null),
      cast(b, u) {
        b.buff(u, 'cs_hunger', 7, { name: '끝없는 굶주림', f: { regen: 0.075, onEnd(bb, uu) { uu.glow = null; } } });
        u.glow = '#f43f5e'; ring(b, u.x, u.y, 9, '#f43f5e');
      } }
  };

  /* ================= 50. 펙 ================= */
  FD.peg = {
    id: 'peg', name: '펙', role: 'hunter', color: '#f472b6', title: '펩맨의 자칭 사이드킥',
    concept: '\"펩맨 님! 제가 도와드릴게요!\"',
    stats: { hp: 760, mp: 280, aspd: 1.0, spd: 8.4, atk: 46, ap: 38, def: 16, res: 16, ten: 0, pen: 0.08, ls: 0, range: 23, crit: 0.08, critDmg: 1.5 },
    basic: rangedBasic, ai: { backline: true, kite: 11, threat: 0.9, style: { peel: true, stick: 'carry', ult: 'save' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop', 'support'], pos: ['cover'], aim: ['carry', 'near'] },
    look: { res: 2, pal: { h: '#2a1a14', H: '#5b3a2e', s: '#f6d9bd', S: '#e0b896', M: '#dc2626', N: '#7f1d1d', e: '#f8fafc', m: '#e11d48', b: '#0f766e', B: '#14b8a6', w: '#f8fafc', W: '#99f6e4', p: '#f472b6', g: '#64748b', X: '#cbd5e1', y: '#fde047', k: '#111827' },
      rows: [
        '................................',
        '................h...............',
        '............HhHhHhHh............',
        '............hhhhhhhhh...........',
        '.........hhhhhhhhhhhhh..........',
        '.........hhhhhhhhhhhhhh.........',
        '.........hhhhhhhhhhhhhh.........',
        '.........hhMMMMMMMMMMhh.........',
        '........HhMMMeeMMeeMMMhH........',
        '.........hhMNMMMMMMNMhh.........',
        '........hhhhsssssssshhhh........',
        '........HhhhsssmmssshhhH........',
        '........hhhhhsssssshhhhh........',
        '........hh....SSSS...hhh........',
        '.......hHhBBBBBBBBBBBBhH........',
        '.......hbbbBBWBBBBWBBbbbh.......',
        '...XXXXXXbb.bbbppbbb.bbXXXXXX...',
        'Wyyygggggbb..bpbbpb..bbgggggyyyW',
        '...ggggggb...bbppbb..hbgggggg...',
        '.....kbbbb...bbppb...hbbbbk.....',
        '......ssHh..wwwwwwww.hhHss......',
        '......sshh...bbbbbb..hhhss......',
        '.......hhh..bbbbbbb..hhhh.......',
        '.......hHh.wwwwwwwwwwhhHh.......',
        '.......hhhhBbbb..bbbBhhhh.......',
        '.......hh..Bbbb..bbbB..hh.......',
        '...........Bbbb..bbbB...........',
        '...........Bbbb..bbbB...........',
        '...........Bbbb..bbbB...........',
        '...........wwww..wwww...........',
        '...........Bbbb..bbbB...........',
        '...........kkkk..kkkk...........',
        '...........kkkk..kkkk...........',
        '...........kkkk..kkkk...........'],
      weapon: '' },
    passive: { name: '팬심', desc: '근처(22)의 가장 가까운 아군을 자동으로 지정합니다. 지정된 아군과 같은 목표를 공격하면 주는 피해가 15% 증가합니다. 아군이 멀어지거나(30) 쓰러지면 해제되며 8초 뒤 다시 지정합니다.',
      seek(b, u) { const f = u.mem.fan; if (!f || !f.alive) return null; const d = b.dist(u, f); if (d <= 16) return null; const k = (d - 14) / d; return { x: u.x + (f.x - u.x) * k, y: u.y + (f.y - u.y) * k, w: 0.5 }; },
      init(b, u) { u.mem.fan = null; u.mem.fanCd = 0; },
      dmgMul(b, u, t) { const f = u.mem.fan; return f && f.alive && f.target === t ? 1.15 : 1; },
      tick(b, u) {
        const m = u.mem; let f = m.fan;
        if (f && (!f.alive || b.dist(u, f) > 30)) { m.fan = f = null; m.fanCd = b.t + b.sec(8); }
        if (!f && b.t >= (m.fanCd || 0)) { const a = b.nearest(u, b.friends(u).filter(x => x !== u && b.dist(u, x) <= 22)); if (a) { m.fan = f = a; } }
        u.gauge = f ? { label: '팬심 ♥ ' + f.f.name, val: 1, max: 1, color: '#f472b6' } : { label: '팬심', val: Math.max(0, 1 - ((m.fanCd || 0) - b.t) / b.sec(8)), max: 1, color: '#64748b' };
      } },
    skills: [
      { id: 'pg_s1', name: '찌릿찌릿', cost: 40, cd: 9, range: 22, sfx: 'pierce', desc: '다용도 석궁에서 볼트를 발사해 적에게 피해를 주고 1.1초 동안 기절시킵니다.', plan: foeIn(22),
        cast(b, u, pl) {
          const t = pl.t; slash(b, u.x, u.y, t.x, t.y, 2.4, '#fde047'); ring(b, t.x, t.y, 4, '#fde047');
          hit(b, u, t, 'phys', b.raw(u, 38, 0.85, 0.25), '찌릿찌릿'); b.cc(u, t, 'stun', 1.1);
        } },
      { id: 'pg_s2', name: '위기탈출', cost: 45, cd: 13, range: 20, move: true, sfx: 'dash', desc: '즉시 체력을 회복하고 지정 위치로 굴러 이동합니다. 도착한 곳 주변(9)의 아군의 체력을 회복시키며, 팬심으로 지정된 아군은 회복량이 더 높습니다.',
        plan: (b, u, en, al) => {
          const n = b.nearest(u, en.filter(e => b.dist(u, e) <= 15)), a = b.lowest(al.filter(x => x !== u && x.alive && b.dist(u, x) <= 26 && x.hp < x.maxHp * 0.7));
          if (!n && !a && u.hp > u.maxHp * 0.8) return null;
          if (a && (!n || u.hp > u.maxHp * 0.45)) { const d = b.dir(u, a), g = Math.min(20, Math.max(0, b.dist(u, a) - 3)); return { x: u.x + d.x * g, y: u.y + d.y * g }; }
          if (n) { const d = b.dir(n, u); return { x: u.x + d.x * 18, y: u.y + d.y * 18 }; }
          return null;
        },
        cast(b, u, pl) {
          b.heal(u, u, b.raw(u, 55, 0, 0.8), '위기탈출'); lock(b, u, 0.3);
          const ox = u.x, oy = u.y, p = b.clampPos(pl.x, pl.y); b.slide(u, p.x, p.y); slash(b, ox, oy, u.x, u.y, 3, '#5eead4'); ring(b, u.x, u.y, 9, '#5eead4');
          const fan = u.mem.fan;
          b.inCircle(b.friends(u), u.x, u.y, 9).forEach(a => { if (a !== u) b.heal(u, a, b.raw(u, 50, 0, 0.7) * (a === fan ? 1.5 : 1), '위기탈출'); });
        } }
    ],
    ult: { id: 'pg_ult', name: '힐팩난사', cd: 40, range: 14, sfx: 'buff', desc: '8초 동안 공격 속도가 45% 증가하고, 기본 공격이 적중할 때마다 주변(12)으로 힐파동이 퍼져 맞은 아군의 체력을 회복합니다. 팬심 대상은 회복량이 더 높습니다.',
      plan: (b, u, en, al, strict) => {
        const n = al.filter(a => a !== u && b.dist(u, a) <= 14); if (!n.length || !en.some(e => b.dist(u, e) <= u.role.range + 8)) return null;
        if (strict && !n.some(a => a.hp < a.maxHp * 0.75)) return null;
        return {};
      },
      cast(b, u) {
        b.buff(u, 'pg_heal', 8, { name: '힐팩난사', mul: { aspd: 1.45 }, f: { onEnd(bb, uu) { uu.glow = null; } } });
        u.glow = '#f472b6'; ring(b, u.x, u.y, 8, '#f472b6');
        u.bm.push({ until: b.t + b.sec(8), always: true, fn(bb, uu) {
          ring(bb, uu.x, uu.y, 12, '#f9a8d4');
          bb.inCircle(bb.friends(uu), uu.x, uu.y, 12).forEach(a => { if (a !== uu) bb.heal(uu, a, bb.raw(uu, 14, 0, 0.3) * (a === uu.mem.fan ? 1.3 : 1), '힐팩난사'); });
        } });
      } }
  };


  const BR_WIN = 4, BR_NAME = { s1: '도륙', s2: '집행', ult: '광란' };
  const brCb = (b, u) => { const c = u.mem.cb; return c && c.until > b.t ? c : null; };
  const brClose = (b, u, key, combo) => { u.mem.cb = combo ? null : { until: b.t + b.sec(BR_WIN), last: key }; };
  const brNote = (b, u, name) => b.emit({ type: 'status', src: u, dst: u, name: '콤보 · ' + name, good: true });
  const brWound = (b, u, t, sec) => b.buff(t, 'wound', sec, { name: '상처', good: false, src: u, f: { healMul: 0.5 } });
  const brSit = (b, u, en) => {
    const p = b.skillPick(u, en, 26, 0), t = p ? p.t : null, d = t ? b.dist(u, t) : 99;
    return { t, d, hp: u.hp / u.maxHp, th: t ? t.hp / t.maxHp : 1, n11: en.filter(e => b.dist(u, e) <= 11).length, n16: en.filter(e => b.dist(u, e) <= 16).length };
  };
  const brCan = (b, u) => ({ s1: b.canCast(u, FD.breaker.skills[0], 'skill'), s2: b.canCast(u, FD.breaker.skills[1], 'skill'), ult: b.canCast(u, FD.breaker.ult, 'ult') });
  const brCombo = (b, u, en) => {
    const c = brCb(b, u), S = brSit(b, u, en); if (!c || !S.t) return null;
    const can = brCan(b, u), late = c.until - b.t < b.sec(0.7), sc = {};
    if (can.s1 && S.d <= 12) sc.s1 = 0.9 + (S.hp < 0.5 ? 2.2 : 0) + (S.n11 >= 2 ? 1 : 0) + (S.n11 >= 3 ? 0.6 : 0) + (S.d <= 8 ? 0.4 : 0) - (S.th < 0.25 && S.d > 6 ? 1.2 : 0);
    if (can.s2 && S.d <= 22) sc.s2 = 1 + (S.d >= 9 ? 1.2 : 0) + (S.th < 0.45 ? 1.6 : 0) - (S.hp < 0.35 && S.n11 >= 2 ? 2.2 : 0) - (S.n11 >= 3 ? 0.6 : 0);
    if (can.ult && c.last !== 'ult') {
      if (c.last === 's1' && S.d <= 26) sc.ult = 0.8 + (S.th < 0.55 ? 2.2 : 0) + (S.d >= 10 ? 1 : 0.3) + (S.hp < 0.5 ? 0.6 : 0);
      if (c.last === 's2' && S.n16 >= 1) sc.ult = 0.4 + 0.9 * S.n16 + (S.hp < 0.45 ? 1 : 0);
    }
    let key = null, best = -1;
    for (const k in sc) { const need = k === 'ult' ? (late ? 1.4 : 2.2) : (late ? 0.1 : 0.9); if (sc[k] >= need && sc[k] > best) { best = sc[k]; key = k; } }
    return key ? { key, S, last: c.last } : null;
  };
  const brNormal = (b, u, en) => {
    if (brCb(b, u)) return null;
    const S = brSit(b, u, en); if (!S.t) return null;
    const can = brCan(b, u), sc = {};
    if (can.s1 && S.d <= 11) sc.s1 = 1 + 0.8 * (S.n11 - 1) + (S.d <= 7 ? 0.3 : 0);
    if (can.s2 && S.d <= 19) sc.s2 = 1 + (S.d >= 8 ? 0.9 : 0) + (S.n11 <= 1 ? 0.2 : 0);
    let key = null, best = 0;
    for (const k in sc) if (sc[k] > best) { best = sc[k]; key = k; }
    return key ? { key, S } : null;
  };
  const brSpin = (b, u, n) => {
    if (!u.alive || b.gone(u)) return;
    ring(b, u.x, u.y, 12, '#ef4444');
    for (let a = 0; a < 4; a++) { const r = a * Math.PI / 2 + n * 0.8; slash(b, u.x, u.y, u.x + Math.cos(r) * 12, u.y + Math.sin(r) * 12, 2.5, '#fca5a5'); }
    let tot = 0, cnt = 0;
    b.inCircle(b.foes(u), u.x, u.y, 12).forEach(e => { const r = hit(b, u, e, 'phys', b.raw(u, 40, 0.9), '광란', { splash: true }); tot += (r && r.dealt) || 0; cnt++; });
    if (cnt) b.heal(u, u, tot * 0.6 + 22 * cnt, '광란');
  };

  FD.breaker = {
    id: 'breaker', name: '브레이커', role: 'assassin', color: '#dc2626', title: '톱날을 펼치는 씬시티의 해결사',
    concept: '"조용히 끝내지. 소리 지를 시간도 안 줄 테니까."',
    stats: { hp: 880, mp: 240, aspd: 1.0, spd: 9.1, atk: 54, ap: 0, def: 28, res: 20, ten: 0.04, pen: 0.1, ls: 0.1, range: 6 },
    basic: meleeBasic, ai: { threat: 0.95, style: { ult: 'finish' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], aim: ['weak', 'back'] },
    look: { res: 2, pal: { h: '#0a0c12', H: '#242b3b', s: '#d8c2ae', S: '#a98f7d', k: '#05070b', e: '#ff3b3b', m: '#7f1d1d', j: '#1b1f2b', J: '#303850', l: '#475066', d: '#3a4152', t: '#991b1b', T: '#dc2626', y: '#9ca3af', p: '#141824', P: '#242c3e', g: '#2a303d', W: '#f1f5f9', w: '#cbd5e1', x: '#7a879c', r: '#b91c1c' },
      rows: [
        '...........hhhhhhhhhh...........',
        '..........hhHhhhhhhHhh..........',
        '.........hhhhHhhhhHhhhh.........',
        '.........hhhsssssssshhh.........',
        '..........hskksssskksh..........',
        '..........hsseesseessh..........',
        '..........hsssSSSSsssh..........',
        '..........hSsssmmsssSh..........',
        '...........SssssssssS...........',
        '............SssssssS............',
        '.............sSSSSs.............',
        '.......jJjjjjllddlljjjjJj.......',
        '.....jjjJjjjjldttdljjjjJjjj.....',
        '....jJj.jjjjjldttdljjjjj.jJj....',
        '...jJj..jjjjjjlTTljjjjjj..jJj...',
        '...jlj...jjjjjlTTljjjjj...jlj...',
        '..gSg....kkkkkkyykkkkkk....gSg..',
        '..xW....jjjJjjjjjjjjJjjj....Wx..',
        '.wxW.....pPpppp..ppppPp.....Wxw.',
        '..xWx....ppppPp..pPpppp....xWx..',
        '.wxW.....pppppp..pppppp.....Wxw.',
        '..xrx....pppppp..pppppp....xrx..',
        '.wxW.....pppppp..pppppp.....Wxw.',
        '..xrx....pppppp..pppppp....xrx..',
        '.wxW.....pppppp..pppppp.....Wxw.',
        '..xWx....pppppp..pppppp....xWx..',
        '.wrW.....kkkkkk..kkkkkk.....Wrw.',
        '..xW....kkkkkkk..kkkkkkk....Wx..',
        '..xW....kkkkkkk..kkkkkkk....Wx..',
        '...w....kkkkkkk..kkkkkkk....w...'],
      weapon: '' },
    passive: { name: '냉혈한', desc: '스킬을 쓰면 4초 동안 콤보가 활성화됩니다. 콤보 중에 다른 스킬을 쓰면 콤보 스킬로 발동하고, 콤보 스킬 다음에는 다시 일반 스킬로 발동합니다. 궁극기 콤보는 직전에 쓴 스킬(도륙/집행)에 따라 달라집니다.',
      init(b, u) { u.mem.cb = null; },
      tick(b, u) {
        const c = brCb(b, u); if (!c) u.mem.cb = null;
        u.gauge = c ? { label: '콤보 · ' + BR_NAME[c.last], val: Math.max(0, (c.until - b.t) / b.sec(BR_WIN)), max: 1, color: '#ef4444' } : { label: '냉혈한', val: 0, max: 1, color: '#475569' };
      } },
    skills: [
      { id: 'br_s1', name: '도륙', tags: ['control', 'antiheal'], cost: 35, cd: 7, range: 11, sfx: 'aoe', desc: '전방의 넓은 범위(부채꼴보다 넓음)를 베어 피해를 주고 상처(4초, 받는 치유량 50% 감소)를 입힙니다. [콤보] 짧게 뛰어들어 전방의 적을 제압(0.7초 기절)하며 피해·상처·출혈을 주고, 뒤로 물러나며 경로의 적에게 한 번 더 피해와 출혈을 줍니다.',
        plan(b, u, en) {
          if (brCb(b, u)) { const r = brCombo(b, u, en); return r && r.key === 's1' ? { t: r.S.t, mode: 'combo' } : null; }
          const r = brNormal(b, u, en); return r && r.key === 's1' ? { t: r.S.t, mode: 'norm' } : null;
        },
        cast(b, u, pl) {
          const t = pl.t, co = pl.mode === 'combo'; brClose(b, u, 's1', co);
          if (!co) {
            cone(b, u, t, 13, 1.35, '#ef4444');
            b.inCone(b.foes(u), u, t.x, t.y, 13, 1.35).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 30, 1.0), '도륙', { splash: true }); brWound(b, u, e, 4); });
            return {};
          }
          brNote(b, u, '도륙');
          const ox = u.x, oy = u.y, d = b.dir(u, t), e = dashTo(b, u, t, 8, 2.5); b.slide(u, e.x, e.y); lock(b, u, 0.9);
          slash(b, ox, oy, u.x, u.y, 3, '#ef4444'); cone(b, u, t, 9, 1.0, '#ef4444');
          b.inCone(b.foes(u), u, t.x, t.y, 9, 1.0).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 44, 1.1), '도륙 · 제압', { splash: true }); b.cc(u, x, 'stun', 0.7); brWound(b, u, x, 5); bleed(b, u, x, 4); });
          b.later(0.5, bb => {
            if (!u.alive || bb.gone(u)) return;
            const fx = u.x, fy = u.y, back = bb.clampPos(u.x - d.x * 10, u.y - d.y * 10); bb.slide(u, back.x, back.y); slash(bb, fx, fy, u.x, u.y, 3, '#fca5a5');
            bb.inLine(bb.foes(u), fx, fy, u.x, u.y, 3.5).forEach(x => { hit(bb, u, x, 'phys', bb.raw(u, 26, 0.65), '도륙 · 후퇴', { path: true }); bleed(bb, u, x, 4); });
          });
          return { cd: 6 };
        } },
      { id: 'br_s2', name: '집행', tags: ['gapclose', 'finisher'], cost: 40, cd: 8, range: 19, move: true, sfx: 'pierce', desc: '전방의 꽤 먼 거리까지 찔러 경로의 적에게 피해를 줍니다. [콤보] 전방으로 돌진해 무기를 찍어내려 큰 피해를 주고(상처 입은 적에게 15% 증가) 대상을 잠깐 경직시킵니다. 주변의 다른 적에게는 일부 피해가 퍼집니다.',
        plan(b, u, en) {
          if (brCb(b, u)) { const r = brCombo(b, u, en); return r && r.key === 's2' ? { t: r.S.t, mode: 'combo' } : null; }
          const r = brNormal(b, u, en); return r && r.key === 's2' ? { t: r.S.t, mode: 'norm' } : null;
        },
        cast(b, u, pl) {
          const t = pl.t, co = pl.mode === 'combo'; brClose(b, u, 's2', co);
          if (!co) {
            const d = b.dir(u, t), e = b.clampPos(u.x + d.x * 19, u.y + d.y * 19); slash(b, u.x, u.y, e.x, e.y, 3, '#e2e8f0');
            b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 2.6).forEach(x => hit(b, u, x, 'phys', b.raw(u, 40, 1.15), '집행', { path: true }));
            return {};
          }
          brNote(b, u, '집행');
          const ox = u.x, oy = u.y, e = dashTo(b, u, t, 22, 2.5), wd = t.st.some(s => s.key === 'wound'); b.slide(u, e.x, e.y); lock(b, u, 0.5);
          slash(b, ox, oy, u.x, u.y, 4, '#e2e8f0'); ring(b, t.x, t.y, 5, '#ef4444');
          hit(b, u, t, 'phys', b.raw(u, 62, 1.5) * (wd ? 1.15 : 1), '집행 · 강타'); b.cc(u, t, 'stagger', 0.4);
          b.inCircle(b.foes(u).filter(x => x !== t), t.x, t.y, 5).forEach(x => hit(b, u, x, 'phys', b.raw(u, 62, 1.5) * 0.6, '집행 · 강타', { splash: true }));
          return { cd: 7 };
        } }
    ],
    ult: { id: 'br_ult', name: '광란', tags: ['heal', 'finisher'], cd: 42, range: 12, sfx: 'aoe', desc: '제자리에서 360도로 회전하며 주변의 적을 두 번 벱니다. 적중한 적의 수와 준 피해에 비례해 체력을 크게 회복합니다. [콤보: 도륙 뒤] 전방으로 회전하며 돌진해 경로의 적에게 피해를 주고 체력을 조금 회복합니다. [콤보: 집행 뒤] 더 넓은 범위의 적에게 피해와 상처를 주고 에어본시킵니다.',
      plan(b, u, en) {
        const c = brCb(b, u);
        if (c) { const r = brCombo(b, u, en); return r && r.key === 'ult' ? { t: r.S.t, mode: c.last === 's1' ? 'rush' : 'air' } : null; }
        const S = brSit(b, u, en); if (!S.t) return null;
        if (S.n11 >= 2 || (S.hp < 0.5 && S.n11 >= 1) || (S.th < 0.4 && S.d <= 11)) return { t: S.t, mode: 'norm' };
        return null;
      },
      cast(b, u, pl) {
        const t = pl.t, m = pl.mode; brClose(b, u, 'ult', m !== 'norm');
        if (m === 'norm') { lock(b, u, 0.9); brSpin(b, u, 0); b.later(0.45, bb => brSpin(bb, u, 1)); return {}; }
        brNote(b, u, '광란');
        if (m === 'rush') {
          const ox = u.x, oy = u.y, e = dashTo(b, u, t, 26, -4); b.slide(u, e.x, e.y); lock(b, u, 0.5);
          slash(b, ox, oy, u.x, u.y, 6, '#ef4444'); ring(b, u.x, u.y, 7, '#fca5a5');
          let tot = 0; b.inLine(b.foes(u), ox, oy, u.x, u.y, 4.5).forEach(x => { const r = hit(b, u, x, 'phys', b.raw(u, 70, 1.35), '광란 · 회전돌진', { path: true }); tot += (r && r.dealt) || 0; });
          if (tot > 0) b.heal(u, u, tot * 0.3, '광란');
          return {};
        }
        ring(b, u.x, u.y, 16, '#ef4444'); lock(b, u, 0.6);
        b.inCircle(b.foes(u), u.x, u.y, 16).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 62, 1.15), '광란 · 격진', { splash: true }); air(b, u, x, 1.3); brWound(b, u, x, 5); });
        return {};
      } }
  };


  FD.astra = {
    id: 'astra', name: '아스트라', role: 'guardian', color: '#2dd4bf', title: '외계 고위 여전사',
    concept: '\"질서는 포격으로 완성된다.\"',
    stats: { hp: 1020, mp: 330, aspd: 0.68, spd: 7.8, atk: 26, ap: 66, def: 30, res: 36, ten: 0.12, pen: 0.1, ls: 0, range: 27 },
    basic: { type: 'magic', atk: 0.3, ap: 0.95, proj: 'bolt' },
    ai: { backline: true, kite: 10, threat: 0.9, style: { peel: true, stick: 'carry', ult: 'finish' } },
    tac: { act: ['basic'], fight: ['support'], pos: ['cover', 'none'], aim: ['near', 'carry'], ult: ['normal'] },
    look: { res: 2, pal: { h: '#0b0d14', H: '#4a5670', s: '#b9bfe0', S: '#8c93bd', c: '#d9ddfb', e: '#67e8f9', E: '#e6fcff', m: '#c0707a', k: '#0a0b10', a: '#2a2438', A: '#473e61', v: '#7c7aa6', V: '#2f7f86', y: '#d4a73a', Y: '#f5d56a', g: '#22d3ee', G: '#a5f3fc', n: '#5a6286', N: '#9aa4cc', b: '#232842' },
      rows: [
        'GGG.GGG..................GGG.GGG',
        'yyy.yyy..................yyy.yyy',
        '.Nnn.Nnn................nnN.nnN.',
        '.yyyyyyy................yyyyyyy.',
        '..yyyyyyyhhhHhhhhhhHhhhyyyyyyy..',
        '..NnnbNnhhhHhHhhhhHhHhhhnNbnnN..',
        '..Ngn.NgnhHhhHhhhhHhhHhngN.ngN..',
        '...Ngn.NshhsccccccccshhsN.ngN...',
        '...yyyyyysshkksccskkhssyyyyyy...',
        '....yyyyyssheEssssEehssyyyyy....',
        '....NynnnhHsSssssssSsHhnnnyN....',
        '....NynggHhsssmmmmssshHggnyN....',
        '.....yngGhHhssSSSSsshHhGgny.....',
        '.....ynggHhy.sSSSSs.yhHggny.....',
        '.....ynnyhHAaaYggYaaAHhynny.....',
        '.....yyyAHhAaaYggYaaAhHAyyy.....',
        '.....yAAvhHVaaAaaAaaVHhvAAy.....',
        '.......yaHhvAaAyyAaAvhHay.......',
        '.....sSyahHAVaAaaAaVAHhaySs.....',
        '....ssS.yHhAAaAaaAaAAhHy.Sss....',
        '....yyy.yhyyyyYggYyyyyhy.yyy....',
        '...gaAa...sscssSSsscss...aAag...',
        '...gaAa...SsssSSSSsssS...aAag...',
        '..gaAa....sscssSSsscss....aAag..',
        '..gaAa..yyyaaAYggYAaayyy..aAag..',
        '..yyyy..yAaagaaYYaagaaAy..yyyy..',
        '..knNk..sccsssS..Ssssccs..kNnk..',
        '..knNk..sccsssS..Ssssccs..kNnk..',
        '.kynk...scssssS..Ssssscs...knyk.',
        '.kkkk...scssssS..Ssssscs...kkkk.',
        '.......yyAvAAag..gaAAvAyy.......',
        '.......gAvAAaag..gaaAAvAg.......',
        '.......gaAvAAag..gaAAvAag.......',
        '.......gaAAAAag..gaAAAAag.......',
        '.......gaAAAAYg..gYAAAAag.......',
        '.......kkkkkkkk..kkkkkkkk.......'],
      weapon: '' },
    passive: { name: '초기술', desc: '기본공격에 맞은 적은 4초간 방어력·저항이 12% 감소합니다(중첩 안 됨). 사거리 안의 아군이 위급하면 기본공격으로 아군을 치유합니다(공격력의 85%). 주변(22) 아군이 회복하면 그 회복량의 30%(최대 최대체력의 2.5%)만큼 자신도 회복합니다.',
      onBasic(b, u, t) { if (t && t.alive && !t.struct) b.buff(t, 'as_break', 4, { name: '장갑 분해', good: false, src: u, mul: { def: 0.88, res: 0.88 } }); },
      onAllyHeal(b, u, a, got) { if (u.hp < u.maxHp && b.dist(u, a) <= 22) b.heal(u, u, Math.min(got * 0.3, u.maxHp * 0.025), '초기술 공명'); },
      tick(b, u) {
        if (u.cd < 1 || b.stunned(u) || b.gone(u) || u.st.some(s => s.disarm || s.blind || s.channel)) return;
        const R = u.f.stats.range, en = b.foes(u).filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= R);
        const a = b.lowest(b.friends(u).filter(x => x !== u && b.dist(u, x) <= R && x.hp < x.maxHp * (en.length ? 0.55 : 0.85)));
        if (!a) return;
        if (en.length && a.hp >= a.maxHp * 0.35 && en.some(e => e.hp < e.maxHp * 0.2)) return;
        u.cd -= 1; u.fxAtk = b.t; u.actT = b.t; b.ultGain(u, b.cfg.ultAtk);
        FKit.beam(b, u, a.x, a.y, 2.2, '#34d399'); b.heal(u, a, b.raw(u, 0, u.f.basic.atk, u.f.basic.ap) * 0.85, '초기술 보급');
      } },
    skills: [
      { id: 'as_s1', name: '성운 집약포', cost: 55, cd: 11, range: 38, sfx: 'nuke', desc: '에너지를 모아 지정 위치에 느린 포탄을 발사합니다. 폭발하면 넓은 범위의 적에게 피해를 주고 중심에서 밀어내며, 잠시 동안 영역 안의 적을 화상 상태로 만듭니다. 범위 안의 아군은 회복합니다.',
        plan: (b, u, en) => { const r = FKit.clusterPick(b, u, en, 38, 14); return r ? { t: r.t, n: r.n } : null; },
        cast(b, u, pl) {
          const x = pl.t.x, y = pl.t.y, fly = 0.55 + b.dist(u, pl.t) / 45;
          lock(b, u, 0.55); FKit.beam(b, u, x, y, 2, '#5eead4'); ring(b, x, y, 14, '#fb923c');
          b.later(fly, bb => {
            ring(bb, x, y, 14, '#f97316');
            bb.inCircle(bb.foes(u), x, y, 14).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 68, 0.2, 1.05), '성운 집약포', { splash: true }); bb.knock(u, e, 9, { x, y }); bb.cc(u, e, 'burn', 3); });
            bb.inCircle(bb.friends(u), x, y, 14).forEach(a => bb.heal(u, a, bb.raw(u, 40, 0, 0.7), '성운 집약포'));
            bb.zone({ x, y, r: 14, dur: 3, owner: u, kind: 'fog', color: '#fb923c', every: 0.5, onTick(z, b2) { b2.inCircle(b2.foes(u), z.x, z.y, z.r).forEach(e => b2.cc(u, e, 'burn', 1.2, { quiet: true })); } });
          });
        } },
      { id: 'as_s2', tags: ['heal'], name: '재구성', cost: 45, cd: 12, range: 20, sfx: 'buff', desc: '4초 동안 자신과 주변 아군의 체력을 서서히 회복시킵니다.',
        plan: (b, u, en, al) => (al.some(a => b.dist(u, a) <= 20 && a.hp < a.maxHp * 0.8) ? {} : null),
        cast(b, u) {
          ring(b, u.x, u.y, 20, '#5eead4');
          for (let i = 1; i <= 8; i++) b.later(i * 0.5, bb => { if (u.alive) bb.inCircle(bb.friends(u), u.x, u.y, 20).forEach(a => bb.heal(u, a, bb.raw(u, 8, 0, 0.17), '재구성')); });
        } }
    ],
    ult: { id: 'as_ult', name: '초함대 공중지원', cd: 55, range: 200, sfx: 'nuke', desc: '맵 어디든 지정한 넓은 범위에 함포 요격을 퍼붓습니다. 잠시 후 4.5초 동안 범위 안의 적에게 지속 피해를 주고 이동속도를 낮춥니다.',
      plan: (b, u, en, al, strict) => { const r = FKit.clusterPick(b, u, en, 200, 22); return r && (!strict || r.n >= 2) ? { t: r.t, n: r.n } : null; },
      cast(b, u, pl) {
        const x = pl.t.x, y = pl.t.y; lock(b, u, 0.7); ring(b, x, y, 22, '#fde047');
        b.later(1.0, bb => bb.zone({ x, y, r: 22, dur: 4.5, owner: u, kind: 'fog', color: '#fde047', every: 0.5,
          onTick(z, b2) {
            ring(b2, z.x + (Math.random() - 0.5) * 30, z.y + (Math.random() - 0.5) * 30, 6, '#f97316');
            b2.inCircle(b2.foes(u), z.x, z.y, z.r).forEach(e => { hit(b2, u, e, 'magic', b2.raw(u, 26, 0, 0.4), '초함대 공중지원', { splash: true }); b2.cc(u, e, 'slow', 0.8, { amt: 0.2, quiet: true }); });
          } }));
      } }
  };

  /* ================= 53. 레온 ================= */
  /* 방패전개의 호(弧) 판정: 선분(a→c)이 호(중심 cx,cy · 반지름 R · 방향 ang · 반각 half)를 가로지르면 막힘.
     battle.js deal() 의 zone.guard 훅을 통해 호출됩니다 (훅이 없는 엔진에서는 방패가 막지 못하고 이동속도 효과만 남습니다) */
  const arcBlocks = (z, a, c) => {
    const dx = c.x - a.x, dy = c.y - a.y, fx = a.x - z.cx, fy = a.y - z.cy, A = dx * dx + dy * dy;
    if (A < 1e-6) return false;
    const B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - z.R * z.R, D = B * B - 4 * A * C;
    if (D < 0) return false;
    const sq = Math.sqrt(D);
    for (const s of [(-B - sq) / (2 * A), (-B + sq) / (2 * A)]) {
      if (s < 0 || s > 1) continue;
      let d = Math.atan2(a.y + dy * s - z.cy, a.x + dx * s - z.cx) - z.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) <= z.half) return true;
    }
    return false;
  };
  /* 오라 종류 (수호맹약의저주): 켜질 때마다 무작위 하나 */
  const LN_AURAS = [
    { id: 'atk', name: '투지', color: '#f87171', desc: '공격력·주문력 +12%', fx: { mul: { atk: 1.12, ap: 1.12 } } },
    { id: 'guard', name: '철벽', color: '#60a5fa', desc: '방어·저항 +10', fx: { add: { def: 10, res: 10 } } },
    { id: 'swift', name: '질풍', color: '#34d399', desc: '이동·공격속도 +12%', fx: { mul: { spd: 1.12, aspd: 1.12 } } },
    { id: 'regen', name: '재생', color: '#fde68a', desc: '매초 최대 체력의 1.4% 회복', fx: { f: { regen: 0.014 } } }
  ];
  const LN = { gap: 8, dur: 6, first: 4, r: 12 };       // 오라: 첫 발동 4초, 6초 지속, 끝난 뒤 8초 쉬고 다시 (반경 12)

  FD.leon = {
    id: 'leon', name: '레온', role: 'guardian', color: '#60a5fa', title: '버림받은 왕실 근위병',
    concept: '\"맹약은 이 몸에 새겨졌다. 지켜야 할 이는, 이제 너희뿐이다.\"',
    stats: { hp: 1120, mp: 230, aspd: 0.78, spd: 7.6, atk: 44, ap: 42, def: 40, res: 38, ten: 0.2, pen: 0.05, ls: 0, range: 6.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.4, style: { peel: true, stick: 'carry', ult: 'save' } },
    tac: { act: ['basic'], fight: ['support', 'coop'], pos: ['front'] },
    look: { res: 2, pal: { s: '#d4a98a', S: '#a8785c', D: '#6e4a3a', Z: '#f2d3b6', h: '#3b4b70', H: '#9bb2d9', j: '#1a2238', e: '#7dd3fc', E: '#e0f2fe', w: '#cbd5e1', r: '#7f3b3b', p: '#8b2a2a', c: '#38bdf8', C: '#e0f7ff', m: '#b4c0d1', M: '#7b8aa3', X: '#3b465c', t: '#8a5a35', y: '#c9962b', Y: '#f6cf5b', g: '#8a6414', n: '#27408b', N: '#18255a', b: '#2d56c9', B: '#1c3a8c', v: '#5b86ea', l: '#6b4a33', L: '#432e22', k: '#0b1020' },
      rows: [
        '..............jHhjhh............',
        '............hjhhHhjhhh..........',
        '...........hjhHhhhHhjhh.........',
        '..........hhHhhhjhhHhjHh........',
        '.........hhhhhjshhsjhhhhh.......',
        '.........hHjhSpsssshhhhhh.......',
        '.........hhhHSpkkskkkhjHH.......',
        '.........hHhhSwESSEwShhhh.......',
        '.........hhhhpSSSSSSShhHj.......',
        '.........hHjHSpSssSSShhhH.......',
        '........XpmmmXSDrrDSDhjHh.......',
        '......mYmmMYmMXSssShhhhhXXX.....',
        '.....XmmtttMtMXssssshSssSMt.....',
        '.....XyYyyYyYXyyYyscsssssSMM....',
        '.mYmYmYmYmYXXmmmmmsZcssllSl.....',
        '.MMMMMMMMMMMXmmtMXZZSScscssS....',
        '.MvyyyyyyyBXMyYyXXDSZsCssCsS....',
        '.MvybbbbbgBXXyyyXSsDDSsssscS....',
        '.cvyYbYbYgBXsspXXSSSsCSSssCS....',
        '.MmyYYYYYmBCDStXpSDZCssSScsS....',
        '.MvyyYYYygBXsSXXSSSSsccSsDDS....',
        '.MvXbbYbbmBXmMXpZSDsZssYmmmt....',
        '.CvyXbYpbXBXyysssssccsSyyytX....',
        '.MvyyyyyygBcXXllyYYyllllXXXX....',
        '.MvtbbYbXgBXLLLLgLLgLLLLSSS.....',
        '..MvybYbgtX.nnlllXXlllnNDDS.....',
        '..MXybYbtBX.NnLllXXllLNnSDS.....',
        '..cMXyggBXc.nNLlLXXLlLN.........',
        '...MvybgpX...YgLLXXLLgY.........',
        '....MvbBX....yYyy..yyYy.........',
        '....cvbBX....mmmX..Xmmm.........',
        '.....XbX.....MmtX..XtmM.........',
        '.....MMX....kXtMXkkXMpXk........',
        '......M.....kkkkkkkkkkkk........'
],
      weapon: '' },
    passive: { name: '수호맹약의저주', desc: '4초 뒤부터 주변(12) 아군에게 오라를 6초간 내뿜고, 8초 쉬었다가 다시 발동합니다. 오라는 매번 무작위 하나입니다: 투지(공격력·주문력 +12%) · 철벽(방어·저항 +10) · 질풍(이동·공격속도 +12%) · 재생(매초 최대 체력 1.4% 회복).',
      tick(b, u) {
        if (!u.alive) return;
        const m = u.mem;
        if (m.next === undefined) { m.next = b.t + b.sec(LN.first); m.aura = null; }
        if (m.aura && b.t >= m.end) { m.aura = null; m.next = b.t + b.sec(LN.gap); }
        if (!m.aura && b.t >= m.next) {
          m.aura = LN_AURAS[Math.floor(Math.random() * LN_AURAS.length)]; m.start = b.t; m.end = b.t + b.sec(LN.dur);
          ring(b, u.x, u.y, LN.r, m.aura.color);
          b.buff(u, 'ln_aura', 1, { name: '맹약의 오라 · ' + m.aura.name, ...m.aura.fx, src: u });      // 첫 적용만 상태 표시
        }
        if (m.aura) {
          const k = b.t - m.start;
          if (k % 10 === 0) b.inCircle(b.friends(u), u.x, u.y, LN.r).forEach(a => b.buff(a, 'ln_aura', 1, { name: '맹약의 오라 · ' + m.aura.name, ...m.aura.fx, quiet: true, src: u }));
          if (k % 30 === 0 && k > 0) ring(b, u.x, u.y, LN.r, m.aura.color);
        }
        u.gauge = m.aura ? { label: m.aura.name, val: Math.max(0, m.end - b.t), max: b.sec(LN.dur), color: m.aura.color }
          : { label: '맹약', val: Math.max(0, b.sec(LN.gap) - Math.max(0, m.next - b.t)), max: b.sec(LN.gap), color: '#64748b' };
      } },
    skills: [
      { id: 'ln_s1', name: '수호쇄도', cost: 30, cd: 3.5, range: 30, move: true, sfx: 'dash', tags: ['gapclose', 'peel'], desc: '지정한 아군이나 적에게 돌진합니다. 아군에게 도착하면 자신과 그 아군의 방어·저항이 3.5초간 +16, 적에게 도착하면 피해를 주고 잠시 경직시킵니다. 쿨타임이 짧은 대신 같은 대상에게는 아군 7초 · 적 9초 동안 다시 쓸 수 없습니다.',
        plan(b, u, en, al) {
          const rc = u.mem.rc || (u.mem.rc = {}), ok = x => !(rc[x.id] > b.t);
          let best = null, bs = 0;
          for (const a of al) {                                            // 위기에 빠진 아군 우선
            if (a === u || !a.alive || a.struct || !ok(a)) continue;
            const d = b.dist(u, a); if (d < 7 || d > 30) continue;
            const s = (b.t - a.hitT < 50 ? 0.6 : 0) + (1 - a.hp / a.maxHp);
            if (s > 0.55 && s > bs && en.some(e => b.dist(e, a) <= 16)) { bs = s; best = a; }
          }
          if (best) return { t: best };
          const pk = b.skillPick(u, en.filter(ok), 30, 8); return pk ? { t: pk.t } : null;
        },
        cast(b, u, pl) {
          const t = pl.t, rc = u.mem.rc || (u.mem.rc = {}), ox = u.x, oy = u.y, e = dashTo(b, u, t, 34, 4.4);
          b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4.5, '#7dd3fc'); ring(b, u.x, u.y, 5, '#7dd3fc');
          if (!t.alive) return;
          if (t.team === u.team) {
            rc[t.id] = b.t + b.sec(7);
            [u, t].forEach(x => b.buff(x, 'ln_guard', 3.5, { name: '수호의 맹약', add: { def: 16, res: 16 }, src: u }));
            ring(b, t.x, t.y, 4, '#fde68a');
          } else {
            rc[t.id] = b.t + b.sec(9);
            hit(b, u, t, 'phys', b.raw(u, 38, 0.8, 0.35), '수호쇄도');
            b.cc(u, t, 'stagger', 0.5);
          }
        } },
      { id: 'ln_s2', name: '방패전개', cost: 40, cd: 15, range: 28, sfx: 'shield', tags: ['peel'], desc: '4초 동안 전방에 곡선 모양의 큰 마법 방패를 전개해, 방패를 가로지르는 모든 공격을 막습니다. 방패는 레온이 바라보는 쪽(싸우는 적 방향)을 따라 움직이고, 지속시간 동안 레온의 이동속도가 20% 증가합니다. 옆이나 뒤에서 오는 공격은 막지 못합니다.',
        plan: (b, u, en, al) => (en.some(e => b.dist(u, e) <= 34) && al.some(a => !a.struct && (b.t - a.hitT < 40 || a === u && b.t - u.hitT < 40)) ? {} : null),
        cast(b, u) {
          const aim = (o, bb) => { const tg = o.target && o.target.alive ? o.target : null; if (tg && bb.dist(o, tg) <= 48) { const d = bb.dir(o, tg); return Math.atan2(d.y, d.x); } const f = bb.axis[o.team]; return Math.atan2(f.fy, f.fx); };
          const z = b.zone({ x: u.x, y: u.y, r: 8, dur: 4, owner: u, follow: true, kind: 'ln_wall', color: '#7dd3fc', every: 0.05, R: 6.5, half: 0.95, ang: aim(u, b), cx: u.x, cy: u.y,
            onTick(zz, bb) {
              const o = zz.owner; if (!o.alive) return;
              let da = aim(o, bb) - zz.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); zz.ang += da * 0.35;       // 부드럽게 회전
              zz.cx = o.x - Math.cos(zz.ang) * 3; zz.cy = o.y - Math.sin(zz.ang) * 3;
              if ((bb.t - zz.t0) % 4 === 0) {                                                                       // 호를 짧은 선분으로 그려 표시
                for (let i = 0; i < 7; i++) {
                  const a1 = zz.ang - zz.half + zz.half * 2 * i / 7, a2 = zz.ang - zz.half + zz.half * 2 * (i + 1) / 7;
                  slash(bb, zz.cx + Math.cos(a1) * zz.R, zz.cy + Math.sin(a1) * zz.R, zz.cx + Math.cos(a2) * zz.R, zz.cy + Math.sin(a2) * zz.R, 1.6, '#7dd3fc');
                }
              }
            } });
          z.cx = u.x - Math.cos(z.ang) * 3; z.cy = u.y - Math.sin(z.ang) * 3;
          z.guard = (bb, src, t) => !!src && src.team !== t.team && arcBlocks(z, src, t);       // battle.js deal() 의 zone.guard 훅
          b.buff(u, 'ln_wall_spd', 4, { name: '방패전개', mul: { spd: 1.2 }, src: u });
          ring(b, u.x, u.y, 7, '#7dd3fc');
        } }
    ],
    ult: { id: 'ln_ult', tags: ['peel', 'heal', 'control'], name: '파군진', cd: 42, range: 18, sfx: 'nuke', desc: '방패를 땅에 찍어 파동을 일으킵니다. 즉시 자신과 범위(18) 안 아군의 체력을 회복하고, 범위 안의 적에게 피해를 주며 멀리(가까울수록 더 멀리, 20~34) 밀어냅니다. 밀려나던 적이 벽·구조물·다른 유닛과 부딪히면 그 자리에서 큰 피해를 입고 1.5초간 기절하며, 부딪힌 적 유닛도 피해와 짧은 기절을 받습니다.',
      plan: (b, u, en, al) => { const near = en.filter(e => !e.struct && b.dist(u, e) <= 14); return near.length >= 2 || (near.length >= 1 && al.some(a => !a.struct && a.hp < a.maxHp * 0.5 && b.dist(u, a) <= 16)) ? {} : null; },
      cast(b, u) {
        const R = 18, gap = b.cfg.unitRadius * 1.9;
        ring(b, u.x, u.y, R, '#fde68a'); ring(b, u.x, u.y, R * 0.55, '#60a5fa'); ring(b, u.x, u.y, 6, '#ffffff');
        const heal = Math.round(70 + b.eff(u, 'ap') * 1.3);
        b.inCircle(b.friends(u), u.x, u.y, R).forEach(a => b.heal(u, a, heal, '파군진'));
        const targets = b.inCircle(b.foes(u), u.x, u.y, R).filter(e => !e.struct).sort((p, q) => b.dist(u, q) - b.dist(u, p));     // 먼 적부터
        const dest = new Map();
        targets.forEach(e => {
          hit(b, u, e, 'magic', b.raw(u, 60, 0.5, 0.9), '파군진', { splash: true });
          if (!e.alive) return;
          const d = b.dir(u, e), K = Math.floor(20 + 14 * (1 - Math.min(1, b.dist(u, e) / R)));        // 가까울수록 더 멀리(20~34): 앞선 적을 따라잡아 서로 부딪힘
          let x = e.x, y = e.y, wall = false, by = null;
          for (let s = 1; s <= K; s++) {
            const nx = e.x + d.x * s, ny = e.y + d.y * s, p = b.clampPos(nx, ny);
            if (Math.abs(p.x - nx) > 0.01 || Math.abs(p.y - ny) > 0.01 || b.inObs(nx, ny, 1.4)) { wall = true; break; }
            by = b.units.find(o => o !== e && o !== u && o.alive && Math.hypot((dest.get(o) || o).x - nx, (dest.get(o) || o).y - ny) < gap);
            if (by) break;
            x = nx; y = ny;
          }
          const moved = Math.hypot(x - e.x, y - e.y), crash = wall || by;
          if (moved > 0.3) b.knock(u, e, moved, u);
          if (moved > 0.3 && !e.st.some(s => s.key === 'knock')) return;           // 넉백이 통하지 않는 대상(무적·제어면역)
          dest.set(e, { x, y });
          if (crash) b.later(moved > 0.3 ? 0.4 : 0.05, bb => {
            if (!e.alive) return;
            ring(bb, e.x, e.y, 6, '#fbbf24'); bb.cc(u, e, 'stun', 1.5);
            hit(bb, u, e, 'phys', bb.raw(u, 70, 0.6, 0.5), '파군진 · 충돌', { splash: true });
            if (by && by.alive && by.team !== u.team) { hit(bb, u, by, 'phys', bb.raw(u, 45, 0.4, 0.3), '파군진 · 충돌', { splash: true }); if (!by.struct) bb.cc(u, by, 'stun', 0.8); }
          });
        });
      } }
  };

  /* ================= 54. 아르카이나 ================= */
  const arSp = (b, u, t) => (t.mem && t.mem.arSp ? t.mem.arSp.filter(s => s.src === u && s.until > b.t).length : 0);
  const arAdd = (b, u, t, n) => {
    if (!t.alive || t.struct) return;
    t.mem = t.mem || {}; const L = (t.mem.arSp || []).filter(s => s.until > b.t);
    for (let i = 0; i < n; i++) L.push({ src: u, until: b.t + b.sec(6) });
    t.mem.arSp = L; const k = arSp(b, u, t);
    b.buff(t, 'ar_spear', 6, { name: '꽂힌 창 ' + k, good: false, src: u, quiet: true, f: { stacks: k } });
  };
  const arPop = (b, u, t) => { const k = arSp(b, u, t); if (k) { t.mem.arSp = t.mem.arSp.filter(s => s.src !== u); t.st = t.st.filter(s => s.key !== 'ar_spear'); } return k; };
  const arBonus = (b, u, k) => ({ p: k * b.raw(u, 2, 0.09), m: k * b.raw(u, 2, 0, 0.08) });
  const arHit = (b, u, t, p, m, via, extra) => { hit(b, u, t, 'phys', p, via, extra); if (t.alive) hit(b, u, t, 'magic', m, via, { ...(extra || {}), noPassive: true }); };
  const arBest = (b, u, en, r) => {
    let best = null, bs = -1e9;
    for (const e of en) {
      if (e.struct || b.hidden(e) || b.dist(u, e) > r) continue;
      const s = arSp(b, u, e) * 2 + (1 - e.hp / e.maxHp) * 3 - b.dist(u, e) * 0.03;
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  };
  FD.arcaina = {
    id: 'arcaina', name: '아르카이나', role: 'hunter', color: '#2dd4bf', title: '지옥의 인간사냥꾼',
    concept: '"도망쳐도 좋아. 사냥은 그래야 재미있으니까."',
    stats: { hp: 780, mp: 280, aspd: 1.0, spd: 8.4, atk: 56, ap: 60, def: 20, res: 22, ten: 0.04, pen: 0.12, ls: 0, range: 17, crit: 0.1, critDmg: 1.5 },
    basic: { type: 'phys', atk: 0.5, ap: 0, proj: 'bolt' }, ai: { threat: 1.0, kite: 10, style: { ult: 'open' } },
    tac: { act: ['basic', 'rush'], fight: ['solo'], aim: ['back', 'weak'] },
    look: { res: 2, pal: { h: '#0d1b1e', H: '#23484d', n: '#0f2d2e', N: '#2f6f6b', T: '#cfe8e2', s: '#b9d3cf', S: '#7fa5a3', c: '#dff1ee', g: '#2dd4bf', G: '#e8fffa', m: '#5b2a47', k: '#070f12', a: '#12302f', A: '#1f5552', v: '#4aa097', y: '#c9b27a', p: '#0e2224', P: '#1b4545', x: '#2b3a3d', X: '#6b858a', B: '#8ff7e6' },
      rows: [
        '........T..............T...G....',
        '........NN............NN...GB...',
        '.........Nn..........nN...BGGB..',
        '..........NhhhHhhHhhhN....BGGB..',
        '..........nNHhhhhhhHNn....BGGB..',
        '.........hhnHhHhhHhHnhh...gBBg..',
        '.........hhsccccccccshh....gg...',
        '.........hhskksccskkshh....yy...',
        '.........hhsgGsccsGgshh....Xx...',
        '.........hhsSssssssSshh....Xx...',
        '.........hhsssmssmssshh...gXx...',
        '..........hHsSssssSsHh.....Xxg..',
        '...........hHSssssSHh......Xx...',
        '.....TN...hHhsSssSshHh...NTXx...',
        '.....NA.aHAvAkgkkgkAvAHa.AgXx...',
        '......aAAhvAAaggggaAAvhAAa.Xx...',
        '.....sSAAHAAAavkkvaAAAHAASsXx...',
        '.....sSaAhAAAavkkvaAAAhAaSsXxg..',
        '.....sSaAHvAAavkkvaAAvHAaSsXx...',
        '......sSshvAAagkkgaAAvhsSs.Xx...',
        '.....aAyaHAvAkvkkvkAvAHayAaXxg..',
        '...g.aAa.hAAvAkvvkAvAAh.aAaXx...',
        '..g.aAAy.kyyykyyyykyyyk.yAAXx...',
        '..gsSs..pPPppPPkkPPppPPp..sSs...',
        '..gsSs.pnPpppPPkkPPpppPPp.sSs...',
        '...gg..pNPppsSs..sSsppPPp..yy...',
        '.......npPppsSs..sSsppPp...Xx...',
        '......N...sscSs..sScss.....Xx...',
        '.....n....sscSs..sScss.....Xx...',
        '....N....yAAvAa..aAvAAy....Xx...',
        '...n.....aAvAAa..aAAvAa....Xx...',
        '...N.....aAAvAa..aAvAAa...gXx...',
        '....ng...kaAAak..kaAAak....Xx...',
        '....Gg...kkaaak..kaaakk....Xx...',
        '....g.....kkkkk..kkkkk.....Xxg..',
        '.........ggGGgg..ggGGgg....Gg...'],
      weapon: '' },
    passive: { name: '사냥감 추적', desc: '적을 향해 다가갈 때 이동속도가 22% 상승합니다. 기본 공격은 창을 소환해(0.2초) 던지며(물리 피해 + 마법 피해), 적중한 창은 6초 동안 적에게 꽂혀 있습니다(개수 제한 없음).',
      onBasic(b, u, t, r) {
        if (!r || r.dealt <= 0) return;
        if (t.alive) b.deal(u, t, { type: 'magic', raw: b.raw(u, 0, 0, 0.45), via: '지옥기운', basic: true, proj: 'none', noPassive: true });
        arAdd(b, u, t, b.has(u, 'ar_ult') ? 2 : 1);
      },
      dmgMul(b, u, t, o) { return o && o.basic && b.has(u, 'ar_ult') ? 2 : 1; },
      tick(b, u) {
        if (b.gone(u)) return;
        const tg = u.target && u.target.alive && !u.target.struct ? u.target : null;
        if (tg && b.dist(u, tg) > 10) b.buff(u, 'ar_chase', 0.5, { name: '사냥감 추적', mul: { spd: 1.22 }, quiet: true });
        const n = tg ? arSp(b, u, tg) : 0;
        u.gauge = { label: '꽂힌 창 ' + n, val: Math.min(n, 10), max: 10, color: '#2dd4bf' };
        if (u.cd < 1 || b.stunned(u) || u.st.some(s => s.disarm || s.blind || s.channel)) return;
        if (!tg || b.hidden(tg) || b.dist(u, tg) > u.role.range) return;
        u.cd -= 1; ring(b, u.x, u.y, 2.5, '#2dd4bf'); slash(b, u.x, u.y - 5, u.x, u.y, 3, '#5eead4');
        b.later(0.2, bb => {
          if (!u.alive || bb.gone(u) || bb.stunned(u) || u.st.some(s => s.disarm || s.blind || s.channel)) { u.cd += 1; return; }
          if (!tg.alive || bb.hidden(tg) || bb.dist(u, tg) > u.role.range + 3) { u.cd += 1; return; }
          u.fxAtk = bb.t; u.actT = bb.t; bb.attack(u, tg);
        });
      } },
    skills: [
      { id: 'ar_s1', name: '심장척출', tags: ['control'], cost: 45, cd: 9, range: 30, sfx: 'pierce', desc: '거대한 창을 소환(0.45초)해 던져 경로의 적에게 물리+마법 피해를 주고 경직시킵니다. 적에게 꽂힌 창이 있으면 하나당 추가 피해(물리+마법)를 주고 창이 모두 사라집니다. 적의 체력이 절반 이상이면 출혈(4초)을 입힙니다.',
        plan: (b, u, en) => { const t = arBest(b, u, en, 30); return t && (arSp(b, u, t) >= 1 || b.dist(u, t) > 14) ? { t } : null; },
        cast(b, u, pl) {
          const t = pl.t, tx = t.x, ty = t.y, second = !!u.mem.arH2;
          lock(b, u, 0.45); ring(b, u.x, u.y, 3, '#2dd4bf'); slash(b, u.x, u.y - 8, u.x, u.y, 6, '#5eead4');
          b.later(0.45, bb => {
            if (!u.alive || bb.gone(u)) return;
            const aim = t.alive ? t : { x: tx, y: ty }, d = bb.dir(u, aim), e = bb.clampPos(u.x + d.x * 34, u.y + d.y * 34);
            slash(bb, u.x, u.y, e.x, e.y, 6, '#2dd4bf');
            bb.inLine(bb.foes(u), u.x, u.y, e.x, e.y, 3.4).forEach(x => {
              const hi = x.hp >= x.maxHp * 0.5, k = arPop(bb, u, x);
              const bn = arBonus(bb, u, k); arHit(bb, u, x, bb.raw(u, 26, 0.6) + bn.p, bb.raw(u, 26, 0, 0.55) + bn.m, '심장척출', { path: true });
              if (x.alive) { bb.cc(u, x, 'stagger', 0.6); if (hi) bleed(bb, u, x, 4); }
            });
          });
          if (b.has(u, 'ar_ult') && !second) { u.mem.arH2 = 1; return { cd: 0.9 }; }
          u.mem.arH2 = 0; return {};
        } },
      { id: 'ar_s2', name: '숨통끊기', tags: ['gapclose', 'finisher'], cost: 40, cd: 8, range: 22, move: true, sfx: 'dash', desc: '창을 소환(0.3초)한 뒤 순식간에 적에게 달려들어 창으로 찍어 물리+마법 피해를 줍니다. 적에게 꽂힌 창이 있으면 하나당 추가 피해(물리+마법)를 주고 창이 모두 사라집니다. 적의 체력이 절반 이하면 치명타가 적용됩니다.',
        plan: (b, u, en) => {
          const t = arBest(b, u, en, 22); if (!t) return null;
          const ok = arSp(b, u, t) >= 2 || t.hp < t.maxHp * 0.5 || b.has(u, 'ar_ult'), crowd = en.filter(e => b.dist(e, t) <= 12).length;
          return ok && !(crowd >= 3 && u.hp < u.maxHp * 0.45) ? { t } : null;
        },
        cast(b, u, pl) {
          const t = pl.t; lock(b, u, 0.3); ring(b, u.x, u.y, 3, '#2dd4bf'); slash(b, u.x, u.y - 6, u.x, u.y, 4, '#5eead4');
          b.later(0.3, bb => {
            if (!u.alive || bb.gone(u) || !t.alive || bb.hidden(t)) return;
            const ult = bb.has(u, 'ar_ult'), ox = u.x, oy = u.y, e = dashTo(bb, u, t, 24, 2.5), low = t.hp <= t.maxHp * 0.5;
            bb.slide(u, e.x, e.y); slash(bb, ox, oy, u.x, u.y, 4, '#2dd4bf'); ring(bb, t.x, t.y, 5, '#14b8a6');
            if (ult) slash(bb, ox, oy + 2, u.x, u.y + 2, 3, '#5eead4');
            const n = ult ? 2 : 1, bn = arBonus(bb, u, arPop(bb, u, t)), cm = low ? bb.eff(u, 'critDmg') : 1;
            arHit(bb, u, t, (bb.raw(u, 28, 0.6) * n + bn.p) * cm, (bb.raw(u, 28, 0, 0.55) * n + bn.m) * cm, '숨통끊기', low ? { crit: true } : {});
          });
          return {};
        } }
    ],
    ult: { id: 'ar_ult', name: '쌍창 사냥', tags: ['amp'], cd: 55, range: 24, sfx: 'buff', desc: '양손에 창을 두 개 소환해 6초 동안 강화됩니다. 기본 공격은 창을 두 개 던져 두 배의 피해를 주고 창을 두 개 꽂습니다. 심장척출은 연속으로 두 번 사용할 수 있고, 숨통끊기는 창 두 개로 동시에 찍어 두 배의 피해를 줍니다.',
      plan: (b, u, en) => { const t = arBest(b, u, en, 24); return t && (arSp(b, u, t) >= 2 || en.filter(e => !e.struct && b.dist(u, e) <= 20).length >= 2) ? { t } : null; },
      cast(b, u) {
        u.mem.arH2 = 0; lock(b, u, 0.4); ring(b, u.x, u.y, 6, '#2dd4bf');
        slash(b, u.x - 3, u.y - 6, u.x - 3, u.y, 4, '#5eead4'); slash(b, u.x + 3, u.y - 6, u.x + 3, u.y, 4, '#5eead4');
        b.buff(u, 'ar_ult', 6, { name: '쌍창', mul: { spd: 1.1 } });
      } }
  };

  /* ================= 55. 루미 ================= */
  const RU = { max: 100, basic: 6.5, skill: 18, idle: 2.2, decay: 7, drain: 14, spd: 1.1, ex: [6, 0.30], exFirst: [12, 0.55], stun: 0.7 };      // 과부하: 기본공격/스킬 충전량 · 정령화 소모/초 · 추가 마법 피해 [기본, 주문력계수]
  const ruSp = u => u.form === 'spirit';
  const ruEnter = (b, u) => { u.mem.ov = RU.max; u.mem.stunReady = true; if (!ruSp(u)) { b.setForm(u, 'spirit'); ring(b, u.x, u.y, 6, '#5eead4'); } };
  const ruAdd = (b, u, v) => { if (ruSp(u) || !u.alive) return; const m = u.mem; m.ov = Math.min(RU.max, (m.ov || 0) + v); m.ovT = b.t; if (m.ov >= RU.max) ruEnter(b, u); };
  const ruShot = (b, u, x, y, r, raw, blind, seen) => {
    slash(b, u.x, u.y - 3, x, y, 2, '#5eead4'); ring(b, x, y, r, '#99f6e4');
    b.inCircle(b.foes(u), x, y, r).forEach(e => { if (b.hidden(e)) return; hit(b, u, e, 'magic', raw, '정령 난사포', { splash: true }); if (!seen.has(e)) { seen.add(e); b.cc(u, e, 'blind', blind); } });
  };
  FD.rumi = {
    id: 'rumi', name: '루미', role: 'hunter', color: '#5eead4', title: '씬시티의 정령 악동',
    concept: '"마르카느? 내가 먼저 주웠으니까 내 거야!"',
    stats: { hp: 700, mp: 300, aspd: 1.0, spd: 8.2, atk: 32, ap: 62, def: 13, res: 18, ten: 0, pen: 0.08, ls: 0, range: 20, crit: 0.05, critDmg: 1.5 },
    basic: { type: 'magic', atk: 0.3, ap: 0.7, proj: 'bolt' }, ai: { backline: true, kite: 12, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['none', 'cover'], aim: ['carry', 'weak'] },
    look: { res: 2,
      pal: { D: '#1a1026', E: '#2dd4bf', G: '#5eead4', H: '#b81f6a', J: '#454b7a', L: '#d9fff8', M: '#4c5373', N: '#2c3150', P: '#14b8a6', S: '#e9a98c', c: '#ff9aa8', e: '#1b1b3a', g: '#3b3f5c', h: '#ff4f9a', i: '#ffa8d2', j: '#2b2f4f', k: '#1f2340', l: '#c9d0ea', m: '#8a93b3', p: '#5eead4', q: '#d9fff8', r: '#ec4899', s: '#ffd9c2', v: '#a78bfa', w: '#ffffff', y: '#fbbf24' },
      rows: [
        '................................',
        '.........DDDDDD..DDDDDD.........',
        '........DggggggDDggggggD........',
        '.......DhggLLGggggGLLgghD.......',
        '.......DhhgGGGggggGGGghhD.......',
        '.......DhhhgggMMMMggghhhD.......',
        '......DDhhiiihhhhhhiiihhDD......',
        '.....DyyhHhhhhhsshhhhhHhyyD.....',
        '....DhyhhhhhhsssssshhhhhhyhD....',
        '...DihhhhhseeesssseeeshhhhhiD...',
        '..DhhhHDhhseeesssseeeshhDHhhhD..',
        '.DhihhHDhhswEqssssqEwshhDHhhihD.',
        'DhhhhHDDMsssEEssssEEsssMDDHhhhhD',
        'DhhihHD.psccsssSSsssccsp.DHhihhD',
        'DhihHD.DhhsssseeeesssshhD.DHhihD',
        '.DhhHlD.DhssswsccswssshD.DlHhhD.',
        '..vhHMD..DhSSSSSSSSSShD..DMHhv..',
        '..vvpMD...DDDDSSSSDDDD...DMpvv..',
        '.DMvpMD.DDJJJyyyyyyJJJDD.DMpvMD.',
        '.DMpqMDDlJNjjjjjjjjjjNJlDDMqpMD.',
        '.DMlmMDNJjNjjjMllMjjjNjJNDMmlMD.',
        '.DMMMMDNJjNjjMpwwpMjjNjJNDMMMMD.',
        '.DMpqMDNJjNjjMpwwpMjjNjJNDMqpMD.',
        '.DMpqMDNJjNjjMPppPMjjNjJNDMqpMD.',
        '.DMlmMDNJjNjjjMMMMjjjNjJNDMmlMD.',
        '.DMMMMllllNjjjjMMjjjjNllllMMMMD.',
        '.DMmmMMmmMyyyyyllyyyyyMmmMMmmMD.',
        '.DMmmMMyyMNNNNNNNNNNNNMyyMMmmMD.',
        '.DNNNNMMMMDNNNNNNNNNNDMMMMNNNND.',
        '..DPPDMmmMDkkkkNNkkkkDMmmMDPPD..',
        '...ppDNNNNDSsssDDsssSDNNNNDpp...',
        '...qPDMPPMDMmmlDDlmmMDMPPMDPq...',
        '...P..PppPDMpqlDDlqpMDPppP..P...',
        '......PqqPDMmmlDDlmmMDPqqP......',
        '.......PPDNrrrrDDrrrrNDPP.......',
        '.......P.DNPqPNDDNPqPND.P.......'],
      weapon: '' },
    passive: { name: '훔친 정령', desc: '기본 공격과 스킬을 쓸 때마다 과부하가 쌓이고, 잠시 쓰지 않으면 서서히 줄어듭니다. 과부하가 가득 차면 정령화(이동속도 +10%)에 돌입해 과부하 게이지를 소모하며 유지되고, 끝나면 과부하가 0이 됩니다(정령화 중에는 쌓이지 않음). 정령화 첫 기본 공격은 추가 마법 피해와 기절을, 이후 기본 공격은 추가 마법 피해를 줍니다.',
      init(b, u) { u.form = 'normal'; u.mem.ov = 0; u.mem.ovT = 0; },
      stat(b, u, k, v) { return k === 'spd' && u.form === 'spirit' ? v * RU.spd : v; },
      onForm(b, u, form) { u.glow = form === 'spirit' ? '#5eead4' : null; },
      onSkill(b, u, sk, slot) { if (slot !== 'ult') ruAdd(b, u, RU.skill); },
      onBasic(b, u, t, r) {
        if (!ruSp(u)) { ruAdd(b, u, RU.basic); return; }
        if (!t.alive) return;
        if (u.mem.stunReady) { u.mem.stunReady = false; hit(b, u, t, 'magic', b.raw(u, RU.exFirst[0], 0, RU.exFirst[1]), '정령 사격', { noPassive: true }); if (t.alive) b.cc(u, t, 'stun', RU.stun); ring(b, t.x, t.y, 4, '#d9fff8'); }
        else hit(b, u, t, 'magic', b.raw(u, RU.ex[0], 0, RU.ex[1]), '정령 사격', { noPassive: true });
      },
      tick(b, u) {
        const m = u.mem; if (!u.alive) return;
        if (ruSp(u)) { m.ov -= RU.drain / 20; if (m.ov <= 0) { m.ov = 0; m.stunReady = false; b.setForm(u, 'normal'); ring(b, u.x, u.y, 5, '#a78bfa'); } }
        else if ((m.ov || 0) > 0 && b.t - (m.ovT || 0) > b.sec(RU.idle)) m.ov = Math.max(0, m.ov - RU.decay / 20);
        u.gauge = { label: ruSp(u) ? '정령화' : '과부하', val: Math.round(m.ov || 0), max: RU.max, color: ruSp(u) ? '#5eead4' : '#a78bfa' };
      } },
    skills: [
      { id: 'ru_s1', name: '정령 난사포', cost: 40, cd: 6.5, range: 20, sfx: 'nuke', desc: '일반: 손과 제트팩의 정령 포구에서 전방 여러 지점으로 에너지를 쏟아부어 마법 피해를 주고 맞은 적을 잠시 실명시킵니다. 정령화: 제트팩으로 떠올라 이동속도가 오르고, 자신 주변 더 넓은 범위에 사방으로 포격을 퍼부어 마법 피해와 실명을 줍니다.',
        plan: (b, u, en) => foeIn(ruSp(u) ? 13 : 20)(b, u, en),
        cast(b, u, pl) {
          const seen = new Set();
          if (ruSp(u)) {
            b.buff(u, 'ru_float', 2.5, { name: '부양', mul: { spd: 1.2 }, quiet: true }); ring(b, u.x, u.y, 12, '#5eead4');
            const base = pl && pl.t ? Math.atan2(pl.t.y - u.y, pl.t.x - u.x) : 0, DS = [8, 11, 6, 10, 8, 11, 6, 10];
            for (let k = 0; k < 8; k++) b.later(0.08 * k, bb => { if (!u.alive || bb.gone(u)) return; const a = base + k * Math.PI / 4, d = DS[k]; ruShot(bb, u, u.x + Math.cos(a) * d, u.y + Math.sin(a) * d, 3.4, bb.raw(u, 11, 0, 0.22), 1.0, seen); });
            return;
          }
          const t = pl.t, dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
          [0.55, 0.8, 1.0, 1.15, 1.4].forEach((k, i) => b.later(0.1 * i, bb => {
            if (!u.alive || bb.gone(u)) return; const L = Math.min(22, d * k), s = (i % 2 ? 1 : -1) * (1 + i * 0.5);
            ruShot(bb, u, u.x + ux * L - uy * s, u.y + uy * L + ux * s, 3.6, bb.raw(u, 10, 0, 0.2), 1.2, seen);
          }));
        } },
      { id: 'ru_s2', name: '제트 빙의', cost: 35, cd: 9, range: 16, move: true, sfx: 'dash', tags: ['escape', 'gapclose'], desc: '일반: 정령처럼 가벼워져 지정 방향으로 짧게 제트 대시하고, 도착 지점 주변 적에게 마법 피해와 경직을 줍니다. 정령화: 시전 즉시 체력을 회복하고 적에게 돌진해, 도착 지점 주변 적에게 마법 피해와 기절을 줍니다.',
        plan: (b, u, en) => {
          const f = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= 24); if (!f.length) return null;
          return { t: ruSp(u) ? (b.lowest(f.filter(e => b.dist(u, e) <= 18)) || b.nearest(u, f)) : b.nearest(u, f) };
        },
        cast(b, u, pl) {
          const foes = sit.foes(b, u), t = pl.t, sp = ruSp(u), ox = u.x, oy = u.y, lean = sit.lean(b, u, foes, t) + (u.mem.dm || 0) * 0.15;
          u.mem.dm = lean > 0 ? 1 : -1;
          const w = { safe: 1.2 - lean, opp: (sp ? 1.4 : 0.5) + lean, coh: 0.3, rng: sp ? 0 : 0.6, rngD: (u.role.range || 18) - 3 };      // 위험하면 안전거리, 기회가 크면 도착 지점의 적 수를 더 중시
          const d = sit.dash(b, u, foes, sp ? 14 : 10, 5.5, w, t);
          if (sp) b.heal(u, u, b.raw(u, 40, 0, 0.6), '정령 흡수');
          if (d) b.slide(u, d.x, d.y);
          slash(b, ox, oy, u.x, u.y, 3, '#5eead4'); ring(b, u.x, u.y, 5.5, '#99f6e4');
          b.inCircle(b.foes(u), u.x, u.y, 5.5).forEach(e => {
            if (b.hidden(e)) return; hit(b, u, e, 'magic', sp ? b.raw(u, 36, 0, 0.7) : b.raw(u, 26, 0, 0.5), '제트 빙의', { splash: true });
            if (sp) b.cc(u, e, 'stun', 1.0); else b.cc(u, e, 'stagger', 0.5);
          });
        } }
    ],
    ult: { id: 'ru_ult', name: '마르카느 대난동', cd: 50, range: 14, sfx: 'nuke', desc: '즉시 과부하를 가득 채워 정령화에 돌입하고(이미 정령화 중이면 게이지를 가득 채워 유지 시간을 늘리고 피해량 +25%, 체력 회복), 주변 넓은 범위에 강한 마법 피해를 줍니다. 가까운 적은 제트팩 분사로 밀어내고 먼 적은 둔화시킵니다. 첫 기본 공격의 기절도 다시 준비됩니다.',
      plan: (b, u, en) => {
        const p = anyIn(14)(b, u, en); if (!p || !ruSp(u)) return p;
        return (100 - (u.mem.ov || 0)) / 100 + (1 - u.hp / u.maxHp) * 0.6 + sit.threat(b, u, sit.foes(b, u)) * 0.15 >= 0.55 ? p : null;      // 정령화 중 재사용: 연장 가치가 클 때
      },
      cast(b, u) {
        const sp = ruSp(u), k = sp ? 1.25 : 1; lock(b, u, 0.35);
        ruEnter(b, u); ring(b, u.x, u.y, 12, '#5eead4'); ring(b, u.x, u.y, 7, '#d9fff8');
        b.inCircle(b.foes(u), u.x, u.y, 12).forEach(e => {
          if (b.hidden(e)) return; hit(b, u, e, 'magic', b.raw(u, 80, 0, 1.15) * k, '마르카느 대난동', { splash: true });
          if (b.dist(u, e) <= 5) b.knock(u, e, 5); else b.cc(u, e, 'slow', 2.5, { amt: 0.35 });
        });
        if (sp) b.heal(u, u, b.raw(u, 40, 0, 0.5), '정령폭주');
      } }
  };

  /* ================= 56. 베이르 ================= */
  const VR = { max: 260, self: 16, selfUlt: 30, skill: 9, ult: 22, seeR: 30, absorb: 0.45, dim: 0.6, idle: 5, decay: 5, lowSp: 0.12, lowMin: 8, hiSp: 0.45, hiMin: 40, rng: 11, kiteHi: 20, kiteLo: 13 };      // 에너지: 최대치 · 스킬 사용 시 획득량(자신/주변 아군·적, 궁은 별도) · 감지 반경 · 보호막 저장률 · 절반 이상일 때 강화평타(소모 = 보유량×hiSp, 최소 hiMin) · 사거리 보너스
  const vrHalf = u => (u.mem.q || 0) >= VR.max * 0.5;
  const vrAdd = (b, u, v) => { if (!u.alive || !(v > 0)) return; const m = u.mem; m.q = Math.min(VR.max, (m.q || 0) + v); m.qT = b.t; };
  const vrSeg = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy, den = d1x * d2y - d1y * d2x; if (Math.abs(den) < 1e-6) return false;
    const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, s = ((cx - ax) * d1y - (cy - ay) * d1x) / den; return t >= 0 && t <= 1 && s >= 0 && s <= 1;
  };
  FD.veir = {
    id: 'veir', name: '베이르', role: 'mage', color: '#a78bfa', title: '차원을 거니는 우주 방랑자',
    concept: '"머무는 건 사치야. 나는 건너갈 뿐이니까."',
    stats: { hp: 760, mp: 320, aspd: 0.85, spd: 7.6, atk: 22, ap: 70, def: 20, res: 26, ten: 0.05, pen: 0.06, ls: 0, range: 20, crit: 0.03, critDmg: 1.5 },
    basic: { type: 'magic', atk: 0.2, ap: 0.55, proj: 'bolt' }, ai: { backline: true, kite: 13, threat: 0.9, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['none', 'cover'], aim: ['carry', 'weak'] },
    look: { res: 2,
      pal: { C: '#a5f3fc', D: '#0f0a1f', H: '#2e1065', M: '#94a3b8', N: '#475569', S: '#8d7bd6', a: '#7c3aed', b: '#d946ef', c: '#22d3ee', e: '#0c0a1f', h: '#4c1d95', m: '#e2e8f0', r: '#c026d3', s: '#c3b5f7', v: '#312e81', w: '#ffffff' },
      rows: [
        '........wDaHababbabaHaDw........',
        '........DaHHHHHHHHHHHHaD........',
        '........DHHHHHHHHHHHHHHD........',
        '.......DDHvHvHHHHHHvHHHDD.......',
        '......DhhvhvhhhhhhhvhhhhvD......',
        '......DhhvhhhhhhhhhhhhhvhD......',
        '..Cw..DhvhaaaaaccaaaaavhhD..wC..',
        '......DvhvaaaasCCsaaaavhhD......',
        '......DvaaaabssccssbaaaaaD......',
        '.w...DvaaaaassssssssaavaaaD...w.',
        '.....DvaaaaeeeesseeeeavaaaD.....',
        '.....DavaasCwwCssCwwCsvvaaD.....',
        '.....DaavaasSSssssSSsavavaD.....',
        '..w.CDbbvbbSssssssssSvbbvbDC.w..',
        '.....DbbbabbSssrrssSbabbbaD.....',
        '.....DbbbbababSssSbbabbbbaD.....',
        '......DwbbaabbSSSSbabbbbwD......',
        '.......DMMMMMbSSSSbaMMMMD.......',
        '......DNmbbbmssssssSmbbmND......',
        '.w....DNmcCcMMMMMMMMMMMMD.....w.',
        '....c..DMSsMmbvCCvbmcsSD...c....',
        '......w.DSscMMMMMMMMasSD.w......',
        '..C.....DSsDSssssssSDsSD.....C..',
        '.....c..DSsDSssccssSDsSD..c.....',
        '........cSsDSssCCssSDsSc........',
        '...w...DbbbDSssccssSDbbbD...w...',
        '.......DMmMmmmmccmmmmMmMD.......',
        '.......CMcMMMMMMMMMMMMcMC.......',
        '.......DMCMDMMMMMMMMDMCMcCc.....',
        '.....cCDMmMDmmmccmmmDMmc..wc....',
        '....cCwcNNNDSssMMssSDNNC.w.C....',
        '.....cCcsssDmbmDDmbmDssc...c....',
        '......cDsssDmmmDDmmmDssscCc.....',
        '........DDDDmcmDDmcmDDDD........',
        '...........DmMmDDmMmD...........',
        '..........DNcCNDDNCcND..........'],
      weapon: '' },
    passive: { name: '퀘이사 출력포', desc: '자신과 주변(30) 아군·적이 스킬을 쓸 때마다(궁극기는 더 많이), 그리고 보호막과 스킬로 흡수한 피해의 일부를 에너지로 저장합니다. 기본 공격을 할 때 저장한 에너지를 소모해 소모한 만큼 추가 피해를 줍니다. 에너지가 절반 이상일 때 소모하는 기본 공격은 사거리가 크게 늘고 적의 저항을 무시하며, 보유량이 많을수록 한 번에 더 많이 소모합니다. 한동안 에너지를 얻지 못하면 서서히 사라집니다.',
      init(b, u) { u.mem.q = 0; u.mem.qT = 0; },
      dmgMul(b, u, t, o) { if (!o || !o.basic || !vrHalf(u)) return 1; return (100 + Math.max(0, b.eff(t, 'res')) * (1 - Math.min(0.9, b.eff(u, 'pen')))) / 100; },
      onHurt(b, u, src, res, o) { vrAdd(b, u, (res.absorbed || 0) * VR.absorb); },
      onSkill(b, u, sk, slot) { vrAdd(b, u, slot === 'ult' ? VR.selfUlt : VR.self); },
      onBasic(b, u, t, r) {
        const m = u.mem, q = m.q || 0; if (q <= 0 || !t.alive) return;
        const enh = q >= VR.max * 0.5, sp = Math.min(q, enh ? Math.max(VR.hiMin, q * VR.hiSp) : Math.max(VR.lowMin, q * VR.lowSp));
        m.q = q - sp; hit(b, u, t, enh ? 'true' : 'magic', sp, enh ? '퀘이사 출력포' : '에너지 방출', { noPassive: true });
        if (enh) { slash(b, u.x, u.y, t.x, t.y, 3.5, '#c4b5fd'); ring(b, t.x, t.y, 3, '#a78bfa'); }
      },
      tick(b, u) {
        const m = u.mem; if (!u.alive) return;
        const seen = m.seen || (m.seen = {});
        for (const v of b.friends(u).concat(b.foes(u))) {                                  // 주변 아군·적의 스킬/궁 사용 횟수 증가를 감지
          if (v === u || v.struct) continue;
          const n = v.skN || 0, k = v.ultN || 0, s0 = seen[v.id] || (seen[v.id] = { n, k });
          if (v.alive && b.dist(u, v) <= VR.seeR) vrAdd(b, u, Math.max(0, n - s0.n) * VR.skill + Math.max(0, k - s0.k) * VR.ult);
          s0.n = n; s0.k = k;
        }
        if ((m.q || 0) > 0 && b.t - (m.qT || 0) > b.sec(VR.idle)) m.q = Math.max(0, m.q - VR.decay / 20);
        const enh = (m.q || 0) >= VR.max * 0.5;
        u.role.range = u.f.stats.range + (enh ? VR.rng : 0); u.role.kite = VR.kiteLo + (VR.kiteHi - VR.kiteLo) * Math.min(1, (m.q || 0) / (VR.max * 0.5)) - (sit.pressed(b, u, sit.foes(b, u)) ? 2 : 0);
        u.gauge = { label: enh ? '퀘이사 출력' : '에너지', val: Math.round(m.q || 0), max: VR.max, color: enh ? '#22d3ee' : '#a78bfa' };
      } },
    skills: [
      { id: 'vr_s1', name: '차원유폐', cost: 40, cd: 13, range: 24, sfx: 'shield', tags: ['peel'], desc: '2.6초 동안 전방에 가로로 긴 차원의 틈을 열어, 틈을 가로지르는 적의 공격을 막고 막은 공격 수치의 60%를 에너지로 저장합니다. 아군의 공격은 통과하며, 일정량을 흡수하면 틈이 닫힙니다.',
        plan: (b, u, en) => {
          const f = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= 26); if (!f.length) return null;
          const th = sit.threat(b, u, f) + sit.pressed(b, u, f) * 0.6 + (b.t - u.hitT < 40 ? 0.8 : 0) + sit.mates(b, u).filter(a => a.hp < a.maxHp * 0.6).length * 0.3;
          return th >= 0.5 ? { t: b.nearest(u, f), f } : null;
        },
        cast(b, u, pl) {
          const foes = pl.f && pl.f.length ? pl.f : sit.foes(b, u), mates = sit.mates(b, u), L = 10;
          const wc = (arr, wf) => { let sx = 0, sy = 0, sw = 0; arr.forEach(e => { const w = wf(e); sx += e.x * w; sy += e.y * w; sw += w; }); return sw ? { x: sx / sw, y: sy / sw } : { x: u.x, y: u.y }; };
          const T = wc(foes, e => Math.max(0.1, 1.2 - b.dist(u, e) / 30)), M = wc(mates, a => 1 + (1 - a.hp / a.maxHp) + (a === u ? 0.5 : 0));      // 위협 중심 → 지켜야 할 아군 중심 사이에 틈을 연다
          let d = b.dir(M, T); if (!d.x && !d.y) d = b.dir(u, pl.t);
          let cx = M.x + d.x * 6, cy = M.y + d.y * 6; const dd = Math.hypot(cx - u.x, cy - u.y); if (dd > 10) { cx = u.x + (cx - u.x) / dd * 10; cy = u.y + (cy - u.y) / dd * 10; }
          const cp = b.clampPos(cx, cy); cx = cp.x; cy = cp.y;
          const ax = cx + d.y * L, ay = cy - d.x * L, bx = cx - d.y * L, by = cy + d.x * L;
          const z = b.zone({ x: cx, y: cy, r: L, dur: 2.6, owner: u, kind: 'vr_dim', color: '#22d3ee', every: 0.2, cap: b.raw(u, 120, 0, 1.0),
            onTick(zz, bb) { slash(bb, ax, ay, bx, by, 2.2, '#22d3ee'); slash(bb, ax, ay, bx, by, 0.8, '#e0f2fe'); },
            onEnd(zz, bb) { ring(bb, zz.x, zz.y, 5, '#a78bfa'); } });
          z.guard = (bb, src, t, o) => {
            if (!src || src.team === u.team || t.team !== u.team || z.cap <= 0 || !vrSeg(src.x, src.y, t.x, t.y, ax, ay, bx, by)) return false;
            const amt = (o && o.raw) || 0; z.cap -= amt; vrAdd(bb, u, amt * VR.dim); ring(bb, t.x, t.y, 2.5, '#22d3ee'); if (z.cap <= 0) z.until = bb.t; return true;
          };
          ring(b, u.x, u.y, 4, '#22d3ee');
        } },
      { id: 'vr_s2', name: '퀀텀쇼크', cost: 45, cd: 8, range: 28, sfx: 'nuke', desc: '지정한 위치에 에너지 포를 쏘아 범위 마법 피해를 줍니다. 발사와 동시에 자신에게 2.5초짜리 보호막이 생기며, 보호막이 흡수한 피해도 에너지로 저장됩니다.',
        plan: (b, u, en) => { const sp = sit.spot(b, u, en.filter(e => !e.struct && !b.hidden(e)), 28, 7, 0.6); return sp ? { t: sp.t, x: sp.x, y: sp.y } : null; },
        cast(b, u, pl) {
          const c = { x: pl.x != null ? pl.x : pl.t.x, y: pl.y != null ? pl.y : pl.t.y };
          b.shield(u, u, b.raw(u, 55, 0, 0.45), 2.5, '퀀텀 장벽');
          b.zone({ x: c.x, y: c.y, r: 7, dur: 0.35, owner: u, kind: 'warn', color: '#a78bfa' }); slash(b, u.x, u.y, c.x, c.y, 3, '#a78bfa');
          b.later(0.35, bb => {
            if (!u.alive || bb.gone(u)) return;
            ring(bb, c.x, c.y, 7, '#c4b5fd'); slash(bb, c.x, c.y - 14, c.x, c.y, 4, '#e0f2fe');
            bb.inCircle(bb.foes(u), c.x, c.y, 7).forEach(e => { if (!bb.hidden(e)) hit(bb, u, e, 'magic', bb.raw(u, 35, 0, 0.95), '퀀텀쇼크', { splash: true }); });
          });
        } }
    ],
    ult: { id: 'vr_ult', name: '공허붕괴', cd: 55, range: 26, sfx: 'nuke', desc: '지정한 위치에 4.5초 동안 블랙홀을 만듭니다. 블랙홀 안에서 오가는 모든 공격(아군·적군 구분 없이)을 흡수하고 안의 적을 둔화시키며, 사라질 때 넓게 에너지를 방출해 흡수한 공격 수치에 비례한 피해를 줍니다. 베이르는 흡수량의 일부를 에너지로 얻습니다.',
      plan: (b, u, en) => {
        const f = en.filter(e => !e.struct && !b.hidden(e)), sp = sit.spot(b, u, f, 26, 11, 0.7); if (!sp) return null;
        const need = Math.max(0.9, Math.min(1.9, 1.9 - (1 - u.hp / u.maxHp) * 0.8 - sit.pressed(b, u, f) * 0.2));      // 많이 몰렸거나 내가 급할수록 쉽게 씀
        return sp.s >= need ? { t: sp.t, x: sp.x, y: sp.y } : null;
      },
      cast(b, u, pl) {
        const c = b.clampPos(pl.x != null ? pl.x : pl.t.x, pl.y != null ? pl.y : pl.t.y), R = 11, REL = 20;
        const z = b.zone({ x: c.x, y: c.y, r: R, dur: 4.5, owner: u, kind: 'vr_hole', color: '#7c3aed', every: 0.5, abs: 0,
          onTick(zz, bb) { ring(bb, zz.x, zz.y, zz.r, '#7c3aed'); ring(bb, zz.x, zz.y, zz.r * 0.55, '#22d3ee'); bb.inCircle(bb.foes(u), zz.x, zz.y, zz.r).forEach(e => { if (!bb.hidden(e)) bb.cc(u, e, 'slow', 0.8, { amt: 0.3 }); }); },
          onEnd(zz, bb) {
            if (!u.alive) return;
            const dmg = bb.raw(u, 70, 0, 0.8) + zz.abs * 0.6;
            ring(bb, zz.x, zz.y, REL, '#a78bfa'); ring(bb, zz.x, zz.y, REL * 0.6, '#e0f2fe'); ring(bb, zz.x, zz.y, R, '#22d3ee');
            bb.inCircle(bb.foes(u), zz.x, zz.y, REL).forEach(e => { if (!bb.hidden(e)) hit(bb, u, e, 'magic', dmg, '공허붕괴', { splash: true }); });
            vrAdd(bb, u, Math.min(70, zz.abs * 0.2));
          } });
        z.guard = (bb, src, t, o) => {
          const inR = q => !!q && Math.hypot(q.x - z.x, q.y - z.y) <= z.r; if (!o || (!inR(t) && !inR(src))) return false;
          z.abs = Math.min(500, z.abs + (o.raw || 0)); return true;
        };
        ring(b, c.x, c.y, R, '#7c3aed'); ring(b, u.x, u.y, 5, '#a78bfa');
      } }
  };

  /* ================= 57. 유나 ================= */
  const YU = { arm: 650, back: 0.4, regen: 0.025, idle: 4, heal: 0.5, brkT: 1.2, brkDR: 0.7, tough: 1.3, def: 0.6, spd: 1.35, rng: 7, rearm: 400, dealt: 0.035, abs: 0.05 };      // 장갑 체력 · 재장착 시 장갑량(비율) · [장갑 중] 초당 재생률 · 피격 없음 대기(초) · 치유→장갑 전환율 · 파열 직후 보호(시간/피해배율) · 장갑 방어·저항 배율 · 탈갑 방어·저항/이속 배율 · 탈갑 사거리 증가량 · 탈갑 후 재장착까지 적에게 입혀야 하는 피해량(클레드 용기 게이지식) · 궁 충전(준 피해/흡수 피해)
  const yuArm = u => u.st.find(s => s.key === 'shield_중장갑');
  const yuArmV = u => { const s = yuArm(u); return s && s.shield > 0 ? s.shield : 0; };
  const yuWear = (b, u, v, quiet) => { b.shield(u, u, v, 9999, '중장갑'); b.setForm(u, 'armor'); if (!quiet) ring(b, u.x, u.y, 6, '#22d3ee'); };
  FD.yuna = {
    id: 'yuna', name: '유나', role: 'guardian', color: '#f472b6', title: '중장갑 아이돌',
    concept: '"무대는 내가 지켜줄게! 응원은 뒤에서 해줘!"',
    stats: { hp: 480, mp: 240, aspd: 0.8, spd: 7.4, atk: 44, ap: 36, def: 38, res: 36, ten: 0.15, pen: 0.05, ls: 0, range: 7 },
    basic: meleeBasic, ai: { front: true, threat: 1.1, style: { peel: true } }, form0: 'armor',
    tac: { act: ['basic'], fight: ['coop'], pos: ['front'] },
    look: { res: 2,
      pal: { A: '#e2e8f0', C: '#a5f3fc', D: '#1b1030', E: '#22d3ee', H: '#c4b5fd', N: '#475569', P: '#ec4899', S: '#e9b7a4', W: '#f8fafc', Y: '#f472b6', a: '#94a3b8', c: '#22d3ee', e: '#1b1030', g: '#64748b', h: '#e9d5ff', i: '#f472b6', k: '#831843', m: '#334155', p: '#9d174d', r: '#fb7185', s: '#ffe3d6', w: '#ffffff', y: '#fbbf24' },
      rows: [
        '................................',
        '................................',
        '............DDDDDDDD............',
        '..........DDhhhhhhhhDD..........',
        '.........DHHHHHHHHHHHHD.........',
        '.........DhhhhhhhhhhhhD.........',
        '........DhhhhhhhhhhhhhhD........',
        '........DhhhHhshhshHhhhD........',
        '.......DhhhhsssssssshhhhD.......',
        '.......DhhheesssssseehhhD.......',
        '.......DhmhCwEEssCwEEhmhD.......',
        '........DcsEeeCssEeeCscD........',
        '........DmHssssssssssHmD........',
        '.....DDDDhmrssssssssrHhDDDD.....',
        '....DYYYYYHmcssPPsshhHYYYYYD....',
        '...DgAAAAAahhhsssshhhaAAAAAgD...',
        '...DgAcCcAahhSSSSSShhaAcCcAgD...',
        '...DgAAAAAacaWPPPPWacaAAAAAgD...',
        '....DAAAAAHhaWWyyWWahHAAAAAD....',
        '....DaAAgicHaPPPPPPaHcigAAaD....',
        '....DYYYYiHHaWWWWWWaHHiYYYYD....',
        '....DaAAgiHHaWWccWWaHHigAAaD....',
        '....DaAAgiiiaWWCCWWaiiigAAaD....',
        '...DNNcCNNiiaWWccWWaiiNNCcNND...',
        '..DaAAAAAgiiaPPPPPPaiigAAAAAaD..',
        '..DYYYYYYYPPPPPyyPPPPPYYYYYYYD..',
        '..DaAAAAAgkkkkkkkkkkkkgAAAAAaD..',
        '..DaAcCcAgkkkkkkkkkkkkgAcCcAaD..',
        '.DDaAAAAAgkpkpkpkpkpkpgAAAAAaDD.',
        'DaaaaaaaaDDDSssDDssSDDDaaaaaaaaD',
        'DaAcCcAAgD.DSssDDssSD.DgAAcCcAaD',
        'DaaAaAaAgD.DaWWDDWWaD.DgAaAaAaaD',
        'DaaAaAaAgD.DaWWDDWWaD.DgAaAaAaaD',
        'DaYAYAYAYD.DacWDDWcaD.DYAYAYAYaD',
        'DNNNNNNNNDDPPPPDDPPPPDDNNNNNNNND',
        '.DDDDDDDD.DppcC..CcppD.DDDDDDDD.'],
      weapon: '' },
    looks: { bare: { res: 2,
      pal: { A: '#e2e8f0', C: '#a5f3fc', D: '#1b1030', E: '#22d3ee', H: '#c4b5fd', N: '#475569', P: '#ec4899', S: '#e9b7a4', W: '#f8fafc', Y: '#f472b6', a: '#94a3b8', c: '#22d3ee', e: '#1b1030', g: '#64748b', h: '#e9d5ff', i: '#f472b6', k: '#831843', m: '#334155', p: '#9d174d', r: '#fb7185', s: '#ffe3d6', w: '#ffffff', y: '#fbbf24' },
      rows: [
        '................................',
        '................................',
        '............DDDDDDDD............',
        '..........DDhhhhhhhhDD..........',
        '.........DHHHHHHHHHHHHD.........',
        '.........DhhhhhhhhhhhhD.........',
        '........DhhhhhhhhhhhhhhD........',
        '........DhhhHhshhshHhhhD........',
        '.......DhhhhsssssssshhhhD.......',
        '.......DhhheesssssseehhhD.......',
        '.......DhmhCwEEssCwEEhmhD.......',
        '........DcsEeeCssEeeCscD........',
        '........DmHssssssssssHmD........',
        '........DhmrssssssssrHhD........',
        '........DhHmcssPPsshhHhD........',
        '........DhHhhhsssshhhHhD........',
        '........DhHhhSSSSSShhHhD........',
        '.........DYcaWPPPPWacYD.........',
        '........DSshaWWyyWWahsSD........',
        '........DSsHaPPPPPPaHsSD........',
        '........DSsHaWWWWWWaHsSD........',
        '........DSsHaWWccWWaHsSD........',
        '......C.DSsiaWWCCWWaisSD.C......',
        '........DSsiaWWccWWaisSD........',
        '........DmmiaPPPPPPaimmD........',
        '.....C...cCPPPPyyPPPPCc...C.....',
        '........DmmkkkkkkkkkkmmD........',
        '.......DssskkkkkkkkkksssD.......',
        '......CDssspkpkpkpkpksssDC......',
        '........DcCDSssDDssSDCcD........',
        '...........DSssDDssSD...........',
        '...........DaWWDDWWaD...........',
        '...........DaWWDDWWaD...........',
        '...........DacWDDWcaD...........',
        '..........DPPPPDDPPPPD..........',
        '..........DppcC..CcppD..........'],
      weapon: '' } },
    passive: { name: '중갑소녀', desc: '체력이 본체와 장갑으로 나뉘어 있습니다. 피해는 보호막 → 장갑 → 본체 순으로 들어가고, 본체 체력은 낮습니다. 장갑을 두르고 있는 동안은 방어력·저항력이 크게 오릅니다. 장갑이 모두 닳으면 장갑이 사라져(탈갑) 방어력·저항력이 크게 줄지만 이동속도가 크게 오르고 사거리가 길어집니다. 탈갑 상태에서 적에게 일정량의 피해를 입히면 장갑을 다시 두르고, 이때 장갑은 최대치의 일부만 돌아옵니다. 맞기만 해서는 차지 않습니다. 장갑을 두르고 있을 때는 피격이 없는 동안 장갑이 서서히 차고, 치유를 받으면 치유량의 일부가 장갑으로 들어갑니다. 장갑이 받은 피해와 준 피해는 펄스 에너지로 쌓입니다.',
      init(b, u) { u.mem.ch = 0; u.mem.pend = 0; u.mem.lastHp = u.hp; u.mem.born = 0; },
      stat(b, u, k, v) { if (u.form === 'bare') { if (k === 'def' || k === 'res') return v * YU.def; if (k === 'spd') return v * YU.spd; } else if (k === 'def' || k === 'res') return v * YU.tough; return v; },          // 장갑: 방어·저항 ↑ / 탈갑: 방어·저항 ↓, 이속 ↑
      onHurt(b, u, src, res) { if (u.form === 'armor') u.mem.ch = Math.min(100, (u.mem.ch || 0) + (res.absorbed || 0) * YU.abs); },
      onDealt(b, u, t, res) { if (u.form === 'armor') u.mem.ch = Math.min(100, (u.mem.ch || 0) + (res.dealt || 0) * YU.dealt); else u.mem.pend = Math.min(YU.rearm, (u.mem.pend || 0) + (res.dealt || 0)); },
      tick(b, u) {
        const m = u.mem; if (!u.alive) return;
        if (!m.born) { m.born = 1; yuWear(b, u, YU.arm, true); }
        const arm = yuArm(u), calm = b.t - (u.hitT || -9999) > b.sec(YU.idle);
        if (m.lastHp != null && u.hp > m.lastHp + 0.01) m.heal = (m.heal || 0) + (u.hp - m.lastHp) * YU.heal;      // 치유량 일부를 장갑으로 (장갑 중에만)
        m.lastHp = u.hp;
        if (u.form === 'armor') {
          const add = (m.heal || 0) + (calm ? YU.arm * YU.regen / 20 : 0); m.heal = 0;
          if (!arm || arm.shield <= 0) { m.pend = 0; b.setForm(u, 'bare'); b.buff(u, 'yu_brk', YU.brkT, { name: '파열 충격', f: { dmgIn: YU.brkDR } }); ring(b, u.x, u.y, 8, '#f472b6'); }
          else if (add) arm.shield = Math.min(YU.arm, arm.shield + add);
        } else {
          m.heal = 0;
          if ((m.pend || 0) >= YU.rearm) { m.pend = 0; yuWear(b, u, YU.arm * YU.back); }          // 적에게 입힌 피해가 쌓이면 재장착 (맞기만 해서는 차지 않음)
        }
        /* 위치 성향: 장갑·체력·아군 전열 유무·주변 위협으로 연속 계산 (고정 전환 없음) */
        const foes = sit.foes(b, u), armR = yuArmV(u) / YU.arm, hpR = u.hp / u.maxHp, others = sit.mates(b, u).filter(a => a !== u);
        const stance = armR * 0.9 + hpR * 0.3 + (others.some(a => a.role && a.role.front) ? 0 : 0.35) - sit.threat(b, u, foes) * 0.12;
        u.role.front = stance >= 0.5; u.role.backline = !u.role.front; u.role.kite = Math.max(0, Math.min(9, (0.65 - stance) * 14));
        u.glow = u.form === 'armor' ? null : '#f472b6';
        u.role.range = u.f.stats.range + (u.form === 'bare' ? YU.rng : 0);          // 탈갑: 사거리 증가 (7 → 14)
        const armed = u.form === 'armor';
        u.gauge = { label: armed ? `장갑 ${Math.round(armR * 100)}% · 펄스 ${Math.round(m.ch || 0)}%` : `탈갑 · 재장착 ${Math.round(Math.min(1, (m.pend || 0) / YU.rearm) * 100)}%`, val: armed ? Math.round(yuArmV(u)) : Math.round(m.pend || 0), max: armed ? YU.arm : YU.rearm, color: armed ? '#22d3ee' : '#f472b6' };
      } },
    forms: {
      armor: [
        { id: 'yu_a1', name: '타이탄 펀치', cost: 35, cd: 9, range: 13, sfx: 'nuke', tags: ['control'], desc: '[장갑] 장갑 주먹에 기를 모았다가 내리칩니다. 모으는 동안은 느려지지만 군중 제어에 면역이고, 오래 모을수록 피해와 사거리가 늘며 최대로 모으면 치명타와 기절이 강해집니다. 모으는 시간은 상황(거리·고립·내가 받는 압박)에 따라 달라집니다.',
          plan: foeIn(13),
          cast(b, u, pl) {
            const foes = sit.foes(b, u), t = pl.t, d = b.dist(u, t);
            const iso = foes.some(e => e !== t && b.dist(e, t) <= 8) ? 0 : 1, ccd = t.st.some(s => s.cc || s.stun || s.root) ? 1 : 0, press = Math.min(1, sit.threat(b, u, foes) / 2.5), armR = yuArmV(u) / YU.arm;
            const T = Math.max(0.3, Math.min(1.0, 0.3 + 0.35 * Math.min(1, d / 10) + 0.2 * iso + 0.25 * ccd - 0.35 * press + 0.15 * (armR - 0.5)));      // 모으는 시간
            b.buff(u, 'yu_charge', T, { name: '기 모으기', mul: { spd: 0.5 }, f: { ccImmune: true } }); ring(b, u.x, u.y, 3, '#22d3ee');
            b.later(T, bb => {
              if (!u.alive || bb.gone(u)) return;
              const c = (T - 0.3) / 0.7, R = 6 + 6 * c, full = c >= 0.95;
              let tg = t.alive && !bb.hidden(t) && bb.dist(u, t) <= R + 3 ? t : null;                                                                            // 표적이 빠졌으면 그 순간 가장 좋은 적으로 바꿈
              if (!tg) tg = sit.foes(bb, u).filter(e => bb.dist(u, e) <= R + 3).sort((p, q) => sit.val(q) - sit.val(p) || bb.dist(u, p) - bb.dist(u, q))[0] || null;
              if (!tg) { ring(bb, u.x, u.y, 4, '#a5f3fc'); return; }
              const dd = bb.dist(u, tg); if (dd > R) { const k = Math.min(3, dd - R + 1) / dd; bb.slide(u, u.x + (tg.x - u.x) * k, u.y + (tg.y - u.y) * k); }
              const raw = bb.raw(u, 30 + 40 * c, 0.7 + 0.4 * c) * (full ? 1.35 : 1);
              slash(bb, u.x, u.y, tg.x, tg.y, 4 + 3 * c, full ? '#fde047' : '#22d3ee'); ring(bb, tg.x, tg.y, 3 + 2 * c, full ? '#fde047' : '#a5f3fc');
              hit(bb, u, tg, 'phys', raw, full ? '타이탄 펀치 (치명)' : '타이탄 펀치', {}); bb.cc(u, tg, 'stun', 0.5 + 0.4 * c);
              sit.foes(bb, u).forEach(e => { if (e !== tg && bb.dist(e, tg) <= 3) { hit(bb, u, e, 'phys', raw * 0.5, '타이탄 펀치', { splash: true }); bb.cc(u, e, 'stagger', 0.3); } });
            });
          } },
        { id: 'yu_a2', name: '이지스 윙', cost: 40, cd: 14, range: 14, sfx: 'shield', sup: true, tags: ['peel', 'amp'], desc: '[장갑] 장갑의 날개를 펼쳐 자신과 주변 아군에게 보호막을 만들고 이동속도를 높입니다. 적에게 위협받는 아군은 더 두꺼운 보호막을 받습니다.',
          plan: anyIn(20),
          cast(b, u) {
            const foes = sit.foes(b, u); ring(b, u.x, u.y, 14, '#f472b6');
            sit.mates(b, u).filter(a => b.dist(u, a) <= 14).forEach(a => {
              const thr = foes.some(e => b.dist(a, e) <= ((e.role && e.role.range) || 6) + 4);
              b.shield(u, a, b.raw(u, 50, 0, 0.5) * (thr ? 1.3 : 1), 3, '이지스 윙'); b.buff(a, 'yu_wing', 2.5, { name: '이지스 윙', mul: { spd: 1.2 } });
            });
          } }
      ],
      bare: [
        { id: 'yu_b1', name: '펄스 방출', cost: 30, cd: 7, range: 24, move: true, sfx: 'dash', tags: ['escape', 'gapclose'], desc: '[본체] 전방으로 에너지를 짧게 발사해 피해를 주고, 반동으로 반대쪽으로 밀려납니다. 적을 향해 쏘면 거리를 벌리고, 적 반대쪽으로 쏘면 돌진하며 도착 지점에 충격을 줍니다. 방향은 그때의 위험과 기회를 비교해 정합니다.',
          plan: foeIn(24),
          cast(b, u, pl) {
            const foes = sit.foes(b, u), t = pl.t, lean = sit.lean(b, u, foes, t) + (u.mem.pm || 0) * 0.15, d0 = b.dir(u, t);
            const gap = Math.min(7, Math.max(0, b.dist(u, t) - 2)), kite = { x: u.x - d0.x * 7, y: u.y - d0.y * 7 }, rush = { x: u.x + d0.x * gap, y: u.y + d0.y * gap };
            const sK = -lean + (sit.open(b, kite.x, kite.y) ? 0.3 : -2), sR = lean + (gap >= 3 && sit.open(b, rush.x, rush.y) ? 0.3 : -2), go = sR > sK ? 'rush' : 'kite';
            u.mem.pm = go === 'rush' ? 1 : -1;
            const a = go === 'kite' ? d0 : { x: -d0.x, y: -d0.y }, to = go === 'kite' ? kite : rush, ex = u.x + a.x * 9, ey = u.y + a.y * 9, ox = u.x, oy = u.y;
            cone(b, u, { x: ex, y: ey }, 9, 0.35, '#22d3ee');
            b.inCone(b.foes(u), u, ex, ey, 9, 0.35).forEach(e => { if (!b.hidden(e)) hit(b, u, e, 'magic', b.raw(u, 28, 0, 0.9), '펄스 방출', { path: true }); });
            b.slide(u, to.x, to.y); slash(b, ox, oy, u.x, u.y, 3, '#f472b6');
            if (go === 'rush') { ring(b, u.x, u.y, 4, '#a5f3fc'); b.inCircle(b.foes(u), u.x, u.y, 4).forEach(e => { if (!b.hidden(e)) hit(b, u, e, 'magic', b.raw(u, 20, 0, 0.3), '펄스 충격', { splash: true }); }); }
          } },
        { id: 'yu_b2', name: '펄스 파동', cost: 40, cd: 12, range: 11, sfx: 'aoe', tags: ['control', 'peel'], desc: '[본체] 자신 주변으로 펄스를 방출해 맞은 적을 밀어내고 피해를 줍니다. 범위 안의 아군(자신 포함)은 잠시 받는 피해가 줄어듭니다.',
          plan: (b, u, en) => { const f = en.filter(e => !e.struct && !b.hidden(e)); if (!f.length) return null; return f.some(e => b.dist(u, e) <= 11) || sit.pressed(b, u, f) ? { t: b.nearest(u, f) } : null; },
          cast(b, u) {
            ring(b, u.x, u.y, 9, '#22d3ee'); ring(b, u.x, u.y, 5, '#a5f3fc');
            b.inCircle(b.foes(u), u.x, u.y, 9).forEach(e => { if (b.hidden(e)) return; hit(b, u, e, 'magic', b.raw(u, 22, 0, 0.5), '펄스 파동', { splash: true }); b.knock(u, e, 4); });
            sit.mates(b, u).filter(a => b.dist(u, a) <= 9).forEach(a => b.buff(a, 'yu_pw', 2.5, { name: '펄스 파동', f: { dmgIn: 0.8 } }));
          } }
      ]
    },
    ult: { id: 'yu_ult', name: '펄스 버스터', cd: 20, range: 16, sfx: 'nuke', desc: '장갑 상태에서 펄스 에너지가 가득 찼을 때 쓸 수 있습니다. 전방 넓은 범위에 강한 펄스를 방출해 피해를 주고, 맞은 적의 이동속도와 공격속도를 낮춥니다. 사용하면 펄스 에너지가 0이 됩니다.',
      avail: (b, u) => u.form === 'armor' && (u.mem.ch || 0) >= 100,
      plan: (b, u, en) => {
        const f = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= 19); let best = null;
        f.forEach(e => { const s = b.inCone(f, u, e.x, e.y, 16, 0.87).reduce((q, x) => q + sit.val(x), 0); if (!best || s > best.s) best = { t: e, s }; });
        return best;
      },
      cast(b, u, pl) {
        const t = pl.t; u.mem.ch = 0; cone(b, u, t, 16, 0.87, '#22d3ee'); ring(b, u.x, u.y, 5, '#a5f3fc');
        b.inCone(b.foes(u), u, t.x, t.y, 16, 0.87).forEach(e => {
          if (b.hidden(e)) return; hit(b, u, e, 'magic', b.raw(u, 60, 0.9, 0.8), '펄스 버스터', { splash: true });
          b.cc(u, e, 'slow', 3, { amt: 0.35 }); b.buff(e, 'yu_jam', 3, { name: '펄스 교란', good: false, mul: { aspd: 0.75 }, src: u });
        });
      } }
  };

  /* ================= 57. 페리헬리온 ================= */
  const PH = { full: 1.2, mid: 0.8, rec: 0.6, ult: 1.6, bas: 0.6 };
  const phDm = c => 1 + 0.7 * c + (c >= 0.95 ? 0.1 : 0), phZm = c => 1 + 0.35 * c, phRm = c => 1 + 0.3 * c;
  const phWant = (b, u, en, tg, full) => {
    const foes = en.filter(e => !e.struct), th = sit.threat(b, u, foes), hp = u.hp / u.maxHp;
    let s = full * (1.0 - th * 0.35 - (1 - hp) * 0.55);
    if (tg) { const d = b.dir(u, tg), away = (tg.x - tg.px) * d.x + (tg.y - tg.py) * d.y; if (away > 0.25 * b.eff(tg, 'spd') / 20) s *= 0.45; }
    if (tg && tg.st.some(x => x.stun || x.root || x.knock || x.stagger || x.channel)) s = full;
    return Math.max(full * 0.2, Math.min(full, s));
  };
  const phApply = (b, u, c, sec) => b.buff(u, 'ph_chg', sec, { name: '성각집광', add: { pen: 0.28 * c, ls: 0.16 * c }, quiet: true });
  const phCast = (b, u, ch, full, fn) => {
    const c = Math.min(1, ch / full);
    u.mem.cs = b.t; u.mem.ce = b.t + b.sec(ch);
    lock(b, u, ch + 0.05); ring(b, u.x, u.y, 3 + c * 6, '#fde68a');
    if (c >= 0.95) u.mem.rad = b.t + b.sec(ch + 1.2);
    b.later(ch, bb => { u.mem.ce = 0; if (!u.alive || bb.gone(u) || bb.stunned(u)) return; phApply(bb, u, c, 1.2); fn(bb, c); });
  };
  const phWing = (b, u, sec) => { u.mem.rad = Math.max(u.mem.rad || 0, b.t + b.sec(sec)); };
  const phCone = (b, u, en, range, half) => {
    let best = null, bn = 0; const L = en.filter(x => !x.struct);
    for (const e of L) {
      if (b.hidden(e) || b.dist(u, e) > range) continue;
      const n = b.inCone(L, u, e.x, e.y, range, half).length;
      if (n > bn || (n === bn && best && e.hp < best.hp)) { best = e; bn = n; }
    }
    return best ? { t: best, n: bn } : null;
  };
  const phSeg = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1; let k = ((px - x1) * dx + (py - y1) * dy) / l2; k = Math.max(0, Math.min(1, k));
    return Math.hypot(px - (x1 + dx * k), py - (y1 + dy * k));
  };
  FD.perihelion = {
    id: 'perihelion', name: '페리헬리온', role: 'warrior', color: '#fbbf24', title: '광휘의 전사', form0: 'normal',
    concept: '"빛이 모일수록, 피할 곳은 사라진다."',
    stats: { hp: 1000, mp: 260, aspd: 0.75, spd: 8.6, atk: 62, ap: 46, def: 30, res: 34, ten: 0.08, pen: 0.1, ls: 0.04, range: 7, crit: 0.05, critDmg: 1.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.2, style: { ult: 'open' } },
    tac: { act: ['basic', 'rush'], fight: ['solo', 'coop'], pos: ['front'] },
    look: { res: 2, pal: { W: '#ffffff', w: '#fffbe3', Y: '#ffe58a', G: '#ffd166', o: '#f2a233', O: '#b9701a', a: '#f3e9d2', A: '#c9bb98', d: '#a8760c', y: '#f5c242', f: '#fff4b8', F: '#e8cf7a', p: '#fff0a8', k: '#5e3f14' },
      rows: [
        '...............WW.............GW',
        '..............yWWy............Ww',
        '............oyyWWyyo.........GWw',
        '...Ff.....pGYYYwwYYYGp.....fF.Ww',
        '...Ff.....oGYYwwwwYYGo.....fFGWw',
        '..pFf.....ayGGwwwwGGya.....fFWw.',
        '....Ff....ayWWGGGGWWya....fFGWw.',
        '....Ff....aAGGGooGGGAa....fF.Ww.',
        '....Fff....aGGGGGGGGa....ffFGWw.',
        '.p...Fff....aGGGGGGa....ffF.Ww..',
        '.....Fff.....yaGGay...yaayFGWw..',
        '.....FffyaaAyYGWWGYyAyaaAAy.Ww..',
        '......yaaaAaYWWWWWWYadaaAAydWw..',
        '....GoWaAaAYWWwWWwWWYdAaaAyWw...',
        'p...GoWAaaAYWWwWWwWWYAdAGoWWw...',
        '....GoWaAaYGWWwWWwWWGYayGoWWw...',
        '....GoWfAaYGWwWWWWwWGYaAGoWWw.p.',
        '....GoWfyAaGoWwWWwWoGaAyGoWw....',
        '....dydf.dyGoWwWWwWoGyd.GoWw....',
        '...aydAf.dyokWkWWkWkoyd.ayWw....',
        '..paydAfdyyaAAyddyAAayydayWw....',
        '...aydA.aAayoWwWWwWoyaAyywWwyy..',
        '...WwW..aaAyoWkWWkWoyAad.wWw.d..',
        '...WwW...GoWwWk..kWwWoG..wWw....',
        '...Wp....oGWwWk..kWwWGo...y...p.',
        '.........GoWwWG..GWwWoG...y.....',
        '........yaaAayo..oyaAaayp.d.....',
        '...p....yaaAAyG..GyAAaay........',
        '........daaAAyG..GyAAaad........',
        '........daAaAyo..oyAaAad........',
        '........dyaAAyo..oyAAayd..p.....',
        '.....p..dyaaAyo..oyAaayd........',
        '........yaaAAyo..oyAAaay........',
        '........GyaaAyG..GyAaayG........',
        '........oGyyyGo..oGyyyGo....p...',
        '.......pGGGyWWWWWWWWyGGGp.......'],
      weapon: '' },
    looks: { radiant: { res: 2, pal: { W: '#ffffff', w: '#fffbe3', Y: '#ffe58a', G: '#ffd166', o: '#f2a233', O: '#b9701a', a: '#f3e9d2', A: '#c9bb98', d: '#a8760c', y: '#f5c242', f: '#fff4b8', F: '#e8cf7a', p: '#fff0a8', k: '#5e3f14' },
      rows: [
        '.....FfFpf.....WW.....fpFfF...GW',
        '.....FFpfF.p..yWWy..p.FfpFF...Ww',
        '....FFpfFpp.WWWWWWWW.ppFfpFF.GWw',
        '..FfFpfFpppGYYYwwYYYGpppFfpFfFWw',
        '..FFpfFpfpoGYYwwwwYYGopfpFfpFFWw',
        '.FFpfFpfFpayGGwwwwGGyapFfpFfpWw.',
        '.FpfFpfFpfayWWGGGGWWyafpFfpFfWwG',
        'pFfFpfFpfFaAGGGooGGGAaFfpFfpFWw.',
        'FfFpfFpfFp.aGGGGGGGGa.pFfpFfpWwG',
        'FFpfFpfFpf..aGGGGGGa..fpFfpFWwFF',
        'FpfFpfFpfF...yaGGay...yaayfpWwGF',
        'FfFpfFpfyaaAyYYWWYYyAyaaAAyfWwfF',
        'FFpfFpyaaaAaYWWWWWWYadaaAAydWwGF',
        'FpfFGoWaAaAwWWwWWwWWwdAaaAyWwfpF',
        'FfFpGoWAaaAwWWwWWwWWwAdAGoWWwGfF',
        '.FpfGoWaAawYWWwWWwWWYwayGoWWwpF.',
        '.FfFGoWpAaYYWwWWWWwWYYaAGoWWwGF.',
        '.FFpGoWfyAaYGWwWWwWGYaAyGoWwpFF.',
        'p.FfdydFpdyYGWwWWwWGYydpGoWwGF..',
        '..FaydApfdyGkWkWWkWkGydfayWwFF.p',
        '..paydAfdyyaAAyddyAAayydayWwG...',
        '...aydAFaAayGWwWWwWGyaAyywWwyy..',
        '...WwWFpaaAyGWkWWkWGyAadpwWw.d..',
        '...WwWpfFYGWwWk..kWwWGYFfwWw....',
        '.p.Wp....GYWwWk..kWwWYG...y...p.',
        '.........YGWwWY..YWwWGY...y.....',
        '........yaaAayG..GyaAaayp.d.....',
        '...p....yaaAAyY..YyAAaay........',
        '........daaAAyY..YyAAaad......p.',
        '..p.....daAaAyG..GyAaAad........',
        '........dyaAAyG..GyAAayd..p.....',
        '.....p..dyaaAyG..GyAaayd........',
        '........yaaAAyG..GyAAaay........',
        '........YyaaAyY..YyAaayY........',
        '........GYyyyYG..GYyyyYG....p...',
        '.......pYYYyWWWWWWWWyYYYp.......'],
      weapon: '' } },
    passive: { name: '성각집광', desc: '기본 공격과 모든 스킬을 잠시 에너지를 모아 사용할 수 있습니다. 모을수록 피해량·범위·사거리·관통력(방어 무시)·생명력 흡수가 늘어납니다. 적이 가깝거나 체력이 낮으면 짧게, 안전하고 적이 묶여 있으면 길게 모읍니다. 최대로 모으면 몸에서 나오는 빛이 더 강렬해지고 날개가 펼쳐집니다.',
      init(b, u) { u.form = 'normal'; u.mem.bc = 0; u.mem.rad = 0; u.mem.ce = 0; },
      dmgMul(b, u, t, o) { if (o && o.basic) { const c = u.mem.bc || 0; return 1 + 0.7 * c + (c >= 0.95 ? 0.1 : 0); } return 1; },
      onBasic(b, u, t) {
        const c = u.mem.bc || 0; if (c < 0.25 || !t) return;
        const d = b.dir(u, t), L = 9 + 9 * c, e = b.clampPos(u.x + d.x * L, u.y + d.y * L);
        slash(b, u.x, u.y, e.x, e.y, 3 + c * 2, '#fff7c2');
        b.inLine(b.foes(u).filter(x => x !== t), u.x, u.y, e.x, e.y, 2.4 + 1.4 * c).forEach(x => hit(b, u, x, 'magic', b.raw(u, 6, 0.3, 0.4) * (0.6 + 0.8 * c), '성각집광', { path: true }));
      },
      tick(b, u) {
        if (b.gone(u)) return;
        const want = b.t < (u.mem.rad || 0) ? 'radiant' : 'normal'; if (u.form !== want) b.setForm(u, want);
        const ch = (u.mem.ce || 0) > b.t;
        u.gauge = ch ? { label: '집광', val: Math.min(1, (b.t - u.mem.cs) / Math.max(1, u.mem.ce - u.mem.cs)), max: 1, color: '#fde68a' } : { label: '성각집광', val: 0, max: 1, color: '#a16207' };
        if (ch || u.cd < 1 || b.stunned(u) || u.st.some(s => s.disarm || s.blind || s.channel)) return;
        const tg = u.target && u.target.alive && !u.target.struct ? u.target : null;
        if (!tg || b.hidden(tg) || b.dist(u, tg) > u.role.range) return;
        const t = phWant(b, u, b.foes(u), tg, PH.bas), c = Math.min(1, t / PH.bas);
        u.cd -= 1; u.mem.cs = b.t; u.mem.ce = b.t + b.sec(t); lock(b, u, t + 0.05); ring(b, u.x, u.y, 2 + c * 4, '#fde68a');
        if (c >= 0.95) phWing(b, u, t + 0.8);
        b.later(t, bb => {
          u.mem.ce = 0;
          if (!u.alive || bb.gone(u) || bb.stunned(u) || u.st.some(s => s.disarm || s.blind)) { u.cd += 1; return; }
          if (!tg.alive || bb.hidden(tg) || bb.dist(u, tg) > u.role.range + 3) { u.cd += 1; return; }
          phApply(bb, u, c, 0.5); u.mem.bc = c; u.fxAtk = bb.t; u.actT = bb.t; bb.attack(u, tg); u.mem.bc = 0;
        });
      } },
    skills: [
      { id: 'ph_s1', name: '잔광일섬', cost: 45, cd: 9, range: 12, sfx: 'aoe', desc: '에너지를 모은 뒤 전방을 왼쪽부터 크게 베어 피해를 주고, 잠시 후 베인 범위가 폭발해 한 번 더 피해를 줍니다. 잠시 동안 다시 시전할 수 있으며, 다시 시전하면 신광참(돌진하며 크게 베고 체력이 40% 이하인 적에게 치명 피해)이 됩니다.',
        plan: (b, u, en) => { const r = phCone(b, u, en, 12, 1.2); return r ? { t: r.t, ch: phWant(b, u, en, r.t, PH.full) } : null; },
        cast(b, u, pl) {
          const t = pl.t, tx = t.x, ty = t.y;
          phCast(b, u, pl.ch, PH.full, (bb, c) => {
            const aim = t.alive ? t : { x: tx, y: ty }, R = 12 * phRm(c), H = 1.2 + 0.2 * c, a = Math.atan2(aim.y - u.y, aim.x - u.x), dm = phDm(c);
            cone(bb, u, aim, R, H, '#fde68a');
            [1, 0.35, -0.35, -1].forEach((k, i) => bb.later(i * 0.05, b2 => { if (!u.alive) return; const an = a + k * H * 0.8; slash(b2, u.x, u.y, u.x + Math.cos(an) * R, u.y + Math.sin(an) * R, 3, '#fff7c2'); }));
            bb.inCone(bb.foes(u), u, aim.x, aim.y, R, H).forEach(e => hit(bb, u, e, 'phys', bb.raw(u, 26, 0.8) * dm, '잔광일섬', { splash: true }));
            bb.later(0.35, b2 => {
              if (!u.alive || b2.gone(u)) return;
              ring(b2, u.x + Math.cos(a) * R * 0.55, u.y + Math.sin(a) * R * 0.55, R * 0.6, '#fff7c2');
              b2.inCone(b2.foes(u), u, aim.x, aim.y, R, H).forEach(e => hit(b2, u, e, 'magic', b2.raw(u, 16, 0, 0.8) * dm, '잔광 폭발', { splash: true }));
            });
          });
          return { recast: 5 };
        },
        recast: { move: true,
          plan: (b, u, en) => { const r = weakFoe(20, 0)(b, u, en); return r ? { t: r.t, ch: phWant(b, u, en, r.t, PH.rec) } : null; },
          cast(b, u, pl) {
            const t = pl.t, tx = t.x, ty = t.y;
            phCast(b, u, pl.ch, PH.rec, (bb, c) => {
              const aim = t.alive ? t : { x: tx, y: ty }, ox = u.x, oy = u.y, e = dashTo(bb, u, aim, 16 * phRm(c), -3), dm = phDm(c);
              bb.slide(u, e.x, e.y); phWing(bb, u, 1.0); slash(bb, ox, oy, u.x, u.y, 6, '#fde68a'); ring(bb, u.x, u.y, 6 * phZm(c), '#fff7c2');
              bb.inLine(bb.foes(u), ox, oy, u.x, u.y, 4.2 * phZm(c)).forEach(x => {
                const low = x.hp <= x.maxHp * 0.4;
                hit(bb, u, x, 'phys', bb.raw(u, 32, 1.0) * dm * (low ? 1.9 : 1), '신광참', low ? { crit: true, path: true } : { path: true });
              });
            });
          } } },
      { id: 'ph_s2', name: '광자도약', tags: ['gapclose'], cost: 40, cd: 11, range: 24, move: true, sfx: 'dash', desc: '에너지를 모은 뒤 빛의 날개를 펼쳐 적 방향으로 돌진하며 지나간 곳의 적에게 피해를 주고, 준 피해에 비례해 체력을 회복합니다. 잠시 동안 다시 시전할 수 있으며, 다시 시전하면 광자절단(적과 구조물을 통과하는 짧은 돌진, 방어력과 보호막을 무시하는 피해)이 됩니다.',
        plan: (b, u, en) => { const r = weakFoe(24, 4)(b, u, en); return r ? { t: r.t, ch: phWant(b, u, en, r.t, PH.mid) } : null; },
        cast(b, u, pl) {
          const t = pl.t, tx = t.x, ty = t.y;
          phCast(b, u, pl.ch, PH.mid, (bb, c) => {
            const aim = t.alive ? t : { x: tx, y: ty }, ox = u.x, oy = u.y, e = dashTo(bb, u, aim, 18 * phRm(c), -4), dm = phDm(c);
            bb.slide(u, e.x, e.y); phWing(bb, u, 1.0); slash(bb, ox, oy, u.x, u.y, 7, '#fff7c2');
            let tot = 0;
            bb.inLine(bb.foes(u), ox, oy, u.x, u.y, 3.5 * phZm(c)).forEach(x => { const r = hit(bb, u, x, 'magic', bb.raw(u, 26, 0.3, 0.75) * dm, '광자도약', { path: true }); tot += (r && r.dealt) || 0; });
            if (tot > 0) bb.heal(u, u, tot * (0.45 + 0.25 * c), '광자도약');
          });
          return { recast: 4 };
        },
        recast: { move: true,
          plan: (b, u, en) => {
            const c = en.filter(e => !b.hidden(e) && b.dist(u, e) <= 14); if (!c.length) return null;
            const sc = e => (e.struct ? 0.2 : 1) + (e.st.some(s => s.shield > 0) ? 1.2 : 0) + (1 - e.hp / e.maxHp);
            const t = c.reduce((a, e) => (sc(e) > sc(a) ? e : a)); return { t, ch: phWant(b, u, en, t, PH.rec * 0.8) };
          },
          cast(b, u, pl) {
            const t = pl.t, tx = t.x, ty = t.y;
            phCast(b, u, pl.ch, PH.rec * 0.8, (bb, c) => {
              const aim = t.alive ? t : { x: tx, y: ty }, d = bb.dir(u, aim), L = Math.min(10 * phRm(c), bb.dist(u, aim) + 5), ox = u.x, oy = u.y, e = bb.clampPos(u.x + d.x * L, u.y + d.y * L), dm = phDm(c);
              bb.blink(u, e.x, e.y); phWing(bb, u, 0.8); slash(bb, ox, oy, u.x, u.y, 5, '#ffffff');
              bb.foes(u).filter(x => phSeg(x.x, x.y, ox, oy, u.x, u.y) <= 3.4 + 1.2).forEach(x => hit(bb, u, x, 'true', bb.raw(u, 20, 0.45, 0.35) * dm, '광자절단', { pierce: true, path: true }));
            });
          } } }
    ],
    ult: { id: 'ph_ult', name: '신광폭성', cd: 60, range: 22, sfx: 'nuke', desc: '갑주를 해제하고 에너지를 모아 빛을 해방해, 전방의 넓은 범위를 쓸어 피해를 주고 기절시킵니다. 모을수록 피해·범위·기절 시간이 늘어납니다.',
      plan: (b, u, en) => {
        const r = phCone(b, u, en, 22, 1.3); if (!r || (r.n < 2 && r.t.hp > r.t.maxHp * 0.5)) return null;
        return { t: r.t, ch: Math.max(0.6, phWant(b, u, en, r.t, PH.ult)) };
      },
      cast(b, u, pl) {
        const t = pl.t, tx = t.x, ty = t.y; phWing(b, u, pl.ch + 2.2);
        phCast(b, u, pl.ch, PH.ult, (bb, c) => {
          const aim = t.alive ? t : { x: tx, y: ty }, R = 22 * phRm(c), H = 1.3, a = Math.atan2(aim.y - u.y, aim.x - u.x), dm = phDm(c);
          ring(bb, u.x, u.y, 8 + 6 * c, '#fff7c2'); cone(bb, u, aim, R, H, '#fde68a');
          [1, 0.5, 0, -0.5, -1].forEach((k, i) => bb.later(i * 0.05, b2 => { if (!u.alive) return; const an = a + k * H * 0.85; slash(b2, u.x, u.y, u.x + Math.cos(an) * R, u.y + Math.sin(an) * R, 4, '#ffffff'); }));
          bb.inCone(bb.foes(u), u, aim.x, aim.y, R, H).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 60, 0.5, 1.25) * dm, '신광폭성', { splash: true }); if (e.alive) bb.cc(u, e, 'stun', 0.9 + 0.8 * c); });
        });
      } }
  };

  /* ================= 58. 오르도 ================= */
  /* 수치 조절: OR 안의 값만 고치면 됩니다. (스킬 안 b.raw(u, 기본, 공격력계수, 주문력계수) 도 동일) */
  const OR = { pen: 0.4, near: 18, nearMul: 0.5, stagR: 9, stagCd: 3.5, stagT: 0.35, markT: 2.2, bombR: 6, bombDur: 5, load: 4, ultT: 9, ultGap: 0.6, ultHp: 0.04, ultCap: 120 };
  const orMarked = (b, u, t) => ((u.mem.mk || {})[t.id] || 0) > b.t;
  const orMark = (b, u, t, sec) => { (u.mem.mk = u.mem.mk || {})[t.id] = b.t + b.sec(sec); };
  const orReveal = u => { u.st = u.st.filter(s => !s.stealth); };
  const orLoaded = (b, u) => b.has(u, 'or_load');
  /* 궁극기 중 '기본공격 → 은신' 반복: 쏘면 모습이 드러나고, ultGap 초 뒤 다시 은신 */
  const orFlicker = (b, u) => { orReveal(u); b.later(OR.ultGap, bb => { if (u.alive && bb.has(u, 'or_ult') && !isStealth(u)) goStealth(bb, u, 'or_hide', 3, true); }); };
  FD.ordo = {
    id: 'ordo', name: '오르도', role: 'hunter', color: '#60a5fa', title: '거대 석궁의 시골 퇴마사',
    concept: '\"이 숲의 경계는 내가 지켜. 넘어오면... 쏜다.\"',
    stats: { hp: 740, mp: 260, aspd: 0.8, spd: 8.4, atk: 61, ap: 26, def: 18, res: 18, ten: 0.04, pen: 0.10, ls: 0, range: 23, crit: 0.08, critDmg: 1.5 },
    basic: { type: 'phys', atk: 1.0, ap: 0, proj: 'xbow' }, ai: { backline: true, kite: 13, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['solo', 'coop'], pos: ['cover'], aim: ['weak', 'near'] },
    look: { res: 2, pal: { h: '#0f172a', H: '#27406b', s: '#f1d3b8', S: '#d4a98a', e: '#f1f5f9', k: '#020617', M: '#f1f5f9', m: '#b9c4d4', r: '#b91c1c', R: '#7f1d1d', Q: '#ef4444', y: '#e0b341', w: '#7c4a24', W: '#b07a45', n: '#334155', N: '#7b8aa3', g: '#7dd3fc', G: '#e0f7ff', p: '#e9dcc0', b: '#fca5a5' },
      rows: [
        '................................',
        '.......rhhhhhh..................',
        '......yyhhhhhhh.................',
        '....M.yHhhhhHhhh................',
        '....MhHhhhhhhhhhh...............',
        '...MrHhhhhHhhhhHh...............',
        '....hrhhhhssshHhhh..............',
        '....hhhhshhshhHhhh..............',
        '....hHhhskesekshhh..............',
        '....Hhhsskkskkshhh..............',
        '....hhhssbsSsbshh...............',
        '....hhhhSssSsShhh...............',
        '.....HhhhhsShhhh................',
        '....HhhhhrSSrhh.................',
        '....rMhhMMrrMMmm................',
        '...hhhh.MmrrmMmm................',
        '...HhMMMMmrrMMMMMMMm............',
        '...HhMMMMmMMMMMMMMMm............',
        '....hMMMMmMMMmmMMMMMm...........',
        '...hMMMMMmpppppMMMMMMm..........',
        '...HMMMMmppyyppMMMMMMMm.........',
        '..HMMMMMQRyyyrrRRMMMMMm.........',
        '..hMMMMMQRrrRrrRRMMMMMm.........',
        '..hMMMMMQRrrRrrRRMMMMMm.........',
        '...MMMMQRrrRrrRrrRrrrrr.........',
        '..HrrrrQRrrRrrRrrR..............',
        '..hh..QRrrRrrRrrRR..............',
        '.hh...QRrrRrrRrrRrR.............',
        '.Hh..QRrrRrrRrrRrrR.............',
        '.....QRrrRrrRrrRrrR.............',
        '....QRrrRrrRrrRrrRrR............',
        '....MmMmMmMmMmMmMmMm............',
        '.......MMMM.MMMM................',
        '.......MrrM.MrrM................',
        '......wwwwwwwwwww...............',
        '......ww..wwww.ww...............'],
      weapon: '7,11,W;8,11,W;9,11,W;10,11,W;11,11,M;12,11,M;7,12,W;8,12,M;9,12,M;10,12,W;11,12,e;12,12,s;7,13,W;8,13,M;9,13,M;10,13,s;11,13,s;12,13,s;7,14,w;8,14,r;9,14,r;10,14,s;11,14,s;12,14,s;7,15,w;8,15,W;9,15,r;10,15,S;11,15,S;12,15,s;7,16,w;8,16,w;9,16,w;10,16,w;11,16,w;12,16,w;8,10,W;9,10,W;10,10,W;6,11,N;6,12,N;6,13,N;6,14,N;6,15,N;6,16,N;6,10,n;6,17,n;7,17,n;13,12,n;14,12,n;15,12,n;16,12,G;17,12,n;18,12,G;19,12,n;20,12,G;21,12,n;22,12,e;23,12,n;24,12,N;13,13,y;14,13,W;15,13,M;16,13,M;17,13,N;18,13,N;19,13,s;20,13,s;21,13,N;22,13,N;23,13,n;24,13,N;13,14,W;14,14,W;15,14,y;16,14,M;17,14,r;18,14,s;19,14,s;20,14,s;21,14,n;22,14,n;23,14,y;24,14,N;13,15,w;14,15,w;15,15,N;16,15,M;17,15,r;18,15,s;19,15,s;20,15,s;21,15,w;22,15,e;23,15,n;24,15,N;13,11,M;14,11,M;15,11,W;16,11,W;17,11,W;18,11,W;19,11,W;20,11,W;21,11,W;22,11,W;23,11,e;24,11,N;25,11,y;26,11,N;27,11,N;28,11,N;11,10,e;12,10,e;13,10,e;14,10,e;26,10,N;29,11,G;28,10,g;29,10,g;28,12,g;29,12,g;29,9,g;13,16,N;13,17,N;14,17,N;15,17,N;15,16,N;14,16,k;4,11,N;4,12,N;4,13,N;4,14,N;5,12,N;5,13,N;4,15,N;4,16,r;4,17,r;4,18,r;4,19,R;5,19,r;23,8,y;24,8,e;25,8,N;23,9,n;24,9,e;25,9,n;23,10,e;24,10,N;25,10,n;25,12,n;25,13,n;25,14,y;25,15,n;23,16,e;24,16,N;25,16,n;23,17,e;24,17,N;25,17,y;23,18,n;24,18,e;25,18,n;23,19,y;24,19,e;25,19,N;26,7,N;25,7,e;27,6,N;26,6,e;27,5,g;26,5,e;28,4,N;27,4,e;28,3,g;27,3,e;28,2,e;27,2,N;29,1,g;28,1,e;29,0,e;28,0,N;26,20,N;25,20,e;27,21,N;26,21,e;27,22,g;26,22,e;28,23,N;27,23,e;28,24,g;27,24,e;28,25,e;27,25,N;29,26,g;28,26,e;29,27,e;28,27,N;29,-1,g;17,16,p;17,17,r;17,18,p;17,19,p;18,16,S;18,17,p;18,18,r;18,19,p;21,16,p;21,17,r;21,18,p;22,16,p;22,17,p;22,18,r;19,16,S;20,16,s' },
    passive: { name: '하마다이도', desc: '석궁을 한 발씩 장전해 쏩니다. 기본 공격은 석궁을 쏜 뒤 재장전(약 1.25초)이 필요하며 적의 방어를 40% 관통하고, 적이 가까울수록 피해가 최대 50% 늘어납니다. 가까운 거리(9 이내)에서 맞은 적은 잠깐 경직됩니다(같은 적에게는 3.5초에 한 번). 퇴마표식이 남은 적에게는 치명 피해(×1.5)를 줍니다.',
      dmgMul(b, u, t, o) {
        if (!o || !o.basic) return 1;
        const near = Math.max(0, Math.min(1, (OR.near - b.dist(u, t)) / OR.near));
        const a0 = b.eff(t, 'def') * (1 - Math.min(0.9, b.eff(u, 'pen'))), a1 = b.eff(t, 'def') * (1 - Math.max(OR.pen, b.eff(u, 'pen')));
        return (1 + OR.nearMul * near) * (orMarked(b, u, t) ? b.eff(u, 'critDmg') : 1) * (100 + a0) / (100 + a1);
      },
      onBasic(b, u, t, res) {
        if (b.has(u, 'or_ult')) orFlicker(b, u);
        if (!t || !t.alive || !res || res.dealt <= 0) return;
        if (b.has(u, 'or_ult')) b.deal(u, t, { type: 'phys', raw: Math.min(t.maxHp * OR.ultHp, OR.ultCap), via: '만마소멸', proj: 'none', noPassive: true });
        const m = u.mem; m.stg = m.stg || {};
        if (t.alive && b.dist(u, t) <= OR.stagR && (m.stg[t.id] || 0) <= b.t) { m.stg[t.id] = b.t + b.sec(OR.stagCd); b.cc(u, t, 'stagger', OR.stagT); }
      },
      onHurt(b, u, src, res) { if (res && res.dealt > 0) orReveal(u); },
      tick(b, u) {
        const hid = u.st.some(s => s.stealth), rl = Math.max(0, Math.min(1, u.cd));
        u.gauge = hid ? { label: '은신', val: 1, max: 1, color: '#94a3b8' } : { label: rl >= 1 ? '장전 완료' : '재장전', val: rl, max: 1, color: '#60a5fa' };
      } },
    skills: [
      { id: 'or_s1', name: '하마센', tags: ['escape', 'zone'], cost: 40, cd: 10, range: 26, move: true, sfx: 'aoe', desc: '지정 방향으로 순간이동한 뒤, 표적 위치에 퇴마탄을 던져 5초 동안 지속 피해를 줍니다. 범위 안의 적에게는 퇴마표식이 남고, 표식이 있는 적은 기본 공격에 치명 피해를 받습니다. 위협이 크면 멀리, 기회가 크면 사선이 좋은 곳으로 이동합니다.',
        plan: (b, u, en) => { const r = weakFoe(26, 0)(b, u, en); return r && !orMarked(b, u, r.t) ? r : null; },
        cast(b, u, pl) {
          const t = pl.t, foes = sit.foes(b, u), lean = sit.lean(b, u, foes, t), ox = u.x, oy = u.y;
          const p = sit.dash(b, u, foes, 14, 6, { safe: 1.2 - lean, opp: 0.4 + 0.4 * lean, coh: 0.3, rng: 0.8, rngD: 15 }, t) || (() => { const d = b.dir(u, t); return b.clampPos(u.x - d.x * 10, u.y - d.y * 10); })();
          b.blink(u, p.x, p.y); slash(b, ox, oy, u.x, u.y, 3, '#7dd3fc'); ring(b, u.x, u.y, 4, '#60a5fa');
          const tx = t.alive ? t.x : ox, ty = t.alive ? t.y : oy, d = b.dir(u, { x: tx, y: ty }), L = Math.min(b.dist(u, { x: tx, y: ty }), 26), c = b.clampPos(u.x + d.x * L, u.y + d.y * L);
          slash(b, u.x, u.y - 3, c.x, c.y, 2, '#ef4444'); ring(b, c.x, c.y, OR.bombR, '#ef4444');
          b.zone({ x: c.x, y: c.y, r: OR.bombR, dur: OR.bombDur, owner: u, kind: 'fog', color: '#ef4444', every: 0.5,
            onTick(z, bb) { bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => { if (bb.hidden(e)) return; hit(bb, u, e, 'magic', bb.raw(u, 6, 0.1, 0.18), '퇴마탄', { splash: true }); orMark(bb, u, e, OR.markT); }); } });
        } },
      { id: 'or_s2', name: '무온호', tags: ['gapclose', 'escape'], cost: 35, cd: 9, range: 28, move: true, sfx: 'dash', desc: '지정 방향으로 순식간에 이동해 석궁을 즉시 장전합니다(재장전 생략). 4초 안에 다시 시전하면(안 해도 됩니다) 표적 쪽으로 돌진해 관통 사격을 합니다. 표식이 있는 적에게는 치명 피해, 가까우면 경직. 위협이 크면 후퇴에, 기회가 열리면 위치 선점에 씁니다.',
        plan: (b, u, en) => {
          const r = weakFoe(28, 0)(b, u, en); if (!r) return null;
          const d = b.dist(u, r.t), foes = sit.foes(b, u);
          return d < 9 || d > u.role.range + 2 || sit.threat(b, u, foes) > 0.5 ? r : null;
        },
        cast(b, u, pl) {
          const t = pl.t, foes = sit.foes(b, u), lean = sit.lean(b, u, foes, t), ox = u.x, oy = u.y;
          const p = sit.dash(b, u, foes, 14, 6, { safe: 1.1 - lean, opp: 0.3 + 0.5 * lean, coh: 0.3, rng: 0.8, rngD: 14 }, t) || b.clampPos(u.x, u.y);
          b.slide(u, p.x, p.y); slash(b, ox, oy, u.x, u.y, 3, '#60a5fa');
          b.buff(u, 'or_load', OR.load, { name: '장전', quiet: false }); ring(b, u.x, u.y, 3, '#7dd3fc');
          u.cd = Math.max(u.cd, 1);
          return { recast: OR.load };
        },
        recast: { move: true,
          plan: (b, u, en) => {
            const r = weakFoe(30, 0)(b, u, en); if (!r) return null;
            const t = r.t, foes = sit.foes(b, u);
            if (sit.threat(b, u, foes) > 0.9 && u.hp < u.maxHp * 0.4) return null;                     // 위험하면 보류(템포 조절)
            return orMarked(b, u, t) || t.hp < t.maxHp * 0.45 || sit.lean(b, u, foes, t) > -0.1 ? r : null;
          },
          cast(b, u, pl) {
            const t = pl.t, ox = u.x, oy = u.y, e = dashTo(b, u, t, 14, 10);
            b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#7dd3fc');
            const aim = t.alive ? t : { x: ox, y: oy }, q = lineEnd(b, u, aim, 32);
            slash(b, u.x, u.y, q.x, q.y, 4, '#e2e8f0');
            b.inLine(b.foes(u), u.x, u.y, q.x, q.y, 3).forEach(x => {
              const mk = orMarked(b, u, x);
              hit(b, u, x, 'phys', b.raw(u, 40, 1.0) * (mk ? b.eff(u, 'critDmg') : 1), '무온호 사격', { path: true, crit: mk });
              if (x.alive && b.dist(u, x) <= 12) b.cc(u, x, 'stagger', 0.5);
            });
            u.st = u.st.filter(s => s.key !== 'or_load');
          } }
      }
    ],
    ult: { id: 'or_ult', name: '만마소멸', tags: ['amp'], cd: 50, range: 26, sfx: 'buff', desc: '궁극기 동안(9초) 공격력·이동속도가 오릅니다. 기본 공격을 쏘면 모습이 드러났다가 잠시 뒤 다시 은신하며, 이를 반복해 적을 혼란시킵니다. 이 동안 기본 공격은 대상 최대 체력에 비례한 추가 피해를 줍니다(은신 중 피격 시 해제). 체력 높은 적을 깎거나 은신과 이속으로 재배치하는 데 씁니다.',
      plan: (b, u, en) => {
        const foes = sit.foes(b, u), near = foes.filter(e => b.dist(u, e) <= 26); if (!near.length) return null;
        const big = near.some(e => e.maxHp >= 800 && b.dist(u, e) <= u.role.range + 2), danger = sit.threat(b, u, foes) > 0.9 || u.hp < u.maxHp * 0.4;
        return big || danger ? { t: near[0] } : null;
      },
      cast(b, u) {
        ring(b, u.x, u.y, 7, '#60a5fa'); slash(b, u.x, u.y - 8, u.x, u.y, 4, '#7dd3fc');
        b.buff(u, 'or_ult', OR.ultT, { name: '만마소멸', mul: { atk: 1.35, spd: 1.3 } });
        b.later(OR.ultT, bb => { if (u.alive) orReveal(u); });
      } }
  };

    /* ================= 59. 니히르 ================= */
  /* 스킬 수치(피해·충전·사거리·재시전 유예)는 키트 데이터이고, 언제·누구에게·어디로의 판단은 전부 상황 점수입니다.
     - 어떤 태세로 갈지(이탈/침투)는 기존 AI 가 정한 의도(u.mind.it: survive/peel/engage/trade)를 따르고, 의도가 없으면 상황 점수(sit.lean)로 정합니다.
     - 위치·표적을 고르는 정확도는 선수 능력치가 정합니다: u.sq.pick(조준) · esc(위치선정) · ult(궁극기). 값이 낮을수록 점수에 오판이 섞입니다.
     - 스킬을 '지금' 쓸지는 엔진(battle.js worth/intentVerdict)이 정합니다. 캐릭터 코드는 그 판단을 우회하지 않습니다.
     - 교란 판단: 위협(주변 압박·최근 피해 속도)·퇴로(점멸/엣지커터 초기화)·재진입 각도를 한 번 읽어 세 스킬이 함께 씁니다. 정해진 순서 없이 파고들기/빠지기/돌아 들어오기가 상황에서 나옵니다. */
  const NH = { exec: 0.45, cutT: 2.5, ecMax: 3, ecT: 7, ecLen: 12, ecR: 14, silT: 0.5, blinkR: 30, spdUp: 1.2, ultR: 30, ultRad: 7, ultHold: 5, ultCd: 48 };
  const nhEc = u => (u.mem.ec === undefined ? NH.ecMax : u.mem.ec);
  const nhReveal = u => { u.st = u.st.filter(s => s.key !== 'nh_stealth'); };
  const nq = (u, k) => (u.sq ? u.sq[k] : 0.5);                                  // 선수의 판단 품질 0~1
  const nz = (u, k) => (Math.random() * 2 - 1) * (1 - nq(u, k));                // 품질이 낮을수록 커지는 오판(점수 폭에 곱해 씀)
  const nIntent = (b, u) => { const s = u.mind && u.mind.it; return s && b.t - s.at <= b.sec(CONFIG.mind.intent.fresh) ? s.v : null; };
  const nearest = (b, u, L) => L.reduce((a, e) => (b.dist(u, e) < b.dist(u, a) ? e : a));
  const nhRing = (x, y, radii, n) => { const o = []; radii.forEach(r => { for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; o.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }); } }); return o; };

  /* ---------- 교란 판단: 한 번 읽은 전장 상황을 세 스킬이 같이 씁니다 ----------
     니히르의 역할은 '파고들어 베고, 빠지고, 다른 각도에서 다시 나타나는' 교란입니다. 정해진 순서(점멸→엣지커터→점멸)는 없고, 아래 세 가지 읽기 값이 매 순간 서로를 바꿉니다.
       · 위협: 주변 적의 사거리 압박 + 최근 2.5초에 깎인 체력 비율(빠르게 깎일수록 물러남) + 내 체력
       · 퇴로: 점멸이 준비됐으면 최대, 점멸이 쿨타임이어도 엣지커터를 적에게 맞혀 초기화할 수 있으면 중간, 둘 다 없으면 없음(퇴로가 없으면 더 조심)
       · 재진입: 직전 착지점과 다른 각도를 선호해 같은 자리로 반복해서 오지 않음 */
  const nhReady = e => Object.keys(e.cds || {}).filter(k => (e.cds[k] || 0) <= 0).length + (e.ultCd <= 0 ? 1 : 0);      // 적이 바로 쓸 수 있는 스킬 수 → 침묵으로 끊을 가치
  const nhIso = (b, e, foes) => 1 / (1 + foes.filter(x => x !== e && b.dist(x, e) <= 10).length);                          // 외톨이일수록 1에 가까움(혼자 떨어진 적을 노림)
  const nhEsc = (b, u) => (!(u.cds.nh_s2 > 0) ? 1 : nhEc(u) > 0 ? 0.6 : 0);                                              // 퇴로 확보 정도
  const nhRead = (b, u) => {
    const m = u.mem; if (m.rd && m.rd.t === b.t) return m.rd;
    const foes = sit.foes(b, u).filter(e => !b.hidden(e));
    return (m.rd = { t: b.t, foes, loss: b.recentDps(u, 2.5) * 2.5 / u.maxHp, esc: nhEsc(b, u), th: sit.threat(b, u, foes) });
  };
  const nhNote = (b, u) => { u.mem.last = { x: u.x, y: u.y, t: b.t }; };                                                   // 착지점 기록(다음에 다른 각도로 오기 위해)

  /* 후퇴(−1) … 돌입(+1): 위험·기회(sit.lean)에 '최근 피해 속도'·'퇴로'·'남은 충전'을 반영 — 판단 품질(key)만큼 오판 */
  const nhLean = (b, u, foes, tg, key) => {
    const R = nhRead(b, u), base = sit.lean(b, u, foes, tg), cap = nhEc(u) / NH.ecMax;
    return Math.max(-1, Math.min(1, base - R.loss * 2 - (1 - cap) * (1 + base) / 2 + (R.esc - 0.5) * 0.4 + nz(u, key)));
  };
  /* 태세: 기존 AI 의도가 있으면 그것을 따르고(survive=이탈, 그 외=침투), 없으면 상황 점수로 정합니다. 이탈은 실제 위협이 있을 때만. */
  const nhMode = (b, u, foes, tg, key) => {
    const it = nIntent(b, u), th = sit.threat(b, u, foes), lean = nhLean(b, u, foes, tg, key);
    const mode = it === 'survive' ? (th > 0 ? 'flee' : null) : it ? (tg ? 'strike' : null) : (lean < 0 && th > 0 ? 'flee' : tg ? 'strike' : null);
    return mode ? { mode, lean } : null;
  };
  /* 표적 가치: 체력 낮음·후열(sit.val) + 침묵으로 끊을 스킬 수 + 외톨이 + 현재 표적 유지 − 거리 */
  const nhTv = (b, u, e, all, range) => sit.val(e) + 0.35 * Math.min(2, nhReady(e)) / 2 + 0.4 * nhIso(b, e, all) + (e === u.target ? 0.2 : 0) - b.dist(u, e) / range;
  const nhPick = (b, u, en, range, min) => {
    const c = en.filter(e => { const d = b.dist(u, e); return d <= range && d >= (min || 0) && !b.hidden(e); }), pool = c.filter(e => !e.struct), L = pool.length ? pool : c; if (!L.length) return null;
    const all = en.filter(e => !e.struct && !b.hidden(e));
    const R = L.map(e => ({ e, s: nhTv(b, u, e, all, range) })), sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += nz(u, 'pick') * sp; });
    return { t: R.reduce((a, r) => (r.s > a.s ? r : a)).e };
  };
  /* 후보 지점 점수: 안전(적 사거리에서 멀수록) · 기회(가치 높은 적에 가까울수록) · 아군 근접(아군이 압박받을수록 비중↑) · 재진입(직전 착지점과 다를수록).
     각 항목을 후보끼리 0~1 로 정규화하고, 가중치는 lean 에서 연속적으로 나옵니다. 위치선정 품질(esc)이 낮으면 점수가 흔들립니다. */
  const nhSpots = (b, u, foes, cands, lean) => {
    const ms = sit.mates(b, u).filter(a => a !== u), cen = ms.length ? { x: ms.reduce((s, a) => s + a.x, 0) / ms.length, y: ms.reduce((s, a) => s + a.y, 0) / ms.length } : null;
    const wc = ms.length ? sit.pressed(b, u, foes) / ms.length : 0, rg = u.role.range || 6, ls = u.mem.last, rec = ls ? Math.max(0, 1 - (b.t - ls.t) / b.sec(8)) : 0;
    const R = cands.filter(p => sit.open(b, p.x, p.y)).map(p => ({
      p,
      safe: foes.length ? Math.min(...foes.map(e => Math.hypot(e.x - p.x, e.y - p.y) - ((e.role && e.role.range) || 6))) : 0,
      opp: foes.length ? Math.max(...foes.map(e => sit.val(e) / (1 + Math.hypot(e.x - p.x, e.y - p.y) / rg))) : 0,
      coh: cen ? -Math.hypot(cen.x - p.x, cen.y - p.y) : 0,
      nov: ls ? Math.min(1, Math.hypot(ls.x - p.x, ls.y - p.y) / (rg * 3)) * rec + (1 - rec) * 0.5 : 0.5
    }));
    if (!R.length) return null;
    const nrm = k => { const v = R.map(r => r[k]), lo = Math.min(...v), hi = Math.max(...v); return r => (hi > lo ? (r[k] - lo) / (hi - lo) : 0.5); };
    const fs = nrm('safe'), fo = nrm('opp'), fc = nrm('coh'), fn = nrm('nov');
    R.forEach(r => { r.s = (1 - lean) / 2 * fs(r) + (1 + lean) / 2 * fo(r) + wc * fc(r) + 0.2 * fn(r); });
    const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += nz(u, 'esc') * sp; });
    return R.reduce((a, r) => (r.s > a.s ? r : a)).p;
  };
  /* 점멸 도착지: 이탈이면 사방의 안전한 곳 / 침투면 표적 주변(다른 적에게 가장 덜 노출되는 곳, 대개 등 뒤) */
  const nhBlinkSpot = (b, u, foes, t, mode, lean) => {
    const L = NH.blinkR, rg = u.role.range || 6;
    const cands = mode === 'flee' ? nhRing(u.x, u.y, [0.4, 0.7, 1].map(f => f * L), 16) : nhRing(t.x, t.y, [rg * 0.5], 8).filter(p => Math.hypot(p.x - u.x, p.y - u.y) <= L);
    let p = nhSpots(b, u, foes, cands, lean);
    if (!p && mode === 'flee') { const d = b.dir(u, t); p = b.clampPos(u.x - d.x * L * 0.5, u.y - d.y * L * 0.5); }
    return p;
  };
  /* 스텔스 지속: 가장 가까운 적이 따라잡기까지 걸리는 시간(이탈) / 내가 표적에 닿기까지 걸리는 시간(침투) — 상황에서 계산 */
  const nhHide = (b, u, mode, foes, t) => {
    let dur = 0;
    if (mode === 'flee' && foes.length) { const e = nearest(b, u, foes); dur = Math.max(0, b.dist(u, e) - ((e.role && e.role.range) || 6)) / Math.max(0.1, b.eff(e, 'spd') * b.sec(1)); }
    else if (mode === 'strike' && t) dur = b.dist(u, t) / Math.max(0.1, b.eff(u, 'spd') * b.sec(1));
    if (dur < 0.1) return;
    b.buff(u, 'nh_stealth', dur, { name: '은신', f: { stealth: true }, quiet: true });
    b.buff(u, 'nh_run', dur, { name: mode === 'flee' ? '이탈' : '침투', mul: { spd: NH.spdUp }, quiet: true });
  };

  FD.nihir = {
    id: 'nihir', name: '니히르', role: 'assassin', color: '#22d3ee', title: '외계침공군단 제2함대의 암살용병',
    concept: '\"소리는 필요 없다. 결과만 남으면 된다.\"',
    stats: { hp: 700, mp: 240, aspd: 1.05, spd: 10.2, atk: 66, ap: 0, def: 15, res: 15, ten: 0, pen: 0.3, ls: 0, range: 6, crit: 0.1, critDmg: 1.5 },
    basic: meleeBasic, ai: { threat: 0.85, style: { ult: 'finish' } },
    tac: { act: ['rush', 'retreat'], fight: ['solo'], aim: ['back', 'weak'] },
    look: { res: 2, pal: { h: '#94a3b8', H: '#cbd5e1', j: '#64748b', s: '#e8edf5', S: '#b7c3d6', v: '#0369a1', V: '#22b8ec', W: '#e0f7ff', k: '#0a0e18', a: '#1c2333', A: '#2f3a52', d: '#4b5870', c: '#22d3ee', C: '#c8fbff', m: '#8b9ab2', M: '#dfe8f5', g: '#38d6ee' },
      rows: [
        '.............hHHHHh.............',
        '...........hHHHHHHHHh...........',
        '..........jHHHHHHHHHHj..........',
        '.........jHhHhHHHHhHhHj.........',
        '.........jHHhHhHHhHhHHj.........',
        '.........jhHhHhhhhHhHhj.........',
        '..........hhhhhHHhhhhh..........',
        '.........jhvvvvvvvvvvhj.........',
        '.........jjvWWVCCVWWvjj.........',
        '..........jsvvvvvvvvsj..........',
        '............SssssssS............',
        '.............SkkkkS.............',
        '.............SSSSSS.............',
        '............aacCCcaa............',
        '........dddaaaaccaaaaddd........',
        '.......kdccaaaCddCaaaccdk.......',
        '.......dkaAAaaaccaaaAAakd.......',
        '........caAAacaddacaAAac........',
        '........caAAacaccacaAAac........',
        '........kaAAcaaddaacAAak........',
        '........dddAacaccacaAddd........',
        '.......kcCcAaaaddaaaAcCck.......',
        '.......kmMm.aaaaaaaa.mMmk.......',
        '......dkmcm.cAcCCcAc.mcmkd......',
        '.c....dkssdddddccdddddsskd....c.',
        '.....gCg..dAcaaaaaacAd..gCg.....',
        '....gCg....AcaA..AacA....gCg....',
        '..c.gCg....caaA..Aaac....gCg.c..',
        '....gCg....dddA..Addd....gCg....',
        '...gCg.....caAA..AAac.....gCg...',
        '...gCg.....AcAA..AAcA.....gCg...',
        '...gCgc...AdAdk..kdAdA...cgCg...',
        '..gCg....kcckkA..Akkcck....gCg..',
        '...Cg....kkkkkk..kkkkkk....gC...'],
      weapon: '' },
    passive: { name: '차원절단', desc: '니히르의 공격을 받은 적은 잠시 동안 체력을 회복할 수 없습니다. 체력이 절반 아래인 적에게는 체력이 낮을수록 피해가 늘어납니다. 공격하거나 공격받으면 은신이 풀립니다. 언제 파고들고 언제 빠질지는 전장 상황(위협·아군 교전·표적 체력·남은 충전)과 선수의 판단력으로 정해집니다.',
      init(b, u) { u.mem.ec = NH.ecMax; u.mem.nr = 0; u.mem.ph = null; },
      dmgMul(b, u, t) { if (t.struct) return 1; const r = t.hp / t.maxHp; return r < 0.5 ? 1 + NH.exec * (0.5 - r) / 0.5 : 1; },
      onDealt(b, u, t, res, o) {
        if (t && t.alive && !t.struct) b.buff(t, 'nh_cut', NH.cutT, { name: '차원 절단', good: false, src: u, f: { healMul: 0 } });
        if (!(o && o.ph)) nhReveal(u);                            // 분신의 피해(ph)로는 은신이 풀리지 않음
      },
      onHurt(b, u, src, res) { if (res && res.dealt > 0) nhReveal(u); },
      tick(b, u) {
        const m = u.mem; if (m.ec === undefined) { m.ec = NH.ecMax; m.nr = 0; }
        if (m.ec < NH.ecMax) { if (!m.nr) m.nr = b.t + b.sec(NH.ecT); if (b.t >= m.nr) { m.ec++; m.nr = m.ec < NH.ecMax ? b.t + b.sec(NH.ecT) : 0; } } else m.nr = 0;
        u.gauge = { label: u.st.some(s => s.stealth) ? '은신 · 엣지커터 ' + m.ec : '엣지커터 ' + m.ec + '/' + NH.ecMax, val: Math.min(NH.ecMax, m.ec + (m.nr ? 1 - (m.nr - b.t) / b.sec(NH.ecT) : 0)), max: NH.ecMax, color: '#22d3ee' };
      } },
    skills: [
      { id: 'nh_s1', name: '엣지커터', tags: ['gapclose'], cost: 18, cd: 0.8, range: NH.ecR, sfx: 'dash',
        avail: (b, u) => nhEc(u) > 0,
        desc: '전방으로 짧게 돌진해 경로의 적을 베어 피해를 주고 아주 잠깐 침묵시킵니다. 최대 3번까지 충전되며 연속으로 쓸 수 있습니다. 적에게 적중하면 점멸의 재사용 대기시간이 초기화됩니다. 표적뿐 아니라 착지점도 고릅니다: 표적 앞에서 멈출지, 관통해서 등 뒤로 빠질지는 착지점의 노출·재진입 각도로 정하고, 점멸이 쿨타임이면 점멸을 초기화해 빠지기 위한 수단으로도 씁니다.',
        plan: (b, u, en) => {
          const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
          const tg0 = nhPick(b, u, en, NH.ecR, 0); if (!tg0) return null;
          const M = nhMode(b, u, foes, tg0.t, 'pick'); if (!M) return null;
          const blinkUp = !(u.cds.nh_s2 > 0), reset = blinkUp ? 0 : (M.lean < 0 ? 1 : 0.4);                          // 점멸이 쿨타임이면 맞혀서 초기화할 가치
          if (M.mode === 'flee' && (blinkUp || !reset)) return null;                                                    // 이탈은 점멸이 맡고, 점멸이 없을 때만 '맞혀서 초기화 후 빠지기'로 씀
          const w = (1 - M.lean) / 2, all = foes.filter(e => !e.struct), C = [];
          foes.filter(e => !e.struct && b.dist(u, e) <= NH.ecR).forEach(e => {
            [1.6, -3].forEach(gap => {                                                                                  // 앞에서 멈춤 / 관통해서 등 뒤로
              const p = dashTo(b, u, e, NH.ecLen, gap); if (!sit.open(b, p.x, p.y)) return;
              const ls = u.mem.last, nov = ls ? Math.min(1, Math.hypot(ls.x - p.x, ls.y - p.y) / 12) : 0.5;
              C.push({ e, p, gap, s: (0.3 + (1 + M.lean) / 2) * nhTv(b, u, e, all, NH.ecR) + reset - w * 0.8 * sit.threat(b, p, foes) + 0.15 * nov });
            });
          });
          if (!C.length) return null;
          const sp = Math.max(...C.map(c => c.s)) - Math.min(...C.map(c => c.s)); C.forEach(c => { c.s += nz(u, 'pick') * sp; });
          const best = C.reduce((a, c) => (c.s > a.s ? c : a)); return { t: best.e, x: best.p.x, y: best.p.y, gap: best.gap, mode: M.mode };
        },
        cast(b, u, pl) {
          const t = pl.t, ox = u.x, oy = u.y, e = pl.x !== undefined && sit.open(b, pl.x, pl.y) ? { x: pl.x, y: pl.y } : dashTo(b, u, t, NH.ecLen, 1.6);
          b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#22d3ee'); slash(b, ox, oy + 1.2, u.x, u.y + 1.2, 2, '#e0fbff'); nhNote(b, u);
          u.mem.ec = Math.max(0, nhEc(u) - 1); if (!u.mem.nr) u.mem.nr = b.t + b.sec(NH.ecT);
          const list = b.inLine(b.foes(u), ox, oy, u.x, u.y, 3.2); if (t.alive && !list.includes(t) && b.dist(u, t) <= 4) list.push(t);
          let n = 0;
          list.forEach(x => {
            if (!x.alive || b.hidden(x)) return;
            hit(b, u, x, 'phys', b.raw(u, 30, 1.05), '엣지커터', { path: true });
            if (!x.struct) { n++; if (x.alive) b.cc(u, x, 'silence', NH.silT); }
          });
          if (n && u.cds.nh_s2 > 0) { u.cds.nh_s2 = 0; ring(b, u.x, u.y, 3, '#a5f3fc'); }
        } },
      { id: 'nh_s2', name: '점멸', tags: ['escape', 'gapclose'], cost: 30, cd: 12, range: NH.blinkR, move: true, sfx: 'dash',
        desc: '지정 위치로 순간이동하고 잠시 은신합니다. 위험하다고 판단하면 적의 사거리에서 가장 안전한 곳으로 빠지고, 기회라고 판단하면 표적 주변에서 다른 적에게 가장 덜 노출되는 곳(대개 등 뒤)으로 파고듭니다. 표적이 엣지커터 범위 안이어도, 곧장 돌진하는 길이 다른 적에게 더 노출되면 점멸로 돌아 들어갑니다. 엣지커터가 적에게 적중하면 재사용 대기시간이 초기화됩니다.',
        plan: (b, u, en) => {
          const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
          const tg = nhPick(b, u, en, NH.blinkR, 0), M = nhMode(b, u, foes, tg ? tg.t : nearest(b, u, foes), 'esc'); if (!M) return null;
          if (M.mode === 'flee') return { t: nearest(b, u, foes), mode: 'flee', lean: M.lean };
          if (!tg || nhEc(u) < 1) return null;                                                                          // 침투: 파고든 뒤 벨 충전이 있을 때만
          if (b.dist(u, tg.t) > NH.ecR) return { t: tg.t, mode: 'strike', lean: M.lean };                                // 엣지커터로 닿지 않는 표적
          const direct = sit.threat(b, dashTo(b, u, tg.t, NH.ecLen, 1.6), foes), p = nhBlinkSpot(b, u, foes, tg.t, 'strike', M.lean);
          return p && sit.threat(b, p, foes) * (1 + nz(u, 'esc')) < direct ? { t: tg.t, mode: 'strike', lean: M.lean, p } : null;      // 돌아 들어가는 쪽이 덜 노출될 때만
        },
        cast(b, u, pl) {
          const t = pl.t, foes = sit.foes(b, u).filter(e => !b.hidden(e)), ox = u.x, oy = u.y;
          const p = pl.p && sit.open(b, pl.p.x, pl.p.y) ? pl.p : nhBlinkSpot(b, u, foes, t, pl.mode, pl.lean); if (!p) return;
          b.blink(u, p.x, p.y); slash(b, ox, oy, u.x, u.y, 3, '#22d3ee'); ring(b, ox, oy, 3, '#0e7490'); ring(b, u.x, u.y, 4, '#22d3ee'); nhNote(b, u);
          nhHide(b, u, pl.mode, foes, t);
          if (pl.mode === 'strike') u.cds.nh_s1 = 0;                               // 파고든 직후 바로 벨 수 있게
        } }
    ],
    ult: { id: 'nh_ult', name: '소리없는 죽음', tags: ['escape', 'gapclose'], cd: NH.ultCd, range: NH.ultR, sfx: 'pierce',
      desc: '자신 주변의 지정 위치로 분신 영혼을 보내 주변의 적을 세 번 벱니다. 잠시 안에 다시 시전하면 그 위치로 순간이동해 주변에 큰 피해와 침묵을 줍니다. 본체는 분신이 베는 동안 은신합니다. 위험하다고 판단하면 안전한 곳에 분신을 보내 탈출 수단으로, 기회라고 판단하면 가치 높은 적이 모인 곳에 보내 암살 수단으로 씁니다. 재시전은 그 위치가 지금 자리보다 이득인지(분신 주변 적의 가치·침묵으로 끊을 스킬·두 지점의 위협)를 다시 판단해서 합니다.',
      plan: (b, u, en) => {
        const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
        const near = nearest(b, u, foes), M = nhMode(b, u, foes, near, 'ult'); if (!M) return null;
        if (M.mode === 'flee') { const p = nhSpots(b, u, foes, nhRing(u.x, u.y, [0.4, 0.7, 1].map(f => f * NH.ultR), 16), M.lean); return p ? { t: near, mode: 'feint', x: p.x, y: p.y } : null; }
        const sp = sit.spot(b, u, foes, NH.ultR, NH.ultRad, 0, false); return sp ? { t: sp.t, mode: 'strike', x: sp.x, y: sp.y } : null;
      },
      cast(b, u, pl) {
        const x = pl.x, y = pl.y, R = NH.ultRad, ox = u.x, oy = u.y, foes = sit.foes(b, u).filter(e => !b.hidden(e));
        u.mem.ph = { x, y, mode: pl.mode };
        ring(b, ox, oy, 3, '#0e7490'); slash(b, ox, oy, x, y, 2, '#67e8f9'); ring(b, x, y, R, '#22d3ee');
        if (pl.mode === 'feint') nhHide(b, u, 'flee', foes, null); else b.buff(u, 'nh_stealth', 0.75, { name: '은신', f: { stealth: true }, quiet: true });
        [0.25, 0.5, 0.75].forEach((dl, i) => b.later(dl, bb => {
          if (!u.alive) return;
          const an = i * Math.PI / 3;
          slash(bb, x - Math.cos(an) * R, y - Math.sin(an) * R, x + Math.cos(an) * R, y + Math.sin(an) * R, 4, i === 1 ? '#e0fbff' : '#22d3ee');
          bb.inCircle(bb.foes(u), x, y, R).forEach(e => { if (!bb.hidden(e)) hit(bb, u, e, 'phys', bb.raw(u, 22, 0.55), '소리없는 죽음', { splash: true, ph: true }); });
        }));
        return { recast: NH.ultHold };
      },
      /* 재시전: 분신 위치로 가는 것이 지금 자리에 있는 것보다 이득인지 비교합니다.
         위험(그 지점·현재 지점의 위협 × 내 체력 부담)과 이득(분신 주변 적의 가치 + 침묵으로 끊을 스킬)을 판단 품질(ult)만큼 오차를 두고 견줍니다. */
      recast: { move: true,
        plan: (b, u, en) => {
          const m = u.mem.ph; if (!m) return null;
          const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
          const g = { x: m.x, y: m.y }, R = nhRead(b, u), w = (1 + (1 - u.hp / u.maxHp) + R.loss) * (1 + nz(u, 'ult'));
          const there = sit.threat(b, g, foes) * w, here = sit.threat(b, u, foes) * w;
          if (m.mode === 'feint') return there < here ? { t: nearest(b, u, foes) } : null;
          const c = foes.filter(e => Math.hypot(e.x - g.x, e.y - g.y) <= NH.ultRad); if (!c.length) return null;
          const gain = c.reduce((s, e) => s + sit.val(e) + 0.35 * Math.min(2, nhReady(e)) / 2, 0) * (1 + nz(u, 'ult'));
          return gain > there ? { t: c.reduce((a, e) => (sit.val(e) > sit.val(a) ? e : a)) } : null;
        },
        cast(b, u) {
          const m = u.mem.ph; u.mem.ph = null; if (!m) return;
          const ox = u.x, oy = u.y, R = NH.ultRad, p = b.clampPos(m.x, m.y);
          b.blink(u, p.x, p.y); slash(b, ox, oy, u.x, u.y, 5, '#e0fbff'); ring(b, u.x, u.y, R, '#a5f3fc'); nhNote(b, u);
          b.inCircle(b.foes(u), u.x, u.y, R).forEach(e => {
            if (b.hidden(e)) return;
            hit(b, u, e, 'phys', b.raw(u, 56, 1.15), '소리없는 죽음', { splash: true });
            if (e.alive && !e.struct) b.cc(u, e, 'silence', 0.6);
          });
          u.cds.nh_s1 = 0;
        } } }
  };

  /* ================= 60. 마라크네 ================= */
  /* 수치(피해·잠식·촉수·중독)는 키트 데이터이고, 언제·누구에게·얼마나 가까이의 판단은 전부 상황 점수입니다.
     - 거리 유지(카이팅)는 위험·기회(sit.lean)에 '촉수 준비도'를 반영해 연속적으로 정합니다. 촉수가 많을수록 가까이서 싸울 이유가 커집니다.
     - 표적을 고르는 정확도는 선수 능력치가 정합니다: u.sq.pick(조준) · esc(위치선정) · ult(궁극기). 값이 낮을수록 점수에 오판이 섞입니다.
     - 스킬을 '지금' 쓸지는 엔진(battle.js worth/intentVerdict/stack)이 정합니다. 쐐기는 촉수 수를 stack 으로 알려 주어, 선수의 콤보 판단력(combo)만큼 촉수가 모이길 기다립니다. */
  const MA = { max: 100, per: 20, nMax: 5, basic: 6, skill: 16, idle: 3, decayFight: 0.6, decayRest: 14, toxT: 4, toxEvery: 0.5, toxBase: 1, toxK: 0.05, toxCorr: 0.5, tent: [2, 0.075], tentMul: 0.7, bloomT: 5.5, bloomMin: 60, bloomMul: 1.6, bloomEvery: 0.4, bloomHit: [3, 0.11], kiteHi: 15, kiteLo: 6 };      // 잠식도 최대 · 촉수 1개당 잠식도 · 최대 촉수 · 기본공격/스킬당 잠식 · 전투 판정(초) · 전투중/비전투 감소(초당) · 중독 지속/틱 간격/기본/주문력계수/잠식 보정 · 촉수 피해 · 가시촉수 피해 배율(너프) · 개화 지속/최소 잠식/피해배율/타격 간격/타격 피해 · 거리 유지 최대/최소(촉수 준비·위험 판단으로 연속 조절)
  const maQ = (u, k) => (u.sq ? u.sq[k] : 0.5);                                 // 선수의 판단 품질 0~1
  const maZ = (u, k) => (Math.random() * 2 - 1) * (1 - maQ(u, k));              // 품질이 낮을수록 커지는 오판(점수 폭에 곱해 씀)
  const maIntent = (b, u) => { const s = u.mind && u.mind.it; return s && b.t - s.at <= b.sec(CONFIG.mind.intent.fresh) ? s.v : null; };
  const maC = u => u.mem.c || 0;
  const maAway = (b, u) => (u.mem.away || 0) > b.t;
  const maBloom = (b, u) => (u.mem.bloom || 0) > b.t;
  const maN = (b, u) => (maAway(b, u) ? 0 : Math.max(Math.min(MA.nMax, Math.floor(maC(u) / MA.per)), maBloom(b, u) ? 3 : 0));
  const maMul = (b, u) => (maBloom(b, u) ? MA.bloomMul : 1);
  const maPos = (b, u, i, n) => { const a = b.t * 0.05 + i * (6.283 / Math.max(1, n)), r = 4.5 + Math.sin(b.t * 0.12 + i * 1.7) * 0.8; return { x: u.x + Math.cos(a) * r, y: u.y + Math.sin(a) * r * 0.8 }; };
  const maGain = (b, u, v) => { u.mem.c = Math.min(MA.max, maC(u) + v); u.mem.cT = b.t; };
  const maTox = (b, u, t) => { if (!t || !t.alive || t.struct) return; (u.mem.tox || (u.mem.tox = {}))[t.id] = { t, until: b.t + b.sec(MA.toxT) }; b.cc(u, t, 'poison', MA.toxT); };
  const maLash = (b, u, t, n, k) => {
    if (!t || !t.alive || b.hidden(t) || n <= 0) return;
    for (let i = 0; i < n; i++) { const p = maPos(b, u, i, n); slash(b, p.x, p.y, t.x, t.y, 1.3, '#c026d3'); hit(b, u, t, 'magic', b.raw(u, MA.tent[0], 0, MA.tent[1]) * k * MA.tentMul, '가시촉수', { noPassive: true, splash: true }); }
    maTox(b, u, t);
  };
  const maReady = (b, u) => maN(b, u) / MA.nMax;
  /* 후퇴(−1) … 돌입(+1): 기존 위험·기회 판단(sit.lean)에 촉수 준비도를 더함. 기존 AI 의도(survive)가 있으면 후퇴 쪽으로 눌러 줌. 위치선정 품질(esc)만큼 오판 */
  const maLean = (b, u, foes, tg) => {
    const it = maIntent(b, u), base = sit.lean(b, u, foes, tg), ready = maReady(b, u);
    return Math.max(-1, Math.min(1, base + (ready - 0.4) * 0.7 - (it === 'survive' ? 0.5 : 0) + maZ(u, 'esc') * 0.6));
  };
  /* 표적 점수: 가치(체력 낮음·후열) + 아군을 위협하는 정도 + 나를 위협하는 정도 − 이미 제압된 적. 조준 품질(pick)이 낮으면 점수 폭만큼 흔들림 */
  const maScore = (b, u, e, extra) => {
    const rg = (e.role && e.role.range) || 6, hpR = u.hp / u.maxHp;
    const peel = b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length, self = b.dist(u, e) <= rg + 4 ? 0.6 + (1 - hpR) : 0;
    return sit.val(e) + 0.45 * peel + self - (e.st.some(s => s.root || s.stun) ? 1.2 : 0) + (extra ? extra(e) : 0);
  };
  const maPick = (b, u, en, range, extra) => {
    const c = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= range); if (!c.length) return null;
    const R = c.map(e => ({ e, s: maScore(b, u, e, extra) - b.dist(u, e) / (range * 2) })), sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += maZ(u, 'pick') * sp; });
    return { t: R.reduce((a, r) => (r.s > a.s ? r : a)).e };
  };
  FD.maraknae = {
    id: 'maraknae', name: '마라크네', role: 'mage', color: '#c026d3', title: '어둠에 잠식된 가시촉수 정령',
    concept: '"…피어나렴. 이 정원은 이제 전부 내 것이니까."',
    stats: { hp: 740, mp: 320, aspd: 0.88, spd: 7.5, atk: 18, ap: 70, def: 18, res: 28, ten: 0.04, pen: 0.08, ls: 0, range: 22, crit: 0.03, critDmg: 1.5 },
    basic: { type: 'magic', atk: 0.1, ap: 0.5, proj: 'bolt' }, ai: { backline: true, kite: 11, threat: 0.95, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['coop'], pos: ['cover'], aim: ['weak', 'near'] },
    look: { res: 2,
      pal: { D: '#0a0612', K: '#241540', V: '#3b2368', v: '#6a43b0', u: '#9a6ad6', g: '#c4a0f2', n: '#5a3380', S: '#efe4f2', s: '#cdbbe0', t: '#a08bbd', e: '#140a28', I: '#c026d3', i: '#f5c2ff', M: '#e879f9', m: '#a21caf', w: '#ffffff', O: '#1c1334', o: '#6a58a8', T: '#3b1d6b', L: '#6b1d57' },
      rows: [
        '..............M...M.............',
        '.....w....................w.....',
        '......o........oo..o....oo......',
        '......oo...oooooDoo.o...oo......',
        '.......oo...uDDDDDVgV.ooo.......',
        '.......oOo.uDDDDDDDDDVoOo.......',
        '........oOuDDDDDDDDDDOOo........',
        '..........VDDDSDDDSDDDV.........',
        '.........VDDDnSSSSnnDDV.........',
        '.........VDDDDDSSDDDDDV...i.....',
        '.....i...VDSeIeSSeIesDV.........',
        'vM.......VDnStsssstsnDV.......Mv',
        '.m.......uDnnsstsssnnDu.......m.',
        '.ug......VKssstLLtsssDV......gu.',
        '.u......VDKs.ssssssDsDV.......u.',
        '.u......VDDv..sssS.VKDV.......u.',
        '.ug.....VVSnvvSSSSvnnKu......gu.',
        '..u.....VDnsnSSssSSnsnV......u..',
        '..u.....VDVKDKKmKKVDvVV.....Mu..',
        '...Mg...VvKVKVnMwnKKvKvM...gu...',
        '...u....gKKDDnMiMMnDDvKu....u...',
        '...vu.v.vKVDDnmMMmnDDvKv.v.uv...',
        '....ug.gKVKTDKKmmKVDTKVKu.gg....',
        '.....u.gKVDDDVnnnnDDDDvKu.u.....',
        '...g.ugKVDDKVVVMmVVVKDDvKuu...M.',
        '.....uKKKDKKKVKKKKKKKKDKKKu.....',
        '.i..vVoo.unKKnKKKSSVKKu.ooVv....',
        '.....oOM.VVKKVKKVSSsKVV.MOo.....',
        '....oOOg.vnKVnKKnSSsKnV.gOOo.g..',
        '.....uu.VKVKKVVKVSSs.uKV.uu.....',
        '.g....u.vKnKKKKKu.SsSnKv.u......',
        '....v.uuVKKKKKKKVvSs..vVuu.vg...',
        '.....u.vnVKKKKKKKKSs.vKnv.u.....',
        '.....uv.gTVg......S.gVTu.vu.....',
        '....u.ug.ug.uu.u..ustVVgu.g.....',
        '.........g.g.v.g.v.g..u.........'
],
      weapon: '' },
    passive: { name: '어둠중독', desc: '마라크네에게 피해를 받은 적은 4초 동안 중독되어(마나 회복 감소) 0.5초마다 지속 피해를 입습니다(잠식도가 높을수록 강해짐). 마라크네는 공격할 때마다 잠식도가 오르고, 잠식도 20마다 주변에 가시촉수가 1개씩(최대 5개) 생겨 기본 공격 때 같은 대상을 함께 공격합니다. 잠식도는 전투가 끝나면 빠르게 줄어듭니다. 가시촉수가 주는 피해는 70%로 적용됩니다. 얼마나 가까이서 싸울지·누구를 노릴지는 전장 상황(위협·아군 교전·표적 체력·촉수 준비도)과 선수의 판단력으로 정해집니다.',
      init(b, u) { u.mem.c = 0; u.mem.cT = 0; u.mem.tox = {}; },
      onBasic(b, u, t) { maGain(b, u, MA.basic); maLash(b, u, t, maN(b, u), maMul(b, u)); },
      onSkill(b, u, sk, slot) { if (slot !== 'ult') maGain(b, u, MA.skill); },
      onDealt(b, u, t) { maTox(b, u, t); },
      tick(b, u) {
        if (!u.alive) return;
        const m = u.mem, fight = b.t - (m.cT || 0) < b.sec(MA.idle), n = maN(b, u);
        if ((m.c || 0) > 0) m.c = Math.max(0, m.c - (fight ? MA.decayFight : MA.decayRest) / 20);
        if (b.t % 8 === 0) for (let i = 0; i < n; i++) {
          const p = maPos(b, u, i, n), mx = (u.x + p.x) / 2 + Math.sin(b.t * 0.2 + i) * 1.2, my = (u.y + p.y) / 2 + Math.cos(b.t * 0.2 + i) * 1.2;
          slash(b, u.x, u.y, mx, my, 1.0, '#6d28d9'); slash(b, mx, my, p.x, p.y, 1.4, '#c026d3');
        }
        if (b.t % b.sec(MA.toxEvery) === 0) for (const id in m.tox) {
          const e = m.tox[id]; if (!e.t.alive || e.until <= b.t) { delete m.tox[id]; continue; }
          hit(b, u, e.t, 'magic', b.raw(u, MA.toxBase, 0, MA.toxK) * (1 + MA.toxCorr * (m.c || 0) / MA.max), '어둠중독', { dot: true, noPassive: true, noLeech: true });
        }
        if (maBloom(b, u) && b.t % b.sec(MA.bloomEvery) === 0) {
          const pool = sit.foes(b, u).filter(e => b.dist(u, e) <= 20 && !b.hidden(e)).sort((a, c) => sit.val(c) - sit.val(a));
          for (let i = 0; i < n && pool.length; i++) { const x = pool[i % pool.length], p = maPos(b, u, i, n); slash(b, p.x, p.y, x.x, x.y, 1.5, '#e879f9'); hit(b, u, x, 'magic', b.raw(u, MA.bloomHit[0], 0, MA.bloomHit[1]) * MA.bloomMul * MA.tentMul, '폭주 촉수', { noPassive: true, splash: true }); maTox(b, u, x); }
        }
        const foes = sit.foes(b, u);
        if (foes.length) { const tg = u.target && u.target.alive ? u.target : b.nearest(u, foes), lean = maLean(b, u, foes, tg); u.role.kite = MA.kiteHi + (MA.kiteLo - MA.kiteHi) * (1 + lean) / 2; }
        u.gauge = { label: maBloom(b, u) ? '개화' : '잠식도', val: Math.round(m.c || 0), max: MA.max, color: maBloom(b, u) ? '#e879f9' : (m.c || 0) >= 60 ? '#c026d3' : '#7c3aed' };
      } },
    skills: [
      { id: 'ma_s1', name: '로즈포비아', cost: 45, cd: 9, range: 26, sfx: 'pierce', tags: ['control'], desc: '멀리 가시촉수를 내보내 경로상의 적에게 피해를 주고 속박시킵니다(1.3초). 생성되어 있는 가시촉수도 함께 날아가 주변의 적들을 자동으로 지정해 피해를 주고 속박시킵니다(0.7초). 촉수는 잠시 돌아오는 동안 기본 공격에 참여하지 못합니다.',
        plan: (b, u, en) => maPick(b, u, en, 26, e => 0.12 * b.foes(u).filter(x => x !== e && b.dist(x, e) <= 30).length),      // 촉수가 날아가 닿을 주변 적이 많을수록 가산
        cast(b, u, pl) {
          const foes = b.foes(u).filter(e => !e.struct), e = lineEnd(b, u, pl.t, 28);
          slash(b, u.x, u.y, e.x, e.y, 3, '#a21caf'); slash(b, u.x, u.y, e.x, e.y, 1.2, '#f0abfc');
          b.inLine(foes, u.x, u.y, e.x, e.y, 3.2).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 34, 0, 0.7), '로즈포비아', { path: true }); b.cc(u, x, 'root', 1.3); });
          const n = maN(b, u), pool = foes.filter(x => b.dist(u, x) <= 30 && !b.hidden(x)).sort((a, c) => b.dist(u, a) - b.dist(u, c));
          for (let i = 0; i < n && pool.length; i++) {
            const x = pool[i % pool.length], p = maPos(b, u, i, n); slash(b, p.x, p.y, x.x, x.y, 1.6, '#c026d3'); ring(b, x.x, x.y, 2.5, '#a21caf');
            hit(b, u, x, 'magic', b.raw(u, 8, 0, 0.18) * MA.tentMul, '가시촉수', { noPassive: true, splash: true }); b.cc(u, x, 'root', 0.8); maTox(b, u, x);
          }
          if (n) u.mem.away = b.t + b.sec(1.6);
        } },
      { id: 'ma_s2', name: '극독쐐기', cost: 35, cd: 6.5, range: 24, sfx: 'pierce', desc: '전방으로 독 가시를 발사해 직선상의 적에게 피해를 줍니다. 생성되어 있는 가시촉수도 함께 쐐기로 변해 적을 공격합니다(촉수 하나당 피해). 모든 적중 대상은 중독됩니다.',
        stack: { self: u => Math.floor(maC(u) / MA.per), min: 2 },      // 촉수 2개가 모이길(선수의 콤보 판단력만큼, 길어도 쿨타임의 30%까지) 기다립니다. 위급하면 바로 씁니다
        plan: (b, u, en) => maPick(b, u, en, 24, e => 0.35 * Math.max(0, b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3).length - 1)),      // 직선상에 겹치는 적이 많을수록 가산
        cast(b, u, pl) {
          const foes = b.foes(u).filter(e => !e.struct), e = lineEnd(b, u, pl.t, 26);
          slash(b, u.x, u.y, e.x, e.y, 3.4, '#7c3aed'); slash(b, u.x, u.y, e.x, e.y, 1.2, '#e9d5ff');
          b.inLine(foes, u.x, u.y, e.x, e.y, 3).forEach(x => hit(b, u, x, 'magic', b.raw(u, 40, 0, 0.8), '극독쐐기', { path: true }));
          const n = maN(b, u), pool = foes.filter(x => b.dist(u, x) <= 26 && !b.hidden(x)).sort((a, c) => sit.val(c) - sit.val(a));
          for (let i = 0; i < n && pool.length; i++) {
            const x = i === 0 && pl.t.alive ? pl.t : pool[i % pool.length], p = maPos(b, u, i, n); slash(b, p.x, p.y, x.x, x.y, 2.2, '#a855f7');
            hit(b, u, x, 'magic', b.raw(u, 10, 0, 0.24) * MA.tentMul, '촉수쐐기', { noPassive: true, splash: true }); maTox(b, u, x);
          }
          if (n) u.mem.away = b.t + b.sec(1.0);
        } }
    ],
    ult: { id: 'ma_ult', name: '개화', cd: 42, range: 15, sfx: 'aoe', tags: ['control', 'zone'], desc: '자신 주변으로 가시덩굴을 넓게 퍼뜨려 범위 안의 적에게 피해를 주고 속박시킵니다(1.6초). 잠식도가 최소 60%로 올라가며, 5.5초 동안 가시촉수가 폭주해 주변 적을 스스로 쉬지 않고 공격합니다(촉수 피해 대폭 증가, 최소 3개 유지). 가시덩굴 위의 적은 둔화됩니다.',
      plan: (b, u, en) => {
        const f = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= 15); if (!f.length) return null;
        const foes = sit.foes(b, u), w = 1 + maZ(u, 'ult'), hpR = u.hp / u.maxHp;
        const gain = (f.reduce((s, e) => s + sit.val(e), 0) + 1.2 * maReady(b, u) + 0.5 * sit.pressed(b, u, foes)) * w;      // 가둘 적의 가치 + 촉수 준비도 + 압박받는 아군(구해야 할 이유)
        const risk = sit.threat(b, u, foes) * (1 + (1 - hpR));                                                                      // 내가 위험할수록 쓸 이유(속박으로 끊기)도 커짐
        return gain + risk * 0.5 >= 1.6 ? { t: b.nearest(u, f) } : null;
      },
      cast(b, u) {
        const R = 15; ring(b, u.x, u.y, R, '#7c3aed'); ring(b, u.x, u.y, R * 0.6, '#c026d3'); ring(b, u.x, u.y, 5, '#f0abfc');
        u.mem.c = Math.max(maC(u), MA.bloomMin); u.mem.cT = b.t; u.mem.away = 0; u.mem.bloom = b.t + b.sec(MA.bloomT);
        b.inCircle(b.foes(u).filter(e => !e.struct), u.x, u.y, R).forEach(e => { if (b.hidden(e)) return; hit(b, u, e, 'magic', b.raw(u, 55, 0, 0.85), '개화', { splash: true }); b.cc(u, e, 'root', 1.6); });
        b.zone({ x: u.x, y: u.y, r: R, dur: MA.bloomT, owner: u, kind: 'ma_bloom', color: '#a21caf', every: 0.5,
          onTick(zz, bb) { ring(bb, zz.x, zz.y, zz.r, '#7c3aed'); bb.inCircle(bb.foes(u), zz.x, zz.y, zz.r).forEach(e => { if (!bb.hidden(e)) bb.cc(u, e, 'slow', 0.7, { amt: 0.25 }); }); } });
        b.buff(u, 'ma_bloom', MA.bloomT, { name: '개화', mul: { aspd: 1.15 }, f: { onEnd(bb, uu) { uu.glow = null; } } }); u.glow = '#c026d3';
      } }
  };


  /* ================= 61. 브라크 ================= */
  /* 수치(피해·빙결·폭풍)는 키트 데이터이고, 언제·누구에게·어디로의 판단은 전부 상황 점수입니다.
     - 평타로 혹한을 쌓아 빙결 → 서리폭풍으로 빙결된 적을 벱니다(빙결은 표적 우선순위·치명 보너스일 뿐, 쓰는 조건이 아님). 가까운 적은 폭풍을 몸에 두고 싸우고, 먼 적은 폭풍을 보내 둔화시킨 뒤 접근합니다.
     - 표적을 고르는 정확도는 선수 능력치(u.sq.pick/ult)가 정합니다. 값이 낮을수록 점수에 오판이 섞입니다.
     - 스킬을 '지금' 쓸지는 엔진(battle.js worth/intentVerdict/stack)이 정합니다. 캐릭터 코드는 그 판단을 우회하지 않고, 기존 AI 의도(u.mind.it)를 따릅니다. */
  const BK = { stk: 4, stkT: 4, frzT: 1.0, crit: 1.6, stR: 9, stDur: 5, stSend: 4.5, stSpd: 0.6, stTick: 0.5, penUp: 0.22, atkUp: 1.14, keep: 1.5, slam: 6, blast: 15, ultFrz: 1.3 };      // 혹한 최대 · 유지(초) · 빙결(초) · 치명 배율 · 폭풍 반경/지속/발사 지속/발사 속도(0.1초당)/피해 간격 · 방관+·피해+ · 발사 뒤 버프 유지 · 아발란체 충격/폭발 반경/빙결
  const bkFrz = t => t.st.some(s => s.key === 'freeze');
  const bkStk = t => { const s = t.st.find(x => x.key === 'br_frost'); return s ? s.stacks : 0; };
  const bkIce = t => (bkFrz(t) ? BK.stk : bkStk(t));                                             // 서리폭풍 대기 기준: 빙결이면 가득, 아니면 쌓인 혹한
  const bkThaw = (b, t) => { t.st.filter(s => s.key === 'freeze').forEach(s => { if (s.onEnd) s.onEnd(b, t, s); }); t.st = t.st.filter(s => s.key !== 'freeze'); };
  const bkClearFrost = t => { t.st = t.st.filter(s => s.key !== 'br_frost'); };
  const bkStormBuff = (b, u, sec) => b.buff(u, 'br_storm', sec, { name: '극한속으로', add: { pen: BK.penUp }, mul: { atk: BK.atkUp } });
  const bkStormOn = (b, u) => !!(u.mem.storm && !u.mem.storm.sent && (u.mem.stormEnd || 0) > b.t);
  /* 표적 점수: 가치(체력 낮음·후열) + 혹한/빙결 진행 + 아군을 위협하는 정도 − 거리. 조준 품질(pick)이 낮으면 점수 폭만큼 흔들림 */
  const bkPick = (b, u, en, range, min, extra) => {
    const c = en.filter(e => { const d = b.dist(u, e); return d <= range && d >= (min || 0) && !b.hidden(e); }), pool = c.filter(e => !e.struct), L = pool.length ? pool : c; if (!L.length) return null;
    const R = L.map(e => {
      const rg = (e.role && e.role.range) || 6, peel = b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length;
      return { e, s: sit.val(e) + (bkFrz(e) ? 1.6 : bkStk(e) * 0.35) + 0.3 * peel - b.dist(u, e) / (range * 2) + (extra ? extra(e) : 0) };
    }), sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += nz(u, 'pick') * sp; });
    return { t: R.reduce((a, r) => (r.s > a.s ? r : a)).e };
  };
  const bkTick = (b, o, z, k) => {
    ring(b, z.x, z.y, z.r, '#7dd3fc');
    b.inCircle(b.foes(o), z.x, z.y, z.r).forEach(e => {
      if (b.hidden(e)) return;
      hit(b, o, e, 'magic', b.raw(o, 8, 0.12, 0.14) * k, '극한속으로', { splash: true, dot: true });
      if (e.alive) b.cc(o, e, 'slow', 0.8, { amt: 0.3, quiet: true });
    });
  };

  FD.brak = {
    id: 'brak', name: '브라크', role: 'warrior', color: '#7dd3fc', title: '만년설을 지키는 설산의 전사장',
    concept: '\"눈보라는 길을 잃지 않는다. 길을 잃는 건 언제나 너희지.\"',
    stats: { hp: 980, mp: 240, aspd: 0.92, spd: 8.4, atk: 62, ap: 22, def: 32, res: 26, ten: 0.1, pen: 0.06, ls: 0.08, range: 7, crit: 0.05, critDmg: 1.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.0, style: { engage: true, ult: 'open' } },
    tac: { act: ['rush', 'basic'], fight: ['solo', 'coop'], pos: ['front'], aim: ['near', 'weak'] },
    look: { res: 2, pal: { h: '#e2e8f0', H: '#94a3b8', s: '#f1d9cc', S: '#cfae9f', r: '#e8a1a1', x: '#b46a6a', e: '#7dd3fc', E: '#0c4a6e', k: '#0b1220', n: '#1e293b', N: '#334155', g: '#475569', i: '#bae6fd', I: '#38bdf8', W: '#f8fafc', w: '#cbd5e1', y: '#64748b', M: '#94a3b8', o: '#e7e5e4', t: '#2b1d12', T: '#4a3320', c: '#2dd4bf', C: '#99f6e4', a: '#7dd3fc', A: '#e0f7ff', d: '#0ea5e9', u: '#0369a1', l: '#3f2e22' },
      rows: [
        '.........................AA.....',
        '.........hhhhhhhh........AA.....',
        '........hHhhhhHhhh.....AuaauA...',
        '.......hhhhhHhhhhhh..Aaau..uaaA.',
        '.......hHhhhhhhhhHh.Aaadu..udaaA',
        '.......hhhhHhHhhhhh.AaAdu..udAaA',
        '.......MhSssssssshMAaAdduTtuddAa',
        '.......ohSkksskkshoiaaAduttudAai',
        '.....A.MhSeEsseExhM.AaaduTtudaaA',
        '.hhA.A.hhSssrrsxshhhAddAucCuAddA',
        '.hhi.i.i.Srrssxss..h.AdduTtuddA.',
        '.HH.ii.ii.SsSSsSs..h..AduttudA..',
        '.HH.iAAiwWsssssswW.h...AuTtuA...',
        '.hhIiiAiiWWWWWWWWWnHs....cC...i.',
        '.hhIAiiiiiAAiiInnNScs....Tt.....',
        '.HHiiAiiiAiiAiInnNNss....tt.....',
        '.HHIIIIIIiAciiInnNysss...Tt.....',
        '.hhWWWWWWWiACiInnNySss...cC.....',
        '.hhwWwWwWwiciiInnNwscs...Tt.....',
        '.HHwwwwwwIIIIIInnNysssssMggM....',
        '.HH..yyyNnnnnnnnnNyywSCsgggg....',
        '.hh..yywNnnnNNnnnNywysssgggg....',
        '.hh..ywygMggMggMggwyy...llll....',
        '.HH..wyyggggMgggggyyy...llll....',
        '.HH..yyyNnnnwynnnNyyw....lg.....',
        '.hh..yywNnnnyynnnNywy....gl.....',
        '.hh..w.wiAii..iAiiw.w....Tt.....',
        '.HH...i.MMMM..MMMM.......tt.....',
        '.MM.....IIII..IIII.......Tt.....',
        '.hH....wWWWw..wWWWw......tt.....',
        '.......WWWWW..WWWWW......Tt.....',
        '.......WwWwW..wWwWw......MM.....',
        '.......wWwWw..WwWwW......MM.....',
        '.......lllll..lllll......MM.....'
      ],
      weapon: '' },
    passive: { name: '혹한의서릿발', desc: '기본 공격이 적에게 혹한을 1중첩 쌓습니다(4초 동안 기본 공격이 없으면 모두 사라짐). 4중첩이 되면 적은 잠시 빙결됩니다.',
      onDealt(b, u, t, res, o) {
        if (!o || !o.basic || o.noPassive || !t || !t.alive || t.struct || bkFrz(t)) return;
        const n = bkStk(t) + 1;
        if (n >= BK.stk) { bkClearFrost(t); b.cc(u, t, 'freeze', BK.frzT); ring(b, t.x, t.y, 4, '#bae6fd'); return; }
        b.buff(t, 'br_frost', BK.stkT, { name: '혹한 ' + n, good: false, src: u, quiet: n < BK.stk - 1, f: { stacks: n } });
      },
      tick(b, u) {
        const t = u.target && u.target.alive ? u.target : null, n = t ? bkIce(t) : 0;
        u.gauge = { label: t && bkFrz(t) ? '빙결' : '혹한 ' + n, val: n, max: BK.stk, color: n >= BK.stk ? '#e0f2fe' : '#38bdf8' };
        if (u.mem.storm && (u.mem.stormEnd || 0) <= b.t) u.mem.storm = null;
      } },
    skills: [
      { id: 'bk_s1', tags: ['gapclose', 'finisher'], name: '서리폭풍', cost: 35, cd: 8, range: 12, move: true, sfx: 'dash',
        desc: '전방으로 짧게 돌진한 뒤 도끼를 휘둘러 전방 범위에 피해를 줍니다. 빙결 상태인 적은 치명 피해를 받고 빙결이 해제됩니다. 빙결·혹한이 쌓인 적을 우선 노리지만, 빙결이 없어도 돌진·견제·마무리가 필요하면 상황 판단으로 씁니다.',
        plan: (b, u, en) => bkPick(b, u, en, 12, 0),
        cast(b, u, pl) {
          const t = pl.t, ox = u.x, oy = u.y, e = dashTo(b, u, t, 6, 2.5);
          b.slide(u, e.x, e.y); slash(b, ox, oy, u.x, u.y, 4, '#7dd3fc');
          cone(b, u, t, 11, 1.1, '#bae6fd');
          b.inCone(b.foes(u), u, t.x, t.y, 11, 1.1).forEach(x => {
            const fz = bkFrz(x);
            hit(b, u, x, 'phys', b.raw(u, 34, 1.0) * (fz ? BK.crit : 1), '서리폭풍', { splash: true, crit: fz });
            if (fz && x.alive) { bkThaw(b, x); ring(b, x.x, x.y, 4, '#e0f2fe'); }
          });
        } },
      { id: 'bk_s2', name: '극한속으로', tags: ['control', 'zone'], cost: 40, cd: 14, range: 24, sfx: 'aoe',
        desc: '5초 동안 자신 주변에 얼음 폭풍을 소환해 범위 안의 적에게 지속 피해와 둔화를 주고, 그 동안 방어관통력과 피해가 상승합니다. 지속시간 안에 다시 시전하면 폭풍을 지정 방향으로 느리게 보냅니다(보내면 상승 효과는 곧 사라집니다). 가까운 적에게는 몸에 두고, 먼 적에게는 보내 둔화시킨 뒤 접근합니다.',
        plan: (b, u, en) => bkPick(b, u, en, 24, 0),
        cast(b, u) {
          const R = BK.stR; ring(b, u.x, u.y, R, '#7dd3fc'); ring(b, u.x, u.y, R * 0.55, '#e0f2fe');
          bkStormBuff(b, u, BK.stDur); u.mem.stormEnd = b.t + b.sec(BK.stDur);
          const z = b.zone({ x: u.x, y: u.y, r: R, dur: BK.stDur, owner: u, kind: 'fog', color: '#7dd3fc', every: 0.1,
            onTick(zz, bb) {
              const o = zz.owner; if (!o.alive || zz.sent) { if (!o.alive) zz.until = bb.t; return; }
              zz.x = o.x; zz.y = o.y; zz.n = (zz.n || 0) + 1;
              if (zz.n % Math.round(BK.stTick * 10) === 0) bkTick(bb, o, zz, 1);
            } });
          u.mem.storm = z; return { recast: BK.stDur };
        },
        recast: {
          plan: (b, u, en) => {
            if (!bkStormOn(b, u)) return null;
            const foes = en.filter(e => !e.struct && !b.hidden(e)); if (!foes.length) return null;
            const flee = nIntent(b, u) === 'survive', R = BK.stR;
            if (flee) return { t: nearest(b, u, foes) };                                                                // 위험하면 쫓아오는 적 쪽으로 보내 둔화시킴
            const far = bkPick(b, u, foes, 36, R + 2); if (!far) return null;
            const keep = foes.filter(e => b.dist(u, e) <= R + 1).reduce((s, e) => s + sit.val(e), 0);                    // 몸에 둔 폭풍이 지금 벌고 있는 가치
            const send = sit.val(far.t) * Math.min(2, b.dist(u, far.t) / (R * 1.5)) + 0.4 * sit.pressed(b, u, foes);       // 멀수록·아군이 눌릴수록 보낼 가치 ↑
            return send * (1 + nz(u, 'pick') * 0.5) > keep ? far : null;
          },
          cast(b, u, pl) {
            const z0 = u.mem.storm, d = b.dir(u, pl.t); u.mem.storm = null;
            if (z0) { z0.sent = true; z0.off = true; z0.until = b.t; }
            u.st = u.st.filter(s => s.key !== 'br_storm'); bkStormBuff(b, u, BK.keep);
            ring(b, u.x, u.y, BK.stR, '#e0f2fe'); slash(b, u.x, u.y, u.x + d.x * 12, u.y + d.y * 12, 3, '#bae6fd');
            b.zone({ x: u.x, y: u.y, r: BK.stR, dur: BK.stSend, owner: u, kind: 'fog', color: '#38bdf8', every: 0.1,
              onTick(zz, bb) {
                const o = zz.owner; if (!o.alive) { zz.until = bb.t; return; }
                const p = bb.clampPos(zz.x + d.x * BK.stSpd, zz.y + d.y * BK.stSpd); zz.x = p.x; zz.y = p.y; zz.n = (zz.n || 0) + 1;
                if (zz.n % Math.round(BK.stTick * 10) === 0) bkTick(bb, o, zz, 1);
              } });
          } } }
    ],
    ult: { id: 'bk_ult', name: '아발란체', tags: ['gapclose', 'control'], cd: 46, range: 28, move: true, sfx: 'nuke',
      desc: '지정한 위치로 도약해 도끼를 찍어 작은 범위에 피해를 주고, 잠시 뒤 주변 넓은 범위에 얼음 기운을 폭파시켜 피해를 주고 빙결시킵니다. 적이 많이 모인 곳일수록, 아군이 눌리거나 내가 위급할수록 쓸 가치가 커지고, 도약지의 위협이 크면 망설입니다.',
      plan: (b, u, en) => {
        const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
        const sp = sit.spot(b, u, foes, 28, BK.blast - 3, 0, false); if (!sp) return null;
        const hpR = u.hp / u.maxHp, gain = sp.s * (1 + nz(u, 'ult')) + 0.4 * sit.pressed(b, u, foes), risk = sit.threat(b, { x: sp.x, y: sp.y }, foes) * (0.5 + (1 - hpR));
        return gain > risk ? { t: sp.t || sp.c, x: sp.x, y: sp.y } : null;
      },
      cast(b, u, pl) {
        const c = b.clampPos(pl.x, pl.y), ox = u.x, oy = u.y;
        ring(b, c.x, c.y, BK.slam, '#e0f2fe'); ring(b, c.x, c.y, BK.blast, '#38bdf8');
        b.slide(u, c.x, c.y); lock(b, u, 0.6); slash(b, ox, oy, u.x, u.y, 5, '#7dd3fc'); ring(b, u.x, u.y, BK.slam, '#ffffff');
        b.inCircle(b.foes(u), u.x, u.y, BK.slam).forEach(e => { if (!b.hidden(e)) hit(b, u, e, 'phys', b.raw(u, 58, 1.2), '아발란체', { splash: true }); });
        b.later(0.5, bb => {
          if (!u.alive || bb.gone(u)) return;
          ring(bb, c.x, c.y, BK.blast, '#38bdf8'); ring(bb, c.x, c.y, BK.blast * 0.6, '#bae6fd'); ring(bb, c.x, c.y, BK.slam, '#ffffff');
          bb.inCircle(bb.foes(u), c.x, c.y, BK.blast).forEach(e => {
            if (bb.hidden(e)) return;
            hit(bb, u, e, 'magic', bb.raw(u, 46, 0.2, 0.7), '아발란체 · 한기', { splash: true });
            if (e.alive && !e.struct) { bkClearFrost(e); bb.cc(u, e, 'freeze', BK.ultFrz); }
          });
        });
      } }
  };


  /* ================= 62. 일마 ================= */
  /* 카이팅형 마법사. 수치는 키트 데이터이고, 표적·방향·시점의 선택은 전부 상황 점수입니다.
     - 광탄난사: 한 발마다 그 순간 가장 가치 있고 덜 맞은 적을 새로 고릅니다(적이 하나면 집중, 여럿이면 분산).
     - 광신의 날개 요격포: 현재 체력 비례 고정 피해라 체력이 높은 적·아군을 위협하는 적·나에게 가까운 적을 우선합니다.
     - 천공의 광포: 적 위치마다 여러 각도의 선을 점수 매겨 가장 좋은 선을 고릅니다. 체력이 낮을수록 내가 빛 안에 들어가는 선의 가치가 커집니다.
     - 선택의 정확도는 선수 능력치(u.sq.pick/ult)가 정합니다. 쓸지 말지는 엔진(worth/intentVerdict)이 정하고, 후퇴·카이팅 이동도 기존 AI(kite)에 맡깁니다. */
  const IL = { flCd: 12, bR: 18, bN: 12, bGap: 0.15, bShots: 2, wDur: 4, wSpd: 1.35, wGap: 0.4, wPct: 0.03, wR: 20, uLen: 72, uW: 6, uRange: 30, uDelay: 1.0, uBurn: 3, uTicks: 6, uTickGap: 0.5 };      // 부유 쿨(초) · 난사 반경/횟수/간격/한 번에 쏘는 수 · 날개 지속/이속/요격 간격/현재체력 비율/요격 반경 · 궁 길이/폭/시전 거리/지연/화상/잔광 횟수·간격
  const ilSlow = s => s.key === 'slow' || s.slow;
  const ilCC = s => s.stun || s.knock || s.stagger || s.fear || s.root || s.key === 'freeze' || ilSlow(s);
  const ilOrb = (b, u, k) => { u.mem.orb = b.t + b.sec(0.9); ring(b, u.x, u.y - 5, 3 + k * 2, '#fff7a8'); ring(b, u.x, u.y - 5, 2 + k, '#ffffff'); };       // 시전할 때 구체가 커지고 밝아짐
  const ilBeam = (b, u, x, y, w, color) => b.emit({ type: 'beam', x1: u.x, y1: u.y - 5, x2: x, y2: y, w, color });
  const ilFoes = (b, u, r) => b.foes(u).filter(e => e.alive && !b.hidden(e) && b.dist(u, e) <= r);
  /* 광탄난사 표적: 가치 + 아군 위협 + 낮은 체력 − 이미 맞은 횟수(분산) + 조준 품질에 따른 흔들림 */
  const ilPick = (b, u, foes, cnt) => {
    const pool = foes.filter(e => !e.struct), L = pool.length ? pool : foes; if (!L.length) return null;
    const R = L.map(e => { const rg = (e.role && e.role.range) || 6; return { e, s: sit.val(e) + 0.3 * b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length - 0.35 * (cnt.get(e) || 0) - b.dist(u, e) / 60 }; });
    const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += nz(u, 'pick') * sp; });
    return R.reduce((a, r) => (r.s > a.s ? r : a)).e;
  };
  /* 요격포 표적: 현재 체력이 클수록(비례 피해) · 아군을 누르는 적 · 나에게 붙은 적 */
  const ilInt = (b, u, foes, used) => {
    const L = foes.filter(e => !used.has(e)); if (!L.length) return null;
    const top = Math.max(...L.map(e => e.hp)) || 1;
    const R = L.map(e => { const rg = (e.role && e.role.range) || 6; return { e, s: e.hp / top + 0.3 * b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length + 0.5 * Math.max(0, 1 - b.dist(u, e) / 20) * (1 - u.hp / u.maxHp + 0.3) + (e.struct ? -0.5 : 0) }; });
    const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += nz(u, 'pick') * sp; });
    return R.reduce((a, r) => (r.s > a.s ? r : a)).e;
  };
  const ilLine = (a, ang) => { const dx = Math.cos(ang), dy = Math.sin(ang), h = IL.uLen / 2; return { x1: a.x - dx * h, y1: a.y - dy * h, x2: a.x + dx * h, y2: a.y + dy * h }; };

  FD.illma = {
    id: 'illma', name: '일마', role: 'mage', color: '#fde68a', title: '광자 포격의 천계 공성대장',
    concept: '\"하늘이 열리면, 땅은 숨을 곳이 없다.\"',
    stats: { hp: 640, mp: 360, aspd: 0.8, spd: 8.2, atk: 24, ap: 78, def: 9, res: 12, ten: 0, pen: 0.08, ls: 0, range: 20 },
    basic: { type: 'magic', atk: 0.2, ap: 0.6, proj: 'bolt' }, ai: { backline: true, kite: 13, threat: 1.0, style: { ult: 'open' } },
    tac: { act: ['basic', 'retreat'], fight: ['solo', 'coop'], pos: ['none'], aim: ['weak', 'near'] },
    look: { res: 2, pal: { Y: '#fde68a', y: '#fff3b0', F: '#ffffff', w: '#fffdf5', W: '#f3ecdc', V: '#d6c9a8', h: '#f3dcb5', H: '#d1b182', s: '#f7dcc8', S: '#d9aa90', l: '#fff7a8', p: '#f2a7a0', m: '#c2605e', a: '#e9e4f0', A: '#ffffff', b: '#b8d4ee', g: '#e3b95a', G: '#a8782a', d: '#f4f1f7', D: '#cfc8dc', z: '#4f5f8c', Z: '#3a4670' },
      rows: [
        '...........Y.YYYYYY.Y...........',
        '.........Y..yywFFwyy..Y.........',
        '...Y........yyFFFFyy........Y...',
        '......Y...Y.yywwwwyy.Y...Y......',
        '.......VWw...YYYYYY...wWV.......',
        '...F.VwFww..hHhhhhhh..wwFwV.F...',
        '...VFwwWww.hhhHhhHhhh.wwWwwFV...',
        '.FwwWFwwwWhhhhhhhhhhhhWwwwFWwwF.',
        'VWwwwwWwwwhhhhhHHhhhhhwwwWwwwwWV',
        'VwFFwwwFWwHhhSSssSShhHwWFwwwFFwV',
        'VwwwwWwwwwhhslFssFlshhwwwwWwwwwV',
        'VFWwwFwWwwHhpssSSssphHwwWwFwwWFV',
        '.VwwWFwwwhhhsssssssshhhwwwFWwwV.',
        '.VVwwWWwWhHhSssmmssShHhWwWWwwVV.',
        '..VWWwwWWhhh.ssssss.hhhWWwwWWV..',
        '..VVwWWwwhHh..SssS..hHhwwWWwVV..',
        '...VwWwWHgggddssssddgggHWwWwV...',
        '....VwwWgAAFssddddssFAAgWwwV....',
        '.....VdDgbbgggddddgggbbgDdV.....',
        '.....VddSgagddaggaddgagSddV.....',
        '......ddSsWgDDaggaDDgWsSdd......',
        '......dDSswgAaDDDDaAgwsSDd......',
        '......ddSswgabDDDDbagwsSdd......',
        '......ddSs..DDssssDD..sSdd......',
        '.....DdDSs..ssssssss..sSDdD.....',
        '......ddgg..ssssssss..ggdd......',
        '......ddgg..gggGGggg..ggdd......',
        '......dDss..gggggggg..ssDd......',
        '.....Dddss.dabaggabad.ssddD.....',
        '......dd...daAaaaaAad...dd......',
        '......dD...ddDddddDdd...Dd......',
        '.....ddd...dddDddDddd...ddd.....',
        '......Dd.....sS..Ss.....dD......',
        '.............ss..ss.............',
        '.............s....s.............',
        '................................'
      ],
      weapon: '' },
    passive: { name: '부유', desc: '처음에는 공중에 떠 있어 둔화에 면역입니다. 둔화에 걸리면 그 둔화를 막고 지상으로 내려와 잠시 쿨타임이 돕니다. 쿨타임 동안은 둔화에 걸리고, 끝나면 다시 떠오릅니다.',
      tick(b, u) {
        const m = u.mem; if (m.fl === undefined) m.fl = true;
        if (m.fl && u.st.some(ilSlow)) { u.st = u.st.filter(s => !ilSlow(s)); m.fl = false; m.flAt = b.t + b.sec(IL.flCd); ring(b, u.x, u.y, 6, '#fef9c3'); }
        else if (!m.fl && b.t >= m.flAt) { m.fl = true; ring(b, u.x, u.y, 6, '#fef9c3'); ring(b, u.x, u.y - 5, 4, '#ffffff'); }
        const fm = m.fl ? 'fly' : 'ground'; if (u.form !== fm) u.form = fm;                                                    // 외형: 부유(둥실 + 그림자) ↔ 지상(내려온 모습)
        const left = m.fl ? 0 : Math.max(0, (m.flAt - b.t) / b.sec(IL.flCd));
        u.gauge = { label: m.fl ? '부유' : '지상', val: m.fl ? 1 : 1 - left, max: 1, color: m.fl ? '#fef9c3' : '#94a3b8' };
        u.glow = (m.orb || 0) > b.t ? '#ffffff' : (m.fl ? '#fef9c3' : null);
        if (b.t % b.sec(1) === 0) { if (m.fl) ring(b, u.x, u.y + 3, 2.5, '#bfdbfe'); ring(b, u.x, u.y - 5, m.fl ? 2.5 : 1.5, '#fff7a8'); }      // 부유: 발밑 그림자 + 구체 빛무리
      } },
    skills: [
      { id: 'il_s1', tags: ['control'], name: '광탄난사', cost: 45, cd: 10, range: IL.bR, sfx: 'aoe',
        desc: '잠시 동안 구체에서 빛을 빠르게 여러 번 쏘아, 넓은 범위 안의 적들을 자동으로 공격합니다. 쏘는 동안에도 움직일 수 있고, 한 발마다 가장 좋은 표적을 새로 고릅니다.',
        plan: foeIn(IL.bR),
        cast(b, u) {
          ilOrb(b, u, 1); ring(b, u.x, u.y, IL.bR, '#fde68a'); const cnt = new Map();
          for (let i = 0; i < IL.bN; i++) b.later(i * IL.bGap, bb => {
            if (!u.alive || bb.gone(u) || bb.stunned(u)) return;
            for (let k = 0; k < IL.bShots; k++) {
              const e = ilPick(bb, u, ilFoes(bb, u, IL.bR), cnt); if (!e) return;
              cnt.set(e, (cnt.get(e) || 0) + 1); ilBeam(bb, u, e.x, e.y, 1.2, '#fff3b0');
              hit(bb, u, e, 'magic', bb.raw(u, 4, 0, 0.12), '광탄', { splash: true });
            }
          });
        } },
      { id: 'il_s2', tags: ['escape', 'buff'], name: '광신의 날개', cost: 50, cd: 16, range: IL.wR, sfx: 'buff',
        desc: '잠시 동안 이동 속도가 빨라지고 모든 군중제어에 면역이 됩니다(걸려 있던 제어도 풀립니다). 그 동안 구체가 주변 적을 자동 요격해, 적 현재 체력에 비례하는 고정 피해를 줍니다. 도중에 광탄난사를 쓸 수 있습니다.',
        plan: anyIn(IL.wR),
        cast(b, u) {
          ilOrb(b, u, 2); ring(b, u.x, u.y, 10, '#fef9c3'); u.st = u.st.filter(s => !ilCC(s));
          b.buff(u, 'il_wings', IL.wDur, { name: '광신의 날개', mul: { spd: IL.wSpd }, f: { ccImmune: true } });
          const n = Math.floor(IL.wDur / IL.wGap);
          for (let i = 1; i <= n; i++) b.later(i * IL.wGap, bb => {
            if (!u.alive || bb.gone(u) || !u.st.some(s => s.key === 'il_wings')) return;
            const foes = ilFoes(bb, u, IL.wR), used = new Set();
            for (let k = 0; k < Math.min(2, foes.length); k++) {
              const e = ilInt(bb, u, foes, used); if (!e) break; used.add(e);
              const dmg = Math.min(bb.raw(u, 60, 0, 0.7), e.hp * IL.wPct * (e.struct ? 0.5 : 1) + bb.raw(u, 2, 0, 0.05));      // 현재 체력 비례, 상한은 AP 기준
              ilBeam(bb, u, e.x, e.y, 1.6, '#ffffff'); ring(bb, e.x, e.y, 2.5, '#fef9c3');
              hit(bb, u, e, 'true', dmg, '요격포', { noPassive: true, splash: true });
            }
          });
        } }
    ],
    ult: { id: 'il_ult', name: '천공의 광포', tags: ['control', 'heal'], cd: 55, range: IL.uRange, sfx: 'nuke',
      desc: '하늘에서 엄청나게 길고 넓은 빛의 포를 일직선으로 내리그어 피해를 주고, 지나간 자리의 적들을 화상 입힙니다. 빛이 잠시 남아 자신이 그 안에 있으면 체력을 회복합니다. 적이 몰린 선을 고르고, 체력이 낮을수록 빛 안에 들어가는 선을 더 높게 칩니다.',
      plan: (b, u, en) => {
        const foes = sit.foes(b, u).filter(e => !b.hidden(e)); if (!foes.length) return null;
        const hpR = u.hp / u.maxHp; let best = null;
        foes.forEach(a => {
          if (b.dist(u, a) > IL.uRange) return;
          for (let k = 0; k < 16; k++) {
            const ln = ilLine(a, k * Math.PI / 16); let s = 0, n = 0;
            foes.forEach(e => { if (segD(e.x, e.y, ln.x1, ln.y1, ln.x2, ln.y2) <= IL.uW) { s += sit.val(e); n++; } });
            if (segD(u.x, u.y, ln.x1, ln.y1, ln.x2, ln.y2) <= IL.uW) s += (1 - hpR) * 1.4;                                        // 빛에 맞아 회복할 가치
            s *= 1 + nz(u, 'ult') * 0.4;
            if (!best || s > best.s) best = { s, n, t: a, ...ln };
          }
        });
        if (!best || !best.n) return null;
        return best.s > sit.threat(b, u, foes) * (0.5 + (1 - hpR)) ? best : null;
      },
      cast(b, u, pl) {
        const { x1, y1, x2, y2 } = pl; ilOrb(b, u, 3); lock(b, u, 0.5);
        slash(b, x1, y1, x2, y2, 1.5, '#fde68a'); ring(b, (x1 + x2) / 2, (y1 + y2) / 2, 4, '#fde68a');
        const inLine = (e) => segD(e.x, e.y, x1, y1, x2, y2) <= IL.uW;
        b.later(IL.uDelay, bb => {
          if (!u.alive || bb.gone(u) || bb.stunned(u)) return;
          slash(bb, x1, y1, x2, y2, IL.uW * 1.8, '#ffffff'); slash(bb, x1, y1, x2, y2, IL.uW * 1.1, '#fde68a');
          bb.foes(u).filter(inLine).forEach(e => { if (bb.hidden(e)) return; hit(bb, u, e, 'magic', bb.raw(u, 70, 0, 1.15), '천공의 광포', { splash: true, path: true }); if (e.alive) bb.cc(u, e, 'burn', IL.uBurn); });
          if (inLine(u)) bb.heal(u, u, bb.raw(u, 40, 0, 0.6), '광포의 빛');
          for (let i = 1; i <= IL.uTicks; i++) bb.later(i * IL.uTickGap, b2 => {
            if (!u.alive || b2.gone(u)) return;
            slash(b2, x1, y1, x2, y2, IL.uW * 0.8, '#fef3c7');
            b2.foes(u).filter(inLine).forEach(e => { if (!b2.hidden(e)) b2.cc(u, e, 'burn', 1.2, { quiet: true }); });
            if (inLine(u)) b2.heal(u, u, b2.raw(u, 8, 0, 0.1), '광포의 빛');
          });
        });
      } }
  };
  FD.illma.look.float = { amp: 1, ms: 240, sw: 10 };                                                                                    // 부유 외형: 몸이 위아래로 둥실거리고 발밑 그림자는 고정
  FD.illma.looks = { ground: { ...FD.illma.look, float: null, drop: 3 } };                                                              // 지상 외형: 몸을 땅으로 내려 그림

  const NEW = ['crush', 'viser', 'darkknight', 'shadow', 'redhood', 'reaper', 'press', 'jade', 'dark', 'biomachine', 'frost', 'shining', 'steamman', 'itrain', 'grainger', 'angel', 'oba', 'stardust', 'renegade', 'carcer', 'peg', 'breaker', 'astra', 'leon', 'arcaina', 'rumi', 'veir', 'yuna', 'perihelion', 'ordo','nihir', 'maraknae', 'brak', 'illma'];
  NEW.forEach(id => { CONFIG.fighterOrder.push(id); const f = FD[id], R = CONFIG.roles[f.role]; f.icon = R.icon; f.roleName = R.name; });
  Object.values(FD).forEach(f => { if (f.stats.crit === undefined) f.stats.crit = 0; if (f.stats.critDmg === undefined) f.stats.critDmg = 1.5; });     // 도감 표시용 기본값
})();
