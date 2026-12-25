import { expect, test } from '@playwright/test';
import { Chess } from 'chess.js';
import { expectNoOverflow, savedMatch, square, status, watchProblems } from './helpers';

const SITES = {
  'thư mục con (GitHub Pages)': 'http://127.0.0.1:4173/leo-chess/',
  'gốc tên miền (Vercel)': 'http://127.0.0.1:4174/',
};
for (const [name, url] of Object.entries(SITES)) {
  test(`máy đi trước khi người chơi cầm quân đen, ở ${name}`, async ({ page }) => {
    const problems = watchProblems(page);
    await page.goto(url);
    await page.getByRole('button', { name: 'Vào trận' }).click();
    await page.getByRole('radio', { name: 'Đen' }).check();
    await page.getByRole('dialog').getByRole('button', { name: 'Vào trận' }).click();
    await expect(status(page)).toHaveText('Đến lượt bạn', { timeout: 20_000 });
    expect((await savedMatch(page)).moves).toHaveLength(1);
    // Bàn cờ nhìn từ phía Đen: h1 ở góc trên trái.
    await expect(page.locator('[data-square]').first()).toHaveAttribute('data-square', 'h1');
    expect(problems).toEqual([]);
  });
}

const SCREENS = {
  'máy tính': { viewport: { width: 1280, height: 800 }, hasTouch: false },
  'màn hình 360px': { viewport: { width: 360, height: 740 }, hasTouch: true },
};
for (const [name, use] of Object.entries(SCREENS)) {
  test.describe(name, () => {
    test.use(use);
    test('chơi trọn một ván, tải lại giữa chừng không mất ván', async ({ page }) => {
      test.setTimeout(150_000);
      const problems = watchProblems(page);
      await page.goto('./');
      await expectNoOverflow(page);
      await page.getByRole('button', { name: 'Vào trận' }).click();
      await page.getByRole('radio', { name: 'Trắng' }).check();
      const overflow = await page.locator('dialog form').evaluate((form) =>
        Math.max(...[...form.querySelectorAll('.choice')].map((c) => c.getBoundingClientRect().right)) -
        form.getBoundingClientRect().right);
      expect(overflow).toBeLessThanOrEqual(0.5);
      await page.getByRole('radio', { name: /Sư tử trẻ/ }).check();
      await page.getByRole('dialog').getByRole('button', { name: 'Vào trận' }).click();
      await expect(status(page)).toHaveText('Đến lượt bạn');
      await expect(page.getByRole('button', { name: 'Thử lại' })).toBeHidden();

      // Người chơi đi ngẫu nhiên (cố định hạt giống), nên ván sẽ kết thúc bằng chiếu hết hoặc hòa.
      let seed = 7;
      const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
      const game = new Chess();
      while (!game.isGameOver()) {
        const legal = game.moves({ verbose: true });
        const move = legal[random(legal.length)]!;
        for (const name of [move.from, move.to]) {
          await (use.hasTouch ? square(page, name).tap() : square(page, name).click());
        }
        if (move.isPromotion()) await page.locator(`.promotion [value="${move.promotion}"]`).click();
        game.move(move.lan);
        if (!game.isGameOver()) {
          await expect(status(page)).not.toHaveText('Máy đang nghĩ', { timeout: 15_000 });
          const { moves } = await savedMatch(page);
          expect(moves).toHaveLength(game.history().length + 1);
          game.move(moves.at(-1)!);
        }
        if (game.history().length === 6) {
          await page.reload();
          await expect(page.locator('.moves .current')).toHaveText(game.history().at(-1)!);
          expect((await savedMatch(page)).moves).toHaveLength(6);
        }
      }
      await expect(status(page)).toHaveText(game.isCheckmate() ? /^Chiếu hết/ : 'Ván hòa');
      await expectNoOverflow(page);
      expect(problems).toEqual([]);
      console.log(`${test.info().project.name}, ${name}: ${game.history().length} nước, ${await status(page).textContent()}`);
    });
  });
}
