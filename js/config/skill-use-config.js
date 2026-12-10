/* skill-use-config.js — CONFIG.skillUse (스킬 사용 조건 보정) + 전술 팀 기본값 후처리. CONFIG.tactics 뒤에 로드 */
const _has = (e, k) => e.st.some(s => s.key === k);
const _cluster = { ready: (b, u, t, pl) => ((pl && pl.n >= 2) || t.hp <= t.maxHp * 0.3 ? 1 : 0), hold: 3 };
CONFIG.skillUse = {
  wr_ult: { exec: 0.3, hold: 3 },
  cu_ult: { exec: 0.4, hold: 3 },
  dk3_ult: { exec: 0.35, hold: 2.5 },
  vz_s1: { low: 2 },
  cu_s2: { want: (b, u, e) => _has(e, 'bleed'), ready: (b, u, t) => (_has(t, 'bleed') ? 1 : 0), hold: 1 },
  sa_s2: { want: (b, u, e) => _has(e, 'poison'), ready: (b, u, t) => (_has(t, 'poison') ? 1 : 0), hold: 1.2 },
  sl_s2: { want: (b, u, e) => e.st.some(s => s.key === 'sal_mark' && s.src === u), ready: (b, u, t) => (t.st.some(s => s.key === 'sal_mark' && s.src === u) ? 1 : 0), hold: 1.2 },
  kn_s2: { want: (b, u, e) => _has(e, 'freeze') },
  kn_ult: _cluster, ne_ult: _cluster, ga_ult: _cluster, dt_ult: _cluster,
  ru_ult: { cc: true }, cs_s2: { cc: true }, hv_m1: { cc: true }, ar_g1: { cc: true },
  pr_s1: { mode: 'escape', r: 9.5, rMax: 9.8 },
  dk_r2: { mode: 'escape', r: 9.5, rMax: 9.8 }
};

/* 시간대 계획 항목은 운영 기조와 같은 선택지를 씁니다 */
CONFIG.tactics.team.filter(c => c.noLevel).forEach(c => {
  c.options = [{ id: 'follow', name: '기조 따름', desc: '이 시간대에도 운영 기조를 그대로 따릅니다.' }, ...CONFIG.tactics.team[0].options];
});
