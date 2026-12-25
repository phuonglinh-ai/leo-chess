import { leoConstellation } from '../brand/constellation';
import { vi } from '../i18n/vi';

const ENGINE_SOURCE = 'https://github.com/nmrugg/stockfish.js/tree/v19.0.2';
/** Bản fork để liên kết không mất khi kho gốc thay đổi. */
const ENGINE_BACKUP = 'https://github.com/phuonglinh-ai/stockfish.js/tree/v19.0.2';
const link = (url: string, text: string) => `<a href="${url}">${text}</a>`;

/** Trang Giới thiệu và giấy phép. Các file trong licenses/ do scripts/copy-assets.mjs chép vào. */
export function showAbout(host: HTMLElement): void {
  const t = vi.about;
  const credit = (name: string, by: string, links: string[]) =>
    `<li><strong>${name}</strong><span>${by}</span><span class="links">${links.join('')}</span></li>`;
  host.innerHTML = `<section class="narrow about">
    <div class="about-sky">${leoConstellation()}</div>
    <h1 class="status">${t.title}</h1>
    <p>${t.intro}</p>
    <p>${t.privacy}</p>

    <h2 class="panel-title">${t.licenseTitle}</h2>
    <p>${t.license}</p>
    <p class="links">
      ${__SOURCE_URL__ ? link(__SOURCE_URL__, t.projectSource) : `<span class="muted">${t.localBuild}</span>`}
      ${link('./licenses/leo-chess-GPL-3.0.txt', t.fullLicense)}
      ${link('./licenses/THIRD_PARTY_NOTICES.txt', t.notices)}
    </p>

    <h2 class="panel-title">${t.creditsTitle}</h2>
    <ul class="credits">
      ${credit('Stockfish.js 19.0.2', t.stockfish, [
        link(ENGINE_SOURCE, t.engineSource), link(ENGINE_BACKUP, t.engineBackup), link('./licenses/stockfish-GPL-3.0.txt', 'GPL-3.0')])}
      ${credit('chess.js 1.4.0', t.chessjs, [
        link('https://github.com/jhlywa/chess.js', t.source), link('./licenses/chess.js-BSD-2-Clause.txt', 'BSD-2-Clause')])}
      ${credit('Roboto Slab', t.font, [
        link('https://github.com/googlefonts/robotoslab', t.source), link('./licenses/roboto-slab-Apache-2.0.txt', 'Apache-2.0')])}
    </ul>
    <p class="muted">${t.artwork}</p>
    <p class="muted">${t.noEndorsement}</p>
  </section>`;
}
