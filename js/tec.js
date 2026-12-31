// 기교 계산기 (계산기 tab): summon auras × the critical-rate weapon skills in the grid = critical rate.
// 1) 가호: typed %, or stacked with the preset buttons. 2) 무기 스킬: pressing a skill puts it in one of 12 fixed slots,
//    pressing a slot takes it out. Sizes never depend on the values, so nothing moves.
(function (root) {
  const { h, num, toast, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  const T = D.TEC;
  let app = null;
  let syncs = [];

  const AURAS = ['optimus', 'magna', 'odious'];
  const FIELDS = [...AURAS, 'fixed'];
  const icon = name => `img/glossary/${name}.webp`;
  const skillOf = id => T.skills.find(s => s.id === id);
  const g = () => app.state.tec;
  const value = key => Math.min(T.maxTyped, Math.max(0, Number(g()[key]) || 0));
  const auras = () => Object.fromEntries(AURAS.map(k => [k, value(k)]));

  // picks: [{ id, sl }] in the order they were pressed. Unknown skills or levels are dropped.
  function normalize(s) {
    const src = s || {};
    const out = { frame: T.frames.some(f => f.id === src.frame) ? src.frame : T.frames[0].id, sl: T.levels.includes(src.sl) ? src.sl : 15 };
    for (const k of FIELDS) { const v = String(src[k] === undefined || src[k] === null ? '' : src[k]); out[k] = /^\d{0,4}(\.\d{0,2})?$/.test(v) ? v : ''; }
    out.picks = (Array.isArray(src.picks) ? src.picks : [])
      .filter(p => p && skillOf(p.id) && skillOf(p.id).rate[p.sl])
      .slice(0, T.slots).map(p => ({ id: p.id, sl: p.sl }));
    return out;
  }

  function changed() { app.save(); for (const fn of syncs) fn(); }
  const pct = v => `${num(v, 1)}%`;
  const rateOf = p => C.tecSkillRate(skillOf(p.id), p.sl, auras());

  // Result plate; stays under the header while the calculator is on screen.
  function result() {
    const big = h('b', { class: 'tq-num', id: 'tqRate' });
    const parts = h('span', { class: 'tq-line', id: 'tqParts' });
    const more = h('span', { class: 'tq-line', id: 'tqMore' });
    const dmg = h('span', { class: 'tq-line', id: 'tqDamage' });
    const fill = h('span', { class: 'tq-fill' });
    const box = h('div', { class: 'tq-result', 'aria-live': 'polite' },
      h('div', { class: 'tq-main' }, h('span', { class: 'tq-label', text: '크리티컬 확률' }), big),
      h('div', { class: 'tq-lines' }, parts, more, dmg),
      h('div', { class: 'tq-bar', 'aria-hidden': 'true' }, fill));
    syncs.push(() => {
      const r = C.tecTotal(g().picks.map(p => ({ skill: skillOf(p.id), sl: p.sl })), auras(), value('fixed'));
      big.textContent = pct(r.rate);
      box.classList.toggle('sure', r.rate >= 100);
      const by = [['신석', r.by.optimus], ['마그나', r.by.magna], ['금기', r.by.odious], ['고정', r.by.none]].filter(x => x[1] > 0);
      parts.textContent = by.length ? by.map(x => `${x[0]} ${pct(x[1])}`).join(' + ') : '-';
      // a long line gets smaller text instead of being cut; the row height stays
      parts.style.setProperty('--em', [...parts.textContent].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 1 : /[%+]/.test(ch) ? 0.9 : /\d/.test(ch) ? 0.64 : 0.32), 0).toFixed(1));
      more.textContent = `합계 ${pct(r.total)}` + (r.over > 0 ? ` (${pct(r.over)} 초과)` : r.rate < 100 ? ` (${pct(C.round4(100 - r.total))} 부족)` : '');
      dmg.textContent = `발동 시 +${pct(r.bonus)} · 평균 +${pct(r.average)}`;
      fill.style.width = `${r.rate}%`;
    });
    return box;
  }

  function field(key, label) {
    const input = h('input', { class: 'gc-num', type: 'text', inputmode: 'decimal', maxlength: 7, placeholder: '0', 'aria-label': `${label} (%)`, dataset: { tec: key } });
    input.addEventListener('input', () => {
      const m = input.value.replace(',', '.').replace(/[^\d.]/g, '').match(/^\d{0,4}(\.\d{0,2})?/);
      if (input.value !== m[0]) input.value = m[0];
      g()[key] = m[0]; changed();
    });
    syncs.push(() => { if (document.activeElement !== input || Number(input.value || 0) !== Number(g()[key] || 0)) input.value = g()[key]; });
    return h('span', { class: 'gc-hold-in' }, input, h('span', { class: 'gc-unit', text: '%' }));
  }

  // 신석 / 마그나: the typed total, with buttons that add one summon, boost weapon or support ability to it.
  function auraBox(a) {
    return h('div', { class: 'tq-aura', dataset: { aura: a.id } },
      h('div', { class: 'tq-aura-head' },
        h('span', { class: 'gc-hold-name' }, h('img', { src: icon(a.icon), alt: '' }), a.name), field(a.id, a.name),
        h('button', { type: 'button', class: 'tq-zero', text: '비우기', 'aria-label': `${a.name} 비우기`, onclick: () => { g()[a.id] = ''; changed(); } })),
      h('div', { class: 'tq-adds' }, a.adds.map(([name, plus]) => h('button', {
        type: 'button', class: 'tq-add', 'aria-label': `${a.name} ${name} ${plus}% 더하기`,
        onclick: () => { g()[a.id] = String(Math.min(T.maxTyped, C.round4(value(a.id) + plus))); changed(); }
      }, h('span', { text: name }), h('b', { text: `+${plus}` })))));
  }

  function auraCard() {
    const small = (key, label, img) => h('label', { class: 'gc-hold' }, h('span', { class: 'gc-hold-name' }, h('img', { src: icon(img), alt: '' }), label), field(key, label));
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head', text: '가호' }),
      h('div', { class: 'tq-auras' }, T.auras.map(auraBox)),
      h('div', { class: 'tq-small' }, small('odious', '금기 가호', 'sk-moment-k-1-2'), small('fixed', '가호 무관 기교', 'ws-tec')));
  }

  function slot(i) {
    const btn = h('button', { type: 'button', class: 'tq-slot', onclick: () => { if (g().picks[i]) { g().picks.splice(i, 1); changed(); } } });
    syncs.push(() => {
      const p = g().picks[i];
      btn.classList.toggle('on', !!p);
      btn.disabled = !p;
      if (!p) { btn.setAttribute('aria-label', '빈 칸'); btn.replaceChildren(); return; }
      const s = skillOf(p.id);
      btn.setAttribute('aria-label', `${frameName(s.frame)} ${s.name} SL${p.sl} ${pct(rateOf(p))} 빼기`);
      btn.replaceChildren(h('img', { src: icon(s.icon), alt: '' }), h('span', { class: 'tq-slot-sl', text: `SL${p.sl}` }), h('b', { text: pct(rateOf(p)) }), h('i', { 'aria-hidden': 'true', text: '×' }));
    });
    return btn;
  }
  const frameName = id => T.frames.find(f => f.id === id).name;

  function skillTile(s) {
    const val = h('b'), count = h('span', { class: 'tq-count', 'aria-hidden': 'true' });
    const btn = h('button', { type: 'button', class: 'tq-skill', dataset: { skill: s.id }, onclick: () => {
      if (g().picks.length >= T.slots) { toast(`${T.slots}개까지 고를 수 있어요`); return; }
      g().picks.push({ id: s.id, sl: g().sl }); changed();
    } }, h('img', { src: icon(s.icon), alt: '' }), h('span', { class: 'tq-skill-name', text: s.name }), val, count);
    syncs.push(() => {
      const has = !!s.rate[g().sl], n = g().picks.filter(p => p.id === s.id).length;
      btn.disabled = !has;
      val.textContent = has ? pct(rateOf({ id: s.id, sl: g().sl })) : '-';
      count.textContent = n ? `×${n}` : '';
      btn.classList.toggle('on', n > 0);
      btn.setAttribute('aria-label', `${frameName(s.frame)} ${s.name} ${val.textContent}${n ? ` (${n}개 고름)` : ''}`);
    });
    return btn;
  }

  function choice(items, key, label, cls) {
    const btns = items.map(([v, text]) => h('button', { type: 'button', class: 'tq-pick', dataset: { [key]: v }, text, onclick: () => { g()[key] = v; changed(); } }));
    syncs.push(() => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === g()[key]))));
    return h('div', { class: `tq-choice ${cls}`, role: 'group', 'aria-label': label }, btns);
  }

  function skillCard() {
    const clear = confirmButton('비우기', '한 번 더', () => { g().picks = []; changed(); render(); }, 'btn ghost danger tq-clear');
    // every frame's tiles share one grid cell, so switching frames keeps the height
    const panes = T.frames.map(f => {
      const el = h('div', { class: 'tq-skills', dataset: { pane: f.id } }, T.skills.filter(s => s.frame === f.id).map(skillTile));
      syncs.push(() => el.classList.toggle('off', g().frame !== f.id));
      return el;
    });
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head tq-skill-head' }, h('span', { text: '무기 스킬' }), clear),
      h('div', { class: 'tq-slots' }, Array.from({ length: T.slots }, (_, i) => slot(i))),
      choice(T.frames.map(f => [f.id, f.name]), 'frame', '스킬 종류', 'tq-frames'),
      choice(T.levels.map(l => [l, `SL${l}`]), 'sl', '스킬 레벨', 'tq-levels'),
      h('div', { class: 'tq-panes' }, panes));
  }

  function render() {
    const box = document.getElementById('calc-tec');
    if (!box) return;
    syncs = [];
    const mark = () => h('img', { src: icon('ws-tec'), alt: '' });
    box.replaceChildren(h('h2', { class: 'calc-title' }, mark(), h('span', { text: '기교 계산기' }), mark()), result(), auraCard(), skillCard());
    for (const fn of syncs) fn();
  }

  function mount(a) { app = a; render(); }
  root.GBF_TEC = { normalize, mount, render };
})(globalThis);
