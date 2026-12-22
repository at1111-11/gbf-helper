// 저널 "겹치는 항" (1.51.0, user: "A캐릭터가 추격을 부여하면 뭐와 겹치고 뭐와 안 겹치는지"): 추격 (Bonus DMG) sides per element.
// Same side = only one of them works on one character; different sides all work together. Data: js/echo-data.js.
(function (root) {
  const { h } = root.GBF_UI;
  const { ROWS, SHEETS, ICONS } = root.GBF_ECHO_DATA;
  const ELEMENTS = [['F', '화', 'fire'], ['W', '수', 'water'], ['E', '토', 'earth'], ['N', '풍', 'wind'], ['L', '광', 'light'], ['D', '암', 'dark']];
  const LAST = '나중에 건 것이 약해도 덮어써요', HIGH = '가장 높은 것만 남아요';
  // id, title, short tag, what it is, which one stays
  const SIDES = [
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
  ];
  const WHO = { me: '자신', one: '1명', all: '전체' };
  const MAX = 8;
  const side = id => SIDES.find(s => s[0] === id);
  let el = 'F', picks = [];

  // Who holds it: every job and weapon counts as the 주인공 (a self-only weapon effect works on whoever holds the main weapon).
  const owner = r => r[2] === 'c' ? r[3] + r[4] : '주인공';
  // Two entries take each other's place only when the side is the same and one character can receive both.
  function clash(a, b) {
    if (a === b || a[0] !== b[0] || a[0] === 'u' || a[0] === 'x') return false;
    return a[5] !== 'me' || b[5] !== 'me' || owner(a) === owner(b);
  }

  function picture(r) {
    const sheet = r[1] === '*' ? 'X' : r[1], count = Math.ceil(SHEETS[r[1]] / 10), col = r[7] % 10, line = Math.floor(r[7] / 10);
    return h('span', { class: 'ek-pic', 'aria-hidden': 'true',
      style: `background-image:url(img/echo/${sheet}.webp);background-size:1000% ${count * 100}%;background-position:${col / 9 * 100}% ${count > 1 ? line / (count - 1) * 100 : 0}%` });
  }
  // Which skill gives it: the game's own ability icon (support skills, 오의 and weapon skills have one shared icon each).
  function skill(r) {
    if (r[8] < 0) return null;
    const lines = Math.ceil(ICONS / 20), col = r[8] % 20, line = Math.floor(r[8] / 20);
    return h('span', { class: 'ek-skill', 'aria-hidden': 'true', style: `background-size:2000% ${lines * 100}%;background-position:${col / 19 * 100}% ${line / (lines - 1) * 100}%` });
  }
  const full = r => r[3] + (r[4] ? ` (${r[4]})` : '');

  function render() {
    const wrap = h('div', { class: 'sk-wrap' });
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
      const bad = new Set(picks.filter(a => picks.some(b => clash(a, b))));
      for (const [r, t] of tiles) {
        const on = picks.includes(r);
        t.setAttribute('aria-pressed', String(on));
        t.classList.toggle('bad', bad.has(r));
        t.classList.toggle('near', !on && picks.some(p => clash(p, r)));
      }
      const last = picks[picks.length - 1];
      board.replaceChildren(
        h('div', { class: 'ek-picks' }, Array.from({ length: MAX }, (_, k) => {
          const r = picks[k];
          return r ? h('button', { type: 'button', class: 'ek-pick' + (bad.has(r) ? ' bad' : ''), 'aria-label': `${full(r)} 빼기`, onclick: () => toggle(r) }, picture(r), h('small', { text: side(r[0])[2] }))
            : h('span', { class: 'ek-pick empty' });
        })),
        h('p', { class: 'ek-info' }, last ? [skill(last), h('span', { text: `${full(last)} · ${side(last[0])[1]} · ${last[6] || WHO[last[5]]}` })] : '같이 쓸 추격을 눌러서 골라 보세요'),
        h('p', { class: 'ek-result' + (bad.size ? ' bad' : picks.length > 1 ? ' good' : '') , text: !picks.length ? '같은 항은 하나만, 다른 항은 같이 적용돼요'
          : bad.size ? '빨간 추격은 같은 항이라 하나만 적용돼요' : picks.length > 1 ? '모두 같이 적용돼요' : '붉게 물든 추격과는 하나만 적용돼요' }));
    }

    function tile(r) {
      const named = r[2] !== 'w';
      const t = h('button', { type: 'button', class: 'ek-tile' + (named ? '' : ' pic'), 'aria-pressed': 'false', title: `${full(r)} · ${r[9]} · ${r[6] || WHO[r[5]]}`, 'aria-label': `${full(r)}, ${r[6] || WHO[r[5]]}`, onclick: () => toggle(r) },
        h('span', { class: 'ek-face' }, picture(r), skill(r), h('i', { class: 'ek-who', dataset: { who: r[5] }, text: WHO[r[5]] })),
        named ? h('span', { class: 'ek-name' }, r[3], r[4] ? h('small', { text: r[4] }) : null) : null);
      tiles.set(r, t);
      return t;
    }

    function draw() {
      for (const b of elements.children) b.setAttribute('aria-pressed', String(b.dataset.el === el));
      tiles = new Map();
      list.replaceChildren(...SIDES.map(([id, title, , what, stays]) => {
        const rows = ROWS.filter(r => r[0] === id && (r[1] === el || r[1] === '*'));
        if (!rows.length) return null;
        const named = rows.filter(r => r[2] !== 'w').sort((a, b) => 'csj'.indexOf(a[2]) - 'csj'.indexOf(b[2])), weapons = rows.filter(r => r[2] === 'w');
        return h('section', { class: 'sk-card', dataset: { side: id } },
          h('h3', { class: 'sk-head' }, h('b', { text: title }), h('span', { class: 'sk-how', dataset: { how: id === 'u' ? 'add' : id === 'x' ? 'none' : 'max' }, text: id === 'u' ? '모두 적용' : id === 'x' ? '미확인' : '하나만' })),
          h('p', { class: 'sk-sum' }, what, stays ? h('small', { text: stays }) : null),
          named.length ? h('div', { class: 'ek-grid' }, named.map(tile)) : null,
          weapons.length ? h('div', { class: 'ek-grid weapons' }, weapons.map(tile)) : null);
      }).filter(Boolean));
      mark();
    }

    wrap.append(elements, board, list,
      h('p', { class: 'ek-note', text: '자신에게만 거는 추격끼리는 서로 다른 캐릭터라면 같은 항이어도 괜찮아요. 무기 이름은 그림을 누르면 나와요' }));
    draw();
    return wrap;
  }
  root.GBF_STACK = { SIDES, clash, render };
})(globalThis);
