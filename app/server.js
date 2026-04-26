import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReleaseOpsWorkflow, DEFAULT_REQUEST } from '../src/workflows/runWorkflow.js';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const publicDir = join(__dirname, 'public');
const runs = new Map();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

async function parseBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  if (!body) return {};
  try {
    return JSON.parse(body);
  } catch (error) {
    const badRequest = new Error('Request body must be valid JSON.');
    badRequest.status = 400;
    throw badRequest;
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const fullPath = resolve(publicDir, `.${safePath}`);
  if (!fullPath.startsWith(publicDir) || !existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = extname(fullPath);
  const content = await readFile(fullPath);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  res.end(content);
}

async function router(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, runtime: process.env.COPILOT_RUNTIME || 'demo' });
  }

  if (req.method === 'GET' && url.pathname === '/api/sample') {
    return sendJson(res, 200, DEFAULT_REQUEST);
  }

  if (req.method === 'POST' && url.pathname === '/api/runs') {
    const body = await parseBody(req);
    const run = await runReleaseOpsWorkflow(body, { mode: process.env.COPILOT_RUNTIME || 'demo' });
    runs.set(run.runId, run);
    return sendJson(res, 201, run);
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/runs/')) {
    const runId = url.pathname.split('/').pop();
    const run = runs.get(runId);
    return run ? sendJson(res, 200, run) : sendJson(res, 404, { error: 'Run not found' });
  }

  if (req.method === 'GET') {
    return serveStatic(req, res);
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}

const server = http.createServer((req, res) => {
  router(req, res).catch((error) => {
    const status = error.status || 500;
    sendJson(res, status, { error: error.message, status });
  });
});

const port = Number(process.env.PORT || 8080);
server.listen(port, () => {
  console.log(`ReleaseOps Pilot listening on http://localhost:${port}`);
});
