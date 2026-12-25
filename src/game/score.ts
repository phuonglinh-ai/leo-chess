import type { Color } from 'chess.js';
import type { EngineScore } from '../engine/uci';

/** Điểm theo góc nhìn của Trắng: số dương là Trắng hơn. */
export type WhiteScore = EngineScore;
/** Thêm trường hợp ván đã xong: over là bên thắng, null là hòa. */
export type FinalScore = WhiteScore | { over: Color | null };

/** Nơi duy nhất đổi điểm từ góc nhìn bên đến lượt đi sang góc nhìn của Trắng. */
export function toWhite(score: EngineScore, turn: Color): WhiteScore {
  if (turn === 'w') return score;
  return 'cp' in score ? { cp: -score.cp } : { mate: -score.mate };
}

/** Cơ hội thắng của một bên, từ 0 đến 100. Công thức khởi đầu ở mục 5.5 của CLAUDE.md. */
export function winChance(score: FinalScore, side: Color): number {
  const white =
    'over' in score ? (score.over === null ? 50 : score.over === 'w' ? 100 : 0)
    : 'mate' in score ? (score.mate > 0 ? 100 : 0)
    : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * score.cp)) - 1);
  return side === 'w' ? white : 100 - white;
}

/** Số nước đến khi bên này chiếu hết (0 là đã chiếu hết); null nếu không có. */
export function mateFor(score: FinalScore, side: Color): number | null {
  if ('over' in score) return score.over === side ? 0 : null;
  if (!('mate' in score)) return null;
  return score.mate > 0 === (side === 'w') ? Math.abs(score.mate) : null;
}
