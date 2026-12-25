import type { Color } from 'chess.js';
import { pieceSvg } from '../board/pieces';
import { LEVEL_IDS, type LevelId } from '../game/levels';
import { vi } from '../i18n/vi';
import { loadSettings, saveSettings, type ColorChoice } from '../storage/settings';

/** Mở hộp thoại, chờ người dùng chọn. Trả về value của nút đã bấm; chuỗi rỗng nếu đóng lại. */
function open(html: string, signal?: AbortSignal): Promise<{ value: string; form: FormData }> {
  const dialog = document.createElement('dialog');
  dialog.className = 'dialog';
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = `<form method="dialog">${html}</form>`;
  document.body.append(dialog);
  dialog.showModal();
  const close = () => dialog.close('');
  signal?.addEventListener('abort', close, { once: true });
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const form = new FormData(dialog.querySelector('form')!);
      signal?.removeEventListener('abort', close);
      dialog.remove();
      resolve({ value: dialog.returnValue, form });
    });
  });
}

export interface NewGame {
  player: Color;
  level: LevelId;
}

export async function askNewGame(replacesCurrent: boolean, title: string = vi.setup.title): Promise<NewGame | null> {
  const last = loadSettings();
  const t = vi.setup;
  const checked = (on: boolean) => (on ? 'checked' : '');
  const colors = (['w', 'b', 'random'] as const).map(
    (id) => `<label class="choice"><input type="radio" name="color" value="${id}" ${checked(last.color === id)}>${t.colors[id]}</label>`,
  );
  const levels = LEVEL_IDS.map(
    (id) => `<label class="choice"><input type="radio" name="level" value="${id}" ${checked(last.level === id)}>
      <span><strong>${vi.levels[id].name}</strong><small>${vi.levels[id].about}</small></span></label>`,
  );
  const { value, form } = await open(`<h2 id="dialog-title">${title}</h2>
    ${replacesCurrent ? `<p class="muted">${t.replaces}</p>` : ''}
    <fieldset class="choices--row"><legend>${t.color}</legend>${colors.join('')}</fieldset>
    <fieldset><legend>${t.level}</legend>${levels.join('')}</fieldset>
    <div class="actions">
      <button class="button button--primary" value="start">${t.start}</button>
      <button class="button" value="">${t.cancel}</button>
    </div>`);
  if (value !== 'start') return null;
  const color = form.get('color') as ColorChoice;
  const level = form.get('level') as LevelId;
  saveSettings({ color, level });
  return { level, player: color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color };
}

export async function askPromotion(color: Color, signal: AbortSignal): Promise<string | null> {
  const buttons = (['q', 'r', 'b', 'n'] as const).map(
    (type) => `<button value="${type}">${pieceSvg(color, type)}${vi.board.pieces[type]}</button>`,
  );
  const { value } = await open(`<h2 id="dialog-title">${vi.promotion.title}</h2>
    <div class="promotion">${buttons.join('')}</div>
    <button class="button" value="">${vi.promotion.cancel}</button>`, signal);
  return value || null;
}

export async function confirmDialog(
  title: string, confirm: string, cancel: string, signal?: AbortSignal,
): Promise<boolean> {
  const { value } = await open(`<h2 id="dialog-title">${title}</h2>
    <div class="actions">
      <button class="button" value="">${cancel}</button>
      <button class="button" value="yes">${confirm}</button>
    </div>`, signal);
  return value === 'yes';
}
