import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const path = file => pathToFileURL(resolve(file)).href;
const viewer = path('dist/DrillSpark-Viewer.html');

async function launch(t, engine = chromium, width = 1380) {
  mkdirSync('test-results', { recursive: true });
  const browser = await engine.launch();
  const page = await browser.newPage({ offline: true, viewport: { width, height: 860 } });
  page.setDefaultTimeout(5500);
  const issues = [];
  page.on('pageerror', err => issues.push(err.message));
  page.on('request', request => { if (!request.url().startsWith('file:')) issues.push(request.url()); });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(issues, []);
  });
  await page.goto(viewer);
  await page.waitForSelector('#diagram');
  return page;
}

async function download(page, button, file) {
  const pending = page.waitForEvent('download');
  await page.click(button);
  await (await pending).saveAs('test-results/' + file);
}

const row = id => '#rows [data-row="' + id + '"] ';
const name = id => row(id) + 'input';

async function openWeb(t, engine, width, fragment = '') {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width, height: 860 } });
  page.setDefaultTimeout(6000);
  const problems = [];
  page.on('pageerror', err => problems.push(err.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://editor.test' || url.search || !['/', '/saved'].includes(url.pathname)) {
      problems.push(url.href);
      return route.abort();
    }
    const file = url.pathname === '/' ? 'dist/DrillSpark-Viewer.html' : 'test-results/web-edit.html';
    return route.fulfill({ path: file, contentType: 'text/html; charset=utf-8' });
  });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(problems, []);
  });
  await page.goto('https://editor.test/' + fragment);
  await page.waitForSelector('#rows input');
  await page.waitForSelector('#diagram', { state: width < 960 ? 'hidden' : 'visible' });
  return page;
}

test('web editor starts from a selected step, protects work and saves an offline copy', async t => {
  const page = await openWeb(t, chromium, 1380, '#blank');
  assert.equal(await page.locator('#rows tr').count(), 1);
  await page.waitForSelector(name('n1') + ':focus');
  await page.keyboard.type('Collect');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Ship');
  await page.waitForSelector('#diagram text:text-is("Ship")');
  assert.equal(await page.inputValue(name('n1')), 'Collect');
  page.once('dialog', dialog => dialog.dismiss());
  await page.evaluate(() => { location.hash = ''; });
  await page.waitForURL('https://editor.test/#blank');
  assert.equal(await page.inputValue(name('n2')), 'Ship');
  await page.click('#save');
  await download(page, '#confirm .primary', 'web-edit.html');
  await page.goto('https://editor.test/saved#blank');
  await page.waitForSelector('#diagram text:text-is("Ship")');
  assert.equal(await page.inputValue(name('n1')), 'Collect');
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
});

test('web opens the table on phones and can switch from the sample to a blank flow', async t => {
  const page = await openWeb(t, webkit, 390);
  await page.waitForSelector(name('quote'));
  await page.click('#view-graph');
  await page.waitForSelector('#diagram [data-id=quote]');
  await page.evaluate(() => { location.hash = 'blank'; });
  await page.waitForSelector(name('n1'));
  await page.fill(name('n1'), 'Receive');
  await page.click('#view-graph');
  await page.waitForSelector('#diagram text:text-is("Receive")');
});

test('edit labels and conditions on the sample, undo and restore a deleted subtree', async t => {
  const page = await launch(t);
  await page.click('#diagram [data-id=review]');
  assert.equal(await page.locator(name('review') + ':focus').count(), 1);
  await page.fill(name('approval'), 'Check 10% + 0');
  await page.waitForSelector('#diagram [data-id=approval] text:text-is("Check 10% + 0")');
  assert.equal(await page.textContent('#tree [data-page=approval]'), 'Check 10% + 0');
  await page.click(row('review') + '.destination');
  assert.equal(await page.locator('#link-rows input').count(), 3);
  await page.locator('#link-rows input').nth(1).fill('<br>');
  await page.click('#connections .primary');
  await page.waitForSelector('#link-error');
  await page.locator('#link-rows input').nth(1).fill('Discount');
  await page.click('#connections .primary');
  await page.waitForSelector('#diagram text:text-is("Discount")');
  await page.click('#undo');
  await page.waitForFunction(() => !document.querySelector('#diagram').textContent.includes('Discount'));
  await page.click('#redo');
  await page.waitForSelector('#diagram text:text-is("Discount")');
  page.once('dialog', dialog => dialog.dismiss());
  await page.click(row('approval') + 'button:last-child:not(.destination)');
  assert.equal(await page.textContent('#count'), '5');
  page.once('dialog', dialog => dialog.accept());
  await page.click(row('approval') + 'td:last-child button:last-child');
  assert.equal(await page.textContent('#count'), '3');
  await page.keyboard.press('Control+z');
  assert.equal(await page.textContent('#count'), '5');
  await page.click(row('approval') + '.nested');
  await page.waitForSelector(name('exception'));
  await page.fill(name('exception'), 'Level 3');
  await page.click('#back');
  await page.waitForSelector(name('approval'));
  assert.equal(await page.inputValue(name('approval')), 'Check 10% + 0');
  await page.keyboard.press('Control+s');
  await download(page, '#confirm .primary', 'sample-edited.html');
  await page.goto(path('test-results/sample-edited.html'));
  await page.click('#diagram [data-id=approval]');
  await page.waitForSelector(name('exception'));
  assert.equal(await page.inputValue(name('exception')), 'Level 3');
  await page.fill(name('exception'), 'Edited again');
  await page.waitForSelector('#diagram text:text-is("Edited again")');
});

test('new document, single-column paste, child creation, ZIP and another import', async t => {
  const page = await launch(t);
  await page.click('#new');
  await page.fill('#project-input','Shipping');
  await page.click('#name-apply');
  await page.waitForSelector(name('n1'));
  assert.equal(await page.textContent('#title'), 'Shipping');
  await page.locator(name('n1')).evaluate(node => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'Receive\r\nInspect\r\nSend\r\n');
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  });
  await page.waitForSelector(name('n3'));
  await page.selectOption(row('n2') + 'select', 'diamond');
  await page.click('#add-row');
  await page.fill(name('n4'), 'Hold');
  await page.click(row('n2') + '.destination');
  await page.fill('#link-rows input','Good');
  await page.click('#add-link');
  await page.locator('#link-rows select').nth(1).selectOption('n4');
  await page.locator('#link-rows input').nth(1).fill('Review');
  await page.click('#add-link');
  await page.locator('#link-rows button').first().click();
  assert.equal(await page.locator('#link-rows input').first().inputValue(), 'Review');
  await page.locator('#link-rows select').nth(1).selectOption('n3');
  await page.locator('#link-rows input').nth(1).fill('Good');
  await page.screenshot({ path: 'test-results/links.png' });
  await page.click('#connections .primary');
  await page.waitForSelector('#diagram text:text-is("Review")');
  await page.click(row('n3') + 'td:last-child button:first-child');
  await page.waitForSelector(name('n5'));
  await page.fill(name('n5'), 'Label');
  await page.press(name('n5'), 'Enter');
  await page.fill(name('n6'), 'Pack');
  await page.waitForSelector('#diagram text:text-is("Pack")');
  page.once('dialog', dialog => dialog.dismiss());
  await page.setInputFiles('#choose', 'dist/sample.zip');
  assert.equal(await page.inputValue(name('n6')), 'Pack');
  await download(page, '#zip', 'work.zip');
  assert.equal(await page.isVisible('#dirty'), false);
  await page.setInputFiles('#choose', 'test-results/work.zip');
  await page.waitForSelector(name('n2'));
  assert.equal(await page.inputValue(row('n2') + 'select'), 'diamond');
  await page.click('#diagram [data-id=n3]');
  await page.waitForSelector('#diagram text:text-is("Pack")');
  assert.equal(await page.locator('#rows tr').count(), 2);
  assert.equal(await page.isDisabled('#undo'), true);
});

test('phone editing switches back to the chart and supports typing after undo', async t => {
  const page = await launch(t, webkit, 390);
  await page.click('#view-table');
  await page.waitForSelector(name('quote'));
  await page.screenshot({ path: 'test-results/phone-table.png' });
  await page.fill(name('quote'),'Estimate');
  await page.click('#undo');
  assert.notEqual(await page.inputValue(name('quote')), 'Estimate');
  await page.click('#redo');
  await page.click('#view-graph');
  await page.waitForSelector('#diagram text:text-is("Estimate")');
  await page.click('#diagram [data-id=quote]');
  await page.waitForSelector('#diagram [data-id=q1]');
  await page.click('#view-table');
  await page.fill(name('q1'),'Request');
  await page.click('#view-graph');
  await page.waitForSelector('#diagram text:text-is("Request")');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
});

test('complex diagrams cannot be silently normalized by table edits', async t => {
  const page = await launch(t);
  const buffer = Buffer.from('flowchart TD\nsubgraph Group\nA --> B\nend');
  await page.setInputFiles('#choose', { name: 'group.mmd', mimeType: 'text/plain', buffer });
  await page.waitForSelector('#read-only');
  assert.equal(await page.locator('#rows tr').count(), 0);
  assert.equal(await page.locator('#diagram .node').count(), 2);
  assert.equal(await page.isVisible('#add-row'), false);
});
