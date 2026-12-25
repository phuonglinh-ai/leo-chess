import { DEFAULT_POSITION, type Color, type Square } from 'chess.js';
import { BoardView } from '../board/board-view';
import { lionHead } from '../brand/lion';
import { lionCub } from '../brand/cub';
import type { Engine } from '../engine/engine';
import { opposite, type Match } from '../game/match';
import { chooseMove, findHint } from '../game/opponent';
import { findThreats } from '../game/threats';
import { vi } from '../i18n/vi';
import { loadSettings, saveSettings } from '../storage/settings';
import { save } from '../storage/storage';
import { askPromotion, confirmDialog } from './dialogs';
import { cubSays, type CubSays } from './kid-messages';

/** Máy không đáp nhanh hơn mức này, để người chơi kịp nhìn thấy nước của mình. */
const MIN_REPLY_MS = 400;

export interface PlayActions {
  newGame(): void;
  editPosition(fen: string): void;
  analyse(): void;
}

/** Màn hình chơi: đấu với máy hoặc tự đi cả hai bên. Gọi hàm trả về khi rời màn hình. */
export function showPlay(host: HTMLElement, match: Match, engine: Engine, actions: PlayActions): () => void {
  const t = vi.play;
  host.innerHTML = `<section class="play">
    <div class="board-host"></div>
    <div class="panel">
      <div class="cub-says" aria-live="polite" hidden><div data-cub></div><p></p></div>
      <div aria-live="polite">
        <h1 class="status"></h1>
        <p class="muted" data-detail></p>
      </div>
      <div class="result-lion" hidden>${lionHead()}</div>
      <p class="warning" role="alert" hidden></p>
      <div class="actions">
        <button type="button" class="button" data-action="retry" hidden>${t.retry}</button>
        <button type="button" class="button" data-action="hint"></button>
        <button type="button" class="button" data-action="undo">${t.undo}</button>
        <button type="button" class="button" data-action="flip">${t.flip}</button>
        <button type="button" class="button" data-action="resign">${t.resign}</button>
        <button type="button" class="button" data-action="new">${t.newGame}</button>
        <button type="button" class="button" data-action="analyse">${t.analyse}</button>
        <button type="button" class="button" data-action="edit">${t.editPosition}</button>
      </div>
      <label class="choice"><input type="checkbox" data-kid>${vi.kid.toggle}</label>
      <ol class="moves" aria-label="${t.moves}" tabindex="0"></ol>
    </div>
  </section>`;
  const $ = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
  const button = (action: string) => $<HTMLButtonElement>(`[data-action="${action}"]`);

  const left = new AbortController(); // Hủy khi rời màn hình
  let thinking: AbortController | null = null;
  let failed = false;
  let kid = loadSettings().kid;
  /** Gợi ý hai bước: 1 chỉ quân nên đi, 2 chỉ cả ô đến. */
  let hint: { move: string; step: 1 | 2 } | null = null;
  let hinting: AbortController | null = null;
  let saved = true;
  let orientation: Color = match.player === 'both' ? match.firstTurn : match.player;
  const board = new BoardView($('.board-host'), (from, to) => void playerMove(from, to));

  function describe(): [title: string, detail: string] {
    const level = vi.levels[match.level].name;
    const { result } = match;
    if (result) {
      const r = vi.result;
      if (kid && 'winner' in result && result.winner !== match.player && match.player !== 'both') {
        return [vi.kid.over, result.kind === 'resign' ? '' : r.loseDetail];
      }
      if (result.kind === 'resign') return [r.resign, r.resignDetail];
      if (result.kind !== 'checkmate') return [r.draw, r[result.kind]];
      if (match.player === 'both') return [r.sideWins(vi.board.sides[result.winner]), ''];
      return result.winner === match.player ? [r.win, kid ? '' : r.winDetail(level)] : [r.lose, r.loseDetail];
    }
    if (match.player === 'both') {
      const side = vi.board.sides[match.turn];
      return [match.inCheck ? t.sideInCheck(side) : t.sideTurn(side), t.both];
    }
    const intro = t.opponent(level, vi.board.colors[match.player]);
    if (match.turn !== match.player) return [t.thinking, intro];
    const last = match.notation.at(-1);
    return [match.inCheck ? t.yourTurnInCheck : t.yourTurn, last ? t.engineMoved(last) : intro];
  }

  function renderMoves(): void {
    const { notation } = match;
    // Ván bắt đầu từ lượt Đen thì ô của Trắng ở nước đầu để trống.
    const cells = match.firstTurn === 'b' ? ['…', ...notation] : notation;
    const list = $<HTMLOListElement>('.moves');
    list.start = match.firstMoveNumber;
    list.innerHTML = notation.length
      ? Array.from({ length: Math.ceil(cells.length / 2) }, (_, i) =>
          `<li>${[i * 2, i * 2 + 1]
            .map((n) => `<span${n === cells.length - 1 ? ' class="current" aria-current="true"' : ''}>${cells[n] ?? ''}</span>`)
            .join('')}</li>`).join('')
      : '';
    list.scrollTop = list.scrollHeight;
  }

  function renderKid(says: CubSays, canMove: boolean): void {
    const k = vi.kid;
    $('.play').classList.toggle('kid', kid);
    $<HTMLInputElement>('[data-kid]').checked = kid;
    $('.cub-says').hidden = !kid || failed;
    if (hint) {
      const [from, to] = [hint.move.slice(0, 2) as Square, hint.move.slice(2, 4) as Square];
      const piece = vi.board.pieces[match.pieceAt(from)!].toLowerCase();
      says = { mood: 'happy', text: hint.step === 1 ? k.hintPiece(piece, from) : k.hintMove(piece, to) };
    }
    // Chỉ ghi khi đổi, để trình đọc màn hình không đọc lại.
    if ($('.cub-says p').textContent !== says.text) {
      $('.cub-says p').textContent = says.text;
      $('[data-cub]').innerHTML = lionCub(says.mood);
    }
    const ask = button('hint');
    ask.hidden = !kid || !!match.result;
    ask.disabled = !canMove || !!hinting || hint?.step === 2;
    ask.textContent = hint ? k.hintMore : k.hint;
    button('resign').textContent = kid ? k.stop : t.resign;
  }

  function render(): void {
    const { result } = match;
    const canMove = !result && match.isPlayer(match.turn);
    const threats = kid && canMove ? findThreats(match.fen, match.turn) : [];
    const [from, to] = hint ? [hint.move.slice(0, 2) as Square, hint.move.slice(2, 4) as Square] : [];
    board.update({
      fen: match.fen,
      orientation,
      movable: canMove ? match.turn : null,
      lastMove: match.lastMove,
      hintPiece: hint?.step === 1 ? from : undefined,
      hint: hint?.step === 2 ? [from!, to!] : undefined,
      danger: threats.map(({ square }) => square),
    });
    renderKid(cubSays(match, match.lastOwnMove, threats), canMove);
    const [title, detail] = describe();
    $('.status').textContent = failed ? '' : title;
    $('[data-detail]').textContent = failed ? '' : detail;
    // Trong chế độ cho bé, sư tử con là người chúc mừng.
    $('.result-lion').hidden = kid || !(result?.kind === 'checkmate' && result.winner === match.player);
    const warning = $('.warning');
    warning.textContent = failed ? t.engineFailed : saved ? '' : t.notSaved;
    warning.hidden = !warning.textContent;
    button('retry').hidden = !failed;
    button('undo').disabled = !match.canUndo;
    button('resign').disabled = !!result;
    button('resign').hidden = match.player === 'both';
    // Đang đấu với máy thì chưa cho phân tích, để không lộ nước hay.
    button('analyse').hidden = !match.lastMove || !(result || match.player === 'both');
    button('edit').hidden = match.startFen === DEFAULT_POSITION;
    button('new').classList.toggle('button--primary', !!result);
    renderMoves();
  }

  function changed(): void {
    failed = false;
    hint = null;
    hinting?.abort();
    hinting = null;
    saved = save('match', match);
    render();
    void engineMove();
  }

  async function engineMove(): Promise<void> {
    thinking?.abort();
    thinking = null;
    if (match.result || match.isPlayer(match.turn)) return;
    const current = (thinking = new AbortController());
    try {
      const [move] = await Promise.all([
        chooseMove(engine, match, current.signal),
        new Promise((resolve) => setTimeout(resolve, MIN_REPLY_MS)),
      ]);
      if (current.signal.aborted) return;
      if (!move || !match.play(move)) throw new Error(`Nước đi không dùng được: ${move}`);
    } catch (error) {
      if (current.signal.aborted) return;
      console.warn('Máy cờ gặp lỗi', error);
      failed = true;
      render();
      return;
    }
    changed();
  }

  async function askHint(): Promise<void> {
    if (hint) {
      hint = { ...hint, step: 2 };
      return render();
    }
    const current = (hinting = new AbortController());
    render();
    try {
      const move = await findHint(engine, match, current.signal);
      if (move && !current.signal.aborted) hint = { move, step: 1 };
    } catch (error) {
      // Không có gợi ý thì bé vẫn chơi tiếp được; máy cờ tự khởi động lại ở lần gọi sau.
      if (!current.signal.aborted) console.warn('Không lấy được gợi ý', error);
    }
    if (hinting !== current) return;
    hinting = null;
    render();
  }

  async function playerMove(from: Square, to: Square): Promise<void> {
    let move: string = from + to;
    if (match.isPromotion(from, to)) {
      const piece = await askPromotion(match.turn, left.signal);
      if (!piece || left.signal.aborted) return;
      move += piece;
    }
    if (match.play(move)) changed();
  }

  button('hint').addEventListener('click', () => void askHint());
  $<HTMLInputElement>('[data-kid]').addEventListener('change', (event) => {
    kid = (event.target as HTMLInputElement).checked;
    saveSettings({ kid });
    hint = null;
    render();
  });
  button('undo').addEventListener('click', () => {
    match.undo();
    changed();
  });
  button('flip').addEventListener('click', () => {
    orientation = opposite(orientation);
    render();
  });
  button('resign').addEventListener('click', async () => {
    const d = kid ? vi.kid.stopDialog : vi.resignDialog;
    if (!(await confirmDialog(d.title, d.confirm, d.cancel, left.signal))) return;
    match.resign();
    changed();
  });
  button('retry').addEventListener('click', changed);
  button('new').addEventListener('click', actions.newGame);
  button('analyse').addEventListener('click', actions.analyse);
  button('edit').addEventListener('click', () => actions.editPosition(match.startFen));

  changed();
  return () => {
    left.abort();
    thinking?.abort();
    hinting?.abort();
  };
}
