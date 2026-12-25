# Leo Chess

Trang web chơi cờ vua bằng tiếng Việt, chạy hoàn toàn trong trình duyệt. Không cần tài khoản, không cần máy chủ.

**Chơi ngay:** https://phuonglinh-ai.github.io/leo-chess/

- **Đấu với máy:** sáu mức độ khó, từ cho bé mới học đến Stockfish không giới hạn sức.
- **Cờ thế:** xếp quân tùy ý, nhập mã FEN, tự chơi, chơi với máy hoặc nhờ máy giải.
- **Phân tích ván:** nhập PGN, biểu đồ ưu thế, đánh dấu sai lầm kèm nước nên đi.
- **Chế độ cho bé:** gợi ý hai bước, cảnh báo quân bị tấn công, sư tử con đồng hành.

## Chạy trên máy

Cần Node.js 20.19 trở lên.

```bash
npm ci
npm run dev
```

| Lệnh | Việc làm |
|---|---|
| `npm run build` | Tạo bản công bố trong `dist/` |
| `npm test` | Kiểm thử logic |
| `npm run test:e2e` | Kiểm thử giao diện trên Chromium, Firefox, WebKit. Lần đầu cần `npx playwright install` |
| `npm run check:release` | Kiểm tra giấy phép và liên kết mã nguồn trong `dist/` |

Kiến trúc, quyết định và ghi chú kỹ thuật nằm ở [CLAUDE.md](CLAUDE.md).

## Giấy phép

Leo Chess là phần mềm tự do, phát hành theo [GNU GPL phiên bản 3](LICENSE), không kèm bảo hành.

## Ghi công

- Máy cờ: [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) © 2026 Chess.com, LLC, dựa trên [Stockfish](https://github.com/official-stockfish/Stockfish) của T. Romstad, M. Costalba, J. Kiiski, G. Linscott và các cộng sự (GPL-3.0). Mạng nơ-ron của Chris Bao (sscg13). Dùng nguyên bản, không sửa đổi.
- Luật cờ: [chess.js 1.4.0](https://github.com/jhlywa/chess.js) © Jeff Hlywa (BSD-2-Clause).
- Phông tiêu đề: [Roboto Slab](https://github.com/googlefonts/robotoslab) (Apache-2.0).

Danh sách đầy đủ ở [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Dự án độc lập, không do Stockfish, Chess.com hay tác giả các thành phần trên bảo trợ.
