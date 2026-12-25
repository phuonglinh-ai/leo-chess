import { describe, expect, it } from 'vitest';
import { Match } from '../../src/game/match';

function play(match: Match, moves: string): Match {
  for (const move of moves.split(' ')) expect(match.play(move), move).toBe(true);
  return match;
}
const from = (fen: string, player: 'w' | 'b' = 'w') => new Match(player, 'young', fen);

describe('kết thúc ván', () => {
  it('chiếu hết', () => {
    const match = play(new Match('w', 'young'), 'f2f3 e7e5 g2g4 d8h4');
    expect(match.result).toEqual({ kind: 'checkmate', winner: 'b' });
    expect(match.play('a2a3')).toBe(false);
  });
  it('hết nước đi', () => {
    expect(play(from('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1'), 'f1f7').result).toEqual({ kind: 'stalemate' });
  });
  it('lặp thế 3 lần', () => {
    const match = play(new Match('w', 'young'), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
    expect(match.result).toBeNull();
    expect(play(match, 'f6g8').result).toEqual({ kind: 'threefold' });
  });
  it('luật 50 nước', () => {
    const match = from('7k/8/8/8/8/8/R7/K7 w - - 99 80');
    expect(match.result).toBeNull();
    expect(play(match, 'a2b2').result).toEqual({ kind: 'fifty' });
  });
  it('không đủ quân', () => {
    expect(play(from('7k/8/8/8/8/8/1p6/K7 w - - 0 1'), 'a1b2').result).toEqual({ kind: 'insufficient' });
  });
  it('xin thua', () => {
    const match = new Match('b', 'young');
    match.resign();
    expect(match.result).toEqual({ kind: 'resign', winner: 'w' });
    expect(match.canUndo).toBe(false);
  });
});

describe('nước đi đặc biệt', () => {
  it('nhập thành và bắt tốt qua đường', () => {
    expect(play(from('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1g1').notation).toEqual(['O-O']);
    const match = play(new Match('w', 'young'), 'e2e4 a7a6 e4e5 d7d5 e5d6');
    expect(match.notation.at(-1)).toBe('exd6');
  });
  it('phong cấp phải chọn quân', () => {
    const match = from('7k/P7/8/8/8/8/8/K7 w - - 0 1');
    expect(match.isPromotion('a7', 'a8')).toBe(true);
    expect(match.isPromotion('a1', 'a2')).toBe(false);
    expect(play(match, 'a7a8n').moves).toEqual(['a7a8n']);
  });
});

describe('đi lại', () => {
  it('lùi cả nước của máy', () => {
    const match = play(new Match('w', 'young'), 'e2e4 e7e5 g1f3 b8c6');
    match.undo();
    expect(match.moves).toEqual(['e2e4', 'e7e5']);
  });
  it('chỉ lùi nước của mình khi máy chưa đáp', () => {
    const match = play(new Match('w', 'young'), 'e2e4 e7e5 g1f3');
    match.undo();
    expect(match.moves).toEqual(['e2e4', 'e7e5']);
  });
  it('không lùi nước mở đầu của máy', () => {
    const match = play(new Match('b', 'young'), 'e2e4');
    expect(match.canUndo).toBe(false);
    match.undo();
    expect(match.moves).toEqual(['e2e4']);
  });
});

describe('tự chơi cả hai bên', () => {
  it('đi được cả hai màu, đi lại từng nước một, không có xin thua', () => {
    const match = play(new Match('both', 'young'), 'e2e4 e7e5 g1f3');
    match.undo();
    expect(match.moves).toEqual(['e2e4', 'e7e5']);
    match.resign();
    expect(match.result).toBeNull();
    expect(Match.restore(match.toJSON())!.player).toBe('both');
  });
});

describe('lưu và mở lại', () => {
  it('giữ nguyên ván, kể cả lịch sử để tính lặp thế', () => {
    const match = play(new Match('b', 'leader'), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
    const restored = Match.restore(JSON.parse(JSON.stringify(match)))!;
    expect(restored.toJSON()).toEqual(match.toJSON());
    expect(play(restored, 'f6g8').result).toEqual({ kind: 'threefold' });
  });
  it('từ chối dữ liệu hỏng', () => {
    const good = new Match('w', 'young').toJSON();
    expect(Match.restore(good)).not.toBeNull();
    for (const bad of [
      null, 'x', {}, { ...good, moves: ['e2e5'] }, { ...good, startFen: 'abc' },
      { ...good, level: 'toString' }, { ...good, player: 'x' }, { ...good, moves: 'e2e4' },
    ]) {
      expect(Match.restore(bad)).toBeNull();
    }
  });
});

