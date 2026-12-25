import { expect, test } from '@playwright/test';
import { openMatch, savedMatch, square, status } from './helpers';

const moves = async (page: Parameters<typeof savedMatch>[0]) => (await savedMatch(page)).moves;

test('kéo thả để đi quân; thả sai ô thì quân về chỗ cũ', async ({ page }) => {
  await openMatch(page, {});
  await square(page, 'e2').dragTo(square(page, 'e5'));
  expect(await moves(page)).toEqual([]);
  await expect(square(page, 'e2')).toHaveAttribute('aria-pressed', 'true');
  await square(page, 'e2').dragTo(square(page, 'e4'));
  await expect(square(page, 'e4')).toHaveAccessibleName(/Tốt trắng e4/);
  await expect(status(page)).toHaveText('Đến lượt bạn');
  expect((await moves(page))[0]).toBe('e2e4');
});

test('kéo nhanh ra ngoài bàn cờ rồi thả thì lần sau vẫn kéo được', async ({ page }) => {
  await openMatch(page, {});
  await square(page, 'e2').dragTo(page.locator('.topbar'));
  expect(await moves(page)).toEqual([]);
  await square(page, 'd2').dragTo(square(page, 'd4'));
  await expect.poll(async () => (await moves(page))[0]).toBe('d2d4');
});

test('kéo thả vẫn đúng sau khi lật bàn', async ({ page }) => {
  await openMatch(page, {});
  await page.getByRole('button', { name: 'Lật bàn' }).click();
  await expect(page.locator('[data-square]').first()).toHaveAttribute('data-square', 'h1');
  await square(page, 'g1').dragTo(square(page, 'f3'));
  await expect.poll(async () => (await moves(page))[0]).toBe('g1f3');
});

test('nhập thành di chuyển cả xe', async ({ page }) => {
  await openMatch(page, { startFen: '4k3/p7/8/8/8/8/P7/4K2R w K - 0 1' });
  await square(page, 'e1').click();
  await square(page, 'g1').click();
  await expect(square(page, 'g1')).toHaveAccessibleName(/Vua trắng/);
  await expect(square(page, 'f1')).toHaveAccessibleName(/Xe trắng/);
});

test('đi quân bằng bàn phím', async ({ page }) => {
  await openMatch(page, {});
  await square(page, 'a1').focus();
  for (const key of ['ArrowUp', 'ArrowRight', 'Enter']) await page.keyboard.press(key);
  await expect(square(page, 'b4')).toHaveAccessibleName('b4, đi được');
  for (const key of ['ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(key);
  await expect.poll(async () => (await moves(page))[0]).toBe('b2b4');
});

test('phong cấp: đóng hộp chọn thì chưa đi, chọn mã thì thành mã', async ({ page }) => {
  await openMatch(page, { startFen: '7k/P7/8/8/8/8/7p/K7 w - - 0 1' });
  await square(page, 'a7').click();
  await square(page, 'a8').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await moves(page)).toEqual([]);
  await square(page, 'a7').click();
  await square(page, 'a8').click();
  await page.getByRole('button', { name: 'Mã' }).click();
  await expect(square(page, 'a8')).toHaveAccessibleName(/Mã trắng/);
  expect((await moves(page))[0]).toBe('a7a8n');
});

test('chiếu hết: báo thắng, hiện sư tử, rồi đi lại được', async ({ page }) => {
  await openMatch(page, { startFen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1' });
  await expect(page.locator('.result-lion')).toBeHidden();
  await square(page, 'a1').click();
  await square(page, 'a8').click();
  await expect(status(page)).toHaveText('Chiếu hết! Bạn thắng');
  await expect(page.locator('.result-lion')).toBeVisible();
  await expect(page.locator('.mark-check')).toHaveCount(1);
  await page.getByRole('button', { name: 'Đi lại' }).click();
  await expect(status(page)).toHaveText('Đến lượt bạn');
  expect(await moves(page)).toEqual([]);
});

test('đi lại khi máy đang nghĩ thì bỏ nước của máy', async ({ page }) => {
  await openMatch(page, { level: 'king' });
  await square(page, 'e2').click();
  await square(page, 'e4').click();
  await expect(status(page)).toHaveText('Máy đang nghĩ');
  await page.getByRole('button', { name: 'Đi lại' }).click();
  await expect(status(page)).toHaveText('Đến lượt bạn');
  await square(page, 'd2').click();
  await square(page, 'd4').click();
  await expect.poll(async () => (await moves(page)).length, { timeout: 15_000 }).toBe(2);
  expect((await moves(page))[0]).toBe('d2d4');
});

test('xin thua phải xác nhận, sau đó không đi được nữa', async ({ page }) => {
  await openMatch(page, { moves: ['e2e4', 'e7e5'] });
  await page.getByRole('button', { name: 'Xin thua' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Chơi tiếp' }).click();
  await expect(status(page)).toHaveText('Đến lượt bạn');
  await page.getByRole('button', { name: 'Xin thua' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xin thua' }).click();
  await expect(status(page)).toHaveText('Bạn đã xin thua');
  await square(page, 'd2').click();
  await expect(square(page, 'd2')).toHaveAttribute('aria-pressed', 'false');
});

test('máy cờ hỏng: báo lỗi, giữ ván, bấm Thử lại thì chơi tiếp', async ({ page }) => {
  await page.addInitScript(() => {
    const RealWorker = window.Worker;
    let broken = true;
    window.Worker = class extends RealWorker {
      constructor(url: string | URL) {
        super(broken ? URL.createObjectURL(new Blob(['throw new Error("hỏng")'])) : url);
        broken = false;
      }
    };
  });
  await openMatch(page, { player: 'b' });
  await expect(page.getByRole('alert')).toContainText('Máy cờ gặp lỗi');
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(status(page)).toHaveText('Đến lượt bạn', { timeout: 15_000 });
  await expect(page.getByRole('alert')).toBeHidden();
});

test('dữ liệu lưu bị hỏng thì về màn hình mở đầu', async ({ page }) => {
  await openMatch(page, { moves: ['e2e5'] });
  await expect(page.getByRole('button', { name: 'Vào trận' })).toBeVisible();
});

test('nhớ nền sáng và ván dở sau khi tải lại', async ({ page }) => {
  await openMatch(page, { moves: ['e2e4', 'e7e5'] });
  await page.getByRole('button', { name: 'Nền sáng' }).click();
  await page.getByRole('link', { name: 'Leo Chess' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Chơi tiếp' }).click();
  await expect(page.locator('.moves .current')).toHaveText('e5');
});
