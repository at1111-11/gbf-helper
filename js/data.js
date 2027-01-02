// Built-in data. Monthly limits were checked on gbf.wiki on 2026-11-25.
// Shop and item pictures were saved once from gbf.wiki and ship inside the extension (img/).
// Treasure hunt numbers follow liliel's トレハン計算機 ver0.31 (liliel.web.fc2.com/gbf).
(function (root) {
  const KINDS = {
    gold: { label: '골드문', full: '골드문 (金月)', img: 'img/item-gold.webp' },
    half: { label: '반홍', full: '하프 엘릭서 (AP 75 회복)', img: 'img/item-half.webp' },
    seed: { label: '시드', full: '소울 시드 (BP 1 회복)', img: 'img/item-seed.webp' },
    quartz: { label: '쿼츠', full: '신세계 쿼츠 (New World Quartz)', img: 'img/item-quartz.webp' },
    armilla: { label: '옵변권', full: '아티팩트 옵션 변경권 (Enigmatic Armilla)', img: 'img/item-armilla.webp' },
    ticket: { label: 'SR 티켓', full: 'SR 티켓 (SR 이상 확정)', img: 'img/item-srticket.webp' },
    bonus: { label: '보너스 티켓', full: '보너스 티켓 (포인트샵)', img: 'img/item-bonus.webp' },
    other: { label: '기타', full: '직접 추가한 항목', img: '' }
  };

  // hint: the note behind the "!" next to the shop name.
  // qty: amount per step. steps: how many separate trades make up the item (default 1).
  const GROUPS = [
    {
      id: 'fp', name: 'FP 교환', sub: '팔로 포인트', img: 'img/shop-fp.webp',
      items: [
        { id: 'fp-gold', kind: 'gold', qty: 1, cost: '1,000 FP' },
        { id: 'fp-half', kind: 'half', qty: 100, cost: '개당 10 FP · 전부 1,000 FP' },
        { id: 'fp-seed', kind: 'seed', qty: 200, cost: '개당 5 FP · 전부 1,000 FP' },
        // 1.66.0 (user): SR/SSR ticket, 2 a month at 1,000 FP each (gbf.wiki FP, 2026-12-31).
        { id: 'fp-ticket', kind: 'ticket', qty: 2, label: 'SR 티켓', cost: '장당 1,000 FP · 전부 2,000 FP' }
      ]
    },
    {
      id: 'pendant', name: '펜던트', sub: '펜던트 교환', img: 'img/shop-pendants.webp',
      items: [
        { id: 'pendant-gold', kind: 'gold', qty: 1, cost: '1,000 펜던트' }
      ]
    },
    {
      id: 'casino', name: '카지노', sub: '경품 교환', img: 'img/shop-casino.webp',
      items: [
        { id: 'casino-half', kind: 'half', qty: 100, cost: '개당 1,500칩 · 전부 150,000칩' },
        { id: 'casino-seed', kind: 'seed', qty: 200, cost: '개당 500칩 · 전부 100,000칩' }
      ]
    },
    {
      id: 'skyleap', name: '스카이립', sub: '스카이립 포인트', img: 'img/shop-skyleap.webp',
      items: [
        { id: 'skyleap-half', kind: 'half', qty: 100, cost: '10개 묶음 × 10회 · 묶음당 300pt' },
        { id: 'skyleap-seed', kind: 'seed', qty: 200, cost: '10개 묶음 × 20회 · 묶음당 100pt' }
      ]
    },
    {
      id: 'daily', name: '데일리 포인트', sub: '로그인 포인트', img: 'img/shop-daily.webp',
      items: [
        { id: 'daily-half', kind: 'half', qty: 150, cost: '5개 묶음 × 30회 · 묶음당 10pt' },
        { id: 'daily-seed', kind: 'seed', qty: 450, cost: '15개 묶음 × 30회 · 묶음당 10pt' }
      ]
    },
    {
      id: 'treasure', name: '트레저 교환', sub: '트레저 종류마다', img: 'img/shop-treasure.webp',
      hint: '코옵 → 호스트 퀘스트 → 아이템 → 트레져 → 리커버리 아이템으로 더 많은 반홍을 편리하게 교환할 수 있어요.',
      items: [
        // 반홍: the user writes the total (co-op host quests trade many more than 20 × 13).
        { id: 'treasure-half', kind: 'half', qty: 260, userTotal: true, cost: '트레저 10개당 1개 · 코옵 호스트 퀘스트 교환도 가능' },
        { id: 'treasure-seed', kind: 'seed', qty: 50, perKind: true, cost: '트레저 4개당 1개 · 종류마다 50개' }
      ]
    },
    {
      // Replicard Sandbox monthly event (gbf.wiki, November 2026): quartz 4 missions × 5 + 2 Denas shops × 10 = 40,
      // and 반홍 150 in each of the 2 Denas shops. label: short word shown in the chip before the icon.
      id: 'sandbox', name: '샌드박스', sub: '리플리카드 샌드박스 월간', img: 'img/shop-sandbox.webp',
      items: [
        { id: 'sandbox-mission', kind: 'quartz', qty: 20, label: '미션', cost: '월간 미션 4개 × 5개' },
        { id: 'sandbox-trade', kind: 'quartz', qty: 20, label: '상점', cost: '디나스 교환소 2곳 × 10개' },
        { id: 'sandbox-half', kind: 'half', qty: 300, cost: '디나스 교환소 2곳 × 150개' }
      ]
    },
    {
      // 1.39.0 (user): 셰로샵 트레저 교환 — 모래시계(Eternity Sand) 1개 → 아티팩트 옵변권 2개, 한 달 10번 (gbf.wiki Shop, 10/mo).
      id: 'armilla', name: '옵변권', sub: '셰로샵 모래시계 교환', img: 'img/shop-armilla.webp',
      hint: '셰로샵 → 파워업 (우측끝) → 아티팩트에 있어요. 필수 교환은 아니니 시계와 옵변권 여유에 따라 선택하세요.',
      items: [
        { id: 'armilla-sand', kind: 'armilla', qty: 20, cost: '모래시계 1개당 2개 × 10회 · 셰로샵 트레저 교환' }
      ]
    },
    {
      // 1.73.0 (user): 옵변권 1 a month in the 솔로모나스 shop. Its own row and banner (user); the picture is drawn with the Solomonis ring.
      id: 'solomon', name: '솔로모나스', sub: '솔로모나스 상점', img: 'img/shop-solomon.webp',
      items: [
        { id: 'solomon-armilla', kind: 'armilla', qty: 1 }
      ]
    },
    {
      // 1.67.0 (user): 포인트샵 보너스 티켓 5 a month; both pictures are the user's own screenshots.
      id: 'point', name: '포인트샵', sub: '포인트샵 교환', img: 'img/shop-point.webp',
      items: [
        { id: 'point-bonus', kind: 'bonus', qty: 5, label: '보너스 티켓' }
      ]
    },
    {
      // Login bonus calendar (changes every month since August 2025): nothing to count, just a check that it was looked at.
      // check: the chip shows only its name and adds nothing to the totals (qty 0).
      // last: stays the bottom row, under shops the user adds in [배너 편집] too (1.39.0, user: everything added goes above it).
      id: 'dailybonus', name: '데일리 보너스', sub: '로그인 보너스 달력', img: 'img/shop-dailybonus.webp', last: true,
      items: [
        { id: 'dailybonus-check', kind: 'other', qty: 0, name: '누락 확인', check: true, cost: '이번 달 로그인 보너스를 빠짐없이 받았는지 확인' }
      ]
    }
  ];

  // Weekly caps (reset every Monday 05:00). up: a checkbox that raises the number.
  // 아티팩트: drop-rate boost for the first 50 artifacts a week, 75 with the Premium Pass (gbf.wiki Premium Pass).
  // FP: weekly cap 5,000, doubled during FP campaigns (gbf.wiki FP). 보정석: weekly quest reward (user).
  const WEEKLY = [
    { id: 'artifact', name: '아티팩트', img: 'img/item-artifact.webp', qty: 50, up: { key: 'pass', label: '패스', qty: 75 }, tip: '아티팩트 드롭률 대폭 UP 상한 (프리미엄 패스면 75)' },
    { id: 'fp', name: 'FP', img: 'img/item-fp.webp', qty: 5000, up: { key: 'double', label: '2배', qty: 10000 }, tip: '주간 FP 획득 상한 (2배 이벤트면 10,000)' },
    { id: 'crystal', name: '보정석', img: 'img/item-crystal.webp', qty: 100, tip: '주간 퀘스트 보정석' }
  ];

  // Treasure hunt (트헌) calculator tables.
  const TREHUN_LEVELS = [0, 20, 22, 24, 26, 28, 31, 35, 40, 50, 70];
  const TEARS = [
    { rate: 0, qty: 0 },
    { rate: 2, qty: 1 },
    { rate: 5, qty: 3 },
    { rate: 7, qty: 5 },
    { rate: 10, qty: 10 },
    { rate: 15, qty: 10, premium: true }
  ];
  // img: small pictures from gbf.wiki (img/party/), so players can spot the right thing.
  const P = name => `img/party/p-${name}.webp`;
  const WEAPONS = [
    { id: 'none', label: 'X', v: 0 },
    { id: 'banner', label: '셉티안 버너', v: 2, img: P('banner') },
    { id: 'snowflake', label: '스노우플레이크', v: 2, img: P('snowflake') },
    { id: 'oliver', label: '올리버', v: 5, img: P('oliver') },
    { id: 'damascus', label: '다마스커스 나이프', v: 10, img: P('damascus') }
  ];
  const FRIEND_STONES = [
    { id: 'none', label: 'X', v: 0 },
    { id: 'nobiyo4', label: '노비요 4돌', v: 15, img: P('nobiyo') },
    { id: 'white3', label: '화이트 래빗 3돌', v: 15, img: P('white') },
    { id: 'black3', label: '블랙 래빗 3돌', v: 15, img: P('black') },
    { id: 'godrabbit', label: '갓 래빗', v: 20, img: P('godrabbit') },
    { id: 'kaguya0', label: '카구야 노돌', v: 20, img: P('kaguya') },
    { id: 'kaguya3', label: '카구야 3돌', v: 25, img: P('kaguya') },
    { id: 'kaguya4', label: '카구야 4돌', v: 30, img: P('kaguya') }
  ];
  const MY_STONES = [
    FRIEND_STONES[0],
    { id: 'godrabbit-sub', label: '갓 래빗 (서브)', v: 3, img: P('godrabbit') },
    ...FRIEND_STONES.slice(1)
  ];
  const PARTY_IMG = { essel: P('essel'), richard: P('richard'), minic: P('mimic'), dbee: P('dbee'), book: 'img/party/p-liber.jpg' };
  // 고전장 HELL box rates. 90~200 are the reference calculator's estimates; 250 is 4.5% (the reference's unlabeled 4.5%, confirmed by the user).
  const BOX_PRESETS = [
    { v: 2, label: '90헬' },
    { v: 2.5, label: '95헬' },
    { v: 3, label: '100헬' },
    { v: 3.5, label: '150헬' },
    { v: 4, label: '200헬' },
    { v: 4.5, label: '250헬' }
  ];
  // Chance that a box holds the 극성기 (fixed, as the reference calculator's default).
  const ITEM_RATE = 8;
  const TREASURE_KINDS_MAX = 13;

  // 극성기 파편 (極星の晶核), from kamigame.jp item page (checked 2026-11-25).
  // gachaBoxes: 고전장 戦貨 box gacha up to box 60 · oldBoxes: 果報の古箱 cap per event (1 each) · grind: per weapon broken down.
  // final = 4돌(最終上限解放), beyond = 5돌, awaken = 覚醒. Total 295 excludes the 15 for trading a weapon.
  const STELLAR = { gachaBoxes: 60, oldBoxes: 50, grind: 15, final: 45, beyond: 80, awaken: 170 };

  const TREHUN_DEFAULTS = {
    boxBase: 2, itemBase: ITEM_RATE, trehun: 0, tears: 4, tearsMul: 1, crew: 20,
    essel: 10, richard: false, minic: false, artifact: 0,
    weapon: 'none', dbee: false, myStone: 'kaguya4', friendStone: 'kaguya4',
    book: false, bookSlot: 'gear', coexist: false
  };
  // 고전장 (Unite and Fight). HP and honors (solo) from gbf.wiki Unite and Fight September/November 2026 pages;
  // DEF from kamigame 防御値一覧. Checked 2026-11-26.
  // 2026-12-30 (user): EX+ and 90헬 HP become 1.4 times (35,000,000 / 50,000,000 before); from 95헬 on HP, DEF and test targets
  // are blank (hp null, def '') until the new values are known.
  // defLater: DEF drops to this partway through the fight (kamigame shows it as 14→13).
  // Pictures: last event's (September 2026) Nightmare quest banners and gbf.wiki Raids lobby icons, saved in img/raids/.
  const GW_STAGES = [
    { id: 'exp', name: 'EX+', img: 'img/raids/ex-plus.webp', hp: 49000000, def: '10', honor: 127600, cost: '30 AP' },
    { id: 'h90', name: '90헬', hell: 90, img: 'img/raids/hell-90.webp', hp: 70000000, def: '14', defLater: '13', honor: 310000, cost: '고기 5', costImg: 'img/gw/g-meat.webp' },
    { id: 'h95', name: '95헬', hell: 95, img: 'img/raids/hell-95.webp', hp: null, def: '', honor: 910000, cost: '고기 10', costImg: 'img/gw/g-meat.webp' },
    { id: 'h100', name: '100헬', hell: 100, img: 'img/raids/hell-100.webp', hp: null, def: '', honor: 2650000, cost: '고기 20', costImg: 'img/gw/g-meat.webp' },
    { id: 'h150', name: '150헬', hell: 150, img: 'img/raids/hell-150.webp', hp: null, def: '', honor: 4100000, cost: '고기 20', costImg: 'img/gw/g-meat.webp' },
    { id: 'h200', name: '200헬', hell: 200, img: 'img/raids/hell-200.webp', hp: null, def: '', honor: 20250000, cost: '고기 20', costImg: 'img/gw/g-meat.webp' },
    { id: 'h250', name: '250헬', hell: 250, img: 'img/raids/hell-250.webp', hp: null, def: '', honor: 75250000, cost: '왕고기 20', costImg: 'img/gw/g-clump.webp' }
  ];
  // 고기 계산기 (1.50.0): what one run costs and drops. Drops are averages per solo clear — gbf.wiki Unite and Fight
  // November 2026 calculator (2026-12-22). 왕고기 always comes from 90헬 (user: 90헬 뺑뺑이 is the fastest way).
  const GW_MEAT = {
    ex: { stage: 'exp', drop: 20.5 }, hell90: { stage: 'h90', meat: 5, drop: 1.3 },
    goals: [{ stage: 'h250', clump: 20 }, { stage: 'h200', meat: 20 }, { stage: 'h150', meat: 20 }, { stage: 'h100', meat: 20 }]
  };
  const GW_ELEMENTS = [
    { id: 'fire', label: '화', name: '불', vs: '바람', icon: 'img/icons/elem-fire.png' },
    { id: 'water', label: '수', name: '물', vs: '불', icon: 'img/icons/elem-water.png' },
    { id: 'earth', label: '토', name: '땅', vs: '물', icon: 'img/icons/elem-earth.png' },
    { id: 'wind', label: '풍', name: '바람', vs: '땅', icon: 'img/icons/elem-wind.png' },
    { id: 'light', label: '광', name: '빛', vs: '어둠', icon: 'img/icons/elem-light.png' },
    { id: 'dark', label: '암', name: '어둠', vs: '빛', icon: 'img/icons/elem-dark.png' }
  ];
  // Test fights per element and HELL: the remaining HP% to aim for (user's table, 2026-11-26). target '' = not known yet.
  // 90헬 follows the 1.4 times HP (2026-12-30): 100 - 1.4 x (100 - old target). Old: 화 72.2, 수 69.7, 토 72.6, 풍 74.5, 광 72.2, 암 74.0.
  // debuff = [실전 방깎, 테스트 방깎]; safe = 안전 목표. Entries with debuff or safe values are marked as uncertain.
  const G = name => `img/raids/${name}.webp`;
  const T = (mob, img, target, safe, debuff) => ({ mob, img: G(img), target: target || '', safe: safe || '', debuff: debuff || null });
  const GW_TESTS = {
    fire: { 90: T('이위야 솔로', 'ewiyar', '61.1%'), 95: T('이위야 솔로', 'ewiyar'), 100: T('이위야 레이드', 'ewiyar'), 150: T('이위야 레이드', 'ewiyar') },
    water: { 90: T('윌나스 솔로', 'wilnas', '57.6%'), 95: T('윌나스 솔로', 'wilnas'), 100: T('윌나스 레이드', 'wilnas'), 150: T('윌나스 레이드', 'wilnas') },
    earth: { 90: T('왐듀스 솔로', 'wamdus', '61.6%'), 95: T('왐듀스 솔로', 'wamdus'), 100: T('왐듀스 레이드', 'wamdus'), 150: T('왐듀스 레이드', 'wamdus') },
    wind: { 90: T('가레온 솔로', 'galleon', '64.3%'), 95: T('가레온 솔로', 'galleon'), 100: T('가레온 레이드', 'galleon'), 150: T('가레온 레이드', 'galleon') },
    light: { 90: T('길베르트 PROUD', 'gilbert', '61.1%'), 95: T('길베르트 PROUD', 'gilbert'), 100: T('오시리스', 'osiris'), 150: T('오시리스', 'osiris') },
    dark: { 90: T('루오 솔로', 'luwoh', '63.5%'), 95: T('루오 솔로', 'luwoh'), 100: T('루오 레이드', 'luwoh'), 150: T('루오 레이드', 'luwoh') }
  };
  // 가챠 계산기 (2026-12-07 request). One draw = 300 보정석, a 10연 ticket = 10 draws, 천장 (spark) = 300 draws.
  // GACHA_EVENTS: 보정석 each event gives, as the user gave them; pressing a banner adds one more of that event.
  // Order: fewest 보정석 first, 10연 티켓 (서프라이즈 티켓) always last (2026-12-08 request). It is a 10연 ticket
  // (worth 3,000 보정석, shown that way on its banner), so it adds 10 draws as tickets rather than 보정석.
  const GACHA = { crystalsPerDraw: 300, spark: 300 };
  const GACHA_EVENTS = [
    // 단챠 (the daily 90-yen draw; renamed from 90엔 단챠 2026-12-09) / 월초 플래티넘 / 프리미엄 프라이데이 added 2026-12-09 with the user's amounts
    { id: 'yen90', name: '단챠', crystals: 300 },
    { id: 'shinmetsu', name: '신멸전', crystals: 350 },
    { id: 'platinum', name: '월초 플래티넘', crystals: 500 },
    { id: 'friday', name: '프리미엄 프라이데이', crystals: 600 },
    { id: 'eternals', name: '십천중전기', crystals: 1250 },
    { id: 'rerun', name: '시나복각', crystals: 2300 },
    { id: 'beasts', name: '사상강림', crystals: 3900 },
    { id: 'story', name: '시나리오', crystals: 5100 },
    { id: 'gw', name: '고전장', crystals: 16600 },
    { id: 'surprise', name: '10연', draws: 10, worth: 3000 }
  ];
  // Rate presets for one wanted character (%), plus a box for any other rate.
  // 할로윈 통합 0.2% sits after 수영복/소환석 (2026-12-08 request). Each can be doubled or tripled (rate-up).
  const GACHA_RATES = [
    { id: 'fes', label: '페스', rate: 0.3 },
    { id: 'summer', label: '수영복/소환석', rate: 0.5 },
    { id: 'halloween', label: '할로윈통합', rate: 0.2 },
    { id: 'stone', label: '서불석', rate: 0.25 }
  ];

  // 기교 계산기: critical rate (%) per skill level. Values: gbf.wiki Weapon Skills, checked against kamigame 技巧.
  // 장군 (통상) and 마그나 (방진) skills of the same size have the same numbers; they differ only in the aura that boosts them.
  const TEC = {
    slots: 12, levels: [15, 20],
    // Only the summons people really use (user, 1.70.0 / 1.71.0). kind = the aura it raises, up = level or uncap, plus = aura %.
    // 금주: with the 금주 weapons in the grid fully strengthened.
    stones: [
      { id: 'optimus170', kind: 'optimus', name: '장군', up: '250', pic: 'agni', plus: 170 },
      { id: 'optimus160', kind: 'optimus', name: '장군', up: '230', pic: 'agni', plus: 160 },
      { id: 'odious180', kind: 'odious', name: '금주', up: '5돌', pic: 'belmervolk', plus: 180 },
      { id: 'odious150', kind: 'odious', name: '금주', up: '4돌', pic: 'belmervolk', plus: 150 },
      { id: 'magna170', kind: 'magna', name: '마그나', up: '', pic: 'colossus', plus: 170 }
    ],
    // what else raises the 장군 / 마그나 aura: the sub summon and boost weapons
    extras: {
      optimus: { sub: { name: '육룡석', pic: 'wilnas', plus: 40 }, boost: { icon: 'wp-1040218900', per: 30, max: 3 } },
      magna: { sub: { name: '창공의 쐐기', pic: 'wedge', plus: 30 }, boost: { icon: 'ws-magna', per: 20, max: 5 } }
    },
    angel: { name: '천사', pic: 'michael', plus: 20 },
    pierce: 280, // 관파 works from this aura (%); one kind has to reach it alone (js/glossary.js 관파 weapons)
    frames: [{ id: 'optimus', name: '장군' }, { id: 'magna', name: '마그나' }, { id: 'odious', name: '금주' }],
    sizes: ['소', '중', '대', 'II', '특대'],
    rowIcons: ['sk-ta-tec-1-2', 'sk-moment-m-1'], // rows whose first picture is not the fire one
    // [frame = the aura that multiplies it, name, icon, [SL15, SL20]]; the name gives its row (기교) and size (소) in the skill table
    skills: [
      ['optimus', '기교(소)', 'sk-tec-1-1', [3, 4]],
      ['optimus', '기교(중)', 'sk-tec-1-2', [6.5, 7.5]],
      ['optimus', '기교(대)', 'ws-tec', [10, 11]],
      ['optimus', '기교 II(대)', 'sk-tec-3-3-2', [12]],
      ['optimus', '기교(특대)', 'sk-tec-1-4', [20]],
      ['optimus', '찰나(소)', 'sk-moment-1-1', [3, 4]],
      ['optimus', '찰나(중)', 'sk-moment-3', [6.5, 7.5]],
      ['optimus', '찰나(대)', 'ws-moment', [10, 11]],
      ['optimus', '찰나 II(대)', 'sk-moment-1-3-2', [12]],
      ['optimus', '극기(소)', 'sk-coki-1-1', [3]],
      ['optimus', '극기(중)', 'sk-coki-1', [6.5, 7.5]],
      ['optimus', '인계(소)', 'sk-jinkai-3-1', [3]],
      ['optimus', 'TA·기교(소)', 'sk-ta-tec-2-1', [3]],
      ['optimus', 'TA·기교(중)', 'sk-ta-tec-1-2', [6.5]],
      ['optimus', '회복·기교(대)', 'sk-tec-heal-limit-1-3', [10]],
      ['optimus', '공격·기교(중)', 'sk-blood-rage-3-2', [6.5]],
      ['magna', '기교(소)', 'sk-tec-m-1-1', [3, 4]],
      ['magna', '기교(대)', 'sk-tec-m-2-3', [10, 11]],
      ['magna', '찰나(소)', 'sk-moment-m-2-1', [3, 4]],
      ['magna', '찰나(중)', 'sk-moment-m-1', [6.5, 7.5]],
      ['magna', '극기(소)', 'sk-coki-m-1-1', [3]],
      ['magna', '극기(중)', 'sk-coki-m-1', [6.5, 7.5]],
      ['magna', 'TA·기교(소)', 'sk-ta-tec-m-1-1', [3]],
      ['magna', '회복·기교(중)', 'sk-tec-heal-limit-m-1-2', [6.5]],
      ['magna', '반격·기교(중)', 'sk-will-m-5-1', [6.5]],
      ['odious', '찰나(중)', 'sk-moment-k-1-2', [7.8]],
      ['odious', '회복·기교(중)', 'sk-tec-heal-limit-k-1-2', [7.8]]
    ].map(([frame, name, icon, rates]) => ({
      id: icon, frame, name, icon, row: name.replace(/( II)?\(.*$/, ''), size: / II\(/.test(name) ? 'II' : name.match(/\((.+)\)/)[1], rate: Object.fromEntries(rates.map((r, i) => [[15, 20][i], r]))
    }))
  };

  const data = {
    TEC, GACHA, GACHA_EVENTS, GACHA_RATES,
    KINDS, GROUPS, WEEKLY, TREHUN_LEVELS, TEARS, WEAPONS, MY_STONES, FRIEND_STONES, PARTY_IMG,
    BOX_PRESETS, ITEM_RATE, TREASURE_KINDS_MAX, STELLAR, TREHUN_DEFAULTS, GW_STAGES, GW_MEAT, GW_ELEMENTS, GW_TESTS
  };
  root.GBF_DATA = data;
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
})(typeof globalThis !== 'undefined' ? globalThis : this);
