import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://**', route => route.abort());
  await page.route('**/api/**', route => route.fulfill({ json: {} }));
});

test('approved wordmark fits desktop, iPad and phones with a visible match hub', async ({ page }) => {
  for (const [width, height] of [[1440,900],[820,1180],[390,844],[320,700]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', {name:'Il Calcio di Vince',exact:true})).toBeVisible();
    await expect(page.locator('.hero-season-link')).toHaveAttribute('href','/calendario-juventus');
    await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
    const layout = await page.evaluate(() => {
      const title = document.querySelector('.vince-wordmark').getBoundingClientRect();
      const top = document.querySelector('.vince-top');
      return {left:title.left,right:title.right,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,titleClipped:top.scrollWidth>top.clientWidth,fontLoaded:document.fonts.check('900 62px Inter','IL CALCIO'),hub:document.querySelector('#homeDash').getBoundingClientRect().top,image:document.querySelector('.hero-stadium-img').naturalWidth};
    });
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.right).toBeLessThanOrEqual(width);
    expect(layout.overflow).toBe(false);
    expect(layout.titleClipped).toBe(false);
    expect(layout.fontLoaded).toBe(true);
    expect(layout.hub).toBeLessThan(height - (width < 600 ? 70 : 0));
    expect(layout.image).toBeGreaterThan(0);
    await page.locator('.hero-season-link').focus();
    expect(await page.locator('.hero-season-link').evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
    await page.locator('.hero-season-link').evaluate(el=>el.blur());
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
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
  expect(await page.locator('.hero-season-link').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero')).toHaveClass(/is-entering/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.hero')).not.toHaveClass(/is-entering/);
  expect(await page.locator('.vince-top b').first().evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  await expect(page.locator('.manifesto')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('heading',{name:'Il Calcio di Vince',exact:true})).toBeVisible();
});
