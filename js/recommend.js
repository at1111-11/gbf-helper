// 저널 tab: useful fan sites, each drawn like the in-game character profile card
// (picture area on top, dark title ribbon, centered serif text on dark brown). Static: nothing is saved.
(function (root) {
  const { h } = root.GBF_UI;

  // Picture: shown in a round frame on a themed backdrop ('art' = a picture that fills the circle,
  // 'logo' = a logo fitted inside it). bg: an optional picture shown soft and blurred behind the circle.
  // desc: plain text, with *word* drawn bold.
  // pics: several round pictures sharing one card (each its own link). links: shortcut buttons beside the picture.
  // 2026-12-09: 공식 (news site + X) first, GBF.WIKI shortcuts, 친구 찾기 last — names/notes are the user's words.
  const SITES = [
    { name: '공식 채널', star: true, theme: 'sky', desc: '공식 정보가 올라오는 사이트',
      pics: [
        { url: 'https://granbluefantasy.com/ja/news/', img: 'img/notes/official-gbf.webp', fit: 'art', label: '공식 사이트 뉴스' },
        { url: 'https://x.com/granbluefantasy', img: 'img/notes/official-x.webp', fit: 'art', label: '공식 X' }] },
    { name: 'GBF.WIKI', star: true, url: 'https://gbf.wiki/', img: 'img/notes/gbf-wiki.webp', fit: 'logo', theme: 'sky',
      desc: '정보량이 *엄청나게* 많은 서양권 위키',
      links: [{ label: '콜렉션 트래커', url: 'https://gbf.wiki/Collection_Tracker' }, { label: '가챠 히스토리', url: 'https://gbf.wiki/User:Auryona' }] },
    { name: '루리아노트', star: true, url: 'https://lyria-note-korean.com/', img: 'img/notes/lyria-note-face.webp', bg: 'img/notes/lyria-note.webp', fit: 'art', theme: 'meadow',
      desc: '인게임정보 한국어화를 진행중인 팬사이트' },
    { name: 'GBFAL', star: false, url: 'https://mizagbf.github.io/GBFAL/index.html', img: 'img/notes/gbfal.webp', fit: 'logo', theme: 'pink',
      desc: '고화질 일러스트 파일을 구할 수 있는 사이트' },
    // gbf-to-me-my-friend.vercel.app calls itself "그랑블루 판타지 친구 찾기"; picture = the Grandcypher (official art, no lettering)
    { name: '친구 찾기', url: 'https://gbf-to-me-my-friend.vercel.app/', img: 'img/notes/friend.webp', bg: 'img/notes/friend-bg.webp', fit: 'art', theme: 'sky',
      desc: '프렌 구인 사이트' }
  ];

  // Japanese GBF YouTubers the user picked (2026-12-07), in the user's order. Picture = the channel icon, also shown
  // blurred behind it. ★ and the one-line notes are the user's own words (2026-12-07).
  const YOUTUBERS = [
    { name: '쿠와트로', star: true, url: 'https://www.youtube.com/@gbfquwatoro32', img: 'img/notes/yt-quwatoro.webp', bg: 'img/notes/yt-quwatoro.webp', fit: 'art', theme: 'sky',
      desc: '편성을 폭 넓게 전문적으로 다룸' },
    { name: '헤카테', star: true, url: 'https://www.youtube.com/@hecate_mk2', img: 'img/notes/yt-hecate.webp', bg: 'img/notes/yt-hecate.webp', fit: 'art', theme: 'sky',
      desc: '상급자용 최속 편성을 주로 갱신함' },
    { name: '덴가쿠', star: true, url: 'https://www.youtube.com/channel/UCQ5YkZwjrkHNu93QVJOxDKw', img: 'img/notes/yt-dengaku.webp', bg: 'img/notes/yt-dengaku.webp', fit: 'art', theme: 'sky',
      desc: '각종 컨텐츠의 최신 반영이 빠름' },
    { name: '레몬', url: 'https://www.youtube.com/@lemoooon', img: 'img/notes/yt-lemon.webp', bg: 'img/notes/yt-lemon.webp', fit: 'art', theme: 'sky',
      desc: '정통파 종합채널' },
    // 騎空士のあ, added 2026-12-08 with the user's note
    { name: '기공사 노아', url: 'https://www.youtube.com/@GRABLE_NOA', img: 'img/notes/yt-noa.webp', bg: 'img/notes/yt-noa.webp', fit: 'art', theme: 'sky',
      desc: '초보에게 추천' }
  ];

  function desc(text) {
    return text.split(/\*([^*]+)\*/).map((part, k) => k % 2 ? h('em', { text: part }) : part).filter(x => x !== '');
  }

  // The round picture is the link (opens the site); the name in the ribbon is plain text.
  // Shortcut buttons (rounded boxes, "→ name") stand one above the other right of the picture; the whole group is centred.
  function card(s, i, sec) {
    const what = sec.id === 'youtubers' ? '채널' : '사이트';
    const pics = s.pics || [{ url: s.url, img: s.img, fit: s.fit }];
    const out = { target: '_blank', rel: 'noopener noreferrer' };
    return h('article', { class: 'rc-card', id: `rc-${sec.id}-${i}` },
      h('div', { class: `rc-hero theme-${s.theme}` },
        s.bg ? h('img', { class: 'rc-bg', src: s.bg, alt: '', 'aria-hidden': 'true' }) : null,
        pics.map(p => h('a', Object.assign({
          class: `rc-portrait is-${p.fit}`, href: p.url,
          title: `${p.label || s.name} 열기`, 'aria-label': p.label ? `${p.label} 열기` : `${s.name} ${what} 열기`
        }, out), h('img', { src: p.img, alt: '' }))),
        s.links ? h('div', { class: 'rc-links' }, s.links.map(l => h('a', Object.assign({
          class: 'rc-link', href: l.url, title: `${s.name} ${l.label} 열기`, 'aria-label': `${s.name} ${l.label} 바로가기`
        }, out), h('span', { text: l.label })))) : null),
      h('h3', { class: 'rc-ribbon' },
        s.star ? h('span', { class: 'rc-star', text: '★' }) : null, s.star ? ' ' : null, s.name),
      h('div', { class: 'rc-body' },
        h('p', { class: 'rc-desc' }, desc(s.desc))));
  }

  // 용어집 (js/glossary.js): one row per word — icon, word, kind tag (+ other forms), meaning — grouped under its first consonant,
  // in 가나다 order, with a row of tag buttons on top (1.30.0; the ㄱ~ㅎ jump buttons were removed at the user's request).
  function glossaryIcon(icon) {
    if (icon.startsWith('g:')) {
      const name = icon.slice(2);
      const mark = {
        in: '»', zero: '0', acct: 'ID', star: '★', no: 'NO', zzz: 'zZ', code: '#ID', cy: 'Cy', pd: 'PD', h24: '24h',
        comic: '4컷', fes: 'FES', cafe: 'CAFE', mat: '◆', season: '할·수', dual: '1+1', host: 'HOST',
        quota: '목표', share: '단', manner: '10연', heart: '♥', pal: '퐞+', tr: '번역', limit: 'LIMIT', unit: 'No.2',
        hang: '항', science: '과학', buffcrew: 'BUFF', aclass: 'A조', lowcrew: '전승', jp: 'JP', plus: '+99', surprise: 'SP'
      }[name] || '';
      return h('span', { class: `gl-icon gl-g gl-g-${name}`, 'aria-hidden': 'true' }, mark);
    }
    return h('span', { class: 'gl-icon' }, h('img', { src: icon, alt: '', loading: 'lazy' }));
  }

  function glossary() {
    const G = root.GBF_GLOSSARY;
    const groups = [];
    const order = (a, b) => { const x = a.t.replace(/^○+/, ''), y = b.t.replace(/^○+/, ''); return x < y ? -1 : x > y ? 1 : 0; };
    // 1.34.0 (user's request): a sub-word (up: parent) is listed right under its parent, whatever its own first consonant
    const kids = new Map();
    for (const term of G.TERMS) if (term.up) kids.set(term.up, [...(kids.get(term.up) || []), term]);
    for (const term of [...G.TERMS].filter(t => !t.up).sort(order)) {
      const cho = G.initial(term.t);
      if (!groups.length || groups[groups.length - 1].cho !== cho) groups.push({ cho, terms: [] });
      groups[groups.length - 1].terms.push(term, ...(kids.get(term.t) || []).sort(order));
    }
    const sections = groups.map((g, k) => h('section', { class: 'gl-group', id: `gl-cho-${k}`, dataset: { cho: g.cho } },
      h('h3', { class: 'gl-cho' }, h('span', { text: g.cho })),
      g.terms.map(term => h('div', { class: term.up ? 'gl-row gl-sub' : 'gl-row', dataset: Object.assign({ kind: term.k }, term.up ? { up: term.up } : null, term.n ? { isNew: '1' } : null) },
        glossaryIcon(term.icon),
        h('div', { class: 'gl-text' },
          h('div', { class: 'gl-head' },
            h('b', { class: 'gl-term', text: term.t }),
            h('span', { class: 'gl-kind', dataset: { kind: term.k }, text: term.k }),
            // each form stays whole on one line (림○○'s season forms broke after 클 at 300px)
            term.aka ? h('span', { class: 'gl-aka' }, term.aka.split(' · ').flatMap((form, i) => [i ? ' · ' : null, h('span', { class: 'gl-aka-one', text: form })])) : null),
          h('p', { class: 'gl-desc', text: term.d }),
          // 1.39.0: a weapon word's skills, one line each — skill icon, unlock level, what it does
          term.sk ? h('ul', { class: 'gl-skills' }, term.sk.map(k => h('li', { class: 'gl-skill' },
            h('img', { class: 'gl-sk-ico', src: k.icon, alt: '', loading: 'lazy' }),
            h('span', { class: 'gl-sk-text' }, k.lv ? h('span', { class: 'gl-sk-lv', text: k.lv }) : null, k.text)))) : null)))));
    // 1.30.0 tag filter (전체 + G.TAGS; 1.49.1 adds New for reviewing newly added terms without assigning an official tag) and 1.35.0 search box.
    const all = '전체', recent = 'New';
    let tag = all, query = '';
    const hasNew = G.TERMS.some(t => t.n);
    const tagBtns = [all, ...G.TAGS, ...(hasNew ? [recent] : [])].map(t => h('button', {
      type: 'button', class: 'gl-tag-btn', dataset: { tag: t }, 'aria-pressed': String(t === all), onclick: () => { tag = t; apply(); }
    }, t));
    const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
    const norm = text => text.toLowerCase().replace(/[\s·]+/g, '');
    const cho = text => [...text].map(ch => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
    const hay = new Map(sections.flatMap(sec => [...sec.querySelectorAll('.gl-row')]).map(row => {
      const t = row.querySelector('.gl-term').textContent, aka = row.querySelector('.gl-aka')?.textContent || '';
      return [row, { text: norm(t + aka + row.querySelector('.gl-desc').textContent), cho: cho(norm(t + aka)) }];
    }));
    const empty = h('p', { class: 'gl-empty', hidden: true, text: '찾는 단어가 없어요' });
    const box = h('input', {
      type: 'search', class: 'gl-search', placeholder: '단어 검색 (예: 과학, ㄱㅈ)', 'aria-label': '용어집 단어 검색',
      autocomplete: 'off', spellcheck: 'false', oninput: () => { query = norm(box.value); apply(); }
    });
    function apply() {
      for (const b of tagBtns) b.setAttribute('aria-pressed', String(b.dataset.tag === tag));
      const onlyCho = query && /^[ㄱ-ㅎ]+$/.test(query);
      let total = 0;
      for (const sec of sections) {
        let shown = 0;
        for (const row of sec.querySelectorAll('.gl-row')) {
          const x = hay.get(row);
          const tagMiss = tag === recent ? !row.dataset.isNew : (tag !== all && row.dataset.kind !== tag);
          row.hidden = tagMiss || (query && !(onlyCho ? x.cho.includes(query) : x.text.includes(query)));
          row.classList.remove('gl-ctx');
          if (!row.hidden) shown++;
        }
        // a hidden parent stays as a faint heading line (word only) above its shown sub-words, so they keep their place
        for (const row of sec.querySelectorAll('.gl-row:not(.gl-sub)')) {
          if (!row.hidden) continue;
          let k = row.nextElementSibling, kid = false;
          for (; k && k.classList.contains('gl-sub'); k = k.nextElementSibling) if (!k.hidden) kid = true;
          if (kid) { row.hidden = false; row.classList.add('gl-ctx'); }
        }
        sec.hidden = !shown;
        total += shown;
      }
      empty.hidden = total > 0;
    }
    return h('div', { class: 'gl-wrap' },
      box,
      h('nav', { class: 'gl-tags', 'aria-label': '용어집 태그' }, tagBtns),
      empty,
      sections);
  }

  // Contents at the top: one Journal-style banner per section. Pressing a banner scrolls to its section.
  // 1.47.0 (user): 브라우저 세팅 (banner "Setting", js/setting.js) sits between 유튜버 and 용어집.
  const SECTIONS = [
    { id: 'sites', title: '사이트', banner: 'img/notes/banner-sites.webp', items: SITES },
    { id: 'youtubers', title: '유튜버', banner: 'img/notes/banner-youtubers.webp', items: YOUTUBERS },
    { id: 'setting', title: '브라우저 세팅', banner: 'img/notes/banner-setting.webp', body: () => root.GBF_SETTING.render() },
    // 1.50.0 (user): 육성 재료 (js/material.js) and 겹치는 항 (js/stack.js)
    { id: 'material', title: '육성 재료', banner: 'img/notes/banner-material.webp', body: () => root.GBF_MATERIAL.host },
    { id: 'stack', title: '겹치는 항', banner: 'img/notes/banner-stack.webp', body: () => root.GBF_STACK.render() },
    { id: 'glossary', title: '용어집', banner: 'img/notes/banner-glossary.webp', body: glossary }
  ];

  // 로 / 으로: 으로 after a final consonant other than ㄹ (용어집으로, 세팅으로, 사이트로)
  const ro = word => { const c = word.charCodeAt(word.length - 1) - 0xac00, j = c >= 0 && c < 11172 ? c % 28 : 0; return j && j !== 8 ? '으로' : '로'; };
  function toc() {
    return h('nav', { class: 'rc-toc', 'aria-label': '저널 목차' }, SECTIONS.map(sec =>
      h('button', {
        type: 'button', class: 'rc-banner', dataset: { target: `rc-sec-${sec.id}` }, 'aria-label': `${sec.title}${ro(sec.title)} 이동`,
        onclick: () => {
          const el = document.getElementById(`rc-sec-${sec.id}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, h('img', { src: sec.banner, alt: sec.title }))));
  }

  function render() {
    const host = document.getElementById('tab-recommend');
    if (!host) return;
    host.replaceChildren(toc(), ...SECTIONS.flatMap(sec => [
      h('h2', { class: 'ribbon', id: `rc-sec-${sec.id}` }, h('span', { text: sec.title })),
      sec.body ? sec.body() : h('div', { class: 'rc-list', dataset: { section: sec.id } }, sec.items.map((s, i) => card(s, i, sec)))]));
  }
  root.GBF_RECOMMEND = { SITES, YOUTUBERS, mount() { render(); }, render };
})(globalThis);
