// VR tool belt: the janitor's body, and the four tools you reach for. Duster right back, mop left back, soap left waist, scrubbing brush right waist.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { dyn, mesh } from './actors.js';
import * as WD from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FW = V(0, 0, -1), dirQ = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(FW, V(x, y, z).normalize()), a = V(), b = V(), yq = new THREE.Quaternion();
export const WHERE = { d: 'right back', mop: 'left back', soap: 'left waist', cloth: 'right waist' }, NAME = { d: 'duster', mop: 'mop', soap: 'soap', cloth: 'scrubbing brush' };
// home = where your hand closes on it (metres from the eyes, in body space); stow/out = handle length on the body and in the hand
const SLOTS = [
  { k: 'd', home: V(.17, -.09, .2), q: dirQ(-.3, -1, .06), r: .27, stow: .2, out: .5 },
  { k: 'mop', home: V(-.17, -.09, .21), q: dirQ(.16, -1, .05), r: .27, stow: .4, out: .82 },
  { k: 'soap', home: V(-.235, -.46, -.085), q: dirQ(-.12, 1, -.2), r: .17, stow: .1, out: .1 },
  { k: 'cloth', home: V(.215, -.46, -.085), q: dirQ(1, -.05, -.45), r: .17, stow: .1, out: .1 }];
// yellow suit from chest to hips, with belt and shoulder straps; the origin is at the eyes
export function torso() {
  const g0 = new THREE.Group();
    const suit = dyn(new THREE.Color(.62, .4, .035), { roughness: .5 }), web = dyn(0x0d0e0f, { roughness: .75 }), steel = dyn(0x8d9396, { metalness: .85, roughness: .35 }); 
    const body = mesh(new THREE.LatheGeometry([[0, -.27], [.06, -.272], [.115, -.3], [.14, -.36], [.143, -.43], [.138, -.47], [.145, -.53], [.142, -.6], [.11, -.67], [0, -.7]].map(p => new THREE.Vector2(...p)).reverse(), 36), suit); { const P = body.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = Math.atan2(P.getZ(i), P.getX(i)), f = 1 + .025 * Math.sin(t * 7 + y * 40) * Math.sin(y * 60 + t * 2); P.setX(i, P.getX(i) * 1.06 * f); P.setZ(i, P.getZ(i) * .72 * f); } body.geometry.computeVertexNormals(); }
    const ring = (y, rx, rz, h) => new THREE.CylinderGeometry(1, 1, h, 40, 1, true).scale(rx, 1, rz).translate(0, y, 0), box = (w, h, d, x, y, z, r = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(r).translate(x, y, z);
    const belt = mesh(mergeGeometries([ring(-.5, .16, .113, .042), box(.085, .06, .07, -.195, -.53, -.07), box(.06, .05, .06, .17, -.5, -.065)].map(g => g.index ? g.toNonIndexed() : g)), web); web.side = 2;
    const strap = s => { const c = new THREE.CatmullRomCurve3([[.09, -.5, -.108], [.085, -.4, -.11], [.07, -.3, -.095], [.065, -.262, -.02], [.07, -.28, .08], [.03, -.42, .114], [-.05, -.5, .11]].map(p => V(p[0] * s, p[1], p[2]))), n = 30, P = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); P.push(p.x - .016, p.y, p.z, p.x + .016, p.y, p.z); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, web); };
    g0.add(body, belt, strap(1), strap(-1), mesh(box(.05, .046, .012, 0, -.5, -.116), steel));
    return { g: g0, mats: [suit, web, steel] };
}
export class Gear {
  constructor(scene, clean, G) {
    this.G = G; this.clean = clean; this.yaw = null; const B = this.body = new THREE.Group(); scene.add(B); B.visible = false;
    const T = torso(); this.mats = T.mats; B.add(T.g); T.g.position.set(0, 0, 0);
    this.items = SLOTS.map(s => { const T = clean.kit(); return { ...s, T, by: -1, back: 1, len: s.stow, glow: 0, p: V(), rq: new THREE.Quaternion() }; });
  }
  get(k) { return this.items.find(t => t.k === k); }
  show(on) { this.body.visible = on; for (const t of this.items) t.T.g.visible = on; }
  reset() { this.yaw = null; for (const t of this.items) { t.by = -1; t.back = 1; } for (const h of this.G.player.hands) { h.tool = null; h.busy = false; } }
  // the tool a hand could close on right now
  near(i) {
    const p = this.G.player.hands[i].pos; let best = null, bs = 1; for (const t of this.items) { if (t.by === i) continue; const d = t.by >= 0 ? t.T.g.position.distanceTo(p) / .15 : this.at(t, a).distanceTo(p) / t.r; if (d < bs) { bs = d; best = t; } } return best && { t: best, s: bs };
  }
  at(t, out) { return out.copy(t.home).applyQuaternion(this.body.quaternion).add(this.body.position); }
  take(i, t) { const H = this.G.player.hands; if (t.by >= 0) { H[t.by].tool = null; H[t.by].busy = false; } t.by = i; H[i].tool = t; this.G.snd.unclip(H[i].pos); this.buzz(H[i], .7, 45); }
  drop(i) { const h = this.G.player.hands[i], t = h.tool; if (!t) return; t.by = -1; t.back = 0; t.p.copy(t.T.g.position); t.rq.copy(t.T.g.quaternion); h.tool = null; h.busy = false; }
  buzz(h, v, ms) { h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); }
  update(dt, want) {
    const pl = this.G.player, B = this.body; // the body turns after the head, so you can look down at your waist without it sliding away
    a.copy(FW).applyQuaternion(pl.hq); b.copy(UP).applyQuaternion(pl.hq); a.addScaledVector(b, -a.y).applyAxisAngle(UP, pl.rig.rotation.y); const y = Math.atan2(-a.x, -a.z); this.yaw ??= y; let d = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); const lim = .7; if (Math.abs(d) > lim) { this.yaw += d - Math.sign(d) * lim; d = Math.sign(d) * lim; } this.yaw += d * (1 - Math.exp(-dt * (Math.hypot(pl.vel.x, pl.vel.z) > .8 ? 5 : 1.1)));
    B.position.copy(pl.head); B.quaternion.copy(yq.setFromAxisAngle(UP, this.yaw)); B.translateZ(.05); for (const m of this.mats) m.userData.amb.value.copy(pl.amb);
    const pulse = .5 + .5 * Math.sin(performance.now() / 260);
    for (const t of this.items) {
      const g = t.T.g, held = t.by >= 0; t.len += ((held ? t.out * this.clean.reach() + (t.ext || 0) : t.stow) - t.len) * (1 - Math.exp(-dt * 11)); let p, q; if (held) { const h = pl.hands[t.by]; p = h.pos; q = h.aim; } else { p = this.at(t, a); q = yq.copy(B.quaternion).multiply(t.q); if (t.back < 1) { const o = t.back; t.back = Math.min(1, o + dt / .2); const e = 1 - (1 - t.back) ** 3; p.lerpVectors(t.p, p, e); q.slerpQuaternions(t.rq, q, e); if (t.back === 1) this.G.snd.clip(p); } }
      this.clean.pose(t.T, t.k, p, q, t.len, 1); const on = !held && t.hot ? .5 : !held && want === t.k ? .09 + .2 * pulse : 0; t.glow += (on - t.glow) * Math.min(1, dt * 12); for (const m of t.T.mats) { if (m.emissive) m.emissive.setRGB(t.glow, t.glow * .62, t.glow * .12); } t.hot = false;
    }
  }
}
