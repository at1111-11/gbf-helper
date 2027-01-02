// Run: node --test tests/core.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../js/data.js');
const C = require('../js/core.js');

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('monthly period switches on the 1st at 05:00 JST', () => {
  assert.equal(C.periodKey(new Date('2026-11-30T19:59:59Z')), '2026-11');
  assert.equal(C.periodKey(new Date('2026-11-30T20:00:00Z')), '2026-12');
  assert.equal(C.periodKey(new Date('2026-12-31T19:59:59Z')), '2026-12');
  assert.equal(C.periodKey(new Date('2026-12-31T20:00:00Z')), '2027-01');
  assert.equal(C.nextReset(new Date('2026-11-25T12:00:00Z')).toISOString(), '2026-11-30T20:00:00.000Z');
  assert.equal(C.nextReset(new Date('2026-12-15T00:00:00Z')).toISOString(), '2026-12-31T20:00:00.000Z');
  // Just before the reset moment the next reset is still the same one.
  assert.equal(C.nextReset(new Date('2026-11-30T19:59:00Z')).toISOString(), '2026-11-30T20:00:00.000Z');
  const p = C.jstParts(C.nextReset(new Date('2026-11-25T12:00:00Z')));
  assert.deepEqual([p.month, p.day, p.hour, p.minute], [12, 1, 5, 0]);
});

test('remaining time text', () => {
  assert.equal(C.formatLeft((2 * 24 * 60 + 3 * 60 + 5) * 60000), '2일 3시간 남음');
  assert.equal(C.formatLeft((3 * 60 + 5) * 60000), '3시간 5분 남음');
  assert.equal(C.formatLeft(59 * 1000), '0분 남음');
});

test('new month clears checks but keeps the user list settings', () => {
  const first = C.applyMonthlyReset({}, new Date('2026-11-25T00:00:00Z'));
  assert.equal(first.didReset, false);
  assert.equal(first.state.period, '2026-11');
  const m = Object.assign(first.state, { progress: { 'fp-gold': 1 }, hidden: ['skyleap-half'], overrides: { 'fp-half': { qty: 90 } } });
  const same = C.applyMonthlyReset(m, new Date('2026-11-30T19:00:00Z'));
  assert.equal(same.didReset, false);
  assert.deepEqual(same.state.progress, { 'fp-gold': 1 });
  const next = C.applyMonthlyReset(m, new Date('2026-11-30T20:00:00Z'));
  assert.equal(next.didReset, true);
  assert.equal(next.state.period, '2026-12');
  assert.deepEqual(next.state.progress, {});
  assert.deepEqual(next.state.hidden, ['skyleap-half']);
  assert.deepEqual(next.state.overrides, { 'fp-half': { qty: 90 } });
});

test('weekly reset is Monday 05:00 JST; checks clear, 패스 / 2배 options stay', () => {
  assert.equal(C.weekKey(new Date('2026-11-29T19:59:59Z')), '2026-11-23'); // Mon 30 Nov 04:59 JST
  assert.equal(C.weekKey(new Date('2026-11-29T20:00:00Z')), '2026-11-30'); // Mon 30 Nov 05:00 JST
  assert.equal(C.nextWeeklyReset(new Date('2026-11-26T12:00:00Z')).toISOString(), '2026-11-29T20:00:00.000Z');
  assert.equal(C.nextWeeklyReset(new Date('2026-11-29T20:00:00Z')).toISOString(), '2026-12-06T20:00:00.000Z');
  const first = C.applyWeeklyReset({}, new Date('2026-11-26T12:00:00Z'));
  assert.equal(first.didReset, false);
  const w = Object.assign(first.state, { done: { fp: true }, opts: { pass: true } });
  assert.deepEqual(C.applyWeeklyReset(w, new Date('2026-11-29T19:00:00Z')).state.done, { fp: true });
  const next = C.applyWeeklyReset(w, new Date('2026-11-29T20:00:00Z'));
  assert.equal(next.didReset, true);
  assert.deepEqual(next.state.done, {});
  assert.deepEqual(next.state.opts, { pass: true });
  assert.deepEqual(D.WEEKLY.map(x => [x.id, x.qty, x.up && x.up.qty]), [['artifact', 50, 75], ['fp', 5000, 10000], ['crystal', 100, undefined]]);
  for (const x of D.WEEKLY) assert.ok(fs.existsSync(path.join(__dirname, '..', x.img)), x.id + ' icon');
});

test('sandbox monthly: quartz 40 (미션 20 + 상점 20) and 반홍 300', () => {
  const g = D.GROUPS.find(x => x.id === 'sandbox');
  assert.equal(g.items.filter(i => i.kind === 'quartz').reduce((s, i) => s + i.qty, 0), 40);
  assert.deepEqual(g.items.filter(i => i.kind === 'quartz').map(i => i.label), ['미션', '상점']);
  assert.equal(g.items.find(i => i.kind === 'half').qty, 300);
});

test('alchemy lab is not part of the list', () => {
  assert.ok(!D.GROUPS.some(g => g.id === 'alchemy'));
  for (const g of D.GROUPS) assert.ok(g.img && require('node:fs').existsSync(path.join(__dirname, '..', g.img)), g.id + ' picture');
  for (const k of ['gold', 'half', 'seed', 'quartz']) assert.ok(fs.existsSync(path.join(__dirname, '..', D.KINDS[k].img)));
});

test('checklist totals and remaining amounts', () => {
  const m = C.normalizeMonthly({ progress: { 'fp-gold': 1, 'casino-seed': 1 } });
  const groups = C.resolveGroups(D.GROUPS, m, D.KINDS);
  const { left, total } = C.remaining(groups);
  assert.deepEqual(total, { gold: 2, half: 1010, seed: 1700, quartz: 40, armilla: 21, ticket: 2, bonus: 5, other: 0 });
  assert.deepEqual(left, { gold: 1, half: 1010, seed: 1500, quartz: 40, armilla: 21, ticket: 2, bonus: 5, other: 0 });
  assert.equal(groups.find(g => g.id === 'fp').items[0].name, '골드문');
});

test('treasure trades: 반홍 total written by the user, 시드 = 50 × kinds', () => {
  const pick = monthly => {
    const groups = C.resolveGroups(D.GROUPS, C.normalizeMonthly(monthly), D.KINDS);
    const items = groups.find(g => g.id === 'treasure').items;
    return { sum: C.remaining(groups), half: items[0], seed: items[1] };
  };
  const def = pick({});
  assert.equal(def.half.qty, 260);
  assert.equal(def.seed.qty, 650);
  const set = pick({ userQty: { 'treasure-half': 300 }, treasureKinds: { 'treasure-seed': 5 } });
  assert.equal(set.half.qty, 300);
  assert.equal(set.seed.kinds, 5);
  assert.equal(set.seed.qty, 250);
  assert.deepEqual(set.sum.total, { gold: 2, half: 450 + 300 + 300, seed: 1050 + 250, quartz: 40, armilla: 21, ticket: 2, bonus: 5, other: 0 });
  const done = pick({ userQty: { 'treasure-half': 300 }, progress: { 'treasure-half': 1 } });
  assert.equal(done.half.complete, true);
  assert.equal(done.sum.left.half, 450 + 300); // + 샌드박스 반홍 300
  assert.equal(pick({ treasureKinds: { 'treasure-seed': 99 } }).seed.kinds, 13);
  assert.equal(pick({ treasureKinds: { 'treasure-seed': -3 } }).seed.kinds, 0);
  assert.equal(pick({ userQty: { 'treasure-half': -5 } }).half.qty, 0);
  // Older saves: a 반홍 kind count becomes a total of 20 × kinds.
  assert.equal(pick({ treasureKinds: { 'treasure-half': 4 } }).half.qty, 80);
  assert.equal(pick({ treasureKinds: 7 }).half.qty, 140);
  assert.equal(pick({ treasureKinds: 7 }).seed.kinds, 7);
});
test('hidden, edited and custom items', () => {
  const m = C.normalizeMonthly({
    hidden: ['skyleap-half', 'skyleap-seed'],
    overrides: { 'fp-half': { qty: 50, cost: '바뀐 가격' } },
    custom: { groups: [{ id: 'g-x', name: '이벤트' }], items: { 'g-x': [{ id: 'c-1', kind: 'gold', name: '이벤트 골드문', qty: 2 }] } },
    progress: { 'c-1': 1 }
  });
  const groups = C.resolveGroups(D.GROUPS, m, D.KINDS);
  const fpHalf = groups.find(g => g.id === 'fp').items.find(i => i.id === 'fp-half');
  assert.equal(fpHalf.qty, 50);
  assert.equal(fpHalf.cost, '바뀐 가격');
  const custom = groups.find(g => g.id === 'g-x');
  assert.equal(custom.custom, true);
  assert.equal(custom.items[0].complete, true);
  const { left, total } = C.remaining(groups);
  assert.equal(total.gold, 4);
  assert.equal(left.gold, 2);
  assert.equal(total.half, 1010 - 50 - 100); // fp 100 -> 50, skyleap 100 hidden
});
const REF = { boxBase: 2, itemBase: 8, tears: 0, essel: 0, myStone: 'none', friendStone: 'none' };

test('drop rate: new defaults (물방울 Lv4, 최종 엣셀, 카구야 4돌 ×2)', () => {
  const r = C.calcDrop({}, D);
  close(r.total, 100 * 1.1 * 1.2 * 1.7);
  close(r.box, 2 * 2.244);
  close(r.item, 2 * 2.244 * 0.08);
  assert.deepEqual(D.BOX_PRESETS.map(p => p.label), ['90헬', '95헬', '100헬', '150헬', '200헬', '250헬']);
});

test('drop rate: reference calculator defaults', () => {
  const r = C.calcDrop(REF, D);
  close(r.total, 120);
  close(r.box, 2.4);
  close(r.item, 0.192);
  assert.equal(C.runsForChance(r.item, 0.5), 361);
});

test('drop rate: slots multiply, the same slot adds, 300% cap', () => {
  const r = C.calcDrop({
    trehun: 10, tears: 5, tearsMul: 4, crew: 20, essel: 10, richard: true, minic: true, artifact: 5,
    weapon: 'damascus', dbee: true, myStone: 'kaguya4', friendStone: 'kaguya4'
  }, D);
  close(r.slots.gear, 88.5); // Richard and Minic do not stack by default: Minic 3%
  close(r.total, 100 * 1.7 * 1.6 * 1.2 * 1.885);
  close(r.capped, 300);
  assert.equal(r.isCapped, true);
  close(r.box, 6);
  close(r.item, 0.48);
  const both = C.calcDrop(Object.assign({}, REF, { richard: true, minic: true, coexist: true, book: true, bookSlot: 'book', crew: 0 }), D);
  close(both.slots.gear, 4);
  close(both.slots.book, 3);
  close(both.total, 100 * 1.04 * 1.03);
});

test('drop rate: guaranteed box and item', () => {
  const r = C.calcDrop(Object.assign({}, REF, { boxBase: 50, itemBase: 100, trehun: 10, tears: 5, tearsMul: 4 }), D);
  close(r.box, 150);
  close(r.item, 100);
  assert.equal(r.boxSure, true);
  assert.equal(r.itemSure, true);
  assert.equal(C.runsForChance(100, 0.9), 1);
  assert.equal(C.runsForChance(0, 0.9), Infinity);
});

test('고전장: Korean numbers, time reading and speed comparison', () => {
  assert.equal(C.korNum(288750000), '2억 8,875만');
  assert.equal(C.korNum(127600), '12만 7,600');
  assert.equal(C.korNum(2326170000), '23억 2,617만');
  assert.equal(C.korNum(9500), '9,500');
  assert.equal(C.parseTime('1:30'), 90);
  assert.equal(C.parseTime('2'), 120);
  assert.equal(C.parseTime('0:00'), null);
  assert.equal(C.parseTime('1:75'), null);
  const r = C.compareSpeed({ honor: 4100000, seconds: 40 }, { honor: 20250000, seconds: 150 });
  assert.equal(r.winner, 'b');
  close(r.diff, 1950000 * 60); // per hour
  assert.equal(C.compareSpeed({ honor: 1, seconds: null }, { honor: 1, seconds: 60 }), null);
  assert.equal(C.compareSpeed({ honor: 600, seconds: 60 }, { honor: 1200, seconds: 120 }).same, true);
  assert.deepEqual(D.GW_STAGES.map(s => s.name), ['EX+', '90헬', '95헬', '100헬', '150헬', '200헬', '250헬']);
  // 2026-12-30 (user): EX+ / 90헬 HP x1.4, 90헬 targets follow it; HP, DEF and targets from 95헬 on are blank, 공헌도 stays
  assert.deepEqual(D.GW_STAGES.map(s => s.hp), [49e6, 70e6, null, null, null, null, null]);
  assert.deepEqual(D.GW_STAGES.map(s => s.def), ['10', '14', '', '', '', '', '']);
  assert.ok(D.GW_STAGES.every(s => s.honor > 0 && s.cost));
  assert.deepEqual(D.GW_ELEMENTS.map(e => D.GW_TESTS[e.id][90].target), ['61.1%', '57.6%', '61.6%', '64.3%', '61.1%', '63.5%']);
  for (const el of D.GW_ELEMENTS) for (const lv of [95, 100, 150]) { const t = D.GW_TESTS[el.id][lv]; assert.ok(t.mob && !t.target && !t.safe && !t.debuff, el.id + lv); }
});

test('검색기: search words like 그랑블루 검색 도우미', () => {
  const S = require('../js/search-data.js');
  const Q = require('../js/search-core.js');
  const boss = id => S.BOSSES.find(b => b.id === id);
  const q = Q.buildQuery(boss('subaha'), { mode: 'full', party: 'solo', build: ['magna'], purpose: ['setup'] }, S.GROUPS, true);
  assert.equal(q.ja, 'グラブル スパバハ フルオート ソロ マグナ 編成');
  assert.equal(q.en, 'GBF Super Ultimate Bahamut full auto solo Magna team');
  assert.equal(q.summary, '그랑블루 · 슈퍼 바하무트 · 풀오토 · 솔로 · 마그나 · 편성');
  const gw = Q.buildQuery(boss('gw'), { element: 'fire', difficulty: '150' }, S.GROUPS, false);
  assert.equal(gw.ja, '火古戦場 150HELL');
  assert.equal(gw.en, 'Fire GW 150HELL');
  assert.equal(gw.summary, '화속성 고전장 · 150헬');
  assert.equal(Q.buildQuery(boss('wilnas'), { difficulty: '150' }, S.GROUPS, true).ja, 'グラブル ウィルナス');
  // 1.56.0: 신멸전 keeps the chosen element as a condition (only 고전장 puts it in front of the name)
  assert.equal(Q.buildQuery(boss('exo-sagittarius'), { element: 'fire', mode: 'full' }, S.GROUPS, true).ja, 'グラブル 神滅戦 エクスサジタリウス 火属性 フルオート');
  // 1.58.1: the Korean line reads every word of the query, 신멸전 first
  const corow = Q.buildQuery(boss('exo-corow'), { element: 'fire' }, S.GROUPS, true);
  assert.equal(corow.ja, 'グラブル 神滅戦 エクスコロゥ 火属性');
  assert.equal(corow.summary, '그랑블루 · 신멸전 엑스 코로우 · 화속성');
  assert.equal(Q.buildQuery(null, {}, S.GROUPS, true).summary, '');
  for (const b of S.BOSSES) for (const [ja, ko] of [[/HL/, /HL/], [/HARD/, /하렙/], [/神滅戦/, /^신멸전 엑스 /], [/天上征伐戦/, /^천상정벌전 /], [/幽世/, /유세에 떨어진/], [/サンドボックス/, /샌드박스/], [/バブ塔/, /바브탑/], [/100-1/, /100-1/]]) if (ja.test(b.jp)) assert.match(b.read, ko, b.id);
  assert.deepEqual(S.BOSSES.filter(b => b.category === 'hard').map(b => b.ko), ['벨메르볼크 하렙', '니후이빈테 하렙', '자말봇치 하렙', '파파루크루바 하렙']);
  assert.equal(Q.searchUrl(S.SEARCH_URLS.youtube, '火古戦場 150HELL'), 'https://www.youtube.com/results?search_query=%E7%81%AB%E5%8F%A4%E6%88%A6%E5%A0%B4%20150HELL');
  for (const b of S.BOSSES) assert.ok(require('node:fs').existsSync(path.join(__dirname, '..', b.img)), b.id + ' picture');
  for (const c of S.CATEGORIES) assert.ok(S.BOSSES.some(b => b.category === c.id), c.id);
});

test('extension never contacts the game or any website', () => {
  const root = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.name, '베인 노트', 'manifest Korean text is intact (not broken by a non-UTF-8 save)');
  assert.ok(/^[가-힣]/.test(manifest.description));
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  assert.deepEqual(manifest.permissions.sort(), ['sidePanel', 'storage']);
  const files = ['background.js', 'panel.html', 'panel.css', ...fs.readdirSync(path.join(root, 'js')).map(f => 'js/' + f)];
  for (const file of files) {
    let text = fs.readFileSync(path.join(root, file), 'utf8');
    // 1.47.0: the 브라우저 세팅 guide shows the game address as text to copy (AdGuard rules, shortcut target) — only inside
    // copy: strings, never as a link (tests/panel.cjs checks no link or picture points at it)
    if (file === 'js/setting.js') text = text.replace(/text: \[[\s\S]*?\]\.join\('\\n'\)/g, 'text: RULES').replace(/text: '[^']*'/g, "text: ''");
    assert.ok(!/granbluefantasy|fetch\(|XMLHttpRequest|WebSocket|https?:\/\/(?!www\.w3\.org|www\.youtube\.com\/results|www\.google\.com\/search|x\.com\/search)/i.test(text.replace(/\/\/.*$/gm, '')), `${file} must not reach the network`);
  }
});

test('status icons are the full-size 64px wiki originals, saved lossless (lossy / shrunk copies looked soft)', () => {
  const dir = path.join(__dirname, '..', 'img', 'icons');
  const status = fs.readdirSync(dir).filter(f => /^(t|v|z)-.*\.webp$|^(fc|hp-lock|debuffs)\.webp$/.test(f) && f !== 'v-gauge.webp');
  assert.ok(status.length >= 50, 'icon count ' + status.length);
  for (const f of status) {
    const b = fs.readFileSync(path.join(dir, f));
    assert.ok(b.includes('VP8L'), f + ' is lossless');
    const v = b.readUInt32LE(b.indexOf('VP8L') + 9); // VP8L header: 14-bit width-1, 14-bit height-1
    const w = (v & 0x3fff) + 1, h = ((v >> 14) & 0x3fff) + 1;
    assert.deepEqual([w, h], f === 'debuffs.webp' ? [1408, 64] : [64, 64], f + ' size');
  }
});

test('가챠 계산기: 보정석 + 티켓 + events become draws; chance of at least one in n draws', () => {
  const r = C.gachaDraws({ crystals: 10000, singles: 3, tens: 2, events: { gw: 1, story: 2 } }, D.GACHA_EVENTS, D.GACHA.crystalsPerDraw);
  assert.deepEqual(r, { eventCrystals: 26800, eventTickets: 0, crystals: 36800, fromCrystals: 122, leftover: 200, tickets: 23, total: 145 });
  // 서프라이즈 티켓 adds a 10연 ticket
  assert.equal(C.gachaDraws({ events: { surprise: 2 } }, D.GACHA_EVENTS, 300).total, 20);
  assert.equal(C.gachaDraws({}, D.GACHA_EVENTS, 300).total, 0);
  assert.equal(C.gachaDraws({ crystals: -5, singles: 'x', events: { nope: 3 } }, D.GACHA_EVENTS, 300).total, 0);
  // fewest 보정석 first, 10연 티켓 (서프라이즈, worth 3,000) last (2026-12-08 request)
  assert.deepEqual(D.GACHA_EVENTS.map(e => [e.name, e.crystals || e.draws + '연/' + e.worth]),
    [['단챠', 300], ['신멸전', 350], ['월초 플래티넘', 500], ['프리미엄 프라이데이', 600], ['십천중전기', 1250], ['시나복각', 2300], ['사상강림', 3900], ['시나리오', 5100], ['고전장', 16600], ['10연', '10연/3000']]);
  assert.deepEqual(D.GACHA_RATES.map(r => [r.label, r.rate]), [['페스', 0.3], ['수영복/소환석', 0.5], ['할로윈통합', 0.2], ['서불석', 0.25]]);
  assert.ok(Math.abs(C.gachaChance(0.3, 300) - 0.59398) < 1e-4);
  assert.ok(Math.abs(C.gachaChance(0.5, 300) - 0.77771) < 1e-4);
  assert.equal(C.gachaChance(0.3, 0), 0);
  assert.equal(C.gachaChance(100, 1), 1);
  assert.equal(C.drawsForChance(0.3, 0.5), 231);
  assert.equal(C.drawsForChance(0.3, 0.9), 767);
  assert.ok(C.gachaChance(0.3, 231) >= 0.5 && C.gachaChance(0.3, 230) < 0.5);
  // at least k copies (binomial), checked against a plain sum
  const plain = (p, n, k) => { let below = 0; for (let i = 0; i < k; i++) { let c = 1; for (let j = 0; j < i; j++) c = c * (n - j) / (j + 1); below += c * p ** i * (1 - p) ** (n - i); } return 1 - below; };
  for (const [rate, n] of [[0.3, 300], [0.5, 120], [0.25, 1000], [3, 50]]) for (const k of [1, 2, 3, 4, 5]) assert.ok(Math.abs(C.gachaAtLeast(rate, n, k) - plain(rate / 100, n, k)) < 1e-9, rate + '% ' + n + ' ' + k);
  assert.ok(Math.abs(C.gachaAtLeast(0.3, 300, 1) - C.gachaChance(0.3, 300)) < 1e-12);
  assert.equal(C.gachaAtLeast(0.3, 2, 3), 0);
  assert.equal(C.gachaAtLeast(0.3, 9999999, 5), 1);
  assert.equal(C.gachaAtLeast(100, 3, 3), 1);
  assert.equal(C.gachaAtLeast(0, 300, 1), 0);
});

test('기교 계산기 (1.70.0)', () => {
  const skill = id => D.TEC.skills.find(s => s.id === id);
  const at = (id, sl, auras) => C.tecSkillRate(skill(id), sl, auras);
  // aura from the picked slots; only these summons (user, 1.70.0)
  assert.deepEqual(D.TEC.stones.map(s => s.name + s.up + ':' + s.plus), ['장군250:170', '장군230:160', '금주5돌:180', '금주4돌:150', '마그나:170']);
  assert.deepEqual(Object.values(D.TEC.extras).map(e => e.sub.name + e.sub.plus), ['육룡석40', '창공의 쐐기30']);
  const pick = (mine, friend, more) => C.tecAuras(Object.assign({ mine, friend, sub: false, boost: { optimus: 0, magna: 0 }, angel: false }, more), D.TEC);
  const all = { sub: true, boost: { optimus: 1, magna: 5 }, angel: true };
  assert.deepEqual(pick('optimus170', 'optimus160'), { optimus: 330, magna: 0, odious: 0 });
  assert.deepEqual(pick('optimus170', 'optimus170', all), { optimus: 430, magna: 0, odious: 0 }); // 육룡석 40 + 부스트 30 + 서폿 20
  assert.deepEqual(pick('magna170', 'magna170', all), { optimus: 0, magna: 490, odious: 0 }); // 쐐기 30 + 부스트 100 + 서폿 20
  assert.deepEqual(pick('odious180', 'optimus160', all), { optimus: 250, magna: 0, odious: 180 });
  assert.deepEqual(pick('odious180', null, all), { optimus: 0, magna: 0, odious: 180 });
  // 관파: from 280%, reached by one kind alone
  assert.deepEqual([[280, 0, 0], [279, 0, 0], [0, 270, 180], [0, 0, 300], [0, 0, 0]].map(([optimus, magna, odious]) => C.tecPierce({ optimus, magna, odious }, D.TEC)), [true, false, false, true, false]);
  // the skill table: every skill has its own cell
  assert.ok(D.TEC.skills.every(s => D.TEC.sizes.includes(s.size) && s.row && !/[(]|II/.test(s.row)));
  assert.equal(new Set(D.TEC.skills.map(s => [s.frame, s.row, s.size].join())).size, D.TEC.skills.length);
  const own = { optimus: 300, magna: 280, odious: 0 };
  // 장군 5돌 both sides (300%): 대 40, II 48, 소 12, 중 26, 특대 80
  assert.deepEqual(['ws-tec', 'sk-tec-3-3-2', 'sk-tec-1-1', 'sk-tec-1-2', 'sk-tec-1-4'].map(id => at(id, 15, own)), [40, 48, 12, 26, 80]);
  const total = list => C.tecTotal(list.map(([id, sl]) => ({ skill: skill(id), sl })), own);
  assert.equal(total([['sk-tec-3-3-2', 15], ['ws-tec', 15], ['sk-tec-1-1', 15]]).total, 100);
  // 방진 280%: 대 38 × 2 + 중 24.7 = 100.7 → the 0.7 over adds 0.35 critical damage
  assert.deepEqual(total([['sk-tec-m-2-3', 15], ['sk-tec-m-2-3', 15], ['sk-moment-m-1', 15]]), { total: 100.7, rate: 100, over: 0.7, bonus: 50.35, average: 50.35 });
  // each skill follows its own aura only
  assert.equal(at('sk-moment-k-1-2', 15, own), 7.8);
  assert.equal(at('sk-moment-k-1-2', 15, { odious: 100 }), 15.6);
  assert.deepEqual(total([]), { total: 0, rate: 0, over: 0, bonus: 50, average: 0 });
  assert.equal(total(Array(6).fill(['sk-tec-1-4', 15])).bonus, 100, 'critical damage stops at +100%');
  assert.equal(new Set(D.TEC.skills.map(s => s.id)).size, D.TEC.skills.length);
  assert.ok(D.TEC.skills.every(s => s.rate[15] && !s.name.includes('세피라') && Object.keys(s.rate).every(l => l === '15' || l === '20')), 'SL15 / SL20 only, no 세피라');
  const file = (...p) => assert.ok(fs.existsSync(path.join(__dirname, '..', 'img', ...p)), p.join('/'));
  for (const s of D.TEC.skills) file('glossary', s.icon + '.webp');
  for (const x of [...D.TEC.stones, ...Object.values(D.TEC.extras).map(e => e.sub), D.TEC.angel]) file('tec', x.pic + '.webp');
  for (const e of Object.values(D.TEC.extras)) file('glossary', e.boost.icon + '.webp');
});

test('고기 계산기 (1.50.0)', () => {
  const full = x => Object.assign({ honor: D.GW_STAGES.find(s => s.id === x.stage).honor }, x);
  const { ex, hell90, goals } = D.GW_MEAT;
  const plan = (need, meat, clump, stage) => C.meatPlan(need, { meat, clump }, full(goals.find(g => g.stage === stage)), full(hell90), full(ex));
  // 20억 from nothing: 250헬 25 runs = 왕고기 500 → 90헬 385 (1.3 each) = 고기 1,925 → EX+ 94 (20.5 each)
  assert.deepEqual(plan(2e9, 0, 0, 'h250'), { runs: 25, clump: 500, runs90: 385, meat: 1925, runsEx: 94, honor: 25 * 75250000 + 385 * 310000 + 94 * 127600 });
  // held meat comes off first; enough of both means nothing to farm
  assert.deepEqual([plan(2e9, 500, 300, 'h250')].map(p => [p.meat, p.clump, p.runs]), [[350, 220, 26]]);
  assert.deepEqual([plan(1e8, 9999, 9999, 'h250')].map(p => [p.meat, p.clump, p.runs90, p.runsEx, p.runs]), [[0, 0, 0, 0, 2]]);
  assert.equal(plan(0, 0, 0, 'h250').honor, 0);
  assert.equal(plan(-5, 0, 0, 'h250').runs, 0);
  // stages that cost 고기 never ask for 왕고기
  for (const s of ['h200', 'h150', 'h100']) assert.equal(plan(5e8, 100, 0, s).clump, 0);
  // always reaches the target, and one run fewer would not
  for (const need of [1, 3e7, 1.234e9, 5e9, 9.99e10]) for (const s of goals.map(g => g.stage)) {
    const p = plan(need, 137, 41, s);
    assert.ok(p.honor >= need, s + ' ' + need);
    assert.ok((p.runs - 1) * full(goals.find(g => g.stage === s)).honor < need);
  }
});

test('육성 재료 data (1.50.0)', () => {
  const M = require('../js/material-data.js');
  assert.deepEqual(M.TARGETS.map(t => t.name), ['십천중', '십현자', '아카룸 무기', '종말 무기', '파괴 무기', '레반스 무기', '드라고닉']);
  const used = new Set();
  for (const t of M.TARGETS) {
    assert.equal(new Set(t.steps.map(s => s.id)).size, t.steps.length, t.name + ' step ids');
    assert.deepEqual(t.groups.flatMap(g => g.steps.map(s => s.id)), t.steps.map(s => s.id), t.name + ' rows show every step once');
    for (const s of t.steps) {
      assert.equal(new Set(s.cost.map(c => c[0])).size, s.cost.length, `${t.name} ${s.name}: an item is listed twice`);
      for (const [key, n] of s.cost) { used.add(key); assert.ok(M.ITEMS[key], key); assert.ok(Number.isInteger(n) && n > 0, key); }
    }
  }
  assert.deepEqual(Object.keys(M.ITEMS).filter(k => !used.has(k)), []);
  assert.equal(new Set(Object.values(M.ITEMS).map(i => i.name)).size, Object.keys(M.ITEMS).length, 'two items share a name');
  for (const i of [...Object.values(M.ITEMS), ...M.TARGETS]) assert.ok(fs.existsSync(path.join(__dirname, '..', i.img)), i.img);
  // 1.55.0 (user): every item says where to get it, two places at most (items that differ per summon: one place each)
  const none2 = ['crystal', 'rupie'];
  assert.deepEqual(Object.keys(M.ITEMS).filter(k => !M.SOURCES[k]), none2);
  assert.deepEqual(Object.keys(M.SOURCES).filter(k => !M.ITEMS[k]), []);
  for (const [k, s] of Object.entries(M.SOURCES)) assert.ok(s.by ? ['showdown', 'nalhe'].includes(k) : s.length >= 1 && s.length <= 2, k);
  // 1.56.0 (user): real farming spots only. No event rewards for what can be farmed any time (다마스커스 해정 excepted), 훈장 only for what cannot
  const from = w => Object.keys(M.SOURCES).filter(k => !M.SOURCES[k].by && M.SOURCES[k].some(s => s.includes(w)));
  assert.equal(M.ITEMS.sand.name, '모래시계');
  assert.deepEqual(from('훈장').sort(), ['agate', 'lapis', 'sunlight']);
  assert.deepEqual(from('이벤트').sort(), ['adamant', 'dama']);
  assert.deepEqual(from('휘광').sort(), ['astaroth', 'distinction', 'shard']);
  assert.deepEqual(from('FP').sort(), ['hq', 'sunlight']);
  // 1.57.0 (user): short words, the place and at most one condition; no drop averages or asides
  for (const [k, s] of Object.entries(M.SOURCES)) for (const x of s.by || s) assert.ok(x.length <= 32 && !/판당|스킵|에요|아요|\(.*\(/.test(x), k + ': ' + x);
  for (const t of M.TARGETS) for (const x of [t.note, ...t.steps.map(s => s.note)]) assert.ok(!x || (x.length <= 40 && !/[ぁ-ん一-龥]|[에아어해]요/.test(x)), x);
  for (const k of ['showdown', 'nalhe']) for (const n of ['저스티스', '행드맨', '데스', '템퍼런스', '데빌', '타워', '스타', '문', '선', '저지먼트']) assert.equal(M.SOURCES[k].by.slice(1).join('·').split(/[·:/ ]+/).filter(x => x === n).length, 1, k + n);
  // 아카룸 소환석, SR to 5돌 (kamigame's totals)
  const ev = M.TARGETS.find(t => t.id === 'evoker'), sm = new Map(M.total(ev, new Set(ev.steps.filter(s => /^s\d$/.test(s.id)).map(s => s.id))));
  assert.deepEqual(['sephira', 'astra', 'idean', 'verum', 'haze', 'afrag'].map(k => sm.get(k)), [107, 108, 57, 552, 83, 30]);
  // sums: 아카룸 무기 (신세계의 주춧돌) whole way (checked against kamigame), and the list keeps its shape with nothing chosen
  const world = M.TARGETS.find(t => t.id === 'world'), all = new Map(M.total(world, new Set(world.steps.map(s => s.id))));
  assert.deepEqual(['nwq', 'luster', 'veritas', 'verum', 'astra', 'idean', 'jewel', 'sand'].map(k => all.get(k)), [90, 230, 640, 700, 440, 330, 50, 3]);
  const none = M.total(world, new Set());
  assert.deepEqual(none.map(x => x[0]), [...all.keys()]);
  assert.ok(none.every(x => x[1] === 0));
});

test('항 체크 data and rules (1.51.0 추격, 1.52.0 every buff, 1.53.0 without the ones that say nothing, 1.54.0 귀걸이 and 천사항)', () => {
  const E = require('../js/buff-data.js');
  const g = globalThis; g.GBF_UI = g.GBF_UI || { h: () => null };
  require('../js/stack.js');
  const { BUFFS, MORE, ROWS, sidesOf, relation } = g.GBF_STACK;
  assert.ok(ROWS.length > 800);
  // 1.60.0 (user): buffs without a confirmed side stay out. 1.61.0 (user): every side the wiki does confirm is shown.
  assert.deepEqual(BUFFS.map(b => b.id), ['echo', 'amp', 'sup', 'hon', 'atk', 'ta', 'lim', 'cbg', 'def', 'cut']);
  const bySource = { echo: ['ca', 'su'], ta: ['ca', 'su'], cbg: ['sk', 'ca', 'su', 'pa'], atk: ['su'], def: ['su'] }; // the wiki itself splits these by how they are given
  for (const r of ROWS) if (['sk', 'ca', 'su', 'pa', 'st'].includes(r.side)) assert.ok((bySource[r.buff] || []).includes(r.side), r.buff + r.side + r.name);
  // the ability number at the icon's top right: 1–4 on character abilities; 1.65.0 (user): support skills, 오의 and weapon skills say so, and no character is left without either
  assert.ok(ROWS.every(r => /^([1-4]|오의|서폿|스킬)?$/.test(r.no) && (!r.no || r.icon >= 0) && (!/^[1-4]$/.test(r.no) || r.kind === 'c')));
  assert.deepEqual(ROWS.filter(r => (r.kind === 'c' || r.kind === 'w') && r.icon >= 0 && !r.no).map(r => r.wiki + '|' + r.skill), []);
  const no = (n, skill) => (ROWS.find(r => r.wiki === n && r.skill === skill) || {}).no;
  assert.deepEqual([no('Tien', 'Stardust'), no('Tien', "Ten-Wolf's Triumph"), no('Tien (Halloween)', 'Spectral Light'), no('Alanaan', 'Renatian Creed'), no('Naoise (Fire)', 'x')], ['3', '4', '3', '2', undefined]);
  assert.equal(no('Percival (Grand)', 'Cardinal Procession'), '서폿'); assert.equal(no('Percival (Grand)', 'Stolze Flamme'), '오의');
  assert.deepEqual([no('New Generations', 'Nagareboshi Kiseki'), no('Rackam (Grand)', 'Guiding Firearm'), no('Zooey', 'The Last Wish'), no('Yuel (Water)', 'Starlit Sky')], ['4', '4', '3', '1']);
  const amount = b => { const a = ROWS.filter(r => r.buff === b); return a.filter(r => r.amount).length / a.length; };
  assert.ok(amount('echo') > .9 && amount('cut') === 1 && amount('sup') > .98 && amount('hon') > .7, 'amounts are filled in');
  assert.deepEqual(ROWS.filter(r => r.buff === 'cbg' && !r.amount).map(r => r.name).sort(), ['닥터', '마법전사', '파이터 오리진']); // the wiki gives no number for these three
  assert.equal(ROWS.find(r => r.wiki === 'Percival' && r.skill === 'Traeumerei' && r.buff === 'echo').amount, '30%'); // not the 60% of its 혼신
  assert.equal(ROWS.find(r => r.wiki === 'Percival' && r.skill === 'Traeumerei' && r.buff === 'hon').amount, '~60%');
  const cut = ROWS.filter(r => r.buff === 'cut'), sk = (side, who) => cut.filter(r => r.side === side && (!who || r.who === who));
  assert.equal(relation(sk('Ask', 'all')[0], sk('Ask', 'all')[1]), 'one');  // same kind, same source
  assert.equal(relation(sk('Ask', 'all')[0], sk('Asu')[0]), 'both');         // same kind, another source
  assert.equal(relation(sk('Ask', 'all')[0], sk('Wsk')[0]), 'both');         // another kind
  const pp = ROWS.filter(r => r.side === 'pp'); assert.equal(relation(pp[0], pp[1]), 'both');
  const lim = side => ROWS.filter(r => r.buff === 'lim' && r.side === side); assert.equal(relation(lim('na')[0], lim('na')[1]), 'one'); assert.equal(relation(lim('na')[0], lim('ab')[0]), 'both');
  for (const b of BUFFS) for (const el of 'FWENLD') assert.ok(ROWS.some(r => r.buff === b.id && (r.el === el || r.el === '*')), b.id + el + ' is not an empty page');
  assert.ok(BUFFS.every(b => sidesOf(b.id).every(s => s[0] !== 'x' && !/미확인/.test(s[1] + s[3]))) && ROWS.every(r => r.side !== 'x'));
  for (const e of E.ENTS) assert.ok(e[2] && e[5] < E.SHEETS[e[4]] && !/undefined/.test(e[2] + e[3]), e.join());
  for (const r of ROWS) {
    assert.ok(BUFFS.some(b => b.id === r.buff) && sidesOf(r.buff).some(s => s[0] === r.side), [r.buff, r.side, r.name].join());
    assert.ok(['me', 'one', 'all'].includes(r.who) && r.skill, r.name + r.buff);
    assert.ok(Number.isInteger(r.icon) && (r.icon < 1000 ? r.icon < E.ICONS[0] : r.icon - 1000 < E.ICONS[1]), r.name + r.skill);
  }
  for (const b of BUFFS) assert.ok(ROWS.some(r => r.buff === b.id), b.id);
  // summon calls have no ability icon; everyone else shows which skill it is
  const bare = ROWS.filter(r => r.icon < 0 && 'cj'.includes(r.kind) && r.skill !== '마나베리'); // a 마나베리 is its own picture
  assert.ok(bare.length <= 5, bare.map(r => r.name + r.skill).join());
  for (const s of [...Object.keys(E.SHEETS), 'S', 'S2', 'B']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'img', 'echo', s + '.webp')), s);
  assert.ok(ROWS.every(r => !/수영복|유카타|할로윈|크리스마스|발렌타인|리미티드|드레스업/.test(r.name.replace(/ \([^)]*\)$/, ''))), 'no season words in the shown names');
  const f = (buff, side, name, el = 'F') => { const r = ROWS.find(r => r.buff === buff && r.side === side && r.name === name && (r.el === el || r.el === '*')); assert.ok(r, buff + side + name); return r; };
  const e = (side, name) => f('echo', side, name);
  assert.equal(relation(e('a', '유엘'), e('a', '알라난')), 'one');     // same side, both for the party
  assert.equal(relation(e('a', '유엘'), e('b', '퍼시발')), 'both');    // different sides
  assert.equal(relation(e('b', '퍼시발'), e('b', '그레아')), 'both');  // self-only on two characters
  assert.equal(relation(e('a', '유엘'), e('a', '테레즈')), 'one');     // party buff meets a self-only one on 테레즈
  assert.equal(relation(e('u', '미카엘'), e('u', '하우헤트')), 'both'); // unique works with everything
  // 1.54.0 (user): 증뎀 of 귀걸이 shares the 통상항 even with another character's self-only buff (the wearer may be that character); 서포트 B works beside it
  const ear = f('sup', 'std', '귀걸이'), std = who => ROWS.find(r => r.buff === 'sup' && r.side === 'std' && r.who === who && r.name !== '귀걸이');
  assert.equal(relation(ear, std('all')), 'one'); assert.equal(relation(ear, std('me')), 'one');
  assert.equal(relation(ear, ROWS.find(r => r.buff === 'sup' && r.side === 'pB')), 'both');
  // 1.65.0 (user): 발프검 오의 and 롬페야 오의 are both 킨 (통상항); 발프검's weapon skill and 천원베리 work beside them
  const sup = (side, name) => f('sup', side, name, 'N'), bal = sup('std', '발프검'), rom = sup('std', '롬페야'), man = sup('wm', '발프검'), cheon = sup('mn', '천원베리');
  assert.deepEqual([bal, rom, man].map(r => [r.no, r.amount]), [['오의', '5만'], ['오의', '5만'], ['스킬', '5만']]);
  assert.equal(relation(bal, rom), 'one'); for (const r of [bal, rom, cheon, ear]) assert.equal(relation(man, r), 'both'); assert.equal(relation(cheon, bal), 'both');
  assert.deepEqual([cheon.amount, cheon.who, f('ta', 'u', '천원베리').amount], ['~10만', 'all', '~20%']); assert.equal(relation(cheon, sup('mn', '우로베리')), 'one');
  assert.equal(relation(f('atk', 'pp', '다크랩처베리'), f('atk', 'u', '부르로네베리')), 'both');
  assert.ok(!ROWS.some(r => r.buff === 'echo' && r.name === '에우로페베리' && r.el !== 'W'));
  const angel = f('amp', 'se', '천사 무기');
  for (const n of ['오메가 무기', '파무']) assert.equal(relation(angel, f('amp', 'se', n)), 'one', n);
  for (const el of 'FWENLD') for (const [b, n] of [['sup', '귀걸이'], ['amp', '천사 무기'], ['amp', '오메가 무기'], ['amp', '파무']]) assert.ok(ROWS.some(r => r.buff === b && r.name === n && (r.el === el || r.el === '*')), el + n);
  for (const [id, list] of Object.entries(MORE)) { assert.ok(BUFFS.some(b => b.id === id), id); assert.ok(list.every(m => ['one', 'add', 'mul'].includes(m[0]) && m[1] && typeof m[2] === 'string'), id); } // 1.57.0: no text when the chip (더해짐·곱해짐) already says it
  const any = (buff, side, n = 0) => ROWS.filter(r => r.buff === buff && r.side === side && r.who === 'all')[n];
  assert.equal(relation(any('hon', 'T'), any('hon', 'T', 1)), 'one');
  assert.equal(relation(any('hon', 'T'), ROWS.find(r => r.buff === 'hon' && r.side === 'S')), 'both');
  // 1.64.0 (user): 레이지3 and other job skills were missing. 단면 (ordinary single buffs), 양면 and the two stackable sides are four sides.
  const rage = f('atk', 'sg', '레이지3'); assert.deepEqual([rage.amount, rage.who, rage.skill], ['30%', 'all', 'Rage III']);
  assert.equal(relation(rage, f('atk', 'sg', '베르세르크')), 'one'); assert.equal(relation(rage, f('atk', 'sg', '마기사')), 'one');
  assert.equal(relation(rage, any('atk', 'dl')), 'both'); assert.equal(relation(rage, f('atk', 'T', '럼버잭')), 'both'); assert.equal(relation(rage, f('atk', 'as', '마리아치')), 'both');
  assert.deepEqual([...new Set(ROWS.filter(r => r.buff === 'atk' && r.side === 'S').map(r => r.wiki))].sort(), ['Fraux', 'Izmir', 'Narmaya (Summer)']); // stackable on one character only
  for (const [b, side, n] of [['def', 'sg', '오라'], ['cut', 'Ask', '홀리 세이버'], ['cut', 'rAsk', '리플렉션'], ['hon', 'S', '브레이브 소울'], ['cbg', 'sk', '오거'], ['ta', 'sS', '듀얼 임펄스3']]) f(b, side, n);
});

test('monthly shop order from [편집] ▲▼ (1.40.0)', () => {
  const ids = m => C.resolveGroups(D.GROUPS, C.normalizeMonthly ? C.normalizeMonthly(m) : m, D.KINDS).map(g => g.id);
  const base = ids({});
  assert.equal(base[base.length - 1], 'dailybonus');
  // a saved order is followed
  const moved = base.slice(); [moved[0], moved[1]] = [moved[1], moved[0]];
  assert.deepEqual(ids({ order: moved }), moved);
  // a shop missing from an older saved order (a new default) lands before the next shop that follows it by default
  const old = moved.filter(id => id !== 'armilla');
  const got = ids({ order: old });
  assert.equal(got.indexOf('armilla'), got.indexOf('solomon') - 1);
  assert.equal(got.indexOf('solomon'), got.indexOf('point') - 1);
  assert.equal(got.indexOf('point'), got.indexOf('dailybonus') - 1);
  // unknown ids are dropped; an old custom shop goes above 데일리 보너스
  const withCustom = ids({ order: ['nope', ...old], custom: { groups: [{ id: 'g-1', name: 'x' }], items: {} } });
  assert.deepEqual(withCustom.slice(-3), ['point', 'g-1', 'dailybonus']);
  assert.ok(!withCustom.includes('nope'));
  assert.deepEqual(C.orderGroups([{ id: 'a' }, { id: 'b' }], []).map(g => g.id), ['a', 'b']);
});
