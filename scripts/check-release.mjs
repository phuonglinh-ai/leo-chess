// Kiểm tra dist/ trước khi công bố: đủ giấy phép, máy cờ nguyên bản, có liên kết mã nguồn.
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const problems = [];
const check = (ok, message) => ok || problems.push(message);
const read = (path) => readFile(path).catch(() => Buffer.alloc(0));

for (const name of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  const [built, original] = await Promise.all([
    read(join(dist, 'engine', name)), read(join(root, 'node_modules/stockfish/bin', name)),
  ]);
  check(built.length > 0 && built.equals(original), `${name} thiếu hoặc khác bản gốc`);
}
check((await readdir(join(dist, 'engine')).catch(() => [])).length === 2, 'engine/ phải có đúng 2 file');
const engine = (await read(join(dist, 'engine/stockfish-19-lite-single.js'))).toString();
check(engine.startsWith('/*!') && engine.includes('License: GPLv3'), 'Mất chú thích bản quyền của Stockfish.js');

const LICENSES = {
  'leo-chess-GPL-3.0.txt': 'GNU GENERAL PUBLIC LICENSE',
  'stockfish-GPL-3.0.txt': 'GNU GENERAL PUBLIC LICENSE',
  'chess.js-BSD-2-Clause.txt': 'Jeff Hlywa',
  'roboto-slab-Apache-2.0.txt': 'Apache License',
  'THIRD_PARTY_NOTICES.txt': 'Stockfish.js',
};
for (const [name, text] of Object.entries(LICENSES)) {
  check((await read(join(dist, 'licenses', name))).includes(text), `licenses/${name} thiếu hoặc sai`);
}

// Mỗi thư viện đi kèm trang web phải có trong danh sách ghi nguồn, đúng phiên bản.
const { dependencies } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const notices = (await read(join(root, 'THIRD_PARTY_NOTICES.md'))).toString();
for (const [name, version] of Object.entries(dependencies)) {
  check(
    notices.split('\n').some((line) => line.toLowerCase().includes(name) && line.includes(version)),
    `THIRD_PARTY_NOTICES.md thiếu ${name} ${version}`,
  );
}

const assets = await readdir(join(dist, 'assets')).catch(() => []);
const scripts = await Promise.all(
  assets.filter((name) => name.endsWith('.js')).map((name) => readFile(join(dist, 'assets', name), 'utf8')),
);
check(
  scripts.some((code) => /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/tree\/[0-9a-f]{40}/.test(code)),
  'Trang Giới thiệu chưa có liên kết mã nguồn đúng phiên bản (cần build trên GitHub Actions hoặc Vercel)',
);

if (problems.length) {
  console.error(`Chưa công bố được:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Bản build đủ điều kiện công bố.');
