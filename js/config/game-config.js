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
