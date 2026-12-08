const assert = require('node:assert/strict');
const {launchBrowser} = require('../tests/browser.cjs');
const server = require('../tests/static-server.cjs')();

async function checkMode(browser, root, rows) {
  const total = rows === 14 ? 640 : 1000;
  const page = await browser.newPage({viewport:{width:390, height:700}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const old = 'galton-board-' + total + '-' + rows + '-rows';
    await page.goto(root + '/' + old + '/' + old + '.html');
    await page.waitForURL('**/galton-lab.html?mode=' + rows);
    await page.waitForSelector('#startup-status', {state:'hidden'});
    assert.equal(await page.locator('[aria-current="page"]').getAttribute('data-mode'), String(rows));
    assert.equal(await page.locator('#stage canvas').count(), 1);
    await page.locator('#pause').focus();
    await page.keyboard.press('Enter');
    const snapshot = () => page.evaluate(() => {
      const key = Object.keys(window).find(name => /^__galtonBoard.*Stats$/.test(name));
      const {sample, settled, bins, paused, speed} = window[key];
      return {sample, settled, bins, paused, speed};
    });
    const paused = await snapshot();
    if (rows !== 14) assert.equal(paused.paused, true);
    await page.waitForTimeout(200);
    assert.deepEqual(await snapshot(), paused);
    await page.locator('#speed').click();
    assert.equal(await page.locator('#speed').innerText(), '2×');
    if (rows !== 14) assert.equal((await snapshot()).speed, 2);
    await page.locator('#pause').click();
    await page.waitForFunction(() => Number(document.getElementById('progress').value) > 0, null, {timeout:120000});
    const running = await snapshot();
    assert.equal(running.bins.reduce((a,b) => a+b, 0), running.settled);
    await page.waitForFunction(() => document.getElementById('run-state').textContent === '완료', null, {timeout:180000});
    const result = await snapshot();
    assert.equal(result.settled, total);
    assert.equal(result.bins.reduce((a,b) => a+b, 0), total);
    const values = await page.locator('#values tr').evaluateAll(trs =>
      trs.map(tr => [...tr.cells].map(cell => Number(cell.textContent))));
    assert.equal(values.length, rows + 1);
    assert.deepEqual(values.map(row => row[1]), result.bins);
    assert(Math.abs(values.reduce((sum,row) => sum + row[2], 0) - total) < values.length * 0.005);
    const seed = await page.locator('#seed').textContent();
    await page.locator('#reset').click();
    assert.notEqual(await page.locator('#seed').textContent(), seed);
    assert.equal((await snapshot()).settled, 0);
    const other = rows === 12 ? 23 : 12;
    await page.locator('[data-mode="' + other + '"]').click();
    await page.waitForURL('**/galton-lab.html?mode=' + other);
    assert.equal(new URL(page.url()).searchParams.get('mode'), String(other));
    await page.goBack();
    assert.equal(new URL(page.url()).searchParams.get('mode'), String(rows));
    assert.deepEqual(errors, []);
    console.log('PASS', rows + '단', total + '개');
  } finally { await page.close(); }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await launchBrowser();
  try {
    for (const rows of [12, 23, 14]) await checkMode(browser, 'http://127.0.0.1:' + server.address().port, rows);
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
