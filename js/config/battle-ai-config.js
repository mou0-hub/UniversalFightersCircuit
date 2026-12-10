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
    wave: 0.4, contested: 0.3, reach: 80, endCut: 12, endRamp: 18, suddenWave: 9,
    riskBase: 0.15, riskFoe: 0.3, riskEnd: 0.3, threatR: 35,
    kill: 0.6, killLoss: 1,
    depLeft: 20, depEnd: 1, depHurt: 0.5, hurtHp: 0.5, ultBoss: 0.25, ultReach: 6,
    needLead: 4, appetite: 0.5,
    dropBelow: 0.3, switchGap: 1.5, cpBar: 0.6, fullBar: 0.5, urgent: 3,
    isoR: 28, soloLoss: 0.6, holdV: 0.9,
    idleSec: 5, idleSpd: 1.2, calmR: 30, idleBoost: 1.5, podHp: 0.4, podV: 2.5, passive: ['retreat'],
    cx: { asn: 0.22, aggr: 0.2, back: 0.15, kite: 0.12, myAsn: 0.1, boss: 0.15, wave: 0.15, backGate: 0.5, aggrGate: 0.3 }          // 상대 조합·운영에 따른 지시 가치 보정 폭
  },
  /* 경기 중 지시 (CP 1 소모). grp 는 화면의 묶음 제목 */
  team: [
    { id: 'group', name: '뭉쳐 싸우기', icon: '🤝', grp: '기조', cost: 1, desc: '셋이 붙어 다니며 단독 교전을 피하고, 같이 싸울 수 있을 때만 교전합니다.' },
    { id: 'hold', name: '안전 수집', icon: '💎', grp: '기조', cost: 1, desc: '코어는 계속 모으되 바로바로 제출하고, 무리한 교전은 줄입니다. 앞서 있을 때도 멈추지 않습니다.' },
    { id: 'retreat', name: '후퇴', icon: '↩', grp: '기조', cost: 1, desc: '우리 제출 지점으로 물러나 수비합니다.' },
    { id: 'boss', name: '보스 총공', icon: '👹', grp: '작전', cost: 1, desc: '전원이 보스를 공격합니다.' },
    { id: 'wave', name: '코어 선점', icon: '🌊', grp: '작전', cost: 1, desc: '아는 코어(큰 코어 우선)를 전원이 먼저 줍습니다.' },
    { id: 'kill', name: '운반자 사냥', icon: '🎯', grp: '작전', cost: 1, desc: '코어를 든 적을 우선 노립니다.' }
  ],
  unit: [
    { id: 'deposit', name: '지금 제출', icon: '⬇', cost: 1, desc: '들고 있는 코어를 바로 제출하러 갑니다.' },
    { id: 'escort', name: '호위', icon: '🛡', target: 'ally', cost: 1, desc: '지정한 아군을 따라다니며 지킵니다.' },
    { id: 'hunt', name: '사냥', icon: '🎯', target: 'foe', cost: 1, desc: '지정한 적을 쫓습니다.' },
    { id: 'pod', name: '회복', icon: '✚', cost: 1, desc: '가까운 회복 펄스로 갑니다.' },
    { id: 'ultNow', name: '궁 즉발', icon: '⚡', cost: 1, desc: '궁극기가 준비되면 바로 씁니다.' },
    { id: 'ultHold', name: '궁 대기', icon: '⏸', cost: 1, desc: '지시가 끝날 때까지 궁극기를 아낍니다.' }
  ]
};
CONFIG.battle = {
  tickMs: 50, maxTicks: 3600, retargetTicks: 12,
  arena: { w: 225, h: 150 }, unitRadius: 2.2,
  cam: { on: true, mode: 'fight', zmax: 1.6, pad: 40, minW: 90, minH: 60, focus: 40, follow: 0.07 },      // 3대3 카메라: 싸움이 벌어지는 곳으로 확대·이동 (on: false 면 맵 전체 고정 · mode 'all' 이면 모든 유닛이 보이게) · zmax 최대 확대 배율 · follow 따라가는 속도
  aggro: 26,
  respawn: { base: 6, perDeath: 1.5, max: 14, protect: 2 },
  damage: { variance: 0.08 },
  hpScale: 1.45,
  speeds: [1, 2, 4,16],
  mana: { regenPerSec: 0.05, onHit: 4, onHurt: 3, startRatio: 0.4 },
  map: {
    killPoints: 0, acePoints: 0,
    core: MAP_CORE,
    bonus: { first: 0, cap: 0, shut: 0, shutAt: 3 },
    sudden: { hpRatio: 1, maxTicks: 1500, protect: 3, pressSec: 30, kinds: ['playoff', 'msi', 'worlds'] },
    spawns: [ { pts: [[20, 125], [28, 130], [21, 133]] }, { pts: [[205, 25], [197, 20], [204, 17]] } ],
    zones: MAP_ZONES,
    lanes: MAP_ROADS,
    jungles: [], parks: MAP_PARKS,
    obstacles: MAP_OBSTACLES,
    pods: [
      { x: 14,    y: 14,  heal: 0.4, cd: 20, big: true }, { x: 211,   y: 136, heal: 0.4, cd: 20, big: true },
      { x: 112.5, y: 10,  heal: 0.4, cd: 20, big: true }, { x: 112.5, y: 140, heal: 0.4, cd: 20, big: true },
      { x: 10,    y: 75,  heal: 0.4, cd: 20, big: true }, { x: 215,   y: 75,  heal: 0.4, cd: 20, big: true },
      { x: 62,    y: 105, heal: 0.3, cd: 20 },            { x: 163,   y: 45,  heal: 0.3, cd: 20 }
    ],
    bosses: [
      { kind: 'mid',  def: 'golem', at: 40, warn: 8, hpMul: 1 },
      { kind: 'late', def: 'titan', after: 40, warn: 8, hpMul: 1 }
    ],
    lairs: [ { x: MAP_CX, y: MAP_CY } ]
  },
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
