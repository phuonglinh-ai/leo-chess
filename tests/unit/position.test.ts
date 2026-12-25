import { DEFAULT_POSITION } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { findProblems, isPlayable, parseFen, toFen, type Position } from '../../src/game/position';

function position(fen: string): Position {
  const parsed = parseFen(fen);
  if ('error' in parsed) throw new Error(parsed.error);
  return parsed.position;
}
const problems = (fen: string) => findProblems(position(fen));
const normalized = (fen: string) => toFen(position(fen));

describe('đọc và viết FEN', () => {
  it('giữ nguyên FEN hợp lệ', () => {
    for (const fen of [
      DEFAULT_POSITION,
      'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1',
      'rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3',
    ]) {
      expect(normalized(fen)).toBe(fen);
      expect(isPlayable(fen)).toBe(true);
    }
  });
  it('chấp nhận FEN chỉ có phần bàn cờ', () => {
    expect(normalized('  4k3/8/8/8/8/8/8/R3K3  ')).toBe('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  });
  it.each([
    ['', 'empty'],
    ['8/8/8', 'rows'],
    ['9/8/8/8/8/8/8/8 w', 'character'],
    ['ppppppppp/8/8/8/8/8/8/8 w', 'rowLength'],
    ['7/8/8/8/8/8/8/8 w', 'rowLength'],
    ['8/8/8/8/8/8/8/8 x', 'turn'],
    ['8/8/8/8/8/8/8/8 w abc', 'castling'],
  ])('báo lỗi khi đọc "%s"', (fen, error) => {
    expect(parseFen(fen)).toEqual({ error });
  });
  it('bỏ ô bắt tốt qua đường không có thật và số đếm vô lý', () => {
    expect(normalized('4k3/8/8/8/8/8/8/R3K3 w - e6 500 -3')).toBe('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    expect(normalized('4k3/8/8/4p3/8/8/8/R3K3 w - e6 0 1')).toContain(' w - - ');
    expect(normalized('4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 1')).toContain(' w - e6 ');
  });
});

describe('bảng 5.2: thế cờ phải chặn trước khi gửi cho Stockfish', () => {
  it.each([
    ['thiếu vua trắng', '4k3/8/8/8/8/8/8/R7 w - - 0 1', ['noWhiteKing']],
    ['thiếu cả hai vua', '8/8/8/8/8/8/8/R7 w - - 0 1', ['noWhiteKing', 'noBlackKing']],
    ['hai vua cùng màu', '4k3/8/8/8/8/8/8/K3K2R w - - 0 1', ['manyWhiteKings']],
    ['tốt ở hàng 8', 'P3k3/8/8/8/8/8/8/4K3 w - - 0 1', ['pawnOnEdge']],
    ['tốt ở hàng 1', '4k3/8/8/8/8/8/8/p3K3 w - - 0 1', ['pawnOnEdge']],
    ['bên không đến lượt đang bị chiếu', '4k3/8/8/8/8/8/8/4RK2 w - - 0 1', ['opponentInCheck']],
    ['bên không đến lượt đang bị chiếu, Đen đi', '4kr2/8/8/8/8/8/8/5K2 b - - 0 1', ['opponentInCheck']],
    ['hai vua đứng cạnh nhau', '8/8/8/3kK3/8/8/8/R7 w - - 0 1', ['kingsAdjacent']],
    ['hai vua chạm góc', '8/8/3k4/4K3/8/8/8/R7 b - - 0 1', ['kingsAdjacent']],
    ['hơn 8 tốt', '4k3/8/8/8/8/P7/PPPPPPPP/4K3 w - - 0 1', ['manyWhitePawns']],
    ['hơn 16 quân', 'nnnnknnn/nnnnnnnn/n7/8/8/8/8/4K3 b - - 0 1', ['manyBlackPieces', 'manyBlackPromoted']],
    ['đủ 8 tốt mà có 2 hậu', '4k3/8/8/8/8/8/PPPPPPPP/QQ2K3 w - - 0 1', ['manyWhitePromoted']],
    ['quá nhiều mã phong cấp', 'nnnnknnn/nnnn4/8/8/8/8/8/4K3 b - - 0 1', ['manyBlackPromoted']],
    ['đã chiếu hết', 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', ['checkmate']],
    ['hết nước đi', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', ['stalemate']],
    ['không đủ quân', '4k3/8/8/8/8/8/8/4K3 w - - 0 1', ['insufficient']],
  ])('%s', (_name, fen, expected) => {
    expect(problems(fen)).toEqual(expected);
  });
  it('tự bỏ quyền nhập thành khi vua hoặc xe không ở vị trí gốc', () => {
    expect(normalized('r3k3/8/8/8/8/8/8/3K3R w KQkq - 0 1')).toBe('r3k3/8/8/8/8/8/8/3K3R w q - 0 1');
    expect(isPlayable('r3k3/8/8/8/8/8/8/3K3R w KQkq - 0 1')).toBe(true);
  });
  it('quân phong cấp vừa đúng số tốt đã mất thì hợp lệ', () => {
    expect(problems('4k3/8/8/8/8/8/PPPPPPP1/QQ2K3 w - - 0 1')).toEqual([]);
    expect(problems('4k3/8/8/8/8/8/8/QQQQKQQQ w - - 0 1')).toEqual([]);
  });
  it('bên đến lượt đang bị chiếu thì vẫn hợp lệ', () => {
    expect(problems('4k3/8/8/8/8/8/8/4RK2 b - - 0 1')).toEqual([]);
  });
});
