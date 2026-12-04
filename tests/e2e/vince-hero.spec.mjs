import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://**', route => route.abort());
  await page.route('**/api/**', route => route.fulfill({ json: {} }));
});

test('hero prioritizes the current match and switches only to a confirmed final score', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-02T18:00:00Z'));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const hero = page.locator('#immersiveHero');
  const match = hero.locator('#heroMatchLink');
  const calendar = hero.locator('#heroCalendarLink');
  await expect(match).toBeHidden();
  await expect(calendar).toHaveText('Calendario ufficiale 2026/27');

  await page.clock.setFixedTime(new Date('2026-12-03T08:00:00Z'));
  await page.evaluate(() => {
    ICV_MATCH_FALLBACKS.find(fixture => fixture.matchId === 'ci-20261203').status = 'scheduled';
    renderMatchHub([]);
  });
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute('href', '#homeDash');
  await expect(match).toHaveClass(await calendar.getAttribute('class'));
  await expect(match).toHaveText('Juventus–Sassuolo · Entra nel match');
  await expect(calendar).toHaveText('Calendario');
  await expect(hero.locator('#heroMatchCue')).toBeHidden();

  await page.clock.setFixedTime(new Date('2026-12-03T22:30:00Z'));
  await page.evaluate(() => renderMatchHub([]));
  await expect(match).toContainText('Juventus–Sassuolo · Entra nel match');
  await expect(page.locator('#matchHubNextAway')).toHaveText('Sassuolo');
  await page.evaluate(() => {
    ICV_MATCH_FALLBACKS.find(fixture => fixture.matchId === 'ci-20261203').status = 'finished';
    renderMatchHub([]);
  });
  await expect(match).toHaveText('Juventus–Sassuolo · Vedi il risultato');
});

test('approved wordmark fits desktop, iPad and phones with a visible match hub', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-03T08:00:00Z'));
  for (const [width, height] of [[1440,900],[820,1180],[390,844],[320,700]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      ICV_MATCH_FALLBACKS.find(fixture => fixture.matchId === 'ci-20261203').status = 'scheduled';
      renderMatchHub([]);
    });
    await page.evaluate(async () => { await document.fonts.load('900 62px Inter', 'IL CALCIO'); });
    await expect(page.getByRole('heading', {name:'Il Calcio di Vince',exact:true})).toBeVisible();
    await expect(page.locator('#heroCalendarLink')).toHaveAttribute('href','/calendario-juventus');
    await expect(page.locator('#heroMatchLink')).toBeVisible();
    await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
    await expect.poll(() => page.locator('.hero-stadium-img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    const layout = await page.evaluate(() => {
      const title = document.querySelector('.vince-wordmark').getBoundingClientRect();
      const top = document.querySelector('.vince-top');
      const actions = [...document.querySelectorAll('.hero-actions a')].map(link => link.getBoundingClientRect());
      return {left:title.left,right:title.right,actionsFit:actions.every(rect => rect.left >= 0 && rect.right <= innerWidth),overflow:document.documentElement.scrollWidth>innerWidth,titleClipped:top.scrollWidth>top.clientWidth,fontLoaded:document.fonts.check('900 62px Inter','IL CALCIO'),hub:document.querySelector('#homeDash').getBoundingClientRect().top};
    });
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.right).toBeLessThanOrEqual(width);
    expect(layout.overflow).toBe(false);
    expect(layout.titleClipped).toBe(false);
    expect(layout.actionsFit).toBe(true);
    expect(layout.fontLoaded).toBe(true);
    expect(layout.hub).toBeLessThan(height - (width < 600 ? 70 : 0));
    await page.locator('#heroCalendarLink').focus();
    expect(await page.locator('#heroCalendarLink').evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
    await page.locator('#heroCalendarLink').evaluate(el=>el.blur());
    const rejectCookies = page.getByRole('button', { name: 'Rifiuta tutti', exact: true });
    if (await rejectCookies.isVisible()) await rejectCookies.click();
    await page.screenshot({path:`/tmp/icv-hero-preview-${width}.png`});
  }
});

test('season appears before the description, then the manifesto', async ({ page }) => {
  const start = new Date('2026-11-30T09:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 50));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const season = page.locator('.hero-tag');
  const description = page.locator('.hero-desc > span');
  const manifesto = page.locator('.manifesto');
  const underline = page.locator('.manifesto-line');
  await expect(page.locator('.hero')).toHaveClass(/is-entering/);
  await page.clock.runFor(620);
  await expect(season).toHaveCSS('opacity', '1');
  await expect(description).toHaveCSS('opacity', '0');
  await expect(manifesto).toHaveCSS('opacity', '0');
  await page.clock.runFor(310);
  expect(Number(await description.evaluate(el => getComputedStyle(el).opacity))).toBeGreaterThan(0);
  await expect(manifesto).toHaveCSS('opacity', '0');
  await page.clock.runFor(480);
  const drawn = await underline.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
  expect(drawn).toBeGreaterThan(0);
  expect(drawn).toBeLessThan(1);
  await page.clock.runFor(560);
  await expect(manifesto).toHaveCSS('opacity', '1');
  await expect(underline).toHaveCSS('transform', 'none');
  await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
});

test('hero copy stays readable if the animation bundle is unavailable', async ({ page }) => {
  await page.route('**/assets/vince-hero.js*', route => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero-tag')).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero-desc')).toHaveCSS('opacity', '1');
  await expect(page.locator('.manifesto')).toHaveCSS('opacity', '1');
});

test('reduced motion stays readable and stops a running title entrance', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
  expect(await page.locator('#heroCalendarLink').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero')).toHaveClass(/is-entering/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
  expect(await page.locator('.vince-top b').first().evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  await expect(page.locator('.manifesto')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('heading',{name:'Il Calcio di Vince',exact:true})).toBeVisible();
});
