// 극성기 drop calculator (treasure hunt math): one result plaque, then two compact cards of one-line rows (1.37.0).
(function (root) {
  const { h, num, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  let app = null;
  let syncs = [];
  let resultEl = null;
  let fitShard = () => {};

  function s() { return app.state.trehun; }

  function changed() {
    app.save();
    for (const fn of syncs) fn();
    renderResult();
  }

  // 1.37.0 (user's request): the 1.36 tile cards took too much room, so it is one compact line per item again, but in dark
  // cards like the 가챠 계산기 with controls that fit each kind of value: levels are − / + steppers (Lv · %), short sets are
  // small buttons, long lists are drop-downs with the chosen picture, D-비이 / 리베르 이니티스 are picture chips. The 파티
  // card shows its total. Every control keeps its size when values change, so nothing moves.
  const NONE = 'X';

  // A drop-down bound to one saved value. options: [{v, text}] or a function returning them (for live labels).
  function select(key, options, label, toValue) {
    const el = h('select', { class: 'in tc-select', 'aria-label': label, dataset: { key } });
    el.addEventListener('change', () => { s()[key] = toValue ? toValue(el.value) : el.value; changed(); });
    syncs.push(() => {
      const list = typeof options === 'function' ? options() : options;
      if (typeof options === 'function' || !el.options.length) el.replaceChildren(...list.map(o => h('option', { value: String(o.v), text: o.text })));
      el.value = String(s()[key]);
    });
    return el;
  }

  // Fixed-size picture of the chosen option in front of a drop-down (empty frame for X, so nothing moves).
  function pictured(selectEl, imgOf) {
    const pic = h('span', { class: 'tc-pic', 'aria-hidden': 'true' });
    syncs.push(() => {
      const src = imgOf(selectEl.value);
      if (!src) { pic.replaceChildren(); return; }
      if (pic.firstChild?.getAttribute('src') !== src) pic.replaceChildren(h('img', { src, alt: '' }));
    });
    return h('span', { class: 'tc-picsel' }, pic, selectEl);
  }

  // − value + for a level (0 = X).
  function stepper(key, max, label, text) {
    const out = h('output', { class: 'tc-step-val' });
    const step = d => { s()[key] = Math.max(0, Math.min(max, (Number(s()[key]) || 0) + d)); changed(); };
    const minus = h('button', { type: 'button', class: 'tc-step-btn', 'aria-label': label + ' 내리기', text: '−', onclick: () => step(-1) });
    const plus = h('button', { type: 'button', class: 'tc-step-btn', 'aria-label': label + ' 올리기', text: '+', onclick: () => step(1) });
    syncs.push(() => { const v = Number(s()[key]) || 0; out.textContent = text(v); minus.disabled = v <= 0; plus.disabled = v >= max; });
    return h('span', { class: 'tc-step', role: 'group', 'aria-label': label, dataset: { key } }, minus, out, plus);
  }

  // A few short choices as one row of small buttons.
  function pills(key, values, label, text) {
    const btns = values.map(v => h('button', { type: 'button', class: 'tc-pill', dataset: { v: String(v) }, text: text(v), onclick: () => { s()[key] = v; changed(); } }));
    syncs.push(() => { for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.v === String(s()[key]))); });
    return h('span', { class: 'tc-pills', role: 'group', 'aria-label': label, dataset: { key } }, btns);
  }

  // On/off chip with a picture (D-비이, 리베르 이니티스).
  function chip(key, text, img) {
    const btn = h('button', { type: 'button', class: 'tc-chip', dataset: { key }, 'aria-pressed': 'false', onclick: () => { s()[key] = !s()[key]; changed(); } },
      h('img', { src: img, alt: '' }), h('span', { text }));
    syncs.push(() => btn.setAttribute('aria-pressed', String(!!s()[key])));
    return btn;
  }

  function row(label, ...controls) {
    return h('div', { class: 'tc-line' }, h('span', { class: 'form-label', text: label }), h('div', { class: 'tc-ctrl' }, controls));
  }

  function card(title, total, ...rows) {
    const head = h('h3', { class: 'gc-card-head tc-card-head' }, h('span', { text: title }));
    if (total) {
      const t = h('span', { class: 'tc-total' });
      syncs.push(() => { t.textContent = total(); });
      head.append(t);
    }
    return h('section', { class: 'gc-card tc-card' }, head, h('div', { class: 'tc-rows' }, rows));
  }

  function form() {
    const numberValue = v => Number(v);
    const mul = () => Number(s().tearsMul) || 1;
    const charaSelect = h('select', { class: 'in tc-select', 'aria-label': 'SR 리처드 / 미믹베리', dataset: { key: 'chara' } },
      h('option', { value: 'none', text: NONE }), h('option', { value: 'richard', text: 'SR 리처드 1%' }), h('option', { value: 'minic', text: '미믹베리 3%' }));
    charaSelect.addEventListener('change', () => { s().richard = charaSelect.value === 'richard'; s().minic = charaSelect.value === 'minic'; changed(); });
    syncs.push(() => { charaSelect.value = s().minic ? 'minic' : s().richard ? 'richard' : 'none'; });
    const listed = list => list.map(o => ({ v: o.id, text: o.v ? `${o.label} ${o.v}%` : NONE }));
    return [
      card('퀘스트·버프', null,
        row('고전장', select('boxBase', D.BOX_PRESETS.map(p => ({ v: p.v, text: `${p.label} · 상자 ${num(p.v)}%` })), '고전장 HELL', numberValue)),
        row('트헌', stepper('trehun', D.TREHUN_LEVELS.length - 1, '트헌', v => v ? `Lv${v} · ${D.TREHUN_LEVELS[v]}%` : NONE)),
        row('물방울',
          stepper('tears', D.TEARS.length - 1, '물방울', v => v ? `Lv${v} · ${num(D.TEARS[v].rate * mul())}%${D.TEARS[v].premium ? ' 패스' : ''}` : NONE),
          select('tearsMul', [1, 2, 3, 4].map(v => ({ v, text: v === 1 ? '기본' : `${v}배` })), '물방울 배율', numberValue)),
        row('단버프', pills('crew', [0, 10, 15, 20], '단버프', v => v ? `${v}%` : NONE))),
      card('파티', () => `합계 +${num(C.round4(C.calcDrop(s(), D).slots.gear))}%`,
        row('캐릭터', h('span', { class: 'tc-pair' },
          pictured(select('essel', [{ v: 0, text: `엣셀 ${NONE}` }, { v: 5, text: '엣셀 4돌 5%' }, { v: 10, text: '최종 엣셀 10%' }], '엣셀', numberValue), v => v !== '0' ? D.PARTY_IMG.essel : ''),
          pictured(charaSelect, v => D.PARTY_IMG[v] || ''))),
        row('아티팩트', stepper('artifact', 5, '아티팩트', v => v ? `Lv${v} · ${num(v * 0.5)}%` : NONE)),
        row('메인 무기', pictured(select('weapon', listed(D.WEAPONS), '메인 무기'), v => C.findOption(D.WEAPONS, v).img || '')),
        row('소환석', pictured(select('myStone', listed(D.MY_STONES), '소환석'), v => C.findOption(D.MY_STONES, v).img || '')),
        row('프렌석', pictured(select('friendStone', listed(D.FRIEND_STONES), '프렌석'), v => C.findOption(D.FRIEND_STONES, v).img || '')),
        row('기타', h('span', { class: 'tc-chips' }, chip('dbee', 'D-비이 3%', D.PARTY_IMG.dbee), chip('book', '리베르 이니티스 3%', D.PARTY_IMG.book))))
    ];
  }

  function pct(n) { return num(C.round4(n)) + '%'; }

  // Sentence with the numbers picked out in bold.
  function line(parts) {
    return h('p', null, parts.map((p, i) => i % 2 ? h('b', { class: 'em', text: p }) : p));
  }

  function shardInfo() {
    const S = D.STELLAR;
    const first = line(['은 기본 ', `${S.gachaBoxes}개`, ' / 고전장 박스 ', `${S.oldBoxes}개`, ' / 갈갈하면 ', `${S.grind}개`, '를 얻어요.']);
    first.prepend(h('img', { class: 'shard-ico', src: 'img/item-stellar.jpg', alt: '극성기 파편' }));
    const second = line(['최종 ', `${S.final}개`, ' + 쬐종 ', `${S.beyond}개`, ' + 각성 ', `${S.awaken}개`, ' = 총합 ', `${S.final + S.beyond + S.awaken}개`, '가 필요해요.']);
    const box = h('div', { class: 'shard-info' }, first, second);
    // Each sentence stays on one line: shrink the text (both lines alike) until the longer one fits.
    // Text width grows in step with font size, so one measure gives the size; re-running it changes nothing.
    const fit = () => {
      const width = box.clientWidth - 18;
      if (width <= 0) return;
      const current = parseFloat(getComputedStyle(box).fontSize) || 13;
      const widestAt13 = Math.max(first.scrollWidth, second.scrollWidth) * 13 / current;
      const size = widestAt13 > width ? Math.max(8, Math.floor(13 * width / widestAt13 * 10) / 10) : 13;
      if (size !== current) box.style.fontSize = size + 'px';
    };
    if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(box);
    fitShard = fit;
    return box;
  }

  function renderResult() {
    if (!resultEl) return;
    const r = C.calcDrop(s(), D);
    const runs = r.itemSure ? '매번 나와요' : isFinite(r.itemRuns) ? `평균 ${num(r.itemRuns, r.itemRuns < 10 ? 2 : 1)}회에 1개` : '나오지 않아요';
    resultEl.replaceChildren(
      // "평균 N회에 1개" large, "(드롭률 N%)" small beside it.
      h('div', { class: 'res-top' },
        h('b', { class: 'res-big' + (r.itemSure ? ' sure' : ''), id: 'resItemRuns', text: runs }),
        h('span', { class: 'res-rate' }, '(', h('span', { class: 'res-label', text: '드롭률 ' }), h('span', { id: 'resItem', text: pct(r.item) }), ')')),
      h('div', { class: 'res-mult' + (r.isCapped ? ' capped' : ''), id: 'resTotal' },
        h('span', { class: 'mult-bar', style: `width:${Math.min(100, r.capped / C.TOTAL_CAP * 100)}%` }),
        // The cap stays at 300%; anything above it is shown as the overflow.
        h('span', { class: 'mult-text', text: r.total > C.TOTAL_CAP
          ? `드롭 배율 ${num(r.total, 2)}% → 300% (${num(r.total - C.TOTAL_CAP, 2)}% 초과)`
          : `드롭 배율 ${pct(r.capped)}${r.isCapped ? ' (상한)' : ' / 300%'}` })));
  }
  function render() {
    const host = document.getElementById('calc-trehun');
    if (!host || !app) return;
    syncs = [];
    resultEl = h('div', { class: 'result', id: 'trehunResult', 'aria-live': 'polite' });
    host.replaceChildren(resultEl, shardInfo(), ...form(),
      h('div', { class: 'footer' }, confirmButton('처음 값으로', '한 번 더 누르면 초기화', () => {
        app.state.trehun = Object.assign({}, D.TREHUN_DEFAULTS);
        changed();
      })),
      h('p', { class: 'note', text: '참고 사이트 : liliel.web.fc2.com' }));
    for (const fn of syncs) fn();
    renderResult();
  }

  root.GBF_TREHUN = {
    mount(appRef) { app = appRef; render(); },
    render,
    fit() { fitShard(); }
  };
})(globalThis);
