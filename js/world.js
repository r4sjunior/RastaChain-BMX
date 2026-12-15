// O mini-planeta: terreno, pista com rampas, montanhas, lagoa, acampamento, sound system e boca da caverna.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, RK, makeFrame } from './track.js';
import { groundMaterial, waterMaterial, U } from './materials.js';
import { lerp, smooth, fbm, ridge, noise3, rng, TAU, CEL } from './util.js';
import * as P from './props.js';
import { arvore } from './flora.js';
import { enfeitar } from './fase.js';

const V = THREE.Vector3, C = (h) => new THREE.Color(h);
const SOIL = C(0x95502f), SOIL_D = C(0x6e3521), TRACK = C(0xcf8f58), TRACK_L = C(0xdfa877), GRASS = C(0x5d7237), GRASS_D = C(0x42542b), ROCK = C(0xa89a86), ROCK_D = C(0x7c6f62), MUD = C(0x5c3a26);
const CORES = [SOIL, SOIL_D, TRACK, TRACK_L, GRASS, GRASS_D, ROCK, ROCK_D];
let _veg; const vegetacao = () => { if (!_veg) { _veg = P.makeVegetation(); for (const g of [..._veg.trees.flatMap((t) => [t.wood, t.leaves]), _veg.fern.wood, _veg.fern.leaves, _veg.tuft, _veg.bush, _veg.mWood, _veg.mLeaf, _veg.mGrass, _veg.mFrond]) g.userData.fixo = true; } return _veg; };
const Y = new V(0, 1, 0), _t = new THREE.Color(), _t2 = new THREE.Color(), _d = new V();

export class Planet {
  constructor(track, estado) {
    this.e = estado; CORES.forEach((c, i) => c.set(estado.pal[i])); this.capim = estado.pal[8]; this.marcos = [];
    MUD.copy(SOIL_D).multiplyScalar(0.62);
    this.t = track; this.scene = new THREE.Scene(); this.f = makeFrame(); this.rnd = rng(77);
    this.anim = []; this.smoke = []; this.speakers = [];
    this.plan();
    this.buildTerrain(); this.buildRibbon(); this.buildMouth(); this.buildProps(); this.buildLights();
  }

  // escolhe as áreas livres (longe da pista) e o que vai em cada uma
  plan() {
    const pts = [], n = 2600, g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), d = new V(Math.cos(i * g) * r, y, Math.sin(i * g) * r), q = this.t.nearest(d);
      pts.push({ d, dist: q.d, s: q.s });
    }
    pts.sort((a, b) => b.dist - a.dist); this.pts = pts;
    const pick = [];
    for (const p of pts) { if (pick.length >= 14) break; if (p.dist > 5.6 && pick.every((q) => q.d.angleTo(p.d) * R > 8.2)) pick.push(p); }
    if (this.e.pontos) { // monumentos nas áreas maiores; o resto vira mata, morro, acampamento e sound system
      const pts = this.e.pontos, rest = [this.e.uf === 'MA' ? 'mata' : 'som', 'mata', 'camp'], boca = this.t.up[Math.round((this.t.L - 3) / this.t.ds) % this.t.N], m = (a, b) => a.angleTo(b) * R;
      let mon = []; for (let sep = 14; sep > 8 && mon.length < pts.length; sep -= 0.5) { mon = []; for (const p of this.pts) { if (mon.length >= pts.length || p.dist < 8.4) break; if (m(p.d, boca) > 13.5 && mon.every((q) => m(q.d, p.d) > sep)) mon.push(p); } }
      const livres = []; for (const p of this.pts) { if (livres.length >= 11 || p.dist < 5.6) break; if (mon.every((q) => m(q.d, p.d) > 9.2) && livres.every((q) => m(q.d, p.d) > 8)) livres.push(p); }
      const perto = (p) => Math.min(...mon.map((q) => m(q.d, p.d))), monteOk = livres.filter((p) => perto(p) > 11.5).slice(0, 2), outros = livres.filter((p) => !monteOk.includes(p)), tipos = new Map(); monteOk.forEach((p) => tipos.set(p, 'monte')); rest.forEach((k, i) => outros[i] && tipos.set(outros[i], k));
      this.areas = [...mon, ...livres].map((p, i) => {
        const a = { kind: tipos.get(p) || 'mata', d: p.d, dist: p.dist, r: Math.min(p.dist - 4.3, 5.2), h0: this.t.baseH(p.s) + 0.1 };
        if (i < pts.length) { a.ponto = pts[i]; a.kind = 'ponto'; a.base = pts[i][3] || ''; const viz = Math.min(99, ...mon.filter((q) => q !== p).map((q) => m(q.d, p.d))); a.sc = Math.min(1.4, (p.dist - 4.8) / 5, viz / 9.4); a.r = Math.min(p.dist - 4.6, 5 * a.sc); if (a.base === 'monte') a.h0 += 2.3 * a.sc; if (a.base === 'agua') a.h0 -= 0.3; }
        return a;
      });
      return;
    }
    const kinds = ['monte', 'lagoa', 'camp', 'monte', 'som'];
    this.areas = pick.map((p, i) => ({ kind: kinds[i] || (i === 7 ? 'monte' : 'mata'), d: p.d, dist: p.dist, r: Math.min(p.dist - 4.3, 5.2) }));
  }
  area(k) { return this.areas.filter((a) => a.kind === k); }

  // altura do terreno e quanto de rocha/grama há em cada direção
  terrain(d, q = this.t.nearest(d)) {
    const base = this.t.baseH(q.s), free = smooth(4.6, 7.5, q.d);
    const dunas = this.e.relevo === 'dunas', onda = dunas ? free * (1.5 * Math.pow(ridge(d.x * 1.9 + 2, d.y * 2.6, d.z * 1.9, 2), 1.5) - 0.2) : free * (fbm(d.x * 3, d.y * 3, d.z * 3, 4) * 1.5);
    let h = base - 0.1 + onda + 0.12 * fbm(d.x * 14, d.y * 14, d.z * 14, 2) * smooth(3.5, 5, q.d), rock = 0, wet = 0;
    for (const a of this.areas) {
      const ang = d.angleTo(a.d), k = ang * R / a.r; if (k > 1.5) continue;
      if (a.kind === 'ponto') { // chão plano de verdade (tangente ao planeta) para o monumento não flutuar nas pontas
        const pl = (R + a.h0) / Math.cos(ang) - R;
        if (a.base === 'monte') { const n = k + 0.14 * fbm(d.x * 6, d.y * 6, d.z * 6, 3); h = lerp(h, pl, smooth(1.12, 0.66, n)); rock = Math.max(rock, smooth(0.62, 0.74, n) * smooth(1.16, 0.95, n)); }
        else if (a.base === 'agua') { h = lerp(h, pl + 0.16, smooth(1.35, 1.0, k)); h = lerp(h, pl - 1.3, smooth(0.99, 0.8, k)); wet = Math.max(wet, smooth(1.02, 0.86, k)); }
        else h = lerp(h, pl, smooth(1.25, 0.92, k));
        continue;
      }
      if (a.kind === 'monte') {
        const m = smooth(1.25, 0.15, k + 0.25 * fbm(d.x * 5, d.y * 5, d.z * 5, 3));
        const z = m * (1.5 + a.r * 0.75 * (0.35 + 1.1 * ridge(d.x * 3.2 + 4, d.y * 3.2, d.z * 3.2, 4)));
        h += Math.round(z * 1.6) / 1.6 * 0.4 + z * 0.6; rock = Math.max(rock, smooth(0.12, 0.45, m));
      } else if (a.kind === 'lagoa') { h = lerp(h, base - 1.5, smooth(1.0, 0.6, k)); wet = Math.max(wet, smooth(1.15, 0.9, k)); }
      else if (a.kind !== 'mata') h = lerp(h, base + 0.05, smooth(1.2, 0.7, k));
    }
    h = lerp(this.t.baseH(q.s) - 0.75, h, smooth(3.3, 4.7, q.d)); // por baixo da faixa da pista o terreno some
    const gn = fbm(d.x * 4.2 + 9, d.y * 4.2, d.z * 4.2, 3);
    const gk = (0.35 - this.capim) * 0.6; let grass = smooth(-0.02 + gk, 0.2 + gk, gn + (q.d - 7) * 0.03) * smooth(4.8, 6, q.d);
    for (const a of this.areas) {
      const k = d.angleTo(a.d) * R / a.r;
      if (a.kind === 'mata') grass = Math.max(grass, smooth(1.35, 0.8, k + gn * 0.5) * smooth(4.5, 5.6, q.d));
      else if (a.kind === 'ponto' && a.base === 'agua') grass *= smooth(1.05, 1.4, k + gn * 0.3);
      else if (a.kind === 'camp' || a.kind === 'som') grass *= smooth(0.8, 1.3, k);
    }
    return { h, rock, wet, grass: grass * (1 - rock * 0.75), q };
  }
  ground(d) { return this.terrain(d).h; }

  buildTerrain() {
    const seg = Math.round(104 * RK); let g = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5);
    const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), rk = new Float32Array(n), d = new V(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      d.set(Math.tan(p.getX(i) * 0.7854), Math.tan(p.getY(i) * 0.7854), Math.tan(p.getZ(i) * 0.7854)).normalize();
      const t = this.terrain(d), r = R + t.h; p.setXYZ(i, d.x * r, d.y * r, d.z * r);
      const m = 0.5 + 0.5 * fbm(d.x * 7, d.y * 7, d.z * 7, 3);
      c.lerpColors(SOIL_D, SOIL, m).lerp(t.q.d < 8 ? GRASS : GRASS_D, t.grass * 0.9).lerp(_t.lerpColors(ROCK_D, ROCK, m), t.rock).lerp(MUD, t.wet * 0.8);
      c.toArray(col, i * 3); rk[i] = t.rock;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aRock', new THREE.BufferAttribute(rk, 1)); g.computeVertexNormals();
    this.mat = groundMaterial({ side: THREE.DoubleSide });
    const m = (this.land = new THREE.Mesh(g, this.mat)); m.castShadow = m.receiveShadow = true; this.scene.add(m);
  }

  // faixa da pista com cantos vivos nas rampas (bloco de terra, como no vídeo)
  buildRibbon() {
    const t = this.t, S = [], n = Math.round(t.L / 0.28); for (let i = 0; i <= n; i++) S.push((i / n) * t.L);
    for (const r of t.ramps) for (const e of [r.s + r.up, r.s + r.up + r.gap]) S.push(e - 0.012, e + 0.012);
    S.sort((a, b) => a - b);
    const X = [-5, -4.6, -4.2, -3.8, -3.4, -3.05, -2.78, -2.62, -2.46, -2.1, -1.6, -1, -0.4, 0.4, 1, 1.6, 2.1, 2.46, 2.62, 2.78, 3.05, 3.4, 3.8, 4.2, 4.6, 5];
    const pos = [], col = [], rk = [], sx = [], idx = [], f = this.f, c = new THREE.Color(), W = X.length;
    for (const s of S) for (const x of X) {
      const e = Math.abs(x), end = s % t.L, rough = 0.07 * fbm(Math.sin(end / t.L * TAU) * 24, x * 0.9, Math.cos(end / t.L * TAU) * 24, 3) * smooth(0.6, 3, e);
      t.place(s, x, t.H(s, x) + rough, f); pos.push(f.pos.x, f.pos.y, f.pos.z);
      const q = fbm(f.pos.x * 0.5, f.pos.y * 0.5, f.pos.z * 0.5, 3), w = smooth(3.2, 2.2, e + q * 1.4), rut = 0.5 + 0.5 * noise3(f.pos.x * 0.6, x * 3, f.pos.z * 0.6);
      c.lerpColors(SOIL_D, SOIL, 0.5 + q).lerp(_t.lerpColors(TRACK, TRACK_L, rut), w); col.push(c.r, c.g, c.b); rk.push(0); sx.push(s, x);
    }
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = a + 1, d = a + W, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g0 = new THREE.BufferGeometry();
    g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g0.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g0.setAttribute('aRock', new THREE.Float32BufferAttribute(rk, 1)); g0.setIndex(idx); const pv = this.e.piso && this.e.piso !== 'terra' ? this.e.piso : ''; if (pv) g0.setAttribute('aP', new THREE.Float32BufferAttribute(sx, 2));
    const g = creased(g0, 0.62), N = g.attributes.normal, p = g.attributes.position, k = g.attributes.color, q = new V();
    // faces verticais dos blocos: terra vermelha exposta
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).normalize(); const up = Math.abs(q.x * N.getX(i) + q.y * N.getY(i) + q.z * N.getZ(i));
      if (up < 0.6) { _t.fromBufferAttribute(k, i).lerp(SOIL, smooth(0.6, 0.35, up)); k.setXYZ(i, _t.r, _t.g, _t.b); }
    }
    const m = new THREE.Mesh(g, pv ? groundMaterial({ side: THREE.DoubleSide, piso: pv }) : this.mat); m.castShadow = m.receiveShadow = true; this.scene.add(m);
  }

  // boca da caverna: montanha em arco por cima da pista
  buildMouth() {
    const t = this.t, f = this.f;
    const prof = new THREE.CatmullRomCurve3([[0.5, 2.9], [-3, 3.1], [-6, 3.4], [-8.6, 4.1], [-9.2, 5.4], [-7.6, 7.4], [-4.5, 8.8], [-1, 9.2], [2, 7.8], [4.5, 5.6], [6, 3.2], [6.6, 0.5]].map(([z, r]) => new V(z, r, 0)));
    const A = 72, B = 90, pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const a = lerp(-0.22, Math.PI + 0.22, i / A), q = prof.getPoint(j / B), inside = j / B < 0.3;
      const x = Math.cos(a), y = Math.sin(a), n = fbm(x * 2.1 + 3, y * 2.1, q.x * 0.32, 4), rd = ridge(x * 2.4, y * 2.4 + 7, q.x * 0.4, 4);
      const out = smooth(4.2, 6.5, q.y + 1) * (inside ? 0 : 1);
      const r = q.y + 0.5 * n + (n * 2.1 + (rd - 0.45) * 2.6) * out, z = q.x + n * 1.2 * out;
      t.place(t.L + z, x * r, t.baseH(0) + y * r, f); pos.push(f.pos.x, f.pos.y, f.pos.z);
      c.lerpColors(ROCK_D, ROCK, 0.5 + n).multiplyScalar(0.02 + 0.9 * (inside ? smooth(-1, -8.6, q.x) : 1));
      c.lerp(GRASS_D, !inside && y > 0.35 ? smooth(0.05, 0.3, fbm(x * 3, y * 3, z * 0.4 + 5, 3)) * 0.65 : 0); col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + 1, d = a + B + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, groundMaterial({ rock: 1, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; this.scene.add(m);
    // fundo preto do túnel
    t.place(t.L - 2.5, 0, t.baseH(0) + 0.5, f);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.9, 30), new THREE.MeshBasicMaterial({ color: 0x020304, side: THREE.DoubleSide }));
    disc.position.copy(f.pos); disc.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.right, f.up, f.fwd.clone().negate())); this.scene.add(disc);
  }

  // põe um objeto em pé no terreno, olhando para "look" (direção) se houver
  stand(o, d, { sink = 0, look = null, spin = 0, scale = 1 } = {}) {
    const up = d.clone().normalize(); o.position.copy(up).multiplyScalar(R + this.ground(up) - sink);
    if (look) { const z = look.clone().addScaledVector(up, -look.dot(up)).normalize(), x = new V().crossVectors(up, z); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)); } else o.quaternion.setFromUnitVectors(Y, up);
    o.rotateY(spin); o.scale.setScalar(scale); this.scene.add(o);
    return o;
  }
  // direção deslocada de "d" por (x, z) metros no plano local
  off(d, x, z) { const a = new V(0.31, 0.87, -0.39).cross(d).normalize(), b = new V().crossVectors(d, a); return d.clone().addScaledVector(a, x / R).addScaledVector(b, z / R).normalize(); }
  toTrack(d) { const q = this.t.nearest(d); return this.t.up[Math.round(q.s / this.t.ds) % this.t.N].clone().sub(d); }

  buildProps() {
    const r = this.rnd, veg = vegetacao(), tipos = this.e.mata || [0, 1, 2], trees = tipos.map(() => []), ferns = [], tufts = [], bushes = [], rocks = [], big = [];
    const add = (arr, d, scale, sink, o = {}) => arr.push({ pos: d.clone().multiplyScalar(R + this.ground(d) - sink), up: d.clone(), scale, spin: r() * 6.28, ...o });
    const tom = this.e.pontos ? new THREE.Color(Math.min(2, GRASS.r / 0.11), Math.min(1.6, GRASS.g / 0.168), Math.min(1.6, GRASS.b / 0.038)) : C(0xffffff); // capim na cor do bioma
    const shade = (k) => C(0xffffff).multiplyScalar(1 - r() * k), verde = (k) => tom.clone().multiplyScalar(1 - r() * k), esparsa = this.e.mata ? 0.035 : 0;
    const nearMouth = (q) => q.d < 10 && (q.s > this.t.L - 12 || q.s < 14);
    const inArea = (d, k, m) => this.areas.some((a) => k.includes(a.kind) && d.angleTo(a.d) * R < a.r * m);
    const placed = [];
    for (const p of this.pts) {
      if (p.dist < 4.9) continue;
      const d = this.off(p.d, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6), t = this.terrain(d);
      if (nearMouth(t.q) || t.q.d < 4.8) continue;
      const wood = inArea(d, ['mata'], 1.25), busy = inArea(d, ['camp', 'som'], 0.95) || inArea(d, ['lagoa'], 1.08) || inArea(d, ['ponto'], 1.12);
      if (!busy && t.rock < 0.35 && t.q.d > 5.6 && (wood ? r() < 0.42 : t.grass > 0.4 ? r() < 0.13 : r() < esparsa) && placed.every((q) => q.distanceTo(d) * R > 1.5)) {
        placed.push(d); add(trees[Math.floor(r() * trees.length)], d, 0.72 + r() * 0.42, 0.1, { tint: shade(0.3) });
      } else if (!busy && t.grass > 0.25 && t.rock < 0.5) {
        if (r() < 0.07) { if (t.q.d > 6 && (!this.e.pontos || this.capim > 0.8)) add(ferns, d, 0.6 + r() * 0.4, 0.1); } else if (r() < 0.75) add(r() < 0.35 ? bushes : tufts, d, 0.6 + r() * 0.6, 0.05, { tint: verde(0.4) });
      } else if (t.rock > 0.5 && r() < 0.12) add(tufts, d, 0.4 + r() * 0.3, 0.05, { tint: 0xc8c090 });
      if (!busy && r() < 0.05) add(rocks, d, new V(0.2 + r() * 0.4, 0.18 + r() * 0.3, 0.2 + r() * 0.4), 0.05);
    }
    for (const a of this.area('mata')) for (let i = 0; i < 70; i++) { // capim fechado no chão da mata
      const an = r() * 6.28, q = Math.sqrt(r()) * a.r * 1.2, d = this.off(a.d, Math.cos(an) * q, Math.sin(an) * q), t = this.t.nearest(d);
      if (t.d > 4.9 && !nearMouth(t)) add(r() < 0.4 ? bushes : tufts, d, 0.55 + r() * 0.65, 0.05, { tint: verde(0.45) });
    }

    // lagoa com píer, troncos e capim na beira
    for (const a of this.area('lagoa')) {
      const q = this.t.nearest(a.d), lvl = R + this.t.baseH(q.s) - 0.42, to = this.toTrack(a.d);
      const w = new THREE.Mesh(new THREE.SphereGeometry(lvl, 48, 14, 0, TAU, 0, (a.r * 1.12) / R), waterMaterial()); w.quaternion.setFromUnitVectors(Y, a.d); w.receiveShadow = true; this.scene.add(w);
      const side = a.d.clone().addScaledVector(to.clone().normalize(), (a.r * 0.95) / R).normalize();
      const dk = this.stand(P.dock(), side, { look: to.clone().negate() }); dk.position.copy(side).multiplyScalar(lvl - 0.12);
      for (let i = 0; i < 11; i++) {
        const an = (i / 11) * 6.28, d = this.off(a.d, Math.cos(an) * a.r * 1.06, Math.sin(an) * a.r * 1.06);
        if (d.distanceTo(side) * R < 1.7 || this.t.nearest(d).d < 4.4) continue;
        if (i % 3 === 0) this.stand(P.log(1.5 + r(), 0.12), d, { look: d.clone().sub(a.d), sink: 0.02 });
        else for (let k = 0; k < 4; k++) add(k % 2 ? bushes : tufts, this.off(d, (r() - 0.5) * 1.1, (r() - 0.5) * 1.1), 0.5 + r() * 0.5, 0.08);
      }
    }
    // espelho d'água dos pontos turísticos
    for (const a of this.areas) if (a.base === 'agua') { const w = new THREE.Mesh(new THREE.CircleGeometry(a.r * 1.0, 40).rotateX(-Math.PI / 2), waterMaterial(this.e.agua)); w.position.copy(a.d).multiplyScalar(R + a.h0); w.quaternion.setFromUnitVectors(Y, a.d); w.receiveShadow = true; this.scene.add(w); }
    if (this.e.pontos) enfeitar(this);
    // acampamento
    for (const a of this.area('camp')) {
      const q = a.r * 0.62, at = (an, k = 1) => this.off(a.d, Math.cos(an) * q * k, Math.sin(an) * q * k), see = (d) => a.d.clone().sub(d);
      for (const [an, c] of [[0.2, 0x6b6a3e], [1.5, 0x8a7a4a]]) this.stand(P.tent(c), at(an), { look: see(at(an)), scale: 0.95 });
      this.stand(P.domeTent(), at(3), { look: see(at(3)), scale: 0.9 });
      const fire = this.stand(P.campfire(), a.d);
      this.anim.push((t) => fire.userData.flame.scale.set(1, 1 + 0.25 * Math.sin(t * 17) * Math.sin(t * 11), 1));
      this.smoke.push({ pos: fire.position.clone(), up: a.d.clone(), rate: 5, size: 0.35, grow: 1.4, a: 0.2, spread: 0.1 });
      this.stand(P.log(1.4), at(4.2, 0.6), { look: see(at(4.2)) }); this.stand(P.log(1.2), at(5.2, 0.65), { look: see(at(5.2)) });
      this.stand(P.waterTank(), at(4.7, 1.3), { scale: 0.85 });
    }
    // sound system da Tribo, virado para a pista
    for (const a of this.area('som')) {
      const to = this.toTrack(a.d), ss = this.stand(P.soundSystem(), a.d, { look: to, scale: 1.15 }), sd = new V().crossVectors(a.d, to).normalize();
      ss.traverse((o) => { if (o.userData.beat) this.speakers.push(o); });
      for (const x of [-2.6, 2.6]) { const fl = this.stand(P.flag(), a.d.clone().addScaledVector(sd, x / R).normalize(), { look: to, sink: 0.15 }); this.anim.push((t) => P.waveFlag(fl, t + x)); }
    }
    // bandeiras na boca da caverna e nas rampas
    for (const [s, x] of [[this.t.L - 13, -4.6], [this.t.L - 13, 4.6], ...this.t.ramps.map((q) => [q.s + q.up, 4.4])]) {
      this.t.place(s, x, 0, this.f); const fl = this.stand(P.flag(), this.f.up, { look: this.f.fwd.clone().negate(), sink: 0.15 }); this.anim.push((t) => P.waveFlag(fl, t + s));
    }
    // pedrões encostados nas montanhas, com névoa
    for (const a of this.area('monte')) {
      for (let i = 0; i < 3; i++) { const an = r() * 6.28, d = this.off(a.d, Math.cos(an) * a.r * 0.55, Math.sin(an) * a.r * 0.55); add(big, d, new V(1.1 + r() * 0.9, 1.3 + r() * 1.4, 1 + r() * 0.8), 0.3); }
      this.smoke.push({ pos: a.d.clone().multiplyScalar(R + this.ground(a.d) * 0.8 + 0.5), up: a.d.clone(), rate: 2.2, size: 1.3, grow: 1.1, a: 0.13, spread: 2 });
    }

    const rockM = P.rockMat(), grey = (g) => P.paint(g, this.e.pontos ? this.e.pal[6] : 0x9c8f7d), S = this.scene;
    if (this.e.mata) trees.forEach((l, i) => { if (l.length) for (const [g, m] of arvore(tipos[i])) S.add(P.scatter(g, m, l)); });
    else trees.forEach((l, i) => { if (l.length) S.add(P.scatter(veg.trees[i].wood, veg.mWood, l), P.scatter(veg.trees[i].leaves, veg.mLeaf, l)); });
    if (ferns.length) S.add(P.scatter(veg.fern.wood, veg.mWood, ferns), P.scatter(veg.fern.leaves, veg.mFrond, ferns));
    S.add(P.scatter(veg.tuft, veg.mGrass, tufts, { cast: false }), P.scatter(veg.bush, veg.mGrass, bushes), P.scatter(grey(P.rockGeo(3, 3)), rockM, rocks), P.scatter(grey(P.rockGeo(8, 5, 0.6)), rockM, big));
    this.plane = P.plane(); this.birds = new P.Flock(12, 0.5, 0x14161c); S.add(this.plane, this.birds.m);
  }

  buildLights() {
    this.sun = new THREE.DirectionalLight(0xffffff, 3); const s = this.sun.shadow;
    s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -25 * RK; s.camera.right = s.camera.top = 25 * RK; s.camera.near = 5; s.camera.far = 120; s.bias = -0.0006; s.normalBias = 0.05;
    this.sun.castShadow = true; this.hemi = new THREE.HemisphereLight(0xffffff, 0x886655, 1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.sunDir = new V(0, 1, 0);
  }
  // o sol acompanha a câmera: a face visível do planeta fica sempre iluminada
  light(day, storm, up, fwd, right, k) {
    _d.copy(up).multiplyScalar(0.8).addScaledVector(right, -0.62).addScaledVector(fwd, 0.34).normalize(); this.sunDir.lerp(_d, k).normalize();
    this.sun.position.copy(this.sunDir).multiplyScalar(60);
    this.sun.color.lerp(_t.set(day.sun).lerp(_t2.set(0x9fb0c4), storm * 0.8), 0.2); this.sun.intensity = lerp(this.sun.intensity, day.sunI * (1 - storm * 0.72), 0.2);
    this.hemi.position.copy(up); this.hemi.color.lerp(_t.set(day.amb), 0.2); this.hemi.groundColor.lerp(_t.set(day.gnd), 0.2); this.hemi.intensity = lerp(this.hemi.intensity, day.ambI * (CEL ? 1.35 : 1) * (1 - storm * 0.35), 0.2);
  }
  update(t, beat) {
    U.time.value = t; for (const a of this.anim) a(t);
    for (const s of this.speakers) s.scale.setScalar(1 + 0.12 * beat);
  }
}

// normais com canto vivo: separa vértices quando as faces dobram mais que o ângulo
export function creased(g, angle) {
  const n = g.toNonIndexed(), p = n.attributes.position, c = Math.cos(angle), fn = [], map = new Map(), a = new V(), b = new V(), d = new V(), keys = [];
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2); fn.push(new V().crossVectors(b.clone().sub(a), d.clone().sub(a))); }
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, l = map.get(k), f = (i / 3) | 0;
    keys.push(k); if (l) l.push(f); else map.set(k, [f]);
  }
  const un = fn.map((f) => f.clone().normalize()), N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const f = (i / 3) | 0; a.set(0, 0, 0); for (const q of map.get(keys[i])) if (un[q].dot(un[f]) > c) a.add(fn[q]); a.normalize().toArray(N, i * 3); }
  n.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return n;
}
