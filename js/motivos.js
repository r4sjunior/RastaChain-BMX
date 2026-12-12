// Artes que se repetem nas paredes e no chão dos túneis. Cada uma desenha um azulejo de 512 × 512 que emenda dos quatro lados.
// Assinatura: (g, [a, b, c, d], r) → a = fundo, b/c/d = tintas, r = sorteio fixo.
const N = 512, PI = Math.PI, css = (h) => '#' + h.toString(16).padStart(6, '0');
const fundo = (g, c) => { g.fillStyle = css(c); g.fillRect(0, 0, N, N); };
const grade = (n, f) => { const q = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) f(i * q, j * q, q, i, j); };
const linha = (g, c, w, pts, fecha) => { g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (fecha) g.closePath(); g.stroke(); };
const forma = (g, c, pts) => { g.fillStyle = css(c); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
const disco = (g, c, x, y, r, r2 = r, a = 0) => { g.fillStyle = css(c); g.beginPath(); g.ellipse(x, y, r, r2, a, 0, 7); g.fill(); };
const anel = (g, c, w, x, y, r, a0 = 0, a1 = 7) => { g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
const em = (g, x, y, a, f, s = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };

export const MOTIVOS = {
  // gregas e labirintos (kene, marajoara)
  meandro(g, [a, b, c]) {
    fundo(g, a); g.lineJoin = 'miter'; g.lineCap = 'butt';
    grade(4, (x, y, q, i, j) => em(g, x + q / 2, y + q / 2, ((i + j) % 2) * PI, () => { const u = q / 8; linha(g, b, u * 0.9, [[-4 * u, -3 * u], [3 * u, -3 * u], [3 * u, 2.6 * u], [-2 * u, 2.6 * u], [-2 * u, -0.8 * u], [1 * u, -0.8 * u], [1 * u, 0.9 * u], [-0.6 * u, 0.9 * u]]); linha(g, c, u * 0.35, [[-4 * u, 3.6 * u], [4 * u, 3.6 * u]]); }));
  },
  marajoara(g, [a, b, c]) {
    fundo(g, a); grade(2, (x, y, q) => em(g, x + q / 2, y + q / 2, 0, () => { for (let k = 0; k < 4; k++) em(g, 0, 0, k * PI / 2, () => { const u = q / 16; forma(g, b, [[0, 0], [2 * u, 2 * u], [2 * u, 4 * u], [4 * u, 4 * u], [4 * u, 6 * u], [6 * u, 6 * u], [6 * u, 7.5 * u], [-6 * u, 7.5 * u], [-6 * u, 6 * u], [-4 * u, 6 * u], [-4 * u, 4 * u], [-2 * u, 4 * u], [-2 * u, 2 * u]]); linha(g, a, u * 0.7, [[-4.6 * u, 6.7 * u], [2.4 * u, 6.7 * u], [2.4 * u, 4.8 * u], [-1.5 * u, 4.8 * u], [-1.5 * u, 5.8 * u], [1 * u, 5.8 * u]]); }); disco(g, c, 0, 0, q * 0.07); anel(g, a, 5, 0, 0, q * 0.1); }));
  },
  losango(g, [a, b, c, d]) { fundo(g, a); grade(4, (x, y, q, i, j) => em(g, x + q / 2, y + q / 2, 0, () => [0.5, 0.39, 0.28, 0.15].forEach((r, k) => forma(g, [b, a, (i + j) % 2 ? c : d, b][k], [[0, -r * q], [r * q, 0], [0, r * q], [-r * q, 0]])))); },
  // mandalas costuradas do capim dourado
  mandala(g, [a, b, c]) { fundo(g, a); grade(2, (x, y, q, i, j) => em(g, x + q / 2, y + q / 2, 0, () => { for (let r = 8; r < q * 0.48; r += 11) anel(g, (r / 11 | 0) % 4 === 3 ? c : b, 8, 0, 0, r); g.globalAlpha = 0.55; for (let k = 0; k < 28; k++) { const t = k / 28 * 2 * PI; linha(g, a, 2.5, [[Math.cos(t) * 20, Math.sin(t) * 20], [Math.cos(t + 0.5) * q * 0.47, Math.sin(t + 0.5) * q * 0.47]]); } g.globalAlpha = 1; void i; void j; })); },
  // rendas: filé, irlandesa e bilro (só o fio, sem fundo)
  renda(g, [, b, c]) {
    grade(4, (x, y, q, i, j) => em(g, x + q / 2, y + q / 2, 0, () => { g.globalAlpha = 0.75; for (let k = -4; k < 4; k++) { linha(g, b, 2, [[k * q / 8, -q / 2], [k * q / 8, q / 2]]); linha(g, b, 2, [[-q / 2, k * q / 8], [q / 2, k * q / 8]]); } g.globalAlpha = 1; const t = (i + j) % 2 ? c : b;
      for (let k = 0; k < 8; k++) em(g, 0, 0, k * PI / 4, () => { disco(g, t, 0, -q * 0.25, q * 0.065, q * 0.15); }); anel(g, t, 6, 0, 0, q * 0.42); disco(g, t, 0, 0, q * 0.07); for (let k = 0; k < 16; k++) disco(g, b, Math.cos(k * PI / 8) * q * 0.47, Math.sin(k * PI / 8) * q * 0.47, 4); }));
  },
  // pedra portuguesa em ondas
  calcadao(g, [a, b], r) { fundo(g, a); g.fillStyle = css(b); for (let k = 0; k < 4; k++) { g.beginPath(); for (let y = 0; y <= N; y += 8) g.lineTo(k * 128 + 46 * Math.sin(y / N * 4 * PI), y); for (let y = N; y >= 0; y -= 8) g.lineTo(k * 128 + 64 + 46 * Math.sin(y / N * 4 * PI), y); g.fill(); if (k === 3 || k === 0) { g.save(); g.translate(k ? -N : N, 0); g.fill(); g.restore(); } } g.globalAlpha = 0.16; for (let i = 0; i < 900; i++) { g.strokeStyle = '#808080'; g.lineWidth = 1.5; g.strokeRect(r() * N, r() * N, 15, 15); } g.globalAlpha = 1; },
  // garrafinha de areia colorida: camadas, jangada e sol
  areia(g, [a, b, c, d]) {
    const L = [a, c, b, d, a, b, c, a]; for (let k = 0; k < 8; k++) { g.fillStyle = css(L[k]); g.beginPath(); g.moveTo(0, N); for (let x = 0; x <= N; x += 8) g.lineTo(x, k * 64 + (k ? 16 * Math.sin(x / N * 2 * PI * (1 + k % 3) + k) : 0)); g.lineTo(N, N); g.fill(); }
    for (const [x, y] of [[130, 190], [390, 440]]) { forma(g, 0xfff6e0, [[x, y - 96], [x + 66, y - 6], [x, y - 6]]); forma(g, 0x5a2a18, [[x - 56, y], [x + 76, y], [x + 58, y + 16], [x - 42, y + 16]]); disco(g, 0xfff0a0, x - 80, y - 80, 22); }
  },
  azulejo(g, [a, b, c]) { fundo(g, a); grade(4, (x, y, q) => { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.save(); g.beginPath(); g.rect(x, y, q, q); g.clip(); anel(g, b, 9, x + i * q, y + j * q, q * 0.36); anel(g, c, 4, x + i * q, y + j * q, q * 0.27); disco(g, b, x + i * q, y + j * q, q * 0.15); g.restore(); } em(g, x + q / 2, y + q / 2, 0, () => { for (let k = 0; k < 8; k++) em(g, 0, 0, k * PI / 4, () => disco(g, k % 2 ? c : b, 0, -q * 0.17, q * 0.05, q * 0.14)); disco(g, a, 0, 0, q * 0.05); }); linha(g, 0xc8d0d4, 2, [[x, y], [x + q, y], [x + q, y + q]]); }); },
  bandeirinha(g, C) { fundo(g, C[0]); grade(4, (x, y, q, i, j) => { const u = x + q * 0.18, w = q * 0.64, t = y + q * 0.14, h = q * 0.72; forma(g, C[1 + (i + j * 2) % (C.length - 1)], [[u, t], [u + w, t], [u + w, t + h], [u + w / 2, t + h * 0.66], [u, t + h]]); linha(g, 0xf4ead0, 5, [[x, t], [x + q, t]]); }); },
  // trilhos da ferrovia, correndo no sentido do túnel
  trilho(g, [a, b, c], r) { fundo(g, a); for (let i = 0; i < 700; i++) { g.globalAlpha = 0.35; disco(g, r() < 0.5 ? 0x8a8078 : 0x3a3230, r() * N, r() * N, 3 + r() * 6); } g.globalAlpha = 1; for (let k = 0; k < 8; k++) { g.fillStyle = css(b); g.fillRect(k * 64 + 14, 60, 36, 392); } for (const y of [130, 366]) { g.fillStyle = css(0x2a2628); g.fillRect(0, y - 4, N, 26); g.fillStyle = css(c); g.fillRect(0, y, N, 14); } },
  // chitão de flores
  chita(g, [a, b, c, d]) {
    fundo(g, a); const flor = (x, y, s, p, m) => { for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) em(g, x + ox, y + oy, 0.3, () => { for (let k = 0; k < 3; k++) em(g, 0, 0, k * 2.1 + 0.5, () => disco(g, d, 0, -s * 1.35, s * 0.28, s * 0.62)); for (let k = 0; k < 6; k++) em(g, 0, 0, k * PI / 3, () => { disco(g, p, 0, -s * 0.62, s * 0.4, s * 0.52); disco(g, m, 0, -s * 0.5, s * 0.1, s * 0.3); }); disco(g, m, 0, 0, s * 0.26); for (let k = 0; k < 7; k++) disco(g, a, Math.cos(k * 0.9) * s * 0.15, Math.sin(k * 0.9) * s * 0.15, s * 0.035); }); };
    flor(130, 130, 92, b, c); flor(390, 380, 92, b, c); flor(380, 120, 58, c, b); flor(120, 390, 58, c, b); flor(256, 256, 34, c, a);
  },
  // azulejos modernos em quartos de círculo
  quadrante(g, [a, b, c], r) { fundo(g, a); grade(6, (x, y, q) => em(g, x + q / 2, y + q / 2, (r() * 4 | 0) * PI / 2, () => { g.fillStyle = css(r() < 0.8 ? b : c); g.beginPath(); g.moveTo(-q / 2, -q / 2); g.arc(-q / 2, -q / 2, q * 0.96, 0, PI / 2); g.fill(); g.fillStyle = css(a); g.beginPath(); g.moveTo(-q / 2, -q / 2); g.arc(-q / 2, -q / 2, q * 0.46, 0, PI / 2); g.fill(); })); },
  // xilogravura de cordel: sol, mandacaru e pássaro
  cordel(g, [a, b, c]) {
    fundo(g, a); const sol = (x, y) => em(g, x, y, 0, () => { for (let k = 0; k < 16; k++) em(g, 0, 0, k * PI / 8, () => forma(g, k % 2 ? c : b, [[-9, -48], [0, -100], [9, -48]])); disco(g, b, 0, 0, 46); disco(g, a, -15, -8, 7); disco(g, a, 15, -8, 7); anel(g, a, 5, 0, 4, 21, 0.4, 2.7); });
    const cacto = (x, y) => em(g, x, y, 0, () => { g.lineCap = 'round'; linha(g, b, 34, [[0, 100], [0, -80]]); linha(g, b, 24, [[0, 30], [-58, 30], [-58, -36]]); linha(g, b, 24, [[0, 0], [56, 0], [56, -66]]); for (const u of [-58, 0, 56]) disco(g, c, u, u ? -56 - (u > 0 ? 30 : 0) : -104, 13); for (let k = -70; k < 90; k += 22) linha(g, a, 4, [[-7, k], [7, k]]); g.lineCap = 'butt'; });
    const ave = (x, y) => em(g, x, y, 0, () => { forma(g, b, [[-80, 0], [-10, -26], [50, -20], [78, -34], [66, -8], [20, 26], [-30, 20]]); forma(g, c, [[-30, -10], [-5, -86], [26, -12]]); disco(g, a, 48, -14, 5); for (let k = 0; k < 4; k++) linha(g, a, 4, [[-50 + k * 20, 8], [-38 + k * 20, -8]]); });
    sol(128, 120); cacto(384, 134); ave(128, 380); sol(384, 390); for (let k = 0; k < 8; k++) forma(g, b, [[k * 64, 244], [k * 64 + 32, 268], [k * 64 + 64, 244]]);
  },
  // calçada paulistana: peças geométricas em preto e branco
  paulista(g, [a, b]) { fundo(g, a); grade(4, (x, y, q, i, j) => { const p = (l) => forma(g, b, l.map(([u, w]) => [x + u * q, y + w * q])); if ((i + j) % 2) { p([[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]]); p([[0.5, 0.5], [1, 0.5], [1, 1]]); } else { p([[0, 0.5], [0.5, 0.5], [0, 1]]); p([[0.5, 0], [1, 0], [1, 0.5], [0.5, 0.5]]); } }); g.globalAlpha = 0.25; for (let k = 0; k <= 32; k++) { linha(g, 0x808080, 1.5, [[k * 16, 0], [k * 16, N]]); linha(g, 0x808080, 1.5, [[0, k * 16], [N, k * 16]]); } g.globalAlpha = 1; },
  // petit-pavé de pinhões
  pinhao(g, [a, b, c]) { fundo(g, a); grade(2, (x, y, q) => em(g, x + q / 2, y + q / 2, 0, () => { for (let k = 0; k < 8; k++) em(g, 0, 0, k * PI / 4, () => { forma(g, b, [[0, -q * 0.1], [q * 0.085, -q * 0.34], [q * 0.05, -q * 0.43], [0, -q * 0.48], [-q * 0.05, -q * 0.43], [-q * 0.085, -q * 0.34]]); forma(g, c, [[0, -q * 0.2], [q * 0.035, -q * 0.34], [0, -q * 0.4], [-q * 0.035, -q * 0.34]]); }); disco(g, b, 0, 0, q * 0.07); })); g.globalAlpha = 0.2; for (let k = 0; k < 32; k++) linha(g, 0x606060, 1.5, [[0, k * 16], [N, k * 16]]); g.globalAlpha = 1; },
  // penas do boi de Parintins: metade vermelha, metade azul
  penas(g, [a, b, c, d]) { fundo(g, a); for (let j = 8; j >= -1; j--) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2 ? 32 : 0), y = j * 64, t = Math.floor(((i + 8) % 8) / 4) ? b : c; disco(g, t, x, y, 30, 74); disco(g, d, x, y + 34, 15, 26); disco(g, t, x, y + 40, 8, 14); linha(g, a, 3, [[x, y - 60], [x, y + 60]]); } },
  // volutas da cerâmica kadiwéu, com preenchimento riscado
  voluta(g, [a, b, c]) { fundo(g, a); grade(2, (x, y, q, i, j) => em(g, x + q / 2, y + q / 2, (i + j) % 2 ? PI / 2 : 0, () => { for (const s of [0, PI]) em(g, 0, 0, s, () => { g.strokeStyle = css(b); g.lineWidth = 26; g.beginPath(); for (let t = 0; t < 9; t += 0.2) { const R = 8 + t * 8.2; g.lineTo(q * 0.21 + Math.cos(t) * R, Math.sin(t) * R - 6); } g.stroke(); g.strokeStyle = css(c); g.lineWidth = 7; g.stroke(); }); for (let k = -5; k <= 5; k++) linha(g, b, 3, [[k * 9 - 6, -q * 0.48], [k * 9 + 6, -q * 0.36]]), linha(g, b, 3, [[k * 9 - 6, q * 0.36], [k * 9 + 6, q * 0.48]]); })); },
  // volutas douradas do barroco
  barroco(g, [a, b, c]) { fundo(g, a); grade(2, (x, y, q) => em(g, x + q / 2, y + q / 2, 0, () => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.save(); g.scale(sx, sy); g.strokeStyle = css(b); g.lineCap = 'round'; g.beginPath(); for (let t = 0; t < 8; t += 0.2) { g.lineWidth = 11; const R = 5 + t * 5.6; g.lineTo(q * 0.25 + Math.cos(t) * R, q * 0.22 + Math.sin(t) * R); } g.stroke(); disco(g, b, q * 0.08, q * 0.36, q * 0.04, q * 0.12, -0.6); disco(g, c, q * 0.4, q * 0.07, q * 0.1, q * 0.035, 0.5); g.restore(); } for (let k = 0; k < 8; k++) em(g, 0, 0, k * PI / 4, () => disco(g, k % 2 ? c : b, 0, -q * 0.1, q * 0.032, q * 0.085)); disco(g, b, 0, 0, q * 0.045); })); },
  // zigue-zague de tambores (marabaixo, congo)
  tambor(g, [a, b, c, d]) { fundo(g, a); for (let k = 0; k < 4; k++) { const y = k * 128; for (let i = 0; i < 8; i++) { forma(g, k % 2 ? c : b, [[i * 64, y + 92], [i * 64 + 32, y + 24], [i * 64 + 64, y + 92]]); forma(g, d, [[i * 64 + 18, y + 86], [i * 64 + 32, y + 56], [i * 64 + 46, y + 86]]); } g.fillStyle = css(d); g.fillRect(0, y + 4, N, 9); g.fillStyle = css(k % 2 ? b : c); g.fillRect(0, y + 102, N, 12); } },
  // faixas do pala gaúcho, no comprimento do túnel
  pala(g, [a, b, c, d]) { fundo(g, a); [[0, 26, b], [40, 10, d], [64, 44, c], [124, 10, d], [148, 26, b], [196, 120, a], [338, 26, b], [378, 10, d], [402, 44, c], [462, 10, d]].forEach(([y, h, k]) => { g.fillStyle = css(k); g.fillRect(0, y, N, h); }); for (let i = 0; i < 4; i++) { const x = i * 128 + 64; forma(g, d, [[x, 200], [x + 52, 256], [x, 312], [x - 52, 256]]); forma(g, b, [[x, 222], [x + 32, 256], [x, 290], [x - 32, 256]]); forma(g, d, [[x, 242], [x + 13, 256], [x, 270], [x - 13, 256]]); } },
  // ladeiras de casas coloridas vistas de frente
  fitas(g, C, r) { fundo(g, C[0]); for (let i = 0; i < 16; i++) { g.fillStyle = css(C[1 + i % (C.length - 1)]); g.fillRect(i * 32 + 3, 0, 26, N); g.globalAlpha = 0.4; g.fillStyle = '#fff'; for (let y = (r() * 32) | 0; y < N; y += 32) g.fillRect(i * 32 + 12, y, 8, 18); g.globalAlpha = 1; } for (const y of [120, 376]) { for (let i = 0; i < 8; i++) { disco(g, 0xf6ecd2, i * 64 + 32, y, 20, 30); linha(g, 0x6a4a34, 5, [[i * 64 + 32, y - 22], [i * 64 + 32, y + 22]]); for (let k = -2; k <= 2; k++) linha(g, 0x6a4a34, 3, [[i * 64 + 24, y + k * 8], [i * 64 + 40, y + k * 8]]); } } },
  // vidros azuis do Santuário Dom Bosco
  vitral(g, [a, b, c, d], r) { fundo(g, a); grade(16, (x, y, q) => { const u = r(); g.fillStyle = css(u < 0.5 ? b : u < 0.72 ? c : u < 0.92 ? d : 0xffffff); g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(x + 2, y + 2, q - 4, q - 4); }); g.globalAlpha = 1; for (let k = 0; k < 4; k++) { g.strokeStyle = css(a); g.lineWidth = 9; g.beginPath(); g.moveTo(k * 128, N); g.lineTo(k * 128, 120); g.quadraticCurveTo(k * 128 + 10, 16, k * 128 + 64, 4); g.quadraticCurveTo(k * 128 + 118, 16, k * 128 + 128, 120); g.lineTo(k * 128 + 128, N); g.stroke(); } },
};
// desgaste de tinta velha na rocha
export function gasta(g, w, h, r, n = 260, f = 1) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.ellipse(r() * w, r() * h, (2 + r() * r() * 26) * f, (1.5 + r() * r() * 12) * f, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
