// Dựng tín hiệu trên bàn cờ thành chuỗi SVG. Hàm thuần, không đụng tới DOM.
import type { Chess, Color, Move, Square } from 'chess.js';
import { vi } from '../i18n/vi';

export interface BoardSignals {
  selected?: Square | null;
  lastMove?: [Square, Square];
  hint?: [Square, Square];
  /** Quân nên đi: bước gợi ý đầu tiên, chưa chỉ ô đến. */
  hintPiece?: Square;
  /** Quân đang bị tấn công mà chưa được bảo vệ đủ. */
  danger?: readonly Square[];
}

/** Ô ở hàng, cột trên màn hình (0 đến 7, tính từ góc trên trái). */
export function squareAt(row: number, column: number, orientation: Color): Square {
  const [r, c] = orientation === 'w' ? [row, column] : [7 - row, 7 - column];
  return `${'abcdefgh'[c]}${8 - r}` as Square;
}

/** Góc trên trái của ô, trên bàn cờ 800x800. */
export function corner(square: Square, orientation: Color): [number, number] {
  const x = square.charCodeAt(0) - 97;
  const y = 8 - Number(square[1]);
  return orientation === 'w' ? [x * 100, y * 100] : [(7 - x) * 100, (7 - y) * 100];
}

export const isDark = (square: Square) => (square.charCodeAt(0) + Number(square[1])) % 2 === 0;
export const isCapture = (move: Move) => move.isCapture() || move.isEnPassant();

export function checkedKing(chess: Chess): Square | undefined {
  return chess.isCheck() ? chess.findPiece({ type: 'k', color: chess.turn() })[0] : undefined;
}

function lastMoveMark([x, y]: [number, number]): string {
  const d = [[6, 6, 1, 1], [94, 6, -1, 1], [6, 94, 1, -1], [94, 94, -1, -1]]
    .map(([cx, cy, sx, sy]) => `M${x + cx!} ${y + cy! + 24 * sy!}v${-24 * sy!}h${24 * sx!}`)
    .join('');
  return `<path class="mark-last-under" d="${d}"/><path class="mark-last" d="${d}"/>`;
}

export function selectedMark([x, y]: [number, number]): string {
  return `<rect class="mark-selected-fill" x="${x}" y="${y}" width="100" height="100"/>
    <rect class="mark-selected-outer" x="${x + 4}" y="${y + 4}" width="92" height="92"/>
    <rect class="mark-selected-inner" x="${x + 12}" y="${y + 12}" width="76" height="76"/>`;
}

function targetMark(move: Move, [x, y]: [number, number]): string {
  const circle = (name: string, r: number) => `<circle class="${name}" cx="${x + 50}" cy="${y + 50}" r="${r}"/>`;
  return isCapture(move)
    ? circle('mark-capture-under', 42) + circle('mark-capture', 42)
    : circle('mark-move', 16);
}

function checkMark([x, y]: [number, number]): string {
  const points = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 40 : 60;
    const a = (i * Math.PI) / 12;
    return `${(x + 50 + r * Math.sin(a)).toFixed(1)},${(y + 50 - r * Math.cos(a)).toFixed(1)}`;
  });
  return `<polygon class="mark-check" points="${points.join(' ')}"/>`;
}

function checkLabel([x, y]: [number, number]): string {
  // Ở hàng dưới cùng, đặt nhãn lên trên để không bị mép bàn cờ cắt.
  const top = y === 700 ? y - 20 : y + 84;
  return `<g class="mark-check-label"><rect x="${x + 2}" y="${top}" width="96" height="36" rx="6"/>
    <text x="${x + 50}" y="${top + 27}">${vi.board.check}</text></g>`;
}

function hintPieceMark([x, y]: [number, number]): string {
  const ring = (name: string) => `<rect class="${name}" x="${x + 7}" y="${y + 7}" width="86" height="86" rx="26"/>`;
  return ring('mark-hint-piece-under') + ring('mark-hint-piece');
}

/** Biển tam giác ở góc ô, khác hẳn hình tròn và khung của các tín hiệu khác. */
function dangerMark([x, y]: [number, number]): string {
  return `<g class="mark-danger" transform="translate(${x + 62} ${y + 2})"><path d="M18 3 34 32H2Z"/>
    <path class="mark-danger-sign" d="M18 13V21M18 26.5V27"/></g>`;
}

function hintArrow(from: [number, number], to: [number, number]): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const tip = Math.hypot(dx, dy) - 14;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return `<path class="mark-hint" transform="translate(${from[0] + 50} ${from[1] + 50}) rotate(${angle})"
    d="M22-9H${tip - 38}V-27L${tip} 0 ${tip - 38} 27V9H22Z"/>`;
}

/** under nằm dưới quân cờ, over nằm trên. targets là các nước đi của quân đang chọn. */
export function boardMarks(chess: Chess, signals: BoardSignals, targets: Move[], orientation: Color) {
  const at = (square: Square) => corner(square, orientation);
  const king = checkedKing(chess);
  // Phong cấp có bốn nước cùng ô đến, chỉ đánh dấu một lần.
  const unique = targets.filter((move, i) => targets.findIndex((m) => m.to === move.to) === i);
  return {
    under: [
      ...(signals.lastMove ?? []).map((square) => lastMoveMark(at(square))),
      signals.hintPiece ? hintPieceMark(at(signals.hintPiece)) : '',
      signals.selected ? selectedMark(at(signals.selected)) : '',
      king ? checkMark(at(king)) : '',
      ...unique.map((move) => targetMark(move, at(move.to))),
    ].join(''),
    over: [
      ...(signals.danger ?? []).map((square) => dangerMark(at(square))),
      signals.hint ? hintArrow(at(signals.hint[0]), at(signals.hint[1])) : '',
      king ? checkLabel(at(king)) : '',
    ].join(''),
  };
}
