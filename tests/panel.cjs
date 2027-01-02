// Loads the extension in Edge and drives the side panel page.
// Run with Playwright available on NODE_PATH: node tests/panel.cjs            (every part, three at a time, each in its own fresh profile)
//                                          node tests/panel.cjs stack calc  (only these parts)
const { chromium, expect } = require('playwright/test');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'artifacts');
fs.mkdirSync(out, { recursive: true });

// Positions and sizes of everything matching the selector, to prove nothing moves.
// Waits until every picture matching the selector has loaded (or failed), so picture checks never run too early.
const settle = (page, selector) => page.locator(selector).evaluateAll(imgs => Promise.all(imgs.map(i => i.decode().catch(() => {}))));

const boxes = (page, selector) => page.locator(selector).evaluateAll(els => els.map(e => {
  const r = e.getBoundingClientRect();
  return [Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)].join(','); // page coordinates, so scrolling does not count
}));

const PARTS = {
  async monthly({ page, context, ready, checks, outside }) {
    const stock = kind => page.locator(`.stock-num[data-kind="${kind}"]`).innerText();
    const totals = () => page.locator('#tab-monthly > .status:not(.status-week) .stock-cur small').allInnerTexts();
    assert.deepEqual([await stock('gold'), await stock('half'), await stock('seed'), await stock('quartz'), await stock('armilla')], ['0', '0', '0', '0', '0']);
    // 1.40.0 (user): 옵변권 is the fifth total in the monthly box
    await expect(page.locator('#tab-monthly > .status:not(.status-week) .stock.kind-armilla img')).toHaveAttribute('src', 'img/item-armilla.webp');
    assert.deepEqual(await totals(), ['/2', '/1,010', '/1,700', '/40', '/21', '/2', '/5']);
    // Order: 주간 교환 → weekly box → 월간 교환 → totals box → shops. Each total is one line ([icon] 0/2).
    assert.deepEqual(await page.locator('#tab-monthly > *').evaluateAll(els => els.slice(0, 6).map(e => e.classList[0])), ['ribbon', 'status', 'weekly-list', 'ribbon', 'status', 'shops']);
    assert.deepEqual(await page.locator('#tab-monthly > .ribbon > span').allInnerTexts(), ['주간 교환', '월간 교환']);
    assert.ok(await page.locator('.stock').evaluateAll(s => s.every(x => { const n = x.querySelector('.stock-num').getBoundingClientRect(), t = x.querySelector('small').getBoundingClientRect(); return Math.abs(n.top + n.height / 2 - (t.top + t.height / 2)) < 4; })), 'each total reads on one line');
    // Weekly: 아티팩트 50 (패스 75), FP 5,000 (2배 10,000), 보정석 100; checking marks it done; options stay after reload.
    const wq = () => page.locator('#tab-monthly .weekly .chip-qty').allInnerTexts();
    assert.deepEqual(await wq(), ['×50', '×5,000', '×100']);
    await page.locator('.chip-opt[data-opt="pass"]').click();
    await page.locator('.chip-opt[data-opt="double"]').click();
    await expect(page.locator('.chip-opt[data-opt="pass"]')).toHaveAttribute('aria-pressed', 'true');
    assert.deepEqual(await wq(), ['×75', '×10,000', '×100']);
    await page.locator('[data-week="crystal"]').click();
    await expect(page.locator('[data-week="crystal"]')).toHaveClass(/done/);
    await expect(page.locator('#weekLeft')).toHaveText(/^\d+(일 \d+시간|시간 \d+분|분)$/);
    await page.reload(); await ready();
    assert.deepEqual(await wq(), ['×75', '×10,000', '×100']);
    await expect(page.locator('[data-week="crystal"]')).toHaveClass(/done/);
    await page.locator('.chip-opt[data-opt="pass"]').click();
    await page.locator('.chip-opt[data-opt="double"]').click();
    await page.locator('[data-week="crystal"]').click();
    // The weekly row has the monthly shop look: thumbnail, "이번 주" title with the countdown, chips with names.
    await expect(page.locator('.weekly.shop .shop-thumb img')).toHaveAttribute('src', 'img/shop-weekly.webp');
    assert.deepEqual(await page.locator('#tab-monthly .weekly .chip-label').allInnerTexts(), ['아티팩트', 'FP', '보정석']);
    // Monthly totals: equal gaps between the four.
    // Weekly box totals follow the chips: 0/50 → 50/50 when done, 75 with 패스.
    assert.deepEqual(await page.locator('#tab-monthly > .status-week .stock-cur').allInnerTexts(), ['0/50', '0/5,000', '0/100']);
    await expect(page.locator('#tab-monthly .shop[data-group="sandbox"] .chip-qty')).toHaveText(['×20', '×20', '×300']);
    await expect(page.locator('#tab-monthly .shop[data-group="sandbox"] .chip-label')).toHaveText(['미션', '상점']);
    checks.push('주간 교환 (아티팩트 50/패스 75 · FP 5,000/2배 10,000 · 보정석 100) above 월간 교환; monthly totals box under 월간 교환 with one-line [icon] n/total incl. 샌드박스 쿼츠 40');
    await expect(page.locator('#resetAt')).toHaveText(/^\d+\/1\(.\) 05:00$/);
    await expect(page.locator('#tab-monthly > .status:not(.status-week) .reset-line')).toHaveText(/^리셋까지 \d+(일 \d+시간|시간 \d+분|분)$/);
    // Summary boxes (weekly and monthly): totals and countdown in one box; totals evenly spaced, countdown centered in its space;
    // even the longest values fit at panel and website widths.
    await expect(page.locator('#weekAt')).toHaveText(/^\d+\/\d+\(월\) 05:00$/);
    for (const w of [300, 360, 480, 1280]) {
      await page.setViewportSize({ width: w, height: 800 });
      const fit = await page.evaluate(() => {
        const out = [];
        for (const box of document.querySelectorAll('#tab-monthly > .status')) {
          const reset = box.querySelector('.status-reset'), b = reset.querySelector('.reset-line b'), keep = b.textContent;
          for (const t of ['30일 23시간', '23시간 59分'.replace('分', '분')]) {
            b.textContent = t;
            const r = reset.getBoundingClientRect(), pad = parseFloat(getComputedStyle(reset).paddingLeft);
            const kids = [...reset.children].map(x => x.getBoundingClientRect());
            const mid = (Math.min(...kids.map(k => k.left)) + Math.max(...kids.map(k => k.right))) / 2;
            out.push(Math.abs(mid - (r.left + pad + r.right) / 2) <= 2 && reset.scrollWidth <= reset.clientWidth + 1 && box.contains(reset));
          }
          b.textContent = keep;
          // 1.67.0: rows of cells — same edges on every row, equal small gaps, each total centered in its cell
          const left = box.querySelector('.status-left').getBoundingClientRect();
          for (const row of box.querySelectorAll('.stock-row')) {
            const cells = [...row.children], s = cells.map(x => x.getBoundingClientRect());
            const gaps = s.slice(1).map((x, k) => x.left - s[k].right);
            out.push(Math.abs(s[0].left - left.left) <= 1 && Math.abs(s[s.length - 1].right - left.right) <= 1 && gaps.every(g => Math.abs(g - 4) <= 1));
            out.push(cells.every((c, k) => { const a = c.firstElementChild.getBoundingClientRect(), z = c.lastElementChild.getBoundingClientRect(); return Math.abs((a.left - s[k].left) - (s[k].right - z.right)) <= 2 && a.left >= s[k].left; }));
          }
        }
        return out.every(Boolean) && ![...document.querySelectorAll('.stock')].some(s => s.scrollWidth > s.clientWidth + 1);
      });
      assert.ok(fit, `summary boxes: equal cells, centered countdown, nothing cut at ${w}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    assert.deepEqual(await page.locator('#tab-monthly .shop').evaluateAll(els => els.map(e => e.dataset.group).filter(g => g !== 'weekly')), ['fp', 'pendant', 'casino', 'skyleap', 'daily', 'treasure', 'sandbox', 'armilla', 'solomon', 'point', 'dailybonus']);
    // 1.39.0 (user): 셰로샵 모래시계 → 아티팩트 옵변권 (2개 × 10회 = 20), above 데일리 보너스
    // 1.66.0 (user): SR 티켓 2 in the FP shop (1.67.0: renamed from SR 이상, counted in the totals box with the new 보너스 티켓 5)
    const ticket = page.locator('#tab-monthly .chip-item[data-id="fp-ticket"]');
    await expect(ticket).toHaveText('SR 티켓×2');
    await expect(ticket.locator('.item-ico')).toHaveAttribute('src', 'img/item-srticket.webp');
    // 1.73.0 (user): 옵변권 1 in the 솔로모나스 shop, counted with the other 옵변권
    const solomon = page.locator('#tab-monthly .shop[data-group="solomon"]');
    await expect(solomon.locator('.shop-title b')).toHaveText('솔로모나스');
    await expect(solomon.locator('.shop-thumb img')).toHaveAttribute('src', 'img/shop-solomon.webp');
    assert.ok(await solomon.locator('.shop-thumb img').evaluate(async i => { await i.decode(); return i.naturalWidth === 190; }));
    await expect(solomon.locator('.chip-item .item-ico')).toHaveAttribute('src', 'img/item-armilla.webp');
    await expect(solomon.locator('.chip-qty')).toHaveText('×1');
    await solomon.locator('.chip-item').click(); assert.equal(await stock('armilla'), '1');
    await solomon.locator('.chip-item').click(); assert.equal(await stock('armilla'), '0');
    const point = page.locator('#tab-monthly .shop[data-group="point"]');
    await expect(point.locator('.shop-title b')).toHaveText('포인트샵');
    await expect(point.locator('.shop-thumb img')).toHaveAttribute('src', 'img/shop-point.webp');
    await expect(point.locator('.chip-item')).toHaveText('보너스 티켓×5');
    await expect(point.locator('.item-ico')).toHaveAttribute('src', 'img/item-bonus.webp');
    assert.deepEqual(await page.locator('#tab-monthly > .status:not(.status-week) .stock-row').evaluateAll(rows => rows.map(r => [...r.querySelectorAll('.stock-num')].map(n => n.dataset.kind))), [['gold', 'half', 'seed'], ['quartz', 'armilla', 'ticket', 'bonus']]);
    await point.locator('.chip-item').click(); await ticket.click();
    assert.deepEqual([await stock('ticket'), await stock('bonus')], ['2', '5']);
    await point.locator('.chip-item').click(); await ticket.click();
    assert.deepEqual([await stock('ticket'), await stock('bonus')], ['0', '0']);
    const armilla = page.locator('#tab-monthly .shop[data-group="armilla"]');
    await expect(armilla.locator('.shop-title b')).toHaveText('옵변권');
    await expect(armilla.locator('.shop-thumb img')).toHaveAttribute('src', 'img/shop-armilla.webp');
    await expect(armilla.locator('.chip-item .item-ico')).toHaveAttribute('src', 'img/item-armilla.webp');
    await expect(armilla.locator('.chip-qty')).toHaveText('×20');
    assert.match(await armilla.locator('.chip-item').getAttribute('title'), /모래시계 1개당 2개 × 10회/);
    // 데일리 보너스 (last row): banner and one [☐ 확인] chip with no icon or number; ticking it keeps the chip's size and the totals.
    const bonus = page.locator('#tab-monthly .shop[data-group="dailybonus"]');
    await expect(bonus.locator('.shop-thumb img')).toHaveAttribute('src', 'img/shop-dailybonus.webp');
    await expect(bonus.locator('.shop-title b')).toHaveText('데일리 보너스');
    await expect(bonus.locator('.chip-item')).toHaveText(['누락 확인']);
    await expect(bonus.locator('.chip-item .item-ico, .chip-item .chip-qty')).toHaveCount(0);
    const totalsBefore = await page.locator('#tab-monthly > .status:not(.status-week) .stock-cur').allInnerTexts();
    const size = async () => { const b = await bonus.locator('.chip-item').boundingBox(); return [b.width, b.height]; }; // the click may scroll the page
    const bonusBox = await size();
    await bonus.locator('.chip-item').click();
    await expect(bonus.locator('.chip-item')).toHaveClass(/done/);
    await expect(bonus.locator('.count')).toHaveText('1/1');
    assert.deepEqual(await size(), bonusBox, 'the 확인 chip keeps its size when ticked');
    assert.deepEqual(await page.locator('#tab-monthly > .status:not(.status-week) .stock-cur').allInnerTexts(), totalsBefore, '데일리 보너스 adds nothing to the totals');
    await bonus.locator('.chip-item').click();
    await expect(bonus.locator('.count')).toHaveText('0/1');
    assert.equal(await page.locator('.sign').count(), 0);
    const broken = await page.locator('img').evaluateAll(imgs => imgs.filter(i => (!i.complete || !i.naturalWidth) && !(i.loading === 'lazy' && i.closest('.gl-wrap, .ma-wrap'))).map(i => i.src)); // 용어집 icons load lazily; checked in the 저널 part
    assert.deepEqual(broken, []);
    assert.equal(await page.locator('.tile-monthly .tile-icons img').evaluateAll(els => els.filter(e => getComputedStyle(e).display !== 'none').length), 3, '월간교환 tab shows 골드문 · 반홍 · 시드');
    assert.equal(await page.locator('.tile-pattern .tile-icons img').getAttribute('src'), 'img/raids/versusia.webp');
    assert.deepEqual(await page.locator('.tile .tile-text').allInnerTexts().then(t => t.map(x => x.replace(/s+/g, ' ').trim())), ['월간교환', '탐색기', '계산기', '항 체크', '재료판', '패턴표', '고전장', '저널']); // names and order: user, 1.54.0
    assert.equal(await page.locator('.tile-stack .tile-icons img').getAttribute('src'), 'img/icons/buff-echo.webp'); // 추격
    assert.equal(await page.locator('.tile-material .tile-icons img').getAttribute('src'), 'img/mat/face-seofon.webp'); // 시에테
    await expect(page.locator('.tile-search .tile-icons.yt')).toHaveCount(1); // YouTube-style icon
    assert.equal(await page.locator('.tile-recommend .tile-icons img').getAttribute('src'), 'icons/icon48.png'); // the extension's own icon
    await expect(page.locator('#tab-monthly .note')).toHaveCount(0); // usage note removed
    assert.equal(await page.title(), '베인 노트'); // the extension / site name; the old 베인 노트 tab is now 저널
    await page.getByRole('tab', { name: '월간교환' }).click();
    checks.push('First open: no title sign, 8 shops with pictures (데일리 보너스 [누락 확인] last), exchanged counts start at 0 of 골드문 2 · 반홍 710 · 시드 1,700, reset on the 1st at 05:00');

    // Nothing may move when items get checked.
    const watched = '.status, .stock, .status-reset, #tab-monthly .shop, #tab-monthly .shop-thumb, #tab-monthly .shop-title, .chip-item, #tab-monthly .count, .kinds, .kinds-in, .kinds-ok';
    const before = await boxes(page, watched);
    await page.locator('[data-id="fp-gold"]').click();
    await page.locator('[data-id="treasure-seed"]').click();
    await page.locator('[data-group="casino"] .shop-thumb').click();
    await expect(page.locator('[data-id="fp-gold"]')).toHaveClass(/done/);
    await expect(page.locator('[data-group="casino"] .count')).toHaveText('2/2');
    assert.deepEqual(await boxes(page, watched), before, 'layout moved after checking items');
    assert.deepEqual([await stock('gold'), await stock('half'), await stock('seed')], ['1', '100', '850']);
    await page.locator('[data-group="casino"] .shop-thumb').click();
    await page.locator('[data-id="fp-gold"]').click();
    await page.locator('[data-id="treasure-seed"]').click();
    assert.deepEqual(await boxes(page, watched), before, 'layout moved after unchecking items');
    checks.push('Exchanged counts go up as items are checked (골드문 1, 반홍 100, 시드 850), and only colours change: every row, chip, count and the stock bar stay in place');

    // Treasure chips sit on one line and hold their own fields: 반홍 ×[total], 시드 ×50×[kinds]. Enter applies.
    const kindsOf = id => page.locator(`input[data-kinds="${id}"]`);
    await expect(kindsOf('treasure-half')).toHaveValue('260');
    await expect(kindsOf('treasure-seed')).toHaveValue('13');
    await expect(page.locator('.kinds-ok, .kinds-max')).toHaveCount(0);
    await expect(page.locator('[data-id="treasure-seed"] .chip-qty')).toHaveText('×50×');
    const chipTops = await page.locator('.tchip').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().top)));
    assert.equal(new Set(chipTops).size, 1, '반홍 and 시드 sit on one line');
    const fieldBg = await kindsOf('treasure-half').evaluate(e => getComputedStyle(e).backgroundColor);
    assert.notEqual(fieldBg, 'rgb(255, 255, 255)', 'the field is not a white box');
    await kindsOf('treasure-half').fill('300');
    await kindsOf('treasure-half').evaluate(e => e.blur());
    await expect(kindsOf('treasure-half')).toHaveValue('260');
    assert.deepEqual(await totals(), ['/2', '/1,010', '/1,700', '/40', '/21', '/2', '/5'], 'typing without Enter changes nothing');
    await kindsOf('treasure-half').fill('300');
    await kindsOf('treasure-half').press('Enter');
    await expect(kindsOf('treasure-half')).toHaveValue('300');
    assert.deepEqual(await totals(), ['/2', '/1,050', '/1,700', '/40', '/21', '/2', '/5']);
    await kindsOf('treasure-seed').fill('99');
    await kindsOf('treasure-seed').press('Enter');
    await expect(kindsOf('treasure-seed')).toHaveValue('13');
    await kindsOf('treasure-seed').fill('5');
    await kindsOf('treasure-seed').press('Enter');
    await expect(kindsOf('treasure-seed')).toHaveValue('5');
    assert.deepEqual(await totals(), ['/2', '/1,050', '/1,300', '/40', '/21', '/2', '/5']);
    for (const tip of await page.locator('#tab-monthly .tip').all()) await expect(tip).toBeHidden();
    // 1.66.0 (user): 옵변권 has its own "!"; near the bottom edge the note opens above the mark and stays on screen.
    const armillaMark = page.locator('[data-group="armilla"] .hint-mark'), armillaTip = armillaMark.locator('.tip');
    await expect(armillaTip).toHaveText('셰로샵 → 파워업 (우측끝) → 아티팩트에 있어요. 필수 교환은 아니니 시계와 옵변권 여유에 따라 선택하세요.');
    await armillaMark.evaluate(e => window.scrollBy(0, e.getBoundingClientRect().bottom - window.innerHeight + 10));
    await armillaMark.hover();
    await expect(armillaTip).toBeVisible();
    const lowMark = await armillaMark.boundingBox(), lowTip = await armillaTip.boundingBox();
    assert.ok(lowTip.y >= 0 && lowTip.y + lowTip.height <= lowMark.y, 'with no room below, the note opens above the "!"');
    await page.mouse.move(5, 5);
    const treasureMark = page.locator('[data-group="treasure"] .hint-mark'), treasureTip = treasureMark.locator('.tip');
    await treasureMark.evaluate(e => window.scrollBy(0, e.getBoundingClientRect().top - window.innerHeight / 2));
    await treasureMark.hover();
    await expect(treasureTip).toBeVisible();
    const markBox = await treasureMark.boundingBox();
    await expect(treasureTip).toHaveText('코옵 → 호스트 퀘스트 → 아이템 → 트레져 → 리커버리 아이템으로 더 많은 반홍을 편리하게 교환할 수 있어요.');
    const tipBox = await treasureTip.boundingBox();
    assert.ok(tipBox.x >= 0 && tipBox.x + tipBox.width <= 360, 'tooltip stays inside the panel');
    assert.ok(tipBox.y >= markBox.y + markBox.height && tipBox.y <= markBox.y + markBox.height + 14, 'the note opens right under the "!"');
    assert.ok(tipBox.x <= markBox.x && tipBox.x + tipBox.width >= markBox.x + markBox.width, 'the note spans the "!"');
    await page.setViewportSize({ width: 360, height: 900 });
    await page.screenshot({ path: path.join(out, 'monthly-tip.png') });
    await page.mouse.move(5, 5);
    await expect(treasureTip).toBeHidden();
    await page.reload(); await ready();
    await expect(kindsOf('treasure-half')).toHaveValue('300');
    await expect(kindsOf('treasure-seed')).toHaveValue('5');
    checks.push('Treasure: 반홍 ×[total] and 시드 ×50×[kinds] chips on one line, parchment-coloured fields, Enter applies (반홍 300, 시드 99→13, 5); typing then leaving the field changes nothing; remembered; the co-op note opens right under the "!"');

    await page.locator('[data-group="casino"] .shop-thumb').click();
    // 1.40.0 (user): [편집] edits the rows in place — only turn items off/on, set how many, and move a shop up/down.
    const shopIds = () => page.locator('#tab-monthly .shops .shop').evaluateAll(els => els.map(e => e.dataset.group));
    const defaultOrder = await shopIds();
    // 1.67.0 (user): the button is on the 월간 교환 ribbon and is called 배너 편집
    const editBtn = page.locator('.ribbon.has-tool .ribbon-tool');
    await expect(editBtn).toHaveText('배너 편집');
    await expect(page.locator('#tab-monthly .footer')).not.toContainText('편집');
    const editBox = await boxes(page, '.ribbon-tool');
    const jump = await page.evaluate(() => { const y = scrollY; const press = () => { document.querySelector('.ribbon-tool').click(); return scrollY - y; }; return [press(), press()]; });
    assert.deepEqual(jump, [0, 0], 'the page does not jump when editing starts or ends');
    await editBtn.click();
    await expect(editBtn).toHaveText('편집 끝');
    assert.deepEqual(await boxes(page, '.ribbon-tool'), editBox, 'the edit button keeps its place and size');
    assert.deepEqual(await page.locator('#tab-monthly > .ribbon > span').allInnerTexts(), ['주간 교환', '월간 교환'], 'same screen while editing');
    await expect(page.locator('.edit-help')).toContainText('켜고 끄기');
    await expect(page.locator('form.add, .add-group, .edit-shop, #tab-monthly select')).toHaveCount(0);
    await expect(page.locator('[data-group="fp"] [data-move="up"]')).toBeDisabled();
    await expect(page.locator('[data-group="dailybonus"] [data-move="down"]')).toBeDisabled();
    await page.locator('[data-group="armilla"] [data-move="up"]').click();
    await page.locator('[data-toggle="skyleap-half"]').click();
    await expect(page.locator('.edit-chip[data-id="skyleap-half"]')).toHaveClass(/off/);
    await page.locator('.edit-help').getByRole('button', { name: '되돌리기' }).click();
    await page.locator('.edit-help').getByRole('button', { name: '한 번 더' }).click();
    assert.deepEqual(await shopIds(), defaultOrder, '되돌리기 puts the order back');
    await expect(page.locator('.edit-chip[data-id="skyleap-half"]')).not.toHaveClass(/off/);
    // − on a banner takes everything in the shop off (also after one item was already off); + brings it all back
    const drop = page.locator('[data-drop="skyleap"]');
    const dropBox = await boxes(page, '[data-drop="skyleap"]');
    await page.locator('[data-toggle="skyleap-half"]').click();
    await expect(drop).toHaveAttribute('aria-label', '스카이립 모두 빼기');
    await drop.click();
    await expect(page.locator('[data-group="skyleap"] .edit-chip.off')).toHaveCount(2);
    await expect(drop).toHaveAttribute('aria-label', '스카이립 다시 넣기');
    assert.deepEqual(await boxes(page, '[data-drop="skyleap"]'), dropBox, '− and + have the same place and size');
    await page.locator('#tab-monthly .footer').getByRole('button', { name: '편집 끝' }).click();
    await expect(page.locator('#tab-monthly [data-group="skyleap"]')).toHaveCount(0);
    await expect(page.locator('.drop-btn')).toHaveCount(0);
    await editBtn.click();
    await drop.click();
    await expect(page.locator('[data-group="skyleap"] .edit-chip.off')).toHaveCount(0);
    // the real changes: 반홍 off, 옵변권 10, 옵변권 above 샌드박스
    await page.locator('[data-toggle="skyleap-half"]').click();
    await expect(page.locator('.edit-chip[data-id="skyleap-half"]')).toHaveClass(/off/);
    await expect(page.locator('.edit-chip[data-id="skyleap-half"]')).toBeVisible();
    await page.locator('input[data-qty="armilla-sand"]').fill('10');
    await page.locator('input[data-qty="armilla-sand"]').press('Enter');
    assert.deepEqual(await totals(), ['/2', '/950', '/1,300', '/40', '/11', '/2', '/5'], 'off items and new numbers update the totals while editing');
    await page.locator('[data-group="armilla"] [data-move="up"]').click();
    const moved = await shopIds();
    assert.deepEqual(moved.slice(-6), ['treasure', 'armilla', 'sandbox', 'solomon', 'point', 'dailybonus']);
    await page.screenshot({ path: path.join(out, 'monthly-edit.png') });
    await editBtn.click();
    await expect(page.locator('[data-id="skyleap-half"]')).toHaveCount(0);
    await expect(page.locator('.move-btn, .edit-help')).toHaveCount(0);
    await expect(page.locator('[data-id="armilla-sand"] .chip-qty')).toHaveText('×10');
    // Custom items and shops saved by older versions still show (names as plain text); a saved order puts them above 데일리 보너스.
    await page.evaluate(async () => {
      const s = (await chrome.storage.local.get('gbfHelper')).gbfHelper;
      s.monthly.custom = { groups: [{ id: 'g-old', name: '이벤트 교환', sub: '직접 추가' }],
        items: { fp: [{ id: 'c-x', kind: 'other', name: '<img src=x onerror=alert(1)>', qty: 3, cost: '' }], 'g-old': [{ id: 'c-y', kind: 'other', name: '이벤트', qty: 5, cost: '' }] } };
      await chrome.storage.local.set({ gbfHelper: s });
    });
    await page.reload(); await ready();
    await expect(page.locator('[data-group="fp"] .chip-name')).toHaveText('<img src=x onerror=alert(1)>');
    const shopOrder = await page.locator('#tab-monthly .shops .shop').evaluateAll(els => els.map(e => e.querySelector('.shop-title b').textContent));
    assert.deepEqual(shopOrder.slice(-5), ['샌드박스', '솔로모나스', '포인트샵', '이벤트 교환', '데일리 보너스'], 'saved order kept; an old custom shop sits above 데일리 보너스');
    assert.equal(await page.locator('img[src="x"]').count(), 0);
    assert.equal(await stock('half'), '100'); // casino done
    assert.deepEqual(await totals(), ['/2', '/950', '/1,300', '/40', '/11', '/2', '/5']); // skyleap 반홍 off, 옵변권 10
    assert.ok(!/\bnull\b|undefined/.test(await page.locator('main').innerText()), 'no stray null/undefined text');
    checks.push('Edit in place: no add/delete UI; items turn off (stay faded while editing, gone after) and numbers change with the totals; − on a banner empties the shop and + refills it; ▲▼ moves a shop and is kept; 되돌리기 restores; old custom items still show as plain text above 데일리 보너스');
    await page.screenshot({ path: path.join(out, 'monthly.png') });
    await page.setViewportSize({ width: 360, height: 760 });

    await page.evaluate(async () => {
      const s = (await chrome.storage.local.get('gbfHelper')).gbfHelper;
      s.monthly.period = '2000-01';
      await chrome.storage.local.set({ gbfHelper: s });
    });
    await page.reload(); await ready();
    await expect(page.locator('#toast')).toHaveText(/새 달이 시작돼서/);
    await expect(page.locator('[data-group="casino"] .count')).toHaveText('0/2');
    await expect(page.locator('[data-id="skyleap-half"]')).toHaveCount(0);
    await expect(page.locator('[data-group="fp"] .chip-item')).toHaveCount(5);
    await expect(kindsOf('treasure-half')).toHaveValue('300');
    checks.push('A new month clears every check with a notice; hidden items, custom items and the treasure kind count stay');

    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `monthly overflows by ${over}px at ${width}px`);
      const tall = await page.locator('#tab-monthly .shops .shop').evaluateAll(els => Math.max(...els.filter(e => e.dataset.group !== 'fp' && e.dataset.group !== 'sandbox').map(e => e.getBoundingClientRect().height))); // fp holds the extra test item, treasure has two lines
      assert.ok(tall <= (width < 340 ? 90 : 64), `a shop row is ${tall}px tall at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    checks.push('Shop rows stay compact and nothing scrolls sideways at 300/360/480px');
  },

  async journal({ page, context, ready, checks, outside }) {
    await page.getByRole('tab', { name: '저널' }).click();
    // One profile-style card per site: picture, title ribbon (★ except GBFAL), centered text. No page header.
    await expect(page.locator('#tab-recommend .rc-list[data-section="sites"] .rc-card')).toHaveCount(5);
    await expect(page.locator('#tab-recommend .rc-hero img[src="img/vane.webp"]')).toHaveCount(0);
    assert.deepEqual(await page.locator('#tab-recommend .rc-list[data-section="sites"] .rc-ribbon').allTextContents().then(t => t.map(x => x.trim())), ['★ 공식 채널', '★ GBF.WIKI', '★ 루리아노트', 'GBFAL', '친구 찾기']); // 공식 first, 친구 찾기 last (2026-12-09)
    await expect(page.locator('#tab-recommend > .ribbon')).toHaveText(['사이트', '유튜버', '브라우저 세팅', '용어집']); // section lines like the other tabs
    // The round picture is the link (2026-11-27 request); the name is plain text.
    assert.deepEqual(await page.locator('#tab-recommend .rc-list[data-section="sites"] a.rc-portrait').evaluateAll(a => a.map(x => x.getAttribute('href'))), ['https://granbluefantasy.com/ja/news/', 'https://x.com/granbluefantasy', 'https://gbf.wiki/', 'https://lyria-note-korean.com/', 'https://mizagbf.github.io/GBFAL/index.html', 'https://gbf-to-me-my-friend.vercel.app/']);
    assert.deepEqual(await page.locator('#rc-sites-0 a.rc-portrait').evaluateAll(a => a.map(x => x.getAttribute('aria-label'))), ['공식 사이트 뉴스 열기', '공식 X 열기']); // two pictures share the 공식 card
    await expect(page.locator('#rc-sites-0 .rc-desc')).toHaveText('공식 정보가 올라오는 사이트');
    await expect(page.locator('#rc-sites-4 .rc-desc')).toHaveText('프렌 구인 사이트');
    // GBF.WIKI shortcut buttons: right of the picture, one above the other, '→ name'
    assert.deepEqual(await page.locator('#rc-sites-1 a.rc-link').evaluateAll(a => a.map(x => [x.textContent, x.getAttribute('href'), getComputedStyle(x, '::before').content])),
      [['콜렉션 트래커', 'https://gbf.wiki/Collection_Tracker', '"→"'], ['가챠 히스토리', 'https://gbf.wiki/User:Auryona', '"→"']]);
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const hero = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect();
        const wiki = document.querySelector('#rc-sites-1 .rc-hero'), pic = box(wiki.querySelector('.rc-portrait')), links = [...wiki.querySelectorAll('.rc-link')].map(box), h = box(wiki);
        const off = document.querySelector('#rc-sites-0 .rc-hero'), pics = [...off.querySelectorAll('.rc-portrait')].map(box), oh = box(off);
        const inside = (r, p) => r.left >= p.left + 2 && r.right <= p.right - 2 && r.top >= p.top && r.bottom <= p.bottom;
        const left = Math.min(pic.left, ...links.map(l => l.left)), right = Math.max(pic.right, ...links.map(l => l.right));
        return {
          beside: links.every(l => l.left >= pic.right) && links[0].bottom <= links[1].top && Math.abs(links[0].left - links[1].left) < 1,
          inside: [pic, ...links].every(r => inside(r, h)) && pics.every(r => inside(r, oh)),
          centred: Math.abs((left + right) / 2 - (h.left + h.right) / 2) <= 1.5 && Math.abs((pics[0].left + pics[1].right) / 2 - (oh.left + oh.right) / 2) <= 1,
          noSpill: [...wiki.querySelectorAll('.rc-link')].every(l => l.scrollWidth <= l.clientWidth + 1)
        };
      });
      assert.deepEqual(hero, { beside: true, inside: true, centred: true, noSpill: true }, `journal pictures and shortcuts at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    // 유튜버 (2026-12-07): same card look, the four channels in the user's order, each icon opens the channel.
    const yt = page.locator('#tab-recommend .rc-list[data-section="youtubers"]');
    assert.deepEqual(await yt.locator('.rc-ribbon').allTextContents().then(t => t.map(x => x.trim())), ['★ 쿠와트로', '★ 헤카테', '★ 덴가쿠', '레몬', '기공사 노아']); // 기공사 노아 added 2026-12-08
    assert.deepEqual(await yt.locator('.rc-desc').allInnerTexts(), ['편성을 폭 넓게 전문적으로 다룸', '상급자용 최속 편성을 주로 갱신함', '각종 컨텐츠의 최신 반영이 빠름', '정통파 종합채널', '초보에게 추천']); // the user's words
    // Half-size cards, two per row in both sections (an odd last card centered at the same width); a gap before 유튜버.
    const layout = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#tab-recommend .rc-list')].map(l => [...l.children].map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }));
      const list = document.querySelector('#tab-recommend .rc-list').getBoundingClientRect();
      const sites = rows[0], tubes = rows[1];
      const gap = document.getElementById('rc-sec-youtubers').getBoundingClientRect().top - list.bottom;
      return { sites, tubes, half: list.width / 2, mid: list.left + list.width / 2, gap };
    });
    assert.ok(layout.tubes[0][1] === layout.tubes[1][1] && layout.tubes[2][1] === layout.tubes[3][1] && layout.tubes[2][1] > layout.tubes[0][1], 'YouTubers: two per row ' + JSON.stringify(layout.tubes));
    assert.ok(layout.tubes[4][1] > layout.tubes[2][1] && Math.abs(layout.tubes[4][0] + layout.tubes[4][2] / 2 - layout.mid) <= 1 && layout.tubes[4][2] === layout.tubes[0][2], 'the fifth YouTuber card is centered at the same width');
    assert.ok(layout.sites[0][1] === layout.sites[1][1] && layout.sites.every(c => c[2] <= layout.half), 'sites: two per row, half width ' + JSON.stringify(layout.sites));
    assert.ok(layout.sites[2][1] === layout.sites[3][1] && Math.abs(layout.sites[4][0] + layout.sites[4][2] / 2 - layout.mid) <= 1 && layout.sites[4][2] === layout.sites[0][2], 'the fifth site card is centered at the same width');
    assert.ok(layout.gap >= 24, `room before 유튜버 (${layout.gap}px)`);
    assert.deepEqual(await yt.locator('a.rc-portrait').evaluateAll(a => a.map(x => x.getAttribute('href'))), ['https://www.youtube.com/@gbfquwatoro32', 'https://www.youtube.com/@hecate_mk2', 'https://www.youtube.com/channel/UCQ5YkZwjrkHNu93QVJOxDKw', 'https://www.youtube.com/@lemoooon', 'https://www.youtube.com/@GRABLE_NOA']);
    await expect(yt.locator('a.rc-portrait').first()).toHaveAttribute('aria-label', '쿠와트로 채널 열기');
    // one or two lines of text per card at 360px
    assert.ok(await yt.locator('.rc-desc').evaluateAll(d => d.every(x => x.getBoundingClientRect().height <= parseFloat(getComputedStyle(x).lineHeight) * 2 + 1)), 'YouTuber notes are one or two lines');
    assert.ok(await page.locator('#tab-recommend .rc-ribbon').evaluateAll(rs => rs.every(r => r.scrollWidth <= r.clientWidth + 1)), 'names fit their ribbons');
    // The picture area is shorter than before (150 → 112px) so the text gets more of the card.
    assert.ok(await page.locator('#tab-recommend .rc-hero').evaluateAll(hs => hs.every(x => x.getBoundingClientRect().height <= 112)), 'short picture area');
    await expect(page.locator('#tab-recommend .rc-ribbon a')).toHaveCount(0);
    await expect(page.locator('#tab-recommend .rc-url')).toHaveCount(0); // no address line
    // Contents on top (above the 사이트 line): Journal-style section banners; each scrolls to its section.
    assert.deepEqual(await page.locator('#tab-recommend > *').evaluateAll(els => els.map(e => e.classList[0])), ['rc-toc', 'ribbon', 'rc-list', 'ribbon', 'rc-list', 'ribbon', 'st-wrap', 'ribbon', 'gl-wrap']);
    assert.deepEqual(await page.locator('#tab-recommend .rc-banner img').evaluateAll(i => i.map(x => x.alt)), ['사이트', '유튜버', '브라우저 세팅', '용어집']);
    assert.ok(await page.locator('#tab-recommend .rc-banner img').evaluateAll(i => i.every(x => x.complete && x.naturalWidth === 720)), 'banner pictures load');
    await page.screenshot({ path: path.join(out, 'journal-toc.png') });
    await page.setViewportSize({ width: 360, height: 400 });
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.locator('.rc-banner[data-target="rc-sec-sites"]').evaluate(b => b.click());
    await page.waitForTimeout(700);
    const landed = await page.evaluate(() => { const c = document.getElementById('rc-sec-sites').getBoundingClientRect(); const top = document.querySelector('.top').getBoundingClientRect().bottom; return c.top >= top - 1 && c.top < window.innerHeight; });
    assert.ok(landed, '사이트 section is scrolled into view under the tabs');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.rc-banner[data-target="rc-sec-youtubers"]').evaluate(b => b.click());
    await page.waitForTimeout(700);
    assert.ok(await page.evaluate(() => { const c = document.getElementById('rc-sec-youtubers').getBoundingClientRect(); const top = document.querySelector('.top').getBoundingClientRect().bottom; return c.top >= top - 1 && c.top < window.innerHeight; }), '유튜버 section is scrolled into view');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.rc-banner[data-target="rc-sec-setting"]').evaluate(b => b.click());
    await page.waitForTimeout(700);
    assert.ok(await page.evaluate(() => { const c = document.getElementById('rc-sec-setting').getBoundingClientRect(); const top = document.querySelector('.top').getBoundingClientRect().bottom; return c.top >= top - 1 && c.top < window.innerHeight; }), '브라우저 세팅 section is scrolled into view');
    // 브라우저 세팅 (one plain layout for every card, user, 1.54.1): 4 setup steps + 4 extensions, no step that moves TEMP to R: (user, 1.72.1),
    // ban-risk cautions on Shortkeys and gbfdrop, copy buttons never move layout, no link points at the game
    await expect(page.locator('.st-intro')).toHaveCount(0);
    await expect(page.locator('.st-step')).toHaveCount(9);
    // 1.59.0: 0번 = monitor refresh rate, the only 중요 card; the old steps keep 1~4
    assert.deepEqual(await page.locator('.st-num').allInnerTexts(), ['0', '1', '2', '3', '4', '1', '2', '3', '4']);
    await expect(page.locator('.st-key')).toHaveText(['중요']);
    await expect(page.locator('#st-step-base-0 .st-group dd')).toHaveText(['62Hz (31의 배수)', '60Hz (30의 배수)']);
    await expect(page.locator('#st-step-base-0 .st-link')).toHaveAttribute('href', 'https://eriri.net/gbf-delay/');
    await page.locator('#st-step-base-0').screenshot({ path: path.join(out, 'setting-hz.png') });
    // 1.66.0 (user): AIM Toolkit replaced ImDisk Toolkit; the values stay the same
    await expect(page.locator('#st-step-base-1 .st-title')).toHaveText('램디스크 (AIM Toolkit)');
    await expect(page.locator('#st-step-base-1 .st-link')).toHaveAttribute('href', 'https://sourceforge.net/projects/aim-toolkit/');
    // 1.66.1: closing the window is what turns on saving at shutdown
    await expect(page.locator('#st-step-base-1')).toContainText('종료를 눌러 창 닫기');
    assert.deepEqual(await page.locator('#st-step-base-1 .st-group-name').allInnerTexts(), ['기본 탭', '고급 탭', '데이터 탭']);
    assert.ok(!(await page.locator('#st-step-base-1').innerText()).includes('R:\\Temp'), 'the guide must not move TEMP to R:');
    assert.deepEqual(await page.locator('.st-caution').allInnerTexts(), [
      '마우스 클릭 좌표를 건드리면 정지의 위험이 있으니 막 쓰면 안 돼요.',
      '몇 년째 문제없는 확장이지만 정지의 위험이 없다고 볼 수는 없어요.'
    ]);
    await expect(page.locator('.st-flag-box.is-on .st-flag')).toHaveCount(7);
    await expect(page.locator('.st-flag-box.is-off .st-flag')).toHaveCount(5);
    assert.equal(await page.locator('.st-wrap .st-code').last().evaluate(e => e.textContent.split('\n').length), 5, 'AdGuard has 5 filter lines');
    assert.ok(await page.locator('.st-wrap a[href]').evaluateAll(as => as.length === 8 && as.every(a => !/granbluefantasy/i.test(a.getAttribute('href')))), 'setting links never point to the game');
    const stWatch = '.st-step, .st-copy-btn, .st-flag';
    const stBefore = await boxes(page, stWatch);
    await page.locator('.st-copy-btn').first().click();
    await expect(page.locator('.st-copy-btn').first()).toHaveClass(/is-done/);
    await page.locator('.st-flag').first().click();
    await expect(page.locator('.st-flag').first()).toHaveClass(/is-done/);
    assert.deepEqual(await boxes(page, stWatch), stBefore, 'copying in 브라우저 세팅 keeps layout still');
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const stSpill = await page.locator('.st-step').evaluateAll(ss => ss.filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.querySelector('.st-title').textContent));
      assert.deepEqual(stSpill, [], `브라우저 세팅 steps fit at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    await page.locator('.st-wrap').screenshot({ path: path.join(out, 'setting.png') });
    checks.push('저널 브라우저 세팅: Setting 배너(유튜버와 용어집 사이), 0~4번+확장 4개, 복사 시 움직임 없음, 게임 주소 링크 없음, 300/360/480px 넘침 없음');
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(await page.locator('#tab-recommend .rc-desc').allInnerTexts().then(t => t.every(x => !x.trim().endsWith('.'))), 'no trailing period');
    assert.ok(await page.locator('#tab-recommend .rc-desc').evaluateAll(d => d.every(x => getComputedStyle(x).textAlign === 'center')), 'descriptions are centered');
    assert.ok(await page.locator('#tab-recommend .rc-hero img').evaluateAll(a => a.every(i => i.complete && i.naturalWidth > 0)), 'site pictures load');
    // Each picture sits in a round frame (the user preferred circles to pictures filling the whole box).
    assert.ok(await page.locator('#tab-recommend .rc-portrait').evaluateAll(p => p.length === 11 && p.every(x => { const r = x.getBoundingClientRect(); return getComputedStyle(x).borderRadius === '50%' && Math.abs(r.width - r.height) < 1 && r.width < x.parentElement.getBoundingClientRect().width / 2; })), 'round picture frames');
    await expect(page.locator('#tab-recommend .rc-desc em').first()).toHaveCSS('font-style', 'normal'); // bold, not italic
    // Card text uses the bundled Gowun Batang (fonts/, OFL) and every letter on the cards is in the cut-down font file.
    const fontOk = await page.evaluate(async () => {
      await document.fonts.load('700 16px "Gowun Batang Note"'); await document.fonts.load('400 16px "Gowun Batang Note"');
      const text = [...document.querySelectorAll('#tab-recommend .rc-ribbon, #tab-recommend .rc-body')].map(e => e.textContent).join('');
      const face = [...document.fonts].find(f => f.family.replace(/"/g, '') === 'Gowun Batang Note' && f.status === 'loaded');
      return { loaded: !!face, used: getComputedStyle(document.querySelector('#tab-recommend .rc-desc')).fontFamily.includes('Gowun Batang Note'), check: document.fonts.check('16px "Gowun Batang Note"', text) };
    });
    assert.ok(fontOk.loaded && fontOk.used && fontOk.check, 'Gowun Batang is loaded and covers the card text: ' + JSON.stringify(fontOk));
    // fonts.check() cannot see a letter missing from the cut-down file; measure each letter against plain fallbacks
    // (1.24.0: 기공사 노아's "기공초에추천" fell back to another font until the file was fetched again)
    const missing = await page.evaluate(() => {
      const t = [...new Set([...document.querySelectorAll('#tab-recommend .rc-ribbon, #tab-recommend .rc-body, #tab-recommend .rc-link, #tab-recommend .st-title, #tab-recommend .st-link, #tab-recommend .st-sub, #tab-recommend .gl-term, #tab-recommend .gl-cho, #tab-recommend .ma-step b, #tab-recommend .sk-head b')].map(e => e.textContent).join('').replace(/\s/g, ''))];
      const c = document.createElement('canvas').getContext('2d');
      return t.filter(ch => ['400', '700'].some(w => ['monospace', 'serif'].every(fb => {
        c.font = `${w} 40px "Gowun Batang Note", ${fb}`; const x = c.measureText(ch).width; c.font = `${w} 40px ${fb}`; return x === c.measureText(ch).width;
      }))).join('');
    });
    assert.equal(missing, '', 'every card letter is in the cut-down Gowun Batang files');
    assert.equal(await page.locator('#tab-recommend .rc-body').first().evaluate(e => getComputedStyle(e).textAlign), 'center');
    await expect(page.locator('#tab-recommend .rc-desc em')).toHaveText(['엄청나게']);
    // 용어집 (2026-12-09): gallery words in 가나다 order under their first consonant, each with an icon; rude forms are left out; nothing spills out at narrow widths.
    const gl = await page.evaluate(() => {
      const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', key = w => w.replace(/^○+/, ''), ini = w => { const c = key(w).charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : key(w)[0]; };
      const groups = [...document.querySelectorAll('.gl-group')].map(g => ({ cho: g.querySelector('.gl-cho').textContent, terms: [...g.querySelectorAll('.gl-row:not(.gl-sub) .gl-term')].map(t => t.textContent) }));
      // 1.34.0: a sub-word sits right under its parent (or its parent's other sub-words), outside the 가나다 order
      const subsOk = [...document.querySelectorAll('.gl-sub')].every(r => { let p = r.previousElementSibling; while (p && p.classList.contains('gl-sub')) p = p.previousElementSibling; return p && p.querySelector('.gl-term').textContent === r.dataset.up; });
      const all = groups.flatMap(g => g.terms);
      return {
        count: all.length, subs: document.querySelectorAll('.gl-sub').length, subsOk, sorted: all.every((t, i) => !i || key(all[i - 1]) < key(t)), // 1.32.0: a leading ○ is skipped (○○항 sits with ㅎ)
        grouped: groups.every(g => g.terms.length && g.terms.every(t => ini(t) === g.cho)),
        icons: [...document.querySelectorAll('.gl-row')].every(r => { const i = r.querySelector('.gl-icon'); return i && (i.classList.contains('gl-g') || i.querySelector('img')); }),
        rude: /씨발|(?<!퍼)시발(?!검)/.test(document.querySelector('.gl-wrap').textContent)
      };
    });
    assert.ok(gl.count >= 50 && gl.subs >= 10 && gl.subsOk && gl.sorted && gl.grouped && !gl.rude && gl.icons, '용어집 order and grouping: ' + JSON.stringify(gl));
    await expect(page.locator('.gl-jump, .gl-jump-btn')).toHaveCount(0); // 1.30.0: the ㄱ~ㅎ jump buttons were removed (user's request)
    for (const term of ['퐞', '히히', '엄마', '엘멘화', '페첸', '정가', '자발', '파상', '마찐', '복지', '근근', '쯔요', '다마할배', '매너연', '서불석', '노루', '관파', '부스트', '허사', '페니팽이', '파무', '다마', '수총', '셰로티켓', '공각', '배수', '기교', '극기', '극오', '신기', '신오', '팡단검', '리밋', '약사', '휸숭이', '○○항', '트헌', '과학', '풀과학', '눈물', '버프단', 'A클단', '저공단', '천원', '이수', '찰나', '무쌍', '난무', '필살', '방진', '기련', '페스', '한정서프', '스좆', '셀렉스좆', '룰렛', '갸오오', '고좆', '보좆', '쓰알', '단챠', '통상', '○리진', '종말', '신파', '메테라활(풍관파)', '시저검', '유엘도(화관파)', '쿠비라창', '바알도', '라파엘권', '샤를검(풍레조)', '멸진검', '무겐활', '클샤렘하프', '노루마', '옹기봇', '장어', '문어', '쁠알', '히히반지', '옥수수', '암닭', '빡통', '각인석', '아키에스석', '절권', '악멸/시바활', '발프검']) await expect(page.locator('.gl-term', { hasText: new RegExp(`^${term.replace(/[()]/g, "\\$&")}$`) })).toHaveCount(1);
    // 1.28.0 (user's rule): official names, plain translations and plain shortenings are not in the list; the user's own wording
    for (const term of ['검호', '고기', '고전장', '극성기', '무브', '물방울', '미믹베리', '솔플', '오의', '갈다', '베르', '풀오토', '벨사마', '우리퐞', '단련', '위리진', '노르마', '종말무기', '림샤를검', '캇체', '하제', '할○○', '할배', '셰로픽']) await expect(page.locator('.gl-term', { hasText: new RegExp(`^${term.replace(/[()]/g, "\\$&")}$`) })).toHaveCount(0);
    const row = term => page.locator('.gl-row').filter({ has: page.locator('.gl-term', { hasText: new RegExp(`^${term.replace(/[()]/g, "\\$&")}$`) }) });
    await expect(row('엘멘화').locator('.gl-aka')).toHaveText('갈갈');
    await expect(row('엄마').locator('.gl-desc')).toContainText('고난이도 레이드 베르수시아 혹은 베르수시아 소환석');
    await expect(row('페첸').locator('.gl-aka')).toHaveText('fc · 페이탈 체인');
    // 1.30.0: meanings the user gave word for word stay exactly as given; 파무 shows a real 파괴 무기 picture
    await expect(row('마찐').locator('.gl-desc')).toHaveText('마그나 찐따. 드랍템으로 장판 대부분을 채우는 무과금·소과금 편성');
    await expect(row('머장').locator('.gl-desc')).toHaveText('십천중 시에테');
    await expect(row('서불석').locator('.gl-desc')).toHaveText('서프라이즈 티켓으로 고를 수 없는 가챠 소환석(=서프불가석). 주로 연말 레페에 출시');
    await expect(row('신피디').locator('.gl-desc')).toHaveText('현재 프로듀서의 호칭');
    assert.equal(await row('파무').locator('.gl-icon img').getAttribute('src'), 'img/glossary/doom.webp');
    // 1.30.1 (user's wording): 그페 / 레페 split out of 페스, 림○○ on its own row (no longer inside 할○○), 허사 and 부스트 corrected
    await expect(row('그페').locator('.gl-desc')).toHaveText('월 중순에 개최하는 확률 6% 가챠 이벤트. 레페와 풀이 다르고 시즌 한정과 겹치는 일이 잦음');
    await expect(row('레페').locator('.gl-desc')).toHaveText('월말에 개최하는 확률 6% 가챠 이벤트. 그페와 풀이 다르고, 리미티드와 별개로 십이신장이라는 라인업이 존재함');
    await expect(row('림○○').locator('.gl-desc')).toHaveText('타속성 원본이 존재하는 캐릭터의 리미티드 버전이 나왔을 때 분간하기 위해 부르는 말');
    await expect(row('허사').locator('.gl-desc')).toHaveText('벨리알 체인을 사용해 종말 무기의 세 번째 스킬에 부여할 수 있는 스킬. 추격이 붙는 대신 오의 게이지 -100% 디메리트가 달림');
    await expect(row('부스트').locator('.gl-desc')).toContainText('장군의 가호 증가 스킬');
    await expect(row('관파').locator('.gl-desc')).toContainText('방어력 무시');
    // 1.31.0 (user's request): 할○○ · 수○○ … are other forms of 림○○ (no 리밋○○ form), 히히 in the user's words, plain name shortenings (캇체, 하제) out
    await expect(row('림○○').locator('.gl-aka')).toContainText('할○○');
    await expect(row('림○○').locator('.gl-aka')).not.toContainText('리밋');
    await expect(row('지쿤').locator('.gl-aka')).not.toContainText('리밋');
    await expect(row('다마할배').locator('.gl-aka')).toHaveText('에스타리오라 · 할배');
    // 1.32.0 (user's wording and requests): 복지 / 치규 / 양면 / ○○항 / 트헌 / 풀과학 as given, 바보 is the character, 장군 = 신석, 천원 back in
    for (const [t, text] of [['복지', '고난이도 도전이 어려운 사람들을 위해, 들어오기만 하면 보상을 받을 수 있게 도와줌. 보통 별다른 입장 제한은 없으나 들어가는 편성의 속성을 통일해 놔야 의미가 있으니 주의. 받고 나서 감사하다고 땡큐콘이나 댓글 남기기'], ['치규', '치즈규동 → 치규. 보통 일본 쪽 퐞창을 안 좋은 뜻으로 부르는 말'], ['양면', '메인 소환석 = 친구 소환석이면 양면, 하나만 쓰면 단면. 버프에서 항을 구분하는 용도로 양면/단면이라고 하는 경우도 있으나 보통은 전자를 뜻함'], ['○○항', '보통 버프의 항을 구분하는 방식. 같은 공업이어도 항이 같으면 적용이 안 됨'], ['트헌', '특정 아이템의 드랍률을 높이는 디버프. 현재 트헌이 걸리는 아이템 중 가장 유의미한 건 극성기'], ['풀과학', '트헌, 카구야 양면, 눈물 드랍업 등을 둘둘한 드랍률 풀세팅을 칭하는 말'], ['버프단', '고전장과 상관없이 공단 버프를 받는 용도만 있는 단'], ['A클단', '고전장 A조를 목표로 달리는 단'], ['저공단', '고전장 A조 전승을 목표로 하되 달리는 타이밍에 제한을 두는 방침이 있는 단'], ['바보', '벨제바브']])
      await expect(row(t).locator('.gl-desc')).toHaveText(text);
    await expect(row('바보').locator('.gl-kind')).toHaveText('캐릭터');
    // 1.33.0 (user's request): crew words are 인게임, 과학 in the user's words, 레페 / 그페 / 기간제 all show the single draw ticket
    for (const t of ['버프단', 'A클단', '저공단']) await expect(row(t).locator('.gl-kind')).toHaveText('인게임');
    await expect(row('과학').locator('.gl-desc')).toHaveText('천장 쳤는데 나오면 과학임'); // 1.35.0 wording
    for (const t of ['레페', '그페', '기간제']) assert.equal(await row(t).locator('.gl-icon img').getAttribute('src'), 'img/gacha/ticket-1.webp', t + ' icon');
    await expect(row('장군').locator('.gl-aka')).toHaveText('신석');
    // 1.34.0 (user's wording): new words and 노루 / 리세계 / 장군 as given; sub-words under 서프 / 페스 / 스좆
    for (const [t, text] of [['노루', '고전장 안 달리고 쉬면 노루임'], ['리세계', '13년 차 게임의 스타트라인. 보통 20~30만 원'], ['룰렛', '12월과 주년에만 진행하는 무료 가챠 이벤트. 매일 룰렛을 돌려 10~100연(최대 200연)을 받음'], ['갸오오', '4차 직업 베르세르크'], ['스좆', '주기적으로 파는 3150엔짜리 쓰알 확정 스타레전드 패키지. 내부 확률이 개별 최저 7%까지 떨어짐'], ['셀렉스좆', '스좆에서 구성품을 고를 수 있게 한 진화형 패키지'], ['한정서프', '주년에 파는 건 작년 캐릭터까지, 10월에 파는 건 재작년 캐릭터까지 고를 수 있는 한정 캐릭터 선택권. 중요도 매우 높음'], ['페스', '쓰알 확률이 6%로 늘어나고 신규 캐릭터와 한정 캐릭터가 나오는 가챠 기간. 이 시스템 때문에 통상 구간은 별 의미 없고 99%는 이때 사용해야 함'], ['장군', '옵티머스 시리즈로 분류되는 아그니스, 바루나 등의 소환석(=신석)을 메인으로 사용해 리미티드 무기 위주로 장판을 채우는 과금 유저용 편성. 들어가는 재화가 매우 많고, 어중간하게 따라가면 마찐이 더 강하거나 가성비로 이겨 먹기 때문에 게임에 익숙해지기 전까지는 건드리지 말 것']])
      await expect(row(t).locator('.gl-desc')).toHaveText(text);
    for (const [t, up] of [['한정서프', '서프'], ['레페', '페스'], ['그페', '페스'], ['셀렉스좆', '스좆']]) assert.equal(await row(t).getAttribute('data-up'), up, t + ' under ' + up);
    await expect(row('서프').locator('.gl-aka')).not.toContainText('한정서프');
    // 1.35.0 (user's request): the 편성 tag split into 무기 / 소환석; class words go to 캐릭터, the rest to 인게임
    for (const [t, k] of [['단구야', '소환석'], ['양면', '소환석'], ['마찐', '소환석'], ['장군', '소환석'], ['문어', '소환석'], ['각인석', '소환석'], ['○리진', '캐릭터'], ['갸오오', '캐릭터'], ['노버', '인게임'], ['장판', '무기'], ['수총', '무기'], ['절권', '무기'], ['배수', '무기']])
      await expect(row(t).locator('.gl-kind')).toHaveText(k);
    // 1.35.0: 마찐 / 장군 / 풀과학 are no longer sub-words; 통상 under 페스, 극기·극오·극파 (and 허사, 1.37.0) under 종말, 신기·신오·신파 under 파무
    for (const t of ['마찐', '장군', '풀과학']) assert.equal(await row(t).getAttribute('data-up'), null, t + ' is not a sub-word');
    for (const [t, up] of [['통상', '페스'], ['극기', '종말'], ['극오', '종말'], ['극파', '종말'], ['허사', '종말'], ['신기', '파무'], ['신오', '파무'], ['신파', '파무']]) assert.equal(await row(t).getAttribute('data-up'), up, t + ' under ' + up);
    for (const [t, text] of [['옹기봇', '콜로서스. 보통 화마찐 얘기'], ['장어', '리바이어던. 보통 수마찐 얘기'], ['문어', '바루나. 보통 수장군 얘기'], ['쁠알', '무기·소환석(+99)과 캐릭터(+300)에 바를 수 있는 스탯 아이템. 탈착 가능'], ['히히반지', '결혼반지'], ['옥수수', '메릿사벨'], ['암닭', '잔다르크(암)'], ['빡통', '베아트릭스'], ['각인석', '크레스트 시리즈로 분류되는 수르트, 용길공주 등의 소환석. 메인으로 쓰면 +1각인으로 시작하고, 콜 효과로 +1각인을 줌'], ['아키에스석', '아키에스 시리즈로 분류되는 로단, 바스테트 등의 소환석. 속성에 따라 서브 옵션으로 어빌·평타·오의(예정) 뎀증과 상한을 굉장히 파격적으로 뚫어줌'], ['절권', '레페캐릭터 라인하르자 무기'], ['악멸/시바활', '그페캐릭터 시바 무기']])
      await expect(row(t).locator('.gl-desc')).toHaveText(text);
    await expect(row('아키에스석').locator('.gl-aka')).toHaveText('로단석');
    // 1.37.0 (user): 고좆 / 노루 / 노루마 are 인게임 (talk about the game's event); weapon nicknames say whose weapon it is
    for (const t of ['고좆', '노루', '노루마']) await expect(row(t).locator('.gl-kind')).toHaveText('인게임');
    for (const [t, who] of [['메테라활(풍관파)', '메테라'], ['시저검', '시저'], ['유엘도(화관파)', '유엘'], ['쿠비라창', '쿠비라'], ['바알도', '바알'], ['라파엘권', '라파엘'], ['샤를검(풍레조)', '샤를'], ['멸진검', '무겐'], ['무겐활', '무겐'], ['클샤렘하프', '샬렘']]) { await expect(row(t).locator('.gl-desc')).toContainText(who); await expect(row(t).locator('.gl-kind')).toHaveText('무기'); }
    await expect(row('멸진검').locator('.gl-aka')).toHaveText('무겐검');
    // 1.39.0 (user): weapon words list the weapon's skills (icon + text, unlock level); 루미너스 at Lv250; not 종말 / 파무 / 루미
    const skills = t => row(t).locator('.gl-skill');
    for (const [t, n] of [['라파엘권', 3], ['샤를검(풍레조)', 2], ['메테라활(풍관파)', 3], ['유엘도(화관파)', 3], ['시저검', 3], ['발프검', 3], ['멸진검', 3], ['무겐활', 2], ['쿠비라창', 2], ['바알도', 3], ['클샤렘하프', 2], ['절권', 2], ['악멸/시바활', 2], ['페니팽이', 3], ['수총', 4], ['팡단검', 4]]) await expect(skills(t)).toHaveCount(n);
    for (const t of ['종말', '파무', '루미', '극기', '신기', '허사']) await expect(skills(t)).toHaveCount(0);
    await expect(skills('바알도')).toHaveText(['삼수(대) — 연속 공격 확률 대폭 상승', '기교(중) — 크리티컬 확률 상승', 'Lv120공인(소) — 공격력 소폭 상승']);
    await expect(skills('바알도').locator('.gl-sk-lv')).toHaveText(['Lv120']);
    for (const t of ['수총', '팡단검']) await expect(row(t).locator('.gl-desc')).toContainText('옵션은 Lv250 기준');
    await expect(skills('수총').nth(1)).toContainText('데미지 상한 4%');
    const skIcons = await page.locator('.gl-sk-ico').evaluateAll(a => Promise.all(a.map(i => { i.loading = 'eager'; return i.decode().then(() => i.naturalWidth, () => 0); })));
    assert.ok(skIcons.length >= 40 && skIcons.every(w => w === 64), 'every skill icon loads');
    assert.equal(await row('퐞').locator('.gl-icon img').getAttribute('src'), 'img/glossary/gbf-logo.webp');
    for (const t of ['서프', '한정서프']) await expect(row(t).locator('.gl-icon.gl-g-surprise')).toHaveText('SP');
    checks.push('용어집: weapon words list their skills with the skill icon (Lv250 for 루미너스), 샤를검, 퐞·서프 icons redone');
    // 1.40.0 (user): every limited weapon by its nickname, described "레페캐릭터 X 무기" / "그페캐릭터 X 무기"; bigger skill icons
    for (const [t, d] of [['미카권', '레페캐릭터 미카보시 무기'], ['월엔', '그페캐릭터 산달폰(토) 무기'], ['인경편', '그페캐릭터 브로디아 무기'], ['갈릴', '그페캐릭터 에우로페 무기'],
      ['아크', '레페캐릭터 노아 무기'], ['에덴', '그페캐릭터 루시오 무기'], ['절권', '레페캐릭터 라인하르자 무기'], ['악멸/시바활', '그페캐릭터 시바 무기'], ['유엘도(화관파)', '레페캐릭터 유엘'],
      ['라파엘권', '레페캐릭터 라파엘 무기'], ['샤를검(풍레조)', '그페캐릭터 샤를 무기'], ['페니팽이', '그페캐릭터 페니 무기'], ['케라쿠', '그페캐릭터 무겐 무기'], ['이드검', '레페캐릭터 이드 무기']]) {
      await expect(row(t).locator('.gl-desc')).toContainText(d);
      await expect(row(t).locator('.gl-kind')).toHaveText('무기');
    }
    await expect(row('월엔').locator('.gl-aka')).toContainText('월드엔드');
    await expect(page.locator('.gl-desc', { hasText: /리밋 캐릭터|리밋 샤를/ })).toHaveCount(0);
    const limited = await page.locator('.gl-row').evaluateAll(rows => rows.filter(r => /^(레페|그페)캐릭터 .+ 무기/.test(r.querySelector('.gl-desc').textContent)).length);
    assert.ok(limited >= 70, 'limited weapons listed: ' + limited);
    await expect(skills('월엔')).toHaveText(['기련(대) — 어빌리티 데미지 상한 대폭 상승과 어빌리티 데미지 보충', 'Lv150난무(소) — 공격력·트리플 어택 확률 소폭 상승']);
    assert.equal(await row('미카권').locator('.gl-icon img').getAttribute('src'), 'img/glossary/wp-1040621800.webp');
    const icoBox = await row('월엔').locator('.gl-sk-ico').first().boundingBox();
    assert.ok(icoBox.width >= 27 && icoBox.height >= 27, 'skill icons are 28px');
    // 1.42.0 (user): the community word is the headword, the official name follows; a weapon's own nickname carries its skill family in brackets
    for (const [t, aka] of [['뮤글', '뮤글레스'], ['사티피', '사티피케이트'], ['바브빠따', '바브 엘 만데브'], ['에페스(팡부스트)', '팡부'], ['포세창', '아틀란티스'],
      ['갈팽이(토레조)', '암박의 구장'], ['제타창(화부스트)', '오버라이드 · 화부'], ['야치마활(수부스트)', '루베우스 스티리아 · 수부'], ['사리엘도(암관파)', '익스큐셔너'],
      ['카구야단검(풍부스트)', '가구야지선자 · 풍부'], ['이위야단검(풍볼티지)', '겁풍의 익예'], ['수관파', '단죄의 여인'], ['미카권', '네뷸러 건틀릿'], ['월엔', '월드 엔드 · 월드엔드'],
      ['리치도끼(암볼티지)', '페인 앤드 스트레인'], ['유엘도(화관파)', '천년호지'], ['샤를검(풍레조)', '휘검 클라우 솔라스 티온'], ['휸숭이', '퓐프 · 휸후'], ['머장', '시에테'], ['바보', '벨제바브 · 바브']])
      await expect(row(t).locator('.gl-aka')).toHaveText(aka);
    await expect(row('부르트강').locator('.gl-aka')).toHaveCount(0);
    for (const gone of ['부랄', '불트강', '뮬그레스', '네뷸러 건틀릿', '퓐프', '시에테', '암박의 구장', '갈레온지팡이', '오로로도', '바자도끼', '산달검', '이치고', '라그나로크'])
      await expect(page.locator('.gl-term', { hasText: new RegExp(`^${gone}$`) })).toHaveCount(0);
    await expect(page.locator('.gl-aka-one', { hasText: /^(부랄|오로로도|바자도끼|갈레온지팡이|산달검|뮬그레스|쿠사바)$/ })).toHaveCount(0);
    for (const [t, forms] of [['부스트', '팡부'], ['관파', '화관파'], ['레조', '암레조'], ['볼티지', '팡볼티지']]) { await expect(row(t).locator('.gl-aka')).toContainText(forms); await expect(row(t).locator('.gl-kind')).toHaveText('무기'); }
    // 1.43.0 (user): more community names, the family in brackets where the weapon has one; 이쿠사바 has no other form
    for (const [t, aka] of [['란슬단검', '나이트 오브 아이스'], ['옥타도', '낙조도·운은'], ['이드검', '라그나로크'], ['바드라도끼', '보리심퇴'], ['금기사창', '세라스테스'], ['레이하프', '슈냐'],
      ['악멸/시바활', '악멸의 천둥'], ['운하일', '운 하일'], ['히토후리', '이치고히토후리'], ['바사라도(팡관파)', '천간지지도·술지위'], ['루오권(팡레조)', '위광의 역린'],
      ['유니하프(팡볼티지)', '하르모니아'], ['지크검', '헬덴휨네'], ['미카엘도끼(화볼티지)', '크림슨 스케일']]) await expect(row(t).locator('.gl-aka')).toHaveText(aka);
    await expect(row('이쿠사바').locator('.gl-aka')).toHaveCount(0);
    // 1.44.0 (user): more community names, 토속성 (element words 화·수·토·풍·광·암), 퍼시발, no 호기, 밤통, one tidy pass over the meanings
    for (const [t, aka] of [['리유니온', null], ['코스하프', '디아테시아'], ['드랑부랄', '블루 스피어'], ['가브단검(수볼티지)', '수천의 복음'], ['리치도끼(암볼티지)', '페인 앤드 스트레인'],
      ['나기나타', '야하타 나기나타'], ['화룡도끼', '염위의 익겸']]) { if (aka) await expect(row(t).locator('.gl-aka')).toHaveText(aka); else await expect(row(t).locator('.gl-aka')).toHaveCount(0); }
    for (const [t, d] of [['지크검', '레페캐릭터 지크프리트 무기 (토속성 검'], ['시발검(화레조)', '레페캐릭터 퍼시발 무기 (화속성 검'], ['월엔', '그페캐릭터 산달폰(토) 무기 (토속성 검'], ['팡속', '광속성. 팡전장']])
      await expect(row(t).locator('.gl-desc')).toContainText(d);
    await expect(row('밤통').locator('.gl-desc')).toHaveText('솔로모나스의 현자들의 원류인 엘밤통에서 따옴');
    // 1.46.0 (user): real wiki pictures — 밤통 = the Solomonis ring, 복지 = the raid assist popup
    for (const [t, icon] of [['밤통', 'solomonis-ring'], ['복지', 'raid-assist']]) assert.equal(await row(t).locator('.gl-icon img').getAttribute('src'), `img/glossary/${icon}.webp`);
    await expect(row('서불석').locator('.gl-kind')).toHaveText('소환석');
    await expect(row('퐞').locator('.gl-desc')).toContainText('그랑블루 판타지 → 푸른 좆 → 퐞');
    // 루미너스 at Lv250: every skill in its last form plus the 4th skill (Lv230); 수총's third skill no longer lowers multiattack
    await expect(skills('수총').nth(2)).toContainText('메인: 물 속성 아군 데미지 보충 10만·데미지 상한 10% 상승'); await expect(skills('수총').nth(2)).not.toContainText('연속 공격 확률');
    await expect(skills('수총').nth(3)).toContainText('200회 이상');
    await expect(skills('팡단검').nth(3)).toContainText('천벌');
    for (const t of ['수총', '팡단검']) await expect(row(t).locator('.gl-sk-lv')).toHaveText(['Lv150', 'Lv230']);
    // 1.48.0~1.49.1 (user): all 12 루미너스 weapons at Lv250 with community headwords & official names in aka, 가레온 spelling, and new terms
    for (const [t, aka] of [['개풍', '개풍절도'], ['히구', '히구라시'], ['흑칠', '흑칠태도'], ['흐룬팅', null], ['안드', '안드로메다'], ['무르시', '무르시엘라고'], ['롬페야', null], ['우라면(웃긴권)', '우라면금색지장'], ['키갈', '에레쉬키갈'], ['조시(멋진책)', '조시모스']]) {
      await expect(row(t).locator('.gl-desc')).toContainText('루미너스');
      await expect(row(t).locator('.gl-desc')).toContainText('옵션은 Lv250 기준');
      await expect(skills(t)).toHaveCount(4);
      await expect(row(t).locator('.gl-kind')).toHaveText('무기');
      if (aka) await expect(row(t).locator('.gl-aka')).toHaveText(aka); else await expect(row(t).locator('.gl-aka')).toHaveCount(0);
    }
    await expect(row('조시(멋진책)').locator('.gl-sk-lv')).toHaveText(['Lv150', 'Lv250']);
    await expect(row('갈팽이(토레조)').locator('.gl-desc')).toContainText('가레온');
    await expect(page.locator('.gl-desc', { hasText: '갈레온' })).toHaveCount(0);
    for (const t of ['영걸', '극의', '인계', '추격', '트제', '천사석', '육룡석', '룰렛', '겁쟁이', '상남자', '가챠핀(브레이크) 모드', '무크(브레이크킵) 모드', '슈퍼무크', '영웅', '쬐종', '○○베리', '투클라', '공방', '연전', '마운트', '디스펠가드', '반값', '풀체', '난격'])
      await expect(page.locator('.gl-term', { hasText: new RegExp(`^${t.replace(/[()]/g, "\\$&")}$`) })).toHaveCount(1);
    for (const t of ['겁쟁이', '상남자', '가챠핀(브레이크) 모드', '무크(브레이크킵) 모드', '슈퍼무크']) assert.equal(await row(t).getAttribute('data-up'), '룰렛', t + ' under 룰렛');
    await expect(row('극의').locator('.gl-desc')).toContainText('뎀증');
    await expect(row('육룡석').locator('.gl-desc')).toContainText('단면+육룡+2부스트');
    await expect(row('트제').locator('.gl-desc')).toContainText('스택을 12까지');
    await expect(row('단구야').locator('.gl-desc')).toContainText('드랍률');
    await expect(row('똥').locator('.gl-desc')).toContainText('드랍 재료');
    for (const gone of ['호기', '리유', '디아테시아', '야하타']) await expect(page.locator('.gl-term', { hasText: new RegExp(`^${gone}$`) })).toHaveCount(0);
    const descs = await page.locator('.gl-desc').allTextContents();
    assert.deepEqual(descs.filter(d => /\.$|(불|물|흙|바람|빛|어둠) 속성|퍼시벌|드랍율|세번째|나왔을때/.test(d)), [], 'every meaning reads alike');
    checks.push('용어집 1.44: 리유니온·코스하프·드랑부랄·가브단검(수볼티지)·리치도끼(암볼티지)·나기나타·화룡도끼; 토속성 etc.; 퍼시발; 호기 out; 밤통; meanings tidied (no closing period)');
    checks.push('용어집 1.43: 란슬단검·옥타도·이드검·바드라도끼·금기사창·레이하프·악멸/시바활·운하일·히토후리·바사라도(팡관파)·루오권(팡레조)·유니하프(팡볼티지)·지크검·미카엘도끼(화볼티지); 뮤글레스; 이쿠사바 no other form');
    checks.push('용어집 1.42: community word first, official name after (뮤글 · 뮬그레스, 갈팽이(토레조) · 암박의 구장, 카구야단검(풍부스트), 수관파 · 단죄의 여인); 레조·볼티지 rows; guessed names gone');
    checks.push('용어집: all limited weapons by nickname (미카권·월엔·인경편·갈릴·아크 …) with 레페/그페캐릭터 wording, weapon picture and skills; skill icons 28px');
    await expect(row('페니팽이').locator('.gl-desc')).toContainText('그페캐릭터 페니 무기');
    assert.equal(await page.locator('.gl-group', { has: row('레페') }).locator('.gl-cho').textContent(), 'ㅍ');
    await expect(row('엄마').locator('.gl-aka')).not.toContainText('엄마석');
    await expect(row('엄마').locator('.gl-desc')).not.toContainText('갤맘');
    await expect(row('자발').locator('.gl-aka')).toHaveCount(0);
    await expect(row('림○○').locator('.gl-aka')).toContainText('웨○○(웨딩)');
    assert.equal(await page.locator('.gl-group', { has: row('○○항') }).locator('.gl-cho').textContent(), 'ㅎ');
    await expect(row('히히').locator('.gl-desc')).toHaveText('히히이로카네. 최종 해방에 쓰는 재료. 특정 레이드의 보상으로 드물게 나옴');
    // 1.30.1 (user's rule): a word named after a weapon skill shows that skill's icon (not a weapon); a series word shows a real member
    for (const [term, icon] of [['관파', 'skill-impalement'], ['부스트', 'skill-optimus'], ['허사', 'chain-falsehood'], ['다마', 'damascus'], ['루미', 'rhomphaia'], ['팡단검', 'futsuno'], ['수총', 'hraesvelgr'], ['극기', 'pendulum-sagacity'], ['신기', 'anklet-ascendance'], ['배수', 'ws-backwater'], ['공각', 'awakening'], ['약사', 'bhaisa'], ['눈물', 'journey-drop'], ['휸숭이', 'fif'], ['트헌', 'treasure-hunt'], ['찰나', 'ws-moment'], ['노루', 'roe-deer'], ['똥', 'extinction-vestige'], ['리밋', 'series-grand'], ['림○○', 'series-grand'], ['버프단', 'crew'], ['A클단', 'crew'], ['저공단', 'crew'], ['○○항', 'status-atk-up'], ['돌', 'uncap'], ['종말', 'dark-opus'], ['메테라활(풍관파)', 'aetherial-maverick'], ['멸진검', 'extinction-blade'], ['신파', 'anklet-oblivion'], ['문어', 'varuna'], ['각인석', 'surtr'], ['아키에스석', 'lodern'], ['절권', 'fist-destruction'], ['악멸/시바활', 'purifying-thunderbolt'], ['발프검', 'orderbringer'], ['암닭', 'jeanne-dark'], ['옥수수', 'melissabelle'], ['빡통', 'beatrix'], ['히히반지', 'perpetuity-ring']])
      assert.equal(await row(term).locator('.gl-icon img').getAttribute('src'), `img/glossary/${icon}.webp`, term + ' icon');
    // 1.29.0 (user's rule): meanings say what a word means and how players see it — no "how people write it" notes or
    // title examples; every word carries a kind tag (무기 / 캐릭 / 레이드 …)
    const glNotes = await page.locator('.gl-desc').allTextContents();
    assert.deepEqual(glNotes.filter(d => /처럼(?! 생김)|제목|올라옴|자주 나옴|글이 많|"[^"]*" =/.test(d)), [], '용어집 meanings carry no usage notes');
    // 1.30.0 (user's rule): no opinion asides (사족) such as how people feel about it or predictions
    assert.deepEqual(glNotes.filter(d => /평이|평가|반응|원망|감탄|자랑거리|예상|경계|1순위|대표|욕과 칭찬|목소리/.test(d)), [], '용어집 meanings carry no asides');
    // 1.30.1 (user's rule): meanings use the players' game words (리미티드, 그랜드 페스, 신석/장군), not gbf.wiki's English-derived ones
    assert.deepEqual(glNotes.filter(d => /그랑데|옵티머스|Impalement|Deathstrike/.test(d) && !d.startsWith('옵티머스 시리즈로 분류되는')), [] /* 장군 is the user's own sentence (1.34.0) */, '용어집 meanings use players\' words');
    const kinds = await page.locator('.gl-row').evaluateAll(rows => rows.map(r => r.querySelector('.gl-kind')?.textContent || ''));
    const GL_TAGS = ['커뮤', '가챠', '인게임', '무기', '소환석', '캐릭터'];
    assert.ok(kinds.every(k => GL_TAGS.includes(k)), '용어집 tags: ' + kinds.join(','));
    assert.ok(GL_TAGS.every(t => kinds.filter(k => k === t).length >= 5), '용어집 every tag has words: ' + kinds.join(','));
    await expect(row('머장').locator('.gl-kind')).toHaveText('캐릭터');
    await page.locator('.gl-row img').evaluateAll(imgs => Promise.all(imgs.map(i => { i.loading = 'eager'; return i.decode().catch(() => null); })));
    assert.deepEqual(await page.locator('.gl-row img').evaluateAll(imgs => imgs.filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'))), [], '용어집 icons load');
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const spill = await page.locator('.gl-row').evaluateAll(rows => rows.filter(r => r.scrollWidth > r.clientWidth + 1 || r.querySelector('.gl-icon').getBoundingClientRect().width !== (r.matches('.gl-sub') ? 28 : 34)).map(r => r.textContent));
      assert.deepEqual(spill, [], `용어집 rows fit at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 400 });
    await page.locator('.rc-banner[data-target="rc-sec-glossary"]').evaluate(b => b.click());
    await page.waitForTimeout(700);
    assert.ok(await page.evaluate(() => { const c = document.getElementById('rc-sec-glossary').getBoundingClientRect(); const top = document.querySelector('.top').getBoundingClientRect().bottom; return c.top >= top - 1 && c.top < window.innerHeight; }), '용어집 section is scrolled into view');
    // 1.30.0 tag filter: 전체 + official tags + New (1.49.1 review filter, not an official tag) in one row on top.
    await expect(page.locator('.gl-tag-btn')).toHaveText(['전체', ...GL_TAGS, 'New']);
    await expect(page.locator('.gl-tag-btn[aria-pressed="true"]')).toHaveText(/^전체/);
    const bars = () => page.evaluate(() => ['.gl-tags', '.gl-search'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.height, r.width]; })
      .concat([...document.querySelectorAll('.gl-tag-btn')].map(b => b.getBoundingClientRect().width)));
    const glBars = await bars();
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 400 });
      const tops = await page.locator('.gl-tag-btn').evaluateAll(bs => new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size);
      assert.equal(tops, 1, `tag buttons sit on one row at ${width}px`);
      const out = await page.evaluate(() => { const w = document.querySelector('.gl-wrap').getBoundingClientRect();
        return [...document.querySelectorAll('.gl-tag-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.left < w.left - 1 || r.right > w.right + 1 || b.scrollWidth > b.clientWidth + 1; }).map(b => b.dataset.tag); });
      assert.deepEqual(out, [], `tag buttons fit inside the 용어집 at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 400 });
    for (const tag of GL_TAGS) {
      await page.locator('.gl-tag-btn', { hasText: tag }).click();
      const st = await page.evaluate(() => ({
        shown: [...document.querySelectorAll('.gl-row:not(.gl-ctx)')].filter(r => r.offsetParent).map(r => r.querySelector('.gl-kind').textContent),
        terms: [...document.querySelectorAll('.gl-row:not(.gl-sub):not(.gl-ctx)')].filter(r => r.offsetParent).map(r => r.querySelector('.gl-term').textContent),
        // 1.34.0: every shown sub-word still has its parent line above it; a faint parent line (.gl-ctx) only stands over shown sub-words
        loneOk: [...document.querySelectorAll('.gl-sub')].filter(r => r.offsetParent).every(r => { let p = r.previousElementSibling; while (p && p.classList.contains('gl-sub')) p = p.previousElementSibling; return p && p.offsetParent; })
          && [...document.querySelectorAll('.gl-ctx')].every(c => c.offsetParent && c.nextElementSibling?.classList.contains('gl-sub')),
        emptyShown: [...document.querySelectorAll('.gl-group')].filter(g => g.offsetParent && !g.querySelector('.gl-row:not([hidden])')).length,
        pressed: [...document.querySelectorAll('.gl-tag-btn[aria-pressed="true"]')].map(b => b.dataset.tag)
      }));
      assert.ok(st.shown.length === kinds.filter(k => k === tag).length && st.shown.every(k => k === tag), tag + ' filter shows only its words: ' + st.shown);
      assert.deepEqual(st.terms, [...st.terms].sort((a, b) => { const x = a.replace(/^○+/, ''), y = b.replace(/^○+/, ''); return x < y ? -1 : x > y ? 1 : 0; }), tag + ' filter keeps 가나다 order');
      assert.ok(!st.emptyShown && st.loneOk && st.pressed.join() === tag, tag + ' filter groups/buttons: ' + JSON.stringify(st));
      assert.deepEqual(await bars(), glBars, tag + ' filter keeps the button row still');
      if (tag === '캐릭터') assert.ok(await page.locator('.gl-row.gl-ctx').filter({ has: page.locator('.gl-term', { hasText: /^리밋$/ }) }).isVisible(), '리밋 stays as a faint line over 림○○'); // 1.37.0: 고좆 is 인게임 now, so its sub-words no longer need a faint parent there
    }
    // 1.49.1 New filter: shows only newly added terms (keeping their real official tag chips, never 'New'), keeps button row still
    await page.locator('.gl-tag-btn[data-tag="New"]').click();
    const newSt = await page.evaluate(() => ({
      count: [...document.querySelectorAll('.gl-row:not(.gl-ctx)')].filter(r => r.offsetParent).length,
      allMarked: [...document.querySelectorAll('.gl-row:not(.gl-ctx)')].filter(r => r.offsetParent).every(r => r.dataset.isNew === '1' && r.querySelector('.gl-kind').textContent !== 'New'),
      hasJoshi: [...document.querySelectorAll('.gl-row:not(.gl-ctx) .gl-term')].some(e => e.offsetParent && e.textContent === '조시(멋진책)')
    }));
    assert.ok(newSt.count === 34 && newSt.allMarked && newSt.hasJoshi, 'New filter shows only newly added terms with real tags: ' + JSON.stringify(newSt));
    assert.deepEqual(await bars(), glBars, 'New filter keeps the button row still');
    await page.setViewportSize({ width: 360, height: 760 });
    await page.locator('#rc-sec-glossary').evaluate(el => el.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(out, 'glossary-new.png') });
    await page.setViewportSize({ width: 360, height: 400 });
    await page.locator('.gl-tag-btn', { hasText: '전체' }).click();
    assert.equal(await page.locator('.gl-row:visible').count(), kinds.length, '전체 shows every word again');
    // 1.35.0 search box: matches the word, its other forms and meaning; consonant-only text matches first consonants;
    // a parent of a found sub-word stays as a faint line; nothing found → one "no word" line; the box and buttons stay put
    const visTerms = () => page.locator('.gl-row:visible:not(.gl-ctx) .gl-term').allTextContents();
    const ctxTerms = () => page.locator('.gl-row.gl-ctx:visible .gl-term').allTextContents();
    const box = page.locator('.gl-search');
    await box.fill('과학'); assert.deepEqual((await visTerms()).sort(), ['과학', '풀과학'], '과학 search');
    await box.fill('노루'); assert.deepEqual(await visTerms(), ['노루', '노루마'], '노루 search'); assert.deepEqual(await ctxTerms(), ['고좆'], '고좆 stays as a faint line');
    await box.fill('로단석'); assert.deepEqual(await visTerms(), ['아키에스석'], 'other-form search');
    await box.fill('암박의 구장'); assert.deepEqual(await visTerms(), ['갈팽이(토레조)'], 'the official name finds the community word');
    await box.fill('네뷸러'); assert.deepEqual(await visTerms(), ['미카권']);
    await box.fill('ㄱㅈ'); assert.ok((await visTerms()).includes('고좆') && !(await visTerms()).includes('과학'), 'consonant search: ' + await visTerms());
    await box.fill('시바'); await page.locator('.gl-tag-btn', { hasText: '소환석' }).click(); await expect(page.locator('.gl-empty')).toBeVisible();
    await page.locator('.gl-tag-btn', { hasText: '무기' }).click(); assert.deepEqual(await visTerms(), ['악멸/시바활'], 'search + tag');
    await expect(page.locator('.gl-empty')).toBeHidden();
    await box.fill('없는단어zz'); await expect(page.locator('.gl-empty')).toBeVisible(); assert.equal(await page.locator('.gl-group:visible').count(), 0);
    assert.deepEqual(await bars(), glBars, 'searching keeps the box and buttons still');
    await box.fill(''); await page.locator('.gl-tag-btn', { hasText: '전체' }).click();
    assert.equal(await page.locator('.gl-row:visible').count(), kinds.length, 'clearing the search shows every word again');
    assert.equal(await page.locator('.gl-group:visible').count(), await page.locator('.gl-group').count());
    await page.setViewportSize({ width: 360, height: 760 });
    await page.evaluate(() => window.scrollTo(0, 0));
  },

  async calc({ page, context, ready, checks, outside }) {
    await page.getByRole('tab', { name: '계산기' }).click();
    assert.deepEqual(await page.locator('#tab-gacha .calc-title').allInnerTexts(), ['가챠 계산기', '기교 계산기', '극성기 계산기', '고기 계산기']); // order: user, 1.72.0; 1.53.0 (user): all three in one tab
    // the ◆ beside each title became 보정석 / 극성핵 icons
    assert.deepEqual(await page.locator('#tab-gacha .calc-title img').evaluateAll(i => i.map(x => x.getAttribute('src'))),
      ['img/item-crystal.webp', 'img/item-crystal.webp', 'img/glossary/ws-tec.webp', 'img/glossary/ws-tec.webp', 'img/item-stellar.jpg', 'img/item-stellar.jpg', 'img/gw/g-meat.webp', 'img/gw/g-clump.webp']);
    assert.deepEqual(await page.locator('#calc-gacha .gc-card-head').allInnerTexts(), ['보유 연차', '획득 확률']);
    // banners from the fewest 보정석 up, 10연 티켓 (서프라이즈, shown as 보정석 3,000) always last
    assert.deepEqual(await page.locator('.gc-ev-name').allInnerTexts(), ['단챠', '신멸전', '월초 플래티넘', '프리미엄 프라이데이', '십천중전기', '시나복각', '사상강림', '시나리오', '고전장', '10연']); // first three added 2026-12-09
    assert.deepEqual(await page.locator('.gc-ev-amt').allInnerTexts(), ['300', '350', '500', '600', '1,250', '2,300', '3,900', '5,100', '16,600', '3,000']);
    assert.ok(await page.locator('.gc-ev-amt img').evaluateAll(i => i.every(x => x.getAttribute('src') === 'img/item-crystal.webp')), 'every amount has the 보정석 icon');
    assert.deepEqual(await page.locator('.gc-ev-more').allInnerTexts(), Array(10).fill('+1'));
    await settle(page, '.gc-ev-art, #calc-gacha .gc-hold img');
    assert.ok(await page.locator('.gc-ev-art').evaluateAll(imgs => imgs.length === 10 && imgs.every(i => i.complete && i.naturalWidth === 300 && i.naturalHeight === 110)), 'ten event banners load');
    assert.ok(await page.locator('#calc-gacha .gc-hold img').evaluateAll(imgs => imgs.length === 3 && imgs.every(i => i.complete && i.naturalWidth > 0)), '보정석 / 단챠 / 10연 icons load');
    const evTops = await page.locator('.gc-ev').evaluateAll(e => e.map(x => Math.round(x.getBoundingClientRect().top)));
    assert.ok(evTops.slice(0, 4).every(t => t === evTops[0]) && evTops[4] > evTops[0], 'four banners a row: ' + evTops);
    await expect(page.locator('#gcTotal')).toHaveText('0');
    // nothing held: the lines read plainly (1.21.0 showed "null" at their end)
    await expect(page.locator('#gcDetail')).toHaveText('보정석 : 0(0연)');
    await expect(page.locator('#gcTickets')).toHaveText('티켓 : 0(0연)');
    assert.ok(!/null|undefined|NaN/.test(await page.locator('#calc-gacha').innerText()), 'no null / NaN text');
    const gcBefore = await boxes(page, '.gc-card, #calc-gacha .gc-hold, .gc-ev, .gc-total, .gc-rate, .gc-odd, .gc-odds-foot');
    await page.fill('[data-key="crystals"]', '10000');
    await page.fill('[data-key="singles"]', '3');
    await page.fill('[data-key="tens"]', '2');
    await expect(page.locator('#gcTotal')).toHaveText('56'); // 10,000 / 300 = 33 + tickets 3 + 20
    // 보정석 : typed(+banners) = n(n연) with one decimal (rounded down); tickets counted as tickets (2026-12-08)
    await expect(page.locator('#gcDetail')).toHaveText('보정석 : 10,000(33.3연)');
    await expect(page.locator('#gcTickets')).toHaveText('티켓 : 23(23연)'); // tickets in draws: 단챠 3 + 10연 2 = 23
    await page.fill('[data-key="crystals"]', '10190');
    await expect(page.locator('#gcDetail')).toHaveText('보정석 : 10,190(33.9연)');
    await page.fill('[data-key="crystals"]', '10000');
    // 총 in the small label look, right before the number on the same line
    assert.ok(await page.locator('.gc-total-main').evaluate(m => { const l = m.querySelector('.gc-total-label'), n = m.querySelector('.gc-total-num'), a = l.getBoundingClientRect(), b = n.getBoundingClientRect(); const u = getComputedStyle(m.querySelector('.gc-total-unit')), ls = getComputedStyle(l); return l.textContent === '총' && b.left - a.right >= 0 && b.left - a.right < 8 && a.bottom > b.top + b.height / 2 && ls.fontSize === u.fontSize && ls.color === u.color && ls.fontWeight === u.fontWeight; }), '총 sits right before the number, styled like 연');
    // pressing a banner turns it on or off; only its +1 (top left) stacks it
    await page.locator('[data-ev="gw"]').click();
    await page.locator('[data-ev="story"]').click();
    await expect(page.locator('[data-ev="story"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#gcTotal')).toHaveText('128'); // 10,000 + 16,600 + 5,100 → 105 + 23
    await page.locator('.gc-ev.ev-story .gc-ev-more').click();
    await expect(page.locator('#gcTotal')).toHaveText('145');
    await expect(page.locator('#gcDetail')).toHaveText('보정석 : 10,000(+26,800) = 36,800(122.6연)');
    await page.locator('[data-ev="surprise"]').click();
    await expect(page.locator('#gcTotal')).toHaveText('155'); // 서프라이즈 티켓 = +10연 as a ticket
    await expect(page.locator('#gcTickets')).toHaveText('티켓 : 23(+10) = 33(33연)'); // the 10연 banner is +10
    // the banner amount looks like the typed number (1.24.0 drew it smaller and paler)
    assert.ok(await page.locator('#gcDetail, #gcTickets').evaluateAll(ls => ls.every(l => l.querySelector('small') === null)), 'banner amounts in the line style');
    await expect(page.locator('.gc-ev.ev-story .gc-ev-count')).toHaveText('×2');
    // ×n sits right after the +1, above the banner (not inside the clipped banner box)
    assert.ok(await page.locator('.gc-ev.ev-story').evaluate(e => {
      const more = e.querySelector('.gc-ev-more').getBoundingClientRect(), n = e.querySelector('.gc-ev-count').getBoundingClientRect(), add = e.querySelector('.gc-ev-add');
      return !add.contains(e.querySelector('.gc-ev-count')) && n.left >= more.right && n.left - more.right < 4 && Math.abs((n.top + n.bottom) / 2 - (more.top + more.bottom) / 2) < 2;
    }), '×2 right after +1');
    await expect(page.locator('.gc-ev.ev-gw .gc-ev-count')).toHaveText('');
    await page.locator('[data-ev="story"]').click(); // off, even when stacked
    await expect(page.locator('[data-ev="story"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#gcTotal')).toHaveText('121'); // 26,600 → 88 + 33
    await page.locator('.gc-ev.ev-story .gc-ev-more').click(); // +1 on an off banner turns it on once
    await expect(page.locator('#gcTotal')).toHaveText('138'); // 31,700 → 105 + 33
    await expect(page.locator('#gcSpark')).toHaveText('천장까지 162연');
    // 1.48.0 (user): banner-added draws fill in a different colour right after the blue typed-draws bar
    await page.waitForTimeout(260); // let the 0.2s bar width transition settle
    const sparkSegs = await page.locator('.gc-spark').evaluate(el => {
      const a = el.querySelector('.gc-spark-fill'), b = el.querySelector('.gc-spark-add');
      const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(), er = el.getBoundingClientRect();
      return {
        baseW: Math.round(ar.width), addW: Math.round(br.width),
        joined: Math.abs(br.left - ar.right) <= 1 && b.classList.contains('joined'),
        diffBg: getComputedStyle(a).backgroundImage !== getComputedStyle(b).backgroundImage,
        totalPct: Math.round((ar.width + br.width) / er.width * 100)
      };
    });
    assert.ok(sparkSegs.baseW > 0 && sparkSegs.addW > sparkSegs.baseW && sparkSegs.joined && sparkSegs.diffBg && Math.abs(sparkSegs.totalPct - 46) <= 2, 'two-colour spark bar: ' + JSON.stringify(sparkSegs));
    await page.locator('.gc-total').screenshot({ path: path.join(out, 'gacha-gauge.png') });
    // 획득 확률 stands alone: its own draw count (300 to start), not the draws held
    await expect(page.locator('[data-rate="fes"]')).toHaveAttribute('aria-pressed', 'true');
    assert.equal(await page.locator('[data-key="draws"]').inputValue(), '300');
    const odds = () => page.locator('.gc-odd-val').allInnerTexts();
    assert.deepEqual(await odds(), ['59.4%', '22.7%', '6.3%', '1.3%', '0.2%']);
    await expect(page.locator('#gcChanceMore')).toHaveText('50%까지 231연 · 90%까지 767연 · 평균 0.9장');
    await page.fill('[data-key="crystals"]', '20000');
    assert.deepEqual(await odds(), ['59.4%', '22.7%', '6.3%', '1.3%', '0.2%'], 'odds do not follow the draws held');
    await page.fill('[data-key="crystals"]', '10000');
    await page.locator('[data-rate="summer"]').click();
    await expect(page.locator('#gcAtLeast1')).toHaveText('77.8%');
    assert.deepEqual(await odds(), ['77.8%', '44.3%', '19.1%', '6.5%', '1.8%']);
    await page.locator('[data-rate="halloween"]').click();
    assert.deepEqual(await odds(), ['45.2%', '12.2%', '2.3%', '0.3%', '0.1% 미만']);
    await page.locator('[data-rate="stone"]').click();
    assert.deepEqual(await odds(), ['52.8%', '17.3%', '4%', '0.7%', '0.1%']);
    // rate cells: 페스, 수영복/소환석, 할로윈통합 0.2%, 서불석, 직접; ×2 in each preset's corner: ×2 → ×3 → none
    assert.deepEqual((await page.locator('.gc-rate-name').allInnerTexts()).map(t => t.replace(/\u200b|\n/g, '')), ['페스', '수영복/소환석', '할로윈통합', '서불석', '직접']);
    assert.deepEqual(await page.locator('.gc-rate-val').allInnerTexts().then(v => v.slice(0, 4)), ['0.3%', '0.5%', '0.2%', '0.25%']);
    const fesMult = page.locator('[data-mult="fes"]');
    // each rate sits in the middle of its cell, its ×2 right after it on the same line, inside the cell
    assert.ok(await page.locator('.gc-rate-row').evaluateAll(rows => rows.length === 4 && rows.every(r => {
      const v = r.querySelector('.gc-rate-val').getBoundingClientRect(), m = r.querySelector('.gc-mult').getBoundingClientRect(), c = r.closest('.gc-rate').getBoundingClientRect();
      return Math.abs((v.top + v.bottom) / 2 - (m.top + m.bottom) / 2) < 3 && m.left >= v.right - 1 && m.left - v.right < 5 && m.height >= 16 && parseFloat(getComputedStyle(r.querySelector('.gc-mult')).fontSize) >= 10
        && Math.abs((v.left + v.right) / 2 - (c.left + c.right) / 2) < 1.5 && m.right <= c.right - 1;
    })), '×2 beside each centred rate');
    await expect(fesMult).toHaveText('×2');
    await fesMult.click();
    await expect(page.locator('[data-rate="fes"]')).toHaveAttribute('aria-pressed', 'true'); // pressing ×2 also picks that rate
    await expect(fesMult).toHaveClass(/set/);
    await expect(page.locator('[data-val="fes"]')).toHaveText('0.6%');
    assert.deepEqual(await odds(), ['83.6%', '53.8%', '26.9%', '10.8%', '3.6%']);
    await fesMult.click();
    await expect(fesMult).toHaveText('×3');
    await expect(page.locator('[data-val="fes"]')).toHaveText('0.9%');
    assert.deepEqual(await odds(), ['93.4%', '75.3%', '50.7%', '28.6%', '13.6%']);
    await fesMult.click();
    await expect(fesMult).toHaveText('×2');
    await expect(fesMult).not.toHaveClass(/set/);
    assert.deepEqual(await odds(), ['59.4%', '22.7%', '6.3%', '1.3%', '0.2%']);
    await page.locator('[data-mult="summer"]').click(); // stays ×2 while another rate is in use
    await expect(page.locator('[data-val="summer"]')).toHaveText('1%');
    await page.fill('[data-key="customRate"]', '1');
    await expect(page.locator('.gc-custom')).toHaveClass(/on/);
    assert.deepEqual(await odds(), ['95.1%', '80.2%', '57.8%', '35.3%', '18.4%']);
    await page.fill('[data-key="customRate"]', 'abc');
    assert.deepEqual(await odds(), ['-', '-', '-', '-', '-']);
    await expect(page.locator('#gcChanceMore')).toHaveText('확률을 0~100 사이로 적어 주세요');
    // typed one key at a time: every key saves, and older save notices must not put old values back or drop the cursor
    await page.fill('[data-key="customRate"]', '');
    await page.locator('[data-key="customRate"]').pressSequentially('0.7');
    await page.waitForTimeout(300); // let the storage change notices of every key arrive
    assert.equal(await page.locator('[data-key="customRate"]').inputValue(), '0.7');
    assert.ok(await page.locator('[data-key="customRate"]').evaluate(e => e === document.activeElement), 'cursor stays in the field while typing');
    assert.deepEqual(await odds(), ['87.8%', '62.1%', '35%', '16.1%', '6.1%']);
    await page.fill('[data-key="draws"]', '100');
    assert.deepEqual(await odds(), ['50.5%', '15.5%', '3.4%', '0.6%', '0.1%']);
    const tabAll = await page.locator('#calc-gacha').innerText();
    assert.ok(!/확정 교환|천장으로/.test(tabAll), 'no "300연이면 천장으로" line');
    assert.deepEqual(await boxes(page, '.gc-card, #calc-gacha .gc-hold, .gc-ev, .gc-total, .gc-rate, .gc-odd, .gc-odds-foot'), gcBefore, 'gacha calculator layout moved');
    await page.reload(); await ready();
    await expect(page.locator('#gcTotal')).toHaveText('138');
    assert.equal(await page.locator('[data-key="customRate"]').inputValue(), '0.7');
    assert.equal(await page.locator('[data-key="draws"]').inputValue(), '100');
    await expect(page.locator('#gcAtLeast1')).toHaveText('50.5%');
    await expect(page.locator('[data-mult="summer"]')).toHaveText('×2'); // rate-up remembered
    await expect(page.locator('[data-ev="gw"]')).toHaveAttribute('aria-pressed', 'true');
    for (const width of [300, 360, 420, 480, 520, 760]) {
      await page.setViewportSize({ width, height: 760 });
      const cut = await page.locator('.gc-total-line, .gc-odds-foot, .gc-odd, .gc-rate, .gc-rate-name, .gc-rate-row, #calc-gacha .gc-hold-name').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
      assert.deepEqual(cut, [], `gacha lines fit at ${width}px`);
      const tags = await page.locator('.gc-ev').evaluateAll(evs => evs.filter(e => { const b = e.querySelector('.gc-ev-add').getBoundingClientRect(), t = e.querySelector('.gc-ev-tag').getBoundingClientRect(); return t.left < b.left || Math.abs(b.right - 1 - t.right) > 2 || Math.abs(b.bottom - 1 - t.bottom) > 2 || t.height > b.height / 2; }).map(e => e.textContent));
      assert.deepEqual(tags, [], `banner name and amount sit in the lower right corner, on one line, at ${width}px`);
      const rateOut = await page.locator('.gc-rate-row').evaluateAll(rows => rows.filter(r => {
        const v = r.querySelector('.gc-rate-val').getBoundingClientRect(), m = r.querySelector('.gc-mult').getBoundingClientRect(), c = r.closest('.gc-rate').getBoundingClientRect();
        return m.right > c.right - 1 || Math.abs((v.left + v.right) / 2 - (c.left + c.right) / 2) > 1.5 || parseFloat(getComputedStyle(r.querySelector('.gc-rate-val')).fontSize) < 11;
      }).map(r => r.textContent));
      assert.deepEqual(rateOut, [], `rates centred with the ×2 inside the cell, readable, at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    await page.screenshot({ path: path.join(out, 'gacha.png'), fullPage: true });
    const clear = page.locator('.gc-clear');
    await expect(clear).toHaveText('비우기');
    // 1.59.2 (user): the last cell of the event banners; 1.63.0 (user): exactly as big as one banner; the confirm text fits too and moves nothing
    for (const width of [300, 360, 480, 360]) {
      await page.setViewportSize({ width, height: 760 });
      const at = await page.evaluate(() => { const c = document.querySelector('.gc-events').lastElementChild, p = c.previousElementSibling, a = c.getBoundingClientRect(), b = p.getBoundingClientRect(), t = c.textContent; c.textContent = '한 번 더'; const fit = c.scrollWidth <= c.clientWidth, same = c.getBoundingClientRect().height === a.height; c.textContent = t; return { last: c.matches('.gc-clear'), row: Math.abs(a.top - b.top) < 1 && Math.abs(a.height - b.height) < 1, right: a.left > b.right, one: Math.abs(a.width - b.width) < 1, fit, same }; });
      assert.ok(Object.values(at).every(Boolean), width + ' ' + JSON.stringify(at));
    }
    await clear.click(); await expect(clear).toHaveText('한 번 더'); await clear.click();
    await expect(page.locator('#gcTotal')).toHaveText('0');
    await expect(page.locator('[data-rate="fes"]')).toHaveAttribute('aria-pressed', 'true');
    assert.equal(await page.locator('[data-key="draws"]').inputValue(), '300');
    await expect(page.locator('[data-mult="summer"]')).not.toHaveClass(/set/);
    checks.push('가챠 계산기: 보정석·단챠·10연 → 56연; banners from the fewest 보정석 up with 10연 (보정석 3,000) last, 4 a row; a banner press turns it on/off, only +1 stacks (×2 badge); 획득 확률 has its own draw count: 0.3%·300연 = 59.4 / 22.7 / 6.3 / 1.3 / 0.2% for 1~5장 이상, 수영복/소환석, 할로윈통합 0.2%, 서불석, typed rates; ×2 → ×3 → none per rate; typing keeps the cursor; nothing moves; remembered; fits at 300/360/480px; title icons; clear button');

    // 1.70.0 (user) 기교 계산기: a party row for the auras and a table for the skills; picks change colours and text only, all remembered
    {
      const tq = page.locator('#calc-tec'), skill = id => tq.locator(`[data-skill="${id}"]`), rate = page.locator('#tqRate'), auras = page.locator('#tqAuras');
      const press = async (key, v) => tq.locator(`[data-${key}="${v}"]`).click();
      const slot = key => tq.locator(`.tc-slot[data-key="${key}"]`), pop = tq.locator('.tc-pop'), name = key => slot(key).locator('.tc-slot-name');
      const choose = async (key, v) => { await slot(key).click(); await pop.locator(`[data-v="${v}"]`).click(); await expect(pop).toHaveCount(0); };
      await settle(page, '#calc-tec img');
      assert.ok(await tq.locator('img').evaluateAll(i => i.length === 22 && i.every(x => x.naturalWidth > 0)), 'summon and skill pictures load'); // 2 in the title, 5 slots, 15 rows
      assert.equal(await tq.locator('input').count(), 0, 'nothing to type');
      assert.ok(!/SL10|SL25|세피라|금기/.test(await tq.innerText()), 'SL15 / SL20 only, no 세피라');
      await expect(rate).toHaveText('0%');
      await expect(auras).toHaveText('장군 340%'); // 장군 170 on both sides to begin with
      await expect(tq.locator('.tc-slot-cap')).toHaveText(['내 소환석', '친구 소환석', '서브', '부스트', '서폿']);
      await expect(tq.locator('.tc-slot-name')).toHaveText(['장군 250', '장군 250', '육룡석', 'X', '천사']);
      // 1.72.0 (user): plate with the 12 weapons → 가호 → the skill table, and the aura line says whether 관파 works (280%)
      const pierce = page.locator('#tqPierce');
      await expect(tq.locator('.tq-pick')).toHaveText(['장군', '마그나', '금주', 'SL15', 'SL20']);
      assert.deepEqual(await tq.evaluate(e => [...e.children].slice(1, 4).map(c => c.matches('.tq-top') ? [...c.children].map(k => k.className).join() : (c.querySelector('.gc-card-head > span') || c.querySelector('.gc-card-head')).textContent)), ['tq-result,tq-weapons', '가호', '스킬 고르기']);
      await expect(tq.locator('.tc-total')).toHaveText('장군 340% [관파 적용중]');
      // the sizes older versions kept: 160 stays 160, everything else becomes the one that is left
      assert.deepEqual(await page.evaluate(() => { const n = GBF_TEC.normalize({ mine: { kind: 'optimus', up: 2 }, friend: { kind: 'magna', up: 0 }, sub: { optimus: 1, magna: -1 }, boost: { optimus: 9, magna: 2 }, picks: [{ id: 'ws-tec', sl: 10 }] }); return [n.mine, n.friend, n.sub, n.boost, n.picks, GBF_TEC.normalize({ mine: { kind: 'odious', up: 1 } }).mine, GBF_TEC.normalize({ mine: { kind: null, up: 0 }, sub: { optimus: -1, magna: -1 } }).mine, GBF_TEC.normalize(GBF_TEC.normalize({ mine: 'odious180', sub: true })).sub]; }),
        ['optimus160', 'magna170', true, { optimus: 0, magna: 2 }, [], 'odious150', null, true]);
      const watch = '#calc-tec .calc-title, #calc-tec .gc-card, #calc-tec .tc-slot, #calc-tec .tc-slot-frame, .tq-stack, .tq-pick, .tq-cell, .tq-row, #calc-trehun-sec';
      // the plate is sticky, so its parts are measured from its own corner
      const plate = () => page.locator('.tq-top').evaluate(b => { const o = b.getBoundingClientRect(); return [b, ...b.querySelectorAll('.tq-result, .tq-main, .tq-gain, .tq-bar, .tq-weapons, .tq-slot, .tq-clear')].map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height].map(Math.round).join(','); }); });
      const before = await boxes(page, watch), plateBefore = await plate();
      await expect(skill('ws-tec')).toHaveText('44');
      for (const id of ['sk-tec-3-3-2', 'ws-tec']) await skill(id).click();
      await expect(rate).toHaveText('96.8%');
      await expect(page.locator('#tqMore')).toHaveText('합계 96.8% (3.2% 부족)');
      await expect(page.locator('#tqDamage')).toHaveText('발동 시 +50%평균 +48.4%');
      // the picker: exactly these summons and X, floating over the page
      await slot('mine').click();
      await expect(pop.locator('.tc-opt')).toHaveText(['장군 250170%', '장군 230160%', '금주 5돌180%', '금주 4돌150%', '마그나170%', 'X']);
      assert.deepEqual(await boxes(page, watch), before, 'the picker moves nothing');
      await page.keyboard.press('Escape'); await expect(pop).toHaveCount(0);
      // 육룡석 +40, boost ×2 (+60), angel support (+20)
      await slot('sub').click(); await expect(auras).toHaveText('장군 380%');
      await choose('boost', 2); await expect(auras).toHaveText('장군 440%');
      await slot('angel').click(); await expect(auras).toHaveText('장군 460%');
      await expect(page.locator('#tqMore')).toHaveText('합계 123.2% (23.2% 초과)');
      await expect(page.locator('#tqDamage')).toHaveText('발동 시 +61.6%평균 +61.6%');
      for (const id of ['sub', 'angel']) { await slot(id).click(); await expect(slot(id)).toHaveAttribute('aria-pressed', 'false'); }
      await choose('boost', 0); await expect(auras).toHaveText('장군 340%');
      await press('sl', 20); // no SL20 for II skills
      await expect(skill('sk-tec-3-3-2')).toBeDisabled();
      await expect(skill('ws-tec').locator('span')).toHaveText('48.4');
      await press('sl', 15);
      // changing my summon takes the friend's with it (장군 × 2 → 마그나 × 2) and opens its table; the extras become the 마그나 ones
      await choose('mine', 'magna170');
      await expect(auras).toHaveText('마그나 340%');
      await expect(name('friend')).toHaveText('마그나'); await expect(name('sub')).toHaveText('쐐기');
      await expect(tq.locator('[data-frame="magna"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(skill('ws-tec')).toBeHidden();
      await slot('sub').click(); await expect(auras).toHaveText('마그나 370%'); await slot('sub').click();
      await choose('boost', 5); await expect(auras).toHaveText('마그나 440%');
      // the friend's alone: two kinds at once
      await choose('friend', 'optimus160');
      await expect(auras).toHaveText('장군 160% · 마그나 270%');
      await expect(pierce).toHaveText('[관파 미적용]'); // 430% together, but no kind reaches 280% alone
      await skill('sk-moment-m-1').click();
      await expect(page.locator('#tqMore')).toHaveText(/^합계 81\.3%/); // 31.2 + 26 + 24.05
      await tq.locator('.tq-slot.on').first().click(); // pressing a picked slot takes it out
      await expect(tq.locator('.tq-slot.on')).toHaveCount(2);
      for (let i = 0; i < 11; i++) await skill('sk-moment-m-1').click();
      await expect(tq.locator('.tq-slot.on')).toHaveCount(12);
      await expect(skill('sk-moment-m-1').locator('i')).toHaveText('11');
      // 금주 on both sides: nothing else raises it
      await choose('mine', 'odious180'); await choose('friend', 'odious180');
      await expect(auras).toHaveText('금주 360%');
      for (const id of ['sub', 'boost', 'angel']) await expect(slot(id)).toBeDisabled();
      await choose('friend', 'odious150'); await expect(auras).toHaveText('금주 330%'); await expect(name('friend')).toHaveText('금주 4돌');
      await choose('friend', 'none'); await expect(pierce).toHaveText('[관파 미적용]'); await expect(auras).toHaveText('금주 180%');
      await choose('friend', 'magna170'); await expect(auras).toHaveText('마그나 270% · 금주 180%');
      assert.deepEqual(await boxes(page, watch), before, '기교 계산기 moved');
      assert.deepEqual(await plate(), plateBefore, '기교 계산기 result plate changed size');
      await page.reload(); await ready();
      await expect(tq.locator('.tq-slot.on')).toHaveCount(12);
      await expect(auras).toHaveText('마그나 270% · 금주 180%');
      await expect(tq.locator('[data-frame="odious"]')).toHaveAttribute('aria-pressed', 'true');
      for (const id of ['sub', 'angel']) await slot(id).click(); // everything on: the longest numbers
      for (const mine of ['odious180', 'magna170', 'optimus170']) {
        await choose('mine', mine);
        for (const width of [300, 360, 420, 480, 760]) {
          await page.setViewportSize({ width, height: 760 });
          const cut = await tq.locator('.tc-card-head, .tq-main, .tq-label, .tq-num, .tq-gain, .tq-gain span, .mult-text, .tc-card-head span, .tc-slot, .tc-slot-cap, .tc-slot-name, .tq-slot, .tq-slot b, .tq-pick, .tq-table:not(.off) .tq-cell span, .tq-row-name, .tq-row-name span, .tq-head span, .tq-clear').evaluateAll(els => els.filter(e => {
            const p = e.parentElement.getBoundingClientRect(), r = e.getBoundingClientRect();
            return e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || r.right > p.right + 1 || r.left < p.left - 1;
          }).map(e => e.className + ':' + e.textContent));
          assert.deepEqual(cut, [], `기교 계산기 (${mine}) fits at ${width}px`);
          if (process.env.TEC_SHOTS) await tq.screenshot({ path: path.join(process.env.TEC_SHOTS, `tec-${mine}-${width}.png`) });
        }
      }
      await page.setViewportSize({ width: 360, height: 760 });
      assert.ok(!/null|undefined|NaN/.test(await tq.innerText()), 'no null / NaN text');
      await tq.screenshot({ path: path.join(out, 'tec.png') });
      if (process.env.TEC_SHOTS) { await slot('mine').click(); await tq.screenshot({ path: path.join(process.env.TEC_SHOTS, 'tec-pop.png') }); await page.keyboard.press('Escape'); }
      // the weapons stay on screen while a skill is picked from the bottom row; in a low window only the plate does
      const over = () => page.evaluate(() => { document.querySelector('.tq-table:not(.off) .tq-row:last-child').scrollIntoView({ block: 'end' }); const top = document.querySelector('.top').getBoundingClientRect().bottom, r = q => document.querySelector(q).getBoundingClientRect(); return [r('.tq-result').top >= top - 1, r('.tq-weapons').top >= top - 1, r('.tq-weapons').bottom < r('.tq-table:not(.off) .tq-row:last-child').top]; });
      assert.deepEqual(await over(), [true, true, true], 'picked weapons stay in view');
      await page.setViewportSize({ width: 360, height: 560 }); assert.deepEqual((await over()).slice(0, 2), [true, false], 'low window: only the plate stays');
      await page.setViewportSize({ width: 360, height: 760 });
      const wipe = tq.locator('.tq-clear');
      await wipe.click(); await expect(wipe).toHaveText('한 번 더'); await wipe.click();
      await expect(tq.locator('.tq-slot.on')).toHaveCount(0);
      await expect(tq.locator('.tq-clear')).toHaveText('비우기');
      checks.push('기교 계산기: 편성 칸 5개(장군 250·230 / 금주 5돌·4돌 / 마그나, 육룡석 40·쐐기 30, 부스트, 천사)로 가호 합산, 장군 340% × 기교 II + 기교(대) = 96.8%; 내 소환석을 바꾸면 친구·스킬 표가 따라감, SL15·20만, 12개까지, 옛 저장값 변환, 280%부터 [관파 적용중], 저장됨, 안 움직임, 300~760px');
    }

    // 1.53.0 (user): two buttons at the bottom of 고전장 open 고기 / 극성기 계산기 in the 계산기 tab
    for (const [name, id] of [['고기 계산기', 'calc-meat'], ['극성기 계산기', 'calc-trehun-sec']]) {
      await page.getByRole('tab', { name: '고전장' }).click();
      assert.ok(await page.evaluate(() => document.querySelector('#gw-main').lastElementChild.matches('.gw-jumps')), 'the buttons end the 고전장 tab');
      await page.getByRole('button', { name, exact: true }).click();
      await expect(page.locator('#tab-gacha')).toBeVisible();
      await expect(page.locator('.tile-gacha')).toHaveAttribute('aria-selected', 'true');
      const at = await page.evaluate(i => [document.getElementById(i).getBoundingClientRect().top, document.querySelector('.top').getBoundingClientRect().bottom, innerHeight, scrollY + innerHeight >= document.documentElement.scrollHeight - 1], id);
      assert.ok(at[0] >= at[1] && (at[0] <= at[1] + 20 || at[3] && at[0] < at[2] / 2), `${name} button lands on its title: ${at}`);
    }
    await page.waitForTimeout(150); // let the fragment text settle its size
    await expect(page.locator('#resItem')).toHaveText('0.359%');
    await expect(page.locator('#resItemRuns')).toHaveText('평균 278.5회에 1개');
    // 1.38.0: laid out like the game's party screen — a 고전장 strip, four buff cards and party slots; a card or slot opens a
    // small picker under it that floats over the page (1.36 tiles were too big, 1.37 looked like the old form: user)
    const slotEl = key => page.locator(`#calc-trehun .tc-slot[data-key="${key}"]`);
    const buffEl = key => page.locator(`#calc-trehun .tc-buff[data-key="${key}"]`);
    const popEl = page.locator('#calc-trehun .tc-pop');
    const choose = async (anchor, v) => { await anchor.click(); await popEl.locator(`.tc-opt[data-v="${v}"]`).first().click(); };
    const optTexts = async anchor => { await anchor.click(); const r = [await popEl.locator('.tc-opt-main').allTextContents(), await popEl.locator('.tc-opt').evaluateAll(o => o.map(x => x.querySelector('.tc-opt-sub')?.textContent || ''))]; await page.keyboard.press('Escape'); return r; };
    assert.equal(await page.locator('#calc-trehun select, #calc-trehun .tc-tile, #calc-trehun .tc-step').count(), 0, 'no drop-downs, tiles or steppers left');
    await expect(page.locator('#calc-trehun .tc-buff-val')).toHaveText(['X', 'Lv4 · 10%', '풍향계 20%', 'X']);
    await expect(page.locator('#calc-trehun .tc-buff-name')).toHaveText(['트헌', '물방울', '단버프', '아티팩트']);
    await expect(page.locator('#calc-trehun .tc-slot-cap')).toHaveText(['메인 무기', '소환석', '프렌석', '엣셀', '캐릭터', '기타', '기타']);
    await expect(page.locator('#calc-trehun .tc-slot-name')).toHaveText(['X', '카구야 4돌', '카구야 4돌', '최종 엣셀', 'X', 'D-비이', '리베르']);
    await expect(page.locator('#calc-trehun .tc-hell[aria-pressed="true"]')).toHaveText('90헬2%');
    assert.equal(await page.locator('[data-key="itemBase"]').count(), 0);
    assert.deepEqual(await page.locator('#calc-trehun .tc-hell').evaluateAll(b => b.map(x => x.title)), ['90헬 상자 2%', '95헬 상자 2.5%', '100헬 상자 3%', '150헬 상자 3.5%', '200헬 상자 4%', '250헬 상자 4.5%']);
    const tabText = await page.locator('#calc-trehun').innerText();
    assert.ok(!/×|1개 이상|에셀|크루|트헌 계산기|트레저 헌트|단 서포트|친구 소환석|없음|이벤트|개\)|미닉 |D비이/.test(tabText.replace(/엣셀/g, '')), 'no formula, chance line or old wording');
    assert.deepEqual(await optTexts(slotEl('weapon')), [['X', '셉티안 버너', '스노우플레이크', '올리버', '다마스커스 나이프'], ['', '2%', '2%', '5%', '10%']]);
    assert.deepEqual(await optTexts(slotEl('friendStone')), [['X', '노비요 4돌', '화이트 래빗 3돌', '블랙 래빗 3돌', '갓 래빗', '카구야 노돌', '카구야 3돌', '카구야 4돌'], ['', '15%', '15%', '15%', '20%', '20%', '25%', '30%']]);
    assert.deepEqual(await optTexts(slotEl('chara')), [['X', 'SR 리처드', '미믹베리'], ['', '1%', '3%']]); // 1.37.0: SR 리처드 (user)
    assert.deepEqual(await optTexts(buffEl('trehun')), [['X', 'Lv1', 'Lv2', 'Lv3', 'Lv4', 'Lv5', 'Lv6', 'Lv7', 'Lv8', 'Lv9', 'Lv10'], ['', '20%', '22%', '24%', '26%', '28%', '31%', '35%', '40%', '50%', '70%']]);
    await expect(popEl).toHaveCount(0);
    const slotPic = key => slotEl(key).locator('.tc-slot-pic img').getAttribute('src').catch(() => null);
    assert.equal(await slotPic('essel'), 'img/party/p-essel.webp');
    assert.equal(await slotPic('myStone'), 'img/party/p-kaguya.webp');
    assert.equal(await slotEl('weapon').locator('img').count(), 0);
    checks.push('Party: picture slots (엣셀, 카구야, 다마스커스, 미믹베리…) open a picker with pictures and %; stone list is 노비요 4돌 → 래빗 → 갓 래빗 → 카구야 노돌/3돌/4돌; SR 리처드');
    await expect(page.locator('#calc-trehun .res-top')).toHaveText('평균 278.5회에 1개(드롭률 0.359%)');
    assert.equal(await page.locator('#resBox').count(), 0, 'no box rate');
    const sizes = await page.locator('#calc-trehun .res-top').evaluate(e => [parseFloat(getComputedStyle(e.querySelector('.res-big')).fontSize), parseFloat(getComputedStyle(e.querySelector('.res-rate')).fontSize)]);
    assert.ok(sizes[0] > sizes[1] + 4, 'average runs are larger than the drop rate');
    await expect(page.locator('#calc-trehun .tc-card-head')).toHaveText(['퀘스트·버프', '파티합계 +70%']);
    await expect(page.locator('.shard-info')).toHaveText('은 기본 60개 / 고전장 박스 50개 / 갈갈하면 15개를 얻어요.최종 45개 + 쬐종 80개 + 각성 170개 = 총합 295개가 필요해요.');
    await expect(page.locator('.shard-info p').first().locator('img.shard-ico')).toHaveCount(1);
    await expect(page.locator('.shard-info .em')).toHaveCount(7);
    checks.push('극성기 계산기: defaults 물방울 Lv4 · 최종 엣셀 · 카구야 4돌 ×2 give 0.359% (avg 278.5 runs); only 90~250헬 box choices; no item-rate box, formula or chance line');

    const watchCalc = '.result, .tc-card, .tc-strip, .tc-hell, .tc-buff, .tc-slot, .tc-slot-frame';
    const rowsBefore = await boxes(page, watchCalc);
    await choose(buffEl('trehun'), 10);
    await expect(popEl).toHaveCount(0);
    await expect(buffEl('trehun').locator('.tc-buff-val')).toHaveText('Lv10 · 70%');
    await expect(page.locator('#resItem')).toHaveText('0.48%');
    await expect(page.locator('#resTotal')).toHaveText('드롭 배율 381.48% → 300% (81.48% 초과)');
    await page.locator('#calc-trehun .tc-hell[data-v="4.5"]').click();
    await expect(page.locator('#resItem')).toHaveText('1.08%');
    await choose(slotEl('weapon'), 'damascus');
    assert.equal(await slotPic('weapon'), 'img/party/p-damascus.webp');
    await expect(slotEl('weapon').locator('.tc-slot-pct')).toHaveText('10%');
    await expect(page.locator('#calc-trehun .tc-total')).toHaveText('합계 +80%');
    await buffEl('tears').click();
    await popEl.locator('.tc-opt', { hasText: '2배' }).click();
    await expect(popEl).toHaveCount(1); // 배율 keeps the picker open
    await expect(popEl.locator('.tc-opt[aria-pressed="true"]')).toHaveText(['Lv420%', '2배']);
    await page.keyboard.press('Escape');
    await expect(popEl).toHaveCount(0);
    await expect(buffEl('tears').locator('.tc-buff-val')).toHaveText('Lv4 · 20% (2배)');
    await choose(slotEl('chara'), 'richard');
    assert.equal(await slotPic('chara'), 'img/party/p-richard.webp');
    assert.deepEqual(await slotEl('chara').locator('.tc-slot-pic img').evaluate(i => [i.naturalWidth, i.naturalHeight]), [48, 48], 'SR 리처드 picture is a 48px square like the others');
    await choose(slotEl('chara'), 'minic');
    await buffEl('crew').click(); await expect(popEl).toHaveCount(1);
    await page.locator('#calc-trehun-sec .calc-title').click(); // a press outside closes the picker
    await expect(popEl).toHaveCount(0);
    assert.deepEqual(await boxes(page, watchCalc), rowsBefore, 'calculator layout moved');
    await choose(slotEl('weapon'), 'none'); await buffEl('tears').click(); await popEl.locator('.tc-opt', { hasText: '기본' }).click(); await page.keyboard.press('Escape');
    checks.push('Changing values updates the result (트헌 Lv10 → 0.48% at the 300% cap, shown as 381.48% → 300% (81.48% over), 250헬 → 1.08%) and the 파티 total; pickers float and close on a pick, outside press or Escape; nothing moves');

    await slotEl('dbee').click();
    await page.reload(); await ready();
    await expect(page.locator('#tab-gacha')).toBeVisible();
    await expect(page.locator('#calc-trehun .tc-hell[aria-pressed="true"]')).toHaveText('250헬4.5%');
    await expect(slotEl('chara').locator('.tc-slot-name')).toHaveText('미믹베리');
    await expect(buffEl('trehun').locator('.tc-buff-val')).toHaveText('Lv10 · 70%');
    assert.equal(await slotEl('dbee').getAttribute('aria-pressed'), 'true');
    checks.push('Calculator values and the open tab are remembered after reopening');
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const cut = await page.locator('#calc-trehun .tc-buff-val, #calc-trehun .tc-slot-name, #calc-trehun .tc-hell-name, #calc-trehun .tc-buff-name').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
      assert.deepEqual(cut, [], `극성기 계산기 cards and slots show their text in full at ${width}px`);
      await slotEl('myStone').click();
      const popOk = await popEl.evaluate(p => { const h = p.parentElement.getBoundingClientRect(), r = p.getBoundingClientRect(); return { inside: r.left >= h.left - 0.5 && r.right <= h.right + 0.5, cut: [...p.querySelectorAll('.tc-opt-main')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) }; });
      assert.deepEqual(popOk, { inside: true, cut: [] }, `소환석 picker fits at ${width}px`);
      await page.keyboard.press('Escape');
    }
    await page.setViewportSize({ width: 360, height: 760 });
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      await page.waitForTimeout(100);
      const fits = await page.locator('.shard-info').evaluate(box => [...box.querySelectorAll('p')].map(p => ({ fits: p.getBoundingClientRect().width <= box.clientWidth, oneLine: p.scrollHeight <= p.clientHeight + 1 && p.getClientRects().length === 1 })));
      assert.ok(fits.every(f => f.fits && f.oneLine), `fragment sentences must each fit on one line at ${width}px: ${JSON.stringify(fits)}`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const fitsTop = await page.locator('#calc-trehun .res-top').evaluate(e => e.scrollWidth <= e.clientWidth);
      assert.ok(fitsTop, `평균·드롭률 line fits at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    checks.push('Fragment sentences each stay on one line at 300/360/480px (text size adjusts to the panel width)');

    await page.screenshot({ path: path.join(out, 'trehun.png') });
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `calculator overflows by ${over}px at ${width}px`);
    }
  },

  async gw({ page, context, ready, checks, outside }) {
    // ---- 고전장 tab ----
    await page.setViewportSize({ width: 360, height: 760 });
    await page.getByRole('tab', { name: '고전장' }).click();
    await expect(page.locator('#tab-gw')).toBeVisible();
    assert.deepEqual(await page.locator('.gw-row').evaluateAll(els => els.map(e => e.dataset.stage)), ['exp', 'h90', 'h95', 'h100', 'h150', 'h200', 'h250']);
    const rowOf = id => page.locator(`.gw-row[data-stage="${id}"]`);
    await page.setViewportSize({ width: 300, height: 760 });
    assert.ok(await page.locator('.speed-line').evaluate(e => e.scrollWidth <= e.clientWidth), '속도 비교 sentence fits at 300px');
    await page.setViewportSize({ width: 360, height: 760 });
    // 1.64.0 (user): EX+ / 90헬 HP x1.4; from 95헬 on HP, DEF and the test target are blank but keep their place
    const gwNumbers = async id => (await rowOf(id).locator('.gw-stat b').allTextContents()).map(t => t.trim());
    assert.deepEqual(await gwNumbers('h90'), ['7,000만', '14', '31만']);
    await expect(rowOf('h90').locator('.gw-sub')).toHaveText(' · 후반 13');
    assert.deepEqual(await gwNumbers('h100'), ['', '', '265만']);
    await expect(page.locator('.gw-sub')).toHaveCount(1);
    const statHeights = await page.locator('.gw-stat').evaluateAll(e => [...new Set(e.map(x => Math.round(x.getBoundingClientRect().height)))]);
    assert.equal(statHeights.length, 1, 'blank cells are as tall as the others: ' + statHeights);
    const cut = await page.locator('.gw-stat > *').evaluateAll(els => els.filter(k => k.scrollWidth > k.clientWidth + 0.5).map(k => k.textContent));
    assert.deepEqual(cut, [], 'no stat cell is cut off');
    assert.equal(await rowOf('exp').locator('.gw-pic img').getAttribute('src'), 'img/raids/ex-plus.webp');
    assert.deepEqual(await gwNumbers('h250'), ['', '', '7,525만']);
    await expect(rowOf('h100').locator('.count')).toHaveText('고기 20');
    await expect(rowOf('exp').locator('.gw-stat b').first()).toHaveText('4,900만');
    await expect(rowOf('h250').locator('.count')).toHaveText('왕고기 20');
    assert.equal(await rowOf('h250').locator('.gw-cost img').getAttribute('src'), 'img/gw/g-clump.webp');
    assert.equal(await rowOf('h90').locator('.gw-cost img').getAttribute('src'), 'img/gw/g-meat.webp');
    await expect(page.locator('.gw-hint')).toHaveCount(0);
    assert.equal(await rowOf('h90').locator('.gw-main .gw-pic img').getAttribute('src'), 'img/raids/hell-90.webp');
    assert.equal(await rowOf('h90').locator('.gw-mob > img').getAttribute('src'), 'img/raids/ewiyar.webp');
    const under = await rowOf('h90').evaluate(r => r.querySelector('.gw-test-strip').getBoundingClientRect().top >= r.querySelector('.gw-main').getBoundingClientRect().bottom);
    assert.ok(under, 'the test mob sits under the 90헬 line, not in its place');
    await expect(rowOf('h90').locator('.gw-target')).toHaveText('61.1%');
    for (const id of ['h95', 'h100', 'h150']) assert.equal((await rowOf(id).locator('.gw-target').textContent()).trim(), '', id);
    await expect(page.locator('.gw-warn')).toHaveCount(0);
    const strips = await page.locator('.gw-test-strip').evaluateAll(e => [...new Set(e.map(x => Math.round(x.getBoundingClientRect().height)))]);
    assert.equal(strips.length, 1, 'strips without a target are as tall as the one with it: ' + strips);
    await expect(rowOf('h200').locator('.gw-test-strip')).toHaveCount(0);
    await expect(rowOf('h90').locator('.el-badge')).toHaveAttribute('data-el', 'fire');
    assert.equal(await rowOf('h90').locator('.el-badge img').getAttribute('src'), 'img/icons/elem-fire.png');
    const gwRows = await boxes(page, '.gw-row, #tab-gw .speed');
    await rowOf('h90').locator('.el-badge').click();
    await expect(rowOf('h90').locator('.el-badge')).toHaveAttribute('data-el', 'water');
    await expect(rowOf('h150').locator('.el-badge')).toHaveAttribute('data-el', 'water');
    await expect(rowOf('h90').locator('.gw-target')).toHaveText('57.6%');
    assert.equal(await rowOf('h90').locator('.gw-mob > img').getAttribute('src'), 'img/raids/wilnas.webp');
    assert.deepEqual(await boxes(page, '.gw-row, #tab-gw .speed'), gwRows, '고전장 rows moved when the element changed');
    for (let i = 0; i < 4; i++) await rowOf('h90').locator('.el-badge').click(); // 수 → 토 → 풍 → 광 → 암
    await expect(rowOf('h90').locator('.gw-target')).toHaveText('63.5%');
    await expect(rowOf('h100').locator('.gw-test')).toHaveText('루오 레이드'); // no 방깎 → nothing written about it
    await expect(rowOf('h150').locator('.gw-test')).toHaveText('루오 레이드');
    await rowOf('h90').locator('.el-badge').click(); // 암 → 화
    await expect(rowOf('h90').locator('.el-badge')).toHaveAttribute('data-el', 'fire');
    checks.push('고전장: each HELL row shows last event\'s HELL picture; the test mob (raid icon) sits under it with target HP; element badge cycles 화→…→암 for all rows without moving them; EX+ 4,900만 / 90헬 7,000만, 95헬부터 체력·방어·목표는 빈칸이고 칸 크기는 같음');

    await expect(page.locator('.speed-line')).toHaveText('200헬의 시간당 공헌도가 1억 1,700만만큼 높아요.');
    const speedBox = await boxes(page, '#tab-gw .speed, #tab-gw .speed-line, #tab-gw .speed-sub');
    await page.locator('input[data-time="a"]').fill('0:20');
    await expect(page.locator('.speed-line')).toHaveText('150헬의 시간당 공헌도가 2억 5,200만만큼 높아요.');
    await page.locator('input[data-time="a"]').fill('abc');
    await expect(page.locator('.speed-line')).toHaveText(/분:초 형식으로 적어/);
    assert.deepEqual(await boxes(page, '#tab-gw .speed, #tab-gw .speed-line, #tab-gw .speed-sub'), speedBox, 'speed box moved');
    await page.locator('input[data-time="a"]').fill('0:20');
    await page.locator('select[data-side="b"]').selectOption('h250');
    await page.locator('input[data-time="b"]').fill('10:00');
    await expect(page.locator('.speed-line')).toHaveText('150헬의 시간당 공헌도가 2억 8,650만만큼 높아요.');
    await page.reload(); await ready();
    await expect(page.locator('#tab-gw')).toBeVisible();
    assert.equal(await page.locator('input[data-time="b"]').inputValue(), '10:00');
    assert.equal(await page.locator('select[data-side="b"]').inputValue(), 'h250');
    checks.push('속도 비교 per hour: "n헬의 시간당 공헌도가 n만큼 높아요." (150헬 0:40 vs 200헬 2:30 → 200헬 1억 1,700만), bad time shows a hint, nothing moves, remembered');
    await page.setViewportSize({ width: 360, height: 1300 });
    await page.screenshot({ path: path.join(out, 'gw.png') });
    await page.setViewportSize({ width: 360, height: 760 });
  },

  async search({ page, context, ready, checks, outside }) {
    // ---- 검색기 tab ----
    await page.getByRole('tab', { name: '탐색기' }).click();
    await expect(page.locator('#tab-search')).toBeVisible();
    await expect(page.locator('#tab-search .sr-card')).toHaveCount(18);
    assert.deepEqual(await page.locator('#tab-search .sr-card .sr-name').allInnerTexts(), ['마리스', '별 4 레이드', '마그나 III', '육룡', '채광터', '금주', '루바벨+월드', '레반스', '시련', '금주 하렙', '슈퍼 바하무트', '고난이도', '샌드박스', '바브탑', '신멸전', '정벌전1', '정벌전2', '고전장']);
    // 슈퍼 바하무트 has its own card (picked without going in); its chest info moves to the hover text so the grid rows stay even.
    await expect(page.locator('.sr-card[data-cat="subaha"]')).toHaveAttribute('title', '슈퍼 바하무트\n금상: 모래시계 1.0%');
    await expect(page.locator('.sr-grid > .sr-card .sr-loot-row')).toHaveCount(0);
    // Wiki banners are framed like the raid pictures at twice the size (288×202, sharper), with a rim colour that suits each
    // banner (2026-12-07): violet for the lavender sandbox teaser, red for the dark-red tower. Checked on the bright bottom line.
    const rim = id => page.locator(`.sr-card[data-cat="${id}"] img`).evaluate(i => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return [i.naturalWidth, i.naturalHeight, ...g.getImageData(144, 198, 1, 1).data.slice(0, 3)]; });
    const [sw, sh, sr, sg, sb] = await rim('sandbox');
    assert.ok(sw === 288 && sh === 202 && sb > sg + 40 && sr > sg, `sandbox banner has a violet rim: ${[sw, sh, sr, sg, sb]}`);
    const [bw, bh, br, , bb] = await rim('babyl');
    assert.ok(bw === 288 && bh === 202 && br > bb + 60, `tower banner has a red rim: ${[bw, bh, br, bb]}`);
    assert.equal(await page.locator('.sr-card[data-cat="sandbox"] img').getAttribute('src'), 'img/raids/sandbox-banner.webp'); // Replicard Sandbox banner, not a boss picture
    assert.equal(await page.locator('.sr-card[data-cat="babyl"] img').getAttribute('src'), 'img/raids/babyl.webp');
    await page.locator('.sr-card[data-cat="lucizero"]').click();
    assert.deepEqual(await page.locator('.sr-card[data-boss]').evaluateAll(els => els.map(e => e.dataset.boss)), ['lucizero', 'hexachromatic', 'versusia']); // 베르수시아 sits in 고난이도
    const rowsOf = id => page.locator(`.sr-card[data-boss="${id}"] .sr-loot-row`).evaluateAll(rs => rs.map(r => [...r.querySelectorAll('img')].map(i => i.getAttribute('src').replace(/^img\/icons\/|\.webp$/g, '')).join('+') + ':' + r.textContent));
    assert.deepEqual(await rowsOf('versusia'), ['chest-gold+item-sand:1.0%']); // 금상 모래시계
    assert.deepEqual(await rowsOf('lucizero'), ['chest-gold+item-sand:1.0%']);
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="normal"]').click();
    await expect(page.locator('.sr-card[data-boss]')).toHaveCount(3); // 황룡·흑기린 HL moved to 채광터 (user, 2026-12-26)
    await expect(page.locator('.sr-legend')).not.toContainText('?');
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="revans"]').click();
    await expect(page.locator('.sr-legend')).toContainText('파상 공헌도');
    assert.deepEqual(await rowsOf('mugen'), ['chest-blue+item-sand:360만1.0%']);
    // 시에테 파상: 모래시계 1.0% and 인피니토 크레아레 1% (user's number); the row fits the card and the legend shows the icon.
    assert.deepEqual(await rowsOf('siete'), ['chest-blue+item-sand+item-infinito:400만1.0%1%']);
    assert.match(await page.locator('.sr-card[data-boss="siete"]').getAttribute('title'), /인피니토 크레아레 1%/);
    await expect(page.locator('.sr-legend img[src="img/icons/item-infinito.webp"]')).toHaveCount(1);
    assert.deepEqual(await page.locator('.sr-loot-row').evaluateAll(rs => rs.filter(r => [...r.querySelectorAll('.sr-loot-item')].some(c => c.getBoundingClientRect().right > r.getBoundingClientRect().right + 1 || c.getBoundingClientRect().left < r.getBoundingClientRect().left - 1)).map(r => r.textContent)), [], 'revans rows fit at 360px');
    await settle(page, '.sr-card[data-boss="siete"] img'); assert.ok(await page.locator('.sr-card[data-boss="siete"] img[src="img/icons/item-infinito.webp"]').evaluate(i => i.complete && i.naturalWidth === 48), 'infinito icon loads');
    const oneLine = await page.locator('.sr-card[data-boss="mugen"] .sr-loot-row').evaluate(r => [getComputedStyle(r).justifyContent, Math.round(r.getBoundingClientRect().height)]);
    assert.ok(oneLine[0] === 'center' && oneLine[1] <= 15, 'centered, one line: ' + oneLine);
    const order = await page.locator('.sr-card[data-boss="mugen"]').evaluate(c => [...c.children].map(e => e.className.split(' ')[0]));
    assert.deepEqual(order, ['sr-pic', 'sr-loot', 'sr-name'], 'picture → chests → name');
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="proto"]').click();
    assert.deepEqual(await rowsOf('pbhl'), ['chest-blue+item-hihi:권장 120만+2.2%', 'chest-red+item-hihi:2.5%']);
    assert.deepEqual(await rowsOf('ubhl'), ['chest-gold+item-hihi:0.05%', 'chest-red+item-hihi:2.4%']);
    // 1.62.0 (user): 황룡, 흑기린 and both together; 2% is the user's number for all three (single raids since 1.64.0)
    assert.deepEqual(await page.locator('.sr-card[data-boss] .sr-name').allInnerTexts(), ['프로토 바하무트 HL', '얼티밋 바하무트 HL', '아카샤', '그랑데 HL', '황룡', '흑기린', '황룡기린 HL']);
    assert.deepEqual([await rowsOf('huanglong'), await rowsOf('qilin'), await rowsOf('huanglong-and-qilin')], [['chest-red+item-hihi:2.0%'], ['chest-red+item-hihi:2.0%'], ['chest-red+item-hihi:2.0%']]);
    await settle(page, '.sr-loot img, .sr-legend img'); const brokenIcons = await page.locator('.sr-loot img, .sr-legend img').evaluateAll(imgs => imgs.filter(i => !i.complete || !i.naturalWidth).length);
    assert.equal(brokenIcons, 0);
    const lootCut = await page.locator('.sr-loot-row').evaluateAll(rs => rs.filter(r => [...r.children].some(c => c.getBoundingClientRect().right > r.getBoundingClientRect().right + 1)).map(r => r.textContent));
    assert.deepEqual(lootCut, [], 'chest rows are not cut off at 360px');
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="dragons"]').click();
    assert.deepEqual(await rowsOf('wilnas'), ['chest-blue:권장 100만+', 'chest-gold+item-sand:0.1%']);
    assert.deepEqual(await page.locator('.sr-loot-row').evaluateAll(rs => rs.filter(r => [...r.children].some(c => c.getBoundingClientRect().right > r.getBoundingClientRect().right + 1)).map(r => r.textContent)), [], 'dragon rows fit');
    await page.getByRole('button', { name: '← 전체' }).click();
    await settle(page, '#tab-search img'); const brokenSearch = await page.locator('#tab-search img').evaluateAll(imgs => imgs.filter(i => !i.complete || !i.naturalWidth).map(i => i.src));
    assert.deepEqual(brokenSearch, []);
    await expect(page.locator('#srQuery')).toHaveText('グラブル スパバハ');
    // 1.56.0: 신멸전, one card per element, and 파파루크루바 하렙
    await page.locator('.sr-card[data-cat="crucible"]').click();
    await expect(page.locator('.sr-card.boss .sr-name')).toHaveText(['이프리트', '코퀴토스', '보후마나', '사지타리우스', '코로우', '디아볼로스']);
    await expect(page.locator('.sr-legend')).toHaveCount(0);
    await settle(page, '.sr-card.boss img'); assert.deepEqual(await page.locator('.sr-card.boss img').evaluateAll(imgs => imgs.filter(i => i.naturalWidth !== 180 || i.naturalHeight !== 126).map(i => i.src)), []);
    await page.locator('.sr-card[data-boss="exo-ifrit"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル 神滅戦 エクスイフリート');
    await expect(page.locator('#srSummary')).toHaveText('그랑블루 · 신멸전 엑스 이프리트');
    await page.locator('.sr-box').screenshot({ path: path.join(out, 'search-words.png') });
    await page.locator('#tab-search').screenshot({ path: path.join(out, 'search-crucible.png') });
    await page.getByRole('button', { name: '← 전체' }).click();
    // 1.63.0 (user): 정벌전 (天上征伐戦) split by season; names fit from 300px up
    for (const [cat, names] of [['pride1', ['그레이트월', '보라의 기사', '황금의 기사', '에키드나', '백기사', '길베르트']], ['pride2', ['케루브', '보라의 기사', '츠바이', '키쿠리', '맥스웰']]]) {
      await page.locator(`.sr-card[data-cat="${cat}"]`).click();
      await expect(page.locator('.sr-card.boss .sr-name')).toHaveText(names);
      await expect(page.locator('.sr-legend')).toHaveCount(0);
      await settle(page, '.sr-card.boss img'); assert.deepEqual(await page.locator('.sr-card.boss img').evaluateAll(imgs => imgs.filter(i => i.naturalWidth !== 180 || i.naturalHeight !== 126).map(i => i.src)), []);
      for (const width of [300, 360]) { await page.setViewportSize({ width, height: 760 }); assert.deepEqual(await page.locator('.sr-card.boss .sr-name').evaluateAll(n => n.filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent)), [], cat + ' names at ' + width); }
      if (cat === 'pride2') { await page.locator('.sr-card[data-boss="pride-otherworld-violet"]').click(); await expect(page.locator('#srQuery')).toHaveText('グラブル 天上征伐戦 幽世に堕ちた紫の騎士'); await expect(page.locator('#srSummary')).toHaveText('그랑블루 · 천상정벌전 유세에 떨어진 보라의 기사'); }
      await page.getByRole('button', { name: '← 전체' }).click();
    }
    await page.locator('.sr-card[data-cat="hard"]').click();
    assert.deepEqual(await rowsOf('papahlukruva-hard'), ['chest-blue+item-sand:578만1.0%']);
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      assert.deepEqual(await page.locator('.sr-loot-row').evaluateAll(rs => rs.filter(r => [...r.querySelectorAll('.sr-loot-item')].some(c => c.getBoundingClientRect().right > r.closest('.sr-card').getBoundingClientRect().right || c.getBoundingClientRect().left < r.closest('.sr-card').getBoundingClientRect().left)).map(r => r.textContent)), [], 'hard rows fit at ' + width);
      await page.locator('#tab-search').screenshot({ path: path.join(out, `search-hard-${width}.png`) });
    }
    await page.setViewportSize({ width: 360, height: 760 });
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="subaha"]').click(); await expect(page.locator('#srQuery')).toHaveText('グラブル スパバハ');
    // 샌드박스: Zone Mundus defenders + area boss, solo fights so no chest rows.
    await page.locator('.sr-card[data-cat="sandbox"]').click();
    await expect(page.locator('.sr-card.boss .sr-name')).toHaveText(['프로메테우스 미레스', '카온 미레스', '길가메시 미레스', '바이브카하 미레스', '더 월드']);
    await expect(page.locator('.sr-card.boss .sr-loot-row')).toHaveCount(0);
    await expect(page.locator('.sr-legend')).toHaveCount(0);
    await settle(page, '.sr-card.boss img'); assert.deepEqual(await page.locator('.sr-card.boss img').evaluateAll(imgs => imgs.filter(i => !i.complete || !i.naturalWidth).map(i => i.src)), []);
    await page.locator('.sr-card[data-boss="morrigna-militis"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル バイヴカハ・ミーレス');
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="subaha"]').click();
    await expect(page.locator('.sr-card[data-cat="subaha"]')).toHaveClass('sr-card on');
    await expect(page.locator('#srQuery')).toHaveText('グラブル スパバハ');
    // 바브탑 opens: the tower banner searches the tower, the top-floor card (ワン・トゥルー・キング) searches 100-1.
    await page.locator('.sr-card[data-cat="babyl"]').click();
    await expect(page.locator('.sr-card.boss .sr-name')).toHaveText(['바브탑', '원 트루 킹']);
    assert.deepEqual(await page.locator('.sr-card.boss img').evaluateAll(i => i.map(x => x.getAttribute('src'))), ['img/raids/babyl.webp', 'img/raids/babyl-100.webp']);
    await settle(page, '.sr-card.boss img'); assert.ok(await page.locator('.sr-card.boss img').evaluateAll(i => i.every(x => x.complete && x.naturalWidth === 288 && x.naturalHeight === 202)), 'babyl pictures load at twice the raid-picture size');
    await page.locator('.sr-card[data-boss="babyl"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル バブ塔');
    await page.locator('.sr-card[data-boss="babyl-100"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル バブ塔 100-1');
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="dragons"]').click();
    await page.locator('.sr-card[data-boss="wilnas"]').click();
    const cardH = await page.locator('.sr-card img').first().evaluate(e => e.getBoundingClientRect().height);
    assert.ok(cardH >= 50 && cardH <= 70, `boss pictures are mid-sized (${cardH}px)`);
    const chipGaps = await page.locator('.sr-group[data-group="buttons"] .sr-chip').evaluateAll(els => els.map(e => e.getBoundingClientRect()).map((r, i, a) => i ? Math.round(r.left - a[i - 1].right) : null).filter(v => v !== null));
    assert.ok(chipGaps.every(g => g === 5), 'condition buttons are evenly spaced: ' + chipGaps);
    const whole = await page.locator('.sr-card img').first().evaluate(e => getComputedStyle(e).objectFit === 'contain' && Math.abs(e.clientWidth / e.clientHeight - 180 / 126) < 0.05);
    assert.ok(whole, 'the whole boss picture is visible');
    await page.locator('.sr-group[data-group="mode"] .sr-chip[data-value="full"]').click();
    await page.locator('.sr-group[data-group="party"] .sr-chip[data-value="solo"]').click();
    await page.locator('.sr-purpose button[data-value="setup"]').click();
    await page.locator('.sr-purpose button[data-value="farm"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル ウィルナス フルオート ソロ 編成 周回');
    await expect(page.locator('#srSummary')).toHaveText('그랑블루 · 윌나스 · 풀오토 · 솔로 · 편성 · 주회');
    // 1.58.0 (user): right under the query, same size, another colour
    const under = await page.evaluate(() => { const [a, b] = ['srQuery', 'srSummary'].map(id => document.getElementById(id)), [x, y] = [a, b].map(e => getComputedStyle(e)); return { gap: b.getBoundingClientRect().top - a.getBoundingClientRect().bottom, same: x.fontSize === y.fontSize, other: x.color !== y.color, seen: b.getBoundingClientRect().bottom <= b.parentElement.getBoundingClientRect().bottom }; });
    assert.ok(under.gap >= 0 && under.gap <= 6 && under.same && under.other && under.seen, JSON.stringify(under));
    const srBoxes = await boxes(page, '.sr-box, .sr-actions');
    await page.locator('.sr-chip[data-lang="en"]').click();
    await expect(page.locator('#srQuery')).toHaveText('GBF Wilnas full auto solo team farming');
    assert.deepEqual(await boxes(page, '.sr-box, .sr-actions'), srBoxes, 'search box moved');
    await page.locator('.sr-box-head .switch input').uncheck();
    await expect(page.locator('#srQuery')).toHaveText('Wilnas full auto solo team farming');
    await page.locator('.sr-box-head .switch input').check();
    await page.getByRole('button', { name: '← 전체' }).click();
    await page.locator('.sr-card[data-cat="event"]').click();
    assert.equal(await page.locator('.sr-elements .sr-orb img').first().getAttribute('src'), 'img/icons/elem-fire.png');
    await page.locator('.sr-elements button[data-value="fire"]').click();
    await page.locator('.sr-group[data-group="difficulty"] .sr-chip[data-value="150"]').click();
    await page.locator('.sr-chip[data-lang="ja"]').click();
    await expect(page.locator('#srQuery')).toHaveText('グラブル 火古戦場 150HELL フルオート ソロ 編成 周回');
    const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('[data-site="youtube"]').click()]);
    const opened = popup.url();
    await popup.close().catch(() => {});
    assert.ok(opened.startsWith('https://www.youtube.com/results?search_query=') && decodeURIComponent(opened).includes('火古戦場 150HELL'), opened);
    outside.length = 0; // the YouTube tab was opened by the user's click, not by the extension in the background
    await page.reload(); await ready();
    await expect(page.locator('#srQuery')).toHaveText('グラブル 火古戦場 150HELL フルオート ソロ 編成 周回');
    await expect(page.locator('#tab-search .note')).toHaveText('도움 : ww99w');
    // Source notes only on 탐색기; 계산기 (극성기) shows the reference site as a link.
    const notes = await page.locator('.tab .note').allTextContents();
    assert.ok(notes.every(n => !/gbf\.wiki|kamigame|GameWith|출처|수량:/.test(n)), 'no source notes at the bottom: ' + notes);
    await expect(page.locator('#tab-gacha .note')).toHaveText('참고 사이트 : liliel.web.fc2.com');
    await expect(page.locator('#tab-gacha .note a')).toHaveCount(0); // plain text, not a link
    checks.push('검색기: pick 육룡 → 윌나스 + 풀오토·솔로·편성·주회 gives "グラブル ウィルナス フルオート ソロ 編成 周回" / English, game-name switch, 고전장 with 화 + 150헬, YouTube button opens the search, remembered, credit "도움 : ww99w"');
    await page.setViewportSize({ width: 360, height: 1100 });
    await page.screenshot({ path: path.join(out, 'search.png') });
  },

  async pattern({ page, context, ready, checks, outside }) {
    // ---- 패턴표 tab ----
    await page.setViewportSize({ width: 360, height: 760 });
    await page.getByRole('tab', { name: '패턴표' }).click();
    await expect(page.locator('#tab-pattern')).toBeVisible();
    assert.deepEqual(await page.locator('.pt-tab').evaluateAll(els => els.map(e => e.dataset.boss + ':' + e.textContent.trim())), ['tengen:', 'lucizero:', 'versusia:']);
    await expect(page.locator('.pt-tab.on')).toHaveAttribute('data-boss', 'tengen');
    await expect(page.locator('.pt-memo-head')).toHaveText('행동 메모');
    assert.equal(await page.locator('.pt-memo-text').first().getAttribute('placeholder'), null);
    await expect(page.locator('.pt-card', { hasText: '비콜로르 리베라티오' }).locator('.pt-stamp')).toHaveCount(1);
    const secGap = await page.evaluate(() => [...document.querySelectorAll('.pt-memo-sec:not(.first)')].map(s => { const c = [...document.querySelectorAll('.pt-cell')].find(x => x.dataset.at === s.dataset.at); return Math.abs(c.nextElementSibling.querySelector('.pt-mark i').getBoundingClientRect().top - (s.getBoundingClientRect().top + 4)); }));
    assert.ok(secGap.length >= 6 && secGap.every(g => g <= 2), 'memo section lines sit exactly at the HP marks: ' + secGap);
    const marksT = await page.locator('.pt-mark b').allInnerTexts();
    for (const m of ['100%', '90%', '80%', '70%', '60%', '50%', '40%', '15%']) assert.ok(marksT.includes(m), 'mark ' + m);
    await expect(page.locator('.pt-card', { hasText: '비콜로르 리베라티오' })).toHaveCount(1);
    await expect(page.locator('.pt-legend')).toHaveCount(0);
    await expect(page.locator('.pt-opening')).toContainText('40% 이후에 들어오면 서브 포함 전원 사망');
    await expect(page.locator('.pt-card', { hasText: '비콜로르 리베라티오' })).not.toContainText('모두 건너뛰었으면'); // the fail-count table already covers it
    await expect(page.locator('.pt-card', { hasText: '비콜로르 리베라티오' }).locator('.pt-kv', { hasText: '2번 실패' })).toHaveText('2번 실패60% 컷 무효'); // source sheet wording
    await expect(page.locator('.pt-card', { hasText: '하늘 용들의 시련' }).first()).toContainText('해제 시 자기 속성 구슬 소거');
    await page.locator('.pt-card', { hasText: '인텐시스 플레임' }).locator('.tip-icon.pt-inline').hover();
    await expect(page.locator('.float-tip.show')).toContainText('윌나스의 기운');
    await page.mouse.move(2, 2);
    await expect(page.locator('.pt-head .pt-hint')).toHaveCount(0);
    // Exactly two lines: "각 아이콘에 커서를 올리면" / "상세 내용이 나와요." (no squeezed wrapping).
    const hint = await page.locator('.pt-head-stamp > span:last-child').evaluate(s => ({ text: s.innerText, h: s.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(s).lineHeight) }));
    assert.equal(hint.text, '각 아이콘에 커서를 올리면' + String.fromCharCode(10) + '상세 내용이 나와요.');
    assert.ok(hint.h <= hint.lh * 2 + 1, 'the hint is two lines, not squeezed: ' + JSON.stringify(hint));
    await page.locator('.pt-head-stamp .tip-icon').hover();
    await expect(page.locator('.float-tip.show')).toHaveText('이렇게요!');
    assert.ok(await page.locator('.float-tip.show').evaluate(e => e.getBoundingClientRect().width < 110), '이렇게요! box is sized to its text');
    await page.mouse.move(2, 2);
    assert.ok(!/[぀-ヿ一-鿿]/.test(await page.locator('#tab-pattern').innerText()), '천원 has no kanji / kana');
    await expect(page.locator('#tab-pattern')).not.toContainText('CT · 40~15');
    await expect(page.locator('.pt-card', { hasText: '40~15% (셋 중 랜덤)' }).locator('.pt-sub')).toHaveCount(3);
    for (const name of ['루프티스 알도레', '트렌스', '그라운드', '템페스타', '스프렌드', '테네브리스', '라지오 엑제티움']) await expect(page.locator('.pt-card').filter({ has: page.locator('.pt-name', { hasText: name }) })).toHaveCount(1); // each 15% omen on its own card
    await page.locator('.pt-card', { hasText: '주홍의 불꽃 발톱' }).locator('.tip-icon').first().hover();
    await expect(page.locator('.float-tip.show')).toContainText('매 턴 랜덤으로 +1');
    await page.mouse.move(2, 2);
    await page.locator('.pt-card', { hasText: '메토스 루제트' }).locator('.pt-debuff').first().hover();
    await expect(page.locator('.float-tip.show')).toHaveText('허탈매 턴 오의게이지 감소');
    assert.ok(!/[{}]/.test(await page.locator('#tab-pattern').innerText()), 'no raw {debuff} tokens left in the text');
    assert.ok(await page.locator('.pt-debuff').count() >= 15, 'boss debuffs show as icons');
    // Icons use the full-size 64px wiki originals so they stay sharp at any screen scale (debuff sprite: 22 cells of 64px).
    const res = await page.evaluate(async () => { const load = async s => { const i = new Image(); i.src = s; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }; return [await load('img/icons/debuffs.webp'), await load('img/icons/fc.webp')]; });
    assert.deepEqual(res[0], [1408, 64], 'debuff sprite is full size: ' + res[0]);
    assert.deepEqual(res[1], [64, 64], 'FC icon is full size: ' + res[1]);
    await page.mouse.move(2, 2);
    const tops = await page.evaluate(() => [...document.querySelectorAll('.pt-cell[data-at]')].filter(e => e.dataset.at).map(e => [e.dataset.at, Math.round(e.getBoundingClientRect().top)]));
    for (let i = 1; i < tops.length; i++) assert.ok(tops[i][1] >= tops[i - 1][1], 'patterns follow the HP order down the bar');
    const secs = await page.locator('.pt-memo-sec').evaluateAll(s => s.map(x => x.dataset.at));
    assert.deepEqual(secs, ['100%', '90%', '80%', '70%', '60%', '50%', '40%', '15%'], 'one memo box per HP section');
    const fit = await page.evaluate(() => { const b = document.getElementById('ptBoard').getBoundingClientRect(); const s = [...document.querySelectorAll('.pt-memo-sec')]; return [Math.round(b.bottom), Math.round(s[s.length - 1].getBoundingClientRect().bottom)]; });
    assert.ok(Math.abs(fit[0] - fit[1]) <= 2, `memo boxes run the full length of the bar: ${fit}`);
    const full = await page.evaluate(() => { const a = document.querySelector('.pt-memo-text'); const m = a.parentElement.getBoundingClientRect(); return Math.round(m.right - (a.getBoundingClientRect().right - parseFloat(getComputedStyle(a).paddingRight))); });
    assert.ok(full <= 7, 'memo text uses the full width: ' + full);
    // A section box grows with its text and pushes the next HP mark (and its box) down, so they stay level.
    const markTop = l => page.evaluate(l => { const c = [...document.querySelectorAll('.pt-cell')].find(x => x.dataset.at === l); return c.nextElementSibling.querySelector('.pt-mark i').getBoundingClientRect().top + scrollY; }, l);
    const secLine = l => page.evaluate(l => document.querySelector('.pt-memo-sec[data-at="' + l + '"]').getBoundingClientRect().top + 4 + scrollY, l);
    const m90 = await markTop('90%');
    const first = page.locator('.pt-memo-text[data-at="100%"]');
    await first.fill(Array.from({ length: 40 }, (_, i) => '줄 ' + i).join('\n'));
    await page.waitForTimeout(100);
    const m90b = await markTop('90%');
    assert.ok(m90b > m90 + 300, `the 100% box grew and pushed 90% down: ${m90} → ${m90b}`);
    assert.ok(Math.abs((await secLine('90%')) - m90b) <= 2, '90% box line stays level with the 90% mark');
    assert.ok(await first.evaluate(a => a.scrollHeight <= a.clientHeight + 1), 'all lines of the grown box are visible');
    await first.press('End');
    await first.evaluate(a => a.setSelectionRange(a.value.length, a.value.length));
    await page.keyboard.press('Enter');
    await page.keyboard.type('더 쓰기');
    assert.ok((await first.inputValue()).endsWith('줄 39\n더 쓰기'), 'Enter at the end keeps writing in the same section');
    await first.fill('');
    await page.waitForTimeout(100);
    assert.ok(Math.abs((await markTop('90%')) - m90) <= 2, 'clearing the text shrinks the box back');
    // Clicking empty space below the text starts writing on the clicked line.
    const area70 = page.locator('.pt-memo-text[data-at="70%"]');
    await area70.scrollIntoViewIfNeeded();
    const box70 = await area70.boundingBox();
    const yClick = box70.y + 7 + 17 * 2 + 6;
    await page.mouse.click(box70.x + 20, yClick);
    await page.keyboard.type('70 메모');
    assert.equal(await area70.inputValue(), '\n\n70 메모', 'clicking the 3rd line starts the note there');
    // Clicking the last line that fits and typing there (no Enter) never makes the box grow; Korean composition stays intact.
    const area60 = page.locator('.pt-memo-text[data-at="60%"]');
    await area60.scrollIntoViewIfNeeded();
    const box60 = await area60.boundingBox();
    const m50 = await markTop('50%');
    await page.mouse.click(box60.x + 20, box60.y + box60.height - 6);
    const cdp = await context.newCDPSession(page);
    for (const step of ['ㅇ', '아', '안', '안ㄴ', '안녀', '안녕']) await cdp.send('Input.imeSetComposition', { text: step, selectionStart: step.length, selectionEnd: step.length });
    await cdp.send('Input.insertText', { text: '안녕' });
    await page.keyboard.type(' 끝');
    await page.waitForTimeout(100);
    assert.ok((await area60.inputValue()).endsWith('안녕 끝'), 'Korean typed in one piece: ' + JSON.stringify(await area60.inputValue()));
    assert.ok(Math.abs((await markTop('50%')) - m50) <= 1, 'clicking the last line and typing without Enter does not grow the box');
    await area60.fill('');
    checks.push('패턴표 메모: one box per HP section with a dashed line level with its mark; a box grows as you type (Enter keeps going) and pushes the rows below down; clicking empty space starts at that line');
    // A click below the text adds blank lines, but leaving the box without typing never keeps them.
    const area80 = page.locator('.pt-memo-text[data-at="80%"]');
    await area80.evaluate(a => a.scrollIntoView({ block: 'center' }));
    const box80 = await area80.boundingBox();
    await page.mouse.click(box80.x + 20, box80.y + 7 + 17 + 6);
    assert.equal(await area80.inputValue(), String.fromCharCode(10), 'the click put the caret on the 2nd line (box ' + JSON.stringify(box80) + ' hit ' + await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.className + ' ' + (e.dataset.at || '')); }, [box80.x + 20, box80.y + 7 + 17 + 6]) + ')');
    await area80.evaluate(a => a.blur());
    assert.equal(await area80.inputValue(), '', 'blank lines from a click without typing are dropped on leaving the box');
    await area70.fill('디스펠 캐릭 준비');
    await first.fill('90% 전에 오의 아껴두기');
    await page.waitForTimeout(400);
    await page.locator('.pt-tab[data-boss="lucizero"]').click();
    await expect(page.locator('.pt-tab.on')).toHaveAttribute('data-boss', 'lucizero');
    assert.ok(!/\bnull\b|undefined/.test(await page.locator('#tab-pattern').innerText()), 'no stray null in 루시제로');
    assert.ok(await page.locator('.pt-memo-text').evaluateAll(a => a.length >= 6 && a.every(x => !x.value)), '루시제로 memo is separate (empty)');
    await expect(page.locator('.pt-opening')).toContainText('공격 DOWN·방어 DOWN 무효');
    await expect(page.locator('.pt-opening')).not.toContainText('리셋'); // reset points live in the pattern list
    assert.deepEqual(await page.locator('.pt-reset').allInnerTexts(), ['종말 카운트다운 시작 · 9분 타임어택', '종말 카운트다운 리셋 · 9분 타임어택', '종말 카운트다운 리셋 · 18분 타임어택', '종말 카운트다운 리셋 · 9분 타임어택']);
    await expect(page.locator('.pt-card', { hasText: '묵시록의 나팔' })).toContainText('첫 진입자에 한해 보스 약체 리셋');
    await expect(page.locator('.pt-card', { hasText: '묵시록의 나팔' })).toContainText('HP가 10%보다 낮아지지 않음 (20%에서 자기 속성 시련을 클리어하면 해제)');
    await expect(page.locator('#tab-pattern')).not.toContainText('멈춤');
    const gauge = await page.locator('.pt-opening .pt-gauge img').evaluate(i => { const o = i.closest('.pt-opening').getBoundingClientRect(), r = i.getBoundingClientRect(); return { ok: i.complete && i.naturalWidth > 0, right: Math.round(o.right - r.right), top: Math.round(r.top - o.top) }; });
    assert.ok(gauge.ok && gauge.right < 14 && gauge.top < 20, 'gauge picture sits at the top right of 시작할 때: ' + JSON.stringify(gauge));
    assert.deepEqual(await page.locator('.pt-gauge-chip').allInnerTexts(), ['6칸', '5칸', '4칸', '3칸', '2칸', '1칸']);
    await expect(page.locator('.pt-gauge-levels')).toContainText('방어 무시');
    const resetFits = await page.locator('.pt-reset').evaluateAll(ls => ls.every(l => l.scrollWidth <= l.closest('.pt-card').clientWidth && l.getBoundingClientRect().height <= 30 && [...l.querySelectorAll('.pt-reset-k')].every(k => k.getClientRects().length === 1)));
    assert.ok(resetFits, 'reset badges stay inside their card and only break between "종말 카운트다운 리셋" and "· n분 타임어택"');
    await expect(page.locator('.pt-opening')).toContainText('전조 실패 시 -1분');
    await expect(page.locator('.pt-card', { hasText: '세피로트' }).first()).toContainText('80%에서 파라다이스 로스트');
    for (const ct of await page.locator('.pt-card.k-ct').all()) {
      const text = await ct.locator('.pt-lines > li:not(.pt-sub)').allInnerTexts();
      assert.ok(text.every(l => (l.match(/포스포로스|이브리스|테세라|절대부정|영원거절/g) || []).length <= 1), 'one pattern per line: ' + text);
    }
    await expect(page.locator('.pt-card.k-ct').first().locator('.pt-sub')).toHaveCount(3);
    await expect(page.locator('.pt-card.k-ct').first()).toContainText('테세라 전조');
    assert.equal(await page.locator('.pt-card.k-ct').first().locator('.pt-sub-eff').count(), 3, '루시제로 CT shows what each CT does');
    const vanitas = page.locator('.pt-card', { hasText: '위주일 때' });
    await expect(vanitas).toHaveCount(4); // 통상 / 어빌 / 오의 / 그 외 each on its own card
    for (const c of await vanitas.all()) await expect(c.locator('.pt-sub')).toHaveCount(3);
    const marksL = await page.locator('.pt-mark b').allInnerTexts();
    for (const m of ['개막', '95%', '80%', '60%', '55%', '20%', '13%', '6%']) assert.ok(marksL.includes(m), 'mark ' + m);
    await expect(page.locator('.pt-ref')).toHaveCount(0); // statuses live inside the patterns now
    await expect(page.locator('.pt-stamp')).toHaveCount(2); // 묵시록의 나팔, 종말의 복음
    const yellow = page.locator('.pt-card', { hasText: '파라다이스 로스트' }).locator('.tip-icon').nth(2);
    await yellow.hover();
    await expect(page.locator('.float-tip.show')).toContainText('노란 사과');
    await expect(page.locator('.float-tip.show')).toContainText('강화 어빌');
    await page.mouse.move(2, 2);
    await expect(page.locator('.float-tip.show')).toHaveCount(0);
    await page.locator('.pt-tab[data-boss="versusia"]').click();
    await expect(page.locator('.pt-card.k-route-b').first()).toBeVisible();
    await expect(page.locator('.pt-card.k-route-r').first()).toBeVisible();
    const marksV = await page.locator('.pt-mark b').allInnerTexts();
    assert.ok(marksV.includes('G50') && marksV.includes('G100'), 'Versusia shows G50 and G100: ' + marksV);
    await expect(page.locator('.pt-stamp')).toHaveCount(3); // G50 정토, 법등 해제, 광배 해제
    await expect(page.locator('.pt-card', { hasText: '신격 3주차' })).toHaveCount(0);
    const week2 = await page.locator('.pt-card', { hasText: '신격 2주차' }).locator('li').allInnerTexts();
    assert.equal(week2[0], '3주차도 같은 폭으로 증가', 'week 2 opens with the week-3 note (the 다섯 전조 line was removed on request): ' + week2);
    assert.ok(!week2.some(l => l.includes('다섯 전조')), 'no 다섯 전조 line in week 2');
    const g100 = await page.locator('.pt-card', { hasText: '정토 (G100' }).innerText();
    assert.ok(g100.includes('진입에 방어 DC를 사용하는 걸 고려'), 'G100 suggests the defence DC');
    const halo = await page.locator('.pt-card', { hasText: '6속성의 광배' }).innerText();
    assert.ok(halo.includes('전조 한 개 해제 시 자기 속성') && halo.includes('소거'), '광배 wording: 전조 한 개 해제 시 자기 속성 [광배] 소거');
    // G100: what is removed and what the boss gains are on separate lines; 댐컷 wording; HP floors and FC are icons.
    const g100Lines = await page.locator('.pt-card', { hasText: '정토 (G100' }).locator('li').allTextContents();
    assert.ok(g100Lines.some(l => l.startsWith('소거: ') && l.includes('HP 15% 하한')) && g100Lines.some(l => l.startsWith('보스 강화: ') && l.includes('창세의 일익')), 'G100 splits 소거 / 보스 강화: ' + g100Lines);
    await expect(page.locator('#tab-pattern')).not.toContainText('피해 컷');
    await expect(page.locator('#tab-pattern')).not.toContainText('페이탈 체인');
    assert.ok(await page.locator('#tab-pattern .tip-icon.pt-inline img[src$="fc.webp"]').count() >= 3, 'FC shown as an icon in cancel conditions');
    // Icons sit on the text line (not floating above it) in cancel conditions; FC gauge is written "[FC icon] 게이지".
    const off = await page.locator('#tab-pattern .pt-keep').evaluateAll(keeps => keeps.filter(k => k.firstChild && k.firstChild.nodeType === 3 && k.firstChild.textContent.trim()).map(k => {
      const r = document.createRange(); r.selectNodeContents(k.firstChild); const t = r.getClientRects(); const last = t[t.length - 1];
      const i = k.querySelector('.tip-icon, .pt-debuff').getBoundingClientRect();
      return Math.abs((i.top + i.bottom) / 2 - (last.top + last.bottom) / 2);
    }));
    assert.ok(off.length >= 3 && Math.max(...off) <= 4, 'icons sit on the same line as the word before them: ' + off);
    await expect(page.locator('#tab-pattern')).not.toContainText('FC -30%');
    const gaugeLine = page.locator('#tab-pattern .pt-sub-eff', { hasText: '게이지 -30%' }).first();
    await expect(gaugeLine.locator('.tip-icon.pt-inline img[src$="fc.webp"]')).toHaveCount(1); // "[FC icon] 게이지 -30%"
    await expect(page.locator('#tab-pattern')).not.toContainText('1주차의 3배');
    await expect(page.locator('.pt-card .pt-name', { hasText: '정토 (G100 또는 HP 16%)' })).toHaveCount(1);
    await expect(page.locator('.pt-card .pt-name', { hasText: '정토 (G50 또는 HP 51%)' })).toHaveCount(1);
    await expect(page.locator('#tab-pattern')).not.toContainText('게이지 50%');
    // Status names inside the text are shown as icons (hover for the name); definitions like "파괴의 힘(제네시스 게이지):" stay as words.
    await expect(page.locator('.pt-opening')).toContainText('파괴의 힘(제네시스 게이지):');
    await expect(page.locator('#tab-pattern')).not.toContainText('파괴의 법등·광등');
    await expect(page.locator('#tab-pattern')).not.toContainText('사왕천~화락천');
    const inline = await page.locator('#tab-pattern .tip-icon.pt-inline img').evaluateAll(a => [...new Set(a.map(i => i.getAttribute('src').split('/').pop()))]);
    for (const f of ['v-mandate-destroy.webp', 'v-halo.webp', 'v-halo6.webp', 'v-dominion.webp', 'v-k1.webp', 'v-wing.webp', 'v-mandate.webp']) assert.ok(inline.includes(f), 'inline icon ' + f + ': ' + inline);
    await settle(page, '#tab-pattern .tip-icon.pt-inline img'); assert.ok(await page.locator('#tab-pattern .tip-icon.pt-inline img').evaluateAll(a => a.every(i => i.complete && i.naturalWidth > 0)), 'inline icons load');
    for (const n of ['신격 1주차', '신격 2주차']) await expect(page.locator('.pt-card').filter({ has: page.locator('.pt-name', { hasText: n }) })).toHaveCount(1);
    await expect(page.locator('.pt-opening-head .tip-icon')).toHaveCount(2); // 법등 · 파괴의 힘 only (red/blue wills come at 80%)
    await expect(page.locator('.pt-opening li .tip-icon.pt-inline')).toHaveCount(3); // 법등 / 파괴의 법등 · 광등 inside the text
    await expect(page.locator('.pt-opening')).toContainText('파괴의 힘(제네시스 게이지): 누가 턴을 넘길 때마다 +0.5%');
    await expect(page.locator('.pt-opening')).toContainText('팀 배정');
    await expect(page.locator('.pt-card.k-route-b .pt-tag.is-ct')).toHaveText('CT');
    await expect(page.locator('.pt-card.k-route-b .pt-sub-hard').first()).toContainText('타화자재');
    const hardRow = page.locator('.pt-card.k-route-b .pt-sub', { hasText: '약체 15회 + TA 4회' });
    await expect(hardRow.locator('.pt-sub-cond')).toHaveText('해제약체 15회 + TA 4회');
    await expect(hardRow.locator('.pt-sub-hard')).toHaveText('타화자재약체 18회 + TA 5회'); // full condition, not "18 + 5"
    const below = await hardRow.evaluate(r => r.querySelector('.pt-sub-hard').getBoundingClientRect().top >= r.querySelector('.pt-sub-head').getBoundingClientRect().bottom - 1);
    assert.ok(below, '타화자재 condition sits on its own line under 해제');
    assert.ok((await page.locator('.pt-sub-hard').allInnerTexts()).every(t => /회|hit|체인/.test(t)), 'every 타화자재 line spells out the full condition');
    await expect(page.locator('.pt-card.k-ct').last().locator('.pt-sub-eff')).toHaveCount(3);
    await page.locator('.pt-card', { hasText: '파괴의 시련' }).locator('.pt-stamp').hover();
    await expect(page.locator('.float-tip.show')).toContainText('법등 소거 후 자기 속성 스탬프 찍기');
    await page.mouse.move(2, 2);
    const k3 = page.locator('.pt-card', { hasText: '상시 효과 변화' }).locator('.tip-icon').nth(3);
    await k3.hover();
    await expect(page.locator('.float-tip.show')).toContainText('야마천');
    await page.mouse.move(2, 2);
    // 80% card: short 타화자재 wording (the icon explains it); the chain note sits under ② of each route.
    const route = page.locator('.pt-card.k-note', { hasText: '루트 분기' });
    await expect(route).toContainText('매 턴 아래 조건을 못 채우면');
    await expect(route).not.toContainText('해제 조건 증가');
    await expect(route).not.toContainText('다음 전조 없음');
    for (const k of ['route-b', 'route-r']) await expect(page.locator(`.pt-card.k-${k} .pt-sub`).nth(1).locator('.pt-sub-note')).toHaveText('①·② 중 하나라도 못 풀면 ③ 황천은 안 나옴');
    await expect(page.locator('.pt-card', { hasText: '파괴의 시련' }).first()).toContainText('해제 시 자기 속성 소거');
    // A cancel condition that is only the FC icon: square icon, no green label style on it (it looked squashed in a green box).
    for (const boss of ['tengen', 'lucizero']) {
      await page.locator(`.pt-tab[data-boss="${boss}"]`).click();
      const fcs = await page.locator('.pt-cond .pt-rich').evaluateAll(els => els.map(e => { const i = e.querySelector('.tip-icon'); const r = i ? i.getBoundingClientRect() : null; return { bg: getComputedStyle(e).backgroundColor, pad: getComputedStyle(i || e).paddingLeft, w: r && r.width, h: r && r.height }; }));
      assert.ok(fcs.length && fcs.every(f => f.bg === 'rgba(0, 0, 0, 0)' && f.pad === '0px' && (f.w === null || (f.w === 16 && f.h === 16))), boss + ' condition icons are plain 16px squares: ' + JSON.stringify(fcs));
    }
    await expect(page.locator('.pt-card', { hasText: '파라다이스 로스트' }).first()).toContainText('는 빠른 해제 권장');
    await page.locator('.pt-tab[data-boss="versusia"]').click();
    for (const boss of ['tengen', 'lucizero', 'versusia']) {
      await page.locator(`.pt-tab[data-boss="${boss}"]`).click();
      await expect(page.locator('#tab-pattern')).not.toContainText('한 방');
      await expect(page.locator('#tab-pattern')).not.toContainText('데미지'); // spelled 대미지
      const ctNames = await page.locator('.pt-card.k-ct .pt-name').allInnerTexts();
      assert.ok(ctNames.every(n => n !== 'CT 기술' && /%|G[0-9]/.test(n)), boss + ' CT cards show their HP range: ' + ctNames);
      const txt = await page.locator('#tab-pattern').innerText();
      assert.ok(!/[↑↓!]/.test(txt.replace('이렇게요!', '')), boss + ': up/down said as UP / DOWN, no arrows or "!"');
      assert.ok(!/(소환 불가|오의 봉인|가드 불가|쇠약|[가-힣]+ 기운 Lv[+-]3|두 용 기운)/.test(txt), boss + ': debuffs / dragon energy shown as icons, not words');
      // CT cards come right after the opener of their HP range (time order), not after its later omens.
      const order = await page.locator('.pt-card .pt-name').allInnerTexts();
      const after = { tengen: ['육룡 두 마리 등장', '메토스 루제트 (100~40%)'], lucizero: ['디 엔드', '100~81%'], versusia: ['파괴의 시련', '100~81%'] }[boss];
      assert.equal(order[order.indexOf(after[0]) + 1], after[1], boss + ': CT card follows ' + after[0] + ': ' + order.join(' / '));
    }
    await page.locator('.pt-tab[data-boss="lucizero"]').click();
    const lz = await page.locator('.pt-card .pt-name').allInnerTexts();
    assert.equal(lz[lz.indexOf('묵시록의 나팔') + 1], '60~21%', '루시제로 60~21% CT right after 묵시록의 나팔');
    assert.equal(lz[lz.indexOf('안티바실레이아') + 1], '아키시온 아포칼립스 (20~0%)', '루시제로 20~0% CT right after 안티바실레이아');
    await expect(page.locator('.pt-card', { hasText: '안티바실레이아' })).toContainText('해제 시 해당 속성 시련과 HP 10% 하한 소거');
    await expect(page.locator('.pt-card', { hasText: '안티바실레이아' })).toContainText('시에테 등 강제 해제 X');
    await expect(page.locator('.pt-card', { hasText: '안티바실레이아' })).not.toContainText('같은 속성끼리');
    await expect(page.locator('.pt-card', { hasText: '디 엔드' }).first()).toContainText('해제 실패시 서브를 포함해 전원 사망');
    await page.locator('.pt-card', { hasText: '절대부정일 때' }).locator('.pt-sub .tip-icon.pt-inline').first().hover();
    await expect(page.locator('.float-tip.show')).toContainText('절대부정');
    await page.mouse.move(2, 2);
    await page.locator('.pt-card', { hasText: '세피로트 바니타스' }).locator('.pt-debuff').last().hover();
    await expect(page.locator('.float-tip.show')).toHaveText('소환 불가소환석 사용 불가');
    await page.mouse.move(2, 2);
    checks.push('패턴표 순서·아이콘: CT 카드는 그 HP 구간 시작 전조 바로 다음; 소환 불가·오의 봉인·쇠약·가드 불가·기운 Lv은 아이콘(커서 올리면 설명); ↑↓! 대신 UP/DOWN');
    await page.locator('.pt-tab[data-boss="tengen"]').click();
    await page.reload(); await ready();
    await expect(page.locator('#tab-pattern')).toBeVisible();
    assert.equal(await page.locator('.pt-memo-text[data-at="100%"]').inputValue(), '90% 전에 오의 아껴두기');
    assert.equal(await page.locator('.pt-memo-text[data-at="70%"]').inputValue(), '디스펠 캐릭 준비');
    checks.push('패턴표: 천원/루시제로/베르수시아 tabs with raid pictures; patterns sit in HP order along a vertical bar with % marks; one continuous memo runs the full bar with HP guide lines; memo is kept per boss after reopening');
    await page.setViewportSize({ width: 360, height: 2400 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(out, 'pattern.png') });
    await page.setViewportSize({ width: 360, height: 760 });
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      for (const tab of ['고전장', '탐색기', '계산기', '패턴표', '재료판', '항 체크', '저널']) {
        await page.getByRole('tab', { name: tab }).click();
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(over <= 0, `${tab} overflows by ${over}px at ${width}px`);
        // 1.45.0: no "…" on raid names, 고전장 numbers or 패턴표 phase names (슈퍼 바하무트, 12만 7,600, 하늘 용들의 시련 · 광륜 were cut at 300~320px)
        const cut = await page.evaluate(() => [...document.querySelectorAll('.sr-card .sr-name, .gw-stat b, .gw-stat small, .pt-phase span')]
          .filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 0.5).map(e => e.textContent.trim()));
        assert.deepEqual(cut, [], `${tab} text cut at ${width}px`);
      }
      const clippedTabs = await page.locator('.tile-text').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 0.5).map(e => e.textContent));
      assert.deepEqual(clippedTabs, [], `tab names cut at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    checks.push('고전장, 검색기, 패턴표 and the eight tabs fit at 300/360/480px (no tab name, raid name, honor or phase name cut)');
  },

  async stack({ page, context, ready, checks, outside }) {
    // 1.50.0 고기 계산기: typing changes numbers only, remembered after reopening
    await page.getByRole('tab', { name: '고전장' }).click();
    await expect(page.locator('#tab-gw .ribbon')).toHaveText(['단계별 정보', '속도 비교']);
    await page.getByRole('tab', { name: '계산기' }).click();
    const mtWatch = '.mt, .mt-big, .mt-row, .mt-row > *, .mt-goal, .mt .speed-sub, .mt-note';
    const mtBox = await boxes(page, mtWatch);
    await page.locator('[data-meat="goal"]').fill('20');
    await expect(page.locator('.mt-big b')).toHaveText(['1,925개', '500개']);
    await expect(page.locator('.mt-runs')).toHaveText(['94판', '385판', '25판']);
    await page.locator('[data-meat="meat"]').fill('500');
    await page.locator('[data-meat="clump"]').fill('300');
    await expect(page.locator('.mt-big b')).toHaveText(['350개', '220개']);
    await page.locator('[data-meat="now"]').fill('20');
    await expect(page.locator('.mt-big b')).toHaveText(['0개', '0개']);
    await page.locator('[data-meat="now"]').fill('');
    await page.locator('.mt-goal[data-stage="h200"]').click();
    await expect(page.locator('.mt-row b')).toHaveText(['EX+', '90헬', '200헬']);
    await expect(page.locator('.mt-big[data-need="clump"] b')).toHaveText('0개');
    await page.locator('[data-meat="goal"]').fill('9999');
    assert.deepEqual(await boxes(page, mtWatch), mtBox, '고기 계산기 moved');
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      const cutMt = await page.locator('.mt *').evaluateAll(els => els.filter(e => !e.children.length && e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
      assert.deepEqual(cutMt, [], `고기 계산기 text cut at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    checks.push('고기 계산기: 20억 → 고기 1,925 · 왕고기 500 (90헬 385판), 가진 고기만큼 빠짐, 200헬은 왕고기 0, 입력해도 칸이 안 움직임');

    // 재료판 (1.51.0: its own tab)
    await page.getByRole('tab', { name: '재료판' }).click();
    await page.locator('.ma-target[data-target="world"]').click();
    await expect(page.locator('.ma-item[data-item="nwq"] b')).toHaveText('90');
    const maWatch = '.ma-wrap, .ma-item, .ma-step, .ma-gname, .ma-target, .ma-all, .ma-top, .ma-notes li';
    // 1.62.0 (user: too much empty room): seven targets in one row, one-line steps, the two buttons in the checkbox line
    const tops = q => page.locator(q).evaluateAll(e => [...new Set(e.map(x => Math.round(x.getBoundingClientRect().top)))].length);
    assert.deepEqual([await tops('.ma-target'), await tops('.ma-step'), await tops('.ma-all')], [1, 1, 1]);
    assert.ok(await page.evaluate(() => document.querySelector('.ma-items').getBoundingClientRect().top - document.querySelector('.ma-wrap').getBoundingClientRect().top) < 190, 'the controls above the items stay low');
    const maBox = await boxes(page, maWatch);
    await page.locator('.ma-step[data-step="u5"]').click();
    await expect(page.locator('.ma-item[data-item="nwq"] b')).toHaveText('60');
    await expect(page.locator('.ma-item[data-item="sand"] b')).toHaveText('-');
    await expect(page.locator('.ma-all')).toHaveText(['모두 켜기', '모두 끄기']); // both always there (user, 1.53.0)
    assert.deepEqual(await boxes(page, maWatch), maBox, '육성 재료 moved when a step was switched off');
    // 1.52.0: many steps stand in rows (영입·돌파 / 초월 / 영역); a row's name switches the whole row
    await page.locator('.ma-target[data-target="eternal"]').click();
    await expect(page.locator('.ma-gname b')).toHaveText(['영입·돌파', '초월', '영역']);
    await expect(page.locator('.ma-item[data-item="adamant"] b')).toHaveText('1');
    const etBox = await boxes(page, maWatch);
    await page.locator('.ma-gname[data-group="영역"]').click();
    await expect(page.locator('.ma-gname[data-group="영역"] small')).toHaveText('0/5');
    await expect(page.locator('.ma-step[data-step^="r"][aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.ma-item[data-item="adamant"] b')).toHaveText('-');
    assert.deepEqual(await boxes(page, maWatch), etBox, '육성 재료 moved when a row was switched off');
    await page.locator('.ma-gname[data-group="영역"]').click();
    await expect(page.locator('.ma-item[data-item="adamant"] b')).toHaveText('1');
    {
    // 1.53.0 (user): 모두 끄기, and 필요한 재료만 위로 올리기 (needed items first, both halves in their usual order)
    const maOrder = () => page.locator('.ma-item').evaluateAll(e => e.map(x => [x.dataset.item, x.classList.contains('zero')]));
    const usual = (await maOrder()).map(x => x[0]);
    await page.locator('.ma-all[data-all="off"]').click();
    await expect(page.locator('.ma-step[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.ma-item:not(.zero)')).toHaveCount(0);
    await page.locator('.ma-step[data-step="r5"]').click();
    assert.deepEqual((await maOrder()).map(x => x[0]), usual, 'the order stays until the box is ticked');
    const pageH = () => page.evaluate(() => document.documentElement.scrollHeight), listH = await pageH();
    await page.getByLabel('필요한 재료만 위로 올리기').check();
    const moved = await maOrder(), need = moved.filter(x => !x[1]).length;
    assert.ok(need > 0 && need < moved.length && moved.every((x, i) => x[1] === (i >= need)), 'needed items first');
    assert.deepEqual(moved.map(x => x[0]), [...usual.filter(k => moved.some(m => m[0] === k && !m[1])), ...usual.filter(k => moved.some(m => m[0] === k && m[1]))]);
    assert.equal(await pageH(), listH, 'the list keeps its height');
    await page.reload(); await ready();
    await expect(page.getByLabel('필요한 재료만 위로 올리기')).toBeChecked();
    assert.deepEqual(await maOrder(), moved);
    await page.getByLabel('필요한 재료만 위로 올리기').uncheck();
    assert.deepEqual((await maOrder()).map(x => x[0]), usual);
    await page.locator('.ma-all[data-all="on"]').click();
    await expect(page.locator('.ma-step[aria-pressed="false"]')).toHaveCount(0);
    }
    await expect(page.locator('.ma-hint')).toHaveText('!커서를 올리면 뜨는 입수처는 틀렸을 수 있으니 주의해서 참고하세요.'); // 1.58.0 (user's words)
    await page.locator('.ma-target[data-target="world"]').click();
    await page.reload(); await ready();
    await expect(page.locator('.ma-target[data-target="world"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.ma-item[data-item="nwq"] b')).toHaveText('60');
    {
    // 1.55.0 (user): pressing an item shows where to get it, two places at most, and nothing on the page moves
    await page.locator('.ma-target[data-target="evoker"]').click();
    await expect(page.locator('.ma-gname b')).toHaveText(['소환석', '영입·돌파', '초월', '영역']);
    const before = await boxes(page, maWatch);
    const tip = page.locator('.float-tip');
    await page.locator('.ma-item[data-item="idean"]').click();
    await expect(tip).toHaveClass(/show/);
    await expect(tip.locator('b')).toHaveText('이데아');
    await expect(tip.locator('div')).toHaveText([/^① 샌드박스 존 문두스/, /^② 아카룸 EX 9-3 보스/]);
    await page.locator('.ma-item[data-item="nalhe"]').click();
    await expect(tip.locator('div')).toHaveCount(6);
    const tb = await tip.boundingBox();
    assert.ok(tb.x >= 0 && tb.x + tb.width <= 360 && tb.y >= 0 && tb.y + tb.height <= 760, 'the note stays on screen');
    await page.locator('#tab-material .ribbon').hover(); await page.locator('.ma-item[data-item="nalhe"]').blur();
    await expect(tip).not.toHaveClass(/show/);
    assert.deepEqual(await boxes(page, maWatch), before, '육성 재료 moved when an item was pressed');
    await page.locator('.ma-target[data-target="world"]').click();
    }
    for (const width of [300, 360, 480]) {
      await page.setViewportSize({ width, height: 760 });
      for (const t of await page.locator('.ma-target').all()) {
        await t.click();
        const bad = await page.locator('.ma-wrap *').evaluateAll(els => els.filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
        assert.deepEqual(bad, [], `육성 재료 text cut at ${width}px`);
      }
    }
    await page.setViewportSize({ width: 360, height: 760 });
    assert.ok(await page.locator('.ma-wrap img').evaluateAll(async is => { for (const i of is) { i.loading = 'eager'; await i.decode(); } return is.every(i => i.naturalWidth); }), 'material icons load');
    checks.push('재료판: 대상 7개, 줄 이름으로 한꺼번에, 단계를 끄고 켜면 합계만 바뀌고 칸은 그대로, 기억됨, 재료를 누르면 입수처');

    // 항 체크 (겹침 확인 in 1.53.0): sides per buff and element; picking changes colours and the fixed board only
    await page.getByRole('tab', { name: '항 체크' }).click();
    await expect(page.locator('#tab-stack .ribbon')).toHaveText('항 체크');
    await expect(page.locator('#tab-recommend .sk-wrap')).toHaveCount(0);
    const ek = (side, name) => page.locator(`.sk-card[data-side="${side}"] .ek-tile[aria-label^="${name},"]`).first();
    await expect(page.locator('.ek-el[data-el="F"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.ek-result')).toHaveText('같은 항은 하나만, 다른 항은 같이 적용돼요');
    const ekWatch = '.ek-list .sk-card, .ek-tile, .ek-el, .ek-buff, .ek-note'; // the board itself is sticky, so only its height is checked
    const boardH = () => page.locator('.ek-board').evaluate(e => e.offsetHeight);
    const ekBoard = await boardH();
    const ekBox = await boxes(page, ekWatch);
    await ek('a', '유엘').click();
    await expect(ek('a', '알라난')).toHaveClass(/near/);
    await expect(ek('b', '퍼시발')).not.toHaveClass(/near/);
    await ek('b', '퍼시발').click();
    await expect(page.locator('.ek-result')).toHaveText('모두 같이 적용돼요');
    await ek('a', '알라난').click();
    await expect(page.locator('.ek-result')).toHaveText('빨간 버프는 같은 항이라 하나만 적용돼요');
    await expect(page.locator('.ek-pick.bad')).toHaveCount(2);
    await expect(page.locator('.ek-info')).toHaveText('2알라난 · 어빌 A항 · 2어빌 · 전체 · 30%');
    await expect(page.locator('.ek-info .ek-skill')).toHaveCount(1); // the ability's icon
    assert.ok(await page.locator('.ek-tile').evaluateAll(t => t.filter(x => !x.closest('[data-side="su"], [data-side="ss"]') && !/베리$/.test(x.querySelector('.ek-name')?.textContent || '') && !x.querySelector('.ek-skill')).length === 0), 'every entry shows its skill icon');
    await ek('a', '알라난').click();
    await ek('b', '그레아').click(); // two self-only buffs sit on different characters
    await expect(page.locator('.ek-result')).toHaveText('모두 같이 적용돼요');
    assert.deepEqual(await boxes(page, ekWatch), ekBox, '겹치는 항 moved while picking');
    assert.equal(await boardH(), ekBoard, 'the picks board keeps its height');
    // nothing lies on the picture; the name stands right below it (user, 1.54.0)
    const covered = await page.locator('.ek-tile').evaluateAll(ts => ts.filter(t => { const p = t.querySelector('.ek-pic').getBoundingClientRect(); return [...t.querySelectorAll('.ek-name, .ek-skill, .ek-who, .ek-meta b')].some(e => e.getBoundingClientRect().top < p.bottom - .5); }).length);
    assert.equal(covered, 0, 'something lies over a face');
    const names = await page.locator('.ek-tile .ek-name').evaluateAll(ns => ns.map(n => { const p = n.parentElement.querySelector('.ek-pic').getBoundingClientRect(), r = n.getBoundingClientRect(); return { t: n.textContent, mid: Math.abs(r.left + r.width / 2 - p.left - p.width / 2) < 1, under: r.top >= p.bottom && r.top - p.bottom < 6 }; }));
    assert.ok(names.length > 50);
    assert.deepEqual(names.filter(n => !(n.mid && n.under)), [], 'names stand right below the picture');
    const SEASON = /수영복|유카타|할로윈|크리스마스|발렌타인|리미티드|드레스업|이벤트|배포|새 버전|[화수토풍광암]속성/;
    assert.deepEqual(names.filter(n => SEASON.test(n.t)), [], 'no season or element words on a name');
    // the ability's number sits at the top right of its icon; support skills and 오의 have none; amounts are shown (user, 1.61.0)
    const nos = await page.locator('.ek-tile .ek-skill').evaluateAll(is => is.map(i => { const n = i.querySelector('.ek-no'), a = i.getBoundingClientRect(), b = n && n.getBoundingClientRect();
      return { side: i.closest('.sk-card').dataset.side, no: n && n.textContent, right: !n || (b.left > a.left + a.width / 2 - 1 && b.top < a.top + 1 && b.bottom < a.top + a.height / 2) }; }));
    assert.ok(nos.filter(n => n.no).length > 20 && nos.every(n => n.right && (n.no === null || /^[1-4]$/.test(n.no))));
    assert.ok(nos.filter(n => ['ca', 'qA', 'qB', 'qC'].includes(n.side)).every(n => n.no === null), 'support skills and 오의 have no number');
    assert.ok(await page.locator('.ek-tile .ek-part').evaluateAll(ps => ps.length > 10 && ps.every(p => ['오의', '서폿', '스킬'].includes(p.textContent) && p.offsetWidth === 24 && p.scrollWidth <= 24)), 'the word stands in the icon\'s place');
    assert.ok(await page.locator('.ek-tile').evaluateAll(t => t.filter(x => x.querySelector('.ek-meta b')).length / t.length) > .85, 'amounts');
    // other buffs: 혼신 has two sides that work together
    await page.locator('.ek-buff[data-buff="hon"]').click();
    await expect(page.locator('.ek-info')).toHaveText('전체항과 단독항은 더해져요'); // 1.63.0: the buff's note sits in the empty board
    await expect(page.locator('.ek-pick:not(.empty)')).toHaveCount(0);
    await page.locator('.sk-card[data-side="T"] .ek-tile').first().click();
    await page.locator('.sk-card[data-side="S"] .ek-tile').first().click();
    await expect(page.locator('.ek-result')).toHaveText('모두 같이 적용돼요');
    // 1.54.0 (user): 증뎀 — 귀걸이 shares the 통상항 with the party buffs; 증폭 — 천사 무기 and the 천사항 supports exclude each other
    await page.locator('.ek-buff[data-buff="sup"]').click();
    await expect(page.locator('.ek-buff[data-buff="sup"]')).toHaveText('증뎀');
    await page.locator('.sk-card[data-side="std"] .ek-tile[aria-label^="귀걸이,"]').click();
    await page.locator('.sk-card[data-side="std"] .ek-tile:not([aria-label^="귀걸이,"])').first().click();
    await expect(page.locator('.ek-result')).toHaveText('빨간 버프는 같은 항이라 하나만 적용돼요');
    await expect(page.locator('.ek-more p')).toHaveCount(3);
    // 1.65.0 (user): which part of the weapon it is
    await page.locator('.ek-el[data-el="N"]').click();
    const supBox = await boxes(page, ekWatch);
    await page.locator('.ek-tile[aria-label^="발프검, 오의,"]').click();
    await expect(page.locator('.ek-tile[aria-label^="롬페야, 오의,"]')).toHaveClass(/near/);
    await expect(page.locator('.ek-tile[aria-label^="발프검, 무기 스킬,"]')).not.toHaveClass(/near/);
    await page.locator('.ek-tile[aria-label^="발프검, 무기 스킬,"]').click();
    await expect(page.locator('.ek-info')).toHaveText('스킬발프검 · 무기 스킬항 · 무기 스킬 · 전체 · 5만');
    await page.locator('.ek-tile[aria-label^="천원베리,"]').click();
    await expect(page.locator('.ek-result')).toHaveText('모두 같이 적용돼요');
    assert.deepEqual(await boxes(page, ekWatch), supBox, '증뎀 moved while picking');
    for (const width of [300, 400]) { await page.setViewportSize({ width, height: 760 }); assert.deepEqual(await page.locator('.ek-pick small').evaluateAll(x => x.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().width > e.parentElement.clientWidth + 1).map(e => e.textContent)), [], 'side names on the board at ' + width); }
    await page.setViewportSize({ width: 360, height: 760 });
    await page.locator('.ek-el[data-el="F"]').click();
    await page.locator('.ek-buff[data-buff="amp"]').click();
    await page.locator('.sk-card[data-side="se"] .ek-tile[aria-label^="천사 무기,"]').click();
    await page.locator('.sk-card[data-side="se"] .ek-tile[aria-label^="오메가 무기,"]').click();
    await expect(page.locator('.ek-result')).toHaveText('빨간 버프는 같은 항이라 하나만 적용돼요');
    const buffIds = await page.locator('.ek-buff').evaluateAll(b => b.map(x => x.dataset.buff));
    assert.deepEqual(buffIds, ['echo', 'amp', 'sup', 'hon', 'atk', 'ta', 'lim', 'cbg', 'def', 'cut']); // every buff whose sides the wiki confirms (user, 1.61.0)
    // 데미지 컷: kinds and sources each have their side
    await page.locator('.ek-buff[data-buff="cut"]').click();
    await page.locator('.sk-card[data-side="Ask"] .ek-tile').first().click();
    await page.locator('.sk-card[data-side="Nsk"] .ek-tile').first().click();
    await expect(page.locator('.ek-result')).toHaveText('모두 같이 적용돼요');
    for (const width of [300, 356, 360, 430, 480, 560, 760]) {
      await page.setViewportSize({ width, height: 760 });
      // 1.63.0 (user: wasted room): the first card starts right below the buttons and the board; icon and label stay inside their button
      const top = await page.evaluate(() => document.querySelector('.sk-card').getBoundingClientRect().top - document.querySelector('.ek-buffs').getBoundingClientRect().top);
      assert.ok(top <= (width >= 560 ? 160 : 215), `room above the cards at ${width}px: ${top}`);
      assert.deepEqual(await page.locator('.ek-buff').evaluateAll(bs => bs.filter(b => { const r = b.getBoundingClientRect(); return [...b.children].some(c => { const q = c.getBoundingClientRect(); return q.left < r.left + 1 || q.right > r.right - 1; }); }).map(b => b.textContent)), [], 'buff buttons at ' + width);
      // every buff in one pass inside the page; elements take turns so all of them are seen at each width
      const bad = await page.evaluate(() => { const out = []; const els = [...document.querySelectorAll('.ek-el')];
        [...document.querySelectorAll('.ek-buff')].forEach((b, i) => { b.click(); for (const e of i % 4 ? [els[i % 6], els[(i + 3) % 6]] : els) { e.click();
          for (const n of document.querySelectorAll('.ek-tile .ek-no')) { const p = n.getBoundingClientRect(), t = n.closest('.ek-tile').getBoundingClientRect(), b = n.closest('.ek-meta').querySelector('.ek-who').getBoundingClientRect(); if (p.right > t.right || p.right > b.left + .5) out.push('number touches something ' + n.closest('.ek-tile').textContent); }
          for (const x of document.querySelectorAll('.sk-wrap *:not(.ek-skill)')) if (x.clientWidth && x.scrollWidth > x.clientWidth + 1) out.push(b.dataset.buff + e.dataset.el + ' ' + x.className + ' ' + x.textContent.slice(0, 40)); } });
        return out; });
      assert.deepEqual(bad.slice(0, 12), [], `항 체크 text cut at ${width}px`);
    }
    await page.setViewportSize({ width: 360, height: 760 });
    checks.push('항 체크: 위키에 항이 적힌 버프 10종, 어빌 아이콘 오른쪽 위에 번호(서포트·오의 없음), 수치, 이름은 그림 아래·시즌/속성 표기 없음, 귀걸이(증뎀)·천사 무기(증폭)는 같은 항끼리 하나만, 고르면 같은 항은 빨강·다른 항은 같이 적용, 자신 전용끼리는 안 부딪힘, 칸은 안 움직임, 300~760px 잘림 없음');
  }
};

async function run(name) {
  const checks = [], errors = [], outside = [];
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gbf-helper-')); // removed again at the end
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true,
    viewport: { width: 360, height: 760 },
    args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`]
  });
  try {
    context.setDefaultTimeout(10000);
    // This browser hides its scroll bars but would still keep their place (1.59.2), so the widths below mean the page's own width. tests/web.cjs checks the real bars.
    await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html { scrollbar-gutter: auto !important; }'; document.head.append(s); }));
    context.on('request', r => { if (!/^(chrome-extension|data|blob):/.test(r.url())) outside.push(r.url()); });
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const base = `chrome-extension://${new URL(worker.url()).host}/`;
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + 'panel.html');
    const ready = () => page.waitForSelector('html[data-ready="1"]');
    await ready();
    await PARTS[name]({ page, context, ready, checks, outside });
    assert.deepEqual(errors, []);
    assert.deepEqual(outside, [], 'the extension must not request anything outside itself');
    checks.push('No script errors and no network requests outside the extension');
    console.log(`== ${name}\n` + checks.map(c => '✔ ' + c).join('\n'));
  } finally {
    await context.close();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}

(async () => {
  const wanted = process.argv.slice(2), queue = Object.keys(PARTS).filter(n => !wanted.length || wanted.includes(n));
  if (wanted.some(n => !PARTS[n])) throw new Error('parts: ' + Object.keys(PARTS).join(' '));
  const failed = [];
  const next = async () => { for (let n; (n = queue.shift());) await run(n).catch(e => { failed.push(n); console.error(`== ${n} FAILED`, e); }); };
  await Promise.all([next(), next(), next()]);
  if (failed.length) { console.error('failed: ' + failed.join(', ')); process.exitCode = 1; }
})();
