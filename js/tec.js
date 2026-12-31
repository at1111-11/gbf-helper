// 기교 계산기 (계산기 tab): summons × critical weapon skills = critical rate.
// 1.70.0 (user: "더러우니까 이쁘게 정리"): laid out like the 극성기 calculator's party screen.
// 1.72.0 (user): the 12 picked weapons are joined to the result plate and stay on screen with it; then 가호, then the skill table.
// 1) 가호: one row of five picture slots — 내 소환석 / 친구 소환석 and 부스트 open a small picker, 육룡석 (창공의 쐐기 for 마그나) and 천사 서폿 go on and off.
// 2) 무기 스킬: a table, one row per skill and one column per size. Pressing a value puts the skill in one of 12 fixed slots,
//    pressing a slot takes it out.
// Everything has a fixed size and the tables of the other skill kinds stay hidden in the same place, so nothing moves.
(function (root) {
  const { h, num, toast, confirmButton } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  const T = D.TEC;
  const NONE = 'X';
  let app = null;
  let syncs = [];
  const picker = root.GBF_UI.picker('calc-tec', () => changed());

  const icon = name => `img/glossary/${name}.webp`;
  const art = name => `img/tec/${name}.webp`;
  const skillOf = id => T.skills.find(s => s.id === id);
  const stoneOf = id => T.stones.find(s => s.id === id) || null;
  const stoneName = x => `${x.name} ${x.up}`.trim();
  const auraName = kind => T.stones.find(s => s.kind === kind).name;
  const g = () => app.state.tec;
  const auras = () => C.tecAuras(g(), T);
  const base = () => C.tecBase(g(), T);
  const extras = () => T.extras[base() || 'optimus'];
  const pct = v => `${num(v, 1)}%`;
  const rateOf = p => C.tecSkillRate(skillOf(p.id), p.sl, auras());

  // picks: [{ id, sl }] in the order they were pressed. Anything unknown (older versions had more levels and skills) is dropped.
  function normalize(s) {
    const src = s || {};
    const stone = v => {
      if (v === undefined) return T.stones[0].id;
      if (v && typeof v === 'object') { // 1.69.0 kept { kind, up }: up 2 of 장군 was the 160% one, up 0 / 1 of 금주 were 4돌
        const same = T.stones.filter(k => k.kind === v.kind);
        return same.length ? (v.kind === 'optimus' && v.up === 2 ? 'optimus160' : v.kind === 'odious' && v.up < 2 ? 'odious150' : same[0].id) : null;
      }
      return stoneOf(v) ? v : null;
    };
    const out = { mine: stone(src.mine), friend: stone(src.friend), boost: {}, angel: src.angel === true };
    out.sub = src.sub === true || !!src.sub && Object.values(src.sub).some(v => v >= 0); // 1.69.0 kept a step per kind, -1 = off
    for (const [id, x] of Object.entries(T.extras)) {
      const n = (src.boost || {})[id];
      out.boost[id] = Number.isInteger(n) && n >= 0 && n <= x.boost.max ? n : 0;
    }
    out.frame = T.frames.some(f => f.id === src.frame) ? src.frame : C.tecKind(out.mine, T) || 'optimus';
    out.sl = T.levels.includes(src.sl) ? src.sl : T.levels[0];
    out.picks = (Array.isArray(src.picks) ? src.picks : [])
      .filter(p => p && skillOf(p.id) && skillOf(p.id).rate[p.sl])
      .slice(0, T.slots).map(p => ({ id: p.id, sl: p.sl }));
    return out;
  }

  function changed() { app.save(); for (const fn of syncs) fn(); }

  // Result plate; stays under the header while the calculator is on screen, together with the picked weapons.
  function result() {
    const big = h('b', { class: 'tq-num', id: 'tqRate' });
    const hit = h('b'), mean = h('b');
    const fill = h('span', { class: 'mult-bar' }), sum = h('span', { class: 'mult-text', id: 'tqMore' });
    const box = h('div', { class: 'tq-result', 'aria-live': 'polite' },
      h('div', { class: 'tq-main' }, h('span', { class: 'tq-label', text: '크리티컬' }), big),
      h('div', { class: 'tq-gain', id: 'tqDamage' }, h('span', null, '발동 시 ', hit), h('span', null, '평균 ', mean)),
      h('div', { class: 'res-mult tq-bar' }, fill, sum));
    syncs.push(() => {
      const r = C.tecTotal(g().picks.map(p => ({ skill: skillOf(p.id), sl: p.sl })), auras());
      big.textContent = pct(r.rate);
      box.classList.toggle('sure', r.rate >= 100);
      hit.textContent = `+${pct(r.bonus)}`;
      mean.textContent = `+${pct(r.average)}`;
      sum.textContent = `합계 ${pct(r.total)}` + (r.over > 0 ? ` (${pct(r.over)} 초과)` : r.rate < 100 ? ` (${pct(C.round4(100 - r.total))} 부족)` : '');
      fill.style.width = `${r.rate}%`;
    });
    return box;
  }

  // Party slot, the same look as in the 극성기 calculator. info() -> { on, img, pct, name, off? }; press(btn): what a press does.
  function slot(key, caption, info, press, opens) {
    const pic = h('span', { class: 'tc-slot-pic' }), plus = h('span', { class: 'tc-slot-pct' }), name = h('span', { class: 'tc-slot-name' });
    const btn = h('button', {
      type: 'button', class: 'tc-slot', dataset: { key }, ...(opens ? { 'aria-haspopup': 'dialog', 'aria-expanded': 'false' } : { 'aria-pressed': 'false' }),
      onclick: () => press(btn)
    }, h('span', { class: 'tc-slot-cap', text: caption }), h('span', { class: 'tc-slot-frame' }, pic, plus), name);
    syncs.push(() => {
      const i = info();
      btn.disabled = !!i.off;
      btn.classList.toggle('empty', !i.on);
      if (!opens) btn.setAttribute('aria-pressed', String(!!i.on));
      if (pic.firstChild?.getAttribute?.('src') !== i.img) pic.replaceChildren(i.img ? h('img', { src: i.img, alt: '' }) : NONE);
      plus.textContent = i.on ? i.pct : '';
      name.textContent = i.name;
    });
    return btn;
  }

  function setStone(who, id) {
    const s = g(), was = C.tecKind(s.mine, T), now = C.tecKind(id, T);
    if (who === 'mine' && now && now !== was) {
      s.frame = now; // the skill table follows my summon
      if (C.tecKind(s.friend, T) === was) s.friend = id; // two of a kind stay two of a kind
    }
    s[who] = id;
  }

  function stoneSlot(who, caption) {
    const group = (cols, options) => ({ cols, options, get: () => g()[who] || 'none', set: v => setStone(who, v === 'none' ? null : v) });
    return slot(who, caption, () => { const x = stoneOf(g()[who]); return x ? { on: true, img: art(x.pic), pct: `${x.plus}%`, name: stoneName(x) } : { on: false, img: '', name: NONE }; },
      btn => picker.open(btn, caption, () => [group(2, [...T.stones.map(x => ({ v: x.id, text: stoneName(x), sub: `${x.plus}%`, img: art(x.pic) })), { v: 'none', text: NONE }])]), true);
  }

  function auraCard() {
    const sum = h('span', { id: 'tqAuras' }), pierce = h('span', { class: 'tq-pierce', id: 'tqPierce' });
    const total = h('span', { class: 'tc-total' }, sum, ' ', pierce);
    syncs.push(() => {
      const a = auras(), by = Object.keys(a).filter(k => a[k] > 0);
      sum.textContent = by.length ? by.map(k => `${auraName(k)} ${pct(a[k])}`).join(' · ') : '0%';
      const works = C.tecPierce(a, T);
      pierce.textContent = works ? '[관파 적용중]' : '[관파 미적용]';
      pierce.classList.toggle('on', works);
    });
    const flip = key => () => { g()[key] = !g()[key]; changed(); };
    const count = () => g().boost[base()] || 0;
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head tc-card-head' }, h('span', { text: '가호' }), total),
      h('div', { class: 'tc-slots tq-party' },
        stoneSlot('mine', '내 소환석'), stoneSlot('friend', '친구 소환석'),
        slot('sub', '서브', () => { const x = extras().sub; return { on: base() && g().sub, off: !base(), img: art(x.pic), pct: `+${x.plus}%`, name: base() === 'magna' ? '쐐기' : x.name }; }, flip('sub')),
        slot('boost', '부스트', () => { const x = extras().boost, n = count(); return { on: n > 0, off: !base(), img: icon(x.icon), pct: `+${n * x.per}%`, name: n ? `${n}개` : NONE }; },
          btn => picker.open(btn, '부스트', () => [{ cols: 3, options: Array.from({ length: extras().boost.max + 1 }, (_, n) => ({ v: n, text: n ? `${n}개` : NONE, sub: n ? `${n * extras().boost.per}%` : '' })), get: count, set: n => { g().boost[base()] = n; } }]), true),
        slot('angel', '서폿', () => ({ on: base() && g().angel, off: !base(), img: art(T.angel.pic), pct: `+${T.angel.plus}%`, name: T.angel.name }), flip('angel'))));
  }

  const frameName = id => T.frames.find(f => f.id === id).name;
  const rowsOf = frame => [...new Set(T.skills.filter(s => s.frame === frame).map(s => s.row))];

  function weapon(i) {
    const btn = h('button', { type: 'button', class: 'tq-slot', onclick: () => { if (g().picks[i]) { g().picks.splice(i, 1); changed(); } } });
    syncs.push(() => {
      const p = g().picks[i];
      btn.classList.toggle('on', !!p);
      btn.disabled = !p;
      if (!p) { btn.setAttribute('aria-label', '빈 칸'); btn.title = ''; btn.replaceChildren(); return; }
      const s = skillOf(p.id);
      btn.title = `${s.name} SL${p.sl}`;
      btn.setAttribute('aria-label', `${frameName(s.frame)} ${s.name} SL${p.sl} ${pct(rateOf(p))} 빼기`);
      btn.replaceChildren(h('img', { src: icon(s.icon), alt: '' }), h('b', { text: pct(rateOf(p)) }), h('i', { 'aria-hidden': 'true', text: '×' }));
    });
    return btn;
  }

  function cell(s) {
    const val = h('span'), count = h('i', { 'aria-hidden': 'true' });
    const btn = h('button', { type: 'button', class: 'tq-cell', dataset: { skill: s.id }, onclick: () => {
      if (g().picks.length >= T.slots) { toast(`${T.slots}개까지 고를 수 있어요`); return; }
      g().picks.push({ id: s.id, sl: g().sl }); changed();
    } }, val, count);
    syncs.push(() => {
      const has = !!s.rate[g().sl], n = g().picks.filter(p => p.id === s.id).length;
      btn.disabled = !has;
      const r = has ? num(rateOf({ id: s.id, sl: g().sl }), 1) : '-'; // the % is written once, in the table head
      val.textContent = r;
      count.textContent = n || '';
      btn.classList.toggle('on', n > 0);
      btn.setAttribute('aria-label', `${frameName(s.frame)} ${s.name} ${has ? `${r}%` : r}${n ? ` (${n}개 고름)` : ''}`);
    });
    return btn;
  }

  // One skill kind: 소 / 중 / 대 columns (장군 also has II and 특대), a row per skill.
  function table(frame) {
    const skills = T.skills.filter(s => s.frame === frame);
    const sizes = T.sizes.filter((z, i) => i < 3 || skills.some(s => s.size === z));
    return h('div', { class: 'tq-table', dataset: { pane: frame }, style: `--sizes:${sizes.length}` },
      h('div', { class: 'tq-row tq-head', 'aria-hidden': 'true' }, h('span', { text: '크리티컬 %' }), sizes.map(z => h('span', { text: z }))),
      rowsOf(frame).map(row => {
        const mine = skills.filter(s => s.row === row), face = mine.find(s => T.rowIcons.includes(s.icon)) || mine[0];
        return h('div', { class: 'tq-row' }, h('span', { class: 'tq-row-name' }, h('img', { src: icon(face.icon), alt: '' }), h('span', { text: row })),
          sizes.map(z => { const s = mine.find(x => x.size === z); return s ? cell(s) : h('span'); }));
      }));
  }

  // Joined buttons, one of them picked.
  function choice(items, key, label) {
    const btns = items.map(([v, text]) => h('button', { type: 'button', class: 'tq-pick', dataset: { [key]: v }, text, onclick: () => { g()[key] = v; changed(); } }));
    syncs.push(() => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === g()[key]))));
    return h('div', { class: 'tq-choice', role: 'group', 'aria-label': label }, btns);
  }

  function weapons() {
    const clear = confirmButton('비우기', '한 번 더', () => { g().picks = []; changed(); render(); }, 'btn ghost tq-clear');
    return h('div', { class: 'tq-weapons' }, h('div', { class: 'gc-card-head tq-skill-head' }, h('span', { text: '무기 스킬' }), clear),
      h('div', { class: 'tq-slots' }, Array.from({ length: T.slots }, (_, i) => weapon(i))));
  }

  function skillCard() {
    const panes = T.frames.map(f => [f.id, table(f.id)]);
    syncs.push(() => { for (const [id, el] of panes) el.classList.toggle('off', id !== g().frame); });
    return h('div', { class: 'gc-card' }, h('div', { class: 'gc-card-head', text: '스킬 고르기' }),
      h('div', { class: 'tq-choices' }, choice(T.frames.map(f => [f.id, f.name]), 'frame', '스킬 종류'), choice(T.levels.map(l => [l, `SL${l}`]), 'sl', '스킬 레벨')),
      h('div', { class: 'tq-stack' }, panes.map(p => p[1])));
  }

  function render() {
    const box = document.getElementById('calc-tec');
    if (!box) return;
    picker.close();
    syncs = [];
    const mark = () => h('img', { src: icon('ws-tec'), alt: '' });
    box.replaceChildren(h('h2', { class: 'calc-title' }, mark(), h('span', { text: '기교 계산기' }), mark()), h('div', { class: 'tq-top' }, result(), weapons()), auraCard(), skillCard());
    for (const fn of syncs) fn();
  }

  function mount(a) { app = a; render(); }
  root.GBF_TEC = { normalize, mount, render };
})(globalThis);
