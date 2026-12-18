/* ================================================================== */
/* duel.js — 2대2 투기장 (본체 · 경기 채팅)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. duel-arena
    2. duel-match-chat
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ duel-arena */
/* ================================================================== */
/* duel.js — 2대2 투기장 (리그와 별개 콘텐츠)
   · 장애물·코어·보스가 없는 빈 맵에서 기존 전투 AI(서든데스 교전 모드)로 2:2 전투
   · 대전: 대륙 서버별 랭크전(브론즈~챌린저 · 승급전/강등전) · 후보 10명 중 내가 먼저 1명 → 동료·상대 AI가 차례로 선택 · 증강 2번(전투 시작 / 1분 30초) (증강 정의: augment.js)
   · 담당관: 랭크 점수(여섯 서버 최고 랭크 점수의 합) 단계마다 사진·대사 해금(1~10단계, 직장 동료 → 배우자 연애 시뮬) — 해금 조건·진행도는 구단 관리 - 담당관(Duel.officerBookHTML(true))에서만 보이고, 2대2 담당관 항목은 조건 없이 이름 변경·프로필·문자 대화만 보여줌
   · 전적·조합·상성 데이터는 리그 세이브와 별도 키(cosmic_duel_2v2_v1)에 저장 → 새 게임을 시작해도 유지됩니다
   · 이미지: img/duel/hub_bg.png · versus_bg.png · rift_bg.png · data_bg.png (배너 · 가로형 1920×800 권장, 없으면 색 그라데이션) · 담당관 img/officer/duel.png (약 700×1300 누끼)
     이름·사진·미션 설정은 아래 CONFIG.duel.officer, 대사·해금 단계·프로필·문자는 duel-officer.js 에서 수정 */

/* 담당관 글(대사·해금 단계·프로필·문자)은 duel-officer.js — 빠뜨리면 최소한의 기본값으로 동작하고 콘솔에 안내를 남김 */
if (!CONFIG.duelOfficer) { console.error('[duel] duel-officer.js 를 duel.js 보다 먼저 불러와 주세요.'); CONFIG.duelOfficer = { lines: { greet: ['…'] }, unlocks: [], profile: { items: [] }, chat: { cats: [], r: {}, def: [['…']] } }; }

CONFIG.duel = {
  key: 'cosmic_duel_2v2_v1',
  arena: DUEL3.arena, map: DUEL3.map,      // 2대2 전용 경기장 (config.js buildDuelMap) — 3대3/5대5 맵과 따로 씁니다
  rule: { duel: true, pure: true, healMul: 0.7, arenaScale: [0.78, 0.6], maxTicks: 2400, gap: 30, spread: 13, protect: 2.5, ultMul: 1.8, ultStart: 0.4, respawn: { base: 5, perDeath: 0, max: 5, protect: 2.5, overtime: 20 } },     // respawn = 부활제(킬 점수제 · 동점이면 연장 · perDeath 0 = 부활 시간 고정 5초) — 이 항목을 지우면 전멸전 · pure = true 면 전술·선수 성향·폼/멘탈 영향 없이 캐릭터 스킬·스탯만으로 전투(false 로 두면 AI 전술을 적용) · arenaScale = 맵 크기 비율 [가로, 세로] — 기준은 3대3 원형 맵의 정사각 크기(230×230) · 값이 클수록 넓은 맵, 시작 간격 gap/spread 도 같은 비율로 줄어듦) · maxTicks 2400 = 120초(시간 종료 시 남은 체력 비율로 승패) · ultMul 궁극기 충전 배율(1=리그와 동일) · ultStart 시작 게이지 비율 · healMul 캐릭터가 주는 치유량 배율(0.7 = 30% 감소 · 1 이면 규칙 해제 · 대전과 균열침공 공통 · 생명력 흡수 포함, 자연 회복은 제외)
  riftRule: { respawn: null, maxTicks: 7200 },                             // 균열침공 전용(대전 규칙 위에 덮어씀): respawn 없음 = 부활 없는 전멸전(한 듀오가 모두 쓰러지면 종료) · maxTicks = 시간 제한이 아니라 무한 대치 방지용 안전장치(7200틱 = 6분, 넘으면 남은 체력이 많은 쪽이 승리 · 동률이면 실패)
  ring: { start: 900, end: 3600, min: 0.35 },                              // 경기장 축소: start 틱부터 줄어들어 end 틱에 처음 반지름의 min 배가 됨 (20틱 = 1초)
  aiLevel: 'hard',                                                          // 양 팀 전술 생성 수준(easy/normal/hard/master) — 양쪽 동일
  cand: 7,                                                                // 대전 후보 수 (내가 먼저 1명을 고르면 나머지 3명은 AI가 같은 후보에서 고름)
  /* ▼ 서버(대륙): 서버마다 랭크가 따로 있음 · quirk = AI 픽 성향 가중(weird 변칙 · smart 조합 중시) · 배너 이미지 img/duel/srv_<id>_bg.png (없으면 색 그라데이션) */
  servers: [
    { id: 'as', ico: '🏯', en: 'ASIA', name: '아시아', c: '#5ee7ff', quirk: {}, intro: '가장 넓고 가장 치열한 서버. 수많은 도시의 투기장이 밤낮없이 불을 밝히고, 하루가 멀다 하고 새로운 강자가 나타납니다.' },
    { id: 'eu', ico: '🏰', en: 'EUROPE', name: '유럽', c: '#a78bfa', quirk: { smart: 1.3 }, intro: '오랜 역사의 전술가들이 모이는 서버. 정교한 조합과 냉철한 운영이 기본이고, 허술한 픽은 곧바로 벌을 받습니다.' },
    { id: 'na', ico: '🗽', en: 'NORTH AMERICA', name: '북미', c: '#ff6ec7', quirk: {}, intro: '화끈한 교전과 과감한 플레이의 서버. 한 번의 한타로 판이 뒤집히고, 관중은 언제나 환호할 준비가 되어 있습니다.' },
    { id: 'sa', ico: '🌴', en: 'SOUTH AMERICA', name: '남미', c: '#34d399', quirk: { weird: 1.5 }, intro: '열정과 변칙이 살아 있는 서버. 예측 불가능한 픽이 쏟아지고, 정석을 비웃는 플레이가 승부를 가릅니다.' },
    { id: 'af', ico: '🦁', en: 'AFRICA', name: '아프리카', c: '#fbbf24', quirk: {}, intro: '거친 대지에서 단련된 생존형 투사들의 서버. 끈질기게 버티는 자만이 마지막에 웃습니다.' },
    { id: 'oc', ico: '🦘', en: 'OCEANIA', name: '오세아니아', c: '#fb7185', quirk: {}, intro: '넓은 바다 너머의 외딴 서버. 규모는 작지만 서로를 너무 잘 아는 실력자들이 기다리고 있습니다.' }
  ],
  /* ▼ 랭크: 7티어(브론즈~다이아는 IV→I 네 구간) · 이기면 +win, 지면 −lose RP · RP 100이 차면 구간 승급, 티어 경계(I→다음 티어)는 승급전(promo.games판 중 wins승) · RP가 0 아래면 구간 강등, 최하 구간(IV)에서는 강등전
     mix = 티어별 AI 등급 분포 [C, B, A, S] · troll/genius = 내 동료가 트롤/초고수일 확률 · pick = 등급별 AI 픽 성향 · noise = 등급별 판단 오차 */
  rank: {
    tiers: ['브론즈', '실버', '골드', '플래티넘', '다이아', '마스터', '챌린저'], colors: ['#b7794a', '#cbd5e1', '#fbbf24', '#34d399', '#5ee7ff', '#c084fc', '#ff6ec7'],
    win: 22, lose: 16, streakBonus: 2, streakMax: 3, promo: { wins: 2, games: 3 }, afterPromo: 10, failRp: 60, stayRp: 30, afterDemote: 60, dropRp: 75,
    troll: 0.1, genius: 0.08,
    mix: [[0.62, 0.33, 0.05, 0], [0.38, 0.45, 0.15, 0.02], [0.18, 0.47, 0.30, 0.05], [0.08, 0.37, 0.42, 0.13], [0.02, 0.23, 0.48, 0.27], [0, 0.10, 0.45, 0.45], [0, 0, 0.30, 0.70]],
    pick: { C: { rand: 0.5, smart: 0.2, weird: 0.3 }, B: { rand: 0.35, smart: 0.5, weird: 0.15 }, A: { rand: 0.2, smart: 0.75, weird: 0.05 }, S: { rand: 0.05, smart: 0.95, weird: 0 } },
    noise: { C: 1.2, B: 0.7, A: 0.35, S: 0.12 }
  },
  /* ▼ 증강: at 1200 = 전투 1분 초(틱 기준)에 2번째 선택 · offers 제시 개수 · rerolls 판당 리롤 횟수 · weights 선택 순서별 [실버, 골드, 프리즘] 등장 가중치. 증강 목록·수치는 augment.js */
  aug: { at: 1200, picks: 2, offers: 3, rerolls: 1, weights: [[56, 34, 10], [24, 50, 26]] },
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
    /* ▼ 담당관 사진 = 연애 단계 1~10: 랭크 점수(여섯 서버 최고 랭크 점수의 합)가 이 값 이상이면 해금 · 파일명은 pic 이름 뒤에 번호 → img/officer/duel1.png ~ duel10.png · 아래 unlocks 의 ap 와 같은 번호끼리 반드시 같은 값 (사진 N번 = 대사 N단계) */
    pics: [0, 300, 700, 1300, 2000, 2900, 4000, 5400, 7200, 9500],          // 랭크 점수 기준(해금 단계와 사진 번호가 같음 · duel-officer.js 의 ap 값은 무시하고 이 값을 씁니다)
    /* ▼ 터치 영역: [왼쪽, 위, 너비, 높이] (사진 대비 %) · 영역 이름이 곧 대사 키(face → lines.face) · 사진 어디든 누르면 body · 같은 곳을 연속으로 누르면 '이름+Many'(faceMany) 대사 · 사진마다 다르게 하려면 zones 에 사진 번호로 지정 (예: zones: { 3: { face: [30, 8, 40, 16] } }) · debug true 면 영역 테두리 표시 */
    zone: { face: [32, 6, 36, 17] }, zones: {}, debug: false,
    chatterMs: [28000, 52000],          // 가만히 있을 때 혼잣말(idle) 간격(ms)
    chatMax: 80,                        // 문자 내역 최대 개수(넘으면 오래된 것부터 삭제 · 화면과 저장 모두 적용 · 답장이 두 번에 나뉘기도 해서 넉넉히)
    /* ▼ 특전 GIF: 미션을 깬 번호의 사진을 누르면 같은 번호의 gif(img/officer/duelN.gif)가 ms 동안 재생되고 png 로 돌아옵니다 · 파일이 없는 번호는 조용히 건너뜀 · gif: null 이면 기능 끔 */
    gif: { ms: 3500 },
    /* ▼ 기타 상점 › 2대2 담당관 카테고리: 구단 자금(크레딧)으로 사는 사진·GIF — 파일은 img/officer/shop1.png · shop1.gif · shop2.png … (번호는 아래 items 순서대로 1부터 · 랭크 사진 duelN 과 이름이 달라서 섞이지 않음)
       items 에 한 줄만 추가하면 상점에 자동으로 나타남: { name 이름, price 가격(크레딧), desc 한 줄 설명(선택), gif: false 면 png 만 있고 gif 는 없음 }
       산 사진은 눌러서 착용하면 담당관 화면 어디서나 그 사진으로 바뀌고(대사 단계는 그대로), 사진을 누르면 같은 번호의 gif 가 재생됩니다
       터치 영역을 사진마다 다르게 하려면 위 zones 에 's1', 's2' … 로 지정 (예: zones: { s1: { face: [30, 8, 40, 16] } })
       save: 구단 자금을 깎은 뒤 리그 저장을 부르는 함수. 비워 두면 Game 안의 save · saveGame · persist · autosave 중 있는 것을 부름 (예: save: () => Game.save()) */
    shop: {
      file: 'img/officer/shop', ext: 'png', gifExt: 'gif', save: null,
      items: [
        { name: '스페셜 1', price: 10000, desc: '' },
        { name: '스페셜 2', price: 10000, desc: '' },
        { name: '스페셜 3', price: 10000, desc: '' },
        { name: '스페셜 4', price: 10000, desc: '' },
        { name: '스페셜 5', price: 10000, desc: '' },
        { name: '스페셜 6', price: 10000, desc: '' },
        { name: '스페셜 7', price: 10000, desc: '' },
        { name: '스페셜 8', price: 10000, desc: '' },
        { name: '스페셜 9', price: 10000, desc: '' },
        { name: '스페셜 10', price: 10000, desc: '' }
      ],
      say: {
        buy: ['어머, 새로 사주신 거예요? 바로 갈아입어 볼게요. 어때요?', '고마워요. 소중하게 간직할게요. 이 모습으로 만나요!', '이런 걸 챙겨주다니… 오늘은 이걸로 갈아입을래요.'],
        wear: ['이걸로 갈아입었어요. 어때요?', '오늘은 이 모습이에요. 마음에 들어요?', '짠, 바꿔 봤어요.'],
        poor: ['자금이 조금 모자라요. 정산 끝나고 다시 와요.', '아직은 어려워요. 조금만 더 모아서 와요.', '살림부터 챙겨요. 이건 다음에 사줘도 돼요.']
      }
    },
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
    /* ▼ 대사 · 해금 단계 · 프로필 · 문자 대화는 duel-officer.js 에 있습니다 (duel.js 보다 먼저 불러와야 함) */
    ...CONFIG.duelOfficer
  }
};

const Duel = (() => {
  const C = CONFIG.duel, FD = id => CONFIG.fighters[id], $ = s => document.querySelector(s);
  const healCut = () => Math.max(0, Math.round((1 - (C.rule.healMul == null ? 1 : C.rule.healMul)) * 100));          // 치유량 감소 규칙(%) — 0 이면 규칙 없음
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
  const blank = () => ({ v: 1, me: { g: 0, w: 0, l: 0, d: 0, streak: 0, best: 0, ap: 0, peak: 0 }, f: {}, p: {}, fv: {}, pv: {}, h: [], auto: true, meta: 0, rift: { best: 0, runs: 0, clears: 0, boss: 0, cur: null, last: null }, aug: {}, srv: {}, ou: { seen: 0 }, mis: { flaw: 0, fast: 0, prism: 0, fw: {}, aw: {} } });
  let D = (() => { try { const s = JSON.parse(localStorage.getItem(C.key)); const d = s && s.v === 1 ? Object.assign(blank(), s) : blank(); if (s && !s.srv) { d.me.ap = 0; d.me.peak = 0; } return d; } catch (e) { return blank(); } })();          // 예전(AP) 저장본은 랭크 점수 0에서 다시 시작
  const save = () => { try { localStorage.setItem(C.key, JSON.stringify(D)); } catch (e) { /* 저장 불가 환경은 무시 */ } };

  /* ---------- 화면 상태 ---------- */
  const S = { stage: 'lobby', tab: 'hub', enter: true, role: 'all', opp: null, res: null, info: null, dtab: 'combo', dsort: 'rate', dsel: null, say: '', intro: true, game: 'versus', rp: [], rule: null, lv: null, vs: null, augs: [[], []], rr: 0, aug: null, atier: 'all', unlocked: [], srv: null, stab: 'rank', teams: null, rk: null };
  let battleRef = null, typeT = 0;

  /* ---------- 데이터 기록 ---------- */
  function ent(map, k, init) { return map[k] || (map[k] = init()); }
  const fBlank = () => ({ g: 0, w: 0, l: 0, d: 0, k: 0, de: 0, dmg: 0, heal: 0, taken: 0, mvp: 0 });
  const pBlank = () => ({ g: 0, w: 0, l: 0, d: 0, sec: 0 });
  const aBlank = () => ({ o: 0, p: 0, g: 0, w: 0, l: 0, d: 0 });          // 증강: o 제시됨 · p 내가 고름 · g/w/l/d 양 팀에 붙은 판 집계
  /* 한 판 결과를 기록: 양 팀 모두 집계(조합 · 파이터 · 상성). mine=true 이면 내 전적/포인트도 반영 */
  function record(duos, res, mine, augs, extra) {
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
    if (mine) {
      const m = D.me; m.g++;
      if (win === 0) { m.w++; m.streak = Math.max(0, m.streak) + 1; m.best = Math.max(m.best, m.streak); } else if (win === 1) { m.l++; m.streak = 0; } else m.d++;
      D.h.unshift({ t: Date.now(), a: duos[0], b: duos[1], w: win, s: sec, mvp: res.mvpFighter, mt: res.mvpTeam, srv: extra && extra.srv, rk: extra && extra.rk });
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
    save(); return 0;
  }
  const MAP = {
    as: { c: [756, 137], d: 'M666.7 74.1Q666.7 41.8 680.6 34.2Q694.4 26.6 708.3 26.6Q722.2 26.6 750 19Q777.8 11.4 795.8 17.1Q813.9 22.8 837.5 26.6Q861.1 30.4 888.9 32.3Q916.7 34.2 944.4 36.1Q972.2 38 986.1 41.8Q1000 45.6 1000 51.3Q1000 57 986.1 66.5Q972.2 76 962.5 76Q952.8 76 943.1 79.8Q933.3 83.6 933.3 96.9Q933.3 110.2 925 95Q916.7 79.8 906.9 79.8Q897.2 79.8 888.9 89.3Q880.6 98.8 886.1 110.2Q891.7 121.6 883.3 131.1Q875 140.6 868.1 142.5Q861.1 144.4 859.7 155.8Q858.3 167.2 854.2 169.1Q850 171 850 165.3Q850 159.6 848.6 155.8Q847.2 152 841.7 152Q836.1 152 837.5 157.7Q838.9 163.4 833.3 161.5Q827.8 159.6 833.3 172.9Q838.9 186.2 836.1 195.7Q833.3 205.2 827.8 210.9Q822.2 216.6 813.9 220.4Q805.6 224.2 802.8 229.9Q800 235.6 801.4 247Q802.8 258.4 797.2 264.1Q791.7 269.8 786.1 262.2Q780.6 254.6 779.2 264.1Q777.8 273.6 781.9 285.9Q786.1 298.3 783.3 295.4Q780.6 292.6 776.4 283.1Q772.2 273.6 772.2 258.4Q772.2 243.2 766.7 239.4Q761.1 235.6 758.3 229.9Q755.6 224.2 750 222.3Q744.4 220.4 733.3 233.7Q722.2 247 719.4 260.3Q716.7 273.6 713.9 269.8Q711.1 266 706.9 250.8Q702.8 235.6 698.6 229.9Q694.4 224.2 691.7 218.5Q688.9 212.8 680.6 210.9Q672.2 209 665.3 207.1Q658.3 205.2 656.9 203.3Q655.6 201.4 647.2 195.7Q638.9 190 636.1 190Q633.3 190 636.1 197.6Q638.9 205.2 641.7 209Q644.4 212.8 650 210.9Q655.6 209 658.3 214.7Q661.1 220.4 656.9 229.9Q652.8 239.4 648.6 241.3Q644.4 243.2 631.9 248.9Q619.4 254.6 613.9 239.4Q608.3 224.2 602.8 210.9Q597.2 197.6 596.5 190.9Q595.8 184.3 597.9 175.8Q600 167.2 591.7 166.2Q583.3 165.3 579.2 163.4Q575 161.5 573.6 156.8Q572.2 152 577.8 150.1Q583.3 148.2 597.2 148.2Q611.1 148.2 612.5 144.4Q613.9 140.6 622.2 144.4Q630.6 148.2 637.5 136.8Q644.4 125.4 655.6 115.9Q666.7 106.4 666.7 74.1ZM861.1 182.4Q861.1 186.2 863.9 180.5Q866.7 174.8 870.8 174.8Q875 174.8 881.9 171Q888.9 167.2 891.7 159.6Q894.4 152 893.1 142.5Q891.7 133 897.2 134.9Q902.8 136.8 898.6 140.6Q894.4 144.4 891.7 146.3Q888.9 148.2 887.5 153.9Q886.1 159.6 881.9 163.4Q877.8 167.2 872.2 169.1Q866.7 171 863.9 174.8Q861.1 178.6 861.1 182.4ZM833.3 243.2Q833.3 235.6 836.1 235.6Q838.9 235.6 838.9 243.2Q838.9 250.8 836.1 250.8Q833.3 250.8 833.3 243.2ZM838.9 273.6Q838.9 269.8 844.4 269.8Q850 269.8 850 275.5Q850 281.2 844.4 279.3Q838.9 277.4 838.9 273.6ZM763.9 287.8Q763.9 283.1 768.1 285.9Q772.2 288.8 780.6 298.3Q788.9 307.8 791.7 316.4Q794.4 324.9 791.7 324.9Q788.9 324.9 780.6 314.4Q772.2 304 768.1 298.3Q763.9 292.6 763.9 287.8ZM794.4 329.6Q794.4 326.8 805.6 328.7Q816.7 330.6 816.7 333.4Q816.7 336.3 805.6 334.4Q794.4 332.5 794.4 329.6ZM802.8 304Q802.8 300.2 805.6 298.3Q808.3 296.4 816.7 286.9Q825 277.4 827.8 281.2Q830.6 285 827.8 292.6Q825 300.2 823.6 309.7Q822.2 319.2 815.3 317.3Q808.3 315.4 805.6 311.6Q802.8 307.8 802.8 304ZM832.6 313.5Q831.9 304 839.6 301.1Q847.2 298.3 843.1 303.1Q838.9 307.8 840.3 315.4Q841.7 323 837.5 323Q833.3 323 832.6 313.5ZM722.9 274.5Q722.2 267.9 725 272.6Q727.8 277.4 725.7 279.3Q723.6 281.2 722.9 274.5Z' },
    eu: { c: [561, 106], d: 'M485.4 162.4Q473.6 163.4 474.3 151.1Q475 138.7 485.4 133.9Q495.8 129.2 491.7 124.4Q487.5 119.7 495.8 114.9Q504.2 110.2 509 105.4Q513.9 100.7 518.1 99.8Q522.2 98.8 522.9 92.2Q523.6 85.5 527.1 84.5Q530.6 83.6 522.2 81.7Q513.9 79.8 513.9 74.1Q513.9 68.4 526.4 58.9Q538.9 49.4 547.2 43.7Q555.6 38 569.4 36.1Q583.3 34.2 597.2 41.8Q611.1 49.4 616.7 47.5Q622.2 45.6 644.4 43.7Q666.7 41.8 666.7 74.1Q666.7 106.4 655.6 115.9Q644.4 125.4 637.5 134.9Q630.6 144.4 622.2 141.6Q613.9 138.7 608.3 134.9Q602.8 131.1 597.2 130.1Q591.7 129.2 587.5 130.1Q583.3 131.1 580.6 135.8Q577.8 140.6 577.8 143.4Q577.8 146.3 575 148.2Q572.2 150.1 568.8 151.1Q565.3 152 564.6 157.7Q563.9 163.4 561.1 161.5Q558.3 159.6 556.9 154.8Q555.6 150.1 554.2 147.2Q552.8 144.4 548.6 152Q544.4 159.6 543.1 154.8Q541.7 150.1 537.5 147.2Q533.3 144.4 529.2 140.6Q525 136.8 516.7 138.7Q508.3 140.6 502.8 151.1Q497.2 161.5 485.4 162.4ZM488.9 106.4Q486.1 114 495.1 112.1Q504.2 110.2 502.1 104.5Q500 98.8 495.8 90.2Q491.7 81.7 487.5 84.5Q483.3 87.4 487.5 93.1Q491.7 98.8 488.9 106.4ZM472.2 102.6Q472.2 106.4 477.8 106.4Q483.3 106.4 483.3 100.7Q483.3 95 477.8 96.9Q472.2 98.8 472.2 102.6ZM436.1 57Q433.3 60.8 447.2 60.8Q461.1 60.8 461.1 57Q461.1 53.2 450 53.2Q438.9 53.2 436.1 57Z' },
    na: { c: [222, 129], d: 'M37.5 61.7Q33.3 55.1 41.7 46.5Q50 38 79.2 38Q108.3 38 130.6 39.9Q152.8 41.8 173.6 43.7Q194.4 45.6 215.3 43.7Q236.1 41.8 250 41.8Q263.9 41.8 268.1 51.3Q272.2 60.8 261.1 70.3Q250 79.8 244.4 81.7Q238.9 83.6 251.4 89.3Q263.9 95 270.8 102.6Q277.8 110.2 280.6 100.7Q283.3 91.2 284.7 79.8Q286.1 68.4 295.8 68.4Q305.6 68.4 313.9 72.2Q322.2 76 326.4 83.6Q330.6 91.2 337.5 98.8Q344.4 106.4 338.9 115.9Q333.3 125.4 325 129.2Q316.7 133 311.1 138.7Q305.6 144.4 300 148.2Q294.4 152 291.7 159.6Q288.9 167.2 281.9 176.7Q275 186.2 276.4 195.7Q277.8 205.2 273.6 199.5Q269.4 193.8 261.1 191.9Q252.8 190 245.8 191.9Q238.9 193.8 234.7 199.5Q230.6 205.2 230.6 212.8Q230.6 220.4 238.9 226.1Q247.2 231.8 252.8 228Q258.3 224.2 256.9 233.7Q255.6 243.2 262.5 245.1Q269.4 247 269.4 256.5Q269.4 266 275 267.9Q280.6 269.8 282.6 271.7Q284.7 273.6 281.2 274.5Q277.8 275.5 270.8 270.8Q263.9 266 261.1 260.3Q258.3 254.6 251.4 251.8Q244.4 248.9 238.9 246Q233.3 243.2 220.8 235.6Q208.3 228 206.9 222.3Q205.6 216.6 200 209Q194.4 201.4 188.9 193.8Q183.3 186.2 179.2 183.3Q175 180.5 169.4 175.8Q163.9 171 159.7 161.5Q155.6 152 155.6 138.7Q155.6 125.4 150 117.8Q144.4 110.2 137.5 100.7Q130.6 91.2 120.8 83.6Q111.1 76 100 76Q88.9 76 83.3 79.8Q77.8 83.6 69.4 87.4Q61.1 91.2 52.8 93.1Q44.4 95 52.8 87.4Q61.1 79.8 51.4 74.1Q41.7 68.4 37.5 61.7ZM318.1 13.3Q297.2 7.6 315.3 0Q333.3 -7.6 375 -9.5Q416.7 -11.4 430.6 -5.7Q444.4 0 444.4 15.2Q444.4 30.4 430.6 38Q416.7 45.6 400 60.8Q383.3 76 375 74.1Q366.7 72.2 358.3 60.8Q350 49.4 344.4 34.2Q338.9 19 318.1 13.3ZM281.9 224.2Q277.8 220.4 286.1 224.2Q294.4 228 290.3 228Q286.1 228 281.9 224.2Z' },
    sa: { c: [333, 353], d: 'M284.7 285Q286.1 273.6 293.1 266Q300 258.4 313.9 261.2Q327.8 264.1 341.7 274.5Q355.6 285 358.3 294.5Q361.1 304 369.4 307.8Q377.8 311.6 390.3 317.3Q402.8 323 402.8 330.6Q402.8 338.2 397.2 347.7Q391.7 357.2 388.9 372.4Q386.1 387.6 376.4 395.2Q366.7 402.8 359.7 418Q352.8 433.2 345.8 440.8Q338.9 448.4 333.3 452.2Q327.8 456 323.6 465.5Q319.4 475 315.3 488.3Q311.1 501.6 305.6 505.4Q300 509.2 295.8 501.6Q291.7 494 294.4 475Q297.2 456 300 437Q302.8 418 304.2 395.2Q305.6 372.4 297.2 364.8Q288.9 357.2 281.9 342Q275 326.8 276.4 319.2Q277.8 311.6 280.6 304Q283.3 296.4 284.7 285Z' },
    af: { c: [556, 285], d: 'M452.8 237.5Q452.8 224.2 458.3 210.9Q463.9 197.6 469.4 191.9Q475 186.2 479.2 176.7Q483.3 167.2 505.6 165.3Q527.8 163.4 529.2 171Q530.6 178.6 543.1 182.4Q555.6 186.2 572.2 186.2Q588.9 186.2 590.3 188.1Q591.7 190 594.4 201.4Q597.2 212.8 602.8 228Q608.3 243.2 613.9 250.8Q619.4 258.4 630.6 258.4Q641.7 258.4 641.7 260.3Q641.7 262.2 637.5 275.5Q633.3 288.8 623.6 300.2Q613.9 311.6 612.5 326.8Q611.1 342 604.2 361Q597.2 380 594.4 391.4Q591.7 402.8 584.7 416.1Q577.8 429.4 566.7 433.2Q555.6 437 552.8 433.2Q550 429.4 544.4 410.4Q538.9 391.4 536.1 372.4Q533.3 353.4 536.1 340.1Q538.9 326.8 531.9 317.3Q525 307.8 525 298.3Q525 288.8 519.4 285Q513.9 281.2 501.4 283.1Q488.9 285 481.9 285Q475 285 469.4 277.4Q463.9 269.8 458.3 260.3Q452.8 250.8 452.8 237.5ZM622.2 380Q622.2 364.8 630.6 362.9Q638.9 361 636.1 380Q633.3 399 627.8 397.1Q622.2 395.2 622.2 380Z' },
    oc: { c: [875, 399], d: 'M826.4 378.1Q813.9 387.6 815.3 410.4Q816.7 433.2 822.2 435.1Q827.8 437 844.4 431.3Q861.1 425.6 872.2 431.3Q883.3 437 888.9 442.7Q894.4 448.4 905.6 446.5Q916.7 444.6 920.8 431.3Q925 418 925 408.5Q925 399 915.3 387.6Q905.6 376.2 900 361Q894.4 345.8 886.1 347.7Q877.8 349.6 869.4 349.6Q861.1 349.6 855.6 353.4Q850 357.2 844.4 362.9Q838.9 368.6 826.4 378.1ZM977.8 446.5Q977.8 433.2 981.9 438.9Q986.1 444.6 990.3 446.5Q994.4 448.4 990.3 454.1Q986.1 459.8 981.9 459.8Q977.8 459.8 977.8 446.5ZM965.3 475Q963.9 478.8 969.4 475Q975 471.2 979.2 466.4Q983.3 461.7 980.6 460.8Q977.8 459.8 972.2 465.5Q966.7 471.2 965.3 475ZM865.3 313.5Q863.9 307.8 877.8 311.6Q891.7 315.4 904.2 328.7Q916.7 342 905.6 340.1Q894.4 338.2 888.9 336.3Q883.3 334.4 875 326.8Q866.7 319.2 865.3 313.5ZM905.6 464.5Q902.8 459.8 906.9 459.8Q911.1 459.8 909.7 464.5Q908.3 469.3 905.6 464.5Z' }
  };
  /* ---------- 서버 · 랭크 ---------- */
  const SV = () => C.servers, svOf = id => SV().find(s => s.id === id), RK = () => C.rank, ROMAN = ['I', 'II', 'III', 'IV'];
  const sv = id => ent(D.srv, id, () => ({ t: 0, d: 3, rp: 0, promo: null, g: 0, w: 0, l: 0, dr: 0, st: 0, best: 0, peak: 0 }));
  const rankName = s => RK().tiers[s.t] + (s.t <= 4 ? ' ' + ROMAN[s.d] : '');
  const ladder = s => (s.t <= 4 ? s.t * 400 + (3 - s.d) * 100 : s.t === 5 ? 2000 : 2100) + s.rp;
  const arenaScore = () => SV().reduce((a, x) => a + (sv(x.id).peak || 0), 0);
  const syncScore = () => { D.me.ap = arenaScore(); D.me.peak = Math.max(D.me.peak, D.me.ap); };          // 담당관 해금 기준 = 여섯 서버 최고 랭크 점수의 합
  const bestSrv = () => SV().reduce((b, x) => (ladder(sv(x.id)) > ladder(sv(b.id)) ? x : b), SV()[0]);
  const tierBadge = (s, big) => `<span class="dl-tb ${big ? 'big' : ''}" style="--tc:${RK().colors[s.t]}"><i></i><b>${s.t <= 4 ? ROMAN[s.d] : ''}</b></span>`;
  function rankApply(id, win) {
    const s = sv(id), R = RK(), top = R.tiers.length - 1; let msg = '', kind = '';
    s.g++; if (win === 0) { s.w++; s.st++; s.best = Math.max(s.best, s.st); } else if (win === 1) { s.l++; s.st = 0; } else s.dr++;
    if (s.promo) {
      const p = s.promo, need = R.promo.wins, out = R.promo.games - need + 1; p.r = p.r || [];
      if (win === -1) msg = '무승부 — 시리즈는 그대로예요';
      else {
        p.r.push(win === 0 ? 'w' : 'l'); if (win === 0) p.w++; else p.l++;
        if (p.up) {
          if (p.w >= need) { s.t++; s.d = s.t <= 4 ? 3 : 0; s.rp = R.afterPromo; s.promo = null; msg = `승급! ${rankName(s)}`; kind = 'up'; }
          else if (p.l >= out) { s.rp = R.failRp; s.promo = null; msg = '승급전 실패'; kind = 'dn'; }
          else { msg = `승급전 ${p.w}승 ${p.l}패`; kind = 'series'; }
        } else if (p.w >= need) { s.rp = R.stayRp; s.promo = null; msg = '강등전 생존!'; kind = 'up'; }
        else if (p.l >= out) { s.t--; s.d = 0; s.rp = R.afterDemote; s.promo = null; msg = `강등 — ${rankName(s)}`; kind = 'dn'; }
        else { msg = `강등전 ${p.w}승 ${p.l}패`; kind = 'series'; }
      }
    } else {
      const delta = win === 0 ? R.win + Math.min(s.st - 1, R.streakMax) * R.streakBonus : win === 1 ? -R.lose : 0;
      s.rp += delta; msg = `${delta >= 0 ? '+' : ''}${delta} RP`; kind = delta > 0 ? 'up' : delta < 0 ? 'dn' : '';
      if (s.rp >= 100 && s.t !== top) {
        if (s.t <= 4 && s.d > 0) { s.d--; s.rp -= 100; msg += ` · ${rankName(s)} 승급`; kind = 'up'; }
        else { s.rp = 100; s.promo = { up: true, w: 0, l: 0, r: [] }; msg += ' · 승급전 시작!'; kind = 'series'; }
      } else if (s.rp < 0) {
        if (s.t <= 4 && s.d < 3) { s.d++; s.rp = R.dropRp; msg += ` · ${rankName(s)} 강등`; kind = 'dn'; }
        else if (s.t > 0) { s.rp = 0; s.promo = { up: false, w: 0, l: 0, r: [] }; msg += ' · 강등전 시작!'; kind = 'series'; }
        else s.rp = 0;
      }
    }
    s.peak = Math.max(s.peak, ladder(s)); syncScore();
    return { msg, kind, to: `${rankName(s)}${s.promo ? '' : ` ${s.rp}RP`}` };
  }

  /* ---------- 선수(나 · 동료 · 상대) 와 AI 픽 ---------- */
  const NICKS = () => (CONFIG.pro && CONFIG.pro.names && (CONFIG.pro.names.globalNick || CONFIG.pro.names.nick)) || ['Nova', 'Blaze', 'Ghost', 'Orion', 'Vega', 'Rex', 'Mika', 'Zed', 'Kairo', 'Luna'];
  const rollW = m => { const ks = Object.keys(m), tot = ks.reduce((a, k) => a + m[k], 0); let r = Math.random() * tot; for (const k of ks) { r -= m[k]; if (r <= 0) return k; } return ks[0]; };
  function myPlayer() {          // 구단 관리 - 선수단 관리의 '2대2 선수' 칸. 비어 있으면 임시 선수(B)로 출전
    try {
      const G = Game.G, c = G && G.club, id = c && c.duelPro, p = id && Club.roster(G).some(x => x.id === id) ? Pros.get(G, id) : null;
      if (p) return { nick: p.nick, grade: p.god ? 'S' : p.grade, mood: { form: p.form, mental: p.mental, trouble: p.trouble, slack: p.slack, sk: Pros.skills(p), ovr: p.ovr } };
    } catch (e) { /* 구단 정보 없음 */ }
    return { nick: '임시 선수', grade: 'B', temp: true, mood: { form: 55, mental: 70, trouble: 0, slack: 0, sk: Pros.typical('B') } };
  }
  function mkAI(t, role, used, sid) {
    const R = RK(); let grade = rollW({ C: R.mix[t][0], B: R.mix[t][1], A: R.mix[t][2], S: R.mix[t][3] }), flag = '';
    if (role === 'mate') { if (Math.random() < R.troll) { flag = 'troll'; grade = 'C'; } else if (Math.random() < R.genius) { flag = 'genius'; grade = 'S'; } }
    const sk = Pros.typical(grade), rn = () => Math.floor(Math.random() * 25);
    Object.keys(sk).forEach(k => { sk[k] = Math.max(15, Math.min(99, sk[k] + Math.round((Math.random() - 0.5) * 10))); });
    const mood = flag === 'troll' ? { form: 38, mental: 40, trouble: 88, slack: 82, sk } : flag === 'genius' ? { form: 85, mental: 92, trouble: 0, slack: 0, sk } : { form: 45 + rn(), mental: 55 + rn() + 10, trouble: rn(), slack: rn(), sk };
    let nick, n = 0; do { nick = pick1(NICKS()) + (n++ > 8 ? Math.floor(Math.random() * 90 + 10) : ''); } while (used.has(nick)); used.add(nick);
    const q = (svOf(sid) || {}).quirk || {}, pm = Object.assign({}, R.pick[grade]); Object.keys(q).forEach(k => { if (pm[k] != null) pm[k] *= q[k]; });
    return { nick, grade, flag, mood, style: flag === 'troll' ? 'weird' : flag === 'genius' ? 'smart' : rollW(pm) };
  }
  let powerMap = null;
  const powerOf = id => {
    if (!powerMap) { const ids = pool(), raw = ids.map(i => { const s = FD(i).stats; return Math.sqrt(s.hp * (s.atk + s.ap + 1)); }), mu = raw.reduce((a, b) => a + b, 0) / raw.length, sd = Math.sqrt(raw.reduce((a, b) => a + (b - mu) * (b - mu), 0) / raw.length) || 1; powerMap = {}; ids.forEach((i, k) => { powerMap[i] = (raw[k] - mu) / sd; }); }
    return powerMap[id] || 0;
  };
  function aiPick(p, avail, mates, foes) {          // rand 아무거나 · smart 조합/상성/기록을 보고 · weird 엉뚱한 픽(약한 것·역할 겹침)
    if (p.style === 'rand') return pick1(avail);
    const noise = p.flag === 'genius' ? 0 : RK().noise[p.grade]; let best = null, bs = -1e9;
    avail.forEach(id => {
      const f = FD(id), same = mates.filter(m => FD(m).role === f.role).length; let s = powerOf(id) * 0.6;
      if (p.style === 'weird') s = -s + same * 1.2 + Math.random() * 1.6;
      else {
        if (mates.length) s += same ? -0.9 : 0.5;
        if (mates.some(m => FD(m).ai && FD(m).ai.backline) && f.ai && f.ai.front) s += 0.35;
        const ms = matchScore(id, foes), wr = fRate(id); if (ms != null) s += (ms - 0.5) * 2; if (wr != null) s += (wr - 0.5) * 1.2;
        s += (Math.random() - 0.5) * noise * 2;
      }
      if (s > bs) { bs = s; best = id; }
    });
    return best || pick1(avail);
  }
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
  let ULm = null;
  const UL = () => { const a = C.officer.unlocks || []; if (!ULm || ULm.src !== a) ULm = { src: a, v: a.map((u, i) => (C.officer.pics && C.officer.pics[i] != null ? Object.assign({}, u, { ap: C.officer.pics[i] }) : u)) }; return ULm.v; };
  const unlockedUL = () => UL().filter(u => D.me.peak >= u.ap);
  const hasNew = () => unlockedUL().length > Math.max(1, D.ou.seen || 0);          // 1단계(AP 0)는 처음부터 열려 있으니 NEW 로 치지 않음
  /* ---------- 담당관 상점: 구단 자금으로 사는 사진·GIF (img/officer/shop1.png · shop1.gif …) ---------- */
  const SH = () => C.officer.shop || { items: [] };
  const SK = () => (D.ou.sk = D.ou.sk || { own: {}, cur: 0 });          // own: 산 번호 · cur: 지금 착용 중인 번호(0 = 랭크 사진)
  const skinItems = () => SH().items || [];
  const skinPath = (n, gif) => `${SH().file}${n}.${gif ? (SH().gifExt || 'gif') : (SH().ext || 'png')}`;
  const skinOwn = n => !!SK().own[n];
  const skinCur = () => { const n = SK().cur; return n && skinItems()[n - 1] && skinOwn(n) ? n : 0; };
  const clubOf = () => { try { return Game.G && Game.G.club; } catch (e) { return null; } };
  const moneyTxt = n => { try { return Pros.money(n); } catch (e) { return `${Number(n).toLocaleString('ko-KR')} 크레딧`; } };
  function leagueSave() { try { const f = typeof SH().save === 'function' ? SH().save : ['save', 'saveGame', 'persist', 'autosave'].map(k => Game[k]).find(x => typeof x === 'function'); if (f) f.call(Game); } catch (e) { /* 저장 함수를 못 찾으면 다음 자동 저장 때 반영 */ } }
  /* 홈 상점에 '2대2 담당관' 카테고리 등록 — 결제(구단 자금 차감·저장)는 상점이 공통으로 하고, 결제 후 buy 로 소유 처리 */
  (window.ShopCats = window.ShopCats || []).push({
    id: 'duelOfficer', icon: '🎖', name: '2대2 담당관', sub: '담당관 사진 · GIF — 산 사진은 착용하면 2대2 화면 어디서나 바뀌고, 사진을 누르면 GIF 가 재생돼요',
    items: () => skinItems().map((it, i) => ({ id: i + 1, name: it.name || `사진 ${i + 1}`, desc: it.desc || '', price: it.price, img: skinPath(i + 1), tag: it.gif === false ? '' : 'GIF', owned: skinOwn(i + 1), on: skinCur() === i + 1 })),
    buy: n => { SK().own[n] = 1; SK().cur = n; save(); snd('unlock'); const say = SH().say || {}; if (say.buy) S.say = onm(pick1(say.buy)); },
    wear: n => { if (!skinOwn(n)) return; SK().cur = n; save(); const say = SH().say || {}; if (say.wear) S.say = onm(pick1(say.wear)); },
    poor: () => { const say = SH().say || {}; if (say.poor) S.say = onm(pick1(say.poor)); }
  });
  /* 담당관 사진: 최고 AP 기준 해금 · 해금된 것 중 내가 고른 사진(D.ou.pic)을 보여주고, 고른 게 없으면 가장 최근에 해금된 사진 */
  const PICS = () => C.officer.pics || [];
  const picPath = i => C.officer.pic.replace(/(\.\w+)$/, (i + 1) + '$1');
  const picOn = i => D.me.peak >= PICS()[i];
  const picLatest = () => PICS().reduce((r, a, i) => (picOn(i) ? i : r), 0);
  const picCur = () => { const i = D.ou.pic; return Number.isInteger(i) && PICS()[i] != null && picOn(i) ? i : picLatest(); };
  const officerPic = () => (skinCur() ? skinPath(skinCur()) : PICS().length ? picPath(picCur()) : C.officer.pic);
  /* 대사 단계 = 지금 보이는 사진 번호(사진 N번 ↔ unlocks N번째). 사진이 없으면 가장 높이 해금된 단계 */
  const stageUL = () => { const u = unlockedUL(); if (!u.length) return null; const i = PICS().length ? (skinCur() ? picLatest() : picCur()) : u.length - 1; return u[Math.min(i, u.length - 1)]; };          // 상점 사진을 입어도 대사 단계는 랭크 기준 그대로
  function officerLine(kind, n) {
    const L = C.officer.lines, st = stageUL(), SL = (st && st.lines) || {};
    const a = SL[kind] || L[kind] || SL.greet || L.greet;
    return onm(pick1(a).replace('{n}', n || '').replace(/\{(tod|dow)\}/g, (m, k) => SLOT_NOW[k]()));
  }
  function greetKind() { const m = D.me; if (!m.g) return 'first'; if (m.streak >= 3) return 'streak'; if (m.g >= 3 && !m.streak && m.l >= 2) return 'slump'; return 'greet'; }
  let chatT = 0;
  function armChat() {
    clearTimeout(chatT); const r = C.officer.chatterMs || [28000, 52000];
    chatT = setTimeout(() => { if (!$('#dlSay')) return; if (!document.hidden) sayTo(officerLine('idle', D.me.streak)); armChat(); }, r[0] + Math.random() * (r[1] - r[0]));
  }
  /* ---------- 담당관 이름 · 문자 대화 · 프로필 (2대2 담당관 항목) ---------- */
  const officerName = () => (D.ou && D.ou.name) || C.officer.name;
  const onm = s => String(s == null ? '' : s).replace(/이서린/g, officerName()).replace(/\{name\}/g, officerName());          // 대사 속 기본 이름 → 내가 정한 이름
  const stageNo = () => { const st = stageUL(); return st ? Math.max(0, UL().indexOf(st)) : 0; };          // 지금 단계 = 지금 보이는 사진 번호
  const chatLog = () => (D.ou.chat = D.ou.chat || []);
  const hhmm = ts => { const d = new Date(ts), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function pushChat(w, t) { const a = chatLog(), m = { w, t, ts: Date.now() }; a.push(m); const mx = Math.max(10, C.officer.chatMax || 40); if (a.length > mx) a.splice(0, a.length - mx); return m; }
  const bubbleHTML = m => `<div class="dl-sms-m ${m.w === 'me' ? 'me' : 'her'}"><p>${esc(m.t)}</p><time>${hhmm(m.ts)}</time></div>`;
  /* 새로 열린 단계의 첫 문자를 한 번만 보냄(처음 열 때는 지금 단계의 문자). 조건·단계 이름은 문자에 드러나지 않음 */
  function chatSync() {
    const hi = unlockedUL().length - 1, log = chatLog(); if (hi < 0) return false;
    if (!log.length || (D.ou.cs == null ? -1 : D.ou.cs) < hi) { pushChat('her', onm(UL()[hi].note)); D.ou.cs = hi; D.ou.unread = true; save(); return true; }
    return false;
  }
  /* 문자 답장 = ① 보낸 말에서 키워드 종류를 전부 찾음(chat.cats, 공백 없이 붙여 써도 인식) → ② 조합(chat.combo)이 맞으면 그 조합 → ③ 아니면 먼저 맞은 종류 → ④ 없으면 chat.def
     후보 = chat.r[종류] + chat.more[종류] 의 지금 단계 칸 · 칸이 모자라면 마지막 칸을 이후 단계에서도 씀 · 최근에 보낸 문장은 피해서 고름
     · 보낸 말에서 찾은 단어(음식·장소·때·사람 … chat.slots)가 문장 속 {food} {place} 자리에 들어가고, 그 단어가 없으면 그 문장은 후보에서 빠짐 (있으면 그런 문장을 더 자주 고름)
     · 한 번에 두 가지를 말했으면(조합이 아닌 경우) 말한 순서대로 문자를 두 번 나눠 보냄 · 가끔 chat.tail 의 꼬리 문자가 따로 날아옴 */
  const SLOT_NOW = {
    tod: () => { const h = new Date().getHours(); return h < 5 ? '새벽' : h < 11 ? '아침' : h < 14 ? '점심' : h < 18 ? '오후' : h < 22 ? '저녁' : '밤'; },
    dow: () => ['일', '월', '화', '수', '목', '금', '토'][new Date().getDay()] + '요일'
  };
  const CHAT_ONE = new Set(['ask', 'laugh', 'wow', 'ack', 'deny']);          // 이 종류는 다른 말과 같이 왔을 때 따로 답하지 않음
  const lastCh = w => String(w).charCodeAt(String(w).length - 1);
  const hasJong = w => { const c = lastCh(w); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  const josa = (w, spec) => { const [a, b] = spec.split('/'); if (a === '으로') return hasJong(w) && (lastCh(w) - 0xAC00) % 28 !== 8 ? a : b; return hasJong(w) ? a : b; };       // {food:이/가} · {place:으로/로}
  function chatHits(text) {
    const K = C.officer.chat || {}, t = String(text), ns = t.replace(/\s+/g, ''), hits = [], span = {};
    for (const [k, re] of K.cats || []) { let m = re.exec(t); if (!m) m = re.exec(ns); if (m) { hits.push(k); span[k] = [m.index, m.index + m[0].length]; } }
    hits.span = span; return hits;
  }
  /* 앞 대화 기억(D.ou.cx): 방금 하던 주제 · 마지막 말 · 최근 말한 음식/장소/사람/반려동물을 K.memHours(36시간) 동안 기억했다가 {mfood} {mplace} {mwho} {mpet} 로 꺼냄 (방금 말한 건 3분이 지나야 꺼냄) */
  const MEMK = ['food', 'place', 'who', 'pet'];
  const cxOf = () => (D.ou.cx = D.ou.cx || { topic: '', at: 0, asked: '', last: '', mem: {} });
  const band3 = st => (st < 2 ? 0 : st < 5 ? 1 : 2);          // 1~2단계 동료 · 3~5단계 친구~고백 · 6~10단계 연인~부부
  const normMsg = t => String(t).replace(/[\s.!?~,ㅋㅎㅠㅜ]+/g, '').toLowerCase();
  function chatSlots(K, text, cx) {
    const t = String(text), ns = t.replace(/\s+/g, ''), o = {}, S = K.slots || {}, now = Date.now(), mh = (K.memHours || 36) * 3600000;
    for (const k in S) { const m = S[k].exec(t) || S[k].exec(ns); if (m) o[k] = m[0]; }
    for (const k in SLOT_NOW) o[k] = SLOT_NOW[k]();
    o._t = t;          // 원문 (문장 게이트용 · 문장 속 {} 에는 쓰이지 않음)
    const msg = t.trim().replace(/[?!.~ㅋㅎㅠㅜ…\s]+$/g, '');
    if (msg.length >= 2 && msg.length <= 18 && /[가-힣]/.test(msg) && !/https?:|www\./.test(msg)) o.msg = msg;          // 아무 종류에도 안 맞는 말은 이걸 따라 말함
    MEMK.forEach(k => { const m = cx && cx.mem && cx.mem[k]; if (m && now - m.at > 180000 && now - m.at < mh) o['m' + k] = m.v; });
    return o;
  }
  function fillSlots(line, slots, SK) {
    let ok = true, hit = false;
    const t = String(line).replace(/\{(\w+)(?::([^}]*))?\}/g, (m, k, sp) => {
      if (!SK.has(k)) return m;
      if (!(k in slots)) { ok = false; return m; }
      if (k !== 'tod' && k !== 'dow') hit = true;
      return slots[k] + (sp ? josa(slots[k], sp) : '');
    });
    return ok ? { t, s: hit } : null;
  }
  function chatLines(K, key, st) {
    const cell = src => { const row = src && src[key]; if (!row || !row.length) return []; const v = row[Math.min(st, row.length - 1)]; return v == null ? [] : [].concat(v); };
    return cell(K.r).concat(cell(K.more));
  }
  /* chat.gate[종류] = [[문장 정규식, 보낸 말 정규식], …] — 보낸 말이 후자에 맞으면 전자에 맞는 문장만, 아니면 전자에 맞는 문장은 뺌 (예: '출근' 이야기 문장은 출근했다고 할 때만) */
  function chatFilled(K, key, st, slots, SK) {
    let L = chatLines(K, key, st); const g = (K.gate || {})[key];
    if (g && slots._t != null) g.forEach(([lr, tr]) => { const f = tr.test(slots._t) ? L.filter(l => lr.test(l)) : L.filter(l => !lr.test(l)); if (f.length) L = f; });
    return L.map(l => fillSlots(l, slots, SK)).filter(Boolean);
  }
  function chatPick(K, hits, st, slots, SK) {
    const order = []; for (const [combo, key] of K.combo || []) if (combo.every(k => hits.includes(k))) order.push([key, true]);
    for (const k of hits) order.push([k, false]);
    for (const [key, combo] of order) { const pool = chatFilled(K, key, st, slots, SK); if (pool.length) return { key, combo, pool }; }
    return null;
  }
  function chatChoose(pool, used, want, pref) {          // want: -1 짧은 말 쪽 · 1 긴 말 쪽 (내가 짧게 보내면 짧게, 길게 보내면 길게)
    const sp = pool.filter(x => x.s), src = sp.length && Math.random() < (pref == null ? 0.6 : pref) ? sp : pool;
    let all = src.map(x => onm(x.t));
    if (want && all.length >= 4) { const o = all.slice().sort((a, b) => a.length - b.length), h = Math.ceil(o.length / 2); all = want < 0 ? o.slice(0, h) : o.slice(o.length - h); }
    const fresh = all.filter(x => !used.some(u => u.indexOf(x) === 0));
    return pick1(fresh.length ? fresh : all);
  }
  const SYMP = new Set(['tired', 'lose', 'miss', 'sick', 'lonely', 'worry', 'cry', 'blame', 'sorry']);          // ㅠㅠ 를 따라 써도 되는 종류
  function splitBubble(t) {          // 긴 문자는 가끔 두 번에 나눠 보냄 (문장 끝에서 자름)
    if (t.length < 30 || Math.random() > 0.55) return [t];
    const cuts = [], re = /[.!?~](?=\s)/g; let m; while ((m = re.exec(t))) cuts.push(m.index + 1);
    if (!cuts.length) return [t];
    const mid = t.length / 2, c = cuts.reduce((x, y) => (Math.abs(y - mid) < Math.abs(x - mid) ? y : x)), a = t.slice(0, c).trim(), b = t.slice(c).trim();
    return a.length > 6 && b.length > 6 ? [a, b] : [t];
  }
  function styleText(t, text, st, key) {          // 내 말투 따라가기: ㅋㅋ · ㅠㅠ · 연인 단계에선 마침표 대신 ~
    let r = t;
    if (/[ㅋㅎ]{2,}/.test(text) && st >= 1 && !/[ㅋㅎ]/.test(r) && Math.random() < 0.5) r += st >= 5 ? ' ㅋㅋ' : ' ㅎㅎ';
    if (/[ㅠㅜ]{2,}/.test(text) && st >= 2 && SYMP.has(key) && !/[ㅠㅜ]/.test(r) && Math.random() < 0.5) r += ' ㅠㅠ';
    if (st >= 5 && /[가-힣]\.$/.test(r) && Math.random() < 0.35) r = r.replace(/\.$/, '~');
    return r;
  }
  function chatReply(text) {
    const K = C.officer.chat || {}, st = stageNo(), bd = band3(st), cx = cxOf(), now = Date.now(), hits = chatHits(text), sp = hits.span || {};
    const slots = chatSlots(K, text, cx), SK = new Set(Object.keys(K.slots || {}).concat(Object.keys(SLOT_NOW), ['msg'], MEMK.map(k => 'm' + k)));
    const used = chatLog().filter(m => m.w === 'her').slice(-14).map(m => m.t), len = String(text).trim().length, want = len <= 4 ? -1 : len >= 28 ? 1 : 0, norm = normMsg(text);
    const gap = cx.at ? (now - cx.at) / 60000 : 0, lv = gap < 20 ? 0 : gap < 180 ? 1 : gap < 720 ? 2 : gap < 2880 ? 3 : 4;          // 연락이 끊겼던 시간
    const raw = a => (a || []).map(l => ({ t: l, s: false })), one = pool => chatChoose(pool, used, want);
    let first = null, key = 'def', main, flow = 'normal';
    if (norm.length > 1 && cx.last === norm && now - cx.at < 180000 && (K.repeat || [])[bd]) { main = chatChoose(raw(K.repeat[bd]), used, 0); key = 'repeat'; flow = 'repeat'; }          // 같은 말을 또 보냄
    else {
      first = chatPick(K, hits, st, slots, SK);
      const ct = first && (first.key === 'ack' || first.key === 'wow') && cx.topic && now - cx.at < 180000 && K.cont && K.cont[cx.topic] && K.cont[cx.topic][bd];          // 맞장구 → 하던 주제 이어가기
      if (ct && Math.random() < 0.85) { main = chatChoose(raw(ct), used, want); key = cx.topic; flow = 'cont'; }
      else if (first) { main = one(first.pool); key = first.key; }
      else { const d = [].concat((K.def && (K.def[st] || K.def[K.def.length - 1])) || ['네.']).map(l => fillSlots(l, slots, SK)).filter(Boolean); main = chatChoose(d.length ? d : [{ t: '네.', s: false }], used, want, 0.85); }
    }
    let out = [{ t: main, at: first && sp[first.key] ? sp[first.key][0] : 0 }];
    if (flow === 'normal' && first && !first.combo) {          // 한 번에 두 가지를 말했으면 둘 다 답함 (같은 말에서 나온 종류는 한 번만 · 인사는 앞에 썼을 때만)
      const ps = sp[first.key];
      for (const k of hits) {
        if (k === first.key || CHAT_ONE.has(k) || ((K.noPair || {})[k] || []).includes(first.key)) continue;
        const ks = sp[k]; if (ps && ks && ks[0] < ps[1] && ps[0] < ks[1]) continue;
        if (k === 'greet' && !(ps && ks && ks[0] < ps[0])) continue;
        const pool = chatFilled(K, k, st, slots, SK); if (!pool.length) continue;
        out.push({ t: chatChoose(pool, used.concat([main]), want), at: ks ? ks[0] : 99 }); break;
      }
      out.sort((a, b) => a.at - b.at);
    }
    const useBack = !!(lv && flow !== 'repeat' && !(first && first.key === 'bye') && K.back && K.back[lv] && K.back[lv][bd] && Math.random() < 0.75);          // 한참 만에 왔으면 먼저 한마디 (이때는 되묻기·꼬리 문자 없이 간단히)
    out[out.length - 1].t = styleText(out[out.length - 1].t, text, st, key);
    let asked = '';
    const ab = K.askback && first && K.askback[first.key] && K.askback[first.key][bd];          // 답한 뒤 가끔 되물음
    if (!useBack && flow === 'normal' && out.length === 1 && first && !first.combo && !CHAT_ONE.has(first.key) && ab && cx.asked !== first.key && !/[?？]\s*$/.test(out[0].t) && Math.random() < ((K.askP || [])[st] || 0)) { out.push({ t: chatChoose(raw(ab), used, 0) }); asked = first.key; }
    let lines = out.map(o => o.t);
    if (lines.length === 1 && !useBack) lines = splitBubble(lines[0]);          // 긴 답은 가끔 두 번에 나눠서
    const tails = (K.tail || [])[st] || [], tp = (K.tailP || [])[st] || 0;
    if (flow === 'normal' && !useBack && !asked && lines.length === 1 && tails.length && Math.random() < tp && (K.tailOk || []).includes(first ? first.key : 'def') && !/[?？]\s*$/.test(lines[0])) {
      const all = tails.map(onm), fresh = all.filter(x => !used.some(u => u.indexOf(x) === 0)); lines.push(pick1(fresh.length ? fresh : all));
    }
    const emo = (K.emo || [])[st] || ''; if (emo && !SYMP.has(key) && Math.random() < 0.5) lines[lines.length - 1] += emo;          // 속상한 얘기엔 이모지를 안 붙임
    if (useBack) lines.unshift(chatChoose(raw(K.back[lv][bd]), used, 0));
    cx.at = now; cx.last = norm; cx.asked = asked;
    if (first && !CHAT_ONE.has(first.key)) cx.topic = first.key;
    MEMK.forEach(k => { if (slots[k]) (cx.mem = cx.mem || {})[k] = { v: slots[k], at: now }; });          // 말한 단어 기억
    return lines;
  }
  let chatBusy = false;
  function chatAppend(m) { const el = $('#dlChatLog'); if (!el) return; el.insertAdjacentHTML('beforeend', bubbleHTML(m)); const ms = el.querySelectorAll('.dl-sms-m:not(.typing)'), over = ms.length - Math.max(10, C.officer.chatMax || 40); for (let i = 0; i < over; i++) ms[i].remove(); el.scrollTop = el.scrollHeight; }
  function chatSend(text) {
    text = String(text || '').trim().slice(0, 80); if (!text || chatBusy) return;
    chatAppend(pushChat('me', text)); chatBusy = true; save();
    const lines = chatReply(text);
    const typing = () => { const el = $('#dlChatLog'); if (!el) return null; el.insertAdjacentHTML('beforeend', '<div class="dl-sms-m her typing"><p><i></i><i></i><i></i></p></div>'); const tp = el.lastElementChild; el.scrollTop = el.scrollHeight; return tp; };
    const next = i => {                                                       // 답장이 여러 개면 하나씩 입력 중 표시를 거쳐 따로 도착
      const tp = typing();
      setTimeout(() => {
        if (tp && tp.isConnected) tp.remove();
        const her = pushChat('her', lines[i]);
        if ($('#dlChatLog')) chatAppend(her); else D.ou.unread = true;          // 화면을 떠났으면 새 메시지 표시만 남김
        save();
        if (i + 1 < lines.length) next(i + 1); else chatBusy = false;
      }, 650 + Math.min(1400, (i ? lines[i].length : text.length) * 45) + Math.random() * 400);
    };
    next(0);
  }
  function settingsHTML() {
    return `<section class="dl-os glass"><header><h3>⚙ 내 담당관 설정</h3><small>이름을 바꾸면 대사와 문자에 그대로 반영돼요</small></header>
      <div class="dl-os-row"><label for="dlNameIn">담당관 이름</label><input id="dlNameIn" type="text" maxlength="8" value="${esc(officerName())}" placeholder="${esc(C.officer.name)}" autocomplete="off"><button type="button" class="btn primary" data-duel="rename">저장</button><button type="button" class="btn ghost" data-duel="renameReset">기본 이름</button></div></section>`;
  }
  function profileHTML() {
    const P = C.officer.profile || {}, it = P.items || [];
    return `<section class="dl-pf glass"><header><h3>🪪 담당관 프로필</h3></header><dl>${it.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(onm(v))}</dd></div>`).join('')}</dl>${P.bio ? `<p class="dl-pf-bio">“${esc(onm(P.bio))}”</p>` : ''}</section>`;
  }
  function picsPanelHTML() {          // 사진 목록: 열린 사진만 눌러서 바꿈(해금 조건은 표시하지 않음)
    return `<section class="dl-pp glass"><header><h3>🖼 담당관 사진</h3><small>열린 사진을 눌러 바꿔 보세요</small></header>${picsHTML()}</section>`;
  }
  const shopLinkHTML = () => (skinItems().length ? `<section class="dl-shop-link glass"><span><b>🛍 기타 상점</b><small>담당관 사진·GIF는 홈의 기타 상점에서 구단 자금으로 살 수 있어요</small></span><button type="button" class="btn small primary" data-shop="open" data-cat="duelOfficer">상점 열기</button></section>` : '');
  function smsHTML() {
    const K = C.officer.chat || {}, pic = officerPic(), d = new Date();
    return `<section class="dl-sms-wrap"><div class="dl-sms">
      <div class="dl-sms-bar"><b>${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</b><span>5G ▂▄▆ ▭</span></div>
      <header class="dl-sms-head"><i class="dl-sms-av"><img src="${esc(pic)}" alt="" onerror="this.remove()"></i><div><b>${esc(officerName())}</b><small>● 온라인</small></div></header>
      <div class="dl-sms-log" id="dlChatLog">${chatLog().slice(-Math.max(10, C.officer.chatMax || 40)).map(bubbleHTML).join('')}</div>
      <div class="dl-sms-quick">${(K.quick || []).map(q => `<button type="button" data-duel="cq" data-t="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="dl-sms-in"><input id="dlChatIn" type="text" maxlength="80" placeholder="메시지를 입력하세요" autocomplete="off"><button type="button" class="dl-sms-send" data-duel="csend" aria-label="전송">➤</button></div>
    </div></section>`;
  }
  /* 구단 관리용: 사진별 해금 조건(AP)을 보여주는 읽기 전용 목록 */
  function picsBookHTML() {
    const pa = PICS(); if (!pa.length) return '';
    return `<section class="dl-ob-pics glass"><header><h3>🖼 사진 해금</h3><small>최고 AP 기준 · 한 번 해금하면 유지돼요</small></header><div class="dh-pics ro">${pa.map((a, i) => { const on = picOn(i); return `<span class="dh-pic ${on ? 'ok' : 'lock'}">${on ? `<img src="${esc(picPath(i))}" alt="" onerror="this.remove()">` : '<span>🔒</span>'}<small>${i + 1}번 · ${a}점</small></span>`; }).join('')}</div></section>`;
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
  const gifBadge = () => { const g = gifNow(); if (!g || gifBad[g.key]) return ''; return '<button type="button" class="dh-gifb on" data-duel="gifInfo">🎞 GIF</button>'; };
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
    return `<div class="dl-unlock gif glass"><i>🎞</i><div><small>특전 도착</small><b>담당관의 특별한 사진 효과가 열렸어요</b><p>담당관 항목에서 사진을 눌러 확인해 보세요.</p></div><button class="btn" data-duel="toOfficer">담당관 보기</button></div>`;
  }

  /* ---------- 특전 GIF: 사진을 누르면 같은 번호의 gif 가 잠깐 재생되고 png 로 복귀 ---------- */
  const gifPath = i => picPath(i).replace(/\.\w+$/, '.gif');
  const gifBlob = {}, gifBad = {};          // 번호별 gif 데이터(메모리 보관) · 파일 없는 번호 표시
  let gifT = 0, gifUrl = '', gifBusy = false;
  /* 지금 보이는 사진의 gif: 상점 사진이면 산 번호의 gif, 아니면 미션을 깬 단계의 gif */
  const gifNow = () => { const k = skinCur(); if (k) { const it = skinItems()[k - 1]; return it && it.gif !== false ? { key: 's' + k, url: skinPath(k, true) } : null; } const i = picCur(); return C.officer.gif && gifOn(i) ? { key: 'p' + i, url: gifPath(i) } : null; };
  const gifOk = () => { const g = gifNow(); return !!g && !gifBad[g.key]; };
  /* 한 번 받아 둔 gif 를 매번 새 주소로 만들어 항상 첫 프레임부터 재생 (다시 내려받지 않음). file:// 처럼 fetch 가 막히면 주소만 바꿔 대체 */
  async function gifSrc(g) {
    const url = g.url;
    try {
      if (!gifBlob[g.key]) { const r = await fetch(url); if (!r.ok) { gifBad[g.key] = 1; return null; } gifBlob[g.key] = await r.blob(); }
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      return (gifUrl = URL.createObjectURL(gifBlob[g.key]));
    } catch (e) { return url + '?r=' + Date.now(); }
  }
  function preGif() {          // 지금 사진의 gif 를 미리 받아 둠(첫 터치 지연 방지)
    const g = gifNow(); if (!g || !gifOk() || gifBlob[g.key]) return;
    fetch(g.url).then(r => (r.ok ? r.blob() : (gifBad[g.key] = 1, null))).then(b => { if (b) gifBlob[g.key] = b; }).catch(() => { /* 미리받기 실패는 무시 */ });
  }
  async function playGif(tgt) {
    const g = gifNow(); if (!g || !gifOk() || gifBusy) return;
    const img = tgt || $('.dh-fig img'); if (!img) return;
    gifBusy = true;
    const png = img.getAttribute('src'), fig = img.parentNode, src = await gifSrc(g);
    if (!src) { gifBusy = false; return; }
    const back = () => { clearTimeout(gifT); gifBusy = false; img.onload = img.onerror = null; fig.classList.remove('gif'); if (img.isConnected) img.src = png; };
    img.onerror = () => { gifBad[g.key] = 1; back(); };
    img.onload = () => { clearTimeout(gifT); fig.classList.add('gif'); gifT = setTimeout(back, (C.officer.gif && C.officer.gif.ms) || 3500); };
    img.src = src;
  }
  const OZ = () => (C.officer.zones || {})[skinCur() ? 's' + skinCur() : picCur() + 1] || C.officer.zone || {};
  const hitsHTML = () => Object.entries(OZ()).map(([k, r]) => `<button type="button" class="dh-hit" data-duel="hit" data-z="${esc(k)}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%" aria-label="${esc(k)}"></button>`).join('');
  function sayTo(text) {
    S.say = text; const el = $('#dlSay'); if (!el) return;
    clearInterval(typeT); el.textContent = ''; let i = 0;
    typeT = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typeT); }, 22);
  }
  /* ---------- 화면: 허브 · 배너 · 항목 ---------- */
  const MODES = [
    { k: 'play', id: 'versus', en: 'VERSUS', ico: '⚔', name: '랭크 대전', desc: '대륙 서버를 골라 랭크전에 도전 — 내가 먼저 고르고 AI가 나머지를 고르는 2:2', c: '#5ee7ff' },
    { k: 'rift', id: 'rift', en: 'RIFT INVASION', ico: '🕳', name: '균열침공', desc: `지하 ${C.rift.floors}층까지, 공개된 적 조합을 공략하는 도전`, c: '#ff6ec7' },
    { k: 'data', id: 'data', en: 'DATA CENTER', ico: '📊', name: '데이터', desc: '조합 · 파이터 · 상성 · 증강 기록을 한눈에', c: '#a78bfa' },
    { k: 'officer', id: 'officer', en: 'OFFICER', ico: '🎖', name: '담당관', desc: '담당관과 문자로 대화하고 프로필을 확인해요', c: '#fbbf24' }
  ];
  const bgImg = k => `<div class="dh-bg"><img src="img/duel/${k}_bg.png" alt="" onerror="this.remove()"></div>`;
  const chip = (k, v) => `<li><small>${k}</small><b>${v}</b></li>`;
  function modeMeta(k) {
    const m = D.me, R = D.rift;
    if (k === 'play') return m.g ? `${rankName(sv(bestSrv().id))} · ${m.w}승 ${m.l}패` : '첫 출전을 기다리는 중';
    if (k === 'rift') return R.cur ? `진행 중 · 지하 ${R.cur.floor}층 · 목숨 ${R.cur.lives}` : R.best ? `최고 지하 ${R.best}층` : '아직 도전 전';
    if (k === 'officer') return '문자 · 프로필 · 설정';
    return D.meta ? `${D.meta}판 기록` : '기록 없음';
  }
  function hubHTML() {
    const m = D.me, bx = bestSrv(), bs = sv(bx.id), prog = bs.t === 6 ? 100 : Math.min(100, bs.rp);
    return `<header class="dh-hero">${bgImg('hub')}
      <div class="dh-hero-body">
        <span class="dh-eyebrow">2 VS 2 · ARENA</span><h1>2대2 투기장</h1>
        <div class="dh-rank"><div><b>${esc(rankName(bs))}</b><span>${esc(bx.name)} 서버 · ${bs.t === 6 ? `${bs.rp} RP` : `${bs.rp} / 100 RP`}</span></div><i class="dh-meter"><u style="width:${prog}%"></u></i></div>
        <ul class="dh-stats">${chip('전적', `${m.w}승 ${m.l}패${m.d ? ` ${m.d}무` : ''}`)}${chip('승률', m.g ? pct(m.w, m.g) + '%' : '-')}${chip('연승', `${m.streak}<em>최고 ${m.best}</em>`)}</ul>
      </div></header>
      <div class="dh-data">${analystHTML()}<div class="dh-datamain"><nav class="dh-modes">${MODES.map((x, i) => `<button class="dh-mode" data-duel="tab" data-k="${x.k}" style="--c:${x.c};--i:${i}">${bgImg(x.id)}<span class="dh-ico">${x.ico}</span><span class="dh-mt"><b>${x.name}</b><small>${x.desc}</small></span><span class="dh-meta">${modeMeta(x.k)}</span>${x.k === 'officer' && D.ou.unread ? '<b class="dh-new">NEW</b>' : ''}<s>→</s></button>`).join('')}</nav></div></div>`;
  }
  function bannerHTML(k, chips) {
    const x = MODES.find(v => v.k === k), O = C.officer;
    const ofr = false ? `<aside class="dh-officer"><img src="${esc(O.pic)}" alt="${esc(O.name)}" onerror="this.remove()"><button class="dh-say" data-duel="poke"><b>${esc(O.name)} <small>${esc(O.title)}</small></b><span id="dlSay">${esc(S.say)}</span></button></aside>` : '';
    return `<header class="dh-banner ${ofr ? 'has-ofr' : ''}" style="--c:${x.c}">${bgImg(x.id)}${ofr}<div class="dh-banner-body"><button class="dh-back" data-duel="home">‹ 투기장</button>
      <span class="dh-eyebrow">${x.en}</span><h2>${x.ico} ${x.name}</h2><p>${x.desc}</p><ul class="dh-stats">${chips}</ul></div></header>`;
  }
  function picsHTML() {
    const cur = skinCur() ? -1 : picCur();          // 상점 사진을 입고 있으면 랭크 사진은 선택 표시 없음
    return `<div class="dh-pics">${PICS().map((a, i) => { const on = picOn(i); return `<button class="dh-pic ${on ? '' : 'lock'} ${i === cur ? 'on' : ''}" ${on ? `data-duel="pic" data-i="${i}"` : 'disabled'} ${on ? `title="사진 ${i + 1}"` : 'aria-label="잠김"'}>${on ? `<img src="${esc(picPath(i))}" alt="" onerror="this.remove()">` : '<span>🔒</span>'}${on ? `<small>${i + 1}</small>` : ''}</button>`; }).join('')}${skinItems().map((it, i) => i + 1).filter(skinOwn).map(n => `<button class="dh-pic ${skinCur() === n ? 'on' : ''}" data-duel="wear" data-n="${n}" title="${esc(skinItems()[n - 1].name || '')}"><img src="${esc(skinPath(n))}" alt="" onerror="this.remove()"><small>🛍${n}</small></button>`).join('')}</div>`;          // 상점에서 산 사진
  }
  function analystHTML(extra, big) {
    const O = C.officer, pic = officerPic();
    return `<aside class="dh-analyst ${big ? 'big' : ''}"><figure class="dh-fig ${O.debug ? 'debug' : ''}" data-duel="hit" data-z="body"><img src="${esc(pic)}" alt="${esc(O.name)}" onerror="this.parentNode.classList.add('empty');this.remove()"><span class="dh-ph"><b>PHOTO</b><small>${esc(pic)}</small></span>${hitsHTML()}${gifBadge()}<i class="dl-corner c1"></i><i class="dl-corner c2"></i><i class="dl-corner c3"></i><i class="dl-corner c4"></i></figure>
      <button class="dh-say" data-duel="poke"><b>${esc(officerName())} <small>${esc(O.title)}</small></b><span id="dlSay">${esc(S.say)}</span></button>${extra || ''}</aside>`;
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

  /* ---------- 화면: 서버 선택 지도 · 서버 · 랭크 · 매칭 ---------- */
  function mapHTML() {
    const grat = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map(l => `M${Math.round((l + 180) * 1000 / 360)} 0V520`).concat([60, 30, 0, -30].map(l => `M0 ${Math.round((80 - l) * 3.8)}H1000`)).join('');
    const land = SV().map(s => `<g class="dl-cont ${S.srv === s.id ? 'on' : ''}" data-duel="srv" data-s="${s.id}" style="--c:${s.c}" tabindex="0" role="button" aria-label="${esc(s.name)} 서버"><path class="dl-land" d="${MAP[s.id].d}"/><path d="${MAP[s.id].d}" fill="url(#dlDots)" pointer-events="none"/></g>`).join('');
    const marks = SV().map(s => { const m = sv(s.id), [x, y] = MAP[s.id].c; return `<g class="dl-mk" transform="translate(${x} ${y})" style="--c:${s.c};--tc:${RK().colors[m.t]}"><circle class="pulse" r="7"/><circle class="dot" r="4.5"/><text class="n" y="23">${esc(s.name)}</text><text class="r" y="39">${esc(rankName(m))}</text></g>`; }).join('');
    return `<div class="dl-map glass"><svg class="dl-svg" viewBox="0 0 1000 520" role="group" aria-label="서버 선택 지도"><defs><radialGradient id="dlSea" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#17294f"/><stop offset="1" stop-color="#070b1a"/></radialGradient><pattern id="dlDots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity=".2"/></pattern><filter id="dlGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="1000" height="520" fill="url(#dlSea)"/><path class="dl-grat" d="${grat}"/>${land}${marks}</svg><p class="dl-map-hint">대륙을 눌러 서버에 입장하세요 · 서버마다 랭크가 따로 있어요</p></div>`;
  }
  const srvListHTML = () => `<div class="dl-srvlist">${SV().map(s => { const m = sv(s.id); return `<button class="dl-srv" data-duel="srv" data-s="${s.id}" style="--c:${s.c}"><i>${s.ico}</i><span><b>${esc(s.name)}</b><small>${m.g ? `${m.w}승 ${m.l}패` : '미배치'}</small></span>${tierBadge(m)}<em>${esc(rankName(m))}</em></button>`; }).join('')}</div>`;
  function srvBannerHTML(srv) {
    const m = sv(srv.id), pr = m.promo, me = myPlayer();
    return `<header class="dh-banner srv" style="--c:${srv.c}">${bgImg('srv_' + srv.id)}<div class="dh-banner-body"><button class="dh-back" data-duel="srvback">‹ 서버 선택</button>
      <span class="dh-eyebrow">${srv.en} SERVER</span><h2>${srv.ico} ${esc(srv.name)} 서버</h2><p>${esc(srv.intro)}</p>
      <ul class="dh-stats">${chip('랭크', esc(rankName(m)))}${chip(pr ? (pr.up ? '승급전' : '강등전') : 'RP', pr ? `${pr.w}승 ${pr.l}패` : m.t === 6 ? m.rp : `${m.rp}<em>/ 100</em>`)}${chip('전적', `${m.w}승 ${m.l}패`)}${chip('승률', m.g ? pct(m.w, m.g) + '%' : '-')}</ul></div>
      <div class="dh-banner-cta">${S.vs ? '<button class="btn ghost big" data-duel="vcancel">매칭 취소</button>' : '<button class="btn primary big dl-go" data-duel="find">⚔ 대전 찾기</button>'}<small>내 선수 · ${esc(me.nick)} (${me.grade})${me.temp ? ' · 임시' : ''}</small></div></header>`;
  }
  function rankPane(srv) {
    const m = sv(srv.id), R = RK(), pr = m.promo, me = myPlayer();
    const pips = pr ? `<div class="dl-pips"><b>${pr.up ? '승급전' : '강등전'}</b>${Array.from({ length: R.promo.games }, (_, i) => `<i class="${(pr.r || [])[i] || ''}"></i>`).join('')}<small>${R.promo.wins}승 선승</small></div>` : '';
    const tiers = R.tiers.map((n, i) => `<li class="${i === m.t ? 'on' : i < m.t ? 'done' : ''}" style="--tc:${R.colors[i]}"><i></i><b>${n}</b></li>`).join('');
    return `${me.temp ? '<p class="dl-note warn">2대2 선수가 배치되지 않았어요 — 구단 관리 › 선수단 관리에서 [2대2]로 선수를 배치하면 그 선수의 등급·컨디션이 전투에 반영돼요. 지금은 임시 선수(B)로 출전합니다.</p>' : ''}
      <div class="dl-rankbox glass" style="--tc:${R.colors[m.t]}">${tierBadge(m, true)}<div class="dl-rb-info"><small>${esc(srv.name)} 서버</small><h3>${esc(rankName(m))}</h3><span class="dl-meter"><i style="width:${m.t === 6 ? 100 : Math.min(100, m.rp)}%"></i></span><small>${m.t === 6 ? `${m.rp} RP · 최상위 티어` : `${m.rp} / 100 RP`}</small>${pips}</div></div>
      <ol class="dl-ladder">${tiers}</ol>
      <ul class="dh-stats">${chip('전적', `${m.w}승 ${m.l}패${m.dr ? ` ${m.dr}무` : ''}`)}${chip('승률', m.g ? pct(m.w, m.g) + '%' : '-')}${chip('연승', `${m.st}<em>최고 ${m.best}</em>`)}</ul>`;
  }
  function histPane(srv) {
    const h = D.h.filter(x => x.srv === srv.id).slice(0, 12);
    return h.length ? `<div class="dl-hist">${h.map(x => `<div class="dl-hrow ${x.w === 0 ? 'win' : x.w === 1 ? 'lose' : 'draw'}"><b>${x.w === 0 ? '승' : x.w === 1 ? '패' : '무'}</b>${duoImgs(x.a)}<em>vs</em>${duoImgs(x.b)}<small>${esc(x.rk || '')}</small><time>${new Date(x.t).toLocaleDateString('ko-KR')}</time></div>`).join('')}</div>` : '<p class="empty glass panel">이 서버의 전적이 아직 없어요.</p>';
  }
  const guidePane = () => `<div class="dh-rules">${[['🎮', '내 선수가 먼저 고르기', `후보 ${C.cand}명 중 한 명을 먼저 고르면 동료 AI가 이어서 골라요. 상대 팀은 자기들 후보로 따로 고르고, 서로의 조합은 전투 시작 때 공개돼요`], ['🧠', '랭크에 맞는 AI', '동료와 상대는 이 서버 티어 수준이에요. 가끔 트롤을 만나거나, 티어에 안 맞는 고수가 동료가 되기도 해요'], ['🏆', '승급전 · 강등전', '이기면 RP가 오르고, 티어 경계에서는 3판 2선승 승급전이 열려요. 최하 구간에서 RP가 바닥나면 강등전이 열려요'], ['🎖', '담당관과 가까워지기', '여러 서버에서 랭크를 올릴수록 담당관과 가까워져요 — 조건은 구단 관리에서만 확인할 수 있어요'], ...(C.rule.healMul < 1 ? [['🩹', `치유량 ${Math.round((1 - C.rule.healMul) * 100)}% 감소`, '2대2 대전·균열침공 공통 규칙 — 캐릭터가 주는 치유량이 줄어들어요']] : [])].map(([i, t, d]) => `<div class="dh-rule"><i>${i}</i><b>${t}</b><small>${d}</small></div>`).join('')}</div>`;
  function pSlot(key) {
    const v = S.vs, p = v.players[key], id = v.picks[key], hid = key === 'a' || key === 'b', f = !hid && id && FD(id), R = f && roleOf(id), mine = key === 'me', team = mine || key === 'mate' ? 0 : 1;
    const now = v.phase === 'pick' ? mine : v.phase === 'ai' && v.next === key;
    return `<div class="dl-pl t${team} ${mine ? 'me' : ''} ${now ? 'now' : ''}" ${f ? `style="--ec:${f.color}"` : ''}><header><b>${esc(p.nick)}</b>${mine ? '<em>나</em>' : ''}<span class="dl-gr g${p.grade}">${p.grade}</span></header>${f ? `${sprite(id, 'big')}<strong>${esc(f.name)}</strong><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span>` : `<span class="dl-slot-q">${hid && id ? '✓' : now ? '…' : '?'}</span><small>${hid && id ? '선택 완료' : now ? (mine ? '고르는 중' : '선택 중') : '대기'}</small>`}</div>`;
  }
  function draftHTML() {
    const v = S.vs;
    if (v.phase === 'search') return `<div class="dl-search glass"><i class="dl-spin"></i><b>매칭 중…</b><small>${esc(svOf(v.srv).name)} 서버 · ${esc(rankName(sv(v.srv)))} 구간에서 플레이어를 찾고 있어요</small></div>`;
    const ready = v.phase === 'ready', lab = { me: '나', mate: '동료', a: '상대', b: '상대' };
    const tiles = v.cand.map((id, i) => { const f = FD(id), R = roleOf(id), tk = Object.entries(v.picks).find(([k, x]) => (k === 'me' || k === 'mate') && x === id), r = fRate(id); return `<button class="dl-tile dl-tilt ${tk ? 'sel' : ''} ${v.fresh ? 'rv' : ''}" data-duel="vpick" data-id="${id}" style="--ec:${f.color};--i:${i}" ${tk || v.phase !== 'pick' ? 'disabled' : ''}>${tk ? `<i class="dl-badge k-${tk[0]}">${lab[tk[0]]}</i>` : ''}${sprite(id)}<b>${esc(f.name)}</b><small style="color:${R.color}">${R.icon} ${R.name}</small>${r != null ? `<em class="dl-wr">${Math.round(r * 100)}%</em>` : ''}</button>`; }).join('');
    return `<div class="dl-lobby"><section class="dl-lt t0"><header>내 팀</header><div>${pSlot('me')}${pSlot('mate')}</div></section><div class="dl-lvs"><i></i><b>VS</b><i></i></div><section class="dl-lt t1"><header>상대 팀</header><div>${pSlot('a')}${pSlot('b')}</div></section></div>
      <div class="dl-candhead"><b>후보 ${v.cand.length}명</b><small>${v.phase === 'pick' ? '먼저 한 명을 고르세요 — 상대는 우리 조합을 모른 채 고릅니다' : v.phase === 'ai' ? '다른 플레이어들이 고르는 중…' : '모든 픽이 끝났어요 — 상대 조합은 전투가 시작되면 공개돼요'}</small></div>
      <div class="dl-grid dl-cand">${tiles}</div>
      <div class="dl-startbar"><div class="dl-startinfo"><b>${ready ? '전투 준비 완료' : '픽 진행 중'}</b><small>전투 시작과 ${Math.round(C.aug.at * CONFIG.battle.tickMs / 1000)}초에 증강 선택 · 제한 ${Math.round(C.rule.maxTicks * CONFIG.battle.tickMs / 60000)}분${healCut() ? ` · 🩹 치유량 ${healCut()}% 감소` : ''}</small></div><button class="btn primary big dl-go" data-duel="start" ${ready ? '' : 'disabled'}>⚔ 전투 시작</button></div>`;
  }
  function rkRecapHTML() {
    const R = S.rk; if (!R) return '';
    const tag = p => (p.flag === 'troll' ? '<span class="dl-fl bad">💥 트롤</span>' : p.flag === 'genius' ? '<span class="dl-fl good">🧠 초고수</span>' : '');
    const row = (k, c) => { const p = R.players[k]; return `<li class="${c}"><b>${esc(p.nick)}</b><span class="dl-gr g${p.grade}">${p.grade}</span>${tag(p)}${p.temp ? '<small>임시 선수</small>' : ''}</li>`; };
    return `<div class="dl-rkrec glass"><h3>이번 매칭</h3><ul class="t0">${row('me', 'me')}${row('mate', '')}</ul><ul class="t1">${row('a', '')}${row('b', '')}</ul></div>`;
  }
  function playPage() {
    const srv = S.srv && svOf(S.srv), m = D.me;
    if (!srv) return bannerHTML('play', chip('서버', `${SV().length}개`) + chip('전적', `${m.w}승 ${m.l}패`) + chip('승률', m.g ? pct(m.w, m.g) + '%' : '-')) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain"><div class="dh-pane">${mapHTML()}${srvListHTML()}</div></div></div>`;
    const tabs = [['rank', '🏆', '랭크', '티어 · 승급전'], ['hist', '🕘', '전적', '이 서버의 최근 대전'], ['guide', '📖', '진행 방식', '선수 · 픽 · 매칭']];
    const body = S.vs ? draftHTML() : S.stab === 'hist' ? histPane(srv) : S.stab === 'guide' ? guidePane() : rankPane(srv);
    return srvBannerHTML(srv) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain">${S.vs ? '' : items(tabs, S.stab, 'stab', 'k')}<div class="dh-pane">${body}</div></div></div>`;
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
      const rules = [['❤️', `목숨 ${cfg.lives}개`, '패배하면 1개 감소하고 같은 층에 재도전'], ['🎁', `${cfg.lifeEvery}층마다 목숨 +1`, `최대 ${cfg.lives}개 · ${cfg.bossEvery}층마다 보스층`], ['📜', '층마다 새 규칙', '역할 출전 금지 · 필수 같은 제약이 매 층 바뀌어요'], ['⚔', '전멸전 · 시간 제한 없음', '부활 없이 한 듀오가 모두 쓰러지면 끝나요'], ['🔒', '한 층 재정비', '직전 층에 나간 두 명은 다음 층 출전 불가'], ['🔎', '적 조합 공개', '조합을 보고 내 듀오를 짭니다 · 데이터가 쌓이면 상성 힌트']].concat(C.rule.healMul < 1 ? [['🩹', `치유량 ${Math.round((1 - C.rule.healMul) * 100)}% 감소`, '2대2 공통 규칙 — 캐릭터가 주는 치유량이 줄어들어요']] : []);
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
    const duos = S.duos, o = C.officer, mob = window.innerWidth < 720, w = mob ? 720 : 1120, h = mob ? 600 : (S.rk && S.game === 'versus' && typeof DuelChat !== 'undefined' ? 720 : 640);
    const pk = key2(duos[0]) + '>' + key2(duos[1]), pvr = (D.pv[key2(duos[0])] || {})[key2(duos[1])];
    const run = D.rift.cur, rift = S.game === 'rift' && run, m = rift ? riftMul(run.floor) : null;
    const note = rift ? `지하 ${run.floor}층${riftBoss(run.floor) ? ' · 보스층' : ''} ${[m.hp, m.atk, m.def].some(x => Math.abs(x - 1) > 0.001) ? ` — 적 체력 ${up(m.hp)} · 공격 ${up(m.atk)} · 방어 ${up(m.def)}` : ''}` : pvr ? `이 조합 대결 기록 ${pvr[0]}전 ${pvr[1]}승` : '이 조합끼리는 첫 대결';
    const foeName = rift ? '균열 듀오' : S.rk ? '상대 팀' : '상대 듀오', live = !!(S.rk && S.game === 'versus' && typeof DuelChat !== 'undefined');
    const card = (t, i) => { const id = duos[t][i], f = FD(id); return `<div class="dl-fc t${t}" data-uid="${t}-${i}" data-duel="ult" style="--ec:${f.color}"><span class="dl-pt">${sprite(id)}<b class="dl-rez"></b></span><div class="dl-fc-b"><b>${esc(f.name)}</b><span class="dl-hp"><i></i><em>-</em></span><span class="dl-mp"><i></i></span><span class="dl-ul"><i></i><em>궁극기</em></span></div><i class="dl-ko">KO</i></div>`; };
    return `<section class="dl dl-fight" style="--ar:${(w / h).toFixed(4)}">
      <div class="dl-bar glass"><div class="dl-bt t0">${duos[0].map(i => sprite(i)).join('')}<b>${S.rk && S.game === 'versus' ? '내 팀' : '내 듀오'}</b></div><div class="dl-clock"><div class="dl-kscore"><b class="t0" id="dlK0">0</b><i>KILLS</i><b class="t1" id="dlK1">0</b></div><b id="dlClock">${rift ? '0:00' : '2:00'}</b><small>${rift ? '경과 시간 · 한 팀이 전멸하면 종료' : '제한시간 · 킬 많은 팀 승리'}${healCut() ? ` · 🩹 치유 -${healCut()}%` : ''}</small></div><div class="dl-bt t1"><b>${foeName}</b>${duos[1].map(i => sprite(i)).join('')}</div></div>
      ${S.game === 'versus' ? `<div class="dl-augrow" id="dlAugs">${augRowHTML()}</div>` : ''}
      <div class="dl-arena${live ? ' live' : ''}">
      <div class="dl-stage glass" style="aspect-ratio:${w}/${h}"><canvas id="duelCv"></canvas>
        <div class="dl-ticker" id="dlTick"></div>
        <div class="dl-intro ${S.intro ? '' : 'off'}" id="dlIntro"><div class="dl-intro-in"><div class="dl-vs-row">${vsCard(duos[0], 0)}<div class="dl-vsmark">VS</div>${vsCard(duos[1], 1)}</div><p class="dl-note">${note}</p>${healCut() ? `<p class="dl-note warn">🩹 이 경기는 치유량 ${healCut()}% 감소 — 치유 스킬과 생명력 흡수가 모두 줄어들어요</p>` : ''}<button class="btn primary big" data-duel="begin">전투 개시</button></div></div></div>
        <div class="dl-cards"><div class="dl-side t0">${card(0, 0)}${live ? DuelChat.chatHTML() : ''}${card(0, 1)}</div><div class="dl-side t1">${card(1, 0)}${live ? DuelChat.officerHTML({ name: officerName(), pic: officerPic(), gif: gifOk() }) : ''}${card(1, 1)}</div></div></div>
      <div class="dl-ctrl glass"><button class="btn" data-duel="pause" id="dlPause" disabled>일시정지</button>${[1, 2, 4].map((s, i) => `<button class="btn dl-spd ${i === 0 ? 'on' : ''}" data-duel="speed" data-s="${s}">${s}x</button>`).join('')}<button class="btn" data-duel="auto" id="dlAuto">궁극기 ${D.auto ? '자동' : '수동'}</button></div>
      <p class="dl-hint">${D.auto ? '궁극기는 AI가 알아서 씁니다. 수동으로 바꾸면 내 파이터 카드를 눌러 직접 발동해요.' : '궁극기가 준비되면 내 파이터 카드를 눌러 발동하세요.'}</p></section>`;
  }
  function hud(b) {
    battleRef = b; if (S.rk && S.game === 'versus' && typeof DuelChat !== 'undefined') DuelChat.frame(b);
    const c = $('#dlClock'); if (c) { const el = Math.floor(b.t * CONFIG.battle.tickMs / 1000); c.textContent = b.dr ? b.clockText() : `${Math.floor(el / 60)}:${String(el % 60).padStart(2, '0')}`; }          // 전멸전(균열침공)은 경과 시간
    const K = [0, 0]; b.units.forEach(u => { if (u.team < 2 && !u.struct) K[u.team] += u.kills || 0; });
    [0, 1].forEach(t => { const e = $('#dlK' + t); if (e && e.textContent !== String(K[t])) { e.textContent = K[t]; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } });
    document.querySelectorAll('.dl-fc').forEach(el => {
      const u = b.units.find(x => x.id === el.dataset.uid); if (!u) return;
      const hp = Math.max(0, Math.min(1, u.hp / u.maxHp)), mp = Math.max(0, Math.min(1, u.mp / u.mpMax)), up = Math.max(0, Math.min(1, 1 - u.ultCd / (u.f.ult.cd * 1000 / CONFIG.battle.tickMs)));
      const rdy = u.alive && b.ultReady(u);
      el.querySelector('.dl-hp i').style.width = hp * 100 + '%'; el.querySelector('.dl-hp em').textContent = Math.ceil(u.hp);
      el.querySelector('.dl-hp').classList.toggle('low', hp < 0.3); el.querySelector('.dl-mp i').style.width = mp * 100 + '%';
      el.querySelector('.dl-ul i').style.width = up * 100 + '%'; el.querySelector('.dl-ul em').textContent = rdy ? '궁극기 준비!' : '궁극기';
      const rz = b.dr && !u.alive && u.respawnAt > b.t ? Math.ceil((u.respawnAt - b.t) * CONFIG.battle.tickMs / 1000) : 0;
      el.classList.toggle('rz', rz > 0); el.querySelector('.dl-rez').textContent = rz || '';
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
    if (typeof Olympics !== 'undefined') Olympics.sync(null);      // 올림픽 경기장 맵이 남아 있으면 원래대로 (투기장은 올림픽 맵을 쓰지 않음)
    Arena.mount(cv, { duel: true, w: mob ? 720 : 1120, h: mob ? 600 : (S.rk && S.game === 'versus' && typeof DuelChat !== 'undefined' ? 720 : 640) });
    Arena.prepare(S.teams || mkTeams(S.duos, S.lv), Object.assign({}, S.rule || C.rule), { hud, log: ticker, end: res => finish(res), ult: id => Arena.castUlt(id), aug: onAugTime }, { manual: [!D.auto, false] });
    Arena.setSpeed(1);
    if (S.rk && S.game === 'versus' && typeof DuelChat !== 'undefined') { const P = S.rk.players; DuelChat.start({ players: [[P.me, P.mate], [P.a, P.b]], stage: stageNo() }); preGif(); }
  }

  /* ---------- 증강: 선택창 · 보유 표시 ---------- */
  const augAtTxt = () => { const t = Math.round(C.aug.at * CONFIG.battle.tickMs / 1000); return Math.floor(t / 60) + '분' + (t % 60 ? ' ' + (t % 60) + '초' : ''); };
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
      <header><small>AUGMENT ${step + 1} / ${A.picks}</small><h3>${step ? `전투 ${augAtTxt()} · 증강을 하나 더 고르세요` : '전투 시작 · 증강을 고르세요'}</h3><p>상대 듀오도 내가 고른 것과 같은 등급의 증강을 무작위로 받아요.</p></header>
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
  function onAugTime(b) { battleRef = b; if (S.stage === 'fight' && !S.aug) openAug(1); }          // arena 가 전투를 멈추고 알려옴

  /* ---------- 화면: 결과 ---------- */
  function augResHTML() {
    const a = S.info && S.info.augs; if (!a || !(a[0].length || a[1].length)) return '';
    const row = ids => ids.map(id => { const d = Aug.get(id); return `<span class="dl-augres-i t-${d.tier}"><i>${d.ico}</i><b>${esc(d.name)}</b></span>`; }).join('') || '<small>-</small>';
    return `<div class="dl-augres glass"><h3>증강</h3><div class="dl-augres-c"><div><small>내 듀오</small>${row(a[0])}</div><div><small>상대 듀오</small>${row(a[1])}</div></div></div>`;
  }
  function unlockHTML() {
    if (!(S.unlocked || []).length) return '';
    return `<div class="dl-unlock glass"><i>💌</i><div><small>새 메시지</small><b>${esc(officerName())}에게서 문자가 도착했어요</b><p>담당관 항목에서 확인해 보세요.</p></div><button class="btn" data-duel="toOfficer">문자 확인</button></div>`;
  }
  function resultHTML() {
    const res = S.res, duos = S.duos, w = res.winner, info = S.info || {};
    const rift = !!info.rift;
    const tag = rift ? (w === 0 ? ['win', `FLOOR ${info.floor}`, '돌파'] : ['lose', `FLOOR ${info.floor}`, info.over ? '침공 종료' : '실패']) : w === 0 ? ['win', 'VICTORY', '승리'] : w === 1 ? ['lose', 'DEFEAT', '패배'] : ['draw', 'DRAW', '무승부'];
    const rnote = !rift ? '' : info.over === 'clear' ? '지하 100층 정복!' : info.over === 'dead' ? `지하 ${info.floor}층에서 침공 종료` : w === 0 ? `${info.boss ? '보스 격파 · ' : ''}${info.lifeUp ? '목숨 +1 · ' : ''}다음: 지하 ${info.floor + 1}층` : `남은 목숨 ${info.lives}`;
    const mx = Math.max(1, ...res.units.map(u => u.dmg)), tk = [0, 1].map(t => res.units.filter(u => u.team === t).reduce((a, u) => a + (u.kills || 0), 0));
    const mine = S.rk && S.game === 'versus' ? '내 팀' : '내 듀오', foe = rift ? '균열 듀오' : S.rk ? '상대 팀' : '상대 듀오', n = v => (v || 0).toLocaleString('ko-KR');
    const row = u => { const k = u.kills || 0, d = u.deaths || (u.alive ? 0 : 1), mvp = res.mvpFighter === u.ch.id && res.mvpTeam === u.team;
      return `<div class="dl-sr t${u.team} ${mvp ? 'mvp' : ''}" style="--ec:${u.ch.color}">${sprite(u.ch.id, 'mid')}<div class="dl-sr-m"><b>${esc(u.ch.name)}${mvp ? ' <span class="dl-mvp">★ MVP</span>' : ''}</b><div class="dl-sr-kd"><span><em>킬</em>${k}</span><span><em>데스</em>${d}</span><span><em>K/D</em>${(k / Math.max(1, d)).toFixed(1)}</span></div></div><div class="dl-sr-dm"><span class="dl-dbar"><i style="width:${u.dmg / mx * 100}%"></i></span><small>딜량 <b>${n(u.dmg)}</b> · 치유 ${n(u.healed)} · 받은 피해 ${n(u.taken)}</small></div></div>`; };
    const myKey = key2(duos[0]), p = D.p[myKey];
    return `<section class="dl dl-result"><div class="dl-banner ${tag[0]} glass"><i class="dl-burst"></i><small>${tag[1]}</small><h2>${tag[2]}</h2>
        <p>${rift ? rnote + ' · ' : info.rk ? `<b class="${info.rk.kind === 'dn' ? 'dn' : 'up'}">${esc(info.rk.msg)}</b> · ${esc(info.rk.to)} · ` : ''}${Math.floor(info.sec / 60)}:${String(info.sec % 60).padStart(2, '0')} 소요${res.sudden ? '' : ''}</p>
        ${w !== -1 ? '' : ''}<div class="dl-end-duos">${duos[0].map(i => sprite(i, 'mid')).join('')}<em>VS</em>${duos[1].map(i => sprite(i, 'mid')).join('')}</div></div>
      <div class="dh-data">${analystHTML()}<div class="dh-datamain">
      <div class="dl-sb glass"><div class="dl-sb-head"><div class="dl-sb-t t0"><small>${mine}</small><b>${tk[0]}</b></div><i>KILLS</i><div class="dl-sb-t t1"><b>${tk[1]}</b><small>${foe}</small></div></div><div class="dl-sb-cols"><div class="dl-sb-col">${res.units.filter(u => u.team === 0).map(row).join('')}</div><div class="dl-sb-col">${res.units.filter(u => u.team === 1).map(row).join('')}</div></div></div>
      ${rift ? '' : rkRecapHTML() + augResHTML() + unlockHTML()}${gifNewHTML()}
      ${p && !rift ? `<div class="dl-pair glass"><b>${duos[0].map(nm).join(' · ')}</b> 조합 누적 <em>${p.g}전 ${p.w}승 ${p.l}패${p.d ? ` ${p.d}무` : ''}</em> <span>${pct(p.w, p.g)}%</span></div>` : ''}
      <div class="dl-actions">${rift ? `<button class="btn primary big" data-duel="rnext">${info.over ? '균열침공 화면으로' : w === 0 ? '다음 층 준비' : '재도전 준비'}</button><button class="btn ghost big" data-duel="toData">데이터 보기</button>` : `<button class="btn primary big" data-duel="find2">⚔ 다시 대전 찾기</button><button class="btn ghost big" data-duel="newpick">서버 화면</button><button class="btn ghost big" data-duel="toData">데이터 보기</button>`}</div></div></div></section>`;
  }

  function finish(res) {
    if (typeof DuelChat !== 'undefined') DuelChat.stop();
    if (S.game === 'rift') return riftFinish(res);
    closeAug();
    S.vs = null;
    const pk = D.me.peak, win = res.winner === 0 ? 0 : res.winner === 1 ? 1 : -1, rk = S.rk ? rankApply(S.rk.srv, win) : null, sec = Math.round(res.ticks * CONFIG.battle.tickMs / 1000);
    record(S.duos, res, true, S.augs, S.rk ? { srv: S.rk.srv, rk: rk && rk.msg } : null);
    S.unlocked = UL().filter(u => u.ap > pk && u.ap <= D.me.peak); S.gifNew = checkMis();
    S.res = res; S.info = { rk, sec, augs: [S.augs[0].slice(), S.augs[1].slice()] }; S.stage = 'result';
    S.say = officerLine(res.winner === 0 ? 'win' : res.winner === 1 ? 'lose' : 'draw'); if (S.unlocked.length) chatSync();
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
      <div class="dl-ob-info"><b>${esc(officerName())} <small>${esc(O.title)}</small></b><p>대사 해금 <em>${got}</em> / ${ul.length}${pa.length ? ` · 사진 해금 <em>${pg}</em> / ${pa.length}` : ''} · 랭크 점수 <em>${peak}</em></p><small>랭크 점수 = 여섯 서버 각각의 최고 랭크 점수를 모두 더한 값 (브론즈 IV 0점 · 구간당 +100 · 티어당 +400)</small>
      ${next ? `<span class="dl-meter"><i style="width:${Math.min(100, peak / next.ap * 100)}%"></i></span><small>다음 대사 · ${esc(next.name)} (${next.ap}점) — ${next.ap - peak}점 남음</small>` : '<small>모든 대사를 해금했어요</small>'}
      ${pa.length ? (pn != null ? `<span class="dl-meter"><i style="width:${Math.min(100, peak / pn * 100)}%"></i></span><small>다음 사진 · ${pg + 1}번 (${pn}점) — ${pn - peak}점 남음</small>` : '<small>모든 사진을 해금했어요</small>') : ''}</div></div>`;
    const cards = ul.map((u, i) => {
      const on = peak >= u.ap, isNew = on && i >= seen;
      return `<article class="dl-ob-card ${on ? 'on' : 'lock'} ${isNew ? 'new' : ''}"><header><b>${i + 1}단계 · ${esc(u.name)}</b><small>${u.ap}점</small><i>${on ? (isNew ? 'NEW' : '해금') : '🔒'}</i></header>
        <p class="dl-ob-note">${on ? `“${esc(onm(u.note))}”` : `랭크 점수 ${u.ap}점에 도달하면 해금돼요.`}</p></article>`;
    }).join('');
    if (mark) { D.ou.seen = got; save(); }          // 구단 관리에서 열면 NEW 표시를 확인한 것으로 처리
    return `<div class="dl-ob ${side ? 'side' : ''}">${head}${side ? '' : picsBookHTML()}${missionsHTML()}<div class="dl-ob-list">${cards}</div></div>`;
  }

  /* ---------- 진입점 ---------- */
  function view() {
    const gn = syncMis(); if (gn.length) UI.toast('🎞 특전 GIF가 해금됐어요!');
    if (!S.say) S.say = officerLine(greetKind(), D.me.streak);
    if (S.stage === 'fight') return fightHTML();
    if (S.stage === 'result') return resultHTML();
    const m = D.me, R = D.rift, t = S.tab;
    let page; if (t === 'officer') chatSync();
    if (t === 'play') page = playPage();
    else if (t === 'rift') page = bannerHTML('rift', chip('최고 도달', `${R.best}층`) + chip('도전', `${R.runs}회`) + chip('보스 격파', `${R.boss}회`)) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain"><div class="dh-pane">${riftHTML()}</div></div></div>`;
    else if (t === 'data') page = bannerHTML('data', chip('총 기록', `${D.meta}판`) + chip('조합', `${Object.keys(D.p).length}개`) + chip('파이터', `${Object.keys(D.f).length}명`)) + `<div class="dh-data">${analystHTML()}<div class="dh-datamain">` + items([['combo', '🧩', '조합', '듀오 승률 · 시너지'], ['fighter', '🧑‍🎤', '파이터', '개인 승률 · 기록'], ['matchup', '⚔', '상성', '상대별 유불리'], ['aug', '✨', '증강', '증강별 승률 · 선택률'], ['log', '🕘', '기록', '최근 전투 내역']], S.dtab, 'dtab', 'k') + `<div class="dh-pane">${dataHTML()}</div></div></div>`;
    else if (t === 'officer') page = bannerHTML('officer', chip('담당관', esc(officerName()))) + `<div class="dh-data ofc">${analystHTML('', true)}<div class="dl-ofc-mid">${smsHTML()}</div><div class="dl-ofc-right">${settingsHTML()}${profileHTML()}${picsPanelHTML()}${shopLinkHTML()}</div></div>`;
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
      if (S.tab === 'officer') { D.ou.unread = false; save(); const lg = $('#dlChatLog'); if (lg) lg.scrollTop = lg.scrollHeight; }
    }
  }

  /* ---------- 동작 ---------- */
  const refresh = () => { const sy = window.scrollY; UI.go('duel'); window.scrollTo(0, sy); };
  const sample = (arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  /* 대전 찾기 → (매칭 연출) → 후보 10명이 깔리고 → 내가 먼저 1명을 고르면 동료·상대 AI가 차례로 고른다 */
  function find() {
    if (!S.srv) return; const t = sv(S.srv).t, used = new Set(), me = myPlayer(); used.add(me.nick);
    const players = { me, mate: mkAI(t, 'mate', used, S.srv), a: mkAI(t, 'foe', used, S.srv), b: mkAI(t, 'foe', used, S.srv) };
    const vs = S.vs = { phase: 'search', srv: S.srv, players, cand: sample(pool(), C.cand), picks: { me: null, mate: null, a: null, b: null }, next: null, fresh: true };
    S.say = officerLine('draft'); refresh();
    setTimeout(() => {
      if (S.vs !== vs) return; vs.phase = 'pick'; vs.fresh = true; S.say = officerLine('pickOne');
      snd('rollStart'); vs.cand.forEach((_, i) => setTimeout(() => snd('rollTick', { pitch: 1 + i * 0.06 }), 70 * i)); setTimeout(() => snd('rollEnd'), 70 * C.cand + 80); refresh();
    }, 1300);
  }
  function aiTurns(vs) {
    const order = ['mate', 'a', 'b'];
    const think = k => {
      if (S.vs !== vs) return;
      if (k >= order.length) { vs.phase = 'ready'; vs.next = null; S.say = officerLine('ready'); snd('rollEnd'); refresh(); return; }
      const key = order[k]; vs.next = key; refresh();
      setTimeout(() => {
        if (S.vs !== vs) return;
        const pk = vs.picks, mine = key === 'mate';
        if (!mine && !vs.oc) vs.oc = sample(pool().filter(i => i !== pk.me && i !== pk.mate), C.cand);          // 상대 팀의 후보(우리에겐 보이지 않음) — 우리 픽과 겹치지만 않게
        const taken = Object.values(pk).filter(Boolean), avail = (mine ? vs.cand : vs.oc).filter(i => !taken.includes(i));
        const mates = (mine ? [pk.me] : key === 'b' ? [pk.a] : []).filter(Boolean);
        pk[key] = aiPick(vs.players[key], avail, mates, []);          // 상대는 우리 조합을 모른 채 고른다(상성 정보 없음)
        snd('click'); refresh(); setTimeout(() => think(k + 1), 350);
      }, 800);
    };
    setTimeout(() => think(0), 400);
  }
  function vpick(el) {
    const v = S.vs; if (!v || v.phase !== 'pick') return; const id = el.dataset.id; if (Object.values(v.picks).includes(id)) return;
    v.picks.me = id; v.phase = 'ai'; v.fresh = false; S.say = officerLine('ready'); refresh(); aiTurns(v);
  }
  function fightSetup(duos, teams, extra) {
    S.game = 'versus'; S.lv = null; S.teams = teams || null; S.rule = Object.assign({}, C.rule, extra || {}, { aug: { at: C.aug.at } });
    S.augs = [[], []]; S.rr = C.aug.rerolls; S.unlocked = []; closeAug();
    S.duos = duos; S.stage = 'fight'; S.intro = true; S.res = null; UI.go('duel'); window.scrollTo(0, 0);
  }
  function startMatch() {
    const v = S.vs; if (!v || v.phase !== 'ready') return; const P = v.players, k = v.picks, duos = [[k.me, k.mate], [k.a, k.b]], pl = [[P.me, P.mate], [P.a, P.b]];
    const teams = [0, 1].map(t => ({ name: t ? '상대 팀' : '내 팀', fighters: duos[t], tactics: null, strategy: null, brains: pl[t].map(p => p.grade), moods: pl[t].map(p => p.mood), cmd: 'normal' }));
    S.rk = { srv: v.srv, players: P }; fightSetup(duos, teams, { pure: false, pro: true });
  }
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
    tab(el) { S.tab = el.dataset.k; S.enter = true; if (S.tab === 'play') { S.srv = null; S.vs = null; S.stab = 'rank'; } else if (S.tab === 'rift') { const r = D.rift.cur; S.say = officerLine(r && riftBoss(r.floor) ? 'riftBoss' : 'rift'); } else if (S.tab === 'data') S.say = officerLine('data'); else if (S.tab === 'officer') S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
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
      S.game = 'rift'; S.teams = null; S.rk = null; S.duos = [S.rp.slice(), run.enemy.slice()]; S.rule = Object.assign({}, C.rule, C.riftRule, { foe: riftMul(run.floor) }); S.lv = [C.aiLevel, riftAI(run.floor)];
      S.stage = 'fight'; S.intro = true; S.res = null; UI.go('duel'); window.scrollTo(0, 0);
    },
    rnext() { S.stage = 'lobby'; S.tab = 'rift'; S.enter = true; const r = D.rift.cur; if (r && riftBoss(r.floor)) S.say = officerLine('riftBoss'); UI.go('duel'); window.scrollTo(0, 0); },
    rquit() { if (confirm('이번 침공을 포기할까요? 지금까지의 최고 기록은 남습니다.')) { const run = D.rift.cur; if (run) { riftEnd('quit', run); save(); } S.say = officerLine('riftEnd'); refresh(); } },
    role(el) { S.role = el.dataset.r; refresh(); },
    find, vpick, start: startMatch, augpick, augroll,
    find2() { S.vs = null; S.stage = 'lobby'; S.tab = 'play'; S.enter = true; find(); },
    vcancel() { S.vs = null; S.say = officerLine('greet'); refresh(); },
    srv(el) { S.srv = el.dataset.s; S.stab = 'rank'; S.vs = null; S.enter = true; S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
    srvback() { S.srv = null; S.vs = null; S.enter = true; S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
    stab(el) { S.stab = el.dataset.k; refresh(); },
    augtip(el) { const d = Aug.get(el.dataset.id); if (d) UI.toast(`${d.ico} ${d.name} — ${d.desc}`); },
    atier(el) { S.atier = el.dataset.k; refresh(); },
    gifInfo() {
      if (skinCur()) { UI.toast('🎞 상점 사진의 GIF — 사진을 눌러 보세요!'); return; }
      const i = picCur(), m = MS()[i]; if (!m) return;
      if (gifOn(i)) { UI.toast('🎞 특전 GIF 해금됨 — 사진을 눌러 보세요!'); return; }
      UI.toast(`🔒 GIF 미션 · ${m.name}: ${misProg(i).map(p => `${p.text} (${p.v}/${p.c.n})`).join(' + ')}`);
    },
    csend() { const i = $('#dlChatIn'); if (!i) return; const t = i.value; i.value = ''; chatSend(t); i.focus(); },
    cq(el) { chatSend(el.dataset.t); },
    rename() { const i = $('#dlNameIn'); if (!i) return; const v = i.value.trim().slice(0, 8); if (v) D.ou.name = v; else delete D.ou.name; save(); S.say = officerLine('greet'); UI.toast(v ? `담당관 이름을 ‘${v}’(으)로 바꿨어요` : '기본 이름으로 돌아갔어요'); refresh(); },
    renameReset() { delete D.ou.name; save(); S.say = officerLine('greet'); refresh(); },
    toOfficer() { S.stage = 'lobby'; S.tab = 'officer'; S.enter = true; S.say = officerLine('greet'); UI.go('duel'); window.scrollTo(0, 0); },
    hit(el) {
      const z = el.dataset.z, now = Date.now(), L = C.officer.lines, SL = (stageUL() && stageUL().lines) || {}, has = k => (SL[k] || L[k] || []).length > 0, n = S.hit && S.hit.z === z && now - S.hit.t < 5000 ? S.hit.n + 1 : 1;
      S.hit = { z, n, t: now };
      const many = z + 'Many', max = z + 'Max', kind = n >= 8 && has(max) ? max : n >= 4 && has(many) ? many : z;          // 연타하면 점점 반응이 커짐
      sayTo(officerLine(kind, D.me.streak));
      const fig = $('.dh-fig'); if (fig) { fig.classList.remove('tap'); void fig.offsetWidth; fig.classList.add('tap'); }
      playGif(); armChat();
    },
    pic(el) { const i = +el.dataset.i; if (!picOn(i)) return; D.ou.pic = i; SK().cur = 0; save(); refresh(); },
    wear(el) { const n = +el.dataset.n; if (!skinOwn(n)) return; SK().cur = n; save(); const say = SH().say || {}; if (say.wear) S.say = onm(pick1(say.wear)); refresh(); },
    poke() { const st = stageUL(), sec = (st && st.lines && st.lines.secret) || []; sayTo(sec.length && Math.random() < 0.3 ? pick1(sec) : officerLine(greetKind(), D.me.streak)); },
    dtab(el) { S.dtab = el.dataset.k; refresh(); }, dsort(el) { S.dsort = el.dataset.k; refresh(); }, dsel(el) { S.dsel = el.dataset.id; refresh(); },
    wipe() { if (confirm('2대2 투기장의 전적·조합·상성·균열침공 기록을 모두 지울까요? (리그 데이터는 그대로입니다)')) { const sk = D.ou && D.ou.sk; D = blank(); if (sk) D.ou.sk = sk; save(); refresh(); } },          // 돈 주고 산 사진은 남김
    ofgif(el) { playGif(el.querySelector('img')); },
    cemo(el) { if (typeof DuelChat !== 'undefined') DuelChat.emote(el.dataset.e); },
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
  document.addEventListener('keydown', e => {          // 문자 입력창 · 이름 입력창에서 Enter
    if (e.key !== 'Enter' || e.isComposing) return;
    const id = e.target && e.target.id;
    if (id === 'dlChatIn') { e.preventDefault(); H.csend(); } else if (id === 'dlNameIn') { e.preventDefault(); H.rename(); }
  });
  /* 문자 빠른 입력 버튼 줄: 마우스로 끌어서 옆으로 밀기 · 휠로 가로 스크롤 (터치는 기본 스와이프) */
  let qDrag = null;
  document.addEventListener('pointerdown', e => {
    const q = e.target.closest && e.target.closest('.dl-sms-quick');
    if (q && e.pointerType === 'mouse' && e.button === 0) qDrag = { q, x: e.clientX, l: q.scrollLeft, moved: false };
  });
  document.addEventListener('pointermove', e => {
    if (!qDrag) return; const dx = e.clientX - qDrag.x;
    if (Math.abs(dx) > 4) { qDrag.moved = true; qDrag.q.classList.add('drag'); }
    if (qDrag.moved) qDrag.q.scrollLeft = qDrag.l - dx;
  });
  const qEnd = () => { if (!qDrag) return; const d = qDrag; qDrag = null; d.q.classList.remove('drag'); if (d.moved) { d.q.dataset.moved = '1'; setTimeout(() => { delete d.q.dataset.moved; }, 0); } };
  document.addEventListener('pointerup', qEnd); document.addEventListener('pointercancel', qEnd);
  document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('.dl-sms-quick'); if (q && q.dataset.moved) { e.stopPropagation(); e.preventDefault(); } }, true);          // 끌고 난 뒤에는 버튼이 눌리지 않게
  document.addEventListener('wheel', e => {
    const q = e.target.closest && e.target.closest('.dl-sms-quick');
    if (!q || q.scrollWidth <= q.clientWidth || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    q.scrollLeft += e.deltaY; e.preventDefault();
  }, { passive: false });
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
    if (old.ou && old.ou.name) D.ou.name = old.ou.name;          // 담당관 이름은 초기화해도 유지(문자·해금은 초기화)
    clearTimeout(gifT); gifBusy = false;
    Object.assign(S, { stage: 'lobby', tab: 'hub', enter: true, say: '', res: null, info: null, vs: null, srv: null, teams: null, rk: null, rp: [], rule: null, lv: null, game: 'versus', hit: null, unlocked: [], gifNew: [], aug: null, augs: [[], []] });
    closeAug(); save();
  }
  return { view, after, officerBookHTML, hasNew, reset, get data() { return D; } };
})();


/* ================================================================== */
/* ▼▼ duel-match-chat */
/* ================================================================== */
/* duel-chat.js — 2대2 랭크전 경기 화면의 실시간 채팅 · 담당관 반응 (duel.js 와 불러오는 순서 무관)
   문구 추가: L(선수) · V(관전자) · OFF(담당관: 호감 단계 0 동료·친구 / 1 썸·연인 / 2 깊은 사이 순서의 배열) 에 한 줄씩 넣으면 됩니다 */
const DuelChat = (() => {
  const TPS = () => 1000 / CONFIG.battle.tickMs, pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = {          // 선수 채팅: 이벤트 → { norm 일반 · troll 트롤 · pro 고수 }
    start: { norm: ['ㅎㅇ gl', 'gl hf', '잘 부탁드려요'], troll: ['ㅋㅋ 오늘 컨디션 최악인데?', '내가 캐리함 ㅇㅈ?'], pro: ['gl hf', 'ready'] },
    kill: { norm: ['ㅋㅋ ㄴㅇㅅ', '굿', 'ㅎㅎ 잡았다'], troll: ['ㅋㅋㅋ 이게 되네', '실수로 잡음'], pro: ['ez', 'nice', '정리'] },
    death: { norm: ['ㅠㅠ', '아 실수', '미안'], troll: ['ㅋㅋㅋ 일부러 죽음', '아 렉걸림'], pro: ['nt', '잠깐 정리', '다음 교전 가자'] },
    ult: { norm: ['궁 간다', '궁극기!'], troll: ['궁 눌렀다(의도 아님)', 'ㅋㅋ 이거 뭐누르지'], pro: ['ult', '궁 사용'] },
    lead: { norm: ['앞섰다 ㄱㄱ', '이대로 가자'], troll: ['ㅋㅋ 이기고 있네 이게 맞나'], pro: ['lead 유지', '이대로 정리'] },
    trail: { norm: ['뒤진다 ㅠ', '집중하자'], troll: ['ㅋㅋ 다 내 탓'], pro: ['한 번만 잡으면 역전'] },
    ring: { norm: ['링 좁아진다', '이제 붙어야겠다'], troll: ['ㅋㅋ 벽이 다가온다'], pro: ['링 줄어든다 압박'] },
    ot: { norm: ['연장 ㄷㄷ', '다음 킬이 승부'], troll: ['ㅋㅋㅋ 연장 가즈아'], pro: ['다음 킬 승부'] },
    last: { norm: ['30초 남았다', '막판 집중'], troll: ['ㅋㅋ 시간 왜 이리 빠름'], pro: ['30s'] },
    emo: { norm: ['ㅋㅋ', 'ㅇㅇ', '굿'], troll: ['ㅋㅋㅋㅋ', '뭐함ㅋ'], pro: ['ㅇㅇ'] }
  };
  const V = { start: ['오 시작한다', '누가 이길까'], kill: ['ㄷㄷ', '킬각이다', '미쳤다 ㅋㅋ'], death: ['아 아깝다', 'ㅠㅠ'], streak: ['연속킬 ㄷㄷㄷ', '이거 못 막는데?'], lead: ['역전이다!', '흐름 넘어갔다'], ot: ['연장 간다!!', '손에 땀 ㄷㄷ'] };
  const VN = ['관전러', '지나가던사람', '랭크구경꾼', 'GG장인', '새벽관전'];
  const OFF = {          // 담당관 반응: 이벤트 → [단계0, 단계1, 단계2] 각 문구 배열
    start: [['준비됐으면 시작해요. 응원할게요!', '좋은 경기 부탁드려요.'], ['긴장되죠? 나도 떨려요… 잘해요!', '옆에서 지켜볼게요. 파이팅!'], ['자기, 편하게 해요. 이겨도 져도 내 편이에요.', '자기 멋진 모습 기대할게요.']],
    kill: [['좋아요! 한 점 가져왔어요.', '깔끔한 킬이에요.'], ['와, 멋져요! 방금 심장 뛰었어요.', '그 손놀림… 반할 뻔했어요.'], ['역시 자기야! 지금 달려가서 안아주고 싶어요.', '킬 하나에 내 심장이 두 번 뛰었어요.']],
    death: [['괜찮아요, 곧 부활해요.', '아쉽지만 다시 가요.'], ['괜찮아요! 금방 돌아올 거죠?', '속상해하지 마요. 나 여기 있어요.'], ['괜찮아, 자기. 부활하면 내가 응원해줄게요.', '잠깐 쉬었다 와요. 기다릴게요.']],
    streak: [['연속 킬이네요! 기록 갱신 중이에요.', '불붙었어요!'], ['멈추지 마요! 지금 너무 멋있어요!', '대박… 계속 그렇게 해줘요.'], ['자기 오늘 반칙이에요. 너무 멋있잖아요.', '이 기세면 오늘 밤엔 내가 소원 들어줄게요.']],
    lead: [['앞서고 있어요. 이대로 가요.', '점수 앞섰어요! 집중!'], ['우리가 앞서요! 이대로 이기자요!', '좋아요, 흐름 탔어요!'], ['앞서가고 있어요, 자기! 조금만 더!', '이기면 오늘은 내가 소원 들어줄게요.']],
    trail: [['뒤처졌어요. 침착하게 가요.', '아직 시간 충분해요.'], ['괜찮아요, 따라잡을 수 있어요!', '나 믿고 힘내요!'], ['괜찮아, 자기라면 뒤집을 수 있어요.', '조금만 더 힘내줘요. 지켜보고 있어요.']],
    ult: [['궁극기네요! 타이밍 좋아요.', '결정적인 한 방이에요.'], ['와, 궁극기! 멋져요!', '그거 터뜨릴 때 제일 멋있어요.'], ['궁극기 쓰는 자기 모습, 진짜 최고예요.', '가요, 자기! 다 쓸어버려요!']],
    ot: [['연장이에요! 다음 킬이 승부를 가려요.', '마지막 집중해요!'], ['연장이라니… 심장 터질 것 같아요!', '끝까지 같이 가요!'], ['연장이야, 자기! 숨도 못 쉬겠어요.', '이기든 지든 자기는 내 영웅이에요.']],
    last: [['30초 남았어요!', '막판이에요, 집중!'], ['30초! 끝까지 힘내요!', '조금만 더요, 파이팅!'], ['30초 남았어요, 자기! 힘내요!', '마지막까지 눈 떼지 않을게요.']],
    emo: [['채팅 봤어요. 응원 고마워요.', '분위기 좋네요.'], ['나한테 하는 거예요? 후후, 고마워요.', '그런 거 보내면 더 힘나요.'], ['귀엽게 굴지 마요, 집중 못 해요.', '자기가 보내면 뭐든 좋아요.']]
  };
  const MOOD = { start: '😊', kill: ['😆', '😍', '🥰'], death: ['😢', '🥺', '🥺'], lead: ['😊', '😍', '🥰'], trail: ['😟', '😥', '🥺'], ult: '🤩', streak: '🔥', ot: '😮', last: '😬', emo: ['😊', '😘', '💕'] };
  let st = null;

  const persona = p => (p.flag === 'troll' ? 'troll' : p.flag === 'genius' || p.grade === 'S' ? 'pro' : 'norm');
  const msgHTML = m => (m.w === 'sys' ? `<div class="dc-m sys">${esc(m.text)}</div>` : `<div class="dc-m ${m.w === 'v' ? 'v' : 't' + m.team}"><b>${m.grade ? `<i class="dc-g">${m.grade}</i>` : ''}${esc(m.nick)}</b>${esc(m.text)}</div>`);
  function add(m) {
    st.log.push(m); if (st.log.length > 60) st.log.shift();
    const el = document.getElementById('dcLog'); if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    el.insertAdjacentHTML('beforeend', msgHTML(m)); while (el.children.length > 60) el.firstChild.remove();
    if (near) el.scrollTop = el.scrollHeight;
  }
  function later(ms, m) { const s = st; if (!s) return; const n = performance.now(); s.recent = s.recent.filter(t => n - t < 4000); if (s.recent.length >= 6) return; s.recent.push(n); setTimeout(() => { if (st === s && !s.over) add(m); }, ms); }
  const say = (p, kind, prob, ms) => { if (!p || Math.random() > prob) return; const set = L[kind], t = p.team; later(ms + Math.random() * 500, { w: 'p', team: t, nick: p.nick, grade: p.grade, text: pick(set[persona(p)] || set.norm) }); };
  const view = (kind, prob, ms) => { if (Math.random() > prob) return; later(ms + Math.random() * 600, { w: 'v', nick: pick(VN), text: pick(V[kind]) }); };
  const sys = text => later(0, { w: 'sys', text });
  function off(kind, force) {          // 담당관 반응(너무 자주 바뀌지 않게 간격 유지)
    const n = performance.now(); if (!st || (!force && n - st.offAt < 3500)) return; st.offAt = n;
    const pool = OFF[kind] && OFF[kind][st.tier]; if (!pool) return; const mo = MOOD[kind];
    st.say = pick(pool); st.mood = Array.isArray(mo) ? mo[st.tier] : mo;
    const a = document.getElementById('dcSay'), b = document.getElementById('dcMood'), f = document.getElementById('dcFig');
    if (a) { a.textContent = st.say; a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); }
    if (b) b.textContent = st.mood; if (f) { f.classList.remove('rx'); void f.offsetWidth; f.classList.add('rx'); }
  }
  const who = u => { const i = parseInt(String(u.id).split('-')[1], 10) || 0, p = st.pl[u.team] && st.pl[u.team][i]; return p ? Object.assign({ team: u.team }, p) : null; };
  const mate = u => { const i = parseInt(String(u.id).split('-')[1], 10) || 0, p = st.pl[u.team] && st.pl[u.team][1 - i]; return p ? Object.assign({ team: u.team }, p) : null; };

  function start(ctx) {
    st = { pl: ctx.players, tier: ctx.stage < 3 ? 0 : ctx.stage < 6 ? 1 : 2, log: [], u: {}, recent: [], lead: -1, offAt: 0, say: '', mood: '😊', t0: false, ring: false, ot: false, marks: {}, over: false };
    const el = document.getElementById('dcLog'); if (el) el.innerHTML = '';
    st.say = pick(OFF.start[st.tier]); st.mood = MOOD.start;
    const a = document.getElementById('dcSay'), b = document.getElementById('dcMood'); if (a) a.textContent = st.say; if (b) b.textContent = st.mood;
  }
  function frame(b) {
    if (!st || st.over) return; const ev = [], K = [0, 0];
    b.units.forEach(u => {
      if (u.team > 1 || u.struct) return; const k = u.kills || 0, d = u.deaths || 0, ul = u.ultN || 0, p = st.u[u.id] || (st.u[u.id] = { k, d, ul, run: 0 }); K[u.team] += k;
      if (k > p.k) { p.run += k - p.k; ev.push({ t: 'kill', u, n: p.run }); p.k = k; }
      if (d > p.d) { p.run = 0; ev.push({ t: 'death', u }); p.d = d; }
      if (ul > p.ul) { ev.push({ t: 'ult', u }); p.ul = ul; }
    });
    if (!st.t0 && b.t > 30) { st.t0 = true; say(st.pl[0][0] && Object.assign({ team: 0 }, st.pl[0][0]), 'start', 0.9, 200); say(Object.assign({ team: 1 }, st.pl[1][Math.round(Math.random())] || st.pl[1][0]), 'start', 0.7, 900); view('start', 0.7, 1500); off('start', true); }
    ev.forEach(e => {
      const p = who(e.u), mine = e.u.team === 0;
      if (e.t === 'kill') {
        say(p, 'kill', 0.5, 500); say(mate(e.u), 'emo', 0.25, 1100); view('kill', 0.4, 900);
        if (e.n >= 3) { view('streak', 0.8, 700); if (mine) off('streak'); } else if (mine) off('kill');
      } else if (e.t === 'death') { say(p, 'death', 0.55, 600); if (mine) off('death'); view('death', 0.15, 1000); }
      else if (e.t === 'ult') { say(p, 'ult', 0.35, 250); if (mine) off('ult'); }
    });
    const lead = K[0] > K[1] ? 0 : K[1] > K[0] ? 1 : -1;
    if (lead !== st.lead && lead >= 0 && (K[0] + K[1] > 0)) {
      const t = lead, p0 = st.pl[t][Math.round(Math.random())] || st.pl[t][0], p1 = st.pl[1 - t][Math.round(Math.random())] || st.pl[1 - t][0];
      say(Object.assign({ team: t }, p0), 'lead', 0.6, 900); say(Object.assign({ team: 1 - t }, p1), 'trail', 0.5, 1300); view('lead', 0.6, 800);
      off(t === 0 ? 'lead' : 'trail');
    }
    st.lead = lead;
    const left = Math.ceil((b.duelMax - b.t) / TPS());
    if (left <= 30 && left > 0 && !st.marks.l30) { st.marks.l30 = 1; sys('남은 시간 30초'); say(Object.assign({ team: 0 }, st.pl[0][Math.round(Math.random())] || st.pl[0][0]), 'last', 0.6, 400); off('last'); }
    const rs = (b.rule && b.rule.ring && b.rule.ring.start) || (CONFIG.duel && CONFIG.duel.ring && CONFIG.duel.ring.start) || 0;
    if (rs && !st.ring && b.t >= rs) { st.ring = true; sys('경기장이 좁아지기 시작합니다'); say(Object.assign({ team: 1 }, st.pl[1][Math.round(Math.random())] || st.pl[1][0]), 'ring', 0.6, 800); }
    if (b.ot && !st.ot) { st.ot = true; sys('연장전 — 다음 킬을 낸 팀이 승리'); say(Object.assign({ team: 0 }, st.pl[0][0]), 'ot', 0.8, 500); view('ot', 0.8, 900); off('ot', true); }
  }
  function emote(e) {          // 내 이모티콘: 동료·담당관이 가끔 반응
    if (!st || st.over) return; const me = st.pl[0][0]; add({ w: 'p', team: 0, nick: me.nick, grade: me.grade, text: e });
    say(Object.assign({ team: 0 }, st.pl[0][1] || me), 'emo', 0.6, 700); if (Math.random() < 0.8) off('emo', true);
  }
  const stop = () => { if (st) st.over = true; };
  const chatHTML = () => `<aside class="dl-chat glass"><header><b>실시간 채팅</b><small>LIVE</small></header><div class="dc-log" id="dcLog">${st ? st.log.map(msgHTML).join('') : ''}</div><div class="dc-emo">${['👍', '🔥', '😂', '😭'].map(e => `<button type="button" data-duel="cemo" data-e="${e}">${e}</button>`).join('')}</div></aside>`;
  const officerHTML = o => `<aside class="dl-offi glass"><div class="dl-of-fig" id="dcFig" data-duel="ofgif" title="${o.gif ? '누르면 GIF 재생' : ''}"><img src="${esc(o.pic)}" alt="" onerror="this.hidden=true"><b class="dl-of-name">${esc(o.name)}</b>${o.gif ? '<em class="dl-of-gif">🎞 GIF</em>' : ''}<i class="dl-of-mood" id="dcMood">${st ? st.mood : '😊'}</i><div class="dl-of-say" id="dcSay">${esc(st ? st.say : '')}</div></div></aside>`;
  return { start, frame, emote, stop, chatHTML, officerHTML };
})();

