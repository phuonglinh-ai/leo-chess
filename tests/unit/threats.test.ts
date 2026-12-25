import { describe, expect, it } from 'vitest';
import { Match } from '../../src/game/match';
import { findThreats } from '../../src/game/threats';
import { vi } from '../../src/i18n/vi';
import { cubSays } from '../../src/screens/kid-messages';

const squares = (fen: string, side: 'w' | 'b' = 'w') => findThreats(fen, side).map((t) => t.square);

describe('cảnh báo quân bị tấn công', () => {
  it('quân không ai bảo vệ', () => {
    expect(squares('4k3/8/8/3r4/8/8/3N4/7K w - - 0 1')).toEqual(['d2']);
    expect(squares('4k3/8/8/3R4/8/8/3n4/7K b - - 0 1', 'b')).toEqual(['d2']);
  });
  it('quân được bảo vệ đủ thì không cảnh báo', () => {
    expect(squares('4k3/8/8/3r4/8/8/3N4/4K3 w - - 0 1')).toEqual([]);
  });
  it('quân lớn bị quân nhỏ nhắm tới thì cảnh báo dù có bảo vệ', () => {
    expect(squares('4k3/8/8/4p3/3Q4/2P5/8/4K3 w - - 0 1')).toEqual(['d4']);
  });
  it('hai quân nhắm, một quân giữ thì vẫn là thiếu', () => {
    expect(squares('3rk3/8/8/3r4/8/8/3N4/4K3 w - - 0 1')).toEqual(['d2']);
  });
  it('quân nhắm tới đang bị ghim thì không tính', () => {
    expect(squares('4k3/8/8/8/4n3/2N5/8/K3R3 w - - 0 1')).toEqual([]);
    expect(squares('4k3/8/8/8/4n3/2N5/8/K6R w - - 0 1')).toEqual(['c3']);
  });
  it('xếp quân đáng giá nhất lên đầu; đang bị chiếu thì chỉ lo cứu vua', () => {
    expect(squares('4k3/8/8/2p1p3/1N1Q4/8/8/7K w - - 0 1')).toEqual(['d4', 'b4']);
    expect(squares('4k3/8/8/8/8/8/3N4/3r3K w - - 0 1')).toEqual([]);
  });
});

describe('lời của sư tử con', () => {
  const after = (moves: string, player: 'w' | 'b' = 'w') => {
    const match = new Match(player, 'cub');
    moves.split(' ').filter(Boolean).forEach((m) => expect(match.play(m)).toBe(true));
    return cubSays(match, match.lastOwnMove, findThreats(match.fen, match.turn));
  };
  it('đúng tình huống', () => {
    expect(after('').text).toBe(vi.kid.hello);
    expect(after('e2e4 d7d5').text).toContain('quân tốt ở e4');
    expect(after('e2e4 d7d5 e4d5').text).toContain('ăn được quân tốt');
    expect(after('f2f3 e7e5 g2g4 d8h4').text).toBe(vi.kid.lose);
    expect(after('f2f3 e7e5 g2g4 d8h4', 'b').text).toBe(vi.kid.win);
  });
  it('không dùng từ gây nản', () => {
    const texts = Object.values(vi.kid).flatMap((v) =>
      typeof v === 'string' ? [v] : typeof v === 'function' ? [v('mã', 'e4')] : Object.values(v));
    for (const text of texts) expect(text).not.toMatch(/thua|sai|kém|dở|tệ|hỏng|ngốc/i);
  });
});
