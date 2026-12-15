// CRYPTORASTAS BMX GAME — BMX no mini-planeta. Junta pista, cenário, física, câmera, som e interface.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PlanetTrack, CaveTrack, makeFrame, R, RK } from './track.js';
import { Planet } from './world.js';
import { Cave } from './cave.js';
import { Rider } from './rider.js';
import { Sim, LAPS, WORD } from './sim.js';
import { Extras } from './letras.js';
import { Sky, DAYS } from './sky.js';
import { Dust, FinalShader } from './fx.js';
import { Input } from './input.js';
import { GameAudio } from './audio.js';
import { CHARACTERS } from './characters.js';
import { log } from './props.js';
import { U } from './materials.js';
import { clamp, lerp, damp, smooth, mod, rng, CEL } from './util.js';
import { Corte, CeuLeve } from './leve.js';
import { ESTADOS, FASES, BRASILIA, REGIOES, porUF } from './estados.js';
import { MAPA, VIEW } from './mapa.js';
import { MUSICAS } from './musicas.js';
import { comida, descartar } from './fase.js';
import { Online, CORES, acorda } from './online.js';

const $ = (id) => document.getElementById(id), V = THREE.Vector3, qs = new URLSearchParams(location.search);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rastax3.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rastax3.' + k, JSON.stringify(v)); } catch { /* sem storage */ } } };
const wait = () => new Promise((r) => setTimeout(r, 0));
const bar = (p, t) => { $('loadbar').style.width = `${Math.round(p * 100)}%`; if (t) $('loadtxt').textContent = t; };

// ---------- renderizador ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: CEL, powerPreference: 'high-performance' }); if (CEL) renderer.debug.checkShaderErrors = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = CEL ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
const input = new Input();
// pr = resolução · ms = MSAA (sem ele entra o FXAA da passada final) · sh/every = tamanho da sombra e a cada quantos quadros ela é refeita
// celular: desenha direto na tela (sem as passadas finais), por isso aguenta resolução maior
const QUAL = CEL ? [{ n: 'LEVE', pr: 1, sh: 512, every: 3 }, { n: 'MÉDIA', pr: 1.5, sh: 1024, every: 2 }, { n: 'ALTA', pr: 2, sh: 1024, every: 1 }] : [{ n: 'LEVE', pr: 0.85, ms: 0, sh: 1024, every: 3, bloom: false }, { n: 'MÉDIA', pr: 1, ms: 0, sh: 1024, every: 2, bloom: true }, { n: 'ALTA', pr: 1.5, ms: 4, sh: 2048, every: 1, bloom: true }];
const gpu = (() => { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; })();
const weak = /intel|uhd|iris|swiftshader|basic render|mali|adreno|vega \d/i.test(gpu); // vídeo integrado começa na MÉDIA
const QK = CEL ? 'qualCel' : 'qual'; let qual = clamp(store.get(QK, CEL ? 1 : weak ? 1 : 2), 0, 2), dynScale = 1, shFrame = 0;
renderer.shadowMap.autoUpdate = false;
function applyShadows() { const q = QUAL[qual]; for (const w of [planet, cave]) { if (!w) continue; w.sun.shadow.mapSize.set(q.sh, q.sh); w.sun.shadow.map?.dispose(); w.sun.shadow.map = null; } if (planet) planet.land.castShadow = !CEL && qual === 2; renderer.shadowMap.needsUpdate = true; }
let composer, renderPass, bloom, final, planet, cave, ceu, trava = false, veuV = 0;
const veu = document.createElement('div'); if (CEL) { veu.id = 'veu'; document.body.prepend(veu); }
function buildComposer() {
  if (CEL) { renderPass ??= { scene: null }; final ??= { uniforms: { dark: {}, blur: {}, warm: {}, t: {} } }; applyShadows(); return resize(); }
  composer?.dispose(); const q = QUAL[qual];
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.ms }));
  renderPass = new RenderPass(null, camera); composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.6, 0.95); bloom.enabled = q.bloom; const bs = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => bs(w / 2, h / 2); final = null; composer.addPass(bloom); composer.addPass(new OutputPass()); final = new ShaderPass(FinalShader); composer.addPass(final); final.uniforms.fxaa.value = q.ms ? 0 : 1; applyShadows();
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, QUAL[qual].pr) * dynScale; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (CEL) return ceu?.tamanho(w, h); composer.setPixelRatio(pr); composer.setSize(w, h); final.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr));
}
addEventListener('resize', () => resize());

// desenha um quadro
function pinta(dt) {
  if (!CEL) return composer.render(dt); const v = clamp(final.uniforms.dark.value || 0); if (v !== veuV) { veuV = v; veu.style.opacity = v; }
  if (cur === 'planet' || cave.day(sim.s) > 0) ceu.passo(renderer); renderer.render(renderPass.scene, camera);
}

// ---------- mundo ----------
const audio = new GameAudio();
let estado = porUF(qs.get('uf')?.toUpperCase()) || porUF(store.get('uf', 'RJ')) || porUF('RJ'), alvo = estado, viagem = false, env = null, foodObj = null, vistos = new Set();
let pt, ct, sim, sky, rider, dustP, dustC, coinMesh, extras, cur = null;
let charId = store.get('char', 'rasta01'), state = 'load', T = 0, camK = 0, camMode = store.get('cam', 0), storm = 0, flash = 0, black = 0, shake = 0, slow = 1, endT = 0, countT = 0;
const F = makeFrame(), G = makeFrame(), up = new V(0, 1, 0), fw = new V(0, 0, 1), rt = new V(), eye = new V(), look = new V(), camUp = new V(0, 1, 0), eyeN = new V(), lookN = new V(), _a = new V(), _b = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
let thCam = 0, lean = 0, dayIdx = 0, day = { ...DAYS[0] };

function envFor(renderer) { // reflexo simples de céu e terra para metal e água
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float y=normalize(p).y; gl_FragColor=vec4(mix(mix(vec3(.28,.15,.1),vec3(.75,.8,.85),smoothstep(-.1,.1,y)),vec3(.25,.42,.85),smoothstep(.1,.8,y)),1.); }' }));
  s.add(m); const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.04).texture; g.dispose(); return t;
}

async function boot() {
  buildComposer(); bar(0.05, 'Moldando o planeta…'); await wait(); await wait();
  await Promise.race([document.fonts?.load('40px Bungee').catch(() => 0), new Promise((r) => setTimeout(r, 1500))]); // o pórtico usa a fonte do jogo
  env = envFor(renderer); rider = new Rider();
  await montar(estado, (p, t) => bar(0.05 + p * 0.55, t)); bar(0.62, 'Chamando o rasta…'); await wait();
  try { await rider.setCharacter(charId, (p) => bar(0.62 + p * 0.3)); } catch (e) { console.warn(e); charId = 'rasta01'; await rider.setCharacter(charId); }
  bar(0.95, 'Aquecendo…'); await wait(); await aquecer((p) => bar(p));
  buildMenu(); menu(); bar(1); $('loading').classList.add('hide'); last = performance.now(); requestAnimationFrame(loop);
}
// constrói a fase de um estado: pista, física, planeta, caverna, moedas e comida
async function montar(e, aviso = () => {}) {
  if (planet) { net.solta(); planet.scene.remove(rider.root, sky.mesh); cave.scene.remove(rider.root, sky.mesh); descartar(planet.scene); descartar(cave.scene); renderer.renderLists.dispose(); }
  estado = e; pt = new PlanetTrack({ ...e.curva, nivel: e.nivel }); ct = new CaveTrack(e.curva); sim = new Sim(pt, ct);
  aviso(0.1, `Moldando ${e.art === 'a' || e.art === 'à' ? 'a' : 'o'} ${e.nome}…`); await wait(); planet = new Planet(pt, e);
  aviso(0.75, 'Cavando a caverna…'); await wait(); cave = new Cave(ct, e); sim.hazards = cave.hazards; if (!sky) { sky = new Sky(planet.scene); if (CEL) { ceu = new CeuLeve(sky); ceu.tamanho(innerWidth, innerHeight); } } applyShadows();
  planet.scene.environment = env; cave.scene.environment = env; planet.scene.environmentIntensity = 0.5; cave.scene.environmentIntensity = 0.06;
  for (const l of pt.logs) { const o = log(l.w * 2, 0.2); pt.place(l.s, l.x, pt.H(l.s, l.x) - 0.05, F); o.position.copy(F.pos); o.quaternion.setFromRotationMatrix(_m.makeBasis(F.right.clone().negate(), F.up, F.fwd)); planet.scene.add(o); }
  extras = new Extras(pt, ct, sim, planet.scene, cave.scene);
  dustP = new Dust(planet.scene); dustC = new Dust(cave.scene); buildCoins(); buildWord();
  if (CEL) { planet.corte = new Corte(planet.scene, true, [sky.mesh, planet.plane, planet.birds.m]); cave.corte = new Corte(cave.scene, false, [sky.mesh, cave.bats.m]); }
  foodObj = comida(e.prato || ['Coco gelado', 'cuia', [0x5a8a3c, 0xf4f0e4, 0xffffff]]); foodObj.scale.setScalar(1.15); planet.scene.add(foodObj); cur = null; snapPlane = true;
}
async function aquecer(aviso = () => {}) {
  sky.set(DAYS[0]);
  // compila os shaders e desenha um quadro de cada mundo ainda na tela de carregamento (sem engasgo ao começar)
  for (const w of ['cave', 'planet']) {
    sim.mode = w; sim.s = w === 'cave' ? 60 : 14; sim.l = 0; sim.y = sim.H(sim.s, 0); setScene(w); snap = true; place(0.016); drawCoins(); cameraStep(0.016); sceneStep(0.016); dust().update(0.016, innerHeight);
    if (!CEL) renderer.setRenderTarget(composer.readBuffer); await renderer.compileAsync(w === 'cave' ? cave.scene : planet.scene, camera); renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate = true; pinta(0.016); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); aviso(w === 'cave' ? 0.97 : 1); await wait();
  }
}
// troca de estado pelo menu: o texto muda na hora, o planeta vem em seguida
let tViagem = 0, depois = null;
function escolher(e, ja = false) { alvo = e; ficha(); clearTimeout(tViagem); if (e !== estado) tViagem = setTimeout(viajar, ja ? 0 : 260); }
async function viajar() {
  if (viagem) return; viagem = true;
  try {
    while (alvo !== estado) { const e = alvo; $('tripTxt').textContent = `Viajando para ${e.nome}…`; $('trip').classList.add('on'); await new Promise((r) => setTimeout(r, 40)); await montar(e); await aquecer(); }
    store.set('uf', estado.uf);
  } catch (e) { console.error(e); alvo = estado; } finally { viagem = false; $('trip').classList.remove('on'); last = performance.now(); }
  if (depois) { const f = depois; depois = null; f(); } else if (state === 'sala') resetWorld(); else if (state === 'menu' || state === 'end') { state = 'menu'; menu(); }
}

function buildCoins() {
  const rim = new THREE.TorusGeometry(0.3, 0.045, CEL ? 4 : 8, CEL ? 14 : 26), disc = new THREE.CylinderGeometry(0.29, 0.29, 0.05, CEL ? 14 : 26).rotateX(Math.PI / 2);
  const mk = (g, c, e) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.25, emissive: c, emissiveIntensity: e }), sim.coins.length); m.frustumCulled = false; m.castShadow = false; return m; };
  coinMesh = [mk(rim, 0xffc61a, 0.55), mk(disc, 0x1d9a4f, 0.5)];
  for (const c of sim.coins) { const f = makeFrame(); if (c.w === 'planet') pt.place(c.s, c.l, pt.baseH(c.s) + c.h, f); else { ct.center(c.s, f); const r = ct.rad(c.s) - c.h, u = f.up.clone(); f.up.multiplyScalar(Math.cos(c.l)).addScaledVector(f.right, -Math.sin(c.l)); f.pos.addScaledVector(f.up, -r); f.right.crossVectors(f.fwd, f.up); void u; } c.f = f; }
}
function drawCoins() {
  const N = sim.coins.length; let n = 0; for (let i = 0; i < N; i++) {
    const c = sim.coins[i], f = c.f; if (c.food && c.w === sim.mode) { foodObj.visible = !c.got; foodObj.position.copy(f.pos).addScaledVector(f.up, Math.sin(T * 2.4) * 0.12); foodObj.quaternion.setFromRotationMatrix(_m.makeBasis(_a.copy(f.right).negate(), f.up, f.fwd)).multiply(_q2.setFromAxisAngle(Yax, T * 1.3)); }
    if (CEL && (c.got || c.food || c.w !== sim.mode || (c.w === 'planet' ? c.f.up.dot(up) < 0.1 : Math.abs(c.s - sim.s - 24) > 34))) continue;
    if (c.got || c.food || c.w !== sim.mode) { _m.makeScale(0, 0, 0); } else { _q.setFromRotationMatrix(_m.makeBasis(_a.copy(f.right).negate(), f.up, f.fwd)).multiply(_q2.setFromAxisAngle(Yax, T * 2.6 + c.s * 0.3)); _m.compose(_b.copy(f.pos).addScaledVector(f.up, Math.sin(T * 3 + c.s) * 0.07), _q, _one); }
    for (const m of coinMesh) m.setMatrixAt(n, _m); n++;
  }
  for (const m of coinMesh) m.count = n; extras?.update(T);
  for (const m of coinMesh) m.instanceMatrix.needsUpdate = true;
}
const _q2 = new THREE.Quaternion(), Yax = new V(0, 1, 0), _one = new V(1, 1, 1);

function setScene(w) { if (cur === w) return; cur = w; const s = w === 'planet' ? planet.scene : cave.scene; s.add(sky.mesh, rider.root, ...coinMesh); renderPass.scene = s; renderer.shadowMap.needsUpdate = true; }
const dust = () => (sim.mode === 'planet' ? dustP : dustC);

// ---------- posição do rasta e câmera ----------
function riderFrame() { if (sim.mode === 'planet') pt.place(sim.s, sim.l, sim.y, F); else ct.place(sim.s, sim.l, sim.h, F); return F; }
let inp = { x: 0 };
function place(dt) {
  const f = riderFrame(), cv = sim.mode === 'cave', head = clamp(Math.atan2(sim.vl, Math.max(4, sim.vs)), -0.8, 0.8);
  const roll = cv ? 0 : Math.atan((sim.H(sim.s, sim.l + 0.3) - sim.H(sim.s, sim.l - 0.3)) / 0.6) * (sim.air ? 0 : 1);
  lean = damp(lean, clamp(inp.x * 0.34 + (cv ? 0 : sim.pt.kappa(sim.s) * sim.vs * 0.14), -0.6, 0.6), 7, dt); placeRoll = damp(placeRoll, -roll, 12, dt);
  _q.setFromRotationMatrix(_m.makeBasis(_a.copy(f.right).negate(), f.up, f.fwd)).multiply(_q2.setFromEuler(_e.set(-sim.pitch, -head, placeRoll)));
  const gas = sim.air || sim.crash ? 0 : inp.gas || sim.over ? clamp(sim.vs * 0.62, 2, 10) : 0;
  rider.update(dt, { pos: f.pos, quat: _q, speed: sim.crash ? 0 : sim.vs, steer: clamp(inp.x + head * 0.5, -1, 1), flip: sim.flip, spin: sim.spin, lean: lean * 0.6, pedal: gas, crouch: clamp((sim.air ? 0.35 + Math.abs(sim.flip % 6.28) * 0.25 : 0) + landK * 1.1 + (sim.turboOn ? 0.3 : 0)), crash: sim.crash });
}
let placeRoll = 0, landK = 0, snap = true;

function cameraStep(dt) {
  const f = F; let fov;
  if (sim.mode === 'planet') {
    // perto da caverna a câmera desce para trás do rasta; depois do salto ela volta a mostrar o planeta
    const hgt = Math.max(0, sim.y); const L = pt.L, near = smooth(L - 34, L - 15, sim.s), after = sim.big && sim.vh > -3 ? 1 : 0, want = camMode === 1 ? 1 : Math.max(near, sim.lap > 1 || sim.over ? after : 0);
    camK = snap ? want : damp(camK, want, want > camK ? 2.6 : 1.5, dt);
    const k = camK * camK * (3 - 2 * camK), kk = snap ? 1 : 1 - Math.exp(-3.2 * dt);
    up.lerp(f.up, kk).normalize(); fw.lerp(f.fwd, snap ? 1 : 1 - Math.exp(-1.9 * dt)); fw.addScaledVector(up, -fw.dot(up)).normalize(); rt.crossVectors(fw, up);
    // câmera do planeta: de cima e por trás, com uma leve oscilação
    const portrait = camera.aspect < 0.9 ? 1.5 : 1, a = 0.66, sw = 0.22 * Math.sin(T * 0.21), dist = (46 * RK + hgt * 0.6) * portrait;
    _a.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(fw, -Math.sin(a) * Math.cos(sw)).addScaledVector(rt, Math.sin(a) * Math.sin(sw) - 0.1).normalize();
    eyeN.copy(_a).multiplyScalar(dist); lookN.copy(up).multiplyScalar(10.6 * RK + hgt * 0.6).addScaledVector(fw, 2);
    const hi = sim.big ? lerp(2.2, -1.5, smooth(2, 12, sim.vh)) : 2.2;
    _a.copy(f.pos).addScaledVector(f.fwd, -5.6).addScaledVector(f.up, hi); _b.copy(f.pos).addScaledVector(f.fwd, 3.5).addScaledVector(f.up, 1.1);
    eyeN.lerp(_a, k); lookN.lerp(_b, k); fov = lerp(40, 62, k); camUp.copy(fw).multiplyScalar(1 - k).addScaledVector(up, 0.15 + k).normalize();
    const s = snap ? 1 : 1 - Math.exp(-lerp(9, 16, k) * dt); eye.lerp(eyeN, s); look.lerp(lookN, s);
  } else {
    thCam = snap ? sim.l : damp(thCam, sim.l, 4.5, dt); const s = Math.max(0.2, sim.s - 4.9); ct.place(s, thCam, 2.3 + Math.max(0, sim.h) * 0.5, G); eyeN.copy(G.pos);
    _b.copy(f.pos).addScaledVector(f.fwd, 3.2).addScaledVector(f.up, 1.05); ct.center(sim.s, G); _a.copy(G.up).lerp(f.up, 0.3).normalize(); if (_a.lengthSq() < 0.01) _a.copy(f.up);
    const q = snap ? 1 : 1 - Math.exp(-18 * dt); eye.lerp(eyeN, q); look.lerp(_b, q); camUp.lerp(_a, snap ? 1 : 1 - Math.exp(-5 * dt)).normalize(); fov = 66; up.copy(G.up); fw.copy(G.fwd); rt.copy(G.right);
  }
  const corta = snap; snap = false; shake = Math.max(0, shake - dt * 2.4); const z = shake * shake * (camK > 0.5 || sim.mode === 'cave' ? 0.16 : 0.5);
  camera.position.copy(eye); camera.up.copy(camUp); camera.lookAt(look); camera.position.x += (Math.random() - 0.5) * z; camera.position.y += (Math.random() - 0.5) * z;
  fov += sim.turboOn ? 7 : 0; if (camera.aspect < 0.9) fov = Math.min(80, fov * 1.15); camera.fov = damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix();
  if (CEL) (sim.mode === 'cave' ? cave : planet).corte.passo(camera, corta, 62 + 90 * (sim.mode === 'cave' ? cave.day(sim.s) : 0));
}

// ---------- efeitos por quadro ----------
const R0 = rng(4), jit = (k) => _b.set(R0() - 0.5, R0() - 0.5, R0() - 0.5).multiplyScalar(k); let dAcc = 0;
function effects(dt) {
  const D = dust(), f = F, cv = sim.mode === 'cave', col = cv ? 0xb9a894 : storm > 0.5 ? 0xa8623f : 0xe0a06a;
  if (!sim.air && !sim.crash && sim.vs > 5) { dAcc += dt * (cv ? 46 : 34) * (sim.turboOn ? 1.6 : 1); while (dAcc > 1) { dAcc--; _a.copy(f.pos).addScaledVector(f.fwd, -0.6).addScaledVector(f.right, (R0() - 0.5) * 0.15).addScaledVector(f.up, 0.08); const vel = jit(1.2).addScaledVector(f.up, 0.8).addScaledVector(f.fwd, sim.vs * 0.25); D.add(_a, vel, { life: cv ? 0.55 : 0.8, size: 0.12, grow: cv ? 1.1 : 1.3, a: cv ? 0.2 : 0.34, color: col }); } }
  if (sim.turboOn && !sim.crash) for (let i = 0; i < 2; i++) { _a.copy(f.pos).addScaledVector(f.fwd, -0.75).addScaledVector(f.up, 0.4); D.add(_a, jit(1).addScaledVector(f.fwd, -2), { life: 0.3, size: 0.14, grow: 0.5, a: 0.9, color: [0x1d9a4f, 0xffc61a, 0xe0262b][Math.floor(R0() * 3)] }); }
  if (!cv) for (const s of planet.smoke) { s.acc = (s.acc || 0) + dt * s.rate; if (s.acc > 1) { s.acc = 0; _a.copy(s.pos).add(jit(s.spread * 2)); D.add(_a, _b.copy(s.up).multiplyScalar(0.9).addScaledVector(rt, 0.5), { life: 2.6, size: s.size, grow: s.grow, a: s.a, color: 0xdfe3e6, drag: 0.1 }); } }
}
function burst(n, o, v = 3) { const D = dust(); for (let i = 0; i < n; i++) { _a.copy(F.pos).addScaledVector(F.up, 0.15); D.add(_a, jit(v * 2).addScaledVector(F.up, v * 0.4).addScaledVector(F.fwd, sim.vs * 0.3), o); } }

function sceneStep(dt) {
  const cv = sim.mode === 'cave', L = pt.L, target = cv ? 1 - smooth(ct.open - 30, ct.open - 10, sim.s) : smooth(L * 0.7, L * 0.88, sim.s);
  storm = damp(storm, target, cv ? 4 : sim.big ? 6 : 1.6, dt);
  const d = DAYS[dayIdx]; sky.set(d, 1 - Math.exp(-1.6 * dt)); flash = Math.max(0, flash - dt * 4); if (!cv && storm > 0.6 && Math.random() < dt * 0.45) { flash = 1; if (state === 'race') audio.thunderSfx(); }
  Object.assign(sky.u.uT, { value: T }); sky.u.uA.value = camera.aspect; sky.u.storm.value = storm; sky.u.flash.value = flash * 0.5; sky.u.pan.value.x += dt * (0.004 + 0.01 * inp.x * camK); U.time.value = T;
  const beat = state === 'menu' ? 0.3 : Math.pow(1 - ((T * 2.6) % 1), 3);
  if (!cv) {
    planet.light(d, storm, up, fw, rt, 1 - Math.exp(-4 * dt)); planet.sun.intensity += flash * 1.5; planet.update(T, beat);
    const a = T * 0.16, p = planet.plane; _a.copy(up).multiplyScalar(R + 11).addScaledVector(rt, Math.cos(a) * 26).addScaledVector(fw, 15 + Math.sin(a) * 4); p.position.lerp(_a, snapPlane ? 1 : 1 - Math.exp(-2 * dt)); snapPlane = false; p.visible = camK < 0.25 && !sim.big; // aviãozinho cruzando o céu
    const x = _b.copy(rt).multiplyScalar(-Math.sin(a)).normalize(); p.quaternion.slerp(_q.setFromRotationMatrix(_m.makeBasis(_a.crossVectors(up, x).normalize(), up, x.clone())), 0.1); p.userData.prop.rotation.z = T * 40;
    planet.birds.update(T, (b, i) => { const t = T * (0.22 + b.r * 0.05) + b.ph, h = R + 6.5 + b.r2 * 3.5; b.up.set(Math.sin(t) * 0.9, Math.cos(t * 0.7 + b.r3 * 2), Math.cos(t) * 0.9).normalize(); b.dir.set(Math.cos(t), -Math.sin(t * 0.7) * 0.4, -Math.sin(t)); b.dir.addScaledVector(b.up, -b.dir.dot(b.up)).normalize(); b.pos.copy(b.up).multiplyScalar(h); void i; });
  } else cave.update(T, sim.s, F, d, sim.l, dt);
  rider.b.glass.material.color.setRGB(5, 4.2, 2.8).multiplyScalar(cv || storm > 0.4 || dayIdx === 2 ? 1 : 0.2);
  black = Math.max(0, black - dt * 2.6); const into = !cv ? smooth(L - 6.2, L - 4.3, sim.s) : 0;
  final.uniforms.dark.value = Math.max(black, into); const fast = clamp((sim.vs - 9) / 10); final.uniforms.blur.value = (cv ? 0.16 : 0.12 * camK * camK) * fast + (sim.turboOn ? 0.07 : 0); final.uniforms.warm.value = dayIdx === 1 ? 1 : 0.4; final.uniforms.t.value = T % 10;
}
let snapPlane = true;

// ---------- eventos da física ----------
function events() {
  const race = state === 'race';
  for (const e of sim.ev.splice(0)) {
    if (e.type === 'coin') { if (race) audio.collect(); const D = dust(); for (let i = 0; i < 7; i++) D.add(e.c.f.pos, jit(5), { life: 0.45, size: 0.14, grow: 0.1, a: 0.9, color: i % 2 ? 0xffc61a : 0xfff0a0 }); }
    else if (e.type === 'food') { if (race) { audio.checkpoint(); pop((estado.prato?.[0] || 'Coco gelado').toUpperCase(), 300); } for (let i = 0; i < 16; i++) dust().add(e.c.f.pos, jit(7), { life: 0.7, size: 0.18, grow: 0.2, a: 0.95, color: [0x1d9a4f, 0xffc61a, 0xe0262b][i % 3] }); }
    else if (e.type === 'letter') { if (race) { audio.checkpoint(); pop(`LETRA ${e.c.ch}`, 250, true); } const D = dust(); for (let i = 0; i < 18; i++) D.add(e.c.o.position, jit(8), { life: 0.8, size: 0.2, grow: 0.3, a: 0.95, color: [0x1d9a4f, 0xffc61a, 0xe0262b][i % 3] }); wordHit = e.c.i; }
    else if (e.type === 'word') { if (race) { audio.siren(0.9, 0.12); banner(WORD, 'palavra completa · +5000'); } }
    else if (e.type === 'jump' && race) audio.jump();
    else if (e.type === 'ramp' && e.v > 3) { if (race) audio.vault(); burst(10, { life: 0.6, size: 0.2, grow: 1.4, a: 0.35, color: 0xd9945c }, 1.5); }
    else if (e.type === 'land') { landK = 0.3 + e.p * 0.7; shake = Math.max(shake, e.p * 0.7); if (race && e.p > 0.1) audio.land(e.p); burst(8 + Math.round(e.p * 26), { life: 0.8, size: 0.25, grow: 2, a: 0.4, color: cur === 'cave' ? 0xb9a894 : 0xe0a06a }, 2 + e.p * 2); }
    else if (e.type === 'trick') { if (race) { pop(e.name, e.pts, e.small); if (!e.small) audio.checkpoint(); } }
    else if (e.type === 'crash') { shake = 1; burst(36, { life: 1.1, size: 0.3, grow: 2.4, a: 0.5, color: cur === 'cave' ? 0xb9a894 : 0xd9945c }, 4); if (race) { audio.tileBreak(); audio.fall(); pop(e.why, 0, true, true); if (navigator.vibrate) navigator.vibrate(120); } }
    else if (e.type === 'respawn') { snap = true; black = 1; }
    else if (e.type === 'cave') { setScene('cave'); snap = true; black = 1; if (race) { tone(900); banner(estado.gruta[0], `${cave.tema} · suba pelas paredes`); } }
    else if (e.type === 'launch') {
      setScene('planet'); snap = true; camK = 1; storm = 0; tone(20000); dayIdx = Math.min(DAYS.length - 1, (sim.lap - 1) % DAYS.length); if (demo()) dayIdx = (menuLap++) % 3; sky.set(DAYS[dayIdx]);
      if (race) { audio.siren(0.9, 0.12); if (sim.over) { endT = 3.6; if (net.correndo) net.manda({ t: 'fim', pts: sim.score }); banner('MISSÃO CUMPRIDA!', 'último voo'); } else banner(sim.lap === LAPS ? 'ÚLTIMA VOLTA' : `VOLTA ${sim.lap}`, DAYS[dayIdx].nome + ' · segure S para o backflip'); }
    }
  }
}
let menuLap = 1;

// ---------- som: roda/vento e filtro da caverna ----------
let snd = null;
function initSound() {
  audio.init(); if (!audio.ctx || snd) return; const c = audio.ctx;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; audio.music.disconnect(); audio.music.connect(lp); lp.connect(audio.master); // música abafada dentro da caverna
  const n = c.createBufferSource(); n.buffer = audio.noise; n.loop = true; const mk = (t, f, q) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = t; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b); b.connect(g); g.connect(audio.sfx); return { b, g }; };
  snd = { lp, roll: mk('lowpass', 240, 0.8), wind: mk('bandpass', 900, 0.6) }; n.start(); applyMute();
}
const tone = (f) => snd && snd.lp.frequency.setTargetAtTime(f, audio.ctx.currentTime, 0.25);
function soundStep() { if (!snd) return; const t = audio.ctx.currentTime, on = state === 'race' && !sim.crash, v = clamp(sim.vs / 20); snd.roll.g.gain.setTargetAtTime(on && !sim.air ? 0.12 + v * 0.3 : 0, t, 0.04); snd.roll.b.frequency.setTargetAtTime(140 + v * 420, t, 0.1); snd.wind.g.gain.setTargetAtTime(on ? v * v * (sim.air ? 0.3 : 0.12) : 0, t, 0.12); snd.wind.b.frequency.setTargetAtTime(500 + v * 1300, t, 0.1); if (sim.mode === 'cave') tone(sim.s > ct.open ? 20000 : 900); }
let muted = store.get('mute', false); function applyMute() { audio.setMuted(muted); $('bMute').textContent = muted ? '🔇 SOM' : '🔊 SOM'; store.set('mute', muted); }

// ---------- interface ----------
function pop(name, pts, small, bad) { const d = document.createElement('div'); d.className = `pop${small ? ' sm' : ''}${bad ? ' bad' : ''}`; d.textContent = name; if (pts) { const b = document.createElement('b'); b.textContent = `+${pts}`; d.append(b); } $('pops').append(d); setTimeout(() => d.remove(), 1700); }
function banner(a, b = '') { const e = $('banner'); e.innerHTML = ''; const x = document.createElement('div'), y = document.createElement('small'); x.textContent = a; y.textContent = b; e.append(x, y); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`;
const show = (id) => { for (const p of ['menu', 'pause', 'end', 'online']) $(p).hidden = p !== id; $('hud').hidden = !['race', 'count', 'pause'].includes(state); document.body.classList.toggle('playing', state === 'race' || state === 'count'); };
function hud() { $('hLap').textContent = `${Math.min(sim.lap, LAPS)}/${LAPS}`; $('hTime').textContent = fmt(sim.time); $('hScore').textContent = sim.score.toLocaleString('pt-BR'); $('hCoin').textContent = sim.coinsGot; $('hFood').textContent = `${sim.foods}/${LAPS}`; wordHud(); $('hSpeed').textContent = Math.round(sim.vs * 3.6); $('hTurbo').style.width = `${sim.turbo * 100}%`; const p = (sim.mode === 'planet' ? sim.s : pt.L + sim.s) / (pt.L + ct.L); $('hProg').style.left = `${clamp(p) * 100}%`; }

// a palavra no alto da tela: cada letra acende quando é resgatada
let wordHit = -1;
function buildWord() { $('hWord').replaceChildren(...[...WORD].map((ch) => { const b = document.createElement('i'); b.textContent = ch; return b; })); wordHit = -1; }
function wordHud() { const l = $('hWord').children; for (const c of sim.letters) { l[c.i]?.classList.toggle('ok', c.got); if (c.i === wordHit) { l[c.i].classList.remove('pulse'); void l[c.i].offsetWidth; l[c.i].classList.add('pulse'); } } wordHit = -1; }
// câmera: 0 = automática (vê o planeta), 1 = sempre atrás do rasta
const CAMS = ['🎥 CÂMERA AUTO', '🎥 CÂMERA ATRÁS'];
function trocaCam() { camMode ^= 1; store.set('cam', camMode); camLbl(); if (state === 'race') pop(camMode ? 'CÂMERA ATRÁS' : 'CÂMERA AUTOMÁTICA', 0, true); }
function camLbl() { $('bCam').textContent = CAMS[camMode]; $('bCamT').textContent = camMode ? '🎥' : '🌍'; }
function buildMenu() {
  const box = $('thumbs'); for (const c of CHARACTERS) { const b = document.createElement('button'), i = new Image(); i.src = `assets/retratos/${c.id}.webp`; i.alt = c.nome; b.title = c.nome; b.dataset.id = c.id; b.append(i); b.onclick = () => choose(c.id); box.append(b); }
  mark(); $('bPlay').onclick = start; $('bResume').onclick = pause; $('bRestart').onclick = start; $('bQuit').onclick = menu; $('bAgain').onclick = start; $('bNext').onclick = () => (net.on ? voltarSala() : proximo()); $('bKeys').onclick = () => $('menu').classList.toggle('ajuda'); $('bPrev').onclick = () => passo(-1); $('bNextUF').onclick = () => passo(1); buildMapa(); $('bMenu').onclick = menu; $('bPause').onclick = pause; montarOnline();
  $('bQual').onclick = () => { qual = (qual + 1) % 3; store.set(QK, qual); dynScale = 1; trava = false; const s = renderPass.scene; buildComposer(); renderPass.scene = s; ql(); }; const ql = () => { $('bQual').textContent = `🎨 ${QUAL[qual].n}`; }; ql();
  $('bMute').onclick = () => { muted = !muted; initSound(); applyMute(); }; $('bCam').onclick = $('bCamT').onclick = trocaCam; camLbl(); $('bMute').textContent = muted ? '🔇 SOM' : '🔊 SOM';
  addEventListener('pointerdown', initSound, { once: true }); addEventListener('keydown', initSound, { once: true });
}
let busy = false;
async function choose(id) { if (busy || id === charId) return; busy = true; $('name').classList.add('busy'); try { await rider.setCharacter(id); charId = id; store.set('char', id); } catch (e) { console.warn(e); } busy = false; $('name').classList.remove('busy'); mark(); audio.click(); }
function mark() { for (const b of $('thumbs').children) b.classList.toggle('on', b.dataset.id === charId); $('name').textContent = CHARACTERS.find((c) => c.id === charId).nome; ficha(); }
// ---------- mapa do Brasil ----------
const recorde = (uf) => store.get('uf.' + uf, null);
const passo = (d) => escolher(FASES[mod(FASES.indexOf(alvo) + d, FASES.length)]);
function buildMapa() {
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), g = document.createElementNS(N, 'g'), h = document.createElementNS(N, 'g'); s.setAttribute('viewBox', VIEW); g.setAttribute('transform', 'scale(0.0001,-0.0001)'); s.append(g, h); $('mapa').append(s);
  for (const e of ESTADOS) {
    const p = document.createElementNS(N, 'path'), t = document.createElementNS(N, 'title'); p.setAttribute('d', MAPA[e.cod]); t.textContent = e.nome; p.append(t); p.dataset.uf = e.uf; p.onclick = () => escolher(e, true); g.append(p);
    const b = p.getBBox(); if (b.width * b.height < 2.2e9) { const c = document.createElementNS(N, 'circle'); c.setAttribute('cx', (b.x + b.width / 2) / 1e4); c.setAttribute('cy', -(b.y + b.height / 2) / 1e4); c.setAttribute('r', 0.95); c.onclick = p.onclick; const q = t.cloneNode(true); c.append(q); h.append(c); } // estados pequenos: alvo de toque maior
  }
  const b = document.createElementNS(N, 'g'); b.id = 'bsb'; b.innerHTML = '<title>Brasília, a capital</title><path class="fio" d="M-47.9 15.8L-38.6 23.2"/><rect x="-39.8" y="21.2" width="5.4" height="5.4" rx="1.2"/><text x="-37.1" y="25.4">★</text>'; b.onclick = () => escolher(BRASILIA, true); h.append(b);
}
function ficha() {
  const e = alvo, r = recorde(e.uf), n = ESTADOS.filter((x) => recorde(x.uf)).length; $('ufNome').textContent = e.nome; $('ufLema').textContent = e.lema; $('ufReg').textContent = `${REGIOES[e.reg]} · ${'●'.repeat(e.nivel)}${'○'.repeat(5 - e.nivel)}`; $('hUF').textContent = e.nome;
  $('pontos').innerHTML = ''; for (const [a, b] of [...e.pontos.map((p) => ['📍', p[1]]), ['🍽️', e.prato[0]], ['🦇', e.gruta[0].toLowerCase().replace(/(^|[\s-])(\S)/g, (m, x, y) => x + y.toUpperCase()).replace(/ (D[aeo]s?|E) /g, (m) => m.toLowerCase())]]) { const l = document.createElement('li'), i = document.createElement('i'); i.textContent = a; l.append(i, b); $('pontos').append(l); }
  $('best').textContent = r ? `${'★'.repeat(r.stars || 1)}${'☆'.repeat(3 - (r.stars || 1))}  ${r.score.toLocaleString('pt-BR')} pts · ${fmt(r.time)}` : 'Ainda não visitado'; $('prog27').textContent = `${n}/27 estados`;
  $('bsb')?.setAttribute('class', (e === BRASILIA ? 'on ' : '') + (recorde('BSB') ? 'ok' : '')); for (const p of $('mapa').querySelectorAll('path[data-uf]')) { const q = recorde(p.dataset.uf); p.setAttribute('class', (p.dataset.uf === e.uf ? 'on ' : '') + (q ? 's' + (q.stars || 1) : '')); if (p.dataset.uf === e.uf) p.parentNode.append(p); }
}
const seguinte = () => FASES[mod(FASES.indexOf(estado) + 1, FASES.length)];
function proximo() { const e = seguinte(); depois = start; escolher(e, true); }
let tPostal = 0;
function postal(m) { $('poNome').textContent = m.nome; $('poLugar').textContent = m.lugar; $('postal').classList.add('on'); clearTimeout(tPostal); tPostal = setTimeout(() => $('postal').classList.remove('on'), 3400); }
function resetWorld() { sim.reset(); vistos.clear(); $('postal').classList.remove('on'); endT = 0; dayIdx = 0; storm = 0; tone(20000); setScene('planet'); snap = true; camK = 0; }
function menu() { net.sair(); corrida = null; state = 'menu'; if (audio.ctx?.state === 'suspended') audio.pause(false); resetWorld(); audio.setMusic('menu'); show('menu'); mark(); }
function start() { trava = false; prova = null; if (busy) return; if (viagem || alvo !== estado) { depois = start; if (!viagem) { clearTimeout(tViagem); viajar(); } return; } initSound(); if (audio.ctx?.state === 'suspended') audio.pause(false); resetWorld(); audio.setMusic('f1', MUSICAS[estado.som].id); state = 'count'; countT = 3.2; lastN = 4; sky.set(DAYS[0]); $('pTit').textContent = net.on ? 'A CORRIDA CONTINUA' : 'PAUSA'; $('bRestart').hidden = net.on; $('bQuit').textContent = net.on ? 'SAIR DA SALA' : 'MENU'; show(null); }
function pause() {
  if (net.on) { if (state === 'race' || state === 'count') { const p = $('pause'); p.hidden = !p.hidden; document.body.classList.toggle('playing', p.hidden); } return; } // online a corrida não para
  if (state === 'race' || state === 'count') { was = state; state = 'pause'; audio.pause(true); show('pause'); } else if (state === 'pause') { state = was; audio.pause(false); show(null); } }
let was = 'race', lastN = 4;
function finish(fora = false) {
  state = 'end'; $('banner').classList.remove('on'); const best = recorde(estado.uf), bonus = Math.max(0, Math.round((230 - sim.time) * 30)), clean = sim.falls ? 0 : 2000, score = sim.score + bonus + clean, rec = !best || score > best.score; const stars = 1 + (sim.foods >= LAPS ? 1 : 0) + (sim.falls ? 0 : 1);
  if (!fora) store.set('uf.' + estado.uf, { score: Math.max(score, best?.score || 0), time: rec ? sim.time : best.time, stars: Math.max(stars, best?.stars || 0) }); ficha(); $('eUF').textContent = estado.nome; $('eStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); const px = seguinte(); $('bNext').textContent = `PRÓXIMO: ${px.uf}`; $('bNext').title = px.nome;
  $('eScore').textContent = score.toLocaleString('pt-BR'); $('eRec').hidden = !rec || fora; $('eList').innerHTML = ''; for (const [a, b] of [['Tempo', fmt(sim.time)], ['Moedas', sim.coinsGot], [estado.prato?.[0] || 'Coco gelado', `${sim.foods}/${LAPS}`], [WORD, `${sim.word}/${WORD.length}`], ['Giros e manobras', sim.tricks], ['Quedas', sim.falls], ['Bônus de tempo', `+${bonus}`], ['Sem cair', clean ? '+2000' : '—']]) { const l = document.createElement('li'), s = document.createElement('span'), t = document.createElement('b'); s.textContent = a; t.textContent = b; l.append(s, t); $('eList').append(l); }
  const on = net.on; $('bAgain').hidden = on; $('eRank').hidden = !on; $('eList').hidden = on; $('bMenu').textContent = on ? 'SAIR DA SALA' : 'MENU'; if (on) { $('bNext').textContent = 'VOLTAR À SALA'; $('bNext').title = ''; $('eStars').textContent = ''; placar(); }
  audio.finish(); audio.setMusic('menu'); show('end');
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'race' && !net.on) pause(); });

// ---------- online ----------
const demo = () => state === 'menu' || state === 'end' || state === 'sala';
let corrida = null, tRank = 0, convite = ''; // corrida: placar da última largada
const net = new Online({
  async carregar(uf) { corrida = null; if (state !== 'sala') voltarSala(); escolher(porUF(uf) || estado, true); while (net.on && (viagem || busy || alvo !== estado)) await new Promise((r) => setTimeout(r, 60)); },
  largar(vaga) { start(); sim.l = (vaga - 2) * 1.15; sim.y = sim.H(sim.s, sim.l); snap = true; tRank = 0; $('hRank').hidden = $('hPos').hidden = $('hPins').hidden = false; },
  mudou(s) { if (s.jog.some((j) => j.corre)) corrida = s.jog.filter((j) => j.corre); if (state === 'end') placar(); if (state === 'sala') { if (porUF(s.uf) && alvo.uf !== s.uf) escolher(porUF(s.uf)); pintaSala(); } },
  acabou() { net.correndo = false; if ((state === 'race' || state === 'count') && !sim.over) finish(true); else if (state === 'end') placar(); if (state === 'sala') pintaSala(); },
  primeiro(m) { const j = net.sala.jog.find((x) => x.id === m.id); if (j && m.id !== net.id && state === 'race') banner(`${j.nome} chegou!`.toUpperCase(), `faltam ${m.resta} segundos para a corrida fechar`); },
  caiu(msg) { $('hRank').hidden = $('hPos').hidden = $('hPins').hidden = true; if (state === 'sala') { abrirOnline(); $('oMsg').textContent = msg; } else if (state === 'race' || state === 'count') { $('pause').hidden = true; $('bRestart').hidden = false; $('bQuit').textContent = 'MENU'; $('pTit').textContent = 'PAUSA'; banner('CONEXÃO CAIU', 'você segue sozinho na pista'); } else if (state === 'end') { $('bNext').textContent = `PRÓXIMO: ${seguinte().uf}`; $('bAgain').hidden = false; $('bMenu').textContent = 'MENU'; } },
});
const faisca = (f) => { _a.copy(f.pos).addScaledVector(f.fwd, -0.75).addScaledVector(f.up, 0.4); dust().add(_a, jit(1).addScaledVector(f.fwd, -2), { life: 0.3, size: 0.14, grow: 0.5, a: 0.9, color: [0x1d9a4f, 0xffc61a, 0xe0262b][Math.floor(R0() * 3)] }); };
const nomeSalvo = () => store.get('nome', '') || CHARACTERS.find((c) => c.id === charId).nome.slice(0, 12);
function abrirOnline() { state = 'sala'; $('oMsg').textContent = ''; $('oNome').value ||= nomeSalvo(); show('online'); pintaSala(); acorda(); }
function voltarSala() { state = 'sala'; resetWorld(); audio.setMusic('menu'); $('oMsg').textContent = ''; show('online'); const e = porUF(net.sala?.uf); if (e) escolher(e); pintaSala(); }
function entrarSala(sala) { const nome = $('oNome').value.trim() || nomeSalvo(); store.set('nome', nome); $('oMsg').textContent = 'Conectando…'; setTimeout(() => { if (net.ligando) $('oMsg').textContent = 'Acordando o servidor… a primeira vez pode levar 1 minuto.'; }, 3000); net.entrar({ nome, rasta: charId, uf: alvo.uf, ...(sala && { sala }) }); }
const trocaPista = (d) => { if (net.dono && net.sala.fase === 'sala') net.manda({ t: 'uf', uf: FASES[mod(FASES.findIndex((e) => e.uf === net.sala.uf) + d, FASES.length)].uf }); };
function montarOnline() {
  $('bOnline').onclick = abrirOnline; $('oCriar').onclick = () => entrarSala(); $('oForm').onsubmit = (e) => { e.preventDefault(); const c = $('oCod').value.trim().toUpperCase(); if (c.length === 4) entrarSala(c); else $('oMsg').textContent = 'O código tem 4 letras.'; };
  $('oCod').oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); }; $('oAnt').onclick = () => trocaPista(-1); $('oProx').onclick = () => trocaPista(1); $('oLargar').onclick = () => net.manda({ t: 'largar' });
  $('oSair').onclick = () => { if (net.on) { net.sair(); corrida = null; abrirOnline(); } else menu(); };
  $('oCopiar').onclick = async () => { const i = $('oLink'); let ok = false; try { await navigator.clipboard.writeText(i.value); ok = true; } catch { i.hidden = false; i.focus(); i.select(); try { ok = document.execCommand('copy'); } catch { /* copia à mão */ } } $('oCopiar').textContent = ok ? 'COPIADO!' : 'COPIE O LINK'; setTimeout(() => { $('oCopiar').textContent = 'COPIAR CONVITE'; }, 1800); };
  for (const c of CHARACTERS) { const b = document.createElement('button'), i = new Image(); i.src = `assets/retratos/${c.id}.webp`; i.alt = b.title = c.nome; b.dataset.id = c.id; b.append(i); b.onclick = async () => { await choose(c.id); pintaSala(); if (net.eu && net.eu.rasta !== charId) net.manda({ t: 'perfil', nome: net.eu.nome, rasta: charId }); }; $('oRastas').append(b); }
  const base = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? fetch('/rede').then((r) => r.json()).then((r) => r.base).catch(() => '') : Promise.resolve(''); base.then((b) => { convite = (b || location.origin) + location.pathname; pintaSala(); });
  const c = (qs.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (c) setTimeout(() => { if (state !== 'menu') return; abrirOnline(); $('oCod').value = c; $('oMsg').textContent = `Convite para a sala ${c}: toque em ENTRAR.`; }, 0);
}
function pintaSala() {
  const s = net.sala; $('oEntrada').hidden = !!s; $('oSala').hidden = !s; $('oSair').textContent = s ? 'SAIR DA SALA' : 'VOLTAR'; if (!s) return;
  const livre = s.fase === 'sala', dono = net.dono, n = s.jog.length; $('oCodigo').textContent = s.cod; $('oLink').value = `${convite}?sala=${s.cod}`; $('oUF').textContent = porUF(s.uf)?.nome || s.uf; $('oAnt').hidden = $('oProx').hidden = !dono; $('oAnt').disabled = $('oProx').disabled = !livre;
  $('oLista').replaceChildren(...[0, 1, 2, 3, 4].map((v) => { const j = s.jog.find((x) => x.vaga === v), l = document.createElement('li'), b = document.createElement('b'), t = document.createElement('small'); if (!j) { l.className = 'vazio'; b.textContent = 'vaga livre'; l.append(b); return l; }
    const i = new Image(); i.src = `assets/retratos/${j.rasta}.webp`; i.alt = ''; l.style.setProperty('--cor', CORES[v]); b.textContent = j.nome; t.textContent = [j.id === net.id && 'você', j.id === s.dono && 'líder', s.fase === 'carregando' && (j.pronto ? 'pronto' : 'carregando…'), s.fase === 'corrida' && (j.corre ? 'correndo' : 'espera a próxima')].filter(Boolean).join(' · '); l.append(i, b, t); return l; }));
  for (const b of $('oRastas').children) { b.classList.toggle('on', b.dataset.id === charId); b.disabled = !livre; }
  const L = $('oLargar'); L.hidden = !dono && livre; L.disabled = !livre || n < 2; L.textContent = s.fase === 'carregando' ? 'PREPARANDO…' : s.fase === 'corrida' ? 'CORRIDA EM ANDAMENTO' : 'LARGAR';
  $('oMsg').textContent = !livre ? '' : n < 2 ? 'Mande o convite: a corrida começa com 2 a 5 pessoas.' : dono ? 'Você é líder da sala: escolha a pista e dê a largada.' : 'Esperando a largada de quem lidera a sala.';
}
// placar no fim da corrida: continua mudando enquanto os outros chegam
function placar() {
  if (!corrida) return; const r = corrida.slice().sort((a, b) => (a.tempo || 1e9) - (b.tempo || 1e9)), fim = !net.correndo, i = r.findIndex((j) => j.id === net.id); if (i >= 0) $('eUF').textContent = r[i].tempo ? `${i + 1}º LUGAR` : sim.over && !fim ? 'CHEGOU!' : 'TEMPO ESGOTADO';
  $('eRank').replaceChildren(...r.map((j, k) => { const l = document.createElement('li'), p = document.createElement('i'), b = document.createElement('b'), t = document.createElement('span'); p.textContent = j.tempo ? `${k + 1}º` : '–'; b.textContent = j.nome; t.textContent = j.tempo ? fmt(j.tempo) : fim ? 'não chegou' : 'correndo…'; l.style.setProperty('--cor', CORES[j.vaga]); l.classList.toggle('eu', j.id === net.id); l.append(p, b, t); return l; }));
}
// posição ao vivo, lista e bolinhas na barra de progresso
function posicoes(dt) {
  if (!net.correndo) { if (!net.on) $('hRank').hidden = $('hPos').hidden = $('hPins').hidden = true; return; } tRank -= dt; if (tRank > 0) return; tRank = 0.2; const o = net.ordem(pt.L, ct.L), i = o.findIndex((x) => x.eu); $('hPos').textContent = `${i + 1}º`; $('hPos').dataset.de = `de ${o.length}`;
  $('hRank').replaceChildren(...o.map((x) => { const l = document.createElement('li'); l.textContent = x.j.nome + (x.j.tempo ? ' ✓' : ''); l.style.setProperty('--cor', CORES[x.j.vaga]); l.classList.toggle('eu', x.eu); return l; }));
  $('hPins').replaceChildren(...o.filter((x) => !x.eu).map((x) => { const b = document.createElement('i'); b.style.left = `${x.frac * 100}%`; b.style.background = CORES[x.j.vaga]; return b; }));
}

// ---------- laço ----------
let last = 0, acc = 0, ft = 1 / 60, slowT = 0;
function loop(now) { requestAnimationFrame(loop); if (CEL && now - last < (trava ? 30 : 10)) return; if (viagem) { last = now; return; } const dt = clamp((now - last) / 1000, 0.001, net.correndo ? 0.12 : 0.05); const raw = (now - last) / 1000; last = now; adapt(raw, dt); frame(dt); }
// celular: ajusta a resolução nos dois sentidos; se nem no mínimo chega perto de 45, trava em 30 por segundo, que fica mais liso do que oscilar
// baixar a resolução só ajuda quando o limite é a placa de vídeo: se não ajudou, volta a nitidez e trava
let bomT = 0, espera = 6, prova = null;
function adaptCel(raw, dt) {
  if (raw > 0.2 || trava) return; ft = lerp(ft, Math.min(raw, 0.06), 0.06);
  if (ft > 1 / 46) { bomT = 0; slowT += dt; if (slowT > 1.5) { const inutil = prova && ft > prova.ft * 0.93; if (inutil) { dynScale = prova.escala; prova = null; resize(); } const antes = ft; slowT = 0; ft = 1 / 60; if (inutil) trava = state === 'race'; else if (dynScale > 0.67) { prova = { ft: antes, escala: dynScale }; dynScale = Math.max(0.66, dynScale - 0.12); espera = Math.min(60, espera * 2); resize(); } else if (state === 'race') trava = true; } }
  else { slowT = 0; if (ft < 1 / 56 && dynScale < 1) { bomT += dt; if (bomT > espera) { bomT = 0; prova = null; dynScale = Math.min(1, dynScale + 0.12); resize(); } } else bomT = 0; }
}
function adapt(raw, dt) { if (CEL) return adaptCel(raw, dt); if (raw > 0.2) return; ft = lerp(ft, raw, 0.05); if (ft > 1 / 42) { slowT += dt; if (slowT > 2.5 && dynScale > 0.6) { dynScale = Math.max(0.6, dynScale - 0.12); slowT = 0; resize(); } } else slowT = 0; }
const STEP = 1 / 120;
function frame(dt) {
  const raw = input.poll(sim.air && !sim.crash);
  if (raw.mute) { muted = !muted; applyMute(); } if (raw.pause) pause(); if (raw.cam && state !== 'load') trocaCam();
  if (state === 'menu' && raw.dx) { const i = CHARACTERS.findIndex((c) => c.id === charId); choose(CHARACTERS[mod(i + raw.dx, CHARACTERS.length)].id); }
  if (state === 'menu' && raw.dy) passo(raw.dy);
  if ((state === 'menu' || state === 'end') && raw.ok && !net.on) { start(); raw.jump = false; }
  if (state !== 'pause') {
    T += dt; landK = Math.max(0, landK - dt * 3.4);
    if (state === 'count') { const n = Math.ceil(countT - 0.2); countT -= dt; if (n !== lastN) { lastN = n; if (n > 0) { banner(String(n), `${estado.nome} · ${estado.lema}`); audio.count(n); } else { banner('VAI, RASTA!'); audio.count(0); state = 'race'; } } }
    const auto = demo() || qs.has('auto'); slow = damp(slow, !net.correndo && sim.big && sim.mode === 'planet' && sim.airT < 1.6 ? 0.72 : 1, 6, dt); // o voo da saída é em câmera levemente lenta
    if (state !== 'count') { acc += dt * slow; let first = true; while (acc >= STEP) { acc -= STEP; inp = auto ? sim.auto() : raw; if (!first) inp.jump = inp.jump && auto; sim.step(STEP, inp); first = false; events(); } } else inp = { x: 0 };
    if (state === 'race' && sim.mode === 'planet' && !sim.over) for (const m of planet.marcos) if (!vistos.has(m) && Math.abs(sim.s - m.s) < 1.5) { vistos.add(m); postal(m); }
    if (endT > 0 && state === 'race') { endT -= dt; if (endT <= 0) finish(); }
    if (state === 'end' && sim.over && sim.s > pt.L * 0.3) { const l = sim.lap; sim.over = false; sim.lap = 1; void l; }
    place(dt); drawCoins(); cameraStep(dt); if (net.on) { if (state === 'race' || state === 'count') net.envia(dt, sim, inp.x); net.passo(dt, { pt, ct, modo: sim.mode, cena: cur === 'planet' ? planet.scene : cave.scene, camera, sombra: qual === 2, faisca }); } effects(dt); sceneStep(dt); dustP.update(dt, innerHeight * renderer.getPixelRatio() * 1); dustC.update(dt, innerHeight * renderer.getPixelRatio()); soundStep();
  }
  if (state === 'race' || state === 'count') { if (!CEL || shFrame % 4 === 0) hud(); posicoes(dt); }
  if (++shFrame % QUAL[qual].every === 0) renderer.shadowMap.needsUpdate = true;
  pinta(dt);
}
// ganchos para teste
window.RX = { get sim() { return sim; }, get pt() { return pt; }, get ct() { return ct; }, get estado() { return estado; }, get viagem() { return viagem; }, get renderer() { return renderer; }, escolher: (uf) => escolher(porUF(uf), true), FASES, frame, start, menu, net, get state() { return state; }, get cam() { return camera; }, get rider() { return rider; }, get planet() { return planet; }, get cave() { return cave; }, info: () => ({ ...renderer.info.render, ft, dynScale, trava }), jump(mode, s, o = {}) { Object.assign(sim, { mode, s, l: 0, vl: 0, vh: 0, air: false, crash: 0, vs: 14, ...o }); sim.y = sim.H(sim.s, sim.l); setScene(mode); snap = true; storm = mode === 'planet' ? smooth(pt.L * 0.7, pt.L * 0.88, s) : 1; } };

boot().catch((e) => { console.error(e); $('loadtxt').textContent = 'Não deu para abrir o jogo: ' + (e.message || e); });
