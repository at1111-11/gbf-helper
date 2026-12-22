// 저널 "겹치는 항" (1.51.0 추격 only; 1.52.0 every ally buff that has sides, user: "각종 버프 등 항 구분이 있는걸 전부 보여줘야해. (디버프 제외)").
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
    ['amp', '뎀증', '데미지 증가', 1, false],
    ['sup', '뎀 보충', '데미지 보충', 2, true, '같은 항은 가장 높은 것 하나만, 다른 항은 같이 적용돼요'],
    ['hon', '혼신', '혼신 (버프)', 3, true, '어빌이든 오의든 상관없이 전체항과 단독항으로 나뉘고, 두 항은 더해져요'],
    ['atk', '공격력', '공격력 업', 4, false, '전체·자신, 양면(공격+방어), 오의, 소환, 서포트로 나뉘어요. 스킬의 항이 위키에 없으면 거는 대상으로 나눴어요'],
    ['eatk', '속성 공격', '속성 공격력 업', 5, false],
    ['crit', '크리티컬', '크리티컬 확률 업', 6, false],
    ['da', 'DA', '더블 어택 확률 업', 7, true, '같은 항은 하나만, 다른 항은 같이 적용돼요. 연속 공격 확률 업은 DA와 TA 양쪽에 들어가요'],
    ['ta', 'TA', '트리플 어택 확률 업', 8, true, '같은 항은 하나만, 다른 항은 같이 적용돼요. 연속 공격 확률 업은 DA와 TA 양쪽에 들어가요'],
    ['cap', '뎀 상한', '데미지 상한 업', 9, false],
    ['cad', '오의 뎀', '오의 데미지 업', 10, false],
    ['cac', '오의 상한', '오의 데미지 상한 업', 11, false],
    ['cbd', '체인', '체인 버스트', 12, false],
    ['skd', '어빌 뎀', '어빌리티 데미지 업', 13, false],
    ['skc', '어빌 상한', '어빌리티 데미지 상한 업', 14, false],
    ['cbg', '게이지', '오의게이지 상승량 업', 15, true, '통상 버프, 고유 버프, 서포트는 서로 같이 적용되고, 통상 버프도 어빌·오의처럼 거는 방식이 다르면 같이 적용돼요'],
    ['def', '방어력', '방어력 업', 16, false, '어빌은 방어력만 올리는 버프와 양면(공격+방어) 버프가 서로 다른 항이에요'],
    ['cut', '뎀 컷', '데미지 컷', 17, true, '전속성 컷, 속성 컷, 리펠은 서로 같이 적용돼요. 같은 종류라도 어빌·오의·소환처럼 거는 방식이 다르면 같이 적용돼요'],
    ['ref', '재생', '재생', 18, true, '캐릭터·무기·소환석이 거는 재생은 서로 같이 적용돼요. 재생과 활성도 같이 적용돼요'],
    ['rev', '활성', '활성', 19, true, '캐릭터·무기·소환석이 거는 활성은 서로 같이 적용돼요. 재생과 활성도 같이 적용돼요'],
    ['dsu', '약체 성공', '약체 성공률 업', 20, true, '항이 다르면 더해지고, 고유 버프는 통상 버프와 같이 적용돼요'],
    ['dre', '약체 내성', '약체 내성 업', 21, false],
    ['etc', '항이 없는 버프', '항이 없는 버프', 22, true, '아래 버프는 항을 나누지 않고 정해진 방식으로만 적용돼요']
  ].map(([id, tag, name, pic, sure, rule]) => ({ id, tag, name, pic, sure, rule: rule || '위키에 항이 따로 정리돼 있지 않은 버프예요. 보통 규칙대로 거는 방식(어빌·오의·소환·서포트)으로 나눴어요' }));
  const ETC = [
    ['배리어', '하나만', '남은 내구가 가장 큰 배리어 하나만 남아요'],
    ['매턴 오의게이지 상승', '하나만', '가장 강한 것 하나만 적용돼요'],
    ['난격', '하나만', '타수가 가장 많은 것 하나만 적용돼요'],
    ['흡수', '하나만', '가장 강한 것 하나만. 조이(리미티드)와 샤를로테(리미티드)의 전용 흡수는 같이 적용돼요'],
    ['회피율', '모두 적용', '각각 따로 판정해서 확률이 곱으로 합쳐져요'],
    ['적대심', '모두 적용', '모두 더해져요']
  ];

  const LAST = '나중에 건 것이 약해도 덮어써요', HIGH = '가장 높은 것만 남아요';
  const SRC = { sk: ['어빌항', '어빌', '어빌리티로 거는 버프'], ca: ['오의항', '오의', '캐릭터 오의로 거는 버프. 주인공의 무기 오의도 여기에 들어가요'], su: ['소환석항', '소환', '소환으로 거는 버프'], pa: ['서포트항', '서포트', '서포트 어빌리티 버프'] };
  const COMMON = [
    ['T', '전체항', '전체', '주로 전체에게 거는 혼신'], ['S', '단독항', '단독', '주로 자신이나 1명에게 거는 혼신'],
    ['std', '통상항', '통상', '버프, 킨(크리티컬 보충), 이어링, 서포트 A'], ['pB', '서포트 B항', '서포트 B', '서포트 어빌리티 보충'], ['pC', '서포트 C항', '서포트 C', '오의에만 붙는 보충'], ['pD', '서포트 D항', '서포트 D', '어빌리티에만 붙는 보충'], ['au', '소환석 가호항', '가호', '소환석의 가호·서브 가호'], ['fd', '필드항', '필드', '필드 효과'],
    ['sT', '어빌 전체항', '어빌 전체', '어빌리티로 전체에게 거는 버프'], ['sS', '어빌 자신항', '어빌 자신', '어빌리티로 자신이나 1명에게 거는 버프'],
    ['ch', '캐릭터항', '캐릭터', '캐릭터의 어빌리티와 오의'],
    ...Object.entries(SRC).slice(0, 1).map(([id, v]) => [id, ...v]),
    ['dl', '양면항', '양면', '공격력과 방어력을 함께 올리는 어빌리티'],
    ...Object.entries(SRC).slice(1).map(([id, v]) => [id, ...v]),
    ['paT', '서포트 전체항', '서폿 전체', '전체에게 거는 서포트 어빌리티'], ['paS', '서포트 자신항', '서폿 자신', '자신에게 거는 서포트 어빌리티'],
    ['st', '누적 버프', '누적', '쓸수록 쌓이는 버프. 일반 버프와는 같이 적용돼요. 다른 캐릭터의 누적 버프끼리는 확인되지 않았어요'],
    ['u', '고유항', '고유', '그 캐릭터나 직업만의 버프. 다른 항과 모두 같이 적용돼요'],
    ['x', '항 미확인', '미확인', '어느 항인지 아직 확인되지 않은 버프']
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
      ['u', '고유항', '고유', '다른 모든 추격과 같이 적용돼요', ''],
      ['x', '항 미확인', '미확인', '어느 항인지 아직 확인되지 않은 추격', '']
    ],
    cut: [...prefixed('A', '전속성 컷', '전속'), ...ELEMENTS.flatMap(([id, name]) => prefixed(id, `${name}속성 컷`, name)), ...prefixed('rA', '리펠', '리펠'), COMMON[COMMON.length - 1]],
    cbd: [...prefixed('D', '체인 데미지', '체인뎀'), ...prefixed('C', '체인 상한', '체인상한')],
    cac: [...COMMON.slice(0, -2), ...prefixed('z', '특수 상한', '특수'), ...COMMON.slice(-2)]
  };
  const sidesOf = buff => OWN[buff] || COMMON;
  const sideOf = r => sidesOf(r.buff).find(s => s[0] === r.side);
  const buffOf = id => BUFFS.find(b => b.id === id);
  const WHO = { me: '자신', one: '1명', all: '전체' };
  const MAX = 8;
  let el = 'F', buff = 'echo', picks = [];

  // Who holds it: every job and weapon counts as the 주인공 (a self-only weapon effect works on whoever holds the main weapon).
  const owner = r => r.kind === 'c' ? r.name + r.version : '주인공';
  // What two picks do together: 'both', 'one' (one takes the other's place) or 'maybe' (not confirmed)
  function relation(a, b) {
    if (a === b || a.buff !== b.buff || a.side === 'u' || b.side === 'u') return 'both';
    if (a.who === 'me' && b.who === 'me' && owner(a) !== owner(b)) return 'both'; // never on the same character
    if (a.side === 'x' || b.side === 'x') return 'maybe';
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
  const full = r => r.name + (r.version ? ` (${r.version})` : '');
  const target = r => r.cond || WHO[r.who];

  function render() {
    const wrap = h('div', { class: 'sk-wrap' });
    const kinds = h('div', { class: 'ek-buffs', role: 'group', 'aria-label': '버프 종류' }, BUFFS.map(b => h('button', {
      type: 'button', class: 'ek-buff', dataset: { buff: b.id }, title: b.name,
      onclick: () => { if (buff === b.id) return; buff = b.id; picks = []; draw(); }
    }, sprite('ek-st', 'B', b.pic, 10, BUFFS.length), h('span', { text: b.tag }))));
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
        : bad.size ? ['bad', b.sure ? '빨간 버프는 같은 항이라 하나만 적용돼요' : '빨간 버프는 거는 방식이 같아 보통 하나만 적용돼요']
        : odd.size ? ['odd', '노란 버프끼리는 아직 확인되지 않았어요']
        : picks.length > 1 ? ['good', '모두 같이 적용돼요'] : ['', '붉게 물든 버프와는 하나만 적용돼요'];
      board.replaceChildren(
        h('div', { class: 'ek-picks' }, Array.from({ length: MAX }, (_, k) => {
          const r = picks[k];
          return r ? h('button', { type: 'button', class: 'ek-pick' + (bad.has(r) ? ' bad' : odd.has(r) ? ' odd' : ''), 'aria-label': `${full(r)} 빼기`, onclick: () => toggle(r) }, picture(r), h('small', { text: sideOf(r)[2] }))
            : h('span', { class: 'ek-pick empty' });
        })),
        h('p', { class: 'ek-info' }, last ? [skill(last), h('span', { text: [full(last), sideOf(last)[1], target(last), last.amount].filter(Boolean).join(' · ') })] : '같이 쓸 버프를 눌러서 골라 보세요'),
        h('p', { class: `ek-result ${tone}`.trim(), text }));
    }

    // The face stays clear: the ability icon, who receives it and the amount stand in their own line below it.
    function tile(r) {
      const named = r.kind !== 'w';
      const t = h('button', { type: 'button', class: 'ek-tile' + (named ? '' : ' pic'), 'aria-pressed': 'false', title: [full(r), r.skill === 'call' || r.skill === 'ca' ? '' : r.skill, target(r), r.amount].filter(Boolean).join(' · '), 'aria-label': `${full(r)}, ${target(r)}`, onclick: () => toggle(r) },
        picture(r),
        named ? h('span', { class: 'ek-name' }, r.name, r.version ? h('small', { text: r.version }) : null) : null,
        h('span', { class: 'ek-meta' }, skill(r), h('span', null, h('i', { class: 'ek-who', dataset: { who: r.who }, text: WHO[r.who] }), r.amount ? h('b', { text: r.amount }) : null)));
      tiles.set(r, t);
      return t;
    }

    function card(id, name, how, text, sum, body) {
      return h('section', { class: 'sk-card', dataset: { side: id } },
        h('h3', { class: 'sk-head' }, h('b', { text: name }), h('span', { class: 'sk-how', dataset: { how }, text })), sum, body);
    }

    function draw() {
      const b = buffOf(buff), etc = buff === 'etc';
      for (const x of kinds.children) x.setAttribute('aria-pressed', String(x.dataset.buff === buff));
      for (const x of elements.children) x.setAttribute('aria-pressed', String(x.dataset.el === el));
      wrap.classList.toggle('plain', etc);
      title.replaceChildren(h('b', { text: b.name }), h('p', { text: b.rule }));
      tiles = new Map();
      list.replaceChildren(...(etc ? ETC.map(([name, how, what]) => card('etc', name, how === '하나만' ? 'max' : 'add', how, h('p', { class: 'sk-sum', text: what }))) : sidesOf(buff).map(([id, name, , what, stays]) => {
        const rows = ROWS.filter(r => r.buff === buff && r.side === id && (r.el === el || r.el === '*'));
        if (!rows.length) return null;
        const named = rows.filter(r => r.kind !== 'w').sort((p, q) => 'csj'.indexOf(p.kind) - 'csj'.indexOf(q.kind)), weapons = rows.filter(r => r.kind === 'w');
        const [how, text] = id === 'u' ? ['add', '모두 적용'] : id === 'x' ? ['none', '미확인'] : /st$/.test(id) ? ['none', '누적'] : ['max', '하나만'];
        return card(id, name, how, text, what || stays ? h('p', { class: 'sk-sum' }, what, stays ? h('small', { text: stays }) : null) : null,
          [named.length ? h('div', { class: 'ek-grid' }, named.map(tile)) : null, weapons.length ? h('div', { class: 'ek-grid weapons' }, weapons.map(tile)) : null]);
      }).filter(Boolean)));
      mark();
    }

    wrap.append(kinds, elements, title, board, list,
      h('p', { class: 'ek-note', text: 'SSR 캐릭터 기준이에요. 자신에게만 거는 버프끼리는 서로 다른 캐릭터라면 같은 항이어도 괜찮아요' }));
    draw();
    return wrap;
  }
  const titles = () => [...BUFFS.flatMap(b => [b.name, ...sidesOf(b.id).map(s => s[1])]), ...ETC.map(e => e[0])]; // drawn in the serif (tools/card-font.cjs)
  root.GBF_STACK = { BUFFS, ROWS, sidesOf, relation, titles, render };
})(globalThis);
