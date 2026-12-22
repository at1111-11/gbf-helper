// 항 체크 tab (겹침 확인 in 1.53.0, 저널 "겹치는 항" before). Ally buffs that have sides; 1.53.0 (user) left out the ones whose overlap says nothing
// (DA, 약체 성공·내성, 재생, 활성, 항이 없는 버프, 항 미확인) and the 시즌/속성 words; 1.54.0 (user) also 체인, put the name back under the picture
// and added what is not a buff but shares a side: 귀걸이, 천사 무기, 무기 스킬 …
// Same side = only one of them works on one character; different sides work together. Data: js/buff-data.js (tools/buff-data.cjs).
(function (root) {
  const { h } = root.GBF_UI;
  const { ENTS, SHEETS, ICONS } = root.GBF_BUFF_DATA;
  const ROWS = root.GBF_BUFF_DATA.ROWS.map(([buff, side, ent, who, cond, icon, skill, amount]) => {
    const [el, kind, name, version, sheet, pic, wiki] = ENTS[ent];
    return { buff, side, ent, who, cond, icon, skill, amount, el, kind, name, version, sheet, pic, wiki };
  });
  const ELEMENTS = [['F', '화', 'fire'], ['W', '수', 'water'], ['E', '토', 'earth'], ['N', '풍', 'wind'], ['L', '광', 'light'], ['D', '암', 'dark']];

  // id, short name on the button, full name, picture number in img/echo/B.webp,
  // sure: the wiki names the sides of this buff. Without it the sides are only the way the buff is given (어빌 / 오의 / 소환 …), the game's usual rule.
  const BUFFS = [
    ['echo', '추격', '추격', 0, true, '같은 항은 하나만, 다른 항은 같이 적용돼요'],
    ['amp', '증폭', '데미지 증폭', 1, false, '최종 데미지를 %로 늘려요. 천사항은 가장 높은 것 하나만 적용되고, 다른 증폭과는 더해져요. 평타·어빌·오의 전용 증폭도 있어요'],
    ['sup', '증뎀', '증뎀 (데미지 보충)', 2, true, '데미지에 고정 수치를 더해요. 버프·킨·귀걸이·서포트 A는 모두 통상항이라 가장 높은 것 하나만, 다른 항은 같이 적용돼요'],
    ['hon', '혼신', '혼신 (버프)', 3, true, '어빌이든 오의든 상관없이 전체항과 단독항으로 나뉘고, 두 항은 더해져요'],
    ['atk', '공격력', '공격력 업', 4, false, '전체·자신, 양면(공격+방어), 오의, 소환, 서포트로 나뉘어요. 스킬의 항이 위키에 없으면 거는 대상으로 나눴어요'],
    ['eatk', '속성 공격', '속성 공격력 업', 5, false],
    ['crit', '크리티컬', '크리티컬 확률 업', 6, false, '같이 적용되는 크리티컬은 하나씩 따로 판정하고, 터진 만큼 데미지가 더해져요. 항은 거는 방식(어빌·오의·소환·서포트)으로 나눴어요'],
    ['ta', 'TA', '트리플 어택 확률 업', 8, true, '같은 항은 하나만, 다른 항은 같이 적용돼요. 연속 공격 확률 업도 여기에 들어가요'],
    ['cap', '뎀 상한', '데미지 상한 업', 9, false],
    ['cad', '오의 뎀', '오의 데미지 업', 10, false],
    ['cac', '오의 상한', '오의 데미지 상한 업', 11, false],
    ['skd', '어빌 뎀', '어빌리티 데미지 업', 13, false],
    ['skc', '어빌 상한', '어빌리티 데미지 상한 업', 14, false],
    ['cbg', '게이지', '오의게이지 상승량 업', 15, true, '통상 버프, 고유 버프, 서포트는 서로 같이 적용되고, 통상 버프도 어빌·오의처럼 거는 방식이 다르면 같이 적용돼요'],
    ['def', '방어력', '방어력 업', 16, false, '어빌은 방어력만 올리는 버프와 양면(공격+방어) 버프가 서로 다른 항이에요'],
    ['cut', '뎀 컷', '데미지 컷', 17, true, '전속성 컷, 속성 컷, 리펠은 서로 같이 적용돼요. 같은 종류라도 어빌·오의·소환처럼 거는 방식이 다르면 같이 적용돼요']
  ].map(([id, tag, name, pic, sure, rule]) => ({ id, tag, name, pic, sure, rule: rule || '위키에 항이 따로 정리돼 있지 않은 버프예요. 보통 규칙대로 거는 방식(어빌·오의·소환·서포트)으로 나눴어요' }));
  const ICON_COUNT = 23; // icons in img/echo/B.webp

  // What is not a buff but meets this buff in the damage formula (gbf.wiki: Damage Formula, Damage Cap, Supplemental Damage, Strength, Critical Damage, read 2026-12-22)
  // one = only one of them works, add = added up, mul = its own factor
  const MORE = {
    amp: [['add', '종말 무기 극파 · 극기 · 극오', '평타 · 어빌 · 오의 증폭. 천사항과 더해져요'], ['add', '아카룸 소환석', '서브에 넣는 10% 증폭. 천사항과 더해져요'], ['add', '금주 무기', '증폭 스킬이 있는 일부 무기. 천사항과 더해져요'], ['add', '캐릭터 각성 (연격)', 'Lv9의 평타 증폭 5%. 천사항과 더해져요']],
    sup: [['add', '무기 스킬', '볼티지 같은 스킬끼리 더해져 최대 10만. 버프·귀걸이와 같이 적용돼요'], ['add', '무기 스킬 (어빌 전용)', '기련 같은 스킬끼리 더해져 최대 20만'], ['add', '무기 스킬 (오의 전용)', '극의 같은 스킬끼리 더해져 최대 100만']],
    hon: [['add', '귀걸이 · 반지 · LB의 혼신', '혼신 버프와 더해져요'], ['mul', '무기 스킬 혼신', '혼신 버프와 따로 곱해져요']],
    atk: [['add', '통상 공인 무기 스킬', '공격력 업 버프와 같은 항이라 서로 더해져요'], ['mul', '방진 · EX 공인, 혼신, 배수', '공격력 업 버프와 따로 곱해져요'], ['mul', '어쌔신 (공격력 대폭 업)', '공격력 업과 따로 곱해져요. 어쌔신끼리는 대부분 가장 높은 것만']],
    eatk: [['add', '유리 속성 · 소환석 속성 가호 · LB', '속성 공격력 업 버프와 모두 같은 항이라 서로 더해져요']],
    crit: [['add', '무기 스킬', '확률끼리 더해져 최대 100%. 넘치면 일부가 크리티컬 데미지로 바뀌어요'], ['add', 'LB', '칸마다 따로 판정하고 데미지는 더해져요']],
    cap: [['add', '무기 스킬', '일반 상한 20%, 특수 상한 20%까지 따로 채워요. 버프·서포트는 이 한도에 들어가지 않아요'], ['one', '평타 상한 무기', '오메가 무기 α 열쇠 · 종말 무기 α 펜듈럼 · 파무 신파 · 일부 아스트랄 무기'], ['one', '일부 캐릭터 서포트', '상한을 올리는 서포트 중에는 서로 높은 쪽만 되는 것이 있어요']],
    cad: [['add', 'LB · 서포트', '버프와 같은 항이라 서로 더해져요'], ['mul', '무기 스킬', '오의 데미지 버프와 따로 곱해져요']],
    cac: [['add', '무기 스킬', '스킬끼리 더해져 최대 100%'], ['one', '오의 상한 무기', '오메가 무기 γ 열쇠 · 종말 무기 γ 펜듈럼 · 파무 신오']],
    skd: [['add', '어빌 배율', '배율에 더해져요. 250% 어빌에 50%가 붙으면 300%']],
    skc: [['add', '무기 스킬', '스킬끼리 더해져 최대 100%'], ['one', '어빌 상한 무기', '오메가 무기 β 열쇠 · 종말 무기 β 펜듈럼 · 파무 신기 · 일부 아스트랄 무기']],
    cbg: [['add', 'LB 서포트', '버프 · 서포트와 따로 같이 적용돼요']],
    cut: [['mul', '속성 데미지 경감', '아이콘에 숫자가 없는 경감. 컷과 따로 곱해져요']]
  };
  const HOW = { one: ['max', '하나만'], add: ['add', '더해짐'], mul: ['none', '곱해짐'] };

  const LAST = '나중에 건 것이 약해도 덮어써요', HIGH = '가장 높은 것만 남아요';
  const SRC = { sk: ['어빌항', '어빌', '어빌리티로 거는 버프'], ca: ['오의항', '오의', '캐릭터 오의로 거는 버프. 주인공의 무기 오의도 여기에 들어가요'], su: ['소환석항', '소환', '소환으로 거는 버프'], pa: ['서포트항', '서포트', '서포트 어빌리티 버프'] };
  const COMMON = [
    ['T', '전체항', '전체', '주로 전체에게 거는 혼신'], ['S', '단독항', '단독', '주로 자신이나 1명에게 거는 혼신'],
    ['std', '통상항', '통상', '증뎀 버프, 킨(크리티컬 증뎀), 귀걸이, 서포트 A', '가장 높은 것만 남아요'], ['pB', '서포트 B항', '서포트 B', '통상항과 같이 적용되는 서포트 어빌리티'], ['pC', '서포트 C항', '서포트 C', '오의에만 붙는 증뎀'], ['pD', '서포트 D항', '서포트 D', '어빌리티에만 붙는 증뎀'], ['au', '소환석 가호항', '가호', '소환석의 가호·서브 가호'], ['fd', '필드항', '필드', '필드 효과'],
    ['sT', '어빌 전체항', '어빌 전체', '어빌리티로 전체에게 거는 버프'], ['sS', '어빌 자신항', '어빌 자신', '어빌리티로 자신이나 1명에게 거는 버프'],
    ...Object.entries(SRC).slice(0, 1).map(([id, v]) => [id, ...v]),
    ['dl', '양면항', '양면', '공격력과 방어력을 함께 올리는 어빌리티'],
    ...Object.entries(SRC).slice(1).map(([id, v]) => [id, ...v]),
    ['paT', '서포트 전체항', '서폿 전체', '전체에게 거는 서포트 어빌리티'], ['paS', '서포트 자신항', '서폿 자신', '자신에게 거는 서포트 어빌리티'],
    ['pp', '구원의 반지항', '구원', '구원의 반지(공격력 10%)와 더해지고, 보통 공격력 업과는 곱해지는 버프'],
    ['st', '누적 버프', '누적', '쓸수록 쌓이는 버프. 일반 버프와는 같이 적용돼요'],
    ['u', '고유항', '고유', '그 캐릭터나 직업만의 버프. 다른 항과 모두 같이 적용돼요']
  ];
  const prefixed = (p, name, tag) => ['sk', 'ca', 'su', 'pa', 'st'].map(s => {
    const v = s === 'st' ? ['누적', '누적', ''] : SRC[s];
    return [p + s, `${name} · ${v[0]}`, `${tag} ${v[1]}`, s === 'st' ? '쓸수록 쌓이는 버프. 일반 버프와는 같이 적용돼요' : ''];
  });
  // Sides of one buff: [id, title, short tag, what it is, which one stays]
  const OWN = {
    echo: [
      ['a', '어빌 A항', '어빌 A', '가장 흔한 어빌 추격', LAST],
      ['b', '어빌 B항', '어빌 B', '주로 자신에게 거는 추격', LAST],
      ['c', '어빌 C항', '어빌 C', '데미지를 받으면 사라지는 추격', LAST],
      ['d', '어빌 D항', '어빌 D', '일반 공격 한 번에 쓰고 사라지는 추격', LAST],
      ['e', '어빌 E항', '어빌 E', '십천중 추격', LAST],
      ['sA', '자속성 A항', '자속 A', '받는 캐릭터의 속성을 따라가는 추격', LAST],
      ['sB', '자속성 B항', '자속 B', '받는 캐릭터의 속성을 따라가는 추격', LAST],
      ['sD', '자속성 D항', '자속 D', '한 번에 쓰고 사라지는 자속성 추격', LAST],
      ['pA', '약점 속성 A항', '약점 A', '적의 약점 속성으로 바뀌는 추격', '더 강한 것이 남아요'],
      ['ca', '오의항', '오의', '오의로 거는 추격', ''],
      ['su', '소환석항', '소환', '소환으로 거는 추격', ''],
      ['ss', '소환석 자속성항', '소환 자속', '받는 캐릭터의 속성을 따라가는 소환 추격', ''],
      ['qA', '서포트·무기 A항', '서포트 A', '서포트 어빌리티와 무기 스킬 추격', HIGH],
      ['qB', '서포트·무기 B항', '서포트 B', '주로 트리플 어택 때 붙는 추격', HIGH],
      ['qC', '서포트·무기 C항', '서포트 C', '서포트 어빌리티 추격', HIGH],
      ['u', '고유항', '고유', '다른 모든 추격과 같이 적용돼요', '']
    ],
    cut: [...prefixed('A', '전속성 컷', '전속'), ...ELEMENTS.flatMap(([id, name]) => prefixed(id, `${name}속성 컷`, name)), ...prefixed('rA', '리펠', '리펠'), COMMON[COMMON.length - 1]],
    amp: [['se', '천사항', '천사', '유리한 속성의 적에게 주는 데미지를 늘리는 무기와 서포트', '가장 높은 것만 남아요'], ...COMMON],
    cac: [...COMMON.slice(0, -1), ...prefixed('z', '특수 상한', '특수'), COMMON[COMMON.length - 1]]
  };
  const sidesOf = buff => OWN[buff] || COMMON;
  const sideOf = r => sidesOf(r.buff).find(s => s[0] === r.side);
  const buffOf = id => BUFFS.find(b => b.id === id);
  const WHO = { me: '자신', one: '1명', all: '전체' };
  const MAX = 8;
  let el = 'F', buff = 'echo', picks = [];

  // Who holds it: every job and weapon counts as the 주인공 (a self-only weapon effect works on whoever holds the main weapon).
  const owner = r => r.kind === 'c' ? r.name + r.version : '주인공';
  const worn = r => r.kind === 'g'; // 귀걸이: on whichever character the other buff is on
  // What two picks do together: 'both', 'one' (one takes the other's place) or 'maybe' (not confirmed)
  function relation(a, b) {
    if (a === b || a.buff !== b.buff || a.side === 'u' || b.side === 'u') return 'both';
    if (a.who === 'me' && b.who === 'me' && !worn(a) && !worn(b) && owner(a) !== owner(b)) return 'both'; // never on the same character
    if (a.side !== b.side) return 'both';
    return /st$/.test(a.side) ? (a.ent === b.ent ? 'both' : 'maybe') : 'one';
  }

  function sprite(cls, file, i, cols, count) {
    const lines = Math.ceil(count / cols), col = i % cols, line = Math.floor(i / cols);
    return h('span', { class: cls, 'aria-hidden': 'true',
      style: `background-image:url(img/echo/${file}.webp);background-size:${cols * 100}% ${lines * 100}%;background-position:${col / (cols - 1) * 100}% ${lines > 1 ? line / (lines - 1) * 100 : 0}%` });
  }
  const picture = r => sprite('ek-pic', r.sheet, r.pic, 10, SHEETS[r.sheet]);
  // Which skill gives it: the game's own ability icon (support skills, 오의 and weapon skills have one shared icon each).
  const skill = r => r.icon < 0 ? null : r.icon < 1000 ? sprite('ek-skill', 'S', r.icon, 20, ICONS[0]) : sprite('ek-skill', 'S2', r.icon - 1000, 20, ICONS[1]);
  // Shown without its version (수영복, 리미티드, 화속성 …); the full name stays for screen readers, where two pictures of one character sound the same.
  const shown = r => r.name.replace(/ \([^)]*\)$/, '');
  const full = r => r.name + (r.version ? ` (${r.version})` : '');
  const target = r => r.cond || WHO[r.who];

  function render() {
    const wrap = h('div', { class: 'sk-wrap' });
    const kinds = h('div', { class: 'ek-buffs', role: 'group', 'aria-label': '버프 종류' }, BUFFS.map(b => h('button', {
      type: 'button', class: 'ek-buff', dataset: { buff: b.id }, title: b.name,
      onclick: () => { if (buff === b.id) return; buff = b.id; picks = []; draw(); }
    }, sprite('ek-st', 'B', b.pic, 10, ICON_COUNT), h('span', { text: b.tag }))));
    const elements = h('div', { class: 'ek-els', role: 'group', 'aria-label': '속성' }, ELEMENTS.map(([id, name, file]) => h('button', {
      type: 'button', class: 'ek-el', dataset: { el: id }, 'aria-label': `${name}속성`,
      onclick: () => { if (el === id) return; el = id; picks = []; draw(); }
    }, h('img', { src: `img/icons/elem-${file}.png`, alt: '' }), name)));
    const board = h('div', { class: 'ek-board', 'aria-live': 'polite' });
    const title = h('div', { class: 'ek-title' });
    const list = h('div', { class: 'ek-list' });
    let tiles = new Map();

    function toggle(r) {
      const i = picks.indexOf(r);
      if (i >= 0) picks.splice(i, 1);
      else { if (picks.length === MAX) picks.shift(); picks.push(r); }
      mark();
    }

    // Only colours and the fixed-height board change, so nothing moves while picking.
    function mark() {
      const b = buffOf(buff), has = (r, what) => picks.some(p => p !== r && relation(p, r) === what);
      const bad = new Set(picks.filter(r => has(r, 'one'))), odd = new Set(picks.filter(r => !bad.has(r) && has(r, 'maybe')));
      for (const [r, t] of tiles) {
        const on = picks.includes(r);
        t.setAttribute('aria-pressed', String(on));
        t.classList.toggle('bad', bad.has(r));
        t.classList.toggle('odd', odd.has(r));
        t.classList.toggle('near', !on && has(r, 'one'));
      }
      const last = picks[picks.length - 1];
      const [tone, text] = !picks.length ? ['', '같은 항은 하나만, 다른 항은 같이 적용돼요']
        : bad.size ? ['bad', b.sure || [...bad].every(r => r.side === 'se') ? '빨간 버프는 같은 항이라 하나만 적용돼요' : '빨간 버프는 거는 방식이 같아 보통 하나만 적용돼요']
        : odd.size ? ['odd', buff === 'atk' ? '노란 버프끼리는 더해지고, 아이콘이 같으면 상한을 같이 써요' : '노란 버프끼리는 아직 확인되지 않았어요']
        : picks.length > 1 ? ['good', '모두 같이 적용돼요'] : ['', '붉게 물든 버프와는 하나만 적용돼요'];
      board.replaceChildren(
        h('div', { class: 'ek-picks' }, Array.from({ length: MAX }, (_, k) => {
          const r = picks[k];
          return r ? h('button', { type: 'button', class: 'ek-pick' + (bad.has(r) ? ' bad' : odd.has(r) ? ' odd' : ''), 'aria-label': `${full(r)} 빼기`, onclick: () => toggle(r) }, picture(r), h('small', { text: sideOf(r)[2] }))
            : h('span', { class: 'ek-pick empty' });
        })),
        h('p', { class: 'ek-info' }, last ? [skill(last), h('span', { text: [shown(last), sideOf(last)[1], target(last), last.amount].filter(Boolean).join(' · ') })] : '같이 쓸 버프를 눌러서 골라 보세요'),
        h('p', { class: `ek-result ${tone}`.trim(), text }));
    }

    // Nothing lies on the picture: the name, then the ability icon, who receives it and the amount stand below it.
    function tile(r) {
      const named = r.kind !== 'w';
      const t = h('button', { type: 'button', class: 'ek-tile' + (named ? '' : ' pic'), 'aria-pressed': 'false', title: [shown(r), r.skill === 'call' || r.skill === 'ca' ? '' : r.skill, target(r), r.amount].filter(Boolean).join(' · '), 'aria-label': `${full(r)}, ${target(r)}`, onclick: () => toggle(r) },
        picture(r), named ? h('span', { class: 'ek-name', text: shown(r) }) : null,
        h('span', { class: 'ek-meta' }, skill(r), h('span', null, h('i', { class: 'ek-who', dataset: { who: r.who }, text: WHO[r.who] }), r.amount ? h('b', { text: r.amount }) : null)));
      tiles.set(r, t);
      return t;
    }

    function card(id, name, how, text, sum, body) {
      return h('section', { class: 'sk-card', dataset: { side: id } },
        h('h3', { class: 'sk-head' }, h('b', { text: name }), h('span', { class: 'sk-how', dataset: { how }, text })), sum, body);
    }

    // The other things that raise the same number: text only, nothing to pick
    function more(items) {
      return h('section', { class: 'sk-card ek-more', dataset: { side: 'more' } }, h('h3', { class: 'sk-head' }, h('b', { text: '버프가 아닌 것' })),
        items.map(([how, name, text]) => h('p', null, h('span', { class: 'sk-how', dataset: { how: HOW[how][0] }, text: HOW[how][1] }), h('span', null, h('b', { text: name }), text))));
    }

    function draw() {
      const b = buffOf(buff);
      for (const x of kinds.children) x.setAttribute('aria-pressed', String(x.dataset.buff === buff));
      for (const x of elements.children) x.setAttribute('aria-pressed', String(x.dataset.el === el));
      title.replaceChildren(h('b', { text: b.name }), h('p', { text: b.rule }));
      tiles = new Map();
      list.replaceChildren(...sidesOf(buff).map(([id, name, , what, stays]) => {
        const rows = ROWS.filter(r => r.buff === buff && r.side === id && (r.el === el || r.el === '*'));
        if (!rows.length) return null;
        const named = rows.filter(r => r.kind !== 'w').sort((p, q) => 'gcsj'.indexOf(p.kind) - 'gcsj'.indexOf(q.kind)), weapons = rows.filter(r => r.kind === 'w');
        const [how, text] = id === 'u' ? ['add', '모두 적용'] : /st$/.test(id) ? ['none', '누적'] : ['max', '하나만'];
        return card(id, name, how, text, what || stays ? h('p', { class: 'sk-sum' }, what, stays ? h('small', { text: stays }) : null) : null,
          [named.length ? h('div', { class: 'ek-grid' }, named.map(tile)) : null, weapons.length ? h('div', { class: 'ek-grid weapons' }, weapons.map(tile)) : null]);
      }).filter(Boolean), ...(MORE[buff] ? [more(MORE[buff])] : []));
      mark();
    }

    wrap.append(kinds, elements, title, board, list,
      h('p', { class: 'ek-note', text: 'SSR 캐릭터 기준이에요. 자신에게만 거는 버프끼리는 서로 다른 캐릭터라면 같은 항이어도 괜찮아요' }));
    draw();
    return wrap;
  }
  const titles = () => ['버프가 아닌 것', ...BUFFS.flatMap(b => [b.name, ...sidesOf(b.id).map(s => s[1])])]; // drawn in the serif (tools/card-font.cjs)
  root.GBF_STACK = { BUFFS, MORE, ROWS, sidesOf, relation, titles,
    mount() { document.getElementById('tab-stack').replaceChildren(h('h2', { class: 'ribbon' }, h('span', { text: '항 체크' })), render()); } };
})(globalThis);
