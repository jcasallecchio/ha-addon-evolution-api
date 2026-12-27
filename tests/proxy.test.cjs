'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const { once } = require('node:events');
const { createProxyServer } = require('../evolution_api/rootfs/usr/local/bin/evolution-proxy.js');
const listen = async server => { server.listen(0,'127.0.0.1'); await once(server,'listening'); return server.address().port; };
const close = server => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
function get(port, path='/') {
  return new Promise((resolve,reject) => {
    http.get({host:'127.0.0.1',port,path}, res => {
      let body=''; res.on('data', chunk => body+=chunk); res.on('end',()=>resolve({status:res.statusCode,body}));
      res.on('error',reject);
    }).on('error',reject);
  });
}
test('HTTP cancellation, upstream failure and WebSocket upgrades do not kill the proxy', async t => {
  const upstream = http.createServer((req,res) => {
    if (req.url === '/slow') {
      res.writeHead(200); res.write('start');
      const timer=setInterval(()=>res.write('chunk'),5);
      res.on('close',()=>clearInterval(timer));
    } else if (req.url === '/broken') { res.writeHead(200); res.write('partial'); res.destroy(); }
    else { res.end(req.headers.origin || 'missing'); }
  });
  upstream.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>{});
    socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n');
    if (head.length) socket.write(head);
    socket.pipe(socket);
  });
  const upstreamPort=await listen(upstream);
  const proxy=createProxyServer({upstreamPort,serviceOrigin:'http://example.test'});
  const port=await listen(proxy);
  t.after(async()=>{ await close(proxy); await close(upstream); });
  assert.deepEqual(await get(port),{status:200,body:'http://example.test'});
  await Promise.all(Array.from({length:50},()=>new Promise(resolve=>{
    const req=http.get({host:'127.0.0.1',port,path:'/slow'},res=>{
      res.once('data',()=>{res.destroy();resolve();}); res.on('error',()=>resolve());
    });
    req.on('error',()=>resolve());
  })));
  await new Promise(resolve=>{
    const req=http.get({host:'127.0.0.1',port,path:'/broken'},res=>{res.resume();res.on('error',resolve);res.on('close',resolve);});
    req.on('error',resolve);
  });
  await new Promise((resolve,reject)=>{
    const socket=net.connect(port,'127.0.0.1'); let data='';
    socket.on('error',reject);
    socket.on('connect',()=>socket.write('GET /socket HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\nhello'));
    socket.on('data',chunk=>{data+=chunk; if(data.includes('hello')) {assert.match(data,/101 Switching Protocols/);socket.destroy();resolve();}});
  });
  assert.equal((await get(port)).status,200);
  await close(upstream);
  assert.equal((await get(port)).status,502);
  assert.equal((await get(port)).status,502);
});
