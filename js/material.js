// 재료판 tab (1.51.0, was 저널 "육성 재료" in 1.50.0): pick a target, switch its steps on or off, and see what the chosen steps cost together.
(function (root) {
  const { h } = root.GBF_UI;
  const { TARGETS, ITEMS, total } = root.GBF_MATERIAL_DATA;
  let app = null;
  const host = h('div', { class: 'ma-wrap' });

  // off: { targetId: [step ids left out] }, so steps added later start switched on
  function normalize(raw) {
    const out = Object.assign({ target: TARGETS[0].id, off: {} }, raw || {});
    // 1.51.0 kept 십현자 영역 as a target of its own
    if (out.target === 'domain') out.target = 'evoker';
    if (out.off && Array.isArray(out.off.domain)) out.off = Object.assign({}, out.off, { evoker: [...(Array.isArray(out.off.evoker) ? out.off.evoker : []), ...out.off.domain] });
    if (!TARGETS.some(t => t.id === out.target)) out.target = TARGETS[0].id;
    const off = {};
    for (const t of TARGETS) {
      const list = out.off && Array.isArray(out.off[t.id]) ? out.off[t.id].filter(id => t.steps.some(s => s.id === id)) : [];
      if (list.length) off[t.id] = list;
    }
    out.off = off;
    return out;
  }

  function render() {
    if (!app) return;
    const st = app.state.material;
    const target = TARGETS.find(t => t.id === st.target);
    const off = new Set(st.off[target.id] || []);
    const items = total(target, new Set());
    const cells = new Map(items.map(([key]) => [key, h('b')]));
    const grid = h('div', { class: 'ma-items' }, items.map(([key]) => h('div', { class: 'ma-item', dataset: { item: key } },
      h('img', { src: ITEMS[key].img, alt: '', loading: 'lazy' }), h('span', null, h('small', { text: ITEMS[key].name }), cells.get(key)))));
    const all = h('button', { type: 'button', class: 'ma-all', onclick: () => {
      const on = target.steps.some(s => off.has(s.id));
      off.clear();
      if (!on) target.steps.forEach(s => off.add(s.id));
      update(true);
    } });
    // One row per group: its name switches the whole row, the joined buttons switch one step each.
    const byId = new Map(target.steps.map(s => [s.id, s]));
    const small = sub => (/^Lv\d+/.exec(sub) || [''])[0];
    const buttons = [], rows = [];
    for (const g of target.groups) {
      const count = h('small');
      const name = h('button', { type: 'button', class: 'ma-gname', dataset: { group: g.name }, onclick: () => {
        const on = g.steps.some(s => off.has(s.id));
        for (const s of g.steps) if (on) off.delete(s.id); else off.add(s.id);
        update(true);
      } }, h('b', { text: g.name }), count);
      const strip = h('div', { class: 'ma-strip' }, g.steps.map(({ id, label }) => {
        const b = h('button', { type: 'button', class: 'ma-step', dataset: { step: id }, title: byId.get(id).name, 'aria-label': byId.get(id).name, onclick: () => {
          if (off.has(id)) off.delete(id); else off.add(id);
          update(true);
        } }, h('b', { text: label }), small(byId.get(id).sub) ? h('small', { text: small(byId.get(id).sub) }) : null);
        buttons.push(b); return b;
      }));
      rows.push({ g, name, count, el: h('div', { class: 'ma-row' }, name, strip) });
    }
    // What a step needs besides its items; dimmed while the step is off
    const words = s => [s.sub.replace(/^Lv\d+( · )?/, ''), s.note].filter(Boolean).join('. ');
    const notes = [...target.steps.filter(words).map(s => [s.name, words(s), s.id]), ...(target.note ? [['공통', target.note]] : [])]
      .map(([k, v, id]) => h('li', { dataset: { note: id || '' } }, h('b', { text: k }), ' ', v));

    function update(changed) {
      for (const b of buttons) b.setAttribute('aria-pressed', String(!off.has(b.dataset.step)));
      for (const { g, name, count } of rows) {
        const on = g.steps.filter(s => !off.has(s.id)).length;
        count.textContent = `${on}/${g.steps.length}`;
        name.setAttribute('aria-pressed', on === g.steps.length ? 'true' : on ? 'mixed' : 'false');
      }
      for (const li of notes) li.classList.toggle('off', off.has(li.dataset.note));
      all.textContent = off.size ? '모두 켜기' : '모두 끄기';
      for (const [key, n] of total(target, new Set(target.steps.filter(s => !off.has(s.id)).map(s => s.id)))) {
        cells.get(key).textContent = n ? n.toLocaleString('ko-KR') : '-';
        cells.get(key).closest('.ma-item').classList.toggle('zero', !n);
      }
      if (changed) { st.off = normalize({ target: target.id, off: Object.assign({}, st.off, { [target.id]: [...off] }) }).off; app.save(); }
    }

    host.replaceChildren(...[
      h('div', { class: 'ma-targets', role: 'group', 'aria-label': '육성 대상' }, TARGETS.map(t => h('button', {
        type: 'button', class: 'ma-target', dataset: { target: t.id }, 'aria-pressed': String(t === target),
        onclick: () => { st.target = t.id; app.save(); render(); host.querySelector(`[data-target="${t.id}"]`).focus({ preventScroll: true }); }
      }, h('img', { src: t.img, alt: '' }), h('span', { text: t.name })))),
      h('div', { class: 'ma-head' }, h('span', { text: '필요한 단계만 켜면 재료를 합쳐서 보여줘요' }), all),
      h('div', { class: 'ma-steps' }, rows.map(r => r.el)),
      grid,
      notes.length ? h('ul', { class: 'ma-notes' }, notes) : null
    ].filter(Boolean));
    update(false);
  }

  root.GBF_MATERIAL = { normalize, 
    mount(appRef) {
      app = appRef;
      document.getElementById('tab-material').replaceChildren(h('h2', { class: 'ribbon' }, h('span', { text: '육성 재료' })), host);
      render();
    },
    render };
})(globalThis);
