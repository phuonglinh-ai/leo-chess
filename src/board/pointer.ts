export interface PointerTracking {
  move(event: PointerEvent): void;
  end(event: PointerEvent): void;
  cancel(): void;
}

/**
 * Theo dõi một con trỏ từ lúc nhấn đến lúc thả. Nghe trên window vì con trỏ có thể rời
 * bàn cờ ngay ở bước di chuyển đầu tiên. Trả về hàm để ngừng theo dõi.
 */
export function trackPointer(pointerId: number, handlers: PointerTracking): () => void {
  const listening = new AbortController();
  const listen = (type: 'pointermove' | 'pointerup' | 'pointercancel', run: (event: PointerEvent) => void) =>
    window.addEventListener(type, (event) => event.pointerId === pointerId && run(event), {
      signal: listening.signal,
    });
  listen('pointermove', handlers.move);
  listen('pointerup', handlers.end);
  listen('pointercancel', handlers.cancel);
  return () => listening.abort();
}
