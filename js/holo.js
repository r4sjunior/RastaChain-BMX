// Hologramas dos túneis: correntes de cubos de luz, malhas hexagonais, anéis de energia, projetores e pontos de dados.
// Tudo é luz (soma na imagem, sem sombra e sem colisão) e usa as três cores do tema do estado.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from './materials.js';
import { TAU } from './util.js';

const V = THREE.Vector3, NEVOA = 'float nev = exp(-pow(length(vP) * .019, 2.));', cor = (c) => new THREE.Color(c);
const luz = (frag, u = {}, vert = '', o = {}) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.time, ...u }, ...o,
  vertexShader: `uniform float uT; varying vec3 vP, vL, vC; varying vec2 vU; varying float vF;
    void main(){ vec3 p = position; vL = position; vU = uv; vC = vec3(1.); vF = 0.; mat4 I = mat4(1.);
    #ifdef USE_INSTANCING
      I = instanceMatrix; vF = I[3].x * 1.7 + I[3].z * 2.3;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC = instanceColor;
    #endif
    ${vert} vec4 q = modelViewMatrix * I * vec4(p, 1.); vP = q.xyz; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `uniform float uT; varying vec3 vP, vL, vC; varying vec2 vU; varying float vF; float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } ${frag}`,
});
const GIRA = 'float gi = uT * .45 + vF; p.xz = mat2(cos(gi), -sin(gi), sin(gi), cos(gi)) * p.xz; p.y += sin(uT * 1.1 + vF) * .12;';

// cubo só de arestas
function arestas(l, e) { const g = []; for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(new THREE.BoxGeometry(l + e, e, e).translate(0, a * l / 2, b * l / 2), new THREE.BoxGeometry(e, l + e, e).translate(a * l / 2, 0, b * l / 2), new THREE.BoxGeometry(e, e, l + e).translate(a * l / 2, b * l / 2, 0)); return mergeGeometries(g); }

// material que transforma um modelo pronto em projeção
export const projecao = (c) => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, vertexColors: true, uniforms: { uT: U.time, uC: { value: cor(c) } },
  vertexShader: 'uniform float uT; varying vec3 vP, vN, vK; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vY = w.y + w.x * .05; vK = color; float g = step(.985, sin(uT * 1.7 + floor(w.y * 4.) * 2.1)); vec4 q = viewMatrix * w; q.x += g * .12; vP = q.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec3 vP, vN, vK; varying float vY; void main(){ ${NEVOA}
    float f = 1. - abs(dot(normalize(vN), normalize(-vP))), l = dot(vK, vec3(.3, .55, .15)), sc = .62 + .38 * step(.45, fract(vY * 9. - uT * .9)), on = smoothstep(.9, 1., sin(vY * 1.3 - uT * 2.2));
    vec3 c = mix(uC, vK * 1.6, .38) * (.3 + l * .95) + uC * pow(f, 2.2) * 1.5 + uC * on * .55; gl_FragColor = vec4(c * sc * 1.25, (.5 + .4 * f) * nev); }`,
});

export class Holo {
  constructor(tunel, luzes, arte) {
    this.tn = tunel; this.t = tunel.t; this.S = tunel.S; this.r = tunel.r; this.cores = luzes.map(cor); this.f = tunel.f;
    this.correntes(arte); this.malhas(); this.trilhas(); this.aneis(); this.dados();
  }
  // lado (já espelhado) em que a corrente passa no ponto s; 0 = não passa
  static lado(t, s) { for (const [a, b, l] of CORR) if (s > a - 3 && s < b + 3) return l * t.mir; return 0; }
  // cubos de luz com a arte do estado dentro, ligados por feixes em que a informação corre
  correntes(arte) {
    const cubos = [], elos = [], f = this.f, M = new THREE.Matrix4(), q = new THREE.Quaternion(), d = new V(), C = this.cores; let n = 0;
    for (const [a, b, l] of CORR) {
      let ant = null; for (let s = a; s <= b; s += 5.2, n++) {
        this.t.center(s, f); const k = this.t.rad(s) - 1.75, th = 1.98 + Math.sin(n * 1.9) * 0.14, p = f.pos.clone().addScaledVector(f.right, l * this.t.mir * Math.sin(th) * k).addScaledVector(f.up, -Math.cos(th) * k);
        cubos.push([p, n, n % 3 ? 0.78 : 1.05]); if (ant) elos.push([ant, p, n]); ant = p;
      }
    }
    const inst = (g, m, l, pos) => { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, i) => { pos(x, M); o.setMatrixAt(i, M); o.setColorAt(i, C[x[x.length === 3 && x[1].isVector3 ? 2 : 1] % 3]); }); o.computeBoundingSphere(); o.frustumCulled = false; this.S.add(o); return o; };
    const pc = ([p, , e], m) => m.compose(p, q.identity(), d.set(e, e, e)), tx = { tA: { value: arte } };
    inst(mergeGeometries([arestas(1, 0.035), arestas(0.46, 0.022)]), luz(`void main(){ ${NEVOA} gl_FragColor = vec4(vC * (1.25 + .5 * sin(uT * 3. + vF)), nev); }`, {}, GIRA), cubos, pc);
    const faces = luz(`uniform sampler2D tA; void main(){ ${NEVOA} vec3 a = texture2D(tA, vU).rgb; float sc = .55 + .45 * step(.5, fract(vU.y * 16. - uT * .8)), bd = smoothstep(.36, .5, max(abs(vU.x - .5), abs(vU.y - .5))); gl_FragColor = vec4((a * .55 + vC * (.1 + bd * .3)) * sc, nev * .75); }`, tx, GIRA);
    faces.addEventListener('dispose', () => arte.dispose()); inst(new THREE.BoxGeometry(0.97, 0.97, 0.97), faces, cubos, pc);
    const Y = new V(0, 1, 0); inst(new THREE.CylinderGeometry(0.035, 0.035, 1, 5, 1, true), luz(`void main(){ ${NEVOA} float p = fract(vU.y * 2. - uT * .7 + vF), k = smoothstep(.72, 1., p); gl_FragColor = vec4(vC * (.32 + k * 1.9) + k * .5, nev); }`), elos, ([a, b], m) => { d.copy(b).sub(a); const L = d.length(); m.compose(a.clone().add(b).multiplyScalar(0.5), q.setFromUnitVectors(Y, d.divideScalar(L)), new V(1, L - 0.9, 1)); });
  }
  // colmeia de luz no alto da parede oposta à corrente
  malhas() {
    const [a, b, c] = this.cores, m = this.matMalha = luz(`uniform vec3 A, B, C; void main(){ ${NEVOA} vec2 p = vL2(); vec2 r = vec2(1., 1.7320508), h = r * .5, g1 = mod(p, r) - h, g2 = mod(p - h, r) - h, g = dot(g1, g1) < dot(g2, g2) ? g1 : g2, id = p - g; vec2 q = abs(g); float e = .5 - max(dot(q, vec2(.5, .8660254)), q.x), n = h1(floor(id * 2. + .5)), bat = fract(uT * .22 + n * 7.);
      float ln = smoothstep(.07, .015, e), ce = smoothstep(.0, .12, bat) * smoothstep(.5, .15, bat) * step(.62, n), on = smoothstep(.8, 1., sin(vU.x * 14. - uT * 1.6)); vec3 k = n < .75 ? A : n < .88 ? B : C; float bd = smoothstep(0., .1, vU.x) * smoothstep(1., .9, vU.x) * smoothstep(0., .22, vU.y) * smoothstep(1., .78, vU.y);
      gl_FragColor = vec4((mix(A, B, vU.x) * ln * (.38 + on * .8) + k * ce * .5 * step(.06, e)), bd * nev); }`.replace('vL2()', 'vec2(vU.x * 15., vU.y * 4.2)'), { A: { value: a }, B: { value: b }, C: { value: c } });
    for (const [s0, s1, l] of [[16, 32, 1], [44, 60, 1], [76, 92, -1], [100, 116, -1], [128, 144, 1], [158, 174, 1], [190, 206, -1], [214, 230, -1]]) this.tn.manto(s0, s1, l * this.t.mir * 1.9, l * this.t.mir * 2.72, 0.3, m);
  }
  // trilhas de luz no chão, com pulsos de informação, e colmeias nos trechos de parede sem pintura
  trilhas() {
    const [a, b, c] = this.cores, m = this.t.mir, tr = luz(`uniform vec3 A, B; uniform float uL; void main(){ ${NEVOA} float s = vU.x * uL, ce = floor(s / 4.), de = step(.5, h1(vec2(ce, 3.))), v = vU.y, y1 = mix(.3, .7, de), fr = fract(s / 4.), y0 = mix(.3, .7, step(.5, h1(vec2(ce - 1., 3.)))), y = mix(y0, y1, smoothstep(0., .16, fr));
      float ln = smoothstep(.055, .02, abs(v - y)), nó = smoothstep(.05, .035, abs(length(vec2((fr - .55) * 4. / 1.1, v - y1)) - .13)), p = smoothstep(.86, 1., fract(s * .045 - uT * .42)) + smoothstep(.93, 1., fract(s * .045 - uT * .42 + .5)), bd = smoothstep(0., .02, vU.x) * smoothstep(1., .98, vU.x), gr = smoothstep(.02, .0, abs(v - .04)) + smoothstep(.02, .0, abs(v - .96));
      gl_FragColor = vec4(A * ((ln + nó) * (.3 + p * 1.5) + gr * .35) + B * p * ln * .5, nev * bd); }`.replaceAll('nó', 'no'), { A: { value: a }, B: { value: b }, uL: { value: 0 } });
    // trechos contínuos fora das rampas; nos tapetes pintados a trilha passa por fora
    for (const [s0, s1] of [[6, 56], [70, 127], [141, 177], [191, 234]]) for (const l of [-1, 1]) { const k = tr.clone(); k.uniforms.uT = U.time; k.uniforms.uL.value = s1 - s0; this.tn.manto(s0, s1, l * 0.44, l * 0.6, 0.05, k); }
    this.matMalha.side = THREE.DoubleSide; for (const [s0, s1, l] of [[10, 24, 1], [28, 44, -1], [62, 78, 1], [98, 116, 1], [132, 148, -1], [150, 166, 1], [184, 200, 1], [204, 220, -1]]) this.tn.manto(s0, s1, l * m * 0.72, l * m * 1.62, 0.16, this.matMalha);
  }
  // portais de energia: abertos embaixo, ninguém encosta neles
  aneis() {
    const M = new THREE.Matrix4(), f = this.f; [36, 61, 84, 107, 129, 151, 173, 196, 217].forEach((s, i) => {
      const R = this.t.rad(s) - 0.35, g = new THREE.RingGeometry(R - 0.42, R, 90, 1, -Math.PI / 2 + 1.12, TAU - 2.24), m = this.matAnel ??= [0, 1, 2].map((k) => luz(`uniform vec3 A, B; void main(){ ${NEVOA} float a = atan(vL.x, vL.y), d = length(vL.xy), v = (d - float(R0)) / .42; float t1 = step(.35, fract(a * 9.549 + uT * .35)) * smoothstep(.9, .94, v), t2 = step(.5, fract(a * 28.65 - uT * .8)) * step(.5, v) * step(v, .72), t3 = step(v, .1), cor = smoothstep(.75, 1., sin(a * 2. - uT * 2.2)) * step(.1, v) * step(v, .9); float fim = smoothstep(2.02, 1.7, abs(a)); gl_FragColor = vec4(A * (t1 * 1.1 + t3 * .9) + B * (t2 * .75 + cor * .6), nev * fim); }`.replace('float(R0)', 'R0'), { A: { value: this.cores[k] }, B: { value: this.cores[(k + 1) % 3] } }));
      g.computeBoundingBox(); const mat = m[i % 3].clone(); mat.uniforms.uT = U.time; mat.fragmentShader = mat.fragmentShader.replaceAll('R0', (R - 0.42).toFixed(3)); const o = new THREE.Mesh(g, mat);
      this.t.center(s, f); o.position.copy(f.pos); o.quaternion.setFromRotationMatrix(M.makeBasis(f.right, f.up, f.fwd.clone().negate())); this.S.add(o);
    });
  }
  // bits soltos no ar
  dados() {
    const n = 420, p = [], u = [], c = [], r = this.r, f = this.f; for (let i = 0; i < n; i++) { this.t.center(8 + r() * 226, f); const a = 0.95 + r() * (TAU - 1.9), k = (0.45 + r() * 0.42) * this.t.rad(100), q = f.pos.clone().addScaledVector(f.right, Math.sin(a) * k).addScaledVector(f.up, -Math.cos(a) * k); p.push(q.x, q.y, q.z); u.push(r(), r()); const x = this.cores[i % 3]; c.push(x.r, x.g, x.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(c, 3));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.time }, vertexShader: 'attribute vec3 tinta; uniform float uT; varying vec3 c; varying float k; void main(){ vec3 p = position; p.y += (fract(uT * .06 + uv.x) - .5) * 1.2; vec4 q = modelViewMatrix * vec4(p, 1.); k = exp(-pow(length(q.xyz) * .03, 2.)) * (.5 + .5 * sin(uT * 3. + uv.y * 40.)); c = tinta; gl_PointSize = clamp((uv.y > .6 ? 60. : 34.) / -q.z, 1., 9.); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 c; varying float k; void main(){ vec2 a = abs(gl_PointCoord - .5); float b = max(a.x, a.y); gl_FragColor = vec4(c * 1.3, k * (b > .3 ? 1. : .35)); }' }));
    o.frustumCulled = false; this.S.add(o);
  }
  // facho que sai do pedestal e envolve a peça da galeria
  projetor(raio, alto, k) {
    this.matFacho ??= this.cores.map((c) => luz(`uniform vec3 A; void main(){ ${NEVOA} float an = smoothstep(.04, 0., abs(vU.y - fract(uT * .28))); gl_FragColor = vec4(A * (pow(1. - vU.y, 2.2) * .17 + an * .3 * (1. - vU.y)) * (.8 + .2 * step(.5, fract(vU.x * 40.))), nev); }`, { A: { value: c } }));
    const o = new THREE.Mesh(new THREE.CylinderGeometry(raio * 1.06, raio * 0.82, alto, 28, 1, true).translate(0, alto / 2, 0), this.matFacho[k % 3]), b = new THREE.Mesh(new THREE.TorusGeometry(raio * 0.82, 0.045, 6, 30).rotateX(Math.PI / 2).translate(0, 0.05, 0), this.matBase ??= new THREE.MeshBasicMaterial({ color: this.cores[0] }));
    o.add(b); return o;
  }
}
const CORR = [[16, 62, -1], [72, 118, 1], [126, 178, -1], [186, 232, 1]];
