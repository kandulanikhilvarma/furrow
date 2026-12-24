// Local preview with the same extensionless URLs as production.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import api from '../api/ask.mjs';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const port = Number(process.env.PORT) || 4173;

// Vercel calls the function with a web Request, so the preview does too.
async function ask(request, response) {
  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const answer = await api.fetch(new Request(`http://${request.headers.host}${request.url}`, { method: request.method, headers: request.headers, ...(hasBody && { body: Readable.toWeb(request), duplex: 'half' }) }));
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(await answer.text());
}

createServer(async (request, response) => {
  if (request.url.split('?')[0] === '/api/ask') return ask(request, response);
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)).replace(/^([.\\/])+/, '');
  for (const candidate of [path, `${path}.html`, 'index.html'].slice(0, path ? 2 : 3)) {
    try {
      const body = await readFile(join(DIST, candidate));
      const type = TYPES[extname(candidate)] ?? 'application/octet-stream';
      const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
      if (range) {
        const start = Number(range[1]), end = range[2] ? Number(range[2]) : body.length - 1;
        response.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${body.length}` });
        return response.end(body.subarray(start, end + 1));
      }
      // Vercel compresses text files, so the preview does too. Speed checks are then closer to the real site.
      const small = /^text|json|svg/.test(type) && /gzip/.test(request.headers['accept-encoding'] ?? '');
      response.writeHead(200, { 'content-type': type.startsWith('text') ? `${type}; charset=utf-8` : type, ...(small && { 'content-encoding': 'gzip' }) });
      return response.end(small ? gzipSync(body) : body);
    } catch { continue; }
  }
  response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
  response.end(await readFile(join(DIST, '404.html')));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
