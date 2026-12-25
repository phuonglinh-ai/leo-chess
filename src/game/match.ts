// Trạng thái một ván đấu với máy. Không đụng tới DOM.
import { Chess, DEFAULT_POSITION, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { LEVEL_IDS, type LevelId } from './levels';

/** 'both': một người đi cả hai bên, không có máy. */
export type Player = Color | 'both';

export interface MatchData {
  startFen: string;
  /** Các nước đã đi, dạng UCI: e2e4, a7a8q. */
  moves: string[];
  player: Player;
  level: LevelId;
  resigned: boolean;
}

export type MatchResult =
  | { kind: 'checkmate' | 'resign'; winner: Color }
  | { kind: 'stalemate' | 'threefold' | 'fifty' | 'insufficient' };

export const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w');

export class Match {
  private readonly chess: Chess;
  private resigned = false;

  constructor(
    readonly player: Player,
    readonly level: LevelId,
    readonly startFen: string = DEFAULT_POSITION,
  ) {
    this.chess = new Chess(startFen);
  }

  /** Dựng lại ván đã lưu; trả về null nếu dữ liệu hỏng hoặc có nước đi sai luật. */
  static restore(data: unknown): Match | null {
    const d = data as Partial<MatchData> | null;
    if (
      !d || typeof d.startFen !== 'string' || !Array.isArray(d.moves) ||
      !['w', 'b', 'both'].includes(d.player as string) || !LEVEL_IDS.includes(d.level as LevelId)
    ) {
      return null;
    }
    try {
      const match = new Match(d.player as Player, d.level as LevelId, d.startFen);
      if (!d.moves.every((move) => match.play(String(move)))) return null;
      if (d.resigned === true) match.resign();
      return match;
    } catch {
      return null; // FEN hỏng
    }
  }

  toJSON(): MatchData {
    return {
      startFen: this.startFen,
      moves: this.moves,
      player: this.player,
      level: this.level,
      resigned: this.resigned,
    };
  }

  get fen(): string {
    return this.chess.fen();
  }
  get turn(): Color {
    return this.chess.turn();
  }
  get inCheck(): boolean {
    return this.chess.isCheck();
  }
  get moves(): string[] {
    return this.chess.history({ verbose: true }).map((move) => move.lan);
  }
  /** Ký hiệu nước đi để hiển thị: Nf3, O-O, exd5. */
  get notation(): string[] {
    return this.chess.history();
  }
  get firstTurn(): Color {
    return this.startFen.split(' ')[1] === 'b' ? 'b' : 'w';
  }
  get firstMoveNumber(): number {
    return Number(this.startFen.split(' ')[5]) || 1;
  }
  get lastMove(): [Square, Square] | undefined {
    const last = this.chess.history({ verbose: true }).at(-1);
    return last && [last.from, last.to];
  }

  /** Nước gần nhất do người chơi đi. */
  get lastOwnMove(): Move | null {
    return this.chess.history({ verbose: true }).filter((move) => this.isPlayer(move.color)).at(-1) ?? null;
  }
  pieceAt(square: Square): PieceSymbol | null {
    return this.chess.get(square)?.type ?? null;
  }

  /** Đi một nước dạng UCI. Trả về false nếu sai luật hoặc ván đã kết thúc. */
  play(move: string): boolean {
    if (this.result) return false;
    try {
      this.chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
      return true;
    } catch {
      return false;
    }
  }

  isPromotion(from: Square, to: Square): boolean {
    return this.chess
      .moves({ square: from, verbose: true })
      .some((move) => move.to === to && move.isPromotion());
  }

  get canUndo(): boolean {
    if (this.resigned) return false;
    return this.chess.history({ verbose: true }).some((move) => this.isPlayer(move.color));
  }

  /** Bên này có do người điều khiển không. */
  isPlayer(color: Color): boolean {
    return this.player === 'both' || this.player === color;
  }

  /** Lùi về trước nước gần nhất của người chơi, gồm cả nước máy đã đáp lại. */
  undo(): void {
    if (!this.canUndo) return;
    while (!this.isPlayer(this.chess.undo()!.color));
  }

  resign(): void {
    if (!this.result && this.player !== 'both') this.resigned = true;
  }

  get result(): MatchResult | null {
    if (this.resigned && this.player !== 'both') return { kind: 'resign', winner: opposite(this.player) };
    if (this.chess.isCheckmate()) return { kind: 'checkmate', winner: opposite(this.turn) };
    if (this.chess.isStalemate()) return { kind: 'stalemate' };
    if (this.chess.isInsufficientMaterial()) return { kind: 'insufficient' };
    if (this.chess.isThreefoldRepetition()) return { kind: 'threefold' };
    if (this.chess.isDrawByFiftyMoves()) return { kind: 'fifty' };
    return null;
  }
}
