// 월간교환 tab: weekly caps on top, then the monthly exchange checklist (one compact row per shop, one chip per item).
(function (root) {
  const { h, toast, num, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  let app = null;
  let editing = false;

  function m() { return app.state.monthly; }

  function commit() {
    app.save();
    render();
  }

  function setProgress(id, value) {
    const progress = m().progress;
    if (value > 0) progress[id] = value; else delete progress[id];
  }

  function kindOf(i) { return D.KINDS[i.kind] && i.kind !== 'other' ? i.kind : 'other'; }

  function itemIcon(kind) {
    const img = D.KINDS[kind] && D.KINDS[kind].img;
    return img ? h('img', { class: 'item-ico', src: img, alt: '' }) : h('i', { class: 'item-ico other' });
  }

  // One total: [icon] 1/2 in its own cell. An invisible copy of the largest value keeps the width fixed,
  // so the numbers never move when they change.
  function stockEl(img, cur, total, kind, title) {
    return h('span', { class: 'stock' + (kind ? ` kind-${kind}` : ''), title },
      img ? h('img', { class: 'item-ico', src: img, alt: '' }) : h('i', { class: 'item-ico other' }),
      h('span', { class: 'stock-val' },
        h('span', { class: 'stock-cur' },
          h('b', { class: 'stock-num', dataset: { kind: kind || '' }, text: num(cur, 0) }),
          h('small', { text: `/${num(total, 0)}` })),
        h('span', { class: 'stock-ghost', 'aria-hidden': 'true' },
          h('b', { text: num(total, 0) }), h('small', { text: `/${num(total, 0)}` }))));
  }

  // Summary box shared by 주간 and 월간: rows of equal cells with the totals (1.67.0: 월간 has two rows, 3 + 4) and, in the same box, the countdown —
  // at the right on wide panels, on its own centered line under the totals on narrow ones.
  function summaryBox(rows, now, next, leftId, atId, cls) {
    const p = C.jstParts(next);
    return h('div', { class: 'status' + (cls ? ' ' + cls : '') },
      h('div', { class: 'status-left' }, rows.map(stocks => h('div', { class: 'stock-row' }, stocks))),
      h('div', { class: 'status-reset', title: `다음 리셋 ${p.month}월 ${p.day}일(${WEEKDAYS[p.weekday]}) 05:00` },
        h('span', { class: 'reset-line' }, h('small', { text: '리셋까지 ' }), h('b', { id: leftId, text: C.formatLeft(next - now).replace(' 남음', '') })),
        h('small', { class: 'reset-at', id: atId, text: `${p.month}/${p.day}(${WEEKDAYS[p.weekday]}) 05:00` })));
  }

  function statusBar(groups) {
    const now = new Date();
    const { left, total } = C.remaining(groups);
    return summaryBox([['gold', 'half', 'seed'], ['quartz', 'armilla', 'ticket', 'bonus']].map(row => row.map(kind =>
      stockEl(D.KINDS[kind].img, total[kind] - left[kind], total[kind], kind, `${D.KINDS[kind].full} · 이번 달 교환한 수량`))),
    now, C.nextReset(now), 'resetLeft', 'resetAt');
  }

  function weeklyBar() {
    const now = new Date();
    return summaryBox([D.WEEKLY.map(x => {
      const qty = weeklyQty(x);
      return stockEl(x.img, w().done[x.id] ? qty : 0, qty, 'w-' + x.id, `${x.name} · 이번 주`);
    })], now, C.nextWeeklyReset(now), 'weekLeft', 'weekAt', 'status-week');
  }

  // ---- Weekly caps: one row in the same look as the monthly shops ----
  function w() { return app.state.weekly; }
  function weeklyQty(x) { return x.up && w().opts[x.up.key] ? x.up.qty : x.qty; }

  function weeklyRow() {
    const doneCount = D.WEEKLY.filter(x => w().done[x.id]).length;
    const allDone = doneCount === D.WEEKLY.length;
    const toggleAll = () => { for (const x of D.WEEKLY) { if (allDone) delete w().done[x.id]; else w().done[x.id] = true; } commit(); };
    const items = D.WEEKLY.map(x => {
      const done = !!w().done[x.id];
      const qty = weeklyQty(x);
      const chipEl = h('button', {
        type: 'button', class: 'chip-item has-label' + (done ? ' done' : ''), title: x.tip, dataset: { week: x.id },
        'aria-pressed': done ? 'true' : 'false', 'aria-label': `${x.name} ${num(qty, 0)} ${done ? '완료' : '진행 전'}`,
        onclick: () => { if (done) delete w().done[x.id]; else w().done[x.id] = true; commit(); }
      }, h('span', { class: 'chip-label', text: x.name }), h('span', { class: 'ico-wrap' }, h('img', { class: 'item-ico', src: x.img, alt: '' })),
        h('span', { class: 'chip-qty', text: `×${num(qty, 0)}` }));
      if (!x.up) return chipEl;
      const on = !!w().opts[x.up.key];
      return h('span', { class: 'chip-pair' }, chipEl, h('button', {
        type: 'button', class: 'chip-opt' + (on ? ' on' : ''), dataset: { opt: x.up.key }, 'aria-pressed': on ? 'true' : 'false',
        title: x.tip, onclick: () => { w().opts[x.up.key] = !on; commit(); }
      }, h('span', { class: 'opt-box', 'aria-hidden': 'true' }), x.up.label));
    });
    return h('section', { class: 'weekly shop' + (allDone ? ' all-done' : ''), dataset: { group: 'weekly' } },
      thumb({ name: '주간 교환', img: 'img/shop-weekly.webp' }, toggleAll, allDone ? '눌러서 이번 주 체크 모두 해제' : '눌러서 이번 주 모두 완료로 체크'),
      h('div', { class: 'shop-body' },
        h('div', { class: 'shop-title' },
          h('b', { text: '이번 주' }),
          h('span', { class: 'count' + (allDone ? ' done' : ''), text: `${doneCount}/${D.WEEKLY.length}` })),
        h('div', { class: 'chips' }, items)));
  }

  function chip(i) {
    if (i.check) return checkChip(i);
    const kind = kindOf(i);
    const qtyText = `×${num(i.perKind ? i.perQty : i.qty, 0)}`;
    const tip = `${i.name} ${num(i.qty, 0)}개${i.cost ? ' · ' + i.cost : ''}`;
    return h('button', {
      type: 'button', class: `chip-item kind-${kind}` + (i.label ? ' has-label' : '') + (i.complete ? ' done' : ''), title: tip,
      'aria-pressed': i.complete ? 'true' : 'false', 'aria-label': `${i.name} ${num(i.qty, 0)}개 ${i.complete ? '교환함' : '교환 전'}`,
      dataset: { id: i.id },
      onclick: () => { setProgress(i.id, i.complete ? 0 : 1); commit(); }
    }, i.label ? h('span', { class: 'chip-label', text: i.label }) : null,
      i.label ? h('span', { class: 'ico-wrap' }, itemIcon(kind)) : itemIcon(kind),
      kind === 'other' ? h('span', { class: 'chip-name', text: i.name }) : null, h('span', { class: 'chip-qty', text: qtyText }));
  }

  // A plain [확인] chip for things to look at once a month (데일리 보너스); no icon or number.
  function checkChip(i) {
    return h('button', {
      type: 'button', class: 'chip-item chip-check' + (i.complete ? ' done' : ''), title: i.cost || i.name,
      'aria-pressed': i.complete ? 'true' : 'false', 'aria-label': `${i.name} ${i.complete ? '완료' : '전'}`,
      dataset: { id: i.id },
      onclick: () => { setProgress(i.id, i.complete ? 0 : 1); commit(); }
    }, h('span', { class: 'chip-name', text: i.name }));
  }

  // Treasure chips hold their own number field; Enter applies it, leaving the field puts back the saved number.
  //  반홍: [icon ×[total]]   시드: [icon ×50×[kinds]]
  function treasureChip(i) {
    const st = m();
    const kind = kindOf(i);
    const saved = i.userTotal ? i.qty : i.kinds;
    const input = h('input', {
      class: 'kinds-in' + (i.userTotal ? ' wide' : ''), type: 'number', min: 0, max: i.userTotal ? 99999 : D.TREASURE_KINDS_MAX, step: 1,
      inputmode: 'numeric', value: String(saved), dataset: { kinds: i.id },
      'aria-label': i.userTotal ? `${i.name} 교환할 총 수량 (Enter로 확정)` : `${i.name} 교환할 트레저 종류 수 (Enter로 확정)`
    });
    input.addEventListener('blur', () => { input.value = String(saved); });
    const toggle = h('button', {
      type: 'button', class: 'tchip-toggle', dataset: { id: i.id }, title: `${i.name} ${num(i.qty, 0)}개${i.cost ? ' · ' + i.cost : ''}`,
      'aria-pressed': i.complete ? 'true' : 'false', 'aria-label': `${i.name} ${num(i.qty, 0)}개 ${i.complete ? '교환함' : '교환 전'}`,
      onclick: () => { setProgress(i.id, i.complete ? 0 : 1); commit(); }
    }, itemIcon(kind), h('span', { class: 'chip-qty', text: i.userTotal ? '×' : `×${num(i.perQty, 0)}×` }));
    return h('span', { class: `chip-item tchip kind-${kind}` + (i.complete ? ' done' : '') }, toggle,
      h('form', {
        class: 'kinds', novalidate: true, onsubmit: e => {
          e.preventDefault();
          if (input.value === '') return;
          if (i.userTotal) {
            const n = C.clampQty(input.value);
            st.userQty = Object.assign({}, st.userQty, { [i.id]: n });
            toast(`${i.name} ${num(n, 0)}개로 정했어요`);
          } else {
            const n = C.clampKinds(input.value);
            st.treasureKinds = Object.assign({}, st.treasureKinds, { [i.id]: n });
            toast(`${i.name} 트레저 ${n}종으로 정했어요`);
          }
          commit();
        }
      }, input));
  }
  // Yellow "!" that shows its note right under itself while hovered or focused (above itself when there is no room below).
  function hintMark(text) {
    const tip = h('span', { class: 'tip', role: 'tooltip', text });
    const mark = h('span', { class: 'hint-mark', tabindex: '0', 'aria-label': text }, '!', tip);
    const place = () => {
      const r = mark.getBoundingClientRect();
      const width = Math.min(240, document.documentElement.clientWidth - 16);
      const left = Math.max(8, Math.min(r.left + r.width / 2 - width / 2, document.documentElement.clientWidth - width - 8));
      tip.style.width = width + 'px';
      tip.style.left = left + 'px';
      const up = r.bottom + 7 + tip.offsetHeight > document.documentElement.clientHeight - 4;
      tip.classList.toggle('up', up);
      tip.style.top = (up ? r.top - 7 - tip.offsetHeight : r.bottom + 7) + 'px';
      tip.style.setProperty('--arrow-x', (r.left + r.width / 2 - left) + 'px');
    };
    mark.addEventListener('mouseenter', place);
    mark.addEventListener('focus', place);
    return mark;
  }

  function thumb(g, onclick, title) {
    return h('button', { type: 'button', class: 'shop-thumb' + (g.img ? '' : ' plain'), title, onclick },
      g.img ? h('img', { src: g.img, alt: g.name }) : h('span', { class: 'thumb-text', text: g.name }));
  }

  function shopRow(g, idx, groups) {
    if (editing) return editRow(g, idx, groups);
    const items = g.items.filter(i => !i.hidden);
    if (!items.length) return null;
    const done = items.filter(i => i.complete).length;
    const allDone = done === items.length;
    const toggleAll = () => { for (const i of items) setProgress(i.id, allDone ? 0 : i.steps); commit(); };
    const isTreasureItem = i => i.perKind || i.userTotal;
    return h('section', { class: 'shop' + (allDone ? ' all-done' : '') + (items.some(isTreasureItem) ? ' has-fields' : ''), dataset: { group: g.id } },
      thumb(g, toggleAll, allDone ? '눌러서 이 교환소 체크 모두 해제' : '눌러서 이 교환소 모두 교환함으로 체크'),
      h('div', { class: 'shop-body' },
        h('div', { class: 'shop-title' },
          h('b', { text: g.name }),
          g.hint ? hintMark(g.hint) : null,
          h('span', { class: 'count' + (allDone ? ' done' : ''), text: `${done}/${items.length}` })),
        h('div', { class: 'chips' }, items.map(i => isTreasureItem(i) ? treasureChip(i) : chip(i)))),
    );
  }
  // ---- Edit mode ----
  function setField(i, groupId, key, value) {
    const st = m();
    if (key === 'qty' && i.userTotal) { st.userQty = Object.assign({}, st.userQty, { [i.id]: C.clampQty(value) }); return; }
    if (i.custom) {
      const target = (st.custom.items[groupId] || []).find(x => x.id === i.id);
      if (target) target[key] = value;
      return;
    }
    st.overrides[i.id] = Object.assign({}, st.overrides[i.id], { [key]: value });
  }

  // Edit chip: the item's button turns it on/off; the number field sets how many (Enter or leaving the field applies).
  function editChip(i, g) {
    const st = m();
    const kind = kindOf(i);
    const on = !i.hidden;
    const toggle = h('button', {
      type: 'button', class: 'tchip-toggle', dataset: { toggle: i.id },
      'aria-pressed': on ? 'true' : 'false', 'aria-label': `${i.name} ${on ? '켜짐' : '꺼짐'}`,
      onclick: () => { st.hidden = on ? st.hidden.concat(i.id) : st.hidden.filter(x => x !== i.id); commit(); }
    }, h('span', { class: 'opt-box', 'aria-hidden': 'true' }),
      i.check ? h('span', { class: 'chip-name', text: i.name }) : itemIcon(kind),
      !i.check && (i.label || kind === 'other') ? h('span', { class: 'chip-name', text: i.label || i.name }) : null,
      i.check ? null : h('span', { class: 'chip-qty', text: i.perKind ? `×` : '×' }));
    if (i.check) return h('span', { class: `chip-item tchip edit-chip` + (on ? '' : ' off'), dataset: { id: i.id } }, toggle);
    const saved = i.perKind ? i.perQty : i.qty;
    const input = h('input', {
      class: 'kinds-in wide', type: 'number', min: 0, max: 99999, step: 1, inputmode: 'numeric', value: String(saved), dataset: { qty: i.id },
      'aria-label': `${i.name} ${i.perKind ? '트레저 1종당 수량' : '수량'}`
    });
    input.addEventListener('change', () => {
      if (input.value === '') { input.value = String(saved); return; }
      setField(i, g.id, 'qty', C.clampQty(input.value));
      commit();
    });
    return h('span', { class: `chip-item tchip edit-chip kind-${kind}` + (on ? '' : ' off'), dataset: { id: i.id } }, toggle,
      h('form', { class: 'kinds', novalidate: true, onsubmit: e => { e.preventDefault(); input.blur(); } }, input));
  }

  function moveGroup(groups, idx, dir) {
    const ids = groups.map(g => g.id);
    const to = idx + dir;
    if (to < 0 || to >= ids.length) return;
    [ids[idx], ids[to]] = [ids[to], ids[idx]];
    m().order = ids;
    commit();
  }

  // The − on a banner takes everything in that shop off the list at once; when all is off it becomes + and puts everything back.
  function dropButton(g, on) {
    const ids = g.items.map(i => i.id);
    const label = on ? `${g.name} 모두 빼기` : `${g.name} 다시 넣기`;
    return h('button', {
      type: 'button', class: 'drop-btn' + (on ? '' : ' add'), dataset: { drop: g.id }, title: label, 'aria-label': label,
      onclick: () => {
        const rest = m().hidden.filter(x => !ids.includes(x));
        m().hidden = on ? rest.concat(ids) : rest;
        commit();
      }
    });
  }

  function editRow(g, idx, groups) {
    const on = g.items.filter(i => !i.hidden).length;
    const arrow = (dir, label) => h('button', {
      type: 'button', class: 'move-btn', dataset: { move: dir < 0 ? 'up' : 'down' }, text: dir < 0 ? '▲' : '▼',
      disabled: dir < 0 ? idx === 0 : idx === groups.length - 1, 'aria-label': `${g.name} ${label}`, title: label,
      onclick: () => moveGroup(groups, idx, dir)
    });
    return h('section', { class: 'shop editing' + (on ? '' : ' all-off'), dataset: { group: g.id } },
      h('div', { class: 'thumb-wrap' }, thumb(g, null, g.name), dropButton(g, on > 0)),
      h('div', { class: 'shop-body' },
        h('div', { class: 'shop-title' },
          h('b', { text: g.name }),
          h('span', { class: 'move' }, arrow(-1, '위로'), arrow(1, '아래로'))),
        h('div', { class: 'chips' }, g.items.map(i => editChip(i, g)))));
  }

  function editHelp() {
    const st = m();
    return h('div', { class: 'edit-help' },
      h('span', { text: '체크로 켜고 끄기 · 숫자로 수량 · ▲▼로 순서' }),
      confirmButton('되돌리기', '한 번 더', () => {
        st.hidden = [];
        st.overrides = {};
        st.order = [];
        commit();
        toast('기본 목록으로 되돌렸어요');
      }, 'btn tiny ghost'));
  }

  // 1.67.0 (user): the edit button sits on the 월간 교환 ribbon; while editing, the bottom of the list has a second way out.
  function editToggle(cls) {
    return h('button', { type: 'button', class: 'btn' + cls + (editing ? ' primary' : ''), text: editing ? '편집 끝' : '배너 편집', onclick: () => { editing = !editing; render(); } });
  }

  function render() {
    const host = document.getElementById('tab-monthly');
    if (!host || !app) return;
    const groups = C.resolveGroups(D.GROUPS, m(), D.KINDS);
    const rows = groups.map(shopRow).filter(Boolean);
    host.replaceChildren(...[
      h('h2', { class: 'ribbon' }, h('span', { text: '주간 교환' })),
      weeklyBar(),
      h('div', { class: 'weekly-list' }, weeklyRow()),
      h('div', { class: 'ribbon has-tool' }, h('span', { role: 'heading', 'aria-level': '2', text: '월간 교환' }), editToggle(' ribbon-tool')),
      statusBar(groups),
      editing ? editHelp() : null,
      h('div', { class: 'shops' + (editing ? ' is-editing' : '') }, rows.length ? rows : h('p', { class: 'empty', text: '표시할 교환소가 없어요. [배너 편집]에서 꺼 둔 항목을 다시 켤 수 있어요.' })),
      h('div', { class: 'footer' },
        editing ? editToggle('') : confirmButton('이번 달 체크 지우기', '한 번 더 누르면 지워져요', () => {
          m().progress = {};
          commit();
          toast('이번 달 체크를 모두 지웠어요');
        }))
    ].filter(Boolean));
  }

  function tick() {
    const left = document.getElementById('resetLeft');
    if (left) left.textContent = C.formatLeft(C.nextReset(new Date()) - new Date()).replace(' 남음', '');
    const week = document.getElementById('weekLeft');
    if (week) week.textContent = C.formatLeft(C.nextWeeklyReset(new Date()) - new Date()).replace(' 남음', '');
  }

  root.GBF_MONTHLY = {
    mount(appRef) { app = appRef; render(); },
    render,
    tick
  };
})(globalThis);
