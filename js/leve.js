// Caminho de desenho para celular: materiais simples, só o que está à vista e céu em baixa resolução.
// No computador nada daqui é usado (CEL = false). Para testar no computador: ?cel=1
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from './util.js';
import { U } from './materials.js';
import { R } from './track.js';

const V = THREE.Vector3, _c = new V(), _d = new V(), _f = new V(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();

// sombra suave com 4 leituras (a padrão faz mais de 15 por pixel)
if (CEL) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);(?=\s*#endif\s*\}\s*return)/, `
  vec2 tx = 1. / shadowMapSize, g = shadowCoord.xy * shadowMapSize - .5, k = fract(g), o = (floor(g) + .5) * tx;
  shadow = mix(mix(texture2DCompare(shadowMap, o, shadowCoord.z), texture2DCompare(shadowMap, o + vec2(tx.x, 0.), shadowCoord.z), k.x),
    mix(texture2DCompare(shadowMap, o + vec2(0., tx.y), shadowCoord.z), texture2DCompare(shadowMap, o + tx, shadowCoord.z), k.x), k.y);`);

// ---------- materiais ----------
const trocas = new WeakMap();
function simples(m) {
  if (trocas.has(m)) return trocas.get(m);
  let n = m;
  if (m.isMeshStandardMaterial && !Object.hasOwn(m, 'onBeforeCompile')) {
    n = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, flatShading: m.flatShading, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
    n.color.multiplyScalar(1 - 0.25 * m.metalness); n.userData.fixo = true;
  } else if (m.isShaderMaterial && !m.fragmentShader.includes('tonemapping_fragment')) m.fragmentShader = m.fragmentShader.replace(/}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); // sem passada final, cada material acerta a própria cor
  trocas.set(m, n); return n;
}

// ---------- peças fundidas ----------
// junta as peças irmãs de cada grupo numa malha só (a cor vai para os vértices): a caixa-d'água cai de 43 desenhos para 1
const liso = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); liso.userData.fixo = true;
const pano = liso.clone(); pano.userData.fixo = true; // bandeira balança na placa de vídeo
pano.onBeforeCompile = (s) => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(uT * 5. + position.x * 5. + modelMatrix[3].x) * .1 * max(0., position.x);'); };
pano.customProgramCacheKey = () => 'pano';
const juntavel = (o) => { const m = o.material; return o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.map && !m.transparent && !Object.hasOwn(m, 'onBeforeCompile') && m.emissive.getHex() === 0; };
export function fundir(raiz, fora = new Set()) {
  const gs = []; raiz.traverse((o) => { if (!o.isMesh) gs.push(o); });
  for (const G of gs) {
    const bandeira = !!G.userData.cloth, l = G.children.filter((o) => juntavel(o) && !fora.has(o) && !o.userData.mexe); if (l.length < 2) continue; if (bandeira) G.userData.cloth = [];
    const geo = l.map((o) => {
      o.updateMatrix(); let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (o.material.flatShading) g.computeVertexNormals(); const c = o.material.color, n = g.attributes.position.count, v = o.material.vertexColors && g.attributes.color, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r * (v ? v.getX(i) : 1); a[i * 3 + 1] = c.g * (v ? v.getY(i) : 1); a[i * 3 + 2] = c.b * (v ? v.getZ(i) : 1); }
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.applyMatrix4(o.matrix);
    });
    const m = new THREE.Mesh(mergeGeometries(geo), bandeira ? pano : liso); m.castShadow = l.some((o) => o.castShadow); m.receiveShadow = l.some((o) => o.receiveShadow);
    for (const o of l) { for (const f of o.children.slice()) G.attach(f); G.remove(o); if (!o.geometry.userData.fixo) o.geometry.dispose(); } G.add(m); geo.forEach((g) => g.dispose());
  }
}

// ---------- corte do que não aparece ----------
// divide uma malha grande em blocos que dividem os mesmos vértices
function fatiar(o, lado) {
  const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, cel = new Map();
  for (let i = 0; i < n; i += 3) {
    const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2, k = [0, 1, 2].map((e) => Math.floor((p.getComponent(a, e) + p.getComponent(b, e) + p.getComponent(c, e)) / 3 / lado)).join();
    let l = cel.get(k); if (!l) cel.set(k, (l = [])); l.push(a, b, c);
  }
  for (const l of cel.values()) {
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(p.count > 65535 ? new THREE.Uint32BufferAttribute(l, 1) : new THREE.Uint16BufferAttribute(l, 1));
    const bb = new THREE.Box3(); for (const i of l) bb.expandByPoint(_c.fromBufferAttribute(p, i)); h.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(h, o.material); m.castShadow = false; m.receiveShadow = o.receiveShadow; o.add(m);
  }
  o.geometry = new THREE.BufferGeometry(); o.layers.mask = 0;
}

export class Corte {
  constructor(scene, planeta, fora = []) {
    this.planeta = planeta; this.malhas = []; this.grupos = []; this.q = 0; if (planeta) fundir(scene, new Set(fora.flatMap((f) => (f?.userData.prop ? [f.userData.prop] : [])))); const livre = new Set(); for (const f of fora) f?.traverse((o) => livre.add(o));
    const todos = []; scene.traverse((o) => { if (o.isMesh || o.isPoints) todos.push(o); });
    for (const o of todos) {
      o.material = Array.isArray(o.material) ? o.material.map(simples) : simples(o.material); if (livre.has(o) || o.isSkinnedMesh || o.isPoints) continue;
      const g = o.geometry, n = (g.index || g.attributes.position).count / 3;
      if (o.isInstancedMesh) {
        if (!g.boundingSphere) g.computeBoundingSphere(); const N = o.count, e = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) { o.getMatrixAt(i, _m); _s.copy(g.boundingSphere).applyMatrix4(_m); _s.center.toArray(e, i * 4); e[i * 4 + 3] = _s.radius; }
        o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.grupos.push({ o, N, e, m: o.instanceMatrix.array.slice(), c: o.instanceColor?.array.slice(), lista: new Int32Array(N).fill(-1), n: -1 });
      } else if (n > 6000 && !o.children.length && o.parent === scene) { fatiar(o, planeta ? 15 : 14); for (const f of o.children) this.malhas.push(f); } else this.malhas.push(o);
    }
  }
  // c = centro no mundo, r = raio
  ve(c, r) {
    _d.copy(c).sub(this.p); if (_d.dot(_f) < -r - 4) return false;
    if (!this.planeta) return _d.lengthSq() < (this.longe + r) ** 2;
    const h = Math.max(c.length(), 1), a = Math.acos(Math.min(1, Math.max(-1, c.dot(this.p) / (h * this.alt)))); // some atrás do horizonte
    return a < this.hor + Math.acos(Math.min(1, (R - 1) / (h + r))) + Math.asin(Math.min(1, r / h)) + 0.12;
  }
  // já = refaz agora; senão uma vez a cada 6 quadros
  passo(camera, ja = false, longe = 62) {
    if (!ja && this.q++ % 6) return; this.p = camera.position; this.longe = longe; this.alt = this.p.length(); this.hor = Math.acos(Math.min(1, (R - 1) / this.alt)); camera.getWorldDirection(_f);
    for (const o of this.malhas) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); o.layers.mask = this.ve(_s.center, _s.radius) ? 1 : 0; }
    for (const k of this.grupos) {
      const { o, N, e, m, c, lista } = k; let n = 0, mudou = false;
      for (let i = 0; i < N; i++) if (this.ve(_c.fromArray(e, i * 4), e[i * 4 + 3])) { if (lista[n] !== i) { lista[n] = i; mudou = true; } n++; }
      if (!mudou && n === k.n) continue; k.n = o.count = n; o.layers.mask = n ? 1 : 0; const M = o.instanceMatrix.array, C = o.instanceColor?.array;
      for (let j = 0; j < n; j++) { const i = lista[j]; for (let q = 0; q < 16; q++) M[j * 16 + q] = m[i * 16 + q]; if (C) for (let q = 0; q < 3; q++) C[j * 3 + q] = c[i * 3 + q]; }
      o.instanceMatrix.needsUpdate = true; if (C) o.instanceColor.needsUpdate = true;
    }
  }
}

// ---------- céu ----------
// pinta o céu numa imagem pequena e só cola atrás de tudo, onde o cenário não cobre
export class CeuLeve {
  constructor(sky) {
    this.alvo = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.cena = new THREE.Scene(); this.cam = new THREE.Camera(); this.n = 0; this.u = sky.u;
    const s = sky.mesh.material; s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', 'gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), 1.);'); const q = new THREE.Mesh(sky.mesh.geometry, s); q.frustumCulled = false; this.cena.add(q);
    const cola = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: this.alvo.texture } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, .99999, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb; gl_FragColor = vec4(c * c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    sky.mesh.material = cola; sky.mesh.renderOrder = 1000;
  }
  tamanho(w, h) { const k = Math.sqrt(120000 / (w * h)); this.alvo.setSize(Math.round(w * k), Math.round(h * k)); this.n = 0; }
  passo(r) { if (this.n++ % 2 && this.u.flash.value < 0.01) return; const s = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(this.alvo); r.render(this.cena, this.cam); r.setRenderTarget(null); r.shadowMap.needsUpdate = s; }
}
