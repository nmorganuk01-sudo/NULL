// Paints a plain body as a janitor in a torn yellow suit (for the bodies on the floor).
import * as THREE from 'three';
import { dyn } from './actors.js';
export function suitColors(geo, rest) {
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), wr = Math.abs(rest.LeftHand.x), hip = rest.Hips.y, seed = [...Array(26)].map((_, i) => [Math.sin(i * 12.9) * .32, .1 + (i * .618 % 1) * 1.35, Math.cos(i * 7.3) * .14, .02 + (i * .37 % 1) * .07]);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let k = [.60, .37, .03]; if (y < .2 || Math.abs(x) > wr - .045) k = [.016, .017, .018]; else if (Math.abs(y - hip - .07) < .022 && Math.abs(x) < .25) k = [.02, .02, .022]; else if (y > rest.Neck.y + .03 && Math.abs(x) < .14) k = [.34, .17, .11]; const n = Math.sin(x * 60 + y * 23) * Math.sin(y * 71 + z * 50); for (const s of seed) { const d = Math.hypot(x - s[0], y - s[1], (z - s[2]) * .5); if (d < s[3] * (1 + n * .5)) k = [.11, .006, .004]; } const g = .86 + .14 * n; C[i * 3] = k[0] * g; C[i * 3 + 1] = k[1] * g; C[i * 3 + 2] = k[2] * g; } geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
}
export function suitMat(src) { const m = dyn(0xffffff, { vertexColors: true, roughness: .46, normalMap: src.normalMap }); m.normalScale = src.normalScale.clone(); return m; }
