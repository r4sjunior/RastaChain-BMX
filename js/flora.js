// Árvores de cada bioma. Cada tipo vira 1 ou 2 malhas instanciadas: sólido (tronco) e folhagem (cartões com recorte).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, rod, rockGeo, CANVAS } from './props.js';
import { foliageMaterial, petalTexture } from './materials.js';
import { rng, TAU } from './util.js';

const V = THREE.Vector3, v = (x, y, z) => new V(x, y, z);
const strip = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const join = (l) => (l.length ? mergeGeometries(l.map(strip)) : null);

// copa de cartões em volta dos centros dados
function copa(r, centros, tam, cor, n = 5, meio = null) {
  const out = [], m = meio || centros.reduce((a, c) => a.add(c), v(0, 0, 0)).multiplyScalar(1 / centros.length), d = v(0, 0, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), c1 = new THREE.Color(cor);
  for (const c of centros) for (let i = 0; i < n; i++) {
    const s = tam * (0.8 + r() * 0.5), g = new THREE.PlaneGeometry(s, s); g.applyQuaternion(q.setFromEuler(e.set((r() - 0.5) * 1.6, (i / n) * Math.PI + r() * 0.5, (r() - 0.5) * 0.8))); g.translate(c.x + (r() - 0.5) * tam * 0.35, c.y + (r() - 0.5) * tam * 0.3, c.z + (r() - 0.5) * tam * 0.35);
    const p = g.attributes.position, no = g.attributes.normal, col = [];
    for (let k = 0; k < p.count; k++) { d.fromBufferAttribute(p, k).sub(m); const l = d.length(); d.y += 0.5; d.normalize(); no.setXYZ(k, d.x, d.y, d.z); const a = Math.min(1.25, 0.45 + l * 0.3 + d.y * 0.25); col.push(c1.r * a, c1.g * a, c1.b * a); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.push(g);
  }
  return out;
}
// tronco que se abre em galhos, terminando nos centros da copa
function galhos(top, ends, r0, cor, w) { for (const e of ends) { const m = top.clone().lerp(e, 0.5).add(v(0, -0.15, 0)); w.push(paint(rod(top, m, r0, r0 * 0.7, 5), cor), paint(rod(m, e, r0 * 0.7, r0 * 0.3, 5), cor)); } }
const roda = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));

// palmeiras: tronco curvo + folhas em arco (pena) ou em leque
function palma({ h, r = 0.1, curva = 0.4, n = 12, l = 1.7, larg = 0.6, cai = 1, cor = 0xffffff, tronco = 0x9a8468, barriga = 0, cocos = 0, leque = 0, anel = 0, seed = 1 }) {
  const q = rng(seed), w = [], f = [], P = (t) => v(curva * t * t, h * t - 0.4 * (1 - t), 0), N = 5;
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, R = (t) => r * (1.15 - t * 0.4) * (1 + barriga * Math.sin(t * Math.PI)); w.push(paint(rod(P(a), P(b), R(a), R(b), 8), i % 2 ? tronco : new THREE.Color(tronco).multiplyScalar(0.88))); }
  const T = P(1); if (anel) w.push(paint(rod(T.clone().add(v(0, -0.1, 0)), T.clone().add(v(0, 0.55, 0)), r * 0.9, r * 0.5, 8), 0x6a9a48)); if (anel) T.y += 0.45;
  for (let i = 0; i < n; i++) {
    const L = l * (0.85 + q() * 0.3), g = new THREE.PlaneGeometry(larg, L, 2, 5).translate(0, L / 2, 0), p = g.attributes.position, sobe = 0.25 + 0.75 * ((i * 0.618) % 1);
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / L, x = p.getX(k); p.setXYZ(k, leque ? x * (0.3 + 1.7 * t) : x, L * (t * sobe * 1.1 - cai * t * t * 0.85) - Math.abs(x) * 0.3, t * L * (0.95 - 0.15 * sobe)); }
    g.rotateY((i / n) * TAU * 2.4 + q() * 0.3).translate(T.x, T.y, T.z); const no = g.attributes.normal; for (let k = 0; k < no.count; k++) no.setXYZ(k, 0, 1, 0); f.push(paint(g, cor));
  }
  for (let i = 0; i < cocos; i++) { const a = i * 2.1; w.push(paint(new THREE.SphereGeometry(anel ? 0.07 : 0.12, 7, 5).translate(T.x + Math.cos(a) * 0.2, T.y - 0.15 - (i % 2) * 0.1, Math.sin(a) * 0.2), anel ? 0x2c1030 : i % 2 ? 0x8a9a3c : 0x8a5a2c)); }
  return { w, frond: f };
}
const copada = (seed, { h, r = 0.13, cor, aberto = 1, n = 5, tam = 1.3, tronco = 0x7a6248, flor = 0, raiz = 0 }) => {
  const q = rng(seed), w = [], top = v((q() - 0.5) * 0.3, h * 0.5, (q() - 0.5) * 0.3); w.push(paint(rod(v(0, -0.4, 0), top, r, r * 0.7, 8), tronco));
  if (raiz) roda(5, (a) => w.push(paint(rod(v(Math.cos(a) * r * 3.4, -0.3, Math.sin(a) * r * 3.4), v(0, 0.9, 0), r * 0.35, r * 0.5, 5), tronco)));
  const ends = roda(n, (a) => v(top.x + Math.cos(a + q()) * aberto * (0.7 + q() * 0.5), h * (0.78 + q() * 0.2), top.z + Math.sin(a + q()) * aberto * (0.7 + q() * 0.5))); ends.push(v(top.x, h, top.z)); galhos(top, ends, r * 0.55, tronco, w);
  return flor ? { w, petal: copa(q, ends, tam, cor) } : { w, leaf: copa(q, ends, tam, cor) };
};

const TIPOS = {
  arvore: () => copada(31, { h: 3, cor: 0xb8d890, tam: 1.5 }),
  mangueira: () => copada(32, { h: 3.3, cor: 0x9ac878, tam: 1.8, aberto: 1.2, n: 7, r: 0.2, tronco: 0x5a4636 }),
  castanheira: () => copada(33, { h: 5.4, cor: 0xa8d088, tam: 1.7, aberto: 1.1, n: 6, r: 0.2, tronco: 0x8a7460, raiz: 1 }),
  torta: () => { // árvore retorcida do cerrado
    const q = rng(34), w = [], a = v(0.35, 0.8, 0), b = v(-0.1, 1.45, 0.2); w.push(paint(rod(v(0, -0.3, 0), a, 0.14, 0.11), 0x5a4638), paint(rod(a, b, 0.11, 0.08), 0x6a5444)); const e = [v(-0.9, 2, 0.3), v(0.7, 2.2, 0.5), v(0.1, 2.5, -0.5)]; galhos(b, e, 0.07, 0x5a4638, w); return { w, leaf: copa(q, e, 1.05, 0xc8d070, 4) };
  },
  ipe: () => copada(35, { h: 3.2, cor: 0xffc814, flor: 1, tam: 1.25, tronco: 0x6a5846 }),
  ipeRoxo: () => copada(36, { h: 3.2, cor: 0xe05aa8, flor: 1, tam: 1.25, tronco: 0x6a5846 }),
  cafe: () => { const q = rng(37), w = [paint(rod(v(0, -0.2, 0), v(0, 1, 0), 0.05, 0.03), 0x5a4432)], c = [v(0, 0.4, 0), v(0, 0.8, 0), v(0, 1.15, 0)], o = copa(q, c, 0.95, 0x6aa850, 4); for (let i = 0; i < 16; i++) { const a = q() * TAU; w.push(paint(new THREE.SphereGeometry(0.05, 5, 4).translate(Math.cos(a) * 0.4, 0.25 + q() * 0.9, Math.sin(a) * 0.4), 0xd02a20)); } return { w, petal: o }; },
  parreira: () => { const q = rng(38), w = [], c = []; for (const x of [-0.9, 0, 0.9]) { w.push(paint(rod(v(x, -0.2, 0), v(x, 1.1, 0), 0.045, 0.04), 0x6a5040)); c.push(v(x, 1.05, 0), v(x + 0.4, 1, 0)); } for (let i = 0; i < 12; i++) w.push(paint(new THREE.SphereGeometry(0.1, 6, 5).scale(0.8, 1.3, 0.8).translate(-1 + i * 0.19, 0.72 + (i % 2) * 0.08, (i % 3 - 1) * 0.2), i % 3 ? 0x4a2060 : 0x6a2a50)); return { w, petal: copa(q, c, 0.7, 0x7ab050, 4) }; },
  seca: () => { const w = [], q = rng(39), t = v(0, 0.9, 0); w.push(paint(rod(v(0, -0.2, 0), t, 0.08, 0.06), 0xa89888)); roda(6, (a) => { const m = v(Math.cos(a) * 0.5, 1.3 + q() * 0.4, Math.sin(a) * 0.5), e = m.clone().add(v(Math.cos(a + 0.6) * 0.5, 0.4, Math.sin(a + 0.6) * 0.5)), f = m.clone().add(v(Math.cos(a - 0.8) * 0.4, 0.5, Math.sin(a - 0.8) * 0.4)); w.push(paint(rod(t, m, 0.045, 0.03, 5), 0xb0a090), paint(rod(m, e, 0.03, 0.012, 4), 0xb0a090), paint(rod(m, f, 0.028, 0.012, 4), 0xb0a090)); }); return { w }; },
  mandacaru: () => { const w = [], C = 0x4f7d45, D = 0x5f9050, tubo = (a, b, r, c) => { w.push(paint(rod(a, b, r, r * 0.95, 8), c), paint(new THREE.SphereGeometry(r * 0.95, 8, 5).translate(b.x, b.y, b.z), c)); }; tubo(v(0, -0.3, 0), v(0, 2.5, 0), 0.17, C); for (const [a, y, h] of [[0.3, 0.9, 1.2], [2.5, 1.2, 1], [4.4, 0.7, 1.5]]) { const x = Math.cos(a), z = Math.sin(a), j = v(x * 0.6, y + 0.12, z * 0.6); tubo(v(0, y, 0), j, 0.12, D); tubo(j, v(x * 0.65, y + h, z * 0.65), 0.12, D); } w.push(paint(new THREE.SphereGeometry(0.1, 6, 5).translate(0, 2.75, 0), 0xe8f0e0), paint(new THREE.SphereGeometry(0.09, 6, 5).translate(0.62, 2.25, 0.19), 0xd83a5a)); return { w }; },
  araucaria: () => { // taça: galhos que sobem em candelabro
    const w = [paint(rod(v(0, -0.4, 0), v(0, 4.6, 0), 0.17, 0.09, 8), 0x6a5444)], G = [0x2f5a34, 0x3a6a3c, 0x274c2c]; for (const [y, R, n] of [[3.5, 1.15, 8], [4.1, 1.55, 11], [4.6, 1.35, 9]]) roda(n, (a, i) => { const e = v(Math.cos(a) * R, y + 0.65, Math.sin(a) * R), m = v(Math.cos(a) * R * 0.65, y + 0.1, Math.sin(a) * R * 0.65); w.push(paint(rod(v(0, y, 0), m, 0.045, 0.04, 4), 0x5a4a3a), paint(rod(m, e, 0.05, 0.08, 5), G[i % 3]), paint(rockGeo(i + 2, 1, 0.5).scale(0.42, 0.27, 0.42).translate(e.x, e.y, e.z), G[(i + 1) % 3])); }); w.push(paint(rockGeo(4, 1, 0.5).scale(0.6, 0.35, 0.6).translate(0, 5.1, 0), G[0])); return { w };
  },
  coqueiro: () => palma({ h: 4.2, r: 0.11, curva: 1.1, n: 13, l: 2.1, larg: 0.7, cor: 0xe0f0a0, cocos: 5, seed: 41 }),
  palmeira: () => palma({ h: 3.8, r: 0.14, curva: 0.1, n: 13, l: 2.1, larg: 0.75, cai: 0.65, cor: 0xc8e090, tronco: 0x7a6a54, seed: 42 }),
  acai: () => { const a = palma({ h: 4.1, r: 0.06, curva: 0.5, n: 9, l: 1.3, larg: 0.5, cor: 0xb8e090, anel: 1, cocos: 6, seed: 43 }), b = palma({ h: 3.2, r: 0.055, curva: 0.6, n: 8, l: 1.2, larg: 0.5, cor: 0xb8e090, anel: 1, cocos: 5, seed: 44 }); for (const g of [...b.w, ...b.frond]) g.rotateY(2.4); return { w: [...a.w, ...b.w], frond: [...a.frond, ...b.frond] }; },
  buriti: () => palma({ h: 4, r: 0.15, curva: 0.05, n: 12, l: 1.35, larg: 0.75, cai: 0.5, leque: 1, cor: 0xc8e078, tronco: 0xa8987c, cocos: 6, seed: 45 }),
  carnauba: () => palma({ h: 3.9, r: 0.1, curva: 0.05, n: 16, l: 0.95, larg: 0.45, cai: 0.15, leque: 1, cor: 0xc0e0b0, tronco: 0x8a7c68, seed: 46 }),
  imperial: () => palma({ h: 5.4, r: 0.15, curva: 0, n: 12, l: 1.6, larg: 0.6, cor: 0xb8d890, tronco: 0xc8c0b0, barriga: 0.18, anel: 1, seed: 47 }),
};

let _m; // materiais e geometrias feitos uma vez só
const mats = () => (_m ??= { w: new THREE.MeshLambertMaterial({ vertexColors: true }), leaf: foliageMaterial(CANVAS.leafTexture(), { sway: 0.018 }), petal: foliageMaterial(petalTexture(), { sway: 0.016 }), frond: foliageMaterial(CANVAS.frondTexture(), { sway: 0.02, test: 0.3 }) });
const cache = {};
export function arvore(tipo) { return (cache[tipo] ??= (() => { const t = TIPOS[tipo](), m = mats(), out = []; for (const k of ['w', 'leaf', 'petal', 'frond']) if (t[k]) { const g = join(t[k]); g.userData.fixo = true; m[k].userData.fixo = true; out.push([g, m[k]]); } return out; })()); }
