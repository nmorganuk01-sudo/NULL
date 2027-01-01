// Particles, dust in the lamp beam, cobweb/stain dissolve, and the screen effects used outside VR.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/EffectComposer.js';
import { RenderPass } from '../vendor/RenderPass.js';
import { ShaderPass } from '../vendor/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/UnrealBloomPass.js';
import { OutputPass } from '../vendor/OutputPass.js';

function smokeTex() { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.random() ** .7 * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = 10 + Math.random() * 20, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(255,255,255,.13)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, S, S); } return new THREE.CanvasTexture(c); }
class Pool {
  constructor(scene, n, add, map) {
    this.n = n; this.i = 0; this.P = Array.from({ length: n }, () => ({ t: 1, L: 0 })); const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('sz', new THREE.BufferAttribute(this.s, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: map }, h: { value: 600 }, soft: { value: map ? 0 : 1 } }, vertexShader: 'attribute vec4 col; attribute vec2 sz; varying vec4 c; varying float r; uniform float h; void main(){ c=col; r=sz.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(420.,sz.x*h*projectionMatrix[1][1]/max(.15,-p.z)); c.a*=smoothstep(.15,.6,-p.z); }',
      fragmentShader: 'varying vec4 c; varying float r; uniform sampler2D map; uniform float soft; void main(){ vec2 q=gl_PointCoord-.5; float a; if(soft>.5) a=pow(max(0.,1.-length(q)*2.),1.6); else { float k=cos(r),s=sin(r); a=texture2D(map,mat2(k,-s,s,k)*q*.95+.5).a; } gl_FragColor=vec4(c.rgb,c.a*a); }' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = add ? 6 : 5; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, L, s0, s1, r, g, b, a, grav = 0, drag = 0) { const q = this.P[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx, vy, vz, t: 0, L, s0, s1, r, g, b, a, grav, drag, w: Math.random() * 6, wv: (Math.random() - .5) * .9 }); }
  update(dt, h) { this.m.uniforms.h.value = h / 2; for (let i = 0; i < this.n; i++) { const q = this.P[i]; if (q.t >= q.L) { this.c[i * 4 + 3] = 0; this.s[i * 2] = 0; continue; } q.t += dt; const k = Math.min(1, q.t / q.L), d = Math.exp(-q.drag * dt); q.vx *= d; q.vy = q.vy * d - q.grav * dt; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.grav > 0 && q.y < .01) { if (this.land && q.vy < -.6) this.land(q.x, q.y, q.z, q.s0); q.y = .01; q.vx *= .5; q.vz *= .5; q.vy = 0; } this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z; this.c[i * 4] = q.r; this.c[i * 4 + 1] = q.g; this.c[i * 4 + 2] = q.b; this.c[i * 4 + 3] = q.a * Math.min(1, k * 8) * (1 - k) ** 1.2; this.s[i * 2] = q.s0 + (q.s1 - q.s0) * k; this.s[i * 2 + 1] = q.w + q.wv * q.t; } for (const k of ['position', 'col', 'sz']) this.g.attributes[k].needsUpdate = true; }
}
const R = (a = 1) => (Math.random() - .5) * 2 * a;
export class VFX {
  constructor(scene) {
    this.sm = new Pool(scene, 420, false, smokeTex()); this.sp = new Pool(scene, 420, true, null); this.bd = new Pool(scene, 260, false, null);
    const n = 520, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 9; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.mu = { t: { value: 0 }, cam: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, 0, -1) }, h: { value: 600 }, amb: { value: .1 } };
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.mu, vertexShader: 'uniform float t,h,amb; uniform vec3 cam,dir; varying float a; void main(){ vec3 q=position+vec3(sin(t*.13+position.y*3.),t*.03+.3*sin(t*.2+position.x),cos(t*.11+position.z*2.))*.35; q=mod(q-cam+4.5,9.)-4.5; float d=length(q); float l=smoothstep(.84,.95,dot(q/max(d,.01),dir)); a=(l*.5+amb*.5)*smoothstep(4.5,2.,d)*smoothstep(.2,.7,d); vec4 p=modelViewMatrix*vec4(q+cam,1.); gl_Position=projectionMatrix*p; gl_PointSize=max(1.,(.004+.005*fract(position.x*7.))*h*projectionMatrix[1][1]/max(.2,-p.z)); }', fragmentShader: 'varying float a; void main(){ float d=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(vec3(1.,.93,.8)*a*d*.55,1.); }' })); this.motes.frustumCulled = false; scene.add(this.motes);
  }
  dust(p, n = 6, s = .1) { for (let i = 0; i < n; i++) this.sm.add(p.x + R(s), p.y + R(s), p.z + R(s), R(.25), R(.15) + .05, R(.25), .9 + Math.random(), .08, .34, .42, .39, .34, .22, .05, 1.5); for (let i = 0; i < n; i++) this.sm.add(p.x + R(s), p.y + R(s), p.z + R(s), R(.4), R(.3), R(.4), 1 + Math.random(), .018, .01, .62, .6, .55, .7, .7, 1.2); }
  suds(p, n = 5) { for (let i = 0; i < n; i++) this.sp.add(p.x + R(.14), p.y + .03, p.z + R(.14), R(.35), .5 + Math.random() * .6, R(.35), .5 + Math.random() * .4, .025, .015, .35, .45, .5, .6, 4, .5); }
  jet(p, d, n = 3) { for (let i = 0; i < n; i++) this.sp.add(p.x, p.y, p.z, d.x * 5 + R(.35), d.y * 5 + R(.35) + .4, d.z * 5 + R(.35), .32 + Math.random() * .2, .012, .03, .62, .58, .56, .75, 6, .4); }
  shine(p, n = 16, c = [1, .86, .5]) { for (let i = 0; i < n; i++) this.sp.add(p.x + R(.3), p.y + R(.25), p.z + R(.3), R(.35), .25 + Math.random() * .6, R(.35), .7 + Math.random() * .7, .05, .01, ...c, .9, .2, 1); }
  ember(p) { this.sp.add(p.x + R(.04), p.y, p.z + R(.04), R(.1), .35 + Math.random() * .4, R(.1), .8 + Math.random(), .022, .006, 1.6, .55, .12, 1, -.1, .4); }
  flame(p) { this.sp.add(p.x + R(.012), p.y, p.z + R(.012), R(.02), .22, R(.02), .32, .1, .03, 1.4, .6, .16, .55); }
  smoke(p, c = .02, s = .5, a = .5) { this.sm.add(p.x + R(.2), p.y + R(.35), p.z + R(.2), R(.16), .1 + Math.random() * .18, R(.16), 1.5 + Math.random(), s * .6, s * 1.5, c, c, c * 1.15, a, 0, .6); }
  blood(p, n = 6, s = .1, v = 1) { for (let i = 0; i < n; i++) { const k = .5 + Math.random(); this.bd.add(p.x + R(s), p.y + R(s), p.z + R(s), R(.9) * v, (R(.8) + .5) * v, R(.9) * v, .8 + Math.random() * .5, .016 * k + .012, .012, .15 * k, .004, .003, 1, 9.5, .2); } }
  spark(p, n = 14) { for (let i = 0; i < n; i++) this.sp.add(p.x, p.y, p.z, R(1.6), R(1) + .4, R(1.6), .3 + Math.random() * .5, .02, .008, 1.6, 1.2, .6, 1, 6, .3); }
  update(dt, cam, dir, h, amb) { this.sm.update(dt, h); this.sp.update(dt, h); this.bd.update(dt, h); this.mu.t.value += dt; this.mu.cam.value.copy(cam); this.mu.dir.value.copy(dir); this.mu.h.value = h / 2; this.mu.amb.value = amb; }
}
// Erodes a transparent decal or web as it is cleaned. value 0 = whole, 1 = gone.
export function dissolve(m) { const u = m.userData.gone = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.uGone = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGone; float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}').replace('#include <map_fragment>', '#include <map_fragment>\n{ float q=ns(vMapUv*7.)*.6+ns(vMapUv*19.)*.3+.05; diffuseColor.a*=smoothstep(uGone*1.15-.16,uGone*1.15,q+.001); }'); }; m.userData.key = 'ds'; return m; }

export class Post {
  constructor(r, scene, cam) { const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }); this.c = new EffectComposer(r, rt); this.c.addPass(new RenderPass(scene, cam)); this.b = new UnrealBloomPass(new THREE.Vector2(8, 8), .26, .55, 1); this.c.addPass(this.b); this.c.addPass(new OutputPass());
    this.f = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fear: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; uniform float t,fear; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} void main(){ vec2 q=u-.5; float d=dot(q,q); q*=1.+d*(.045+fear*.05); vec2 o=q*d*(.006+fear*.03); vec2 k=q+.5; vec3 c=vec3(texture2D(tDiffuse,k+o).r,texture2D(tDiffuse,k).g,texture2D(tDiffuse,k-o).b); float l=dot(c,vec3(.33)); c+=(h(floor(u*vec2(960.,540.))+fract(t)*91.)-.5)*(.05-.03*l); c*=1.-d*(.75+fear*.6); c=mix(c,c*vec3(1.1,.8,.75),fear*.5); gl_FragColor=vec4(c,1.);}' }); this.c.addPass(this.f); }
  size(w, h, pr) { this.c.setPixelRatio(pr); this.c.setSize(w, h); } render(dt, fear) { this.f.uniforms.t.value = (this.f.uniforms.t.value + dt) % 10; this.f.uniforms.fear.value = fear; this.c.render(dt); }
}
