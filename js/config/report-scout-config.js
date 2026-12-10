/* report-scout-config.js — CONFIG.report(시즌 리포트 기준값) · CONFIG.scout(시즌 종료 스카웃 제안) */

CONFIG.report = {
  /* AI 전술 보정: 새 실제 전투 minGames 경기 중 패배 minLosses 이상이고, 어떤 패인이 패배의 share 이상이면 그 패인의 첫 일치 규칙을 적용 (한 번에 최대 max 항목) */
  adapt: { on: true, minGames: 5, minLosses: 3, share: 0.4, max: 2, rules: [
    { cause: 'boss',     axis: 'boss',      from: ['yield'],                to: 'smart' },
    { cause: 'boss',     axis: 'boss',      from: ['smart', 'contest'],     to: 'steal' },
    { cause: 'carry',    axis: 'deposit',   from: ['full', 'normal'],       to: 'early' },
    { cause: 'carry',    axis: 'formation', from: ['split'],                to: 'auto' },
    { cause: 'deposit',  axis: 'deposit',   from: ['full'],                 to: 'normal' },
    { cause: 'deposit',  axis: 'deposit',   from: ['normal'],               to: 'early' },
    { cause: 'solo',     axis: 'formation', from: ['split', 'auto'],        to: 'group' },
    { cause: 'solo',     axis: 'engage',    from: ['aggressive', 'allout'], to: 'balanced' },
    { cause: 'collapse', axis: 'boss',      from: ['yield'],                to: 'smart' },
    { cause: 'kills',    axis: 'engage',    from: ['aggressive', 'allout'], to: 'balanced' },
    { cause: 'kills',    axis: 'formation', from: ['split', 'auto'],        to: 'duo' },
    { cause: 'collapse', axis: 'zone',      from: ['press'],                to: 'center' },
    { cause: 'collapse', axis: 'deposit',   from: ['full'],                 to: 'normal' },
    { cause: 'sudden',   axis: 'ultT',      from: ['normal', 'burst'],      to: 'save' },
    { cause: 'deaths',   axis: 'zone',      from: ['press'],                to: 'center' },
    { cause: 'deaths',   axis: 'engage',    from: ['allout'],               to: 'aggressive' }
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
  conflicts: [[['engage', 'allout'], ['zone', 'home']], [['engage', 'allout'], ['deposit', 'full']], [['engage', 'careful'], ['zone', 'press']], [['engage', 'avoid'], ['boss', 'contest']]],
  model: {
    engage: {
      avoid:      { _: -0.9, adv: -1.0, tiltMy: 0.6, oppAggro: 0.2, lvF: 0.2 },
      careful:    { _: 0.05, adv: -0.6, oppAggro: 0.5, tiltMy: 0.6, eJudge: -0.2, eFight: -0.3, myBack: 0.4, oppAsn: 0.3, lvF: 0.15 },
      balanced:   { _: 0.25 },
      aggressive: { _: -0.35, adv: 0.9, oppAggro: -0.5, eFight: 0.5, eReact: 0.3, eClutch: 0.2, eJudge: 0.2, myAsn: 0.4, myFront: 0.3, oppBack: 0.35, tiltOpp: 0.5, tiltMy: -0.7 },
      allout:     { _: -1.0, adv: 1.0, oppAggro: -0.8, eFight: 0.4, eReact: 0.2, oppBack: 0.3, tiltOpp: 0.4, tiltMy: -1.0 }
    },
    zone: {
      home:   { _: -0.1, adv: -0.5, oppPress: 0.6, oppAsn: 0.3, myBack: 0.4, tiltMy: 0.3, eTeam: -0.2 },
      center: { _: 0.2 },
      press:  { _: -0.35, adv: 0.6, oppPress: -0.5, eTeam: 0.3, myAsn: 0.4, oppBack: 0.2, tiltMy: -0.4, rng: 0.2 }
    },
    formation: {
      split: { _: -0.4, adv: 0.3, eJudge: 0.5, ePosn: 0.4, eObj: 0.4, oppAsn: -0.8, oppAggro: -0.5, tiltMy: -0.3, myAsn: 0.2 },
      auto:  { _: 0.2 },
      duo:   { _: 0.05, oppAsn: 0.5, oppAggro: 0.2, eTeam: 0.1 },
      group: { _: -0.05, adv: -0.5, oppAsn: 0.4, oppAggro: 0.4, oppSplit: 0.5, eTeam: 0.5, myBack: 0.3, tiltMy: 0.2, eObj: -0.3 }
    },
    deposit: {
      early:  { _: 0, adv: -0.3, oppAggro: 0.4, oppAsn: 0.4, oppPress: 0.4, tiltMy: 0.3, eObj: -0.3, eJudge: -0.2 },
      normal: { _: 0.2 },
      full:   { _: -0.2, adv: 0.4, oppAggro: -0.6, oppPress: -0.5, oppAsn: -0.4, eJudge: 0.4, ePosn: 0.3, eObj: 0.4 }
    },
    boss: {
      yield:   { _: -0.1, adv: -0.6, oppBoss: 0.5, tiltMy: 0.4, myBack: 0.2, eTeam: -0.4, eJudge: -0.2 },
      smart:   { _: 0.25, eJudge: 0.4, eReact: 0.3, oppBoss: 0.3 },
      steal:   { _: -0.2, adv: 0.1, oppBoss: 0.7, eReact: 0.5, eJudge: 0.3, eFight: 0.3, myAsn: 0.3 },
      contest: { _: -0.35, adv: 0.9, oppBoss: -0.8, eTeam: 0.5, eFight: 0.4, eUlt: 0.2, myFront: 0.4, tiltMy: -0.5 }
    },
    ultT: {
      normal: { _: 0.25 },
      burst:  { _: -0.2, adv: 0.4, myAsn: 0.3, oppBack: 0.3, eUlt: 0.3, tiltOpp: 0.2, oppAsn: -0.2 },
      save:   { _: 0, adv: -0.2, eTeam: 0.5, eJudge: 0.3, oppBoss: 0.5, oppAggro: 0.3 },
      clutch: { _: -0.1, adv: -0.4, eClutch: 0.3, myBack: 0.5, oppAsn: 0.6, oppAggro: 0.4, tiltMy: 0.3 }
    }
  },
  feat: {
    adv: ['전력이 평균 {v} 앞섬', '전력이 평균 {v} 뒤짐'], oppAggro: ['상대가 교전을 일찍 여는 성향', '상대가 교전에 신중한 성향'], oppPress: ['상대가 우리 진영까지 올라오는 편', '상대가 자기 진영에서 버티는 편'],
    oppSplit: ['상대가 흩어져 움직이는 편', '상대가 뭉쳐 다니는 편'], oppEarly: ['상대가 코어를 일찍 제출하는 편', '상대가 코어를 가득 채워 제출하는 편'], oppBoss: ['상대가 보스에 적극적', '상대가 보스를 양보하는 편'],
    oppAsn: ['상대에 암살자형이 있어 후열이 위험', '상대에 암살자형이 없어 후방이 비교적 안전'], oppBack: ['상대 후열 딜러가 많아 파고들 틈이 있음', '상대 후열이 적어 정면 싸움 중심'], oppFront: ['상대 전열이 두터움', '상대 전열이 얇음'],
    myAsn: ['우리에게 침투형 파이터가 있음', '우리에게 침투형 파이터가 없음'], myBack: ['우리 후열 비중이 높아 보호가 필요', '우리 후열이 적어 기동이 자유로움'], myFront: ['우리 전열이 탄탄함', '우리 전열이 얇음'],
    rng: ['우리 쪽 사거리가 더 김', '상대 쪽 사거리가 더 김'], eAim: ['스킬샷 정확도가 {v} 앞섬', '스킬샷 정확도가 {v} 뒤짐'], eJudge: ['판단력이 {v} 앞섬', '판단력이 {v} 뒤짐'], eFight: ['교전 마무리 능력이 {v} 앞섬', '교전 마무리 능력이 {v} 뒤짐'],
    eReact: ['반응속도가 {v} 앞섬', '반응속도가 {v} 뒤짐'], ePosn: ['포지셔닝이 {v} 앞섬', '포지셔닝이 {v} 뒤짐'], eUlt: ['궁극기 운용이 {v} 앞섬', '궁극기 운용이 {v} 뒤짐'], eObj: ['오브젝트·회복 운영이 {v} 앞섬', '오브젝트·회복 운영이 {v} 뒤짐'],
    eTeam: ['팀워크가 {v} 앞섬', '팀워크가 {v} 뒤짐'], eClutch: ['클러치·침착성이 {v} 앞섬', '클러치·침착성이 {v} 뒤짐'], tiltMy: ['우리 선수 중 폼·멘탈이 불안한 선수가 있음', '우리 선수들의 컨디션이 안정적'],
    tiltOpp: ['상대 선수 중 폼·멘탈이 불안한 선수가 있음', '상대 선수들의 컨디션이 안정적'], trblMy: ['우리 선수 중 트러블·태업 성향이 있어 변수가 큼', ''], lvF: ['상대 AI 난이도가 높아 실수가 적음', '상대 AI 난이도가 낮아 실수가 잦음']
  },
  effect: {
    engage: { avoid: '손실을 최소화하고 코어 운영에 집중합니다', careful: '불리한 교전을 피해 손실을 줄입니다', balanced: '변수를 줄이고 상황에 맞춰 대응합니다', aggressive: '교전 주도권을 잡아 킬과 압박을 늘립니다', allout: '끝까지 몰아붙여 상대 흐름을 끊습니다' },
    zone: { home: '우리 진영 방어가 단단해집니다', center: '양쪽 길목을 고르게 봅니다', press: '상대 제출 길목을 눌러 점수 템포를 늦춥니다' },
    formation: { split: '코어를 넓게 빨리 찾습니다', auto: '코어 가치에 따라 자연스럽게 나뉩니다', duo: '고립을 피하면서 수집 범위를 유지합니다', group: '한타 힘이 커지고 고립이 사라집니다' },
    deposit: { early: '점수를 일찍 확정해 코어 손실을 막습니다', normal: '수집과 제출의 균형을 잡습니다', full: '왕복 횟수를 줄여 한 번에 큰 점수를 냅니다' },
    boss: { yield: '보스 부담을 덜고 코어 수집에 집중합니다', smart: '점수와 위치를 보고 합류 여부를 정합니다', steal: '체력이 깎인 보스를 가로챌 기회가 늘어납니다', contest: '보스를 먼저 잡아 큰 점수를 선점합니다' },
    ultT: { normal: '개인 궁 설정에 맞춰 효율적으로 씁니다', burst: '궁을 아끼지 않고 흐름을 잡습니다', save: '큰 교전과 보스 타이밍에 궁을 맞춥니다', clutch: '아군이 위험할 때 궁이 곧바로 나갑니다' }
  },
  risk: {
    engage: { avoid: '킬·압박이 줄어 역전 수단이 부족합니다', careful: '기회를 놓칠 수 있습니다', balanced: '뚜렷한 장점이 없습니다', aggressive: '컨디션이 흔들리면 손실이 커집니다', allout: '데스가 늘고 점수 템포가 늦어집니다' },
    zone: { home: '먼 코어는 늦게 닿습니다', center: '길목을 놓칠 수 있습니다', press: '우리 진영이 비기 쉽습니다' },
    formation: { split: '고립되면 암살자에게 노출됩니다', auto: '조합 특성을 못 살릴 수 있습니다', duo: '나머지 1명이 고립됩니다', group: '코어 수집 범위가 좁아집니다' },
    deposit: { early: '오가는 시간이 늘어납니다', normal: '', full: '운반 중 사망하면 손실이 큽니다' },
    boss: { yield: '보스 점수를 내줄 수 있습니다', smart: '', steal: '타이밍을 놓치면 아무것도 못 얻습니다', contest: '보스전에서 체력과 궁을 많이 씁니다' },
    ultT: { normal: '', burst: '큰 교전에서 궁이 비어 있을 수 있습니다', save: '아끼다가 못 쓰고 지는 경우가 있습니다', clutch: '선제 타이밍을 놓칠 수 있습니다' }
  },
  insights: [
    { f: 'oppAsn', gte: 0.6, text: '상대에 암살자형이 있습니다. 후열이 고립되지 않게 주의하세요.' },
    { f: 'oppBack', gte: 0.6, text: '상대 후열 딜러가 많습니다. 전열이 파고들 수 있는 구도입니다.' },
    { f: 'oppFront', gte: 0.9, text: '상대 전열이 두텁습니다. 정면 교전보다 코어 운영이 유리할 수 있습니다.' },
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
