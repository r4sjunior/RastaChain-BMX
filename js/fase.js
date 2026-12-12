// O que deixa cada pista com a cara do estado: pórtico, bandeirinhas, monumentos e a comida típica.
import * as THREE from 'three';
import { Obra, MAT } from './obra.js';
import { MONUMENTOS } from './monumentos2.js';
import { R, makeFrame } from './track.js';
import { mod } from './util.js';

const V = THREE.Vector3, VD = 0x1d9a4f, AM = 0xffc61a, VM = 0xe0262b, AZ = 0x1f5fb4, BR = 0xf4f0e4, MAD = 0x8a6238;

export function monumento([modelo, , , , args = []], i = 1) { const k = new Obra(i * 7 + 3); MONUMENTOS[modelo](k, ...args); return k.em().fim(); }

// pórtico de chegada com o nome do estado, lido pelos dois lados
export function portico(e) {
  const k = new Obra(2), w = 5.4; for (const s of [-1, 1]) { k.cil(0.3, 0.26, 5.9, BR, s * w, -1.5, 0, 12).cil(0.42, 0.42, 1.9, 0x6a5a4c, s * w, -1.5, 0, 12).bola(0.36, AM, s * w, 4.65, 0); [VD, AM, VM].forEach((c, i) => k.aro(0.3, 0.06, c, s * w, 1 + i * 0.16, 0, Math.PI / 2)); }
  k.cx(w * 2 + 0.3, 1.7, 0.22, 0x1a1020, 0, 3.15); [VD, AM, VM].forEach((c, i) => k.cx(w * 2 + 0.3, 0.1, 0.26, c, 0, 4.85 + i * 0.1));
  const arte = (g, W, H) => {
    g.fillStyle = '#1a1020'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; let z = H * 0.72; const f = () => { g.font = `900 ${z}px Bungee, Impact, "Arial Black", sans-serif`; }; f(); const n = e.nome.toUpperCase(); while (g.measureText(n).width > W * 0.94) { z *= 0.95; f(); }
    const q = g.createLinearGradient(0, H / 2 - z * 0.4, 0, H / 2 + z * 0.4); q.addColorStop(0.32, '#25b35e'); q.addColorStop(0.34, '#ffc61a'); q.addColorStop(0.64, '#ffc61a'); q.addColorStop(0.66, '#ef3a3e'); g.fillStyle = q; g.fillText(n, W / 2, H * 0.53);
  };
  k.painel(w * 2, 1.55, arte, 0, 4, 0.13).painel(w * 2, 1.55, arte, 0, 4, -0.13, Math.PI); return k.fim();
}
// varal de bandeirinhas atravessando a pista (São João)
export function varal(i) {
  const k = new Obra(i), C = [VM, AM, VD, AZ, 0xe86ab0, BR]; for (const s of [-1, 1]) k.vara([s * 5, -1.4, 0], [s * 5, 4.3, 0], 0.06, MAD);
  k.fio(Array.from({ length: 9 }, (_, j) => [-5 + j * 1.25, 4.21 - Math.sin((j / 8) * Math.PI) * 0.8, 0]), 0.016, 0xf4ecd8, 3);
  for (let j = 1; j < 26; j++) { const u = j / 26, x = -5 + u * 10, y = 4.2 - Math.sin(u * Math.PI) * 0.8; k.tri([[x - 0.16, y, 0], [x + 0.16, y, 0], [x - 0.16, y - 0.42, 0], [x + 0.16, y, 0], [x, y - 0.26, 0], [x - 0.16, y - 0.42, 0], [x + 0.16, y, 0], [x + 0.16, y - 0.42, 0], [x, y - 0.26, 0]], C[(j + i) % 6]); }
  return k.fim();
}

// comida típica flutuando com um anel dourado
export function comida(prato) {
  const k = new Obra(5), [, f, [a, b, c]] = prato, r = k.r, G = (n, R, y, z, cor) => { for (let i = 0; i < n; i++) { const t = r() * 6.28, q = Math.sqrt(r()) * R; k.bola(z, cor, Math.cos(t) * q, y + r() * 0.04, Math.sin(t) * q, 1, 0.8, 1, 6); } };
  const P = {
    prato: () => { k.torno([[0, -0.05], [0.35, -0.04], [0.62, 0.1], [0.6, 0.12], [0, 0.03]], BR); k.bola(0.36, a, 0, 0.08, 0, 1, 0.42, 1); G(14, 0.36, 0.2, 0.07, b); G(8, 0.42, 0.18, 0.05, c); },
    peixe: () => { k.torno([[0, -0.05], [0.4, -0.04], [0.7, 0.08], [0.68, 0.1], [0, 0.03]], MAD); k.bola(0.3, a, 0, 0.16, 0, 1.7, 0.45, 0.8).perfil([[0, 0], [0.3, 0.22], [0.3, -0.22]], 0.08, a, 0.45, 0.18, 0); for (let i = 0; i < 4; i++) k.cx(0.04, 0.05, 0.34, b, -0.25 + i * 0.16, 0.26, 0, 0.4); k.bola(0.04, 0x101010, -0.38, 0.24, 0.12); G(7, 0.55, 0.08, 0.06, c); },
    panela: () => { k.torno([[0, -0.2], [0.4, -0.18], [0.55, 0.05], [0.5, 0.25], [0.46, 0.2], [0, 0.18]], a); for (const s of [-1, 1]) k.aro(0.1, 0.04, a, s * 0.56, 0.12, 0); G(22, 0.42, 0.19, 0.08, b); G(9, 0.4, 0.23, 0.06, c); },
    cuia: () => { k.torno([[0, -0.2], [0.36, -0.12], [0.55, 0.15], [0.52, 0.17], [0, 0.1]], a); k.cil(0.5, 0.5, 0.04, b, 0, 0.1, 0, 20); G(16, 0.4, 0.15, 0.07, c); },
    bola: () => { for (const [x, y, z] of [[-0.3, 0, 0.15], [0.3, 0, 0.15], [0, 0, -0.3], [0, 0.36, 0]]) k.bola(0.31, a, x, y, z, 1, 0.85, 1).bola(0.25, b, x, y + 0.08, z, 1, 0.85, 1); G(5, 0.2, 0.62, 0.06, c); },
    rolo: () => { k.cil(0.42, 0.42, 0.7, a, 0, -0.1, 0, 24, Math.PI / 2); for (let i = 0; i < 5; i++) k.aro(0.07 + i * 0.075, 0.02, i % 2 ? c : b, 0, 0.25, 0.36).aro(0.07 + i * 0.075, 0.02, i % 2 ? c : b, 0, 0.25, -0.36); },
    garrafa: () => { k.m('metal').torno([[0, -0.4], [0.22, -0.4], [0.22, 0.1], [0.08, 0.35], [0.08, 0.6], [0, 0.6]], a).m('solido').cil(0.225, 0.225, 0.22, BR, 0, -0.25, 0, 16).cil(0.09, 0.09, 0.08, c, 0, 0.58, 0); k.bola(0.14, VM, 0.45, -0.25, 0.1, 0.9, 1.2, 0.9).bola(0.07, 0x6a5a48, 0.45, -0.05, 0.1, 1.3, 0.8, 0.8); },
    pastel: () => { for (const [x, z, q] of [[-0.12, 0.1, 0.3], [0.15, -0.12, -0.3]]) k.em(x, 0, z, q).cx(0.95, 0.5, 0.1, a, 0, -0.2).bola(0.3, b, 0, 0.05, 0, 1.25, 0.65, 0.5).cx(1, 0.05, 0.12, c, 0, -0.22).cx(1, 0.05, 0.12, c, 0, 0.28); k.em(); },
    pizza: () => { k.perfil([[0, -0.6], [0.5, 0.35], [-0.5, 0.35]], 0.09, b).perfil([[-0.52, 0.33], [0.52, 0.33], [0.46, 0.5], [-0.46, 0.5]], 0.17, a); for (const [x, y] of [[0, -0.2], [0.2, 0.15], [-0.2, 0.12]]) k.bola(0.1, c, x, y, 0.05, 1, 1, 0.4).bola(0.1, c, x, y, -0.05, 1, 1, 0.4); },
    copo: () => { k.m('vidro').cil(0.2, 0.26, 0.75, a, -0.2, -0.35, 0, 16).m('solido').cil(0.19, 0.23, 0.55, a, -0.2, -0.33, 0, 16).vara([-0.2, -0.2, 0], [0, 0.65, 0], 0.025, VM); for (let i = 0; i < 3; i++) k.aro(0.17, 0.06, i % 2 ? c : b, 0.35, -0.2 + i * 0.16, 0.05, Math.PI / 2 - 0.2); },
    espeto: () => { k.m('metal').vara([-0.8, -0.25, 0], [0.8, 0.45, 0], 0.025, c).m('solido').vara([-0.95, -0.32, 0], [-0.7, -0.21, 0], 0.06, MAD); for (let i = 0; i < 4; i++) k.bola(0.22, i % 2 ? a : b, -0.4 + i * 0.3, -0.07 + i * 0.13, 0, 0.85, 1.1, 0.9); },
    bolo: () => { k.cx(0.9, 0.3, 0.6, a, 0, -0.2).cx(0.92, 0.08, 0.62, b, 0, 0.08).cx(0.92, 0.04, 0.62, c, 0, -0.06); G(10, 0.28, 0.18, 0.05, c); },
  }; P[f](); k.m('luz').aro(0.95, 0.045, AM, 0, 0.1, 0); return k.fim();
}

// distribui tudo no planeta: chamado pelo Planet
export function enfeitar(pl) {
  const t = pl.t, e = pl.e, f = makeFrame(), M = new THREE.Matrix4();
  const naPista = (o, s) => { t.place(s, 0, t.baseH(s), f); o.position.copy(f.pos); o.quaternion.setFromRotationMatrix(M.makeBasis(f.right, f.up, f.fwd.clone().negate())); pl.scene.add(o); return o; };
  naPista(portico(e), 22);
  if (e.festa) { let n = 0; for (const s of [33, ...t.ramps.map((r) => r.s - 6), t.L - 26]) naPista(varal(++n), s); }
  pl.marcos = [];
  for (const a of pl.areas) if (a.ponto) {
    const q = t.nearest(a.d), g = monumento(a.ponto, pl.marcos.length + 1), z = t.up[Math.round(mod(q.s - 8, t.L) / t.ds) % t.N].clone().sub(a.d);
    g.position.copy(a.d).multiplyScalar(R + a.h0); z.addScaledVector(a.d, -z.dot(a.d)).normalize(); g.quaternion.setFromRotationMatrix(M.makeBasis(new V().crossVectors(a.d, z), a.d, z)); g.scale.setScalar(a.sc); pl.scene.add(g);
    for (const o of g.children) if (o.userData.mexe) { const fn = o.userData.mexe; pl.anim.push((T) => fn(o, T)); }
    pl.marcos.push({ s: mod(q.s - 7, t.L), nome: a.ponto[1], lugar: a.ponto[2], obj: g });
  }
  pl.marcos.sort((a, b) => a.s - b.s);
}
// libera a memória de vídeo da fase antiga (materiais e árvores compartilhados ficam)
const fixos = new Set(Object.values(MAT));
export function descartar(scene) {
  scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; if (!o.geometry.userData.fixo) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) if (!fixos.has(m) && !m.userData.fixo) { m.map?.dispose(); m.dispose(); } if (o.isLight) o.shadow?.dispose?.(); });
  scene.traverse((o) => { if (o.isLight) o.shadow?.map?.dispose(); });
}
