// Chọn nước đi cho máy theo mức độ khó.
import type { Engine } from '../engine/engine';
import type { EngineScore, SearchInfo } from '../engine/uci';
import { engineOptions, LEVELS } from './levels';
import type { Match } from './match';

const ALL_MOVES = 256; // Giới hạn trên của MultiPV; đủ cho mọi thế cờ.
const EASY_LIMIT_MS = 1_000;
const CLEAR_WIN = 1_000;

function toPoints(score: EngineScore): number {
  if ('mate' in score) return score.mate > 0 ? CLEAR_WIN : -CLEAR_WIN;
  return Math.min(CLEAR_WIN, Math.max(-CLEAR_WIN, score.cp));
}

/** Chọn ngẫu nhiên, nước càng kém càng ít được chọn. random trả về số từ 0 đến dưới 1. */
export function pickEasyMove(
  candidates: readonly SearchInfo[], tolerance: number, random: () => number,
): string | null {
  if (candidates.length === 0) return null;
  const points = candidates.map(({ score }) => toPoints(score));
  const best = Math.max(...points);
  const weights = points.map((p) => Math.exp((p - best) / tolerance));
  let left = random() * weights.reduce((sum, w) => sum + w, 0);
  const index = weights.findIndex((w) => (left -= w) < 0);
  return candidates[index === -1 ? 0 : index]!.moves[0]!;
}

export async function chooseMove(
  engine: Engine, match: Match, signal: AbortSignal, random: () => number = Math.random,
): Promise<string | null> {
  const level = LEVELS[match.level];
  const position = { startFen: match.startFen, moves: match.moves };
  if ('elo' in level) {
    const { move } = await engine.search(
      { ...position, movetimeMs: level.movetimeMs, options: engineOptions(level) }, signal,
    );
    return move;
  }
  const candidates = new Map<number, SearchInfo>();
  const { move } = await engine.search(
    {
      ...position,
      depth: level.depth,
      movetimeMs: EASY_LIMIT_MS,
      options: { MultiPV: ALL_MOVES },
      onInfo: (info) => candidates.set(info.rank, info),
    },
    signal,
  );
  return pickEasyMove([...candidates.values()], level.tolerance, random) ?? move;
}

/** Nước hay nhất để gợi ý cho bé, không phụ thuộc mức độ khó của máy. */
export async function findHint(engine: Engine, match: Match, signal: AbortSignal): Promise<string | null> {
  const { move } = await engine.search(
    { startFen: match.startFen, moves: match.moves, depth: 14, movetimeMs: 1_000 }, signal,
  );
  return move;
}
