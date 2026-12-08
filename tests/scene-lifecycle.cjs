const assert = require('node:assert/strict');
const { launchBrowser } = require('./browser.cjs');
const staticServer = require('./static-server.cjs');

const names = ['ancient-cliff-sanctuary', 'ruined-portal-test-chamber', 'galton-board-640-14-rows'];
const controls = '.controls :is(button,input,select)';

async function checkFailure(browser, url, mode) {
  const page = await browser.newPage();
  try {
    if (mode === 'cdn') {
      await page.route('https://unpkg.com/**', route => route.abort());
    } else {
      await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          if (type.startsWith('webgl')) return null;
          return getContext.call(this, type, ...args);
        };
      });
    }
    await page.goto(url);
    const status = page.locator('#startup-status').filter({ hasText: mode === 'cdn' ? '인터넷 연결' : 'WebGL' });
    await status.waitFor();
    assert.equal(await page.locator(controls + ':enabled').count(), 0);
    await page.locator('header a').click();
    await page.locator('.launch').first().waitFor();
  } finally { await page.close(); }
}

async function checkScene(browser, url, name) {
  const page = await browser.newPage({viewport: {width: 390, height: 600}, reducedMotion: 'reduce'});
  try {
    // Count only the demo's own animation callbacks, excluding the renderer's internal RAF.
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      const cancel = window.cancelAnimationFrame.bind(window);
      const pending = new Set();
      window.sceneFrames = {pending, count: 0};
      window.requestAnimationFrame = callback => {
        if (callback.name !== 'animate') return request(callback);
        const id = request(now => {
          pending.delete(id);
          window.sceneFrames.count++;
          callback(now);
        });
        pending.add(id);
        return id;
      };
      window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
      window.addEventListener('pageshow', event => { window.cachedReturn = event.persisted; });
    });
    await page.goto(url);
    await page.waitForFunction(() => document.getElementById('startup-status').hidden);
    assert.equal(await page.locator(controls + ':disabled').count(), 0);
    if (name.startsWith('galton')) {
      await page.locator('#reset').click();
      assert.equal(await page.locator('#stage canvas').count(), 1);
      return;
    }
    for (const paused of [false, true]) {
      if (paused) await page.locator('#pause').click();
      const count = await page.evaluate(() => {
        const transition = type => dispatchEvent(new PageTransitionEvent(type, {persisted: true}));
        transition('pagehide');
        const hidden = sceneFrames.pending.size;
        transition('pageshow');
        transition('pageshow');
        return { hidden, visible: sceneFrames.pending.size, before: sceneFrames.count };
      });
      assert.equal(count.hidden, 0);
      assert.equal(count.visible, 1);
      await page.waitForFunction(before => sceneFrames.count > before, count.before);
      assert.equal(await page.locator('#stage canvas').count(), 1);
      assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), String(paused));
    }
    await page.locator('header a').click();
    await page.locator('.launch').first().waitFor();
    await page.evaluate(() => history.back());
    // A restored page fires pageshow without replaying the load event.
    await page.waitForURL(url, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.getElementById('startup-status')?.hidden && typeof cachedReturn === 'boolean');
    const cached = await page.evaluate(() => cachedReturn);
    if (cached) assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#stage canvas').count(), 1);
    console.log(name, 'real navigation cache hit:', cached);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', {persisted:false})));
    assert.equal(await page.locator('#stage canvas').count(), 0);
  } finally { await page.close(); }
}

async function main() {
  const server = staticServer();
  const browser = await launchBrowser({ignoreDefaultArgs: ['--disable-back-forward-cache']});
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    for (const name of names) {
      const url = 'http://127.0.0.1:' + server.address().port + '/' + name + '/' + name + '.html';
      await checkFailure(browser, url, 'cdn');
      await checkFailure(browser, url, 'webgl');
      await checkScene(browser, url, name);
      console.log('PASS', name);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
