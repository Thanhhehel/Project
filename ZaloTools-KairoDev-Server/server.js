// server.js — Reconstructed HTTP + SSE + RPC + Upload + Updater server
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { Store, UPLOADS_DIR, UPDATES_UI_DIR, UPDATES_APP_DIR } = require('./store');
const { SseHub } = require('./sse');
const { createRpcHandlers } = require('./rpc-handlers');

const DEFAULT_PORT = Number(process.env.PORT || 8787);
const DEFAULT_HOST = process.env.HOST || '127.0.0.1';

function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        return reject(new Error('Body quá lớn.'));
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const buf = Buffer.from(JSON.stringify(payload));
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': buf.length,
    'cache-control': 'no-store',
  });
  res.end(buf);
}

function extractBearer(req) {
  const auth = String(req.headers.authorization || '');
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function createAppServer() {
  const store = new Store();
  const sse = new SseHub();
  const { handlers, stopAutoTimer } = createRpcHandlers({ store, sse });
  const rpcJobs = new Map(); // id -> { done, ok, value, error, createdAt }

  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const [id, job] of rpcJobs.entries()) {
      if (job.done && job.createdAt < cutoff) rpcJobs.delete(id);
    }
  }, 60000);
  cleanupTimer.unref();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method.toUpperCase();

    try {
      // ── Health ────────────────────────────────────────────────────
      if (method === 'GET' && pathname === '/health') {
        return sendJson(res, 200, { ok: true, uptime: process.uptime() });
      }

      // ── Public Updates Endpoints ──────────────────────────────────
      if (method === 'GET' && pathname === '/api/ui/latest') {
        const latestPath = path.join(UPDATES_UI_DIR, 'latest.json');
        if (fs.existsSync(latestPath)) {
          const data = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
          return sendJson(res, 200, data);
        }
        return sendJson(res, 200, { version: null });
      }

      if (method === 'GET' && pathname.startsWith('/updates/ui/')) {
        const fileName = path.basename(decodeURIComponent(pathname.slice('/updates/ui/'.length)));
        const full = path.join(UPDATES_UI_DIR, fileName);
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
          return sendJson(res, 404, { ok: false, error: 'Not found' });
        }
        res.writeHead(200, { 'content-type': 'application/octet-stream' });
        return fs.createReadStream(full).pipe(res);
      }

      if (method === 'GET' && pathname.startsWith('/updates/app/')) {
        const fileName = path.basename(decodeURIComponent(pathname.slice('/updates/app/'.length)));
        const full = path.join(UPDATES_APP_DIR, fileName);
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
          return sendJson(res, 404, { ok: false, error: 'Not found' });
        }
        const ct = fileName.endsWith('.yml')
          ? 'text/yaml; charset=utf-8'
          : fileName.endsWith('.sig')
            ? 'text/plain; charset=utf-8'
            : 'application/octet-stream';
        res.writeHead(200, { 'content-type': ct });
        return fs.createReadStream(full).pipe(res);
      }

      // ── Auth ──────────────────────────────────────────────────────
      if (method === 'POST' && pathname === '/api/auth') {
        const body = await readJsonBody(req);
        const result = store.authenticate(body.key, body.deviceId);
        return sendJson(res, result.ok ? 200 : 403, result);
      }

      // ── Authenticated Endpoints ───────────────────────────────────
      const token = extractBearer(req);
      const session = store.verifyToken(token);
      if (!session) {
        return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      }

      if (method === 'POST' && pathname === '/api/logout') {
        store.revokeToken(token);
        return sendJson(res, 200, { ok: true });
      }

      // SSE Event Stream
      if (method === 'GET' && pathname === '/api/events') {
        const lastEventId = Number(req.headers['last-event-id'] || 0) || 0;
        return sse.addClient(res, token, lastEventId);
      }

      // Upload Dedup Check
      if (method === 'POST' && pathname === '/api/upload/check') {
        const body = await readJsonBody(req);
        const sha = String(body.sha256 || '').replace(/[^a-f0-9]/gi, '');
        const safeName = path.basename(String(body.name || 'file.bin'));
        if (!sha) return sendJson(res, 400, { ok: false, error: 'Thiếu sha256.' });
        const dest = path.join(UPLOADS_DIR, `${sha}_${safeName}`);
        if (fs.existsSync(dest)) {
          return sendJson(res, 200, { ok: true, exists: true, path: dest });
        }
        return sendJson(res, 200, { ok: true, exists: false, path: '' });
      }

      // Upload Stream
      if (method === 'POST' && pathname === '/api/upload') {
        const safeName = path.basename(String(url.searchParams.get('name') || 'file.bin'));
        const shaParam = String(url.searchParams.get('sha256') || '').replace(/[^a-f0-9]/gi, '');
        const tmpFile = path.join(UPLOADS_DIR, `.tmp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`);
        const hash = crypto.createHash('sha256');
        const ws = fs.createWriteStream(tmpFile);

        await new Promise((resolve, reject) => {
          req.on('data', (chunk) => hash.update(chunk));
          req.pipe(ws);
          ws.on('finish', resolve);
          ws.on('error', reject);
          req.on('error', reject);
        });

        const actualSha = hash.digest('hex');
        if (shaParam && actualSha !== shaParam) {
          fs.rmSync(tmpFile, { force: true });
          return sendJson(res, 400, { ok: false, error: 'SHA-256 không khớp.' });
        }
        const finalPath = path.join(UPLOADS_DIR, `${actualSha}_${safeName}`);
        fs.renameSync(tmpFile, finalPath);
        return sendJson(res, 200, { ok: true, path: finalPath, sha256: actualSha });
      }

      // RPC Invoke
      if (method === 'POST' && pathname === '/api/rpc') {
        const body = await readJsonBody(req);
        const channel = String(body.channel || '');
        const args = Array.isArray(body.args) ? body.args : [];
        const fn = handlers[channel];
        if (!fn) {
          return sendJson(res, 200, {
            done: true,
            ok: false,
            error: `Kênh RPC chưa được hỗ trợ: ${channel}`,
          });
        }

        const jobId = crypto.randomBytes(12).toString('hex');
        const job = { id: jobId, done: false, ok: false, value: null, error: null, createdAt: Date.now() };
        rpcJobs.set(jobId, job);

        const execPromise = Promise.resolve()
          .then(() => fn(...args))
          .then((value) => {
            job.done = true;
            job.ok = true;
            job.value = value;
          })
          .catch((err) => {
            job.done = true;
            job.ok = false;
            job.error = err?.message || String(err);
          });

        // Wait up to 250ms inline so fast RPCs return immediately without polling
        await Promise.race([execPromise, new Promise((r) => setTimeout(r, 250))]);
        return sendJson(res, 200, job);
      }

      // RPC Poll
      if (method === 'GET' && pathname.startsWith('/api/rpc/')) {
        const jobId = decodeURIComponent(pathname.slice('/api/rpc/'.length));
        const job = rpcJobs.get(jobId);
        if (!job) {
          return sendJson(res, 404, { done: true, ok: false, error: 'Không tìm thấy tác vụ RPC.' });
        }
        return sendJson(res, 200, job);
      }

      return sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err?.message || String(err) });
    }
  });

  server.on('close', () => {
    clearInterval(cleanupTimer);
    stopAutoTimer();
    sse.closeAll();
  });

  return { server, store, sse };
}

if (require.main === module) {
  const { server } = createAppServer();
  server.listen(DEFAULT_PORT, DEFAULT_HOST, () => {
    console.log(`[ZaloTools-Server] Listening on http://${DEFAULT_HOST}:${DEFAULT_PORT}`);
  });
}

module.exports = { createAppServer };
