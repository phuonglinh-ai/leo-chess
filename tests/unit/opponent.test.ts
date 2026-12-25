import { describe, expect, it } from 'vitest';
import type { Engine, SearchRequest } from '../../src/engine/engine';
import type { SearchInfo } from '../../src/engine/uci';
import { Match } from '../../src/game/match';
import { chooseMove, pickEasyMove } from '../../src/game/opponent';

const info = (move: string, cp: number, rank = 1): SearchInfo => ({ depth: 2, rank, score: { cp }, moves: [move] });

describe('máy đánh dễ', () => {
  const candidates = [info('best', 100), info('ok', 0), info('bad', -900)];
  const share = (tolerance: number, move: string) => {
    let hits = 0;
    for (let i = 0; i < 1000; i++) if (pickEasyMove(candidates, tolerance, () => i / 1000) === move) hits++;
    return hits / 1000;
  };
  it('mức càng dễ càng hay chọn nước kém', () => {
    expect(share(200, 'best')).toBeLessThan(share(70, 'best'));
    expect(share(200, 'bad')).toBeGreaterThan(share(70, 'bad'));
    expect(share(70, 'best')).toBeGreaterThan(0.7);
  });
  it('luôn trả về một nước, kể cả ở hai đầu số ngẫu nhiên', () => {
    expect(pickEasyMove(candidates, 200, () => 0)).toBe('best');
    expect(pickEasyMove(candidates, 200, () => 0.9999999)).toBe('bad');
    expect(pickEasyMove([], 200, () => 0)).toBeNull();
  });
});

it('mức dễ tính nông mọi nước; mức có Elo dùng giới hạn của Stockfish', async () => {
  const requests: SearchRequest[] = [];
  const engine = {
    async search(request: SearchRequest) {
      requests.push(request);
      request.onInfo?.(info('d2d4', 10));
      return { move: 'e2e4' };
    },
  } as unknown as Engine;
  const { signal } = new AbortController();
  expect(await chooseMove(engine, new Match('b', 'cub'), signal)).toBe('d2d4');
  expect(requests[0]).toMatchObject({ depth: 2, options: { MultiPV: 256 } });
  expect(await chooseMove(engine, new Match('b', 'young'), signal)).toBe('e2e4');
  expect(requests[1]!.options).toEqual({ UCI_LimitStrength: true, UCI_Elo: 1320 });
  await chooseMove(engine, new Match('b', 'king'), signal);
  expect(requests[2]!.options).toEqual({ UCI_LimitStrength: false });
});
