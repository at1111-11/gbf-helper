// 가챠 계산기 (top of the 계산기 tab): what the user holds as draws, events they expect added on top,
// and the chance to get one wanted character in that many draws.
(function (root) {
  const { h, num, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  let app = null;
  let syncs = [];

  // draws: null = follow the total held; a number = the user's own count.
  const DEFAULTS = { crystals: 0, singles: 0, tens: 0, events: {}, rate: 'fes', customRate: '', draws: null };
  const MAX = 9999999;

  function normalize(g) {
    const out = Object.assign({}, DEFAULTS, g || {});
    const whole = v => Math.max(0, Math.min(MAX, Math.floor(Number(v) || 0)));
    for (const k of ['crystals', 'singles', 'tens']) out[k] = whole(out[k]);
    const events = {};
    for (const e of D.GACHA_EVENTS) { const n = Math.min(99, whole((out.events || {})[e.id])); if (n) events[e.id] = n; }
    out.events = events;
    if (out.rate !== 'custom' && !D.GACHA_RATES.some(r => r.id === out.rate)) out.rate = DEFAULTS.rate;
    out.customRate = String(out.customRate || '').slice(0, 8);
    out.draws = out.draws === null || out.draws === undefined || out.draws === '' ? null : whole(out.draws);
    return out;
  }

  function g() { return app.state.gacha; }
  function held() { return C.gachaDraws(g(), D.GACHA_EVENTS, D.GACHA.crystalsPerDraw); }
  function changed() { app.save(); for (const fn of syncs) fn(); }

  // The rate in % that is in use, or null when the typed rate cannot be read.
  function rate() {
    if (g().rate !== 'custom') return D.GACHA_RATES.find(r => r.id === g().rate).rate;
    const v = Number(String(g().customRate).replace(',', '.'));
    return v > 0 && v <= 100 ? v : null;
  }
  function draws() { return g().draws === null ? held().total : g().draws; }

  // Whole-number field; an empty field counts as 0. Typing never rebuilds the field, so focus stays.
  function numberField(key, label, unit, onInput) {
    const input = h('input', {
      class: 'in gc-num', type: 'number', min: 0, max: MAX, step: 1, inputmode: 'numeric', placeholder: '0',
      'aria-label': label, dataset: { key }
    });
    input.addEventListener('input', () => onInput(input.value));
    syncs.push(() => {
      if (document.activeElement === input) return;
      const v = key === 'draws' ? draws() : g()[key];
      input.value = v ? String(v) : '';
    });
    return h('label', { class: 'gc-field' }, input, unit ? h('span', { class: 'gc-unit', text: unit }) : null);
  }

  function setWhole(key) {
    return value => { g()[key] = Math.max(0, Math.min(MAX, Math.floor(Number(value) || 0))); changed(); };
  }

  function row(label, ...controls) {
    return h('div', { class: 'form-row gc-row' }, h('span', { class: 'form-label', text: label }), h('div', { class: 'form-ctrl' }, controls));
  }

  // Event banner (the real event banner, small): pressing adds one more of that event (badge "+n"); the small − takes one off.
  // The event name and its 보정석 sit small in the lower right corner (2026-12-08 request).
  function eventBanner(e) {
    const badge = h('span', { class: 'gc-ev-count', 'aria-hidden': 'true' });
    const add = h('button', {
      type: 'button', class: 'gc-ev-add', dataset: { ev: e.id },
      onclick: () => { g().events[e.id] = Math.min(99, (g().events[e.id] || 0) + 1); changed(); }
    }, h('img', { class: 'gc-ev-art', src: `img/gacha/${e.id}.webp`, alt: '' }),
      h('span', { class: 'gc-ev-tag' }, h('span', { class: 'gc-ev-name', text: e.name }),
        h('span', { class: 'gc-ev-amt' }, h('img', { src: 'img/item-crystal.webp', alt: '' }), `+${num(e.crystals, 0)}`)), badge);
    const sub = h('button', {
      type: 'button', class: 'gc-ev-sub', text: '−', 'aria-label': `${e.name} 하나 빼기`,
      onclick: () => { const n = (g().events[e.id] || 0) - 1; if (n > 0) g().events[e.id] = n; else delete g().events[e.id]; changed(); }
    });
    const box = h('div', { class: `gc-ev ev-${e.id}` }, add, sub);
    syncs.push(() => {
      const n = g().events[e.id] || 0;
      box.classList.toggle('on', n > 0);
      badge.textContent = n ? `+${n}` : '';
      add.setAttribute('aria-label', `${e.name} 보정석 ${num(e.crystals, 0)}개 더하기${n ? ` (지금 ${n}번)` : ''}`);
      sub.disabled = !n;
    });
    return box;
  }

  function heldResult() {
    const big = h('b', { class: 'gc-big', id: 'gcTotal' });
    const detail = h('div', { class: 'gc-line', id: 'gcDetail' });
    const bar = h('span', { class: 'mult-bar' });
    const barText = h('span', { class: 'mult-text', id: 'gcSpark' });
    syncs.push(() => {
      const r = held();
      big.textContent = `총 ${num(r.total, 0)}연`;
      detail.replaceChildren(
        `보정석 ${num(r.crystals, 0)} → ${num(r.fromCrystals, 0)}연`,
        r.leftover ? h('span', { class: 'gc-dim', text: ` (남는 ${num(r.leftover, 0)})` }) : null,
        ` + 티켓 ${num(r.tickets, 0)}연`);
      const sparks = Math.floor(r.total / D.GACHA.spark), rest = r.total % D.GACHA.spark;
      bar.style.width = `${Math.min(100, r.total / D.GACHA.spark * 100)}%`;
      barText.textContent = sparks ? `천장 ${sparks}번${rest ? ` + ${num(rest, 0)}연` : ''}` : `천장(300연)까지 ${num(D.GACHA.spark - r.total, 0)}연`;
      barText.parentElement.classList.toggle('capped', sparks > 0);
    });
    return h('div', { class: 'result gc-result', 'aria-live': 'polite' },
      h('div', { class: 'res-top' }, big, h('span', { class: 'res-rate', id: 'gcEvents' })),
      detail, h('div', { class: 'res-mult' }, bar, barText));
  }

  function rateChips() {
    const chips = D.GACHA_RATES.map(r => {
      const b = h('button', { type: 'button', class: 'sr-chip gc-rate', dataset: { rate: r.id }, onclick: () => { g().rate = r.id; changed(); } },
        h('span', { text: r.label }), h('b', { text: ` ${num(r.rate)}%` }));
      syncs.push(() => { const on = g().rate === r.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      return b;
    });
    const custom = h('input', {
      class: 'gc-custom-in', type: 'text', inputmode: 'decimal', maxlength: 8, placeholder: '직접', 'aria-label': '확률 직접 입력 (%)', dataset: { key: 'customRate' }
    });
    custom.addEventListener('focus', () => { if (g().rate !== 'custom') { g().rate = 'custom'; changed(); } });
    custom.addEventListener('input', () => { g().customRate = custom.value.trim(); g().rate = 'custom'; changed(); });
    const wrap = h('label', { class: 'sr-chip gc-rate gc-custom', dataset: { rate: 'custom' } }, custom, h('b', { text: '%' }));
    syncs.push(() => {
      const on = g().rate === 'custom';
      wrap.classList.toggle('on', on);
      wrap.classList.toggle('bad', on && rate() === null && g().customRate !== '');
      if (document.activeElement !== custom) custom.value = g().customRate;
    });
    return h('div', { class: 'gc-rates' }, chips, wrap);
  }

  function chanceResult() {
    const big = h('b', { class: 'gc-big', id: 'gcChance' });
    const what = h('span', { class: 'res-rate', id: 'gcChanceWhat' });
    const more = h('div', { class: 'gc-line', id: 'gcChanceMore' });
    const spark = h('div', { class: 'gc-line gc-spark', id: 'gcChanceSpark' });
    syncs.push(() => {
      const p = rate(), n = draws();
      if (p === null) {
        big.textContent = '-';
        what.textContent = '확률을 0~100 사이로 적어 주세요';
        more.textContent = '';
        spark.textContent = '';
        return;
      }
      const c = C.gachaChance(p, n);
      big.textContent = c >= 0.9995 && c < 1 ? '99.9%↑' : `${num(c * 100, c < 0.01 ? 2 : 1)}%`;
      what.textContent = `${num(n, 0)}연 동안 한 번 이상 나올 확률`;
      const n50 = C.drawsForChance(p, 0.5), n90 = C.drawsForChance(p, 0.9);
      more.textContent = `50%까지 ${num(n50, 0)}연 · 90%까지 ${num(n90, 0)}연 · 평균 ${num(n * p / 100, 2)}장`;
      spark.textContent = n >= D.GACHA.spark ? `${num(n, 0)}연이면 천장으로 확정 교환할 수 있어요` : `천장(300연)까지 ${num(D.GACHA.spark - n, 0)}연 남음`;
      spark.classList.toggle('ok', n >= D.GACHA.spark);
    });
    return h('div', { class: 'result gc-result', 'aria-live': 'polite' }, h('div', { class: 'res-top' }, big, what), more, spark);
  }

  function render() {
    const host = document.getElementById('calc-gacha');
    if (!host || !app) return;
    syncs = [];
    const useHeld = h('button', { type: 'button', class: 'btn tiny', id: 'gcUseHeld', onclick: () => { g().draws = null; changed(); } });
    syncs.push(() => { useHeld.textContent = `보유 연차 (${num(held().total, 0)})`; useHeld.classList.toggle('primary', g().draws === null); });
    const eventsSum = () => document.getElementById('gcEvents');
    syncs.push(() => { const el = eventsSum(); if (el) el.textContent = held().eventCrystals ? `이벤트 +${num(held().eventCrystals, 0)}` : ''; });
    host.replaceChildren(
      h('h2', { class: 'calc-title' }, h('span', { text: '가챠 계산기' })),
      heldResult(),
      h('section', { class: 'form-group' }, h('h2', { class: 'ribbon' }, h('span', { text: '보유' })),
        h('div', { class: 'form-box' },
          row('보정석', numberField('crystals', '보유 보정석', '개', setWhole('crystals'))),
          row('티켓', numberField('singles', '단챠 티켓', '단챠', setWhole('singles')), numberField('tens', '10연 티켓', '10연', setWhole('tens'))))),
      h('section', { class: 'form-group' }, h('h2', { class: 'ribbon' }, h('span', { text: '앞으로 받을 이벤트' })),
        h('div', { class: 'gc-events' }, D.GACHA_EVENTS.map(eventBanner))),
      h('section', { class: 'form-group' }, h('h2', { class: 'ribbon' }, h('span', { text: '획득 확률' })),
        chanceResult(),
        h('div', { class: 'form-box gc-chance-box' },
          row('확률', rateChips()),
          row('횟수', numberField('draws', '뽑기 횟수', '연', v => { g().draws = v === '' ? null : Math.max(0, Math.min(MAX, Math.floor(Number(v) || 0))); changed(); }), useHeld))),
      h('div', { class: 'footer' }, confirmButton('가챠 계산 비우기', '한 번 더 누르면 비워요', () => {
        app.state.gacha = normalize(null);
        render();
        app.save();
      })));
    for (const fn of syncs) fn();
  }

  root.GBF_GACHA = { normalize, mount(appRef) { app = appRef; render(); }, render };
})(globalThis);
