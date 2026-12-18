/* ================================================================== */
/* ui.js — 화면 (효과음 · 홈/상점 · 스토리 월드맵 · UI 코어 · 마스코트 · 트로피)
   이 파일은 아래 파일들을 "순서 그대로" 이어 붙인 것입니다. 코드 내용은 바꾸지 않았습니다.
   찾는 법: 검색(Ctrl+F)에 "▼▼ 이름" 을 입력하세요.

    1. sound-effects
    2. league-home-and-shop
    3. story-worldmap
    4. ui-core
    5. mascot
    6. trophy-art
   ※ 위쪽 파일이 만든 전역을 아래쪽이 쓰므로 섹션 순서를 바꾸지 마세요. */
/* ================================================================== */

/* ================================================================== */
/* ▼▼ sound-effects */
/* ================================================================== */
/* sounds.js — 효과음 (Web Audio 합성, 외부 파일/링크 불필요)
 *
 * ▣ 새 소리 추가: SOUNDS 에 한 줄만 추가하면 끝.
 *    이름: [ 레이어, 레이어, ... ]
 *    레이어 = { w: 파형, f: 주파수 또는 [시작,끝], d: 길이(초), v: 음량, at: 시작 지연(초), lp/hp: 필터(숫자 또는 [시작,끝]) }
 *    w: 'square' | 'sine' | 'triangle' | 'sawtooth' | 'noise'
 *
 * ▣ 상황 연결은 아래 매핑 표만 고치면 됩니다.
 *    SKILL_SOUND : 스킬 종류(kind) → 소리 이름
 *    HIT_SOUND   : 투사체 종류(proj) → 타격음 / 발사음
 *    RARITY_SOUND: 가챠 등급 → 소리 이름
 *    COOLDOWN    : 같은 소리 최소 간격(ms) — 난타 시 소리가 뭉개지는 것 방지
 */

const Sound = (() => {
  /* ---------- 소리 정의 (여기에만 추가) ---------- */
  const SOUNDS = {
    /* UI */
    click:      [{ w: 'sine', f: [900, 700], d: 0.04, v: 0.12 }],
    error:      [{ w: 'square', f: 200, d: 0.09, v: 0.14 }, { w: 'square', f: 160, d: 0.12, v: 0.14, at: 0.11 }],
    coin:       [{ w: 'square', f: 988, d: 0.07, v: 0.12 }, { w: 'square', f: 1319, d: 0.28, v: 0.12, at: 0.07 }],
    ultReady:   [{ w: 'triangle', f: 880, d: 0.09, v: 0.16 }, { w: 'triangle', f: 1175, d: 0.2, v: 0.16, at: 0.09 }],

    /* 랜덤 뽑기 (2대2 투기장) — rollTick 은 { pitch } 로 음높이를 올려 부릅니다 */
    rollStart:  [{ w: 'noise', lp: [300, 2600], d: 0.45, v: 0.1 }, { w: 'sine', f: [180, 620], d: 0.45, v: 0.1 }],
    rollTick:   [{ w: 'square', f: [1100, 850], d: 0.035, v: 0.1 }, { w: 'noise', hp: 4500, d: 0.02, v: 0.06 }],
    rollEnd:    [{ w: 'sine', f: [160, 70], d: 0.18, v: 0.24 }, { w: 'triangle', f: 784, d: 0.12, v: 0.16 }, { w: 'triangle', f: 1047, d: 0.14, v: 0.16, at: 0.08 }, { w: 'sine', f: [1568, 2200], d: 0.3, v: 0.07, at: 0.14 }],
    /* 증강 선택 / 담당관 해금 (2대2) */
    augShow:    [{ w: 'sine', f: [300, 900], d: 0.35, v: 0.1 }, { w: 'noise', lp: [400, 3000], d: 0.3, v: 0.06 }],
    augSilver:  [{ w: 'triangle', f: 660, d: 0.12, v: 0.14 }, { w: 'triangle', f: 990, d: 0.16, v: 0.12, at: 0.07 }],
    augGold:    [{ w: 'triangle', f: 784, d: 0.14, v: 0.16 }, { w: 'triangle', f: 1175, d: 0.16, v: 0.14, at: 0.07 }, { w: 'sine', f: [1568, 2093], d: 0.3, v: 0.07, at: 0.12 }],
    augPrism:   [{ w: 'sine', f: [200, 70], d: 0.3, v: 0.22 }, { w: 'triangle', f: 523, d: 0.14, v: 0.14 }, { w: 'triangle', f: 784, d: 0.14, v: 0.14, at: 0.07 }, { w: 'triangle', f: 1047, d: 0.16, v: 0.14, at: 0.14 }, { w: 'sine', f: [1568, 3136], d: 0.5, v: 0.08, at: 0.2 }, { w: 'noise', hp: 5000, d: 0.35, v: 0.05, at: 0.1 }],
    unlock:     [{ w: 'triangle', f: 659, d: 0.12, v: 0.15 }, { w: 'triangle', f: 880, d: 0.12, v: 0.15, at: 0.1 }, { w: 'triangle', f: 1319, d: 0.28, v: 0.16, at: 0.2 }],

    /* 공격 / 피격 */
    hit:        [{ w: 'square', f: [220, 90], d: 0.08, v: 0.22 }, { w: 'noise', hp: 1500, d: 0.05, v: 0.18 }],
    hitBolt:    [{ w: 'sine', f: [900, 200], d: 0.13, v: 0.2 }, { w: 'noise', lp: 3000, d: 0.08, v: 0.12 }],
    hitArrow:   [{ w: 'triangle', f: [700, 300], d: 0.07, v: 0.2 }, { w: 'noise', hp: 2500, d: 0.04, v: 0.15 }],
    shoot:      [{ w: 'noise', hp: 2000, d: 0.09, v: 0.1 }, { w: 'triangle', f: [1200, 500], d: 0.07, v: 0.1 }],
    beam:       [{ w: 'sine', f: [700, 1100], d: 0.14, v: 0.12 }],
    crit:       [{ w: 'square', f: [330, 60], d: 0.14, v: 0.28 }, { w: 'noise', hp: 1200, d: 0.1, v: 0.22 }, { w: 'sine', f: [1400, 900], d: 0.12, v: 0.14, at: 0.02 }],
    kill:       [{ w: 'sawtooth', f: [220, 40], d: 0.32, v: 0.28 }, { w: 'noise', lp: 800, d: 0.28, v: 0.28 }, { w: 'sine', f: [120, 50], d: 0.3, v: 0.3 }],
    miss:       [{ w: 'noise', hp: 3000, d: 0.07, v: 0.07 }],
    block:      [{ w: 'triangle', f: [1200, 900], d: 0.09, v: 0.18 }, { w: 'sine', f: 1800, d: 0.06, v: 0.1 }],
    dot:        [{ w: 'sine', f: [300, 150], d: 0.07, v: 0.1 }],

    /* 스킬 */
    skill:      [{ w: 'triangle', f: [500, 1000], d: 0.16, v: 0.16 }, { w: 'square', f: [750, 1500], d: 0.1, v: 0.1, at: 0.06 }],
    skillNuke:  [{ w: 'sawtooth', f: [200, 900], d: 0.2, v: 0.14 }, { w: 'noise', lp: [600, 3500], d: 0.22, v: 0.14 }],
    aoe:        [{ w: 'sine', f: [120, 40], d: 0.36, v: 0.36 }, { w: 'noise', lp: [2000, 300], d: 0.36, v: 0.24 }],
    dash:       [{ w: 'noise', lp: [400, 3000], d: 0.18, v: 0.2 }, { w: 'sine', f: [300, 700], d: 0.12, v: 0.08 }],
    pierce:     [{ w: 'sawtooth', f: [1400, 300], d: 0.12, v: 0.14 }, { w: 'noise', hp: 2500, d: 0.08, v: 0.1 }],
    taunt:      [{ w: 'square', f: [150, 110], d: 0.16, v: 0.2 }, { w: 'square', f: [150, 110], d: 0.16, v: 0.2, at: 0.2 }],
    shield:     [{ w: 'sine', f: [600, 1200], d: 0.22, v: 0.16 }, { w: 'triangle', f: 900, d: 0.3, v: 0.08, at: 0.05 }],
    heal:       [{ w: 'sine', f: 523, d: 0.14, v: 0.14 }, { w: 'sine', f: 659, d: 0.14, v: 0.14, at: 0.07 }, { w: 'sine', f: 784, d: 0.22, v: 0.14, at: 0.14 }],
    drain:      [{ w: 'sine', f: [400, 250], d: 0.1, v: 0.09 }],
    buff:       [{ w: 'triangle', f: [440, 880], d: 0.2, v: 0.15 }],
    debuff:     [{ w: 'sawtooth', f: [400, 150], d: 0.22, v: 0.11 }],
    ult:        [{ w: 'sawtooth', f: [110, 440], d: 0.55, v: 0.18 }, { w: 'sine', f: [220, 880], d: 0.55, v: 0.22 }, { w: 'noise', lp: [500, 4000], d: 0.55, v: 0.14 }, { w: 'square', f: 880, d: 0.25, v: 0.12, at: 0.28 }],

    /* 경기 흐름 */
    battleStart:[{ w: 'square', f: 330, d: 0.1, v: 0.14 }, { w: 'square', f: 440, d: 0.1, v: 0.14, at: 0.11 }, { w: 'square', f: 660, d: 0.3, v: 0.16, at: 0.22 }, { w: 'sine', f: [100, 50], d: 0.3, v: 0.3, at: 0.22 }],
    win:        [{ w: 'square', f: 523, d: 0.14, v: 0.14 }, { w: 'square', f: 659, d: 0.14, v: 0.14, at: 0.15 }, { w: 'square', f: 784, d: 0.14, v: 0.14, at: 0.3 }, { w: 'square', f: 1047, d: 0.5, v: 0.16, at: 0.45 }, { w: 'sine', f: 523, d: 0.6, v: 0.16, at: 0.45 }],
    lose:       [{ w: 'sawtooth', f: 392, d: 0.28, v: 0.12, lp: 1200 }, { w: 'sawtooth', f: 330, d: 0.28, v: 0.12, at: 0.3, lp: 1200 }, { w: 'sawtooth', f: 262, d: 0.28, v: 0.12, at: 0.6, lp: 1200 }, { w: 'sawtooth', f: 196, d: 0.7, v: 0.14, at: 0.9, lp: 900 }],
    draw:       [{ w: 'triangle', f: 440, d: 0.2, v: 0.14 }, { w: 'triangle', f: 440, d: 0.35, v: 0.14, at: 0.25 }],

    /* 가챠 */
    pull:       [{ w: 'noise', lp: [300, 4000], d: 0.4, v: 0.16 }, { w: 'sine', f: [200, 800], d: 0.4, v: 0.14 }],
    gachaCommon:[{ w: 'sine', f: 660, d: 0.16, v: 0.14 }],
    gachaRare:  [{ w: 'sine', f: 660, d: 0.12, v: 0.15 }, { w: 'sine', f: 880, d: 0.22, v: 0.15, at: 0.1 }],
    gachaEpic:  [{ w: 'triangle', f: 523, d: 0.12, v: 0.16 }, { w: 'triangle', f: 784, d: 0.12, v: 0.16, at: 0.1 }, { w: 'triangle', f: 1047, d: 0.35, v: 0.18, at: 0.2 }, { w: 'sine', f: [1800, 2600], d: 0.3, v: 0.07, at: 0.2 }],
    gachaLegendary: [
      { w: 'square', f: 523, d: 0.12, v: 0.14 }, { w: 'square', f: 659, d: 0.12, v: 0.14, at: 0.12 }, { w: 'square', f: 784, d: 0.12, v: 0.14, at: 0.24 },
      { w: 'square', f: 1047, d: 0.7, v: 0.16, at: 0.36 }, { w: 'sine', f: 523, d: 0.8, v: 0.2, at: 0.36 }, { w: 'sine', f: [2000, 3200], d: 0.6, v: 0.08, at: 0.4 }
    ]
  };

  /* ---------- 상황 → 소리 매핑 (여기만 고치면 연결 변경) ---------- */
  const SKILL_SOUND  = { nuke: 'skillNuke', aoe: 'aoe', heal: 'heal', healAoe: 'heal', shield: 'shield', buff: 'buff', debuff: 'debuff',
                         dash: 'dash', charge: 'dash', blink: 'dash', pierce: 'pierce', taunt: 'taunt', rescue: 'shield', execute: 'skillNuke' };
  const HIT_SOUND    = { melee: ['hit'], bolt: ['hitBolt', 0.1], arrow: ['hitArrow', 0.14, 'shoot'], beam: ['hitBolt', 0.1, 'beam'], none: ['hit'] };
  const RARITY_SOUND = { common: 'gachaCommon', rare: 'gachaRare', epic: 'gachaEpic', legendary: 'gachaLegendary' };
  const COOLDOWN     = { hit: 35, hitBolt: 35, hitArrow: 35, miss: 90, dot: 140, block: 60, drain: 120, heal: 80, kill: 0, crit: 0, click: 30, rollTick: 0, rollEnd: 0, rollStart: 0, augShow: 0, augSilver: 0, augGold: 0, augPrism: 0, unlock: 0 };
  const CLICK_SKIP   = ['pull', 'startBattle', 'ult'];          // 자체 소리가 있는 버튼은 클릭음 생략
  const MAX_VOICES   = 28;

  /* ---------- 엔진 ---------- */
  const KEY = (typeof CONFIG !== 'undefined' && CONFIG.game ? CONFIG.game.saveKey : 'game') + '_sound';
  let ac = null, master = null, noiseBuf = null, voices = 0;
  const lastAt = {};
  const st = (() => { try { return Object.assign({ on: true, vol: 0.6 }, JSON.parse(localStorage.getItem(KEY))); } catch (e) { return { on: true, vol: 0.6 }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 환경은 무시 */ } };

  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC();
      const comp = ac.createDynamicsCompressor();                       // 동시 다발 소리가 찢어지지 않게
      master = ac.createGain(); master.gain.value = st.on ? st.vol : 0;
      master.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    setTimeout(startBgm, 50);
  }

  const arr = v => (Array.isArray(v) ? v : [v, v]);
  function layer(L, t0, pitch) {
    const dur = L.d, t = t0 + (L.at || 0), g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, L.v), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src;
    if (L.w === 'noise') { src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; }
    else {
      src = ac.createOscillator(); src.type = L.w; const [f0, f1] = arr(L.f).map(x => x * (pitch || 1));
      src.frequency.setValueAtTime(f0, t); if (f1 !== f0) src.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    }
    let node = src;
    [['lp', 'lowpass'], ['hp', 'highpass']].forEach(([k, type]) => {
      if (L[k] === undefined) return;
      const f = ac.createBiquadFilter(), [a, b] = arr(L[k]); f.type = type;
      f.frequency.setValueAtTime(a, t); if (b !== a) f.frequency.exponentialRampToValueAtTime(b, t + dur);
      node.connect(f); node = f;
    });
    node.connect(g); g.connect(master);
    voices++; src.onended = () => { voices--; };
    src.start(t); src.stop(t + dur + 0.05);
  }

  /* play('hit') / play('hit', { delay: 0.1 }) / play('rollTick', { pitch: 1.2 }) = 음높이 배율 */
  function play(name, o) {
    if (!st.on || !ac || ac.state !== 'running') return;
    const def = SOUNDS[name]; if (!def) return;
    const nowMs = performance.now(), cd = COOLDOWN[name] === undefined ? 30 : COOLDOWN[name];
    if (nowMs - (lastAt[name] || -1e9) < cd) return;
    if (voices > MAX_VOICES) return;
    lastAt[name] = nowMs;
    const t0 = ac.currentTime + ((o && o.delay) || 0);
    def.forEach(L => layer(L, t0, o && o.pitch));
  }

  /* ---------- 전투 이벤트 → 소리 (arena.js 의 onEvent 에서 호출) ---------- */
  function fromEvent(ev) {
    switch (ev.type) {
      case 'skill':
        if (ev.slot === 'ult') play('ult');
        play(SKILL_SOUND[ev.kind] || 'skill', ev.slot === 'ult' ? { delay: 0.12 } : null);
        break;
      case 'move':   play('dash'); break;
      case 'aoe':    play('aoe'); break;
      case 'status': play(ev.good ? 'buff' : 'debuff'); break;
      case 'heal':   play(ev.blocked ? 'error' : ev.drain ? 'drain' : 'heal'); break;
      case 'attack': {
        if (ev.dot) { play(ev.kill ? 'kill' : 'dot'); break; }
        const h = HIT_SOUND[ev.proj] || HIT_SOUND.melee;
        if (h[2]) play(h[2]);                                              // 발사음
        if (!ev.hit) { play('miss', { delay: h[1] || 0 }); break; }
        const d = { delay: h[1] || 0 };
        if (ev.kill) play('kill', d);
        else if (ev.dmg === 0) play('block', d);
        else if (ev.crit) play('crit', d);
        else if (!ev.splash) play(h[0], d);
        break;
      }
    }
  }

  /* ---------- 경기 결과 / 가챠 ---------- */
  function result(info) {
    play(info.won ? 'win' : info.draw ? 'draw' : 'lose');
    if (info.reward && info.reward.total > 0) play('coin', { delay: info.won ? 1.0 : 0.5 });
  }
  function gacha(chars) {
    play('pull');
    chars.forEach((c, i) => setTimeout(() => play(RARITY_SOUND[c.rarity] || 'gachaCommon'), 300 + i * 140));   // 카드 공개 간격(140ms)에 맞춤
  }

  /* ---------- 초기화: 첫 클릭 시 오디오 활성화, 켜기/끄기·볼륨 UI ---------- */
  function sync() {
    if (master) master.gain.setTargetAtTime(st.on ? st.vol : 0, ac.currentTime, 0.02);
    const b = document.getElementById('soundBtn'), r = document.getElementById('volume');
    if (b) { b.textContent = st.on && st.vol > 0 ? '🔊' : '🔇'; b.title = st.on ? '소리 끄기' : '소리 켜기'; }
    if (r) r.value = Math.round(st.vol * 100);
  }
  function init() {
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
    document.addEventListener('click', e => {
      const b = e.target.closest('#soundBtn');
      if (b) { unlock(); st.on = !st.on; if (st.on && st.vol === 0) st.vol = 0.6; save(); sync(); play('click'); return; }
      const el = e.target.closest('[data-act]');
      if (el && !CLICK_SKIP.includes(el.dataset.act)) play('click');
    });
    document.addEventListener('input', e => {
      if (e.target.id !== 'volume') return;
      unlock(); st.vol = e.target.value / 100; st.on = st.vol > 0; save(); sync();
    });
    sync();
  }

  /* ---------- BGM (TRACKS 에 곡 추가 → GROUPS 에 이름 넣으면 랜덤 후보에 포함) ---------- */
  const QUAL = { M: [1, 1.26, 1.5], m: [1, 1.19, 1.5], sus: [1, 1.335, 1.5], dim: [1, 1.19, 1.414] };   // 화음 구성
  const DRUMS = {                                   // 8분음표 8칸 중 어디서 칠지 (k 킥 / s 스네어 / h 하이햇 / ohat 오픈햇 / clap 박수 / tom 톰·팀파니 / roll 스네어 롤 / crash 심벌(N마디마다))
    rush:  { k: [0, 4, 7], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7], run: true },
    march: { k: [0, 3, 4, 7], s: [4], h: [] },
    boom:  { k: [0], s: [], h: [] },
    pulse: { k: [0, 2, 4, 6], s: [], h: [1, 3, 5, 7], run: true },
    /* MSI: 힙합 · 락 · 펑크 */
    hip:    { k: [0, 3, 6], s: [4], clap: [4], h: [0, 2, 4, 6], ohat: [7] },
    hipSoft:{ k: [0, 5], s: [4], h: [0, 2, 4, 6] },
    rock:   { k: [0, 3, 4], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7], crash: 4 },
    rockLt: { k: [0, 4], s: [2, 6], h: [0, 2, 4, 6] },
    punk:   { k: [0, 2, 4, 6], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7], crash: 4 },
    funk:   { k: [0, 3, 6], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7], ohat: [5] },
    /* 월즈: 팀파니 · 전쟁북 · 심장박동 */
    timp:   { tom: [0, 3, 4], s: [6], roll: [7], crash: 4 },
    war:    { tom: [0, 2, 4, 6], k: [0, 4], s: [2, 6], roll: [7], crash: 4 },
    heart:  { tom: [0, 1], k: [0] },
    toll:   { tom: [0], crash: 8 },
    /* 신규: 일렉트로닉(4박 킥 + 박수 + 엇박 오픈햇) / 오케스트라(팀파니 두 번 + 심벌) */
    edm:    { k: [0, 2, 4, 6], clap: [2, 6], ohat: [1, 3, 5, 7], crash: 4 },
    orch:   { tom: [0, 4], crash: 4 },
    /* 빌드업 곡용: 파트별(tom/k/s/h)로 구간마다 켜고 끌 수 있습니다 */
    siege:  { tom: [0, 4], k: [0, 3, 4, 7], s: [2, 6], h: [1, 3, 5, 7] },
    /* MSI 힙합: 반박자 느낌의 킥 + 3박 클랩 + 잘게 쪼개지는 하이햇(hroll = 한 칸을 3연타) */
    trap:   { k: [0, 3, 6], clap: [4], h: [0, 1, 2, 4, 5, 6], hroll: [3, 7] },
    /* 월드 군단: 팀파니가 몰아치고 마디 끝마다 스네어 롤 */
    legion: { tom: [0, 3, 4, 6], k: [0, 4], s: [2, 6], roll: [7] },
    /* 2대2 전투용: 질주하는 락(킥 갤럽 + 8비트 하이햇) / 일렉트로닉(4박 킥 + 박수 + 엇박 오픈햇) */
    duelRock: { k: [0, 3, 4, 6], s: [2, 6], h: [0, 1, 2, 3, 4, 5, 6, 7], tom: [0, 4] },
    duelEdm:  { k: [0, 2, 4, 6], clap: [2, 6], h: [0, 2, 4, 6], ohat: [1, 3, 5, 7] }
  };
  /* chords: [루트Hz, 화음종류] / arp: 8칸 멜로디 배율(0=쉼) / pad: 길게 깔리는 화음 / bell: 종소리 칸 / echo: 메아리 */
  const TRACKS = {
    lobby:   { bpm: 84, vol: 0.09, wave: 'triangle', pad: 1,
               chords: [[220, 'm'], [174.61, 'M'], [130.81, 'M'], [196, 'M']], arp: [1, 1.5, 2, 3, 2, 1.5, 2, 1.5] },

    rush:    { bpm: 142, vol: 0.085, wave: 'square', arpLp: 2500, drums: 'rush',                       // 긴박
               chords: [[146.83, 'm'], [116.54, 'M'], [174.61, 'M'], [130.81, 'M']], arp: [1, 2, 1.5, 2, 1, 2, 1.5, 3] },

    epic:    { bpm: 104, vol: 0.08, wave: 'sawtooth', arpLp: 1400, drums: 'march',                     // 웅장
               pad: 1, padWave: 'sawtooth', padLp: 900, padAtt: 0.25, padOct: 1,
               chords: [[130.81, 'm'], [103.83, 'M'], [155.56, 'M'], [116.54, 'M']], arp: [2, 0, 2, 0, 3, 0, 2, 0] },

    odyssey: { bpm: 56, vol: 0.075, wave: 'sine', drums: 'boom', bell: [0, 4],                           // 스페이스 오디세이풍
               pad: 1, padWave: 'sawtooth', padLp: 500, padAtt: 1.2, padVol: 0.5, padOct: 1, bassWave: 'triangle',
               chords: [[130.81, 'sus'], [174.61, 'sus'], [196, 'sus'], [146.83, 'm']], arp: [0, 0, 0, 0, 0, 0, 0, 0] },

    mystic:  { bpm: 72, vol: 0.08, wave: 'triangle', arpLp: 3000, echo: 1, bell: [0, 3, 6],              // 신비
               pad: 1, padLp: 1200, padAtt: 0.5,
               chords: [[196, 'm'], [155.56, 'M'], [233.08, 'M'], [174.61, 'sus']], arp: [1, 1.5, 2.25, 3, 2.25, 1.5, 0, 3] },

    pursuit: { bpm: 168, vol: 0.08, wave: 'sawtooth', arpLp: 2000, drums: 'pulse',                      // 추격
               chords: [[220, 'm'], [220, 'm'], [207.65, 'M'], [196, 'M']], arp: [1, 1, 2, 1, 1.5, 1, 2, 1.5] }
  };
  /* ================= 빌드업 → 폭발 곡 =================
     form: 구간(마디 수 bars)마다 켜지는 레이어 on 목록으로 편곡을 만듭니다. 마지막 구간 뒤에는 처음으로 돌아가 반복합니다.
       레이어: pad bell bass tom kick snare hat arp lead stab
       구간 옵션: dbl(16분 겹침) riser(끝 2마디 노이즈 상승) fill(마지막 마디 스네어 롤) gap(마지막 마디 끝 2칸 무음) boom(첫 박 폭발) crash:N(N마디마다 심벌)
       구간 길이는 코드 진행(4마디)의 배수로 맞춰야 화음이 어긋나지 않습니다. */
  TRACKS.crescendo = { bpm: 96, vol: 0.085, wave: 'sawtooth', arpLp: 1400, arpLen: 0.8, drums: 'siege',
    pad: 1, padWave: 'sawtooth', padLp: 900, padAtt: 0.5, padVol: 0.55, padOct: 1, padVib: 5, bassWave: 'sawtooth', bassLp: 420,
    bass: [1, 0, 1, 1, 0, 1, 0, 1], bassLen: 0.9, bell: [0, 4], stab: [0, 3, 6], stabWave: 'sawtooth', stabVol: 0.42, stabLp: 1700, stabLen: 0.7,
    lead: [[3, 0, 0, 2.67, 2.38, 0, 2.67, 2.38], [2, 0, 1.78, 0, 1.5, 0, 1.19, 0], [1.5, 0, 1.26, 0, 1.5, 0, 2, 0], [1.5, 0, 1.78, 0, 2, 0, 1.78, 1.26]],
    leadWave: 'sawtooth', leadLp: 2400, leadLen: 2.2, leadVol: 0.8, leadAtt: 0.03, leadVib: 10, leadUni: 10,
    chords: [[146.83, 'm'], [196, 'm'], [233.08, 'M'], [220, 'M']], arp: [1, 1.5, 2, 1.5, 1, 1.5, 2, 2.38],
    form: [
      { name: '여명',   bars: 4, on: ['pad', 'bell'] },
      { name: '심장박동', bars: 4, on: ['pad', 'bell', 'bass', 'tom'] },
      { name: '행군',   bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'hat', 'arp'] },
      { name: '고조',   bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'hat', 'arp', 'stab'], dbl: 1, riser: 1, fill: 1, gap: 1 },
      { name: '폭발',   bars: 8, on: ['pad', 'bell', 'bass', 'tom', 'kick', 'snare', 'hat', 'arp', 'stab', 'lead'], dbl: 1, boom: 1, crash: 4 },
      { name: '여운',   bars: 4, on: ['pad', 'bell', 'tom'] }
    ] };
  /* ================= 신규 경기 BGM 3곡 (GROUPS.battle 랜덤 후보) ================= */
  Object.assign(TRACKS, {
    /* 스페이스 오디세이풍: 아주 느린 박자, 넓게 깔리는 패드와 멀리서 울리는 종소리 */
    cosmos: { bpm: 58, vol: 0.075, wave: 'sine', drums: 'heart', bell: [0, 4], arpLen: 3.2,
              pad: 1, padWave: 'sawtooth', padLp: 620, padAtt: 1.6, padVol: 0.5, padOct: 1, bassWave: 'triangle', riser: 1,
              lead: [[0, 0, 0, 0, 3, 0, 0, 0], [0, 0, 0, 2.5, 0, 0, 0, 0], [0, 0, 0, 0, 4, 0, 0, 3], [0, 0, 0, 0, 0, 0, 2.5, 0]], leadWave: 'sine', leadLen: 4, leadVol: 0.55, leadLp: 2200, leadAtt: 0.25, leadOct: 1,
              chords: [[110, 'sus'], [98, 'sus'], [130.81, 'M'], [123.47, 'dim']], arp: [1, 0, 0, 0, 1.5, 0, 0, 0] },

    /* NCS풍 일렉트로닉: 4박 킥 + 박수 + 엇박 베이스, 사이드체인 펌핑 패드, 슈퍼소 리드 */
    neon:   { bpm: 128, vol: 0.08, wave: 'square', arpLp: 2400, arpLen: 0.6, drums: 'edm',
              pad: 1, padWave: 'sawtooth', padLp: 1500, padAtt: 0.05, padVol: 0.4, padOct: 1, pump: 1,
              bass: [0, 1, 0, 1, 0, 1, 0, 1], bassWave: 'sawtooth', bassLp: 520, bassLen: 0.8,
              lead: [[2, 0, 1.5, 0, 2, 2.38, 3, 0], [2, 0, 1.5, 0, 2, 2.52, 3, 0], [2, 0, 1.5, 0, 2, 2.52, 3, 2.52], [2, 0, 2.52, 0, 3, 0, 2.52, 2]], leadWave: 'sawtooth', leadLp: 3400, leadLen: 1.1, leadVol: 0.7, leadUni: 14,
              chords: [[164.81, 'm'], [130.81, 'M'], [196, 'M'], [146.83, 'M']], arp: [1, 0, 1.5, 1, 0, 1.5, 2, 0] },

    /* 클래식·웅장: 현악 오스티나토(바이올린) 위로 비브라토 선율, 팀파니와 심벌 */
    grand:  { bpm: 92, vol: 0.08, wave: 'sawtooth', arpLp: 2000, arpLen: 0.7, dbl: 1, arpVib: 8, drums: 'orch',
              pad: 1, padWave: 'sawtooth', padLp: 1500, padAtt: 0.7, padVol: 0.5, padOct: 1, padVib: 6, bassWave: 'triangle', riser: 1,
              lead: [[2, 0, 2.38, 0, 3, 0, 2.67, 2.38], [1.5, 0, 1.26, 0, 1, 0, 1.12, 1.26], [1.19, 0, 1.5, 0, 2, 0, 1.78, 1.5], [1.5, 0, 1.78, 0, 1.26, 0, 1.5, 0]], leadWave: 'sawtooth', leadLp: 2600, leadLen: 2.4, leadVol: 0.85, leadAtt: 0.09, leadVib: 14,
              chords: [[146.83, 'm'], [233.08, 'M'], [196, 'm'], [220, 'M']], arp: [[1, 1.5, 2, 1.5, 1, 1.5, 2, 1.5], [1, 1.5, 2, 1.5, 1, 1.5, 2, 1.5], [1, 1.5, 2, 1.5, 1, 1.5, 2, 1.5], [1, 1.5, 2, 1.5, 1, 1.5, 2, 1.78]] }
  });
  /* ================= MSI: 힙하고 락하고 자유분방 ================= */
  Object.assign(TRACKS, {
    /* 밴픽 */
    msi_d1: { bpm: 82, vol: 0.085, wave: 'triangle', echo: 1, swing: 0.2, drums: 'hipSoft', bell: [0, 4],                      // 로파이 힙합
              pad: 1, padWave: 'triangle', padLp: 1100, padAtt: 0.4, bass: [1, 0, 0, 1, 0, 0, 1, 0], bassWave: 'sine', bassLen: 1.4,
              chords: [[174.61, 'm'], [138.59, 'M'], [207.65, 'M'], [155.56, 'M']], arp: [[1, 0, 1.5, 0, 2, 0, 1.5, 0], [1.19, 0, 1.5, 0, 2.38, 0, 1.78, 0]] },
    msi_d2: { bpm: 100, vol: 0.085, wave: 'triangle', swing: 0.12, drums: 'funk', arpLp: 2600,                                   // 쿨한 그루브
              bass: [1, 0, 0, 1, 0, 1, 0, 1.5], bassWave: 'sawtooth', bassLp: 700, stab: [3, 7], stabWave: 'square', stabVol: 0.35, stabLp: 1500, stabLen: 0.6,
              chords: [[146.83, 'm'], [196, 'M'], [130.81, 'M'], [220, 'm']], arp: [0, 0, 1.5, 0, 0, 2, 0, 1.78] },
    msi_d3: { bpm: 108, vol: 0.08, wave: 'sawtooth', arpLp: 1800, drums: 'rockLt', swing: 0.05,                                  // 개러지 락 워밍업
              bass: [1, 0, 1, 0, 1, 0, 1.5, 0], bassWave: 'sawtooth', bassLp: 650, stab: [0, 4], stabVol: 0.45,
              chords: [[164.81, 'm'], [146.83, 'M'], [130.81, 'M'], [146.83, 'M']], arp: [1, 0, 1.5, 0, 1.19, 0, 1.5, 0] },
    /* 경기 */
    msi_m1: { bpm: 138, vol: 0.085, wave: 'sawtooth', arpLp: 1500, drums: 'rock',                                              // 락 라이엇
              bass: [1, 0, 1, 0, 1, 1, 0, 1], bassWave: 'sawtooth', bassLp: 800, stab: [0, 3, 6], stabVol: 0.5, lead: [[2, 0, 2.38, 0, 3, 2.67, 2, 0], [3, 0, 2.67, 0, 2.38, 0, 2, 0], [2, 2.38, 3, 0, 3.56, 0, 3, 2.67], [2.38, 0, 2, 0, 1.78, 0, 2, 0]],
              leadWave: 'sawtooth', leadLp: 2600, leadVol: 0.7,
              chords: [[164.81, 'm'], [146.83, 'M'], [130.81, 'M'], [146.83, 'M']], arp: [0, 0, 0, 0, 0, 0, 0, 0] },
    msi_m2: { bpm: 94, vol: 0.09, wave: 'triangle', swing: 0.18, drums: 'hip', echo: 1,                                        // 힙합 스트럿
              pad: 1, padWave: 'triangle', padLp: 900, padAtt: 0.3, padVol: 0.45, bass: [1, 0, 0, 1, 0, 0, 1, 0], bassWave: 'sine', bassLen: 1.6,
              lead: [[2, 0, 0, 2.38, 0, 3, 0, 2], [2.67, 0, 2.38, 0, 2, 0, 0, 0], [2, 0, 2.38, 0, 3, 0, 3.56, 0], [3, 0, 2.67, 0, 2.38, 0, 2, 0]], leadWave: 'square', leadLp: 2200, leadLen: 0.9,
              chords: [[220, 'm'], [196, 'M'], [174.61, 'M'], [164.81, 'M']], arp: [0, 0, 0, 0, 0, 0, 0, 0] },
    msi_m3: { bpm: 122, vol: 0.085, wave: 'square', arpLp: 2400, drums: 'funk', swing: 0.1,                                     // 자유분방 펑크 잼
              bass: [1, 0, 1, 1, 0, 1, 0, 1.5], bassWave: 'sawtooth', bassLp: 900, stab: [1, 3, 5, 7], stabWave: 'square', stabVol: 0.32, stabLen: 0.5, stabLp: 1700,
              lead: [[2, 2.38, 0, 2.67, 3, 0, 2.38, 0], [3, 0, 3.56, 3, 0, 2.67, 0, 2], [2.67, 0, 3, 0, 2.38, 2, 0, 0], [2, 0, 2.38, 2.67, 0, 3, 3.56, 0]], leadWave: 'square', leadLp: 3000,
              chords: [[146.83, 'm'], [196, 'M'], [130.81, 'M'], [220, 'm']], arp: [0, 0, 0, 0, 0, 0, 0, 0] }
  });

  /* ================= 월드 챔피언십: 웅장 · 비장 · 숨막힘 ================= */
  Object.assign(TRACKS, {
    /* 밴픽 */
    wld_d1: { bpm: 72, vol: 0.08, wave: 'sine', drums: 'toll', bell: [0, 4],                                                     // 개막식
              pad: 1, padWave: 'sawtooth', padLp: 800, padAtt: 0.8, padVol: 0.55, padOct: 1, bassWave: 'triangle', riser: 1,
              chords: [[146.83, 'm'], [116.54, 'M'], [174.61, 'M'], [130.81, 'M']], arp: [2, 0, 0, 0, 3, 0, 2.5, 0] },
    wld_d2: { bpm: 66, vol: 0.08, wave: 'sawtooth', arpLp: 1100, drums: 'timp', echo: 1, bell: [0],                                // 챔피언의 전당
              pad: 1, padWave: 'sawtooth', padLp: 650, padAtt: 1.0, padVol: 0.5, padOct: 1, bassWave: 'triangle',
              chords: [[130.81, 'm'], [103.83, 'M'], [116.54, 'M'], [98, 'm']], arp: [0, 0, 0, 0, 3, 0, 0, 0] },
    wld_d3: { bpm: 60, vol: 0.075, wave: 'sine', drums: 'heart', bell: [0],                                                      // 고요한 경기장
              pad: 1, padWave: 'sawtooth', padLp: 420, padAtt: 1.4, padVol: 0.5, padOct: 1, bassWave: 'triangle', riser: 1,
              chords: [[110, 'sus'], [116.54, 'm'], [103.83, 'dim'], [110, 'm']], arp: [0, 0, 0, 0, 0, 0, 0, 0] },
    /* 경기 */
    wld_m1: { bpm: 98, vol: 0.085, wave: 'sawtooth', arpLp: 1300, drums: 'war', dbl: 1, arpLen: 1,                              // 타이탄의 찬가
              pad: 1, padWave: 'sawtooth', padLp: 1000, padAtt: 0.25, padVol: 0.65, padOct: 1, bassWave: 'sawtooth', bassLp: 500, riser: 1,
              lead: [[3, 0, 0, 2.5, 3, 0, 4, 0], [3.56, 0, 3, 0, 2.5, 0, 2, 0], [3, 0, 4, 0, 4.5, 0, 4, 3.56], [3, 0, 0, 0, 2.5, 0, 3, 0]], leadWave: 'sawtooth', leadLp: 1800, leadLen: 2, leadVol: 0.8,
              chords: [[146.83, 'm'], [116.54, 'M'], [174.61, 'M'], [130.81, 'M']], arp: [1, 1, 1.5, 1, 1, 1.19, 1.5, 1.19] },
    wld_m2: { bpm: 132, vol: 0.085, wave: 'sawtooth', arpLp: 1500, drums: 'war', dbl: 1, arpLen: 0.9,                             // 파이널 아워
              pad: 1, padWave: 'sawtooth', padLp: 900, padAtt: 0.15, padOct: 1, bassWave: 'sawtooth', bassLp: 450, riser: 1,
              chords: [[220, 'm'], [174.61, 'M'], [130.81, 'M'], [164.81, 'M']], arp: [[1, 1, 1.5, 1, 1.19, 1, 1.5, 2], [1, 1, 1.5, 1, 1.6, 1, 1.5, 1.19]] },
    wld_m3: { bpm: 70, vol: 0.08, wave: 'sawtooth', arpLp: 900, drums: 'heart', echo: 1, bell: [0, 4],                             // 숨막히는 압박
              pad: 1, padWave: 'sawtooth', padLp: 380, padAtt: 1.0, padVol: 0.7, padOct: 1, bassWave: 'sawtooth', bassLp: 300, riser: 1,
              chords: [[130.81, 'dim'], [138.59, 'm'], [123.47, 'dim'], [130.81, 'm']], arp: [1, 0, 1.06, 0, 1, 0, 1.19, 0] }
  });
  /* ================= MSI 전용: 트랩 힙합 '스트리트 앤섬' (젊음 · 트렌디 · 자신감) =================
     808 베이스 + 3연타 하이햇 + 반복되는 종소리 훅. 인트로 → 벌스 → 훅 → 브레이크(드럼 빠지고 상승 후 정적) → 다시 훅으로 */
  TRACKS.msi_m4 = { bpm: 140, vol: 0.088, wave: 'square', arpLp: 2100, arpLen: 0.55, drums: 'trap', swing: 0.06,
    pad: 1, padWave: 'triangle', padLp: 1400, padAtt: 0.2, padVol: 0.4, padOct: 0.5, riser: 1,
    bass: [1, 0, 0, 1, 0, 0, 1, 0], bassWave: 'triangle', bassLp: 380, bassLen: 1.6,
    arp: [[2, 0, 1.5, 0, 1.19, 0, 1.5, 2], [2, 0, 1.5, 0, 1.26, 0, 1.5, 2], [2, 0, 1.5, 0, 1.26, 0, 1.5, 2], [2, 0, 1.5, 0, 1.26, 0, 1.5, 2]],
    lead: [[1.5, 0, 1.5, 1.19, 0, 1, 0, 1.19], [1.5, 0, 1.5, 1.26, 0, 1, 0, 1.26], [2, 0, 2, 1.5, 0, 1.26, 0, 1.5], [1.5, 0, 1.5, 1.26, 0, 1, 0, 1.5]],
    leadWave: 'triangle', leadLp: 2600, leadLen: 0.8, leadVol: 0.75, leadAtt: 0.005, leadUni: 7,
    stab: [0, 6], stabWave: 'square', stabVol: 0.3, stabLp: 1500, stabLen: 0.5,
    chords: [[220, 'm'], [174.61, 'M'], [130.81, 'M'], [196, 'M']],
    form: [
      { name: '인트로', bars: 4, on: ['pad', 'arp', 'hat'] },
      { name: '벌스',   bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp'] },
      { name: '훅',     bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'lead', 'stab'], boom: 1, crash: 4 },
      { name: '브레이크', bars: 4, on: ['pad', 'arp', 'lead', 'hat'], riser: 1, gap: 1 },
      { name: '훅',     bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'lead', 'stab'], boom: 1, crash: 4 }
    ] };

  /* ================= 월드 챔피언십 전용: '레퀴엠 오브 타이탄' (웅장 · 비장 · 치열 · 긴장) =================
     현악 오스티나토와 팀파니가 점점 몰아치다 대폭발. 개전 → 진군 → 격돌 → 절규(고조·정적) → 대폭발 → 정적 */
  TRACKS.wld_m4 = { bpm: 108, vol: 0.088, wave: 'sawtooth', arpLp: 1700, arpLen: 0.75, dbl: 1, arpVib: 8, drums: 'legion',
    pad: 1, padWave: 'sawtooth', padLp: 1100, padAtt: 0.8, padVol: 0.55, padOct: 1, padVib: 6, riser: 1,
    bass: [1, 0, 1, 1, 0, 1, 1, 0], bassWave: 'sawtooth', bassLp: 460, bassLen: 0.85, bell: [0, 4],
    arp: [[2, 3, 2.38, 3, 2, 3, 2.38, 3], [2, 3, 2.52, 3, 2, 3, 2.52, 3], [2, 3, 2.38, 3, 2, 3, 2.38, 3], [2, 3, 2.52, 3, 2, 3, 2.52, 3]],
    lead: [[3, 0, 0, 2.38, 2.67, 0, 3, 0], [2, 0, 1.5, 0, 1.26, 0, 1.5, 0], [2, 0, 1.78, 0, 1.5, 0, 1.19, 0], [1.5, 0, 1.78, 0, 2, 0, 1.26, 0]],
    leadWave: 'sawtooth', leadLp: 2500, leadLen: 2.4, leadVol: 0.85, leadAtt: 0.04, leadVib: 12, leadUni: 10,
    stab: [0, 3], stabWave: 'sawtooth', stabVol: 0.45, stabLp: 1600, stabLen: 0.8,
    chords: [[130.81, 'm'], [207.65, 'M'], [174.61, 'm'], [196, 'M']],
    form: [
      { name: '개전', bars: 4, on: ['pad', 'bell', 'tom'] },
      { name: '진군', bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'arp'] },
      { name: '격돌', bars: 8, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab', 'lead'], crash: 4 },
      { name: '절규', bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab'], riser: 1, fill: 1, gap: 1 },
      { name: '대폭발', bars: 8, on: ['pad', 'bell', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab', 'lead'], boom: 1, crash: 2 },
      { name: '정적', bars: 4, on: ['pad', 'bell', 'tom'] }
    ] };

  /* ================= 2대2 투기장 전투 BGM 3곡 (GROUPS.duel 랜덤 후보) =================
     시작부터 킥이 달리고, 중반에 리드가 터지며, 고조(상승·정적) 뒤 대폭발로 돌아오는 구성입니다. */
  Object.assign(TRACKS, {
    /* 질주하는 락: 소여 리드 + 갤럽 킥 + 8분 베이스 */
    duel_1: { bpm: 152, vol: 0.088, wave: 'sawtooth', arpLp: 1700, arpLen: 0.7, drums: 'duelRock',
              pad: 1, padWave: 'sawtooth', padLp: 1200, padAtt: 0.05, padVol: 0.45, padOct: 1,
              bass: [1, 1, 1, 1, 1, 1, 1, 1.5], bassWave: 'sawtooth', bassLp: 650, bassLen: 0.8,
              stab: [0, 3, 6], stabWave: 'sawtooth', stabVol: 0.45, stabLp: 1800, stabLen: 0.7,
              lead: [[3, 0, 3.56, 3, 0, 2.38, 2, 0], [3, 0, 4, 3, 0, 2.52, 2, 0], [2.52, 0, 3, 2.52, 0, 2, 2.25, 0], [3, 0, 2.52, 3, 0, 4, 3, 0]],
              leadOct: 1, leadWave: 'sawtooth', leadLp: 2800, leadLen: 1.4, leadVol: 0.8, leadAtt: 0.01, leadUni: 10,
              chords: [[220, 'm'], [174.61, 'M'], [261.63, 'M'], [196, 'M']], arp: [1, 1.5, 2, 1.5, 1, 1.5, 2, 1.5],
              form: [
                { name: '점화', bars: 4, on: ['pad', 'bass', 'kick', 'hat', 'arp'], boom: 1 },
                { name: '질주', bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'stab'], crash: 4 },
                { name: '격돌', bars: 8, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'hat', 'arp', 'stab', 'lead'], dbl: 1, crash: 4 },
                { name: '고조', bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'hat', 'arp', 'stab'], dbl: 1, riser: 1, fill: 1, gap: 1 },
                { name: '폭발', bars: 8, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'hat', 'arp', 'stab', 'lead'], dbl: 1, boom: 1, crash: 2 }
              ] },

    /* 네온 대결: 사이드체인 펌핑 패드 + 엇박 베이스 + 슈퍼소 리드 (빌드 → 드롭 → 브리지 → 드롭) */
    duel_2: { bpm: 140, vol: 0.086, wave: 'square', arpLp: 2400, arpLen: 0.6, drums: 'duelEdm',
              pad: 1, padWave: 'sawtooth', padLp: 1600, padAtt: 0.05, padVol: 0.42, padOct: 1, pump: 1,
              bass: [0, 1, 0, 1, 0, 1, 0, 1], bassWave: 'sawtooth', bassLp: 560, bassLen: 0.8,
              stab: [3, 7], stabWave: 'square', stabVol: 0.3, stabLp: 1800, stabLen: 0.5,
              lead: [[2, 0, 1.78, 1.5, 0, 1.19, 1.5, 0], [2, 0, 1.5, 1.26, 0, 1.5, 2, 0], [1.26, 0, 1.5, 2, 0, 1.5, 1.26, 0], [1.5, 0, 1.26, 1, 0, 1.26, 1.5, 2]],
              leadWave: 'sawtooth', leadLp: 3400, leadLen: 1.1, leadVol: 0.7, leadUni: 14,
              chords: [[174.61, 'm'], [138.59, 'M'], [207.65, 'M'], [155.56, 'M']], arp: [1, 0, 1.5, 1, 0, 1.5, 2, 0],
              form: [
                { name: '도발',   bars: 4, on: ['pad', 'kick', 'hat', 'arp'], boom: 1 },
                { name: '빌드',   bars: 4, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'stab'], riser: 1, fill: 1, gap: 1 },
                { name: '드롭',   bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'stab', 'lead'], dbl: 1, boom: 1, crash: 4 },
                { name: '브리지', bars: 4, on: ['pad', 'bass', 'hat', 'arp', 'lead'] },
                { name: '드롭',   bars: 8, on: ['pad', 'bass', 'kick', 'snare', 'hat', 'arp', 'stab', 'lead'], dbl: 1, boom: 1, crash: 4 }
              ] },

    /* 영웅의 진군: 현악 오스티나토 + 팀파니 + 비브라토 선율 (밝고 웅장하게 몰아치는 곡) */
    duel_3: { bpm: 148, vol: 0.088, wave: 'sawtooth', arpLp: 1900, arpLen: 0.75, dbl: 1, arpVib: 8, drums: 'legion',
              pad: 1, padWave: 'sawtooth', padLp: 1300, padAtt: 0.5, padVol: 0.5, padOct: 1, padVib: 6,
              bass: [1, 0, 1, 1, 0, 1, 1, 0], bassWave: 'sawtooth', bassLp: 480, bassLen: 0.85, bell: [0, 4],
              stab: [0, 3], stabWave: 'sawtooth', stabVol: 0.42, stabLp: 1700, stabLen: 0.8,
              lead: [[1.26, 0, 1.5, 0, 2, 0, 1.5, 1.26], [1.5, 0, 1.26, 0, 1, 0, 1.26, 1.5], [1.5, 0, 1.19, 0, 1, 0, 1.19, 0], [1.5, 0, 1.26, 0, 1, 0, 1.5, 2]],
              leadWave: 'sawtooth', leadLp: 2600, leadLen: 2, leadVol: 0.85, leadAtt: 0.04, leadVib: 12, leadUni: 8,
              chords: [[146.83, 'M'], [220, 'M'], [246.94, 'm'], [196, 'M']],
              arp: [[1, 1.5, 2, 1.5, 1, 1.5, 2, 2.52], [1, 1.5, 2, 1.5, 1, 1.5, 2, 2.52], [1, 1.5, 2, 1.5, 1, 1.5, 2, 2.38], [1, 1.5, 2, 1.5, 1, 1.5, 2, 2.52]],
              form: [
                { name: '개전',   bars: 4, on: ['pad', 'bell', 'bass', 'tom', 'kick', 'arp'], boom: 1 },
                { name: '진군',   bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab'] },
                { name: '격돌',   bars: 8, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab', 'lead'], crash: 4 },
                { name: '절규',   bars: 4, on: ['pad', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab'], riser: 1, fill: 1, gap: 1 },
                { name: '대폭발', bars: 8, on: ['pad', 'bell', 'bass', 'tom', 'kick', 'snare', 'arp', 'stab', 'lead'], boom: 1, crash: 2 }
              ] }
  });

  const GROUPS = { lobby: ['lobby', 'cosmos', 'neon', 'grand'], battle: ['rush', 'epic', 'odyssey', 'mystic', 'pursuit', 'crescendo'],
    draft_msi: ['msi_d1', 'msi_d2', 'msi_d3'], match_msi: ['msi_m1', 'msi_m2', 'msi_m3', 'msi_m4'],
    draft_wld: ['wld_d1', 'wld_d2', 'wld_d3'], match_wld: ['wld_m1', 'wld_m2', 'wld_m3', 'wld_m4'],
    duel: ['duel_1', 'duel_2', 'duel_3'] };   // Sound.bgm('draft') / ('battle') = 대회에 맞는 그룹 중 랜덤

  let bgmName = null, bgmTimer = 0, bgmNext = 0, bgmStep = 0, bgmGain = null;
  let wantReq = null, wantBgm = null, bgmPlaying = null; const lastPick = {};

  /* o.lp 로우패스 / o.att 어택 / o.vib 비브라토 깊이(센트, 현악) / o.uni 유니즌 디튠(센트, 슈퍼소 느낌) / o.dest 연결할 노드(펌핑용) */
  function bgmNote(f, t, d, v, w, o) {
    o = o || {};
    const g = ac.createGain(), att = o.att || 0.02, oscs = [];
    const mk = det => { const x = ac.createOscillator(); x.type = w; x.frequency.value = f; if (det) x.detune.value = det; oscs.push(x); return x; };
    const voices = o.uni ? [mk(-o.uni), mk(0), mk(o.uni)] : [mk(0)];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v / (o.uni ? 2 : 1)), t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let fl = null;
    if (o.lp) { fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.connect(g); }
    voices.forEach(x => x.connect(fl || g));
    if (o.vib) {                                                    // 느린 어택 뒤 서서히 커지는 비브라토
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + Math.min(d * 0.6, 0.5));
      lfo.connect(lg); voices.forEach(x => lg.connect(x.detune)); lfo.start(t); lfo.stop(t + d + 0.05);
    }
    g.connect(o.dest || bgmGain); oscs.forEach(x => { x.start(t); x.stop(t + d + 0.05); });
  }
  /* 사이드체인 느낌: 박마다 볼륨이 쑥 내려갔다 올라오는 버스 (T.pump 트랙의 패드에 사용) */
  function duckBus(t, e) {
    const g = ac.createGain(), beat = e * 2; g.connect(bgmGain);
    for (let k = 0; k < 4; k++) { g.gain.setValueAtTime(0.2, t + k * beat); g.gain.linearRampToValueAtTime(1, t + k * beat + beat * 0.85); }
    return g;
  }
  function bgmDrum(kind, t, v) {
    const g = ac.createGain(); g.connect(bgmGain);
    if (kind === 'kick') {
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(v * 2.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g); o.start(t); o.stop(t + 0.16);
    } else if (kind === 'tom') {                                    // 낮은 톰 / 팀파니
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.35);
      g.gain.setValueAtTime(v * 2.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g); o.start(t); o.stop(t + 0.6);
    } else {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter();
      const P = { snare: [0.12, 'highpass', 1500, 1.3], hat: [0.04, 'highpass', 6000, 0.6], ohat: [0.2, 'highpass', 6500, 0.55], clap: [0.09, 'bandpass', 1400, 1.2], crash: [1.3, 'highpass', 3500, 0.7] }[kind] || [0.04, 'highpass', 6000, 0.6];
      s.buffer = noiseBuf; f.type = P[1]; f.frequency.value = P[2];
      g.gain.setValueAtTime(v * P[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + P[0]);
      s.connect(f); f.connect(g); s.start(t); s.stop(t + P[0] + 0.02);
    }
  }
  function bgmRiser(t, dur, v) {                                    // 긴장감 상승 노이즈
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 1.4, t + dur * 0.95); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bgmGain); s.start(t); s.stop(t + dur + 0.05);
  }
  /* 구간 편곡: 몇 번째 마디인지로 지금 구간·구간 안 위치를 찾습니다 */
  function formAt(T, bar) {
    let b = bar % T.form.reduce((a, x) => a + x.bars, 0);
    for (const x of T.form) { if (b < x.bars) return { s: x, sb: b, last: b === x.bars - 1 }; b -= x.bars; }
    return { s: T.form[0], sb: 0, last: false };
  }
  function bgmSchedule() {
    const T = TRACKS[bgmName]; if (!T || !ac) return;
    const e = 60 / T.bpm / 2, D = DRUMS[T.drums], pick = (p, bar) => (Array.isArray(p[0]) ? p[bar % p.length] : p);
    while (bgmNext < ac.currentTime + 0.3) {
      const bar = Math.floor(bgmStep / 8), i = bgmStep % 8, ch = T.chords[bar % T.chords.length], root = ch[0];
      const t = bgmNext + (T.swing && i % 2 ? T.swing * e : 0);
      const F = T.form ? formAt(T, bar) : null, on = n => !F || F.s.on.includes(n);          // 구간 편곡: 지금 켜진 레이어만 연주
      if (F && F.s.gap && F.last && i >= 6) { bgmNext += e; bgmStep++; continue; }          // 폭발 직전 정적
      if (F && i === 0) {
        if (F.s.boom && F.sb === 0) {                                                        // 폭발: 심벌 + 킥 + 팀파니 + 서브 베이스 + 풀 화음
          bgmDrum('crash', t, T.vol * 1.3); bgmDrum('kick', t, T.vol * 1.2); bgmDrum('tom', t, T.vol * 1.2);
          bgmNote(root * 0.5, t, e * 6, T.vol * 2.2, 'sine');
          [1, 1.5, 2, 3].forEach(m => bgmNote(root * m, t, e * 5, T.vol * 0.7, 'sawtooth', { lp: 2200, att: 0.005, uni: 12 }));
        } else if (F.s.crash && F.sb > 0 && F.sb % F.s.crash === 0) bgmDrum('crash', t, T.vol);
        if (F.s.riser && F.sb === F.s.bars - 2) bgmRiser(t, e * 16, T.vol);                  // 끝 2마디 동안 노이즈 상승
      }
      if (F && F.s.fill && F.last && (i === 4 || i === 5)) for (let q = 0; q < 4; q++) bgmDrum('snare', t + q * e / 4, T.vol * (0.5 + (i - 4) * 0.35 + q * 0.12));   // 스네어 롤
      const r = on('arp') ? pick(T.arp, bar)[i] : 0;
      if (r) {
        bgmNote(root * r, t, e * (T.arpLen || 1.6), T.vol, T.wave, { lp: T.arpLp, vib: T.arpVib, uni: T.arpUni });
        if (T.dbl || (F && F.s.dbl)) bgmNote(root * r, t + e / 2, e * 0.8, T.vol * 0.8, T.wave, { lp: T.arpLp, vib: T.arpVib, uni: T.arpUni });         // 16분 겹치기(현악 오스티나토)
        if (T.echo) bgmNote(root * r, t + e * 1.5, e * 1.6, T.vol * 0.35, T.wave, { lp: T.arpLp });
      }
      if (T.lead && on('lead')) {                                                                                      // 리드 멜로디(마디마다 다른 패턴)
        const lr = pick(T.lead, bar)[i];
        if (lr) bgmNote(root * lr * (T.leadOct || 2), t, e * (T.leadLen || 1.2), T.vol * (T.leadVol || 0.9), T.leadWave || 'square', { lp: T.leadLp || 3200, att: T.leadAtt || 0.01, vib: T.leadVib, uni: T.leadUni });
      }
      if (i === 0 && T.pad && on('pad')) { const dest = T.pump ? duckBus(t, e) : null; QUAL[ch[1] || 'M'].forEach(m => bgmNote(root * m * (T.padOct || 0.5), t, e * 8, T.vol * (T.padVol || 0.6), T.padWave || 'sine', { lp: T.padLp, att: T.padAtt, vib: T.padVib, dest })); }
      if (!on('bass')) { /* 베이스 꺼짐 */ }
      else if (T.bass) { const b = T.bass[i]; if (b) bgmNote(root * 0.5 * b, t, e * (T.bassLen || 0.9), T.vol * 1.5, T.bassWave || 'sawtooth', { lp: T.bassLp || 600 }); }
      else if (i === 0) bgmNote(root * 0.5, t, e * 3, T.vol * 1.4, T.bassWave || 'sine');
      if (T.stab && T.stab.includes(i) && on('stab')) [1, 1.5, 2].forEach(m => bgmNote(root * m, t, e * (T.stabLen || 0.9), T.vol * (T.stabVol || 0.55), T.stabWave || 'sawtooth', { lp: T.stabLp || 1900, att: 0.005 }));   // 파워코드 스탭
      if (T.bell && T.bell.includes(i) && on('bell')) {
        const bf = root * (i < 4 ? 4 : 6);
        bgmNote(bf, t, 2.2, T.vol * 0.7, 'sine', { att: 0.005 });
        bgmNote(bf * 2.76, t, 1.2, T.vol * 0.2, 'sine', { att: 0.005 });
      }
      if (D) {
        on('kick') && (D.k || []).includes(i) && bgmDrum('kick', t, T.vol);
        on('tom') && (D.tom || []).includes(i) && bgmDrum('tom', t, T.vol);
        on('snare') && (D.s || []).includes(i) && bgmDrum('snare', t, T.vol);
        on('snare') && (D.clap || []).includes(i) && bgmDrum('clap', t, T.vol);
        on('hat') && (D.h || []).includes(i) && bgmDrum('hat', t, T.vol);
        on('hat') && (D.hroll || []).includes(i) && [0, 1, 2].forEach(q => bgmDrum('hat', t + q * e / 3, T.vol * (q ? 0.7 : 1)));   // 3연타 하이햇 롤
        on('hat') && (D.ohat || []).includes(i) && bgmDrum('ohat', t, T.vol);
        if (on('snare') && (D.roll || []).includes(i)) for (let q = 0; q < 4; q++) bgmDrum('snare', t + q * e / 4, T.vol * (0.5 + q * 0.12));
        if (D.crash && i === 0 && bar % D.crash === 0 && on('crash')) bgmDrum('crash', t, T.vol);
        if (D.run && i % 2 === 0 && on('kick')) bgmNote(root * 0.5, t, e * 0.9, T.vol * 1.2, 'sawtooth');
      }
      if (!T.form && T.riser && bar % 4 === 3 && i === 0) bgmRiser(t, e * 8, T.vol);
      bgmNext += e; bgmStep++;
    }
  }

  /* Sound.bgm('lobby') / Sound.bgm('battle')(랜덤) / Sound.bgm(null)(정지) */
  function pickTrack(req) {
    const g = GROUPS[req]; if (!g) return req;
    const pool = g.filter(n => n !== lastPick[req]);                 // 직전 곡은 제외하고 랜덤
    return (lastPick[req] = pool[Math.floor(Math.random() * pool.length)]);
  }
  /* 대회 구분: MSI 기간 = 힙/락, 월드 챔피언십 = 웅장. 그 외(정규시즌 등)는 밴픽=MSI풍 / 경기=기존 곡 */
  function tier() {
    try { const p = typeof Game !== 'undefined' && Game.G && Game.G.phase, k = typeof Game !== 'undefined' && Game.match && Game.match.kind; return p === 'worlds' || k === 'worlds' ? 'wld' : p === 'msi' || k === 'msi' ? 'msi' : null; } catch (e) { return null; }
  }
  const draftOn = () => { try { return typeof Game !== 'undefined' && Game.draft && !Game.draft.done; } catch (e) { return false; } };
  function resolve(req) {
    if (req === 'lobby' && draftOn()) req = 'draft';                  // 밴픽 화면이 열려 있으면 로비 요청도 밴픽 곡으로
    if (req === 'draft') return 'draft_' + (tier() || 'msi');
    if (req === 'battle' && tier()) return 'match_' + tier();
    return req;
  }
  function bgm(req) {
    req = req && resolve(req);
    if (req === wantReq) return;                                     // 같은 요청이면 재시작 안 함
    wantReq = req;
    if (!req) {
      wantBgm = bgmPlaying = bgmName = null; clearInterval(bgmTimer);
      if (bgmGain && ac) bgmGain.gain.setTargetAtTime(0, ac.currentTime, 0.15);
      return;
    }
    wantBgm = pickTrack(req); startBgm();
  }
  function startBgm() {
    if (!wantBgm || !ac || ac.state !== 'running') return;           // 첫 클릭 전에는 대기
    if (bgmPlaying === wantBgm) return;
    if (!bgmGain) { bgmGain = ac.createGain(); bgmGain.connect(master); }
    bgmGain.gain.setTargetAtTime(1, ac.currentTime, 0.3);
    bgmPlaying = bgmName = wantBgm; bgmNext = ac.currentTime + 0.1; bgmStep = 0;
    clearInterval(bgmTimer); bgmTimer = setInterval(bgmSchedule, 100);
  }

  return { init, play, fromEvent, result, gacha, unlock, bgm, SOUNDS };
})();


/* ================================================================== */
/* ▼▼ league-home-and-shop */
/* ================================================================== */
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
            <button class="btn big lg-skip" data-act="skipOne" title="다음 한 경기만 실제 밴픽·전투를 시뮬레이션해서 바로 결과를 봅니다">한 경기 스킵</button><button class="btn big lg-skip" data-act="skipHalf" title="지금 구간(전반기·MSI·후반기·플레이오프·월즈)이 끝날 때까지만 자동 진행합니다">반기 건너뛰기</button><button class="btn big lg-skip" data-act="skipSeason">건너뛰기</button>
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
            ${end ? '' : `<button class="btn big lg-skip" data-act="skipOne" title="다음 한 경기만 실제 밴픽·전투를 시뮬레이션해서 바로 결과를 봅니다">한 경기 스킵</button><button class="btn big lg-skip" data-act="skipHalf" title="지금 구간(전반기·MSI·후반기·플레이오프·월즈)이 끝날 때까지만 자동 진행합니다">반기 건너뛰기</button><button class="btn big lg-skip" data-act="skipSeason">건너뛰기</button><button class="lg-auto ${Arena.skipCmd() ? 'on' : ''}" data-act="skipCmdToggle" title="건너뛰기 중 자동 지시 사용 여부">자동지시 ${Arena.skipCmd() ? 'ON' : 'OFF'}</button>`}${tourSwitch(g)}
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


/* ================================================================== */
/* ▼▼ story-worldmap */
/* ================================================================== */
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


/* ================================================================== */
/* ▼▼ ui-core */
/* ================================================================== */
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
      else if (k === 'strPresetAll') { const g = G(); g.strategy = Draft.normalizeStrategy(Draft.presetStrategy(el.dataset.p)); g.slotPreset = el.dataset.p; Game.save(); refresh(); }
      else if (k === 'slotPreset') { const g = G(), P = CONFIG.tactics.slotPresets.find(x => x.id === el.dataset.p), t = g.slotTactics[tacSlot | 0]; if (P && t) { t.job = [P.job, CONFIG.tactics.pre.level]; t.fight = [P.fight, CONFIG.tactics.pre.level]; g.slotRole[tacSlot | 0] = 'custom'; Game.save(); refresh(); } }
      else if (k === 'scout') showScout(el.dataset.id);
      else if (k === 'report') showReport();
      else if (k === 'reportRoom') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: null }); go('data'); }
      else if (k === 'reportScout') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: 'scout' }); go('data'); }
      else if (k === 'reportLast') { closeModal(); Object.assign(dcS, { tab: 'report', rsel: 'last' }); go('data'); }
      else if (k === 'summary') showSummary();
      else if (k === 'lgMode') { LeagueHome.setMode(el.dataset.m); refresh(); }
      else if (k === 'tourEnter') { const g = G(); (g.tourSeen = g.tourSeen || {})[tourKey(g, el.dataset.k)] = 1; Game.save(); refresh(); }
      else if (k === 'tacApplyAll') {      // 추천 전술 묶음(축:옵션,…)을 한 번에 적용
        const g = G(), pairs = String(el.dataset.pairs || '').split(',').filter(Boolean).map(x => x.split(':')); let n = 0;
        pairs.forEach(([ax, to]) => { const c = CONFIG.tactics.team.find(x => x.id === ax); if (c && c.options.some(o => o.id === to)) { g.strategy[ax] = [to, CONFIG.tactics.pre.level]; n++; } });
        if (n) { Draft.normalizeStrategy(g.strategy); Game.save(); closeModal(); refresh(); toast(`추천 전술 ${n}개를 적용했습니다`); }
      }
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
    document.body.classList.toggle('in-match', view === 'match');      // 경기장은 화면 전체를 쓰는 레이아웃
    if (view !== 'match') Arena.unmount();
    if (view !== 'draft') advClose();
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
    const gp = a.power.gap, cls = gp == null || gp === 0 ? '' : gp > 0 ? 'ok' : 'bad';
    const gapTxt = gp == null ? '비교 정보 없음' : gp > 0 ? `우리가 평균 ${gp} 앞섬` : gp < 0 ? `우리가 평균 ${-gp} 뒤짐` : '비슷함';
    const share = gp == null ? 50 : Math.max(8, Math.min(92, Math.round(a.power.me / (a.power.me + a.power.opp) * 100)));
    const st = k => a.strat.find(x => x.key === k), chips = (l, c) => l.length ? l.map(x => `<span class="ob-chip ${c}">${x.icon} ${x.name}</span>`).join('') : '<span class="ob-chip">뚜렷하지 않음</span>';
    const prosHtml = a.pros.length ? a.pros.map(r => `<li><em class="ob-gr" data-g="${r.grade}">${r.grade}</em><div><b>${r.p.nick}</b><span>${r.role} · ${r.style}${r.engage ? ' · ' + r.engage : ''}</span></div></li>`).join('') : '<li class="ob-none">선수 정보가 없습니다.</li>';
    /* 추천 전술: 한 번에 적용 (현재 설정과 같은 항목은 제외) */
    const recs = a.rec.map(r => ({ axis: r.axis, to: r.to, cat: r.cat, from: r.fromName, toName: r.toName, why: '' }));
    const recList = a.rec.length ? `<ul class="dx-reclist">${a.rec.map(r => `<li><div><small>${r.cat}</small><span>${r.fromName}</span><i>→</i><b>${r.toName}</b></div><p>${String(r.why).split('<br>')[0].replace(/^근거 — /, '')}</p></li>`).join('')}</ul><button class="dx-btn pri" data-ui="tacApplyAll" data-pairs="${recs.map(r => r.axis + ':' + r.to).join(',')}">추천 전술 한 번에 적용</button>` : '<p class="dx-none">지금 설정을 그대로 유지해도 좋습니다.</p>';
    const AN = CONFIG.scout.analyst, anLine = AN.lines[Math.floor(Math.random() * AN.lines.length)];
    const mu = a.matchup, nm = ids => ids.map(i => FD(i).name).join('·');
    const muHtml = mu.notes.length || mu.swaps.length ? Report.fold('조합·스킬 상성', `우리 ${nm(mu.mine)} 대 상대 ${nm(mu.theirs)}`, `<ul class="dx-ul">${mu.notes.slice().sort((x, y) => (x.t === 'bad' ? 0 : 1) - (y.t === 'bad' ? 0 : 1)).slice(0, 5).map(n => `<li class="${n.t === 'bad' ? 'bad' : 'ok'}">${n.text}</li>`).join('')}</ul>${mu.swaps.map(s => `<p class="dx-hint">픽 제안 — ${FD(s.out).name} 대신 <b>${FD(s.in).name}</b>: ${s.why.join(' · ')}</p>`).join('')}`) : '';
    const banHtml = a.banWhy.length ? a.banWhy.map(x => `<div class="dx-ban">${mini(FD(x.id))}<p>${x.why.slice(0, 2).join(' · ')}</p></div>`).join('') : `<div class="dx-ban">${a.bans.map(i => mini(FD(i))).join('')}<p>${a.sample >= 3 ? `최근 ${a.sample}경기에서 자주 고른 파이터 기준` : '주력 파이터 기준입니다. 경기 기록이 쌓이면 더 정확해집니다.'}</p></div>`;
    const inner = `<div class="dx-scout"><header class="dx-sh">${teamLogo(a.name, 56)}<div><h3>${a.name}</h3><div class="dx-tags"><span>${a.tag}</span>${a.lv ? `<span>난이도 ${a.lv.name}</span>` : ''}${a.rank ? `<span>리그 ${a.rank}위</span>` : ''}</div></div></header>
      <div class="dx-tiles"><div class="dx-tile ${cls}"><small>전력 차이</small><b>${gp == null ? '-' : (gp > 0 ? '+' : '') + gp}</b><span>${gapTxt}</span></div>
        <div class="dx-tile"><small>예상 성향</small><b>${st('stance') ? st('stance').name : '-'}</b><span>${st('route') ? st('route').name : '-'} · 재정비 ${st('regroup') ? st('regroup').name : '-'}</span></div>
        <div class="dx-tile"><small>추천 전술</small><b>${a.rec.length ? a.rec.length + '개 변경' : '유지'}</b><span>${a.rec.length ? a.rec.map(r => r.cat).join(' · ') : '현재 설정 그대로'}</span></div></div>
      <i class="dx-vs"><u style="width:${share}%"></u></i><div class="dx-vsl"><span>우리</span><span>상대</span></div>
      <section class="dx-sec"><h3>추천 전술</h3>${recList}</section>
      ${a.notes.length ? `<section class="dx-sec"><h3>분석 메모</h3><ul class="dx-ul">${a.notes.slice(0, 4).map(n => `<li>${n}</li>`).join('')}</ul></section>` : ''}
      ${Report.fold('밴 추천', '', banHtml, true)}${muHtml}
      ${Report.fold('예상 운영 방식', '', `<ul class="ob-strat">${a.strat.map(x => `<li title="${x.desc}"><small>${x.cat}</small><b>${x.name}</b></li>`).join('')}</ul>`)}
      ${Report.fold('선수단', '', `<ul class="ob-pros">${prosHtml}</ul><div class="ob-skill"><span>강점</span>${chips(a.skill.strong, 'good')}</div><div class="ob-skill"><span>약점</span>${chips(a.skill.weak, 'bad')}</div>`)}
      ${inModal ? '<div class="modal-actions"><button class="dx-btn" data-ui="reportScout">리포트 룸에서 보기</button><button class="dx-btn" data-act="closeModal">닫기</button></div>' : ''}</div>`;
    return inModal ? Report.who('scout', Math.floor(Math.random() * 1000), AN.name || '분석 담당관', anLine, inner, 'sm') : inner;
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
    if (g.phase === 'olympics' || g.phase === 'olyPre') return Olympics.html(g);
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
      ${Olympics.medalHall(g)}
      <div class="glass panel"><h3>리그별 전시장</h3><div class="shelves">${shelf}</div></div>
      <div class="glass panel"><h3>최근 획득</h3>${recent ? `<ul class="tr-list">${recent}</ul>` : '<p class="empty">아직 획득한 트로피가 없습니다.</p>'}</div></section>`;
  };

  /* ---------- 전술 (팀 전략 + 1·2·3픽 슬롯) — 슬라이드·2개씩 컴팩트 ---------- */
  let tacTab = 'team', tacPage = 0;   // tacTab: 'team' | 'slot'
  const TAC_PER_PAGE = 2;

  const tacRow = (cat, id, lv, a) => {
    const opts = cat.options.filter(o => !o.internal), opt = opts.find(o => o.id === id) || opts[0];
    return `<article class="tac-card">
      <div class="tac-card-top"><h4>${cat.name}<span class="cur">${opt.name}</span></h4></div>
      <div class="tac-opts">${opts.map(o => `<button class="tac-opt ${o.id === opt.id ? 'on' : ''}" data-act="${a.opt}" ${a.attr} data-cat="${cat.id}" data-id="${o.id}" title="${o.desc || ''}">${o.name}</button>`).join('')}</div>
      <p class="tac-desc" title="${opt.desc || ''}">${opt.desc || ''}</p>
    </article>`;
  };

  function tacPageCount(list) { return Math.max(1, Math.ceil(list.length / TAC_PER_PAGE)); }
  function tacSlice(list, page) {
    const max = tacPageCount(list);
    const p = Math.max(0, Math.min(max - 1, page | 0));
    return { page: p, max, items: list.slice(p * TAC_PER_PAGE, p * TAC_PER_PAGE + TAC_PER_PAGE) };
  }

  /* 개인 전술용 선수 정보 — 어떤 선수인지 보고 임무·교전 태도를 정하도록 */
  const tacTier = v => (v >= 90 ? 's' : v >= 75 ? 'a' : v >= 60 ? 'b' : 'c');
  function tacProInfo(p, slot) {
    if (!p) return `<details class="tac-more tac-pinfo" open><summary>선수 정보</summary><p class="tac-pinfo-none">${slot + 1}번 자리에 배치된 선수가 없습니다. 구단에서 라인업을 먼저 채워 주세요.</p></details>`;
    const g = G(), defs = (CONFIG.pro && CONFIG.pro.skills) || [];
    let sk = {}, en = null, eff = p;
    try { sk = Pros.skills(p) || {}; } catch (e) { sk = {}; }
    try { en = Pros.engage(p); } catch (e) { en = null; }
    try { if (typeof Facility !== 'undefined' && g.club && g.club.roster.includes(p.id)) eff = { ...p, ...Facility.eff(g, p) }; } catch (e) { eff = p; }
    const R = CONFIG.roles[p.role] || {}, GR = p.god ? { name: 'SSS급', color: '#fb7185' } : (CONFIG.pro.grades[p.grade] || {}), gl = p.god ? 'SSS' : p.grade;
    const style = (() => { try { return Pros.styleName(p.style); } catch (e) { return ''; } })();
    const sorted = defs.slice().sort((a, b) => (sk[b.id] || 0) - (sk[a.id] || 0));
    const best = sorted.slice(0, 2).map(d => d.name).join(' · '), worst = sorted.length ? sorted[sorted.length - 1].name : '';
    const favs = (p.favs || []).map(id => FD(id)).filter(Boolean).map(f => `<span class="pmini" style="--ec:${f.color}" title="${f.name}"><img class="px" src="${Sprites.url(f)}" alt=""></span>`).join('');
    const rows = defs.map(d => { const v = sk[d.id] || 0; return `<div class="sk-row" title="${d.desc}"><span>${d.icon} ${d.name}</span><b class="t-${tacTier(v)}">${v}</b><i class="pbar t-${tacTier(v)}"><u style="width:${Math.max(3, Math.min(100, v))}%"></u></i></div>`; }).join('');
    const form = eff.form != null ? eff.form : null, mental = eff.mental != null ? eff.mental : null;
    return `<details class="tac-more tac-pinfo" open><summary>선수 정보</summary>
      <div class="tac-pinfo-head" style="--gc:${GR.color || '#94a3b8'}">
        <div class="tac-pinfo-gr"><b>${gl}</b></div>
        <div class="tac-pinfo-name"><b>${p.nick}</b><small>${slot + 1}픽 · ${p.age}세 · ${R.icon || ''} ${R.name || ''}</small></div>
        <div class="tac-pinfo-ovr"><span>능력 <b>${p.ovr}</b></span><span>잠재 <b>${p.pot != null ? p.pot : p.ovr}</b></span>${form != null ? `<span>폼 <b class="${form < 40 ? 'bad' : ''}">${form}</b></span>` : ''}${mental != null ? `<span>멘탈 <b class="${mental < 45 ? 'bad' : ''}">${mental}</b></span>` : ''}</div>
      </div>
      <div class="tac-pinfo-tags">
        ${style ? `<span title="선호 플레이">🎮 플레이 성향 <b>${style}</b></span>` : ''}
        ${en ? `<span title="${en.desc || ''}">⚔️ 교전 스타일 <b>${en.name}</b></span>` : ''}
        ${best ? `<span class="good">▲ 강점 <b>${best}</b></span>` : ''}${worst ? `<span class="bad">▼ 약점 <b>${worst}</b></span>` : ''}
        ${favs ? `<span title="선호 캐릭터">선호 캐릭터 <i class="pro-favs">${favs}</i></span>` : ''}
      </div>
      <div class="sk-grid tac-pinfo-sk">${rows}</div>
    </details>`;
  }

  views.tactics = () => {
    const g = G(), T = CONFIG.tactics;
    if (!g.slotTactics || g.slotTactics.length !== 3) g.slotTactics = Draft.neutralSlots();
    const S = g.strategy;
    const slot = Math.max(0, Math.min(2, tacSlot | 0));
    const tac = g.slotTactics[slot];
    const presets = Object.entries(Draft.strategyPresets).map(([id, p]) =>
      `<button class="btn small ghost" data-ui="strPresetAll" data-p="${id}" title="${p.desc}">${p.name}</button>`).join('');

    const teamCats = T.team.filter(c => c.ui), teamGroups = [...new Set(teamCats.map(c => c.group))];
    const slotCats = T.categories, slotPre = T.slotPresets.map(p => `<button class="btn small ghost" data-ui="slotPreset" data-p="${p.id}" title="${(T.categories[0].options.find(o => o.id === p.job) || {}).name} · ${(T.categories[1].options.find(o => o.id === p.fight) || {}).name}">${p.name}</button>`).join('');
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

    const lineup = g.club && typeof Club !== 'undefined' ? Club.lineup(g) : [];
    const slotBtns = Array.from({ length: Math.max(3, lineup.length) }, (_, i) => i).map(i =>
      `<button class="tac-slot-btn ${i === slot ? 'on' : ''}" data-act="tacSlot" data-slot="${i}"><span class="n">${i + 1}</span>${lineup[i] ? lineup[i].nick : (i + 1) + '번'}</button>`).join('');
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
          </div>
          <div class="right tac-presets">${slotPre}<button class="btn small ghost" data-act="tacReset" data-slot="${slot}">초기화</button></div>
        </div>
        <div class="tac-body">${tacProInfo(lineup[slot], slot)}<details class="tac-more" open><summary>세부 조정</summary><div class="tac-grid">${rows || '<p class="tac-empty">항목 없음</p>'}</div></details></div>
      </section>`;
    }

    return `<section class="tac-view">
      <div class="glass panel tac-hero"><div class="tac-hero-inner">
        <div><h2>${CONFIG.nav.tactics}</h2>
          <p>기조가 팀의 큰 그림을 정하고, 진입로·재정비·집중으로 세부를 조정합니다. 선수는 임무와 교전 태도만 정하면 되고, 나머지 판단은 선수와 AI가 맡습니다. 경기 중 지시가 있으면 지시가 우선합니다.</p></div>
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
    const detail = oppHtml || thHtml || cbHtml ? `<div class="dr-adv-cols">${thHtml}${cbHtml}${oppHtml}</div>` : '';
    let v = null;
    try { v = Draft.advise(g, d, M.pIdx, League.team(g, M.teams[M.pIdx].id), League.team(g, M.teams[1 - M.pIdx].id)); } catch (e) { v = null; }
    const phaseTxt = { ban: '밴 차례', pick: '픽 차례', wait: '상대 차례 · 미리보기', done: '밴픽 완료' }, canPick = v && (v.phase === 'ban' || v.phase === 'pick');
    const roleOf = id => { const f = FD(id), R = f && CONFIG.roles[f.role]; return R ? `${R.icon} ${R.name}` : ''; };
    const barsHtml = p => p.map(x => `<li><span>${x.label}</span><i style="--v:${x.v}"></i></li>`).join('');
    const card = t => `<article class="adv2-card r${t.rank}" data-act="draftSel" data-id="${t.id}" title="눌러서 선택">
        <span class="adv2-rank">${t.rank}</span><span class="adv2-tag">${t.tag}</span>
        <div class="adv2-top"><div class="adv2-face">${sp(t.id)}</div><div class="adv2-name"><h4>${nm(t.id)}</h4><small>${roleOf(t.id)}</small></div><div class="adv2-ring" style="--p:${t.pct}"><b>${t.pct}</b><small>추천도</small></div></div>
        <ul class="adv2-bars">${barsHtml(t.parts)}</ul>
        <ul class="adv2-why">${t.why.map(w => `<li class="${w.startsWith('⚠') ? 'warn' : ''}">${w.replace(/^⚠\s*/, '')}</li>`).join('')}</ul>
        ${canPick ? `<button class="btn adv2-pick ${t.rank === 1 ? 'primary' : ''}" data-act="draftSel" data-id="${t.id}">${v.phase === 'ban' ? '이 파이터 밴' : '이 파이터 픽'}</button>` : ''}
      </article>`;
    const watchChip = (id, cls) => `<span class="adv2-wc ${cls}" data-act="draftSel" data-id="${id}">${sp(id)}${nm(id)}</span>`;
    const foot = v ? `${v.watch.mine.length ? `<div class="adv2-fg mine"><h5>아직 열려 있는 우리 주력</h5>${v.watch.mine.map(i => watchChip(i, 'mine')).join('')}</div>` : ''}${v.watch.theirs.length ? `<div class="adv2-fg theirs"><h5>상대가 노릴 주력</h5>${v.watch.theirs.map(i => watchChip(i, 'theirs')).join('')}</div>` : ''}${v.plan.length ? `<div class="adv2-fg plan"><h5>우리 조합 진단</h5>${v.plan.map(n => `<span class="adv2-pl ${n.t}">${n.t === 'bad' ? '⚠' : '✔'} ${n.text}</span>`).join('')}</div>` : ''}` : '';
    const prev = box.querySelector('.adv3-main'), keepTop = prev ? prev.scrollTop : 0, keepOpen = !!box.querySelector('.adv2-more[open]');
    const photo = DR_ADV.face || Report.photoSrc('draft', 0);
    box.innerHTML = `<div class="adv3">
      <aside class="adv3-side"><img class="adv3-photo" src="${photo}" alt="" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><span class="adv3-ph" hidden>🧠</span>
        <div class="adv3-id"><small>ANALYST</small><b>${DR_ADV.name}</b></div></aside>
      <div class="adv3-main">
        <header class="adv3-head"><span class="adv2-badge ${v ? v.phase : 'wait'}">${phaseTxt[v ? v.phase : 'wait']}</span><p class="adv3-say">${v ? v.headline : a.say}</p>
          ${v && v.tags && v.tags.length ? `<div class="adv2-tags"><small>상대 조합</small>${v.tags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}</header>
        ${v && v.top.length ? `<div class="adv2-cards">${v.top.map(card).join('')}</div>` : ''}
        ${foot ? `<div class="adv2-foot">${foot}</div>` : ''}
        ${detail ? `<details class="adv2-more"${keepOpen ? ' open' : ''}><summary>상세 분석 보기 <small>상대 픽 상성 · 내 주력 위협 · 현재 조합</small></summary>${detail}</details>` : ''}
      </div></div>`;
    const cur = box.querySelector('.adv3-main'); if (cur) cur.scrollTop = keepTop;
  }

  /* ---------- 밴픽 분석관 창: 버튼을 누르면 뜨고, 추천을 고르거나 닫기(✕ · 바깥 · ESC)를 누르면 닫힘 ---------- */
  function advOpen() {
    if (view !== 'draft' || !Game.draft || $('#advWin')) return;
    const w = document.createElement('div'); w.className = 'adv-win'; w.id = 'advWin';
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', DR_ADV.name);
    w.innerHTML = '<div class="adv-win-bg" data-adv="close"></div><div class="adv-win-box"><button class="adv-win-x" data-adv="close" aria-label="닫기">✕</button><div class="adv-win-body" id="drAdvBody"></div></div>';
    document.body.appendChild(w); advRender();
    const x = w.querySelector('.adv-win-x'); if (x) x.focus({ preventScroll: true });
  }
  function advClose() { const w = $('#advWin'); if (w) w.remove(); }
  /* 경기장: 조작 바(터치·키보드용 버튼) · 로그 서랍 열고 닫기 — 마우스는 화면 아래쪽에 가져가면 CSS 로 바가 나타남 */
  document.addEventListener('click', e => {
    const w = $('#arenaWrap'); if (!w) return;
    const t = e.target.closest('[data-stage]');
    if (t) { w.classList.toggle(t.dataset.stage === 'log' ? 'log-open' : 'dock-open'); return; }
    if (!e.target.closest('.dock')) w.classList.remove('dock-open');
    if (!e.target.closest('.log-col')) w.classList.remove('log-open');
  });
  document.addEventListener('click', e => { const el = e.target.closest('[data-adv]'); if (!el) return; if (el.dataset.adv === 'open') advOpen(); else advClose(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#advWin')) { e.stopPropagation(); advClose(); } }, true);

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
      ${Array.from({ length: d.banN || 1 }, (_, k) => `<div class="dr-slot ban" id="slot-b${t}-${k}"><span class="dr-lab">BAN</span></div>`).join('')}${Array.from({ length: d.size || 3 }, (_, i) => `<div class="dr-slot" id="slot-p${t}-${i}" data-team="${t}" data-slot="${i}">${proBlock(t, i)}</div>`).join('')}</div>`;
    const tiles = CONFIG.fighterOrder.map(id => { const f = FD(id); return `<button class="dr-tile" data-act="draftSel" data-id="${id}" data-fid="${id}" data-role="${f.role}" style="--ec:${f.color}"><img class="px" src="${Sprites.url(f)}" alt=""><b>${f.name}</b><small>${f.icon}</small><i class="dr-x"></i></button>`; }).join('');
    return `<section class="draft-view ${(d.size || 3) > 3 ? 'big' : ''}"><div class="glass panel dr-head"><div><h2>밴픽</h2><p>${M.label} · 벤 ${d.banN || 1} · 픽 ${d.size || 3} · 번갈아 선택 (벤된 파이터는 양 팀 모두 사용 불가)${Game.draft && Game.draft.fearless && Game.draft.fearless.length ? ' · 피어리스: 앞 세트에서 나온 파이터 사용 불가' : ''}</p><p class="dr-swap-hint" id="drSwapHint" hidden>밴픽 완료 — 내 픽 슬롯을 두 번 클릭하면 순서를 바꿀 수 있습니다</p></div><div class="dr-head-r"><div class="dr-turn" id="drTurn"></div><button class="adv-open" id="advOpenBtn" data-adv="open"><span class="adv-open-ico">🧠<i class="adv-open-dot"></i></span><span class="adv-open-txt"><b>${DR_ADV.name}</b><small>추천 · 상성 분석 보기</small></span></button></div></div>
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
    advClose();      // 분석관 추천을 눌러 선택하면 창이 닫히고 확정 창이 뜸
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
      Array.from({ length: d.banN || 1 }, (_, k) => k).forEach(k => fill($(`#slot-b${t}-${k}`), d.bans[t][k], null));
      Array.from({ length: d.size || 3 }, (_, i) => i).forEach(i => fill($(`#slot-p${t}-${i}`), d.picks[t][i], i));
      $$(`.dr-team.t${t} .dr-slot`).forEach(e => e.classList.remove('now'));
      if (cur && cur.team === t && !d.done) { const idx = cur.type === 'ban' ? $(`#slot-b${t}-${d.bans[t].length}`) : $(`#slot-p${t}-${d.picks[t].length}`); if (idx) idx.classList.add('now'); }
    });
    const turn = $('#drTurn'), mine = Game.isPlayerTurn();
    if (turn) turn.innerHTML = d.done ? '<b>밴픽 완료</b> — 픽 순서 스왑 후 이동' : `<span style="color:${CONFIG.ui.teamColors[cur.team]}">${M.teams[cur.team].name}</span>의 <b>${cur.type === 'ban' ? '밴' : '픽'}</b> ${mine ? '— 선택하세요' : '— 선택 중...'}`;
    const hint = $('#drSwapHint'); if (hint) hint.hidden = !d.done;
    const ab = $('#advOpenBtn'); if (ab) { ab.hidden = !!d.done; ab.classList.toggle('now', mine && !d.done); }
    if (d.done) advClose();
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
    const DBG = CONFIG.battle.map.mode === 'point' && !!(CONFIG.point.debug && CONFIG.point.debug.on);      // 점령전 디버그 로그 모드 (config.js 의 CONFIG.point.debug.on)
    const cats = DBG ? [['dbgT', '팀 상황'], ['dbgD', '선택 변경'], ['dbgS', '교착 중'], ['dbgE', '끼임·기타'], ['sys', '지점 이벤트']] : [['atk', '공격'], ['skill', '스킬'], ['crit', '치명타'], ['heal', '치유'], ['buff', '상태'], ['ko', '쓰러짐'], ['miss', '빗나감']];
    const tc = CONFIG.ui.teamColors, sp = CONFIG.battle.speeds;
    return `<section class="match-grid"><div class="arena-col">
      <div class="arena-wrap glass" id="arenaWrap"><canvas id="arena"></canvas>
        <div class="scoreboard"><div class="sb-row"><span style="color:${tc[0]}">${M.teams[0].name}</span><em>vs</em><span style="color:${tc[1]}">${M.teams[1].name}</span></div><small class="sb-core" id="coreHud"></small><b id="clock" hidden>0.0s</b></div>
        <div class="arena-overlay" id="arenaOverlay">
        <h2>${M.teams[0].name} <span>vs</span> ${M.teams[1].name}</h2><p>${M.label}${M.rule ? ` · 특수 규칙 ${M.rule.name} (${M.rule.desc})` : ''}</p>
        <p class="rule">${CONFIG.battle.map.mode === 'point' ? '중앙 지점을 점령해 통제율 100%를 먼저 채우면 승리합니다. 시간 제한은 없고, 지점 위에 양 팀이 함께 있으면 교착입니다.' : `${Math.round(CONFIG.battle.maxTicks * CONFIG.battle.tickMs / 60000)}분 안에 몬스터를 잡아 얻은 코어를 상대 제출 지점(위·중앙·아래)에 내면 점수가 됩니다(중앙은 ${CONFIG.battle.map.core.goal.deepMul}배, 위·아래 ${CONFIG.battle.map.core.goal.gate}곳이 파괴되기 전엔 봉인). 킬은 점수가 없고 죽으면 코어를 떨어뜨리며, 보스를 잡으면 코어와 강화를 얻고, 동점이면 서든데스입니다.`}</p>
        <button class="btn primary big" data-act="startBattle">경기 시작</button></div>
        <button class="log-btn" data-stage="log" aria-label="전투 로그">📜 로그</button>
        <aside class="log-col glass"><div class="log-head"><h3>${DBG ? '점령전 디버그 로그' : '전투 로그'}</h3><div class="chips">${cats.map(([k, n]) => `<button class="chip on" data-act="logFilter" data-cat="${k}">${n}</button>`).join('')}${DBG ? '<button class="chip" data-act="logCopy">복사</button>' : ''}</div></div><div class="log" id="log"${DBG ? ' data-dbg="1"' : ''}></div></aside>
        <div class="dock-hot"></div>
        <button class="dock-hint" data-stage="dock" aria-label="조작 열기"><i></i>조작</button>
        <div class="dock" id="dock">
          <div class="controls"><button class="btn" data-act="pause" id="btnPause" disabled>⏸ 일시정지</button>
            <div class="seg">${sp.map((s, i) => `<button class="btn speed ${i === 0 ? 'on' : ''}" data-act="speed" data-s="${s}">${s}x</button>`).join('')}</div>
            <button class="btn ${Game.autoUlt ? 'on' : ''}" data-act="autoUlt" id="btnAuto">⚡ 궁극기 자동 ${Game.autoUlt ? 'ON' : 'OFF'}</button>
            <span class="ctl-sp"></span>
            <button class="btn ghost" data-act="skipBattle" id="btnSkip" disabled>⏭ 결과까지</button><button class="btn ghost ${Arena.skipCmd() ? 'on' : ''}" data-act="skipCmdToggle">자동지시 ${Arena.skipCmd() ? 'ON' : 'OFF'}</button></div>
          <div class="cmd off" id="cmdPanel"><div class="cmd-head"><b>지휘</b><span class="cmd-cp" id="cmdCp"></span><small id="cmdNow">자동 (설정한 전술)</small><button class="btn ghost cmd-off" data-cmd="auto:" id="cmdAuto">자동 지휘: 꺼짐</button><button class="btn ghost cmd-off" data-cmd="off:">지시 해제</button></div><div id="cmdBody"></div></div>
        </div>
      </div></div></section>`;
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
    dbgCss();
    logOff.forEach(c => $('#log').classList.add('hide-' + c));
  };
  function updateHud(b) {
    liveBattle = b; syncCmd(b);
    const c = $('#clock'); if (c) c.textContent = b.clockText ? b.clockText() : (b.t * CONFIG.battle.tickMs / 1000).toFixed(1) + 's';
    const tc = CONFIG.ui.teamColors, ch = $('#coreHud');
    if (ch && b.pt) { ch.innerHTML = ''; return; }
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
    while (box.children.length > (box.dataset.dbg ? 4000 : 500)) box.removeChild(box.firstChild);
    if (near) box.scrollTop = box.scrollHeight;
  }
  /* 점령전 디버그 로그 전용: 필터 칩 · 줄 모양 스타일을 한 번만 주입 */
  function dbgCss() {
    if (document.getElementById('dbgLogCss')) return;
    const s = document.createElement('style'); s.id = 'dbgLogCss';
    s.textContent = ['dbgT', 'dbgD', 'dbgS', 'dbgE'].map(c => `#log.hide-${c} .cat-${c}{display:none}`).join('')
      + '#log[data-dbg] .log-line{font-size:11.5px;line-height:1.5;white-space:normal;word-break:break-word;padding:3px 2px;border-bottom:1px solid rgba(255,255,255,.06)}'
      + '#log[data-dbg] .cat-dbgT{background:rgba(125,211,252,.07)}#log[data-dbg] .cat-dbgS{background:rgba(251,191,36,.08)}#log[data-dbg] small{opacity:.85}';
    document.head.appendChild(s);
  }
  /* 로그 칸의 내용을 텍스트로 복사 (디버그 로그를 붙여넣어 분석할 때 사용) */
  function copyLog() {
    const box = $('#log'); if (!box) return;
    const text = Array.from(box.querySelectorAll('.log-line')).map(d => d.textContent).join('\n');
    const done = () => toast(`로그 ${box.children.length}줄을 복사했습니다`);
    const fallback = () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했습니다', 'warn'); } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function toggleLogFilter(cat, el) {
    const off = !logOff.has(cat); off ? logOff.add(cat) : logOff.delete(cat);
    $('#log').classList.toggle('hide-' + cat, off); el.classList.toggle('on', !off);
  }
  function battleStarted() {
    $('#arenaOverlay').classList.add('hide'); $('#btnPause').disabled = false; $('#btnSkip').disabled = false; const cp = $('#cmdPanel'); if (cp) cp.classList.remove('off');
    const w = $('#arenaWrap'); if (w) { w.classList.add('dock-open'); setTimeout(() => w.classList.remove('dock-open'), 2600); }      // 시작할 때 조작 바를 잠깐 보여 줌
  }
  function setPauseLabel(p) { const b = $('#btnPause'); if (b) b.textContent = p ? '▶ 재개' : '⏸ 일시정지'; }
  function setAutoLabel(on) { const b = $('#btnAuto'); if (b) { b.textContent = '⚡ 궁극기 자동 ' + (on ? 'ON' : 'OFF'); b.classList.toggle('on', !!on); } }
  function setSpeedUI(el) { $$('.speed').forEach(b => b.classList.toggle('on', b === el)); }

  /* ---------- 결과 / 요약 ---------- */
  let lastRes = null;
  function showResult(info) {
    lastRes = info;
    const { won, draw, res, M } = info, tc = CONFIG.ui.teamColors, me = M.pIdx, g = G();
    const best = Battle.pickMvp(res.units), maxDmg = Math.max(1, ...res.units.map(u => u.dmg));
    const pct = i => Math.round(res.hp[i] * 100) + '%', dl = i => res.units.filter(u => u.team === i).reduce((q, u) => q + (u.caps || 0), 0);
    const sc = [Math.floor(res.score[0]), Math.floor(res.score[1])], bk = res.bossKills || [0, 0];
    const cls = won ? 'win' : draw ? 'draw' : 'lose';
    const unit = u => `<li class="rs-unit ${u === best ? 'mvp' : ''} ${u.alive ? '' : 'down'}"><i class="rs-ic">${u.ch.icon}</i>
      <div class="rs-un"><b>${u.ch.name}${u === best ? '<em class="rs-mvp">MVP</em>' : ''}<span class="rs-state">${u.alive ? '생존' : '재출격 대기'}</span></b><i class="rs-dbar"><s style="width:${Math.round(u.dmg / maxDmg * 100)}%"></s></i></div>
      <dl class="rs-st"><div><dt>피해</dt><dd>${u.dmg}</dd></div><div><dt>치유</dt><dd>${u.healed}</dd></div><div><dt>처치</dt><dd>${u.kills}</dd></div><div><dt>점령</dt><dd>${u.caps || 0}회<small>${u.onT || 0}초</small></dd></div></dl></li>`;
    const team = i => `<section class="rs-team ${me === i ? 'me' : ''}" style="--tc:${tc[i]}"><h3><span>${M.teams[i].name}${me === i ? '<em>내 팀</em>' : ''}</span><small>체력 ${pct(i)} · 점령 ${dl(i)}회</small></h3><ul>${res.units.filter(u => u.team === i).map(unit).join('')}</ul></section>`;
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
        <div class="rs-chips"><span>⏱ <b>${(res.ticks * CONFIG.battle.tickMs / 1000).toFixed(1)}초</b></span><span>${res.mode === 'point' ? (res.overtime ? '연장전 결정' : '통제율 100%') : (res.sudden ? '서든데스 결정' : '시간 종료 판정')}</span><span>점령 <b>${dl(0)} : ${dl(1)}</b></span>${res.pt ? `<span>점령 유지 <b>${res.pt.hold[0]}초 : ${res.pt.hold[1]}초</b></span>` : `<span>보스 처치 <b>${bk[0]} : ${bk[1]}</b></span>`}</div></header>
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
    modal(`<div class="res-head win"><h2>${s.year ? s.year + '년 ' : ''}시즌 ${s.season} 종료</h2><p>${G().teamName} ${s.olyText || '최종 순위 ' + s.rank + '위'}</p></div>
      <ul class="notes">${s.lines.map(l => `<li>${l}</li>`).join('')}</ul>
      ${s.growth && s.growth.length ? `<h3>📈 선수 성장 결과</h3><table class="tbl small"><thead><tr><th>선수</th><th>나이</th><th>능력</th><th>변화</th><th>잠재</th><th>등급</th></tr></thead><tbody>${s.growth.map(x => `<tr><td>${x.nick}</td><td>${x.age}</td><td>${x.from} → ${x.to}</td><td>${x.d > 0 ? '▲ +' + x.d : x.d < 0 ? '▼ ' + x.d : '-'}</td><td>${x.pot}</td><td>${x.promoted ? x.oldGrade + ' → ' + x.grade + ' 승급' : x.grade}${x.note ? ' · ' + x.note : ''}</td></tr>`).join('')}</tbody></table>` : ''}
      <p><button class="btn small" data-ui="report">📊 시즌 리포트</button></p>
      ${scoutHTML(s)}`, 'result scout-modal', true);
  }
  function showReport() { modal(Report.html(G()), 'result scout-modal', true); }

  return { teamLogo, scoutHTML: () => { const o = Game.opponent(); return o ? scoutBody(o.id, false) : '<p class="empty">예정된 경기가 없습니다.</p>'; }, addView: (n, f) => { views[n] = f; }, onStatus: f => statusHooks.push(f), init, go, refresh, status, toast, modal, closeModal, showFighter, setCodexForm, showResult, reShowResult: () => { if (lastRes) showResult(lastRes); }, showSummary, showReport, showTeam, draftSelect, draftSelected, draftUpdate, setDraftFilter,
    toggleLegend: () => { legendOpen = !legendOpen; refresh(); }, battleStarted, setPauseLabel, setSpeedUI, setAutoLabel, toggleLogFilter, copyLog,
    setTacSlot: s => { tacSlot = +s; refresh(); }, setLeagueTab: t => { leagueTab = t; refresh(); }, setSelLeague: id => openLeague(id), dc: p => { Object.assign(dcS, p); refresh(); }, selLeague: () => selLg, setRoleFilter: r => { roleFilter = r; refresh(); }, get view() { return view; } };
})();


/* ================================================================== */
/* ▼▼ mascot */
/* ================================================================== */
/* mascot.js — 화면 왼쪽 아래에 떠 있는 매니저 마스코트 (화면 전환과 상관없이 유지) */

const Mascot = (() => {
  const C = () => CONFIG.mascot, G = () => Game.G;
  const { pick } = Util;
  /* 터치 반응 영역(얼굴·가슴) 위에서 쓰는 하트 커서 */
  const HEART = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M16 28S3 19.5 3 11.2C3 7 6.2 4.5 9.6 4.5c2.5 0 4.7 1.4 6.4 3.9 1.7-2.5 3.9-3.9 6.4-3.9C25.8 4.5 29 7 29 11.2 29 19.5 16 28 16 28z' fill='#ff4d8d' stroke='white' stroke-width='2' stroke-linejoin='round'/></svg>")}") 16 15`;
  const KEY = 'cl_mascot_min', POS = 'cl_mascot_pos', SIZE = 'cl_mascot_w';
  let el, pose, img, gifEl, bubble, pip, hideTimer = 0, chatTimer = 0, animTimer = 0, blushTimer = 0, gifTimer = 0, curGif = '';
  let curNo = null, lastLog = -1, lastPhase = '', recent = [];
  let faceN = 0, faceT = 0, chestN = 0, chestT = 0, drag = null, moved = false, pending = null;
  let rsz = null, defW = 264, rsLast = 0;
  let curG = null, seen = {}, lastRank = 0, lastStreak = 0, queue = [], busyUntil = 0, vSince = 0, wasHidden = true;
  const PRI = { champ: 10, runnerUp: 8, out: 8, qualify: 7, miss: 5, rankTop: 4, playoffLine: 4, streak: 4, streakBreak: 3, end: 2, win: 1, lose: 1, tie: 1 };

  const slot = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h < 14 && h >= 11 ? 'noon' : h >= 14 && h < 18 ? 'afternoon' : h >= 18 && h < 23 ? 'evening' : 'night'; };

  function ctx(g) {
    const lg = g.league, log = lg.playerLog || [], last = log[log.length - 1], t = [];
    const rank = League.rankOf(g, 'player'), n = lg.teams.length, rounds = lg.schedule.length, mid = CONFIG.league.midRound;
    let opp = '';
    try { const o = Game.opponent(); if (o) opp = o.name; } catch (e) { /* 상대 정보 없음 */ }
    if (g.streak >= 6) t.push('blaze'); else if (g.streak >= 3) t.push('hot');
    if (!g.streak && last && !last.won && !last.draw) t.push('slump');
    if (g.phase === 'season') {
      if (rank <= 2) t.push('top'); else if (rank <= CONFIG.league.playoffTeams) t.push('upper'); else if (rank > n - 3) t.push('low');
      if (lg.round <= 2) t.push('early'); if (lg.round === mid) t.push('mid'); if (lg.round >= rounds - 3) t.push('late');
    } else if (g.phase === 'msi' || g.phase === 'playoff' || g.phase === 'worlds') t.push(g.phase);
    else if (g.phase === 'seasonEnd') t.push('end');
    const funds = g.club ? g.club.funds : 0;
    if (funds < C().poorFunds) t.push('poor'); else if (funds > C().richFunds) t.push('rich');
    if (g.club && !Club.ready(g)) t.push('noLineup', 'noLineup');
    if ((g.trophies || []).length) t.push('cup');
    if (g.season === 1 && g.phase === 'season' && lg.round <= 3) t.push('first');
    return { tags: t, v: { team: g.teamName, rank, streak: g.streak, funds: funds.toLocaleString(), opp, round: lg.round + 1, season: g.season, mgr: Facility.mgrLook(g).name } };
  }

  const fresh = a => { const f = a.filter(s => !recent.includes(s)), s = pick(f.length ? f : a); recent.push(s); if (recent.length > 16) recent.shift(); return s; };
  /* 매니저별 전용 대사: own = 전용 풀(없으면 null), pp = 확률적으로 전용 풀을 고르고 아니면 공통 풀 */
  const own = k => { const A = C().personaAlias || {}, p = (C().persona || {})[A[curNo] || curNo], a = p && p[k]; return a && a.length ? a : null; };
  const pp = (k, base) => { const m = own(k); return m && Math.random() < (C().personaRate == null ? .7 : C().personaRate) ? m : base; };
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] == null || v[k] === '' ? '' : v[k]));

  function say(text, ms) {
    bubble.firstChild.textContent = text; bubble.hidden = false;
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    clearTimeout(hideTimer); hideTimer = setTimeout(() => { bubble.hidden = true; }, ms || 3400 + text.length * 70);
  }
  const sayFrom = (pool, g, ms) => { if (pool && pool.length) say(fill(fresh(pool), ctx(g).v), ms); };

  const curView = () => { const nb = document.querySelector('.nav-btn.on'); return nb ? nb.dataset.view : ''; };
  function situation(g, focus) {
    const c = ctx(g), tags = c.tags.filter(k => (C().say[k] || []).length), vp = (C().view || {})[curView()] || [], r = Math.random(), mine = own('idle');
    const tm = slot() === 'night' ? pp('night', C().time.night) : C().time[slot()];
    const pool = mine && Math.random() < (C().personaIdle == null ? .4 : C().personaIdle) ? mine
      : vp.length && r < (focus ? .7 : .4) ? vp : tags.length && r < .8 ? C().say[pick(tags)] : r < .92 ? tm : C().idle;
    say(fill(fresh(pool), c.v));
  }

  function anim(cls) {
    pose.classList.remove('happy', 'shy', 'mad'); void pose.offsetWidth; pose.classList.add(cls);
    clearTimeout(animTimer); animTimer = setTimeout(() => pose.classList.remove(cls), 760);
  }
  function fx(e, ch) {
    const r = pose.getBoundingClientRect(), i = document.createElement('i');
    i.className = 'mc-fx'; i.textContent = ch; i.style.left = (e.clientX - r.left) + 'px'; i.style.top = (e.clientY - r.top) + 'px';
    const rp = document.createElement('i'); rp.className = 'mc-ripple'; rp.style.left = i.style.left; rp.style.top = i.style.top;
    pose.appendChild(rp); pose.appendChild(i); setTimeout(() => { i.remove(); rp.remove(); }, 1000);
  }
  function blush() { el.classList.add('blush'); clearTimeout(blushTimer); blushTimer = setTimeout(() => el.classList.remove('blush'), 2200); }

  /* 사진을 누르면 선택한 GIF 가 잠깐 재생됨 (반응·대사는 그대로) */
  function stopGif() { clearTimeout(gifTimer); if (pose) pose.classList.remove('gif-on'); if (gifEl) gifEl.removeAttribute('src'); }
  function playGif(g) {
    const lk = Facility.mgrLook(g); if (!lk.gifSrc || !gifEl) return;
    if (!pose.classList.contains('gif-on')) { gifEl.src = lk.gifSrc + (lk.gifSrc.includes('?') ? '&' : '?') + 'r=' + Date.now(); pose.classList.add('gif-on'); }
    clearTimeout(gifTimer); gifTimer = setTimeout(stopGif, lk.gifMs || 6000);
  }

  function touch(zone, e) {
    const g = G(); if (!g || !g.club) return; const now = Date.now(), v = Math.random();
    playGif(g);
    if (zone === 'face') {
      faceN = now - faceT < 5000 ? faceN + 1 : 1; faceT = now; anim('happy'); fx(e, '♥');
      if (faceN >= 4) sayFrom(pp('faceMany', C().faceMany), g); else if (v < .78) sayFrom(pp('face', C().face), g); else situation(g);
    } else if (zone === 'chest') {
      chestN = now - chestT < 5000 ? chestN + 1 : 1; chestT = now; blush();
      if (chestN >= 3) { anim('mad'); fx(e, '💢'); sayFrom(pp('chestMad', C().chestMad), g); } else { anim('shy'); fx(e, '///'); sayFrom(pp('chest', C().chest), g); }
    } else {
      anim('happy'); if (v < .3) sayFrom(pp('body', C().body), g); else situation(g, true);
    }
  }

  function applyLook(look) {
    curNo = look.no; img.src = look.src;
    const z = (C().zones || {})[look.no] || {}, f = z.face || C().zone.face, c = z.chest || C().zone.chest;
    const set = (node, a) => { node.style.setProperty('--x', a[0] + '%'); node.style.setProperty('--y', a[1] + '%'); node.style.setProperty('--w', a[2] + '%'); node.style.setProperty('--h', a[3] + '%'); };
    set(el.querySelector('[data-mz="face"]'), f); set(el.querySelector('[data-mz="chest"]'), c);
    set(el.querySelector('.mc-blush'), [f[0], f[1] + f[3] * .45, f[2], f[3] * .5]);
    el.style.setProperty('--mc-img', `url("${look.src}")`);
    el.style.setProperty('--mc-pos', `${Math.round(f[0] + f[2] / 2)}% ${Math.max(0, Math.round(f[1] - 6))}%`);
  }

  /* ---------- 성적 이벤트: 상태 변화를 감지해 쌓아두고, 마스코트가 보이는 화면으로 돌아오면 재생 ---------- */
  const push = (key, extra) => { queue.push({ key, extra: extra || {}, at: Date.now() }); };
  const rankNow = g => { try { return League.rankOf(g, 'player'); } catch (e) { return 0; } };
  const isLeagueTag = t => /^\d+R$/.test(String(t || '').trim());
  const finalHasMe = t => { const f = t.rounds[t.rounds.length - 1] || []; return f.some(m => m.a === 'player' || m.b === 'player'); };

  function track(g) {
    const tours = ['msi', 'playoff', 'worlds'];
    if (g !== curG) {                                     // 새 게임·불러오기: 현재 상태를 기준선으로만 기록 (과거 일을 다시 축하하지 않음)
      curG = g; seen = {}; lastLog = (g.league.playerLog || []).length; lastPhase = g.phase; lastStreak = g.streak || 0; lastRank = rankNow(g);
      tours.forEach(k => { if (g[k]) seen[k] = { t: g[k], over: !!g[k].champion }; });
      return;
    }
    const log = g.league.playerLog || [], n = log.length;
    if (n > lastLog) {                                    // 내 경기가 끝남
      const m = log[n - 1], k = m.won ? 'win' : m.draw ? 'tie' : 'lose';
      push(k);
      if (m.won && [3, 5, 7, 10, 15].includes(g.streak)) push('streak', { streak: g.streak });
      if (!m.won && lastStreak >= 3) push('streakBreak', { streak: lastStreak });
      if (isLeagueTag(m.tag)) {
        const rk = rankNow(g), po = CONFIG.league.playoffTeams;
        if (rk && lastRank) { if (rk === 1 && lastRank !== 1) push('rankTop', { rank: rk }); else if (rk <= po && lastRank > po) push('playoffLine', { rank: rk }); }
        if (rk) lastRank = rk;
      }
    }
    lastLog = n; lastStreak = g.streak || 0;
    tours.forEach(k => {                                  // MSI · 플레이오프 · 월즈: 진출 / 우승 / 탈락
      const t = g[k]; if (!t) return;
      let s = seen[k];
      if (!s || s.t !== t) { s = seen[k] = { t, over: false }; push(t.seeds.includes('player') ? 'qualify' : 'miss', { cup: t.name }); }
      if (t.champion && !s.over) {
        s.over = true;
        if (!t.seeds.includes('player')) return;
        push(t.champion === 'player' ? 'champ' : finalHasMe(t) ? 'runnerUp' : 'out', { cup: t.name });
      }
    });
    if (g.phase !== lastPhase) { if (g.phase === 'seasonEnd') push('end'); lastPhase = g.phase; }
  }

  function sayEvent(e) {
    const g = G(), c = ctx(g), base = (C().event || {})[e.key] || (C().say || {})[e.key] || [], mine = own(e.key);
    const pool = mine && (!base.length || Math.random() < (C().personaEvent == null ? .85 : C().personaEvent)) ? mine : base;
    if (!pool.length) return 0;
    const text = fill(fresh(pool), Object.assign({}, c.v, e.extra));
    say(text); return 3400 + text.length * 70;
  }

  function flush() {
    if (!queue.length || Date.now() < busyUntil || el.hidden || el.classList.contains('is-min') || !vSince || Date.now() - vSince < 800) return;
    queue = queue.filter(e => Date.now() - e.at < 20 * 60 * 1000);       // 너무 오래된 소식은 버림
    if (!queue.length) return;
    const top = Math.max(...queue.map(e => PRI[e.key] || 1));
    const list = queue.filter(e => top < 3 || (PRI[e.key] || 1) > 1).sort((a, b) => (PRI[b.key] || 1) - (PRI[a.key] || 1)).slice(0, 2);   // 큰 소식 우선, 최대 2개
    queue = [];
    const play = i => {
      if (el.hidden || el.classList.contains('is-min')) return;
      const ms = sayEvent(list[i]); busyUntil = Date.now() + ms + 600;
      if (i + 1 < list.length) setTimeout(() => play(i + 1), ms + 600);
    };
    play(0);
  }

  function sync() {
    const g = G();
    if (!g || !g.club || !g.league) { el.hidden = true; wasHidden = true; return; }
    const v = curView(), md = document.getElementById('modal');
    el.hidden = !!Game.battleOn || !v || v === 'match' || v === 'select' || !!(md && !md.hidden);
    if (pending && !el.hidden) { place(pending[0], pending[1]); pending = null; }
    const look = Facility.mgrLook(g); if (look.no !== curNo || look.src !== img.getAttribute('src')) applyLook(look);
    if ((look.gifSrc || '') !== curGif) { curGif = look.gifSrc || ''; stopGif(); }          // 다른 GIF 로 바꾸면 재생 중이던 것은 끔
    if (!el.hidden && wasHidden) vSince = Date.now();     // 마스코트가 다시 보이기 시작한 시각 (경기 후 메인 화면 복귀 등)
    wasHidden = el.hidden;
    track(g); flush();
  }

  function chatter() {
    const g = G(), [a, b] = C().chatterMs;
    if (g && g.club && g.league && !el.hidden && !el.classList.contains('is-min') && bubble.hidden) situation(g);
    chatTimer = setTimeout(chatter, a + Math.random() * (b - a));
  }

  const vis = () => (el.classList.contains('is-min') ? pip : el.querySelector('.mc-fig'));
  function place(l, t) {
    const r = el.getBoundingClientRect(), v = vis().getBoundingClientRect(), ox = v.left - r.left, oy = v.top - r.top;
    l = Math.min(Math.max(l, -ox), Math.max(-ox, window.innerWidth - v.width - ox));
    const tb = document.getElementById('tabBar'), dock = tb && tb.offsetHeight ? tb.offsetHeight : 0;
    t = Math.min(Math.max(t, -oy), Math.max(-oy, window.innerHeight - dock - v.height - oy));
    el.style.transform = 'none'; el.style.left = l + 'px'; el.style.top = t + 'px';
  }
  function fitW() { const w = parseFloat(el.style.width); if (w) setW(w); }
  function clampPos() { if (el.style.transform === 'none' && !el.hidden) { const r = el.getBoundingClientRect(); place(r.left, r.top); } }
  function down(e) {
    if ((e.button || 0) > 0 || e.target.closest('.mc-min') || e.target.closest('.mc-rs')) return;
    const r = el.getBoundingClientRect(); moved = false; drag = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, on: false };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function move(e) {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (Math.hypot(dx, dy) < 6) return; drag.on = true; moved = true; el.classList.add('drag'); }
    place(drag.l + dx, drag.t + dy);
  }
  function up() {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    if (drag && drag.on) { el.classList.remove('drag'); const r = el.getBoundingClientRect(); try { localStorage.setItem(POS, JSON.stringify([r.left, r.top])); } catch (e) { /* 무시 */ } }
    drag = null;
  }

  /* ---------- 크기 조절: 오른쪽 아래 핸들을 드래그하면 커지고 작아짐 (더블클릭: 원래 크기) ---------- */
  const natRatio = () => (img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.6);
  const maxW = () => Math.max(160, Math.min(560, window.innerWidth - 16, (window.innerHeight - 16) / natRatio()));
  function setW(w) {
    w = Math.round(Math.min(Math.max(w, 110), maxW()));
    el.style.width = w + 'px'; el.classList.add('mc-sz');
    el.style.setProperty('--mc-fs', Math.round(Math.min(18, Math.max(11, 14 * w / defW))) + 'px');
    return w;
  }
  function resetW() { el.style.width = ''; el.style.removeProperty('--mc-fs'); el.classList.remove('mc-sz'); try { localStorage.removeItem(SIZE); } catch (e) { /* 무시 */ } clampPos(); }
  function rsDown(e) {
    if ((e.button || 0) > 0) return; e.preventDefault(); e.stopPropagation();
    const now = Date.now(); if (now - rsLast < 450) { rsLast = 0; resetW(); return; } rsLast = now;
    const r = el.getBoundingClientRect();
    if (el.style.transform !== 'none') { el.style.transform = 'none'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; }   // 왼쪽 위를 고정한 채 늘어나도록
    rsz = { x: e.clientX, y: e.clientY, w: r.width, ratio: r.height / r.width };
    el.classList.add('drag', 'rs-on');
    window.addEventListener('pointermove', rsMove); window.addEventListener('pointerup', rsUp); window.addEventListener('pointercancel', rsUp);
  }
  function rsMove(e) {
    if (!rsz) return;
    setW(rsz.w + ((e.clientX - rsz.x) + (e.clientY - rsz.y) / rsz.ratio) / 2); clampPos();
  }
  function rsUp() {
    window.removeEventListener('pointermove', rsMove); window.removeEventListener('pointerup', rsUp); window.removeEventListener('pointercancel', rsUp);
    el.classList.remove('drag', 'rs-on'); rsz = null;
    try { const r = el.getBoundingClientRect(); localStorage.setItem(SIZE, String(Math.round(r.width))); localStorage.setItem(POS, JSON.stringify([r.left, r.top])); } catch (e) { /* 무시 */ }
  }

  function setMin(on) {
    el.classList.toggle('is-min', on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* 저장 불가 환경은 무시 */ }
    clampPos(); if (on) bubble.hidden = true; else { vSince = Date.now(); const g = G(); if (g && g.club && !queue.length) setTimeout(() => situation(g), 300); }
  }

  function init() {
    if (el) return;
    el = document.createElement('aside'); el.id = 'mascot'; el.className = 'mc'; el.hidden = true;
    el.innerHTML = `<div class="mc-bubble" hidden><span></span></div>
      <div class="mc-fig"><div class="mc-pose"><img class="mc-img" data-mz="body" alt="" draggable="false"><img class="mc-gif" alt="" draggable="false"><i class="mc-blush"></i><i class="mc-zone" data-mz="face"></i><i class="mc-zone" data-mz="chest"></i></div>
      <button class="mc-min" data-mc="min" title="접기">−</button>
      <button class="mc-rs" title="드래그: 크기 조절 · 더블클릭: 원래 크기"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10 2h4v4M6 14H2v-4M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
      <button class="mc-pip" data-mc="open" title="매니저 펼치기"></button>`;
    document.body.appendChild(el);
    defW = parseFloat(getComputedStyle(el).width) || 264;
    const rs = el.querySelector('.mc-rs');
    rs.addEventListener('pointerdown', rsDown);
    try { const sw = Number(localStorage.getItem(SIZE)); if (sw > 0) setW(sw); } catch (e) { /* 무시 */ }
    if (C().heartCursor !== false) {
      const st = document.createElement('style');
      st.textContent = `#mascot:not(.drag) .mc-zone[data-mz="face"], #mascot:not(.drag) .mc-zone[data-mz="chest"] { cursor: ${HEART}, pointer; }`;
      document.head.appendChild(st);
    }
    pose = el.querySelector('.mc-pose'); img = el.querySelector('.mc-img'); gifEl = el.querySelector('.mc-gif'); bubble = el.querySelector('.mc-bubble'); pip = el.querySelector('.mc-pip');
    if (C().debug) el.classList.add('dbg');
    let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* 무시 */ }
    el.classList.toggle('is-min', saved == null ? window.innerWidth <= 900 : saved === '1');
    el.addEventListener('pointerdown', down); window.addEventListener('resize', () => { fitW(); clampPos(); });
    try { const p = JSON.parse(localStorage.getItem(POS)); if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) pending = p; } catch (e) { /* 무시 */ }
    el.addEventListener('click', e => {
      if (moved) { moved = false; return; }
      const b = e.target.closest('[data-mc]');
      if (b) { setMin(b.dataset.mc === 'min'); return; }
      const z = e.target.closest('[data-mz]'); if (z) touch(z.dataset.mz, e);
    });
    gifEl.addEventListener('error', () => { if (gifEl.getAttribute('src')) stopGif(); });          // GIF 파일이 없으면 조용히 끔
    img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
    img.addEventListener('load', () => { img.style.visibility = ''; });
    setInterval(sync, 350); sync();
    chatTimer = setTimeout(chatter, 9000);
  }

  return { init, say, touch, event: push };
})();


/* ================================================================== */
/* ▼▼ trophy-art */
/* ================================================================== */
/* trophies.js — 트로피 전시관용 도트 우승컵 (코드로 그리는 도트 스프라이트)
   리그 우승(은빛 컵) < MSI(황금 날개 컵) < 월드 챔피언십(왕관·지구본·대리석 단상)  순으로 더 크고 화려합니다.
   TrophyArt.url(kind) → 도트 PNG(dataURL), TrophyArt.size(kind) → {w,h} (도트 단위). kind: 'league' | 'msi' | 'worlds' */

const TrophyArt = (() => {
  const OUT = '#170d2b';
  const GOLD = ['#fffbd6', '#ffe47c', '#f3b82f', '#c1801a', '#7c4a0a'];
  const SILV = ['#ffffff', '#e2ecf8', '#b4c3d9', '#7d8ca8', '#47536f'];
  const MARB = ['#f6f2ff', '#d3cbee', '#a89fcb', '#7b71a5', '#4c4372'];
  const BLUE = ['#d8f3ff', '#7cc4ff', '#2b78d8', '#1b4aa0'];
  const RUBY = ['#ffd0d6', '#ff5a72', '#d01a3c', '#7d0a22'];
  const DIAM = ['#ffffff', '#b9f3ff', '#5fd0f2', '#2a8ab8'];
  const tone = (pal, u) => (u < 0.12 ? pal[0] : u < 0.36 ? pal[1] : u < 0.68 ? pal[2] : u < 0.88 ? pal[3] : pal[4]);

  const mk = (W, H) => ({ W, H, cx: (W - 1) / 2, p: Array.from({ length: H }, () => Array(W).fill(null)) });
  const put = (c, x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < c.W && y >= 0 && y < c.H) c.p[y][x] = col; };
  const span = (c, y, half, pal, ox = 0) => {
    const x0 = Math.round(c.cx + ox - half), x1 = Math.round(c.cx + ox + half);
    for (let x = x0; x <= x1; x++) put(c, x, y, tone(pal, x1 === x0 ? 0.4 : (x - x0) / (x1 - x0)));
  };
  const rows = (c, y0, y1, fn, pal) => { for (let y = y0; y <= y1; y++) span(c, y, fn(y), pal); };
  const gem = (c, x, y, r, g) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.abs(dx) + Math.abs(dy); if (d <= r) put(c, x + dx, y + dy, d >= r && r > 0 ? g[2] : (dx + dy <= -1 ? g[0] : dx + dy <= 0 ? g[1] : g[2])); } if (r > 0) put(c, x, y, g[1]); };
  const stamp = (c, x, y, s, pal) => { for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) put(c, x + i - (s >> 1), y + j - (s >> 1), tone(pal, (i + 0.5) / s)); };
  const sparkle = (c, x, y, big) => { put(c, x, y, '#ffffff'); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(c, x + a, y + b, '#fff3b0')); if (big) [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(([a, b]) => put(c, x + a, y + b, '#ffe27a')); };
  const outline = c => {
    const q = c.p.map(r => r.slice());
    for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) if (!c.p[y][x]) {
      if ((y > 0 && c.p[y - 1][x]) || (y < c.H - 1 && c.p[y + 1][x]) || (x > 0 && c.p[y][x - 1]) || (x < c.W - 1 && c.p[y][x + 1])) q[y][x] = OUT;
    }
    c.p = q; return c;
  };
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const ring = (c, cx, cy, r0, r1, pal, keep) => { for (let y = Math.floor(cy - r1); y <= cy + r1; y++) for (let x = Math.floor(cx - r1); x <= cx + r1; x++) { const d = Math.hypot(x - cx, y - cy); if (d >= r0 && d <= r1 && (!keep || keep(x, y))) put(c, x, y, tone(pal, (x - (cx - r1)) / (2 * r1))); } };

  /* ---------- 리그 우승: 은빛 컵 ---------- */
  function league() {
    const c = mk(27, 33), cx = 13;
    rows(c, 28, 32, y => (y < 30 ? 10 : 11), MARB);                       // 대리석 받침
    rows(c, 26, 27, () => 8, MARB); rows(c, 25, 25, () => 6, GOLD);
    for (let x = cx - 4; x <= cx + 4; x++) put(c, x, 30, tone(GOLD, (x - cx + 4) / 8));   // 명판
    rows(c, 19, 24, y => (y === 21 ? 3 : 1), SILV);                        // 줄기 + 매듭
    rows(c, 17, 18, y => (y === 17 ? 4 : 3), SILV);
    rows(c, 4, 16, y => Math.round(9 - 5 * Math.pow((y - 4) / 12, 1.35)), SILV);   // 컵 몸통
    span(c, 2, 10, GOLD); span(c, 3, 10, GOLD);                             // 금 테두리
    for (let x = cx - 8; x <= cx + 8; x += 4) put(c, x, 3, BLUE[1]);
    [-1, 1].forEach(s => ring(c, cx + s * 10.5, 9, 2.4, 4.4, SILV, (x, y) => (s < 0 ? x <= cx - 9 : x >= cx + 9)));   // 손잡이
    gem(c, cx, 9, 3, BLUE); put(c, cx - 1, 8, '#ffffff');                   // 사파이어
    for (let y = 5; y <= 14; y++) put(c, cx - 7 + Math.round((y - 5) * 0.25), y, SILV[0]);   // 반사광
    sparkle(c, 4, 4, false); sparkle(c, 22, 14, false);
    return outline(c);
  }

  /* ---------- MSI: 황금 날개 컵 ---------- */
  function msi() {
    const c = mk(37, 43), cx = 18;
    rows(c, 38, 42, y => 17, MARB); rows(c, 34, 37, y => 14, MARB); rows(c, 31, 33, () => 11, MARB); rows(c, 29, 30, () => 7, GOLD);
    rows(c, 34, 34, () => 14, GOLD); rows(c, 38, 38, () => 17, GOLD);
    for (let x = cx - 12; x <= cx + 12; x += 6) gem(c, x, 36, 1, RUBY);
    for (let x = cx - 14; x <= cx + 14; x += 7) gem(c, x, 40, 1, BLUE);
    for (let x = cx - 5; x <= cx + 5; x++) put(c, x, 41, tone(GOLD, (x - cx + 5) / 10));
    rows(c, 24, 28, y => (y === 26 ? 5 : 2), GOLD);                         // 줄기 + 구슬 매듭
    rows(c, 8, 23, y => Math.round(11 - 5.5 * Math.pow((y - 8) / 15, 1.3)), GOLD);   // 컵 몸통
    rows(c, 5, 7, y => 5 + (y - 5) * 3, GOLD);                              // 뚜껑
    span(c, 7, 12, GOLD); span(c, 8, 12, GOLD);
    rows(c, 2, 4, y => y - 2, GOLD); gem(c, cx, 1, 1, RUBY);                // 꼭대기 장식
    for (let x = cx - 10; x <= cx + 10; x += 4) gem(c, x, 9, 1, RUBY);      // 테두리 루비
    gem(c, cx, 16, 4, RUBY); for (let a = -6; a <= 6; a++) { put(c, cx + a, 11, GOLD[4]); }   // 중앙 대형 루비
    put(c, cx - 2, 14, '#ffffff'); put(c, cx - 1, 14, '#ffd0d6');
    for (let y = 11; y <= 21; y++) { put(c, cx - 8 + Math.round((y - 11) * 0.3), y, GOLD[0]); }
    const feather = [1, 3, 4, 5, 6, 6, 5, 5, 4, 3, 2, 1];                  // 좌우 날개
    [-1, 1].forEach(s => feather.forEach((len, i) => { for (let k = 0; k < len; k++) put(c, cx + s * (12 + k), 11 + i, tone(GOLD, (i % 2 ? 0.3 : 0.6) + k * 0.06)); }));
    [-1, 1].forEach(s => ring(c, cx + s * 12, 18, 2.2, 3.8, GOLD, (x, y) => (s < 0 ? x <= cx - 12 : x >= cx + 12) && y >= 14));  // 손잡이
    sparkle(c, 4, 6, true); sparkle(c, 33, 10, false); sparkle(c, 31, 26, false); sparkle(c, 7, 24, false);
    return outline(c);
  }

  /* ---------- 월드 챔피언십: 왕관 · 지구본 · 대리석 단상 ---------- */
  function worlds() {
    const c = mk(49, 62), cx = 24;
    // 후광 빛줄기(점선)
    for (let a = 0; a < 16; a++) { const ang = a * Math.PI / 8 + 0.1; for (let r = 16; r < 29; r += 2) put(c, cx + Math.cos(ang) * r * 0.95, 26 + Math.sin(ang) * r * 0.9, r < 22 ? '#ffe27a' : '#fff3b0'); }
    // 단상
    rows(c, 55, 61, () => 23, MARB); rows(c, 53, 54, () => 19, GOLD);
    rows(c, 48, 52, () => 17, MARB); rows(c, 46, 47, () => 12, MARB); rows(c, 44, 45, () => 9, GOLD);
    rows(c, 55, 55, () => 23, GOLD); rows(c, 48, 48, () => 17, GOLD);
    for (let x = cx - 20; x <= cx + 20; x += 5) gem(c, x, 58, 1, x % 10 ? RUBY : BLUE);
    for (let x = cx - 14; x <= cx + 14; x += 7) gem(c, x, 50, 1, DIAM);
    for (let x = cx - 8; x <= cx + 8; x++) put(c, x, 60, tone(GOLD, (x - cx + 8) / 16));
    gem(c, cx, 57, 2, DIAM);
    // 기둥
    rows(c, 38, 43, y => (y === 40 ? 5 : 3), GOLD); gem(c, cx, 41, 1, DIAM);
    // 곡선 황금 팔 (지구본을 받침)
    [-1, 1].forEach(s => { for (let t = 0; t <= 1.001; t += 0.02) { const x = cx + s * (5 + 14 * Math.sin(t * Math.PI / 2)), y = 41 - 25 * t; stamp(c, x, y, 3, GOLD); } });
    // 지구본
    const gy = 22, R = 12.5;
    for (let y = gy - 14; y <= gy + 14; y++) for (let x = cx - 14; x <= cx + 14; x++) {
      const d = Math.hypot(x - cx, y - gy); if (d > R) continue;
      const lit = (x - cx) * -0.5 + (y - gy) * -0.6, land = hash(Math.floor(x / 3), Math.floor(y / 3)) > 0.52 && Math.hypot(x - cx, (y - gy) * 1.1) < 10.5;
      let col = land ? (lit > 3 ? '#7bdc6b' : lit > -3 ? '#3fb257' : '#1f7a3f') : (lit > 4 ? '#6cc0ff' : lit > -2 ? '#2f86e6' : lit > -6 ? '#1e56b4' : '#143a82');
      put(c, x, y, col);
    }
    ring(c, cx, gy, R - 0.4, R + 1.4, GOLD); for (let x = cx - 12; x <= cx + 12; x++) put(c, x, gy, tone(GOLD, (x - cx + 12) / 24));
    for (let y = gy - 12; y <= gy + 12; y++) { const x = Math.sqrt(Math.max(0, 1 - Math.pow((y - gy) / R, 2))) * 6; put(c, cx + x, y, GOLD[2]); put(c, cx - x, y, GOLD[1]); }
    [[-6, -7], [-5, -8], [-7, -6]].forEach(([a, b]) => put(c, cx + a, gy + b, '#ffffff'));
    // 왕관
    rows(c, 6, 7, () => 9, GOLD);
    [-8, -4, 0, 4, 8].forEach((x, i) => { const h = i === 2 ? 6 : i % 2 ? 3 : 5; for (let k = 0; k < h; k++) { span(c, 5 - k, k >= h - 2 ? 0 : 1, GOLD, x); } gem(c, cx + x, 5 - h + 1, 0, DIAM); });
    gem(c, cx, 7, 1, RUBY); gem(c, cx - 5, 7, 0, BLUE); gem(c, cx + 5, 7, 0, BLUE);
    sparkle(c, 5, 8, true); sparkle(c, 43, 6, true); sparkle(c, 8, 36, false); sparkle(c, 41, 34, false); sparkle(c, 24, 1, false);
    return outline(c);
  }

  const BUILD = { league, msi, worlds }, cache = {}, urls = {};
  const pixels = k => (cache[k] = cache[k] || BUILD[k]());
  function url(k) {
    if (urls[k]) return urls[k];
    const c = pixels(k), cv = document.createElement('canvas'); cv.width = c.W; cv.height = c.H;
    const cx = cv.getContext('2d'); c.p.forEach((r, y) => r.forEach((col, x) => { if (col) { cx.fillStyle = col; cx.fillRect(x, y, 1, 1); } }));
    return (urls[k] = cv.toDataURL());
  }
  const size = k => { const c = pixels(k); return { w: c.W, h: c.H }; };
  return { url, size, pixels };
})();
if (typeof module !== 'undefined') module.exports = TrophyArt;

