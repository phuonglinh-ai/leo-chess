import { expect, it } from 'vitest';
import type { Engine, SearchRequest } from '../../src/engine/engine';
import type { EngineScore } from '../../src/engine/uci';
import { analyseGame, contradicts } from '../../src/game/analysis';
import { importPgn } from '../../src/game/record';
import type { PositionEval } from '../../src/game/review';

const cp = (value: number, ...line: string[]): PositionEval => ({ score: { cp: value }, line });

it('nhận ra hai đánh giá mâu thuẫn', () => {
  expect(contradicts(cp(20, 'e2e4'), 'e2e4', cp(25), 'w')).toBe(false);
  expect(contradicts(cp(20, 'e2e4'), 'e2e4', cp(-300), 'w')).toBe(true); // Nước tốt nhất mà hóa dở
  expect(contradicts(cp(20, 'd2d4'), 'e2e4', cp(-300), 'w')).toBe(false); // Đơn giản là đi sai
  expect(contradicts(cp(20, 'd2d4'), 'e2e4', cp(400), 'w')).toBe(true); // Hay hơn cả nước tốt nhất
  expect(contradicts(cp(250, 'f6d7'), 'f6d7', { score: { mate: 2 }, line: [] }, 'b')).toBe(true);
});

it('tính lại sâu hơn thế bị đánh giá sai, giữ nguyên các thế khác', async () => {
  const record = importPgn('1. e4 e5 2. Nf3 *');
  if ('error' in record) throw new Error(record.error);
  // Điểm theo bên đến lượt: thế sau 1.e4 lúc đầu bị tính sai là Đen hơn nhiều.
  const answers: Record<string, [string, EngineScore]> = {
    '0/16': ['e2e4', { cp: 20 }], '1/16': ['e7e5', { cp: 20 }], '2/16': ['g1f3', { cp: 300 }],
    '1/22': ['e7e5', { cp: -290 }], '0/22': ['e2e4', { cp: 290 }], '3/16': ['b8c6', { cp: -300 }],
  };
  const calls: string[] = [];
  const engine = {
    async search({ moves, depth, onInfo }: SearchRequest) {
      const key = `${moves.length}/${depth}`;
      calls.push(key);
      const [move, score] = answers[key]!;
      onInfo!({ depth: depth!, rank: 1, score, moves: [move] });
      return { move };
    },
  } as unknown as Engine;
  const evals: PositionEval[] = [];
  await analyseGame(record.record, evals, engine, new AbortController().signal, () => {});
  expect(calls).toEqual(['0/16', '1/16', '2/16', '1/22', '3/16']);
  expect(evals.map((e) => e.score)).toEqual([{ cp: 20 }, { cp: 290 }, { cp: 300 }, { cp: 300 }]);
});
