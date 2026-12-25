import type { Color, Piece, Square } from 'chess.js';
import type { Pieces } from '../game/position';
import { vi } from '../i18n/vi';
import { selectedMark, corner } from './board-marks';
import {
  createCells, focusCell, moveFocus, pieceName, setCellPiece, squareFromPoint, squareOf, type Cells,
} from './cells';
import { pieceSvg } from './pieces';
import { trackPointer } from './pointer';

type Tool = Piece | 'erase';
const TYPES = ['k', 'q', 'r', 'b', 'n', 'p'] as const;
const DRAG_THRESHOLD_PX = 6;

interface Drag {
  /** Ngừng theo dõi con trỏ. */
  release: () => void;
  piece: Piece;
  /** Ô xuất phát; null khi kéo từ khay. */
  from: Square | null;
  startX: number;
  startY: number;
  ghost: HTMLElement | null;
}

/**
 * Bàn cờ xếp quân. Kéo quân từ khay hoặc giữa các ô, kéo ra ngoài để bỏ quân;
 * hoặc chạm chọn quân trong khay rồi chạm ô. Phím Delete xóa quân ở ô đang đứng.
 */
export class EditorBoard {
  private readonly root = document.createElement('div');
  private readonly squares: HTMLElement;
  private readonly under: SVGSVGElement;
  private cells: Cells;
  private pieces: Pieces = {};
  private orientation: Color = 'w';
  private tool: Tool | null = null;
  private picked: Square | null = null;
  private drag: Drag | null = null;
  private ignoreClick = false;

  constructor(
    host: HTMLElement,
    private readonly onChange: (pieces: Pieces) => void,
  ) {
    this.root.className = 'editor-board';
    this.root.innerHTML = `<div class="tray" role="group" data-tray="top"></div>
      <div class="board" role="group" aria-label="${vi.board.label}">
        <svg class="board-under" viewBox="0 0 800 800" aria-hidden="true"></svg>
        <div class="board-squares"></div>
      </div>
      <div class="tray" role="group" data-tray="bottom"></div>`;
    this.squares = this.root.querySelector('.board-squares')!;
    this.under = this.root.querySelector('.board-under')!;
    this.cells = createCells(this.squares, this.orientation);
    this.renderTrays();
    host.replaceChildren(this.root);

    this.root.addEventListener('click', (event) => this.handleClick(event));
    this.root.addEventListener('keydown', (event) => this.handleKey(event));
    this.root.addEventListener('pointerdown', (event) => this.startDrag(event));
  }

  setPieces(pieces: Pieces): void {
    this.pieces = { ...pieces };
    this.picked = null;
    this.draw();
  }

  flip(): void {
    this.orientation = this.orientation === 'w' ? 'b' : 'w';
    this.cells = createCells(this.squares, this.orientation);
    this.renderTrays();
    this.draw();
  }

  /** Khay của bên nào nằm cạnh phía bên đó; nút xóa nằm ở khay dưới. */
  private renderTrays(): void {
    const tray = (name: string, color: Color, erase: boolean) => {
      const host = this.root.querySelector<HTMLElement>(`[data-tray="${name}"]`)!;
      host.setAttribute('aria-label', vi.editor.trays[color]);
      host.innerHTML =
        TYPES.map((type) => `<button type="button" class="tray-piece" data-tool="${color}${type}"
          aria-label="${vi.editor.pick(pieceName({ color, type }))}">${pieceSvg(color, type)}</button>`).join('') +
        (erase ? `<button type="button" class="tray-erase" data-tool="erase">${vi.editor.erase}</button>` : '');
    };
    tray('top', this.orientation === 'w' ? 'b' : 'w', false);
    tray('bottom', this.orientation, true);
    this.markTool();
  }

  private markTool(): void {
    const key = this.tool === 'erase' ? 'erase' : this.tool ? this.tool.color + this.tool.type : null;
    this.root.querySelectorAll<HTMLElement>('[data-tool]').forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.tool === key)));
  }

  private draw(): void {
    this.under.innerHTML = this.picked ? selectedMark(corner(this.picked, this.orientation)) : '';
    for (const [square, cell] of this.cells) {
      const piece = this.pieces[square];
      setCellPiece(cell, piece);
      cell.setAttribute('aria-label', piece ? `${pieceName(piece)} ${square}` : square);
      cell.setAttribute('aria-pressed', String(square === this.picked));
      cell.classList.toggle('square--movable', !!piece);
      cell.classList.toggle('square--target', !piece && !!(this.tool || this.picked));
    }
  }

  private change(edit: (pieces: Pieces) => void): void {
    edit(this.pieces);
    this.picked = null;
    this.draw();
    this.onChange({ ...this.pieces });
  }

  private place(square: Square, piece: Piece, from: Square | null = null): void {
    this.change((pieces) => {
      if (from) delete pieces[from];
      pieces[square] = piece;
    });
  }

  private remove(square: Square): void {
    if (this.pieces[square]) this.change((pieces) => delete pieces[square]);
  }

  private activate(square: Square): void {
    const { tool, picked } = this;
    const current = this.pieces[square];
    if (tool === 'erase') {
      this.remove(square);
    } else if (tool) {
      // Chạm lại đúng quân đó thì bỏ quân, để sửa nhanh khi đặt nhầm.
      if (current?.color === tool.color && current.type === tool.type) this.remove(square);
      else this.place(square, tool);
    } else if (picked && picked !== square) {
      this.place(square, this.pieces[picked]!, picked);
    } else {
      this.picked = current && !picked ? square : null;
      this.draw();
    }
  }

  private toolOf(event: Event): Tool | null {
    const key = (event.target as Element).closest<HTMLElement>('[data-tool]')?.dataset.tool;
    if (!key) return null;
    return key === 'erase' ? key : ({ color: key[0], type: key[1] } as Piece);
  }

  private setTool(tool: Tool | null): void {
    this.tool = tool;
    this.picked = null;
    this.markTool();
    this.draw();
  }

  private handleClick(event: MouseEvent): void {
    // detail bằng 0 là bấm từ bàn phím, không bao giờ là phần đuôi của thao tác kéo.
    if (this.ignoreClick && event.detail !== 0) return;
    const tool = this.toolOf(event);
    const square = squareOf(event);
    if (tool) {
      this.setTool(JSON.stringify(tool) === JSON.stringify(this.tool) ? null : tool);
    } else if (square) {
      focusCell(this.cells, square);
      this.activate(square);
    }
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') return this.setTool(null);
    if (moveFocus(this.cells, event, this.orientation)) return;
    const square = squareOf(event);
    if (square && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      this.remove(square);
    }
  }

  private startDrag(event: PointerEvent): void {
    this.ignoreClick = false;
    if (this.drag || event.button !== 0 || !event.isPrimary) return;
    const tool = this.toolOf(event);
    const from = squareOf(event) ?? null;
    const piece = from ? this.pieces[from] : tool;
    if (!piece || piece === 'erase') return;
    this.drag = {
      piece,
      from,
      startX: event.clientX,
      startY: event.clientY,
      ghost: null,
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
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD_PX) return;
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'drag-ghost';
      drag.ghost.style.width = `${this.squares.offsetWidth / 8}px`;
      drag.ghost.innerHTML = pieceSvg(drag.piece.color, drag.piece.type);
      document.body.append(drag.ghost);
      if (drag.from) this.cells.get(drag.from)!.classList.add('square--lifted');
    }
    drag.ghost.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -50%)`;
  }

  private endDrag(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    this.cancelDrag();
    if (!drag.ghost) return;
    this.ignoreClick = true;
    const to = squareFromPoint(this.squares, event.clientX, event.clientY, this.orientation);
    if (to && to !== drag.from) this.place(to, drag.piece, drag.from);
    else if (!to && drag.from) this.remove(drag.from);
  }

  /** Bỏ thao tác đang kéo; cũng gọi khi rời màn hình. */
  cancelDrag(): void {
    this.drag?.ghost?.remove();
    if (this.drag?.from) this.cells.get(this.drag.from)?.classList.remove('square--lifted');
    this.drag?.release();
    this.drag = null;
  }
}
