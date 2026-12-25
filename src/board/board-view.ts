import { Chess, type Color, type Move, type Square } from 'chess.js';
import { vi } from '../i18n/vi';
import { boardMarks, corner, isCapture } from './board-marks';
import {
  createCells, focusCell, moveFocus, pieceName, setCellPiece, squareFromPoint, squareOf, type Cells,
} from './cells';
import { trackPointer } from './pointer';

export interface BoardState {
  fen: string;
  orientation: Color;
  /** Bên được phép đi quân lúc này; null khi máy đang nghĩ hoặc ván đã xong. */
  movable: Color | null;
  lastMove?: [Square, Square];
  hint?: [Square, Square];
  hintPiece?: Square;
  danger?: readonly Square[];
}

const DRAG_THRESHOLD_PX = 6;
const MOVE_MS = 160;

interface Drag {
  /** Ngừng theo dõi con trỏ. */
  release: () => void;
  from: Square;
  startX: number;
  startY: number;
  active: boolean;
}

/** Bàn cờ: hiển thị thế cờ, nhận kéo thả, chạm hai lần và bàn phím, rồi báo nước đi qua onMove. */
export class BoardView {
  private readonly root = document.createElement('div');
  private readonly squares = document.createElement('div');
  private readonly under: SVGSVGElement;
  private readonly over: SVGSVGElement;
  private cells: Cells = new Map();
  private state: BoardState | null = null;
  private chess = new Chess();
  private selected: Square | null = null;
  private drag: Drag | null = null;
  private ignoreClick = false;
  /** Ô vừa thả quân bằng kéo thả: quân đã ở đó rồi nên không trượt lại lần nữa. */
  private dropped: Square | null = null;

  constructor(
    host: HTMLElement,
    private readonly onMove: (from: Square, to: Square) => void,
  ) {
    this.root.className = 'board';
    this.root.setAttribute('role', 'group');
    this.root.setAttribute('aria-label', vi.board.label);
    this.root.innerHTML = `<svg class="board-under" viewBox="0 0 800 800" aria-hidden="true"></svg>
      <svg class="board-over" viewBox="0 0 800 800" aria-hidden="true"></svg>`;
    this.under = this.root.querySelector('.board-under')!;
    this.over = this.root.querySelector('.board-over')!;
    this.squares.className = 'board-squares';
    this.under.after(this.squares);
    host.replaceChildren(this.root);

    this.squares.addEventListener('click', (event) => this.handleClick(event));
    this.squares.addEventListener('keydown', (event) => this.handleKey(event));
    this.squares.addEventListener('pointerdown', (event) => this.startDrag(event));
  }

  update(state: BoardState): void {
    const previous = this.state;
    this.cancelDrag();
    this.state = state;
    this.chess = new Chess(state.fen);
    if (previous?.fen !== state.fen || !state.movable) this.selected = null;
    if (previous?.orientation !== state.orientation) this.cells = createCells(this.squares, state.orientation);
    this.draw();
    const isNewMove = previous && previous.fen !== state.fen && String(previous.lastMove) !== String(state.lastMove);
    if (isNewMove && state.lastMove && this.dropped !== state.lastMove[1]) this.slide(state.lastMove);
    this.dropped = null;
  }

  select(square: Square | null): void {
    this.selected = square && this.canPickUp(square) ? square : null;
    this.draw();
  }

  private canPickUp(square: Square): boolean {
    const movable = this.state?.movable;
    return !!movable && movable === this.chess.turn() && this.chess.get(square)?.color === movable;
  }

  private targets(): Move[] {
    return this.selected ? this.chess.moves({ square: this.selected, verbose: true }) : [];
  }

  private draw(): void {
    if (!this.state) return;
    const targets = this.targets();
    const { orientation, ...signals } = this.state;
    const marks = boardMarks(this.chess, { ...signals, selected: this.selected }, targets, orientation);
    this.under.innerHTML = marks.under;
    this.over.innerHTML = marks.over;

    for (const [square, cell] of this.cells) {
      const piece = this.chess.get(square);
      setCellPiece(cell, piece);
      const target = targets.find((move) => move.to === square);
      cell.setAttribute(
        'aria-label',
        [
          piece ? `${pieceName(piece)} ${square}` : square,
          signals.danger?.includes(square) && vi.board.inDanger,
          target && (isCapture(target) ? vi.board.canCapture : vi.board.canMove),
        ].filter(Boolean).join(', '),
      );
      cell.setAttribute('aria-pressed', String(square === this.selected));
      cell.classList.toggle('square--movable', this.canPickUp(square));
      cell.classList.toggle('square--target', !!target);
    }
  }

  /** Chọn quân, đổi quân, hoặc đi đến ô đã chọn. */
  private activate(square: Square): void {
    const from = this.selected;
    if (from && this.targets().some((move) => move.to === square)) {
      this.select(null);
      this.onMove(from, square);
    } else {
      this.select(square === from ? null : square);
    }
  }

  private handleClick(event: MouseEvent): void {
    const square = squareOf(event);
    // detail bằng 0 là bấm từ bàn phím, không bao giờ là phần đuôi của thao tác kéo.
    if (!square || (this.ignoreClick && event.detail !== 0)) return;
    focusCell(this.cells, square);
    this.activate(square);
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') return this.select(null);
    if (this.state) moveFocus(this.cells, event, this.state.orientation);
  }

  private startDrag(event: PointerEvent): void {
    this.ignoreClick = false;
    const square = squareOf(event);
    if (this.drag || event.button !== 0 || !event.isPrimary || !square || !this.canPickUp(square)) return;
    this.drag = {
      from: square,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      release: trackPointer(event.pointerId, {
        move: (e) => this.moveDrag(e),
        end: (e) => this.endDrag(e),
        cancel: () => this.cancelDrag(),
      }),
    };
  }

  private moveDrag(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.startX, event.clientY - drag.startY];
    if (!drag.active) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      drag.active = true;
      this.select(drag.from);
      this.cells.get(drag.from)!.classList.add('square--dragging');
    }
    this.pieceOf(drag.from).style.transform = `translate(${dx}px, ${dy}px) scale(1.15)`;
  }

  private endDrag(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    this.cancelDrag();
    if (!drag.active) return;
    this.ignoreClick = true;
    const to = squareFromPoint(this.squares, event.clientX, event.clientY, this.state!.orientation);
    if (!to || !this.targets().some((move) => move.to === to)) return;
    this.dropped = to;
    this.select(null);
    this.onMove(drag.from, to);
  }

  private cancelDrag(): void {
    if (this.drag?.active) {
      this.cells.get(this.drag.from)?.classList.remove('square--dragging');
      this.pieceOf(this.drag.from).style.transform = '';
    }
    this.drag?.release();
    this.drag = null;
  }

  private pieceOf(square: Square): HTMLElement {
    return this.cells.get(square)!.querySelector<HTMLElement>('.square-piece')!;
  }

  private slide([from, to]: [Square, Square]): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const [x1, y1] = corner(from, this.state!.orientation);
    const [x2, y2] = corner(to, this.state!.orientation);
    const cell = this.cells.get(to)!;
    const size = cell.offsetWidth / 100;
    cell.classList.add('square--sliding');
    const animation = this.pieceOf(to).animate(
      [{ transform: `translate(${(x1 - x2) * size}px, ${(y1 - y2) * size}px)` }, { transform: 'none' }],
      { duration: MOVE_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    );
    const done = () => cell.classList.remove('square--sliding');
    animation.onfinish = done;
    animation.oncancel = done;
  }
}
