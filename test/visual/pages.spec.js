import sharp from 'sharp';
import { test, expect } from 'playwright/test';
import { prepare } from './prepare.js';

test.beforeEach(async ({ page }, info) => {
  await prepare(page, { phone: info.project.name === 'phone' });
});

test('the unshared row is birds1', async ({ page }) => {
  await page.goto('/unshared/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('h1')).toHaveText('unshared does suno');
  const cover = page.locator('.album-tile').first();
  await expect(cover).toHaveAttribute('href', 'https://suno.com/song/77e2f911-595d-416a-9e5a-f14beea308ff');
  await expect(cover.locator('img')).toHaveAttribute('alt', 'funerally yours');
  const coverBox = await cover.boundingBox();
  expect(coverBox.height).toBeGreaterThanOrEqual(44);
  const hitsCover = await cover.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return el.contains(document.elementFromPoint(x, y));
  });
  expect(hitsCover).toBe(true);
  await expect(page.locator('.tracks a').first()).toHaveText('funerally yours');
  await expect(page.locator('.album-cap')).toHaveCount(0);
  const row = page.locator('a.verb');
  await expect(row).toHaveText('birds1');
  await expect(row).toHaveAttribute('href', '/unshared/birds1/');
  await expect(page.locator('.verb-prefix, .verb-kicker')).toHaveCount(0);
  await expect(page.locator('a.verb')).toHaveText('birds1');
  const box = await row.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('song titles wave only while hovered or focused', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'hover-capable window');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/unshared/');
  await page.evaluate(() => document.fonts.ready);
  const link = page.locator('.tracks a').first();
  await link.evaluate((el) => el.addEventListener('click', (event) => event.preventDefault()));
  const letter = link.locator('.song-word span').nth(2);
  const motion = async () => letter.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      name: style.animationName,
      duration: Number.parseFloat(style.animationDuration) || 0,
      timing: style.animationTimingFunction,
      iteration: style.animationIterationCount,
      transform: style.transform,
    };
  });
  const layout = () => link.evaluate((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));

  const resting = await motion();
  expect(resting.name).toBe('none');
  expect(resting.transform).toBe('none');
  const flat = await link.locator('.song-word span').evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
  expect(flat.every((value) => value === 'none')).toBe(true);
  const box = await layout();

  await link.focus();
  const focused = await motion();
  expect(focused.name).toBe('song-wave');
  expect(focused.duration).toBeGreaterThanOrEqual(2);
  expect(focused.duration).toBeLessThanOrEqual(3);
  expect(focused.timing).toBe('linear');
  expect(focused.iteration).toBe('infinite');
  expect(focused.transform === 'none' || focused.transform.startsWith('matrix(')).toBe(true);
  expect(await layout()).toEqual(box);
  await page.evaluate(() => { document.activeElement?.blur(); });
  expect((await motion()).name).toBe('none');

  await link.hover();
  expect((await motion()).name).toBe('song-wave');
  expect(await layout()).toEqual(box);
  const heading = await page.locator('h1').boundingBox();
  await page.mouse.move(heading.x + 4, heading.y + 4);
  expect((await motion()).name).toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await link.hover();
  const point = await link.boundingBox();
  await page.mouse.move(point.x + 8, point.y + point.height / 2);
  await page.mouse.down();
  const reduced = await motion();
  expect(reduced.name).toBe('none');
  expect(reduced.transform).toBe('none');
  await page.mouse.up();
});

test('a press waves a song title when the device does not hover', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch window');
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'hover', value: 'none' },
      { name: 'pointer', value: 'coarse' },
      { name: 'any-hover', value: 'none' },
      { name: 'any-pointer', value: 'coarse' },
      { name: 'prefers-reduced-motion', value: 'no-preference' },
      { name: 'prefers-color-scheme', value: 'dark' },
    ],
  });
  await page.goto('/unshared/');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => window.matchMedia('(hover: hover)').matches)).toBe(false);
  const link = page.locator('.tracks a').first();
  await link.evaluate((el) => el.addEventListener('click', (event) => event.preventDefault()));
  const letter = link.locator('.song-word span').nth(2);
  const name = () => letter.evaluate((el) => getComputedStyle(el).animationName);
  const layout = () => link.evaluate((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
  expect(await name()).toBe('none');
  const box = await layout();
  const point = await link.boundingBox();
  await page.mouse.move(point.x + 8, point.y + point.height / 2);
  expect(await name()).toBe('none');
  await page.mouse.down();
  expect(await name()).toBe('song-wave');
  expect(await layout()).toEqual(box);
  await page.mouse.up();
  await page.evaluate(() => { document.activeElement?.blur(); });
  expect(await name()).toBe('none');
});

test('birds1', async ({ page }) => {
  await page.addInitScript(() => {
    let seed = 1;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    window.setInterval = () => 0;
  });
  await page.goto('/unshared/birds1/');
  await page.evaluate(() => document.fonts.ready);
  const home = page.locator('a.home');
  await expect(home).toHaveText('matt does');
  await expect(home).toHaveAttribute('href', '/');
  const homeBox = await home.boundingBox();
  expect(homeBox.height).toBeGreaterThanOrEqual(44);
  const hitsHome = await home.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const xs = [box.left + 8, box.left + box.width / 2];
    const ys = [box.top + 4, box.top + box.height / 2, box.bottom - 4];
    return ys.every((y) => xs.every((x) => document.elementFromPoint(x, y) === el));
  });
  expect(hitsHome).toBe(true);
  const canvasShare = await page.evaluate(() => {
    const box = document.querySelector('canvas').getBoundingClientRect();
    return box.height / window.innerHeight;
  });
  expect(canvasShare).toBeGreaterThan(0.55);
  await expect(page.locator('h1')).toHaveText('birds1');
  await expect(page.locator('#field')).toHaveAttribute('data-motion', 'reduce');
  await home.focus();
  const ring = await home.evaluate((el) => {
    const style = getComputedStyle(el);
    return { color: style.outlineColor, style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(ring).toEqual({ color: 'rgb(0, 0, 0)', style: 'solid', width: '3px' });
});

test('a narrow hover window keeps the dim preview and no row rule', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'hover-capable window');
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const hover = await page.evaluate(() => window.matchMedia('(hover: hover)').matches);
  expect(hover).toBe(true);
  const film = page.locator('.verb-row', { has: page.locator('a[href="/watching/"]') });
  const previewColor = await film.locator('.preview').evaluate((el) => getComputedStyle(el).color);
  const linkColor = await film.locator('.preview a').evaluate((el) => getComputedStyle(el).color);
  const starColor = await film.locator('.preview .stars').evaluate((el) => getComputedStyle(el).color);
  const border = await page.locator('.verb-row').first().evaluate((el) => getComputedStyle(el).borderTopWidth);
  const kicker = await page.locator('.verb-kicker').evaluate((el) => getComputedStyle(el).display);
  expect(previewColor).toBe('rgb(138, 150, 162)');
  expect(linkColor).toBe('rgb(138, 150, 162)');
  expect(starColor).toBe('rgb(247, 200, 216)');
  expect(border).toBe('0px');
  expect(kicker).toBe('none');
});

test('a film scene opens and closes without motion', async ({ page }) => {
  const fullHits = [];
  page.on('request', (req) => {
    if (req.url().includes('visual-insider-full')) fullHits.push(req.url());
  });
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  const insider = page.locator('a.film-open', { hasText: 'The Insider' });
  const heat = page.locator('a.film-open', { hasText: 'Heat' });
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);
  await expect(page.locator('#scene-img')).toHaveCount(0);
  await expect(page.locator('.film-open img').nth(0)).toHaveAttribute('loading', 'eager');
  await expect(page.locator('.film-open img').nth(1)).toHaveAttribute('loading', 'lazy');
  expect(fullHits).toEqual([]);

  await insider.click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  await expect(page.locator('#scene')).toHaveClass(/is-review/);
  await expect(page.locator('#scene-review')).toHaveText('A long sit.');
  await expect(page.locator('#scene-title')).toHaveText('The Insider');
  await expect(page.locator('#scene-year')).toHaveText('1999');
  await expect(page.locator('#scene .flag')).toHaveText('rewatch');
  await expect(page.locator('.scene-close')).toBeFocused();
  await expect(page.locator('html')).not.toHaveClass(/is-locked/);
  const containment = await page.locator('#scene').evaluate((el) => ({
    scene: getComputedStyle(el).overscrollBehavior,
    root: getComputedStyle(document.documentElement).overflow,
  }));
  expect(containment.scene).toBe('contain');
  expect(containment.root).not.toBe('hidden');
  const motion = await page.locator('#scene').evaluate((el) => {
    const style = getComputedStyle(el);
    return { animation: style.animationName, transition: style.transitionDuration };
  });
  expect(motion.animation).toBe('none');
  expect(motion.transition).toBe('0s');
  await expect(page.locator('#scene-img')).toHaveAttribute('src', /visual-insider-full/);
  expect(fullHits.length).toBeGreaterThan(0);
  await expect(page.locator('#scene-link')).toHaveAttribute('rel', 'noopener noreferrer');

  await page.keyboard.press('Tab');
  await expect(page.locator('#scene-link')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.scene-close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);
  await expect(page.locator('html')).not.toHaveClass(/is-locked/);
  await expect(insider).toBeFocused();

  await heat.click();
  await expect(page.locator('#scene')).toHaveClass(/is-still/);
  await expect(page.locator('#scene-review')).toBeHidden();
  await expect(page.locator('#scene-year')).toBeHidden();
  await expect(page.locator('#scene-title')).toHaveText('Heat');
  await expect(page.locator('#scene-rate .stars')).toHaveAttribute('aria-label', '4.5 out of 5 stars');
  expect(await page.locator('#scene-rate .stars').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(169, 155, 255)');
  const clipped = await page.locator('#scene-title').evaluate((el) => {
    const style = getComputedStyle(el);
    return { width: style.width, position: style.position };
  });
  expect(clipped.position).toBe('absolute');
  expect(clipped.width).toBe('1px');
  await page.mouse.click(8, 8);
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);
  await expect(page).toHaveURL(/\/watching\/?$/);

  await page.locator('a.film-open', { hasText: 'Yi Yi' }).click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  await page.locator('.scene-close').click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);
  await expect(page.locator('a.film-open', { hasText: 'Yi Yi' })).toBeFocused();

  const popupPromise = page.waitForEvent('popup', { timeout: 1500 }).catch(() => null);
  await page.locator('a.film-open', { hasText: 'Yi Yi' }).click({ modifiers: ['Control'] });
  const popup = await popupPromise;
  if (popup) await popup.close();
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);

  await insider.click();
  await page.goBack();
  await expect(page).toHaveURL(/\/watching\/?$/);
  await expect(page.locator('#scene')).toHaveJSProperty('open', false);
  await page.goForward();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  await expect(page.locator('#scene-review')).toHaveText('A long sit.');
  await page.keyboard.press('Escape');
});

test('count words travel unless motion is reduced', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one window is enough');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  const moving = await page.locator('.wave span').nth(2).evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      name: style.animationName,
      duration: Number.parseFloat(style.animationDuration),
      timing: style.animationTimingFunction,
    };
  });
  expect(moving.name).toBe('wave-travel');
  expect(moving.duration).toBeGreaterThanOrEqual(2);
  expect(moving.duration).toBeLessThanOrEqual(3);
  expect(moving.timing).toBe('linear');
  const number = await page.locator('.total-num').evaluate((el) => getComputedStyle(el).animationName);
  expect(number).toBe('none');
  const heading = await page.locator('h1').evaluate((el) => getComputedStyle(el).animationName);
  expect(heading).toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  const still = await page.locator('.wave span').nth(2).evaluate((el) => {
    const style = getComputedStyle(el);
    return { name: style.animationName, transform: style.transform };
  });
  expect(still.name).toBe('none');
  expect(still.transform).not.toBe('none');

  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  const films = await page.locator('.wave').evaluate((el) => el.textContent);
  expect(films).toBe('films');
  const filmsStill = await page.locator('.wave span').first().evaluate((el) => getComputedStyle(el).animationName);
  expect(filmsStill).toBe('none');
});

test('poster toggles persist and turn the strip', async ({ page }, info) => {
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  const posters = page.locator('[data-posters-toggle]');
  const axis = page.locator('[data-axis-toggle]');
  const feed = page.locator('#feed');
  await expect(posters).not.toHaveAttribute('aria-pressed');
  await expect(posters).toHaveAttribute('aria-label', 'posters on off: on');
  await expect(axis).not.toHaveAttribute('aria-pressed');
  await expect(axis).toHaveAttribute('aria-label', 'layout across down: across');
  await expect(page.locator('.poster-on')).toBeVisible();
  await expect(page.locator('.poster-off')).toBeVisible();
  await expect(page.locator('.axis-across')).toBeVisible();
  await expect(page.locator('.axis-down')).toBeVisible();
  const chosen = await page.locator('.poster-on').evaluate((el) => getComputedStyle(el).backgroundColor);
  const idle = await page.locator('.poster-off').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(chosen).toBe('rgb(205, 238, 226)');
  expect(idle).not.toBe(chosen);

  const width = info.project.use.viewport.width;
  const before = await feed.evaluate((el) => ({
    display: getComputedStyle(el).display,
    dir: getComputedStyle(el).flexDirection,
  }));
  expect(before.display).toBe(width >= 1024 ? 'grid' : 'flex');
  if (width < 1024) expect(before.dir).toBe('row');

  const head = page.locator('.watch-head');
  const places = await page.evaluate(() => {
    const box = (sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      head: box('.watch-head'),
      num: box('.total-num'),
      word: box('.total-label'),
      controls: box('.poster-controls'),
      posters: box('[data-posters-toggle]'),
      axis: box('[data-axis-toggle]'),
    };
  });
  expect(places.word.x).toBeGreaterThan(places.num.x + places.num.w - 1);
  expect(Math.abs((places.num.y + places.num.h) - (places.word.y + places.word.h))).toBeLessThan(8);
  expect(Math.abs((places.controls.x + places.controls.w) - (places.head.x + places.head.w))).toBeLessThan(2);
  const coversCount = places.controls.x < places.word.x + places.word.w - 1
    && places.controls.y < places.word.y + places.word.h
    && places.controls.y + places.controls.h > places.word.y;
  expect(coversCount).toBe(false);
  expect(places.controls.h).toBeLessThanOrEqual(places.num.h / 2 + 1);
  expect(Math.abs((places.controls.y + places.controls.h) - (places.head.y + places.head.h))).toBeLessThan(2);
  expect(places.axis.y).toBeGreaterThanOrEqual(places.posters.y + places.posters.h - 1);
  expect(Math.abs((places.axis.x + places.axis.w) - (places.posters.x + places.posters.w))).toBeLessThan(2);
  const hits = await page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const upper = box(document.querySelector('[data-posters-toggle]'));
    const lower = box(document.querySelector('[data-axis-toggle]'));
    const track = box(document.querySelector('.poster-track'));
    return {
      upperTop: upper.top,
      upperBottom: upper.bottom,
      upperH: upper.height,
      lowerTop: lower.top,
      lowerBottom: lower.bottom,
      lowerH: lower.height,
      trackH: track.height,
      feedTop: document.querySelector('#feed').getBoundingClientRect().top,
      numRight: document.querySelector('.total-num').getBoundingClientRect().right,
      upperLeft: upper.left,
    };
  });
  expect(hits.upperH).toBeGreaterThanOrEqual(32);
  expect(hits.lowerH).toBeGreaterThanOrEqual(32);
  expect(hits.trackH).toBeLessThan(22);
  expect(hits.upperBottom).toBeLessThanOrEqual(hits.lowerTop + 0.5);
  expect(hits.lowerBottom).toBeLessThanOrEqual(hits.feedTop + 0.5);
  expect(hits.upperLeft).toBeGreaterThan(hits.numRight);
  const settingType = await posters.evaluate((el) => getComputedStyle(el).fontFamily);
  expect(settingType.toLowerCase()).not.toContain('anton');

  const postersWidth = places.posters.w;
  const axisWidth = places.axis.w;
  await posters.click();
  await expect(posters).not.toHaveAttribute('aria-pressed');
  await expect(posters).toHaveAttribute('aria-label', 'posters on off: off');
  await expect(page.locator('.layout-live')).toHaveText('posters off, layout down');
  await expect(page.locator('.poster-on')).toBeVisible();
  await expect(page.locator('.poster-off')).toBeVisible();
  const offFill = await page.locator('.poster-off').evaluate((el) => getComputedStyle(el).backgroundColor);
  const onFill = await page.locator('.poster-on').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(offFill).toBe('rgb(205, 238, 226)');
  expect(onFill).not.toBe(offFill);
  await expect(feed).toBeVisible();
  await expect(axis).toHaveAttribute('aria-disabled', 'true');
  await expect(axis).not.toHaveAttribute('aria-pressed');
  await expect(axis).toHaveAttribute('aria-label', 'layout across down: down');
  const listed = await feed.evaluate((el) => {
    const style = getComputedStyle(el);
    const img = el.querySelector('img');
    const name = el.querySelector('.name').getBoundingClientRect();
    const meta = el.querySelector('.meta').getBoundingClientRect();
    return {
      display: style.display,
      dir: style.flexDirection,
      img: img ? getComputedStyle(img).display : 'missing',
      nameTop: name.top,
      metaTop: meta.top,
    };
  });
  expect(listed.display).toBe('flex');
  expect(listed.dir).toBe('column');
  expect(listed.img).toBe('none');
  expect(Math.abs(listed.nameTop - listed.metaTop)).toBeLessThan(24);
  const acrossOpacity = await page.locator('.axis-across').evaluate((el) => getComputedStyle(el).opacity);
  expect(Number(acrossOpacity)).toBeLessThan(0.5);
  const postersOffWidth = await posters.evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(postersOffWidth - postersWidth)).toBeLessThan(1);

  await axis.click({ force: true });
  await expect(page.locator('html')).not.toHaveAttribute('data-poster-axis', /.+/);
  const keptAxis = await page.evaluate(() => localStorage.getItem('mattdoes-poster-axis'));
  expect(keptAxis).toBe('across');

  await posters.click();
  await expect(axis).not.toHaveAttribute('aria-disabled');
  await expect(axis).not.toHaveAttribute('aria-pressed');
  await expect(axis).toHaveAttribute('aria-label', 'layout across down: across');
  await expect(feed).toBeVisible();

  await axis.click();
  await expect(axis).not.toHaveAttribute('aria-pressed');
  await expect(axis).toHaveAttribute('aria-label', 'layout across down: down');
  await expect(page.locator('.axis-down')).toBeVisible();
  await expect(page.locator('.axis-across')).toBeVisible();
  const downFill = await page.locator('.axis-down').evaluate((el) => getComputedStyle(el).backgroundColor);
  const acrossFill = await page.locator('.axis-across').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(downFill).toBe('rgb(205, 238, 226)');
  expect(acrossFill).not.toBe(downFill);
  const axisDownWidth = await axis.evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(axisDownWidth - axisWidth)).toBeLessThan(1);
  await expect(page.locator('html')).toHaveAttribute('data-poster-axis', 'down');
  await expect(posters).toHaveAttribute('aria-label', 'posters on off: on');
  await expect(feed).toBeVisible();
  const stacked = await feed.evaluate((el) => {
    const style = getComputedStyle(el);
    const films = [...el.querySelectorAll('.film')].slice(0, 3);
    const feedBox = el.getBoundingClientRect();
    return {
      display: style.display,
      dir: style.flexDirection,
      overflowY: style.overflowY,
      maxHeight: style.maxHeight,
      transition: style.transitionDuration,
      animation: style.animationName,
      feedBottom: feedBox.bottom,
      cards: films.map((film) => {
        const img = film.querySelector('img').getBoundingClientRect();
        const name = film.querySelector('.name').getBoundingClientRect();
        const meta = film.querySelector('.meta')?.getBoundingClientRect() || null;
        const box = film.getBoundingClientRect();
        return {
          imgBottom: img.bottom,
          imgLeft: img.left,
          imgRight: img.right,
          nameTop: name.top,
          nameBottom: name.bottom,
          metaTop: meta ? meta.top : null,
          metaLeft: meta ? meta.left : null,
          boxTop: box.top,
          boxBottom: box.bottom,
        };
      }),
    };
  });
  expect(stacked.display).toBe('flex');
  expect(stacked.dir).toBe('column');
  expect(stacked.overflowY).toBe('visible');
  expect(stacked.maxHeight).toBe('none');
  expect(stacked.transition).toBe('0s');
  expect(stacked.animation).toBe('none');
  expect(stacked.cards.length).toBe(3);
  for (const card of stacked.cards) {
    expect(card.nameTop).toBeGreaterThanOrEqual(card.imgBottom - 1);
    expect(card.boxBottom).toBeLessThanOrEqual(stacked.feedBottom + 1);
    expect(card.nameBottom).toBeLessThanOrEqual(stacked.feedBottom + 1);
    expect(card.metaTop).not.toBeNull();
    expect(card.metaTop).toBeGreaterThanOrEqual(card.nameBottom - 1);
    expect(card.metaLeft).toBeGreaterThanOrEqual(card.imgLeft - 1);
    expect(card.metaLeft).toBeLessThan(card.imgRight);
  }
  const gaps = [
    stacked.cards[1].boxTop - stacked.cards[0].boxBottom,
    stacked.cards[2].boxTop - stacked.cards[1].boxBottom,
  ];
  expect(Math.abs(gaps[0] - gaps[1])).toBeLessThan(2);
  expect(gaps[0]).toBeGreaterThan(8);

  await axis.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(posters).toBeFocused();
  const outline = await posters.evaluate((el) => ({
    style: getComputedStyle(el).outlineStyle,
    width: getComputedStyle(el).outlineWidth,
  }));
  expect(outline.style).toBe('solid');
  expect(Number.parseFloat(outline.width)).toBeGreaterThanOrEqual(2);

  const stored = await page.evaluate(() => ({
    posters: localStorage.getItem('mattdoes-posters'),
    axis: localStorage.getItem('mattdoes-poster-axis'),
  }));
  expect(stored).toEqual({ posters: 'on', axis: 'down' });

  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('[data-posters-toggle]')).toHaveAttribute('aria-label', 'posters on off: on');
  await expect(page.locator('[data-axis-toggle]')).toHaveAttribute('aria-label', 'layout across down: down');
  await expect(page.locator('#feed')).toBeVisible();
  const restored = await page.locator('#feed').evaluate((el) => getComputedStyle(el).flexDirection);
  expect(restored).toBe('column');
});

test('posters off keeps the header and comes back', async ({ page }) => {
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  const before = await page.evaluate(() => {
    const r = (sel) => document.querySelector(sel).getBoundingClientRect();
    const head = r('.watch-head');
    const num = r('.total-num');
    const controls = r('.poster-controls');
    return { headY: head.y, headH: head.height, numH: num.height, controlsH: controls.height, controlsB: controls.bottom, headB: head.bottom };
  });

  await page.evaluate(() => {
    localStorage.setItem('mattdoes-posters', 'off');
    localStorage.setItem('mattdoes-poster-axis', 'sideways');
    localStorage.setItem('mattdoes-posters-junk', '1');
  });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('[data-posters-toggle]')).toHaveAttribute('aria-label', 'posters on off: off');
  await expect(page.locator('[data-axis-toggle]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-axis-toggle]')).toHaveAttribute('aria-label', 'layout across down: down');
  await expect(page.locator('#feed')).toBeVisible();
  await expect(page.locator('.film .name', { hasText: 'The Insider' })).toBeVisible();
  await expect(page.locator('.film', { hasText: 'The Insider' }).locator('.flag')).toHaveText('rewatch');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.total-num')).toBeVisible();
  await expect(page.locator('.poster-controls')).toBeVisible();

  const off = await page.evaluate(() => {
    const r = (sel) => document.querySelector(sel).getBoundingClientRect();
    const head = r('.watch-head');
    const num = r('.total-num');
    const word = r('.total-label');
    const controls = r('.poster-controls');
    const upper = r('[data-posters-toggle]');
    const lower = r('[data-axis-toggle]');
    const footer = r('.site-footer');
    const h1 = r('h1');
    const at = (x, y) => {
      const el = document.elementFromPoint(x, y);
      return el ? (el.getAttribute('aria-label') || el.className || el.tagName) : 'none';
    };
    return {
      attr: document.documentElement.getAttribute('data-posters'),
      axis: document.documentElement.getAttribute('data-poster-axis'),
      junk: localStorage.getItem('mattdoes-poster-axis'),
      feed: getComputedStyle(document.querySelector('#feed')).display,
      img: getComputedStyle(document.querySelector('.film-open img')).display,
      src: document.querySelector('.film-open img').getAttribute('src'),
      headY: head.y,
      headH: head.height,
      numH: num.height,
      controlsH: controls.height,
      controlsB: controls.bottom,
      headB: head.bottom,
      upperBottom: upper.bottom,
      lowerTop: lower.top,
      lowerBottom: lower.bottom,
      footerTop: footer.top,
      h1Bottom: h1.bottom,
      numRight: num.right,
      upperLeft: upper.left,
      coversWord: controls.x < word.right - 1 && controls.bottom > word.y && controls.y < word.bottom,
      countHit: at(num.x + num.width / 2, num.y + num.height / 2),
      footerHit: at(footer.x + 24, footer.y + footer.height / 2),
      textAdjust: getComputedStyle(document.documentElement).webkitTextSizeAdjust || getComputedStyle(document.documentElement).textSizeAdjust,
    };
  });
  expect(off.attr).toBe('off');
  expect(off.axis).toBeNull();
  expect(off.junk).toBeNull();
  expect(off.feed).toBe('flex');
  expect(off.img).toBe('none');
  expect(off.src).toBeNull();
  expect(Math.abs(off.headY - before.headY)).toBeLessThan(2);
  expect(Math.abs(off.headH - before.headH)).toBeLessThan(2);
  expect(off.controlsH).toBeLessThanOrEqual(off.numH / 2 + 1);
  expect(Math.abs(off.controlsB - off.headB)).toBeLessThan(2);
  expect(off.coversWord).toBe(false);
  expect(off.upperBottom).toBeLessThanOrEqual(off.lowerTop + 0.5);
  expect(off.lowerBottom).toBeLessThan(off.footerTop);
  expect(off.upperLeft).toBeGreaterThan(off.numRight);
  expect(off.h1Bottom).toBeLessThan(off.headY + 1);
  expect(String(off.countHit).toLowerCase()).not.toContain('poster');
  expect(String(off.footerHit).toLowerCase()).not.toContain('poster');
  expect(off.textAdjust).toBe('100%');

  await page.locator('[data-posters-toggle]').click();
  await expect(page.locator('#feed')).toBeVisible();
  await expect(page.locator('[data-posters-toggle]')).toHaveAttribute('aria-label', 'posters on off: on');
  await expect(page.locator('[data-axis-toggle]')).toHaveAttribute('aria-label', 'layout across down: across');
  await expect(page.locator('.film-open img').first()).toHaveAttribute('src', /posters\/visual-/);
});

test('home has no last.fm row and no wave', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('a.verb[href="/listening/"]')).toHaveCount(0);
  await expect(page.locator('.listen-line')).toHaveCount(0);
  await expect(page.locator('.wave')).toHaveCount(0);
});

test('the ether prompt hides the kicker at every width', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const display = await page.locator('.verb-kicker').evaluate((el) => getComputedStyle(el).display);
  expect(display).toBe('none');
});

function rgbContrast(c1, c2) {
  const parse = (s) => s.match(/\d+/g).slice(0, 3).map((v) => {
    const n = Number(v) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  const lum = (s) => {
    const [r, g, b] = parse(s);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(c1);
  const l2 = lum(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('computed keyboard focus rings clear 3:1 contrast on all 5 routes', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard focus pass runs on desktop');
  const checks = [
    ['/', ['a.skip-link', 'a.verb', '.preview a', '.socials a']],
    ['/watching/', ['a.skip-link', 'h1.sign a', '[data-posters-toggle]', '.film-open', '.socials a']],
    ['/unshared/', ['a.skip-link', 'h1.sign a', '.album-tile', '.tracks a', 'a.verb']],
    ['/unshared/birds1/', ['a.skip-link', 'a.home', 'h1.sign a', '#field', '#play', '#volume']],
    ['/404.html', ['a.skip-link', 'h1.sign a', '.not-found-nav a', '.socials a']],
  ];
  for (const [url, selectors] of checks) {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    for (const sel of selectors) {
      await page.keyboard.press('Tab');
      const loc = page.locator(sel).first();
      await loc.focus();
      const infoObj = await loc.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          outlineStyle: s.outlineStyle,
          outlineWidth: Number.parseFloat(s.outlineWidth) || 0,
          outlineColor: s.outlineColor,
          opacity: Number.parseFloat(s.opacity),
          zIndex: s.zIndex,
        };
      });
      expect(infoObj.outlineStyle, `${url} ${sel}`).toBe('solid');
      expect(infoObj.outlineWidth, `${url} ${sel}`).toBeGreaterThanOrEqual(2);
      expect(rgbContrast(infoObj.outlineColor, bodyBg), `${url} ${sel} (${infoObj.outlineColor} on ${bodyBg})`).toBeGreaterThanOrEqual(3);
      expect(infoObj.opacity, `${url} ${sel}`).toBe(1);
      if (sel === '.album-tile') expect(Number(infoObj.zIndex)).toBeGreaterThanOrEqual(2);
    }
  }

  // Verify scene-close and scene-source focus contrast inside open modal
  await page.goto('/watching/');
  await page.locator('a.film-open', { hasText: 'The Insider' }).click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  const sceneBg = await page.locator('#scene').evaluate((el) => getComputedStyle(el).backgroundColor);
  for (const sel of ['.scene-close', '#scene-link']) {
    await page.keyboard.press('Tab');
    await page.locator(sel).focus();
    const ring = await page.locator(sel).evaluate((el) => ({
      style: getComputedStyle(el).outlineStyle,
      color: getComputedStyle(el).outlineColor,
    }));
    expect(ring.style, sel).toBe('solid');
    expect(rgbContrast(ring.color, sceneBg), sel).toBeGreaterThanOrEqual(3);
  }

  // Verify Home spell input terminal focus cue
  await page.goto('/');
  await page.keyboard.press('Tab');
  await page.locator('.spell input').focus();
  const spellCue = await page.evaluate(() => ({
    border: getComputedStyle(document.querySelector('.spell')).borderBottomColor,
    signBg: getComputedStyle(document.querySelector('.spell-sign')).backgroundColor,
    signColor: getComputedStyle(document.querySelector('.spell-sign')).color,
  }));
  expect(rgbContrast(spellCue.border, 'rgb(0, 0, 0)')).toBeGreaterThanOrEqual(3);
  expect(rgbContrast(spellCue.signColor, spellCue.signBg)).toBeGreaterThanOrEqual(4.5);
});

test('birds1 supports full keyboard control and non-contradictory play ARIA', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard interaction check');
  await page.goto('/unshared/birds1/');
  await page.evaluate(() => document.fonts.ready);
  const field = page.locator('#field');
  await expect(field).toHaveAttribute('role', 'application');
  await field.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('data-solo', '0');
  await expect(page.locator('#status')).toContainText('solo bird 1');
  await page.keyboard.press('Space');
  await expect(field).toHaveAttribute('data-solo', '1');
  await page.keyboard.press('Escape');
  await expect(field).toHaveAttribute('data-solo', '');
  await expect(page.locator('#status')).toContainText('solo cleared');
  const held = await field.evaluate((el) => {
    const press = (key, mod) => el.dispatchEvent(new KeyboardEvent('keydown', { key, [mod]: true, bubbles: true, cancelable: true }));
    const stolen = [];
    for (const mod of ['ctrlKey', 'metaKey', 'altKey']) {
      for (const key of ['+', '=', '-', '0', 'Home', 'ArrowLeft', 'ArrowRight', 'Enter']) {
        if (!press(key, mod)) stolen.push(`${mod} ${key}`);
      }
    }
    return { stolen, solo: el.dataset.solo };
  });
  expect(held, 'browser zoom and back stay with the browser').toEqual({ stolen: [], solo: '' });
  await expect(page.locator('#status')).toContainText('solo cleared');
  await page.keyboard.press('0');
  await expect(page.locator('#status')).toContainText('view reset');

  const play = page.locator('#play');
  await expect(play).not.toHaveAttribute('aria-pressed', /.*/);
  await expect(play).toHaveAttribute('aria-label', 'play');
  await page.keyboard.press('Tab');
  await play.focus();
  await page.keyboard.press('Enter');
  await expect(play).toHaveAttribute('data-playing', 'true');
  await expect(play).toHaveAttribute('aria-label', 'stop');
  await expect(play).not.toHaveAttribute('aria-pressed', /.*/);
  const playingRing = await play.evaluate((el) => ({
    style: getComputedStyle(el).outlineStyle,
    color: getComputedStyle(el).outlineColor,
  }));
  expect(playingRing).toEqual({ style: 'solid', color: 'rgb(0, 0, 0)' });
  await page.keyboard.press('Enter');
  await expect(play).toHaveAttribute('aria-label', 'play');

  const volume = page.locator('#volume');
  await expect(volume).toHaveAttribute('aria-valuetext', '35%');
  await volume.fill('60');
  await expect(volume).toHaveAttribute('aria-valuetext', '60%');
});

test('home avoids keystroke hijack, supports Escape, and watching handles no-JS, posterless modal, and Arrow navigation', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'interaction & no-JS checks');

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const verb = page.locator('a.verb').first();
  await verb.focus();
  await page.keyboard.press('x');
  await expect(verb).toBeFocused();

  const input = page.locator('.spell input');
  await input.focus();
  await input.fill('hello');
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('');
  await expect(input).not.toBeFocused();

  // No-JS fallback on /watching/
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto('/watching/');
  await expect(noJsPage.locator('.poster-controls')).toBeHidden();
  await expect(noJsPage.locator('.film-open img').first()).toBeHidden();
  await expect(noJsPage.locator('.film .name').first()).toBeVisible();
  await noJsCtx.close();

  // Posterless modal & ArrowRight/ArrowLeft navigation
  await page.goto('/watching/');
  await page.evaluate(() => {
    const heat = [...document.querySelectorAll('.film-open')].find((el) => el.textContent.includes('Heat'));
    heat.removeAttribute('data-full');
  });
  await page.locator('a.film-open', { hasText: 'Heat' }).click();
  await expect(page.locator('#scene')).toHaveClass(/is-no-still/);
  const titleWidth = await page.locator('#scene-title').evaluate((el) => el.getBoundingClientRect().width);
  expect(titleWidth).toBeGreaterThan(20);
  await expect(page.locator('#scene-title')).toHaveAttribute('aria-live', 'polite');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#scene-title')).toHaveText('The Insider');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#scene-title')).toHaveText('Heat');
  await expect(page.locator('#scene-link')).toHaveAttribute('aria-label', 'Heat on letterboxd');
  const stolen = await page.locator('#scene').evaluate((el) => ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']
    .filter((mod) => !el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', [mod]: true, bubbles: true, cancelable: true }))));
  expect(stolen).toEqual([]);
  await expect(page.locator('#scene-title')).toHaveText('Heat');
});

test('a review with no poster gives its space to the words, and stepping starts at the top', async ({ page }, info) => {
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const films = [...document.querySelectorAll('.film-open')];
    films[1].setAttribute('data-review', 'A long sit. '.repeat(400));
    films[2].setAttribute('data-review', 'Short. '.repeat(400));
    films[1].removeAttribute('data-full');
    films[2].removeAttribute('data-full');
  });
  await page.locator('.film-open').nth(1).click();
  await expect(page.locator('#scene')).toHaveClass(/is-review/);
  await expect(page.locator('#scene')).toHaveClass(/is-no-still/);
  await expect(page.locator('.scene-still')).toBeHidden();
  const box = await page.evaluate(() => {
    const panel = document.querySelector('.scene-panel').getBoundingClientRect();
    const copy = document.querySelector('.scene-copy').getBoundingClientRect();
    return { top: copy.top - panel.top, width: copy.width / panel.width };
  });
  expect(box.top).toBeLessThan(2);
  expect(box.width).toBeGreaterThan(0.95);

  const scroller = page.locator(info.project.name === 'desktop' ? '.scene-copy' : '.scene-panel');
  expect(await scroller.evaluate((el) => { el.scrollTop = 300; return el.scrollTop; })).toBe(300);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#scene-review')).toContainText('Short.');
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});

test('a late poster error from the last film leaves the current one alone', async ({ page }) => {
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('a.film-open', { hasText: 'The Insider' }).click();
  await page.evaluate(() => { window.lastStill = document.querySelector('#scene-img'); });
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#scene-title')).not.toHaveText('The Insider');
  await page.evaluate(() => {
    window.lastStill.removeAttribute('src');
    window.lastStill.dispatchEvent(new Event('error'));
    window.lastStill.dispatchEvent(new Event('error'));
  });
  await expect(page.locator('#scene')).not.toHaveClass(/is-no-still/);
});

test('unshared: the skip link focuses the tracklist and a hovered cover shows its frame', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard and hover');
  await page.goto('/unshared/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.skip-tracks').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#tracks')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.tracks a').first()).toBeFocused();

  const tile = page.locator('.album-tile').nth(1);
  /* Painted pixels, not computed style: the cover can hide a frame that the
     style still reports. */
  const edge = async () => {
    const { data, info: size } = await sharp(await tile.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const row = Math.floor(size.height / 2) * size.width;
    let violet = 0;
    let black = 0;
    for (let x = 0; x < 8; x += 1) {
      const color = [...data.subarray((row + x) * 3, (row + x) * 3 + 3)].join();
      if (color === '169,155,255') violet += 1;
      if (color === '0,0,0') black += 1;
    }
    return { violet, black };
  };
  /* The fixture cover is black at its edge. A white one shows the band. */
  await tile.locator('img').evaluate((el) => { el.style.cssText = 'padding: 20px; background: white;'; });
  await page.mouse.move(0, 0);
  expect(await edge()).toEqual({ violet: 0, black: 0 });
  await tile.hover();
  expect(await edge()).toEqual({ violet: 2, black: 0 });
  await page.keyboard.press('Shift+Tab');
  await tile.focus();
  expect(await edge(), 'the focus ring wins while hovered and has a black band inside it').toEqual({ violet: 3, black: 3 });
});

test('no-JS watching rows match from the first film on', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'the wide first row');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto('/watching/');
  const rows = await page.locator('.film-open').evaluateAll((els) => els.map((el) => {
    const name = getComputedStyle(el.querySelector('.name'));
    return `${getComputedStyle(el).display} ${getComputedStyle(el).alignItems} ${name.fontSize}`;
  }));
  expect(rows.length).toBeGreaterThan(1);
  expect(new Set(rows).size, rows.join(' | ')).toBe(1);
  await context.close();
});

test('forced-colors mode keeps active poster toggles and home wordmark readable', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'forced-colors smoke test');
  await page.emulateMedia({ forcedColors: 'active' });

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.hero-water')).toBeHidden();
  const wordColor = await page.locator('.hero-word').evaluate((el) => getComputedStyle(el).color);
  expect(wordColor).not.toBe('rgba(0, 0, 0, 0)');
  await expect(page.locator('.hero')).toHaveAttribute('data-drawn');
  expect(await page.locator('.hero-above').evaluate((el) => getComputedStyle(el).clipPath)).toBe('none');
  await expect(page.locator('.hero-below')).toBeHidden();

  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.ether-band')).toBeHidden();
  const onBg = await page.locator('.poster-on').evaluate((el) => getComputedStyle(el).backgroundColor);
  const offBg = await page.locator('.poster-off').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(onBg).not.toBe(offBg);
});
