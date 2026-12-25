// Thế cờ tự xếp: đọc và viết FEN, kiểm tra hợp lệ trước khi gửi cho máy. Không đụng tới DOM.
// Thế cờ sai có thể làm Stockfish dừng hẳn và chess.js không bắt được hết, nên phải tự kiểm tra.
import { Chess, SQUARES, type Color, type Piece, type Square } from 'chess.js';

export type Pieces = Partial<Record<Square, Piece>>;
export type CastlingRight = 'K' | 'Q' | 'k' | 'q';
export const CASTLING_RIGHTS: readonly CastlingRight[] = ['K', 'Q', 'k', 'q'];

export interface Position {
  pieces: Pieces;
  turn: Color;
  castling: CastlingRight[];
  enPassant: string;
  halfMoves: number;
  moveNumber: number;
}

export type FenError = 'empty' | 'rows' | 'rowLength' | 'character' | 'turn' | 'castling';
export type PositionProblem =
  | 'noWhiteKing' | 'noBlackKing' | 'manyWhiteKings' | 'manyBlackKings'
  | 'pawnOnEdge' | 'kingsAdjacent' | 'opponentInCheck'
  | 'manyWhitePawns' | 'manyBlackPawns' | 'manyWhitePieces' | 'manyBlackPieces'
  | 'manyWhitePromoted' | 'manyBlackPromoted'
  | 'checkmate' | 'stalemate' | 'insufficient' | 'other';

const HOME: Record<CastlingRight, { color: Color; king: Square; rook: Square }> = {
  K: { color: 'w', king: 'e1', rook: 'h1' },
  Q: { color: 'w', king: 'e1', rook: 'a1' },
  k: { color: 'b', king: 'e8', rook: 'h8' },
  q: { color: 'b', king: 'e8', rook: 'a8' },
};

export const emptyPosition = (): Position => ({
  pieces: {}, turn: 'w', castling: [], enPassant: '-', halfMoves: 0, moveNumber: 1,
});

export function parseFen(text: string): { position: Position } | { error: FenError } {
  const [board, turn = 'w', castling = '-', enPassant = '-', half, full] = text.trim().split(/\s+/);
  if (!board) return { error: 'empty' };
  const rows = board.split('/');
  if (rows.length !== 8) return { error: 'rows' };

  const pieces: Pieces = {};
  for (const [r, row] of rows.entries()) {
    let column = 0;
    for (const char of row) {
      if (/[1-8]/.test(char)) {
        column += Number(char);
      } else if (/[kqrbnp]/i.test(char)) {
        if (column < 8) {
          pieces[`${'abcdefgh'[column]}${8 - r}` as Square] = {
            color: char === char.toUpperCase() ? 'w' : 'b',
            type: char.toLowerCase() as Piece['type'],
          };
        }
        column++;
      } else {
        return { error: 'character' };
      }
    }
    if (column !== 8) return { error: 'rowLength' };
  }
  if (turn !== 'w' && turn !== 'b') return { error: 'turn' };
  if (!/^(-|[KQkq]{1,4})$/.test(castling)) return { error: 'castling' };

  const count = (value: string | undefined, min: number, max: number) =>
    /^\d{1,4}$/.test(value ?? '') && Number(value) >= min && Number(value) <= max ? Number(value) : min;
  return {
    position: {
      pieces,
      turn,
      castling: CASTLING_RIGHTS.filter((right) => castling.includes(right)),
      enPassant,
      halfMoves: count(half, 0, 99),
      moveNumber: count(full, 1, 9999),
    },
  };
}

const has = (pieces: Pieces, square: string, color: Color, type: Piece['type']) => {
  const piece = pieces[square as Square];
  return piece?.color === color && piece.type === type;
};

/** Chỉ nhập thành được khi vua và xe còn ở vị trí gốc. */
export function canHaveCastling(pieces: Pieces, right: CastlingRight): boolean {
  const { color, king, rook } = HOME[right];
  return has(pieces, king, color, 'k') && has(pieces, rook, color, 'r');
}

/** Ô bắt tốt qua đường chỉ giữ lại khi đúng là vừa có tốt đi hai ô và có tốt bắt được. */
function validEnPassant({ pieces, turn, enPassant }: Position): boolean {
  if (!/^[a-h][36]$/.test(enPassant)) return false;
  const file = enPassant.charCodeAt(0);
  const [target, from, pawn] = turn === 'w' ? ['6', '7', '5'] : ['3', '2', '4'];
  const at = (f: number, rank: string) => String.fromCharCode(f) + rank;
  return (
    enPassant[1] === target &&
    !pieces[enPassant as Square] &&
    !pieces[at(file, from!) as Square] &&
    has(pieces, at(file, pawn!), turn === 'w' ? 'b' : 'w', 'p') &&
    [file - 1, file + 1].some((f) => has(pieces, at(f, pawn!), turn, 'p'))
  );
}

/** Viết FEN, tự bỏ quyền nhập thành và ô bắt tốt qua đường không thể có. */
export function toFen(position: Position): string {
  const rows = Array.from({ length: 8 }, (_, r) =>
    Array.from('abcdefgh', (file) => {
      const piece = position.pieces[`${file}${8 - r}` as Square];
      if (!piece) return '1';
      return piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
    }).join('').replace(/1+/g, (gap) => String(gap.length)),
  );
  const castling = CASTLING_RIGHTS.filter(
    (right) => position.castling.includes(right) && canHaveCastling(position.pieces, right),
  ).join('');
  return [
    rows.join('/'),
    position.turn,
    castling || '-',
    validEnPassant(position) ? position.enPassant : '-',
    position.halfMoves,
    position.moveNumber,
  ].join(' ');
}

/** Các lý do không chơi hay giải được thế cờ này; mảng rỗng nghĩa là hợp lệ. */
export function findProblems(position: Position): PositionProblem[] {
  const problems: PositionProblem[] = [];
  const placed = SQUARES.flatMap((square) => {
    const piece = position.pieces[square];
    return piece ? [{ ...piece, square }] : [];
  });
  const count = (color: Color, type?: Piece['type']) =>
    placed.filter((p) => p.color === color && (!type || p.type === type)).length;

  if (count('w', 'k') === 0) problems.push('noWhiteKing');
  if (count('b', 'k') === 0) problems.push('noBlackKing');
  if (count('w', 'k') > 1) problems.push('manyWhiteKings');
  if (count('b', 'k') > 1) problems.push('manyBlackKings');
  if (placed.some((p) => p.type === 'p' && /[18]/.test(p.square[1]!))) problems.push('pawnOnEdge');
  if (count('w', 'p') > 8) problems.push('manyWhitePawns');
  if (count('b', 'p') > 8) problems.push('manyBlackPawns');
  if (count('w') > 16) problems.push('manyWhitePieces');
  if (count('b') > 16) problems.push('manyBlackPieces');
  // Mỗi quân dư so với bộ quân ban đầu phải do một tốt phong cấp thành; Stockfish dừng nếu sai.
  const promoted = (color: Color) =>
    ([['q', 1], ['r', 2], ['b', 2], ['n', 2]] as const).reduce(
      (sum, [type, initial]) => sum + Math.max(0, count(color, type) - initial),
      0,
    );
  if (count('w', 'p') <= 8 && count('w', 'p') + promoted('w') > 8) problems.push('manyWhitePromoted');
  if (count('b', 'p') <= 8 && count('b', 'p') + promoted('b') > 8) problems.push('manyBlackPromoted');
  if (problems.length) return problems;

  const king = (color: Color) => placed.find((p) => p.type === 'k' && p.color === color)!.square;
  const [w, b] = [king('w'), king('b')];
  const distance = Math.max(
    Math.abs(w.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(w[1]) - Number(b[1])),
  );
  if (distance === 1) return ['kingsAdjacent'];

  try {
    const chess = new Chess(toFen(position));
    if (chess.isAttacked(position.turn === 'w' ? b : w, position.turn)) return ['opponentInCheck'];
    if (chess.isCheckmate()) return ['checkmate'];
    if (chess.isStalemate()) return ['stalemate'];
    if (chess.isInsufficientMaterial()) return ['insufficient'];
  } catch {
    return ['other'];
  }
  return [];
}

export function isPlayable(fen: string): boolean {
  const parsed = parseFen(fen);
  return 'position' in parsed && findProblems(parsed.position).length === 0;
}
