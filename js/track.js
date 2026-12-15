// As duas pistas do jogo, em coordenadas próprias:
//   PlanetTrack — volta fechada em cima do mini-planeta: s (metros ao longo), x (lateral, + = direita), y (altura)
//   CaveTrack   — tubo: s (metros), th (ângulo na parede, 0 = chão), h (distância da parede)
import * as THREE from 'three';
import { clamp, lerp, smooth, mod, TAU, fbm, rng } from './util.js';

export const R = 20;       // raio do planeta (era 17: pistas ~18% mais longas)
export const RK = R / 17;  // escala em relação ao planeta original (câmera, sombra, malha)
const V = THREE.Vector3;

// ---------- planeta ----------
export class PlanetTrack {
  // cfg = { b: dobra da curva, seed: deformação própria, m: espelhada, nivel: 1–5 } · sem cfg = planeta original
  constructor(cfg = null) {
    // curva "costura de bola de tênis": uma volta que passa pelo planeta inteiro
    const a = 1, b = cfg?.b ?? 0.42, c = 2 * Math.sqrt(a * b), q = rng(cfg?.seed ?? 1), w = cfg ? Array.from({ length: 6 }, () => [0.05 + q() * 0.07, q() * TAU]) : [], sx = cfg?.m ? -1 : 1;
    const wob = (i, n, t) => (cfg ? w[i][0] * Math.sin(n * t + w[i][1]) : 0);
    const P0 = (t) => new V(sx * (a * Math.cos(t) + b * Math.cos(3 * t) + wob(0, 2, t) + wob(1, 4, t) * 0.5), a * Math.sin(t) - b * Math.sin(3 * t) + wob(2, 2, t) + wob(3, 4, t) * 0.5, c * Math.sin(2 * t) + wob(4, 1, t) + wob(5, 3, t) * 0.6).normalize();
    // a largada (e a montanha da caverna) fica no trecho mais reto
    let t0 = 0;
    if (cfg) {
      const n = 720, p = Array.from({ length: n }, (_, i) => P0((i / n) * TAU)), k = p.map((u, i) => { const A = p[mod(i - 3, n)], B = p[(i + 3) % n], d = B.clone().sub(A), e = A.clone().add(B).addScaledVector(u, -2), s = d.length() * R / 2; return Math.abs(e.dot(new V().crossVectors(d, u).normalize())) * R / (s * s); });
      let best = 9; for (let i = 0; i < n; i++) { let m = 0; for (let j = -52; j <= 36; j++) m = Math.max(m, k[mod(i + j, n)]); if (m < best) { best = m; t0 = (i / n) * TAU; } }
    }
    const P = (t) => P0(t + t0);
    const M = 8192, acc = [0]; let prev = P(0);
    for (let i = 1; i <= M; i++) { const p = P((i / M) * TAU); acc.push(acc[i - 1] + prev.angleTo(p) * R); prev = p; }
    this.L = acc[M];
    this.N = 1400; this.ds = this.L / this.N;
    this.up = []; this.fwd = []; this.right = []; this.k = [];
    let j = 0;
    for (let i = 0; i < this.N; i++) {
      const s = i * this.ds; while (acc[j + 1] < s) j++;
      this.up.push(P(((j + (s - acc[j]) / (acc[j + 1] - acc[j])) / M) * TAU));
    }
    for (let i = 0; i < this.N; i++) {
      const u = this.up[i], f = this.up[(i + 1) % this.N].clone().sub(this.up[mod(i - 1, this.N)]);
      f.addScaledVector(u, -f.dot(u)).normalize();
      this.fwd.push(f); this.right.push(new V().crossVectors(f, u));
    }
    // curvatura da pista (+ = curva para a direita), suavizada para as curvas inclinadas
    const k = []; for (let i = 0; i < this.N; i++) k.push(this.fwd[(i + 1) % this.N].clone().sub(this.fwd[i]).dot(this.right[i]) / this.ds);
    for (let i = 0; i < this.N; i++) { let q = 0; for (let d = -14; d <= 14; d++) q += k[mod(i + d, this.N)]; this.k.push(q / 29); }

    const L = this.L;
    // rampas: subida, vão e recepção (metros). Ficam nos trechos retos da costura.
    this.ramps = [
      { s: L * 0.25 - 8, up: 5.5, h: 1.75, gap: 5, down: 7.5, hd: 1.5 },
      { s: L * 0.5 - 9, up: 6.5, h: 2.15, gap: 6, down: 8, hd: 1.9 },
      { s: L * 0.75 - 8, up: 5.5, h: 1.9, gap: 5.5, down: 7.5, hd: 1.6 },
    ];
    // lombadas (corcovas) entre as rampas
    this.rollers = [{ s: L * 0.375, n: 3, h: 0.5, w: 4 }, { s: L * 0.88, n: 2, h: 0.55, w: 4.2 }];
    if (cfg) this.layout(cfg);
    else { this.logs = [{ s: L * 0.125, x: -1.3, w: 1.3 }, { s: L * 0.625, x: 1.3, w: 1.3 }]; this.food = L * 0.45; this.tires = []; this.mud = []; }
    this.mouth = L - 8.6; // boca da caverna
    this.exit = 3;        // onde o voo da saída reaparece
  }

  // rampas nos trechos mais retos; corcovas e troncos no que sobra. O nível aumenta vãos e alturas.
  layout({ nivel = 3, seed = 1 }) {
    const L = this.L, n = nivel >= 4 ? 4 : 3, r = rng(seed * 13 + 5), cost = (s) => { let m = 0; for (let d = -5; d <= 21; d++) m = Math.max(m, Math.abs(this.kappa(s + d))); return m; };
    const all = []; for (let s = 37; s < L - 45; s += 1) all.push([s, cost(s)]); let best = null; // melhor conjunto de n posições com folga entre elas
    const go = (i, set, mx) => { if (best && mx >= best.mx) return; if (set.length === n) { best = { mx, set }; return; } for (let j = i; j < all.length; j++) if (!set.length || all[j][0] - set[set.length - 1] >= 30) go(j + 1, [...set, all[j][0]], Math.max(mx, all[j][1])); };
    go(0, [], 0); this.kmaxRamp = best.mx;
    this.ramps = best.set.map((s, i) => { const g = 3.9 + nivel * 0.55 + (i === 1 ? 0.6 : 0), h = 1.3 + nivel * 0.16 + (i === 1 ? 0.2 : 0); return { s, up: 5.2 + (i % 2), h, gap: g, down: 7.5, hd: h - 0.25 }; });
    this.rollers = []; this.logs = []; const free = []; let a = 31; for (const q of this.ramps) { free.push([a, q.s - 5]); a = q.s + q.up + q.gap + q.down + 4; } free.push([a, L - 22]);
    free.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])); this.food = 0;
    free.forEach(([u, v], i) => {
      const len = v - u, c = (u + v) / 2; if (len < 3) return;
      const log = (s) => this.logs.push({ s, x: r() < 0.5 ? -1.3 : 1.3, w: 1.3 });
      if (i === 0) { const big = len > 21; this.food = big ? u + 4 : c; if (big) this.rollers.push({ s: v - 13, n: 3, h: 0.45 + nivel * 0.02, w: 4 }); else if (len > 15) log(v - 1); }
      else if (i === 2 && len > 8.5) this.rollers.push({ s: c - 4.2, n: 2, h: 0.45 + nivel * 0.03, w: 4.2 });
      else if (i < 2 + nivel) log(c);
    });
    this.extras(nivel, r);
  }
  // obstáculos novos nos trechos livres: pilhas de pneus (bater derruba: desvie ou pule) e poças de lama (seguram a bike)
  extras(nivel, r) {
    const L = this.L, busy = [[0, 20], [L - 20, L]];
    for (const q of this.ramps) busy.push([q.s - 3, q.s + q.up + q.gap + q.down + 2]);
    for (const q of this.rollers) busy.push([q.s - 1, q.s + q.n * q.w + 1]);
    for (const q of this.logs) busy.push([q.s - 3.5, q.s + 3.5]);
    busy.push([this.food - 4, this.food + 4]); busy.sort((a, b) => a[0] - b[0]);
    const gaps = []; let a = 0; for (const [u, v] of busy) { if (u - a >= 7) gaps.push([a, u]); a = Math.max(a, v); } if (L - a >= 7) gaps.push([a, L]);
    this.tires = []; this.mud = []; let n = 0;
    for (const [u, v] of gaps) {
      const len = v - u, c = (u + v) / 2, ml = Math.min(5.4, len - 1.5);
      if (len >= 17) { this.mud.push({ s: c - 6.5, len: 5.5, x: (r() - 0.5) * 1.2, w: 1.55 }); this.tires.push({ s: c + 4.5, x: r() < 0.5 ? -1.45 : 1.45, r: 0.55 }); }
      else if (n++ % 2 === 0) this.tires.push({ s: c, x: r() < 0.5 ? -1.4 : 1.4, r: 0.55 });
      else this.mud.push({ s: c - ml / 2, len: ml, x: (r() - 0.5) * 1.4, w: 1.5 });
    }
  }
  inMud(s, x) { for (const m of this.mud) if (s > m.s && s < m.s + m.len && Math.abs(x - m.x) < m.w) return true; return false; }
  // letras de CRYPTORASTAS no planeta: em cima dos vãos das rampas e na beira da pista
  letterSpots(n) {
    const out = this.ramps.map((q) => ({ s: q.s + q.up + q.gap * 0.5, l: 0, h: q.h + 1.9 }));
    const side = [0.2, 0.42, 0.62, 0.8].map((k) => this.L * k).filter((s) => out.every((o) => Math.abs(o.s - s) > 12));
    let i = 0; while (out.length < n && i < side.length) { out.push({ s: side[i], l: (i % 2 ? 1 : -1) * 1.9, h: 1.15 }); i++; }
    return out.slice(0, n).sort((a, b) => a.s - b.s);
  }
  idx(s) { return mod(s / this.ds, this.N); }
  kappa(s) { const f = this.idx(s), i = Math.floor(f), t = f - i; return lerp(this.k[i], this.k[(i + 1) % this.N], t); }

  // só a rampa, sem máscara lateral
  rampH(s) {
    for (const r of this.ramps) {
      const d = s - r.s;
      if (d < 0 || d > r.up + r.gap + r.down) continue;
      if (d <= r.up) return r.h * Math.pow(d / r.up, 1.55);
      if (d < r.up + r.gap) return 0;
      return r.hd * (1 - smooth(0, r.down, d - r.up - r.gap));
    }
    return 0;
  }
  rollH(s) {
    for (const r of this.rollers) { const d = s - r.s; if (d > 0 && d < r.n * r.w) return r.h * (0.5 - 0.5 * Math.cos((d / r.w) * TAU)); }
    return 0;
  }
  // altura suave da base (volta fecha certinho)
  baseH(s) { const a = (s / this.L) * TAU; return 0.35 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 5) - 0.35 * Math.sin(1); }
  // chão da pista em (s, x)
  H(s, x) {
    s = mod(s, this.L);
    const e = Math.abs(x), k = this.kappa(s);
    const o = -Math.sign(k) * x; // lado de fora da curva
    const berm = Math.min(1.7, Math.max(0, Math.abs(k) - 0.03) * 13) * Math.pow(smooth(0.1, 3.3, o), 1.3);
    const lip = 0.12 * smooth(1.6, 2.9, e);
    const mask = 1 - smooth(2.45, 2.75, e);
    const top = this.baseH(s) + berm + lip + (this.rampH(s) + this.rollH(s)) * mask;
    return lerp(top, this.baseH(s) - 0.35, smooth(3.35, 4.9, e));
  }
  frame(s, out) {
    const f = this.idx(s), i = Math.floor(f), n = (i + 1) % this.N, t = f - i;
    out.up.lerpVectors(this.up[i], this.up[n], t).normalize();
    out.fwd.lerpVectors(this.fwd[i], this.fwd[n], t); out.fwd.addScaledVector(out.up, -out.fwd.dot(out.up)).normalize();
    out.right.crossVectors(out.fwd, out.up);
    return out;
  }
  // posição no mundo + base local já com o deslocamento lateral
  place(s, x, y, out) {
    this.frame(s, out);
    const a = x / R, ca = Math.cos(a), sa = Math.sin(a), u = _u.copy(out.up);
    out.up.multiplyScalar(ca).addScaledVector(out.right, sa);
    out.right.multiplyScalar(ca).addScaledVector(u, -sa);
    out.pos.copy(out.up).multiplyScalar(R + y);
    return out;
  }
  // ponto da pista mais perto de uma direção: distância no chão e s
  nearest(dir) {
    let best = -2, bi = 0;
    for (let i = 0; i < this.N; i += 4) { const d = dir.dot(this.up[i]); if (d > best) { best = d; bi = i; } }
    for (let i = bi - 4; i <= bi + 4; i++) { const q = mod(i, this.N), d = dir.dot(this.up[q]); if (d > best) { best = d; bi = q; } }
    return { d: Math.acos(clamp(best, -1, 1)) * R, s: bi * this.ds, side: Math.sign(dir.dot(this.right[bi])) || 1 };
  }
}
const _u = new V();
export const makeFrame = () => ({ pos: new V(), up: new V(), fwd: new V(), right: new V() });

// ---------- caverna ----------
export class CaveTrack {
  constructor(cfg = null) {
    const amp = (this.mir = cfg?.m ? -1 : 1) * (cfg ? 0.8 + ((cfg.seed * 37) % 10) * 0.035 : 1), fase = cfg ? (cfg.seed * 1.7) % 6 : 0;
    this.L = 440; this.K = this.L / 300; this.ds = 0.25; this.N = Math.round(this.L / this.ds) + 60; // K: a caverna original (300 m) esticada; o que era fixo em metros escala junto
    this.c = []; this.t = []; this.u = []; this.r = []; this.ky = [];
    const p = new V(0, 0, 0); let yaw = 0;
    const L = this.L, K = this.K, kc = 1 / Math.sqrt(K); // curvas mais longas, um pouco mais abertas
    const bend = (s, a, b, k) => k * kc * smooth(a * K, a * K + 14, s) * (1 - smooth(b * K - 14, b * K, s));
    for (let i = 0; i < this.N; i++) {
      const s = i * this.ds;
      const k = amp * (bend(s, 22, 72, 0.034) + bend(s, 78, 128, -0.04) + bend(s, 140, 180, 0.03) + bend(s, 188, 232, -0.032));
      yaw -= k * this.ds;
      // sobe e desce; no fim vira um paredão (quarter pipe) que lança o rasta para o céu
      const pitch = -0.1 * smooth(0, 20, s) + 0.1 * Math.sin(s * 0.045 + fase * smooth(0, 40, s)) * (1 - smooth(230 * K, 250 * K, s)) + 0.1 * smooth(220 * K, 250 * K, s) + 1.12 * Math.pow(smooth(L - 27, L + 6, s), 1.15);
      const t = new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const r = new V(-Math.cos(yaw), 0, Math.sin(yaw));
      this.c.push(p.clone()); this.t.push(t); this.r.push(r); this.u.push(new V().crossVectors(r, t)); this.ky.push(k);
      p.addScaledVector(t, this.ds);
    }
    this.open = L - 62; // daqui em diante o teto some e entra a luz do dia
    this.ramps = [
      { s: 63, up: 5.5, h: 1.2, gap: 5, down: 6, hd: 0.7 },  // nova: pulo duplo no começo
      { s: 60 * K, up: 6, h: 1.25, gap: 5, down: 6, hd: 0.7 },
      { s: 131 * K, up: 6.5, h: 1.45, gap: 6, down: 7, hd: 0.9 },
      { s: 181 * K, up: 6, h: 1.3, gap: 5, down: 6, hd: 0.8 },
      { s: 334, up: 6.5, h: 1.5, gap: 6, down: 7, hd: 0.9 },  // nova: salto grande antes da saída
    ];
    // cancelas atravessadas no chão (obstáculo novo): pule ou passe pela parede
    this.bars = [114, 219, 293, 360].map((s) => ({ s, w: 0.8 }));
  }
  // letras de CRYPTORASTAS na caverna: em cima das rampas e no alto das paredes (pede wallride)
  letterSpots(n) {
    const out = this.ramps.map((q) => ({ s: q.s + q.up + q.gap * 0.5, l: 0, h: q.h + 1.6 }));
    for (const [s, l] of [[155, 1.5], [285, -1.5], [350, 1.5]]) if (out.length < n) out.push({ s, l: l * this.mir, h: 1.1 });
    return out.slice(0, n).sort((a, b) => a.s - b.s);
  }
  kappa(s) { return this.ky[clamp(Math.round(s / this.ds), 0, this.N - 1)]; }
  rampH(s) {
    for (const r of this.ramps) {
      const d = s - r.s;
      if (d < 0 || d > r.up + r.gap + r.down) continue;
      if (d <= r.up) return r.h * Math.pow(d / r.up, 1.5);
      if (d < r.up + r.gap) return 0;
      return r.hd * (1 - smooth(0, r.down, d - r.up - r.gap));
    }
    return 0;
  }
  // raio do tubo sem rampas
  rad(s) { return 6.2 + 0.7 * Math.sin(s * 0.06) + 0.5 * Math.sin(s * 0.023 + 2) + 5.5 * smooth(this.open - 12, this.open + 26, s); }
  radius(s, th) {
    const r = this.rad(s);
    const bump = 0.16 * Math.sin(th * 3 + s * 0.11) + 0.1 * Math.sin(th * 5 - s * 0.17);
    const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) * r;
    return r + bump * smooth(1.5, 5, a) - this.rampH(s) * (1 - smooth(2.5, 2.85, a));
  }
  center(s, out) {
    const f = clamp(s / this.ds, 0, this.N - 1.001), i = Math.floor(f), t = f - i;
    out.pos.lerpVectors(this.c[i], this.c[i + 1], t);
    out.fwd.lerpVectors(this.t[i], this.t[i + 1], t).normalize();
    out.up.lerpVectors(this.u[i], this.u[i + 1], t).normalize();
    out.right.crossVectors(out.fwd, out.up);
    return out;
  }
  // ponto na parede, a "h" metros dela; up aponta para o centro do tubo
  place(s, th, h, out) {
    this.center(s, out);
    const ca = Math.cos(th), sa = Math.sin(th), u = _u.copy(out.up);
    out.up.multiplyScalar(ca).addScaledVector(out.right, -sa);
    out.right.multiplyScalar(ca).addScaledVector(u, sa);
    out.pos.addScaledVector(out.up, -(this.radius(s, th) - h));
    return out;
  }
  // corte irregular do teto na saída (ângulo a partir do qual não há rocha)
  cut(s) { return s < this.open ? 9 : lerp(Math.PI, 1.5, smooth(this.open, this.open + 16, s)) + 0.28 * fbm(s * 0.35, 4, 1, 3); }
}
