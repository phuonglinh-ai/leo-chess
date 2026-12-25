// Chòm sao Leo dựng từ tọa độ thật (xích kinh theo giờ, xích vĩ theo độ, cấp sao).
type Star = [ra: number, dec: number, magnitude: number];

const STARS = {
  regulus: [10.139, 11.97, 1.36],
  eta: [10.122, 16.76, 3.5],
  algieba: [10.333, 19.84, 2.0],
  adhafera: [10.278, 23.42, 3.4],
  rasalas: [9.879, 26.01, 3.9],
  epsilon: [9.764, 23.77, 3.0],
  zosma: [11.235, 20.52, 2.6],
  chertan: [11.237, 15.43, 3.3],
  denebola: [11.818, 14.57, 2.1],
} satisfies Record<string, Star>;

type Name = keyof typeof STARS;
const LINES: Name[][] = [
  ['epsilon', 'rasalas', 'adhafera', 'algieba', 'eta', 'regulus', 'chertan', 'denebola', 'zosma', 'algieba'],
  ['zosma', 'chertan'],
];

// Nhìn từ mặt đất: xích kinh tăng về bên trái, xích vĩ tăng lên trên.
const SCALE = 30;
function project(name: Name): [number, number] {
  const [ra, dec] = STARS[name];
  const x = (11.95 - ra) * 15 * Math.cos((18 * Math.PI) / 180) * SCALE;
  return [Math.round(x), Math.round((28 - dec) * SCALE)];
}

export function leoConstellation(): string {
  const lines = LINES.map(
    (names) => `<polyline points="${names.map((n) => project(n).join()).join(' ')}"/>`,
  ).join('');
  const stars = (Object.keys(STARS) as Name[])
    .map((name) => {
      const [x, y] = project(name);
      const r = 14 - STARS[name][2] * 2.4;
      if (name !== 'regulus') return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}"/>`;
      // Regulus sáng nhất: thêm bốn tia.
      return `<path class="regulus" d="M${x} ${y - 46}l9 37 37 9-37 9-9 37-9-37-37-9 37-9z"/>`;
    })
    .join('');
  return `<svg class="constellation" viewBox="20 20 930 520" aria-hidden="true">
  <g class="constellation-lines">${lines}</g><g class="constellation-stars">${stars}</g>
</svg>`;
}
