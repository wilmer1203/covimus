import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import send from '../api/send.js';
import upload from '../api/upload.js';
import sitemap from '../api/sitemap.js';

const dist = resolve('dist');
const routes = new Map([
  ['/api/send', send],
  ['/api/upload', upload],
  ['/api/sitemap', sitemap],
  ['/sitemap.xml', sitemap],
]);
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
};

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4_500_000) throw Object.assign(new Error('Solicitud demasiado grande'), { status: 413 });
    chunks.push(chunk);
  }
  return size ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

async function serveFile(file, req, res) {
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return false;
  res.setHeader('Content-Type', mime[extname(file).toLowerCase()] ?? 'application/octet-stream');
  res.setHeader('Content-Length', info.size);
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
  return true;
}

createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.status = (status) => {
    res.statusCode = status;
    return res;
  };
  res.send = (body) => res.end(req.method === 'HEAD' ? undefined : body);
  res.json = (body) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(body));
  };

  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const handler = routes.get(pathname);
    if (handler) {
      if (handler === sitemap && !['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return res.status(405).json({ error: 'Método no permitido' });
      }
      if (req.method === 'POST' && handler !== sitemap) {
        try {
          req.body = await readJson(req);
        } catch (error) {
          return res.status(error.status ?? 400).json({ error: error.status === 413 ? error.message : 'JSON inválido' });
        }
      }
      return await handler(req, res);
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return res.status(405).json({ error: 'Método no permitido' });
    }
    const file = resolve(dist, `.${pathname}`);
    if (file === dist || file.startsWith(dist + sep)) {
      if (await serveFile(file, req, res) || await serveFile(resolve(file, 'index.html'), req, res)) return;
    }
    res.status(404);
    if (!await serveFile(resolve(dist, '404.html'), req, res)) res.end('No encontrado');
  } catch {
    if (!res.headersSent) res.status(500).json({ error: 'Error interno' });
    else res.destroy();
  }
}).listen(Number(process.env.PORT ?? 10000), '0.0.0.0');
