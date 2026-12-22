// The website version (plain page, localStorage): two browser tabs keep each other's changes, and icons work by touch.
// Run in the project folder: node tests/web.cjs
const { chromium } = require('playwright');
const { expect } = require('playwright/test');
const assert = require('node:assert/strict');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
(async () => {
  const server = http.createServer((q, r) => {
    const file = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { r.statusCode = 404; r.end(); return; }
    r.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    r.end(fs.readFileSync(file));
  }).listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  const url = `http://127.0.0.1:${server.address().port}/panel.html`;
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] }); // real scroll bars, see 1.59.2 below
  try {
    const open = async context => { const p = await context.newPage(); await p.goto(url); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); return p; };
    const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('gbfHelper')));

    const desk = await browser.newContext({ viewport: { width: 900, height: 900 } });
    const a = await open(desk), b = await open(desk);
    await a.locator('[data-tab="gacha"]').click();
    await a.locator('[data-meat="goal"]').fill('12');
    await b.locator('[data-tab="material"]').click();
    await b.locator('.ma-target[data-target="opus"]').click();
    await expect.poll(async () => { const s = await saved(b); return [s.gw.meat.goal, s.material.target]; }).toEqual(['12', 'opus']);
    await expect(b.locator('[data-meat="goal"]')).toHaveValue('12');
    await expect(a.locator('.ma-target[data-target="opus"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(a.locator('#tab-gacha')).toBeVisible(); // each browser tab stays on the page it shows
    await expect(b.locator('#tab-material')).toBeVisible();
    // 1.59.2: pages with and without a scroll bar sit at the same place
    for (const width of [900, 400]) {
      await b.setViewportSize({ width, height: 900 });
      const seen = [];
      for (const t of await b.locator('.ma-target').all()) { await t.click(); seen.push(await b.evaluate(() => { const r = document.getElementById('tab-material').getBoundingClientRect(); return { at: `${r.left} ${r.width}`, long: document.documentElement.scrollHeight > innerHeight }; })); }
      assert.equal(new Set(seen.map(s => s.at)).size, 1, '재료판 does not move sideways: ' + JSON.stringify(seen));
      assert.equal(new Set(seen.map(s => s.long)).size, 2, 'both long and short pages were compared');
    }
    await b.setViewportSize({ width: 900, height: 900 });
    await b.locator('.ma-target[data-target="opus"]').click();
    // going back to an earlier value in the other tab counts as a change too
    await a.locator('[data-tab="gacha"]').click();
    await a.locator('[data-meat="goal"]').fill('1');
    await expect(b.locator('[data-meat="goal"]')).toHaveValue('1');
    await a.locator('[data-meat="goal"]').fill('12');
    await expect(b.locator('[data-meat="goal"]')).toHaveValue('12');
    // unreadable saved text is kept aside, not thrown away
    await a.close(); await b.evaluate(() => localStorage.setItem('gbfHelper', '{broken'));
    await b.close();
    const c = await open(desk);
    assert.equal(await c.evaluate(() => localStorage.getItem('gbfHelper-broken')), '{broken');
    await desk.close();
    console.log('✔ 웹사이트 두 탭: 서로의 변경이 남고, 보던 탭은 그대로, 읽을 수 없는 저장 내용은 따로 보관');

    const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    const p = await open(phone);
    await p.locator('[data-tab="pattern"]').tap();
    await expect(p.locator('.pt-head-stamp')).toContainText('각 아이콘을 누르면');
    const icons = p.locator('#ptBoard .pt-debuff'), tip = p.locator('.float-tip');
    const size = await icons.first().boundingBox();
    assert.ok(size.width >= 20 && size.height >= 20, 'icons are bigger on a phone');
    for (const k of [0, 1]) {
      await icons.nth(k).tap();
      await p.waitForTimeout(150); // the note used to close right after the tap
      await expect(tip).toHaveClass(/show/);
      await expect(tip.locator('b')).toHaveText((await icons.nth(k).getAttribute('aria-label')).split(':')[0]);
    }
    // a tap just outside the picture still counts
    await p.locator('.pt-head b').tap();
    await expect(tip).not.toHaveClass(/show/);
    const r = await icons.first().boundingBox();
    await p.touchscreen.tap(r.x + r.width / 2, r.y - 3);
    await expect(tip).toHaveClass(/show/);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    await phone.close();
    console.log('✔ 휴대폰 패턴표: 아이콘이 커지고, 누르면 설명이 뜨고, 다른 곳을 누르면 닫힘');
  } finally {
    await browser.close(); server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
