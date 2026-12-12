// Céu fixo na tela (o planeta gira, o céu não — como no vídeo): degradê, nuvens e tempestade num shader só.
import * as THREE from 'three';

// hora do dia de cada volta
export const DAYS = [
  { nome: 'DIA', top: 0x3f68b4, mid: 0x9db9dc, low: 0xd3d7d3, cloud: 0xffffff, shade: 0x8d9cbb, sun: 0xfff0d8, sunI: 3.3, amb: 0xbdd0ee, gnd: 0x8a5a40, ambI: 1.15, stars: 0 },
  { nome: 'PÔR DO SOL', top: 0x4a3a78, mid: 0xe98a55, low: 0xf6c58a, cloud: 0xffd0a0, shade: 0x8a4f6c, sun: 0xffb066, sunI: 3.5, amb: 0xd8a0a8, gnd: 0x7a4436, ambI: 1.05, stars: 0.1 },
  { nome: 'NOITE', top: 0x070d26, mid: 0x1d2f5c, low: 0x31406a, cloud: 0x53669c, shade: 0x141d3c, sun: 0xa9c4ff, sunI: 3.1, amb: 0x7088c8, gnd: 0x3a3046, ambI: 1.5, stars: 1 },
];

export class Sky {
  constructor(scene) {
    const c = () => ({ value: new THREE.Color() });
    this.u = { uT: { value: 0 }, uA: { value: 1 }, top: c(), mid: c(), low: c(), cloud: c(), shade: c(), storm: { value: 0 }, stars: { value: 0 }, flash: { value: 0 }, pan: { value: new THREE.Vector2() } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: this.u, toneMapped: false,
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA,storm,stars,flash; uniform vec3 top,mid,low,cloud,shade; uniform vec2 pan;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
      void main(){
        vec2 p = vec2(v.x*uA, v.y); float y = v.y*.5+.5;
        vec3 c = mix(low, mid, smoothstep(.1,.62,y)); c = mix(c, top, smoothstep(.5,1.05,y));
        vec2 q = p*1.15 + pan + vec2(uT*.006, 0.);
        if (stars > .02) { vec2 g = p*38.; vec2 id = floor(g); float r = h(id); vec2 o = fract(g)-.5; c += stars * step(.93,r) * smoothstep(.16,.0,length(o+(vec2(h(id+3.),h(id+7.))-.5)*.6)) * (.5+.5*sin(uT*2.+r*90.)) * smoothstep(.25,.7,y); }
        // cúmulos
        vec2 w = q*vec2(1.,1.55); float d = fb(w*1.5 + 1.3*fb(w*.8)); float cov = smoothstep(.2,.75,y)*.16;
        float m = smoothstep(.69-cov, .8-cov, d + .1*n(w*9.)*.6);
        float lit = clamp((d - fb((w+vec2(-.07,.13))*1.5 + 1.3*fb((w+vec2(-.07,.13))*.8)))*5.+.62, 0., 1.);
        c = mix(c, mix(shade, cloud, lit), m*.93*(1.-storm));
        // tempestade
        float s1 = fb(q*vec2(1.1,2.)+vec2(uT*.03,0.)+fb(q*1.7)*1.4);
        vec3 sc = mix(vec3(.085,.1,.13), vec3(.36,.4,.45), smoothstep(.25,.75,s1)); sc = mix(sc*1.35, sc*.8, y);
        c = mix(c, sc*(.45+.55*clamp(dot(mid,vec3(1.1)),0.,1.)), storm*.96);
        c += flash*vec3(.6,.7,.95)*(.4+s1);
        gl_FragColor = vec4(c, 1.); }`,
    }));
    m.frustumCulled = false; m.renderOrder = -1000; scene.add(m); this.mesh = m;
    this.cur = null;
  }
  // mistura suave até a hora do dia alvo
  set(day, k = 1) {
    const tmp = new THREE.Color();
    for (const n of ['top', 'mid', 'low', 'cloud', 'shade']) this.u[n].value.lerp(tmp.set(day[n]), k);
    this.u.stars.value += (day.stars - this.u.stars.value) * k;
  }
}
