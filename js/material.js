// 재료판 tab (1.51.0, was 저널 "육성 재료" in 1.50.0): pick a target, switch its steps on or off, and see what the chosen steps cost together.
(function (root) {
  const { h } = root.GBF_UI;
  const { TARGETS, ITEMS, total } = root.GBF_MATERIAL_DATA;
  let app = null;
  const host = h('div', { class: 'ma-wrap' });

  // off: { targetId: [step ids left out] }, so steps added later start switched on
  function normalize(raw) {
    const out = Object.assign({ target: TARGETS[0].id, off: {} }, raw || {});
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
    const steps = target.steps.map(s => h('button', { type: 'button', class: 'ma-step', dataset: { step: s.id }, onclick: () => {
      if (off.has(s.id)) off.delete(s.id); else off.add(s.id);
      update(true);
    } }, h('b', { text: s.name }), h('small', { text: s.sub || ' ' })));

    function update(changed) {
      for (const b of steps) b.setAttribute('aria-pressed', String(!off.has(b.dataset.step)));
      all.textContent = off.size ? '모두 켜기' : '모두 끄기';
      for (const [key, n] of total(target, new Set(target.steps.filter(s => !off.has(s.id)).map(s => s.id)))) {
        cells.get(key).textContent = n ? n.toLocaleString('ko-KR') : '-';
        cells.get(key).closest('.ma-item').classList.toggle('zero', !n);
      }
      if (changed) { st.off = normalize({ target: target.id, off: Object.assign({}, st.off, { [target.id]: [...off] }) }).off; app.save(); }
    }

    const notes = [...target.steps.filter(s => s.note).map(s => [s.name, s.note]), ...(target.note ? [['공통', target.note]] : [])];
    host.replaceChildren(...[
      h('div', { class: 'ma-targets', role: 'group', 'aria-label': '육성 대상' }, TARGETS.map(t => h('button', {
        type: 'button', class: 'ma-target', dataset: { target: t.id }, 'aria-pressed': String(t === target),
        onclick: () => { st.target = t.id; app.save(); render(); host.querySelector(`[data-target="${t.id}"]`).focus({ preventScroll: true }); }
      }, h('img', { src: t.img, alt: '' }), h('span', { text: t.name })))),
      h('div', { class: 'ma-head' }, h('span', { text: '필요한 단계만 켜면 재료를 합쳐서 보여줘요' }), all),
      h('div', { class: 'ma-steps' }, steps),
      grid,
      notes.length ? h('ul', { class: 'ma-notes' }, notes.map(([k, v]) => h('li', null, h('b', { text: k }), ' ', v))) : null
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
