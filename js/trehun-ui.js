// 극성기 drop calculator (treasure hunt math): one result plaque, then two cards laid out like the game's party screen (1.38.0).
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

  // 1.38.0 (user's request: 1.36 tiles were too big, 1.37 looked the same as the old form): laid out like the game's party
  // screen. 고전장 is one strip of buttons; 트헌 / 물방울 / 단버프 / 아티팩트 are four icon cards; 메인 무기 / 소환석 / 프렌석 /
  // 엣셀 / 캐릭터 are picture slots, D-비이 / 리베르 are on-off slots. Pressing a card or a slot opens a small picker right under
  // it (two presses, like a drop-down); it floats over the page, so nothing moves.
  const NONE = 'X';
  let pop = null, popFor = null, popFill = null;

  function closePop() {
    if (!pop) return;
    pop.remove();
    popFor.setAttribute('aria-expanded', 'false');
    pop = popFor = popFill = null;
  }

  // groupsOf() -> [{ label?, cols, options: [{v, text, sub?, img?}], get, set, keep? }] — keep: stays open after a pick (물방울 배율)
  function openPop(anchor, title, groupsOf) {
    if (popFor === anchor) { closePop(); return; }
    closePop();
    const host = document.getElementById('calc-trehun');
    pop = h('div', { class: 'tc-pop', role: 'dialog', 'aria-label': title });
    popFor = anchor;
    popFill = () => pop.replaceChildren(h('div', { class: 'tc-pop-title', text: title }), ...groupsOf().map(g => h('div', { class: 'tc-pop-group' },
      g.label ? h('div', { class: 'tc-pop-label', text: g.label }) : null,
      h('div', { class: 'tc-pop-grid', style: `--cols:${g.cols}` }, g.options.map(o => h('button', {
        type: 'button', class: 'tc-opt' + (o.img ? ' img' : ''), dataset: { v: String(o.v) }, 'aria-pressed': String(String(g.get()) === String(o.v)),
        onclick: () => { g.set(o.v); changed(); if (g.keep) popFill(); else { closePop(); anchor.focus(); } }
      }, ...(o.img // a picture option: name over its %, so a long name gets the whole width
        ? [h('img', { src: o.img, alt: '' }), h('span', { class: 'tc-opt-txt' }, h('span', { class: 'tc-opt-main', text: o.text }), o.sub ? h('span', { class: 'tc-opt-sub', text: o.sub }) : null)]
        : [h('span', { class: 'tc-opt-main', text: o.text }), o.sub ? h('span', { class: 'tc-opt-sub', text: o.sub }) : null])))))));
    popFill();
    host.append(pop);
    anchor.setAttribute('aria-expanded', 'true');
    const hr = host.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    const w = Math.min(hr.width, 300);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(0, Math.min(hr.width - w, ar.left - hr.left + ar.width / 2 - w / 2)) + 'px';
    pop.style.top = (ar.bottom - hr.top + 4) + 'px';
    (pop.querySelector('.tc-opt[aria-pressed="true"]') || pop.querySelector('.tc-opt'))?.focus({ preventScroll: true });
  }

  // Buff card: icon, name, the chosen level and % (opens the level picker).
  function buff(key, name, icon, text, groups) {
    const val = h('b', { class: 'tc-buff-val' });
    const btn = h('button', { type: 'button', class: 'tc-buff', dataset: { key }, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => openPop(btn, name, groups) },
      h('img', { class: 'tc-buff-ico', src: icon, alt: '' }),
      h('span', { class: 'tc-buff-text' }, h('span', { class: 'tc-buff-name', text: name }), val),
      h('span', { class: 'tc-caret', 'aria-hidden': 'true', text: '▾' }));
    syncs.push(() => { val.textContent = text(); });
    return btn;
  }

  // Party slot: caption, framed picture with its % on the corner, the chosen name under it.
  function slot(key, caption, info, groups) {
    const pic = h('span', { class: 'tc-slot-pic' }), pct = h('span', { class: 'tc-slot-pct' }), name = h('span', { class: 'tc-slot-name' });
    const toggle = typeof groups !== 'function';
    const btn = h('button', {
      type: 'button', class: 'tc-slot', dataset: { key },
      ...(toggle ? { 'aria-pressed': 'false' } : { 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }),
      onclick: () => { if (toggle) { s()[key] = !s()[key]; changed(); } else openPop(btn, caption, groups); }
    }, h('span', { class: 'tc-slot-cap', text: caption }), h('span', { class: 'tc-slot-frame' }, pic, pct), name);
    syncs.push(() => {
      const i = info();
      btn.title = `${caption}: ${i.name}`;
      btn.classList.toggle('empty', !i.on);
      if (toggle) btn.setAttribute('aria-pressed', String(!!i.on));
      if (pic.firstChild?.getAttribute?.('src') !== i.img) pic.replaceChildren(i.img ? h('img', { src: i.img, alt: '' }) : NONE);
      pct.textContent = i.on ? i.pct : '';
      name.textContent = i.short || i.name;
    });
    return btn;
  }

  function card(title, total, ...kids) {
    const head = h('h3', { class: 'gc-card-head tc-card-head' }, h('span', { text: title }));
    if (total) {
      const t = h('span', { class: 'tc-total' });
      syncs.push(() => { t.textContent = total(); });
      head.append(t);
    }
    return h('section', { class: 'gc-card tc-card' }, head, kids);
  }

  function form() {
    const mul = () => Number(s().tearsMul) || 1;
    const lv = (n, pctOf) => Array.from({ length: n + 1 }, (_, v) => ({ v, text: v ? `Lv${v}` : NONE, sub: v ? pctOf(v) : '' }));
    const keyGroup = (key, options, cols, extra) => Object.assign({ cols, options, get: () => s()[key], set: v => { s()[key] = v; } }, extra);
    const strip = h('div', { class: 'tc-strip', role: 'group', 'aria-label': '고전장 HELL', dataset: { key: 'boxBase' } }, D.BOX_PRESETS.map(p => {
      const b = h('button', { type: 'button', class: 'tc-hell', dataset: { v: String(p.v) }, title: `${p.label} 상자 ${num(p.v)}%`, onclick: () => { s().boxBase = p.v; changed(); } },
        h('span', { class: 'tc-hell-name', text: p.label }), h('span', { class: 'tc-hell-rate', text: `${num(p.v)}%` }));
      syncs.push(() => b.setAttribute('aria-pressed', String(Number(s().boxBase) === p.v)));
      return b;
    }));
    const listed = list => list.map(o => ({ v: o.id, text: o.v ? o.label : NONE, sub: o.v ? `${o.v}%` : '', img: o.img }));
    const pick = (list, key) => { const o = C.findOption(list, s()[key]); return { on: !!o.v, img: o.img || '', pct: `${o.v}%`, name: o.v ? o.label : NONE }; };
    const ESSEL = [{ v: 0, text: NONE, name: NONE }, { v: 5, text: '엣셀 4돌', sub: '5%', img: D.PARTY_IMG.essel }, { v: 10, text: '최종 엣셀', sub: '10%', img: D.PARTY_IMG.essel }];
    const CHARA = [{ v: 'none', text: NONE }, { v: 'richard', text: 'SR 리처드', sub: '1%', img: D.PARTY_IMG.richard }, { v: 'minic', text: '미믹베리', sub: '3%', img: D.PARTY_IMG.minic }];
    const charaV = () => s().minic ? 'minic' : s().richard ? 'richard' : 'none';
    return [
      card('퀘스트·버프', null,
        h('div', { class: 'tc-sub-head' }, h('span', { text: '고전장' }), h('small', { text: '상자 드롭률' })),
        strip,
        h('div', { class: 'tc-buffs' },
          buff('trehun', '트헌', 'img/glossary/treasure-hunt.webp', () => s().trehun ? `Lv${s().trehun} · ${D.TREHUN_LEVELS[s().trehun]}%` : NONE,
            () => [keyGroup('trehun', lv(D.TREHUN_LEVELS.length - 1, v => `${D.TREHUN_LEVELS[v]}%`), 4)]),
          buff('tears', '물방울', 'img/glossary/journey-drop.webp', () => s().tears ? `Lv${s().tears} · ${num(D.TEARS[s().tears].rate * mul())}%${mul() > 1 ? ` (${mul()}배)` : ''}` : NONE,
            () => [keyGroup('tears', lv(D.TEARS.length - 1, v => `${num(D.TEARS[v].rate * mul())}%${D.TEARS[v].premium ? ' 패스' : ''}`), 3, { label: '레벨' }),
              keyGroup('tearsMul', [1, 2, 3, 4].map(v => ({ v, text: v === 1 ? '기본' : `${v}배` })), 4, { label: '배율', keep: true })]),
          buff('crew', '단버프', 'img/glossary/crew.webp', () => s().crew ? `풍향계 ${s().crew}%` : NONE,
            () => [keyGroup('crew', [0, 10, 15, 20].map(v => ({ v, text: v ? `${v}%` : NONE })), 4)]),
          buff('artifact', '아티팩트', 'img/item-artifact.webp', () => s().artifact ? `Lv${s().artifact} · ${num(s().artifact * 0.5)}%` : NONE,
            () => [keyGroup('artifact', lv(5, v => `${num(v * 0.5)}%`), 3)]))),
      card('파티', () => `합계 +${num(C.round4(C.calcDrop(s(), D).slots.gear))}%`,
        h('div', { class: 'tc-slots three' },
          slot('weapon', '메인 무기', () => pick(D.WEAPONS, 'weapon'), () => [keyGroup('weapon', listed(D.WEAPONS), 1)]),
          slot('myStone', '소환석', () => pick(D.MY_STONES, 'myStone'), () => [keyGroup('myStone', listed(D.MY_STONES), 2)]),
          slot('friendStone', '프렌석', () => pick(D.FRIEND_STONES, 'friendStone'), () => [keyGroup('friendStone', listed(D.FRIEND_STONES), 2)])),
        h('div', { class: 'tc-slots four' },
          slot('essel', '엣셀', () => { const e = ESSEL.find(x => x.v === Number(s().essel)) || ESSEL[0]; return { on: !!e.v, img: e.img || '', pct: e.sub, name: e.text }; },
            () => [{ cols: 1, options: ESSEL, get: () => Number(s().essel) || 0, set: v => { s().essel = v; } }]),
          slot('chara', '캐릭터', () => { const c = CHARA.find(x => x.v === charaV()); return { on: c.v !== 'none', img: c.img || '', pct: c.sub, name: c.text }; },
            () => [{ cols: 1, options: CHARA, get: charaV, set: v => { s().richard = v === 'richard'; s().minic = v === 'minic'; } }]),
          slot('dbee', '기타', () => ({ on: !!s().dbee, img: D.PARTY_IMG.dbee, pct: '3%', name: 'D-비이' }), null),
          slot('book', '기타', () => ({ on: !!s().book, img: D.PARTY_IMG.book, pct: '3%', name: '리베르 이니티스', short: '리베르' }), null)))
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
    closePop();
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
    mount(appRef) {
      app = appRef;
      document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !popFor.contains(e.target)) closePop(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && pop) { const a = popFor; closePop(); a.focus(); } });
      render();
    },
    render,
    fit() { fitShard(); }
  };
})(globalThis);
