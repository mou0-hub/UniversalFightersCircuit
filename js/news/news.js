/* news.js — 뉴스 / 커뮤니티 여론 / 감독 평판 / 선수 폼·멘탈 (league.js 에서 분리. league.js 뒤에 로드) */

/* ============================================================
   News — 롤갤/펨코 톤 커뮤니티 여론 + 감독 평판 + 선수 폼/멘탈
   G.news 최신순 저장 / G.rep = { v:0~100, peak, last }
   선수 pro.form(0~100), pro.mental 에 경기 후 평가가 반영됩니다.
   항목: { id, date, type, scope, headline, body[], comments[], repDelta?, ratings? }
   ============================================================ */
const News = (() => {
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => a.slice().sort(() => Math.random() - 0.5);
  const chance = p => Math.random() < p;
  const { clamp } = Util;
  const hasB = w => { const c = w.charCodeAt(w.length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0) || (c >= 48 && c <= 57 && '013678'.includes(w[w.length - 1])); };
  const fill = (t, v) => t.replace(/\{(\w+)(?::([^}]+))?\}/g, (m, k, j) => {
    const w = String(v[k] != null ? v[k] : ''); if (!j) return w; const [a, b] = j.split('/');
    if (a === '으로') { const c = w.charCodeAt(w.length - 1), jong = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : (c >= 48 && c <= 57 && '036'.includes(w[w.length - 1]) ? 1 : 0); return w + (jong && jong !== 8 ? '으로' : '로'); }
    return w + (hasB(w) ? a : b);
  });
  const F = id => (CONFIG.fighters[id] || {}).name || id;
  const ROLE = { warrior: '전사', mage: '마법', guardian: '수호', assassin: '암살', hunter: '사냥' };
  const roleOf = ids => ids.reduce((o, id) => { const r = (CONFIG.fighters[id] || {}).role || 'warrior'; o[r] = (o[r] || 0) + 1; return o; }, {});
  const rk = (G, id) => League.rankOf(G, id);
  const rec = (G, id) => { const t = League.team(G, id); return t ? `${t.w}승 ${t.d}무 ${t.l}패` : ''; };

  /* ----- 평판 ----- */
  function ensureRep(G) {
    if (!G.rep || typeof G.rep.v !== 'number') G.rep = { v: 50, peak: 50, last: 0 };
    return G.rep;
  }
  function repLabel(v) {
    if (v >= 85) return '리그 전설';
    if (v >= 70) return '인정받는 감독';
    if (v >= 55) return '무난한 평가';
    if (v >= 40) return '미묘한 시선';
    if (v >= 25) return '까이는 중';
    return '매국노 취급';
  }
  function shiftRep(G, delta, why) {
    const r = ensureRep(G);
    const before = r.v;
    r.v = clamp(Math.round(r.v + delta), 0, 100);
    r.peak = Math.max(r.peak || 0, r.v);
    r.last = r.v - before;
    r.why = why || '';
    return r.last;
  }

  /* ----- 선수 폼/멘탈 ----- */
  function ensureProMood(p) {
    if (p.form == null) p.form = 55 + Math.floor(Math.random() * 16);
    if (p.mental == null) p.mental = 70;
    return p;
  }
  function bumpPro(G, id, dForm, dMental) {
    const p = Pros.get(G, id); if (!p) return null;
    ensureProMood(p);
    p.form = clamp(Math.round(p.form + dForm), 0, 100);
    p.mental = clamp(Math.round(p.mental + dMental), 0, 100);
    return p;
  }

  /* ----- 커뮤니티 닉/톤 (롤갤·펨코 감성) ----- */
  const NA = ['롤', '갤', '조이', '노틸', '바드', '텔', '칼바람', '솔랭', '챌', '다이아', '플레', '언랭', '자랭', '듀오', '버스', '버스기사', '버스비', '원툴', '메가', '우주', '코스믹', '네온', '궤도', '성운', '혜성'];
  const NB = ['충', '전사', '유저', '장인', '교육생', '해설', '분석', '관종', '또라이', '뉴비', '고인물', '관측자', '직관러', '팬', '안티', '부캐', '본캐', '망나니', '아저씨', '누나'];
  const nick = v => {
    if (chance(0.2)) return 'ㅇㅇ';
    if (chance(0.12)) return '익명_' + Math.floor(Math.random() * 9000 + 1000);
    if (v && v.team && chance(0.1)) return String(v.team).split(' ').pop().slice(0, 5) + '팬' + (chance(0.5) ? Math.floor(Math.random() * 90 + 10) : '');
    if (v && v.star && chance(0.08)) return v.star + '빠';
    return rnd(NA) + rnd(NB) + (chance(0.4) ? String(Math.floor(Math.random() * 90 + 10)) : '');
  };
  const TONES = { hype: '🔥', salty: '💢', analyst: '🧠', meme: 'ㅋㅋ', rival: '🆚', toxic: '☠️', cope: '🥲', cheer: '📣' };

  /* ============================================================
     상황 연동 — 대회/진출/응원/인터뷰 (v.cup·v.stage·v.star 등을 읽어 문맥에 맞는 반응 생성)
     v 필드: team opp mvp score star star2 cup stage streak big sudden rank who champ
     ============================================================ */
  const needsOk = (t, v) => [...t.matchAll(/\{(\w+)/g)].every(m => v[m[1]] != null && v[m[1]] !== '' && v[m[1]] !== 0);
  const pickT = (list, v) => { const ok = list.filter(t => needsOk(t, v)); return ok.length ? fill(rnd(ok), v).replace(/\s{2,}/g, ' ').trim() : null; };
  const josa = (w, a, b) => w + (hasB(w) ? a : b);
  const stars = G => {
    try {
      const l = ((G.club && G.club.lineup) || []).filter(Boolean).map(id => Pros.get(G, id)).filter(Boolean);
      return l.map(p => p.nick).filter(Boolean);
    } catch (e) { return []; }
  };
  const base = G => { const st = shuf(stars(G)); return { team: G.teamName, star: st[0] || '', star2: st[1] || '' }; };
  const stageOf = M => { try { return M && M.t ? (League.roundName(M.t, M.t.roundIdx) || '') : ''; } catch (e) { return ''; } };

  /* 대회 경기의 성격(조별리그·다전제 진행 중·시리즈 종료·단판)을 v 에 실어, 한 세트·한 경기 결과를 탈락/통과로 오해하지 않게 합니다 */
  const seriesOf = M => {
    const m = M && M.m;
    if (!m || M.kind === 'league' || !(m.bo > 1)) return null;
    const w = m.wins || [0, 0], me = w[M.pIdx] || 0, op = w[1 - M.pIdx] || 0;
    let a = 0, b = 0, behind = false, ahead = false;
    (m.games || []).forEach(g => { if (g.w === M.pIdx) a++; else b++; if (b > a) behind = true; if (a > b) ahead = true; });
    return { bo: m.bo, me, op, need: Math.ceil(m.bo / 2), done: m.winner != null, behind, ahead };
  };
  const matchCtx = (M, won) => {
    if (!M || M.kind === 'league' || !M.t) return {};
    const t = M.t, ri = t.roundIdx;
    if (t.groups && ri < t.gCount) {
      let row = null;
      try { const g = League.groupTable(t).find(x => x.some(r => r.id === 'player')); row = g && g.find(r => r.id === 'player'); } catch (e) {}
      const w = row ? row.w : 0, l = row ? row.l : 0, left = t.gCount - ri - 1;
      return { grp: 1, gw: w, gl: l, grec: `${w}승 ${l}패`, gleft: left, glast: left === 0 ? 1 : 0, gsafe: w >= 2 ? 1 : 0, gdanger: l >= 2 ? 1 : 0 };
    }
    const fn = t.ladder ? !t.ladder.length : (t.rounds[ri] || []).length === 1, sr = seriesOf(M);
    if (!sr) return { single: 1, fn: fn ? 1 : 0 };
    const v = { series: 1, fn: fn ? 1 : 0, bo: sr.bo, need: sr.need, ser: `${sr.me}:${sr.op}`, game: sr.me + sr.op };
    if (!sr.done) Object.assign(v, { mid: 1, tie: sr.me === sr.op ? 1 : 0, lead: sr.me > sr.op ? 1 : 0, trail: sr.me < sr.op ? 1 : 0, mp: sr.me === sr.need - 1 ? 1 : 0, ep: sr.op === sr.need - 1 ? 1 : 0, last: sr.me === sr.need - 1 && sr.op === sr.need - 1 ? 1 : 0, game: sr.me + sr.op + (won == null ? 1 : 0) });
    else Object.assign(v, { fin: 1, rev: won && sr.behind ? 1 : 0, choke: !won && sr.ahead ? 1 : 0, swp: sr.me === 0 || sr.op === 0 ? 1 : 0, deci: sr.me + sr.op === sr.bo ? 1 : 0 });
    return v;
  };
  const perfCtx = (G, res, M) => {
    const tp = sideMvp(res, M, false); if (!tp) return {};
    return { top: nickOf(G, M, tp) || (tp.ch && tp.ch.name) || '', pk: tp.kills || 0, pdl: tp.deliv || 0, phl: Math.round(tp.healed || 0), pdeath: tp.deaths || 0, clean: (tp.deaths || 0) === 0 ? 1 : 0 };
  };
  const achCtx = G => ({ titles: (G.trophies || []).length, rp: ensureRep(G).v, rec: G.streak >= 4 && G.streak === G.bestStreak ? 1 : 0 });

  /* 경기 직후 댓글용 문맥 풀: [조건, 톤, 템플릿들] — 조건이 맞는 것만 후보 */
  const CTX = [
    /* ----- 응원 (cheer) ----- */
    [(v, m) => m === 'win', 'cheer', ['{star} 선수 오늘도 파이팅!! 다음 경기도 부탁해요', '{star}, {star2} 믿고 있었다 ㅠㅠ 응원합니다', '{team} 화이팅 ㅠㅠ 이 기세로 쭉 가자', '{star} 선수 오늘 너무 멋있었어요 사랑합니다', '{team} 팬 된 게 자랑스럽다 다음 경기도 응원 간다']],
    [(v, m) => m === 'lose', 'cheer', ['괜찮아 {star} 선수 고개 들어 ㅠㅠ 응원함', '{team} 힘내라 팬들은 끝까지 간다', '{star2} 선수 다음엔 잘할 거야 파이팅', '졌지만 끝까지 싸워준 거 봤다 {team} 화이팅', '{star} 선수 수고했어요 푹 쉬고 다음 경기 갑시다']],
    [(v, m) => m === 'neutral', 'cheer', ['{team} 오늘 경기 파이팅! {star} 선수 컨디션 좋길', '{star}, {star2} 선수 잘 부탁합니다 응원 중', '오늘은 꼭 이기자 {team} 화이팅']],
    [(v, m) => v.cup && m === 'win', 'cheer', ['{cup}에서도 이겨줘서 고마워요 {star} 선수 파이팅 📣', '{cup} 끝까지 가자 {team} 화이팅!!', '{star} 선수 {cup} 무대에서도 빛난다 응원합니다']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'cheer', ['{cup}까지 올라온 것만으로도 고마웠다 {star} 선수 수고했어요', '{cup} 경험 헛되지 않을 거야 {team} 힘내라 ㅠㅠ', '{stage}까지 보여준 거 자랑스럽다 고개 들어요']],
    [(v, m) => v.cup && m === 'neutral', 'cheer', ['{cup} {stage} 파이팅!! {star} 선수 믿는다', '{team} {cup}에서 한 번 크게 놀아보자 응원합니다']],
    /* ----- 대회 (이긴 경우) ----- */
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'win', 'hype', ['{cup}에서 {team} 이겼다 ㅋㅋㅋ 국제전 가자', '{stage} 돌파 ㅅㅅ {team} 가즈아', '{star} 국제무대 체질인가 ㄷㄷ', '{cup} 이 기세면 우승각인데?', '{cup} 보는 맛 난다 ㄹㅇ']],
    [(v, m) => v.cup && m === 'win', 'analyst', ['{cup:은/는} 정보가 적어서 초반 교전 선점이 중요한데 오늘 잘 풀렸음', '국제전은 밴픽 변칙이 먹히는데 오늘이 그 케이스', '{stage}에서 {opp} 상대로 운영 우세가 확실했음']],
    [(v, m) => v.cup && !v.mid && m === 'win', 'meme', ['{cup} 우승 간다 ㅋㅋ 아님 말고', '해외 팬들 {team} 검색하고 있을 듯 ㅋㅋ', '{opp} 짐 싸는 소리 들린다 ㅋㅋㅋ']],
    [(v, m) => v.cup && m === 'win', 'salty', ['이긴 건 좋은데 {opp:이/가} 약했던 거 아님? 다음이 진짜임', '{stage}에서 이겼다고 들뜨면 바로 털린다']],
    [(v, m) => v.cup && m === 'win', 'cope', ['아직 한 경기 이겼을 뿐. {cup:은/는} 순식간에 끝남', '기대는 하되 들뜨지 말자 {stage}일 뿐이다']],
    [(v, m) => v.cup && m === 'win', 'rival', ['{opp} 팬들 {cup}에서 만나서 더 기분 좋다 ㅋㅋ']],
    /* ----- 대회 (진 경우) ----- */
    [(v, m) => v.cup && m === 'lose', 'salty', ['{cup}까지 와서 이 정도면 국제망신 아니냐', '{stage}에서 이러면 {cup} 진출한 의미가 없음', '{opp}한테 지다니 진짜 아쉽다']],
    [(v, m) => v.cup && m === 'lose', 'toxic', ['{cup}까지 가서 이게 뭐임 진짜', '국제전 와서 한타 이렇게 지는 거 실화냐']],
    [(v, m) => v.cup && m === 'lose', 'analyst', ['국제전 경험 차이가 한타 판단에서 보였음', '{stage}에서의 밴픽 대응이 한 박자 늦었음', '{opp}의 정보 싸움에서 밀린 경기']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'cope', ['{cup} 나간 것만으로도 성장임. 내년에 다시 가자', '경험치 쌓았다고 생각하자 {team} 화이팅', '국제전 첫 경험인데 선전한 거임']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'meme', ['{cup} 탈락 짤 벌써 돈다 ㅋㅋ', '비행기 일찍 타겠네 ㅠㅠ']],
    [(v, m) => v.cup && m === 'lose', 'rival', ['{opp} 팬들 {cup}에서 기고만장하겠네 ㅅㅂ']],
    [(v, m) => v.cup && !v.mid && !v.grp && m === 'lose', 'hype', ['{cup} 진출한 것만으로도 대단했다 다음 대회 기대한다']],
    /* ----- 대회 (경기 전/무승부) ----- */
    [(v, m) => v.cup && m === 'neutral', 'hype', ['{cup} {stage} 간다 ㄱㄱ 설레서 잠 못 잠 ㅋㅋ', '{team} 국제무대 기대된다 ㄹㅇ']],
    [(v, m) => v.cup && m === 'neutral', 'analyst', ['{opp} 최근 밴픽 보면 선픽 노릴 듯']],
    [(v, m) => v.cup && m === 'neutral', 'cope', ['이기든 지든 {star} 선수 응원함', '{cup} 즐기고 오자']],
    [(v, m) => v.cup && m === 'neutral', 'meme', ['{cup} 직관 못 가서 집에서 치킨 시킴 ㅋㅋ']],
    [(v, m) => v.cup && m === 'neutral', 'salty', ['{cup} 가서 이상한 픽 꺼내면 진짜 화낸다']],
    /* ----- 다전제 진행 중 (세트 승/패 — 시리즈는 아직 끝나지 않음) ----- */
    [(v, m) => v.mid && m === 'win', 'cheer', ['{game}세트 잡았다!! {star} 선수 잘했어요 다음 세트도 가자 ㅠㅠ', '시리즈 {ser}, 아직 몰라요 {team} 끝까지 응원합니다', '{star2} 선수 {game}세트 활약 멋졌어요 계속 가요']],
    [(v, m) => v.mid && m === 'win', 'hype', ['시리즈 {ser} ㅅㅅ 이 흐름 그대로 가자', '{game}세트 {mvp} 캐리 미쳤다 ㄷㄷ', '{opp} 벌써 흔들리는 거 보이냐 ㅋㅋ']],
    [(v, m) => v.mid && m === 'win', 'analyst', ['{game}세트는 {opp} 밴픽 대응이 한 박자 늦었음', '피어리스라 앞 세트 파이터는 못 씀. 남은 풀에서 누가 더 깊은지가 관건', '세트마다 기조를 바꾸는 쪽이 이기는 시리즈임']],
    [(v, m) => v.mid && m === 'win', 'meme', ['한 세트 먹었다고 벌써 우승 얘기하는 거 아님 ㅋㅋ', '{ser} 박제 ㅋㅋ 역전당하면 지워라']],
    [(v, m) => v.mid && m === 'win', 'salty', ['{ser} 앞섰다고 좋아하다 역스윕 맞는 게 국룰임', '아직 한 세트일 뿐이다 들뜨지 마라']],
    [(v, m) => v.mid && m === 'win', 'cope', ['시리즈는 끝나야 끝난 거다. 한 세트씩 가자']],
    [(v, m) => v.mid && m === 'win', 'rival', ['{opp} 팬들 벌써 조용하다 ㅋㅋ']],
    [(v, m) => v.mid && m === 'win', 'toxic', ['이길 거면 진작 이기지 왜 이렇게 불안하게 하냐']],
    [(v, m) => v.mid && v.mp && m === 'win', 'cheer', ['한 세트만 더!! {star} 선수 파이팅 ㅠㅠ', '매치 포인트다 {team} 끝내자']],
    [(v, m) => v.mid && v.mp && m === 'win', 'hype', ['매치 포인트다 ㄷㄷ 한 세트만 더', '{opp} 감독 표정 관리 안 됨 ㅋㅋ']],
    [(v, m) => v.mid && v.mp && m === 'win', 'analyst', ['매치 포인트 상황에선 {opp}가 몰려서 리스크 픽을 꺼낼 가능성이 큼']],
    [(v, m) => v.mid && v.mp && m === 'win', 'salty', ['리드 믿고 방심하면 바로 잡힌다']],
    [(v, m) => v.mid && v.trail && m === 'win', 'hype', ['벼랑 끝에서 한 세트 만회 ㄷㄷ 이제부터다']],
    [(v, m) => v.mid && m === 'lose', 'cheer', ['{game}세트 졌지만 아직 {ser}예요 {star} 선수 힘내요 ㅠㅠ', '한 세트 내준 거로 포기하기엔 일러요 {team} 화이팅', '{star2} 선수 다음 세트 믿는다']],
    [(v, m) => v.mid && m === 'lose', 'salty', ['{game}세트 내용이 너무 안 좋았음 다음엔 고쳐라', '밴픽 다시 짜야 함 같은 거 또 꺼내면 진짜 화냄']],
    [(v, m) => v.mid && m === 'lose', 'toxic', ['{game}세트 저따위로 하면서 시리즈를 이기겠다고?']],
    [(v, m) => v.mid && m === 'lose', 'analyst', ['{game}세트 패인은 {opp}의 보스 타이밍 선점. 피어리스라 같은 조합은 못 쓰니 새 조합이 필요함', '세트 사이 밴픽 수정이 시리즈를 가를 듯']],
    [(v, m) => v.mid && m === 'lose', 'meme', ['벌써 짐 싸는 거냐 ㅋㅋ 아직 아님', '{ser} 아직 원점 가능 ㅋㅋ']],
    [(v, m) => v.mid && m === 'lose', 'cope', ['시리즈는 길다 한 세트일 뿐']],
    [(v, m) => v.mid && m === 'lose', 'rival', ['{opp} 팬들 신났네 아직 안 끝났다']],
    [(v, m) => v.mid && m === 'lose', 'hype', ['이제부터가 진짜지 ㅋㅋ 반격 간다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'cheer', ['벼랑 끝이지만 {star} 선수 끝까지 믿는다 ㅠㅠ', '한 세트만 이기면 원점이에요 {team} 힘내요']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'hype', ['역스윕 가자 ㄱㄱ 이게 드라마지']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'analyst', ['탈락 위기에서는 리스크 큰 조합이 오히려 답일 수 있음']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'salty', ['여기까지 몰린 건 세트 사이 대응 실패다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'toxic', ['한 세트 남았는데 감독 사퇴각']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'meme', ['탈락 짤 미리 만들어두자 ㅋㅋ 아니 응원합니다']],
    [(v, m) => v.mid && v.ep && !v.last && m === 'lose', 'cope', ['아직 끝난 거 아니다 마지막까지 보자']],
    [(v, m) => v.mid && v.tie && !v.last && m !== 'neutral', 'hype', ['시리즈 원점이다 {ser} 이제부터 승부']],
    [(v, m) => v.mid && v.last, 'cheer', ['최종 세트 {team} 파이팅!! {star} 선수 믿는다', '마지막 세트까지 왔다 끝까지 응원해요 ㅠㅠ']],
    [(v, m) => v.mid && v.last, 'hype', ['최종 세트 심장 터진다 ㄷㄷ', '이게 다전제의 맛이지 ㅋㅋ']],
    [(v, m) => v.mid && v.last, 'analyst', ['최종 세트는 남은 파이터 풀이 좁아 한 번의 판단이 승부를 가름']],
    [(v, m) => v.mid && v.last, 'meme', ['심장약 챙겨라 ㅋㅋ', '최종 세트 보다가 라면 불었다 ㅋㅋ']],
    [(v, m) => v.mid && v.last, 'salty', ['여기까지 끌고 온 책임은 감독에게 있음']],
    [(v, m) => v.mid && v.last, 'cope', ['이긴 쪽이 올라간다 단순하게 가자']],
    [(v, m) => v.mid && m === 'neutral', 'cheer', ['{game}세트 파이팅!! {star} 선수 믿어요', '시리즈 {ser} {team} 끝까지 응원합니다']],
    [(v, m) => v.mid && m === 'neutral', 'analyst', ['{game}세트는 피어리스 영향이 큼. 앞 세트에서 나온 파이터는 못 쓴다', '{opp}이(가) 세트 사이 밴픽을 어떻게 바꿀지가 관건']],
    [(v, m) => v.mid && m === 'neutral', 'hype', ['시리즈 {ser} {game}세트 간다 ㄱㄱ']],
    [(v, m) => v.mid && m === 'neutral', 'meme', ['{game}세트 전에 간식 사러 감 ㅋㅋ']],
    [(v, m) => v.mid && m === 'neutral', 'salty', ['{ser}에서 방심하면 바로 털림']],
    [(v, m) => v.mid && m === 'neutral', 'cope', ['한 세트씩 가자']],
    /* ----- 다전제 종료 (통과 / 탈락) ----- */
    [(v, m) => v.fin && !v.fn && m === 'win', 'cheer', ['{stage} 통과 축하해요 ㅠㅠ {star} 선수 고생했어요', '시리즈 {ser} 승리!! {team} 사랑합니다']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'hype', ['{ser} 시리즈 승 ㅅㅅㅅ 다음 라운드 간다', '{stage} 돌파 ㄷㄷ 이 기세면 우승각']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'analyst', ['시리즈 내내 밴픽 설계가 한 수 위였음', '피어리스 풀 관리에서 앞섰던 게 결정적']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'meme', ['{opp} 짐 싸는 소리 ㅋㅋㅋ']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'salty', ['이겼으니 됐다 근데 다음 상대가 더 세다']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'cope', ['시리즈 이겼다고 끝 아님 다음 라운드 보자']],
    [(v, m) => v.fin && !v.fn && m === 'win', 'rival', ['{opp} 팬들 조용 ㅋㅋ']],
    [(v, m) => v.rev && m === 'win', 'hype', ['역스윕 ㄷㄷㄷ 이게 진짜 드라마다', '한 세트 뒤지다 뒤집었다 미쳤다']],
    [(v, m) => v.rev && m === 'win', 'meme', ['탈락 짤 폐기 ㅋㅋㅋ']],
    [(v, m) => v.rev && m === 'win', 'cheer', ['포기 안 한 {team} 사랑합니다 ㅠㅠ']],
    [(v, m) => v.rev && m === 'win', 'analyst', ['세트 사이 밴픽 조정이 먹혔음 — 상대가 대응 못 함']],
    [(v, m) => v.rev && m === 'win', 'rival', ['{opp} 팬들 멘탈 갈렸겠다']],
    [(v, m) => v.swp && v.fin && m === 'win', 'hype', ['{ser} 완승 ㅋㅋㅋ 학살 아니냐', '{opp} 상대로 스윕이라니 ㄷㄷ']],
    [(v, m) => v.swp && v.fin && m === 'win', 'meme', ['{opp} 감독 퇴근길 짤 각 ㅋㅋ']],
    [(v, m) => v.swp && v.fin && m === 'win', 'analyst', ['한 세트도 안 내준 건 밴 풀 깊이 차이']],
    [(v, m) => v.deci && v.fin && m === 'win', 'hype', ['풀세트 접전 끝 승리 ㅅㅅ 심장 아프다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'cheer', ['시리즈 끝까지 싸워줘서 고마워요 {star} 선수 수고했어요 ㅠㅠ', '{stage}까지 함께해서 행복했어요 {team}']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'salty', ['{ser} 패배… 한 세트라도 더 따놓고 졌어야지']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'analyst', ['시리즈 전체로 보면 밴 풀 깊이 차이가 났음']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'meme', ['{stage} 탈락 짤 나온다 ㅋㅋ']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'cope', ['{stage}까지 온 것만으로도 성장이다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'rival', ['{opp} 올라가네 배 아프다']],
    [(v, m) => v.fin && !v.fn && m === 'lose', 'toxic', ['{ser}로 지는 거 실화냐']],
    [(v, m) => v.choke && m === 'lose', 'toxic', ['앞서가다 뒤집히는 건 감독 문제임', '리드 날리는 팀은 답 없다']],
    [(v, m) => v.choke && m === 'lose', 'salty', ['이겨놓은 시리즈를 이렇게 날리냐']],
    [(v, m) => v.choke && m === 'lose', 'analyst', ['리드 후 세트에서 조합 변화 없이 읽힌 게 패인']],
    [(v, m) => v.choke && m === 'lose', 'cheer', ['충격적이지만 {star} 선수 잘 싸웠어요 ㅠㅠ']],
    [(v, m) => v.swp && v.fin && m === 'lose', 'cope', ['{ser}은 아쉽지만 상대가 강했다 인정하자']],
    [(v, m) => v.deci && v.fin && m === 'lose', 'cheer', ['풀세트까지 간 거 자랑스러워요 ㅠㅠ']],
    /* ----- 결승 (우승 / 준우승) ----- */
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'win', 'hype', ['{cup} 우승 ㅅㅂ 믿기지 않는다 ㅋㅋㅋ', '결승 승리!! 이게 우승이다']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'win', 'cheer', ['{star} 선수 우승 축하해요 ㅠㅠㅠㅠ 평생 못 잊는다']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'lose', 'cope', ['결승까지 온 것만으로도 감동이다 고개 들어라']],
    [(v, m) => v.fn && !v.mid && !v.grp && m === 'lose', 'cheer', ['준우승도 대단하다 {star} 선수 고생 많았어요 ㅠㅠ']],
    /* ----- 단판 토너먼트 ----- */
    [(v, m) => v.single && v.cup && m === 'neutral', 'analyst', ['{stage:은/는} 한 판 승부라 밴픽 한 방이 중요함']],
    [(v, m) => v.single && v.cup && m === 'win', 'salty', ['{cup:은/는} 한 판 지면 끝이라 방심하면 안 됨']],
    /* ----- 조별리그 (진출 경쟁) ----- */
    [(v, m) => v.grp && m === 'win', 'cheer', ['{stage} 승리 축하해요 ㅠㅠ 조별리그 {grec} 좋다 {star} 파이팅', '{team} 조별리그 {grec} 이대로 쭉 가요']],
    [(v, m) => v.grp && m === 'win', 'hype', ['조별리그 {grec} ㅅㅅ 토너먼트 가자']],
    [(v, m) => v.grp && m === 'win', 'analyst', ['조 상위 2팀이 올라가는 구조라 {grec}면 순항임']],
    [(v, m) => v.grp && m === 'win', 'meme', ['조별리그 1위 하면 사진 찍자 ㅋㅋ']],
    [(v, m) => v.grp && m === 'win', 'salty', ['조별리그는 몸풀기 본 게임은 토너먼트다']],
    [(v, m) => v.grp && v.gleft && m === 'win', 'cope', ['아직 남은 경기가 많다 방심 금지']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'hype', ['{grec}면 진출 거의 확정 ㄱㄱ']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'analyst', ['{grec}면 남은 경기는 상위 시드 싸움']],
    [(v, m) => v.grp && v.gsafe && m === 'win', 'cheer', ['토너먼트 가자 {team} 사랑해요']],
    [(v, m) => v.grp && m === 'lose', 'cheer', ['{stage} 졌지만 아직 조별리그예요 {star} 선수 힘내요 ㅠㅠ', '{team} 아직 안 끝났어요 끝까지 응원합니다']],
    [(v, m) => v.grp && m === 'lose', 'salty', ['조별리그부터 이러면 토너먼트는 볼 것도 없음']],
    [(v, m) => v.grp && m === 'lose', 'toxic', ['조별 {grec}? 진출 못 하면 감독 책임']],
    [(v, m) => v.grp && m === 'lose', 'analyst', ['조 상위 2팀 진출이라 남은 경기에서 만회해야 함']],
    [(v, m) => v.grp && v.gleft && m === 'lose', 'cope', ['아직 안 끝났다 남은 경기에 집중하자']],
    [(v, m) => v.grp && m === 'lose', 'meme', ['조별리그 탈락 짤 준비 중 ㅋㅋ 아니 응원합니다']],
    [(v, m) => v.grp && v.gdanger && m === 'lose', 'cheer', ['진출 빨간불이지만 끝까지 응원합니다 ㅠㅠ']],
    [(v, m) => v.grp && v.gdanger && m === 'lose', 'analyst', ['{grec}면 남은 경기를 다 이겨도 다른 경기 결과를 봐야 함']],
    [(v, m) => v.grp && v.glast && m === 'lose', 'cope', ['마지막 경기까지 졌다… 순위 집계를 보자']],
    [(v, m) => v.grp && m === 'neutral', 'cheer', ['{stage} 파이팅!! {star} 선수 믿는다']],
    [(v, m) => v.grp && m === 'neutral', 'analyst', ['조 상위 2팀이 올라가니 {grec}에서 승점 관리가 중요함']],
    [(v, m) => v.grp && m === 'neutral', 'hype', ['조별리그 {stage} 간다 ㄱㄱ']],
    [(v, m) => v.grp && m === 'neutral', 'meme', ['조별리그 직관 못 가서 치킨 시킴 ㅋㅋ']],
    /* ----- 선수 활약 ----- */
    [(v, m) => v.pk >= 4 && m === 'win', 'hype', ['{top} 처치 {pk}회 ㄷㄷ 킬각 미쳤다', '{top} 오늘 사냥 모드 인정']],
    [(v, m) => v.pk >= 4 && m === 'win', 'cheer', ['{top} 선수 오늘 너무 멋졌어요 ㅠㅠ 처치 {pk}회']],
    [(v, m) => v.pk >= 4 && m === 'win', 'meme', ['{top} 오늘 처치 {pk}회 ㅋㅋ 상대 입장에선 공포 영화']],
    [(v, m) => v.pk >= 4 && m === 'win', 'analyst', ['{top}의 처치 {pk}회가 점수 차의 본질. 교전 선공이 먹혔음']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'hype', ['{top} 코어 {pdl}회 제출 버스 기사 인정 ㅋㅋ']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'analyst', ['{top} 운반 {pdl}회 — 호위 동선이 좋았음']],
    [(v, m) => v.pdl >= 3 && m === 'win', 'cheer', ['운반 호위해준 동료들도 고마워요 {top} 최고']],
    [(v, m) => v.clean && v.pk >= 2 && m === 'win', 'hype', ['{top} 데스 0 ㄷㄷㄷ 무결점']],
    [(v, m) => v.clean && v.pk >= 2 && m === 'win', 'meme', ['{top} 안 죽는 버튼 눌렀냐 ㅋㅋ']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'cheer', ['졌지만 {top} 선수 처치 {pk}회는 인정해요 ㅠㅠ']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'hype', ['{top} 혼자 다 했는데 ㅠㅠ 처치 {pk}회']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'analyst', ['{top} 개인 기량은 좋았는데 팀 단위 연결이 안 됐음']],
    [(v, m) => v.pk >= 4 && m === 'lose', 'cope', ['{top} 활약은 건졌다 팀이 못 받쳐줬을 뿐']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'toxic', ['{mvp} 데스 {bd}회 실화냐 ㅋㅋ']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'salty', ['{mvp} 오늘 {bd}번 죽음 이러면 못 쓴다']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'cope', ['{mvp} 선수 데스는 많았지만 맡은 역할이 그랬음']],
    [(v, m) => v.bd >= 4 && m === 'lose', 'cheer', ['{mvp} 선수 고개 들어요 ㅠㅠ 다음엔 잘할 거예요']],
    /* ----- 이룬 업적 (연승 기록 · 우승 경력 · 평판) ----- */
    [(v, m) => v.rec && m === 'win', 'hype', ['{streak}연승 구단 신기록 ㄷㄷ 역사 쓰는 중', '신기록 행진 {team} 미쳤다']],
    [(v, m) => v.rec && m === 'win', 'cheer', ['신기록 달성 {team} 팬이라 행복해요 ㅠㅠ']],
    [(v, m) => v.rec && m === 'win', 'analyst', ['연승 기록 경신 중이라 상대들이 분석을 강화할 시점']],
    [(v, m) => v.rec && m === 'win', 'meme', ['기록 깰 때마다 치킨 쏜다 ㅋㅋ']],
    [(v, m) => v.titles >= 1 && m === 'win', 'hype', ['우승 {titles}회 팀의 위엄 ㅋㅋ']],
    [(v, m) => v.titles >= 1 && m === 'win', 'analyst', ['우승 경험이 쌓여 큰 경기에서 침착함이 보임']],
    [(v, m) => v.titles >= 1 && v.cup && m === 'win', 'cheer', ['트로피 {titles}개 팀 응원하는 맛 ㅠㅠ']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'cope', ['우승 {titles}회 팀이 한 번 졌다고 흔들리지 않음']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'salty', ['우승 {titles}회 팀이 이래도 되냐']],
    [(v, m) => v.titles >= 1 && m === 'lose', 'cheer', ['우승 팀의 자존심 보여줘요 ㅠㅠ']],
    [(v, m) => v.rp >= 70 && m === 'win', 'cheer', ['평판 {rp}의 감독님답다 믿고 본다']],
    [(v, m) => v.rp >= 70 && m === 'win', 'hype', ['이 감독 평판값 한다 ㅋㅋ']],
    [(v, m) => v.rp < 35 && m === 'lose', 'toxic', ['평판 {rp} 감독이 이러니까']],
    [(v, m) => v.rp < 35 && m === 'lose', 'cope', ['평판은 연승 한 번이면 회복한다']],
    /* ----- 서든데스 / 점수차 / 연승 / 순위 ----- */
    [v => v.sudden, 'meme', ['서든데스 심장 약한 사람은 보지 마라 ㅋㅋ', '마지막 한 점에 손 떨림 ㄷㄷ']],
    [v => v.sudden, 'analyst', ['서든데스까지 가면 운도 실력이다', '정규 시간에 점수 차 못 벌린 게 결국 문제였음']],
    [v => v.sudden, 'cope', ['서든데스 접전이었던 만큼 결과는 승복한다']],
    [(v, m) => v.big >= 6 && m === 'win', 'hype', ['{score}?? 학살 아니냐 ㅋㅋㅋ', '{opp} 감독 퇴근 준비하겠다 ㅋㅋ', '압도적이었다 {mvp} 인정']],
    [(v, m) => v.big >= 6 && m === 'win', 'meme', ['{opp} 팬 채팅창 정지됐겠다 ㅋㅋㅋ']],
    [(v, m) => v.big >= 6 && m === 'lose', 'toxic', ['{score:은/는} 진짜 아닌 듯', '이 정도 점수차면 경질 청원 가야 되는 거 아님?']],
    [(v, m) => v.big >= 6 && m === 'lose', 'cope', ['큰 점수차였지만 한 판일 뿐이다', '오늘은 빨리 잊고 다음에 보자']],
    [(v, m) => v.streak >= 3 && m === 'win', 'hype', ['{streak}연승 ㄷㄷㄷ 이 기세 간다', '{streak}연승이라니 {team} 미쳤다']],
    [(v, m) => v.streak >= 3 && m === 'win', 'analyst', ['{streak}연승 중이라 밴픽이 읽히는 것도 감안해야 함']],
    [(v, m) => v.streak >= 3 && m === 'win', 'salty', ['{streak}연승? 운이 아직 안 끝난 듯 ㅋㅋ']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'win', 'hype', ['{rank}위 굳히기 ㄱㄱ', '상위권 이 기세로 가자']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'win', 'analyst', ['{rank}위면 상위권 경쟁 구도 의식해야 함']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'lose', 'salty', ['{rank}위 팀이 이러면 안 되지']],
    [(v, m) => v.rank && v.rank <= 3 && m === 'lose', 'cope', ['{rank}위는 아직 유지 중이니까 침착하자']],
    [(v, m) => v.rankLow && m === 'lose', 'toxic', ['{rank}위인데 이 팀 진짜 갈 데까지 가나']],
    [(v, m) => v.rankLow && m === 'lose', 'cope', ['{rank}위지만 연승 한 번이면 위로 감']],
    [(v, m) => v.rankLow && m === 'win', 'hype', ['{rank}위 탈출각 보인다 ㄱㄱ']],
    [(v, m) => m === 'win', 'hype', ['{mvp} 오늘 수훈선수 인정 ㅇㅈ', '{star} 오늘 컨디션 좋아 보였음']],
    [(v, m) => m === 'lose', 'salty', ['{star:은/는} 오늘 존재감이 없었는데 왜 계속 쓰냐']]
  ];
  function genCtx(tone, mood, v) {
    const pool = shuf(CTX.filter(e => e[1] === tone && e[0](v, mood)));
    for (const e of pool) { const s = pickT(e[2], v); if (s) return s; }
    return null;
  }

  const { EV, Q, C, FRAG, P, STANCE, BOSSP, SCOREP, HEAD } = NewsData;
  function eventComments(kind, v, n) {
    const pool = shuf((EV[kind] || []).filter(e => needsOk(e[1], v)));
    const ci = pool.findIndex(e => e[0] === 'cheer');
    if (ci > 0) pool.unshift(pool.splice(ci, 1)[0]);
    return pool.slice(0, n).map(([tone, t]) => ({ u: nick(v), tone, t: fill(t, v).replace(/\s{2,}/g, ' ').trim(), like: Math.floor(Math.random() * 60) + (tone === 'cheer' ? 25 : tone === 'toxic' ? 4 : 10) })).sort((a, b) => b.like - a.like);
  }

  function quoteFor(kind, v, su) {
    const pool = (Q[kind] || []).slice();
    const add = (k, w) => (Q[k] || []).forEach(x => { for (let i = 0; i < w; i++) pool.push(x); });
    if (kind === 'win' && su) {
      if (su.kills >= 3) add('winKill', 2);
      if ((su.deliv || 0) >= 2) add('winDeliv', 2);
      if (su.healed > su.dmg) add('winHeal', 2);
    }
    if (v.cup) add(kind + (v.mid ? 'Mid' : v.grp ? 'Grp' : 'Cup'), 3);
    if (v.fin) { add(kind + 'Fin', 3); if (kind === 'win' && v.rev) add('winRev', 4); if (kind === 'win' && v.swp) add('winSweep', 3); if (kind === 'lose' && v.choke) add('loseChoke', 4); }
    if (v.sudden) add(kind + 'Sud', 3);
    if (kind === 'win' && v.streak >= 3) add('winStreak', 2);
    const ok = pool.filter(x => needsOk(x[0] + x[1], v));
    const pick = rnd(ok.length ? ok : Q[kind]);
    return [fill(pick[0], v).replace(/\s{2,}/g, ' '), fill(pick[1], v).replace(/\s{2,}/g, ' ')];
  }


  function genComment(tone, mood, v) {
    const team = v.team || '우리 팀', opp = v.opp || '상대', mvp = v.mvp || '에이스', score = v.score || '';
    const e = () => rnd(FRAG.end);
    const pick2 = (a, b) => chance(0.5) ? rnd(a) : rnd(b);
    let s = '';
    if (tone === 'hype') {
      if (mood === 'win') s = chance(0.5)
        ? `${rnd(FRAG.hypeLead)} ${team} ${rnd(FRAG.teamWin)} ${e()}`
        : `${mvp} ${rnd(FRAG.playerGood)} ${e()}`;
      else if (mood === 'lose') s = `${team} 졌지만 ${mvp} ${rnd(['돈값함', '잘했다', '고생했다', '수고했다', '존재감은 있었음'])} ${e()}`;
      else s = `${team} 오늘 경기 기대된다 ${e()}`;
    } else if (tone === 'salty' || tone === 'toxic') {
      if (mood === 'lose') s = chance(0.45)
        ? `${rnd(FRAG.toxicLead)} ${team} ${rnd(FRAG.teamLose)} ${e()}`
        : chance(0.5) ? `${mvp} ${rnd(FRAG.playerBad)} ${e()}` : `${rnd(FRAG.coachBad)} ${e()}`;
      else if (mood === 'win') s = `이겼는데 ${rnd(['내용 더러움', '운빨이었음', '자만 금물'])} ${e()}`;
      else s = `${team} ${rnd(['불안한데', '또 구릴 듯', '기대 안 함'])} ${e()}`;
    } else if (tone === 'analyst') {
      if (mood === 'win') s = `${rnd(FRAG.analystWin)}.${score ? ' 스코어 ' + score + '.' : ''}`;
      else if (mood === 'lose') s = `${rnd(FRAG.analystLose)}.`;
      else s = `${rnd(['핵심은 코어 주변 싸움', '밴픽 이점이 관건', '제출 지점 두 곳 싸움 예상'])}.`;
    } else if (tone === 'meme') {
      if (mood === 'win') s = chance(0.5) ? `${mvp} 오늘 롤 잘하네? ${e()}` : `버스 타니까 편하다 ${e()}`;
      else if (mood === 'lose') s = chance(0.5) ? `감독님 롤 해본 적 있으심? ${e()}` : `${mvp} 버스비 환불각 ${e()}`;
      else s = `${rnd(['밴픽 보고 웃고 갑니다', '직관 갈까 말까', '오늘도 한 방 있냐'])} ${e()}`;
    } else if (tone === 'rival') {
      if (mood === 'win') s = `${opp} ${rnd(FRAG.rivalWin)} ${e()}`;
      else if (mood === 'lose') s = `${opp} ${rnd(FRAG.rivalLose)} ${e()}`;
      else s = `${opp}전이면 무조건 이겨야지 ${e()}`;
    } else if (tone === 'cope') {
      s = `${rnd(FRAG.cope)} ${e()}`;
    } else if (tone === 'cheer') {
      s = genCtx('cheer', mood, v) || `${team} 화이팅 ${e()}`;
    } else {
      s = mood === 'win' ? `${team} ${rnd(FRAG.teamWin)} ${e()}` : `${team} ${rnd(FRAG.teamLose)} ${e()}`;
    }
    // 템플릿 풀과 30% 섞어 더 다양하게
    if (chance(0.3) && C[tone] && C[tone][mood] && C[tone][mood].length) {
      const templ = rnd(C[tone][mood]);
      if ([...templ.matchAll(/\{(\w+)/g)].every(m => v[m[1]] != null && v[m[1]] !== '')) s = fill(templ, v);
    }
    return s;
  }
  function comments(mood, v, n, tones) {
    const ts = tones || (mood === 'win'
      ? ['hype', 'cheer', 'hype', 'meme', 'analyst', 'rival', 'salty', 'cheer', 'toxic']
      : mood === 'lose'
        ? ['salty', 'toxic', 'cheer', 'meme', 'analyst', 'cope', 'cheer', 'rival', 'hype']
        : ['analyst', 'cheer', 'meme', 'hype', 'salty', 'rival', 'cope']);
    const out = [], used = new Set();
    for (let i = 0; i < n; i++) {
      const tone = ts[i % ts.length];
      let text = '', guard = 0;
      do {
        const cx = (tone === 'cheer' || chance(0.5)) ? genCtx(tone, mood, v) : null;   // 상황(대회·연승·순위 등)에 맞는 문장 우선
        text = cx || genComment(tone, mood, v);
        guard++;
      } while (used.has(text) && guard < 10);
      used.add(text);
      out.push({
        u: nick(v),
        tone,
        t: text,
        like: Math.floor(Math.random() * (mood === 'win' && (tone === 'hype' || tone === 'meme' || tone === 'cheer') ? 80 : 40) + (tone === 'toxic' ? 5 : tone === 'cheer' ? 18 : 10))
      });
    }
    return out.sort((a, b) => b.like - a.like);
  }

  function push(G, it) {
    G.news = G.news || [];
    it.id = it.id || ('n' + Date.now().toString(36) + Math.floor(Math.random() * 1000));
    if (it.dupKey && G.news.some(n => n.dupKey === it.dupKey)) return null;
    G.news.unshift(it); if (G.news.length > 160) G.news.length = 160;
    return it;
  }
  const mk = (G, date, type, scope, headline, body, cm, extra) =>
    push(G, { date: League.isoDate(date), type, scope, headline, body: (body || []).filter(Boolean), comments: cm || [], ...(extra || {}) });

  /* 내 팀 유닛 중 피해+치유가 가장 큰(bad면 가장 작은) 유닛 — res.units 기준 */
  const sideMvp = (res, M, bad) => {
    if (!res || res.fast) return null;                       // 건너뛰기(빠른 결과)는 유닛별 기록이 없음
    const us = (res.units || []).filter(u => u.team === M.pIdx); if (!us.length) return null;
    return us.reduce((a, u) => ((bad ? u.dmg + u.healed < a.dmg + a.healed : u.dmg + u.healed > a.dmg + a.healed) ? u : a));
  };

  /* ----- 경기 후 선수 평가 + 폼/멘탈 ----- */
  function rateLineup(G, info) {
    const { won, draw, res, M } = info;
    const line = (G.club && G.club.lineup) ? G.club.lineup.filter(Boolean) : [];
    if (!line.length) return { lines: [], ratings: [] };
    const bs = sideMvp(res, M, false), mvpId = bs ? bs.ch.id : (res && res.mvpFighter);      // 내 팀 기준 최다 기여 파이터
    const ratings = [];
    const lines = [];
    line.forEach((pid, i) => {
      const p = Pros.get(G, pid); if (!p) return;
      ensureProMood(p);
      // 기본 변동
      let dF = draw ? rnd([-2, 0, 1]) : won ? rnd([2, 4, 6, 8]) : rnd([-8, -6, -4, -2]);
      let dM = draw ? rnd([-1, 0, 1]) : won ? rnd([1, 2, 3]) : rnd([-5, -3, -2, -1]);
      let tag = '무난';
      // MVP 추정: 매치 파이터 매핑 불명확하면 슬롯0/랜덤 가산
      const isHero = (mvpId && p.favs && p.favs.includes(mvpId)) || (won && i === 0 && chance(0.45)) || chance(0.15);
      const isGoat = !won && !draw && (i === 0 ? chance(0.35) : chance(0.25));
      if (isHero && (won || draw)) {
        dF += rnd([4, 6, 8]); dM += rnd([2, 3, 4]); tag = '캐리';
      } else if (isGoat) {
        dF -= rnd([4, 6, 9]); dM -= rnd([3, 5, 7]); tag = '비난';
      } else if (won) tag = chance(0.3) ? '준수' : '무난';
      else if (!draw) tag = chance(0.35) ? '아쉬움' : '부진';

      // 트러블/슬랙 성향이면 멘탈 출렁
      if (p.trouble > 55 && !won) dM -= 2;
      if (p.slack > 55 && won) dF -= 1;
      if (p.mental < 40 && !won) dF -= 2;

      const before = { form: p.form, mental: p.mental };
      bumpPro(G, pid, dF, dM);
      const row = { id: pid, nick: p.nick, tag, dForm: p.form - before.form, dMental: p.mental - before.mental, form: p.form, mental: p.mental };
      ratings.push(row);

      if (tag === '캐리') lines.push(rnd([
        `▶ ${p.nick}: 오늘 경기 완전 캐리. 커뮤니티에서도 "버스 기사" 소리 나옴. 폼 ${before.form}→${p.form}`,
        `▶ ${p.nick}: 한타마다 존재감. 팬들 사이 재평가 중. 멘탈 ${before.mental}→${p.mental}`
      ]));
      else if (tag === '비난') lines.push(rnd([
        `▶ ${p.nick}: 오늘 욕 많이 먹음. "왜 기용하냐" 댓글 폭주. 폼 ${before.form}→${p.form}`,
        `▶ ${p.nick}: 결정적 실수 도마. 본인도 표정 안 좋았음. 멘탈 ${before.mental}→${p.mental}`
      ]));
      else if (tag === '부진') lines.push(`▶ ${p.nick}: 존재감 부족. 다음 경기 출전 여부 의견 갈림. 폼 ${before.form}→${p.form}`);
      else if (tag === '준수') lines.push(`▶ ${p.nick}: 실수 없이 역할 수행. 무난한 고평가. 폼 ${before.form}→${p.form}`);
      else lines.push(`▶ ${p.nick}: 평범. 큰 말은 없음. 폼 ${p.form} / 멘탈 ${p.mental}`);
    });
    return { lines, ratings };
  }

  function applyMatchRep(G, info) {
    const { won, draw, res, M } = info;
    const streak = G.streak || 0;
    let d = 0, why = '';
    if (draw) { d = chance(0.5) ? 0 : -1; why = '무승부'; }
    else if (won) {
      d = 5 + (streak >= 3 ? 2 : 0) + (streak >= 5 ? 2 : 0);
      if (M && M.kind === 'playoff') d += 3;
      if (M && (M.kind === 'msi' || M.kind === 'worlds')) d += 4;
      why = streak >= 3 ? `${streak}연승 중 승리` : '승리';
    } else {
      d = -2;
      if (M && M.kind === 'playoff') d -= 1;
      if (M && (M.kind === 'msi' || M.kind === 'worlds')) d -= 2;
      why = '패배';
    }
    // 여론은 평판이 낮을수록 패배에 더 가혹, 높을수록 승리에 가산
    const r = ensureRep(G);
    if (won && r.v < 50) d += 1;          // 평판이 낮을수록 승리 시 회복이 빠름
    if (won && r.v > 70) d += 1;
    return shiftRep(G, d, why);
  }

  /* ----- 경기 전 ----- */
  function preview(G, M, date) {
    const me = G.teamName, opp = M.teams[1 - M.pIdx].name, oid = M.teams[1 - M.pIdx].id, label = M.label;
    const my = rk(G, 'player'), orank = rk(G, oid), st = G.streak, fav = (League.team(G, oid).fav || []).slice(0, 2).map(F);
    const rep = ensureRep(G);
    const v = { team: me, opp, label, streak: st, mvp: '에이스', score: '' };
    Object.assign(v, base(G), { cup: M.kind !== 'league' && M.t ? M.t.name : '', stage: stageOf(M) }, matchCtx(M, null));
    let head;
    if (st >= 3) head = rnd(['{streak}연승 {team}, 오늘도 이기면 여론 폭발각', '연승 중인데 {opp} 만나면 긴장된다는데 ㄱㄱ?', '{team} 상승세 vs {opp} — 커뮤니티 시선 집중']);
    else if (rep.v < 35) head = rnd(['여론 최악인 {team}, {opp}전에서 반등할까', '감독 까는 중인데 오늘 지면 진짜 끝임']);
    else if (orank && my && orank < my) head = rnd(['상위권 {opp} 상대로 반란 가능하냐', '{label}: 도전자 {team} 인식전']);
    else head = rnd(['{team} vs {opp} 프리뷰 — 코어 수집 싸움 예상', '오늘 {label}, 커뮤니티 반응은 미지근']);
    if (M.kind !== 'league') {
      const ch = ['{cup} {stage}: {team} vs {opp} — 팬들 응원 열기', '{team}, {cup} {stage} 돌입 — {opp} 상대 커뮤니티 기대 반 걱정 반'];
      if (v.star) ch.push('{cup} {stage} 프리뷰: {star} 선수 활약에 시선');
      if (v.series) ch.push('{cup} {stage} {game}세트: {team} vs {opp} — 시리즈 {ser}');
      if (v.grp) ch.push('{cup} {stage}: {team} vs {opp} — 조별리그 {grec}');
      head = rnd(ch);
    }
    const body = [
      fill('오늘 {team:과/와} {opp}의 {label}. 코어 수집전 메타에서 운영 한 끗이 갈린다.', v),
      my ? fill('{team} 현재 {r}위({rec}). 감독 평판 {rep}({lab}).', { team: me, r: my, rec: rec(G, 'player'), rep: rep.v, lab: repLabel(rep.v) }) : '',
      orank ? `${opp}${hasB(opp) ? '은' : '는'} ${orank}위(${rec(G, oid)}).` : '',
      fav.length ? `상대 최근 픽 경향: ${fav.join('·')}. 밴 우선순위로 꼽힌다.` : '',
      st >= 2 ? `${st}연승 중이라 팬층은 들뜬 분위기.` : (st === 0 && G.totals && G.totals.games ? '직전 패배 때문에 커뮤니티 칼침 예고.' : '개막 분위기. 기대 반 걱정 반.'),
      v.series ? fill('{cup} {stage}는 {bo}전제(먼저 {need}승). 피어리스라 앞 세트에서 나온 파이터는 다시 쓸 수 없다. 현재 시리즈 {ser}.', v) : '',
      v.grp ? fill('조별리그는 조 상위 2팀이 토너먼트에 오른다. 현재 {grec}.', v) : ''
    ];
    return mk(G, date, 'preview', M.kind === 'league' ? 'me' : 'intl', fill(head, v).replace(/\s{2,}/g, ' '), body, comments('neutral', v, 6), { dupKey: 'pv' + M.label + opp + League.isoDate(date) });
  }

  /* ----- 밴픽 후 ----- */
  function draft(G, M, date) {
    const me = G.teamName, oi = M.teams[1 - M.pIdx].name, mine = M.picks[M.pIdx], theirs = M.picks[1 - M.pIdx];
    const rc = roleOf(mine), top = Object.keys(rc).sort((a, b) => rc[b] - rc[a])[0];
    const comp = rc[top] >= 2 ? `${ROLE[top] || top} 편중 조합` : '밸런스 조합';
    const bans = [...(M.bans[0] || []), ...(M.bans[1] || [])].map(F);
    const v = { ...base(G), team: me, opp: oi, mvp: F(mine[0]), score: '', cup: M.kind !== 'league' && M.t ? M.t.name : '', stage: stageOf(M) };
    const head = rnd([
      `밴픽 분석: ${me} ${comp} 꺼냄`,
      `${mine.map(F).join('·')} 픽 — 커뮤니티 반응 분분`,
      bans.length ? `${bans[0]} 밴 이후 판 읽기` : `밴픽 종료, ${me} 선택 공개`
    ]);
    const body = [
      `${me} 픽: ${mine.map(F).join(', ')}. ${comp}으로 보는 쪽과 "또 저거?" 하는 쪽이 갈림.`,
      `${oi} 픽: ${theirs.map(F).join(', ')}.`,
      bans.length ? `밴 카드: ${bans.join(', ')}.` : '',
      chance(0.5) ? rnd(['선픽 이점을 살렸다는 평.', '후픽 운영으로 맞춰 간다는 해석.', '조합 시너지 미지수라는 분석 댓글 다수.']) : ''
    ];
    return mk(G, date, 'draft', 'me', head, body, comments('neutral', v, 6, ['analyst', 'cheer', 'meme', 'salty', 'hype', 'toxic']), { dupKey: 'dr' + M.label + League.isoDate(date) });
  }

  /* 대회 결과 헤드라인 — 조별리그 / 다전제 도중 / 시리즈 종료 / 결승 / 단판 토너먼트를 구분 */
  function cupHead(v, won) {
    const L = [], add = (...a) => L.push(...a);
    if (v.grp) {
      if (won) {
        add('{team}, {cup} {stage} 승리 — 조별리그 {grec}', '{cup} {stage}: {team}, {opp} 꺾고 조별리그 {grec}', '{team} {stage} 승! {mvp} 활약에 팬들 환호 — 조별리그 {grec}');
        if (v.gsafe) add('{team}, {cup} 조별리그 {grec} — 토너먼트 진출 청신호', '{stage} 승리로 {team} 진출 유력 — 조별리그 {grec}');
        if (v.glast) add('{team}, {cup} 조별리그 마지막 경기 승리 — 조 순위 집계만 남았다');
      } else {
        add('{team}, {cup} {stage}에서 {opp}에 패배 — 조별리그 {grec}, 아직 끝은 아니다', '{opp}에 덜미 잡힌 {team} — {cup} 조별리그 {grec}', '{cup} {stage} 패배… {team}, 남은 경기에서 만회할까');
        if (v.gdanger) add('{team}, {cup} 조별리그 {grec} — 진출 빨간불', '{stage} 패배로 {team} 진출 경쟁 위기 — {grec}');
        if (v.glast) add('{team}, {cup} 조별리그 마지막 경기 패배 — 진출은 조 순위 집계에 달렸다');
      }
    } else if (v.mid) {
      if (won) {
        add('{team}, {cup} {stage} {game}세트 승리 — 시리즈 {ser}', '{cup} {stage} {game}세트는 {team}의 몫 — {mvp} 활약');
        if (v.mp) add('{team}, {stage} 시리즈 승리까지 단 한 세트 — {ser}', '매치 포인트! {team}, {stage}에서 {ser}로 앞서다');
        if (v.last) add('{team}, {cup} {stage} 승부는 최종 세트로 — {ser}');
        else if (v.trail) add('{team}, {stage} 벼랑 끝에서 한 세트 만회 — {ser}');
        else if (v.tie) add('{cup} {stage} 시리즈 균형 — {ser}');
      } else {
        add('{team}, {cup} {stage} {game}세트 내줬다 — 시리즈 {ser}', '{opp}에 {game}세트 패배, 아직 시리즈는 끝나지 않았다 ({ser})');
        if (v.last) add('{team}, {stage} 시리즈 {ser} — 최종 세트 승부로 간다');
        else if (v.ep) add('{team}, {stage} 탈락 위기 — 한 세트만 더 내주면 끝 ({ser})', '벼랑 끝에 몰린 {team}… {stage} 시리즈 {ser}');
        else if (v.lead) add('{team}, {stage} {game}세트 패배 — 그래도 시리즈 {ser} 리드');
        else if (v.tie) add('{team}, {stage} 시리즈 원점 — {ser}');
      }
    } else if (v.fn) {
      if (won) {
        add('{team}, {cup} 결승에서 {opp} 꺾고 우승 확정!', '{cup} 정상에 선 {team} — 결승 {opp}전 승리');
        if (v.series) add('{team}, {cup} 결승 시리즈 {ser}로 우승');
      } else {
        add('{team}, {cup} 결승에서 {opp}에 패배 — 준우승', '{cup} 결승 문턱서 {opp}에 무릎 — {team} 준우승');
        if (v.series) add('{team}, {cup} 결승 시리즈 {ser}로 아쉬운 준우승');
      }
    } else if (v.fin) {
      if (won) {
        add('{team}, {cup} {stage} 시리즈 승리 ({ser}) — 다음 라운드 진출!', '{cup} {stage} 통과! {team}, {opp} 꺾고 {ser}');
        if (v.rev) add('{team}, {stage} 역전 시리즈! {ser}로 {opp} 잡았다', '벼랑 끝에서 살아났다 — {team}, {stage} 역스윕');
        if (v.swp) add('{team}, {stage} {ser} 완승 — {opp} 상대로 스윕');
        if (v.deci) add('{team}, {stage} 풀세트 접전 끝에 승리 ({ser})');
      } else {
        add('{team}, {cup} {stage}에서 {opp}에 시리즈 패배 ({ser}) — 여정 마감', '{cup} {stage} 탈락… {team}, {opp}에 {ser} 패배');
        if (v.choke) add('{team}, {stage} 리드를 지키지 못했다 — {ser} 역스윕 허용');
        if (v.swp) add('{team}, {stage}에서 {opp}에 {ser} 완패');
        if (v.deci) add('{team}, {stage} 풀세트 접전 끝 석패 ({ser})');
      }
    } else if (won) {
      add('{team}, {cup} {stage} 승리 — {opp} 꺾고 다음 라운드', '{cup} {stage} 돌파! {team}, {mvp} 활약으로 {opp} 제압', '{team} {cup} {stage} 통과 — 팬들 "다음도 가자!"');
    } else {
      add('{team}, {cup} {stage}에서 {opp}에 패배 — 여정 마감', '{cup} {stage} 탈락… {team}, {opp}에 덜미', '{opp}에 무릎 꿇은 {team} — {cup} 탈락 후폭풍');
    }
    return pickT(L, v);
  }
  /* 대회 결과 본문 한 줄 */
  function cupBody(v, won) {
    const jb = josa(v.team, '은', '는'), st = v.stage || '이번 경기', sg = josa(st, '을', '를');
    if (v.grp) return won
      ? `${v.cup} ${st}에서 승리해 조별리그 ${v.grec}이 됐다. ${v.gsafe ? '토너먼트 진출이 유력해졌다.' : v.glast ? '조 순위가 집계되면 진출 여부가 갈린다.' : `남은 ${v.gleft}경기에서 진출 경쟁이 이어진다.`}`
      : `${v.cup} ${st}에서 패해 조별리그 ${v.grec}이 됐다. ${v.gdanger ? '조 상위 2팀이 올라가는 구조라 진출 경쟁에 빨간불이 켜졌다.' : v.glast ? '조 순위 집계 결과를 지켜봐야 한다.' : '아직 남은 경기가 있어 진출 가능성은 열려 있다.'}`;
    if (v.mid) return won
      ? `${v.cup} ${st} ${v.game}세트를 가져갔다. 시리즈 스코어 ${v.ser}.${v.last ? ' 승부는 최종 세트로 향한다.' : v.mp ? ' 시리즈 승리까지 한 세트만 남았다.' : ' 아직 시리즈는 진행 중이다.'}`
      : `${v.cup} ${st} ${v.game}세트를 내줬다. 시리즈 스코어 ${v.ser}.${v.last ? ' 승부는 최종 세트로 향한다.' : v.ep ? ' 한 세트만 더 내주면 탈락이다.' : ' 아직 시리즈는 끝나지 않았다.'}`;
    if (v.fn) return won
      ? `${v.cup} 결승을 마무리했다${v.ser ? ` (시리즈 ${v.ser})` : ''}. ${jb} 정상에 올랐다.`
      : `${v.cup} 결승에서 ${v.opp}에 졌다${v.ser ? ` (시리즈 ${v.ser})` : ''}. ${jb} 준우승으로 대회를 마쳤다.`;
    if (v.fin) return won
      ? `${v.cup} ${sg} ${v.ser}로 통과해 다음 라운드에 올랐다.${v.rev ? ' 한 세트 뒤진 상황을 뒤집은 역전 시리즈였다.' : v.swp ? ' 한 세트도 내주지 않은 완승이었다.' : v.deci ? ' 최종 세트까지 가는 접전이었다.' : ''}`
      : `${v.cup} 여정은 ${st}에서 막을 내렸다 (시리즈 ${v.ser}).${v.choke ? ' 앞서가던 시리즈가 뒤집힌 점이 뼈아프다.' : v.deci ? ' 최종 세트까지 가는 접전이었지만 한 끗이 모자랐다.' : ''}`;
    return won
      ? `${v.cup} ${sg} 통과했다. 팬 커뮤니티에는 응원 글이 이어졌다.`
      : `${v.cup} 여정은 ${st}에서 막을 내렸다.`;
  }

  /* ----- 경기 결과 ----- */
  function result(G, info, date) {
    const { won, draw, res, M } = info;
    const me = G.teamName, opp = M.teams[1 - M.pIdx].name;
    const score = res && res.score ? `${res.score[M.pIdx]}:${res.score[1 - M.pIdx]}` : (res && res.scoreText) || (won ? '승' : draw ? '무' : '패');      // 내 팀 점수가 앞
    const su = sideMvp(res, M, !won && !draw);                  // 승/무: 내 팀 최다 기여 · 패배: 내 팀 최저 기여(기사에서 지적 대상)
    const mvp = su ? (nickOf(G, M, su) || su.ch.name) : ((res && res.mvpName) || (res && res.mvpFighter ? F(res.mvpFighter) : '에이스'));
    const v = { team: me, opp, mvp, score };
    const cupK = M.kind !== 'league';
    Object.assign(v, base(G), { cup: cupK && M.t ? M.t.name : '', stage: stageOf(M), streak: G.streak || 0, big: res && res.score ? Math.abs(res.score[0] - res.score[1]) : 0, sudden: !!(res && res.sudden) });
    if (!cupK) { v.rank = rk(G, 'player'); try { v.rankLow = v.rank >= Math.ceil(League.sorted(G).length * 0.7); } catch (e) {} }
    if (cupK) Object.assign(v, matchCtx(M, won), perfCtx(G, res, M), { bd: (!won && !draw && su) ? (su.deaths || 0) : 0 });
    Object.assign(v, achCtx(G));
    const mood = draw ? 'neutral' : won ? 'win' : 'lose';
    const repDelta = applyMatchRep(G, info);
    const rep = ensureRep(G);
    const rated = rateLineup(G, info);
    /* 경기 결과로 폼/멘탈이 변동된 뒤, 높은 확률로 기본값(55/70)으로 복구. 복구 안 되면 다음 경기 AI에 영향. 내 선수단 전체에만 적용(시설 기본값) */
    if (G.club && G.club.roster) {
      G.club.roster.forEach(pid => {
        const p = Pros.get(G, pid); if (!p) return;
        ensureProMood(p);
        if (Math.random() < 0.75) {          // 약 75% 확률로 원상복구 (기본값은 구장 시설 레벨만큼 상승)
          const bs = Facility.base(G);
          p.form = bs.form;
          p.mental = bs.mental; p.fxb = 1;
        }
      });
    }

    let head;
    if (draw) head = rnd([`{team} vs {opp}, 무승부 — 여론도 애매`, `점수 나눠 가짐 {score}. 양쪽 팬 조용`]);
    else if (won) head = rnd([
      `{team}, {opp} 잡고 승리 ㅅㅅ — {score}`,
      `{mvp} 캐리로 {team} 승! 커뮤니티 분위기 좋음`,
      G.streak >= 3 ? `{team} {streak}연승 질주 ㅋㅋㅋ`.replace('{streak}', G.streak) : `{team} 승리. 감독 평판 ${rep.v}로 ${repDelta >= 0 ? '상승' : '하락'}`
    ]);
    else head = rnd([
      `{team}, {opp}에 패배… 여론 싸늘`,
      `또 짐 ㅋㅋ {score} — 감독 무능 논란`,
      `{opp}에 덜미. 선수 개개인 평가 갈림`
    ]);
    if (cupK && !draw && (v.grp || v.series || chance(0.75))) head = cupHead(v, won) || head;

    const body = [
      fill(draw ? '{team:과/와} {opp:이/가} {score}로 비겼다.' : won ? '{team:은/는} {opp}를 꺾고 승리했다. 스코어 {score}.' : '{team:은/는} {opp}에 패했다. 스코어 {score}.', v),
      won ? fill('{mvp} 활약이 돋보였다는 반응이 많다.' , v) : (!draw ? fill('패인으로 {mvp} 쪽 동선/교전 선택이 도마에 올랐다.', v) : '결정타가 없던 경기라는 평.'),
      `감독 평판 ${rep.v} (${repLabel(rep.v)}) · 변동 ${repDelta >= 0 ? '+' : ''}${repDelta} — ${rep.why || ''}`,
      '【선수 평가】',
      ...rated.lines
    ];

    if (cupK && !draw) body.splice(1, 0, cupBody(v, won));
    const tones = mood === 'win'
      ? ['hype', 'cheer', 'meme', 'analyst', 'rival', 'salty', 'cheer', 'cope', 'toxic', 'hype']
      : mood === 'lose'
        ? ['salty', 'toxic', 'cheer', 'meme', 'analyst', 'cope', 'cheer', 'rival', 'hype', 'toxic']
        : ['analyst', 'cheer', 'meme', 'cope', 'salty', 'hype'];

    matchExtras(G, info, date, v, rated);                           // 인터뷰·논란·상대 반응·연승 기록 등 부가 소식 (결과 기사보다 먼저 쌓아 결과가 위에 보이게)
    return mk(G, date, 'result', M.kind === 'league' ? 'me' : 'intl', fill(head, v).replace(/\s{2,}/g, ' '), body, comments(mood, v, 10, tones), {
      hot: !draw,
      repDelta,
      ratings: rated.ratings,
      dupKey: 'rs' + M.label + opp + League.isoDate(date)
    });
  }

  /* ----- 경기 후 전투 분석 칼럼 (res.rec 기반 · 내 경기 전용) ----- */
  const AN = () => CONFIG.news.analysis;
  const tps = () => 1000 / CONFIG.battle.tickMs;
  const fmtT = t => { const s = Math.round(t / tps()); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  const S = (pool, v) => fill(rnd(pool), v).replace(/\s{2,}/g, ' ').trim();
  const num = n => Math.round(n).toLocaleString();
  const HOW = { deliver: '코어 제출' };
  const bossName = b => (CONFIG.bossDefs && CONFIG.bossDefs[b.def] && CONFIG.bossDefs[b.def].name) || (b.kind === 'mid' ? '중앙 보스' : '후반 보스');
  const optName = (list, c, id) => { const k = list.find(x => x.id === c), o = k && k.options.find(x => x.id === id); return o ? o.name : id; };
  const tacVal = (list, raw, c) => { const k = list.find(x => x.id === c), v = raw && raw[c]; return v && k && k.options.some(o => o.id === v[0]) ? v[0] : (k ? k.neutral : ''); };

  function nickOf(G, M, u) {
    if (u.nick) return u.nick;
    if (u.team !== M.pIdx) return '';
    const line = (G.club && G.club.lineup ? G.club.lineup : []).filter(Boolean), p = line[u.slot] && Pros.get(G, line[u.slot]);
    return (p && p.nick) || '';
  }
  const whoOf = (G, M, u) => { const nk = nickOf(G, M, u); return { who: nk || u.ch.name, chv: nk ? fill('{c:으로/로}', { c: u.ch.name }) : '', nick: nk, ch: u.ch.name }; };


  function wantAnalysis(res, M) {
    const A = AN(); if (!A || A.mode === 'off') return false;
    if (A.mode === 'all') return true;
    if (M.kind !== 'league' || res.sudden || Math.abs(res.score[0] - res.score[1]) >= A.bigDiff) return true;
    return A.mode === 'chance' && chance(A.chance);
  }

  function digest(G, info) {
    const { res, M } = info, R = res.rec, my = M.pIdx, op = 1 - my, A = AN();
    const us = res.units, mine = us.filter(u => u.team === my), theirs = us.filter(u => u.team === op), byId = {};
    us.forEach(u => { byId[u.id] = u; });
    const sum = (l, k) => l.reduce((s, u) => s + (u[k] || 0), 0), con = u => Battle.mvpScore(u);
    const lead = [0, 0], s = [0, 0];
    R.pts.forEach(e => { s[e.team] += e.pts; const d = s[0] - s[1]; lead[0] = Math.max(lead[0], d); lead[1] = Math.max(lead[1], -d); });
    let fight = null; const ks = R.kills, W = Math.round(A.fightSec * tps());
    for (let i = 0; i < ks.length; i++) {
      let j = i; while (j + 1 < ks.length && ks[j + 1].t - ks[i].t <= W) j++;
      const n = j - i + 1; if (n < A.fightMin) continue;
      const c = [0, 0]; for (let q = i; q <= j; q++) if (ks[q].kt === 0 || ks[q].kt === 1) c[ks[q].kt]++;
      const gap = Math.abs(c[0] - c[1]);
      if (!fight || n > fight.n || (n === fight.n && gap > fight.gap)) fight = { from: ks[i].t, to: ks[j].t, n, c, gap, win: c[0] === c[1] ? -1 : (c[0] > c[1] ? 0 : 1) };
    }
    const D = {
      G, M, res, R, my, op, me: G.teamName, opp: M.teams[op].name, mine, theirs, byId, con, lead, fight,
      pv: u => whoOf(G, M, u), nm: u => whoOf(G, M, u).who,
      mineTot: mine.reduce((q, u) => q + con(u), 0), mineTaken: sum(mine, 'taken'),
      k: [sum(mine, 'kills'), sum(theirs, 'kills')], d: [sum(mine, 'deaths'), sum(theirs, 'deaths')], u: [sum(mine, 'ults'), sum(theirs, 'ults')],
      dl: [sum(mine, 'deliv'), sum(theirs, 'deliv')], dp: [sum(mine, 'dpts'), sum(theirs, 'dpts')], b: [res.bossKills[my], res.bossKills[op]], hp: [Math.round(res.hp[my] * 100), Math.round(res.hp[op] * 100)], sc: [res.score[my], res.score[op]]
    };
    const lf = R.flips[R.flips.length - 1];
    D.lostLead = !!(lf && res.winner === op && lf.team === op && lead[my] >= A.leadGap);
    return D;
  }

  /* 승부처 후보 → 가중치 상위 2개를 시간순으로 */
  function moments(D) {
    const { res, R, my, op, lead } = D, A = AN(), out = [], wt = res.winner, side = t => (t === my ? D.me : D.opp), unit = id => (id ? D.byId[id] : null);
    if (res.sudden) {
      const dep = R.cores.find(e => e.kind === 'deposit' && e.t >= R.suddenAt), sd = dep;
      let txt;
      if (wt === -1) txt = S(P.sudDraw, {});
      else if (res.suddenWinner != null && dep) txt = S(P.sudDep, { t: fmtT(dep.t), who: dep.u && D.byId[dep.u] ? D.nm(D.byId[dep.u]) : (dep.team === my ? D.me : D.opp) });
      else txt = S(P.sudHp, { a: D.hp[0], b: D.hp[1] });
      out.push({ kind: 'sudden', w: 6, t: sd ? sd.t : R.suddenAt, txt, hv: {} });
    }
    const lf = R.flips[R.flips.length - 1];
    if (lf && wt >= 0 && lf.team === wt) {
      const behind = lead[1 - wt], big = behind >= A.leadGap, how = HOW[lf.why] || '득점', t = fmtT(lf.t);
      if (wt === my) out.push({ kind: big ? 'comeback' : 'close', w: big ? 5 : 3, t: lf.t, txt: S(big ? P.comeback : P.closeW, { side: D.me, def: behind, t, how }), hv: { t } });
      else out.push({ kind: big ? 'lostlead' : 'close', w: big ? 5 : 3, t: lf.t, txt: S(big ? P.lostLead : P.closeL, { me: D.me, opp: D.opp, lead: behind, t, how }), hv: { t } });
    }
    const bd = R.boss.filter(b => b.ph === 'down').sort((a, b) => a.t - b.t)[0];
    if (bd) { const t = fmtT(bd.t), boss = bossName(bd); out.push({ kind: 'boss', w: bd.team === wt ? 4 : 2.5, t: bd.t, txt: S(bd.team === wt ? P.bossW : P.bossL, { side: side(bd.team), t, boss, n: bd.n }), hv: { t, boss } }); }
    const f = D.fight;
    if (f && f.gap >= 1) out.push({ kind: 'fight', w: 3.5, t: f.from, txt: S(P.fight, { side: side(f.win), from: fmtT(f.from), to: fmtT(f.to), n: f.n, a: f.c[f.win], b: f.c[1 - f.win], ab: `${f.c[f.win]}:${f.c[1 - f.win]}` }), hv: { t: fmtT(f.from) } });
    if (!R.flips.length && wt >= 0 && Math.abs(res.score[0] - res.score[1]) >= 2) out.push({ kind: 'wire', w: 2, t: R.first ? R.first.t : 0, txt: S(P.wire, { side: side(wt) }), hv: {} });
    out.sort((a, b) => b.w - a.w || Math.random() - 0.5);
    const top = out[0] || null;
    return { top, list: out.slice(0, 2).sort((a, b) => a.t - b.t) };
  }

  function pTurning(D) {
    const { R, res, my } = D, parts = [], f = R.first, won = res.winner === my, draw = res.winner === -1;
    if (f) {
      const k = f.k && D.byId[f.k], vi = D.byId[f.v];
      parts.push(k && vi ? S(f.via && f.via !== '기본 공격' ? P.openKV : P.openK, { side: f.kt === my ? D.me : D.opp, t: fmtT(f.t), kil: D.nm(k), vic: D.nm(vi), via: f.via }) : vi ? S(P.openV, { t: fmtT(f.t), vic: D.nm(vi) }) : '');
    } else parts.push(S(P.openN, { me: D.me, opp: D.opp }));
    const mm = moments(D); mm.list.forEach(m => parts.push(m.txt));
    parts.push(S(draw ? P.endD : won ? P.endW : P.endL, { me: D.me, opp: D.opp, sc: `${D.sc[0]}:${D.sc[1]}`, bb: `${D.b[0]}:${D.b[1]}` }));
    return { text: parts.filter(Boolean).join(' '), top: mm.top };
  }

  function pPlayers(D) {
    const A = AN(), res = D.res, won = res.winner === D.my, draw = res.winner === -1, con = D.con, out = [];
    const best = D.mine.reduce((a, u) => (con(u) > con(a) ? u : a)), share = u => (D.mineTot ? con(u) / D.mineTot : 0);
    out.push(S(best.healed > best.dmg ? P.starH : P.starD, { ...D.pv(best), dmg: num(best.dmg), heal: num(best.healed), k: best.kills, d: best.deaths, pct: Math.round(share(best) * 100) }));
    const rest = D.mine.filter(u => u !== best), worst = rest.reduce((a, u) => (!a || share(u) - u.deaths * A.slumpDeath < share(a) - a.deaths * A.slumpDeath ? u : a), null);
    const slump = worst && (worst.deaths >= A.slumpDeaths || share(worst) <= A.slumpShare);
    if (slump) out.push(S(worst.deaths >= A.slumpDeaths ? P.badD : P.badS, { ...D.pv(worst), dmg: num(worst.dmg), d: worst.deaths, k: worst.kills, pct: Math.round(share(worst) * 100) }));
    else out.push(S(won || draw ? P.noBad : P.noBadL, {}));
    const tk = rest.filter(u => u !== worst).reduce((a, u) => (!a || u.taken > a.taken ? u : a), null);
    if (tk && D.mineTaken && tk.taken / D.mineTaken >= A.tankShare && tk.deaths <= 1) out.push(S(P.tank, { ...D.pv(tk), pct: Math.round(tk.taken / D.mineTaken * 100), taken: num(tk.taken), d: tk.deaths }));
    if (!won) {
      const os = D.theirs.reduce((a, u) => (con(u) > con(a) ? u : a));
      out.push(S(P.oppStar, { ...D.pv(os), opp: D.opp, dmg: num(os.dmg), k: os.kills }));
    }
    if (D.dl[0] + D.dl[1] > 0) out.push(S(P.dlv, { me: D.me, opp: D.opp, a: D.dl[0], b: D.dl[1], ap: D.dp[0], bp: D.dp[1] }));
    const dtop = D.mine.reduce((a, u) => (!a || (u.dpts || 0) > (a.dpts || 0) ? u : a), null);
    if (dtop && dtop.dpts > 0) out.push(S(P.dlvTop, { ...D.pv(dtop), n: dtop.deliv, pts: dtop.dpts }));
    else if (!D.dl[0]) out.push(S(P.dlv0, {}));
    if (D.u[0] === 0) out.push(S(P.ult0, {}));
    else if (D.u[1] - D.u[0] >= 2) out.push(S(P.ultLess, { a: D.u[0], b: D.u[1] }));
    else if (D.u[0] - D.u[1] >= 2) out.push(S(P.ultMore, { a: D.u[0], b: D.u[1] }));
    return out.join(' ');
  }

  /* 개인 지시가 결과와 이어졌는지: +면 성공, -면 실패, 0이면 언급 안 함 */
  function judgeTac(c, id, u, D, A) {
    const sh = D.mineTot ? (u.dmg + u.healed) / D.mineTot : 0, tk = D.mineTaken ? u.taken / D.mineTaken : 0;
    if (c === 'act' && id === 'rush') return u.deaths >= A.rushDeaths ? -2 : (u.kills >= 2 && u.deaths <= 1 ? 2 : 0);
    if (c === 'act' && id === 'retreat') return u.deaths <= 1 && sh >= 0.3 ? 2 : (sh < A.slumpShare ? -1 : 0);
    if (c === 'mission' && id === 'hunt') return u.kills >= 2 ? 2 : (u.kills === 0 && u.deaths >= 2 ? -2 : 0);
    if (c === 'mission' && id === 'collect') return u.coresIn >= 2 ? 2 : (u.coresIn === 0 && u.deaths >= 2 ? -2 : 0);
    if (c === 'mission' && id === 'ambush') return u.kills >= 1 ? 1 : (u.deaths >= A.rushDeaths ? -1 : 0);
    if (c === 'mission') return u.deaths <= 1 ? 1 : (u.deaths >= A.rushDeaths ? -1 : 0);
    if (c === 'pos' && id === 'front') return u.deaths >= A.rushDeaths ? -2 : (u.deaths <= 1 && tk >= A.tankShare ? 2 : 0);
    if (c === 'pos' && id === 'cover') return u.deaths <= 1 && sh >= 0.3 ? 2 : 0;
    if (c === 'aim') return u.kills >= 2 ? 1 : (u.kills === 0 && u.deaths >= 2 ? -1 : 0);
    if (c === 'ult' && id === 'burst') return u.ults >= 2 ? 1 : 0;
    if (c === 'ult' && (id === 'save' || id === 'clutch')) return u.ults === 0 ? -1 : 0;
    return 0;
  }

  /* 밴픽 카운터: 상성표(CONFIG.news.analysis.counter)로 양 팀 조합을 비교 */
  function counterRead(D) {
    const A = AN(), { M, my, op, res } = D, rl = id => (CONFIG.fighters[id] || {}).role, mf = M.picks[my] || [], tf = M.picks[op] || [], won = res.winner === my;
    let s = 0, good = null, bad = null;
    mf.forEach(a => tf.forEach(b => {
      const ra = rl(a), rb = rl(b);
      if ((A.counter[ra] || []).includes(rb)) { s++; good = good || [a, b]; }
      if ((A.counter[rb] || []).includes(ra)) { s--; bad = bad || [a, b]; }
    }));
    D.ctr = s;
    let t = s > 0 ? S(won ? P.ctrPW : P.ctrPL, { gA: F(good[0]), gB: F(good[1]) })
      : s < 0 ? S(won ? P.ctrNW : P.ctrNL, { bA: F(bad[1]), mA: F(bad[0]), opp: D.opp })
        : S(P.ctrE, {});
    const bans = ((M.bans && M.bans[my]) || []).map(F);
    if (bans.length && chance(0.5)) t += ' ' + S(P.ban, { ban: bans[0] });
    return t;
  }

  function pTactics(D) {
    const A = AN(), { M, res, my, op } = D, won = res.winner === my, ok = won || res.winner === -1, T = CONFIG.tactics, mt = M.teams[my], st = mt.strategy, out = [];
    const sv = id => tacVal(T.team, st, id), nmOf = id => optName(T.team, id, sv(id));
    const [kA, kB] = D.k, [bA, bB] = D.b;
    const stance = STANCE[sv('stance')] ? sv('stance') : 'balanced';
    const good = { slay: kA > kB, boss: bA > bB || (bA === bB && won), collect: D.dp[0] >= D.dp[1], defend: ok, balanced: won }[stance];
    let line = S(STANCE[stance][good ? 'g' : 'b'], { nm: nmOf('stance'), kk: `${kA}:${kB}`, bb: `${bA}:${bB}`, hpA: D.hp[0], hpB: D.hp[1], dA: D.d[0], dl: `${D.dl[0]}:${D.dl[1]}`, opp: D.opp });
    const os = optName(T.team, 'stance', tacVal(T.team, M.teams[op].strategy, 'stance'));
    if (os !== nmOf('stance')) line += ` 상대 ${D.opp}의 기조는 '${os}'.`;
    out.push(line);
    out.push(counterRead(D));
    const picks = [];
    D.mine.forEach(u => {
      const raw = mt.tactics && mt.tactics[u.slot]; if (!raw) return;
      ['act', 'mission', 'pos', 'aim', 'ult'].forEach(c => {
        const cat = T.categories.find(x => x.id === c), id = cat ? tacVal(T.categories, raw, c) : ''; if (!cat || id === cat.neutral) return;
        const sc = judgeTac(c, id, u, D, A); if (sc) picks.push({ u, c, id, sc, cat: cat.name });
      });
    });
    picks.sort((a, b) => Math.abs(b.sc) - Math.abs(a.sc) || Math.random() - 0.5);
    const used = new Set();
    picks.forEach(p => {
      if (used.size >= A.maxTactic || used.has(p.u.id)) return; used.add(p.u.id);
      out.push(S(p.sc > 0 ? P.tacG : P.tacB, { ...D.pv(p.u), opt: optName(T.categories, p.c, p.id), cat: p.cat, k: p.u.kills, d: p.u.deaths }));
    });
    if (!used.size) out.push(S(P.tacNone, {}));
    const bp = sv('boss');
    if (BOSSP[bp]) out.push(S(BOSSP[bp][{ contest: bA > bB, steal: bA >= 1, yield: kA > kB }[bp] ? 'g' : 'b'], { nm: nmOf('boss'), bA, bb: `${bA}:${bB}`, kk: `${kA}:${kB}` }));
    const ld = sv('lead'), tr = sv('trail');
    if (SCOREP[ld] && D.lead[my] >= 2) out.push(S(SCOREP[ld][won ? 'g' : 'b'], { nm: nmOf('lead') }));
    else if (SCOREP[tr] && D.lead[op] >= 2) out.push(S(SCOREP[tr][won ? 'g' : 'b'], { nm: nmOf('trail') }));
    const mo = ((res.rec && res.rec.orders) || []).filter(o => o.team === my);
    if (mo.length) {
      const OC = CONFIG.orders, nameOf = o => ((o.scope === 'team' ? OC.team : OC.unit).find(d => d.id === o.id) || {}).name || o.id;
      const rd = o => ({ boss: bA > bB, bossWait: bA >= 1, kill: kA > kB, wave: D.dp[0] >= D.dp[1], convoy: D.dp[0] >= D.dp[1], ambush: ok, retreat: ok })[o.id];
      const judged = mo.filter(o => rd(o) !== undefined), good = judged.filter(rd), bad = judged.filter(o => !rd(o));
      let t = `지휘 ${mo.length}회(${[...new Set(mo.map(nameOf))].slice(0, 3).join('·')}).`;
      if (good.length) t += ` '${nameOf(good[0])}' 지시가 통했다.`;
      if (bad.length) t += ` '${nameOf(bad[0])}' 지시는 성과가 아쉬웠다.`;
      out.push(t);
    }
    return out.join(' ');
  }

  function pNext(D) {
    const A = AN(), { G, M, res, my } = D, won = res.winner === my, draw = res.winner === -1, T = [];
    if (D.d[0] >= A.deathsHigh) T.push({ p: 5, txt: S(['재출격 공백을 줄이는 것이 최우선이다. 이번 경기 팀 데스는 {d}회였다.', '무리한 교전을 줄여 데스({d}회)부터 관리해야 한다.'], { d: D.d[0] }) });
    if (D.lostLead) T.push({ p: 4, txt: S(['앞서던 점수를 지키는 법이 숙제다. 리드 중 \'굳히기\' 지침을 검토해 볼 만하다.', '리드를 잡은 뒤 흐름을 놓친 장면을 되짚어야 한다.'], {}) });
    if (D.dl[0] < D.dl[1]) T.push({ p: 4, txt: S(['코어 제출에서 {ab:으로/로} 밀렸다. 운반자 호위와 제출 시점 설정을 다시 점검하자.', '제출 횟수({a}:{b})를 따라잡을 수집 동선이 필요하다.'], { a: D.dl[0], b: D.dl[1], ab: `${D.dl[0]}:${D.dl[1]}` }) });
    if (D.b[0] < D.b[1]) T.push({ p: 4, txt: S(['보스 싸움에서 {ab:으로/로} 밀렸다. 등장 시각에 맞춘 합류와 보스 방침을 다시 점검하자.', '보스 타이밍에서의 손해({a}:{b})를 줄이는 것이 과제다.'], { a: D.b[0], b: D.b[1], ab: `${D.b[0]}:${D.b[1]}` }) });
    if (res.sudden && !won && !draw) T.push({ p: 3, txt: S(['정규 시간 안에 점수 차를 벌려 서든데스를 피하는 운영이 필요하다.'], {}) });
    if (D.u[0] <= A.ultLow) T.push({ p: 3, txt: S(['궁극기 사용이 적었다. 궁 타이밍 설정과 자원 관리를 손볼 필요가 있다.', '궁극기를 아끼다 놓친 장면이 없었는지 확인해 보자.'], {}) });
    if (D.k[0] < D.k[1]) T.push({ p: 3, txt: S(['교전에서 {ab:으로/로} 밀린 만큼 포지션과 집중 지시를 다시 점검할 필요가 있다.', '처치 수({a}:{b})를 따라잡을 교전 구도가 필요하다.'], { a: D.k[0], b: D.k[1], ab: `${D.k[0]}:${D.k[1]}` }) });
    if (D.ctr < 0) T.push({ p: 2, txt: S(['밴픽 단계에서 상성 열세를 피하는 선택이 필요하다.', '다음엔 상대 조합을 의식한 밴 카드가 과제다.'], {}) });
    if (won) {
      const os = D.theirs.reduce((a, u) => (D.con(u) > D.con(a) ? u : a));
      T.push({ p: 1, txt: S(['지금의 운영을 유지하되 상대 {who:을/를} 더 일찍 끊을 방법을 찾아야 한다.', '흐름은 좋다. 승리에 취하지 말고 폼과 멘탈 관리에 신경 쓰자.'], { who: D.nm(os) }) });
    }
    if (!T.length) T.push({ p: 0, txt: S(['큰 약점은 보이지 않는다. 지금의 균형을 유지하면서 변수 관리에 집중하자.', '뚜렷한 숙제는 없다. 다음 경기도 같은 밸런스로 가면 된다.'], {}) });
    T.sort((a, b) => b.p - a.p || Math.random() - 0.5);
    let intro = '';
    if (M.kind === 'league') {
      const nm = League.playerMatch(G), oid = nm && (nm.a === 'player' ? nm.b : nm.a);
      if (oid) intro = S(['다음 상대는 {n}, 현재 {r}위({rec}).', '다음 경기는 {n:과/와}의 맞대결 — {r}위({rec}).'], { n: League.name(G, oid), r: rk(G, oid), rec: rec(G, oid) });
    }
    return [intro, ...T.slice(0, A.maxTask).map(x => x.txt)].filter(Boolean).join(' ');
  }

  function analysis(G, info, date) {
    const { won, draw, res, M } = info;
    if (!res || !res.rec || !res.units || !res.units.length || !M || !M.teams || !M.picks || !wantAnalysis(res, M)) return null;
    try {
      const D = digest(G, info), mood = draw ? 'neutral' : won ? 'win' : 'lose';
      const t1 = pTurning(D), body = ['【승부처】 ' + t1.text, '【수훈·부진】 ' + pPlayers(D), '【전술 평가】 ' + pTactics(D), '【다음 과제】 ' + pNext(D)];
      const top = t1.top, pool = HEAD[top ? top.kind : (draw ? 'draw' : won ? 'win' : 'lose')];
      const star = D.mine.reduce((a, u) => (D.con(u) > D.con(a) ? u : a)), head = S(pool, { me: D.me, opp: D.opp, ...(top ? top.hv : {}) });
      const v = { ...base(G), team: D.me, opp: D.opp, mvp: D.nm(star), score: `${D.sc[0]}:${D.sc[1]}` };
      return mk(G, date, 'analysis', 'me', head, body, comments(mood, v, 5, ['analyst', 'analyst', 'meme', mood === 'lose' ? 'salty' : 'hype', 'cope']), { dupKey: 'an' + M.label + D.opp + League.isoDate(date) });
    } catch (e) { console.warn('News.analysis 실패', e); return null; }
  }

  /* ----- 라운드 종료 ----- */
  function afterRound(G, date) {
    const rows = League.sorted(G), me = rows.findIndex(t => t.id === 'player') + 1;
    const lead = rows[0], v = { ...base(G), team: G.teamName, opp: lead.name, mvp: '', score: '' };
    const rep = ensureRep(G);
    // 순위 보너스/패널티 (소폭)
    if (me === 1) shiftRep(G, 1, '단독 선두 여론');
    const head = rnd([
      `${League.lgOf(G).name} ${G.league.round}라운드 마감 — 선두 ${lead.name}`,
      `순위표 갱신: ${G.teamName} ${me}위 / 평판 ${rep.v}`
    ]);
    const body = [
      `${G.league.round}라운드가 끝났다. 선두는 ${lead.name}(${lead.w}승 ${lead.l}패).`,
      `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위. 감독 평판은 ${rep.v}(${repLabel(rep.v)}).`,
      me <= 3 ? '상위권 싸움 깊게 물고 있다는 평.' : me >= Math.ceil(rows.length * 0.7) ? '강등권 공포 밈이 돌기 시작.' : '중위권 정체라는 냉정한 시선.'
    ];
    return mk(G, date, 'round', 'league', head, body, comments(me <= 3 ? 'win' : me >= rows.length - 2 ? 'lose' : 'neutral', v, 5));
  }

  /* ----- 경기 후 부가 소식: 수훈/감독 인터뷰, 부진 논란, 상대 반응, 연승 기록, 팬 커뮤니티 ----- */
  function matchExtras(G, info, date, v, rated) {
    const { won, draw, res, M } = info, cup = M.kind !== 'league', scope = cup ? 'intl' : 'me', key = M.label + v.opp + League.isoDate(date);
    const jb = josa(G.teamName, '은', '는');

    /* 1) 인터뷰 — 이기면 수훈 선수, 지면 감독 (대회는 항상) */
    if (cup || chance(won ? 0.6 : 0.4)) {
      if (won || draw) {
        const su = sideMvp(res, M, false);
        if (su) {
          const w = whoOf(G, M, su), vv = { ...v, who: w.who }, [h, t] = quoteFor('win', vv, su);
          const stat = `${w.who}${w.nick ? '(' + w.ch + ')' : ''} 이날 기록: 처치 ${su.kills}회 · 피해 ${num(su.dmg)} · 데스 ${su.deaths}회${su.deliv ? ' · 코어 제출 ' + su.deliv + '회' : ''}${su.healed ? ' · 치유 ' + num(su.healed) : ''}`;
          const [, ct] = quoteFor('coachWin', vv, null);
          mk(G, date, 'interview', scope, `[수훈 인터뷰] ${w.who}, "${h}"`, [
            `${G.teamName} ${w.who} 선수가 경기 후 인터뷰에서 ${fill('{opp:과/와}', vv)}의 ${v.mid ? v.game + '세트' : '경기'}를 돌아봤다.`,
            stat,
            `"${t}"`,
            `감독은 "${ct}"라고 덧붙였다.`
          ], eventComments('itvWin', vv, 6), { dupKey: 'iv' + key });
        }
      } else {
        const vv = { ...v }, [h, t] = quoteFor('lose', vv, null), bad = sideMvp(res, M, true), wb = bad ? whoOf(G, M, bad) : null;
        mk(G, date, 'interview', scope, `[감독 인터뷰] ${G.teamName} 감독, "${h}"`, [
          `${jb} ${v.opp}에게 ${v.mid ? v.game + '세트를 내준' : '패한'} 뒤 감독이 취재진 앞에 섰다.`,
          `"${t}"`,
          wb ? `${wb.who} 선수는 경기 직후 고개를 숙인 채 인터뷰를 사양했다.` : ''
        ], eventComments('itvLose', vv, 6), { dupKey: 'iv' + key });
      }
    }

    /* 2) 부진 논란 — 선수 평가가 '비난'일 때 */
    const bad = (rated.ratings || []).filter(r => r.tag === '비난');
    if (bad.length && chance(0.6)) {
      const r = rnd(bad), vv = { ...v, who: r.nick };
      mk(G, date, 'feature', 'me', `${r.nick} 부진 논란 — 팬들 "교체해라" vs "감싸자"`, [
        `${r.nick}의 이날 경기력을 두고 팬 커뮤니티에서 의견이 갈리고 있다.`,
        `경기 후 평가 기준 폼 ${r.form} · 멘탈 ${r.mental}.`,
        '교체를 요구하는 쪽과 "한 경기로 판단하지 말자"는 쪽이 팽팽히 맞서고 있다.'
      ], eventComments('controv', vv, 6), { dupKey: 'cv' + key });
    }

    /* 3) 상대팀 반응 */
    if (!draw && chance(cup ? 0.7 : 0.3)) {
      const vv = { ...v }, [h, t] = quoteFor(won ? 'oppWin' : 'oppLose', { ...v, team: G.teamName }, null);
      mk(G, date, 'interview', scope, `[상대 반응] ${v.opp} 감독, "${h}"`, [
        `${josa(v.opp, '은', '는')} 경기 후 공식 코멘트를 냈다.`,
        `"${t}"`
      ], eventComments('oppReact', vv, 5), { dupKey: 'op' + key });
    }

    /* 6) 다전제·조별리그 상황 기사 (매치 포인트 / 탈락 위기 / 최종 세트 / 역스윕 / 진출 경쟁) */
    if (v.mid && (v.mp || v.ep || v.last)) {
      const kind = v.last ? 'serLast' : v.mp ? 'serMp' : 'serEp', os = josa(v.opp, '을', '를');
      mk(G, date, 'feature', 'intl',
        v.last ? `${v.team}, ${v.cup} ${v.stage} 최종 세트로 — 시리즈 ${v.ser}` : v.mp ? `${v.team}, ${v.stage} 매치 포인트 — 시리즈 ${v.ser}` : `${v.team}, ${v.stage} 탈락 위기 — 시리즈 ${v.ser}`,
        v.last ? [`${v.cup} ${v.stage}가 최종 세트로 향한다.`, `시리즈 ${v.ser}. 이긴 쪽이 다음 라운드에 오른다.`, '피어리스 규칙으로 앞 세트 파이터는 쓸 수 없어 남은 풀에서의 선택이 승부를 가를 전망이다.']
          : v.mp ? [`${jb} ${os} 상대로 시리즈 ${v.ser}로 앞서며 승리까지 한 세트를 남겼다.`, '상대가 벼랑 끝에서 리스크 큰 픽을 꺼낼 수 있다는 분석이 나온다.', '커뮤니티는 기대와 불안이 섞인 분위기다.']
            : [`${jb} ${v.opp}에 시리즈 ${v.ser}로 몰렸다. 한 세트만 더 내주면 ${v.stage}에서 탈락한다.`, '세트 사이 밴픽 수정이 최대 변수로 꼽힌다.', '팬들은 "아직 끝나지 않았다"며 응원을 이어가고 있다.'],
        eventComments(kind, v, 6), { hot: true, dupKey: 'sr' + key + v.ser });
    }
    if (v.fin && !v.fn && (v.rev || v.choke || (v.swp && won))) {
      const kind = v.rev ? 'serRev' : v.choke ? 'serChoke' : 'serSweep';
      mk(G, date, 'feature', 'intl',
        v.rev ? `${v.team}, ${v.stage} 역전 시리즈 — ${v.ser}로 뒤집었다` : v.choke ? `${v.team}, ${v.stage} 리드 날렸다 — ${v.ser} 역전패` : `${v.team}, ${v.stage} ${v.ser} 완승`,
        v.rev ? [`${jb} 한 세트 뒤진 상황에서 ${v.opp}에 시리즈를 뒤집었다 (${v.ser}).`, '세트 사이 밴픽 조정이 먹혔다는 평가가 나온다.']
          : v.choke ? [`${jb} 앞서가던 시리즈를 ${v.opp}에 뒤집혔다 (${v.ser}).`, '리드를 잡은 뒤 세트에서 조합 변화가 없었다는 지적이 나온다.']
            : [`${jb} ${v.opp}를 한 세트도 내주지 않고 꺾었다 (${v.ser}).`, '피어리스 풀 관리까지 완벽했다는 평가다.'],
        eventComments(kind, v, 6), { hot: true, dupKey: 'sd' + key + v.ser });
    }
    if (v.grp && ((won && v.gsafe) || (!won && v.gdanger) || v.glast)) {
      const kind = v.glast ? 'grpLast' : won ? 'grpSafe' : 'grpDanger';
      mk(G, date, 'feature', 'intl',
        v.glast ? `${v.team}, ${v.cup} 조별리그 마지막 경기 종료 — ${v.grec}` : won ? `${v.team}, ${v.cup} 조별리그 ${v.grec} — 진출 유력` : `${v.team}, ${v.cup} 조별리그 ${v.grec} — 진출 경쟁 빨간불`,
        v.glast ? [`${jb} ${v.cup} 조별리그를 ${v.grec}로 마쳤다.`, '진출 여부는 조 순위 집계 결과로 결정된다.']
          : won ? [`${jb} ${v.opp}를 꺾고 조별리그 ${v.grec}가 됐다.`, '조 상위 2팀이 토너먼트에 오르는 만큼 진출 가능성이 높아졌다.']
            : [`${jb} ${josa(v.opp, '에게', '에게')} 지며 조별리그 ${v.grec}가 됐다.`, '조 상위 2팀이 올라가는 구조라 남은 경기가 사실상 승부처다.'],
        eventComments(kind, v, 6), { dupKey: 'gp' + key });
    }
    if (v.top && !v.mid && chance(cup ? 0.6 : 0.35) || (v.top && v.mid && chance(0.35))) {
      const kind = v.pk >= 4 ? 'perfKill' : v.pdl >= 3 ? 'perfDeliv' : v.clean && v.pk >= 2 && won ? 'perfClean' : null;
      if (kind) {
        const head = !won && kind === 'perfKill' ? `[활약] 패배 속 빛난 ${v.top} — 처치 ${v.pk}회` : kind === 'perfKill' ? `[활약] ${v.top}, 처치 ${v.pk}회로 ${v.opp}전 지배` : kind === 'perfDeliv' ? `[활약] ${v.top}, 코어 ${v.pdl}회 제출 — ${v.team}의 운반 머신` : `[활약] ${v.top}, 데스 0 — 무결점 경기`;
        mk(G, date, 'feature', scope, head, [
          `${v.top} 이날 기록: 처치 ${v.pk}회 · 코어 제출 ${v.pdl}회 · 데스 ${v.pdeath}회`,
          won ? '팬 커뮤니티에는 활약상을 담은 게시물이 이어졌다.' : '팀은 졌지만 개인 기량만큼은 인정해야 한다는 반응이 나온다.'
        ], eventComments(kind, { ...v, who: v.top }, 6), { dupKey: 'pf' + key });
      }
    }

    /* 4) 연승 기록 */
    if (won && !cup && [3, 5, 7, 10].includes(G.streak)) {
      const n = G.streak, vv = { ...v, streak: n };
      mk(G, date, 'feature', 'me', `${G.teamName}, ${n}연승 — ${n >= 5 ? '구단 기록 경신 분위기' : '상승세 본격화'}`, [
        `${jb} ${n}연승을 달리며 리그 판도를 흔들고 있다.`,
        v.rank ? `현재 ${v.rank}위(${rec(G, 'player')}).` : '',
        n >= 5 ? '커뮤니티는 벌써 우승 얘기를 꺼내기 시작했다.' : '팬들은 "이 기세 그대로"를 외치고 있다.'
      ], eventComments('streak', vv, 6), { dupKey: 'st' + key });
    }

    /* 5) 팬 커뮤니티 베스트글 */
    if (chance(cup ? 0.3 : 0.15)) {
      const who = (won && v.mvp && v.mvp !== '에이스') ? v.mvp : (v.star || v.team);
      mk(G, date, 'fan', scope, `[팬 커뮤니티] "${who} 짤" 베스트 등극`, [
        `경기 직후 올라온 "${who}" 관련 짤이 커뮤니티 베스트에 올랐다.`,
        '해외 팬들까지 퍼가며 조회수가 빠르게 늘고 있다.',
        won ? '이긴 날의 분위기가 그대로 담긴 게시물이라는 평.' : '진 날에도 웃을 수 있는 게 팬덤이라는 반응.'
      ], eventComments('fan', { ...v, who }, 5), { dupKey: 'fn' + key });
    }
  }

  /* ----- 대회 개막: 진출 성공/실패에 따라 다른 기사 ----- */
  function bubble(G, t) { try { const seeds = t.seeds || []; const r = League.sorted(G).find(x => !seeds.includes(x.id)); return r ? r.name : ''; } catch (e) { return ''; } }
  const KIND_LINE = { msi: 'MSI는 전반기를 마친 상위 팀들이 모이는 첫 국제 무대다.', worlds: '월드 챔피언십은 한 해 농사를 결정짓는 최종 무대다.', playoff: '정규시즌 상위 팀들이 우승 트로피를 놓고 맞붙는 포스트시즌이다.' };
  function tourStart(G, kind, t, date) {
    const inField = !!(t.seeds && t.seeds.includes('player')), me = G.teamName, jb = josa(me, '은', '는');
    const v = { ...base(G), cup: t.name, opp: bubble(G, t), mvp: '', score: '' };
    const field = (t.seeds || []).map(id => League.name(G, id)).filter(Boolean), rank = rk(G, 'player'), rep = ensureRep(G);
    const cut = kind === 'playoff' ? CONFIG.league.playoffTeams : CONFIG.league.intl[kind].teams;
    if (inField) {
      const [ch, ct] = quoteFor('qualCoach', v, null), [sh, st] = v.star ? quoteFor('qualStar', v, null) : [null, null];
      mk(G, date, 'interview', 'intl', `[진출 소감] ${sh ? `${v.star}, "${sh}"` : `감독, "${ch}"`}`, [
        `${me} ${t.name} 진출이 확정된 뒤 선수단이 소감을 전했다.`,
        sh ? `${v.star}: "${st}"` : '',
        `감독: "${ct}"`
      ], eventComments('itvWin', { ...v, who: v.star || '감독' }, 6));
      const head = rnd([`${me}, ${t.name} 진출 확정!`, `${t.name} 티켓 거머쥔 ${me} — 팬들 "가자!"`, `${me}, ${t.name} 본선 합류… 커뮤니티 축제 분위기`]);
      return mk(G, date, 'tour', 'intl', head, [
        `${t.name} 본선 진출 팀이 확정됐다. ${jb} ${kind === 'worlds' ? '정규시즌과 플레이오프를 거쳐' : `정규시즌 ${rank}위로`} 티켓을 따냈다.`,
        KIND_LINE[kind] || '',
        field.length ? `참가 팀: ${field.join(', ')}.` : '',
        v.star ? `팬들은 ${v.star} 선수를 중심으로 큰 기대감을 드러냈다.` : '',
        `감독 평판 ${rep.v}(${repLabel(rep.v)}). 국제 무대 여론은 냉정하다. 한 경기 한 경기가 평판에 직결된다.`
      ], eventComments('qualify', v, 8), { hot: true });
    }
    const [mh, mt] = quoteFor('missCoach', v, null);
    mk(G, date, 'interview', 'intl', `[감독 인터뷰] ${me} 감독, "${mh}"`, [`${me}의 ${t.name} 진출 실패 후 감독이 입장을 밝혔다.`, `"${mt}"`], eventComments('itvLose', v, 6));
    return mk(G, date, 'tour', 'intl', `${me}, ${t.name} 진출 실패 — 아쉬움 남긴 시즌`, [
      `${t.name} 진출 팀이 확정됐다. ${jb} ${kind === 'playoff' ? '상위권' : `상위 ${cut}팀`} 안에 들지 못했다.`,
      rank ? `정규시즌 ${rank}위(${rec(G, 'player')}).` : '',
      field.length ? `참가 팀: ${field.join(', ')}.` : '',
      `감독 평판 ${rep.v}(${repLabel(rep.v)}). 커뮤니티는 아쉬움과 응원이 엇갈렸다.`
    ], eventComments('miss', { ...v, cup: t.name }, 7), { hot: true });
  }
  function tourRound(G, t, ri, M, date) {
    const lines = (t.rounds[ri] || []).filter(m => m.winner).map(m => {
      const w = League.name(G, m.winner), l = League.name(G, m.winner === m.a ? m.b : m.a), sc = m.bo > 1 && m.wins ? ` (${Math.max(...m.wins)}:${Math.min(...m.wins)})` : ''; return `${w} def. ${l}${sc}`;
    });
    if (!lines.length) return null;
    let rn = ''; try { rn = League.roundName(t, ri); } catch (e) {}
    const pm = (t.rounds[ri] || []).find(m => m.a === 'player' || m.b === 'player'), me = G.teamName;
    const v = { ...base(G), cup: t.name, stage: rn, opp: '', mvp: '', score: '' };
    const grp = !!(t.groups && ri < t.gCount);
    const extra = !pm || !pm.winner ? '' : grp ? `${josa(me, '은', '는')} ${rn}에서 ${pm.winner === 'player' ? '승리' : '패배'}했다.` : pm.winner === 'player' ? `${josa(me, '은', '는')} ${josa(rn || '이번 라운드', '을', '를')} 통과해 다음 라운드에 올랐다.` : `${josa(me, '은', '는')} ${rn || '이번 라운드'}에서 여정을 마쳤다.`;
    const kind = grp || !pm || !pm.winner ? 'cupRound' : pm.winner === 'player' ? 'cupRoundWin' : 'cupRoundLose';
    return mk(G, date, 'tour', 'intl', `${t.name} ${rn || (ri + 1) + '라운드'} 결과`, [`${t.name} 경기가 종료되었다.`, extra, ...lines.slice(0, 6)], eventComments(kind, v, 6));
  }
  function placing(t) {
    if (t.champion === 'player') return { k: 'champ', stage: '' };
    for (let i = t.rounds.length - 1; i >= 0; i--) if (t.rounds[i].some(m => m.a === 'player' || m.b === 'player')) { let st = ''; try { st = t.groups && i < t.gCount ? '조별리그' : League.roundName(t, i); } catch (e) {} return { k: i === t.rounds.length - 1 ? 'runner' : 'out', stage: st }; }
    return { k: 'none', stage: '' };
  }
  function tourEnd(G, kind, date) {
    const t = G[kind], ch = t.champion, nm = League.name(G, ch), me = ch === 'player', pl = placing(t), mt = G.teamName, jb = josa(mt, '은', '는');
    const v = { ...base(G), cup: t.name, opp: nm, champ: nm, stage: pl.stage, mvp: '', score: '' };
    if (me) shiftRep(G, kind === 'worlds' ? 12 : kind === 'msi' ? 8 : 6, `${t.name} 우승`);
    else if (t.seeds && t.seeds.includes('player')) shiftRep(G, -1, `${t.name} 준우승 이하`);
    const rep = ensureRep(G);
    const itv = (kindQ, head, lines, cmKind, cv) => { const [h, q] = quoteFor(kindQ, cv, null); return mk(G, date, 'interview', 'intl', head(h), lines(q), eventComments(cmKind, cv, 6)); };
    if (pl.k === 'champ') {
      const [sh, sq] = v.star ? quoteFor('champStar', v, null) : [null, null], [ch2, cq] = quoteFor('champCoach', v, null);
      mk(G, date, 'interview', 'intl', `[우승 인터뷰] ${sh ? `${v.star}, "${sh}"` : `감독, "${ch2}"`}`, [
        `${t.name} 우승 직후 ${mt} 선수단이 소감을 전했다.`, sh ? `${v.star}: "${sq}"` : '', `감독: "${cq}"`
      ], eventComments('itvWin', { ...v, who: v.star || '감독' }, 6));
    } else if (pl.k === 'runner') {
      itv('runnerCoach', h => `[준우승 인터뷰] ${mt} 감독, "${h}"`, q => [`${t.name} 결승에서 ${nm}에 아쉽게 졌다.`, `"${q}"`], 'itvLose', v);
    } else if (pl.k === 'out') {
      itv('outCoach', h => `[감독 인터뷰] ${mt} 감독, "${h}"`, q => [`${jb} ${t.name} ${pl.stage}에서 탈락했다.`, `"${q}"`], 'itvLose', v);
    } else {
      itv('otherChamp', h => `[우승 인터뷰] ${fill(h, v)}`, q => [`${t.name} 정상에 오른 ${nm}의 인터뷰.`, `"${q}"`], 'others', v);
    }
    const head = pl.k === 'champ' ? rnd([`${mt}, ${t.name} 우승!! 여론 폭발`, `${t.name} 정상에 선 ${mt} — 커뮤니티 눈물바다`, `우승이다! ${mt}, ${t.name} 제패`])
      : pl.k === 'runner' ? rnd([`${mt}, ${t.name} 결승에서 ${nm}에 패배 — 준우승`, `아쉬운 준우승… ${mt}, 결승 문턱서 ${nm}에 무릎`])
        : pl.k === 'out' ? `${mt}, ${t.name} ${pl.stage} 탈락 — ${nm} 우승`
          : `${nm}, ${t.name} 정상 — ${jb} 다음을 기약`;
    const body = [
      `${t.name} 결승 종료. 우승은 ${nm}.`,
      pl.k === 'champ' ? '감독 평판이 크게 올랐다. 커뮤니티도 잠시 칭찬 모드.'
        : pl.k === 'runner' ? `${jb} 결승 무대까지 올랐지만 한 끗이 모자랐다.`
          : pl.k === 'out' ? `${jb} ${pl.stage}에서 여정을 마쳤다.` : '',
      pl.k !== 'none' ? `감독 평판 ${rep.v}(${repLabel(rep.v)}).` : '',
      (pl.k === 'champ' || pl.k === 'runner') && v.star ? `${v.star} 등 선수들을 향한 팬들의 헌사가 이어졌다.` : ''
    ];
    const cmKind = pl.k === 'none' ? 'others' : pl.k;
    return mk(G, date, 'tour', 'intl', head, body, eventComments(cmKind, v, cmKind === 'champ' ? 10 : 8), { hot: true });
  }
  function seasonEnd(G, date) {
    const rank = League.rankOf(G, 'player'), y = League.yearOf(G), v = { ...base(G), opp: '', mvp: '', score: '' };
    shiftRep(G, rank === 1 ? 5 : rank <= 3 ? 2 : rank >= 8 ? -1 : 0, `시즌 ${rank}위 정산`);
    const rep = ensureRep(G);
    return mk(G, date, 'season', 'me', `${y}년 시즌 종료 — ${G.teamName} ${rank}위 · 평판 ${rep.v}`, [
      `${y}년 시즌이 끝났다. 최종 ${rank}위.`,
      `감독 평판 ${rep.v}(${repLabel(rep.v)}).`,
      ...(G.seasonLines || []).map(l => l + '.')
    ], comments(rank <= 3 ? 'win' : 'lose', v, 6));
  }
  function seasonStart(G, date) {
    const y = League.yearOf(G), v = { ...base(G), opp: '', mvp: '', score: '' };
    ensureRep(G);
    // 시즌 시작 시 폼 완만 회귀
    if (G.club && G.club.roster) G.club.roster.forEach(id => {
      const p = Pros.get(G, id); if (!p) return;
      ensureProMood(p);
      p.form = clamp(Math.round(p.form * 0.85 + (50 + Facility.fx(G).form) * 0.15), 0, 100);
    });
    return mk(G, date, 'season', 'league', `${y}년 시즌 개막 — 여론은 리셋에 가깝다`, [
      `${y}년 ${League.lgOf(G).name} 리그 개막.`,
      `${G.teamName} 감독 평판 ${ensureRep(G).v}. 개막 전 기대와 조롱이 공존한다.`
    ], comments('neutral', v, 6, ['hype', 'analyst', 'salty', 'meme', 'cope']), { hot: true });
  }
  function halfEnd(G, date) {
    const lead = League.sorted(G)[0], v = { ...base(G), opp: '', mvp: '', score: '' };
    return mk(G, date, 'season', 'league', `전반기 종료 — 선두 ${lead.name}, MSI 앞두고 여론 분분`, [
      `전반기 종료. 선두 ${lead.name}. ${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${League.rankOf(G, 'player')}위.`,
      '국제전 앞두고 감독 역량 재평가 기사가 나온다.'
    ], comments('neutral', v, 5, ['analyst', 'hype', 'salty', 'meme', 'rival']));
  }
  /* 주제 고정 댓글 — 경기 일반 댓글 풀과 분리 */
  function topicComments(topic, v, n) {
    const team = v.team || '', opp = v.opp || '', champ = v.mvp || '', rate = v.score || '';
    const money = v.money || rate;
    const pools = {
      meta: [
        `${champ} 요즘 진짜 많이 보이긴 함. 밴 우선순위 올려야 하는 거 아니냐`,
        `픽률 ${rate}%면 급등 맞긴 한데, 승률이 따라오는지가 중요함`,
        `연습실에서 ${champ} 연습 영상 돈다던 얘기 있었는데 이거였나`,
        `${champ} 카운터 조합 연구 안 하면 다음 주부터 고생각`,
        `메타 탄다고 무조건 좋은 건 아님. 숙련도 없으면 독임`,
        `우리 팀도 ${champ} 숙련자 있나? 없으면 밴하는 게 나을 듯`,
        `데이터만 보면 납득됨. 감정으로 까지 말자`,
        `${opp}${hasB(opp) ? '이' : '가'} ${champ} 올리면 운영이 많이 달라지긴 함`,
        `밴픽 페이즈부터 ${champ} 체크하는 습관 들여야 함`,
        `급등 챔프는 한동안 과대평가되는 구간 있음. 냉정하게 보자`
      ],
      interview: [
        `우승만 본다는 말은 누구나 하지. 성적으로 증명해야지`,
        `${opp} 감독 인터뷰 톤 보니까 자신 있는 척하는데 성적은 애매했음`,
        `선수들 반응은 어떨지. 감독만 열정 넘치면 소용없음`,
        `말발은 좋은데 밴픽이 못 따라가면 말짱 도루묵`,
        `여론은 한 번만 지면 바로 뒤집힘. 발언 조심해야 함`,
        `${opp} 팬덤은 좋아하겠네. 우리 쪽은 일단 지켜보자`,
        `인터뷰용 멘트 치곤 무난함. 특별한 정보 없음`,
        `다음 빅매치 결과 보고 평가하자. 지금은 말뿐`
      ],
      leak: [
        `${champ} 연습 영상? 고의 유출인지 스파이인지부터 의문`,
        `동선 보면 신규 빌드 연습하는 것 같긴 함`,
        `과한 확대 금지. 연습이랑 실전은 다름`,
        `저 조합 실전 나오면 밴픽 난이도 확 올라감`,
        `${team} 측에서 해명 안 나오면 커뮤니티는 계속 해석할 듯`,
        `영상 퀄 보니까 연습실 캠 유출 쪽 무게가 실림`,
        `카운터 픽 미리 준비하는 팀이 이득 봄`
      ],
      rivalry: [
        `${team} vs ${opp} 관련이면 댓글창 항상 이렇게 됨`,
        `라이벌 팬덤 감성 싸움을 데이터 싸움으로 가져가자`,
        `루머에 발끈하는 거 자체가 라이벌 맞긴 함 ㅋㅋ`,
        `진위 불명인데 감정만 앞서면 양쪽 다 손해야`,
        `${opp} 쪽 커뮤니티도 난리라던데. 시즌 내내 이런 식일 듯`,
        `더비 감성은 인정. 근데 경기력으로 말하자`
      ],
      sponsor_offer: [
        `${opp}${hasB(opp) ? '이' : '가'} 우리 구단에 붙으려는 거면 평판이 어느 정도 회복됐다는 뜻`,
        `금액 ${money}이면 ${v.tier || '스폰서'}치곤 나쁘지 않은데`,
        `광고 붙는 건 좋은데, 성적이 안 받쳐주면 재계약도 없음`,
        `이제 자금 숨통 트이나. 이적시장에서 한 명 더 볼 수 있겠는데`,
        `브랜드 이미지 생각하면 ${opp} 쪽도 손해 보는 계약은 아닐 듯`,
        `수락할지 말지는 연봉 구조랑 맞춰 봐야 함`,
        `커뮤니티: 돈 들어온다 = 좋음. 단, 방심 금지`,
        `평판 ${v.rep || ''} 기준으로 제안 온 거라면 납득됨`
      ],
      sponsor_yes: [
        `${opp} 계약 확정이면 유니폼에 로고 붙겠구만`,
        `+${money} 입금이면 당장 적자 메꾸는 데 도움 됨`,
        `스폰서 붙었다고 성적이 오르는 건 아님. 착각 금물`,
        `이제 구단 운영 여유 생기면 로스터 보강 압박도 커짐`,
        `${opp} 측 보도자료 톤 보니까 장기 파트너 원하나 봄`,
        `팬덤 반응 괜찮네. 적어도 "왜 저런 브랜드" 소리는 없음`,
        `계약금 들어온 김에 연습 시설/분석 인력에 쓰면 좋겠다`
      ],
      sponsor_no: [
        `거절한 이유가 뭐임? 금액 문제인가 조건 문제인가`,
        `단기 자금보다 브랜드 이미지가 안 맞았을 수도`,
        `거절도 전략일 수 있음. 더 큰 스폰서 노리는 건가`,
        `자금 여유 있으면 모를까, 타이트하면 아쉬운 선택`,
        `${opp} 팬들은 황당해하겠다 ㅋㅋ`,
        `여론 반반인 게 정상. 정답은 없음`
      ]
    };
    const list = pools[topic] || pools.meta;
    const out = [], used = new Set();
    const tones = topic.startsWith('sponsor')
      ? ['analyst', 'hype', 'salty', 'meme', 'cope']
      : ['analyst', 'meme', 'salty', 'hype', 'rival', 'toxic'];
    for (let i = 0; i < n; i++) {
      let text = '', guard = 0;
      do { text = rnd(list); guard++; } while (used.has(text) && guard < 12);
      used.add(text);
      const tone = tones[i % tones.length];
      out.push({
        u: nick(),
        tone,
        t: text,
        like: Math.floor(Math.random() * 50) + (tone === 'analyst' ? 18 : 8)
      });
    }
    return out.sort((a, b) => b.like - a.like);
  }

  function gossip(G, date) {
    const ts = G.league.teams.filter(t => t.id !== 'player'); if (!ts.length) return null;
    const lg = G.leagueId;
    const items = [];

    /* 1) 실제 픽률 데이터 기반 메타 가십 (경기 수 충분할 때만) */
    try {
      if (typeof Stats !== 'undefined' && Stats.leagueRates) {
        const rates = Stats.leagueRates(G, lg);
        const pickPack = rates && rates.picks;
        const picks = (pickPack && pickPack.list) || [];
        const games = (pickPack && pickPack.g) || (Stats.get(G).lg[lg] && Stats.get(G).lg[lg].g) || 0;
        if (games >= 6 && picks.length) {
          const top = picks.slice(0, 5);
          const rising = top.filter(p => Math.round(p.rate * 100) >= 18);
          if (rising.length) {
            const p = rnd(rising);
            const nm = F(p.id);
            const pct = Math.round(p.rate * 100);
            items.push({
              topic: 'meta',
              head: `${League.lgOf(G).name} ${nm} 픽률 ${pct}% — 메타 안착?`,
              body: [
                `리그 집계 ${games}경기 기준 ${nm} 픽률이 ${pct}%로 상위권이다.`,
                `연습·밴픽 단계에서 체크 대상이 되고 있다.`,
                `단순 루머가 아니라 리그 기록에 기반한 동향이다.`
              ],
              v: { ...base(G), team: G.teamName, opp: '', mvp: nm, score: String(pct) }
            });
          }
          /* 특정 팀 픽 편중 */
          const t = rnd(ts);
          const tr = Stats.teamRates(G, lg, t.name);
          const tp = (tr && tr.picks && tr.picks.list) || [];
          if (tp.length && Math.round(tp[0].rate * 100) >= 30) {
            const p = tp[0];
            const pct = Math.round(p.rate * 100);
            items.push({
              topic: 'meta',
              head: `${t.name}, ${F(p.id)} 의존도 ${pct}% — 원툴 논란`,
              body: [
                `${t.name} 경기에서 ${F(p.id)} 픽 비중이 ${pct}%에 달한다.`,
                `숙련 픽이면 강점이지만, 밴 당하면 조합이 흔들린다는 지적이 나온다.`,
                `상대 팀 밴픽에서 최우선 견제 대상으로 꼽힐 전망이다.`
              ],
              v: { ...base(G), team: t.name, opp: G.teamName, mvp: F(p.id), score: String(pct) }
            });
          }
        }
      }
    } catch (e) { /* stats 없으면 아래 일반 가십만 */ }

    /* 2) 인터뷰 / 라이벌 루머 (데이터 무관, 댓글은 주제에 맞게) */
    {
      const t = rnd(ts);
      items.push({
        topic: 'interview',
        head: `${t.name} 감독 인터뷰 "목표는 우승뿐"`,
        body: [
          `${t.name} 감독이 공식 인터뷰에서 우승을 목표로 내걸었다.`,
          `선수 기용·밴픽 방향에 대한 구체적 언급은 없어 해석이 분분하다.`,
          `커뮤니티 반응은 "말은 누구나 한다" 쪽이 우세하다.`
        ],
        v: { ...base(G), team: G.teamName, opp: t.name, mvp: '', score: '' }
      });
      items.push({
        topic: 'rivalry',
        head: `${G.teamName}·${t.name} 관련 루머에 팬덤 반응 분분`,
        body: [
          `양 팀 팬 커뮤니티를 중심으로 출처 불명의 루머가 돌고 있다.`,
          `구단 차원의 공식 입장은 아직 없다.`,
          `라이벌 감성이 섞이면서 감정적 댓글이 늘고 있다.`
        ],
        v: { ...base(G), team: G.teamName, opp: t.name, mvp: '', score: '' }
      });
    }

    /* 3) 연습 영상 가십 — 실제 상위 픽 챔프를 소재로 */
    {
      let fid = rnd(Object.keys(CONFIG.fighters));
      try {
        if (typeof Stats !== 'undefined' && Stats.topBy) {
          const top = Stats.topBy(G, 'g', 5);
          if (top && top.length) fid = rnd(top).id || fid;
        }
      } catch (e) {}
      const t = rnd(ts);
      items.push({
        topic: 'leak',
        head: `[가십] ${t.name} ${F(fid)} 연습 영상 유출 의혹`,
        body: [
          `${t.name} 연습실로 추정되는 영상에서 ${F(fid)} 동선이 포착됐다는 주장이 나왔다.`,
          `진위는 확인되지 않았고, 구단 측 해명은 없다.`,
          `실전 반영 여부와 별개로 밴픽 견제 목록에 오를 가능성은 있다.`
        ],
        v: { ...base(G), team: t.name, opp: G.teamName, mvp: F(fid), score: '' }
      });
    }

    /* 4) 파워랭킹 칼럼 — 실제 순위표 기반 */
    try {
      const rows = League.sorted(G), me = League.rankOf(G, 'player');
      if (rows.length >= 4 && G.league.round >= 2) {
        const top = rows.slice(0, 5);
        items.push({
          topic: 'power',
          head: `[파워랭킹] ${top[0].name} 1위 — ${G.teamName} ${me}위`,
          body: [`${League.lgOf(G).name} ${G.league.round}라운드 기준 파워랭킹이 공개됐다.`, ...top.map((t, i) => `${i + 1}위 ${t.name} (${t.w}승 ${t.d}무 ${t.l}패)`),
            me > 5 ? `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위로 상위권 추격이 필요하다는 평.` : `${G.teamName}${hasB(G.teamName) ? '은' : '는'} ${me}위에 이름을 올렸다.`],
          v: { ...base(G), team: G.teamName, opp: top[0].name, mvp: '', score: '' }
        });
      }
    } catch (e) {}

    /* 5) 팬덤 소식 */
    {
      const b = base(G);
      items.push({
        topic: 'fanfest',
        head: `${G.teamName} 팬들, 응원 현수막·플래카드로 화제`,
        body: [
          `${G.teamName} 팬 커뮤니티가 다음 경기에 맞춰 응원 현수막을 준비하고 있다.`,
          b.star ? `${b.star} 선수 이름이 들어간 플래카드가 특히 눈길을 끈다.` : '선수단 이름을 딴 응원 문구가 인기다.',
          '구단 측은 응원 문화에 감사를 전했다.'
        ],
        v: { ...b, team: G.teamName, opp: '', mvp: '', score: '' }
      });
    }

    /* 6) 선수 조명 — 주력 파이터 */
    try {
      const line = ((G.club && G.club.lineup) || []).filter(Boolean).map(id => Pros.get(G, id)).filter(p => p && p.nick && p.favs && p.favs.length);
      if (line.length) {
        const p = rnd(line), fav = p.favs[0], r = (CONFIG.fighters[fav] || {}).role;
        items.push({
          topic: 'spot',
          head: `[선수 조명] ${p.nick}, 시그니처 ${F(fav)} — 팬들이 꼽은 주력 카드`,
          body: [
            `${G.teamName} ${p.nick} 선수의 주력 카드는 ${F(fav)}.${r ? ` 역할군은 ${ROLE[r] || r}.` : ''}`,
            '숙련도가 높은 만큼 상대 밴 우선순위에 오를 가능성도 거론된다.',
            '팬 커뮤니티에서는 "이 픽은 믿고 본다"는 반응이 이어졌다.'
          ],
          v: { ...base(G), team: G.teamName, star: p.nick, opp: '', mvp: F(fav), score: '' }
        });
      }
    } catch (e) {}

    const it = rnd(items);
    return mk(G, date, 'gossip', 'league', it.head, it.body, EV[it.topic] ? eventComments(it.topic, it.v, 6) : topicComments(it.topic, it.v, 6), { topic: it.topic });
  }

  function sponsorOffer(G, offer, date) {
    const money = Pros.money(offer.amount);
    const v = { team: G.teamName, opp: offer.brand, mvp: '', score: money, money, tier: offer.tier, rep: offer.rep };
    return mk(G, date, 'gossip', 'me',
      `[스폰서] ${offer.brand}, ${G.teamName}에 ${offer.tier} 제안`,
      [
        `평판 ${offer.rep} 구단으로 평가받으며 ${offer.brand} 측이 ${offer.tier} 계약을 타진했다.`,
        `제안 금액 ${money}. 구단 관리 화면에서 수락/거절할 수 있다.`,
        '브랜드 노출 조건과 계약 기간은 비공개. 커뮤니티는 금액·타이밍에 집중하는 분위기다.'
      ],
      topicComments('sponsor_offer', v, 6),
      { hot: true, sponsorId: offer.id, topic: 'sponsor' }
    );
  }
  function sponsorDeal(G, offer, accepted, date) {
    const money = Pros.money(offer.amount);
    const v = { team: G.teamName, opp: offer.brand, mvp: '', score: money, money, tier: offer.tier, rep: offer.rep };
    if (accepted) {
      return mk(G, date, 'gossip', 'me',
        `${G.teamName}, ${offer.brand} ${offer.tier} 계약 체결 (+${money})`,
        [
          `${offer.brand}와 공식 계약을 맺었다.`,
          `계약금 ${money}이 구단 자금에 입금됐다.`,
          `${offer.tier} 등급 스폰서로, 시즌 운영 자금에 바로 반영된다.`
        ],
        topicComments('sponsor_yes', v, 6),
        { hot: true, topic: 'sponsor' }
      );
    }
    return mk(G, date, 'gossip', 'me',
      `${G.teamName}, ${offer.brand} ${offer.tier} 제안 거절`,
      [
        `${offer.brand}의 ${offer.tier} 제안(${money})을 거절했다.`,
        '구단 측은 구체적 사유를 밝히지 않았다.',
        '단기 자금보다 조건·이미지 문제를 봤다는 해석이 나온다.'
      ],
      topicComments('sponsor_no', v, 5),
      { topic: 'sponsor' }
    );
  }
  return {
    preview, draft, result, analysis, afterRound, tourStart, tourRound, tourEnd,
    seasonEnd, seasonStart, halfEnd, gossip, sponsorOffer, sponsorDeal, TONES,
    ensureRep, repLabel, shiftRep, ensureProMood
  };
})();
