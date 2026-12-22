// 저널 "겹치는 항" (1.50.0): which boosts share one bracket, limited to weapon skills, earrings and characters (user's scope).
// Source: gbf.wiki Damage Formula (+ Detailed), Supplemental Damage, Damage Cap, Weapon Skills, Extended Mastery Perks, read 2026-12-22.
// how: add = 더해짐, max = 높은 것 하나만, mul = 서로 곱해짐. rows: w 무기 스킬, e 귀걸이, c 캐릭터, x 그 밖.
(function (root) {
  const { h } = root.GBF_UI;
  const G = name => `img/glossary/${name}.webp`;
  const NONE = '해당 없음';
  const CARDS = [
    { id: 'elem', t: '속성 공격력', icon: 'img/icons/elem-fire.png', how: 'add', d: '속성 공격력끼리는 모두 더해요',
      w: '속성 공격력 상승 (합 40%까지), 진경 (합 75%까지)', e: '속성 공격력 15~22%', c: '속성 공격력 상승 버프·서포트 어빌리티, LB',
      x: '속성 상성 50%, 소환석의 속성 공격력 가호',
      tip: '속성 공격력 소환석을 쓰면 귀걸이와 버프의 몫이 작아져요' },
    { id: 'normal', t: '통상 공격력', icon: G('ws-atk'), how: 'add', d: '통상 무기 스킬과 보통 공격력 버프는 같은 항이에요',
      w: '통상 공인류(소환석 가호로 커짐), 바하무트 무기, 얼티마 무기', e: NONE, c: '보통 공격력 상승 버프. 전용 아이콘 버프도 여기에 더해지고, 전용 버프끼리 겹치는 효과는 높은 것만',
      tip: '공격력 버프는 통상 편성보다 마그나 편성에서 효과가 커요' },
    { id: 'kind', t: '무기 공격력 종류', icon: G('ws-magna'), how: 'mul', d: '통상 · 마그나 · 금기 · EX는 서로 곱해요',
      w: '같은 종류끼리는 더하기. EX는 소환석 가호를 받지 않고, 볼티지처럼 특수한 EX도 EX항 (특수 몫은 합 80%까지)', e: NONE, c: '보통 공격력 버프는 통상항에만 더해짐',
      tip: '한 종류만 쌓는 것보다 다른 종류를 섞으면 더 오를 때가 많아요' },
    { id: 'hp', t: '혼신 · 배수', icon: G('ws-whole'), how: 'mul', d: '무기 쪽과 캐릭터 쪽이 따로 곱해져요',
      w: '통상, 마그나, EX마다 항이 따로 (배수는 종류마다 합 800%까지)', e: '혼신, 배수. 캐릭터 쪽 항에 더해짐', c: '혼신 버프와 역경 버프, LB, 마스터리 반지, AX 스킬끼리 더하기',
      tip: '혼신·배수 귀걸이는 무기 혼신·배수와 겹치지 않아 따로 곱해져요' },
    { id: 'own', t: '캐릭터 고유 공격력', icon: G('perpetuity-ring'), how: 'mul', d: '아래 묶음끼리는 서로 곱해요',
      w: NONE, e: NONE, c: '히히반지 10%항 (일부 버프가 같이 더해짐) / 누적 공격력 상승 (같은 틀끼리 더하고 상한도 같이 씀) / 어새신류 / 고유 공격력 상승은 하나하나 따로' },
    { id: 'supp', t: '데미지 보충 (뎀보)', icon: G('ws-train'), how: 'max', d: '귀걸이 뎀보와 캐릭터 뎀보 버프는 높은 것 하나만',
      w: '겹치지 않고 따로 더해짐. 일반 합 10만, 어빌리티 합 20만, 오의 합 100만까지', e: '데미지 보충 1만~2만 4천. 뎀보 버프가 더 높으면 효과 없음', c: '뎀보 버프는 귀걸이와 높은 것만. 서포트 어빌리티 뎀보는 대부분 따로 더해짐',
      x: '소환석 가호, 적에게 거는 뎀보 디버프는 따로 더해짐',
      list: ['서포트 어빌리티도 귀걸이와 겹치는 캐릭터', '에셀(초월 5단계), 일자, 샤트라, 미린(수영복 · 풍 · 광), 코루루(암), 카시우스(이벤트), 루피, 카렌'] },
    { id: 'amp', t: '데미지 증폭 (뎀증)', icon: G('anklet-oblivion'), how: 'max', d: '상성 뎀증은 높은 것 하나만, 나머지 뎀증은 모두 더해요',
      w: '하나만: 천사 무기 23%, 얼티마 세 번째 스킬 25%, 파무 세 번째 스킬 30%. 더하기: 초월한 종말 무기, 금기 무기', e: NONE, c: '하나만: 서포트 어빌리티의 뎀증 (티아마트, 이즈미르 등). 더하기: 어빌리티, 오의, 평타처럼 종류를 정한 뎀증',
      tip: '파무 30%가 있으면 천사 무기와 얼티마의 상성 뎀증은 겹치지 않아요' },
    { id: 'cap', t: '데미지 상한 (뎀상)', icon: G('sk-god-6'), how: 'add', d: '출처가 다르면 더하고, 무기는 종류마다 상한이 있어요',
      w: '합이 일반 20%, 특수 20%, 세피라 20%, 평타 20%, 어빌리티 100%, 오의 100%, 체인 100%까지. 일반과 특수는 20%를 넘으면 상한 관통으로 바뀜', e: NONE, c: '버프와 서포트 어빌리티, 히히반지 5%, 마스터리 반지(어빌리티, 오의). 서포트 어빌리티끼리는 높은 것만 되는 것도 있음',
      list: ['아래는 같은 줄에서 높은 것 하나만', '평타: 얼티마 α · 종말 α · 파무 신파 · 아스트랄 무기', '어빌리티: 얼티마 β · 종말 β · 파무 신기 · 아스트랄 무기', '오의: 얼티마 γ · 종말 γ · 파무 신오'] },
    { id: 'crit', t: '크리티컬', icon: G('ws-tec'), how: 'add', d: '따로 확률을 굴려서 발동한 배율을 모두 더해요',
      w: '기교 등은 배율 50% 고정, 확률은 합 100%까지', e: '크리티컬 확률 18~35%', c: '크리티컬 버프, 서포트 어빌리티, LB, 마스터리 반지' }
  ];
  const HOW = { add: '더하기', max: '높은 것만', mul: '따로 곱하기' };
  const KIND = { w: ['무기', G('sk-job-weapon')], e: ['귀걸이', 'img/mat/earring.webp'], c: ['캐릭터', G('status-atk-up')], x: ['그 밖', null] };

  function render() {
    return h('div', { class: 'sk-wrap' },
      h('p', { class: 'sk-lead', text: '같은 항은 더해져서 효과가 묻히고, 다른 항은 곱해져서 그대로 살아나요' }),
      CARDS.map(c => h('article', { class: 'sk-card', id: `sk-${c.id}` },
        h('h3', { class: 'sk-head' }, h('img', { src: c.icon, alt: '' }), h('b', { text: c.t }), h('span', { class: 'sk-how', dataset: { how: c.how }, text: HOW[c.how] })),
        h('p', { class: 'sk-sum', text: c.d }),
        h('dl', { class: 'sk-rows' }, Object.entries(KIND).filter(([k]) => c[k]).flatMap(([k, [name, img]]) => [
          h('dt', { class: c[k] === NONE ? 'none' : null }, img ? h('img', { src: img, alt: '' }) : null, name),
          h('dd', { class: c[k] === NONE ? 'none' : null, text: c[k] })])),
        c.list ? h('div', { class: 'sk-list' }, h('b', { text: c.list[0] }), c.list.slice(1).map(x => h('div', { text: x }))) : null,
        c.tip ? h('p', { class: 'sk-tip', text: c.tip }) : null)));
  }
  root.GBF_STACK = { CARDS, render };
})(globalThis);
