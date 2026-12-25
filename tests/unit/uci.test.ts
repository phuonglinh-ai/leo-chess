import { describe, expect, it } from 'vitest';
import { parseBestMove, parseInfo } from '../../src/engine/uci';

describe('parseBestMove', () => {
  it('đọc nước đi thường, có hoặc không có ponder', () => {
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toEqual({ move: 'e2e4' });
    expect(parseBestMove('bestmove a1a6\n')).toEqual({ move: 'a1a6' });
  });
  it('đọc nước phong cấp', () => {
    expect(parseBestMove('bestmove a7a8q')).toEqual({ move: 'a7a8q' });
  });
  it('trả về null khi thế cờ không còn nước đi', () => {
    expect(parseBestMove('bestmove (none)')).toEqual({ move: null });
  });
  it('bỏ qua các dòng khác và dòng hỏng', () => {
    expect(parseBestMove('info depth 12 score cp 30 pv e2e4')).toBeNull();
    expect(parseBestMove('bestmove z9z9')).toBeNull();
    expect(parseBestMove('')).toBeNull();
  });
});

describe('parseInfo', () => {
  it('đọc điểm, thứ hạng và chuỗi nước đi', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 2 score cp -35 nodes 9 nps 9 time 5 pv e7e5 g1f3')).toEqual({
      depth: 12, rank: 2, score: { cp: -35 }, moves: ['e7e5', 'g1f3'],
    });
    expect(parseInfo('info depth 5 score mate -3 nodes 9 pv a7a8q')).toEqual({
      depth: 5, rank: 1, score: { mate: -3 }, moves: ['a7a8q'],
    });
  });
  it('bỏ qua dòng chưa chốt điểm và dòng không có nước đi', () => {
    expect(parseInfo('info depth 9 score cp 20 lowerbound nodes 9 pv e2e4')).toBeNull();
    expect(parseInfo('info depth 9 currmove e2e4 currmovenumber 1')).toBeNull();
    expect(parseInfo('info string NNUE evaluation using nn.nnue')).toBeNull();
    expect(parseInfo('info depth 0 score mate 0')).toBeNull();
  });
});
