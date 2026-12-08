/* home.js — 리그 메인(홈) 화면: 배너 · 다가오는 일정 · 바로가기 */
const LeagueHome = (() => {
  /* 배너 배경 슬라이드: img/leagues/{id}_bg1.png ~ _bg5.png (있는 것만 사용) */
  const BG_MAX = 5, BG_MS = 15000, BG_EXT = 'png';   // BG_MS = 전환 간격(ms), BG_EXT = 이미지 확장자
  let bgIdx = 1, bgLg = null;
  const bgImgs = () => [...document.querySelectorAll('.lg-banner .lg-bg img')];

  function bgSync() {
    const imgs = bgImgs();
    if (!imgs.length || imgs.some(i => i.classList.contains('on'))) return;
    (imgs.find(i => +i.dataset.n >= bgIdx) || imgs[0]).classList.add('on', 'init');
  }

  /* 로드 실패: 1번은 예전 파일명으로 대체, 그래도 없으면 제거 */
  document.addEventListener('error', e => {
    const t = e.target;
    if (!t || t.tagName !== 'IMG' || !t.closest || !t.closest('.lg-banner .lg-bg')) return;
    if (t.dataset.n === '1' && !t.dataset.f) { t.dataset.f = '1'; t.src = `img/leagues/${t.dataset.lg}_bg.${BG_EXT}`; return; }
    if (t.dataset.n === '1' && t.dataset.f === '1') { t.dataset.f = '2'; t.src = `img/leagues/${t.dataset.lg}.${BG_EXT}`; return; }
    t.remove(); bgSync();
  }, true);

  /* 나가는 사진(prev)은 불투명하게 아래에 두고, 들어오는 사진(on)만 위에서 페이드인 */
  setInterval(() => {
    if (document.hidden) return;
    const imgs = bgImgs(); if (imgs.length < 2) return;
    const k = imgs.findIndex(i => i.classList.contains('on'));
    const cur = imgs[k], nx = imgs[(k + 1) % imgs.length];
    /* 다음 사진을 미리 디코딩해 두고 페이드 시작 → 큰 이미지에서도 끊김 없이 부드럽게 */
    const go = () => {
      if (!nx.isConnected) return;   // 그 사이 화면이 다시 그려졌으면 건너뜀
      imgs.forEach(i => i.classList.remove('init', 'prev'));
      if (cur) { cur.classList.remove('on'); cur.classList.add('prev'); }
      nx.classList.add('on');
      bgIdx = +nx.dataset.n;
      setTimeout(() => {
      imgs.forEach(i => {
        if (i.classList.contains('prev')) i.classList.remove('prev');
      });
    }, 2300);
    };
    nx.decode ? nx.decode().then(go, go) : go();
  }, BG_MS);

  function bgHtml(lg) {
    if (bgLg !== lg.id) { bgLg = lg.id; bgIdx = 1; }
    let s = '';
    for (let n = 1; n <= BG_MAX; n++) s += `<img src="img/leagues/${lg.id}_bg${n}.${BG_EXT}" data-n="${n}" data-lg="${lg.id}" alt=""${n === bgIdx ? ' class="on init"' : ''}>`;
    return s;
  }

  /* 대회 화면 배너: CONFIG.tourIntro[k].banner 이미지 1장만 고정 표시 (없거나 로드 실패 시 리그 배너로 대체) */
  function tourBgHtml(lg, k) {
    const src = ((CONFIG.tourIntro || {})[k] || {}).banner;
    if (!src) return bgHtml(lg);
    return `<img src="${src}" data-n="1" data-lg="${lg.id}" alt="" class="on init">`;
  }

  const lgOf = g => CONFIG.leagues.find(l => l.id === g.leagueId) || CONFIG.leagues[0];
  const rankTxt = (g, id) => { try { return League.rankOf(g, id) + '위'; } catch (e) { return ''; } };
  const dateTxt = d => { try { return d ? League.fmtDate(d, true) : ''; } catch (e) { return ''; } };

  /* 앞으로의 내 경기 (날짜는 League.when 에 라운드만 바꾼 사본을 넘겨 계산 — 원본 상태는 건드리지 않음) */
  function upcoming(g, n) {
    const S = g.league.schedule || [], out = [];
    for (let i = g.league.round; i < S.length && out.length < n; i++) {
      const m = (S[i] || []).find(x => !x.played && (x.a === 'player' || x.b === 'player')); if (!m) continue;
      let d = null; try { d = League.when({ ...g, league: { ...g.league, round: i } }); } catch (e) { d = null; }
      out.push({ tag: `${i + 1}R`, id: m.a === 'player' ? m.b : m.a, d });
    }
    return out;
  }

  const TOUR = ['msi', 'playoff', 'worlds'];
  let mode = '', modeKey = '';
  const tkey = (g, k) => `${g.season || 1}:${k}`;
  const tourOf = g => (TOUR.includes(g.phase) && g[g.phase] ? g.phase : '');
  const tourSeen = (g, k) => !!(g.tourSeen && g.tourSeen[tkey(g, k)]);
  const tourName = (g, k) => ((CONFIG.tourIntro || {})[k] || {}).name || (k === 'playoff' ? CONFIG.league.playoffName : g[k].name);
  const gName = i => String.fromCharCode(65 + i);

  function curMode(g) {
    const k = tourOf(g);
    if (!k || !tourSeen(g, k)) return 'league';
    if (modeKey !== tkey(g, k)) { modeKey = tkey(g, k); mode = 'tour'; }
    return mode;
  }
  function setMode(m) { mode = m === 'league' ? 'league' : 'tour'; }

  function tourSwitch(g) {
    const k = tourOf(g); if (!k) return '';
    const n = tourName(g, k);
    return tourSeen(g, k)
      ? `<button class="lg-auto" data-ui="lgMode" data-m="tour">🏆 ${n} 화면</button>`
      : `<button class="lg-auto" data-act="leagueTab" data-tab="${k}">🏆 ${n} 소개</button>`;
  }

  function tourInfo(t) {
    const lost = new Set(), from = t.gCount || 0, playing = new Set();
    t.rounds.forEach((rd, i) => { if (i >= from) rd.forEach(m => { if (m.winner != null && m.a != null && m.b != null) lost.add(m.winner === m.a ? m.b : m.a); }); });
    if (!t.champion) t.rounds[t.roundIdx].forEach(m => { if (m.winner == null) { playing.add(m.a); playing.add(m.b); } });
    const out = id => lost.has(id) || (!!t.qual && !t.qual.includes(id));
    const step = t.champion ? 99 : t.groups ? (t.roundIdx < t.gCount ? 0 : 1 + t.roundIdx - t.gCount) : t.roundIdx;
    return { out, playing, step };
  }

  function myState(g, t, I) {
    if (!t.seeds.includes('player')) return { big: '미출전', sub: '대진표 관전 중', cls: '' };
    if (t.champion === 'player') return { big: '우승', sub: '🏆 챔피언', cls: 'win' };
    if (I.out('player')) return { big: '탈락', sub: '대회 종료', cls: 'out' };
    if (t.groups && !t.qual) {
      const gi = t.groups.findIndex(x => x.includes('player')), rows = League.groupTable(t)[gi], pos = rows.findIndex(r => r.id === 'player'), me = rows[pos];
      return { big: `${gName(gi)}조 ${pos + 1}위`, sub: `${me.w}승 ${me.l}패`, cls: '' };
    }
    return { big: '출전 중', sub: League.roundName(t, t.roundIdx), cls: '' };
  }

  function tourHero(g, h, lg, H) {
    const k = g.phase, t = g[k], me = myState(g, t, tourInfo(t)), seed = t.seeds.indexOf('player') + 1;
    const label = h.label === '밴픽 시작' ? '경기 준비' : h.label;
    return `<article class="lg-banner tv-banner" style="--c:${lg.color}">
      <div class="lg-bg">${tourBgHtml(lg, k)}</div>
      <div class="lg-body">
        <div class="lg-main">
          <div class="lg-id">${H.teamLogo(g.baseTeam, 96)}<div><span class="lg-eyebrow">${League.yearOf(g)} 시즌 · ${League.stage(g)}</span><h2>${tourName(g, k)}</h2><small>📅 ${League.fmtDate(League.when(g))}</small></div></div>
          <div class="lg-prog"><span>${h.title}</span><i><u style="width:${Math.max(3, h.pct)}%"></u></i></div>
          <div class="lg-act">
            <button class="btn primary big lg-go" data-act="advance" ${h.disabled ? 'disabled' : ''}>${label}<span>→</span></button>
            <button class="btn big lg-skip" data-act="skipOne" title="다음 한 경기만 실제 밴픽·전투를 시뮬레이션해서 바로 결과를 봅니다">한 경기 스킵</button><button class="btn big lg-skip" data-act="skipSeason">건너뛰기</button>
            <button class="lg-auto ${Arena.skipCmd() ? 'on' : ''}" data-act="skipCmdToggle" title="건너뛰기 중 자동 지시 사용 여부">자동지시 ${Arena.skipCmd() ? 'ON' : 'OFF'}</button>
            <button class="lg-auto" data-ui="lgMode" data-m="league">📊 리그 화면</button>
          </div>
        </div>
        <div class="tv-state"><small>내 팀 현황</small><b class="${me.cls}">${me.big}</b><span>${me.sub}</span>${seed ? `<ul><li><b>${seed}</b>시드</li><li><b>${t.seeds.length}</b>참가 팀</li></ul>` : ''}</div>
      </div></article>`;
  }

  function pathSec(g, t, I, H) {
    const path = H.path ? H.path(g.phase, t) : [];
    if (!path.length) return '';
    const items = path.map((p, i) => {
      const sub = t.groups && i === 0 && I.step === 0 ? `${t.roundIdx + 1} / ${t.gCount}차전` : p.sub;
      return `<li class="${i < I.step ? 'done' : i === I.step ? 'on' : ''}"><b>${p.n}</b><small>${sub}</small></li>`;
    }).join('');
    return `<section class="tv-sec"><header><h3>진행 상황</h3><small>${t.champion ? '대회 종료' : League.roundName(t, t.roundIdx)}</small></header><ol class="tv-path">${items}</ol></section>`;
  }

  function matchCard(g, m, H) {
    const row = (id, i) => {
      if (id == null) return `<div class="tv-t bye"><span>부전승</span></div>`;
      const dn = m.winner != null;
      return `<div class="tv-t ${id === 'player' ? 'me' : ''} ${dn && m.winner === id ? 'win' : ''} ${dn && m.winner !== id ? 'lose' : ''}" ${id === 'player' ? '' : `data-act="teamInfo" data-id="${id}"`}>${H.teamLogo(League.name(g, id), 24)}<span>${League.name(g, id)}</span>${m.bo > 1 && m.b != null ? `<b>${m.wins[i]}</b>` : ''}</div>`;
    };
    return `<article class="tv-m ${m.a === 'player' || m.b === 'player' ? 'me' : ''}">${m.g != null ? `<small>${gName(m.g)}조</small>` : ''}${row(m.a, 0)}${row(m.b, 1)}</article>`;
  }

  function roundSec(g, t, H) {
    if (t.champion) return `<section class="tv-sec tv-round"><header><h3>대회 종료</h3></header><div class="tv-champ">${H.teamLogo(League.name(g, t.champion), 56)}<b>${League.name(g, t.champion)}</b><small>🏆 우승</small></div></section>`;
    const rd = t.rounds[t.roundIdx], bo = rd[0] && rd[0].bo > 1 ? ` · BO${rd[0].bo}` : '', done = rd.filter(m => m.winner != null).length;
    let o = null; try { o = Game.opponent(); } catch (e) { o = null; }
    const next = o ? `<button class="lg-match next tv-next" data-ui="scout" data-id="${o.id}" title="눌러서 상대 분석 보기"><span class="lg-md"><i>NEXT</i><time>${dateTxt(League.when(g))}</time><em>${o.label || ''}</em></span><span class="lg-vs">${H.teamLogo(League.name(g, o.id), 40)}<b>${League.name(g, o.id)}</b></span><small>눌러서 상대 분석</small></button>` : '';
    return `<section class="tv-sec tv-round"><header><h3>${League.roundName(t, t.roundIdx)}${bo}</h3><small>${done} / ${rd.length}경기 완료</small></header>${next}<div class="tv-grid">${rd.map(m => matchCard(g, m, H)).join('')}</div></section>`;
  }

  function standSec(g, t, I, H) {
    if (t.groups) {
      const mi = t.groups.findIndex(x => x.includes('player')), gi = mi < 0 ? 0 : mi, rows = League.groupTable(t)[gi];
      const body = rows.map((r, i) => `<tr class="${r.id === 'player' ? 'me' : 'clk'} ${i === 1 ? 'cut' : ''}" ${r.id === 'player' ? '' : `data-act="teamInfo" data-id="${r.id}"`}><td>${i + 1}</td><td class="tn">${League.name(g, r.id)} <small>${League.tag(g, r.id)}</small></td><td>${r.w}</td><td>${r.l}</td><td class="${r.diff >= 0 ? 'pos' : 'neg'}">${r.diff > 0 ? '+' : ''}${r.diff}</td></tr>`).join('');
      return `<section class="tv-sec tv-stand"><header><h3>${gName(gi)}조 순위</h3><small>${t.qual ? '조별리그 종료' : '상위 2팀 토너먼트 진출'}</small></header><table class="tbl"><thead><tr><th>#</th><th>팀</th><th>승</th><th>패</th><th>체력차</th></tr></thead><tbody>${body}</tbody></table></section>`;
    }
    const chip = id => (t.champion === id ? ['우승', 'win'] : I.out(id) ? ['탈락', 'out'] : I.playing.has(id) ? ['경기 중', 'on'] : ['대기', '']);
    const li = t.seeds.map((id, i) => { const c = chip(id); return `<li class="${id === 'player' ? 'me' : ''} ${I.out(id) ? 'out' : ''}" ${id === 'player' ? '' : `data-act="teamInfo" data-id="${id}"`}><em>${i + 1}</em>${H.teamLogo(League.name(g, id), 26)}<span>${League.name(g, id)}</span><i class="tv-chip ${c[1]}">${c[0]}</i></li>`; }).join('');
    return `<section class="tv-sec tv-stand"><header><h3>시드 · 진출 현황</h3><small>${t.seeds.length}팀</small></header><ol class="tv-seeds">${li}</ol></section>`;
  }

  function bracketSec(t, H) {
    if (!H.bracket) return '';
    return `<section class="tv-sec tv-bracket"><header><h3>전체 대진표</h3><small>팀을 눌러 정보 보기</small></header><div class="lgs"><div class="lgs-body tv-scroll">${H.bracket(t)}</div></div></section>`;
  }

  function tourHtml(g, h, lg, H) {
    const t = g[g.phase], I = tourInfo(t);
    return `<div class="lg-home">${tourHero(g, h, lg, H)}${pathSec(g, t, I, H)}<div class="tv-cols">${roundSec(g, t, H)}${standSec(g, t, I, H)}</div>${bracketSec(t, H)}</div>`;
  }

  function banner(g, h, lg, H) {
    const rows = League.sorted(g), me = rows.find(r => r.id === 'player') || { w: 0, d: 0, l: 0, pts: 0 };
    const label = h.label === '밴픽 시작' ? '경기 준비' : h.label, end = g.phase === 'seasonEnd';
    const eyebrow = g.phase === 'season' ? `${lg.name} 리그 · ${League.stage(g)}` : h.sub;
    return `<article class="lg-banner" style="--c:${lg.color}">
      <div class="lg-bg">${bgHtml(lg)}</div>
      <div class="lg-body">
        <div class="lg-main">
          <div class="lg-id">${H.teamLogo(g.baseTeam, 108)}<div><span class="lg-eyebrow">${eyebrow}</span><h2>${g.teamName}</h2><small>📅 ${League.fmtDate(League.when(g))}</small></div></div>
          <div class="lg-prog"><span>${h.title}</span><i><u style="width:${Math.max(3, h.pct)}%"></u></i></div>
          <div class="lg-act">
            <button class="btn primary big lg-go" data-act="advance" ${h.disabled ? 'disabled' : ''}>${label}<span>→</span></button>
            ${end ? '' : `<button class="btn big lg-skip" data-act="skipOne" title="다음 한 경기만 실제 밴픽·전투를 시뮬레이션해서 바로 결과를 봅니다">한 경기 스킵</button><button class="btn big lg-skip" data-act="skipSeason">건너뛰기</button><button class="lg-auto ${Arena.skipCmd() ? 'on' : ''}" data-act="skipCmdToggle" title="건너뛰기 중 자동 지시 사용 여부">자동지시 ${Arena.skipCmd() ? 'ON' : 'OFF'}</button>`}${tourSwitch(g)}
          </div>
        </div>
        <div class="lg-rank"><small>현재 순위</small><b>${League.rankOf(g, 'player')}<em>위</em></b><span>${rows.length}팀 중</span>
          <ul><li><b>${me.w}</b>승</li><li><b>${me.d}</b>무</li><li><b>${me.l}</b>패</li><li><b>${me.pts}</b>점</li></ul></div>
      </div></article>`;
  }

  function schedule(g, H) {
    let list = [], title = '다가오는 일정';
    if (g.phase === 'season') list = upcoming(g, 5);
    else if (g.phase !== 'seasonEnd') {
      const o = Game.opponent(); title = '이번 경기';
      if (o) list = [{ tag: o.label.replace(' 상대', ''), id: o.id, d: League.when(g) }];
    }
    if (!list.length) return `<section class="lg-sched"><header><h3>${title}</h3></header><p class="lg-none">${g.phase === 'seasonEnd' ? '시즌이 끝났습니다. 다음 시즌을 준비하세요.' : '예정된 경기가 없습니다.'}</p></section>`;
    const cards = list.map((m, k) => `<button class="lg-match ${k === 0 ? 'next' : ''}" data-ui="scout" data-id="${m.id}" style="--i:${k}" title="눌러서 상대 분석 보기">
      <span class="lg-md">${k === 0 ? '<i>NEXT</i>' : ''}<time>${dateTxt(m.d)}</time><em>${m.tag}</em></span>
      <span class="lg-vs">${H.teamLogo(League.name(g, m.id), 40)}<b>${League.name(g, m.id)}</b></span>
      <small>${g.phase === 'season' ? rankTxt(g, m.id) : ''}</small></button>`).join('');
    return `<section class="lg-sched"><header><h3>${title}</h3><small>눌러서 상대 분석</small></header><div class="lg-strip">${cards}</div></section>`;
  }

  function quick(g, H) {
    const rows = League.sorted(g), me = rows.find(r => r.id === 'player') || { w: 0, d: 0, l: 0 };
    const nu = H.unseen(g), top = (g.news || [])[0], log = g.league.playerLog.slice(-5);
    const o = Game.opponent(), tab = ['msi', 'playoff', 'worlds'].includes(g.phase) ? g.phase : 'season';
    const form = log.length ? `<span class="lg-form">${log.map(r => `<i class="${r.won ? 'w' : r.draw ? 'd' : 'l'}"></i>`).join('')}</span>` : '기록 없음';
    const tile = (attrs, ico, name, sub, badge) => `<button class="lg-tile" ${attrs}><i class="lg-ico">${ico}</i><span><b>${name}</b><small>${sub}</small></span>${badge ? `<em class="lg-new">${badge}</em>` : ''}<s>›</s></button>`;
    return `<section class="lg-quick">
      ${tile(`data-ui="lgSheet" data-tab="${tab}"`, '📊', '순위 · 대진표', `${League.rankOf(g, 'player')}위 · ${me.w}승 ${me.d}무 ${me.l}패`)}
      ${tile('data-ui="newsOpen"', '📰', '뉴스 · 커뮤니티 반응', top ? top.headline : '새 소식이 없습니다', nu ? 'NEW ' + nu : '')}
      ${tile('data-ui="lgSheet" data-tab="log"', '🗂', '최근 경기', form)}
      ${o ? tile(`data-ui="scout" data-id="${o.id}"`, '🔍', '상대 분석', `${o.name} · 추천 전술`) : ''}
      ${tile('data-shop="open"', '🛍', '기타 상점', Shop.tileSub())}
    </section>`;
  }

  /* H = { teamLogo, unseen, bracket, path } — ui.js 에서 넘겨 줍니다 */
  function html(g, h, H) {
    const lg = lgOf(g);
    if (curMode(g) === 'tour') return tourHtml(g, h, lg, H);
    return `<div class="lg-home">${banner(g, h, lg, H)}${schedule(g, H)}${quick(g, H)}</div>`;
  }
  return { html, setMode };
})();

/* ================================================================================================
   상점 — 홈 바로가기의 '기타 상점' 타일(또는 data-shop="open")으로 여는 시트
   카테고리는 어느 파일에서든 window.ShopCats 에 등록하면 자동으로 탭이 생깁니다 (로드 순서 무관):
     (window.ShopCats = window.ShopCats || []).push({
       id: 'duelOfficer', icon: '🎖', name: '2대2 담당관', sub: '설명 한 줄',
       items: () => [{ id: 1, name: '이름', desc: '설명', price: 1500, img: 'img/….png', tag: 'GIF', owned: false, on: false }],   // 지금 상태를 돌려주는 함수
       buy: id => { },        // 결제가 끝난 뒤 불림 — 소유 처리
       wear: id => { },       // (선택) 착용·적용 — 있으면 산 항목에 '착용' 버튼이 생김
       poor: () => { },       // (선택) 자금이 모자랄 때 호출
       hidden: () => false                                                                   // (선택) true 면 카테고리를 숨김
     });
   결제는 상점이 공통으로 처리: 구단 자금(Game.G.club.funds) 차감 → Game.save() → 상단 표시 갱신 → cat.buy(id)
   ================================================================================================ */
const Shop = (() => {
  let cur = '';
  const cats = () => (window.ShopCats || []).filter(c => !(c.hidden && c.hidden()));
  const catOf = () => { const L = cats(); return L.find(c => c.id === cur) || L[0]; };
  const club = () => { try { return Game.G && Game.G.club; } catch (e) { return null; } };
  const money = n => { try { return Pros.money(n); } catch (e) { return `${Number(n).toLocaleString('ko-KR')} 크레딧`; } };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const tileSub = () => cats().map(c => c.name).join(' · ') || '준비 중';

  function card(c, it, f) {
    const can = f != null && f >= it.price;
    const act = it.owned
      ? (c.wear ? `<button type="button" class="btn small ${it.on ? '' : 'primary'}" data-shop="wear" data-id="${esc(it.id)}" ${it.on ? 'disabled' : ''}>${it.on ? '착용 중' : '착용'}</button>` : '<button type="button" class="btn small" disabled>보유 중</button>')
      : `<button type="button" class="btn small ${can ? 'primary' : ''}" data-shop="buy" data-id="${esc(it.id)}">💰 ${esc(money(it.price))}</button>`;
    return `<article class="sh-card ${it.owned ? 'own' : ''} ${it.on ? 'on' : ''}"><figure>${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('empty');this.remove()">` : ''}${it.tag ? `<em class="sh-tag">${esc(it.tag)}</em>` : ''}${it.owned ? '' : '<span class="sh-lock">🔒</span>'}</figure>
      <b>${esc(it.name)}</b>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${act}</article>`;
  }
  function body() {
    const L = cats(), c = catOf(), g = club(), f = g && Number.isFinite(g.funds) ? g.funds : null;
    const head = `<header class="sh-head"><h3>🛍 기타 상점</h3><span class="sh-funds">${f == null ? '구단 정보 없음' : `구단 자금 <b>${esc(money(f))}</b>`}</span><button type="button" class="btn ghost small" data-act="closeModal">닫기</button></header>`;
    if (!c) return `${head}<p class="sh-none">아직 준비된 상품이 없어요.</p>`;
    const tabs = `<nav class="lgs-tabs">${L.map(x => `<button type="button" class="${x.id === c.id ? 'on' : ''}" data-shop="tab" data-cat="${esc(x.id)}">${esc(x.icon || '')} ${esc(x.name)}</button>`).join('')}</nav>`;
    const items = c.items() || [];
    return `${head}${tabs}${c.sub ? `<p class="sh-sub">${esc(c.sub)}</p>` : ''}${items.length ? `<div class="sh-grid">${items.map(it => card(c, it, f)).join('')}</div>` : '<p class="sh-none">이 카테고리에는 아직 상품이 없어요.</p>'}`;
  }
  const draw = () => { const r = document.getElementById('shopRoot'); if (r) r.innerHTML = body(); };
  function open(id) { if (id) cur = id; UI.modal(`<div id="shopRoot">${body()}</div>`, 'lg-sheet shop-sheet'); }

  function buy(c, it) {
    const g = club();
    if (!g) { UI.toast('구단 정보가 없어서 살 수 없어요 — 구단을 먼저 시작해 주세요', 'warn'); return; }
    if (!(g.funds >= it.price)) { try { if (c.poor) c.poor(); } catch (e) { /* 대사 실패는 무시 */ } UI.toast(`구단 자금이 부족해요 (${money(g.funds)} / ${money(it.price)})`, 'warn'); draw(); return; }
    if (!confirm(`‘${it.name}’ 을(를) ${money(it.price)}에 살까요? 구단 자금에서 바로 차감돼요.`)) return;
    g.funds -= it.price;
    try { c.buy(it.id); } catch (err) { g.funds += it.price; UI.toast('구매 처리에 실패했어요 — 자금은 그대로예요', 'warn'); draw(); return; }
    try { Game.save(); } catch (e) { /* 저장 실패는 다음 자동 저장 때 반영 */ }
    try { UI.status(); } catch (e) { /* 상단 자금 표시 갱신 */ }
    UI.toast(`🛍 ‘${it.name}’ 구매 완료`, 'good'); draw();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-shop]'); if (!el) return;
    const a = el.dataset.shop;
    if (a === 'open') { open(el.dataset.cat); return; }
    if (a === 'tab') { cur = el.dataset.cat; draw(); return; }
    const c = catOf(); if (!c) return;
    const it = (c.items() || []).find(x => String(x.id) === el.dataset.id); if (!it) return;
    if (a === 'wear') { if (it.owned && c.wear) { c.wear(it.id); draw(); } return; }
    if (a === 'buy' && !it.owned) buy(c, it);
  });
  return { open, tileSub };
})();
