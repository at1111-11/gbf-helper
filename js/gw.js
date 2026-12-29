// 고전장 tab: stage table (EX+ ~ 250헬) with test-fight targets per element, a speed comparison and buttons to the 계산기 tab.
// 고기 계산기 is built here too, but stands in the 계산기 tab (#calc-meat, 1.53.0).
(function (root) {
  const { h, toast } = root.GBF_UI;
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  let app = null;
  let resultEl = null;

  const DEFAULTS = { element: 'fire', a: { stage: 'h150', time: '0:40' }, b: { stage: 'h200', time: '2:30' },
    meat: { meat: '', clump: '', now: '', goal: '', stage: 'h250' } };

  function g() { return app.state.gw; }

  function normalize(gw) {
    const out = Object.assign({}, DEFAULTS, gw || {});
    out.a = Object.assign({}, DEFAULTS.a, out.a);
    out.b = Object.assign({}, DEFAULTS.b, out.b);
    out.meat = Object.assign({}, DEFAULTS.meat, out.meat);
    if (!D.GW_MEAT.goals.some(s => s.stage === out.meat.stage)) out.meat.stage = DEFAULTS.meat.stage;
    if (!D.GW_ELEMENTS.some(e => e.id === out.element)) out.element = DEFAULTS.element;
    for (const side of ['a', 'b']) if (!D.GW_STAGES.some(s => s.id === out[side].stage)) out[side].stage = DEFAULTS[side].stage;
    return out;
  }

  function element() { return D.GW_ELEMENTS.find(e => e.id === g().element) || D.GW_ELEMENTS[0]; }

  function cycleElement() {
    const list = D.GW_ELEMENTS;
    const next = list[(list.findIndex(e => e.id === g().element) + 1) % list.length];
    g().element = next.id;
    app.save();
    render();
    toast(`${next.name} 고전장 (상대 ${next.vs}) 테스트로 바꿨어요`);
  }

  function warn() {
    return h('span', { class: 'gw-warn' }, h('span', { class: 'hint-mark static', 'aria-hidden': 'true', text: '!' }), '확실하지 않아요.');
  }

  // The stage's own picture (last event's Nightmare banner); EX+ gets a plain tile.
  function stagePic(stage) {
    return h('span', { class: 'gw-pic' + (stage.img ? '' : ' plain') },
      stage.img ? h('img', { src: stage.img, alt: stage.name }) : h('span', { text: stage.name }));
  }

  // Test fight strip under a HELL row: [test mob picture with element badge] target HP · mob · 방깎.
  function testStrip(test) {
    const el = element();
    const uncertain = test.debuff || test.safe;
    return h('div', { class: 'gw-test-strip' },
      h('span', { class: 'gw-mob' },
        h('img', { src: test.img, alt: test.mob }),
        h('button', {
          type: 'button', class: 'el-badge', dataset: { el: el.id },
          title: '속성 바꾸기', 'aria-label': `${el.name} 속성, 눌러서 바꾸기`, onclick: cycleElement
        }, h('img', { src: el.icon, alt: '' }))),
      h('div', { class: 'gw-test-body' },
        h('div', { class: 'gw-test-head' },
          h('span', { class: 'gw-test-label', text: '테스트 목표 HP' }),
          h('b', { class: 'gw-target', title: test.safe ? '예상 / 안전' : '목표 HP', text: test.safe ? `${test.target} / ${test.safe}` : test.target || '\u00a0' }),
          uncertain ? warn() : null),
        h('div', { class: 'gw-test', text: test.mob + (test.debuff ? ' · 방깎 50% 기준' : '') })));
  }

  // sub goes next to the label (e.g. "방어 · 후반 13") so the number cell never gets cut off.
  function stat(label, value, sub) {
    return h('span', { class: 'gw-stat' }, h('small', null, label, sub ? h('span', { class: 'gw-sub', text: ' · ' + sub }) : null), h('b', { text: value || '\u00a0' })); // a blank value keeps its line
  }

  function row(stage) {
    const test = stage.hell ? (D.GW_TESTS[g().element] || {})[stage.hell] : null;
    return h('section', { class: 'shop gw-row', dataset: { stage: stage.id } },
      h('div', { class: 'gw-main' },
        stagePic(stage),
        h('div', { class: 'shop-body' },
          h('div', { class: 'shop-title' }, h('b', { text: stage.name }), h('span', { class: 'count gw-cost' }, stage.costImg ? h('img', { src: stage.costImg, alt: '' }) : null, stage.cost)),
          h('div', { class: 'gw-stats' }, stat('체력', stage.hp ? C.korNum(stage.hp) : ''), stat('방어', stage.def, stage.defLater ? `후반 ${stage.defLater}` : ''), stat('공헌도', C.korNum(stage.honor))))),
      test ? testStrip(test) : null);
  }
  // ---- 고기 계산기 ----
  const MEAT_ICON = { meat: 'img/gw/g-meat.webp', clump: 'img/gw/g-clump.webp' };
  let meatEl = null;

  // Typed number → value (commas allowed, never negative, at most max).
  function typed(text, max) { return Math.min(max, Math.max(0, Number(String(text).replace(/,/g, '')) || 0)); }

  function meatField(key, label, unit, img) {
    const st = g().meat;
    const input = h('input', {
      class: 'gc-num', type: 'text', inputmode: unit === '억' ? 'decimal' : 'numeric', maxlength: 7, value: String(st[key]), placeholder: '0',
      'aria-label': `${label} (${unit})`, dataset: { meat: key }
    });
    input.addEventListener('input', () => {
      const clean = input.value.replace(unit === '억' ? /[^\d.,]/g : /[^\d,]/g, '');
      if (clean !== input.value) input.value = clean;
      st[key] = clean; app.save(); renderMeat();
    });
    return h('label', { class: 'gc-hold' },
      h('span', { class: 'gc-hold-name' }, img ? h('img', { src: img, alt: '' }) : null, label),
      h('span', { class: 'gc-hold-in' }, input, h('span', { class: 'gc-unit', text: unit })));
  }

  function meatCalc() {
    const st = g().meat;
    const honor = id => D.GW_STAGES.find(s => s.id === id).honor;
    const goal = D.GW_MEAT.goals.find(s => s.stage === st.stage);
    const full = x => Object.assign({ honor: honor(x.stage) }, x);
    const now = typed(st.now, 9999) * 1e8;
    const plan = C.meatPlan(typed(st.goal, 9999) * 1e8 - now, { meat: typed(st.meat, 999999), clump: typed(st.clump, 999999) },
      full(goal), full(D.GW_MEAT.hell90), full(D.GW_MEAT.ex));
    return { plan, now };
  }

  function renderMeat() {
    if (!meatEl) return;
    const st = g().meat;
    const { plan, now } = meatCalc();
    const count = n => n.toLocaleString('ko-KR');
    const stageOf = id => D.GW_STAGES.find(s => s.id === id);
    const big = (key, label, n) => h('div', { class: 'mt-big' + (n ? '' : ' zero'), dataset: { need: key } },
      h('img', { src: MEAT_ICON[key], alt: '' }), h('span', null, h('small', { text: label }), h('b', { text: `${count(n)}개` })));
    const line = (id, why, runs) => h('div', { class: 'mt-row' + (runs ? '' : ' zero'), dataset: { run: id } },
      h('b', { text: stageOf(id).name }), h('span', { class: 'mt-why', text: why }),
      h('span', { class: 'mt-runs', text: `${count(runs)}판` }), h('span', { class: 'mt-honor', text: runs ? '+' + C.korNum(Math.round(runs * stageOf(id).honor / 1e4) * 1e4) : '-' }));
    meatEl.replaceChildren(
      h('div', { class: 'mt-bigs' }, big('meat', '캐야 할 고기', plan.meat), big('clump', '캐야 할 왕고기', plan.clump)),
      h('div', { class: 'mt-rows' }, line('exp', '고기 캐기', plan.runsEx), line('h90', '왕고기 캐기', plan.runs90), line(st.stage, '공헌도 벌기', plan.runs)),
      h('p', { class: 'speed-sub', text: `다 돌면 예상 공헌도 ${C.korNum(Math.round((now + plan.honor) / 1e4) * 1e4)}` }));
    for (const b of document.querySelectorAll('.mt-goal')) b.setAttribute('aria-pressed', String(b.dataset.stage === st.stage));
  }

  function meatBox() {
    const st = g().meat;
    const { ex, hell90 } = D.GW_MEAT;
    meatEl = h('div', { class: 'mt-result', id: 'meatResult', 'aria-live': 'polite' });
    return h('div', { class: 'speed mt' },
      h('div', { class: 'mt-in' },
        meatField('meat', '가진 고기', '개', MEAT_ICON.meat), meatField('clump', '가진 왕고기', '개', MEAT_ICON.clump),
        meatField('now', '지금 공헌도', '억'), meatField('goal', '목표 공헌도', '억')),
      h('div', { class: 'mt-goals', role: 'group', 'aria-label': '공헌도를 벌 단계' }, h('span', { class: 'mt-goals-name', text: '공헌도 벌 곳' }),
        D.GW_MEAT.goals.map(s => h('button', {
          type: 'button', class: 'mt-goal', dataset: { stage: s.stage }, 'aria-pressed': 'false',
          onclick: () => { st.stage = s.stage; app.save(); renderMeat(); }
        }, D.GW_STAGES.find(x => x.id === s.stage).name))),
      meatEl,
      h('p', { class: 'mt-note', text: `평균 드롭 기준 (EX+ 고기 ${ex.drop}개, 90헬 왕고기 ${hell90.drop}개)` }));
  }

  // ---- Speed comparison ----
  function side(key) {
    const st = g()[key];
    const sel = h('select', { class: 'in', 'aria-label': key === 'a' ? '비교할 단계 1' : '비교할 단계 2', dataset: { side: key } },
      D.GW_STAGES.map(s => h('option', { value: s.id, text: s.name })));
    sel.value = st.stage;
    sel.addEventListener('change', () => { st.stage = sel.value; app.save(); renderResult(); });
    const time = h('input', {
      class: 'in time', value: st.time, placeholder: '분:초', inputmode: 'numeric', maxlength: 6,
      'aria-label': key === 'a' ? '단계 1 처치 시간 (분:초)' : '단계 2 처치 시간 (분:초)', dataset: { time: key }
    });
    time.addEventListener('input', () => { st.time = time.value.trim(); app.save(); renderResult(); });
    return h('span', { class: 'speed-side' }, sel, time);
  }

  function renderResult() {
    if (!resultEl) return;
    const st = g();
    const stageOf = key => D.GW_STAGES.find(s => s.id === st[key].stage);
    const A = stageOf('a'), B = stageOf('b');
    const r = C.compareSpeed({ honor: A.honor, seconds: C.parseTime(st.a.time) }, { honor: B.honor, seconds: C.parseTime(st.b.time) });
    if (!r) {
      resultEl.replaceChildren(h('p', { class: 'speed-line muted', text: '시간을 분:초 형식으로 적어 주세요 (예: 1:30)' }), h('p', { class: 'speed-sub', text: ' ' }));
      return;
    }
    const sub = `시간당 ${A.name} ${C.korNum(r.perHour[0])} · ${B.name} ${C.korNum(r.perHour[1])}`;
    if (r.same) {
      resultEl.replaceChildren(h('p', { class: 'speed-line', text: '두 쪽의 시간당 공헌도가 같아요.' }), h('p', { class: 'speed-sub', text: sub }));
      return;
    }
    const win = r.winner === 'a' ? A : B;
    resultEl.replaceChildren(
      h('p', { class: 'speed-line' }, h('b', { class: 'em', text: win.name }), '의 시간당 공헌도가 ', h('b', { class: 'em', text: C.korNum(r.diff) }), '만큼 높아요.'),
      h('p', { class: 'speed-sub', text: sub }));
  }

  function render() {
    const host = document.getElementById('gw-main');
    if (!host || !app) return;
    const el = element();
    resultEl = h('div', { class: 'speed-result', id: 'speedResult', 'aria-live': 'polite' });
    host.replaceChildren(
      h('h2', { class: 'ribbon' }, h('span', { text: '단계별 정보' })),
      h('div', { class: 'shops' }, D.GW_STAGES.map(row)),
      h('h2', { class: 'ribbon' }, h('span', { text: '속도 비교' })),
      h('div', { class: 'speed' },
        h('div', { class: 'speed-inputs' }, side('a'), h('span', { class: 'vs', text: 'vs' }), side('b')),
        resultEl),
      h('div', { class: 'gw-jumps' }, [['calc-meat', '고기 계산기', MEAT_ICON.meat], ['calc-trehun-sec', '극성기 계산기', 'img/item-stellar.jpg']].map(([id, name, img]) =>
        h('button', { type: 'button', class: 'gw-jump', dataset: { jump: id }, onclick: () => app.open('gacha', id) }, h('img', { src: img, alt: '' }), h('span', { text: name })))));
    document.getElementById('calc-meat').replaceChildren(
      h('h2', { class: 'calc-title' }, h('img', { src: MEAT_ICON.meat, alt: '' }), h('span', { text: '고기 계산기' }), h('img', { src: MEAT_ICON.clump, alt: '' })),
      meatBox());
    renderMeat();
    renderResult();
  }

  root.GBF_GW = {
    normalize,
    mount(appRef) { app = appRef; render(); },
    render
  };
})(globalThis);
