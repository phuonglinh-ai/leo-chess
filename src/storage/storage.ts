// Đọc ghi localStorage. Mọi thao tác đều có thể thất bại (chế độ riêng tư, hết chỗ):
// khi đó dữ liệu chỉ giữ trong bộ nhớ đến lúc đóng trang, ứng dụng vẫn chạy.
const VERSION = 1;
const PREFIX = 'leo-chess.';

export type StorageKey = 'match' | 'settings' | 'draft' | 'positions' | 'review';

/** Dữ liệu chưa ghi được xuống localStorage. */
const unsaved = new Map<StorageKey, unknown>();

export function load(key: StorageKey): unknown {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    const saved = JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null') as
      | { version?: unknown; data?: unknown }
      | null;
    return saved?.version === VERSION ? (saved.data ?? null) : null;
  } catch {
    return null;
  }
}

export function save(key: StorageKey, data: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ version: VERSION, data }));
    unsaved.delete(key);
    return true;
  } catch {
    unsaved.set(key, JSON.parse(JSON.stringify(data)));
    return false;
  }
}
