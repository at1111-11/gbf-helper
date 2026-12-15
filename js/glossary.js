// 저널 용어집 (1.27.0; list redone in 1.28.0, meanings rewritten in 1.29.0): slang that DC Inside 그랑사이퍼 갤러리 users
// made up and still write in late 2026, in 가나다 order. Source: tools/glossary-corpus/ (saved once, 2026-12-09: 7,477 titles
// 2025-02 ~ 2026-12 and 275 개념글·질문 bodies with 4,342 comments; look words up offline with `node ctx.cjs word`),
// the 2024 gallery dictionaries, and gbf.wiki for what a weapon or character nickname points to.
// User's rules (2026-12-09, gathered from the user's corrections; CLAUDE.md has the full list):
// 1. Only words players made up — no official names / plain translations / plain shortenings (검호, 고기, 고전장, 극성기, 무브 …).
// 2. A meaning says what the word points to, plus facts that tell it apart (when it runs, how it differs, its cost or drawback).
//    No 'how people write it' notes, title examples or opinion asides (사족: reactions, popularity, predictions).
// 3. A meaning the user gave word for word is kept as given (마찐, 머장, 서불석, 신피디, 엄마, 그페, 레페, 허사, 림○○, 복지, 치규, 양면,
//    ○○항, 트헌, 풀과학, 버프단, A클단, 저공단).
// 4. The icon is the thing the word names: a weapon nickname → that weapon, a word taken from a weapon skill → that skill's
//    icon (관파, 부스트, 허사), a series → any real member (파무, 루미), a character → that character.
// 5. A form with its own meaning gets its own row instead of hiding in another row's other forms (그페 / 레페, 림○○).
// 6. Players' game words, not gbf.wiki's English-derived ones (리미티드 not 그랑데, 신석/장군 not 옵티머스).
// 7. A meaning inferred only from gallery context goes in, and the user is told which words were guessed (2026-12-09 decision; 부스트 was once guessed wrong and fixed by the user).
// 8. Plain shortenings of a name (캇체, 하제, and weapon ones like 흑칠, 히구) are left out. Weapon-skill words are wanted (1.32.0).
// Fields: t word, aka other forms, sk weapon skills (1.39.0), up parent word (1.34.0: a sub-word is listed right under its parent, out of 가나다 order),
// k tag (커뮤 / 가챠 / 인게임 / 무기 / 소환석 / 캐릭터; 1.34.0 had one 편성 tag, split into 무기 / 소환석 in 1.35.0), icon (picture path or 'g:<name>' drawn symbol), d meaning.
(function (root) {
  const I = n => `img/${n}`, G = n => `img/glossary/${n}.webp`, R = n => `img/raids/${n}.webp`;
  // 1.39.0 (user's request): a weapon word lists that weapon's skills — icon, what it does, unlock level (Lv120 / Lv150 when not
  // there from the start). From gbf.wiki's weapons table (2026-12-15); 루미너스 weapons show their Lv250 (II) skills. Not for 종말 / 파무.
  const S = (icon, text, lv) => ({ icon: G(icon), text, lv });
  const TERMS = [
    { t: 'A클단', up: '고좆', k: '인게임', icon: G('crew'), d: '고전장 A조를 목표로 달리는 단' },
    { t: '가챠핀', k: '가챠', icon: G('gachapin'), d: '12월과 주년에만 진행하는 가챠이벤' },
    { t: '각인석', k: '소환석', icon: G('surtr'), d: '크레스트 시리즈로 분류되는 수르트, 용길공주 등의 소환석. 메인 착용시 +1각인으로 시작, 콜효과로 +1각인 주는 효과가 있음.' },
    { t: '갸오오', k: '캐릭터', icon: G('berserker'), d: '4차직업 베르세르크' },
    { t: '견수', k: '무기', icon: G('ws-guard'), d: '무기 스킬 「堅守」. HP가 적을수록 방어력 상승' },
    { t: '고좆', aka: '풍고좆', k: '인게임', icon: I('gacha/gw.webp'), d: '고전장. 풍고좆 = 풍속성 유리 고전장' },
    { t: '공각', aka: '방각 · 특각 · 어빌각', k: '무기', icon: G('awakening'), d: '무기 각성의 종류. 공각 = 공격 각성, 방각 = 방어 각성, 특각 = 특수 각성, 어빌각 = 어빌리티 데미지 각성' },
    { t: '공인', k: '무기', icon: G('ws-atk'), d: '무기 스킬 「攻刃」. 공격력 상승' },
    { t: '과학', k: '커뮤', icon: G('spark'), d: '천장쳤는데 나오면 과학임' },
    { t: '관파', aka: '오의관파 · 스킬관파 · 풍관파', k: '무기', icon: G('skill-impalement'), d: '적 방어력 무시 무기 스킬. 오의관파·스킬관파 = 오의·어빌리티 데미지 스킬이 함께 붙은 관파 무기' },
    { t: '그라부룻', aka: '룻', k: '커뮤', icon: 'g:comic', d: '공식 4컷 만화 「ぐらぶるっ!」' },
    { t: '그라페스', aka: '퐞페스', k: '커뮤', icon: 'g:fes', d: '해마다 열리는 공식 오프라인 축제(グラブルフェス)' },
    { t: '그페', aka: '그랜드 페스', up: '페스', k: '가챠', icon: I('gacha/ticket-1.webp'), d: '월중순에 개최하는 확률 6% 가챠이벤. 레페와 풀이 다르고 시즌한정과 겹치는 일이 잦음.' },
    { t: '극기', up: '종말', k: '무기', icon: G('pendulum-sagacity'), d: '초월한 종말 무기의 세번째 스킬 중 하나. 공격력·데미지 상한·어빌리티 데미지 상한 상승, 어빌리티 데미지 증폭' },
    { t: '극오', up: '종말', k: '무기', icon: G('pendulum-supremacy'), d: '초월한 종말 무기의 세번째 스킬 중 하나. 공격력·데미지 상한 상승, 오의·체인 버스트 데미지 증폭' },
    { t: '극파', up: '종말', k: '무기', icon: G('pendulum-extremity'), d: '초월한 종말 무기의 세번째 스킬 중 하나. 공격력·데미지 상한·연속 공격 확률 상승, 일반 공격 데미지 증폭' },
    { t: '근근', aka: '근근탭', k: '가챠', icon: G('ssr'), d: '가챠에서 좋은 걸 뽑은 자랑, 또는 그 결과' },
    { t: '기간제', aka: '기간제 티켓', k: '가챠', icon: I('gacha/ticket-1.webp'), d: '쓸 수 있는 기한이 정해진 무료 가챠 티켓' },
    { t: '기교', k: '무기', icon: G('ws-tec'), d: '무기 스킬 「技巧」. 크리티컬 확률 상승' },
    { t: '기련', k: '무기', icon: G('ws-train'), d: '무기 스킬 「技錬」. 어빌리티 데미지 상한 상승과 어빌리티 데미지 보충' },
    { t: '깡정', aka: '금강정', k: '인게임', icon: G('sunstone'), d: '금강정. SSR 소환석 최종 해방과 십현자 4번째 어빌리티에 쓰는 재료' },
    { t: '난무', k: '무기', icon: G('ws-ranbu'), d: '무기 스킬 「乱舞」. 공격력과 트리플 어택 확률 상승' },
    { t: '난입', k: '인게임', icon: 'g:in', d: '남이 연 레이드에 구원으로 들어가는 것 (↔ 자발)' },
    { t: '노노', aka: '○○x', k: '인게임', icon: 'g:no', d: '"~없이". 편성에서 핵심 무기·캐릭이 빠졌다는 표시' },
    { t: '노루', up: '고좆', k: '인게임', icon: G('roe-deer'), d: '고전장 안달리고 쉬면 노루임' },
    { t: '노루마', aka: '노르마', up: '고좆', k: '인게임', icon: G('crew'), d: '기공단이 고전장에서 단원마다 정해 두는 공헌도 목표' },
    { t: '노버', aka: '0버 · 1버 · 1콜', k: '인게임', icon: 'g:zero', d: '어빌리티 버튼을 누르지 않는 편성. n버 = 버튼 n번, 1콜 = 소환 1번' },
    { t: '눈물', k: '인게임', icon: G('journey-drop'), d: '셰로샵의 드랍율 업 같은 버프. 셰로샵 버프가 눈물처럼 생김' },
    { t: '다마', aka: '다마강', k: '인게임', icon: G('damascus'), d: '다마스커스 강. 같은 무기를 하나 더 겹치는 대신 써서 SSR 무기 상한 해방을 한 단계 올리는 재료' },
    { t: '다마할배', aka: '할배', k: '캐릭터', icon: G('estarriola'), d: '바람 속성 십현자 에스타리오라' },
    { t: '단공', aka: '전공', k: '인게임', icon: G('crew'), d: '레이드 구원 요청을 기공단원에게만 공개하는 것. 전공 = 전체 공개' },
    { t: '단구야', aka: '쌍구야', k: '소환석', icon: I('party/p-kaguya.webp'), d: '드롭률을 올리는 카구야 소환석을 메인에만 둔 편성. 쌍구야 = 메인·친구 둘 다 카구야' },
    { t: '단챠', aka: '단차 · 무료단챠', k: '가챠', icon: I('gacha/ticket-1.webp'), d: '가챠 1회 뽑기. 무료단챠 = 캠페인 기간에 하루 한 번 주는 무료 1회 뽑기' },
    { t: '돌', aka: '4돌 · 5돌 · 1풀', k: '인게임', icon: G('uncap'), d: '상한 해방 단계(별 개수). 1풀 = 끝까지 해방한 무기 한 자루' },
    { t: '똥', aka: '엄마똥 · 시에테똥 · 천원똥', k: '인게임', icon: G('extinction-vestige'), d: '그 레이드에서만 나오는 전용 드롭 재료' },
    { t: '라파엘권', k: '무기', icon: G('galgalim'), d: '리밋 캐릭터 라파엘의 바람 속성 격투 무기 「天風の鋭輪」', sk: [S('sk-whole-4-3-2', '혼신 II(대) — HP가 많을수록 공격력 대폭 상승'), S('sk-job-weapon', '메인(주인공): 일반 공격 후 바람 아군 공격력 10%·DA 15%·TA 10%·데미지 보충 1만씩 쌓임 (최대 3번)', 'Lv120'), S('sk-job-weapon', '메인(주인공): 1번 어빌리티를 쓰면 1턴 동안 두 번 공격, 유리 속성 추가 데미지 30%, 일반 공격 데미지 상한 10% 상승', 'Lv150')] },
    { t: '레페', aka: '레전드 페스', up: '페스', k: '가챠', icon: I('gacha/ticket-1.webp'), d: '월말에 개최하는 확률 6% 가챠이벤. 그페와 풀이 다르고 리미티드와 별개로 십이신장이라는 라인업이 존재.' },
    { t: '루미', aka: '루미너스', k: '무기', icon: G('rhomphaia'), d: '골드 문으로 교환하는 무기 시리즈(조시모스·에레슈키갈·개풍절도·무르시엘라고·흑칠태도·히구라시·수총·팡단검 등)' },
    { t: '루제', aka: '루시제로', k: '인게임', icon: R('lucizero'), d: '고난이도 레이드 다크 랩처 제로' },
    { t: '리로드', aka: '노리로드', k: '인게임', icon: G('reload'), d: '공격 직후 페이지를 새로고침해 연출을 건너뛰는 요령. 안 하면 노리로드' },
    { t: '리밋', aka: '리미티드', k: '가챠', icon: G('series-grand'), d: '리미티드. 그페·레페에서만 뽑을 수 있는 한정 캐릭터와 그 무기' },
    { t: '리세계', aka: '맨땅계', k: '커뮤', icon: 'g:acct', d: '13년차 게임의 스타트라인. 보통 20-30만원' },
    { t: '○리진', aka: '위리진 · 파리진 · 랜리진 · 레리진', k: '캐릭터', icon: G('origin'), d: '오리진 계열 주인공 직업. 위리진 = 위자드 오리진, 파리진 = 파이터 오리진, 랜리진 = 랜서 오리진, 레리진 = 레인저 오리진' },
    { t: '림○○', aka: '할○○(할로윈) · 수○○(수영복) · 클○○(크리스마스) · 유○○(유카타) · 발○○(발렌타인) · 웨○○(웨딩) · 드○○(드레스업)', up: '리밋', k: '캐릭터', icon: G('series-grand'), d: '타속성 원본이 존재하는 캐릭터의 리미티드 버전이 나왔을때 분간하기 위해 부르는 말.' },
    { t: '샤를검', k: '무기', icon: G('solais-dion'), d: '리밋 샤를의 바람 속성 검 「輝剣クラウ・ソラス・ディオン」', sk: [S('sk-job-weapon', '발동 중인 무기 스킬이 15종류 이상이면 공격력·방어력·데미지 상한 상승(특수)'), S('sk-god-4', '신위(소) — 공격력·최대 HP 소폭 상승', 'Lv150')] },
    { t: '링크스', aka: '링크스 티켓', k: '가챠', icon: G('links'), d: '일본 통신사 링크스메이트 혜택으로 받는 캐릭·소환석 선택 티켓' },
    { t: '마찐', aka: '마그나', k: '소환석', icon: R('tia3'), d: '마그나 찐따. 드랍템으로 장판 대부분을 채우는 무과금/소과금 편성' },
    { t: '매너연', k: '가챠', icon: I('gacha/ticket-10.webp'), d: '천장까지 갈 생각 없이 몇 번만 돌려 보는 10연' },
    { t: '머장', k: '캐릭터', icon: R('siete'), d: '십천중 시에테' },
    { t: '메테라활', k: '무기', icon: G('aetherial-maverick'), d: '리밋 캐릭터 메테라의 바람 속성 활 「マーヴェリック・エーテリアル」', sk: [S('sk-job-weapon', '어빌리티 데미지 보충'), S('skill-impalement', '관파 — 적 방어력을 크게 무시, 공격력 소폭 상승', 'Lv120'), S('sk-job-weapon', '어빌리티 데미지 상한 상승·어빌리티 데미지 증폭(특수). 가호를 받는 무기 스킬(마그나·통상 등) 중 하나가 280% 이상이면 효과가 커짐', 'Lv150')] },
    { t: '멸진검', aka: '무겐검', k: '무기', icon: G('extinction-blade'), d: '무겐 레이드에서 나오는 불 속성 검 「滅尽剣」', sk: [S('ws-guard', '견수(대) — HP가 적을수록 방어력 대폭 상승'), S('sk-moment-1-1', '찰나(소) — 공격력·크리티컬 확률 소폭 상승'), S('sk-job-weapon', '크리티컬 데미지 보충', 'Lv120')] },
    { t: '무겐활', k: '무기', icon: G('mortality-bow'), d: '무겐 레이드에서 나오는 불 속성 활 「必滅弓」', sk: [S('sk-job-weapon', '가호를 받는 무기 스킬(마그나·통상 등) 중 하나가 280% 이상이면 공격력 20%(EX항)·방어력 15% 상승'), S('sk-job-weapon', '어빌리티 데미지 상한 10%·일반 공격 데미지 상한 5% 상승', 'Lv120')] },
    { t: '무쌍', k: '무기', icon: G('ws-musou'), d: '무기 스킬 「無双」. 공격력과 더블 어택 확률 상승' },
    { t: '문어', k: '소환석', icon: G('varuna'), d: '바루나. 보통 수장군 얘기' },
    { t: '민초', aka: '슈얼바', k: '인게임', icon: R('subaha'), d: '고난이도 레이드 슈퍼 얼티밋 바하무트' },
    { t: '바보', aka: '바브', k: '캐릭터', icon: R('bubs'), d: '벨제바브' },
    { t: '바알도', k: '무기', icon: G('solomon-accelerator'), d: '불 속성 바알의 도 「ソロモンアクセル」', sk: [S('ws-ta', '삼수(대) — 연속 공격 확률 대폭 상승'), S('sk-tec-1-2', '기교(중) — 크리티컬 확률 상승'), S('sk-atk-1-1', '공인(소) — 공격력 소폭 상승', 'Lv120')] },
    { t: '반홍', aka: '완홍', k: '인게임', icon: I('item-half.webp'), d: '하프 엘릭서(AP 절반 회복). 완홍 = 엘릭서(AP 전부 회복)' },
    { t: '발프검', k: '무기', icon: G('orderbringer'), d: '리밋 캐릭터 발프리드의 바람 속성 검 「オーダーブリンガー」', sk: [S('sk-job-weapon', '일반 공격 데미지 보충'), S('sk-moment-4-1', '찰나(소) — 공격력·크리티컬 확률 소폭 상승', 'Lv120'), S('sk-concurrent-attack-4-3', '추격(대) — 공격할 때 바람 속성 추가 데미지', 'Lv150')] },
    { t: '방진', aka: '통상 · EX', k: '무기', icon: G('ws-magna'), d: '마그나 소환석의 가호로 효과가 커지는 무기 스킬 계열. 통상 = 신석(장군) 가호로 커지는 계열, EX = 가호를 받지 않는 계열' },
    { t: '배수', k: '무기', icon: G('ws-backwater'), d: '무기 스킬 「背水」. HP가 적을수록 공격력 상승' },
    { t: '버프단', up: '고좆', k: '인게임', icon: G('crew'), d: '고전장과 상관없이 공단 버프를 받는 용도만 있는 단' },
    { t: '보좆', k: '가챠', icon: I('item-crystal.webp'), d: '가챠를 돌리는 유료 재화 보석' },
    { t: '복지', aka: '엄복 · 천복 · 루제복', k: '커뮤', icon: 'g:code', d: '고난이도 도전이 어려운 사람들을 위해 들어오기만 하면 보상을 받을 수 있게 도와줌. 보통 별다른 입장제한은 없으나 들어가는 편성의 속성을 통일해놔야 의미가 있으니 주의. 받고나서 감사하다고 땡큐콘이나 댓글 남기기.' },
    { t: '부스트', aka: '풍부스트 · 수부스트', k: '무기', icon: G('skill-optimus'), d: '리미티드 카구야 무기 등에 달려 있는 장군의 가호 증가 스킬' },
    { t: '빡통', k: '캐릭터', icon: G('beatrix'), d: '베아트릭스' },
    { t: '빨상', aka: '자발빨상', k: '인게임', icon: I('icons/chest-red.webp'), d: '레이드를 연 사람(호스트)만 받는 빨간 상자. 파상(파란 상자)·금상(금색 상자)도 같은 식' },
    { t: '쁠알', k: '인게임', icon: 'g:plus', d: '무기/소환석(+99)>캐릭터(+300)에 바를 수 있는 스텟 아이템. 탈착 가능.' },
    { t: '사료', k: '커뮤', icon: I('item-crystal.webp'), d: '운영이 무료로 뿌리는 보석·티켓' },
    { t: '사이게', k: '커뮤', icon: 'g:cy', d: '사이게임즈(Cygames). 개발·운영사' },
    { t: '삼수', k: '무기', icon: G('ws-ta'), d: '무기 스킬 「三手」. 트리플 어택 확률 상승' },
    { t: '서불석', k: '가챠', icon: G('belial'), d: '서프라이즈 티켓으로 고를 수 없는 가챠 소환석(=서프불가석). 주로 연말레페에 출시.' },
    { t: '서프', aka: '루미서프', k: '가챠', icon: 'g:surprise', d: '서프라이즈 티켓. 유료 상품으로, 캐릭·소환석 하나를 골라 받고 10연도 줌' },
    { t: '셀렉스좆', up: '스좆', k: '가챠', icon: G('ssr'), d: '스좆에서 구성품을 고를 수 있게 해준 진화형 패키지' },
    { t: '셰로티켓', k: '가챠', icon: G('siero-ticket'), d: '시에로 스페셜 픽 티켓. 골드 문으로 교환하는 선택 티켓' },
    { t: '수총', aka: '흐레스벨그', k: '무기', icon: G('hraesvelgr'), d: '물 속성 루미너스 총 흐레스벨그(フレズヴェルク). 옵션은 Lv250 기준', sk: [S('sk-job-weapon', '메인(주인공): 일반 공격으로 오의 게이지가 오르지 않는 대신 일반 공격 데미지 30% 증폭, 일반 공격이 랜덤한 적에게 4회'), S('sk-job-weapon', '메인: 단일 공격에 물 속성 추격 80%, 연속 공격 때마다 데미지 상한 4% 상승 (최대 20%)'), S('sk-job-weapon', '메인: 데미지 보충 10만·데미지 상한 10% 상승, 대신 연속 공격 확률 50% 감소', 'Lv150')] },
    { t: '수호', k: '무기', icon: G('ws-hp'), d: '무기 스킬 「守護」. 최대 HP 상승' },
    { t: '스좆', aka: '스타레전드', k: '가챠', icon: G('ssr'), d: '주기적으로 파는 3150엔짜리 쓰알확정 스타레전드 패키지. 내부 확률이 개별 최저 7%까지 떨어짐.' },
    { t: '시저검', k: '무기', icon: G('white-sword-splendor'), d: '리밋 캐릭터 시저의 빛 속성 검 「白耀剣」', sk: [S('sk-job-weapon', '어빌리티 데미지 보충'), S('sk-rigor-5-3', '어빌리티로 데미지를 주면 빛 속성 추가 데미지 1회 (대)', 'Lv120'), S('sk-tec-5-3', '기교(대) — 크리티컬 확률 대폭 상승', 'Lv150')] },
    { t: '신기', up: '파무', k: '무기', icon: G('anklet-ascendance'), d: '파무의 세번째 스킬 중 하나. 주인공의 어빌리티 데미지 상한 상승(레벨 200부터 같은 속성 아군 전체)' },
    { t: '신오', up: '파무', k: '무기', icon: G('anklet-maximality'), d: '파무의 세번째 스킬 중 하나. 주인공의 오의 데미지 상한 상승(레벨 200부터 같은 속성 아군 전체)' },
    { t: '신위', k: '무기', icon: G('ws-god'), d: '무기 스킬 「神威」. 공격력과 최대 HP 상승' },
    { t: '신장', aka: '십이신장 · 말신장', k: '캐릭터', icon: G('anila'), d: '십이지 캐릭터 시리즈(아닐라, 안치라, 마히라 …). 해마다 새해를 앞두고 그해 띠 캐릭터가 나옴. 말신장 = 말띠 신장' },
    { t: '신파', up: '파무', k: '무기', icon: G('anklet-oblivion'), d: '파무의 세번째 스킬 중 하나. 주인공의 일반 공격 데미지 상한 상승(레벨 200부터 같은 속성 아군 전체)' },
    { t: '신피디', k: '커뮤', icon: 'g:pd', d: '현재 프로듀서의 호칭' },
    { t: '쓰알', k: '가챠', icon: G('ssr'), d: 'SSR. 노쓰알 = SSR이 하나도 안 나옴' },
    { t: '아키에스석', aka: '로단석', k: '소환석', icon: G('lodern'), d: '아키에스 시리즈로 분류되는 로단, 바스테트 등의 소환석. 속성에 따라 서브옵션으로 어빌/평타/오의(예정) 뎀증과 상한을 굉장히 파격적으로 뚫어줌.' },
    { t: '악멸', aka: '시바활', k: '무기', icon: G('purifying-thunderbolt'), d: '그페캐릭터 시바 무기', sk: [S('sk-deadly-1-3', '필살(대) — 오의 데미지·상한 대폭 상승'), S('ws-tec', '기교(대) — 크리티컬 확률 대폭 상승', 'Lv150')] },
    { t: '암닭', k: '캐릭터', icon: G('jeanne-dark'), d: '잔다르크 (암)' },
    { t: '약사', k: '캐릭터', icon: G('bhaisa'), d: '바이슈라(バイシュラ). 칭호 「薬師の座(약사의 자리)」에서 온 별명. 십이신장을 동생으로 여기는 누나 격 캐릭터' },
    { t: '양면', aka: '단면', k: '소환석', icon: 'g:dual', d: '메인 소환석 = 친구 소환석이면 양면, 하나만 쓰면 단면. 버프에서 항을 구분하는 용도로 양면/단면이라고 하는 경우도 있으나 보통은 전자를 뜻함.' },
    { t: '얼바', k: '인게임', icon: R('ubhl'), d: '얼티밋 바하무트 HL' },
    { t: '엄마', aka: '마망 · 베르', k: '인게임', icon: R('versusia'), d: '고난이도 레이드 베르수시아 혹은 베르수시아 소환석' },
    { t: '엘멘화', aka: '갈갈', k: '인게임', icon: I('item-quartz.webp'), d: '무기·소환석을 엘리먼트(강화 재료)로 바꾸는 것. 갈갈 = 갈아 버린다는 뜻으로 같은 말' },
    { t: '옥수수', k: '캐릭터', icon: G('melissabelle'), d: '메릿사벨' },
    { t: '옹기봇', k: '소환석', icon: R('colo3'), d: '콜로서스. 보통 화마찐 얘기' },
    { t: '유엘도', k: '무기', icon: G('sennen-goji'), d: '리밋 캐릭터 유엘(림유엘)의 불 속성 도 「千年護持」', sk: [S('sk-job-weapon', '어빌리티 데미지 보충'), S('sk-penetrate-defense-1-3', '관파 — 적 방어력을 크게 무시, 공격력 소폭 상승', 'Lv120'), S('sk-job-weapon', '어빌리티 데미지 상한 상승·어빌리티 데미지 증폭(특수). 가호를 받는 무기 스킬(마그나·통상 등) 중 하나가 280% 이상이면 효과가 커짐', 'Lv150')] },
    { t: '은총', k: '무기', icon: G('ws-grace'), d: '무기 스킬 「恩寵」. 최대 HP와 약화 내성 상승' },
    { t: '이수', k: '무기', icon: G('ws-da'), d: '무기 스킬 「二手」. 더블 어택 확률 상승' },
    { t: '자발', k: '인게임', icon: 'g:host', d: '레이드를 직접 여는 것(호스트) (↔ 난입)' },
    { t: '장군', aka: '신석', k: '소환석', icon: G('zeus'), d: '옵티머스 시리즈로 분류되는 아그니스, 바루나 등의 소환석(=신석)을 메인으로 사용해 리미티드 무기 위주로 장판을 채우는 과금유저용 편성. 들어가는 재화가 매우 많고 어중간하게 따라가면 마찐이 더 강하거나 가성비로 이겨먹기 때문에 게임에 익숙해지기 전까지는 건드리지 말것.' },
    { t: '장어', k: '소환석', icon: R('levi3'), d: '리바이어던. 보통 수마찐 얘기' },
    { t: '장판', k: '무기', icon: 'g:grid', d: '무기 편성(무기 칸 배치)' },
    { t: '저공단', up: '고좆', k: '인게임', icon: G('crew'), d: '고전장 A조 전승을 목표로 하되 달리는 타이밍에 제한을 두는 방침이 있음' },
    { t: '절권', k: '무기', icon: G('fist-destruction'), d: '레페캐릭터 라인하르자 무기', sk: [S('sk-moment-1-3-2', '찰나 II(대) — 공격력·크리티컬 확률 대폭 상승'), S('sk-ta-1-1', '삼수(소) — 연속 공격 확률 소폭 상승')] },
    { t: '정가', aka: '천장', k: '가챠', icon: G('spark'), d: '300연(천장)을 채워 원하는 캐릭·소환석을 받는 것' },
    { t: '종말', k: '무기', icon: G('dark-opus'), d: '루실리우스 레이드(다크 랩처·루시제로)의 재료로 교환하는 무기 시리즈(終末の神器). 마그나용과 장군용 두 계열이 있고, 초월하면 세번째 스킬에 극기·극오·극파를 고를 수 있음' },
    { t: '지쿤', aka: '지쿤검', k: '캐릭터', icon: R('siegfried'), d: '지크프리트. 지쿤검 = 그 무기' },
    { t: '쯔요', aka: '츠요', k: '인게임', icon: R('pbhl'), d: '프로토 바하무트 HL(つよばは)' },
    { t: '찰나', k: '무기', icon: G('ws-moment'), d: '무기 스킬 「刹那」. 공격력과 크리티컬 확률 상승' },
    { t: '채광', aka: '채광터', k: '인게임', icon: I('icons/item-hihi.webp'), d: '히히를 노리고 같은 레이드를 계속 자발하는 것' },
    { t: '천원', k: '인게임', icon: R('hexachromatic'), d: '고난이도 레이드 여섯 빛깔의 이치(天元)' },
    { t: '치규', k: '커뮤', icon: 'g:jp', d: '치즈규동 -> 치규. 보통 일본쪽 퐞창을 안좋은 뜻으로 부르는 말.' },
    { t: '치유', k: '무기', icon: G('ws-heal'), d: '무기 스킬 「治癒」. 회복량 상한 상승' },
    { t: '쿠비라창', k: '무기', icon: G('twelfth-vertex'), d: '수영복 쿠비라의 불 속성 창 「第十二猪行槍」', sk: [S('sk-train-1-3', '기련(대) — 어빌리티 데미지 상한 대폭 상승과 어빌리티 데미지 보충'), S('sk-atk-1-1', '공인(소) — 공격력 소폭 상승', 'Lv120')] },
    { t: '클샤렘하프', k: '무기', icon: G('bab-bell'), d: '크리스마스 헬렐 벤 샬렘의 흙 속성 하프 「バブ・ベル・ランデヴ」', sk: [S('sk-hero-3-3', '오의·체인 버스트 데미지와 상한 대폭 상승'), S('sk-job-weapon', '특수 오의 데미지 상한 10% 상승', 'Lv120')] },
    { t: '통상', up: '페스', k: '가챠', icon: I('gacha/ticket-10.webp'), d: '페스가 아닌 평소 가챠 기간. 통상캐 = 페스 한정이 아닌 상시 캐릭' },
    { t: '트헌', aka: '트레져 헌트', k: '인게임', icon: G('treasure-hunt'), d: '특정 아이템의 드랍율을 높이는 디버프. 현재 트헌이 걸리는 아이템중 가장 유의미한건 극성기.' },
    { t: '파무', aka: '파괴 무기 · 엄마무기', k: '무기', icon: G('doom'), d: '베르수시아(엄마) 레이드에서 얻는 파괴 무기. 세번째 스킬에 신기·신오·신파 중 하나를 붙임' },
    { t: '파상', aka: '파상컷 · 청상', k: '인게임', icon: I('icons/chest-blue.webp'), d: '공헌도를 일정 이상 넘기면 받는 파란 상자. 파상컷 = 그 공헌도 기준' },
    { t: '팡단검', k: '무기', icon: G('futsuno'), d: '빛 속성 루미너스 단검 후츠노미타마(布都御魂). 옵션은 Lv250 기준', sk: [S('sk-job-weapon', '메인(주인공): 1번 어빌리티를 쓰면 적 전체에 빛 속성 4회 데미지와 연속 공격 확률을 낮추는 디버프 Lv+2, 빛 아군 어빌리티 데미지 보충 3만·어빌리티 추격 10% (3턴)'), S('sk-job-weapon', '메인(주인공): 일반 공격 때마다 적 전체에 빛 속성 4회 데미지, 그 디버프 Lv+1, 약화 내성 10% 감소 (최대 30%)'), S('sk-god-5-3', '신위(대) — 공격력·최대 HP 대폭 상승', 'Lv150')] },
    { t: '팡속', aka: '팡전장 · 앰속', k: '인게임', icon: I('icons/elem-light.png'), d: '빛 속성. 팡전장 = 빛 속성이 유리한 고전장, 앰속 = 어둠(암) 속성' },
    { t: '페니팽이', aka: '페니팡이', k: '무기', icon: G('phoenix'), d: '리밋 캐릭터 페니의 불 속성 지팡이 「불사조의 등불(不死鳥の灯火)」', sk: [S('sk-tec-heal-limit-1-3', '크리티컬 확률과 회복 상한 대폭 상승'), S('sk-job-weapon', '메인(주인공): HP 50% 이상일 때 일반 공격 후 적 하나에 불 속성 6회 데미지, 매 턴 HP를 깎는 디버프 Lv+1 (최대 10)', 'Lv120'), S('sk-job-weapon', '메인(주인공): 턴 끝에 그 디버프가 Lv7 이상이면 불 아군 HP 10% 회복·오의 게이지 +10%', 'Lv150')] },
    { t: '페스', k: '가챠', icon: I('gacha/ticket-1.webp'), d: '쓰알 확률이 6%로 늘어나고 신규캐릭터+한정캐릭터가 나오는 가챠기간. 이 시스템 때문에 통상구간은 별 의미없고 99%는 이때 사용해야함.' },
    { t: '페첸', aka: 'fc · 페이탈 체인', k: '인게임', icon: I('icons/fc.webp'), d: '페이탈 체인. 오의를 쓰며 모은 게이지가 차면 쓰는 파티 연계 공격' },
    { t: '폭군', k: '무기', icon: G('ws-tyrant'), d: '무기 스킬 「暴君」. 공격력이 크게 오르는 대신 최대 HP 감소' },
    { t: '퐞', aka: '팢 · 구라부루 · 그블판', k: '커뮤', icon: G('gbf-logo'), d: '그랑블루 판타지. 구라부루(グラブル)라고도 함' },
    { t: '퐞친구', k: '커뮤', icon: 'g:pal', d: '퐞과 함께 즐기는 다른 게임이나 애니' },
    { t: '퐞키친', k: '커뮤', icon: 'g:cafe', d: '그랑블루 판타지 콜라보 카페' },
    { t: '퐞튜버', k: '커뮤', icon: 'g:yt', d: '그랑블루 유튜버 (위 유튜버 칸 참고)' },
    { t: '풀과학', k: '인게임', icon: G('treasure-hunt'), d: '트헌, 카구야 양면, 눈물 드랍업 등을 둘둘한 드랍율 풀세팅을 칭하는 말' },
    { t: '필살', k: '무기', icon: G('ws-deadly'), d: '무기 스킬 「必殺」. 오의 데미지와 오의 데미지 상한 상승' },
    { t: '한정서프', up: '서프', k: '가챠', icon: 'g:surprise', d: '주년에 파는건 작년 캐릭터까지, 10월에 파는건 재작년 캐릭터까지 고를 수 있는 한정캐릭터 선택권. 중요도 매우 높음.' },
    { t: '핫산', k: '커뮤', icon: 'g:tr', d: '번역·정리 같은 수고를 대신 해 주는 사람이나 그 글' },
    { t: '○○항', aka: '특수항 · 허사항 · 서폿항', k: '인게임', icon: G('status-atk-up'), d: '보통 버프의 항을 구분하는 방식. 같은 공업이어도 항이 같으면 적용이 안되고 그런다.' },
    { t: '허사', up: '종말', aka: '팡허사 · 종말허사', k: '무기', icon: G('chain-falsehood'), d: '벨리알 체인을 사용해 종말 무기의 세번째 스킬에 부여할 수 있는 스킬. 추격이 붙는 대신 오의 게이지 -100% 디메리트가 달림.' },
    { t: '호기', aka: '2호기 · 3호기', k: '무기', icon: 'g:unit', d: '같은 무기를 여러 자루 맞출 때의 순번. 2호기 = 두 번째 자루' },
    { t: '혼신', k: '무기', icon: G('ws-whole'), d: '무기 스킬 「渾身」. HP가 많을수록 공격력 상승' },
    { t: '휸숭이', aka: '휸후', k: '캐릭터', icon: G('fif'), d: '십천중 퓐프(フュンフ)' },
    { t: '히히', aka: '히히이로카네', k: '인게임', icon: I('icons/item-hihi.webp'), d: '히히이로카네. 최종 해방에 쓰는 재료. 특정 레이드의 보상으로 드물게 나옴.' },
    { t: '히히반지', k: '인게임', icon: G('perpetuity-ring'), d: '결혼반지' }
  ];

  // First consonant of a Hangul syllable (쌍자음 are filed under their own letter, e.g. 쯔요 under ㅉ).
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function initial(word) {
    word = word.replace(/^○+/, '');
    const c = word.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : word[0];
  }

  // Tags for the filter buttons on top, in button order (every term's k is one of these).
  const TAGS = ['커뮤', '가챠', '인게임', '무기', '소환석', '캐릭터'];

  root.GBF_GLOSSARY = { TERMS, TAGS, initial };
})(globalThis);
