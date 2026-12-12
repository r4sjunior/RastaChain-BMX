// Modo online: conversa com o servidor de salas e desenha os outros rastas na pista.
import * as THREE from 'three';
import { Rider } from './rider.js';
import { makeFrame } from './track.js';
import { clamp, lerp, damp, smooth } from './util.js';

// Servidor das salas usado quando o jogo está em hospedagem só de arquivos (Vercel). Se o endereço no Render mudar, troque aqui.
const SERVIDOR = 'https://rastachain-bmx.onrender.com';
const V = THREE.Vector3, ATRASO = 130, HZ = 20;
export const CORES = ['#ffc61a', '#3ddc7a', '#ff5a4d', '#4fb4ff', '#ff7ae0'];
const F = makeFrame(), _a = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

function placa(nome, cor) { // nome em cima da cabeça, sempre do mesmo tamanho na tela
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.font = '800 58px Rubik, system-ui, sans-serif'; const w = Math.min(500, g.measureText(nome).width + 56);
  g.fillStyle = 'rgba(26,16,32,.86)'; g.beginPath(); g.roundRect(256 - w / 2, 8, w, 78, 24); g.fill(); g.lineWidth = 7; g.strokeStyle = cor; g.stroke(); g.fillStyle = cor; g.beginPath(); g.moveTo(236, 88); g.lineTo(276, 88); g.lineTo(256, 120); g.fill();
  g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, 256, 49, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.center.set(0.5, 0); s.renderOrder = 5; return s;
}

class Parceiro {
  constructor(j) { this.id = j.id; this.r = new Rider(); this.placa = placa(j.nome, CORES[j.vaga]); this.grupo = new THREE.Group(); this.grupo.add(this.r.root, this.placa); this.grupo.visible = false; this.b = []; this.off = Infinity; this.lean = this.roll = 0; this.chave = j.rasta + j.nome + j.vaga; this.rasta = j.rasta; this.ok = this.r.setCharacter(j.rasta, null, true).catch((e) => console.warn(e)); }
  recebe(d) { const agora = performance.now(); this.off = Math.min(this.off + 0.4, agora - d[0]); if (this.b.length && d[0] <= this.b.at(-1)[0]) return; this.b.push(d); if (this.b.length > 30) this.b.shift(); this.visto = agora; this.ult = d; }
  // estado no instante da tela, entre as duas posições recebidas mais próximas
  agora() {
    const t = performance.now() - this.off - ATRASO, b = this.b; if (!b.length) return null; while (b.length > 2 && b[1][0] <= t) b.shift();
    const [p, n] = b; if (!n || t <= p[0]) { const o = p.slice(); o[2] += p[5] * clamp((t - p[0]) / 1000, 0, 0.25); return o; }
    const k = clamp((t - p[0]) / (n[0] - p[0]), 0, 1); if (p[1] !== n[1] || Math.abs(n[2] - p[2]) > 12) return k < 0.5 ? p : n;
    return p.map((x, i) => (i === 1 || i === 10 || i === 12 || i === 13 || Math.abs(n[i] - x) > 2.4 && (i === 7 || i === 8 || i === 11) ? (k < 0.5 ? x : n[i]) : lerp(x, n[i], k)));
  }
  passo(dt, o, pt, ct, camera) {
    const [, modo, s, l, y, vs, vl, flip, spin, pitch, ar, crash, , turbo, giro] = o, cv = modo === 1, chao = cv ? -ct.radius(s, l) : pt.H(s, l), h = y - chao;
    if (cv) ct.place(s, l, h, F); else pt.place(s, l, y, F);
    const head = clamp(Math.atan2(vl, Math.max(4, vs)), -0.8, 0.8), roll = cv || ar ? 0 : Math.atan((pt.H(s, l + 0.3) - pt.H(s, l - 0.3)) / 0.6);
    this.lean = damp(this.lean, clamp(giro * 0.34 + (cv ? 0 : pt.kappa(s) * vs * 0.14), -0.6, 0.6), 7, dt); this.roll = damp(this.roll, -roll, 12, dt);
    _q.setFromRotationMatrix(_m.makeBasis(_a.copy(F.right).negate(), F.up, F.fwd)).multiply(_q2.setFromEuler(_e.set(-pitch, -head, this.roll)));
    this.r.update(dt, { pos: F.pos, quat: _q, speed: crash ? 0 : vs, steer: clamp(giro + head * 0.5, -1, 1), flip, spin, lean: this.lean * 0.6, pedal: ar || crash ? 0 : clamp(vs * 0.62, 0, 10), crouch: clamp((ar ? 0.35 + Math.abs(flip % 6.28) * 0.25 : 0) + (turbo ? 0.3 : 0)), crash });
    const d = camera.position.distanceTo(F.pos), e = d * Math.tan((camera.fov * Math.PI) / 360) * 2 * 0.062; this.placa.position.copy(F.pos).addScaledVector(F.up, 2.15 + smooth(20, 50, d) * 0.8); this.placa.scale.set(e * 4, e, 1); this.placa.material.opacity = smooth(3.5, 7, d);
    return F;
  }
  larga() { this.grupo.removeFromParent(); this.placa.material.map.dispose(); this.placa.material.dispose(); this.r.descarta(); }
}

// acha onde estão as salas: no próprio endereço (JOGAR.bat, rede local) ou no SERVIDOR, que pode estar dormindo
let achado = null, busca = null;
const responde = async (u, ms) => { try { const r = await fetch(u + '/saude', { cache: 'no-store', signal: AbortSignal.timeout(ms) }); return r.ok && (await r.json()).salas === true; } catch { return false; } };
export function acorda() {
  if (achado) return Promise.resolve(achado); return (busca ??= (async () => {
    if (await responde(location.origin, 5000)) return (achado = location.origin);
    for (const fim = Date.now() + 100000; Date.now() < fim; await new Promise((r) => setTimeout(r, 2500))) if (await responde(SERVIDOR, 20000)) return (achado = SERVIDOR); return null;
  })().finally(() => { busca = null; }));
}

export class Online {
  // h: carregar(uf) → promessa · largar(vaga) · mudou(sala) · caiu(msg) · acabou() · primeiro(nome, resta)
  constructor(h) { this.h = h; this.ws = null; this.sala = null; this.id = 0; this.gente = new Map(); this.tEnvio = 0; this.correndo = false; this.vez = 0; }
  get on() { return !!this.sala; }
  get eu() { return this.sala?.jog.find((j) => j.id === this.id); }
  get dono() { return this.sala?.dono === this.id; }
  async entrar(dados) {
    if (this.ws || this.ligando) return; this.ligando = true; const vez = ++this.vez, base = await acorda(); if (vez !== this.vez) return; this.ligando = false; // saiu da tela enquanto esperava
    if (!base) return this.h.caiu('O servidor online não respondeu. Tente de novo daqui a pouco.');
    let erro = ''; const ws = (this.ws = new WebSocket(base.replace(/^http/, 'ws') + '/sala')), lim = setTimeout(() => { erro = 'O servidor online não respondeu.'; ws.close(); }, 20000);
    ws.onopen = () => { clearTimeout(lim); this.manda({ t: 'entrar', ...dados }); };
    ws.onmessage = (e) => { if (ws !== this.ws) return; const m = JSON.parse(e.data); if (m.t === 'erro') { erro = m.msg; ws.close(); } else this.chegou(m); };
    ws.onclose = () => { clearTimeout(lim); if (ws !== this.ws) return; const tinha = this.on; if (!erro) achado = null; this.limpa(); this.h.caiu(erro || (tinha ? 'A conexão com a sala caiu.' : 'Não deu para conectar. Tente de novo.')); };
  }
  manda(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  limpa() { const w = this.ws; this.ws = null; this.sala = null; this.id = 0; this.correndo = false; for (const g of this.gente.values()) g.larga(); this.gente.clear(); if (w && w.readyState < 2) w.close(); }
  sair() { this.vez++; this.ligando = false; if (this.ws) { this.manda({ t: 'sair' }); this.limpa(); } }
  async chegou(m) {
    if (m.t === 'eu') this.id = m.id;
    else if (m.t === 'sala') { this.sala = m; this.atualiza(); this.h.mudou(m); }
    else if (m.t === 'e') this.gente.get(m.id)?.recebe(m.d);
    else if (m.t === 'carregar') { const ws = this.ws; try { await this.h.carregar(m.uf); await Promise.all([...this.gente.values()].map((g) => g.ok)); } catch (e) { console.warn(e); } this.pronto = true; if (ws === this.ws) { this.manda({ t: 'carregado', n: m.n }); if (this.espera) { this.espera = false; this.vai(); } } }
    else if (m.t === 'largada') { if (this.pronto) this.vai(); else this.espera = true; }
    else if (m.t === 'acabou') { this.pronto = this.espera = false; this.h.acabou(); }
    else if (m.t === 'primeiro') this.h.primeiro(m);
  }
  vai() { if (!this.eu?.corre || this.sala.fase !== 'corrida') return; for (const g of this.gente.values()) { g.b.length = 0; g.ult = null; g.off = Infinity; } this.correndo = true; this.ultD = null; this.h.largar(this.eu.vaga); }
  atualiza() { // cria e retira os parceiros conforme a sala muda
    const vivos = new Set(); for (const j of this.sala.jog) { if (j.id === this.id) continue; vivos.add(j.id); const g = this.gente.get(j.id); if (g && g.chave === j.rasta + j.nome + j.vaga) continue; g?.larga(); this.gente.set(j.id, new Parceiro(j)); }
    for (const [id, g] of this.gente) if (!vivos.has(id)) { g.larga(); this.gente.delete(id); }
  }
  solta() { for (const g of this.gente.values()) g.grupo.removeFromParent(); } // antes de a fase antiga ser descartada
  envia(dt, sim, giro) {
    if (!this.correndo) return; this.tEnvio += dt; if (this.tEnvio < 1 / HZ) return; this.tEnvio %= 1 / HZ; const r = (x) => Math.round(x * 1000) / 1000;
    this.manda({ t: 'e', d: this.ultD = [Math.round(performance.now()), sim.mode === 'cave' ? 1 : 0, r(sim.s), r(sim.l), r(sim.y), r(sim.vs), r(sim.vl), r(sim.flip), r(sim.spin), r(sim.pitch), sim.air ? 1 : 0, r(sim.crash), sim.lap, sim.turboOn ? 1 : 0, r(giro), sim.score] });
  }
  passo(dt, { pt, ct, modo, cena, camera, sombra, faisca }) {
    const agora = performance.now(); for (const g of this.gente.values()) {
      const o = this.correndo && g.visto && agora - g.visto < 2500 && g.ult && g.agora(); g.grupo.visible = !!o && (o[1] === 1) === (modo === 'cave'); if (!g.grupo.visible) continue;
      if (g.grupo.parent !== cena) cena.add(g.grupo); if (g.sombra !== sombra) { g.sombra = sombra; g.r.root.traverse((q) => { if (q.isMesh) q.castShadow = sombra; }); }
      const f = g.passo(dt, o, pt, ct, camera); if (o[13] && !o[11]) faisca(f);
    }
  }
  // ordem da corrida: quem chegou primeiro, depois quem está mais à frente
  ordem(Lp, Lc) {
    const pos = (d) => (d ? (d[12] - 1) * (Lp + Lc) + (d[1] === 1 ? Lp : 0) + d[2] : 0);
    return (this.sala?.jog || []).filter((j) => j.corre).map((j) => { const d = j.id === this.id ? this.ultD : this.gente.get(j.id)?.ult; return { j, eu: j.id === this.id, p: pos(d), frac: d ? clamp(((d[1] === 1 ? Lp : 0) + d[2]) / (Lp + Lc)) : 0, volta: d ? d[12] : 1 }; })
      .sort((a, b) => (a.j.tempo && b.j.tempo ? a.j.tempo - b.j.tempo : a.j.tempo ? -1 : b.j.tempo ? 1 : b.p - a.p));
  }
}
