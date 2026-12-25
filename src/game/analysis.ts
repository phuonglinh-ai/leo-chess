// Cho máy đánh giá lần lượt mọi thế cờ trong ván.
import { Chess, type Color } from 'chess.js';
import type { Engine } from '../engine/engine';
import type { SearchInfo } from '../engine/uci';
import type { GameRecord } from './record';
import { finishedEval, THRESHOLDS, type PositionEval } from './review';
import { toWhite, winChance } from './score';

// Dừng theo độ sâu để kết quả ổn định; giới hạn thời gian chỉ để máy chậm không phải chờ quá lâu.
const NORMAL = { depth: 16, movetimeMs: 1_500 };
/** Tính lại thế có điểm mâu thuẫn với thế ngay sau nó. */
const RECHECK = { depth: 22, movetimeMs: 4_000 };

/**
 * Máy có thể bỏ sót đòn phối hợp ở thế trước rồi mới thấy ở thế sau. Dấu hiệu: ván đi đúng nước
 * máy chọn mà điểm vẫn nhảy mạnh, hoặc nước đã đi lại tốt hơn hẳn nước máy cho là tốt nhất.
 */
export function contradicts(before: PositionEval, played: string, after: PositionEval, side: Color): boolean {
  const gain = winChance(after.score, side) - winChance(before.score, side);
  return gain >= THRESHOLDS.inaccuracy || (before.line[0] === played && -gain >= THRESHOLDS.inaccuracy);
}

/**
 * Điền dần vào evals (evals[i] là thế sau i nước), bỏ qua phần đã có nên có thể dừng rồi chạy tiếp.
 */
export async function analyseGame(
  record: GameRecord,
  evals: PositionEval[],
  engine: Engine,
  signal: AbortSignal,
  onProgress: () => void,
): Promise<void> {
  const chess = new Chess(record.startFen);
  const evaluateAt = (ply: number, position: Chess, limit: typeof NORMAL) =>
    evaluate(position, record.moves.slice(0, ply), record, limit, engine, signal);

  for (let i = 0; i <= record.moves.length; i++) {
    if (i > 0) {
      const m = record.moves[i - 1]!;
      chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    }
    if (evals[i]) continue;
    const current = finishedEval(chess) ?? (await evaluateAt(i, chess, NORMAL));
    const last = chess.history({ verbose: true }).at(-1);
    if (last && contradicts(evals[i - 1]!, last.lan, current, last.color)) {
      // Bộ nhớ của máy đã có kết quả thế sau, nên lần tính lại này thường thấy ngay.
      evals[i - 1] = await evaluateAt(i - 1, new Chess(last.before), RECHECK);
    }
    evals[i] = current;
    onProgress();
  }
}

async function evaluate(
  chess: Chess, moves: string[], record: GameRecord, limit: typeof NORMAL,
  engine: Engine, signal: AbortSignal,
): Promise<PositionEval> {
  let last: SearchInfo | null = null;
  const { move } = await engine.search(
    {
      startFen: record.startFen,
      moves,
      ...limit,
      onInfo: (info) => (last = info),
    },
    signal,
  );
  const info = last as SearchInfo | null;
  if (!info || !move) throw new Error('Máy không trả về đánh giá');
  return { score: toWhite(info.score, chess.turn()), line: info.moves[0] === move ? info.moves : [move] };
}
