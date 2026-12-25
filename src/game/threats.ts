// Tìm quân đang bị tấn công mà không được bảo vệ đủ. Không đụng tới DOM.
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export interface Threat {
  square: Square;
  piece: PieceSymbol;
  /** Số điểm quân sẽ mất nếu đối phương ăn. */
  loss: number;
}

/**
 * Bên đến lượt được lợi bao nhiêu khi ăn quân ở ô này, tính cả các lần ăn lại.
 * Luôn dùng quân rẻ nhất để ăn, và được quyền không ăn nếu bị lỗ.
 */
function exchange(chess: Chess, square: Square): number {
  const captures = chess
    .moves({ verbose: true })
    .filter((move) => move.to === square && move.captured && !move.isEnPassant());
  const cheapest = captures.sort(
    (a, b) => VALUE[a.piece] - VALUE[b.piece] || VALUE[b.promotion ?? 'p'] - VALUE[a.promotion ?? 'p'],
  )[0];
  if (!cheapest) return 0;
  const promoted = cheapest.promotion ? VALUE[cheapest.promotion] - VALUE.p : 0;
  chess.move(cheapest);
  const reply = exchange(chess, square);
  chess.undo();
  return Math.max(0, VALUE[cheapest.captured!] + promoted - reply);
}

/** Các quân của một bên sẽ bị mất nếu đối phương được đi ngay, quân đáng giá nhất đứng đầu. */
export function findThreats(fen: string, side: Color): Threat[] {
  const fields = fen.split(' ');
  fields[1] = side === 'w' ? 'b' : 'w';
  fields[3] = '-';
  // Đang bị chiếu thì đổi lượt tạo ra thế cờ sai luật; lúc đó chỉ cần lo cứu vua.
  if (new Chess(fen).isCheck()) return [];
  const chess = new Chess(fields.join(' '));
  const threats: Threat[] = [];
  for (const piece of chess.board().flat()) {
    if (!piece || piece.color !== side || piece.type === 'k') continue;
    if (!chess.isAttacked(piece.square, fields[1] as Color)) continue;
    const loss = exchange(chess, piece.square);
    if (loss > 0) threats.push({ square: piece.square, piece: piece.type, loss });
  }
  return threats.sort((a, b) => b.loss - a.loss);
}
