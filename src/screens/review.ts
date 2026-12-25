import { Chess, type Move } from 'chess.js';
import { BoardView } from '../board/board-view';
import { clawMark } from '../brand/lion';
import type { Engine } from '../engine/engine';
import { analyseGame } from '../game/analysis';
import { exportPgn, importPgn, replay, type GameRecord } from '../game/record';
import { reviewMove, type MoveReview, type Reason, type Verdict } from '../game/review';
import { winChance } from '../game/score';
import { toSteps, type Step } from '../game/solution';
import { vi } from '../i18n/vi';
import { loadSettings } from '../storage/settings';
import { loadReview, saveReview, type SavedReview } from '../storage/review';
import { AdvantageChart } from './advantage-chart';
import { describeScore } from './score-text';
import { listenStepper, moveStep, setStepper, stepperHtml } from './stepper';

export interface ReviewActions {
  /** Mở một ván khác để phân tích. */
  open(record: GameRecord, firstOfMany?: boolean): void;
  /** Ván vừa chơi xong, nếu có. */
  lastGame: GameRecord | null;
}

const SYMBOL: Record<Verdict, string> = { inaccuracy: '?!', mistake: '?', blunder: '??' };
const VERDICTS = Object.keys(SYMBOL) as Verdict[];

function describeReason(reason: Reason): string {
  const t = vi.review.reasons;
  if (reason.kind === 'losesPiece') return t.losesPiece(vi.board.pieces[reason.piece].toLowerCase(), reason.square);
  return t[reason.kind](reason.moves);
}

const pgnForm = (pgn: string) => `<form class="field" data-form="pgn">
  <label for="pgn">${vi.review.pgn}</label>
  <textarea id="pgn" rows="6" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200000"></textarea>
  <p class="warning" role="alert" hidden></p>
  <div class="actions">
    <button class="button ${pgn ? '' : 'button--primary'}">${vi.review.importPgn}</button>
    ${pgn ? `<button type="button" class="button" data-action="copy">${vi.review.copyPgn}</button>
    <a class="button" data-download download="leo-chess.pgn">${vi.review.downloadPgn}</a>` : ''}
  </div>
</form>`;

function listenPgnForm(host: HTMLElement, pgn: string, open: ReviewActions['open']): void {
  const input = host.querySelector<HTMLTextAreaElement>('#pgn')!;
  const warning = host.querySelector<HTMLElement>('[data-form="pgn"] .warning')!;
  input.value = pgn;
  host.querySelector('[data-form="pgn"]')!.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = importPgn(input.value);
    if ('record' in result) return open(result.record, result.more);
    const t = vi.review.pgnErrors;
    warning.textContent = result.error === 'illegalMove' ? t.illegalMove(result.move) : t[result.error];
    warning.hidden = false;
  });
  const copy = host.querySelector<HTMLButtonElement>('[data-action="copy"]');
  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pgn);
      copy.textContent = vi.editor.copied;
      setTimeout(() => (copy.textContent = vi.review.copyPgn), 1500);
    } catch {
      input.value = pgn;
      input.select();
      warning.textContent = vi.editor.copyFailed;
      warning.hidden = false;
    }
  });
}

/** Màn hình xem lại và phân tích ván. */
export function showReview(host: HTMLElement, engine: Engine, actions: ReviewActions): () => void {
  const saved = loadReview();
  return saved ? showGame(host, saved, engine, actions) : showEmpty(host, actions);
}

function showEmpty(host: HTMLElement, { open, lastGame }: ReviewActions): () => void {
  const t = vi.review;
  host.innerHTML = `<section class="narrow">
    <h1 class="status">${t.title}</h1>
    <p class="muted">${t.intro}</p>
    ${lastGame ? `<div class="actions"><button type="button" class="button" data-action="last">${t.lastGame}</button></div>` : ''}
    ${pgnForm('')}
  </section>`;
  host.querySelector('[data-action="last"]')?.addEventListener('click', () => open(lastGame!));
  listenPgnForm(host, '', open);
  return () => {};
}

function showGame(host: HTMLElement, saved: SavedReview, engine: Engine, actions: ReviewActions): () => void {
  const t = vi.review;
  const { record, evals } = saved;
  const moves: Move[] = replay(record.startFen, record.moves)!.history({ verbose: true });
  const count = moves.length;
  const pgn = exportPgn(record);
  const start = new Chess(record.startFen);
  const [firstNumber, blackFirst] = [start.moveNumber(), start.turn() === 'b' ? 1 : 0];
  const numberOf = (index: number) => firstNumber + Math.floor((index + blackFirst) / 2);
  const label = (index: number) => `${numberOf(index)}${moves[index]!.color === 'w' ? '.' : '…'} ${moves[index]!.san}`;

  const cell = (index: number) =>
    moves[index] ? `<button type="button" data-ply="${index + 1}"></button>` : `<span>${index < 0 ? '…' : ''}</span>`;
  const rows = Array.from({ length: Math.ceil((count + blackFirst) / 2) }, (_, i) =>
    `<li>${cell(i * 2 - blackFirst)}${cell(i * 2 + 1 - blackFirst)}</li>`).join('');

  host.innerHTML = `<section class="play review">
    <div class="board-host"></div>
    <div class="panel">
      <div class="review-move" aria-live="polite">
        <h1 class="status"></h1>
        <p class="muted" data-score></p>
        <p class="review-verdict" hidden></p>
      </div>
      <div class="actions" data-better hidden>
        <button type="button" class="button" data-action="better"></button>
        <p class="better-line"></p>
      </div>
      ${stepperHtml(t.steps)}
      <div data-chart></div>
      <p class="muted chart-caption"></p>
      <div class="field" data-progress>
        <label for="progress"></label>
        <progress id="progress" max="${count + 1}"></progress>
      </div>
      <p class="warning" role="alert" data-failed hidden>${t.failed}</p>
      <div class="actions"><button type="button" class="button" data-action="run"></button></div>
      <table class="summary" hidden></table>
      ${saved.firstOfMany ? `<p class="muted">${t.firstOfMany}</p>` : ''}
      <ol class="moves" start="${firstNumber}" aria-label="${vi.play.moves}">${rows}</ol>
      ${pgnForm(pgn)}
    </div>
  </section>`;
  const $ = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
  const cells = [...host.querySelectorAll<HTMLButtonElement>('.moves [data-ply]')];
  const run = $<HTMLButtonElement>('[data-action="run"]');
  const better = $<HTMLButtonElement>('[data-action="better"]');

  const left = new AbortController();
  const board = new BoardView($('.board-host'), () => {});
  const chart = new AdvantageChart($('[data-chart]'), count, (ply) => goTo(ply), caption);
  const { kid } = loadSettings();
  const verdictNames = kid ? t.kidVerdicts : t.verdicts;
  let reviews: (MoveReview | null)[] = [];
  let ply = 0;
  /** Đang xem chuỗi nước nên đi thay cho nước thứ ply; step là số nước đã đi trong chuỗi. */
  let variation: { steps: Step[]; step: number } | null = null;
  let analysing: AbortController | null = null;
  let failed = false;

  const title = (at: number) => (at === 0 ? t.startPosition : label(at - 1));
  const scoreText = (at: number) => (evals[at] ? describeScore(evals[at].score) : '');

  function caption(at: number | null): void {
    const shown = at ?? ply;
    const verdict = reviews[shown - 1]?.verdict;
    $('.chart-caption').textContent = [
      title(shown), scoreText(shown), verdict ? verdictNames[verdict] : '',
    ].filter(Boolean).join(' · ');
  }

  /** Cập nhật phần phụ thuộc kết quả phân tích: ký hiệu ở danh sách, biểu đồ, tổng kết. */
  function renderAnalysis(): void {
    reviews = moves.map((move, i) =>
      evals[i] && evals[i + 1] ? reviewMove(move, evals[i], evals[i + 1]!) : null);
    cells.forEach((button, i) => {
      const verdict = reviews[i]?.verdict;
      button.textContent = moves[i]!.san + (verdict ? SYMBOL[verdict] : '');
      button.className = verdict ? `move--${verdict}` : '';
      button.setAttribute('aria-label', verdict ? `${label(i)}, ${verdictNames[verdict]}` : label(i));
    });
    chart.update(evals.map((position, i) => {
      const verdict = reviews[i - 1]?.verdict;
      return { white: winChance(position.score, 'w'), mark: verdict && verdict !== 'inaccuracy' ? verdict : null };
    }));

    const done = evals.length > count;
    $('[data-progress]').hidden = done;
    $('[data-progress] label').textContent = t.progress(evals.length, count + 1);
    $<HTMLProgressElement>('progress').value = evals.length;
    $('[data-failed]').hidden = !failed;
    run.hidden = done;
    run.textContent = analysing ? t.stop : failed ? vi.play.retry : t.resume;

    const total = (color: 'w' | 'b', verdict: Verdict) =>
      reviews.filter((r, i) => r?.verdict === verdict && moves[i]!.color === color).length;
    const summary = $('.summary');
    summary.hidden = !done;
    if (done) {
      summary.innerHTML = `<caption>${t.summary}</caption><thead><tr><td></td>
        <th scope="col">${vi.board.sides.w}</th><th scope="col">${vi.board.sides.b}</th></tr></thead><tbody>
        ${VERDICTS.map((v) => `<tr><th scope="row">${verdictNames[v]} (${SYMBOL[v]})</th>
          <td>${total('w', v)}</td><td>${total('b', v)}</td></tr>`).join('')}</tbody>`;
    }
  }

  function render(): void {
    const review = reviews[ply - 1];
    const verdict = review?.verdict ?? null;
    const best = verdict ? toSteps(moves[ply - 1]!.before, evals[ply - 1]!.line) : [];
    if (!verdict) variation = null;

    const heading = variation ? t.betterTitle(best[0]!.san) : title(ply);
    if ($('.status').textContent !== heading) $('.status').textContent = heading;
    $('[data-score]').textContent = variation ? scoreText(ply - 1) : scoreText(ply);
    const note = $('.review-verdict');
    note.hidden = !verdict || !!variation;
    if (verdict) {
      note.innerHTML = `<b class="verdict ${verdict === 'blunder' ? 'verdict--severe' : ''}" aria-hidden="true">${SYMBOL[verdict]}</b>
        <span><strong>${verdictNames[verdict]}${verdict === 'blunder' && !kid ? ` ${clawMark()}` : ''}</strong>
        ${review!.reason ? describeReason(review!.reason) : ''}</span>`;
    }
    $('[data-better]').hidden = best.length === 0;
    if (best.length) {
      better.textContent = variation ? t.backToGame : t.showBetter(best[0]!.san);
      const first = ply - 1;
      $('.better-line').textContent = best
        .map(({ san }, n) => {
          const white = (first + n + blackFirst) % 2 === 0;
          return `${white ? `${numberOf(first + n)}. ` : n === 0 ? `${numberOf(first)}… ` : ''}${san}`;
        })
        .join(' ');
    }

    cells.forEach((button, i) => {
      if (i === ply - 1) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const list = $('.moves');
    const current = cells[ply - 1];
    // Chỉ cuộn trong danh sách, không kéo cả trang theo.
    if (!current) list.scrollTop = 0;
    else {
      const [box, item] = [list.getBoundingClientRect(), current.getBoundingClientRect()];
      if (item.top < box.top) list.scrollTop -= box.top - item.top;
      if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
    }

    chart.setCurrent(ply);
    caption(null);
    if (variation) {
      const { steps, step } = variation;
      board.update({
        fen: step ? steps[step - 1]!.fen : moves[ply - 1]!.before,
        orientation: 'w', movable: null,
        lastMove: step ? steps[step - 1]!.move : undefined,
        hint: steps[step]?.move,
      });
      setStepper(host, step, steps.length);
    } else {
      const move = moves[ply - 1];
      board.update({
        fen: move?.after ?? record.startFen,
        orientation: 'w', movable: null,
        lastMove: move && [move.from, move.to],
      });
      setStepper(host, ply, count);
    }
  }

  function goTo(next: number): void {
    variation = null;
    ply = next;
    render();
  }

  async function analyse(): Promise<void> {
    failed = false;
    const current = (analysing = new AbortController());
    renderAnalysis();
    try {
      await analyseGame(record, evals, engine, current.signal, () => {
        saveReview(saved);
        renderAnalysis();
        render();
      });
    } catch (error) {
      if (left.signal.aborted) return;
      if (!current.signal.aborted) {
        console.warn('Máy cờ gặp lỗi', error);
        failed = true;
      }
    }
    analysing = null;
    renderAnalysis();
    render();
  }

  run.addEventListener('click', () => (analysing ? analysing.abort() : void analyse()));
  better.addEventListener('click', () => {
    variation = variation ? null : { steps: toSteps(moves[ply - 1]!.before, evals[ply - 1]!.line), step: 0 };
    render();
  });
  $('.moves').addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-ply]');
    if (target) goTo(Number(target.dataset.ply));
  });
  listenStepper(host, (name) => {
    if (variation) {
      variation.step = moveStep(name, variation.step, variation.steps.length);
      render();
    } else {
      goTo(moveStep(name, ply, count));
    }
  }, left.signal);
  listenPgnForm(host, pgn, actions.open);
  const file = URL.createObjectURL(new Blob([pgn], { type: 'application/x-chess-pgn' }));
  $<HTMLAnchorElement>('[data-download]').href = file;

  renderAnalysis();
  render();
  if (evals.length === 0) void analyse();
  return () => {
    left.abort();
    analysing?.abort();
    URL.revokeObjectURL(file);
  };
}
