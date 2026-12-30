// Reproduce the Sillage layout review, optionally against a production preview.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const sizes = { 320: 568, 375: 812, 414: 896, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 };
const widths = (process.env.SILLAGE_WIDTHS?.split(',') ?? Object.keys(sizes)).map(Number);
const engine = process.env.SILLAGE_BROWSER === 'webkit' ? webkit : chromium;
const directory = process.env.SILLAGE_SCREENSHOTS ?? join('.playwright-mcp', 'sillage', engine.name());
const problems = [];

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width && rect.bottom > 0 && rect.top < innerHeight;
    }).map((img) => img.decode()));
    await document.activeViewTransition?.finished;
  });
  // Wait for the route entrance before checking for a new focus animation.
  await page.waitForTimeout(450);
  await page.locator('.gallery-bottle[data-position="0"] .gallery-print, .bottle:has(img[data-focus])').evaluateAll(async (photos) => {
    await Promise.all(photos.flatMap((photo) => photo.getAnimations().map((effect) => effect.finished)));
  });
}

async function capture(page, name, width) {
  await settle(page);
  const file = name + '-' + width + '.png';
  await page.screenshot({ path: join(directory, file) });
  const issues = await page.evaluate(() => {
    const errors = [];
    if (document.documentElement.scrollWidth > innerWidth) errors.push('page wider than viewport');
    for (const label of document.querySelectorAll('.fan-name, .card-notes span')) {
      if (label.clientWidth && label.scrollWidth > label.clientWidth + 1) {
        errors.push('clipped note ' + label.textContent);
      }
    }
    const stage = document.querySelector('.gallery-stage');
    if (stage && stage.getBoundingClientRect().top < innerHeight) {
      const box = stage.getBoundingClientRect();
      const bottle = stage.querySelector('[data-position="0"]').getBoundingClientRect();
      if (Math.abs((bottle.left + bottle.right - box.left - box.right) / 2) > 1) {
        errors.push('featured bottle is not centred');
      }
      const photo = stage.querySelector('[data-position="0"] img');
      if (!photo?.naturalWidth || getComputedStyle(photo.parentElement).filter !== 'none') {
        errors.push('featured bottle is still out of focus');
      }
    }
    const dialog = document.querySelector('[role=dialog]');
    if (dialog && dialog.scrollWidth > dialog.clientWidth) errors.push('journal has a horizontal scrollbar');
    // Side bottles extend deliberately beyond the masked carousel.
    const selectors = [
      '.gallery-plaque', '.note-band', '.library-title', '.library-tools', '.index-row',
      '.index-columns', '.journal', '.landing-copy', '.landing-actions', '.landing-tools', '.nav', '[aria-labelledby=pair]',
    ];
    for (const area of document.querySelectorAll(selectors.join(','))) {
      if (dialog && area !== dialog) continue;
      for (const el of area.querySelectorAll('button, a, h1, h2, h3, input, select, dt, dd, p, li')) {
        const rect = el.getBoundingClientRect();
        if (!rect.width || getComputedStyle(el).visibility === 'hidden') continue;
        if (rect.left < -1 || rect.right > innerWidth + 1 ||
           (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('input,select'))) {
          errors.push('overflow on ' + (el.textContent.trim() || el.ariaLabel || el.tagName).slice(0, 50));
        }
      }
    }
    return [...new Set(errors)];
  });
  if (issues.length) problems.push(file + ' ' + issues.join(', '));
}

async function checkLanding(page, width) {
  await page.locator('.landing-copy h1').waitFor();
  const hero = page.locator('.landing');
  const next = hero.getByRole('button', { name: 'Next scent family' });
  const press = (element) => width < 900 ? element.tap() : element.click();

  // Reduced motion does not pin the scene, start the shader or download
  // the turn sequences. All editions are still available using the controls.
  await settle(page);
  assert.equal(await hero.locator('canvas[data-ready]').count(), 0);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(({ name }) => /-(turn|spray)\.webp$/.test(name))), false);
  await next.focus();
  await page.keyboard.press('ArrowRight');
  await hero.locator('a[aria-label="Explore Fresh perfumes"]').waitFor();
  await page.keyboard.press('ArrowLeft');
  await hero.locator('a[aria-label="Explore Amber perfumes"]').waitFor();
  await next.blur();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const pause = hero.getByRole('button', { name: 'Pause motion' });
  await pause.waitFor();
  for (const family of ['amber', 'fresh', 'floral', 'woody']) {
    if (family !== 'amber') await press(next);
    await page.locator('.landing[data-family=' + family + ']').waitFor();
    if (family === 'fresh') {
      await hero.locator('.vapour').waitFor();
      await hero.locator('.flacon-turn[data-leaving][data-spraying]').waitFor();
    }
    if (width >= 900) await page.mouse.move(0, 0);
    await page.waitForTimeout(1260);
    await capture(page, family === 'amber' ? 'home' : 'home-' + family, width);
    const issues = await hero.evaluate((el) => {
      const errors = [];
      const rect = (selector) => el.querySelector(selector).getBoundingClientRect();
      const heading = rect('h1'), copy = rect('.landing-copy'), bottle = rect('.landing-bottle');
      const actions = rect('.landing-actions'), tools = rect('.landing-tools');
      const portrait = innerWidth <= innerHeight;
      if (heading.top < 63 || tools.bottom > innerHeight + 1) errors.push('outside fold');
      if (portrait && (bottle.top < copy.bottom - 1 || bottle.bottom > actions.top + 1)) errors.push('bottle crowds copy');
      if (!portrait && (bottle.left < copy.right - 1 || bottle.bottom > tools.top + 1)) errors.push('bottle crowds controls');
      if (actions.bottom > tools.top + 1) errors.push('overlapping controls');
      if (!el.querySelector('.flacon-turn img').naturalWidth) errors.push('missing image');
      if (getComputedStyle(el.querySelector('.flacon-turn img')).opacity !== '1') {
        errors.push('full-resolution bottle did not return after the turn');
      }
      const buttons = [...el.querySelectorAll('.landing-tools a, .landing-tools button, .landing-actions a')]
        .filter((b) => b.offsetWidth).map((b) => b.getBoundingClientRect());
      for (const [i, b] of buttons.entries()) {
        if (buttons.slice(i+1).some((c) => b.left < c.right-.5 && c.left < b.right-.5 &&
          b.top < c.bottom-.5 && c.top < b.bottom-.5)) errors.push('touch targets intersect');
      }
      return errors;
    });
    if (issues.length) problems.push(width + ' ' + family + ' ' + issues.join(', '));
  }
  await press(pause);
  await hero.locator('canvas[data-ready]').waitFor({ state: 'detached' });
  await press(hero.getByRole('button', { name: 'Play motion' }));
  await press(next);
  await page.locator('.landing[data-family=amber]').waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.landing[data-still]').waitFor();
}

// The home gallery and Discover share this controller. A correct swipe
// must visibly move the glass *before* pointerup without opening a journal.
async function checkGallerySwipe(page, width) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.landing:not([data-still])').waitFor();
  await page.locator('#home-collection').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }));
  const displayed = page.locator('#home-collection [data-position="0"] img');
  await displayed.waitFor();
  await displayed.evaluate((image) => image.decode());
  await capture(page, 'home-gallery', width);
  const touch = width < 900 && engine === chromium;
  const session = touch ? await page.context().newCDPSession(page) : null;
  const box = await page.locator('.gallery-stage').boundingBox();
  const step = await page.locator('.gallery-track').evaluate((el) => el.offsetWidth);
  const y = box.y + box.height * .52;
  const x = box.x + box.width * .61;
  const start = await page.evaluate(() => {
    window.pulses = [];
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true, value: (ms) => { window.pulses.push(ms); return true; },
    });
    return scrollY;
  });
  const finger = (type, clientX) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: clientX, y, id: 1 }],
  });
  if (touch) await finger('touchStart', x);
  else {
    await page.mouse.move(x, y);
    await page.mouse.down();
  }
  for (let i = 1; i <= 12; i++) {
    const next = x - step * i / 16;
    if (touch) await finger('touchMove', next);
    else await page.mouse.move(next, y);
    if (i === 6) {
      await page.waitForFunction(() => {
        const card = document.querySelector('.gallery-bottle[data-position="0"]').getBoundingClientRect();
        return card.left + card.width / 2 < innerWidth / 2 - 25;
      });
    }
  }
  if (touch) await finger('touchEnd');
  else await page.mouse.up();
  await page.waitForFunction(() => {
    const card = document.querySelector('.gallery-bottle[data-position="0"]').getBoundingClientRect();
    return Math.abs(card.left + card.width / 2 - innerWidth / 2) < 1;
  });
  assert.equal(await page.locator('.gallery-title h3').innerText(), 'Hypnotic Poison');
  assert.equal(await page.locator('.journal').count(), 0, 'swipe opened the journal');
  assert.equal(await page.evaluate(() => scrollY), start, 'swipe scrolled the page');
  assert.deepEqual(await page.evaluate(() => window.pulses), touch ? [10] : []);
  await page.evaluate(() => { delete navigator.vibrate; delete window.pulses; });
  if (session) await session.detach();
  if (width >= 900) {
    await page.mouse.wheel(-step * .7, 2);
    await page.waitForFunction(() => document.querySelector('.gallery-title h3').textContent === 'Shalimar'
      && !document.querySelector('.gallery[data-scrubbing]'));
    assert.equal(await page.evaluate(() => scrollY), start, 'trackpad moved the page');
    await page.mouse.move(width / 2, y);
    await page.mouse.down();
    await page.mouse.move(width / 2, y + 80, { steps: 5 });
    await page.mouse.up();
    await page.evaluate(() => document.activeViewTransition?.finished);
    assert.equal(await page.locator('.journal').count(), 0, 'vertical drag opened the journal');
  }
}

async function checkPointerDuringTurn(page) {
  if (!await page.evaluate(() => 'activeViewTransition' in document)) return;
  // Hold the pages still halfway through the reveal. The arrow should keep
  // moving independently even though the outgoing page is a frozen snapshot.
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Discover' }).click();
  await page.evaluate(async () => {
    await document.activeViewTransition.ready;
    for (const effect of document.getAnimations()) {
      if (effect.animationName === 'recede' || effect.animationName === 'pour-in') {
        effect.pause();
        effect.currentTime = 220;
      }
    }
  });
  await page.mouse.move(480, 135, { steps: 6 });
  await page.waitForFunction(() => {
    const root = document.documentElement;
    const layer = getComputedStyle(root, '::view-transition-group(sillage-arrow)');
    if (!document.activeViewTransition || layer.transform === 'none') return false;
    const { e, f } = new DOMMatrix(layer.transform);
    return Math.abs(e + parseFloat(layer.width) / 2 - 480) < 3 &&
      Math.abs(f + parseFloat(layer.height) / 2 - 135) < 3 &&
      getComputedStyle(root).cursor === 'none';
  });
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => !document.querySelector('.sillage-cursor[data-visible]'));
  await page.evaluate(() => document.activeViewTransition?.skipTransition());
}

async function review(browser, base, width) {
  const touch = width < 900;
  const page = await browser.newPage({
    viewport: { width, height: sizes[width] }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => problems.push(width + ' ' + error.message));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(width + ' ' + r.status() + ' ' + r.url()); });
  const visit = (route) => page.goto(base + '#/' + route);
  const press = (locator) => touch ? locator.tap() : locator.click();
  try {
    await visit('');
    await checkLanding(page, width);
    await checkGallerySwipe(page, width);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await visit('discover');
    await page.locator('.gallery h1').waitFor();
    await settle(page);
    assert.equal(await page.locator('.note-waves canvas').count(), 0, 'waves must respect reduced motion');
    // Exercise the live preference change. Reloading here can interrupt
    // WebKit while it fetches the newly enabled WebGL module.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: no-preference)').matches);
    await capture(page, 'discover', width);
    const gallery = page.locator('.gallery');
    const name = await gallery.locator('h1').innerText();
    await press(gallery.getByRole('button', { name: 'Next bottle' }));
    assert.notEqual(await gallery.locator('h1').innerText(), name);
    await press(gallery.getByRole('button', { name: 'Previous bottle' }));
    assert.equal(await gallery.locator('h1').innerText(), name);

    if (width === 375 || width === 1280) {
      const band = page.locator('.note-band');
      await band.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
      const pause = band.getByRole('button', { name: 'Pause waves' });
      if (await pause.isVisible()) {
        const waves = band.locator('canvas');
        await waves.waitFor();
        await press(pause);
        await waves.waitFor({ state: 'detached' });
        await press(band.getByRole('button', { name: 'Play waves' }));
        await waves.waitFor();
      }
    }
    if (!touch) await page.mouse.move(0, 0);
    if (width === 375 || width === 1280) {
      await visit('s/sauvage');
      const sheet = page.getByRole('dialog', { name: 'Sauvage by Dior' });
      await sheet.locator('.sheet-bottle img').evaluate((img) => img.decode());
      assert.equal(await page.locator('.library').count(), 0, 'a shared link loaded the library behind the journal');
      await press(sheet.getByRole('button', { name: 'Close', exact: true }));
      await sheet.waitFor({ state: 'detached' });
    } else await visit('library');
    const first = page.locator('.index-row').first();
    await first.waitFor();
    await capture(page, 'library', width);
    const perfume = await first.locator('.index-name').innerText();
    await press(first);
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await first.count(), 1, 'opening from the library lost the current results');
    await capture(page, 'journal', width);
    assert.equal(await dialog.locator('h2').innerText(), perfume);
    const picture = dialog.locator('.sheet-bottle img');
    const original = dialog.getByRole('link', { name: 'Open full bottle photo', exact: false });
    assert.equal(await original.getAttribute('href'), await picture.getAttribute('src'));
    const replay = dialog.getByRole('button', { name: 'Replay scent trail' });
    await press(replay);
    await dialog.locator('.scent-trail[data-playing]').waitFor();
    await press(dialog.getByRole('button', { name: 'Jump to scent profile' }));
    await dialog.locator('.profile-orbit[data-moving]').waitFor();
    await page.waitForFunction(() => {
      const header = document.querySelector('.profile-header').getBoundingClientRect();
      return header.top >= 0 && header.top < 120;
    });
    await press(dialog.getByRole('button', { name: 'Pause orbit' }));
    const key = dialog.locator('.profile-key button');
    await press(key.nth(1));
    assert.equal(await key.nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await dialog.locator('.profile-centre .morph-text').textContent(), await key.nth(1).locator('span').nth(1).textContent());
    await capture(page, 'profile', width);
    await press(dialog.getByRole('button', { name: 'Play orbit' }));
    const second = await page.locator('.index-name').nth(1).innerText();
    for (const [key, title] of [['ArrowRight', second], ['ArrowLeft', perfume]]) {
      await page.keyboard.press(key);
      await page.waitForFunction((value) => document.querySelector('.journal h2')?.innerText === value, title);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await dialog.locator('.scent-trail, .trail-replay, .profile-header button').first().waitFor({ state: 'detached' });
    assert.equal(await page.locator('.sillage-cursor').count(), 0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await page.evaluate(() => document.activeViewTransition?.finished);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('#library-search').fill(perfume);
    await page.locator('.index-name').filter({ hasText: perfume }).first().waitFor();
    await press(page.getByRole('button', { name: 'Clear search' }));
    await press(page.getByRole('radio', { name: 'Grid' }));
    const photo = page.locator('#browse [data-bottle]').first();
    await photo.waitFor();
    if (!touch) await photo.hover({ position: { x: 18, y: 12 } });
    await capture(page, 'grid', width);
    assert.equal(await page.locator('.sillage-cursor[data-visible] svg').count(), touch ? 0 : 1);
    const tilted = await photo.locator('.card-tilt').first().evaluate((el) => getComputedStyle(el).transform !== 'none');
    assert.equal(tilted, !touch, 'pointer tilt');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await photo.locator('.card-tilt').first().evaluate((el) => getComputedStyle(el).transform), 'none');
    if (width === 1280) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.locator('.sillage-cursor').waitFor({ state: 'attached' });
      await checkPointerDuringTurn(page);
    }
    console.log('Checked', width, '×', sizes[width]);
  } finally {
    await page.close();
  }
}

await mkdir(directory, { recursive: true });
const browser = await engine.launch({ args: engine === chromium ? ['--enable-unsafe-swiftshader'] : [] });
let server;
try {
  let base = process.env.SILLAGE_PREVIEW_URL;
  if (!base) {
    server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
    await server.listen();
    base = server.resolvedUrls.local[0];
  }
  for (const width of widths) {
    try {
      await review(browser, base, width);
    } catch (error) {
      problems.push(width + ' ' + error.message);
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
console.log('Screenshots saved to', directory);
assert.deepEqual(problems, []);
