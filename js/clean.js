// Everything a janitor does: cobwebs, spills, grime, litter and toppled chairs.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import * as WD from './world.js';
import { dyn, mesh } from './actors.js';
import { dissolve } from './vfx.js';
import { Gear, WHERE, NAME } from './gear.js';
import { unseeded } from './net.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FW = V(0, 0, -1);
const t0 = V();
export const KIND = { web: ['cobweb', 'cobwebs'], stain: ['spill', 'spills'], grime: ['dirty wall', 'dirty walls'], trash: ['piece of litter', 'pieces of litter'], chair: ['fallen chair', 'fallen chairs'] };
const TIME = { web: .95, stain: 1.6, grime: 1.3, chair: .8 };

export class Cleaning {
  constructor(scene, G, fx) { this.scene = scene; this.G = G; this.fx = fx; this.list = []; this.cols = []; this.held = [null, null]; this.dyes = []; this.tools = [-1, 1].map(() => this.kit()); this.bins = WD.ROOMS.map(R => { const o = this.glb('metal_trash_can', 'metal_trash_can'), [x, z] = WD.at(R, 6.35, .6); o.scale.setScalar(.6); o.position.set(x, 0, z); WD.groups[R.i].add(o); WD.addCol(x - .2, 0, z - .2, x + .2, .5, z + .2, true); WD.probe(o.position, o.userData.m[0].userData.amb.value); return o; }); this.nextSpark = 0; this.gear = new Gear(scene, this, G); }
  glb(name, part) { const g = new THREE.Group(), ms = []; this.G.mod[name].traverse(c => { if (!c.isMesh || (part && c.name !== part)) return; const m = WD.lit(WD.fromGlb(c.material), true), o = new THREE.Mesh(c.geometry, m); c.updateWorldMatrix(true, false); if (!part) o.applyMatrix4(c.matrixWorld); o.castShadow = true; ms.push(m); g.add(o); }); g.userData.m = ms; return g; }
  feathers() {                                                 // feather duster head, shared by every copy
    if (this.fg) return this.fg; const L = []; const col = [[.05, .28, .62], [.08, .4, .75], [.62, .1, .3], [.72, .5, .06]];
    for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.28, z = Math.random() * .3, r = .055 + .05 * Math.sin(z / .3 * 3.1) + Math.random() * .022, t = V(Math.cos(a), Math.sin(a), (Math.random() - .6) * .9).normalize(), s = V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(.0035), b = V(0, 0, z), e = b.clone().addScaledVector(t, r), m = b.clone().addScaledVector(t, r * .6).addScaledVector(s, 2.2), q = new THREE.BufferGeometry(), c = col[(i * 7) % 4], k = .3 + Math.random() * .4; q.setAttribute('position', new THREE.Float32BufferAttribute([...b.clone().add(s), ...b.clone().sub(s), ...m, ...m, ...b.clone().sub(s), ...e], 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([.25, .25, .25, .25, .25, .25, 1, 1, 1, 1, 1, 1, .25, .25, .25, 1.2, 1.2, 1.2].map((v, j) => v * c[j % 3] * k), 3)); const n = []; for (let j = 0; j < 6; j++) n.push(t.x, t.y, t.z); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); L.push(q); }
    return this.fg = mergeGeometries(L);
  }
  brush() {                                                    // wooden scrubbing brush, bristles towards the wall
    if (this.bg) return this.bg; const s = new THREE.Shape(), w = .088, h = .036, r = .03; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, 0); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, 0); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const body = new THREE.ExtrudeGeometry(s, { depth: .014, bevelSize: .005, bevelThickness: .006, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -.012), B = []; for (let i = -9; i <= 9; i++) for (let j = -3; j <= 3; j++) { const x = i * .0086, y = j * .0092; if (Math.hypot(Math.max(0, Math.abs(x) - .055) / .03, y / .034) > 1) continue; for (let k = 0; k < 4; k++) { const a = Math.random() * 6.28, l = .03 + Math.random() * .006, g = new THREE.CylinderGeometry(.0009, .0016, l, 4, 1).rotateX(-Math.PI / 2).translate(0, 0, -l / 2); g.rotateX(Math.sin(a) * .16 + y * 3).rotateY(Math.cos(a) * .16 - x * 1.6); g.translate(x + Math.cos(a) * .002, y + Math.sin(a) * .002, -.016); B.push(g); } } return this.bg = [body, mergeGeometries(B)];
  }
  bubbles() {                                                  // a patch of foam, radius 1
    if (this.sg) return this.sg; const L = []; for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (.72 + .28 * Math.sin(a * 3 + 1)), r = (.024 + Math.random() ** 3 * .05) * (1.2 - d * .5); L.push(new THREE.SphereGeometry(r, 7, 5).translate(Math.cos(a) * d, r * .3 + (1 - d) * Math.random() * .09, Math.sin(a) * d)); } return this.sg = mergeGeometries(L);
  }
  reach() { return 1 + .15 * this.G.shift.lv('reach'); }
  dye(c) { for (const m of this.dyes) m.color.setRGB(...c); this.foamC = c; }
  kit() {                                                      // pole with feather duster or mop head, a scrubbing brush and a soap bottle
    const g = new THREE.Group(), pole = mesh(new THREE.CylinderGeometry(.0125, .0125, 1, 12).rotateX(Math.PI / 2).translate(0, 0, -.5), dyn(0x9aa0a2, { metalness: .8, roughness: .3 }));
    const dust = mesh(this.feathers(), dyn(0xffffff, { vertexColors: true, side: 2, roughness: .9 })), mop = this.glb('tools', 'mop'), d = new THREE.Group(), cloth = new THREE.Group(), soap = new THREE.Group(), [bb, br] = this.brush(), bot = this.glb('all_purpose_cleaner'); mop.rotation.x = Math.PI / 2; d.add(dust); dust.position.z = -.15;
    cloth.add(mesh(bb, dyn(0x6e3f1c, { roughness: .55 })), mesh(br, dyn(0xcdbb8c, { roughness: .8 }))); bot.position.y = -.17; const bo = new THREE.Group(); bo.add(bot); bo.rotation.x = -Math.PI / 2; soap.add(bo); soap.scale.setScalar(.66); soap.userData.bo = bo; g.add(pole, d, mop, cloth, soap); g.visible = false; this.scene.add(g); this.dyes.push(dust.material, ...bot.userData.m);
    return { g, pole, d, mop, cloth, soap, mats: [pole.material, dust.material, ...mop.userData.m, ...cloth.children.map(c => c.material), ...bot.userData.m], len: 1.1, kind: null };
  }
  clear() { for (const m of this.list) { m.o.removeFromParent(); m.o.traverse(c => { if (c.isMesh && m.own) { c.geometry.dispose(); } if (c.isMesh) c.material.dispose(); }); } this.list = []; this.held = [null, null]; }
  build(lvl, anoms) {
    this.clear(); const G = this.G, rnd = (a, b) => a + Math.random() * (b - a), ex = Math.min(3, lvl - 1);
    for (const R of WD.ROOMS) {
      const A = anoms[R.i], webs = A.id === 'weaver' ? 6 : 2 + (ex > 1 ? 1 : 0), used = (A.keep?.() || []).map(q => [...q]), add = m => { m.R = R; m.done = 0; m.r ??= .5; WD.groups[R.i].add(m.o); this.list.push(m); if (!m.mats) { m.mats = []; m.o.traverse(c => c.isMesh && m.mats.push(c.material)); } const c = WD.probe(m.pos.clone().setY(1), new THREE.Color()); for (const q of m.mats) q.userData.amb && q.userData.amb.value.copy(c); };
      const spot = (d, u0 = 2.5, u1 = 5.5, v0 = 1.1, v1 = 7) => { let best = null, bs = -1; for (let i = 0; i < 90; i++) { const u = rnd(u0, u1), v = rnd(v0, v1), [x, z] = WD.at(R, u, v); if (!WD.isNav(x, z)) continue; const s = Math.min(9, ...used.map(q => Math.hypot(q[0] - x, q[1] - z) - (q[2] || 0))); if (s > d) { bs = s; best = [x, z]; break; } if (s > bs) { bs = s; best = [x, z]; } } used.push(best); return best; };
      const corner = WD.mix([[0, 0, 1, 1], [8, 0, -1, 1], [0, 8, 1, -1], [8, 8, -1, -1]]);
      for (let i = 0; i < webs; i++) { const c = corner[i % 4], low = i > 3, L = rnd(1.15, 1.5), y0 = low ? 2.35 : WD.HH - .03, g = new THREE.PlaneGeometry(1, 1, 10, 10), P = g.attributes.position, T = g.attributes.uv, f = (s, t) => { const [x, z] = WD.at(R, c[0] + c[2] * (.02 + s * L), c[1] + c[3] * (.02 + t * L)); return [x, y0 - (s * .45 + t * .5) * L * .75 - Math.sin(Math.min(1, s) * 3.14) * Math.sin(Math.min(1, t) * 3.14) * .16, z]; };
        for (let k = 0; k < P.count; k++) { const s = T.getX(k), t = 1 - T.getY(k); P.setXYZ(k, ...f(s, t)); } g.computeVertexNormals(); const m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.web[i % 3], transparent: true, side: 2, depthWrite: false, roughness: .55, color: 0xe8e6df })), true), q = f(.3, .3); add({ k: 'web', own: true, o: new THREE.Mesh(g, m), m, pos: V(...q), r: .62 }); }
      const ns = 2 + (ex > 0 || R.w * R.d > 90 ? 1 : 0); for (let i = 0; i < ns; i++) { const [x, z] = spot(1.35), s = rnd(1.1, 1.5), t = i === 0 || Math.random() < .5 ? 0 : 1 + (R.i + i) % 2, m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.stain[t], transparent: true, depthWrite: false, roughness: [.16, .6, .2][t], polygonOffset: true, polygonOffsetFactor: -2 - i })), true), o = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).rotateY(rnd(0, 6)), m); o.position.set(x, .006 + i * .001, z); o.receiveShadow = true; let top = null; if (t === 0 && Math.random() < .6) { top = this.glb('gore', 'guts'); top.rotation.y = rnd(0, 6); top.scale.setScalar(rnd(.8, 1.05)); top.userData.s = top.scale.x; o.add(top); } add({ k: 'stain', own: true, o, m, top, pos: o.position, r: .55, clear: t !== 0, hint: top ? 'Mop up the remains' : t ? 'Mop' : 'Mop up the blood' }); }
      const walls = WD.mix((R.w < 7 ? [[1.25, .012, 1], [1.5, 7.985, -1], [6.5, 7.985, -1]] : [[1.55, .012, 1], [6.9, .012, 1], [1.9, 7.985, -1], [6.1, 7.985, -1]])); for (let i = 0; i < 1 + (ex > 1 ? 1 : 0); i++) { const [u, v, n] = walls[i], [x, z, a] = WD.at(R, u, v), t = Math.random() < .45 ? 2 : Math.random() < .7 ? 1 : 0, m = WD.lit(dissolve(new THREE.MeshStandardMaterial({ map: this.tex.grime[t], transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })), true), o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), m); o.position.set(x, 1.4, z); o.rotation.y = a + (n > 0 ? Math.PI : 0); add({ k: 'grime', own: true, o, m, pos: o.position, r: .5 }); }
      const LIT = WD.mix([['can_rusted', null, 'can'], ['tools', 'paper', 'paper'], ['bleach_bottle', null, 'bottle'], ['limbs', 'ghand', 'severed hand'], ['limbs', 'gfoot', 'severed foot'], ['gore', 'meat', 'flesh'], ['limbs', 'ghead', 'severed head'], ['gore', 'ribs', 'rib cage']]);
      for (let i = 0; i < (R.w * R.d > 90 ? 4 : 3); i++) { const [x, z] = spot(.7, 2.3, 5.7, 1, 7), [f, q, nm] = LIT[i], o = this.glb(f, q), c = o.children; if (!q) c.forEach(e => { e.rotation.x = Math.PI / 2; e.position.y = .05; e.position.z = -.08; }); else if (q === 'paper') { c[0].position.y = .06; o.scale.setScalar(1.15); } else if (q === 'ghand') { c[0].rotation.x = Math.PI / 2; c[0].position.y = .035; o.scale.setScalar(1.1); } else if (q === 'gfoot' && Math.random() < .6) { c[0].rotation.z = Math.PI / 2; c[0].position.y = .05; } else if (q === 'ghead') { c[0].position.y = .1; c[0].rotation.z = rnd(-.5, .5); } else if (q === 'ribs') o.scale.setScalar(.72); o.position.set(x, 0, z); o.rotation.y = rnd(0, 6); add({ k: 'trash', o, pos: o.position, r: .24, vel: V(), rest: true, nm, soft: !!q, hint: 'Pick up the ' + nm }); }
      { const [x, z] = spot(1.1, 2.6, 5.4, 1.4, 6.6), o = new THREE.Group(), c = this.glb('painted_wooden_chair_01'); o.add(c); o.position.set(x, 0, z); o.rotation.y = rnd(0, 6); const m = { k: 'chair', o, c, pos: V(x, .3, z), r: .5, mats: c.userData.m }; this.tilt(m, 0); add(m); }
    }
    this.count(); this.n0 = this.left.map(l => l.n); unseeded(() => this.G.shift.hide()); this.G.shift.dye();
  }
  tilt(m, k) { const a = (1 - k * k * (3 - 2 * k)) * Math.PI / 2; m.c.rotation.z = a; m.c.position.set(0, Math.sin(a) * .215, 0); }
  count() { this.was ??= []; this.left = Array.from({ length: 11 }, () => ({ n: 0 })); this.tot ??= []; for (const m of this.list) { const L = this.left[m.R.i]; if (m.done < 1) { L.n++; L[m.k] = (L[m.k] || 0) + 1; } } if (this.list.length && this.G.horror) for (let i = 1; i < 11; i++) if (!this.left[i].n) this.G.horror.tidy(i); }
  here(R) { const t = performance.now(); return this.list.filter(m => m.R === R && m.done < 1 && !(m.far > t)); }
  show(m, d, soap) {                                           // how clean a teammate has got it
    if (soap > (m.soap || 0)) { m.soap ??= 0; this.soap(m, soap - m.soap, true); } if (d <= m.done) return; m.done = d; this.look(m); const t = performance.now(); if (t > (m.fxt || 0)) { m.fxt = t + 260; if (m.k === 'web') { this.G.snd.sweep(m.pos); this.fx.dust(m.pos, 3, .3); } else if (m.k === 'stain') { this.G.snd.mop(m.pos); this.fx.suds(m.pos, 4); } else if (m.k === 'grime') { this.G.snd.scrub(m.pos); this.fx.suds(m.pos, 3); } }
  }
  look(m) { if (m.foam) this.foam(m); if (m.m) m.m.userData.gone.value = Math.min(1, m.done); if (m.top) { const k = Math.max(.02, 1 - m.done); m.top.scale.set(m.top.userData.s * (.5 + k / 2), m.top.userData.s * k, m.top.userData.s * (.5 + k / 2)); } if (m.k === 'chair') this.tilt(m, Math.min(1, m.done)); }
  finish(m, mate, quiet) {
    if (m.fin) return; m.fin = true; m.done = 1; if (quiet) { if (m.k === 'chair') this.tilt(m, 1); else m.o.visible = false; return; } const G = this.G; if (!mate) G.net.done(m); if (m.k === 'web') { m.o.visible = false; this.fx.dust(m.pos, 14, .3); } else if (m.k !== 'chair') m.o.visible = false; if (m.k === 'stain') this.fx.suds(m.pos, 14); if (m.k === 'chair') { this.tilt(m, 1); G.snd.clunk(m.pos); G.noiseAt(.35); }
    this.fx.shine(m.pos, 14); if (mate) G.shift.mate(m); else G.shift.cleaned(m); this.count(); G.cleaned(m.R, this.left[m.R.i].n);
  }
  work(m, amt, tip) {                                        // scrub a mess; amt is seconds of steady work
    const G = this.G; m.done += amt / TIME[m.k] * (1 + .2 * G.shift.lv('elbow')) * (m.soap >= 1 ? 2.2 + .5 * G.shift.lv('foam') : 1); this.look(m); G.net.touch(m); m.sn = (m.sn || 0) - amt;
    if (m.sn < 0) { m.sn = .17; if (m.k === 'web') { G.snd.sweep(tip); this.fx.dust(tip, 3, .15); } if (m.k === 'stain') { G.snd.mop(tip); this.fx.suds(tip, 4); if (m.top) { G.snd.squelch(tip); this.fx.blood(tip, 4, .14); } if (!m.clear) G.gore?.stain(.006); } if (m.k === 'grime') { G.snd.scrub(tip); this.fx.suds(tip, 3); } G.noiseAt(.18); } if (m.done >= 1) this.finish(m);
  }
  toolFor(k) { return k === 'web' ? 'd' : k === 'stain' ? 'mop' : k === 'grime' ? 'cloth' : null; }
  showTool(i, kind, from, quat, len) { const T = this.tools[i]; T.g.visible = !!kind; if (kind) this.pose(T, kind, from, quat, len, 0); }
  pose(T, kind, from, quat, len, small) {                      // small: sized for the VR body, which stands about a metre tall
    if (T.kind !== kind) { T.kind = kind; for (const k of ['d', 'mop', 'cloth', 'soap']) T[k].visible = k === kind; T.pole.visible = kind === 'd' || kind === 'mop'; const s = small ? .58 : .85; T.d.scale.setScalar(s); T.mop.scale.setScalar(small ? .72 : 1.05); T.cloth.scale.setScalar(small ? .9 : 1.15); T.pole.scale.x = T.pole.scale.y = small ? .8 : 1; }
    const e = small ? .1 : .18; T.g.position.copy(from); T.g.quaternion.copy(quat); T.pole.position.z = e; T.pole.scale.z = len + e; T.d.position.z = -len; T.mop.position.z = -len + .02; for (const m of T.mats) m.userData.amb.value.copy(this.G.player.amb);
  }
  // soap: three squirts cover a stain or a dirty wall, and then it comes off far quicker
  soap(m, v, mate) { if (!mate) this.G.net.touch(m);
    if (!m.foam) { const f = m.foam = mesh(this.bubbles(), dyn(0xf2efe6, { roughness: .22 })); f.raycast = () => { }; if (m.k === 'grime') f.rotation.x = Math.PI / 2; m.o.add(f); m.mats.push(f.material); WD.probe(t0.copy(m.pos).setY(1), f.material.userData.amb.value); m.soap = 0; } const was = m.soap; m.soap = Math.min(1, m.soap + v); this.foam(m); if (was < 1 && m.soap === 1) { this.G.snd.bubble(m.pos); this.fx.suds(m.pos, 16); return true; }
  }
  foam(m) { const f = m.foam, s = m.r * (.5 + .85 * m.soap), k = Math.max(.02, 1 - m.done), c = this.foamC || [1, 1, 1], b = m.k === 'stain' && !m.clear ? Math.min(1, m.done * 1.5) : m.done * .6, L = Math.max(...c); f.scale.set(s * (.6 + .4 * k), s * k, s * (.6 + .4 * k)); f.material.color.setRGB(.56 - .2 * b, (.34 + .19 * c[1] / L) * (1 - .84 * b), (.33 + .19 * c[2] / L) * (1 - .86 * b)); }
  squirt(dt, from, dir, m) {                                   // returns true when a mess has just been covered
    const G = this.G; this.fx.jet(from, dir, 3); if ((this.sq = (this.sq || 0) - dt) < 0) { this.sq = .2; G.snd.squirt(from); G.noiseAt(.14); } return m ? this.soap(m, dt * 1.9) : false;
  }
  soapable(R, o, dir, far, slack) { let best = null, bs = 1; if (R) for (const m of this.here(R)) { if ((m.k !== 'stain' && m.k !== 'grime') || m.soap >= 1) continue; const v = m.pos.clone().sub(o), t = v.dot(dir); if (t < 0 || t > far) continue; const s = v.addScaledVector(dir, -t).length() / (m.r + slack); if (s < bs) { bs = s; best = m; } } return best; }
  // trash: pick up, throw, drop in the bin
  grab(i, m) { this.held[i] = m; m.rest = false; m.fly = false; if (m.soft && m.nm !== 'paper') { this.G.gore?.stain(.05); this.fx.blood(m.pos, 7, .06, .5); } this.G.snd[m.nm === 'paper' ? 'paper' : m.soft ? 'squelch' : 'can'](m.pos); }
  toss(i, vel) { const m = this.held[i]; if (!m) return; this.held[i] = null; m.fly = true; m.vel.copy(vel); const b = this.bins[m.R.i - 1].position, h = Math.max(0, m.pos.y - .5), vy = vel.y, T = (vy + Math.sqrt(Math.max(0, vy * vy + 19.6 * h))) / 9.8 + .05, lx = m.pos.x + vel.x * T - b.x, lz = m.pos.z + vel.z * T - b.z, near = Math.hypot(m.pos.x - b.x, m.pos.z - b.z); m.assist = Math.hypot(lx, lz) < .75 || near < .95; if (m.assist) this.lob(m, b); }
  lob(m, b) { const d = Math.hypot(b.x - m.pos.x, b.z - m.pos.z), T = .34 + d * .11; m.vel.set((b.x - m.pos.x) / T, (.48 - m.pos.y + 4.9 * T * T) / T, (b.z - m.pos.z) / T); m.T = T; m.assist = true; m.fly = true; }
  physics(dt) {
    for (const m of this.list) { if (m.k !== 'trash' || !m.fly || m.done >= 1) continue; m.vel.y -= 9.8 * dt; const d = m.vel.clone().multiplyScalar(dt); m.o.rotation.x += dt * 7; m.o.rotation.z += dt * 4;
      if (m.assist) { m.pos.add(d); if ((m.T -= dt) <= 0) { this.G.snd.can(m.pos); this.G.noiseAt(.5); this.finish(m); } continue; }
      const c = m.pos.clone(); c.y += .055; WD.resolve(c, .05); const h = WD.cast(c, d, .05); if (h) { c.addScaledVector(d, Math.max(0, h.t - .01)); const k = m.vel.dot(h.n); m.vel.addScaledVector(h.n, -1.35 * k).multiplyScalar(.62); if (Math.abs(k) > 1) { this.G.snd[m.soft ? 'squelch' : 'can'](m.pos); this.G.noiseAt(m.soft ? .2 : .35); } if (h.n.y > .7 && m.vel.length() < .5) { m.fly = false; m.rest = true; m.o.rotation.x = m.o.rotation.z = 0; } } else c.add(d); m.pos.copy(c); m.pos.y -= .055; if (m.pos.y < -1 || WD.roomAt(m.pos) !== m.R) { const [x, z] = WD.at(m.R, 4, 2); m.pos.set(x, .2, z); m.vel.set(0, 0, 0); }
    }
  }
  // ---- screen play: aim with the view, hold to clean ----
  flat(dt, R, ray, down, press, soap) {
    const G = this.G, pl = G.player, o = ray.origin, dir = ray.direction; let best = null, bs = 1; const H = this.held[1]; pl.reach = null; pl.toolOn = false; pl.handQ = null; this.showTool(0, null);
    if (H) { const t = V(.2, -.2, -.5).applyQuaternion(pl.cam.quaternion).add(pl.head); pl.reach = t; H.pos.copy(pl.hands[1].pos); H.pos.y -= .03; this.showTool(1, null); const b = this.bins[H.R.i - 1].position, v = V(b.x, .5, b.z).sub(o), d = v.length(), aim = v.dot(dir) / d > .93 && d < 10; if (press) { this.held[1] = null; if (aim) this.lob(H, b); else { H.fly = true; H.assist = false; H.vel.copy(dir).multiplyScalar(4).add(V(0, 1.5, 0)); } } return { hint: aim ? 'Throw it in the bin' : 'Find the bin by the door', on: aim }; }
    if (soap) { const m = this.soapable(R, o, dir, 3.4, G.touch ? .9 : .12), h = V(.2, -.2, -.42).applyQuaternion(pl.cam.quaternion).add(pl.head), to = m ? m.pos.clone() : o.clone().addScaledVector(dir, 2), d = to.sub(h).normalize(), hq = new THREE.Quaternion().setFromUnitVectors(FW, d); pl.reach = h; pl.handQ = hq; this.showTool(1, 'soap', pl.hands[1].pos, hq, .1); this.tools[1].soap.userData.bo.scale.set(.9 + .1 * Math.sin(G.t * 30), 1, 1); this.squirt(dt, pl.hands[1].pos.clone().addScaledVector(d, .14), d, m); return { hint: m ? 'Soaping' : 'Aim the soap at a spill or a dirty wall', on: !!m }; }
    const note = G.shift.note; if (R) for (const m of note && note.R === R ? [note, ...this.here(R)] : this.here(R)) { if (m.fly) continue; const v = m.pos.clone().sub(o), t = v.dot(dir), mx = (m.k === 'web' ? 4.2 : m.k === 'trash' || m.k === 'note' ? 2.7 : 3) * this.reach(); if (t < .1 || t > mx) continue; const d = v.addScaledVector(dir, -t).length(), s = d / (m.r + .06); if (s < bs) { bs = s; best = m; } }
    if (!best) { this.showTool(1, null); return null; }
    if (best.k === 'note') { this.showTool(1, null); if (press) G.shift.read(); return { hint: 'Read the note', on: true }; }
    const wet = (best.k === 'stain' || best.k === 'grime') && !(best.soap >= 1) && !down && !G.touch ? ', or F to soap it first' : '', hint = best.hint || { web: 'Dust', grime: 'Scrub', chair: 'Stand it up' }[best.k];
    if (best.k === 'trash') { this.showTool(1, null); if (press) this.grab(1, best); return { hint, on: true }; }
    const k = this.toolFor(best.k), t = performance.now() / 1000 * 9, w = down ? 1 : 0, q = pl.cam.quaternion, tip = best.pos.clone().add(V(Math.sin(t) * .24 * w, best.k === 'grime' ? Math.cos(t * .7) * .2 * w : 0, Math.sin(t) * .1 * w)); if (k && k !== 'cloth') tip.y += k === 'mop' ? .1 : -.06;
    if (k === 'cloth') { if (best.k === 'grime') { const n = FW.clone().applyQuaternion(best.o.quaternion); tip.addScaledVector(n, -.07); } const far = tip.distanceTo(pl.head); if (far < 1.9) pl.reach = tip; this.showTool(1, far < 1.9 ? 'cloth' : null, pl.hands[1].pos, pl.hands[1].q, .1); if (far >= 1.9) return { hint: 'Get closer', on: false }; }
    else if (k) { const h = V(.24, -.26, -.38).applyQuaternion(q).add(pl.head), d = tip.clone().sub(h), L = d.length(); pl.reach = h; const hq = new THREE.Quaternion().setFromUnitVectors(FW, d.normalize()); pl.handQ = hq; this.showTool(1, k, pl.hands[1].pos, hq, Math.max(.35, Math.min(3.2, L))); } else this.showTool(1, null);
    if (down) this.work(best, dt, tip); return { hint: hint + wet, on: true };
  }
  // ---- VR: squeeze the grip at your back or waist to take a tool, let go and it clips back on ----
  vr(dt, R) {
    const pl = this.G.player, G = this.G, W = this.gear, L = R ? this.here(R) : [], tip = V(), p = V(); pl.hands.forEach((h, i) => {
      if (!h.ok) return; h.pv ??= h.pos.clone(); h.vel ??= V(); h.vel.lerp(p.subVectors(h.pos, h.pv).divideScalar(Math.max(dt, .004)), .5); h.pv.copy(h.pos); const H = this.held[i];
      if (H) { H.pos.copy(h.pos).add(V(0, -.05, -.05).applyQuaternion(h.q)); if (!h.hold) this.toss(i, h.vel); return; }
      const press = h.hold && !h.wh; h.wh = h.hold;
      if (!h.tool) {
        const n = W.near(i); if (n && n.t.by < 0 && !h.hold) { n.t.hot = true; if (h.hov !== n.t) W.buzz(h, .25, 18); } h.hov = n?.t || null;
        if (press) { const t = L.filter(m => m.k === 'trash' && !this.held.includes(m)).map(m => [m.pos.distanceTo(h.pos) / .3, m]).sort((a, b) => a[0] - b[0])[0], N = G.shift.note; if (N && N.R === R && N.pos.distanceTo(h.pos) < .3) { G.shift.read(); W.buzz(h, .5, 60); return; } if (t && t[0] < 1 && (!n || t[0] < n.s)) { this.grab(i, t[1]); W.buzz(h, .4, 30); return; } if (n) { W.take(i, n.t); return; } }
        if (h.hold || h.trig) { const c = L.find(m => m.k === 'chair' && m.pos.distanceTo(h.pos) < .65); if (c) this.work(c, dt, c.pos); } return;
      }
      if (!h.hold) { W.drop(i); return; }
      const T = h.tool, dir = FW.clone().applyQuaternion(h.aim), len = T.len + (T.k === 'd' ? .1 : 0);
      if (T.k === 'soap') { const s = T.T.soap.userData.bo.scale; s.x += ((h.trig ? .88 + .08 * Math.sin(G.t * 30) : 1) - s.x) * .5; h.busy = h.trig; if (h.trig) { const m = this.soapable(R, h.pos, dir, 2.8, .14); if (Math.random() < .5) W.buzz(h, .15, 15); if (this.squirt(dt, h.pos.clone().addScaledVector(dir, .1), dir, m)) W.buzz(h, .8, 70); } return; }
      tip.copy(h.pos).addScaledVector(dir, len); h.tp ??= tip.clone(); const sp = Math.min(3, tip.distanceTo(h.tp) / Math.max(dt, .004)); h.tp.copy(tip); h.busy = false; let other = null; T.ext = 0;
      for (const k of L) { const need = this.toolFor(k.k); if (!need) continue; p.subVectors(k.pos, h.pos); const a = Math.max(0, Math.min(len + .1, p.dot(dir))), d = p.addScaledVector(dir, -a).length(); if (k.k === 'web' && T.k === 'd') { const w = p.subVectors(k.pos, h.pos).dot(dir); if (w > 0 && w < 2.4 && p.addScaledVector(dir, -w).length() < k.r + .25) T.ext = Math.max(T.ext, Math.min(1.25, w - T.out - .1)); } /* the handle slides out for the ceiling corners */ if (need !== T.k) { if (d < k.r * .6) other = need; continue; } if (d < k.r + .45) h.busy = true; if (d < k.r + .08 && sp > .15) { this.work(k, dt * Math.min(1.6, .5 + sp), tip); if (Math.random() < .3) W.buzz(h, Math.min(.5, sp * .2), 20); other = null; break; } }
      if (other && !h.busy && sp > .5 && G.t > (this.tipT || 0) && (G.sayT || 0) < .2) { this.tipT = G.t + 9; G.say(`That needs the ${NAME[other]}. It is on your ${WHERE[other]}.`, 3); }
    });
  }
  want(R) { if (!R || this.G.player.hands.some(h => h.tool)) return null; let b = null, bs = 2.6; const h = this.G.player.head; for (const m of this.here(R)) { const k = this.toolFor(m.k), d = Math.hypot(m.pos.x - h.x, m.pos.z - h.z); if (k && d < bs) { bs = d; b = k; } } return b; }
  update(dt, R) { this.physics(dt); if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = .15; const c = new THREE.Color(); for (const m of this.list) if (m.done < 1 || m.k === 'chair') if (WD.groups[m.R.i].visible) { c.copy(WD.probe(t0.copy(m.pos).setY(1), c)).multiplyScalar(m.k === 'chair' ? .6 : 1); for (const q of m.mats) q.userData.amb && q.userData.amb.value.copy(c); } for (const b of this.bins) WD.probe(t0.copy(b.position).setY(1), b.userData.m[0].userData.amb.value); } if ((this.nextSpark -= dt) < 0 && R) { this.nextSpark = .5; const L = this.here(R); if (L.length) { const m = L[Math.random() * L.length | 0]; this.fx.shine(m.pos, 1, [.9, .85, .6]); } } }
}
