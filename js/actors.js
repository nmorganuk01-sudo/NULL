// Bodies with a walking rig, hair, gloves and arms.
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
export let CR; let gltf; const anims = {}; export function initActors(g) { gltf = g; CR = crinkle(); }
const YEL = [.72, .43, .012], TAPE = [.3, .31, .32], _c = new THREE.Color();
export const dyn = (color, o = {}) => WD.lit(new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), true);
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);

// ---------- bodies: realistic figures with a walking rig, hand-set poses and hair ----------
const GUIDE = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot', Hand: 'HandMiddle1' }, _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = V(), clips = {};
const _p = V(), wpos = o => o.getWorldPosition(V()), bn = o => o.name.replace(/^mixamorig:?/, '');
function child(n) { const s = n.replace(/^(Left|Right)/, ''), side = n.slice(0, n.length - s.length); if (GUIDE[s]) return side + GUIDE[s]; const f = s.match(/^(Hand(?:Thumb|Index|Middle|Ring|Pinky))([12])$/); return f ? side + f[1] + (+f[2] + 1) : null; }
function retarget(name, bones, order, rest) {                 // both rigs rest with world-aligned bones, so only the limb directions differ
  if (clips[name]) return clips[name]; const src = gltf.scene, sb = {}; src.updateMatrixWorld(true); src.traverse(o => { if (o.isBone || /^mixamorig/.test(o.name)) sb[bn(o)] = o; }); anims.rest ??= Object.fromEntries(Object.entries(sb).map(([k, o]) => [k, wpos(o)])); const sr = anims.rest, A = {};
  for (const b of order) { const c = child(b), par = order.find(q => bones[q] === bones[b].parent); A[b] = c && sr[c] && rest[c] ? new THREE.Quaternion().setFromUnitVectors(V().subVectors(rest[c], rest[b]).normalize(), V().subVectors(sr[c], sr[b]).normalize()) : /Finger|Hand/.test(b) && par ? A[par].clone() : new THREE.Quaternion(); }
  const out = [], hk = rest.Hips.y / sr.Hips.y; for (const a of gltf.animations) { const mix = new THREE.AnimationMixer(src), act = mix.clipAction(a); act.play(); const n = Math.max(2, Math.round(a.duration * 24)), T = [], Q = {}, H = []; for (const b of order) Q[b] = []; const last = {};
    for (let i = 0; i <= n; i++) { const t = a.duration * i / n; mix.setTime(Math.min(t, a.duration - 1e-4)); src.updateMatrixWorld(true); T.push(t); const W = {}; for (const b of order) { const par = order.find(q => bones[q] === bones[b].parent); W[b] = (sb[b] ? sb[b].getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion()).multiply(A[b]); const l = par ? W[par].clone().invert().multiply(W[b]) : W[b].clone(); if (last[b] && last[b].dot(l) < 0) l.set(-l.x, -l.y, -l.z, -l.w); last[b] = l; Q[b].push(l.x, l.y, l.z, l.w); } const h = wpos(sb.Hips); H.push((h.x) * hk, h.y * hk, rest.Hips.z + (h.z - sr.Hips.z) * hk * 0 + Math.sin(0)); }
    mix.stopAllAction(); out.push(new THREE.AnimationClip(/walk/i.test(a.name) ? 'walk' : /run/i.test(a.name) ? 'run' : 'idle', a.duration, [...order.map(b => new THREE.QuaternionKeyframeTrack(b + '.quaternion', T, Q[b])), new THREE.VectorKeyframeTrack('Hips.position', T, H)])); }
  return clips[name] = out;
}
export class Body {
  constructor(G, name, { tint, scale = 1, still } = {}) {
    this.g = new THREE.Group(); this.name = name; const m = this.model = skClone(G.mod[name]); m.scale.setScalar(scale); this.g.add(m); this.k = scale; this.mats = []; this.bones = {}; this.order = []; this.skins = [];
    m.traverse(o => { if (o.isBone) { const n = bn(o); this.bones[n] = o; this.order.push(n); } if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; this.skins.push(o); const q = this.add(WD.fromGlb(o.material)); if (tint) q.color.set(tint); { const s = Math.sign(q.normalScale.x) || 1, t = Math.sign(q.normalScale.y) || 1; q.normalScale.set(1.25 * s, 1.25 * t); } o.material = q; } });
    m.scale.setScalar(1); m.updateMatrixWorld(true); this.rest = {}; this.base = {}; for (const n of this.order) { this.rest[n] = wpos(this.bones[n]); this.base[n] = this.bones[n].position.clone(); } m.scale.setScalar(scale); m.updateMatrixWorld(true); this.hp = this.rest.Head;
    if (!still && this.bones.LeftArm) { this.mix = new THREE.AnimationMixer(m); this.act = {}; for (const a of retarget(name, this.bones, this.order, this.rest)) { const q = this.act[a.name] = this.mix.clipAction(a); q.play(); q.setEffectiveWeight(a.name === 'idle' ? 1 : 0); } this.cur = 'idle'; this.mix.update(Math.random() * 3); }
  }
  add(m) { WD.lit(m, true); this.mats.push(m); return m; }
  on(bone, o) { const s = this.model.scale.x; this.zero(); this.model.scale.setScalar(1); this.g.updateMatrixWorld(true); const inv = this.g.matrixWorld.clone().invert(); this.g.add(o); o.updateMatrixWorld(true); this.bones[bone].attach(o); this.model.scale.setScalar(s); o.traverse(c => { c.castShadow = c.isMesh; }); return o; }
  zero() { for (const n of this.order) { this.bones[n].quaternion.identity(); this.bones[n].position.copy(this.base[n]); } }
  play(n, ts = 1) { this.cur = n; if (this.act) this.act[n].timeScale = ts; }
  tick(dt) { if (this.mix) { for (const k in this.act) { const a = this.act[k]; a.setEffectiveWeight(THREE.MathUtils.damp(a.getEffectiveWeight(), k === this.cur ? 1 : 0, 8, dt)); } this.mix.update(dt); } this.shade(dt); }
  shade(dt, p, k = 1) { this.pt = (this.pt || 0) - dt; if (this.pt < 0 || !this.target) { this.pt = .15; (this.target ??= new THREE.Color()); WD.probe(p || this.g.getWorldPosition(_p), this.target); this.target.multiplyScalar(k); } for (const q of this.mats) q.userData.amb.value.lerp(this.target, .25); }
  face(x, z, dt, k = 8) { const a = Math.atan2(x - this.g.position.x, z - this.g.position.z); let d = a - this.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.g.rotation.y += d * Math.min(1, dt * k); return Math.abs(d); }
  tw(b, x, y = 0, z = 0) { const o = this.bones[b]; if (o) o.quaternion.multiply(_q.setFromEuler(_e.set(x, y, z))); return this; }
  // Point limbs: {bone: [x, y, z]} in the figure's own space (it faces +z). Parents before children.
  aim(P) { const W = {}; for (const n of this.order) { const o = this.bones[n], par = bn(o.parent), pw = W[par] || (W[par] = new THREE.Quaternion()); const t = P[n]; if (t) { if (t.length === 3) { const c = child(n) || { Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Hips: 'Spine', LeftFoot: 'LeftToeBase', RightFoot: 'RightToeBase' }[n], d = c ? V().subVectors(this.rest[c], this.rest[n]).normalize() : V(0, 1, 0); W[n] = new THREE.Quaternion().setFromUnitVectors(d, _v.set(...t).normalize()); } else W[n] = new THREE.Quaternion().setFromEuler(_e.set(...t)); o.quaternion.copy(pw).invert().multiply(W[n]); } else W[n] = pw.clone().multiply(o.quaternion); } return this; }
  curl(k, sides = ['Left', 'Right']) { for (const s of sides) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) this.tw(s + 'Hand' + f + i, 0, 0, (s === 'Left' ? -1 : 1) * k * (i === 1 ? .7 : 1)); return this; }
  ground(y = 0) { this.g.updateMatrixWorld(true); let lo = 1e9; const inv = this.g.getWorldPosition(V()).y; for (const s of this.skins) { const P = s.geometry.attributes.position; for (let i = 0; i < P.count; i += 7) { s.getVertexPosition(i, _v); lo = Math.min(lo, _v.applyMatrix4(s.matrixWorld).y); } } this.model.position.y += y - (lo - inv); return this; }
  head(out) { return this.bones.Head.getWorldPosition(out).add(_v.set(0, .09 * this.k, 0)); }
  freeze(tex) { this.g.updateMatrixWorld(true); const inv = this.g.matrixWorld.clone().invert(); return this.skins.map(s => { const g = new THREE.BufferGeometry(), A = s.geometry.attributes, n = A.position.count, P = new Float32Array(n * 3), M = new THREE.Matrix4().multiplyMatrices(inv, s.matrixWorld); for (let i = 0; i < n; i++) { s.getVertexPosition(i, _v).applyMatrix4(M); P.set([_v.x, _v.y, _v.z], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', A.uv); g.setIndex(s.geometry.index); g.computeVertexNormals(); weldNormals(g, A.position); return g; }); }
}
const _e = new THREE.Euler();
function weldNormals(g, rest) { const N = g.attributes.normal, m = new Map(); for (let i = 0; i < N.count; i++) { const k = Math.round(rest.getX(i) * 2e4) + '_' + Math.round(rest.getY(i) * 2e4) + '_' + Math.round(rest.getZ(i) * 2e4); let a = m.get(k); if (!a) m.set(k, a = [0, 0, 0, []]); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); a[3].push(i); } for (const a of m.values()) { const l = Math.hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } }
// Long wet hair: strands leave the scalp, then fall around the head and shoulders.
export function hair(b, { n = 230, len = .5, color = 0x0b0807, front = .25, w = .006, fall = -1 } = {}) {
  const P = [], N = [], I = [], C = [], c = b.hp.clone().add(V(0, .105, .012)), R = V(.083, .122, .102), up = V(0, 1, 0), S = 9;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.acos(1 - Math.random() * .98), d = V(Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a)); if (d.z > .55 && d.y < .62) continue; const p = d.clone().multiply(R).add(c), t = V(d.x * .8, .25, d.z * .8).normalize(), L = len * (.55 + Math.random() * .6), st = L / S, side = V().crossVectors(d, up).normalize(), ww = w * (.5 + Math.random()), sh = .5 + Math.random(), over = d.z > .2 && Math.random() < front, j0 = P.length / 3, wob = Math.random() * 6;
    for (let k = 0; k <= S; k++) { const q = ww * (k === S ? .15 : 1); for (const s of [-1, 1]) { P.push(p.x + side.x * q * s, p.y + side.y * q * s, p.z + side.z * q * s); const nn = V().subVectors(p, c).setY(0).normalize().addScaledVector(side, s * .6).normalize(); N.push(nn.x, nn.y, nn.z); C.push(sh, sh, sh); } if (k < S) { const o = j0 + k * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } t.lerp(V(0, fall, 0), .5); t.normalize(); p.addScaledVector(t, st); p.x += Math.sin(k * .9 + wob) * .0035; p.z += Math.cos(k * 1.1 + wob) * .0035;
      const r = V().subVectors(p, c), h = Math.hypot(r.x / (R.x + .008), r.y / (R.y + .008), r.z / (R.z + .008)); if (h < 1) p.copy(r.divideScalar(h)).add(c); if (!over && p.z > c.z + .045 && Math.abs(p.x - c.x) < .075 && p.y < c.y + .06) p.x = c.x + Math.sign(p.x - c.x || 1) * (.075 + Math.random() * .012); const y = c.y - .21 - p.y; if (y > 0) { const rr = Math.hypot(p.x, (p.z - c.z + .04) * 1.3), m = Math.min(.17, .07 + y * .9); if (rr < m) { p.x *= m / rr; p.z = c.z - .04 + (p.z - c.z + .04) * m / rr; } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return b.on('Head', new THREE.Mesh(g, b.add(new THREE.MeshStandardMaterial({ color, vertexColors: true, side: 2, roughness: .42, envMapIntensity: .8 }))));
}
const _s = V();
export function walk(a, x, z, sp, dt, anim = 'walk', rate = 1, inside) {
  const p = a.g.position; WD.nextStep(p.x, p.z, x, z, _s); if (inside && WD.cellAt(_s.x, _s.z) !== inside) { a.play && a.play('idle'); return false; }
  const dx = _s.x - p.x, dz = _s.z - p.z, d = Math.hypot(dx, dz); if (d > .02) { const m = Math.min(d, sp * dt); p.x += dx / d * m; p.z += dz / d * m; a.face && a.face(_s.x, _s.z, dt, 7); } a.play && anim && a.play(anim, rate); return true;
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
const _a = V(0, 0, 0), _b = V(0, 0, 0), _el = V(0, 0, 0), UP = V(0, 1, 0);
export function poseArm(G, shoulder, hand, quat, scale = 1) {      // two-bone arm from shoulder to wrist
  _b.set(0, 0, .1).applyQuaternion(quat).add(hand); const L = .31 * scale, d = Math.min(shoulder.distanceTo(_b), L * 1.98), dir = _a.subVectors(_b, shoulder).normalize(), h = Math.sqrt(Math.max(0, L * L - d * d / 4));
  _el.copy(shoulder).addScaledVector(dir, d / 2); const dn = V(0, -1, 0).addScaledVector(dir, dir.y); if (dn.lengthSq() > .001) _el.addScaledVector(dn.normalize(), h);
  for (const [m, p, q] of [[G.up, _el, shoulder], [G.fore, _b, _el]]) { const v = q.clone().sub(p), l = v.length() || .01; m.position.copy(p).addScaledVector(v, .5); m.scale.y = l * 1.06; m.quaternion.setFromUnitVectors(UP, v.divideScalar(l)); }
}
