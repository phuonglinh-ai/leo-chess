import { expect, test } from '@playwright/test';
import { expectNoOverflow, openMatch, watchProblems } from './helpers';

const ABOUT = 'Giới thiệu và giấy phép';

test('mở được trang Giới thiệu từ mọi màn hình', async ({ page }) => {
  await openMatch(page, { moves: ['e2e4', 'e7e5'] });
  for (const hash of ['#', '#dau-voi-may', '#co-the', '#giai-the-co', '#phan-tich']) {
    await page.goto(`./${hash}`);
    await page.getByRole('link', { name: ABOUT }).click();
    await expect(page.getByRole('heading', { name: ABOUT })).toBeVisible();
  }
});

for (const url of ['http://127.0.0.1:4173/leo-chess/', 'http://127.0.0.1:4174/']) {
  test(`giấy phép và biểu tượng mở được ở ${url}`, async ({ page, request }) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`${url}#gioi-thieu`);
    await expectNoOverflow(page);
    const files = await page.locator('.about a[href^="./licenses/"]').evaluateAll((links) =>
      links.map((link) => (link as HTMLAnchorElement).href));
    expect(files).toHaveLength(5);
    const icons = await page.locator('link[rel*="icon"]').evaluateAll((links) =>
      links.map((link) => (link as HTMLLinkElement).href));
    expect(icons).toHaveLength(2);
    for (const file of [...files, ...icons]) {
      const response = await request.get(file);
      expect(response.status(), file).toBe(200);
      expect((await response.body()).length, file).toBeGreaterThan(1000);
    }
    await expect(page.locator('.about')).toContainText('không kèm bảo hành');
    expect(problems).toEqual([]);
  });
}
