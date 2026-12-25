import '@fontsource-variable/roboto-slab';
import './styles/tokens.css';
import './styles/base.css';
import './board/board.css';
import './styles/app.css';
import { leoGlyph } from './brand/lion';
import { createBrowserEngine } from './engine/engine';
import { Match } from './game/match';
import { isPlayable } from './game/position';
import type { GameRecord } from './game/record';
import { vi } from './i18n/vi';
import { showAbout } from './screens/about';
import { askNewGame, confirmDialog } from './screens/dialogs';
import { showEditor } from './screens/editor';
import { showHome } from './screens/home';
import { showPlay } from './screens/play';
import { showReview } from './screens/review';
import { showSolve } from './screens/solve';
import { loadDraft, saveDraft } from './storage/positions';
import { saveReview } from './storage/review';
import { loadSettings, saveSettings, type Settings } from './storage/settings';
import { load } from './storage/storage';

const PLAY = '#dau-voi-may';
const EDITOR = '#co-the';
const SOLVE = '#giai-the-co';
const REVIEW = '#phan-tich';
const ABOUT = '#gioi-thieu';
const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<header class="topbar">
    <a class="brand" href="#">${leoGlyph()}${vi.appName}</a>
    <div class="segmented" role="group" aria-label="${vi.theme.label}">
      <button type="button" data-theme-choice="dark">${vi.theme.dark}</button>
      <button type="button" data-theme-choice="light">${vi.theme.light}</button>
    </div>
  </header>
  <main></main>
  <footer><a href="${ABOUT}">${vi.about.title}</a></footer>`;
const main = app.querySelector('main')!;

const themeButtons = app.querySelectorAll<HTMLButtonElement>('[data-theme-choice]');
function applyTheme(theme: Settings['theme']): void {
  document.documentElement.dataset.theme = theme;
  themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === theme)));
}
themeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    const theme = b.dataset.themeChoice as Settings['theme'];
    applyTheme(theme);
    saveSettings({ theme });
  }),
);
applyTheme(loadSettings().theme);

const engine = createBrowserEngine();
let match = Match.restore(load('match'));
let leave = () => {};

const isOngoing = () => !!match && !match.result && match.moves.length > 0;

function go(route: string): void {
  if (location.hash === route) render();
  else location.hash = route;
}

/** Đấu với máy, từ thế ban đầu hoặc từ một thế cờ riêng. */
async function newGame(startFen?: string): Promise<void> {
  const choice = await askNewGame(isOngoing(), startFen && vi.setup.fromPosition);
  if (!choice) return;
  match = new Match(choice.player, choice.level, startFen);
  go(PLAY);
}

async function playBoth(startFen: string): Promise<void> {
  const t = vi.replaceDialog;
  if (isOngoing() && !(await confirmDialog(t.title, t.confirm, t.cancel))) return;
  match = new Match('both', loadSettings().level, startFen);
  go(PLAY);
}

/** Ván vừa chơi, đổi sang dạng để xem lại. */
function lastGame(): GameRecord | null {
  if (!match || match.moves.length === 0 || !(match.result || match.player === 'both')) return null;
  const { result, player } = match;
  const engineName = vi.levels[match.level].name;
  return {
    startFen: match.startFen,
    moves: match.moves,
    names: {
      w: player === 'b' ? engineName : vi.review.you,
      b: player === 'w' ? engineName : vi.review.you,
    },
    result: !result ? '*' : 'winner' in result ? (result.winner === 'w' ? '1-0' : '0-1') : '1/2-1/2',
  };
}

function openReview(record: GameRecord, firstOfMany = false): void {
  saveReview({ record, evals: [], firstOfMany });
  go(REVIEW);
}

function render(): void {
  leave();
  leave = () => {};
  const draft = loadDraft();
  if (location.hash === PLAY && match) {
    leave = showPlay(main, match, engine, {
      newGame: () => void newGame(),
      analyse: () => openReview(lastGame()!),
      editPosition: (fen) => {
        saveDraft(fen);
        go(EDITOR);
      },
    });
  } else if (location.hash === ABOUT) {
    showAbout(main);
  } else if (location.hash === REVIEW) {
    leave = showReview(main, engine, { open: openReview, lastGame: lastGame() });
  } else if (location.hash === SOLVE && draft && isPlayable(draft)) {
    leave = showSolve(main, draft, engine, () => go(EDITOR));
  } else if (location.hash === EDITOR || location.hash === SOLVE) {
    leave = showEditor(main, {
      solve: () => go(SOLVE),
      playEngine: (fen) => void newGame(fen),
      playBoth: (fen) => void playBoth(fen),
    });
  } else {
    showHome(main, {
      hasGame: !!match && !match.result,
      resume: () => go(PLAY),
      newGame: () => void newGame(),
      openEditor: () => go(EDITOR),
      openReview: () => go(REVIEW),
    });
  }
}
window.addEventListener('hashchange', () => {
  render();
  scrollTo(0, 0);
});
render();
