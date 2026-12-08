// 저널 용어집 (2026-12-09 request): words that DC Inside 그랑사이퍼 갤러리 users actually write often, in 가나다 order.
// Picked by counting about 2,300 post titles (latest, 개념글, 공략·질문·편성 tabs) and the gallery's notice and
// beginner guides; only words whose meaning those posts make clear (or that the wiki confirms) are listed.
// Rude forms (보정석 → 보좆, 고전장 → 고좆 …) are left out on purpose.
// icon: a picture path, or 'g:<name>' for a small drawn symbol (words with no game icon). aka: other forms people write.
(function (root) {
  const I = n => `img/${n}`, G = n => `img/glossary/${n}.webp`, R = n => `img/raids/${n}.webp`;
  const TERMS = [
    { t: '갈다', aka: '갈갈', icon: I('item-quartz.webp'), d: '무기·소환석을 분해해서 재료로 바꾸는 것. "갈면 안 되는 무기"는 미리 확인' },
    { t: '검호', icon: G('kengo'), d: '주회·고난이도에 자주 쓰는 주인공 직업 Kengo(剣豪)' },
    { t: '고기', aka: '왕고기', icon: I('gw/g-meat.webp'), d: '고전장 헬 입장 아이템. 90~200헬은 고기, 250헬은 왕고기' },
    { t: '고전장', icon: R('hell-250'), d: '속성을 정해 기공단끼리 공헌도를 겨루는 대형 이벤트. 다음 고전장 속성 파티부터 맞추는 게 정석' },
    { t: '골문', aka: '골드 문', icon: I('item-gold.webp'), d: '교환소에서 쓰는 귀한 재화' },
    { t: '공단', aka: '기공단', icon: G('crew'), d: '기공단(길드). 고전장은 공단 단위로 참가' },
    { t: '근근', icon: G('ssr'), d: '가챠로 좋은 걸 뽑았다는 자랑글. 갤에선 근근 탭에 올림' },
    { t: '금상', icon: I('icons/chest-gold.webp'), d: '레이드 보상 금색 상자. 모래시계·히히가 나오는 상자' },
    { t: '금주', aka: '하렙', icon: R('belmervolk'), d: '벨메르볼크·자마르보치 등 금주 레이드 6종. 하렙 = 하드 난이도' },
    { t: '깡정', aka: '금강정', icon: G('sunstone'), d: '금강정. SSR 소환석 상한 해방, 아카룸 소환석 강화에 쓰는 귀한 재료' },
    { t: '극성기', icon: I('item-stellar.jpg'), d: '레이드에서 드롭되는 극성기 무기. 강화에는 파편이 필요 (계산기 탭 참고)' },
    { t: '난입', icon: 'g:in', d: '남이 연 레이드에 들어가는 것 (↔ 자발)' },
    { t: '노버', aka: '0버 · n버', icon: 'g:zero', d: '어빌리티 버튼을 하나도 안 누르고 잡는 편성. n버 = 버튼 n번' },
    { t: '단구야', aka: '쌍구야', icon: I('party/p-kaguya.webp'), d: '드롭률을 올리는 카구야 소환석을 하나만 / 메인·친구 소환석 둘 다 쓰는 것' },
    { t: '돌', aka: '4돌 · 5돌 · 1풀', icon: 'g:star', d: '상한 해방 단계(별 개수). 1풀 = 끝까지 해방한 무기 1개' },
    { t: '루제', aka: '루시제로', icon: R('lucizero'), d: '고난이도 레이드 다크 랩처 제로(루시제로)' },
    { t: '리로드', icon: G('reload'), d: '공격 뒤 페이지를 새로고침해 연출을 건너뛰는 것' },
    { t: '리세계', aka: '맨땅계', icon: 'g:acct', d: '리세마라로 좋은 게 나온 계정을 사서 시작하는 것. 맨땅계 = 처음부터 키운 계정' },
    { t: '마그나', aka: '마3', icon: R('tia3'), d: '마그나 무기로 짠 편성. 마3 = 마그나 III 레이드' },
    { t: '무브', aka: '무브표', icon: 'g:move', d: '턴마다 누를 버튼 순서. 무브표 = 그걸 정리한 표' },
    { t: '물방울', icon: G('drop'), d: '셰로 상점 물방울(Journey Drops). 켜 두면 드롭률 UP, 플래티넘이 가장 높은 단계' },
    { t: '미믹베리', icon: I('party/p-mimic.webp'), d: '드롭률을 올려 주는 마나투라 미니 미믹. 트헌 편성에 넣음' },
    { t: '반홍', icon: I('item-half.webp'), d: '하프 엘릭서. AP 회복 아이템' },
    { t: '베르', aka: '엄마', icon: R('versusia'), d: '고난이도 레이드 베르수시아. 갤에선 "엄마"라고도 부름' },
    { t: '보정석', icon: I('item-crystal.webp'), d: '크리스탈. 가챠 재화, 300개 = 1연' },
    { t: '빨상', icon: I('icons/chest-red.webp'), d: '레이드를 연 사람(호스트)만 받는 빨간 상자' },
    { t: '사료', icon: I('gacha/ticket-1.webp'), d: '운영이 무료로 뿌리는 보정석·티켓 같은 보상' },
    { t: '사상', aka: '사상강림', icon: I('gacha/beasts.webp'), d: '사상강림 이벤트. 히히 같은 육성 재료를 많이 줌' },
    { t: '샌박', aka: '리플리카드 샌드박스', icon: R('sandbox-world'), d: '육성 재료·경험치를 몰아서 얻는 곳. 빨리 열고 많이 돌수록 좋음' },
    { t: '서프', aka: '한정서프', icon: I('gacha/surprise.webp'), d: '통상 SSR 캐릭 하나를 고르는 유료 티켓. 한정서프 = 매년 3월, 지난 한정 캐릭 선택' },
    { t: '셰로', aka: '셰로카르테', icon: G('siero'), d: '상점 주인 셰로카르테. 셰로 훈련(초반 퀘스트), 물방울 등' },
    { t: '솔플', aka: '솔로', icon: 'g:solo', d: '레이드를 혼자 잡는 것. 칭호를 받으려고 많이 함' },
    { t: '솬석', aka: '프렌석', icon: I('party/p-godrabbit.webp'), d: '소환석. 프렌석 = 친구에게 빌려 쓰는 소환석' },
    { t: '아티', aka: '아티팩트', icon: I('item-artifact.webp'), d: '아티팩트. 붙은 옵션을 보고 골라 쓰는 장비' },
    { t: '얼바', icon: R('ubhl'), d: '얼티밋 바하무트 HL. 쯔요와 함께 대표 채광터' },
    { t: '예조', aka: '전조', icon: G('omen'), d: '보스가 특수기를 쓰기 전에 띄우는 예고. 조건을 채우면 해제 (패턴표 탭 참고)' },
    { t: '오리진', aka: '위리진 · 파리진 · 랜리진', icon: G('origin'), d: '오리진 직업. 위리진 = 위자드 오리진, 파리진 = 파이터 오리진, 랜리진 = 랜서 오리진' },
    { t: '오의', icon: G('ougi'), d: '오의 게이지가 차면 나가는 필살기. 오의팟 = 오의 위주 편성' },
    { t: '육룡', icon: R('wilnas'), d: '윌나스·와무즈 등 여섯 용 레이드' },
    { t: '자발', aka: '자발히히', icon: I('icons/chest-red.webp'), d: '레이드를 직접 여는 것(호스트). 자발히히 = 호스트 상자(빨상)에서 나오는 히히' },
    { t: '장판', icon: 'g:grid', d: '무기 편성(무기 칸 배치)' },
    { t: '쯔요', aka: '츠요', icon: R('pbhl'), d: '프로토 바하무트 HL(つよばは). 대표 히히 채광터' },
    { t: '채광', aka: '채광터', icon: I('icons/item-hihi.webp'), d: '히히 파밍. 히히가 잘 나오는 레이드(채광터)를 계속 자발함' },
    { t: '천원', icon: R('hexachromatic'), d: '고난이도 레이드 천원 · 여섯 빛깔의 이치' },
    { t: '천장', aka: '정가', icon: G('spark'), d: '300연을 채우면 원하는 캐릭·소환석 하나를 교환. 정가 = 천장으로 받는 것 (1.7정가 = 천장 1.7번 분량)' },
    { t: '천중', aka: '십천중', icon: G('eternals'), d: '십천중(十天衆) 캐릭터들' },
    { t: '초월', aka: '최종', icon: 'g:tstar', d: '최종 = 최종 상한 해방. 그 뒤 단계를 더 올리는 것이 초월' },
    { t: '트헌', aka: '트레저 헌트', icon: I('icons/chest-gold.webp'), d: '아이템 드롭률 UP 효과. 극성기를 노릴 때 맞춤 (계산기 탭 참고)' },
    { t: '파무', aka: '파괴 무기', icon: I('icons/v-destroy.webp'), d: '베르수시아 레이드의 파괴 무기' },
    { t: '파상', aka: '파상컷', icon: I('icons/chest-blue.webp'), d: '공헌도를 넘기면 받는 파란 상자. 파상컷 = 필요한 공헌도 (레이드 탐색기 참고)' },
    { t: '페스', aka: '그페 · 레페 · 리밋', icon: I('gacha/ticket-10.webp'), d: 'SSR 확률 2배(6%) 가챠. 중순 그랑데 페스(그페), 월말 레전드 페스(레페). 리밋 = 페스에서만 나오는 캐릭' },
    { t: '페첸', aka: '페이탈 체인', icon: I('icons/fc.webp'), d: '오의를 쓰며 모은 게이지로 쓰는 파티 연계 공격' },
    { t: '퐞', aka: '팢 · 구라부루 · 그블판', icon: 'img/notes/official-gbf.webp', d: '그랑블루 판타지를 부르는 말' },
    { t: '퐞튜버', icon: 'g:yt', d: '그랑블루 유튜버 (아래 유튜버 칸 참고)' },
    { t: '풀오토', icon: G('auto'), d: '자동 전투(FULL AUTO). 풀오토 편성 = 켜 두면 알아서 잡는 편성' },
    { t: '헬', aka: '90헬 ~ 250헬', icon: R('hell-90'), d: '고전장 본선 보스 단계. 숫자가 레벨 (고전장 탭 참고)' },
    { t: '현자', aka: '십현자', icon: G('evokers'), d: '아카룸의 십현자 캐릭터들' },
    { t: '히히', aka: '히히이로카네', icon: I('icons/item-hihi.webp'), d: '히히이로카네. 최종 해방 등에 쓰는 최고급 재료' }
  ];

  // First consonant of a Hangul syllable (쌍자음 are filed under their own letter, e.g. 쯔요 under ㅉ).
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function initial(word) {
    const c = word.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : word[0];
  }

  root.GBF_GLOSSARY = { TERMS, initial };
})(globalThis);
