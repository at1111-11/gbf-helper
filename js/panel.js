// Panel start-up: loads saved state, applies the monthly reset and switches tabs.
(function (root) {
  const D = root.GBF_DATA;
  const C = root.GBF_CORE;
  const Store = root.GBF_STORE;
  const { toast } = root.GBF_UI;
  const TABS = ['monthly', 'search', 'gacha', 'stack', 'material', 'pattern', 'gw', 'recommend'];

  // Settings as text with object keys in a fixed order: chrome.storage hands objects back with their keys
  // sorted, so plain JSON text never matched and every save redrew all tabs (typing lost the cursor).
  const stableText = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x)
    ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x);

  const app = {
    state: null,
    lastSaved: '',
    // Saves this panel made whose change notice has not come back yet. Quick saves (typing) send notices
    // that arrive after a newer save; without this list an older notice looked like another window's change
    // and put the older values back while the user was typing.
    pending: new Set(),
    save() {
      app.lastSaved = stableText(app.state);
      if (Store.echoes) app.pending.add(app.lastSaved);
      if (app.pending.size > 50) app.pending.delete(app.pending.values().next().value);
      Store.save(app.state);
    },
    // Opens a tab at one of its sections (고전장 buttons → 계산기)
    open(tab, section) {
      showTab(tab);
      app.save();
      document.getElementById(section).scrollIntoView({ block: 'start' });
    }
  };

  function normalize(raw) {
    const state = Object.assign({ v: 1, tab: 'monthly' }, raw || {});
    if (state.v < 2) {
      // 1.2.0: new calculator defaults, and treasure trades became one check per item.
      delete state.trehun;
      if (state.monthly && state.monthly.progress) {
        delete state.monthly.progress['treasure-half'];
        delete state.monthly.progress['treasure-seed'];
      }
      state.v = 2;
    }
    state.monthly = C.normalizeMonthly(state.monthly);
    state.weekly = C.normalizeWeekly(state.weekly);
    state.trehun = Object.assign({}, D.TREHUN_DEFAULTS, state.trehun || {});
    // The 극성기 rate is fixed and the box rate is one of the HELL presets.
    state.trehun.itemBase = D.ITEM_RATE;
    // 조루리 (the upgraded 올리버) was removed; saved choices move to 올리버.
    if (state.trehun.weapon === 'joruri') state.trehun.weapon = 'oliver';
    // 노비요 3돌 was removed from the summon list.
    for (const key of ['myStone', 'friendStone']) if (state.trehun[key] === 'nobiyo3') state.trehun[key] = 'none';
    if (!D.BOX_PRESETS.some(p => p.v === state.trehun.boxBase)) state.trehun.boxBase = D.TREHUN_DEFAULTS.boxBase;
    // Options removed in 1.1.0 go back to the reference calculator's defaults.
    state.trehun.coexist = false;
    state.trehun.bookSlot = 'gear';
    delete state.trehun.showOver;
    if (state.trehun.richard && state.trehun.minic) state.trehun.richard = false;
    state.gacha = root.GBF_GACHA.normalize(state.gacha);
    state.tec = root.GBF_TEC.normalize(state.tec);
    state.gw = root.GBF_GW.normalize(state.gw);
    state.search = root.GBF_SEARCH.normalize(state.search);
    state.pattern = root.GBF_PATTERN.normalize(state.pattern);
    state.material = root.GBF_MATERIAL.normalize(state.material);
    // The 계산기 tab was called trehun before 1.51.0; its id is gacha since (all three calculators again from 1.53.0).
    if (state.tab === 'trehun') state.tab = 'gacha';
    if (!TABS.includes(state.tab)) state.tab = 'monthly';
    return state;
  }

  function checkReset(showNotice) {
    const now = new Date();
    let changed = false;
    const result = C.applyMonthlyReset(app.state.monthly, now);
    if (result.state.period !== app.state.monthly.period || result.didReset) {
      app.state.monthly = result.state;
      changed = true;
      if (result.didReset && showNotice) toast('새 달이 시작돼서 월간교환 체크를 풀었어요');
    }
    const week = C.applyWeeklyReset(app.state.weekly, now);
    if (week.state.period !== app.state.weekly.period || week.didReset) {
      app.state.weekly = week.state;
      changed = true;
      if (week.didReset && showNotice && !result.didReset) toast('새 주가 시작돼서 주간교환 체크를 풀었어요');
    }
    if (changed) app.save();
    return changed;
  }

  function showTab(tab) {
    app.state.tab = tab;
    for (const btn of document.querySelectorAll('.tabs [data-tab]')) {
      const on = btn.dataset.tab === tab;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    }
    for (const id of TABS) document.getElementById(`tab-${id}`).hidden = tab !== id;
    if (tab === 'pattern' && root.GBF_PATTERN) requestAnimationFrame(() => root.GBF_PATTERN.refresh());
    if (tab === 'gacha' && root.GBF_TREHUN) root.GBF_TREHUN.fit();
  }

  function updateHeaderHeight() {
    const top = document.querySelector('.top');
    if (top) document.documentElement.style.setProperty('--top-h', top.offsetHeight + 'px');
  }

  async function start() {
    app.state = normalize(await Store.load());
    if (Store.failed) toast('저장된 내용을 불러오지 못했어요. 창을 다시 열어 주세요');
    checkReset(true);
    app.save();

    for (const btn of document.querySelectorAll('.tabs [data-tab]')) {
      btn.addEventListener('click', () => { showTab(btn.dataset.tab); app.save(); window.scrollTo(0, 0); });
    }
    showTab(app.state.tab);
    root.GBF_MONTHLY.mount(app);
    root.GBF_GACHA.mount(app);
    root.GBF_TEC.mount(app);
    root.GBF_TREHUN.mount(app);
    root.GBF_GW.mount(app);
    root.GBF_SEARCH.mount(app);
    root.GBF_PATTERN.mount(app);
    root.GBF_MATERIAL.mount(app);
    root.GBF_STACK.mount();
    root.GBF_RECOMMEND.mount(app);
    if (app.state.tab === 'gacha') root.GBF_TREHUN.fit();
    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);

    // Keeps panels in several windows in step with each other.
    Store.onChange(next => {
      const text = stableText(next);
      if (app.pending.delete(text) || text === app.lastSaved) return;
      const here = app.state.tab;
      app.state = normalize(next);
      if (!Store.echoes) app.state.tab = here; // website: each browser tab stays on the tab it shows
      app.lastSaved = text;
      showTab(app.state.tab);
      root.GBF_MONTHLY.render();
      root.GBF_GACHA.render();
      root.GBF_TEC.render();
      root.GBF_TREHUN.render();
      root.GBF_GW.render();
      root.GBF_SEARCH.render();
      if (!(document.activeElement && document.activeElement.classList.contains('pt-memo-text'))) root.GBF_PATTERN.render();
      root.GBF_MATERIAL.render();
    });

    // Countdown and month change while the panel stays open.
    setInterval(() => {
      if (checkReset(true)) root.GBF_MONTHLY.render();
      else root.GBF_MONTHLY.tick();
    }, 30000);
    document.documentElement.dataset.ready = '1';
  }

  start();
})(globalThis);
