import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Engine, EngineError, type EngineWorker } from '../../src/engine/engine';

/** Worker giả: tự trả lời uci và isready; bestmove do bài kiểm thử phát. */
class FakeWorker implements EngineWorker {
  onmessage: EngineWorker['onmessage'] = null;
  onerror: EngineWorker['onerror'] = null;
  sent: string[] = [];
  terminated = false;
  silent = false;
  postMessage(command: string) {
    this.sent.push(command);
    if (this.silent) return;
    if (command === 'uci') queueMicrotask(() => this.reply('uciok'));
    if (command === 'isready') queueMicrotask(() => this.reply('readyok'));
  }
  terminate() {
    this.terminated = true;
  }
  reply(line: string) {
    this.onmessage?.({ data: line } as MessageEvent);
  }
  crash() {
    this.onerror?.({ message: 'unreachable' } as ErrorEvent);
  }
}

const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const never = new AbortController().signal;
const request = (...moves: string[]) => ({ startFen: FEN, moves, movetimeMs: 100 });
let workers: FakeWorker[];
let engine: Engine;
const flush = () => vi.advanceTimersByTimeAsync(0);
const goes = (worker: FakeWorker) => worker.sent.filter((line) => line.startsWith('go')).length;

beforeEach(() => {
  vi.useFakeTimers();
  workers = [];
  engine = new Engine(() => {
    const worker = new FakeWorker();
    workers.push(worker);
    return worker;
  });
});
afterEach(() => vi.useRealTimers());

describe('Engine', () => {
  it('gửi tùy chọn, thế gốc kèm đủ nước đi, rồi trả nước tốt nhất', async () => {
    const result = engine.search({ ...request('e2e4', 'e7e5'), options: { UCI_Elo: 1320 } }, never);
    await flush();
    expect(workers[0]!.sent).toEqual([
      'uci',
      'setoption name UCI_LimitStrength value false',
      'setoption name MultiPV value 1',
      'setoption name UCI_Elo value 1320',
      'isready',
      `position fen ${FEN} moves e2e4 e7e5`,
      'go movetime 100',
    ]);
    workers[0]!.reply('info depth 1 score cp 20');
    workers[0]!.reply('bestmove g1f3');
    await expect(result).resolves.toEqual({ move: 'g1f3' });
  });

  it('gửi giới hạn chiếu hết và báo kết quả dần dần', async () => {
    const seen: unknown[] = [];
    const result = engine.search({ ...request(), mateIn: 2, onInfo: (info) => seen.push(info) }, never);
    await flush();
    expect(workers[0]!.sent.at(-1)).toBe('go movetime 100 mate 2');
    workers[0]!.reply('info depth 3 seldepth 4 multipv 1 score mate 2 nodes 9 pv a1a6 b7a6');
    workers[0]!.reply('bestmove a1a6');
    await result;
    expect(seen).toEqual([{ depth: 3, rank: 1, score: { mate: 2 }, moves: ['a1a6', 'b7a6'] }]);
  });

  it('khi hủy: gửi stop, bỏ kết quả cũ, rồi mới tính yêu cầu mới', async () => {
    const abort = new AbortController();
    const old = engine.search(request(), abort.signal);
    old.catch(() => {});
    await flush();
    const next = engine.search(request('e2e4'), never);
    abort.abort();
    await expect(old).rejects.toMatchObject({ name: 'AbortError' });
    await flush();
    expect(workers[0]!.sent.at(-1)).toBe('stop');
    expect(goes(workers[0]!)).toBe(1);

    workers[0]!.reply('bestmove a2a3');
    await flush();
    expect(goes(workers[0]!)).toBe(2);
    workers[0]!.reply('bestmove e7e5');
    await expect(next).resolves.toEqual({ move: 'e7e5' });
    expect(workers).toHaveLength(1);
  });

  it('bỏ qua yêu cầu bị hủy khi còn đang chờ', async () => {
    const abort = new AbortController();
    const first = engine.search(request(), never);
    const second = engine.search(request('d2d4'), abort.signal);
    second.catch(() => {});
    await flush();
    abort.abort();
    workers[0]!.reply('bestmove e2e4');
    await first;
    await flush();
    expect(goes(workers[0]!)).toBe(1);
  });

  it('báo lỗi khi worker dừng, rồi tự tạo worker mới cho lần sau', async () => {
    const broken = engine.search(request(), never);
    broken.catch(() => {});
    await flush();
    workers[0]!.crash();
    await expect(broken).rejects.toBeInstanceOf(EngineError);
    expect(workers[0]!.terminated).toBe(true);

    const retry = engine.search(request(), never);
    await flush();
    workers[1]!.reply('bestmove e2e4');
    await expect(retry).resolves.toEqual({ move: 'e2e4' });
  });

  it('không treo khi máy im lặng', async () => {
    const result = engine.search(request(), never);
    result.catch(() => {});
    await flush();
    await vi.advanceTimersByTimeAsync(20_000);
    await expect(result).rejects.toBeInstanceOf(EngineError);
    expect(workers[0]!.terminated).toBe(true);
  });
});
