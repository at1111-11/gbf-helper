// 기교 계산기 (계산기 tab): summons × critical weapon skills = critical rate.
// 1) 가호 (1.69.0, user): everything is picked by its real picture — 내 소환석 / 친구 소환석 (장군·마그나·금주), then
//    육룡석 (장군) or 창공의 쐐기 (마그나), boost weapons and the angel support ability. The small buttons under a picture set its uncap or count.
// 2) 무기 스킬: pressing a skill puts it in one of 12 fixed slots, pressing a slot takes it out.
// Everything has a fixed size; the choices of the other summon kinds stay hidden in the same place, so nothing moves.
(function (root) {
  const { h, num, toast, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  const T = D.TEC;
  let app = null;
  let syncs = [];

  const icon = name => `img/glossary/${name}.webp`;
  const skillOf = id => T.skills.find(s => s.id === id);
  const stoneOf = id => T.stones.find(s => s.id === id);
  const g = () => app.state.tec;
  const auras = () => C.tecAuras(g(), T);
  const pct = v => `${num(v, 1)}%`;
  const rateOf = p => C.tecSkillRate(skillOf(p.id), p.sl, auras());

  // picks: [{ id, sl }] in the order they were pressed. Anything unknown (older versions had more levels and skills) is dropped.
  function normalize(s) {
    const src = s || {};
    const within = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
    const stone = (v, fallback) => {
      if (v === undefined) return Object.assign({}, fallback);
      const k = v && stoneOf(v.kind);
      return k ? { kind: k.id, up: within(v.up, k.ups.length) ? v.up : k.def } : { kind: null, up: 0 };
    };
    const first = { kind: 'optimus', up: stoneOf('optimus').def };
    const out = { mine: stone(src.mine, first), friend: stone(src.friend, first), sub: {}, boost: {}, angel: src.angel === true };
    for (const [id, x] of Object.entries(T.extras)) {
      const sub = (src.sub || {})[id], boost = (src.boost || {})[id];
      out.sub[id] = within(sub, x.sub.ups.length) ? sub : -1;
      out.boost[id] = within(boost, x.boost.max + 1) ? boost : 0;
    }
    out.frame = stoneOf(src.frame) ? src.frame : out.mine.kind || 'optimus';
    out.sl = T.levels.includes(src.sl) ? src.sl : T.levels[0];
    out.picks = (Array.isArray(src.picks) ? src.picks : [])
      .filter(p => p && skillOf(p.id) && skillOf(p.id).rate[p.sl])
      .slice(0, T.slots).map(p => ({ id: p.id, sl: p.sl }));
    return out;
  }

  function changed() { app.save(); for (const fn of syncs) fn(); }

  // Result plate; stays under the header while the calculator is on screen.
  function result() {
    const big = h('b', { class: 'tq-num', id: 'tqRate' });
    const parts = h('span', { class: 'tq-line', id: 'tqAuras' });
    const more = h('span', { class: 'tq-line', id: 'tqMore' });
    const dmg = h('span', { class: 'tq-line', id: 'tqDamage' });
    const fill = h('span', { class: 'tq-fill' });
    const box = h('div', { class: 'tq-result', 'aria-live': 'polite' },
      h('div', { class: 'tq-main' }, h('span', { class: 'tq-label', text: '크리티컬 확률' }), big),
      h('div', { class: 'tq-lines' }, parts, more, dmg),
      h('div', { class: 'tq-bar', 'aria-hidden': 'true' }, fill));
    syncs.push(() => {
      const a = auras(), r = C.tecTotal(g().picks.map(p => ({ skill: skillOf(p.id), sl: p.sl })), a);
      big.textContent = pct(r.rate);
      box.classList.toggle('sure', r.rate >= 100);
      const by = T.stones.filter(s => a[s.id] > 0);
      parts.textContent = '가호 ' + (by.length ? by.map(s => `${s.name} ${pct(a[s.id])}`).join(' · ') : '없음');
      more.textContent = `합계 ${pct(r.total)}` + (r.over > 0 ? ` (${pct(r.over)} 초과)` : r.rate < 100 ? ` (${pct(C.round4(100 - r.total))} 부족)` : '');
      dmg.textContent = `발동 시 +${pct(r.bonus)} · 평균 +${pct(r.average)}`;
      fill.style.width = `${r.rate}%`;
    });
    return box;
  }

  // A picture to press, name on its lower edge. on(): is it picked?
  function picture(cls, img, name, on, press, data) {
    const btn = h('button', { type: 'button', class: `tq-pic ${cls}`, dataset: data || {}, onclick: () => { press(); changed(); } },
      h('img', { src: img, alt: '' }), h('span', { text: name }));
    syncs.push(() => btn.setAttribute('aria-pressed', String(!!on())));
    return btn;
  }

  // Small buttons under a picture: [[text, %]]. on(i): is it picked?
  function steps(items, label, on, press) {
    const btns = items.map(([text, plus], i) => h('button', { type: 'button', class: 'tq-step', dataset: { step: i }, 'aria-label': `${label} ${text} ${plus}%`, onclick: () => { press(i); changed(); } },
      h('span', { text }), h('b', { text: String(plus) })));
    syncs.push(() => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(on(i)))));
    return h('div', { class: 'tq-steps', role: 'group', 'aria-label': label }, btns);
  }

  // Shows one of several same-sized blocks in one place.
  function stack(cls, blocks, current) {
    syncs.push(() => { for (const [id, el] of blocks) el.classList.toggle('off', id !== current()); });
    return h('div', { class: `tq-stack ${cls}` }, blocks.map(b => b[1]));
  }

  function setStone(who, kind) {
    const s = g(), was = s[who].kind;
    if (was === kind) { s[who] = { kind: null, up: 0 }; return; }
    s[who] = { kind, up: stoneOf(kind).def };
    if (who !== 'mine') return;
    s.frame = kind; // the skill list follows my summon
    if (s.friend.kind === was) s.friend = Object.assign({}, s.mine); // two of a kind stay two of a kind
  }

  function stoneRow(who, title) {
    return h('div', { class: 'tq-stone', dataset: { stone: who } }, h('div', { class: 'tq-name', text: title }),
      h('div', { class: 'tq-three' }, T.stones.map(s => picture('', `img/tec/${s.pic}.webp`, s.name, () => g()[who].kind === s.id, () => setStone(who, s.id), { kind: s.id }))),
      stack('', T.stones.map(s => [s.id, steps(s.ups, `${title} ${s.name}`, i => g()[who].kind === s.id && g()[who].up === i, i => { g()[who].up = i; })]), () => g()[who].kind));
  }

  function extraRow() {
    const base = () => C.tecBase(g());
    const kinds = Object.entries(T.extras);
    const subs = kinds.map(([id, x]) => [id, h('div', { class: 'tq-extra', dataset: { extra: `sub-${id}` } },
      picture('', `img/tec/${x.sub.pic}.webp`, x.sub.name, () => g().sub[id] >= 0, () => { g().sub[id] = g().sub[id] >= 0 ? -1 : x.sub.ups.length - 1; }),
      steps(x.sub.ups, x.sub.name, i => g().sub[id] === i, i => { g().sub[id] = g().sub[id] === i ? -1 : i; }))]);
    const boosts = kinds.map(([id, x]) => [id, h('div', { class: 'tq-extra', dataset: { extra: `boost-${id}` } },
      picture('tq-square', icon(x.boost.icon), '부스트', () => g().boost[id] > 0, () => { g().boost[id] = g().boost[id] ? 0 : 1; }),
      steps(Array.from({ length: x.boost.max }, (_, i) => [`${i + 1}개`, (i + 1) * x.boost.per]), '부스트', i => g().boost[id] === i + 1, i => { g().boost[id] = g().boost[id] === i + 1 ? 0 : i + 1; }))]);
    const toggle = () => { g().angel = !g().angel; };
    const angel = h('div', { class: 'tq-extra', dataset: { extra: 'angel' } },
      picture('', `img/tec/${T.angel.pic}.webp`, T.angel.name, () => g().angel, toggle), steps([['미카엘 등', T.angel.plus]], T.angel.name, () => g().angel, toggle));
    const row = h('div', { class: 'tq-three tq-extras' }, stack('', subs, () => base() || 'optimus'), stack('', boosts, () => base() || 'optimus'), angel);
    syncs.push(() => { row.classList.toggle('none', !base()); for (const b of row.querySelectorAll('button')) b.disabled = !base(); });
    return row;
  }

  function auraCard() {
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head', text: '가호' }),
      h('div', { class: 'tq-stones' }, stoneRow('mine', '내 소환석'), stoneRow('friend', '친구 소환석')),
      h('div', { class: 'tq-name', text: '추가 가호' }), extraRow());
  }

  const frameName = id => T.frames.find(f => f.id === id).name;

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
    const panes = T.frames.map(f => [f.id, h('div', { class: 'tq-skills', dataset: { pane: f.id } }, T.skills.filter(s => s.frame === f.id).map(skillTile))]);
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head tq-skill-head' }, h('span', { text: '무기 스킬' }), clear),
      h('div', { class: 'tq-slots' }, Array.from({ length: T.slots }, (_, i) => slot(i))),
      h('div', { class: 'tq-choices' }, choice(T.frames.map(f => [f.id, f.name]), 'frame', '스킬 종류', 'tq-frames'), choice(T.levels.map(l => [l, `SL${l}`]), 'sl', '스킬 레벨', 'tq-levels')),
      stack('tq-panes', panes, () => g().frame));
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
