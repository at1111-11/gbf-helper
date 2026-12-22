// 육성 재료 (저널): what each step of a long-term upgrade costs. Amounts: gbf.wiki, checked 2026-12-22.
// Items that change with the element or weapon type are one entry ("속성 엘리먼트", "무기종 엘리먼트").
// Names: the Japanese item names (kamigame item lists) read in Korean the way the gallery writes them (히히, 해정, 벽려, 은편, 흑기린);
// ENGLISH marks the ones whose Japanese name was not found, so they keep the wiki's name.
// cost: [item key, amount] pairs; note: something the numbers alone do not say.
(function (root) {
  const LIGHTDARK = '광·암은 재료 두 가지가 반씩 필요';
  const TARGETS = [
    { id: 'eternal', name: '십천중', steps: [
      { id: 'join', name: '영입', sub: '무기 제작 포함', cost: [['gold', 1], ['satin', 300], ['zephyr', 300], ['flame', 100], ['jug', 100], ['rough', 100], ['amberS', 100], ['falcon', 100], ['vermilion', 100], ['hollowsoul', 100], ['lacrimosa', 100], ['clover', 80], ['bamber', 80], ['cloth', 100], ['uniqAll', 20], ['uniq', 60], ['tanimaAll', 3], ['tanima', 9], ['animaE', 100], ['orbL', 950], ['orbH', 100], ['tome', 250], ['scroll', 150], ['whorl', 950], ['scale', 80], ['shiorb', 50], ['skyscroll', 50], ['radwhorl', 50], ['whitescale', 50], ['flawed', 250], ['rprism', 450], ['champ', 50], ['supreme', 30], ['skycrystal', 70], ['crystal', 2100], ['rweapon', 4], ['rusted', 4], ['rupie', 200000]] },
      { id: 'five', name: '5돌', sub: '금의대 제작 포함', cost: [['gold', 1], ['stone', 300], ['quartzAll', 300], ['centrumS', 10], ['dama', 10], ['legend', 5], ['distinction', 30], ['rusted', 24], ['orbAll', 250], ['whorlAll', 250], ['flawed', 1500], ['rfrag', 100], ['centrum', 30], ['urn', 10], ['spirits', 2], ['grimoire', 30], ['rprism', 100], ['rupie', 100000]], note: '4돌한 은의대 1자루 필요. 광·암은 그리모어 두 가지가 반씩 필요' },
      { id: 't1', name: '초월 1단계', sub: 'Lv110', cost: [['gold', 1], ['shard', 200], ['relic', 30], ['rubble', 50], ['halo', 80], ['dama', 20], ['rupie', 100000]], note: '각성 Lv7, 4어빌 습득 필요. ' + LIGHTDARK },
      { id: 't2', name: '초월 2단계', sub: 'Lv120', cost: [['omega2', 50], ['urn', 300], ['rfrag', 50], ['phorn', 100], ['legend', 100], ['skyspirit', 1], ['rupie', 5000000]], note: '십천중 10명 영입 필요' },
      { id: 't3', name: '초월 3단계', sub: 'Lv130', cost: [['lapis', 1]], note: '같은 속성 육룡 토벌·레이드 자발 클리어 필요' },
      { id: 't4', name: '초월 4단계', sub: 'Lv140', cost: [['hq', 30], ['luster', 30], ['stone', 2000], ['quartz', 2000], ['jewel', 300], ['gscale', 50], ['rupie', 5000000]], note: '십천중 10명 5돌 필요. 화·풍·광은 황룡, 수·토·암은 흑기린' },
      { id: 't5', name: '초월 5단계', sub: 'Lv150', cost: [['tears', 30], ['wing', 30], ['dhorn', 30], ['lapis', 1]] },
      { id: 'r1', name: '영역 1', sub: '', cost: [['genesis', 100], ['omega2', 50], ['ennead', 40], ['sstone', 50], ['champ', 50]], note: '초월 1단계와 그 칭호 필요' },
      { id: 'r2', name: '영역 2', sub: '', cost: [['immortal', 70], ['omega3', 25], ['urn', 150], ['halo', 15], ['gscale', 30], ['supreme', 25]] },
      { id: 'r3', name: '영역 3', sub: '', cost: [['rubble', 30], ['jewel', 100], ['shard', 60], ['luster', 20], ['legend', 10]] },
      { id: 'r4', name: '영역 4', sub: '', cost: [['rfrag', 20], ['stone', 500], ['quartz', 500], ['dama', 10]] },
      { id: 'r5', name: '영역 5 · 어빌리티', sub: '', cost: [['adamant', 1]] }
    ] },
    { id: 'evoker', name: '십현자', steps: [
      { id: 's0', name: '소환석 교환', sub: '', cost: [['sephira', 2], ['fprism', 100], ['astra', 3], ['idean', 2], ['verum', 6], ['omega1', 30], ['haze', 1]] },
      { id: 's1', name: '소환석 1돌', sub: '', cost: [['sephira', 5], ['rprism', 100], ['astra', 5], ['idean', 3], ['verum', 16], ['quartz', 100], ['haze', 3]] },
      { id: 's2', name: '소환석 2돌', sub: '', cost: [['sephira', 10], ['astra', 10], ['idean', 5], ['verum', 30], ['anima1', 30], ['haze', 7]] },
      { id: 's3', name: '소환석 3돌', sub: '', cost: [['sephira', 15], ['legend', 3], ['astra', 15], ['idean', 7], ['verum', 50], ['anima2', 30], ['haze', 16]] },
      { id: 's4', name: '소환석 SSR', sub: '', cost: [['sephira', 30], ['centrumS', 5], ['sunlight', 1], ['astra', 30], ['idean', 15], ['verum', 80], ['primarch', 20], ['haze', 24]] },
      { id: 's5', name: '소환석 4돌', sub: '', cost: [['sephira', 45], ['astra', 45], ['idean', 25], ['verum', 120], ['haze', 32], ['omega2', 10], ['afrag', 10]] },
      { id: 's6', name: '소환석 5돌', sub: '', cost: [['showdown', 100], ['sstone', 50], ['verum', 250], ['genesis', 80], ['phorn', 10], ['afrag', 20], ['nalhe', 50]], note: '십현자 영입에 필요' },
      { id: 'join', name: '영입', sub: '', cost: [['idean', 20], ['astra', 200], ['sephira', 30], ['evolite', 1]] },
      { id: 'four', name: '4돌', sub: '', cost: [['verum', 20], ['astra', 6], ['idean', 2]] },
      { id: 'five', name: '5돌', sub: '', cost: [['evolite', 1], ['gospel', 50], ['luster', 50], ['sephira', 200], ['rupie', 100000]] },
      { id: 'world', name: '4어빌', sub: 'Lv100', cost: [['sunlight', 1], ['widean', 100], ['nwq', 30], ['dama', 10]] },
      { id: 't1', name: '초월 1단계', sub: 'Lv110', cost: [['belief', 40], ['wheel', 8], ['agate', 1], ['nwq', 20], ['fellcore', 60], ['idean', 120], ['astra', 240], ['rupie', 100000]], note: '4어빌 습득, 각성 Lv10, 그 현자 파티로 솔로모나스 탐색 2회 필요' },
      { id: 't2', name: '초월 2단계', sub: 'Lv120', cost: [['belief', 60], ['wheel', 10], ['omega3', 30], ['odious', 40], ['revans', 60], ['secrets', 15], ['rupie', 5000000]], note: '1단계 뒤 그 현자 파티로 솔로모나스 탐색 1회 필요' },
      { id: 'd1', name: '영역 1', sub: '', cost: [['genesis', 30], ['verum', 120], ['sephira', 5], ['haze', 20]] },
      { id: 'd2', name: '영역 2', sub: '무기 1돌 필요', cost: [['urn', 30], ['verum', 240], ['astra', 30], ['haze', 30], ['sephira', 10]] },
      { id: 'd3', name: '영역 3', sub: '무기 2돌 필요', cost: [['omega2', 10], ['veritas', 30], ['astra', 40], ['idean', 40], ['afrag', 10], ['sephira', 15]] },
      { id: 'd4', name: '영역 4 · 서포트', sub: '무기 3돌 필요', cost: [['rubble', 30], ['luster', 20], ['veritas', 50], ['astra', 40], ['idean', 70], ['afrag', 20], ['sephira', 20]] }
    ], note: '광·암은 소환석·영역 재료 두 가지가 반씩 필요' },
    { id: 'world', name: '아카룸 무기', steps: [
      { id: 'get', name: '교환', sub: '', cost: [['nwq', 5], ['luster', 5], ['veritas', 20]] },
      { id: 'u1', name: '1돌', sub: '', cost: [['nwq', 5], ['luster', 15], ['veritas', 70], ['malice', 30], ['verum', 100], ['astra', 30]] },
      { id: 'u2', name: '2돌', sub: '', cost: [['nwq', 10], ['luster', 30], ['veritas', 100], ['azurite', 20], ['verum', 150], ['astra', 50], ['idean', 30]] },
      { id: 'u3', name: '3돌', sub: '', cost: [['nwq', 20], ['luster', 50], ['veritas', 130], ['jewel', 20], ['verum', 200], ['astra', 100], ['idean', 70]] },
      { id: 'u4', name: '4돌', sub: '', cost: [['nwq', 20], ['luster', 60], ['veritas', 150], ['jewel', 30], ['verum', 250], ['astra', 120], ['idean', 100]] },
      { id: 'u5', name: '5돌', sub: '', cost: [['nwq', 30], ['luster', 70], ['veritas', 170], ['rubble', 30], ['afrag', 30], ['astra', 140], ['idean', 130], ['sand', 3]] }
    ], note: LIGHTDARK },
    { id: 'opus', name: '종말 무기', steps: [
      { id: 'get', name: '교환', sub: '', cost: [['quartz', 500], ['stone', 255], ['shadow', 5]] },
      { id: 'u4', name: '4돌', sub: '', cost: [['shadow', 5], ['centrumS', 5], ['legend', 10], ['supreme', 100], ['urn', 30], ['omega2', 10], ['rupie', 10000]] },
      { id: 'u5', name: '5돌', sub: 'Lv200', cost: [['tidings', 1], ['tears', 5], ['gold', 1], ['phorn', 50], ['hkey', 50], ['uunit', 50], ['astaroth', 30], ['rupie', 50000]] },
      { id: 't1', name: '초월 1단계', sub: 'Lv210', cost: [['tears', 60], ['wing', 60], ['dhorn', 60], ['dama', 20], ['legend', 80], ['rupie', 100000]] },
      { id: 't2', name: '초월 2단계', sub: 'Lv220', cost: [['nwq', 20], ['omega2', 80], ['jewel', 240], ['stone', 1200], ['quartz', 1200], ['rupie', 100000]] },
      { id: 't3', name: '초월 3단계', sub: 'Lv230', cost: [['feather', 10], ['revans', 60], ['luster', 20], ['rupie', 100000]] },
      { id: 't4', name: '초월 4단계', sub: 'Lv240', cost: [['feather', 15], ['blessing', 1], ['lapis', 1], ['stone', 1200], ['quartz', 1200], ['halo', 120], ['rupie', 100000]] },
      { id: 't5', name: '초월 5단계', sub: 'Lv250', cost: [['feather', 15], ['sand', 1], ['gold', 1], ['umemory', 15], ['prov', 15], ['rupie', 100000]] }
    ], note: LIGHTDARK },
    { id: 'destroyer', name: '파괴 무기', steps: [
      { id: 'get', name: '교환', sub: '', cost: [['versusia', 10], ['umemory', 30], ['uunit', 30], ['sand', 2]] },
      { id: 'u4', name: '4돌', sub: '', cost: [['cyclic', 10], ['versusia', 20], ['prov', 15], ['feather', 15], ['revans', 180], ['quartz', 2000], ['stone', 2000], ['sand', 3], ['rupie', 10000]] },
      { id: 'u5', name: '5돌', sub: '', cost: [['twiring', 1], ['cyclic', 20], ['versusia', 30], ['nwq', 20], ['prov', 25], ['feather', 25], ['sand', 5], ['gold', 1], ['rupie', 50000]] }
    ] },
    { id: 'revans', name: '레반스 무기', steps: [
      { id: 'u4', name: '4돌', sub: '', cost: [['stone', 200], ['luster', 10], ['quartz', 200], ['revans', 50], ['rupie', 10000]] },
      { id: 'mk2', name: 'Mk II', sub: '', cost: [['stone', 500], ['quartz', 500], ['rubble', 50], ['revans', 200], ['revansO', 80]] }
    ] },
    { id: 'draconic', name: '드라고닉', steps: [
      { id: 'get', name: '교환', sub: '', cost: [['quartz', 666], ['stone', 500], ['gscale', 30]] },
      { id: 'u4', name: '4돌', sub: '', cost: [['gscale', 30], ['centrumS', 5], ['champ', 100], ['supreme', 50], ['centrum', 30]] },
      { id: 'u5', name: '5돌', sub: 'Lv200', cost: [['stone', 200], ['rubble', 15], ['dama', 5], ['scale', 350], ['malice', 10], ['legend', 10]] },
      { id: 'prov', name: '드라고닉 오리진', sub: 'Lv200 · 스킬 Lv20 필요', cost: [['stone', 1000], ['quartz', 1000], ['dama', 15], ['legend', 10], ['rubble', 100], ['prov', 20], ['sand', 1]] }
    ] }
  ];
  // How the steps are laid out: one row per group, [row name, [[step id, button text], …]]
  const seq = (p, n) => Array.from({ length: n }, (_, i) => [p + (i + 1), String(i + 1)]);
  const GROUPS = {
    eternal: [['영입·돌파', [['join', '영입'], ['five', '5돌']]], ['초월', seq('t', 5)], ['영역', seq('r', 5)]],
    evoker: [['소환석', [['s0', '교환'], ['s1', '1돌'], ['s2', '2돌'], ['s3', '3돌'], ['s4', 'SSR'], ['s5', '4돌'], ['s6', '5돌']]], ['영입·돌파', [['join', '영입'], ['four', '4돌'], ['five', '5돌'], ['world', '4어빌']]], ['초월', seq('t', 2)], ['영역', seq('d', 4)]],
    world: [['교환·돌파', [['get', '교환'], ['u1', '1돌'], ['u2', '2돌'], ['u3', '3돌'], ['u4', '4돌'], ['u5', '5돌']]]],
    opus: [['교환·돌파', [['get', '교환'], ['u4', '4돌'], ['u5', '5돌']]], ['초월', seq('t', 5)]],
    destroyer: [['교환·돌파', [['get', '교환'], ['u4', '4돌'], ['u5', '5돌']]]],
    revans: [['강화', [['u4', '4돌'], ['mk2', 'Mk II']]]],
    draconic: [['교환·돌파', [['get', '교환'], ['u4', '4돌'], ['u5', '5돌'], ['prov', '오리진']]]]
  };
  for (const target of TARGETS) target.groups = GROUPS[target.id].map(([name, list]) => ({ name, steps: list.map(([id, label]) => ({ id, label })) }));

  // key: [name, icon key (its own unless given)]
  const NAMES = {
    gold: '히히이로카네', dama: '다마스커스 해정', sunlight: '금강정', sand: '모래시계', crystal: '보정석', rupie: '루피',
    quartz: '속성 엘리먼트', quartzAll: ['6속성 엘리먼트 각각', 'quartz'], stone: '무기종 엘리먼트', nwq: '신세계 쿼츠', shadow: '다크니스 머티리얼',
    champ: '영광의 증', supreme: '패자의 증', legend: '구경의 증', lapis: '벽려의 증', distinction: '잡의 증',
    centrumS: '은천의 휘광', centrum: '속성 별의 휘광', urn: '속성 프시케', omega2: '마그나2 아니마', omega3: '마그나3 아니마', hq: '황룡·흑기린 아니마', astaroth: '아스타로트 아니마',
    tidings: '복음의 은총', blessing: '천궁의 은총', twiring: '파괴와 재생의 쌍환', tears: '종말의 암정', wing: '칠흑의 극시', dhorn: '교지의 마각', phorn: '바하무트의 자전각',
    hkey: '공허한 열쇠', uunit: '오메가 유닛', umemory: '알테마 메모리', prov: '극리의 결정', feather: '종말의 검은 깃', versusia: '베르수시아의 뿔', cyclic: '윤회의 뇌염',
    revans: '레반스 재료', revansO: '다른 속성 레반스 재료 2종 각각', luster: '속성 브라이트', halo: '속성 광륜', jewel: '육룡의 용주', rubble: '육룡 재료', gscale: '진룡의 금비늘', scale: '속성 용비늘', malice: '마리스 프래그먼트',
    idean: '이데아', astra: '아스트라', sephira: '세피라 스톤', evolite: '세피라 옥수', verum: '베룸 문서', veritas: '웨리타스', gospel: '가스펠', azurite: '창취의 결정', afrag: '속성 프래그먼트', genesis: '제네시스 프래그먼트', haze: '헤이즈', widean: '세계의 이데아',
    shard: '은편', rfrag: '천성의 조각', relic: '의대 무기', skyspirit: '창천의 혼', spirits: '속성의 혼', grimoire: '속성 그리모어', rprism: '홍성정', flawed: '성정 조각', rusted: '녹슨 무기', rweapon: ['지정 R 무기', 'rusted'],
    orbL: '하위 보주', orbAll: ['6속성 하위 보주 각각', 'orbL'], orbH: '상위 보주', whorl: '속성 진(ジーン)', whorlAll: ['6속성 진 각각', 'whorl'], tome: '속성 서(書)', scroll: '속성 권(巻)',
    satin: '부드러운 깃', zephyr: '풍백의 깃', flame: '거친 불꽃', jug: '맑은 물', rough: '단단한 흙', amberS: '소용돌이 호박', falcon: '매의 깃', vermilion: '홍황석', hollowsoul: '공허한 넋', lacrimosa: '라크리모사', clover: '예견의 쌍잎', bamber: '블러드 앰버', cloth: '고대천',
    uniq: '마그나 재료', uniqAll: ['6속성 마그나 재료 각각', 'uniq'], tanima: '참된 아니마', tanimaAll: ['6속성 참된 아니마 각각', 'tanima'], animaE: '성정수 아니마',
    shiorb: '황광의 보주', skyscroll: '천광의 권', radwhorl: '홀리 진', whitescale: '백룡린', skycrystal: '벽공의 결정',
    belief: '빌리프', wheel: '속성 휠', agate: '알로트로픽 애거트', fellcore: '속성 펠코어', odious: '금기 레이드 재료', secrets: '비전서',
    ennead: '에니아드 아니마', sstone: '석편', immortal: '이모탈 프래그먼트', adamant: '테라 아다만트',
    fprism: '성정괴', omega1: '마그나 아니마', anima1: '구석 소환석 아니마', anima2: '신석 소환석 아니마', primarch: '사대천사 아니마', showdown: '토멸전 재료', nalhe: '나르 그란데 재료'
  };
  // Where to get each item: the best one or two places only (user, 1.55.0), best first. What counts (user, 1.56.0): places people
  // really farm. An item that can be farmed at any time does not list event rewards (다마스커스 해정 is the exception: a scenario event
  // runs every month and nothing is easier); 훈장 only for what cannot be farmed, never for 모래시계; 휘광·FP only when the price is small
  // next to the weekly cap (영예 1,000, 무훈 3,000, FP 5,000) or farming is worse. The words stay short (user, 1.57.0): the place, and only a
  // condition or limit that changes what you do. No drop averages, no asides. Checked 2026-12-22 on gbf.wiki
  // (drop averages of the raid tables, shop prices) and kamigame (item pages updated 2026-12-16). When the two disagree the newer
  // page counts. crystal and rupie have none (they come from everywhere).
  // { by: [...] }: the item differs per summon, one place each.
  const ISLAND = ['섬 재료 퀘스트 프로 (110장 클리어 필요)'];
  const HALO_ORB = ['엔젤 헤일로'], TREASURE = ['속성 트레저 퀘스트'];
  const MAGNA_WEAPON = ['샌드박스 세피라 무기 분해', '마그나 무기 분해'];
  const SUMMON_STONE = ['마그나2 HL·마그나3 소환석 분해', '같은 속성 육룡 강림'];
  const SOURCES = {
    gold: ['프로토·얼티밋 바하무트 HL 매일 자발', '사이드 스토리 「STAY MOON」 등'],
    dama: ['시나리오 이벤트 (매달)'],
    sunlight: ['고전장 훈장 275개로 교환', '금강정 파편 10개로 교환 (파편은 2,000 FP)'],
    sand: ['레반스·시련·금주 하렙 파상', '솔로모나스 탐색'],
    quartz: SUMMON_STONE, quartzAll: SUMMON_STONE, stone: MAGNA_WEAPON,
    nwq: ['샌드박스 월간 미션·교환 (월 40개)', '고전장 전화 상자'],
    shadow: ['루시퍼 HL'],
    champ: ['린드블룸', '프로토 바하무트'],
    supreme: ['린드블룸', '프로토 바하무트'],
    legend: ['영광의 증 10개 + 패자의 증 3개로 교환'],
    lapis: ['고전장 훈장 300개로 교환', '샌드박스 제노 보스'],
    distinction: ['영예의 휘광 20개로 교환'],
    centrumS: ['그랑데 자발 빨상 (확정)', '만상의 창각 5개로 교환 (월 10개)'],
    centrum: ['같은 속성 마그나 HL (확정)', '같은 속성 육룡 레이드 (확정)'],
    urn: ['같은 속성 육룡 강림 (확정)', '같은 속성 에니아드'],
    omega2: ['같은 속성 마그나2 HL (하위 아니마로 교환)'],
    omega3: ['같은 속성 마그나3 (하위 아니마로 교환)'],
    hq: ['황룡·흑기린 (하위 아니마로 교환)', '하위 아니마를 100 FP로 교환 (월 30개)'],
    astaroth: ['공투 판데모니움 6-2', '영예의 휘광 300개로 교환'],
    tidings: ['루시퍼 HL 칭호 (그 속성 파티로 클리어)'],
    blessing: ['루시퍼 제로 칭호 (그 속성 파티로 클리어)'],
    twiring: ['베르수시아 칭호 (그 속성 파티로 클리어)'],
    tears: ['루시퍼 HL'],
    wing: ['벨제바브'],
    dhorn: ['벨리알'],
    phorn: ['프로토 바하무트 HL'],
    hkey: ['아카샤'],
    uunit: ['얼티밋 바하무트 HL (확정)'],
    umemory: ['슈퍼 바하무트'],
    prov: ['천원 레이드', '천원 솔로 (주간 제한)'],
    feather: ['루시퍼 제로 레이드', '루시퍼 제로 솔로 (주간 제한)'],
    versusia: ['베르수시아'], cyclic: ['베르수시아'],
    revans: ['같은 속성 레반스'], revansO: ['그 재료가 나오는 레반스'],
    luster: ['같은 속성 샌드박스 보스', '더 월드 HL'],
    halo: ['사대천사 HL'],
    jewel: ['같은 속성 육룡 레이드'],
    rubble: ['같은 속성 육룡 강림', '같은 속성 육룡 레이드'],
    gscale: ['린드블룸 (확정)'],
    scale: ['같은 속성 트레저 퀘스트', '같은 속성 육룡 강림 (확정)'],
    malice: ['마리스 레이드', '에니아드 금상'],
    idean: ['샌드박스 존 문두스', '아카룸 EX 9-3 보스'],
    astra: ['샌드박스', '아카룸 EX 3-3·6-3·9-3 보스'],
    sephira: ['샌드박스 둘째 지역', '아카룸 EX 직접 탐색'],
    evolite: ['아카룸 포인트 교환 (4개까지)', '샌드박스 제노 보스'],
    verum: ['샌드박스 첫째 지역 (같은 속성 구역)'],
    veritas: ['샌드박스 둘째 지역 (같은 속성 구역)', '샌드박스 첫째 지역 디펜더'],
    gospel: ['샌드박스 존 문두스 (미레스·세피라 상자)'],
    azurite: ['그랑데 HL 금상·빨상'],
    afrag: ['아카룸 EX 희귀 적', '샌드박스 첫째 지역 게이지 보스'],
    genesis: ['마그나2 HL (확정)', '마그나3'],
    haze: ['아카룸 직접 탐색 (미믹·금상)', '아카룸 포인트 교환 (월 10개)'],
    widean: ['더 월드 HL'],
    shard: ['디멘션 헤일로 (그 무기종 십천중 편성)', '무훈의 휘광 200개로 교환 (월 20개)'],
    rfrag: ['천성기 분해'],
    relic: ['녹슨 무기로 제작'],
    skyspirit: ['20,000 CP로 교환'],
    spirits: ['소환석 마그나 아니마 3종으로 교환'],
    grimoire: ['소환석 토벌전 EX·매니악', '공투 판데모니움 4-2~4-5'],
    rprism: ['속성 트레저 퀘스트', '성정괴 15개로 교환'],
    fprism: ['속성 트레저 퀘스트', '성정 조각 5개로 교환'],
    flawed: ['엔젤 헤일로', '속성 트레저 퀘스트'],
    rusted: ['프로토 바하무트'],
    rweapon: ['셰로카르테의 잡화 아카데미', '고전장 전화 상자'],
    orbL: HALO_ORB, orbAll: HALO_ORB, whorl: HALO_ORB, whorlAll: HALO_ORB, shiorb: HALO_ORB, skyscroll: HALO_ORB, radwhorl: HALO_ORB,
    orbH: TREASURE, tome: TREASURE, scroll: TREASURE,
    whitescale: ['광속성 트레저 퀘스트', '엔젤 헤일로'],
    skycrystal: ['공투 데일리 미션 (하루 1개)', '그랑데'],
    satin: ISLAND, zephyr: ISLAND, flame: ISLAND, jug: ISLAND, rough: ISLAND, amberS: ISLAND, falcon: ISLAND, vermilion: ISLAND, hollowsoul: ISLAND, lacrimosa: ISLAND, clover: ISLAND, bamber: ISLAND, cloth: ISLAND,
    uniq: ['마그나 레이드·마그나 HL'], uniqAll: ['마그나 레이드·마그나 HL'],
    tanima: ['마그나 프래그먼트 30개로 교환', '프로토 바하무트'], tanimaAll: ['마그나 프래그먼트 30개로 교환', '프로토 바하무트'],
    animaE: ['마그나 레이드'],
    omega1: ['마그나 레이드'],
    anima1: ['그 소환석 토벌전', '그랑데 HL'],
    anima2: ['아테나·그라니·바알 등 토벌전'],
    primarch: ['사대천사 HL', '얼티밋 바하무트 HL'],
    sstone: ['속성 트레저 퀘스트 보스', '사대천사 HL'],
    belief: ['솔로모나스 탐색', '솔로모나스 포인트 교환 (월 2개)'],
    wheel: ['솔로모나스 탐색', '솔로모나스 포인트 교환 (월 1개)'],
    agate: ['솔로모나스 포인트 교환 (3개까지)', '고전장 훈장 400개로 교환'],
    fellcore: ['같은 속성 금주 레이드'], odious: ['같은 속성 금주 레이드'],
    secrets: ['시련 레이드 자발·MVP', '비전 교본 10개로 교환'],
    ennead: ['같은 속성 에니아드 (하위 아니마로 교환)'],
    immortal: ['마그나3 (확정)'],
    adamant: ['십천중 전기 이벤트'],
    showdown: { by: ['해당 토멸전 매니악', '저스티스·문: 코퀴토스', '행드맨·타워: 보후마나', '템퍼런스·저지먼트: 사지타리우스', '데빌·선: 이프리트', '스타: 코로우 / 데스: 디아볼로스'] },
    nalhe: { by: ['해당 장의 프리 퀘스트', '데빌·스타·문: 102장', '타워·저지먼트: 108장', '데스·선: 132장', '저스티스: 146장', '행드맨·템퍼런스: 160장'] }
  };
  const ENGLISH = ['belief', 'wheel', 'agate', 'fellcore', 'secrets', 'bamber', 'grimoire'];
  const ITEMS = Object.fromEntries(Object.entries(NAMES).map(([key, v]) => [key, { name: Array.isArray(v) ? v[0] : v, img: `img/mat/${Array.isArray(v) ? v[1] : key}.webp` }]));
  // Tab icon of each target
  const ICONS = { world: 'nwq', opus: 'feather', destroyer: 'cyclic', revans: 'revans', draconic: 'gscale' };
  const FACES = { eternal: 'img/mat/face-seofon.webp', evoker: 'img/mat/face-lobelia.webp' }; // 시에테, 로베리아 (user, 1.52.0)
  for (const target of TARGETS) target.img = FACES[target.id] || ITEMS[ICONS[target.id]].img;

  // What the chosen steps cost together. Every item of the target stays in the list (0 when not needed), so the
  // table keeps its shape when steps are switched on and off.
  function total(target, chosen) {
    const sum = new Map();
    for (const step of target.steps) for (const [key, n] of step.cost) sum.set(key, (sum.get(key) || 0) + (chosen.has(step.id) ? n : 0));
    const last = ['crystal', 'rupie'];
    return [...sum].sort((a, b) => last.indexOf(a[0]) - last.indexOf(b[0]));
  }

  root.GBF_MATERIAL_DATA = { TARGETS, ITEMS, ENGLISH, SOURCES, total };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GBF_MATERIAL_DATA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
