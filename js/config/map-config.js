/* map-config.js — 맵 상수(장애물 · 공원 · 도로 · 코어 · 구역). CONFIG 보다 먼저 로드됩니다 (원래 config.js 의 윗부분) */

const MAP_W = 225, MAP_H = 150, MAP_CX = 112.5, MAP_CY = 75;
const _rot = o => (o.t === 'c' ? { ...o, x: MAP_W - o.x, y: MAP_H - o.y } : { ...o, x: MAP_W - o.x - o.w, y: MAP_H - o.y - o.h });
const _rotPts = pts => pts.map(p => [MAP_W - p[0], MAP_H - p[1]]);
const _half = [
  { t: 'r', x: 28, y: 5,  w: 3,  h: 15, z: 12 }, { t: 'r', x: 5,  y: 28, w: 15, h: 3,  z: 12 },
  { t: 'r', x: 96, y: 4,  w: 3,  h: 10, z: 12 }, { t: 'r', x: 126, y: 4, w: 3,  h: 10, z: 12 },
  { t: 'r', x: 4,  y: 62, w: 14, h: 3,  z: 12 }, { t: 'r', x: 4,  y: 85, w: 14, h: 3,  z: 12 },
  { t: 'r', x: 40, y: 16, w: 14, h: 10, z: 30 }, { t: 'r', x: 92, y: 22, w: 12, h: 8,  z: 22 },
  { t: 'r', x: 66, y: 54, w: 10, h: 10, z: 26 }, { t: 'r', x: 36, y: 88, w: 12, h: 10, z: 28 },
  { t: 'r', x: 54, y: 96, w: 3,  h: 12, z: 10 }, { t: 'r', x: 6,  y: 100, w: 14, h: 12, z: 34 },
  ...[18, 63, 117, 162].map(a => ({ t: 'c', x: MAP_CX + 38 * Math.cos(a * Math.PI / 180), y: MAP_CY + 38 * Math.sin(a * Math.PI / 180), r: 3, z: 22 }))
];
const MAP_OBSTACLES = [..._half, ..._half.map(_rot)];
const _parkHalf = [ { x: 20, y: 44, w: 12, h: 10 }, { x: 74, y: 30, w: 14, h: 8 } ];
const MAP_PARKS = [..._parkHalf, ..._parkHalf.map(_rot)];
const _ringHalf = [[23, 125], [22, 100], [22, 75], [24, 40], [40, 24], [112.5, 20], [190, 20], [202, 21]];
const MAP_ROADS = [
  { w: 8, pts: _ringHalf }, { w: 8, pts: _rotPts(_ringHalf) },
  { w: 6, pts: [[22, 75], [86, 75]] }, { w: 6, pts: [[203, 75], [139, 75]] },
  { w: 6, pts: [[112.5, 20], [112.5, 49]] }, { w: 6, pts: [[112.5, 130], [112.5, 101]] },
  { w: 6, pts: [[23, 129], [88, 93]] }, { w: 6, pts: [[202, 21], [137, 57]] },
  { w: 6, pts: [[14, 14], [88, 57]] }, { w: 6, pts: [[211, 136], [137, 93]] }
];
const MAP_CORE = {
  small: { value: 1, slots: 1 },
  carryCap: 6, slowPer: 0.03, slowMax: 0.18,
  pickR: 6, grabR: 14, lockSec: 1.0, senseR: 45,   /* pickR 줍는 거리 · grabR 다른 일 중에도 코어를 주우러 틀어 가는 거리 · senseR 코어 발견 거리 */
  startSmall: 3, startRing: [22, 48],
  wave: { every: 8, count: 2, max: 14, finalSec: 30, finalEveryMul: 0.5 },
  deposit: { r: 12, channelSec: 1.2, perCoreSec: 0.3, comboAt: 4, comboBonus: 1, hitKeep: 0.5 },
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
    scoutV: 1.1, bossCarryPen: 0.6   /* scoutV 코어를 못 찾을 때 구역 순회 가치 · bossCarryPen 코어 든 선수의 보스 개입 감점(코어 가치당) */
  }
};
const _freeSpot = (x, y) => {
  const hit = (px, py) => MAP_OBSTACLES.some(o => (o.t === 'c' ? Math.hypot(px - o.x, py - o.y) < o.r + 3 : px > o.x - 3 && px < o.x + o.w + 3 && py > o.y - 3 && py < o.y + o.h + 3));
  if (!hit(x, y)) return { x, y };
  for (let r = 1; r < 60; r++) for (let a = 0; a < 24; a++) { const px = x + r * Math.cos(a * Math.PI / 12), py = y + r * Math.sin(a * Math.PI / 12); if (!hit(px, py)) return { x: px, y: py }; }
  return { x, y };
};
const _depN = _freeSpot(112.5, 30), _depS = { x: MAP_W - _depN.x, y: MAP_H - _depN.y };
const MAP_ZONES = [
  { id: 'pit', name: '중앙 보스 구덩이', x: MAP_CX, y: MAP_CY, r: 26, hub: true },
  { id: 'depN', name: '제출 지점 북', x: _depN.x, y: _depN.y, r: MAP_CORE.deposit.r, deposit: true },
  { id: 'depS', name: '제출 지점 남', x: _depS.x, y: _depS.y, r: MAP_CORE.deposit.r, deposit: true }
];
