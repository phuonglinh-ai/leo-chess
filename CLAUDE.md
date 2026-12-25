# CLAUDE.md: Game cờ vua trên web

File này là đầu bài và hướng dẫn làm việc cho Claude Code. Đọc hết trước khi viết mã.

Trạng thái: **đang ở Giai đoạn 5.** Trang chính thức https://phuonglinh-ai.github.io/leo-chess/ đã mở từ 2026-12-25, mã nguồn ở https://github.com/phuonglinh-ai/leo-chess. Còn lại: kết nối Vercel để xem trước, phải hỏi người dùng trước. Mọi thay đổi vào `main` sẽ tự công bố sau khi kiểm thử đạt.

## 1. Mục tiêu

Trang web chơi cờ vua bằng tiếng Việt, chạy hoàn toàn trong trình duyệt.

Người dùng:
- **Người chơi khá, giỏi:** cần máy mạnh và phân tích ván đáng tin.
- **Trẻ nhỏ trong gia đình:** cần máy đánh dễ, có gợi ý và cảnh báo.

Ràng buộc bắt buộc:
- **Không dùng API key hay mô hình AI ngôn ngữ nào.** Máy cờ là Stockfish chạy trong trình duyệt.
- **Không cần máy chủ** ở các giai đoạn 0 đến 4.
- **Thiết lập được cờ thế** và chơi hoặc giải thế cờ đó. Đây là yêu cầu gốc của dự án.

## 2. Yêu cầu chức năng

### 2.1. Đấu với máy
- Chọn màu quân (trắng, đen, ngẫu nhiên) và mức độ khó.
- Đi quân bằng kéo thả và bằng chạm hai lần (chọn quân, chọn ô).
- Phong cấp có hộp chọn quân. Hỗ trợ nhập thành, bắt tốt qua đường.
- Nhận biết kết thúc ván: chiếu hết, hết nước đi, lặp thế 3 lần, luật 50 nước, không đủ quân.
- Đi lại nước (lùi cả nước của máy), lật bàn cờ, xin thua, ván mới.
- Danh sách nước đi, tô sáng nước cuối và vua đang bị chiếu.

### 2.2. Cờ thế
- Kéo thả quân từ khay lên bàn cờ, xóa từng quân, xóa hết, về thế ban đầu.
- Chọn bên đi trước và quyền nhập thành.
- Nhập và sao chép mã FEN.
- Kiểm tra tính hợp lệ theo mục 5.2 và báo lỗi bằng tiếng Việt dễ hiểu.
- Từ một thế cờ hợp lệ có ba lựa chọn:
  1. **Tự chơi:** một người đi cả hai bên.
  2. **Chơi với máy:** chọn bên và mức độ khó.
  3. **Nhờ máy giải:** hiện nước tốt nhất, chuỗi nước tiếp theo, số nước đến chiếu hết nếu tìm thấy. Cho phép tìm lâu hơn, dừng, và tua từng nước của lời giải.
- Lưu thế cờ kèm tên vào bộ sưu tập.

### 2.3. Xem lại và phân tích
- Tua ván: về đầu, lùi, tiến, đến cuối; dùng được phím mũi tên.
- Phân tích ván vừa chơi hoặc ván dán vào dạng PGN, gồm cả PGN bắt đầu từ thế cờ riêng.
- Biểu đồ ưu thế; bấm vào biểu đồ để nhảy đến nước tương ứng.
- Đánh dấu nước *thiếu chính xác*, *sai lầm*, *sai lầm nghiêm trọng*, kèm nước nên đi và chuỗi nước tiếp theo.
- Lời giải thích lấy từ **quy tắc viết sẵn** cho lỗi nhận ra được chắc chắn: để mất quân, bỏ lỡ chiếu hết, để bị chiếu hết. Không chắc thì chỉ hiện nước tốt hơn, không đoán lý do.

### 2.4. Chế độ cho bé (bật/tắt)
- Hiện các ô quân có thể đến.
- Cảnh báo khi quân của bé đang bị tấn công mà không được bảo vệ đủ.
- Gợi ý hai bước: lần đầu chỉ quân nên đi, lần sau chỉ ô đến.
- Máy đánh yếu theo mục 5.4.
- Lời nhắn ngắn, tích cực; không dùng từ gây nản.

### 2.5. Ngoài phạm vi
Không làm nếu chưa được yêu cầu: chơi online hai người, tài khoản, đồng bộ thiết bị, đồng hồ thi đấu, biến thể cờ, quảng cáo, theo dõi người dùng.

## 3. Quyết định đã có

| Nội dung | Quyết định | Ai chốt |
|---|---|---|
| Máy cờ | Stockfish | Người dùng |
| Nơi chạy lâu dài | GitHub Pages kết hợp Vercel | Người dùng |
| Phong cách giao diện | Lấy cảm hứng từ cung Sư tử (Leo): mạnh mẽ, cá tính, dứt khoát. Xem mục 10 | Người dùng |
| Lưu dữ liệu | Trên trình duyệt, không đồng bộ | **Tạm định**, người dùng chưa xác nhận |
| Đồng hồ thi đấu | Chưa làm | **Tạm định**, người dùng chưa xác nhận |
| Công nghệ giao diện | Vite + TypeScript, không dùng framework | Đề xuất |
| Giấy phép dự án | GPL-3.0 | Đề xuất, xem mục 7 |

Không tự đổi các quyết định do người dùng chốt. Với mục tạm định và đề xuất, cứ làm theo; hỏi lại trước khi đổi.

## 4. Kiến trúc

| Phần | Lựa chọn |
|---|---|
| Máy cờ | npm `stockfish@19.0.2`, bản `stockfish-19-lite-single` |
| Luật cờ, FEN, PGN | npm `chess.js@1.4.0` |
| Bàn cờ | Tự viết bằng HTML, CSS, SVG |
| Kiểm thử | Vitest (logic), Playwright (giao diện) |

Khóa đúng phiên bản trong `package.json`, không dùng `^` cho hai thư viện đầu.

```
public/engine/       2 file Stockfish (.js, .wasm), do script chép vào
public/licenses/     Toàn văn giấy phép bên thứ ba
scripts/             Script chép engine và giấy phép từ node_modules; máy chủ tĩnh giả lập GitHub Pages
src/engine/          Giao tiếp Stockfish: worker, hàng đợi lệnh, đọc kết quả UCI
src/game/            Trạng thái ván, kiểm tra thế cờ, phân tích, mức độ khó
src/board/           Hiển thị bàn cờ, bộ quân SVG và thao tác quân
src/brand/           Hình tự vẽ: đầu sư tử, sư tử con, ký hiệu cung Sư tử, vết cào, chòm sao Leo
src/design/          Trang mẫu giao diện (design.html), chỉ chạy với npm run dev, không vào bản build
src/screens/         Mở đầu, Chơi (với máy hoặc tự chơi), Xếp thế cờ, Giải thế cờ, Phân tích, Giới thiệu, hộp thoại
src/storage/         Đọc ghi localStorage
src/i18n/vi.ts       Toàn bộ chữ hiển thị
src/styles/          Biến giao diện (tokens.css) và kiểu dáng
tests/
```

Nguyên tắc:
- `src/game/` và phần đọc UCI không đụng tới DOM, để kiểm thử được.
- Chỉ `src/engine/` được nói chuyện với Stockfish.
- Dùng đường dẫn tương đối (`base: './'` trong Vite) để cùng một bản build chạy được ở cả thư mục con của GitHub Pages lẫn gốc tên miền Vercel.
- Dữ liệu lưu có số phiên bản cấu trúc. Bọc mọi thao tác `localStorage` trong try/catch.

## 5. Ghi chú kỹ thuật

Mục ghi **[đã đo]** là kết quả chạy thật bằng Node.js với đúng hai phiên bản ở mục 4. Trong trình duyệt (Chromium, Firefox, WebKit qua Playwright trên máy tính) `go depth 12` từ thế ban đầu mất khoảng 0,2 giây, tính cả khởi động; máy dừng khoảng 20 ms sau lệnh `stop` (Chromium, Firefox). **Chưa thử trên điện thoại thật.**

### 5.1. Stockfish
- Chọn bản **lite-single**: file `.wasm` 1,85 MB, `.js` 28 KB. Bản đầy đủ khoảng 99 MB, quá nặng.
- Bản đa luồng cần header COOP/COEP. GitHub Pages không cho đặt header riêng, nên không dùng bản đa luồng.
- Gói npm giải nén khoảng 205 MB. **Không** đưa `node_modules` hay cả gói lên web; chỉ chép 2 file cần dùng.
- Hai file `.js` và `.wasm` phải cùng thư mục, cùng tên gốc. Chạy bằng `new Worker(...)`.
- **[đã đo]** Từ thế ban đầu: độ sâu 12 mất khoảng 0,2 giây, độ sâu 16 với `MultiPV 3` khoảng 0,6 giây (tính cả khởi động). Điện thoại sẽ chậm hơn.
- **[đã đo]** `UCI_Elo` nhận từ **1320 đến 3190**; `Skill Level` từ 0 đến 20.
- **[đã đo]** Thế đã chiếu hết trả về `bestmove (none)`. Phải xử lý trường hợp này.
- Điểm `score cp` và `score mate` tính theo **bên đến lượt đi**. Đổi về góc nhìn của Trắng ở một chỗ duy nhất.
- Gửi `position fen <thế gốc> moves ...` với đủ nước đã đi, để máy nhận ra lặp thế.
- Khi đổi thế cờ lúc máy đang tính: gửi `stop`, chờ `bestmove` của lượt cũ, bỏ kết quả đó rồi mới gửi lệnh mới. Gắn mã cho từng yêu cầu để không nhận nhầm.

### 5.2. Kiểm tra thế cờ
**[đã đo] Thế cờ sai làm Stockfish dừng hẳn**, và `chess.js` **không** bắt được hết. Phải tự kiểm tra trước khi gửi thế cờ cho máy:

| Trường hợp | chess.js 1.4.0 | Phải tự kiểm tra |
|---|---|---|
| Thiếu vua | Báo lỗi | Không |
| Tốt ở hàng 1 hoặc 8 | Báo lỗi | Không |
| Bên **không** đến lượt đang bị chiếu | **Cho qua**; Stockfish dừng | **Có** |
| Hai vua đứng cạnh nhau | **Cho qua** | **Có** |
| Quyền nhập thành khi vua hoặc xe không ở vị trí gốc | **Cho qua** | **Có**, tự bỏ quyền này |
| Hơn 8 tốt hoặc hơn 16 quân một bên | **Cho qua** | **Có** |
| Số quân phong cấp nhiều hơn số tốt đã mất (ví dụ 2 hậu mà vẫn đủ 8 tốt) | **Cho qua**; Stockfish dừng | **Có** |

**[đã đo]** Hơn 10.000 thế cờ ngẫu nhiên qua được `findProblems` (`src/game/position.ts`) đều không làm Stockfish 19.0.2 dừng (chạy bằng Node.js). Khi nâng phiên bản Stockfish phải thử lại, vì luật chặn nằm trong máy cờ.

Thế đã chiếu hết hoặc hết nước đi: báo cho người dùng, không gửi cho máy.

Nếu Stockfish vẫn dừng, tự tạo lại worker và báo lỗi, không để giao diện treo.

### 5.3. Giải cờ thế
- Dùng `go mate N` khi người dùng nêu số nước; nếu không thì phân tích với `MultiPV` và giới hạn thời gian.
- **[đã đo]** `kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1` với `go mate 2` ra `a1a6`, chiếu hết sau 2 nước, khoảng 0,5 giây. Dùng làm ca kiểm thử.
- Không tìm thấy chiếu hết trong thời gian cho phép **không** có nghĩa là không có. Viết "Chưa tìm thấy trong N giây", không viết "Không có lời giải".

### 5.4. Mức độ khó
- Từ 1320 trở lên: `UCI_LimitStrength` và `UCI_Elo`. Mức cao nhất: tắt giới hạn.
- Dưới 1320 (cho bé): Stockfish không hỗ trợ sẵn. Lấy nhiều phương án bằng `MultiPV` ở độ sâu thấp, rồi chọn ngẫu nhiên có trọng số, mức càng dễ càng hay chọn nước kém.
- Các mức đang có, khai báo ở `src/game/levels.ts`: Sư tử con và Sư tử tập săn (tự chế, dễ), Sư tử trẻ (1320), Thợ săn (1700), Thủ lĩnh (2200), Chúa sơn lâm (không giới hạn).
- **[đã đo]** Tự đấu bằng Node.js: Sư tử con thua 29/29 ván trước mức 1320. Sư tử tập săn thắng 1, thua 4 trước mức 1320, và không thua ván nào trước Sư tử con (7 thắng, 7 ván chưa ngã ngũ sau 240 nước). Đổi `depth` hoặc `tolerance` thì phải đo lại.
- Đặt tên mức bằng chữ, không ghi số Elo cho các mức tự chế.

### 5.5. Phân loại nước đi
- Quy điểm sang tỉ lệ thắng, vì mất 1 điểm khi đang cân bằng nặng hơn nhiều so với khi đã thắng rõ. Công thức khởi đầu, `cp` theo góc nhìn bên vừa đi:
  `thang = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`
- Ngưỡng khởi đầu theo mức giảm tỉ lệ thắng: từ 5 điểm % là *thiếu chính xác*, từ 10 là *sai lầm*, từ 15 là *sai lầm nghiêm trọng*. Đây là giá trị để tinh chỉnh, đặt thành hằng số.
- Đi đúng nước tốt nhất thì không bao giờ bị đánh dấu lỗi.
- Xử lý riêng điểm `mate`: bỏ lỡ chiếu hết hoặc để bị chiếu hết là *sai lầm nghiêm trọng* nếu thế không có chiếu hết nằm trong 700 cp, là *sai lầm* nếu trong 1000 cp; xa hơn thì tính như thường.
- Phân tích ván chạy ở độ sâu 16, tối đa 1,5 giây mỗi thế (`src/game/analysis.ts`). **[đã đo]** Với một ván 33 nước (tính từng bên), độ sâu 14, 16, 18, 20 mất khoảng 2, 7, 14, 30 giây trên máy tính; độ sâu 14 bỏ sót một đòn thí hậu chiếu hết sau 2 nước, độ sâu 16 cũng có lúc bỏ sót. Vì vậy khi điểm hai thế liền nhau mâu thuẫn, thế trước được tính lại sâu hơn (hàm `contradicts`).
- `chess.js` nhận cả PGN có thế bắt đầu sai, nên `src/game/record.ts` kiểm tra lại bằng `findProblems` trước khi gửi cho máy.

## 6. Triển khai

- **GitHub Pages là bản chính thức**, triển khai bằng GitHub Actions khi gộp vào `main`, sau khi kiểm thử đạt.
- **Vercel dùng để xem trước** từng nhánh hoặc pull request. Sau này nếu cần đồng bộ hay chơi online thì thêm phần máy chủ ở đây.
- Chỉ công bố **một** địa chỉ chính thức. `localStorage` tách riêng theo tên miền, nên người chơi ở hai địa chỉ sẽ thấy hai bộ dữ liệu khác nhau.
- Gói Vercel Hobby chỉ dành cho mục đích cá nhân, phi thương mại. Nếu dự án có thu tiền hoặc quảng cáo, phải dùng gói trả phí. Xem https://vercel.com/docs/limits/fair-use-guidelines
- Không có khóa bí mật nào ở các giai đoạn hiện tại. Liên kết mã nguồn ở trang Giới thiệu lấy từ biến có sẵn của GitHub Actions và Vercel (`vite.config.ts`).
- Cấu hình: `.github/workflows/ci.yml` (kiểm thử mọi pull request, công bố khi vào `main`), `vercel.json` (tắt triển khai nhánh `main` để chỉ có một địa chỉ chính thức). GitHub Actions đã chạy thật, mất khoảng 4 phút; phần Vercel **chưa chạy thật lần nào**.
- `npm run check:release` chặn công bố nếu thiếu giấy phép, máy cờ khác bản gốc, thiếu ghi nguồn hoặc thiếu liên kết mã nguồn.

Hỏi người dùng trước khi: tạo kho GitHub, đẩy mã lên, chuyển kho sang công khai, kết nối Vercel, phát hành.

## 7. Giấy phép và ghi nguồn

Đây là cách làm thận trọng, không phải tư vấn pháp lý.

### 7.1. Các thành phần

| Thành phần | Giấy phép | Việc phải làm |
|---|---|---|
| Stockfish.js 19.0.2 (Chess.com, LLC; dựa trên Stockfish) | GPL-3.0 | Kèm giấy phép, giữ thông báo bản quyền, cung cấp mã nguồn đúng phiên bản |
| Mạng nơ-ron đi kèm (Chris Bao, sscg13) | Theo gói Stockfish.js | Ghi công |
| chess.js 1.4.0 (Jeff Hlywa) | BSD-2-Clause | Kèm thông báo bản quyền và giấy phép |
| Phông Roboto Slab 5.3.1 (Fontsource) | Apache-2.0 | Kèm giấy phép |
| Bộ hình quân cờ | Tự vẽ, theo giấy phép dự án | Đã được duyệt |

### 7.2. Giấy phép của dự án
- Phát hành toàn bộ dự án theo **GPL-3.0** và để kho mã **công khai** từ lúc trang web được công bố. Đây là cách ít rủi ro nhất khi phân phối kèm Stockfish.
- Hệ quả: người khác được quyền dùng, sửa và phát hành lại mã của dự án theo cùng giấy phép. GPL không cấm thu tiền, nhưng không thể đóng mã phần thuộc phạm vi GPL.
- Nếu người dùng muốn đóng mã hoặc kinh doanh: **dừng lại và báo**, vì cần xem lại cách dùng Stockfish và hỏi luật sư.

### 7.3. Việc bắt buộc trước khi công bố
- [x] `LICENSE`: toàn văn GPL-3.0. gnu.org không kết nối được lúc làm, nên lấy từ `/usr/share/common-licenses/GPL-3` của Ubuntu; nội dung trùng với bản trên choosealicense.com.
- [x] `THIRD_PARTY_NOTICES.md`: tên, phiên bản, tác giả, giấy phép, địa chỉ nguồn của từng thành phần, kể cả phông chữ, âm thanh, hình ảnh.
- [x] `public/licenses/`: toàn văn từng giấy phép (`Copying.txt` của Stockfish, `LICENSE` của chess.js...).
- [x] Giữ nguyên phần chú thích bản quyền ở đầu file `.js` của Stockfish; không nén lại file này.
- [x] Mã nguồn Stockfish.js **đúng phiên bản 19.0.2**: xác nhận tag tương ứng tại https://github.com/nmrugg/stockfish.js, rồi fork hoặc lưu một bản để liên kết không mất khi kho gốc thay đổi. (Đã xác nhận tag `v19.0.2`; hai file máy cờ trùng từng byte với bản phát hành đó. Bản fork: https://github.com/phuonglinh-ai/stockfish.js/tree/v19.0.2)
- [x] Ghi rõ có sửa Stockfish hay không. Mặc định: không sửa.
- [x] Trang **Giới thiệu và giấy phép** trong ứng dụng, mở được từ mọi màn hình, gồm: ghi công, giấy phép, liên kết mã nguồn dự án và mã nguồn Stockfish.js, câu miễn trừ bảo hành.
- [x] `README.md` có mục Giấy phép và Ghi công.

Mẫu cho trang Giới thiệu:

> Phần mềm tự do, phát hành theo giấy phép GNU GPL phiên bản 3, không kèm bảo hành. Máy cờ: Stockfish.js 19.0.2 © Chess.com, LLC, dựa trên Stockfish của T. Romstad, M. Costalba, J. Kiiski, G. Linscott và các cộng sự (GPL-3.0). Luật cờ: chess.js © Jeff Hlywa (BSD-2-Clause). [Mã nguồn dự án] · [Mã nguồn Stockfish.js] · [Toàn văn giấy phép]

Không dùng tên hay logo Stockfish, Chess.com, Lichess theo cách khiến người xem tưởng họ bảo trợ dự án.

### 7.4. Hình quân cờ
- Phong cách theo mục 10.5. Chọn một trong hai: tự vẽ SVG, hoặc dùng bộ có giấy phép rõ ràng và tương thích GPL-3.0.
- Bộ Cburnett trên Wikimedia Commons là ứng viên tốt. Mở trang của từng file để xác nhận giấy phép trước khi dùng, rồi ghi tác giả và giấy phép đã chọn.
- Không lấy hình từ Chess.com hay nguồn không ghi giấy phép.

### 7.5. Quy tắc khi thêm thư viện
Kiểm tra giấy phép trước khi cài. Chấp nhận: MIT, BSD, ISC, Apache-2.0, GPL-3.0. Loại khác thì hỏi người dùng. Cập nhật `THIRD_PARTY_NOTICES.md` trong cùng commit.

## 8. Việc cần làm

Làm lần lượt. Hết mỗi giai đoạn thì dừng, báo kết quả và chờ người dùng duyệt.

### Giai đoạn 0: Thử kỹ thuật
- [x] Khởi tạo Vite + TypeScript, Vitest, Playwright; script chép engine và giấy phép.
- [x] Trang thử: tải Stockfish trong Worker, gửi `go depth 12`, hiện `bestmove`.
- [x] Chạy thử bản build ở thư mục con, giả lập GitHub Pages.

**Đạt khi:** Stockfish trả nước đi trên Chromium, Firefox và WebKit (qua Playwright), không có lỗi console.

### Giai đoạn 1: Bàn cờ và đấu với máy
- [x] Trước khi làm giao diện: dựng một trang mẫu theo mục 10 gồm logo sư tử, bảng màu, phông chữ, nút, bàn cờ có đủ quân và tín hiệu, ở nền tối và sáng. **Dừng lại chờ người dùng duyệt.** (Đã duyệt.)
- [x] Bàn cờ, đi quân, phong cấp, danh sách nước đi.
- [x] Lớp giao tiếp Stockfish có hàng đợi và tự khôi phục.
- [x] Các mức độ khó từ 1320 trở lên, đi lại nước, kết thúc ván.
- [x] Tự lưu ván đang chơi.

**Đạt khi:** chơi trọn một ván trên máy tính và màn hình rộng 360px; tải lại trang không mất ván.

### Giai đoạn 2: Cờ thế
- [x] Trình thiết lập thế cờ, nhập và xuất FEN.
- [x] Kiểm tra thế cờ đủ các trường hợp ở mục 5.2.
- [x] Tự chơi, chơi với máy, nhờ máy giải.
- [x] Bộ sưu tập thế cờ.

**Đạt khi:** mọi dòng trong bảng 5.2 có ca kiểm thử; bài mẫu 5.3 giải đúng; không thế cờ nào làm treo ứng dụng.

### Giai đoạn 3: Phân tích ván
- [x] Tua ván, nhập và xuất PGN.
- [x] Phân tích toàn ván có thanh tiến độ và nút dừng.
- [x] Biểu đồ, phân loại nước đi, nước nên đi, lời giải thích theo quy tắc.

**Đạt khi:** một ván mẫu có lỗi biết trước được đánh dấu đúng ở cả hai bên Trắng và Đen.

### Giai đoạn 4: Chế độ cho bé
- [x] Các mức dễ dưới 1320, gợi ý hai bước, cảnh báo quân bị tấn công.
- [x] Nhân vật sư tử con theo mục 10.6.

**Đạt khi:** máy ở mức dễ nhất thua phần lớn số ván khi tự đấu với mức 1320.

### Giai đoạn 5: Công bố
- [x] Xong toàn bộ danh sách ở mục 7.3.
- [x] GitHub Actions lên GitHub Pages.
- [ ] Vercel cho bản xem trước.
- [x] Kiểm tra bản chính thức: máy cờ chạy, các liên kết giấy phép và mã nguồn mở được.

Không công bố khi mục 7.3 còn việc chưa xong.

## 9. Quy ước làm việc

- Trả lời người dùng và viết chữ trên giao diện bằng **tiếng Việt**. Tên biến, hàm, file bằng tiếng Anh.
- Thuật ngữ: vua, hậu, xe, tượng, mã, tốt; chiếu, chiếu hết, nhập thành, phong cấp, bắt tốt qua đường; hết nước đi (hòa).
- Giao diện: dùng được từ bề rộng 360px, vùng chạm tối thiểu 44px, đi quân được bằng bàn phím, không chỉ dùng màu để phân biệt trạng thái, có giao diện sáng và tối. Phong cách theo mục 10.
- Mỗi thay đổi logic có ca kiểm thử đi kèm. Chạy kiểm thử và build trước khi báo xong.
- Báo đúng thực tế: phần nào chưa thử thì nói chưa thử.
- Khi cấu trúc, lệnh chạy hoặc quyết định thay đổi, cập nhật file này trong cùng commit.

Lệnh: `npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run test:e2e` (tự build trước), `npm run check:release`.

- `public/engine/` và `public/licenses/` do `npm run assets` tạo ra (tự chạy trước `dev` và `build`), không đưa vào git.
- Kiểm thử giao diện chạy cùng một bản `dist/` ở hai địa chỉ: thư mục con `/leo-chess/` và gốc `/`.
- Giữ Vitest ở bản 4 khi còn dùng Node 20; Vitest 5 cần Node 22 trở lên.
- Lần đầu chạy kiểm thử giao diện: `npx playwright install`. WebKit trên Ubuntu 24.04 cần thêm `sudo apt-get install libavif16`.

## 10. Định hướng giao diện: Cung Sư tử

Yêu cầu của người dùng: lấy **cung Sư tử (Leo)** trong 12 cung hoàng đạo làm gốc để chọn hình ảnh, biểu tượng, màu sắc; thể hiện sự **mạnh mẽ, cá tính, dứt khoát**. Trang mẫu dựng theo phần dưới đây đã được người dùng duyệt.

### 10.1. Chất liệu
Leo gắn với nguyên tố Lửa, Mặt Trời, và chòm sao có ngôi sao sáng nhất là Regulus.

| Chất liệu | Dùng ở đâu |
|---|---|
| Đầu sư tử, bờm như tia Mặt Trời | Logo, biểu tượng ứng dụng, hình chính ở màn hình mở đầu |
| Ký hiệu cung Sư tử ♌ | Dấu nhỏ ở nút, đầu trang. Vẽ bằng SVG, không gõ ký tự ♌ vì nhiều máy hiện thành emoji |
| Chòm sao Leo | Nền màn hình mở đầu và Giới thiệu. Vẽ đúng hình chòm sao, Regulus nổi bật nhất |
| Bờm lửa | Khoảnh khắc chiếu hết và thắng ván |
| Vết cào | Chỉ làm vạch nhấn cho *sai lầm nghiêm trọng*; dùng tiết chế |

### 10.2. Tính cách thành quy tắc
- **Mạnh mẽ:** mảng màu lớn, hình khối rõ, tiêu đề đậm. Bàn cờ là thứ lớn nhất trên màn hình chơi.
- **Cá tính:** một hình sư tử vẽ riêng, dùng nhất quán. Không dùng hình có sẵn, chuyển màu tím vũ trụ hay hoa văn bói toán.
- **Dứt khoát:** mỗi màn hình một nút chính. Chữ trên nút là động từ ngắn: "Vào trận", "Giải thế cờ", "Phân tích". Chuyển động nhanh, 120 đến 200 ms, dừng gọn, không nảy.

### 10.3. Màu sắc

| Vai trò | Nền tối (mặc định) | Nền sáng |
|---|---|---|
| Nền trang | `#1F0D0A` nâu đêm | `#FFFFFF` |
| Bề mặt | `#36160F` | `#FFE9BF` cát nắng |
| Chữ | `#FFF1D6` | `#2A110B` |
| Màu chủ đạo | `#F5A800` vàng Mặt Trời | `#A3190F` đỏ lửa |
| Chữ trên nút chính | `#1F0D0A` | `#FFFFFF` |

Bàn cờ dùng chung cho cả hai nền: ô sáng `#F2CF8E`, ô tối `#A8512A`. Quân trắng `#FFF8E8`, quân đen `#1F0D0A`.

Độ tương phản đã tính:
- Mọi cặp chữ và nền ở bảng trên đạt từ 6,5:1 trở lên.
- **Không** dùng chữ vàng `#F5A800` trên nền trắng (chỉ 2:1).
- Quân trắng trên ô sáng chỉ đạt 1,4:1 nên **bắt buộc có viền đậm** `#1F0D0A`. Quân đen có nét sáng bên trong và viền mảnh sáng.

Vì bảng màu đã nóng, tín hiệu trên bàn cờ phải khác nhau cả về **hình dạng**, không chỉ màu:
- Quân đang chọn: viền ô kép, sáng và đậm.
- Ô đi được: chấm tròn; ô ăn được: vòng tròn.
- Nước vừa đi: bốn góc ô.
- Vua bị chiếu: tia đỏ quanh vua, kèm chữ "Chiếu".
- Gợi ý: mũi tên có viền sáng.

### 10.4. Chữ
- Tiêu đề: phông đậm, nét chắc. Nội dung: phông dễ đọc. Tối đa hai phông.
- Phải hiển thị đúng đủ dấu tiếng Việt; thử với "Chiếu hết", "Nước đi thiếu chính xác", "Thế cờ hợp lệ".
- Đang dùng: Roboto Slab cho tiêu đề (phông tiếng Việt duy nhất trên Fontsource hợp danh sách giấy phép ở mục 7.5), phông hệ thống cho nội dung.
- Lưu file phông trong dự án, kiểm tra giấy phép theo mục 7.5.

### 10.5. Quân cờ
- Giữ hình dáng truyền thống để nhận ra ngay. Chất Leo thể hiện qua nét khối và chi tiết nhỏ, như vương miện của vua gợi bờm sư tử.
- **Quân mã vẫn là đầu ngựa**, không thay bằng sư tử, vì trẻ mới học sẽ nhầm.
- Giai đoạn 1 có thể dùng tạm bộ có giấy phép rõ ràng (mục 7.4). Bộ vẽ riêng làm sau và phải qua kiểm tra: phân biệt được 6 loại quân ở cỡ 40px.

### 10.6. Theo từng khu vực
- **Đấu với máy:** các mức độ khó mang tên theo hành trình của sư tử, ví dụ Sư tử con, Sư tử trẻ, Thủ lĩnh, Chúa sơn lâm. Luôn kèm mô tả độ khó bằng chữ thường.
- **Cờ thế và phân tích:** tiết chế trang trí, ưu tiên bàn cờ và thông tin.
- **Chế độ cho bé:** nhân vật sư tử con vẽ riêng, thân thiện, đưa ra gợi ý và lời khen. Cùng bảng màu, bo góc mềm hơn, không dùng vết cào.

### 10.7. Giới hạn
- Không sao chép hoặc gợi lại sư tử trong phim, truyện, thương hiệu, câu lạc bộ thể thao (ví dụ *Vua sư tử*). Hình tự vẽ hoặc có giấy phép rõ ràng, ghi vào `THIRD_PARTY_NOTICES.md`.
- Không đưa nội dung bói toán hay dự đoán tính cách vào game.
- Tắt chuyển động khi máy đặt `prefers-reduced-motion`.
- Trang trí không được che bàn cờ, làm chậm thao tác hay lấy tài nguyên lúc Stockfish đang tính.
- Khai báo màu, cỡ chữ, bo góc, thời lượng thành biến CSS ở một file `src/styles/tokens.css`; không viết mã màu rải rác.
