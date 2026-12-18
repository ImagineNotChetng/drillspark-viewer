import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { pathToFileURL } from 'node:url';

const node = id => '#diagram .node[data-id="' + id + '"]';
const row = id => '[data-row="' + id + '"]';

async function launch(t, mobile = false) {
  const b = await (mobile ? webkit : chromium).launch();
  const p = await b.newPage({offline:true,hasTouch:mobile,viewport:{width:mobile ? 390 : 1380,height:860}});
  const errors = [];
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
  t.after(async () => {
    await b.close();
    assert.deepEqual(errors, []);
  });
  await p.goto(pathToFileURL('dist/DrillSpark-Viewer.html').href);
  await p.waitForSelector(node('contract'));
  return p;
}

test('diagram trash confirms the selected step, removes only its edges and restores work on undo',async t => {
  const p = await launch(t);
  await p.click(node('contract'));
  await p.click('#remove-node');
  assert.equal(await p.textContent('#remove-name'), '契約単価を照合');
  assert.match(await p.textContent('#remove-impact'), /2本.*作業情報/);
  assert.ok(await p.isVisible('#remove-step .cancel:focus'));
  await p.keyboard.press('Escape');
  assert.ok(await p.isVisible(node('contract')));
  await p.click('#remove-node');
  await p.click('#confirm-remove');
  await p.waitForSelector(node('contract'),{state:'detached'});
  assert.equal(await p.locator(row('contract')).count(),0);
  assert.doesNotMatch(await p.getAttribute(row('review')+' .destination','title'),/個別契約/);
  assert.ok(await p.isVisible(node('submit')));
  await p.click('#undo');
  await p.waitForSelector(node('contract'));
  assert.equal(await p.inputValue(row('contract')+' .work-duration'),'15');
  assert.match(await p.inputValue(row('contract')+' .work-note'),/有効期限/);
  assert.match(await p.getAttribute(row('review')+' .destination','title'),/個別契約/);
});

test('right click or F2 opens details. Cancel keeps changes, confirming removes the complete subtree',async t => {
  const p = await launch(t);
  await p.click(node('approval'),{button:'right'});
  await p.fill('#quick-note','Pending edit');
  await p.click('#quick-remove');
  assert.match(await p.textContent('#remove-impact'),/子フロー.*2件/);
  await p.click('#remove-step .cancel');
  assert.equal(await p.inputValue('#quick-note'),'Pending edit');
  await p.click('#quick-submit');
  await p.waitForSelector(node('approval')+' title',{state:'attached'});
  await p.press(node('approval'),'F2');
  await p.click('#quick-remove');
  await p.click('#confirm-remove');
  await p.waitForSelector(node('approval'),{state:'detached'});
  assert.equal(await p.textContent('#count'),'3');
  assert.equal(await p.locator('#quick[open]').count(),0);
  await p.keyboard.press('Control+z');
  await p.waitForSelector(node('approval'));
  assert.equal(await p.textContent('#count'),'5');
  assert.equal(await p.inputValue(row('approval')+' .work-note'),'Pending edit');
  await p.click(node('approval'));
  await p.waitForSelector(node('exception'));
});

test('keyboard removal stays inside the diagram, protects inputs and the only step', async t => {
  const p = await launch(t);
  await p.click(node('review'));
  await p.keyboard.press('Delete');
  await p.waitForSelector('#remove-step');
  await p.click('#remove-step .cancel');
  await p.click(row('review')+' .step-field');
  await p.keyboard.press('Backspace');
  assert.equal(await p.isVisible('#remove-step'),false);
  await p.keyboard.press('Control+z');
  await p.waitForSelector('#direct:enabled');
  await p.click(node('review'));
  await p.keyboard.press('Backspace');
  await p.click('#confirm-remove');
  await p.waitForSelector(node('review'),{state:'detached'});
  await p.click('#undo');
  await p.setInputFiles('#choose',{name:'only.mmd',mimeType:'text/plain',buffer:Buffer.from('flowchart TD\nA[Only]')});
  await p.waitForSelector(node('A'));
  await p.click(node('A'));
  assert.equal(await p.isVisible('#remove-node'),false);
  await p.keyboard.press('Delete');
  assert.equal(await p.isVisible('#remove-step'),false);
  await p.dblclick(node('A'));
  assert.ok(await p.isDisabled('#quick-remove'));
});

test('mobile diagram has touch deletion, undo and redo, plus safe help and sidebar links',async t => {
  const p = await launch(t,true);
  await p.tap(node('standard'));
  await p.tap('#remove-node');
  await p.tap('#confirm-remove');
  await p.waitForSelector(node('standard'),{state:'detached'});
  await p.tap('#graph-undo');
  await p.waitForSelector(node('standard'));
  assert.equal(await p.inputValue(row('standard')+' .work-cost'),'500');
  await p.tap('#graph-redo');
  await p.waitForSelector(node('standard'),{state:'detached'});
  await p.tap('#direct');
  await p.tap(node('quote'));
  await p.tap('#quick-remove');
  assert.match(await p.textContent('#remove-impact'),/子フロー/);
  await p.tap('#remove-step .cancel');
  await p.tap('#quick .cancel');
  await p.tap('#menu');
  assert.ok(await p.isVisible('footer a[href="https://drillspark.io/ja"]'));
  assert.ok(await p.isVisible('footer a[href="https://github.com/jackasser/drillspark-viewer"]'));
  await p.tap('#close');
  await p.tap('#language');
  await p.tap('#about');
  assert.ok(await p.isVisible('#info a[href="https://drillspark.io/en"]'));
  assert.ok(await p.isVisible('#info a[href="https://jackasser.github.io/drillspark-viewer/"]'));
  for (const link of await p.locator('.project-links a').all()) {
    assert.equal(await link.getAttribute('target'),'_blank');
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
});
