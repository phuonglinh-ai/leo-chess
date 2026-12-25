import { DEFAULT_POSITION } from 'chess.js';
import { EditorBoard } from '../board/editor-board';
import {
  canHaveCastling, CASTLING_RIGHTS, emptyPosition, findProblems, parseFen, toFen,
  type CastlingRight, type Position,
} from '../game/position';
import { vi } from '../i18n/vi';
import { addPosition, loadDraft, loadPositions, removePosition, saveDraft } from '../storage/positions';
import { confirmDialog } from './dialogs';

export interface EditorActions {
  solve(): void;
  playEngine(fen: string): void;
  playBoth(fen: string): void;
}

/** Bài mẫu cho người mở lần đầu: Trắng đi, chiếu hết sau 2 nước. */
const SAMPLE = 'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1';

const read = (fen: string): Position => {
  const parsed = parseFen(fen);
  return 'position' in parsed ? parsed.position : emptyPosition();
};

/** Màn hình xếp cờ thế và bộ sưu tập. */
export function showEditor(host: HTMLElement, actions: EditorActions): () => void {
  const t = vi.editor;
  host.innerHTML = `<section class="play editor">
    <div class="board-host"></div>
    <div class="panel">
      <div>
        <h1 class="status">${t.title}</h1>
        <div class="problems" role="status"></div>
      </div>
      <div class="actions">
        <button type="button" class="button button--primary" data-action="solve">${t.solve}</button>
        <button type="button" class="button" data-action="engine">${t.playEngine}</button>
        <button type="button" class="button" data-action="both">${t.playBoth}</button>
      </div>
      <fieldset class="options"><legend>${t.turn}</legend>
        ${(['w', 'b'] as const).map((c) => `<label class="choice"><input type="radio" name="turn" value="${c}">${t.turns[c]}</label>`).join('')}
      </fieldset>
      <fieldset class="options"><legend>${t.castling}</legend>
        ${CASTLING_RIGHTS.map((r) => `<label class="choice"><input type="checkbox" name="castling" value="${r}">${t.castlingRights[r]}</label>`).join('')}
      </fieldset>
      <div class="actions">
        <button type="button" class="button" data-action="start">${t.startPosition}</button>
        <button type="button" class="button" data-action="clear">${t.clear}</button>
        <button type="button" class="button" data-action="flip">${vi.play.flip}</button>
      </div>
      <form class="field" data-form="fen">
        <label for="fen">${t.fen}</label>
        <input id="fen" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false">
        <p class="warning" role="alert" hidden data-fen-message></p>
        <div class="actions">
          <button class="button">${t.importFen}</button>
          <button type="button" class="button" data-action="copy">${t.copyFen}</button>
        </div>
      </form>
      <form class="field" data-form="save">
        <label for="position-name">${t.name}</label>
        <input id="position-name" maxlength="60" autocomplete="off" required>
        <p class="warning" role="alert" hidden data-save-message></p>
        <div class="actions"><button class="button">${t.save}</button></div>
      </form>
      <div>
        <h2 class="panel-title">${t.collection}</h2>
        <ul class="collection"></ul>
      </div>
    </div>
  </section>`;
  const $ = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
  const on = (action: string, run: () => void) => $(`[data-action="${action}"]`).addEventListener('click', run);
  const left = new AbortController();
  const fenInput = $<HTMLInputElement>('#fen');

  let position = read(loadDraft() ?? DEFAULT_POSITION);
  const board = new EditorBoard($('.board-host'), (pieces) => {
    // Đổi quân thì các số đếm và ô bắt tốt qua đường của FEN cũ không còn ý nghĩa.
    position = { ...position, pieces, enPassant: '-', halfMoves: 0, moveNumber: 1 };
    render();
  });

  function message(selector: string, text: string): void {
    $(selector).textContent = text;
    $(selector).hidden = !text;
  }

  function render(): void {
    const fen = toFen(position);
    const problems = findProblems(position);
    const saved = saveDraft(fen);
    $('.problems').innerHTML = problems.length
      ? `<ul>${problems.map((p) => `<li>${t.problems[p]}</li>`).join('')}</ul>`
      : `<p class="muted">${t.valid}</p>`;
    for (const action of ['solve', 'engine', 'both']) {
      $<HTMLButtonElement>(`[data-action="${action}"]`).disabled = problems.length > 0;
    }
    host.querySelectorAll<HTMLInputElement>('[name="turn"]').forEach((input) => {
      input.checked = input.value === position.turn;
    });
    host.querySelectorAll<HTMLInputElement>('[name="castling"]').forEach((input) => {
      const right = input.value as CastlingRight;
      input.disabled = !canHaveCastling(position.pieces, right);
      input.checked = !input.disabled && position.castling.includes(right);
    });
    fenInput.value = fen;
    message('[data-fen-message]', saved ? '' : vi.play.notSaved);
  }

  function open(next: Position): void {
    position = next;
    board.setPieces(next.pieces);
    render();
  }

  function renderCollection(): void {
    const list = $('.collection');
    const saved = loadPositions();
    list.replaceChildren(
      ...saved.map(({ id, name, fen }) => {
        const item = document.createElement('li');
        const label = document.createElement('strong');
        label.textContent = name; // Tên do người dùng nhập, không đưa vào innerHTML.
        const button = (text: string, run: () => void) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'button';
          b.textContent = text;
          b.setAttribute('aria-label', `${text}: ${name}`);
          b.addEventListener('click', run);
          return b;
        };
        item.append(
          label,
          button(t.open, () => {
            open(read(fen));
            $('.board-host').scrollIntoView({ block: 'nearest' });
          }),
          button(t.remove, async () => {
            if (!(await confirmDialog(t.removeTitle, t.remove, t.keep, left.signal))) return;
            message('[data-save-message]', removePosition(id) ? '' : t.saveFailed);
            renderCollection();
          }),
        );
        return item;
      }),
    );
    if (saved.length === 0) {
      list.innerHTML = `<li><span class="muted">${t.empty}</span><button type="button" class="button">${t.sample}</button></li>`;
      list.querySelector('button')!.addEventListener('click', () => {
        open(read(SAMPLE));
        $('.board-host').scrollIntoView({ block: 'nearest' });
      });
    }
  }

  on('solve', actions.solve);
  on('engine', () => actions.playEngine(toFen(position)));
  on('both', () => actions.playBoth(toFen(position)));
  on('start', () => open(read(DEFAULT_POSITION)));
  on('clear', () => open({ ...emptyPosition(), turn: position.turn }));
  on('flip', () => board.flip());
  on('copy', async () => {
    const button = $('[data-action="copy"]');
    try {
      await navigator.clipboard.writeText(toFen(position));
      button.textContent = t.copied;
      setTimeout(() => (button.textContent = t.copyFen), 1500);
    } catch {
      // Trình duyệt không cho sao chép tự động: bôi đen sẵn để người dùng tự chép.
      fenInput.value = toFen(position);
      fenInput.select();
      message('[data-fen-message]', t.copyFailed);
    }
  });
  host.querySelectorAll<HTMLInputElement>('[name="turn"]').forEach((input) =>
    input.addEventListener('change', () => {
      position = { ...position, turn: input.value as Position['turn'], enPassant: '-' };
      render();
    }));
  host.querySelectorAll<HTMLInputElement>('[name="castling"]').forEach((input) =>
    input.addEventListener('change', () => {
      const right = input.value as CastlingRight;
      const others = position.castling.filter((r) => r !== right);
      position = { ...position, castling: input.checked ? [...others, right] : others };
      render();
    }));
  $('[data-form="fen"]').addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseFen(fenInput.value);
    if ('error' in parsed) return message('[data-fen-message]', t.fenErrors[parsed.error]);
    const dropped = parsed.position.castling.some((right) => !canHaveCastling(parsed.position.pieces, right));
    open(parsed.position);
    if (dropped) message('[data-fen-message]', t.castlingDropped);
  });
  $('[data-form="save"]').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $<HTMLInputElement>('#position-name');
    const name = input.value.trim();
    if (!name) return message('[data-save-message]', t.nameMissing);
    const saved = addPosition(name, toFen(position));
    message('[data-save-message]', saved ? '' : t.saveFailed);
    if (saved) input.value = '';
    renderCollection();
  });

  open(position);
  renderCollection();
  return () => {
    left.abort();
    board.cancelDrag();
  };
}
