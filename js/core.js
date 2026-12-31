// Pure logic shared by the panel and the tests: monthly reset timing, checklist state, drop rates.
(function (root) {
  const HOUR = 3600 * 1000;
  // Monthly limits reset on the 1st at 05:00 JST (UTC+9). Shifting by +4h makes that moment midnight UTC.
  const RESET_SHIFT = 4 * HOUR;
  const TOTAL_CAP = 300;

  function periodKey(now) {
    const d = new Date(now.getTime() + RESET_SHIFT);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }

  function nextReset(now) {
    const d = new Date(now.getTime() + RESET_SHIFT);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, -4));
  }

  // Weekly limits reset every Monday 05:00 JST. With the same +4h shift that moment is Monday 00:00 UTC.
  function weekStart(now) {
    const d = new Date(now.getTime() + RESET_SHIFT);
    const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return new Date(day - ((d.getUTCDay() + 6) % 7) * 24 * HOUR);
  }
  function weekKey(now) {
    const s = weekStart(now);
    return s.getUTCFullYear() + '-' + String(s.getUTCMonth() + 1).padStart(2, '0') + '-' + String(s.getUTCDate()).padStart(2, '0');
  }
  function nextWeeklyReset(now) {
    return new Date(weekStart(now).getTime() + 7 * 24 * HOUR - RESET_SHIFT);
  }
  // Weekly checklist: done ids reset each week; the 패스 / 2배 options stay.
  function normalizeWeekly(w) {
    const src = w || {};
    return {
      period: typeof src.period === 'string' ? src.period : null,
      done: Object.assign({}, src.done),
      opts: Object.assign({}, src.opts)
    };
  }
  function applyWeeklyReset(w, now) {
    const state = normalizeWeekly(w);
    const key = weekKey(now);
    if (state.period === key) return { state, didReset: false };
    const hadPeriod = state.period !== null;
    state.period = key;
    state.done = {};
    return { state, didReset: hadPeriod };
  }

  // Parts of a Date as seen in Japan/Korea time (both UTC+9).
  function jstParts(date) {
    const d = new Date(date.getTime() + 9 * HOUR);
    return {
      year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
      weekday: d.getUTCDay(), hour: d.getUTCHours(), minute: d.getUTCMinutes()
    };
  }

  function formatLeft(ms) {
    const min = Math.max(0, Math.floor(ms / 60000));
    const days = Math.floor(min / 1440), hours = Math.floor((min % 1440) / 60), mins = min % 60;
    if (days > 0) return days + '일 ' + hours + '시간 남음';
    if (hours > 0) return hours + '시간 ' + mins + '분 남음';
    return mins + '분 남음';
  }

  function emptyMonthly() {
    return {
      period: null, progress: {}, hidden: [], overrides: {}, treasureKinds: {}, userQty: {},
      custom: { groups: [], items: {} }, order: [], collapsed: {}, hideDone: false, filter: 'all', lastReset: null
    };
  }

  function normalizeMonthly(m) {
    const base = emptyMonthly();
    const out = Object.assign(base, m || {});
    out.progress = Object.assign({}, out.progress);
    out.hidden = Array.isArray(out.hidden) ? out.hidden.slice() : [];
    out.overrides = Object.assign({}, out.overrides);
    out.custom = {
      groups: Array.isArray(out.custom && out.custom.groups) ? out.custom.groups.slice() : [],
      items: Object.assign({}, out.custom && out.custom.items)
    };
    out.collapsed = Object.assign({}, out.collapsed);
    out.order = Array.isArray(out.order) ? out.order.filter(x => typeof x === 'string') : [];
    const oldHalfKinds = typeof out.treasureKinds === 'object' && out.treasureKinds ? out.treasureKinds['treasure-half'] : (typeof out.treasureKinds === 'number' ? out.treasureKinds : undefined);
    out.treasureKinds = normalizeKinds(out.treasureKinds);
    out.userQty = {};
    for (const [id, n] of Object.entries((m && m.userQty) || {})) out.userQty[id] = clampQty(n);
    // Before 1.6 the 반홍 treasure total was 20 × kinds.
    if (out.userQty['treasure-half'] === undefined && oldHalfKinds !== undefined) out.userQty['treasure-half'] = 20 * clampKinds(oldHalfKinds);
    return out;
  }

  // Treasure kind counts per item id. Older saves kept one number for both items.
  function normalizeKinds(value) {
    if (typeof value === 'number' || typeof value === 'string') {
      const n = clampKinds(value);
      return { 'treasure-half': n, 'treasure-seed': n };
    }
    const out = {};
    if (value && typeof value === 'object') for (const [id, n] of Object.entries(value)) out[id] = clampKinds(n);
    return out;
  }

  function kindsFor(m, id) {
    const map = normalizeKinds(m.treasureKinds);
    return map[id] === undefined ? 13 : map[id];
  }

  function clampQty(n) {
    const v = Math.floor(Number(n));
    return isFinite(v) ? Math.min(99999, Math.max(0, v)) : 0;
  }

  function clampKinds(n) {
    const v = Math.floor(Number(n));
    if (!isFinite(v)) return 13;
    return Math.min(13, Math.max(0, v));
  }

  // Clears this month's checks once a new month (by the game's reset time) has started.
  function applyMonthlyReset(m, now) {
    const state = normalizeMonthly(m);
    const key = periodKey(now);
    if (state.period === key) return { state, didReset: false };
    const hadPeriod = state.period !== null;
    state.period = key;
    state.progress = {};
    if (hadPeriod) state.lastReset = now.toISOString();
    return { state, didReset: hadPeriod };
  }

  function resolveGroups(defaults, m, kinds) {
    const hidden = new Set(m.hidden || []);
    const overrides = m.overrides || {};
    const progress = m.progress || {};
    const custom = m.custom || { groups: [], items: {} };
    // Groups marked last (데일리 보너스) come after the user's own groups, so everything added sits above them.
    const own = defaults.map(g => Object.assign({}, g, { custom: false }));
    const base = own.filter(g => !g.last)
      .concat((custom.groups || []).map(g => Object.assign({}, g, { items: [], custom: true })), own.filter(g => g.last));
    return orderGroups(base, m.order).map(g => {
      const extra = ((custom.items || {})[g.id] || []).map(i => Object.assign({}, i, { custom: true }));
      const items = g.items.map(i => Object.assign({}, i, { custom: false })).concat(extra).map(i => {
        const merged = Object.assign({}, i, overrides[i.id] || {});
        const steps = Math.max(1, Math.floor(merged.steps || 1));
        const done = Math.min(steps, Math.max(0, Math.floor(progress[i.id] || 0)));
        // Treasure trades repeat once per treasure kind; the user picks how many kinds they trade.
        const perQty = Math.max(0, Number(merged.qty) || 0);
        const kindCount = merged.perKind ? kindsFor(m, i.id) : 1;
        const userQty = m.userQty || {};
        const qty = merged.userTotal && userQty[i.id] !== undefined ? clampQty(userQty[i.id]) : perQty * kindCount;
        const name = merged.name || (kinds && kinds[merged.kind] ? kinds[merged.kind].label : '');
        return Object.assign(merged, { name, qty, perQty, kinds: kindCount, steps, done, complete: done >= steps, hidden: hidden.has(i.id) });
      });
      return Object.assign(g, { items });
    });
  }

  // The user's shop order (배너 편집 ▲▼). A shop missing from the saved order (a new default) goes right before
  // the next shop that follows it in the default order, so new shops still land above 데일리 보너스.
  function orderGroups(base, order) {
    if (!Array.isArray(order) || !order.length) return base;
    const byId = new Map(base.map(g => [g.id, g]));
    const out = [];
    for (const id of order) if (byId.has(id) && !out.includes(byId.get(id))) out.push(byId.get(id));
    base.forEach((g, idx) => {
      if (out.includes(g)) return;
      const next = base.slice(idx + 1).find(x => out.includes(x));
      if (next) out.splice(out.indexOf(next), 0, g); else out.push(g);
    });
    return out;
  }

  function remaining(groups) {
    const left = { gold: 0, half: 0, seed: 0, quartz: 0, armilla: 0, ticket: 0, bonus: 0, other: 0 };
    const total = Object.assign({}, left);
    for (const g of groups) {
      for (const i of g.items) {
        if (i.hidden) continue;
        const kind = left[i.kind] === undefined ? 'other' : i.kind;
        total[kind] += i.qty * i.steps;
        left[kind] += i.qty * (i.steps - i.done);
      }
    }
    return { left, total };
  }

  function findOption(list, id) {
    return list.find(o => o.id === id) || list[0];
  }

  // Drop rate formula from the reference calculator: each slot multiplies, values in the same slot add,
  // and the combined boost is capped at 300%.
  function calcDrop(input, data) {
    const s = Object.assign({}, data.TREHUN_DEFAULTS, input);
    const tears = data.TEARS[s.tears] || data.TEARS[0];
    const slots = {
      trehun: data.TREHUN_LEVELS[s.trehun] || 0,
      tears: tears.rate * (Number(s.tearsMul) || 1),
      crew: Number(s.crew) || 0,
      gear: 0,
      book: 0
    };
    const chara = s.coexist ? (s.richard ? 1 : 0) + (s.minic ? 3 : 0) : Math.max(s.richard ? 1 : 0, s.minic ? 3 : 0);
    slots.gear = (Number(s.essel) || 0) + chara + (Number(s.artifact) || 0) * 0.5 +
      findOption(data.WEAPONS, s.weapon).v + (s.dbee ? 3 : 0) +
      findOption(data.MY_STONES, s.myStone).v + findOption(data.FRIEND_STONES, s.friendStone).v;
    if (s.book) slots[slots[s.bookSlot] === undefined ? 'gear' : s.bookSlot] += 3;

    let total = 100;
    for (const key of ['trehun', 'tears', 'crew', 'gear', 'book']) total *= 1 + slots[key] / 100;
    const capped = Math.min(total, TOTAL_CAP);
    const boxBase = clampRate(s.boxBase), itemBase = clampRate(s.itemBase);
    const box = boxBase * capped / 100;
    const item = Math.min(box, 100) * itemBase / 100;
    return {
      slots, total, capped, isCapped: total >= TOTAL_CAP, boxBase, itemBase,
      box, item, boxSure: box >= 100, itemSure: item >= 100,
      boxRuns: box > 0 ? 100 / box : Infinity,
      itemRuns: item > 0 ? 100 / item : Infinity,
      tearsUsed: tears.qty
    };
  }

  function clampRate(v) {
    const n = Number(v);
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(n, 100);
  }

  // Runs needed to get at least one drop with the given probability.
  function runsForChance(ratePercent, chance) {
    if (ratePercent >= 100) return 1;
    if (ratePercent <= 0) return Infinity;
    return Math.ceil(Math.log(1 - chance) / Math.log(1 - ratePercent / 100));
  }

  function round4(n) {
    return Math.round(n * 10000) / 10000;
  }

  // Korean large-number style: 2억 8,875만 / 31만 / 12만 7,600.
  function korNum(n) {
    const v = Math.round(Number(n) || 0);
    if (v < 10000) return v.toLocaleString('ko-KR');
    const eok = Math.floor(v / 1e8), man = Math.floor((v % 1e8) / 1e4), rest = v % 1e4;
    const parts = [];
    if (eok) parts.push(eok.toLocaleString('ko-KR') + '억');
    if (man) parts.push(man.toLocaleString('ko-KR') + '만');
    if (rest) parts.push(rest.toLocaleString('ko-KR'));
    return parts.join(' ');
  }

  // "1:30" → 90 seconds, "2" → 120 seconds (minutes). Returns null when it cannot be read or is 0.
  function parseTime(text) {
    const s = String(text || '').trim();
    let sec = null;
    let m = /^(\d{1,3}):([0-5]?\d)$/.exec(s);
    if (m) sec = Number(m[1]) * 60 + Number(m[2]);
    else if ((m = /^(\d{1,3})$/.exec(s))) sec = Number(m[1]) * 60;
    return sec && sec > 0 ? sec : null;
  }

  function honorPerHour(honor, seconds) {
    return seconds ? honor * 3600 / seconds : 0;
  }

  // Which side earns more honor per hour, and by how much.
  function compareSpeed(a, b) {
    const pa = honorPerHour(a.honor, a.seconds), pb = honorPerHour(b.honor, b.seconds);
    if (!a.seconds || !b.seconds) return null;
    if (Math.round(pa) === Math.round(pb)) return { same: true, perHour: [pa, pb] };
    return pa > pb
      ? { winner: 'a', diff: pa - pb, perHour: [pa, pb] }
      : { winner: 'b', diff: pb - pa, perHour: [pa, pb] };
  }
  // 가챠 계산기: everything the user holds (and the events they picked) as draws.
  // g = { crystals, singles, tens, events: { id: count } }.
  function gachaDraws(g, events, perDraw) {
    const whole = v => Math.max(0, Math.floor(Number(v) || 0));
    const times = e => whole((g.events || {})[e.id]);
    const eventCrystals = events.reduce((sum, e) => sum + (e.crystals || 0) * times(e), 0);
    const eventTickets = events.reduce((sum, e) => sum + (e.draws || 0) * times(e), 0);
    const crystals = whole(g.crystals) + eventCrystals;
    const fromCrystals = Math.floor(crystals / perDraw);
    const tickets = whole(g.singles) + whole(g.tens) * 10 + eventTickets;
    return { eventCrystals, eventTickets, crystals, fromCrystals, leftover: crystals % perDraw, tickets, total: fromCrystals + tickets };
  }

  // Chance of getting the item at least k times in n draws at ratePct % each (binomial). Terms are built one
  // from the last so huge n just underflows the small terms to 0 (the answer is then 1, as it should be).
  function gachaAtLeast(ratePct, draws, k) {
    const p = Number(ratePct) / 100, n = Math.max(0, Math.floor(Number(draws) || 0));
    if (k <= 0) return 1;
    if (!(p > 0) || n < k) return 0;
    if (p >= 1) return 1;
    let term = Math.exp(n * Math.log1p(-p)), below = term;
    for (let i = 1; i < k; i++) { term *= (n - i + 1) / i * p / (1 - p); below += term; }
    return Math.min(1, Math.max(0, 1 - below));
  }

  // Chance (0~1) of getting the wanted one at least once in n draws at rate% each.
  function gachaChance(ratePct, draws) {
    const p = Number(ratePct) / 100, n = Math.max(0, Math.floor(Number(draws) || 0));
    if (!(p > 0)) return 0;
    if (p >= 1) return n > 0 ? 1 : 0;
    return 1 - Math.pow(1 - p, n);
  }

  // Fewest draws that reach the target chance (0~1).
  function drawsForChance(ratePct, target) {
    const p = Number(ratePct) / 100;
    if (!(p > 0)) return Infinity;
    if (p >= 1) return 1;
    return Math.ceil(Math.log(1 - target) / Math.log(1 - p));
  }

  // 고전장 고기: what still has to be farmed so the honor reaches the target. The honor stage is run as few times
  // as needed; missing 왕고기 comes from 90헬 and missing 고기 from EX+, and the honor of those runs counts too.
  // own: { meat, clump }, need: honor still missing, stage/hell90/ex: { honor, meat, clump (cost), drop }.
  function meatPlan(need, own, stage, hell90, ex) {
    const plan = runs => {
      const clump = Math.max(0, runs * (stage.clump || 0) - own.clump);
      const runs90 = Math.ceil(round4(clump / hell90.drop));
      const meat = Math.max(0, runs * (stage.meat || 0) + runs90 * hell90.meat - own.meat);
      const runsEx = Math.ceil(round4(meat / ex.drop));
      return { runs, clump, runs90, meat, runsEx, honor: runs * stage.honor + runs90 * hell90.honor + runsEx * ex.honor };
    };
    if (!(need > 0)) return plan(0);
    let low = 0, high = Math.ceil(need / stage.honor);
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (plan(mid).honor >= need) high = mid; else low = mid + 1;
    }
    return plan(low);
  }

  // ---- 기교 계산기 ----
  // s: { mine, friend: stone id or null, sub, angel: on / off, boost: { optimus, magna: count } }
  const tecKind = (id, tec) => (tec.stones.find(x => x.id === id) || {}).kind || null;
  // The 장군 / 마그나 summon in use (mine first): 육룡석 / 쐐기 and boost weapons are the ones for it. null = none of the two.
  function tecBase(s, tec) { return [s.mine, s.friend].map(id => tecKind(id, tec)).find(k => k === 'optimus' || k === 'magna') || null; }

  // Aura (%) per summon kind: both summons, then the sub summon, boost weapons and the angel support ability.
  function tecAuras(s, tec) {
    const out = { optimus: 0, magna: 0, odious: 0 }, base = tecBase(s, tec);
    for (const id of [s.mine, s.friend]) { const x = tec.stones.find(k => k.id === id); if (x) out[x.kind] += x.plus; }
    if (base) {
      const x = tec.extras[base];
      out[base] += (s.sub ? x.sub.plus : 0) + s.boost[base] * x.boost.per;
      if (s.angel) for (const k of ['optimus', 'magna']) if (out[k]) out[k] += tec.angel.plus;
    }
    return out;
  }

  // Does 관파 work? One aura kind has to reach the line by itself.
  function tecPierce(auras, tec) { return Math.max(...Object.values(auras)) >= tec.pierce; }

  // One skill's critical rate (%): its own rate × (1 + the aura it follows).
  function tecSkillRate(skill, sl, auras) { return round4(skill.rate[sl] * (1 + (auras[skill.frame] || 0) / 100)); }

  // picks: [{ skill, sl }]. Every skill adds up; the rate stops at 100% and each 1% over it adds 0.5% critical damage
  // on top of the base +50%, up to +100%. average = the damage gain over many hits.
  function tecTotal(picks, auras) {
    const total = round4(picks.reduce((n, p) => n + tecSkillRate(p.skill, p.sl, auras), 0));
    const rate = Math.min(100, total), over = round4(Math.max(0, total - 100));
    const bonus = Math.min(100, 50 + over * 0.5);
    return { total, rate, over, bonus, average: round4(rate * bonus / 100) };
  }

  const core = {
    tecKind, tecBase, tecAuras, tecPierce, tecSkillRate, tecTotal,
    gachaDraws, gachaChance, gachaAtLeast, drawsForChance,
    TOTAL_CAP, periodKey, nextReset, weekKey, nextWeeklyReset, normalizeWeekly, applyWeeklyReset, jstParts, formatLeft, emptyMonthly, normalizeMonthly,
    applyMonthlyReset, resolveGroups, orderGroups, clampKinds, clampQty, kindsFor, korNum, parseTime, honorPerHour, compareSpeed, meatPlan, remaining, calcDrop, runsForChance, round4, findOption
  };
  root.GBF_CORE = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
