import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { expectNoOverflow, openMatch, square, status, watchProblems } from './helpers';

const move = (page: Page, ply: number) => page.locator(`.moves [data-ply="${ply}"]`);
const verdict = (page: Page) => page.locator('.review-verdict');

async function analyse(page: Page, pgn: string): Promise<void> {
  await page.goto('./#phan-tich');
  await page.getByLabel('Ván dạng PGN').fill(pgn);
  await page.getByRole('button', { name: 'Phân tích', exact: true }).click();
}
const finished = (page: Page) => expect(page.locator('.summary')).toBeVisible({ timeout: 60_000 });

// Đen 3...Nf6 để bị chiếu hết, Trắng 4.Nf3 bỏ lỡ chiếu hết, Đen 5...Qh4 để mất hậu.
const SAMPLE = '[White "Bố"]\n[Black "Bé"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Nf3 Nxh5 5. O-O Qh4 6. Nxh4 *';

test('ván mẫu: đánh dấu đúng lỗi của cả Trắng và Đen', async ({ page }) => {
  const problems = watchProblems(page);
  await analyse(page, SAMPLE);
  await finished(page);
  for (const [ply, text, reason] of [
    [6, 'Nf6??', 'Để đối phương chiếu hết sau 1 nước.'],
    [7, 'Nf3??', 'Bỏ lỡ cơ hội chiếu hết sau 1 nước.'],
    [10, 'Qh4??', 'Để mất hậu ở ô h4.'],
  ] as const) {
    await expect(move(page, ply)).toHaveText(text);
    await move(page, ply).click();
    await expect(verdict(page)).toContainText('Sai lầm nghiêm trọng');
    await expect(verdict(page)).toContainText(reason);
  }
  for (const [ply, text] of [[1, 'e4'], [2, 'e5'], [5, 'Bc4'], [8, 'Nxh5'], [11, 'Nxh4']] as const) {
    await expect(move(page, ply)).toHaveText(text); // Nước tốt không bị đánh dấu
  }
  await expect(page.locator('.chart-mark--blunder')).toHaveCount(3);

  // Nước nên đi: xem trên bàn cờ, tua, rồi về lại ván.
  await move(page, 7).click();
  await page.getByRole('button', { name: 'Xem nước nên đi: Qxf7#' }).click();
  await expect(square(page, 'h5')).toHaveAccessibleName('Hậu trắng h5');
  await expect(page.locator('.mark-hint')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(square(page, 'f7')).toHaveAccessibleName('Hậu trắng f7');
  await page.getByRole('button', { name: 'Về ván cờ' }).click();
  await expect(status(page)).toHaveText('4. Nf3');
  expect(problems).toEqual([]);
});

test('Trắng để mất hậu; ván bắt đầu từ thế cờ riêng, Đen đi trước', async ({ page }) => {
  await analyse(page, '1. d4 Nf6 2. Bg5 e6 3. Nc3 Be7 4. e4 h6 5. Qh5 Nxh5 *');
  await finished(page);
  await move(page, 9).click();
  await expect(verdict(page)).toContainText('Để mất hậu ở ô h5.');

  await page.getByLabel('Ván dạng PGN').fill('[SetUp "1"]\n[FEN "6k1/8/8/8/8/8/5PPP/r5K1 w - - 0 30"]\n\n*');
  await page.getByRole('button', { name: 'Phân tích', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'không có nước đi' })).toBeVisible();

  // Đen đi trước, có chiếu hết ngay ở a1 nhưng bỏ lỡ.
  await page.getByLabel('Ván dạng PGN').fill('[SetUp "1"]\n[FEN "r5k1/8/8/8/8/8/5PPP/6K1 b - - 0 30"]\n\n30... Kf7 31. g3 *');
  await page.getByRole('button', { name: 'Phân tích', exact: true }).click();
  await finished(page);
  await expect(page.locator('.moves li').first()).toContainText('…');
  await move(page, 1).click();
  await expect(status(page)).toHaveText('30… Kf7');
  await expect(page.locator('[data-score]')).toHaveText(/^Đen /);
});

test('tua ván bằng nút, phím mũi tên và bằng cách bấm biểu đồ', async ({ page }) => {
  await analyse(page, SAMPLE);
  await finished(page);
  await page.getByRole('button', { name: 'Cuối' }).click();
  await expect(status(page)).toHaveText('6. Nxh4');
  await page.getByRole('button', { name: 'Cuối' }).blur();
  await page.keyboard.press('ArrowLeft');
  await expect(status(page)).toHaveText('5… Qh4');
  await page.keyboard.press('Home');
  await expect(status(page)).toHaveText('Thế bắt đầu');
  const plot = page.locator('.chart-plot');
  const box = (await plot.boundingBox())!;
  await plot.click({ position: { x: (box.width * 7) / 11, y: box.height / 2 } });
  await expect(status(page)).toHaveText('4. Nf3');
  await expect(move(page, 7)).toHaveAttribute('aria-current', 'true');
});

test('dừng giữa chừng, tải lại không mất phần đã xong, rồi phân tích tiếp', async ({ page }) => {
  const shuffle = Array.from({ length: 20 }, (_, i) => `${2 * i + 1}. Nf3 Nf6 ${2 * i + 2}. Ng1 Ng8`).join(' ');
  await analyse(page, shuffle);
  const label = page.locator('[data-progress] label');
  await expect(label).toHaveText(/^Đã phân tích [3-9]\/81/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Dừng' }).click();
  await expect(page.getByRole('button', { name: 'Phân tích tiếp' })).toBeVisible();
  const stopped = await label.textContent();
  await page.reload();
  await expect(label).toHaveText(stopped!);
  await page.getByRole('button', { name: 'Phân tích tiếp' }).click();
  await expect(label).not.toHaveText(stopped!);
});

test('PGN sai báo lỗi rõ; file nhiều ván lấy ván đầu', async ({ page }) => {
  await analyse(page, '1. e4 e5 2. Ke3');
  await expect(page.getByRole('alert')).toHaveText('Nước Ke3 không đúng luật.');
  await analyse(page, '[White "A"]\n\n1. e4 e5 1-0\n\n[White "B"]\n\n1. d4 d5 0-1');
  await expect(page.getByText('chỉ phân tích ván đầu tiên')).toBeVisible();
  await expect(move(page, 1)).toHaveText(/^e4/);
});

test('phân tích ván vừa chơi xong và tải file PGN', async ({ page }) => {
  await openMatch(page, { moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], level: 'hunter' });
  await expect(status(page)).toHaveText('Chiếu hết. Máy thắng');
  await page.getByRole('button', { name: 'Phân tích' }).click();
  await finished(page);
  await expect(move(page, 3)).toHaveText('g4??');
  await expect(move(page, 4)).toHaveText('Qh4#');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByText('Tải file').click()]);
  const pgn = await readFile(await download.path(), 'utf8');
  expect(pgn).toContain('[White "Bạn"]');
  expect(pgn).toContain('[Black "Thợ săn"]');
  expect(pgn).toContain('2. g4 Qh4# 0-1');
});

test('đang đấu với máy thì chưa cho phân tích', async ({ page }) => {
  await openMatch(page, { moves: ['e2e4', 'e7e5'] });
  await expect(status(page)).toHaveText('Đến lượt bạn');
  await expect(page.getByRole('button', { name: 'Phân tích' })).toBeHidden();
});

test('trình duyệt chặn lưu trữ thì phân tích và giải vẫn chạy', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('chặn'); };
  });
  await analyse(page, SAMPLE);
  await finished(page);
  await page.goto('./#co-the');
  await page.getByRole('button', { name: 'Mở bài mẫu' }).click();
  await page.getByRole('button', { name: 'Giải thế cờ' }).click();
  await expect(page.locator('.lines li').first()).toBeVisible({ timeout: 15_000 });
});

test.describe('màn hình 360px', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });
  test('nước đang chọn vẫn đọc được chữ khi rê chuột vào ở nền sáng', async ({ page }) => {
    await analyse(page, SAMPLE);
    await page.getByRole('button', { name: 'Nền sáng' }).click();
    await move(page, 1).click();
    await move(page, 1).hover();
    const colors = await move(page, 1).evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.color, style.backgroundColor];
    });
    expect(colors[0]).not.toBe(colors[1]);
  });
  test('không tràn ngang khi chọn nước có lỗi', async ({ page }) => {
    await analyse(page, SAMPLE);
    await finished(page);
    await move(page, 7).tap();
    await expect(verdict(page)).toBeVisible();
    await expectNoOverflow(page);
  });
});
