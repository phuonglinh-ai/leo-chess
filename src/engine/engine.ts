import { parseBestMove, parseInfo, type BestMove, type SearchInfo } from './uci';

/** Phần của Worker mà lớp này cần, để kiểm thử được bằng worker giả. */
export interface EngineWorker {
  postMessage(command: string): void;
  terminate(): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export type EngineOptions = Readonly<Record<string, string | number | boolean>>;

/** Gửi lại trước mỗi lần tính, để thiết lập của lần trước (đấu, giải) không lẫn sang lần sau. */
const DEFAULT_OPTIONS: EngineOptions = { UCI_LimitStrength: false, MultiPV: 1 };

export interface SearchRequest {
  /** Thế gốc của ván; gửi kèm đủ nước đã đi để máy nhận ra lặp thế. */
  startFen: string;
  moves: readonly string[];
  movetimeMs: number;
  /** Dừng sớm khi đạt độ sâu này. */
  depth?: number;
  /** Chỉ tìm chiếu hết trong số nước này; tìm thấy thì dừng sớm. */
  mateIn?: number;
  options?: EngineOptions;
  onInfo?: (info: SearchInfo) => void;
}

/** Máy cờ dừng hẳn hoặc không trả lời. Worker đã được bỏ, lần gọi sau tự tạo worker mới. */
export class EngineError extends Error {}

const BOOT_TIMEOUT_MS = 60_000; // Gồm cả thời gian tải file .wasm trên mạng chậm.
const REPLY_GRACE_MS = 10_000;

interface Waiter {
  accept: (line: string) => boolean;
  resolve: (line: string) => void;
  reject: (error: Error) => void;
}

/**
 * Hàng đợi lệnh cho một worker Stockfish. Mỗi lúc chỉ tính một thế cờ; yêu cầu bị hủy
 * vẫn được chờ đến bestmove rồi mới tính yêu cầu kế tiếp, nên không nhận nhầm kết quả cũ.
 */
export class Engine {
  private worker: EngineWorker | null = null;
  private waiter: Waiter | null = null;
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly createWorker: () => EngineWorker) {}

  search(request: SearchRequest, signal: AbortSignal): Promise<BestMove> {
    const run = this.tail.then(() => this.run(request, signal));
    this.tail = run.catch(() => {});
    // Báo hủy cho nơi gọi ngay, còn hàng đợi vẫn chờ máy dừng hẳn ở phía sau.
    return new Promise((resolve, reject) => {
      const abort = () => reject(signal.reason);
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      run.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
    });
  }

  private async run(request: SearchRequest, signal: AbortSignal): Promise<BestMove> {
    signal.throwIfAborted();
    if (!this.worker) await this.boot();
    for (const [name, value] of Object.entries({ ...DEFAULT_OPTIONS, ...request.options })) {
      this.send(`setoption name ${name} value ${value}`);
    }
    await this.ask('isready', (line) => line === 'readyok', REPLY_GRACE_MS);
    signal.throwIfAborted();

    const moves = request.moves.length ? ` moves ${request.moves.join(' ')}` : '';
    this.send(`position fen ${request.startFen}${moves}`);
    const stop = () => this.send('stop');
    signal.addEventListener('abort', stop, { once: true });
    try {
      const depth = request.depth ? ` depth ${request.depth}` : '';
      const mate = request.mateIn ? ` mate ${request.mateIn}` : '';
      const line = await this.ask(
        `go movetime ${request.movetimeMs}${depth}${mate}`,
        (reply) => {
          const info = !signal.aborted && request.onInfo && parseInfo(reply);
          if (info) request.onInfo!(info);
          return parseBestMove(reply) !== null;
        },
        request.movetimeMs + REPLY_GRACE_MS,
      );
      signal.throwIfAborted();
      return parseBestMove(line)!;
    } finally {
      signal.removeEventListener('abort', stop);
    }
  }

  private async boot(): Promise<void> {
    const worker = this.createWorker();
    this.worker = worker;
    worker.onmessage = (event) => {
      const line = String(event.data).trim();
      if (this.waiter?.accept(line)) this.waiter.resolve(line);
    };
    worker.onerror = (event) => {
      event.preventDefault?.();
      this.fail(event.message || 'Worker lỗi');
    };
    await this.ask('uci', (line) => line === 'uciok', BOOT_TIMEOUT_MS);
  }

  private send(command: string): void {
    this.worker?.postMessage(command);
  }

  private ask(command: string, accept: Waiter['accept'], timeoutMs: number): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      if (!this.worker) return reject(new EngineError('Máy cờ đã dừng'));
      const timer = setTimeout(() => this.fail(`Không trả lời lệnh "${command}"`), timeoutMs);
      const settle = <T>(done: (value: T) => void) => (value: T) => {
        clearTimeout(timer);
        this.waiter = null;
        done(value);
      };
      this.waiter = { accept, resolve: settle(resolve), reject: settle(reject) };
      this.send(command);
    });
  }

  private fail(reason: string): void {
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
      this.worker = null;
    }
    this.waiter?.reject(new EngineError(reason));
  }
}

export function createBrowserEngine(): Engine {
  return new Engine(() => new Worker(new URL('engine/stockfish-19-lite-single.js', document.baseURI)));
}
