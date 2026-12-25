import { leoConstellation } from '../brand/constellation';
import { lionHead } from '../brand/lion';
import { vi } from '../i18n/vi';
import { loadSettings, saveSettings } from '../storage/settings';

export interface HomeActions {
  hasGame: boolean;
  resume(): void;
  newGame(): void;
  openEditor(): void;
  openReview(): void;
}

export function showHome(host: HTMLElement, { hasGame, resume, newGame, openEditor, openReview }: HomeActions): void {
  const t = vi.home;
  host.innerHTML = `<section class="hero">
    <div class="hero-sky">${leoConstellation()}</div>
    <div class="hero-lion">${lionHead(t.lion)}</div>
    <div class="hero-copy">
      <h1>${vi.appName}</h1>
      <p>${t.intro}</p>
      <div class="actions">
        <button type="button" class="button button--primary" data-main>${hasGame ? t.resume : t.start}</button>
        ${hasGame ? `<button type="button" class="button" data-new>${t.newGame}</button>` : ''}
        <button type="button" class="button" data-editor>${t.editor}</button>
        <button type="button" class="button" data-review>${t.review}</button>
      </div>
      <label class="choice home-kid"><input type="checkbox" ${loadSettings().kid ? 'checked' : ''}>
        <span><strong>${vi.kid.toggle}</strong><small>${vi.kid.about}</small></span></label>
    </div>
  </section>`;
  host.querySelector('[data-main]')!.addEventListener('click', hasGame ? resume : newGame);
  host.querySelector<HTMLInputElement>('.home-kid input')!.addEventListener('change', (event) => {
    const kid = (event.target as HTMLInputElement).checked;
    // Chọn sẵn mức hợp với bé; vẫn đổi được trong hộp thoại ván mới.
    saveSettings(kid ? { kid, level: 'cub', color: 'w' } : { kid });
  });
  host.querySelector('[data-editor]')!.addEventListener('click', openEditor);
  host.querySelector('[data-review]')!.addEventListener('click', openReview);
  host.querySelector('[data-new]')?.addEventListener('click', newGame);
}
