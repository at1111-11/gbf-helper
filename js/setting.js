// 저널 "브라우저 세팅" section (1.47.0; one plain layout for every card since 1.54.1):
// step-by-step browser setup guide from grancypher gallery post #2967 "내가 사용하는 퐞 브라우저 세팅 V4".
// Static: nothing is saved. The game address only appears inside copyable text (never a link or network request).
(function (root) {
  // Every card has the same order: ban-risk caution, numbered steps (with what to copy or set right under them), small notes at the end.
  //   step: numbered action (*bold*, `code`)   copy: { label, hint, text }
  //   set: [[group name, [[label, value], …]], …]  a list value = boxes to tick, one per line
  //   flags: { on: […], off: […] }                 notes: [[tag, text], …]
  // Same order in every card (user, 1.54.1), but each kind keeps its own look so it can be told apart at a glance (user, 1.54.2):
  // settings = white table with a brown name bar, text to copy = dark box, flags = green / red box, caution = red box, notes = tan strip.
  // The base steps count from 0; key = 중요 mark (monitor refresh rate, user, 1.59.0).
  const STEPS = [
    { title: '모니터 주사율 맞추기', key: true, summary: '62Hz가 가장 빠르고, 안 되면 60Hz',
      links: [{ label: '체크 사이트', url: 'https://eriri.net/gbf-delay/' }],
      items: [
        { step: '윈도우 설정 → 시스템 → 디스플레이 → *고급 디스플레이*에서 *새로 고침 빈도* 바꾸기' },
        { set: [['새로 고침 빈도', [['가능하면', '62Hz (31의 배수)'], ['불가능하면', '60Hz (30의 배수)']]]] },
        { step: '*체크 사이트*에서 *テストを開始*(테스트 시작)을 눌러 지연 확인' }],
      notes: [['목록에 62Hz가 없을 때', '그래픽카드 제어판의 사용자 지정 해상도에서 62Hz 추가. 추가가 안 되는 모니터는 60Hz']] },

    // 1.66.0 (user): AIM Toolkit instead of ImDisk Toolkit. Same author's successor with the same settings window, so every value is kept.
    // 1.72.1 (user): Windows' TEMP is no longer moved to R:. Other programs' installers followed it there and filled the 1 GB; the game cache only needs R:\Gbf.
    { title: '램디스크 (AIM Toolkit)', summary: '캐시를 램(R:)에 올려 로딩 단축',
      links: [{ label: 'AIM 받기', url: 'https://sourceforge.net/projects/aim-toolkit/' }],
      items: [
        { step: '받은 `AIMtk.zip`의 압축을 풀고 `install.bat`을 실행해 설치' },
        { step: '`C:\\ramdisk escape` 폴더 만들기' },
        { step: '바탕화면의 *Ram 디스크 구성*(RamDisk Configuration)을 열어 아래처럼 맞추고 *확인*' },
        { set: [
          ['기본 탭', [['크기', '1 GB'], ['드라이브 문자', 'R:'], ['파일 시스템', 'NTFS'], ['체크', ['Windows 시작 시 실행']]]],
          ['고급 탭', [['드라이브 레이블', 'RamDisk'], ['체크', ['빠른 포맷']]]],
          ['데이터 탭', [['불러오기', 'C:\\ramdisk escape'], ['체크', ['시스템 종료 시 동기화', '보관 속성이 있는 파일만 복사', 'RamDisk에서 제거된 데이터 삭제']]]]] },
        { step: '빠른 시작 경고창이 뜨면 *종료 설정* → *빠른 시작 켜기* 해제' },
        // 1.66.1: the helper service that saves at shutdown is only registered when this window closes (AIM source, seen on the user's PC).
        { step: 'R:이 생기면 *종료*를 눌러 창 닫기. 창을 켜 둔 채 컴퓨터를 끄면 캐시가 저장되지 않음' }],
      notes: [
        ['TEMP 설정은 그대로', '*TEMP 폴더 만들기*와 *TEMP 변수 설정…*은 쓰지 않기. 다른 프로그램의 설치 파일까지 R:에 풀려 용량이 가득 참'],
        ['이미 R:로 바꿨다면', '윈도우 검색 → *시스템 환경 변수 편집* → *환경 변수*에서 TEMP와 TMP를 되돌리고 재부팅. 위쪽(사용자)은 `%USERPROFILE%\\AppData\\Local\\Temp`, 아래쪽(시스템)은 `%SystemRoot%\\TEMP`'],
        ['ImDisk를 쓰던 경우', 'ImDisk를 먼저 제거하고 재부팅한 뒤 설치. AIM을 깐 뒤에 ImDisk를 제거했으면 AIM을 다시 설치'],
        ['R:이 안 보일 때', '윈도우 업데이트 뒤 가끔 생김. *Ram 디스크 구성*을 열어 *확인*을 다시 누르기'],
        ['체크가 회색일 때', '창 위쪽 *현재 사용할 수 없는 설정 변경* 누르기'],
        ['경고창을 닫았을 때', '\'윈도우11 빠른 시작 켜기 해제\' 검색']] },

    { title: '브라우저 설치 · 바로가기', summary: '스킬창 슬라이드 모션 제거',
      links: [{ label: 'Iron 1.09 받기', url: 'http://download1.srware.net/old/iron/win/109/' }],
      items: [
        { step: '목록에서 `IronPortable64.exe` 설치 (1.09 64비트)' },
        { step: '실행 파일 우클릭 → 속성 → 호환성 → *관리자 권한으로 이 프로그램 실행* 체크' },
        { step: '바로가기 2개를 만들고, 속성의 *대상* 맨 끝에 한 칸 띄운 뒤 붙여넣기' },
        { copy: { label: '설정용', hint: '주소창 · 확장 관리', text: '--disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' } },
        { copy: { label: '게임용', hint: '주소창 없음', text: '--app=https://game.granbluefantasy.jp/#mypage --disk-cache-dir="R:\\Gbf" --disable-backgrounding-occlude --enable-native-gpu-memory-buffers --enable-zero-copy' } },
        { step: '브라우저를 켜서 `R:\\Gbf` 폴더가 생기면 완료' }],
      notes: [
        ['폴더가 안 생길 때', '재부팅 후 다시 실행. 그래도 안 되면 일반판(`srware_iron64.exe`)을 설치해 한 번 켜고 재부팅'],
        ['모션을 안 없애도 되면', '일반판(SRWare Iron) 최신 버전이 리로드가 약간 빠름. 다른 브라우저도 같은 방법으로 가능']] },

    { title: '브라우저 플래그', summary: '설정용 브라우저에서 Ctrl+F로 찾아 변경',
      items: [
        { step: '주소창에 붙여넣어 플래그 화면 열기' },
        { copy: { label: '주소', text: 'chrome://flags' } },
        { step: '아래 항목을 찾아 바꾸기 (누르면 이름 복사)' },
        { flags: {
          on: ['Override software rendering list', 'GPU rasterization', 'Experimental Web Platform features', 'Zero-copy rasterizer', 'Parallel downloading', 'Smooth Scrolling', 'Overlay Scrollbars'],
          off: ['Experimental QUIC protocol', 'Tab Groups Save', 'Tab Hover Card Image', 'Windows Fluent scrollbars', 'Calculate window occlusion on Windows'] } }] },

    { title: '전원 옵션 (최고의 성능)', summary: '숨겨진 윈도우 최고 성능 모드 활성화',
      items: [
        { step: '`cmd`(명령 프롬프트)에 붙여넣어 실행' },
        { copy: { label: '명령어', text: 'powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61' } },
        { step: '제어판 → 전원 옵션 → *최고의 성능* 선택' }] }
  ];

  const EXTENSIONS = [
    { title: 'AdGuard', summary: '좌우 사이드바 · 하단 크기 조절 창 제거',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/adguard-adblocker/bgnkhhnnamicmpeenaelnjfhikgbkllg' }],
      items: [
        { step: '확장 설정의 *사용자 규칙*에 붙여넣기' },
        { copy: { label: '사용자 규칙', text: [
          '@@game-a1.granbluefantasy.jp/assets/img/sp/quest/assets/banner_campaign_exclusive_quest.png$domain=game.granbluefantasy.jp',
          'game.granbluefantasy.jp###cnt-submenu-navi-vertical',
          '@@game-a.granbluefantasy.jp/assets/*$domain=game.granbluefantasy.jp',
          'game.granbluefantasy.jp##div._2ZVw0TYkWYwvh2YurVv1OG._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg:first-child > div._2BWqQOPyLjOBWS8uhzI9ht.z5cwqEHi5T8D9u8TPHH6m:first-child > div.PO3cDgd37s3whU_lHh0h3.z5cwqEHi5T8D9u8TPHH6m._2lsvE43T8AGADGf6xw_zWs._2GSEVm9wJNRxSdrjUOaWsg > div.xP9flNycmquLzGinPitPB.z5cwqEHi5T8D9u8TPHH6m._1F1JURU_e5JumwmOliYS9x:first-child > nav.VSPSbtccLr1T90zw6B9_K.z5cwqEHi5T8D9u8TPHH6m._3GDjgeyJeTkUZsdsukD0CO._2GSEVm9wJNRxSdrjUOaWsg',
          'game.granbluefantasy.jp###treasure-footer > div.cnt-treasure-footer.plain > div.prt-treasure-footer-setting:first-child'].join('\n') } }],
      notes: [['안 될 때', '메모장에 붙여 공백을 지우고 다시 넣기']] },

    { title: '크롬 테마 Just Black', summary: '상단 탭 줄 · 스크롤바를 얇게 축소',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/just-black/aghfnjkcakhmadgdomlmlhhaocbkloab' }],
      items: [],
      notes: [['선택 사항', '다크 모드 취향용. 기본이나 다른 색이 좋으면 생략']] },

    { title: 'Shortkeys', summary: '결과창 스킵 · 빠른 리로드용 단축키',
      links: [{ label: '설치', url: 'https://chromewebstore.google.com/detail/shortkeys-custom-keyboard/logpjaacgmcbpdkdchjiaagddngobkck' }],
      caution: '마우스 클릭 좌표를 건드리면 정지의 위험이 있으니 막 쓰면 안 돼요.',
      items: [
        { set: [
          ['뒤로가기', [['Shortcut', 'Backspace'], ['Behavior', 'Location - Go back']]],
          ['페이지 이동', [['Shortcut', '원하는 키 (마우스 버튼 할당)'], ['Behavior', 'Bookmarks - Open bookmark/bookmarklet in current tab']]]] }],
      notes: [['예시', '고기캐기 등에서 `1` 키로 옥수 일과 북마크 열기']] },

    { title: 'gbfdrop (채광 기록)', summary: '히히 · 드롭 자동 기록',
      links: [
        { label: '사이트', url: 'https://gbfdrop.jp/' },
        { label: '설치', url: 'https://chromewebstore.google.com/detail/gbfdrop/coailcpblhkijjmmejomdilfpmjkkele' }],
      caution: '몇 년째 문제없는 확장이지만 정지의 위험이 없다고 볼 수는 없어요.',
      items: [
        { step: '사이트에 가입하고 확장 설치' },
        { step: '확장 설정에서 로그인 후 *保存(저장)*' },
        { set: [
          ['추천 설정', [['집계 딜레이', '500ms'], ['알림', '켬 (히히만 체크)'], ['아이콘 애니', '켬'], ['로컬 저장', '끔'], ['자동 송신', '끔']]]] }],
      notes: [['로그인이 안 될 때', '비밀번호가 거꾸로 입력되는 버그가 있음. 다른 곳에 써서 복사·붙여넣기']] }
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
    const flat = (cls, tag, text) => h('p', { class: cls }, h('b', { text: tag }), h('span', null, rich(text)));
    function copyBlock(c) {
      const btn = h('button', { type: 'button', class: 'st-copy-btn', 'aria-label': `${c.label} 복사`, onclick: () => copyText(c.text, btn) }, h('span', { text: '복사' }));
      if (c.text.length < 20) return h('div', { class: 'st-copy' }, h('div', { class: 'st-copy-head' }, h('code', { class: 'st-code', text: c.text }), btn));
      return h('div', { class: 'st-copy' },
        h('div', { class: 'st-copy-head' }, h('b', { text: c.label }), c.hint ? h('span', { text: c.hint }) : null, btn),
        c.text.includes('\n') ? h('code', { class: 'st-code is-lines', tabindex: '0', text: c.text })
          : h('code', { class: 'st-code' }, c.text.split(' ').flatMap((x, i) => i ? [' ', h('span', { text: x })] : [h('span', { text: x })])));
    }
    const setBlock = groups => h('div', { class: 'st-set' }, groups.map(([name, rows]) => h('div', { class: 'st-group' },
      h('h4', { class: 'st-group-name', text: name }),
      h('dl', null, rows.flatMap(([k, v]) => [h('dt', { text: k }),
        h('dd', null, Array.isArray(v) ? v.map(x => h('span', { class: 'st-check', text: x })) : v)])))));
    const flagBlock = flags => h('div', { class: 'st-flags' }, [['on', 'Enabled'], ['off', 'Disabled']].map(([key, name]) =>
      h('div', { class: `st-flag-box is-${key}` },
        h('div', { class: 'st-flag-head' }, h('span', { class: 'st-flag-badge', text: name }), h('span', { class: 'st-flag-cnt', text: `${flags[key].length}개` })),
        h('div', { class: 'st-flag-list' }, flags[key].map(f => {
          const btn = h('button', { type: 'button', class: 'st-flag', title: '눌러서 복사', onclick: () => copyText(f, btn) }, f);
          return btn;
        })))));
    function card(s, group, i) {
      let stepNo = 0;
      const blocks = s.items.map(b => b.step ? h('div', { class: 'st-row' }, h('span', { class: 'st-no', text: String(++stepNo) }), h('p', { class: 'st-p' }, rich(b.step)))
        : b.copy ? copyBlock(b.copy) : b.set ? setBlock(b.set) : flagBlock(b.flags));
      return h('section', { class: 'st-step' + (s.key ? ' is-key' : ''), id: `st-step-${group}-${i}` },
        h('header', { class: 'st-head' },
          h('span', { class: 'st-num', text: String(group === 'base' ? i : i + 1) }),
          h('div', { class: 'st-name' }, h('div', { class: 'st-title-row' }, h('h3', { class: 'st-title', text: s.title }), s.key ? h('span', { class: 'st-key', text: '중요' }) : null), h('p', { class: 'st-summary', text: s.summary })),
          s.links ? h('div', { class: 'st-links' }, s.links.map(l =>
            h('a', Object.assign({ class: 'st-link', href: l.url, title: `${l.label} 열기` }, out), l.label))) : null),
        h('div', { class: 'st-body' },
          s.caution ? h('p', { class: 'st-caution', role: 'note', text: s.caution }) : null,
          blocks,
          s.notes ? h('div', { class: 'st-notes' }, s.notes.map(([tag, text]) => flat('st-note', tag, text))) : null));
    }
    return h('div', { class: 'st-wrap' },
      STEPS.map((s, i) => card(s, 'base', i)),
      h('h3', { class: 'st-sub' }, h('span', { text: '쓸만한 확장 프로그램' })),
      EXTENSIONS.map((s, i) => card(s, 'ext', i)),
      h('p', { class: 'note st-source', text: SOURCE }));
  }

  root.GBF_SETTING = { STEPS, EXTENSIONS, render };
})(globalThis);
