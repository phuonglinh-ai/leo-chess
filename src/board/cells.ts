// 64 ô dạng nút bấm, dùng chung cho bàn cờ chơi và bàn cờ xếp quân.
import type { Color, Piece, Square } from 'chess.js';
import { vi } from '../i18n/vi';
import { corner, isDark, squareAt } from './board-marks';
import { pieceSvg } from './pieces';

export type Cells = Map<Square, HTMLButtonElement>;

export function createCells(host: HTMLElement, orientation: Color): Cells {
  const cells: Cells = new Map();
  for (let i = 0; i < 64; i++) {
    const [row, column] = [Math.floor(i / 8), i % 8];
    const square = squareAt(row, column, orientation);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `square${isDark(square) ? ' square--dark' : ''}`;
    button.dataset.square = square;
    button.tabIndex = i === 56 ? 0 : -1;
    button.innerHTML =
      (column === 0 ? `<span class="coord coord--rank">${square[1]}</span>` : '') +
      (row === 7 ? `<span class="coord coord--file">${square[0]}</span>` : '') +
      '<span class="square-piece"></span>';
    cells.set(square, button);
  }
  host.replaceChildren(...cells.values());
  return cells;
}

export function setCellPiece(cell: HTMLElement, piece: Piece | undefined): void {
  const key = piece ? piece.color + piece.type : '';
  if ((cell.dataset.piece ?? '') === key) return;
  cell.dataset.piece = key;
  cell.querySelector('.square-piece')!.innerHTML = piece ? pieceSvg(piece.color, piece.type) : '';
}

export const pieceName = ({ color, type }: Piece) => `${vi.board.pieces[type]} ${vi.board.colors[color]}`;

export function squareOf(event: Event): Square | undefined {
  return (event.target as Element).closest<HTMLElement>('[data-square]')?.dataset.square as Square | undefined;
}

export function squareFromPoint(host: Element, x: number, y: number, orientation: Color): Square | null {
  const box = host.getBoundingClientRect();
  const row = Math.floor(((y - box.top) / box.height) * 8);
  const column = Math.floor(((x - box.left) / box.width) * 8);
  return row < 0 || row > 7 || column < 0 || column > 7 ? null : squareAt(row, column, orientation);
}

/** Chỉ một ô nằm trong thứ tự Tab; các ô khác đến bằng phím mũi tên. */
export function focusCell(cells: Cells, square: Square): void {
  for (const [name, cell] of cells) cell.tabIndex = name === square ? 0 : -1;
  cells.get(square)?.focus({ preventScroll: true });
}

/** Trả về true nếu phím vừa bấm là phím mũi tên và đã được xử lý. */
export function moveFocus(cells: Cells, event: KeyboardEvent, orientation: Color): boolean {
  const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
  const square = squareOf(event);
  if (!step || !square) return false;
  event.preventDefault();
  const [x, y] = corner(square, orientation);
  const [row, column] = [y / 100 + step[0]!, x / 100 + step[1]!];
  if (row >= 0 && row <= 7 && column >= 0 && column <= 7) focusCell(cells, squareAt(row, column, orientation));
  return true;
}
