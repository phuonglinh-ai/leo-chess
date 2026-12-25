// Sư tử con tự vẽ, chỉ dùng trong chế độ cho bé. Nét tròn, không dùng vết cào.
export type CubMood = 'happy' | 'cheer' | 'careful';

const EYES: Record<CubMood, string> = {
  happy: `<ellipse cx="43" cy="66" rx="6.5" ry="8"/><ellipse cx="77" cy="66" rx="6.5" ry="8"/>`,
  cheer: `<path class="cub-line" d="M35 68Q43 56 51 68M69 68Q77 56 85 68"/>`,
  careful: `<ellipse cx="43" cy="66" rx="8" ry="10"/><ellipse cx="77" cy="66" rx="8" ry="10"/>`,
};
const SHINE: Record<CubMood, string> = {
  happy: `<circle cx="45.5" cy="63" r="2.5"/><circle cx="79.5" cy="63" r="2.5"/>`,
  cheer: '',
  careful: `<circle cx="46" cy="62" r="3"/><circle cx="80" cy="62" r="3"/>`,
};
const MOUTH: Record<CubMood, string> = {
  happy: '<path class="cub-line" d="M60 84V88M50 88Q55 95 60 88 65 95 70 88"/>',
  cheer: '<path class="cub-mouth" d="M49 87H71Q69 101 60 101T49 87Z"/>',
  careful: '<path class="cub-line" d="M60 84V88"/><circle class="cub-mouth" cx="60" cy="93" r="4.5"/>',
};

export function lionCub(mood: CubMood): string {
  return `<svg class="cub" viewBox="0 0 120 120" aria-hidden="true">
  <g class="cub-mane"><circle cx="24" cy="86" r="14"/><circle cx="96" cy="86" r="14"/><circle cx="17" cy="66" r="13"/><circle cx="103" cy="66" r="13"/></g>
  <g class="cub-fur"><circle cx="28" cy="34" r="16"/><circle cx="92" cy="34" r="16"/></g>
  <g class="cub-ear"><circle cx="29" cy="35" r="8"/><circle cx="91" cy="35" r="8"/></g>
  <path class="cub-fur" d="M60 26C90 26 104 46 104 70 104 96 84 110 60 110S16 96 16 70C16 46 30 26 60 26Z"/>
  <path class="cub-mane" d="M60 40C48 36 44 26 47 16 52 18 55 21 57 24 57 18 59 12 64 8 67 13 68 18 67 23 70 20 73 18 77 18 78 28 72 37 60 40Z"/>
  <ellipse class="cub-muzzle" cx="60" cy="88" rx="24" ry="17"/>
  <g class="cub-cheek"><circle cx="29" cy="82" r="6"/><circle cx="91" cy="82" r="6"/></g>
  <g class="cub-ink">${EYES[mood]}<path d="M52 76Q60 72 68 76 67 83 60 85 53 83 52 76Z"/></g>
  <g class="cub-shine">${SHINE[mood]}</g>
  ${MOUTH[mood]}
</svg>`;
}
