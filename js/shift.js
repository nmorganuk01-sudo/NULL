// Pay, chains, room grades, ranks, upgrades and the notes left by earlier cleaners.
import * as THREE from 'three';
import * as WD from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BASE = { web: 10, stain: 15, grime: 15, trash: 8, chair: 6 };
export const PERKS = {
  elbow: ['Elbow grease', 'Clean 20% faster.'], foam: ['Industrial soap', 'Soaped messes come off even faster.'], reach: ['Long handles', 'Reach 15% further with every tool.'], lamp: ['Brighter bulb', 'Your headlamp is 30% brighter.'],
  boots: ['Soft soles', 'You make 20% less noise.'], suit: ['Extra suit', 'One more spare suit on every floor.'], hazard: ['Hazard clause', 'Hazard pay goes up by half.'], steady: ['Steady hands', 'Chains last 3 seconds longer.'], fuse: ['Spare fuses', 'Power cuts end a quarter sooner.'] };
const MAX = 3, RANKS = [[0, 'Trainee'], [300, 'Mop hand'], [1000, 'Night cleaner'], [2500, 'Stain remover'], [5000, 'Bone collector'], [9000, 'Crime scene cleaner'], [15000, 'Hall warden'], [24000, 'Last one standing'], [36000, 'Part of the building']];
const COAT = [[1, 1, 1], [.5, 1.1, .8], [1.3, .5, .4], [.6, .7, 1.5], [1.4, 1.1, .4], [1.1, .4, 1.1], [.35, .35, .4], [1.5, .12, .08], [1.5, 1.45, 1.3]];
const NOTES = ['They said the last cleaner quit. Their lunch was still warm.', 'If you hear me calling from room 6, it is not me.', 'I have mopped this stain eleven times. It is my shoe size.', 'Do not count the doors. I counted eleven.', 'The elevator has never gone down.', 'It learned my name from my badge. Take yours off.', 'I hid in a locker. Something held the door shut for me.', 'Soap does not cover the smell. It makes them curious.', 'There is a hole in my suit. It was made from the inside.', 'They pay you in the hallway so that you will go back in.', 'I watched you clean this room last week. You do not remember.', 'There is no day shift.'];
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
export class Shift {
  constructor(G) {
    this.G = G; this.s = { career: 0, notes: [], best: {}, perks: {}, got: {} }; try { const q = JSON.parse(localStorage.getItem('janitor.save')); if (q && typeof q === 'object') for (const k in this.s) if (typeof q[k] === typeof this.s[k] && q[k] !== null) this.s[k] = q[k]; } catch { }
    this.pop = Array.from({ length: 8 }, () => { const c = document.createElement('canvas'); c.width = 384; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 900; G.scene.add(s); return { c, t, s, a: 0 }; }); this.pi = 0; this.fresh(1);
  }
  save() { try { localStorage.setItem('janitor.save', JSON.stringify(this.s)); } catch { } }
  lv(k) { return this.s.perks[k] || 0; }
  get rank() { let i = 0; while (RANKS[i + 1] && this.s.career >= RANKS[i + 1][0]) i++; return i; }
  rankName() { return RANKS[this.rank][1]; } next() { return RANKS[this.rank + 1]; } coat() { return COAT[this.rank]; }
  newRun() { this.s.perks = {}; this.s.got = {}; this.save(); }
  fresh(n) { this.floor = n; this.paid = 0; this.pocket = 0; this.chain = 0; this.left = 0; this.top = 0; this.time = {}; this.fell = {}; this.grade = {}; this.record = false; }
  span() { return (this.G.vr ? 14 : 9) + 3 * this.lv('steady'); } mult(n = this.chain) { return Math.min(4, 1 + Math.floor(n / 3) * .5); }
  cleaned(m) {                                                 // one mess done: the chain climbs, and working while afraid pays double
    const G = this.G, was = this.mult(); this.chain++; this.top = Math.max(this.top, this.chain); this.left = 1; const x = this.mult(), haz = (G.fear || 0) > .5, v = Math.round(BASE[m.k] * x * (haz ? 2 + .5 * this.lv('hazard') : 1) + (m.soap >= 1 ? 5 : 0)); this.pocket += v; G.snd.box(m.pos, this.chain); this.text(m.pos, '+' + money(v), haz ? 'hazard pay' : x > was ? 'x' + x + ' chain' : x > 1 ? 'x' + x : '', haz ? '#ff8a66' : '#e9d9a4'); if (x > was && G.vr) for (const h of G.player.hands) h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.35, 60);
  }
  mate(m) {                                                    // a teammate did one in the same room: you get base pay, and your chain is topped up
    if (this.G.room !== m.R || this.G.state !== 'play') return; const v = BASE[m.k]; this.pocket += v; if (this.chain) this.left = 1; this.text(m.pos, '+' + money(v), 'team pay', '#b9ad8c');
  }
  finish(R, n) { if (!this.time[R.i]) { this.grade[R.i] = ''; return ''; }
                                                  // a whole room done: graded on time, one grade lost for every death in it
    const t = (this.time[R.i] || 0) / (this.G.vr ? 1.7 : 1) / Math.max(1, n); let g = t < 4.5 ? 0 : t < 7 ? 1 : t < 11 ? 2 : 3; g = Math.min(3, g + (this.fell[R.i] || 0)); this.grade[R.i] = 'SABC'[g]; this.pocket += [60, 35, 15, 5][g]; this.G.snd.stamp({ x: R.cx, y: 1.5, z: R.cz }); return this.grade[R.i];
  }
  bank() {
    const v = this.pocket, r = this.rank, G = this.G; if (!v) return; this.pocket = 0; this.paid += v; this.s.career += v; const b = this.s.best[this.floor] || 0; if (this.paid > b) { this.record = b > 0; this.s.best[this.floor] = this.paid; } this.save(); G.snd.coin(); if (this.rank > r) { G.snd.chime(G.player.head); G.say(`Promoted to ${this.rankName().toLowerCase()}. Your duster and soap change colour.`, 5); this.dye(); } else if ((G.sayT || 0) < 1) G.say(money(v) + ' banked.', 2);
  }
  dye() { this.G.clean?.dye(this.coat()); }
  died(R) { const v = this.pocket; this.pocket = 0; this.chain = 0; if (R?.i) this.fell[R.i] = (this.fell[R.i] || 0) + 1; return v; }
  // ---- upgrades: pick one of three ----
  due() { const k = this.floor + '', h = this.floor + '.5', half = this.G.clean.left.slice(1).filter(l => !l.n).length >= 5; return !this.s.got[k] ? k : half && !this.s.got[h] ? h : null; }
  deal() { return Object.keys(PERKS).filter(k => this.lv(k) < MAX).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]); }
  take(k, key) { this.s.perks[k] = this.lv(k) + 1; this.s.got[key] = 1; this.save(); if (k === 'suit') this.G.suits++; }
  // ---- notes ----
  hide() {                                                     // one unread note somewhere on each floor
    this.note?.o.removeFromParent(); this.note = null; const L = NOTES.map((t, i) => i).filter(i => !this.s.notes.includes(i)); if (!L.length) return; const C = this.G.clean, R = WD.ROOMS[Math.random() * 10 | 0], o = C.glb('tools', 'paper'); let p = null; for (let i = 0; i < 200 && !p; i++) { const [x, z] = WD.at(R, 1 + Math.random() * 6, 2.5 + Math.random() * 4.8); if (WD.isNav(x, z) && C.list.every(m => m.R !== R || Math.hypot(m.pos.x - x, m.pos.z - z) > .8)) p = V(x, 0, z); } if (!p) return; o.children.forEach(c => { c.position.y = .03; c.scale.y = .25; }); o.scale.setScalar(1.35); o.position.copy(p); for (const m of o.userData.m) m.color.setRGB(1, .86, .5); WD.groups[R.i].add(o); this.note = { k: 'note', o, pos: o.position, R, r: .26, i: L[0], mats: o.userData.m };
  }
  read() { const n = this.note; if (!n) return; this.note = null; n.o.removeFromParent(); this.s.notes.push(n.i); this.pocket += 50; this.save(); this.G.snd.paper(n.pos); this.G.snd.whisper?.(n.pos); this.text(n.pos, `Note ${this.s.notes.length} of ${NOTES.length}`, '+$50', '#e9d9a4'); this.G.say('“' + NOTES[n.i] + '”', 7); this.noteT = 7; }
  text(p, a, b, col) { const q = this.pop[this.pi++ % 8], g = q.c.getContext('2d'); g.clearRect(0, 0, 384, 128); g.textAlign = 'center'; g.lineJoin = 'round'; for (const [t, y, f] of [[a, 56, 60], [b, 108, 40]]) if (t) { g.font = `700 ${f}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(t, 192, y); g.fillStyle = col; g.fillText(t, 192, y); } q.t.needsUpdate = true; const d = V().subVectors(p, this.G.player.head), l = Math.max(.01, d.length()); q.s.position.copy(this.G.player.head).addScaledVector(d, Math.min(1, 2.2 / l)); q.a = 1.5; q.s.visible = true; }
  tick(dt) {
    for (const q of this.pop) if (q.a > 0) { q.a -= dt; q.s.position.y += dt * .14; const k = q.s.position.distanceTo(this.G.player.head) * .2; q.s.scale.set(k * 1.5, k * .5, 1); q.s.material.opacity = Math.min(.92, q.a * 2); q.s.visible = q.a > 0; }
    const G = this.G, R = G.room; if (G.state !== 'play') return; if (R?.i) { if (G.clean.left[R.i].n) { this.time[R.i] = (this.time[R.i] || 0) + dt; if (this.chain && (this.left -= dt / this.span()) <= 0) { this.left = 0; this.chain = 0; } } } else if (this.pocket && R === WD.HALL) this.bank();
    const n = this.note; if (n) { for (const m of n.mats) m.userData.amb.value.copy(WD.probe(n.pos.clone().setY(1), m.userData.amb.value)).multiplyScalar(1.5); if (R === n.R && (this.ns = (this.ns || 0) - dt) < 0) { this.ns = 1.1; G.fx.shine(n.pos, 1, [1, .6, .3]); } }
  }
}
