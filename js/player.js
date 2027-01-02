// Player body: arm-swing locomotion in VR (push off surfaces with your hands), first-person walking on screens.
import * as THREE from 'three';
import * as WD from './world.js';
import { Rig, Quad, palmQ, plantQ, look } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const _y = new THREE.Quaternion(), HAND = .05, G0 = 9.8, _F = V(), _B = V();
export const ARM = 1.08, SPAN = 1.26;                          // how far your hands reach compared with your real ones, and the most they can ever reach (metres from the eyes)

export class Player {
  constructor(scene, camera, G) {
    this.G = G; this.rig = new THREE.Group(); this.rig.add(camera); scene.add(this.rig); this.cam = camera; this.head = V(0, 1.6, 0); this.feet = V(); this.vel = V(); this.yaw = Math.PI; this.pitch = 0; this.arm = ARM; this.rest = .78; this.form = null; this.bodies = {};
    this.hands = [-1, 1].map(s => { return { s, n: V(0, 1, 0), plant: 0, hq: new THREE.Quaternion(), local: V(), q: new THREE.Quaternion(), aim: new THREE.Quaternion(), ok: false, pos: V(), last: V(), touch: false, was: false, grip: false, free: false, speed: 0 }; });
    this.hist = []; this.prev = V(); this.hl = V(0, 1.6, 0); this.hq = new THREE.Quaternion(); this.bob = 0; this.ground = false; this.amb = new THREE.Color(); this.reach = null; this.wear(null);
  }
  // put on a body: the janitor's suit, or one of the SCPs
  wear(f) {
    this.form = f; const vr = this.G.vr, key = (f?.id || 'suit') + (vr ? 1 : 0); this.rest = f ? (vr ? f.eye : .78) : .78; this.bod?.show(false); this.bod = this.bodies[key] ??= f?.quad ? new Quad(this.G, f.model, { self: true, scale: f.scale }) : new Rig(this.G, f ? f.model : 'janitor', { self: true, scale: f ? f.scale : vr ? .84 : 1, color: f ? null : this.tape }); this.rig.parent.add(this.bod.g); this.bod.first = true; this.onwear?.(this.bod);
  }
  hide() { this.bod?.show(false); }
  spawn(x, z, yaw, vr) { this.vel.set(0, 0, 0); this.hist = []; this.yaw = yaw; this.pitch = 0; this.feet.set(x, 0, z);
    if (vr) { const e = new THREE.Euler().setFromQuaternion(this.hq, 'YXZ'); this.rig.rotation.y = yaw - e.y; this.rig.updateMatrixWorld(); const h = this.hl.clone().applyAxisAngle(UP, this.rig.rotation.y); this.rig.position.set(x - h.x, this.rest + .22 - h.y, z - h.z); } else { this.rig.rotation.y = 0; this.rig.position.set(x, 0, z); }
    this.rig.updateMatrixWorld(); this.sync(vr); this.resetHands(); }
  sync(vr) { if (vr) { this.head.copy(this.hl).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position); this.feet.set(this.head.x, this.head.y - this.rest, this.head.z); } }
  target(h, out) { out.copy(h.local).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position).sub(this.head).multiplyScalar(this.arm * (this.form ? 1.12 : 1)); const l = out.length(); const m = this.form ? SPAN + .3 : SPAN; if (l > m) out.multiplyScalar(m / l); return out.add(this.head); }
  // a hand never starts out on the far side of a wall: bring it from the head outwards
  out(to) { const d = to.clone().sub(this.head), s = WD.cast(this.head, d, .05); if (s) to.copy(this.head).addScaledVector(d, Math.max(0, s.t - .005)); WD.resolve(to, .05); return to; }
  resetHands() { for (const h of this.hands) { this.out(this.target(h, h.pos)); h.last.copy(h.pos); h.was = h.touch = false; h.plant = 0; } }
  turn(a) { const p = this.head.clone(); this.rig.rotation.y += a; this.sync(true); this.rig.position.add(p.sub(this.head)); this.sync(true); this.vel.applyAxisAngle(UP, a); this.resetHands(); }

  // Move head + torso through the world in small steps; returns contact normals.
  shift(d, vr) {
    const n = Math.max(1, Math.ceil(d.length() / .08)), c = V(), step = d.clone().divideScalar(n), hits = [];
    for (let i = 0; i < n; i++) {
      this.rig.position.add(step); this.sync(vr);
      const list = vr ? this.form ? [[-.02, .16], [-this.rest * .5, .25], [-(this.rest - .3), .28]] : [[0, .14], [-(this.rest - .2), .2]] : [[-this.eye + .3, .29], [-this.eye * .5, .28], [-.06, .24]], base = vr ? this.head : V(this.rig.position.x, this.rig.position.y + this.eye, this.rig.position.z);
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
    const start = this.rig.position.clone(), f = this.form; if (f) {                           // monsters walk with the left stick
      const st = this.stick || V(), fw = V(0, 0, -1).applyQuaternion(this.hq).applyAxisAngle(UP, this.rig.rotation.y).setY(0).normalize(), w = V(-fw.z, 0, fw.x).multiplyScalar(st.x).addScaledVector(fw, st.y).multiplyScalar(this.pace(st.run ? 4.3 : 3.3)), a = 1 - Math.exp(-dt * 9); this.vel.x += (w.x - this.vel.x) * a; this.vel.z += (w.z - this.vel.z) * a; const hs = Math.hypot(this.vel.x, this.vel.z); if (hs > .3) { this.bob += hs * dt * 1.9; if (Math.floor(this.bob / Math.PI) !== this.sb) { this.sb = Math.floor(this.bob / Math.PI); G.step(.45); } }
    } this.vel.y -= G0 * dt;
    let hits = this.shift(this.vel.clone().multiplyScalar(dt).add(V()), true); this.ground = false;
    for (const n of hits) { const k = this.vel.dot(n); if (k < 0) this.vel.addScaledVector(n, -k); if (n.y > .7) this.ground = true; }
    if (this.ground && !f) { const f = Math.exp(-dt * 3.2); this.vel.x *= f; this.vel.z *= f; }
    const move = [V(), V()], cur = [V(), V()]; let any = false;
    this.hands.forEach((h, i) => {
      const q = input[i]; h.ok = q.ok; if (!q.ok) { h.touch = false; h.was = false; return; } h.local.copy(q.pos); h.q.copy(q.quat).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, this.rig.rotation.y)); h.grip = q.grip || q.trig; h.hold = q.grip; h.trig = q.trig; h.aim.copy(q.aim).premultiply(_y.setFromAxisAngle(UP, this.rig.rotation.y)); this.target(h, cur[i]); h.free = !!f || (!!h.tool && (q.trig || h.busy)); h.touch = false;
      if (h.free) { h.was = false; return; }
      const d = cur[i].clone().sub(h.last); d.y -= 2 * G0 * dt * dt; const s = this.sweep(h.last, d); if (s.hit) { if (h.was) move[i].subVectors(h.last, cur[i]); else { move[i].subVectors(s.p, cur[i]); G.slap(h, d.length() / dt, s.n); } this.vel.set(0, 0, 0); h.touch = true; any = true; h.n.copy(s.n); }
    });
    const [L, R] = this.hands, both = (L.touch || L.was) && (R.touch || R.was), mv = move[0].clone().add(move[1]); if (both) mv.multiplyScalar(.5);
    if (mv.lengthSq() > 0) { const m = mv.length(); if (m > .6) mv.multiplyScalar(.6 / m); this.shift(mv, true); }
    this.hands.forEach((h, i) => {
      if (!h.ok) return; this.target(h, cur[i]); if (h.free) { const s = this.sweep(h.last, cur[i].clone().sub(h.last), 1); if (s.p.distanceTo(cur[i]) > .35) this.out(h.last.copy(cur[i])); else h.last.copy(s.p); h.pos.copy(h.last); return; } // a working hand slides along walls and never pushes you
      const s = this.sweep(h.last, cur[i].clone().sub(h.last), both ? .03 : .03); if (s.hit) { h.last.copy(s.p); h.touch = true; h.n.copy(s.n); } else h.last.copy(cur[i]);
      if (h.touch && h.last.distanceTo(cur[i]) > .75 && (WD.los(this.head, cur[i]) || !WD.los(this.head, h.last))) { this.out(h.last.copy(cur[i])); h.touch = false; }
      h.pos.copy(h.last);
    });
    // throw: release speed comes from how fast you pushed yourself
    this.hist.push(this.rig.position.clone().sub(start).divideScalar(Math.max(dt, .004))); if (this.hist.length > 7) this.hist.shift();
    if (any) { const a = V(); this.hist.forEach(q => a.add(q)); a.divideScalar(this.hist.length); const s = a.length(); if (s > .4) this.vel.copy(a).multiplyScalar(Math.min(1.15 * s, 6.5) / s); }
    for (const h of this.hands) h.was = h.touch;
    this.sync(true); if (this.head.y < -2) { if (G.state === 'lobby') this.spawn(98, 16, 0, true); else this.spawn(3.6, 12.5, -Math.PI / 2, true); }
    const fwd = V(0, 0, -1).applyQuaternion(this.hq).applyAxisAngle(UP, this.rig.rotation.y), y = Math.atan2(-fwd.x, -fwd.z); this.hands.forEach((h, i) => { palmQ(i, h.q, h.hq); h.plant += ((h.touch && !h.tool ? 1 : 0) - h.plant) * (1 - Math.exp(-dt * 22)); if (h.plant > .02) plantQ(h.hq, h.n, h.plant, h.hq); }); this.solid(); this.draw(dt, this.by = this.turnBody(dt, y), y);
  }
  pace(v) { const H = this.G.hunt; return v * (this.form ? this.form.speed * (this.rage > 0 ? 1.55 : 1) * (H?.stun > 0 ? .3 : H?.fin?.busy ? .45 : 1) : 1); }
  // ---- nothing in your hands goes through a wall ----
  // fingers that would poke into a surface bend back along it
  flatten(h, len) {
    const F = _F.set(0, 0, 1).applyQuaternion(h.hq), s = WD.cast(h.pos, _B.copy(F).multiplyScalar(len), .012); if (!s) return; const n = s.n, room = Math.min(1, Math.max(0, s.t)), T = V().copy(F).addScaledVector(n, -F.dot(n)); if (T.lengthSq() < .02) { T.set(0, 1, 0).applyQuaternion(h.hq); T.addScaledVector(n, -T.dot(n)); } if (T.lengthSq() < 1e-4) return; T.normalize(); const into = Math.min(-F.dot(n) * room, .98); T.multiplyScalar(Math.sqrt(1 - into * into)).addScaledVector(n, -into); h.hq.premultiply(_y.setFromUnitVectors(F, T.normalize()));
    const k = WD.cast(h.pos, _B.copy(T).multiplyScalar(len), .008); if (k) h.pos.addScaledVector(k.n, len * (1 - k.t) * Math.abs(T.dot(k.n)) + .002);   // a corner: draw the hand back as well
  }
  // a tool slides along the wall with its far end; pushed straight at it, the hand is held back
  brace(pos, aq, len, r) {
    const F = V(0, 0, -1).applyQuaternion(aq), D = F.clone(), T = V(); let hit = false; for (let i = 0; i < 4; i++) { const s = WD.cast(pos, T.copy(D).multiplyScalar(len), r); if (!s) { if (hit) aq.premultiply(_y.setFromUnitVectors(F, D)); return hit; } hit = true; const over = (1 - s.t) * len * -D.dot(s.n); D.multiplyScalar(len).addScaledVector(s.n, over + .004).normalize(); if (D.dot(F) < .8) { const ax = V().crossVectors(F, D).normalize(); D.copy(F).applyAxisAngle(ax, .64); break; } }
    aq.premultiply(_y.setFromUnitVectors(F, D)); const s = WD.cast(pos, T.copy(D).multiplyScalar(len), r); if (s) { const c = T.copy(D).multiplyScalar(-(1 - s.t) * len - .003), k = WD.cast(pos, c, HAND); pos.addScaledVector(c, k ? k.t : 1); } return hit;
  }
  solid() {
    this.hands.forEach((h, i) => { if (!h.ok) return; if (h.tool) { const t = h.tool, d = { d: [.16, .035], mop: [.05, .05], soap: [.05, .03], cloth: [-.03, .03] }[t.k]; this.brace(h.pos, h.aim, t.len + d[0], d[1]); } else this.flatten(h, this.G.clean?.held?.[i] ? .05 : h.point ? .15 : h.grip && !this.form ? .06 : this.form ? .17 * this.form.scale : .135); });
  }
  // the body turns after the head, so you can look down at your waist without it sliding away
  turnBody(dt, y) { this.by ??= y; let d = Math.atan2(Math.sin(y - this.by), Math.cos(y - this.by)); const lim = .7; if (Math.abs(d) > lim) { this.by += d - Math.sign(d) * lim; d = Math.sign(d) * lim; } return this.by + d * (1 - Math.exp(-dt * (Math.hypot(this.vel.x, this.vel.z) > .8 ? 5 : 1.1))); }
  updateFlat(dt, k) {
    const quiet = k.quiet; this.eye = THREE.MathUtils.damp(this.eye || 1.62, quiet && k.crouch ? 1.05 : this.form ? this.form.eye : 1.62, 10, dt); const sp = this.pace(k.run ? 4.5 : quiet ? 1.15 : 2.7), f = V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), r = V(-f.z, 0, f.x), w = f.multiplyScalar(k.y).add(r.multiplyScalar(k.x)); const L = w.length(); if (L > 1) w.divideScalar(L); w.multiplyScalar(sp);
    const a = 1 - Math.exp(-dt * (this.ground ? 11 : 3)); this.vel.x += (w.x - this.vel.x) * a; this.vel.z += (w.z - this.vel.z) * a; this.vel.y -= 13 * dt; if (k.jump && this.ground) { this.vel.y = 5.3; this.ground = false; }
    const was = this.ground, vy = this.vel.y, hits = this.shift(this.vel.clone().multiplyScalar(dt), false); this.ground = false; for (const n of hits) { const q = this.vel.dot(n); if (q < 0) this.vel.addScaledVector(n, -q); if (n.y > .6) this.ground = true; } if (!was && this.ground && vy < -3) this.G.step(.9);
    const hs = Math.hypot(this.vel.x, this.vel.z); if (this.ground && hs > .3) { this.bob += hs * dt * 2.3; if (Math.floor(this.bob / Math.PI) !== this.sb) { this.sb = Math.floor(this.bob / Math.PI); this.G.step(k.run ? .8 : quiet ? .06 : .3); this.G.gore?.step(this.feet, this.yaw); } } this.moveNoise = this.ground && hs > .4 ? (k.run ? .85 : quiet ? .05 : .36) : 0;
    this.cam.position.set(0, this.eye + Math.sin(this.bob * 2) * .018, 0); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.rig.updateMatrixWorld(); this.feet.copy(this.rig.position); this.cam.getWorldPosition(this.head);
    const q = this.cam.quaternion, G = this.G, tool = this.reach && this.handQ ? G.clean.tools[1].kind : null, sw = this.swing = Math.max(0, (this.swing || 0) - dt * 2.6), fin = f?.id === '096' && G.hunt?.fin?.busy ? G.hunt.pull : null; this.hands.forEach((h, i) => {
      const s = h.s, b = Math.sin(this.bob + i * Math.PI), t = V(), e = 1 - Math.exp(-dt * 30), f = this.form; h.grip = false; h.kind = null; h.plant = 0; h.ok = true;
      h.hit = 0; if (fin) { t.copy(fin[i]); _F.set(-s * .5, .25, -1); _B.set(s * .5, .7, .4); h.grip = true; } else if (f) { const a = i ? sw : Math.max(0, sw - .25) * 1.3, hit = h.hit = Math.sin(Math.min(1, a) * Math.PI); t.set(s * (.25 - hit * .2), -.2 + b * .02 + hit * .16, -.46 - hit * .26); _F.set(-s * .25, .45 - hit * .9, -1); _B.set(s * .35, .8, .5); }
      else { t.set(s * .25, -.33 + b * .02, -.4 + Math.cos(this.bob + i * Math.PI) * .035); _F.set(-s * .18, .12, -1); _B.set(s * .75, .75, .1); }
      if (!fin) t.applyQuaternion(q).add(this.head); look(h.hq, _F.applyQuaternion(q), _B.applyQuaternion(q));
      if (i && this.reach) { t.copy(this.reach); h.grip = true; if (tool) { h.kind = tool; h.tq = this.handQ; } } if (!i && tool === 'mop' && this.hands[1].pos.distanceTo(this.head) < 1.2) { t.set(0, 0, -.34).applyQuaternion(this.handQ).add(this.reach); h.kind = tool; h.tq = this.handQ; }
      if (h.pos.distanceTo(this.head) > 2.6) h.pos.copy(t); const from = V(this.head.x, Math.min(t.y, this.head.y), this.head.z), s2 = fin ? null : WD.cast(from, _F.subVectors(t, from), .07); if (s2) t.copy(from).addScaledVector(_F, Math.max(.1, s2.t - .01)); h.pos.lerp(t, e); WD.resolve(h.pos, .045); if (!h.kind && !fin) this.flatten(h, h.grip ? .07 : f ? .17 * f.scale : .15); });
    this.draw(dt, this.yaw, this.yaw);
  }
  // hands the whole figure over to the skeleton: where the head is, which way the body faces, and what each hand is doing
  draw(dt, yaw, look) {
    this.at = (this.at || 0) - dt; if (this.at < 0) { this.at = .12; WD.probe(this.head, this.amb); } const vr = this.G.vr, b = this.bod, held = this.G.clean?.held; b.show(true);
    b.solve(dt, { head: this.head, yaw, self: this.form ? .1 : .035, floor: vr ? this.form ? Math.max(0, this.feet.y) : Math.min(this.feet.y, Math.max(0, this.ground ? this.feet.y : 0)) : this.feet.y, speed: Math.hypot(this.vel.x, this.vel.z), vel: this.vel, hands: this.hands.map((h, i) => h.ok ? { p: h.pos, q: h.hq, k: null, item: !!held?.[i], grip: h.grip && !h.point ? 1 : 0, trig: h.trig ? 1 : 0, point: h.point, hit: vr ? 0 : h.hit, up: vr && !!this.form, ...(h.tool ? { k: h.tool.k, q: h.aim } : h.kind ? { k: h.kind, q: h.tq } : {}) } : null) });
    for (const m of b.mats) m.userData.amb.value.lerp(this.amb, .15);
  }
}
