// Obstáculos novos (pneus e lama no planeta, cancelas na caverna) e as letras de CRYPTORASTAS espalhadas pela volta.
import * as THREE from 'three';
import { makeFrame } from './track.js';
import { CEL } from './util.js';

const V = THREE.Vector3, _m = new THREE.Matrix4(), F = makeFrame(), CORES = ['#1d9a4f', '#ffc61a', '#e0262b'];

// pilha de pneus: três aros pretos deitados, o de cima com faixa amarela
function pneus() {
  const g = new THREE.Group(), seg = CEL ? 10 : 18, geo = new THREE.TorusGeometry(0.34, 0.12, CEL ? 6 : 10, seg).rotateX(Math.PI / 2);
  const preto = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.85 }), faixa = new THREE.MeshStandardMaterial({ color: 0xffc61a, roughness: 0.6, emissive: 0x6a4a00, emissiveIntensity: 0.4 });
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, preto); m.position.set((i % 2) * 0.05, 0.12 + i * 0.2, 0); m.castShadow = m.receiveShadow = true; g.add(m); }
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 4, seg).rotateX(Math.PI / 2), faixa); t.position.set(0, 0.64, 0); g.add(t);
  return g;
}

// poça de lama: elipse brilhante que acompanha o chão
function lama(pt, m) {
  const ns = 14, nx = 8, pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= nx; j++) {
    const u = i / ns, v = j / nx * 2 - 1, k = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (0.85 + 0.15 * Math.sin(u * 9 + m.s)), s = m.s + u * m.len, x = m.x + v * m.w * k;
    pt.place(s, x, pt.H(s, x) + 0.035, F); pos.push(F.pos.x, F.pos.y, F.pos.z);
    c.set(0x3a2616).lerp(new THREE.Color(0x5c3c22), Math.abs(Math.sin(u * 7 + v * 3)) * 0.6); col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < ns; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, b = a + 1, d = a + nx + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); o.receiveShadow = true; return o;
}

// cancela: barra listrada que atravessa o chão da caverna, presa em dois postes
let listra = null;
function cancela(ct, z) {
  if (!listra) { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f0e4' : '#e0262b'; x.fillRect(i * 16, 0, 16, 8); } listra = new THREE.CanvasTexture(c); listra.colorSpace = THREE.SRGBColorSpace; listra.wrapS = THREE.RepeatWrapping; listra.repeat.set(3, 1); }
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 16; i++) { const th = (i / 16 * 2 - 1) * (z.w + 0.08); ct.place(z.s, th * ct.mir, 0.48, F); pts.push(F.pos.clone()); }
  const mat = new THREE.MeshStandardMaterial({ map: listra, emissive: 0xffffff, emissiveMap: listra, emissiveIntensity: 0.55, roughness: 0.5 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.075, 7), mat));
  const poste = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6, metalness: 0.4 });
  for (const th of [-(z.w + 0.08), z.w + 0.08]) { ct.place(z.s, th * ct.mir, 0, F); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6), poste); p.position.copy(F.pos).addScaledVector(F.up, 0.28); p.quaternion.setFromUnitVectors(new V(0, 1, 0), F.up); g.add(p); }
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a20 })); ct.place(z.s, 0, 0.6, F); luz.position.copy(F.pos); g.add(luz);
  return g;
}

// letra: placa redonda que gira e brilha (sprite: sempre de frente para a câmera)
function letra(ch, i) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), cor = CORES[i % 3];
  const gr = x.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, cor + 'cc'); gr.addColorStop(0.62, cor + '88'); gr.addColorStop(1, cor + '00'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.fillStyle = '#1a0c14'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff4d8'; x.stroke();
  x.font = '900 52px Bungee, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = cor === '#1d9a4f' ? '#5fe08f' : cor; x.fillText(ch, 64, 67);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(1.6); s.renderOrder = 3; return s;
}

export class Extras {
  constructor(pt, ct, sim, planeta, caverna) {
    this.sim = sim;
    for (const z of pt.tires) { const o = pneus(); pt.place(z.s, z.x, pt.H(z.s, z.x) - 0.02, F); o.position.copy(F.pos); o.quaternion.setFromRotationMatrix(_m.makeBasis(F.right.clone().negate(), F.up, F.fwd)); planeta.add(o); }
    for (const m of pt.mud) planeta.add(lama(pt, m));
    for (const z of ct.bars) caverna.add(cancela(ct, z));
    // a fonte pode chegar depois: redesenha as letras quando ela carregar
    const mk = () => sim.letters.map((c) => { const o = letra(c.ch, c.i), f = makeFrame(); if (c.w === 'planet') pt.place(c.s, c.l, pt.baseH(c.s) + c.h, f); else { ct.center(c.s, f); const r = ct.rad(c.s) - c.h; f.up.multiplyScalar(Math.cos(c.l)).addScaledVector(f.right, -Math.sin(c.l)); f.pos.addScaledVector(f.up, -r); } o.position.copy(f.pos); c.o = o; c.f = f; (c.w === 'planet' ? planeta : caverna).add(o); return o; });
    this.objs = mk();
    document.fonts?.load('52px Bungee').then(() => { for (const o of this.objs) { o.parent?.remove(o); o.material.map.dispose(); o.material.dispose(); } this.objs = mk(); }).catch(() => {});
  }
  update(T) {
    for (const c of this.sim.letters) {
      const o = c.o; if (!o) continue; o.visible = !c.got && c.w === this.sim.mode; if (!o.visible) continue;
      o.position.copy(c.f.pos).addScaledVector(c.f.up, Math.sin(T * 2.2 + c.i) * 0.15); o.material.rotation = Math.sin(T * 1.7 + c.i) * 0.18; o.scale.setScalar(1.6 + Math.sin(T * 4 + c.i) * 0.08);
    }
  }
}
