// Materiais: terra/rocha com textura projetada nos 3 eixos (sem UV), folhagem que balança e água.
import * as THREE from 'three';
import { noise3, rng, CEL } from './util.js';

export const U = { time: { value: 0 } };

// textura de detalhe repetível: R = grão, G = fissuras, B = manchas
function detailTexture(n = 256) {
  const per = (x, y, f, z) => { // ruído periódico: anda num toro
    const a = (x / n) * Math.PI * 2, b = (y / n) * Math.PI * 2, r = f / (Math.PI * 2);
    return noise3(Math.cos(a) * r + 31 + z, Math.sin(a) * r + Math.cos(b) * r * 1.3 + 17, Math.sin(b) * r * 1.3 + 9 - z);
  };
  const d = new Uint8Array(n * n * 4), rnd = rng(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const g = per(x, y, 14, 0) * 0.35 + per(x, y, 34, 5) * 0.32 + per(x, y, 70, 9) * 0.25 + (rnd() - 0.5) * 0.35;
    let c = 0, a = 0.6; for (const f of [5, 11, 24]) { c += a * (1 - Math.abs(per(x, y, f, f))); a *= 0.5; }
    const b = per(x, y, 4, 3) * 0.6 + per(x, y, 9, 8) * 0.4;
    const i = (y * n + x) * 4;
    d[i] = 128 + g * 120; d[i + 1] = Math.min(255, Math.pow(Math.min(1, c), 2.2) * 255); d[i + 2] = 128 + b * 127; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
let _detail; export const detail = () => (_detail ??= detailTexture());

// terreno: cor por vértice × detalhe; aRock (0–1) troca grão de terra por fissuras de rocha
// desenhos da pista: q = (metros ao longo, metros de lado); devolvem cor e relevo
const PISOS = {
  asfalto: `cor = vec3(.115,.118,.125); float e = abs(q.y); cor = mix(cor, vec3(.95,.62,.05), step(e,.09)*step(fract(q.x*.25),.55)); cor = mix(cor, vec3(.8), step(abs(e-2.2),.07)); rel = 0.;`,
  calcadao: `float o = q.y + .62*sin(q.x*.9); float f = abs(fract(o*.42)-.5); cor = mix(vec3(.05,.05,.055), vec3(.74,.71,.64), smoothstep(.235,.265,f)); vec2 c = abs(fract(q*5.)-.5); rel = smoothstep(.5,.38,max(c.x,c.y))*.03; cor *= .72+rel*9.;`,
  calcada: `float o = q.y*.9 + .3*sin(q.x*1.6); float f = abs(fract(o*.4+.25)-.5); cor = mix(vec3(.42,.16,.1), vec3(.72,.66,.54), smoothstep(.1,.13,f)); vec2 c = abs(fract(q*4.)-.5); rel = smoothstep(.5,.38,max(c.x,c.y))*.03; cor *= .74+rel*9.;`,
  pedra: `vec2 g = q*vec2(2.1,3.); g.y += .5*floor(mod(g.x,2.)); vec2 i = floor(g), c = abs(fract(g)-.5); float h = fract(sin(dot(i,vec2(12.98,78.2)))*437.5); rel = smoothstep(.5,.34,max(c.x,c.y))*.07; cor = mix(vec3(.2,.165,.13), mix(vec3(.4,.36,.32), vec3(.56,.48,.4), h), smoothstep(.0,.05,rel));`,
  madeira: `float i = floor(q.x*2.6), c = abs(fract(q.x*2.6)-.5), h = fract(sin(i*12.98)*437.5); rel = smoothstep(.5,.42,c)*.06; cor = mix(vec3(.08,.045,.025), mix(vec3(.36,.21,.11), vec3(.5,.32,.18), h), smoothstep(.0,.04,rel)); cor = mix(cor, vec3(.3,.31,.33), step(abs(abs(q.y)-1.15),.07));`,
  areia: `rel = .035*sin(q.x*5.+2.*sin(q.y*1.3+q.x*.4)); cor = diffuseColor.rgb*(1.+rel*2.2);`,
};
export function groundMaterial({ rock = null, bump = 1, scale = 1, side = THREE.FrontSide, piso = '' } = {}) {
  const PX = PISOS[piso];
  const m = CEL ? new THREE.MeshLambertMaterial({ vertexColors: true, side }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side });
  m.envMapIntensity = 0.55;
  m.onBeforeCompile = (s) => {
    s.uniforms.tD = { value: detail() };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${rock === null ? 'attribute float aRock;' : ''} varying float vRock; varying vec3 vOP; varying vec3 vON; ${PX ? 'attribute vec2 aP; varying vec2 vP;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vRock = ${rock === null ? 'aRock' : rock.toFixed(2)}; vOP = position; vON = normal; ${PX ? 'vP = aP;' : ''}
      #ifdef USE_INSTANCING
        vOP = (instanceMatrix * vec4(position, 1.)).xyz; vON = mat3(instanceMatrix) * normal;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tD; varying float vRock; varying vec3 vOP; varying vec3 vON; ${PX ? 'varying vec2 vP;' : ''}
      vec3 tri(vec3 p, vec3 w){ return texture2D(tD,p.yz).rgb*w.x + texture2D(tD,p.zx).rgb*w.y + texture2D(tD,p.xy).rgb*w.z; }
      float gH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = pow(abs(normalize(vON)), vec3(4.)); w /= w.x+w.y+w.z;
        ${CEL ? `vec3 a = tri(vOP*${(0.42 * scale).toFixed(3)}, w), b = texture2D(tD, (vOP.xy + vOP.z*vec2(.7,-.5))*${(0.11 * scale).toFixed(3)}+.37).rgb, c = a;` // celular: 4 leituras em vez de 9
          : `vec3 a = tri(vOP*${(0.42 * scale).toFixed(3)}, w), b = tri(vOP*${(0.11 * scale).toFixed(3)}+.37, w), c = tri(vOP*${(1.3 * scale).toFixed(3)}+.7, w);`}
        ${PX ? `float rel = 0., pm = smoothstep(2.62,2.5,abs(vP.y) + (a.r-.5)*.25); { vec3 cor = vec3(0.); vec2 q = vP; ${PX} diffuseColor.rgb = mix(diffuseColor.rgb, cor*1.35, pm*(.82+.18*b.b)); }` : ''}
        float soil = .62 + .36*a.r + .3*c.r + .3*(b.b-.5);
        float rk = .4 + .5*b.g + .42*a.g + .25*c.r;
        diffuseColor.rgb *= mix(soil, rk, vRock);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.1,1.02,.9), (b.b-.4)*vRock);
        gH = mix(a.r*.05 + c.r*.03, b.g*.35 + a.g*.12 + c.r*.02, vRock) * ${(CEL ? bump * 0.7 : bump).toFixed(2)}; ${PX ? 'gH = mix(gH, gH*.35 + rel, pm);' : ''} }`)
      .replace('#include <normal_fragment_maps>', `
      { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(gH), hy = dFdy(gH);
        vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
        vec3 g = sign(det)*(hx*r1 + hy*r2); vec3 nn = abs(det)*normal - g;
        if (dot(nn,nn) > 1e-14) normal = normalize(mix(normal, normalize(nn), .85)); }`);
  };
  m.customProgramCacheKey = () => `ground${rock}${bump}${scale}${piso}`;
  return m;
}

// folhagem: recorte por alfa, normal não vira no verso e balança com o vento
export function foliageMaterial(map, { sway = 0.05, color = 0xffffff, test = 0.38 } = {}) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: test, side: THREE.DoubleSide, vertexColors: true, color });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = position.x*1.7 + position.z*1.3;
        #ifdef USE_INSTANCING
          ph += instanceMatrix[3].x*1.1 + instanceMatrix[3].y*.9;
        #endif
        float k = ${sway.toFixed(3)} * max(0., position.y);
        transformed.x += sin(uT*1.7 + ph)*k; transformed.z += cos(uT*1.3 + ph*1.2)*k*.7; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => `leaf${sway}`;
  return m;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const leaf = (g, x, y, len, wid, ang, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.35, 0, len); g.quadraticCurveTo(-wid, len * 0.35, 0, 0); g.fill(); g.restore(); };

// tufo de eucalipto: folhas finas e pendentes
export const leafTexture = () => canvasTex(256, 256, (g) => {
  const r = rng(3);
  for (let i = 0; i < 190; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 96, t = i / 190, l = 20 + t * 34 + r() * 12;
    leaf(g, 128 + Math.cos(a) * d, 108 + Math.sin(a) * d * 0.85, 30 + r() * 34, 4 + r() * 3.5, (r() - 0.5) * 1.9, `hsl(${84 + r() * 46},${15 + r() * 15}%,${l * 0.85}%)`);
  }
});
export const grassTexture = () => canvasTex(256, 256, (g) => {
  const r = rng(5);
  for (let i = 0; i < 110; i++) { const x = 128 + (r() - 0.5) * 130, l = 90 + r() * 150; leaf(g, x, 256, l, 5 + r() * 4, Math.PI + (r() - 0.5) * 1.1, `hsl(${66 + r() * 30},${34 + r() * 18}%,${20 + (i / 110) * 24 + r() * 8}%)`); }
});
export const frondTexture = () => canvasTex(128, 512, (g) => {
  const r = rng(9); g.strokeStyle = '#4c6b2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 14); g.stroke();
  for (let y = 10; y < 490; y += 9) { const l = 22 + 42 * Math.sin(Math.min(1, (y + 30) / 400) * 2.6); for (const s of [-1, 1]) leaf(g, 64, y + 18, l, 5, s * (1.15 + r() * 0.15) + Math.PI, `hsl(${84 + r() * 22},${32 + r() * 14}%,${21 + r() * 16}%)`); }
});

// flor/folha quase branca: a cor vem do vértice (ipês, café, hortênsia…)
export const petalTexture = () => canvasTex(256, 256, (g) => {
  const r = rng(13);
  for (let i = 0; i < 230; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 100, l = 62 + (i / 230) * 32 + r() * 6; leaf(g, 128 + Math.cos(a) * d, 122 + Math.sin(a) * d, 18 + r() * 16, 6 + r() * 5, r() * 6.28, `hsl(50,12%,${l}%)`); }
});

export function waterMaterial(color = 0x2c6468) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86 });
  m.envMapIntensity = 1.4;
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time; s.uniforms.tD = { value: detail() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float uT; uniform sampler2D tD;')
      .replace('#include <normal_fragment_maps>', `{ vec2 q = vW*.16; float a = texture2D(tD,q+uT*.013).b + texture2D(tD,q*1.7-uT*.017).b;
        normal = normalize(normal + vec3(dFdx(a), dFdy(a), 0.)*6.); diffuseColor.rgb *= .8 + .35*a*.5; }`);
  };
  return m;
}
