// A caverna: tubo de rocha com wallride, pedras, brilho vermelho, morcegos e a saída para o céu.
import * as THREE from 'three';
import { groundMaterial, detail } from './materials.js';
import { creased } from './world.js';
import { makeFrame } from './track.js';
import { clamp, lerp, smooth, fbm, rng, TAU } from './util.js';
import * as P from './props.js';
import { Tunel, TEMAS } from './tunel.js';
import { MAT, rupestre } from './obra.js';

const V = THREE.Vector3, C = (h) => new THREE.Color(h);
const STONE = C(0x9a8c7b), DARK = C(0x5a4c42), RED = C(0xa8391c), PALE = C(0xcabda6), _t = C(0), _v = new V();
let FOG = 0x07090c;

export class Cave {
  constructor(track, estado) {
    const [, , rocha, brilho, enfeite] = estado.gruta; this.brilho = brilho; this.enfeite = enfeite;
    STONE.set(rocha); DARK.set(rocha).multiplyScalar(0.36); RED.set(brilho); PALE.set(rocha).lerp(_t.set(0xfff4e0), 0.45);
    FOG = new THREE.Color(0x07090c).lerp(_t.set(brilho), 0.022).getHex();
    this.t = track; this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(FOG, 0.028); this.f = makeFrame();
    this.buildTube(); this.buildRocks(); this.buildLights(); this.enfeitar(enfeite, brilho); this.tunel = new Tunel(this, estado); this.tema = TEMAS[estado.uf][0];
    this.bats = new P.Flock(46, 0.42, 0x0c0a0a); this.scene.add(this.bats.m);
  }
  // trechos avermelhados de cada parede
  redAt(s, th) {
    th *= this.t.mir;
    const K = this.t.K; const a = smooth(14 * K, 30 * K, s) * (1 - smooth(70 * K, 88 * K, s)) * Math.max(0, -Math.sin(th)) + smooth(96 * K, 110 * K, s) * (1 - smooth(168 * K, 182 * K, s)) * Math.max(0, Math.sin(th));
    return a * smooth(0.5, 1.4, Math.abs(Math.atan2(Math.sin(th), Math.cos(th))));
  }

  // ponto exato na rocha (com a irregularidade da parede)
  parede(s, th, h = 0) {
    const f = this.f, a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); this.t.place(s, th, 0, f); const n1 = Math.abs(fbm(f.pos.x * 0.16, f.pos.y * 0.16, f.pos.z * 0.16, 4));
    f.pos.addScaledVector(f.up, h - (smooth(1.9, 2.9, a) * 1.6 * n1 + smooth(0.6, 1.5, a) * 0.1 * n1)); return f;
  }
  // formações de cada gruta: só enfeite, fora da linha de quem pedala no chão
  enfeitar(tipo, brilho) {
    if (!tipo) return; const r = rng(17), t = this.t, S = this.scene, fim = t.open - 6, list = [], lado = () => (r() < 0.5 ? -1 : 1), mat = () => { const m = groundMaterial({ rock: 1, bump: 0.8 }); m.emissive.copy(PALE).lerp(_t.set(brilho), 0.35); m.emissiveIntensity = 0.24; return m; };
    const por = (arr, s, th, sc, o = {}) => { const f = this.parede(s, th, -0.08); arr.push({ pos: f.pos.clone(), up: f.up.clone(), spin: r() * 6, scale: sc, ...o }); };
    if (tipo === 'estalactite' || tipo === 'agua') {
      const n = tipo === 'agua' ? 110 : 240; for (let i = 0; i < n; i++) { const teto = r() < 0.72, w = 0.18 + r() * r() * 0.5; por(list, 5 + r() * fim, teto ? Math.PI + (r() - 0.5) * 2.5 : lado() * (1.35 + r() * 0.5), new V(w, teto ? 1.1 + r() * 2.2 : 0.5 + r() * 1.1, w), { tint: new THREE.Color(1, 1, 1).multiplyScalar(0.65 + r() * 0.4) }); }
      S.add(P.scatter(P.paint(new THREE.ConeGeometry(1, 1, 7, 3).translate(0, 0.5, 0), PALE), mat(), list, { cast: false }));
    }
    if (tipo === 'cristal') {
      for (let i = 0; i < 70; i++) { const s = 5 + r() * fim, th = lado() * (1.2 + r() * 1.5); for (let j = 0; j < 4; j++) { const w = 0.1 + r() * 0.2; por(list, s + (r() - 0.5) * 0.8, th + (r() - 0.5) * 0.12, new V(w, 0.7 + r() * 1.7, w), { quat: new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.1, 0, (r() - 0.5) * 1.1)), tint: new THREE.Color(brilho).lerp(_t.set(0xffffff), r() * 0.6).multiplyScalar(0.45 + r() * 0.5) }); } }
      const g = P.paint(new THREE.CylinderGeometry(0.72, 1, 0.8, 6).translate(0, 0.4, 0), 0xffffff); S.add(P.scatter(g, new THREE.MeshBasicMaterial({ vertexColors: true }), list, { cast: false, receive: false }));
    }
    if (tipo === 'raiz' || tipo === 'urna') {
      const claro = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: tipo === 'urna' ? 0x4a3018 : 0x2c4a1c, emissiveIntensity: 0.22 }); return m; };
      for (let i = 0; i < 260; i++) { const w = 0.035 + r() * 0.07; por(list, 5 + r() * fim, Math.PI + (r() - 0.5) * 2.7, new V(w, 1.2 + r() * 2.6, w), { tint: r() < 0.55 ? 0x6a9a44 : 0x8a6a4a }); } S.add(P.scatter(P.paint(new THREE.CylinderGeometry(0.4, 1, 1, 5, 1).translate(0, 0.5, 0), 0xffffff), claro(), list, { cast: false }));
      const fl = []; for (let i = 0; i < 130; i++) por(fl, 5 + r() * fim, lado() * (1.15 + r() * 1.6), new V(0.3 + r() * 0.6, 0.16 + r() * 0.2, 0.3 + r() * 0.6), { tint: r() < 0.5 ? 0x5a9a40 : 0x7cac4c }); S.add(P.scatter(P.paint(P.rockGeo(4, 2, 0.8), 0xffffff), claro(), fl, { cast: false }));
      if (tipo === 'urna') { const u = []; for (let i = 0; i < 46; i++) por(u, 8 + r() * fim, lado() * (1 + r() * 0.5), 0.6 + r() * 0.6, { tint: r() < 0.5 ? 0xd0a070 : 0xb0704a }); S.add(P.scatter(P.paint(new THREE.LatheGeometry([[0, 0], [0.35, 0.05], [0.62, 0.45], [0.6, 0.8], [0.34, 1.1], [0.42, 1.25], [0.36, 1.25], [0.28, 1.1]].map(([a, b]) => new THREE.Vector2(a, b)), 14), 0xffffff), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x6a3a1c, emissiveIntensity: 0.2 }), u)); }
    }
    if (tipo === 'agua') for (let i = 0; i < 9; i++) { // quedas d'água escorrendo pelas paredes
      const s0 = 12 + i * (fim - 14) / 9, sd = i % 2 ? 1 : -1, w = 2.6 + r() * 2, pos = [], uv = [], idx = [], n = 16; for (let j = 0; j <= n; j++) for (const k of [0, 1]) { uv.push(k, j / n); const f = this.parede(s0 + (k - 0.5) * w * (1 - j * 0.015), sd * (2.85 - (j / n) * 0.95), 0.22); pos.push(f.pos.x, f.pos.y, f.pos.z); } for (let j = 0; j < n; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const novo = !this.matQueda, q = (this.matQueda ??= MAT.queda.clone());
      if (novo) { q.depthWrite = false; q.vertexShader = q.vertexShader.replace('varying vec3 p;', 'varying vec3 p; varying vec2 vU;').replace('p = position;', 'p = position; vU = uv;'); q.fragmentShader = q.fragmentShader.replace('varying vec3 p;', 'varying vec3 p; varying vec2 vU;').replace(/}$/, ' float bo = min(vU.x, 1. - vU.x) + (a - .55) * .35; gl_FragColor.a *= smoothstep(.02, .2, bo) * smoothstep(0., .12, vU.y) * smoothstep(1., .55, vU.y + (a - .5) * .4); }'); } // bordas e pé da queda se desfazem em névoa
      q.uniforms.uT = MAT.queda.uniforms.uT; q.uniforms.tD = { value: detail() }; q.uniforms.luz.value = 0.4; q.uniforms.tinta = { value: new THREE.Color(brilho).lerp(_t.set(0xffffff), 0.55) }; S.add(new THREE.Mesh(g, q));
    }
    if (tipo === 'pintura') for (let i = 0; i < 12; i++) { // painéis rupestres
      const s0 = 9 + i * (fim - 12) / 12, sd = i % 2 ? 1 : -1, pos = [], uv = [], idx = [], n = 16; for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const f = this.parede(s0 + (a / n) * 7.5, sd * (1.84 + (b / n) * 0.8), 0.16); pos.push(f.pos.x, f.pos.y, f.pos.z); uv.push(a / n, b / n); } for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const q = a * (n + 1) + b; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const c = document.createElement('canvas'); c.width = 512; c.height = 512; rupestre(c.getContext('2d'), 512, 512, i % 3 ? '#e8d4b0' : '#ff9a60', i + 3); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; S.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.16 })));
    }
  }

  buildTube() {
    const t = this.t, S = [], end = t.L + 0.2; for (let s = -0.01; s < end; s += 0.6) S.push(Math.max(0, s)); S.push(end);
    for (const r of t.ramps) for (const e of [r.s + r.up, r.s + r.up + r.gap]) S.push(e - 0.012, e + 0.012);
    S.sort((a, b) => a - b);
    const n = 96, W = n + 1, pos = [], col = [], idx = [], live = [], f = this.f, c = C(0);
    for (const s of S) for (let i = 0; i <= n; i++) {
      const a0 = -Math.PI + (i / n) * TAU, th = i === n ? -Math.PI : a0, a = Math.abs(a0);
      t.place(s, th, 0, f);
      const n1 = fbm(f.pos.x * 0.16, f.pos.y * 0.16, f.pos.z * 0.16, 4);
      // a faixa rodável fica lisa; longe do chão a rocha é irregular
      f.pos.addScaledVector(f.up, -(smooth(1.9, 2.9, a) * 1.6 * Math.abs(n1) + smooth(0.6, 1.5, a) * 0.1 * Math.abs(n1)));
      pos.push(f.pos.x, f.pos.y, f.pos.z);
      const day = smooth(t.open - 6, t.open + 20, s), worn = smooth(1.3, 0.2, a) * 0.5;
      c.lerpColors(DARK, STONE, clamp(0.55 + n1 * 1.2 + worn)).lerp(PALE, day * 0.65).lerp(RED, this.redAt(s, th) * 0.32); col.push(c.r, c.g, c.b);
      live.push(a < t.cut(s));
    }
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * W + j, b = a + 1, d = a + W, e = d + 1; if (live[a] && live[b] && live[d] && live[e]) idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(creased(g, 0.7), groundMaterial({ rock: 1, bump: 1.1, scale: 0.8, side: THREE.DoubleSide })); m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
  }

  buildRocks() {
    const t = this.t, r = rng(5), f = this.f, deco = []; this.hazards = [];
    const put = (s, th, sz, sink, hz) => {
      f.pos.copy(this.parede(s, th, sz * (0.5 - sink)).pos); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
      deco.push({ pos: f.pos.clone(), up: new V(0, 1, 0), quat: q, scale: new V(sz, sz * (0.6 + r() * 0.4), sz * (0.7 + r() * 0.5)), tint: hz ? 0x7d6c5e : 0x54463d });
      if (hz) this.hazards.push({ s, th, r: sz * 0.8 });
    };
    const side = () => (r() < 0.5 ? -1 : 1);
    // pedras nas paredes altas (enfeite, fora da linha) e cascalho
    for (let i = 0; i < 260; i++) { const s = 4 + r() * (t.open + 22), th = side() * (1.75 + r() * 1.25); if (Math.abs(th) < t.cut(s) - 0.25) put(s, th, 0.15 + r() * r() * 0.75, 0.2); }
    for (let i = 0; i < 70; i++) put(4 + r() * (t.L - 40), side() * (0.5 + r() * 1.2), 0.07 + r() * 0.1, 0.15);
    // obstáculos: dá para desviar subindo a parede ou pular
    for (const [s, th] of [[31, 0.15], [40, -0.35], [84, 0.3], [98, -0.1], [99, 0.35], [113, -0.35], [156, 0.05], [168, 0.45], [207, -0.3], [220, 0.25], [221, -0.15]]) put(s * t.K, th * t.mir, 0.72, 0.12, true);
    // paredões em volta da saída
    for (let i = 0; i < 22; i++) {
      const s = lerp(t.open + 4, t.L - 8, r()), rr = t.rad(s); t.center(s, f);
      deco.push({ pos: f.pos.clone().addScaledVector(f.right, side() * (rr + 2.4 + r() * 2)).addScaledVector(f.up, r() * 2.5 - rr * 0.1), up: new V(0, 1, 0), spin: r() * 6, scale: new V(2 + r() * 2, 2 + r() * 3.4, 2 + r() * 2), tint: 0xcabda6 });
    }
    this.scene.add(P.scatter(P.paint(P.rockGeo(6, 4, 0.55), 0xffffff), groundMaterial({ rock: 1, bump: 1.2 }), deco));
  }

  buildLights() {
    const S = this.scene;
    this.hemi = new THREE.HemisphereLight(0x6b7f99, 0x2a1c16, 0.5);
    this.head = new THREE.SpotLight(0xffe3b0, 260, 42, 0.36, 0.55, 1.35);   // farol da bike
    this.fill = new THREE.PointLight(0xc8b8a8, 9, 13, 1.6);                 // ilumina o rasta por trás
    this.reds = [[26, -1.9], [46, -1.9], [66, -2], [112, 1.9], [136, 2], [160, 1.9]].map(([s0, th]) => { const s = s0 * this.t.K; this.t.place(s, th * this.t.mir, 1.6, this.f); return { s, pos: this.f.pos.clone() }; });
    this.red = [0, 1].map(() => new THREE.PointLight(this.brilho, 0, 22, 1.3));
    this.sun = new THREE.DirectionalLight(0xfff2dc, 0); const s = this.sun.shadow;
    s.mapSize.set(1024, 1024); s.camera.left = s.camera.bottom = -14; s.camera.right = s.camera.top = 14; s.camera.far = 70; s.bias = -0.0008; s.normalBias = 0.06; this.sun.castShadow = true;
    this.mist = new THREE.PointLight(0x7f9cc4, 60, 30, 1.2); this.t.center(1, this.f); this.mist.position.copy(this.f.pos).addScaledVector(this.f.up, 2); // luz azulada da entrada
    S.add(this.hemi, this.head, this.head.target, this.fill, ...this.red, this.sun, this.sun.target, this.mist);
  }
  // 0 = escuro lá dentro, 1 = luz do dia na saída
  day(s) { return smooth(this.t.open - 26, this.t.open + 14, s); }

  update(t, s, f, day, th = 0, dt = 0.016) {
    this.tunel.update(t, s, th, dt);
    const d = this.day(s);
    this.scene.fog.density = lerp(0.021, 0.002, d); this.scene.fog.color.set(FOG).lerp(_t.set(day.low), d * 0.9);
    this.hemi.intensity = lerp(0.72, 1.5, d); this.hemi.color.set(0x6b7f99).lerp(_t.set(day.amb), d);
    this.sun.intensity = d * day.sunI; this.sun.color.set(day.sun); this.sun.target.position.copy(f.pos); this.sun.position.copy(f.pos).add(_v.set(-12, 30, -8));
    this.head.position.copy(f.pos).addScaledVector(f.up, 1.15).addScaledVector(f.fwd, 0.75); this.head.target.position.copy(f.pos).addScaledVector(f.fwd, 9).addScaledVector(f.up, 0.4); this.head.intensity = lerp(260, 20, d);
    this.fill.position.copy(f.pos).addScaledVector(f.up, 2.6).addScaledVector(f.fwd, -2.4); this.fill.intensity = lerp(13, 0, d);
    const near = this.reds.slice().sort((a, b) => Math.abs(a.s - s - 8) - Math.abs(b.s - s - 8));
    this.red.forEach((l, i) => { l.position.copy(near[i].pos); l.intensity = 9 * smooth(48, 20, Math.abs(near[i].s - s)) * (0.85 + 0.15 * Math.sin(t * 7 + i)); });
    // morcegos: um enxame que atravessa o rasta logo depois da entrada
    this.bats.m.visible = s < 75;
    if (this.bats.m.visible) this.bats.update(t, (b) => {
      this.t.center(clamp(16 + b.r * 46 - s * 0.25 + Math.sin(t * 0.7 + b.ph) * 2, 0, 90), this.f);
      const a = b.ph + t * (0.6 + b.r2), k = 1.2 + b.r3 * 3 + Math.sin(t * 3 + b.ph);
      b.pos.copy(this.f.pos).addScaledVector(this.f.right, Math.cos(a) * k).addScaledVector(this.f.up, Math.sin(a) * k * 0.7 + 0.8);
      b.dir.copy(this.f.fwd).negate().addScaledVector(this.f.right, -Math.sin(a) * 0.8).normalize(); b.up.copy(this.f.up);
    });
  }
}
