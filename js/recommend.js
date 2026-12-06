// 저널 tab: useful fan sites, each drawn like the in-game character profile card
// (picture area on top, dark title ribbon, centered serif text on dark brown). Static: nothing is saved.
(function (root) {
  const { h } = root.GBF_UI;

  // Picture: shown in a round frame on a themed backdrop ('art' = a picture that fills the circle,
  // 'logo' = a logo fitted inside it). bg: an optional picture shown soft and blurred behind the circle.
  // desc: plain text, with *word* drawn bold.
  const SITES = [
    { name: 'GBF.WIKI', star: true, url: 'https://gbf.wiki/', img: 'img/notes/gbf-wiki.webp', fit: 'logo', theme: 'sky',
      desc: '정보량이 *엄청나게* 많은 서양권 위키' },
    { name: '루리아노트', star: true, url: 'https://lyria-note-korean.com/', img: 'img/notes/lyria-note-face.webp', bg: 'img/notes/lyria-note.webp', fit: 'art', theme: 'meadow',
      desc: '인게임정보 한국어화를 진행중인 팬사이트' },
    { name: 'GBFAL', star: false, url: 'https://mizagbf.github.io/GBFAL/index.html', img: 'img/notes/gbfal.webp', fit: 'logo', theme: 'pink',
      desc: '고화질 일러스트 파일을 구할 수 있는 사이트' }
  ];

  // Japanese GBF YouTubers the user picked (2026-12-07), in the user's order. Picture = the channel icon, also shown
  // blurred behind it. desc: one or two lines summing up what viewers say (Japanese boards, 2025-2026); 헤카테 has no
  // such talk online, so its line describes the channel's videos.
  const YOUTUBERS = [
    { name: '쿠와트로', url: 'https://www.youtube.com/@gbfquwatoro32', img: 'img/notes/yt-quwatoro.webp', bg: 'img/notes/yt-quwatoro.webp', fit: 'art', theme: 'sky',
      desc: '데이터와 실전 검증으로 *편성 이론*을 깊게 파고드는 분석 채널, 상위권 유저에게 특히 호평' },
    { name: '헤카테', url: 'https://www.youtube.com/@hecate_mk2', img: 'img/notes/yt-hecate.webp', bg: 'img/notes/yt-hecate.webp', fit: 'art', theme: 'sky',
      desc: '고전장 고헬·솔로 *풀오토 편성*을 꾸준히 기록하는 채널, 편성 참고용으로 좋음' },
    { name: '덴가쿠', url: 'https://www.youtube.com/channel/UCQ5YkZwjrkHNu93QVJOxDKw', img: 'img/notes/yt-dengaku.webp', bg: 'img/notes/yt-dengaku.webp', fit: 'art', theme: 'sky',
      desc: '신규 캐릭터·무기 해설이 *가장 빠른* 편, 직설적인 말투는 호불호가 갈림' },
    { name: '레몬', url: 'https://www.youtube.com/@lemoooon', img: 'img/notes/yt-lemon.webp', bg: 'img/notes/yt-lemon.webp', fit: 'art', theme: 'sky',
      desc: '업데이트 소식과 신캐 평가를 차분히 짚는 *정통파* 실황 채널, 누구나 보기 무난' }
  ];

  function desc(text) {
    return text.split(/\*([^*]+)\*/).map((part, k) => k % 2 ? h('em', { text: part }) : part).filter(x => x !== '');
  }

  // The round picture is the link (opens the site); the name in the ribbon is plain text.
  function card(s, i, sec) {
    const what = sec.id === 'youtubers' ? '채널' : '사이트';
    return h('article', { class: 'rc-card', id: `rc-${sec.id}-${i}` },
      h('div', { class: `rc-hero theme-${s.theme}` },
        s.bg ? h('img', { class: 'rc-bg', src: s.bg, alt: '', 'aria-hidden': 'true' }) : null,
        h('a', {
          class: `rc-portrait is-${s.fit}`, href: s.url, target: '_blank', rel: 'noopener noreferrer',
          title: `${s.name} 열기`, 'aria-label': `${s.name} ${what} 열기`
        }, h('img', { src: s.img, alt: '' }))),
      h('h3', { class: 'rc-ribbon' },
        s.star ? h('span', { class: 'rc-star', text: '★' }) : null, s.star ? ' ' : null, s.name),
      h('div', { class: 'rc-body' },
        h('p', { class: 'rc-desc' }, desc(s.desc))));
  }

  // Contents at the top: one Journal-style banner per section. Pressing a banner scrolls to its section.
  const SECTIONS = [
    { id: 'sites', title: '사이트', banner: 'img/notes/banner-sites.webp', items: SITES },
    { id: 'youtubers', title: '유튜버', banner: 'img/notes/banner-youtubers.webp', items: YOUTUBERS }
  ];

  function toc() {
    return h('nav', { class: 'rc-toc', 'aria-label': '저널 목차' }, SECTIONS.map(sec =>
      h('button', {
        type: 'button', class: 'rc-banner', dataset: { target: `rc-sec-${sec.id}` }, 'aria-label': `${sec.title}로 이동`,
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
      h('div', { class: 'rc-list', dataset: { section: sec.id } }, sec.items.map((s, i) => card(s, i, sec)))]));
  }
  root.GBF_RECOMMEND = { SITES, YOUTUBERS, mount() { render(); }, render };
})(globalThis);
