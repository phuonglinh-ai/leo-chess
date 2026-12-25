import { DEFAULT_POSITION } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { exportPgn, importPgn, restoreRecord, type GameRecord } from '../../src/game/record';

function record(pgn: string): GameRecord {
  const result = importPgn(pgn);
  if ('error' in result) throw new Error(result.error);
  return result.record;
}
const PUZZLE = 'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1';

describe('nhập PGN', () => {
  it('đọc tên, kết quả và nước đi; bỏ qua chú thích và nhánh phụ', () => {
    const game = record('[White "Bố"]\n[Black "Bé"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:03:00] hay} e5 $1 2. Nf3! (2. f4) 2... Nc6?? 1-0');
    expect(game).toEqual({
      startFen: DEFAULT_POSITION, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], names: { w: 'Bố', b: 'Bé' }, result: '1-0',
    });
  });
  it('đọc PGN bắt đầu từ thế cờ riêng', () => {
    expect(record(`[SetUp "1"]\n[FEN "${PUZZLE}"]\n\n1. Ra6 bxa6 2. b7# 1-0`)).toMatchObject({
      startFen: PUZZLE, moves: ['a1a6', 'b7a6', 'b6b7'],
    });
  });
  it('file nhiều ván thì lấy ván đầu', () => {
    const result = importPgn('[White "A"]\r\n\r\n1. e4 e5 1-0\r\n\r\n[White "B"]\r\n\r\n1. d4 d5 0-1');
    expect(result).toMatchObject({ more: true, record: { names: { w: 'A' }, moves: ['e2e4', 'e7e5'] } });
  });
  it.each([
    ['  ', { error: 'empty' }],
    ['xin chào', { error: 'syntax' }],
    ['[White "A"]\n\n*', { error: 'noMoves' }],
    ['1. e4 e5 2. Ke3 *', { error: 'illegalMove', move: 'Ke3' }],
    // chess.js cho qua thế này, nhưng Stockfish sẽ dừng hẳn.
    ['[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/8/4RK2 w - - 0 1"]\n\n1. Kg1 *', { error: 'badStart' }],
  ])('báo lỗi rõ ràng với %j', (pgn, error) => {
    expect(importPgn(pgn)).toEqual(error);
  });
});

it('xuất rồi nhập lại ra đúng ván cũ', () => {
  for (const startFen of [DEFAULT_POSITION, PUZZLE]) {
    const game: GameRecord = {
      startFen, moves: startFen === PUZZLE ? ['a1a6', 'b7a6'] : ['e2e4', 'e7e5'], names: { w: 'Bạn', b: 'Thợ săn' }, result: '0-1',
    };
    expect(record(exportPgn(game))).toEqual(game);
  }
  const quoted = exportPgn({ startFen: DEFAULT_POSITION, moves: ['e2e4'], names: { w: 'A "x" \\', b: '' }, result: '*' });
  expect(record(quoted).names).toEqual({ w: 'A  x', b: '' });
});

it('từ chối ván lưu bị hỏng', () => {
  const good = record('1. e4 e5');
  expect(restoreRecord(good)).toEqual(good);
  for (const bad of [null, {}, { ...good, moves: [] }, { ...good, moves: ['e2e5'] }, { ...good, names: null }, { ...good, startFen: '4k3/8/8/8/8/8/8/4RK2 w - - 0 1' }]) {
    expect(restoreRecord(bad)).toBeNull();
  }
});
