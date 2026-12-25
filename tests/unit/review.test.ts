import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { classify, finishedEval, reviewMove, type PositionEval } from '../../src/game/review';
import { mateFor, winChance } from '../../src/game/score';

const START = new Chess().fen();
/** Nước cuối của ván, với đánh giá trước và sau nước đó. */
function review(moves: string, before: PositionEval, after: PositionEval, fen = START) {
  const chess = new Chess(fen);
  moves.split(' ').forEach((move) => chess.move(move));
  return reviewMove(chess.history({ verbose: true }).at(-1)!, before, after);
}
const cp = (value: number, ...line: string[]): PositionEval => ({ score: { cp: value }, line });
const mate = (value: number, ...line: string[]): PositionEval => ({ score: { mate: value }, line });

describe('cơ hội thắng', () => {
  it('cân bằng là 50, đối xứng giữa hai bên', () => {
    expect(winChance({ cp: 0 }, 'w')).toBe(50);
    expect(winChance({ cp: 100 }, 'w')).toBeCloseTo(59.1, 1);
    expect(winChance({ cp: 100 }, 'b')).toBeCloseTo(40.9, 1);
    expect(winChance({ mate: -3 }, 'b')).toBe(100);
    expect(winChance({ over: null }, 'w')).toBe(50);
  });
  it('biết bên nào chiếu hết', () => {
    expect(mateFor({ mate: -3 }, 'b')).toBe(3);
    expect(mateFor({ mate: -3 }, 'w')).toBeNull();
    expect(mateFor({ over: 'b' }, 'b')).toBe(0);
  });
});

describe('phân loại', () => {
  it('đúng ngưỡng cho cả Trắng và Đen', () => {
    for (const [side, sign] of [['w', 1], ['b', -1]] as const) {
      const drop = (loss: number) => classify({ cp: 0 }, { cp: -loss * sign }, side);
      expect(drop(40)).toBeNull();
      expect(drop(70)).toBe('inaccuracy');
      expect(drop(130)).toBe('mistake');
      expect(drop(300)).toBe('blunder');
    }
  });
  it('mất cùng số điểm nhưng đã thắng rõ thì không phải lỗi', () => {
    expect(classify({ cp: 1200 }, { cp: 1000 }, 'w')).toBeNull();
    expect(classify({ mate: 2 }, { mate: 5 }, 'w')).toBeNull();
    expect(classify({ mate: -2 }, { mate: -1 }, 'w')).toBeNull();
  });
  it('để bị chiếu hết hoặc bỏ lỡ chiếu hết là lỗi nặng, trừ khi thế đã ngã ngũ', () => {
    expect(classify({ cp: -650 }, { mate: -1 }, 'w')).toBe('blunder');
    expect(classify({ cp: 900 }, { mate: 1 }, 'b')).toBe('mistake');
    expect(classify({ cp: -1500 }, { mate: -8 }, 'w')).toBeNull();
    expect(classify({ mate: 1 }, { cp: 650 }, 'w')).toBe('blunder');
    expect(classify({ mate: 1 }, { cp: -900 }, 'w')).toBe('blunder');
    expect(classify({ cp: 900 }, { mate: -1 }, 'w')).toBe('blunder');
    expect(classify({ mate: 12 }, { cp: 1500 }, 'w')).toBeNull();
  });
  it('đi đúng nước tốt nhất thì không bao giờ bị đánh dấu', () => {
    expect(review('e4', cp(50, 'e2e4'), cp(-400)).verdict).toBeNull();
    expect(review('e4', cp(50, 'd2d4'), cp(-400)).verdict).toBe('blunder');
  });
});

describe('lời giải thích', () => {
  it('để bị chiếu hết (Đen) và bỏ lỡ chiếu hết (Trắng)', () => {
    expect(review('e4 e5 Qh5 Nc6 Bc4 Nf6', cp(0, 'g7g6'), mate(1, 'h5f7'))).toEqual({
      verdict: 'blunder', reason: { kind: 'allowedMate', moves: 1 },
    });
    expect(review('e4 e5 Qh5 Nc6 Bc4 Nf6 Nf3', mate(1, 'h5f7'), cp(-700, 'f6h5'))).toEqual({
      verdict: 'blunder', reason: { kind: 'missedMate', moves: 1 },
    });
  });
  it('để mất hậu, kể cả khi ăn lại được mã', () => {
    expect(review('e4 d5 exd5 Qxd5 Nc3 Nf6', cp(30, 'd5a5'), cp(700, 'c3d5', 'f6d5')).reason).toEqual({
      kind: 'losesPiece', piece: 'q', square: 'd5',
    });
  });
  it('đổi quân ngang giá hoặc không ăn quân thì không đoán lý do', () => {
    // Trắng ăn mã, Đen ăn lại tượng.
    expect(review('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6', cp(100, 'b5a4'), cp(-100, 'd7c6'))).toEqual({
      verdict: 'blunder', reason: null,
    });
    expect(review('f3', cp(30, 'e2e4'), cp(-120, 'e7e5')).reason).toBeNull();
  });
});

it('thế đã xong được cho điểm mà không cần máy', () => {
  expect(finishedEval(new Chess('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1'))!.score).toEqual({ over: 'w' });
  expect(finishedEval(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))!.score).toEqual({ over: null });
  expect(finishedEval(new Chess())).toBeNull();
});
