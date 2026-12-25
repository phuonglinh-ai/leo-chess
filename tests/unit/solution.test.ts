import { expect, it } from 'vitest';
import { toWhite } from '../../src/game/score';
import { Solution, toSteps } from '../../src/game/solution';

const PUZZLE = 'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1';

it('đổi điểm về góc nhìn của Trắng', () => {
  expect(toWhite({ cp: 50 }, 'w')).toEqual({ cp: 50 });
  expect(toWhite({ cp: 50 }, 'b')).toEqual({ cp: -50 });
  expect(toWhite({ mate: 2 }, 'b')).toEqual({ mate: -2 });
});
it('đổi chuỗi nước đi thành từng bước, dừng ở nước sai', () => {
  const steps = toSteps(PUZZLE, ['a1a6', 'b7a6', 'b6b7']);
  expect(steps.map((step) => step.san)).toEqual(['Ra6', 'bxa6', 'b7#']);
  expect(toSteps(PUZZLE, ['a1a6', 'a1a2', 'b6b7'])).toHaveLength(1);
});
it('giữ kết quả mới nhất của từng phương án, xếp theo thứ hạng', () => {
  const solution = new Solution(PUZZLE);
  solution.add({ depth: 1, rank: 2, score: { cp: 10 }, moves: ['a1a2'] });
  solution.add({ depth: 1, rank: 1, score: { cp: 90 }, moves: ['a1a3'] });
  expect(solution.mateIn).toBeNull();
  solution.add({ depth: 4, rank: 1, score: { mate: 2 }, moves: ['a1a6'] });
  expect(solution.mateIn).toBe(2);
  expect(solution.lines.map((line) => line.steps[0]!.san)).toEqual(['Ra6', 'Ra2']);
});
it('bên đi trước sắp bị chiếu hết thì không tính là tìm thấy lời giải', () => {
  const solution = new Solution(PUZZLE);
  solution.add({ depth: 4, rank: 1, score: { mate: -2 }, moves: ['a1a6'] });
  expect(solution.mateIn).toBeNull();
});
