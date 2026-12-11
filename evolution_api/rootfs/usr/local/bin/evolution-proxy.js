#!/usr/bin/env node
'use strict';

const http = require('node:http');
const { spawn } = require('node:child_process');
const { pipeline } = require('node:stream');
const serviceOrigin = new URL(process.env.SERVER_URL).origin;
const upstreamPort = Number(process.env.EVOLUTION_INTERNAL_PORT || 8081);
const api = spawn('npm', ['run', 'start:prod'], { cwd: '/evolution', env: process.env, stdio: 'inherit' });

function proxyRequest(req, res) {
  const headers = { ...req.headers };
  if (!headers.origin) headers.origin = serviceOrigin;
  const upstream = http.request({
    host: '127.0.0.1', port: upstreamPort, method: req.method,
    path: req.url, headers,
  }, response => {
    res.writeHead(response.statusCode || 502, response.headers);
    pipeline(response, res, error => { if (error && !res.destroyed) res.destroy(error); });
  });
  upstream.on('error', error => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' });
    res.end('Evolution API is starting or unavailable');
    process.stderr.write(`[evolution-proxy] upstream request failed: ${error.code || 'error'}\n`);
  });
  req.on('aborted', () => upstream.destroy());
  pipeline(req, upstream, error => { if (error && !upstream.destroyed) upstream.destroy(error); });
}

const server = http.createServer(proxyRequest);
server.on('upgrade', (req, clientSocket, head) => {
  const headers = { ...req.headers };
  if (!headers.origin) headers.origin = serviceOrigin;
  const upstream = http.request({
    host: '127.0.0.1', port: upstreamPort, method: req.method,
    path: req.url, headers,
  });
  upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
    const status = `HTTP/${response.httpVersion} ${response.statusCode} ${response.statusMessage}\r\n`;
    const responseHeaders = Object.entries(response.headers)
      .flatMap(([name, value]) => (Array.isArray(value) ? value.map(item => [name, item]) : [[name, value]]))
      .map(([name, value]) => `${name}: ${value}\r\n`).join('');
    clientSocket.write(`${status}${responseHeaders}\r\n`);
    if (upstreamHead.length) clientSocket.write(upstreamHead);
    upstreamSocket.pipe(clientSocket);
    clientSocket.pipe(upstreamSocket);
    clientSocket.on('error', () => upstreamSocket.destroy());
    upstreamSocket.on('error', () => clientSocket.destroy());
  });
  upstream.on('response', response => {
    clientSocket.end(`HTTP/1.1 ${response.statusCode} ${response.statusMessage}\r\nConnection: close\r\n\r\n`);
    response.resume();
  });
  upstream.on('error', () => clientSocket.destroy());
  upstream.end();
});

server.listen(8080, '0.0.0.0', () => process.stdout.write('[evolution-proxy] listening on 8080\n'));
api.on('exit', (code, signal) => {
  if (stopping) return;
  process.stderr.write(`[evolution-proxy] Evolution API exited (${signal || code})\n`);
  server.close(() => process.exit(code || 1));
});
let stopping = false;
let apiExited = false;
let serverClosed = false;
api.on('exit', () => { apiExited = true; finishShutdown(); });
function finishShutdown() {
  if (stopping && apiExited && serverClosed) process.exit(0);
}
function stop() {
  if (stopping) return;
  stopping = true;
  api.kill('SIGTERM');
  server.close(() => { serverClosed = true; finishShutdown(); });
  const timeout = setTimeout(() => { api.kill('SIGKILL'); process.exit(1); }, 20000);
  timeout.unref();
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
