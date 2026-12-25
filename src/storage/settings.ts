import type { Color } from 'chess.js';
import { LEVEL_IDS, type LevelId } from '../game/levels';
import { load, save } from './storage';

export type ColorChoice = Color | 'random';
export interface Settings {
  theme: 'dark' | 'light';
  color: ColorChoice;
  level: LevelId;
  /** Chế độ cho bé. */
  kid: boolean;
}

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

export function loadSettings(): Settings {
  const saved = (load('settings') ?? {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    theme: oneOf(saved.theme, ['dark', 'light'], 'dark'),
    color: oneOf(saved.color, ['w', 'b', 'random'], 'w'),
    level: oneOf(saved.level, LEVEL_IDS, 'young'),
    kid: saved.kid === true,
  };
}

export function saveSettings(changes: Partial<Settings>): void {
  save('settings', { ...loadSettings(), ...changes });
}
