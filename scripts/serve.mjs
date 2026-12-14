import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
const root = resolve(process.argv[2] ?? 'dist/tilltotal/browser');
const base = process.argv[3] ?? '/';
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
export function serve(port) {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      const file = resolve(root, path.slice(base.length) || 'index.html');
      if (!path.startsWith(base) || !file.startsWith(root + sep)) throw Error();
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  }).listen(port, '127.0.0.1');
}
if (process.argv[1]?.endsWith('serve.mjs')) serve(Number(process.env.PREVIEW_PORT ?? 4173));
