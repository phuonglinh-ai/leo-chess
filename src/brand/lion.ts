// Hình thương hiệu tự vẽ: đầu sư tử với bờm là tia Mặt Trời, ký hiệu cung Sư tử, vết cào.

/** Một vòng bờm: các tia nhọn dài ngắn xen kẽ, đối xứng qua trục dọc. */
function mane(count: number, valley: number, long: number, short: number, offset = 0): string {
  const step = (2 * Math.PI) / count;
  const at = (angle: number, r: number) =>
    `${(100 + r * Math.sin(angle)).toFixed(1)} ${(100 - r * Math.cos(angle)).toFixed(1)}`;
  let path = '';
  for (let i = 0; i < count; i++) {
    const a = (i + offset) * step;
    path += `${i ? 'L' : 'M'}${at(a - step / 2, valley)}L${at(a, i % 2 ? short : long)}`;
  }
  return `${path}Z`;
}

export function lionHead(label = ''): string {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="lion" viewBox="0 0 200 200" ${a11y}>
  <path fill="var(--lion-mane)" d="${mane(20, 72, 99, 86)}"/>
  <path fill="var(--lion-mane-inner)" d="${mane(20, 58, 77, 77, 0.5)}"/>
  <path fill="var(--lion-ink)" d="M46 72 50 46 76 47ZM154 72 150 46 124 47Z"/>
  <path fill="var(--lion-face)" d="M100 42 132 50 149 78 143 108 128 122 122 148 100 162 78 148 72 122 57 108 51 78 68 50Z"/>
  <path fill="var(--lion-face-shade)" d="M100 42 132 50 149 78 143 108 128 122 122 148 100 162Z"/>
  <path fill="var(--lion-mane)" d="M100 36 113 58 100 84 87 58ZM68 50 84 54 82 72ZM132 50 116 54 118 72Z"/>
  <path fill="var(--lion-ink)" d="M57 80 93 95 91 107 76 104 66 95ZM143 80 107 95 109 107 124 104 134 95Z"/>
  <path fill="var(--lion-eye)" d="M73 94 87 99 85 103 77 101ZM127 94 113 99 115 103 123 101Z"/>
  <path fill="var(--lion-ink)" d="M83 121H117L111 132 103 137V143L118 147 114 152 100 148 86 152 82 147 97 143V137L89 132Z"/>
</svg>`;
}

/** Ký hiệu cung Sư tử, vẽ bằng nét để không bị máy hiện thành emoji. */
export function leoGlyph(): string {
  return `<svg class="glyph" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true">
  <circle cx="12" cy="29" r="6"/>
  <path d="M17 25C14 18 13 6 25 6S36 17 32 25C28 33 26 41 33 42 38 43 41 40 42 36"/>
</svg>`;
}

/** Vạch nhấn, chỉ dùng cho "sai lầm nghiêm trọng". */
export function clawMark(): string {
  return `<svg class="claw" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
  <path d="M11 2C10 12 7 21 2 28 9 22 13 12 11 2ZM20 3C19 14 16 23 10 31 18 24 22 14 20 3ZM29 5C28 15 25 23 20 29 27 23 31 14 29 5Z"/>
</svg>`;
}
