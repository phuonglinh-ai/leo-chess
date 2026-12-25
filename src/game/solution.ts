// Lời giải thế cờ: gom kết quả của máy thành các phương án có thể tua từng nước.
import { Chess, type Color, type Square } from 'chess.js';
import type { SearchInfo } from '../engine/uci';
import { toWhite, type WhiteScore } from './score';

export interface Step {
  san: string;
  fen: string;
  move: [Square, Square];
}
export interface SolutionLine {
  score: WhiteScore;
  depth: number;
  steps: Step[];
}

/** Đổi chuỗi nước UCI thành các bước để hiển thị; dừng ở nước đầu tiên không hợp lệ. */
export function toSteps(fen: string, moves: readonly string[]): Step[] {
  const chess = new Chess(fen);
  const steps: Step[] = [];
  for (const uci of moves) {
    try {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      steps.push({ san: move.san, fen: chess.fen(), move: [move.from, move.to] });
    } catch {
      break;
    }
  }
  return steps;
}

export class Solution {
  private readonly best = new Map<number, SearchInfo>();
  private readonly turn: Color;

  constructor(private readonly fen: string) {
    this.turn = new Chess(fen).turn();
  }

  add(info: SearchInfo): void {
    this.best.set(info.rank, info);
  }

  get lines(): SolutionLine[] {
    return [...this.best.values()]
      .sort((a, b) => a.rank - b.rank)
      .map(({ score, depth, moves }) => ({
        score: toWhite(score, this.turn),
        depth,
        steps: toSteps(this.fen, moves),
      }))
      .filter((line) => line.steps.length > 0);
  }

  /** Số nước đến chiếu hết của bên đi trước, nếu đã tìm thấy. */
  get mateIn(): number | null {
    const score = this.best.get(1)?.score;
    return score && 'mate' in score && score.mate > 0 ? score.mate : null;
  }
}
