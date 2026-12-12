// Matemática e ruído usados por todo o jogo.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const mod = (a, n) => ((a % n) + n) % n;
export const TAU = Math.PI * 2;
export const wrapPi = (a) => mod(a + Math.PI, TAU) - Math.PI;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// ruído de valor 3D em [-1, 1]
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const L = lerp, h = hash;
  return L(
    L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v),
    L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}
export function fbm(x, y, z, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; }
export function ridge(x, y, z, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(noise3(x, y, z)); s += a * n * n; x *= 2.1; y *= 2.1; z *= 2.1; a *= 0.5; } return s; }

// celular ou tablet: usa o caminho de desenho leve (leve.js)
export const CEL = (() => { if (typeof matchMedia === 'undefined') return false; const q = new URLSearchParams(location.search).get('cel'); return q ? q === '1' : matchMedia('(pointer: coarse)').matches; })();
