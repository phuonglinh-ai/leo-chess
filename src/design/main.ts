// Trang mẫu để duyệt giao diện. Mọi thứ bên dưới dùng thành phần thật của ứng dụng.
import '@fontsource-variable/roboto-slab';
import '../styles/tokens.css';
import '../styles/base.css';
import '../board/board.css';
import '../styles/app.css';
import './design.css';
import { Chess, type Square } from 'chess.js';
import { BoardView } from '../board/board-view';
import { pieceSvg, type PieceType } from '../board/pieces';
import { leoConstellation } from '../brand/constellation';
import { clawMark, leoGlyph, lionHead } from '../brand/lion';

const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (group: string, active: Element) =>
  document.querySelectorAll(group).forEach((b) => b.setAttribute('aria-pressed', String(b === active)));

const ART: Record<string, () => string> = {
  lion: () => lionHead('Đầu sư tử, bờm như tia Mặt Trời'),
  glyph: leoGlyph,
  claw: clawMark,
  constellation: leoConstellation,
};
document.querySelectorAll<HTMLElement>('[data-art]').forEach((el) => {
  el.innerHTML = ART[el.dataset.art!]!();
});

// Nền tối, nền sáng
const themeButtons = document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]');
themeButtons.forEach((button) =>
  button.addEventListener('click', () => {
    document.documentElement.dataset.theme = button.dataset.themeChoice!;
    press('[data-theme-choice]', button);
    renderSwatches();
  }),
);

// Bàn cờ
interface Scene {
  moves: string[];
  selected?: Square;
  hint?: [Square, Square];
  title: string;
  detail: string;
}
const TWO_KNIGHTS = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5'];
const SCENES: Record<string, Scene> = {
  select: {
    moves: TWO_KNIGHTS,
    selected: 'g5',
    title: 'Trắng đi',
    detail: 'Đã chọn mã g5. Bấm vào quân trắng khác để thử.',
  },
  hint: {
    moves: TWO_KNIGHTS,
    hint: ['e4', 'd5'],
    title: 'Trắng đi',
    detail: 'Gợi ý: tốt e4 bắt tốt d5.',
  },
  check: {
    moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Bxf7+'],
    title: 'Vua đen bị chiếu',
    detail: 'Đen phải cứu vua ngay.',
  },
};

const board = new BoardView($('#board'), () => {});

function showScene(button: HTMLElement) {
  const scene = SCENES[button.dataset.scene!]!;
  const game = new Chess();
  scene.moves.forEach((move) => game.move(move));
  const last = game.history({ verbose: true }).at(-1)!;
  press('[data-scene]', button);
  $('#status').textContent = scene.title;
  $('#status-detail').textContent = scene.detail;
  const history = game.history();
  $('#moves').innerHTML = Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => {
    const cell = (n: number) =>
      `<span${n === history.length - 1 ? ' class="current" aria-current="true"' : ''}>${history[n] ?? ''}</span>`;
    return `<li>${cell(i * 2)}${cell(i * 2 + 1)}</li>`;
  }).join('');
  board.update({
    fen: game.fen(),
    orientation: 'w',
    movable: game.turn(),
    lastMove: [last.from, last.to],
    hint: scene.hint,
  });
  board.select(scene.selected ?? null);
}

document.querySelectorAll<HTMLElement>('[data-scene]').forEach((button) =>
  button.addEventListener('click', () => showScene(button)),
);
showScene($('[data-scene="select"]'));

// Quân cờ trên cả hai màu ô
const TYPES: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const pieces = (['w', 'b'] as const)
  .map((color) => `<div class="piece-row">${TYPES.map((t) => `<span>${pieceSvg(color, t)}</span>`).join('')}</div>`)
  .join('');
$('#pieces-large').innerHTML = pieces;
$('#pieces-small').innerHTML = pieces;

// Bảng màu, đọc thẳng từ tokens.css
const SWATCHES = {
  '--bg': 'Nền trang',
  '--surface': 'Bề mặt',
  '--text': 'Chữ',
  '--primary': 'Chủ đạo',
  '--square-light': 'Ô sáng',
  '--square-dark': 'Ô tối',
  '--piece-white': 'Quân trắng',
  '--piece-black': 'Quân đen',
};
function renderSwatches() {
  const style = getComputedStyle(document.documentElement);
  $('#swatches').innerHTML = Object.entries(SWATCHES)
    .map(([token, name]) => `<li><i style="background:var(${token})"></i>${name}<code>${style.getPropertyValue(token)}</code></li>`)
    .join('');
}
renderSwatches();
