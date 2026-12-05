/* duel.js — 2대2 투기장 (리그와 별개 콘텐츠)
   · 장애물·코어·보스가 없는 빈 맵에서 기존 전투 AI(서든데스 교전 모드)로 2:2 전투
   · 대전: 후보 10명 중 2명 선택(상대 듀오는 후보 밖에서 랜덤) · 증강 2번(전투 시작 / 1분) — 상대도 내가 고른 것과 같은 등급의 증강을 무작위로 받음 (증강 정의: augment.js)
   · 담당관: AP(최고 기록) 달성 단계마다 사진·대사 해금(1~10단계, 직장 동료 → 배우자 연애 시뮬) — 구단 관리에서 Duel.officerBookHTML() 로 해금 목록을 보여줄 수 있음
   · 전적·조합·상성 데이터는 리그 세이브와 별도 키(cosmic_duel_2v2_v1)에 저장 → 새 게임을 시작해도 유지됩니다
   · 이미지: img/duel/hub_bg.png · versus_bg.png · rift_bg.png · data_bg.png (배너 · 가로형 1920×800 권장, 없으면 색 그라데이션) · 담당관 img/officer/duel.png (약 700×1300 누끼)
     이름·대사는 아래 CONFIG.duel.officer 에서 수정 */

CONFIG.duel = {
  key: 'cosmic_duel_2v2_v1',
  rule: { duel: true, pure: true, arenaScale: [0.7, 0.8], maxTicks: 2400, gap: 30, spread: 13, protect: 2.5, ultMul: 1.8, ultStart: 0.4 },     // pure = true 면 전술·선수 성향·폼/멘탈 영향 없이 캐릭터 스킬·스탯만으로 전투(false 로 두면 AI 전술을 적용) · arenaScale = 맵 크기 비율 [가로, 세로] (1이면 리그와 같은 크기 · 작을수록 좁은 맵, 시작 간격 gap/spread 도 같은 비율로 줄어듦) · maxTicks 2400 = 120초(시간 종료 시 남은 체력 비율로 승패) · ultMul 궁극기 충전 배율(1=리그와 동일) · ultStart 시작 게이지 비율
  ring: { start: 600, end: 2200, min: 0.35 },                              // 경기장 축소: start 틱부터 줄어들어 end 틱에 처음 반지름의 min 배가 됨 (20틱 = 1초)
  aiLevel: 'hard',                                                          // 양 팀 전술 생성 수준(easy/normal/hard/master) — 양쪽 동일
  cand: 7,                                                                 // 대전 후보 수 (이 중 2명 선택 · 상대는 후보 밖에서 랜덤)
  /* ▼ 증강: at 1200 = 전투 1분(틱 기준)에 2번째 선택 · offers 제시 개수 · rerolls 판당 리롤 횟수 · weights 선택 순서별 [실버, 골드, 프리즘] 등장 가중치. 증강 목록·수치는 augment.js */
  aug: { at: 1200, picks: 2, offers: 3, rerolls: 1, weights: [[56, 34, 10], [24, 50, 26]] },
  point: { win: 10, streakBonus: 1, streakMax: 5, lose: -5, draw: 3 },
  tiers: [ [0, '견습 투사'], [100, '숙련 투사'], [250, '정예 투사'], [450, '챔피언'], [700, '전설'], [1000, '신화'], [1300, '초월자'], [1600, '불멸'], [2000, '영원'] ],
  /* ▼ 균열침공: 지하 100층. 층마다 적 조합이 미리 공개되고, 그에 맞춰 내 듀오를 짭니다. 수치는 여기서 조절 */
  rift: {
    floors: 100, lives: 3, lifeEvery: 10, bossEvery: 10,        // 목숨 3개 · 10층 돌파마다 목숨 +1(최대치까지) · 10층마다 보스층
    hp: 0, atk: 0, ap: 0, def: 0,                               // 층당 적 강화율(0 = 강화 없음. 예: hp 0.01 이면 100층에서 체력 약 ×2.0)
    boss: { hp: 1, atk: 1, ap: 1, def: 1 },                     // 보스층 추가 배율(1 = 없음)
    rules: { perFloor: 1, perBoss: 2 },                         // 층 규칙 개수(일반 층 / 보스층). 규칙 종류: 역할 출전 금지 · 역할 1명 이상 필수 · 같은 역할 두 명 금지
    aiLevels: [[1, 'hard']],                                    // 층 구간별 적 전술 수준 [시작층, 수준] — 지금은 전 구간 동일
    names: [[1, '균열 입구'], [10, '수정 갱도'], [20, '공허 회랑'], [35, '심연 광맥'], [50, '침묵의 지층'], [70, '붕괴의 핵'], [90, '균열의 심장']]
  },
  /* ▼ 담당관: 이름·직함·사진 경로·대사를 여기서 바꾸세요 */
  officer: {
    name: '이서린', title: '2대2 투기장 담당관', pic: 'img/officer/duel.png',
    /* ▼ 담당관 사진 = 연애 단계 1~10: 최고 AP가 이 값 이상이면 해금 · 파일명은 pic 이름 뒤에 번호 → img/officer/duel1.png ~ duel10.png · 아래 unlocks 의 ap 와 같은 번호끼리 반드시 같은 값 (사진 N번 = 대사 N단계) */
    pics: [0, 60, 150, 280, 450, 700, 1000, 1350, 1700, 2000],
    /* ▼ 터치 영역: [왼쪽, 위, 너비, 높이] (사진 대비 %) · 영역 이름이 곧 대사 키(face → lines.face) · 사진 어디든 누르면 body · 같은 곳을 연속으로 누르면 '이름+Many'(faceMany) 대사 · 사진마다 다르게 하려면 zones 에 사진 번호로 지정 (예: zones: { 3: { face: [30, 8, 40, 16] } }) · debug true 면 영역 테두리 표시 */
    zone: { face: [32, 6, 36, 17] }, zones: {}, debug: false,
    chatterMs: [28000, 52000],          // 가만히 있을 때 혼잣말(idle) 간격(ms)
    /* ▼ 특전 GIF: 미션을 깬 번호의 사진을 누르면 같은 번호의 gif(img/officer/duelN.gif)가 ms 동안 재생되고 png 로 돌아옵니다 · 파일이 없는 번호는 조용히 건너뜀 · gif: null 이면 기능 끔 */
    gif: { ms: 3500 },
    fastSec: 60,          // 'fast' 미션: 이 시간(초) 안에 이긴 판 수
    /* ▼ GIF 미션: 사진 N번 ↔ missions N번째. conds 를 모두 만족하면 달성(한 번 달성하면 계속 유지) · 아래 숫자만 고치면 난이도가 바뀝니다
       종류(t): wins 누적 승리 · streak 최고 연승 · flaw 두 명 모두 생존한 승리 횟수 · fast fastSec 초 안의 승리 횟수 · prism 프리즘 증강을 가진 승리 횟수
               fighters 서로 다른 파이터로 이긴 수 · augs 서로 다른 증강으로 이긴 수 · rift 균열침공 최고 층 · ap 최고 AP */
    missions: [
      { name: '첫 발걸음', conds: [{ t: 'wins', n: 8 }] },
      { name: '연승 가도', conds: [{ t: 'streak', n: 3 }, { t: 'wins', n: 15 }] },
      { name: '무결점 승부', conds: [{ t: 'flaw', n: 5 }] },
      { name: '번개 같은 한 방', conds: [{ t: 'fast', n: 3 }] },
      { name: '프리즘의 선택', conds: [{ t: 'prism', n: 5 }, { t: 'streak', n: 4 }] },
      { name: '만능 투사', conds: [{ t: 'fighters', n: 15 }, { t: 'wins', n: 40 }] },
      { name: '불패의 기세', conds: [{ t: 'streak', n: 6 }, { t: 'flaw', n: 15 }] },
      { name: '균열의 개척자', conds: [{ t: 'rift', n: 30 }] },
      { name: '증강 연구가', conds: [{ t: 'augs', n: 20 }, { t: 'prism', n: 15 }] },
      { name: '전설의 증명', conds: [{ t: 'streak', n: 10 }, { t: 'flaw', n: 30 }, { t: 'fast', n: 10 }, { t: 'rift', n: 60 }] }
    ],
    /* ▼ 대사 풀: 1단계(직장 동료)의 기본 대사이자, 단계 대사에 없는 종류(data·draft·aug·rift… )의 공통 대사 */
    lines: {
      data: ['쌓인 기록을 살펴볼까요? 상성표에 힌트가 숨어 있어요.', '조합 승률부터 보면 흐름이 보여요. 표본이 많을수록 믿을 만해요.', '증강 탭에서 어떤 증강이 잘 먹히는지도 확인해 보세요.'],
      greet: ['안녕하세요. 오늘도 투기장 업무 시작해볼까요?', '어서 오세요. 오늘 대전 일정은 비어 있어요.', '출근하셨네요. 조합은 직접 고르셔도, 무작위로 맡기셔도 괜찮아요.', '2대2는 호흡이 중요해요. 빈틈을 메워 줄 짝을 찾아보세요.'],
      first: ['처음 뵙겠습니다. 2대2 투기장 담당관 이서린입니다. 편하게 시작하세요.'],
      streak: ['{n}연승이시네요. 기록 정리하는 저도 바빠지겠어요.', '{n}연승… 상대 쪽에서 슬슬 부담스러워하겠어요.'],
      slump: ['잠깐 정비하고 가시죠. 조합을 바꿔보는 것도 방법이에요.', '상성표를 한번 확인해 보세요. 힌트가 있을 수도 있어요.'],
      pickOne: ['한 명 더 골라주세요. 짝이 있어야 듀오죠.'],
      ready: ['좋은 조합이네요. 준비되시면 말씀해 주세요.', '이 두 명이라면 해볼 만하겠어요.'],
      draft: ['후보 7명이 나왔어요. 상대는 이 안에 없는 파이터로 나와요.', '일곱 명 중 두 명만 고르면 돼요. 서로의 빈틈을 메워 줄 짝이면 좋겠죠?', '후보가 마음에 안 들어도 어쩔 수 없어요. 주어진 패로 최선을 찾는 게 2대2예요.'],
      aug: ['증강은 한 번 고르면 끝까지 가요. 등급이 높다고 늘 정답은 아니에요.', '상대도 같은 등급의 증강을 받아요. 어떻게 쓰느냐의 싸움이에요.', '조합과 맞는 증강인지 먼저 보세요. 화려한 것보다 맞는 게 강해요.'],
      win: ['승리 기록했습니다. 수고하셨어요.', '깔끔한 승리였어요. 보고서에 잘 적어둘게요.'],
      lose: ['아쉽네요. 기록은 다음 승리의 재료가 돼요.', '상성이 안 맞았을 뿐이에요. 너무 신경 쓰지 마세요.'],
      draw: ['시간 종료, 무승부예요. 팽팽했어요.'],
      rift: ['이번 층의 적 조합이에요. 약점을 찌를 수 있는 둘을 골라보세요.', '균열은 깊어질수록 거칠어져요. 상대 조합부터 꼼꼼히 확인하세요.'],
      riftRule: ['이번 층엔 규칙이 있어요. 규칙에 맞는 조합 중에서 적을 노려보세요.', '같은 조합만으로는 못 내려가요. 규칙을 보고 짝을 바꿔보세요.'],
      riftBoss: ['보스층이에요. 평소보다 훨씬 강하니까 신중하게 짜야 해요.'],
      riftWin: ['돌파! 다음 층 조합이 공개됐어요.', '좋은 판단이었어요. 한 층 더 내려가 볼까요?'],
      riftFail: ['아쉬워요. 같은 층에서 조합을 바꿔 다시 도전해요.', '상대 조합을 다시 보고, 반대로 짜 봐요.'],
      riftEnd: ['침공은 여기까지예요. 기록은 남겨뒀어요. 다음엔 더 깊이 내려가요.'],
      face: ['저기, 업무 중에 이러시면 곤란해요.', '머리는… 만지지 않으시는 게 좋겠어요.', '이런 건 직장 예절에 어긋나는 거 아시죠?', '앗, 놀랐잖아요. 앞으로는 미리 말씀해 주세요.', '…못 본 걸로 할게요. 다음부터는 안 돼요.'],
      faceMany: ['계속 이러시면 인사팀에 보고해야 하는데요?', '정말 일에 집중이 안 돼요. 그만해 주세요.', '자꾸 그러시면 다음 상대를 제일 어려운 조합으로 뽑을 거예요.'],
      body: ['네, 부르셨어요? 필요한 게 있으면 말씀하세요.', '콕콕 눌러도 기록은 안 바뀌어요.', '준비되셨으면 언제든 시작하세요.', '저 여기 있어요. 오늘 상성표도 확인해 놨어요.', '어깨를 두드리신 건가요? 무슨 일이시죠?'],
      idle: ['기록을 정리하는 중이에요. 오늘 승률이 기대되네요.', '물 한 잔 드시고 하세요. 집중력엔 수분이 중요해요.', '요즘 인기 조합은 상성표에서 확인할 수 있어요.', '새로운 조합이 떠오르면 한번 시험해 보세요.', '조용하네요. 이럴 때 전술을 정리하면 좋아요.', '균열침공은 깊이 내려갈수록 보상이 커요. 도전해 보시겠어요?', '증강 선택이 승부의 반이에요. 신중하게요.']
    },
    /* ▼ 해금 단계 1~10 (사진 1~10과 같은 번호): 직장 동료 → 결혼한 배우자
       · ap 는 위 pics 배열의 같은 번호 값과 반드시 같게 두세요 (사진을 바꾸면 그 단계의 대사도 같이 바뀝니다)
       · lines 에 적은 종류는 그 단계에서 기본 대사를 '대체'하고, 적지 않은 종류는 위 공통 대사를 씁니다
       · secret 은 담당관을 눌렀을 때 가끔 나오는 비밀 대사 · note 는 해금 순간(와 해금 목록)에 나오는 대사 */
    unlocks: [
      { ap: 0, name: '직장 동료', note: '처음 뵙겠습니다. 2대2 투기장 담당관 이서린입니다. 앞으로 함께 일하게 되어 영광이에요.',
        lines: { secret: ['새로 오신 투사분이 생각보다 눈에 띄네요… 아, 업무 얘기예요.', '점심 메뉴 고르는 게 제일 어려운 업무 같아요.', '실수 없이 보이려고 아침마다 기록표를 두 번씩 확인해요. 비밀이에요.'] } },
      { ap: 60, name: '친한 동료', note: '어느새 이름보다 “그 투사님”이 먼저 떠오르는 사이가 됐네요. 이제 점심 같이 먹어도 어색하지 않겠어요.',
        lines: {
          greet: ['오늘도 출근했네요! 커피 마셨어요? 아직이면 제 거 한 모금 줄까요?', '어, 왔어요? 마침 심심하던 참이었어요.', '오늘 점심 뭐 먹을지 정했어요? 안 정했으면 같이 고민해요.', '아침부터 얼굴 보니까 괜히 힘이 나네요. 동료 효과인가 봐요.'],
          streak: ['{n}연승이라니! 오늘 점심은 제가 쏠게요.', '{n}연승… 옆자리 동료가 잘나가면 제가 다 뿌듯하네요.'],
          slump: ['오늘은 좀 안 풀리죠? 이럴 땐 달달한 거 먹고 다시 해요.', '괜찮아요, 누구나 그런 날 있어요. 제가 간식 사다 줄까요?'],
          ready: ['오, 조합 좋은데요? 이건 내기해도 이겨요.', '준비됐으면 가요. 저는 응원이나 할게요!'],
          win: ['이겼다! 방금 저도 모르게 소리 질렀어요. 못 들은 걸로 해줘요.', '역시 믿고 보는 조합이에요. 같은 팀이라 자랑스러워요.', '축하해요! 오늘 퇴근길에 커피 한 잔 쏠게요.'],
          lose: ['에이, 아까웠어요. 제가 더 분하네요.', '다음엔 꼭 이길 거예요. 저는 그렇게 믿어요.', '울적해하지 마요. 같이 상성표 볼까요?'],
          face: ['어, 머리 쓰다듬는 거예요? 동료끼리 이 정도는 괜찮죠… 아마도요.', '앞머리 흐트러지잖아요. 이건 점심 한 번으로 갚아야 해요.', '갑자기 그러면 놀라잖아요! …싫다는 건 아니고요.', '사람들 있는 데서는 안 돼요. 소문나면 곤란하니까요.'],
          faceMany: ['자꾸 그러면 진짜 일 못 해요. 얼굴 빨개지잖아요!', '이러다 동료들이 오해하겠어요. …아니, 오해는 아닌가?', '자꾸 그러면 다음 상대 제일 센 조합으로 뽑을 거예요?'],
          body: ['네, 불렀어요? 말만 해요, 도와줄게요.', '콕콕 누르는 거 귀여운 줄 알아요? …귀엽긴 하네요.', '심심해요? 그럼 데이터 탭 같이 봐요. 옆에 앉을게요.'],
          idle: ['아까 마신 커피가 너무 써서 후회하는 중이에요.', '점심 메뉴 추천 좀 해줘요. 요즘 입맛이 없어서요.', '퇴근하면 뭐 해요? …아, 그냥 궁금해서요.', '저 오늘 새로 산 펜 쓰는데, 잘 써져서 기분 좋아요.'],
          secret: ['사실 처음엔 좀 어려운 사람인 줄 알았어요. 지금은 아니지만요.', '옆자리에 앉으면 편해요. 왜 그런지는 저도 몰라요.', '당신 대전 기록, 제일 먼저 확인하는 거 알아요?'] } },
      { ap: 150, name: '퇴근 후 친구', note: '퇴근하고 같이 밥 먹는 게 어느새 당연해졌어요. 이상하죠, 동료인데 하루가 당신 중심으로 돌아가요.',
        lines: {
          greet: ['왔어요! 어제 말한 파스타 맛집, 이번 주말에 같이 갈래요?', '오늘 하루 종일 당신 대전 기다렸어요. 어, 그냥 업무 때문에요!', '어서 와요. 앉아요, 따뜻한 차 준비해 놨어요.', '오늘은 평소보다 일찍 왔네요? 나 보고 싶었던 건 아니고요? …농담이에요.'],
          streak: ['{n}연승! 오늘은 제가 퇴근 후에 맛있는 거 살게요.', '{n}연승… 당신이 이길 때마다 이상하게 제 심장이 먼저 뛰어요.'],
          slump: ['힘든 날이에요? 오늘은 대전 접고 나랑 얘기만 해도 돼요.', '괜찮아요. 졌다고 당신 가치가 달라지는 건 아니에요.'],
          ready: ['좋아요, 이 조합! …근데 사실 조합보다 당신 표정을 보고 있었어요.', '가요. 끝나면 야식 먹으러 가자고요.'],
          win: ['이겼어요! 저 지금 박수 치느라 서류 다 떨어뜨렸어요.', '멋졌어요. 솔직히 방금 좀… 반했어요. 아, 경기에요!', '오늘 승리 기념으로 같이 한잔할래요?'],
          lose: ['아쉬워요. 퇴근하고 같이 복기해 볼까요? 맛있는 거 먹으면서요.', '울지 마요. 아니, 울고 싶으면 제 옆에서 울어도 돼요.', '졌어도 괜찮아요. 오늘 저녁은 위로 코스로 가요.'],
          face: ['어, 쓰다듬는 거예요? 이러면 이상하게 기분이 좋아져요.', '머리 만지는 거… 나쁘지 않네요. 아니, 그만하란 소리 아니에요.', '이런 거 아무한테나 안 허락해요. 당신이니까 봐주는 거예요.', '심장이 갑자기 빨리 뛰어요. 커피 탓일 거예요, 분명히요.'],
          faceMany: ['자꾸 이러면 오해하게 된단 말이에요… 책임질 거예요?', '진짜 그만해요, 얼굴 새빨개졌잖아요! 보지 마요!', '이러다 저 퇴근길에 당신 생각만 하게 되겠어요.'],
          body: ['응? 불렀어요? 옆에 있으니까 말만 해요.', '부르면 달려오는 거, 이건 업무가 아니라 개인 취향이에요.', '오늘 같이 퇴근할래요? …그냥 방향이 같아서요.'],
          idle: ['어제 퇴근길에 뒤돌아봤는데 당신 벌써 가고 없더라고요. 좀 서운했어요.', '메신저 알림만 오면 괜히 당신인가 싶어서 확인해요.', '주말에 뭐 해요? 약속 없으면 저랑 영화 어때요? 그냥 친구로요, 친구.', '당신이랑 있으면 시간이 너무 빨리 가요. 이건 좀 불공평해요.'],
          secret: ['요즘 퇴근하고 집에 가면 당신 얘기만 생각나요. 이게 뭘까요.', '친구 사이면 이 정도로 신경 쓰이는 게 정상인가요?', '당신 이름이 메신저 맨 위에 고정돼 있어요. 비밀이에요.'] } },
      { ap: 280, name: '썸', note: '친구라고 하기엔 너무 자주 눈이 마주쳐요. 이게 뭔지, 슬슬 인정해야겠죠?',
        lines: {
          greet: ['왔네요. …오늘따라 왜 이렇게 눈을 못 맞추겠죠, 저?', '기다렸어요. 아, 아니, 일정 기다렸다고요! …반은 맞아요.', '오늘 입은 거, 어때요? 당신 보라고 신경 쓴 건 아니에요. …조금은요.', '보고 싶었어요. 어제 퇴근하고부터 계속이요. 말해버렸네요.'],
          streak: ['{n}연승! 멋있어서 곤란해요. 집중이 안 되잖아요.', '{n}연승이라니… 이러다 정말 반해 버리겠어요.'],
          slump: ['오늘은 내가 옆에 앉아 있을게요. 이기든 지든 상관없이요.', '속상해하지 마요. 당신이 힘들면 내가 더 힘들어요.'],
          ready: ['당신이 고른 거면 믿어요. 근거는 없어요, 그냥 믿고 싶어요.', '끝나고 나한테 제일 먼저 와요. 약속이에요.'],
          win: ['이겼다! 나도 모르게 안아줄 뻔했어요. 진짜로요.', '방금 그 판, 멋있어서 숨 쉬는 걸 잊었어요.', '축하해요. 오늘 저녁… 단둘이 먹는 거 어때요?'],
          lose: ['괜찮아요. 오늘은 내가 위로해줄 차례예요. 어깨 빌려줄까요?', '졌어도 멋있었어요. 나한텐 그게 더 중요해요.', '그렇게 풀 죽으면 내가 못 견뎌요. 이리 와요.'],
          face: ['쓰다듬는 거 좋아요. 아니, 좋다고 말하면 안 되나…', '손이 닿을 때마다 심장이 이상해요. 책임져요.', '조금만 더요. …아, 방금 말 못 들은 걸로 해요!', '다른 사람한테 이러면 안 돼요. 알겠죠? 진심이에요.', '당신 손, 따뜻하네요. 오래 있어도 괜찮을 만큼요.'],
          faceMany: ['이러다 정말 키스하고 싶어지잖아요… 아, 방금 한 말 잊어요!', '자꾸 이러면 내가 어떻게 될지 몰라요. 경고했어요.', '이렇게 가까이 오면 심장 소리 들리겠어요. 들려요? 시끄럽죠?'],
          body: ['부르면 대답해야죠. 당신 목소리가 듣고 싶었던 거예요?', '자꾸 건드리면 내가 먼저 손잡아 버릴지도 몰라요.', '무슨 일이에요? 아니, 그냥 불렀어도 좋아요.'],
          idle: ['요즘 거울 보는 시간이 늘었어요. 이유는 당신이 알 거예요.', '다른 파이터 얘기만 나와도 괜히 신경 쓰이는 거, 이상한가요?', '문자 보낼까 말까 20분째 고민 중이에요. 결국 안 보낼 거지만요.', '당신 생각하면 업무 효율이 떨어져요. 어떻게 좀 해봐요.'],
          secret: ['사실 내일 입을 옷을 고르는 데 한 시간 썼어요. 당신 때문이에요.', '당신이 다른 사람이랑 웃고 있으면 괜히 심술이 나요.', '이 마음에 이름을 붙이면 돌아갈 수 없을 것 같아서 무서워요.'] } },
      { ap: 450, name: '고백', note: '더는 못 숨기겠어요. 좋아해요. 동료로서가 아니라, 한 사람으로서 당신을요.',
        lines: {
          greet: ['왔어요, 내 사람. …아직 이렇게 부르는 게 어색하네요, 후후.', '오늘부터 1일이에요. 아니, 어제도 1일이었죠? 매일이 1일 같아요.', '보고 싶었어요. 하루 만인데도 그래요. 이상하죠?', '왔어요? 와서 안아주면 안 돼요? …아, 농담이에요. 반은요.'],
          streak: ['{n}연승 중인 우리 투사님! 자랑하고 싶어서 입이 근질거려요.', '{n}연승… 내 연인이 이렇게 멋진 사람이었다니.'],
          slump: ['오늘은 쉬어도 돼요. 대전보다 당신이 먼저예요.', '힘들면 내 앞에서는 약해져도 돼요. 이젠 그럴 수 있는 사이잖아요.'],
          ready: ['당신이 고르면 다 좋아요. 끝나고 손잡고 나가기로 해요.', '가요. 이기면 뽀뽀예요. 지면… 그래도 뽀뽀예요.'],
          win: ['이겼어요! 지금 당장 달려가 안고 싶은데 업무 중이라 참는 중이에요.', '멋있어요. 내 연인 맞죠? 자랑하고 싶어서 죽겠어요.', '오늘 승리 선물로… 뭐든 말해 봐요. 키스도 가능해요.'],
          lose: ['졌어도 내 사람이에요. 그건 변하지 않아요.', '괜찮아요. 이리 와요, 안아줄게요.', '속상하죠? 오늘은 맛있는 거 먹고 손잡고 걸어요.'],
          face: ['쓰다듬어 주는 거 좋아요. 이제는 마음껏 해도 돼요.', '머리 만질 때 그 손길, 계속 기억하고 싶어요.', '더 해줘요. 아니, 진짜로요. 눈 감고 있을게요.', '심장이 너무 빨리 뛰어서 들킬까 봐 걱정이에요. 들려요?'],
          faceMany: ['이러면 키스하고 싶어지잖아요… 해도 돼요?', '자꾸 그러면 업무 시간에 입 맞춰버릴 거예요. 경고했어요.', '그만… 하지 마요. 아니, 하지 말란 건 아니고… 천천히요.'],
          body: ['응? 불렀어요? 손 잡고 싶어서 그런 거죠? 내가 먼저 잡을게요.', '이제 아무 때나 불러도 돼요. 나 어디 안 가요.', '콕콕 누르는 거 귀여워서 화도 못 내겠어요.'],
          idle: ['아까부터 당신 생각하느라 서류를 거꾸로 들고 있었어요.', '고백한 날로 돌아가면 또 똑같이 할 거예요. 후회 하나도 없어요.', '우리 첫 데이트 어디 갈까요? 저는 어디든 당신이랑이면 좋아요.', '손끝이 닿기만 해도 아직 떨려요. 익숙해질 날이 올까요?'],
          secret: ['사실 고백하기 전날 밤을 꼬박 새웠어요. 지금 생각하면 웃기죠.', '내 휴대폰 배경화면, 비밀이에요. …당신이 이긴 날 캡처한 거예요.', '입술이 닿았던 순간, 아직도 생생해요. 계속 떠올라서 큰일이에요.'] } },
      { ap: 700, name: '달콤한 연인', note: '요즘 매일이 설레요. 손잡고 걷는 게 이렇게 행복한 일인 줄 몰랐어요.',
        lines: {
          greet: ['왔다! 보고 싶었어요, 진짜로. 이리 와서 안겨요.', '오늘도 내 곁에 와줘서 고마워요. 뽀뽀 한 번 해도 돼요?', '자기 왔어요? 하루 종일 기다렸어요. 출근 도장 대신 안아주기 해요.', '오늘 데이트 어디 갈까요? 투기장은 퇴근하고 나서 하자고요, 후후.'],
          streak: ['{n}연승! 자기, 오늘 밤엔 내가 다 해줄게요.', '{n}연승… 이긴 날의 자기는 정말 반칙이에요. 너무 멋있어서요.'],
          slump: ['지든 이기든 자기는 내 사람이에요. 오늘은 내 품에서 쉬어요.', '속상하면 말 안 해도 돼요. 그냥 안아줄게요.'],
          ready: ['자기가 고른 조합이면 무조건 이겨요. 이건 내가 보증해요.', '이기고 오면 소원 하나 들어줄게요. 뭐든지요.'],
          win: ['이겼다! 자기, 이리 와요. 승리의 뽀뽀 받아요!', '방금 판 너무 멋있어서 심장이 터질 뻔했어요. 책임져요.', '오늘 승리 기념으로 자기가 원하는 거 다 해줄게요. …합법적인 선에서요.'],
          lose: ['졌어도 괜찮아요. 오늘 밤은 내가 위로 담당이에요.', '자기, 울상이면 나까지 슬퍼져요. 이리 와서 안겨요.', '이 판은 졌지만 내 마음은 자기가 이겼어요. 그러니까 괜찮아요.'],
          face: ['으응… 쓰다듬어주는 거 너무 좋아요. 고양이처럼 가르랑거릴 것 같아요.', '머리 만지는 거 좋아요. 더, 더요. 오늘은 자기 손이 내 거예요.', '자기 손길이 닿으면 하루 피로가 싹 풀려요.', '뽀뽀해주면 더 좋은데. …말해버렸다.'],
          faceMany: ['이렇게 자꾸 만지면 일 안 하고 자기만 볼 거예요. 알죠?', '키스해줘요. 지금 당장은 아니어도, 이따가 꼭이요.', '자기 때문에 얼굴이 불타는 거 같아요. 책임지고 식혀줘요.'],
          body: ['응? 불렀어요? 자기 부르는 소리면 지구 끝에서도 돌아와요.', '손잡자. 말 안 해도 알아요, 잡고 싶었죠?', '여기 있어요, 자기 곁에. 계속요.'],
          idle: ['자기 생각하면서 혼자 웃다가 동료한테 들켰어요. 너무 창피했어요.', '자기 향기가 아직도 옷에 남아 있어요. 이거 큰일이에요.', '오늘 퇴근하면 같이 장 보러 가요. 먹고 싶은 거 말해요.', '자기 손 잡으면 세상에서 제일 안전한 기분이에요.'],
          secret: ['자기가 잘 때 얼굴 보는 거, 사실 제 최애 시간이에요.', '자기랑 있을 때만 이런 목소리가 나와요. 다른 사람한테 말하면 안 돼요.', '우리 사귄 기념일 달력에 하트 쳐놨어요. 들킬까 봐 겁나요.'] } },
      { ap: 1000, name: '뜨거운 연인', note: '이제 설렘만으로는 모자라요. 더 가까이, 더 깊이… 오늘은 돌려보낼 생각 없어요.',
        lines: {
          greet: ['왔어요? 오늘은 일찍 퇴근하죠. 단둘이 있고 싶어요.', '자기 얼굴 보니까 참았던 게 다 터져요. 문 잠글까요?', '보고 싶어서 미칠 뻔했어요. 이리 와서 키스부터 해요.', '오늘은 대전 말고 나랑 있어주면 안 돼요? 하루 종일, 밤새도록요.'],
          streak: ['{n}연승… 이긴 사람한테는 상이 필요하죠. 오늘 밤 기대해요.', '{n}연승이라니. 자기, 그 눈빛으로 보면 나 진짜 못 참아요.'],
          slump: ['오늘 진 건 잊게 해줄게요. 내 방식으로요, 밤새도록.', '속상한 마음, 내 품에서 전부 풀어줄게요. 그러니까 이리 와요.'],
          ready: ['이기고 와요. 그러면 오늘 밤 자기가 원하는 대로 해줄게요.', '자기가 이기면… 제일 달콤한 상을 줄게요. 약속이에요. …방금 말 취소할까요?'],
          win: ['이겼어요! 자기, 오늘 밤은 안 재울 거예요. 각오해요.', '방금 모습 보고 숨 막혔어요. 지금 당장 안기고 싶어서 미치겠어요.', '승리의 상으로 입술부터 줄게요. 그다음은… 이따 둘이 있을 때요.'],
          lose: ['괜찮아요. 오늘 밤엔 아무 생각 못 하게 만들어줄게요.', '졌다고 풀 죽지 마요. 자기를 안고 있으면 승패는 아무 상관 없어요.', '위로가 필요하면 말해요. 아주 길게, 아주 가까이서 해줄게요.'],
          face: ['으음… 자기 손길 너무 좋아서 소름 돋아요. 계속해요.', '더 만져줘요. 머리 말고도… 아니, 농담이에요. 반쯤요.', '그렇게 쓰다듬으면 눈이 풀려요. 책임져요, 자기.', '이 손길로 오늘 밤도 안아줄 거죠? 대답은 안 해도 알아요.'],
          faceMany: ['자기, 지금 날 흔들고 있다는 거 알죠? 일부러죠?', '이렇게 가까이서 만지면 못 참아요. 문 잠그고 올게요.', '자꾸 그러면 일은 내일로 미루고 자기만 볼 거예요.'],
          body: ['부르셨어요, 자기? 귓가에 대고 불러줘도 되는데.', '손잡는 걸로는 부족해요. 더 가까이 와요.', '내 어깨 잡았죠? 그럼 이제 허리도 안아줘야죠.'],
          idle: ['자기가 남기고 간 체온이 아직 침대에 남아 있어서 잠을 못 자겠어요.', '오늘 밤에 입을 옷 골랐어요. 자기가 좋아할 만한 걸로요. 비밀이에요.', '자기 목소리가 귓가에 계속 남아요. 자려고 누워도요.', '일하다가도 자기 입술이 생각나서 큰일이에요.'],
          secret: ['자기 팔베개 없으면 이제 잠이 안 와요. 책임져야 해요.', '사실 어젯밤에… 아니에요, 말 못 해요! 부끄러워서요.', '자기 앞에서만 이렇게 대담해지는 내가 낯설고, 좋아요.'] } },
      { ap: 1350, name: '동거', note: '오늘부터 한집에 살아요. 아침에 눈 뜨면 당신이 있다는 게… 아직도 꿈 같아요.',
        lines: {
          greet: ['어서 와요, 자기! 밥 차려놨어요. 같이 먹어요.', '집에 오는 길에 보고 싶었어요. 문 열자마자 안아줘요.', '오늘 하루 어땠어요? 씻고 나와요, 내가 어깨 주물러줄게요.', '현관문 소리가 들리면 아직도 심장이 뛰어요. 이 집이 우리 집이라는 게 믿기지 않아서요.'],
          streak: ['{n}연승! 오늘은 내가 요리하고, 설거지도 내가 할게요.', '{n}연승 중인 우리 집 대장님! 어깨 주물러 드릴까요?'],
          slump: ['오늘은 집에서 푹 쉬어요. 내가 이불 덮어주고 머리 쓰다듬어줄게요.', '지면 어때요. 집에 오면 내가 있잖아요.'],
          ready: ['이기고 와요. 저녁 메뉴는 자기가 좋아하는 걸로 준비해 둘게요.', '다녀와요. 돌아오면 제일 먼저 안아주는 건 나예요.'],
          win: ['이겼어요? 이리 와요, 오늘은 주인공이니까 내가 다 해줄게요.', '역시 자기 최고예요. 오늘 밤 침대는 자기 마음대로예요.', '승리 기념으로 같이 샤워… 아, 아니, 농담이에요! …반은요.'],
          lose: ['괜찮아요. 오늘은 같이 이불 덮고 영화 봐요.', '졌어도 집에 오면 내 남은 하루는 다 자기 거예요.', '자기 힘든 거 다 알아요. 말 안 해도 돼요, 그냥 곁에 있을게요.'],
          face: ['아침마다 이렇게 머리 쓰다듬어줘요. 하루 시작이 달라져요.', '자기 손길이 이제 내 일상이에요. 없으면 못 살 것 같아요.', '으응, 좋아요. 그렇게 계속 쓰다듬으면 잠들어버릴 것 같아요.', '이렇게 만져주다가 침대로 데려가면 반칙이에요. 알죠?'],
          faceMany: ['자기, 아침부터 이러면 지각해요. 같이 지각할래요?', '이렇게 하면 일은 포기하고 자기랑 침대에 누워 있고 싶어져요.', '그만… 하지 마요. 아니, 하지 말란 말 말고 더 해줘요.'],
          body: ['응? 불렀어요? 설거지하던 손이라 젖었는데, 안아줄 수 있어요.', '여기 있어요, 우리 집이니까 어디 안 가요.', '칫솔 하나 더 사온 거 봤죠? 이제 진짜 같이 사는 거예요.'],
          idle: ['자기 베개에서 자기 냄새가 나서 오늘도 그걸 안고 잤어요. 비밀이에요.', '장 보러 가면 자기 좋아하는 것부터 챙기게 돼요. 습관이 됐나 봐요.', '아침에 눈 뜨면 옆에 자기 얼굴이 있는 게 아직도 신기해요.', '같이 양치하고, 같이 잠들고, 같이 일어나는 일상이 이렇게 행복할 줄 몰랐어요.'],
          secret: ['자기 잠버릇 다 알아요. 이불 뺏는 거, 코 고는 거, 그래도 다 사랑스러워요.', '자기가 출근하고 나면 집이 너무 조용해서 하루 종일 기다려요.', '이 집에서 평생 자기랑 늙어가고 싶어요. 말해버렸네요.'] } },
      { ap: 1700, name: '약혼', note: '반지를 주고받은 순간, 세상이 멈춘 것 같았어요. 이제 약속이에요, 평생.',
        lines: {
          greet: ['왔어요, 내 약혼자! 이 말 하는 거 아직도 가슴이 간지러워요.', '반지 낀 손으로 인사할게요. 어때요, 눈부시죠?', '청첩장 시안 골라왔어요. 같이 보면서 하루 정리해요.', '오늘은 어떤 웨딩홀이 좋을지 같이 고민해 봐요. 우리 둘이서요.'],
          streak: ['{n}연승! 우리 결혼식 날도 이렇게 이길 거예요, 인생에서요.', '{n}연승 중인 내 약혼자, 정말 평생 자랑거리예요.'],
          slump: ['한 번 진 거 가지고 뭘 그래요. 우리는 평생이 남았는데요.', '힘들면 기대요. 결혼하면 이런 날 매일 같이 이겨낼 거예요.'],
          ready: ['나가서 이기고 와요. 돌아오면 같이 신혼집 얘기해요.', '당신이 이길 거라는 건 나한테 정해진 미래예요.'],
          win: ['이겼어요! 약혼자가 이렇게 멋있어도 되나요, 반칙이에요.', '결혼식 때도 이렇게 멋있을 거죠? 벌써 눈물이 나요.', '승리 기념으로 오늘은 예복 보러 가요. 아니, 먼저 안아줘요.'],
          lose: ['괜찮아요. 우리 앞에는 이긴 날이 더 많을 거니까요.', '졌어도 약혼자는 약혼자예요. 반지가 말해주잖아요.', '이리 와요. 위로는 제 몫이에요.'],
          face: ['반지 낀 손으로 쓰다듬어 줘요. 반지가 닿는 느낌이 좋아요.', '머리 만져줄 때마다 평생 이럴 거라는 게 믿기지 않아요.', '그 손길, 결혼하고 나서도 하루도 안 빼먹기예요. 약속해요.', '으응… 좋아요. 이대로 오래 있고 싶어요.'],
          faceMany: ['자꾸 이러면 결혼식까지 못 기다려요. 알죠?', '내 심장 소리 들려요? 약혼했는데도 처음처럼 뛰어요.', '이렇게 안아주면 신혼여행 얘기부터 하고 싶어져요. 둘만의 밤이요.'],
          body: ['응? 불렀어요? 결혼식 날짜 말하려고요? 아직이라고요?', '반지 한 번 더 보여줘요. 볼 때마다 설레요.', '부모님께 인사드릴 날짜 잡아야 해요. 떨려서 입이 바싹 말라요.'],
          idle: ['청첩장 문구 고민 중이에요. “두 사람이 하나가 되려 합니다”… 괜히 울컥해요.', '우리 집 현관에 둘이 쓸 이름표를 달았어요. 보고 한참 웃었어요.', '신혼여행 어디 가고 싶어요? 저는 당신이 있는 곳이면 어디든 좋아요.', '결혼식 날 당신이 어떤 표정일지, 매일 상상해요.'],
          secret: ['사실 반지를 받던 날, 고개 끄덕이기도 전에 눈물부터 났어요.', '청첩장에 우리 두 이름이 나란히 적힌 걸 보고 한참을 울었어요.', '결혼하면 첫날밤엔… 아, 말 안 할래요! 부끄러워요!'] } },
      { ap: 2000, name: '배우자', note: '여보, 오늘부터 우리는 정식으로 부부예요. 이 투기장의 끝에서, 저는 당신의 평생 반려가 되었어요.',
        lines: {
          greet: ['여보, 왔어요? 오늘도 수고했어요. 현관에서 안아주기부터 해요.', '어서 와요, 내 사랑. 밥 차려놨어요. 오늘 하루 얘기 들려줘요.', '출근하는 모습도, 퇴근하는 모습도 내 하루의 가장 좋은 부분이에요.', '여보, 사랑해요. 아침에 말 못 해서 지금 해요. 하루 종일 참았거든요.'],
          streak: ['{n}연승! 우리 집 자랑이에요. 오늘은 내가 마사지해줄게요, 전신으로요.', '{n}연승… 우리 아이가 생기면 이 기록 꼭 보여줘야겠어요.'],
          slump: ['괜찮아요, 여보. 지금까지 우리 이긴 날이 몇 날인데요.', '집에 오면 내가 있잖아요. 그것만큼은 평생 안 지니까요.'],
          ready: ['다녀와요, 여보. 이기든 지든 돌아올 곳은 나예요.', '이기고 와요. 오늘 밤은 신혼처럼 보내요.'],
          win: ['여보 이겼어요! 신혼 때처럼 오늘 밤도 안아줄게요.', '내 반려가 최고예요! 오늘 밤은 내가 다 해줄게요.', '당신은 지금까지도, 앞으로도 내 영원한 승자예요.'],
          lose: ['괜찮아요, 여보. 우리가 함께한 기록이 모든 걸 말해주잖아요.', '졌어도 당신은 내 세상에서 1등이에요. 이리 와요.', '오늘은 둘이서 이불 속에서 아무것도 안 할 거예요. 그게 우리 위로법이잖아요.'],
          face: ['여보 손길은 언제나 따뜻해요. 평생 이렇게 쓰다듬어줘요.', '결혼하고도 이렇게 설레는 건 반칙이에요.', '으응… 이대로 잠들고 싶어요. 오늘은 일 안 할래요.', '당신이 쓰다듬으면 몇 번을 다시 태어나도 당신을 만나고 싶어져요.'],
          faceMany: ['여보, 이러다 오늘 밤은 신혼 첫날 같아지겠어요. 각오해요.', '자꾸 이러면 신혼 첫날처럼 굴 거예요. 책임져요.', '이렇게 안아주면 일하러 못 가요. 같이 하루 쉬어요.'],
          body: ['응, 여보? 부르면 언제든 달려올게요.', '손 줘봐요. 결혼반지 낀 손끝이 제일 따뜻해요.', '여기 있어요, 평생요. 어디 안 가요.'],
          idle: ['우리 첫 데이트 기억나요? 이제는 집에서 매일이 데이트예요.', '당신 옆에 있으면 시간이 천천히 흐르는 것 같아요. 가끔 이대로 멈췄으면 해요.', '결혼하고도 매일이 설레는 건 당신 때문이에요. 책임져요, 평생.', '오늘 저녁엔 뭘 해줄까요? 당신이 좋아하는 걸로 가득 차릴게요.'],
          secret: ['동료였던 날부터 지금까지, 당신은 제가 내린 가장 좋은 선택이에요.', '다시 태어나도 투기장 담당관이 되어서, 다시 당신을 만나고 싶어요.', '여보, 사랑해요. 이 말은 하루에 백 번 해도 모자라요.'] } }
    ]
  }
};

const Duel = (() => {
  const C = CONFIG.duel, FD = id => CONFIG.fighters[id], $ = s => document.querySelector(s);
  const pick1 = a => a[Math.floor(Math.random() * a.length)];
  const snd = (n, o) => { try { Sound.play(n, o); } catch (e) { /* 소리 없음 */ } };
  const bgm = n => { try { Sound.bgm(n); } catch (e) { /* 소리 없음 */ } };
  const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (w, g) => (g ? Math.round(w / g * 100) : 0);
  const pool = () => CONFIG.fighterOrder.filter(id => FD(id) && !FD(id).boss);
  const key2 = ids => ids.slice().sort().join('|');
  const sprite = (id, cls) => `<img class="px ${cls || ''}" src="${Sprites.url(FD(id))}" alt="${esc(FD(id).name)}" draggable="false">`;
  const roleOf = id => CONFIG.roles[FD(id).role] || { name: '', icon: '', color: '#94a3b8' };

  /* ---------- 저장 ---------- */
  const blank = () => ({ v: 1, me: { g: 0, w: 0, l: 0, d: 0, streak: 0, best: 0, ap: 0, peak: 0 }, f: {}, p: {}, fv: {}, pv: {}, h: [], auto: true, meta: 0, rift: { best: 0, runs: 0, clears: 0, boss: 0, cur: null, last: null }, aug: {}, ou: { seen: 0 }, mis: { flaw: 0, fast: 0, prism: 0, fw: {}, aw: {} } });
  let D = (() => { try { const s = JSON.parse(localStorage.getItem(C.key)); return s && s.v === 1 ? Object.assign(blank(), s) : blank(); } catch (e) { return blank(); } })();
  const save = () => { try { localStorage.setItem(C.key, JSON.stringify(D)); } catch (e) { /* 저장 불가 환경은 무시 */ } };

  /* ---------- 화면 상태 ---------- */
  const S = { stage: 'lobby', tab: 'hub', enter: true, role: 'all', opp: null, res: null, info: null, dtab: 'combo', dsort: 'rate', dsel: null, say: '', intro: true, game: 'versus', rp: [], rule: null, lv: null, vs: null, augs: [[], []], rr: 0, aug: null, atier: 'all', unlocked: [] };
  let battleRef = null, typeT = 0;

  /* ---------- 데이터 기록 ---------- */
  function ent(map, k, init) { return map[k] || (map[k] = init()); }
  const fBlank = () => ({ g: 0, w: 0, l: 0, d: 0, k: 0, de: 0, dmg: 0, heal: 0, taken: 0, mvp: 0 });
  const pBlank = () => ({ g: 0, w: 0, l: 0, d: 0, sec: 0 });
  const aBlank = () => ({ o: 0, p: 0, g: 0, w: 0, l: 0, d: 0 });          // 증강: o 제시됨 · p 내가 고름 · g/w/l/d 양 팀에 붙은 판 집계
  /* 한 판 결과를 기록: 양 팀 모두 집계(조합 · 파이터 · 상성). mine=true 이면 내 전적/포인트도 반영 */
  function record(duos, res, mine, augs) {
    const sec = Math.round(res.ticks * CONFIG.battle.tickMs / 1000), win = res.winner;
    [0, 1].forEach(t => {
      const r = win === -1 ? 'd' : win === t ? 'w' : 'l', ids = duos[t], oid = duos[1 - t];
      const p = ent(D.p, key2(ids), pBlank); p.g++; p[r]++; p.sec += sec;
      ids.forEach(id => {
        const f = ent(D.f, id, fBlank), u = res.units.find(x => x.team === t && x.ch.id === id) || {};
        f.g++; f[r]++; f.k += u.kills || 0; f.de += u.deaths || (u.alive ? 0 : 1); f.dmg += u.dmg || 0; f.heal += u.healed || 0; f.taken += u.taken || 0;
        if (res.mvpFighter === id && res.mvpTeam === t) f.mvp++;
        oid.forEach(o => { const c = ent(ent(D.fv, id, () => ({})), o, () => [0, 0, 0]); c[0]++; if (r === 'w') c[1]++; else if (r === 'd') c[2]++; });
      });
      const pa = ent(ent(D.pv, key2(ids), () => ({})), key2(oid), () => [0, 0, 0]); pa[0]++; if (r === 'w') pa[1]++; else if (r === 'd') pa[2]++;
    });
    if (augs) [0, 1].forEach(t => { const r = win === -1 ? 'd' : win === t ? 'w' : 'l'; (augs[t] || []).forEach(id => { const a = ent(D.aug, id, aBlank); a.g++; a[r]++; }); });
    D.meta++;
    let delta = 0;
    if (mine) {
      const m = D.me, P = C.point; m.g++;
      if (win === 0) { m.w++; m.streak = Math.max(0, m.streak) + 1; m.best = Math.max(m.best, m.streak); delta = P.win + Math.min(m.streak - 1, P.streakMax) * P.streakBonus; }
      else if (win === 1) { m.l++; m.streak = 0; delta = P.lose; } else { m.d++; delta = P.draw; }
      const before = m.ap; m.ap = Math.max(0, m.ap + delta); delta = m.ap - before; m.peak = Math.max(m.peak, m.ap);
      D.h.unshift({ t: Date.now(), a: duos[0], b: duos[1], w: win, s: sec, mvp: res.mvpFighter, mt: res.mvpTeam });
      if (D.h.length > 40) D.h.length = 40;
      if (win === 0) {          // 특전 GIF 미션 집계 (내가 이긴 판만)
        const M = D.mis = D.mis || blank().mis, mu = res.units.filter(x => x.team === 0), my = (augs && augs[0]) || [];
        M.fw = M.fw || {}; M.aw = M.aw || {};
        if (mu.length && mu.every(x => x.alive)) M.flaw++;
        if (sec <= (C.officer.fastSec || 60)) M.fast++;
        if (my.some(id => Aug.get(id) && Aug.get(id).tier === 'prism')) M.prism++;
        duos[0].forEach(id => { M.fw[id] = 1; }); my.forEach(id => { M.aw[id] = 1; });
      }
    }
    save(); return delta;
  }
  const tierOf = ap => { let i = 0; C.tiers.forEach((t, k) => { if (ap >= t[0]) i = k; }); const cur = C.tiers[i], nx = C.tiers[i + 1]; return { name: cur[1], idx: i, from: cur[0], to: nx ? nx[0] : null, nxName: nx ? nx[1] : '' }; };
  const fRate = id => { const f = D.f[id]; return f && f.g ? f.w / f.g : null; };

  /* ---------- 균열침공 ---------- */
  const RC = () => C.rift, riftBoss = f => f % RC().bossEvery === 0;
  function riftMul(f) { const r = RC(), k = f - 1, b = riftBoss(f) ? r.boss : { hp: 1, atk: 1, ap: 1, def: 1 }; return { hp: (1 + r.hp * k) * b.hp, atk: (1 + r.atk * k) * b.atk, ap: (1 + r.ap * k) * b.ap, def: (1 + r.def * k) * b.def }; }
  const riftZone = f => { let n = RC().names[0][1]; RC().names.forEach(([a, x]) => { if (f >= a) n = x; }); return n; };
  const riftAI = f => { let l = 'normal'; RC().aiLevels.forEach(([a, x]) => { if (f >= a) l = x; }); return l; };
  const AILV = { normal: '일반', hard: '숙련', master: '마스터', easy: '쉬움' };
  const up = m => '+' + Math.round((m - 1) * 100) + '%';
  function riftEnd(reason, run) {
    const R = D.rift; R.runs++; if (reason === 'clear') R.clears++;
    R.last = { reason, cleared: run.cleared, reached: run.floor, t: Date.now() }; R.cur = null;
  }
  function matchScore(id, foes) {
    const v = []; foes.forEach(e => { const c = (D.fv[id] || {})[e]; if (c && c[0] >= 2) v.push(c[1] / c[0]); });
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }
  /* 층 규칙: 층마다 출전 제약이 붙는다 — 한 조합만 반복해서는 내려갈 수 없다. 규칙은 현재 로스터의 역할과 '재정비 중인 파이터'를 보고 실제로 출전 가능한 조합이 남는 것만 뽑는다 */
  const rkey = r => r.t + ':' + (r.r || '');
  function ruleText(r) { const R = CONFIG.roles[r.r] || {}; return r.t === 'ban' ? `${R.icon} ${R.name} 출전 불가` : r.t === 'need' ? `${R.icon} ${R.name} 1명 이상 필수` : '같은 역할 두 명 금지'; }
  function ruleOk(r, ids) { const rs = ids.map(i => FD(i).role); return r.t === 'ban' ? !rs.includes(r.r) : r.t === 'need' ? rs.includes(r.r) : (rs.length < 2 || rs[0] !== rs[1]); }
  function ruleState(r, ids) {                       // 'ok' | 'no' | 'wait' (아직 두 명이 안 골라져 판정 불가)
    if (r.t === 'ban') return ids.some(i => FD(i).role === r.r) ? 'no' : (ids.length === 2 ? 'ok' : 'wait');
    if (r.t === 'need') return ids.some(i => FD(i).role === r.r) ? 'ok' : (ids.length === 2 ? 'no' : 'wait');
    return ids.length < 2 ? 'wait' : ruleOk(r, ids) ? 'ok' : 'no';
  }
  function riftFeasible(rules, rest) {
    const p = pool().filter(i => !rest.includes(i));
    for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) if (rules.every(r => ruleOk(r, [p[a], p[b]]))) return true;
    return false;
  }
  function genRules(f, rest, prev) {
    const roles = [...new Set(pool().map(i => FD(i).role))].filter(k => CONFIG.roles[k]), all = [{ t: 'mix' }];
    roles.forEach(r => { all.push({ t: 'ban', r }); all.push({ t: 'need', r }); });
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    const n = riftBoss(f) ? RC().rules.perBoss : RC().rules.perFloor, out = [];
    for (const c of all) {
      if (out.length >= n) break;
      if ((prev || []).some(x => rkey(x) === rkey(c))) continue;                       // 직전 층과 같은 규칙은 피한다
      if (out.some(o => o.t === c.t && o.r === c.r)) continue;
      if (riftFeasible(out.concat(c), rest || [])) out.push(c);
    }
    if (!out.length) for (const c of all) if (riftFeasible([c], rest || [])) { out.push(c); break; }
    return out;
  }
  function riftRules(run) { if (!run.rules) { run.rules = genRules(run.floor, run.rest || [], null); save(); } return run.rules; }
  function riftFinish(res) {
    const R = D.rift, run = R.cur, f = run.floor, win = res.winner === 0, sec = Math.round(res.ticks * CONFIG.battle.tickMs / 1000), info = { rift: true, floor: f, win, sec, boss: riftBoss(f) };
    if (win) {
      run.cleared = f; R.best = Math.max(R.best, f); if (info.boss) R.boss++;
      if (f % RC().lifeEvery === 0 && run.lives < RC().lives) { run.lives++; info.lifeUp = true; }
      info.lives = run.lives;
      if (f >= RC().floors) { info.over = 'clear'; riftEnd('clear', run); }
      else { const prevRules = run.rules; run.floor = f + 1; run.rest = S.duos[0].slice(); run.enemy = rollDuo(); run.rules = genRules(run.floor, run.rest, prevRules); S.rp = []; }
    } else {
      run.lives--; info.lives = run.lives;
      if (run.lives <= 0) { info.over = 'dead'; riftEnd('dead', run); }
    }
    S.gifNew = checkMis(); S.unlocked = [];
    save(); S.res = res; S.info = info; S.stage = 'result';
    S.say = officerLine(info.over === 'dead' ? 'riftEnd' : win ? 'riftWin' : 'riftFail');
    bgm(null); try { Sound.result({ won: win }); } catch (e) { /* 소리 없음 */ }
    if (S.gifNew.length) setTimeout(() => snd('unlock'), 900);
    UI.go('duel'); window.scrollTo(0, 0);
  }

  /* ---------- 팀 구성 / 전투 ---------- */
  function mkTeams(duos, lv) {
    return [0, 1].map(t => {
      const ids = duos[t], ai = Draft.aiTeam((lv || [])[t] || C.aiLevel, ids, duos[1 - t]);
      return { name: t ? '상대 듀오' : '내 듀오', fighters: ids, tactics: ai.tactics, strategy: ai.strategy, cmd: 'normal' };
    });
  }
  function rollDuo(excl) { const p = pool().filter(i => !(excl || []).includes(i)); const a = p.splice(Math.floor(Math.random() * p.length), 1)[0], b = p[Math.floor(Math.random() * p.length)]; return [a, b]; }

  /* ---------- 담당관 ---------- */
  /* AP 해금: 최고 AP(peak) 기준이라 AP가 내려가도 다시 잠기지 않습니다 */
  const UL = () => C.officer.unlocks || [];
  const unlockedUL = () => UL().filter(u => D.me.peak >= u.ap);
  const hasNew = () => unlockedUL().length > Math.max(1, D.ou.seen || 0);          // 1단계(AP 0)는 처음부터 열려 있으니 NEW 로 치지 않음
  /* 담당관 사진: 최고 AP 기준 해금 · 해금된 것 중 내가 고른 사진(D.ou.pic)을 보여주고, 고른 게 없으면 가장 최근에 해금된 사진 */
  const PICS = () => C.officer.pics || [];
  const picPath = i => C.officer.pic.replace(/(\.\w+)$/, (i + 1) + '$1');
  const picOn = i => D.me.peak >= PICS()[i];
  const picLatest = () => PICS().reduce((r, a, i) => (picOn(i) ? i : r), 0);
  const picCur = () => { const i = D.ou.pic; return Number.isInteger(i) && PICS()[i] != null && picOn(i) ? i : picLatest(); };
  const officerPic = () => (PICS().length ? picPath(picCur()) : C.officer.pic);
  /* 대사 단계 = 지금 보이는 사진 번호(사진 N번 ↔ unlocks N번째). 사진이 없으면 가장 높이 해금된 단계 */
  const stageUL = () => { const u = unlockedUL(); if (!u.length) return null; const i = PICS().length ? picCur() : u.length - 1; return u[Math.min(i, u.length - 1)]; };
  function officerLine(kind, n) {
    const L = C.officer.lines, st = stageUL(), SL = (st && st.lines) || {};
    const a = SL[kind] || L[kind] || SL.greet || L.greet;
    return pick1(a).replace('{n}', n || '');
  }
  function greetKind() { const m = D.me; if (!m.g) return 'first'; if (m.streak >= 3) return 'streak'; if (m.g >= 3 && !m.streak && m.l >= 2) return 'slump'; return 'greet'; }
  let chatT = 0;
  function armChat() {
    clearTimeout(chatT); const r = C.officer.chatterMs || [28000, 52000];
    chatT = setTimeout(() => { if (!$('#dlSay')) return; if (!document.hidden) sayTo(officerLine('idle', D.me.streak)); armChat(); }, r[0] + Math.random() * (r[1] - r[0]));
  }
  /* ---------- 특전 GIF 미션 ---------- */
  const MT = {
    wins: { v: () => D.me.w, t: n => `누적 승리 ${n}회` },
    streak: { v: () => D.me.best, t: n => `${n}연승 달성 (최고 기록)` },
    flaw: { v: () => (D.mis || {}).flaw || 0, t: n => `두 명 모두 살아남아 승리 ${n}회` },
    fast: { v: () => (D.mis || {}).fast || 0, t: n => `${C.officer.fastSec || 60}초 안에 승리 ${n}회` },
    prism: { v: () => (D.mis || {}).prism || 0, t: n => `프리즘 증강을 가진 채 승리 ${n}회` },
    fighters: { v: () => Object.keys((D.mis || {}).fw || {}).length, t: n => `서로 다른 파이터로 승리 ${n}명` },
    augs: { v: () => Object.keys((D.mis || {}).aw || {}).length, t: n => `서로 다른 증강으로 승리 ${n}종` },
    rift: { v: () => D.rift.best, t: n => `균열침공 ${n}층 도달` },
    ap: { v: () => D.me.peak, t: n => `최고 AP ${n} 달성` }
  };
  const MS = () => C.officer.missions || [];
  const GF = () => (D.ou.gifs = D.ou.gifs || {});
  const gifOn = i => !!GF()[i + 1];
  const misProg = i => ((MS()[i] || {}).conds || []).map(c => ({ c, v: Math.min(c.n, MT[c.t].v()), text: MT[c.t].t(c.n) }));
  const misDone = i => { const p = misProg(i); return p.length > 0 && p.every(x => x.v >= x.c.n); };
  function checkMis() {          // 새로 달성한 미션 번호(0부터) 목록 — 한 번 달성하면 계속 유지
    const out = []; if (!C.officer.gif) return out;
    MS().forEach((m, i) => { if (!gifOn(i) && misDone(i)) { GF()[i + 1] = 1; out.push(i); } });
    if (out.length) save(); return out;
  }
  const gifBadge = () => { const i = picCur(); if (!C.officer.gif || !MS()[i]) return ''; const on = gifOn(i); return `<button type="button" class="dh-gifb ${on ? 'on' : ''}" data-duel="gifInfo">${on ? '🎞 GIF' : '🔒 GIF'}</button>`; };
  /* 이전 저장 기록(승리·연승·균열 등)으로 이미 조건을 채운 미션은 열 때마다 자동으로 달성 처리 */
  function syncMis() { const n = checkMis(); if (n.length) snd('unlock'); return n; }
  function missionsHTML() {
    if (!C.officer.gif || !MS().length) return '';
    const n = MS().filter((m, i) => gifOn(i)).length;
    return `<section class="dl-ms glass"><header><h3>🎞 특전 GIF 미션</h3><small>${n} / ${MS().length} 달성 · 미션을 깬 번호의 사진을 누르면 GIF가 재생돼요</small></header>
      <div class="dl-ms-list">${MS().map((m, i) => { const on = gifOn(i); return `<article class="dl-ms-card ${on ? 'on' : ''}"><header><i>${on ? '🎞' : '🔒'}</i><b>${i + 1}번 · ${esc(m.name)}</b><small>${on ? '달성' : picOn(i) ? '진행 중' : '사진 미해금'}</small></header>
        <ul>${misProg(i).map(p => `<li class="${p.v >= p.c.n ? 'ok' : ''}"><span>${esc(p.text)}</span><em>${p.v} / ${p.c.n}</em><span class="dl-meter"><i style="width:${Math.round(p.v / p.c.n * 100)}%"></i></span></li>`).join('')}</ul></article>`; }).join('')}</div></section>`;
  }
  function gifNewHTML() {
    const g = S.gifNew || []; if (!g.length) return '';
    return `<div class="dl-unlock gif glass"><i>🎞</i><div><small>특전 GIF 해금</small><b>${g.map(i => `${i + 1}번 · ${esc(MS()[i].name)}`).join(' / ')}</b><p>해당 번호의 담당관 사진을 누르면 GIF가 재생돼요.</p></div><button class="btn" data-duel="toOfficer">미션 보기</button></div>`;
  }

  /* ---------- 특전 GIF: 사진을 누르면 같은 번호의 gif 가 잠깐 재생되고 png 로 복귀 ---------- */
  const gifPath = i => picPath(i).replace(/\.\w+$/, '.gif');
  const gifBlob = {}, gifBad = {};          // 번호별 gif 데이터(메모리 보관) · 파일 없는 번호 표시
  let gifT = 0, gifUrl = '', gifBusy = false;
  const gifOk = i => !!C.officer.gif && gifOn(i) && !gifBad[i];          // 미션을 깬 번호만
  /* 한 번 받아 둔 gif 를 매번 새 주소로 만들어 항상 첫 프레임부터 재생 (다시 내려받지 않음). file:// 처럼 fetch 가 막히면 주소만 바꿔 대체 */
  async function gifSrc(i) {
    const url = gifPath(i);
    try {
      if (!gifBlob[i]) { const r = await fetch(url); if (!r.ok) { gifBad[i] = 1; return null; } gifBlob[i] = await r.blob(); }
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      return (gifUrl = URL.createObjectURL(gifBlob[i]));
    } catch (e) { return url + '?r=' + Date.now(); }
  }
  function preGif() {          // 지금 사진의 gif 를 미리 받아 둠(첫 터치 지연 방지)
    const i = picCur(); if (!gifOk(i) || gifBlob[i]) return;
    fetch(gifPath(i)).then(r => (r.ok ? r.blob() : (gifBad[i] = 1, null))).then(b => { if (b) gifBlob[i] = b; }).catch(() => { /* 미리받기 실패는 무시 */ });
  }
  async function playGif() {
    const i = picCur(); if (!gifOk(i) || gifBusy) return;
    const img = $('.dh-fig img'); if (!img) return;
    gifBusy = true;
    const png = img.getAttribute('src'), fig = img.parentNode, src = await gifSrc(i);
    if (!src) { gifBusy = false; return; }
    const back = () => { clearTimeout(gifT); gifBusy = false; img.onload = img.onerror = null; fig.classList.remove('gif'); if (img.isConnected) img.src = png; };
    img.onerror = () => { gifBad[i] = 1; back(); };
    img.onload = () => { clearTimeout(gifT); fig.classList.add('gif'); gifT = setTimeout(back, C.officer.gif.ms || 3500); };
    img.src = src;
  }
  const OZ = () => (C.officer.zones || {})[picCur() + 1] || C.officer.zone || {};
  const hitsHTML = () => Object.entries(OZ()).map(([k, r]) => `<button type="button" class="dh-hit" data-duel="hit" data-z="${esc(k)}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%" aria-label="${esc(k)}"></button>`).join('');
  function sayTo(text) {
    S.say = text; const el = $('#dlSay'); if (!el) return;
    clearInterval(typeT); el.textContent = ''; let i = 0;
    typeT = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typeT); }, 22);
  }
  /* ---------- 화면: 허브 · 배너 · 항목 ---------- */
  const MODES = [
    { k: 'play', id: 'versus', en: 'VERSUS', ico: '⚔', name: '대전', desc: '후보 10명에서 듀오를 뽑고, 증강을 골라 맞붙는 2:2 전멸전', c: '#5ee7ff' },
    { k: 'rift', id: 'rift', en: 'RIFT INVASION', ico: '🕳', name: '균열침공', desc: `지하 ${C.rift.floors}층까지, 공개된 적 조합을 공략하는 도전`, c: '#ff6ec7' },
    { k: 'data', id: 'data', en: 'DATA CENTER', ico: '📊', name: '데이터', desc: '조합 · 파이터 · 상성 · 증강 기록을 한눈에', c: '#a78bfa' },
    { k: 'officer', id: 'officer', en: 'OFFICER', ico: '🎖', name: '담당관', desc: 'AP 달성으로 해금하는 담당관 대사와 진행도', c: '#fbbf24' }
  ];
  const bgImg = k => `<div class="dh-bg"><img src="img/duel/${k}_bg.png" alt="" onerror="this.remove()"></div>`;
  const chip = (k, v) => `<li><small>${k}</small><b>${v}</b></li>`;
  function modeMeta(k) {
    const m = D.me, R = D.rift;
    if (k === 'play') return m.g ? `${m.w}승 ${m.l}패 · 승률 ${pct(m.w, m.g)}%` : '첫 출전을 기다리는 중';
    if (k === 'rift') return R.cur ? `진행 중 · 지하 ${R.cur.floor}층 · 목숨 ${R.cur.lives}` : R.best ? `최고 지하 ${R.best}층` : '아직 도전 전';
    if (k === 'officer') return `해금 ${unlockedUL().length} / ${UL().length} · 최고 ${m.peak} AP`;
    return D.meta ? `${D.meta}판 기록` : '기록 없음';
  }
  function hubHTML() {
    const m = D.me, T = tierOf(m.ap), prog = T.to ? Math.min(100, (m.ap - T.from) / (T.to - T.from) * 100) : 100;
    return `<header class="dh-hero">${bgImg('hub')}
      <div class="dh-hero-body">
        <span class="dh-eyebrow">2 VS 2 · ARENA</span><h1>2대2 투기장</h1>
        <div class="dh-rank"><div><b>${T.name}</b><span>${m.ap} AP${T.to ? ` / ${T.to}` : ' · MAX'}</span></div><i class="dh-meter"><u style="width:${prog}%"></u></i></div>
        <ul class="dh-stats">${chip('전적', `${m.w}승 ${m.l}패${m.d ? ` ${m.d}무` : ''}`)}${chip('승률', m.g ? pct(m.w, m.g) + '%' : '-')}${chip('연승', `${m.streak}<em>최고 ${m.best}</em>`)}</ul>
      </div></header>
      <div class="dh-data">${analystHTML()}<div class="dh-datamain"><nav class="dh-modes">${MODES.map((x, i) => `<button class="dh-mode" data-duel="tab" data-k="${x.k}" style="--c:${x.c};--i:${i}">${bgImg(x.id)}<span class="dh-ico">${x.ico}</span><span class="dh-mt"><b>${x.name}</b><small>${x.desc}</small></span><span class="dh-meta">${modeMeta(x.k)}</span>${x.k === 'officer' && hasNew() ? '<b class="dh-new">NEW</b>' : ''}<s>→</s></button>`).join('')}</nav></div></div>`;
  }
  function bannerHTML(k, chips) {
    const x = MODES.find(v => v.k === k), O = C.officer;
    const ofr = false ? `<aside class="dh-officer"><img src="${esc(O.pic)}" alt="${esc(O.name)}" onerror="this.remove()"><button class="dh-say" data-duel="poke"><b>${esc(O.name)} <small>${esc(O.title)}</small></b><span id="dlSay">${esc(S.say)}</span></button></aside>` : '';
    return `<header class="dh-banner ${ofr ? 'has-ofr' : ''}" style="--c:${x.c}">${bgImg(x.id)}${ofr}<div class="dh-banner-body"><button class="dh-back" data-duel="home">‹ 투기장</button>
      <span class="dh-eyebrow">${x.en}</span><h2>${x.ico} ${x.name}</h2><p>${x.desc}</p><ul class="dh-stats">${chips}</ul></div></header>`;
  }
  function picsHTML() {
    const cur = picCur();
    return `<div class="dh-pics">${PICS().map((a, i) => { const on = picOn(i); return `<button class="dh-pic ${on ? '' : 'lock'} ${i === cur ? 'on' : ''}" ${on ? `data-duel="pic" data-i="${i}"` : 'disabled'} title="${on ? `사진 ${i + 1}` : `${a} AP 달성 시 해금`}">${on ? `<img src="${esc(picPath(i))}" alt="" onerror="this.remove()">` : '<span>🔒</span>'}<small>${on ? i + 1 : a + ' AP'}</small></button>`; }).join('')}</div>`;
  }
  function analystHTML(extra) {
    const O = C.officer, pic = officerPic();
    return `<aside class="dh-analyst"><figure class="dh-fig ${O.debug ? 'debug' : ''}" data-duel="hit" data-z="body"><img src="${esc(pic)}" alt="${esc(O.name)}" onerror="this.parentNode.classList.add('empty');this.remove()"><span class="dh-ph"><b>PHOTO</b><small>${esc(pic)}</small></span>${hitsHTML()}${gifBadge()}<i class="dl-corner c1"></i><i class="dl-corner c2"></i><i class="dl-corner c3"></i><i class="dl-corner c4"></i></figure>
      <button class="dh-say" data-duel="poke"><b>${esc(O.name)} <small>${esc(O.title)}</small></b><span id="dlSay">${esc(S.say)}</span></button>${extra || ''}</aside>`;
  }
  const items = (arr, cur, act, key) => `<nav class="dh-items">${arr.map(([k, ico, n, d]) => `<button class="dh-item ${cur === k ? 'on' : ''}" data-duel="${act}" data-${key}="${k}"><i>${ico}</i><span><b>${n}</b><small>${d}</small></span></button>`).join('')}</nav>`;

  /* 좌 = 내 조합 · 우 = 상대 조합 대치 보드 */
  function foeSlot(id) {
    const f = FD(id), R = roleOf(id);
    return `<div class="dl-slot on foe" style="--ec:${f.color}">${sprite(id, 'big')}<b>${esc(f.name)}</b><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span><small>${esc(f.title || '')}</small></div>`;
  }
  function boardHTML(mine, foe, note) {
    const unk = '<div class="dl-slot empty foe"><span class="dl-slot-q">?</span><small>후보 밖에서 랜덤</small></div>';
    return `<div class="dl-board">
      <section class="dl-bside t0"><header><b>내 조합</b><small>${mine.length}/2</small></header><div class="dl-bpair">${slotHTML(0, mine)}${slotHTML(1, mine)}</div></section>
      <div class="dl-bvs"><i></i><b>VS</b><i></i></div>
      <section class="dl-bside t1"><header><b>상대 조합</b><small>${foe ? '공개' : '랜덤'}</small></header><div class="dl-bpair">${foe ? foe.map(foeSlot).join('') : unk + unk}</div></section>
    </div>${note || ''}`;
  }
  function slotHTML(i, arr) {
    const id = (arr || [])[i];
    if (!id) return `<div class="dl-slot empty" data-i="${i}"><span class="dl-slot-n">${i + 1}</span><span class="dl-slot-q">?</span><small>아래에서 선택</small></div>`;
    const f = FD(id), R = roleOf(id);
    return `<div class="dl-slot on" data-i="${i}" style="--ec:${f.color}"><span class="dl-slot-n">${i + 1}</span>${sprite(id, 'big')}<b>${esc(f.name)}</b><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span><small>${esc(f.title || '')}</small></div>`;
  }
  /* 후보 타일: 처음 뽑힐 때만(fresh) 한 장씩 뒤집히며 등장 */
  function candTile(id, i) {
    const f = FD(id), R = roleOf(id), at = S.vs.picks.indexOf(id), r = fRate(id);
    return `<button class="dl-tile dl-tilt ${at >= 0 ? 'sel' : ''} ${S.vs.fresh ? 'rv' : ''}" data-duel="vpick" data-id="${id}" style="--ec:${f.color};--i:${i}" aria-pressed="${at >= 0}">
      ${at >= 0 ? `<i class="dl-badge">${at + 1}</i>` : ''}${sprite(id)}<b>${esc(f.name)}</b><small style="color:${R.color}">${R.icon} ${R.name}</small>${r != null ? `<em class="dl-wr">${Math.round(r * 100)}%</em>` : ''}</button>`;
  }
  function playHTML() {
    const v = S.vs, A = C.aug;
    if (!v) {
      const rules = [['🎲', `후보 ${C.cand}명 중 2명`, '무작위로 뽑힌 후보에서 듀오를 고릅니다 · 상대는 후보에 없는 파이터로 나와요'], ['✨', `증강 ${A.picks}번`, `전투 시작 때와 ${Math.round(A.at * CONFIG.battle.tickMs / 1000)}초에 3택1 · 실버 < 골드 < 프리즘`], ['⚖', '상대도 같은 등급', '내가 고른 증강과 같은 등급에서 상대도 무작위로 받아요'], ['🎖', 'AP로 담당관 해금', '승리해서 AP를 쌓으면 담당관의 새 대사가 열려요']];
      return `<div class="dh-rules">${rules.map(([i, t, d]) => `<div class="dh-rule"><i>${i}</i><b>${t}</b><small>${d}</small></div>`).join('')}</div>
        <div class="dh-cta"><p>빈 맵 · 전멸전 · 제한 ${Math.round(C.rule.maxTicks * CONFIG.battle.tickMs / 60000)}분. 후보가 매번 달라서 같은 판이 없어요.</p><button class="btn primary big dl-go" data-duel="vstart">⚔ 대전 시작</button></div>`;
    }
    const ready = v.picks.length === 2;
    return `<div class="dl-boardwrap">${boardHTML(v.picks, null)}</div>
      <div class="dl-candhead"><b>후보 ${v.cand.length}명</b><small>두 명을 고르세요 · 상대는 후보에 없는 파이터</small></div>
      <div class="dl-grid dl-cand">${v.cand.map(candTile).join('')}</div>
      <div class="dl-startbar"><div class="dl-startinfo"><b>${ready ? `${esc(FD(v.picks[0]).name)} · ${esc(FD(v.picks[1]).name)}` : '듀오를 완성하세요'}</b><small>전투 시작과 ${Math.round(C.aug.at * CONFIG.battle.tickMs / 1000)}초에 증강 선택 · 제한 ${Math.round(C.rule.maxTicks * CONFIG.battle.tickMs / 60000)}분</small></div>
      <button class="btn primary big dl-go" data-duel="start" ${ready ? '' : 'disabled'}>⚔ 전투 시작</button></div>`;
  }

  /* ---------- 화면: 균열침공 ---------- */
  function foeCard(id) {
    const f = FD(id), R = roleOf(id), st = f.stats;
    return `<div class="dl-foe" style="--ec:${f.color}">${sprite(id, 'big')}<b>${esc(f.name)}</b><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span><small>${esc(f.title || '')}</small>
      <div class="dl-foe-st"><span>체력 <b>${st.hp}</b></span><span>공격 <b>${st.atk}</b></span><span>주문 <b>${st.ap}</b></span><span>사거리 <b>${st.range}</b></span></div></div>`;
  }
  function riftTile(id, run) {
    const f = FD(id), R = roleOf(id), at = S.rp.indexOf(id), rest = run.rest.includes(id), sc = matchScore(id, run.enemy), banned = riftRules(run).some(r => r.t === 'ban' && f.role === r.r), off = rest || banned;
    const cls = sc == null ? '' : sc >= 0.6 ? 'adv' : sc <= 0.4 ? 'dis' : '';
    return `<button class="dl-tile dl-tilt ${at >= 0 ? 'sel' : ''} ${cls} ${off ? 'rest' : ''}" data-duel="rpick" data-id="${id}" style="--ec:${f.color}" ${off ? 'aria-disabled="true"' : ''}>
      ${at >= 0 ? `<i class="dl-badge">${at + 1}</i>` : ''}${sprite(id)}<b>${esc(f.name)}</b><small style="color:${R.color}">${R.icon} ${R.name}</small>
      ${off ? `<em class="dl-rest">${banned ? '규칙 금지' : '재정비'}</em>` : sc != null ? `<em class="dl-wr ${cls}">${cls === 'adv' ? '유리' : cls === 'dis' ? '불리' : '비슷'} ${Math.round(sc * 100)}%</em>` : ''}</button>`;
  }
  function ruleBoxHTML(run) {
    const rules = riftRules(run);
    if (!rules.length) return '';
    return `<div class="dl-rulebox glass"><div class="dl-rulebox-h"><b>📜 층 규칙</b><small>이 층에서만 적용</small></div><ul>${rules.map(r => { const st = ruleState(r, S.rp); return `<li class="${st}"><i>${st === 'ok' ? '✔' : st === 'no' ? '✖' : '•'}</i>${ruleText(r)}</li>`; }).join('')}</ul></div>`;
  }
  function riftHTML() {
    const R = D.rift, run = R.cur, cfg = RC();
    if (!run) {
      const L = R.last, why = L ? ({ clear: `${cfg.floors}층 돌파!`, dead: '목숨을 모두 잃었어요', quit: '도중에 포기했어요' }[L.reason]) : '';
      const rules = [['❤️', `목숨 ${cfg.lives}개`, '패배하면 1개 감소하고 같은 층에 재도전'], ['🎁', `${cfg.lifeEvery}층마다 목숨 +1`, `최대 ${cfg.lives}개 · ${cfg.bossEvery}층마다 보스층`], ['📜', '층마다 새 규칙', '역할 출전 금지 · 필수 같은 제약이 매 층 바뀌어요'], ['🔒', '한 층 재정비', '직전 층에 나간 두 명은 다음 층 출전 불가'], ['🔎', '적 조합 공개', '조합을 보고 내 듀오를 짭니다 · 데이터가 쌓이면 상성 힌트']];
      return `<div class="dh-rules">${rules.map(([i, t, d]) => `<div class="dh-rule"><i>${i}</i><b>${t}</b><small>${d}</small></div>`).join('')}</div>
        ${L ? `<div class="dh-last"><b>지난 침공</b><span>${L.cleared}층 돌파 · ${why}</span></div>` : ''}
        <div class="dh-cta"><p>적 능력치는 층이 깊어져도 그대로예요. 조합 싸움에 집중해요.</p><button class="btn primary big dl-go" data-duel="rstart">⛏ 침공 시작</button></div>`;
    }
    const f = run.floor, boss = riftBoss(f), m = riftMul(f), lvl = riftAI(f), ready = S.rp.length === 2, scaled = [m.hp, m.atk, m.ap, m.def].some(x => Math.abs(x - 1) > 0.001);
    const list = pool().filter(id => S.role === 'all' || FD(id).role === S.role), roles = Object.entries(CONFIG.roles);
    const segs = Array.from({ length: cfg.floors / 10 }, (_, i) => { const a = i * 10, k = Math.max(0, Math.min(1, (f - 1 - a) / 10)); return `<i class="${i === Math.floor((f - 1) / 10) ? 'cur' : ''}"><u style="width:${k * 100}%"></u></i>`; }).join('');
    const hasHint = run.enemy.some(e => pool().some(id => (D.fv[id] || {})[e]));
    return `<div class="dl-rift dl-rhead glass ${boss ? 'boss' : ''}"><i class="dl-crack"></i>
        <div class="dl-rtop"><div><small>${riftZone(f)}</small><h2 class="dl-floor">지하 <b>${f}</b>층</h2></div><div class="dl-lives" aria-label="남은 목숨">${Array.from({ length: cfg.lives }, (_, i) => `<span class="${i < run.lives ? 'on' : ''}"></span>`).join('')}</div></div>
        <div class="dl-depth">${segs}</div>
        <div class="dl-rmeta">${boss ? '<span class="dl-bossflag">BOSS FLOOR</span>' : ''}${scaled ? `<span>적 체력 <b>${up(m.hp)}</b></span><span>공격 <b>${up(m.atk)}</b></span><span>방어 <b>${up(m.def)}</b></span>` : ''}<span>전술 <b>${AILV[lvl]}</b></span></div></div>
      ${ruleBoxHTML(run)}
      ${boardHTML(S.rp, run.enemy)}
      <div class="dl-filter"><button class="dl-chipb ${S.role === 'all' ? 'on' : ''}" data-duel="role" data-r="all">전체</button>${roles.map(([k, v]) => `<button class="dl-chipb ${S.role === k ? 'on' : ''}" data-duel="role" data-r="${k}" style="--c:${v.color}">${v.icon} ${v.name}</button>`).join('')}</div>
      ${hasHint ? '<p class="dl-hintline">초록 테두리 = 내 데이터상 이번 적에게 유리 · 빨강 = 불리</p>' : '<p class="dl-hintline">전투 기록이 쌓이면 상성 힌트(유리/불리)가 표시돼요.</p>'}
      <div class="dl-grid">${list.map(id => riftTile(id, run)).join('')}</div>
      <div class="dl-startbar"><div class="dl-startinfo"><b>${ready ? `${esc(FD(S.rp[0]).name)} · ${esc(FD(S.rp[1]).name)}` : '듀오를 완성하세요'}</b><small>지하 ${f}층 · 남은 목숨 ${run.lives}${run.rest.length ? ` · 재정비 ${run.rest.map(i => FD(i).name).join('·')}` : ''}</small></div>
      <button class="btn primary big dl-go" data-duel="rgo" ${ready && riftRules(run).every(r => ruleOk(r, S.rp)) ? '' : 'disabled'}>⛏ ${f}층 돌입</button></div>
      <div class="dl-foot"><button class="btn ghost" data-duel="rquit">침공 포기</button></div>`;
  }

  /* ---------- 화면: 데이터 ---------- */
  const bar = (w, g, d) => `<span class="dl-wbar"><i class="w" style="width:${pct(w, g)}%"></i><i class="d" style="width:${pct(d || 0, g)}%"></i></span>`;
  const duoImgs = ids => `<span class="dl-duoimg">${ids.map(i => sprite(i)).join('')}</span>`;
  const nm = id => esc(FD(id) ? FD(id).name : id);
  function synergy(key, p) {
    const ids = key.split('|'), r = ids.map(fRate).filter(x => x != null);
    if (r.length < 2 || p.g < 2) return null; return p.w / p.g - (r[0] + r[1]) / 2;
  }
  /* 증강별 승률 · 선택률 */
  function augDataHTML() {
    const rows = Aug.list().filter(d => S.atier === 'all' || d.tier === S.atier).map(d => { const a = D.aug[d.id] || aBlank(); return { d, a, wr: a.g ? a.w / a.g : -1, pr: a.o ? a.p / a.o : -1 }; });
    rows.sort((x, y) => S.dsort === 'games' ? y.a.g - x.a.g || y.wr - x.wr : S.dsort === 'pick' ? y.pr - x.pr || y.a.g - x.a.g : y.wr - x.wr || y.a.g - x.a.g);
    const sorts = [['rate', '승률순'], ['pick', '선택률순'], ['games', '판수순']];
    return `<div class="dl-filter">${['all'].concat(Aug.TIERS).map(k => `<button class="dl-chipb ${S.atier === k ? 'on' : ''}" data-duel="atier" data-k="${k}" ${k !== 'all' ? `style="--c:${Aug.TIER[k].c}"` : ''}>${k === 'all' ? '전체' : Aug.TIER[k].name}</button>`).join('')}</div>
      <div class="dl-filter">${sorts.map(([k, n]) => `<button class="dl-chipb ${S.dsort === k ? 'on' : ''}" data-duel="dsort" data-k="${k}">${n}</button>`).join('')}</div>
      <p class="dl-hintline">승률은 양 팀에 붙은 증강을 모두 집계해요 · 선택률은 제시됐을 때 내가 고른 비율 · 5판 미만은 흐리게 표시돼요</p>
      <div class="dl-list">${rows.map((r, i) => { const d = r.d, a = r.a, T = Aug.TIER[d.tier]; return `<div class="dl-row dl-augd glass t-${d.tier} ${a.g < 5 ? 'low' : ''}" style="--i:${Math.min(i, 12)}"><span class="dl-rk">${i + 1}</span><i class="dl-augd-ic">${d.ico}</i><div class="dl-rmain"><b>${esc(d.name)} <span class="tag" style="--c:${T.c}">${T.name}</span></b>${bar(a.w, a.g, a.d)}<small>${a.g ? `${a.g}판 ${a.w}승 ${a.l}패${a.d ? ` ${a.d}무` : ''}` : '기록 없음'} · 선택률 ${a.o ? `${pct(a.p, a.o)}% (${a.p}/${a.o})` : '-'}${a.g && a.g < 5 ? ' · 표본 부족' : ''}</small></div><span class="dl-pc">${a.g ? Math.round(r.wr * 100) : '-'}<small>${a.g ? '%' : ''}</small></span></div>`; }).join('')}</div>`;
  }
  function dataHTML() {
    let body = '';
    if (!D.meta) body = `<div class="dl-empty glass"><b>아직 쌓인 데이터가 없어요</b><p>전투를 치르면 조합 승률·상성·증강이 기록됩니다.</p></div>`;
    else if (S.dtab === 'combo') {
      const rows = Object.entries(D.p).map(([k, p]) => ({ k, p, wr: p.w / p.g, sy: synergy(k, p) })).sort((a, b) => S.dsort === 'games' ? b.p.g - a.p.g || b.wr - a.wr : b.wr - a.wr || b.p.g - a.p.g);
      body = `<div class="dl-filter"><button class="dl-chipb ${S.dsort === 'rate' ? 'on' : ''}" data-duel="dsort" data-k="rate">승률순</button><button class="dl-chipb ${S.dsort === 'games' ? 'on' : ''}" data-duel="dsort" data-k="games">판수순</button></div>
        <div class="dl-list">${rows.slice(0, 40).map((r, i) => `<div class="dl-row glass" style="--i:${Math.min(i, 12)}"><span class="dl-rk">${i + 1}</span>${duoImgs(r.k.split('|'))}<div class="dl-rmain"><b>${r.k.split('|').map(nm).join(' · ')}</b>${bar(r.p.w, r.p.g, r.p.d)}<small>${r.p.g}전 ${r.p.w}승 ${r.p.l}패${r.p.d ? ` ${r.p.d}무` : ''}${r.sy != null ? ` · 시너지 <em class="${r.sy >= 0 ? 'up' : 'dn'}">${r.sy >= 0 ? '+' : ''}${Math.round(r.sy * 100)}%</em>` : ''}</small></div><span class="dl-pc">${Math.round(r.wr * 100)}<small>%</small></span></div>`).join('')}</div>`;
    } else if (S.dtab === 'fighter') {
      const rows = Object.entries(D.f).map(([id, f]) => ({ id, f, wr: f.w / f.g })).filter(r => FD(r.id)).sort((a, b) => b.wr - a.wr || b.f.g - a.f.g);
      body = `<div class="dl-list">${rows.map((r, i) => { const f = r.f, R = roleOf(r.id); return `<div class="dl-row glass" style="--i:${Math.min(i, 12)};--ec:${FD(r.id).color}"><span class="dl-rk">${i + 1}</span>${sprite(r.id, 'mid')}<div class="dl-rmain"><b>${nm(r.id)} <span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span></b>${bar(f.w, f.g, f.d)}<small>${f.g}전 ${f.w}승 · 킬 ${(f.k / f.g).toFixed(1)} · 평균 딜 ${Math.round(f.dmg / f.g).toLocaleString('ko-KR')} · MVP ${f.mvp}</small></div><span class="dl-pc">${Math.round(r.wr * 100)}<small>%</small></span></div>`; }).join('')}</div>`;
    } else if (S.dtab === 'matchup') {
      const ids = pool(); if (!S.dsel || !FD(S.dsel)) S.dsel = ids[0];
      const sel = S.dsel, vs = D.fv[sel] || {}, opp = Object.entries(vs).filter(([o]) => FD(o)).map(([o, c]) => ({ o, g: c[0], w: c[1], d: c[2], wr: c[1] / c[0] })).sort((a, b) => b.wr - a.wr || b.g - a.g);
      const mates = Object.entries(D.p).filter(([k]) => k.split('|').includes(sel)).map(([k, p]) => ({ o: k.split('|').find(x => x !== sel), p })).sort((a, b) => b.p.w / b.p.g - a.p.w / a.p.g || b.p.g - a.p.g);
      body = `<div class="dl-pickrow">${ids.map(id => `<button class="dl-mini ${id === sel ? 'on' : ''}" data-duel="dsel" data-id="${id}" style="--ec:${FD(id).color}" title="${esc(FD(id).name)}">${sprite(id)}</button>`).join('')}</div>
        <div class="dl-mu glass"><h3>${sprite(sel, 'mid')} ${nm(sel)} <small>${D.f[sel] ? `${D.f[sel].g}전 ${pct(D.f[sel].w, D.f[sel].g)}%` : '기록 없음'}</small></h3>
        <h4>상대 파이터별 승률 <small>(상대 팀에 있을 때)</small></h4>
        ${opp.length ? `<div class="dl-vs">${opp.map(r => `<div class="dl-vsr"><span>${sprite(r.o)}<b>${nm(r.o)}</b></span>${bar(r.w, r.g, r.d)}<em class="${r.wr >= 0.5 ? 'up' : 'dn'}">${Math.round(r.wr * 100)}%<small> (${r.g})</small></em></div>`).join('')}</div>` : '<p class="dl-none">대결 기록이 아직 없어요.</p>'}
        <h4>함께한 짝 승률</h4>
        ${mates.length ? `<div class="dl-vs">${mates.map(r => `<div class="dl-vsr"><span>${sprite(r.o)}<b>${nm(r.o)}</b></span>${bar(r.p.w, r.p.g, r.p.d)}<em class="${r.p.w / r.p.g >= 0.5 ? 'up' : 'dn'}">${pct(r.p.w, r.p.g)}%<small> (${r.p.g})</small></em></div>`).join('')}</div>` : '<p class="dl-none">함께 싸운 기록이 아직 없어요.</p>'}</div>`;
    } else if (S.dtab === 'aug') {
      body = augDataHTML();
    } else {
      body = D.h.length ? `<div class="dl-list">${D.h.map((h, i) => { const r = h.w === 0 ? ['win', '승리'] : h.w === 1 ? ['lose', '패배'] : ['draw', '무승부']; return `<div class="dl-row glass" style="--i:${Math.min(i, 12)}"><span class="dl-res ${r[0]}">${r[1]}</span>${duoImgs(h.a)}<span class="dl-vsm">VS</span>${duoImgs(h.b)}<div class="dl-rmain"><small>${h.a.map(nm).join('·')} vs ${h.b.map(nm).join('·')}</small><small>${Math.floor(h.s / 60)}:${String(h.s % 60).padStart(2, '0')} · MVP ${h.mvp && FD(h.mvp) ? nm(h.mvp) : '-'}</small></div></div>`; }).join('')}</div>` : '<div class="dl-empty glass"><b>내 전투 기록이 없어요</b><p>전투를 하면 최근 40판이 여기 쌓입니다.</p></div>';
    }
    return `${body}<div class="dl-foot"><button class="btn ghost" data-duel="wipe">2대2 데이터 초기화</button></div>`;
  }

  /* ---------- 화면: 전투 ---------- */
  function vsCard(ids, t) {
    return `<div class="dl-vcard t${t}">${ids.map(id => { const f = FD(id), R = roleOf(id); return `<div class="dl-vf" style="--ec:${f.color}">${sprite(id, 'big')}<b>${esc(f.name)}</b><small style="color:${R.color}">${R.icon} ${R.name}</small></div>`; }).join('')}</div>`;
  }
  function fightHTML() {
    const duos = S.duos, o = C.officer, mob = window.innerWidth < 720, w = mob ? 720 : 1120, h = mob ? 600 : 640;
    const pk = key2(duos[0]) + '>' + key2(duos[1]), pvr = (D.pv[key2(duos[0])] || {})[key2(duos[1])];
    const run = D.rift.cur, rift = S.game === 'rift' && run, m = rift ? riftMul(run.floor) : null;
    const note = rift ? `지하 ${run.floor}층${riftBoss(run.floor) ? ' · 보스층' : ''} ${[m.hp, m.atk, m.def].some(x => Math.abs(x - 1) > 0.001) ? ` — 적 체력 ${up(m.hp)} · 공격 ${up(m.atk)} · 방어 ${up(m.def)}` : ''}` : pvr ? `이 조합 대결 기록 ${pvr[0]}전 ${pvr[1]}승` : '이 조합끼리는 첫 대결';
    const foeName = rift ? '균열 듀오' : '상대 듀오';
    const card = (t, i) => { const id = duos[t][i], f = FD(id); return `<div class="dl-fc t${t}" data-uid="${t}-${i}" data-duel="ult" style="--ec:${f.color}">${sprite(id)}<div class="dl-fc-b"><b>${esc(f.name)}</b><span class="dl-hp"><i></i><em>-</em></span><span class="dl-mp"><i></i></span><span class="dl-ul"><i></i><em>궁극기</em></span></div><i class="dl-ko">KO</i></div>`; };
    return `<section class="dl dl-fight">
      <div class="dl-bar glass"><div class="dl-bt t0">${duos[0].map(i => sprite(i)).join('')}<b>내 듀오</b></div><div class="dl-clock"><b id="dlClock">2:00</b><small>제한시간 · 전멸 시 패배</small></div><div class="dl-bt t1"><b>${foeName}</b>${duos[1].map(i => sprite(i)).join('')}</div></div>
      ${S.game === 'versus' ? `<div class="dl-augrow" id="dlAugs">${augRowHTML()}</div>` : ''}
      <div class="dl-arena">
      <div class="dl-stage glass" style="aspect-ratio:${w}/${h}"><canvas id="duelCv"></canvas>
        <div class="dl-ticker" id="dlTick"></div>
        <div class="dl-intro ${S.intro ? '' : 'off'}" id="dlIntro"><div class="dl-intro-in"><div class="dl-vs-row">${vsCard(duos[0], 0)}<div class="dl-vsmark">VS</div>${vsCard(duos[1], 1)}</div><p class="dl-note">${note}</p><button class="btn primary big" data-duel="begin">전투 개시</button></div></div></div>
        <div class="dl-cards"><div class="dl-side t0">${card(0, 0)}${card(0, 1)}</div><div class="dl-side t1">${card(1, 0)}${card(1, 1)}</div></div></div>
      <div class="dl-ctrl glass"><button class="btn" data-duel="pause" id="dlPause" disabled>일시정지</button>${[1, 2, 4].map((s, i) => `<button class="btn dl-spd ${i === 0 ? 'on' : ''}" data-duel="speed" data-s="${s}">${s}x</button>`).join('')}<button class="btn" data-duel="auto" id="dlAuto">궁극기 ${D.auto ? '자동' : '수동'}</button></div>
      <p class="dl-hint">${D.auto ? '궁극기는 AI가 알아서 씁니다. 수동으로 바꾸면 내 파이터 카드를 눌러 직접 발동해요.' : '궁극기가 준비되면 내 파이터 카드를 눌러 발동하세요.'}</p></section>`;
  }
  function hud(b) {
    battleRef = b;
    const c = $('#dlClock'); if (c) c.textContent = b.clockText();
    document.querySelectorAll('.dl-fc').forEach(el => {
      const u = b.units.find(x => x.id === el.dataset.uid); if (!u) return;
      const hp = Math.max(0, Math.min(1, u.hp / u.maxHp)), mp = Math.max(0, Math.min(1, u.mp / u.mpMax)), up = Math.max(0, Math.min(1, 1 - u.ultCd / (u.f.ult.cd * 1000 / CONFIG.battle.tickMs)));
      const rdy = u.alive && b.ultReady(u);
      el.querySelector('.dl-hp i').style.width = hp * 100 + '%'; el.querySelector('.dl-hp em').textContent = Math.ceil(u.hp);
      el.querySelector('.dl-hp').classList.toggle('low', hp < 0.3); el.querySelector('.dl-mp i').style.width = mp * 100 + '%';
      el.querySelector('.dl-ul i').style.width = up * 100 + '%'; el.querySelector('.dl-ul em').textContent = rdy ? '궁극기 준비!' : '궁극기';
      el.classList.toggle('dead', !u.alive); el.classList.toggle('rdy', rdy && el.classList.contains('t0') && !D.auto);
    });
  }
  function ticker(line) {
    const box = $('#dlTick'); if (!box) return;
    if (!(line.cat === 'ko' || line.cat === 'sys' || (line.cat === 'skill' && line.html.includes('sk-ult')))) return;
    const d = document.createElement('div'); d.className = 'dl-tk cat-' + line.cat; d.innerHTML = line.html; box.appendChild(d);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3800);
  }
  function mountFight() {
    const cv = $('#duelCv'); if (!cv) return;
    const mob = window.innerWidth < 720;
    Arena.mount(cv, { duel: true, w: mob ? 720 : 1120, h: mob ? 600 : 640 });
    Arena.prepare(mkTeams(S.duos, S.lv), Object.assign({}, S.rule || C.rule), { hud, log: ticker, end: res => finish(res), ult: id => Arena.castUlt(id), aug: onAugTime }, { manual: [!D.auto, false] });
    Arena.setSpeed(1);
  }

  /* ---------- 증강: 선택창 · 보유 표시 ---------- */
  const augChip = id => { const d = Aug.get(id); return `<button class="dl-augchip t-${d.tier}" data-duel="augtip" data-id="${id}" title="${esc(d.name)} — ${esc(d.desc)}">${d.ico}</button>`; };
  const augRowHTML = () => [0, 1].map(t => `<div class="dl-augs t${t}">${S.augs[t].length ? S.augs[t].map(augChip).join('') : '<small>증강 없음</small>'}</div>`).join('');
  const augBar = () => { const el = $('#dlAugs'); if (el) el.innerHTML = augRowHTML(); };
  function augCard(id, i) {
    const d = Aug.get(id), T = Aug.TIER[d.tier];
    return `<button class="dl-ac dl-tilt t-${d.tier}" data-duel="augpick" data-id="${id}" style="--i:${i}"><span class="dl-ac-tier">${T.en}</span><i class="dl-ac-ico">${d.ico}</i>
      <span class="dl-ac-body"><b>${esc(d.name)}</b>${d.tag ? `<em class="dl-ac-tag">${Aug.TAG[d.tag]}</em>` : ''}<p>${esc(d.desc)}</p></span></button>`;
  }
  function augOverlayHTML() {
    const a = S.aug, step = a.step, A = C.aug;
    return `<div class="dl-aug" id="dlAug" role="dialog" aria-label="증강 선택"><div class="dl-aug-in glass">
      <header><small>AUGMENT ${step + 1} / ${A.picks}</small><h3>${step ? '전투 1분 · 증강을 하나 더 고르세요' : '전투 시작 · 증강을 고르세요'}</h3><p>상대 듀오도 내가 고른 것과 같은 등급의 증강을 무작위로 받아요.</p></header>
      <div class="dl-aug-cards">${a.offers.map(augCard).join('')}</div>
      <footer>${S.augs[0].length ? `<span class="dl-aug-have"><small>보유</small>${S.augs[0].map(augChip).join('')}</span>` : '<span></span>'}<button class="btn ghost" data-duel="augroll" ${S.rr > 0 ? '' : 'disabled'}>🎲 리롤 (${S.rr})</button></footer></div></div>`;
  }
  function openAug(step) {
    S.aug = { step, offers: Aug.roll(step, S.augs[0], C.aug) };
    S.say = officerLine('aug');
    document.body.insertAdjacentHTML('beforeend', augOverlayHTML()); snd('augShow');
  }
  function closeAug() { const el = $('#dlAug'); if (el) el.remove(); S.aug = null; }
  function startFight() { Arena.start(); bgm('duel'); const p = $('#dlPause'); if (p) p.disabled = false; }
  function onAugTime(b) { battleRef = b; if (S.stage === 'fight' && !S.aug) openAug(1); }          // arena 가 전투를 멈추고 알려옴(1분)

  /* ---------- 화면: 결과 ---------- */
  function augResHTML() {
    const a = S.info && S.info.augs; if (!a || !(a[0].length || a[1].length)) return '';
    const row = ids => ids.map(id => { const d = Aug.get(id); return `<span class="dl-augres-i t-${d.tier}"><i>${d.ico}</i><b>${esc(d.name)}</b></span>`; }).join('') || '<small>-</small>';
    return `<div class="dl-augres glass"><h3>증강</h3><div class="dl-augres-c"><div><small>내 듀오</small>${row(a[0])}</div><div><small>상대 듀오</small>${row(a[1])}</div></div></div>`;
  }
  function unlockHTML() {
    const u = S.unlocked || []; if (!u.length) return '';
    const x = u[u.length - 1];
    return `<div class="dl-unlock glass"><i>🎖</i><div><small>담당관 관계 단계 해금</small><b>${esc(x.name)}</b><p>“${esc(x.note)}”</p></div><button class="btn" data-duel="toOfficer">해금 목록 보기</button></div>`;
  }
  function resultHTML() {
    const res = S.res, duos = S.duos, w = res.winner, info = S.info || {};
    const rift = !!info.rift;
    const tag = rift ? (w === 0 ? ['win', `FLOOR ${info.floor}`, '돌파'] : ['lose', `FLOOR ${info.floor}`, info.over ? '침공 종료' : '실패']) : w === 0 ? ['win', 'VICTORY', '승리'] : w === 1 ? ['lose', 'DEFEAT', '패배'] : ['draw', 'DRAW', '무승부'];
    const rnote = !rift ? '' : info.over === 'clear' ? '지하 100층 정복!' : info.over === 'dead' ? `지하 ${info.floor}층에서 침공 종료` : w === 0 ? `${info.boss ? '보스 격파 · ' : ''}${info.lifeUp ? '목숨 +1 · ' : ''}다음: 지하 ${info.floor + 1}층` : `남은 목숨 ${info.lives}`;
    const mx = Math.max(1, ...res.units.map(u => u.dmg + u.healed));
    const row = u => `<div class="dl-ur t${u.team} ${u.alive ? '' : 'dead'}" style="--ec:${u.ch.color}">${sprite(u.ch.id, 'mid')}<div class="dl-ur-m"><b>${esc(u.ch.name)}${res.mvpFighter === u.ch.id && res.mvpTeam === u.team ? ' <span class="dl-mvp">★ MVP</span>' : ''}</b>
      <span class="dl-dbar"><i style="width:${u.dmg / mx * 100}%"></i></span><small>피해 ${u.dmg.toLocaleString('ko-KR')} · 치유 ${u.healed.toLocaleString('ko-KR')} · 킬 ${u.kills} · 스킬 ${u.skills}/궁 ${u.ults}</small></div><span class="dl-ur-s">${u.alive ? '생존' : '쓰러짐'}</span></div>`;
    const myKey = key2(duos[0]), p = D.p[myKey];
    return `<section class="dl dl-result"><div class="dl-banner ${tag[0]} glass"><i class="dl-burst"></i><small>${tag[1]}</small><h2>${tag[2]}</h2>
        <p>${rift ? rnote + ' · ' : info.delta != null ? `<b class="${info.delta >= 0 ? 'up' : 'dn'}">${info.delta >= 0 ? '+' : ''}${info.delta} AP</b> · ` : ''}${Math.floor(info.sec / 60)}:${String(info.sec % 60).padStart(2, '0')} 소요${res.sudden ? '' : ''}</p>
        ${w !== -1 ? '' : ''}<div class="dl-end-duos">${duos[0].map(i => sprite(i, 'mid')).join('')}<em>VS</em>${duos[1].map(i => sprite(i, 'mid')).join('')}</div></div>
      <div class="dh-data">${analystHTML()}<div class="dh-datamain">
      <div class="dl-units glass"><h3>전투 결과</h3><div class="dl-ut t0">${res.units.filter(u => u.team === 0).map(row).join('')}</div><div class="dl-ut t1">${res.units.filter(u => u.team === 1).map(row).join('')}</div></div>
      ${rift ? '' : augResHTML() + unlockHTML()}${gifNewHTML()}
      ${p && !rift ? `<div class="dl-pair glass"><b>${duos[0].map(nm).join(' · ')}</b> 조합 누적 <em>${p.g}전 ${p.w}승 ${p.l}패${p.d ? ` ${p.d}무` : ''}</em> <span>${pct(p.w, p.g)}%</span></div>` : ''}
      <div class="dl-actions">${rift ? `<button class="btn primary big" data-duel="rnext">${info.over ? '균열침공 화면으로' : w === 0 ? '다음 층 준비' : '재도전 준비'}</button><button class="btn ghost big" data-duel="toData">데이터 보기</button>` : `<button class="btn primary big" data-duel="newpick">조합 새로 고르기</button><button class="btn ghost big" data-duel="toData">데이터 보기</button>`}</div></div></div></section>`;
  }

  function finish(res) {
    if (S.game === 'rift') return riftFinish(res);
    closeAug();
    S.vs = null;
    const pk = D.me.peak, delta = record(S.duos, res, true, S.augs), sec = Math.round(res.ticks * CONFIG.battle.tickMs / 1000);
    S.unlocked = UL().filter(u => u.ap > pk && u.ap <= D.me.peak); S.gifNew = checkMis();
    S.res = res; S.info = { delta, sec, augs: [S.augs[0].slice(), S.augs[1].slice()] }; S.stage = 'result';
    S.say = S.unlocked.length ? S.unlocked[S.unlocked.length - 1].note : officerLine(res.winner === 0 ? 'win' : res.winner === 1 ? 'lose' : 'draw');
    bgm(null); try { Sound.result({ won: res.winner === 0, draw: res.winner === -1 }); } catch (e) { /* 소리 없음 */ }
    if (S.unlocked.length || S.gifNew.length) setTimeout(() => snd('unlock'), 900);
    UI.go('duel'); window.scrollTo(0, 0);
  }

  /* ---------- 담당관 해금 목록 (구단 관리에서도 Duel.officerBookHTML() 로 그대로 붙일 수 있음) ---------- */
  function officerBookHTML(mark, side) {
    syncMis();
    const O = C.officer, ul = UL(), peak = D.me.peak, got = unlockedUL().length, next = ul.find(u => u.ap > peak), seen = Math.max(1, D.ou.seen || 0);
    const pa = PICS(), pg = pa.filter((a, i) => picOn(i)).length, pn = pa.find(a => a > peak);
    const fig = side ? '' : `<figure class="dl-ob-fig"><img src="${esc(officerPic())}" alt="${esc(O.name)}" onerror="this.parentNode.classList.add('empty');this.remove()"><span>🎖</span></figure>`;
    const head = `<div class="dl-ob-head glass">${fig}
      <div class="dl-ob-info"><b>${esc(O.name)} <small>${esc(O.title)}</small></b><p>대사 해금 <em>${got}</em> / ${ul.length}${pa.length ? ` · 사진 해금 <em>${pg}</em> / ${pa.length}` : ''} · 최고 AP <em>${peak}</em></p>
      ${next ? `<span class="dl-meter"><i style="width:${Math.min(100, peak / next.ap * 100)}%"></i></span><small>다음 대사 · ${esc(next.name)} (${next.ap} AP) — ${next.ap - peak} AP 남음</small>` : '<small>모든 대사를 해금했어요</small>'}
      ${pa.length ? (pn != null ? `<span class="dl-meter"><i style="width:${Math.min(100, peak / pn * 100)}%"></i></span><small>다음 사진 · ${pg + 1}번 (${pn} AP) — ${pn - peak} AP 남음</small>` : '<small>모든 사진을 해금했어요</small>') : ''}</div></div>`;
    const cards = ul.map((u, i) => {
      const on = peak >= u.ap, isNew = on && i >= seen;
      return `<article class="dl-ob-card ${on ? 'on' : 'lock'} ${isNew ? 'new' : ''}"><header><b>${i + 1}단계 · ${esc(u.name)}</b><small>${u.ap} AP</small><i>${on ? (isNew ? 'NEW' : '해금') : '🔒'}</i></header>
        <p class="dl-ob-note">${on ? `“${esc(u.note)}”` : `${u.ap} AP에 도달하면 해금돼요.`}</p></article>`;
    }).join('');
    if (mark) { D.ou.seen = got; save(); }          // 구단 관리에서 열면 NEW 표시를 확인한 것으로 처리
    return `<div class="dl-ob ${side ? 'side' : ''}">${head}${missionsHTML()}<div class="dl-ob-list">${cards}</div></div>`;
  }

  /* ---------- 진입점 ---------- */
  function view() {
    const gn = syncMis(); if (gn.length) UI.toast(`🎞 특전 GIF 해금: ${gn.map(i => `${i + 1}번 ${MS()[i].name}`).join(', ')}`);
    if (!S.say) S.say = officerLine(greetKind(), D.me.streak);
    if (S.stage === 'fight') return fightHTML();
    if (S.stage === 'result') return resultHTML();
    const m = D.me, R = D.rift, t = S.tab;
    let page;
    if (t === 'play') page = bannerHTML('play', chip('전적', `${m.w}승 ${m.l}패`) + chip('승률', m.g ? pct(m.w, m.g) + '%' : '-') + chip('연승', `${m.streak}연승`)) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain"><div class="dh-pane">${playHTML()}</div></div></div>`;
    else if (t === 'rift') page = bannerHTML('rift', chip('최고 도달', `${R.best}층`) + chip('도전', `${R.runs}회`) + chip('보스 격파', `${R.boss}회`)) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain"><div class="dh-pane">${riftHTML()}</div></div></div>`;
    else if (t === 'data') page = bannerHTML('data', chip('총 기록', `${D.meta}판`) + chip('조합', `${Object.keys(D.p).length}개`) + chip('파이터', `${Object.keys(D.f).length}명`)) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain">` + items([['combo', '🧩', '조합', '듀오 승률 · 시너지'], ['fighter', '🧑‍🎤', '파이터', '개인 승률 · 기록'], ['matchup', '⚔', '상성', '상대별 유불리'], ['aug', '✨', '증강', '증강별 승률 · 선택률'], ['log', '🕘', '기록', '최근 전투 내역']], S.dtab, 'dtab', 'k') + `<div class="dh-pane">${dataHTML()}</div></div></div>`;
    else if (t === 'officer') page = bannerHTML('officer', chip('대사 해금', `${unlockedUL().length}/${UL().length}`) + chip('사진 해금', `${PICS().filter((a, i) => picOn(i)).length}/${PICS().length}`) + chip('최고 AP', `${m.peak}`) + chip('현재 등급', tierOf(m.ap).name)) + `<div class="dh-data">${analystHTML(picsHTML())}<div class="dh-datamain">${officerBookHTML(false, true)}</div></div>`;
    else page = hubHTML();
    return `<section class="dl dh ${S.enter ? 'enter' : ''}">${page}</section>`;
  }
  function after() {
    if (S.stage !== 'fight') closeAug();
    clearTimeout(chatT); if (S.stage !== 'fight') armChat();
    gifBusy = false; clearTimeout(gifT); if (S.stage === 'lobby') preGif();          // 화면이 다시 그려지면 재생 중이던 gif 는 png 로 복귀
    if (S.stage === 'fight') { battleRef = null; mountFight(); augBar(); return; }
    if (S.stage === 'result') sayTo(S.say);
    if (S.stage === 'lobby') {
      S.enter = false; sayTo(S.say); bgm('lobby');
      if (S.vs && S.vs.fresh) S.vs.fresh = false;
      if (S.tab === 'officer') { D.ou.seen = unlockedUL().length; save(); }
    }
  }

  /* ---------- 동작 ---------- */
  const refresh = () => { const sy = window.scrollY; UI.go('duel'); window.scrollTo(0, sy); };
  const sample = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  /* 대전 시작 → 후보 10명을 뽑고(뒤집히는 연출 + 소리) 그중 2명을 고른다. 상대는 후보 밖에서 랜덤 */
  function vstart() {
    S.vs = { cand: sample(pool(), C.cand), picks: [], fresh: true }; S.say = officerLine('draft');
    snd('rollStart'); S.vs.cand.forEach((_, i) => setTimeout(() => snd('rollTick', { pitch: 1 + i * 0.06 }), 70 * i)); setTimeout(() => snd('rollEnd'), 70 * C.cand + 80);
    refresh();
  }
  function vpick(el) {
    const v = S.vs; if (!v) return; const id = el.dataset.id, i = v.picks.indexOf(id);
    if (i >= 0) v.picks.splice(i, 1); else { if (v.picks.length >= 2) v.picks.shift(); v.picks.push(id); }
    S.say = officerLine(v.picks.length === 2 ? 'ready' : 'pickOne'); refresh();
  }
  function fightSetup(duos) {
    S.game = 'versus'; S.lv = null; S.rule = Object.assign({}, C.rule, { aug: { at: C.aug.at } });
    S.augs = [[], []]; S.rr = C.aug.rerolls; S.unlocked = []; closeAug();
    S.duos = duos; S.stage = 'fight'; S.intro = true; S.res = null; UI.go('duel'); window.scrollTo(0, 0);
  }
  function startMatch() { const v = S.vs; if (!v || v.picks.length !== 2) return; fightSetup([v.picks.slice(), rollDuo(v.cand)]); }
  /* 증강 선택: 내가 고르면 같은 등급에서 상대도 무작위로 받는다 */
  function augpick(el) {
    const a = S.aug, b = battleRef; if (!a || !b || !b.augOn) return;
    const id = el.dataset.id, d = Aug.get(id); if (!d) return;
    a.offers.forEach(o => { ent(D.aug, o, aBlank).o++; }); ent(D.aug, id, aBlank).p++;
    S.augs[0].push(id); Aug.give(b, 0, id);
    const ai = Aug.ai(d.tier, S.augs[1]); if (ai) { S.augs[1].push(ai); Aug.give(b, 1, ai); }
    snd('aug' + d.tier.charAt(0).toUpperCase() + d.tier.slice(1)); save();
    const step = a.step; closeAug(); augBar();
    if (ai) { const x = Aug.get(ai); ticker({ cat: 'sys', html: `<span class="lt">증강</span> 상대 · ${x.ico} ${esc(x.name)} (${Aug.TIER[x.tier].name})` }); }
    if (step === 0) startFight(); else b.hold = false;
  }
  function augroll() {
    const a = S.aug; if (!a || S.rr < 1) return; S.rr--; a.offers = Aug.roll(a.step, S.augs[0], C.aug);
    const el = $('#dlAug'); if (el) el.outerHTML = augOverlayHTML(); snd('rollTick');
  }
  const H = {
    tab(el) { S.tab = el.dataset.k; S.enter = true; if (S.tab === 'rift') { const r = D.rift.cur; S.say = officerLine(r && riftBoss(r.floor) ? 'riftBoss' : 'rift'); } else if (S.tab === 'data') S.say = officerLine('data'); else if (S.tab === 'officer') S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
    home() {S.vs = null;  S.tab = 'hub'; S.enter = true; S.say = officerLine(greetKind(), D.me.streak); UI.go('duel'); window.scrollTo(0, 0); },
    rstart() { D.rift.cur = { floor: 1, lives: RC().lives, enemy: rollDuo(), rest: [], cleared: 0, rules: genRules(1, [], null) }; S.rp = []; save(); S.say = officerLine('rift'); refresh(); },
    rpick(el) {
      const run = D.rift.cur; if (!run) return; const id = el.dataset.id, i = S.rp.indexOf(id);
      if (run.rest.includes(id)) { UI.toast(`${FD(id).name}은(는) 직전 층에 출전해 이번 층은 재정비 중이에요.`, 'warn'); return; }
      const ban = riftRules(run).find(r => r.t === 'ban' && FD(id).role === r.r); if (ban && i < 0) { UI.toast(`층 규칙: ${ruleText(ban)}`, 'warn'); return; }
      if (i >= 0) S.rp.splice(i, 1); else { if (S.rp.length >= 2) S.rp.shift(); S.rp.push(id); }
      refresh();
    },
    rgo() {
      const run = D.rift.cur; if (!run || S.rp.length !== 2) return;
      const bad = riftRules(run).find(r => !ruleOk(r, S.rp)); if (bad) { UI.toast(`층 규칙을 맞춰주세요: ${ruleText(bad)}`, 'warn'); return; }
      S.game = 'rift'; S.duos = [S.rp.slice(), run.enemy.slice()]; S.rule = Object.assign({}, C.rule, { foe: riftMul(run.floor) }); S.lv = [C.aiLevel, riftAI(run.floor)];
      S.stage = 'fight'; S.intro = true; S.res = null; UI.go('duel'); window.scrollTo(0, 0);
    },
    rnext() { S.stage = 'lobby'; S.tab = 'rift'; S.enter = true; const r = D.rift.cur; if (r && riftBoss(r.floor)) S.say = officerLine('riftBoss'); UI.go('duel'); window.scrollTo(0, 0); },
    rquit() { if (confirm('이번 침공을 포기할까요? 지금까지의 최고 기록은 남습니다.')) { const run = D.rift.cur; if (run) { riftEnd('quit', run); save(); } S.say = officerLine('riftEnd'); refresh(); } },
    role(el) { S.role = el.dataset.r; refresh(); },
    vstart, vpick, start: startMatch, augpick, augroll,
    augtip(el) { const d = Aug.get(el.dataset.id); if (d) UI.toast(`${d.ico} ${d.name} — ${d.desc}`); },
    atier(el) { S.atier = el.dataset.k; refresh(); },
    gifInfo() {
      const i = picCur(), m = MS()[i]; if (!m) return;
      if (gifOn(i)) { UI.toast('🎞 특전 GIF 해금됨 — 사진을 눌러 보세요!'); return; }
      UI.toast(`🔒 GIF 미션 · ${m.name}: ${misProg(i).map(p => `${p.text} (${p.v}/${p.c.n})`).join(' + ')}`);
    },
    toOfficer() { S.stage = 'lobby'; S.tab = 'officer'; S.enter = true; S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
    hit(el) {
      const z = el.dataset.z, now = Date.now(), L = C.officer.lines, n = S.hit && S.hit.z === z && now - S.hit.t < 5000 ? S.hit.n + 1 : 1;
      S.hit = { z, n, t: now };
      const many = z + 'Many', kind = n >= 4 && (L[many] || []).length ? many : z;
      sayTo(officerLine(kind, D.me.streak));
      const fig = $('.dh-fig'); if (fig) { fig.classList.remove('tap'); void fig.offsetWidth; fig.classList.add('tap'); }
      playGif(); armChat();
    },
    pic(el) { const i = +el.dataset.i; if (!picOn(i)) return; D.ou.pic = i; save(); refresh(); },
    poke() { const st = stageUL(), sec = (st && st.lines && st.lines.secret) || []; sayTo(sec.length && Math.random() < 0.3 ? pick1(sec) : officerLine(greetKind(), D.me.streak)); },
    dtab(el) { S.dtab = el.dataset.k; refresh(); }, dsort(el) { S.dsort = el.dataset.k; refresh(); }, dsel(el) { S.dsel = el.dataset.id; refresh(); },
    wipe() { if (confirm('2대2 투기장의 전적·조합·상성·균열침공 기록을 모두 지울까요? (리그 데이터는 그대로입니다)')) { D = blank(); save(); refresh(); } },
    begin() { S.intro = false; const el = $('#dlIntro'); if (el) el.classList.add('off'); if (S.game === 'versus' && battleRef && battleRef.augOn) openAug(0); else startFight(); },
    pause(el) { const on = el.dataset.on !== '1'; el.dataset.on = on ? '1' : ''; Arena.setPaused(on); el.textContent = on ? '계속' : '일시정지'; },
    speed(el) { Arena.setSpeed(Number(el.dataset.s)); document.querySelectorAll('.dl-spd').forEach(b => b.classList.toggle('on', b === el)); },
    auto(el) { D.auto = !D.auto; save(); el.textContent = '궁극기 ' + (D.auto ? '자동' : '수동'); if (battleRef) battleRef.manual = [!D.auto, false]; const h = $('.dl-hint'); if (h) h.textContent = D.auto ? '궁극기는 AI가 알아서 씁니다. 수동으로 바꾸면 내 파이터 카드를 눌러 직접 발동해요.' : '궁극기가 준비되면 내 파이터 카드를 눌러 발동하세요.'; },
    ult(el) { if (D.auto || !el.classList.contains('t0')) return; const r = Arena.castUlt(el.dataset.uid); if (r && !r.ok) UI.toast(r.msg, 'warn'); },
    newpick() { S.vs = null; S.stage = 'lobby'; S.tab = 'play'; S.enter = true; S.say = officerLine(greetKind(), D.me.streak); UI.go('duel'); window.scrollTo(0, 0); },
    toData() { S.vs = null;  S.stage = 'lobby'; S.tab = 'data'; S.enter = true; S.say = officerLine('data'); UI.go('duel'); window.scrollTo(0, 0); },
    
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-duel]'); if (!el || el.disabled) return;
    const f = H[el.dataset.duel]; if (!f) return;
    try { Sound.play('click'); } catch (er) { /* 소리 없음 */ }
    f(el);
  });
  /* 카드 기울임(포인터 따라가는 입체감) */
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.dl-tilt');
    if (t && e.pointerType === 'mouse') { const r = t.getBoundingClientRect(); t.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -10 + 'deg'); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 12 + 'deg'); t.style.setProperty('--mx', (e.clientX - r.left) / r.width * 100 + '%'); t.style.setProperty('--my', (e.clientY - r.top) / r.height * 100 + '%'); }
  });
  document.addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest('.dl-tilt'); if (t && !t.contains(e.relatedTarget)) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); } });

  /* 게임 초기화(main.js resetDo)에서 호출 · keepStats=true('통계 남기고 초기화')면 조합·파이터·상성·증강 기록은 남기고 AP·담당관 해금·GIF 미션·균열침공 진행만 초기화 */
  function reset(keepStats) {
    const old = D; D = blank();
    if (keepStats) ['f', 'p', 'fv', 'pv', 'h', 'aug', 'meta'].forEach(k => { D[k] = old[k]; });
    clearTimeout(gifT); gifBusy = false;
    Object.assign(S, { stage: 'lobby', tab: 'hub', enter: true, say: '', res: null, info: null, vs: null, rp: [], rule: null, lv: null, game: 'versus', hit: null, unlocked: [], gifNew: [], aug: null, augs: [[], []] });
    closeAug(); save();
  }
  return { view, after, officerBookHTML, hasNew, reset, get data() { return D; } };
})();
