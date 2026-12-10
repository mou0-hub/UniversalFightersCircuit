/* story.js — 아르카디아 월드맵. 글·이미지는 STORY 만 고치면 됩니다 */
const Story = (() => {
const STORY = {
    all: {
      name: '아르카디아 대륙', en: 'ARCADIA', pos: '세계', color: '#8a6a3a',
      tag: '과거의 마법 문명과 미래의 메카 도시가 충돌하는 시공간의 최전선',
      img: ['img/story/arcadia.jpg'], emblem: 'img/story/emblem/arcadia.png',
      text: [
        '남부의 스팀펑크 제국과 북부의 신비로운 정령의 땅이 공존하던 마법 대륙 아르카디아는, 서쪽 끝에 열린 차원 균열과 북서쪽 끝에서 시작된 외계 함대의 침공으로 전례 없는 존망의 기로에 섰습니다.',
        '과거 대륙이 멸망하면 미래 역시 소멸한다는 타임 패러독스가 밝혀지자, 균열 너머 미래 도시 씬시티의 히어로와 빌런까지 참전하며 시공을 초월한 생존 전쟁과 전술 시뮬레이션 리그(U.F.C)의 막이 올랐습니다.'
      ],
      facts: [['지역', '7곳'], ['핵심 위협', '외계 함대 침공'], ['주요 전장', '아르카디아 아레나']]
    },
    regions: [
      { id: 'marcane', name: '마르카느', en: 'MARCANE', pos: '북쪽', color: '#6f8b8c',
        tag: '태고의 원시림과 혹한의 빙하가 공존하는 신비로운 정령들의 땅', img: ['img/story/marcane.jpg'], emblem: 'img/story/emblem/marcane.png',
        text: [
          '아실레인과 맞닿은 남부 경계에는 거대한 고대 원시림이 울창하게 뻗어 있으며, 북쪽으로 올라갈수록 오로라가 하늘을 수놓는 차가운 냉대 빙하 지대가 펼쳐집니다.',
          '자연의 순리를 따르며 숲·바람·얼음의 원소 정령들과 교감하는 정령술사들의 터전으로, 영토의 자원을 탐내는 아실레인 제국은 물론 정령의 힘을 강제로 추출해 병기화하려는 씬시티의 일부 기술자들과 깊은 갈등을 빚고 있습니다.'
        ],
        facts: [['위치', '대륙 북부'], ['핵심 동력', '원소 정령력'], ['주요 세력', '마르카느 원로회 및 원소 정령']] },
      { id: 'asilain', name: '아실레인', en: 'ASILAIN', pos: '남쪽', color: '#a58a4e',
        tag: '거대한 톱니바퀴와 증기, 신성 마법이 어우러진 스팀펑크 제국', img: ['img/story/asilain.jpg'], emblem: 'img/story/emblem/asilain.png',
        text: [
          '고풍스러운 석조 성당의 스테인드글라스와 하늘을 찌르는 구리·황동 증기 배관이 공존하는 대륙 최대의 인간 제국입니다. 소량의 마나를 증폭시켜 고압 증기를 만들어내는 에테르 증기 기관을 핵심 동력으로 삼습니다.',
          '엄격한 질서와 기사도를 중시하는 보수적인 성향으로 씬시티의 무법자들을 경계하는 한편, 제국의 증기 기관 한계를 돌파하기 위해 북부 마르카느의 정령 에너지를 호시탐탐 노리고 있습니다.',
          '수도는 남쪽 해안의 항구를 끼고 자리하며, 북동쪽 변경에는 모래 언덕과 오아시스, 그리고 정체를 알 수 없는 고대 유적이 잠든 사막이 펼쳐져 있습니다.'
        ],
        facts: [['위치', '대륙 남부'], ['수도', '남부 해안 항구'], ['북동 변경', '사막 · 고대 유적'], ['핵심 동력', '에테르 증기 (마도공학)'], ['주요 세력', '아실레인 왕실 및 마도공학회']] },
      { id: 'rift', name: '균열지대', en: 'THE RIFT', pos: '서쪽', color: '#7d6a52',
        tag: '과거의 폐허와 미래 도시 씬시티가 맞닿은 시공간의 경계선', img: ['img/story/rift.jpg'], emblem: 'img/story/emblem/rift.png',
        text: [
          '원래 아실레인 제국의 비옥한 서부 영토였으나, 시공간 균열이 발생하면서 대지를 가르는 거대한 균열 하나만 남기고 모든 것이 소멸해 메마른 황무지로 변했습니다. 균열 위로는 중세 성벽의 잔해와 미래 도시 씬시티의 네온사인 빌딩 조각이 허공에 뒤섞여 떠다닙니다.',
          '과거의 마나와 미래의 시공 에너지가 충돌해 생성되는 희귀 결정체 크로노 크리스탈의 산지이자, 대륙을 구하기 위해 파견된 씬시티의 히어로와 빌런들이 아르카디아로 넘어오는 유일한 관문입니다.'
        ],
        facts: [['위치', '대륙 서부'], ['핵심 자원', '크로노 크리스탈'], ['주요 세력', '씬시티 파견단 (히어로 & 빌런)']] },
      { id: 'scar', name: '지옥의 흉터', en: 'HELLSCAR', pos: '북서쪽', color: '#8a4a2e',
        tag: '신화의 대전쟁 벨룸 디비눔이 남긴 어둠과 타락의 땅', img: ['img/story/scar.jpg'], emblem: 'img/story/emblem/scar.png',
        text: [
          '머나먼 과거 천계와 지옥이 아르카디아의 지배권을 두고 벌인 대전쟁 벨룸 디비눔의 최격전지로, 지옥군이 물러난 뒤에도 땅 자체가 짙은 마기에 영구적으로 잠식된 오염 지대입니다.',
          '어둠에 잠식된 타락한 인간들과 변이된 어둠의 정령들이 군집을 이루고 있으며, 외계 침공이 바로 이곳에 맞닿아 시작되면서 본의 아니게 대륙 전체를 지키는 첫 번째 방파제 역할을 수행하고 있습니다.'
        ],
        facts: [['위치', '대륙 북서부'], ['핵심 동력', '심연의 마기'], ['주요 세력', '어둠 추종자 및 타락 영웅']] },
      { id: 'invasion', name: '외계침공지역', en: 'INVASION ZONE', pos: '북서쪽 끝', color: '#7d3b3b',
        tag: '차원 포탈 너머 강림한 외계 함대의 최전선 교두보', img: ['img/story/invasion.jpg'], emblem: 'img/story/emblem/invasion.png',
        text: [
          '아르카디아 북서쪽 끝에 불시착한 외계 탐사대가 거대한 차원 포탈을 설치하면서 순식간에 이질적인 외계 환경으로 테라포밍된 침공 최전선입니다.',
          '포탈 너머에서 쏟아져 나오는 거대 생체 괴수와 차원을 왜곡하는 초고등 병기들이 대륙을 집어삼키려 하고 있으며, 지옥의 흉터 세력 및 대륙 연합군과 끝없는 소모전을 벌이고 있습니다.'
        ],
        facts: [['위치', '대륙 북서쪽 끝'], ['핵심 위협', '차원 테라포밍 및 생체 병기'], ['주요 세력', '외계 침공 함대']] },
      { id: 'heaven', name: '천계', en: 'CELESTIAL REALM', pos: '외곽 · 상층', color: '#c9a45c',
        tag: '벨룸 디비눔의 승리 이후 대륙을 굽어보는 신성한 질서의 영역', img: ['img/story/heaven.jpg'], emblem: 'img/story/emblem/heaven.png',
        text: [
          '먼 과거 아르카디아의 패권을 두고 벌어진 대전쟁 벨룸 디비눔에서 지옥을 심연으로 밀어내고 승리를 거둔 신성한 하늘의 영역입니다.',
          '전쟁 이후 필멸자들의 세상에 직접 개입하지 않고 관망해 왔으나, 차원 바깥에서 온 외계 함대의 침공이 세계의 근원적 질서를 위협하자 소수의 대리인과 심판관들을 내려보내 대륙의 운명을 시험하고 있습니다.'
        ],
        facts: [['위치', '대륙 바깥, 하늘'], ['핵심 동력', '천상의 신성력'], ['주요 세력', '천계 의회 및 심판관']] },
      { id: 'hell', name: '지옥', en: 'THE ABYSS', pos: '외곽 · 하층', color: '#7a2a1c',
        tag: '복수의 칼날을 갈며 대륙의 균열을 엿보는 심연의 영역', img: ['img/story/hell.jpg'], emblem: 'img/story/emblem/hell.png',
        text: [
          '벨룸 디비눔에서 천계에 패배한 뒤 대륙 바깥의 깊은 심연으로 쫓겨난 악마와 혼돈의 세력이 웅크리고 있는 영역입니다.',
          '과거 전쟁의 여파로 북서쪽 지옥의 흉터에 남겨둔 마기의 잔재를 통해 대륙에 영향력을 행사하려 하며, 외계 세력의 침공으로 천계와 아르카디아의 질서가 흔들리는 틈을 타 다시 한번 대륙을 집어삼킬 기회를 노리고 있습니다.'
        ],
        facts: [['위치', '대륙 바깥, 심연'], ['핵심 동력', '혼돈의 업화'], ['주요 세력', '심연의 군주 및 악마 군단']] }
    ]
  };

  const OUTER = { heaven: 1, hell: 1 };
  const MAIN = STORY.regions.filter(r => !OUTER[r.id]), OUT = STORY.regions.filter(r => OUTER[r.id]);
  const INK = '#3b2410', DY = 48, RT = .78;
  const f1 = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);

  const fract = (pts, sd, lv, k, open) => {
    for (let l = 0; l < lv; l++) {
      const o = [], n = open ? pts.length - 1 : pts.length;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length]; o.push(a);
        const sw = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), p = sw ? b : a, q = sw ? a : b;
        const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
        const h = Math.sin(p[0] * 12.9898 + p[1] * 78.233 + q[0] * 37.719 + q[1] * 4.581 + sd * 17.17) * 43758.5453, d = (h - Math.floor(h) - .5) * L * k;
        o.push([(a[0] + b[0]) / 2 - dy / L * d, (a[1] + b[1]) / 2 + dx / L * d]);
      }
      if (open) o.push(pts[pts.length - 1]);
      pts = o;
    }
    return pts;
  };
  const smooth = pts => {
    const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = 'M' + f1(m(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) d += 'Q' + f1(pts[i]) + ' ' + f1(m(pts[i], pts[(i + 1) % n]));
    return d + 'Z';
  };
  const line = pts => 'M' + pts.map(f1).join('L');
  const inP = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const spl = (cp, st) => {
    const pts = [];
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
      for (let t = 0; t < 1; t += st || .125) {
        const t2 = t * t, t3 = t2 * t;
        pts.push([0, 1].map(k => .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    pts.push(cp[cp.length - 1]);
    return pts;
  };
  const river = (cp, w0, w1) => {
    const pts = [];
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
      for (let t = 0; t < 1; t += .125) {
        const t2 = t * t, t3 = t2 * t;
        pts.push([0, 1].map(k => .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    pts.push(cp[cp.length - 1]);
    const A = [], B = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2;
      A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.push([p[0] + dy / l * w, p[1] - dx / l * w]);
    });
    return 'M' + A.concat(B.reverse()).map(f1).join('L') + 'Z';
  };

  /* ---- 대륙 윤곽: 북서 반도 · 중앙 호수 · 남부 만 · 동부 반도 (참고 지도 형태) ---- */
  const BASE = [[63,112],[88,114],[116,132],[143,143],[171,164],[193,179],[216,173],[227,158],[227,132],[238,115],[260,102],[294,89],[327,81],[349,97],[371,93],[399,93],[421,104],[449,114],[477,115],[505,104],[538,87],[566,81],[599,77],[624,86],[638,106],[655,115],[688,121],[722,110],[755,102],[783,96],[799,92],[816,106],[833,125],[850,144],[872,150],[900,143],[923,147],[927,170],[911,189],[888,203],[877,220],[888,237],[908,245],[911,269],[894,283],[875,292],[869,315],[883,350],[902,364],[919,344],[930,318],[944,312],[947,353],[936,382],[947,411],[938,443],[922,457],[900,445],[877,425],[863,419],[866,440],[888,466],[894,498],[883,532],[861,564],[833,590],[808,614],[788,621],[769,605],[749,579],[730,556],[719,532],[711,509],[688,521],[666,532],[644,544],[624,532],[599,521],[572,530],[549,550],[527,557],[505,545],[483,532],[449,521],[421,516],[394,528],[371,545],[357,561],[338,559],[319,538],[305,515],[288,498],[271,480],[260,472],[252,489],[232,503],[210,510],[188,498],[177,469],[182,443],[202,422],[227,414],[221,393],[216,370],[227,350],[238,327],[227,306],[210,298],[188,303],[168,295],[152,274],[138,251],[121,231],[107,211],[96,184],[79,164],[68,141]];
  const coastPts = fract(BASE, 1, 3, .42);
  const COAST = smooth(coastPts);
  const blobPts = (x, y, rx, ry, a, sd) => fract(Array.from({ length: 8 }, (_, k) => {
    const t = k / 8 * 6.283, j = .8 + .35 * Math.sin(k * 2.3 + sd), u = Math.cos(t) * rx * j, v = Math.sin(t) * ry * j;
    return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
  }), sd, 3, .4);
  const isl = (x, y, rx, ry, a, sd) => smooth(blobPts(x, y, rx, ry, a, sd));
  const ISL = [[50, 265, 17, 30, .15], [88, 324, 10, 7, .4], [118, 338, 12, 8, -.3], [40, 205, 6, 5, 0], [240, 578, 22, 10, -.6], [276, 548, 8, 6, .3],
    [626, 586, 28, 10, .2], [868, 592, 9, 6, .2], [890, 576, 7, 5, 0], [853, 606, 6, 4, .5], [958, 262, 5, 4, 0]].map((a, i) => isl(...a, i + 3));
  const LKP = [
    fract([[521,341],[549,318],[583,324],[610,341],[635,364],[627,393],[599,411],[566,416],[533,402],[502,382],[499,358]], 5, 3, .3),
    fract([[777,324],[794,307],[816,312],[825,329],[808,344],[783,341]], 6, 3, .3)
  ];
  const LAKES = LKP.map(smooth);
  const ISLET = isl(566, 368, 9, 6, .3, 4);
  /* 뱀의 늪 · 어둠숲 · 정령 지대 */
  const SWAMP = [[790,255],[820,246],[860,250],[885,262],[882,282],[850,291],[810,289],[788,274]];
  const SWP = fract(SWAMP, 13, 3, .3);
  const DARK = [[232,125],[300,110],[345,140],[352,200],[345,262],[310,288],[300,285],[290,215],[214,172],[226,150]];
  const DKP = fract(DARK, 14, 3, .25);
  const PONDS = [[808,268,8,5,.2],[870,266,7,5,0],[826,284,7,4,.3],[857,252,6,4,0],[850,288,6,3,0]].map((a, i) => blobPts(...a, i + 30));
  const SPIRIT = { spring: [392, 200], tree: [580, 182], ice: [722, 150], stones: [470, 186], hot: [640, 200], fall: [790, 140] };
  const SPR = blobPts(SPIRIT.spring[0], SPIRIT.spring[1], 9, 6, .2, 41), ICE = blobPts(SPIRIT.ice[0], SPIRIT.ice[1], 22, 12, -.1, 42);
  const HOT = [blobPts(634, 200, 6, 4, 0, 43), blobPts(648, 206, 5, 3, .3, 44)];
  const WAT = [...LKP, ...PONDS, SPR, ICE, ...HOT];
  const POOLG = PONDS.map(p => `<path d="${smooth(p)}" fill="#6b7a4a" fill-opacity=".8" stroke="${INK}" stroke-width=".8"/><path d="${smooth(p)}" fill="url(#stWv)" opacity=".35"/>`).join('')
    + `<path d="${smooth(SPR)}" fill="#9fe0d4" stroke="${INK}" stroke-width=".8"/><path d="${smooth(ICE)}" fill="#dbe9ee" stroke="${INK}" stroke-width=".9"/><path d="${smooth(ICE)}" fill="none" stroke="#bfe3ff" stroke-width="3" opacity=".35"/>`
    + HOT.map(p => `<path d="${smooth(p)}" fill="#8fd0c4" stroke="${INK}" stroke-width=".8"/>`).join('');
  const SWPATH = smooth(SWP), DKPATH = smooth(DKP);
  /* 지역 경계: 공유 경계선은 같은 꼭짓점을 써야 틈이 생기지 않습니다 */
  const RP = {
    invasion: [[0,0],[250,0],[206,90],[114,168],[22,246],[0,260]],
    scar: [[206,90],[214,170],[290,215],[300,300],[225,312],[0,330],[0,260],[22,246],[114,168]],
    marcane: [[250,0],[1000,0],[1000,265],[900,262],[800,272],[700,258],[600,282],[520,268],[450,276],[405,290],[345,293],[300,300],[290,215],[214,170],[206,90]],
    rift: [[225,312],[300,300],[345,293],[405,290],[400,350],[410,410],[405,470],[400,560],[400,780],[0,780],[0,330]],
    asilain: [[405,290],[450,276],[520,268],[600,282],[700,258],[800,272],[900,262],[1000,265],[1000,780],[400,780],[400,560],[405,470],[410,410],[400,350]]
  };
  const SHAPE = {};
  MAIN.forEach(r => { SHAPE[r.id] = fract(RP[r.id], 9, 2, .15).map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' '); });

  const DESERT = [[745,285],[805,278],[880,282],[960,285],[960,420],[900,430],[830,415],[770,395],[735,350]];
  const SAND = smooth(fract(DESERT, 11, 3, .22));

  const ARC = {
    marcane: 'M470 226Q620 208 780 226', invasion: 'M28 98Q82 72 146 104', scar: 'M120 190L195 268',
    asilain: 'M560 462Q690 495 820 462', rift: 'M255 335Q322 316 390 336',
    heaven: 'M400 64Q500 54 600 64', hell: 'M400 738Q500 748 600 738'
  };
  const FS = { marcane: 24, invasion: 13, scar: 17, asilain: 24, rift: 21, heaven: 21, hell: 21 };
  const CEN = { marcane: [620, 238], invasion: [95, 198], scar: [165, 283], asilain: [600, 518], rift: [310, 458], heaven: [500, 50], hell: [500, 730] };
  const SPINE = [[452,222],[444,262],[434,312],[426,362],[424,410],[436,450]];
  const NR = [[[322,128],[370,142],[420,140],[470,152]], [[505,125],[550,128],[600,140],[645,150]], [[770,135],[800,170],[812,185],[815,200]]];
  const SER = [[742,432],[782,446],[822,470],[852,496]];
  const CAP = (() => { let b = [530, 0]; coastPts.forEach(p => { if (Math.abs(p[0] - 530) < 30 && p[1] > b[1]) b = p; }); return [b[0], b[1] - 30]; })();
  const S = (id, inner) => `<g id="stI${id}" stroke="${INK}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
  const SYMS = [
    S('pine', '<path d="M0 0V-3M-5-3L0-15 5-3zM-4-8L0-18 4-8z" fill="#667450" fill-opacity=".7"/>'),
    S('oak', '<path d="M0 0V-4"/><path d="M-6-4a3.5 3.5 0 0 1 2-6 4 4 0 0 1 8 0 3.5 3.5 0 0 1 2 6z" fill="#7e8a58" fill-opacity=".65"/>'),
    S('mtn', '<path d="M-16 0L-6-14-2-10 5-22 17 0z" fill="#dfc994"/><path d="M5-22L9-9 6-6 10 0H17z" fill="#3b2410" fill-opacity=".28" stroke="none"/><path d="M-8-3L-6-9M-4-2L-2-8M1-6L2-14M5-3L7-10" stroke-width=".6"/>'),
    S('mtnS', '<path d="M-16 0L-6-14-2-10 5-22 17 0z" fill="#dfc994"/><path d="M5-22L9-9 6-6 10 0H17z" fill="#3b2410" fill-opacity=".28" stroke="none"/><path d="M-1-17L5-22 11-12 8-14 5-10 2-14z" fill="#f4ebd0"/><path d="M-9-8L-6-14-3-10-5-8z" fill="#f4ebd0"/>'),
    S('shard', '<path d="M0 0L-3-8 0-17 3-8zM6 0L5-6 8-11 9-4z" fill="#cdd5c6" fill-opacity=".85" stroke="#46585a"/>'),
    S('snow', '<path d="M-6 0h3M2-2h4M-2 3h3M5 3h2" stroke-width=".8" stroke="#5c6b6a"/>'),
    S('town', '<path d="M-7 0V-6l4-4 4 4V0zM2 0V-4l3-3 3 3V0z" fill="#e8d7a9"/>'),
    S('fort', '<path d="M-9 0V-10h3v-3h3v3h6v-3h3v3h3V0z" fill="#e0cf9f"/><path d="M-2 0v-5h4v5" fill="#3b2410" fill-opacity=".5"/>'),
    S('field', '<g transform="rotate(-8)"><rect x="-13" y="-8" width="26" height="16" fill="#cbb77a" fill-opacity=".55" stroke-width=".5"/><path d="M-13-4h26M-13 0h26M-13 4h26" stroke-width=".5"/></g>'),
    S('swamp', '<path d="M-8 0h6M3 0h6M-5-3h10M5 0V-8M7 0V-6M-6 0V-6" stroke="#4b5a45"/>'),
    S('cap', '<ellipse cy="2" rx="40" ry="13" fill="#e6d3a3"/><circle cy="-6" r="28" fill="none" stroke-width="5" stroke-dasharray="4.4 3.4"/><circle cy="-6" r="22" fill="#e8d7a9"/><path d="M-9 0V-26h18V0z" fill="#e0cc98"/><path d="M-9-26L0-44 9-26zM-18 0V-18h8V0zM10 0V-18h8V0zM-18-18L-14-28-10-18zM10-18L14-28 18-18z" fill="#c9b27a"/><path d="M-3 0V-8a3 3 0 0 1 6 0V0z" fill="#3b2410" fill-opacity=".6"/><circle cy="-18" r="3" fill="#6f8b8c" fill-opacity=".7"/><path d="M24-24q-6-6 0-10t0-9" fill="none" stroke-width=".8"/>'),
    S('spike', '<path d="M-14 0L-9-14-6-8-2-22 2-10 6-18 10-6 15 0z" fill="#6e4838" fill-opacity=".6"/><path d="M-2-22L1-8M6-18L7-6" stroke-width=".6"/>'),
    S('deadtree', '<path d="M0 0V-12M0-6L-5-11M0-8L4-13M-5-11L-6-14M4-13L6-16" fill="none"/>'),
    S('crater', '<ellipse rx="12" ry="5.5" fill="none"/><ellipse rx="8" ry="3.5" fill="#6f5e3c" fill-opacity=".45"/>'),
    S('cath', '<ellipse cy="2" rx="22" ry="6" fill="none" stroke-dasharray="3 2"/><path d="M-16 0V-12L-12-20-8-12V-26L-4-34 0-26V-14L4-18 8-12V-22L12-14 16-6V0z" fill="#9a8466" fill-opacity=".7"/><path d="M-2 0V-8a2 2 0 0 1 4 0V0" fill="#3b2410" fill-opacity=".6"/>'),
    S('pod', '<ellipse cy="-6" rx="4" ry="6" fill="#6f7a60" fill-opacity=".6"/><path d="M-1-10l2 4M-4 0q-5 2-9 0M4 0q5 2 9 0" fill="none"/>'),
    S('tent', '<path d="M0 0q-5-8 2-13t-3-11M5 0q4-6-1-10" fill="none" stroke-width="1.2"/>'),
    S('ship', '<ellipse cy="2" rx="22" ry="6" fill="#3b2410" fill-opacity=".25" stroke="none"/><path d="M-16 0L-4-6 6-13 14-7 20-9 15 0z" fill="#9a9a86" fill-opacity=".7"/><path d="M-4-6L0-1M6-13L8-4" stroke-width=".6"/><path d="M12-12q-4-6 2-9t-1-8" fill="none" stroke-width=".8"/>'),
    S('float', '<path d="M-9-10Q0-2 9-10L7-14H-7z" fill="#cdbb8d"/><path d="M-3-4v3M2-3v4M0 1v2" stroke-width=".7"/>'),
    S('ruinW', '<path d="M-12 0V-9L-8-12-5-9V-14L-1-17 3-14V-8L7-10 10-7V0z" fill="#cdbd92"/>'),
    S('ruinB', '<path d="M-6 0V-24L6-27V0z" fill="#bdb79c"/><path d="M-3-20h2M1-21h2M-3-14h2M1-15h2M-3-8h2M1-9h2" stroke="#3d5a57" stroke-width="1.2"/>'),
    S('crys', '<path d="M0 0L-3-6 0-14 3-6zM5 0L4-5 7-9 8-3z" fill="#86aaa4" fill-opacity=".8" stroke="#2f4a47"/>'),
    S('cloud', '<path d="M-30 0a9 9 0 0 1 9-9 13 13 0 0 1 24-3 9 9 0 0 1 13 6 8 8 0 0 1 2 6z" fill="#efe3c0" stroke-width=".8"/>'),
    S('flame', '<path d="M0 0C-7-6-4-13 0-22 2-15 7-11 5-4 9-9 9-2 0 0z" fill="#8a3a22" fill-opacity=".65"/>'),
    S('dune', '<path d="M-14 0Q-7-9 0-4T14 0z" fill="#e3c78a" fill-opacity=".8"/><path d="M-8 3Q-2-1 4 2" fill="none" stroke-width=".6"/>'),
    S('pyr', '<path d="M-15 0L0-19 15 0z" fill="#e0c88e"/><path d="M0-19L15 0H6z" fill="#3b2410" fill-opacity=".3" stroke="none"/><path d="M-9-6H9M-5-12H5" stroke-width=".5"/>'),
    S('obel', '<path d="M-3 0L-2-18 0-23 2-18 3 0z" fill="#d9c28e"/><path d="M-4 0h8" />'),
    S('col', '<path d="M-10 0v-8h3v8M-3 0v-13h3v13M4 0v-5h3v5" fill="#dccb9b"/><path d="M-12 0h22"/>'),
    S('temple', '<path d="M-17 0h34v-3h-34zM-14-3h28v-3h-28z" fill="#d6c18c"/><path d="M-11-6v-13M-5-6v-13M1-6v-13M7-6v-8" fill="#e2d2a3"/><path d="M-13-19h19l-4-4h-11z" fill="#cdb882"/>'),
    S('palm', '<path d="M0 0Q2-6-1-12" fill="none"/><path d="M-1-12q-6-1-9 3M-1-12q-3-6-9-4M-1-12q4-5 10-2M-1-12q6 0 8 6" fill="none" stroke="#5a6a3a"/>'),
    S('rock', '<path d="M-6 0L-5-5-1-7 4-5 6 0z" fill="#b9a67c"/><path d="M-1-7L1 0" stroke-width=".5"/>'),
    S('wcr', '<path d="M-10 0l4-2 3 3 4-3 3 2 5-1M-3 1L-4 5M3-1L5-4" fill="none" stroke-width=".7"/>'),
    S('dpine', '<path d="M0-18L-5-7H-2.5L-6.5 0H6.5L2.5-7H5z" fill="#26332b"/><path d="M0-18L5-7H2.5L6.5 0H0z" fill="#0d1315" fill-opacity=".55" stroke="none"/>'),
    S('mang', '<path d="M-5 0Q-4-4-1-5M5 0Q4-4 1-5M0 0V-5" fill="none"/><circle cy="-8" r="4.5" fill="#5c7a4a"/><circle cx="-3" cy="-6.5" r="3" fill="#4f6d3f"/>'),
    S('snt', '<path d="M-15 0V-4h30V0z" fill="#8a9a78"/><path d="M-11-4V-8h22v4z" fill="#7d8e6c"/><path d="M-7-8v-4h14v4z" fill="#728362"/><path d="M-3-12v-4h6v4z" fill="#677858"/><path d="M-2 0v-4M-2-4v-4M-2-8v-4" stroke-width=".5"/><path d="M0-16q-4-2-1-4t3-2q3-3-1-4" fill="none" stroke="#2f5a38" stroke-width="1.8"/><circle cx="1.6" cy="-26.4" r="1" fill="#2f5a38"/><path d="M-13-4q2-2 4 0M5-8q2-2 4 0" fill="none" stroke="#4f7a45" stroke-width="1"/>'),
    S('rtm', '<path d="M-18 0h36v-3h-36z" fill="#d9c28e"/><path d="M-15-3h30v-3h-30z" fill="#e0cb98"/><path d="M-13-17h3v11h-3zM-8-17h3v11h-3zM-3-17h3v11h-3zM2-17h3v11H2zM7-17h3v11H7z" fill="#eadcb0"/><path d="M-15-17h30l-4-6H-11z" fill="#c9b27a"/><path d="M0-31l2.4 3-2.4 3-2.4-3z" fill="#ffd978" stroke-width=".6"/><path d="M-23 0l1-12 1.4-3 1.4 3 1 12zM19 0l1-12 1.4-3 1.4 3 1 12z" fill="#d9c28e"/>'),
    S('sptree', '<circle cy="-18" r="20" fill="url(#stGl1)" stroke="none"/><path d="M-3 0Q-2-8-4-13M3 0Q2-8 4-13M0 0V-12" fill="#8a6a44"/><circle cy="-21" r="11" fill="#9fdccd"/><circle cx="-8" cy="-15" r="7.5" fill="#86cdbd"/><circle cx="8" cy="-15" r="7.5" fill="#86cdbd"/><circle cx="-3" cy="-24" r="5" fill="#b4ebdd" stroke-width=".5"/>'),
    S('stones', Array.from({ length: 7 }, (_, k) => { const a = k * .9 + .3; return `<path d="M${(Math.cos(a) * 9 - 1).toFixed(1)} ${(Math.sin(a) * 4).toFixed(1)}v-5h2v5z" fill="#a9a396"/>`; }).join('') + '<ellipse rx="2.2" ry="1" cy="-.5" fill="#cfc9b8"/>'),
    S('fring', '<ellipse rx="7" ry="3.2" fill="#9fd0a8" fill-opacity=".25" stroke-dasharray="1 1.4" stroke-width=".5"/>' + Array.from({ length: 6 }, (_, k) => { const a = k * 1.05, x = Math.cos(a) * 7, y = Math.sin(a) * 3.2; return `<path d="M${(x - 1.3).toFixed(1)} ${y.toFixed(1)}q1.3-2.4 2.6 0z" fill="#d86a5a"/>`; }).join('')),
    S('wisp', '<circle r="3.2" fill="url(#stGl1)" stroke="none"/><circle r=".9" fill="#f2fffb" stroke="none"/>'),
  ].join('');

  let ICONS = null, ICONT = '', SPOTS = [];
  function icons() {
    if (ICONS) return ICONS;
    let sd = 7;
    const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const out = [], put = [];
    const near = (p, d) => coastPts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < d);
    const bad = p => WAT.some(l => inP(p, l)) || inP(p, CHP);
    const add = (sym, x, y, s, md) => { out.push([sym, x, y, s]); put.push([x, y, md]); };
    const ok = (p, o) => inP(p, coastPts) && !near(p, o.in || 16) && !bad(p) && !put.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < (o.md + q[2]) / 2);
    const scatter = (reg, sym, n, o) => {
      const poly = reg ? RP[reg] : null; let tries = n * 50, got = 0;
      while (got < n && tries--) {
        let x, y;
        if (o.c) { const c = o.c[(R() * o.c.length) | 0], a = R() * 6.283, r = o.r * Math.sqrt(R()); x = c[0] + Math.cos(a) * r; y = c[1] + Math.sin(a) * r; }
        else { x = o.x ? o.x[0] + R() * (o.x[1] - o.x[0]) : 30 + R() * 950; y = o.y ? o.y[0] + R() * (o.y[1] - o.y[0]) : 40 + R() * 660; }
        const p = [x, y];
        if ((poly && !inP(p, poly)) || (o.poly && !inP(p, o.poly)) || !ok(p, o)) continue;
        if (!o.dk && ['pine', 'oak', 'snow', 'shard', 'deadtree', 'tuft', 'field', 'town'].includes(sym) && inP(p, DKP)) continue;
        if (!o.sw && inP(p, SWP)) continue;
        if (o.pr && R() > o.pr(p)) continue;
        add(sym, x, y, o.s[0] + R() * (o.s[1] - o.s[0]), o.md); got++;
      }
    };
    const ridge = (pts, sym, n, o) => {
      const sp = spl(pts); let tries = n * 40, got = 0;
      while (got < n && tries--) {
        const q = sp[(R() * sp.length) | 0], a = R() * 6.283, r = o.sp * Math.sqrt(R()), p = [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * .7];
        if (!ok(p, o)) continue;
        add(sym, p[0], p[1], o.s[0] + R() * (o.s[1] - o.s[0]), o.md); got++;
      }
    };
    add('cap', CAP[0], CAP[1], 1.25, 90); add('ship', 98, 150, 1.4, 70); add('cath', 175, 215, 1.2, 60); add('obel', 566, 372, .8, 20);
    add('snt', 838, 268, 1.3, 50); add('rtm', 845, 392, 1.5, 64);
    add('sptree', SPIRIT.tree[0], SPIRIT.tree[1], 1.1, 40); add('stones', SPIRIT.stones[0], SPIRIT.stones[1], 1.3, 26);
    [[420, 232], [520, 226], [690, 236]].forEach(p => add('fring', p[0], p[1], 1.2, 16));
    /* 아실레인: 수도 주변 농경지 · 도시 · 요새 */
    scatter('asilain', 'field', 14, { c: [[CAP[0], CAP[1] - 30]], r: 100, md: 40, s: [.9, 1.3] });
    scatter('asilain', 'town', 8, { md: 55, s: [1, 1.4], x: [430, 940], y: [300, 560] });
    scatter('asilain', 'fort', 3, { md: 80, s: [1, 1.2], x: [430, 940], y: [300, 560] });
    scatter('asilain', 'swamp', 8, { c: [[650, 520]], r: 30, md: 18, s: [.9, 1.2] });
    scatter('asilain', 'oak', 70, { c: [[480, 455], [760, 480], [720, 545], [580, 470]], r: 42, md: 13, s: [.8, 1.1] });
    scatter('asilain', 'pine', 30, { c: [[480, 455], [790, 520]], r: 38, md: 12, s: [.8, 1.1] });
    ridge(SPINE, 'mtn', 34, { sp: 16, md: 26, s: [.9, 1.4] });
    ridge(SER, 'mtn', 22, { sp: 20, md: 26, s: [.8, 1.3] });
    /* 아실레인 북동: 사막 · 고대 유적 · 오아시스 */
    scatter('asilain', 'pyr', 3, { c: [[885, 400], [835, 405]], r: 35, md: 42, s: [1.1, 1.5], poly: DESERT, in: 8 });
    scatter('asilain', 'temple', 2, { c: [[860, 395], [820, 380], [850, 300]], r: 40, md: 30, s: [1, 1.3], poly: DESERT, in: 8 });
    scatter('asilain', 'obel', 5, { c: [[860, 395], [820, 385]], r: 50, md: 20, s: [.9, 1.3], poly: DESERT, in: 8 });
    scatter('asilain', 'col', 6, { c: [[860, 395], [820, 385]], r: 50, md: 18, s: [.9, 1.2], poly: DESERT, in: 8 });
    scatter('asilain', 'dune', 26, { c: [[850, 345], [880, 400]], r: 70, md: 16, s: [.9, 1.3], poly: DESERT });
    scatter('asilain', 'palm', 7, { c: [[800, 326]], r: 30, md: 11, s: [.9, 1.2], in: 4 });
    /* 마르카느: 북쪽일수록 설산 · 빙하, 남부 경계는 원시림 */
    NR.forEach(r => ridge(r, 'mtnS', 24, { sp: 18, md: 24, s: [.8, 1.3] }));
    scatter('marcane', 'shard', 22, { y: [80, 140], md: 15, s: [.7, 1.1] });
    scatter('marcane', 'snow', 80, { y: [80, 170], md: 11, s: [.8, 1.2] });
    scatter('marcane', 'wisp', 34, { y: [95, 255], md: 14, s: [.8, 1.2] });
    scatter('marcane', 'dpine', 100, { poly: DKP, dk: 1, x: [225, 355], y: [110, 290], md: 8, s: [.8, 1.3] });
    scatter('marcane', 'deadtree', 16, { poly: DKP, dk: 1, x: [225, 355], y: [110, 290], md: 14, s: [.8, 1.1] });
    scatter(null, 'swamp', 6, { poly: SWP, sw: 1, x: [785, 890], y: [245, 292], md: 9, s: [.9, 1.2], in: 6 });
    scatter(null, 'mang', 14, { poly: SWP, sw: 1, x: [785, 890], y: [245, 292], md: 12, s: [.9, 1.2], in: 6 });
    scatter(null, 'deadtree', 6, { poly: SWP, sw: 1, x: [785, 890], y: [245, 292], md: 14, s: [.8, 1.1], in: 6 });
    scatter('marcane', 'pine', 110, { y: [160, 262], md: 11, s: [.75, 1.1], pr: p => Math.min(1, (p[1] - 140) / 70) });
    scatter('marcane', 'pine', 180, { c: [[420, 258], [560, 252], [690, 205], [780, 248]], r: 45, md: 10, s: [.75, 1.1] });
    scatter('marcane', 'oak', 40, { c: [[420, 258], [560, 255], [700, 235], [780, 252]], r: 40, md: 14, s: [.8, 1.1] });
    /* 지옥의 흉터 · 외계침공지역 */
    scatter('scar', 'spike', 14, { md: 24, s: [.8, 1.3] });
    scatter('scar', 'crater', 4, { md: 22, s: [.9, 1.2] });
    scatter('scar', 'deadtree', 38, { md: 12, s: [.8, 1.1] });
    scatter('invasion', 'crater', 9, { md: 22, s: [.9, 1.2], in: 10 });
    scatter('invasion', 'pod', 14, { md: 15, s: [.9, 1.2], in: 10 });
    scatter('invasion', 'tent', 8, { md: 16, s: [.9, 1.2], in: 10 });
    /* 균열지대: 큰 균열 하나, 나머지는 황무지 */
    scatter('rift', 'crys', 9, { c: [[312, 412]], r: 52, md: 22, s: [.9, 1.2], in: 10 });
    scatter('rift', 'rock', 46, { md: 15, s: [.8, 1.3] });
    scatter('rift', 'deadtree', 22, { md: 18, s: [.8, 1.1] });
    scatter('rift', 'wcr', 22, { md: 26, s: [.9, 1.3] });
    SPOTS = out;
    const mk = a => a.sort((p, q) => p[2] - q[2]).map(i => `<use href="#stI${i[0]}" transform="translate(${i[1].toFixed(0)} ${i[2].toFixed(0)}) scale(${i[3].toFixed(2)})"/>`).join('');
    ICONT = mk(out.filter(i => ['cap', 'town', 'fort', 'field'].includes(i[0])));
    ICONS = mk(out.filter(i => !['cap', 'town', 'fort', 'field'].includes(i[0])));
    return ICONS;
  }
  /* 균열(CHP)은 icons()가 쓰므로 먼저 만든다 */
  const nzf = (k, sd) => { const h = Math.sin(k * 12.9898 + sd * 78.233) * 43758.5453; return h - Math.floor(h); };
  const chasm = (cp, wm, sd) => {
    const pts = spl(cp, .0625), n = pts.length, A = [], B = [], C = [], tk = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const w = wm * Math.pow(Math.sin(Math.PI * i / (n - 1)), .55) / 2, wl = w * (.7 + .6 * nzf(i, sd)), wr = w * (.7 + .6 * nzf(i + 500, sd));
      const nx = -dy / l, ny = dx / l, jj = (nzf(i + 900, sd) - .5) * 3;
      A.push([p[0] + nx * wl, p[1] + ny * wl]); B.push([p[0] - nx * wr, p[1] - ny * wr]); C.push([p[0] + nx * jj, p[1] + ny * jj]);
      if (i % 2 && w > 2) {
        const t = 3 + 4 * nzf(i + 300, sd);
        tk.push('M' + f1([p[0] + nx * wl, p[1] + ny * wl]) + 'l' + (nx * t).toFixed(1) + ' ' + (ny * t).toFixed(1));
        tk.push('M' + f1([p[0] - nx * wr, p[1] - ny * wr]) + 'l' + (-nx * t).toFixed(1) + ' ' + (-ny * t).toFixed(1));
      }
    });
    const poly = A.concat(B.slice().reverse()), sh = A.map((p, i) => [(p[0] + B[i][0]) / 2 + (p[0] - B[i][0]) * .12, (p[1] + B[i][1]) / 2 + (p[1] - B[i][1]) * .12]);
    return { poly, d: 'M' + poly.map(f1).join('L') + 'Z', inner: 'M' + sh.map(f1).join('L') + 'Z', mid: line(C), ticks: tk.join('') };
  };
  const PC = [312, 412];
  const CH = chasm([[301,372],[312,392],[319,414],[310,434],[318,454]], 26, 3);
  const CHP = CH.poly;
  const ring = (rx, ry, w, o, da) => `<ellipse cx="${PC[0]}" cy="${PC[1]}" rx="${rx}" ry="${ry}" fill="none" stroke="#8fc3b8" stroke-width="${w}" opacity="${o}"${da ? ` stroke-dasharray="${da}"` : ''}/>`;
  const CHASM = ring(48, 62, 10, .18) + ring(38, 50, 1.3, .85, '3 4') + ring(28, 38, 1, .7, '1 3') + `<path d="${CH.ticks}" fill="none" stroke="${INK}" stroke-width=".8"/><path d="${CH.d}" fill="#2a190d" stroke="${INK}" stroke-width="1.6" stroke-linejoin="miter"/><path d="${CH.inner}" fill="#5fb3a6" fill-opacity=".6"/><path d="${CH.mid}" fill="none" stroke="#e2f7f1" stroke-width="1.4" opacity=".85"/>`;
  const RIVC = [[[[520, 140], [540, 200], [545, 260], [550, 320]], 2, 7], [[[790, 140], [760, 200], [740, 250], [690, 310], [636, 366]], 1.5, 6], [[[628, 385], [650, 430], [680, 470], [705, 500], [716, 520]], 4, 10], [[[562, 412], [552, 450], [540, 490], [CAP[0], CAP[1] + 6]], 2, 9]];
  const RIV = RIVC.map(([c, a, b]) => `<path d="${river(c, a, b)}"/>`).join('');
  const ROADC = [
    [[CAP[0], CAP[1]], [600, 505], [660, 470], [720, 420], [780, 390], [840, 350]],
    [[CAP[0], CAP[1]], [480, 480], [470, 420], [470, 330], [500, 285], [560, 250], [600, 200], [650, 160]]
  ];
  const ROADS = ROADC.map(c => `<path d="${'M' + spl(c).map(f1).join('L')}"/>`).join('');
  const WCR = [
    [[300, 395], [270, 388], [240, 395]], [[325, 395], [360, 380], [396, 388]], [[312, 440], [290, 470], [270, 500]],
    [[322, 440], [350, 470], [385, 490]], [[310, 378], [305, 345], [320, 320]]
  ].map((c, i) => line(fract(c, i + 20, 3, .3, true)));
  const CRACKS = WCR.map(d => `<path d="${d}" stroke-width="4" opacity=".12"/><path d="${d}" stroke-width="1" opacity=".7"/>`).join('');
  const AURORA = [112, 130, 148].map((y, i) => `<path d="M${380 + i * 40} ${y}Q560 ${y - 30} 700 ${y + 6}T${900 - i * 20} ${y - 6}" stroke-width="9" stroke-dasharray="2 4" opacity=".2"/>`).join('');
  /* ---- 줌 단계별 세부 묘사: lv1 자연경관 / lv2 마을·성·항구 구조 / lv3 생활상 ---- */
  const DS = (() => {
    const S2 = (id, inner) => `<g id="stD${id}" stroke="${INK}" stroke-width=".35" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
    return [
      S2('hse', '<path d="M-3 0V-3h6V0z" fill="#ead9ae"/><path d="M-3.8-2.8L0-6l3.8 3.2z" fill="#9a5230"/><path d="M-.7 0v-1.8h1.4V0z" fill="#4a2c16" stroke="none"/>'),
      S2('hse2', '<path d="M-5 0V-2.6h10V0z" fill="#e4d2a4"/><path d="M-5.8-2.4L-3-5.4h6l2.8 3z" fill="#7d4527"/><path d="M-1 0v-1.6h2V0z" fill="#4a2c16" stroke="none"/>'),
      S2('hse3', '<path d="M-3 0V-3.4h6V0z" fill="#d9ccb0"/><path d="M-3.8-3.2L0-6.2l3.8 3z" fill="#6e4a38"/><path d="M1.4-5.3v-2h1v2.6" fill="#8a7a66"/>'),
      S2('well', '<circle r="1.4" cy="-1" fill="#b8c4b8"/><path d="M-1.6-1v-2.2h3.2V-1"/>'),
      S2('church', '<path d="M-3 0V-4h6V0z" fill="#efe3c4"/><path d="M-3.8-3.8L0-6.5l3.8 2.7z" fill="#6e4a38"/><path d="M0-6.5v-2.4M-1-7.8h2"/>'),
      S2('barn', '<path d="M-4 0V-3.2l4-2.2 4 2.2V0z" fill="#b25a3a"/><path d="M-1.2 0v-2.4h2.4V0" fill="#3b2410" stroke="none"/>'),
      S2('mill', '<path d="M-2 0L-1.2-5h2.4L2 0z" fill="#e9dcb8"/><path d="M0-5L-5-8M0-5L5-2M0-5L5-8M0-5L-5-2"/>'),
      S2('tent2', '<path d="M-4 0L0-5l4 5z" fill="#c9b27a"/><path d="M0-5L-1 0h2z" fill="#3b2410" fill-opacity=".5" stroke="none"/>'),
      S2('tower', '<path d="M-2 0V-6h4V0z" fill="#d9ccb0"/><path d="M-2.4-6h4.8M-2-6.8h1M-.5-6.8h1M1-6.8h1"/>'),
      S2('keep', '<path d="M-4 0V-6h8V0z" fill="#d6c9ac"/><path d="M-4.5-6h9M-4-7h1.4M-1-7h2M2.6-7H4"/><path d="M-1 0v-2.6h2V0" fill="#3b2410" stroke="none"/>'),
      S2('lamp', '<path d="M-2 0L-1-8h2L2 0z" fill="#efe3c4"/><path d="M-1.6-8h3.2l-.4-2h-2.4z" fill="#a8412a"/><circle cy="-9" r=".8" fill="#ffe08a" stroke="none"/>'),
      S2('boat', '<path d="M-3 0Q0 1.6 3 0L2-1H-2z" fill="#8a5a34"/><path d="M0-1V-5l2.4 3.6z" fill="#f2e8cc"/>'),
      S2('ship', '<path d="M-6 0Q0 3 6 0L4.5-2h-9z" fill="#6b4224"/><path d="M-1-2V-8M2-2V-7"/><path d="M-1-8l-3 5h3zM2-7l3 4.6H2z" fill="#f2e8cc"/>'),
      S2('sheep', '<ellipse rx="1" ry=".7" cy="-.7" fill="#fbf6e6" stroke-width=".25"/><circle cx="1" cy="-.9" r=".35" fill="#3b2410" stroke="none"/>'),
      S2('ppl', '<circle r=".4" cy="-1.3" fill="#3b2410" stroke="none"/><path d="M0-.9V0" stroke-width=".35"/>'),
      S2('camel', '<path d="M-2.4-1.4Q-1.6-2.8-.8-1.4Q0-2.8.8-1.4L2.4-1.8l.6-.9.5.4-.6 1.2M-2-1.4V0M-1-1.4V0M1-1.4V0M2-1.6V0" fill="none" stroke-width=".4"/>'),
      S2('flag', '<path d="M0 0V-4"/><path class="st-flag" d="M0-4h2.6l-.8.9.8.9H0z" fill="#a8412a" stroke-width=".25"/>'),
      S2('smoke', '<g class="st-smk"><circle r=".7" fill="#eee8da" fill-opacity=".8" stroke="none"/><circle cx=".5" cy="-1.5" r=".9" fill="#eee8da" fill-opacity=".6" stroke="none"/></g>'),
      S2('tuft', '<path d="M-1.6 0L-2.2-2.4M0 0V-3M1.6 0L2.2-2.4" fill="none" stroke="#6a7a3a" stroke-width=".5"/>'),
      S2('reed', '<path d="M-1 0V-4M0 0V-5M1 0V-3.6" fill="none" stroke="#6a7a4a" stroke-width=".45"/><ellipse cy="-5" rx=".5" ry="1" fill="#8a5a34" stroke="none"/>'),
      S2('hill', '<path d="M-6 0Q-3-4 0-3T6 0" fill="#e8d9ad" fill-opacity=".7" stroke-width=".4"/><path d="M-3-1.4Q-1-.6 1-1.4" fill="none" stroke-width=".3"/>'),
      S2('sap', '<circle r="1.6" cy="-1.4" fill="#6f8a4a" fill-opacity=".85"/><circle cx="1.2" cy="-.9" r="1" fill="#5a7440" fill-opacity=".85"/>'),
      S2('drift', '<path d="M-5 0Q-3-3 0-2T5 0z" fill="#f4f8f8" fill-opacity=".85" stroke-width=".3"/>'),
      S2('floe', '<path d="M-4 0L-2-2 2-1.6 4 .4 1 1.6-3 1.2z" fill="#eef5f5" stroke-width=".4"/>'),
      S2('wv', '<path d="M-3 0q1.5-1.6 3 0t3 0" fill="none" stroke="#4d6b69" stroke-width=".5"/>'),
      S2('hut', '<path d="M-2.5 0V-2h5V0z" fill="#9a7a52"/><path d="M-3.2-1.8L0-4.4l3.2 2.6z" fill="#f2f6f6"/><path d="M1.2-3.6v-1.6h1v2" fill="#6e4a38"/>'),
      S2('ruw', '<path d="M-4 0V-2.4l1.4.8 1.4-1.8 1.4 1.4 1.4-1 1.4.6V0z" fill="#8a7a66"/>'),
      S2('rune', '<path d="M0-3L1.4 0 0 3-1.4 0z" fill="#8fd0c4" fill-opacity=".85" stroke-width=".3"/>'),
      S2('hay', '<path d="M-2 0Q-2.2-3 0-3.4Q2.2-3 2 0z" fill="#d6b45a"/>'),
      S2('sph', '<path d="M-3 0V-1.4Q-3-2.4-1.6-2.4L-.6-3.6Q.4-4.4 1.2-3.4L1.4-2.4H3V0z" fill="#d6c08a"/>'),
      S2('brg', '<path d="M-4 0Q0-3 4 0" fill="none" stroke="#7a5230" stroke-width="1.8"/><path d="M-4 0Q0-3 4 0" fill="none" stroke="#b58a58" stroke-width=".8"/>'),
      S2('pbl', '<circle cx="-1.2" r=".6" fill="#b9a67c"/><circle cx=".8" cy=".5" r=".5" fill="#a89870"/><circle cx="2" cy="-.3" r=".4" fill="#b9a67c"/>'),
      S2('thorn', '<path d="M-3 0l1-3 1 2 1-3 1 3 1-2 1 3" fill="none" stroke="#3a2a30" stroke-width=".5"/>'),
      S2('eye', '<circle r=".45" fill="#ff5a4a" stroke="none"/><circle cx="1.4" r=".45" fill="#ff5a4a" stroke="none"/>'),
      S2('sprt', '<circle cy="-4" r="4" fill="url(#stGl1)" stroke="none"/><path d="M0 0q-1.6-3 0-5.5q1.6 2.5 0 5.5z" fill="#e8fff8" fill-opacity=".85" stroke="none"/><circle cy="-6" r=".9" fill="#fff" stroke="none"/>'),
      S2('wsp', '<circle r="3" fill="url(#stGl1)" stroke="none"/><circle r=".8" fill="#f2fffb" stroke="none"/>'),
      S2('wsg', '<circle r="3" fill="url(#stGl2)" stroke="none"/><circle r=".8" fill="#fff3c4" stroke="none"/>'),
      S2('stat', '<path d="M0 0V-1.2q-2-1-1-2.6t1-2.4q2 .6 1.2 2.4" fill="none" stroke="#3f6a45" stroke-width=".9"/><circle cx="1.2" cy="-6.2" r=".6" fill="#3f6a45" stroke="none"/>'),
      S2('torch', '<path d="M0 0V-3"/><path class="st-fire" d="M0-3q-1-1.4 0-2.6q1 1.2 0 2.6z" fill="#ffb347" stroke="none"/>'),
      S2('fire', '<path class="st-fire" d="M0 0q-1.2-1.6 0-3q1.2 1.4 0 3z" fill="#ff9a3c" stroke="none"/><path d="M-1.4 .2h2.8"/>'),
      S2('bird', '<path d="M-1.6 0q.8-1 1.6 0q.8-1 1.6 0" fill="none" stroke-width=".4"/>'),
      S2('stm', '<g class="st-stm"><circle r="1.1" fill="#f4f8f8" fill-opacity=".7" stroke="none"/><circle cx=".6" cy="-1.8" r="1.3" fill="#f4f8f8" fill-opacity=".5" stroke="none"/></g>'),
      S2('fall', '<path d="M-2 0V-8h4V0z" fill="#cfe8ee"/><path d="M-1-8V0M0-8V0M1-8V0" stroke-width=".3"/><ellipse rx="3" ry="1" fill="#e8f6f8"/>')
    ].join('');
  })();

  const PLACES = [
    { n: '고대 원시림', at: [560, 262], lv: 1 }, { n: '북방 설산', at: [420, 112], lv: 1 }, { n: '중앙 산맥', at: [440, 335], lv: 1 },
    { n: '중앙 대호', at: [566, 396], lv: 1 }, { n: '오아시스', at: [800, 300], lv: 1 }, { n: '고대유물신전', at: [845, 378], lv: 1 },
    { n: '시공 균열', at: [PC[0], PC[1] + 64], lv: 1 }, { n: '제국 수도', at: [CAP[0], CAP[1] - 44], lv: 1 },
    { n: '어둠숲', at: [285, 205], lv: 1 }, { n: '정령수', at: [SPIRIT.tree[0], SPIRIT.tree[1] + 14], lv: 1 }, { n: '빙호', at: [SPIRIT.ice[0], SPIRIT.ice[1] + 22], lv: 1 },
    { n: '뱀의 늪', at: [838, 243], lv: 1 }, { n: '뱀신전', at: [872, 276], lv: 2 }, { n: '정령의 샘', at: [SPIRIT.spring[0], SPIRIT.spring[1] + 14], lv: 2 },
    { n: '고대 거석군', at: [SPIRIT.stones[0], SPIRIT.stones[1] + 10], lv: 2 }, { n: '정령 온천', at: [SPIRIT.hot[0], SPIRIT.hot[1] + 14], lv: 2 }, { n: '은빛 폭포', at: [SPIRIT.fall[0], SPIRIT.fall[1] + 14], lv: 2 },
    { n: '교두보', at: [98, 166], lv: 2 }, { n: '무너진 성당', at: [175, 238], lv: 2 }
  ];
  let DET = null;
  function detail() {
    if (DET) return DET;
    icons();
    let sd = 23;
    const D = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const U = (sym, x, y, s, r) => `<use href="#stD${sym}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${r ? ' rotate(' + r.toFixed(0) + ')' : ''}${s && s !== 1 ? ' scale(' + s.toFixed(2) + ')' : ''}"/>`;
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const dry = p => inP(p, coastPts) && !WAT.some(l => inP(p, l)) && !inP(p, CHP);
    const inR = (reg, p) => inP(p, RP[reg]);
    const land = [[], [], []], sea = [[], []], L = (lv, s) => land[lv - 1].push(s), W = (lv, s) => sea[lv - 1].push(s);
    const town = SPOTS.filter(i => ['town', 'cap', 'fort'].includes(i[0]));
    const farTown = p => !town.some(i => dist([i[1], i[2]], p) < 16);
    const sample = (n, test, fn, box) => {
      const b = box || [60, 940, 80, 620]; let t = n * 30, g = 0;
      while (g < n && t--) { const p = [b[0] + D() * (b[1] - b[0]), b[2] + D() * (b[3] - b[2])]; if (!dry(p) || (test && !test(p))) continue; fn(p); g++; }
    };
    const grp = (a, at) => a.length ? `<g ${at}>${a.join('')}</g>` : '';
    const ax = (p, q) => `M${f1(p)}L${f1(q)}`;

    /* ===== lv1: 자연경관 ===== */
    sample(150, p => inR('asilain', p) && !inP(p, DESERT) && farTown(p), p => L(1, U('tuft', p[0], p[1], .8 + D() * .5)));
    sample(40, p => (inR('asilain', p) || inR('marcane', p)) && !inP(p, DESERT) && farTown(p), p => L(1, U('hill', p[0], p[1], .8 + D() * .6)));
    sample(26, p => inR('marcane', p) && p[1] < 150, p => L(1, U('drift', p[0], p[1], .8 + D() * .6)));
    LKP.forEach(l => l.forEach((p, k) => { if (k % 2 === 0 && D() < .6) L(1, U('reed', p[0], p[1] + 1, .9)); }));
    [[[520, 140], [540, 200], [545, 260], [550, 320]], [[790, 140], [760, 200], [740, 250], [690, 310], [636, 366]], [[628, 385], [650, 430], [680, 470], [705, 500], [716, 520]], [[562, 412], [552, 450], [540, 490], [CAP[0], CAP[1]]]]
      .forEach(c => spl(c).forEach((p, k) => { if (k % 5 === 0 && D() < .6) { const q = [p[0] + (D() - .5) * 8, p[1] + (D() - .5) * 4]; if (dry(q)) L(1, U('reed', q[0], q[1], .8)); } }));
    const rip = [], rcr = [];
    sample(90, p => inP(p, DESERT) && inR('asilain', p), p => rip.push(`M${f1(p)}q3-2.2 6 0t6 0`));
    sample(28, p => inR('rift', p), p => rcr.push(`M${f1(p)}l3-2 2 3 3-1`));
    L(1, grp(rip.map(d => `<path d="${d}"/>`), 'fill="none" stroke="#8a6a3a" stroke-width=".5" opacity=".6"'));
    L(1, grp(rcr.map(d => `<path d="${d}"/>`), `fill="none" stroke="${INK}" stroke-width=".5" opacity=".6"`));
    SPOTS.filter(i => i[0] === 'crater').forEach(i => L(1, `<ellipse cx="${i[1].toFixed(0)}" cy="${(i[2] + 1).toFixed(0)}" rx="10" ry="6" fill="${INK}" fill-opacity=".14"/>`));
    for (let i = 0; i < coastPts.length; i += 6) {
      const p = coastPts[i], a = coastPts[(i + coastPts.length - 3) % coastPts.length], b = coastPts[(i + 3) % coastPts.length];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      let q = [p[0] + nx * 9, p[1] + ny * 9]; if (inP(q, coastPts)) q = [p[0] - nx * 9, p[1] - ny * 9];
      if (!inP(q, coastPts)) W(1, U('wv', q[0], q[1], .8 + D() * .4));
    }
    coastPts.forEach((p, i) => { if (p[1] < 100 && i % 3 === 0) { const q = [p[0], p[1] - 10 - D() * 12]; if (!inP(q, coastPts)) W(1, U('floe', q[0], q[1], .7 + D() * .6)); } });
    PLACES.forEach(p => L(p.lv, `<text class="st-pl" x="${p.at[0].toFixed(0)}" y="${p.at[1].toFixed(0)}">${p.n}</text>`));

    /* ===== lv2: 마을 · 성 · 항구 · 유적 ===== */
    const plot = (x, y, w, h) => {
      let f = ''; for (let k = -h + 1.2; k < h; k += 1.6) f += `M${(x - w + .6).toFixed(1)} ${(y + k).toFixed(1)}h${(2 * w - 1.2).toFixed(1)}`;
      return `<path d="M${(x - w).toFixed(1)} ${(y - h).toFixed(1)}h${2 * w}v${2 * h}h${-2 * w}z" fill="${['#d9c17a', '#c9b870', '#b9a965'][(D() * 3) | 0]}" fill-opacity=".55" stroke="${INK}" stroke-width=".4"/><path d="${f}" fill="none" stroke="#7a5a2c" stroke-width=".3" opacity=".7"/>`;
    };
    const village = (x, y, n) => {
      const a = D() * 3.14, ca = Math.cos(a), sa = Math.sin(a), len = 6 + n * 1.3, hs = [];
      L(2, `<path d="M${f1([x - ca * len, y - sa * len * .8])}Q${(x - sa * 3).toFixed(1)} ${(y + ca * 3).toFixed(1)} ${f1([x + ca * len, y + sa * len * .8])}" fill="none" stroke="#c9b27a" stroke-width="2.2" stroke-linecap="round"/>`);
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) - .5 : 0, side = i % 2 ? 1 : -1, off = 3.6 + D() * 2.4, r = D();
        hs.push([x + ca * t * len * 2 - sa * side * off, y + sa * t * len * 1.6 + ca * side * off * .8, r < .22 ? 'hse2' : r < .4 ? 'hse3' : 'hse']);
      }
      hs.push([x + sa * 7, y - ca * 6, n > 6 ? 'church' : 'well'], [x - sa * 8, y + ca * 7, 'barn']);
      hs.filter(h => dry(h)).sort((p, q) => p[1] - q[1]).forEach(h => {
        L(2, U(h[2], h[0], h[1], .95));
        if (h[2] === 'hse3' || D() < .22) L(3, U('smoke', h[0] + 2, h[1] - 6.5, 1));
      });
      for (let i = 0; i < 3; i++) L(3, U('ppl', x + (D() - .5) * len * 1.6, y + (D() - .5) * 6, 1));
      if (D() < .7) { const q = [x + (D() - .5) * 30, y + 12 + D() * 5]; if (dry(q)) { L(2, U('hay', q[0], q[1], 1)); L(2, U('hay', q[0] + 3, q[1] + 1, .9)); } }
      if (D() < .4) { const q = [x + 16 + D() * 6, y - 4]; if (dry(q)) L(2, U('mill', q[0], q[1], 1)); }
      if (D() < .5) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const q = [x - 8 + i * 5, y - 14 - j * 4]; if (dry(q)) L(2, U('sap', q[0], q[1], .7)); }
    };
    SPOTS.filter(i => i[0] === 'town').forEach(i => village(i[1], i[2], 5 + ((D() * 4) | 0)));
    SPOTS.filter(i => i[0] === 'fort').forEach(i => {
      const x = i[1], y = i[2], w = 9, h = 7;
      L(2, `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="14" ry="11" fill="#7fa79c" fill-opacity=".5" stroke="${INK}" stroke-width=".4"/>`);
      L(2, `<path d="M${x - w} ${y - h}h${2 * w}v${2 * h}h${-2 * w}z" fill="#e4d5ab" stroke="${INK}" stroke-width="1"/>` + [[-w, -h], [w, -h], [-w, h], [w, h]].map(c => U('tower', x + c[0], y + c[1] + 2, .7)).join('') + U('keep', x, y + 3, .8) + U('tent2', x + w + 5, y + h, .6) + U('tent2', x - w - 5, y + h - 1, .6));
      L(3, U('flag', x - w, y - h - 2, .9) + U('flag', x + w, y - h - 2, .9) + U('ppl', x, y + 4, 1) + U('ppl', x + 3, y + 5, 1));
    });
    SPOTS.filter(i => i[0] === 'field' && dist([i[1], i[2]], CAP) > 54).forEach(i => {
      L(2, plot(i[1], i[2], 6, 4)); if (D() < .6) { L(3, U('sheep', i[1] - 2, i[2] + 1, 1) + U('sheep', i[1] + 2, i[2], 1)); }
    });
    /* 수도: 성벽 · 도로 · 시가지 · 항구 */
    {
      const cx = CAP[0], cy = CAP[1] - 2, rx = 36, ry = 25, hs = [], st = [];
      for (let k = 0; k < 8; k++) { const a = k * .785 + .39; st.push(ax([cx, cy], [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])); }
      [[.3, 8], [.55, 14], [.8, 20]].forEach(([f, n]) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + f; if (Math.abs(((a * 8 / 6.283 - .5) % 1)) < .12) continue; const r = D(); hs.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f, r < .3 ? 'hse2' : r < .5 ? 'hse3' : 'hse']); } });
      L(2, `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="42" ry="32" fill="#e6d3a3"/><ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx}" ry="${ry}" fill="#f0e2ba" stroke="${INK}" stroke-width="1.6"/><ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx * .55}" ry="${ry * .55}" fill="none" stroke="#c9b27a" stroke-width="1.4"/><path d="${st.join('')}" stroke="#c9b27a" stroke-width="1.6" fill="none"/>`);
      hs.sort((p, q) => p[1] - q[1]).forEach(h => { L(2, U(h[2], h[0], h[1] + 2, .7)); if (D() < .2) L(3, U('smoke', h[0] + 1.5, h[1] - 3, .8)); });
      L(2, `<use href="#stIcath" transform="translate(${cx.toFixed(0)} ${(cy + 5).toFixed(0)}) scale(.5)"/>`);
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, tx = cx + Math.cos(a) * rx, ty = cy + Math.sin(a) * ry + 2; L(2, U('tower', tx, ty, .8)); if (k % 3 === 0) L(3, U('flag', tx, ty - 5, .9)); }
      for (let k = 0; k < 12; k++) L(3, U('ppl', cx + (D() - .5) * 40, cy + (D() - .5) * 28, 1));
      L(2, `<ellipse cx="${(cx - 10).toFixed(0)}" cy="${(cy + 8).toFixed(0)}" rx="9" ry="5" fill="#e0cd9a" stroke="${INK}" stroke-width=".4"/>` + [-4, 0, 4].map(o => U('tent2', cx - 10 + o * 1.6, cy + 9, .5)).join('') + U('keep', cx, cy - 15, 1.3));
      [[cx - 52, cy - 6], [cx + 54, cy - 10]].forEach(q => { if (dry(q)) L(2, U('mill', q[0], q[1], 1.1)); });
      const by = cy + 28;
      [-14, 0, 14].forEach(o => W(2, `<path d="M${cx + o} ${by - 6}V${by + 16}" stroke="#7a5230" stroke-width="2"/><path d="M${cx + o} ${by - 6}V${by + 16}" stroke="#b58a58" stroke-width="3.4" stroke-dasharray=".8 1" opacity=".9"/>`));
      W(2, U('ship', cx - 26, by + 18, 1) + U('ship', cx + 28, by + 22, 1.1) + U('boat', cx - 7, by + 20, 1) + U('boat', cx + 7, by + 18, 1) + U('boat', cx + 20, by + 12, .9) + U('lamp', cx + 40, by + 4, 1));
    }
    /* 숲 하층 · 오두막 · 빙하 균열 */
    SPOTS.filter(i => i[0] === 'pine' || i[0] === 'oak').forEach(i => { if (D() < .55) { const q = [i[1] + (D() - .5) * 12, i[2] + 2 + D() * 3]; if (dry(q)) L(2, U('sap', q[0], q[1], .8 + D() * .4)); } });
    sample(3, p => inR('marcane', p) && p[1] > 170 && farTown(p), p => { L(2, U('hut', p[0], p[1], 1.1)); L(3, U('smoke', p[0] + 3, p[1] - 6, 1)); });
    sample(1, p => inR('marcane', p) && p[1] > 240 && p[0] > 480 && p[0] < 700, p => { L(2, U('tower', p[0], p[1], 1)); L(3, U('flag', p[0], p[1] - 6, .8)); });
    const ice = []; sample(14, p => inR('marcane', p) && p[1] < 135, p => ice.push(`M${f1(p)}l3-1.6 2.5 2.4 3-1.2 2 2`));
    L(2, grp(ice.map(d => `<path d="${d}"/>`), 'fill="none" stroke="#6f9a90" stroke-width=".6" opacity=".8"'));
    /* 호수 · 오아시스 · 대상(隊商) · 발굴지 */
    for (let k = 0, g = 0; g < 4 && k < 80; k++) { const p = [505 + D() * 125, 320 + D() * 92]; if (inP(p, LKP[0]) && dist(p, [566, 368]) > 16) { L(2, U('boat', p[0], p[1], 1)); g++; } }
    L(2, U('tower', 566, 372, .8));
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, p = [800 + Math.cos(a) * (24 + D() * 6), 326 + Math.sin(a) * (20 + D() * 5)]; if (dry(p)) L(2, U('tent2', p[0], p[1], .8)); }
    const car = spl([[742, 300], [775, 372], [830, 395], [900, 380]]);
    L(2, `<path d="M${car.map(f1).join('L')}" fill="none" stroke="#8a6a3a" stroke-width=".7" stroke-dasharray="2 2" opacity=".7"/>`);
    car.forEach((p, k) => { if (k % 5 === 2 && dry(p)) L(2, U('camel', p[0], p[1], 1)); });
    SPOTS.filter(i => i[0] === 'pyr' || i[0] === 'temple').forEach(i => {
      for (let k = 0; k < 3; k++) { const p = [i[1] + (D() - .5) * 36, i[2] + 4 + D() * 8]; if (dry(p)) L(2, k ? U('rock', p[0], p[1], .6) : U('tent2', p[0], p[1], .7)); }
    });
    /* 흉터 · 침공 · 균열 */
    sample(14, p => inR('scar', p), p => L(2, U('ruw', p[0], p[1], .9)));
    L(2, `<ellipse cx="98" cy="152" rx="18" ry="12" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="2 2" opacity=".7"/><ellipse cx="98" cy="152" rx="28" ry="18" fill="none" stroke="${INK}" stroke-width=".4" stroke-dasharray="1 3" opacity=".6"/>`);
    const rn = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; rn.push(ax([PC[0] + Math.cos(a) * 20, PC[1] + Math.sin(a) * 27], [PC[0] + Math.cos(a) * 24, PC[1] + Math.sin(a) * 32])); }
    L(2, `<ellipse cx="${PC[0]}" cy="${PC[1]}" rx="22" ry="29" fill="none" stroke="#8fc3b8" stroke-width=".7" opacity=".9"/><path d="${rn.join('')}" stroke="#8fc3b8" stroke-width=".7" opacity=".9"/>`);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + .3; L(2, `<g class="st-fl" style="animation-delay:-${(k * .6).toFixed(1)}s">${U('rune', PC[0] + Math.cos(a) * (28 + D() * 10), PC[1] + Math.sin(a) * (36 + D() * 10), .7 + D() * .5)}</g>`); }

    /* ===== 마르카느 정령 지대 · 어둠숲 · 뱀의 늪 · 신전 ===== */
    const gl = (x, y, r, g) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" fill="url(#stGl${g})" class="st-gl"/>`;
    [[SPIRIT.spring, 22], [SPIRIT.tree, 34], [SPIRIT.ice, 38], [SPIRIT.stones, 22], [SPIRIT.hot, 20], [SPIRIT.fall, 18]].forEach(([p, r]) => L(1, gl(p[0], p[1], r, 1)));
    L(1, gl(845, 392, 32, 2)); L(1, gl(838, 268, 22, 1));
    sample(12, p => inP(p, DKP), p => L(1, `<ellipse cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" rx="${(12 + D() * 8).toFixed(0)}" ry="4" fill="#cfc6dc" fill-opacity=".14"/>`), [225, 355, 110, 290]);
    sample(8, p => inP(p, SWP), p => L(1, `<ellipse cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" rx="${(10 + D() * 6).toFixed(0)}" ry="3" fill="#e6efe0" fill-opacity=".2"/>`), [785, 890, 245, 292]);
    PONDS.forEach(l => l.forEach((p, k) => { if (k % 2 === 0 && D() < .7) L(1, U('reed', p[0], p[1] + 1, .9)); }));
    SPOTS.filter(i => i[0] === 'mtn' || i[0] === 'mtnS').forEach(i => { for (let k = 0; k < 2; k++) { const q = [i[1] + (D() - .5) * 26, i[2] + 2 + D() * 5]; if (dry(q)) L(1, U('pbl', q[0], q[1], .9)); } });
    const rp = ROADC.flatMap(c => spl(c));
    SPOTS.filter(i => i[0] === 'town').forEach(i => {
      let b = null, bd = 1e9; rp.forEach(q => { const d = dist(q, [i[1], i[2]]); if (d < bd) { bd = d; b = q; } });
      if (bd < 90 && bd > 6) L(1, `<path d="M${f1([i[1], i[2]])}Q${f1([(i[1] + b[0]) / 2 + (D() - .5) * 14, (i[2] + b[1]) / 2 + (D() - .5) * 14])} ${f1(b)}" fill="none" stroke="#8a6a3a" stroke-width=".6" stroke-dasharray="1.5 1.5" opacity=".7"/>`);
    });
    RIVC.forEach(rc => {
      const rv = spl(rc[0]); let last = null;
      ROADC.forEach(road => { const rd = spl(road); rd.forEach((q, i) => { if (i === rd.length - 1) return; if (rv.some(v => dist(v, q) < 3.5) && !(last && dist(last, q) < 14)) { last = q; const n = rd[i + 1]; L(2, U('brg', q[0], q[1], 1.4, Math.atan2(n[1] - q[1], n[0] - q[0]) * 57.3)); } }); });
    });
    /* 정령 지대 (lv2) */
    {
      const [sx, sy] = SPIRIT.spring, [tx, ty] = SPIRIT.tree, [ix, iy] = SPIRIT.ice, [ox, oy] = SPIRIT.stones, [hx, hy] = SPIRIT.hot, [fx, fy] = SPIRIT.fall, rt = [];
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + .5; L(2, U('pbl', sx + Math.cos(a) * 12, sy + Math.sin(a) * 8, 1.2)); }
      L(2, `<ellipse cx="${sx}" cy="${sy}" rx="13" ry="9" fill="none" stroke="#8fd0c4" stroke-width=".5" stroke-dasharray="1 2"/>`);
      for (let k = 0; k < 8; k++) { const a = k * .785; rt.push(`M${tx} ${ty}q${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 3 + 3).toFixed(1)} ${(Math.cos(a) * 15).toFixed(1)} ${(Math.sin(a) * 5 + 1).toFixed(1)}`); }
      L(2, `<path d="${rt.join('')}" fill="none" stroke="#6a4a2c" stroke-width=".9" stroke-linecap="round"/><ellipse cx="${tx}" cy="${ty + 2}" rx="21" ry="8" fill="none" stroke="#8fd0c4" stroke-width=".5" stroke-dasharray="1 2"/>`);
      L(2, `<path d="M${ix - 14} ${iy - 2}l6-2 5 3 6-2 5 2M${ix + 2} ${iy + 3}l5-2 4 2 6-1" fill="none" stroke="#9fb9c6" stroke-width=".5"/><path d="M${ix - 12} ${iy - 5}q10-4 22 0M${ix - 10} ${iy + 6}q10-4 20 0" fill="none" stroke="#8fd0c4" stroke-width=".7" opacity=".7"/>`);
      ICE.forEach((p, k) => { if (k % 5 === 0) L(2, U('floe', p[0], p[1], .5)); });
      L(2, `<ellipse cx="${ox}" cy="${oy}" rx="12" ry="5.5" fill="none" stroke="#8fd0c4" stroke-width=".5" stroke-dasharray="1 2"/>`);
      HOT.forEach(h => h.forEach((p, k) => { if (k % 3 === 0) L(2, U('pbl', p[0], p[1], 1.1)); }));
      L(2, U('fall', fx, fy + 4, 1.4));
      for (let k = 0; k < 8; k++) L(3, `<g class="st-fl" style="animation-delay:-${(k * .7).toFixed(1)}s">${U('wsp', tx + (D() - .5) * 46, ty - 8 - D() * 22, .7)}</g>`);
      for (let k = 0; k < 5; k++) L(3, `<g class="st-fl" style="animation-delay:-${(k * .8).toFixed(1)}s">${U('wsp', sx + (D() - .5) * 26, sy - 6 - D() * 8, .6)}</g>`);
      for (let k = 0; k < 4; k++) { L(3, U('stm', hx + (D() - .5) * 18, hy - 2, 1.2)); L(3, `<g class="st-fl" style="animation-delay:-${k}s">${U('wsp', ox + (D() - .5) * 20, oy - 8 - D() * 8, .6)}</g>`); }
      SPOTS.filter(i => i[0] === 'fring').forEach(i => { for (let k = 0; k < 3; k++) L(3, `<g class="st-fl" style="animation-delay:-${k}s">${U('wsp', i[1] + (D() - .5) * 14, i[2] - 3 - D() * 5, .5)}</g>`); });
      sample(14, p => inR('marcane', p) && !inP(p, DKP) && !inP(p, SWP), p => L(3, `<g class="st-gl" style="animation-delay:-${(D() * 3).toFixed(1)}s">${U('sprt', p[0], p[1], 1)}</g>`));
      sample(30, p => inR('marcane', p) && !inP(p, SWP), p => L(3, `<g class="st-fl" style="animation-delay:-${(D() * 5).toFixed(1)}s">${U('wsp', p[0], p[1], .5 + D() * .3)}</g>`));
    }
    /* 어둠숲 */
    sample(24, p => inP(p, DKP), p => L(2, U('thorn', p[0], p[1], 1)), [225, 355, 110, 290]);
    sample(4, p => inP(p, DKP), p => L(2, U('ruw', p[0], p[1], 1)), [225, 355, 110, 290]);
    sample(18, p => inP(p, DKP), p => L(3, `<g class="st-gl" style="animation-delay:-${(D() * 3).toFixed(1)}s">${U('eye', p[0], p[1], 1)}</g>`), [225, 355, 110, 290]);
    /* 뱀의 늪 · 뱀신전 */
    {
      const bw = spl([[848, 332], [840, 314], [838, 298], [838, 282]]);
      L(2, `<ellipse cx="838" cy="270" rx="22" ry="12" fill="#6b7a4a" fill-opacity=".45" stroke="#5f7a52" stroke-width=".6"/><path d="M${bw.map(f1).join('L')}" fill="none" stroke="#7a5230" stroke-width="2"/><path d="M${bw.map(f1).join('L')}" fill="none" stroke="#b58a58" stroke-width="3.4" stroke-dasharray=".8 1" opacity=".9"/>`);
      sample(3, p => inP(p, SWP), p => L(2, U('ruw', p[0], p[1], 1)), [785, 890, 245, 292]);
      L(2, U('stat', 831, 283, 1.3) + U('stat', 845, 283, 1.3) + U('torch', 826, 279, 1) + U('torch', 850, 279, 1) + U('torch', 828, 262, 1) + U('torch', 848, 262, 1));
      sample(8, p => inP(p, SWP), p => L(3, `<g class="st-fl" style="animation-delay:-${(D() * 5).toFixed(1)}s">${U('wsp', p[0], p[1] - 3, .5)}</g>`), [785, 890, 245, 292]);
    }
    /* 고대유물신전 */
    {
      L(2, `<path d="M810 350h70v52h-70z" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="3 2"/><path d="M770 396H810" stroke="#c9b27a" stroke-width="3.4" opacity=".8"/>`);
      for (let x = 774; x <= 806; x += 6) L(2, U('sph', x, 392, 1.1) + U('sph', x, 402, 1.1));
      L(2, `<use href="#stIobel" transform="translate(810 392) scale(.5)"/><use href="#stIobel" transform="translate(810 402) scale(.5)"/>`);
      for (let k = 0; k < 7; k++) L(3, `<g class="st-fl" style="animation-delay:-${(k * .7).toFixed(1)}s">${U('wsg', 845 + (D() - .5) * 36, 366 - D() * 12, .6)}</g>`);
      L(3, U('fire', 806, 388, 1.2) + U('fire', 806, 406, 1.2));
    }
    sample(3, null, p => { for (let k = 0; k < 4; k++) L(3, `<g class="st-bird" style="animation-delay:-${(D() * 10).toFixed(1)}s">${U('bird', p[0] + k * 5, p[1] - k * 2, 1)}</g>`); });

    /* ===== lv3: 생활상 ===== */
    const fl = [[], [], []]; sample(110, p => inR('asilain', p) && !inP(p, DESERT) && farTown(p), p => fl[(D() * 3) | 0].push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r=".5"/>`));
    ['#c76b5a', '#e8c35a', '#8fa0d8'].forEach((c, k) => L(3, grp(fl[k], `fill="${c}" stroke="none"`)));
    DET = { land: `<g class="st-d1">${land[0].join('')}</g><g class="st-d2">${land[1].join('')}</g><g class="st-d3">${land[2].join('')}</g>`, sea: `<g class="st-d1">${sea[0].join('')}</g><g class="st-d2">${sea[1].join('')}</g>` };
    return DET;
  }

  const LAKEG = LAKES.map(d => `<path d="${d}" fill="none" stroke="#5f827d" stroke-width="9" opacity=".18"/><path d="${d}" fill="#7fa79c" fill-opacity=".55"/><path d="${d}" fill="url(#stWv)" opacity=".8"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`).join('') + `<path d="${ISLET}" fill="#e6d3a3" stroke="${INK}" stroke-width="1.1"/>`;

  const BAND = {
    heaven: 'M16 16H984V78Q740 104 500 98Q260 104 16 78Z',
    hell: 'M16 764H984V706Q740 684 500 690Q260 684 16 706Z'
  };
  const eH = x => 78 + 20 * Math.sin(Math.PI * (x - 16) / 968), eL = x => 706 - 16 * Math.sin(Math.PI * (x - 16) / 968);
  const BDECO = {
    heaven: `<g class="st-ic"><clipPath id="stHv"><path d="${BAND.heaven}"/></clipPath><g clip-path="url(#stHv)" stroke="#b99a52" opacity=".3" fill="none">${Array.from({ length: 13 }, (_, i) => `<path d="M500 -40L${i * 83} 110"/>`).join('')}</g>
      <g stroke="${INK}" fill="none" stroke-width=".8"><circle cx="500" cy="30" r="9" fill="#e8c978"/><circle cx="500" cy="30" r="15" stroke-dasharray="2 3"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${(500 + Math.cos(i * .5236) * 18).toFixed(1)} ${(30 + Math.sin(i * .5236) * 18).toFixed(1)}L${(500 + Math.cos(i * .5236) * 25).toFixed(1)} ${(30 + Math.sin(i * .5236) * 25).toFixed(1)}"/>`).join('')}</g>
      ${Array.from({ length: 10 }, (_, i) => { const x = 60 + i * 96 + (i % 2) * 20; return `<use href="#stIcloud" transform="translate(${x} ${(eH(x) + (i % 2) * 6).toFixed(0)}) scale(${(1 + (i % 3) * .15).toFixed(2)})"/>`; }).join('')}</g>`,
    hell: `<g class="st-ic"><path d="${BAND.hell}" fill="#2a1008" opacity=".35"/><g fill="none" stroke="${INK}" stroke-width="1.2"><path d="M80 760l30-22 12 14 30-28M300 764l24-20 16 10 28-24M620 764l30-26 10 12 34-30M860 760l26-20 14 12 26-26"/></g>
      ${Array.from({ length: 24 }, (_, i) => { const x = 40 + i * 40; return `<use href="#stIflame" transform="translate(${x} ${(eL(x) + 8 + (i % 3) * 5).toFixed(0)}) scale(${(1 + (i % 4) * .2).toFixed(2)})"/>`; }).join('')}</g>`
  };

  const ornament = `<g fill="none" stroke="${INK}" stroke-width="1.4">
    <g transform="translate(92 612)"><circle r="36"/><circle r="28" stroke-width=".8"/>
      <path d="M0-50L7-7 50 0 7 7 0 50-7 7-50 0-7-7Z" fill="${INK}" fill-opacity=".78"/>
      <path d="M0-30L4-4 30 0 4 4 0 30-4 4-30 0-4-4Z" fill="#a8452f" fill-opacity=".8" transform="rotate(45)"/>
      <text y="-56" text-anchor="middle" fill="${INK}" stroke="none" font-size="14" font-weight="800">N</text></g>
    <g transform="translate(830 112)"><path d="M0 0H110M0-5V5M55-4V4M110-5V5"/><rect y="-3" width="55" height="6" fill="${INK}" stroke="none"/>
      <text x="55" y="18" text-anchor="middle" fill="${INK}" stroke="none" font-size="11">100 리그</text></g>
    <g transform="translate(930 566)"><path d="M0 0c-18 14-18 28 0 42s18 28 0 42"/><path d="M0 84l-10 8 8 4z" fill="${INK}" fill-opacity=".7"/></g>
    ${[[0, 0, 1, 1], [1000, 0, -1, 1], [0, 780, 1, -1], [1000, 780, -1, -1]].map(c => `<g transform="translate(${c[0]} ${c[1]}) scale(${c[2]} ${c[3]})"><path d="M14 46V14H46M24 38V24H38"/><circle cx="14" cy="14" r="3" fill="${INK}"/></g>`).join('')}
  </g>`;


  const defs = `<defs>
    <clipPath id="stClip"><path d="${COAST}"/></clipPath>
    <filter id="stPaper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" lighting-color="#f1deb0" surfaceScale="1.6"><feDistantLight azimuth="45" elevation="62"/></feDiffuseLighting></filter>
    <radialGradient id="stVig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#2a1608" stop-opacity="0"/><stop offset="1" stop-color="#2a1608" stop-opacity=".65"/></radialGradient>
    <pattern id="stWv" width="26" height="12" patternUnits="userSpaceOnUse"><path d="M0 4q3-3 6 0t6 0t6 0t6 0M13 10q3-3 6 0t6 0t6 0" fill="none" stroke="#4d6b69" stroke-width=".7"/></pattern>
    <pattern id="stDry" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M2 3l3 1 2-2M10 9l3-1 1 3M4 13l2-2 3 1" fill="none" stroke="#2b1a0c" stroke-width=".6" opacity=".55"/><circle cx="12" cy="3" r=".7" fill="#2b1a0c" opacity=".4"/></pattern>
    <pattern id="stSand" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#8a6a3a" opacity=".5"/><circle cx="8" cy="8" r=".7" fill="#8a6a3a" opacity=".5"/><circle cx="10" cy="2" r=".5" fill="#8a6a3a" opacity=".4"/></pattern>
    <radialGradient id="stGl1"><stop offset="0" stop-color="#e8fff8" stop-opacity=".85"/><stop offset=".45" stop-color="#8fd0c4" stop-opacity=".35"/><stop offset="1" stop-color="#8fd0c4" stop-opacity="0"/></radialGradient>
    <radialGradient id="stGl2"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset=".45" stop-color="#ffd978" stop-opacity=".35"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>
    <pattern id="stMarsh" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M2 8V4M3.5 8V3M5 8V5M8 4v-2" fill="none" stroke="#3a4a2a" stroke-width=".5" opacity=".6"/></pattern>
    <linearGradient id="stCold" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="260"><stop offset="0" stop-color="#eef4f4" stop-opacity=".7"/><stop offset=".5" stop-color="#cfe0e2" stop-opacity=".3"/><stop offset="1" stop-color="#cfe0e2" stop-opacity="0"/></linearGradient>
    ${SYMS}${DS}${Object.keys(ARC).map(k => `<path id="stP${k}" d="${ARC[k]}"/>`).join('')}
  </defs>`;

  const FULL = [0, 0, 1000, 780];
  let cur = null, imgI = 0, hoverTxt = '', vb = [...FULL], drag = null, noClick = 0;
  const all = () => [{ id: 'all', ...STORY.all }, ...STORY.regions];
  const find = id => all().find(x => x.id === id);

  const LVW = [640, 380, 220], lvc = w => LVW.map((t, i) => w < t ? 'lv' + (i + 1) : '').join(' ');
  function mapSvg(mini) {
    const on = cur === 'all' ? 'all-on' : '';
    const attr = r => `class="st-reg ${OUTER[r.id] ? 'st-out ' : ''}${cur === r.id ? 'on' : ''}" style="--c:${r.color}" data-st="open" data-id="${r.id}" data-name="${r.name}" data-tag="${r.pos}" tabindex="0" role="button" aria-label="${r.name}"`;
    const regs = MAIN.map(r => `<g ${attr(r)}><polygon class="st-fill" points="${SHAPE[r.id]}"/></g>`).join('');
    const outs = OUT.map(r => `<g ${attr(r)}><path class="st-fill" d="${BAND[r.id]}"/>${mini ? '' : BDECO[r.id]}</g>`).join('');
    if (mini) return `<svg class="st-map mini ${on}" viewBox="0 0 1000 780" role="img" aria-label="아르카디아 대륙 지도"><defs><clipPath id="stClipM"><path d="${COAST}" transform="translate(0 ${DY})"/></clipPath></defs>${outs}<g transform="translate(0 ${DY})"><path class="st-land" d="${COAST}"/><g clip-path="url(#stClipM)" transform="translate(0 ${-DY})"><g transform="translate(0 ${DY})">${regs}</g></g><path class="st-edge" d="${COAST}"/></g></svg>`;
    const lbl = (r, c) => `<text class="st-lbl ${c || ''}" style="font-size:${FS[r.id]}px"><textPath href="#stP${r.id}" startOffset="50%">${r.name}</textPath></text>`;
    const stains = '<ellipse cx="240" cy="150" rx="90" ry="40" fill="#7a5524" opacity=".07"/><ellipse cx="760" cy="560" rx="120" ry="50" fill="#7a5524" opacity=".06"/><ellipse cx="560" cy="380" rx="60" ry="80" fill="#7a5524" opacity=".05"/>';
    return `<svg class="st-map ${on} ${lvc(vb[2])}" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="아르카디아 대륙 지도">${defs}
      <rect width="1000" height="780" fill="#d9c391"/><rect width="1000" height="780" filter="url(#stPaper)" style="mix-blend-mode:multiply" opacity=".6"/>${stains}<rect width="1000" height="780" fill="url(#stWv)" opacity=".28"/>
      <path d="M500 0V780M0 390H1000" stroke="#5a3a1c" stroke-width="2" opacity=".07"/>
      ${outs}
      <g transform="translate(0 ${DY})">
        <g fill="none" stroke="#5f827d" stroke-linejoin="round">${[COAST, ...ISL].map(d => `<path d="${d}" stroke-width="34" stroke-dasharray="2 5" opacity=".12"/><path d="${d}" stroke-width="22" opacity=".1"/><path d="${d}" stroke-width="13" opacity=".14"/><path d="${d}" stroke-width="5" opacity=".24"/>`).join('')}</g>
        <path class="st-land" d="${COAST}"/>${ISL.map(d => `<path class="st-land" d="${d}"/><path class="st-edge" d="${d}" style="stroke-width:1.6"/>`).join('')}
        <g clip-path="url(#stClip)">${regs}
          <g class="st-ic"><polygon points="${SHAPE.marcane}" fill="url(#stCold)"/><polygon points="${SHAPE.rift}" fill="#6b5842" fill-opacity=".28"/><polygon points="${SHAPE.rift}" fill="url(#stDry)"/><path d="${SWPATH}" fill="#6b7a4a" fill-opacity=".3"/><path d="${SWPATH}" fill="url(#stMarsh)"/><path d="${DKPATH}" fill="#1c1812" fill-opacity=".38"/><path d="${SAND}" fill="#d9b565" fill-opacity=".45"/><path d="${SAND}" fill="url(#stSand)"/></g>
          <g class="st-ic" fill="none" stroke="${INK}" stroke-width=".9" stroke-dasharray="4 3" opacity=".55">${ROADS}</g><g class="st-ic st-riv">${RIV}</g>
          <g class="st-ic">${LAKEG}</g><g class="st-ic">${POOLG}</g><g class="st-ic">${CHASM}</g><g class="st-ic st-crk" fill="none" stroke="${INK}">${CRACKS}</g><g class="st-ic" fill="none" stroke="#6f9a90">${AURORA}</g></g>
        <g class="st-cont ${cur === 'all' ? 'on' : ''}" style="--c:${STORY.all.color}" data-st="open" data-id="all" data-name="${STORY.all.name}" data-tag="대륙 전체" tabindex="0" role="button" aria-label="${STORY.all.name} 전체"><path class="st-edge" d="${COAST}"/><path class="st-hit" d="${COAST}"/></g>
        <g class="st-ic">${icons()}<g class="st-tw">${ICONT}</g></g>
        <g class="st-ic" clip-path="url(#stClip)">${detail().land}</g><g class="st-ic">${detail().sea}</g>
        ${MAIN.map(r => lbl(r)).join('')}
      </g>
      ${OUT.map(r => lbl(r, r.id === 'hell' ? 'hl' : '')).join('')}${ornament}
      <g class="st-over"><rect width="1000" height="780" fill="url(#stVig)"/><rect x="8" y="8" width="984" height="764" fill="none" stroke="${INK}" stroke-width="2.4"/><rect x="16" y="16" width="968" height="748" fill="none" stroke="${INK}" stroke-width=".9"/></g></svg>`;
  }

  const nav = () => `<svg class="st-nav" viewBox="0 0 1000 780" aria-hidden="true"><path transform="translate(0 ${DY})" d="${COAST}"/><rect id="stVp" x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}"/></svg>`;

  function mapView() {
    return `<section class="st-wrap st-home">
      <header class="st-head"><small>WORLD OF</small><h2>${STORY.all.en}</h2><p>대륙의 윤곽이나 지역을 선택해 이야기를 열어 보세요.</p></header>
      <div class="st-stage">${mapSvg(false)}
        <div class="st-zoom"><button data-st="zoom" data-d="1" aria-label="확대">+</button><button data-st="zoom" data-d="-1" aria-label="축소">&minus;</button><button data-st="zoom" data-d="0" aria-label="전체 보기"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.5"/><path d="M8 0v3M8 13v3M0 8h3M13 8h3"/></svg></button></div>
        ${nav()}<div class="st-hint" id="stHint">${hoverTxt}</div></div>
      <button class="st-all" data-st="open" data-id="all">${STORY.all.name} 전체 이야기</button></section>`;
  }

  function detailView() {
    const d = find(cur), list = all(), k = list.findIndex(x => x.id === cur), imgs = d.img || [];
    const nb = o => list[(k + o + list.length) % list.length];
    const hero = imgs.length ? `<img src="${imgs[imgI] || imgs[0]}" alt="${d.name}" onerror="this.remove()">` : '';
    const thumbs = imgs.length > 1 ? `<div class="st-thumbs">${imgs.map((s, i) => `<button class="${i === imgI ? 'on' : ''}" data-st="img" data-i="${i}"><img src="${s}" alt="" onerror="this.parentNode.remove()"></button>`).join('')}</div>` : '';
    return `<section class="st-wrap st-detail" style="--c:${d.color}">
      <div class="st-hero">${hero}<div class="st-shade"></div><div class="st-seal">${d.emblem ? `<img src="${d.emblem}" alt="${d.name} 문장" onerror="this.outerHTML='<span>${d.name[0]}</span>'">` : `<span>${d.name[0]}</span>`}</div><div class="st-cap"><small>${d.pos}</small><b>${d.en}</b></div>${thumbs}</div>
      <article class="st-body">
        <button class="st-back" data-st="map">← 아르카디아 지도</button>
        <small class="st-eyebrow">${d.pos} · ${d.en}</small>
        <h2>${d.name}</h2>
        <p class="st-tag">${d.tag}</p>
        <div class="st-text">${(d.text || []).map(p => `<p>${p}</p>`).join('')}</div>
        ${(d.facts || []).length ? `<ul class="st-facts">${d.facts.map(f => `<li><small>${f[0]}</small><b>${f[1]}</b></li>`).join('')}</ul>` : ''}
        <footer class="st-foot"><div class="st-mini">${mapSvg(true)}</div>
          <div class="st-step"><button data-st="open" data-id="${nb(-1).id}">‹ ${nb(-1).name}</button><button data-st="open" data-id="${nb(1).id}">${nb(1).name} ›</button></div></footer>
      </article></section>`;
  }

  const body = () => (cur ? detailView() : mapView());
  function html() {
    if (!document.getElementById('stRoot')) { cur = null; imgI = 0; hoverTxt = ''; vb = [...FULL]; }
    return `<div id="stRoot" class="st-root">${body()}</div>`;
  }
  function paint() { const r = document.getElementById('stRoot'); if (r) { r.innerHTML = body(); r.classList.remove('swap'); void r.offsetWidth; r.classList.add('swap'); window.scrollTo(0, 0); } }

  function setVB(v) {
    const w = Math.max(120, Math.min(1000, v[2])), h = w * RT;
    vb = [Math.max(0, Math.min(1000 - w, v[0])), Math.max(0, Math.min(780 - h, v[1])), w, h];
    const s = document.querySelector('.st-map:not(.mini)'), r = document.getElementById('stVp');
    if (s) { s.setAttribute('viewBox', vb.join(' ')); LVW.forEach((t, i) => s.classList.toggle('lv' + (i + 1), w < t)); }
    if (r) { r.setAttribute('x', vb[0]); r.setAttribute('y', vb[1]); r.setAttribute('width', vb[2]); r.setAttribute('height', vb[3]); }
  }
  function toPt(s, cx, cy) {
    const b = s.getBoundingClientRect(), k = Math.min(b.width / vb[2], b.height / vb[3]);
    return [vb[0] + (cx - b.left - (b.width - vb[2] * k) / 2) / k, vb[1] + (cy - b.top - (b.height - vb[3] * k) / 2) / k, k];
  }
  function zoomAt(px, py, f) {
    const w = vb[2] * f, h = w * RT;
    setVB([px - (px - vb[0]) * w / vb[2], py - (py - vb[1]) * h / vb[3], w]);
  }
  function flyTo(id, done) {
    const c = CEN[id], a = [...vb], w = 420, t0 = performance.now(), tx = c[0] - w / 2, ty = c[1] - w * RT / 2;
    (function f(t) {
      const p = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      setVB([a[0] + (tx - a[0]) * e, a[1] + (ty - a[1]) * e, a[2] + (w - a[2]) * e]);
      p < 1 ? requestAnimationFrame(f) : done();
    })(t0);
  }

  document.addEventListener('click', e => {
    if (Date.now() < noClick) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-st]'); if (!el || !document.getElementById('stRoot')) return;
    const k = el.dataset.st;
    if (k === 'open') {
      const id = el.dataset.id, go = () => { cur = id; imgI = 0; hoverTxt = ''; vb = [...FULL]; paint(); };
      if (!cur && CEN[id]) flyTo(id, go); else go();
    }
    else if (k === 'map') { cur = null; imgI = 0; vb = [...FULL]; paint(); }
    else if (k === 'img') { imgI = +el.dataset.i; paint(); }
    else if (k === 'zoom') {
      const d = +el.dataset.d;
      if (!d) setVB(FULL); else zoomAt(vb[0] + vb[2] / 2, vb[1] + vb[3] / 2, d > 0 ? .75 : 1.33);
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.st-reg, .st-cont')) { e.preventDefault(); e.target.closest('[data-st]').dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('.st-stage [data-name]'), h = document.getElementById('stHint'); if (!h) return;
    hoverTxt = el ? `<b>${el.dataset.name}</b><span>${el.dataset.tag}</span>` : ''; h.innerHTML = hoverTxt;
  });
  document.addEventListener('wheel', e => {
    const s = e.target.closest && e.target.closest('.st-map:not(.mini)'); if (!s) return;
    e.preventDefault();
    const p = toPt(s, e.clientX, e.clientY); zoomAt(p[0], p[1], e.deltaY < 0 ? .85 : 1.18);
  }, { passive: false });
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest && e.target.closest('.st-map:not(.mini)'); if (!s || e.button) return;
    drag = { x: e.clientX, y: e.clientY, v: [...vb], k: toPt(s, 0, 0)[2], moved: false, s };
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true; drag.s.classList.add('drag');
    setVB([drag.v[0] - dx / drag.k, drag.v[1] - dy / drag.k, vb[2]]);
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    drag.s.classList.remove('drag'); if (drag.moved) noClick = Date.now() + 80; drag = null;
  });
  return { html };
})();
