// 극성기 drop calculator (treasure hunt math): one result plaque, then two cards of choice tiles (1.36.0).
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

  // 1.36.0 redesign (user's request: the old label + drop-down form looked copied from the reference site). Dark cards like
  // the 가챠 계산기; every choice is a tile you can see at once (picture or level, its % under it); each row's head line shows
  // the chosen name and its bonus. Tiles only recolour when picked and the head line has a fixed height, so nothing moves.
  const NONE = 'X';
  const plus = v => '+' + num(C.round4(v)) + '%';

  // A group of tiles bound to one value. option: {v, main | img (+badge), sub (text or () => text), name, mark}
  function tiles(key, label, options, get, set, cls) {
    const subs = [];
    const btns = options.map(o => {
      const sub = h('span', { class: 'tc-sub' });
      if (o.sub !== undefined) subs.push(() => { sub.textContent = typeof o.sub === 'function' ? o.sub() : o.sub; });
      return h('button', {
        type: 'button', class: 'tc-tile' + (o.img ? ' pic' : ''), dataset: { v: String(o.v) }, title: o.name || o.main || '',
        'aria-pressed': 'false', onclick: () => { set(o.v); changed(); }
      },
      o.img ? h('span', { class: 'tc-pic' }, h('img', { src: o.img, alt: '' }), o.badge ? h('span', { class: 'tc-badge', text: o.badge }) : null)
        : h('span', { class: 'tc-main', text: o.main }),
      o.sub !== undefined ? sub : null,
      o.mark ? h('span', { class: 'tc-mark', text: o.mark }) : null);
    });
    syncs.push(() => {
      const cur = String(get());
      for (const btn of btns) btn.setAttribute('aria-pressed', String(btn.dataset.v === cur));
      for (const fn of subs) fn();
    });
    return h('div', { class: 'tc-tiles' + (cls ? ' ' + cls : ''), role: 'group', 'aria-label': label, dataset: { key } }, btns);
  }
  const keyTiles = (key, label, options, cls, toValue = v => v) => tiles(key, label, options, () => s()[key], v => { s()[key] = toValue(v); }, cls);

  // On/off tile with a picture (D-비이, 리베르 이니티스).
  function toggle(key, name, img, label, pctText) {
    const btn = h('button', { type: 'button', class: 'tc-tile pic', title: name, dataset: { key }, 'aria-pressed': 'false', onclick: () => { s()[key] = !s()[key]; changed(); } },
      h('span', { class: 'tc-pic' }, h('img', { src: img, alt: '' })),
      h('span', { class: 'tc-txt' }, h('span', { class: 'tc-main', text: label }), h('span', { class: 'tc-sub', text: pctText })));
    syncs.push(() => btn.setAttribute('aria-pressed', String(!!s()[key])));
    return btn;
  }

  // One row: label, chosen name and its bonus on the head line, then the tiles.
  function row(label, info, ...controls) {
    const pick = h('span', { class: 'tc-pick' }), val = h('b', { class: 'tc-val' });
    syncs.push(() => { const i = info(); pick.textContent = i.pick; val.textContent = i.val; val.classList.toggle('zero', !!i.zero); });
    return h('div', { class: 'tc-row' }, h('div', { class: 'tc-head' }, h('span', { class: 'form-label', text: label }), pick, val), ...controls);
  }
  const bonus = (pick, v) => ({ pick: v ? pick : NONE, val: plus(v), zero: !v });

  function card(title, total, ...rows) {
    const head = h('h3', { class: 'gc-card-head tc-card-head' }, h('span', { text: title }));
    if (total) {
      const t = h('span', { class: 'tc-total' });
      syncs.push(() => { t.textContent = total(); });
      head.append(t);
    }
    return h('section', { class: 'gc-card tc-card' }, head, rows);
  }

  // Short mark on a stone picture: 4돌 / 3돌 / 노돌 / 서브.
  const badgeOf = label => (label.match(/\d돌|노돌|서브/) || [''])[0];
  const stoneTiles = (key, label, list) => keyTiles(key, label, list.map(o => o.v
    ? { v: o.id, img: o.img, badge: badgeOf(o.label), sub: `${o.v}%`, name: o.label }
    : { v: o.id, main: NONE, sub: '', name: NONE }), 'tc-wide');

  function form() {
    const tears = () => D.TEARS[s().tears] || D.TEARS[0];
    const mul = () => Number(s().tearsMul) || 1;
    const charaV = () => s().minic ? 'minic' : s().richard ? 'richard' : 'none';
    const r = () => C.calcDrop(s(), D);
    const opt = (list, id) => C.findOption(list, id);
    return [
      card('퀘스트·버프', null,
        row('고전장', () => { const p = D.BOX_PRESETS.find(x => x.v === Number(s().boxBase)) || {}; return { pick: p.label || '', val: `상자 ${num(Number(s().boxBase))}%` }; },
          keyTiles('boxBase', '고전장 HELL', D.BOX_PRESETS.map(p => ({ v: p.v, main: p.label, sub: `${num(p.v)}%`, name: `${p.label} 상자 ${num(p.v)}%` })), 'tc-six', Number)),
        row('트헌', () => bonus(`Lv${s().trehun}`, D.TREHUN_LEVELS[s().trehun] || 0),
          keyTiles('trehun', '트레저 헌트 레벨', D.TREHUN_LEVELS.map((v, lv) => ({ v: lv, main: lv ? `Lv${lv}` : NONE, sub: lv ? `${v}%` : '' })), 'tc-lv', Number)),
        row('물방울', () => bonus(`Lv${s().tears}${mul() > 1 ? ` · ${mul()}배` : ''}`, tears().rate * mul()),
          keyTiles('tears', '물방울 레벨', D.TEARS.map((t, lv) => ({ v: lv, main: lv ? `Lv${lv}` : NONE, sub: () => lv ? `${num(t.rate * mul())}%` : '', mark: t.premium ? '패스' : '', name: t.premium ? `Lv${lv} (프리미엄 패스)` : '' })), 'tc-six', Number),
          keyTiles('tearsMul', '물방울 배율', [1, 2, 3, 4].map(v => ({ v, main: v === 1 ? '기본' : `${v}배` })), 'tc-seg', Number)),
        row('단버프', () => bonus('풍향계', Number(s().crew) || 0),
          keyTiles('crew', '단버프', [0, 10, 15, 20].map(v => ({ v, main: v ? `${v}%` : NONE })), 'tc-seg', Number))),
      card('파티', () => `합계 ${plus(r().slots.gear)}`,
        row('캐릭터', () => {
          const e = Number(s().essel) || 0, c = s().minic ? 3 : s().richard ? 1 : 0;
          const names = [e === 10 ? '최종 엣셀' : e ? '엣셀 4돌' : '', c === 3 ? '미믹베리' : c ? '리처드' : ''].filter(Boolean);
          return { pick: names.join(' + ') || NONE, val: plus(e + c), zero: !(e + c) };
        }, h('div', { class: 'tc-pair' },
          h('div', null, h('span', { class: 'tc-cap', text: '엣셀' }), keyTiles('essel', '엣셀', [{ v: 0, main: NONE, sub: '', name: `엣셀 ${NONE}` }, { v: 5, img: D.PARTY_IMG.essel, badge: '4돌', sub: '5%', name: '엣셀 4돌' }, { v: 10, img: D.PARTY_IMG.essel, badge: '최종', sub: '10%', name: '최종 엣셀' }], 'tc-three', Number)),
          h('div', null, h('span', { class: 'tc-cap', text: '리처드 · 미믹베리' }), tiles('chara', '리처드 / 미믹베리', [{ v: 'none', main: NONE, sub: '', name: NONE }, { v: 'richard', img: D.PARTY_IMG.richard, sub: '1%', name: '리처드' }, { v: 'minic', img: D.PARTY_IMG.minic, sub: '3%', name: '미믹베리' }],
            charaV, v => { s().richard = v === 'richard'; s().minic = v === 'minic'; }, 'tc-three')))),
        row('아티팩트', () => bonus(`Lv${s().artifact}`, (Number(s().artifact) || 0) * 0.5),
          keyTiles('artifact', '아티팩트', [0, 1, 2, 3, 4, 5].map(v => ({ v, main: v ? `Lv${v}` : NONE, sub: v ? `${num(v * 0.5)}%` : '' })), 'tc-six', Number)),
        row('메인 무기', () => { const w = opt(D.WEAPONS, s().weapon); return bonus(w.label, w.v); },
          keyTiles('weapon', '메인 무기', D.WEAPONS.map(w => w.v ? { v: w.id, img: w.img, sub: `${w.v}%`, name: w.label } : { v: w.id, main: NONE, sub: '', name: NONE }), 'tc-wide')),
        row('소환석', () => { const o = opt(D.MY_STONES, s().myStone); return bonus(o.label, o.v); }, stoneTiles('myStone', '소환석', D.MY_STONES)),
        row('프렌석', () => { const o = opt(D.FRIEND_STONES, s().friendStone); return bonus(o.label, o.v); }, stoneTiles('friendStone', '프렌석', D.FRIEND_STONES)),
        row('기타', () => { const names = [s().dbee ? 'D-비이' : '', s().book ? '리베르 이니티스' : ''].filter(Boolean); return bonus(names.join(' + '), names.length * 3); },
          h('div', { class: 'tc-tiles tc-two', role: 'group', 'aria-label': '기타' },
            toggle('dbee', 'D-비이 3%', D.PARTY_IMG.dbee, 'D-비이', '3%'), toggle('book', '리베르 이니티스 3%', D.PARTY_IMG.book, '리베르 이니티스', '3%'))))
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
