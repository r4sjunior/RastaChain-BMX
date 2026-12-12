// Partículas macias (poeira, fumaça, faíscas) e passada final de imagem (borrão de velocidade, vinheta, cor).
import * as THREE from 'three';
import { CEL } from './util.js';

export class Dust {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), size: 0, grow: 0, a: 0 }));
    const g = (this.g = new THREE.BufferGeometry()); const A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.pos = A('position', 3); this.col = A('color', 3); this.dat = A('dat', 3); // tamanho, alfa, semente
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { h: { value: 900 } },
      vertexShader: `attribute vec3 dat; attribute vec3 color; varying vec3 c; varying vec2 d; uniform float h; void main(){ c=color; d=dat.yz; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(${CEL ? '200.' : '420.'}, dat.x*h*projectionMatrix[1][1]*.5/max(.1,-p.z)); if(dat.y<=0.001) gl_Position=vec4(2.,2.,2.,1.); d.x*=smoothstep(.4,2.2,-p.z); }`,
      fragmentShader: `varying vec3 c; varying vec2 d; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);} float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; float a=smoothstep(1.,.1,r); a*=.35+.9*n(gl_PointCoord*4.+d.y*40.)${CEL ? '*.9' : '*(.6+.6*n(gl_PointCoord*9.+d.y*13.))'}; gl_FragColor=vec4(c,a*d.x); if(gl_FragColor.a<.004) discard; }`,
    })); this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m);
  }
  add(pos, vel, { life = 0.8, size = 0.4, grow = 1.5, a = 0.5, color = 0xd9a06a, drag = 1.5 } = {}) {
    const i = this.i = (this.i + 1) % this.n, p = this.p[i]; p.life = p.max = life; p.v.copy(vel); p.size = size; p.grow = grow; p.a = a; p.drag = drag;
    this.pos.setXYZ(i, pos.x, pos.y, pos.z); _c.set(color); this.col.setXYZ(i, _c.r, _c.g, _c.b); this.dat.setZ(i, Math.random());
  }
  update(dt, h) {
    this.m.material.uniforms.h.value = h;
    this.p.forEach((p, i) => {
      if (p.life <= 0) { this.dat.setY(i, 0); return; } p.life -= dt; const k = Math.max(0, p.life / p.max); p.v.multiplyScalar(Math.exp(-p.drag * dt)); p.size += p.grow * dt;
      this.pos.setXYZ(i, this.pos.getX(i) + p.v.x * dt, this.pos.getY(i) + p.v.y * dt, this.pos.getZ(i) + p.v.z * dt); this.dat.setX(i, p.size); this.dat.setY(i, p.a * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 8));
    });
    this.pos.needsUpdate = this.col.needsUpdate = this.dat.needsUpdate = true;
  }
}
const _c = new THREE.Color();

export const FinalShader = {
  uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, dark: { value: 0 }, warm: { value: 0 }, t: { value: 0 }, fxaa: { value: 0 }, px: { value: new THREE.Vector2(0.001, 0.001) } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float blur,dark,warm,t,fxaa; uniform vec2 px; float lu(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
    void main(){ vec2 d=u-vec2(.5,.46); float r=length(d); vec3 c=texture2D(tDiffuse,u).rgb;
      if(fxaa>.5){ float a=lu(texture2D(tDiffuse,u+vec2(-1.,-1.)*px).rgb),b=lu(texture2D(tDiffuse,u+vec2(1.,-1.)*px).rgb),e=lu(texture2D(tDiffuse,u+vec2(-1.,1.)*px).rgb),f=lu(texture2D(tDiffuse,u+px).rgb),m=lu(c);
        float lo=min(m,min(min(a,b),min(e,f))),hi=max(m,max(max(a,b),max(e,f)));
        if(hi-lo>max(.03,hi*.1)){ vec2 g=vec2(-((a+b)-(e+f)),(a+e)-(b+f)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+e+f)*.03,.008)),-8.,8.)*px;
          vec3 A=.5*(texture2D(tDiffuse,u-g/6.).rgb+texture2D(tDiffuse,u+g/6.).rgb),B=A*.5+.25*(texture2D(tDiffuse,u-g*.5).rgb+texture2D(tDiffuse,u+g*.5).rgb); float l=lu(B); c=(l<lo||l>hi)?A:B; } }
      if(blur>.002){ float k=blur*smoothstep(.16,.75,r); for(int i=1;i<8;i++) c+=texture2D(tDiffuse,u-d*k*float(i)/8.).rgb; c/=8.; }
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.97); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3(1.),vec3(1.05,1.,.93),warm);
      c*=1.-smoothstep(.45,1.05,r)*.38; c+= (fract(sin(dot(u*991.+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.018; gl_FragColor=vec4(c*(1.-dark),1.); }`,
};
