// Post pages render each dev.to article's HTML under the page's own title. Every current post is checked, since each
// brings its own markup from dev.to.
import { expect, test } from '@playwright/test';

test('every post page has one h1, no empty links, focusable code blocks and a new-tab hint', async ({ page }) => {
  await page.goto('/writing');
  const posts = [...new Set(await page.locator('main a[href^="/writing/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!)))];
  expect(posts.length).toBeGreaterThan(0);

  for (const path of posts) {
    await page.goto(path);
    const main = page.locator('main');
    await expect(main.locator('h1'), path).toHaveCount(1);
    const emptyLinks = await main.locator('.prose a').evaluateAll((links) =>
      links.filter((link) => !link.textContent?.trim() && !link.querySelector('img')).map((link) => link.outerHTML));
    expect(emptyLinks, path).toEqual([]);
    // Code blocks scroll sideways, so keyboard users must be able to focus them.
    const unfocusable = await main.locator('.prose pre').evaluateAll((blocks) => blocks.filter((block) => {
      block.focus();
      return document.activeElement !== block;
    }).length);
    expect(unfocusable, path).toBe(0);
    await expect(main.getByRole('link', { name: /^Read \/ comment on dev\.to ↗ \(opens in new tab\)$/ }), path).toBeVisible();
  }
});
