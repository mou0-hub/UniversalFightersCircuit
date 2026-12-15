/* ================================================================== */
/* olympics.js — 올림픽(3시즌마다) · 국가대표 소집 · 메달/보상 · 명예의 전당 · 선수 은퇴
   state: G.olympics(대회) · G.oly(대표팀 편성) · G.olym(영구 기록: 메달·보상·역대) · G.hof(역대 우승) · G.retired(은퇴)
   올림픽 시즌에는 정규리그/국제대회가 없고, 대표팀 라인업이 G.club.lineup 으로 바뀌었다가(원래 라인업은 G.oly.stash) 대회가 끝나면 복구됩니다. */

CONFIG.olympics = {
  every: 3,
  minMerit: { easy: 0, normal: 20, hard: 45, master: 70 },        // 감독 평가 점수에 따라 제안받는 국가 등급
  size: 5,                                  // 올림픽은 5대5 (한 팀 출전 인원)
  ringD: 300,                               // 올림픽 원형 경기장 지름 (3대3 리그는 230)
  candMax: 10, squadMax: 7,                 // 후보 10명 중 7명 소집 → 5명 출전
  /* 밴픽 순서: 밴 1(양팀) → 픽 2씩 → 밴 1(양팀) → 픽 3씩 = 팀당 밴 2 · 픽 5. A = 먼저 시작하는 팀 */
  draft: { order: ['A:ban', 'B:ban', 'A:pick', 'B:pick', 'B:pick', 'A:pick', 'B:ban', 'A:ban', 'B:pick', 'A:pick', 'A:pick', 'B:pick', 'B:pick', 'A:pick'] },
  date: [6, 10, 4],                         // 월(0=1월), 시작일, 라운드 간격(일)
  img: { open: 'img/olympics/opening.png', openM: 'img/olympics/opening_m.png', banner: 'img/olympics/banner.png', bannerM: 'img/olympics/banner_m.png', country: 'img/olympics/country/{code}.png' },
  rewards: {
    gold:   { label: '금메달', icon: '🥇', cap: 0.06, prize: 3.0, rep: 6, items: ['still_gold', 'gif_gold', 'lines_gold'] },
    silver: { label: '은메달', icon: '🥈', cap: 0.03, prize: 1.5, rep: 3, items: ['still_silver', 'lines_silver'] },
    bronze: { label: '동메달', icon: '🥉', cap: 0.015, prize: 0.8, rep: 1, items: ['lines_bronze'] },
    none:   { label: '참가', icon: '🎽', cap: 0, prize: 0.2, rep: 0, items: [] }
  },
  /* 보상 아이템: 이미지 파일은 직접 넣으세요 (없으면 기본 매니저 사진이 그대로 보입니다) */
  items: {
    still_gold:   { type: 'still', name: '금메달 기념 매니저 사진', src: 'img/manager/olympic_gold.png' },
    still_silver: { type: 'still', name: '은메달 기념 매니저 사진', src: 'img/manager/olympic_silver.png' },
    gif_gold:     { type: 'gif', name: '금메달 세리머니 GIF', src: 'img/manager/olympic_gold.gif' },
    lines_gold:   { type: 'lines', name: '금메달 특별 대사', desc: '얼굴·가슴·평상시 대사 묶음 (조금 야한 장난기)' },
    lines_silver: { type: 'lines', name: '은메달 특별 대사', desc: '아쉬움 섞인 응석 대사 묶음' },
    lines_bronze: { type: 'lines', name: '동메달 특별 대사', desc: '수줍은 칭찬 대사 묶음' }
  },
  /* 올림픽 전용 대사: 매니저 마스코트(face/faceMany/chest/chestMad/body/idle)에 해금되면 자동으로 섞입니다 */
  lines: {
    lines_gold: {
      face: ['금메달 감독님… 오늘은 제가 먼저 안겨도 돼요? 메달보다 감독님 품이 더 따뜻해요.', '쓰다듬는 손길이 금메달보다 무거워요… 아, 기분 좋은 쪽으로요 ♥', '우승 포상으로 뽀뽀 한 번? …농담이에요. 반은요.'],
      faceMany: ['자꾸 이러시면 시상대에서 내려와야 하잖아요… 얼굴 달아올라서요.', '이러다 저 녹아요, 금메달처럼 반짝이다가 녹는다고요!'],
      chest: ['꺄앗! 메달 목에 걸어주실 땐 그렇게 닿으면 안 돼요… 알면서 그러시죠?', '그, 그쪽은 시상식 순서에 없어요! …하지만 감독님이라면 특별 시상은 생각해 볼게요.', '으읏… 우승한 날엔 심장이 너무 빨리 뛰어서 더 부끄러워요 ///'],
      chestMad: ['금메달 감독님이라고 다 허락되는 건 아니에요! …오늘 밤 설명 들으러 오세요, 따로.'],
      body: ['올림픽 챔피언 곁에 있으니 저까지 반짝이는 기분이에요!', '오늘은 제가 어깨 주물러 드릴까요? 올림픽 수고비로요~'],
      idle: ['시상대 위 감독님 모습, 몇 번이고 돌려봤어요. 솔직히 너무 멋있어서 잠을 못 잤어요.', '금메달은 반짝이지만 제 눈엔 감독님이 더 반짝여요. 오글거려도 진심이에요.']
    },
    lines_silver: {
      face: ['은메달도 충분히 멋져요. 아쉬운 만큼 제가 더 응석 부려도 되죠?', '다음엔 금이에요. 그때까지 제 머리는 감독님이 맡아주세요~'],
      chest: ['앗, 위로해 주는 건 좋은데 거긴 반칙이에요! 얼굴 빨개졌잖아요…'],
      idle: ['결승에서 아깝게 졌어도, 저는 끝까지 감독님 편이었어요. 오늘 저녁은 제가 살게요… 둘이서만요.']
    },
    lines_bronze: {
      face: ['동메달도 메달이에요! 칭찬 한 번만 더 해주세요, 헤헤.'],
      chest: ['그, 그건 메달 수여식이 아니라구요! 부끄러워요 ///'],
      idle: ['메달 목에 걸린 감독님… 괜히 시선이 자꾸 가요. 이상하죠?']
    }
  },
  missions: [
    { id: 'qual', name: '조별리그 통과', prize: 0.3 },
    { id: 'sweep', name: '조별리그 전승', prize: 0.5 },
    { id: 'final', name: '결승 진출', prize: 0.8 },
    { id: 'clean', name: '무실세트 우승', prize: 1.5 }
  ]
};

CONFIG.trophies.olympics = { name: '올림픽 금메달', icon: '🥇' };
CONFIG.league.bestOf.olympics = { 16: 3, 8: 3, 4: 3, 2: 5 };      // 조별리그 단판 → 16강·8강·4강 BO3 → 결승 BO5
CONFIG.nav.olympics = '올림픽';
CONFIG.challenges.push(
  { id: 'oly_play', icon: '🎽', type: 'olyPlay', desc: n => `올림픽 ${n}회 출전`, tiers: [{ n: 1, id: 'oly_play_1', name: '국가대표 감독', reward: 1500 }, { n: 3, name: '올림픽 단골', reward: 5000 }, { n: 5, name: '올림픽 베테랑', reward: 12000 }] },
  { id: 'oly_medal', icon: '🏅', type: 'medals', desc: n => `올림픽 메달 ${n}개`, tiers: [{ n: 1, id: 'oly_medal_1', name: '메달리스트', reward: 3000 }, { n: 3, name: '메달 수집가', reward: 9000 }, { n: 5, name: '올림픽의 전설', reward: 20000 }] },
  { id: 'oly_gold', icon: '🥇', type: 'trophy', k: 'olympics', desc: n => `올림픽 금메달 ${n}개`, tiers: [{ n: 1, id: 'oly_gold_1', name: '올림픽 챔피언', reward: 8000 }, { n: 2, name: '올림픽 2연패급', reward: 20000 }, { n: 3, name: '올림픽 지배자', reward: 40000 }] }
);

const Olympics = (() => {
  const O = () => CONFIG.olympics;
  const { shuffle } = Util;
  let tab = 'bracket';
  const flag = n => Countries.flag(n), natName = n => Countries.name(n);
  const natOf = (G, id) => (id === 'player' ? (G.oly && G.oly.nation) || G.leagueId : String(id).replace('oly:', ''));
  const lab = (G, id) => `${flag(natOf(G, id))} ${League.name(G, id)}`;
  const meta = G => (G.olym = G.olym || { medals: [], history: [], capBonus: 0, items: [], eq: {}, ms: {} });
  const isYear = G => G.season % O().every === 0;
  const nextYearSeason = G => (isYear(G) && G.phase !== 'olympics' && G.phase !== 'seasonEnd' ? G.season : (Math.floor(G.season / O().every) + 1) * O().every);
  const teamName = G => natName(G.oly && G.oly.nation) + ' 국가대표';
  const capBonus = G => (G.olym && G.olym.capBonus) || 0;
  const bgs = (d, m) => `<div class="oly-bgw"><img class="d" src="${d}" alt="" onerror="this.remove()"><img class="m" src="${m}" alt="" onerror="this.parentNode.classList.add('nom');this.remove()"></div>`;

  /* ---------- 5대5 규칙 · 올림픽 경기장 ----------
     올림픽 경기(밴픽 시작 = Draft.create)부터 CONFIG.battle 의 맵·크기를 올림픽 경기장으로 바꾸고, 올림픽이 아니면 원래대로 되돌립니다.
     맵 모양은 아래 arenaDef() 만 고치세요. (스폰 5곳 · 장애물 · 도로 · 공원 · 회복장치 · 제출 지점 · 중앙 구역) */
  const active = G => !!G && G.phase === 'olympics' && !!G.oly;
  let base = null;
  function arenaDef() {
    const R = buildRingMap(O().ringD, O().size);      // config.js 의 원형 맵 생성기 (5대5 는 더 큰 원 + 더 많은 몬스터)
    return { arena: R.arena, maxTicks: 3600, aggro: 30, map: { ...R.map, theme: 'olympic', sudden: { ...R.map.sudden, kinds: [...(R.map.sudden.kinds || []), 'olympics'] } } };
  }
  function sync(G) {
    const on = active(G), B = CONFIG.battle;
    if (on && !base) { base = { arena: B.arena, map: B.map, maxTicks: B.maxTicks, aggro: B.aggro }; Object.assign(B, arenaDef()); }
    else if (!on && base) { Object.assign(B, base); base = null; }
  }
  /* 밴픽 규칙: 올림픽이면 { size, order }, 아니면 null (Draft.create · League.fearlessOf 가 부릅니다) */
  function draftRule() {
    const G = typeof Game !== 'undefined' ? Game.G : null; sync(G);
    return active(G) ? { size: O().size, order: O().draft.order } : null;
  }

  /* ---------- 대표팀 후보 / 국가 팀 ---------- */
  const diffOf = n => Countries.diff(n);
  function genNational(G, nat) {
    const n = O().size, ps = Array.from({ length: n + 1 }, () => Pros.gen(G, Pros.mixGrade(diffOf(nat)), { lg: G.leagueId, nation: nat }));
    ps.sort((a, b) => b.ovr - a.ovr); Pros.remove(G, ps[n].id);
    ps.slice(0, n).forEach(p => { p.team = 'oly:' + nat; p.oly = 1; p.form = 45 + Math.floor(Math.random() * 45); p.mental = 55 + Math.floor(Math.random() * 40); });
    return ps.slice(0, n).map(p => p.id);
  }
  function candidates(G, nat) {
    const by = Pros.state(G).by, taken = new Set();
    Object.values(G.ext || {}).forEach(t => (t.pros || []).forEach(id => taken.add(id)));
    let list = Object.values(by).filter(p => p && p.nation === nat && !taken.has(p.id) && !p.god).sort((a, b) => b.ovr - a.ovr).slice(0, O().candMax);
    while (list.length < O().candMax) { const p = Pros.gen(G, Pros.mixGrade(diffOf(nat)), { lg: G.leagueId, nation: nat }); p.team = null; p.oly = 1; list.push(p); }
    return list.sort((a, b) => b.ovr - a.ovr).map(p => p.id);
  }
  function autoSquad(G) {
    const o = G.oly, ps = o.cands.map(id => Pros.get(G, id)).filter(Boolean).sort((a, b) => b.ovr - a.ovr);
    o.squad = ps.slice(0, O().squadMax).map(p => p.id); G.club.lineup = o.squad.slice(0, O().size);
  }
  const clubOf = (G, p) => (p.team === 'player' ? '내 구단' : p.team && G.league && G.league.teams.some(t => t.id === p.team) ? League.name(G, p.team) : 'FA');

  /* ---------- 개막 전: 감독직 제안 (League.newSeason 끝에서 호출) ---------- */
  function makeOffers(G) {
    const m = G.lastMerit != null ? G.lastMerit : (G.rep && G.rep.v) || 50, n = m < 25 ? 3 : m < 45 ? 4 : m < 65 ? 5 : m < 80 ? 6 : 7, tier = d => ['easy', 'normal', 'hard', 'master'].indexOf(d) + 1;
    const ok = Countries.list.filter(c => m >= O().minMerit[c.diff]), pool = (ok.length >= n ? ok : Countries.list.filter(c => c.diff === 'easy').concat(ok));
    const sc = c => tier(c.diff) * (0.4 + m / 60) + Math.random() * 2.2;
    const out = [...new Set(pool)].sort((a, b) => sc(b) - sc(a)).slice(0, n).sort((a, b) => tier(b.diff) - tier(a.diff));
    return out.map(c => c.code);
  }
  function begin(G) {
    G.phase = 'olyPre'; G.playoff = G.msi = G.worlds = null; G.ext = {};
    G.club.ownerGoal = null; G.club.extraGoals = [];
    ['ai0', 'ai1', 'ai2', 'ai3', 'ai4'].forEach(id => { if (G.league.standings[id]) G.league.standings[id].pts = 1; });   // 순위 중립(중위권)
    G.oly = { season: G.season, nation: null, offers: makeOffers(G), pools: {}, cands: [], squad: [], stash: null };
    G.oly.offers.forEach(c => { G.oly.pools[c] = candidates(G, c); });
    applyLines(G);
  }
  /* 제안 받은 국가 중 하나를 선택 → 대회 개막 */
  function start(G, nat) {
    const o = G.oly; if (!o || !o.offers.includes(nat)) return false;
    Object.keys(o.pools).forEach(c => { if (c !== nat) o.pools[c].forEach(id => { const p = Pros.get(G, id); if (p && p.oly) Pros.remove(G, id); }); });
    o.nation = nat; o.cands = o.pools[nat]; o.pools = {}; o.offers = [nat];
    const seeds = [], rk = n => ['easy', 'normal', 'hard', 'master'].indexOf(diffOf(n));
    Countries.list.forEach(c => {
      if (c.code === nat) { seeds.push('player'); return; }
      const id = 'oly:' + c.code;
      G.ext[id] = { id, name: c.name + ' 국가대표', fav: Draft.favorites(CONFIG.league.aiFavorites), level: c.diff, lg: c.code, nation: c.code, pros: genNational(G, c.code) };
      seeds.push(id);
    });
    seeds.sort((a, b) => rk(natOf(G, b)) - rk(natOf(G, a)) || Math.random() - 0.5);
    o.stash = G.club.lineup.slice(); autoSquad(G);
    G.phase = 'olympics';
    G.olympics = League.createGroupTour(G, 'olympics', '올림픽', seeds, 8);
    League.tourStart(G, G.olympics);
    return true;
  }

  /* ---------- 종료 ---------- */
  function snapTeam(G, id) {
    const ids = id === 'player' ? G.club.lineup.filter(Boolean) : (League.team(G, id).pros || []);
    return ids.map(i => Pros.get(G, i)).filter(Boolean).map(p => ({ nick: p.nick, real: p.real, nation: p.nation, role: p.role, ovr: p.ovr, grade: p.grade, age: p.age }));
  }
  function recordChamp(G, kind, id) {
    if (!id) return;
    const k = kind === 'playoff' ? 'league' : kind, t = League.team(G, id);
    (G.hof = G.hof || []).push({ s: G.season, y: League.yearOf(G), k, lg: id === 'player' ? G.leagueId : (t.lg || G.leagueId), team: k === 'olympics' ? natName(natOf(G, id)) : League.name(G, id), mine: id === 'player', pl: snapTeam(G, id) });
    if (G.hof.length > 400) G.hof.shift();
  }
  const prizeBase = G => { const o = CONFIG.club.owner; return Math.round(o.base * (o.leagueMul[League.lgOf(G).diff] || 1) / 10) * 10; };
  function finish(Gm, notes) {
    const G = Gm.G, t = G.olympics, M = meta(G), last = t.rounds[t.rounds.length - 1][0], semi = t.rounds[t.rounds.length - 2] || [];
    const gold = t.champion, silver = last.a === gold ? last.b : last.a, bronze = semi.map(m => (m.winner === m.a ? m.b : m.a)).filter(Boolean);
    const my = gold === 'player' ? 'gold' : silver === 'player' ? 'silver' : bronze.includes('player') ? 'bronze' : 'none';
    const R = O().rewards[my], text = Gm.tourText(t);
    recordChamp(G, 'olympics', gold);
    M.history.push({ s: G.season, y: League.yearOf(G), gold: lab(G, gold), silver: lab(G, silver), bronze: bronze.map(b => lab(G, b)), my, text, nation: natOf(G, 'player') });
    notes.push(`🏟 올림픽 결과 — 금 ${lab(G, gold)} · 은 ${lab(G, silver)} · 동 ${bronze.map(b => lab(G, b)).join(', ')}`);
    const pay = Math.round(prizeBase(G) * R.prize / 10) * 10; G.club.funds += pay; notes.push(`💰 올림픽 ${R.label} 보상금 +${Pros.money(pay)}`);
    if (R.rep && typeof News !== 'undefined' && News.shiftRep) News.shiftRep(G, R.rep, '올림픽 메달');
    if (my !== 'none') {
      M.medals.push({ medal: my, s: G.season, y: League.yearOf(G), nation: natOf(G, 'player'), pl: snapTeam(G, 'player') });
      M.capBonus = +(M.capBonus + R.cap).toFixed(4);
      notes.push(`${R.icon} 올림픽 ${R.label}! 셀러리캡 상한이 영구적으로 +${(R.cap * 100).toFixed(1)}% (어느 구단에서도 유지)`);
      R.items.forEach(id => { if (!M.items.includes(id)) { M.items.push(id); notes.push(`🎁 보상 해금: ${O().items[id].name}`); } });
      if (my === 'gold') { G.trophies.push({ k: 'olympics', lg: G.leagueId, season: G.season, team: G.teamName }); Sound.play('win'); }
    }
    const row = League.groupTable(t).flat().find(r => r.id === 'player'), inKo = t.rounds.slice(t.gCount);
    const mine = inKo.flat().filter(m => m.a === 'player' || m.b === 'player'), side = m => (m.a === 'player' ? 0 : 1);
    const done = { qual: !!(t.qual && t.qual.includes('player')), sweep: !!(row && row.l === 0 && row.w >= 3), final: last.a === 'player' || last.b === 'player', clean: my === 'gold' && mine.every(m => m.wins[1 - side(m)] === 0) };
    O().missions.forEach(ms => { if (!done[ms.id]) return; const v = Math.round(prizeBase(G) * ms.prize / 10) * 10; G.club.funds += v; M.ms[ms.id] = (M.ms[ms.id] || 0) + 1; notes.push(`🎯 올림픽 미션 「${ms.name}」 달성 +${Pros.money(v)}`); });
    const stash = G.oly.stash; G.oly = null; sync(G);      // 경기장 원래대로
    G.club.lineup = stash.map(id => (id && G.club.roster.includes(id) ? id : null)); Club.ensureRoster(G);
    G.summary = null; applyLines(G);
    Club.checkChallenges(G).forEach(c => UI.toast(`🏅 도전과제 달성: ${c.name}`, 'good'));
    return my;
  }

  /* ---------- 매니저 보상: 사진/GIF/대사 ---------- */
  const applied = new Set();
  function applyLines(G) {
    const M = G && G.olym; if (!M || !CONFIG.mascot) return;
    M.items.forEach(id => {
      const pack = O().lines[id]; if (!pack || applied.has(id)) return; applied.add(id);
      Object.keys(pack).forEach(k => { CONFIG.mascot[k] = (CONFIG.mascot[k] || []).concat(pack[k]); });
    });
  }
  function look(G) {
    const M = G && G.olym, e = (M && M.eq) || {}, I = O().items, still = e.still && M.items.includes(e.still) ? I[e.still] : null, gif = e.gif && M.items.includes(e.gif) ? I[e.gif] : null;
    return { still: still ? still.src : '', gif: gif ? gif.src : '' };
  }

  /* ---------- 은퇴 ---------- */
  function retireRun(G, ros) {
    const out = [], R = (G.retired = G.retired || []);
    for (let i = ros.length - 1; i >= 0; i--) {
      const p = ros[i]; if (p.god || p.age < 31) continue;
      let c = Math.min(0.95, 0.12 * (p.age - 30)); if (p.ovr >= 85) c *= 0.6; if (p.age >= 40) c = 1;
      if (Math.random() >= c) continue;
      const titles = (G.hof || []).filter(h => h.pl.some(x => x.real === p.real && x.nation === p.nation)).length;
      R.push({ nick: p.nick, real: p.real, nation: p.nation, role: p.role, age: p.age, ovr: p.ovr, grade: p.grade, s: G.season, y: League.yearOf(G), titles });
      G.club.roster = G.club.roster.filter(x => x !== p.id); G.club.lineup = G.club.lineup.map(x => (x === p.id ? null : x)); p.team = null; ros.splice(i, 1);
      out.push(`👋 ${p.nick}(${p.real}, ${p.age}세) 선수가 은퇴했습니다.${titles ? ` 우승 ${titles}회의 커리어` : ''}`);
    }
    if (R.length > 200) R.splice(0, R.length - 200);
    return out;
  }

  /* ---------- 화면 ---------- */
  const rings = '<i class="oly-rings"><u></u><u></u><u></u><u></u><u></u></i>';
  /* 대표팀 후보 카드: 구단 선수단과 같은 카드(ProUI.card) — 카드를 누르면 세부 능력치가 보입니다 */
  function proCard(G, p, o) {
    const on = o.squad.includes(p.id), slot = G.club.lineup.indexOf(p.id), n = O().size;
    const sl = Array.from({ length: n }, (_, i) => `<button class="oly-slot ${slot === i ? 'on' : ''}" data-act="olySlot" data-id="${p.id}" data-slot="${i}" ${on ? '' : 'disabled'} title="${i + 1}번 슬롯에 배치">${i + 1}</button>`).join('');
    const acts = `<div class="oly-btns"><button class="btn small ${on ? 'primary' : ''}" data-act="olyCall" data-id="${p.id}">${on ? '소집됨' : '차출'}</button><span class="oly-slots">${sl}</span></div>`;
    return `<div class="oly-cardw ${on ? 'in' : ''}"><div class="oly-from">${clubOf(G, p)}</div>${ProUI.card(p, acts, { scope: 'oly' })}</div>`;
  }
  function squadHTML(G) {
    const o = G.oly; if (!o) return '<p class="empty">대표팀 편성은 올림픽 기간에 열립니다.</p>';
    const n = O().size, ps = o.cands.map(id => Pros.get(G, id)).filter(Boolean), ln = G.club.lineup.map(id => Pros.get(G, id));
    return `<div class="glass panel"><h3>${flag(o.nation)} ${teamName(G)} 선발 라인업 <small>${n}대${n}</small></h3><div class="oly-lineup" style="grid-template-columns:repeat(${n},1fr)">${Array.from({ length: n }, (_, i) => `<div class="oly-lu ${ln[i] ? 'on' : ''}">${ln[i] ? `<small>${i + 1}번 · ${flag(ln[i].nation)}</small><b>${ln[i].nick}</b><em>${ln[i].grade} ${ln[i].ovr}</em>` : `<small>${i + 1}번</small><b>비어 있음</b>`}</div>`).join('')}</div>
      <p class="note">후보 ${ps.length}명 중 ${O().squadMax}명을 소집(차출)하고, 소집된 선수 중 ${n}명을 1~${n}번 슬롯에 배치하세요. 선수 카드를 누르면 세부 능력치가 보입니다. 경기 사이에 언제든 교체할 수 있고, 내 구단 선수도 차출되며, 대회가 끝나면 원래 라인업으로 돌아갑니다.</p>
      <div class="oly-tools"><button class="btn small" data-act="olyAuto">⚡ 자동 편성</button><span class="note">소집 ${o.squad.length}/${O().squadMax}</span></div></div>
      <div class="glass panel"><h3>대표팀 후보</h3><div class="oly-cands">${ps.map(p => proCard(G, p, o)).join('')}</div></div>`;
  }
  /* 밴픽 규칙 안내 칩: 밴 1 → 픽 2 → 밴 1 → 픽 3 */
  function ruleHTML() {
    const ph = []; O().draft.order.forEach(t => { const k = t.split(':')[1], l = ph[ph.length - 1]; if (l && l.k === k) l.n++; else ph.push({ k, n: 1 }); });
    return `<div class="oly-rule">${ph.map(p => `<span class="oly-ph ${p.k}"><b>${p.k === 'ban' ? '밴' : '픽'} ${p.n / 2}</b><small>${p.k === 'ban' ? '양 팀 1개씩' : '번갈아 ' + p.n / 2 + '명씩'}</small></span>`).join('<i>→</i>')}</div>`;
  }
  function bracketHTML(G) {
    const t = G.olympics; if (!t) return '';
    const tb = League.groupTable(t);
    const groups = tb.map((g, gi) => `<div class="oly-grp ${g.some(r => r.id === 'player') ? 'mine' : ''}"><h4>${'ABCDEFGH'[gi]}조</h4><table class="tbl small"><thead><tr><th>팀</th><th>승</th><th>패</th><th>득실</th></tr></thead><tbody>${g.map((r, i) => `<tr class="${r.id === 'player' ? 'me' : ''} ${i < 2 ? 'adv' : ''}"><td class="tn">${lab(G, r.id)}</td><td>${r.w}</td><td>${r.l}</td><td>${r.diff}</td></tr>`).join('')}</tbody></table></div>`).join('');
    const ko = t.rounds.slice(t.gCount).map((rd, i) => `<div class="oly-rd"><h4>${League.roundName(t, t.gCount + i)}</h4>${rd.map(m => `<div class="oly-m ${m.winner ? 'done' : ''}"><div class="${m.winner === m.a ? 'w' : ''}"><span>${lab(G, m.a)}</span><b>${m.wins ? m.wins[0] : 0}</b></div><div class="${m.winner === m.b ? 'w' : ''}"><span>${m.b ? lab(G, m.b) : '-'}</span><b>${m.wins ? m.wins[1] : 0}</b></div><small>BO${m.bo}</small></div>`).join('')}</div>`).join('');
    const path = `${ruleHTML()}<p class="note">5대5 · 8개 조 단판 리그전 → 조 상위 2팀 16강 진출 → 16강·8강·준결승 BO3 → 결승 BO5 · 2판 이상 시리즈는 피어리스</p>`;
    return `<div class="glass panel"><h3>조별리그</h3><div class="oly-grps">${groups}</div></div><div class="glass panel"><h3>토너먼트</h3>${path}<div class="oly-ko">${ko || '<p class="empty">조별리그가 끝나면 토너먼트 대진이 확정됩니다.</p>'}</div></div>`;
  }
  function dataHTML(G) {
    const t = G.olympics; if (!t) return '';
    const rows = t.seeds.map(id => {
      const ids = id === 'player' ? G.club.lineup.filter(Boolean) : (League.team(G, id).pros || []), ps = ids.map(i => Pros.get(G, i)).filter(Boolean), avg = ps.length ? Math.round(ps.reduce((s, p) => s + p.ovr, 0) / ps.length) : 0;
      return { id, ps, avg };
    }).sort((a, b) => b.avg - a.avg);
    const log = G.league.playerLog.filter(r => /^OLY/.test(r.tag)).slice().reverse();
    return `<div class="glass panel"><h3>국가별 전력·엔트리</h3><div class="dc-scroll"><table class="tbl small"><thead><tr><th>팀</th><th>평균</th><th>선발 5인</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.id === 'player' ? 'me' : ''}"><td class="tn">${lab(G, r.id)}</td><td>${r.avg}</td><td>${r.ps.map(p => `${p.nick} <small>${p.ovr}</small>`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="glass panel"><h3>우리 대표팀 경기 기록</h3>${log.length ? `<ul class="results">${log.map(r => `<li class="${r.won ? 'w' : r.draw ? 'd' : 'l'}"><span>${r.tag.replace('OLY ', '')}</span><b>${r.won ? '승' : '패'}</b><em>${r.opp}</em></li>`).join('')}</ul>` : '<p class="empty">아직 경기가 없습니다.</p>'}</div>`;
  }
  const medalCount = (M, k) => M.medals.filter(m => m.medal === k).length;
  function rewardHTML(G) {
    const M = meta(G), I = O().items, e = M.eq;
    const items = Object.keys(I).map(id => {
      const it = I[id], own = M.items.includes(id), on = e[it.type] === id;
      return `<div class="oly-it ${own ? 'own' : ''}"><b>${it.name}</b><small>${it.desc || (it.type === 'gif' ? '매니저 사진을 누르면 재생' : '마스코트 매니저 사진 교체')}</small>${own ? (it.type === 'lines' ? '<em>해금 완료 · 자동 적용</em>' : `<button class="btn small ${on ? 'primary' : ''}" data-act="olyEquip" data-id="${id}">${on ? '장착 중 (해제)' : '장착'}</button>`) : '<em>🔒 메달로 해금</em>'}</div>`;
    }).join('');
    const ms = O().missions.map(m => `<li><b>${m.name}</b><small>달성 ${M.ms[m.id] || 0}회 · 보상 기준액 ×${m.prize}</small></li>`).join('');
    return `<div class="glass panel"><h3>메달 보상</h3><p class="note">금 +6% · 은 +3% · 동 +1.5% 셀러리캡 상한 영구 증가 (구단을 옮겨도 유지) · 현재 누적 <b>+${(capBonus(G) * 100).toFixed(1)}%</b></p><div class="oly-items">${items}</div></div>
      <div class="glass panel"><h3>올림픽 미션 <small>(대회 종료 시 자동 지급)</small></h3><ul class="oly-ms">${ms}</ul></div>`;
  }
  function historyHTML(G) {
    const M = meta(G), h = M.history.slice().reverse();
    const tally = `<div class="oly-tally"><span>🥇 <b>${medalCount(M, 'gold')}</b></span><span>🥈 <b>${medalCount(M, 'silver')}</b></span><span>🥉 <b>${medalCount(M, 'bronze')}</b></span><span>출전 <b>${M.history.length}</b>회</span></div>`;
    const list = h.length ? `<table class="tbl small"><thead><tr><th>연도</th><th>금</th><th>은</th><th>동</th><th>우리</th></tr></thead><tbody>${h.map(x => `<tr><td>${x.y}</td><td>${x.gold}</td><td>${x.silver}</td><td>${x.bronze.join(', ')}</td><td>${(O().rewards[x.my] || {}).icon || ''} ${x.text}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">아직 열린 올림픽이 없습니다.</p>';
    return `<div class="glass panel"><h3>역대 올림픽</h3>${tally}<div class="dc-scroll">${list}</div></div>`;
  }
  const STAR = d => '★'.repeat(['easy', 'normal', 'hard', 'master'].indexOf(d) + 1);
  let preOpen = false;
  function banner(G) {
    const t = G.olympics, on = G.phase === 'olympics' && t, M = meta(G), n = nextYearSeason(G), im = O().img;
    if (!on) {
      const yr = League.yearOf(G) + (n - G.season);
      return `<section class="oly-hero idle">${bgs(im.banner, im.bannerM)}${rings}<div class="oly-hc"><small>COSMIC OLYMPICS</small><h1>제${M.history.length + 1}회 올림픽</h1><p>${yr}년 개최 예정 · ${n === G.season ? '이번 시즌' : (n - G.season) + '시즌 후'} · 32개국이 겨루는 5대5 국가대항전</p></div></section>`;
    }
    const round = t.champion ? '대회 종료' : League.roundName(t, t.roundIdx), nxt = Game.opponent();
    return `<section class="oly-hero">${bgs(im.banner, im.bannerM)}<div class="oly-shade"></div>${rings}<div class="oly-hc"><small>COSMIC OLYMPICS · ${League.yearOf(G)}</small><h1>${flag(G.oly ? G.oly.nation : '')} ${teamName(G)}</h1><p>${round}${nxt ? ` · 상대 ${lab(G, nxt.id)}` : ''}</p>
      <div class="oly-cta"><button class="btn big primary" data-act="advance">밴픽 시작</button><button class="btn" data-act="skipOne">한 경기 스킵</button><button class="btn" data-act="skipHalf" title="지금 구간(조별리그 또는 토너먼트)이 끝날 때까지만 자동 진행">반기 건너뛰기</button><button class="btn ghost" data-act="skipSeason">올림픽 건너뛰기</button></div></div></section>`;
  }
  /* 개막 전 첫 화면: 배너만 꽉 차게 → 감독직 선택 → 제안 국가 목록 */
  function preHTML(G) {
    const o = G.oly, im = O().img, M = meta(G);
    const cards = o.offers.map(c => {
      const ps = (o.pools[c] || []).map(id => Pros.get(G, id)).filter(Boolean).sort((a, b) => b.ovr - a.ovr), top = ps.slice(0, 3), avg = top.length ? Math.round(top.reduce((x, p) => x + p.ovr, 0) / top.length) : 0, mine = ps.filter(p => p.team === 'player').length;
      return `<article class="oly-offer"><img class="oc" src="${im.country.replace('{code}', c)}" alt="" onerror="this.remove()"><div class="oo"><span class="of">${flag(c)}</span><h3>${natName(c)}</h3><em>${STAR(diffOf(c))} 전력</em><p>선발 예상 평균 <b>${avg}</b>${mine ? ` · 내 구단 선수 ${mine}명` : ''}</p><ul>${top.map(p => `<li>${p.nick} <small>${p.grade} ${p.ovr} · ${Pros.roleName(p.role)}</small></li>`).join('')}</ul><button class="btn primary" data-act="olyPick" data-nat="${c}">이 대표팀 맡기</button></div></article>`;
    }).join('');
    const head = `<small>COSMIC OLYMPICS · ${League.yearOf(G)}</small><h1>제${M.history.length + 1}회 코스믹 올림픽</h1>`;
    const body = preOpen
      ? `<div class="oly-offers-h"><h2>국가대표 감독직 제안</h2><p>최근 성적과 평판이 좋을수록 더 강한 국가에서 제안이 옵니다. 하나를 골라 대표팀을 이끄세요.</p></div><div class="oly-offers">${cards}</div>`
      : `<p>${League.yearOf(G)}년, 32개국이 한 달간 5대5 국가대항전을 겨룹니다.</p><div class="oly-cta"><button class="btn big primary" data-act="olyOpen">🎽 감독직 선택</button></div>`;
    return `<section class="oly-pre ${preOpen ? 'open' : ''}">${bgs(im.open, im.openM)}<div class="oly-shade"></div>${rings}<div class="oly-pc">${preOpen ? '' : head}${body}</div></section>`;
  }
  function html(G) {
    if (G.phase === 'olyPre' && G.oly) return preHTML(G);
    const on = G.phase === 'olympics' && G.olympics;
    const tabs = [['bracket', '대진'], ['squad', '대표팀'], ['data', '데이터'], ['reward', '보상·미션'], ['history', '역대 기록']].filter(x => on || ['reward', 'history'].includes(x[0]));
    if (!tabs.some(x => x[0] === tab)) tab = tabs[0][0];
    const body = tab === 'bracket' ? bracketHTML(G) : tab === 'squad' ? squadHTML(G) : tab === 'data' ? dataHTML(G) : tab === 'reward' ? rewardHTML(G) : historyHTML(G);
    return `<section class="oly-view">${banner(G)}<nav class="dc-tabs oly-tabs">${tabs.map(([k, n]) => `<button class="dc-tab ${tab === k ? 'on' : ''}" data-act="olyTab" data-tab="${k}">${n}</button>`).join('')}</nav>${body}</section>`;
  }

  /* 트로피 전시관: 메달 */
  function medalHall(G) {
    const M = meta(G), cell = (k, n) => `<div class="oly-md ${k} ${n ? 'own' : ''}"><i></i><b>${n}</b><small>${O().rewards[k].label}</small></div>`;
    return `<div class="glass panel oly-hall"><h3>올림픽 메달 전시대</h3><div class="oly-mds">${['gold', 'silver', 'bronze'].map(k => cell(k, medalCount(M, k))).join('')}</div>${M.medals.length ? `<ul class="tr-list">${M.medals.slice().reverse().map(m => `<li><b>${O().rewards[m.medal].icon} ${O().rewards[m.medal].label}</b><em>${flag(m.nation)} ${natName(m.nation)} 국가대표</em><small>${m.y}년</small></li>`).join('')}</ul>` : '<p class="empty">아직 메달이 없습니다. 3시즌마다 열리는 올림픽에 도전하세요.</p>'}</div>`;
  }

  /* 데이터 센터: 명예의 전당 */
  const KN = { league: '리그 우승', msi: 'MSI 우승', worlds: '월드 챔피언십', olympics: '올림픽 금메달' };
  function hofHTML(G, st, panel) {
    const hof = G.hof || [], f = st.hf || 'all', rows = hof.filter(h => f === 'all' || h.k === f).slice().reverse();
    const chips = ['all', 'league', 'msi', 'worlds', 'olympics'].map(k => `<button class="chip ${f === k ? 'on' : ''}" data-act="dcSet" data-k="hf" data-v="${k}">${k === 'all' ? '전체' : KN[k]}</button>`).join('');
    const agg = {}; hof.forEach(h => h.pl.forEach(p => { const key = p.real + '|' + p.nation, a = agg[key] = agg[key] || { p, n: 0, ks: {} }; a.n++; a.ks[h.k] = (a.ks[h.k] || 0) + 1; a.p = p; }));
    const top = Object.values(agg).sort((a, b) => b.n - a.n || b.p.ovr - a.p.ovr).slice(0, 10);
    const lead = top.length ? `<ol class="oly-top">${top.map(a => `<li><span>${flag(a.p.nation)} <b>${a.p.nick}</b> <small>${a.p.real}</small></span><em>${a.n}회</em><small>${Object.keys(a.ks).map(k => KN[k] + ' ' + a.ks[k]).join(' · ')}</small></li>`).join('')}</ol>` : '<p class="empty">아직 기록이 없습니다.</p>';
    const list = rows.length ? `<div class="dc-scroll"><table class="tbl small"><thead><tr><th>연도</th><th>대회</th><th>우승팀</th><th>우승 선수단</th></tr></thead><tbody>${rows.map(h => `<tr class="${h.mine ? 'me' : ''}"><td>${h.y}</td><td>${KN[h.k]}</td><td class="tn">${h.team}</td><td>${h.pl.map(p => `${flag(p.nation)} ${p.nick}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">우승 기록이 쌓이면 이곳에 남습니다.</p>';
    const ret = (G.retired || []).slice().reverse();
    const rl = ret.length ? `<div class="dc-scroll"><table class="tbl small"><thead><tr><th>은퇴</th><th>선수</th><th>나이</th><th>능력</th><th>우승</th></tr></thead><tbody>${ret.map(r => `<tr><td>${r.y}</td><td class="tn">${flag(r.nation)} ${r.nick} <small>${r.real}</small></td><td>${r.age}</td><td>${r.grade} ${r.ovr}</td><td>${r.titles || '-'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">아직 은퇴한 선수가 없습니다. (31세부터 은퇴 확률이 생깁니다)</p>';
    return panel('역대 우승 선수 TOP 10', '리그·MSI·월드·올림픽 우승 선수단 합산', lead) + panel('역대 우승 기록', '', `<div class="chips">${chips}</div>${list}`) + panel('은퇴 선수', '내 구단 선수', rl);
  }

  const actions = {
    olyOpen() { preOpen = true; UI.refresh(); window.scrollTo(0, 0); },
    olyPick(el) { const G = Game.G; if (G.phase !== 'olyPre') return; if (start(G, el.dataset.nat)) { preOpen = false; tab = 'bracket'; Game.save(); UI.go('league'); UI.toast(`${flag(el.dataset.nat)} ${natName(el.dataset.nat)} 국가대표 감독으로 부임했습니다.`, 'good'); } },
    olyTab(el) { tab = el.dataset.tab; UI.refresh(); },
    olyCall(el) {
      const G = Game.G, o = G.oly; if (!o || Game.battleOn) return; const id = el.dataset.id;
      if (o.squad.includes(id)) { o.squad = o.squad.filter(x => x !== id); G.club.lineup = G.club.lineup.map(x => (x === id ? null : x)); }
      else if (o.squad.length < O().squadMax) o.squad.push(id); else { UI.toast(`대표팀 엔트리는 최대 ${O().squadMax}명입니다.`, 'warn'); return; }
      Game.save(); UI.refresh();
    },
    olySlot(el) {
      const G = Game.G, o = G.oly; if (!o || Game.battleOn) return; const id = el.dataset.id, s = +el.dataset.slot; if (!o.squad.includes(id)) return;
      const lu = G.club.lineup.map(x => (x === id ? null : x)); lu[s] = id; G.club.lineup = lu; Game.save(); UI.refresh();
    },
    olyAuto() { const G = Game.G; if (!G.oly || Game.battleOn) return; autoSquad(G); Game.save(); UI.refresh(); },
    olyEquip(el) {
      const G = Game.G, M = meta(G), it = O().items[el.dataset.id]; if (!it || !M.items.includes(el.dataset.id)) return;
      M.eq[it.type] = M.eq[it.type] === el.dataset.id ? null : el.dataset.id; Game.save(); UI.refresh();
    }
  };

  UI.addView('olympics', () => html(Game.G));
  return { isYear, begin, start, finish, sync, draftRule, size: () => O().size, recordChamp, retireRun, capBonus, look, applyLines, teamName, medalHall, hofHTML, html, actions, active, flag, natName };
})();
