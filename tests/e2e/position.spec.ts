import { expect, test, type Page } from '@playwright/test';
import { expectNoOverflow, savedMatch, square, status, watchProblems } from './helpers';

const PUZZLE = 'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1';
const tool = (page: Page, name: string) => page.locator(`[data-tool="${name}"]`);
const fenBox = (page: Page) => page.getByLabel('Mã FEN');
const solveButton = (page: Page) => page.getByRole('button', { name: 'Giải thế cờ' });

async function openEditor(page: Page, fen?: string): Promise<void> {
  await page.goto('./#co-the');
  if (fen !== undefined) await importFen(page, fen);
}
async function importFen(page: Page, fen: string): Promise<void> {
  await fenBox(page).fill(fen);
  await page.getByRole('button', { name: 'Nhập', exact: true }).click();
}

test('xếp quân: chạm khay rồi chạm ô, kéo từ khay, kéo giữa các ô, kéo ra ngoài', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: 'Xóa hết' }).click();
  await expect(page.locator('.problems')).toContainText('Thiếu vua trắng');
  await expect(solveButton(page)).toBeDisabled();

  await tool(page, 'wk').click();
  await square(page, 'e1').click();
  await tool(page, 'wk').click(); // Bỏ chọn khay
  await tool(page, 'bk').dragTo(square(page, 'e8'));
  await tool(page, 'wq').dragTo(square(page, 'a3'));
  await square(page, 'a3').dragTo(square(page, 'd1'));
  await expect(fenBox(page)).toHaveValue('4k3/8/8/8/8/8/8/3QK3 w - - 0 1');
  await expect(solveButton(page)).toBeEnabled();

  await square(page, 'd1').dragTo(page.locator('.topbar'));
  await expect(fenBox(page)).toHaveValue('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  await expect(page.locator('.problems')).toContainText('Không bên nào đủ quân');
  await expect(page.locator('.drag-ghost')).toHaveCount(0);
});

test('xếp quân bằng nút Xóa và bằng bàn phím', async ({ page }) => {
  await openEditor(page, '4k3/8/8/8/8/8/PP6/4K3 w - - 0 1');
  await tool(page, 'erase').click();
  await square(page, 'a2').click();
  await expect(square(page, 'a2')).toHaveAccessibleName('a2');
  await square(page, 'a2').press('ArrowRight');
  await page.keyboard.press('Delete');
  await expect(fenBox(page)).toHaveValue('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  await tool(page, 'wr').focus();
  await page.keyboard.press('Enter');
  await square(page, 'b2').focus();
  await page.keyboard.press('Enter');
  await expect(fenBox(page)).toHaveValue('4k3/8/8/8/8/8/1R6/4K3 w - - 0 1');
});

test('bên đi trước, quyền nhập thành và mã FEN sai', async ({ page }) => {
  await openEditor(page, 'r3k3/8/8/8/8/8/8/3K3R w KQkq - 0 1');
  await expect(page.getByRole('alert').filter({ hasText: 'Đã bỏ quyền nhập thành' })).toBeVisible();
  await expect(fenBox(page)).toHaveValue('r3k3/8/8/8/8/8/8/3K3R w q - 0 1');
  await expect(page.getByLabel('Trắng, bên vua')).toBeDisabled();
  await page.getByLabel('Đen, bên hậu').uncheck();
  await page.getByRole('radio', { name: 'Đen' }).check();
  await expect(fenBox(page)).toHaveValue('r3k3/8/8/8/8/8/8/3K3R b - - 0 1');
  await importFen(page, 'xyz');
  await expect(page.getByRole('alert').filter({ hasText: 'đủ 8 hàng' })).toBeVisible();
  await expect(square(page, 'h1')).toHaveAccessibleName('Xe trắng h1'); // Bàn cờ giữ nguyên
});

test('thế cờ sai không vào được màn hình giải, kể cả qua địa chỉ', async ({ page }) => {
  for (const [fen, message] of [
    ['4k3/8/8/8/8/8/8/4RK2 w - - 0 1', 'Bên không đến lượt đang bị chiếu'],
    ['8/8/8/3kK3/8/8/8/R7 w - - 0 1', 'Hai vua không được đứng cạnh nhau'],
    ['4k3/8/8/8/8/8/PPPPPPPP/QQ2K3 w - - 0 1', 'quá nhiều hậu'],
    ['R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', 'đã chiếu hết'],
  ] as const) {
    await openEditor(page, fen);
    await expect(page.locator('.problems')).toContainText(message);
    for (const name of ['Giải thế cờ', 'Chơi với máy', 'Tự chơi']) {
      await expect(page.getByRole('button', { name })).toBeDisabled();
    }
  }
  await page.goto('./#giai-the-co');
  await expect(status(page)).toHaveText('Xếp thế cờ');
});

test('bài mẫu: giải ra Ra6, chiếu hết sau 2 nước, tua được lời giải', async ({ page }) => {
  const problems = watchProblems(page);
  await openEditor(page);
  await page.getByRole('button', { name: 'Mở bài mẫu' }).click();
  await expect(fenBox(page)).toHaveValue(PUZZLE);
  await solveButton(page).click();
  await page.getByLabel('Mục tiêu').selectOption('2');
  await expect(status(page)).toHaveText('Trắng chiếu hết sau 2 nước', { timeout: 15_000 });
  await expect(page.locator('[data-detail]')).toHaveText('Trắng nên đi Ra6.');
  await expect(page.locator('.mark-hint')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(square(page, 'a6')).toHaveAccessibleName('Xe trắng a6');
  await page.getByRole('button', { name: 'Cuối' }).click();
  await expect(page.locator('.lines [aria-current]')).toHaveText(/#$/);
  await expect(page.locator('.mark-check')).toHaveCount(1);
  await page.getByRole('button', { name: 'Đầu' }).click();
  await expect(square(page, 'a1')).toHaveAccessibleName('Xe trắng a1');
  expect(problems).toEqual([]);
});

test('không tìm thấy thì nói rõ thời gian; dừng và tìm lâu hơn được', async ({ page }) => {
  await openEditor(page, '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1');
  await solveButton(page).click();
  await expect(page.locator('.lines li')).toHaveCount(3, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Dừng' }).click();
  await expect(status(page)).not.toHaveText('Đang tìm lời giải');
  await expect(page.locator('.lines button').first()).toBeEnabled();
  await page.getByLabel('Mục tiêu').selectOption('1');
  await expect(status(page)).toHaveText(/^Chưa tìm thấy chiếu hết trong 1 nước sau \d+ giây$/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Tìm lâu hơn' }).click();
  await expect(status(page)).toHaveText('Đang tìm lời giải');
  await page.getByRole('button', { name: 'Sửa thế cờ' }).click();
  await expect(status(page)).toHaveText('Xếp thế cờ');
});

test('tự chơi cả hai bên từ thế cờ, rồi quay về thế cờ', async ({ page }) => {
  await openEditor(page, PUZZLE);
  await page.getByRole('button', { name: 'Tự chơi' }).click();
  await expect(status(page)).toHaveText('Trắng đi');
  await expect(page.getByRole('button', { name: 'Xin thua' })).toBeHidden();
  for (const [from, to] of [['a1', 'a6'], ['b7', 'a6'], ['b6', 'b7']] as const) {
    await square(page, from).click();
    await square(page, to).click();
  }
  await expect(status(page)).toHaveText('Chiếu hết! Trắng thắng');
  await page.getByRole('button', { name: 'Đi lại' }).click();
  await expect(status(page)).toHaveText('Trắng đi');
  await page.getByRole('button', { name: 'Về thế cờ' }).click();
  await expect(fenBox(page)).toHaveValue(PUZZLE);
});

test('chơi với máy từ thế cờ, máy đi trước', async ({ page }) => {
  await openEditor(page, PUZZLE);
  await page.getByRole('button', { name: 'Chơi với máy' }).click();
  await page.getByRole('dialog').getByRole('radio', { name: 'Đen' }).check();
  await page.getByRole('dialog').getByRole('button', { name: 'Vào trận' }).click();
  await expect.poll(async () => (await savedMatch(page)).moves.length, { timeout: 15_000 }).toBe(1);
  expect((await savedMatch(page)).startFen).toBe(PUZZLE);
});

test('bộ sưu tập: lưu, mở lại sau khi tải lại trang, xóa; tên không chạy thành mã', async ({ page }) => {
  await openEditor(page, PUZZLE);
  const name = 'Bài <img src=x onerror=alert(1)> số 1';
  await page.getByLabel('Tên thế cờ').fill(name);
  await page.getByRole('button', { name: 'Lưu thế cờ' }).click();
  await expect(page.locator('.collection li strong')).toHaveText(name);
  await page.getByRole('button', { name: 'Thế ban đầu' }).click();
  await page.reload();
  await expect(fenBox(page)).toHaveValue(/^rnbqkbnr/); // Thế đang xếp cũng được giữ
  await page.getByRole('button', { name: /^Mở:/ }).click();
  await expect(fenBox(page)).toHaveValue(PUZZLE);
  await page.getByRole('button', { name: /^Xóa:/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa' }).click();
  await expect(page.getByText('Chưa lưu thế cờ nào.')).toBeVisible();
});

test.describe('màn hình 360px', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });
  test('xếp quân bằng chạm và không tràn ngang', async ({ page }) => {
    await openEditor(page, '4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    await tool(page, 'wq').tap();
    await square(page, 'd4').tap();
    await expect(square(page, 'd4')).toHaveAccessibleName('Hậu trắng d4');
    await expectNoOverflow(page);
    await solveButton(page).tap();
    await expect(page.locator('.lines li').first()).toBeVisible({ timeout: 15_000 });
    await expectNoOverflow(page);
  });
});
