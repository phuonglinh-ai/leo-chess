// Bộ sưu tập thế cờ và thế cờ đang xếp dở.
import { parseFen } from '../game/position';
import { load, save } from './storage';

export interface SavedPosition {
  id: string;
  name: string;
  fen: string;
}

const isSaved = (value: unknown): value is SavedPosition => {
  const v = value as Partial<SavedPosition> | null;
  return (
    typeof v?.id === 'string' && typeof v.name === 'string' &&
    typeof v.fen === 'string' && 'position' in parseFen(v.fen)
  );
};

export function loadPositions(): SavedPosition[] {
  const saved = load('positions');
  return Array.isArray(saved) ? saved.filter(isSaved) : [];
}

export function addPosition(name: string, fen: string): boolean {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return save('positions', [{ id, name, fen }, ...loadPositions()]);
}

export function removePosition(id: string): boolean {
  return save('positions', loadPositions().filter((position) => position.id !== id));
}

export function loadDraft(): string | null {
  const fen = load('draft');
  return typeof fen === 'string' && 'position' in parseFen(fen) ? fen : null;
}
export const saveDraft = (fen: string): boolean => save('draft', fen);
