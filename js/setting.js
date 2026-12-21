// 저널 "브라우저 세팅" section (1.47.0, 2026-12-21; 1.47.1 parchment redesign; 1.47.2 ImDisk nested TEMP sub-dialog + ban cautions):
// step-by-step browser setup guide from grancypher gallery post #2967 "내가 사용하는 퐞 브라우저 세팅 V4".
// Static: nothing is saved. The game address only appears inside copyable text (never a link or network request).
(function (root) {
  // Each card has: title, summary, optional links, and items:
  //   step: numbered action (*bold*, `code`)       tip: { tag, text } side note
  //   caution: '! ...' account-risk warning        copy: { label, hint, text }
  //   table: [[rowLabel, chips, optional { btn, chips } sub-dialog], …]
  //   flags: { on: […], off: […] }
  // Chips can start with "✓ " (green check), "● " (blue radio), or use "key: val" / plain text.
  const STEPS = [
    { title: '램디스크 (ImDisk Toolkit)', summary: '캐시를 램(R:)에 올려 로딩 단축',
      links: [{ label: 'ImDisk 받기', url: 'https://sourceforge.net/projects/imdisk-toolkit/' }],
      items: [
        { step: '64비트 설치 후 `C:\\ramdisk escape` 폴더 생성' },
        { step: '바탕화면 *Ram 디스크 구성* 실행 → 아래 3개 탭을 순서대로 설정 후 *확인*' },
        { table: [
          ['기본 탭',
            ['크기: 1 GB', '드라이브 문자: R:', '파일 시스템: NTFS', '✓ Windows 시작 시 실행', '✓ TEMP 폴더 만들기'],
            { btn: 'TEMP 변수 설정…', note: '기본 탭 맨 아래 버튼 클릭 후 확인',
              chips: ['● Temp 변수 사용', '모두 설정 대상: R:\\Temp'] }],
          ['고급 탭', ['드라이브 레이블: RamDisk', '✓ 빠른 포맷']],
          ['데이터 탭', ['불러오기: C:\\ramdisk escape', '✓ 시스템 종료 시 동기화', '✓ 보관 속성이 있는 파일만 복사', '✓ RamDisk에서 제거된 데이터 삭제']]] },
        { step: '확인 후 빠른 시작 경고창 → *종료 설정* → *빠른 시작 켜기* 해제' },
        { tip: { tag: '안 될 때', text: '체크가 회색이면 상단 *현재 사용할 수 없는 설정 변경* 클릭 · 창을 닫았다면 \'윈도우11 빠른 시작 켜기 해제\' 검색' } }] },

    { title: '브라우저 설치 · 바로가기', summary: '스킬창 슬라이드 모션 제거',
      links: [{ label: 'Iron 1.09 받기', url: 'http://download1.srware.net/old/iron/win/109/' }],
      items: [
        { step: '목록에서 `IronPortable64.exe` (1.09 64비트) 설치' },
        { tip: { tag: '참고', text: '모션 제거 불필요 시 일반판(SRWare Iron) 최신 버전(리로드 약간 빠름) · 다른 브라우저도 동일하게 가능' } },
        { step: '실행 파일 우클릭 → 속성 → 호환성 → *관리자 권한으로 이 프로그램 실행* 체크' },
        { step: '바로가기 2개 생성 → 속성 → 바로가기 탭 → *대상* 맨 끝에 한 칸 띄고 추가' },
        { copy: { label: '설정용', hint: '주소창 · 확장 관리', text: '--disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' } },
        { copy: { label: '게임용', hint: '주소창 없음 · 불편하면 설정용만 사용', text: '--app=https://game.granbluefantasy.jp/#mypage --disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' } },
        { step: '브라우저 실행 후 `R:\\Gbf` 폴더가 생기면 적용 완료' },
        { tip: { tag: '안 될 때', text: '재부팅 후 실행 · 그래도 안 생기면 일반판(`srware_iron64.exe`) 설치 후 1회 실행하고 재부팅' } }] },

    { title: '브라우저 플래그', summary: '설정용 브라우저에서 Ctrl+F로 찾아 변경',
      items: [
        { copy: { label: '주소창 입력', hint: '아래 항목 누르면 복사', text: 'chrome://flags' } },
        { flags: {
          on: ['Override software rendering list', 'GPU rasterization', 'Experimental Web Platform features', 'Zero-copy rasterizer', 'Parallel downloading', 'Smooth Scrolling', 'Overlay Scrollbars'],
          off: ['Experimental QUIC protocol', 'Tab Groups Save', 'Tab Hover Card Image', 'Windows Fluent scrollbars', 'Calculate window occlusion on Windows'] } }] },

    { title: '전원 옵션 (최고의 성능)', summary: '숨겨진 윈도우 최고 성능 모드 활성화',
      items: [
        { step: '`cmd`(명령 프롬프트)에서 아래 명령어 실행' },
        { copy: { label: '명령어', text: 'powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61' } },
        { step: '제어판 → 전원 옵션 → *최고의 성능* 선택' }] }
  ];

  const EXTENSIONS = [
    { title: 'AdGuard', summary: '좌우 사이드바 · 하단 크기 조절 창 제거',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/adguard-adblocker/bgnkhhnnamicmpeenaelnjfhikgbkllg' }],
      items: [
        { step: '확장 설정 → *사용자 규칙*에 아래 5줄 붙여넣기' },
        { copy: { label: '사용자 규칙 (5줄)', text: [
          '@@game-a1.granbluefantasy.jp/assets/img/sp/quest/assets/banner_campaign_exclusive_quest.png$domain=game.granbluefantasy.jp',
          'game.granbluefantasy.jp###cnt-submenu-navi-vertical',
          '@@game-a.granbluefantasy.jp/assets/*$domain=game.granbluefantasy.jp',
          'game.granbluefantasy.jp##div._2ZVw0TYkWYwvh2YurVv1OG._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg:first-child > div._2BWqQOPyLjOBWS8uhzI9ht.z5cwqEHi5T8D9u8TPHH6m:first-child > div.PO3cDgd37s3whU_lHh0h3.z5cwqEHi5T8D9u8TPHH6m._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg > div.xP9flNycmquLzGinPitPB.z5cwqEHi5T8D9u8TPHH6m._1F1JURU_e5JumwmOliYS9x:first-child > nav.VSPSbtccLr1T90zw6B9_K.z5cwqEHi5T8D9u8TPHH6m._3GDjgeyJeTkUZsdsukD0CO._2GSEVm9wJNRxSdrjUOaWsg',
          'game.granbluefantasy.jp###treasure-footer > div.cnt-treasure-footer.plain > div.prt-treasure-footer-setting:first-child'].join('\n') } },
        { tip: { tag: '안 될 때', text: '5줄이 안 되면 메모장에 붙여 공백 제거 후 재입력 · 게임 화면에서 직접 우클릭 차단도 가능' } }] },

    { title: '크롬 테마 Just Black', summary: '상단 탭 줄 · 스크롤바를 얇게 축소 (선택)',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/just-black/aghfnjkcakhmadgdomlmlhhaocbkloab' }],
      items: [
        { tip: { tag: '참고', text: '다크 모드 취향용 · 기본이나 다른 색이 좋으면 생략 가능' } }] },

    { title: 'Shortkeys', summary: '결과창 스킵 · 빠른 리로드용 단축키',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/shortkeys-custom-keyboard/logpjaacgmcbpdkdchjiaagddngobkck' }],
      items: [
        { caution: '마우스 클릭 좌표를 건드리면 정지의 위험이 있으니 막 쓰면 안 돼요.' },
        { table: [
          ['뒤로가기', ['Shortcut: Backspace', 'Behavior: Location - Go back']],
          ['페이지 이동', ['Shortcut: 원하는 키 (마우스 버튼 할당)', 'Behavior: Bookmarks - Open bookmark/bookmarklet in current tab']]] },
        { tip: { tag: '예시', text: '고기캐기 등 · `1` → 옥수 일과 북마크 · `Backspace` → 뒤로가기' } }] },

    { title: 'gbfdrop (채광 기록)', summary: '히히 · 드롭 자동 기록',
      links: [
        { label: '사이트', url: 'https://gbfdrop.jp/' },
        { label: '설치', url: 'https://chromewebstore.google.com/detail/gbfdrop/coailcpblhkijjmmejomdilfpmjkkele' }],
      items: [
        { caution: '몇 년째 문제없는 확장이지만 정지의 위험이 없다고 볼 수는 없어요.' },
        { step: '사이트 가입 → 확장 설치 → 확장 설정에서 로그인 후 *保存(저장)*' },
        { table: [
          ['추천 설정', ['집계 딜레이: 500ms', '알림: 켬 (히히만 체크)', '아이콘 애니: 켬', '로컬 저장 · 자동 송신: 끔']]] },
        { tip: { tag: '안 될 때', text: '비밀번호가 거꾸로 입력되는 버그가 있음 · 다른 곳에 써서 복사·붙여넣기' } }] }
  ];

  const SOURCE = '참고 : 그랑사이퍼 갤 「내가 사용하는 퐞 브라우저 세팅 V4」';

  // Copies text; the button keeps its exact size while it shows 복사됨 briefly.
  function copyText(text, btn) {
    const done = () => {
      btn.classList.add('is-done');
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
    const out = { target: '_blank', rel: 'noopener noreferrer' };
    // Inline *bold* and `code` highlighting
    const rich = text => text.split(/(\*[^*]+\*|`[^`]+`)/).filter(Boolean).map(part => {
      if (part.startsWith('*') && part.endsWith('*')) return h('b', { text: part.slice(1, -1) });
      if (part.startsWith('`') && part.endsWith('`')) return h('code', { class: 'st-inline', text: part.slice(1, -1) });
      return part;
    });
    const chip = text => {
      if (text.startsWith('✓ ')) return h('span', { class: 'st-chip is-check' }, h('i', { text: '✓' }), text.slice(2));
      if (text.startsWith('● ')) return h('span', { class: 'st-chip is-radio' }, h('i', { text: '●' }), text.slice(2));
      const idx = text.indexOf(': ');
      if (idx > 0) return h('span', { class: 'st-chip is-pair' }, h('span', { class: 'st-ck', text: text.slice(0, idx) }), h('b', { class: 'st-cv', text: text.slice(idx + 2) }));
      return h('span', { class: 'st-chip', text });
    };
    function card(s, group, i) {
      let stepNo = 0;
      const blocks = s.items.map(b => {
        if (b.step) {
          stepNo++;
          return h('div', { class: 'st-row' },
            h('span', { class: 'st-no', text: String(stepNo) }),
            h('p', { class: 'st-p' }, rich(b.step)));
        }
        if (b.caution) return h('div', { class: 'st-caution', role: 'note' },
          h('span', { class: 'st-bang', 'aria-hidden': 'true', text: '!' }),
          h('span', { class: 'st-caution-text', text: b.caution }));
        if (b.tip) return h('div', { class: `st-tip${b.tip.tag === '안 될 때' ? ' is-warn' : ''}` },
          h('span', { class: 'st-tip-tag', text: b.tip.tag }),
          h('span', { class: 'st-tip-text' }, rich(b.tip.text)));
        if (b.copy) {
          const btn = h('button', { type: 'button', class: 'st-copy-btn', 'aria-label': `${b.copy.label || b.copy.text} 복사`, onclick: () => copyText(b.copy.text, btn) }, h('span', { text: '복사' }));
          return h('div', { class: 'st-copy' },
            b.copy.label ? h('div', { class: 'st-copy-head' },
              h('span', { class: 'st-copy-tag', text: b.copy.label }),
              b.copy.hint ? h('span', { class: 'st-copy-hint', text: b.copy.hint }) : null) : null,
            h('div', { class: 'st-copy-box' }, h('code', { class: 'st-code', text: b.copy.text }), btn));
        }
        if (b.table) return h('dl', { class: 'st-table' }, b.table.flatMap(([k, vs, sub]) => [
          h('dt', { text: k }),
          h('dd', null,
            vs.map(chip),
            sub ? h('div', { class: 'st-subbox' },
              h('div', { class: 'st-subbox-head' },
                h('span', { class: 'st-subbox-arrow', 'aria-hidden': 'true', text: '↳' }),
                h('span', { class: 'st-subbox-btn', text: sub.btn }),
                sub.note ? h('span', { class: 'st-subbox-note', text: sub.note }) : null),
              h('div', { class: 'st-subbox-chips' }, sub.chips.map(chip))) : null)]));
        if (b.flags) return h('div', { class: 'st-flags' }, [['on', 'Enabled'], ['off', 'Disabled']].map(([key, name]) =>
          h('div', { class: `st-flag-box is-${key}` },
            h('div', { class: 'st-flag-head' }, h('span', { class: 'st-flag-badge', text: name }), h('span', { class: 'st-flag-cnt', text: `${b.flags[key].length}개` })),
            h('div', { class: 'st-flag-list' }, b.flags[key].map(f => {
              const btn = h('button', { type: 'button', class: 'st-flag', title: '눌러서 복사', onclick: () => copyText(f, btn) }, f);
              return btn;
            })))));
        return null;
      });
      return h('section', { class: 'st-step', id: `st-step-${group}-${i}` },
        h('h3', { class: 'st-head' }, h('span', { class: 'st-num', text: String(i + 1) }), h('span', { class: 'st-title', text: s.title })),
        h('div', { class: 'st-summary' },
          h('span', { class: 'st-summary-text', text: s.summary }),
          s.links ? h('div', { class: 'st-links' }, s.links.map(l =>
            h('a', Object.assign({ class: 'st-link', href: l.url, title: `${l.label} 열기` }, out), h('span', { text: l.label })))) : null),
        h('div', { class: 'st-body' }, blocks));
    }
    return h('div', { class: 'st-wrap' },
      STEPS.map((s, i) => card(s, 'base', i)),
      h('h3', { class: 'st-sub' }, h('span', { text: '쓸만한 확장 프로그램' })),
      EXTENSIONS.map((s, i) => card(s, 'ext', i)),
      h('p', { class: 'note st-source', text: SOURCE }));
  }

  root.GBF_SETTING = { STEPS, EXTENSIONS, render };
})(globalThis);
