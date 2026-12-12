// Oficina: junta peças simples coloridas num modelo só (1 malha por material → leve para desenhar).
// Convenção: y = 0 é o chão (ou o nível da água), frente = +Z, cerca de 7 m de largura.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rod } from './props.js';
import { rockGeo } from './props.js';
import { U, detail } from './materials.js';
import { rng } from './util.js';

const V = THREE.Vector3;
export const v = (x, y, z) => new V(x, y, z);
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), ONE = v(1, 1, 1);

export const MAT = {
  solido: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55, side: THREE.DoubleSide }),
  luz: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  vidro: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  queda: new THREE.ShaderMaterial({ // água caindo
    transparent: true, side: THREE.DoubleSide, uniforms: { uT: U.time, tD: { value: null }, luz: { value: 1 }, tinta: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec3 p; varying float n; void main(){ p = position; n = normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; varying float n; uniform float uT, luz; uniform vec3 tinta; uniform sampler2D tD; void main(){ vec2 q = vec2(p.x * .55 + p.z * .4, p.y * .09 + uT * .35); float a = texture2D(tD, q).r * .6 + texture2D(tD, q * vec2(2.3, 1.2) + vec2(.3, uT * .22)).r * .55; gl_FragColor = vec4(mix(vec3(.55,.74,.8), vec3(.97), smoothstep(.42,.72,a)) * luz * tinta, smoothstep(.22,.5,a) * .5 + .45); }',
  }),
};

export class Obra {
  constructor(seed = 1) { this.g = { solido: [], metal: [], luz: [], vidro: [], queda: [] }; this.extra = []; this.mat = 'solido'; this.r = rng(seed); this.o = new THREE.Matrix4(); }
  m(k) { this.mat = k; return this; }             // material das próximas peças
  em(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.o.compose(v(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), v(s, s, s)); return this; } // origem das próximas peças
  add(g, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(_m.compose(v(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), ONE)); g.applyMatrix4(this.o);
    _c.set(cor); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) _c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g[this.mat].push(g); return this;
  }
  cx(w, h, d, cor, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) { return this.add(new THREE.BoxGeometry(w, h, d), cor, x, y + h / 2, z, rx, ry, rz); }       // caixa (y = base)
  cil(r0, r1, h, cor, x = 0, y = 0, z = 0, seg = 12, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), cor, x, y + h / 2, z, rx, 0, rz); } // cilindro/cone
  bola(r, cor, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 12) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz), cor, x, y, z); }
  dom(r, cor, x = 0, y = 0, z = 0, sy = 1, seg = 16) { return this.add(new THREE.SphereGeometry(r, seg, 7, 0, 6.2832, 0, Math.PI / 2).scale(1, sy, 1), cor, x, y, z); } // cúpula
  aro(R, r, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, arc = 6.2832, seg = 24, rz = 0) { return this.add(new THREE.TorusGeometry(R, r, 7, seg, arc), cor, x, y, z, rx, ry, rz); }
  vara(a, b, r, cor, r1 = r, seg = 6) { return this.add(rod(v(...a), v(...b), r, r1, seg), cor); }
  fio(pts, r, cor, seg = 5) { const c = new THREE.CatmullRomCurve3(pts.map((p) => v(...p))); return this.add(new THREE.TubeGeometry(c, pts.length * 5, r, seg), cor); }
  perfil(pts, prof, cor, x = 0, y = 0, z = 0, ry = 0, furo = null) { // contorno 2D com espessura
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); if (furo) for (const f of furo) s.holes.push(new THREE.Path(f.map(([a, b]) => new THREE.Vector2(a, b))));
    return this.add(new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false }).translate(0, 0, -prof / 2), cor, x, y, z, 0, ry);
  }
  torno(pts, cor, x = 0, y = 0, z = 0, seg = 18) { return this.add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), cor, x, y, z); }
  tri(pts, cor) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return this.add(g, cor); }
  pedra(sx, sy, sz, cor, x = 0, y = 0, z = 0, seed = 1, det = 5, rough = 0.5) { return this.add(rockGeo(seed, det, rough).scale(sx, sy, sz), cor, x, y, z); }
  telha(w, h, d, cor, x = 0, y = 0, z = 0, ry = 0, beira = 0.2) { return this.perfil([[-w / 2 - beira, 0], [w / 2 + beira, 0], [0, h]], d + beira * 2, cor, x, y, z, ry); } // telhado de duas águas
  quatro(w, h, d, cor, x = 0, y = 0, z = 0) { return this.add(new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d), cor, x, y + h / 2, z); } // telhado de quatro águas
  arco(w, h, cor, x, y, z, ry = 0) { return this.perfil([[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * w / 2, h - w / 2 + Math.sin(a) * w / 2]; })], 0.06, cor, x, y, z, ry); } // porta/janela em arco
  janelas(nx, ny, w, h, dx, dy, cor, x, y, z, ry = 0) { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = (i - (nx - 1) / 2) * dx; this.cx(w, h, 0.05, cor, x + a * Math.cos(ry), y + j * dy, z - a * Math.sin(ry), ry); } return this; }
  gente(x, y, z, { roupa = 0xffffff, calca = roupa, pele = 0x7a4a2c, s = 1, ry = 0, braco = 0.4, saia = 0, chapeu = 0 } = {}) { // figura de ~1,7 m
    const o = this.o.clone(); this.o.multiply(new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v(s, s, s)));
    if (saia) this.cil(saia, 0.16, 0.85, calca, 0, 0, 0, 12); else for (const a of [-0.1, 0.1]) this.cil(0.08, 0.1, 0.8, calca, a, 0, 0, 7);
    this.cil(0.17, 0.21, 0.6, roupa, 0, 0.8, 0, 8).bola(0.15, pele, 0, 1.58, 0); for (const a of [-1, 1]) this.vara([a * 0.2, 1.34, 0], [a * (0.22 + 0.5 * Math.sin(braco)), 1.34 - 0.55 * Math.cos(braco), 0.08], 0.055, pele);
    if (chapeu) this.cil(0.28, 0.28, 0.03, chapeu, 0, 1.68, 0, 12).cil(0.15, 0.13, 0.14, chapeu, 0, 1.7, 0, 10); this.o.copy(o); return this;
  }
  bicho(cor, { c = 1.6, h = 0.9, g = 0.42, perna = 0.5, pe = 0.09, pescoco = 0.3, cab = 0.26, cauda = 0.5, x = 0, y = 0, z = 0, focinho = cor } = {}) { // quadrúpede olhando para +Z
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.cil(pe, pe * 1.3, perna + 0.15, cor, x + a * g * 0.55, y, z + b * c * 0.34, 7);
    this.bola(1, cor, x, y + perna + h * 0.4, z, g, h * 0.5, c * 0.52); this.vara([x, y + perna + h * 0.5, z + c * 0.38], [x, y + perna + h * 0.5 + pescoco, z + c * 0.55], g * 0.55, cor, cab * 0.8, 8);
    this.bola(cab, cor, x, y + perna + h * 0.55 + pescoco, z + c * 0.62, 0.85, 0.85, 1.1).bola(cab * 0.62, focinho, x, y + perna + h * 0.5 + pescoco, z + c * 0.62 + cab, 0.9, 0.75, 1);
    for (const a of [-1, 1]) this.bola(0.035, 0x101010, x + a * cab * 0.6, y + perna + h * 0.6 + pescoco, z + c * 0.62 + cab * 0.75);
    if (cauda) this.vara([x, y + perna + h * 0.6, z - c * 0.5], [x, y + perna + h * 0.6 - cauda * 0.6, z - c * 0.5 - cauda * 0.5], 0.045, cor, 0.03); return this;
  }
  cxg(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
  perfilg(pts, prof) { return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: prof, bevelEnabled: false }).translate(0, 0, -prof / 2); }
  base(w, d, cor = 0xcfc6b4, h = 0.22) { return this.cx(w + 0.5, 0.5 + h * 0.5, d + 0.5, cor, 0, -0.5).cx(w, 0.5 + h, d, cor, 0, -0.5); } // piso que entra no terreno
  // quadro pintado (pinturas, placas, azulejos)
  painel(w, h, desenho, x, y, z, ry = 0, rx = 0) {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const g = c.getContext('2d'); desenho(g, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.85, side: THREE.DoubleSide }));
    o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.applyMatrix4(this.o); this.extra.push(o); return this;
  }
  // peça que se mexe: fn(objeto, tempo)
  vivo(monta, x, y, z, fn) { const k = new Obra(3); monta(k); const o = k.fim(); o.position.set(x, y, z); o.userData.mexe = fn; this.extra.push(o); return this; }
  fim() {
    const G = new THREE.Group(); MAT.queda.uniforms.tD.value = detail();
    for (const [k, l] of Object.entries(this.g)) if (l.length) { const m = new THREE.Mesh(mergeGeometries(l), MAT[k]); m.castShadow = k === 'solido' || k === 'metal'; m.receiveShadow = m.castShadow; G.add(m); l.forEach((g) => g.dispose()); }
    for (const o of this.extra) { o.traverse((q) => { if (q.isMesh) q.receiveShadow = true; }); G.add(o); } return G;
  }
}
// figuras de arte rupestre (bichos, gente e grafismos)
export function rupestre(g, w, h, cor, seed = 5) {
  const r = rng(seed); g.strokeStyle = g.fillStyle = cor; g.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const x = w * (0.12 + 0.19 * (i % 5)) + r() * 20, y = h * (0.2 + 0.28 * Math.floor(i / 5)) + r() * 14, s = h * 0.11; g.lineWidth = s * 0.22; g.beginPath();
    if (i % 3 === 0) { g.ellipse(x, y, s, s * 0.42, 0, 0, 7); g.fill(); g.beginPath(); for (const a of [-0.7, -0.4, 0.4, 0.7]) { g.moveTo(x + a * s, y); g.lineTo(x + a * s * 1.15, y + s); } g.moveTo(x + s * 0.8, y); g.lineTo(x + s * 1.35, y - s * 0.6); g.lineTo(x + s * 1.75, y - s * 0.4); g.moveTo(x + s * 1.35, y - s * 0.6); g.lineTo(x + s * 1.2, y - s * 1.3); }
    else if (i % 3 === 1) { g.arc(x, y - s * 0.8, s * 0.22, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - s * 0.6); g.lineTo(x, y + s * 0.2); g.lineTo(x - s * 0.5, y + s); g.moveTo(x, y + s * 0.2); g.lineTo(x + s * 0.5, y + s); g.moveTo(x - s * 0.6, y - s * 0.7); g.lineTo(x, y - s * 0.3); g.lineTo(x + s * 0.6, y - s * 0.7); }
    else for (let a = 0; a < 13; a += 0.3) g.lineTo(x + Math.cos(a) * a * s * 0.07, y + Math.sin(a) * a * s * 0.07);
    g.stroke();
  }
}
