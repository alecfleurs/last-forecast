// Ships are assembled in code. Nose points to +Z. Units match the simulation.
// Design language: human ships are long, horizontal and blunt, built from spines, tanks and radiators.
// Iru ships are grown shells: curved claws closed around a hot core, tall, dark, no windows.
// The Forecaster is a seed of floating ribs, cut in two different styles by two different builders.
import * as T from 'three';
const A = 0xc4c6c6, B = 0x8f9599, C = 0x5b6167, D = 0x24282d, OC = 0xd08a1e, F1 = 0x5a5254, F2 = 0x3b3538, F3 = 0x1d1a1d, FR = 0x8c2f1c;
let seed = 3; const R = () => (seed = seed * 48271 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), H = Math.PI / 2;
const box = new T.BoxGeometry(1, 1, 1), cy = {};
const cyl = (n = 12, t = 1) => cy[n + '_' + t] ||= new T.CylinderGeometry(t, 1, 1, n);
const M = new T.Matrix4(), N3 = new T.Matrix3(), q = new T.Quaternion(), e = new T.Euler();

export class Kit {
  constructor(s = 1) { seed = s * 911 + 7; this.p = []; this.g = []; }
  add(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { this.p.push([g, col, x, y, z, sx, sy, sz, rx, ry, rz]); return this; }
  glow(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { this.g.push([g, col, x, y, z, sx, sy, sz, rx, ry, rz]); return this; }
  box(col, x, y, z, w, h, l, rx, ry, rz) { return this.add(box, col, x, y, z, w, h, l, rx, ry, rz); }
  rod(col, x, y, z, r, l, n = 10, t = 1, axis = 'z') { return this.add(cyl(n, t), col, x, y, z, r, l, r, axis === 'z' ? H : 0, 0, axis === 'x' ? H : 0); }
  // hull lofted through chamfered sections [z, width, height, centre y]
  loft(col, S, ch = .28, x = 0) {
    const P = [], ring = ([z, w, h, y = 0]) => { const a = w / 2, b = h / 2, c = Math.min(a, b) * ch * 2; return [[a, b - c], [a - c, b], [c - a, b], [-a, b - c], [-a, c - b], [c - a, -b], [a - c, -b], [a, c - b]].map(v => [v[0] + x, v[1] + y, z]); };
    const tri = (a, b, c) => P.push(...a, ...b, ...c), rs = S.map(ring);
    for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < 8; k++) { const n = (k + 1) % 8, a = rs[i][k], b = rs[i][n], c = rs[i + 1][k], d = rs[i + 1][n]; tri(a, c, b); tri(b, c, d); }
    for (const [r, f] of [[rs[0], 1], [rs.at(-1), 0]]) for (let k = 1; k < 7; k++) f ? tri(r[0], r[k], r[k + 1]) : tri(r[0], r[k + 1], r[k]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    // fix winding if the loft came out inside out
    const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let i = 0; i < p.count; i++) s += (p.getX(i) - x) * n.getX(i); if (s < 0) { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } g.computeVertexNormals(); }
    return this.add(g, col, 0, 0, 0, 1, 1, 1);
  }
  // curved horn: sections [z, y, x, width, height], hull ring perpendicular to the path
  horn(col, S, n = 7) {
    const P = [], pt = S.map(s => new T.Vector3(s[2], s[1], s[0])), cv = new T.CatmullRomCurve3(pt), N = 12, rs = [], up = new T.Vector3(1, 0, 0), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i <= N; i++) { const t = i / N, u = t * (S.length - 1), k = Math.min(S.length - 2, u | 0), f = u - k, w = S[k][3] * (1 - f) + S[k + 1][3] * f, h = S[k][4] * (1 - f) + S[k + 1][4] * f; cv.getPoint(t, a); cv.getTangent(t, b); c.crossVectors(b, up).normalize(); const d = new T.Vector3().crossVectors(c, b).normalize(), r = []; for (let j = 0; j < n; j++) { const q = j / n * 6.2832; r.push(a.clone().addScaledVector(d, Math.cos(q) * w).addScaledVector(c, Math.sin(q) * h)); } r.c = a.clone(); rs.push(r); }
    const tri = (x, y, z, o) => { b.subVectors(y, x); c.subVectors(z, x); a.crossVectors(b, c); const m = x.clone().add(y).add(z).divideScalar(3).sub(o); if (a.dot(m) < 0) [y, z] = [z, y]; for (const v of [x, y, z]) P.push(v.x, v.y, v.z); };
    for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, o = rs[i].c.clone().lerp(rs[i + 1].c, .5); tri(rs[i][j], rs[i + 1][j], rs[i][k], o); tri(rs[i][k], rs[i + 1][j], rs[i + 1][k], o); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.add(g, col, 0, 0, 0, 1, 1, 1);
  }
  // surface machinery on the four long faces of a block; small parts are what sell the scale
  dress(cols, x, y, z, w, h, l, n, k = 1) {
    for (let i = 0; i < n; i++) { const f = i % 4, a = rr(.5, 2.6) * k, b = rr(.8, 5) * k, t = rr(.25, 1.1) * k, c = cols[R() * cols.length | 0], pz = z + rr(-.48, .48) * (l - b);
      if (f < 2) this.box(c, x + rr(-.46, .46) * (w - a), y + (f ? 1 : -1) * (h / 2 + t / 2 - .05), pz, a, t, b); else this.box(c, x + (f === 2 ? 1 : -1) * (w / 2 + t / 2 - .05), y + rr(-.46, .46) * (h - a), pz, t, a, b); }
    return this;
  }
  truss(col, y, z0, z1, w, n, r = .5) { const l = (z1 - z0) / n; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.box(col, a * w, y + b * w, (z0 + z1) / 2, r * 2, r * 2, z1 - z0); for (let i = 0; i <= n; i++) { const z = z0 + i * l; this.box(col, 0, y + w, z, w * 2, r, r).box(col, 0, y - w, z, w * 2, r, r).box(col, w, y, z, r, w * 2, r).box(col, -w, y, z, r, w * 2, r); if (i < n) { const L = Math.hypot(l, w * 2), an = Math.atan2(w * 2, l) * (i % 2 ? 1 : -1); this.box(col, w, y, z + l / 2, r, r, L, an).box(col, -w, y, z + l / 2, r, r, L, -an).box(col, 0, y + w, z + l / 2, r, r, L, 0, an); } } return this; }
  engine(x, y, z, r, col, hot, l = 1) { this.rod(col, x, y, z, r * .75, r * 1.6 * l, 14).add(cyl(16, .62), D, x, y, z - r * 1.35 * l, r, r * 1.3, r, H); this.glow(cyl(16), hot, x, y, z - r * 1.72 * l, r * .8, .3, r * .8, H); return this; }
  radiator(x, y, z, w, l, side, tilt, col = D, n = 5) { const c = Math.cos(tilt), s = Math.sin(tilt); this.box(C, x + side * c * w / 2, y + s * w / 2, z, w, .5, l, 0, 0, side * tilt); for (let i = 0; i < n; i++) { const k = (i + .5) / n * w; this.box(col, x + side * c * k, y + s * k + .45, z, w / n * .72, .35, l * .94, 0, 0, side * tilt); } return this; }
  windows(col, x, y, z, l, n, side = 1, s = .42) { for (let i = 0; i < n; i++) if (R() < .72) this.glow(box, col, x, y, z - l / 2 + (i + .5) / n * l, .16, s, s * 1.7); return this; }
  done(uv = .035) { return [bake(this.p, uv), bake(this.g, uv)]; }
}
function bake(parts, uvs) {
  const P = [], N = [], K = [], U = [], v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), pos = new T.Vector3(), sc = new T.Vector3();
  for (const [g0, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0] of parts) {
    const g = g0.index ? (g0.userData.flat ||= g0.toNonIndexed()) : g0, a = g.attributes; M.compose(pos.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), sc.set(sx, sy, sz)); N3.getNormalMatrix(M); c.set(col); const j = 1 + (R() - .5) * .16;
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M); n.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(c.r * j, c.g * j, c.b * j); const X = Math.abs(n.x), Y = Math.abs(n.y), Z = Math.abs(n.z); U.push(...(X > Y && X > Z ? [v.z, v.y] : Y > Z ? [v.z, v.x] : [v.x, v.y]).map(k => k * uvs)); }
  }
  const g = new T.BufferGeometry(); for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['uv', U, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(d, s)); return g;
}
const ICE = 0xbfe4ff, WIN = 0xffe2b0, EMB = 0xff7a3a, RUN = 0xff4a22;

export function build() {
  const o = {};
  { const k = new Kit(1); // interceptor: cockpit wedge slung between two engine booms
    k.loft(A, [[-4, 2.2, 1.8], [0, 2.8, 2.2], [4, 2, 1.4], [8, .7, .5]], .3).box(C, 0, .2, -1.6, 9.6, .5, 2.4).box(OC, 0, 1.2, -1.4, 1, .3, 2.2);
    for (const s of [-1, 1]) k.loft(B, [[-7, 1.6, 2.2], [-2, 2, 2.6], [3.4, 1, 1.4]], .3, s * 4.9).box(D, s * 4.9, 1.7, -4, .3, 2.4, 3, -.35).rod(D, s * 2.4, -1, 3, .22, 6, 6).engine(s * 4.9, 0, -7, 1.05, D, ICE);
    k.dress([B, C, D], 0, 0, -1, 2.4, 1.9, 5, 12, .28).glow(box, ICE, 0, .85, 3.4, .9, .3, 1.6); o.dart = k.done(.11); }
  { const k = new Kit(2); // gun corvette: blocky, two ball turrets, side tanks
    k.loft(A, [[-9, 6, 5], [-3, 8, 6], [5, 7.4, 5.4], [11, 4, 3]], .22).box(D, 0, -.3, -3, 8.6, 1.4, 11).box(OC, 0, 3, 4, 3, .4, 1.4);
    for (const s of [-1, 1]) { k.rod(B, s * 6, -.6, -2, 1.9, 10, 12).rod(D, s * 6, -.6, 1.6, 2.05, .7, 12).rod(D, s * 6, -.6, -4.8, 2.05, .7, 12).radiator(s * 7.6, .2, -4, 6, 6, s, .35); k.add(new T.SphereGeometry(1, 10, 7), C, 0, s * 3.4, 1.2, 1.9, 1.5, 1.9); for (const t of [-.7, .7]) k.rod(D, t, s * 3.7, 4.4, .28, 5.4, 6); }
    k.dress([A, B, C, D], 0, 0, -1, 7.4, 5.6, 14, 34, .45).engine(-1.9, 0, -9.6, 1.5, D, ICE).engine(1.9, 0, -9.6, 1.5, D, ICE).windows(WIN, 3.8, 1, 3, 8, 7).windows(WIN, -3.8, 1, 3, 8, 7); o.ward = k.done(.07); }
  { const k = new Kit(3); // lance frigate: a ship built around one long gun
    k.loft(A, [[-22, 11, 9, 2], [-8, 14, 11, 2], [6, 12, 10, 2], [15, 7, 6, 2.6], [20, 4, 3, 3]], .24).box(D, 0, -4.6, 2, 5, 4, 42).rod(B, 0, -5.4, 16, 1.7, 34, 12).rod(D, 0, -5.4, 31, 2.3, 4, 12).box(C, 0, -5.4, 22, 5.6, 1, 8).box(C, 0, -5.4, 22, 1, 5.6, 8);
    k.loft(B, [[-14, 5, 5, 9.4], [-6, 6, 6, 9.6], [-1, 3, 3, 9]], .25).box(OC, 0, 7.6, 3.4, 5, .5, 1.6).box(OC, 0, 7.6, 6.2, 5, .5, .8).rod(D, 0, 15, -10, .25, 9, 5, 1, 'y');
    for (const s of [-1, 1]) k.radiator(s * 6.4, 2, -12, 13, 13, s, .12, D, 7).rod(B, s * 7.4, -2.4, 0, 2.2, 13, 12).windows(WIN, s * 6.9, 4, -2, 16, 14, s).windows(WIN, s * 3.05, 10.4, -9, 6, 5, s);
    k.dress([A, B, C, D], 0, 2, -4, 13, 10.6, 32, 110, .75).dress([B, C, D], 0, -4.6, 0, 5, 4, 38, 50, .55);
    for (const [x, y] of [[-3.4, 4], [3.4, 4], [0, -1.6]]) k.engine(x, y, -23, 2.5, D, ICE); k.glow(cyl(12), ICE, 0, -5.4, 33.1, 1.2, .3, 1.2, H); o.lance = k.done(.045); }
  { const k = new Kit(4); // Evermore: scarred shield, long spine, tanks, turning habitat, wide radiators
    k.add(cyl(28, .82), B, 0, 0, 73, 21, 5, 21, H).add(cyl(28), D, 0, 0, 69.6, 21.4, 2, 21.4, H).add(cyl(28), C, 0, 0, 66, 15, 6, 15, H); for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = rr(3, 16); k.box([C, D, A][i % 3], Math.cos(a) * r, Math.sin(a) * r, 75.5, rr(1, 5), rr(1, 5), rr(.2, .8), 0, 0, a); }
    k.truss(C, 0, -40, 64, 4.4, 15, .55).rod(D, 0, 0, 12, 2, 104, 10);
    k.loft(A, [[34, 15, 13, 4], [44, 20, 17, 4], [54, 19, 16, 3], [62, 13, 12, 1]], .24).loft(B, [[41, 9, 7, 15], [49, 10, 8, 15.4], [55, 5, 4, 14.6]], .25).box(OC, 0, 12.3, 58, 7, .5, 2).dress([A, B, C, D], 0, 4, 48, 19.4, 16.4, 22, 110, .85).dress([A, C, D], 0, 15.2, 47, 9.4, 7.4, 10, 34, .5);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.windows(WIN, s * 10.05, .5 + i * 2.4, 47, 13, 15, s, .55); k.windows(WIN, s * 5.05, 16, 48, 8, 8, s, .5);
      for (let i = 0; i < 3; i++) k.add(new T.SphereGeometry(1, 16, 10), i % 2 ? B : A, s * 12, -1, -8 - i * 14.4, 6.8, 6.8, 6.8).rod(D, s * 12, -1, -8 - i * 14.4, 6.95, 1, 18).box(C, s * 6, -1, -8 - i * 14.4, 6, 1.4, 1.4);
      k.radiator(s * 7, 5, -34, 40, 30, s, .2, D, 12).radiator(s * 7, -5, -34, 26, 22, s, -.38, D, 8); }
    k.loft(B, [[-66, 25, 19], [-56, 30, 23], [-44, 25, 19], [-39, 13, 12]], .22).dress([A, B, C, D], 0, 0, -54, 27.5, 21, 24, 130, 1).box(OC, 0, 11.7, -50, 12, .4, 1.6).box(OC, 0, 11.7, -54, 12, .4, 1.6);
    for (const [x, y] of [[-7.6, 5], [7.6, 5], [-7.6, -5], [7.6, -5]]) k.engine(x, y, -68, 5, D, ICE);
    k.truss(C, 13.5, 6, 30, 1.6, 6, .3).rod(D, 0, 9, 18, .8, 10, 8, 1, 'y').add(cyl(20, .5), A, 0, 13.5, 34, 5.4, 6, 5.4, H).glow(cyl(20), ICE, 0, 13.5, 37.2, 2.3, .4, 2.3, H).rod(D, 9, 20, 52, .25, 16, 5, 1, 'y').rod(D, -7, 18, 44, .2, 11, 5, 1, 'y');
    o.ever = k.done(.028);
    const h = new Kit(5); for (let i = 0; i < 3; i++) { const a = i * 2.0944, c = Math.cos(a), s = Math.sin(a); h.box(C, c * 11, s * 11, 0, 20, 2, 2.4, 0, 0, a).box(A, c * 23, s * 23, 0, 6, 15, 10, 0, 0, a).box(D, c * 26.2, s * 26.2, 0, .8, 13, 8, 0, 0, a).box(OC, c * 23, s * 23, 5.1, 5, 2, .3, 0, 0, a); for (let j = 0; j < 9; j++) if (R() < .8) h.glow(box, WIN, c * 23 - s * (j - 4) * 1.5, s * 23 + c * (j - 4) * 1.5, 5.1, .9, .5, .2, 0, 0, a + H); } h.rod(B, 0, 0, 0, 6.6, 6, 18); o.drum = h.done(.04); }
  { const k = new Kit(6); // hauler: open cage with an ore drum and two cutting arms
    k.loft(A, [[8, 9, 7, 2], [13, 9, 7, 2], [17, 5, 4, 1.4]], .26).box(OC, 0, 5.7, 11, 9, .5, 1.6).truss(C, 0, -12, 9, 4.6, 4, .45).rod(B, 0, 0, -2, 4.2, 17, 14).rod(OC, 0, 0, 3, 4.35, 1, 14).rod(D, 0, 0, -7, 4.35, 1, 14);
    for (const s of [-1, 1]) k.box(C, s * 7.4, -2.4, 9, 6, 1, 1.4).box(OC, s * 10, -2.4, 16, 1.2, 1.2, 14).box(D, s * 9, -2.4, 23.6, 3, 1.8, 1.8, 0, s * .6).engine(s * 6.4, 1.2, -11, 2.1, D, ICE); k.dress([A, B, C, D], 0, 2, 11, 8.6, 6.8, 8, 26, .5).windows(WIN, 4.55, 3, 12, 5, 5).windows(WIN, -4.55, 3, 12, 5, 5).glow(box, ICE, 0, 2.6, 16.6, 2.6, .8, .4); o.haul = k.done(.07); }
  // --- the Iru ---
  { const k = new Kit(11); for (const s of [-1, 1]) k.horn(F1, [[-5, .4 * s, 0, .7, .5], [-2, 3.6 * s, 0, 1.3, .7], [4, 3.4 * s, 0, .8, .5], [9, .7 * s, 0, .12, .1]]); k.add(new T.SphereGeometry(1, 9, 7), F3, 0, 0, -2, 1.5, 1.5, 2.6).glow(new T.SphereGeometry(1, 8, 6), RUN, 0, 0, .4, .7, .7, .9).glow(cyl(10), EMB, 0, 0, -5, .8, .3, .8, H); o.needle = k.done(.11); }
  { const k = new Kit(12); for (const s of [-1, 1]) k.horn(F1, [[-9, 1 * s, 0, 1.6, 1], [-4, 7.4 * s, 0, 2.8, 1.3], [5, 8 * s, 0, 2, 1], [13, 1.6 * s, 0, .2, .2]]).horn(F2, [[-8, 0, 1 * s, 1, 1], [-4, 0, 5 * s, .8, 1.4], [3, 0, 5.4 * s, .5, .9], [8, 0, 3 * s, .1, .1]]); for (let i = 0; i < 4; i++) k.add(new T.TorusGeometry(3.4 - i * .4, .5, 5, 14), i % 2 ? F2 : F3, 0, 0, -6 + i * 2.6, 1, 1, 1); k.glow(new T.SphereGeometry(1, 10, 8), RUN, 0, 0, -1, 1.7, 1.7, 3.6).glow(cyl(12), EMB, 0, 0, -9.6, 1.6, .3, 1.6, H); o.lurch = k.done(.07); }
  { const k = new Kit(13); // Cleaver: two great claws, one longer than the other
    k.horn(F1, [[-24, 2, 0, 3.6, 2], [-13, 16, 0, 6, 2.6], [6, 20, 0, 5, 2.2], [24, 12, 0, 2.4, 1.2], [34, 4, 0, .3, .2]]).horn(F1, [[-24, -2, 0, 3.6, 2], [-13, -14, 0, 5.6, 2.6], [4, -16, 0, 4, 2], [18, -8, 0, .4, .3]]);
    for (const s of [-1, 1]) k.horn(F2, [[-22, 0, 2 * s, 2, 2], [-10, 3, 11 * s, 1.4, 3], [6, 2, 12 * s, .9, 1.8], [16, 0, 7 * s, .2, .2]]); for (let i = 0; i < 8; i++) k.add(new T.TorusGeometry(5.6 - Math.abs(i - 3) * .7, .9, 5, 16), i % 2 ? F2 : F3, 0, 0, -20 + i * 4, 1, 1.25, 1); for (let i = 0; i < 9; i++) k.box(FR, 0, 9 + Math.sin(i * .5) * 11.5, -20 + i * 4, 2.2, .7, 2.4).box(F3, 0, -9 - Math.sin(i * .5) * 7.5, -20 + i * 4, 2, .7, 2.4);
    k.glow(new T.SphereGeometry(1, 12, 9), RUN, 0, 0, -6, 3.2, 3.8, 11).glow(cyl(14), EMB, 0, 0, -23, 3.6, .4, 3.6, H).glow(box, EMB, 0, 0, 10, .8, .8, 14); o.cutter = k.done(.045); }
  { const k = new Kit(14); // Unmaker: six claws around a furnace, built to take Forecasters apart
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + H, c = Math.cos(a), s = Math.sin(a), L = i % 3 === 0 ? 1.25 : .85; k.horn(i % 2 ? F2 : F1, [[-50, s * 8, c * 8, 5, 4], [-30, s * 34 * L, c * 24, 8, 4.4], [6, s * 42 * L, c * 28, 7, 4], [40, s * 30 * L, c * 20, 4, 2.4], [66 * (L > 1 ? 1 : .86), s * 9, c * 7, .5, .4]], 8); }
    for (let i = 0; i < 13; i++) k.add(new T.TorusGeometry(14 - Math.abs(i - 5) * 1.1, 1.6, 6, 22), i % 3 ? F3 : FR, 0, 0, -44 + i * 6, 1, 1.2, 1); for (let i = 0; i < 40; i++) { const a = R() * 6.283, z = rr(-44, 10); k.box([F1, F2, F3][i % 3], Math.cos(a) * 15, Math.sin(a) * 18, z, rr(1, 4), rr(1, 4), rr(3, 9), 0, 0, a); }
    k.glow(new T.SphereGeometry(1, 16, 12), RUN, 0, 0, -10, 8, 9, 32).glow(cyl(18), EMB, 0, 0, -48, 8, .6, 8, H).glow(new T.SphereGeometry(1, 10, 8), EMB, 0, 0, 34, 2.4, 2.4, 2.4); o.sable = k.done(.028); }
  { // Forecaster ribs: elder style, one smooth grooved curve; later style, stacked dark facets
    const k = new Kit(22), E1 = 0xcfc4ae, E2 = 0x9d9280; k.horn(E1, [[6, -165, 0, .6, .5], [36, -100, 0, 8, 4], [54, -10, 0, 13, 5.5], [44, 78, 0, 9, 4.4], [14, 150, 0, .6, .5]], 10); for (let i = 0; i < 15; i++) { const y = -112 + i * 15, t = (y + 10) / 160, z = 54 - t * t * 34; k.box(E2, 0, y, z - 6.6, 11 - Math.abs(i - 7) * .8, 1.6, 2.4, 0).box(0x4a443b, 0, y + 5, z + 5.4, 6 - Math.abs(i - 7) * .5, 6, 1); if (i % 2) k.glow(box, 0xffe0b0, 0, y + 5, z - 7.4, 3, 1, .6); } o.ribA = k.done(.022);
    const j = new Kit(23), G1 = 0x3f464c, G2 = 0x262b30; for (let i = 0; i < 9; i++) { const y = -84 + i * 21, z = 60 - Math.pow((y) / 100, 2) * 26, w = 15 - Math.abs(i - 4) * 1.7; j.box(i % 2 ? G1 : G2, (i % 3 - 1) * 1.6, y, z, w, 18, w * .62, 0, i * .22).box(0x6d767c, 0, y + 10, z, w * .5, 1.4, w * .4, 0, i * .22); j.glow(box, 0xffe0b0, 0, y - 4, z - w * .33, w * .5, .7, .5, 0, i * .22); } o.ribB = j.done(.03);
    const c = new Kit(24); c.add(new T.OctahedronGeometry(1, 0), E1, 0, 0, 0, 9, 22, 9).add(new T.OctahedronGeometry(1, 0), G2, 0, 34, 0, 4, 9, 4).add(new T.OctahedronGeometry(1, 0), G2, 0, -34, 0, 4, 9, 4); c.glow(box, 0xffe0b0, 0, 0, 0, .1, .1, .1); o.seed = c.done(.05); }
  { // the wreck: slabs along a slow spiral, snapped in two, the halves drifting apart
    const k = new Kit(41), J1 = 0x4e6660, J2 = 0x2c3d3b, J3 = 0x93a69b; for (let i = 0; i < 44; i++) { const half = i < 25 ? 0 : 1, z = -190 + i * 7.6 + half * 46, a = i * .26, w = 74 * Math.sin((i + 3) / 49 * Math.PI) + 10, x = half * 22 + Math.sin(i * .2) * 6, y = -half * 26; if (i > 22 && i < 28 && i % 2) continue; k.box(i % 3 ? J1 : J2, x, y, z, w, w * .34, 5.4, 0, 0, a).box(J3, x + Math.cos(a) * w * .5, y + Math.sin(a) * w * .5, z, 7, 3, 6.4, 0, 0, a).box(J3, x - Math.cos(a) * w * .5, y - Math.sin(a) * w * .5, z, 7, 3, 6.4, 0, 0, a); k.box(J2, x, y, z, 11, 11, 8, 0, 0, a * .5); if (i % 2) k.glow(box, 0x9ff0d2, x, y, z + 3, w * .5, .8, .8, 0, 0, a); }
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = rr(20, 95); k.box([J1, J2, J3][i % 3], 10 + Math.cos(a) * d, Math.sin(a) * d * .7, rr(-30, 60), rr(2, 12), rr(1, 4), rr(3, 15), rr(0, 3), a, rr(0, 3)); } o.wreck = k.done(.03); }
  { const k = new Kit(42); k.add(new T.OctahedronGeometry(1, 0), 0xcfc4ae, 0, 0, 0, 5, 16, 5).add(new T.TorusGeometry(9, .9, 6, 20), 0x3f464c, 0, 0, 0, 1, 1, 1, H).box(0x3f464c, 0, 0, 0, 17, .8, 1.4).box(0x3f464c, 0, 0, 0, 1.4, .8, 17); o.buoy = [k.done(.08)[0]]; }
  { const k = new Kit(31); const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), s = m[key] ||= rr(.62, 1.2); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .8, p.getZ(i) * s); } g.computeVertexNormals(); k.add(g, 0x77726c, 0, 0, 0, 1, 1, 1); o.rock = [bake(k.p, .3)]; }
  return o;
}
// plating: colour, normal and window maps painted once
export function plating() {
  const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d', { willReadFrequently: true })]; }, [cc, x] = mk(), [hc, h] = mk(), [wc, w] = mk(); seed = 77;
  x.fillStyle = '#ddd'; x.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S); w.fillStyle = '#000'; w.fillRect(0, 0, S, S);
  const cell = (X, Y, W, H2, d) => { if (d > 0 && (W > 40 || H2 > 40)) { if (W > H2) { const m = Math.round(W * rr(.3, .7)); cell(X, Y, m, H2, d - 1); cell(X + m, Y, W - m, H2, d - 1); } else { const m = Math.round(H2 * rr(.3, .7)); cell(X, Y, W, m, d - 1); cell(X, Y + m, W, H2 - m, d - 1); } return; }
    const v = 176 + R() * 74 | 0, u = 118 + R() * 24 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(X, Y, W, H2); h.fillStyle = `rgb(${u},${u},${u})`; h.fillRect(X, Y, W, H2); h.strokeStyle = '#3c3c3c'; h.lineWidth = 2; h.strokeRect(X, Y, W, H2); x.strokeStyle = '#6c6c6c'; x.lineWidth = 1; x.strokeRect(X + .5, Y + .5, W, H2);
    if (R() < .4) { h.fillStyle = '#b4b4b4'; x.fillStyle = '#9a9a9a'; const a = rr(4, W * .5), b = rr(3, H2 * .4), px = X + rr(3, W * .4), py = Y + rr(3, H2 * .5); h.fillRect(px, py, a, b); x.fillRect(px, py, a, b); }
    if (R() < .16) for (let i = 0; i < 9; i++) if (R() < .6) { w.fillStyle = `rgba(255,255,255,${rr(.3, 1)})`; w.fillRect(X + 4 + i * 6, Y + H2 * .5, 3, 2); } };
  cell(0, 0, S, S, 7);
  for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(30,28,26,${rr(.03, .16)})`; x.lineWidth = rr(1, 5); const a = R() * S, b = R() * S; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rr(10, 90), b + rr(-2, 2)); x.stroke(); }
  const s = h.getImageData(0, 0, S, S), n = h.createImageData(S, S), at = (i, j) => s.data[(((j + S) % S) * S + (i + S) % S) * 4]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = (at(i - 1, j) - at(i + 1, j)) / 90, dy = (at(i, j + 1) - at(i, j - 1)) / 90, l = 1 / Math.hypot(dx, dy, 1), k = (j * S + i) * 4; n.data[k] = (dx * l * .5 + .5) * 255; n.data[k + 1] = (dy * l * .5 + .5) * 255; n.data[k + 2] = (l * .5 + .5) * 255; n.data[k + 3] = 255; } h.putImageData(n, 0, 0);
  return [cc, hc, wc].map((c, i) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (i !== 1) t.colorSpace = T.SRGBColorSpace; return t; });
}
