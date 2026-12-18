/* ================================================================== */
/* config.js — 수치·밸런스 설정 (공용 함수 + 전투/구단/리그/전술 설정)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. util
    2. map-config
    3. game-config
    4. tactics-config
    5. report-scout-config
    6. battle-ai-config
    7. league-news-config
    8. brain-config
    9. club-economy-config
   10. ui-config
   11. skill-use-config
   12. tournament-intro-config
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ util */
/* ================================================================== */
/* util.js — 여러 파일에서 같은 모양으로 쓰던 작은 도우미 함수 모음 (가장 먼저 로드).
   사용: 파일 위쪽에서 `const { clamp, pick } = Util;` 처럼 필요한 것만 꺼내 씁니다.
   난수(rnd)·합계(sum)·평균(avg)·포맷(fmt)은 파일마다 뜻이 달라서 여기에 넣지 않았습니다. */

const Util = Object.freeze({
  /* 값을 [a, b] 범위 안으로 제한 */
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),

  /* 배열에서 무작위로 하나 */
  pick: a => a[Math.floor(Math.random() * a.length)],

  /* 배열을 제자리에서 섞고(Fisher–Yates) 그대로 돌려줌 */
  shuffle: a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },

  /* 선형 보간 */
  lerp: (a, b, t) => a + (b - a) * t,

  /* 두 점(x, y) 사이 거리 */
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),

  /* 점 (px, py) 에서 선분 (x1,y1)-(x2,y2) 까지의 최단 거리. 선분 길이가 0 이면 점-점 거리 */
  segDist: (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + dx * k), py - (y1 + dy * k));
  }
});


/* ================================================================== */
/* ▼▼ map-config */
/* ================================================================== */
/* 맵 상수(코어 · 구역). CONFIG 보다 먼저 로드됩니다 */

const MAP_CORE = {
  small: { value: 1, slots: 1 },
  carryCap: 6, slowPer: 0.03, slowMax: 0.18,
  pickR: 6, grabR: 14, lockSec: 1.0, senseR: 45,   /* pickR 줍는 거리 · grabR 다른 일 중에도 코어를 주우러 틀어 가는 거리 · senseR 코어 발견 거리 */
  mode: 'mob',                               /* 'mob' = 코어는 자연 생성되지 않고, 맵의 몬스터(camps)를 잡아야만 떨어집니다 (예전 방식은 'wave') */
  startSmall: 0, startRing: [22, 48],        /* mode 'wave' 일 때만 사용 */
  wave: { every: 8, count: 0, max: 14, finalSec: 30, finalEveryMul: 0.5 },      /* mode 'wave' 일 때만 사용 */
  deposit: { r: 12, channelSec: 1.2, perCoreSec: 0.3, comboAt: 4, comboBonus: 1, hitKeep: 0.2 },
  goal: {      /* 팀별 제출 지점 3곳 (위·중앙·아래) — 상대 팀이 코어를 내는 곳 */
    hp: 8, hpDeep: 11,           /* 상대가 이만큼(점수 기준) 제출하면 파괴 — 위·아래 / 중앙(깊은 곳) */
    deepMul: 1.25,               /* 중앙(깊은 곳) 제출 지점에 제출할 때 점수 배율 */
    heal: 0.03,                  /* 내 제출 지점 안에서 우리 팀이 초당 회복하는 최대 체력 비율 */
    laneW: 9, laneSlow: 0.28,    /* 본진→제출 지점 길 폭(중심선에서 이 거리 안) · 그 안의 적 이동속도 감소(강인함이 줄여 줌) */
    gate: 1,                     /* 중앙(메인) 지점이 열리려면 먼저 파괴돼야 하는 위·아래 지점 수 (그 전에는 봉인되어 제출 불가) */
    lastSafe: true               /* 마지막 남은 제출 지점은 파괴되지 않음 (제출할 곳이 없어지는 것 방지) */
  },
  boss: {
    first: 8, late: 12, scatterR: 46, scatterMin: 12, minGap: 13, lockSec: 1.5,
    buff: { sec: 40, atk: 0.25, ap: 0.25, spd: 0.15, taken: -0.15, healPct: 0.3, noCarrySlow: true },
    valueFirst: 4.0, valueLate: 5.5
  },
  spawnClear: { base: 20, pit: 30, deposit: 20, obs: 3 },
  scatterR: 6, mvpPerPoint: 500,
  sudden: { n: 2, dx: 30, dy: 22 },
  timing: {
    normal: { base: 3, step: 0.34 },
    early: { base: 2, step: -0.34 },
    full: { base: 6, step: 0, low: 3, lowStep: 0.34 }
  },
  caution: { outMul: 0.65, holdHome: 34 },   /* outMul: 수적 열세 시 교전 허용 배율(클수록 덜 도망) · holdHome: 본진 제출 지점에서 이 거리 안이면 더 도망치지 않고 싸움(0=끔) */
  danger: { foeR: 26, reachR: 48, reachW: 0.5, mateR: 26, safe: 1.0, cap: 3, pen: 1.1, veto: 2.2, vetoPen: 4, carryMul: 0.25, brave: 0.85, careful: 1.15, soloLim: 1.5 },
  ai: {
    coreMul: 1.2, distDiv: 100, cap: 2,
    needUrg: 1.2, needCore: 0.3, leadDep: 0.5, urgentSec: 25, urgentMul: 3, trailSec: 60, trailMul: 2, collectDep: 1.5, fighterDep: 1.6, depMul: 0.4, depFull: 6, depReady: 1.6, depWait: 0.3, depThreatR: 25, depThreatMul: 0.5, depThreatCost: 1.2, safeR: 45, greed: 0.7,
    guardMul: 1.2, guardOff: 14, ambushFar: 40, ambushStep: 3.5, ambushV: 0.5,
    carryPrey: 0.5, huntV: 0.25, crowdSplit: 0.8, crowdMul: 0.35,
    join: 0.7, joinMin: 14, joinRef: 70, hold: 6, holdBonus: 0.5, assassinHunt: 0.3, backPrey: 0.8,
    scoutV: 1.1, bossCarryPen: 0.6,   /* scoutV 코어를 못 찾을 때 구역 순회 가치 · bossCarryPen 코어 든 선수의 보스 개입 감점(코어 가치당) */
    searchMax: 6000,                  /* 목표 조합 탐색 예산 — 인원이 많을수록 선수당 후보 목표 수가 자동으로 줄어듭니다 (3대3 은 전부 · 5대5 는 5개) */
    goal: { brk: 0.8, heal: 0.6, lane: 0.5, laneFocus: 0.45, laneOff: 0.25, laneBoth: 0.2 },      /* 제출 지점 판단: 파괴 직전 지점 가중 · 다친 선수가 내 제출 지점으로 회복하러 갈 때 가중 · 적 길(둔화) 통과 비용 가중 */
    camp: {                           /* 몬스터 사냥 판단 (전부 상황 계산의 가중치 — 값이 아니라 '얼마나 반영하나') */
      easeLo: 0.25, easeHi: 1.3,      /* 수월함(내 전력 ÷ 몬스터 전력) 반영 범위 */
      powMul: 1.6, selfMul: 0.2,      /* 몬스터를 실제보다 얼마나 세게 보나 · 내 전력이 수월함을 얼마나 올려 주나 */
      misjudge: 0.35,                 /* 판단력이 낮을수록 몬스터 전력을 최대 이 비율만큼 잘못 짐작 (몬스터마다 한 번 정해져 유지) */
      nearBase: 1.3,                  /* 가까움 가치: nearBase − 거리/reach */
      trail: 0.15,                    /* 뒤지고 있을 때 코어를 더 급하게 구하는 정도 (점수차 ÷ needLead 에 비례) */
      capK: 0.9, extra: 2,            /* 한 몬스터에 붙을 인원 = 몬스터 전력 ÷ 팀 평균 전력 × capK · 후보 몬스터 = 인원 + extra */
      soloW: 0.5, solo: 2,            /* 혼자 잡을 수 있는 정도가 개인 점수에 반영되는 비율 · 혼자 잡는다고 보는 전력 배율 */
      hurt: 0.8, hurtHp: 0.5,         /* 체력이 hurtHp 아래로 내려갈수록 사냥 의욕 감소 */
      carryPen: 0.35                  /* 코어를 든 선수가 사냥에 나서는 감점(코어 가치당) */
    }
  }
};



/* 2대2 투기장 전용 맵 데이터 — buildDuelMap(지름)
   2대2는 3대3/5대5 점령전 맵과 따로 이 경기장 데이터를 씁니다. (제출 지점은 투기장 룰의 회복·길 둔화 판정에만 쓰이고, 코어·몬스터·보스·장애물은 없습니다) */
function buildDuelMap(D) {
  const C = D / 2, R = C - 2, rad = a => a * Math.PI / 180, Kc = MAP_CORE, G = Kc.goal;
  const P = (a, r) => ({ x: +(C + Math.cos(rad(a)) * r * R).toFixed(1), y: +(C + Math.sin(rad(a)) * r * R).toFixed(1) });
  const goal = (id, name, p, base, deep) => ({ id, name, x: p.x, y: p.y, r: Kc.deposit.r, deposit: true, base, mul: deep ? G.deepMul : 1, hp: deep ? G.hpDeep : G.hp, gate: !!deep });
  const zones = [{ id: 'pit', name: '중앙', x: C, y: C, r: 26, hub: true },
    goal('gW_n', '왼쪽 위', P(225, 0.64), 0), goal('gW_m', '왼쪽 중앙', P(180, 0.74), 0, true), goal('gW_s', '왼쪽 아래', P(135, 0.64), 0),
    goal('gE_n', '오른쪽 위', P(315, 0.64), 1), goal('gE_m', '오른쪽 중앙', P(0, 0.74), 1, true), goal('gE_s', '오른쪽 아래', P(45, 0.64), 1)];
  const spawn = side => ({ pts: [0, 1].map(i => { const p = P(side ? 0 : 180, 0.90); return [+(p.x + (side ? -1 : 1) * (i % 2) * 5).toFixed(1), +(p.y + (i - 0.5) * 7).toFixed(1)]; }) });
  return {
    arena: { w: D, h: D },
    map: {
      killPoints: 0, acePoints: 0, shape: 'circle', core: Kc,
      bonus: { first: 0, cap: 0, shut: 0, shutAt: 3 },
      sudden: { hpRatio: 1, maxTicks: 1500, protect: 3, pressSec: 30, kinds: [] },
      spawns: [spawn(0), spawn(1)], zones, lanes: [], jungles: [], parks: [], obstacles: [], pods: [], camps: [], bosses: [], lairs: [{ x: C, y: C }]
    }
  };
}
const DUEL3 = buildDuelMap(230);

/* ================================================================== */
/* 점령전 맵 생성기 — buildPointMap(가로, 세로) */
function buildPointMap(W, H) {
  const Cx = W / 2, Cy = H / 2, r1 = v => +v.toFixed(1);
  const Q = {
    pt: { r: 26 },
    room: { x0: 8, x1: 40, y0: 58, door: 12, side: [16, 36] },
    plaza: { R: 50, gateW: 26, gateD: 20 },
    rocks: [[44, 50, 56, 50], [76, 50, 96, 50], [76, 50, 76, 70], [100, 12, 100, 30]],
    barriers: [[56, 70, 56, 80], [90, 80, 90, 88], [80, 34, 92, 34], [120, 80, 120, 88]],      // (점령 지점 안쪽 대각선 벽 [135, 81, 143, 73] 제거)
    pillars: [[128, 66], [62, 30], [110, 40]],
    big: [[84, 20]], small: [[50, 66], [100, 58]],
    routes: { N: [[66, 56], [84, 42], [102, 54]], S: null, C: [[56, 88], [82, 88]] }
  };
  const R = Q.room, P = Q.plaza, obstacles = [], seen = new Set();
  const put = (o, key) => { if (seen.has(key)) return; seen.add(key); obstacles.push(o); };
  const sg = (x1, y1, x2, y2, w, z, st) => {
    const o = { t: 'p', x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), w, z, st };
    o.x = r1((x1 + x2) / 2); o.y = r1((y1 + y2) / 2); o.x0 = r1(Math.min(x1, x2) - w / 2); o.x1b = r1(Math.max(x1, x2) + w / 2); o.y0 = r1(Math.min(y1, y2) - w / 2); o.y1b = r1(Math.max(y1, y2) + w / 2);
    put(o, 'p' + [[o.x1, o.y1], [o.x2, o.y2]].map(p => p.join(':')).sort().join('|'));
  };
  const quad = f => [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([mx, my]) => f(v => (mx ? W - v : v), v => (my ? H - v : v)));
  quad((X, Y) => {
    sg(X(R.x0), Y(R.y0), X(R.side[0]), Y(R.y0), 5.5, 22, 'rock'); sg(X(R.side[1]), Y(R.y0), X(R.x1), Y(R.y0), 5.5, 22, 'rock');
    sg(X(R.x1), Y(R.y0), X(R.x1), Y(Cy - R.door), 5.5, 22, 'rock'); sg(X(R.x0), Y(R.y0), X(R.x0), Y(Cy), 5.5, 22, 'rock');
    Q.rocks.forEach(([a, b, c, d]) => sg(X(a), Y(b), X(c), Y(d), 5.5, 22, 'rock'));
    Q.barriers.forEach(([a, b, c, d]) => sg(X(a), Y(b), X(c), Y(d), 3.5, 12, 'barrier'));
    Q.pillars.forEach(([a, b]) => put({ t: 'c', x: r1(X(a)), y: r1(Y(b)), r: 3.6, z: 18 }, 'c' + r1(X(a)) + ',' + r1(Y(b))));
  });
  /* 팔각 광장 벽 (왼쪽 위 1/4: 서쪽 문 기둥 · 북서 대각선 문 · 북쪽 벽) */
  {
    const ang = d => d * Math.PI / 180, V = d => [Cx + P.R * Math.cos(ang(d)), Cy + P.R * Math.sin(ang(d))];
    const v202 = V(202.5), v247 = V(247.5), ap = P.R * Math.cos(ang(22.5));
    const L = Math.hypot(v247[0] - v202[0], v247[1] - v202[1]), ux = (v247[0] - v202[0]) / L, uy = (v247[1] - v202[1]) / L, stub = (L - P.gateD) / 2;
    const draws = [
      [v202[0], v202[1], v202[0], Cy - P.gateW / 2],                                   // 서쪽 큰 문 기둥
      [v202[0], v202[1], v202[0] + ux * stub, v202[1] + uy * stub],                     // 북서 문 아래쪽 벽
      [v247[0] - ux * stub, v247[1] - uy * stub, v247[0], v247[1]],                     // 북서 문 위쪽 벽
      [v247[0], v247[1], Cx, v247[1]]                                                   // 북쪽 벽(절반)
    ];
    quad((X, Y) => draws.forEach(([a, b, c, d]) => sg(X(a), Y(b), X(c), Y(d), 5.5, 22, 'rock')));
  }
  const pods = [], addPod = (a, b, heal, cd, big) => [0, 1].forEach(mx => [0, 1].forEach(my => { const p = { x: r1(mx ? W - a : a), y: r1(my ? H - b : b), heal, cd }; if (big) p.big = true; if (!pods.some(q => q.x === p.x && q.y === p.y)) pods.push(p); }));
  Q.big.forEach(([a, b]) => addPod(a, b, 0.4, 14, true)); Q.small.forEach(([a, b]) => addPod(a, b, 0.22, 9, false));
  const spawn = side => ({ pts: [[r1(side ? W - 26 : 26), Cy - 9], [r1(side ? W - 22 : 22), Cy], [r1(side ? W - 26 : 26), Cy + 9]], by: { 5: [[26, -18], [23, -9], [22, 0], [23, 9], [26, 18]].map(([x, d]) => [r1(side ? W - x : x), Cy + d]) } });
  const safe = [{ x: R.x0, y: R.y0, w: R.x1 - R.x0, h: H - 2 * R.y0 }, { x: W - R.x1, y: R.y0, w: R.x1 - R.x0, h: H - 2 * R.y0 }];
  const flip = pts => pts.map(p => ({ x: r1(W - p[0]), y: p[1] })), pl = pts => pts.map(p => ({ x: p[0], y: p[1] }));
  const mirY = pts => pts.map(p => [p[0], H - p[1]]);
  Q.routes.S = mirY(Q.routes.N);
  const routes = [['N', '위 우회로'], ['S', '아래 우회로'], ['C', '정면']].map(([id, name]) => ({ id, name, wp: [pl(Q.routes[id]), flip(Q.routes[id])] }));
  const lane = pts => ({ w: 8, pts }), L = Q.routes;
  const mx = pts => pts.map(p => [r1(W - p[0]), p[1]]), my = pts => pts.map(p => [p[0], r1(H - p[1])]);
  const LN = [[26, R.y0 - 2], [30, 34], [60, 40], [84, 42], [102, 54], [Cx - 18, Cy - 26]];       // 스폰 옆문 → 북쪽 거리 → 광장 북서문
  const lanes = [{ w: 12, pts: [[40, Cy], [W - 40, Cy]] }, lane(LN), lane(mx(LN)), lane(my(LN)), lane(my(mx(LN))), lane([[66, 52], [66, 76]]), lane(my([[66, 52], [66, 76]])), lane(mx([[66, 52], [66, 76]])), lane(my(mx([[66, 52], [66, 76]])))];
  return {
    arena: { w: W, h: H },
    map: {
      mode: 'point', shape: 'rect', killPoints: 0, acePoints: 0, core: MAP_CORE, dead: [], parks: [], jungles: [], camps: [], bosses: [], lairs: [],
      bonus: { first: 0, cap: 0, shut: 0, shutAt: 3 }, sudden: { hpRatio: 1, maxTicks: 1500, protect: 3, pressSec: 30, kinds: [] },
      spawns: [spawn(0), spawn(1)], safe,
      zones: [{ id: 'point', name: '점령 지점', x: Cx, y: Cy, r: Q.pt.r, point: true }],
      lanes: lanes, obstacles, pods, routes
    }
  };
}
const POINT3 = buildPointMap(300, 176);


/* ================================================================== */
/* ▼▼ game-config */
/* ================================================================== */
/* ============================================================
   config.js — 수치·네이밍 설정. 파이터 본체(스탯/스킬)는 fighters.js 에 있습니다.
   - 스탯 단위: hp/mp 수치, aspd=초당 공격 횟수, spd=초당 이동 거리(유닛),
     atk/ap/def/res 수치, ten/pen/ls = 0~1 비율, range = 사거리(유닛, 근접 ≈ 6)
   - 피해 공식: 피해 = 원피해 × 100 / (100 + 방어(or 저항) × (1 - 관통력))
   ============================================================ */
const CONFIG = {};

CONFIG.game = { title: 'COSMIC LEAGUE', subtitle: '유니버설 파이터즈 서킷', saveKey: 'cosmic_league_save_v6', keepKey: 'cosmic_league_keep', keepOnReset: ['stats'] };
CONFIG.nav = { select: '리그 선택', league: '리그', duel: '2대2 투기장', club: '구단 관리', market: '이적시장', codex: '파이터 도감', tactics: '전술', match: '경기장', data: '데이터 센터', trophy: '트로피', story: '스토리' };
/* ---------- 스탯 (도감 표시용) ---------- */
CONFIG.statOrder = ['hp', 'mp', 'aspd', 'spd', 'atk', 'ap', 'def', 'res', 'ten', 'pen', 'ls', 'range', 'crit', 'critDmg'];
CONFIG.stats = {
  hp:    { name: '체력',       short: '체력',   color: '#4ade80', max: 2000, digits: 0 },
  mp:    { name: '마나',       short: '마나',   color: '#38bdf8', max: 500,  digits: 0 },
  aspd:  { name: '공격속도',   short: '공속',   color: '#f97316', max: 5.0,  digits: 2 },
  spd:   { name: '이동속도',   short: '이속',   color: '#2dd4bf', max: 20,   digits: 1 },
  atk:   { name: '공격력',     short: '공격력', color: '#fb7185', max: 100,   digits: 0 },
  ap:    { name: '주문력',     short: '주문력', color: '#c084fc', max: 100,   digits: 0 },
  def:   { name: '방어력',     short: '방어력', color: '#60a5fa', max: 100,   digits: 0 },
  res:   { name: '저항력',     short: '저항력', color: '#a78bfa', max: 100,   digits: 0 },
  ten:   { name: '강인함',     short: '강인함', color: '#fbbf24', max: 1.0,  digits: 0, pct: true, tip: 'CC 지속시간 단축' },
  pen:   { name: '관통력',     short: '관통력', color: '#f43f5e', max: 1.0,  digits: 0, pct: true, tip: '방어력·저항력 무시' },
  ls:    { name: '생명력흡수', short: '흡수',   color: '#ef4444', max: 5.0,  digits: 0, pct: true, tip: '준 피해의 일부를 회복' },
  range: { name: '사거리',     short: '사거리', color: '#94a3b8', max: 30,   digits: 0 },
  crit:  { name: '치명타 확률', short: '치명타', color: '#facc15', max: 0.5,  digits: 0, pct: true, tip: '기본 공격이 치명타가 될 확률' },
  critDmg: { name: '치명타 피해', short: '치피',  color: '#fb923c', max: 2.5,  digits: 0, pct: true, tip: '치명타 시 피해 배율' }
};
/* ---------- 상태이상 (cc:true 는 강인함으로 지속시간 단축) ---------- */
CONFIG.status = {
  slow:    { name: '둔화', cc: true,  desc: '이동속도 감소' },
  stun:    { name: '기절', cc: true,  desc: '행동불가' },
  root:    { name: '속박', cc: true,  desc: '이동불가' },
  silence: { name: '침묵', cc: true,  desc: '스킬불가' },
  poison:  { name: '중독', cc: false, desc: '마나 회복량 감소' },
  burn:    { name: '화상', cc: false, desc: '치유량 감소' },
  freeze:  { name: '빙결', cc: true,  desc: '둔화 및 피해량 감소' },
  fear:    { name: '공포', cc: true,  desc: '잠시 반대로 도망감' },
  knock:   { name: '넉백', cc: false, desc: '뒤로 밀려남' },
  stagger: { name: '경직', cc: true,  desc: '아주 짧게 이동 및 스킬 불가' },
  bleed:   { name: '출혈', cc: false, desc: '받는 피해 증가' },
  blind:   { name: '실명', cc: true,  desc: '기본 공격이 빗나감' }
};
CONFIG.statusFx = { slow: 0.3, poison: 0.5, burn: 0.5, freezeSlow: 0.35, freezeDmg: 0.8, bleed: 0.08 };
CONFIG.roles = {
  warrior: { name: '전사',   icon: '⚔', color: '#ff7a59' },
  mage:    { name: '마법사', icon: '🔮', color: '#a78bfa' },
  guardian: { name: '수호자', icon: '🛡', color: '#38bdf8' },
  assassin: { name: '암살자', icon: '🗡', color: '#f43f5e' },
  hunter: { name: '사냥꾼', icon: '🎯', color: '#22c55e' }
};
/* ---------- 밴픽 ----------
     order: 토큰 'A:ban' 'B:pick' ... (A = 먼저 선택하는 팀 = 경기 대진의 앞쪽 팀)  지그재그(번갈아) 형식, 벤 1 · 픽 3 (팀당) */
CONFIG.draft = {
  order: ['A:ban', 'B:ban', 'A:pick', 'B:pick', 'A:pick', 'B:pick', 'A:pick', 'B:pick'],
  aiDelayMs: 900,
  advisor: { name: '밴픽 분석관',   /* 사진: img/analyst/AnalystDraft1.png … (config report.photo.draft) · 데이터 센터 '밴픽 메타' 왼쪽에 큰 사진으로 나오고 눌러서 gif 재생 */
    lines: ['최근 경기 기록으로 뽑은 메타입니다. 픽률과 밴률을 같이 보세요.', '밴률이 높은 파이터는 상대가 두려워한다는 신호입니다. 내 조합에 위협인지 확인하세요.', '픽률이 높다고 승률이 높은 건 아닙니다. 승률은 종합 탭에서 같이 확인하세요.', '팀별로 보면 그 팀이 즐겨 쓰는 조합이 보입니다. 다음 상대를 미리 살펴보세요.', '표본이 적은 팀은 기록이 금방 바뀝니다. 경기 수를 감안해서 보세요.'] }
};


/* ================================================================== */
/* ▼▼ tactics-config */
/* ================================================================== */
/* tactics-config.js — CONFIG.tactics (전술 카테고리 · 팀 스타일 · 슬롯 전술 설정) */

/* ---------- 전술 ----------
     개인 지시(categories): 파이터마다 설정. 팀 전략(team): 팀 전체에 적용. 모든 항목은 [선택지, 정도(1~7)] 로 저장됩니다.
     난이도는 파이터 개별 AI(이동·스킬·타게팅)를 바꾸지 않고, AI 팀이 '어떤 전술을 짜는가'만 바꿉니다. */
CONFIG.tactics = {
  maxLevel: 7,
  roles: [],
  pre: { level: 4, team: ['stance', 'zone', 'deposit', 'boss'],
  slot: ['job', 'fight']},
  stances: {
    balanced: { post: 1,    kill: 1,    boss: 1,    pod: 1,    core: 1,    aggro: 0,  d: { engage: 'balanced',   form: 'auto',  zone: 'center', boss: 'smart',   campOwn: 1,   campFoe: 1 } },
    raid:     { post: 0.9,  kill: 1.1,  boss: 0.95, pod: 0.95, core: 0.95, aggro: 2,  d: { engage: 'aggressive', form: 'split', zone: 'press',  boss: 'steal',   campOwn: 0.9, campFoe: 1.5 } },
    collect:  { post: 0.95, kill: 0.92, boss: 0.92, pod: 1.1,  core: 1.15, aggro: -1, d: { engage: 'careful',    form: 'auto',  zone: 'center', boss: 'smart',   campOwn: 1.3, campFoe: 0.6 } },
    brawl:    { post: 0.9,  kill: 1.1,  boss: 1.2,  pod: 1.05, core: 0.93, aggro: 2,  d: { engage: 'balanced',   form: 'group', zone: 'center', boss: 'contest', campOwn: 1,   campFoe: 1 } },
    defend:   { post: 1.2,  kill: 0.92, boss: 0.85, pod: 1.1,  core: 1,    aggro: -2, d: { engage: 'careful',    form: 'auto',  zone: 'home',   boss: 'yield',   campOwn: 1.1, campFoe: 0.4 } },
    slay:     { post: 0.9,  kill: 1.2,  boss: 0.95, pod: 0.95, core: 0.92, aggro: 4 },
    boss:     { post: 0.92, kill: 0.93, boss: 1.2,  pod: 1.12, core: 0.93, aggro: 0 }
  },
  axes: {
    engage: {
      avoid:      { kill: 0.9,  aggro: -3, risk: 1.2 },
      careful:    { kill: 0.95, aggro: -1, risk: 1.1 },
      balanced:   {},
      aggressive: { kill: 1.08, aggro: 3,  risk: 0.92 },
      allout:     { kill: 1.15, aggro: 6,  risk: 0.85 }
    },
    zone: {
      home:   { post: 1.25, ambush: 0 },
      center: {},
      press:  { post: 0.9,  ambush: 1, lane: 'both' },
      top:    { post: 0.95, ambush: 0.5, lane: 'n' },
      bottom: { post: 0.95, ambush: 0.5, lane: 's' }
    },
    formation: {
      split: { bond: -0.25, ccap: 2, crowd: 0.8 },
      auto:  {},
      duo:   { duo: 1 },
      group: { bond: 0.25,  ccap: 3, crowd: 0.1 }
    },
    deposit: { early: {}, normal: {}, full: {} },
    boss: {
      yield:   { boss: 0.85 },
      smart:   {},
      steal:   { boss: 1 },
      contest: { boss: 1.12 }
    }
  },
  adj: {
    bank:        { kill: 0.9,  post: 1.1,  aggro: -2 },
    group:       { kill: 0.95, aggro: -1 },
    gamble:      { kill: 1.05, aggro: 2 },
    gambleBoss:  { boss: 1.12 },
    gambleCarry: { kill: 1.1 },
    gambleCore:  { core: 1.1 },
    sdGuard:     { post: 1.1,  kill: 0.95, aggro: -1 },
    catchUp:     { core: 1.08, aggro: 1 },
    idle:        { core: 1.05 },
    outnum:      { kill: 0.85, aggro: -2 },
    lowHp:       { kill: 0.9,  aggro: -2 },
    limit:       { kill: [0.75, 1.3], post: [0.75, 1.4], boss: [0.6, 1.4], core: [0.7, 1.4], pod: [0.8, 1.4], aggro: [-6, 10] }
  },
  internal: [
    { id: 'mission', name: '주 활동 성향', neutral: 'free', options: [
      { id: 'free',   name: '자유',     desc: '정해 둔 주 활동 없이 상황에 맞춰 움직입니다.' },
      { id: 'collect', name: '코어 수집', desc: '코어 줍기를 먼저 챙기는 편입니다. 코어를 찾아 멀리까지 나가는 대신 교전 합류는 늦습니다.' },
      { id: 'hunt',   name: '교전·추격', desc: '코어를 많이 든 적, 체력이 낮거나 고립된 적을 먼저 쫓는 편입니다. 교전이 늘어나는 만큼 위험도 커집니다.' },
      { id: 'boss',   name: '보스 대기', desc: '보스가 나오면 먼저 합류하는 편이고, 그 전에는 코어를 주우며 기다립니다.' },
      { id: 'escort', name: '호위',     desc: '코어를 든 아군 곁에서 함께 움직이며 싸웁니다. 혼자 앞서 나가지는 않습니다.' } ] },
    { id: 'act', name: '거리 감각', neutral: 'basic', options: [
      { id: 'basic',   name: '기본', desc: '파이터 고유 사거리·카이팅을 따릅니다.' },
      { id: 'rush',    name: '돌진', desc: '적에게 먼저 붙습니다. 이동속도↑ 방어력↓ (정도에 비례).' },
      { id: 'retreat', name: '카이팅', desc: '거리를 유지하며 싸웁니다. 정도가 높을수록 일찍 뒤로 빠집니다.' } ] },
    { id: 'fight', name: '팀 호흡', neutral: 'none', options: [
      { id: 'none',    name: '단독', desc: '자기 목표를 우선합니다.' },
      { id: 'coop',    name: '집중', desc: '아군이 노리는 적을 함께 때립니다. 집중 공격 시 피해↑.' },
      { id: 'support', name: '지원', desc: '맞는 아군 쪽 적을 우선 끊고, 위급한 아군 쪽으로 붙습니다.' },
      { id: 'solo',    name: '고립 사냥', desc: '타겟을 오래 유지합니다. 주변에 아군이 없을 때 공격력↑.' } ] },
    { id: 'pos', name: '포지션', neutral: 'none', options: [
      { id: 'none',  name: '기본', desc: '파이터 기본 포지션을 따릅니다.' },
      { id: 'front', name: '전방', desc: '아군보다 앞에서 교전을 엽니다. 보스 진입·선제 교전에 유리합니다.' },
      { id: 'cover', name: '후방', desc: '아군 뒤·엄폐물 쪽에서 딜합니다. 암살·누킹에 덜 노출됩니다.' } ] },
    { id: 'entry', name: '교전 방식', neutral: 'none', options: [
      { id: 'none',    name: '기본',     desc: '파이터 기본 진입 방식을 따릅니다.' },
      { id: 'first',   name: '선진입',   desc: '아군보다 먼저 뛰어들어 교전을 엽니다.' },
      { id: 'late',    name: '후진입',   desc: '아군이 교전을 시작할 때까지 기다렸다 합류합니다.' },
      { id: 'support', name: '후방지원', desc: '전열 뒤에서 맞는 아군 쪽 적을 끊으며 지원합니다.' },
      { id: 'flank',   name: '우회',     desc: '측면으로 돌아 적의 옆·뒤를 칩니다.' } ] },
    { id: 'aim', name: '표적 성향', neutral: 'near', options: [
      { id: 'near',   name: '가까운 적', desc: '가장 가까운 적을 기본 목표로 잡습니다.' },
      { id: 'weak',   name: '체력 낮은 적', desc: '체력 비율이 낮은 적을 우선해 처치를 노립니다.' },
      { id: 'back',   name: '후방 딜러', desc: '마법사·원거리 등 뒤쪽 딜러를 우선합니다.' },
      { id: 'carry',  name: '고화력', desc: '공격력·주문력이 높은 적을 우선합니다.' },
      { id: 'capper', name: '보스 딜러', desc: '보스를 치고 있는 적을 우선해 막타 스틸과 견제를 노립니다.' } ] },
    { id: 'ult', name: '궁극기 타이밍', neutral: 'normal', options: [
      { id: 'normal', name: '효율',     desc: '다수 적중·위급 아군 등 효율 좋은 타이밍에 씁니다.' },
      { id: 'burst',  name: '즉시',     desc: '쿨이 오면 바로 씁니다. 정도 3↑ 이면 조건이 더 느슨해집니다.' },
      { id: 'save',   name: '한타·보스', desc: '적이 모였거나 보스 근처, 아군 위급할 때만 씁니다.' },
      { id: 'clutch', name: '위기 아낌', desc: '아군 체력이 위험할 때까지 아끼다 씁니다.' } ] }
  ],
  jobs: {
    farm:   { mission: 'collect' },
    score:  { mission: 'collect', scorer: 1 },
    hunt:   { mission: 'hunt', aim: 'carry' },
    escort: { mission: 'escort', fight: 'support' },
    fight:  { mission: 'free', fight: 'coop' }
  },
  fights: {
    counter: { entry: 'late' },
    normal:  {},
    engage:  { entry: 'first', act: 'rush' }
  },
  power: 0.571,
  slotPresets: [
    { id: 'jungle',  name: '정글 파머',   job: 'farm',   fight: 'normal' },
    { id: 'scorer',  name: '스코어러',    job: 'score',  fight: 'counter' },
    { id: 'assassin', name: '스피드 암살', job: 'hunt',   fight: 'engage' },
    { id: 'front',   name: '앞라인',      job: 'fight',  fight: 'engage' },
    { id: 'support', name: '서포 호위',   job: 'escort', fight: 'counter' },
    { id: 'dealer',  name: '후열 딜',     job: 'fight',  fight: 'counter' }
  ],
  categories: [
    { id: 'job', name: '임무', neutral: 'auto', options: [
      { id: 'auto',   name: '자동',   desc: '정해 둔 임무 없이 상황에 맞춰 움직입니다.' },
      { id: 'farm',   name: '파머',   desc: '몬스터·코어 확보에 집중합니다. 교전 합류는 늦지만 코어 수급이 안정적입니다.' },
      { id: 'score',  name: '운반',   desc: '코어를 모아 제출하는 일을 맡습니다. 제출 기준이 빨라지고 호위가 붙습니다.' },
      { id: 'hunt',   name: '사냥꾼', desc: '코어를 든 적과 화력이 높은 적을 먼저 쫓습니다. 위험도 함께 커집니다.' },
      { id: 'escort', name: '호위',   desc: '코어를 든 아군 곁에서 함께 움직이며 지켜줍니다.' },
      { id: 'fight',  name: '전방',   desc: '아군과 함께 교전과 보스전을 받아냅니다.' } ] },
    { id: 'fight', name: '교전 태도', neutral: 'normal', options: [
      { id: 'counter', name: '받아치기',  desc: '아군이 닿는 범위에서 상대가 먼저 열게 하고 늦게 합류합니다.' },
      { id: 'normal',  name: '보통',     desc: '상황에 맞춰 교전합니다.' },
      { id: 'engage',  name: '먼저 열기', desc: '아군보다 먼저 붙어 교전을 엽니다. 이동속도는 오르고 방어력은 내려갑니다.' } ] }
  ],
  team: [
    { id: 'stance', ui: true, group: '팀 전술', name: '기조', neutral: 'balanced', options: [
      { id: 'balanced', name: '균형',     desc: '한쪽으로 치우치지 않고 상황에 맞춰 움직입니다.' },
      { id: 'raid',     name: '침투',     desc: '상대 쪽 캠프를 점령하고 운반하는 적을 끊습니다. 우리 쪽이 비기 쉽고 파밍 팀에 강합니다.' },
      { id: 'collect',  name: '파밍',     desc: '우리 쪽 캠프를 안정적으로 수급하고 모아서 냅니다. 교전은 피하며 한타 팀에 강합니다.' },
      { id: 'brawl',    name: '한타',     desc: '중앙과 보스에 뭉쳐 싸웁니다. 교전과 보스전이 강하고 수비반격 팀에 강합니다.' },
      { id: 'defend',   name: '수비반격', desc: '내 지점을 지키고 회복하며 길목에서 운반자를 요격합니다. 침투 팀에 강합니다.' },
      { id: 'slay',     name: '사냥', internal: true, desc: '' },
      { id: 'boss',     name: '보스', internal: true, desc: '' } ] },
    { id: 'zone', ui: true, group: '팀 전술', name: '라인', neutral: 'center', options: [
      { id: 'center', name: '자동',     desc: '기조와 상황에 맞춰 위·아래 라인을 고릅니다.' },
      { id: 'top',    name: '위 집중',  desc: '위쪽 적 제출 지점에 제출을 몰아 부수고 중앙 지점을 먼저 엽니다. 아래쪽은 비웁니다.' },
      { id: 'bottom', name: '아래 집중', desc: '아래쪽 적 제출 지점에 제출을 몰아 부수고 중앙 지점을 먼저 엽니다. 위쪽은 비웁니다.' },
      { id: 'press',  name: '양쪽 분산', desc: '위·아래 적 제출 지점을 함께 노립니다. 적 길(둔화)을 지나야 하고 우리 진영이 비기 쉽습니다.' },
      { id: 'home',   name: '수비', internal: true, desc: '' } ] },
    { id: 'deposit', ui: true, group: '팀 전술', name: '제출', neutral: 'normal', options: [
      { id: 'early',  name: '빨리',   desc: '코어를 1~2개 모으면 바로 제출합니다. 점수는 빨리 쌓이지만 오가는 시간이 늘어납니다.' },
      { id: 'normal', name: '보통',   desc: '슬롯이 절반쯤 차면 제출하러 갑니다.' },
      { id: 'full',   name: '모아서', desc: '슬롯이 가득 차거나 주변이 안전할 때 제출합니다. 안전하지만 점수가 늦게 반영됩니다.' } ] },
    { id: 'boss', ui: true, group: '팀 전술', name: '보스', neutral: 'smart', options: [
      { id: 'smart',   name: '자동',     desc: '기조를 따라 합류할지 기다릴지 정합니다.' },
      { id: 'yield',   name: '양보',     desc: '보스 비중을 낮추고 코어에 집중합니다. 이득이 크면 합류합니다.' },
      { id: 'steal',   name: '가로채기', desc: '보스 구덩이 가장자리에서 기다리다 체력이 깎이면 끼어듭니다.' },
      { id: 'contest', name: '경합',     desc: '보스가 나오면 먼저 달려듭니다. 보스전 부담이 커집니다.' } ] },
    { id: 'retreat', group: '내부', name: '내부 열세 대응', neutral: 'careful', options: [
      { id: 'careful', name: '신중', desc: '' }, { id: 'brave', name: '강행', desc: '' } ] }
  ],
  p: {
    rushSpd: 0.025, rushDef: 0.02,
    retreatHp0: 0.3, retreatHpStep: 0.1, retreatBase: 5, retreatMul: 0.9, retreatAdd: 4,
    coopBias: 0.5, coopDmg: 0.018, supportBias: 0.65, assistWindow: 40, assistBase: 8, assistStep: 2.5,
    soloStick: 3, soloAtk: 0.02, soloAlone: 20,
    frontBase: 0.4, frontStep: 0.035, coverHide: 0.16, coverBack: 2, coverStep: 0.6, aimBias: 0.7, clutchHp0: 0.2, clutchHpStep: 0.06,
    mCollect: 0.4, mCollectV: 0.5, collectR0: 50, collectRStep: 25,
    mAmbush: 0.4, mAmbushOff: 0.1,
    mHunt: 0.3, mHuntOff: 0.1, mHuntAggro: 0.8, huntRange0: 32, huntRangeStep: 10, mHuntCarry: 0.2,
    mBoss: 0.45, mBossWait: 0.3, mBossOff: 0.15, bossRange0: 50, bossRangeStep: 25,
    escortFar: 13, escortStep: 1.2, escortCarry: 0.4, capperBias: 0.7,
    mobGoal: 0.7, mobHit: 0.9, mobIdle: 2.2,    /* 몬스터 조준 거리 배율: 사냥 목표인 몬스터 · 나를 때리는 몬스터 · 그 외(선수 우선). 사냥 의지(missionS)가 높을수록 mobGoal 쪽으로 기울어짐 */
    duoBreak: 60, duoBonus: 0.35, duoApart: 0.5,
    huntCapKill: 1.08, yieldMul: 0.8, yieldCap: 2, zoneAmbush: 0.6, lowHpThr: 0.4, lowHpN: 2, outnumGap: 2, retreatThr: 0.4, retreatThrStep: 0.04, podReach: 110
  }
};


/* ---------- 점령전 전술 (3대3 리그 · 5대5 올림픽 공통) ---------- */

CONFIG.tactics = Object.assign({}, CONFIG.tactics, {
  pre: { level: 4, team: ['stance', 'route', 'regroup', 'focus'], slot: ['job', 'fight'] },
  stances: { balanced: { aggro: 0 }, aggressive: { aggro: 4 }, steady: { aggro: -3 }, counter: { aggro: -1 } },
  internal: CONFIG.tactics.internal.concat([
    { id: 'role', name: '점령 임무', neutral: 'free', options: [{ id: 'free', name: '자유', desc: '' }, { id: 'capture', name: '점령', desc: '' }, { id: 'flank', name: '측면', desc: '' }, { id: 'anchor', name: '거점', desc: '' }, { id: 'support', name: '지원', desc: '' }, { id: 'hunt', name: '사냥', desc: '' }] }
  ]),
  jobs: {
    capture: { role: 'capture', pos: 'front' },
    flank:   { role: 'flank', entry: 'flank', aim: 'back' },
    anchor:  { role: 'anchor', pos: 'cover' },
    support: { role: 'support', fight: 'support', entry: 'support' },
    hunt:    { role: 'hunt', aim: 'weak' }
  },
  fights: { counter: { entry: 'late' }, normal: {}, engage: { entry: 'first', act: 'rush' } },
  slotPresets: [
    { id: 'front',    name: '앞라인',      job: 'capture', fight: 'engage' },
    { id: 'assassin', name: '측면 침투',   job: 'flank',   fight: 'engage' },
    { id: 'dealer',   name: '후열 딜',     job: 'anchor',  fight: 'counter' },
    { id: 'support',  name: '서포터',      job: 'support', fight: 'counter' },
    { id: 'hunter',   name: '사냥꾼',      job: 'hunt',    fight: 'normal' }
  ],
  categories: [
    { id: 'job', name: '임무', neutral: 'auto', options: [
      { id: 'auto',    name: '자동',   desc: '상황에 맞춰 움직입니다.' },
      { id: 'capture', name: '점령',   desc: '지점 위에서 버팁니다.' },
      { id: 'flank',   name: '측면',   desc: '우회로로 돌아 후열을 노립니다.' },
      { id: 'anchor',  name: '거점',   desc: '지점 가장자리 엄폐에서 딜합니다.' },
      { id: 'support', name: '지원',   desc: '아군 곁에서 돕습니다.' },
      { id: 'hunt',    name: '사냥',   desc: '약한 적을 먼저 노립니다.' } ] },
    { id: 'fight', name: '교전 태도', neutral: 'normal', options: [
      { id: 'counter', name: '받아치기',  desc: '상대가 열면 합류합니다.' },
      { id: 'normal',  name: '보통',     desc: '상황에 맞춥니다.' },
      { id: 'engage',  name: '먼저 열기', desc: '먼저 붙습니다. 방어력↓ 속도↑' } ] }
  ],
  team: [
    { id: 'stance', ui: true, group: '팀 전술', name: '기조', neutral: 'balanced', options: [
      { id: 'balanced',   name: '균형', desc: '상황에 맞춥니다.' },
      { id: 'aggressive', name: '공세', desc: '일찍 들어가 교전을 받아들입니다.' },
      { id: 'steady',     name: '안정', desc: '모여서 유리할 때 싸웁니다.' },
      { id: 'counter',    name: '반격', desc: '물러났다 재출격과 함께 되받습니다.' } ] },
    { id: 'route', ui: true, group: '팀 전술', name: '진입로', neutral: 'auto', options: [
      { id: 'auto',   name: '자동',     desc: '적 위치를 보고 고릅니다.' },
      { id: 'center', name: '정면',     desc: '중앙 홀로 모여 진입합니다.' },
      { id: 'north',  name: '위 우회',  desc: '위쪽 우회로를 씁니다.' },
      { id: 'south',  name: '아래 우회', desc: '아래쪽 우회로를 씁니다.' },
      { id: 'split',  name: '분산',     desc: '선수마다 다른 길로 갑니다.' } ] },
    { id: 'regroup', ui: true, group: '팀 전술', name: '재정비', neutral: 'normal', options: [
      { id: 'normal', name: '보통',     desc: '불리하면 재출격을 기다립니다.' },
      { id: 'quick',  name: '빠른 후퇴', desc: '일찍 물러나 재집결합니다.' },
      { id: 'stand',  name: '끝까지',   desc: '지점에서 끝까지 버팁니다.' } ] },
    { id: 'focus', ui: true, group: '팀 전술', name: '집중', neutral: 'auto', options: [
      { id: 'auto',  name: '자동',     desc: '선수 판단에 맡깁니다.' },
      { id: 'back',  name: '후방 딜러', desc: '뒤쪽 딜러를 먼저 노립니다.' },
      { id: 'front', name: '전열',     desc: '가까운 적부터 처리합니다.' },
      { id: 'weak',  name: '마무리',   desc: '체력 낮은 적을 끊습니다.' } ] }
  ]
});


/* ================================================================== */
/* ▼▼ report-scout-config */
/* ================================================================== */
/* report-scout-config.js — CONFIG.report(시즌 리포트 기준값) · CONFIG.scout(시즌 종료 스카웃 제안) */

CONFIG.report = {
  /* AI 전술 보정: 새 실제 전투 minGames 경기 중 패배 minLosses 이상이고, 어떤 패인이 패배의 share 이상이면 그 패인의 첫 일치 규칙을 적용 (한 번에 최대 max 항목) */
  adapt: { on: true, minGames: 5, minLosses: 3, share: 0.4, max: 2, rules: [
    { cause: 'kills',    axis: 'stance',  from: ['aggressive'],           to: 'balanced' },
    { cause: 'kills',    axis: 'stance',  from: ['balanced'],             to: 'steady' },
    { cause: 'solo',     axis: 'route',   from: ['split', 'north', 'south'], to: 'center' },
    { cause: 'solo',     axis: 'stance',  from: ['aggressive'],           to: 'steady' },
    { cause: 'hold',     axis: 'stance',  from: ['steady', 'counter'],    to: 'balanced' },
    { cause: 'hold',     axis: 'stance',  from: ['balanced'],             to: 'aggressive' },
    { cause: 'first',    axis: 'route',   from: ['auto', 'north', 'south', 'split'], to: 'center' },
    { cause: 'first',    axis: 'stance',  from: ['counter'],              to: 'balanced' },
    { cause: 'wipe',     axis: 'regroup', from: ['stand'],                to: 'normal' },
    { cause: 'wipe',     axis: 'regroup', from: ['normal'],               to: 'quick' },
    { cause: 'wipe',     axis: 'stance',  from: ['aggressive'],           to: 'balanced' },
    { cause: 'collapse', axis: 'regroup', from: ['stand'],                to: 'normal' },
    { cause: 'collapse', axis: 'stance',  from: ['aggressive'],           to: 'steady' },
    { cause: 'ot',       axis: 'stance',  from: ['counter'],              to: 'balanced' },
    { cause: 'ot',       axis: 'regroup', from: ['quick'],                to: 'normal' },
    { cause: 'deaths',   axis: 'route',   from: ['split', 'north', 'south'], to: 'center' }
  ] },
  photo: { dir: 'img/analyst/', ext: 'png', gif: 'gif', gifMs: 6000,   /* 분석관 사진 한 폴더: AnalystLast1.png(최근 경기) · AnalystScout1.png(다음 상대 팝업 포함) · AnalystAll1.png(전체·시즌별) … count = 종류별 준비한 장수 · 누르면 같은 번호 .gif 가 gifMs(ms) 동안 나왔다가 png 로 복귀 */
    last: { prefix: 'AnalystLast', count: 1 }, scout: { prefix: 'AnalystScout', count: 1 }, all: { prefix: 'AnalystAll', count: 1 },
    draft: { prefix: 'AnalystDraft', count: 1, gifMs: 4500 } },   /* draft = 밴픽 분석관(데이터 센터 밴픽 메타·밴픽 화면) · 종류별로 gifMs 를 따로 줄 수 있음(없으면 위 gifMs) */
  officer: { name: '분석 담당관',
    lines: ['경기가 끝날 때마다 기록이 쌓입니다. 시즌을 중간에 멈춰도 여기서 볼 수 있습니다.', '시즌별로, 또 전체 합계로 패인을 나눠서 보여드립니다.', '숫자는 참고 자료입니다. 표본이 적을 땐 너무 믿지 마세요.'],
    empty: '아직 기록된 경기가 없습니다. 경기를 치르면 분석 자료가 쌓입니다.' }
};
CONFIG.scout = {
  top: 3, minGames: 3, skillGap: 4,
  analyst: { name: '분석 담당관',   /* 사진은 위 report.photo.scout (AnalystScout1.png …) 에서 입장 때마다 무작위 */
    lines: ['상대 데이터 정리해 뒀습니다. 천천히 보세요.', '조정 제안은 참고만 하세요. 최종 판단은 감독님 몫입니다.', '상대의 예상 운영 방식부터 확인해 보세요.', '밴 추천도 놓치지 마세요. 의외로 승부가 갈립니다.', '표본이 적으면 예측이 빗나갈 수 있습니다. 그건 감안해 주세요.'] },
  risk: { mental: 65, form: 45, trouble: 60, slack: 60 },
  margin: 0.35, prior: 8, dataK: 3, scale: { gap: 12, skill: 10 },
  conflicts: [[['stance', 'steady'], ['route', 'split']], [['stance', 'counter'], ['regroup', 'stand']], [['stance', 'aggressive'], ['regroup', 'quick']]],
  model: {
    stance: {
      balanced:   { _: 0.25 },
      aggressive: { _: -0.3, adv: 0.8, oppAggro: -0.3, eFight: 0.4, eReact: 0.3, myAsn: 0.4, oppBack: 0.35, tiltOpp: 0.4, tiltMy: -0.6 },
      steady:     { _: 0.1, adv: -0.5, oppAggro: 0.5, eTeam: 0.4, myBack: 0.4, tiltMy: 0.4, eJudge: 0.2 },
      counter:    { _: -0.1, adv: -0.6, oppAggro: 0.6, oppPress: 0.4, myBack: 0.3, eReact: 0.3, eClutch: 0.3, tiltMy: 0.3 }
    },
    route: {
      auto:   { _: 0.2 },
      center: { _: 0.05, eTeam: 0.4, oppSplit: 0.4, myFront: 0.3 },
      north:  { _: -0.3, ePosn: 0.3, myAsn: 0.4, oppBack: 0.2, eReact: 0.2, tiltMy: -0.3, oppSplit: -0.3 },
      south:  { _: -0.3, ePosn: 0.3, myAsn: 0.4, oppBack: 0.2, eReact: 0.2, tiltMy: -0.3, oppSplit: -0.3 },
      split:  { _: -0.25, adv: 0.5, myAsn: 0.5, oppBack: 0.4, ePosn: 0.3, eTeam: 0.2, tiltMy: -0.4 }
    },
    regroup: {
      normal: { _: 0.2 },
      quick:  { _: 0, adv: -0.4, oppAggro: 0.4, eJudge: 0.3, myBack: 0.3, tiltMy: 0.3 },
      stand:  { _: -0.2, adv: 0.7, eFight: 0.4, eClutch: 0.3, myFront: 0.4, tiltMy: -0.5 }
    },
    focus: {
      auto:  { _: 0.2 },
      back:  { _: -0.05, oppBack: 0.6, myAsn: 0.4, eAim: 0.4, eFight: 0.2 },
      front: { _: 0, oppFront: -0.3, eTeam: 0.3, myFront: 0.2 },
      weak:  { _: 0, eFight: 0.5, eAim: 0.2, eJudge: 0.2 }
    }
  },
  feat: {
    adv: ['전력이 평균 {v} 앞섬', '전력이 평균 {v} 뒤짐'], oppAggro: ['상대가 교전을 일찍 여는 성향', '상대가 교전에 신중한 성향'], oppPress: ['상대가 지점을 일찍 선점하는 편', '상대가 물러나서 받아치는 편'],
    oppSplit: ['상대가 흩어져 움직이는 편', '상대가 뭉쳐 다니는 편'], oppEarly: ['상대가 일찍 물러나 재정비하는 편', '상대가 지점에서 끝까지 버티는 편'],
    oppAsn: ['상대에 암살자형이 있어 후열이 위험', '상대에 암살자형이 없어 후방이 비교적 안전'], oppBack: ['상대 후열 딜러가 많아 파고들 틈이 있음', '상대 후열이 적어 정면 싸움 중심'], oppFront: ['상대 전열이 두터움', '상대 전열이 얇음'],
    myAsn: ['우리에게 침투형 파이터가 있음', '우리에게 침투형 파이터가 없음'], myBack: ['우리 후열 비중이 높아 보호가 필요', '우리 후열이 적어 기동이 자유로움'], myFront: ['우리 전열이 탄탄함', '우리 전열이 얇음'],
    rng: ['우리 쪽 사거리가 더 김', '상대 쪽 사거리가 더 김'], eAim: ['스킬샷 정확도가 {v} 앞섬', '스킬샷 정확도가 {v} 뒤짐'], eJudge: ['판단력이 {v} 앞섬', '판단력이 {v} 뒤짐'], eFight: ['교전 마무리 능력이 {v} 앞섬', '교전 마무리 능력이 {v} 뒤짐'],
    eReact: ['반응속도가 {v} 앞섬', '반응속도가 {v} 뒤짐'], ePosn: ['포지셔닝이 {v} 앞섬', '포지셔닝이 {v} 뒤짐'], eUlt: ['궁극기 운용이 {v} 앞섬', '궁극기 운용이 {v} 뒤짐'], eObj: ['오브젝트·회복 운영이 {v} 앞섬', '오브젝트·회복 운영이 {v} 뒤짐'],
    eTeam: ['팀워크가 {v} 앞섬', '팀워크가 {v} 뒤짐'], eClutch: ['클러치·침착성이 {v} 앞섬', '클러치·침착성이 {v} 뒤짐'], tiltMy: ['우리 선수 중 폼·멘탈이 불안한 선수가 있음', '우리 선수들의 컨디션이 안정적'],
    tiltOpp: ['상대 선수 중 폼·멘탈이 불안한 선수가 있음', '상대 선수들의 컨디션이 안정적'], trblMy: ['우리 선수 중 트러블·태업 성향이 있어 변수가 큼', ''], lvF: ['상대 AI 난이도가 높아 실수가 적음', '상대 AI 난이도가 낮아 실수가 잦음']
  },
  effect: {
    stance: { balanced: '변수를 줄이고 상황에 맞춰 대응합니다', aggressive: '일찍 지점에 들어가 교전을 받아들이며 점령을 선점합니다', steady: '모여서 유리할 때만 교전해 손실을 줄입니다', counter: '물러났다 재출격과 함께 되받아 칩니다' },
    route: { auto: '적 위치를 보고 진입로를 고릅니다', center: '중앙 홀로 모여 진입합니다', north: '위 우회로로 옆을 칩니다', south: '아래 우회로로 옆을 칩니다', split: '길을 나눠 후열을 노립니다' },
    regroup: { normal: '불리하면 재출격을 기다립니다', quick: '일찍 물러나 전멸을 피합니다', stand: '지점에서 끝까지 버텨 교착을 유지합니다' },
    focus: { auto: '선수 판단에 맡깁니다', back: '뒤쪽 딜러를 먼저 끊습니다', front: '가까운 적부터 처리합니다', weak: '체력 낮은 적을 마무리합니다' }
  },
  risk: {
    stance: { balanced: '뚜렷한 장점이 없습니다', aggressive: '뒤늦게 합류하면 전멸하기 쉽습니다', steady: '선점을 내줄 수 있습니다', counter: '지점을 오래 내주면 통제율이 쌓입니다' },
    route: { auto: '', center: '정면이 막히면 답답합니다', north: '아래쪽이 비기 쉽습니다', south: '위쪽이 비기 쉽습니다', split: '합류가 늦으면 각개격파당합니다' },
    regroup: { normal: '', quick: '지점을 오래 비웁니다', stand: '전멸하면 점령이 한 번에 뒤집힙니다' },
    focus: { auto: '', back: '앞이 단단하면 닿지 않습니다', front: '후열 딜러가 자유로워집니다', weak: '체력 낮은 적이 도망치면 헛돕니다' }
  },
  insights: [
    { f: 'oppAsn', gte: 0.6, text: '상대에 암살자형이 있습니다. 후열이 고립되지 않게 주의하세요.' },
    { f: 'oppBack', gte: 0.6, text: '상대 후열 딜러가 많습니다. 전열이 파고들 수 있는 구도입니다.' },
    { f: 'oppFront', gte: 0.9, text: '상대 전열이 두텁습니다. 정면 교전보다 우회로 진입이 유리할 수 있습니다.' },
    { f: 'myBack', gte: 0.9, text: '우리 후열 비중이 높습니다. 전열 보호와 사거리 활용이 핵심입니다.' },
    { f: 'rng', gte: 0.5, text: '사거리 우위가 있습니다. 거리를 유지하며 싸우는 편이 유리합니다.' },
    { f: 'rng', lte: -0.5, text: '상대 사거리가 더 깁니다. 거리를 좁힐 타이밍이 중요합니다.' },
    { f: 'tiltOpp', gte: 0.3, text: '상대 선수 중 컨디션이 불안한 선수가 있습니다. 초반 압박이 먹힐 수 있습니다.' },
    { f: 'eReact', lte: -0.5, text: '상대 반응속도가 더 높습니다. 허를 찌르는 변칙보다 안정적인 운영이 낫습니다.' },
    { f: 'eTeam', lte: -0.5, text: '상대 팀워크가 더 좋습니다. 한타가 길어지면 불리합니다.' },
    { f: 'adv', gte: 0.75, text: '전력 우위가 큽니다. 상대가 맞서더라도 흔들리지 않는 운영이 가능합니다.' },
    { f: 'adv', lte: -0.75, text: '전력이 크게 밀립니다. 정면 승부보다 상대 약점을 노리는 운영이 필요합니다.' }
  ]
};


/* ================================================================== */
/* ▼▼ battle-ai-config */
/* ================================================================== */
/* battle-ai-config.js — CONFIG.mind(전투 AI 성향) · ai · orders(지시) · battle(전투 엔진 수치) */

CONFIG.mind = {
  sense: { vis: 34, visJ: 12, mate: 30, mateT: 14, noise: 0.5, refresh: 0.8, refreshR: 0.4, assume: 0.1, dpsSec: 2, zoneR: 12, zoneCost: 22, routeR: 16 },
  surv: { ttd: 1.7, ttdP: 0.8, ttdCarry: 0.3, ttdClutch: 0.7, ttdSd: 0.6, doct: 0.6, doctHp: 0.08, hpCarry: 0.05, hpBack: 0.5, win: 0.9, winJ: 0.2, finishHp: 0.25, fbSec: 3.5, fbCdSec: 4.5, cdSec: 1.8, cdHp: 0.7, outHp: 0.22, softNeed: 0.3, softEdge: 0.35, softLim: [0.7, 1.45], softWait: 7, softOff: 5, safeP: 6, podReach: 160, podBlock: 14 },
  /* 코어 소지자 평가기(ev): 선택지(제출·아군 경유 제출·후퇴/회복팩·교전)를 짧게 앞서 굴려 '승리확률' 변화로 비교합니다.
     품질 q = 0.6*등급 + 0.4*판단력 → 예측 시야(hLo~hHi 초)·고려하는 적 범위(reachLo~Hi)·안 보이는 적 고려(ghostQ 이상)·판단 정밀도(k0+kQ*q)·경로 아이디어(viaQ)가 q에 따라 넓어집니다.
     on 끄면 기존 규칙 · dt 예측 간격(초) · pursuit/ghostPursuit 적이 따라붙는 속도 배율 · skillDps 스킬 보정 · allyR/allyShare 근처 아군이 피해를 나눠 받는 정도
     surv0 예상 피해/체력이 이 값이면 생존 50% · sig0/sigT/sigSd 승리확률 곡선 폭(남은 시간이 길수록 넓음, sd 서든데스) · deathPts 죽음 비용(점수) · grab0/grabN 드롭 코어를 상대가 줍을 확률
     hold 아직 못 낸 코어의 가치 비율 · kill/killCarry 처치 가치 · fightSec 교전 소요 · panic 뒤질 때 클러치가 낮을수록 교전 승산을 과대평가하는 정도 · podV 회복팩 가치
     swLo/swHi 계획을 바꾸는 데 필요한 이득(q 높을수록 한 번 정한 계획을 더 유지) · evalSec 재평가 주기 · grabVal 이 가치 이상 들고 있으면 위협 중 코어 줍기/교전 중 코어 챙기기 금지 · detour/detourV 허용 우회 거리 */
  /* 성향(pers): 공격 편향 = 스타일(교전능력 style) + 압박 반응(클러치 높으면 pHi로 차분, 낮으면 pLo로 휘둘림) + 연속 킬 자신감(hot, 판단 높을수록 줄어듦).
     그다음 q(등급+판단력)만큼 '실제 전력 우위(Sit.edge*edgeK)'에 맞춰 보정(cal) → 고등급은 이길 때만 과감, 질 때는 물러남. 저등급은 기분·분위기대로 움직임 */
  /* 제출 기준(depT): 팀 기본 제출 개수(need)를 선수별 상황으로 조정. 안전하고 주변에 코어가 있으면 콤보(4개)까지 모으고(comboQ 이상 품질),
     적이 가까우면 한 개 일찍 제출(riskQ 이상). comboHp 체력 · comboNeed 이 이상 뒤지면 욕심 안 부림 · knownR 주변 코어 탐색 거리 */
  /* 코어 소지자 '제출 vs 더 모으기' — trip: 왕복 여유(초, 클수록 더 모음) · risk0/risk: 초당 위험 · stack: 많이 들수록 제출 선호 · keep: 정한 제출을 뒤집으려면 필요한 배율 */
  bank: { every: 0.6, trip: 20, risk0: 0.008, risk: 0.05, threatR: 40, allyR: 24, stack: 0.15, keep: 1.35, near: 2.5, leadCare: 0.6, err: 0.3, early: 1.3, full: 0.75, campHp: 0.45, campShare: 0.8, campSec: 6, zoneFoe: 25, zoneKeep: 0.8 },
  /* 제출 지점 방어 — v: 방어 가치(클수록 자주 막으러 감) · reach: 이 거리 안의 캐리어에 반응 · channel: 제출 중이면 가중 · slack: 늦어도 되는 여유(초) */
  guard: { v: 1.0, reach: 70, channel: 1.6, slack: 1.5, hpMin: 0.3 },
  depT: { comboQ: 0.5, riskQ: 0.3, comboHp: 0.5, comboNeed: 0.3, knownR: 40 },
  pers: { style: 0.15, pLo: 1.4, pHi: 0.5, hot: 0.25, hotQ: 0.6, cal: 0.7, edgeK: 0.8 },
  /* 팀 목표(goalW): 팀 목표가 개인 목표 점수에 얹는 보너스. 반영 비율 = f0 + fq*q (고품질일수록 팀 계획을 따르되, 소지자 보호 등은 근거가 있을 때만)
     secDep/secCore/secHunt: SecureDeposit 중 코어 든 선수의 제출 가산·코어/사냥 감점 · farm 코어 수집 · hunt 캐리어 사냥 · force 비소지자 교전 · boss 보스 · stall/stallHunt 시간끌기
     evDep/evFight: 평가기 보정(SecureDeposit이면 제출 +, 교전 -  / 사냥 목표면 교전 +) */
  goalW: { f0: 0.5, fq: 0.5, secDep: 0.5, secCore: 0.4, secHunt: 0.4, farm: 0.15, hunt: 0.25, force: 0.2, boss: 0.2, stall: 0.3, stallHunt: 0.3, evDep: 0.02, evFight: 0.015 },
  ev: { on: true, dt: 0.5, hLo: 1.8, hHi: 6, reachLo: 28, reachHi: 52, ghostQ: 0.3, ghostW: 1, pursuit: 0.9, ghostPursuit: 0.6, skillDps: 0.4, allyR: 20, allyShare: 0.45, k0: 4, kQ: 6, surv0: 0.9, sig0: 1, sigT: 0.035, sigSd: 0.35, deathPts: 0.6, grab0: 0.25, grabN: 0.2, hold: 0.55, kill: 0.45, killCarry: 0.4, fightSec: 2.5, panic: 0.35, podV: 0.03, viaQ: 0.3, viaMax: 70, swLo: 0.01, swHi: 0.03, evalSec: [0.9, 0.2], grabVal: 2, grabGhost: 0.3, detour: 6, detourV: 4 },
  carry: { must: 3, mustVal: 5, mustFoes: 2, nearZone: 22, nearMul: 0.25, pw: 1, kill: 1.2, killCarry: 0.7, loss: 1, death: 1.4, dieTtd: 4, gamble: 0.8, leadFight: 0.6, needDep: 0.7, leadDep: 0.4, objDep: 0.2, time: 0.04, routeW: 1, zoneW: 0.2, feas: 1.1, margin: 0.9, marginJ: 0.5, allyHp: 0.4, allyR: 30, hold: 1.2, aggroCap: 14 },
  chan: { max: 2, lastSec: 10, win: 2, margin: 0.8, marginP: 0.25, marginC: 0.2, sdMul: 0.85, panicHp: 0.2, minChance: 0.3, earlyHp: 0.6, counterPow: 0.9, allyRatio: 0.7, allyR: 30, fleeSec: 2.5, waitSec: 5, minWaitSec: 1.5, clearR: 16, safeD: 26 },
  team: { refresh: 0.6, refreshR: 0.4, noise: 0.35, open: 0.28, avoid: 0.28, openJ: 0.35, respawn: 0.22, winSec: 4, needBase: 2, needLeft: 4, needC: 0.3, plan: 0.35, planR: 0.4, pushEdge: 0.15 },
  time: { early: 40, late: 100, pushEarly: -0.25, pushLate: 0.2, pushNeed: 0.6, pushLead: -0.5, pushGamble: 0.6, pushCatch: 0.3, sdPush: -0.4, sdPre: 20, safeMul: 0.9, pileShare: 0.7, pileMinSec: 25, mapShare: 0.5, bankSec: 45, catchSec: 80, lead0: 4, leadLate: 1.5, leadJ: 0.25, trail0: 3.5, trailLate: 1.5, trailC: 1, aggroPush: 5 },
  chase: { minVal: 2, maxOwn: 2, minHp: 0.5, isoR: 26, reach: 70, reachT: 25, near: 20, supportR: 30, supportMul: 0.9, max: 2, dupVal: 4, hold: 6, stick: 1.8, spdMin: 0.95 },
  gate: { trig: 50, rad: 26, radT: 6, base: 2.5, patient: 0.6, rash: 0.5, min: 0.8, openMul: 0.7, avoidMul: 1.3, go: 5, goHit: 4, initSec: 2.2 },
  fstate: { refresh: [2.5, 0.6], err: 0.35, healBan: 1.2, exposeR: 45, exposeGap: 8 },
  focus: { within: 48, keep: 40, stick: 1.2, weakHp: 0.4, threat: 2, back: 2.2, carry: 0.3, pull0: 0.25, pullT: 0.05 },
  chain: { base: 1.5, t: 2, u: 1 },
  pod: { base: 2, t: 3, rearm: 8, hpMax: 0.8 },
  role: { front: 5, roam: 1.35, roamP: 0.45, chainRoam: 1.9, flank0: 11, flankP: 9, gap0: 3, gapP: 4 },
  boss: { stealHp: 0.6, bankHp: 0.5, bankMul: 0.05, bankSteal: 1.6, bankContest: 0.4, threatMul: 1.15, gambleMul: 1.7, avoid: 1.3 },
  retreat: { gapMin: 18, gapAdd: 10, step: 10, depthCap: 0.5, deepHp: 0.25, kiteHp: 0.55, kiteAllyHp: 0.5, kiteRange: 10, kiteClose: 0.6 },
  assign: { every: 22, everyR: 8 },
  aggroEdge: 4,
  intent: {
    fresh: 0.6, nearR: 24, peelFit: 16, healHp: 0.85, finHp: 0.4, hpFuzz: 0.35, missSec: 2.2,
    lag: [1.4, 0.15], baseLag: 0.25, hold: 1.2, miss: [0.35, 0],
    peelR: 34, hitSec: 1.6, threatR: 12, carryW: 0.6, peelBoost: 1.3, stickW: 0.5, ultFinHp: 0.4,
    style: { front: { surv: 0.3, peel: 1, eng: 1 }, back: { surv: 0.45, peel: 0.7, eng: 0 } },
    pref: {
      survive: { go: ['escape', 'peel', 'heal', 'control'], hold: ['gapclose', 'amp', 'zone', 'antiheal'] },
      peel: { go: ['peel', 'control', 'heal'], hold: ['gapclose'] },
      engage: { go: ['gapclose', 'control', 'amp', 'zone', 'finisher'], hold: ['escape'] },
      trade: { go: ['amp', 'zone', 'antiheal', 'finisher', 'heal'], hold: ['escape'] }
    },
    holdMul: { survive: 0, peel: 2, engage: 2, trade: 2 }
  },
  /* 기억(ghost): 시야 밖으로 사라진 적을 기억해 교전 견적·제출 경로에 반영. 위협도는 '마지막 위치 + 그 적이 움직였을 수 있는 거리'로 계산하고, 판단력·등급은 기억을 얼마나 오래·정확히 유지하는지(q0=최저 유지율)만 결정 */
  ghost: { sec: 9, reach: 26, q0: 0.5, drift: 0.6, mul: 0.8, stale: 0.35 },
  /* 도주 vs 맞서기: 도주 생존확률(속도 차·원거리·탈출기·아군·힐팩)과 승리확률을 비교(문턱값 없음). noise 판단 오차 반영 · kill 처치 가치 · carryD 코어를 들수록 죽음 비용 증가 · standSec 한 번 정한 뒤 유지 시간 */
  flee: { chaseR: 24, base: 0.7, spd: 1.5, rangedR: 10, rangedMul: 0.75, multi: 0.9, escBonus: 0.35, allyBonus: 0.2, allyR: 30, podBonus: 0.3, noise: 0.8, kill: 0.6, killCarry: 0.3, carryD: 0.25, standSec: 1.5, turnSec: 1.2 },
  /* 보스 대비: '도착 소요시간 대비 남은 스폰 시간'에서 긴박도를 연속 계산(horizon 초 안쪽부터 서서히 상승). safety 여유 · err 판단 오차 · need 점수가 밀릴수록 가치↑ · avoid 구덩이 선점 적 경계 · stage 집결 가치 · heal 긴박할수록 올라가는 회복 기준 */
  prep: { horizon: 14, safety: 0.25, err: 0.6, need: 0.25, avoid: 1, stage: 1.4, heal: 0.35 },
  grade: {
    gr: { C: 0, B: 0.33, A: 0.67, S: 1 }, jMix: 0.12,
    /* ovrOn: 선수 ovr 로 등급 g 를 연속값으로 계산 (같은 S급이라도 81과 92가 다르고 SSS(99)는 1.0). gOvr = [ovr, g] 꺾은선. ovr 정보가 없으면 위 gr(등급 고정값) 사용 */
    ovrOn: true, gOvr: [[32, 0], [41, 0.05], [58, 0.35], [73, 0.65], [86, 0.9], [99, 1]],
    noiseT: 0.7, open: 0.25, bank: 0.25, gamble: 0.2, gateWait: 0.35,
    chaseReach: 25, chaseOwn: 1, chaseIso: 0.35, chaseSup: 0.4, chaseHold: 2, chaseHp: 0.1,
    mustHi: 0.85, calmG: 0.8, dep: 0.6, riskVal: 3, riskP: 0.5, leadNeed: 0.5, leadCut: 0.6,
    /* 연속 곡선(문턱 없음): ramp(g, lo, hi) = 등급·판단 품질이 lo 이하면 0, hi 이상이면 1, 사이는 선형. hiLo~mustHi 위험 제출·강행 · calmG 까지 여유 제출 · direLo~Hi 위급 판단 · leadLo~Hi 리드 시 제출 우선 · teamLo~Hi 아군 캐리어 돕기 · groupSlack 낮은 품질일수록 합류가 늦어지는 폭 · riskSlack 낮은 품질일수록 위험 제출에 요구되는 도달 확률 */
    hiLo: 0.5, direLo: 0.4, direHi: 0.8, leadLo: 0.3, leadHi: 0.7, teamLo: 0.1, teamHi: 0.6, groupSlack: 1.2, riskSlack: 0.5,
    hold: 0.3, killHp: 0.35, allyR: 32, killRatio: 1.1, allyW: 0.6, dire: 0.45, earlyHp: 0.05, outHp: 0.6, ratio: 0,
    vis: 18, mate: 12, noise: [1.5, 0.4], jit: 0.25,
    obeyC: 0.72, lv: [0.8, 1.12], fol: [0.85, 1.1], callSec: 3,
    hunt: { k: 2.2, noise: 0.5, gainCap: 1.5, costW: 0.5, deathBase: 0.8, carryW: 0.6, careLo: 0.5, careHi: 1.2, escCut: 0.25, vetoP: 0.2, engageP: 0.42, interruptV: 1.2, foeR: 26, mateR: 26 },
    pw: { aspd: 0.4, range: 0.005, tough: 1, ult: 0.1, sup: 0.08, norm: 1.25 }
  }
};
/* ---------- AI 난이도 ----------
     파이터 개별 AI(이동·스킬·타게팅)는 모든 난이도에서 동일합니다. 난이도는 AI 팀이 짜는 팀 전략/개인 지시의 수준만 바꿉니다. */
CONFIG.ai = {
  default: 'normal',
  levels: {
    easy:   { name: '쉬움',   desc: '코어를 보이는 대로 모아 빨리 제출합니다. 처치·매복은 하지 않고, 보스를 포기하며 상황 변화에 둔하고, 체력이 줄어도 버팁니다.' },
    normal: { name: '보통',   desc: '유연 밸런스로 무난하게 운영합니다. 상황 대응은 선수 능력치가 맡습니다.' },
    hard:   { name: '어려움', desc: '우리 조합에 어울리는 스타일을 정해 일관되게 운영하고, 점수 차와 인원 열세에 맞춰 판단합니다.' },
    master: { name: '마스터', desc: '자기 스타일을 일관되게 지키면서, 점수 차와 인원·보스 타이밍에 맞춰 판단을 다듬고 서든데스까지 계산해 움직입니다.' }
  }
};
/* ---------- 전투 ---------- */
/* ---------- 경기 중 지휘(지시) ----------
     지휘 포인트(CP)를 써서 팀/개인에게 지시합니다. 지시는 반응 지연 뒤 적용되고 지속 시간이 지나면 자동(설정한 전술)으로 돌아옵니다. */
CONFIG.orders = {
  cpMax: 3, cpStart: 2, regenSec: 15,
  teamSec: 15, unitSec: 12, recallSec: 3, playerLv: 'ultra',            // playerLv: 내 팀의 자동 지휘는 항상 이 단계로 동작
  delay: { min: 0.5, max: 2 },
  ai: {                                                                 // AI 지휘관: every 판단 간격(초) · noise 판단 흔들림 · keep 아껴 둘 CP · min 지시를 낼 최소 이득 · unit 개인 지시 사용
    easy: { every: 5, noise: 0.35, keep: 1, min: 1.8, unit: 0 }, normal: { every: 3.5, noise: 0.2, keep: 0, min: 1.3, unit: 1 },
    hard: { every: 2.5, noise: 0.1, keep: 0, min: 1.0, unit: 1 }, master: { every: 1.5, noise: 0, keep: 0, min: 0.8, unit: 1 },
    ultra: { every: 0.5, noise: 0, keep: 0, min: 0.4, unit: 1, sight: 1, sharp: 1.4, gap: 0.4, lat: 0.1, recall: 0.5 }   // sight 숨은 적까지 파악 · sharp 승패 판정 날카로움 · gap 지시 교체 문턱 배율 · lat 지시 전달 지연(초) · recall 재지시 대기(초)
  },
  cmd: {                                                                // 지시별 기대 이득은 점수(코어 1개 = 1점) 환산
    bossCap: 0.6, bossBuff: 2.5, bossLoss: 2, carryPen: 0.3, near: 26, joinFar: 0.4, raceK: 1.8,
    stealBoost: 0.6, lateMul: 0.2, etaSlack: 3, killSec: 20, depSec: 15, pre: 0.6, soonSec: 10,
    push: 0.45, defend: 0.5, camp: 0.5, contested: 0.3, reach: 80, endCut: 12, endRamp: 18, suddenWave: 9,
    riskBase: 0.15, riskFoe: 0.3, riskEnd: 0.3, threatR: 35,
    kill: 0.6, killLoss: 1,
    depLeft: 20, depEnd: 1, depHurt: 0.5, hurtHp: 0.5, ultBoss: 0.25, ultReach: 6,
    needLead: 4, appetite: 0.5,
    dropBelow: 0.3, switchGap: 1.5, cpBar: 0.6, fullBar: 0.5, urgent: 3,
    isoR: 28, soloLoss: 0.6, holdV: 0.9,
    idleSec: 5, idleSpd: 1.2, calmR: 30, idleBoost: 1.5, podHp: 0.4, podV: 2.5, passive: ['retreat'],
    cx: { asn: 0.22, aggr: 0.2, back: 0.15, kite: 0.12, myAsn: 0.1, boss: 0.15, wave: 0.15, backGate: 0.5, aggrGate: 0.3 }          // 상대 조합·운영에 따른 지시 가치 보정 폭
  },
  /* 경기 중 지시 (CP 1 소모). grp 는 화면의 묶음 제목 — 점령전용 (코어·보스 지시는 올림픽 엔진에서 쓰이지 않습니다) */
  team: [
    { id: 'push', name: '지점 총공', icon: '⚔', grp: '작전', cost: 1, desc: '전원이 지점으로 들어가 점령합니다.' },
    { id: 'group', name: '뭉쳐 싸우기', icon: '🤝', grp: '기조', cost: 1, desc: '모여 다니며 같이 싸울 때만 교전합니다.' },
    { id: 'regroup', name: '재집결', icon: '↩', grp: '기조', cost: 1, desc: '물러나 재출격하는 아군과 합류한 뒤 들어갑니다.' },
    { id: 'flankN', name: '위 우회', icon: '⬆', grp: '작전', cost: 1, desc: '위쪽 우회로로 진입합니다.' },
    { id: 'flankS', name: '아래 우회', icon: '⬇', grp: '작전', cost: 1, desc: '아래쪽 우회로로 진입합니다.' },
    { id: 'kill', name: '약한 적 집중', icon: '🎯', grp: '작전', cost: 1, desc: '체력 낮은 적을 먼저 끊습니다.' }
  ],
  unit: [
    { id: 'capture', name: '지점 진입', icon: '◎', cost: 1, desc: '지점으로 가서 버팁니다.' },
    { id: 'escort', name: '호위', icon: '🛡', target: 'ally', cost: 1, desc: '지정한 아군을 따라다니며 지킵니다.' },
    { id: 'hunt', name: '사냥', icon: '🎯', target: 'foe', cost: 1, desc: '지정한 적을 쫓습니다.' },
    { id: 'pod', name: '회복', icon: '✚', cost: 1, desc: '가까운 회복 장치로 갑니다.' },
    { id: 'ultNow', name: '궁 즉발', icon: '⚡', cost: 1, desc: '궁극기가 준비되면 바로 씁니다.' },
    { id: 'ultHold', name: '궁 대기', icon: '⏸', cost: 1, desc: '지시가 끝날 때까지 궁극기를 아낍니다.' }
  ]
};
/* ---------- 점령전 (3대3 리그) — 오버워치 '쟁탈'식 ----------
     중앙 점령 지점 1곳 · 시간 제한 없음 · 지점 안에 한 팀만 있으면 점령도가 오르고(인원이 많을수록 빠름), 양 팀이 함께 있으면 정지(교착)합니다.
     지점을 가진 팀은 통제율이 오르고 100% 가 되면 승리 — 이때 상대가 지점 안에 있거나 점령도가 남아 있으면 연장전(상대를 치울 때까지)입니다. */
CONFIG.point = {
  lockSec: 12,                          /* 경기 시작 후 지점이 열리기까지 */
  rate: [0, 6.0, 10.0, 13.5, 16.0, 18.0],         /* 점령 속도(%/초) — 지점 안 인원수별 (인원이 많을수록 가파르게 빨라짐: 1명 약 17초 · 2명 10초 · 3명 7.4초) */
  revert: 2.5,                          /* 상대의 점령도를 되돌리는 속도 배율 (상대가 쌓은 점령도를 뺏는 속도 = 인원별 속도 × 이 값) */
  decay: 2.0,                           /* 아무도 없을 때 점령도가 줄어드는 속도(%/초) */
  hold: 1.0,                            /* 지점을 가진 팀의 통제율 상승(%/초) — 교착 중에는 멈춤 */
  holdContest: 0.4, 
  safeHeal: 0.10,                       /* 우리 스폰 방 안 체력 회복(최대 체력 비율/초) */
  respawn: { base: 7, perDeath: 0.4, max: 10, protect: 2 },
  maxSec: 1500,                         /* 안전장치: 이 시간을 넘기면 통제율로 판정 */
  mvpPerPoint: 25,                      /* MVP 점수: 점령 기여 1%p 당 환산 */
  speed: 1.5,                           /* 점령전 이동 속도 배율 (맵이 넓어 걷는 시간이 너무 길어지지 않게) */
  sample: 2,                            /* 경기 기록(점령 곡선) 간격(초) */
  ai: {
    every: 0.35, pLog: 1.6,             /* 판단 간격(초) · 전력비 로그 기울기 */
    need: { hold: 0.35, take: 0.55, ot: 0.8 },
    stick: 0.12, stickQ: 0.18, noise: 0.22,
    packTau: 8, packTauQ: 6, safeTau: 12,
    rally: { wave: 8, dist: 56, patience: 4, maxWait: 8, cost: 0.35 },   /* patience: 재집결을 이 시간(초)쯤 이어가면 점수가 절반으로 · maxWait: 이 시간(초)을 넘기면 크게 감점 · cost: 기다림 비용 배율 */
    kill: { win: 3.2, ult: 0.55, skill: 0.12, unseen: 0.35 },            /* 킬각: win 이 시간(초) 안에 잡을 수 있으면 높은 점수 · ult/skill 준비된 궁·스킬의 딜 보너스 · unseen 안 보이는 적의 증원 반영 */
    assist: { tau: 7, range: 80 },
    tempo: { from: 5, to: 18 },                                          /* 교착: 싸움이 없는 지 from초부터 공격성이 오르기 시작해 to초에 최대 */
    pick: { base: 0.32, stay: 8 },                                        /* 점령 후 적 진영 쪽으로 나가 적을 자르는 행동 강도 · stay초 넘게 머물면 점수 감소 */
    sty: 0.1,                                                            /* 선수 성향(균형/힐장악/교전/오브젝트/수비) 가중치 강도 · 최대 0.14 */                                        /* 합류: tau 가 작을수록 가까운 아군만 도움 · range 이 거리 안의 싸우는 아군만 대상 */
    chase: { cost: 60 }
  }
};

/* 점령전 디버그 로그: on 이면 전투 로그 칸에 '기존 전투 로그' 대신 AI 판단 로그만 표시합니다 (끄려면 on: false)
   team  : 팀 상황 요약 줄 간격(초)
   stall : 마지막 교전 후 이 시간(초)이 지나면 '교착'으로 보고, 유닛별 선택지 점수를 계속 출력
   unit  : 교착 중 같은 유닛의 점수 줄을 찍는 최소 간격(초) — 선택이 바뀔 때는 간격과 상관없이 즉시 출력
   keepPoint : 점령·연장·전멸·승리 같은 지점 이벤트 줄은 남김 (false 면 디버그 줄만) */
CONFIG.point.debug = { on: true, team: 2, stall: 6, unit: 1.5, keepPoint: true };

CONFIG.battle = {
  tickMs: 50, maxTicks: 3600, retargetTicks: 12,
  arena: POINT3.arena, unitRadius: 2.2,
  cam: { on: true, mode: 'fight', zmax: 1.6, pad: 40, minW: 90, minH: 60, focus: 40, follow: 0.07 },      // 3대3 카메라: 싸움이 벌어지는 곳으로 확대·이동 (on: false 면 맵 전체 고정 · mode 'all' 이면 모든 유닛이 보이게) · zmax 최대 확대 배율 · follow 따라가는 속도
  aggro: 26,
  respawn: { base: 6, perDeath: 1.5, max: 14, protect: 2 },      /* 올림픽(5대5) 몬스터전 부활 — 3대3 점령전은 CONFIG.point.respawn */
  damage: { variance: 0.08 },
  hpScale: 1.45,
  speeds: [1, 2, 4,16],
  mana: { regenPerSec: 0.05, onHit: 4, onHurt: 3, startRatio: 0.4 },
  map: POINT3.map,                     // 3대3·5대5 점령전 맵 (buildPointMap)

  skillStartCdRatio: 0.3, ultStart: 0.2, ultAtk: 2.5, ultSkill: 8, ultRefCd: 32,      /* 궁 게이지: 시작 비율 · 기본공격/스킬 1회 충전량(%) · 기준 cd(궁 cd가 클수록 충전 느림) */
  /* 파이터별 궁 충전 배율 (1 = 기본, 클수록 빨리 참 / 작을수록 천천히 참). 위 cd 보정에 추가로 곱해집니다. 없는 파이터는 1.
    기준: 위력 · 범위 · 사거리 · 부가효과(CC/무적/회복)가 강할수록 낮게, 자기 강화·보조형이나 공속이 빠른 파이터는 높게.
     alien(슈퍼 상태에서만 궁 사용), aria·steamman(변환형, 시간 충전)은 해당 없음 */
  ultCharge: {
    /* 전사 */ deathkaiser: 0.90, crow: 1.10, swordsaint: 1.20, sarcoza: 0.85, warrior: 0.90, dash: 1.00, wind: 1.00, thunderbolt: 0.80, magnum: 0.75, fabman: 0.80, oba: 0.85,
    /* 마법사 */ kain: 0.80, hyer: 0.90, salamander: 1.00, plasma: 0.95, necro: 0.85, rusellaster: 1.00, aozu: 1.10, harvest: 0.95, angel: 1.05, renegade: 0.95,
    /* 수호자 */ minotaur: 0.95, rescue: 1.05, zombie: 0.95, alcaba: 0.90, ananta: 0.95, giant: 0.95, etech: 1.00, dt: 0.80, kum: 1.10, gaia: 0.80, carcer: 1.15,
    /* 암살자 */ crush: 1.00, viser: 1.10, darkknight: 0.85, shadow: 1.20, redhood: 1.10, reaper: 0.85, stardust: 0.90,
    /* 사냥꾼 */ press: 0.75, jade: 1.25, dark: 1.10, biomachine: 1.00, frost: 0.85, shining: 1.05, itrain: 1.10, grainger: 1.00, peg: 1.10
  }
};


/* ================================================================== */
/* ▼▼ league-news-config */
/* ================================================================== */
/* league-news-config.js — CONFIG.league · leagues(리그 목록) · news · trophies */

/* ---------- 리그 ----------
     6개 리그: 난이도(AI 팀 전술 수준)가 다릅니다. 전투 캐릭터 능력치 보정(bonus·시즌 성장)은 없습니다. 플레이어는 감독이 되어 리그의 팀 하나를 고릅니다.
     정규시즌 rounds 라운드 → 중간(midRound)에 MSI → 시즌 종료 후 플레이오프 → 월드 챔피언십. 국제대회는 리그별 상위 intlTeams 팀이 참가합니다. */
CONFIG.league = {
  teamCount: 8, rounds: 21, midRound: 10,            // 팀당 21경기 (7팀 × 3번씩)
  ptsWin: 3, ptsDraw: 1, ptsLoss: 0,
  playoffTeams: 5, intlTeams: 4,
  playoffRounds: ['와일드카드전', '3위전', '2위전', '결승'],      // 4·5위 → 3위 → 2위 → 1위(결승 대기)
  aiFavorites: 5,                                   // AI 팀이 선호하는 파이터 수
  roundNames: { 2: '결승', 4: '준결승', 8: '8강', 16: '16강', 32: '32강' },
  bestOf: { playoff: { 2: 3 }, msi: { 2: 3, 4: 3 }, worlds: { 2: 5, 4: 3 } },      // 대회별 라운드 크기(2=결승, 4=준결승)의 판 수. 2판 이상이면 피어리스(앞 세트에서 나온 파이터 사용 불가)
  playoffName: '플레이오프',
  intl: { msi: { name: 'MSI', full: '미드시즌 인비테이셔널', teams: 2, groups: 4 }, worlds: { name: '월드 챔피언십', full: '월드 챔피언십', teams: 4, groups: 6 } },   // teams 리그별 진출 팀 수 · groups 조 수(조 상위 2팀이 토너먼트 진출)
  cupRules: []
};
CONFIG.leagues = [
  { id: 'sea', name: '동남아', short: 'SEA', color: '#34d399', diff: 'easy', desc: '입문 리그. AI 팀의 전술이 단순합니다.',
    teams: ['방콕 나가', '자카르타 가루다', '마닐라 아길라', '쿠알라룸푸르 트윈', '싱가포르 머라이언', '하노이 롱', '호치민 사이공', '세부 코랄'] },
  { id: 'jp', name: '일본', short: 'JP', color: '#f472b6', diff: 'normal', desc: '균형 잡힌 AI. 점수와 시간을 보고 기조를 바꿉니다.',
    teams: ['도쿄 사쿠라', '오사카 쇼군', '교토 토리이', '요코하마 미나토', '나고야 샤치', '삿포로 유키', '후쿠오카 하카타', '센다이 다테'] },
  { id: 'na', name: '북미', short: 'NA', color: '#60a5fa', diff: 'normal', desc: '다양한 편성이 나오는 리그. 변수가 많습니다.',
    teams: ['로스앤젤레스 코멧', '뉴욕 타이탄', '시카고 윈드', '시애틀 레인', '토론토 노스', '댈러스 아웃로', '마이애미 플레어', '보스턴 패트리어트'] },
  { id: 'eu', name: '유럽', short: 'EU', color: '#a78bfa', diff: 'hard', desc: '적의 움직임을 읽고 보스를 가로채는 영리한 AI.',
    teams: ['베를린 발키리', '런던 나이츠', '파리 에클레르', '마드리드 솔라', '로마 센츄리온', '암스테르담 오션', '스톡홀름 아이스', '바르샤바 이글스'] },
  { id: 'cn', name: '중국', short: 'CN', color: '#f87171', diff: 'hard', desc: '전술이 날카로운 강팀들의 리그.',
    teams: ['상하이 드래곤즈', '베이징 피닉스', '광저우 타이거즈', '선전 사이버', '청두 판다 크루', '항저우 네오', '우한 썬더', '시안 레전드'] },
  { id: 'kr', name: '한국', short: 'KR', color: '#fbbf24', diff: 'master', desc: '최고 난이도. 편성을 읽고 승부수와 굳히기를 정확히 합니다.',
    teams: ['서울 아스트라', '부산 오로라', '인천 노바', '대구 베가', '광주 시리우스', '대전 퀘이사', '울산 헬리오스', '수원 스펙트라'] }
];
CONFIG.news = {
  analysis: {                                       // 경기 후 전투 분석 칼럼 (News.analysis)
    mode: 'chance',                                 // 'all' 내 경기 전부 · 'important' 중요 경기만 · 'chance' 중요 경기 + 일반 경기는 확률 · 'off' 끔
    chance: 0.4,                                    // mode 'chance' 일 때 일반 경기에서 생성될 확률
    bigDiff: 40,                                    // 최종 통제율 차가 이 값 이상이면 중요 경기 (플레이오프·MSI·월즈·서든데스는 항상 중요)
    fightSec: 10, fightMin: 3,                      // 한타 판정: 이 시간(초) 안에 처치가 이 수 이상
    leadGap: 20,                                    // 이 통제율 차(%p) 이상 앞섰다가/뒤졌다가 뒤집히면 '역전' 으로 서술
    slumpDeaths: 3, slumpShare: 0.2, slumpDeath: 0.15,   // 부진 판정: 데스 수 · 팀 기여도 하한 · 데스 1회당 기여도 감점
    tankShare: 0.4,                                 // 받은 피해가 팀 전체의 이 비율 이상이면 전열 서술
    rushDeaths: 3, deathsHigh: 6, ultLow: 1,        // 개인 지시 실패 데스 수 · 팀 데스 많음 · 궁극기 사용 적음 기준
    maxTactic: 2, maxTask: 2,                       // 전술 평가의 개인 지시 문장 수 · 다음 과제 문장 수
    counter: {                                      // 상성표: 키 역할이 값 역할들에게 유리 (밴픽 카운터 서술용)
      assassin: ['mage', 'hunter'], mage: ['hunter', 'warrior'], hunter: ['warrior', 'guardian'],
      warrior: ['guardian', 'assassin'], guardian: ['assassin', 'mage']
    }
  }
};
CONFIG.trophies = {
  league: { name: '리그 우승', icon: '🏆' },
  msi:    { name: 'MSI 우승', icon: '🥇' },
  worlds: { name: '월드 챔피언십 우승', icon: '👑' }
};


/* ================================================================== */
/* ▼▼ brain-config */
/* ================================================================== */
/* brain-config.js — CONFIG.brain */

/* ---------- 전투 AI 지능 단계 (프로게이머 C~S급) ----------
     파이터 개별 전투 AI 의 '판단력'입니다. 팀 전체는 teams[i].brain, 파이터별은 teams[i].brains[idx] 에 'C'|'B'|'A'|'S' 를 넣으면 됩니다. 기본은 default.
     chaseT: 도망가는 적을 따라잡지 못하고 쫓는 최대 시간(초)  leash: 쫓는 최대 거리  retreatHp: 이 체력 비율 아래면 즉시 후퇴·재정비
     ratio: 주변 적 전력 ÷ 아군 전력이 이 값을 넘으면 싸우지 않고 기다림(99=판단 안 함)  podRun: 체력이 낮을 때 이 거리 안의 힐팩이 있으면 교전 중에도 먹으러 감
     ensureBoss: 모두가 추격에 몰려도 보스 타이밍에는 한 명은 중앙으로  waitPod: 회복 장치가 다시 나올 때까지 기다렸다 회복 */
CONFIG.brain = {
  default: 'A',
  skillAI: {
    gW: 0.65, distDiv: 20, target: 2, targetFloor: 0.25, focus: 1.5, finish: 1, want: 3, exec: 4, stack: 2.5, back: 1.2, ccPen: 3, immune: 6,
    stackHold: 2, cdCap: 0.3, emergencyHp: 0.35, burstQ: 0.3, execNear: 0.3, escLo: 0.75, escHi: 0.5
  },
  /* 등급별 기본 행동. 등급 사이 격차는 일부러 작게 두었습니다(C급도 S급을 이길 수 있게).
     시험 결과 '무조건 조심스러운' 설정(열세 시 대기·이른 후퇴)은 승률이 오히려 낮아, 등급 차이를 소극성이 아닌 수집·회복·스킬 회전의 효율로 두었습니다.
     실제 차이는 아래 stat 의 세부 능력치(선수마다 다름)에서 생깁니다.
     chaseT/leash: 추격 시간·거리  retreatHp: 후퇴 체력비  ratio: 수적·전력 열세 허용 배율(클수록 무모)
     podRun: 교전 중 회복 장치로 달려가는 거리  ensureBoss: 보스 타이밍 놓치지 않기  waitPod: 회복 장치 대기
     skillPatience: 쿨타임이 돈 스킬을 '더 좋은 순간'을 기다리는 시간(초) — 짧을수록 스킬 회전이 빠릅니다(시험 결과 빠를수록 유리)
     recastHold: 재시전을 기다리는 신중함(초) */
  levels: {
    C: { name: 'C급', desc: '오래 쫓다가 보스 타이밍을 놓치기 쉽고, 스킬 타이밍이 늦습니다.',
         chaseT: 8, leash: 48, retreatHp: 0.21, ratio: 3.4, podRun: 16, ensureBoss: false, waitPod: false, skillPatience: 2.4, recastHold: 0.9 },
    B: { name: 'B급', desc: '적당히 쫓다 돌아오고, 힐팩을 가끔 챙깁니다.',
         chaseT: 7, leash: 44, retreatHp: 0.22, ratio: 3.4, podRun: 28, ensureBoss: false, waitPod: false, skillPatience: 2.0, recastHold: 0.95 },
    A: { name: 'A급', desc: '보스 타이밍을 챙기고, 스킬을 비교적 빠르게 돌립니다.',
         chaseT: 6, leash: 40, retreatHp: 0.22, ratio: 3.4, podRun: 40, ensureBoss: true, waitPod: false, skillPatience: 1.6, recastHold: 1.0 },
    S: { name: 'S급', desc: '보스 타이밍과 회복 장치를 놓치지 않고, 스킬을 쿨이 돌자마자 씁니다.',
         chaseT: 5.5, leash: 38, retreatHp: 0.23, ratio: 3.4, podRun: 50, ensureBoss: true, waitPod: true, skillPatience: 1.3, recastHold: 1.1 }
  },
  /* 선수 세부 능력치 → 전투 행동 보정.
     능력치 값을 (값 - center) / range 로 -1~+1 로 바꾼 뒤, 아래 항목을 [행동값, 'mul'(곱: 1 + k*n) | 'add'(더하기: k*n), k] 로 적용합니다.
     항목을 고치거나 추가하면 자동 반영됩니다. defaults 는 등급 값에 없는 행동의 기본값입니다. */
  stat: {
    center: 65, range: 35,
    defaults: { finish: 0, assist: 0, whiff: 0.07, dodge: 0.08, ultWait: 6, retargetMul: 1, moodGuard: 0 },
    whiffKinds: ['nuke', 'pierce', 'aoe', 'charge'],          // 스킬샷 정확도가 영향을 주는 스킬 종류 (대상이 있는 공격 스킬)
    limits: { finish: [0, 0.4], assist: [0, 0.3], retreatHp: [0.1, 0.55], ratio: [1.05, 6], leash: [18, 80], chaseT: [1.2, 14], podRun: [0, 90], skillPatience: [0.5, 4], recastHold: [0.3, 1.6], whiff: [0, 0.22], ultWait: [2.5, 12], retargetMul: [0.5, 1.5], moodGuard: [-0.25, 0.4] },
    fx: {
      judge:  [['chaseT', 'mul', -0.12], ['skillPatience', 'add', -0.4]],
      posn:   [['retreatHp', 'add', 0.04]],
      obj:    [['podRun', 'mul', 0.15]],
      team:   [['assist', 'add', 0.15]],
      react:  [['retargetMul', 'mul', -0.25]],
      aim:    [['whiff', 'add', -0.11]],
      ult:    [['ultWait', 'add', -3]],
      fight:  [['finish', 'add', 0.25]],
      clutch: [['moodGuard', 'add', 0.4]]
    },
    objHi: 75, objLo: 40,
    dg: { reach: 55, reachJ: 0.3, reachO: 0.15, base: 3.2, val: 1, dist: 40, margin: 0.6, marginJ: 0.5, hold: 2.5, cool: 3, guardR: 22, guardPen: 1.0, contest: 1.0, race: 0.6, hitSec: 1, holdOdds: 1.2, oddsStay: 0.75, gain0: 0.4, gainNeed: 0.9, gainMin: 0.1, gainMax: 1.6, stayNeed: 0, contestNeed: 0.8,   /* 교전 중 코어 가치 = clamp(gain0 + 점수필요도×gainNeed, gainMin, gainMax) · 뒤질수록 싸움 가치를 stayNeed 비율만큼 깎음 · contestNeed 뒤질수록 적이 있는 코어도 노리는 허용치(contest)를 이 비율만큼 키움. 시뮬 테스트상 contestNeed 만 효과가 있었음 */
  openStay: 1.2, avoidStay: 1.2, aggroWin: 4, winLim: 0.35, needLim: 0.3, depMargin: 0.8, depMarginJ: 0.5, needDep: 1.4, flipDep: 2, distPen: 0.03, distPenO: 0.3, carryW: 0.35, senseO: 0.35, foeJ: 10, mateR: 8, noise: 0.4, biasSec: 2, safeP: 6, stale: 1.5, extend: 4 },
    sit: { refresh: 0.6, refreshR: 0.4, noise: 0.35, ultW: 0.25, respawn: 0.22, winSec: 4, open: 0.28, avoid: 0.28, openJ: 0.35, needBase: 2, needLeft: 4, needC: 0.3 }
  }
};


/* ================================================================== */
/* ▼▼ club-economy-config */
/* ================================================================== */
/* club-economy-config.js — CONFIG.pro(선수) · sponsor · fans · club(구단) · challenges(도전과제) · facility(구장) */

/* ---------- 프로게이머 / 구단 ----------
     등급(C~S)은 전투 AI 지능 단계(CONFIG.brain)와 같습니다. 1번/2번/3번 라인업 = 첫째/둘째/셋째 픽 파이터를 맡는 선수 */
CONFIG.pro = {
  grades: {
    C: { name: 'C급', color: '#94a3b8', salary: [200, 420],   ovr: [32, 50] },
    B: { name: 'B급', color: '#60a5fa', salary: [500, 1000],  ovr: [51, 65] },
    A: { name: 'A급', color: '#c084fc', salary: [1700, 3100], ovr: [66, 80] },
    S: { name: 'S급', color: '#fbbf24', salary: [4400, 7200], ovr: [81, 92] }
  },
  /* 잠재력(pot): 나이별 ovr 위 여유폭. gemChance 확률로 gemMul 배 '대형 유망주'. premium: pot 이 ovr 보다 1 높을 때마다 연봉 가산(최대 premiumMax) */
  potential: {
    gap: [[19, [8, 22]], [21, [5, 16]], [23, [3, 11]], [25, [1, 6]], [27, [0, 3]], [99, [0, 1]]],
    gemChance: 0.1, gemMul: 1.5, cap: 99, premium: 0.008, premiumMax: 0.25,
    /* 전설의 원석: 낮은 등급(grades)의 어린(maxAge 이하) 선수가 chance 확률로 S급 수준 잠재력(pot 범위)을 갖고 태어남. growMul = 성장 가속 배율 */
    legend: { chance: 0.02, grades: ['C', 'B'], maxAge: 21, pot: [86, 94], growMul: 1.8 }
  },
  /* 시즌 성장: age 는 [최대나이, [최소, 최대]] 구간. 출전 비율·팀 순위·멘탈이 성장폭을 조정하고, 성장은 pot 을 넘지 못합니다. 승급은 매우 드뭅니다 */
  growth: {
    age: [[19, [2, 5]], [22, [1, 4]], [25, [0, 2]], [29, [0, 1]], [32, [-1, 0]], [99, [-2, -1]]],
    seasonsToReveal: 2,
    playHi: 0.6, playHiMul: 1.25, playLo: 0.2, playLoMul: 0.45,
    rankTop: 4, rankTopMul: 1.1, rankLow: 9, rankLowMul: 0.85, mentalHi: 80, mentalHiMul: 1.1,
    promoteMargin: 3, promoteChance: 0.25
  },
  /* 성장 유형(arc): 선수마다 랜덤 배정. w=가중치, shift=나이 곡선 이동(+면 일찍 꺾임, -면 늦게 꺾임), up/down=성장·하락 배율, vol=시즌마다 ±흔들림,
     potMul=잠재 여유폭 배율, spikes=[{ages:[최소,최대], chance, d:[최소,최대]}] 시즌마다 확률로 터지는 급성장/급락. 선수 개인 편차(shx ±2)가 추가로 붙어 유형 조합이 매우 다양해집니다 */
  arcs: [
    { id: 'steady',    name: '정석형',     icon: '📈', w: 26, shift: 0,  up: 1,   down: 1,   vol: 0,   potMul: 1,   spikes: [], desc: '나이에 맞게 무난하게 성장하고 하락합니다.' },
    { id: 'prodigy',   name: '천재 소년',   icon: '🌟', w: 6,  shift: 3,  up: 1.4, down: 1.1, vol: 0.3, potMul: 1.3, spikes: [], desc: '빠르게 성장하지만 일찍 정점을 찍고 내려옵니다.' },
    { id: 'late',      name: '대기만성',   icon: '🌱', w: 8,  shift: -4, up: 1.1, down: 0.7, vol: 0.2, potMul: 1.2, spikes: [], desc: '늦게 피어 오래 정점을 유지합니다.' },
    { id: 'flash',     name: '반짝 스타',   icon: '⚡', w: 6,  shift: 4,  up: 1,   down: 1.2, vol: 0.5, potMul: 1.4, spikes: [{ ages: [18, 23], chance: 0.45, d: [3, 6] }, { ages: [25, 40], chance: 0.5, d: [-4, -2] }], desc: '어린 나이에 폭발하지만 오래가지 못합니다.' },
    { id: 'iron',      name: '철인',       icon: '🛡️', w: 8,  shift: -5, up: 0.9, down: 0.5, vol: 0,   potMul: 0.9, spikes: [], desc: '나이를 먹어도 거의 떨어지지 않습니다.' },
    { id: 'fragile',   name: '유리몸',     icon: '💔', w: 6,  shift: 3,  up: 1,   down: 1.6, vol: 0.8, potMul: 1,   spikes: [], desc: '피로가 쌓이면 빠르게 무너집니다.' },
    { id: 'roller',    name: '롤러코스터',  icon: '🎢', w: 8,  shift: 0,  up: 1,   down: 1,   vol: 2.6, potMul: 1.1, spikes: [], desc: '시즌마다 성적 기복이 큽니다.' },
    { id: 'grinder',   name: '노력파',     icon: '💪', w: 8,  shift: -1, up: 1.2, down: 0.8, vol: 0,   potMul: 1,   spikes: [], desc: '꾸준히 뛰면 끝까지 성장합니다.' },
    { id: 'plateau',   name: '조기 정체',   icon: '🧱', w: 6,  shift: 0,  up: 0.5, down: 0.6, vol: 0,   potMul: 0.6, spikes: [], desc: '성장 폭이 작은 대신 안정적입니다.' },
    { id: 'comeback',  name: '부활형',     icon: '🔥', w: 5,  shift: 0,  up: 1,   down: 1,   vol: 0.4, potMul: 1,   spikes: [{ ages: [26, 34], chance: 0.3, d: [2, 4] }], desc: '전성기가 지난 뒤 부활하기도 합니다.' },
    { id: 'vet',       name: '노련미',     icon: '🎖️', w: 6,  shift: -3, up: 1,   down: 0.6, vol: 0,   potMul: 0.9, spikes: [], desc: '경험으로 버티며 천천히 하락합니다.' },
    { id: 'bloom',     name: '늦깎이 폭발', icon: '💥', w: 4,  shift: -2, up: 1,   down: 0.9, vol: 0.4, potMul: 1.1, spikes: [{ ages: [23, 29], chance: 0.3, d: [3, 6] }], desc: '어느 시즌 갑자기 한 단계 도약합니다.' }
  ],
  /* 선수 만족도: 출전 · 팀 성적 · 연봉 대우 · 성장 · 성향. 재계약 거부 / 이적 요구 기준 */
  morale: {
    base: 58, play: 50, team: 20, pay: 45, payMin: -14, payMax: 12, title: 8, growth: 3, growthMax: 8, trouble: 6,
    refuseBelow: 36, demandBelow: 22, demandChance: 0.35, demandMax: 1, demandFeeMul: 1.0,
    benchFloor: 8, recover: 0.5, recoverStep: 3, recoverMax: 16
  },
  /* 재계약: 정규 시즌 midFrac(0.5=중반) 이후부터 가능 · 계약 기간 선택 범위(년) · 거부당하면 cooldown 라운드 뒤 재시도 가능 · 거부 확률 상한 */
  renew: { midFrac: 0.5, years: [2, 5], cooldown: 3, maxRefuse: 0.7 },
  styles: [ { id: 'balanced', name: '균형형' }, { id: 'capture', name: '힐 장악형' }, { id: 'slay', name: '교전형' }, { id: 'objective', name: '오브젝트형' }, { id: 'defend', name: '수비형' } ],
  contract: [1, 3],
  /* 세부 능력치 (선수 카드 뒷면). 항목을 추가/삭제하려면 이 목록만 고치면 자동 반영됩니다 */
  skills: [
    { id: 'aim',    name: '스킬샷 정확도', icon: '🎯', desc: '움직이는 상대의 방향을 읽고 미리 쏘는 예측력이 올라갑니다 (스킬은 항상 나가고, 상대 회피 능력과 겨룹니다)' },
    { id: 'judge',  name: '판단력',        icon: '🧠', desc: '전력·점수·위험을 정확히 읽습니다 — 제출 vs 교전 비교, 한타 개시·회피, 보스 개입 여부, 고립 운반자 추격 판단' },
    { id: 'fight',  name: '교전 능력',     icon: '⚔️', desc: '체력이 깎인 적을 놓치지 않고 마무리합니다(캐릭터 능력치에는 영향 없음)' },
    { id: 'react',  name: '반응속도',      icon: '⚡', desc: '상황을 다시 읽는 주기와 목표 전환 속도 — 팀 판단 갱신과 지시 변화에 빠르게 반응합니다' },
    { id: 'posn',   name: '포지셔닝',      icon: '📍', desc: '위험해지기 전에 물러나는 기준과 제출 중 이탈 시점 — 높을수록 일찍 빠지고, 전열 뒤 간격과 우회 폭도 정교합니다' },
    { id: 'ult',    name: '궁극기 운용',   icon: '💥', desc: '궁극기를 좋은 때를 기다리지 않고 더 일찍 씁니다' },
    { id: 'obj',    name: '오브젝트·회복', icon: '🚩', desc: '코어를 더 멀리서 찾고 제출 타이밍을 잘 잡으며, 보스·힐팩도 놓치지 않습니다' },
    { id: 'team',   name: '팀워크',        icon: '🤝', desc: '아군 위치·전력을 넓게 읽고 한타 전 집결, 집중 공격, 궁 연계, 회복팩 순환, 호위를 함께 합니다' },
    { id: 'clutch', name: '클러치·침착성', icon: '🧊', desc: '점수가 밀릴 때 더 빨리 승부수를 던지고 급한 순간에도 성급해지지 않으며, 낮은 폼·멘탈의 악영향을 줄여줍니다' }
  ],
  /* 교전 스타일: 선수 본인 평균 대비 강점이 가중합으로 가장 크게 나타나는 쪽으로 자동 결정 */
  engage: [
    { id: 'initiator', name: '선제 돌입형', desc: '먼저 파고들어 교전을 엽니다', w: { fight: 0.5, react: 0.3, clutch: 0.2 } },
    { id: 'counter',   name: '카운터형',    desc: '상대 진입을 받아치는 데 능합니다', w: { judge: 0.45, posn: 0.3, react: 0.25 } },
    { id: 'poke',      name: '견제·포킹형', desc: '거리를 두고 스킬로 체력을 깎습니다', w: { aim: 0.55, posn: 0.3, judge: 0.15 } },
    { id: 'safe',      name: '안정 교전형', desc: '아군과 보조를 맞추며 손해를 피합니다', w: { team: 0.4, judge: 0.3, posn: 0.3 } },
    { id: 'allin',     name: '올인 돌격형', desc: '궁극기와 함께 승부를 거는 공격형입니다', w: { fight: 0.4, ult: 0.4, clutch: 0.3, judge: -0.1 } }
  ],
  /* 희귀도: 모든 능력치가 perfectMin 이상이면 '완벽한 재능', 평균이 aceAvg 이상이면 '에이스'. perfectChance 는 등급별 완벽 재능 확률 */
  rarity: { perfectMin: 86, aceAvg: 88 },
  skillGen: { perfectChance: { S: 0.015, A: 0, B: 0, C: 0 }, specialistChance: 0.15 },     // 완벽한 재능은 S급 중 1.5%만 / 특화 재능은 전 등급 15%
  aiMix: { easy: { C: 0.55, B: 0.4, A: 0.05, S: 0 }, normal: { C: 0.3, B: 0.45, A: 0.22, S: 0.03 }, hard: { C: 0.1, B: 0.4, A: 0.4, S: 0.1 }, master: { C: 0.03, B: 0.27, A: 0.5, S: 0.2 } },
  /* 시장: 등급이 높을수록 이적료·계약금·재계약금 배율이 커집니다. faMix = 난이도별 FA 등급 분포, faMaxS = FA 시장에 동시에 나오는 S급 상한 */
  market: {
    faSize: 16, listedSize: 6, refreshRounds: 6,
    feeMul: { C: [1.3, 2.0], B: [1.5, 2.4], A: [1.9, 3.0], S: [2.4, 3.8] },
    signMul: { C: 0.3, B: 0.4, A: 0.55, S: 0.8 },
    sellMul: { C: 0.9, B: 1.1, A: 1.4, S: 1.8 }, sellMinRoster: 3, sellMax: 2,   /* 판매가 = 시장 연봉 × sellMul / 선수단 최소 인원 / 시즌당 판매 상한(0=무제한) */
    releaseMul: 0.5, renewMul: { C: 0.25, B: 0.3, A: 0.4, S: 0.5 }, renewRaise: 0.02, renewMarket: 0.85,
    faMix: { easy: { C: 0.55, B: 0.4, A: 0.05, S: 0.0 }, normal: { C: 0.4, B: 0.38, A: 0.19, S: 0.03 }, hard: { C: 0.22, B: 0.38, A: 0.3, S: 0.1 }, master: { C: 0.12, B: 0.33, A: 0.38, S: 0.17 } },
    faMaxS: { easy: 0, normal: 1, hard: 1, master: 2 }
  },
  names: {
    nick: ['Vex', 'Noir', 'Rin', 'Kairos', 'Mizu', 'Hana', 'Zephyr', 'Lumi', 'Orca', 'Draco', 'Nova', 'Echo', 'Jett', 'Kuro', 'Sora', 'Ryu', 'Blitz', 'Cipher', 'Dusk', 'Ember', 'Frost', 'Glitch', 'Haze', 'Iris', 'Jinx', 'Kite', 'Lynx', 'Mako', 'Nyx', 'Onyx', 'Pixel', 'Quill', 'Raze', 'Sable', 'Talon', 'Umbra', 'Volt', 'Wisp', 'Xeno', 'Yuki', 'Zero', '하늘', '새벽', '라온', '도윤', '시우', '바람', '하랑', '이든', '로아', '태오', '아린', '단비', '누리', '한결', '보람', '가온', '다온'],
    tail: ['Jr', 'X', '7', '99'],
    sur: ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'],
    given: ['민준', '서준', '도윤', '시우', '주원', '하준', '지호', '준우', '현우', '예준', '건우', '우진', '선우', '지훈', '승현', '유찬', '태윤', '은우', '이안', '정우'],
    nation: {
      kr:  { nick: ['Haneul', 'Baram', 'Dokkaebi', 'Sunwoo', 'Byeol', 'Mirae', 'Hwarang', 'Seol', 'Garam', 'Nuri'] },
      jp:  { nick: ['Kaze', 'Tsuki', 'Hayate', 'Shinobi', 'Kitsune', 'Sakura', 'Raiden', 'Yuki', 'Ronin', 'Akatsuki'],
             sur: ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤'], given: ['蓮', '翔', '大和', '陽翔', '悠真', '颯太', '湊', '樹', '拓海', '蒼'] },
      cn:  { nick: ['Longwei', 'Xingyao', 'Tianlang', 'Feiyan', 'Baihu', 'Qilin', 'Yunfei', 'Mochen', 'Zhanlu', 'Fenghuang'],
             sur: ['王', '李', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴'], given: ['浩然', '子轩', '宇航', '思远', '俊杰', '梓睿', '天宇', '明哲', '博文', '嘉豪'] },
      sea: { nick: ['Naga', 'Garuda', 'Harimau', 'Bayan', 'Kris', 'Lotus', 'Mekong', 'Typhoon', 'Rimau', 'Surya'],
             sur: ['Nguyen', 'Tran', 'Le', 'Pham', 'Somchai', 'Wong', 'Santos', 'Tan', 'Lim', 'Reyes'], given: ['Minh', 'Anh', 'Duc', 'Bao', 'Khoa', 'Arif', 'Rizky', 'Nattapon', 'Jericho', 'Kai'] },
      na:  { nick: ['Maverick', 'Ranger', 'Outlaw', 'Rocket', 'Stetson', 'Titan', 'Hawk', 'Bronco', 'Rebel', 'Ghost'],
             sur: ['Smith', 'Johnson', 'Miller', 'Davis', 'Garcia', 'Martinez', 'Anderson', 'Taylor', 'Moore', 'Clark'], given: ['Ethan', 'Mason', 'Logan', 'Noah', 'Tyler', 'Jordan', 'Caleb', 'Ryan', 'Diego', 'Austin'] },
      eu:  { nick: ['Viking', 'Valkyrie', 'Baron', 'Rapier', 'Sigurd', 'Aegis', 'Fjord', 'Gallus', 'Nordic', 'Templar'],
             sur: ['Müller', 'Jensen', 'Kowalski', 'Rossi', 'Novak', 'Dubois', 'Larsen', 'Silva', 'Ivanov', 'Andersson'], given: ['Lukas', 'Mikkel', 'Jan', 'Marco', 'Pierre', 'Erik', 'Tomas', 'Luca', 'Henrik', 'Matteo'] }
    },
    leagueMix: {
      kr:  { kr: 0.9, cn: 0.05, sea: 0.03, jp: 0.02 },
      cn:  { cn: 1 },
      jp:  { jp: 0.84, kr: 0.12, cn: 0.04 },
      sea: { sea: 0.62, kr: 0.2, jp: 0.06, cn: 0.06, na: 0.03, eu: 0.03 },
      na:  { na: 0.5, kr: 0.22, eu: 0.12, cn: 0.1, sea: 0.06 },
      eu:  { eu: 0.45, kr: 0.2, na: 0.12, cn: 0.15, sea: 0.04, jp: 0.04 }
    },
    foreignMax: { kr: 1, cn: 0, jp: 1, sea: 2, na: 2, eu: 2 }
  }
};
/* 스폰서/광고: 평판이 높을수록 제안 확률·금액↑. 수락 시 즉시 입금 */
CONFIG.sponsor = {
  minRep: 55,                 // 이 미만이면 제안 안 옴
  cooldownRounds: 3,          // 제안/계약 후 최소 간격(라운드)
  chance: [                   // 평판 구간별 제안 확률
    { rep: 55, p: 0.18 },
    { rep: 70, p: 0.32 },
    { rep: 85, p: 0.48 }
  ],
  // 금액 = base * leagueMul * tierMul * (0.85~1.15 랜덤)
  base: 600,
  tierMul: [
    { rep: 55, mul: 1.0, label: '소형 광고' },
    { rep: 70, mul: 1.8, label: '공식 스폰서' },
    { rep: 85, mul: 3.0, label: '메인 스폰서' }
  ],
  leagueMul: { easy: 0.85, normal: 1, hard: 1.15, master: 1.3 },
  brands: [
    '네뷸라 에너지', '오비트 기어', '퀀텀칩', '스타링크 모바일', '코스믹 드링크',
    '갤럭시 뱅크', '하이퍼카 코리아', '루나 스포츠', '에이펙스 헤드셋', '보이드 스트리밍'
  ]
};
/* 팬 · 티켓 수입 · 평판 증감 (코드는 이 값을 읽기만 합니다) */
CONFIG.fans = {
  start: [1200, 2000, 3200, 5000, 8000],            // 구단 등급 1~5 시작 팬 수
  leagueMul: { easy: 0.6, normal: 1, hard: 1.6, master: 2.5 },
  floor: 300, floorPeak: 0.5,                        // 팬 최소값 = max(floor, 역대 최고 × floorPeak)
  carryRep: 0.3,                                     // 커리어 이동 시 평판 100 기준 최대 가산 비율
  repCapDiv: 200,                                    // 팬 최댓값 = 수용 인원 × (1 + 평판 / repCapDiv)
  minDelta: 50,                                      // 변동이 있을 때 최소 증감 인원
  win: { min: 0.015, max: 0.03, upset: 0.01, streakAt: 3, streak: 0.005 },
  loss: { min: 0.003, max: 0.008, none: 0.4, streakAt: 3, streakMul: 1.3, cap: 0.012 },
  draw: { min: 0, max: 0.005 },
  tour: { min: 0.03, max: 0.06 },                    // 플레이오프·MSI·월드 승리
  title: { league: 0.12, msi: 0.10, worlds: 0.20 },  // 우승 보너스
  season: { bottom: 2, bottomPct: -0.02, top: 3, topPct: 0.02 },
  stadium: { easy: 6000, normal: 12000, hard: 20000, master: 32000 },
  mob: { base: 0.55, form: 0.35, recent: 5 },        // 동원율 = base + form × 최근 recent경기 승률
  unit: { easy: 2.25, normal: 2.25, hard: 2.1, master: 1.875 },   // 관중 100명당 크레딧
  kindMul: { league: 1, playoff: 1.5, msi: 1.8, worlds: 2.5 },
  rep: { winMul: 1.5, lossMul: 0.5, lossNone: 0.35, titleMul: 1.5 }
};
CONFIG.club = {
  currency: '크레딧', maxRoster: 10,      /* 선수단 최대 인원(벤치 포함) — 셀러리캡은 선발 3명에게만 적용 */
  /* 셀러리캡: 라인업 선발 3명의 '캡 반영 연봉' 합 상한 (벤치 선수는 캡과 무관, 이적료·계약금은 자금에서 별도). 초과 시 선발 배치·재계약·이동 승계 불가 */
  cap: { easy: 5200, normal: 8200, hard: 11500, master: 15500 },
  /* 캡 운영: 같은 리그에 머무는 동안 성적·수입에 따라 매 시즌 정산 때 성장(maxGrow 또는 다음 단계 캡 × nextRatio 까지).
     재계약(자기 선수)만 소프트캡을 hardOver 비율까지 넘길 수 있고, 초과분에는 시즌 평균 연봉 기준 tax 비율의 사치세. 시즌 평균 연봉이 하한(floor)보다 낮으면 부족분 × floorPen 벌금(floorGrace 시즌 유예) */
  capRule: {
    maxGrow: 0.3, nextRatio: 0.9, maxStep: 0.08,
    step: { base: 0.02, top: 0.015, topRank: 4, league: 0.03, msi: 0.01, worlds: 0.02 },
    revW: 0.15, revMin: -0.01, revMax: 0.03, refUp: 1.1,
    hardOver: 0.15, tax: 0.5, floor: 0.4, floorPen: 0.5, floorGrace: 1,
    tenure: { perSeason: 0.08, max: 0.4 }      /* 장기 보유 감면: 한 구단에서 보낸 시즌마다 캡 반영 연봉이 perSeason 만큼 줄어듦(최대 max). 실제 지급 연봉은 그대로 */
  },
  startSize: 5,
  godStart: 0,                                   // 새 커리어 시작 시 내 팀에 배정되는 SSS급 시험용 선수 수 (0이면 끔, 5면 역할군별 1명씩)
  startMix: { easy: { C: 0.7, B: 0.3, A: 0, S: 0 }, normal: { C: 0.55, B: 0.4, A: 0.05, S: 0 }, hard: { C: 0.4, B: 0.5, A: 0.1, S: 0 }, master: { C: 0.3, B: 0.55, A: 0.15, S: 0 } },
  startLeagues: ['sea', 'jp', 'na'],            // 새 커리어를 처음 시작할 수 있는 리그
  /* 이동 시 승계: 최대 max 명, 선수당 연봉 × feeMul 비용(새 구단 자금에서). 기존 자금의 fundsKeep 비율을 이월(새 시작 자금의 keepCap 배까지) */
  carry: { max: 3, feeMul: 0.3, fundsKeep: 1, keepCap: 99 },
  /* 승격 조건 없음: 스카웃 제안이 온 팀이면 어느 리그든(단계 제한 없이) 갈 수 있습니다. order = 리그 순서(낮음→높음), 아래 값은 요구 없음(0)으로 둔 상태 */
  promotion: {
    order: ['sea', 'jp', 'na', 'eu', 'cn', 'kr'], maxStep: 99, rank: 99,
    req: { normal: { avgOvr: 0, minA: 0, funds: 0 }, hard: { avgOvr: 0, minA: 0, funds: 0 }, master: { avgOvr: 0, minA: 0, funds: 0 } }
  },
  startFunds: { easy: 5200, normal: 6000, hard: 7500, master: 9000 },
  /* 구단주 지급액 배율: 시작 선수단 연봉(리그 수준별 AI 등급 분포)과 4위 기준 수지가 맞도록 조정 */
  owner: { base: 4800, rank: [3900, 3000, 2250, 1500, 900, 520, 300, 150], trophy: { league: 3000, msi: 2250, worlds: 5250 },
    winPay: { league: 300, playoff: 800, msi: 1000, worlds: 1800 },        // 경기 승리 수당 (승리할 때마다, 리그 난이도 배율 적용)
    champPay: { league: 15000, msi: 20000, worlds: 50000 },                // 대회 우승 즉시 상금 (시즌 정산의 우승 보너스와 별도, 리그 난이도 배율 적용)
    leagueMul: { easy: 1, normal: 1.55, hard: 2.5, master: 3 } },
  goals: {
    bonusMul: 0.35, successRep: 5, failRep: -4,
    pools: {
      easy: [
        { id: 'e_rank6', type: 'rank', target: 6, label: '정규시즌 6위 이내', desc: '구단주: "중위권은 지켜 주세요."', bonusMul: 0.25 },
        { id: 'e_wins11', type: 'wins', target: 8, label: '정규시즌 8승 이상', desc: '구단주: "5할 승률은 기대합니다."', bonusMul: 0.25 },
        { id: 'e_playoff', type: 'playoff', target: 5, label: '플레이오프 진출', desc: '구단주: "포스트시즌 무대를 보고 싶습니다."', bonusMul: 0.3 },
        { id: 'e_msi', type: 'msi', target: 2, label: 'MSI 진출', desc: '구단주: "국제 무대에 우리 이름을 올립시다."', bonusMul: 0.45 },
        { id: 'e_funds', type: 'fundsUp', target: 1200, label: '구단 자금 +1,200 크레딧', desc: '구단주: "적자 없이 살림을 불려 주세요."', bonusMul: 0.3 },
        { id: 'e_grade', type: 'grade', grade: 'A', target: 1, label: 'A급 이상 선수 1명 보유', desc: '구단주: "간판 선수가 필요합니다."', bonusMul: 0.3 },
        { id: 'e_import', type: 'import', target: 1, label: '외국인 용병 1명 라인업 기용', desc: '구단주: "해외 선수의 경험을 들여오세요."', bonusMul: 0.3 }
      ],
      normal: [
        { id: 'n_rank5', type: 'rank', target: 5, label: '정규시즌 5위 이내', desc: '구단주: "상위권 경쟁에 끼어야 합니다."', bonusMul: 0.3 },
        { id: 'n_wins13', type: 'wins', target: 10, label: '정규시즌 10승 이상', desc: '구단주: "승률 5할 5푼을 요구합니다."', bonusMul: 0.3 },
        { id: 'n_msi', type: 'msi', target: 2, label: 'MSI 진출', desc: '구단주: "전반기를 2위 안에서 마치세요."', bonusMul: 0.5 },
        { id: 'n_po', type: 'playoff_win', target: 1, label: '플레이오프 우승', desc: '구단주: "우승컵이 필요합니다."', bonusMul: 0.8 },
        { id: 'n_funds', type: 'fundsUp', target: 2000, label: '구단 자금 +2,000 크레딧', desc: '구단주: "흑자 경영을 부탁합니다."', bonusMul: 0.3 },
        { id: 'n_grade', type: 'grade', grade: 'A', target: 2, label: 'A급 이상 선수 2명 보유', desc: '구단주: "투자 가치가 있는 선수단을 만드세요."', bonusMul: 0.4 },
        { id: 'n_home', type: 'homegrown', target: 3, label: '라인업 전원 현지 선수', desc: '구단주: "우리 지역 선수로 팬을 모읍시다."', bonusMul: 0.35 },
        { id: 'n_import', type: 'import', target: 1, label: '외국인 용병 1명 라인업 기용', desc: '구단주: "용병 카드를 써 보세요."', bonusMul: 0.3 }
      ],
      hard: [
        { id: 'h_rank4', type: 'rank', target: 4, label: '정규시즌 4위 이내', desc: '구단주: "플레이오프 상위 시드가 목표입니다."', bonusMul: 0.4 },
        { id: 'h_wins15', type: 'wins', target: 11, label: '정규시즌 11승 이상', desc: '구단주: "압도적인 승률을 보여 주세요."', bonusMul: 0.4 },
        { id: 'h_msi', type: 'msi', target: 2, label: 'MSI 진출', desc: '구단주: "국제 무대는 필수입니다."', bonusMul: 0.55 },
        { id: 'h_po', type: 'playoff_win', target: 1, label: '플레이오프 우승', desc: '구단주: "리그 정상에 서세요."', bonusMul: 0.8 },
        { id: 'h_worlds', type: 'worlds', target: 4, label: '월드 챔피언십 진출', desc: '구단주: "월드 무대에 우리 팀이 있어야 합니다."', bonusMul: 0.6 },
        { id: 'h_funds', type: 'fundsUp', target: 3000, label: '구단 자금 +3,000 크레딧', desc: '구단주: "수익 구조를 개선하세요."', bonusMul: 0.35 },
        { id: 'h_grade', type: 'grade', grade: 'S', target: 1, label: 'S급 선수 1명 보유', desc: '구단주: "리그를 대표할 슈퍼스타가 필요합니다."', bonusMul: 0.5 },
        { id: 'h_home', type: 'homegrown', target: 3, label: '라인업 전원 현지 선수', desc: '구단주: "토종 라인업으로 승부합시다."', bonusMul: 0.35 },
        { id: 'h_import', type: 'import', target: 1, label: '외국인 용병 1명 라인업 기용', desc: '구단주: "해외 스타를 영입해 보세요."', bonusMul: 0.3 }
      ],
      master: [
        { id: 'm_rank3', type: 'rank', target: 3, label: '정규시즌 3위 이내', desc: '구단주: "최상위권만 인정합니다."', bonusMul: 0.5 },
        { id: 'm_wins16', type: 'wins', target: 12, label: '정규시즌 12승 이상', desc: '구단주: "한국 리그의 자존심을 지키세요."', bonusMul: 0.45 },
        { id: 'm_msi', type: 'msi', target: 2, label: 'MSI 진출', desc: '구단주: "전반기 2위 안은 기본입니다."', bonusMul: 0.6 },
        { id: 'm_po', type: 'playoff_win', target: 1, label: '플레이오프 우승', desc: '구단주: "우승 외에는 의미가 없습니다."', bonusMul: 0.9 },
        { id: 'm_worlds', type: 'worlds', target: 4, label: '월드 챔피언십 진출', desc: '구단주: "세계 무대에서 증명하세요."', bonusMul: 0.7 },
        { id: 'm_funds', type: 'fundsUp', target: 4500, label: '구단 자금 +4,500 크레딧', desc: '구단주: "성적과 수익을 모두 잡으세요."', bonusMul: 0.4 },
        { id: 'm_grade', type: 'grade', grade: 'S', target: 2, label: 'S급 선수 2명 보유', desc: '구단주: "최고 선수들로 라인업을 채우세요."', bonusMul: 0.6 },
        { id: 'm_home', type: 'homegrown', target: 3, label: '라인업 전원 현지 선수', desc: '구단주: "한국인 라인업으로 팬심을 얻읍시다."', bonusMul: 0.4 }
      ]
    }
  }
};
/* 도전과제: 시리즈별 단계(tiers). 달성한 단계 + 다음 단계 하나만 보이고, 단계는 계속 이어집니다.
     id 는 기본 '시리즈id_n' (기존 저장 호환용으로 id 를 직접 지정한 단계도 있음) */
CONFIG.challenges = [
  { id: 'wins', icon: '⚔️', type: 'wins', desc: n => `통산 ${n}승 달성`, tiers: [
    { n: 1, id: 'first_win', icon: '🌱', name: '첫 승리', reward: 300 }, { n: 5, name: '초보 감독', reward: 400 },
    { n: 10, id: 'wins_10', name: '신예 감독', reward: 500 }, { n: 25, name: '중견 감독', reward: 900 },
    { n: 50, id: 'wins_50', icon: '🛡️', name: '베테랑 감독', reward: 1500 }, { n: 100, name: '백전노장', reward: 2500 },
    { n: 150, id: 'wins_150', icon: '🏛️', name: '명장', reward: 4000 }, { n: 250, name: '전설의 감독', reward: 6000 },
    { n: 500, name: '불멸의 감독', reward: 10000 }, { n: 1000, name: '승리의 화신', reward: 20000 } ] },
  { id: 'streak', icon: '🔥', type: 'streak', desc: n => `${n}연승 달성`, tiers: [
    { n: 3, name: '3연승', reward: 400 }, { n: 5, id: 'streak_5', name: '5연승', reward: 800 },
    { n: 10, id: 'streak_10', icon: '☄️', name: '10연승', reward: 2500 }, { n: 15, name: '15연승', reward: 5000 },
    { n: 20, name: '무적 행진', reward: 9000 } ] },
  { id: 'league', icon: '🏆', type: 'trophy', k: 'league', desc: n => `리그 우승 ${n}회`, tiers: [
    { n: 1, id: 'league_1', name: '첫 리그 우승', reward: 1500 }, { n: 3, id: 'league_3', name: '리그 왕조', reward: 4000 },
    { n: 5, name: '리그의 지배자', reward: 7000 }, { n: 10, name: '영원한 챔피언', reward: 15000 }, { n: 20, name: '리그 그 자체', reward: 30000 } ] },
  { id: 'league_rep', icon: '🔁', type: 'repeat', k: 'league', desc: n => `리그 ${n}시즌 연속 우승`, tiers: [
    { n: 2, name: '리핏', reward: 3000 }, { n: 3, name: '쓰리핏', reward: 6000 }, { n: 4, name: '포핏', reward: 10000 },
    { n: 5, name: '파이브핏', reward: 16000 } ] },
  { id: 'msi', icon: '🥇', type: 'trophy', k: 'msi', desc: n => `MSI 우승 ${n}회`, tiers: [
    { n: 1, id: 'msi_1', name: 'MSI 챔피언', reward: 2500 }, { n: 3, name: 'MSI 강자', reward: 6000 },
    { n: 5, name: 'MSI 왕조', reward: 10000 }, { n: 10, name: 'MSI 전설', reward: 20000 } ] },
  { id: 'msi_rep', icon: '🔁', type: 'repeat', k: 'msi', desc: n => `MSI ${n}회 연속 우승`, tiers: [
    { n: 2, name: 'MSI 리핏', reward: 5000 }, { n: 3, name: 'MSI 쓰리핏', reward: 10000 } ] },
  { id: 'worlds', icon: '👑', type: 'trophy', k: 'worlds', desc: n => `월드 챔피언십 우승 ${n}회`, tiers: [
    { n: 1, id: 'worlds_1', name: '월드 챔피언', reward: 6000 }, { n: 3, name: '월드 강자', reward: 12000 },
    { n: 5, name: '월드 왕조', reward: 20000 }, { n: 10, name: '월드 전설', reward: 40000 } ] },
  { id: 'worlds_rep', icon: '🔁', type: 'repeat', k: 'worlds', desc: n => `월드 챔피언십 ${n}회 연속 우승`, tiers: [
    { n: 2, name: '월드 리핏', reward: 12000 }, { n: 3, name: '월드 쓰리핏', reward: 25000 } ] },
  { id: 'leagues', icon: '🌍', type: 'leagues', desc: n => `서로 다른 ${n}개 리그에서 우승`, tiers: [
    { n: 2, id: 'multi_league', name: '리그 정복자', reward: 5000 }, { n: 3, name: '대륙 정복자', reward: 9000 },
    { n: 4, name: '세계 정복자', reward: 15000 }, { n: 6, name: '모든 리그의 주인', reward: 30000 } ] },
  { id: 'goals', icon: '🎯', type: 'goals', desc: n => `구단주 목표 ${n}회 달성`, tiers: [
    { n: 1, name: '목표 달성', reward: 600 }, { n: 3, id: 'goals_3', name: '구단주의 신뢰', reward: 2000 },
    { n: 5, name: '구단주의 총애', reward: 3500 }, { n: 10, name: '구단의 얼굴', reward: 8000 }, { n: 20, name: '구단의 상징', reward: 16000 } ] },
  { id: 'rare', icon: '💎', type: 'rare', desc: n => `에이스 또는 완벽한 재능 선수 ${n}명 보유`, tiers: [
    { n: 1, id: 'rare_1', name: '전설의 재능', reward: 3000 }, { n: 2, name: '재능 수집가', reward: 6000 }, { n: 3, name: '재능의 산실', reward: 10000 } ] },
  { id: 'foreign', icon: '🌐', type: 'foreign', desc: n => `외국인 선수 ${n}명 보유`, tiers: [
    { n: 2, id: 'foreign_2', name: '글로벌 로스터', reward: 600 }, { n: 3, name: '국제 로스터', reward: 1200 }, { n: 5, name: '다국적 군단', reward: 3000 } ] },
  { id: 'funds', icon: '💰', type: 'funds', desc: n => `구단 자금 ${n.toLocaleString()} 크레딧 보유`, tiers: [
    { n: 25000, id: 'rich', name: '부자 구단', reward: 2500 }, { n: 100000, name: '재벌 구단', reward: 8000 },
    { n: 250000, name: '거대 자본', reward: 15000 }, { n: 1000000, name: '구단 제국', reward: 40000 } ] },
  { id: 'seasons', icon: '📅', type: 'seasons', desc: n => `시즌 ${n} 도달`, tiers: [
    { n: 5, id: 'seasons_5', name: '장기 집권', reward: 1000 }, { n: 10, name: '십 년 감독', reward: 3000 },
    { n: 20, name: '영원한 감독', reward: 8000 }, { n: 30, name: '구단의 역사', reward: 15000 } ] }
];
CONFIG.facility = {
  costScale: 3,                                  /* 시설 업그레이드 비용 전체 배율 (1 = 기존) */
  managers: {
    img: 'img/manager/manager{n}.png', costScale: 3,       /* 매니저 해금 비용 전체 배율 */
    /* 추가: 아래 list 끝에 { name, role, cost, fx, zone:{face,chest}, [pic, alt, zoneAlt, lines] } 한 줄 · 번호=순서(1번=기본, 비용 0) */
    list: [
      { name: '강지윤', role: '서머 파이널 현장 운영', cost: 0, fx: { sk: { team: 3, judge: 3 }, inc: 0.3, fan: 0.25, tix: 0.25, form: 3, mental: 3, trouble: 0.1, recover: 1, chem: 2, grow: 0.2 },
        zone: { face: [31, 25, 43, 34], chest: [24, 72, 50, 18] } },
      { name: '오유진', role: '토너먼트 대진·운영 총괄', cost: 12000, fx: { sk: { react: 4, initiator: 4, aim: 4 }, inc: 0.5, fan: 0.45, tix: 0.4, form: 6, mental: 5, trouble: 0.2, recover: 2, chem: 3, grow: 0.35 },
        zone: { face: [24, 30, 54, 38], chest: [20, 76, 60, 20] } },
      { name: '차서현', role: '팀 데이터 분석·육성 보조', cost: 11000, fx: { sk: { judge: 4, posn: 4, obj: 4 }, inc: 0.5, fan: 0.4, tix: 0.45, form: 5, mental: 6, trouble: 0.2, recover: 2, chem: 3, grow: 0.4 },
        zone: { face: [30, 19, 45, 35], chest: [18, 74, 62, 20] } },
      { name: '윤하린', role: '선수 컨디션·멘탈 케어', cost: 13000, fx: { sk: { safe: 4, team: 4, counter: 4 }, inc: 0.45, fan: 0.4, tix: 0.4, form: 5, mental: 6, trouble: 0.25, recover: 3, chem: 3, grow: 0.35 },
        zone: { face: [26, 19, 50, 40], chest: [14, 70, 64, 22] } },
      { name: '박다은', role: '팬 이벤트·행사 진행', cost: 12000, fx: { sk: { clutch: 4, ult: 4, team: 4 }, inc: 0.5, fan: 0.5, tix: 0.4, form: 5, mental: 5, trouble: 0.2, recover: 2, chem: 4, grow: 0.35 },
        zone: { face: [22, 12, 60, 48], chest: [14, 80, 66, 18] } },
      { name: '송유빈', role: '우주 항로 안내·궁극기 코칭', cost: 11000, fx: { sk: { poke: 4, counter: 4, react: 4 }, inc: 0.5, fan: 0.4, tix: 0.4, form: 6, mental: 5, trouble: 0.2, recover: 2, chem: 3, grow: 0.4 },
        zone: { face: [25, 18, 52, 44], chest: [24, 72, 56, 22] } },
      { name: '정서아', role: '게이밍 하우스 훈련 총괄', cost: 13000, fx: { sk: { fight: 4, aim: 4, react: 4 }, inc: 0.5, fan: 0.4, tix: 0.4, form: 6, mental: 5, trouble: 0.2, recover: 3, chem: 3, grow: 0.4 },
        zone: { face: [28, 19, 52, 40], chest: [14, 76, 66, 22] } },
      { name: '신지아', role: '휴양·컨디션 회복 담당', cost: 12000, fx: { sk: { team: 4, safe: 4, posn: 4 }, inc: 0.45, fan: 0.4, tix: 0.4, form: 5, mental: 6, trouble: 0.25, recover: 3, chem: 3, grow: 0.35 },
        zone: { face: [27, 27, 50, 40], chest: [24, 76, 52, 22] } },
      { name: '주아린', role: '굿즈 기획·브랜드 운영', cost: 11000, fx: { sk: { ult: 4, initiator: 4, allin: 4 }, inc: 0.45, fan: 0.5, tix: 0.4, form: 5, mental: 5, trouble: 0.2, recover: 2, chem: 4, grow: 0.35 },
        zone: { face: [23, 24, 63, 50], chest: [24, 82, 56, 16] } },
      { name: '한소율', role: '데이터 분석·전술 노트', cost: 13000, fx: { sk: { judge: 4, obj: 4, team: 4 }, inc: 0.5, fan: 0.4, tix: 0.45, form: 5, mental: 6, trouble: 0.2, recover: 2, chem: 3, grow: 0.4 },
        zone: { face: [21, 12, 68, 54], chest: [30, 76, 48, 22] } },
      { name: '류지안', role: '대학 연계 홍보·신규 팬 유치', cost: 12000, fx: { sk: { aim: 4, clutch: 4, poke: 4 }, inc: 0.5, fan: 0.45, tix: 0.4, form: 6, mental: 5, trouble: 0.2, recover: 2, chem: 3, grow: 0.35 },
        zone: { face: [28, 15, 58, 48], chest: [24, 76, 52, 22] } },
      { name: '최예린', role: '신인 육성·멘토링', cost: 12000, fx: { sk: { posn: 4, poke: 4, allin: 4 }, inc: 0.5, fan: 0.4, tix: 0.4, form: 5, mental: 5, trouble: 0.25, recover: 3, chem: 3, grow: 0.4 },
        zone: { face: [21, 13, 66, 50], chest: [18, 78, 64, 20] } }
    ]
  },
  order: ['shop', 'goods', 'cafe', 'fanzone', 'training', 'dorm', 'medical', 'lounge'],
  costMul: { easy: 1, normal: 1, hard: 1, master: 1 },      // 시설·매니저 비용은 리그 난이도와 무관하게 동일
  base: { formFloor: 30, mentalFloor: 40 }, troubleMin: 0.4,
  defs: {
    shop:     { name: '매점',   icon: '🍔', max: 5, cost: [300, 500, 800, 1200, 1800],  fx: { inc: 0.16 },                          desc: '홈 경기 부가 수입이 늘어납니다.' },
    goods:    { name: '굿즈샵', icon: '👕', max: 5, cost: [300, 500, 800, 1200, 1800],  fx: { inc: 0.12, fan: 0.015 },              desc: '부가 수입과 팬 증가가 소폭 늘어납니다.' },
    cafe:     { name: '카페',   icon: '☕', max: 4, cost: [250, 400, 650, 1000],        fx: { inc: 0.06, mental: 0.4 },             desc: '부가 수입과 멘탈이 소폭 오릅니다.' },
    fanzone:  { name: '팬존',   icon: '🎤', max: 5, cost: [450, 700, 1100, 1600, 2400], fx: { tix: 0.06, fan: 0.03 },               desc: '티켓 수입과 팬 증가가 늘어납니다.' },
    training: { name: '연습장', icon: '🎯', max: 5, cost: [500, 800, 1200, 1800, 2600], fx: { form: 1.6, formFloor: 3 },           desc: '선발 폼 평균이 오르고 슬럼프가 얕아집니다.' },
    dorm:     { name: '합숙소', icon: '🛏', max: 5, cost: [400, 650, 1000, 1500, 2200], fx: { trouble: 0.08, mental: 0.4 },        desc: '트러블이 줄고 멘탈이 안정됩니다.' },
    medical:  { name: '의료실', icon: '🩺', max: 4, cost: [350, 600, 950, 1400],        fx: { recover: 1, mentalFloor: 4, mental: 0.4 }, desc: '컨디션 회복이 빨라지고 멘탈 하한이 오릅니다.' },
    lounge:   { name: '라운지', icon: '🛋', max: 5, cost: [400, 650, 1000, 1500, 2200], fx: { mental: 1, chem: 1.6 },              desc: '멘탈과 팀워크(케미)가 오릅니다.' }
  }
};


/* ================================================================== */
/* ▼▼ ui-config */
/* ================================================================== */
/* ui-config.js — CONFIG.ui · CONFIG.fighters(빈 틀: roster-*.js 가 채움) */

CONFIG.ui = { teamColors: ['#5ee7ff', '#ff6ec7'], starCount: 90 };
CONFIG.fighters = {};  // fighters.js 에서 채워집니다


/* ================================================================== */
/* ▼▼ skill-use-config */
/* ================================================================== */
/* skill-use-config.js — CONFIG.skillUse (스킬 사용 조건 보정) + 전술 팀 기본값 후처리. CONFIG.tactics 뒤에 로드 */
const _has = (e, k) => e.st.some(s => s.key === k);
const _cluster = { ready: (b, u, t, pl) => ((pl && pl.n >= 2) || t.hp <= t.maxHp * 0.3 ? 1 : 0), hold: 3 };
CONFIG.skillUse = {
  wr_ult: { exec: 0.3, hold: 3 },
  cu_ult: { exec: 0.4, hold: 3 },
  dk3_ult: { exec: 0.35, hold: 2.5 },
  vz_s1: { low: 2 },
  cu_s2: { want: (b, u, e) => _has(e, 'bleed'), ready: (b, u, t) => (_has(t, 'bleed') ? 1 : 0), hold: 1 },
  sa_s2: { want: (b, u, e) => _has(e, 'poison'), ready: (b, u, t) => (_has(t, 'poison') ? 1 : 0), hold: 1.2 },
  sl_s2: { want: (b, u, e) => e.st.some(s => s.key === 'sal_mark' && s.src === u), ready: (b, u, t) => (t.st.some(s => s.key === 'sal_mark' && s.src === u) ? 1 : 0), hold: 1.2 },
  kn_s2: { want: (b, u, e) => _has(e, 'freeze') },
  kn_ult: _cluster, ne_ult: _cluster, ga_ult: _cluster, dt_ult: _cluster,
  ru_ult: { cc: true }, cs_s2: { cc: true }, hv_m1: { cc: true }, ar_g1: { cc: true },
  pr_s1: { mode: 'escape', r: 9.5, rMax: 9.8 },
  dk_r2: { mode: 'escape', r: 9.5, rMax: 9.8 }
};

/* 시간대 계획 항목은 운영 기조와 같은 선택지를 씁니다 */
CONFIG.tactics.team.filter(c => c.noLevel).forEach(c => {
  c.options = [{ id: 'follow', name: '기조 따름', desc: '이 시간대에도 운영 기조를 그대로 따릅니다.' }, ...CONFIG.tactics.team[0].options];
});


/* ================================================================== */
/* ▼▼ tournament-intro-config */
/* ================================================================== */
CONFIG.tourIntro = {
  msi: {
    name: 'MSI',
    title: 'MSI 개최!',
    img: 'img/tour/msi.jpg',
    banner: 'img/tour/msi_banner.jpg',
    desc: '각 리그를 대표하는 팀들이 한자리에 모이는 중간 국제대회입니다. 전반기의 기세를 세계 무대에서 증명하고 우리 리그의 위상을 드높이세요.'
  },
  playoff: {
    name: '플레이오프',
    title: '플레이오프 개최!',
    img: 'img/tour/playoff.jpg',
    banner: 'img/tour/playoff_banner.jpg',
    desc: '정규시즌 상위 팀만 오를 수 있는 리그 최종 결전입니다. 한 번의 패배가 시즌을 끝낼 수 있는 단판 승부, 월드 챔피언십 진출권이 걸려 있습니다.'
  },
  worlds: {
    name: '월드 챔피언십',
    title: '월드 챔피언십 개최!',
    img: 'img/tour/worlds.jpg',
    banner: 'img/tour/worlds_banner.jpg',
    desc: '전 세계 최강 팀들이 모여 한 해의 챔피언을 가리는 최고의 무대입니다. 이곳의 우승이 곧 감독 커리어의 정점이 됩니다.'
  }
};

/* 사람처럼 판단하는 층 (ai.js 의 human 섹션) — 전부 '반영 정도'이며, 정확도·방향은 선수 능력치(판단력·클러치·조준·반응·위치선정)가 정합니다 */
CONFIG.human = {
  sight: { base: 0.42, q: 0.14, tunnel: 0.35 },      /* 시야 = 맵 반지름 × (base + q·판단력) × (1 − tunnel·압박) — 몬스터 처치를 '봤는지' 판정 */
  press: { score: 0.45, death: 0.3, near: 0.15, nearR: 35, clutch: 0.5 },      /* 압박 요소 가중 · clutch 능력치가 막아 주는 최대 비율 */
  timer: { noise: 4, horizon: 10, slack: 1.5, maxWait: 2 },      /* 부활 추정 오차(초, 판단력 낮을수록↑) · 일찍 도착해도 가치가 남는 범위(초) · 도착 여유 · 동시에 기다릴 몬스터 수 */
  steal: 0.9, busy: 0.6,      /* 마무리 스틸 가치 · 몬스터와 싸우는 상대를 노리는 정도 */
  ult: { w: 0.25, err: 40, refresh: 3 },      /* 궁극기 없는 상대를 노리는 정도 · 충전량 읽기 오차 · 읽기 갱신(초) */
  avoid: { pad: 4, carry: 0.7, free: 0.3, min: 0.25 },      /* 몬스터 어그로 우회: 여유 거리 · 코어 든 선수 강도 · 평소 강도 · 이보다 약하면 그냥 직진 */
  intel: { min: 0.5, camp: 0.6, keep: 0.8, mirrorTol: 8 },      /* 상대 습관: 이 비율 이상 쓰면 매복 · 몬스터 경쟁 가중 · 판마다 기억이 남는 비율 · 좌우 대칭 짝을 찾는 허용 거리 (진영이 바뀌어도 같은 습관으로 인식) */
  aim: {      /* 스킬 조준 vs 회피 */
    react: 0.3, edge: 0.15, window: 0.6,      /* 기본 반응 시간(초) · 반응 여유 폭 · 회피로 판정된 효과를 막아 두는 시간(초) */
    speed: { nuke: 28, pierce: 40, aoe: 22, charge: 35 },      /* 스킬 종류별 도달 속도 (멀수록 피할 시간이 생김) */
    kind: { nuke: 1, pierce: 1.1, aoe: 0.7, charge: 1.1 },      /* 종류별 피하기 쉬운 정도 (범위기는 어려움) */
    lat0: 0.45, distract: 0.4, busyS: 0.8, tiredS: 1.2, tired: 0.4, press: 0.4,      /* 직진 이동 시 회피 비중 · 교전 중 주의 분산 · 직전 피격 인식 시간 · 연속 회피 피로 · 압박 영향 */
    lead: 0.7, jitter: 0.7, max: 0.8      /* 시전자 예측이 회피를 깎는 최대 비율 · 방향을 자주 바꾸는 상대 예측 난이도 · 회피 확률 상한 */
  }
};

/* 전투 AI 시야 — on: false 면 예전처럼 전부 앎 · unitR: 아군 주변 · zoneR: 우리 제출 지점 주변 · memorySec: 놓친 뒤 위치를 기억하는 시간(초) */
CONFIG.battle.vision = { on: true, unitR: 45, zoneR: 30, memorySec: 3 };
