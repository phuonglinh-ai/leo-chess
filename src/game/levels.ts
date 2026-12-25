export const LEVEL_IDS = ['cub', 'playful', 'young', 'hunter', 'leader', 'king'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

/** Mức Stockfish hỗ trợ sẵn. elo từ 1320 đến 3190; null là không giới hạn. */
interface RatedLevel {
  elo: number | null;
  movetimeMs: number;
}
/** Mức dễ tự chế: tính nông mọi nước, rồi chọn ngẫu nhiên có trọng số. */
export interface EasyLevel {
  depth: number;
  /** Mất ngần này điểm (cp) so với nước tốt nhất thì cơ hội được chọn giảm còn khoảng 37%. */
  tolerance: number;
}

export const LEVELS: Record<LevelId, RatedLevel | EasyLevel> = {
  cub: { depth: 2, tolerance: 200 },
  playful: { depth: 4, tolerance: 70 },
  young: { elo: 1320, movetimeMs: 300 },
  hunter: { elo: 1700, movetimeMs: 500 },
  leader: { elo: 2200, movetimeMs: 800 },
  king: { elo: null, movetimeMs: 1500 },
};

export function engineOptions({ elo }: RatedLevel): Record<string, string | number | boolean> {
  return elo === null
    ? { UCI_LimitStrength: false }
    : { UCI_LimitStrength: true, UCI_Elo: elo };
}
