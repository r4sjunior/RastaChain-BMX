// Servidor do CRYPTORASTAS BMX GAME: arquivos do jogo + salas online. Uso: node tools/serve.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ligarSalas } from './salas.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2]) || Number(process.env.PORT) || 5183;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
// SITE (Render): o jogo fica em outro endereço e este servidor cuida só das salas
const SITE = /^https:\/\//.test(process.env.SITE || '') ? process.env.SITE.replace(/\/+$/, '') : '';
// só o que é do jogo vai para a rede
const livre = (p) => p === '/index.html' || p === '/icon.svg' || /^\/(assets|css|js|lib)\//.test(p);
const daRede = () => Object.entries(os.networkInterfaces()).flatMap(([n, l]) => (l || []).filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => ({ n, ip: a.address }))).sort((a, b) => /virtual|vethernet|wsl|docker|vmware|vpn/i.test(a.n) - /virtual|vethernet|wsl|docker|vmware|vpn/i.test(b.n)).map((a) => a.ip);

const server = http.createServer((req, res) => {
  let p; try { p = path.posix.normalize(decodeURIComponent(req.url.split('?')[0])); } catch { res.writeHead(400); return res.end(); }
  if (p === '/saude') { res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); return res.end('{"salas":true}'); }
  if (SITE) { res.writeHead(302, { Location: SITE + '/' + (/^\?sala=[A-Za-z]{4}$/.exec(new URL(req.url, 'http://x').search)?.[0] || '') }); return res.end(); }
  if (p === '/rede') { // link de convite: só conta para quem está neste computador
    const host = String(req.headers.host || '').split(':')[0], local = /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') && (host === 'localhost' || host === '127.0.0.1');
    res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(local && daRede()[0] ? { base: `http://${daRede()[0]}:${port}` } : {}));
  }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!livre(p) || !f.startsWith(root + path.sep)) { res.writeHead(404); return res.end('404'); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(d);
  });
});
ligarSalas(server);
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `\n  A porta ${port} já está em uso: o jogo já está aberto em outra janela.\n  Feche a outra janela preta e abra de novo.\n` : e); process.exit(1); });
server.listen(port, () => { if (SITE) return console.log(`CRYPTORASTAS BMX GAME: salas online na porta ${port}`); console.log(`\n  CRYPTORASTAS BMX GAME\n\n  Neste computador:  http://localhost:${port}`); for (const ip of daRede()) console.log(`  Na mesma rede:     http://${ip}:${port}`); console.log('\n  Deixe esta janela aberta enquanto joga.\n'); });
