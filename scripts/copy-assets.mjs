// Chép Stockfish và giấy phép bên thứ ba từ node_modules vào public/.
// Chép nguyên vẹn từng byte: phần chú thích bản quyền ở đầu file .js phải được giữ.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED = { stockfish: '19.0.2', 'chess.js': '1.4.0', '@fontsource-variable/roboto-slab': '5.3.1' };
const FILES = [
  ['stockfish/bin/stockfish-19-lite-single.js', 'engine/stockfish-19-lite-single.js'],
  ['stockfish/bin/stockfish-19-lite-single.wasm', 'engine/stockfish-19-lite-single.wasm'],
  ['stockfish/Copying.txt', 'licenses/stockfish-GPL-3.0.txt'],
  ['chess.js/LICENSE', 'licenses/chess.js-BSD-2-Clause.txt'],
  ['@fontsource-variable/roboto-slab/LICENSE', 'licenses/roboto-slab-Apache-2.0.txt'],
];

for (const [name, version] of Object.entries(EXPECTED)) {
  const pkg = JSON.parse(await readFile(join(root, 'node_modules', name, 'package.json'), 'utf8'));
  if (pkg.version !== version) {
    throw new Error(`Cần ${name}@${version} nhưng đang cài ${pkg.version}. Hãy chạy npm ci.`);
  }
}

// Giấy phép của chính dự án và danh sách ghi nguồn, để mở được từ trang Giới thiệu.
const OWN_FILES = [
  ['LICENSE', 'licenses/leo-chess-GPL-3.0.txt'],
  ['THIRD_PARTY_NOTICES.md', 'licenses/THIRD_PARTY_NOTICES.txt'],
];
const copies = [...FILES.map(([from, to]) => [join('node_modules', from), to]), ...OWN_FILES];

for (const [from, to] of copies) {
  const target = join(root, 'public', to);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(join(root, from), target);
}
console.log(`Đã chép ${copies.length} file vào public/.`);
