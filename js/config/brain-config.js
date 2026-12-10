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
