// Đánh giá từng nước của một ván đã phân tích. Không đụng tới DOM.
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { mateFor, winChance, type FinalScore } from './score';
import { VALUE } from './threats';

/** Mức giảm cơ hội thắng (điểm %) để bị đánh dấu. Giá trị khởi đầu, có thể tinh chỉnh. */
export const THRESHOLDS = { inaccuracy: 5, mistake: 10, blunder: 15 } as const;
export type Verdict = keyof typeof THRESHOLDS;

/**
 * Bỏ lỡ chiếu hết hoặc để bị chiếu hết vẫn là lỗi nặng dù cơ hội thắng thay đổi ít.
 * Tính theo điểm (cp) của thế không có chiếu hết; vượt mức sau cùng thì thế đã ngã ngũ, không xét riêng.
 */
const MATE_LIMITS = { blunder: 700, mistake: 1000 } as const;

export interface PositionEval {
  score: FinalScore;
  /** Chuỗi nước máy cho là tốt nhất từ thế này, dạng UCI. Rỗng khi ván đã xong. */
  line: string[];
}

/** Chỉ gồm các lỗi nhận ra được chắc chắn; không chắc thì không giải thích. */
export type Reason =
  | { kind: 'missedMate'; moves: number }
  | { kind: 'allowedMate'; moves: number }
  | { kind: 'losesPiece'; piece: PieceSymbol; square: Square };

export interface MoveReview {
  verdict: Verdict | null;
  reason: Reason | null;
}

/** Thế đã xong thì tự cho điểm, không gửi cho máy. */
export function finishedEval(chess: Chess): PositionEval | null {
  if (chess.isCheckmate()) return { score: { over: chess.turn() === 'w' ? 'b' : 'w' }, line: [] };
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return { score: { over: null }, line: [] };
  return null;
}

export function classify(before: FinalScore, after: FinalScore, side: Color): Verdict | null {
  const loss = winChance(before, side) - winChance(after, side);
  if (loss >= THRESHOLDS.blunder) return 'blunder';

  // Từ đây chỉ nâng mức lỗi lên, không hạ xuống.
  const other: Color = side === 'w' ? 'b' : 'w';
  const missedMate = mateFor(before, side) !== null && mateFor(after, side) === null;
  const allowedMate = mateFor(after, other) !== null && mateFor(before, other) === null;
  const open = missedMate ? after : before;
  if ((missedMate || allowedMate) && 'cp' in open) {
    if (Math.abs(open.cp) <= MATE_LIMITS.blunder) return 'blunder';
    if (Math.abs(open.cp) <= MATE_LIMITS.mistake) return 'mistake';
  }
  if (loss >= THRESHOLDS.mistake) return 'mistake';
  return loss >= THRESHOLDS.inaccuracy ? 'inaccuracy' : null;
}

function play(chess: Chess, uci: string | undefined): Move | null {
  if (!uci) return null;
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

/**
 * Quân bị mất trắng sau nước vừa đi: nước đáp tốt nhất của đối phương ăn một quân, và phần
 * ăn lại hoặc vừa ăn được không bù nổi. Kém hơn 2 điểm quân thì coi là không chắc.
 */
function lostPiece(move: Move, reply: readonly string[]): Reason | null {
  const chess = new Chess(move.after);
  const capture = play(chess, reply[0]);
  if (!capture?.captured || capture.isEnPassant() || VALUE[capture.captured] < 3) return null;
  const canRecapture = chess.moves({ verbose: true }).some((m) => m.to === capture.to);
  const next = play(chess, reply[1]);
  const regained = Math.max(
    canRecapture ? VALUE[capture.promotion ?? capture.piece] : 0,
    next?.captured ? VALUE[next.captured] : 0,
  );
  const alreadyWon = move.captured ? VALUE[move.captured] : 0;
  return VALUE[capture.captured] - regained - alreadyWon >= 2
    ? { kind: 'losesPiece', piece: capture.captured, square: capture.to }
    : null;
}

export function reviewMove(move: Move, before: PositionEval, after: PositionEval): MoveReview {
  const side = move.color;
  // Đi đúng nước tốt nhất thì không bao giờ bị đánh dấu, dù điểm hai lần tính có lệch nhau.
  const verdict = before.line[0] === move.lan ? null : classify(before.score, after.score, side);
  if (!verdict) return { verdict: null, reason: null };

  const other: Color = side === 'w' ? 'b' : 'w';
  const missed = mateFor(before.score, side);
  if (missed !== null && mateFor(after.score, side) === null) {
    return { verdict, reason: { kind: 'missedMate', moves: missed } };
  }
  const allowed = mateFor(after.score, other);
  if (allowed !== null && mateFor(before.score, other) === null) {
    return { verdict, reason: { kind: 'allowedMate', moves: allowed } };
  }
  return { verdict, reason: lostPiece(move, after.line) };
}
