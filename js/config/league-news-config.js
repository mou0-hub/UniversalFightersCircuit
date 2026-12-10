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
    bigDiff: 6,                                     // 최종 점수 차가 이 값 이상이면 중요 경기 (플레이오프·MSI·월즈·서든데스는 항상 중요)
    fightSec: 10, fightMin: 3,                      // 한타 판정: 이 시간(초) 안에 처치가 이 수 이상
    leadGap: 3,                                     // 이 점수 차 이상 앞섰다가/뒤졌다가 뒤집히면 '역전' 으로 서술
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
