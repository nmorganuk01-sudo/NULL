// Player body: arm-swing locomotion in VR (push off surfaces with your hands), first-person walking on screens.
import * as THREE from 'three';
import * as WD from './world.js';
import { glove, poseArm } from './actors.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const _y = new THREE.Quaternion(), REST = .78, HAND = .05, G0 = 9.8;

export class Player {
  constructor(scene, camera, G) {
    this.G = G; this.rig = new THREE.Group(); this.rig.add(camera); scene.add(this.rig); this.cam = camera; this.head = V(0, 1.6, 0); this.feet = V(); this.vel = V(); this.yaw = Math.PI; this.pitch = 0; this.arm = 1.2;
    this.hands = [-1, 1].map(s => { const v = glove(s); scene.add(v.g, v.fore, v.up); return { s, v, local: V(), q: new THREE.Quaternion(), aim: new THREE.Quaternion(), ok: false, pos: V(), last: V(), touch: false, was: false, grip: false, free: false, speed: 0 }; });
    this.hist = []; this.prev = V(); this.hl = V(0, 1.6, 0); this.hq = new THREE.Quaternion(); this.bob = 0; this.ground = false; this.amb = new THREE.Color(); this.reach = null;
  }
  spawn(x, z, yaw, vr) { this.vel.set(0, 0, 0); this.hist = []; this.yaw = yaw; this.pitch = 0; this.feet.set(x, 0, z);
    if (vr) { const e = new THREE.Euler().setFromQuaternion(this.hq, 'YXZ'); this.rig.rotation.y = yaw - e.y; this.rig.updateMatrixWorld(); const h = this.hl.clone().applyAxisAngle(UP, this.rig.rotation.y); this.rig.position.set(x - h.x, 1 - h.y, z - h.z); } else { this.rig.rotation.y = 0; this.rig.position.set(x, 0, z); }
    this.rig.updateMatrixWorld(); this.sync(vr); this.resetHands(); }
  sync(vr) { if (vr) { this.head.copy(this.hl).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position); this.feet.set(this.head.x, this.head.y - REST, this.head.z); } }
  target(h, out) { out.copy(h.local).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position).sub(this.head).multiplyScalar(this.arm); const l = out.length(); if (l > 1.4) out.multiplyScalar(1.4 / l); return out.add(this.head); }
  resetHands() { for (const h of this.hands) { this.target(h, h.pos); h.last.copy(h.pos); h.was = h.touch = false; } }
  turn(a) { const p = this.head.clone(); this.rig.rotation.y += a; this.sync(true); this.rig.position.add(p.sub(this.head)); this.sync(true); this.vel.applyAxisAngle(UP, a); this.resetHands(); }

  // Move head + torso through the world in small steps; returns contact normals.
  shift(d, vr) {
    const n = Math.max(1, Math.ceil(d.length() / .08)), c = V(), step = d.clone().divideScalar(n), hits = [];
    for (let i = 0; i < n; i++) {
      this.rig.position.add(step); this.sync(vr);
      const list = vr ? [[0, .14], [-(REST - .2), .2]] : [[-this.eye + .3, .29], [-this.eye * .5, .28], [-.06, .24]], base = vr ? this.head : V(this.rig.position.x, this.rig.position.y + this.eye, this.rig.position.z);
      for (const [o, r] of list) { c.copy(base); c.y += o; const s = c.clone(); WD.resolve(c, r, (x, y, z) => hits.push(V(x, y, z))); c.sub(s); if (c.lengthSq() > 0) { this.rig.position.add(c); base.add(c); this.sync(vr); } }
    } return hits;
  }
  // Sweep a hand sphere; sticks (almost) where it lands.
  sweep(from, d, slip = .03) {
    const p = from.clone(); WD.resolve(p, HAND - .002); const h = WD.cast(p, d, HAND); if (!h) return { p: p.add(d), hit: false };
    const at = p.addScaledVector(d, h.t).addScaledVector(h.n, .0015), rest = d.clone().multiplyScalar(1 - h.t); rest.addScaledVector(h.n, -rest.dot(h.n)).multiplyScalar(slip); const k = WD.cast(at, rest, HAND); at.addScaledVector(rest, k ? k.t * .9 : 1); return { p: at, hit: true, n: h.n };
  }
  updateVR(dt, input) {
    const G = this.G; this.sync(true);
    const start = this.rig.position.clone(); this.vel.y -= G0 * dt;
    let hits = this.shift(this.vel.clone().multiplyScalar(dt).add(V()), true); this.ground = false;
    for (const n of hits) { const k = this.vel.dot(n); if (k < 0) this.vel.addScaledVector(n, -k); if (n.y > .7) this.ground = true; }
    if (this.ground) { const f = Math.exp(-dt * 3.2); this.vel.x *= f; this.vel.z *= f; }
    const move = [V(), V()], cur = [V(), V()]; let any = false;
    this.hands.forEach((h, i) => {
      const q = input[i]; h.ok = q.ok; if (!q.ok) { h.touch = false; h.was = false; return; } h.local.copy(q.pos); h.q.copy(q.quat).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, this.rig.rotation.y)); h.grip = q.grip || q.trig; h.hold = q.grip; h.trig = q.trig; h.aim.copy(q.aim).premultiply(_y.setFromAxisAngle(UP, this.rig.rotation.y)); this.target(h, cur[i]); h.free = !!h.tool && (q.trig || h.busy); h.touch = false;
      if (h.free) { h.was = false; return; }
      const d = cur[i].clone().sub(h.last); d.y -= 2 * G0 * dt * dt; const s = this.sweep(h.last, d); if (s.hit) { if (h.was) move[i].subVectors(h.last, cur[i]); else { move[i].subVectors(s.p, cur[i]); G.slap(h, d.length() / dt, s.n); } this.vel.set(0, 0, 0); h.touch = true; any = true; }
    });
    const [L, R] = this.hands, both = (L.touch || L.was) && (R.touch || R.was), mv = move[0].clone().add(move[1]); if (both) mv.multiplyScalar(.5);
    if (mv.lengthSq() > 0) { const m = mv.length(); if (m > .6) mv.multiplyScalar(.6 / m); this.shift(mv, true); }
    this.hands.forEach((h, i) => {
      if (!h.ok) return; this.target(h, cur[i]); if (h.free) { const s = this.sweep(h.last, cur[i].clone().sub(h.last), 1); h.last.copy(s.p.distanceTo(cur[i]) > .5 ? cur[i] : s.p); h.pos.copy(h.last); return; } // a working hand slides along walls and never pushes you
      const s = this.sweep(h.last, cur[i].clone().sub(h.last), both ? .03 : .03); if (s.hit) { h.last.copy(s.p); h.touch = true; } else h.last.copy(cur[i]);
      if (h.touch && h.last.distanceTo(cur[i]) > .75 && WD.los(this.head, cur[i])) { h.last.copy(cur[i]); h.touch = false; }
      h.pos.copy(h.last);
    });
    // throw: release speed comes from how fast you pushed yourself
    this.hist.push(this.rig.position.clone().sub(start).divideScalar(Math.max(dt, .004))); if (this.hist.length > 7) this.hist.shift();
    if (any) { const a = V(); this.hist.forEach(q => a.add(q)); a.divideScalar(this.hist.length); const s = a.length(); if (s > .4) this.vel.copy(a).multiplyScalar(Math.min(1.15 * s, 6.5) / s); }
    for (const h of this.hands) h.was = h.touch;
    this.sync(true); if (this.head.y < -2) { if (G.state === 'lobby') this.spawn(98, 16, 0, true); else this.spawn(3.6, 12.5, -Math.PI / 2, true); }
    const fwd = V(0, 0, -1).applyQuaternion(this.hq).applyAxisAngle(UP, this.rig.rotation.y), y = Math.atan2(-fwd.x, -fwd.z); this.draw(dt, y, 1.15 * this.arm / 1.2, .2, V(0, 0, 0));
  }
  updateFlat(dt, k) {
    const quiet = k.quiet; this.eye = THREE.MathUtils.damp(this.eye || 1.62, quiet && k.crouch ? 1.05 : 1.62, 10, dt); const sp = (k.run ? 4.5 : quiet ? 1.15 : 2.7), f = V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), r = V(-f.z, 0, f.x), w = f.multiplyScalar(k.y).add(r.multiplyScalar(k.x)); const L = w.length(); if (L > 1) w.divideScalar(L); w.multiplyScalar(sp);
    const a = 1 - Math.exp(-dt * (this.ground ? 11 : 3)); this.vel.x += (w.x - this.vel.x) * a; this.vel.z += (w.z - this.vel.z) * a; this.vel.y -= 13 * dt; if (k.jump && this.ground) { this.vel.y = 5.3; this.ground = false; }
    const was = this.ground, vy = this.vel.y, hits = this.shift(this.vel.clone().multiplyScalar(dt), false); this.ground = false; for (const n of hits) { const q = this.vel.dot(n); if (q < 0) this.vel.addScaledVector(n, -q); if (n.y > .6) this.ground = true; } if (!was && this.ground && vy < -3) this.G.step(.9);
    const hs = Math.hypot(this.vel.x, this.vel.z); if (this.ground && hs > .3) { this.bob += hs * dt * 2.3; if (Math.floor(this.bob / Math.PI) !== this.sb) { this.sb = Math.floor(this.bob / Math.PI); this.G.step(k.run ? .8 : quiet ? .06 : .3); this.G.gore?.step(this.feet, this.yaw); } } this.moveNoise = this.ground && hs > .4 ? (k.run ? .85 : quiet ? .05 : .36) : 0;
    this.cam.position.set(0, this.eye + Math.sin(this.bob * 2) * .018, 0); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.rig.updateMatrixWorld(); this.feet.copy(this.rig.position); this.cam.getWorldPosition(this.head);
    const q = this.cam.quaternion; this.hands.forEach((h, i) => { const t = V(h.s * .24, -.3 + Math.sin(this.bob + i * Math.PI) * .018, -.43 + Math.cos(this.bob + i * Math.PI) * .03).applyQuaternion(q).add(this.head); h.grip = false; h.q.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, h.s * .25, -h.s * .3))); if (i && this.reach) { t.copy(this.reach); h.grip = true; if (this.handQ) h.q.copy(this.handQ); } const e = 1 - Math.exp(-dt * (i && this.reach ? 26 : 30)); if (h.pos.distanceTo(this.head) > 2.6) h.pos.copy(t); h.pos.lerp(t, e); h.ok = true; });
    this.draw(dt, this.yaw, 1.35, .22, V(0, -.06, .0));
  }
  draw(dt, yaw, scale, sw, off) {
    this.at = (this.at || 0) - dt; if (this.at < 0) { this.at = .12; WD.probe(this.head, this.amb); }
    for (const h of this.hands) { const v = h.v, on = h.ok; v.g.visible = v.fore.visible = v.up.visible = on; if (!on) continue; v.g.position.copy(h.pos); v.g.quaternion.copy(h.q); v.grip(h.grip); const s = V(h.s * sw, -.25, .06).add(off).applyAxisAngle(UP, yaw).add(this.head); poseArm(v, s, h.pos, h.q, scale); for (const m of v.mats) m.userData.amb.value.lerp(this.amb, .15); }
  }
}
