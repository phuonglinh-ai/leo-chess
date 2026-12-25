import { expect, test, type Page } from '@playwright/test';
import { expectNoOverflow, openMatch, savedMatch, square, status, watchProblems } from './helpers';

const cub = (page: Page) => page.locator('.cub-says p');
const kidSwitch = (page: Page) => page.getByRole('checkbox', { name: /Chế độ cho bé/ });

test('bật ở màn hình mở đầu: chọn sẵn mức dễ nhất, máy đáp lại, tải lại vẫn nhớ', async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto('./');
  await kidSwitch(page).check();
  await page.getByRole('button', { name: 'Vào trận' }).click();
  await expect(page.getByRole('radio', { name: /Sư tử con/ })).toBeChecked();
  await page.getByRole('dialog').getByRole('button', { name: 'Vào trận' }).click();
  await expect(cub(page)).toHaveText('Chào bé! Mình cùng chơi nhé.');
  await square(page, 'e2').click();
  await square(page, 'e4').click();
  await expect(status(page)).toHaveText('Đến lượt bạn');
  expect((await savedMatch(page)).moves).toHaveLength(2);
  expect((await savedMatch(page)).level).toBe('cub');
  await page.reload();
  await expect(kidSwitch(page)).toBeChecked();
  await expect(page.locator('.cub')).toBeVisible();
  expect(problems).toEqual([]);
});

test('gợi ý hai bước: chỉ quân trước, chỉ ô đến sau, đi xong thì hết gợi ý', async ({ page }) => {
  await openMatch(page, { startFen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', level: 'cub' });
  await expect(page.getByRole('button', { name: 'Gợi ý' })).toBeHidden();
  await kidSwitch(page).check();
  await page.getByRole('button', { name: 'Gợi ý' }).click();
  await expect(cub(page)).toHaveText('Bé thử nhìn quân xe ở a1 xem!', { timeout: 15_000 });
  await expect(page.locator('.mark-hint-piece')).toHaveCount(1);
  await expect(page.locator('.mark-hint')).toHaveCount(0);
  await page.getByRole('button', { name: 'Chỉ rõ hơn' }).click();
  await expect(cub(page)).toHaveText('Đưa quân xe đến a8 nhé!');
  await expect(page.locator('.mark-hint')).toHaveCount(1);
  await square(page, 'a1').click();
  await square(page, 'a8').click();
  await expect(cub(page)).toHaveText('Chiến thắng rồi! Giỏi quá đi!');
  await expect(page.locator('.mark-hint')).toHaveCount(0);
  await expect(page.locator('.result-lion')).toBeHidden();
  await expect(page.locator('.panel')).not.toContainText('hạ Sư tử con');
});

test('đi quân trong lúc chờ gợi ý thì bỏ gợi ý, máy vẫn đáp', async ({ page }) => {
  await openMatch(page, { level: 'cub' });
  await kidSwitch(page).check();
  await page.getByRole('button', { name: 'Gợi ý' }).click();
  await square(page, 'd2').click();
  await square(page, 'd4').click();
  await expect.poll(async () => (await savedMatch(page)).moves.length, { timeout: 15_000 }).toBe(2);
  await expect(page.getByRole('button', { name: 'Gợi ý' })).toBeEnabled();
  await expect(page.locator('.mark-hint-piece')).toHaveCount(0);
});

test('cảnh báo quân bị tấn công chỉ có trong chế độ cho bé', async ({ page }) => {
  await openMatch(page, { startFen: '4k3/p7/8/3r4/8/8/P2N4/7K w - - 0 1', level: 'cub' });
  await expect(page.locator('.mark-danger')).toHaveCount(0);
  await kidSwitch(page).check();
  await expect(cub(page)).toContainText('quân mã ở d2');
  await expect(page.locator('.mark-danger')).toHaveCount(1);
  await expect(square(page, 'd2')).toHaveAccessibleName('Mã trắng d2, đang bị tấn công');
  await kidSwitch(page).uncheck();
  await expect(page.locator('.mark-danger')).toHaveCount(0);
  await expect(page.locator('.cub-says')).toBeHidden();
});

test('không có từ "thua" khi hết ván; phân tích dùng chữ nhẹ, không vết cào', async ({ page }) => {
  await openMatch(page, { moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], level: 'cub' });
  await kidSwitch(page).check();
  await expect(status(page)).toHaveText('Hết ván rồi');
  await expect(cub(page)).toHaveText('Bé chơi hay lắm! Mình thử lại nhé?');
  await expect(page.locator('.panel')).not.toContainText(/thua/i);
  await page.getByRole('button', { name: 'Phân tích' }).click();
  await expect(page.locator('.summary')).toBeVisible({ timeout: 30_000 });
  await page.locator('.moves [data-ply="3"]').click();
  await expect(page.locator('.review-verdict')).toContainText('Cần để ý');
  await expect(page.locator('.claw')).toHaveCount(0);
  await expect(page.locator('.panel')).not.toContainText('Sai lầm');
});

test('màn hình 360px: gợi ý và lời nhắn không làm tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openMatch(page, { startFen: '4k3/p7/8/3r4/8/8/P2N4/7K w - - 0 1', level: 'cub' });
  await kidSwitch(page).check();
  await expect(page.locator('.cub')).toBeVisible();
  await expectNoOverflow(page);
});
