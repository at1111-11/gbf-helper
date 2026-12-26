// 가챠 계산기 (top of the 계산기 tab), two cards:
// 1) 보유 연차: 보정석 and tickets held plus events still to come (real event banners, 4 a row) become draws.
// 2) 획득 확률: its own draw count (not tied to card 1, 2026-12-08 request) and rate; the chance to get the
//    wanted one at least 1, 2, 3, 4, 5 times.
(function (root) {
  const { h, num, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  let app = null;
  let syncs = [];

  // mult: rate-up per preset (1 = none, 2 = ×2, 3 = ×3).
  const DEFAULTS = { crystals: 0, singles: 0, tens: 0, events: {}, rate: 'fes', customRate: '', draws: 300, mult: {} };
  const MAX = 9999999;
  const KS = [1, 2, 3, 4, 5]; // "n장 이상" rows; a fixed count so nothing moves when numbers change
  const whole = v => Math.max(0, Math.min(MAX, Math.floor(Number(v) || 0)));

  function normalize(g) {
    const out = Object.assign({}, DEFAULTS, g || {});
    for (const k of ['crystals', 'singles', 'tens']) out[k] = whole(out[k]);
    const events = {};
    for (const e of D.GACHA_EVENTS) { const n = Math.min(99, whole((out.events || {})[e.id])); if (n) events[e.id] = n; }
    out.events = events;
    if (out.rate !== 'custom' && !D.GACHA_RATES.some(r => r.id === out.rate)) out.rate = DEFAULTS.rate;
    out.customRate = String(out.customRate || '').slice(0, 8);
    const mult = {};
    for (const r of D.GACHA_RATES) { const m = Number((out.mult || {})[r.id]); if (m === 2 || m === 3) mult[r.id] = m; }
    out.mult = mult;
    // 1.21.0 kept null here for "follow the draws held"; the draw count now stands alone.
    out.draws = out.draws === null || out.draws === undefined ? DEFAULTS.draws : whole(out.draws);
    return out;
  }

  function g() { return app.state.gacha; }
  function held() { return C.gachaDraws(g(), D.GACHA_EVENTS, D.GACHA.crystalsPerDraw); }
  function changed() { app.save(); for (const fn of syncs) fn(); }

  // A preset's rate in %, with its ×2 / ×3 applied.
  function presetRate(r) { return Math.min(100, Math.round(r.rate * (g().mult[r.id] || 1) * 1e6) / 1e6); }

  // The rate in % that is in use, or null when the typed rate cannot be read.
  function rate() {
    if (g().rate !== 'custom') return presetRate(D.GACHA_RATES.find(r => r.id === g().rate));
    const v = Number(String(g().customRate).replace(',', '.'));
    return v > 0 && v <= 100 ? v : null;
  }

  function pct(c) {
    if (c >= 1) return '100%';
    if (c >= 0.9995) return '99.9%+';
    if (c > 0 && c < 0.0005) return '0.1% 미만';
    return `${num(c * 100, 1)}%`;
  }

  // Whole-number field; an empty field counts as 0. Typing never rebuilds the field, so the cursor stays.
  function numberField(key, label) {
    const input = h('input', {
      class: 'gc-num', type: 'number', min: 0, max: MAX, step: 1, inputmode: 'numeric', placeholder: '0',
      'aria-label': label, dataset: { key }
    });
    input.addEventListener('input', () => { g()[key] = whole(input.value); changed(); });
    syncs.push(() => { if (document.activeElement !== input) input.value = g()[key] ? String(g()[key]) : ''; });
    return input;
  }

  // One held item: icon, name, number box.
  function holdTile(key, label, icon, unit) {
    return h('label', { class: 'gc-hold' },
      h('span', { class: 'gc-hold-name' }, h('img', { src: icon, alt: '' }), label),
      h('span', { class: 'gc-hold-in' }, numberField(key, label), h('span', { class: 'gc-unit', text: unit })));
  }

  // About how many em the name-and-amount tag is wide, so a long name (프리미엄 프라이데이) gets smaller text
  // and short ones keep theirs: Korean letters ~.96em, digits ~.55em, commas/spaces ~.3em, plus icon and gaps.
  function tagEm(name, amount) {
    const w = ch => /[가-힣]/.test(ch) ? 0.96 : /d/.test(ch) ? 0.55 : 0.3;
    return ([...name].reduce((n, ch) => n + w(ch), 0) + [...amount].reduce((n, ch) => n + w(ch), 0) * 0.95 + 2.1).toFixed(2);
  }

  // Event banner (the real banner, small). Pressing the banner turns it on or off; only the +1 in the top left
  // stacks it (2026-12-08 request). Name and amount sit small in the lower right corner.
  function eventBanner(e) {
    const badge = h('span', { class: 'gc-ev-count', 'aria-hidden': 'true' });
    const amount = h('span', { class: 'gc-ev-amt' }, h('img', { src: 'img/item-crystal.webp', alt: '' }), num(e.worth || e.crystals, 0));
    const what = e.draws ? `${e.draws}연 (보정석 ${num(e.worth, 0)}개 상당)` : `보정석 ${num(e.crystals, 0)}개`;
    const add = h('button', {
      type: 'button', class: 'gc-ev-add', dataset: { ev: e.id }, title: `${e.name} ${what}`,
      onclick: () => { if (g().events[e.id]) delete g().events[e.id]; else g().events[e.id] = 1; changed(); }
    }, h('img', { class: 'gc-ev-art', src: `img/gacha/${e.id}.webp`, alt: '' }),
      h('span', { class: 'gc-ev-tag' }, h('span', { class: 'gc-ev-name', text: e.name }), amount));
    const more = h('button', {
      type: 'button', class: 'gc-ev-more', text: '+1', 'aria-label': `${e.name} 하나 더`,
      onclick: () => { g().events[e.id] = Math.min(99, (g().events[e.id] || 0) + 1); changed(); }
    });
    // +1 and the ×n count sit together above the banner's top left corner, outside the clipped box
    const box = h('div', { class: `gc-ev ev-${e.id}` }, add, h('span', { class: 'gc-ev-corner' }, more, badge));
    box.style.setProperty('--tag-em', tagEm(e.name, num(e.worth || e.crystals, 0)));
    syncs.push(() => {
      const n = g().events[e.id] || 0;
      box.classList.toggle('on', n > 0);
      badge.textContent = n > 1 ? `×${n}` : '';
      add.setAttribute('aria-pressed', n ? 'true' : 'false');
      add.setAttribute('aria-label', `${e.name} ${what}${n > 1 ? ` (${n}번)` : ''}`);
    });
    return box;
  }

  // One "where the draws come from" line, as the user laid it out (2026-12-08):
  //   보정석 : typed(+from banners) = n(n연)   — 보정석 draws with one decimal (10.2연), so the leftover shows
  //   티켓 : typed(+from banners) = n(n연)     — counted in draws: 10연 ticket = 10, the 10연 banner = +10
  // Without banner amounts it is just "typed(n연)".
  function sourceLine(icon, name, typed, extra, draws) {
    const parts = [h('img', { src: icon, alt: '' }), h('span', { class: 'gc-src-name', text: name }), ' : ', num(typed, 0)];
    if (extra) parts.push(`(+${num(extra, 0)}) = ${num(typed + extra, 0)}`); // same look as the typed number
    parts.push(h('b', { text: `(${draws}연)` }));
    return parts;
  }

  // Total plaque: "총 n연" on the left, where it comes from on the right, 천장 bar below.
  function heldTotal() {
    const big = h('b', { class: 'gc-total-num', id: 'gcTotal' });
    const line1 = h('span', { class: 'gc-total-line', id: 'gcDetail' });
    const line2 = h('span', { class: 'gc-total-line', id: 'gcTickets' });
    const bar = h('span', { class: 'gc-spark-fill' });
    const barAdd = h('span', { class: 'gc-spark-add' });
    const barText = h('span', { class: 'gc-spark-text', id: 'gcSpark' });
    syncs.push(() => {
      const r = held(), x = g();
      big.textContent = num(r.total, 0);
      // rounded down, so 10,190 shows 33.9연 rather than 34연
      const crystalDraws = num(Math.floor(r.crystals / D.GACHA.crystalsPerDraw * 10 + 1e-9) / 10, 1);
      line1.replaceChildren(...sourceLine('img/item-crystal.webp', '보정석', whole(x.crystals), r.eventCrystals, crystalDraws));
      line2.replaceChildren(...sourceLine('img/gacha/ticket-1.webp', '티켓', r.tickets - r.eventTickets, r.eventTickets, num(r.tickets, 0)));
      const sparks = Math.floor(r.total / D.GACHA.spark), rest = r.total % D.GACHA.spark;
      // 1.48.0 (user): draws added by pressing event banners fill in a second colour right after the typed blue bar
      const baseDraws = Math.min(r.total, Math.floor(whole(x.crystals) / D.GACHA.crystalsPerDraw) + (r.tickets - r.eventTickets));
      const addedDraws = Math.max(0, r.total - baseDraws);
      const basePct = Math.min(100, baseDraws / D.GACHA.spark * 100);
      const addPct = Math.min(100 - basePct, addedDraws / D.GACHA.spark * 100);
      bar.style.width = `${basePct}%`;
      barAdd.style.left = `${basePct}%`;
      barAdd.style.width = `${addPct}%`;
      barAdd.classList.toggle('joined', basePct > 0 && addPct > 0);
      bar.parentElement.classList.toggle('full', sparks > 0);
      bar.parentElement.classList.toggle('base-full', baseDraws >= D.GACHA.spark);
      barText.textContent = sparks ? `천장 ${sparks}번${rest ? ` + ${num(rest, 0)}연` : ''}` : `천장까지 ${num(D.GACHA.spark - rest, 0)}연`;
    });
    // "총" right before the number, in the same size and colour as "연" (2026-12-08 requests)
    return h('div', { class: 'gc-total', 'aria-live': 'polite' },
      h('div', { class: 'gc-total-main' }, h('span', { class: 'gc-total-label', text: '총' }), big, h('span', { class: 'gc-total-unit', text: '연' })),
      h('div', { class: 'gc-total-lines' }, line1, line2),
      h('div', { class: 'gc-spark' }, bar, barAdd, barText));
  }

  // Rate picker: equal cells (the presets and a typed rate), name above, rate below. Each preset has a small
  // ×2 button right of its rate: ×2 → ×3 → back to none (2026-12-08 request); it also picks that rate.
  function rateCells() {
    const cells = D.GACHA_RATES.map(r => {
      const val = h('b', { class: 'gc-rate-val', dataset: { val: r.id } });
      // the pick button covers the whole cell; name and rate show through it, the ×2 button sits on top
      const pick = h('button', { type: 'button', class: 'gc-rate-pick', dataset: { rate: r.id }, onclick: () => { g().rate = r.id; changed(); } });
      const mult = h('button', {
        type: 'button', class: 'gc-mult', dataset: { mult: r.id },
        onclick: () => { const m = g().mult[r.id] || 1; if (m >= 3) delete g().mult[r.id]; else g().mult[r.id] = m + 1; g().rate = r.id; changed(); }
      });
      const cell = h('div', { class: 'gc-rate' }, pick,
        h('span', { class: 'gc-rate-name', text: r.label.replace('/', '/' + String.fromCharCode(0x200b)) }), // zero-width space: may wrap after the slash
        // the rate stays centred in the cell; its ×2 hangs off the rate's right edge (2026-12-08 request)
        h('span', { class: 'gc-rate-row' }, h('span', { class: 'gc-rate-mid' }, val, mult)));
      syncs.push(() => {
        const on = g().rate === r.id, m = g().mult[r.id] || 1;
        cell.classList.toggle('on', on);
        pick.setAttribute('aria-pressed', on ? 'true' : 'false');
        pick.setAttribute('aria-label', `${r.label} ${num(presetRate(r))}%`);
        val.textContent = `${num(presetRate(r))}%`;
        mult.textContent = m > 1 ? `×${m}` : '×2';
        mult.classList.toggle('set', m > 1);
        mult.setAttribute('aria-label', `${r.label} 배율 ${m > 1 ? `×${m} 적용 중` : '없음'} (누르면 ${m === 1 ? '×2' : m === 2 ? '×3' : '배율 없음'})`);
      });
      return cell;
    });
    const custom = h('input', {
      class: 'gc-custom-in', type: 'text', inputmode: 'decimal', maxlength: 8, placeholder: '0.0', 'aria-label': '확률 직접 입력 (%)', dataset: { key: 'customRate' }
    });
    custom.addEventListener('focus', () => { if (g().rate !== 'custom') { g().rate = 'custom'; changed(); } });
    custom.addEventListener('input', () => { g().customRate = custom.value.trim(); g().rate = 'custom'; changed(); });
    const wrap = h('label', { class: 'gc-rate gc-custom', dataset: { rate: 'custom' } },
      h('span', { class: 'gc-rate-name', text: '직접' }), h('span', { class: 'gc-rate-val' }, custom, '%'));
    syncs.push(() => {
      const on = g().rate === 'custom';
      wrap.classList.toggle('on', on);
      wrap.classList.toggle('bad', on && rate() === null && g().customRate !== '');
      if (document.activeElement !== custom) custom.value = g().customRate;
    });
    return h('div', { class: 'gc-rates', role: 'group', 'aria-label': '확률' }, cells, wrap);
  }

  // "n장 이상" rows: label, bar, percent.
  function oddsList() {
    const rows = KS.map(k => {
      const fill = h('span', { class: 'gc-odd-fill' });
      const val = h('b', { class: 'gc-odd-val', id: `gcAtLeast${k}` });
      syncs.push(() => {
        const p = rate();
        const c = p === null ? 0 : C.gachaAtLeast(p, g().draws, k);
        fill.style.width = `${c * 100}%`;
        val.textContent = p === null ? '-' : pct(c);
      });
      return h('div', { class: 'gc-odd' + (k === 1 ? ' first' : '') },
        h('span', { class: 'gc-odd-k', text: `${k}장 이상` }), h('span', { class: 'gc-odd-bar' }, fill), val);
    });
    const foot = h('div', { class: 'gc-odds-foot', id: 'gcChanceMore' });
    syncs.push(() => {
      const p = rate();
      foot.classList.toggle('bad', p === null);
      foot.textContent = p === null ? '확률을 0~100 사이로 적어 주세요'
        : `50%까지 ${num(C.drawsForChance(p, 0.5), 0)}연 · 90%까지 ${num(C.drawsForChance(p, 0.9), 0)}연 · 평균 ${num(g().draws * p / 100, 2)}장`;
    });
    return h('div', { class: 'gc-odds', 'aria-live': 'polite' }, rows, foot);
  }

  // Right after the last banner (user, 1.59.2), one banner wide (user, 1.63.0): clears both cards of 가챠 계산기.
  function clearButton() {
    const btn = confirmButton('비우기', '한 번 더', () => {
      app.state.gacha = normalize(null);
      render();
      app.save();
    }, 'btn danger gc-clear');
    btn.title = '가챠 계산 비우기';
    return btn;
  }

  function card(title, ...kids) {
    return h('section', { class: 'gc-card' }, h('h3', { class: 'gc-card-head' }, h('span', { text: title })), kids);
  }

  function render() {
    const host = document.getElementById('calc-gacha');
    if (!host || !app) return;
    syncs = [];
    host.replaceChildren(
      h('h2', { class: 'calc-title' }, h('img', { src: 'img/item-crystal.webp', alt: '' }), h('span', { text: '가챠 계산기' }), h('img', { src: 'img/item-crystal.webp', alt: '' })),
      card('보유 연차',
        h('div', { class: 'gc-holds' },
          holdTile('crystals', '보정석', 'img/item-crystal.webp', '개'),
          holdTile('singles', '단챠', 'img/gacha/ticket-1.webp', '장'),
          holdTile('tens', '10연', 'img/gacha/ticket-10.webp', '장')),
        h('div', { class: 'gc-sub' }, h('span', { class: 'gc-sub-name', text: '앞으로 받을 이벤트' })),
        h('div', { class: 'gc-events' }, D.GACHA_EVENTS.map(eventBanner), clearButton()),
        heldTotal()),
      card('획득 확률',
        rateCells(),
        h('label', { class: 'gc-draws' }, h('span', { class: 'gc-draws-name', text: '뽑기 횟수' }),
          h('span', { class: 'gc-hold-in' }, numberField('draws', '뽑기 횟수'), h('span', { class: 'gc-unit', text: '연' }))),
        oddsList()));
    for (const fn of syncs) fn();
  }

  root.GBF_GACHA = { normalize, mount(appRef) { app = appRef; render(); }, render };
})(globalThis);
