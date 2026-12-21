// 저널 "브라우저 세팅" section (1.47.0, 2026-12-21): a step-by-step browser setup guide for GBF, rewritten from the
// grancypher gallery post #2967 "내가 사용하는 퐞 브라우저 세팅 V4" (2025-02). Static: nothing is saved.
// The game address only appears inside text the user copies (shortcut target, AdGuard rules); it is never a link or a request.
(function (root) {
  // Blocks inside a step, drawn in order:
  //   p: a line (*word* bold)        tip: a ※ side note           copy: a code box with a 복사 button (label: small title)
  //   kv: [[name, [values…]], …]     flags: { on: […], off: […] }  links: [{ label, url }]
  const STEPS = [
    { title: '램디스크 (ImDisk Toolkit)', items: [
      { p: '브라우저 캐시를 램디스크(R:)에 둬서 로딩을 줄임' },
      { links: [{ label: 'ImDisk Toolkit', url: 'https://sourceforge.net/projects/imdisk-toolkit/' }] },
      { p: 'ImDisk Toolkit 64비트 설치 후 C 드라이브에 *ramdisk escape* 폴더 만들기' },
      { p: '바탕화면의 *RamDisk 구성* 실행 → 탭마다 아래처럼 설정' },
      { kv: [
        ['기본', ['크기 1 GB', '드라이브 문자 R:', '파일 시스템 NTFS', '☑ Windows 시작 시 실행', '☑ TEMP 폴더 만들기']],
        ['TEMP 변수 설정…', ['◉ Temp 변수 사용', '모두 설정 대상 R:\\Temp']],
        ['고급', ['☑ 빠른 포맷', '드라이브 레이블 RamDisk']],
        ['데이터', ['불러오기 C:\\ramdisk escape', '☑ 시스템 종료 시 동기화', '☑ 보관 속성이 있는 파일만 복사', '☑ RamDisk에서 제거된 데이터 삭제']]] },
      { p: '확인 후 빠른 시작 경고가 뜨면 [종료 설정] → *빠른 시작 켜기* 끄기' },
      { tip: '빠른 시작이 켜져 있으면 종료할 때 램디스크 동기화가 안 됨. 회색이라 안 눌리면 맨 위 \'현재 사용할 수 없는 설정 변경\'부터 누르기' },
      { tip: '경고를 그냥 닫았다면 \'윈도우11 빠른 시작 켜기 해제\'를 검색해서 끄기' }] },
    { title: '브라우저 (Iron Portable 1.09)', items: [
      { p: 'Iron Portable 1.09 64비트 설치' },
      { links: [{ label: 'Iron 1.09 받기', url: 'http://download1.srware.net/old/iron/win/109/' }] },
      { p: '수동으로 스킬창을 넘길 때 슬라이드 모션 없이 바로 넘어감 (유튜브 영상에서 보던 그것)' },
      { tip: '이 기능이 필요 없으면 일반판(SRWare Iron) 최신 버전. 리로드가 조금 더 빠르다고 함' },
      { tip: '다른 브라우저도 됨. 다계정이거나 아이언이 싫으면 쓰던 브라우저로 이어서 따라 하기' }] },
    { title: '설정용 · 게임용 바로가기', items: [
      { p: 'Iron 실행 파일 → 속성 → 호환성 → *관리자 권한으로 이 프로그램 실행* 체크' },
      { p: '바로가기를 두 개 만들고, 각각 우클릭 → 속성 → 바로가기 → *대상* 맨 끝에 한 칸 띄고 붙여넣기' },
      { label: '설정용', copy: '--disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' },
      { label: '게임용', copy: '--app=https://game.granbluefantasy.jp/#mypage --disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' },
      { tip: '게임용은 주소창 등 인터페이스가 없는 창으로 열림. 불편하면 설정용 하나로 통일해도 됨' },
      { p: '확인: R 드라이브에 *Gbf* 폴더가 생겼으면 적용 완료' },
      { tip: '안 생기면 재부팅 → 브라우저 실행. 그래도 안 되면 아이언 일반판(SRWare)을 설치해 한 번 실행하고 재부팅' }] },
    { title: '브라우저 플래그', items: [
      { p: '설정용 브라우저 주소창에 붙여넣고 엔터 → 아래 항목을 Ctrl+F로 찾아 바꾸기' },
      { copy: 'chrome://flags' },
      { flags: {
        on: ['Override software rendering list', 'GPU rasterization', 'Experimental Web Platform features', 'Zero-copy rasterizer', 'Parallel downloading', 'Smooth Scrolling', 'Overlay Scrollbars'],
        off: ['Experimental QUIC protocol', 'Tab Groups Save', 'Tab Hover Card Image', 'Windows Fluent scrollbars', 'Calculate window occlusion on Windows'] } },
      { tip: '항목 이름을 누르면 복사됨' }] },
    { title: '전원 옵션 최고의 성능', items: [
      { p: 'cmd(명령 프롬프트)를 열고 아래 명령어 입력' },
      { copy: 'powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61' },
      { p: '제어판 → 전원 옵션 → *최고의 성능* 선택' }] }
  ];

  const EXTENSIONS = [
    { title: 'AdGuard', items: [
      { p: '게임 창 좌우의 사이드바와 아래에 뜨는 크기 조절 창 제거' },
      { links: [{ label: 'AdGuard 설치', url: 'https://chromewebstore.google.com/detail/adguard-adblocker/bgnkhhnnamicmpeenaelnjfhikgbkllg' }] },
      { p: '설치 후 설정 → *사용자 규칙*에 붙여넣기' },
      { label: '사용자 규칙 (5줄)', copy: [
        '@@game-a1.granbluefantasy.jp/assets/img/sp/quest/assets/banner_campaign_exclusive_quest.png$domain=game.granbluefantasy.jp',
        'game.granbluefantasy.jp###cnt-submenu-navi-vertical',
        '@@game-a.granbluefantasy.jp/assets/*$domain=game.granbluefantasy.jp',
        'game.granbluefantasy.jp##div._2ZVw0TYkWYwvh2YurVv1OG._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg:first-child > div._2BWqQOPyLjOBWS8uhzI9ht.z5cwqEHi5T8D9u8TPHH6m:first-child > div.PO3cDgd37s3whU_lHh0h3.z5cwqEHi5T8D9u8TPHH6m._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg > div.xP9flNycmquLzGinPitPB.z5cwqEHi5T8D9u8TPHH6m._1F1JURU_e5JumwmOliYS9x:first-child > nav.VSPSbtccLr1T90zw6B9_K.z5cwqEHi5T8D9u8TPHH6m._3GDjgeyJeTkUZsdsukD0CO._2GSEVm9wJNRxSdrjUOaWsg',
        'game.granbluefantasy.jp###treasure-footer > div.cnt-treasure-footer.plain > div.prt-treasure-footer-setting:first-child'].join('\n') },
      { tip: '규칙이 5줄이 되면 성공. 안 되면 메모장에 붙여 공백을 지우고 다시 붙여넣기, 그래도 안 되면 우클릭으로 직접 없애기' }] },
    { title: '크롬 테마 Just Black', items: [
      { p: '브라우저 위쪽 탭 줄과 스크롤바를 얇게 줄여 줌' },
      { links: [{ label: 'Just Black 설치', url: 'https://chromewebstore.google.com/detail/just-black/aghfnjkcakhmadgdomlmlhhaocbkloab' }] },
      { tip: '글쓴이는 다크 모드 취향이라 블랙. 기본이나 다른 색이 좋으면 생략하거나 다른 색으로' }] },
    { title: 'Shortkeys', items: [
      { p: '결과창을 건너뛰고 바로 소환석 선택창으로 가는 식으로 노가다 시간을 줄이거나, 백스페이스가 안 먹는 브라우저에서 빠른 리로드용' },
      { links: [{ label: 'Shortkeys 설치', url: 'https://chromewebstore.google.com/detail/shortkeys-custom-keyboard/logpjaacgmcbpdkdchjiaagddngobkck' }] },
      { kv: [
        ['뒤로가기', ['Behavior: Location - Go back', 'Shortcut: Backspace']],
        ['페이지 이동 (고기캐기 등)', ['Behavior: Bookmarks - Open bookmark/bookmarklet in current tab', 'Shortcut: 아무 단축키', '마우스 버튼에 그 단축키 넣기']]] },
      { tip: '예: 1 → 옥수 일과 북마크, Backspace → 뒤로가기' }] },
    { title: 'gbfdrop (채광 기록)', items: [
      { p: 'gbfdrop 회원 가입 → 확장 프로그램 설치 → 확장 설정에서 로그인 후 취향대로 설정' },
      { links: [{ label: 'gbfdrop', url: 'https://gbfdrop.jp/' }, { label: 'gbfdrop 설치', url: 'https://chromewebstore.google.com/detail/gbfdrop/coailcpblhkijjmmejomdilfpmjkkele' }] },
      { kv: [['글쓴이 설정', ['집계 딜레이 500ms', '알림 켬 · 알림 대상 히히만', '아이콘 애니메이션 켬', '로컬 저장 모드 끔']]] },
      { tip: '비밀번호가 거꾸로 입력되는 버그가 있음. 로그인이 안 되면 다른 곳에 써서 붙여넣기' }] }
  ];

  const INTRO = '포맷할 때마다 하는 루틴 · 15~20분';
  const SOURCE = '참고 : 그랑사이퍼 갤 「내가 사용하는 퐞 브라우저 세팅 V4」 (2025.02)';

  // Copies text; the button keeps its size while it says 복사됨 for a moment.
  function copyText(text, btn, doneText) {
    const done = () => {
      btn.classList.add('is-done');
      if (doneText) btn.dataset.done = doneText;
      clearTimeout(btn._t);
      btn._t = setTimeout(() => btn.classList.remove('is-done'), 1200);
    };
    const fallback = () => {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select();
      try { document.execCommand('copy'); } catch (e) { /* nothing more to try */ }
      t.remove(); done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  function render() {
    const { h } = root.GBF_UI;
    const rich = text => text.split(/\*([^*]+)\*/).map((part, k) => k % 2 ? h('b', { text: part }) : part).filter(x => x !== '');
    const out = { target: '_blank', rel: 'noopener noreferrer' };
    function block(b) {
      if (b.p) return h('p', { class: 'st-p' }, rich(b.p));
      if (b.tip) return h('p', { class: 'st-tip' }, rich(b.tip));
      if (b.links) return h('div', { class: 'st-links' }, b.links.map(l =>
        h('a', Object.assign({ class: 'st-link', href: l.url, title: `${l.label} 열기` }, out), h('span', { text: l.label }))));
      if (b.copy) {
        const btn = h('button', { type: 'button', class: 'st-copy-btn', 'aria-label': `${b.label || b.copy} 복사`, onclick: () => copyText(b.copy, btn) }, h('span', { text: '복사' }));
        return h('div', { class: 'st-copy' },
          b.label ? h('div', { class: 'st-copy-label', text: b.label }) : null,
          h('div', { class: 'st-copy-box' }, h('code', { class: 'st-code', text: b.copy }), btn));
      }
      if (b.kv) return h('dl', { class: 'st-kv' }, b.kv.flatMap(([k, vs]) => [
        h('dt', { text: k }),
        h('dd', null, vs.map(v => h('span', { class: 'st-val', text: v })))]));
      if (b.flags) return h('div', { class: 'st-flags' }, [['on', 'Enabled'], ['off', 'Disabled']].map(([key, name]) =>
        h('div', { class: `st-flag-group is-${key}` },
          h('div', { class: 'st-flag-head', text: name }),
          b.flags[key].map(f => { const btn = h('button', { type: 'button', class: 'st-flag', title: '눌러서 복사', onclick: () => copyText(f, btn) }, f); return btn; }))));
      return null;
    }
    const step = (s, label, i) => h('section', { class: 'st-step', id: `st-step-${label}-${i}` },
      h('h3', { class: 'st-head' }, h('span', { class: 'st-num', text: String(i + 1) }), h('span', { class: 'st-title', text: s.title })),
      h('div', { class: 'st-body' }, s.items.map(block)));
    return h('div', { class: 'st-wrap' },
      h('p', { class: 'st-intro', text: INTRO }),
      STEPS.map((s, i) => step(s, 'base', i)),
      h('h3', { class: 'st-sub' }, h('span', { text: '쓸만한 확장 프로그램' })),
      EXTENSIONS.map((s, i) => step(s, 'ext', i)),
      h('p', { class: 'note st-source', text: SOURCE }));
  }

  root.GBF_SETTING = { STEPS, EXTENSIONS, INTRO, render };
})(globalThis);
