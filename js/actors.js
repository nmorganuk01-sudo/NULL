// Hazmat suits (body rebuilt in Blender around a walking rig), gloves and arms.
import * as THREE from 'three';
import { clone as skClone } from '../vendor/SkeletonUtils.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import * as WD from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
function crinkle() {                    // normal map of folded rubberised fabric
  const S = 256, h = new Float32Array(S * S);
  for (let k = 0; k < 90; k++) { const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 3.14, L = 20 + Math.random() * 70, w = 3 + Math.random() * 7, s = Math.random() > .5 ? 1 : -1, c = Math.cos(a), q = Math.sin(a);
    for (let j = -70; j < 70; j++) for (let i = -70; i < 70; i++) { const u = (i * c + j * q) / L, v = (-i * q + j * c + 5 * Math.sin(u * 3)) / w, e = Math.exp(-u * u * 3 - v * v); if (e > .01) h[(((y + j | 0) + S * 2) % S) * S + ((x + i | 0) + S * 2) % S] += s * e; } }
  const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x], l = Math.hypot(dx, dy, .55), i = (y * S + x) * 4; d[i] = 127 - dx / l * 127; d[i + 1] = 127 - dy / l * 127; d[i + 2] = .55 / l * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export let CR; let gltf; export function initActors(g) { gltf = g; CR = crinkle(); }
const YEL = [.72, .43, .012], TAPE = [.3, .31, .32], _c = new THREE.Color();
export const dyn = (color, o = {}) => WD.lit(new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), true);
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);

export class Rigged {
  constructor(tone) {
    this.g = new THREE.Group(); const m = this.model = skClone(gltf.scene); this.g.add(m); this.mats = []; this.bones = {}; let src; m.traverse(o => { if (o.isSkinnedMesh) src = o.material; });
    const skin = this.add(new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .5, color: tone || 0xffffff }));
    m.traverse(o => { if (o.isBone) this.bones[o.name.replace(/^mixamorig:?/, '')] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; o.material = skin; } });
    m.updateMatrixWorld(true); this.hp = this.bones.Head.getWorldPosition(V()); this.sp = this.bones.Spine2.getWorldPosition(V()); this.hips = this.bones.Hips.getWorldPosition(V());
    this.mix = new THREE.AnimationMixer(m); this.act = {}; for (const a of gltf.animations) { const k = /walk/i.test(a.name) ? 'walk' : /run/i.test(a.name) ? 'run' : 'idle', q = this.act[k] = this.mix.clipAction(a); q.play(); q.setEffectiveWeight(k === 'idle' ? 1 : 0); } this.cur = 'idle'; this.mix.update(Math.random() * 3);
  }
  add(m) { WD.lit(m, true); this.mats.push(m); return m; }
  on(bone, o) { this.g.add(o); o.updateMatrixWorld(true); this.bones[bone].attach(o); o.traverse(c => { c.castShadow = c.isMesh; }); return o; }
  play(n, ts = 1) { this.cur = n; this.act[n].timeScale = ts; }
  tick(dt) { for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(THREE.MathUtils.damp(a.getEffectiveWeight(), k === this.cur ? 1 : 0, 8, dt)); } this.mix.update(dt); this.pt = (this.pt || 0) - dt; if (this.pt < 0 || !this.target) { this.pt = .15; (this.target ??= new THREE.Color()); WD.probe(this.g.getWorldPosition(_p), this.target); } for (const q of this.mats) q.userData.amb.value.lerp(this.target, .2); }
  face(x, z, dt, k = 8) { const a = Math.atan2(x - this.g.position.x, z - this.g.position.z); let d = a - this.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.g.rotation.y += d * Math.min(1, dt * k); return Math.abs(d); }
}
const _p = V(), _s = V();
export function walk(a, x, z, sp, dt, anim = 'walk', rate = 1, inside) {
  const p = a.g.position; WD.nextStep(p.x, p.z, x, z, _s); if (inside && WD.cellAt(_s.x, _s.z) !== inside) { a.play && a.play('idle'); return false; }
  const dx = _s.x - p.x, dz = _s.z - p.z, d = Math.hypot(dx, dz); if (d > .02) { const m = Math.min(d, sp * dt); p.x += dx / d * m; p.z += dz / d * m; a.face && a.face(_s.x, _s.z, dt, 7); } a.play && anim && a.play(anim, rate); return true;
}

export class Worker extends Rigged {
  constructor() {
    super(); const h = this.hp, y = this.add(new THREE.MeshStandardMaterial({ color: new THREE.Color(...YEL), normalMap: CR, normalScale: new THREE.Vector2(.5, .5), roughness: .46, side: 2 })), k = this.add(new THREE.MeshStandardMaterial({ color: 0x101113, roughness: .5 })), t = this.add(new THREE.MeshStandardMaterial({ color: 0x8c9196, metalness: .7, roughness: .35 }));
    const hood = new THREE.Group(); hood.position.copy(h).add(V(0, .09, .02));
    // shell with an opening in front for the visor
    const sh = new THREE.SphereGeometry(.172, 28, 20), hp = sh.attributes.position, idx = []; for (let q = 0; q < sh.index.count; q += 3) { let cx = 0, cy = 0, cz = 0; for (let e = 0; e < 3; e++) { const v = sh.index.getX(q + e); cx += hp.getX(v) / 3; cy += hp.getY(v) / 3; cz += hp.getZ(v) / 3; } if (cz > .09 && Math.abs(cx) < .118 && cy > -.07 && cy < .085) continue; for (let e = 0; e < 3; e++) idx.push(sh.index.getX(q + e)); } sh.setIndex(idx);
    const s1 = mesh(sh, y); s1.scale.set(.96, 1.18, 1.05); hood.add(s1);
    const vis = mesh(new THREE.SphereGeometry(.166, 24, 14, Math.PI / 2 - .86, 1.72, 1.0, .98), new THREE.MeshStandardMaterial({ color: 0x0b1316, roughness: .04, metalness: .2, transparent: true, opacity: .55, envMapIntensity: 3 })); vis.scale.set(.97, 1.18, 1.07); hood.add(vis);
    const rim = mesh(new THREE.TorusGeometry(.115, .012, 8, 32), k, 0, .008, .132); rim.scale.set(1.08, .86, .5); hood.add(rim);
    for (const q of [-1, 1]) { const f = mesh(new THREE.CylinderGeometry(.042, .046, .06, 18), k, q * .075, -.125, .135); f.rotation.set(1.25, 0, -q * .5); hood.add(f); const r = mesh(new THREE.CylinderGeometry(.032, .032, .064, 18), t, q * .077, -.127, .139); r.rotation.copy(f.rotation); hood.add(r); }
    hood.add(mesh(lathe([[.13, -.17], [.15, -.2], [.2, -.25], [.235, -.3]], 24), y)); this.on('Head', hood);
    const pack = new THREE.Group(); pack.position.copy(this.sp).add(V(0, .03, -.2)); pack.add(mesh(new THREE.BoxGeometry(.3, .44, .08), k)); for (const q of [-.08, .08]) { pack.add(mesh(new THREE.CapsuleGeometry(.065, .34, 6, 14), this.tank ??= this.add(new THREE.MeshStandardMaterial({ color: 0x2f4a3a, roughness: .35, metalness: .4 })), q, 0, -.085)); pack.add(mesh(new THREE.CylinderGeometry(.02, .02, .06, 10), t, q, .26, -.085)); } this.on('Spine2', pack);
    const front = new THREE.Group(); front.position.copy(this.sp).add(V(0, .02, .138)); for (const q of [-.11, .11]) { const s = mesh(new THREE.BoxGeometry(.035, .32, .03), k, q, 0, .0); s.rotation.x = .08; front.add(s); } front.add(mesh(new THREE.BoxGeometry(.06, .11, .035), k, .11, .03, .02));
    const tag = mesh(new THREE.PlaneGeometry(.12, .05), this.add(new THREE.MeshStandardMaterial({ map: WD.label([['JANITOR']], { w: 256, h: 106, size: 62 }), roughness: .7 })), 0, .03, .025); front.add(tag); this.on('Spine2', front);
    const belt = mesh(new THREE.TorusGeometry(.168, .016, 10, 32), k); belt.rotation.x = Math.PI / 2; belt.scale.set(1.08, .82, 2); belt.position.copy(this.hips).add(V(0, .06, .005)); this.on('Hips', belt);
    const face = mesh(new THREE.SphereGeometry(.105, 20, 16), this.add(new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: .6 })), 0, .08, .015); face.scale.set(.85, 1.2, .95); face.position.add(h); this.on('Head', face);
    this.wait = rnd(2, 8); this.goal = null;
  }
  update(dt) { const p = this.g.position; if (!this.goal) { this.wait -= dt; this.play('idle'); if (this.wait < 0) this.goal = [rnd(5, 46), rnd(11.9, 13.1)]; } else if (Math.hypot(p.x - this.goal[0], p.z - this.goal[1]) < .5) { this.goal = null; this.wait = rnd(4, 14); } else walk(this, this.goal[0], this.goal[1], 1.15, dt, 'walk', .9); this.tick(dt); }
}

// ---------- first-person gloves and sleeves ----------
export function glove(side) {
  const g = new THREE.Group(), rub = dyn(0x0c0d0e, { roughness: .38, normalMap: CR, normalScale: new THREE.Vector2(.4, .4) }), yel = dyn(new THREE.Color(...YEL), { normalMap: CR, roughness: .42 }), tp = dyn(new THREE.Color(...TAPE), { roughness: .35 });
  const hand = curl => { const L = [], palm = new THREE.SphereGeometry(.05, 20, 14); palm.scale(.92, .42, 1.1); L.push(palm); const seg = (m, r, l) => { const c = new THREE.CapsuleGeometry(r, l, 4, 10); c.rotateX(Math.PI / 2); c.translate(0, 0, -l / 2); c.applyMatrix4(m); L.push(c); };
    for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeTranslation((i - 1.5) * .022, .002 - Math.abs(i - 1.3) * .002, -.042); m.multiply(new THREE.Matrix4().makeRotationY(-(i - 1.5) * .07)); const l = [.03, .034, .032, .025][i]; for (let k = 0; k < 3; k++) { m.multiply(new THREE.Matrix4().makeRotationX(-curl * (k ? 1.25 : .9) - .1)); seg(m, .0118 - k * .001, l * (1 - k * .17)); m.multiply(new THREE.Matrix4().makeTranslation(0, 0, -l * (1 - k * .17))); } }
    const m = new THREE.Matrix4().makeTranslation(-side * .036, -.006, .0); m.multiply(new THREE.Matrix4().makeRotationY(side * (.75 - curl * .5))).multiply(new THREE.Matrix4().makeRotationX(-.25 - curl * .5)); seg(m, .0135, .038); m.multiply(new THREE.Matrix4().makeTranslation(0, 0, -.038)).multiply(new THREE.Matrix4().makeRotationY(-side * .5 * (1 + curl))); seg(m, .012, .028); return mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); };
  const open = mesh(hand(.12), rub), fist = mesh(hand(1), rub), cuff = mesh(new THREE.CylinderGeometry(.041, .037, .07, 18).rotateX(Math.PI / 2), rub, 0, 0, .075), tape = mesh(new THREE.CylinderGeometry(.045, .045, .03, 18).rotateX(Math.PI / 2), tp, 0, 0, .1); fist.visible = false; g.add(open, fist, cuff, tape);
  const arm = new THREE.CylinderGeometry(1, 1, 1, 18, 8); { const p = arm.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = (.047 + .016 * (y + .5)) * (1 + .09 * Math.sin(y * 34 + p.getX(i) * 2)); p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); } arm.computeVertexNormals(); } const fore = mesh(arm, yel), up = mesh(arm, yel); fore.scale.set(.88, 1, .88); up.scale.set(1.1, 1, 1.1);
  return { g, fore, up, open, fist, mats: [rub, yel, tp], grip(v) { open.visible = !v; fist.visible = v; } };
}
const _a = V(0, 0, 0), _b = V(0, 0, 0), _e = V(0, 0, 0), UP = V(0, 1, 0);
export function poseArm(G, shoulder, hand, quat, scale = 1) {      // two-bone arm from shoulder to wrist
  _b.set(0, 0, .1).applyQuaternion(quat).add(hand); const L = .31 * scale, d = Math.min(shoulder.distanceTo(_b), L * 1.98), dir = _a.subVectors(_b, shoulder).normalize(), h = Math.sqrt(Math.max(0, L * L - d * d / 4));
  _e.copy(shoulder).addScaledVector(dir, d / 2); const dn = V(0, -1, 0).addScaledVector(dir, dir.y); if (dn.lengthSq() > .001) _e.addScaledVector(dn.normalize(), h);
  for (const [m, p, q] of [[G.up, _e, shoulder], [G.fore, _b, _e]]) { const v = q.clone().sub(p), l = v.length() || .01; m.position.copy(p).addScaledVector(v, .5); m.scale.y = l * 1.06; m.quaternion.setFromUnitVectors(UP, v.divideScalar(l)); }
}
