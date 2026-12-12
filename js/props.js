// Peças do cenário: árvores, samambaias, capim, acampamento, sound system, avião, pássaros.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm, ridge, noise3 } from './util.js';
import { leafTexture, grassTexture, frondTexture, foliageMaterial, groundMaterial } from './materials.js';

const V = THREE.Vector3;
const Y = new V(0, 1, 0);
const v = (x, y, z) => new V(x, y, z);

export function paint(g, c) {
  const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// cilindro entre dois pontos
export function rod(a, b, r0, r1 = r0, seg = 7) {
  const d = new V().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

// ---------- vegetação ----------
// eucalipto: tronco claro que se abre em galhos, com tufos de folhas pendentes
function treeGeo(seed) {
  const r = rng(seed), wood = [], cards = [], H = 3.4 + r() * 1.2;
  const top = v((r() - 0.5) * 0.7, H * 0.45, (r() - 0.5) * 0.7);
  wood.push(paint(rod(v(0, -0.5, 0), top, 0.15, 0.1), 0xcdbfa6));
  const clumps = [], n = 4 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r() * 0.7;
    const m = top.clone().add(v(Math.cos(a) * 0.55, 0.7 + r() * 0.3, Math.sin(a) * 0.55));
    const e = m.clone().add(v(Math.cos(a) * (0.5 + r() * 0.6), 0.6 + r() * 1.1, Math.sin(a) * (0.5 + r() * 0.6)));
    wood.push(paint(rod(top, m, 0.085, 0.06, 5), 0xd6c9b2), paint(rod(m, e, 0.06, 0.025, 5), 0xc2b496));
    clumps.push(e, m.clone().lerp(e, 0.55).add(v((r() - 0.5) * 0.9, 0.35, (r() - 0.5) * 0.9)));
  }
  clumps.push(top.clone().add(v(0, 2.3, 0)));
  const mid = top.clone().add(v(0, 1.1, 0)), q = new THREE.Quaternion(), e = new THREE.Euler(), d = new V();
  for (const c of clumps) for (let i = 0; i < 5; i++) {
    const s = 1.35 + r() * 0.65, g = new THREE.PlaneGeometry(s, s);
    g.applyQuaternion(q.setFromEuler(e.set((r() - 0.5) * 1.3, (i / 5) * Math.PI + r() * 0.4, (r() - 0.5) * 0.7)));
    g.translate(c.x + (r() - 0.5) * 0.5, c.y + (r() - 0.5) * 0.45, c.z + (r() - 0.5) * 0.5);
    const p = g.attributes.position, no = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      d.fromBufferAttribute(p, k).sub(mid); const l = d.length(); d.y += 0.5; d.normalize(); no.setXYZ(k, d.x, d.y, d.z);
      const ao = Math.min(1.25, 0.35 + l * 0.38 + d.y * 0.22); col.set([ao * 0.95, ao, ao * 0.88], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); cards.push(g);
  }
  return { wood: mergeGeometries(wood), leaves: mergeGeometries(cards) };
}
function tuftGeo(w, h, n) {
  const cards = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2 - 0.05, 0); g.rotateX((i % 2 ? 1 : -1) * 0.16); g.rotateY((i / n) * Math.PI);
    const p = g.attributes.position, no = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) { no.setXYZ(k, 0, 1, 0); const a = 0.5 + 0.6 * Math.max(0, p.getY(k) / h); col.set([a, a, a], k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); cards.push(g);
  }
  return mergeGeometries(cards);
}
// samambaiaçu: tronco curto e frondes em arco
function fernGeo() {
  const r = rng(21), cards = [], H = 1.5;
  for (let i = 0; i < 13; i++) {
    const L = 1.9 + r() * 0.5, g = new THREE.PlaneGeometry(0.62, L, 2, 6); g.translate(0, L / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / L, a = Math.min(t * 1.9 + 0.35, 2.4), x = p.getX(k); p.setXYZ(k, x, Math.sin(a) * L * 0.42 - Math.abs(x) * 0.25, t * L * 0.85); }
    g.rotateY((i / 13) * 6.28 + r() * 0.3); g.translate(0, H - 0.3, 0);
    const no = g.attributes.normal; for (let k = 0; k < no.count; k++) no.setXYZ(k, 0, 1, 0);
    cards.push(paint(g, 0xffffff));
  }
  return { wood: paint(rod(v(0, -0.4, 0), v(0.08, H, 0), 0.11, 0.08), 0x5a4330), leaves: mergeGeometries(cards) };
}
export function rockGeo(seed, detail = 4, rough = 0.5) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.72 + rough * fbm(x * 1.2 + seed, y * 1.2, z * 1.2, 3) + rough * 0.55 * ridge(x * 1.7, y * 1.7 + seed, z * 1.7, 3) - 0.08 * Math.round(noise3(x * 3 + seed, y * 3, z * 3) * 2);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

// coloca muitas cópias: list = [{ pos, up, scale, spin, tint, quat }]
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V(), _c = new THREE.Color();
export function scatter(geo, mat, list, { cast = true, receive = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((o, i) => {
    _q.setFromUnitVectors(Y, o.up).multiply(_q2.setFromAxisAngle(Y, o.spin || 0));
    if (o.quat) _q.multiply(o.quat);
    if (typeof o.scale === 'number') _s.setScalar(o.scale); else _s.copy(o.scale);
    im.setMatrixAt(i, _m.compose(o.pos, _q, _s)); im.setColorAt(i, _c.set(o.tint ?? 0xffffff));
  });
  im.castShadow = cast; im.receiveShadow = receive; im.frustumCulled = false;
  return im;
}

export const CANVAS = { leafTexture, grassTexture, frondTexture };
export function makeVegetation() {
  return {
    trees: [treeGeo(11), treeGeo(27), treeGeo(44)], fern: fernGeo(), tuft: tuftGeo(0.95, 0.75, 3), bush: tuftGeo(1.5, 1.15, 5),
    mWood: new THREE.MeshLambertMaterial({ vertexColors: true }),
    mLeaf: foliageMaterial(leafTexture(), { sway: 0.018 }),
    mGrass: foliageMaterial(grassTexture(), { sway: 0.11 }),
    mFrond: foliageMaterial(frondTexture(), { sway: 0.035, test: 0.3 }),
  };
}

// ---------- acampamento e sound system (grupos em pé no eixo y) ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function mesh(g, m, x = 0, y = 0, z = 0, ry = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; }
export const VERDE = 0x1d9a4f, OURO = 0xffc61a, VERMELHO = 0xe0262b;

export function tent(color = 0x55603c) {
  const g = new THREE.BufferGeometry(), w = 0.85, h = 1.15, d = 1.15;
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -w, 0, -d, 0, h, -d, 0, h, d, -w, 0, -d, 0, h, d, -w, 0, d, w, 0, -d, 0, h, d, 0, h, -d, w, 0, -d, w, 0, d, 0, h, d,
    -w, 0, -d, w, 0, -d, 0, h, -d, -w, 0, d, 0, h, d, -0.1, 0, d, w, 0, d, 0.35, 0, d, 0, h, d], 3));
  g.computeVertexNormals();
  const G = new THREE.Group(), wood = std(0x8a6a42);
  G.add(mesh(g, std(color, { side: THREE.DoubleSide })), mesh(rod(v(0, 0, d), v(0, h + 0.1, d), 0.025), wood), mesh(rod(v(0, 0, -d), v(0, h + 0.1, -d), 0.025), wood));
  return G;
}
export function domeTent(color = 0x2f5a48) {
  const G = new THREE.Group();
  G.add(mesh(new THREE.SphereGeometry(1, 8, 5, 0, 6.29, 0, Math.PI / 2).scale(1, 0.8, 1), std(color, { flatShading: true, side: THREE.DoubleSide })));
  G.add(mesh(new THREE.CircleGeometry(0.42, 12, 0, Math.PI).translate(0, 0, 0.94), std(0x15231d, { side: THREE.DoubleSide })));
  return G;
}
export function campfire() {
  const G = new THREE.Group(), st = std(0x77706a, { flatShading: true }), wd = std(0x3a2417);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; G.add(mesh(new THREE.DodecahedronGeometry(0.15), st, Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55, a)); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 3.14; G.add(mesh(rod(v(-Math.cos(a) * 0.36, 0.03, -Math.sin(a) * 0.36), v(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3), 0.05), wd)); }
  const fl = mesh(new THREE.ConeGeometry(0.2, 0.55, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.5, 0.3), transparent: true, opacity: 0.85 }), 0, 0.35);
  fl.castShadow = false; G.add(fl); G.userData.flame = fl;
  return G;
}
export const log = (len = 2, r = 0.13) => mesh(rod(v(-len / 2, r, 0), v(len / 2, r, 0), r, r * 0.85, 9), std(0xa98a5c));
export function dock() {
  const G = new THREE.Group(), w = std(0x9a7a52);
  for (let i = 0; i < 9; i++) G.add(mesh(new THREE.BoxGeometry(1.15, 0.07, 0.27), w, (i % 2) * 0.03, 0.42, i * 0.3));
  for (const x of [-0.5, 0.5]) for (const z of [0.1, 1.2, 2.4]) G.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), w, x, -0.15, z));
  return G;
}
// paredão de som da Tribo
export function soundSystem() {
  const G = new THREE.Group(), box = std(0x2b1c14), cone = std(0x0d0d0f, { roughness: 0.5 }), ring = std(OURO, { roughness: 0.4 });
  const cab = (x, y, w, h) => {
    G.add(mesh(new THREE.BoxGeometry(w, h, 0.7), box, x, y + h / 2, 0));
    const r = Math.min(w, h) * 0.38, c = mesh(new THREE.CylinderGeometry(r, r * 0.55, 0.06, 18).rotateX(Math.PI / 2), cone, x, y + h / 2, 0.36);
    c.userData.beat = true; G.add(c, mesh(new THREE.TorusGeometry(r, 0.025, 6, 20), ring, x, y + h / 2, 0.37));
  };
  for (const x of [-0.95, 0.95]) { cab(x, 0, 0.9, 1); cab(x, 1, 0.9, 0.9); cab(x, 1.9, 0.9, 0.5); }
  cab(0, 0, 0.95, 0.8);
  [VERDE, OURO, VERMELHO].forEach((c, i) => G.add(mesh(new THREE.BoxGeometry(2.8, 0.14, 0.08), std(c, { roughness: 0.6 }), 0, 2.86 - i * 0.14, 0)));
  return G;
}
export function flag() {
  const G = new THREE.Group(); G.userData.cloth = [];
  G.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 6), std(0xd8cfc0), 0, 1.3));
  [VERDE, OURO, VERMELHO].forEach((c, i) => { const m = mesh(new THREE.PlaneGeometry(1, 0.24, 6, 1).translate(0.5, 0, 0), std(c, { side: THREE.DoubleSide }), 0.02, 2.42 - i * 0.24); G.add(m); G.userData.cloth.push(m); });
  return G;
}
export function waveFlag(G, t) {
  for (const m of G.userData.cloth) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 5 + p.getX(i) * 5) * 0.1 * p.getX(i)); p.needsUpdate = true; }
}
export function waterTank() {
  const G = new THREE.Group(), b = std(0x9aa0a4, { metalness: 0.6, roughness: 0.4 }), B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  G.add(mesh(B(0.95, 0.9, 0.95), std(0xe9e6da), 0, 0.6));
  for (let i = 0; i < 5; i++) {
    const o = -0.5 + i * 0.25, y = 0.15 + i * 0.23;
    for (const z of [-0.5, 0.5]) G.add(mesh(B(0.025, 0.95, 0.025), b, o, 0.6, z), mesh(B(0.025, 0.95, 0.025), b, z, 0.6, o), mesh(B(1.02, 0.025, 0.025), b, 0, y, z), mesh(B(0.025, 0.025, 1.02), b, z, y, 0));
  }
  G.add(mesh(B(1.1, 0.12, 1.1), std(0x8a6a42), 0, 0.08), mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), std(0xb8352c), 0, 1.07));
  return G;
}
export function plane() {
  const G = new THREE.Group(), w = std(0xf4efe4, { roughness: 0.5 }), r = std(VERMELHO, { roughness: 0.5 }), k = std(0x22242a, { roughness: 0.3 }), B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  G.add(mesh(new THREE.CapsuleGeometry(0.42, 2, 6, 14).rotateX(Math.PI / 2), w), mesh(rod(v(0, 0.05, -1), v(0, 0.2, -3), 0.36, 0.1, 10), w), mesh(B(6.4, 0.09, 0.95), w, 0, 0.62, 0.25),
    mesh(B(2.1, 0.06, 0.55), r, 0, 0.25, -2.85), mesh(B(0.07, 0.95, 0.6), r, 0, 0.65, -2.9), mesh(B(0.7, 0.36, 0.9), k, 0, 0.36, 0.5), mesh(B(0.86, 0.1, 2.6), r, 0, -0.05, -0.1));
  for (const x of [-0.6, 0.6]) G.add(mesh(rod(v(x * 0.3, -0.3, 0.3), v(x, -0.75, 0.3), 0.04), w), mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).rotateZ(Math.PI / 2), k, x, -0.8, 0.3), mesh(rod(v(x * 0.6, -0.2, 0.25), v(x * 3, 0.6, 0.25), 0.03), w));
  const prop = mesh(B(1.7, 0.1, 0.04), k, 0, 0, 1.5); G.add(prop); G.userData.prop = prop;
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  return G;
}

// bando de asas batendo (pássaros no planeta, morcegos na caverna)
const _x = new V(), _u = new V(), _M = new THREE.Matrix4(), _W = new THREE.Matrix4(), _S = new V();
export class Flock {
  constructor(n, size, color) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.22, 0.55, 0.1, 0.1, 0.55, 0.1, 0.1, 0, 0, -0.22, 1, 0, -0.28], 3)); g.computeVertexNormals();
    this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), n * 2); this.m.frustumCulled = false; this.size = size;
    const r = rng(n); this.b = Array.from({ length: n }, () => ({ pos: new V(), dir: new V(0, 0, 1), up: new V(0, 1, 0), ph: r() * 6, r: r(), r2: r(), r3: r() }));
  }
  // fn(b, i) posiciona cada um; aqui só bate as asas
  update(t, fn) {
    this.b.forEach((b, i) => {
      fn(b, i); _x.crossVectors(b.up, b.dir).normalize(); _u.crossVectors(b.dir, _x);
      const f = Math.sin(t * 13 + b.ph) * 0.8 + 0.1;
      for (const s of [0, 1]) {
        _M.makeBasis(_x, _u, b.dir).setPosition(b.pos);
        _W.makeRotationZ(s ? Math.PI - f : f).scale(_S.setScalar(this.size));
        this.m.setMatrixAt(i * 2 + s, _M.multiply(_W));
      }
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
export const rockMat = () => groundMaterial({ rock: 1 });
