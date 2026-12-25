import { Chess } from 'chess.js';
import { BoardView } from '../board/board-view';
import type { Engine } from '../engine/engine';
import { Solution, type SolutionLine } from '../game/solution';
import { vi } from '../i18n/vi';
import { describeScore } from './score-text';
import { listenStepper, moveStep, setStepper, stepperHtml } from './stepper';

const FIRST_SEARCH_MS = 5_000;
const LONGER_SEARCHES_MS = [30_000, 120_000];
const MATE_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8];
const LINE_COUNT = 3;

/** Màn hình nhờ máy giải thế cờ. fen phải là thế cờ hợp lệ. */
export function showSolve(host: HTMLElement, fen: string, engine: Engine, edit: () => void): () => void {
  const t = vi.solve;
  const turn = new Chess(fen).turn();
  host.innerHTML = `<section class="play">
    <div class="board-host"></div>
    <div class="panel">
      <div aria-live="polite">
        <h1 class="status"></h1>
        <p class="muted" data-detail></p>
      </div>
      <p class="warning" role="alert" hidden>${t.failed}</p>
      <div class="actions">
        <button type="button" class="button" data-action="stop">${t.stop}</button>
        <button type="button" class="button" data-action="longer">${t.longer}</button>
        <button type="button" class="button" data-action="edit">${t.edit}</button>
      </div>
      <div class="field">
        <label for="mate-in">${t.goal}</label>
        <select id="mate-in"><option value="">${t.anyGoal}</option>
          ${MATE_CHOICES.map((n) => `<option value="${n}">${t.mateGoal(n)}</option>`).join('')}</select>
      </div>
      ${stepperHtml(t.steps)}
      <ol class="lines"></ol>
    </div>
  </section>`;
  const $ = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
  const button = (name: string) => $<HTMLButtonElement>(`[data-action="${name}"]`);
  const board = new BoardView($('.board-host'), () => {});
  const goal = $<HTMLSelectElement>('#mate-in');

  let search: AbortController | null = null;
  let solution = new Solution(fen);
  let state: 'searching' | 'done' | 'failed' = 'searching';
  let elapsedMs = 0;
  let longer = 0;
  let line = 0;
  let step = 0;
  let frame = 0;

  const mateGoal = () => (goal.value ? Number(goal.value) : undefined);

  function describe(lines: SolutionLine[]): [title: string, detail: string] {
    const seconds = Math.max(1, Math.round(elapsedMs / 1000));
    const best = lines[0];
    if (state === 'failed') return ['', ''];
    if (state === 'searching') return [t.searching, best ? describeScore(best.score) : t.turn(vi.board.sides[turn])];
    if (!best) return [t.nothing(seconds), ''];
    const wanted = mateGoal();
    if (wanted && !(solution.mateIn && solution.mateIn <= wanted)) {
      return [t.mateNotFound(wanted, seconds), t.bestInstead(describeScore(best.score))];
    }
    return [describeScore(best.score), t.bestMove(vi.board.sides[turn], best.steps[0]!.san)];
  }

  function render(): void {
    cancelAnimationFrame(frame);
    frame = 0;
    const lines = solution.lines;
    const current = lines[line] ?? lines[0];
    const steps = current?.steps ?? [];
    step = Math.min(step, steps.length);
    const [title, detail] = describe(lines);
    // Chỉ ghi khi đổi, để trình đọc màn hình không đọc lại liên tục.
    if ($('.status').textContent !== title) $('.status').textContent = title;
    if ($('[data-detail]').textContent !== detail) $('[data-detail]').textContent = detail;
    $('.warning').hidden = state !== 'failed';

    const busy = state === 'searching';
    button('stop').hidden = !busy;
    button('longer').hidden = busy || (state === 'done' && longer >= LONGER_SEARCHES_MS.length);
    button('longer').textContent = state === 'failed' ? vi.play.retry : t.longer;
    setStepper(host, step, steps.length, busy);

    board.update({
      fen: step ? steps[step - 1]!.fen : fen,
      orientation: turn,
      movable: null,
      lastMove: step ? steps[step - 1]!.move : undefined,
      hint: steps[step]?.move,
    });
    renderLines(lines, current);
  }

  function renderLines(lines: SolutionLine[], current: SolutionLine | undefined): void {
    const start = new Chess(fen);
    const first = start.moveNumber();
    $('.lines').innerHTML = lines
      .map((item, i) => {
        const moves = item.steps.map(({ san }, n) => {
          const ply = n + (turn === 'b' ? 1 : 0);
          const number = first + Math.floor(ply / 2);
          const label = ply % 2 === 0 ? `${number}. ` : n === 0 ? `${number}… ` : '';
          const active = item === current && n === step - 1;
          return `<span>${label}<button type="button" data-line="${i}" data-ply="${n + 1}" ${
            state === 'searching' ? 'disabled' : ''} ${active ? 'aria-current="true"' : ''}>${san}</button></span>`;
        });
        return `<li><strong>${describeScore(item.score)}</strong><p>${moves.join(' ')}</p></li>`;
      })
      .join('');
  }

  async function run(movetimeMs: number): Promise<void> {
    search?.abort();
    const current = (search = new AbortController());
    const mateIn = mateGoal();
    solution = new Solution(fen);
    state = 'searching';
    [line, step] = [0, 0];
    render();
    const start = performance.now();
    try {
      await engine.search(
        {
          startFen: fen,
          moves: [],
          movetimeMs,
          mateIn,
          options: { MultiPV: mateIn ? 1 : LINE_COUNT },
          onInfo: (info) => {
            solution.add(info);
            frame ||= requestAnimationFrame(render);
          },
        },
        current.signal,
      );
      state = 'done';
    } catch (error) {
      if (search !== current) return; // Đã có lần tìm mới hoặc đã rời màn hình
      if (current.signal.aborted) {
        state = 'done'; // Người dùng bấm Dừng: giữ kết quả tìm được đến lúc này
      } else {
        console.warn('Máy cờ gặp lỗi', error);
        state = 'failed';
      }
    }
    elapsedMs = performance.now() - start;
    render();
  }

  button('stop').addEventListener('click', () => search?.abort());
  button('longer').addEventListener('click', () => {
    void run(state === 'failed' ? FIRST_SEARCH_MS : LONGER_SEARCHES_MS[longer++]!);
  });
  button('edit').addEventListener('click', edit);
  goal.addEventListener('change', () => {
    longer = 0;
    void run(FIRST_SEARCH_MS);
  });
  const left = new AbortController();
  listenStepper(host, (name) => {
    if (state === 'searching') return;
    step = moveStep(name, step, (solution.lines[line] ?? solution.lines[0])?.steps.length ?? 0);
    render();
  }, left.signal);
  $('.lines').addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (!target.dataset.ply) return;
    line = Number(target.dataset.line);
    step = Number(target.dataset.ply);
    render();
    // Vẽ lại làm mất nút vừa bấm, nên trả con trỏ bàn phím về đúng chỗ.
    $(`[data-line="${line}"][data-ply="${step}"]`).focus({ preventScroll: true });
  });
  void run(FIRST_SEARCH_MS);
  return () => {
    left.abort();
    cancelAnimationFrame(frame);
    const last = search;
    search = null;
    last?.abort();
  };
}
