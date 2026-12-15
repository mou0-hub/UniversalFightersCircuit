/* ================================================================== */
/* countries.js — 실제 국가 32개: 국적·이름 풀·리그별 선수 국적 비율. config.js 바로 뒤에 로드.
   선수 국적 코드는 이 파일의 code 를 씁니다. 나라를 바꾸거나 이름을 늘리려면 아래 표만 고치세요.
   diff: 올림픽 대표팀 전력 등급(easy/normal/hard/master) · lang: 이름 풀 · nick: 닉네임 풀(지역) */
const Countries = (() => {
  const N = CONFIG.pro.names, old = N.nation || {};
  const L = {
    vi: ['Nguyen Tran Le Pham Hoang Vu Dang Bui', 'Minh Anh Duc Bao Khoa Huy Nam Long'],
    th: ['Suwan Chaiyo Boonmee Rattana Srisuk Kaew Prasert Wongsa', 'Nattapon Somsak Anan Kritsada Thanakorn Pichai Chanin Arthit'],
    id: ['Santoso Wijaya Pratama Saputra Hidayat Kusuma Siregar Nugroho', 'Rizky Arif Bayu Dimas Fajar Gilang Hendra Reza'],
    my: ['Abdullah Rahman Ismail Hassan Lim Tan Wong Ahmad', 'Aiman Hakim Farid Syafiq Daniel Zul Iskandar Amir'],
    ph: ['Santos Reyes Cruz Garcia Mendoza Bautista Ramos Aquino', 'Jericho Miguel Paolo Carlo Rafael Joshua Gabriel Emmanuel'],
    in: ['Sharma Patel Singh Kumar Reddy Gupta Iyer Mehta', 'Arjun Rohan Vikram Aditya Karan Rahul Siddharth Nikhil'],
    tw: ['陳 林 黃 張 李 王 吳 劉 蔡 楊', '家豪 冠宇 承恩 柏翰 宗翰 彥廷 俊宏 建志'],
    de: ['Müller Schmidt Schneider Fischer Weber Wagner Becker Hoffmann', 'Lukas Jonas Felix Leon Maximilian Tobias Jan Niklas'],
    fr: ['Martin Bernard Dubois Moreau Laurent Lefebvre Girard Fontaine', 'Lucas Hugo Louis Mathis Théo Nathan Antoine Maxime'],
    es: ['García Rodríguez Martínez López Sánchez Pérez Gómez Fernández', 'Carlos Javier Diego Pablo Álvaro Mateo Sergio Andrés'],
    en: ['Smith Johnson Williams Brown Taylor Wilson Evans Walker', 'Ethan Mason Oliver Jack Harry Logan Noah Tyler'],
    za: ['Botha Nkosi Dlamini Pretorius Naidoo Khumalo Venter Mokoena', 'Thabo Sipho Johan Pieter Lungile Kagiso Ruan Themba'],
    it: ['Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci', 'Luca Marco Matteo Alessandro Lorenzo Davide Andrea Federico'],
    pl: ['Nowak Kowalski Wiśniewski Wójcik Kamiński Lewandowski Zieliński Szymański', 'Jakub Kacper Mateusz Szymon Filip Michał Bartosz Piotr'],
    se: ['Andersson Johansson Karlsson Nilsson Eriksson Larsson Olsson Lindberg', 'Erik Oskar Viktor Axel Hugo Elias Anton Emil'],
    dk: ['Jensen Nielsen Hansen Pedersen Andersen Christensen Larsen Sørensen', 'Mikkel Frederik Mads Rasmus Anders Kasper Magnus Søren'],
    nl: ['Jansen Bakker Visser Smit Meijer Mulder Bos Vos', 'Daan Sem Lars Bram Thijs Ruben Stijn Jesse'],
    tr: ['Yılmaz Kaya Demir Şahin Çelik Yıldız Aydın Öztürk', 'Emre Mehmet Burak Can Kerem Arda Yusuf Deniz'],
    pt: ['Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Almeida', 'João Pedro Gabriel Rafael Tiago Lucas Mateus Bruno'],
    ru: ['Ivanov Smirnov Kuznetsov Popov Volkov Sokolov Morozov Novikov', 'Alexei Dmitri Ivan Nikita Artem Maxim Kirill Sergei'],
    ar: ['Hassan Ibrahim Mahmoud Salem Khalil Nasser Farouk Haddad', 'Omar Youssef Karim Khalid Faisal Tariq Ahmed Sami']
  };
  /* [코드, 이름, 국기, 난이도, 이름풀, 닉네임 지역] */
  const ROWS = [
    ['kr', '대한민국', '🇰🇷', 'master', 'kr', 'kr'], ['cn', '중국', '🇨🇳', 'hard', 'cn', 'cn'], ['jp', '일본', '🇯🇵', 'normal', 'jp', 'jp'], ['tw', '대만', '🇹🇼', 'normal', 'tw', 'cn'],
    ['vn', '베트남', '🇻🇳', 'easy', 'vi', 'sea'], ['th', '태국', '🇹🇭', 'easy', 'th', 'sea'], ['ph', '필리핀', '🇵🇭', 'easy', 'ph', 'sea'], ['id', '인도네시아', '🇮🇩', 'easy', 'id', 'sea'],
    ['my', '말레이시아', '🇲🇾', 'easy', 'my', 'sea'], ['in', '인도', '🇮🇳', 'easy', 'in', 'sea'],
    ['de', '독일', '🇩🇪', 'hard', 'de', 'eu'], ['fr', '프랑스', '🇫🇷', 'hard', 'fr', 'eu'], ['es', '스페인', '🇪🇸', 'normal', 'es', 'eu'], ['gb', '영국', '🇬🇧', 'normal', 'en', 'eu'],
    ['it', '이탈리아', '🇮🇹', 'normal', 'it', 'eu'], ['pl', '폴란드', '🇵🇱', 'normal', 'pl', 'eu'], ['se', '스웨덴', '🇸🇪', 'hard', 'se', 'eu'], ['dk', '덴마크', '🇩🇰', 'hard', 'dk', 'eu'],
    ['nl', '네덜란드', '🇳🇱', 'normal', 'nl', 'eu'], ['tr', '튀르키예', '🇹🇷', 'normal', 'tr', 'eu'], ['pt', '포르투갈', '🇵🇹', 'easy', 'pt', 'eu'], ['ru', '러시아', '🇷🇺', 'normal', 'ru', 'eu'],
    ['us', '미국', '🇺🇸', 'hard', 'en', 'na'], ['ca', '캐나다', '🇨🇦', 'normal', 'en', 'na'], ['br', '브라질', '🇧🇷', 'normal', 'pt', 'na'], ['mx', '멕시코', '🇲🇽', 'easy', 'es', 'na'],
    ['ar', '아르헨티나', '🇦🇷', 'easy', 'es', 'na'], ['co', '콜롬비아', '🇨🇴', 'easy', 'es', 'na'],
    ['au', '호주', '🇦🇺', 'easy', 'en', 'na'], ['za', '남아프리카공화국', '🇿🇦', 'easy', 'za', 'eu'], ['eg', '이집트', '🇪🇬', 'easy', 'ar', 'eu'], ['sa', '사우디아라비아', '🇸🇦', 'easy', 'ar', 'eu']
  ];
  const list = ROWS.map(([code, name, flag, diff, lang, nick]) => ({ code, name, flag, diff, lang, nick }));
  const by = {}; list.forEach(c => { by[c.code] = c; });
  const nickOf = r => (old[r] && old[r].nick) || (old.kr && old.kr.nick) || [];
  list.forEach(c => {
    if (old[c.code] && old[c.code].sur) return;                    // 기존 kr/jp/cn 이름 풀 유지
    const p = L[c.lang];
    if (p) old[c.code] = { nick: nickOf(c.nick), sur: p[0].split(' '), given: p[1].split(' '), noSpace: c.lang === 'tw' };
    else if (c.code === 'kr') old.kr.noSpace = true;
  });
  N.nation = old;
  /* 리그별 선수 국적 비율 · 리그 '현지'로 치는 국가(외국인 선수 수 제한 계산용) */
  N.leagueMix = {
    kr: { kr: 0.88, cn: 0.04, vn: 0.03, us: 0.03, jp: 0.02 },
    cn: { cn: 1 },
    jp: { jp: 0.82, kr: 0.1, tw: 0.03, cn: 0.03, ph: 0.02 },
    sea: { vn: 0.2, th: 0.18, ph: 0.15, id: 0.15, my: 0.08, kr: 0.1, in: 0.04, jp: 0.03, cn: 0.03, au: 0.02, tw: 0.02 },
    na: { us: 0.48, ca: 0.1, br: 0.07, mx: 0.05, ar: 0.03, co: 0.02, kr: 0.12, cn: 0.05, de: 0.03, gb: 0.03, au: 0.02 },
    eu: { de: 0.13, fr: 0.12, es: 0.11, gb: 0.09, pl: 0.07, se: 0.06, dk: 0.06, it: 0.05, nl: 0.05, tr: 0.04, pt: 0.03, ru: 0.03, kr: 0.08, cn: 0.04, us: 0.02, za: 0.01, eg: 0.01 }
  };
  const REGION = { kr: ['kr'], cn: ['cn'], jp: ['jp'], sea: ['vn', 'th', 'ph', 'id', 'my'], na: ['us', 'ca', 'mx', 'br', 'ar', 'co'], eu: ['de', 'fr', 'es', 'gb', 'it', 'pl', 'se', 'dk', 'nl', 'tr', 'pt', 'ru'] };
  const LEGACY = { sea: 'sea', na: 'na', eu: 'eu' };                // 옛 세이브의 지역 단위 국적
  const isLocal = (lg, nat) => (REGION[lg] || [lg]).includes(nat);
  const local = lg => { const r = REGION[lg] || [lg]; return r[Math.floor(Math.random() * r.length)]; };
  const fix = (nat, lg) => (by[nat] ? nat : LEGACY[nat] ? local(nat) : local(lg || 'kr'));
  return { list, by, REGION, isLocal, local, fix, name: c => (by[c] ? by[c].name : c), flag: c => (by[c] ? by[c].flag : '🏳'), diff: c => (by[c] ? by[c].diff : 'normal') };
})();
