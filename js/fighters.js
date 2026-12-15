/* ================================================================== */
/* fighters.js — 파이터 전체 (도우미 · 캐릭터 스탯/스킬 · 속성 효과 · 스프라이트)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. fighter-kit
    2. roster-core-14
    3. roster-mage-guardian
    4. roster-assassin-hunter
    5. element-fx
    6. sprites
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ fighter-kit */
/* ================================================================== */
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


/* ================================================================== */
/* ▼▼ roster-core-14 */
/* ================================================================== */
/* fighters.js — 고정 파이터 14명 (스탯 / 패시브 / 스킬 2 / 궁극기 1)
   스킬 구조: { id, name, cost(마나), cd(초), range, move(이동기 여부), sfx(효과음 종류), desc, plan(b,u,적,아군,strict) → 계획|null, cast(b,u,계획) }
   수치 조절은 각 cast 안의 b.raw(u, 기본, 공격력계수, 주문력계수) 값을 고치면 됩니다. */

(() => {
  const FD = CONFIG.fighters;
  const sq = x => x * x;

  /* ---------- 계획(plan) 도우미 ---------- */
  const { foeIn, anyIn, clusterPick, weakFoe, hit, beam, lineEnd, cone, ring, dashTo } = FKit;
  
  /* ================= 1. 데스카이저 ================= */
  FD.deathkaiser = {
    id: 'deathkaiser', name: '데스카이저', role: 'warrior', color: '#8b5cf6', title: '어둠안개의 흡혈 버서커',
    concept: '"지옥의 압도적인 힘에 무릎을 꿇어라"',
    stats: { hp: 900, mp: 220, aspd: 0.85, spd: 8.2, atk: 52, ap: 0, def: 36, res: 28, ten: 0.10, pen: 0.10, ls: 0.08, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.2, style: { ult: 'open' } },
        look: { res: 2,
      pal: { D: '#0e0716', K: '#1b1030', M: '#2e1a4f', N: '#4a2a7a', T: '#8b5cf6', e: '#ff3b6b', h: '#d6c8ee', S: '#cbbfe0', Y: '#ffd166',
            w: '#f5e1ff', v: '#c084fc', V: '#a855f7', u: '#6d28d9', g: '#a78bfa' },
      rows: [
        '....h..............h............',
        '....hh....DDDD....hh..........w.',
        '.....hDDKKKKKKKKDDh.........wwD.',
        '......DKMMMNNMMMKD.........wwVD.',
        '......DKMMNTTNMMKD........wvTuD.',
        '......DKMDDDDDDMKD.......wvVVuD.',
        '......DKDeeDDeeDKD.......wvTuD..',
        '......DKMDDDDDDMKD......wvVTDD..',
        '......DKMMDSSDMMKD.....wvvVuD...',
        '.......DKKNMMNKKD......wvTuD....',
        '....hDDDDKKTTKKDDDDh..wvvVuD....',
        '...DNNNTDKMMMMKDTNNNDwwvVuD.....',
        '..DKNDDDDKMNNMKDNTTDDwvVuuD.....',
        '.....DMMDKMNTMKDM..DwwvVuD......',
        '.....DMMDMMNTTNMM..DwvTuD.......',
        '.....DMMDDNNTTNNM..wvvuuD.......',
        '.....DMMMDMNNNNhK.wwvVuD........',
        '.....DDMMDMMMMMggKwvVuuD........',
        '......DMMDDMTTMKDgKKKuDD........',
        '......DMMMDDKKKKD.geKKDD........',
        '......DDMMMDDKKYKTNTggKK........',
        '.......DDMMMDDDKDNTNMgg.K.......',
        '........DDMMMMDD.TNTDD.gh.......',
        '.........DDMMMMDKMK.............',
        '....DDDD..DDMMTNTKDDDD..........',
        '......DKMMNDDMNTNK..............',
        '......DKMNNDDDTNTD..............',
        '......DKTNNDDNMKKD..............',
        '......DKMNNDDNgMKD..............',
        '......DNKMMDDMMKND..............',
        '......DKMNNDDNNMKD..............',
        '.....DKKMNNDDNNMKKD.............',
        '....DKNKKMMDDMMKKNKD............',
        '...DKKKKKKKDDKKKKKKKD...........',
        '...DDDDDDDDDDDDDDDDDD...........'],
      weapon: '' },
    passive: { name: '마검', desc: '자신이 만든 어둠안개 위에 서 있으면 안개를 흡수해 체력을 회복합니다. 흡수한 안개는 더 빨리 사라집니다.',
      seek(b, u) { if (u.hp >= u.maxHp * 0.95) return null; let m = null, md = 1e9; for (const z of b.zones) if (z.kind === 'fog' && z.owner === u && z.until > b.t) { const d = Math.hypot(u.x - z.x, u.y - z.y); if (d < md) { md = d; m = z; } } return m && md > m.r * 0.5 && md <= 16 ? { x: m.x, y: m.y, w: 0.6 } : null; },
      tick(b, u) {
        if (b.t % 10) return;
        for (const z of b.zones) if (z.kind === 'fog' && z.owner === u && Math.hypot(u.x - z.x, u.y - z.y) <= z.r) {
          if (b.heal(u, u, 24 + 0.32 * b.eff(u, 'atk'), '마검 흡수') > 0) z.until -= 4;
          break;
        }
      } },
    skills: [
      { id: 'dk_s1', name: '흉살풍', cost: 40, cd: 6, range: 10, sfx: 'aoe', desc: '전방 범위에 피해를 주고 둔화시킵니다. 어둠안개를 생성합니다.',
        plan: foeIn(10),
        cast(b, u, pl) {
          const t = pl.t, d = b.dir(u, t); cone(b, u, t, 13, 1.05, '#8b5cf6');
          b.inCone(b.foes(u), u, t.x, t.y, 13, 1.05).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 30, 0.95), '흉살풍', { splash: true }); b.cc(u, e, 'slow', 1.8, { amt: 0.35 }); });
          const c = b.clampPos(u.x + d.x * 8, u.y + d.y * 8); b.zone({ x: c.x, y: c.y, r: 8, dur: 5, owner: u, kind: 'fog', color: '#7c3aed' });
        } },
      { id: 'dk_s2', tags: ['gapclose', 'zone'], name: '다크다이브', cost: 50, cd: 11, range: 40, move: true, sfx: 'dash', desc: '적절한 위치로 순간이동한 뒤 주변에 피해를 주고 어둠안개를 생성합니다.',
        plan: (b, u, en) => { const p = clusterPick(b, u, en, 40, 9); return p && b.dist(u, p.t) > 10 ? p : null; },
        cast(b, u, pl) {
          const t = pl.t, away = u.team === 0 ? -1 : 1; b.blink(u, t.x + away * 3.5, t.y);
          ring(b, u.x, u.y, 9, '#8b5cf6');
          b.inCircle(b.foes(u), u.x, u.y, 9).forEach(e => hit(b, u, e, 'phys', b.raw(u, 30, 0.75), '다크다이브', { splash: true }));
          b.zone({ x: u.x, y: u.y, r: 9, dur: 5, owner: u, kind: 'fog', color: '#7c3aed' });
        } }
    ],
    ult: { id: 'dk_ult', name: '참수', cd: 34, range: 11, sfx: 'nuke', desc: '전방의 단일 적에게 고정 피해를 주고, 주변의 적들을 공포 상태로 만듭니다.',
      plan: foeIn(11),
      cast(b, u, pl) {
        const t = pl.t; ring(b, t.x, t.y, 14, '#c4b5fd');
        hit(b, u, t, 'true', b.raw(u, 170, 0.95), '참수');
        b.inCircle(b.foes(u), t.x, t.y, 14).filter(e => e !== t).forEach(e => b.cc(u, e, 'fear', 1.7));
      } }
  };

  /* ================= 2. 에일리언 ================= */
  const alienEvolve = (b, u) => {
    if (u.form === 'super') return;
    b.setForm(u, 'super'); u.mem.en = 0; u.mem.endT = b.t + b.sec(14); b.setUlt(u, 100); u.maxHp += 300; u.hp += 300;
    b.buff(u, 'super', 14, { name: '슈퍼 에일리언', mul: { atk: 1.3, ap: 1.1, def: 1.3, res: 1.3, spd: 1.1 },
      f: { onEnd(bb, uu) { bb.setForm(uu, 'normal'); uu.maxHp -= 300; uu.hp = Math.min(uu.hp, uu.maxHp); bb.setUlt(uu, 0); uu.mem.en = 0; } } });
    b.emit({ type: 'skill', slot: 'ult', src: u, name: '코스믹 진화', kind: 'buff', color: '#f472b6' });
  };
  FD.alien = {
    id: 'alien', name: '에일리언', role: 'warrior', color: '#a3e635', title: '우주 진화체',
    concept: '"인간의 유전자는 참으로 비효율적이군."',
    stats: { hp: 780, mp: 260, aspd: 0.9, spd: 7.6, atk: 48, ap: 48, def: 26, res: 26, ten: 0, pen: 0.08, ls: 0, range: 26 },
    basic: { type: 'magic', atk: 0.5, ap: 0.55, proj: 'bolt' }, ai: { backline: true, kite: 14, threat: 0.95, style: { ult: 'open' } },
    form0: 'normal',
  look: {
  hair: '#e2e8f0', skin: '#e2e8f0', body: '#cbd5e1', acc: '#a3e635', res: 2,
  pal: {
    T: '#e2e8f0', D: '#94a3b8', E: '#0b0f1f',          // 회백색 피부 / 피부 그림자 / 눈
    G: '#a3e635', U: '#ecfccb',                        // 라임 에너지 / 에너지 중심광
    A: '#f8fafc', B: '#cbd5e1', C: '#64748b'           // 갑옷 흰색 / 회색 / 어두운 회색
  },
  rows: [
    '..............TTTT..............',
    '.............TTTTTT.............',
    '............TTTTTTTT............',
    '...........TTTTTTTTTT...........',
    '..........TTTTTTTTTTTT..........',
    '..........TEEETTTTEEET..........',
    '..........TEEGETTEGEET..........',
    '..........TTEEETTEEETT..........',
    '...........TTTTTTTTTT...........',
    '............DTTTTTTD............',
    '..............DTTD..............',
    '............CBBBBBBC............',
    '.......CBBBBAAAAAAAABBBBC.......',
    '......CBBBBBAAAAAAAABBBBBC.GG...',
    '......CBBBBCAAGGGGAACBBBBCGUUG..',
    '......DTD.CBAAGGGGAABC.DTDGUUG..',
    '......DTD.CBAGGAAGGABC.DTD.GG...',
    '......TD..CBBAAAAAABBC..DTTT....',
    '......TTT.CCKGGCCGGKCC.TTT......',
    '..........CBBBAAAABBBC..........',
    '.........CAAAAB..BAAAAC.........',
    '.........CAAAAB..BAAAAC.........',
    '.........CBBGBB..BBGBBC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBAAAC..CAAABC.........',
    '.........CBBBBB..BBBBBC.........',
    '........XXCCCCC..CCCCCXX........',
    '.......XXXXKKKK..KKKKXXXX.......'
  ]
},
looks: {
  super: {
    hair: '#be185d', skin: '#fce7f3', body: '#9d174d', acc: '#f472b6', res: 2,
    pal: {
      T: '#fce7f3', D: '#f9a8d4', E: '#2a0a1e',        // 연분홍 피부 / 그림자 / 눈
      Y: '#fde047', P: '#f472b6',                      // 금빛 뿔·코어 / 분홍 하이라이트
      A: '#be185d', B: '#9d174d', C: '#500724',        // 갑옷 주색 / 어두운색 / 가장 어두운색
      G: '#fde047'                                     // 가슴 코어
    },
    rows: [
      '.......YY......YY......YY.......',
      '........YY....YYYY....YY........',
      '.........YY..PYYYYP..YY.........',
      '.........ACBAAPYYPAABCA.........',
      '.........CATTTTTTTTTTAC.........',
      '.........CATEETTTTEETAC.........',
      '.........CAEEYETTEYEEAC.........',
      '.........CATEEETTEEETAC.........',
      '.........BATTTTDDTTTTAB.........',
      '.........CBAATDDDDTAABC.........',
      '....Y.....CBBAADDAABBC.....Y....',
      '....YY....BBCCCCCCCCBB....YY....',
      '..CBAAAAAAAABBCCCCBBAAAAAAAABC..',
      '.CBAAPPAAAAAAABBBBAAAAAAAPPAABC.',
      '.CBAPYPAAAAABBCCCCBBAAAAAPYPABC.',
      '.CBAAPAAAABBAGGGGGGABBAAAAPAABC.',
      '..CBAAATD.CBAAGGGGAABC.DTAAABC..',
      '..CBAAATD.CBPAGGGGAPBC.DTAAABC..',
      '..CBBBATD.CBAAAGGAAABC.DTABBBC..',
      '..CAPPAAC.CBBAAAAAABBC.CAAPPAC..',
      '..CAAAAAC.CCBBAAAABBCC.CAAAAAC..',
      '..CAPPAAC.CKCCGGGGCCKC.CAAPPAC..',
      '..DTTTD.CBAAAPBAABPAAABC.DTTTD..',
      '..PTTTP.CBAAAAABBAAAAABC.PTTTP..',
      '...DTD.CBAAAPAB..BAPAAABC.DTD...',
      '.......CBAAAPAB..BAPAAABC.......',
      '.......CBAAAAAB..BAAAAABC.......',
      '......YYCBPPAAB..BAAPPBCYY......',
      '.......CBAAAAAB..BAAAAABC.......',
      '.......CBAAAPAB..BAPAAABC.......',
      '.......CBAAAAAB..BAAAAABC.......',
      '.......CBAAAAAB..BAAAAABC.......',
      '.......CBAAAAAB..BAAAAABC.......',
      '.....CCBBBBBBBB..BBBBBBBBCC.....',
      '....CCCBBBBBBBB..BBBBBBBBCCC....',
      '....KKKKKKKKKKK..KKKKKKKKKKK....'
    ]
  }
},
    passive: { name: '코스믹 진화', desc: '적에게 피해를 주면 에너지가 충전됩니다. 가득 차면 14초간 슈퍼 에일리언으로 변신하고 궁극기가 활성화됩니다.',
      init(b, u) { u.mem.en = 0; },
      onDealt(b, u, t, res) { if (u.form === 'super') return; u.mem.en = Math.min(100, u.mem.en + res.dealt * 0.14); if (u.mem.en >= 100) alienEvolve(b, u); },
      tick(b, u) { u.gauge = u.form === 'super' ? { label: '슈퍼', val: Math.max(0, u.mem.endT - b.t) / b.sec(14) * 100, max: 100, color: '#f472b6' } : { label: '에너지', val: u.mem.en, max: 100, color: '#a3e635' }; },
      onForm(b, u, form) {
        if (form === 'super') { u.role.range = 7; u.role.kite = 0; u.role.backline = false; u.role.front = true; u.scale = 1.3; u.glow = '#f472b6'; }
        else { u.role.range = 26; u.role.kite = 14; u.role.backline = true; u.role.front = false; u.scale = 1; u.glow = null; }
      } },
    forms: {
      normal: [
        { id: 'al_n1', tags: ['zone', 'peel'], name: '궤도폭격', cost: 45, cd: 9, range: 22, sfx: 'aoe', desc: '자신 주변에 위성을 생성해 7초간 회전시킵니다. 위성에 부딪힌 적이 피해를 입습니다.',
          plan: anyIn(22),
          cast(b, u) {
            b.zone({ x: u.x, y: u.y, r: 9, dur: 7, owner: u, follow: true, kind: 'orbit', color: '#a3e635', every: 0.05, ang: 0, sats: [], hitAt: {},
              onTick(z, bb) {
                z.ang += 0.2; z.sats = [0, 1, 2].map(i => ({ x: z.x + Math.cos(z.ang + i * 2.094) * 9, y: z.y + Math.sin(z.ang + i * 2.094) * 9 }));
                z.sats.forEach((s, i) => bb.foes(u).forEach(e => {
                  const k = e.id + '_' + i; if (Math.hypot(e.x - s.x, e.y - s.y) > 3.4 || (z.hitAt[k] || 0) > bb.t) return;
                  z.hitAt[k] = bb.t + bb.sec(0.9); hit(bb, u, e, 'magic', bb.raw(u, 22, 0, 0.45), '궤도폭격', { splash: true });
                }));
              } });
          } },
        { id: 'al_n2', name: '유성폭격', cost: 40, cd: 5, range: 34, sfx: 'nuke', desc: '에너지 포를 날려 직선상의 적에게 피해를 줍니다.',
          plan: foeIn(34),
          cast(b, u, pl) {
            const e = lineEnd(b, u, pl.t, 36); beam(b, u, e.x, e.y, 3.5, '#a3e635');
            b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => hit(b, u, x, 'magic', b.raw(u, 50, 0, 0.95), '유성폭격', { path: true }));
          } }
      ],
      super: [
        { id: 'al_s1', name: '가중력장', cost: 50, cd: 10, range: 20, sfx: 'debuff', desc: '범위 안의 적이 이동 스킬을 쓰지 못하고 둔화됩니다. 자신은 이동속도가 크게 증가합니다.',
          plan: anyIn(20),
          cast(b, u) {
            b.buff(u, 'gravity_self', 4, { name: '가중력장', mul: { spd: 1.35 } });
            b.zone({ x: u.x, y: u.y, r: 16, dur: 4, owner: u, kind: 'gravity', color: '#c084fc', every: 0.25,
              onTick(z, bb) { bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => { bb.cc(u, e, 'slow', 0.5, { amt: 0.45, quiet: true }); bb.buff(e, 'nodash', 0.5, { name: '이동기 봉인', good: false, f: { noDash: true }, quiet: true }); }); } });
          } },
        { id: 'al_s2', name: '하이퍼버스터', cost: 45, cd: 8, range: 24, move: true, sfx: 'pierce', desc: '짧은 거리를 돌진하며 경로의 적에게 피해를 주고 기절시킵니다.',
          plan: foeIn(24, 6),
          cast(b, u, pl) {
            const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 16, 3); b.slide(u, e.x, e.y);
            b.inLine(b.foes(u), ox, oy, u.x, u.y, 4.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 35, 0.9, 0.3), '하이퍼버스터', { path: true }); b.cc(u, x, 'stun', 1.0); });
          } }
      ]
    },
    ult: { id: 'al_ult', name: '초신성', cd: 30, range: 50, sfx: 'aoe', desc: '[슈퍼 상태 전용] 하늘에서 별을 떨어뜨려 넓은 범위에 피해를 줍니다. 중앙일수록 피해가 커집니다.',
      avail: (b, u) => u.form === 'super', availMsg: '슈퍼 에일리언 상태에서만 사용할 수 있습니다.',
      plan: (b, u, en) => clusterPick(b, u, en, 50, 18),
      cast(b, u, pl) {
        const c = { x: pl.t.x, y: pl.t.y };
        b.zone({ x: c.x, y: c.y, r: 18, dur: 1.4, owner: u, kind: 'warn', color: '#fde047' });
        b.later(1.4, bb => {
          ring(bb, c.x, c.y, 18, '#fde047'); bb.emit({ type: 'star', x: c.x, y: c.y });
          bb.inCircle(bb.foes(u), c.x, c.y, 18).forEach(e => { const k = 1 - 0.5 * Math.min(1, Math.hypot(e.x - c.x, e.y - c.y) / 18); hit(bb, u, e, 'magic', bb.raw(u, 120, 0.2, 1.7) * k, '초신성', { splash: true }); });
        });
      } }
  };

  /* ================= 3. 크로우 ================= */
  /* 크로우 리메이크. 수치(CR)는 키트 데이터이고, 언제 쏠지·어디로 던질지·다시 시전할지는 모두 그때그때의 상황 점수로 고릅니다.
     - 어둠파장: 2번 충전. 쌓인 어둠(스킬 피해 증가)을 기다리는 가치와 지금 쏘는 가치를 비교하고, 충전이 가득 차 있거나 급할수록 바로 씁니다.
     - 허상: 다시 시전하면 무기 자리로 순간이동합니다. 순간이동으로 얻을 피해·위험 회피·접근 가치와 지금 자리에 머무는 가치를 비교해, 안 쓸 수도 있습니다(엔진 recast 판단 위에서).
     - 선택의 정확도는 선수 능력치(u.sq.pick/combo)가 정합니다. 언제 쓸지는 엔진(worth/intentVerdict/tryRecast)이 정하고 plan 은 그 판단을 우회하지 않습니다. */
  const CR = { cap: 20, per: 0.05, ch: 2, rech: 6, slow: 1.5, slowAmt: 0.3, s1R: 26, line: 28, w: 4, s2R: 26, s2Len: 24, s2Rad: 8, win: 4.5, hellDur: 8, hellSpd: 1.25, hellLs: 0.35, hellRng: 3, hellArea: 1.3, hellRaw: 10, hellAp: 0.3 };      // 어둠 상한·중첩당 스킬 피해 · 어둠파장 충전 수/충전 시간/둔화(초·비율)/사거리/길이/폭 · 허상 사거리/길이/순간이동 반경/재시전 유예 · 지옥의 추종자 지속/이속배율/생명력흡수/기본공격 사거리 증가/스킬 범위 배율/추가 마법 피해
  const crNq = (u, k) => (u.sq ? u.sq[k] : 0.5), crNz = (u, k) => (Math.random() * 2 - 1) * (1 - crNq(u, k));          // 선수 판단 품질 / 낮을수록 커지는 오판
  const crSit = FKit.sit, crCc = u => (u.mem.cc === undefined ? CR.ch : u.mem.cc), crX = (b, u) => (b.has(u, 'hell') ? CR.hellArea : 1);
  /* 표적 점수: 가치(체력 낮음·후열) + 아군을 누르는 정도 + 경로에 걸리는 적 − 거리. 조준 품질이 낮으면 점수 폭만큼 흔들림 */
  const crPick = (b, u, L, range, extra) => {
    const R = L.map(e => { const rg = (e.role && e.role.range) || 6; return { e, s: crSit.val(e) + 0.3 * b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length - b.dist(u, e) / (range * 2) + (extra ? extra(e) : 0) }; });
    if (!R.length) return null;
    const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += crNz(u, 'pick') * sp; });
    return R.reduce((a, r) => (r.s > a.s ? r : a));
  };
  FD.crow = {
    id: 'crow', name: '크로우', role: 'warrior', color: '#6d28d9', title: '낫을 든 어둠의 추적자',
    concept: '\"어둠에 찢겨저 죽어라\"',
    stats: { hp: 980, mp: 230, aspd: 1.05, spd: 9.4, atk: 63, ap: 34, def: 28, res: 24, ten: 0.10, pen: 0.12, ls: 0.05, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.9, style: { ult: 'open' } },
        look: { res: 2,
      pal: { A: '#3f3f52', a: '#6b6b85', k: '#05040a', r: '#ef4444', R: '#7f1d1d', c: '#1f1b2e', C: '#2e2842', D: '#26222f', S: '#4b4552', g: '#9ca3af', x: '#cbd5e1',
            X: '#475569', K: '#2a2230', W: '#e2e8f0', v: '#7c3aed', V: '#4c1d95', P: '#1e1b4b', B: '#14121c', N: '#3b1d6e', u: '#a78bfa' },
      rows: [
        '................................',
        '................................',
        '..............aaaa......u.......',
        '............AAaaaaAA............',
        '...........AAAAaaAAAA...........',
        '...........AAXXXXXXAA...........',
        '..........XAkkkaakkkAX..........',
        '..........XrrrkaakrrrX..........',
        '..........XaRRkaakRRaX..V.......',
        '..........XakkkaakkkaX..........',
        '....u...V.AakkkaakkkaA.AAA......',
        '.......AA.cckkkkkkkkaaaaaaaa....',
        '...VaaaaaaaCCCCCCCCCAAXXXXXAA...',
        '..V.AXXXXXXACccCccCcAXXXgXXXA...',
        '....AXXgXXXAccccccccAXXXXXXXA...',
        'u...ADDDXXXASSDDDSSSAAXXXXXAA...',
        '...aaaaDXAASSSCCCCSSDAAADDDA....',
        '...SSSSDANDDSSCCCCSDDDAaDDaaaa..',
        '...SSSSDNNDDDSCCCCDDDDAADDSSSS..',
        '...XXXXNNNNaaDSSSDDaa.NNDDSSSS..',
        '...XXXXNNNNDDSSSSSDDD.NNNDXXXX..',
        '.....NNNNN.aaSSSSSSaaVNNNNXXXX..',
        '.....NNNNN.DSSSDSSSDD..NNN......',
        '.....NNNNN.SSSDDDSSSD..NNNN.....',
        '.u..NNNNNNSSSSxXxxSSSSNNNNN..v..',
        '....NNNNNNSSSSxxXxSSSSNNNNN.....',
        '....NNNNNN.PPPPPPPPPP.NNNNNN....',
        '....NNNNNN.PPPPPPPPPP.NNNNNN....',
        '.v..NNNNNN.PPPPPPPPPP.NNNNNN....',
        '...NNNNNNN.AaAAPPAaAA.NNNNVN....',
        '...NNVNNNN.AAAAPPAAAA......V....',
        '.V.NVNN....PPPP.VPPPP...........',
        '...VNNV....PPPP..PPPP..V......V.',
        '..........SSSSSSSSSSSS..........',
        '..........BBBBBBBBBBBB..........',
        '..........BBBBBBBBBBBB..........'],
            weapon: '4,-3,v;5,-3,v;21,-3,v;22,-3,v;4,-2,W;5,-2,W;21,-2,W;22,-2,W;2,-1,K;3,-1,W;4,-1,X;5,-1,x;6,-1,W;20,-1,W;21,-1,x;22,-1,X;23,-1,W;24,-1,K;25,-1,K;1,0,X;2,0,W;3,0,X;4,0,x;5,0,x;6,0,x;7,0,W;19,0,W;20,0,x;21,0,x;22,0,x;23,0,X;24,0,W;25,0,X;0,1,X;2,1,X;3,1,x;7,1,W;19,1,W;23,1,x;24,1,X;25,1,K;26,1,X;-1,2,x;2,2,x;3,2,K;6,2,x;7,2,x;19,2,x;20,2,x;24,2,x;25,2,K;27,2,x;2,3,K;3,3,K;7,3,v;19,3,v;24,3,K;25,3,K;2,4,g;3,4,K;24,4,g;25,4,K;2,5,K;3,5,K;24,5,K;25,5,K;2,6,K;3,6,K;24,6,K;25,6,K;2,7,K;3,7,K;24,7,K;25,7,K;2,8,g;3,8,K;24,8,g;25,8,K;2,9,K;3,9,K;24,9,K;25,9,K;2,10,K;3,10,K;24,10,K;25,10,K;2,17,K;3,17,K;24,17,K;25,17,K;2,18,K;3,18,K;24,18,K;25,18,K;2,19,K;3,19,K;24,19,K;25,19,K;2,20,g;3,20,K;24,20,g;25,20,K;2,21,K;3,21,K;24,21,K;25,21,K;2,22,K;3,22,K;24,22,K;25,22,K;2,23,K;3,23,K;24,23,K;25,23,K;2,24,g;3,24,K;24,24,g;25,24,K;2,25,K;3,25,K;24,25,K;25,25,K;2,26,K;3,26,K;24,26,K;25,26,K;2,27,K;3,27,K;24,27,K;25,27,K;2,28,x;3,28,x;24,28,x;25,28,x;2,29,x;24,29,x' },
    passive: { name: '어둠의 흐름', desc: '기본 공격할 때마다 스킬 피해량이 5%씩 증가합니다(최대 20중첩). 스킬을 쓰면 초기화됩니다(어둠파장은 소모한 중첩의 절반을 돌려받음).',
      init(b, u) { u.mem.n = 0; u.mem.cc = CR.ch; u.mem.cn = 0; },
      onBasic(b, u) { if (!b.has(u, 'hell')) u.mem.n = Math.min(CR.cap, u.mem.n + 1); },
      skillMul(b, u) { return 1 + CR.per * u.mem.n; },
      onSkill(b, u, sk) { if (b.has(u, 'hell')) { u.mem.n = CR.cap; return; } u.mem.n = sk.id === 'cr_s1' ? (u.mem.refund || 0) : 0; u.mem.refund = 0; },
      onDealt(b, u, t, res, o) {                                              // 지옥의 추종자 중: 스킬·기본 공격마다 추가 마법 피해
        if (!b.has(u, 'hell') || !o || o.crowEx || !(o.skill || o.basic) || !t || !t.alive) return;
        b.deal(u, t, { type: 'magic', raw: b.raw(u, CR.hellRaw, 0, CR.hellAp), via: '지옥의 까마귀', splash: true, crowEx: true });
      },
      tick(b, u) {
        const m = u.mem, hell = b.has(u, 'hell');
        if (hell) u.mem.n = CR.cap;
        if (crCc(u) < CR.ch) {                                                // 어둠파장 충전
          if (!m.cn) m.cn = b.t + b.sec(CR.rech);
          else if (b.t >= m.cn) { m.cc = crCc(u) + 1; m.cn = m.cc < CR.ch ? b.t + b.sec(CR.rech) : 0; }
        }
        if (m.wp && b.t >= m.wpEnd) { m.wp = null; m.wz = null; }             // 허상 무기가 사라짐
        if (hell && m.baseR == null) { m.baseR = u.role.range; u.role.range = m.baseR + CR.hellRng; }
        else if (!hell && m.baseR != null) { u.role.range = m.baseR; m.baseR = null; if (u.glow === '#7c3aed') u.glow = null; }
        if (hell && b.t % 2 === 0) {                                          // 주변으로 발산되는 어둠 까마귀
          const a = Math.random() * 6.283, d = 5 + Math.random() * 8, x = u.x + Math.cos(a) * d, y = u.y + Math.sin(a) * d;
          b.emit({ type: 'beam', x1: u.x, y1: u.y, x2: x, y2: y, w: 1.2, color: '#4c1d95' }); if (b.t % 6 === 0) ring(b, x, y, 1.6, '#7c3aed');
          if (b.t % 20 === 0) ring(b, u.x, u.y, 9 * CR.hellArea, '#6d28d9');
        }
        u.gauge = { label: '어둠 ' + m.n + ' · 장전 ' + crCc(u), val: m.n, max: CR.cap, color: hell ? '#c4b5fd' : '#a78bfa' };
      } },
    skills: [
      { id: 'cr_s1', name: '어둠파장', cost: 40, cd: 0.6, range: 26, sfx: 'nuke', avail: (b, u) => crCc(u) > 0, desc: '어둠을 날려 직선상의 적에게 피해를 주고 둔화시킵니다. 2번까지 충전되어 연속으로 쓸 수 있고, 적중 시 소모한 중첩의 절반을 돌려받습니다. 쌓인 어둠이 클수록 피해가 크지만, 충전이 가득 차 있거나 급하면 기다리지 않고 씁니다.',
        plan: (b, u, en) => {
          const X = crX(b, u), foes = en.filter(e => !b.hidden(e)), ns = foes.filter(e => !e.struct), c = foes.filter(e => b.dist(u, e) <= CR.s1R * X); if (!c.length) return null;
          const best = crPick(b, u, c, CR.s1R * X, e => { const ex = lineEnd(b, u, e, CR.line * X); return b.inLine(ns, u.x, u.y, ex.x, ex.y, CR.w * X).reduce((s, x) => s + crSit.val(x), 0) * 0.5; }); if (!best) return null;
          const hpR = u.hp / u.maxHp, now = 1 + CR.per * u.mem.n, full = 1 + CR.per * CR.cap;
          const urgency = crCc(u) >= CR.ch ? 1 : Math.max(Math.min(1, crSit.pressed(b, u, ns) * 0.5), 1 - hpR, best.e.hp < best.e.maxHp * 0.5 ? 0.6 : 0);      // 충전이 가득 차면 낭비하지 않음
          return now / full * (1 + urgency) * (1 + crNz(u, 'combo') * 0.3) >= 1 ? { t: best.e } : null;                                            // 지금 쏘는 가치 vs 어둠을 더 쌓고 쏘는 가치
        },
        cast(b, u, pl) {
          const X = crX(b, u), e = lineEnd(b, u, pl.t, CR.line * X); beam(b, u, e.x, e.y, CR.w * X, '#7c3aed');
          const hs = b.inLine(b.foes(u), u.x, u.y, e.x, e.y, CR.w * X);
          hs.forEach(x => { hit(b, u, x, 'magic', b.raw(u, 38, 0.25, 0.75), '어둠파장', { path: true }); if (x.alive && !x.struct) b.cc(u, x, 'slow', CR.slow, { amt: CR.slowAmt }); });
          u.mem.refund = hs.length ? Math.floor(u.mem.n / 2) : 0; u.mem.cc = Math.max(0, crCc(u) - 1); if (!u.mem.cn) u.mem.cn = b.t + b.sec(CR.rech);
        } },
      { id: 'cr_s2', name: '허상', cost: 45, cd: 9, range: 26, move: true, sfx: 'dash', desc: '무기를 던져 직선상의 적에게 피해를 주고, 무기를 그 자리에 남깁니다. 잠시 안에 다시 시전하면 무기가 있는 곳으로 순간이동해 주변에 피해를 줍니다. 다시 시전할지는 순간이동의 이득(피해·위험 회피·접근)과 지금 자리의 가치를 비교해 정합니다.',
        plan: (b, u, en) => {
          const X = crX(b, u), foes = en.filter(e => !e.struct && !b.hidden(e)), c = foes.filter(e => { const d = b.dist(u, e); return d <= CR.s2R * X && d >= 8; }); if (!c.length) return null;
          const best = crPick(b, u, c, CR.s2R * X, e => { const ex = lineEnd(b, u, e, CR.s2Len * X); return b.inLine(foes, u.x, u.y, ex.x, ex.y, 4 * X).reduce((s, x) => s + crSit.val(x), 0) * 0.4; }); return best ? { t: best.e } : null;
        },
        cast(b, u, pl) {
          const X = crX(b, u), ox = u.x, oy = u.y, e = lineEnd(b, u, pl.t, CR.s2Len * X); beam(b, u, e.x, e.y, 4 * X, '#c4b5fd');
          b.inLine(b.foes(u), ox, oy, e.x, e.y, 4 * X).forEach(x => hit(b, u, x, 'phys', b.raw(u, 32, 0.75), '허상', { path: true }));
          u.mem.wp = { x: e.x, y: e.y }; u.mem.wpEnd = b.t + b.sec(CR.win); ring(b, e.x, e.y, 3, '#a78bfa');
          u.mem.wz = b.zone({ x: e.x, y: e.y, r: 3, dur: CR.win, owner: u, kind: 'fog', color: '#7c3aed', every: 0.5, onTick(z, bb) { if (!u.alive || !u.mem.wp) { z.until = bb.t; return; } ring(bb, z.x, z.y, 3, '#a78bfa'); } });
          return { recast: CR.win };
        },
        recast: { move: true,
          plan: (b, u, en) => {
            const wp = u.mem.wp; if (!wp) return null;
            const X = crX(b, u), rad = CR.s2Rad * X, foes = en.filter(e => !e.struct && !b.hidden(e)), hpR = u.hp / u.maxHp, rg = (u.role && u.role.range) || 6;
            const go = foes.filter(e => b.dist(e, wp) <= rad).reduce((s, e) => s + crSit.val(e), 0);                             // 순간이동 폭발로 맞힐 가치
            const stay = foes.filter(e => b.dist(u, e) <= rg + 2).reduce((s, e) => s + crSit.val(e), 0);                           // 지금 자리에서 계속 싸울 가치
            const esc = Math.max(0, crSit.threat(b, u, foes) - crSit.threat(b, wp, foes)) * (1.2 - hpR);                           // 위험 회피 가치(체력이 낮을수록 큼)
            const tg = u.target && u.target.alive ? u.target : null, gap = tg ? Math.max(0, b.dist(u, tg) - b.dist(wp, tg)) / CR.s2Len : 0;      // 표적에 가까워지는 가치
            if ((go + esc + gap + 0.2) * (1 + crNz(u, 'combo') * 0.4) <= stay) return null;
            const near = foes.reduce((a, e) => (!a || b.dist(e, wp) < b.dist(a, wp) ? e : a), null); return { t: near || tg };
          },
          cast(b, u) {
            const wp = u.mem.wp, X = crX(b, u), rad = CR.s2Rad * X; u.mem.wp = null; if (u.mem.wz) { u.mem.wz.until = b.t; u.mem.wz = null; } if (!wp) return;
            b.blink(u, wp.x, wp.y); ring(b, u.x, u.y, rad, '#7c3aed');
            b.inCircle(b.foes(u), u.x, u.y, rad).forEach(x => hit(b, u, x, 'phys', b.raw(u, 30, 0.65), '허상 · 순간이동', { splash: true }));
          } } }
    ],
    ult: { id: 'cr_ult', name: '지옥의 추종자', cd: 36, range: 16, sfx: 'buff', desc: '8초간 주변으로 어둠 까마귀가 발산됩니다. 이 동안 어둠 중첩이 최대로 유지되고 스킬을 써도 사라지지 않으며, 이동속도·생명력 흡수·기본 공격 사거리·스킬 범위가 상승하고, 스킬이나 기본 공격마다 추가 마법 피해를 줍니다.',
      plan: anyIn(16),
      cast(b, u) {
        u.mem.n = CR.cap; b.buff(u, 'hell', CR.hellDur, { name: '지옥의 추종자', add: { ls: CR.hellLs }, mul: { spd: CR.hellSpd }, f: { hell: true } }); u.glow = '#7c3aed';
        ring(b, u.x, u.y, 12, '#6d28d9'); ring(b, u.x, u.y, 7, '#a78bfa');
        for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, x = u.x + Math.cos(a) * 12, y = u.y + Math.sin(a) * 12; b.emit({ type: 'beam', x1: u.x, y1: u.y, x2: x, y2: y, w: 1.6, color: '#4c1d95' }); ring(b, x, y, 2, '#7c3aed'); }
      } }
  };

  /* ================= 4. 검성 ================= */
  /* 영혼검 리메이크. 수치(SS)는 키트 데이터이고, 막아낼지·어디로 꿰뚫을지·어디를 벨지는 모두 그때그때의 상황 점수로 고릅니다.
     - 영혼: 맞히고 맞을수록 차고(스킬 피해 비례 회복), 가득 차면 영혼검 상태. 기본 공격이 스킬 피해로 취급되고 서서히 영혼이 닳아 끝납니다.
     - 막아내기: 모든 피해를 막고(preHit) 그 피해를 공격자에게 그대로 되돌립니다. 쓸지는 들어올 피해 예상량으로 판단합니다.
     - 선택의 정확도는 선수 능력치(u.sq.combo/pick/ult)가 정합니다. 언제 쓸지는 엔진(worth/intentVerdict)이 정하고 plan 은 그 판단을 우회하지 않습니다. */
  const SS = { gain: 2.5, gainK: 70, gainMax: 14, hurtK: 0.4, parry: 8, decay: 1.2, drain: 10, heal: 0.35, aspdUp: 1.1, guard: 1.2, cd2: 7, cdCut: 0.5, reach: 16, reachSoul: 26, half: 0.9, halfSoul: 1.35 };      // 영혼 획득(기본/피해비례/최대)·피격 배율·막아내기 보너스·평시 감소/영혼검 소모(초당)·회복률·공속·막아내기 시간·꿰뚫기 쿨·쿨 감소율·비검만월 거리/각도(평시·영혼검)
  const ssSit = FKit.sit;
  const ssNq = (u, k) => (u.sq ? u.sq[k] : 0.5), ssNz = (u, k) => (Math.random() * 2 - 1) * (1 - ssNq(u, k));          // 선수 판단 품질 / 낮을수록 커지는 오판
  const ssOn = u => u.st.some(s => s.key === 'soul');
  const ssFill = (u, a) => { u.mem.soul = Math.min(100, (u.mem.soul || 0) + a); };
  FD.swordsaint = {
    id: 'swordsaint', name: '검성', role: 'warrior', color: '#e2e8f0', title: '일본도의 달인',
    concept: '\"나의 영혼을 담아...\"',
    stats: { hp: 900, mp: 180, aspd: 1.25, spd: 8.0, atk: 54, ap: 0, def: 32, res: 24, ten: 0.10, pen: 0.08, ls: 0, range: 6.5 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.1, style: { ult: 'open' } },
    look: {
  pal: { K: '#151a2b', G: '#46536b', B: '#2a3142', A: '#b3262e', L: '#161b27', R: '#ff3b3b', S: '#f1d9c0' },
  rows: [
    '...Y..KK..Y.....',
    '...YKGGGGKY.....',
    '..KKKKKKKKKK....',
    '...KSESSESK.....',
    '...KRRRRRRK.....',
    '..KKGGGGGGKK....',
    '.XXXBBGGBBXXX...',
    '.AXABBGGBBAXA...',
    '.SKXBAAAABXKS...',
    '..XBGGGGGGBX....',
    '..AAAAYYAAAA....',
    '.XBBXBBBBXBBX...',
    '..BGBXBBXBGB....',
    '...LLL..LLL.....',
    '...XXL..LXX.....',
    '..KKKK..KKKK....'
  ],
  weapon: '11,-2,W;11,-1,X;11,0,W;11,1,X;11,2,W;11,3,X;11,4,W;10,5,Y;11,5,Y;12,5,Y;11,6,K;11,7,K;11,8,Y'
},
    passive: { name: '영혼검', desc: '스킬로 준 피해의 35%만큼 체력을 회복합니다. 적을 맞히고 맞을수록 영혼이 차오르고, 가득 차면 검에 영혼이 깃들어 기본 공격이 스킬 피해로 취급됩니다(회복 포함). 영혼은 서서히 줄어들고, 영혼검 상태에서는 더 빠르게 소모되어 끝납니다.',
      onDealt(b, u, t, res, o) {
        if (res.dealt <= 0) return;
        if (o.skill) b.heal(u, u, res.dealt * SS.heal, '영혼검');
        if (!ssOn(u)) ssFill(u, Math.min(SS.gainMax, SS.gain + res.dealt / u.maxHp * SS.gainK));
      },
      onHurt(b, u, src, res) { if (res.dealt > 0 && !ssOn(u)) ssFill(u, Math.min(SS.gainMax, SS.gain + res.dealt / u.maxHp * SS.gainK) * SS.hurtK); },
      /* 막아내기: 들어오는 피해를 모두 막고, 막은 피해를 공격자에게 그대로 돌려줍니다(지속 피해·이미 튕겨진 피해는 막기만 함) */
      preHit(b, u, rest, src, o) {
        if (!u.st.some(s => s.key === 'ss_guard')) return rest;
        if (src && src !== u && src.alive && !src.struct && !o.dot && !o.reflected && rest > 0) {
          ring(b, u.x, u.y, 3.5, '#e2e8f0'); beam(b, u, src.x, src.y, 1.6, '#e2e8f0'); ssFill(u, SS.parry);
          b.deal(u, src, { type: 'true', raw: rest, via: '막아내기 · 반사', skill: true, reflected: true, noLeech: true });
        }
        b.emit({ type: 'attack', src, dst: u, hit: true, dmg: 0, blocked: true, dtype: o.type, via: o.via });
        return 0;
      },
      tick(b, u) {
        const m = u.mem, on = ssOn(u), dt = 1 / b.sec(1); m.soul = m.soul || 0;
        if (!on && m.soul >= 100) { b.buff(u, 'soul', 60, { name: '영혼검', mul: { aspd: SS.aspdUp }, f: { basicAsSkill: true } }); u.glow = '#e2e8f0'; ring(b, u.x, u.y, 7, '#e2e8f0'); }
        else if (on) { m.soul -= SS.drain * dt; if (m.soul <= 0) { m.soul = 0; u.st = u.st.filter(s => s.key !== 'soul'); u.glow = null; ring(b, u.x, u.y, 5, '#94a3b8'); } }
        else m.soul = Math.max(0, m.soul - SS.decay * dt);
        u.gauge = { label: ssOn(u) ? '영혼검' : '영혼', val: m.soul, max: 100, color: ssOn(u) ? '#f8fafc' : '#94a3b8' };
      } },
    skills: [
      { id: 'ss_s1', name: '막아내기', cost: 30, cd: 8, range: 12, sfx: 'shield', desc: '1.2초간 모든 공격을 막아내 튕겨냅니다. 튕겨낸 공격은 공격자에게 그대로 피해를 줍니다. 사거리 안 적이 낼 피해(최근 받은 피해 포함)가 클수록 가치가 커집니다.',
        plan: (b, u, en) => {
          const foes = en.filter(e => !e.struct && !b.hidden(e)), reach = foes.filter(e => b.dist(u, e) <= ((e.role && e.role.range) || 6) + 2); if (!reach.length) return null;
          const est = reach.reduce((s, e) => s + b.raw(e, 0, e.f.basic.atk, e.f.basic.ap) * b.eff(e, 'aspd'), 0) * SS.guard;      // 지금 사거리 안 적들의 가드 시간 동안 예상 피해
          const h = u.dmgHist || []; let rec = 0; for (let i = 0; i < h.length; i += 2) if (b.t - h[i] < b.sec(1.5)) rec += h[i + 1];            // 최근 1.5초에 실제로 받은 피해
          const inc = Math.max(est, rec / 1.5 * SS.guard), hpR = u.hp / u.maxHp;
          return inc * 2 * (1 + ssNz(u, 'combo') * 0.6) > u.hp * 0.1 * (0.5 + hpR) ? {} : null;                                          // 막는 피해 + 되돌리는 피해 vs 내 체력(낮을수록 민감)
        },
        cast(b, u) { b.buff(u, 'ss_guard', SS.guard, { name: '막아내기' }); ring(b, u.x, u.y, 4, '#e2e8f0'); } },
      { id: 'ss_s2', name: '꿰뚫기', cost: 40, cd: SS.cd2, range: 26, move: true, sfx: 'pierce', desc: '앞으로 돌진하며 경로상의 적에게 피해를 줍니다. 영혼검 상태에서 쓰면 남은 영혼에 비례해 쿨타임이 줄어듭니다. 경로에 적이 많이 걸리고 멀리 떨어진 표적일수록 가치가 커집니다.',
        plan: (b, u, en) => {
          const foes = en.filter(e => !e.struct && !b.hidden(e)), cs = foes.filter(e => { const d = b.dist(u, e); return d <= 26 && d >= 6; }); if (!cs.length) return null;
          const R = cs.map(e => {
            const ex = dashTo(b, u, e, 22, -4), hits = b.inLine(foes, u.x, u.y, ex.x, ex.y, 4);
            return { e, s: hits.reduce((s, x) => s + ssSit.val(x), 0) + (b.dist(u, e) > ((u.role && u.role.range) || 6.5) + 2 ? 0.5 : 0) + (e === u.target ? 0.3 : 0) };
          }), sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
          R.forEach(r => { r.s += ssNz(u, 'pick') * sp; });
          return { t: R.reduce((a, r) => (r.s > a.s ? r : a)).e };
        },
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 22, -4); b.slide(u, e.x, e.y);
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 4).forEach(x => hit(b, u, x, 'phys', b.raw(u, 45, 1.0), '꿰뚫기', { path: true }));
          return ssOn(u) ? { cd: SS.cd2 * (1 - SS.cdCut * Math.max(0, Math.min(1, (u.mem.soul || 0) / 100))) } : {};
        } }
    ],
    ult: { id: 'ss_ult', name: '비검만월', cd: 34, range: SS.reach, sfx: 'nuke', desc: '전방을 크게 베어 피해를 줍니다. 영혼검 상태에서는 더 멀리, 더 넓은 범위를 벱니다. 많은 적이 부채꼴 안에 들어오는 방향을 고릅니다.',
      plan: (b, u, en) => {
        const foes = en.filter(e => !b.hidden(e)), on = ssOn(u), rg = on ? SS.reachSoul : SS.reach, hf = on ? SS.halfSoul : SS.half;
        const R = foes.filter(e => b.dist(u, e) <= rg).map(e => ({ e, s: b.inCone(foes.filter(x => !x.struct), u, e.x, e.y, rg, hf).reduce((s, x) => s + ssSit.val(x), 0) })).filter(r => r.s > 0); if (!R.length) return null;
        const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
        R.forEach(r => { r.s += ssNz(u, 'ult') * sp; });
        return { t: R.reduce((a, r) => (r.s > a.s ? r : a)).e };
      },
      cast(b, u, pl) {
        const on = ssOn(u), rg = on ? SS.reachSoul : SS.reach, hf = on ? SS.halfSoul : SS.half, t = pl.t;
        FKit.lock(b, u, 0.4); cone(b, u, t, rg, hf, on ? '#f8fafc' : '#cbd5e1'); ring(b, u.x, u.y, 4, '#e2e8f0');
        b.inCone(b.foes(u), u, t.x, t.y, rg, hf).forEach(e => { if (!b.hidden(e)) hit(b, u, e, 'phys', b.raw(u, 85, 1.5), '비검만월', { splash: true }); });
      } }
  };

  /* ================= 5. 사르코자 ================= */
  FD.sarcoza = {
    id: 'sarcoza', name: '사르코자', role: 'warrior', color: '#4ade80', title: '독기의 뱀전사',
    concept: '"독기...중독...살육!!"',
    stats: { hp: 1020, mp: 240, aspd: 0.95, spd: 8.2, atk: 58, ap: 50, def: 30, res: 30, ten: 0.10, pen: 0.08, ls: 0, range: 6.5 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.0, style: { ult: 'open' } },
    look: { res: 2,
      pal: { D: '#0b2e1a', G: '#15803d', g: '#4ade80', l: '#86efac', a: '#1f4d36', P: '#6d28d9', y: '#facc15', k: '#052e16', K: '#052e16',
            w: '#ffffff', r: '#ef4444', x: '#94a3b8', X: '#e2e8f0', b: '#3b3b2f', q: '#6b6b55' },
      rows: [
        'Xx..........DDDDDDDD............',
        'xDXD......DDGGGGGGGGDD..........',
        '.XqxD...DDGGggggggggGGDD........',
        '.DxqbDDDGGggGGggggGGggGGDD......',
        '..DqqbDGggyyGggggggGyyggGGD.....',
        '..DDqqbDggkyGggggggGykggGGD.....',
        '...DbqqbDgggGgGggGgGgggGGGD.....',
        '....DbqqbDGwGGggggGGwGGGGD......',
        '.....DbqqbDwrKKKKKKrwDGGD.......',
        '......DbqqbGGGGGGGGGGDD.........',
        '...DDDDDbqqbGggggggGGDDDDDDDD...',
        '..DGGgggDbqqbgPggPggGDDGgggGGD..',
        '..DGgGGGGDbDDDDDgGgPgGDGgGGGDD..',
        '..DGggGGGGDqGgGggPGggGDGGGGGDD..',
        '...DGGDDGGGDgGgDGgGgPgGGGGGDD...',
        '...DDDDDDDDGGgGbDgPGgGGGGGDDD...',
        '....DGGGgGgDDDDDDDDDDGGGGDDD....',
        '....DGgGGPgGgDbqqGgGGGGDDgGD....',
        '.....DGGgGgGgGDbqgGgGGDDGGw.....',
        '.....DGgGgGgGgGDbGgGDDDxXXD.....',
        '...........DDgggDDDDD.xxxX......',
        '..........DGDGGGGDbqqgxxxXX.w...',
        '..........DPDgggggDxxxxxxxXX....',
        '.........DPGDGGGGGxxxxggxxXX....',
        '.........PaaDggggggxxxxgxxxXXw..',
        '....DDGGPaGGDGGGGwXDxxxxgxxx....',
        '..GGaGGPGGaaDggggggDGxxxxxxxX.w.',
        '.GGaGGaDaaGGDGGGGGGwXaxxxxxxx.X.',
        'GGaGD.DaGGaaDggggggDGGaxxxgxxX..',
        'GaGD.DGGaaGGDGGGGGGDawXGxxxgxX..',
        'aGG..DaaGGaaDggggggDGGaaGDxxxxXX',
        'GGaDDaGGaaGGDGGGGGGDaaGGwXxxxgX.',
        'GaGGDGaaGGaaDggggggDGGaPGaGDxgxX',
        '.GGDaaGGaaGPDGGGGGGDaaPGaGwXDxgX',
        '..DaGGaaGGPaDggggggDGPaaGGaGGDgX',
        '..DGaaGGaPGGDGGGGGGDPaGGGaGGawXD'],
      weapon: '' },
    passive: { name: '중독', desc: '중독 상태의 적에게 피해를 주면 준 피해의 20%만큼 체력을 회복합니다.',
      onDealt(b, u, t, res) { if (res.dealt > 0 && t.st.some(s => s.key === 'poison')) b.heal(u, u, res.dealt * 0.2, '중독 흡수'); } },
    skills: [
      { id: 'sa_s1', name: '독기방출', cost: 40, cd: 7, range: 11, sfx: 'aoe', desc: '주변에 독기를 방출합니다. 맞은 적은 중독됩니다.',
        plan: anyIn(11),
        cast(b, u) { ring(b, u.x, u.y, 12, '#4ade80'); b.inCircle(b.foes(u), u.x, u.y, 12).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 28, 0, 0.6), '독기방출', { splash: true }); b.cc(u, e, 'poison', 4.5); }); } },
      { id: 'sa_s2', name: '크로스포이즌', cost: 45, cd: 9, range: 22, move: true, sfx: 'charge', desc: '전방으로 도약해 내리찍어 피해를 줍니다. 중독된 적에게는 치명타 피해(×1.6)를 줍니다.',
        plan: foeIn(22, 7),
        cast(b, u, pl) {
          const e = dashTo(b, u, pl.t, 17, 3); b.slide(u, e.x, e.y); ring(b, u.x, u.y, 7, '#4ade80');
          b.inCircle(b.foes(u), u.x, u.y, 7).forEach(x => { const p = x.st.some(s => s.key === 'poison'); hit(b, u, x, 'phys', b.raw(u, 50, 0.95) * (p ? 1.6 : 1), '크로스포이즌', { splash: true, crit: p }); });
        } }
    ],
    ult: { id: 'sa_ult', name: '뱀의 늪', cd: 38, range: 16, sfx: 'aoe', desc: '6초간 주변을 늪으로 만들어 적에게 초당 피해를 주고 중독시키며 이동 스킬을 봉인합니다.',
      plan: anyIn(16),
      cast(b, u) {
        b.zone({ x: u.x, y: u.y, r: 18, dur: 6, owner: u, kind: 'swamp', color: '#16a34a', every: 0.5,
          onTick(z, bb) { bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 14, 0, 0.35), '뱀의 늪', { splash: true, dot: true }); bb.cc(u, e, 'poison', 1.2, { quiet: true }); bb.buff(e, 'nodash', 0.7, { name: '이동기 봉인', good: false, f: { noDash: true }, quiet: true }); }); } });
      } }
  };

  /* ================= 6. 워리어 ================= */
  FD.warrior = {
    id: 'warrior', name: '워리어', role: 'warrior', color: '#f59e0b', title: '정직한 대검 전사',
    concept: '"정의로움은 가장 큰 가치이지."',
    stats: { hp: 940, mp: 160, aspd: 0.8, spd: 7.6, atk: 61, ap: 0, def: 40, res: 30, ten: 0.15, pen: 0.10, ls: 0, range: 7 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.4, style: { ult: 'finish' } },
    look: {
  res: 2,
  pal: {
    G: '#fff1b0', Y: '#ffd166', D: '#c98a1e', O: '#7a4a10',   // 황금 하이라이트 / 본체 / 음영 / 가장 어두운 면
    W: '#f4f8ff', X: '#8a9bb2', B: '#5ad1ff', K: '#1b1f33',   // 칼날 / 칼날 가장자리 / 성스러운 룬·보석 / 손잡이
    S: '#f0c9a0', s: '#d29a6c', E: '#101428',                  // 피부 / 피부 음영 / 눈
    C: '#c8323c', c: '#7f1d28', T: '#f7efd8'                   // 망토·깃털 / 망토 음영 / 흰 타바드
  },
  rows: [
    '...........CCCC..........WW.....',
    '........cCCCCCC.........XWWX....',
    '.......cCCDYGGYYD.......XWWX....',
    '......ccCDYGGYYYYD......XBWX....',
    '......cCDYYGGYYYYYD.....XWWX....',
    '........DYYYYGYYYYD.....XWWX....',
    '........DYSSEsSESYD.....XBWX....',
    '........DYSSSsSSSYD.....XWWX....',
    '.........DYSSsSSYD......XWWX....',
    '.........DYYSSSYYD......XBWX....',
    '........DYYYGGGYYYD.....XWWX....',
    '....DYGGYYYYGGGYYYYGGYD.XWWX....',
    '...DYGGGYDYYYBYYYDYGGYD.XBWX....',
    '...DYYYYYDYGYYYGYDYYYYD.XWWX....',
    '...cCDYYDDYYYTYYYDDYYD..XWWX....',
    '..cCCDYYDDYYTTTYYDDYYDD.XWWX.D..',
    '..cCCDYYDDYYYTYYYDDYYDDYYGGYYD..',
    '..cCCDYYDDYYYTYYYD.DYYDDYBBYD...',
    '..cCCDYYDDYYYTYYYD.DYYGYYYYD....',
    '..cCCDYYDKKKYBYKKK.DYYYYGYYD....',
    '..cCCDYDDYYGYYYGYYD.....DYYD....',
    '..cCC..DYYGYTTTYGYYD....DKKD....',
    '.cCCCc.DYYOYTTTYOYYD.....KK.....',
    '.cCCCCc.DYYYTTTYYYD.....DGGD....',
    '.cCCCCCc.DYYDTDYYD.......DD.....',
    '.cCCCCc..DYGD.DGYD..............',
    '.cCCCc..DYGYD.DYGYD.............',
    '..cCCc...DYYD.DYYD..............',
    '...cCc...DYGD.DGYD..............',
    '....cc...DYYD.DYYD..............',
    '.........DYYD.DYYD..............',
    '.......DYYYYD.DYYYYD............',
    '.......DGYYYD.DGYYYD............',
    '.......OOOOOO.OOOOOO............'
  ]
},
    passive: { name: '전사의 긍지', desc: '스킬을 사용한 뒤 4초간 방어력과 저항력이 25% 상승합니다.',
      onSkill(b, u) { b.buff(u, 'pride', 4, { name: '전사의 긍지', mul: { def: 1.25, res: 1.25 } }); } },
    skills: [
      { id: 'wr_s1', name: '신속', cost: 35, cd: 6, range: 26, move: true, sfx: 'pierce', desc: '빠르게 앞으로 이동하며 경로상의 적에게 피해를 줍니다.',
        plan: foeIn(26, 7),
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 18, -2); b.slide(u, e.x, e.y);
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 4).forEach(x => hit(b, u, x, 'phys', b.raw(u, 35, 0.85), '신속', { path: true }));
        } },
      { id: 'wr_s2', name: '신검', cost: 45, cd: 9, range: 10, move: true, sfx: 'aoe', desc: '크게 휘두르며 앞으로 이동합니다. 휘두르는 1초 동안 모든 피해를 막아냅니다.',
        plan: anyIn(10),
        cast(b, u) {
          const t = b.nearest(u, b.foes(u)); if (t) { const e = dashTo(b, u, t, 9, 3); b.slide(u, e.x, e.y); }
          b.buff(u, 'block', 1.0, { name: '신검', f: { block: true } });
          const swing = () => { if (!u.alive) return; ring(b, u.x, u.y, 8, '#fbbf24'); b.inCircle(b.foes(u), u.x, u.y, 8).forEach(x => hit(b, u, x, 'phys', b.raw(u, 28, 0.6), '신검', { splash: true })); };
          swing(); b.later(0.5, swing); b.later(1.0, swing);
        } }
    ],
    ult: { id: 'wr_ult', name: '심판', cd: 34, range: 11, sfx: 'nuke', desc: '전방의 적에게 큰 피해를 줍니다. 체력이 30% 이하인 적은 처형합니다.',
      plan: foeIn(11),
      cast(b, u, pl) {
        const t = pl.t; ring(b, t.x, t.y, 7, '#fbbf24');
        if (t.hp < t.maxHp * 0.3) b.execute(u, t, '심판'); else hit(b, u, t, 'phys', b.raw(u, 140, 1.35), '심판');
      } }
  };

  /* ================= 7. 대쉬 ================= */
  const dashHit = (b, u, t, k, tag) => {
    const ox = u.x, oy = u.y, e = dashTo(b, u, t, 24, -3); b.slide(u, e.x, e.y);
    b.inLine(b.foes(u), ox, oy, u.x, u.y, 5.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 50, 0.95) * k, tag, { path: true }); b.knock(u, x, 8, { x: ox, y: oy }); });
  };
  FD.dash = {
    id: 'dash', name: '대쉬', role: 'warrior', color: '#38bdf8', title: '방패 건틀릿의 질주 전사',
    concept: '"날 잡아봐"',
    stats: { hp: 1000, mp: 200, aspd: 0.95, spd: 9.6, atk: 58, ap: 0, def: 40, res: 28, ten: 0.15, pen: 0.06, ls: 0, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.3, style: { engage: true, ult: 'open' } },
    look: { res: 2,
      pal: { h: '#3b2a1a', S: '#f5d0b0', G: '#1e293b', g: '#38bdf8', j: '#9a5b2b', J: '#5a3416', c: '#d6a77a', m: '#ef4444', p: '#1e293b', b: '#0f172a', q: '#1f2a44',
            a: '#7dd3fc', x: '#cbd5e1', z: '#fbbf24', k: '#0b0b12', W: '#f1f5f9', N: '#64748b', T: '#94a3b8', M: '#334155' },
      rows: [
        '....hhhhhhhh....................',
        '....hhhhhhhhhhhhhhhh............',
        '....hhhhhhhhhhhhhhhh............',
        '......hhhhhgaghhgagh............',
        '..hhhhhhhhGgggzzgggG............',
        '..hhhhhhhhhhSSSSSSSS............',
        '..hhhhhhhhSSkkSSkkSS............',
        '....hhhhh.SSSSSSSSSS............',
        '...hhhh...SSSSSSSSSS............',
        '...hhhmm...SScWWccS.............',
        '.mmmmmmmmmm.SSSSSS..............',
        'mmmmmmmmmmmmmmmmmmmJJJ..........',
        'mmmmmmmjjjmmmmmmmmmjjj..........',
        'mmmmmmjjjjmmmJJJJJjjjjj.........',
        '.mmmm.jjjjzjJJzzJJjjjjj.........',
        '.mmm.jjjjjzjJJJJJJjjjjj.........',
        '.m...jjjjzzzJJJJJJjjjjjj........',
        '....jjjjjzzzJJzzJJjjjjjj........',
        '....jjjj.jzzJJJJJJjjccccc.......',
        '...zzzzjJzJzzJJJJJjjccccc.......',
        '...xxxx.JJJzzJzzJJjjccccc.......',
        '...cccc.JJJzzJJJJJjjccccc.......',
        '...cccc..jjzzJJJJJjjj...........',
        '..........jjJJzzJJjj............',
        '..........jjJJJJJJjj............',
        '.........GGGGzzzzGGGG...........',
        '.........GGGGzzzzGGGG...........',
        '.........ppppppppppppp..........',
        '........ppppppppppppppp.........',
        '........pppppp...pppppp.........',
        '.......ppppppp...ppppppp........',
        '.......pppppp.....pppppp........',
        '.......ppppp.......ppppp........',
        '.......bbbbbb......pbbbbbbb.....',
        '.......qqqqqq.......qqqqqqq.....',
        '.......bbbbbb.......bbbbbbb.....'],
      weapon: '20,7,x;21,7,z;22,7,x;18,8,x;19,8,x;20,8,N;21,8,N;22,8,N;23,8,x;24,8,x;16,9,z;17,9,x;18,9,N;19,9,N;20,9,N;21,9,T;22,9,N;23,9,N;24,9,N;25,9,x;26,9,z;16,10,x;17,10,N;18,10,T;19,10,T;20,10,T;21,10,T;22,10,T;23,10,T;24,10,T;25,10,N;26,10,x;27,10,x;28,10,x;29,10,z;13,11,x;15,11,x;16,11,N;17,11,T;18,11,T;19,11,N;20,11,N;21,11,N;22,11,N;23,11,N;24,11,T;25,11,T;26,11,N;27,11,x;13,12,x;14,12,x;15,12,x;16,12,N;17,12,T;18,12,N;19,12,N;20,12,T;21,12,M;22,12,T;23,12,N;24,12,N;25,12,T;26,12,N;27,12,x;28,12,x;29,12,z;12,13,z;13,13,x;14,13,x;15,13,N;16,13,N;17,13,T;18,13,N;19,13,M;20,13,M;21,13,T;22,13,M;23,13,M;24,13,N;25,13,T;26,13,N;27,13,N;28,13,x;12,14,z;13,14,x;14,14,x;15,14,N;16,14,T;17,14,T;18,14,N;19,14,M;20,14,T;21,14,T;22,14,T;23,14,M;24,14,N;25,14,T;26,14,T;27,14,x;28,14,x;29,14,z;12,15,z;13,15,x;14,15,x;15,15,N;16,15,N;17,15,T;18,15,N;19,15,T;20,15,M;21,15,T;22,15,M;23,15,T;24,15,N;25,15,T;26,15,N;27,15,N;28,15,x;12,16,z;13,16,x;14,16,x;15,16,x;16,16,N;17,16,T;18,16,N;19,16,N;20,16,M;21,16,M;22,16,M;23,16,N;24,16,N;25,16,T;26,16,N;27,16,x;28,16,x;29,16,z;13,17,x;14,17,x;15,17,x;16,17,N;17,17,T;18,17,T;19,17,N;20,17,N;21,17,N;22,17,N;23,17,N;24,17,T;25,17,T;26,17,N;27,17,x;13,18,x;16,18,x;17,18,N;18,18,T;19,18,T;20,18,T;21,18,T;22,18,T;23,18,T;24,18,T;25,18,N;26,18,x;27,18,x;28,18,x;29,18,z;16,19,z;17,19,x;18,19,N;19,19,N;20,19,N;21,19,T;22,19,N;23,19,N;24,19,N;25,19,x;26,19,z;18,20,x;19,20,x;20,20,N;21,20,N;22,20,N;23,20,x;24,20,x;20,21,x;21,21,z;22,21,x' },
    passive: { name: '대쉬가드', desc: '대시(이동) 스킬을 사용하면 2.5초간 방어 상태가 되어 받는 피해가 35% 감소합니다.',
      onSkill(b, u, sk) { if (sk.move) b.buff(u, 'dguard', 2.5, { name: '대쉬가드', f: { dmgIn: 0.65 } }); } },
    skills: [
      { id: 'ds_s1', name: '가드크러쉬', cost: 40, cd: 9, range: 9, sfx: 'nuke', desc: '앞의 적의 방어 효과(보호막·막기·피해 감소)를 해제한 뒤 피해를 주고 기절시킵니다.',
        plan: foeIn(9),
        cast(b, u, pl) {
          const t = pl.t; t.st = t.st.filter(s => !(s.block || s.dmgIn || (s.shield !== undefined) || (s.mul && s.mul.def && s.mul.def > 1)));
          hit(b, u, t, 'phys', b.raw(u, 45, 0.9), '가드크러쉬'); b.cc(u, t, 'stun', 1.2);
        } },
      { id: 'ds_s2', name: '추격', cost: 35, cd: 8, range: 34, move: true, sfx: 'charge', desc: '돌진합니다. 적이나 구조물(벽)에 부딪히면 멈추며, 적과 부딪히면 피해를 줍니다.',
        plan: foeIn(34, 8),
        cast(b, u, pl) {
          const d = b.dir(u, pl.t), ox = u.x, oy = u.y; let hitFoe = null, x = ox, y = oy;
          for (let i = 1; i <= 28; i++) {
            const p = b.clampPos(ox + d.x * i, oy + d.y * i);
            if (Math.abs(p.x - (ox + d.x * i)) > 0.01 || Math.abs(p.y - (oy + d.y * i)) > 0.01) break;      // 벽
            x = p.x; y = p.y; hitFoe = b.foes(u).find(e => Math.hypot(e.x - x, e.y - y) <= 4.2);
            if (hitFoe) break;
          }
          b.slide(u, x, y); if (hitFoe) hit(b, u, hitFoe, 'phys', b.raw(u, 50, 0.95), '추격');
        } }
    ],
    ult: { id: 'ds_ult', name: 'DASH', cd: 34, range: 36, move: true, sfx: 'pierce', desc: '앞으로 돌진하며 경로의 적에게 피해를 주고 넉백시킵니다. 5초 안에 한 번 더 사용할 수 있습니다.',
      plan: foeIn(36, 4),
      cast(b, u, pl) { dashHit(b, u, pl.t, 1, 'DASH'); return { recast: 5 }; },
      recast: { move: true, plan: foeIn(40, 3), cast(b, u, pl) { dashHit(b, u, pl.t, 1.1, 'DASH'); b.buff(u, 'dguard', 2.5, { name: '대쉬가드', f: { dmgIn: 0.65 } }); } } }
  };
  FD.dash.ult.recast.move = true;

  /* ================= 8. 윈드 ================= */
  /* 윈드 리메이크. 수치(WD)는 키트 데이터이고, 어디를 벨지·누구를 노릴지·다음에 누구를 스칠지는 모두 그때그때의 상황 점수로 고릅니다.
     - 기류타기: 기본 공격이 적중할 때마다 이동속도가 쌓이고(최대 중첩), 오래 못 맞히면 사라집니다. 이동속도가 높을수록 바람가르기·칼바람 피해가 커집니다.
     - 바람타기: 이속 대폭 상승 + 첫 기본 공격을 멀리서 시작해 표적에게 돌진하며 추가 피해, 그 뒤 효과 종료.
     - 칼바람: 매 순간 살아 있는 적을 보고 다음 표적을 새로 골라 스쳐 지나갑니다(미리 정한 순서 없음).
     - 선택의 정확도는 선수 능력치(u.sq.pick/ult/combo)가 정합니다. 언제 쓸지는 엔진(worth/intentVerdict)이 정하고 plan 은 그 판단을 우회하지 않습니다. */
  const WD = { stk: 6, per: 0.06, dur: 3, ride: 1.5, rideDur: 4, rideExt: 6, dashGap: 3, hops: 5, hopGap: 0.16, hopReach: 24, sweepR: 22 };      // 중첩 최대·중첩당 이속·유지(초) · 바람타기 이속배율·지속·첫 공격 사거리 증가·돌진 멈춤 거리 · 칼바람 최대 횟수·간격(초)·다음 표적 거리·시작 반경
  const wdSit = FKit.sit;
  const wdNq = (u, k) => (u.sq ? u.sq[k] : 0.5), wdNz = (u, k) => (Math.random() * 2 - 1) * (1 - wdNq(u, k));          // 선수 판단 품질 / 낮을수록 커지는 오판
  const speedK = (b, u) => Math.max(1, Math.min(2.2, b.eff(u, 'spd') * 20 / u.f.stats.spd));                          // 현재 이동속도 ÷ 기본 이동속도(1~2.2배)
  const wdStk = u => { const s = u.st.find(x => x.key === 'airflow'); return s ? s.stacks || 0 : 0; };
  const wdRide = u => u.st.some(s => s.key === 'windride');
  const wdEndRide = u => { u.st = u.st.filter(s => s.key !== 'windride'); if (u.mem.rideR != null) { u.role.range = u.mem.rideR; u.mem.rideR = null; } };
  /* 표적 점수: 가치(체력 낮음·후열) + 아군을 누르는 정도 − 거리, 조준 품질이 낮으면 점수 폭만큼 흔들림 */
  const wdPick = (b, u, L, range, extra) => {
    const R = L.map(e => { const rg = (e.role && e.role.range) || 6; return { e, s: wdSit.val(e) + 0.3 * b.friends(u).filter(a => a !== u && b.dist(a, e) <= rg + 3).length - b.dist(u, e) / (range * 2) + (e === u.target ? 0.3 : 0) + (extra ? extra(e) : 0) }; });
    if (!R.length) return null;
    const sp = Math.max(...R.map(r => r.s)) - Math.min(...R.map(r => r.s));
    R.forEach(r => { r.s += wdNz(u, 'pick') * sp; });
    return R.reduce((a, r) => (r.s > a.s ? r : a)).e;
  };
  FD.wind = {
    id: 'wind', name: '윈드', role: 'warrior', color: '#5eead4', title: '바람도끼의 질풍 전사',
    concept: '\"바람이 우리를 올바른길로 데려다줄거야.\"',
    stats: { hp: 980, mp: 200, aspd: 1.0, spd: 9.4, atk: 66, ap: 24, def: 28, res: 24, ten: 0.10, pen: 0.10, ls: 0, range: 6.5 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.95, style: { ult: 'finish' } },
    look: {
      hair: '#e6fbff', skin: '#fde5cf', body: '#0f766e', acc: '#5eead4', res: 2,
      pal: {
        H: '#e6fbff', J: '#9bdde6',                       // 머리카락 / 머리 그림자
        S: '#fde5cf', D: '#e3b190',                       // 피부 / 피부 그림자
        G: '#22d3ee', E: '#0f2f3a',                       // 눈동자 / 눈썹
        B: '#0f766e', F: '#0b4a48', L: '#134e4a',         // 천(기본) / 천(어두움) / 바지
        C: '#f0fdfa', A: '#5eead4', U: '#d9fdff',         // 흰 천 / 바람색 포인트 / 하이라이트
        Y: '#fbbf24', N: '#1e293b'                        // 금 장식 / 부츠
      },
      rows: [
        '.........................X......',
        '.........................WW.....',
        '........' + '.....HUH' + 'HHH.....' + '.KXWW...',
        '........' + '.JHHHUHH' + 'HHHH....' + '.KXWUW..',
        '......JH' + 'HHJHHJHH' + 'HHJH....' + '.KXWAWW.',
        '....JHHH' + 'JHHHHHSS' + 'SSHH....' + '.KXAAUW.',
        '...JHHHJ' + 'HHJHHSES' + 'SESH....' + '.KXAAWW.',
        '..JHHHJH' + 'HJHHHSGS' + 'SGSH....' + '.KXWAWX.',
        '...HJHHJ' + 'HHJHHSSS' + 'DSSH....' + '.KXWWW..',
        'UA..HJHH' + 'JHHJJSSD' + 'DSSJ....' + '.KXWW...',
        '.....HJH' + 'HJHJJDSS' + 'SSD.....' + '.KXX....',
        '.....JHJ' + 'HJ..CCAC' + 'CACC....' + '.K......',
        '...CCACC' + 'ACAFBBCB' + 'BBBBF...' + '.K......',
        '..CACCAC' + '.SSBCCBB' + 'BBBBBSS.' + '.K......',
        'AU.CCACA' + '.SDBBCCB' + 'BBBBB.YS' + '.K......',
        '....CAC.' + '.SDBBBCC' + 'BABBB..S' + '.K......',
        '.....CC.' + '.SDBBBBC' + 'CBBBB...' + 'SSS.....',
        '.......X' + '.SDBBBBB' + 'BCCBF...' + 'DYD.....',
        '....WWXK' + '.SDFFFFC' + 'CFFFF...' + '.K......',
        '..WAWWXK' + '.SDLLLCC' + 'CLLLL...' + '.K......',
        '.WWAAUXK' + '.SDLLLLC' + 'CLLLL...' + '.K......',
        '.WWAAAXK' + '.SDLLLLC' + 'ALLLL...' + '.K......',
        '.XWAWWXK' + '.SDLLLLC' + 'CLLLL...' + '.K......',
        '..WWWWXK' + 'SDLLLL.C' + 'A.LLLL..' + '.K......',
        '...WWXXK' + 'SDLLLL..' + '..LLLL..' + '.K......',
        '....XXXY' + 'SSLLLL..' + '..LLLL..' + '.K......',
        '.......K' + 'DYLLLL..' + '..LLLL..' + '.K......',
        '.......K' + '.LLLL...' + '...LLLL.' + '.K......',
        '.......K' + '.LYYL...' + '...LYYL.' + '.X......',
        '.......X' + '.LLLL...' + '...LLLL.' + '........',
        '........' + 'CACAC...' + '...CACAC' + '........',
        '.......N' + 'NNNNN...' + '...NNNNN' + 'N.......',
        '.....NNN' + 'NNNNN...' + '...NNNNN' + 'NNN.....',
        '....KKKK' + 'KKKKK...' + '...KKKKK' + 'KKKK....'
      ].map(r => r)
    },
    passive: { name: '기류타기', desc: '기본 공격이 적중할 때마다 이동속도가 6%씩 상승합니다(최대 6중첩, 3초 동안 적중이 없으면 사라짐).',
      onBasic(b, u, t, res) {
        if (res.dealt < 0) return;
        const n = Math.min(WD.stk, wdStk(u) + 1);
        b.buff(u, 'airflow', WD.dur, { name: '기류타기 ' + n, mul: { spd: 1 + WD.per * n }, f: { stacks: n }, quiet: n < WD.stk });
        if (wdRide(u) && t.alive !== undefined) {                                   // 바람타기 중 첫 기본 공격: 돌진 + 추가 피해, 그리고 효과 종료
          const ox = u.x, oy = u.y, k = speedK(b, u), e = dashTo(b, u, t, b.dist(u, t), WD.dashGap); b.slide(u, e.x, e.y);
          FKit.beam(b, u, t.x, t.y, 2, '#5eead4'); ring(b, t.x, t.y, 5, '#ccfbf1');
          if (t.alive) hit(b, u, t, 'phys', b.raw(u, 32, 0.8) * k, '질풍 돌진', { splash: true });
          wdEndRide(u);
        }
      },
      tick(b, u) {
        if (u.mem.rideR != null && !wdRide(u)) { u.role.range = u.mem.rideR; u.mem.rideR = null; }                      // 바람타기가 끝나면(시간 만료 포함) 사거리 복구
        const n = wdStk(u); u.gauge = { label: wdRide(u) ? '바람타기' : '기류 ' + n, val: wdRide(u) ? 1 : n, max: wdRide(u) ? 1 : WD.stk, color: wdRide(u) ? '#ccfbf1' : '#5eead4' };
      } },
    skills: [
      { id: 'wd_s1', name: '바람가르기', cost: 35, cd: 5, range: 10, sfx: 'nuke', desc: '전방의 적을 베어 피해를 줍니다. 이동속도가 높을수록 피해량이 증가합니다. 부채꼴 안에 가치 있는 적이 많이 들어오는 방향을 고릅니다.',
        plan: (b, u, en) => {
          const foes = en.filter(e => !b.hidden(e)), ns = foes.filter(e => !e.struct), c = foes.filter(e => b.dist(u, e) <= 10);
          const t = wdPick(b, u, c, 10, e => b.inCone(ns, u, e.x, e.y, 10, 0.85).reduce((s, x) => s + wdSit.val(x), 0) * 0.5); return t ? { t } : null;
        },
        cast(b, u, pl) { cone(b, u, pl.t, 10, 0.85, '#5eead4'); const k = speedK(b, u); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 10, 0.85).forEach(x => hit(b, u, x, 'phys', b.raw(u, 38, 0.85) * k, '바람가르기', { splash: true })); } },
      { id: 'wd_s2', name: '바람타기', cost: 30, cd: 10, range: 28, sfx: 'buff', tags: ['gapclose', 'amp'], desc: '4초간 이동속도가 대폭(+50%) 상승합니다. 이 동안 첫 기본 공격은 더 멀리서 시작해 표적에게 돌진하며 추가 피해를 주고, 그 뒤 효과가 끝납니다.',
        plan: (b, u, en) => { const c = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= 28), t = wdPick(b, u, c, 28, e => (e.role && e.role.backline ? 0.3 : 0)); return t ? { t } : null; },
        cast(b, u) {
          if (u.mem.rideR == null) u.mem.rideR = u.role.range; u.role.range = u.mem.rideR + WD.rideExt;
          b.buff(u, 'windride', WD.rideDur, { name: '바람타기', mul: { spd: WD.ride, aspd: 1.1 } }); ring(b, u.x, u.y, 5, '#5eead4');
        } }
    ],
    ult: { id: 'wd_ult', name: '칼바람', cd: 34, range: WD.sweepR, move: true, sfx: 'pierce', desc: '주변 적들을 하나씩 순식간에 스쳐 지나가며 피해를 줍니다. 이동속도가 높을수록 피해량이 상승합니다. 다음 표적은 매번 그 순간의 상황으로 새로 고릅니다.',
      plan: (b, u, en) => {
        const c = en.filter(e => !e.struct && !b.hidden(e) && b.dist(u, e) <= WD.sweepR), n = c.length; if (!n) return null;
        const t = wdPick(b, u, c, WD.sweepR, e => c.filter(x => x !== e && b.dist(x, e) <= WD.hopReach * 0.6).length * 0.3); return t ? { t } : null;      // 서로 가까이 모인 적이 있는 쪽에서 시작
      },
      cast(b, u, pl) {
        const k = speedK(b, u), done = new Set(), total = WD.hops * WD.hopGap + 0.1; FKit.lock(b, u, total); ring(b, u.x, u.y, 6, '#5eead4');
        const hop = (bb, i, first) => {
          if (!u.alive || bb.gone(u) || bb.stunned(u) || i >= WD.hops) return;
          const L = bb.foes(u).filter(e => e.alive && !e.struct && !bb.hidden(e) && !done.has(e) && bb.dist(u, e) <= WD.hopReach);
          const t = first && first.alive && !done.has(first) ? first : wdPick(bb, u, L, WD.hopReach, e => (1 - e.hp / e.maxHp) * 0.5); if (!t) return;      // 지금 가장 좋은 표적(체력 낮고 가까운 적 선호)
          done.add(t); const ox = u.x, oy = u.y, e = dashTo(bb, u, t, bb.dist(u, t), -2); bb.slide(u, e.x, e.y);
          FKit.beam(bb, u, t.x, t.y, 2.4, '#ccfbf1'); hit(bb, u, t, 'phys', bb.raw(u, 55, 0.9) * k, '칼바람', { path: true });
          bb.later(WD.hopGap, b2 => hop(b2, i + 1, null));
        };
        hop(b, 0, pl.t);
      } }
  };

  /* ================= 9. 써볼트 ================= */
  FD.thunderbolt = {
    id: 'thunderbolt', name: '써볼트', role: 'warrior', color: '#facc15', title: '전격창의 번개 전사',
    concept: '"뇌신의 분노를 받아라!"',
    stats: { hp: 820, mp: 230, aspd: 0.9, spd: 8.0, atk: 40, ap: 55, def: 28, res: 28, ten: 0.10, pen: 0.10, ls: 0, range: 9 },
    basic: { type: 'magic', atk: 0.6, ap: 0.5, proj: 'melee' }, ai: { front: true, kite: 0, threat: 1.0, style: { ult: 'open' } },
  look: {
  hair: '#e0f2fe', skin: '#38bdf8', body: '#1d4ed8', acc: '#fde047', res: 2,
  pal: {
    H: '#e0f2fe', J: '#7dd3fc',                       // 불꽃 머리 / 머리 음영
    S: '#38bdf8', D: '#0ea5e9', I: '#1d4ed8',         // 전기 몸(기본) / 음영 / 근육 틈새
    U: '#ffffff', V: '#bae6fd', Y: '#fde047',         // 코어·눈·창 중심 / 스파크 / 금빛 스파크·손목
    A: '#334155', Q: '#1e293b', Z: '#94a3b8'          // 갑옷 / 갑옷 어두움 / 갑옷 하이라이트
  },
  rows: [
    '..V.....' + '..H..H..' + '.H......' + '....U...',
    '........' + '..HJHHJH' + 'H.......' + '...VUV..',
    '........' + '.HJHHHHJ' + 'H.......' + '..VUUUV.',
    '........' + '.JSSSSSS' + 'J.......' + '..VYUYV.',
    '........' + '.SUUSSUU' + 'S.......' + '..VYUYV.',
    '........' + '.SSSDDSS' + 'S.......' + '...VUV..',
    '........' + '..SDSSDS' + '........' + '...VUV..',
    '........' + '...SIIS.' + '........' + '.VYYUYV.',
    '...ZAAAA' + 'AAAQUUQA' + 'AAAAAAZ.' + '....UV..',
    '.V.AQAAQ' + 'AAQAUUAQ' + 'AAQAAQA.' + '.....UV.',
    '....QAAA' + 'QAQAUUAQ' + 'AQAAAQ..' + '....UV..',
    '....SDII' + 'SIAQUUQA' + 'ISIIDS..' + '...UV...',
    '....SDID' + 'SIAAUUAA' + 'ISDIDS..' + '....UV..',
    '....SDII' + 'SIDAUUAD' + 'ISDIIS..' + '.....UV.',
    '....AQQA' + 'ZIDIUUID' + 'I.SDIDS.' + '....UV..',
    '....AQAA' + 'ZIDSUUSD' + 'I....SDI' + 'YS.UV...',
    '....AQQA' + 'ZIDIVVID' + 'I.......' + '.SDSS...',
    '...VSDSV' + '.QAAYYAA' + 'Q.......' + '.DSUV...',
    '..V.VSV.' + '.QASUUSA' + 'Q.......' + '....UV..',
    '........' + 'ZAQSIISQ' + 'AZ......' + '.....UV.',
    '..V.....' + '.SDIUUID' + 'S.......' + '....UV..',
    '.......S' + 'DIISSSSI' + 'IDS.....' + '...UV...',
    '.......S' + 'DIVSSSSV' + 'IDS..V..' + '..V.UV.V',
    '.......S' + 'DIISSSSI' + 'IDS.....' + '.....UV.',
    '......ZA' + 'QQAZ..ZA' + 'QQAZ....' + '....UV..',
    '...V...S' + 'DIIS..SI' + 'IDS.....' + '...UV...',
    '.......S' + 'DVIS..SI' + 'VDS.....' + '....UV..',
    '.......S' + 'DIIS..SI' + 'IDS...Y.' + '.....UV.',
    '.......Z' + 'AQAA..AA' + 'QAZ.....' + '....UV..',
    '.......A' + 'QAQA..AQ' + 'AQA.....' + '...UV...',
    '..V....Q' + 'AAQA..AQ' + 'AAQ.....' + '.V..UV..',
    '.......S' + 'AQAS..SA' + 'QAS.V...' + '.....UV.',
    '........' + 'SDIS..SI' + 'DS......' + '....UV..',
    '.V......' + 'SIIS..SI' + 'IS......' + '...UV...',
    '......SS' + 'SSSS..SS' + 'SSSS....' + '....U...',
    '......DS' + 'SSSD..DS' + 'SSSD....' + '....V...'
  ]
},
    passive: { name: '충전격', desc: '5초마다 전기가 충전되며, 가득 차면 다음 기본 공격이 강화됩니다. (강화 후 초기화)',
      init(b, u) { u.mem.c = 0; },
      tick(b, u) { if (u.mem.c < 1) u.mem.c = Math.min(1, u.mem.c + 1 / 100); u.gauge = { label: '충전', val: u.mem.c * 100, max: 100, color: '#facc15' }; u.glow = u.mem.c >= 1 ? '#facc15' : null; },
      onBasic(b, u, t) { if (u.mem.c >= 1 && t.alive) { u.mem.c = 0; ring(b, t.x, t.y, 5, '#facc15'); b.deal(u, t, { type: 'magic', raw: b.raw(u, 40, 0, 0.7), via: '충전격', skill: true, noPassive: true }); } } },
    skills: [
      { id: 'tb_s1', name: '뇌격', cost: 40, cd: 8, range: 28, sfx: 'nuke', desc: '전방에 전기를 내려 피해를 줍니다. 4초 안에 다시 시전하면 전기가 내려진 위치로 순간이동합니다.',
        plan: foeIn(28),
        cast(b, u, pl) {
          const t = pl.t, c = { x: t.x, y: t.y }; ring(b, c.x, c.y, 7, '#facc15'); b.emit({ type: 'bolt', x: c.x, y: c.y });
          b.inCircle(b.foes(u), c.x, c.y, 7).forEach(x => hit(b, u, x, 'magic', b.raw(u, 45, 0, 0.85), '뇌격', { splash: true }));
          u.mem.mark = c; b.zone({ x: c.x, y: c.y, r: 2.5, dur: 4, owner: u, kind: 'mark', color: '#facc15' });
          return { recast: 4 };
        },
        recast: { move: true,
          plan: (b, u, en) => { const m = u.mem.mark; return m && b.dist(u, m) > 7 && en.some(e => Math.hypot(e.x - m.x, e.y - m.y) <= 24) ? { m } : null; },
          cast(b, u, pl) { b.blink(u, pl.m.x, pl.m.y); ring(b, u.x, u.y, 6, '#facc15'); b.zones = b.zones.filter(z => !(z.kind === 'mark' && z.owner === u)); } } },
      { id: 'tb_s2', name: '전기발사', cost: 35, cd: 4, range: 30, sfx: 'nuke', desc: '전류포를 발사해 직선상의 적에게 피해를 줍니다.',
        plan: foeIn(30),
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 32); beam(b, u, e.x, e.y, 3.5, '#fde047'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => hit(b, u, x, 'magic', b.raw(u, 45, 0, 0.9), '전기발사', { path: true })); } }
    ],
    ult: { id: 'tb_ult', name: '우뢰격', cd: 34, range: 50, sfx: 'nuke', desc: '창을 번개로 만들어 날려 직선상의 적에게 큰 피해를 줍니다. 도착 지점 주변의 넓은 범위의 적들은 경직됩니다.',
      plan: foeIn(50),
      cast(b, u, pl) {
        const t = pl.t, c = { x: t.x, y: t.y }; beam(b, u, c.x, c.y, 4.5, '#fde047'); b.emit({ type: 'bolt', x: c.x, y: c.y });
        b.inLine(b.foes(u), u.x, u.y, c.x, c.y, 4).forEach(x => hit(b, u, x, 'magic', b.raw(u, 110, 0, 1.1), '우뢰격', { path: true }));
        ring(b, c.x, c.y, 14, '#facc15');
        b.inCircle(b.foes(u), c.x, c.y, 14).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 45, 0, 0.5), '우뢰격', { splash: true }); b.cc(u, x, 'stagger', 0.8); });
      } }
  };

  /* ================= 10. 매그넘 ================= */
  FD.magnum = {
    id: 'magnum', name: '매그넘', role: 'warrior', color: '#fb923c', title: '인조인간 로봇병기',
    concept: '"제트엔진출력."',
    stats: { hp: 1060, mp: 200, aspd: 0.85, spd: 7.6, atk: 62, ap: 0, def: 38, res: 30, ten: 0.15, pen: 0.08, ls: 0, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.3, style: { engage: true, ult: 'open' } },
    look: {
  hair: '#475569', skin: '#94a3b8', body: '#334155', acc: '#fb923c', res: 2,
  pal: {
    L: '#94a3b8', M: '#475569', N: '#334155', O: '#1e293b',   // 강철 하이라이트 / 장갑 / 어두운 장갑 / 가장 어두운색
    R: '#ef4444',                                             // 붉은 바이저 눈
    F: '#fb923c', Q: '#fde047', Z: '#38bdf8'                  // 제트 화염 외곽 / 화염 중심 / 푸른 불꽃·가슴 라이트
  },
  rows: [
    '..............LLLL..............',
    'LLLLLL......LMMMMMML......LLLLLL',
    'LMMMMN.....LMMMMMMMML.....NMMMML',
    'LMMMMN....NMMLMMMMLMMN....NMMMML',
    'LMFFMN....NORRRMMRRRON....NMFFML',
    'LMQQMN....NOOOMMMMOOON....NMQQML',
    'LMQQMN....NMMLMMMMLMMN....NMQQML',
    'LMFFMN.....ONNLNNLNNO.....NMFFML',
    'LMFFMNLLLLLLLLLNNLLLLLLLLLNMFFML',
    'LMMMMLMMMMMMNLLLLLLNMMMMMMLMMMML',
    'LMMMMNLLLMMMMMMMMMMMMMMLLLNMMMML',
    'LMMMMNMMOOMMZZMMMMZZMMOOMMNMMMML',
    '.NNNNNMMMMMMZZFFFFZZMMMMMMNNNNN.',
    '.OFFONMMMNNMMMMLLMMMMNNMMMNOFFO.',
    'ZFQQFNLLM.NMLMMMMMMLMN.MLLNFQQFZ',
    '.FQQFNMMM.NMMNMLLMNMMN.MMMNFQQF.',
    '.FQQFNOOM.NMMNMMMMNMMN.MOONFQQF.',
    '..FQFNMMM.NOMMNMMNMMON.MMMNFQF..',
    '..LLLLLLL.NMMNMMMMNMMN.LLLLLLL..',
    '..NLLLLLMLLLLLLNNLLLLLLMLLLLLN..',
    '..NOFFFOMNMFFMNNNNMFFMNMOFFFON..',
    '..NOFQFOMNMMMMMNNMMMMMNMOFQFON..',
    '..NONNNOMNLLLLLNNLLLLLNMONNNON..',
    '...LMLMLMNMMMMMNNMMMMMNMLMLML...',
    '...MLMLMLNMMMMMNNMMMMMNLMLMLM...',
    '...NMNMNMNLMMMM..MMMMLNMNMNMN...',
    '...NMMMMMNMMMMN..NMMMMNMMMMMN...',
    '...NOOOOONMMMMN..NMMMMNOOOOON...',
    '....OFFO.LLLLLL..LLLLLL.OFFO....',
    '...ZFQQFZNMLMMN..NMMLMNZFQQFZ...',
    '....FQQF.NMLMMN..NMMLMN.FQQF....',
    '....FQQF.NMMMMN..NMMMMN.FQQF....',
    '.....FQF.NMLLMN..NMLLMN.FQF.....',
    '.....QF..NMMMMN..NMMMMN..FQ.....',
    '......F.NMMMMMM..MMMMMMN.F......',
    '.......OOOOOOOO..OOOOOOOO.......'
  ]
},
    passive: { name: '제트엔진', desc: '돌진(이동) 스킬 사용 후 4초간 방어력이 25%, 관통력이 20%p 상승합니다.',
      onSkill(b, u, sk) { if (sk.move) b.buff(u, 'jet', 4, { name: '제트엔진', mul: { def: 1.25 }, add: { pen: 0.2 } }); } },
    skills: [
      { id: 'mg_s1', name: '제트버스터', cost: 40, cd: 8, range: 24, move: true, sfx: 'pierce', desc: '전방으로 돌진해 경로의 적에게 피해를 주고 넉백시킵니다.',
        plan: foeIn(24, 6),
        cast(b, u, pl) {
          const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 20, -2); b.slide(u, e.x, e.y);
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 40, 0.9), '제트버스터', { path: true }); b.knock(u, x, 10, { x: ox, y: oy }); });
        } },
      { id: 'mg_s2', name: '제트펀치', cost: 30, cd: 6, range: 10, sfx: 'buff', desc: '5초 안에 다음 기본 공격에 추가 피해를 주고 적을 경직시킵니다.',
        plan: anyIn(10),
        cast(b, u) {
          b.buff(u, 'jetpunch', 5, { name: '제트펀치 준비' });
          u.bm.push({ until: b.t + b.sec(5), once: true, fn(bb, uu, t) { ring(bb, t.x, t.y, 5, '#fb923c'); hit(bb, uu, t, 'phys', bb.raw(uu, 40, 0.8), '제트펀치'); bb.cc(uu, t, 'stagger', 0.7); uu.st = uu.st.filter(s => s.key !== 'jetpunch'); } });
        } }
    ],
    ult: { id: 'mg_ult', tags: ['gapclose', 'control'], name: '제트 오버', cd: 36, range: 200, move: true, sfx: 'dash', desc: '지정한 적에게 거리와 상관없이 날아가 피해를 주고 기절시킵니다.',
      plan: weakFoe(99),
      cast(b, u, pl) {
        const t = pl.t, away = u.team === 0 ? -1 : 1; b.blink(u, t.x + away * 4, t.y); ring(b, t.x, t.y, 8, '#fb923c');
        hit(b, u, t, 'phys', b.raw(u, 120, 1.25), '제트 오버'); b.cc(u, t, 'stun', 1.7);
      } }
  };

  /* ================= 11. 아리아 ================= */
  FD.aria = {
    id: 'aria', name: '아리아', role: 'warrior', color: '#f472b6', title: '기동기체 사이보그 전사',
    concept: '"더이상 조종당하고 있지는 않겠어."',
    stats: { hp: 920, mp: 240, aspd: 0.9, spd: 7.8, atk: 54, ap: 40, def: 32, res: 32, ten: 0.10, pen: 0.08, ls: 0, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.1, style: {} },
    form0: 'ground',
    look: {
  hair: '#1f2937', skin: '#fbe0d0', body: '#9ca3af', acc: '#fb923c', res: 2,
  pal: {
    H: '#1f2937', J: '#0b1220', G: '#4b5563',          // 검정 머리 / 머리 음영 / 머리 윤기
    S: '#fbe0d0', D: '#e8b9a3', E: '#0b0f1f', P: '#f472b6',   // 피부 / 음영 / 눈 / 눈동자·입술
    L: '#d1d5db', M: '#9ca3af', N: '#6b7280', O: '#374151',   // 회색 장갑 (밝음 → 어두움)
    K: '#111827', X: '#f3f4f6',                        // 관절 어둠 / 관절 링 하이라이트
    F: '#fb923c', Y: '#fde047'                         // 제트 발광 / 중심광
  },
  rows: [
    '..............HHHH..............',
    '............JHHHHHHJ............',
    '..........JHHHGHHGHHHJ..........',
    '.........JHHGHHHHHHGHHJ.........',
    '.........JHHHSSSSSSHHHJ......LL.',
    '.........JHHSPESSEPSHHJ.....LMMN',
    '.........JHHSSSSSSSSHHJ.....LFFN',
    '.........JHHSDSPPSDSHHJ.....LYYN',
    '.........JHHH.DSSD.HHHJ.....LFFN',
    '........JHHH..SSSS..HHHJ....LMMN',
    '...LLLLLLHHH.NOOOON.HHHLLLLLLMMN',
    '..LMMKKMMJH.NMLOOLMN.HJMMKKMLMMN',
    '..LMKXXKMHJNMMLOOLMMNJHMKXXKNNNN',
    '...NKXN..NMMLLMNNMLLMMN..NXKNLMN',
    '...NMLN..NLLMMMNNMMMLLN..NLMN.MN',
    '...NMMN...NLLMMNNMMLLN...NMMN.MN',
    '...NMLN....NMMMNNMMMN....NLMN.NN',
    '...NMMN....NLMLNNLMLN..NLLLLLLN.',
    '...NMLN....NKOKOOKOKN.NLMMMMMMLN',
    '...NKXN....NOKOOOOKON.NMMXXXXMMN',
    '...NMLN....NKOKOOKOKN.NMMOOOOMMN',
    '...NMLN..NMMLLLOOLLLMMNMOFFFFOMN',
    '...NMMN.NMMLOLMOOMLOLMNMOFYYFOMN',
    '...NMLN.NMKXKMLOOLMKXKNMOFFFFOMN',
    '...NMMN.NMMLLMMOOMMLLMNMMOOOOMMN',
    '...NKKN.NMMLMMN..NMMLMNMMMMMMMMN',
    '...NMMN.NMLOLMN..NMLOLNLMLMLMLMN',
    '....NN..NMMLMMN..NMMLMNMLMLMLMMN',
    '.........NKXKN....NKXKNMXXXXXXMN',
    '.........NMMLMN..NMLMMNNMLLLLMN.',
    '.........NMLLMN..NMLLMNNMMMMMMN.',
    '.........NMOLMN..NMLOMN.NMMMMN..',
    '..........NMMN....NMMN...NNNN...',
    '.........NKXKN....NKXKN.........',
    '........NMMMMMN..NMMMMMN........',
    '.......NNMMMMMN..NMMMMMNN.......'
  ]
},
looks: {
  air: {
    hair: '#1f2937', skin: '#fbe0d0', body: '#9ca3af', acc: '#67e8f9', res: 2,
    pal: {
      H: '#1f2937', J: '#0b1220', G: '#4b5563',
      S: '#fbe0d0', D: '#e8b9a3', E: '#0b0f1f', P: '#f472b6',
      L: '#d1d5db', M: '#9ca3af', N: '#6b7280', O: '#374151',
      K: '#111827', X: '#f3f4f6',
      F: '#fb923c', Y: '#fde047',
      Z: '#67e8f9', W: '#ffffff'                        // 비행 화염(청백)
    },
    rows: [
      '.PP...........HHHH...........PP.',
      'LPPL........JHHHHHHJ........LPPL',
      'LMMNLLL...JHHHGHHGHHHJ...LLLNMML',
      'LOONLMMN.JHHGHHHHHHGHHJ.NMMLNOOL',
      'LMMNLMMN.JHHHSSSSSSHHHJ.NMMLNMML',
      'LOONLMMN.JHHSPESSEPSHHJ.NMMLNOOL',
      'LMMNLFFN.JHHSSSSSSSSHHJ.NFFLNMML',
      'LFFNLFFN.JHHSDSPPSDSHHJ.NFFLNFFL',
      'LYYNLYYN.JHHH.DSSD.HHHJ.NYYLNYYL',
      'LFFNLFFNJHHH..SSSS..HHHJNFFLNFFL',
      'LMMLLLLLLHHH.NOOOON.HHHLLLLLLMML',
      'LMLMMKKMMJH.NMLOOLMN.HJMMKKMMLML',
      'NNLMKXXKMHJNMMLOOLMMNJHMKXXKMLNN',
      'OFFONKXN.NMMLLMNNMLLMMN.NXKNOFFO',
      'ZWWZNMLN.NLLMMMNNMMMLLN.NLMNZWWZ',
      'ZWWZNMMN..NLLMMNNMMLLN..NMMNZWWZ',
      'ZWWZNMLN...NMMMNNMMMN...NLMNZWWZ',
      '.ZWZNMMN...NLMLNNLMLN...NMMNZWZ.',
      '.ZWZNMLN...NKOKOOKOKN...NLMNZWZ.',
      '.ZZ.NKXN...NOKOOOOKON...NXKN.ZZ.',
      '..Z.NMLN...NKOKOOKOKN...NLMN.Z..',
      '....NMMN.NMMLLLOOLLLMMN.NMMN....',
      '....NMLNNMMLOLMOOMLOLMMNNLMN....',
      '....NMMNNMKXKMLOOLMKXKMNNMMN....',
      '....NKKNNMMLLMMOOMMLLMMNNKKN....',
      '....NMMNNMMLMMN..NMMLMMNNMMN....',
      '.....NN.NMLOLMN..NMLOLMN.NN.....',
      '........NMMLMMN..NMMLMMN........',
      '.........NKXKN....NKXKN.........',
      '.........NMMLMN..NMLMMN.........',
      '.........NMLLMN..NMLLMN.........',
      '.........NMOLMN..NMLOMN.........',
      '..........NMMN....NMMN..........',
      '.........NKXKN....NKXKN.........',
      '........NMMMMMN..NMMMMMN........',
      '........NMMMMMN..NMMMMMN........'
    ]
  }
},
    passive: { name: '기동기체 아리아', desc: '스킬을 쓸 때마다 중첩이 쌓이며 스킬 피해량이 6%씩 증가합니다(최대 6중첩). 지상 모드: 방어·저항 +30% / 공중 모드: 이동속도 +30%.',
      init(b, u) { u.mem.n = 0; },
      skillMul(b, u) { return 1 + 0.06 * u.mem.n; },
      onSkill(b, u, sk) { if (sk.id !== 'ar_ult') u.mem.n = Math.min(6, u.mem.n + 1); },
      stat(b, u, k, v) { if (u.form === 'ground' && (k === 'def' || k === 'res')) return v * 1.3; if (u.form === 'air' && k === 'spd') return v * 1.3; return v; },
      tick(b, u) { u.gauge = { label: u.form === 'ground' ? '지상' : '공중', val: u.mem.n, max: 6, color: u.form === 'ground' ? '#f472b6' : '#67e8f9' }; },
      onForm(b, u, form) {
        if (form === 'air') { u.role.range = 22; u.role.kite = 12; u.role.backline = true; u.role.front = false; u.glow = '#67e8f9'; }
        else { u.role.range = 6; u.role.kite = 0; u.role.backline = false; u.role.front = true; u.glow = null; }
      } },
    forms: {
      ground: [
        { id: 'ar_g1', tags: ['control'], name: '아리아-처형', cost: 40, cd: 8, range: 9, sfx: 'nuke', desc: '[지상] 아리아를 꺼내 적을 공격해 피해를 주고 기절시킵니다.',
          plan: foeIn(9),
          cast(b, u, pl) { const t = pl.t; ring(b, t.x, t.y, 6, '#f472b6'); hit(b, u, t, 'phys', b.raw(u, 50, 0.95), '아리아-처형'); b.cc(u, t, 'stun', 1.0); } },
        { id: 'ar_g2', name: '아리아-결집', cost: 40, cd: 9, range: 11, sfx: 'aoe', desc: '[지상] 아리아를 꺼내 땅을 찍어 주변에 피해를 주고 자신 쪽으로 살짝 끌어당깁니다.',
          plan: anyIn(11),
          cast(b, u) { ring(b, u.x, u.y, 12, '#f472b6'); b.inCircle(b.foes(u), u.x, u.y, 12).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 30, 0.7, 0.2), '아리아-결집', { splash: true }); b.knock(u, e, -6, u); }); } }
      ],
      air: [
        { id: 'ar_a1', name: '아리아-요격', cost: 40, cd: 6, range: 34, sfx: 'nuke', desc: '[공중] 미사일 3발을 날려 피해를 줍니다.',
          plan: foeIn(34),
          cast(b, u) {
            const fs = b.foes(u).filter(e => b.dist(u, e) <= 36);
            for (let i = 0; i < 3; i++) { const t = fs[Math.floor(Math.random() * fs.length)]; if (!t) break; b.later(i * 0.18, bb => { if (u.alive && t.alive) { beam(bb, u, t.x, t.y, 2, '#67e8f9'); hit(bb, u, t, 'magic', bb.raw(u, 20, 0.25, 0.4), '아리아-요격', { splash: true }); } }); }
          } },
        { id: 'ar_a2', name: '아리아-열풍', cost: 40, cd: 7, range: 16, sfx: 'aoe', desc: '[공중] 전방에 열풍을 뿜어 피해를 주고 화상(치유량 감소)을 입힙니다.',
          plan: foeIn(16),
          cast(b, u, pl) { cone(b, u, pl.t, 15, 0.7, '#fb923c'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 15, 0.7).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 34, 0.1, 0.7), '아리아-열풍', { splash: true }); b.cc(u, e, 'burn', 4); }); } }
      ]
    },
    ult: { id: 'ar_ult', name: '운용변환', cd: 6.5, timed: true, range: 60, sfx: 'buff', desc: '아리아의 모드를 변환합니다. 지상 모드에서는 방어력·저항력이, 공중 모드에서는 이동속도가 상승합니다.',
      plan: (b, u, en, al, strict) => {
        const n = b.nearest(u, en); if (!n) return null; const d = b.dist(u, n), to = u.form === 'ground' ? 'air' : 'ground';
        if (!strict) return { to };
        if (u.form === 'ground') return (u.hp < u.maxHp * 0.5 && d < 16) || d > 30 ? { to } : null;
        return d < 9 && u.hp > u.maxHp * 0.45 ? { to } : null;
      },
      cast(b, u, pl) { b.setForm(u, pl.to); ring(b, u.x, u.y, 9, pl.to === 'air' ? '#67e8f9' : '#f472b6'); } }
  };

  /* ================= 12. 팹멘 ================= */
  /* 팹멘 수치 — 체술(hits 번째 적중에 추가 피해+경직, 대상별 cd 초 쿨) · 파쇄권(방어 감소) · 금강불괴(무적 vDur초 + 공속 rush배) · 영웅등장(방어·저항 +gMul, gDur초) */
  const FB = { hits: 3, cd: 6, pBase: 25, pAtk: 0.6, stag: 0.7, defDown: 0.25, defDur: 5, vDur: 1.5, rush: 1.6, gDur: 6, gMul: 0.3 };
  FD.fabman = {
    id: 'fabman', name: '팹멘', role: 'warrior', color: '#ef4444', title: '맨손의 격투가 히어로',
    concept: '"영웅 등장이요!"',
    stats: { hp: 1060, mp: 180, aspd: 1.0, spd: 8.2, atk: 64, ap: 0, def: 38, res: 30, ten: 0.15, pen: 0.08, ls: 0, range: 6 },
    basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 1.2, style: { peel: true, stick: 'carry', ult: 'save' } },
    look: {
  hair: '#1e2a4a', skin: '#e6b89c', body: '#1e2a4a', acc: '#b91c1c', res: 2,
  pal: {
    N: '#1e2a4a', n: '#141c33',                       // 남색 슈트 / 어두운 남색
    G: '#6b7280', g: '#8b93a1',                       // 회색 소매·복근 / 하이라이트
    R: '#7f1d1d', r: '#b91c1c',                       // 암적색 파이핑 / 밝은 붉은색(엠블럼 주먹)
    M: '#5b1a2a', m: '#7a2638',                       // 와인색 장갑·부츠 / 하이라이트
    K: '#151a2b', O: '#3a4150',                       // 벨트 / 파우치
    S: '#e6b89c', D: '#b9826a', E: '#0b0f1f'          // 턱 피부 / 입 / 눈
  },
  rows: [
    '............NNNNNNNN............',
    '...........NRNNNNNNRN...........',
    '..........NRRNNNNNNRRN..........',
    '.........NNRRNNNNNNRRNN.........',
    '.........NNNEENNNNEENNN.........',
    '.........NNNNNNNNNNNNNN.........',
    '.........NNSSSSSSSSSSNN.........',
    '.........NNSSDDDDDDSSNN.........',
    '..........NSSSSSSSSSSN..........',
    '...........NNNNNNNNNN...........',
    '.......NNNNNNNNNNNNNNNNNN.......',
    '.NNNNNNNNNRRRRRRRRRRRRNNNNNNNNN.',
    '.NNNNNNNNNNNNNNNNNNNNNNNNNNNNNN.',
    '.NNNNNNNNRRRRRRRRRRRRRRNNNNNNNN.',
    '.NRGGGGGNRRnnrrrrrrnnRRNGGGGGRN.',
    '.NRGgGGGNRRnnrrrrrrnnRRNGGGgGRN.',
    '.NRGGGGGNRNRnnrrrrnnRNRNGGGGGRN.',
    '.NRGGgGGNRNNRnnrrnnRNNRNGGgGGRN.',
    '.NRGGGGGNRNNNNNRRNNNNNRNGGGGGRN.',
    '.NRGGGGNNNRGGGGnnGGGGRNNNGGGGRN.',
    '.NRGgGGN.NRgGGGnnGGGgRN.NGGgGRN.',
    '..NRGGGN.NRGGGGnnGGGGRN.NGGGRN..',
    '..NRGGGN.NRGgGGnnGGgGRN.NGGGRN..',
    '..NRGGGN.KKKKKKKKKKKKKK.NGGGRN..',
    '..NRGgGN.KOOKKRRRRKKOOK.NGgGRN..',
    '..MMMMMM.KKKKKKKKKKKKKK.MMMMMM..',
    '.MMmMMMMNRNNNNNNNNNNNNRNMMMMmMM.',
    '.MMMMMMMNRNNNNN..NNNNNRNMMMMMMM.',
    '..MMMMM.NRNNNNN..NNNNNRN.MMMMM..',
    '........NRNNNNN..NNNNNRN........',
    '........NRnNNNn..nNNNnRN........',
    '.........NRNNNn..nNNNRN.........',
    '.........NRNNNn..nNNNRN.........',
    '.........MMMMMM..MMMMMM.........',
    '.......MMMMMMMM..MMMMMMMM.......',
    '......MMMMMMMMM..MMMMMMMMM......'
  ]
},
    passive: { name: '체술', desc: '팹멘의 기본공격을 한 대상이 3회 맞으면 추가 피해를 입고 경직됩니다. (대상마다 재사용 대기시간이 있습니다)',
      /* 체술: 대상별로 타수를 세어 FB.hits 번째 적중에 추가 피해 + 경직. 발동 후에는 FB.cd 초 동안 그 대상에게는 다시 쌓이지 않음 */
      onBasic(b, u, t, res) {
        if (res.dealt < 0 || !t.alive) return;
        const m = u.mem.fb = u.mem.fb || {}, k = t.id, s = m[k] = m[k] || { n: 0, until: 0 };
        if (b.t < s.until) return;
        s.n++;
        if (s.n < FB.hits) { if (s.n === FB.hits - 1) ring(b, t.x, t.y, 3, '#fca5a5'); return; }      // 마지막 한 대 전에 작은 표시
        s.n = 0; s.until = b.t + Math.max(1, Math.round(FB.cd * 1000 / CONFIG.battle.tickMs));
        ring(b, t.x, t.y, 6, '#ef4444');
        b.deal(u, t, { type: 'phys', raw: b.raw(u, FB.pBase, FB.pAtk), via: '체술', skill: true, noPassive: true });
        if (t.alive) b.cc(u, t, 'stagger', FB.stag);
      } },
    skills: [
      { id: 'fb_s1', name: '파쇄권', cost: 35, cd: 7, range: 9, sfx: 'nuke',
        desc: '전방을 주먹으로 쳐 범위 안의 적에게 피해를 줍니다. 가장 가까운 적은 넉백되고, 나머지는 피해만 받습니다. 맞은 적은 잠시 방어력이 감소합니다.',
        plan: foeIn(9),
        cast(b, u, pl) {
          cone(b, u, pl.t, 9, 0.7, '#ef4444');
          const hits = b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 9, 0.7); if (!hits.length) return;
          const near = hits.reduce((m, e) => (b.dist(u, e) < b.dist(u, m) ? e : m), hits[0]);        // 가장 가까운 적만 넉백
          hits.forEach(e => {
            hit(b, u, e, 'phys', b.raw(u, 50, 1.0), '파쇄권', { splash: true });
            if (e.alive) b.buff(e, 'fb_break', FB.defDur, { name: '파쇄', good: false, mul: { def: 1 - FB.defDown }, src: u });
          });
          if (near.alive) b.knock(u, near, 8);
        } },
      { id: 'fb_s2', name: '금강불괴', cost: 40, cd: 14, range: 12, sfx: 'shield',
        desc: `${FB.vDur}초 동안 무적 상태가 되고 공격 속도가 크게 상승합니다.`,
        /* 쓰는 때: 적이 가까이 있고, 무적으로 버티는 동안 들어올 예상 피해(주변 적 공격력×공속×지속)가 이미 잃은 체력 비율보다 클 때 */
        plan: (b, u, en) => {
          const near = en.filter(e => b.dist(u, e) <= 12); if (!near.length) return null;
          const dps = near.reduce((s, e) => s + b.eff(e, 'atk') * b.eff(e, 'aspd'), 0), win = dps * FB.vDur / Math.max(1, u.hp), lost = 1 - u.hp / u.maxHp;
          return win >= lost || b.t - u.hitT < 6 && win > 0 ? {} : null;
        },
        cast(b, u) {
          b.buff(u, 'invuln', FB.vDur, { name: '금강불괴', f: { invuln: true } });
          b.buff(u, 'fb_rush', FB.vDur, { name: '금강불괴 · 맹공', mul: { aspd: FB.rush } });
          ring(b, u.x, u.y, 7, '#fbbf24');
        } }
    ],
    ult: { id: 'fb_ult', name: '영웅등장', cd: 38, range: 200, move: true, sfx: 'aoe', desc: '하늘로 솟아올라 아군 위치로 낙하합니다. 아군에게 보호막을 씌우고 주변 적에게 피해를 주며 넉백시킵니다. 착지 후 잠시 동안 자신과 주변 아군의 방어력과 저항이 상승합니다.',
      plan: (b, u, en, al, strict) => {
        const others = al.filter(a => a !== u); const pool = others.length ? others : [u];
        const a = b.lowest(pool); if (strict && !en.some(e => Math.hypot(e.x - a.x, e.y - a.y) <= 40)) return null;
        return { a };
      },
      cast(b, u, pl) {
        const a = pl.a; b.buff(u, 'hero_air', 0.9, { name: '상승', good: true, f: { hidden: true, invuln: true, stun: true } });
        const x = a.x, y = a.y;
        b.later(0.9, bb => {
          if (!u.alive) return; const ax = a.alive ? a.x : x, ay = a.alive ? a.y : y; bb.blink(u, ax, ay); ring(bb, u.x, u.y, 12, '#ef4444');
          bb.inCircle(bb.friends(u), u.x, u.y, 12).forEach(f => {
            bb.shield(u, f, 110 + 0.6 * bb.eff(u, 'atk'), 4, '영웅등장');
            bb.buff(f, 'fb_guard', FB.gDur, { name: '영웅의 기세', mul: { def: 1 + FB.gMul, res: 1 + FB.gMul }, src: u });      // 자신과 아군: 방어·저항 상승
          });
          bb.inCircle(bb.foes(u), u.x, u.y, 12).forEach(e => { hit(bb, u, e, 'phys', bb.raw(u, 80, 1.0), '영웅등장', { splash: true }); bb.knock(u, e, 10); });
        });
      } }
  };

/* ================= 13. 카인 ================= */
  const frost = (b, u, t, n) => { if (!t.alive) return; t.mem.frost = (t.mem.frost || 0) + n; if (t.mem.frost >= 3) { t.mem.frost = 0; b.cc(u, t, 'freeze', 1.6); } };
  FD.kain = {
    id: 'kain', name: '카인', role: 'mage', color: '#7dd3fc', title: '얼음 마법사',
    concept: '"마지막남은 내 가족..내가 지켜야해..."',
    stats: { hp: 690, mp: 320, aspd: 0.85, spd: 7.4, atk: 25, ap: 56, def: 20, res: 28, ten: 0, pen: 0.12, ls: 0, range: 24 },
    basic: { type: 'magic', atk: 0.6, ap: 0.45, proj: 'bolt' }, ai: { backline: true, kite: 14, threat: 0.85, style: { ult: 'open' } },
    look: {
  res: 2,
  pal: {
    B: '#0e7490', b: '#0a5568', A: '#7dd3fc',                  // 코트 / 코트 음영 / 하늘색 포인트
    F: '#cfe1ef', f: '#93b5cf',                                // 흰 모피 / 모피 음영
    H: '#ffffff', h: '#c4def2',                                // 흰 머리 / 머리 음영
    S: '#ffe3d1', s: '#ecbfa0', E: '#101428', I: '#38bdf8',   // 피부 / 피부 음영 / 눈선 / 홍채
    p: '#ffb3c7', P: '#e87fa0',                                // 볼터치 / 입술
    Q: '#f0ffff', C: '#a5f3fc', c: '#22a6d6',                  // 결정 하이라이트 / 본체 / 음영
    T: '#b9c8dd', t: '#6b7fa0',                                // 봉 / 봉 음영
    L: '#cfe9f7', l: '#8fbdd6', D: '#164e63'                   // 타이츠 / 타이츠 음영 / 부츠
  },
  rows: [
    '......................QQ........',
    '.....................cQQc.......',
    '....................cCQQCc......',
    '...................cCCQQCCc.....',
    '..................AcCCQQCCcA....',
    '.........BBBB......cCCQQCCc.....',
    '.......BBBBBBBB.....cCQQCc......',
    '......BFFFFFFFFB.....cQQc.......',
    '......BFHHhhHHFB......QQ........',
    '......BFHSSSSHFB.....tAAt.......',
    '......BFEESSEEFB......Tt........',
    '......BFSISSISFB......Tt........',
    '......BFpSSSSpFB......Tt........',
    '......BFSSPPSSFB......Tt........',
    '......BFFsSSsFFB......Tt........',
    '.....FfFFFFFFFFfF.....Tt........',
    '....FFHHBBBBBBHHFF....Tt........',
    '....BFHhBBAABBhHFB....Tt........',
    '....bBHHBBAABBHHBB....Tt........',
    '....bBHhBBAABBhHBBB...Tt........',
    '....bBhhBBAABBhhBBBBB.Tt........',
    '....fFBhBBAABBhBBBBBBfFFf.......',
    '....fFBAAAQQAAABBb...fFFf.......',
    '.....BBBBBAABBBBB.....Tt........',
    '....BBBBBBAABBBBBB....Tt........',
    '....BBBABBAABBABBB....Tt........',
    '...bBBBBBBAABBBBBBb...Tt........',
    '...bBBABBBAABBBABBb...Tt........',
    '..FFFFFFFFFFFFFFFFFF..Tt........',
    '...fFfFfFfFfFfFfFfF...Tt........',
    '.......LLl..lLL.......Tt........',
    '.......LLl..lLL.......Tt........',
    '.......LLl..lLL.......Tt........',
    '......FFFF..FFFF......Tt........',
    '......DDDD..DDDD......Tt........',
    '.....DDDDD..DDDDD.....tt........'
  ]
},
    passive: { name: '분쇄', desc: '빙결 상태인 적에게 스킬이 적중하면 추가 피해를 줍니다.',
      onDealt(b, u, t, res, o) { if (o.skill && t.alive && t.st.some(s => s.key === 'freeze')) { ring(b, t.x, t.y, 4, '#e0f2fe'); b.deal(u, t, { type: 'magic', raw: b.raw(u, 28, 0, 0.35), via: '분쇄', noPassive: true, noLeech: true }); } } },
    skills: [
      { id: 'kn_s1', name: '냉기방출', cost: 50, cd: 8, range: 16, sfx: 'aoe', desc: '1.2초간 전방에 냉기를 방출해 피해를 줍니다. 일정량 맞은 적은 빙결됩니다.',
        plan: foeIn(16),
        cast(b, u, pl) {
          b.buff(u, 'channel', 1.2, { name: '냉기방출', f: { channel: true }, quiet: true });
          [0.15, 0.45, 0.75, 1.05].forEach(s => b.later(s, bb => {
            if (!u.alive || !bb.has(u, 'channel')) return; const t = bb.nearest(u, bb.foes(u)); if (!t) return;
            cone(bb, u, t, 17, 0.55, '#7dd3fc');
            bb.inCone(bb.foes(u), u, t.x, t.y, 17, 0.55).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 14, 0, 0.32), '냉기방출', { splash: true }); frost(bb, u, e, 1); });
          }));
        } },
      { id: 'kn_s2', name: '빙결화', cost: 35, cd: 4, range: 14, sfx: 'nuke', desc: '가까운 거리에 얼음송곳을 날려 피해를 주고 둔화시킵니다.',
        plan: foeIn(14),
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 16); beam(b, u, e.x, e.y, 3.2, '#e0f2fe'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.2).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 50, 0, 0.9), '빙결화', { path: true }); b.cc(u, x, 'slow', 1.5, { amt: 0.25 }); frost(b, u, x, 1); }); } }
    ],
    ult: { id: 'kn_ult', name: '얼음 폭격', cd: 36, range: 40, sfx: 'aoe', desc: '4초간 위에서 얼음을 쏟아부어 넓은 범위에 피해를 줍니다. 일정량 맞은 적은 빙결됩니다.',
      plan: (b, u, en) => clusterPick(b, u, en, 40, 16),
      cast(b, u, pl) {
        const c = { x: pl.t.x, y: pl.t.y };
        b.zone({ x: c.x, y: c.y, r: 16, dur: 4.6, owner: u, kind: 'ice', color: '#7dd3fc', every: 0.4,
          onTick(z, bb) { if (bb.t < z.t0 + 10) return; bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 16, 0, 0.3), '얼음 폭격', { splash: true }); frost(bb, u, e, 1); }); } });
      } }
  };

  /* ================= 14. 하이어 ================= */
  FD.hyer = {
    id: 'hyer', name: '하이어', role: 'mage', color: '#fde68a', title: '버프의 고위 마법사',
    concept: '"무엇이 문제인가?"',
    stats: { hp: 700, mp: 340, aspd: 0.8, spd: 7.4, atk: 28, ap: 62, def: 22, res: 32, ten: 0.10, pen: 0.08, ls: 0, range: 22 },
    basic: { type: 'magic', atk: 0.5, ap: 0.4, proj: 'bolt' }, ai: { backline: true, kite: 12, threat: 0.8, style: { peel: true, stick: 'carry', ult: 'save' } },
    look: { pal: { y: '#fde047', Y: '#f59e0b', w: '#fefce8', c: '#67e8f9', e: '#1e1b4b', o: '#fef3c7', q: '#a5f3fc' },
      rows: [
        '....yyyyyyyy....',
        '...y.yyyyyy.y...',
        '...y.yyyyyy.y...',
        '....yyyyyyyy....',
        '.....wwwwww.....',
        '....wwwwwwww....',
        '...wwccccccww...',
        '...wwceeeecww...',
        '...wwccccccww...',
        '....wwwwwwww....',
        '.y..wwooooww..y.',
        '.yy.wooYYoow.yy.',
        '..y.wYYYYYYw.y..',
        '....wYYYYYYw....',
        '....owYYYYwo....',
        '.....owYYwo.....',
        '......owwo......',
        '.......oo.......'],
      weapon: '' },
    passive: { name: '불가침', desc: '받는 상태이상의 지속시간이 대폭(약 절반) 줄어듭니다.',
      stat(b, u, k, v) { return k === 'ten' ? 1 - (1 - v) * 0.5 : v; } },
    skills: [
      { id: 'hy_s1', name: '코스믹에너지', cost: 40, cd: 5, range: 30, sfx: 'nuke', sup: true, desc: '전방에 에너지를 쏴 적에게 피해를 줍니다. 아군이 맞으면 체력을 회복합니다.',
        plan: (b, u, en, al) => {
          const t = b.nearest(u, en.filter(e => b.dist(u, e) <= 30)); if (t) return { t };
          const a = b.lowest(al.filter(x => x !== u && x.hp < x.maxHp * 0.6 && b.dist(u, x) <= 30)); return a ? { t: a } : null;
        },
        cast(b, u, pl) {
          const e = lineEnd(b, u, pl.t, 32); beam(b, u, e.x, e.y, 4, '#fde047');
          b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 4).forEach(x => hit(b, u, x, 'magic', b.raw(u, 40, 0, 0.75), '코스믹에너지', { path: true }));
          b.inLine(b.friends(u).filter(a => a !== u), u.x, u.y, e.x, e.y, 4).forEach(a => b.heal(u, a, b.raw(u, 40, 0, 0.8), '코스믹에너지'));
        } },
      { id: 'hy_s2', name: '코스믹 베리어', cost: 50, cd: 9, range: 30, sfx: 'shield', desc: '잠시 아군에게 보호막을 제공합니다. 보호막이 유지되는 동안 공격력과 주문력이 상승합니다.',
        plan: (b, u, en, al) => {
          if (!en.some(e => b.dist(u, e) <= 40)) return null;
          const l = al.filter(a => b.dist(u, a) <= 30 && !a.st.some(s => s.key === 'shield_코스믹 베리어')); const a = b.lowest(l); return a ? { a } : null;
        },
        cast(b, u, pl) { const a = pl.a; b.shield(u, a, b.raw(u, 80, 0, 0.9), 4.5, '코스믹 베리어'); b.buff(a, 'cosmic_b', 4.5, { name: '코스믹 베리어', mul: { atk: 1.15, ap: 1.15 } }); ring(b, a.x, a.y, 6, '#fde047'); } }
    ],
    ult: { id: 'hy_ult', name: '각성', cd: 40, range: 30, sfx: 'shield', desc: '잠시 자신과 주변 아군을 무적 상태로 만듭니다.',
      plan: (b, u, en, al, strict) => {
        if (!en.some(e => b.dist(u, e) <= 35)) return null;
        if (!strict) return {}; return al.some(a => a.hp < a.maxHp * 0.4) ? {} : null;
      },
      cast(b, u) { ring(b, u.x, u.y, 20, '#fde047'); b.inCircle(b.friends(u), u.x, u.y, 20).forEach(a => b.buff(a, 'invuln', 2.5, { name: '각성', f: { invuln: true } })); } }
  };

  CONFIG.fighterOrder = ['deathkaiser', 'alien', 'crow', 'swordsaint', 'sarcoza', 'warrior', 'dash', 'wind', 'thunderbolt', 'magnum', 'aria', 'fabman', 'kain', 'hyer'];
  CONFIG.fighterOrder.forEach(id => { const f = FD[id], R = CONFIG.roles[f.role]; f.icon = R.icon; f.roleName = R.name; });
})();


/* ================================================================== */
/* ▼▼ roster-mage-guardian */
/* ================================================================== */
/* fighters2.js — 추가 파이터 13명 (마법사 6 · 수호자 7). 구조/수치 조절 방법은 fighters.js 와 동일합니다. */

(() => {
  const FD = CONFIG.fighters;

  const { foeIn, anyIn, clusterPick, weakFoe, hit, beam, lineEnd, cone, ring, dashTo, lock } = FKit;
  const air = (b, u, e, d) => { if (!e.alive || e.st.some(s => s.ccImmune || s.invuln)) return; b.buff(e, 'airborne', d, { name: '에어본', good: false, f: { stun: true }, src: u }); };
  const barrier = (b, u, x, y, r, hp, dur, color) => b.zone({ x, y, r, dur, owner: u, kind: 'barrier', color, hpS: hp });
  const hurtAlly = (b, u, al, r) => b.lowest(al.filter(a => a !== u && a.hp < a.maxHp * 0.6 && b.dist(u, a) <= r));
  const mageBasic = { type: 'magic', atk: 0.5, ap: 0.5, proj: 'bolt' };
  const meleeBasic = { type: 'phys', atk: 1, ap: 0, proj: 'melee' };

/* ================= 15. 셀리맨더 ================= */
  const marked = (u, t) => t.st.some(s => s.key === 'sal_mark' && s.src === u);
  const salRes = (b, u, t, k) => { const a = Math.max(0, b.eff(t, 'res') * (1 - Math.min(0.9, Math.max(0, b.eff(u, 'pen'))))); return (100 + a) / (100 + a * (1 - k)); };
  FD.salamander = {
    id: 'salamander', name: '셀리맨더', role: 'mage', color: '#fb923c', title: '화염정령',
    concept: '"어떻게 불태워줄까?"',
    stats: { hp: 800, mp: 330, aspd: 0.85, spd: 7.6, atk: 28, ap: 82, def: 20, res: 26, ten: 0, pen: 0.14, ls: 0, range: 24 },
    basic: mageBasic, ai: { backline: true, kite: 13, threat: 0.85, style: { ult: 'finish' } },
    look: { res: 2, pal: { y: '#ffe066', Y: '#fff4b0', o: '#ff9f1c', O: '#f97316', r: '#ef4444', R: '#b91c1c', s: '#d98a52', S: '#a95a33', c: '#f0a566', e: '#ff6a1a', a: '#ffb300', A: '#fff2b3', k: '#2a0f0a', m: '#8a3a2a', b: '#3d2621', B: '#65402f', v: '#94664c', x: '#59514f', X: '#8b837f', g: '#ff7a1a', G: '#ffd27a', p: '#3a241d' },
      rows: [
        '............y.yyyy.y............',
        '........y.yoyyoyyoyyoy.y........',
        '......o.yoyooyoyyoyooyyy.o......',
        '.....o.yooyOooyyyyooOyooy.o.....',
        '....y.yoOrOyooOyyOooyOrOoy.y....',
        '.....oOyoORrooyyyyoorROoyOoy....',
        '..y..oOrOyooRooyyooRooyOrOo..y..',
        '...ooOrOoOyssssssssssyOoOrOoo...',
        '..y.oOrOoOyskkksskkksyOoOrOo.y..',
        '...ooOrOoOesaAssssAasyOoOrOyo...',
        '..O.oOrOoOysessSSssSsyOoOrOoyO..',
        '...y.rOrOoysssmmmmsssyoOrooyy...',
        '....oyrOrOoySesSSssSyoOrOoOyo...',
        '...ooo.rrOoyyssssssyyoOrroOYyo..',
        '....yo..bBBBvBbggbBvBBBb.OoyyO..',
        '....O.xXxbBBvBgbbgBvBBbxXx.ooyo.',
        '.....xXXxsscsesSSsssessxXXx.oy..',
        '.....xbbsecsseSssSesscssbbx.....',
        '..y...sSxbBvBBbbbbBBvebxSs......',
        '.....ssSbBBvBgBbbBgBvBBbSss.....',
        '....ssS.bBvBBBbggbBBBvBb.Sys....',
        '....ssS.bBeBgGBbbBGgBBBb.Sss....',
        '...bBgb.bBvBBBbbbbBBBvBb.bgBb...',
        '..obgBb.xbBBgBbbbbBgBBbx.bBybo..',
        '..ybBgb..bBvBgbbbbgBvBb..bgBby..',
        '..oxbbx...cssesSSsessc...xbbxo..',
        '..ysSs..xbbBBBvXXvBBBbbx..sSsy..',
        '..osSs..pBppppp..pppppBp..sSso..',
        '..OSyS...pBpppp..ppppBp...SySy..',
        '...yo....ppBppg..gppBpp....oy...',
        '...o....xXpBpgp..pgpBpXxy...o...',
        '.........pppBgp..pgBppp.........',
        '........bbBBbbb..bbbBBbb........',
        '........bbbBbbb..bbbBbbb....y...',
        '...y..oyoOrOyoYyyYoyOrOoyo......',
        '.....yoOrRrOoyoYYoyoOrRrOoy.....'],
      weapon: '' },
    passive: { name: '화염각인', desc: '스킬이 적에게 화염 표식(8초)과 화상(3초)을 남깁니다. 표식이 있는 적은 셀리맨더에게 받는 피해가 15% 증가합니다.',
      onDealt(b, u, t, res, o) { if (o.skill && t.alive && !o.noPassive) { b.buff(t, 'sal_mark', 8, { name: '화염 표식', good: false, src: u, quiet: true }); b.cc(u, t, 'burn', 3, { quiet: true }); } },
      dmgMul(b, u, t, o) { let m = marked(u, t) ? 1.15 : 1; if (o && o.basic && u.st.some(s => s.key === 'fireblade')) m *= 2 * salRes(b, u, t, 0.4); return m; },
      tick(b, u) {
        if (!u.st.some(s => s.key === 'fireblade') || b.stunned(u) || b.gone(u) || u.st.some(s => s.root || s.disarm || s.blind || s.channel) || b.t < (u.mem.slDash || 0)) return;
        const en = b.foes(u).filter(e => !e.struct && !b.hidden(e));
        if (en.some(e => b.dist(u, e) <= 9.5)) return;
        const t = en.filter(e => b.dist(u, e) <= 20).sort((a, c) => b.dist(u, a) - b.dist(u, c))[0]; if (!t) return;
        u.mem.slDash = b.t + b.sec(1.5);
        const e = dashTo(b, u, t, 20, 6); beam(b, u, e.x, e.y, 3, '#fb923c'); b.slide(u, e.x, e.y);
        if (u.cd >= 1) { u.cd -= 1; u.fxAtk = b.t; u.actT = b.t; b.attack(u, t); }
      } },
    skills: [
      { id: 'sl_s1', name: '불의 창', cost: 40, cd: 5, range: 30, sfx: 'nuke', desc: '전방으로 관통하는 불을 날려 직선상의 적에게 피해를 줍니다.', plan: foeIn(30),
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 32); beam(b, u, e.x, e.y, 3, '#fb923c'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3).forEach(x => hit(b, u, x, 'magic', b.raw(u, 50, 0, 0.95), '불의 창', { path: true })); } },
      { id: 'sl_s2', name: '불의칼', cost: 35, cd: 12, range: 20, sfx: 'buff', desc: '6초 동안 기본 공격이 근접 사거리로 바뀌는 대신 피해가 대폭 강화되고(공속 +20%) 적의 저항력 일부(40%)를 무시합니다. 적이 20 거리 안에 있고 근접 사거리 밖이면 적에게 돌진해 공격합니다. 강화 기본 공격은 화염 표식과 화상을 남기고, 표식이 있는 적을 맞히면 표식을 소모해 주변(6)에 폭발 피해와 화상을 줍니다.',
        plan: (b, u, en) => (u.hp >= u.maxHp * 0.4 && en.some(e => !e.struct && b.dist(u, e) <= 20) ? {} : null),
        cast(b, u) {
          const restore = uu => { uu.role.range = uu.f.stats.range; uu.role.kite = 13; };
          u.role.range = 8; u.role.kite = 0; u.glow = '#fb923c'; ring(b, u.x, u.y, 6, '#fb923c');
          b.buff(u, 'fireblade', 6, { name: '불의칼', mul: { aspd: 1.2 }, f: { onEnd(bb, uu) { restore(uu); uu.glow = null; } } });
          u.bm = u.bm.filter(m => m.id !== 'fireblade');
          u.bm.push({ id: 'fireblade', until: b.t + b.sec(6), fn(bb, uu, t) {
            if (!t.alive || t.struct) return;
            if (marked(uu, t)) {
              t.st = t.st.filter(s => !(s.key === 'sal_mark' && s.src === uu));
              ring(bb, t.x, t.y, 6, '#f97316');
              bb.inCircle(bb.foes(uu), t.x, t.y, 6).forEach(e => { hit(bb, uu, e, 'magic', bb.raw(uu, 40, 0, 0.75), '불의칼 폭발', { splash: true, noPassive: true }); bb.cc(uu, e, 'burn', 3, { quiet: true }); });
            } else { bb.buff(t, 'sal_mark', 8, { name: '화염 표식', good: false, src: uu, quiet: true }); bb.cc(uu, t, 'burn', 2, { quiet: true }); }
          } });
        } }
    ],
    ult: { id: 'sl_ult', name: '폭열', cd: 36, range: 45, move: true, sfx: 'dash', desc: '지정 위치로 불이 되어 날아가 피해를 줍니다. 적을 처치하면 한 번 더 사용할 수 있습니다.',
      plan: weakFoe(45),
      cast(b, u, pl) { return boom(b, u, pl.t, 1); },
      recast: { move: true, plan: weakFoe(45), cast(b, u, pl) { boom(b, u, pl.t, 0.9); } } }
  };
  function boom(b, u, t, k) {
    b.blink(u, t.x, t.y + 3); ring(b, t.x, t.y, 9, '#fb923c'); let killed = false;
    b.inCircle(b.foes(u), t.x, t.y, 9).forEach(e => { const r = hit(b, u, e, 'magic', b.raw(u, 90, 0, 1.25) * k, '폭열', { splash: true }); if (r.kill) killed = true; });
    return killed ? { recast: 5 } : {};
  }

  /* ================= 16. 플라즈마 ================= */
  const shockN = (t, b) => ((t.mem.shockT || 0) > b.t ? (t.mem.shock || 0) : 0);
  FD.plasma = {
    id: 'plasma', name: '플라즈마', role: 'mage', color: '#38bdf8', title: '전격정령',
    concept: '"무한한 에너지..."',
    stats: { hp: 730, mp: 320, aspd: 1.0, spd: 7.8, atk: 30, ap: 72, def: 20, res: 28, ten: 0.05, pen: 0.10, ls: 0, range: 22 },
    basic: mageBasic, ai: { backline: true, kite: 11, threat: 0.9, style: {} },
    look: { res: 2,
      pal: { w: '#ffffff', c: '#67e8f9', C: '#22d3ee', b: '#3b82f6', B: '#1e3a8a', p: '#8b5cf6', P: '#4c1d95', y: '#fde047', e: '#0c4a6e' },
      rows: [
        '......y....y.y.y....y...........',
        '........y...cwy...y.............',
        '.......c..ycwccwy..c............',
        '.........yccywcccy..............',
        '...........cwcwc................',
        '..........cPBBPbc...............',
        '..........cbbcpcc...............',
        '.........cwwBccwww..............',
        '.........ceBcBbPec..............',
        '.........wcbwBbbbc..............',
        '.y........cweeeBw...............',
        '..........cbbbbcc...........y...',
        '...c.cwww..cbbcc.wccc...y....c..',
        '....cbBccwcbBBpcccbbbc...cbbbb.y',
        '...cPpbcBcBcbbBccccbbbc.bCCCCCb.',
        'c.cwbbbcppBbBBBCcBBBBpBbCcccccCb',
        '.wwwbbbccBpBbcBbCCbBbbbbCcwwwcCw',
        '.ccbpBc.cbbbwwcpCBBwbbPbCcwwwcCc',
        '.wccBc..cbbbCcCbCCc.cccbCcwwwcCb',
        '.cbBBc..cbBbbccbBBc....yCcccccCb',
        '.cbbPc...wcBBccBPc......bCCCCCb.',
        '.cpPbw...cbcbcBPBc.......bbbbb.y',
        '..cBbw...cpcbbccBc......c....c..',
        '..cccc...cPbcbcPcw.........y....',
        '..ccwcc..cbbbcBPBc..............',
        '..ccwcc.cbbbBbccbc..............',
        '...ccc.ywbwbbbcPcw...y..........',
        '..y.....wwbBcccpbbc.............',
        '.......cbbBc..cbBBw........y....',
        '......ccbBBc..cbBBbc....c.......',
        '.......wbbbc...cBbPc............',
        '......cCBBc....wBBBBc.y.........',
        '......cCwbw.....cBBBc...........',
        '......cCbbc.....cPbbw...........',
        '......cCbc......wbCCc...........',
        '.....ccccccw.....wcwcccc........'],
      weapon: '' },
    passive: { name: '스턴건', desc: '기본 공격이 감전 표식을 남깁니다(최대 5). 표식이 5개인 적에게 스킬이 적중하면 적이 기절합니다.',
      onBasic(b, u, t) {
        t.mem.shock = Math.min(5, shockN(t, b) + 1); t.mem.shockT = b.t + b.sec(8);
        b.buff(t, 'pl_shock', 8, { name: '감전 ' + t.mem.shock, good: false, src: u, quiet: true });
      },
      onDealt(b, u, t, res, o) { if (o.skill && !o.noPassive && t.alive && shockN(t, b) >= 5) { t.mem.shock = 0; t.st = t.st.filter(x => x.key !== 'pl_shock'); b.cc(u, t, 'stun', 1.3); } } },
    skills: [
      { id: 'pl_s1', tags: ['control', 'peel'], stack: { fn: (t, b) => shockN(t, b), min: 5 }, name: '충격파', cost: 40, cd: 6, range: 28, sfx: 'aoe', desc: '전방에 전류를 발사해 피해를 주고 둔화시키며 밀어냅니다.', plan: foeIn(28),
        cast(b, u, pl) { cone(b, u, pl.t, 28, 0.4, '#38bdf8'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 28, 0.4).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 38, 0, 0.7), '충격파', { splash: true }); b.cc(u, e, 'slow', 1.6, { amt: 0.35 }); b.knock(u, e, 6); }); } },
      { id: 'pl_s2', stack: { fn: (t, b) => shockN(t, b), min: 5 }, name: '전하의 창', cost: 35, cd: 6, range: 32, sfx: 'pierce', desc: '전방에 창을 만들어 찌릅니다. 기절 상태의 적에게는 치명 피해(×1.7)를 줍니다.', plan: foeIn(32),
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 33); beam(b, u, e.x, e.y, 3, '#fde047'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3).forEach(x => { const st = x.st.some(s => s.stun); hit(b, u, x, 'magic', b.raw(u, 50, 0, 0.9) * (st ? 1.7 : 1), '전하의 창', { path: true, crit: st }); }); } }
    ],
    ult: { id: 'pl_ult', name: '재충전', cd: 38, range: 28, sfx: 'buff', desc: '잠시 저지불가 상태가 되어 체력과 마나를 회복하고, 다른 스킬의 쿨타임을 초기화합니다.',
      plan: (b, u, en, al, strict) => (en.some(e => b.dist(u, e) <= 28) && (!strict || u.hp < u.maxHp * 0.6 || u.mp < u.mpMax * 0.25) ? {} : null),
      cast(b, u) {
        u.st = u.st.filter(s => !s.cc && !s.knock); b.buff(u, 'unstop', 3, { name: '저지불가', f: { ccImmune: true } });
        b.heal(u, u, u.maxHp * 0.25, '재충전'); u.mp = u.mpMax; for (const k in u.cds) u.cds[k] = 0; ring(b, u.x, u.y, 8, '#38bdf8');
      } }
  };

  /* ================= 17. 네크로 ================= */
  const corroded = t => t.st.some(s => s.key === 'corrode');
  FD.necro = {
    id: 'necro', name: '네크로', role: 'mage', color: '#84cc16', title: '방사능 악령',
    concept: '"가루도 남지않게 모두 파괴시켜주마"',
    stats: { hp: 700, mp: 340, aspd: 0.8, spd: 7.2, atk: 26, ap: 72, def: 22, res: 30, ten: 0.05, pen: 0.10, ls: 0, range: 26 },
    basic: mageBasic, ai: { backline: true, kite: 14, threat: 0.85, style: { ult: 'open' } },
    look: { pal: { k: '#0b1020', d: '#334155', m: '#64748b', M: '#94a3b8', g: '#a3e635', G: '#365314', w: '#f1f5f9', r: '#7f1d1d' },
      rows: [
        'k..............k',
        'kk............kk',
        'kkk..........kkk',
        '.kkk........kkk.',
        '..kddddddddddk..',
        '..kdMddddddMdk..',
        '..kggddddddggk..',
        '..kdGgddddgGdk..',
        '...kddddddddk...',
        '...kdwdwwdwdk...',
        '..mkkdkddkdkkm..',
        'mmddddMddMddddmm',
        'wmdmddMddMddmdmw',
        'w.ddmdmddmdmdd.w',
        '..ddmdMddMdmdd..',
        '..m.dmdmmdmd.m..',
        '.m..mdmddmdm..m.',
        'm....m.mm.m....m'],
      weapon: '' },
    passive: { name: '신비한 힘', desc: '네크로의 스킬에 맞은 적은 부식됩니다(최대 3중첩, 중첩당 방어·저항 7% 감소).',
      onDealt(b, u, t, res, o) {
        if (!o.skill || !t.alive || o.noPassive) return;
        const n = Math.min(3, (corroded(t) ? (t.mem.corN || 0) : 0) + 1); t.mem.corN = n;
        b.buff(t, 'corrode', 6, { name: '부식 ' + n, good: false, mul: { def: 1 - 0.07 * n, res: 1 - 0.07 * n }, src: u, quiet: n > 1 });
      } },
    skills: [
      { id: 'ne_s1', name: '파멸포', cost: 40, cd: 6, range: 30, sfx: 'nuke', desc: '에너지를 발사해 피해를 주고 경직시킵니다. 부식된 적에게는 치명 피해(×1.6)를 줍니다.', plan: foeIn(30),
        cast(b, u, pl) { const t = pl.t, c = corroded(t); beam(b, u, t.x, t.y, 4, '#a3e635'); hit(b, u, t, 'magic', b.raw(u, 50, 0, 0.95) * (c ? 1.6 : 1), '파멸포', { crit: c }); b.cc(u, t, 'stagger', 0.6); } },
      { id: 'ne_s2', tags: ['peel', 'escape'], name: '라디오액티브', cost: 45, cd: 9, range: 12, sfx: 'aoe', desc: '주변에 방사능을 발사합니다. 부식된 적은 더 큰 피해(×1.4)를 입습니다. 시전하는 순간 받는 공격을 막아냅니다.', plan: anyIn(12),
        cast(b, u) { b.buff(u, 'block', 0.9, { name: '방사능 방벽', f: { block: true } }); ring(b, u.x, u.y, 13, '#a3e635'); b.inCircle(b.foes(u), u.x, u.y, 13).forEach(e => hit(b, u, e, 'magic', b.raw(u, 36, 0, 0.7) * (corroded(e) ? 1.4 : 1), '라디오액티브', { splash: true })); } }
    ],
    ult: { id: 'ne_ult', name: '파멸요격', cd: 38, range: 45, sfx: 'aoe', desc: '잠시 정지한 채 하늘에서 운석을 떨어뜨려 넓은 범위에 큰 피해를 줍니다.', plan: (b, u, en) => clusterPick(b, u, en, 45, 12),
      cast(b, u, pl) {
        lock(b, u, 2.2); const c = { x: pl.t.x, y: pl.t.y };
        [0.3, 0.75, 1.2, 1.65].forEach((s, i) => b.later(s, bb => {
          if (!u.alive) return; const ex = bb.foes(u), tg = ex.length ? ex[i % ex.length] : null, x = tg ? tg.x : c.x, y = tg ? tg.y : c.y;
          bb.zone({ x, y, r: 12, dur: 0.5, owner: u, kind: 'warn', color: '#a3e635' });
          bb.later(0.5, b2 => { ring(b2, x, y, 12, '#a3e635'); b2.emit({ type: 'star', x, y }); b2.inCircle(b2.foes(u), x, y, 12).forEach(e => hit(b2, u, e, 'magic', b2.raw(u, 70, 0, 0.9), '파멸요격', { splash: true })); });
        }));
      } }
  };

  /* ================= 18. 러스엘러스터 ================= */
  FD.rusellaster = {
    id: 'rusellaster', name: '러스엘러스터', role: 'mage', color: '#6d28d9', title: '저주불꽃의 악령',
    concept: '"이유는 없어...저주는 그저 저주일뿐."',
    stats: { hp: 680, mp: 320, aspd: 0.85, spd: 7.4, atk: 28, ap: 46, def: 22, res: 32, ten: 0.08, pen: 0.08, ls: 0.0, range: 22 },
    basic: mageBasic, ai: { backline: true, kite: 11, threat: 0.85, style: { ult: 'finish' } },
    look: { hair: '#c4b5fd', skin: '#a78bfa', body: '#2e1065', acc: '#a855f7', hairStyle: '3,-1,H;5,-2,H;6,-3,H;7,-2,H;8,-1,H', feat: '4,3,Y;7,3,Y;3,-1,A;8,-1,A', weapon: '11,2,A;11,3,A;12,3,A;11,4,K;11,5,K;11,6,K;11,7,K' },
    passive: { name: '죽음불꽃', desc: '같은 대상을 계속 공격하면 피해량이 점차 상승합니다(최대 +48%). 대상이 바뀌면 초기화됩니다.',
      onDealt(b, u, t, res, o) { if (o.noPassive) return; if (u.mem.last !== t) { u.mem.last = t; u.mem.n = 0; } else u.mem.n = Math.min(8, (u.mem.n || 0) + 1); },
      dmgMul(b, u, t) { return u.mem.last === t ? 1 + 0.06 * (u.mem.n || 0) : 1; },
      tick(b, u) { u.gauge = { label: '불꽃', val: u.mem.n || 0, max: 8, color: '#a855f7' }; } },
    skills: [
      { id: 'ru_s1', name: '영혼나누기', cost: 40, cd: 5, range: 28, sfx: 'nuke', desc: '적에게 시전하면 피해를 주고 자신이 회복합니다. 아군에게 시전하면 아군을 치유합니다.',
        plan: (b, u, en, al) => { const t = b.nearest(u, en.filter(e => b.dist(u, e) <= 28)); if (t) return { t }; const a = hurtAlly(b, u, al, 28); return a ? { t: a, ally: true } : null; },
        cast(b, u, pl) {
          if (pl.ally) { beam(b, u, pl.t.x, pl.t.y, 3, '#34d399'); b.heal(u, pl.t, b.raw(u, 50, 0, 1.0), '영혼나누기'); return; }
          beam(b, u, pl.t.x, pl.t.y, 3, '#a855f7'); const r = hit(b, u, pl.t, 'magic', b.raw(u, 45, 0, 0.8), '영혼나누기'); b.heal(u, u, r.dealt * 0.8 + 15, '영혼나누기');
        } },
      { id: 'ru_s2', tags: ['antiheal', 'amp'], name: '저주불꽃', cost: 40, cd: 8, range: 28, sfx: 'debuff', desc: '적에게 4초간 지속 피해를 주고 화상을 입힙니다. 이 동안 적이 받는 피해가 15% 상승합니다.', plan: foeIn(28),
        cast(b, u, pl) {
          const t = pl.t; b.cc(u, t, 'burn', 5); b.buff(t, 'curse', 5, { name: '저주불꽃', good: false, f: { dmgIn: 1.15 }, src: u });
          for (let i = 1; i <= 5; i++) b.later(i * 0.8, bb => { if (t.alive && u.alive) hit(bb, u, t, 'magic', bb.raw(u, 12, 0, 0.3), '저주불꽃', { dot: true }); });
        } }
    ],
    ult: { id: 'ru_ult', name: '황천길', cd: 38, range: 24, sfx: 'debuff', desc: '적을 제압(기절)하고 체력을 흡수합니다.', plan: foeIn(24),
      cast(b, u, pl) {
        const t = pl.t; b.cc(u, t, 'stun', 2.6); lock(b, u, 2.4);
        [0.6, 1.2, 1.8, 2.4].forEach(s => b.later(s, bb => { if (!u.alive || !t.alive) return; beam(bb, u, t.x, t.y, 3, '#a855f7'); const r = hit(bb, u, t, 'magic', bb.raw(u, 35, 0, 0.65), '황천길'); bb.heal(u, u, r.dealt, '황천길'); }));
      } }
  };

  /* ================= 19. 아오즈 ================= */
  FD.aozu = {
    id: 'aozu', name: '아오즈', role: 'mage', color: '#34d399', title: '미친 과학자',
    concept: '"미쳤어! 이건 내 걸작이야!"',
    stats: { hp: 900, mp: 260, aspd: 0.95, spd: 8.4, atk: 46, ap: 68, def: 30, res: 26, ten: 0.10, pen: 0.10, ls: 0, range: 6 },
    basic: { type: 'magic', atk: 0.6, ap: 0.5, proj: 'melee' }, ai: { front: true, threat: 1.0, style: { engage: true, ult: 'open' } },
        look: { res: 2,
      pal: { W: '#e5e7eb', w: '#cbd5e1', T: '#0f766e', s: '#fde5cf', S: '#e0b99a', h: '#f8fafc', H: '#cbd5e1', G: '#34d399', g: '#10b981', C: '#bbf7d0',
            Y: '#d4a85a', R: '#ef4444', x: '#334155', X: '#64748b', k: '#0b0b12', P: '#475569', b: '#1f2937', B: '#374151' },
      rows: [
        '..........hh.h.hhh.h............',
        '..........hHhhHhhHhhHh..........',
        '.........hhhhhhhhhhhhhh.........',
        '........hhhHHHHHHHHHHhhh........',
        '.......h.hhhhhhhhhhhhhh.h.......',
        '.......h.hhsssssssssshhh........',
        '.........hxxxxxxxxxxxxh.........',
        '.........hxCGGGYYCGGGxh.........',
        '..........xGGgGYYGGgGx..........',
        '..........xxxxxxxxxxxx..........',
        '...........SkwkwkwkkS...........',
        '............SSSSSSSS............',
        '......WWWWWWWWssssWWWWWWWW......',
        '......WwwwwwwwwwwwwwwwwwWW......',
        '......wwwwwWWwTYYTwWwwwwwW......',
        '.....wwwwwwWWwTTTTwWwwwwww......',
        '....wwwwwwwWWwTTTTwWwwwwwww.....',
        '...wwwwwwwWWWwTYYTwWWwwwwwww....',
        '...wwwwwwWWWWwTTTTwWWWwwwwww....',
        '...wwwwwWWWWWwTTTTwgggWwwwww....',
        '...wwwwWWWWWWwTYYTwgggWWwwww....',
        '...wwwwWWWwGwwTTTTwgggWWwwww....',
        '...wwswWWWwRwwTTTTwWgWWWwwsw....',
        '...wwwwWWWxxxxYYYYxxxxWWwwww....',
        '.......WWWwwwwTTTTwWWWWWW.......',
        '........WgWWWwTTTTwWWWWW........',
        '........WWgWWwTYYTwWWgWW........',
        '........WWWWWwTTTTwWWWgW........',
        '..........PPPPTTTTPPPP..........',
        '..........wPwPTTTTPwPw..........',
        '..........PPPPTTTTPPPP..........',
        '..........PPPPP..PPPPP..........',
        '..........PPPPP..PPPPP..........',
        '.........bbbbbbbbbbbbbb.........',
        '.........BBBBBBBBBBBBBB.........',
        '.........bbbbbbbbbbbbbb.........'],
      weapon: '0,9,W;2,9,W;4,9,W;23,9,W;25,9,W;27,9,W;0,10,W;2,10,W;4,10,W;23,10,W;25,10,W;27,10,W;0,11,W;2,11,W;4,11,W;23,11,W;25,11,W;27,11,W;-1,12,x;0,12,x;1,12,x;2,12,x;3,12,x;4,12,x;5,12,x;22,12,x;23,12,x;24,12,x;25,12,x;26,12,x;27,12,x;28,12,x;-1,13,x;0,13,Y;1,13,Y;2,13,Y;3,13,Y;4,13,Y;5,13,x;22,13,x;23,13,Y;24,13,Y;25,13,Y;26,13,Y;27,13,Y;28,13,x;-1,14,x;0,14,Y;1,14,Y;2,14,Y;3,14,Y;4,14,Y;5,14,x;22,14,x;23,14,Y;24,14,Y;25,14,Y;26,14,Y;27,14,Y;28,14,x;-1,15,x;0,15,Y;1,15,Y;2,15,Y;3,15,Y;4,15,Y;5,15,x;22,15,x;23,15,Y;24,15,Y;25,15,Y;26,15,Y;27,15,Y;28,15,x;-1,16,x;0,16,Y;1,16,X;2,16,X;3,16,X;4,16,Y;5,16,x;22,16,x;23,16,Y;24,16,X;25,16,X;26,16,X;27,16,Y;28,16,x;-1,17,x;0,17,k;1,17,G;2,17,G;3,17,G;4,17,k;5,17,x;22,17,x;23,17,k;24,17,G;25,17,G;26,17,G;27,17,k;28,17,x;-1,18,x;0,18,k;1,18,g;2,18,g;3,18,g;4,18,k;5,18,x;22,18,x;23,18,k;24,18,g;25,18,g;26,18,g;27,18,k;28,18,x;-1,19,x;0,19,X;1,19,X;2,19,Y;3,19,X;4,19,X;5,19,x;22,19,x;23,19,X;24,19,X;25,19,Y;26,19,X;27,19,X;28,19,x;-1,20,x;0,20,x;1,20,x;2,20,x;3,20,x;4,20,x;5,20,x;22,20,x;23,20,x;24,20,x;25,20,x;26,20,x;27,20,x;28,20,x;0,21,x;1,21,Y;2,21,Y;3,21,Y;4,21,x;23,21,x;24,21,Y;25,21,Y;26,21,Y;27,21,x;0,22,x;1,22,x;2,22,x;3,22,x;4,22,x;23,22,x;24,22,x;25,22,x;26,22,x;27,22,x' },
    passive: { name: '미치광이', desc: '스킬이 적중하면 3초간 이동속도가 상승합니다.',
      onDealt(b, u, t, res, o) { if (o.skill) b.buff(u, 'mad', 3, { name: '미치광이', mul: { spd: 1.25 }, quiet: true }); } },
    skills: [
      { id: 'az_s1', name: '빅볼', cost: 40, cd: 6, range: 28, sfx: 'nuke', desc: '에너지를 모아 발사합니다. 피해를 주고 둔화시킵니다.', plan: foeIn(28),
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 30); beam(b, u, e.x, e.y, 4.5, '#34d399'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 4).forEach(x => { hit(b, u, x, 'magic', b.raw(u, 50, 0, 0.95), '빅볼', { path: true }); b.cc(u, x, 'slow', 1.8, { amt: 0.35 }); }); } },
      { id: 'az_s2', name: '러프해머', cost: 35, cd: 8, range: 24, move: true, sfx: 'charge', desc: '적에게 돌진하며, 다음 기본 공격에 추가 피해를 주고 기절시킵니다.', plan: foeIn(24, 6),
        cast(b, u, pl) {
          const e = dashTo(b, u, pl.t, 18, 3); b.slide(u, e.x, e.y); b.buff(u, 'roughhammer', 5, { name: '러프해머 준비' });
          u.bm.push({ until: b.t + b.sec(5), once: true, fn(bb, uu, t) { ring(bb, t.x, t.y, 6, '#34d399'); hit(bb, uu, t, 'magic', bb.raw(uu, 45, 0.4, 0.7), '러프해머'); bb.cc(uu, t, 'stun', 1.0); uu.st = uu.st.filter(x => x.key !== 'roughhammer'); } });
        } }
    ],
    ult: { id: 'az_ult', name: '팻보이', cd: 34, range: 24, sfx: 'buff', desc: '잠시 멈춰 미사일을 장전합니다(최대 5발). 장전된 미사일은 기본 공격 때 함께 날아가 피해를 줍니다.', plan: anyIn(24),
      cast(b, u) {
        lock(b, u, 2.0); u.mem.mis = 0;
        [0.4, 0.8, 1.2, 1.6, 2.0].forEach(s => b.later(s, bb => { if (u.alive) u.mem.mis = Math.min(5, (u.mem.mis || 0) + 1); }));
        u.bm.push({ until: b.t + b.sec(32), fn(bb, uu, t) { if (!(uu.mem.mis > 0)) return; uu.mem.mis--; beam(bb, uu, t.x, t.y, 3, '#fde047'); ring(bb, t.x, t.y, 7, '#fde047'); bb.inCircle(bb.foes(uu), t.x, t.y, 7).forEach(e => hit(bb, uu, e, 'magic', bb.raw(uu, 40, 0, 0.7), '팻보이 미사일', { splash: true })); } });
      } },
    gauge: true
  };
  FD.aozu.passive.tick = (b, u) => { u.gauge = u.mem.mis > 0 ? { label: '미사일', val: u.mem.mis, max: 5, color: '#fde047' } : null; };

  /* ================= 20. 하비스트 ================= */
  FD.harvest = {
    id: 'harvest', name: '하비스트', role: 'mage', color: '#7c3aed', title: '저주악령',
    concept: '"가소로운것들."',
    stats: { hp: 800, mp: 320, aspd: 0.9, spd: 7.8, atk: 40, ap: 68, def: 22, res: 28, ten: 0.05, pen: 0.08, ls: 0.05, range: 24 },
    basic: mageBasic, ai: { backline: true, kite: 12, threat: 0.9, style: { ult: 'open' } }, form0: 'mage',
    look: { res: 2, pal: { h: '#2e1065', H: '#6d28d9', s: '#ead7ff', c: '#c4a5e8', e: '#fb7185', r: '#fda4af', k: '#0f0a1f', l: '#be185d', n: '#e879f9', m: '#1f1235', M: '#8b5cf6', b: '#2a0f55', B: '#5b21b6', V: '#a78bfa', y: '#fbbf24', f: '#d8b4fe', o: '#a855f7', O: '#f5d0fe', W: '#ffffff', g: '#f59e0b', t: '#1c0f33', T: '#5b21b6', z: '#3b1a5a', w: '#e5e7eb' },
      rows: [
        '......Mm................mM......',
        '......mmM..............Mmm......',
        '........mm..hhhhhhhh..mm........',
        '.........MmhhHHhhHHhhmM.........',
        '.........hhhhhhhHhhhhhh.........',
        '........hhhhHhhnnhhHhhhh........',
        '........hhhhhhhhhsshhhhh........',
        '........hhhkkkksskkkkhhh........',
        '........hhhserrssrreshfh........',
        '.......hhhhssssccsssshhhhoooo.f.',
        '.......hHhhhsscllcsshhhHooOOoo..',
        '.......hhh.hsssccsssh.hhoWOOOo..',
        '.......hhh....ssss....hfoOOOOoo.',
        '.......hHh...kkyykk...hHoOOoOo..',
        '........hsssssssssssssshooOOoof.',
        '........sssVVVVssVVVVsss.oooo...',
        '........sshVBBbssbBBVhssss......',
        '........ss.bbbbssbbbbBBsss...f..',
        '.......VBBhbbbbbbbbbbhBBss......',
        '.......VBB.bbbbVVbbbb.hH........',
        '.......VBB..cssssssc..hh........',
        '.......VBBh.sssyysss.hhh........',
        '.......VVVV.cssssssc..hh........',
        '........ss.kkkkyykkkk.hh........',
        '........ssbbbbbbVbbbbb..........',
        '.........mbbVbbbbbVbbb..........',
        '........mbbbbbVbbbbbVbb.........',
        '.......m.BBBBBBBBBBBBBB.........',
        '......m..Bbb.B.B.B.B.B..........',
        '.....m....bbsss..sss............',
        '.....m...Bbbggy..ggy............',
        '....m.....fVVVV..VVVV...........',
        '....m......tttt..tttt...........',
        '...MMmM....tTtt..tTtt...........',
        '....MMMM...tTtt..tTtt...........',
        '.....M....tTttk.tTttk...........'],
      weapon: '' },
    looks: { battle: { res: 2, pal: { h: '#4a0d2e', H: '#be123c', s: '#ead7ff', c: '#c4a5e8', e: '#fde047', r: '#fef08a', k: '#0f0a1f', l: '#e11d48', n: '#fb7185', m: '#1f0a14', M: '#e11d48', b: '#3b0a1f', B: '#9f1239', V: '#fb7185', y: '#fbbf24', f: '#fb923c', o: '#ef4444', O: '#f5d0fe', W: '#ffffff', g: '#f59e0b', t: '#1f0a14', T: '#9f1239', z: '#3f1d38', w: '#e5e7eb' },
      rows: [
        '......Mm................mMW.....',
        '......mmM..............MmwWw....',
        '........mm..hhhhhhhh..mm.wWw....',
        '.........MmhhHHhhHHhhmM.wwwww...',
        '.........hhhhhhhHhhhhhh..www....',
        '........hhhhHhhnnhhHhhhh..w.....',
        '........hhhhhhhhhsshhhhho.w.o...',
        '........hhhkkkksskkkkhhh.ozo....',
        '........hhhserrssrreshhh..o.....',
        '.......hhhhssssccsssshhfh.z.....',
        '.......hHhhhsscllcsshhhHh.o..f..',
        '.......hhh.hsssccsssh.hhh.z.....',
        '.......hhh....ssss....hhh.o.....',
        '.......hHh...kkyykk...hHh.z.....',
        '........hssssssssssssssh..z.....',
        '........sssVVVVssVVVVsss..z.....',
        '........sshVBBbssbBBVhssssz.....',
        '........ss.bbbbssbbbbBBssss.....',
        '.......VBBhbbbbbbbbbbhBBsss.....',
        '.......VBB.bbbbVVbbbb.hH..z.....',
        '.......VBB..cssssssc..hh..z.....',
        '.......VBBh.sssyysss.hhh..z.....',
        '.......VVVV.cssssssc..hh..z..f..',
        '........ss.kkkkyykkkk.hh..z.....',
        '........ssbbbbbbVbbbbb....z.....',
        '.........mbbVbbbbbVbbb....z.....',
        '........mbbbbbVbbbbbVbbf..z.....',
        '.......m.BBBBBBBBBBBBBB...z.....',
        '......m..Bbb.B.B.B.B.B....z.....',
        '.....m....bbsss..sss......z.....',
        '.....m...Bbbggy..ggy......z.....',
        '....m.....fVVVV..VVVV.....z.....',
        '....m......tttt..tttt.....z.....',
        '...MMmM....tTtt..tTtt.....z.....',
        '....MMMM...tTtt..tTtt.....z.....',
        '.....M....tTttk.tTttk...........'],
      weapon: '' } },
    passive: { name: '악령강림', desc: '평시에는 원거리 마법태세. 적이 근접하면 창을 든 전투태세로 바뀌어 근접 전투를 하며, 전투태세에서는 생명력 흡수가 22%p 상승합니다.',
      stat(b, u, k, v) { return k === 'ls' && u.form === 'battle' ? v + 0.22 : v; },
      tick(b, u) { const n = b.nearest(u, b.foes(u)); if (!n) return; const d = b.dist(u, n); if (u.form === 'mage' && d < 9) b.setForm(u, 'battle'); else if (u.form === 'battle' && d > 16) b.setForm(u, 'mage'); u.gauge = { label: u.form === 'mage' ? '마법' : '전투', val: 1, max: 1, color: u.form === 'mage' ? '#a855f7' : '#ef4444' }; },
      onForm(b, u, form) { if (form === 'battle') { u.role.range = 7; u.role.kite = 0; u.role.backline = false; u.role.front = true; u.glow = '#ef4444'; } else { u.role.range = 24; u.role.kite = 12; u.role.backline = true; u.role.front = false; u.glow = null; } } },
    forms: {
      mage: [
        { id: 'hv_m1', name: '구속', cost: 40, cd: 6, range: 30, sfx: 'nuke', desc: '[마법태세] 멀리 에너지를 날려 적에게 피해를 주고 속박합니다.', plan: foeIn(30),
          cast(b, u, pl) { const t = pl.t; beam(b, u, t.x, t.y, 3, '#a855f7'); hit(b, u, t, 'magic', b.raw(u, 45, 0, 0.9), '구속'); b.cc(u, t, 'root', 1.5); } },
        { id: 'hv_m2', name: '차가운 공포', cost: 40, cd: 10, range: 16, move: true, sfx: 'dash', desc: '[마법태세] 잠시 사라졌다가 다시 나타납니다. 사라질 때 이동할 수 있습니다.', plan: anyIn(12),
          cast(b, u) { const n = b.nearest(u, b.foes(u)); if (n) { const d = b.dir(n, u); b.blink(u, u.x + d.x * 14, u.y + d.y * 14); } b.buff(u, 'fade', 0.9, { name: '은신', f: { hidden: true, invuln: true, stun: true } }); } }
      ],
      battle: [
        { id: 'hv_b1', name: '구속', cost: 40, cd: 6, range: 12, sfx: 'aoe', desc: '[전투태세] 주변 범위의 적에게 피해를 주고 속박합니다.', plan: anyIn(11),
          cast(b, u) { ring(b, u.x, u.y, 11, '#ef4444'); b.inCircle(b.foes(u), u.x, u.y, 11).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 40, 0.2, 0.75), '구속', { splash: true }); b.cc(u, e, 'root', 1.3); }); } },
        { id: 'hv_b2', name: '차가운 공포', cost: 40, cd: 8, range: 24, move: true, sfx: 'pierce', desc: '[전투태세] 전방으로 돌진해 경로의 적에게 피해를 줍니다.', plan: foeIn(24, 6),
          cast(b, u, pl) { const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 20, -2); b.slide(u, e.x, e.y); b.inLine(b.foes(u), ox, oy, u.x, u.y, 4).forEach(x => hit(b, u, x, 'phys', b.raw(u, 40, 0.9, 0.3), '차가운 공포', { path: true })); } }
      ]
    },
    ult: { id: 'hv_ult', name: '무한의 구속', cd: 36, range: 26, sfx: 'debuff', desc: '주변 적들에게 에너지 사슬을 발사합니다. 지속되는 동안 피해를 주며 생명력을 흡수합니다.', plan: anyIn(26),
      cast(b, u) {
        const hs = b.foes(u).filter(e => b.dist(u, e) <= 26); hs.forEach(e => b.cc(u, e, 'slow', 5, { amt: 0.3 }));
        for (let i = 1; i <= 8; i++) b.later(i * 0.6, bb => { if (!u.alive) return; hs.filter(e => e.alive && bb.dist(u, e) <= 34).forEach(e => { beam(bb, u, e.x, e.y, 2, '#a855f7'); const r = hit(bb, u, e, 'magic', bb.raw(u, 15, 0, 0.28), '무한의 구속', { dot: true }); bb.heal(u, u, r.dealt * 0.7, '무한의 구속'); }); });
      } }
  };

  /* ================= 21. 미노타우로스 ================= */
  FD.minotaur = {
    id: 'minotaur', name: '미노타우로스', role: 'guardian', color: '#b45309', title: '봉인된 날뛰는 괴수',
    concept: '"크오오오오오!!!"',
    stats: { hp: 1220, mp: 160, aspd: 0.8, spd: 7.8, atk: 54, ap: 0, def: 42, res: 32, ten: 0.20, pen: 0.06, ls: 0.05, range: 6.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.6, style: { engage: true, ult: 'open' } },
    look: { pal: { w: '#fef3c7', W: '#d6c08a', b: '#a16207', B: '#78350f', n: '#f9a8d4', x: '#facc15', k: '#1c1917', r: '#ef4444', f: '#451a03' },
      rows: [
        'w..............w',
        'ww............ww',
        'Www.bbbbbbbb.wwW',
        '.WwbbbbbbbbbbwW.',
        '..bbbbbbbbbbbb..',
        '..bbrkbbbbkrbb..',
        '..bbbbbbbbbbbb..',
        '...bnnnnnnnnb...',
        '...bnxknnkxnb...',
        '....bbbbbbbb....',
        '.bbbBBBbbBBBbbb.',
        'bbbbBbbbbbbBbbbb',
        'bbbbBbbbbbbBbbbb',
        '.bbbBbbbbbbBbbb.',
        '..BBkkkkkkkkBB..',
        '..bb.bbbbbb.bb..',
        '..bb.bbbbbb.bb..',
        '..kk.kkkkkk.kk..'],
      weapon: '' },
    passive: { name: '야성', desc: '체력이 35% 이하가 되면 공격력이 35% 상승합니다.',
      stat(b, u, k, v) { return k === 'atk' && u.hp < u.maxHp * 0.35 ? v * 1.35 : v; } },
    skills: [
      { id: 'mt_s1', name: '물어뜯기', cost: 30, cd: 6, range: 8, sfx: 'nuke', desc: '전방의 적을 뜯어 피해를 주고 체력을 회복합니다.', plan: foeIn(8),
        cast(b, u, pl) { cone(b, u, pl.t, 8, 0.7, '#b45309'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 8, 0.7).forEach(e => { const r = hit(b, u, e, 'phys', b.raw(u, 40, 1.0), '물어뜯기', { splash: true }); b.heal(u, u, r.dealt * 0.5 + 10, '물어뜯기'); }); } },
      { id: 'mt_s2', name: '부수기', cost: 40, cd: 9, range: 10, sfx: 'aoe', desc: '주변 범위에 피해를 주고 기절시킵니다.', plan: anyIn(10),
        cast(b, u) { ring(b, u.x, u.y, 10, '#b45309'); b.inCircle(b.foes(u), u.x, u.y, 10).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 35, 0.8), '부수기', { splash: true }); b.cc(u, e, 'stun', 1.0); }); } }
    ],
    ult: { id: 'mt_ult', tags: ['gapclose', 'control'], name: '불도저', cd: 34, range: 34, move: true, sfx: 'pierce', desc: '전방으로 돌진해 맞은 적을 에어본시키고 피해를 줍니다. 돌진하는 동안 CC에 면역입니다.', plan: foeIn(34, 6),
      cast(b, u, pl) {
        b.buff(u, 'unstop', 1.5, { name: '불도저', f: { ccImmune: true } });
        const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 30, -4); b.slide(u, e.x, e.y);
        b.inLine(b.foes(u), ox, oy, u.x, u.y, 5.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 70, 1.1), '불도저', { path: true }); air(b, u, x, 1.1); });
      } }
  };

  /* ================= 22. 레스큐 ================= */
  FD.rescue = {
    id: 'rescue', name: '레스큐', role: 'guardian', color: '#f87171', title: '사이버네틱 구조요원',
    concept: '"제가 왔습니다 안심하세요."',
    stats: { hp: 1080, mp: 300, aspd: 0.85, spd: 7.8, atk: 28, ap: 64, def: 34, res: 35, ten: 0.15, pen: 0.05, ls: 0, range: 20 },
    basic: mageBasic, ai: { backline: true, kite: 8, threat: 0.9, style: { peel: true, stick: 'backline', ult: 'save' } },
    look: { hair: '#fecaca', skin: '#fde5cf', body: '#b91c1c', acc: '#ffffff', hairStyle: '3,-1,H;5,-1,H;7,-1,H;8,0,H;9,2,H;9,3,H', feat: '4,3,A;7,3,A;4,-1,W;5,-1,R;6,-1,W;5,7,W;6,7,W', weapon: '11,4,X;11,5,X;12,5,R;11,6,X;11,7,K' },
    passive: { name: '긴급구조', desc: '체력이 50% 미만인 아군이 있으면 이동속도가 25% 상승합니다.',
      stat(b, u, k, v) { return k === 'spd' && b.units.some(a => a.team === u.team && a.alive && a !== u && a.hp < a.maxHp * 0.5) ? v * 1.25 : v; } },
    skills: [
      { id: 'rs_s1', name: '셀방어막', cost: 45, cd: 10, range: 35, sfx: 'shield', desc: '전방에 보호막을 펼칩니다. 레스큐가 이동해도 그 자리에 남아, 파괴되기 전까지(최대 9초) 안쪽 아군의 피해를 대신 받습니다.', plan: foeIn(35),
        cast(b, u, pl) { const d = b.dir(u, pl.t), p = b.clampPos(u.x + d.x * 8, u.y + d.y * 8); barrier(b, u, p.x, p.y, 7, b.raw(u, 90, 0, 1.2), 9, '#f87171'); } },
      { id: 'rs_s2', name: '셀포', cost: 40, cd: 5, range: 28, sfx: 'nuke', desc: '포를 발사해 적에게 피해를 줍니다. 아군이 맞으면 체력을 회복합니다.',
        plan: (b, u, en, al) => { const t = b.nearest(u, en.filter(e => b.dist(u, e) <= 28)); if (t) return { t }; const a = hurtAlly(b, u, al, 28); return a ? { t: a } : null; },
        cast(b, u, pl) { const e = lineEnd(b, u, pl.t, 30); beam(b, u, e.x, e.y, 3.5, '#f87171'); b.inLine(b.foes(u), u.x, u.y, e.x, e.y, 3.5).forEach(x => hit(b, u, x, 'magic', b.raw(u, 40, 0, 0.8), '셀포', { path: true })); b.inLine(b.friends(u).filter(a => a !== u), u.x, u.y, e.x, e.y, 3.5).forEach(a => b.heal(u, a, b.raw(u, 45, 0, 0.9), '셀포')); } }
    ],
    ult: { id: 'rs_ult', name: '셀 파동', cd: 38, range: 30, sfx: 'shield', desc: '주변으로 파동을 퍼뜨려 아군의 체력을 회복하고, 잠시 CC에 면역이 되게 합니다.',
      plan: (b, u, en, al, strict) => (strict ? (al.some(a => a.hp < a.maxHp * 0.6 && b.dist(u, a) <= 22) ? {} : null) : (en.some(e => b.dist(u, e) <= 30) ? {} : null)),
      cast(b, u) { ring(b, u.x, u.y, 22, '#f87171'); b.inCircle(b.friends(u), u.x, u.y, 22).forEach(a => { b.heal(u, a, b.raw(u, 50, 0, 0.9), '셀 파동'); b.buff(a, 'unstop', 2.5, { name: 'CC 면역', f: { ccImmune: true } }); }); } }
  };

  /* ================= 23. 사이오닉 좀비 ================= */
  FD.zombie = {
    id: 'zombie', name: '사이오닉 좀비', role: 'guardian', color: '#a3e635', title: '사이버네틱 실험체',
    concept: '"끼기긱....끼익...."',
    stats: { hp: 1100, mp: 140, aspd: 0.75, spd: 7.2, atk: 52, ap: 0, def: 36, res: 30, ten: 0.20, pen: 0.06, ls: 0.25, range: 6.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.5, style: { engage: true, ult: 'open' } },
    look: {
      hair: '#a78bfa', skin: '#d6cfc0', body: '#8b5a3c', acc: '#8b5cf6', res: 2,
      pal: {
        T: '#d6cfc0', G: '#8f8878',                        // 해골 뼈 / 뼈 그림자
        M: '#8b5a3c', N: '#5a3a28', O: '#e08a4a',          // 녹 중간 / 어두운 녹 / 밝은 녹
        C: '#b45f2e',                                      // 구리 코일
        V: '#8b5cf6', U: '#e0e7ff'                         // 전류 / 전류 코어·눈
      },
      rows: [
        '.............TTTTTT.........W...',
        '............TTTTTTTT.......WXW..',
        '...........TTTTTGTTTT....WWXWXW.',
        '...........TKVVTTVVKT...WWXXXWX.',
        '...........TKVUTTUVKT...XXMMXXV.',
        '...........GTTTKKTTTG..MMXMMVMM.',
        '............TGTKKTGT...NMMOMNVM.',
        '............TUTUUTUT....MNMMNVN.',
        '.............GUUUUG.....NMVXMN..',
        '.....XXXXXXXXMXKKXMXXXXXNMMVNM..',
        '...XXWXXMMMMNMMUVMMNMMXXNMMMMVN.',
        '..XXMMNXMMMMMKVUUVKMMMMNXMMNMMN.',
        '.XXMMNNOMMMNMVUUUUVMNMMXXMMXXNN.',
        '.XMMNMMNMMNNKVVUUVVKNNMMNXNMMN..',
        '.XXMMNNMMNNNNKVUUVKNNNNMMNN.....',
        'XMMNOMMNN..NNMVUUVMNNNMMN.......',
        'XMCCNMNN....NNMVVMNN.NMN........',
        'XXXMCCNM....NMMVVMMN.NM.........',
        'WVWXMNN......CMVVMC..N..........',
        'XWXKXN.......CNUVNC.............',
        '.XXKXX..XXXMXMXOOXMXMXXX........',
        '..XXXX..NMMNMMKUUKMMNMMN........',
        '........NNMMNNKVVKNNMMNN........',
        '........NMCOCMNVVNMCOCMN........',
        '........NVCOCMNKVNMCOCVN........',
        '.......NMCOCMN....NMCOCMN.......',
        '.......XMCOCMX....XMCOCMX.......',
        '......XMKWKMX......XMKWKMX......',
        '......XXWKWXX......XXWKWXX......',
        '......NMWXMN........NMXWMN......',
        '......NCOCON........NCOCON......',
        '.....NMXWXMN........NMXWXMN.....',
        '.....NVXWXVN........NVXWXVN.....',
        '....XNMXWXMNX......XNMXWXMNX....',
        '...MNMMXWXMMNM....MNMMXWXMMNM...',
        '...NMNMMMMMNMN....NMNMMMMMNMN...'
      ]
    },
    passive: { name: '무한동력장치', desc: '체력이 줄어들수록 방어력과 저항력이 상승합니다(체력 0%일 때 최대 +80%).',
      stat(b, u, k, v) { return (k === 'def' || k === 'res') ? v * (1 + 0.8 * (1 - Math.max(0, u.hp) / u.maxHp)) : v; } },
    skills: [
      { id: 'zb_s1', name: '사이오닉 해머', cost: 30, cd: 7, range: 9, sfx: 'nuke', desc: '전방을 강타해 피해를 주고 기절시킵니다. 적중 시 체력을 회복합니다.', plan: foeIn(9),
        cast(b, u, pl) { cone(b, u, pl.t, 9, 0.7, '#a3e635'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 9, 0.7).forEach(e => { const r = hit(b, u, e, 'phys', b.raw(u, 45, 1.0), '사이오닉 해머', { splash: true }); b.cc(u, e, 'stun', 0.8); b.heal(u, u, r.dealt * 0.4 + 10, '사이오닉 해머'); }); } },
      { id: 'zb_s2', name: '사이오닉버스터', cost: 35, cd: 8, range: 24, move: true, sfx: 'pierce', desc: '전방으로 돌진해 맞은 적에게 피해를 주고 경직시킵니다.', plan: foeIn(24, 6),
        cast(b, u, pl) { const ox = u.x, oy = u.y, e = dashTo(b, u, pl.t, 18, -2); b.slide(u, e.x, e.y); b.inLine(b.foes(u), ox, oy, u.x, u.y, 4.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 40, 0.9), '사이오닉버스터', { path: true }); b.cc(u, x, 'stagger', 0.8); }); } }
    ],
    ult: { id: 'zb_ult', name: '자폭', cd: 40, range: 12, sfx: 'aoe', desc: '자폭하여 주변 범위에 피해를 줍니다. 시전 시 체력이 많을수록 피해가 큽니다. 잠시 후 절반의 체력으로 되살아나며, 되살아나는 동안 피해를 받고 일정 피해(최대 체력의 25%)를 받으면 사망합니다.',
      plan: (b, u, en, al, strict) => (en.some(e => b.dist(u, e) <= 12) && (!strict || u.hp < u.maxHp * 0.5) ? {} : null),
      cast(b, u) {
        const ratio = u.hp / u.maxHp; ring(b, u.x, u.y, 14, '#a3e635'); b.emit({ type: 'star', x: u.x, y: u.y });
        b.inCircle(b.foes(u), u.x, u.y, 14).forEach(e => hit(b, u, e, 'phys', b.raw(u, 50, 0.9) * (0.7 + 1.5 * ratio), '자폭', { splash: true }));
        u.st = u.st.filter(s => s.shield === undefined); u.hp = Math.max(1, u.maxHp * 0.25);
        b.buff(u, 'revive', 3, { name: '재생 중', f: { stun: true, onEnd: (bb, uu) => { if (uu.alive) { uu.hp = uu.maxHp * 0.5; bb.emit({ type: 'heal', src: uu, dst: uu, amt: Math.round(uu.maxHp * 0.5), via: '재생' }); } } } });
      } }
  };

  /* ================= 24. 알카바 ================= */
  FD.alcaba = {
    id: 'alcaba', name: '알카바', role: 'guardian', color: '#60a5fa', title: '전류동력 경찰로봇',
    concept: '"조사에 불응 시 즉시 체포합니다."',
    stats: { hp: 1170, mp: 240, aspd: 0.9, spd: 7.8, atk: 46, ap: 52, def: 38, res: 34, ten: 0.20, pen: 0.08, ls: 0, range: 10 },
    basic: { type: 'magic', atk: 0.6, ap: 0.5, proj: 'melee' }, ai: { front: true, threat: 1.3, style: { ult: 'open' } },
    look: { hair: '#1e3a8a', skin: '#cbd5e1', body: '#1e40af', acc: '#facc15', hairStyle: '3,-1,B;4,-2,B;5,-2,Y;6,-2,B;7,-2,B;8,-1,B', feat: '4,3,Y;7,3,Y;1,6,X;10,6,X;5,7,Y;6,7,Y', weapon: '11,3,Y;11,4,K;11,5,K;12,5,Y;12,6,K;12,7,Y;11,7,K' },
    passive: { name: '배터리 충전', desc: '전기(마법) 공격을 받으면 3초간 이동속도가 30% 상승합니다.',
      onHurt(b, u, src, res) { if (res.type === 'magic') b.buff(u, 'battery', 3, { name: '배터리 충전', mul: { spd: 1.3 }, quiet: true }); } },
    skills: [
      { id: 'ac_s1', name: '홀로그램퍼즈', cost: 40, cd: 10, range: 30, sfx: 'debuff', desc: '지정한 적을 속박시킵니다.',
        plan: weakFoe(30, 0, e => !e.st.some(s => s.root)),
        cast(b, u, pl) { beam(b, u, pl.t.x, pl.t.y, 2, '#60a5fa'); b.cc(u, pl.t, 'root', 2.2); hit(b, u, pl.t, 'magic', b.raw(u, 20, 0, 0.3), '홀로그램퍼즈'); } },
      { id: 'ac_s2', name: '전기채찍', cost: 40, cd: 9, range: 14, sfx: 'aoe', desc: '전기를 휘둘러 피해를 주고, 그 자리에 전기를 잠시(6초) 남깁니다. 적이 밟으면 기절합니다.', plan: foeIn(14),
        cast(b, u, pl) {
          cone(b, u, pl.t, 12, 0.6, '#facc15'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 12, 0.6).forEach(e => hit(b, u, e, 'magic', b.raw(u, 35, 0, 0.7), '전기채찍', { splash: true }));
          const d = b.dir(u, pl.t), p = b.clampPos(u.x + d.x * 9, u.y + d.y * 9);
          b.zone({ x: p.x, y: p.y, r: 7, dur: 6, owner: u, kind: 'trap', color: '#facc15', every: 0.1, used: {}, onTick(z, bb) { bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => { if (z.used[e.id]) return; z.used[e.id] = 1; bb.cc(u, e, 'stun', 1.2); hit(bb, u, e, 'magic', bb.raw(u, 20, 0, 0.4), '전기채찍', { splash: true }); }); } });
        } }
    ],
    ult: { id: 'ac_ult', name: '방열살상포', cd: 36, range: 38, sfx: 'nuke', desc: '전방에 잠시(2.2초) 동안 강력한 에너지를 발사해 직선상의 적에게 계속 피해를 줍니다.', plan: foeIn(38),
      cast(b, u, pl) {
        lock(b, u, 2.2); const t = pl.t;
        for (let i = 1; i <= 11; i++) b.later(i * 0.2, bb => { if (!u.alive) return; const tg = t.alive ? t : bb.nearest(u, bb.foes(u)); if (!tg) return; const e = lineEnd(bb, u, tg, 40); beam(bb, u, e.x, e.y, 4.5, '#facc15'); bb.inLine(bb.foes(u), u.x, u.y, e.x, e.y, 4).forEach(x => hit(bb, u, x, 'magic', bb.raw(u, 24, 0, 0.36), '방열살상포', { path: true })); });
      } }
  };

  /* ================= 25. 아난타 ================= */
  FD.ananta = {
    id: 'ananta', name: '아난타', role: 'guardian', color: '#06b6d4', title: '심해의 괴수',
    concept: '"심해의 깊은 공포를 느껴라."',
    stats: { hp: 1140, mp: 260, aspd: 0.8, spd: 7.4, atk: 36, ap: 56, def: 40, res: 38, ten: 0.20, pen: 0.06, ls: 0, range: 7 },
    basic: { type: 'magic', atk: 0.6, ap: 0.5, proj: 'melee' }, ai: { front: true, threat: 1.4, style: { peel: true, stick: 'backline', ult: 'open' } },
        look: { res: 2,
      pal: { D: '#06141a', B: '#a07a45', b: '#6b4f2a', Y: '#d4a85a', S: '#2f5d5a', s: '#4b8a82', a: '#3a6b66', G: '#34d399', A: '#f59e0b', o: '#fb923c',
            w: '#f1f5f9', W: '#e8d9a8', c: '#22d3ee', C: '#a5f3fc', u: '#0e7490', T: '#1f3a44', t: '#35606b', q: '#8fb3b8' },
      rows: [
        '.........W.....YY.....W.........',
        '.........WW..BBYYBB..WW......W.W',
        '........W..BBBBbbBBBB..W....W.WW',
        '..........bbbbbbbbbbbb.....WsssW',
        '........a..BBBBbbBBBB..a...Wssss',
        '.......aa..SDooSSooDS..aa...ssss',
        '........a.BBSSSSSSSSBB.a..YYYY..',
        '..........BBSwDDDDwSBB...cBBAB..',
        '..........BBSDwwwwDSYYYYcYBBBB..',
        '....YYYYYYBBBSSSSSSBBBbbbbScuC..',
        '....YBbbbbbBBYYYYYYYBbbbbbcccuc.',
        '....BbbbbbbbBBbbbbBBBbbAAubCB.cu',
        '...BBbbGGbbbBBbCGbBABbbbCcccCcuC',
        '....BbbbbbbbBBbGGbBBBWWbbbuCuCcu',
        '....BBbbbbbBBBbbbbBBWBBBcuCc.ccc',
        '.....aaSSBBBbbbbbsssssWWucuccuCc',
        '.....aaSYYYYYYYYYsssss.W.Cccccc.',
        '.....aaSBbbbAbbbGsssssW.c.cCc.uu',
        '........BBBBBBBBBSSSss.W.c.cuc.c',
        '..........YYYYYGGYYYYW....Cccuc.',
        '..........bbbbbGGbbbbb........c.',
        '........tTababBBBBababTct.......',
        '.......TTTbabaBYYBbabaTTTc......',
        '.....TtTTTqbabBYYBabaqcTTTtT....',
        '....tTTTTTtabaBYYBbabtTTTTTTt...',
        '...TTTTT.qttttttttttttq..TTTTT..',
        '..tTTT..tttttqtttt.tttt....TTTt.',
        '.TTTT...qttttqttt..ttttq....TTTT',
        '.tTT....tttt..ttt...ttttt....TTt',
        '.TTT..tqttt..qttt....tttqtt..TTT',
        'tTT..TTtttt...qtt.....tttTTT..TT',
        '.TT....qtt...tttt..t..tttq....TT',
        'tTT....tttt..tqtttqt..tttt....TT',
        '.TTT...qtt...ttttttt...ttq...TTT',
        '.tTTTTTttttttttqttttttttttTTTTTt',
        '...tTTTTqtttttq.qtttqqttqTTTTt..'],
      weapon: '' },
    passive: { name: '수분흡수', desc: '스킬이 적중하면 일정량의 체력을 회복합니다(0.6초마다 최대 1회).',
      onDealt(b, u, t, res, o) { if (o.skill && (u.mem.hT || 0) <= b.t) { u.mem.hT = b.t + b.sec(0.6); b.heal(u, u, 22 + 0.2 * b.eff(u, 'ap'), '수분흡수'); } } },
    skills: [
      { id: 'an_s1', tags: ['control', 'peel'], name: '파도', cost: 40, cd: 8, range: 16, sfx: 'aoe', desc: '전방에 물을 내보내 맞은 적들을 넉백시키고 피해를 줍니다.', plan: foeIn(16),
        cast(b, u, pl) { cone(b, u, pl.t, 17, 0.65, '#06b6d4'); b.inCone(b.foes(u), u, pl.t.x, pl.t.y, 17, 0.65).forEach(e => { hit(b, u, e, 'magic', b.raw(u, 38, 0, 0.7), '파도', { splash: true }); b.knock(u, e, 10); }); } },
      { id: 'an_s2', name: '방어륜', cost: 45, cd: 10, range: 24, sfx: 'shield', desc: '자신과 주변 아군에게 5초간 보호막을 제공합니다.',
        plan: (b, u, en) => (en.some(e => b.dist(u, e) <= 26) && !u.st.some(s => s.key === 'shield_방어륜' && s.shield > 0) ? {} : null),
        cast(b, u) { ring(b, u.x, u.y, 16, '#06b6d4'); b.inCircle(b.friends(u), u.x, u.y, 16).forEach(a => b.shield(u, a, b.raw(u, 70, 0, 0.8), 5, '방어륜')); } }
    ],
    ult: { id: 'an_ult', name: '수폭', cd: 36, range: 16, sfx: 'aoe', desc: '자신 주변에 피해를 줍니다. 방어륜 효과를 받고 있는 아군 주변에도 함께 피해를 줍니다.',
      plan: (b, u, en, al) => (en.some(e => b.dist(u, e) <= 16 || al.some(a => a !== u && a.st.some(s => s.key === 'shield_방어륜' && s.shield > 0) && b.dist(a, e) <= 12)) ? {} : null),
      cast(b, u) {
        const centers = [{ x: u.x, y: u.y, r: 16 }]; b.friends(u).filter(a => a !== u && a.st.some(s => s.key === 'shield_방어륜' && s.shield > 0)).forEach(a => centers.push({ x: a.x, y: a.y, r: 12 }));
        centers.forEach(c => { ring(b, c.x, c.y, c.r, '#06b6d4'); b.inCircle(b.foes(u), c.x, c.y, c.r).forEach(e => hit(b, u, e, 'magic', b.raw(u, 60, 0, 1.0), '수폭', { splash: true })); });
      } }
  };

  /* ================= 26. 자이언트 ================= */
  FD.giant = {
    id: 'giant', name: '자이언트', role: 'guardian', color: '#d97706', title: '묵직한 거인',
    concept: '"누구지? 나의 잠을 방해한 놈이."',
    stats: { hp: 1220, mp: 150, aspd: 0.75, spd: 7.0, atk: 50, ap: 0, def: 38, res: 32, ten: 0.25, pen: 0.06, ls: 0, range: 7.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.8, style: { peel: true, stick: 'backline', ult: 'open' } },
        look: { res: 2,
      pal: { D: '#0f1210', K: '#23282a', M: '#4a5250', N: '#6b7570', T: '#9aa49b', G: '#4d6b3a', O: '#ffb02e', C: '#9a5a2c', c: '#d98a4a', z: '#8a8f98' },
      rows: [
        '...........DDDDDDDDDD...........',
        '..........DKMMMMMMMMKD..........',
        '..........DMTNNMMNNTMD..........',
        '..........DKKKKKKKKKKD..........',
        '..........DMOKMMMMKOMD..........',
        '..........DMMNMKKMNMMD..........',
        '...........DKKMKKMKKD...........',
        '..DDDDDDDDDKMKKKKKKMKDDDDDDDDD..',
        '.DccccCCCDDKMNMMMMNMKDDCCCccccD.',
        'DcCCCOCCCCDKMNNTTNNMKDCCCCOCCCcD',
        'DCCCCCCOCCDKMGNNNNGMKDCCOCCCCCCD',
        'DKCCOCCCCDKMMGMNNMGMMKDCCCCOCCKD',
        'DKKCCCCCDKMMNMGMMGMNMMKDCCCCCKKD',
        '.DKMMMMKDKMNNMGMMGMNNMKDKMMMMKD.',
        '.DKMNNMKDMNMGMNTTNMGMNMDKMNNMKD.',
        'DCCcCCCCDKMNMNMMMMNMNMKDCCCCcCCD',
        'DCzCCczCDKMMNGMNNMGNMMKDCzcCCzCD',
        'DCCOCCCCDKMNMNNMMNNMNMKDCCCCOCCD',
        '.DKMNNMKDCCcCCCCCCCCcCCDKMNNMKD.',
        '.DKMMNMKDCcCCCOOOOCCCcCDKMNMMKD.',
        '.DKMNMMKDCCCcCCCCCCcCCCDKMMNMKD.',
        'DKMNNMMDDcCzCcCDDCcCzCcDDMMNNMKD',
        'DKMNTNMDDCcCzCCDDCCzCcCDDMNTNMKD',
        'DKMNNMMDDKCzCCKDDKCCzCKDDMMNNMKD',
        'DKMTNNMDDKMGMNMDDMNMGMKDDMNNTMKD',
        'DKMNNMKDDKMNMMGDDGMMNMKDDKMNNMKD',
        'DDKMMKDDKMMNMGMDDMGMNMMKDDKMMKDD',
        '....DDDKMNCCCMMDDMMCCCNMKDDD....',
        '....DDKMMCOcCNMDDMNCcOCMMKDD....',
        '....DDKMNCCCcMMDDMMcCCCNMKDD....',
        '....DDKMMGMNMKKDDKKMNMGMMKDD....',
        '....DKMMNMGMNKKDDKKNMGMNMMKD....',
        '....DKKMNMMMGMKDDKMGMMMNMKKD....',
        '...DKGMMNMMGGMKDDKMGGMMNMMGKD...',
        '..DKGGMKKKKKKKKDDKKKKKKKKMGGKD..',
        '..DDDDDDDDDDDDDDDDDDDDDDDDDDDD..'],
      weapon: '' },
    passive: { name: '우직함', desc: '받는 디버프의 수치가 감소합니다(상태이상 지속시간 약 40% 감소, 둔화·치유감소 수치 절반).',
      stat(b, u, k, v) { return k === 'ten' ? 1 - (1 - v) * 0.6 : v; },
      tick(b, u) { for (const s of u.st) { if (s.slow && !s.softened) { s.slow *= 0.5; s.softened = true; } if (s.healMul !== undefined && s.healMul < 1 && !s.softened) { s.healMul = 1 - (1 - s.healMul) * 0.5; s.softened = true; } } } },
    skills: [
      { id: 'gi_s1', name: '용격', cost: 30, cd: 8, range: 10, sfx: 'buff', desc: '다음 두 번의 기본 공격이 적중하면 보호막을 생성하고 추가 피해를 줍니다.', plan: anyIn(10),
        cast(b, u) {
          u.mem.dg = 2; b.buff(u, 'dragonfist', 8, { name: '용격', f: { onEnd: (bb, uu) => { uu.mem.dg = 0; } } });
          u.bm.push({ until: b.t + b.sec(8), fn(bb, uu, t) { if (!(uu.mem.dg > 0)) return; uu.mem.dg--; ring(bb, t.x, t.y, 5, '#d97706'); hit(bb, uu, t, 'phys', bb.raw(uu, 35, 0.8), '용격'); bb.shield(uu, uu, 70 + 0.08 * uu.maxHp, 4, '용격'); if (uu.mem.dg <= 0) uu.st = uu.st.filter(x => x.key !== 'dragonfist'); } });
        } },
      { id: 'gi_s2', name: '장벽', cost: 45, cd: 11, range: 30, sfx: 'shield', desc: '전방에 큰 방어막을 생성합니다. 파괴되기 전까지(최대 8초) 안쪽 아군의 피해를 대신 받습니다.', plan: foeIn(30),
        cast(b, u, pl) { const d = b.dir(u, pl.t), p = b.clampPos(u.x + d.x * 9, u.y + d.y * 9); barrier(b, u, p.x, p.y, 10, 150 + 0.8 * b.eff(u, 'atk'), 8, '#d97706'); } }
    ],
    ult: { id: 'gi_ult', name: '핵타르', cd: 36, range: 14, sfx: 'aoe', desc: '땅을 내려쳐 주변에 피해를 주고 기절시킵니다.', plan: anyIn(14),
      cast(b, u) { ring(b, u.x, u.y, 15, '#d97706'); b.inCircle(b.foes(u), u.x, u.y, 15).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 70, 1.1), '핵타르', { splash: true }); b.cc(u, e, 'stun', 1.5); }); } }
  };

  /* ================= 27. 에테크 ================= */
  FD.etech = {
    id: 'etech', name: '에테크', role: 'guardian', color: '#22c55e', title: '도시 자경단 사이보그',
    concept: '"진압해!!!"',
    stats: { hp: 1100, mp: 190, aspd: 0.95, spd: 8.4, atk: 56, ap: 0, def: 38, res: 30, ten: 0.15, pen: 0.06, ls: 0, range: 6 },
    basic: meleeBasic, ai: { front: true, threat: 1.3, style: { engage: true, ult: 'open' } },
    look: { hair: '#1c1917', skin: '#e5c9a8', body: '#166534', acc: '#4ade80', hairStyle: '3,-1,H;5,-1,H;7,-1,H;8,0,H', feat: '3,3,X;4,3,X;5,3,X;6,3,X;7,3,X;8,3,X;1,6,X;10,6,X', weapon: '11,6,X;12,6,A;12,7,A;11,7,X;11,8,X' },
    passive: { name: '기초방어능력', desc: '적에게 스킬 피해를 주면 잠시 보호막이 생성됩니다. (쿨타임 6초)',
      onDealt(b, u, t, res, o) { if (o.skill && (u.mem.shT || 0) <= b.t) { u.mem.shT = b.t + b.sec(6); b.shield(u, u, b.raw(u, 60, 0.5), 3, '기초방어'); } } },
    skills: [
      { id: 'et_s1', name: '공습', cost: 35, cd: 8, range: 24, move: true, sfx: 'charge', desc: '도약해서 착지한 뒤 주변에 피해를 줍니다.', plan: foeIn(24, 6),
        cast(b, u, pl) { const e = dashTo(b, u, pl.t, 20, 3); b.slide(u, e.x, e.y); ring(b, u.x, u.y, 8, '#4ade80'); b.inCircle(b.foes(u), u.x, u.y, 8).forEach(x => hit(b, u, x, 'phys', b.raw(u, 40, 0.9), '공습', { splash: true })); } },
      { id: 'et_s2', name: '터보펀치', cost: 35, cd: 7, range: 22, move: true, sfx: 'pierce', desc: '돌진해서 타격 피해를 주고, 적의 보호막을 즉시 파괴합니다.', plan: foeIn(22, 3),
        cast(b, u, pl) { const t = pl.t, e = dashTo(b, u, t, 18, 3); b.slide(u, e.x, e.y); t.st = t.st.filter(s => s.shield === undefined); hit(b, u, t, 'phys', b.raw(u, 45, 1.0), '터보펀치'); ring(b, t.x, t.y, 5, '#4ade80'); } }
    ],
    ult: { id: 'et_ult', name: '부스터 버스터', cd: 36, range: 22, sfx: 'nuke', desc: '주먹에 기를 모아 넓은 전방 범위에 피해를 줍니다. 가까울수록 피해량이 상승합니다.', plan: foeIn(22),
      cast(b, u, pl) {
        lock(b, u, 0.8); const t = pl.t;
        b.later(0.8, bb => {
          if (!u.alive) return; const tg = t.alive ? t : bb.nearest(u, bb.foes(u)); if (!tg) return; cone(bb, u, tg, 26, 0.75, '#4ade80');
          bb.inCone(bb.foes(u), u, tg.x, tg.y, 26, 0.75).forEach(e => { const k = 1.7 - 1.0 * Math.min(1, bb.dist(u, e) / 26); hit(bb, u, e, 'phys', bb.raw(u, 60, 1.2) * k, '부스터 버스터', { splash: true }); });
        });
      } }
  };



  /* ================= 28. 디티 ================= */
  FD.dt = {
    id: 'dt', name: '디티', role: 'guardian', color: '#14b8a6', title: '외계 자이언트 골렘',
    concept: '"신기하고 작군...파괴해야겠어"',
    stats: { hp: 1180, mp: 220, aspd: 0.7, spd: 6.9, atk: 52, ap: 40, def: 44, res: 38, ten: 0.25, pen: 0.06, ls: 0, range: 7.5 },
    basic: meleeBasic, ai: { front: true, threat: 1.8, style: { engage: true, ult: 'open' } },
    look: { res: 2, pal: { m: '#2a2260', h: '#4d4199', n: '#14102f', l: '#9488e8', v: '#7c3aed', w: '#f3efff', e: '#fff7ed', o: '#fb923c', k: '#05040f' },
      rows: [
        '................................',
        '................................',
        '...........l......lllll.........',
        '......lllllmlllllnhnhnhnl.......',
        '....llmnmmwmmmmnlnhnhnhnm.......',
        '...lmmnmmmmnmmnlhnenenonml......',
        '..lmmnwhmmmnnvnlmmehehomom......',
        '.lmmmnnnmmhmmmnllhhehehoom......',
        '.lmnmnhvhmmvvmwhlmhehehhom......',
        '.lmnnhvvhvmmmmmnlmhhhhhmmh......',
        '.lmnhmmlmhhmmnmvhvllvkkhwn....lw',
        '.lnhmmmnnnhmmwmmhmhhhhhnllllll..',
        '..lhhnmmnnvmmmmmhmmmhhnlhmmvlllw',
        '..lmwnmvnhnmvmvmnmmnhhlhmhvhhl..',
        '..lmmnmmnhvmmnvvnwnhmvnmhhhhhll.',
        '.lmvmnmnhnnnnnnnnhhvmnhlvhvmmh.w',
        '.lmmmnn..lhhlhhwnmmmnmnlmmmmml..',
        '.lmmmmn..lnhmnmmnnvvmmmhhwhhlnl.',
        '.lmvmvn..lmvmmnnnnnnwmmmhhnmml.w',
        '.lmmmn....lmmmmnnmmmmmmn..lnn.w.',
        '.lmvml...lvmnvmnmmmnvmml........',
        '.lhmmn...lhhmmnnvnnmnmn.........',
        '.lmmmn..lmnhmnmmnnnmnhnl........',
        '.lhnmv..lvmwhnmmnhmmnnnhl.......',
        '.lvnnw.lmmmmhhhnnnnvvhhmn.......',
        '.llllllhmmlmnmn.lhhhmmwmml......',
        '.llhhhhlhvnmmn...lmnmmvnvvl.....',
        '.lhhhhhmhmmnmv....lmmvmvmmn.....',
        '.lhhhhmmhmmnn......lmvmmmmn.....',
        '.llhmhhmhwmv........nmvmnmn.....',
        '.lllmmmlnnnn.......lnnnnnn......',
        'l.l.llhlhhhh.....llhhhhhhh......',
        '..l.llmmlmhn.....lmmmmmmmml.....',
        '.l..lnnnlnnnl...lnnnnnnnnnn.....'],
      weapon: '' },
    passive: { name: '거대생명체', desc: '죽을 정도의 피해(현재 체력 이상)를 맞으면 그 피해를 65% 줄입니다. 한 번 발동하면 40초 동안 다시 발동하지 않습니다.',
      preHit(b, u, rest) {
        if (rest < u.hp || (u.mem.lethalT || 0) > b.t) return rest;
        u.mem.lethalT = b.t + b.sec(40); b.buff(u, 'giantvit', 1.2, { name: '거대생명체' }); ring(b, u.x, u.y, 8, '#14b8a6');
        return Math.max(1, Math.round(rest * 0.35));
      },
      tick(b, u) { const cd = Math.max(0, (u.mem.lethalT || 0) - b.t); u.gauge = { label: cd > 0 ? '재생 대기' : '거대생명체', val: cd > 0 ? b.sec(40) - cd : 1, max: cd > 0 ? b.sec(40) : 1, color: '#14b8a6' }; } },
    skills: [
      { id: 'dt_s1', name: '암해머', cost: 40, cd: 8, range: 14, sfx: 'aoe', desc: '땅을 찍어 피해를 주고 기절시킵니다. 오래 차징할수록 범위가 늘어납니다(주변 적이 많을수록 길게 차징).', plan: foeIn(14),
        cast(b, u, pl) {
          const cnt = b.foes(u).filter(e => b.dist(u, e) <= 18).length, charge = 0.5 + 0.35 * Math.min(3, cnt - 1), r = 7 + 8 * (charge / 1.55), d = b.dir(u, pl.t);
          lock(b, u, charge); b.zone({ x: u.x + d.x * 4, y: u.y + d.y * 4, r, dur: charge, owner: u, kind: 'warn', color: '#14b8a6' });
          b.later(charge, bb => {
            if (!u.alive || bb.stunned(u)) return; const cx = u.x + d.x * 4, cy = u.y + d.y * 4; ring(bb, cx, cy, r, '#14b8a6');
            bb.inCircle(bb.foes(u), cx, cy, r).forEach(e => { hit(bb, u, e, 'phys', bb.raw(u, 40 + 12 * charge, 0.95, 0.2), '암해머', { splash: true }); bb.cc(u, e, 'stun', 1.1); });
          });
        } },
      { id: 'dt_s2', name: '찌그러트리기', cost: 35, cd: 9, range: 9, sfx: 'nuke', desc: '적을 밀쳐 피해를 줍니다. 밀려난 적이 벽·장애물·다른 유닛에 부딪히면 추가 피해와 기절.', plan: foeIn(9),
        cast(b, u, pl) {
          const t = pl.t, d = b.dir(u, t), A = b.cfg.arena; let hitAt = 14, other = null;
          for (let i = 1; i <= 14 && !other; i++) {
            const px = t.x + d.x * i, py = t.y + d.y * i;
            if (b.inObs(px, py, 2.2) || px < 3 || px > A.w - 3 || py < 6 || py > A.h - 3) { hitAt = i; break; }
            other = b.units.find(e => e !== t && e !== u && e.alive && !b.hidden(e) && Math.hypot(e.x - px, e.y - py) < 3.4) || null; if (other) hitAt = i;
          }
          const collide = hitAt < 14; hit(b, u, t, 'phys', b.raw(u, 40, 0.9), '찌그러트리기'); b.knock(u, t, Math.max(2, hitAt - 1), u);
          if (collide) b.later(0.4, bb => { if (!t.alive) return; ring(bb, t.x, t.y, 6, '#14b8a6'); hit(bb, u, t, 'phys', bb.raw(u, 35, 0.8), '충돌', { crit: true }); bb.cc(u, t, 'stun', 1.2); if (other && other.alive) { hit(bb, u, other, 'phys', bb.raw(u, 25, 0.6), '충돌'); bb.cc(u, other, 'stun', 0.9); } });
        } }
    ],
    ult: { id: 'dt_ult', name: '러스터캐논', cd: 38, range: 34, sfx: 'nuke', desc: '캐논을 발사해 맞은 지점에 영역을 만듭니다. 영역 안의 적들을 중앙으로 끌어당기고, 지속시간 동안 초당 피해를 줍니다.', plan: (b, u, en) => clusterPick(b, u, en, 34, 13),
      cast(b, u, pl) {
        const c = { x: pl.t.x, y: pl.t.y }; beam(b, u, c.x, c.y, 5, '#f472b6'); ring(b, c.x, c.y, 13, '#f472b6');
        b.zone({ x: c.x, y: c.y, r: 13, dur: 4, owner: u, kind: 'gravity', color: '#f472b6', every: 0.25,
          onTick(z, bb) { bb.inCircle(bb.foes(u), z.x, z.y, z.r).forEach(e => {
            if (!e.st.some(s => s.ccImmune)) { const d = Math.hypot(z.x - e.x, z.y - e.y) || 1, m = Math.min(3.2, d), p = bb.clampPos(e.x + (z.x - e.x) / d * m, e.y + (z.y - e.y) / d * m); e.x = p.x; e.y = p.y; }
            hit(bb, u, e, 'magic', bb.raw(u, 10, 0.2, 0.4), '러스터캐논', { splash: true, dot: true }); }); } });
      } }
  };

  /* ================= 29. 쿰 ================= */
  const liveObs = (b, u) => (u.mem.obs = (u.mem.obs || []).filter(z => z.alive));      // 오벨리스크 = 체력을 가진 구조물 유닛
  FD.kum = {
    id: 'kum', name: '쿰', role: 'guardian', color: '#fbbf24', title: '고대석상',
    concept: '"여긴 들어갈 수 없다."',
    stats: { hp: 1100, mp: 220, aspd: 0.8, spd: 7.0, atk: 50, ap: 44, def: 42, res: 40, ten: 0.20, pen: 0.06, ls: 0, range: 7 },
    basic: meleeBasic, ai: { front: true, threat: 1.6, style: { peel: true, stick: 'backline', ult: 'save' } },
    look: { res: 2, pal: { s: '#b98f5c', l: '#e6d2a4', S: '#76593b', D: '#4a3724', k: '#241a12', g: '#f0c24f', e: '#9be4ff', E: '#38bdf8', t: '#a07c4f', T: '#d8c08e' },
      rows: [
        '.......T........................',
        '.......T.......TTTTTT...........',
        '......TtT.....TSSSSSS...........',
        '.....TttS......llllll...........',
        '.....TtttT....lSssssS...........',
        '.....TSSSST...lsssssSl..........',
        '.....lllllT...kkksskkk.gTg......',
        '....lsssSsgTTTDEeSSeEgTtttTgT...',
        '....lSssgsSTgSlssSSgsSTStttttT..',
        '....lssslsSTlTSSskkssSTSStSStg..',
        '....lSssssSDlTlsDDDDSTlllTtttST.',
        '.....lSSSSTSlTTSSSSSSlssslTtttS.',
        '.....lSTTTtSlTSlllgTlSsssSTtTS..',
        '....lSTDDSDDTllSSgkgTTlssSTtSS..',
        '....DDDTlllllTTDTTDtgtTlSTSSgs..',
        '...lDDDDsSsSslTDgtDtttglTglssD..',
        '...lssSlsssssSTDttDgttSlllSsSD..',
        '...lDDDlsSsssSTDgtDtSSSlsSsSSD..',
        '...lSsSlsssssSTDSSDglllssSsSSD..',
        '.....lS.lSSSSDlDllDlsSssSsSSSD..',
        '........TTgTTglsssssssssSsSSSD..',
        '........TtttttTlsssssssSlsSSSD..',
        '........TtDDSDDDDggDDDDDSlsSSD..',
        '........lTtttSSssssssslTTTTsSD..',
        '........lTtTtttTsSkSSDTttttTsD..',
        '.......lSTDDSDDSsSkDSDTtgtgtTs..',
        '.......lSTtgttgSsgkgSDTttttSS...',
        '.......lslTttStSsSkSSDTttgttS...',
        '.......lsSTDDtDDTsgSSDTtgtgSl...',
        '.......lsSTttSttSskSDDlTSSSlS...',
        '......lSSSTtttttSsDD..llllllll..',
        '....llllllTtDDtDD.....lssssssS..',
        '....lssssslTSgttgT....lsSsSsSsl.',
        '...lSSSSSSSTSSSSSS....lSSSSSSSS.'],
      weapon: '' },
    passive: { name: '사명감', desc: '자신의 오벨리스크 주변(12 이내)에서 방어력과 저항력이 35% 상승합니다.',
      seek(b, u) { const o = liveObs(b, u)[0]; if (!o) return null; const d = Math.hypot(u.x - o.x, u.y - o.y); if (d <= 10) return null; const k = (d - 8) / d; return { x: u.x + (o.x - u.x) * k, y: u.y + (o.y - u.y) * k, w: 0.5 }; },
      stat(b, u, k, v) { return (k === 'def' || k === 'res') && liveObs(b, u).some(z => Math.hypot(u.x - z.x, u.y - z.y) <= 12) ? v * 1.35 : v; },
      tick(b, u) { u.gauge = { label: '오벨리스크', val: liveObs(b, u).length, max: 1, color: '#fbbf24' }; } },
    skills: [
      { id: 'ku_s1', tags: ['zone'], name: '오벨리스크 소환', cost: 30, cd: 9, range: 26, sfx: 'aoe',
        desc: '오벨리스크 1개를 떨어뜨려 피해를 줍니다. 오벨리스크는 체력을 가진 구조물로(14초 유지), 적의 직선·부채꼴 공격과 원거리 기본 공격을 막아 뒤에 있는 아군을 지켜 줍니다. 적에게도 공격 대상이 되며, 필드에는 1개만 존재하고 새로 소환하면 기존 것은 사라집니다.', plan: foeIn(26),
        cast(b, u, pl) {
          const t = pl.t, d = b.dir(u, t), land = Math.max(6, Math.min(16, b.dist(u, t) - 3)), p = b.clampPos(u.x + d.x * land, u.y + d.y * land);
          ring(b, p.x, p.y, 6, '#fbbf24'); b.inCircle(b.foes(u), p.x, p.y, 6).forEach(e => hit(b, u, e, 'phys', b.raw(u, 40, 0.8, 0.3), '오벨리스크 소환', { splash: true }));
          let q = null;                                  // 다른 장애물·좁은 길목을 막지 않는 자리 찾기
          for (const rr of [0, 3, 6]) { for (let i = 0; i < 12 && !q; i++) { const an = i * Math.PI / 6, c = b.clampPos(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); if (!b.inObs(c.x, c.y, 6.5)) q = c; } if (q) break; }
          if (!q) return;
          const list = liveObs(b, u); list.forEach(o => { o.hp = 0; o.alive = false; b.onDeath(null, o); }); u.mem.obs = [];
          u.mem.obs.push(b.spawnStruct(u, { name: '오벨리스크', x: q.x, y: q.y, hp: 50 + 3 * b.eff(u, 'atk') + 2 * b.eff(u, 'ap'), life: 14, def: 0, res: 0 }));
        } },
      { id: 'ku_s2', name: '저지', cost: 35, cd: 8, range: 24, move: true, sfx: 'pierce', desc: '돌진하여 전방의 적을 밀쳐 피해를 줍니다. 체력이 줄었을 때 오벨리스크 쪽으로 돌진하면 체력을 회복합니다.',
        plan: (b, u, en) => {
          const t = b.nearest(u, en.filter(e => { const d = b.dist(u, e); return d <= 24 && d >= 3; })); if (!t) return null;
          const ob = u.hp < u.maxHp * 0.8 ? b.nearest(u, liveObs(b, u).filter(z => b.dist(u, z) > 6 && b.dist(u, z) <= 22)) : null; return { t, ob };
        },
        cast(b, u, pl) {
          const tg = pl.ob || pl.t, ox = u.x, oy = u.y, e = dashTo(b, u, tg, 20, pl.ob ? 4 : -2); b.slide(u, e.x, e.y);
          b.inLine(b.foes(u), ox, oy, u.x, u.y, 4.5).forEach(x => { hit(b, u, x, 'phys', b.raw(u, 40, 0.9), '저지', { path: true }); b.knock(u, x, 8, { x: ox, y: oy }); });
          if (pl.ob && b.dist(u, pl.ob) <= 8) { b.heal(u, u, u.maxHp * 0.14, '저지'); ring(b, u.x, u.y, 6, '#fbbf24'); }
        } }
    ],
    ult: { id: 'ku_ult', name: '철통방어', cd: 36, range: 24, sfx: 'shield', desc: '6초 동안 소환되어 있는 오벨리스크 주변(10 이내)의 아군들이 체력을 회복합니다. 시전 즉시 자신에게 보호막이 생깁니다.',
      plan: (b, u, en, al, strict) => (en.some(e => b.dist(u, e) <= 24) && (!strict || liveObs(b, u).length > 0) ? {} : null),
      cast(b, u) {
        b.shield(u, u, b.raw(u, 150, 0.8, 0.4), 6, '철통방어'); ring(b, u.x, u.y, 8, '#fbbf24');
        for (let i = 1; i <= 8; i++) b.later(i * 0.75, bb => { if (!u.alive) return; const obs = liveObs(bb, u); bb.friends(u).forEach(a => { if (obs.some(z => Math.hypot(a.x - z.x, a.y - z.y) <= 10)) bb.heal(u, a, a.maxHp * 0.045, '철통방어'); }); });
      } }
  };

  /* ================= 30. 가이아 ================= */
  const shard = (b, u, x, y) => {
    const p = b.clampPos(x, y), z = b.zone({ x: p.x, y: p.y, r: 2, dur: 14, owner: u, kind: 'shard', color: '#a8a29e' });
    const l = (u.mem.sh = (u.mem.sh || []).filter(s => s.until > b.t)); l.push(z); while (l.length > 10) l.shift().until = 0;
  };
  const shardsNear = (b, u, x, y, r) => (u.mem.sh || []).filter(s => s.until > b.t && Math.hypot(s.x - x, s.y - y) <= r);
  const burst = (b, u, s, r, raw, via) => { s.until = 0; ring(b, s.x, s.y, r, '#a8a29e'); b.inCircle(b.foes(u), s.x, s.y, r).forEach(e => hit(b, u, e, 'magic', raw, via, { splash: true })); };
  FD.gaia = {
    id: 'gaia', name: '가이아', role: 'guardian', color: '#84cc16', title: '땅의 정령',
    concept: '"신성한 대지의 힘으로..."',
    stats: { hp: 1100, mp: 240, aspd: 0.75, spd: 7.2, atk: 44, ap: 52, def: 40, res: 40, ten: 0.20, pen: 0.06, ls: 0, range: 7 },
    basic: { type: 'phys', atk: 0.8, ap: 0.3, proj: 'melee' }, ai: { front: true, threat: 1.5, style: { engage: true, ult: 'open' } },
    look: { res: 2, pal: { r: '#8a8178', R: '#4a433e', l: '#bdb5aa', k: '#1c1917', o: '#f97316', y: '#fde047', m: '#4d7c0f', g: '#a3e635', G: '#365314', s: '#b0937b', S: '#7c5f4a', b: '#6b5f55', B: '#a49888', K: '#2a2421', H: '#3b3430', w: '#92400e', W: '#5a3416' },
      rows: [
        '.........................lRl....',
        '........l..HHHHHHHH....llrrRl...',
        '..........HHHHHHHHHH...lrrrrrl..',
        '..R......HHHHHHHHHHHH.lryolrrR..',
        '.........HHkkksskkkHH..lrrooyR..',
        '.........HHoyksskyoHH..lrlrrry..',
        '.....lml.bbsssSSsssbb...lyrroRl.',
        'l....grglbbbskkkksbbb.....oryRR.',
        '...llrlrmbBbbkkkkbbBb.....lRoGR.',
        '...mgmrrrRbbBbkkbBbb...lmgmorrRl',
        '..lrRrrGrrbBbbbbbbBb..mgrrrrorRR',
        '.lrrrrrrrrrbBbBbBbblllrlGRrryRR.',
        '.llrrlrrrrRrbBbbbbrrRlRrrrrrRR.l',
        '.lrrrrrrrrrrrbbBbmgmrrryoRrrrR..',
        'RlrrrrrrrRyrrrbbrrmryGrrroooyR..',
        '.lrryrrrRrlorrRKrrrrorrRRRRRR...',
        '.lrrorrRRrrroRryrrrorrRR........',
        '.lrrroR.GmrrooyrRrrroRRR......r.',
        '.lWloR..RrryolroRroryRRR........',
        '.lrWyR..RKoKrrrryorKoKRR........',
        '.wmrWRw.RloyKKKKoKKyRo.R........',
        '.lmWRW..lRrloororrorrRl........y',
        'ylWrRRw.lwwwwwwwoowwwrR....R....',
        '..lWyW..lwwGwwGwyGwwGwR.......l.',
        '.lrRoRllrwWywwwwWwwywWR.........',
        '.lrrrolrrwwowWw.wwwowwR.........',
        '.lrrrrrrrwGwoww.lwowGRR.l.......',
        '.lRrrrRrrrrwoRw.lrowrrRl.......y',
        '..lRRR.lRrrRoRw.lrorrrrR........',
        '.r.....lryomoRR.lRoWmyRR........',
        '.......lRGRooR..lrroorGR....R...',
        '.y.....lrRryrR...loormRR.....y..',
        '.......lrRrlRR...lryrrR.........',
        '.......lryrrRR...lrryrR.........',
        ],
      weapon: '' },
    passive: { name: '가이아 파워', desc: '스킬을 시전할 때마다 주변에 바위 조각을 2개 생성합니다(최대 10개, 14초 유지).',
      onSkill(b, u) { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 6; shard(b, u, u.x + Math.cos(a) * r, u.y + Math.sin(a) * r); } },
      tick(b, u) { u.gauge = { label: '바위조각', val: (u.mem.sh || []).filter(s => s.until > b.t).length, max: 10, color: '#a8a29e' }; } },
    skills: [
      { id: 'ga_s1', name: '지진파', cost: 40, cd: 8, range: 13, sfx: 'aoe', desc: '땅을 쳐서 피해를 주고 기절시킵니다. 근처에 바위 조각이 있으면 폭발해 추가 피해를 줍니다.', plan: foeIn(13),
        cast(b, u, pl) {
          const c = { x: pl.t.x, y: pl.t.y }; ring(b, c.x, c.y, 9, '#84cc16');
          b.inCircle(b.foes(u), c.x, c.y, 9).forEach(e => { hit(b, u, e, 'phys', b.raw(u, 35, 0.75, 0.3), '지진파', { splash: true }); b.cc(u, e, 'stun', 1.0); });
          shardsNear(b, u, c.x, c.y, 14).forEach(s => burst(b, u, s, 6, b.raw(u, 28, 0.3, 0.55), '바위 폭발'));
        } },
      { id: 'ga_s2', tags: ['peel'], name: '땅고르기', cost: 35, cd: 7, range: 10, sfx: 'aoe', desc: '시전 즉시 주변에 피해를 줍니다. 바위 조각이 있으면 사방으로 퍼져 주변에 추가 피해를 줍니다.', plan: anyIn(10),
        cast(b, u) {
          ring(b, u.x, u.y, 10, '#84cc16'); b.inCircle(b.foes(u), u.x, u.y, 10).forEach(e => hit(b, u, e, 'phys', b.raw(u, 28, 0.6, 0.2), '땅고르기', { splash: true }));
          shardsNear(b, u, u.x, u.y, 18).forEach(s => burst(b, u, s, 7, b.raw(u, 22, 0.2, 0.5), '바위 파편'));
        } }
    ],
    ult: { id: 'ga_ult', name: '대지각성', cd: 38, range: 30, sfx: 'aoe', desc: '넓은 범위에 바위를 솟구치게 해 피해를 주고 기절시킵니다. 바위 조각을 대량으로 생성합니다.', plan: (b, u, en) => clusterPick(b, u, en, 30, 15),
      cast(b, u, pl) {
        const c = { x: pl.t.x, y: pl.t.y }; b.zone({ x: c.x, y: c.y, r: 15, dur: 0.9, owner: u, kind: 'warn', color: '#84cc16' });
        b.later(0.9, bb => {
          if (!u.alive) return; ring(bb, c.x, c.y, 15, '#84cc16'); bb.emit({ type: 'star', x: c.x, y: c.y });
          bb.inCircle(bb.foes(u), c.x, c.y, 15).forEach(e => { hit(bb, u, e, 'magic', bb.raw(u, 50, 0.7, 0.8), '대지각성', { splash: true }); bb.cc(u, e, 'stun', 1.4); });
          for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 11; shard(bb, u, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); }
        });
      } }
  };

  /* ================= 중립 보스 (밴픽/도감에는 나오지 않음) ================= */
  const dummyUlt = { id: 'boss_ult', name: '-', cd: 9999, desc: '', plan: () => null, cast() {} };
  CONFIG.bossDefs = {
    golem: { id: 'golem', name: '코스믹 골렘', role: 'guardian', color: '#67e8f9', icon: '💠', title: '중반 보스', boss: true, scale: 1.9, slam: { every: 6, r: 10, raw: 60, k: 0.9 },
      stats: { hp: 1100, mp: 100, aspd: 0.8, spd: 0, atk: 46, ap: 0, def: 26, res: 26, ten: 0, pen: 0, ls: 0, range: 9 },
      basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.7 }, skills: [], ult: dummyUlt,
      look: { pal: { s: '#6b7280', S: '#374151', l: '#9ca3af', c: '#67e8f9', C: '#0891b2', e: '#fde047', k: '#111827' },
        rows: [
        '......cccc......',
        '....ccCccCcc....',
        '..ssssllllssss..',
        '.ssllllllllllss.',
        '.slleslkklsells.',
        '.sllllkkkklllls.',
        '..sssSSkkSSsss..',
        '.sccsssSSsssccs.',
        'sCcssSsSSsSsscCs',
        'sslllsSSSSslllss',
        'slllcsSSSSscllls',
        'sslllsSSSSslllss',
        '.ssllsSSSSsllss.',
        '.sssssSSSSsssss.',
        '..sssSSSSSSsss..',
        '..ssSSSSSSSSss..',
        '.sssS..SS..Ssss.',
        '.kkks......skkk.'] } },
    titan: { id: 'titan', name: '공허의 군주', role: 'guardian', color: '#a855f7', icon: '👁', title: '후반 보스', boss: true, scale: 2.3, slam: { every: 6, r: 11, raw: 70, k: 0.9 },
      stats: { hp: 1300, mp: 100, aspd: 0.85, spd: 0, atk: 60, ap: 0, def: 30, res: 30, ten: 0, pen: 0.1, ls: 0, range: 10 },
      basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.7 }, skills: [], ult: dummyUlt,
      look: { pal: { v: '#4c1d95', V: '#2e1065', p: '#7c3aed', r: '#ef4444', R: '#7f1d1d', k: '#0b0220', h: '#e9d5ff', y: '#fde047' },
        rows: [
        'h..............h',
        'hh............hh',
        'hhv..........vhh',
        '.hvVVVVVVVVVVvh.',
        '..vppppVVppppv..',
        '..vprkrVVrkrpv..',
        '..vpppkVVkpppv..',
        '...vpkkkkkkpv...',
        'hh.VVVVVVVVVV.hh',
        'hvvVppppppppVvvh',
        'vppvprRppRrpvppv',
        'vpVpprRppRrppVpv',
        'vpVpppRppRpppVpv',
        '.vVpppRppRpppVv.',
        '..vVppppppppVv..',
        '..vVVppvvppVVv..',
        '.vvk.vvkkvv.kvv.',
        '.VVk.VVkkVV.kVV.'] } }
  };

  /* ---------- 중립 몬스터 (team 3): 원형 맵에 배치되고, 처치하면 코어를 떨굽니다. 코어는 몬스터에서만 나옵니다 ----------
     cores: 처치 시 떨구는 코어 수 · respawn: 부활까지 초 · aggro: 이 거리 안에 선수가 오면 반응 · leash: 자리에서 이만큼 벗어나면 돌아감
     새 몬스터는 여기에 한 블록만 추가하고, 맵의 camps 에 def 이름으로 배치하세요. */
  CONFIG.mobDefs = {
    small: { id: 'small', name: '코어 슬라임', role: 'guardian', color: '#34d399', icon: '🟢', title: '작은 몬스터', mob: true, scale: 1.1, cores: 1, respawn: 26, aggro: 11, leash: 22,
      stats: { hp: 280, mp: 100, aspd: 0.8, spd: 5.5, atk: 24, ap: 0, def: 12, res: 12, ten: 0, pen: 0, ls: 0, range: 5 },
      basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.3 }, skills: [], ult: dummyUlt,
      look: { pal: { g: '#34d399', G: '#047857', l: '#a7f3d0', c: '#fde047', C: '#f59e0b', e: '#0f172a' }, rows: ['................', '................', '................', '................', '................', '.....gggggg.....', '...ggllllllgg...', '..gllllllllllg..', '.gllllcccclllllg', '.gllelcCCclelllg', '.glllllccllllllg', 'gllllllllllllllg', 'gglllllllllllgg.', '.gGgllllllllgGg.', '..GGgggggggGG...', '...GGGGGGGGG....', '................', '................'] } },
    neutral: { id: 'neutral', name: '수정 수호수', role: 'guardian', color: '#22d3ee', icon: '💎', title: '중립 몬스터', mob: true, scale: 1.6, cores: 3, respawn: 55, aggro: 14, leash: 28,
      stats: { hp: 820, mp: 100, aspd: 0.85, spd: 5, atk: 46, ap: 0, def: 24, res: 24, ten: 0.1, pen: 0, ls: 0, range: 6 },
      basic: { type: 'phys', atk: 1, ap: 0, proj: 'melee' }, ai: { front: true, threat: 0.5 }, skills: [], ult: dummyUlt,
      look: { pal: { s: '#64748b', S: '#334155', c: '#22d3ee', C: '#0e7490', e: '#f472b6', k: '#0b1220' }, rows: ['..c..........c..', '..cc........cc..', '..cCc..ss..cCc..', '...cCsssssscC...', '...ssssssssss...', '..sskkssssskkss.', '..sseksssseksss.', '..sskkssssskkss.', '..ssssskkksssss.', '.sssSSkkkkSSsss.', 'sssSSSSSSSSSSsss', 'ssSccSSSSSScCSss', 'ssSCcSSccSScCSss', '.ssSSSScCSSSSss.', '.ssSSSSSSSSSSss.', '..sssS....Ssss..', '..kkk......kkk..', '................'] } }
  };

  /* 중형 몬스터: 맵 위·아래 가운데 (작은 몬스터와 중립 수호수의 중간 — 코어 2개) */
  { const nu = CONFIG.mobDefs.neutral; CONFIG.mobDefs.mid = { ...nu, id: 'mid', name: '호박 수호수', color: '#f59e0b', icon: '🔶', title: '중형 몬스터', scale: 1.35, cores: 2, respawn: 40, aggro: 12, leash: 25, stats: { ...nu.stats, hp: 540, atk: 36, def: 18, res: 18, spd: 5.2 }, look: { ...nu.look, pal: { ...nu.look.pal, c: '#f59e0b', C: '#b45309' } } }; }

  const NEW = ['salamander', 'plasma', 'necro', 'rusellaster', 'aozu', 'harvest', 'minotaur', 'rescue', 'zombie', 'alcaba', 'ananta', 'giant', 'etech', 'dt', 'kum', 'gaia'];
  NEW.forEach(id => { CONFIG.fighterOrder.push(id); const f = FD[id], R = CONFIG.roles[f.role]; f.icon = R.icon; f.roleName = R.name; });
})();


/* ================================================================== */
/* ▼▼ roster-assassin-hunter */
/* ================================================================== */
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


  /* ================= 62. 일마 (리메이크) ================= */
  /* 광휘(자기 게이지 0~100)를 굴리며 싸우는 카이팅 마법사입니다. 수치는 IL 한 곳, 판단은 전부 상황 점수입니다.
     - 광휘: 스킬이 적중하면 차오르고(자연 감소보다 항상 큼) 전투 여부와 상관없이 계속 줄어듭니다. 높을수록 스킬 피해 증가, 가득 차면 다음 기본 스킬(광창/빛의 방호진) 1회가 두 번 발동합니다.
     - 판단 기준(고정 거리·고정 순서 없음): 표적/선 방향은 적의 가치(체력·후열·아군 압박·마무리 가능)와 한 번에 꿰뚫는 수, 방호진은 아군 위험·적 접근·둔화 가치, 궁극기는 회복 필요·교전 규모·광휘 충전 효과·쫓기는 정도.
     - 카이팅 거리는 매 순간 적 사거리 · 적과 나의 이동 속도 비(둔화·광익 반영) · 위험도 · 방호진 준비 여부로 다시 계산해 u.role.kite 에 넣습니다.
     - 선수 능력치: u.sq.pick(조준/선택 오판) · combo(스킬 선택 오판) · ult(궁극기 오판) · esc(위치선정·카이팅 여유) · u.sn.r(반응: 곧 터질 위협을 미리 읽음) · sn.c(클러치: 위기 때 오판 감소) · sn.t(팀: 아군 보호 비중).
     - 쓸지 말지의 최종 관문(worth)은 엔진이 맡고, 여기서는 plan 이 '쓸 가치가 있는가'와 표적/방향만 정합니다. */
  const IL = {
    flCd: 12,                                                                                                   // 부유 쿨(초)
    rDecay: 1.8, fullHold: 4, dmgUp: 0.5, wMul: 3, dblGap: 0.45, dblKeep: 0.5,                                               // 광휘: 초당 자연 감소 · 가득 찬 뒤 유지 시간(초, 이 동안만 감소 멈춤) · 가득 찼을 때 스킬 피해 증가 · 광익 중 충전 배율 · 두 번째 발동 간격 · 연발이 모은 광휘 중 남기는 비율
    sR: 26, sLen: 34, sW: 2.6, sBase: 26, sAp: 0.62, sGain: 22, sGainX: 5, sGainXMax: 12, sCost: 18, sCd: 3.2, // 광창: 조준 거리/빔 길이/폭/피해/광휘 충전
    pR: 13, pBase: 30, pAp: 0.5, pSlow: 0.6, pSlowT: 2.6, pSh: 55, pShAp: 0.7, pShT: 4.5, pGain: 18, pGainFoe: 6, pGainMax: 30, pCost: 38, pCd: 11,   // 빛의 방호진
    wDur: 9, wSpd: 1.35, wR: 16, wTick: 0.5, wHeal: 6, wHealAp: 0.12, wKick: 10, wCd: 52,                       // 광익개방: 지속/이속/회복 반경/회복 간격/틱당 회복(기본+AP)/시전 시 광휘/쿨
    kite0: 13, kMin: 3.5, kMax: 17
  };
  const ilC = (v, a, c) => Math.max(a, Math.min(c, v));
  const ilSn = u => u.sn || { r: 0, c: 0, t: 0, p: 0, j: 0, u: 0, a: 0, f: 0 };
  const ilSlow = s => s.key === 'slow' || s.slow;
  const ilWing = u => u.st.some(s => s.key === 'il_wings');
  const ilRad = u => u.mem.rad || 0;
  const ilFull = u => ilRad(u) >= 99.9 && !u.mem.dbl;
  const ilN = (u, k) => nz(u, k) * (u.hp < u.maxHp * 0.4 ? 1 - 0.5 * Math.max(0, ilSn(u).c) : 1);                  // 오판(위기에는 클러치만큼 줄어듦)
  const ilBeam = (b, u, x, y, w, color) => b.emit({ type: 'beam', x1: u.x, y1: u.y - 5, x2: x, y2: y, w, color });
  const ilFlare = (b, x, y, color, n, big) => b.emit({ type: 'elfx', kind: 'flare', x, y, color, n: n || 6, ...(big ? { big: 1 } : {}) });
  const ilOrb = (b, u, k) => { u.mem.orb = b.t + b.sec(0.9); const r = ilRad(u) / 100; ring(b, u.x, u.y - 5, 2.5 + k * 1.5 + r * 3, '#fff7a8'); ring(b, u.x, u.y - 5, 1.5 + k + r * 2, '#ffffff'); };       // 광휘가 찰수록 구체가 커지고 밝아짐
  const ilWingFx = (b, u, big) => { [-1, 1].forEach(s => { b.emit({ type: 'beam', x1: u.x + s * 2, y1: u.y - 4, x2: u.x + s * (big ? 13 : 10), y2: u.y - 12, w: big ? 2.4 : 1.6, color: '#ffffff' }); b.emit({ type: 'beam', x1: u.x + s * 2, y1: u.y - 3, x2: u.x + s * (big ? 15 : 12), y2: u.y - 3, w: big ? 1.8 : 1.2, color: '#fde68a' }); }); };
  /* 광휘 획득: 광익 중에는 배율, 연발 처리 중에는 따로 모아 둠 */
  const ilGain = (b, u, v) => {
    const m = u.mem; if (v <= 0) return; v *= ilWing(u) ? IL.wMul : 1;
    if (m.dbl) { m.dblGain = (m.dblGain || 0) + v; return; }
    const was = m.rad || 0; m.rad = Math.min(100, was + v);
    if (was < 100 && m.rad >= 100) { ring(b, u.x, u.y - 5, 8, '#ffffff'); ilFlare(b, u.x, u.y - 5, '#ffffff', 10, true); }
  };
  /* 기본 스킬 연발: 광휘가 가득 차 있으면 같은 스킬이 두 번 발동(효과도 두 번 적용). 소모 후에는 연발이 모은 광휘의 일부만 남음 */
  const ilTwice = (b, u, fn) => {
    const m = u.mem, dbl = ilFull(u);
    if (dbl) { m.dbl = true; m.dblGain = 0; m.dblEnd = b.t + b.sec(IL.dblGap + 3); ring(b, u.x, u.y - 5, 9, '#ffffff'); ilFlare(b, u.x, u.y - 5, '#fff7a8', 14, true); }
    fn(1);
    if (dbl) b.later(IL.dblGap, bb => {
      if (u.alive && !bb.gone(u) && !bb.stunned(u) && m.dbl) { ring(bb, u.x, u.y - 5, 6, '#ffffff'); fn(2); }
      if (m.dbl) { m.dbl = false; m.rad = Math.min(100, (m.dblGain || 0) * IL.dblKeep); m.dblGain = 0; }
    });
  };

  /* ---------- 상황 읽기(틱당 한 번, 모든 스킬·이동이 공유) ---------- */
  const ilRead = (b, u) => {
    const m = u.mem; if (m.rd && m.rd.t === b.t) return m.rd;
    const foes = sit.foes(b, u).filter(e => !b.hidden(e)), mates = b.friends(u), hpR = u.hp / u.maxHp, my = Math.max(0.1, b.eff(u, 'spd')), S = ilSn(u);
    const loss = ilC(b.recentDps(u, 2.5) * 2.5 / u.maxHp, 0, 1.5), th = sit.threat(b, u, foes);
    let ratio = 0, near = null, nd = 1e9;
    foes.forEach(e => { const d = b.dist(u, e); if (d < nd) { nd = d; near = e; } if (d <= 24) ratio = Math.max(ratio, b.eff(e, 'spd') / my); });         // 가장 빠른 적과의 속도비(>1 이면 따라잡힘)
    const danger = ilC(th * 0.35 + loss * 2.2 + (1 - hpR) * 0.9 + (u.st.some(ilSlow) ? 0.2 : 0), 0, 2);
    return (m.rd = { t: b.t, foes, mates, hpR, loss, th, danger, ratio, near, nd, pressed: sit.pressed(b, u, foes), mpR: u.mp / u.mpMax, tw: 0.8 + 0.4 * (0.5 + 0.5 * S.t), rx: 0.5 + 0.5 * S.r });
  };
  const ilDmgS = (b, u, e, mul) => b.raw(u, IL.sBase, 0, IL.sAp) * (1 + IL.dmgUp * ilRad(u) / 100) * mul * 100 / (100 + Math.max(0, b.eff(e, 'res') * (1 - ilC(b.eff(u, 'pen'), 0, 0.9))));
  /* 광창 표적 가치: 체력 낮음·후열(sit.val) + 아군을 누르는 적 + 현재 표적 + 마무리 가능 + 내게 붙은 적(위험할수록) + 제압된 적 */
  const ilVal = (b, u, e, R, est) => {
    const rg = (e.role && e.role.range) || 6;
    return sit.val(e) + 0.25 * R.mates.filter(a => a !== u && b.dist(a, e) <= rg + 3).length + (e === u.target ? 0.15 : 0) + (e.hp <= est ? 0.7 : 0)
      + 0.3 * Math.max(0, 1 - b.dist(u, e) / 14) * Math.min(1, R.danger) + (e.st.some(x => x.cc || x.stun || x.root) ? 0.1 : 0);
  };
  /* 광창: 적 각각을 향한 선 + 두 적 사이를 가르는 선을 모두 점수 매겨(꿰뚫는 수·가치·광휘 충전) 가장 좋은 선 선택 */
  const ilEvSpear = (b, u, again) => {
    const R = ilRead(b, u), all = b.foes(u), real = R.foes.filter(e => b.dist(u, e) <= IL.sLen), mul = ilFull(u) ? 2 : 1, rad = ilRad(u), wing = ilWing(u);
    if (!real.some(e => b.dist(u, e) <= IL.sR)) return null;
    const cand = [];
    real.forEach((e, i) => {
      if (b.dist(u, e) <= IL.sR) cand.push(Math.atan2(e.y - u.y, e.x - u.x));
      for (let j = i + 1; j < real.length; j++) if (b.dist(e, real[j]) <= 16) cand.push(Math.atan2((e.y + real[j].y) / 2 - u.y, (e.x + real[j].x) / 2 - u.x));
    });
    let C = cand.map(ang => {
      const x2 = u.x + Math.cos(ang) * IL.sLen, y2 = u.y + Math.sin(ang) * IL.sLen; let s = 0, n = 0, t = null, tv = -1;
      b.inLine(all, u.x, u.y, x2, y2, IL.sW).forEach(e => { if (e.struct) { s += 0.05; return; } const v = ilVal(b, u, e, R, ilDmgS(b, u, e, mul)); s += v; n++; if (v > tv) { tv = v; t = e; } });
      return { ang, x2, y2, s, n, t };
    }).filter(c => c.t);
    if (!C.length) return null;
    const sp = Math.max(...C.map(c => c.s)) - Math.min(...C.map(c => c.s)) || 0.5;
    C.forEach(c => { c.s += ilN(u, 'pick') * sp; });
    const best = C.reduce((a, c) => (c.s > a.s ? c : a)), gain = IL.sGain + Math.min(IL.sGainXMax, (best.n - 1) * IL.sGainX);
    best.s += gain / 100 * (1 - rad / 100) * 0.8 + (mul < 2 && rad + gain * (wing ? IL.wMul : 1) >= 100 ? 0.25 : 0);                // 광휘 충전 가치(+ 이번에 가득 차면 가산)
    let thr = 0.9 + (R.mpR < 0.35 ? (0.35 - R.mpR) * 2.5 : 0);                                                       // 마나가 모자라면 더 값진 선에만
    if (wing) thr = 0.5; else { if (mul > 1) thr -= 0.2; if (u.mp - IL.sCost < IL.pCost && (u.cds.il_s2 || 0) <= b.sec(2.5) && R.danger > 0.5) thr += 0.8; }       // 위험하고 방호진이 곧 준비되면 마나를 아낌
    return Object.assign(best, { thr, ratio: best.s / thr, ok: again || best.s >= thr });
  };
  /* 빛의 방호진: 범위 안 적(가치+둔화 가치: 빠른 근접 적일수록) + 아군 보호 가치(피해 속도·체력·위협·보호막 유무) + 광휘 충전 + 곧 터질 위협(반응 능력치) */
  const ilEvPulse = (b, u) => {
    const R = ilRead(b, u), rad = ilRad(u), S = ilSn(u), foes = R.foes, my = Math.max(0.1, b.eff(u, 'spd'));
    const inR = foes.filter(e => b.dist(u, e) <= IL.pR), al = R.mates.filter(a => b.dist(u, a) <= IL.pR);
    const thrOf = a => foes.some(e => b.dist(a, e) <= ((e.role && e.role.range) || 6) + 3);
    let sh = 0, need = false;
    al.forEach(a => {
      const miss = 1 - a.hp / a.maxHp, loss = ilC(b.recentDps(a, 2.5) * 2.5 / a.maxHp, 0, 1.5), tt = thrOf(a), has = a.st.some(s => s.shield > 0);
      if (tt || loss > 0.1) need = true;
      sh += (a === u ? 1.25 : R.tw) * Math.max(0, 0.1 + 1.3 * loss + 0.5 * miss + 0.45 * (tt ? 1 : 0) - (has ? 0.3 : 0));
    });
    if (!inR.length && !need) return null;
    let fv = 0;
    inR.forEach(e => { const melee = ((e.role && e.role.range) || 6) <= 9, sp = ilC(b.eff(e, 'spd') / my, 0.6, 1.6); fv += sit.val(e) * 0.6 + (melee ? 1 : 0.5) * sp * (e.st.some(ilSlow) ? 0.3 : 1) * 0.45; });
    const rdy = foes.filter(e => b.dist(u, e) <= ((e.role && e.role.range) || 6) + 10).reduce((s, e) => s + Object.keys(e.cds || {}).filter(k => (e.cds[k] || 0) <= 0).length + (e.ultCd <= 0 ? 1 : 0), 0);
    const react = 0.4 * R.rx * Math.min(1, rdy / 3), nF = inR.filter(e => !e.struct).length, gain = nF ? IL.pGain + Math.min(IL.pGainMax, nF * IL.pGainFoe) : 0;
    const s = (fv + sh + gain / 100 * (1 - rad / 100) * 0.6 + react) * (1 + ilN(u, 'combo') * 0.25);
    const thr = 1.5 - 0.5 * ilC(R.danger, 0, 1) + (R.mpR < 0.25 ? 0.4 : 0) - (R.hpR < 0.4 ? 0.15 * Math.max(0, S.c) : 0) - (ilWing(u) ? 0.2 : 0);
    return { s, thr, ratio: s / thr, ok: s >= thr, n: nF };
  };
  /* 광익개방: 회복 가치(체력이 빠진 아군) + 교전 규모 + 광휘 충전 효과(광휘가 낮고 맞출 적이 많을수록) + 빠른 적에게 쫓길 때의 이동 속도 + 위기 */
  const ilEvWings = (b, u) => {
    const R = ilRead(b, u), rad = ilRad(u), al = R.mates.filter(a => b.dist(u, a) <= IL.wR + 4);
    if (!R.foes.some(e => b.dist(u, e) <= 36)) return null;
    const reach = R.foes.filter(e => b.dist(u, e) <= IL.sR + 4).length, engaged = reach > 0 || R.pressed > 0;
    const heal = al.reduce((s, a) => s + (1 - a.hp / a.maxHp) * (a === u ? 1.1 : 0.9 * R.tw), 0);
    const ramp = engaged ? (1 - rad / 100) * Math.min(1, reach / 2 + 0.3) : 0, run = R.danger > 0.3 ? ilC(R.ratio - 0.8, 0, 0.8) : 0;
    const s = (0.9 * heal + 0.9 * ramp + 0.35 * Math.min(3, reach) * (engaged ? 1 : 0) + 0.7 * run + (R.hpR < 0.4 ? 0.4 : 0)) * (1 + ilN(u, 'ult') * 0.3), thr = 1.15 - 0.3 * ilC(R.danger, 0, 1);
    return { s, thr, ok: s >= thr && (engaged || R.hpR < 0.4), t: R.near };
  };
  const ilEv = (b, u) => { const m = u.mem; if (m.ev && m.ev.t === b.t) return m.ev; return (m.ev = { t: b.t, sp: ilEvSpear(b, u), pu: ilEvPulse(b, u) }); };
  /* 광휘가 가득 찼을 때 두 번 나갈 기회를 어느 스킬이 쓸지: 문턱 대비 가치가 더 큰 쪽(동률이면 광창). 상대가 곧 준비될 때만 양보 */
  const ilYield = (b, u, me) => {
    if (!ilFull(u)) return false;
    const E = ilEv(b, u), mine = me === 'sp' ? E.sp : E.pu, other = me === 'sp' ? E.pu : E.sp; if (!mine || !other || !other.ok) return false;
    const soon = (u.cds[me === 'sp' ? 'il_s2' : 'il_s1'] || 0) <= b.sec(0.8 * nq(u, 'combo')) && u.mp >= (me === 'sp' ? IL.pCost : IL.sCost); if (!soon) return false;
    return me === 'sp' ? other.ratio > mine.ratio * 1.2 : other.ratio * 1.2 >= mine.ratio;
  };
  const ilFire = (b, u, ang) => {
    const x2 = u.x + Math.cos(ang) * IL.sLen, y2 = u.y + Math.sin(ang) * IL.sLen, r = ilRad(u) / 100; let n = 0;
    ilBeam(b, u, x2, y2, 3 + r * 2.5, '#fde68a'); ilBeam(b, u, x2, y2, 1.4 + r * 1.2, '#ffffff'); ring(b, u.x, u.y - 5, 3 + r * 3, '#fff7a8');
    b.inLine(b.foes(u), u.x, u.y, x2, y2, IL.sW).forEach(e => { hit(b, u, e, 'magic', b.raw(u, IL.sBase, 0, IL.sAp), '광창', { splash: true, path: true }); if (!e.struct) { n++; ring(b, e.x, e.y, 2 + r * 2, '#fef9c3'); } });
    if (n) ilGain(b, u, IL.sGain + Math.min(IL.sGainXMax, (n - 1) * IL.sGainX));
  };
  /* 카이팅 거리: 가장 위협적인 적의 사거리 + 여유(위치선정 능력치가 높을수록 작게), 속도비가 불리할수록(따라잡힘) 효율이 낮아 줄이고, 위험하면 늘림.
     방호진이 준비돼 있으면 근접 적은 범위 안까지 끌어들인 뒤 둔화시켜 벌림 */
  const ilKite = (b, u) => {
    const R = ilRead(b, u), m = u.mem; if (!R.foes.length) return IL.kite0;
    if (!(b.t < (m.knAt || 0))) { m.kn = nz(u, 'esc'); m.knAt = b.t + b.sec(2); }                                  // 오판은 2초 단위로만 바뀜(매 틱 떨림 방지)
    const buf = 1.5 + 3 * (1 - nq(u, 'esc')), my = Math.max(0.1, b.eff(u, 'spd')), pulseUp = (u.cds.il_s2 || 0) <= b.sec(1.5) && u.mp >= IL.pCost; let need = 0;
    R.foes.forEach(e => {
      const rg = (e.role && e.role.range) || 6; if (b.dist(u, e) > rg + 26) return;
      const k = ilC(1.5 - 0.65 * (b.eff(e, 'spd') / my) * (1 + 0.2 * m.kn), 0.2, 1); let n = (rg + buf) * k + (e.st.some(ilSlow) ? 2 : 0);
      if (pulseUp && rg <= 9) n = Math.min(n, IL.pR * 0.6);
      need = Math.max(need, n);
    });
    need *= 1 + 0.25 * ilC(R.danger, 0, 1.5) + (ilWing(u) ? 0.15 : 0);
    return ilC(need, IL.kMin, IL.kMax);
  };
  /* 날개 외형: 같은 도트에 깃털을 덧대고 팔레트를 밝게 */
  const ilWingLook = (base, flying) => {
    const rows = base.rows.map(r => r.split('')), put = (x, y, c) => { if (rows[y] && x >= 0 && x < 32 && rows[y][x] === '.') rows[y][x] = c; };
    [[0, 3, 'V'], [1, 2, 'w'], [1, 3, 'W'], [2, 1, 'F'], [2, 2, 'W'], [3, 1, 'w'], [3, 2, 'V'], [4, 0, 'F'], [4, 1, 'W'], [5, 2, 'V'], [1, 4, 'V'], [2, 4, 'w'], [0, 5, 'F'], [0, 6, 'w'], [0, 7, 'V'], [0, 12, 'F'], [1, 14, 'V'], [2, 16, 'w'], [3, 17, 'V'], [3, 19, 'W'], [2, 21, 'V']]
      .forEach(([x, y, c]) => { put(x, y, c); put(31 - x, y, c); });
    return { ...base, rows: rows.map(r => r.join('')), pal: { ...base.pal, V: '#fff0a0', W: '#fff8d0', w: '#ffffff', F: '#ffffff', Y: '#ffe066', y: '#fffbe6' }, float: flying ? { amp: 1, ms: 170, sw: 12 } : null, drop: flying ? 0 : 3 };
  };

  FD.illma = {
    id: 'illma', name: '일마', role: 'mage', color: '#fde68a', title: '광자 포격의 천계 공성대장',
    concept: '\"하늘이 열리면, 땅은 숨을 곳이 없다.\"',
    stats: { hp: 640, mp: 360, aspd: 0.8, spd: 8.2, atk: 24, ap: 78, def: 9, res: 12, ten: 0, pen: 0.08, ls: 0, range: 20 },
    basic: { type: 'magic', atk: 0.2, ap: 0.6, proj: 'bolt' }, ai: { backline: true, kite: IL.kite0, threat: 1.0, style: { ult: 'open' } },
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
    passive: { name: '부유', desc: '처음에는 공중에 떠 있어 둔화에 면역입니다. 둔화에 걸리면 그 둔화를 막고 지상으로 내려오며 쿨타임이 돕니다. 쿨타임 동안은 둔화에 걸리고, 끝나면 다시 떠오릅니다. 또한 스킬이 적중하면 광휘가 차오르고(구체가 커지고 밝아짐) 광휘는 전투 여부와 상관없이 계속 줄어듭니다(가득 차면 두 번 발동을 쓸 수 있게 4초간만 유지). 광휘가 높을수록 스킬 피해가 늘고, 가득 차면 다음 기본 스킬(광창·빛의 방호진)이 두 번 발동합니다. 카이팅 거리와 스킬 선택은 적의 사거리·속도·위험도·아군 상황으로 매 순간 다시 계산하며, 선수의 조준·판단·위치선정·반응·클러치 능력치가 그 정확도를 정합니다.',
      skillMul(b, u) { return 1 + IL.dmgUp * ilRad(u) / 100; },
      tick(b, u) {
        const m = u.mem, S = b.sec(1); if (m.fl === undefined) { m.fl = true; m.rad = 0; }
        if (m.fl && u.st.some(ilSlow)) { u.st = u.st.filter(s => !ilSlow(s)); m.fl = false; m.flAt = b.t + b.sec(IL.flCd); ring(b, u.x, u.y, 6, '#fef9c3'); }
        else if (!m.fl && b.t >= m.flAt) { m.fl = true; ring(b, u.x, u.y, 6, '#fef9c3'); ring(b, u.x, u.y - 5, 4, '#ffffff'); }
        const wing = ilWing(u);
        if (m.dbl) { if (b.t > m.dblEnd) { m.dbl = false; m.rad = Math.min(100, (m.dblGain || 0) * IL.dblKeep); m.dblGain = 0; } }
        else {
          if (m.rad >= 99.9) { if (!m.wf) { m.wf = true; m.fullUntil = b.t + b.sec(IL.fullHold); } } else m.wf = false;          // 가득 차면 두 번 발동을 쓸 시간만 잠깐 유지
          if (m.rad > 0 && !(m.wf && b.t < m.fullUntil)) m.rad = Math.max(0, m.rad - IL.rDecay / S);                        // 자연 감소: 전투 여부와 무관
        }
        const rad = m.rad, full = ilFull(u) || !!m.dbl;
        const fm = wing ? (m.fl ? 'wing' : 'wingGround') : (m.fl ? 'fly' : 'ground'); if (u.form !== fm) u.form = fm;           // 외형: 부유/지상 × 평상/광익
        const left = m.fl ? 0 : Math.max(0, (m.flAt - b.t) / b.sec(IL.flCd));
        u.gauge = { label: (wing ? '광익 · ' : '') + '광휘 ' + Math.round(rad) + (m.fl ? ' · 부유' : ' · 지상 ' + Math.ceil(left * IL.flCd) + 's'), val: rad, max: 100, color: full ? '#ffffff' : wing ? '#fde68a' : m.fl ? '#fef08a' : '#94a3b8' };
        u.glow = (m.orb || 0) > b.t || full ? '#ffffff' : wing ? '#fff3b0' : rad >= 55 ? '#fff7a8' : (m.fl ? '#fef9c3' : null);
        if (b.t % 10 === 0) {                                                                                         // 0.5초마다 구체 연출: 광휘가 찰수록 커지고 밝아짐
          ring(b, u.x, u.y - 5, 1.6 + rad / 100 * 3.4 + (full ? 1.6 : 0), rad >= 70 || full ? '#ffffff' : '#fff7a8');
          if (full) ilFlare(b, u.x, u.y - 5, '#ffffff', 5);
          if (wing) ilWingFx(b, u, false);
          if (m.fl && b.t % S === 0) ring(b, u.x, u.y + 3, 2.5, '#bfdbfe');
        }
        if (b.t % 4 === 0) u.role.kite = ilKite(b, u);                                                                // 카이팅 거리를 상황에 맞게 갱신
      } },
    skills: [
      { id: 'il_s1', tags: [], name: '광창', cost: IL.sCost, cd: IL.sCd, range: IL.sR, sfx: 'nuke', use: { burst: true },
        desc: '전방으로 빛의 창 광선을 날려 일직선의 모든 적에게 피해를 줍니다(쿨타임 짧음). 적중하면 광휘가 크게 차오르고, 광휘가 가득 차 있으면 두 번 발동합니다. 겨누는 선은 적 각각을 향한 선과 두 적 사이를 가르는 선을 모두 점수 매겨(적의 가치·꿰뚫는 수·마무리 가능·광휘 충전) 고르며, 방호진이 더 값질 때는 가득 찬 광휘의 연발을 양보합니다.',
        plan: (b, u) => { const E = ilEv(b, u); if (!E.sp || !E.sp.ok || ilYield(b, u, 'sp')) return null; return E.sp; },
        cast(b, u, pl) {
          ilOrb(b, u, 1);
          ilTwice(b, u, k => { const ev = k === 1 ? pl : (ilEvSpear(b, u, true) || pl); ilFire(b, u, ev.ang); });          // 두 번째 발은 그 순간 다시 겨눔
        } },
      { id: 'il_s2', tags: ['control', 'peel', 'escape'], name: '빛의 방호진', cost: IL.pCost, cd: IL.pCd, range: IL.pR, sfx: 'shield',
        desc: '자신 주변으로 빛의 파동을 내보내 범위 안 적에게 피해와 엄청난 둔화를 주고, 자신과 범위 안 아군에게 보호막을 줍니다. 적에게 적중하면 광휘가 차오르고, 광휘가 가득 차 있으면 두 번 발동합니다(보호막·둔화도 두 번). 아군이 위험하거나 적이 붙거나 곧 터질 위협이 읽힐 때 펼치며, 근접 적을 범위 안까지 끌어들인 뒤 둔화시켜 거리를 벌립니다.',
        plan: (b, u) => { const E = ilEv(b, u); if (!E.pu || !E.pu.ok || ilYield(b, u, 'pu')) return null; return E.pu; },
        cast(b, u) {
          ilOrb(b, u, 2);
          ilTwice(b, u, k => {
            const R = IL.pR; [0.35, 0.65, 1].forEach((f, i) => b.later(i * 0.08, bb => ring(bb, u.x, u.y, R * f, i === 2 ? '#fde68a' : '#ffffff')));       // 퍼져 나가는 빛의 파동
            ilFlare(b, u.x, u.y - 2, '#fff7a8', 10, true); let n = 0;
            b.inCircle(b.foes(u), u.x, u.y, R).forEach(e => { hit(b, u, e, 'magic', b.raw(u, IL.pBase, 0, IL.pAp), '빛의 방호진', { splash: true }); if (!e.struct) { n++; if (e.alive) b.cc(u, e, 'slow', IL.pSlowT, { amt: IL.pSlow }); } });
            b.inCircle(b.friends(u), u.x, u.y, R).forEach(a => { b.shield(u, a, b.raw(u, IL.pSh, 0, IL.pShAp), IL.pShT, k === 1 ? '빛의 방호' : '빛의 방호·재'); ring(b, a.x, a.y, 2.5, '#fef9c3'); });
            if (n) ilGain(b, u, IL.pGain + Math.min(IL.pGainMax, n * IL.pGainFoe));
          });
        } }
    ],
    ult: { id: 'il_ult', name: '광익개방', tags: ['heal', 'amp'], cd: IL.wCd, range: IL.wR, sfx: 'buff', use: { burst: true },
      desc: '빛의 날개를 완전히 각성시킵니다(날개가 커지고 더 밝게 빛남). 지속시간 동안 이동 속도가 오르고 자신과 주변 아군의 체력을 계속 회복시키며, 광휘가 차오르는 정도가 비약적으로 늘어납니다. 아군이 다쳤거나, 맞출 적이 많아 광휘를 빨리 채울 수 있거나, 빠른 적에게 쫓길 때 가치가 커집니다.',
      plan: (b, u) => { const E = ilEvWings(b, u); return E && E.ok ? { t: E.t, s: E.s } : null; },
      cast(b, u) {
        ilOrb(b, u, 4); ring(b, u.x, u.y - 5, 12, '#ffffff'); ring(b, u.x, u.y, IL.wR, '#fde68a'); ilFlare(b, u.x, u.y - 5, '#ffffff', 16, true); ilWingFx(b, u, true);
        b.buff(u, 'il_wings', IL.wDur, { name: '광익개방', mul: { spd: IL.wSpd } });
        ilGain(b, u, IL.wKick);
        const n = Math.floor(IL.wDur / IL.wTick);
        for (let i = 1; i <= n; i++) b.later(i * IL.wTick, bb => {
          if (!u.alive || bb.gone(u) || !ilWing(u)) return;
          bb.inCircle(bb.friends(u), u.x, u.y, IL.wR).forEach(a => { if (bb.heal(u, a, bb.raw(u, IL.wHeal, 0, IL.wHealAp), '광익개방') > 0 && i % 2 === 0) ring(bb, a.x, a.y, 2, '#fef9c3'); });
          if (i % 2 === 0) { ilWingFx(bb, u, true); ring(bb, u.x, u.y - 5, 8 + ilRad(u) / 100 * 4, '#fff3b0'); }
        });
      } }
  };
  FD.illma.look.float = { amp: 1, ms: 240, sw: 10 };                                                                                    // 부유 외형: 몸이 위아래로 둥실거리고 발밑 그림자는 고정
  FD.illma.looks = { ground: { ...FD.illma.look, float: null, drop: 3 }, wing: ilWingLook(FD.illma.look, true), wingGround: ilWingLook(FD.illma.look, false) };   // 지상 외형 · 광익(날개 확장·밝아짐)

  const NEW = ['crush', 'viser', 'darkknight', 'shadow', 'redhood', 'reaper', 'press', 'jade', 'dark', 'biomachine', 'frost', 'shining', 'steamman', 'itrain', 'grainger', 'angel', 'oba', 'stardust', 'renegade', 'carcer', 'peg', 'breaker', 'astra', 'leon', 'arcaina', 'rumi', 'veir', 'yuna', 'perihelion', 'ordo','nihir', 'maraknae', 'brak', 'illma'];
  NEW.forEach(id => { CONFIG.fighterOrder.push(id); const f = FD[id], R = CONFIG.roles[f.role]; f.icon = R.icon; f.roleName = R.name; });
  Object.values(FD).forEach(f => { if (f.stats.crit === undefined) f.stats.crit = 0; if (f.stats.critDmg === undefined) f.stats.critDmg = 1.5; });     // 도감 표시용 기본값
})();


/* ================================================================== */
/* ▼▼ element-fx */
/* ================================================================== */
/* element-fx.js — 계열(원소) 연출 시스템 (그래픽 전용)
   같은 계열(불·얼음·번개…)의 파이터가 공격을 적중시키면 그 계열의 색·모양으로 타격 이펙트가 나옵니다.
   · 전투에는 전혀 영향을 주지 않습니다 (상태이상·스택·지속피해·둔화·기절·피해 증감·반응·보호막 없음). 색과 모양만 냅니다.
   · 파이터 파일은 건드리지 않고, 아래 MAP 에 적은 계열대로 로드할 때 패시브(onDealt)를 감쌉니다. (MAP 의 변형·비중은 이펙트 빈도에만 쓰입니다)
   · 연출은 battle.js 의 elfx 이벤트를 씁니다.
   로드 순서: roster-* 파일들 뒤 (battle.js 앞뒤 무관) · 연출 빈도는 맨 위 TUNE 만 고치면 됩니다.                                  */
const ElementFx = (() => {
  const TUNE = {
    basicEvery: 2, subEvery: 3,                        // 기본 공격 몇 번에 이펙트 1번 · 보조 계열은 몇 번에 1번 (스킬/궁극기는 매번)
    burstEvery: 4                                      // 같은 계열 이펙트가 몇 번 나올 때마다 큰 이펙트 1번 (궁극기는 항상 큰 이펙트)
  };

  /* ---------- 계열 표시 정보 (색 · 이름) ---------- */
  const INFO = {
    fire: { name: '불', color: '#fb923c' }, ice: { name: '얼음', color: '#7dd3fc' }, storm: { name: '번개', color: '#fde047' },
    water: { name: '물', color: '#38bdf8' }, wind: { name: '바람', color: '#6ee7b7' }, earth: { name: '대지', color: '#d6a35c' },
    toxic: { name: '독', color: '#84cc16' }, dark: { name: '어둠', color: '#a78bfa' }, light: { name: '빛', color: '#fef08a' },
    cosmic: { name: '우주', color: '#818cf8' }, cyber: { name: '기계', color: '#22d3ee' }, blood: { name: '혈', color: '#f43f5e' },
    martial: { name: '무예', color: '#f59e0b' }
  };

  /* ---------- 파이터 → [계열, 변형, 비중] (비중 1 = 주 계열, 0.5 = 보조 계열) ---------- */
  const MAP = {
    // 불
    salamander: [['fire', 'brand']], rusellaster: [['fire', 'curse'], ['dark', 'soul', 0.5]], rumi: [['fire', 'spirit']],
    // 얼음
    kain: [['ice', 'shatter']], frost: [['ice', 'field']], brak: [['ice', 'bite']],
    // 번개
    thunderbolt: [['storm', 'single']], plasma: [['storm', 'chain']], alcaba: [['storm', 'line'], ['cyber', 'psi', 0.5]], peg: [['storm', 'support']],
    // 물 · 바람
    ananta: [['water', 'tide']], wind: [['wind', 'gale']],
    // 대지
    gaia: [['earth', 'tremor']], kum: [['earth', 'statue']], giant: [['earth', 'armor']], dt: [['earth', 'golem'], ['cosmic', 'rift', 0.5]],
    // 독 · 방사능
    sarcoza: [['toxic', 'venom']], necro: [['toxic', 'radiation']], maraknae: [['toxic', 'spore'], ['dark', 'night', 0.5]],
    // 어둠
    crow: [['dark', 'night']], shadow: [['dark', 'night']], darkknight: [['dark', 'night']], reaper: [['dark', 'soul']], dark: [['dark', 'shroud']],
    grainger: [['dark', 'shroud']], harvest: [['dark', 'soul']], deathkaiser: [['dark', 'soul'], ['blood', 'saw', 0.5]], renegade: [['dark', 'soul'], ['light', 'judge', 0.5]],
    // 빛
    press: [['light', 'beam']], shining: [['light', 'halo']], illma: [['light', 'barrage']], perihelion: [['light', 'halo']], ordo: [['light', 'purge']],
    angel: [['light', 'halo']], warrior: [['martial', 'plain'], ['light', 'judge', 0.5]],
    // 우주
    alien: [['cosmic', 'evolve']], hyer: [['cosmic', 'rift']], itrain: [['cosmic', 'rift']], veir: [['cosmic', 'void']], astra: [['cosmic', 'fleet']],
    stardust: [['cosmic', 'anti'], ['dark', 'night', 0.5]], nihir: [['cosmic', 'void'], ['dark', 'night', 0.5]], carcer: [['cosmic', 'prison'], ['blood', 'saw', 0.5]],
    // 기계
    aria: [['cyber', 'overheat']], magnum: [['cyber', 'overheat'], ['fire', 'spirit', 0.5]], jade: [['cyber', 'aim']], biomachine: [['cyber', 'overheat'], ['fire', 'spirit', 0.5]],
    etech: [['cyber', 'overheat']], steamman: [['cyber', 'overheat'], ['fire', 'spirit', 0.5]], rescue: [['cyber', 'support'], ['light', 'halo', 0.5]],
    zombie: [['cyber', 'psi'], ['toxic', 'venom', 0.5]], aozu: [['cyber', 'chaos']], yuna: [['cyber', 'psi']],
    // 혈
    crush: [['blood', 'saw'], ['dark', 'night', 0.5]], breaker: [['blood', 'saw']], viser: [['blood', 'thorn']], redhood: [['blood', 'thorn']],
    arcaina: [['blood', 'hunt']], minotaur: [['blood', 'beast']],
    // 무예
    swordsaint: [['martial', 'blade'], ['dark', 'soul', 0.5]], fabman: [['martial', 'fist']], oba: [['martial', 'fist']], dash: [['martial', 'guard']], leon: [['martial', 'guard']]
  };

  /* ---------- 계열 → 연출 종류 (battle.js 의 elfx 렌더러 이름) ---------- */
  const KIND = {
    fire: 'ember', ice: 'frost', storm: 'spark', water: 'drip', wind: 'gust', earth: 'rock', toxic: 'spore',
    dark: 'void', light: 'flare', cosmic: 'warp', cyber: 'glitch', blood: 'gash', martial: 'impact'
  };
  const fx = (b, kind, x, y, color, n, extra) => b.emit(Object.assign({ type: 'elfx', kind, x, y, color, n: n || 6 }, extra || {}));

  /* 적중 지점에 계열 이펙트 하나 (피해·상태 변화 없음) */
  function play(b, u, t, el, kind, i) {
    const m = u.mem || (u.mem = {}), key = 'elv' + i; m[key] = (m[key] || 0) + 1;
    const big = kind === 'ult' || m[key] % TUNE.burstEvery === 0, extra = big ? { big: 1 } : {};
    if (el === 'wind' && kind !== 'basic') { extra.x2 = u.x; extra.y2 = u.y; }          // 바람결은 시전자 쪽에서 휘어져 들어옴
    fx(b, KIND[el], t.x, t.y, INFO[el].color, big ? 14 : 5, extra);
  }

  /* ---------- 설치: 파이터의 onDealt 를 감싼다 (연출만 추가) ---------- */
  let warned = false;
  const safe = (fn, ...a) => { try { fn(...a); } catch (e) { if (!warned) { warned = true; console.error('[element-fx]', e); } } };
  function install() {
    for (const id in MAP) {
      const f = CONFIG.fighters[id]; if (!f) { console.warn('[element-fx] 없는 파이터:', id); continue; }
      const p = f.passive || (f.passive = {}), orig = p.onDealt, specs = MAP[id];
      f.elements = specs.map(s => s[0]);
      p.onDealt = (b, u, t, res, o) => {
        if (orig) orig(b, u, t, res, o);
        if (o && (o.dot || o.noPassive) || !res || res.dealt <= 0 || t.struct || !t.alive) return;
        const via = o && o.via, kind = o && o.basic ? 'basic' : (via && f.ult && via === f.ult.name ? 'ult' : 'skill');
        const m = u.mem || (u.mem = {});
        specs.forEach(([el, fl, w], i) => {
          w = w || 1; let show = true;
          if (kind === 'basic') { const key = 'elc' + i; m[key] = (m[key] || 0) + 1; show = m[key] % (w < 1 ? TUNE.subEvery : TUNE.basicEvery) === 0; }
          if (show && KIND[el]) safe(play, b, u, t, el, kind, i);
        });
      };
    }
  }
  install();
  return { TUNE, MAP, INFO };
})();


/* ================================================================== */
/* ▼▼ sprites */
/* ================================================================== */
/* sprites.js — 파이터별 도트 스프라이트 생성 (look 의 색/오버레이를 기본 체형 위에 합성)
   look: { hair, skin, body, acc, hairStyle, feat, weapon }  — 오버레이 문자열은 "x,y,색코드;..." 형식
   look.rows(+pal) 가 있으면 인간 체형 대신 그 도트 그리드(16열)를 그대로 사용합니다.
   색코드: H머리 S피부 B옷 A포인트 L다리 W금속 X강철 K검정 Y금색 P분홍 E눈 R빨강
   파이터에 looks:{폼이름:{...}} 가 있으면 폼이 바뀔 때 해당 외형을 사용합니다 (슈퍼 에일리언, 공중 모드 등).
   부유(공중에 뜬 연출): look.float = { amp, ms, sw } — 몸이 위아래로 둥실거리고(amp 칸, ms 밀리초마다 한 단계), 발밑에 고정된 그림자(폭 sw)가 남습니다.
   look.drop = n 이면 몸을 n 칸 아래로 내려 그립니다(땅에 내려온 모습). 둘 다 rows 도트 그리드 외형에서만 동작합니다. */

const Sprites = (() => {
  const W = 16, H = 20, OX = 2, OY = 4;
  const BASE = [
    '....HHHH....',
    '...HHHHHH...',
    '...HSSSSH...',
    '...SESSES...',
    '...SSSSSS...',
    '....SSSS....',
    '..BBBBBBBB..',
    '.SBBAAAABBS.',
    '.SBBBBBBBBS.',
    '..BBBBBBBB..',
    '..BBB..BBB..',
    '..LL....LL..',
    '..LL....LL..',
    '.LLL....LLL.'
  ];
  const PAL = { W: '#dfe9f5', X: '#8a9bb2', K: '#151a2b', Y: '#ffd166', P: '#ff7aa8', E: '#101428', R: '#ef4444' };
  const OUT = '#0b0f1f';
  const cache = new Map(), urls = new Map(), flashes = new Map();

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const parse = s => (s || '').split(';').filter(Boolean).map(t => { const [x, y, c] = t.split(','); return { x: +x, y: +y, c: c.trim() }; });
  const lookOf = (ch, form) => (form && ch.looks && ch.looks[form]) || ch.look;
  const FLOAT_SEQ = [0, 1, 2, 1];                                                   // 둥실거림 한 주기(단계별 내려가는 칸 수 비율)
  const frame = (ch, form) => { const L = lookOf(ch, form); return L.float ? Math.floor(performance.now() / (L.float.ms || 240)) % FLOAT_SEQ.length : 0; };
  const key = (ch, form, fr) => ch.id + ':' + ((form && ch.looks && ch.looks[form]) ? form : '') + (fr ? ':' + fr : '');

  function build(ch, form, fr) {
    const L = lookOf(ch, form);
    const grid = !!L.rows, map = grid ? L.pal : { H: L.hair, S: L.skin, B: L.body, A: L.acc, L: shade(L.body, -0.4) };
    const color = c => map[c] || PAL[c];
    const s = (grid && L.res) || 1, GW = W * s, GH = H * s;
    const g = Array.from({ length: GH }, () => Array(GW).fill(null));
    const put = (x, y, c) => { const gx = x + OX, gy = y + OY; if (gx >= 0 && gx < GW && gy >= 0 && gy < GH && color(c)) g[gy][gx] = color(c); };
    if (grid) {                                   // 파이터 전용 도트 그리드(16열, look.res=2 면 32열): 맨 아랫줄이 발 위치에 오도록 배치
      const oy = (H - 2) * s - L.rows.length + (L.float ? FLOAT_SEQ[fr || 0] * (L.float.amp || 1) : 0) + (L.drop || 0);
      L.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.' && color(c) && g[y + oy] && x < GW) g[y + oy][x] = color(c); }));
      parse(L.weapon).forEach(p => put(p.x, p.y, p.c));
    } else {
      BASE.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') put(x, y, c); }));
      [L.hairStyle, L.feat, L.weapon].forEach(str => parse(str).forEach(p => put(p.x, p.y, p.c)));
    }
    const out = g.map(r => r.slice());
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (g[y][x]) continue;
      if ((y > 0 && g[y - 1][x]) || (y < GH - 1 && g[y + 1][x]) || (x > 0 && g[y][x - 1]) || (x < GW - 1 && g[y][x + 1])) out[y][x] = OUT;
    }
    if (grid && L.float) {                         // 발밑 고정 그림자: 몸이 떠 있어도 제자리에 남음
      const sw = L.float.sw || 10, mid = GW >> 1, sy = GH - 2, c1 = color('z') || '#4f5f8c', c2 = color('Z') || '#3a4670';
      for (let x = mid - (sw >> 1); x < mid + (sw >> 1); x++) out[sy][x] = (x >= mid - (sw >> 2) && x < mid + (sw >> 2)) ? c2 : c1;
    }
    const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
    const cx = cv.getContext('2d');
    out.forEach((row, y) => row.forEach((c, x) => { if (c) { cx.fillStyle = c; cx.fillRect(x, y, 1, 1); } }));
    return cv;
  }
  const canvas = (ch, form) => { const fr = frame(ch, form), k = key(ch, form, fr); if (!cache.has(k)) cache.set(k, build(ch, form, fr)); return cache.get(k); };
  function flash(ch, form) {
    const k = key(ch, form, frame(ch, form));
    if (!flashes.has(k)) {
      const src = canvas(ch, form), cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
      const cx = cv.getContext('2d'); cx.drawImage(src, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, src.width, src.height);
      flashes.set(k, cv);
    }
    return flashes.get(k);
  }
  function url(ch, form) {
    const k = key(ch, form);
    if (!urls.has(k)) {
      const cv = document.createElement('canvas'); cv.width = W * 6; cv.height = H * 6;
      const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(cache.get(k) || (cache.set(k, build(ch, form, 0)), cache.get(k)), 0, 0, cv.width, cv.height);
      urls.set(k, cv.toDataURL());
    }
    return urls.get(k);
  }
  return { W, H, canvas, flash, url };
})();

