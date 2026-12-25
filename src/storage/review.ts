// Ván đang xem lại, kèm phần đã phân tích để không phải tính lại khi tải lại trang.
import { restoreRecord, type GameRecord } from '../game/record';
import type { PositionEval } from '../game/review';
import { load, save } from './storage';

export interface SavedReview {
  record: GameRecord;
  evals: PositionEval[];
  /** PGN đã dán có nhiều ván, chỉ lấy ván đầu. */
  firstOfMany?: boolean;
}

function isEval(value: unknown): value is PositionEval {
  const v = value as Partial<PositionEval> | null;
  const score = v?.score as Record<string, unknown> | undefined;
  return (
    !!score && typeof score === 'object' && Array.isArray(v?.line) && v.line.every((m) => typeof m === 'string') &&
    (Number.isFinite(score.cp) || Number.isFinite(score.mate) || ['w', 'b', null].includes(score.over as null))
  );
}

export function loadReview(): SavedReview | null {
  const saved = load('review') as { [key in keyof SavedReview]?: unknown } | null;
  const record = restoreRecord(saved?.record);
  if (!record) return null;
  const evals = Array.isArray(saved?.evals) ? saved.evals : [];
  const valid = evals.length <= record.moves.length + 1 && evals.every(isEval);
  return { record, evals: valid ? evals : [], firstOfMany: saved?.firstOfMany === true };
}

export const saveReview = (review: SavedReview): boolean => save('review', review);
