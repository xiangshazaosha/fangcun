/* Real browser tests for the default catalogue, cross-origin file frames and timeline interruption.
   Run: node tests/atlas_regression.cjs <gallery-directory> [snapshot-directory] */
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const measureLayout = require('../scripts/measure_layout.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(process.argv[2]);
const out = path.resolve(process.argv[3] || '.qa/atlas');
const local = pathToFileURL(root + path.sep).href;
const errors = [];
fs.mkdirSync(out, { recursive:true });

async function open(browser, url) {
  const page = await browser.newPage({viewport:{width:1360,height:860},serviceWorkers:'block',hasTouch:true});
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const base = url.startsWith('file:') ? local : new URL(url).origin + '/';
  await page.route('**/*', route => {
    const target = route.request().url();
    if (target === url || target.startsWith(base) || target.startsWith('data:')) return route.continue();
    errors.push('Outside test root: '+target);
    return route.abort();
  });
  // Exercise the button without reading or replacing the machine's clipboard.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard',
    { value:{ writeText:async value => {window.copiedBrief = value;} }, configurable:true }));
  await page.goto(url);
  return page;
}

async function catalogue(browser, url, full) {
  const page = await open(browser,url);
  const frame = () => page.frameLocator('#stage');
  const view = async () => (await page.locator('#stage').elementHandle()).contentFrame();
  const shot = name => page.screenshot({path:path.join(out,name+'.png')});
  const wait = (style,i) => frame().locator('.slide.active[data-page="'+i+'"]').waitFor()
    .then(() => page.waitForFunction(([style,i]) =>
      document.querySelector('#full').getAttribute('href') === style+'/index.html?page='+i,[style,i]));
  const show = async (style,i) => {
    await page.locator('#chapters button').nth(i).click();
    await wait(style,i);
  };
  const scrub = async v => {
    await page.locator('#seek').fill(String(v));
    await (await view()).waitForFunction(() => FangcunMotion.status().paused);
  };
  const styles = await page.locator('#list button').evaluateAll(els => els.map(e => e.dataset.id));
  assert.deepEqual(styles,['folio','signal','press','frame']);
  if (await page.locator('#looks').isVisible()) await page.locator('#looks').click();
  await wait(styles[0],0);
  await scrub(1000);
  await (await view()).evaluate(() => document.fonts.ready);
  if (full) await shot('atlas-wide');
  for (const id of styles) {
    if (id !== styles[0]) {
      await page.locator('[data-id='+id+']').click();
      await wait(id,3); // always compare the same page
    }
    await show(id,0);
    const sub = await view();
    await sub.evaluate(() => document.fonts.ready);
    const bounds = await frame().locator('#deckStage').boundingBox(), pane = await page.locator('#stage').boundingBox();
    assert(Math.abs(bounds.width - pane.width) < 2 && Math.abs(bounds.height - pane.height) < 2);
    await scrub(385);
    const first = await sub.evaluate(() => document.getAnimations().map(a => a.currentTime));
    assert(first.length >= 2 && first.every(t => t > 0));
    await page.locator('#play').click();
    await sub.waitForFunction(() => !FangcunMotion.status().paused);
    await page.selectOption('#recipe','none');
    await sub.waitForFunction(() => FangcunMotion.status().mode === 'none');
    assert(await page.locator('#seek').isDisabled());
    await page.click('#restore');
    await sub.waitForFunction(() => FangcunMotion.status().mode !== 'none');
    await page.click('#copy');
    const brief = await page.evaluate(() => window.copiedBrief);
    assert(brief.includes('--style '+id));
    assert(!brief.includes((await frame().locator('.slide.cover h1').textContent())));
    await page.click('#openBrief');
    await page.click('[data-kind=hero]');
    assert((await page.locator('#prompt').inputValue()).length > 500);
    await page.click('[data-kind=detail]');
    assert((await page.locator('#prompt').inputValue()).length > 400);
    await page.click('[data-kind=brief]');
    assert.equal(await page.locator('#prompt').inputValue(), brief);
    await page.keyboard.press('Escape');
    await show(id,3);
    await frame().locator('.slide.active .tour button').nth(1).click();
    assert.equal(await frame().locator('.slide.active .tour [aria-pressed=true]').count(),1);
  }
  if (full) {
    const sub = await view();
    const ids = await page.evaluate(() => Object.keys(FangcunAtlas.recipes));
    for (const mode of ids.filter(s => s !== 'none')) {
      const kind = {bridge:2,line:2,relay:4,contour:1,shutter:3,scale:5,settle:6}[mode] ?? 0;
      await show('frame',kind);
      await page.selectOption('#recipe',mode);
      await sub.waitForFunction(m => FangcunMotion.status().mode === m,mode);
      await scrub(490);
      const unexpected = await sub.evaluate(() => document.getAnimations().filter(a => a.playState !== 'paused')
        .map(a => [a.constructor.name, a.effect.target.className, a.playState]));
      assert.deepEqual(unexpected,[],mode+' '+JSON.stringify(unexpected));
      await scrub(900);
      await sub.waitForFunction(() => document.getAnimations().some(a =>
        Math.abs(a.currentTime - FangcunMotion.status().duration*.9) < 2));
      await page.click('#play');
    }
    await show('frame', 3);
    for (const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width, height:844});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'overflow at '+width);
      if (width === 390) {
        await scrub(1000);
        await shot('atlas-phone');
        await page.tap('#openBrief');
        assert(await page.locator('#drawer').evaluate(e => e.clientWidth+1 >= e.scrollWidth));
        await shot('atlas-prompt');
        await page.keyboard.press('Escape');
      }
    }
  }
  await page.close();
}

async function proof(browser) {
  // Capture four live cover documents at rest. No montage of third-party screenshots.
  const sheet = path.join(out,'four-covers.html');
  fs.writeFileSync(sheet,'<!doctype html><meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:16px;background:#fff}'+
    'iframe{display:block;width:800px;height:450px;border:0}</style>' +
    ['folio','signal','press','frame'].map(id=>'<iframe src="'+local+id+'/index.html?atlas=1"></iframe>').join(''));
  const page = await open(browser,pathToFileURL(sheet).href);
  await page.setViewportSize({width:1616,height:916});
  const frames = page.frames().slice(1);
  assert.equal(frames.length,4);
  for (const frame of frames) {
    await frame.waitForFunction(() => window.FangcunMotion && window.YanDeck.state().page===0);
    await frame.evaluate(async () => {
      FangcunMotion.finish();
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.active img')].map(img => img.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  await page.screenshot({path:path.join(out,'four-covers.png')});
  await page.close();
}

async function solo(browser) {
  for (const id of ['folio','signal','press','frame']) {
    const page = await open(browser,local+id+'/index.html');
    await page.waitForFunction(() => window.FangcunMotion);
    await page.locator('[data-next]').click();
    await page.waitForFunction(() => YanDeck.state().page===1);
    await page.click('#contents');
    assert(await page.locator('#menu [aria-current]').evaluate(b => b === document.activeElement));
    await page.keyboard.press('Escape');
    assert(await page.locator('#contents').evaluate(b => b === document.activeElement));
    await page.click('#contents');
    await page.locator('#chapters button').nth(2).click();
    await page.waitForFunction(() => YanDeck.state().page===2 && YanDeck.state().step===0);
    await page.keyboard.press('PageDown');
    assert.equal(await page.evaluate(() => YanDeck.state().step),1);
    await page.click('#replay');
    assert.equal(await page.locator('.slide.active [data-build]:not([inert])').count(),1);
    await page.click('#calm');
    assert.equal(await page.evaluate(() => document.getAnimations().length),0);
    await page.click('#calm');
    await page.evaluate(async () => {
      for (const n of [0,1,2,4,5,0,3,7,0]) {YanDeck.goTo(n,true); await Promise.resolve();}
    });
    assert(await page.evaluate(() => document.getAnimations().every(a => a.effect.target.closest('.active'))));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => FangcunMotion.status().calm);
    await page.evaluate(() => YanDeck.goTo(3,true));
    await page.locator('.slide.active .tour button').last().click();
    assert(await page.locator('#replay').isDisabled());
    assert.equal(await page.evaluate(() => document.getAnimations().length),0);
    // A two-line label once lifted its column above the shared zero plane.
    // Stress all four templates with five rows, then verify the negative controls.
    await page.evaluate(() => {
      YanDeck.goTo(5,true);
      const bars = document.querySelector('.slide.active .bars');
      while (bars.children.length < 5) bars.append(bars.firstElementChild.cloneNode(true));
      bars.children[1].querySelector('p').firstChild.data = '社区自习区第二排 ';
      const empty = bars.lastElementChild;
      empty.querySelector('span').textContent = '0 次';
      empty.querySelector('.fill').style.setProperty('--share','0%');
    });
    assert.deepEqual(await page.evaluate(measureLayout),[],id+' should allow five mixed-length labels');
    await page.evaluate(() => {
      const last = document.querySelector('.slide.active .bars .bar-row:last-child');
      last.style.transform = 'translate(17px,17px)';
      last.querySelector('.fill').style.cssText = '--share:0%;height:100%;width:100%';
    });
    const issues = await page.evaluate(measureLayout);
    assert(issues.some(item => item.kind === 'baseline'));
    assert(issues.some(item => item.kind === 'proportion'));
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({headless:true,
    ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {})});
  let child;
  try {
    await catalogue(browser,local+'index.html',true);
    await solo(browser);
    await proof(browser);
    child = spawn(process.env.PYTHON || 'python',[path.join(root,'serve.py'),'--no-open'],{windowsHide:true});
    child.stderr.resume();
    const url = await new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(Error('Server timeout')),10000);
      child.once('error',reject);
      child.stdout.once('data', chunk => { clearTimeout(timer); resolve(chunk.toString().trim()); });
    });
    await catalogue(browser,url,false);
    assert.deepEqual(errors,[]);
    console.log('PASS: isolated file + loopback atlas, live style comparison, prompts, timing, focus, rapid navigation and reduced motion');
  } finally {child?.kill();await browser.close();}
})().catch(e => {console.error(e,errors);process.exitCode=1;});
