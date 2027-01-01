// Everything a janitor does: cobwebs, spills, grime, litter and toppled chairs.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import * as WD from './world.js';
import { dyn, mesh } from './actors.js';
import { dissolve } from './vfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FW = V(0, 0, -1);
const t0 = V();
export const KIND = { web: ['cobweb', 'cobwebs'], stain: ['spill', 'spills'], grime: ['dirty wall', 'dirty walls'], trash: ['piece of litter', 'pieces of litter'], chair: ['fallen chair', 'fallen chairs'] };
const TIME = { web: .95, stain: 1.6, grime: 1.3, chair: .8 };

export class Cleaning {
  constructor(scene, G, fx) { this.scene = scene; this.G = G; this.fx = fx; this.list = []; this.cols = []; this.held = [null, null]; this.tools = [-1, 1].map(() => this.kit()); this.bins = WD.ROOMS.map(R => { const o = this.glb('metal_trash_can', 'metal_trash_can'), [x, z] = WD.at(R, 5.75, .6); o.scale.setScalar(.6); o.position.set(x, 0, z); WD.groups[R.i].add(o); WD.addCol(x - .2, 0, z - .2, x + .2, .5, z + .2, true); WD.probe(o.position, o.userData.m[0].userData.amb.value); return o; }); this.nextSpark = 0; }
  glb(name, part) { const g = new THREE.Group(), ms = []; this.G.mod[name].traverse(c => { if (!c.isMesh || (part && c.name !== part)) return; const m = WD.lit(WD.fromGlb(c.material), true), o = new THREE.Mesh(c.geometry, m); c.updateWorldMatrix(true, false); if (!part) o.applyMatrix4(c.matrixWorld); o.castShadow = true; ms.push(m); g.add(o); }); g.userData.m = ms; return g; }
  kit() {                                                      // pole with feather duster or mop head, and a cloth
    const g = new THREE.Group(), pole = mesh(new THREE.CylinderGeometry(.0125, .0125, 1, 12).rotateX(Math.PI / 2).translate(0, 0, -.5), dyn(0x9aa0a2, { metalness: .8, roughness: .3 })), L = []; const col = [[.05, .28, .62], [.08, .4, .75], [.62, .1, .3], [.72, .5, .06]];
    for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.28, z = Math.random() * .3, r = .055 + .05 * Math.sin(z / .3 * 3.1) + Math.random() * .022, t = V(Math.cos(a), Math.sin(a), (Math.random() - .6) * .9).normalize(), s = V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(.0035), b = V(0, 0, z), e = b.clone().addScaledVector(t, r), m = b.clone().addScaledVector(t, r * .6).addScaledVector(s, 2.2), q = new THREE.BufferGeometry(), c = col[(i * 7) % 4], k = .55 + Math.random() * .6; q.setAttribute('position', new THREE.Float32BufferAttribute([...b.clone().add(s), ...b.clone().sub(s), ...m, ...m, ...b.clone().sub(s), ...e], 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([.25, .25, .25, .25, .25, .25, 1, 1, 1, 1, 1, 1, .25, .25, .25, 1.2, 1.2, 1.2].map((v, j) => v * c[j % 3] * k), 3)); const n = []; for (let j = 0; j < 6; j++) n.push(t.x, t.y, t.z); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); L.push(q); }
    const dust = mesh(mergeGeometries(L), dyn(0xffffff, { vertexColors: true, side: 2, roughness: .9 })), mop = this.glb('tools', 'mop'), cloth = this.glb('tools', 'cloth'); mop.rotation.x = Math.PI / 2; mop.scale.setScalar(1.05); cloth.scale.setScalar(1.7); cloth.position.set(0, -.02, -.05); const d = new THREE.Group(); d.add(dust); dust.position.z = -.15; g.add(pole, d, mop, cloth); g.visible = false; this.scene.add(g);
    return { g, pole, d, mop, cloth, mats: [pole.material, dust.material, ...mop.userData.m, ...cloth.userData.m], len: 1.1, kind: null };
  }
  clear() { for (const m of this.list) { m.o.removeFromParent(); m.o.traverse(c => { if (c.isMesh && m.own) { c.geometry.dispose(); } if (c.isMesh) c.material.dispose(); }); } this.list = []; this.held = [null, null]; }
  build(lvl, anoms) {
    this.clear(); const G = this.G, rnd = (a, b) => a + Math.random() * (b - a), ex = Math.min(3, lvl - 1);
    for (const R of WD.ROOMS) {
      const A = anoms[R.i], webs = A.id === 'weaver' ? 6 : 2 + (ex > 1 ? 1 : 0), used = (A.keep?.() || []).map(q => [...q]), add = m => { m.R = R; m.done = 0; m.r ??= .5; WD.groups[R.i].add(m.o); this.list.push(m); if (!m.mats) { m.mats = []; m.o.traverse(c => c.isMesh && m.mats.push(c.material)); } const c = WD.probe(m.pos.clone().setY(1), new THREE.Color()); for (const q of m.mats) q.userData.amb && q.userData.amb.value.copy(c); };
      const spot = (d, u0 = 2.5, u1 = 5.5, v0 = 1.1, v1 = 7) => { let best = null, bs = -1; for (let i = 0; i < 90; i++) { const u = rnd(u0, u1), v = rnd(v0, v1), [x, z] = WD.at(R, u, v); if (!WD.isNav(x, z)) continue; const s = Math.min(9, ...used.map(q => Math.hypot(q[0] - x, q[1] - z) - (q[2] || 0))); if (s > d) { bs = s; best = [x, z]; break; } if (s > bs) { bs = s; best = [x, z]; } } used.push(best); return best; };
      const corner = [[0, 0, 1, 1], [8, 0, -1, 1], [0, 8, 1, -1], [8, 8, -1, -1]].sort(() => Math.random() - .5);
      for (let i = 0; i < webs; i++) { const c = corner[i % 4], low = i > 3, L = rnd(1.15, 1.5), y0 = low ? 2.35 : WD.HH - .03, g = new THREE.PlaneGeometry(1, 1, 10, 10), P = g.attributes.position, T = g.attributes.uv, f = (s, t) => { const [x, z] = WD.at(R, c[0] + c[2] * (.02 + s * L), c[1] + c[3] * (.02 + t * L)); return [x, y0 - (s * .45 + t * .5) * L * .75 - Math.sin(Math.min(1, s) * 3.14) * Math.sin(Math.min(1, t) * 3.14) * .16, z]; };
        for (let k = 0; k < P.count; k++) { const s = T.getX(k), t = 1 - T.getY(k); P.setXYZ(k, ...f(s, t)); } g.computeVertexNormals(); const m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.web[i % 3], transparent: true, side: 2, depthWrite: false, roughness: .55, color: 0xe8e6df })), true), q = f(.3, .3); add({ k: 'web', own: true, o: new THREE.Mesh(g, m), m, pos: V(...q), r: .62 }); }
      const ns = 2 + (ex > 0 ? 1 : 0); for (let i = 0; i < ns; i++) { const [x, z] = spot(1.35), s = rnd(1.1, 1.5), t = (R.i + i) % 3, m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.stain[t], transparent: true, depthWrite: false, roughness: [.16, .6, .2][t], polygonOffset: true, polygonOffsetFactor: -2 - i })), true), o = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).rotateY(rnd(0, 6)), m); o.position.set(x, .006 + i * .001, z); o.receiveShadow = true; add({ k: 'stain', own: true, o, m, pos: o.position, r: .55 }); }
      const walls = [[1.55, .012, 1], [6.9, .012, 1], [1.9, 7.985, -1], [6.1, 7.985, -1]].sort(() => Math.random() - .5); for (let i = 0; i < 1 + (ex > 1 ? 1 : 0); i++) { const [u, v, n] = walls[i], [x, z, a] = WD.at(R, u, v), t = (R.i + i + lvl) % 2, m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.grime[t], transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })), true), o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), m); o.position.set(x, 1.4, z); o.rotation.y = a + (n > 0 ? Math.PI : 0); add({ k: 'grime', own: true, o, m, pos: o.position, r: .5 }); }
      for (let i = 0; i < 3; i++) { const [x, z] = spot(.7, 2.3, 5.7, 1, 7), t = (R.i + i) % 3, o = t === 0 ? this.glb('can_rusted') : t === 1 ? this.glb('tools', 'paper') : this.glb('bleach_bottle'); if (t !== 1) { o.children.forEach(c => { c.rotation.x = Math.PI / 2; c.position.y = .05; c.position.z = -.08; }); } else { o.children[0].position.y = .06; o.scale.setScalar(1.15); } o.position.set(x, 0, z); o.rotation.y = rnd(0, 6); add({ k: 'trash', o, pos: o.position, r: .24, vel: V(), rest: true }); }
      { const [x, z] = spot(1.1, 2.6, 5.4, 1.4, 6.6), o = new THREE.Group(), c = this.glb('painted_wooden_chair_01'); o.add(c); o.position.set(x, 0, z); o.rotation.y = rnd(0, 6); const m = { k: 'chair', o, c, pos: V(x, .3, z), r: .5, mats: c.userData.m }; this.tilt(m, 0); add(m); }
    }
    this.count();
  }
  tilt(m, k) { const a = (1 - k * k * (3 - 2 * k)) * Math.PI / 2; m.c.rotation.z = a; m.c.position.set(0, Math.sin(a) * .215, 0); }
  count() { this.left = Array.from({ length: 11 }, () => ({ n: 0 })); this.tot ??= []; for (const m of this.list) { const L = this.left[m.R.i]; if (m.done < 1) { L.n++; L[m.k] = (L[m.k] || 0) + 1; } } }
  here(R) { return this.list.filter(m => m.R === R && m.done < 1); }
  finish(m) {
    m.done = 1; const G = this.G; if (m.k === 'web') { m.o.visible = false; this.fx.dust(m.pos, 14, .3); } else if (m.k !== 'chair') m.o.visible = false; if (m.k === 'stain') this.fx.suds(m.pos, 14); if (m.k === 'chair') { this.tilt(m, 1); G.snd.clunk(m.pos); G.noiseAt(.35); }
    this.fx.shine(m.pos, 14); G.snd.sparkle(m.pos); this.count(); G.cleaned(m.R, this.left[m.R.i].n);
  }
  work(m, amt, tip) {                                        // scrub a mess; amt is seconds of steady work
    const G = this.G; m.done += amt / TIME[m.k]; m.sn = (m.sn || 0) - amt; if (m.m) m.m.userData.gone.value = Math.min(1, m.done); if (m.k === 'chair') this.tilt(m, Math.min(1, m.done));
    if (m.sn < 0) { m.sn = .17; if (m.k === 'web') { G.snd.sweep(tip); this.fx.dust(tip, 3, .15); } if (m.k === 'stain') { G.snd.mop(tip); this.fx.suds(tip, 4); } if (m.k === 'grime') { G.snd.scrub(tip); this.fx.suds(tip, 3); } G.noiseAt(.18); } if (m.done >= 1) this.finish(m);
  }
  toolFor(k) { return k === 'web' ? 'd' : k === 'stain' ? 'mop' : k === 'grime' ? 'cloth' : null; }
  showTool(i, kind, from, quat, len) { const T = this.tools[i]; T.g.visible = !!kind; if (!kind) return; T.kind = kind; for (const k of ['d', 'mop', 'cloth']) T[k].visible = k === kind; T.pole.visible = kind !== 'cloth'; T.g.position.copy(from); T.g.quaternion.copy(quat); T.pole.position.z = .18; T.pole.scale.z = len + .18; T.d.position.z = -len; T.mop.position.z = -len + .02; for (const m of T.mats) m.userData.amb.value.copy(this.G.player.amb); }
  // trash: pick up, throw, drop in the bin
  grab(i, m) { this.held[i] = m; m.rest = false; m.fly = false; this.G.snd[m.o.children[0].geometry === this.paper ? 'paper' : 'can'](m.pos); }
  toss(i, vel) { const m = this.held[i]; if (!m) return; this.held[i] = null; m.fly = true; m.vel.copy(vel); const b = this.bins[m.R.i - 1].position, h = Math.max(0, m.pos.y - .5), vy = vel.y, T = (vy + Math.sqrt(Math.max(0, vy * vy + 19.6 * h))) / 9.8 + .05, lx = m.pos.x + vel.x * T - b.x, lz = m.pos.z + vel.z * T - b.z, near = Math.hypot(m.pos.x - b.x, m.pos.z - b.z); m.assist = Math.hypot(lx, lz) < .75 || near < .6; if (m.assist) this.lob(m, b); }
  lob(m, b) { const d = Math.hypot(b.x - m.pos.x, b.z - m.pos.z), T = .34 + d * .11; m.vel.set((b.x - m.pos.x) / T, (.48 - m.pos.y + 4.9 * T * T) / T, (b.z - m.pos.z) / T); m.T = T; m.assist = true; m.fly = true; }
  physics(dt) {
    for (const m of this.list) { if (m.k !== 'trash' || !m.fly || m.done >= 1) continue; m.vel.y -= 9.8 * dt; const d = m.vel.clone().multiplyScalar(dt); m.o.rotation.x += dt * 7; m.o.rotation.z += dt * 4;
      if (m.assist) { m.pos.add(d); if ((m.T -= dt) <= 0) { this.G.snd.can(m.pos); this.G.noiseAt(.5); this.finish(m); } continue; }
      const c = m.pos.clone(); c.y += .055; WD.resolve(c, .05); const h = WD.cast(c, d, .05); if (h) { c.addScaledVector(d, Math.max(0, h.t - .01)); const k = m.vel.dot(h.n); m.vel.addScaledVector(h.n, -1.35 * k).multiplyScalar(.62); if (Math.abs(k) > 1) { this.G.snd.can(m.pos); this.G.noiseAt(.35); } if (h.n.y > .7 && m.vel.length() < .5) { m.fly = false; m.rest = true; m.o.rotation.x = m.o.rotation.z = 0; } } else c.add(d); m.pos.copy(c); m.pos.y -= .055; if (m.pos.y < -1 || WD.roomAt(m.pos) !== m.R) { const [x, z] = WD.at(m.R, 4, 2); m.pos.set(x, .2, z); m.vel.set(0, 0, 0); }
    }
  }
  // ---- screen play: aim with the view, hold to clean ----
  flat(dt, R, ray, down, press) {
    const G = this.G, pl = G.player, o = ray.origin, dir = ray.direction; let best = null, bs = 1; const H = this.held[1]; pl.reach = null; pl.toolOn = false; pl.handQ = null; this.showTool(0, null);
    if (H) { const t = V(.2, -.2, -.5).applyQuaternion(pl.cam.quaternion).add(pl.head); pl.reach = t; H.pos.copy(pl.hands[1].pos); H.pos.y -= .03; this.showTool(1, null); const b = this.bins[H.R.i - 1].position, v = V(b.x, .5, b.z).sub(o), d = v.length(), aim = v.dot(dir) / d > .93 && d < 10; if (press) { this.held[1] = null; if (aim) this.lob(H, b); else { H.fly = true; H.assist = false; H.vel.copy(dir).multiplyScalar(4).add(V(0, 1.5, 0)); } } return { hint: aim ? 'Throw it in the bin' : 'Find the bin by the door', on: aim }; }
    if (R) for (const m of this.here(R)) { if (m.fly) continue; const v = m.pos.clone().sub(o), t = v.dot(dir), mx = m.k === 'web' ? 4.2 : m.k === 'trash' ? 2.7 : 3; if (t < .1 || t > mx) continue; const d = v.addScaledVector(dir, -t).length(), s = d / (m.r + .06); if (s < bs) { bs = s; best = m; } }
    if (!best) { this.showTool(1, null); return null; }
    const hint = { web: 'Dust', stain: 'Mop', grime: 'Scrub', trash: 'Pick up', chair: 'Stand it up' }[best.k];
    if (best.k === 'trash') { this.showTool(1, null); if (press) this.grab(1, best); return { hint, on: true }; }
    const k = this.toolFor(best.k), t = performance.now() / 1000 * 9, w = down ? 1 : 0, q = pl.cam.quaternion, tip = best.pos.clone().add(V(Math.sin(t) * .24 * w, best.k === 'grime' ? Math.cos(t * .7) * .2 * w : 0, Math.sin(t) * .1 * w)); if (k && k !== 'cloth') tip.y += k === 'mop' ? .1 : -.06;
    if (k === 'cloth') { if (best.k === 'grime') { const n = FW.clone().applyQuaternion(best.o.quaternion); tip.addScaledVector(n, -.07); } const far = tip.distanceTo(pl.head); if (far < 1.9) pl.reach = tip; this.showTool(1, far < 1.9 ? 'cloth' : null, pl.hands[1].pos, pl.hands[1].q, .1); if (far >= 1.9) return { hint: 'Get closer', on: false }; }
    else if (k) { const h = V(.24, -.26, -.38).applyQuaternion(q).add(pl.head), d = tip.clone().sub(h), L = d.length(); pl.reach = h; const hq = new THREE.Quaternion().setFromUnitVectors(FW, d.normalize()); pl.handQ = hq; this.showTool(1, k, pl.hands[1].pos, hq, Math.max(.35, Math.min(3.2, L))); } else this.showTool(1, null);
    if (down) this.work(best, dt, tip); return { hint, on: true };
  }
  // ---- VR: trigger brings the tool out, real strokes clean; grip grabs litter ----
  vr(dt, R) {
    const pl = this.G.player, L = R ? this.here(R) : [], tip = V(), p = V(); pl.hands.forEach((h, i) => {
      h.pv ??= h.pos.clone(); h.vel ??= V(); h.vel.lerp(p.subVectors(h.pos, h.pv).divideScalar(Math.max(dt, .004)), .5); h.pv.copy(h.pos); const H = this.held[i];
      if (H) { H.pos.copy(h.pos).add(V(0, -.05, -.05).applyQuaternion(h.q)); this.showTool(i, null); if (!h.hold) this.toss(i, h.vel); return; }
      const press = h.hold && !h.wh; h.wh = h.hold; if (press) { const t = L.filter(m => m.k === 'trash' && !this.held.includes(m) && m.pos.distanceTo(h.pos) < .3).sort((a, b) => a.pos.distanceTo(h.pos) - b.pos.distanceTo(h.pos))[0]; if (t) { this.grab(i, t); h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.4, 30); return; } }
      if (h.hold || h.trig) { const c = L.find(m => m.k === 'chair' && m.pos.distanceTo(h.pos) < .65); if (c) { this.work(c, dt, c.pos); this.showTool(i, null); return; } }
      if (!h.trig || !R) { this.showTool(i, null); h.tk = null; return; }
      const q = h.aim, dir = FW.clone().applyQuaternion(q); let m = null, bs = 1e9, at = 0; for (const k of L) { if (k.k === 'trash' || k.k === 'chair') continue; p.subVectors(k.pos, h.pos); const a = Math.max(0, p.dot(dir)), d = p.clone().addScaledVector(dir, -a).length() + Math.max(0, a - 1.9) * .6; if (d < bs) { bs = d; m = k; at = a; } }
      if (!h.tk || (m && bs < .8)) h.tk = m ? this.toolFor(m.k) : h.tk || 'd'; const len = h.tk === 'cloth' ? .1 : h.tk === 'd' ? 1.75 : 1.15; this.showTool(i, h.tk, h.pos, q, len); tip.copy(h.pos).addScaledVector(dir, len); h.tp ??= tip.clone(); const sp = Math.min(3, tip.distanceTo(h.tp) / Math.max(dt, .004)); h.tp.copy(tip);
      for (const k of L) { if (this.toolFor(k.k) !== h.tk || k.done >= 1) continue; p.subVectors(k.pos, h.pos); const a = Math.max(0, Math.min(len + .1, p.dot(dir))); if (p.addScaledVector(dir, -a).length() < k.r && sp > .15) { this.work(k, dt * Math.min(1.6, .5 + sp), tip); if (Math.random() < .3) h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(Math.min(.5, sp * .2), 20); break; } }
    });
  }
  update(dt, R) { this.physics(dt); if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = .15; const c = new THREE.Color(); for (const m of this.list) if (m.done < 1 || m.k === 'chair') if (WD.groups[m.R.i].visible) { c.copy(WD.probe(t0.copy(m.pos).setY(1), c)).multiplyScalar(m.k === 'chair' ? .6 : 1); for (const q of m.mats) q.userData.amb && q.userData.amb.value.copy(c); } for (const b of this.bins) WD.probe(t0.copy(b.position).setY(1), b.userData.m[0].userData.amb.value); } if ((this.nextSpark -= dt) < 0 && R) { this.nextSpark = .5; const L = this.here(R); if (L.length) { const m = L[Math.random() * L.length | 0]; this.fx.shine(m.pos, 1, [.9, .85, .6]); } } }
}
