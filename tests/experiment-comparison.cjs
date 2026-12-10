const assert = require('node:assert/strict');
const { launchBrowser } = require('./browser.cjs');
const server = require('./static-server.cjs')();

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto('http://127.0.0.1:' + server.address().port);
    const urls = await page.locator('[aria-labelledby="stem-title"] a.launch').evaluateAll(
      links => links.map(link => link.href)
    );
    assert.equal(urls.length, 9);
    const tokens = ['--ui-page', '--ui-surface', '--ui-link', '--ui-accent', '--plot-theory', '--plot-observed'];
    const palette = () => page.locator('body').evaluate((body, tokens) =>
      tokens.map(token => getComputedStyle(body).getPropertyValue(token)), tokens);
    await page.goto(new URL('/dice-mean-lab/dice-mean-lab.html', urls[0]).href);
    const colors = {};
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      colors[scheme] = await palette();
    }
    for (const url of urls) {
      await page.goto(url);
      const panel = page.locator('.experiment-comparison');
      await panel.waitFor({ timeout: 20000 });
      const input = page.locator('#' + await panel.getAttribute('data-control'));
      const increment = Number(await panel.getAttribute('data-increment'));
      const baseline = Number(await input.inputValue());
      const values = panel.locator('dd');
      const buttons = panel.locator('button');
      const lines = () => panel.locator('polyline').evaluateAll(elements =>
        elements.map(element => element.getAttribute('points')));
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        assert.deepEqual(await palette(), colors[scheme]);
      }
      const start = await lines();
      assert.equal(start.length, 2);
      assert.ok(start[0].length && !/NaN|Infinity/.test(start[0]));
      assert.equal(start[0], start[1]);
      if (url.includes('/heat-diffusion/')) await page.locator('#source').click();
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 844 });
        const amount = width === 390 ? increment * 2 : increment;
        await panel.locator('.comparison-step input').fill(String(amount));
        const direction = await buttons.last().isEnabled() ? 1 : -1;
        await buttons.nth(direction === 1 ? 2 : 0).click();
        const expected = baseline + direction * amount;
        assert.ok(Math.abs(Number(await input.inputValue()) - expected) < 1e-8);
        assert.equal(parseFloat(await values.nth(1).textContent()), Number(expected.toFixed(4)));
        assert.equal(parseFloat(await values.last().textContent()), direction * amount);
        const changed = await lines();
        assert.ok(changed.every(line => line.length && !/NaN|Infinity/.test(line)));
        assert.notEqual(changed[0], changed[1], 'Different parameters should separate the curves');
        await buttons.nth(1).click();
        const restored = await lines();
        assert.equal(restored[0], restored[1]);
        assert.equal(Number(await input.inputValue()), baseline);
        assert.equal(parseFloat(await values.last().textContent()), 0);
        assert.ok(await buttons.nth(1).isDisabled());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      console.log('PASS', new URL(url).pathname);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(() => server.close());
