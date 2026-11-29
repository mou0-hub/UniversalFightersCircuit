/* proui.js — 구단 관리 / 이적시장 화면 (ui.js 의 addView 로 등록) */

const ProUI = (() => {
  const PAGE = 20;
  const G = () => Game.G, FD = id => CONFIG.fighters[id], money = n => Pros.money(n), nf = n => n.toLocaleString('ko-KR');
  const st = { tab: 'fa', grade: 'all', sort: 'grade', cTab: 'goal', limit: PAGE, key: '' };
  const GR = ['S', 'A', 'B', 'C'];
  const potOf = p => (p.pot != null ? p.pot : p.ovr);
  const SORTS = {
    grade: ['등급', (a, b) => GR.indexOf(a.grade) - GR.indexOf(b.grade) || b.ovr - a.ovr],
    ovr: ['능력', (a, b) => b.ovr - a.ovr],
    pot: ['잠재', (a, b) => potOf(b) - potOf(a)],
    salary: ['연봉 낮은순', (a, b) => a.salary - b.salary]
  };
  const reg = new Map();

  const tier = v => (v >= 90 ? 's' : v >= 75 ? 'a' : v >= 60 ? 'b' : 'c');
  const gcol = p => (p.god ? '#fb7185' : CONFIG.pro.grades[p.grade].color), gname = p => (p.god ? 'SSS' : p.grade);
  const nation = p => (p.nation ? Pros.nationName(p.nation) + ' · ' : '');
  const pmini = id => { const f = FD(id); return `<span class="pmini" style="--ec:${f.color}" title="${f.name}"><img class="px" src="${Sprites.url(f)}" alt=""></span>`; };
  const bar = (v, cls) => `<i class="pbar ${cls || ''}"><u style="width:${Math.max(3, Math.min(100, v))}%"></u></i>`;
  const capBar = (used, capV) => `<i class="cap-bar ${used > capV ? 'over' : used > capV * 0.85 ? 'warn' : ''}"><u style="width:${Math.max(2, Math.min(100, used / Math.max(1, capV) * 100))}%"></u></i>`;
  const rareBadge = ra => (ra ? `<span class="rare-badge ${ra.id}">${ra.icon} ${ra.name}</span>` : '');

  const arcInfo = p => {
    if (!p.arc) return null;
    const a = Pros.arcOf(p);
    return (p.sn || 0) >= CONFIG.pro.growth.seasonsToReveal
      ? { tag: `<span class="ptag">${a.icon} ${a.name}</span>`, desc: `${a.icon} ${a.name} — ${a.desc}` }
      : { tag: '<span class="ptag">❔ 성향 미확인</span>', desc: '함께 뛴 시즌이 쌓이면 성장 유형이 드러납니다' };
  };
  const tags = p => {
    const a = arcInfo(p);
    return [a ? a.tag : '', p.trouble >= 60 ? '<span class="ptag bad">트러블 메이커</span>' : '', p.slack >= 60 ? '<span class="ptag bad">태업 성향</span>' : '', p.mental >= 85 ? '<span class="ptag good">강철 멘탈</span>' : '', (p.form != null && p.form >= 75) ? '<span class="ptag good">상승세</span>' : '', (p.form != null && p.form < 35) ? '<span class="ptag bad">슬럼프</span>' : ''].join('');
  };
  const moodChip = p => { const m = Club.mood(G(), p); return `<span class="ptag ${m.score < 45 ? 'bad' : m.score >= 75 ? 'good' : ''}">만족도 ${m.score}</span>`; };
  const vit = (k, shown, v, cls) => `<div class="pc-vit"><small>${k} <b>${shown}</b></small>${bar(v, cls)}</div>`;
  const vits = p => vit('폼', p.form != null ? p.form : '-', p.form != null ? p.form : 50, p.form != null && p.form < 40 ? 'bad' : '') + vit('멘탈', p.mental, p.mental, p.mental < 45 ? 'bad' : '') + vit('트러블', p.trouble, p.trouble, 'warn');

  function card(p, actions, o = {}) {
    const ra = Pros.rarity(p), r = CONFIG.roles[p.role], fk = (o.scope || 'x') + ':' + p.id;
    const g0 = Game.G, mine = !!(g0 && g0.club && (g0.club.roster || []).includes(p.id));
    if (!mine && p.fxb) Facility.clean(p);
    const pv = mine ? { ...p, ...(({ form, mental, trouble }) => ({ form, mental, trouble }))(Facility.eff(g0, p)) } : p;
    const tg = tags(pv) + (o.flag || '');
    if (!o.front) reg.set(fk, { p: pv, actions, o });
    const head = `<span class="pc-grade"><b>${gname(p)}</b></span>
      <span class="pc-id"><b class="pc-name"><span>${p.nick}</span>${rareBadge(ra)}</b><small>${r.icon} ${r.name} · ${Pros.styleName(p.style)} · ${p.age}세</small></span>
      <span class="pc-ovr"><b>${p.ovr}</b><small>잠재 ${potOf(p)}</small></span>`;
    return `<article class="pro-card ${o.cls || ''} ${ra ? 'rare-' + ra.id : ''}" style="--gc:${gcol(p)}">
      ${o.front ? `<div class="pc-main">${head}</div>` : `<button type="button" class="pc-main" data-pinfo="${fk}" aria-label="${p.nick} 상세 보기">${head}<i class="pc-go">›</i></button>`}
      <div class="pc-vits">${vits(pv)}</div>
      <div class="pc-foot"><div class="pc-money"><b>${money(p.salary)}</b><small>계약 ${p.god ? '무제한' : p.years + '년'}${o.sub ? ' · ' + o.sub : ''}</small></div>${actions ? `<div class="pc-act">${actions}</div>` : ''}</div>
      ${tg ? `<div class="pc-tags">${tg}</div>` : ''}</article>`;
  }

  function sheet(fk) {
    const e = reg.get(fk); if (!e) return;
    const { p, actions, o } = e, sk = Pros.skills(p), en = Pros.engage(p), ra = Pros.rarity(p), r = CONFIG.roles[p.role], defs = CONFIG.pro.skills, ai = arcInfo(p);
    const sorted = defs.slice().sort((x, y) => sk[y.id] - sk[x.id]);
    const avg = Math.round(defs.reduce((t, d) => t + sk[d.id], 0) / defs.length);
    const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');
    const num = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
    const acts = (actions || '') + (o.more || '');
    UI.modal(`<div class="ps" style="--gc:${gcol(p)}">
      <header class="ps-head"><span class="ps-grade"><b>${gname(p)}</b><small>${p.god ? 'SSS급' : CONFIG.pro.grades[p.grade].name}</small></span>
        <div><h3>${p.nick}${rareBadge(ra)}</h3><small>${p.real} · ${nation(p)}${p.age}세</small></div></header>
      <div class="ps-nums">${num('능력', p.ovr)}${num('잠재', potOf(p))}${num('세부 평균', avg)}</div>
      <div class="ps-vits">${vits(p)}</div>
      ${tags(p) ? `<div class="pc-tags">${tags(p)}</div>` : ''}
      <dl class="ps-info">${row('연봉 · 계약', `${money(p.salary)} · ${p.god ? '무제한' : p.years + '년'}`)}${row('소속', o.sub)}${row('플레이 성향', Pros.styleName(p.style))}${row('교전 스타일', `${en.name}<small>${en.desc}</small>`)}${row('선호 역할', `${r.icon} ${r.name}`)}${row('강점', sorted.slice(0, 2).map(d => d.name).join(' · '))}${row('약점', sorted[sorted.length - 1].name)}${row('선호 캐릭터', `<span class="pro-favs">${p.favs.map(pmini).join('')}</span>`)}${row('성장 유형', ai ? ai.desc : '')}${(o.notes || []).map(([k, v]) => row(k, v)).join('')}</dl>
      <h4>세부 능력치</h4>
      <div class="sk-grid">${defs.map(d => `<div class="sk-row"><span>${d.icon} ${d.name}</span><b class="t-${tier(sk[d.id])}">${sk[d.id]}</b>${bar(sk[d.id], 't-' + tier(sk[d.id]))}</div>`).join('')}</div>
      <details class="pc-fold"><summary>능력 설명</summary><ul class="notes">${defs.map(d => `<li>${d.icon} <b>${d.name}</b> ${d.desc}</li>`).join('')}</ul></details>
      ${acts ? `<div class="modal-actions pro-act">${acts}</div>` : ''}</div>`, 'pro-sheet', true);
  }

  function picker(i) {
    const g = G(), lu = Club.lineup(g), ros = Club.roster(g).slice().sort((a, b) => b.ovr - a.ovr);
    const rows = ros.map(p => {
      const cur = lu.findIndex(x => x && x.id === p.id), r = CONFIG.roles[p.role];
      return `<button type="button" class="pk-row ${cur === i ? 'on' : ''}" style="--gc:${gcol(p)}" data-act="proSlot" data-id="${p.id}" data-slot="${i}"><b class="pk-g">${gname(p)}</b><span class="pk-n">${p.nick}<small>${r.icon} ${r.name} · ${p.age}세</small></span><span class="pk-o">${p.ovr}</span><em>${cur === i ? '배치 중' : cur >= 0 ? (cur + 1) + '번에서 이동' : ''}</em></button>`;
    }).join('');
    UI.modal(`<div class="ps"><header class="ps-head"><div><h3>${i + 1}번 슬롯 선수 선택</h3><small>탭하면 바로 배치됩니다</small></div></header><div class="pk-list">${rows || '<p class="empty">선수가 없습니다. 이적시장에서 영입하세요.</p>'}</div></div>`, 'pro-sheet', true);
  }

  function club() {
    const g = G(), c = g.club, ros = Club.roster(g), lu = Club.lineup(g), rank = League.rankOf(g, 'player'), fi = Club.fanInfo(g);
    const exp = Club.ownerPay(g, rank).reduce((s, x) => s + x.v, 0), pay = Club.payroll(g), wage = Club.wage(g), net = exp - wage, ci = Club.capInfo(g), capV = ci.cap, capLeft = capV - pay;
    const grow = ci.grow > 0.0005 ? ` (+${(ci.grow * 100).toFixed(0)}%${ci.atMax ? ' 한계' : ''})` : '';
    const tile = (k, v, sub, cls) => `<div class="dc-tile ${cls || ''}"><small>${k}</small><b>${v}</b><span>${sub || ''}</span></div>`;
    const slots = [0, 1, 2].map(i => { const p = lu[i];
      return `<div class="slot ${p ? 'on' : ''}"><span class="slot-n">${i + 1}번</span>${p
        ? card(p, `<button class="btn small" data-pick="${i}">교체</button><button class="btn small ghost" data-act="proClear" data-slot="${i}">빼기</button>`, { cls: 'compact', scope: 'lu' })
        : `<button type="button" class="slot-empty" data-pick="${i}"><b>+</b>선수 배치<small>${i + 1}번 픽</small></button>`}</div>`; }).join('');
    const list = ros.map(p => {
      const cur = lu.findIndex(x => x && x.id === p.id), rOver = cur >= 0 && Club.payroll(g) - Club.capSal(p) + Club.capSal(p, Market.renewSalary(p)) > Club.cap(g), refused = p.refused === g.season, m = Club.mood(g, p);
      const quick = [0, 1, 2].map(i => `<button class="btn small ${cur === i ? 'primary' : ''}" data-act="proSlot" data-id="${p.id}" data-slot="${i}">${i + 1}번</button>`).join('')
        + (p.years <= 1 ? `<button class="btn small ${refused ? 'dis' : ''}" data-act="proRenew" data-id="${p.id}">${refused ? '재계약 거부됨' : '재계약' + (rOver ? ' ⚠' : '')}</button>` : '');
      const more = `<button class="btn small ghost" data-act="proSell" data-id="${p.id}">판매</button><button class="btn small ghost danger" data-act="proRelease" data-id="${p.id}">방출</button>`;
      const notes = [['만족도', `${m.score} — ${m.why}`], ['판매 대금', money(Market.sellPrice(p))]];
      if (p.years <= 1) notes.unshift(['재계약', `재계약금 ${money(Market.renewFee(p))} · 새 연봉 ${money(Market.renewSalary(p))}${rOver ? ' · <span class="bad">캡 초과 → 사치세 부과</span>' : ''}`]);
      if ((p.tn || 0) > 0) notes.unshift(['보유', `${p.tn}시즌 · 캡 반영 ${money(Club.capSal(p))}`]);
      return card(p, quick, { scope: 'ro', more, notes, flag: (p.years <= 1 ? '<span class="ptag bad">계약 임박</span>' : '') + moodChip(p) });
    }).join('');
    const fin = c.finance ? `<details class="glass panel pc-fold"><summary>지난 시즌 정산 (시즌 ${c.finance.season})</summary><ul class="notes">${c.finance.income.map(x => `<li>${x.k} <b>+${money(x.v)}</b></li>`).join('')}<li>선수단 연봉 <b>−${money(c.finance.cost)}</b></li><li>셀러리캡 <b>${money(Math.round(c.finance.avgPay || c.finance.cost))} / ${money(c.finance.cap || Club.cap(g))}</b></li>${c.finance.tax ? `<li>사치세 <b>−${money(c.finance.tax)}</b></li>` : ''}${c.finance.pen ? `<li>최소 연봉 미달 벌금 <b>−${money(c.finance.pen)}</b></li>` : ''}${c.finance.capTo ? `<li>다음 시즌 셀러리캡 <b>${money(c.finance.capTo)}</b></li>` : ''}${(c.finance.growth || []).map(x => `<li>${x.nick} 성장 <b>${x.from} → ${x.to}</b> (잠재 ${x.pot})${x.promoted ? ` · ${x.oldGrade}→${x.grade}급 승급` : ''}</li>`).join('')}${(c.finance.left || []).map(x => `<li>${x.nick} 이적 → ${x.to} (${x.why})</li>`).join('')}<li>자금 ${money(c.finance.before)} → <b>${money(c.finance.after)}</b></li></ul></details>` : '';
    const sp = c.pendingSponsor;
    const spBox = sp ? `<div class="glass panel pc-sponsor"><h3>📣 스폰서 제안</h3>
      <p><b>${sp.brand}</b> · ${sp.tier} · 제안금 <b class="pc-gold">${money(sp.amount)}</b> (평판 ${sp.rep} 기준)</p>
      <div class="pro-act"><button class="btn primary" data-act="spAccept">수락</button><button class="btn ghost" data-act="spDecline">거절</button></div></div>` : '';
    const gs = Club.allGoals(g), gOk = gs.filter(x => x.status === 'success').length;
    const goalCard = (og, i) => {
      const prog = Club.goalProgress(g, og), risk = prog ? prog.risk : 'on', ok = og.status === 'success', fail = og.status === 'fail';
      const badge = ok ? 'success' : fail ? 'fail' : risk, name = ok ? '달성' : fail ? '실패' : risk === 'danger' ? '위험' : risk === 'warn' ? '주의' : '순항';
      const cls = ok ? 'pos' : fail || risk === 'danger' ? 'neg' : risk === 'warn' ? 'warn' : '';
      return `<div class="glass panel owner-goal ${cls}"><div class="og-head"><h3>${i ? '🎯' : '⭐'} ${og.label}</h3><span class="og-badge ${badge}">${name}</span></div>
        <p class="og-hint">${prog ? prog.hint : og.desc || ''}</p>${bar(prog ? prog.pct : ok ? 100 : 0)}
        <small>달성 시 +${money(Club.goalReward(g, og))}${og.desc ? ' · ' + og.desc : ''}</small></div>`;
    };
    const goalBody = gs.length ? `<div class="goal-head"><h3>🎯 시즌 목표 <small>${gOk}/${gs.length} 달성</small></h3><small>시즌 종료 시 평가 · ⭐ 핵심 목표만 평판에 반영</small></div><div class="goal-list">${gs.map(goalCard).join('')}</div>` : '<p class="empty glass panel">이번 시즌 목표가 없습니다.</p>';
    const chs = Club.challenges(g), rdy = chs.filter(x => x.ready).length;
    const chCard = x => `<div class="ch-item ${x.finished ? 'done' : ''} ${x.ready ? 'ready' : ''}"><b>${x.icon} ${x.name}</b><small>${x.desc}</small>${bar(Math.round(Math.min(1, x.value / x.n) * 100))}<em>${x.finished ? '모든 단계 달성' : `${nf(Math.min(x.value, x.n))}/${nf(x.n)} · 보상 ${money(x.reward)}`}</em>
      <div class="ch-foot"><small>${x.claimed}/${x.total}단계</small>${x.finished ? '' : `<button class="btn small ${x.ready ? 'primary' : 'dis'}" ${x.ready ? '' : 'disabled'} data-act="chClaim" data-id="${x.id}">보상받기</button>`}</div></div>`;
    const chBody = `<div class="glass panel"><h3>🏅 도전과제 <small>${chs.reduce((t, x) => t + x.claimed, 0)}/${chs.reduce((t, x) => t + x.total, 0)}단계</small></h3><div class="ch-grid">${chs.map(chCard).join('')}</div></div>`;
    const detail = `<details class="glass panel pc-fold"><summary>재정 · 구단 상세</summary><ul class="notes">
      <li>예상 구단주 지급 <b>${money(exp)}</b> (현재 ${rank}위 기준)</li>
      <li>선수단 <b>${ros.length}/${CONFIG.club.maxRoster}명</b> · 총 연봉 <b>${money(wage)}</b></li>
      <li>셀러리캡 상한 <b>${money(capV)}</b>${grow}</li>
      ${capLeft < 0 ? `<li>사치세 예상 <b>${money(ci.taxNow)}</b> / 시즌</li>` : ''}
      <li>재계약 한도 <b>${money(ci.hard)}</b> · 최소 연봉 <b>${money(ci.floor)}</b></li>
      <li>이번 시즌 티켓 수입 <b>${money(fi.tix)}</b> · ${fi.games}경기 · 경기당 평균 ${money(fi.avg)}</li>
      <li>관중 <b>${Math.round(fi.fill * 100)}%</b> (수용 ${nf(fi.stadium)}명) · 팬 이번 시즌 ${fi.seasonGain >= 0 ? '+' : ''}${nf(fi.seasonGain)}</li></ul></details>`;
    const rosterBody = `<div class="glass panel team-head"><div><h2>👥 선수단 관리</h2><p>라인업 3명을 배치하세요. 선수단 ${ros.length}/${CONFIG.club.maxRoster}명 · 셀러리캡은 선발 3명에게만 적용됩니다.</p>
        <details class="pc-help"><summary>자세한 규칙</summary><p>이적시장·FA 시장에서 프로게이머를 영입해 3명을 라인업(1·2·3번)에 배치하세요. 1번 선수가 첫 번째 픽, 2번이 두 번째 픽, 3번이 세 번째 픽 파이터를 맡습니다. 선수의 등급(C~S)이 높을수록 전투 AI가 정교합니다. 선수단은 최대 ${CONFIG.club.maxRoster}명까지 두고, 셀러리캡은 선발 3명에게만 적용됩니다(한 구단에서 오래 뛸수록 캡 반영 연봉이 줄어듭니다).</p></details></div>
        <div class="pro-act"><button class="btn" data-act="proAuto">라인업 자동 채우기</button></div></div>
      <div class="dc-tiles">${tile('구단 자금', money(c.funds), '시즌 종료 시 정산', c.funds < 0 ? 'neg' : '')}${tile('선발 연봉', money(pay), `캡 ${money(capV)} · ${capLeft >= 0 ? '여유 ' + money(capLeft) : '초과 ' + money(-capLeft)}${capBar(pay, capV)}`, capLeft < 0 ? 'neg' : '')}${tile('예상 순수익', (net >= 0 ? '+' : '') + money(net), '구단주 지급 − 총 연봉', net < 0 ? 'neg' : 'pos')}${tile('팬 수', nf(fi.fans) + '명', `최대 ${nf(fi.max)}명`)}</div>
      <div class="lineup">${slots}</div>
      <div class="glass panel"><h3>선수단 <small>${ros.length}명</small></h3><div class="pro-list">${list || '<p class="empty">선수가 없습니다. 이적시장에서 영입하세요.</p>'}</div>${ros.length < 3 ? '<p class="note">경기를 하려면 최소 3명이 필요합니다.</p>' : ''}</div>
      ${detail}${typeof Feedback !== 'undefined' ? Feedback.panel(g) : ''}${fin}`;
    const tabs = [['goal', '🎯 시즌 목표'], ['roster', '👥 선수단 관리'], ['fac', '🏟 구장 꾸미기'], ['ch', '🏅 도전과제' + (rdy ? ` 🔔${rdy}` : '')]];
    if (!tabs.some(t => t[0] === st.cTab)) st.cTab = 'goal';
    const body = st.cTab === 'fac' ? Facility.screen(true) : { goal: goalBody, roster: rosterBody, ch: chBody }[st.cTab];
    return `<section class="pro-view"><div class="glass panel team-head"><div class="club-main">${UI.teamLogo(g.baseTeam, 72)}<div><b class="club-team">${g.teamName}</b><small class="club-lg">${(CONFIG.leagues.find(l => l.id === g.leagueId) || {}).name || ''} 리그</small><h2>${CONFIG.nav.club}</h2></div></div>
      <div class="mk-funds"><small>구단 자금</small><b>${money(c.funds)}</b></div></div>
      ${spBox}<nav class="dc-tabs" role="tablist">${tabs.map(([id, n]) => `<button class="dc-tab ${st.cTab === id ? 'on' : ''}" role="tab" aria-selected="${st.cTab === id}" data-act="clubTab" data-tab="${id}">${n}</button>`).join('')}</nav>${body}</section>`;
  }

  function market() {
    const g = G(), m = Market.ensure(g), c = g.club, key = st.tab + '|' + st.grade + '|' + st.sort;
    if (st.key !== key) { st.key = key; st.limit = PAGE; }
    let list = st.tab === 'fa' ? m.fa.map(id => ({ p: Pros.get(g, id) })).filter(x => x.p) : Market.listed(g);
    if (st.grade !== 'all') list = list.filter(x => x.p.grade === st.grade);
    const cmp = (SORTS[st.sort] || SORTS.grade)[1];
    list.sort((a, b) => cmp(a.p, b.p));
    const full = c.roster.length >= CONFIG.club.maxRoster, shown = list.slice(0, st.limit);
    const cards = shown.map(({ p, team }) => {
      const fa = st.tab === 'fa', cost = fa ? Market.signFee(p) : p.fee + Market.signFee(p), short = c.funds < cost, ok = !short && !full;
      const label = full ? '선수단 가득 참' : short ? `자금 ${money(cost - c.funds)} 부족` : (fa ? '영입' : '이적') + ' · ' + money(cost);
      const btn = `<button class="btn ${ok ? 'primary' : 'dis'}" ${ok ? '' : 'disabled'} data-act="${fa ? 'proSign' : 'proBuy'}" data-id="${p.id}">${label}</button>`;
      return card(p, btn, { scope: 'mk', sub: team ? `소속 ${team.name}` : '자유계약(FA)', notes: [[fa ? '계약금' : '이적료 + 계약금', money(cost)]] });
    }).join('');
    const tabs = [['fa', 'FA 시장'], ['tr', '이적 시장']].map(([id, n]) => `<button class="dc-tab ${st.tab === id ? 'on' : ''}" role="tab" aria-selected="${st.tab === id}" data-act="mkTab" data-tab="${id}">${n}</button>`).join('');
    const chips = ['all', ...GR].map(x => `<button class="chip ${st.grade === x ? 'on' : ''}" data-act="mkGrade" data-g="${x}">${x === 'all' ? '전체' : x + '급'}</button>`).join('');
    const sorts = Object.keys(SORTS).map(k => `<button class="chip ${st.sort === k ? 'on' : ''}" data-msort="${k}">${SORTS[k][0]}</button>`).join('');
    const ci = Club.capInfo(g), grow = ci.grow > 0.0005 ? ` (+${(ci.grow * 100).toFixed(0)}%)` : '';
    return `<section class="pro-view"><div class="glass panel team-head"><div><h2>${CONFIG.nav.market}</h2><p>시장은 ${CONFIG.pro.market.refreshRounds}라운드마다 갱신됩니다.</p>
        <details class="pc-help"><summary>자세한 규칙</summary><p>FA 시장은 계약금만, 이적 시장은 이적료 + 계약금이 듭니다. 선수의 선호 역할군·캐릭터·플레이가 팀과 맞을수록 유리합니다.</p></details></div>
      <div class="mk-funds"><small>구단 자금</small><b>${money(c.funds)}</b><small>선수단 ${c.roster.length}/${CONFIG.club.maxRoster}</small><small>선발 셀러리캡 ${money(Club.payroll(g))} / ${money(Club.cap(g))}${grow}</small>${capBar(Club.payroll(g), Club.cap(g))}</div></div>
      <nav class="dc-tabs" role="tablist">${tabs}</nav>
      <div class="pro-bar"><div class="pro-bar-row"><h3>${list.length}명</h3><div class="chips">${chips}</div></div><div class="pro-bar-row"><small>정렬</small><div class="chips">${sorts}</div></div></div>
      <div class="pro-list">${cards || '<p class="empty">조건에 맞는 선수가 없습니다.</p>'}</div>
      ${list.length > shown.length ? `<button class="btn pro-more" data-mmore>더 보기 (${shown.length}/${list.length})</button>` : ''}</section>`;
  }

  function carry() {
    const c = Game.carry, g = G(); if (!c) return;
    const lg = CONFIG.leagues.find(l => l.id === c.lg), plan = Club.carryPlan(g, c.lg, [...c.sel]), chk = Club.moveCheck(g, c.lg), K = CONFIG.club.carry;
    const rows = Club.roster(g).slice().sort((a, b) => b.ovr - a.ovr).map(p => {
      const on = c.sel.has(p.id), fee = Math.round(p.salary * K.feeMul / 10) * 10;
      return `<button class="cy-row ${on ? 'on' : ''}" data-act="carryToggle" data-id="${p.id}"><span class="cy-chk">${on ? '✔' : ''}</span><span class="cy-n"><b>${p.nick}</b><small>${p.grade}급 · 능력 ${p.ovr} / 잠재 ${p.pot} · ${p.age}세</small></span><span class="cy-m">연봉 ${money(p.salary)}<small>비용 ${money(fee)}</small></span></button>`;
    }).join('');
    const promo = chk.kind === 'up' ? `<ul class="mv-list">${chk.rows.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✔' : '✖'} ${r.txt}</li>`).join('')}</ul>` : '';
    UI.modal(`<div class="cy-wrap"><div class="tm-head"><h3>${lg.name} 리그 · ${c.team} 부임 — 선수 승계</h3><small>최대 ${K.max}명까지 새 구단으로 데려갈 수 있습니다. 나머지는 FA 시장으로 나갑니다.</small></div>
      ${promo}<div class="cy-list">${rows}</div>
      <div class="cy-sum"><span>승계 ${plan.picks.length}/${K.max}명 · 승계 비용 <b>${money(plan.fee)}</b> · 이월 자금 +${money(plan.keep)}</span>
        <span>연봉 합 <b class="${plan.pay > plan.cap ? 'bad' : ''}">${money(plan.pay)}</b> / 새 리그 캡 ${money(plan.cap)}</span>${capBar(plan.pay, plan.cap)}
        <span>부임 시 자금 <b>${money(plan.funds)}</b></span></div>
      <div class="modal-actions"><button class="btn ghost" data-act="carryNone">승계 없이 새 선수단</button><button class="btn" data-act="carryAuto">추천 선택</button><button class="btn" data-act="closeModal">취소</button><button class="btn primary" data-act="carryGo" ${plan.ok ? '' : 'disabled'}>${plan.picks.length ? '선택한 선수 승계하고 부임' : '새 선수단으로 부임'}</button></div></div>`, 'tm-box', true);
  }
  function moveBlocked(lg, team, chk) {
    UI.modal(`<div class="cy-wrap"><div class="tm-head"><h3>${lg.name} 리그 · ${team} — 승격 조건 미달</h3><small>한 단계씩, 성적과 선수단·재정 기반을 갖춰야 상위 리그로 갈 수 있습니다.</small></div>
      <ul class="mv-list">${chk.rows.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✔' : '✖'} ${r.txt}</li>`).join('')}</ul>
      <div class="modal-actions"><button class="btn" data-act="closeModal">닫기</button></div></div>`, 'tm-box', true);
  }

  const mk = p => { Object.assign(st, p); UI.refresh(); };
  UI.addView('club', club); UI.addView('market', market);

  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const info = t.closest('[data-pinfo]'); if (info) return sheet(info.dataset.pinfo);
    const pk = t.closest('[data-pick]'); if (pk) return picker(+pk.dataset.pick);
    const so = t.closest('[data-msort]'); if (so) return mk({ sort: so.dataset.msort });
    if (t.closest('[data-mmore]')) return mk({ limit: st.limit + PAGE });
    const act = t.closest('.pro-sheet [data-act]');
    if (act && act.dataset.act !== 'closeModal') setTimeout(() => { if (document.querySelector('#modal .pro-sheet')) UI.closeModal(); });
  });

  const chip = id => {
    let c = document.getElementById(id);
    if (!c) { c = document.createElement('span'); c.id = id; c.className = 'pill'; const ref = document.getElementById('seasonChip'); ref.parentNode.insertBefore(c, ref); }
    return c;
  };
  UI.onStatus(g => {
    const c = chip('fundsChip'), rc = chip('repChip'), fc = chip('fanChip');
    if (g.club) { const fi = Club.fanInfo(g); fc.textContent = `👥 ${nf(fi.fans)}${fi.last ? (fi.last > 0 ? ' ▲' : ' ▼') : ''}`; fc.title = `팬 최대 ${nf(fi.max)}명 · 수용 인원 ${nf(fi.stadium)}명`; fc.classList.toggle('hot', fi.last > 0); } else fc.textContent = '';
    c.textContent = g.club ? `💰 ${money(g.club.funds)}` : ''; c.classList.toggle('hot', !!g.club && g.club.funds < 0);
    const rep = (typeof News !== 'undefined' && News.ensureRep) ? News.ensureRep(g) : (g.rep || { v: 50, last: 0 });
    rc.textContent = '평판 ' + rep.v + (rep.last ? (rep.last > 0 ? ' ▲' : ' ▼') : '');
    rc.title = (News.repLabel ? News.repLabel(rep.v) : '') + (g.club && g.club.pendingSponsor ? ' · 스폰서 제안 대기' : '');
    rc.classList.toggle('hot', rep.v >= 70);
    rc.classList.toggle('spon', !!(g.club && g.club.pendingSponsor));
  });
  return { mk, card, carry, moveBlocked, capBar };
})();
