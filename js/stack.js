// 항 체크 tab (겹침 확인 in 1.53.0, 저널 "겹치는 항" before). Ally buffs that have sides; 1.53.0 (user) left out the ones whose overlap says nothing
// (DA, 약체 성공·내성, 재생, 활성, 항이 없는 버프, 항 미확인) and the 시즌/속성 words; 1.54.0 (user) also 체인, put the name back under the picture
// and added what is not a buff but shares a side: 귀걸이, 천사 무기, 무기 스킬 …
// 1.60.0 (user): entries stay only where the wiki names the side. 1.61.0 (user): everything the wiki does name is shown (컷, 게이지, 공격력, 방어력, 상한 무기),
// each ability icon carries its number (1–4) at the top right (none for support skills and 오의), and amounts are filled in.
// 1.63.0 (user: wasted room): no title line (the pressed button already says it; its one-line note sits in the empty board), card notes stand beside the card title.
// 1.65.0 (user: which part of 발프검 and 롬페야 is the 5만?): what has no ability number carries 오의 / 서폿 / 스킬 in place of the shared icon; 마나베리 and weapon skill (武技) sides of 증뎀.
// Same side = only one of them works on one character; different sides work together. Data: js/buff-data.js (tools/buff-data.cjs).
(function (root) {
  const { h } = root.GBF_UI;
  const { ENTS, SHEETS, ICONS } = root.GBF_BUFF_DATA;
  const ROWS = root.GBF_BUFF_DATA.ROWS.map(([buff, side, ent, who, cond, icon, skill, amount, no]) => {
    const [el, kind, name, version, sheet, pic, wiki] = ENTS[ent];
    return { buff, side, ent, who, cond, icon, skill, amount, no, el, kind, name, version, sheet, pic, wiki };
  });
  const ELEMENTS = [['F', '화', 'fire'], ['W', '수', 'water'], ['E', '토', 'earth'], ['N', '풍', 'wind'], ['L', '광', 'light'], ['D', '암', 'dark']];

  // id, short name on the button, full name, picture number in img/echo/B.webp, one line about it
  // Only what the wiki confirms: 크리티컬, 속성 공격, 오의·어빌 데미지, 상한 버프 have no stated side and stay out (user, 1.60.0).
  const BUFFS = [
    ['echo', '추격', '추격', 0, ''],
    ['amp', '증폭', '데미지 증폭', 1, '최종 데미지를 %로 늘려요'],
    ['sup', '증뎀', '증뎀 (데미지 보충)', 2, '데미지에 고정 수치를 더해요'],
    ['hon', '혼신', '혼신 (버프)', 3, '전체항과 단독항은 더해져요'],
    ['atk', '공격력', '공격력 업', 4, '항이 확인된 버프만 모았어요'],
    ['ta', 'TA', '트리플 어택 확률 업', 8, '연속 공격 확률 업 포함, 위키에 항이 적힌 것만 모았어요'],
    ['lim', '상한 무기', '데미지 상한 무기 스킬', 9, ''],
    ['cbg', '게이지', '오의게이지 상승량 업', 15, '거는 방식이 다르면 같이 적용돼요'],
    ['def', '방어력', '방어력 업', 16, '항이 확인된 버프만 모았어요'],
    ['cut', '뎀 컷', '데미지 컷', 17, '종류나 거는 방식이 다르면 같이 적용돼요']
  ].map(([id, tag, name, pic, rule]) => ({ id, tag, name, pic, rule }));
  const ICON_COUNT = 23; // icons in img/echo/B.webp

  // What is not a buff but meets this buff in the damage formula (gbf.wiki: Damage Formula, Damage Cap, Supplemental Damage, Strength, Critical Damage, read 2026-12-22)
  // one = only one of them works, add = added up, mul = its own factor
  const MORE = {
    amp: [['add', '종말 무기 극파 · 극기 · 극오', '평타 · 어빌 · 오의 증폭'], ['add', '아카룸 소환석', '서브에 넣는 10% 증폭'], ['add', '금주 무기', '증폭 스킬이 있는 일부 무기'], ['add', '캐릭터 각성 (연격)', 'Lv9의 평타 증폭 5%']],
    sup: [['add', '무기 스킬', '볼티지 등, 무기 스킬항과 합쳐서 최대 10만'], ['add', '무기 스킬 (어빌 전용)', '기련 등, 최대 20만'], ['add', '무기 스킬 (오의 전용)', '극의 등, 최대 100만']],
    hon: [['add', '귀걸이 · 반지 · LB의 혼신', ''], ['mul', '무기 스킬 혼신', '']],
    atk: [['add', '통상 공인 무기 스킬', ''], ['mul', '방진 · EX 공인 무기 스킬', '']],
    lim: [['one', '일부 아스트랄 무기', '평타는 이노센트 러브 · 흑은의 멸조, 어빌은 롱고미니아드 등'], ['add', '다른 상한 무기 스킬', '평타는 20%, 오의와 어빌은 100%까지']],
    cut: [['mul', '속성 데미지 경감', '아이콘에 숫자가 없는 경감']]
  };
  const HOW = { one: ['max', '하나만'], add: ['add', '더해짐'], mul: ['none', '곱해짐'] };

  const LAST = '나중에 건 것이 남아요', HIGH = '가장 높은 것만 남아요';
  const COMMON = [
    ['T', '전체항', '전체', ''], ['S', '단독항', '단독', '자신이나 1명'],
    ['std', '통상항', '통상', '증뎀 버프, 킨(크리티컬 증뎀), 귀걸이, 서포트 A', HIGH], ['pB', '서포트 B항', '서포트 B', ''], ['pC', '서포트 C항', '서포트 C', '오의 전용'], ['pD', '서포트 D항', '서포트 D', '어빌 전용'], ['au', '소환석 가호항', '가호', '서브 가호 포함'], ['fd', '필드항', '필드', ''], ['mn', '마나베리항', '마나', '마나다이버 · 위자드 오리진'], ['wm', '무기 스킬항', '스킬', '합쳐서 최대 10만'],
    ['sT', '어빌 전체항', '어빌 전체', ''], ['sS', '어빌 자신항', '어빌 자신', '자신이나 1명'],
    ['sk', '어빌항', '어빌', ''], ['dl', '양면항', '양면', '공격력 + 방어력'], ['ca', '오의항', '오의', '주인공의 무기 오의 포함'], ['su', '소환석항', '소환', ''], ['pa', '서포트항', '서포트', ''],
    ['as', '어쌔신항', '어쌔신', '공격력 대폭 업', HIGH], ['pp', '구원의 반지항', '구원', '구원의 반지와 더해지고, 다른 공격력 업과는 곱해져요'],
    ['u', '고유항', '고유', '그 캐릭터나 직업만의 버프']
  ];
  const CUTS = (p, name, tag) => [['sk', '어빌'], ['ca', '오의'], ['su', '소환석'], ['pa', '서포트']].map(([s, by]) => [p + s, `${name} · ${by}항`, `${tag} ${by === '소환석' ? '소환' : by}`, '']);
  // 공격력 / 방어력: the ordinary 단면·양면 buffs and the ones that build up by turns are sides of their own (1.64.0)
  const STAT = [['sg', '단면항', '단면', ''], COMMON.find(s => s[0] === 'dl'), ['T', '누적 전체항', '누적 전체', ''], ['S', '누적 단독항', '누적 단독', '자신이나 1명'], ...COMMON.filter(s => !['T', 'S', 'dl'].includes(s[0]))];
  // Sides of one buff: [id, title, short tag, what it is, which one stays]
  const OWN = {
    atk: STAT, def: STAT,
    echo: [
      ['a', '어빌 A항', '어빌 A', '', LAST],
      ['b', '어빌 B항', '어빌 B', '주로 자신', LAST],
      ['c', '어빌 C항', '어빌 C', '맞으면 사라짐', LAST],
      ['d', '어빌 D항', '어빌 D', '일반 공격 한 번에 사라짐', LAST],
      ['e', '어빌 E항', '어빌 E', '십천중', LAST],
      ['sA', '자속성 A항', '자속 A', '받는 캐릭터의 속성을 따라감', LAST],
      ['sB', '자속성 B항', '자속 B', '받는 캐릭터의 속성을 따라감', LAST],
      ['sD', '자속성 D항', '자속 D', '일반 공격 한 번에 사라짐', LAST],
      ['pA', '약점 속성 A항', '약점 A', '적의 약점 속성으로 바뀜', HIGH],
      ['ca', '오의항', '오의', '', ''],
      ['su', '소환석항', '소환', '', ''],
      ['ss', '소환석 자속성항', '소환 자속', '받는 캐릭터의 속성을 따라감', ''],
      ['qA', '서포트·무기 A항', '서포트 A', '', HIGH],
      ['qB', '서포트·무기 B항', '서포트 B', '주로 트리플 어택 때', HIGH],
      ['qC', '서포트·무기 C항', '서포트 C', '', HIGH],
      ['u', '고유항', '고유', '', '']
    ],
    lim: [['na', '평타 상한항', '평타', ''], ['oc', '오의 상한항', '오의', ''], ['ab', '어빌 상한항', '어빌', '', HIGH]],
    cut: [...CUTS('A', '전속성 컷', '전속'), ...ELEMENTS.flatMap(([id, name]) => CUTS(id, `${name}속성 컷`, name)), ...CUTS('rA', '리펠', '리펠')],
    amp: [['se', '천사항', '천사', '유리 속성 데미지를 늘리는 무기·서포트', HIGH]]
  };
  const sidesOf = buff => OWN[buff] || COMMON;
  const sideOf = r => sidesOf(r.buff).find(s => s[0] === r.side);
  const buffOf = id => BUFFS.find(b => b.id === id);
  const WHO = { me: '자신', one: '1명', all: '전체' };
  const MAX = 8;
  const FREE = new Set(['u', 'pp', 'wm']); // every one of these works
  let el = 'F', buff = 'echo', picks = [];

  // Who holds it: every job and weapon counts as the 주인공 (a self-only weapon effect works on whoever holds the main weapon).
  const owner = r => r.kind === 'c' ? r.name + r.version : '주인공';
  const worn = r => r.kind === 'g'; // 귀걸이: on whichever character the other buff is on
  // What two picks do together: 'both' or 'one' (one takes the other's place)
  function relation(a, b) {
    if (a === b || a.buff !== b.buff || FREE.has(a.side) || FREE.has(b.side)) return 'both';
    if (a.who === 'me' && b.who === 'me' && !worn(a) && !worn(b) && owner(a) !== owner(b)) return 'both'; // never on the same character
    return a.side === b.side ? 'one' : 'both';
  }

  function sprite(cls, file, i, cols, count) {
    const lines = Math.ceil(count / cols), col = i % cols, line = Math.floor(i / cols);
    return h('span', { class: cls, 'aria-hidden': 'true',
      style: `background-image:url(img/echo/${file}.webp);background-size:${cols * 100}% ${lines * 100}%;background-position:${col / (cols - 1) * 100}% ${lines > 1 ? line / (lines - 1) * 100 : 0}%` });
  }
  const picture = r => sprite('ek-pic', r.sheet, r.pic, 10, SHEETS[r.sheet]);
  // Which skill gives it: the game's own ability icon (support skills, 오의 and weapon skills have one shared icon each), with the ability's number at its top right.
  // Without a number the icon would be the same for everyone, so a word says what it is instead.
  const PART = { 오의: '오의', 서폿: '서포트 어빌', 스킬: '무기 스킬' };
  const part = r => PART[r.no] || (r.no && `${r.no}어빌`);
  const skill = r => {
    if (PART[r.no]) return h('span', { class: 'ek-skill ek-part', dataset: { part: r.no }, text: r.no });
    if (r.icon < 0) return null;
    const pic = r.icon < 1000 ? sprite('ek-skill', 'S', r.icon, 20, ICONS[0]) : sprite('ek-skill', 'S2', r.icon - 1000, 20, ICONS[1]);
    if (r.no) pic.append(h('i', { class: 'ek-no', text: r.no }));
    return pic;
  };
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
      const has = (r, what) => picks.some(p => p !== r && relation(p, r) === what);
      const bad = new Set(picks.filter(r => has(r, 'one')));
      for (const [r, t] of tiles) {
        const on = picks.includes(r);
        t.setAttribute('aria-pressed', String(on));
        t.classList.toggle('bad', bad.has(r));
        t.classList.toggle('near', !on && has(r, 'one'));
      }
      const last = picks[picks.length - 1];
      const [tone, text] = !picks.length ? ['', '같은 항은 하나만, 다른 항은 같이 적용돼요']
        : bad.size ? ['bad', '빨간 버프는 같은 항이라 하나만 적용돼요']
        : picks.length > 1 ? ['good', '모두 같이 적용돼요'] : ['', '붉게 물든 버프와는 하나만 적용돼요'];
      board.replaceChildren(
        h('div', { class: 'ek-picks' }, Array.from({ length: MAX }, (_, k) => {
          const r = picks[k];
          return r ? h('button', { type: 'button', class: 'ek-pick' + (bad.has(r) ? ' bad' : ''), 'aria-label': `${full(r)} 빼기`, onclick: () => toggle(r) }, picture(r), h('small', { text: sideOf(r)[2] }))
            : h('span', { class: 'ek-pick empty' });
        })),
        h('p', { class: 'ek-info' }, last ? [skill(last), h('span', { text: [shown(last), sideOf(last)[1], part(last), target(last), last.amount].filter(Boolean).join(' · ') })] : h('span', { text: buffOf(buff).rule || '같이 쓸 버프를 골라 보세요' })),
        h('p', { class: `ek-result ${tone}`.trim(), text }));
    }

    // Nothing lies on the picture: the name, then the ability icon, who receives it and the amount stand below it.
    function tile(r) {
      const named = r.kind !== 'w';
      const t = h('button', { type: 'button', class: 'ek-tile' + (named ? '' : ' pic'), 'aria-pressed': 'false', title: [shown(r), part(r), r.skill === 'call' || r.skill === 'ca' ? '' : r.skill, target(r), r.amount].filter(Boolean).join(' · '), 'aria-label': [full(r), PART[r.no] || (r.no && `${r.no}번 어빌리티`), target(r), r.amount].filter(Boolean).join(', '), onclick: () => toggle(r) },
        picture(r), named ? h('span', { class: 'ek-name', text: shown(r) }) : null,
        h('span', { class: 'ek-meta' }, skill(r), h('span', null, h('i', { class: 'ek-who', dataset: { who: r.who }, text: WHO[r.who] }), r.amount ? h('b', { text: r.amount }) : null)));
      tiles.set(r, t);
      return t;
    }

    function card(id, name, how, text, what, stays, body) {
      return h('section', { class: 'sk-card', dataset: { side: id } },
        h('h3', { class: 'sk-head' }, h('b', { text: name }),
          h('span', { class: 'sk-sum' }, what ? h('span', { text: what }) : null, stays ? h('small', { text: stays }) : null),
          h('span', { class: 'sk-how', dataset: { how }, text })), body);
    }

    // The other things that raise the same number: text only, nothing to pick
    function more(items) {
      return h('section', { class: 'sk-card ek-more', dataset: { side: 'more' } }, h('h3', { class: 'sk-head' }, h('b', { text: buff === 'lim' ? '다른 무기' : '버프가 아닌 것' })),
        items.map(([how, name, text]) => h('p', null, h('span', { class: 'sk-how', dataset: { how: HOW[how][0] }, text: HOW[how][1] }), h('span', null, h('b', { text: name }), text || null))));
    }

    function draw() {
      for (const x of kinds.children) x.setAttribute('aria-pressed', String(x.dataset.buff === buff));
      for (const x of elements.children) x.setAttribute('aria-pressed', String(x.dataset.el === el));
      tiles = new Map();
      list.replaceChildren(...sidesOf(buff).map(([id, name, , what, stays]) => {
        const rows = ROWS.filter(r => r.buff === buff && r.side === id && (r.el === el || r.el === '*'));
        if (!rows.length) return null;
        rows.sort((p, q) => 'gcsjw'.indexOf(p.kind) - 'gcsjw'.indexOf(q.kind)); // weapons last, in the same rows (1.63.0: one weapon used to take a whole line)
        const [how, text] = FREE.has(id) ? ['add', '모두 적용'] : ['max', '하나만'];
        return card(id, name, how, text, what, stays, h('div', { class: 'ek-grid' }, rows.map(tile)));
      }).filter(Boolean), ...(MORE[buff] ? [more(MORE[buff])] : []));
      mark();
    }

    wrap.append(kinds, elements, board, list,
      h('p', { class: 'ek-note', text: '자신에게만 거는 버프끼리는 캐릭터가 다르면 같은 항이어도 괜찮아요' }));
    draw();
    return wrap;
  }
  const titles = () => ['버프가 아닌 것', '다른 무기', ...BUFFS.flatMap(b => [b.name, ...sidesOf(b.id).map(s => s[1])])]; // drawn in the serif (tools/card-font.cjs)
  root.GBF_STACK = { BUFFS, MORE, ROWS, sidesOf, relation, titles,
    mount() { document.getElementById('tab-stack').replaceChildren(h('h2', { class: 'ribbon' }, h('span', { text: '항 체크' })), render()); } };
})(globalThis);
