import { expect, type Page } from '@playwright/test';
import { DEFAULT_POSITION } from 'chess.js';
import type { MatchData } from '../../src/game/match';

export const square = (page: Page, name: string) => page.locator(`[data-square="${name}"]`);
export const status = (page: Page) => page.locator('.status');

export async function savedMatch(page: Page): Promise<MatchData> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('leo-chess.match')!).data);
}

/** Mở thẳng một ván đã lưu. */
export async function openMatch(page: Page, data: Partial<MatchData>): Promise<void> {
  const match: MatchData = {
    startFen: DEFAULT_POSITION, moves: [], player: 'w', level: 'young', resigned: false, ...data,
  };
  await page.goto('./');
  await page.evaluate((m) => localStorage.setItem('leo-chess.match', JSON.stringify({ version: 1, data: m })), match);
  await page.getByRole('link', { name: 'Leo Chess' }).waitFor();
  await page.goto('./#dau-voi-may');
  await page.reload();
}

/** Ghi lại mọi lỗi console, lỗi trang và yêu cầu hỏng. */
export function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (m) => {
    // Firefox nhắc về glyph thành phần rỗng trong file phông Roboto Slab; chữ vẫn hiện đúng.
    if (/downloadable font: glyf: empty gid/.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`);
  });
  return problems;
}

export async function expectNoOverflow(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
