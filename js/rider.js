// O rasta na BMX: bicicleta modelada por código + personagem do RASTAX posado com cinemática inversa
// (mãos no guidão, pés nos pedais). Frente = +Z, cima = +Y, origem no chão entre as rodas.
import * as THREE from 'three';
import { CEL } from './util.js';
import { fundir } from './leve.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rod, VERDE, OURO, VERMELHO } from './props.js';
import { clamp, lerp, damp } from './util.js';

const V = THREE.Vector3, Q = THREE.Quaternion, v = (x, y, z) => new V(x, y, z);
const WR = 0.31, REAR = v(0, WR, -0.5), FRONT = v(0, WR, 0.56), BB = v(0, 0.33, -0.06), CRANK = 0.15;
const HEAD = v(0, 0.78, 0.36), PIVOT = 0.75;
const GRIP = v(0.33, 1.04, 0.33);

function buildBike() {
  const G = new THREE.Group(), S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.35, ...o });
  const gold = S(OURO, { metalness: 0.25 }), black = S(0x16161a, { roughness: 0.7, metalness: 0.1 }), steel = S(0xb9bec4, { metalness: 0.85, roughness: 0.28 }), tyre = S(0x121214, { roughness: 0.95, metalness: 0 });
  const add = (p, g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
  const wheel = (p) => {
    const W = new THREE.Group(); W.position.copy(p); const R0 = WR - 0.035;
    add(W, new THREE.TorusGeometry(R0, 0.036, 9, 34).rotateY(Math.PI / 2), tyre);
    const knobs = []; for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; knobs.push(new THREE.BoxGeometry(0.05, 0.014, 0.022).translate((i % 2 ? 1 : -1) * 0.01, WR - 0.002, 0).rotateX(a)); }
    add(W, mergeGeometries(knobs), tyre); add(W, new THREE.TorusGeometry(R0 - 0.035, 0.012, 6, 30).rotateY(Math.PI / 2), gold);
    const sp = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; sp.push(rod(v((i % 2 ? 1 : -1) * 0.03, Math.cos(a + 0.3) * 0.03, Math.sin(a + 0.3) * 0.03), v(0, Math.cos(a) * (R0 - 0.04), Math.sin(a) * (R0 - 0.04)), 0.0028, 0.0028, 3)); }
    add(W, mergeGeometries(sp), steel); add(W, new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10).rotateZ(Math.PI / 2), steel); return W;
  };
  const rear = wheel(REAR); G.add(rear);
  const seatT = v(0, 0.62, -0.22);
  add(G, mergeGeometries([rod(BB, seatT, 0.018), rod(seatT, HEAD, 0.018), rod(BB, v(0, 0.68, 0.385), 0.022), rod(v(0, 0.64, 0.4), v(0, 0.82, 0.345), 0.026),
    ...[-0.06, 0.06].flatMap((x) => [rod(v(x * 0.4, BB.y, BB.z), v(x, REAR.y, REAR.z), 0.011), rod(v(x * 0.3, seatT.y - 0.02, seatT.z), v(x, REAR.y, REAR.z), 0.01)])]), gold);
  add(G, rod(seatT, v(0, 0.72, -0.255), 0.014), steel);
  add(G, new THREE.CapsuleGeometry(0.055, 0.17, 4, 10).rotateX(Math.PI / 2 - 0.16).scale(1.15, 0.5, 1).translate(0, 0.745, -0.25), black);
  // frente que esterça: garfo, guidão, roda e farol
  const steer = new THREE.Group(); steer.position.copy(HEAD); G.add(steer); const L = (p) => p.clone().sub(HEAD);
  const front = wheel(L(FRONT)); steer.add(front);
  add(steer, mergeGeometries([-0.062, 0.062].flatMap((x) => [rod(L(v(x, 0.64, 0.4)), L(v(x, FRONT.y, FRONT.z)), 0.014), rod(L(v(0, 0.64, 0.4)), L(v(x, 0.64, 0.4)), 0.014)])), gold);
  add(steer, mergeGeometries([rod(L(v(0, 0.82, 0.345)), L(v(0, 0.88, 0.37)), 0.024), ...[-1, 1].flatMap((s) => [rod(L(v(0, 0.88, 0.385)), L(v(s * 0.06, 0.88, 0.385)), 0.012), rod(L(v(s * 0.06, 0.88, 0.385)), L(v(s * 0.17, GRIP.y, 0.36)), 0.012), rod(L(v(s * 0.17, GRIP.y, 0.36)), L(v(s * 0.38, GRIP.y, 0.32)), 0.012)]), rod(L(v(-0.145, 1, 0.365)), L(v(0.145, 1, 0.365)), 0.009)]), steel);
  for (const s of [-1, 1]) add(steer, rod(L(v(s * 0.26, GRIP.y, 0.343)), L(v(s * 0.4, GRIP.y, 0.316)), 0.02), black);
  const lamp = add(steer, new THREE.CylinderGeometry(0.035, 0.028, 0.07, 12).rotateX(Math.PI / 2).translate(0, 0.17, 0.08), black);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.031, 14).translate(0, 0.17, 0.118), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 2.8) })); lamp.add(glass);
  // placa com as cores da Tribo
  [VERDE, OURO, VERMELHO].forEach((c, i) => add(steer, new THREE.BoxGeometry(0.17, 0.045, 0.012).translate(0, 0.13 - i * 0.045, 0.06), S(c, { metalness: 0, roughness: 0.6 })));
  const crank = new THREE.Group(); crank.position.copy(BB); G.add(crank);
  add(crank, new THREE.TorusGeometry(0.075, 0.008, 6, 22).rotateY(Math.PI / 2).translate(-0.045, 0, 0), steel);
  add(crank, mergeGeometries([rod(v(-0.06, 0, 0), v(0.06, 0, 0), 0.02), rod(v(0.07, 0, 0), v(0.075, 0, CRANK), 0.012), rod(v(-0.07, 0, 0), v(-0.075, 0, -CRANK), 0.012)]), steel);
  const pedals = [1, -1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.125, 0, s * CRANK); add(p, new THREE.BoxGeometry(0.1, 0.022, 0.09), black); crank.add(p); return p; });
  if (CEL) fundir(G); return { G, rear, front, steer, crank, pedals, glass };
}

// ---------- ossos no espaço do mundo ----------
const _pq = new Q(), _q = new Q(), _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _p = new V();
function turn(bone, q) { bone.parent.getWorldQuaternion(_pq); bone.quaternion.premultiply(_pq).premultiply(q).premultiply(_pq.invert()); bone.updateWorldMatrix(false, true); }
function ik(up, lo, end, target, pole) {
  up.getWorldPosition(_a); lo.getWorldPosition(_b); end.getWorldPosition(_c);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_c); _d.subVectors(target, _a); const d = clamp(_d.length(), Math.abs(la - lb) + 0.01, (la + lb) * 0.995); _d.normalize();
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _e.copy(_d).multiplyScalar(ca * la).addScaledVector(_p, sa * la); // joelho/cotovelo em relação ao ombro/quadril
  turn(up, _q.setFromUnitVectors(_b.sub(_a).normalize(), _e.normalize()));
  lo.getWorldPosition(_b); end.getWorldPosition(_c); turn(lo, _q.setFromUnitVectors(_c.sub(_b).normalize(), _e.subVectors(target, _b).normalize()));
}

const loader = new GLTFLoader(), cache = new Map();
export function loadRasta(id, onProgress) {
  if (!cache.has(id)) cache.set(id, new Promise((ok, bad) => loader.load(`assets/rastas/${id}.glb`, ok, (e) => onProgress?.(e.total ? e.loaded / e.total : 0), bad)).catch((e) => { cache.delete(id); throw e; }));
  return cache.get(id);
}

// cópia independente do personagem: duas pessoas podem usar o mesmo rasta
function copiar(src) {
  const m = src.clone(true), par = new Map(); (function anda(a, b) { par.set(a, b); a.children.forEach((c, i) => anda(c, b.children[i])); })(src, m);
  src.traverse((o) => { if (o.isSkinnedMesh) { const n = par.get(o), k = o.skeleton.clone(); k.bones = o.skeleton.bones.map((b) => par.get(b)); n.bind(k, o.bindMatrix); } }); return { m, par };
}

export class Rider {
  constructor() {
    this.root = new THREE.Group();       // posição e inclinação do chão
    this.trick = new THREE.Group();      // manobras giram em torno do centro do conjunto
    this.trick.position.y = PIVOT; this.trick.rotation.order = 'YXZ'; this.root.add(this.trick);
    this.body = new THREE.Group(); this.body.position.y = -PIVOT; this.trick.add(this.body);
    this.bikeG = new THREE.Group(); this.body.add(this.bikeG); this.b = buildBike(); this.bikeG.add(this.b.G);
    this.man = new THREE.Group(); this.body.add(this.man);
    this.phase = 0; this.steer = 0; this.crouch = 0; this.model = null;
    // sombra de contato, para ler a altura do pulo na câmera do planeta
    this.ax = new V();
  }
  async setCharacter(id, onProgress, copia = false) {
    const gltf = await loadRasta(id, onProgress);
    if (this.fora) return; if (this.model) this.man.remove(this.model);
    const m = gltf.scene; if (!gltf.ready) {
      const pai = m.parent; pai?.remove(m); gltf.ready = true; m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
      const mix = new THREE.AnimationMixer(m), idle = gltf.animations.find((a) => a.name === 'idle'); if (idle) { mix.clipAction(idle).play(); mix.update(0.01); }
      gltf.bones = {}; gltf.rest = []; m.traverse((o) => { if (o.isBone) { gltf.bones[o.name.replace(/^mixamorig:?/, '')] = o; } });
      const keep = []; m.traverse((o) => { if (o.isBone) keep.push([o, o.quaternion.clone(), o.position.clone()]); }); mix.stopAllAction();
      for (const [o, q, p] of keep) { o.quaternion.copy(q); o.position.copy(p); gltf.rest.push([o, q]); }
      const box = new THREE.Box3().setFromObject(m); m.scale.setScalar(1.72 / (box.max.y - box.min.y));
    }
    if (copia) { const c = copiar(m); this.model = c.m; this.bones = {}; for (const k in gltf.bones) this.bones[k] = c.par.get(gltf.bones[k]); this.rest = gltf.rest.map(([o, q]) => [c.par.get(o), q]); this.copia = true; }
    else { this.model = m; this.bones = gltf.bones; this.rest = gltf.rest; }
    this.man.add(this.model);
    this.fit();
  }
  // mede o personagem e acha a inclinação do tronco em que as mãos alcançam o guidão
  fit() {
    const B = this.bones; this.resetBones(); this.root.updateWorldMatrix(true, true);
    const P = (b) => B[b].getWorldPosition(new V()), dist = (a, b) => P(a).distanceTo(P(b));
    this.leg = dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot'); this.arm = dist('LeftArm', 'LeftForeArm') + dist('LeftForeArm', 'LeftHand');
    const rq = this.man.getWorldQuaternion(new Q()).invert(), inv = this.man.matrixWorld.clone().invert();
    this.footQ = ['LeftFoot', 'RightFoot'].map((n) => rq.clone().multiply(B[n].getWorldQuaternion(new Q())));
    this.ankle = P('LeftFoot').applyMatrix4(inv).y - new THREE.Box3().setFromObject(this.model).applyMatrix4(inv).min.y; this.ankle = clamp(this.ankle, 0.04, 0.16);
    const hip = P('LeftUpLeg').applyMatrix4(inv), hp = P('Hips').applyMatrix4(inv); this.hipDrop = hp.y - hip.y;
    this.hipY = clamp(BB.y - CRANK + this.ankle + this.leg * 0.97, 0.72, 1.08);
    this.lean = 0.35;
    for (let i = 0; i < 24; i++) { this.pose(0); const sh = P('LeftArm'), g = this.gripPos(1, new V()); if (sh.distanceTo(g) < this.arm * 0.9) break; this.lean += 0.05; }
  }
  descarta() { // só o que é deste ciclista: modelo e texturas do rasta ficam no cache
    this.fora = true; if (this.model) { this.man.remove(this.model); if (this.copia) this.model.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
    const ms = new Set(); this.bikeG.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); ms.add(o.material); } }); for (const x of ms) x.dispose();
  }
  resetBones() { for (const [o, q] of this.rest) o.quaternion.copy(q); }
  gripPos(s, out) { return this.b.steer.localToWorld(out.set(s * GRIP.x, GRIP.y - HEAD.y, GRIP.z - HEAD.z)); }

  pose(t) {
    const B = this.bones; if (!B) return; this.resetBones();
    const w = this.man, X = this.ax.set(1, 0, 0).transformDirection(w.matrixWorld).clone(), Zp = v(0, 0, 1).transformDirection(w.matrixWorld), Yp = v(0, 1, 0).transformDirection(w.matrixWorld);
    const c = this.crouch, bob = Math.sin(this.phase * 2) * 0.012, l = this.lean + c * 0.35, q = new Q(), rot = (n, a, ax = X) => B[n] && turn(B[n], q.setFromAxisAngle(ax, a));
    // quadril atrás do selim, tronco inclinado, cabeça olhando para a frente
    const hy = this.hipY + this.hipDrop - c * 0.22 + bob, hz = -0.24 - c * 0.12;
    const h = B.Hips; w.localToWorld(_p.set(Math.sin(this.phase) * 0.015, hy, hz)); h.parent.worldToLocal(_p); h.position.copy(_p); h.updateWorldMatrix(false, true);
    rot('Hips', l * 0.5); rot('Spine', l * 0.22); rot('Spine1', l * 0.22); rot('Spine2', l * 0.2 + c * 0.1); rot('Neck', -l * 0.45); rot('Head', -l * 0.5);
    rot('Head', -this.steer * 0.5, Yp);
    const tgt = new V(), pole = new V();
    [['Left', 1, 0], ['Right', -1, 1]].forEach(([S, s, i]) => { // no espaço do conjunto, +X é a esquerda do rasta
      this.b.pedals[i].getWorldPosition(tgt); tgt.addScaledVector(Yp, this.ankle + 0.015).addScaledVector(Zp, -0.07);
      ik(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], tgt, pole.copy(Zp).addScaledVector(X, s * 0.35));
      const foot = B[S + 'Foot']; w.getWorldQuaternion(q).multiply(this.footQ[i]); foot.parent.getWorldQuaternion(_pq); foot.quaternion.copy(_pq.invert().multiply(q)); foot.updateWorldMatrix(false, true);
      this.gripPos(s, tgt); tgt.addScaledVector(Zp, -0.05).addScaledVector(Yp, 0.02).addScaledVector(X, s * 0.015);
      ik(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], tgt, pole.copy(X).multiplyScalar(s).addScaledVector(Yp, -0.25).addScaledVector(Zp, -0.35));
    });
  }

  // st: { pos, mat, speed, dist, steer, flip, spin, lean, pedal, crouch, crash }
  update(dt, st) {
    this.root.position.copy(st.pos); this.root.quaternion.copy(st.quat);
    this.trick.rotation.set(-st.flip, -st.spin, st.lean);
    this.b.rear.rotation.x += st.speed * dt / WR; this.b.front.rotation.x = this.b.rear.rotation.x;
    this.steer = damp(this.steer, st.steer, 10, dt); this.b.steer.rotation.y = -this.steer * 0.45;
    this.phase += st.pedal * dt; this.b.crank.rotation.x = this.phase; for (const p of this.b.pedals) p.rotation.x = -this.phase;
    this.crouch = damp(this.crouch, st.crouch, 14, dt);
    // tombo: o rasta voa para um lado e a bike capota para o outro
    const c = st.crash;
    if (c > 0) {
      this.man.position.set(0.5 * c, Math.max(-0.15, 2.4 * c - 2.6 * c * c), 1.6 * c); this.man.rotation.set(Math.min(c * 7, 4.6), c * 1.5, 0);
      this.bikeG.position.set(-0.5 * c, Math.max(0.12, 1.8 * c - 2 * c * c), 0.8 * c); this.bikeG.rotation.set(c * 4 * (c < 1 ? 1 : 1 / c), c * 3, Math.min(1.5, c * 3));
    } else { this.man.position.set(0, 0, 0); this.man.rotation.set(0, 0, 0); this.bikeG.position.set(0, 0, 0); this.bikeG.rotation.set(0, 0, 0); }
    this.root.updateWorldMatrix(true, true);
    if (c <= 0) this.pose(dt);
  }
}
