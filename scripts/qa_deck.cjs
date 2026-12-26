/* C18/C36: isolated-origin browser QA. Screenshots still need human review. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const measureLayout = require('./measure_layout.cjs');
const qaLabs = require('./qa_labs.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const deck = path.resolve(option('--deck', 'decks/my-topic'));
const out = path.resolve(option('--out', '.qa/' + path.basename(deck)));
fs.mkdirSync(out, { recursive: true });

async function server() {
  const child = spawn(process.env.PYTHON || 'python', [path.join(deck, 'serve.py'), '--no-open'], { windowsHide: true });
  child.stderr.on('data', () => {});
  const url = await new Promise((resolve, reject) => {
    let text = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('Server timeout')); }, 15000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited ' + code)); });
    child.stdout.on('data', chunk => {
      text += chunk;
      const match = text.match(/http:\/\/127\.0\.0\.1:\d+\/index\.html/);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
  });
  return { child, url };
}

(async () => {
  const { child, url } = await server();
  let browser;
  const report = { deck: path.basename(deck), errors: [], layout: [], screenshots: [], checks: {}, passed: false };
  try {
    browser = await chromium.launch({ headless: true,
      ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}),
      args: ['--use-angle=swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block', hasTouch: true });
    page.on('pageerror', e => report.errors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') report.errors.push(msg.text()); });
    page.on('requestfailed', request => {
      const reason = request.failure()?.errorText;
      // Aborts occur during intentional navigation. Do report refused connections
      // even if the browser could silently render the text in a fallback font.
      if (reason === 'net::ERR_CONNECTION_REFUSED') report.errors.push(reason + ' [' + request.resourceType() + ']');
    });
    page.on('response', r => { if (r.status() >= 400) report.errors.push(r.status() + ' ' + r.url()); });
    const origin = new URL(url).origin;
    await page.context().route('**/*', route => {
      const requested = route.request().url();
      if (requested.startsWith(origin + '/') || requested.startsWith('data:')) return route.continue();
      report.errors.push('External dependency ' + requested);
      return route.abort();
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.YanDeck);
    await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(Error('Font readiness timeout')), 15000))]));
    const count = await page.locator('.slide').count();
    assert(count > 0);
    assert(!await page.locator('.deck-stage').textContent().then(s => /CSSC|中国船舶集团/.test(s)));
    async function screenshot(name) {
      await page.screenshot({ path: path.join(out, name) });
      report.screenshots.push(name);
    }
    const active = page.locator('.slide.active');
    const enhanced = await page.locator('#readPage').count() > 0;
    const studio = await page.evaluate(() => Boolean(window.FangcunMotion));
    const contentIndex = await page.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => s.querySelector('[data-build]')));
    const go = (i, complete = true) => page.evaluate(([i, complete]) => YanDeck.goTo(i, complete), [i, complete]);
    async function inspect(state, name) {
      const issues = await page.evaluate(measureLayout);
      const sourceIndex = await active.getAttribute('data-source-index');
      for (const issue of issues) {
        report.layout.push({ slide: Number(sourceIndex ?? state.page), ...state, ...issue, screenshot: name });
      }
      if (issues.length || state.phase === 'slide' || state.question === 0 || state.phase === 'finished') {
        await screenshot(name);
      }
    }
    async function exerciseStudio(state) {
      assert(await active.evaluate(s => [...s.querySelectorAll('img')].every(im => im.complete && im.naturalWidth > 0)));
      if (state.viewport === '1280x720') {
        const sampled = await page.evaluate(async () => {
          const api = window.FangcunMotion;
          if (!api.status().duration || api.status().calm) return false;
          api.replay();
          api.seek(.42);
          await Promise.allSettled(document.getAnimations().map(a => a.ready));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return api.status().paused && document.getAnimations().some(a => a.playState === 'paused');
        });
        if (sampled) {
          await screenshot(`motion-${state.page}-42.png`);
          report.checks.motionSamples = (report.checks.motionSamples || 0) + 1;
        }
        await page.evaluate(() => FangcunMotion.finish());
      }
      const points = active.locator('.tour button');
      if (await points.count()) {
        for (let i = 1; i < await points.count(); i++) {
          const point = points.nth(i);
          await point.press('Enter');
          assert.equal(await page.evaluate(() => YanDeck.state().page), state.page);
          assert.equal(await point.getAttribute('aria-pressed'), 'true');
          assert.equal(await active.locator('[data-check=caption]').textContent(), await point.getAttribute('data-note'));
          await active.evaluate(async s => {
            const img = s.querySelector('.subject');
            await Promise.allSettled(img.getAnimations().map(a => { a.finish(); return a.finished; }));
          });
          assert(await active.locator('.subject').evaluate(e => getComputedStyle(e).transform !== 'none'));
          assert(await active.locator('.subject').evaluate(e => {
            if (getComputedStyle(e).objectFit !== 'cover') return true;
            const image = e.getBoundingClientRect(), frame = e.parentElement.getBoundingClientRect();
            return image.left <= frame.left + 1 && image.top <= frame.top + 1 &&
              image.right >= frame.right - 1 && image.bottom >= frame.bottom - 1;
          }), 'Detail zoom revealed an empty edge');
          await inspect({ ...state, phase:'detail', point:i }, `detail-${state.page}-${state.viewport}-${i}.png`);
          if (state.viewport === '1280x720') await screenshot(`detail-${state.page}-${i}.png`);
          report.checks.detailViews = (report.checks.detailViews || 0) + 1;
        }
        if (state.viewport === '390x844') {
          await page.locator('#readPage').tap();
          const large = page.locator('#reader[open]');
          const target = large.locator('.tour button').nth(1);
          assert((await target.boundingBox()).height >= 44);
          await target.tap();
          assert(await large.evaluate(e => e.scrollWidth <= e.clientWidth+1));
          assert.equal(await points.nth(1).getAttribute('aria-pressed'), 'true');
          await screenshot(`reader-detail-${state.page}.png`);
          await page.keyboard.press('Escape');
          assert(await page.locator('#readPage').evaluate(e => e === document.activeElement));
          report.checks.readerDetail = true;
        }
        await points.first().click();
        assert.equal(await active.locator('.subject').evaluate(e => e.style.transform), '');
      }
      if (await active.locator('.focus-switch').count()) {
        const toggle = active.locator('.focus-switch');
        for (const expected of ['true', 'false']) {
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-pressed'), expected);
          assert.equal(await page.evaluate(() => YanDeck.state().page), state.page);
        }
      }
    }
    async function exerciseGame(state) {
      const board = active.locator('[data-judgement]');
      const { questions } = JSON.parse(await board.getAttribute('data-judgement'));
      const next = board.locator('[data-game=next]'), reset = board.locator('[data-game=reset]');
      const prefix = `game-${state.page}-${state.viewport}`;
      const seen = new Set();
      for (let round = 0; round < questions.length; round++) {
        const question = Number(await board.getAttribute('data-question-index'));
        const q = questions[question];
        assert(!seen.has(question));
        seen.add(question);
        assert(await next.isDisabled());
        assert.equal(await board.getAttribute('data-game-state'), 'question');
        assert.equal(await board.locator('[data-game=evidence]').textContent(), '');
        if (round) await inspect({ ...state, phase: 'question', question }, `${prefix}-q${question}.png`);
        const wrong = board.locator('[data-choice]').nth((q.answer + 1) % 3);
        await wrong.press('Enter');
        assert.equal(await board.locator('[data-choice]:disabled').count(), 3);
        assert(await next.evaluate(el => el === document.activeElement));
        assert.equal(await board.locator('[data-game=feedback]').textContent(), q.explanation);
        assert.equal(await board.locator('[data-game=evidence]').textContent(), q.evidence ? '依据 · ' + q.evidence : '');
        await inspect({ ...state, phase: 'answered', question }, `${prefix}-feedback${question}.png`);
        await page.keyboard.press('Space');
        assert.equal(await page.evaluate(() => YanDeck.state().page), state.page);
      }
      assert.equal(await board.getAttribute('data-game-state'), 'finished');
      assert((await board.locator('[data-game=status]').textContent()).includes(` 0 / ${questions.length} `));
      await inspect({ ...state, phase: 'finished' }, `${prefix}-result.png`);
      await reset.click();
      assert.equal(await board.getAttribute('data-game-state'), 'question');
      if (page.viewportSize().width === 390) {
        await page.locator('#readPage').tap();
        const dialog = page.locator('#reader[open]');
        assert(await dialog.isVisible());
        const correct = questions[Number(await dialog.locator('.judge-board').getAttribute('data-question-index'))].answer;
        const target = dialog.locator('[data-choice]').nth(correct);
        assert((await target.boundingBox()).height >= 44);
        assert(await dialog.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
        await target.tap();
        await screenshot(`${prefix}-reader.png`);
        await page.keyboard.press('Escape');
        assert(await page.locator('#readPage').evaluate(el => el === document.activeElement));
        assert((await board.locator('[data-game=status]').textContent()).includes('已答对 1 题'));
        if (count > 1) {
          const other = state.page > 0 ? state.page - 1 : state.page + 1;
          await go(other);
          await go(state.page);
          assert.equal(await board.getAttribute('data-game-state'), 'answered');
          assert((await board.locator('[data-game=status]').textContent()).includes('已答对 1 题'));
        }
        await reset.click();
        report.checks.readerGame = true;
      }
      report.checks.gameRounds = (report.checks.gameRounds || 0) + questions.length;
    }
    report.checks.layouts = 0;
    for (const [width, height] of [[1920, 1080], [390, 844], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      for (let i = 0; i < count; i++) {
        await go(i);
        await page.evaluate(async () => {
          window.FangcunMotion?.finish();
          const s = document.querySelector('.slide.active');
          s.getBoundingClientRect();
          await Promise.allSettled([...s.querySelectorAll('[data-build]')].flatMap(el => el.getAnimations()
            .filter(a => a instanceof CSSTransition).map(a => a.finished)));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        assert.equal(await active.count(), 1);
        assert.equal(await page.evaluate(() => YanDeck.state().page), i);
        const rect = await page.locator('#deckStage').boundingBox();
        const limit = enhanced ? (await page.locator('.deck-controls').boundingBox()).y : height;
        assert(Math.abs(rect.width / rect.height - 16 / 9) < .001);
        assert(rect.x >= -1 && rect.y >= -1 && rect.x + rect.width <= width + 1 && rect.y + rect.height <= limit + 1);
        if (enhanced) {
          assert.equal(await page.locator('.slide:not(.active):not([inert]),.slide.active[inert]').count(), 0);
          assert(await page.locator('.deck-controls').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        }
        const state = { page: i, viewport: `${width}x${height}` };
        await inspect({ ...state, phase: 'slide' }, `page-${i}-${height}.png`);
        if (studio) await exerciseStudio(state);
        if (await active.locator('.lab-board').count()) {
          await qaLabs.lab({page,active,state,report,inspect,screenshot});
        }
        if (await active.locator('[data-hunt]').count()) {
          await qaLabs.hunt({page,active,state,report,screenshot});
        }
        report.checks.layouts++;
        if (i === contentIndex) await screenshot(`stage-${width}x${height}.png`);
        if (await active.locator('[data-judgement]').count()) await exerciseGame(state);
      }
    }
    const prologue = await page.locator('.slide.prologue').count();
    if (prologue) {
      await page.evaluate(() => YanDeck.goTo(0));
      await page.waitForFunction(() => document.querySelector('.particle-frame').contentWindow.YanDeckParticles?.state().phase === 'ready', null, { timeout: 120000 });
      const frame = page.frames().find(f => f.url().includes('/media/particles/'));
      assert(frame);
      const config = JSON.parse(fs.readFileSync(path.join(deck, 'deck.json'), 'utf8'));
      assert.equal(await frame.evaluate(() => YanDeckParticles.state().text), String(config.particleText ?? 'FANGCUN').trim());
      assert.equal(await page.evaluate(() => YanDeck.state().page), 0); // initial assembly must not advance
      await screenshot('particle-ready.png');
      await frame.locator('canvas').click();
      await page.waitForFunction(() => YanDeck.state().page === 1, null, { timeout: 120000 });
      report.checks.particleHandoff = true;
      await page.evaluate(() => YanDeck.goTo(0));
      await page.locator('[data-skip]').click();
      assert.equal(await page.evaluate(() => YanDeck.state().page), 1);
      report.checks.skip = true;
    }
    if (contentIndex >= 0) {
      await go(contentIndex, false);
      const steps = await active.locator('[data-build]').count();
      if (enhanced) {
        assert.equal(await active.locator('[data-build][inert][aria-hidden=true]').count(), steps);
        assert(await active.locator('[data-build]').first().evaluate(el => {
          const b = document.createElement('button');
          el.append(b);
          b.focus();
          const isolated = document.activeElement !== b;
          b.remove();
          return isolated;
        }));
        await page.keyboard.press('Control+End');
        assert.equal(await page.evaluate(() => YanDeck.state().page), contentIndex);
      }
      await active.click({ position: { x: 10, y: 10 } });
      assert.equal(await page.evaluate(() => YanDeck.state().step), 1);
      if (enhanced) {
        assert.equal(await active.locator('[data-build]:not([inert])[aria-hidden=false]').count(), 1);
        await page.locator('#readPage').click();
        assert.equal(await page.locator('#showMore').isVisible(), steps > 1);
        if (steps > 1) {
          await page.locator('#showMore').press('Enter');
          assert.equal(await page.evaluate(() => YanDeck.state().step), 2);
        }
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
      }
      if (steps > 1) {
        await go(contentIndex, false);
        await page.keyboard.press('PageDown');
        await page.keyboard.press('Space');
        assert.equal(await page.evaluate(() => YanDeck.state().step), 2);
      }
      const before = await page.evaluate(() => YanDeck.state());
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.id = 'qaControl'; button.textContent = '测试控件';
        button.style.cssText = 'position:absolute;left:10px;top:120px;z-index:99';
        document.querySelector('.slide.active').append(button);
      });
      await page.locator('#qaControl').click();
      assert.deepEqual(await page.evaluate(() => YanDeck.state()), before);
      await page.locator('#qaControl').evaluate(e => e.remove());
      report.checks.stepAndControlIsolation = true;
    }
    if (await page.locator('.slide[data-background=ocean]').count()) {
      const oceanIndex = await page.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => s.dataset.background === 'ocean'));
      await page.evaluate(index => YanDeck.goTo(index), oceanIndex);
      await page.waitForFunction(() => globalOcean.contentWindow.OceanBackground?.state().length === 3, null, { timeout: 120000 });
      report.checks.threeFish = true;
    }
    if (await page.locator('.slide[data-background=video]').count()) {
      const videoIndex = await page.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => s.dataset.background === 'video'));
      await page.evaluate(index => YanDeck.goTo(index), videoIndex);
      await page.waitForFunction(() => document.querySelector('.global-video').readyState >= 2 && document.querySelector('.global-video').videoWidth > 0);
      report.checks.localVideoDecoded = true;
    }
    if (await page.locator('.carrier-stage').count()) {
      const modelIndex = await page.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => s.classList.contains('carrier-slide')));
      await page.evaluate(index => YanDeck.goTo(index), modelIndex);
      await page.waitForFunction(() => document.querySelector('.slide.active .carrier-stage.ready'), null, { timeout: 60000 });
      assert.equal(await page.locator('.slide.active .carrier-stage').evaluate(e => getComputedStyle(e).translate), 'none');
      await screenshot('private-carrier.png');
      report.checks.carrierLoadedNoLift = true;
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [index, expected] of [[count-1, count-1], [count+1, 0]]) {
      await page.goto(url + '?page=' + index, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.YanDeck);
      assert.equal(await page.evaluate(() => YanDeck.state().page), expected);
    }
    report.checks.deepLinks = true;
    await page.waitForFunction(() => window.YanDeck);
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => YanDeck.state().page), count - 1);
    await screenshot('reduced-motion.png');
    report.checks.reducedKeyboard = true;
    report.checks.pageCount = count;
    assert.deepEqual(report.errors, []);
    assert.equal(report.layout.length, 0, 'Layout defects: see report.json. Split or edit the indicated slide, then rebuild.');
    report.passed = true;
  } catch (error) {
    report.failure = error.message;
    throw error;
  } finally {
    if (browser) await browser.close();
    child.kill();
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  }
  console.log(JSON.stringify(report, null, 2));
})().catch(e => { console.error(e); process.exitCode = 1; });
