import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadSettings, saveSettings } from '../../src/storage/settings';
import { load, save } from '../../src/storage/storage';

let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it('lưu kèm số phiên bản và đọc lại được', () => {
  expect(save('match', { a: 1 })).toBe(true);
  expect(JSON.parse(data.get('leo-chess.match')!)).toEqual({ version: 1, data: { a: 1 } });
  expect(load('match')).toEqual({ a: 1 });
});
it('bỏ qua dữ liệu hỏng hoặc khác phiên bản', () => {
  data.set('leo-chess.match', '{hỏng');
  expect(load('match')).toBeNull();
  data.set('leo-chess.match', '{"version":99,"data":{}}');
  expect(load('match')).toBeNull();
});
it('không làm hỏng ứng dụng khi trình duyệt chặn lưu trữ', () => {
  vi.stubGlobal('localStorage', {
    getItem() { throw new Error('chặn'); },
    setItem() { throw new Error('hết chỗ'); },
  });
  expect(load('match')).toBeNull();
  expect(save('match', { a: 2 })).toBe(false);
  expect(load('match')).toEqual({ a: 2 }); // Vẫn dùng được đến khi đóng trang
});
it('thiết lập sai được thay bằng mặc định', () => {
  save('settings', { theme: 'light', level: 'sai' });
  expect(loadSettings()).toEqual({ theme: 'light', color: 'w', level: 'young', kid: false });
  saveSettings({ color: 'b' });
  expect(loadSettings()).toEqual({ theme: 'light', color: 'b', level: 'young', kid: false });
});
