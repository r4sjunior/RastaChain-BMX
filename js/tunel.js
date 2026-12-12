// Ambientação de cada túnel: arte nas paredes e no chão, expressões pintadas, objetos no teto, arcos de luz e a galeria dos símbolos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Obra, MAT } from './obra.js';
import { MOTIVOS, gasta } from './motivos.js';
import { PENDENTES } from './pendentes.js';
import { monumento, comida } from './fase.js';
import { groundMaterial, detail, U } from './materials.js';
import { paint, rockGeo, scatter } from './props.js';
import { Holo, projecao } from './holo.js';
import { makeFrame } from './track.js';
import { damp, rng, TAU } from './util.js';

const V = THREE.Vector3, BR = 0xf4f0e4, VD = 0x1d9a4f, AM = 0xffc61a, VM = 0xe0262b, AZ = 0x1f6fd0, PT = 0x1a1a1e, LJ = 0xff7a20, RS = 0xff5aa8, CR = 0xf0e0bc, OU = 0xe8a828;
// tema · falas pintadas (2) · luzes (3 cores) · motivo [desenho, cores] · o que pende do teto
export const TEMAS = {
  AC: ['Floresta dos seringueiros', ['TXAI!', 'FLORESTANIA'], [0x60ff70, 0xffc040, 0xff5030], ['meandro', [0x2a1c14, 0xe8d8b0, VM]], 'poronga'],
  AP: ['Batuque do marabaixo', ['MARABAIXO', 'MEIO DO MUNDO'], [0xff4038, 0xffffff, 0xffc61a], ['tambor', [0x3a1a14, VM, BR, AM]], 'caixa'],
  AM: ['Arena de Parintins', ['É BOI-BUMBÁ!', 'MANINHO!'], [0xff2830, 0x2870ff, 0xffffff], ['penas', [PT, VM, AZ, BR]], 'cocar'],
  PA: ['Arte marajoara e Círio', ['ÉGUA!', "PAI D'ÉGUA"], [0xffc61a, 0xff5030, 0xffffff], ['marajoara', [0xe8d4b0, 0xa02c1c, PT]], 'miriti'],
  RO: ['Trilhos da Mad Maria', ['MAD MARIA', 'MADEIRA-MAMORÉ'], [0xffb040, 0xff4020, 0x40ff70], ['trilho', [0x5a4a40, 0x7a5030, 0xb8bcc4]], 'lanterna'],
  RR: ['Cristais de Makunaima', ['MAKUNAIMA', 'MUNDO PERDIDO'], [0xff70e0, 0xb080ff, 0xffffff], ['losango', [0x2a1a1c, 0xd8a860, 0xa83020, BR]], 'cesto'],
  TO: ['Ouro do Jalapão', ['JALAPÃO', 'CAPIM DOURADO'], [0xffd040, 0xffa020, 0x40e0d0], ['mandala', [0x5a3010, 0xffc840, 0xc07818]], 'mandala'],
  AL: ['Espelhos do guerreiro', ['ARRETADO!', 'É GUERREIRO!'], [0xff4050, 0xffd040, 0x40e0ff], ['renda', [0, BR, 0xff8050]], 'guerreiro'],
  BA: ['Axé e fitas do Bonfim', ['AXÉ!', 'ÔXE!'], [0xffc61a, 0xff3040, 0x3090ff], ['fitas', [0x2a1a10, VM, BR, AZ, AM, VD, RS]], 'bonfim'],
  CE: ['Areias coloridas e redes', ['ARRE ÉGUA!', 'TERRA DA LUZ'], [0xffa030, 0xffe080, 0x30c8c0], ['areia', [0xe8a060, 0xc84a30, 0xf4dcae, 0x3a9aa0]], 'rede'],
  MA: ['Jamaica brasileira', ['REGGAE ROOTS', 'ILHA DO AMOR'], [0x20e060, 0xffd020, 0xff3030], ['azulejo', [0xf0f4f8, 0x1f5fb4, 0x60a0d8]], 'vinil'],
  PB: ['Arraial de São João', ['OXENTE!', 'OLHA O FORRÓ!'], [0xffb030, 0xff4030, 0x40b0ff], ['bandeirinha', [0x1c2450, VM, AM, VD, BR, LJ]], 'balao'],
  PE: ['Frevo e cordel', ['É FREVO!', 'VISSE?'], [0xff3040, 0xffd020, 0x30a0ff], ['cordel', [CR, PT, VM]], 'sombrinha'],
  PI: ['Galeria da Serra da Capivara', ['PRÉ-HISTÓRIA', 'CAJUÍNA'], [0xff6020, 0xffa040, 0xffe0a0], ['rupestre', [0xc88a5c, 0x8a2414]], 'capivara'],
  RN: ['Dunas, caju e sal', ['COM EMOÇÃO!', 'TERRA DO SOL'], [0xffd060, 0xff7030, 0x40d0ff], ['areia', [0xf4e8cc, 0xe8b060, 0x40a8c0, 0xffffff]], 'caju'],
  SE: ['Barcos de fogo', ['BARCO DE FOGO', 'SERGIPANIDADE'], [0xff8020, 0xffe060, 0x30d0b0], ['renda', [0, BR, 0xffd890]], 'barcoFogo'],
  DF: ['Anjos e azulejos modernos', ['QUADRADINHO', 'CERRADO'], [0xffffff, 0x60a0ff, 0xffe080], ['quadrante', [0xf0f2f4, 0x1f5fb4, 0x40a0c8]], 'anjo'],
  BSB: ['Vitrais, rock e o Marco Zero', ['ROCK BRASÍLIA', 'VÉI!'], [0x3070ff, 0xa050ff, 0xffffff], ['vitral', [0x0c1440, 0x1c50d8, 0x5a30c0, 0x58b8ff]], 'guitarra'],
  GO: ['Festa do Divino', ['PEQUI!', 'CAVALHADAS'], [0xffffff, 0xff4040, 0xffd040], ['losango', [0xf0e4cc, 0x1f5fb4, VM, AM]], 'divino'],
  MT: ['Roda de siriri', ['CHAPA E CRUZ', 'SIRIRI'], [0xff5090, 0xffc030, 0x40b0ff], ['chita', [0x1f4fa0, 0xff5a7a, AM, 0x30a060]], 'viola'],
  MS: ['Arte kadiwéu e araras', ['TERERÉ', 'PANTANAL'], [0x3070ff, 0xffc030, 0x40e0a0], ['voluta', [0xe0c8a0, 0x6a2418, PT]], 'arara'],
  ES: ['Congo capixaba', ['POCAR!', 'Ê, CONGO!'], [0xff9030, 0xff5aa0, 0x40a8ff], ['tambor', [0x24384a, RS, AZ, BR]], 'casaca'],
  MG: ['Barroco mineiro', ['UAI!', 'TREM BÃO'], [0xffd060, 0xffa030, 0xfff0c0], ['barroco', [0x1c3458, OU, 0xb83a30]], 'sino'],
  RJ: ['Roda de samba', ['É SAMBA!', 'JÁ É!'], [0x30ff80, 0xff50b0, 0xffd020], ['calcadao', [0xf0ece0, 0x1c1a1e]], 'pandeiro'],
  SP: ['Metrópole do grafite', ['MEU!', 'SÓ CORRE'], [0xff3060, 0x30d0ff, 0xffd020], ['paulista', [0xe8e6e0, 0x1c1c20]], 'semaforo'],
  PR: ['Pinhões e pêssankas', ['PIÁ!', 'LEITE QUENTE'], [0xffb040, 0xff4040, 0x50d070], ['pinhao', [0xeae4d6, 0x2a2220, 0x8a5a34]], 'pessanka'],
  SC: ['Renda de bilro e Oktoberfest', ['ÓLHÓLHÓ!', 'EIN PROSIT!'], [0xffc040, 0xffffff, 0xff4030], ['renda', [0, 0xffffff, 0x9fd0ff]], 'caneco'],
  RS: ['Galpão gaúcho', ['BAH, TCHÊ!', 'MAS BAH!'], [0xff8030, 0x40c060, 0xffd040], ['pala', [0x7a2018, 0x1c1a20, 0x2a5a3a, CR]], 'uva'],
};

// material que brilha um pouco na própria cor: dá para ver no escuro sem gastar luzes
const lume = (forca, balanca) => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData.fixo = true; m.customProgramCacheKey = () => 'lume' + forca + !!balanca;
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${forca.toFixed(3)};`);
    if (balanca) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float fa = instanceMatrix[3].x + instanceMatrix[3].z; transformed.x += position.y * sin(uT * 1.5 + fa) * .07; transformed.z += position.y * cos(uT * 1.2 + fa * 1.7) * .06;');
  }; return m;
};
const ESCULTURA = lume(0.3), PENDE = lume(0.42, true), LAMPADA = new THREE.MeshBasicMaterial(); LAMPADA.userData.fixo = true;

const hex = (c) => '#' + new THREE.Color(c).getHexString();
const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const tinta = (map, e, o = {}) => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });

export class Tunel {
  constructor(cave, e) {
    this.c = cave; this.t = cave.t; this.S = cave.scene; this.f = makeFrame(); this.r = rng(e.nome.length * 31 + e.nivel); this.anim = []; this.galeria = []; this.e = e;
    const [, falas, luzes, [motivo, cores], pende] = TEMAS[e.uf]; this.luzes = luzes;
    this.paredes(motivo, cores, falas); this.holo = new Holo(this, luzes, this.arte()); this.arcos(); this.teto(pende); this.letreiro(); this.mostra();
  }
  // pedaço de parede de s0 a s1, do ângulo a ao b, com uv de 0 a 1 (u no sentido do túnel)
  manto(s0, s1, a, b, h, mat, { ru = 1, rv = 1, vira = false } = {}) {
    const ns = Math.ceil((s1 - s0) / 0.6), nt = Math.ceil(Math.abs(b - a) / 0.066), pos = [], uv = [], idx = [], W = nt + 1;
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) { const u = i / ns, v = j / nt, f = this.c.parede(s0 + (s1 - s0) * u, a + (b - a) * v, h); pos.push(f.pos.x, f.pos.y, f.pos.z); uv.push((vira ? 1 - u : u) * ru, v * rv); }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const q = i * W + j; idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); this.S.add(m); return m;
  }
  // altura livre da rocha acima do ponto (x, y) da seção s, e se o ponto cabe no tubo
  livre(s, x, y) { const c = this.t.center(s, makeFrame()).pos; let h = 0; for (; h < 8; h += 0.12) { const p = this.c.parede(s, Math.atan2(x, -(y + h))).pos; if (p.distanceTo(c) < Math.hypot(x, y + h)) break; } return h; }
  cabe(s, x, y, folga = 0.15) { return Math.hypot(x, y) < this.t.rad(s) - folga; }
  paredes(motivo, cores, falas) {
    const r = this.r, mir = this.t.mir, arte = this.arte = (furos) => { const t = tela(512, 512, (g, w, h) => { if (motivo === 'rupestre') this.rupestre(g, cores); else MOTIVOS[motivo](g, cores, r); gasta(g, w, h, r, furos); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    // faixas com a arte do estado, alternando os lados
    const mat = tinta(arte(240), 0.26, { opacity: 0.92 }), chao = tinta(arte(420), 0.1, { opacity: 0.62 });
    for (const [s0, s1, sd] of [[8, 22, -1], [26, 44, 1], [62, 78, -1], [98, 116, -1], [128, 146, 1], [150, 166, -1], [184, 200, -1], [204, 220, 1], [222, 236, -1]]) this.manto(s0, s1, sd * mir * 0.82, sd * mir * 1.78, 0.14, mat, { ru: Math.round((s1 - s0) / 6) });
    // tapetes pintados no chão, longe das rampas
    for (const [s0, s1] of [[12, 28], [44, 56], [86, 98], [116, 127], [158, 174], [204, 218]]) this.manto(s0, s1, -0.36, 0.36, 0.035, chao, { ru: Math.round((s1 - s0) / 4.4) });
    // expressões pintadas com tinta spray
    const falar = (txt, k) => tinta(tela(1024, 320, (g, w, h) => {
      let z = 230; const f = () => { g.font = `900 ${z}px Bungee, Impact, "Arial Black", sans-serif`; }; f(); while (g.measureText(txt).width > w * 0.9) { z *= 0.95; f(); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const c = this.luzes.map(hex), L = g.measureText(txt).width; g.lineWidth = 34; g.strokeStyle = '#140c18'; g.strokeText(txt, w / 2, h / 2); g.lineWidth = 12; g.strokeStyle = c[(k + 1) % 3]; g.strokeText(txt, w / 2 + 5, h / 2 + 6);
      const q = g.createLinearGradient(0, h / 2 - z * 0.4, 0, h / 2 + z * 0.4); q.addColorStop(0, '#fffbe8'); q.addColorStop(0.45, c[k % 3]); q.addColorStop(1, c[(k + 2) % 3]); g.fillStyle = q; g.fillText(txt, w / 2, h / 2);
      g.fillStyle = c[(k + 2) % 3]; for (let i = 0; i < 9; i++) { const x = w / 2 + (r() - 0.5) * L * 0.9, y = h / 2 + z * 0.3, n = 15 + r() * 60; g.fillRect(x, y, 5, n); g.beginPath(); g.arc(x + 2.5, y + n, 4.5, 0, 7); g.fill(); } // tinta escorrida
      gasta(g, w, h, r, 130, 0.7);
    }), 0.42), M = falas.map(falar);
    [[46, 58, 1], [80, 94, 1], [118, 130, -1], [168, 181, 1], [222, 235, 1]].forEach(([s0, s1, sd], i) => this.manto(s0, s1, sd * mir * 0.85, sd * mir * 1.5, 0.2, M[i % 2], { vira: sd * mir > 0 }));
    // Brasília: o Marco Zero, de onde a cidade foi medida, fica no chão do Buraco do Tatu
    if (this.e.uf === 'BSB') this.manto(31, 37, -0.5, 0.5, 0.06, tinta(tela(512, 512, (g, w) => {
      g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#fff6d8'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 232, 0, 7); g.stroke(); g.rotate(Math.PI / 2); g.lineWidth = 10; g.beginPath(); g.moveTo(0, -205); g.lineTo(0, 120); g.moveTo(-180, 40); g.quadraticCurveTo(0, -150, 180, 40); g.stroke(); g.font = '900 54px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('MARCO', 0, 150); g.fillText('ZERO', 0, 203);
    }), 0.4));
  }
  rupestre(g, [a, b]) { // bichos e gente da Serra da Capivara
    const r = this.r; g.globalAlpha = 0.35; g.fillStyle = hex(a); g.fillRect(0, 0, 512, 512); g.globalAlpha = 1; g.strokeStyle = g.fillStyle = hex(b); g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 64 + (i % 4) * 128, y = 64 + (i >> 2) * 128, s = 34 + r() * 8; g.lineWidth = 8; g.beginPath();
      if ((i * 7) % 5 < 3) { g.ellipse(x, y, s, s * 0.45, 0, 0, 7); g.fill(); g.beginPath(); for (const u of [-0.7, -0.4, 0.4, 0.7]) { g.moveTo(x + u * s, y); g.lineTo(x + u * s * 1.2, y + s); } g.moveTo(x + s * 0.8, y); g.lineTo(x + s * 1.3, y - s * 0.6); g.lineTo(x + s * 1.65, y - s * 0.35); g.moveTo(x + s * 1.3, y - s * 0.6); g.lineTo(x + s * 1.1, y - s * 1.3); }
      else { g.arc(x, y - s * 0.9, s * 0.25, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - s * 0.7); g.lineTo(x, y + s * 0.2); g.lineTo(x - s * 0.5, y + s); g.moveTo(x, y + s * 0.2); g.lineTo(x + s * 0.5, y + s); g.moveTo(x - s * 0.8, y - s); g.lineTo(x, y - s * 0.4); g.lineTo(x + s * 0.8, y - s); }
      g.stroke();
    }
  }
  // arcos de lâmpadas nas cores do tema
  arcos() {
    const L = []; for (let s = 18; s < this.t.open - 4; s += 17) for (let i = 0; i <= 26; i++) { const th = 0.78 + (i / 26) * (TAU - 1.56), f = this.c.parede(s, th, 0.28); L.push({ pos: f.pos.clone(), up: f.up.clone(), scale: 0.15, tint: new THREE.Color(this.luzes[(i + Math.round(s / 17)) % 3]).multiplyScalar(1.5) }); }
    this.S.add(scatter(new THREE.SphereGeometry(1, 8, 6), LAMPADA, L, { cast: false, receive: false }));
  }
  teto(nome) {
    const k = new Obra(9); PENDENTES[nome](k); const claro = (g) => { const a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] *= 3; return g; };
    const geo = mergeGeometries([...k.g.solido, ...k.g.metal, ...k.g.vidro, ...k.g.luz.map(claro)]), r = this.r, f = this.f, t = this.t, P = [], fios = [], M = new THREE.Matrix4(); geo.computeBoundingBox(); const bb = geo.boundingBox;
    for (let s = 11, i = 0; s < t.open - 8; s += 4.6, i++) { // três fileiras: esquerda, meio e direita
      let x = [-3.1, 2.9, 0.2, -2, 3.4][i % 5] + (r() - 0.5) * 0.7, y = 2.5 + r() * 1.1 + (Math.abs(x) < 1 ? 0.9 : 0), e = 1.25 + r() * 0.35; const S = s + r(), gi = (r() - 0.5) * 0.9, lc = Holo.lado(t, S); if (Math.abs(S - 27) < 3) continue;
      if (lc && Math.abs(x) > 1) x = -lc * Math.abs(x); // a corrente de luz passa do outro lado
      for (let n = 0; n < 40; n++) { let ok = true; for (const a of [bb.min.x, bb.max.x]) for (const b of [bb.min.y, bb.max.y]) for (const c of [bb.min.z, bb.max.z]) ok &&= this.cabe(S, x + (a * Math.cos(gi) + c * Math.sin(gi)) * e, y + b * e, 0.3); if (ok) break; x *= 0.93; e *= 0.975; y -= 0.02; } // só entra o que cabe no túnel
      t.center(S, f);
      const pos = f.pos.clone().addScaledVector(f.right, x).addScaledVector(f.up, y), q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(f.right, f.up, f.fwd.clone().negate())), topo = this.livre(S, x, y) + 0.2;
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), gi)); P.push({ pos, up: new V(0, 1, 0), quat: q, scale: e }); if (topo > 0.1) fios.push({ pos, up: f.up.clone(), scale: new V(1, topo, 1), tint: 0x9a8a70 });
    }
    this.S.add(scatter(geo, PENDE, P, { cast: false, receive: false }), scatter(paint(new THREE.CylinderGeometry(0.014, 0.014, 1, 4, 1, true).translate(0, 0.5, 0), 0xffffff), ESCULTURA, fios, { cast: false, receive: false }));
  }
  // nome do túnel logo na entrada
  letreiro() {
    const [nome] = this.e.gruta, tx = tela(1024, 256, (g, w, h) => {
      const c = this.luzes.map(hex), lin = (t, y, z, cor) => { const f = () => { g.font = `900 ${z}px Bungee, Impact, sans-serif`; }; f(); while (g.measureText(t).width > w * 0.9) { z *= 0.95; f(); } g.shadowColor = cor; g.shadowBlur = 22; g.fillStyle = cor; g.fillText(t, w / 2, y); g.shadowBlur = 0; };
      g.fillStyle = '#140c18'; g.fillRect(0, 0, w, h); g.strokeStyle = c[0]; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; lin(nome, h * 0.4, 100, '#fff6e0'); lin(TEMAS[this.e.uf][0].toUpperCase(), h * 0.74, 46, c[0]);
    });
    const f = this.t.center(27, this.f), m = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); m.position.copy(f.pos).addScaledVector(f.up, 0.1); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.right, f.up, f.fwd.clone().negate())); this.S.add(m);
    for (const x of [-3.2, 3.2]) { const h = this.livre(27, x, 1.05) + 0.2; m.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 5).translate(x, 0.95 + h / 2, 0), new THREE.MeshBasicMaterial({ color: this.luzes[0], fog: true }))); } // cabos até a rocha
  }
  // galeria: os símbolos do estado e a comida típica em patamares de pedra, sempre do lado oposto ao das moedas
  mostra() {
    const e = this.e, t = this.t, f = this.f, M = new THREE.Matrix4(), box = new THREE.Box3(), tam = new V(), pedra = paint(rockGeo(8, 4, 0.4), e.gruta[2]), matPedra = groundMaterial({ rock: 1, bump: 1 }), _ = pedra.computeBoundingBox(), lista = e.pontos.map((p, i) => () => monumento(p, i + 1)); lista.splice(2, 0, () => comida(e.prato));
    const queda = MAT.queda.clone(); queda.uniforms.uT = MAT.queda.uniforms.uT; queda.uniforms.tD = { value: detail() }; queda.uniforms.luz.value = 0.55;
    [[25, -1], [45, 1], [70, 1], [97, -1], [117, -1], [140, 1], [162, 1], [183, 1], [209, -1], [226, -1]].forEach(([s, lado], i) => {
      const n = i % lista.length, g = lista[n](), sd = lado * t.mir, holo = i >= lista.length, pj = holo && projecao(this.luzes[i % 3]);
      g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; if (holo && o.geometry.attributes.color) o.material = pj; else if (o.material === MAT.solido || o.material === MAT.metal) o.material = ESCULTURA; else if (o.material === MAT.queda) o.material = queda; else if (o.material.map) { o.material.emissive.set(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.3; } });
      if (n !== 2) for (const o of g.children) if (!o.userData.mexe && o.isMesh && !o.material.map) { const a = o.geometry.attributes.position; for (let j = 0; j < a.count; j++) if (a.getY(j) < -0.12) a.setY(j, -0.12); } // a parte enterrada do modelo não aparece embaixo do patamar
      const P = new THREE.Group(); box.setFromObject(g); for (const o of g.children) if (o.userData.mexe) for (let T = 0; T < 24; T += 0.8) { o.userData.mexe(o, T); box.expandByObject(o); } box.getSize(tam); // inclui o caminho das peças que se mexem
      let k = Math.min(3.5 / Math.max(tam.x, tam.z), 3.2 / tam.y); const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, y = -2.5, borda = Math.sqrt(t.rad(s) ** 2 - y * y); let x = borda - 1.2;
      // afasta da parede e, se preciso, diminui até a peça inteira caber no túnel
      const ca = Math.cos(0.5), sa = Math.sin(0.5), solta = n === 2, f0 = t.center(s, makeFrame()), curva = [-1.8, 0, 1.8].map((o) => [o, t.center(s + o, makeFrame()).pos.sub(f0.pos).dot(f0.right) * sd]), dentro = () => { const w = tam.x * k / 2, d = tam.z * k / 2, q = solta ? Math.hypot(w, d) : w * ca + d * sa, sobe = tam.y * k + (solta ? 0.5 : 0); return curva.every(([o, c]) => this.cabe(s + o, x + q - c, y + 0.35, 0.14) && this.cabe(s + o, x + q - c, y + sobe, 0.14)); };
      for (let j = 0; j < 80 && !dentro(); j++) if (x > borda - 2.15) x -= 0.06; else k *= 0.97;
      g.scale.setScalar(k); g.position.set(-cx * k, solta ? 0.5 - box.min.y * k : 0, -cz * k); P.add(g); const raio = Math.max(0.7, Math.min(1.7, Math.max(tam.x, tam.z) * k * 0.52));
      P.add(this.holo.projetor(raio, tam.y * k * 0.9 + 0.4, i)); t.center(s, f); P.position.copy(f.pos).addScaledVector(f.right, sd * x).addScaledVector(f.up, y);
      const z = f.fwd.clone().negate().addScaledVector(f.right, -sd * 0.55).normalize(), rk = new THREE.Mesh(pedra, matPedra); P.quaternion.setFromRotationMatrix(M.makeBasis(new V().crossVectors(f.up, z), f.up, z)); this.S.add(P);
      rk.position.set(0, 0.16 - pedra.boundingBox.max.y * 1.62, 0).addScaledVector(f.right.clone().multiplyScalar(sd * (borda - x - 0.3)).applyQuaternion(P.quaternion.clone().invert()), 1); rk.scale.set(raio + 1, 1.62, raio + 1); rk.rotation.y = this.r() * 6; P.add(rk); // patamar preso na rocha
      for (const o of g.children) if (o.userData.mexe) { const fn = o.userData.mexe; this.anim.push((T) => fn(o, T)); } if (n === 2) this.anim.push((T) => { g.rotation.y = T * 0.7; });
      this.galeria.push({ s, sd, P, casa: P.position.clone(), fora: f.right.clone().multiplyScalar(sd), k: 0 });
    });
  }
  update(T, s, th, dt) {
    for (const f of this.anim) f(T);
    // quem sobe pela parede não atravessa a escultura: ela recolhe para dentro da rocha
    const lado = Math.sin(th); for (const g of this.galeria) { const perto = Math.abs(g.s - s - 4) < 16 && lado * g.sd > 0.45; g.k = damp(g.k, perto ? 1 : 0, 7, dt); g.P.visible = g.k < 0.97 && Math.abs(g.s - s) < 75; g.P.position.copy(g.casa).addScaledVector(g.fora, g.k * 3); g.P.scale.setScalar(Math.max(0.01, 1 - g.k)); }
  }
}
