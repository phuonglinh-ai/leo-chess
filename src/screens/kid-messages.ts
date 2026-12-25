// Lời của sư tử con: ngắn, tích cực, không khen sai và không dùng từ gây nản.
import type { Move } from 'chess.js';
import type { CubMood } from '../brand/cub';
import type { Match } from '../game/match';
import type { Threat } from '../game/threats';
import { vi } from '../i18n/vi';

export interface CubSays {
  mood: CubMood;
  text: string;
}

/** lastOwn là nước gần nhất của bé, null khi chưa đi. */
export function cubSays(match: Match, lastOwn: Move | null, threats: readonly Threat[]): CubSays {
  const t = vi.kid;
  const { result } = match;
  if (result) {
    if (!('winner' in result)) return { mood: 'cheer', text: t.draw };
    if (match.player === 'both' || result.winner === match.player) return { mood: 'cheer', text: t.win };
    return { mood: 'happy', text: result.kind === 'resign' ? t.stopped : t.lose };
  }
  if (!match.isPlayer(match.turn)) return praise(lastOwn) ?? { mood: 'happy', text: t.waiting };
  if (match.inCheck) return { mood: 'careful', text: t.inCheck };
  const worst = threats[0];
  if (worst) return { mood: 'careful', text: t.danger(vi.board.pieces[worst.piece].toLowerCase(), worst.square) };
  return praise(lastOwn) ?? { mood: 'happy', text: lastOwn ? t.yourTurn : t.hello };
}

/** Chỉ khen việc chắc chắn đã xảy ra. */
function praise(move: Move | null): CubSays | null {
  const t = vi.kid;
  if (!move) return null;
  if (move.isPromotion()) return { mood: 'cheer', text: t.promoted(vi.board.pieces[move.promotion!].toLowerCase()) };
  if (move.isKingsideCastle() || move.isQueensideCastle()) return { mood: 'cheer', text: t.castled };
  if (move.san.includes('+')) return { mood: 'cheer', text: t.gaveCheck };
  if (move.captured) return { mood: 'cheer', text: t.captured(vi.board.pieces[move.captured].toLowerCase()) };
  return null;
}
