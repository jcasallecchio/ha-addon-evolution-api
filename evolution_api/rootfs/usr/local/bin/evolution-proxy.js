#!/usr/bin/env node
'use strict';

const http = require('node:http');
const { spawn } = require('node:child_process');

// A cancelled client must never terminate the API process. In particular,
// stream.pipeline can throw synchronously when its destination is destroyed.
function createProxyServer({ upstreamPort, serviceOrigin }) {
  function requestOptions(req) {
    const headers = { ...req.headers };
    if (!headers.origin) headers.origin = serviceOrigin;
    return { host: '127.0.0.1', port: upstreamPort, method: req.method, path: req.url, headers };
  }

  const server = http.createServer((req, res) => {
    const upstream = http.request(requestOptions(req));
    let response;
    function cancel() {
      if (response && !response.destroyed) response.destroy();
      if (!upstream.destroyed) upstream.destroy();
    }
    function fail() {
      if (res.destroyed || res.writableEnded) return;
      if (res.headersSent) { res.destroy(); return; }
      res.writeHead(502, { 'content-type': 'text/plain' });
      res.end('Evolution API is starting or unavailable');
    }
    req.on('aborted', cancel);
    req.on('error', cancel);
    res.on('error', cancel);
    res.on('close', () => { if (!res.writableFinished) cancel(); });
    upstream.on('error', fail);
    upstream.on('response', incoming => {
      response = incoming;
      incoming.on('error', fail);
      incoming.on('aborted', fail);
      if (res.destroyed || res.writableEnded || req.aborted) { cancel(); return; }
      try {
        res.writeHead(incoming.statusCode || 502, incoming.headers);
        incoming.pipe(res);
      } catch {
        cancel();
        fail();
      }
    });
    req.pipe(upstream);
  });

  server.on('upgrade', (req, clientSocket, head) => {
    const upstream = http.request(requestOptions(req));
    let upstreamSocket;
    function cancel() {
      if (!upstream.destroyed) upstream.destroy();
      if (upstreamSocket && !upstreamSocket.destroyed) upstreamSocket.destroy();
    }
    clientSocket.on('error', cancel);
    clientSocket.on('close', cancel);
    upstream.on('error', () => clientSocket.destroy());
    upstream.on('upgrade', (response, socket, upstreamHead) => {
      upstreamSocket = socket;
      socket.on('error', () => clientSocket.destroy());
      socket.on('close', () => clientSocket.destroy());
      if (clientSocket.destroyed) { cancel(); return; }
      const status = `HTTP/${response.httpVersion} ${response.statusCode} ${response.statusMessage}\r\n`;
      const headers = Object.entries(response.headers)
        .flatMap(([name, value]) => (Array.isArray(value) ? value.map(item => [name, item]) : [[name, value]]))
        .map(([name, value]) => `${name}: ${value}\r\n`).join('');
      clientSocket.write(`${status}${headers}\r\n`);
      if (upstreamHead.length) clientSocket.write(upstreamHead);
      if (head.length) socket.write(head);
      socket.pipe(clientSocket);
      clientSocket.pipe(socket);
    });
    upstream.on('response', response => {
      response.on('error', () => clientSocket.destroy());
      if (!clientSocket.destroyed) clientSocket.end(`HTTP/1.1 ${response.statusCode} ${response.statusMessage}\r\nConnection: close\r\n\r\n`);
      response.resume();
    });
    upstream.end();
  });
  return server;
}

module.exports = { createProxyServer };

if (require.main === module) {
  const serviceOrigin = new URL(process.env.SERVER_URL).origin;
  const upstreamPort = Number(process.env.EVOLUTION_INTERNAL_PORT || 8081);
  const api = spawn(process.execPath, ['dist/main'], { cwd: '/evolution', env: process.env, stdio: 'inherit' });
  const server = createProxyServer({ upstreamPort, serviceOrigin });
  let stopping = false, apiExited = false, serverClosed = false;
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
  api.on('error', error => {
    process.stderr.write(`[evolution-proxy] API spawn failed: ${error.code || 'error'}\n`);
    process.exitCode = 1;
    server.close(() => process.exit(1));
  });
  api.on('exit', (code, signal) => {
    apiExited = true;
    if (stopping) { finishShutdown(); return; }
    process.stderr.write(`[evolution-proxy] Evolution API exited (${signal || code})\n`);
    server.close(() => process.exit(code || 1));
    setTimeout(() => process.exit(code || 1), 5000).unref();
  });
  server.on('error', error => {
    process.stderr.write(`[evolution-proxy] listener failed: ${error.code || 'error'}\n`);
    api.kill('SIGTERM');
    process.exitCode = 1;
  });
  server.listen(8080, '0.0.0.0', () => process.stdout.write('[evolution-proxy] listening on 8080\n'));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
