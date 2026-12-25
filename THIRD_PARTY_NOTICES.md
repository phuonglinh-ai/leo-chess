# Thành phần bên thứ ba

## Phân phối cùng trang web

| Thành phần | Phiên bản | Tác giả | Giấy phép | Nguồn |
|---|---|---|---|---|
| Stockfish.js (`stockfish-19-lite-single`) | 19.0.2 | © 2026 Chess.com, LLC; dựa trên Stockfish © T. Romstad, M. Costalba, J. Kiiski, G. Linscott và các cộng sự | GPL-3.0 | https://github.com/nmrugg/stockfish.js/tree/v19.0.2 (bản lưu: https://github.com/phuonglinh-ai/stockfish.js/tree/v19.0.2) |
| Mạng nơ-ron trong Stockfish.js | `nn-61e7af4bb97d` | Chris Bao (sscg13) | Theo gói Stockfish.js | https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d |
| chess.js | 1.4.0 | Jeff Hlywa | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| Phông Roboto Slab (`@fontsource-variable/roboto-slab`) | 5.3.1 | The Roboto Slab Project Authors | Apache-2.0 | https://github.com/googlefonts/robotoslab |

Stockfish.js được dùng nguyên bản, không sửa đổi. Toàn văn giấy phép nằm ở `licenses/` trong bản build
(`scripts/copy-assets.mjs` chép từ gói npm).

## Hình tự vẽ

Đầu sư tử, sư tử con, ký hiệu cung Sư tử, vết cào, chòm sao Leo và bộ quân cờ được vẽ riêng cho dự án,
phát hành theo giấy phép của dự án (GPL-3.0).

## Chỉ dùng khi phát triển, không phân phối

| Thành phần | Phiên bản | Giấy phép |
|---|---|---|
| Vite | 8.4.6 | MIT |
| TypeScript | 7.1.2 | Apache-2.0 |
| Vitest | 4.1.12 | MIT |
| Playwright (`@playwright/test`) | 1.66.1 | Apache-2.0 |
| @types/node | 20.19.43 | MIT |
