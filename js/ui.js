// Small DOM helpers. Text is always set through textContent, never as HTML.
(function (root) {
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (value === null || value === undefined || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key === 'text') el.textContent = value;
        else if (key === 'dataset') Object.assign(el.dataset, value);
        else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
        else if (typeof value !== 'string' && key in el) el[key] = value;
        else el.setAttribute(key, value === true ? '' : String(value));
      }
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.append(kid instanceof Node ? kid : String(kid));
    }
    return el;
  }

  let toastTimer = 0;
  function toast(message) {
    let el = document.getElementById('toast');
    if (!el) {
      el = h('div', { id: 'toast', role: 'status' });
      document.body.append(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function num(n, digits) {
    if (!isFinite(n)) return '-';
    return n.toLocaleString('ko-KR', { maximumFractionDigits: digits === undefined ? 4 : digits });
  }

  // A button that asks for a second click before running a destructive action.
  function confirmButton(label, confirmLabel, onConfirm, cls) {
    let armed = false, timer = 0;
    const btn = h('button', { class: cls || 'btn ghost danger', type: 'button', text: label });
    btn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        btn.textContent = confirmLabel;
        btn.classList.add('armed');
        timer = setTimeout(() => { armed = false; btn.textContent = label; btn.classList.remove('armed'); }, 3000);
        return;
      }
      clearTimeout(timer);
      onConfirm();
    });
    return btn;
  }

  // Small icon that shows a floating note (title + lines) while hovered or focused.
  let floatTip = null;
  function showTip(anchor, title, lines) {
    if (!floatTip) {
      floatTip = h('div', { class: 'float-tip', role: 'tooltip' });
      document.body.append(floatTip);
    }
    floatTip.replaceChildren(h('b', { text: title }), ...lines.map(l => h('div', { text: l })));
    floatTip.classList.add('show');
    const r = anchor.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    // Shrink to the text (a one-word note gets a small box), but never wider than 240px.
    floatTip.style.width = 'auto';
    floatTip.style.maxWidth = Math.min(240, vw - 16) + 'px';
    const width = floatTip.offsetWidth;
    const left = Math.max(8, Math.min(r.left + r.width / 2 - width / 2, vw - width - 8));
    floatTip.style.left = left + 'px';
    floatTip.style.setProperty('--arrow-x', (r.left + r.width / 2 - left) + 'px');
    const below = r.bottom + 7;
    const height = floatTip.offsetHeight;
    const above = below + height > vh - 4 && r.top - height - 7 > 4;
    floatTip.classList.toggle('above', above);
    floatTip.style.top = (above ? r.top - height - 7 : below) + 'px';
  }
  function hideTip() { if (floatTip) floatTip.classList.remove('show'); }
  // Hover, keyboard focus and touch all open the note. A tap does not always focus or hover a plain span
  // (iOS), so click opens it too. Hover counts for a real mouse only: a tap also sends "leave" right away, which
  // closed the note at once. On touch screens a tap elsewhere or a swipe closes it.
  function bindTip(el, title, lines) {
    const show = () => showTip(el, title, lines);
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
    el.addEventListener('focus', show);
    el.addEventListener('click', show);
    el.addEventListener('blur', hideTip);
    return el;
  }
  document.addEventListener('touchstart', e => { if (!e.target.closest('.tip-icon, .pt-debuff, .ma-item')) hideTip(); }, { passive: true });
  document.addEventListener('touchmove', hideTip, { passive: true });
  // Phones and tablets: no pointer that can rest on an icon.
  const isTouch = () => matchMedia('(hover: none)').matches;
  function tipIcon(icon, cls) {
    return bindTip(h('span', { class: 'tip-icon' + (cls ? ' ' + cls : ''), tabindex: '0', 'aria-label': `${icon.name}: ${icon.lines.join(' / ')}` },
      h('img', { src: icon.img, alt: '' })), icon.name, icon.lines);
  }

  // Small picker that floats right under the pressed card or slot, inside its calculator (편성 화면 방식, 1.38.0): nothing on the page moves.
  // open(anchor, title, groupsOf): groupsOf() -> [{ label?, cols, options: [{v, text, sub?, img?}], get, set, keep? }] — keep: stays open after a pick
  function picker(hostId, changed) {
    let pop = null, popFor = null;
    function close() {
      if (!pop) return;
      pop.remove();
      popFor.setAttribute('aria-expanded', 'false');
      pop = popFor = null;
    }
    function open(anchor, title, groupsOf) {
      if (popFor === anchor) { close(); return; }
      close();
      const host = document.getElementById(hostId);
      pop = h('div', { class: 'tc-pop', role: 'dialog', 'aria-label': title });
      popFor = anchor;
      const fill = () => pop.replaceChildren(h('div', { class: 'tc-pop-title', text: title }), ...groupsOf().map(g => h('div', { class: 'tc-pop-group' },
        g.label ? h('div', { class: 'tc-pop-label', text: g.label }) : null,
        h('div', { class: 'tc-pop-grid', style: `--cols:${g.cols}` }, g.options.map(o => h('button', {
          type: 'button', class: 'tc-opt' + (o.img ? ' img' : ''), dataset: { v: String(o.v) }, 'aria-pressed': String(String(g.get()) === String(o.v)),
          onclick: () => { g.set(o.v); changed(); if (g.keep) fill(); else { close(); anchor.focus(); } }
        }, ...(o.img // a picture option: name over its %, so a long name gets the whole width
          ? [h('img', { src: o.img, alt: '' }), h('span', { class: 'tc-opt-txt' }, h('span', { class: 'tc-opt-main', text: o.text }), o.sub ? h('span', { class: 'tc-opt-sub', text: o.sub }) : null)]
          : [h('span', { class: 'tc-opt-main', text: o.text }), o.sub ? h('span', { class: 'tc-opt-sub', text: o.sub }) : null])))))));
      fill();
      host.append(pop);
      anchor.setAttribute('aria-expanded', 'true');
      const hr = host.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      const w = Math.min(hr.width, 300);
      pop.style.width = w + 'px';
      pop.style.left = Math.max(0, Math.min(hr.width - w, ar.left - hr.left + ar.width / 2 - w / 2)) + 'px';
      pop.style.top = (ar.bottom - hr.top + 4) + 'px';
      (pop.querySelector('.tc-opt[aria-pressed="true"]') || pop.querySelector('.tc-opt'))?.focus({ preventScroll: true });
    }
    document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !popFor.contains(e.target)) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && pop) { const a = popFor; close(); a.focus(); } });
    return { open, close };
  }

  root.GBF_UI = { h, toast, num, confirmButton, picker, tipIcon, bindTip, isTouch };
})(globalThis);
