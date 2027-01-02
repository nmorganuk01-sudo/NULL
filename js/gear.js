// VR tool belt: the janitor's body, and the four tools you reach for. Duster right back, mop left back, soap left waist, scrubbing brush right waist.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FW = V(0, 0, -1), dirQ = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(FW, V(x, y, z).normalize()), a = V(), b = V(), yq = new THREE.Quaternion();
export const WHERE = { d: 'right back', mop: 'left back', soap: 'left waist', cloth: 'right waist' }, NAME = { d: 'duster', mop: 'mop', soap: 'soap', cloth: 'scrubbing brush' };
// home = where your hand closes on it (metres from the eyes, in body space); stow/out = handle length on the body and in the hand
const SLOTS = [
  { k: 'd', home: V(.15, -.09, .2), q: dirQ(-.3, -1, .06), r: .27, stow: .2, out: .5 },
  { k: 'mop', home: V(-.15, -.09, .21), q: dirQ(.16, -1, .05), r: .27, stow: .4, out: .82 },
  { k: 'soap', home: V(-.205, -.47, -.05), q: dirQ(-.12, 1, -.2), r: .17, stow: .1, out: .1 },
  { k: 'cloth', home: V(.2, -.47, -.05), q: dirQ(1, -.05, -.45), r: .17, stow: .1, out: .1 }];
export class Gear {
  constructor(scene, clean, G) {
    this.G = G; this.clean = clean; this.yaw = null; this.body = new THREE.Group(); scene.add(this.body);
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
    const pl = this.G.player, B = this.body; B.position.copy(pl.head); B.quaternion.copy(yq.setFromAxisAngle(UP, pl.by || 0)); B.translateZ(.05);
    const pulse = .5 + .5 * Math.sin(performance.now() / 260);
    for (const t of this.items) {
      const g = t.T.g, held = t.by >= 0; t.len += ((held ? t.out * this.clean.reach() + (t.ext || 0) : t.stow) - t.len) * (1 - Math.exp(-dt * 11)); let p, q; if (held) { const h = pl.hands[t.by]; p = h.pos; q = h.aim; } else { p = this.at(t, a); q = yq.copy(B.quaternion).multiply(t.q); if (t.back < 1) { const o = t.back; t.back = Math.min(1, o + dt / .2); const e = 1 - (1 - t.back) ** 3; p.lerpVectors(t.p, p, e); q.slerpQuaternions(t.rq, q, e); if (t.back === 1) this.G.snd.clip(p); } }
      this.clean.pose(t.T, t.k, p, q, t.len, 1); const on = !held && t.hot ? .5 : !held && want === t.k ? .09 + .2 * pulse : 0; t.glow += (on - t.glow) * Math.min(1, dt * 12); for (const m of t.T.mats) { if (m.emissive) m.emissive.setRGB(t.glow, t.glow * .62, t.glow * .12); } t.hot = false;
    }
  }
}
