// Bộ quân tự vẽ, khung 100x100. Dáng truyền thống; vương miện của vua gợi bờm sư tử.
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type PieceColor = 'w' | 'b';

const BASE = 'M20 91V83L27 76H73L80 83V91Z';

const SHAPES: Record<PieceType, { body: string; detail: string }> = {
  p: {
    body: 'M37 76 43 53H35V45H42A14 14 0 1 1 58 45H65V53H57L63 76Z',
    detail: 'M43 53H57',
  },
  r: {
    body: 'M24 17H37V25H44V17H56V25H63V17H76V36L67 44 70 76H30L33 44 24 36Z',
    detail: 'M33 44H67M31 67H69',
  },
  b: {
    body: 'M37 76 42 63H33V55H37C27 42 36 27 46 19A6 6 0 1 1 54 19C64 27 73 42 63 55H67V63H58L63 76Z',
    detail: 'M37 55H63M50 31V45M43 38H57',
  },
  n: {
    body: 'M30 76C30 62 45 57 47 46 40 47 35 50 31 56L23 57 17 48C19 41 27 34 31 25L31 11 42 19C62 18 78 33 77 54 77 63 73 69 71 76Z',
    detail: 'M53 27C64 32 69 42 68 56M36 31 42 29M23 48 26 46',
  },
  q: {
    body: 'M31 76 27 60 15 31 32 46 34 20 45 43 50 15 55 43 66 20 68 46 85 31 73 60 69 76Z',
    detail: 'M28 61H72M30 69H70',
  },
  k: {
    body: 'M30 76 18 63 24 54 15 45 26 42 26 31 37 34 46 26V20H38V12H46V5H54V12H62V20H54V26L63 34 74 31 74 42 85 45 76 54 82 63 70 76Z',
    detail: 'M50 36V60M39 44 42 61M61 44 58 61M30 68H70',
  },
};
const BALLS = [[15, 29], [34, 18], [50, 13], [66, 18], [85, 29]]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`)
  .join('');

export function pieceSvg(color: PieceColor, type: PieceType): string {
  const { body, detail } = SHAPES[type];
  return `<svg class="piece piece--${color}" viewBox="0 0 100 100" aria-hidden="true">
  <g class="piece-body"><path d="${body}"/>${type === 'q' ? BALLS : ''}<path d="${BASE}"/></g>
  <path class="piece-detail" d="${detail}"/>
</svg>`;
}
