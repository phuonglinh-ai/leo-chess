import type { FinalScore } from '../game/score';
import { vi } from '../i18n/vi';

/** Điểm số thành câu, ví dụ "Trắng hơn 1,5 điểm". */
export function describeScore(score: FinalScore): string {
  const t = vi.score;
  const side = (white: boolean) => vi.board.sides[white ? 'w' : 'b'];
  if ('over' in score) return score.over === null ? t.draw : t.checkmated(side(score.over === 'w'));
  if ('mate' in score) return t.mate(side(score.mate > 0), Math.abs(score.mate));
  if (Math.abs(score.cp) < 30) return t.equal;
  return t.better(side(score.cp > 0), (Math.abs(score.cp) / 100).toFixed(1).replace('.', ','));
}
