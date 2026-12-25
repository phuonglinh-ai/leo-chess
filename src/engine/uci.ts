// Đọc các dòng UCI do Stockfish trả về. Không đụng tới DOM hay Worker.

export interface BestMove {
  /** Nước đi dạng UCI (ví dụ e2e4, a7a8q); null khi thế cờ không còn nước đi. */
  move: string | null;
}

/** Điểm theo góc nhìn của bên đến lượt đi, đúng như Stockfish trả về. Đổi góc nhìn ở src/game/score.ts. */
export type EngineScore = { cp: number } | { mate: number };

export interface SearchInfo {
  depth: number;
  /** Thứ hạng của phương án khi dùng MultiPV, bắt đầu từ 1. */
  rank: number;
  score: EngineScore;
  moves: string[];
}

const MOVE = '[a-h][1-8][a-h][1-8][qrbn]?';
const BEST_MOVE = new RegExp(`^bestmove\\s+(\\(none\\)|${MOVE})(?:\\s|$)`);
const INFO = new RegExp(`^info depth (\\d+) .*?score (cp|mate) (-?\\d+) .*?\\bpv ((?:${MOVE}(?: |$))+)`);

export function parseBestMove(line: string): BestMove | null {
  const move = BEST_MOVE.exec(line.trim())?.[1];
  if (move === undefined) return null;
  return { move: move === '(none)' ? null : move };
}

/** Bỏ qua dòng chỉ cho biết cận trên, cận dưới vì điểm đó chưa chốt. */
export function parseInfo(line: string): SearchInfo | null {
  const match = INFO.exec(line.trim());
  if (!match || /\b(upper|lower)bound\b/.test(line)) return null;
  const value = Number(match[3]);
  return {
    depth: Number(match[1]),
    rank: Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1),
    score: match[2] === 'cp' ? { cp: value } : { mate: value },
    moves: match[4]!.trim().split(' '),
  };
}
