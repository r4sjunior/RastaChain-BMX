// Salas do modo online: WebSocket feito à mão (sem dependências) e regras da corrida. Até 5 pessoas por sala.
import crypto from 'node:crypto';
export const MAX = 5;
const VOLTA_MIN = 40, ESPERA_CARGA = 30000, ESPERA_FIM = 60000, MAX_SALAS = 200, MAX_CONEXOES = 600, CAMPOS = 16;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', salas = new Map(); let conexoes = 0;

// ---------- WebSocket ----------
class Fio {
  constructor(sk) {
    this.sk = sk; this.buf = Buffer.alloc(0); this.partes = []; this.tam = 0; this.vivo = true; this.aberto = true; this.ao = () => {}; this.fim = () => {};
    sk.setNoDelay(true); sk.setTimeout(0); sk.on('data', (d) => { try { this.ler(d); } catch { this.fechar(); } }); sk.on('error', () => this.fechar()); sk.on('close', () => this.fechar());
  }
  ler(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d; if (this.buf.length > 65536) return this.fechar();
    while (this.aberto && this.buf.length >= 2) {
      const b = this.buf, fin = b[0] & 128, op = b[0] & 15; let n = b[1] & 127, p = 2; if (!(b[1] & 128)) return this.fechar(); // cliente sempre manda mascarado
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); p = 4; } else if (n === 127) return this.fechar();
      if (b.length < p + 4 + n) return; const m = b.subarray(p, p + 4), c = Buffer.from(b.subarray(p + 4, p + 4 + n)); for (let i = 0; i < n; i++) c[i] ^= m[i & 3]; this.buf = b.subarray(p + 4 + n);
      if (op === 8) return this.fechar(); if (op === 9) { this.quadro(10, c); continue; } if (op === 10) { this.vivo = true; continue; } if (op > 2) return this.fechar();
      this.partes.push(c); this.tam += n; if (this.tam > 4096) return this.fechar(); if (!fin) continue;
      const t = Buffer.concat(this.partes).toString('utf8'); this.partes = []; this.tam = 0; this.vivo = true; this.ao(t);
    }
  }
  quadro(op, c) { if (!this.aberto) return; const n = c.length, h = n < 126 ? Buffer.from([128 | op, n]) : Buffer.from([128 | op, 126, n >> 8, n & 255]); this.sk.write(Buffer.concat([h, c])); }
  manda(o) { this.quadro(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o))); }
  get cheio() { return this.sk.writableLength > 131072; }
  fechar() { if (!this.aberto) return; try { this.quadro(8, Buffer.alloc(0)); } catch { /* já caiu */ } this.aberto = false; this.sk.end(); setTimeout(() => this.sk.destroy(), 500).unref(); this.fim(); }
}

// ---------- salas ----------
const nomeOk = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 12) || 'Rasta';
const rastaOk = (s) => (/^rasta0[1-8]$/.test(s) ? s : 'rasta01'), ufOk = (s) => /^[A-Z]{2,3}$/.test(s);
const codigo = () => { let c; do c = Array.from({ length: 4 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join(''); while (salas.has(c)); return c; };
const todos = (S, o, menos) => { const t = JSON.stringify(o); for (const j of S.jog) if (j !== menos) j.fio.manda(t); };
const ver = (S) => ({ t: 'sala', cod: S.cod, fase: S.fase, uf: S.uf, dono: S.jog[0]?.id, jog: S.jog.map((j) => ({ id: j.id, vaga: j.vaga, nome: j.nome, rasta: j.rasta, corre: j.corre, pronto: j.pronto, tempo: j.tempo, pts: j.pts, saiu: j.saiu })) });
const avisa = (S) => todos(S, ver(S));

function carregar(S) {
  S.fase = 'carregando'; S.corrida++; for (const j of S.jog) Object.assign(j, { corre: true, pronto: false, tempo: 0, pts: 0, saiu: false }); avisa(S); todos(S, { t: 'carregar', uf: S.uf, n: S.corrida });
  clearTimeout(S.rel); S.rel = setTimeout(() => largar(S), ESPERA_CARGA); // quem demorar demais larga assim que abrir
}
function largar(S) { if (S.fase !== 'carregando') return; clearTimeout(S.rel); S.fase = 'corrida'; S.t0 = Date.now() + 3000; avisa(S); todos(S, { t: 'largada' }); S.rel = setTimeout(() => acabar(S), 15 * 60000); }
function acabar(S) { if (S.fase === 'sala') return; clearTimeout(S.rel); S.fase = 'sala'; avisa(S); todos(S, { t: 'acabou' }); for (const j of S.jog) j.corre = false; }
function confere(S) {
  if (S.fase === 'carregando' && S.jog.every((j) => j.pronto || !j.corre)) largar(S);
  if (S.fase === 'corrida' && !S.jog.some((j) => j.corre && !j.tempo)) acabar(S);
}

function ligar(fio) {
  let S = null, eu = null, gasto = 0, seg = 0;
  const sair = () => { if (!S) return; const s = S; S = null; s.jog = s.jog.filter((j) => j !== eu); eu = null; if (!s.jog.length) { clearTimeout(s.rel); salas.delete(s.cod); return; } avisa(s); confere(s); };
  fio.fim = () => { conexoes--; sair(); };
  fio.ao = (txt) => {
    const now = Math.floor(Date.now() / 1000); if (now !== seg) { seg = now; gasto = 0; } if (++gasto > 80) return; // trava contra enxurrada
    let m; try { m = JSON.parse(txt); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'entrar') {
      if (S) return; let s;
      if (m.sala) { s = salas.get(String(m.sala).toUpperCase()); if (!s) return fio.manda({ t: 'erro', msg: 'Sala não encontrada. Confira o código.' }); if (s.jog.length >= MAX) return fio.manda({ t: 'erro', msg: `Sala cheia: o limite é de ${MAX} pessoas.` }); }
      else { if (salas.size >= MAX_SALAS) return fio.manda({ t: 'erro', msg: 'Servidor lotado. Tente daqui a pouco.' }); s = { cod: codigo(), fase: 'sala', uf: ufOk(m.uf) ? m.uf : 'RJ', jog: [], prox: 1, corrida: 0, t0: 0, rel: null }; salas.set(s.cod, s); }
      const vaga = [0, 1, 2, 3, 4].find((v) => !s.jog.some((j) => j.vaga === v)); S = s; eu = { id: s.prox++, vaga, nome: nomeOk(m.nome), rasta: rastaOk(m.rasta), fio, corre: false, pronto: false, tempo: 0, pts: 0, saiu: false };
      s.jog.push(eu); fio.manda({ t: 'eu', id: eu.id }); return avisa(s);
    }
    if (!S) return; const dono = S.jog[0] === eu;
    if (m.t === 'e') { // posição na pista: só repassa números
      if (S.fase === 'sala' || !eu.corre || !Array.isArray(m.d) || m.d.length !== CAMPOS || !m.d.every((x) => typeof x === 'number' && Math.abs(x) < 1e9)) return;
      const t = `{"t":"e","id":${eu.id},"d":${JSON.stringify(m.d)}}`; for (const j of S.jog) if (j !== eu && !j.fio.cheio) j.fio.manda(t);
    } else if (m.t === 'perfil') { if (S.fase !== 'sala') return; eu.nome = nomeOk(m.nome); eu.rasta = rastaOk(m.rasta); avisa(S); }
    else if (m.t === 'uf') { if (dono && S.fase === 'sala' && ufOk(m.uf)) { S.uf = m.uf; avisa(S); } }
    else if (m.t === 'largar') { if (dono && S.fase === 'sala' && S.jog.length > 1) carregar(S); }
    else if (m.t === 'carregado') { if (S.fase === 'carregando' && m.n === S.corrida) { eu.pronto = true; avisa(S); confere(S); } }
    else if (m.t === 'fim') {
      const t = (Date.now() - S.t0) / 1000; if (S.fase !== 'corrida' || !eu.corre || eu.tempo || t < VOLTA_MIN) return; // o relógio que vale é o do servidor
      const primeiro = !S.jog.some((j) => j.tempo); eu.tempo = Math.round(t * 100) / 100; eu.pts = Math.max(0, Math.min(9999999, Math.round(Number(m.pts) || 0))); avisa(S);
      if (primeiro) { clearTimeout(S.rel); S.rel = setTimeout(() => acabar(S), ESPERA_FIM); todos(S, { t: 'primeiro', id: eu.id, resta: ESPERA_FIM / 1000 }); } confere(S);
    } else if (m.t === 'sair') fio.fechar();
  };
}

export function ligarSalas(server) {
  server.on('upgrade', (req, sk) => {
    const k = req.headers['sec-websocket-key']; sk.on('error', () => {});
    if (req.url.split('?')[0] !== '/sala' || !k || conexoes >= MAX_CONEXOES) return sk.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    sk.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    conexoes++; const f = new Fio(sk); ligar(f);
    const pulso = setInterval(() => { if (!f.aberto) return clearInterval(pulso); if (!f.vivo) return f.fechar(); f.vivo = false; f.quadro(9, Buffer.alloc(0)); }, 10000); pulso.unref();
  });
}
