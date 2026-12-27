import console from 'node:console';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(CURRENT_DIR, 'dist');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.md',
]);

const NO_CACHE_FILES = new Set(['index.html', 'sw.js', 'registerSW.js', 'manifest.webmanifest']);

function getCacheControl(relPath) {
  const normalized = relPath.split(path.sep).join('/');
  const baseName = path.posix.basename(normalized);
  if (NO_CACHE_FILES.has(baseName)) {
    return 'no-cache';
  }
  if (normalized.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (normalized.startsWith('icons/')) {
    return 'public, max-age=86400';
  }
  return 'public, max-age=3600';
}

function sendText(res, statusCode, body, isHead) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  res.end(isHead ? undefined : body);
}

async function resolveFile(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile() ? info : null;
  } catch {
    return null;
  }
}

async function serveFile(req, res, filePath, relPath, info, isHead) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
  const useGzip = !isHead && COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/i.test(acceptEncoding);

  const headers = {
    'Content-Type': contentType,
    'Cache-Control': getCacheControl(relPath),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    Vary: 'Accept-Encoding',
  };

  if (useGzip) {
    headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    const stream = createReadStream(filePath);
    const gzip = createGzip();
    stream.on('error', () => {
      res.destroy();
    });
    gzip.on('error', () => {
      res.destroy();
    });
    stream.pipe(gzip).pipe(res);
    return;
  }

  headers['Content-Length'] = info.size;
  res.writeHead(200, headers);
  if (isHead) {
    res.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', () => {
    res.destroy();
  });
  stream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  const method = req.method ?? 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, {
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end('Method Not Allowed');
    return;
  }
  const isHead = method === 'HEAD';

  let pathname;
  try {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    pathname = decodeURIComponent(reqUrl.pathname);
  } catch {
    sendText(res, 400, 'Bad Request', isHead);
    return;
  }

  if (pathname === '/health') {
    const payload = JSON.stringify({ status: 'ok', service: 'mochiflow-web' });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(isHead ? undefined : payload);
    return;
  }

  if (pathname.includes('\0')) {
    sendText(res, 400, 'Bad Request', isHead);
    return;
  }

  const requestedRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolvedPath = path.resolve(DIST_DIR, requestedRel);
  if (resolvedPath !== DIST_DIR && !resolvedPath.startsWith(DIST_DIR + path.sep)) {
    sendText(res, 403, 'Forbidden', isHead);
    return;
  }

  const fileInfo = await resolveFile(resolvedPath);
  if (fileInfo) {
    await serveFile(
      req,
      res,
      resolvedPath,
      path.relative(DIST_DIR, resolvedPath),
      fileInfo,
      isHead,
    );
    return;
  }

  if (path.posix.extname(path.posix.basename(pathname))) {
    sendText(res, 404, 'Not Found', isHead);
    return;
  }

  const fallbackPath = path.join(DIST_DIR, 'index.html');
  const fallbackInfo = await resolveFile(fallbackPath);
  if (!fallbackInfo) {
    sendText(res, 404, 'Not Found', isHead);
    return;
  }

  await serveFile(req, res, fallbackPath, 'index.html', fallbackInfo, isHead);
});

server.listen(PORT, HOST, () => {
  console.log(`MochiFlow web server listening on http://localhost:${PORT}`);
});
