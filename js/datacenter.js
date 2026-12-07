/* datacenter.js — 데이터 센터 화면: 종합 · 밴픽 메타 · 내 데이터 · 리포트 룸 · 전술·지시 */
const DataCenter = (() => {
  const pct = x => (x * 100).toFixed(1) + '%';
  const TABS = [['overview', '종합'], ['meta', '밴픽 메타'], ['mine', '내 데이터'], ['report', '리포트 룸'], ['tactics', '전술·지시']];
  const MINS = [['0', '전체'], ['3', '3경기+'], ['5', '5경기+'], ['10', '10경기+']];
  const TG = { 'ph:early': '초반', 'ph:mid': '중반', 'ph:late': '후반', 'ld:behind': '뒤질 때', 'ld:even': '비슷할 때', 'ld:ahead': '앞설 때', 'boss:on': '보스 있을 때', 'boss:off': '보스 없을 때', sd: '서든데스' };

  const bar = (v, max, cls) => `<i class="dc-bar ${cls || ''}"><u style="width:${Math.max(2, Math.min(100, v / max * 100))}%"></u></i>`;
  const seg = (k, cur, items) => `<div class="dc-seg">${items.map(([v, n]) => `<button class="${String(cur) === v ? 'on' : ''}" data-act="dcSet" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const panel = (title, sub, body) => `<div class="glass panel dc-panel"><header><h4>${title}</h4>${sub ? `<small>${sub}</small>` : ''}</header>${body}</div>`;
  const tile = (k, v, s) => `<div class="dc-tile"><small>${k}</small><b>${v}</b><span>${s || ''}</span></div>`;
  const empty = t => `<p class="empty">${t}</p>`;

  function html(g, st, H) {
    const FD = H.FD;
    const name = id => { const f = FD(id); return `${H.mini(f)}<span class="dc-nm"><b>${f.name}</b><small>${CONFIG.roles[f.role].icon} ${CONFIG.roles[f.role].name}</small></span>`; };
    const list = (rows, val, max, cls, none) => rows.length
      ? `<ol class="dc-list">${rows.map((x, i) => `<li><button data-act="dcFighter" data-id="${x.id}"><em>${i + 1}</em>${name(x.id)}<span class="dc-v">${val(x)}</span>${bar(x.v, max, cls)}</button></li>`).join('')}</ol>`
      : empty(none || '집계된 데이터가 아직 없습니다.');
    const rateRows = (a, n) => a.slice(0, n).map(x => ({ ...x, v: x.rate }));
    const top = a => Math.max(0.05, a[0] ? a[0].v : 1);
    const tab = TABS.some(t => t[0] === st.tab) ? st.tab : 'overview';

    /* ---- 종합 ---- */
    function overview() {
      const S = Stats.get(g), all = Stats.fighters(g).filter(x => FD(x.id)), min = +st.min || 0;
      const best = Stats.topWin(g, 1)[0], p1 = Stats.topBy(g, 'pr', 1)[0], b1 = Stats.topBy(g, 'br', 1)[0];
      const tiles = `<div class="dc-tiles">${tile('총 경기', S.n, `집계 파이터 ${all.filter(x => x.g).length}/${all.length}`)}${tile('최고 승률', best ? FD(best.id).name : '-', best ? `${pct(best.wr)} · ${best.g}경기` : '표본 부족')}${tile('최다 픽', p1 ? FD(p1.id).name : '-', p1 ? pct(p1.pr) + ' 픽률' : '')}${tile('최다 밴', b1 ? FD(b1.id).name : '-', b1 ? pct(b1.br) + ' 밴률' : '')}</div>`;
      const k = st.sort || 'wr';
      const rows = all.filter(x => (st.role === 'all' || FD(x.id).role === st.role) && x.g >= min).sort((a, b) => (k === 'wr' ? (b.g > 0) - (a.g > 0) : 0) || b[k] - a[k] || b.g - a.g);
      const roles = ['all', ...Object.keys(CONFIG.roles)].map(r => `<button class="chip ${st.role === r ? 'on' : ''}" data-act="dcSet" data-k="role" data-v="${r}">${r === 'all' ? '전체' : CONFIG.roles[r].icon + ' ' + CONFIG.roles[r].name}</button>`).join('');
      const th = (key, n) => `<th><button class="dc-th ${k === key ? 'on' : ''}" data-act="dcSet" data-k="sort" data-v="${key}">${n}${k === key ? ' ▾' : ''}</button></th>`;
      const table = rows.length ? `<div class="dc-scroll"><table class="tbl dc-tbl"><thead><tr><th>#</th><th>파이터</th>${th('g', '경기')}${th('wr', '승률')}${th('pr', '픽률')}${th('br', '밴률')}</tr></thead><tbody>${rows.map((x, i) => `<tr class="${x.id === st.fid ? 'on' : ''}" data-act="dcFighter" data-id="${x.id}"><td>${i + 1}</td><td class="tn dc-tn">${name(x.id)}</td><td>${x.g || '-'}</td><td>${x.g ? `<span class="dc-v">${pct(x.wr)}</span>${bar(x.wr, 1, x.wr >= 0.5 ? '' : 'bad')}` : '-'}</td><td>${x.g ? pct(x.pr) : '-'}</td><td>${x.b ? pct(x.br) : '-'}</td></tr>`).join('')}</tbody></table></div>` : empty('조건에 맞는 파이터가 없습니다. 표본 기준을 낮춰 보세요.');
      const list1 = `<div class="glass panel dc-panel"><div class="dc-bar-row"><div class="chips">${roles}</div>${seg('min', st.min || '0', MINS)}</div>${table}</div>`;
      const fid = st.fid && FD(st.fid) ? st.fid : '';
      return `${tiles}<p class="dc-meta">${S.n ? '행을 누르면 상성과 기본 스탯이 열립니다.' : '경기를 치르면 AI 팀 경기까지 모두 집계됩니다.'}</p><div class="dc-split ${fid ? 'open' : ''}">${list1}${fid ? detail(fid) : ''}</div>`;
    }
    function detail(id) {
      const f = FD(id), F = Stats.fighters(g).find(x => x.id === id) || { g: 0, w: 0, wr: 0, pr: 0, br: 0 }, ms = Stats.matchups(g, id).filter(x => FD(x.id));
      const strong = ms.filter(x => x.wr >= 0.5).sort((a, b) => b.wr - a.wr || b.g - a.g).slice(0, 3), weak = ms.filter(x => x.wr < 0.5).sort((a, b) => a.wr - b.wr || b.g - a.g).slice(0, 3);
      const mu = (a, cls) => a.length ? `<ul class="dc-mu">${a.map(x => `<li><button data-act="dcFighter" data-id="${x.id}">${H.mini(FD(x.id))}<b>${FD(x.id).name}</b><span class="${cls}">${pct(x.wr)}</span><small>${x.g}경기</small></button></li>`).join('')}</ul>` : '<p class="dc-none">표본 부족</p>';
      return `<aside class="glass panel dc-detail" style="--ec:${f.color}"><header><div class="dc-who">${name(id)}</div><button class="dc-x" data-act="dcSet" data-k="fid" data-v="" aria-label="닫기">✕</button></header>
        <div class="dc-fs"><div><small>승률</small><b>${F.g ? pct(F.wr) : '-'}</b></div><div><small>경기</small><b>${F.g}</b></div><div><small>픽률</small><b>${pct(F.pr)}</b></div><div><small>밴률</small><b>${pct(F.br)}</b></div></div>
        <h5>잘 이기는 상대</h5>${mu(strong, 'ok')}<h5>고전하는 상대</h5>${mu(weak, 'bad')}<h5>기본 스탯</h5><div class="dc-stats">${H.stats(f)}</div></aside>`;
    }

    /* ---- 밴픽 메타 ---- */
    function meta() {
      const lgId = st.lg || g.leagueId, lg = CONFIG.leagues.find(l => l.id === lgId), byTeam = st.ms === 'team';
      const tn = st.team || (lgId === g.leagueId ? g.baseTeam : lg.teams[0]), key = lgId === g.leagueId && tn === g.baseTeam ? g.teamName : tn;
      const R = byTeam ? Stats.teamRates(g, lgId, key) : Stats.leagueRates(g, lgId), who = byTeam ? tn : lg.name + ' 리그';
      const lgChips = CONFIG.leagues.map(l => `<button class="chip ${l.id === lgId ? 'on' : ''}" data-act="dcLeague" data-id="${l.id}" style="--c:${l.color}">${Stats.get(g).lg[l.id] ? '● ' : ''}${l.name}</button>`).join('');
      const teamChips = byTeam ? `<div class="chips">${lg.teams.map(n => `<button class="chip ${n === tn ? 'on' : ''}" data-act="dcTeam" data-n="${n}">${Stats.get(g).team[lgId + '|' + (lgId === g.leagueId && n === g.baseTeam ? g.teamName : n)] ? '● ' : ''}${n}</button>`).join('')}</div>` : '';
      const pk = rateRows(R.picks.list, 10), bn = rateRows(R.bans.list, 10);
      const inner = `<div class="glass panel dc-sel"><div class="dc-bar-row">${seg('ms', byTeam ? 'team' : 'league', [['league', '리그 전체'], ['team', '팀별']])}<div class="chips">${lgChips}</div></div>${teamChips}<small class="note">● 는 집계된 경기가 있는 ${byTeam ? '팀' : '리그'}입니다. 리그·MSI·월드 경기를 모두 포함합니다.</small></div>
        <div class="dc-cols">${panel(`${who} 픽률 TOP 10`, R.picks.g ? `${R.picks.g}경기 기준` : '', list(pk, x => pct(x.rate), top(pk), 'acc', '아직 경기 기록이 없습니다.'))}${panel(`${who} 밴률 TOP 10`, R.bans.g ? `${R.bans.g}경기 기준` : '', list(bn, x => pct(x.rate), top(bn), 'warn', '밴 기록이 아직 없습니다.'))}</div>`;
      if (typeof Report === 'undefined' || !Report.sideHTML) return inner;
      const A = (CONFIG.draft && CONFIG.draft.advisor) || {}, ls = A.lines || [];
      const hint = pk[0] && bn[0] ? `${who}에서는 ${FD(pk[0].id).name}이(가) 픽률 ${pct(pk[0].rate)}로 가장 많이 뽑히고, ${FD(bn[0].id).name}이(가) 밴률 ${pct(bn[0].rate)}로 가장 많이 금지됩니다.` : '';
      return Report.sideHTML('draft', g.season || 1, A.name || '', [ls.length ? ls[(g.season || 1) % ls.length] : '', hint].filter(Boolean).join('<br><br>'), inner);
    }

    /* ---- 전술·지시 ---- */
    function tactics() {
      const ord = st.tv === 'ord', head = `<div class="dc-bar-row">${seg('tv', ord ? 'ord' : 'tac', [['tac', '전술 옵션'], ['ord', '지시']])}</div>`;
      if (!ord) return head + MyData.tactics(g, st, { panel, bar });
      const O = CONFIG.orders, nm = r => { const d = (r.scope === 'team' ? O.team : O.unit).find(x => x.id === r.id); return d ? `${d.icon} ${d.name}` : r.id; };
      const cell = x => (x ? `${TG[x.tag] || x.tag} <span class="dc-v">${pct(x.wr)}</span> <small>${x.g}회</small>` : '-');
      const rows = Stats.orders(g);
      return head + panel('지시 사용 기록', '양 팀 합산 · 상황별 승률(3회 이상)을 비교하세요', rows.length
        ? `<div class="dc-scroll"><table class="tbl dc-tbl"><thead><tr><th>구분</th><th>지시</th><th>사용</th><th>전체 승률</th><th>가장 잘 통한 상황</th><th>가장 안 통한 상황</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.scope === 'team' ? '팀' : '개인'}</td><td class="tn">${nm(r)}</td><td>${r.g}</td><td>${pct(r.wr)}</td><td>${cell(r.best)}</td><td>${cell(r.worst)}</td></tr>`).join('')}</tbody></table></div>`
        : empty('경기 중 지시를 쓰면 기록이 쌓입니다.'));
    }

    const body = tab === 'mine' ? MyData.html(g, st, { FD, mini: H.mini, panel, name, bar })
      : tab === 'report' ? Report.room(g, st, { panel })
        : tab === 'meta' ? meta() : tab === 'tactics' ? tactics() : overview();
    const nav = `<nav class="dc-tabs">${TABS.map(([id, n]) => `<button class="dc-tab ${tab === id ? 'on' : ''}" data-act="dcTab" data-tab="${id}">${n}</button>`).join('')}</nav>`;
    return `<section class="dc-view"><header class="dc-head"><h2>${CONFIG.nav.data}</h2><p>모든 경기 결과가 자동으로 집계됩니다.</p></header>${nav}${body}</section>`;
  }

  return { html };
})();
