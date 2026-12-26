// axe-core in a real browser, so contrast and target size are laid out.
// Every WCAG A/AA violation (including moderate and minor) fails the run.

import { test, expect } from 'playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { prepare } from './prepare.js';

const paths = [
  '/',
  '/watching/',
  '/unshared/',
  '/unshared/birds1/',
  '/404.html',
];

async function assertCleanAxe(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map((violation) => {
    const nodes = violation.nodes.slice(0, 4).map((node) => {
      const target = node.target.join(' ');
      return `${target} — ${node.failureSummary?.split('\n')[0] || ''}`;
    }).join('\n    ');
    return `${violation.impact} ${violation.id}: ${violation.help}\n    ${nodes}`;
  }).join('\n');
  expect(results.violations, summary).toEqual([]);
}

test.beforeEach(async ({ page }, info) => {
  await prepare(page, { phone: info.project.name === 'phone' });
});

for (const url of paths) {
  test(`axe ${url}`, async ({ page }) => {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await assertCleanAxe(page);
  });
}

test('axe watching with posters off and layout down', async ({ page }) => {
  await page.goto('/watching/');
  await page.evaluate(() => {
    localStorage.setItem('mattdoes-posters', 'off');
  });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await assertCleanAxe(page);

  await page.evaluate(() => {
    localStorage.setItem('mattdoes-posters', 'on');
    localStorage.setItem('mattdoes-poster-axis', 'down');
  });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await assertCleanAxe(page);
});

test('axe watching with open scene dialog (review and still)', async ({ page }) => {
  await page.goto('/watching/');
  await page.evaluate(() => document.fonts.ready);

  await page.locator('a.film-open', { hasText: 'The Insider' }).click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  await assertCleanAxe(page);
  await page.keyboard.press('Escape');

  await page.locator('a.film-open', { hasText: 'Heat' }).click();
  await expect(page.locator('#scene')).toHaveJSProperty('open', true);
  await assertCleanAxe(page);
});

test('axe home with populated spell output', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const input = page.locator('.spell input');
  await input.fill('online');
  await input.press('Enter');
  await expect(page.locator('.spell-out')).not.toBeEmpty();
  await assertCleanAxe(page);
});
