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
    base: 52, play: 60, team: 24, pay: 60, payMin: -20, payMax: 12, title: 8, growth: 3, growthMax: 8, trouble: 8,
    refuseBelow: 45, demandBelow: 30, demandChance: 0.6, demandMax: 1, demandFeeMul: 1.0,
    benchFloor: 12, recover: 0.35, recoverStep: 2, recoverMax: 14
  },
  styles: [ { id: 'balanced', name: '균형형' }, { id: 'capture', name: '힐 장악형' }, { id: 'slay', name: '교전형' }, { id: 'objective', name: '오브젝트형' }, { id: 'defend', name: '수비형' } ],
  contract: [1, 3],
  /* 세부 능력치 (선수 카드 뒷면). 항목을 추가/삭제하려면 이 목록만 고치면 자동 반영됩니다 */
  skills: [
    { id: 'aim',    name: '스킬샷 정확도', icon: '🎯', desc: '대상을 노리는 공격 스킬이 빗나갈 확률이 줄어듭니다' },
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
