// Ván cờ để xem lại: đọc và viết PGN. Không đụng tới DOM.
import { Chess, DEFAULT_POSITION, type Color } from 'chess.js';
import { findProblems, parseFen, toFen } from './position';

export interface GameRecord {
  startFen: string;
  /** Các nước đã đi, dạng UCI. */
  moves: string[];
  names: Record<Color, string>;
  /** Kết quả theo cách ghi của PGN: 1-0, 0-1, 1/2-1/2 hoặc *. */
  result: string;
}

export type PgnError =
  | { error: 'empty' | 'syntax' | 'noMoves' | 'badStart' }
  | { error: 'illegalMove'; move: string };

const RESULTS = ['1-0', '0-1', '1/2-1/2', '*'];

/** File PGN có thể chứa nhiều ván: lấy phần trước nhãn [Tên "..."] xuất hiện sau các nước đi. */
function firstGame(text: string): { text: string; more: boolean } {
  const lines = text.split(/\r\n?|\n/);
  let inMoves = false;
  for (const [i, line] of lines.entries()) {
    const isTag = /^\s*\[\w+\s+"/.test(line);
    if (isTag && inMoves) return { text: lines.slice(0, i).join('\n'), more: true };
    if (!isTag && line.trim()) inMoves = true;
  }
  return { text: lines.join('\n'), more: false };
}

/** Thế bắt đầu đã chuẩn hóa, hoặc null nếu không an toàn để gửi cho máy. */
function safeStart(fen: string): string | null {
  const parsed = parseFen(fen);
  return 'position' in parsed && findProblems(parsed.position).length === 0 ? toFen(parsed.position) : null;
}

export function replay(startFen: string, moves: readonly string[]): Chess | null {
  try {
    const chess = new Chess(startFen);
    for (const m of moves) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return chess;
  } catch {
    return null;
  }
}

export function importPgn(input: string): { record: GameRecord; more: boolean } | PgnError {
  const { text, more } = firstGame(input.trim());
  if (!text) return { error: 'empty' };
  const chess = new Chess();
  try {
    chess.loadPgn(text);
  } catch (error) {
    const move = /Invalid move in PGN: (\S+)/.exec(String(error))?.[1];
    return move ? { error: 'illegalMove', move } : { error: 'syntax' };
  }
  const headers = chess.getHeaders();
  const moves = chess.history({ verbose: true }).map((move) => move.lan);
  if (moves.length === 0) return { error: 'noMoves' };
  const startFen = headers.FEN ? safeStart(headers.FEN) : DEFAULT_POSITION;
  if (!startFen || !replay(startFen, moves)) return { error: 'badStart' };
  const name = (value: string | undefined) => (value && value !== '?' ? value : '');
  return {
    record: {
      startFen,
      moves,
      names: { w: name(headers.White), b: name(headers.Black) },
      result: RESULTS.includes(headers.Result ?? '') ? headers.Result! : '*',
    },
    more,
  };
}

export function exportPgn({ startFen, moves, names, result }: GameRecord): string {
  const chess = replay(startFen, moves)!;
  const clean = (name: string) => name.replace(/["\\\r\n]/g, ' ').trim() || '?';
  chess.setHeader('White', clean(names.w));
  chess.setHeader('Black', clean(names.b));
  chess.setHeader('Result', result);
  return chess.pgn({ maxWidth: 80 });
}

export function restoreRecord(data: unknown): GameRecord | null {
  const d = data as Partial<GameRecord> | null;
  if (
    typeof d?.startFen !== 'string' || !Array.isArray(d.moves) || d.moves.length === 0 ||
    !d.moves.every((move) => typeof move === 'string') ||
    typeof d.names?.w !== 'string' || typeof d.names.b !== 'string' || !RESULTS.includes(d.result ?? '')
  ) {
    return null;
  }
  return safeStart(d.startFen) === d.startFen && replay(d.startFen, d.moves) ? (d as GameRecord) : null;
}
