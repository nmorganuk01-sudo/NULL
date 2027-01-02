// The floor: one long hallway, five rooms on each side, an elevator at the far end.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export const W = 54, H = 29, HH = 3.2, DOOR_H = 2.3;
export const HALL = { i: 0, n: 'Hallway', r: [2, 11, 47, 3], h: HH, wall: 'worn', floor: 'check', c: [.55, .2, .1] };
// [name, wall, floor, stripe, width, depth]. Odd rooms are on the left of the hallway and the next even room is opposite.
const LOOK = [['Office', 'plaster', 'check', [.2, .35, .5], 8, 8], ['Ward', 'tile', 'terra', [.2, .45, .4], 8, 9], ['Laboratory', 'tile', 'check', [.5, .5, .2], 6, 7], ['Workshop', 'wall', 'floor', [.6, .45, .08], 6, 8], ['Library', 'worn', 'wood', [.35, .15, .1], 10, 10],
  ['Canteen', 'tile', 'check', [.6, .3, .1], 10, 13], ['Lounge', 'worn', 'wood', [.4, .12, .12], 8, 7], ['Archive', 'plaster', 'floor', [.25, .3, .35], 8, 10], ['Classroom', 'plaster', 'wood', [.15, .35, .25], 10, 9], ['Store room', 'wall', 'floor', [.5, .3, .1], 10, 8]];
// Three floor plans. Rooms are [look, first column, width, depth, door row]; halls are extra pieces of hallway; lamps are [x, z, brightness, turned].
export const MAPS = [
  { n: 'Site-19', d: 'The long corridor', rooms: [[0, 3, 8, 8], [1, 3, 8, 9], [2, 12, 6, 7], [3, 12, 6, 8], [4, 19, 10, 10], [5, 19, 10, 13], [6, 30, 8, 7], [7, 30, 8, 10], [8, 39, 10, 9], [9, 39, 10, 8]], halls: [], lamps: [.9, .25, .8, 0, .7, .15, .9].map((on, k) => [5 + 6.6 * k, 12.5, on, 1]), c: [1, .88, .68], wall: 'worn', floor: 'check', fog: [0x050607, .02], em: [3, 11, 20, 29, 39, 48] },
  { n: 'Flooded tunnels', d: 'Loops behind the rooms', rooms: [[3, 3, 8, 7], [9, 3, 8, 10], [7, 12, 8, 7], [5, 12, 8, 10], [2, 24, 6, 7], [0, 24, 6, 9], [1, 31, 6, 7], [4, 31, 6, 9], [6, 38, 6, 7], [8, 38, 6, 9]], halls: [[21, 2, 2, 9], [45, 2, 2, 9], [21, 0, 26, 2], [21, 14, 2, 11], [45, 14, 2, 11], [21, 25, 26, 2]], lamps: [[5, 12.5, .8, 1], [13, 12.5, .3, 1], [22, 12.5, .9, 1], [30, 12.5, 0, 1], [38, 12.5, .65, 1], [46, 12.5, .85, 1], [25, 1, .8, 1], [34.5, 1, .2, 1], [43, 1, .75, 1], [25, 26, .75, 1], [34.5, 26, .85, 1], [43, 26, .15, 1], [22, 6, .25, 0], [46, 20, .3, 0]], c: [.62, 1, .7], wall: 'wall', floor: 'floor', fog: [0x04100b, .042], water: 1, looks: ['wall', 'floor'], em: [3, 11, 20, 29, 39, 48] },
  { n: 'Ward 13', d: 'The abandoned hospital', rooms: [[1, 3, 8, 8], [0, 3, 8, 9], [2, 12, 6, 9], [3, 12, 6, 8], [6, 21, 10, 7, 7], [5, 21, 10, 10, 17], [7, 33, 6, 9], [9, 33, 6, 9], [4, 40, 8, 10], [8, 40, 8, 10]], halls: [[20, 8, 12, 9, 4.6]], lamps: [[5, 12.5, .9, 1], [12, 12.5, .35, 1], [18, 12.5, .15, 1], [34.5, 12.5, .25, 1], [41, 12.5, .8, 1], [47, 12.5, .5, 1], [23, 10.3, .9, 1, 4.48], [29, 10.3, .2, 1, 4.48], [23, 14.7, .1, 1, 4.48], [29, 14.7, .95, 1, 4.48]], c: [.72, .9, 1], wall: 'tile', floor: 'check', fog: [0x05080b, .024], looks: ['tile', 'terra'], em: [3, 11, 19.5, 32.5, 39, 48] }];
export const CAB = { i: 0, n: 'Elevator', r: [50, 11, 3, 3], h: 2.6, wall: 'metal', floor: 'floor', c: [.3, .3, .3] };
const DOORW = { i: 0, n: '', h: DOOR_H, wall: 'metal', floor: 'floor', c: [.3, .3, .3] }, EXTRA = [];
export let map = 0;
export const ROOMS = LOOK.map((_, i) => ({ i: i + 1, door: { x: 0, z: 0 } })), cells = new Array(W * H).fill(null); let gaps = [];
const fill = (r, v) => { for (let z = r[1]; z < r[1] + r[3]; z++) for (let x = r[0]; x < r[0] + r[2]; x++) cells[z * W + x] = v; };
function plan(m) {
  map = m; const P = MAPS[m]; HALL.wall = P.wall; HALL.floor = P.floor; HALL.c = [[.55, .2, .1], [.1, .34, .2], [.12, .42, .46]][m];
  P.rooms.forEach(([k, x0, w, d, row], i) => { const south = !!(i & 1), [n, wall, floor, c] = LOOK[k], b = row ?? (south ? 14 : 10), z0 = south ? b + 1 : b - d, R = ROOMS[i]; Object.assign(R, { k, n, wall: m && i % 3 !== 1 ? P.looks[0] : wall, floor: m && i % 4 === 2 ? P.looks[1] : floor, c, h: HH, south, x0, z0, w, d, off: 0, r: [x0, z0, w, d], cx: x0 + w / 2, cz: z0 + d / 2 }); R.door.x = x0 + w / 2; R.door.z = b + .5; });
  cells.fill(null); EXTRA.length = 0; for (const [x, z, w, d, h] of P.halls) EXTRA.push({ ...HALL, h: h || HH, r: [x, z, w, d] }); [HALL, ...EXTRA, CAB, ...ROOMS].forEach(r => fill(r.r, r)); gaps = [...ROOMS.map(R => [R.door.x - 1, R.door.z - .5, 2, 1]), [49, 11, 1, 3]]; gaps.forEach(d => fill(d, DOORW));
}
plan(0);
export const cellAt = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? null : cells[(z | 0) * W + (x | 0)];
// the VR lobby is a separate room far to the east, lit by its own lamps
export const LB = { x0: 90, x1: 106, z0: 5, z1: 21, h: 5.2, lamps: [[94, 5.05, 8.6], [102, 5.05, 8.6], [98, 5.05, 13], [94, 5.05, 17.6], [102, 5.05, 17.6]] };
export function lobbyLight(p, n) { const c = [1, .87, .68], o = [.03, .03, .034]; let s = 0; for (const [x, y, z] of LB.lamps) { const dx = x - p.x, dy = y - p.y, dz = z - p.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1; s += 21 / (d2 + 3) * ((n ? Math.max(0, (dx * n.x + dy * n.y + dz * n.z) / d) : .55) + .17); } return o.map((v, i) => v + s * c[i]); }
export const roomAt = p => cellAt(p.x, p.z);
// Room-local spot. u runs along the door wall and v away from it, both 0-8 whatever the size of the room: places near a wall keep their distance to it and the middle stretches. Returns [x, z, turn].
const fold = (q, L, a) => q < a ? q : q > 8 - a ? L - 8 + q : a + (q - a) / (8 - 2 * a) * (L - 2 * a), put2 = (R, u, v) => R.south ? [R.x0 + R.w - u, R.z0 + v, Math.PI] : [R.x0 + u, R.z0 + R.d - v, 0];
// shuffle that gives the same order in every browser for the same random numbers
export const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const at = (R, u, v) => put2(R, fold(u, R.w, 2.35), fold(v, R.d, 2));
const atF = (R, u, v) => put2(R, fold(u, R.w, 2.35), v > 6.9 ? R.d - 8 + v : (R.d < 8 && v > 5.4 ? v - .9 : v) + (R.off || 0));   // furniture keeps its spacing

// ---------- collision ----------
export const boxes = [], props = []; let mine = false;   // mine: these belong to the floor plan and go when it changes
export const addCol = (x0, y0, z0, x1, y1, z1, prop) => { const b = [x0, y0, z0, x1, y1, z1]; b.map = mine; boxes.push(b); if (prop) props.push(b); return b; };
export const dropCol = b => { for (const L of [boxes, props]) { const i = L.indexOf(b); if (i >= 0) L.splice(i, 1); } };
addCol(-20, -2, -20, W + 20, 0, H + 20); addCol(-20, 0, -20, W + 20, 8, 0); addCol(-20, 0, H, W + 20, 8, H + 20); addCol(-20, 0, -20, 0, 8, H + 20); addCol(W, 0, -20, W + 20, 8, H + 20);
function walls() {
  for (const L of [boxes, props]) { let n = 0; for (const b of L) if (!b.map) L[n++] = b; L.length = n; } mine = true;
  for (let z = 0; z < H; z++) for (let x = 0; x < W;) { if (cells[z * W + x]) { x++; continue; } let e = x; while (e < W && !cells[z * W + e]) e++; addCol(x, 0, z, e, 8, z + 1); x = e; }
  for (let z = 0; z < H; z++) for (let x = 0; x < W;) { const c = cells[z * W + x]; if (!c) { x++; continue; } let e = x; while (e < W && cells[z * W + e]?.h === c.h) e++; addCol(x, c.h, z, e, 8, z + 1); x = e; } mine = false;
}
walls();

// Room doors slide up; the elevator has two leaves that part.
export const doors = ROOMS.map(R => ({ R, x: R.door.x, z: R.door.z, open: 0, b: addCol(R.door.x - 1, 0, R.door.z - .1, R.door.x + 1, DOOR_H, R.door.z + .1) }));
export const lift = { open: 0, x: 49.5, z: 12.5, b: addCol(49.4, 0, 11, 49.6, DOOR_H, 14) };
export function setDoor(d, o) { d.open = o; const up = o > .5 && !d.lock; d.b[1] = up ? 20 : 0; d.b[4] = up ? 21 : DOOR_H; if (d.mesh) d.mesh.position.y = o * (DOOR_H - .1); if (d.leaf) d.leaf.forEach((m, i) => { m.position.z = 12.5 + (i ? .75 : -.75) * (1 + o * .96); }); }

// Segment (sphere of radius r) against boxes: nearest hit {t, n} or null.
const _n = new THREE.Vector3();
export function cast(p, d, r = 0, skip) {
  let best = 1, hit = false;
  for (const b of boxes) {
    if (b === skip) continue;
    let t0 = -Infinity, t1 = Infinity, ax = 0, sg = 0, ok = true;
    for (let a = 0; a < 3; a++) {
      const o = a === 0 ? p.x : a === 1 ? p.y : p.z, v = a === 0 ? d.x : a === 1 ? d.y : d.z, lo = b[a] - r, hi = b[a + 3] + r;
      if (Math.abs(v) < 1e-9) { if (o <= lo || o >= hi) { ok = false; break; } continue; }
      let a0 = (lo - o) / v, a1 = (hi - o) / v, s = -1;
      if (a0 > a1) { const q = a0; a0 = a1; a1 = q; s = 1; }
      if (a0 > t0) { t0 = a0; ax = a; sg = s; }
      if (a1 < t1) t1 = a1;
      if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 >= -1e-4 && t0 < best) { best = Math.max(0, t0); hit = true; _n.set(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0); }
  }
  return hit ? { t: best, n: _n.clone() } : null;
}
const _d = new THREE.Vector3();
export const los = (a, b) => !cast(a, _d.subVectors(b, a), 0);
// Push a sphere out of the world. Calls onHit(nx,ny,nz) for each contact.
export function resolve(c, r, onHit) {
  for (let it = 0; it < 3; it++) {
    let any = false;
    for (const b of boxes) {
      if (c.x + r <= b[0] || c.x - r >= b[3] || c.y + r <= b[1] || c.y - r >= b[4] || c.z + r <= b[2] || c.z - r >= b[5]) continue;
      const qx = Math.min(Math.max(c.x, b[0]), b[3]), qy = Math.min(Math.max(c.y, b[1]), b[4]), qz = Math.min(Math.max(c.z, b[2]), b[5]);
      let dx = c.x - qx, dy = c.y - qy, dz = c.z - qz; const l = Math.hypot(dx, dy, dz);
      if (l >= r) continue;
      if (l > 1e-6) { const k = (r - l) / l; c.x += dx * k; c.y += dy * k; c.z += dz * k; onHit && onHit(dx / l, dy / l, dz / l); }
      else {
        const o = [c.x - b[0], c.y - b[1], c.z - b[2], b[3] - c.x, b[4] - c.y, b[5] - c.z]; let m = 0; for (let i = 1; i < 6; i++) if (o[i] < o[m]) m = i;
        const s = m < 3 ? -1 : 1, a = m % 3, k = (o[m] + r) * s; if (a === 0) c.x += k; else if (a === 1) c.y += k; else c.z += k;
        onHit && onHit(a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0);
      }
      any = true;
    }
    if (!any) break;
  }
}

// ---------- navigation ----------
const nav = new Uint8Array(W * H);
export function buildNav() {
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    let ok = !!cells[z * W + x];
    if (ok) for (const b of props) if (b[1] < 1.7 && b[4] > .15 && b[0] < x + .78 && b[3] > x + .22 && b[2] < z + .78 && b[5] > z + .22) { ok = false; break; }
    nav[z * W + x] = ok ? 1 : 0;
  }
  fields.clear();
}
export function freeNear(x, z) {
  let best = null, bd = 1e9;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (nav[j * W + i]) { const d = (i + .5 - x) ** 2 + (j + .5 - z) ** 2; if (d < bd) { bd = d; best = [i, j]; } }
  return best;
}
const fields = new Map();
function field(x, z) {
  const t = freeNear(x, z), key = t[1] * W + t[0]; let f = fields.get(key); if (f) return f;
  f = new Uint16Array(W * H).fill(65535); f[key] = 0; const q = [key];
  for (let i = 0; i < q.length; i++) { const k = q[i]; for (const o of [1, -1, W, -W]) { const n = k + o; if (nav[n] && f[n] === 65535) { f[n] = f[k] + 1; q.push(n); } } }
  if (fields.size > 300) fields.clear(); fields.set(key, f); return f;
}
// Next point to walk to from (x,z) toward (tx,tz).
export function nextStep(x, z, tx, tz, out) {
  const f = field(tx, tz); let i = Math.floor(x), j = Math.floor(z);
  if (!nav[j * W + i]) { const n = freeNear(x, z); return out.set(n[0] + .5, 0, n[1] + .5); }
  let bi = i, bj = j, b = f[j * W + i]; if (b === 0) return out.set(tx, 0, tz);
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    if (!di && !dj) continue; const k = (j + dj) * W + i + di; if (!nav[k]) continue;
    if (di && dj && (!nav[j * W + i + di] || !nav[(j + dj) * W + i])) continue;
    const c = f[k] + (di && dj ? -.01 : 0); if (c < b) { b = c; bi = i + di; bj = j + dj; }
  }
  return out.set(bi + .5, 0, bj + .5);
}
export const isNav = (x, z) => !!nav[(z | 0) * W + (x | 0)];


// ---------- lighting ----------
// Lamp light per vertex comes from Blender (assets/light.bin). light() is the rough fallback used if that file does not match.
export const lamps = [], emerg = [];
const tone = [[1, .9, .72], [.8, 1, .9], [.84, .96, 1], [1, .84, .62], [1, .74, .48]];
function lights() {
  lamps.length = emerg.length = 0; const P = MAPS[map]; for (const [x, z, on, rot, y] of P.lamps) lamps.push({ x, y: (y || HH) - .12, z, on, rot, c: P.c, s: 0 }); lamps.push({ x: 51.5, y: 2.5, z: 12.5, on: .8, rot: 0, c: [.95, 1, .9], s: 0 });
  ROOMS.forEach((R, i) => { const L = (u, v, on, rot = 1) => { const [x, z] = at(R, u, v); lamps.push({ x, y: HH - .12, z, on, rot, c: tone[R.k % 5], s: R.i }); }; if (R.w * R.d > 95) { L(2.6, 2.6, .8); L(5.4, 2.6, 0); L(5.4, 5.4, .7); L(2.6, 5.4, .2); if (R.d > 11) L(4, 6.9, 0); } else { L(4, 3.4, .95); L([1.8, 6.2, 2, 6, 1.8][i % 5], 6.3, i % 3 ? 0 : .3, 0); } });
  for (const x of P.em) emerg.push({ x, y: 2.75, z: 11.15, s: 0 }); if (map === 1) for (const x of [27, 40]) for (const z of [.15, 25.15]) emerg.push({ x, y: 2.75, z, s: 0 }); ROOMS.forEach(R => { const [x, z] = at(R, 7.2, .18); emerg.push({ x, y: 2.75, z, s: R.i }); if (R.w * R.d > 95) { const [a, b] = at(R, 1, 7.82); emerg.push({ x: a, y: 2.75, z: b, s: R.i }); } });
}
lights();
export function light(p, n) { const o = [.02, .02, .022, .02]; const go = (l, pow, c, em) => { const a = cellAt(p.x, p.z), b = cellAt(l.x, l.z); if (a && b && a.i !== b.i) return; const dx = l.x - p.x, dy = l.y - p.y, dz = l.z - p.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), v = pow / (d2 + .5) * ((n ? Math.max(0, (dx * n.x + dy * n.y + dz * n.z) / d) : .55) + .15); if (em) o[3] += v; else for (let i = 0; i < 3; i++) o[i] += v * c[i]; }; for (const l of lamps) if (l.on) go(l, 2.4 * l.on, l.c); for (const e of emerg) go(e, 1, 0, 1); return o; }

// ---------- materials ----------
export const DIM = .43;
export const power = Array.from({ length: 12 }, () => ({ value: 1 })), red = Array.from({ length: 12 }, () => ({ value: 0 })), tint = { value: new THREE.Color(1, 1, 1) };
export function lit(m, dyn, s = 0) {          // adds baked light (static) or a light probe (moving) to a standard material
  if (dyn) m.userData.amb = { value: new THREE.Color(.1, .1, .1) };
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (q, r) => {
    old && old.call(m, q, r);
    if (dyn) q.uniforms.uAmb = m.userData.amb; else { q.uniforms.uP = power[s]; q.uniforms.uE = red[s]; q.uniforms.uT = tint; }
    if (!dyn) q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bake; varying vec4 vBk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk=vec4(bake*bake*4.);');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\n' + (dyn ? 'uniform vec3 uAmb;' : 'uniform float uP,uE; uniform vec3 uT; varying vec4 vBk;'))
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      vec3 bl = ${dyn ? 'uAmb*(.62+.48*dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))' : 'vBk.rgb*uP*uT*.43+vec3(1.,.09,.05)*vBk.a*uE+vec3(.002,.0028,.004)'};
      radiance *= min(1.8, dot(bl,vec3(.4))*2.4); iblIrradiance = vec3(0.);
      reflectedLight.indirectDiffuse += bl*diffuseColor.rgb*mix(1.,.55,metalnessFactor)*mix(.4,1.,pow(saturate(dot(normal,nonPerturbedNormal)),5.));`);
  };
  const ck = m.userData.key || ''; m.customProgramCacheKey = () => (dyn ? 'dyn' : 'bake') + ck; return m;
}
const grid = new Float32Array(W * H * 4);
export function probe(p, color) {
  if (p.x > 80) { const v = lobbyLight(p); return color.setRGB(v[0] * DIM, v[1] * DIM, v[2] * DIM); }
  const c = cellAt(p.x, p.z); if (!c) return color.setRGB(.01, .01, .012); const s = c.i, P = power[s].value * DIM, E = red[s].value, fx = p.x - .5, fz = p.z - .5, x0 = Math.floor(fx), z0 = Math.floor(fz); let r = 0, g = 0, b = 0, e = 0, w = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const q = cellAt(x0 + i, z0 + j); if (!q || q.i !== s) continue; const k = (i ? fx - x0 : 1 - fx + x0) * (j ? fz - z0 : 1 - fz + z0) + .001, o = ((z0 + j) * W + x0 + i) * 4; r += grid[o] * k; g += grid[o + 1] * k; b += grid[o + 2] * k; e += grid[o + 3] * k; w += k; }
  if (!w) return color.setRGB(.01, .01, .012); w = 1 / w; const T = tint.value; return color.setRGB(r * w * P * T.r + e * w * E + .003, g * w * P * T.g + e * w * E * .09 + .004, b * w * P * T.b + e * w * E * .05 + .005);
}

// ---------- mesh building ----------
const bag = new Map(), mats = {}; let sec = 0;
function put(mat, g, m, t = [1, 1, 1]) {
  g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (m) g.applyMatrix4(m); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(t, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const key = sec + '|' + mat; if (!bag.has(key)) bag.set(key, []); bag.get(key).push(g); return g;
}
const quads = new Map();
function quad(mat, p, u, v, n, uv, t) {
  const key = sec + '|' + mat; let q = quads.get(key); if (!q) quads.set(key, q = { p: [], n: [], t: [], c: [] });
  const P = [p, [p[0] + u[0], p[1] + u[1], p[2] + u[2]], [p[0] + u[0] + v[0], p[1] + u[1] + v[1], p[2] + u[2] + v[2]], [p[0] + v[0], p[1] + v[1], p[2] + v[2]]];
  const ccw = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0;
  for (const i of ccw ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { q.p.push(...P[i]); q.n.push(...n); q.t.push(...uv(P[i])); q.c.push(...t); }
}
export function box(mat, x, y, z, w, h, d, o = {}) {
  const s = v => Math.max(1, Math.ceil(v / .5)), g = new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, k = o.uv || .5;
  for (let i = 0; i < P.count; i++) { const nx = Math.abs(N.getX(i)) > .5, ny = Math.abs(N.getY(i)) > .5; T.setXY(i, (nx ? P.getZ(i) : P.getX(i)) * k + x * .37, (ny ? P.getZ(i) : P.getY(i)) * k + z * .21); }
  put(mat, g, new THREE.Matrix4().makeTranslation(x, y + h / 2, z), o.tint); if (o.col !== false) addCol(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, true);
}
function pipe(mat, x0, y0, z0, x1, y1, z1, r, o = {}) {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, 12, Math.ceil(L / .5)), T = g.attributes.uv; for (let i = 0; i < T.count; i++) T.setXY(i, T.getX(i) * r * 6, T.getY(i) * L * .6);
  put(mat, g, new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), o.tint);
  if (o.col) addCol(Math.min(x0, x1) - r, Math.min(y0, y1) - (y0 === y1 ? r : 0), Math.min(z0, z1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + (y0 === y1 ? r : 0), Math.max(z0, z1) + r, true);
}
export let MODELS = {};
function model(name, x, y, z, ry = 0, o = {}) {
  const s = o.s || 1, g = MODELS[name], m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)), bb = new THREE.Box3(); g.updateMatrixWorld(true);
  let k = 0; g.traverse(c => { if (!c.isMesh) return; const key = name + '#' + k++; mats[key] ??= { glb: c.material }; const q = put(key, c.geometry, m.clone().multiply(c.matrixWorld)); q.computeBoundingBox(); bb.union(q.boundingBox); });
  if (o.col !== false) addCol(bb.min.x, Math.max(0, bb.min.y), bb.min.z, bb.max.x, bb.max.y, bb.max.z, true); return bb;
}
export const fromGlb = (m, o = {}) => new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale.clone(), roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, metalness: m.metalness, roughness: m.roughness, alphaTest: m.transparent ? .4 : 0, side: m.side, ...o });

export function label(lines, { w = 512, h = 160, bg = '#d9d4c4', fg = '#15171a', bar, size = 64 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (bar) { g.fillStyle = bar; g.fillRect(0, 0, w, 22); }
  g.globalAlpha = .1; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#000' : '#5b4320'; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 14, Math.random() * 3); } g.globalAlpha = 1;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { const s = l[1] || size; g.font = `700 ${s}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.fillText(l[0], w / 2, (l[2] ?? (i + .5) / lines.length) * h, w - 30); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const glow = { lamp: [], shaft: [], red: null };
// swaps the floor plan: everything that belongs to the old one is thrown away first
export function setMap(m, scene, tex, baked) {
  if (m !== map) { plan(m); walls(); lights(); doors.forEach(d => { d.x = d.R.door.x; d.z = d.R.door.z; const b = d.b; b[0] = d.x - 1; b[3] = d.x + 1; b[2] = d.z - .1; b[5] = d.z + .1; if (d.mesh) d.mesh.position.set(d.x, 0, d.z); d.pc = null; }); }
  for (const g of groups) for (const o of [...g.children]) if (o.userData.w) { o.removeFromParent(); o.geometry.dispose(); if (o.material !== glow.red) o.material.dispose(); } glow.lamp.length = glow.shaft.length = 0; return buildWorld(scene, tex, MODELS, baked);
}
export function buildWorld(scene, tex, models, baked) {
  MODELS = models; mine = true; group(scene, 0); const P = Math.PI, std = (k, o = {}) => ({ k, o });
  Object.assign(mats, { wall: std('wall'), worn: std('worn'), plaster: std('plaster'), tile: std('tile', { roughness: .7 }), floor: std('floor', { roughness: .75, envMapIntensity: .3 }), check: std('check', { roughness: .7, envMapIntensity: .35 }), wood: std('wood', { roughness: .8, envMapIntensity: .35 }), terra: std('terra', { roughness: .8, envMapIntensity: .2 }), metal: std('metal', { metalness: .55 }), rust: std('rust', { metalness: .4 }), flat: { o: { roughness: .6 } }, steel: { o: { roughness: .35, metalness: .8 } } });
  const uvS = { wall: .4, worn: .36, plaster: .4, tile: .55, floor: .35, check: .35, metal: .5, wood: .42, terra: .6 }, ft = { check: [.5, .52, .52], floor: [.95, .93, .9], wood: [.42, .34, .28], terra: [.62, .66, .66] }, S = 1 / 3;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const c = cells[z * W + x]; if (!c) continue; sec = c.i;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const k = uvS[c.floor]; quad(c.floor, [x + i * S, 0, z + j * S], [S, 0, 0], [0, 0, S], [0, 1, 0], p => [p[0] * k, p[2] * k], ft[c.floor]); quad(c === CAB ? 'steel' : 'plaster', [x + i * S, c.h, z + j * S], [S, 0, 0], [0, 0, S], [0, -1, 0], p => [p[0] * .4, p[2] * .4], c === CAB ? [.3, .31, .32] : [.5, .5, .47]); }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = cellAt(x + dx, z + dz), from = n ? n.h : 0; if (from >= c.h) continue; const ys = [0, .33, .7, 1.08, 1.18, 1.5, 1.9, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1, 4.6].filter(y => y >= from && y <= c.h); if (ys[0] !== from) ys.unshift(from); if (ys[ys.length - 1] !== c.h) ys.push(c.h);
      for (let q = 0; q < ys.length - 1; q++) for (let i = 0; i < 3; i++) { const y0 = ys[q], y1 = ys[q + 1], px = dx ? x + (dx > 0 ? 1 : 0) : x + i * S, pz = dz ? z + (dz > 0 ? 1 : 0) : z + i * S, k = uvS[c.wall], stripe = y0 === 1.08, low = y1 <= 1.08, T = c === DOORW ? [.55, .55, .55] : c === CAB ? [1.5, 1.35, 1.1] : stripe ? c.c : low ? (c.wall === 'tile' ? c.c.map(v => .35 + v * .8) : c.i === 0 ? (map === 2 ? [.5, .78, .76] : map === 1 ? [.34, .42, .36] : [.42, .5, .46]) : [.55, .55, .52]) : [.92, .9, .85];
        quad(stripe && c !== DOORW && c !== CAB ? 'plaster' : c.wall, [px, y0, pz], dx ? [0, 0, S] : [S, 0, 0], [0, y1 - y0, 0], [-dx, 0, -dz], p => [(dx ? p[2] : p[0]) * k, p[1] * k], T); }
    }
  }
  sec = 0; const yel = [.5, .36, .03], blk = [.05, .05, .05], st = [.16, .17, .18], M = model;
  for (const R of ROOMS) { const { x, z } = R.door; for (const s of [-1, 1]) box('flat', x + s, 0, z, .1, DOOR_H, 1.1, { tint: [.13, .14, .14] }); box('flat', x, DOOR_H - .08, z, 2, .08, 1.1, { tint: [.13, .14, .14], col: false }); for (const k of [-1, 1]) for (let i = 0; i < 8; i++) box('flat', x - .875 + i * .25, .002, z + k * .47, .25, .004, .08, { col: false, tint: i % 2 ? yel : blk }); }
  if (map === 0) {
  // skirting, rails and pipes along the hallway
  for (const s of [0, 1]) { const z = s ? 13.97 : 11.03; let b = 2; for (const e of [...ROOMS.filter(R => R.south === !!s).map(R => R.door.x), 49.95]) { const q = Math.min(48.95, e - 1.05); box('flat', (b + q) / 2, 0, z, q - b, .12, .05, { col: false, tint: [.1, .09, .08] }); box('steel', (b + q) / 2, .92, s ? 13.9 : 11.1, q - b - .3, .05, .05, { col: false, tint: [.35, .33, .3] }); b = e + 1.05; } }
  for (const [y, z, r, m] of [[2.92, 11.24, .09, 'rust'], [2.72, 11.16, .045, 'metal'], [2.95, 13.74, .11, 'metal']]) pipe(m, 2, y, z, 49, y, z, r, { col: true });
  M('industrial_storage_cart', 3.2, 0, 11.6, 0, { s: .72 }); M('multi_cleaner_5_litre', 3, .99, 11.6, .4, { col: false }); M('bleach_bottle', 3.35, .99, 11.62, 1, { col: false }); M('all_purpose_cleaner', 3.5, .99, 11.5, .2, { col: false }); M('wooden_bucket_02', 2.5, 0, 13.3, .3); M('WetFloorSign_01', 20.3, 0, 13.3, 1.2); M('plastic_broom', 2.35, .05, 12.55, P / 2, { col: false }); M('dustpan', 2.6, 0, 12.1, .6, { col: false });
  M('korean_fire_extinguisher_01', 11.5, 0, 13.6, P); M('trashbag', 29.4, 0, 11.5, 1); M('trashbag', 29.9, 0, 11.55, 2.6); M('cardboard_box_01', 38.4, 0, 13.5, .5); M('cardboard_box_01', 38.45, .33, 13.5, 1.1); M('painted_wooden_chair_01', 20.4, 0, 11.45, 0); M('fire_alarm', 11.5, 1.6, 11.03, 0, { col: false }); M('fire_alarm', 38.5, 1.6, 11.03, 0, { col: false }); M('wall_clock', 20.5, 2.25, 11.03, 0, { col: false, s: 1.4 }); M('security_camera_01', 47.9, 2.55, 11.35, -P / 2 - .5, { col: false });
  } else {
    // skirting along every stretch of hallway wall
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const c = cells[z * W + x]; if (!c || c.i || c === DOORW || c === CAB) continue; for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const solid = (a, b) => { const q = cellAt(a, b); return q && !q.i && q !== DOORW && q !== CAB && !cellAt(a + dx, b + dz); }; if (!solid(x, z) || (dx ? solid(x, z - 1) : solid(x - 1, z))) continue; let n = 1; while (dx ? solid(x, z + n) : solid(x + n, z)) n++; const X = dx ? x + (dx > 0 ? .97 : .03) : x + n / 2, Z = dz ? z + (dz > 0 ? .97 : .03) : z + n / 2; box('flat', X, 0, Z, dx ? .05 : n, .12, dx ? n : .05, { col: false, tint: map === 2 ? [.3, .36, .36] : [.07, .08, .07] }); if (map === 2 && n > 1) box('steel', X - dx * .07, .92, Z - dz * .07, dx ? .05 : n - .3, .05, dx ? n - .3 : .05, { col: false, tint: [.5, .52, .52] }); } }
    if (map === 1) {
      for (const [y, z, r, m] of [[2.92, 11.24, .09, 'rust'], [2.66, 11.2, .07, 'rust'], [2.95, 13.74, .13, 'metal']]) pipe(m, 2, y, z, 49, y, z, r, { col: true }); for (const z of [.2, 26.8]) { pipe('rust', 21, 2.85, z, 47, 2.85, z, .12, { col: true }); pipe('rust', 21, .32, z, 47, .32, z, .09); } for (const [x, a, b] of [[21.2, 2, 11], [46.8, 2, 11], [21.2, 14, 25], [46.8, 14, 25]]) pipe('metal', x, 2.9, a, x, 2.9, b, .1, { col: true }); for (const x of [26, 33, 40]) for (const z of [.2, 26.8]) pipe('rust', x, 0, z, x, 3.2, z, .06);
      M('Barrel_01', 2.6, 0, 11.5, 0); M('Barrel_01', 2.5, 0, 13.45, 1); M('WetFloorSign_01', 11.5, 0, 13.3, .6); M('wooden_crate_02', 20.4, 0, 11.5, .1); M('wooden_crate_02', 20.4, .46, 11.5, .3); M('trashbag', 30.5, 0, 11.5, 1); M('Barrel_01', 37.5, 0, 13.5, 2); M('portable_generator', 47.9, 0, 11.6, 0, { s: 1.1 }); M('cardboard_box_01', 30.4, 0, 13.5, .4); M('wooden_crate_02', 27.5, 0, 1.5, .2); M('Barrel_01', 36.5, 0, 1.5, 0); M('Barrel_01', 37.1, 0, 1.55, 1); M('worn_metal_rack', 41.5, 0, 25.4, 0); M('trashbag', 31, 0, 26.5, 1); M('wooden_crate_02', 24.5, 0, 25.5, .7); M('old_bed_frame', 38, 0, 25.6, Math.PI / 2); M('fire_alarm', 11.5, 1.6, 11.03, 0, { col: false }); M('security_camera_01', 47.9, 2.55, 11.35, -P / 2 - .5, { col: false });
    } else {
      M('vintage_day_bed', 9.5, 0, 11.55, 0); M('old_bed_frame', 12, 0, 13.3, P / 2); M('medical_box', 2.4, 0, 11.4, .3); M('WetFloorSign_01', 17.5, 0, 13.2, 1); M('metal_stool_02', 2.6, 0, 13.4, 0); M('wall_clock', 11.5, 2.25, 11.03, 0, { col: false, s: 1.4 }); M('security_camera_01', 47.9, 2.55, 11.35, -P / 2 - .5, { col: false }); M('fire_alarm', 39.5, 1.6, 11.03, 0, { col: false }); M('old_bed_frame', 42, 0, 13.3, P / 2); M('trashbag', 47.5, 0, 13.4, 1); M('ClassicNightstand_01', 10.9, 0, 11.4, 0);
      // the waiting hall: four pillars, a reception desk, and rows of chairs nobody has sat on for years
      for (const x of [22.5, 29.5]) for (const z of [9.6, 15.4]) { box('tile', x, 0, z, .6, 4.6, .6, { tint: [.62, .74, .72] }); box('flat', x, 0, z, .66, .2, .66, { tint: [.2, .28, .28], col: false }); }
      box('wood', 26, 0, 11.7, 2.6, 1.02, .5, { tint: [.4, .36, .3] }); box('wood', 26, 0, 13.3, 2.6, 1.02, .5, { tint: [.4, .36, .3] }); box('flat', 26, 1.02, 11.7, 2.7, .04, .6, { tint: [.5, .52, .5], col: false }); box('flat', 26, 1.02, 13.3, 2.7, .04, .6, { tint: [.5, .52, .5], col: false }); M('television_02', 25.5, 1.06, 11.75, P, { col: false }); M('television_02', 26.6, 1.06, 13.2, .2, { col: false }); M('metal_stool_02', 26.2, 0, 12.5, 0);
      for (const z of [8.5, 16.5]) for (let i = 0; i < 3; i++) for (const s of [0, 1]) M('painted_wooden_chair_01', (s ? 28.6 : 21) + i * .75, 0, z, z < 12 ? 0 : P); M('vintage_day_bed', 20.7, 0, 14.9, P / 2); M('wall_clock', 20.03, 3.3, 9.5, P / 2, { col: false, s: 2 }); M('korean_fire_extinguisher_01', 31.7, 0, 9.3, -P / 2); M('trashbag', 31.4, 0, 15.9, 2);
    }
  }
  for (const z of [10.95, 14.05]) box('flat', 48.99, 0, z, .14, 2.45, .16, { tint: yel, col: false }); box('flat', 48.99, 2.3, 12.5, .14, .2, 3.2, { tint: yel, col: false }); box('steel', 52.9, .9, 12.5, .05, .06, 2.4, { col: false, tint: [.5, .5, .5] });
  // rooms: furniture hugs the walls so the middle stays open
  const F = (R, name, u, v, ry = 0, o = {}) => { const [x, z, t] = atF(R, u, v); return M(name, x, o.y || 0, z, ry + t, o); }, B = (R, mat, u, y, v, w, h, d, o) => { const [x, z] = atF(R, u, v); box(mat, x, y, z, w, h, d, o); };
  const fit = [
    R => { F(R, 'metal_office_desk', 1.1, 2.2, -P / 2); F(R, 'television_02', 1, 2.5, P / 2 - .3, { y: .8, col: false }); F(R, 'metal_stool_02', 2.1, 2.1); F(R, 'metal_office_desk', 6.9, 4.4, P / 2); F(R, 'television_02', 7.05, 4.1, -P / 2 + .2, { y: .8, col: false }); F(R, 'drawer_cabinet', 7.6, 1.4, -P / 2); F(R, 'drawer_cabinet', .35, 5.2, P / 2); F(R, 'cardboard_box_01', .6, 7.4, .4); F(R, 'cardboard_box_01', .65, 7.4, 1, { y: .33 }); },
    R => { F(R, 'old_bed_frame', .75, 2.3, P / 2 * 0); F(R, 'ClassicNightstand_01', 1.6, 1.1 + .2); F(R, 'old_bed_frame', .75, 5, 0); F(R, 'vintage_day_bed', 7.4, 3, -P / 2); F(R, 'painted_wooden_cabinet', 7.55, 5.5, -P / 2); F(R, 'medical_box', 7.5, 5.5, P / 2, { y: 1.18, col: false }); },
    R => { F(R, 'worn_metal_rack', .4, 1.6, P / 2); F(R, 'worn_metal_rack', .4, 2.6, P / 2); B(R, 'steel', .6, .86, 5, .9, .05, 2.2, { tint: [.5, .52, .54] }); for (const q of [-.4, .4]) for (const k of [-1, 1]) B(R, 'steel', .6 + q, 0, 5 + k, .05, .86, .05, { tint: st }); F(R, 'industrial_microscope', .55, 4.5, P / 2, { y: .91 }); F(R, 'medical_box', .6, 5.5, P / 2 + .2, { y: .91, col: false }); B(R, 'steel', 7.4, .86, 3, .9, .05, 2.2, { tint: [.5, .52, .54] }); for (const q of [-.4, .4]) for (const k of [-1, 1]) B(R, 'steel', 7.4 + q, 0, 3 + k, .05, .86, .05, { tint: st }); F(R, 'television_02', 7.45, 3.4, -P / 2, { y: .91, col: false }); for (let i = 0; i < 6; i++) { const [x, z] = atF(R, 7.3, 2.1 + i * .13); pipe('flat', x, .91, z, x, 1.07, z, .025, { tint: [[.1, .5, .3], [.5, .1, .1], [.1, .2, .5]][i % 3] }); } F(R, 'metal_stool_02', 6.4, 2.6); },
    R => { F(R, 'steel_frame_shelves_01', .4, 1.7, P / 2, { s: .1 }); F(R, 'metal_tool_chest', .5, 3.1, P / 2); B(R, 'rust', .55, .8, 5, .9, .09, 2, { tint: [.35, .3, .25] }); for (const k of [-.9, .9]) B(R, 'rust', .55, 0, 5 + k, .8, .8, .1, { tint: [.3, .28, .25] }); F(R, 'bench_vice_01', .7, 4.5, P / 2, { y: .98 }); F(R, 'portable_generator', 7.3, 2, -P / 2, { s: 1.2 }); F(R, 'wooden_crate_02', 7.3, 3.9, .1); F(R, 'wooden_crate_02', 7.35, 3.9, 0, { y: .46 }); F(R, 'Barrel_01', 7.5, 5.4, 1); F(R, 'Barrel_01', 7.5, 6, 2); },
    R => { for (const v of [1.5, 3, 4.5]) F(R, 'wooden_bookshelf_worn', .35, v, P / 2); for (const v of [2.3, 3.8]) F(R, 'wooden_bookshelf_worn', 7.65, v, -P / 2); F(R, 'ArmChair_01', 7.2, 5.6, -P / 2 - .5); F(R, 'round_wooden_table_01', .95, 6.1, 0, { s: .8 }); },
    R => { F(R, 'dining_table', .95, 3, P / 2); F(R, 'painted_wooden_chair_01', 1.95, 2.4, -P / 2); F(R, 'painted_wooden_chair_01', 1.95, 3.5, -P / 2 + .2); F(R, 'electric_stove', 7.6, 2, -P / 2); F(R, 'electric_stove', 7.6, 2.55, -P / 2); B(R, 'metal', 7.55, 0, 4, .8, .88, 2, { tint: [1.3, 1.3, 1.2] }); F(R, 'vintage_microwave', 7.5, 4, -P / 2, { y: .88 }); F(R, 'can_rusted', 7.5, 3.3, 0, { y: .88, col: false }); F(R, 'painted_wooden_cabinet', .4, 6, P / 2); },
    R => { F(R, 'Sofa_01', .5, 3.2, P / 2, { s: 1.15 }); F(R, 'CoffeeTable_01', 1.75, 3.2, P / 2, { s: .8 }); B(R, 'flat', 7.55, 0, 3, .6, .55, 1.5, { tint: [.14, .08, .045] }); F(R, 'Television_01', 7.55, 3, -P / 2, { y: .55 }); F(R, 'Rockingchair_01', 7.1, 5.3, -P / 2 - .6); F(R, 'ArmChair_01', .6, 5.6, P / 2 + .4); },
    R => { for (const v of [1.6, 2.75, 3.9, 5.05]) { F(R, 'steel_frame_shelves_01', .4, v, P / 2, { s: .1 }); F(R, 'cardboard_box_01', .42, v + .2, v, { y: .73, col: false }); F(R, 'cardboard_box_01', .42, v - .22, v * 2, { y: 1.31, col: false }); } for (const v of [1.9, 3.1, 4.3]) F(R, 'drawer_cabinet', 7.65, v, -P / 2); F(R, 'cardboard_box_01', 7.5, 5.5, .3); },
    R => { for (const [u, v] of [[1.3, 2], [1.3, 3.5], [1.3, 5], [6.9, 2.6], [6.9, 4.1]]) { F(R, 'SchoolDesk_01', u, v, P); F(R, 'SchoolChair_01', u + .05, v - .55, 0); } F(R, 'standing_chalkboard_01', 7.3, 6.2, -.5 - P / 2); },
    R => { F(R, 'Barrel_01', .5, 1.5); F(R, 'Barrel_01', .5, 2.15, 1); F(R, 'worn_metal_rack', .45, 3.4, P / 2); F(R, 'worn_metal_rack', .45, 4.5, P / 2); F(R, 'wooden_crate_02', 7.4, 2, .05); F(R, 'wooden_crate_02', 7.4, 2, 0, { y: .46 }); F(R, 'steel_frame_shelves_01', 7.55, 3.7, P / 2, { s: .1 }); F(R, 'cleaner_tin_01', 7.5, 3.5, 0, { y: .73, col: false }); F(R, 'trashbag', 7.5, 5, 1); F(R, 'trashbag', 7.3, 5.5, 2.4); }];
  ROOMS.forEach((R, i) => {
    sec = R.i; fit[R.k](R); if (R.d > 11) { R.off = 5.4; fit[R.k](R); R.off = 0; }
    if (R.w * R.d > 95) for (const v of R.d > 11 ? [3.1, 5.1] : [4.2]) for (const u of [2.75, 5.25]) { const [x, z] = at(R, u, v); box('worn', x, 0, z, .5, HH, .5, { tint: [.5, .48, .44] }); }
    for (const u of [.02, 7.98]) { const [x] = at(R, u, 4); box('flat', x, 0, R.cz, .04, .12, R.d, { col: false, tint: [.1, .09, .08] }); } const [, z] = at(R, 4, 7.98), [, b] = at(R, 1.6, .2); box('flat', R.cx, 0, z, R.w, .12, .04, { col: false, tint: [.1, .09, .08] }); pipe('rust', R.x0, 2.95, b, R.x0 + R.w, 2.95, b, .07, { col: true });
  });
  // lamps with a glowing tube and a soft cone of light below
  const cone = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, col: { value: new THREE.Color() } }, vertexShader: 'varying vec3 n,v; varying float y; void main(){ n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; y=uv.y; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float k; uniform vec3 col; varying vec3 n,v; varying float y; void main(){ float f=pow(abs(dot(normalize(n),normalize(v))),2.5); gl_FragColor=vec4(col*k*f*y*y*.085*smoothstep(.2,1.4,length(v)),1.); }' });
  for (const l of lamps) { sec = l.s; const w = l.rot ? 1.3 : .3, d = l.rot ? .3 : 1.3; box('flat', l.x, l.y + .03, l.z, w, .09, d, { col: false, tint: [.5, .5, .47] }); const g = new THREE.BoxGeometry(w - .1, .035, d - .1).translate(l.x, l.y + .012, l.z);
    const m = new THREE.MeshBasicMaterial({ color: 0 }); const o = new THREE.Mesh(g, m); o.userData = { l, on: l.on, w: 1 }; glow.lamp.push(o); group(scene, l.s).add(o);
    if (l.on > .3 && l.s !== 0 || l.on > .7) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.5, l.y, 28, 1, true).translate(0, l.y / 2, 0), cone.clone()); c.scale.set(l.rot ? 1.15 : .8, 1, l.rot ? .8 : 1.15); c.position.set(l.x, 0, l.z); c.material.uniforms.col.value.setRGB(...l.c).multiplyScalar(l.on); c.userData = { s: l.s, w: 1 }; glow.shaft.push(c); group(scene, l.s).add(c); } }
  glow.red ??= new THREE.MeshBasicMaterial({ color: 0x300404 }); for (const e of emerg) { sec = e.s; const o = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .12).translate(e.x, e.y, e.z), glow.red); o.userData.w = 1; group(scene, e.s).add(o); }

  if (!lift.mat) { for (const d of doors) { const c = label([[String(d.R.i), 230, .38]], { w: 512, h: 590, bg: '#3a4443', fg: '#d9c9a0' }), g = c.image.getContext('2d'); g.strokeStyle = '#202625'; g.lineWidth = 6; for (const y of [30, 560]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.fillStyle = '#1a1e1e'; g.fillRect(150, 400, 212, 110); for (let i = 0; i < 340; i++) { g.globalAlpha = Math.random() * .35; g.fillStyle = i % 3 ? '#15100b' : '#6b4a2a'; g.fillRect(Math.random() * 512, Math.random() * 590, 1 + Math.random() * 3, Math.random() * 46); } g.globalAlpha = 1; c.needsUpdate = true;
    d.mat = lit(new THREE.MeshStandardMaterial({ map: c, normalMap: tex.metal_n, metalness: .35, roughness: .5 }), true); d.mesh = new THREE.Mesh(new THREE.BoxGeometry(2, DOOR_H, .14).translate(0, DOOR_H / 2, 0), d.mat); d.mesh.position.set(d.x, 0, d.z); d.mesh.castShadow = true; scene.add(d.mesh); }
  lift.mat = lit(new THREE.MeshStandardMaterial({ map: tex.metal_c, normalMap: tex.metal_n, color: 0xd8c9b0, metalness: .7, roughness: .4 }), true); lift.leaf = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1, DOOR_H, 1.5).translate(0, DOOR_H / 2, 0), lift.mat); m.position.x = 49.5; m.castShadow = true; scene.add(m); return m; }); setDoor(lift, 0); }

  // merge everything per room and per material
  const list = []; for (const [key, q] of quads) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); if (!bag.has(key)) bag.set(key, []); bag.get(key).unshift(g); }
  for (const [key, gs] of bag) { const [s, mk] = key.split('|'), D = mats[mk], g = mergeGeometries(gs.map(q => { for (const k of ['position', 'normal', 'uv', 'color']) if (!(q.attributes[k].array instanceof Float32Array)) { const a = q.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } const c = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) c.setAttribute(k, q.attributes[k]); return c; })); list.push({ s: +s, mk, D, g }); }
  const total = list.reduce((a, l) => a + l.g.attributes.position.count, 0), ok = baked && baked.length === total * 4; if (baked && !ok) console.warn('light.bin does not match', baked.length / 4, total); let off = 0; const acc = new Float32Array(W * H), p = new THREE.Vector3(), n = new THREE.Vector3(); grid.fill(0);
  for (const l of list) { const A = l.g.attributes, c = A.position.count; let B; if (ok) B = baked.subarray(off * 4, (off + c) * 4); else { B = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { p.fromBufferAttribute(A.position, i); n.fromBufferAttribute(A.normal, i); const v = light(p.addScaledVector(n, .05), n); for (let k = 0; k < 4; k++) B[i * 4 + k] = Math.min(255, Math.sqrt(v[k] / 4) * 255); } } l.off = off; off += c; l.g.setAttribute('bake', new THREE.BufferAttribute(B, 4, true));
    for (let i = 0; i < c; i++) { const x = A.position.getX(i) + A.normal.getX(i) * .3, z = A.position.getZ(i) + A.normal.getZ(i) * .3, y = A.position.getY(i); if (y > 2.6 || x < 0 || z < 0) continue; const q = (z | 0) * W + (x | 0); acc[q]++; for (let k = 0; k < 4; k++) grid[q * 4 + k] += (B[i * 4 + k] / 255) ** 2 * 4; }
    const o = l.D.o || {}, t = l.D.k, m = l.D.glb ? fromGlb(l.D.glb, { vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, ...(t ? { map: tex[t + '_c'], normalMap: tex[t + '_n'], roughnessMap: tex[t + '_r'] } : {}), ...o }); lit(m, false, l.s); const o3 = new THREE.Mesh(l.g, m); o3.receiveShadow = true; o3.castShadow = !!l.D.glb || l.mk === 'flat' || l.mk === 'steel'; o3.matrixAutoUpdate = false; o3.userData.w = 1; group(scene, l.s).add(o3); }
  for (let i = 0; i < W * H; i++) if (acc[i]) for (let k = 0; k < 4; k++) grid[i * 4 + k] = grid[i * 4 + k] / acc[i] * 1.15; for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (cells[z * W + x] && !acc[z * W + x]) for (let d = 1; d < 4; d++) { const q = [z * W + x - d, z * W + x + d].find(q => acc[q]); if (q != null) { for (let k = 0; k < 4; k++) grid[(z * W + x) * 4 + k] = grid[q * 4 + k]; break; } }
  bag.clear(); quads.clear(); mine = false; buildNav(); if (MAPS[map].water) flood(scene, tex); return list;
}
export const groups = []; const group = (scene, s) => { if (!groups[s]) { groups[s] = new THREE.Group(); scene.add(groups[s]); } return groups[s]; };

// ankle-deep water over the tunnel floors
export const wet = { t: { value: 0 } };
function flood(scene, tex) {
  const P = [], N = [], U = []; for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const c = cells[z * W + x]; if (!c || c.i || c === CAB || c === DOORW) continue; for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { P.push(x + a, .07, z + b); N.push(0, 1, 0); U.push((x + a) * .22, (z + b) * .22); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const m = new THREE.MeshStandardMaterial({ color: 0x0b1f14, transparent: true, opacity: .8, roughness: .3, metalness: 0, envMapIntensity: 0, normalMap: tex.plaster_n, normalScale: new THREE.Vector2(.35, .35), depthWrite: false });
  // the lamps are mirrored in the surface: follow each view ray up to the ceiling and see whether it lands on one
  const L = lamps.filter(l => l.s === 0 && l.on > 0).slice(0, 16).map(l => new THREE.Vector4(l.x, l.z, l.rot ? 1 : 0, l.on)); while (L.length < 16) L.push(new THREE.Vector4(-99, -99, 0, 0));
  m.onBeforeCompile = q => { q.uniforms.uW = wet.t; q.uniforms.uLp = { value: L }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWw=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uW; uniform vec4 uLp[16]; varying vec3 vWw;').replace('#include <normal_fragment_maps>', 'vec3 wn=texture2D(normalMap,vNormalMapUv*2.+vec2(uW*.021,uW*.014)).xyz+texture2D(normalMap,vNormalMapUv*3.3-vec2(uW*.017,-uW*.023)).xyz-1.; wn.xy*=normalScale; normal=normalize(tbn*wn);').replace('#include <emissivemap_fragment>', `{ vec2 rp=vec2(0.), wp=vWw.xz; float am=.05, fq=2.6; for(int i=0;i<5;i++){ float an=float(i)*2.4+1.; vec2 dr=vec2(cos(an),sin(an)); rp+=dr*am*cos(dot(wp,dr)*fq+uW*(1.1+float(i)*.45)+sin(dot(wp,dr.yx)*fq*.6+uW*.7)*1.3); fq*=1.75; am*=.72; } rp/=1.+length(vWw-cameraPosition)*.05; vec3 V=normalize(vWw-cameraPosition), N=normalize(vec3(rp.x,1.,rp.y)), R=reflect(V,N); float F=.05+.95*pow(1.-clamp(dot(N,-V),0.,1.),4.), k=2.85/max(R.y,.015); vec2 h=vWw.xz+R.xz*k; vec3 g=vec3(.012,.026,.018)+vec3(.05,.085,.055)*smoothstep(.0,.09,abs(rp.x+rp.y*.6)-.02)*exp(-k*.12); for(int i=0;i<16;i++){ vec2 e=abs(h-uLp[i].xy)-(uLp[i].z>.5?vec2(.6,.1):vec2(.1,.6)); float d=max(e.x,e.y); g+=vec3(.85,1.,.86)*uLp[i].w*(smoothstep(.12,-.03,d)*3.2+exp(-max(d,0.)*1.6)*.13*exp(-k*.05)); } totalEmissiveRadiance+=g*(.12+F); }`); }; m.userData.key = 'flood'; WD_lit(m);
  const o = new THREE.Mesh(g, m); o.renderOrder = 1; o.receiveShadow = true; o.userData.w = 1; group(scene, 0).add(o); m.userData.amb.value.setRGB(.12, .2, .15);
}
const WD_lit = m => lit(m, true);
