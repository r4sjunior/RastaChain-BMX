// Teclado, controle (PS/Xbox) e toque → um estado só para a física.
const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
export class Input {
  constructor() {
    this.k = new Set(); this.edge = new Set(); this.touch = { x: 0, jump: false, jumpE: false, turbo: false, flip: false }; this.isTouch = matchMedia('(pointer: coarse)').matches; this.prev = []; this.frontOk = false;
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (!this.k.has(e.code)) this.edge.add(e.code); this.k.add(e.code); });
    addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => this.k.clear());
    if (this.isTouch) document.body.classList.add('touch');
    const T = this.touch, stick = document.getElementById('stick'), knob = document.getElementById('knob'); let id = null;
    const mv = (t) => { const r = stick.getBoundingClientRect(), R = r.width * 0.4, d = Math.max(-R, Math.min(R, t.clientX - r.left - r.width / 2)); T.x = d / R; knob.style.transform = `translateX(${d}px)`; };
    stick.addEventListener('touchstart', (e) => { id = e.changedTouches[0].identifier; mv(e.changedTouches[0]); e.preventDefault(); }, { passive: false });
    addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === id) mv(t); }, { passive: true });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; T.x = 0; knob.style.transform = ''; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
    for (const n of ['jump', 'turbo', 'flip']) { const b = document.getElementById('t-' + n); b.addEventListener('touchstart', (e) => { T[n] = true; if (n === 'jump') T.jumpE = true; e.preventDefault(); }, { passive: false }); for (const ev of ['touchend', 'touchcancel']) b.addEventListener(ev, () => { T[n] = false; }); }
  }
  poll(air) {
    const k = this.k, E = this.edge, any = (...c) => c.some((x) => k.has(x)), hit = (...c) => c.some((x) => E.has(x)), T = this.touch;
    const o = { x: 0, gas: 0, brake: false, jump: hit('Space'), turbo: any('ShiftLeft', 'ShiftRight'), flip: 0, spin: 0, pause: hit('Escape', 'KeyP'), cam: hit('KeyC'), mute: hit('KeyM'), ok: hit('Enter', 'Space'), dx: (hit('ArrowRight', 'KeyD') ? 1 : 0) - (hit('ArrowLeft', 'KeyA') ? 1 : 0), dy: (hit('ArrowDown', 'KeyS') ? 1 : 0) - (hit('ArrowUp', 'KeyW') ? 1 : 0) };
    o.x = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0); const up = any('KeyW', 'ArrowUp'), dn = any('KeyS', 'ArrowDown'); o.gas = up ? 1 : 0; o.brake = dn && !air;
    // no ar: S/↓ = backflip; W/↑ só vira frontflip se for apertado de novo (quem já vinha pedalando não gira sem querer)
    if (!air) this.frontOk = false; else if (hit('KeyW', 'ArrowUp')) this.frontOk = true; if (!up) this.frontOk = false;
    if (air) { o.flip = dn ? 1 : this.frontOk ? -1 : 0; o.spin = (any('KeyE') ? 1 : 0) - (any('KeyQ') ? 1 : 0); }
    if (this.isTouch) { if (T.x) o.x = T.x; o.gas = 1; o.jump ||= T.jumpE; o.turbo ||= T.turbo; if (air && T.flip) o.flip = 1; }
    for (const p of navigator.getGamepads?.() || []) {
      if (!p) continue; const b = (i) => !!p.buttons[i]?.pressed, q = this.prev[p.index] || [], e = (i) => b(i) && !q[i], ax = dz(p.axes[0] || 0), ay = dz(p.axes[1] || 0);
      if (ax) o.x = ax; if (b(7) || b(0) || ay < -0.4) o.gas = 1; if (b(6) && !air) { o.brake = true; } o.jump ||= e(0); o.turbo ||= b(5) || b(1); if (air) { if (ay > 0.5) o.flip = 1; if (b(2)) o.spin = -1; if (b(3)) o.spin = 1; if (b(4)) o.flip = -1; }
      o.pause ||= e(9); o.cam ||= e(8); o.ok ||= e(0); if (e(14)) o.dx = -1; if (e(15)) o.dx = 1; if (e(12)) o.dy = -1; if (e(13)) o.dy = 1; this.prev[p.index] = p.buttons.map((x) => x.pressed);
    }
    E.clear(); T.jumpE = false; return o;
  }
}
