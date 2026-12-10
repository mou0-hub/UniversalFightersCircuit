/* tactics-config.js — CONFIG.tactics (전술 카테고리 · 팀 스타일 · 슬롯 전술 설정) */

/* ---------- 전술 ----------
     개인 지시(categories): 파이터마다 설정. 팀 전략(team): 팀 전체에 적용. 모든 항목은 [선택지, 정도(1~7)] 로 저장됩니다.
     난이도는 파이터 개별 AI(이동·스킬·타게팅)를 바꾸지 않고, AI 팀이 '어떤 전술을 짜는가'만 바꿉니다. */
CONFIG.tactics = {
  maxLevel: 7,
  /* 슬롯 역할: 배치한 선수(1·2·3번)마다 고르는 역할. 'auto' 는 픽한 파이터에 맞춰 경기 시작 때 자동 결정 */
  roles: [
    { id: 'vanguard', name: '선봉', desc: '맨 앞에서 부딪히며 교전의 문을 여는 방식으로 싸웁니다. 보스전에서도 선두에 서는 편입니다.', set: { mission: 'boss', pos: 'front', entry: 'first', aim: 'near', ult: 'save', act: 'rush', fight: 'coop' } },
    { id: 'collector', name: '수집가', desc: '코어를 챙기며 움직이고, 빈틈이 보이면 약한 적을 치는 방식으로 싸웁니다.', set: { mission: 'collect', pos: 'none', entry: 'none', aim: 'weak', ult: 'normal', act: 'basic', fight: 'coop' } },
    { id: 'hunter', name: '사냥꾼', desc: '코어를 든 적과 후열을 향해 파고들어 흔드는 방식으로 싸웁니다.', set: { mission: 'hunt', pos: 'none', entry: 'flank', aim: 'back', ult: 'burst', act: 'rush', fight: 'solo' } },
    { id: 'guard', name: '호위', desc: '코어를 든 아군 곁에서 버티며 함께 싸웁니다.', set: { mission: 'escort', pos: 'front', entry: 'none', aim: 'carry', ult: 'clutch', act: 'basic', fight: 'support' } },
    { id: 'carry', name: '후방 화력', desc: '한 발 뒤에서 거리를 두고 고화력 표적에 화력을 쏟아붓는 방식으로 싸웁니다.', set: { mission: 'collect', pos: 'cover', entry: 'support', aim: 'carry', ult: 'save', act: 'retreat', fight: 'coop' } }
  ],
  pre: {
    level: 4,
    team: ['engage', 'zone', 'formation', 'deposit', 'boss', 'ultT'],
    slot: ['mission', 'entry', 'pos', 'act', 'fight', 'aim', 'ult'],
  },
  stances: {
    balanced: { post: 1,    kill: 1,    boss: 1,    pod: 1,    core: 1,    aggro: 0 },
    collect:  { post: 0.95, kill: 0.92, boss: 0.92, pod: 1.1,  core: 1.15, aggro: -1 },
    slay:     { post: 0.9,  kill: 1.2,  boss: 0.95, pod: 0.95, core: 0.92, aggro: 4 },
    boss:     { post: 0.92, kill: 0.93, boss: 1.2,  pod: 1.12, core: 0.93, aggro: 0 },
    defend:   { post: 1.2,  kill: 0.92, boss: 0.85, pod: 1.1,  core: 1,    aggro: -2 }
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
      press:  { post: 0.9,  ambush: 1 }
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
    },
    ultT: { normal: {}, burst: {}, save: {}, clutch: {} }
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
  categories: [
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
  team: [
    { id: 'engage', group: '전투 성향', name: '교전 성향', neutral: 'balanced', options: [
      { id: 'avoid',      name: '회피', desc: '싸움을 가급적 피하고 코어에 집중합니다. 손실은 적지만 킬과 압박이 줄어듭니다.' },
      { id: 'careful',    name: '신중', desc: '유리할 때만 교전을 엽니다. 안정적인 대신 기회를 놓치기도 합니다.' },
      { id: 'balanced',   name: '균형', desc: '교전과 코어 수집을 고르게 봅니다.' },
      { id: 'aggressive', name: '적극', desc: '교전을 먼저 열고 추격합니다. 킬이 늘지만 손실 위험도 커집니다.' },
      { id: 'allout',     name: '맹공', desc: '끝까지 몰아붙입니다. 킬과 데스가 함께 늘고 점수 쌓는 템포는 늦어집니다.' } ] },
    { id: 'zone', group: '전투 성향', name: '활동 영역', neutral: 'center', options: [
      { id: 'home',   name: '아군 진영', desc: '우리 제출 지점 근처에서 움직입니다. 방어는 단단하지만 먼 코어는 늦게 닿습니다.' },
      { id: 'center', name: '중앙',     desc: '맵 중앙을 중심으로 움직입니다.' },
      { id: 'press',  name: '적진 압박', desc: '적 제출 지점 쪽까지 올라가 길목을 노립니다. 우리 진영이 비기 쉽습니다.' } ] },
    { id: 'formation', group: '전투 성향', name: '진형', neutral: 'auto', options: [
      { id: 'split', name: '분산', desc: '셋이 넓게 흩어져 코어를 찾습니다. 수집은 빠르지만 고립되기 쉽습니다.' },
      { id: 'auto',  name: '자동', desc: '코어 가치에 따라 자연스럽게 나뉩니다.' },
      { id: 'duo',   name: '짝',   desc: '가장 가까운 아군 2명이 함께 움직이고 나머지 1명은 따로 움직입니다.' },
      { id: 'group', name: '집결', desc: '셋이 함께 움직입니다. 교전은 강하지만 코어 수집 범위가 좁아집니다.' } ] },
    { id: 'deposit', group: '운영', name: '제출 리듬', neutral: 'normal', options: [
      { id: 'early',  name: '수시', desc: '코어를 1~2개 모으면 바로 제출합니다. 점수는 빨리 쌓이지만 오가는 시간이 늘어납니다.' },
      { id: 'normal', name: '보통', desc: '슬롯이 절반쯤 차면 제출하러 갑니다.' },
      { id: 'full',   name: '가득', desc: '슬롯이 가득 차거나 주변이 안전할 때 제출합니다. 안전하지만 점수가 늦게 반영됩니다.' } ] },
    { id: 'boss', group: '운영', name: '보스 태도', neutral: 'smart', options: [
      { id: 'yield',   name: '양보',     desc: '보스 비중을 낮추고 코어에 집중합니다. 이득이 크면 합류합니다.' },
      { id: 'smart',   name: '상황 판단', desc: '점수와 위치를 보고 합류할지 기다릴지 정합니다.' },
      { id: 'steal',   name: '스틸',     desc: '보스 구덩이 가장자리에서 기다리다 체력이 깎이면 끼어듭니다.' },
      { id: 'contest', name: '적극',     desc: '보스가 나오면 먼저 달려듭니다. 보스전 부담이 커집니다.' } ] },
    { id: 'ultT', group: '운영', name: '궁 운용', neutral: 'normal', options: [
      { id: 'normal', name: '효율',        desc: '개인 궁 설정이 우선이고, 없으면 효율 좋은 타이밍에 씁니다.' },
      { id: 'burst',  name: '즉시',        desc: '쿨이 오면 빨리 쓰도록 느슨한 조건을 씁니다.' },
      { id: 'save',   name: '한타/보스 보존', desc: '큰 교전·보스 타이밍까지 궁을 아낍니다.' },
      { id: 'clutch', name: '위기',        desc: '아군이 위험할 때 쓰기 쉽게 맞춥니다.' } ] },
    /* 내부용(플레이어 UI 미노출): 경기 중 지시·상황 프로필 호환 */
    { id: 'stance', group: '내부', name: '내부 성향', neutral: 'balanced', options: [
      { id: 'balanced', name: '균형', desc: '' }, { id: 'collect', name: '수집', desc: '' }, { id: 'slay', name: '사냥', desc: '' }, { id: 'boss', name: '보스', desc: '' }, { id: 'defend', name: '수비', desc: '' } ] },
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
    duoBreak: 60, duoBonus: 0.35, duoApart: 0.5,
    huntCapKill: 1.08, yieldMul: 0.8, yieldCap: 2, zoneAmbush: 0.6, lowHpThr: 0.4, lowHpN: 2, outnumGap: 2, retreatThr: 0.4, retreatThrStep: 0.04, podReach: 110
  }
};
