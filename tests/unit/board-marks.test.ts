import { Chess, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { boardMarks, corner, isDark, squareAt } from '../../src/board/board-marks';

const count = (html: string, text: string) => html.split(text).length - 1;
function marks(fen: string, selected?: Square) {
  const chess = new Chess(fen);
  const targets = selected ? chess.moves({ square: selected, verbose: true }) : [];
  return boardMarks(chess, { selected }, targets, 'w');
}
const TWO_KNIGHTS = 'r1bqkb1r/ppp2ppp/2n2n2/3pp1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5';

describe('tọa độ ô', () => {
  it('đổi qua lại đúng ở cả hai chiều bàn cờ', () => {
    expect(squareAt(7, 0, 'w')).toBe('a1');
    expect(squareAt(7, 0, 'b')).toBe('h8');
    for (const side of ['w', 'b'] as const) {
      for (let i = 0; i < 64; i++) {
        const [row, column] = [Math.floor(i / 8), i % 8];
        expect(corner(squareAt(row, column, side), side)).toEqual([column * 100, row * 100]);
      }
    }
  });
  it('a1 tối, h1 sáng', () => {
    expect(isDark('a1')).toBe(true);
    expect(isDark('h1')).toBe(false);
  });
});

describe('tín hiệu', () => {
  it('phân biệt ô đi được và ô ăn được', () => {
    const { under } = marks(TWO_KNIGHTS, 'g5');
    expect(count(under, 'class="mark-move"')).toBe(3);
    expect(count(under, 'class="mark-capture"')).toBe(2);
  });
  it('ô phong cấp chỉ đánh dấu một lần', () => {
    expect(count(marks('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7').under, 'class="mark-move"')).toBe(1);
  });
  it('chỉ hiện chữ Chiếu khi vua đang bị chiếu', () => {
    expect(marks(TWO_KNIGHTS).over).toBe('');
    const { over } = marks('r1bqkbnr/pppp1Bpp/2n5/4p3/4P3/8/PPPP1PPP/RNBQK1NR b KQkq - 0 3');
    expect(over).toContain('>Chiếu</text>');
  });
});
