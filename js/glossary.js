// 저널 용어집 (1.27.0, reworked in 1.28.0): slang that DC Inside 그랑사이퍼 갤러리 users made up and write often, in 가나다 order.
// Picked by counting about 5,600 post titles (latest, 개념글, 공략·질문·편성 tabs; 5,100 from 2026) plus the gallery
// dictionaries (cagliostro 용어사전, granblue 갤방언, 2024), keeping words still in use in late 2026.
// Left out on purpose (user's rule, 2026-12-09): official names, their plain translations or readings, and plain shortenings
// (검호, 고기, 고전장, 극성기, 무브, 물방울, 미믹베리, 솔플, 오의, 천원, 풀오토 …), general internet slang, and rude forms.
// Meanings come from the posts themselves or the wiki; a word whose meaning could not be confirmed is not listed.
// icon: a picture path, or 'g:<name>' for a small drawn symbol (words with no game icon). aka: other forms people write.
(function (root) {
  const I = n => `img/${n}`, G = n => `img/glossary/${n}.webp`, R = n => `img/raids/${n}.webp`;
  const TERMS = [
    { t: '그라부룻', icon: 'g:comic', d: '공식 4컷 만화 「ぐらぶるっ!」. 갤에 "그라부룻 제○○화" 번역글이 꾸준히 올라옴' },
    { t: '그라페스', aka: '퐞페스', icon: 'g:fes', d: '해마다 열리는 그랑블루 판타지 오프라인 축제(グラブルフェス). 생방송 발표가 몰려 있어서 그날은 갤이 들썩임' },
    { t: '근근', icon: G('ssr'), d: '가챠에서 좋은 걸 뽑았다는 자랑. 갤에선 근근 탭에 결과 화면을 올림' },
    { t: '기간제', aka: '기간제 티켓', icon: I('gacha/ticket-1.webp'), d: '쓸 수 있는 기한이 정해진 가챠 티켓(단챠권·10연권). 점검·기념 보상으로 자주 받음' },
    { t: '깡정', aka: '금강정', icon: G('sunstone'), d: '금강정. SSR 소환석 최종 해방과 십현자 4번째 어빌리티에 쓰는 아주 귀한 재료' },
    { t: '난입', icon: 'g:in', d: '남이 연 레이드에 들어가는 것 (↔ 자발). "천원 난입팟" = 난입용 편성' },
    { t: '노노', aka: '○○x', icon: 'g:no', d: '"~없이". 노노조시 = 조시모스 없이, 노노파무 = 파괴 무기 없이. "조시x"처럼 x를 붙여도 같은 뜻. 편성 제목에 빠진 핵심 무기·캐릭을 적을 때 씀' },
    { t: '노루', icon: 'g:zzz', d: '고전장처럼 기공단이 같이 하는 콘텐츠에서 거의 참여하지 않고 보상만 받는 사람. 꽤 센 핀잔' },
    { t: '노버', aka: '0버 · 1버 · 1콜', icon: 'g:zero', d: '어빌리티 버튼을 하나도 안 누르는 편성. n버 = 버튼 n번, 1콜 = 소환 1번. "95헬 1콜 1버" = 소환 한 번, 버튼 한 번으로 잡는 편성' },
    { t: '단구야', aka: '쌍구야', icon: I('party/p-kaguya.webp'), d: '드롭률을 올려 주는 카구야 소환석을 메인에만 쓰는 것. 쌍구야 = 메인·친구 둘 다 카구야. 고전장 90·95헬처럼 많이 도는 곳에서 씀' },
    { t: '돌', aka: '4돌 · 5돌 · 1풀', icon: 'g:star', d: '상한 해방 단계(별 개수). 5돌 = 별 다섯 개, 1풀 = 끝까지 해방한 무기 한 자루' },
    { t: '똥', aka: '엄마똥 · 시에테똥 · 천원똥', icon: 'g:mat', d: '그 레이드에서만 나오는 전용 재료. "○○똥"으로 부름 (엄마똥 = 베르수시아 재료)' },
    { t: '루미', aka: '루미너스', icon: I('item-gold.webp'), d: '루미너스 무기. 골드 문 150개로 바꾸는 강력한 무기 시리즈로 키갈·조시·무르시 등이 있음. 루미선택권·루미서프 같은 상품 이야기도 자주 나옴' },
    { t: '루제', aka: '루시제로', icon: R('lucizero'), d: '고난이도 레이드 다크 랩처 제로. 혼자 깨서 칭호를 받으려는 "루제솔플" 글이 많음' },
    { t: '리로드', aka: '노리로드', icon: G('reload'), d: '공격 직후 페이지를 새로고침해 연출을 건너뛰는 요령. "리로드 1분 34초 / 노리로드 3분 44초"처럼 시간을 따로 적음' },
    { t: '리세계', aka: '맨땅계', icon: 'g:acct', d: '리세마라로 좋은 게 나온 계정(을 사서 시작하는 것). 맨땅계 = 처음부터 직접 키운 계정' },
    { t: '링크스', aka: '링크스 티켓', icon: G('links'), d: '일본 통신사 링크스메이트 혜택으로 받는 캐릭·소환석 선택 티켓(Links Pick Ticket)' },
    { t: '마찐', aka: '없찐', icon: R('tia3'), d: '마그나 찐따. 신석(장군)·한정 무기 없이 통상 마그나 무기로 짠 편성을 스스로 낮춰 부르는 말. 없찐 = 핵심 무기·캐릭이 거의 없는 편성' },
    { t: '머장', aka: '대장 · 시에테', icon: R('siete'), d: '십천중 시에테, 또는 그가 보스로 나오는 레이드. "머장 + 레이드 ID" 글이 자주 올라오고, 시에테똥 파밍 이야기가 많음' },
    { t: '민초', aka: '슈얼바', icon: R('subaha'), d: '고난이도 레이드 슈퍼 얼티밋 바하무트. "민초 풀오토" 편성 글이 많음' },
    { t: '바보', aka: '바보상 · 바브', icon: R('bubs'), d: '고난이도 레이드 베르제바브를 장난스럽게 부르는 말' },
    { t: '반홍', aka: '완홍', icon: I('item-half.webp'), d: '하프 엘릭서(AP 절반 회복). 완홍 = 엘릭서(AP 전부 회복)' },
    { t: '복지', icon: 'g:code', d: '누구나 들어와서 보상만 받아 갈 수 있게 고난이도 레이드를 열고 ID를 갤에 올려 주는 것. "엄마 복지"처럼 씀' },
    { t: '빨상', aka: '자발빨상', icon: I('icons/chest-red.webp'), d: '레이드를 연 사람(호스트)만 받는 빨간 상자. 같은 식으로 파상(파란 상자), 금상(금색 상자)' },
    { t: '사료', icon: I('item-crystal.webp'), d: '운영이 점검·기념 보상으로 뿌리는 보정석·티켓. 보상이 얼마나 될지 따질 때 씀' },
    { t: '사이게', icon: 'g:cy', d: '사이게임즈(Cygames). 그랑블루 판타지 개발·운영사' },
    { t: '서프', aka: '한정서프 · 주년서프', icon: I('gacha/surprise.webp'), d: '서프라이즈 티켓. 약 3만 원짜리 유료 상품으로, 캐릭·소환석 하나를 골라 받고 10연도 줌. 한정서프 = 지난 한정 캐릭까지 고를 수 있는 것' },
    { t: '신장', aka: '십이신장', icon: G('anila'), d: '해마다 연말연시에 그해 띠 캐릭터가 한 명씩 나오는 한정 캐릭터 시리즈 (아닐라, 안디라, 마히라 …)' },
    { t: '신피디', icon: 'g:pd', d: '지금 프로듀서를 갤에서 부르는 말. 보상·판매 이야기에 "신피디가 ○○ 해 줘라"처럼 자주 나옴' },
    { t: '양면', aka: '단면', icon: 'g:dual', d: '메인 소환석과 친구 소환석을 같은 것으로 맞추는 것. 단면 = 한쪽만 그 소환석. "양면하데스" = 둘 다 하데스' },
    { t: '엄마', aka: '마망 · 엄마석 · 베르', icon: R('versusia'), d: '고난이도 레이드 베르수시아 혹은 베르수시아 소환석. 엄마석 = 베르수시아 소환석, 엄마똥 = 레이드 재료, 엄솔 = 엄마 솔플' },
    { t: '얼바', icon: R('ubhl'), d: '얼티밋 바하무트 HL. 쯔요와 함께 히히를 캐는 대표 채광터' },
    { t: '엘멘화', aka: '갈갈', icon: I('item-quartz.webp'), d: '무기·소환석을 엘리먼트(강화 재료)로 바꾸는 것. 갈갈 = 갈아 버린다는 뜻으로 같은 말. 나중에 해방 재료로 쓰일 무기는 미리 확인' },
    { t: '위리진', aka: '파리진 · 랜리진', icon: G('origin'), d: '위자드 오리진. ○리진 = 오리진 계열 주인공 직업: 파리진(파이터), 랜리진(랜서). "화위리진"처럼 속성을 앞에 붙이기도 함' },
    { t: '자발', aka: '자발히히', icon: 'g:host', d: '레이드를 직접 여는 것(호스트) (↔ 난입). 자발히히 = 호스트만 받는 빨상에서 나오는 히히' },
    { t: '장군', aka: '장군석', icon: G('zeus'), d: '제우스·하데스 같은 신석(옵티머스) 소환석과 그 무기로 짠 편성. 장군석 = 그 소환석, 장군무기 = 그 무기. 마그나와 대비되는 말' },
    { t: '장판', icon: 'g:grid', d: '무기 편성(무기 칸 배치). "장판 올려 주세요" = 무기 구성을 보여 달라는 뜻' },
    { t: '정가', aka: '천장', icon: G('spark'), d: '300연(천장)을 채워 원하는 캐릭·소환석을 받는 것. "1정가에 다 먹었다" = 천장 한 번 분량으로 원하는 걸 다 뽑았다는 뜻' },
    { t: '조시', aka: '조시모스', icon: G('zosimos'), d: '어둠 속성 루미너스 지팡이 조시모스. 2026년 가을 초월 뒤 편성의 중심이 돼서 "조시o / 조시x"를 제목에 적는 일이 많음' },
    { t: '지쿤', aka: '리밋지쿤', icon: R('siegfried'), d: '지크프리트. 리밋지쿤 = 페스 한정 버전 지크프리트' },
    { t: '쯔요', aka: '츠요', icon: R('pbhl'), d: '프로토 바하무트 HL(つよばは). 대표 히히 채광터' },
    { t: '채광', aka: '채광터', icon: I('icons/item-hihi.webp'), d: '히히를 캐듯이 같은 레이드를 계속 자발하는 것. 쯔요·얼바 같은 곳이 채광터' },
    { t: '치규', icon: 'g:h24', d: '하루 종일 채광할 만큼 하는 고인물 유저. 감탄 반, 질림 반으로 부름' },
    { t: '키갈', aka: '에레슈키갈', icon: G('ereshkigal'), d: '어둠 속성 루미너스 도끼 에레슈키갈. "쌍구야 0버 키갈"처럼 고전장 편성에 자주 나옴' },
    { t: '파무', aka: '파괴 무기', icon: I('icons/v-destroy.webp'), d: '베르수시아(엄마) 레이드에서 얻는 파괴 무기. "노파무 · 노노파무" = 파괴 무기 없이 짠 편성' },
    { t: '파상', aka: '파상컷 · 청상', icon: I('icons/chest-blue.webp'), d: '공헌도를 일정 이상 넘기면 받는 파란 상자. 파상컷 = 그 공헌도 기준 (레이드 탐색기 참고)' },
    { t: '팡속', aka: '팡전장 · 앰속', icon: I('icons/elem-light.png'), d: '빛 속성. 팡전장 = 빛 속성이 유리한 고전장. 앰속 = 어둠(암) 속성' },
    { t: '페스', aka: '그페 · 레페 · 리밋', icon: I('gacha/ticket-10.webp'), d: 'SSR 확률 2배 가챠. 그페 = 그랑데 페스, 레페 = 레전드 페스. 리밋 = 페스에서만 나오는 한정 캐릭(리밋 무기 = 그 캐릭 무기)' },
    { t: '페첸', aka: 'fc · 페이탈 체인', icon: I('icons/fc.webp'), d: '페이탈 체인. 오의를 쓰며 모은 게이지가 차면 쓰는 파티 연계 공격' },
    { t: '퐞', aka: '팢 · 구라부루 · 그블판', icon: 'img/notes/official-gbf.webp', d: '그랑블루 판타지를 부르는 말. 구라부루(グラブル)라고도 함' },
    { t: '퐞키친', icon: 'g:cafe', d: '그랑블루 판타지 콜라보 카페. 예약 경쟁이 세서 "예약 성공" 후기가 올라옴' },
    { t: '퐞튜버', icon: 'g:yt', d: '그랑블루 유튜버. 일본 퐞튜버의 편성 영상을 많이 참고함 (위 유튜버 칸 참고)' },
    { t: '할○○', aka: '수○○ · 클○○ · 유○○ · 발○○', icon: 'g:season', d: '시즌 버전 캐릭터 이름 앞에 붙는 말. 할 = 할로윈, 수 = 수영복, 클 = 크리스마스, 유 = 유카타, 발 = 발렌타인' },
    { t: '할배', aka: '다마할배', icon: G('estarriola'), d: '십현자 에스타리오라' },
    { t: '히히', aka: '히히이로카네', icon: I('icons/item-hihi.webp'), d: '히히이로카네. 최종 해방에 쓰는 최고급 재료. 금상·빨상에서 드물게 나와서 채광의 목표' }
  ];

  // First consonant of a Hangul syllable (쌍자음 are filed under their own letter, e.g. 쯔요 under ㅉ).
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function initial(word) {
    const c = word.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : word[0];
  }

  root.GBF_GLOSSARY = { TERMS, initial };
})(globalThis);
