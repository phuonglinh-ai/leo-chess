// Máy chủ tĩnh tối giản để kiểm thử dist/, giả lập GitHub Pages:
// chỉ phục vụ dưới thư mục con đã cho, không đặt header COOP/COEP.
// Cách dùng: node scripts/serve-pages.mjs <cổng> <đường dẫn gốc, ví dụ /leo-chess/>
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.argv[2] ?? 4173);
const base = process.argv[3] ?? '/leo-chess/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
};

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith(base)) throw new Error('outside base');
    const file = normalize(join(dist, decodeURIComponent(pathname.slice(base.length)) || 'index.html'));
    if (!file.startsWith(dist + sep) || !(await stat(file)).isFile()) throw new Error('not a file');
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end('404');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
