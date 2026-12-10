/* ui.js — 화면 렌더링 (리그 / 팀 편성 / 상점 / 경기장), 카드, 모달, 토스트, 인터랙션 */

const UI = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = () => Game.G;
  let view = 'league', selLg = null, legendOpen = true, leagueTab = 'season', introAuto = '', roleFilter = 'all', tacSlot = 0, selected = null, draftRole = 'all';
  const logOff = new Set();

  /* ---------- 파이터 표시 도우미 ---------- */
  const fmtStat = (k, v) => { const S = CONFIG.stats[k]; return S.pct ? Math.round(v * 100) + '%' : v.toFixed(S.digits); };
  const FD = id => CONFIG.fighters[id];
  const sec = t => (t * CONFIG.battle.tickMs / 1000);
  const mini = (f, form) => {
    if (!f) return '';
    let src = '';
    try { src = Sprites.url(f, form); } catch (e) { console.error('스프라이트 오류:', f.id, e); }
    return `<span class="mini" style="--ec:${f.color}" title="${f.name}"><img class="px" src="${src}" alt=""><b>${f.icon}</b></span>`;
  };;
  const statRows = f => CONFIG.statOrder.map(k => {
    const S = CONFIG.stats[k], v = f.stats[k], pct = Math.min(100, v / S.max * 100);
    return `<div class="stat" style="--c:${S.color};--p:${pct.toFixed(1)}%" ${S.tip ? `title="${S.tip}"` : ''}><span class="sn">${S.short}</span><span class="sb"><i></i></span><span class="sv">${fmtStat(k, v)}</span></div>`;
  }).join('');
  const skBlock = (cls, label, sk) => `<div class="sk ${cls}"><span class="sk-t">${label}</span><b>${sk.name}</b><p>${sk.desc}</p></div>`;
  const codexForm = {};
  function skillsHTML(f) {
    let h = skBlock('pa', '고유 패시브', f.passive);
    const forms = f.forms ? Object.keys(f.forms) : null;
    let list = f.skills;
    if (forms) {
      const cur = codexForm[f.id] && f.forms[codexForm[f.id]] ? codexForm[f.id] : forms[0];
      const names = { normal: '일반 상태', super: '슈퍼 상태', ground: '지상 모드', air: '공중 모드', mage: '마법태세', battle: '전투태세', armor: '중장갑 상태', bare: '탈갑 상태' };
      h += `<div class="form-tabs">${forms.map(k => `<button class="chip ${k === cur ? 'on' : ''}" data-act="codexForm" data-id="${f.id}" data-form="${k}">${names[k] || k}</button>`).join('')}</div>`;
      list = f.forms[cur];
    }
    list.forEach((sk, i) => { h += skBlock('sk', `기본스킬 ${i + 1} · 마나 ${sk.cost} · 쿨타임 ${sk.cd}초`, sk); });
    h += skBlock('ul', `궁극기 · 쿨타임 ${f.ult.cd}초`, f.ult);
    return h;
  }
  function fighterDetail(f) {
    const forms = f.forms ? Object.keys(f.forms) : null, cur = codexForm[f.id], R = CONFIG.roles[f.role];
    const form = forms ? (f.looks && cur && f.looks[cur] ? cur : null) : null;
    return `<div class="fd-head" style="--ec:${f.color}"><div class="fd-thumb"><img class="px" src="${Sprites.url(f, form)}" alt="${f.name}"></div>
      <div><h2>${f.name}</h2><div class="cc-tags"><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span></div><p class="fd-title">${f.title}</p><p class="fd-concept">${f.concept}</p></div></div>
      <div class="fd-body"><div class="cc-stats fd-stats">${statRows(f)}</div><div class="fd-skills">${skillsHTML(f)}</div></div>`;
  }
  function fighterCard(f, o = {}) {
    const R = CONFIG.roles[f.role];
    return `<article class="fcard ${o.cls || ''}" style="--ec:${f.color}" data-act="${o.act || 'codexOpen'}" data-id="${f.id}">
      <div class="fc-thumb"><img class="px" src="${Sprites.url(f)}" alt="${f.name}"></div>
      <h4>${f.name}</h4><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span>
      <p>${f.title}</p>
      <div class="fc-mini"><span>체력 <b>${f.stats.hp}</b></span><span>공격 <b>${f.stats.atk}</b></span><span>주문 <b>${f.stats.ap}</b></span><span>사거리 <b>${f.stats.range}</b></span></div></article>`;
  }

  /* ===== 파이터 출신 / 상세 스토리: 여기에 직접 작성하세요 (이미지 파일: img/파이터id.png) =====
     origin = 출신(짧게), story = 상세 스토리(줄바꿈은 \n) */
  const LORE = {
  deathkaiser: {
    origin: '지옥',
    story: '지옥의 하층에서 태어난 흡혈 버서커. 본래는 이름 없는 하위 악마였으나, 스스로의 살을 깎아 만든 마검에 영혼을 바쳐 ‘데스카이저’라는 이름을 얻었다. 그가 걷는 곳마다 검은 안개가 피어오르며, 그 안개는 적의 생명력을 흡수해 주인에게 바친다. 하비스트가 이끄는 지옥 원정대에 합류한 뒤로는 ‘참수’를 담당하는 선봉으로 활약한다. 하비스트를 제외한 그 누구에게도 무릎을 꿇지 않으며, 네크로와 러스엘러스터를 은근히 무시하는 경향이 있다.'
  },
  alien: {
    origin: '외계',
    story: '아르카디아 침공함대 제1함대의 실험체 출신. 인간의 유전자를 극한까지 개량한 ‘우주 진화체’로, 전장에서 에너지를 흡수할수록 슈퍼 폼으로 진화한다. 하이어 사령관의 직속 부하이자 실험 성공작으로 여겨지며, 자신보다 열등한 생명체를 보는 시선이 차갑다. 그러나 하이어의 명령만큼은 절대적으로 따른다. 초신성을 떨어뜨리는 궁극기는 함대가 보낸 궤도 폭격의 축소판이다.'
  },
  crow: {
    origin: '아실레인',
    story: '아실레인 왕국의 암살 조직 ‘검은 깃’의 마지막 생존자. 지옥 습격 당시 조직이 전멸한 뒤, 복수의 칼날을 갈며 어둠의 힘을 받아들였다. 기본 공격마다 쌓이는 ‘어둠’은 그의 집념의 형상이며, 지옥의 추종자가 되면 그 집념이 최대치로 유지된다. 다크나이트와는 과거 같은 조직의 동료였으나, 지금은 서로의 길을 인정하며 거리를 둔다. 셰도와 레드후드에게는 은밀히 기술을 전수한 스승 격이다.'
  },
  swordsaint: {
    origin: '아실레인',
    story: '아실레인 왕실 검술의 정점을 찍은 검성. 지옥 습격 때 왕을 지키다 한쪽 눈을 잃었고, 그 후 은퇴하여 현재는 균열로 들어온 외부 세력을 감시하며, 필요할 때만 검을 뽑는다. 레온이 저주에 걸린 사실을 알고 있으나, 그를 구원할지 처단할지 아직 결정하지 못했다. 검의 한 수 한 수에 아실레인의 전통과 비극이 담겨 있다.'
  },
  sarcoza: {
    origin: '마르카느',
    story: '아실레인의 북동쪽 고대유적지대와 마르카느 사이의 늪지대의 고대 유적을 지키고 있는 뱀 전사. 항상 늪지대는 독기로 가득차있으며 잠들지않고 주변을 경계한다.'
  },
  warrior: {
    origin: '천계',
    story: '천계 군단의 최전선 방패. 페리헬리온 군단장의 직속 부하이자, 지옥 습격 당시 최후의 방어선을 지킨 생존자. 압도적인 방어력과 회복력으로 아군을 지키며, 천계의 빛으로 적의 사기를 꺾는다. 타락한 천사들을 보고도 흔들리지 않는 신념의 소유자이며, 하비스트를 개인적으로 가장 경계한다.'
  },
  dash: {
    origin: '아실레인',
    story: '아실레인 증기기관 개발자이자 무모한 고고학자. 마르카느 고대 유적에 대한 집착이 강해, 여러 차례 정령과 골렘들의 영역까지 침범해 골치를 썩힌다. 스팀맨과 함께 탐사를 다니며, 직접 개발한 증기 장비를 몸에 장착하고 싸운다. 루미가 훔쳐 간 기계 부품 중 일부가 자신의 작품이라는 사실을 알고 난 뒤, 그녀를 쫓고 있다. 겉으로는 경박해 보이지만, 아실레인의 기술 수준을 한 단계 끌어올린 장본인이다.'
  },
  wind: {
    origin: '마르카느',
    story: '마르카느 바람 정령의 화신. 가이아 장로의 부름을 받고 오랜 잠에서 깨어났다. 전장을 자유롭게 누비며 적의 움직임을 방해하고, 아군에게는 순풍을 불어넣는다. 썬더볼트와는 오랜 친구이자 라이벌로, 서로의 원소를 인정하면서도 은근히 경쟁한다.'
  },
  thunderbolt: {
    origin: '마르카느',
    story: '마르카느 뇌전 정령. 윈드와 함께 가이아의 부름을 받고 전장에 나섰다. 빠른 기동과 강력한 전격으로 적의 진형을 붕괴시키는 것이 특기. 플라즈마와는 같은 ‘전격’을 다루지만, 플라즈마가 인공적인 에너지라면 자신은 자연의 분노 그 자체라고 여긴다.'
  },
  magnum: {
    origin: '씬시티',
    story: '씬시티의 군수기업 카이저코퍼레이션이 개발한 인간형 제트전투기계. 기계성능을 확인한답시고 민간인과 군 경찰을 위협하다가 히어로 연합에 의해서 균열로 보내진다. 통제할 사람도 멈출 사람도 없어진 지금 매그넘은 학살 프로토콜 발생하여 무차별적으로 전투를 벌이고 다닌다.'
  },
  aria: {
    origin: '씬시티',
    story: '카이저코퍼레이션이 인간실험체에 강제로 이식해 태어난 가변 전투기체 ‘아리아’. 지상 모드에서는 강력한 근접 전투를, 공중 모드에서는 원거리 화력을 담당한다. 원래 카이저코퍼레이션의 전투단원이었지만 어느순간 자아가 각성하여 조종코드를 삭제하고 스스로 자유를 찾기위해 히어로연합에 들어가 세상을 지키기 위해 균열로 향한다.'
  },
  fabman: {
    origin: '씬시티',
    story: '씬시티의 자칭 ‘영웅’. 맨손으로 싸워도 충분한 격투가이며, 금강불괴의 몸으로 적의 공격을 받아낸다. 펩을 사이드킥으로 두고 있으며, 항상 “영웅 등장!”을 외치며 전장에 뛰어든다. 겉으로는 단순해 보이지만, 아군을 지키는 것만큼은 그 누구보다 진심이다. 브레이커와는 같은 도시 출신으로, 서로 다른 방식으로 정의를 실현한다.'
  },
  kain: {
    origin: '마르카느',
    story: '지옥 습격 때 가족을 잃고 북쪽 마르카느로 도망친 소녀. 설원 지대를 헤매던 중 얼음 정령에게 빙의되어 얼음 원소를 다룰 수 있게 되었다. 잃어버린 남동생 프로스트를 애타게 찾고 있으며, 그와 재회하는 것이 유일한 삶의 목적이다. 가이아 장로가 그녀를 보호하고 있으며, 하비스트의 이름을 들을 때마다 눈을 차갑게 빛낸다.'
  },
  hyer: {
    origin: '외계',
    story: '아르카디아 침공함대 제1함대 최고위 사령관. 고지능 외계인 중에서도 초지능을 가진 존재로, 전장의 모든 상황을 파악하여 지휘한다. 에일리언을 직접 개량한 장본인이며, 디티와 카서 등 하급 병력들을 ‘소모품’으로 취급한다. 베이어와는 침공에 대한 철학이 정반대로, 서로를 가장 경계하는 관계다. 모든 전투를 ‘효율’로 계산하며, 감정은 철저히 배제한다.'
  },
  salamander: {
    origin: '마르카느',
    story: '마르카느 화염 정령. 가이아 장로의 부름으로 전장에 나섰으며, 불의 창과 불의 칼로 적을 불태운다. 화염 표식을 남기고 폭발시키는 전투 방식이 특징. 네크로의 방사능과 자신의 화염이 만나면 어떤 결과가 나올지 호기심을 가지고 있으며, 가끔 위험한 실험을 제안한다.'
  },
  plasma: {
    origin: '마르카느',
    story: '마르카느 전격 정령. 썬더볼트와 같은 원소를 다루지만, 더 정제되고 인공적인 형태를 띠고 있다. 기본 공격으로 감전 표식을 쌓고, 스킬로 기절시키는 콤보가 주특기. 재충전 궁극기는 전장의 흐름을 한순간에 뒤집는다. 하이어의 기술력에 은근한 관심을 보이며, 가끔 외계 기술을 관찰한다.'
  },
  necro: {
    origin: '지옥',
    story: '지옥 악령 남매 중 셋째. 주변의 모든 것을 부식시키는 방사능 악령. 조심성 없고 다혈질이라 주변 지옥까지 부식시켜 버려서 항상 첫째인 하비스트에게 혼난다. 누님 하비스트에게는 극도로 충성하며, 러스엘러스터를 은근히 질투한다. 파멸요격으로 넓은 범위를 초토화시키는 것이 특기이며, 데스카이저와는 ‘파괴’라는 공통점으로 묘한 친밀감을 느낀다.'
  },
  rusellaster: {
    origin: '지옥',
    story: '지옥 악령 남매 중 둘째. 저주를 내리는 악질 악령으로, 지옥에서는 그나마 전술을 쓰는 브레인이다. 누님 하비스트의 총애를 받으려 최선을 다하며, 네크로를 은근히 내려다본다. 죽음불꽃으로 같은 대상을 계속 공격할수록 피해가 증가하는 패시브가 그의 집요한 성격을 잘 드러낸다. 하비스트가 네크로를 더 아낀다는 사실을 알고 있지만, 겉으로는 태연한 척한다.'
  },
  aozu: {
    origin: '씬시티',
    story: '과거 유명 빌런이었던 미친 과학자. 이제는 조용히 은퇴하고 살려 했으나, 딸 루미가 균열로 들어가는 바람에 어쩔 수 없이 장비를 장착하고 균열 원정대에 지원한다. 자신의 발명품을 루미가 훔쳐 간 사실에 분노하면서도, 그녀를 구하려는 마음이 더 크다. 하비스트의 존재에 대해 알고 있으며, “과학으로 악마를 이길 수 있다”고 자신한다.'
  },
  harvest: {
    origin: '지옥',
    story: '지옥 악령 남매 중 첫째이자 고위 악마. 적들을 구속시켜 저주하는 매우 아름다운 악마로, 실제로 외모에 반해 천계의 많은 천사들이 타락했다. 막내 네크로를 가장 아끼며(러스엘러스터에게는 비밀이다), 데스카이저를 자신의 검으로 부린다. 페리헬리온과 워리어를 개인적으로 노리고 있으며, 아르카디아를 지옥의 새로운 영역으로 만들려 한다.'
  },
  minotaur: {
    origin: '마르카느',
    story: '마르카느 깊은 숲의 수호자. 고대부터 숲을 지키던 미노타우로스 부족의 마지막 후예. 가이아의 부름으로 전장에 나섰으며, 강력한 육체와 돌진으로 적의 진형을 부순다. 쿰과 가이아를 존경하며, 대쉬처럼 유적을 함부로 건드리는 자를 가장 싫어한다.'
  },
  rescue: {
    origin: '씬시티',
    story: '씬시티 구조대의 에이스. 전장을 누비며 아군을 구출하고, 적의 화력을 분산시킨다. 팹맨과 펩의 영웅 놀이를 보면서도 묵묵히 자신의 일을 한다. 브레이커의 이중생활을 어느 정도 알고 있으나, 굳이 언급하지 않는다.'
  },
  zombie: {
    origin: '씬시티',
    story: '씬시티 균열에서 나온 온갖 고철들과 마르카느 정령에너지가 복합적으로 연동되어서 만들어진 고철 골렘. 부숴서 조각나도 다시 조립되는 끊없는 생명력을 지녔다.'
  },
  alcaba: {
    origin: '씬시티',
    story: '카이저 코퍼레이션에서 씬시티 보안용으로 만든 경찰 로봇. 균열을 넘어 카이저 코퍼레이션의 개발 문서를 훔친 대쉬와스팀맨 듀오를 집요하게 쫒아 균열을 넘어왔다.'
  },
  ananta: {
    origin: '마르카느',
    story: '동쪽 심해 유적 지키는 고대 크라켄 수호자. 본래 대륙본토에는 관심이없지만 주변 수생물을이 오염되고 어둠기운 해류가 느껴지자 육지로 와 고대유적 수호골렘들에게 힘을 지원한다.'
  },
  giant: {
    origin: '마르카느',
    story: '마르카느 대지의 거인. 가이아와 쿰과 함께 고대부터 대륙을 지켜온 존재. 압도적인 체구와 힘으로 적의 공세를 막아선다. 디티와 마주치면 “작군…”이라며 내려다본다.'
  },
  etech: {
    origin: '씬시티',
    story: '씬시티 최첨단 기술로 만들어진 전투 안드로이드. 아리아와 비슷한 가변 시스템을 가지고 있으며, 상황에 따라 모드를 전환한다. 하이어의 외계 기술에 흥미를 느끼며, 가끔 데이터를 수집하려 한다.'
  },
  dt: {
    origin: '외계',
    story: '아르카디아 침공함대가 투입한 외계 자이언트 골렘. “신기하고 작군… 파괴해야겠어”라는 말처럼, 모든 것을 파괴 대상으로 여긴다. 하이어의 명령에 절대적으로 복종하며, 카서와 함께 하급 병력으로 취급받는다. 거대생명체 패시브로 치명적인 피해를 버티는 것이 특징.'
  },
  kum: {
    origin: '마르카느',
    story: '아르카디아 대륙 북동쪽 신비한 유적을 지키는 고대 수호 석상. 마르카느 고대 유물을 탈취하러 오는 이들을 막아선다. 대쉬와 스팀맨이 유적을 탐험할 때마다 그들을 쫓아다니며, “여긴 들어갈 수 없다”고 경고한다. 오벨리스크를 소환해 아군을 보호하는 능력이 있다.'
  },
  gaia: {
    origin: '마르카느',
    story: '마르카느 정령 장로. 최근 아르카디아 대륙의 위기에 오랜 잠을 깨고 일어났다. 카인·프로스트·살라맨더·플라즈마·윈드·썬더볼트 등 수많은 정령들을 이끌며, 지옥과 외계의 침공에 맞서 싸운다. 마라크네가 잠식된 것을 가장 가슴 아파하며, 언젠가 그녀를 원래대로 되돌리고 싶어 한다.'
  },
  crush: {
    origin: '지옥',
    story: '지옥에서 태어난 뼈톱 악마. 영혼을 수확하는 것을 낙으로 여기며, “모가지를 따주마…”라는 말을 입버릇처럼 한다. 하비스트의 휘하에 있으며, 데스카이저와는 파괴의 방식을 두고 은근히 경쟁한다. 출혈을 유도하고 그 위에서 치명타를 노리는 전투 방식이 특징.'
  },
  viser: {
    origin: '외계',
    story: '아르카디아 침공함대가 투입한 가시 괴생명체. “키야야아악!!!”이라는 울음소리와 함께 전장을 누빈다. 주변 적이 적을수록 강해지는 패시브 때문에, 고립된 적을 노리는 것을 좋아한다. 디티와 함께 하급 병력으로 취급받으며, 하이어의 명령에 복종한다.'
  },
  darkknight: {
    origin: '아실레인',
    story: '아실레인 왕국의 기사였으나, 지옥의 힘에 잠식되어 다크나이트가 되었다. 크로우와는 과거 같은 조직의 동료였으며, 지금도 서로를 인정한다. 상처 중첩을 쌓고 스킬로 터뜨리는 전투 방식이 특징. 레온의 저주를 보고 자신의 과거를 떠올리며 복잡한 감정을 느낀다.'
  },
  shadow: {
    origin: '아실레인',
    story: '그림자 단도의 청년. 일정 거리를 움직이면 은신하는 능력으로, 적의 후방을 노린다. 크로우에게 기술을 전수받았으며, 레드후드와는 암살자로서의 라이벌이다. 어둠과 계약을 맺어 은신과 돌진을 자유롭게 사용한다. “더 이상 약했던 내가 아니야”라는 말처럼, 과거의 자신을 극복하려 한다.'
  },
  redhood: {
    origin: '아실레인',
    story: '총검을 쓰는 암살 용병. “실전은 연습처럼, 연습도 연습처럼”이라는 신조로 싸운다. 적의 후방과 CC 상태의 적에게 추가 피해를 주며, 급습과 전술폭파로 전장을 교란한다. 셰도와는 같은 길을 걷는 동료이자 라이벌이며, 크로우를 스승처럼 여긴다.'
  },
  reaper: {
    origin: '지옥',
    story: '마법의 낫을 쓰는 지옥의 사신. “다음 희생자는 누구인가?”라는 말과 함께 전장을 누빈다. 하비스트의 휘하에 있으며, 영혼을 거두는 것을 본분으로 여긴다. 크러쉬와는 수확의 방식을 두고 은근히 경쟁한다.'
  },
  press: {
    origin: '천계',
    story: '천계 군단의 중장 보병. 압도적인 방어력과 압박으로 적의 움직임을 봉쇄한다. 워리어와 함께 페리헬리온의 지휘 아래 싸우며, 타락한 천사들을 구원하려 애쓴다.'
  },
  jade: {
    origin: '씬시티',
    story: '씬시티 자경단 사이보그 로봇. 최신 자동소총을 사용하며 항상 시민들을 지키려한다.'
  },
  dark: {
    origin: '씬시티',
    story: '씬시티 균열에서 나온 어둠에 잠식된 악질싸이코패스 범죄자빌런. 그가 수많은 사람을 죽인리볼버는 어둠의 힘에 잠식당해 거대해지고 강력해졌다.'
  },
  biomachine: {
    origin: '씬시티',
    story: '카이저 코퍼레이션이 개발한 최흉의 살육머신. 아르카다아 대륙의 신비한 힘을 노린 카이저 코퍼레이션이 히어로 연합의 방해를 뚫고자 균열 너머로 보낸다.'
  },
  frost: {
    origin: '마르카느',
    story: '지옥 습격 때 가족을 잃고 북쪽 마르카느로 도망친 소년. 설원 지대를 헤매던 중 얼음 정령에게 빙의되어 얼음 원소를 다룰 수 있게 되었다. 잃어버린 누나 카인을 애타게 찾고 있으며, 그와 재회하는 것이 유일한 삶의 목적이다. 카인과 마찬가지로 가이아와 사르코자의 보호를 받고 있다.'
  },
  shining: {
    origin: '천계',
    story: '천계의 빛으로 싸운다. 페리헬리온의 직속 부하이자, 워리어와 프레스와 함께 전선을 지킨다. 하비스트의 아름다움에 넘어가지 않는 몇 안 되는 천사 중 한 명이다.'
  },
  steamman: {
    origin: '아실레인',
    story: '대쉬와 탐사 파트너. 직접 개발한 변환무기 증기너클포를 사용한다. 무모한 모험을 즐기며, 짝사랑하는 소녀를 위해 뭘 해줄지 항상 생각한다. 대쉬가 유적을 함부로 건드리는 것을 말리면서도, 결국 함께 모험을 떠난다. 쿰에게 쫓기는 것이 일상이다.'
  },
  itrain: {
    origin: '외계',
    story: '아르카디아 침공함대가 투입한 고속 전투 유닛. 빠른 기동과 연속 공격으로 적의 후방을 교란한다. 하이어의 명령에 복종한다.'
  },
  grainger: {
    origin: '아실레인',
    story: '지옥 기류에 잠식당한 사냥꾼. 잠식된 기운의 영향으로 정신없이 흉터 지역을 방황하지만, 가끔씩 스치는 고향과 사랑하는 사람의 얼굴이 떠오를 때마다 고통에 몸부림친다. 오르도와는 같은 마을 출신이며, 그녀가 자신의 사랑하는 사람이라는 사실을 어렴풋이 기억한다.'
  },
  angel: {
    origin: '천계',
    story: '천계 군단의 치유사. 아군을 회복시키고 적의 사기를 꺾는 빛을 다룬다. 하비스트에게 타락한 동료들을 구원하려 애쓰며, 페리헬리온의 지휘를 따른다.'
  },
  oba: {
    origin: '씬시티',
    story: '씬시티의 유명 프로레슬러. 카이저코퍼레이션의 불법 약물을 투약받아 엄청난 힘을가진 빌런이되었으며 항상 펩맨과 부딫히고 싸운다. 결과는 항상 나지 않는다.'
  },
  stardust: {
    origin: '외계',
    story: '아르카디아 침공함대 제3함대 소속 암살자. 별의 능력으로 적을 녹여버린다. 자신의 암살능력으로 전투가 마무리 되지않고 상부에서 무뢰배인 니히르를 투입시킨것에 상당한 자존심이 상한다. 니히르를 상당히 싫어한다.'
  },
  renegade: {
    origin: '천계',
    story: '천계를 배신한 타락 천사. 하비스트의 아름다움에 넘어가 지옥에 합류했으며, 이제는 자신의 선택을 후회하면서도 돌아갈 수 없다. 워리어와 프레스를 보면 복잡한 감정을 느낀다.'
  },
  carcer: {
    origin: '외계',
    story: '아르카디아 침공 함대 제5함대 우주범죄자 노예 부대로 징집되어 아르카디아 침공작전에 투입된 우주 악질 범죄자. 언제든지 탈출할 각을 보고 있으며, 간간히 같은 외계 부대원들도 죽인다. 하이어와 디티를 가장 싫어하며, 기회만 되면 배신할 준비가 되어 있다.'
  },
  peg: {
    origin: '씬시티',
    story: '팹맨의 사이드킥을 자처하는 존재. 힐팩을 난사하며 아군을 회복시키지만, 회복시킬수록 자신의 존재감은 희미해진다. “도움이 된다”는 착각만이 그를 움직인다. 팹맨을 진심으로 존경하며, 그의 그늘에서 자신이 빛나기를 바란다.'
  },
  breaker: {
    origin: '씬시티',
    story: '평소에는 씬시티의 멀쩡한 평범한 회사원이지만, 밤이 되면 비밀스러운 사냥을 하는 사이코. 하지만 그는 악인만을 처단하는 안티히어로다. 매그넘과 함께 활동한 적이 있으며, 팹맨의 영웅 놀이를 보면서도 자신의 방식을 고집한다.'
  },
  astra: {
    origin: '외계',
    story: '아르카디아 침공 함대 제3함대 함포장. 외계함대 [레비아탄]을 운용하며, 전투가 생각보다 길어지자 직접 전장으로 내려와 엄청난 화력을 보여준다. 하이어의 제1함대와는 공로를 두고 경쟁하며, 스타더스트를 직속 부하로 부린다.'
  },
  leon: {
    origin: '아실레인',
    story: '음모 세력에 의해 배신당한 왕실 근위병. 지하 감옥에서 탈출을 감행할 때 비밀 창고에 있는 수호 맹약서를 읽어 저주에 걸린다. 배신당했지만 맹약에 의해서 아실레인 왕실을 무조건적으로 수호해야 하는 저주에 걸린 것이다. 그럼에도 그는 계속 언젠간 올 복수의 날을 위해 위험한 서쪽으로 간다. 검성이 그의 저주를 알고 있으며, 크로우와 다크나이트와도 묘한 인연이 있다.'
  },
  arcaina: {
    origin: '지옥',
    story: '수백 년 전 지옥 습격 사건 때 지옥에 끌려가 버린 인간 여성. 그녀는 지옥의 힘을 받아들여 무차별적으로 인간들을 사냥한다. 과거에 그녀가 어떤 인간인지는 이제 아무도 모른다. 하비스트의 휘하에 있으며, 카인과 프로스트의 가족을 죽인 장본인 중 한 명일지도 모른다.'
  },
  rumi: {
    origin: '씬시티',
    story: '씬시티 균열로 무작정 아빠의 기계를 훔쳐서 날아 들어온 악동 소녀. 그녀는 아르카디아 대륙을 방황하다 마르카느 정령 하나를 훔쳐 자신 기계에 넣어서 동력으로 사용해 버렸다. 아빠 아오즈가 그녀를 쫓고 있으며, 가이아 장로는 자신의 정령을 훔친 그녀를 추적하고 있다.'
  },
  veir: {
    origin: '외계',
    story: '아르카디아 침공을 반대하는 중립 외계 방랑자. 평소에 외계 정복 세력을 좋게 생각하지 않아, 이번 아르카디아 침공을 저지하기 위해 아실레인에게 힘을 얹어준다. 하이어와 아스트라를 가장 경계하며, 니힐과도 한 번 충돌한 적이 있다.'
  },
  yuna: {
    origin: '씬시티',
    story: '인기 아이돌이지만 씬시티 균열의 에너지를 흡수해 버렸다. 때문에 연구 시설로 강제 이송되어 실험체가 되어 아르카디아 침공 저지 요원으로 발탁된다. 균열 에너지로 거대한 건틀릿을 조종한다. 팹맨과 펩이 그녀의 팬을 자처하며, 아오즈는 그녀의 에너지를 연구하고 싶어 한다.'
  },
  perihelion: {
    origin: '천계',
    story: '지옥 습격 때 직접 강림한 천계 군단장. 그 최후의 전투 이후 모습을 보이지 않다가, 아르카디아 침공 및 지옥의 움직임이 수상하자 다시 강림할 시기를 보고 있다. 워리어·프레스·샤이닝·엔젤을 직속 부하로 부리며, 하비스트를 자신의 숙적으로 여긴다.'
  },
  ordo: {
    origin: '아실레인',
    story: '아실레인 현재 영토 서쪽 끝에 살고 있는 무녀 사냥꾼. 지옥의 흉터에서 발산해 오는 지옥 기류에 사랑하는 사람이 잠식당하고 마을이 멸망하자, 본인 혼자 남아 끝까지 터전을 지킨다. 그레인저의 사랑하는 사람이 바로 자신이며, 그를 구하기 위해 전장에 나섰다.'
  },
  nihir: {
    origin: '외계',
    story: '아르카디아 침공 작전이 생각보다 길어져서 외계 침공 군단 제2함대가 고용한 위험 개체. 우주 경고가 찍혀 있는 암살 용병. 소리 없는 은신 초기술 수트와 날카로운 광자 블레이드는 적들이 썰어진 줄도 모를 정도로 베어 버린다. 셰도와 레드후드를 자신의 라이벌로 여기며, 하이어의 명령에만 따른다.'
  },
  maraknae: {
    origin: '마르카느',
    story: '마르카느의 식물과 생명의 정령이었지만, 지옥 습격 때 마르카느를 지키기 위해 최전선에서 싸우다 결국 잠식되어 버린 정령. 지금은 어둠에 잠식된 가시로 잠식된 숲을 지나가는 모든 생명을 앗아간다. 가이아 장로가 가장 가슴 아파하는 존재이며, 언젠가 원래대로 되돌리고 싶어 한다. 아나타와는 같은 생명의 힘을 다루지만, 지금은 정반대의 길을 걷고 있다.'
  }
};


  /* ---------- 파이터 도감: 꽉 찬 카드 + 슬라이드 상세 ---------- */
  const cx = { id: null, slide: 0, list: [] }, CX_SLIDES = ['스탯', '스킬', '스토리'];
  const imgTag = f => `<img src="img/${f.id}.png" alt="${f.name}" onerror="this.onerror=null;this.classList.add('px','fb');this.src='${Sprites.url(f)}'">`;
  const codexCard = f => {
    const R = CONFIG.roles[f.role];
    return `<article class="cxcard" style="--ec:${f.color}" data-act="codexOpen" data-id="${f.id}">${imgTag(f)}<div class="cx-cap"><h4>${f.name}</h4><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span></div></article>`;
  };
  function cxHTML(f) {
    const R = CONFIG.roles[f.role], L = LORE[f.id] || {}, i = cx.list.indexOf(f.id);
    return `<div class="cxd" style="--ec:${f.color}">
      <div class="cxd-left"><div class="cxd-img" data-ui="cxZoom" title="크게 보기">${imgTag(f)}</div>
        <div class="cxd-meta"><span class="tag" style="--c:${R.color}">${R.icon} ${R.name}</span><span class="cxd-origin">출신 · ${L.origin || '미정'}</span></div></div>
      <div class="cxd-right">
        <div class="cxd-head"><h2>${f.name}</h2><p>${f.title}</p></div>
        <div class="cxd-slides" id="cxSlides">
          <section class="cxd-slide"><p class="fd-concept">${f.concept}</p><div class="cc-stats fd-stats">${statRows(f)}</div></section>
          <section class="cxd-slide" id="cxSkills">${skillsHTML(f)}</section>
          <section class="cxd-slide"><h3>${f.name} 이야기</h3><p class="cxd-story">${L.story ? L.story.replace(/\n/g, '<br>') : '스토리가 아직 작성되지 않았습니다.'}</p></section>
        </div>
        <div class="cxd-dots">${CX_SLIDES.map((n, k) => `<button class="cxd-dot" data-ui="cxSlide" data-i="${k}">${n}</button>`).join('')}</div>
        <div class="cxd-foot"><span class="cxd-count">${i + 1} / ${cx.list.length}</span><button class="btn primary" data-act="closeModal">닫기</button></div>
      </div></div>`;
  }
  function cxDots() { $$('.cxd-dot').forEach((d, k) => d.classList.toggle('on', k === cx.slide)); }
  function cxGoSlide(i, smooth) {
    const s = $('#cxSlides'); if (!s) return; cx.slide = Math.max(0, Math.min(CX_SLIDES.length - 1, i));
    s.scrollTo({ left: s.clientWidth * cx.slide, behavior: smooth ? 'smooth' : 'auto' }); cxDots();
  }
  function cxRender() {
    const f = FD(cx.id); let box = $('.modal-box.cxd-box');
    if (!box) {
      modal('', 'cxd-box'); box = $('.modal-box.cxd-box');
      $('#modal').insertAdjacentHTML('beforeend', '<button class="cx-arrow prev" data-ui="cxNav" data-d="-1" title="이전 파이터">‹</button><button class="cx-arrow next" data-ui="cxNav" data-d="1" title="다음 파이터">›</button>');
    }
    box.innerHTML = cxHTML(f);
    const s = $('#cxSlides'); requestAnimationFrame(() => cxGoSlide(cx.slide, false));
    let timer = 0, drag = null;
    s.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(() => { const k = Math.round(s.scrollLeft / s.clientWidth); if (k !== cx.slide) { cx.slide = k; cxDots(); } }, 80); });
    s.addEventListener('mousedown', e => { if (e.target.closest('button')) return; drag = { x: e.clientX, l: s.scrollLeft }; s.classList.add('drag'); });
    window.addEventListener('mousemove', e => { if (drag) s.scrollLeft = drag.l - (e.clientX - drag.x); });
    window.addEventListener('mouseup', () => { if (!drag) return; drag = null; s.classList.remove('drag'); cxGoSlide(Math.round(s.scrollLeft / s.clientWidth), true); });
  }
  function cxNav(d) {
    const n = cx.list.length, i = (cx.list.indexOf(cx.id) + d + n) % n; cx.id = cx.list[i];
    const f = FD(cx.id); if (f.forms && !codexForm[cx.id]) codexForm[cx.id] = Object.keys(f.forms)[0];
    cxRender();
  }
  function cxZoom() {
    const im = $('.cxd-img > img'); if (!im) return;
    const ov = document.createElement('div');
    ov.className = 'cx-zoom';
    ov.innerHTML = `<img class="${im.classList.contains('fb') ? 'fb' : ''}" src="${im.currentSrc || im.src}" alt="">`;
    const key = e => {
      if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.stopPropagation(); if (e.key === 'Escape') close();
    };
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
    ov.addEventListener('click', close);
    document.addEventListener('keydown', key, true);
    document.body.appendChild(ov);
  }
  let mgrBound = false;
  function bindMgr() {
    if (mgrBound) return; mgrBound = true;
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-ui="mgrSave"],[data-ui="mgrEdit"]'); if (!el) return;
      if (el.dataset.ui === 'mgrEdit') { mgrEdit = true; refresh(); return; }
      const v = ($('#mgrInput') ? $('#mgrInput').value : '').trim().slice(0, 12);
      if (!v) { toast('닉네임을 입력해 주세요.', 'warn'); return; }
      setMgr(v); mgrEdit = false; toast(`${v} 감독님, 환영합니다!`, 'good'); refresh();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'mgrInput') { const b = document.querySelector('[data-ui="mgrSave"]'); if (b) b.click(); } });
  }
  /* ---------- 공통 ---------- */
  /* ---------- 내비게이션: 데스크톱 상단 탭 / 모바일 하단 탭바 + 전체 메뉴 시트 ---------- */
  const NAV_SVG = {
    select: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
    league: '<path d="M3 20h18M5 20v-7h4v7M10 20V6h4v14M15 20v-9h4v9"/>',
    club: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
    market: '<path d="M4 8h13l-3-3m3 3-3 3M20 16H7l3-3m-3 3 3 3"/>',
    codex: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
    tactics: '<circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>',
    match: '<path d="M8 5.5v13l10.5-6.5z"/>',
    duel: '<path d="M4 4l7 7m0 0 2 2m-2-2-3 3m5-1 3 3M20 4l-7 7m0 0-2 2m2-2 3 3m-5-1-3 3"/><circle cx="12" cy="12" r="9.5" opacity=".35"/>',
    data: '<path d="M4 4v16h16"/><path d="M8 15l3-4 3 2 5-6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 3 3m9-4h4v1a3 3 0 0 1-3 3M12 13v4m-4 3h8"/>',
    story: '<circle cx="12" cy="12" r="8"/><path d="M12 4c-3 3-3 13 0 16M12 4c3 3 3 13 0 16M4 12h16"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'
  };
  const navIco = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${NAV_SVG[k] || NAV_SVG.more}</svg>`;
  const TAB_MAIN = ['league', 'duel', 'club', 'tactics', 'match'];
  const TAB_LABEL = { league: '리그', duel: '2대2', club: '구단', tactics: '전술', match: '경기장' };
  function syncTabs(v) {
    const more = document.getElementById('tabMore');
    if (more) more.classList.toggle('on', !TAB_MAIN.includes(v));
    const sh = document.getElementById('navSheet'); if (sh) sh.hidden = true;
    if (more) more.setAttribute('aria-expanded', 'false');
  }
  function layoutShell() {
    if (document.getElementById('navBar')) return;
    const nav = document.getElementById('nav');
    if (!nav) return;
    const header = nav.closest('header') || nav.parentElement;

    const bar = document.createElement('nav');
    bar.id = 'navBar';
    bar.className = 'nav-bar';
    bar.setAttribute('aria-label', '메뉴');
    if (header && header.parentElement) header.parentElement.insertBefore(bar, header.nextSibling);
    else nav.parentElement.insertBefore(bar, nav.nextSibling);
    bar.appendChild(nav);

    const status = header && header.querySelector('.status');
    if (status && !header.querySelector('.top-tools')) {
      const tools = document.createElement('div');
      tools.className = 'top-tools';
      ['soundBtn', 'volume'].forEach(id => { const el = document.getElementById(id); if (el) tools.appendChild(el); });
      const rs = status.querySelector('[data-act="reset"]'); if (rs) tools.appendChild(rs);
      header.appendChild(tools);
    }

    const keys = Object.keys(CONFIG.nav), main = TAB_MAIN.filter(k => keys.includes(k));
    const tab = document.createElement('nav');
    tab.id = 'tabBar'; tab.className = 'tab-bar'; tab.setAttribute('aria-label', '주 메뉴');
    tab.innerHTML = main.map(k => `<button class="nav-btn tab-btn" data-act="nav" data-view="${k}">${navIco(k)}<span>${TAB_LABEL[k] || CONFIG.nav[k]}</span></button>`).join('')
      + `<button class="tab-btn tab-more" id="tabMore" aria-haspopup="dialog" aria-expanded="false">${navIco('more')}<span>더보기</span></button>`;

    const sheet = document.createElement('div');
    sheet.id = 'navSheet'; sheet.className = 'nav-sheet'; sheet.hidden = true;
    sheet.innerHTML = `<div class="nav-sheet-bg"></div><div class="nav-sheet-box" role="dialog" aria-label="전체 메뉴"><i class="nav-sheet-grip"></i><div class="nav-sheet-grid">${keys.map(k => `<button class="nav-btn sheet-btn" data-act="nav" data-view="${k}">${navIco(k)}<span>${CONFIG.nav[k]}</span></button>`).join('')}</div></div>`;
    document.body.append(tab, sheet);

    const more = tab.querySelector('#tabMore');
    const setOpen = on => { sheet.hidden = !on; more.setAttribute('aria-expanded', on ? 'true' : 'false'); };
    more.addEventListener('click', e => { e.stopPropagation(); setOpen(sheet.hidden); });
    sheet.addEventListener('click', e => { if (e.target.closest('.nav-btn') || e.target.classList.contains('nav-sheet-bg')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) setOpen(false); });
    tab.addEventListener('click', e => { if (e.target.closest('.nav-btn')) setOpen(false); });
  }

  /* 인터랙티브 보강: 포인터 스포트라이트(.glass) · 탭 햅틱 · 모바일 키보드/주소창 대응 */
  function initFx() {
    if (document.documentElement.dataset.fx) return;
    document.documentElement.dataset.fx = '1';
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) {
      let raf = 0, tx = null, ex = 0, ey = 0;
      document.addEventListener('pointermove', e => {
        tx = e.target.closest && e.target.closest('.glass'); ex = e.clientX; ey = e.clientY;
        if (!tx || raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0; if (!tx) return;
          const r = tx.getBoundingClientRect();
          tx.style.setProperty('--mx', (ex - r.left) + 'px'); tx.style.setProperty('--my', (ey - r.top) + 'px');
        });
      }, { passive: true });
    }
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && e.target.closest('.tab-btn, .sheet-btn, .btn.primary') && navigator.vibrate) navigator.vibrate(6);
    }, { passive: true });
    const vv = window.visualViewport, root = document.documentElement;
    const sync = () => { root.style.setProperty('--vh', (vv ? vv.height : innerHeight) * .01 + 'px'); root.classList.toggle('kbd', !!vv && innerHeight - vv.height > 140); };
    sync(); if (vv) vv.addEventListener('resize', sync); addEventListener('orientationchange', sync);
  }

  function init() {
    initFx();
    bindMgr();
    document.addEventListener('keydown', e => { const m = $('#modal'); if (e.key === 'Escape' && m && !m.hidden && m.dataset.closable) closeModal(); });
    $('#brandTitle').textContent = CONFIG.game.title; $('#brandSub').textContent = CONFIG.game.subtitle;
    $('#nav').innerHTML = Object.keys(CONFIG.nav).map(k => `<button class="nav-btn" data-act="nav" data-view="${k}">${navIco(k)}<span>${CONFIG.nav[k]}</span></button>`).join('');
    layoutShell();
    const sp = $('#space');
    for (let i = 0; i < CONFIG.ui.starCount; i++) {
      const s = document.createElement('i'), z = Math.random() * 2 + 1;
      s.className = 'star'; s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-delay:${(Math.random() * 6).toFixed(2)}s`;
      sp.appendChild(s);
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('.btn');
      if (b) {
        const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.6, s = document.createElement('span');
        s.className = 'ripple'; s.style.cssText = `left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px;width:${d}px;height:${d}px`;
        b.appendChild(s); setTimeout(() => s.remove(), 650);
      }
      const el = e.target.closest('[data-act]');
      if (el) Game.act(el.dataset.act, el, e);
    });
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-ui]'); if (!el) return;
      const k = el.dataset.ui;
      if (k === 'cxNav') cxNav(+el.dataset.d);
      else if (k === 'cxSlide') cxGoSlide(+el.dataset.i, true);
      else if (k === 'cxZoom') cxZoom();
      else if (k === 'lgSheet') leagueSheet(el.dataset.tab);
      else if (k === 'strPresetAll') { const g = G(); g.strategy = Draft.normalizeStrategy(Draft.presetStrategy(el.dataset.p)); g.slotRole = ['auto', 'auto', 'auto']; g.slotPreset = el.dataset.p; Game.save(); refresh(); }
      else if (k === 'scout') showScout(el.dataset.id);
      else if (k === 'report') showReport();
      else if (k === 'reportRoom') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: null }); go('data'); }
      else if (k === 'reportScout') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: 'scout' }); go('data'); }
      else if (k === 'reportLast') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: 'last' }); go('data'); }
      else if (k === 'summary') showSummary();
      else if (k === 'lgMode') { LeagueHome.setMode(el.dataset.m); refresh(); }
      else if (k === 'tourEnter') { const g = G(); (g.tourSeen = g.tourSeen || {})[tourKey(g, el.dataset.k)] = 1; Game.save(); refresh(); }
      else if (k === 'scoutApply') { const g = G(), ax = el.dataset.axis, c = CONFIG.tactics.team.find(x => x.id === ax); if (c && c.options.some(o => o.id === el.dataset.to)) { g.strategy[ax] = [el.dataset.to, CONFIG.tactics.pre.level]; Draft.normalizeStrategy(g.strategy); Game.save(); closeModal(); refresh(); toast('제안을 적용했습니다'); } }
      else if (k === 'tacTab') { tacTab = el.dataset.t === 'slot' ? 'slot' : 'team'; tacPage = 0; refresh(); }
      else if (k === 'tacPage') {
        let max;
        if (tacTab === 'team') max = Math.max(1, [...new Set(CONFIG.tactics.team.map(c => c.group))].length);
        else max = Math.max(1, Math.ceil(CONFIG.tactics.categories.length / TAC_PER_PAGE));
        tacPage = Math.max(0, Math.min(max - 1, +el.dataset.p));
        refresh();
      }
    });
    document.addEventListener('click', e => { const el = e.target.closest('[data-ui]'); if (!el) return; const k = el.dataset.ui; if (k === 'newsOpen') { nw.back = false; openNews(el.dataset.id); } else if (k === 'resOpen') { nw.back = true; openNews(el.dataset.id); } else if (k === 'newsSel') { nw.id = el.dataset.id; nw.pane = 'detail'; renderNews(); } else if (k === 'newsBack') { nw.pane = 'list'; renderNews(); } else if (k === 'newsFilter') { nw.filter = el.dataset.f; nw.id = null; nw.pane = 'list'; renderNews(); } });
    document.addEventListener('keydown', e => { if ($('#modal').hidden || !$('#cxSlides')) return; if (e.key === 'ArrowLeft') cxNav(-1); else if (e.key === 'ArrowRight') cxNav(1); });
    document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('[data-input]'); if (el) Game.act(el.dataset.input, el); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && $('#modal').dataset.closable === '1') closeModal();
      if (['1', '2', '3'].includes(e.key) && view === 'match' && Game.match && Game.battleOn) Game.act('ult', { dataset: { u: Game.match.pIdx + '-' + (+e.key - 1) } });
    });
  }

  /* ---------- 달력 / 소식(뉴스·커뮤니티) ---------- */
  const NW_ICON = { preview: '🔎', draft: '🧩', result: '🏁', round: '📊', tour: '🏆', season: '📅', gossip: '💬', analysis: '🧮', interview: '🎤', feature: '📈', fan: '📣' };
  const NW_TYPE = { preview: '경기 프리뷰', draft: '밴픽 분석', result: '경기 결과', round: '리그 소식', tour: '대회 소식', season: '시즌 소식', gossip: '리그 가십', analysis: '전투 분석 칼럼', interview: '선수·감독 인터뷰', feature: '기록·조명', fan: '팬 커뮤니티' };
  const nw = { id: null, filter: 'all', back: false, pane: 'list' };
  const NW_TONE = { hype: '열광', salty: '분노', analyst: '분석', meme: '밈', rival: '라이벌', toxic: '악플', cope: '체념', cheer: '응원' };
  function calBarHTML(g) {
    const d = League.when(g), cur = d.getMonth(), st = League.stage(g);
    const M = [[1, '2월', 'a'], [2, '3월', 'a'], [3, '4월', 'a'], [4, '5월', 'a'], [5, '6월', 'm'], [6, '7월', 'b'], [7, '8월', 'b'], [8, '9월', 'b'], [9, '10월', 'b'], [10, '11월', 'w'], [11, '12월', 'o'], [0, '1월', 'o']];
    const cells = M.map(([m, l, k]) => `<i class="cal-m ${k} ${m === cur ? 'now' : ''}"><em>${l}</em></i>`).join('');
    return `<div class="cal"><div class="cal-top"><b>📅 ${League.fmtDate(d)}</b><span>${League.yearOf(g)}년 · ${st}</span></div><div class="cal-bar">${cells}</div>
      <div class="cal-leg"><span class="a">전반기 2~5월</span><span class="m">MSI 6월</span><span class="b">후반기 7~10월</span><span class="w">월즈 11월</span><span class="o">휴식 12~1월</span></div></div>`;
  }
  function unseenNews(g) { const l = g.news || []; const i = l.findIndex(n => n.id === g.newsSeen); return i < 0 ? l.length : i; }
  function newsPanelHTML() {
    const g = G(), list = (g.news || []).slice(0, 5), nu = unseenNews(g);
    const rep = g.rep || { v: 50, last: 0 };
    const repTxt = `평판 ${rep.v}${rep.last ? (rep.last > 0 ? ` (+${rep.last})` : ` (${rep.last})`) : ''}`;
    return `<div class="glass panel news-card"><div class="news-h"><h3>📰 소식</h3>${nu ? `<span class="news-new">NEW ${nu}</span>` : ''}<span class="pill" style="margin-left:auto">${repTxt}</span></div>
      ${list.length ? `<ul class="news-mini">${list.map(n => `<li data-ui="newsOpen" data-id="${n.id}"><i>${NW_ICON[n.type] || '📰'}</i><b>${n.headline}</b><small>${n.date.slice(5).replace('-', '/')} · 💬 ${n.comments.length}${n.repDelta ? ` · 평판 ${n.repDelta > 0 ? '+' : ''}${n.repDelta}` : ''}</small></li>`).join('')}</ul>` : '<p class="empty">아직 소식이 없습니다.</p>'}
      <button class="btn" data-ui="newsOpen">소식 보기</button></div>`;
  }
  function newsHTML() {
    const g = G(), all = g.news || [], list = all.filter(n => nw.filter === 'all' || n.scope === nw.filter), seenIdx = all.findIndex(n => n.id === g.newsSeen);
    if (!list.some(n => n.id === nw.id)) nw.id = list[0] && list[0].id;
    const cur = list.find(n => n.id === nw.id);
    const chips = [['all', '전체'], ['me', '내 팀'], ['league', '리그'], ['intl', '대회']].map(([k, n]) => `<button class="chip ${nw.filter === k ? 'on' : ''}" data-ui="newsFilter" data-f="${k}">${n}</button>`).join('');
    const items = list.map(n => {
      const isNew = seenIdx < 0 || all.indexOf(n) < seenIdx;
      return `<button class="nw-item ${n.id === nw.id ? 'on' : ''}" data-ui="newsSel" data-id="${n.id}"><i class="nw-ic">${NW_ICON[n.type] || '📰'}${isNew ? '<s class="nw-dot"></s>' : ''}</i><span class="nw-tx"><b>${n.hot ? '🔥 ' : ''}${n.headline}</b><small>${n.date.slice(5).replace('-', '/')} · ${NW_TYPE[n.type] || ''} · 💬 ${n.comments.length}</small></span></button>`;
    }).join('');
    let detail = '<p class="empty">표시할 소식이 없습니다.</p>';
    if (cur) {
      const cnt = {}; cur.comments.forEach(c => { cnt[c.tone] = (cnt[c.tone] || 0) + 1; });
      const mood = Object.entries(cnt).sort((x, y) => y[1] - x[1]);
      const rd = cur.repDelta ? `<span class="nw-rep ${cur.repDelta > 0 ? 'up' : 'down'}">평판 ${cur.repDelta > 0 ? '+' : ''}${cur.repDelta}</span>` : '';
      detail = `<button class="nw-back" data-ui="newsBack">‹ 목록</button>
        <article class="nw-art"><div class="nw-meta"><span class="nw-tag">${NW_ICON[cur.type] || '📰'} ${NW_TYPE[cur.type] || ''}</span>${cur.hot ? '<span class="nw-hot">HOT</span>' : ''}${rd}<time>${cur.date}</time></div>
        <h2>${cur.headline}</h2>${cur.body.map((p, i) => `<p${i ? '' : ' class="lead"'}>${p}</p>`).join('')}</article>
        <section class="nw-react"><h4>커뮤니티 반응 <em>${cur.comments.length}</em></h4>
        ${mood.length ? `<div class="nw-mood">${mood.map(([t, n]) => `<i class="t-${t}" style="flex:${n}"></i>`).join('')}</div><ul class="nw-leg">${mood.map(([t, n]) => `<li class="t-${t}"><s></s>${News.TONES[t] || '💬'} ${NW_TONE[t] || t} ${n}</li>`).join('')}</ul>` : ''}
        <ul class="cm">${cur.comments.map(c => `<li class="t-${c.tone}"><span class="cm-av">${News.TONES[c.tone] || '💬'}</span><div class="cm-bub"><header><b>${c.u}</b><span class="cm-tag">${NW_TONE[c.tone] || ''}</span><em>👍 ${c.like}</em></header><p>${c.t}</p></div></li>`).join('')}</ul></section>`;
    }
    return `<header class="nw-top"><h2>📰 소식</h2><div class="chips">${chips}</div></header>
      <div class="nw-wrap ${nw.pane === 'detail' ? 'detail' : ''}"><div class="nw-list">${items || '<p class="empty">소식이 없습니다.</p>'}</div><div class="nw-detail">${detail}</div></div>
      <footer class="nw-foot"><small>경기 전·후, 대회, 시즌 소식과 커뮤니티 반응이 자동으로 쌓입니다.</small><button class="btn primary" data-act="${nw.back ? 'resultContinue' : 'closeModal'}">${nw.back ? '계속' : '닫기'}</button></footer>`;
  }
  function renderNews() { const box = $('.modal-box.newsm'); if (box) { box.innerHTML = newsHTML(); const d = $('.nw-detail'); if (d) d.scrollTop = 0; } }
  function openNews(id) {
    const g = G(); if (!g) return; if (id) nw.id = id; nw.filter = id ? 'all' : nw.filter; nw.pane = id ? 'detail' : 'list';
    modal('', 'newsm'); renderNews();
    if (g.news && g.news[0]) { g.newsSeen = g.news[0].id; Game.save(); }
  }
  const statusHooks = [];
  function status() {
    const g = G(); if (!g) return;
    $('#seasonChip').textContent = `${League.lgOf(g).name} · ${League.yearOf(g)}년`;
    $('#phaseChip').textContent = Game.phaseLabel();
    $('#streakChip').textContent = g.streak >= 2 ? `${g.streak}연승 중` : '연승 없음';
    $('#streakChip').classList.toggle('hot', g.streak >= 2);
    statusHooks.forEach(f => f(g));
  }

  function toast(msg, type = 'info') {
    const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
    if (type === 'warn') Sound.play('error');
    $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  }
  function modal(html, cls = '', closable = true) {
    const m = $('#modal'); m.hidden = false; m.dataset.closable = closable ? '1' : '';
    m.innerHTML = `<div class="modal-bg" ${closable ? 'data-act="closeModal"' : ''}></div><div class="modal-box glass ${cls}" role="dialog" aria-modal="true">${html}</div>${closable ? '<button class="modal-x" data-act="closeModal" aria-label="닫기">✕</button>' : ''}`;
  }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  function go(v) {
    if (v) view = v;
    if (!G() && view !== 'select' && view !== 'duel') view = 'select';             // 리그를 고르기 전에는 선택 화면만 열립니다
    if (!Game.battleOn) Sound.bgm('lobby');
    $$('.nav-btn').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    syncTabs(view);
    if (view !== 'match') Arena.unmount();
    if (view !== 'draft') { selected = null; draftRole = 'all'; }
    const el = $('#view'), same = el.dataset.v === view, sy = window.scrollY;
    let html;
    try { html = views[view](); } catch (e) {
      console.error(view + ' 화면 오류:', e);
      html = `<section class="glass panel"><h3>화면 오류 (${view})</h3><p class="note">화면을 그리는 중 오류가 발생했습니다. 아래 메시지를 알려 주세요.</p><p class="note"><code>${String((e && e.message) || e).replace(/</g, '&lt;')}</code></p></section>`;
    }
    el.innerHTML = html;
    el.dataset.v = view;
    const sig = ((html.match(/(?:dc-tab|chip|tab-btn|sub-tab)[^"]*\bon\b[^>]*>/g) || []).join('|')).replace(/\s+/g, ' ');
    const swapped = same && el.dataset.sig !== undefined && el.dataset.sig !== sig;     // 같은 화면 안에서 탭·필터가 바뀐 경우
    el.dataset.sig = sig;
    el.classList.remove('swap');
    if (same) window.scrollTo(0, sy);
    else { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
    if (swapped) { void el.offsetWidth; el.classList.add('swap'); }
    if (after[view]) after[view]();
    status();
  }
  const refresh = () => go();

  /* ---------- 리그 ---------- */
  function standingsHTML() {
    const g = G(), rows = League.sorted(g), cut = CONFIG.league.playoffTeams;
    return `<table class="tbl"><thead><tr><th>순위</th><th>팀</th><th>승</th><th>무</th><th>패</th><th>점수</th><th>체력차</th></tr></thead><tbody>${rows.map((t, i) => `
      <tr class="${t.id === 'player' ? 'me' : 'clk'} ${i === cut - 1 ? 'cut' : ''}" ${t.id === 'player' ? '' : `data-act="teamInfo" data-id="${t.id}"`}><td>${i + 1}</td><td class="tn"><span class="tn-in">${teamLogo(t.name, 28)}<span>${t.name}${t.id === 'player' ? ' <small>(나)</small>' : ''}${i < CONFIG.league.intlTeams ? ' <span class="tag intl">국제</span>' : ''}</span></span></td>
      <td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td><b>${t.pts}</b></td><td class="${t.diff >= 0 ? 'pos' : 'neg'}">${t.diff > 0 ? '+' : ''}${t.diff}</td></tr>`).join('')}</tbody></table>
      <p class="note">상위 ${cut}팀이 ${CONFIG.league.playoffName}에, MSI 는 상위 ${CONFIG.league.intl.msi.teams}팀, 월드 챔피언십은 상위 ${CONFIG.league.intl.worlds.teams}팀이 진출합니다. MSI 는 ${CONFIG.league.midRound}라운드 직후 열립니다. 정렬: 점수 → 체력차 → 승수</p>`;
  }
  function bracketHTML(t) {
    const g = G();
    if (!t) return `<p class="empty">아직 열리지 않았습니다.</p>`;
    const box = m => {
      const row = id => (id == null ? `<div class="br-team bye"><span>부전승</span></div>` : `<div class="br-team ${m.winner === id ? 'win' : ''} ${m.winner != null && m.winner !== id ? 'lose' : ''} ${id === 'player' ? 'me' : 'clk'}" ${id === 'player' ? '' : `data-act="teamInfo" data-id="${id}"`}><span>${League.name(g, id)}${m.bo > 1 && m.wins && m.b != null ? ` <small>[${m.wins[id === m.a ? 0 : 1]}]</small>` : ''}${t.kind !== 'playoff' ? ` <small>${League.tag(g, id)}</small>` : ''}</span><b>${((t.groups && t.qual) || t.seeds).indexOf(id) + 1}</b></div>`);
      return `<div class="br-match">${row(m.a)}${row(m.b)}</div>`;
    };
    const cols = t.rounds.map((rd, i) => i < (t.gCount || 0) ? '' : `<div class="br-col"><h5>${League.roundName(t, i)}${rd[0] && rd[0].bo > 1 ? ' BO' + rd[0].bo : ''}</h5>${rd.map(box).join('')}</div>`).join('');
    const champ = t.champion ? `<div class="br-col"><h5>우승</h5><div class="br-champ ${t.champion === 'player' ? 'me' : ''}">🏆 ${League.name(g, t.champion)}</div></div>` : '';
    const rule = t.rule ? `<p class="rule">특수 규칙 · <b>${t.rule.name}</b> — ${t.rule.desc}</p>` : '';
    const grp = t.groups ? `<div class="grp-grid">${League.groupTable(t).map((rows, gi) => `<div class="grp-box"><h5>${String.fromCharCode(65 + gi)}조</h5><table class="tbl"><thead><tr><th>팀</th><th>승</th><th>패</th><th>체력차</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.id === 'player' ? 'me' : 'clk'} ${i === 1 ? 'cut' : ''}" ${r.id === 'player' ? '' : `data-act="teamInfo" data-id="${r.id}"`}><td class="tn">${League.name(g, r.id)} <small>${League.tag(g, r.id)}</small></td><td>${r.w}</td><td>${r.l}</td><td class="${r.diff >= 0 ? 'pos' : 'neg'}">${r.diff > 0 ? '+' : ''}${r.diff}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div><p class="note">조 상위 2팀이 토너먼트에 진출합니다. 정렬: 승수 → 체력차</p>` : '';
    return `${rule}${grp}<div class="bracket">${cols}${champ}</div>`;
  }
  function opponentHTML() {
    const o = Game.opponent(); if (!o) return `<p class="empty">예정된 경기가 없습니다.</p>`;
    return `<div class="opp clk" data-ui="scout" data-id="${o.id}" title="눌러서 상대 분석과 전술 추천 보기"><h3>${o.label}</h3>
      <div class="opp-name">${o.name}${o.rank ? `<small>리그 ${o.rank}위</small>` : ''}</div>
      <p class="note">주력 파이터 (밴픽에서 자주 선택)</p>
      <div class="opp-line">${o.fav.map(id => mini(FD(id))).join('')}</div>
      <p class="ob-hint">🔍 눌러서 분석 · 추천 전술 보기</p></div>`;
  }
  function scoutBody(id, inModal) {
    const g = G(), a = Scout.analyze(g, id); if (!a) return '';
    const gp = a.power.gap, cls = gp == null || gp === 0 ? '' : gp > 0 ? 'up' : 'dn';
    const gapTxt = gp == null ? '비교 정보 없음' : gp > 0 ? `우리가 평균 ${gp} 앞섬` : gp < 0 ? `우리가 평균 ${-gp} 뒤짐` : '비슷함';
    const share = gp == null ? 50 : Math.max(8, Math.min(92, Math.round(a.power.me / (a.power.me + a.power.opp) * 100)));
    const st = k => a.strat.find(x => x.key === k), chips = (l, c) => l.length ? l.map(x => `<span class="ob-chip ${c}">${x.icon} ${x.name}</span>`).join('') : '<span class="ob-chip">뚜렷하지 않음</span>';
    const prosHtml = a.pros.length ? a.pros.map(r => `<li><em class="ob-gr" data-g="${r.grade}">${r.grade}</em><div><b>${r.p.nick}</b><span>${r.role} · ${r.style}${r.engage ? ' · ' + r.engage : ''}</span></div></li>`).join('') : '<li class="ob-none">선수 정보가 없습니다.</li>';
    const recHtml = a.rec.length ? a.rec.map((r, i) => `<article class="ob-rec ${i === 0 ? 'top' : ''}"><header><div>${i === 0 ? '<span class="ob-badge">제안</span>' : ''}<b>${r.cat}: ${r.fromName} → ${r.toName}</b></div><button class="btn small ${i === 0 ? 'primary' : 'ghost'}" data-ui="scoutApply" data-axis="${r.axis}" data-to="${r.to}">적용</button></header><p>${r.why}</p></article>`).join('') : '<p class="ob-none">지금 설정을 그대로 유지해도 좋습니다.</p>';
    const AN = CONFIG.scout.analyst, anLine = AN.lines[Math.floor(Math.random() * AN.lines.length)];
    const anHtml = inModal ? `<aside class="ob-an"><p class="ob-an-say">${anLine}</p>${Report.photoImg('scout', Math.floor(Math.random() * 1000), AN.name || '분석 담당관', true)}</aside>` : '';
    const mu = a.matchup, nm = ids => ids.map(i => FD(i).name).join('·');
    const muHtml = mu.notes.length || mu.swaps.length ? `<section class="ob-sec"><h4>조합·스킬 상성</h4><p class="note">우리 주력(${nm(mu.mine)}) 대 상대 주력(${nm(mu.theirs)}) 기준</p><ul class="ob-note">${mu.notes.slice().sort((x, y) => (x.t === 'bad' ? 0 : 1) - (y.t === 'bad' ? 0 : 1)).slice(0, 5).map(n => `<li>${n.t === 'bad' ? '⚠ ' : '✔ '}${n.text}</li>`).join('')}</ul>${mu.swaps.map(s => `<p class="ob-hint">픽 제안 — ${FD(s.out).name} 대신 <b>${FD(s.in).name}</b>: ${s.why.join(' · ')}</p>`).join('')}</section>` : '';
    const banHtml = a.banWhy.length ? a.banWhy.map(x => `<div class="ob-ban">${mini(FD(x.id))}<p>${x.why.slice(0, 2).join(' · ')}</p></div>`).join('') : `<div class="ob-ban">${a.bans.map(id => mini(FD(id))).join('')}<p>${a.sample >= 3 ? `최근 ${a.sample}경기에서 자주 고른 파이터 기준` : '주력 파이터 기준입니다. 경기 기록이 쌓이면 더 정확해집니다.'}</p></div>`;
    return `<div class="ob-wrap">${anHtml}<div class="ob-main"><header class="ob-head">${teamLogo(a.name, 56)}<div><h3>${a.name}</h3><div class="ob-meta"><span>${a.tag}</span>${a.lv ? `<span>난이도 ${a.lv.name}</span>` : ''}${a.rank ? `<span>리그 ${a.rank}위</span>` : ''}</div></div></header>
      <div class="ob-sum">
        <div><small>전력 차이</small><b class="${cls}">${gp == null ? '-' : (gp > 0 ? '+' : '') + gp}</b><em>${gapTxt}</em></div>
        <div><small>예상 성향</small><b>${st('engage') ? st('engage').name : '-'}</b><em>${st('zone') ? st('zone').name : '-'} · 보스 ${st('boss') ? st('boss').name : '-'}</em></div>
        <div><small>조정 제안</small><b>${a.rec.length ? a.rec[0].cat : '유지'}</b><em>${a.rec.length ? a.rec[0].fromName + ' → ' + a.rec[0].toName : '현재 설정 그대로'}</em></div>
      </div>
      <div class="ob-gauge"><i style="width:${share}%"></i></div><div class="ob-gl"><span>우리</span><span>상대</span></div>
      ${a.notes.length ? `<ul class="ob-note">${a.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}
      <section class="ob-sec"><h4>예상 운영 방식</h4><ul class="ob-strat">${a.strat.map(x => `<li title="${x.desc}"><small>${x.cat}</small><b>${x.name}</b></li>`).join('')}</ul></section>
      <section class="ob-sec"><h4>선수단</h4><ul class="ob-pros">${prosHtml}</ul><div class="ob-skill"><span>강점</span>${chips(a.skill.strong, 'good')}</div><div class="ob-skill"><span>약점</span>${chips(a.skill.weak, 'bad')}</div></section>
      ${muHtml}
      <section class="ob-sec"><h4>밴 추천</h4>${banHtml}</section>
      <section class="ob-sec"><h4>추천 전술</h4>${recHtml}</section>
      ${inModal ? '<div class="modal-actions"><button class="btn ghost" data-ui="reportScout">리포트 룸에서 보기</button><button class="btn" data-act="closeModal">닫기</button></div>' : ''}</div></div>`;
  }
  function showScout(id) { const h = scoutBody(id, true); if (h) modal(h, 'tm-box ob-box'); }
  function showTeam(id) {
    const g = G(), t = League.team(g, id); if (!t || !t.name) return;
    const all = League.sorted(g), ri = all.findIndex(x => x.id === id), s = all[ri], lv = CONFIG.ai.levels[t.level || League.lgOf(g).diff];
    const pros = (t.pros || []).map(pid => Pros.get(g, pid)).filter(Boolean);
    modal(`<div class="tm-head"><h3>${t.name}</h3><small>${League.tag(g, id)}${lv ? ' · 난이도 ' + lv.name : ''}${s ? ` · ${ri + 1}위 · ${s.w}승 ${s.d}무 ${s.l}패 · ${s.pts}점` : ''}</small></div>
      <div class="opp-line">${(t.fav || []).map(f => FD(f)).filter(Boolean).map(f => mini(f)).join('')}</div>
      <div class="pro-list">${pros.length ? pros.map((p, i) => `<small class="tm-pick">${i + 1}픽</small>${ProUI.card(p, '', { front: true })}`).join('') : '<p class="empty">선수 정보가 없습니다.</p>'}</div>
      <div class="modal-actions"><button class="btn" data-act="closeModal">닫기</button></div>`, 'tm-box');
  }
  const TOUR_KINDS = ['msi', 'playoff', 'worlds'];
  const tourKey = (g, k) => `${g.season || 1}:${k}`;
  const tourSeen = (g, k) => !!(g.tourSeen && g.tourSeen[tourKey(g, k)]);
  /* 대회 진행 경로: 조별리그 → 토너먼트 라운드 (사다리는 라운드 이름 그대로) */
  function tourPath(k, t) {
    const bo = size => (CONFIG.league.bestOf[k] || {})[size] || 1, rn = z => CONFIG.league.roundNames[z] || z + '강', tag = n => (n > 1 ? 'BO' + n : '단판');
    if (t.ladder) return t.names.map((n, i, a) => ({ n, sub: tag(bo(i === a.length - 1 ? 2 : 4)) }));
    const out = t.groups ? [{ n: '조별리그', sub: `${t.groups.length}개 조 · 리그전` }] : [];
    for (let z = t.groups ? 1 << Math.ceil(Math.log2(t.groups.length * 2)) : t.rounds[0].length * 2; z >= 2; z /= 2) out.push({ n: rn(z), sub: tag(bo(z)) });
    return out;
  }
  function tourIntroHTML(k) {
    const g = G(), t = g[k], I = (CONFIG.tourIntro || {})[k] || {}, name = I.name || (k === 'playoff' ? CONFIG.league.playoffName : t.name), mine = t.seeds.includes('player');
    const path = tourPath(k, t), seed = t.seeds.indexOf('player') + 1;
    const start = !mine ? -1 : t.ladder ? Math.max(0, t.seeds.length - 1 - seed) : 0;
    const desc = I.desc || (t.groups ? `${t.seeds.length}개 팀이 ${t.groups.length}개 조로 나뉘어 겨루고, 조 상위 2팀이 토너먼트에 오릅니다.` : t.ladder ? '4·5위가 와일드카드전을 치르고, 승자가 3위·2위를 차례로 넘어 1위가 기다리는 결승에 오릅니다.' : '');
    const way = t.groups ? `${t.groups.length}<small>개 조 → ${1 << Math.ceil(Math.log2(t.groups.length * 2))}강</small>` : t.ladder ? `${t.seeds.length}<small>팀 사다리</small>` : `${t.rounds[0].length * 2}<small>강 토너먼트</small>`;
    let me = '';
    if (mine && t.groups) {
      const gi = t.groups.findIndex(x => x.includes('player'));
      me = `<div class="ti2-me"><b>${String.fromCharCode(65 + gi)}조 배정</b> — 같은 조에서 만나는 팀<ul class="ti2-teams">${t.groups[gi].map(id => `<li class="${id === 'player' ? 'me' : ''}">${League.name(g, id)} <small>${League.tag(g, id)}</small></li>`).join('')}</ul></div>`;
    } else if (mine && t.ladder) me = `<div class="ti2-me"><b>정규시즌 ${seed}위</b> — ${seed === 1 ? '결승에서 대기합니다' : `${path[start].n}부터 출전합니다`}</div>`;
    else if (mine) me = `<div class="ti2-me"><b>시드 ${seed}번</b>으로 출전합니다</div>`;
    else me = `<div class="ti2-me">내 팀은 출전하지 않습니다. 대진표만 볼 수 있습니다.</div>`;
    return `<div class="ti2" data-k="${k}">
      <div class="ti2-art">${I.img ? `<img src="${I.img}" alt="" onerror="this.remove()">` : ''}</div>
      <div class="ti2-body">
        <span class="ti2-tag">${League.yearOf(g)} 시즌</span>
        <h2>${I.title || name + ' 개최!'}</h2>${desc ? `<p>${desc}</p>` : ''}
        <ol class="ti2-path">${path.map((p, i) => `<li class="${i === start ? 'on' : ''}"><b>${p.n}</b><small>${p.sub}</small></li>`).join('')}</ol>
        <dl class="ti-meta"><div><dt>참가 팀</dt><dd>${t.seeds.length}<small>팀</small></dd></div><div><dt>방식</dt><dd>${way}</dd></div><div><dt>내 팀</dt><dd class="${mine ? 'on' : ''}">${mine ? '출전' : '미출전'}</dd></div></dl>
        ${me}
        <div class="ti2-act"><button class="btn primary big ti-go" data-ui="tourEnter" data-k="${k}">${name} ${mine ? '참가' : '입장'}<span>→</span></button><button class="btn ghost" data-act="leagueTab" data-tab="season">정규시즌 보기</button></div>
      </div></div>`;
  }
  const views = {};
  views.league = () => {
    const g = G(), h = Game.hero();
    if (TOUR_KINDS.includes(g.phase) && g[g.phase] && !tourSeen(g, g.phase) && introAuto !== tourKey(g, g.phase)) { leagueTab = g.phase; introAuto = tourKey(g, g.phase); }
    if (leagueTab !== 'season' && g[leagueTab] && !tourSeen(g, leagueTab)) return `<section class="ti-stage">${tourIntroHTML(leagueTab)}</section>`;
    return LeagueHome.html(g, h, { teamLogo, unseen: unseenNews, bracket: bracketHTML, path: tourPath });
  };

  /* 순위·기록 시트 (리그 메인의 바로가기에서 열림) */
  function leagueSheet(tab) {
    const g = G(), tabs = [['season', '정규시즌'], ['msi', 'MSI'], ['playoff', CONFIG.league.playoffName], ['worlds', '월드 챔피언십'], ['log', '최근 경기']];
    const log = g.league.playerLog.slice(-20).reverse().map(r => `<li class="${r.won ? 'w' : r.draw ? 'd' : 'l'}"><span>${r.tag}</span><b>${r.won ? '승' : r.draw ? '무' : '패'}</b><em>${r.opp}</em><small>${r.reward ? '+' + r.reward : ''}</small></li>`).join('');
    const body = tab === 'season' ? standingsHTML() : tab === 'log' ? (log ? `<ul class="results">${log}</ul>` : '<p class="empty">아직 경기 기록이 없습니다.</p>') : bracketHTML(g[tab]);
    const html = `<div class="lgs"><div class="lgs-tabs">${tabs.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-ui="lgSheet" data-tab="${k}">${n}</button>`).join('')}</div><div class="lgs-body">${body}</div></div>`;
    if ($('.lgs')) $('.lgs').outerHTML = html; else modal(html, 'lg-sheet');
  }

  /* ---------- 데이터 센터 (화면은 datacenter.js) ---------- */
  const dcS = { tab: 'overview', role: 'all', sort: 'wr', min: '0', fid: '', ms: 'league', lg: null, team: null, tv: 'tac' };
  const pct = x => (x * 100).toFixed(1) + '%';
  views.data = () => DataCenter.html(G(), dcS, { FD, mini, stats: statRows });

  /* ---------- 리그 선택 / 트로피 ---------- */
  const STARS = { easy: 1, normal: 2, hard: 3, master: 4 };
  const stars = d => '★'.repeat(STARS[d]) + '☆'.repeat(4 - STARS[d]);
  const trophyCount = (g, lgId, k) => (g ? g.trophies.filter(t => t.lg === lgId && (!k || t.k === k)).length : 0);
  /* 이미지 규칙: 리그 배너 img/leagues/{리그id}.png (세로 1:2 권장) · 팀 로고 img/teams/{리그id}_{01~12}.png (정사각 권장, 번호는 CONFIG.leagues[].teams 순서)
     이미지가 없으면 색상 배너/이니셜 로고로 자동 대체됩니다. 리그id: kr cn eu na sea jp */
  const IMG = { league: id => `img/leagues/${id}.png`, team: (id, i) => `img/teams/${id}_${String(i + 1).padStart(2, '0')}.png` };
  const mgrKey = 'cosmic_manager';
  const mgr = () => { try { return localStorage.getItem(mgrKey) || ''; } catch (e) { return ''; } };
  const setMgr = v => { try { localStorage.setItem(mgrKey, v); } catch (e) { /* noop */ } };
  let mgrEdit = false;
  const abbr = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
  const logoHTML = (l, i) => `<span class="logo-b" style="--c:${l.color}"><i>${abbr(l.teams[i])}</i><img src="${IMG.team(l.id, i)}" alt="" onerror="this.remove()"></span>`;
  /* 팀 이름 → 로고(이미지 없으면 이니셜). 내 팀은 baseTeam 으로 찾고, 현재 리그를 먼저 찾습니다 */
  const teamLogo = (name, size = 36) => {
    const g = G(), nm = g && name === g.teamName && g.baseTeam ? g.baseTeam : name;
    const lg = CONFIG.leagues.find(l => g && l.id === g.leagueId && l.teams.includes(nm)) || CONFIG.leagues.find(l => l.teams.includes(nm));
    if (!lg) return '';
    return `<span class="team-logo" style="--c:${lg.color};--s:${size}px"><i>${abbr(nm)}</i><img src="${IMG.team(lg.id, lg.teams.indexOf(nm))}" alt="" onerror="this.remove()"></span>`;
  };
  const bannerHTML = l => `<div class="lgm-art" style="--c:${l.color}"><img src="${IMG.league(l.id)}" alt="" onerror="this.remove()"><span class="lgm-code">${l.short}</span><span class="lgm-vname">${l.name} 리그</span></div>`;

  function openLeague(id) {
    if (!mgr()) { toast('먼저 감독 닉네임을 정해 주세요.', 'warn'); return; }
    const l = CONFIG.leagues.find(x => x.id === id); if (!l) return; selLg = id;
    const g = G(), locked = !!g && g.phase !== 'seasonEnd';
    if (!g && !Club.startAllowed(id)) { toast('처음에는 입문 리그(' + CONFIG.club.startLeagues.map(x => CONFIG.leagues.find(y => y.id === x).short).join('·') + ')에서만 시작할 수 있습니다. 성적과 선수단을 갖춰 승격하세요.', 'warn'); return; }
    const endPhase = !!g && g.phase === 'seasonEnd', sc = endPhase ? Scout.ensure(g) : null, mv = endPhase ? Club.moveCheck(g, l.id) : null;
    const teams = l.teams.map((n, i) => {
      const ok = !locked && Scout.allowed(g, l.id, n) && (!mv || mv.ok), offered = !!(sc && sc.offers.some(o => o.lg === l.id && o.team === n)), cur = !!g && l.id === g.leagueId && n === g.baseTeam;
      return `<button class="lgm-team ${offered ? 'offered' : ''}" data-act="selTeam" data-i="${i}" ${ok ? '' : 'disabled'}>${logoHTML(l, i)}<b>${n}</b>${offered ? '<em class="lgm-offer">📨 제안</em>' : cur ? '<em class="lgm-offer">현재 팀</em>' : ''}</button>`;
    }).join('');
    modal(`<div class="lgm-wrap" style="--c:${l.color}"><aside class="lgm-banner">${bannerHTML(l)}</aside>
      <div class="lgm-main"><header><div><small>${l.short} · 난이도 ${CONFIG.ai.levels[l.diff].name} <i>${stars(l.diff)}</i></small><h2>${l.name} 리그</h2></div><p>${l.desc}</p></header>
        <h4 class="lgm-h">감독을 맡을 팀을 선택하세요 <em>${mgr()} 감독</em></h4>
        ${mv && mv.kind === 'up' ? `<ul class="mv-list">${mv.rows.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✔' : '✖'} ${r.txt}</li>`).join('')}</ul>` : ''}${locked ? `<p class="lgm-lock">🔒 진행 중인 시즌이 끝나야 새 팀을 맡을 수 있습니다.</p>` : endPhase ? `<p class="lgm-lock">📨 스카웃 제안이 온 팀과 현재 팀만 선택할 수 있습니다.</p>` : ''}
        <div class="lgm-teams">${teams}</div>
        <footer><small>트로피와 전술 설정은 리그를 옮겨도 유지됩니다.</small><button class="btn" data-act="closeModal">닫기</button></footer></div></div>`, 'lgm', true);
  }

  views.select = () => {
    const g = G(), L = CONFIG.leagues, has = !!mgr();
    const cards = L.map(l => { const n = trophyCount(g, l.id);
      return `<button class="lg-card ${has && (g || Club.startAllowed(l.id)) ? '' : 'dis'}" style="--c:${l.color}" data-act="selLeague" data-id="${l.id}"><span class="lg-bg"><img src="${IMG.league(l.id)}" alt="" onerror="this.remove()"></span><span class="lg-short">${l.short}</span><b>${l.name} 리그</b>
        <small>난이도 ${CONFIG.ai.levels[l.diff].name} <i>${stars(l.diff)}</i></small><em>${l.desc}${!g && !Club.startAllowed(l.id) ? ' 🔒 승격으로만 진입' : ''}</em>${n ? `<span class="lg-tr">🏆 ${n}</span>` : ''}</button>`; }).join('');
    const locked = !!g && g.phase !== 'seasonEnd';
    const lockNote = locked ? `<div class="glass panel lock-note">🔒 <b>${League.lgOf(g).name} 리그 ${League.yearOf(g)}년 시즌</b> 진행 중 (${League.stage(g)}) — 시즌이 끝나야 다른 리그로 이동할 수 있습니다.</div>` : '';
    const endNote = g && g.phase === 'seasonEnd' ? `<div class="glass panel lock-note">📨 <b>시즌 종료</b> — 스카웃 제안이 온 팀 또는 현재 팀만 선택할 수 있습니다. <button class="btn small" data-act="advance">스카웃 제안 보기</button></div>` : '';
    const cur = g ? `<div class="glass panel cur-run"><div>현재 진행 <b>${League.lgOf(g).name} 리그 · ${g.teamName}</b> <small>시즌 ${g.season}</small></div><button class="btn primary" data-act="nav" data-view="league">이어서 하기</button></div>` : '';
    const nick = has && !mgrEdit
      ? `<div class="mgr-card done"><span class="mgr-ic">🎖</span><div><small>감독</small><b>${mgr()}</b></div><button class="btn small ghost" data-ui="mgrEdit">닉네임 변경</button></div>`
      : `<div class="mgr-card"><span class="mgr-ic">🎖</span><div><small>${has ? '닉네임 변경' : '처음 오셨군요! 감독 닉네임을 정해 주세요'}</small>
          <input id="mgrInput" class="mgr-input" maxlength="12" placeholder="감독 닉네임 (최대 12자)" value="${mgr()}" data-ui="mgr"></div><button class="btn primary" data-ui="mgrSave">감독 등록</button></div>`;
    return `<section class="select-view"><div class="glass panel team-head"><div><h2>${CONFIG.game.title}</h2><p>감독이 되어 6개 리그에 도전하세요. 리그를 고르면 배너와 함께 팀 목록이 열립니다. 리그 우승 · MSI · 월드 챔피언십 트로피를 모두 모아 보세요.</p></div></div>
      ${nick}${lockNote}${endNote}${cur}<h3 class="lg-title">${has ? '도전할 리그를 선택하세요' : '닉네임을 등록하면 리그를 선택할 수 있습니다'}</h3><div class="lg-grid">${cards}</div></section>`;
  };

  /* ---------- 트로피 전시관 ---------- */
  views.story = () => Story.html();
  views.trophy = () => {
    const g = G(), T = CONFIG.trophies, kinds = ['league', 'msi', 'worlds'], cnt = k => g.trophies.filter(t => t.k === k).length;
    const img = (k, sc, own) => { const z = TrophyArt.size(k); return `<img class="px ${own ? '' : 'lockd'}" src="${TrophyArt.url(k)}" alt="" style="width:${z.w * sc}px;height:${z.h * sc}px">`; };
    const last = k => { const l = g.trophies.filter(t => t.k === k).slice(-1)[0]; return l ? `최근 시즌 ${l.season} · ${l.team}` : '아직 도전 중'; };
    const pedestal = k => { const n = cnt(k); return `<div class="hall-ped ${k} ${n ? 'own' : ''}"><div class="hall-spot"></div><div class="hall-item">${img(k, 7, n)}${n ? '<i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i>' : ''}</div>
      <div class="hall-base"><b>${T[k].name}</b><strong>× ${n}</strong><small>${last(k)}</small></div></div>`; };
    const shelf = CONFIG.leagues.map(l => `<div class="shelf" style="--c:${l.color}"><div class="shelf-h"><b>${l.name}</b><small>${l.short}</small></div><div class="shelf-row">${kinds.map(k => {
      const list = g.trophies.filter(t => t.lg === l.id && t.k === k), n = list.length;
      return `<div class="case ${n ? 'own' : ''}" title="${n ? list.map(t => '시즌 ' + t.season + ' · ' + t.team).join('\n') : T[k].name + ' (미획득)'}">${img(k, 2.4, n)}${n > 1 ? `<span class="case-n">×${n}</span>` : ''}</div>`; }).join('')}</div><div class="shelf-board"></div></div>`).join('');
    const recent = g.trophies.slice(-8).reverse().map(t => `<li><b>${T[t.k].icon} ${T[t.k].name}</b><em>${CONFIG.leagues.find(l => l.id === t.lg).name} 리그 · ${t.team}</em><small>시즌 ${t.season}</small></li>`).join('');
    return `<section class="trophy-view"><div class="glass panel team-head"><div><h2>🏛 ${mgr() ? mgr() + ' 감독의 ' : ''}트로피 전시관</h2><p>우승할 때마다 전시관에 트로피가 놓입니다. 리그 우승 → MSI → 월드 챔피언십 순으로 더 웅장해집니다.</p></div></div>
      <div class="hall"><div class="hall-floor"></div>${kinds.map(pedestal).join('')}</div>
      <div class="glass panel"><h3>리그별 전시장</h3><div class="shelves">${shelf}</div></div>
      <div class="glass panel"><h3>최근 획득</h3>${recent ? `<ul class="tr-list">${recent}</ul>` : '<p class="empty">아직 획득한 트로피가 없습니다.</p>'}</div></section>`;
  };

  /* ---------- 전술 (팀 전략 + 1·2·3픽 슬롯) — 슬라이드·2개씩 컴팩트 ---------- */
  let tacTab = 'team', tacPage = 0;   // tacTab: 'team' | 'slot'
  const TAC_PER_PAGE = 2;

  const tacRow = (cat, id, lv, a) => {
    const T = CONFIG.tactics, neutral = id === cat.neutral, opt = cat.options.find(o => o.id === id) || cat.options[0];
    const meter = true ? '' : `<div class="tac-meter ${neutral ? 'off' : ''}"><span class="lab">정도</span><input type="range" min="1" max="${T.maxLevel}" value="${lv}" data-input="${a.lv}" ${a.attr} data-cat="${cat.id}" ${neutral ? 'disabled' : ''}><span class="val">${neutral ? '–' : lv}</span></div>`;
    return `<article class="tac-card">
      <div class="tac-card-top"><h4>${cat.name}<span class="cur">${opt.name}</span></h4></div>
      <div class="tac-opts">${cat.options.map(o => `<button class="tac-opt ${o.id === id ? 'on' : ''}" data-act="${a.opt}" ${a.attr} data-cat="${cat.id}" data-id="${o.id}" title="${o.desc || ''}">${o.name}</button>`).join('')}</div>
      ${meter}<p class="tac-desc" title="${opt.desc || ''}">${opt.desc || ''}</p>
    </article>`;
  };

  function tacPageCount(list) { return Math.max(1, Math.ceil(list.length / TAC_PER_PAGE)); }
  function tacSlice(list, page) {
    const max = tacPageCount(list);
    const p = Math.max(0, Math.min(max - 1, page | 0));
    return { page: p, max, items: list.slice(p * TAC_PER_PAGE, p * TAC_PER_PAGE + TAC_PER_PAGE) };
  }

  views.tactics = () => {
    const g = G(), T = CONFIG.tactics;
    if (!g.slotTactics || g.slotTactics.length !== 3) g.slotTactics = Draft.neutralSlots();
    const S = g.strategy;
    const slot = Math.max(0, Math.min(2, tacSlot | 0));
    const tac = g.slotTactics[slot];
    const presets = Object.entries(Draft.strategyPresets).map(([id, p]) =>
      `<button class="btn small ghost" data-ui="strPresetAll" data-p="${id}" title="${p.desc}">${p.name}</button>`).join('');

    const teamCats = T.team.filter(c => T.pre.team.includes(c.id)), teamGroups = [...new Set(teamCats.map(c => c.group))];
    const slotCats = T.categories.filter(c => T.pre.slot.includes(c.id));
    let page, max, items, groupLabel = '';

    if (tacTab === 'team') {
      max = Math.max(1, teamGroups.length);
      page = Math.max(0, Math.min(max - 1, tacPage | 0));
      tacPage = page;
      groupLabel = teamGroups[page];
      items = teamCats.filter(c => c.group === groupLabel);
    } else {
      page = 0; max = 1; items = slotCats;
    }

    const lineup = g.club && typeof Club !== 'undefined' ? Club.lineup(g) : [], roleOf = (g.slotRole || [])[slot] || 'auto';
    const slotHint = roleOf === 'auto' ? '픽한 파이터에 맞춰 경기 시작 때 자동으로 정해집니다.' : roleOf === 'custom' ? '직접 설정한 값입니다.' : (T.roles.find(r => r.id === roleOf) || {}).desc || '';
    const slotBtns = [0, 1, 2].map(i =>
      `<button class="tac-slot-btn ${i === slot ? 'on' : ''}" data-act="tacSlot" data-slot="${i}"><span class="n">${i + 1}</span>${lineup[i] ? lineup[i].nick : (i + 1) + '번'}</button>`).join('');
    const roleBtns = [{ id: 'auto', name: '자동', desc: '픽한 파이터에 맞춰 자동 결정' }, ...T.roles].map(r =>
      `<button class="${roleOf === r.id ? 'on' : ''}" data-act="tacRole" data-slot="${slot}" data-role="${r.id}" title="${r.desc}">${r.name}</button>`).join('');
    const groupTabs = teamGroups.length < 2 ? '' : teamGroups.map((gr, i) =>
      `<button class="${i === page ? 'on' : ''}" data-ui="tacPage" data-p="${i}">${gr}</button>`).join('');

    let body;
    if (tacTab === 'team') {
      const rows = items.map(cat => tacRow(cat, S[cat.id][0], S[cat.id][1], { opt: 'strOpt', lv: 'strLv', attr: '' })).join('');
      body = `<section class="glass panel tac-panel">
        <div class="tac-toolbar">
          <div class="left"><div class="tac-subtabs">${groupTabs}</div></div>
          <div class="right tac-presets">${presets}<button class="btn small" data-act="strReset">초기화</button></div>
        </div>
        <div class="tac-body"><div class="tac-grid">${rows || '<p class="tac-empty">항목 없음</p>'}</div></div>
      </section>`;
    } else {
      const rows = items.map(cat => tacRow(cat, tac[cat.id][0], tac[cat.id][1], { opt: 'tacOpt', lv: 'tacLv', attr: `data-slot="${slot}"` })).join('');
      body = `<section class="glass panel tac-panel">
        <div class="tac-toolbar">
          <div class="left">
            <div class="tac-slots">${slotBtns}</div>
            <div class="tac-subtabs">${roleBtns}</div>
          </div>
          <div class="right"><span class="tac-hint">${slotHint}</span><button class="btn small ghost" data-act="tacReset" data-slot="${slot}">자동으로</button></div>
        </div>
        <div class="tac-body"><details class="tac-more" ${roleOf === 'custom' ? 'open' : ''}><summary>세부 조정</summary><div class="tac-grid" ${roleOf === 'auto' ? 'style="opacity:.5"' : ''}>${rows || '<p class="tac-empty">항목 없음</p>'}</div></details></div>
      </section>`;
    }

    return `<section class="tac-view">
      <div class="glass panel tac-hero"><div class="tac-hero-inner">
        <div><h2>${CONFIG.nav.tactics}</h2>
          <p>우리 팀이 어떤 성격으로 싸울지 고릅니다. 정답은 없고, 어떤 스타일이든 장단점이 함께 있습니다. 불리한 상황의 판단은 선수와 AI가 맡고, 경기 중 지시가 있으면 지시가 우선합니다.</p></div>
        <div class="tac-seg">
          <button class="${tacTab === 'team' ? 'on' : ''}" data-ui="tacTab" data-t="team">팀 성격</button>
          <button class="${tacTab === 'slot' ? 'on' : ''}" data-ui="tacTab" data-t="slot">선수 스타일</button>
        </div>
      </div></div>
      ${body}
    </section>`;
  };

  /* ---------- 파이터 도감 ---------- */
  views.codex = () => {
    const list = CONFIG.fighterOrder.map(FD).filter(f => roleFilter === 'all' || f.role === roleFilter);
    const chips = ['all', ...Object.keys(CONFIG.roles)].map(r => `<button class="chip ${roleFilter === r ? 'on' : ''}" data-act="roleFilter" data-role="${r}">${r === 'all' ? '전체' : CONFIG.roles[r].icon + ' ' + CONFIG.roles[r].name}</button>`).join('');
    const stat = Object.keys(CONFIG.status).map(k => `<span class="st-chip"><b>${CONFIG.status[k].name}</b> ${CONFIG.status[k].desc}</span>`).join('');
    return `<section class="codex-view"><div class="glass panel team-head"><div><h2>${CONFIG.nav.codex}</h2><p>전체 파이터 ${CONFIG.fighterOrder.length}명의 스탯과 스킬을 열람합니다. 카드를 누르면 상세 정보가 열립니다.</p></div></div>
      <div class="glass panel st-legend"><h4>상태이상</h4><div>${stat}</div></div>
      <div class="filter-row"><h3>파이터 ${list.length}명</h3><div class="chips">${chips}</div></div>
      <div class="cx-grid">${list.map(f => codexCard(f)).join('')}</div></section>`;
  };
  function showFighter(id) {
    const f = FD(id); if (f.forms && !codexForm[id]) codexForm[id] = Object.keys(f.forms)[0];
    cx.list = CONFIG.fighterOrder.filter(i => roleFilter === 'all' || FD(i).role === roleFilter); if (!cx.list.includes(id)) cx.list = CONFIG.fighterOrder.slice();
    cx.id = id; cx.slide = 0; cxRender();
  }
  function setCodexForm(id, form) {
    codexForm[id] = form; const f = FD(id), sk = $('#cxSkills');
    if (sk) { sk.innerHTML = skillsHTML(f); return; }
    const box = $('.modal-box .fd'); if (box) box.innerHTML = fighterDetail(f);
  }

  /* ---------- 밴픽 ---------- */
  /* 밴픽 슬롯용 프로 정보 (닉·선호 챔프·주 포지션) */
  function draftProOf(teamIdx, slot) {
    const M = Game.match, g = G(); if (!M || !g) return null;
    const tid = M.teams[teamIdx].id;
    let pid = null;
    if (tid === 'player') pid = g.club && g.club.lineup ? g.club.lineup[slot] : null;
    else {
      const tm = League.team(g, tid);
      pid = tm && tm.pros ? tm.pros[slot] : null;
    }
    if (!pid) return null;
    const p = Pros.get(g, pid); if (!p) return null;
    const favs = (p.favs || []).slice(0, 3);
    const roles = {};
    favs.forEach(id => { const f = FD(id); if (f) roles[f.role] = (roles[f.role] || 0) + 1; });
    const topRole = Object.keys(roles).sort((a, b) => roles[b] - roles[a])[0];
    const R = topRole && CONFIG.roles[topRole];
    return { nick: p.nick || '선수', favs, roleName: R ? (R.icon + ' ' + R.name) : '', grade: p.grade || '' };
  }
  let swapFrom = null;      // 밴픽 완료 후 스왑용 (슬롯 인덱스)
  const DR_ADV = Object.assign({ name: '밴픽 분석관' }, (CONFIG.draft && CONFIG.draft.advisor) || {});
  function advRender() {
    const box = $('#drAdvBody'), M = Game.match, d = Game.draft, g = G(); if (!box || !M || !d || !g) return;
    let a = null;
    try { a = Draft.analyze(g, d, M.pIdx, League.team(g, M.teams[M.pIdx].id), League.team(g, M.teams[1 - M.pIdx].id)); } catch (e) { a = null; }
    if (!a) { box.innerHTML = ''; return; }
    const nm = id => (FD(id) || {}).name || id, sp = id => `<img class="px" src="${Sprites.url(FD(id))}" alt="">`;
    const hit = c => `<div class="dr-adv-hit" data-act="draftSel" data-id="${c.id}" title="${c.why.join(' / ')}">${sp(c.id)}<div class="dr-adv-txt"><b>${nm(c.id)}</b>${c.why.slice(0, 2).join(' · ')}</div></div>`;
    const chip = c => `<span class="dr-adv-ch" data-act="draftSel" data-id="${c.id}" title="${c.why.join(' / ')}">${sp(c.id)}${nm(c.id)}</span>`;
    const stTxt = { banned: '이미 밴됨', mine: '내가 픽함', used: '사용 불가' };
    const oppHtml = a.opp ? `<section class="dr-adv-sec"><h4>상대 픽 상성</h4><div class="dr-adv-tags">${a.opp.tags.map(t => `<span class="dr-adv-tag">${t}</span>`).join('')}</div>
      ${a.opp.picks.map(p => `<div class="dr-adv-pk"><div class="dr-adv-row">${sp(p.id)}<div class="dr-adv-txt"><b>${nm(p.id)}</b>${p.notes.join(' · ')}${p.weak ? `<br><span class="dr-adv-weak">약점: ${p.weak}</span>` : ''}</div></div>${p.counters.length ? `<div class="dr-adv-fav"><span>상대하기 좋은</span>${p.counters.map(chip).join('')}</div>` : ''}</div>`).join('')}
      ${a.opp.recs.length ? `<h4>추천 카운터 (상대 조합 전체 기준)</h4>${a.opp.recs.map(hit).join('')}` : ''}</section>` : '';
    const thHtml = a.threat ? `<section class="dr-adv-sec"><h4>내 선수 주력 파이터 위협 (밴 참고)</h4>
      ${a.threat.rows.map(r => { const pr = draftProOf(M.pIdx, r.slot); return `<div class="dr-adv-pk"><p class="dr-adv-nick">${pr ? pr.nick : '선수 ' + (r.slot + 1)}</p>${r.favs.map(f => `<div class="dr-adv-fav ${f.state}"><b>${nm(f.id)}</b>${f.state !== 'ok' ? `<span>${stTxt[f.state]}</span>` : f.threats.length ? `<span>← 상성 불리</span>${f.threats.map(chip).join('')}` : '<span>뚜렷한 카운터 없음</span>'}</div>`).join('')}</div>`; }).join('')}
      ${a.threat.ban.length ? `<h4>종합 밴 추천</h4>${a.threat.ban.map(hit).join('')}` : ''}</section>` : '';
    const cbHtml = a.combo && a.combo.length ? `<section class="dr-adv-sec"><h4>현재 조합 상성</h4>${a.combo.map(n => `<div class="dr-adv-txt">${n.t === 'bad' ? '⚠ ' : '✔ '}${n.text}</div>`).join('')}</section>` : '';
    box.innerHTML = `<p class="dr-adv-say">${a.say}</p>${oppHtml || thHtml || cbHtml ? `<div class="dr-adv-cols">${thHtml}${cbHtml}${oppHtml}</div>` : ''}`;
  }

  views.draft = () => {
    const M = Game.match, d = Game.draft; if (!M || !d) return `<section class="glass panel empty-match"><h2>진행 중인 경기가 없습니다</h2><button class="btn primary" data-act="nav" data-view="league">리그로 이동</button></section>`;
    swapFrom = null;
    const proBlock = (t, i) => {
      const pr = draftProOf(t, i);
      if (!pr) return `<div class="dr-info"><span class="dr-lab">PICK ${i + 1}</span></div><div class="dr-pick"></div>`;
      const favHtml = pr.favs.map(id => { const f = FD(id); return f ? f.name : ''; }).filter(Boolean).join(', ') || '—';
      return `<div class="dr-info">
        <span class="dr-lab">PICK ${i + 1}</span>
        <span class="dr-pro">${pr.nick}${pr.grade ? ' · ' + pr.grade : ''}</span>
        <span class="dr-meta">${pr.roleName ? pr.roleName + ' 선호' : '선호 챔프'}</span>
        <span class="dr-favs">${favHtml}</span>
      </div><div class="dr-pick"></div>`;
    };
    const col = t => `<div class="dr-team t${t}" style="--tc:${CONFIG.ui.teamColors[t]}"><div class="dr-logo">${teamLogo(M.teams[t].name, 88)}</div><h3>${M.teams[t].name}${t === M.pIdx ? ' <small>(나)</small>' : ''}</h3>
      <div class="dr-slot ban" id="slot-b${t}"><span class="dr-lab">BAN</span></div>${[0, 1, 2].map(i => `<div class="dr-slot" id="slot-p${t}-${i}" data-team="${t}" data-slot="${i}">${proBlock(t, i)}</div>`).join('')}</div>`;
    const tiles = CONFIG.fighterOrder.map(id => { const f = FD(id); return `<button class="dr-tile" data-act="draftSel" data-id="${id}" data-fid="${id}" data-role="${f.role}" style="--ec:${f.color}"><img class="px" src="${Sprites.url(f)}" alt=""><b>${f.name}</b><small>${f.icon}</small><i class="dr-x"></i></button>`; }).join('');
    return `<section class="draft-view"><div class="glass panel dr-head"><div><h2>밴픽</h2><p>${M.label} · 벤 1 · 픽 3 · 번갈아 선택 (벤된 파이터는 양 팀 모두 사용 불가)${Game.draft && Game.draft.fearless && Game.draft.fearless.length ? ' · 피어리스: 앞 세트에서 나온 파이터 사용 불가' : ''}</p><p class="dr-swap-hint" id="drSwapHint" hidden>밴픽 완료 — 내 픽 슬롯을 두 번 클릭하면 순서를 바꿀 수 있습니다</p></div><div class="dr-turn" id="drTurn"></div></div>
      <div class="glass panel dr-adv"><div class="dr-adv-who"><img class="dr-adv-face" src="${DR_ADV.face || Report.photoSrc('draft', 0)}" alt="" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><span class="dr-adv-ph" hidden>🧠</span><small>${DR_ADV.name}</small></div><div class="dr-adv-body" id="drAdvBody"></div></div>
      <div class="dr-grid">${col(0)}<div class="dr-mid"><div class="chips dr-filter" id="drFilter">${['all', ...Object.keys(CONFIG.roles)].map(r => `<button class="chip ${draftRole === r ? 'on' : ''}" data-act="draftFilter" data-role="${r}">${r === 'all' ? '전체' : CONFIG.roles[r].icon + ' ' + CONFIG.roles[r].name}</button>`).join('')}</div><div class="dr-tiles-box"><div class="dr-tiles" id="drTiles">${tiles}</div><div class="dr-overlay" id="drOverlay"><button class="btn primary big" data-act="draftDone" id="drDone">경기장으로 이동</button></div></div></div>${col(1)}</div></section>`;
  };
  const draftSelected = () => selected;
  function setDraftFilter(r) {
    draftRole = r; $$('#drFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.role === r)); draftUpdate();
  }
  function draftSelect(id) {
    selected = id;
    $$('.dr-tile').forEach(b => b.classList.toggle('sel', b.dataset.fid === id));
    if (!id) { closeModal(); draftUpdate(); return; }
    const cur = Game.draft && Draft.current(Game.draft), isBan = cur && cur.type === 'ban';
    modal(`<div class="fd">${fighterDetail(FD(id))}</div>
      <div class="dr-actions"><button class="btn primary big" data-act="draftConfirm" id="drConfirm">${isBan ? '밴 확정' : '픽 확정'}</button><button class="btn big" id="drCancel">취소</button></div>`, 'dr-pop', false);
    $('#drCancel').addEventListener('click', () => draftSelect(null));
    $('#drConfirm').addEventListener('click', () => setTimeout(closeModal, 0));      // 확정 처리는 main.js 의 draftConfirm 이 담당
    draftUpdate();
  }
  function draftSwapClick(team, slot) {
    const M = Game.match, d = Game.draft;
    if (!M || !d || !d.done || team !== M.pIdx) return;
    if (swapFrom == null) {
      swapFrom = slot;
    } else if (swapFrom === slot) {
      swapFrom = null;
    } else {
      const arr = d.picks[team];
      const a = arr[swapFrom], b = arr[slot];
      if (a != null || b != null) { arr[swapFrom] = b; arr[slot] = a; }
      swapFrom = null;
    }
    draftUpdate();
  }
  function draftUpdate() {
    const M = Game.match, d = Game.draft; if (!M || !d || view !== 'draft' || !$('#drTiles')) return;
    const taken = Draft.taken(d), banned = Draft.banned(d), cur = Draft.current(d);
    $$('.dr-tile').forEach(b => {
      const id = b.dataset.fid, isBan = banned.includes(id) || !!(d.fearless && d.fearless.includes(id)), t = d.picks[0].includes(id) ? 0 : d.picks[1].includes(id) ? 1 : -1;
      b.hidden = draftRole !== 'all' && b.dataset.role !== draftRole;
      b.classList.toggle('banned', isBan); b.classList.toggle('picked', t >= 0); b.disabled = taken.includes(id) || !Game.isPlayerTurn() || d.done;
      b.style.setProperty('--pc', t >= 0 ? CONFIG.ui.teamColors[t] : 'transparent');
    });
    [0, 1].forEach(t => {
      const fill = (el, id, slotIdx) => {
        if (!el) return;
        const f = id && FD(id);
        el.classList.toggle('filled', !!f);
        const isPlayerSlot = t === M.pIdx && slotIdx != null && d.done;
        el.classList.toggle('can-swap', !!isPlayerSlot);
        el.classList.toggle('swap-on', isPlayerSlot && swapFrom === slotIdx);
        const pr = slotIdx != null ? draftProOf(t, slotIdx) : null;
        let info = `<span class="dr-lab">${slotIdx == null ? 'BAN' : 'PICK ' + (slotIdx + 1)}</span>`;
        if (pr) {
          const favHtml = pr.favs.map(fid => { const ff = FD(fid); return ff ? ff.name : ''; }).filter(Boolean).join(', ') || '—';
          info += `<span class="dr-pro">${pr.nick}${pr.grade ? ' · ' + pr.grade : ''}</span>
            <span class="dr-meta">${pr.roleName ? pr.roleName + ' 선호' : '선호 챔프'}</span>
            <span class="dr-favs">${favHtml}</span>`;
        }
        const pick = f ? `<img class="px" src="${Sprites.url(f)}" alt=""><b>${f.name}</b>` : '';
        el.innerHTML = `<div class="dr-info">${info}</div><div class="dr-pick">${pick}</div>`;
        if (isPlayerSlot) {
          el.onclick = () => draftSwapClick(t, slotIdx);
        } else {
          el.onclick = null;
        }
      };
      fill($(`#slot-b${t}`), d.bans[t][0], null);
      [0, 1, 2].forEach(i => fill($(`#slot-p${t}-${i}`), d.picks[t][i], i));
      $$(`.dr-team.t${t} .dr-slot`).forEach(e => e.classList.remove('now'));
      if (cur && cur.team === t && !d.done) { const idx = cur.type === 'ban' ? $(`#slot-b${t}`) : $(`#slot-p${t}-${d.picks[t].length}`); if (idx) idx.classList.add('now'); }
    });
    const turn = $('#drTurn'), mine = Game.isPlayerTurn();
    if (turn) turn.innerHTML = d.done ? '<b>밴픽 완료</b> — 픽 순서 스왑 후 이동' : `<span style="color:${CONFIG.ui.teamColors[cur.team]}">${M.teams[cur.team].name}</span>의 <b>${cur.type === 'ban' ? '밴' : '픽'}</b> ${mine ? '— 선택하세요' : '— 선택 중...'}`;
    const hint = $('#drSwapHint'); if (hint) hint.hidden = !d.done;
    const c = $('#drConfirm'), done = $('#drDone');
    if (c && (d.done || !mine || !selected || taken.includes(selected))) { closeModal(); selected = null; $$('.dr-tile').forEach(b => b.classList.remove('sel')); }
    else if (c) c.textContent = cur && cur.type === 'ban' ? '밴 확정' : '픽 확정';
    const ov = $('#drOverlay'); if (ov) ov.classList.toggle('on', !!d.done);
    advRender();
  }

  /* ---------- 경기장 ---------- */
  views.match = () => {
    const M = Game.match;
    if (!M) return `<section class="glass panel empty-match"><h2>진행 중인 경기가 없습니다</h2><p>리그 화면에서 다음 경기를 시작하세요.</p><button class="btn primary" data-act="nav" data-view="league">리그로 이동</button></section>`;
    const cats = [['atk', '공격'], ['skill', '스킬'], ['crit', '치명타'], ['heal', '치유'], ['buff', '상태'], ['ko', '쓰러짐'], ['miss', '빗나감']];
    return `<section class="match-grid"><div class="arena-col">
      <div class="scoreboard glass"><div class="sb-team" style="--tc:${CONFIG.ui.teamColors[0]}">${M.teams[0].name}</div><div class="sb-mid"><b id="clock">0.0s</b><small>${M.label}</small><small id="coreHud" style="display:block;font-size:11px"></small></div><div class="sb-team r" style="--tc:${CONFIG.ui.teamColors[1]}">${M.teams[1].name}</div></div>
      <div class="arena-wrap glass"><canvas id="arena"></canvas><div class="arena-overlay" id="arenaOverlay">
        <h2>${M.teams[0].name} <span>vs</span> ${M.teams[1].name}</h2><p>${M.label}${M.rule ? ` · 특수 규칙 ${M.rule.name} (${M.rule.desc})` : ''}</p>
        <p class="rule">제한시간 ${Math.round(CONFIG.battle.maxTicks * CONFIG.battle.tickMs / 60000)}분 동안 맵 곳곳의 에너지 코어를 모아 중앙 위·아래 제출 지점에 내면 점수가 되고, 제출 점수가 더 높은 팀이 승리합니다. 킬은 점수가 없고, 죽으면 들고 있던 코어를 그 자리에 드랍합니다. 첫 보스는 ${CONFIG.battle.map.bosses[0].at}초에 중앙에 나타나고 두 번째 보스는 첫 보스가 쓰러지고 ${CONFIG.battle.map.bosses[1].after}초 뒤에 나타납니다. 보스를 처치하면 코어 더미(${CONFIG.battle.map.core.boss.first} / ${CONFIG.battle.map.core.boss.late}개)가 떨어지고 처치한 팀이 ${CONFIG.battle.map.core.boss.buff.sec}초 동안 강화됩니다. 외곽·구석의 초록 십자 장치를 밟으면 체력을 회복합니다. 동점이면 서든데스 — 전원 체력이 줄어든 상태에서 먼저 코어를 제출하는 팀이 승리합니다.</p>
        <button class="btn primary big" data-act="startBattle">경기 시작</button></div></div>
      <div class="controls glass"><button class="btn" data-act="pause" id="btnPause" disabled>일시정지</button>
        ${CONFIG.battle.speeds.map((s, i) => `<button class="btn speed ${i === 0 ? 'on' : ''}" data-act="speed" data-s="${s}">${s}배속</button>`).join('')}
        <button class="btn" data-act="autoUlt" id="btnAuto">궁극기 자동: ${Game.autoUlt ? '켜짐' : '꺼짐'}</button>
        <button class="btn ghost" data-act="skipBattle" id="btnSkip" disabled>결과까지 건너뛰기</button><button class="btn ghost" data-act="skipCmdToggle">건너뛰기 자동지시: ${Arena.skipCmd() ? '사용' : '안 함'}</button></div>
        <div class="cmd glass off" id="cmdPanel"><div class="cmd-head"><b>지휘</b><span class="cmd-cp" id="cmdCp"></span><small id="cmdNow">자동 (설정한 전술)</small><button class="btn ghost cmd-off" data-cmd="auto:" id="cmdAuto">자동 지휘: 꺼짐</button><button class="btn ghost cmd-off" data-cmd="off:">지시 해제</button></div><div id="cmdBody"></div></div></div>
      <aside class="log-col glass"><div class="log-head"><h3>전투 로그</h3><div class="chips">${cats.map(([k, n]) => `<button class="chip on" data-act="logFilter" data-cat="${k}">${n}</button>`).join('')}</div></div><div class="log" id="log"></div></aside></section>`;
  };
  const after = {};
  views.duel = () => Duel.view(); after.duel = () => Duel.after();      // 2대2 투기장 (duel.js)
  let liveBattle = null;
  /* ---------- 경기 중 지휘 패널 ---------- */
  let cmdTab = 'team', cmdPick = null, cmdSig = '';
  const myUnits = b => b.units.filter(x => x.team === Game.match.pIdx && !x.struct).sort((p, q) => (Number(p.id.split('-')[1]) || 0) - (Number(q.id.split('-')[1]) || 0));
  const roleIcon = f => (CONFIG.roles[f.role] || {}).icon || '';
  function cmdBody(b) {
    const O = CONFIG.orders, M = Game.match, us = myUnits(b), me = us[cmdTab], btn = (cmd, id, label, desc) => `<button class="cmd-btn" data-cmd="${cmd}" data-id="${id}" title="${desc || ''}">${label}</button>`;      // 설명은 툴팁(title)으로만 표시
    const tabs = `<button class="chip ${cmdTab === 'team' ? 'on' : ''}" data-cmd="tab:team">팀</button>` + us.map((x, i) => `<button class="chip ${cmdTab === i ? 'on' : ''}${x.alive ? '' : ' dead'}" data-cmd="tab:${i}">${roleIcon(x.f)} ${x.f.name}</button>`).join('');
    let grid;
    if (cmdTab === 'team') grid = O.team.map(o => btn('team:' + o.id, o.id, `${o.icon} ${o.name}`, o.desc)).join('');
    else if (!me || !me.alive) grid = '<p class="cmd-hint">쓰러진 선수에게는 지시할 수 없습니다.</p>';
    else if (cmdPick) {
      const list = cmdPick.target === 'ally' ? us.filter(x => x !== me && x.alive) : b.units.filter(x => x.team === 1 - M.pIdx && !x.struct && x.alive);
      grid = `<p class="cmd-hint">${cmdPick.name} 대상을 고르세요</p>` + list.map(x => `<button class="cmd-btn" data-cmd="pick:${x.id}">${roleIcon(x.f)} ${x.f.name}</button>`).join('') + '<button class="cmd-btn" data-cmd="pick:">취소</button>';
    } else grid = O.unit.map(o => btn('unit:' + o.id, o.id, `${o.icon} ${o.name}`, o.desc)).join('');
    return `<div class="cmd-tabs">${tabs}</div><div class="cmd-grid">${grid}</div>`;
  }
  function syncCmd(b) {
    const box = $('#cmdBody'); if (!box || !Game.match || !b.cp) return;
    const O = CONFIG.orders, M = Game.match, p = M.pIdx, us = myUnits(b), cp = b.cp[p], sig = [cmdTab, cmdPick && cmdPick.id, us.map(x => (x.alive ? 1 : 0)).join('')].join('|');
    if (sig !== cmdSig) { cmdSig = sig; box.innerHTML = cmdBody(b); }
    const ms = CONFIG.battle.tickMs, sec = t => Math.max(0, Math.ceil(t * ms / 1000));
    $('#cmdCp').innerHTML = Array.from({ length: O.cpMax }, (_, i) => `<i class="cmd-pip${i < cp.v ? ' on' : ''}"></i>`).join('') + (cp.v < O.cpMax ? `<small>다음 +1 · ${sec(O.regenSec * 1000 / ms - cp.prog)}초</small>` : '');
    const to = b.ord[p], me = us[cmdTab], uo = me && me.ord, act = o => o && b.t < o.until ? o : null, nm = (list, o) => (list.find(d => d.id === o.id) || {}).name || o.id;
    const lines = [act(to) && `${nm(O.team, to)} ${b.t < to.applyAt ? '전달 중' : sec(to.until - b.t) + '초'}`, act(uo) && `${me.f.name}: ${nm(O.unit, uo)} ${b.t < uo.applyAt ? '전달 중' : sec(uo.until - b.t) + '초'}`].filter(Boolean);
    $('#cmdAuto').textContent = '자동 지휘: ' + (b.autoCmd[p] ? '켜짐' : '꺼짐');
    $('#cmdNow').textContent = lines.length ? lines.join(' · ') : '자동 (설정한 전술)';
    box.querySelectorAll('.cmd-btn[data-id]').forEach(x => {
      const cur = cmdTab === 'team' ? act(to) : act(uo), def = (cmdTab === 'team' ? O.team : O.unit).find(d => d.id === x.dataset.id);
      x.disabled = !def || cp.v < def.cost; x.classList.toggle('on', !!cur && cur.id === x.dataset.id);
    });
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-cmd]'); if (!el || el.disabled) return;
    const M = Game.match, b = liveBattle; if (!M || !b || b.over || !Game.battleOn) return;
    const [kind, a] = el.dataset.cmd.split(':'), us = myUnits(b), me = us[cmdTab], done = r => { if (r && !r.ok) toast(r.msg, 'warn'); };
    if (kind === 'tab') { cmdTab = a === 'team' ? 'team' : Number(a); cmdPick = null; }
    else if (kind === 'team') done(b.order(M.pIdx, 'team', a));
    else if (kind === 'unit') { const def = CONFIG.orders.unit.find(o => o.id === a); if (def.target) cmdPick = def; else done(b.order(M.pIdx, 'unit', a, { uid: me.id })); }
    else if (kind === 'pick') { const def = cmdPick; cmdPick = null; if (a && def) done(b.order(M.pIdx, 'unit', def.id, { uid: me.id, target: a })); }
    else if (kind === 'auto') b.autoCmd[M.pIdx] = b.autoCmd[M.pIdx] ? null : 'normal';
    else if (kind === 'off') done(cmdTab === 'team' || !me ? b.order(M.pIdx, 'team', 'auto') : b.order(M.pIdx, 'unit', 'auto', { uid: me.id }));
    cmdSig = ''; syncCmd(b);
  });
  after.draft = () => draftUpdate();
  after.match = () => {
    const M = Game.match; if (!M) return;
    liveBattle = null; cmdTab = 'team'; cmdPick = null; cmdSig = ''; Arena.mount($('#arena'));
    Arena.prepare(M.teams, M.rule, { hud: updateHud, log: addLog, end: res => Game.onBattleEnd(res), ult: id => { const r = Arena.castUlt(id); if (!r.ok) toast(r.msg, 'warn'); } }, { manual: [0, 1].map(i => i === M.pIdx && !Game.autoUlt) });
    logOff.forEach(c => $('#log').classList.add('hide-' + c));
  };
  function updateHud(b) {
    liveBattle = b; syncCmd(b);
    const c = $('#clock'); if (c) c.textContent = b.clockText ? b.clockText() : (b.t * CONFIG.battle.tickMs / 1000).toFixed(1) + 's';
    const tc = CONFIG.ui.teamColors, ch = $('#coreHud');
    if (!ch || !b.cores) return;
    const carry = t => b.units.filter(u => u.team === t && u.alive && u.carry).reduce((q, u) => q + b.coreValue(u), 0);
    const buff = t => Math.max(0, ...b.units.filter(u => u.team === t && u.alive).flatMap(u => u.st.filter(x => x.key === 'bossbuff').map(x => x.dur)));
    const bf = [0, 1].filter(t => buff(t) > 0).map(t => `<span style="color:${tc[t]}">버프 ${Math.ceil(buff(t) / 20)}초</span>`).join(' ');
    ch.innerHTML = `제출 <span style="color:${tc[0]}">${Math.round(b.score[0])}</span> : <span style="color:${tc[1]}">${Math.round(b.score[1])}</span> · 맵 위 코어 ${b.cores.length} · 운반 <span style="color:${tc[0]}">${carry(0)}</span> / <span style="color:${tc[1]}">${carry(1)}</span>${bf ? ' · ' + bf : ''}`;
  }
  function addLog(line) {
    const box = $('#log'); if (!box) return;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    const d = document.createElement('div'); d.className = 'log-line cat-' + line.cat; d.innerHTML = line.html; box.appendChild(d);
    while (box.children.length > 500) box.removeChild(box.firstChild);
    if (near) box.scrollTop = box.scrollHeight;
  }
  function toggleLogFilter(cat, el) {
    const off = !logOff.has(cat); off ? logOff.add(cat) : logOff.delete(cat);
    $('#log').classList.toggle('hide-' + cat, off); el.classList.toggle('on', !off);
  }
  function battleStarted() {
    $('#arenaOverlay').classList.add('hide'); $('#btnPause').disabled = false; $('#btnSkip').disabled = false; const cp = $('#cmdPanel'); if (cp) cp.classList.remove('off');
  }
  function setPauseLabel(p) { const b = $('#btnPause'); if (b) b.textContent = p ? '재개' : '일시정지'; }
  function setAutoLabel(on) { const b = $('#btnAuto'); if (b) b.textContent = '궁극기 자동: ' + (on ? '켜짐' : '꺼짐'); }
  function setSpeedUI(el) { $$('.speed').forEach(b => b.classList.toggle('on', b === el)); }

  /* ---------- 결과 / 요약 ---------- */
  let lastRes = null;
  function showResult(info) {
    lastRes = info;
    const { won, draw, res, M } = info, tc = CONFIG.ui.teamColors, me = M.pIdx, g = G();
    const best = Battle.pickMvp(res.units), maxDmg = Math.max(1, ...res.units.map(u => u.dmg));
    const pct = i => Math.round(res.hp[i] * 100) + '%', dl = i => res.units.filter(u => u.team === i).reduce((q, u) => q + (u.deliv || 0), 0);
    const sc = [Math.floor(res.score[0]), Math.floor(res.score[1])], bk = res.bossKills || [0, 0];
    const cls = won ? 'win' : draw ? 'draw' : 'lose';
    const unit = u => `<li class="rs-unit ${u === best ? 'mvp' : ''} ${u.alive ? '' : 'down'}"><i class="rs-ic">${u.ch.icon}</i>
      <div class="rs-un"><b>${u.ch.name}${u === best ? '<em class="rs-mvp">MVP</em>' : ''}<span class="rs-state">${u.alive ? '생존' : '재출격 대기'}</span></b><i class="rs-dbar"><s style="width:${Math.round(u.dmg / maxDmg * 100)}%"></s></i></div>
      <dl class="rs-st"><div><dt>피해</dt><dd>${u.dmg}</dd></div><div><dt>치유</dt><dd>${u.healed}</dd></div><div><dt>처치</dt><dd>${u.kills}</dd></div><div><dt>코어 제출</dt><dd>${u.deliv || 0}회<small>${u.dpts || 0}점</small></dd></div></dl></li>`;
    const team = i => `<section class="rs-team ${me === i ? 'me' : ''}" style="--tc:${tc[i]}"><h3><span>${M.teams[i].name}${me === i ? '<em>내 팀</em>' : ''}</span><small>체력 ${pct(i)} · 제출 ${dl(i)}회</small></h3><ul>${res.units.filter(u => u.team === i).map(unit).join('')}</ul></section>`;
    const side = i => `<div class="rs-side ${sc[i] < sc[1 - i] ? 'dim' : ''}" style="--tc:${tc[i]}"><small>${M.teams[i].name}</small><b>${sc[i]}</b></div>`;
    const gain = [];
    if (g.streak >= 2) gain.push(['🔥', '연승', `${g.streak}연승 중`, 'up']);
    if (info.fan) {
      if (info.fan.ticket) gain.push(['🎟', '티켓 수입', '+' + Pros.money(info.fan.ticket.income), 'up']);
      const f = info.fan.fans, sg = f.d > 0 ? '+' : '';
      gain.push(['👥', '팬 변동', f.d ? `${sg}${f.d.toLocaleString('ko-KR')}명 (${f.pct > 0 ? '+' : ''}${(f.pct * 100).toFixed(1)}%)` : '변동 없음', f.d > 0 ? 'up' : f.d < 0 ? 'down' : '']);
    }
    const gains = gain.length ? `<div class="rs-gains">${gain.map(([ic, l, v, k]) => `<div class="rs-gain ${k}"><i>${ic}</i><span><small>${l}</small><b>${v}</b></span></div>`).join('')}</div>` : '';
    const notes = info.notes && info.notes.length ? `<ul class="rs-notes">${info.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : '';
    modal(`<div class="rs-scroll">
      <header class="rs-hero ${cls}"><span class="rs-kicker">${won ? 'VICTORY' : draw ? 'DRAW' : 'DEFEAT'}</span><h2 class="rs-title">${won ? '승리' : draw ? '무승부' : '패배'}</h2>
        <div class="rs-board">${side(0)}<span class="rs-colon">:</span>${side(1)}</div>
        <div class="rs-chips"><span>⏱ <b>${(res.ticks * CONFIG.battle.tickMs / 1000).toFixed(1)}초</b></span><span>${res.sudden ? '서든데스 결정' : '시간 종료 판정'}</span><span>코어 제출 <b>${dl(0)} : ${dl(1)}</b></span><span>보스 처치 <b>${bk[0]} : ${bk[1]}</b></span></div></header>
      ${gains}${notes}
      <div class="rs-teams">${team(0)}${team(1)}</div></div>
      <footer class="rs-foot"><button class="btn big" data-ui="reportLast">📊 상세 분석</button>${info.analysisId ? `<button class="btn big" data-ui="resOpen" data-id="${info.analysisId}">📰 전투 분석</button>` : ''}${typeof Feedback !== 'undefined' && g.club && g.club.lineup ? '<button class="btn big" data-act="fbOpen" data-from="result">💬 선수 피드백</button>' : ''}<button class="btn primary big" data-act="resultContinue">계속</button></footer>`, 'result rs', false);
  }
  /* 시즌 종료 스카웃 제안 영역: 제안 온 팀 또는 현재 팀 잔류만 선택 가능 */
  function scoutHTML(s) {
    const g = G(), sc = Scout.ensure(g), money = v => v.toLocaleString() + ' ' + CONFIG.club.currency;
    const curLg = League.lgOf(g), curTier = Scout.teamTier(g.leagueId, g.baseTeam), curPay = Scout.payPreview(g.leagueId, g.baseTeam);
    const stay = `<div class="sc-card stay"><div class="sc-top"><small>${curLg.short} · ${curLg.name} 리그</small><b>${g.teamName}</b><span class="sc-st">${Scout.stars(curTier)} ${Scout.TIER_LABEL[curTier - 1]}</span></div>
        <p class="sc-pay">구단주 기본 지급 <b>${money(curPay.base)}</b> <em>(×${curPay.mul})</em></p><p class="sc-note">선수단·자금 그대로 이어서 진행</p>
        <button class="btn ${sc && sc.offers.length ? '' : 'primary'} big" data-act="nextSeason">${sc && sc.offers.length ? '현재 팀 잔류' : '같은 팀으로 계속'} · 시즌 ${s.season + 1} 시작</button></div>`;
    if (!sc || !sc.offers.length) return `<div class="sc-box"><h3>📭 스카웃 제안</h3><p class="sc-lead">이번 시즌 성적과 평판으로는 제안을 보낸 구단이 없습니다. <small>(감독 평가 ${sc ? sc.merit : '-'}점 · 평판 ${sc ? sc.rep : '-'})</small></p><div class="sc-grid">${stay}</div></div>`;
    const cards = sc.offers.map(o => {
      const l = CONFIG.leagues.find(x => x.id === o.lg), chk = Club.moveCheck(g, o.lg), p = Scout.payPreview(o.lg, o.team), up = o.level > Scout.clubLevel(g.leagueId, g.baseTeam) + 2, down = o.level < Scout.clubLevel(g.leagueId, g.baseTeam) - 2;
      return `<div class="sc-card" style="--c:${l.color}"><div class="sc-top"><small>${l.short} · ${l.name} 리그 · 난이도 ${CONFIG.ai.levels[l.diff].name}</small><b>${o.team}</b><span class="sc-st">${Scout.stars(o.tier)} ${Scout.TIER_LABEL[o.tier - 1]}</span>${up ? '<span class="sc-tag up">▲ 현재보다 상위</span>' : down ? '<span class="sc-tag down">▼ 현재보다 하위</span>' : '<span class="sc-tag">● 비슷한 수준</span>'}</div>
        <p class="sc-pay">구단주 기본 지급 <b>${money(p.base)}</b> <em>(×${p.mul})</em></p><p class="sc-note">4위 기준 순위 보너스 +${money(p.rank4)} · 부임 시 자금 ${money(p.funds)}</p>
        <button class="btn primary big" data-act="acceptOffer" data-lg="${o.lg}" data-i="${o.i}">제안 수락 · 선수 승계 선택</button></div>`;
    }).join('');
    return `<div class="sc-box"><h3>📨 스카웃 제안 ${sc.offers.length}건 <small>감독 평가 ${sc.merit}점 · 평판 ${sc.rep} · 정규시즌 ${sc.rank}위${sc.titles && sc.titles.length ? ' · 🏆 ' + sc.titles.join(' · ') : ''}</small></h3><p class="sc-lead">제안이 온 팀 중에서만 고를 수 있습니다. 이적하면 선수 최대 3명까지 승계할 수 있고(연봉 합이 새 리그 셀러리캡 이내), 나머지는 FA로 나갑니다. 제안이 온 팀이면 리그 단계와 상관없이 갈 수 있습니다.</p>
      <div class="sc-grid">${cards}${stay}</div></div>`;
  }
  function showSummary() {
    const s = G().summary; if (!s) return;
    Sound.play('win');
    modal(`<div class="res-head win"><h2>${s.year ? s.year + '년 ' : ''}시즌 ${s.season} 종료</h2><p>${G().teamName} 최종 순위 ${s.rank}위</p></div>
      <ul class="notes">${s.lines.map(l => `<li>${l}</li>`).join('')}</ul>
      ${s.growth && s.growth.length ? `<h3>📈 선수 성장 결과</h3><table class="tbl small"><thead><tr><th>선수</th><th>나이</th><th>능력</th><th>변화</th><th>잠재</th><th>등급</th></tr></thead><tbody>${s.growth.map(x => `<tr><td>${x.nick}</td><td>${x.age}</td><td>${x.from} → ${x.to}</td><td>${x.d > 0 ? '▲ +' + x.d : x.d < 0 ? '▼ ' + x.d : '-'}</td><td>${x.pot}</td><td>${x.promoted ? x.oldGrade + ' → ' + x.grade + ' 승급' : x.grade}${x.note ? ' · ' + x.note : ''}</td></tr>`).join('')}</tbody></table>` : ''}
      <p><button class="btn small" data-ui="report">📊 시즌 리포트</button></p>
      ${scoutHTML(s)}`, 'result scout-modal', true);
  }
  function showReport() { modal(Report.html(G()), 'result scout-modal', true); }

  return { teamLogo, scoutHTML: () => { const o = Game.opponent(); return o ? scoutBody(o.id, false) : '<p class="empty">예정된 경기가 없습니다.</p>'; }, addView: (n, f) => { views[n] = f; }, onStatus: f => statusHooks.push(f), init, go, refresh, status, toast, modal, closeModal, showFighter, setCodexForm, showResult, reShowResult: () => { if (lastRes) showResult(lastRes); }, showSummary, showReport, showTeam, draftSelect, draftSelected, draftUpdate, setDraftFilter,
    toggleLegend: () => { legendOpen = !legendOpen; refresh(); }, battleStarted, setPauseLabel, setSpeedUI, setAutoLabel, toggleLogFilter,
    setTacSlot: s => { tacSlot = +s; refresh(); }, setLeagueTab: t => { leagueTab = t; refresh(); }, setSelLeague: id => openLeague(id), dc: p => { Object.assign(dcS, p); refresh(); }, selLeague: () => selLg, setRoleFilter: r => { roleFilter = r; refresh(); }, get view() { return view; } };
})();
