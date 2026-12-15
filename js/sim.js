// Física e regras: o rasta vive em coordenadas da pista — s (para a frente), l (lateral: metros no planeta,
// ângulo na parede da caverna) e y (altura). Não depende de gráficos.
import { clamp, damp, mod, wrapPi, smooth, TAU } from './util.js';

export const LAPS = 3;
export const WORD = 'CRYPTORASTAS'; // as letras espalhadas pela volta, na ordem do percurso
const G_PLANET = 14, G_CAVE = 17;

export class Sim {
  constructor(planet, cave) {
    this.pt = planet; this.ct = cave; this.ev = [];
    this.coins = this.layCoins(); this.letters = this.layLetters();
    this.reset();
  }
  layCoins() {
    const c = [], P = this.pt, C = this.ct, put = (w, s, l, h) => c.push({ w, s: w === 'planet' ? mod(s, P.L) : s, l, h, got: false });
    for (const r of P.ramps) for (let i = 0; i < 6; i++) { const u = i / 5; put('planet', r.s + r.up + u * (r.gap + 3), 0, r.h + 1 + 2.1 * Math.sin(Math.PI * (0.12 + u * 0.75))); } // arco em cima do vão
    for (const z of P.logs) for (let i = 0; i < 6; i++) put('planet', z.s - 4 + i * 1.6, -Math.sign(z.x) * 1.5, 0.9); // do lado livre do tronco
    for (const z of P.rollers) if (z.n === 3) for (let i = 0; i < 6; i++) put('planet', z.s + i * 2, Math.sin(i * 0.8) * 1.2, 1.2);
    put('planet', P.food, 0, 3.1); c[c.length - 1].food = true; // comida típica: só pulando
    const line = (a, b, f, st = 2.6) => { for (let s = a; s < b; s += st) put('cave', s, C.mir * f((s - a) / (b - a)), 1); };
    const K = C.K; line(12 * K, 28 * K, (u) => -0.5 * Math.sin(u * 3)); line(34 * K, 58 * K, (u) => -1.5 * Math.sin(u * Math.PI)); line(88 * K, 124 * K, (u) => 1.6 * Math.sin(u * Math.PI)); line(148 * K, 178 * K, (u) => -1.45 * Math.sin(u * Math.PI)); line(200 * K, 232 * K, (u) => 1.5 * Math.sin(u * Math.PI)); line(C.L - 44, C.L - 8, () => 0, 3);
    for (const r of C.ramps) for (let i = 0; i < 4; i++) put('cave', r.s + r.up + i * 2, 0, r.h + 1.5 - Math.abs(i - 1.5) * 0.25);
    return c;
  }
  // 5 letras no planeta + 7 na caverna; ficam pegas de uma volta para a outra
  layLetters() {
    const P = this.pt.letterSpots(5).map((o) => ({ ...o, w: 'planet' })), C = this.ct.letterSpots(WORD.length - P.length).map((o) => ({ ...o, w: 'cave' }));
    return [...P, ...C].map((o, i) => ({ ...o, ch: WORD[i], i, got: false }));
  }
  reset() {
    Object.assign(this, { mode: 'planet', s: 14, l: 0, vs: 0, vl: 0, vh: 0, air: false, airT: 0, flip: 0, spin: 0, flipV: 0, spinV: 0, crash: 0, safe: 0, lap: 1, time: 0, score: 0, coinsGot: 0, foods: 0, tricks: 0, falls: 0, turbo: 0.5, turboOn: false, wallT: 0, loopRef: 0, pitch: 0, big: false, over: false, dist: 0, combo: 0, maxAir: 0 });
    this.y = this.H(this.s, 0); this.refill(); this.ev.length = 0; this.word = 0; this.mud = false; for (const c of this.letters) c.got = false;
  }
  refill() { for (const c of this.coins) c.got = false; }
  emit(type, o = {}) { this.ev.push({ type, ...o }); }
  H(s, l) { return this.mode === 'planet' ? this.pt.H(s, l) : -this.ct.radius(s, l); }
  ramps() { return this.mode === 'planet' ? this.pt.ramps : this.ct.ramps; }
  slope(s = this.s, l = this.l) { return (this.H(s, l) - this.H(s - 0.3, l)) / 0.3; }
  get h() { return this.y - this.H(this.s, this.l); }
  // distância lateral em metros entre a posição e um ponto da pista
  side(l) { return this.mode === 'planet' ? this.l - l : wrapPi(this.l - l) * this.ct.rad(this.s); }

  step(dt, i) {
    if (this.over) i = { x: 0, gas: 0.6 };
    this.time += this.over ? 0 : dt;
    if (this.crash > 0) { this.crash += dt; this.vs = damp(this.vs, 0, 3, dt); if (this.crash > 1.5) this.respawn(); return; }
    this.safe = Math.max(0, this.safe - dt);
    const cave = this.mode === 'cave', P = this.pt, C = this.ct, rad = cave ? C.rad(this.s) : 1;

    // velocidade
    this.turboOn = !!i.turbo && this.turbo > 0.01 && !this.over; if (this.turboOn) this.turbo = Math.max(0, this.turbo - dt * 0.34);
    const top = (cave ? 17.5 : 12.5) * (this.turboOn ? 1.32 : 1) * (this.over ? 0.8 : 1);
    this.mud = !cave && !this.air && !this.crash && P.inMud(this.s, this.l);
    if (this.mud && this.vs > 6) this.vs -= (this.vs - 6) * 2.6 * dt; // poça de lama: a roda afunda
    if (!this.air) {
      const off = !cave && Math.abs(this.l) > 3.5, goal = this.mud ? Math.min(top, 6) : off ? Math.min(top, 7.5) : top;
      if (i.brake) this.vs = Math.max(0, this.vs - 16 * dt);
      else if (i.gas) this.vs += (goal - this.vs) * (this.vs > goal ? 1.3 : this.turboOn ? 2.2 : 1) * dt * 1.1;
      else this.vs = Math.max(0, this.vs - 2.2 * dt);
    }
    if (cave && this.s > C.L - 70) this.vs = Math.max(this.vs, 15); // a saída sempre tem embalo

    // lateral
    const k = cave ? C.kappa(this.s) : P.kappa(this.s), hold = this.air ? 0.35 : 1;
    if (cave) {
      this.vl += (i.x * 31 * hold - 13 * Math.sin(this.l) * (this.air ? 0 : 1) - k * this.vs * this.vs * 0.42 * hold - this.vl * 2.3 * hold) * dt;
      const exit = smooth(C.open - 26, C.open - 4, this.s); // perto da saída a gravidade puxa para o chão
      if (exit > 0) { this.l = wrapPi(this.l); this.loopRef = 0; this.vl -= (34 * Math.sin(this.l / 2) + this.vl * 3) * exit * dt; const lim = 3.14 - exit * 2.15; if (Math.abs(this.l) > lim) { this.l = clamp(this.l, -lim, lim); this.vl *= 0.5; } }
    } else {
      this.vl = damp(this.vl, i.x * 7.2, this.air ? 1.6 : 7.5, dt); if (!this.air) this.vl -= k * this.vs * this.vs * 0.5 * dt;
    }
    const s0 = this.s, l0 = this.l, H0 = this.H(s0, l0);
    let l1 = l0 + (this.vl / rad) * dt;
    if (!cave) { const lim = 4.4 - 2.1 * smooth(P.L - 16, P.L - 9, s0); if (Math.abs(l1) > lim) { l1 = clamp(l1, -lim, lim); this.vl *= 0.4; } }
    if (this.H(s0, l1) > this.y + 0.35) { l1 = l0; this.vl = 0; } // encostou na lateral de um bloco
    this.l = l1; this.s = s0 + this.vs * dt; this.dist += this.vs * dt;

    // pulo
    if (i.jump && !this.air) { this.vh = Math.max(this.vh, 0) * 0.8 + (cave ? 6.6 : 5.6); this.y += 0.05; this.takeOff(true); }

    // chão × ar
    const H1 = this.H(this.s, this.l), g = cave ? G_CAVE : G_PLANET;
    if (this.air) {
      this.vh -= g * dt; this.y += this.vh * dt; this.airT += dt; this.rotate(dt, i);
      if (this.y <= H1) {
        const deep = H1 - this.y;
        if (deep > 0.55 && H1 - H0 > 0.3) { if (deep > 1.0 && !this.safe) return this.fall('PAREDE!'); this.vs *= 0.6; this.emit('scrape'); }
        this.y = H1; this.land();
      }
    } else {
      const fly = this.y + this.vh * dt - 0.5 * g * dt * dt;
      if (H1 - H0 > 0.4) { if (!this.safe) return this.fall('PAREDE!'); this.y = H1; }
      else if (fly - H1 > 0.09) { this.y = fly; this.takeOff(false); }
      else { this.y = H1; this.vh = clamp((H1 - H0) / dt, -9, 9); }
    }
    if (this.crash > 0) return;

    this.pitch = damp(this.pitch, this.air ? Math.atan2(this.vh, Math.max(6, this.vs)) * 0.55 : Math.atan(this.slope()), this.air ? 2.6 : 16, dt);
    this.collide(dt);

    if (cave) this.wall(dt);
    // troca de mundo: boca da caverna → túnel → paredão → céu do planeta
    if (!cave && this.s >= P.L - 4.2) {
      this.mode = 'cave'; this.s = 1; this.l = this.l / C.rad(1); this.vl = 0; this.y = this.H(this.s, this.l); this.air = false; this.flip = this.spin = 0; this.loopRef = 0; this.vs = Math.max(this.vs, 13); this.emit('cave');
    } else if (cave && this.s >= C.L) {
      this.wallEnd(); this.mode = 'planet'; this.s = P.exit; this.l = clamp(this.l * 2, -1.5, 1.5); this.vl = 0; this.y = 11.5; this.vh = 14.5; this.vs = 10; this.pitch = 1.15; this.takeOff(false); this.big = true; this.refill();
      this.lap++; this.emit('launch', { lap: this.lap }); if (this.lap > LAPS) { this.over = true; }
    }
  }

  takeOff(jump) { this.air = true; this.airT = 0; this.flip = this.spin = 0; this.flipV = this.spinV = 0; this.big = false; if (this.mode === 'cave') this.wallEnd(); this.emit(jump ? 'jump' : 'ramp', { v: this.vh }); }
  // giros: segurando, roda; soltando, o rasta completa ou desfaz sozinho
  rotate(dt, i) {
    const go = (a, inp, w) => {
      if (inp) return [a + inp * w * dt, inp * w];
      const f = a / TAU, n = Math.abs(f - Math.trunc(f)) > 0.3 ? Math.trunc(f) + Math.sign(f) : Math.trunc(f), d = n * TAU - a, st = w * 0.95 * dt; return [Math.abs(d) < st ? n * TAU : a + Math.sign(d) * st, 0];
    };
    [this.flip] = go(this.flip, i.flip || 0, 8.4); [this.spin] = go(this.spin, i.spin || 0, 8.2);
  }
  land() {
    const was = this.airT, big = this.big; this.air = false; this.big = false; this.vh = 0; this.maxAir = Math.max(this.maxAir, was);
    const rf = Math.abs(wrapPi(this.flip)), rs = Math.abs(wrapPi(this.spin));
    if ((rf > 1.25 || rs > 1.35) && !this.safe) return this.fall('CAIU TORTO!');
    const nf = Math.round(Math.abs(this.flip) / TAU), ns = Math.round(Math.abs(this.spin) / TAU), back = this.flip > 0; this.flip = wrapPi(this.flip); this.spin = wrapPi(this.spin);
    const num = ['', '', 'DUPLO ', 'TRIPLO ', 'QUÁDRUPLO '], name = [];
    if (nf) name.push((num[Math.min(nf, 4)] || '') + (back ? 'BACKFLIP' : 'FRONTFLIP')); if (ns) name.push(`${ns * 360}`);
    if (name.length) {
      const pts = Math.round((500 * nf * nf ** 0.4 + 400 * ns * ns ** 0.3) * (nf && ns ? 1.5 : 1) / 50) * 50; this.tricks += nf + ns; this.turbo = Math.min(1, this.turbo + 0.22 * (nf + ns)); this.points(pts); this.vs += 1.5;
      this.emit('trick', { name: name.join(' + '), pts });
    } else if (was > 0.85 && !big) { const pts = Math.round(was * 20) * 10; this.points(pts); this.emit('trick', { name: 'VOO LIMPO', pts, small: true }); }
    this.emit('land', { p: clamp(was / 1.5) });
  }
  points(n) { if (!this.over || n) this.score += n; }
  fall(why) { this.crash = 0.001; this.falls++; this.vl = 0; this.air = false; this.big = false; this.y = Math.max(this.y, this.H(this.s, this.l)); this.wallT = 0; this.emit('crash', { why }); }
  respawn() {
    for (const r of this.ramps()) if (this.s > r.s - 3 && this.s < r.s + r.up + r.gap + r.down) this.s = r.s + r.up + r.gap + r.down + 0.5; // volta depois do obstáculo
    this.s = this.mode === 'planet' ? Math.min(this.s + 1, this.pt.L - 8) : this.s + 1;
    Object.assign(this, { crash: 0, safe: 2, l: 0, vl: 0, vh: 0, vs: 7, air: false, flip: 0, spin: 0, pitch: 0, loopRef: 0 }); this.y = this.H(this.s, 0); this.emit('respawn');
  }

  collide() {
    const h = this.h, cave = this.mode === 'cave';
    for (const c of this.coins) {
      if (c.got || c.w !== this.mode || Math.abs(c.s - this.s) > 1 || Math.abs(this.side(c.l)) > 1.15) continue;
      const base = cave ? -this.ct.rad(c.s) : this.pt.baseH(c.s), me = this.y - base; // moeda: altura a partir do chão liso
      if (Math.abs(me + 0.9 - c.h) > 1.7) continue;
      c.got = true; if (c.food) { this.foods++; this.points(300); this.turbo = 1; this.emit('food', { c }); continue; }
      this.coinsGot++; this.points(50); this.turbo = Math.min(1, this.turbo + 0.035); this.emit('coin', { c });
    }
    for (const c of this.letters) {
      if (c.got || c.w !== this.mode || Math.abs(c.s - this.s) > 1.3 || Math.abs(this.side(c.l)) > 1.45) continue;
      const base = cave ? -this.ct.rad(c.s) : this.pt.baseH(c.s); if (Math.abs(this.y - base + 0.9 - c.h) > 1.9) continue;
      c.got = true; this.word++; this.points(250); this.turbo = Math.min(1, this.turbo + 0.15); this.emit('letter', { c });
      if (this.word === WORD.length) { this.points(5000); this.turbo = 1; this.emit('word'); }
    }
    if (this.safe > 0 || this.over) return;
    if (cave) {
      for (const z of this.hazards || []) if (Math.abs(z.s - this.s) < z.r * 0.8 + 0.25 && Math.abs(this.side(z.th)) < z.r + 0.2 && h < z.r * 0.9) return this.fall('PEDRA!');
      for (const z of this.ct.bars) if (Math.abs(z.s - this.s) < 0.35 && Math.abs(wrapPi(this.l)) < z.w && h < 0.55) return this.fall('CANCELA!');
    } else {
      for (const z of this.pt.logs) if (Math.abs(z.s - this.s) < 0.35 && Math.abs(this.l - z.x) < z.w + 0.15 && h < 0.3) return this.fall('TRONCO!');
      for (const z of this.pt.tires) if (Math.abs(z.s - this.s) < z.r + 0.1 && Math.abs(this.l - z.x) < z.r + 0.3 && h < 0.5) return this.fall('PNEUS!');
    }
  }
  // wallride e volta completa no tubo
  wall(dt) {
    if (!this.air && Math.abs(wrapPi(this.l)) > 1.05) this.wallT += dt; else if (this.wallT && Math.abs(wrapPi(this.l)) < 0.8) this.wallEnd();
    if (Math.abs(this.l - this.loopRef) >= TAU * 0.97) { this.loopRef = this.l; this.wallT = 0; this.points(1500); this.tricks++; this.turbo = 1; this.emit('trick', { name: 'VOLTA COMPLETA NO TUBO', pts: 1500 }); }
  }
  wallEnd() { const t = this.wallT; this.wallT = 0; if (t > 0.55) { const pts = Math.round(t * 30) * 10; this.points(pts); this.turbo = Math.min(1, this.turbo + t * 0.08); this.emit('trick', { name: 'WALLRIDE', pts, small: true }); } }

  // piloto automático: demonstração do menu
  auto() {
    const cave = this.mode === 'cave', o = { x: 0, gas: 1, flip: 0, spin: 0, jump: false, turbo: false };
    let goal = 0, best = 99; const alvo = (lista, max) => { for (const c of lista) { const d = c.s - this.s; if (!c.got && c.w === this.mode && d > 0.5 && d < max && d < best) { best = d; goal = c.l; } } }; alvo(this.letters, 16); if (best === 99) alvo(this.coins, 11); // letra à vista tem prioridade
    if (cave && this.s > this.ct.L - 60) goal = 0;
    const r = cave ? this.ct.rad(this.s) : 1;
    const fd = !cave && !this.air && this.coins.find((c) => c.food && !c.got); if (fd && fd.s - this.s > 0 && fd.s - this.s < this.vs * 0.32) o.jump = true;
    const near = (cave ? [...(this.hazards || []).map((z) => ({ s: z.s, l: z.th, w: z.r })), ...this.ct.bars.map((z) => ({ s: z.s, l: 0, w: z.w * r }))] : [...this.pt.logs.map((z) => ({ s: z.s, l: z.x, w: z.w })), ...this.pt.tires.map((z) => ({ s: z.s, l: z.x, w: z.r }))]).find((z) => { const d = z.s - this.s; return d > 0 && d < this.vs * 0.22 && Math.abs(this.side(z.l)) < z.w + 0.6; });
    if (near && !this.air) o.jump = true;
    const e = -this.side(goal); o.x = clamp(cave ? e * 1.1 - this.vl * 0.12 + Math.sin(this.l) * 0.42 + this.ct.kappa(this.s) * this.vs * this.vs * 0.0135 : e * 0.8, -1, 1);
    if (this.air) { const left = (this.vh + Math.sqrt(Math.max(0, this.vh ** 2 + 2 * (cave ? G_CAVE : G_PLANET) * Math.max(0, this.h)))) / (cave ? G_CAVE : G_PLANET); if (this.airT > 0.06 && left > 0.8 || (this.flip > 0.1 && mod(this.flip, TAU) > 0.1 && mod(this.flip, TAU) < 5.6)) o.flip = 1; }
    return o;
  }
}
