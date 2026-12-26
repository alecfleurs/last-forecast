// The Last Forecast: battle simulation. No graphics, fixed step, seeded, runs in Node.
export const DT = 1 / 30;

// nose: must point at the target to fire. aggro: how far an idle squad looks for a fight.
export const TYPES = {
  dart:    { name: 'Interceptors',    cls: 'fighter',  hp: 70, sh: 0,   speed: 92, turn: 2.6, range: 150, dmg: 5,  gap: .28, size: 5,  r: 7,  aggro: 330, nose: 1, hit: .72 },
  ward:    { name: 'Wardens',    cls: 'corvette', hp: 260, sh: 70,  speed: 60, turn: 1.5, range: 190, dmg: 9,  gap: .42, size: 9,  r: 14, aggro: 320, hit: .8 },
  lance:    { name: 'Lances',    cls: 'frigate',  hp: 1050, sh: 280, speed: 36, turn: .6,  range: 330, dmg: 85, gap: 3.2, size: 32, r: 38, aggro: 380, nose: 1, beam: 1, hit: 1 },
  ever:  { name: 'Evermore', cls: 'capital',  hp: 4200, sh: 1400, speed: 28, turn: .3,  range: 270, dmg: 11, gap: .34, size: 80, r: 86, aggro: 0, hit: .75 },
  haul:    { name: 'Haulers',  cls: 'hauler',   hp: 340, sh: 60,  speed: 58, turn: 1.2, range: 0,   dmg: 0,  gap: 9,   size: 15, r: 20, aggro: 0, hit: 0 },
  needle:   { name: 'Motes',   cls: 'fighter',  hp: 60, sh: 0,   speed: 88, turn: 2.4, range: 145, dmg: 5,  gap: .32, size: 5,  r: 7,  aggro: 900, nose: 1, hit: .68 },
  lurch:    { name: 'Shears',   cls: 'corvette', hp: 230, sh: 0,  speed: 56, turn: 1.4, range: 185, dmg: 9,  gap: .5,  size: 9,  r: 14, aggro: 900, hit: .75 },
  cutter:    { name: 'Cleavers',    cls: 'frigate',  hp: 950, sh: 0,  speed: 34, turn: .6,  range: 320, dmg: 80, gap: 3.6, size: 32, r: 38, aggro: 900, nose: 1, beam: 1, hit: 1 },
  sable: { name: 'Unmaker',  cls: 'capital',  hp: 2900, sh: 0, speed: 26, turn: .35, range: 340, dmg: 150, gap: 4.4, size: 66, r: 70, aggro: 2000, nose: 1, beam: 1, hit: 1 },
};
// Damage multiplier, attacker class -> target class.
const VS = {
  fighter:  { fighter: 1,   corvette: .7,  frigate: 1.25, capital: .8, hauler: 1.1 },
  corvette: { fighter: 1.8, corvette: 1,   frigate: .7,   capital: .6, hauler: 1.1 },
  frigate:  { fighter: .3,  corvette: 1.6, frigate: 1,    capital: 1.1, hauler: .8 },
  capital:  { fighter: 1,   corvette: 1,   frigate: 1,    capital: 1, hauler: 1 },
};
export const BUILD = { dart: { cost: 45, time: 7, cap: 8 }, ward: { cost: 110, time: 12, cap: 8 }, lance: { cost: 240, time: 22, cap: 4 } };
// each mission: where things are, who waits, who arrives and when. light = share of the work beside the main site done, scan = signals visited
export const MISSIONS = {
  halden: { beacon: { x: 760, y: 330, z: -520, r: 95, zone: 270 }, storm: { x: 370, y: 165, z: -255, a: 235, b: 95 }, work: 110, sites: [], need: 0,
    sentries: [['needle', 5, -70, 40, 60], ['lurch', 3, 30, -60, 90]],
    waves: [{ at: { x: -240, y: -330, z: -360 }, t: 42, force: [['needle', 6]] }, { at: { x: 1080, y: -140, z: -180 }, light: .12, force: [['lurch', 4], ['cutter', 2]] }, { at: { x: 640, y: 1000, z: -880 }, light: .5, force: [['sable', 1], ['lurch', 3], ['needle', 6]], alt: { x: 1500, y: -420, z: -1050 } }] },
  harbour: { beacon: { x: 820, y: -240, z: -640, r: 110, zone: 290 }, storm: { x: 330, y: -60, z: 170, a: 270, b: 80 }, work: 75, need: 200, exit: { x: -330, y: 60, z: 230 },
    sites: [{ x: 420, y: 330, z: -120 }, { x: 60, y: -350, z: -520 }, { x: 760, y: 190, z: 330 }], sentries: [['lurch', 3, -60, 70, 110], ['cutter', 1, 90, -30, 120]],
    waves: [{ at: { x: 980, y: -130, z: 420 }, scan: 1, force: [['needle', 7]] }, { at: { x: 560, y: -60, z: -900 }, scan: 3, force: [['lurch', 3], ['cutter', 2]] }, { at: { x: 1050, y: -950, z: -500 }, light: .4, force: [['sable', 1], ['needle', 6], ['lurch', 2]] }] },
};
export const LEVELS = { calm: .55, normal: .9, hard: 1.75 };
// filled from the current mission
export const BEACON = {}, STORM = {}, WAVES = [], SITES = [], EXIT = {}; let WORK = 110, HERE = MISSIONS.halden;
export function setMission(id) { HERE = MISSIONS[id]; Object.assign(BEACON, HERE.beacon); Object.assign(STORM, HERE.storm); WAVES.splice(0, 9, ...HERE.waves); SITES.splice(0, 9, ...HERE.sites); Object.assign(EXIT, HERE.exit || { x: 0, y: 0, z: 0 }); WORK = HERE.work; }
setMission('halden');

export const SENSOR = 560, SENSOR_FLAG = 760;   // detection range of a ship, and of Evermore
export const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const dist = (a, b) => len(a.x - b.x, a.y - b.y, a.z - b.z);
const P = (x, y, z) => ({ x, y, z });
export const inStorm = p => ((p.x - STORM.x) / STORM.a) ** 2 + ((p.z - STORM.z) / STORM.a) ** 2 + ((p.y - STORM.y) / STORM.b) ** 2 < 1;
export function crossesStorm(a, b) {
  for (let i = 0; i <= 40; i++) { const t = i / 40; if (inStorm(P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t))) return true; }
  return false;
}

export class Battle {
  constructor({ seed = 7, level = 'normal', prep = '', mission = 'halden', fleet = null, ore = 40 } = {}) {
    setMission(mission); this.mission = mission; this.scan = SITES.map(() => 0); this.scanned = 0; const F = { flint: 6, tinder: 6, ward: 4, lance: 2, haul: 2, ...fleet };
    this.ore = ore + (prep === 'ore' ? 110 : 0); this.mined = 0; this.queue = []; this.built = 0; this.spent = 0;
    this.s = seed * 7919 + 1; this.level = level; this.k = LEVELS[level];
    this.t = 0; this.squads = []; this.ships = []; this.events = []; this.shots = [];
    this.light = 0; this.wave = 0; this.over = null; this.nid = 1; this.lost = 0; this.kills = 0;
    this.add(0, 'dart', F.flint, P(-90, 50, 95), 'Flint');
    this.add(0, 'dart', F.tinder, P(-110, 50, -95), 'Tinder');
    this.add(0, 'ward', Math.min(8, F.ward + (prep === 'ward' ? 2 : 0)), P(60, 0, 135), 'Wardens');
    this.add(0, 'lance', Math.min(4, F.lance + (prep === 'lance' ? 1 : 0)), P(120, -25, -120), 'Lances');
    this.flag = this.add(0, 'ever', 1, P(0, 0, 0), 'Evermore').ships[0];
    this.add(0, 'haul', F.haul, P(-30, -60, -40), 'Haulers').order = { type: 'mine' };
    this.fleet0 = this.ships.length;
    for (const [k, c, x, y, z] of HERE.sentries) this.add(1, k, c, P(BEACON.x + x, BEACON.y + y, BEACON.z + z), TYPES[k].name, true);
  }
  rnd() { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; }
  emit(type, d = {}) { this.events.push({ type, ...d }); }

  add(side, type, n, at, name, sentry = false) {
    const T = TYPES[type], id = this.squads.length;
    const q = { id, side, type, name, sentry, ships: [], c: { ...at }, order: { type: 'hold', p: { ...at } }, queue: [], size0: Math.max(1, n), think: this.rnd() };
    for (let i = 0; i < n; i++) {
      const o = this.slot(T, i, n), d = side ? -1 : 1;
      const s = { id: this.nid++, i, side, type, T, q, hp: T.hp, max: T.hp, sh: T.sh, quiet: 9, x: at.x + o.x, y: at.y + o.y, z: at.z + o.z,
        vx: 0, vy: 0, vz: 0, fx: d * .82, fy: 0, fz: -d * .57, cd: this.rnd() * T.gap, away: 0, wx: 0, wy: 0, wz: 0, bank: 0, hot: 0, tgt: null };
      s.px = s.x; s.py = s.y; s.pz = s.z; s.pfx = s.fx; s.pfy = s.fy; s.pfz = s.fz;
      q.ships.push(s); this.ships.push(s);
    }
    this.squads.push(q); return q;
  }
  // Loose claw formation with real height differences, so a squad reads as a 3D shape.
  slot(T, i, n) {
    if (n === 1) return P(0, 0, 0);
    const g = T.r * (T.cls === 'fighter' ? 1.9 : 2.1), a = i - (n - 1) / 2;
    return P(-Math.abs(a) * g * .55, (i % 2 ? 1 : -1) * g * .3, a * g);
  }
  alive(side) { return this.squads.filter(q => q.side === side && q.ships.length); }

  // --- orders -------------------------------------------------------------
  move(id, p, queue = false) {
    const q = this.squads[id]; if (!q || !q.ships.length) return;
    if (queue && q.order.type === 'move') q.queue.push({ ...p });
    else { q.order = { type: 'move', p: { ...p } }; q.queue = []; }
  }
  // what each order means: attack = chase and destroy; intercept = fly to where it is going and block it;
  // guard = stay with a friendly squad, take the named contact first; defend = hold this place, never chase
  intercept(id, tid) { const q = this.squads[id]; if (q && q.type !== 'haul' && q.ships.length) { q.order = { type: 'intercept', id: tid }; q.queue = []; } }
  defend(id, tid = null) { const q = this.squads[id]; if (q && q.type !== 'haul' && q.ships.length) { q.order = { type: 'defend', p: { ...q.c }, first: tid }; q.queue = []; } }
  // the friendly squad an enemy squad is after
  prey(e) { const o = e.order; return o.type === 'attack' && this.squads[o.id].ships.length ? this.squads[o.id] : this.flag.q; }
  // where an interceptor should meet squad e: ahead on its course, never past the squad it is after
  meet(q, e) {
    const w = this.prey(e).c, d = dist(e.c, w) || 1, sp = TYPES[e.type].speed, me = TYPES[q.type].speed; let t = 0;
    for (let i = 0; i < 4; i++) { const k = Math.min(.8, sp * t / d); t = dist(q.c, P(e.c.x + (w.x - e.c.x) * k, e.c.y + (w.y - e.c.y) * k, e.c.z + (w.z - e.c.z) * k)) / me; }
    const k = Math.min(.8, sp * t / d); return P(e.c.x + (w.x - e.c.x) * k, e.c.y + (w.y - e.c.y) * k, e.c.z + (w.z - e.c.z) * k);
  }
  attack(id, tid) { const q = this.squads[id]; if (q && q.type !== 'haul' && q.ships.length) { q.order = { type: 'attack', id: tid }; q.queue = []; } }
  guard(id, ward = 4, first = null) { const q = this.squads[id]; if (q && q.ships.length && ward !== id && (q !== this.flag.q || ward !== 4)) { q.order = { type: 'guard', ward, first }; q.queue = []; } }
  stop(id) { const q = this.squads[id]; if (q && q.ships.length) { q.order = { type: 'hold', p: { ...q.c } }; q.queue = []; } }

  mine(id) { const q = this.squads[id]; if (q && q.type === 'haul' && q.ships.length) { q.order = { type: 'mine' }; q.queue = []; } }
  room(type) { return this.squads.filter(q => !q.side && q.type === type).reduce((n, q) => n + BUILD[type].cap - q.ships.length, 0) - this.queue.filter(b => b.type === type).length; }
  build(type) { const b = BUILD[type]; if (!b || this.ore < b.cost || this.flag.hp <= 0 || this.room(type) < 1 || this.queue.length > 4) return false; this.ore -= b.cost; this.spent += b.cost; this.queue.push({ type, t: b.time, T: b.time }); return true; }
  yard(dt) {
    const j = this.queue[0], f = this.flag; if (!j || f.hp <= 0 || (j.t -= dt) > 0) return; this.queue.shift();
    const q = this.squads.filter(q => !q.side && q.type === j.type).sort((a, b) => a.ships.length - b.ships.length)[0], T = TYPES[j.type], fresh = !q.ships.length;
    const s = { id: this.nid++, i: q.ships.length, side: 0, type: j.type, T, q, hp: T.hp, max: T.hp, sh: T.sh, quiet: 9, x: f.x, y: f.y - 70, z: f.z, vx: f.vx, vy: -20, vz: f.vz, fx: f.fx, fy: 0, fz: f.fz, cd: 1, away: 0, wx: 0, wy: 0, wz: 0, bank: 0, hot: 0, tgt: null };
    s.px = s.x; s.py = s.y; s.pz = s.z; s.pfx = s.fx; s.pfy = s.fy; s.pfz = s.fz; q.ships.push(s); this.ships.push(s); q.size0 = Math.max(q.size0, q.ships.length); this.built++; if (fresh) { q.c = P(s.x, s.y, s.z); q.order = { type: 'guard' }; } this.emit('built', { q });
  }
  // what is left to do, in order; k = progress 0..1, at = where to go
  goals() {
    const f = this.flag, near = dist(f, BEACON) < BEACON.zone;
    if (this.mission === 'halden') return [{ id: 'reach', k: near || this.light > 0 ? 1 : 0, at: BEACON }, { id: 'hold', k: this.light, at: near ? null : BEACON }, { id: 'ore', k: Math.min(1, this.mined / 250), side: 1 }];
    return [{ id: 'scan', k: this.scanned / SITES.length, n: `${this.scanned} of ${SITES.length}` }, { id: 'core', k: this.light, at: near ? null : BEACON }, { id: 'fuel', k: Math.min(1, this.mined / HERE.need), side: 1 }, { id: 'exit', k: this.ready ? 1 : 0, at: EXIT }];
  }
  goal() { return this.goals().find(g => g.k < 1 && !(g.side && g.id !== 'fuel')) || null; }

  // next arrival as the Forecaster shows it; eta is null until the clock that drives it is running
  forecast() { const n = this.wave, w = WAVES[n]; if (!w || this.over) return null; return { n, at: w.at, force: w.force, eta: w.t ? Math.max(0, w.t - this.t) : this.lit && w.light ? Math.max(0, (w.light - this.light) * WORK) : null }; }

  // --- step ---------------------------------------------------------------
  step() {
    const dt = DT; this.t += dt;
    for (const s of this.ships) { s.px = s.x; s.py = s.y; s.pz = s.z; s.pfx = s.fx; s.pfy = s.fy; s.pfz = s.fz; }
    for (const q of this.squads) {
      const n = q.ships.length; if (!n) continue;
      let x = 0, y = 0, z = 0; for (const s of q.ships) { x += s.x; y += s.y; z += s.z; }
      q.c = P(x / n, y / n, z / n);
      const o = q.order;
      if (o.type === 'move' && dist(q.c, o.p) < 26 + TYPES[q.type].r * .4) {
        if (q.queue.length) { if (!SITES.some((p, i) => this.scan[i] < 1 && dist(q.c, p) < 120)) o.p = q.queue.shift(); } else q.order = { type: 'hold', p: o.p };
      }
      if ((o.type === 'attack' || o.type === 'intercept') && !this.squads[o.id].ships.length) q.order = { type: 'hold', p: { ...q.c } };
      if (o.first != null && !this.squads[o.first].ships.length) o.first = null;
      if (o.type === 'guard' && o.ward != null && !this.squads[o.ward].ships.length) q.order = { type: 'hold', p: { ...q.c } };
      if (q.side && !q.seen && this.ships.some(s => !s.side && dist(s, q.c) < (s === this.flag ? SENSOR_FLAG : SENSOR))) { q.seen = true; this.emit('contact', { q }); }
      if (q.side && (q.think -= dt) < 0) { q.think = 1.2; this.think(q); }
    }
    for (const s of this.ships) this.ship(s, dt);
    this.separate(dt);
    for (const s of this.ships) { s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; }
    this.flyShots(dt);
    this.support(dt);
    this.yard(dt);
    this.bury();
    this.script(dt);
  }

  think(q) {
    const foes = this.alive(0); if (!foes.length) return;
    if (q.sentry) {
      const near = foes.some(f => dist(f.c, q.c) < 360) || q.ships.some(s => s.hp < s.max) || q.ships.length < q.size0;
      if (!near) return; q.sentry = false; this.emit('sentry');
    }
    const cls = TYPES[q.type].cls; let best = null, bs = 1e9;
    for (const f of foes) {
      const fc = TYPES[f.type].cls; let d = dist(f.c, q.c) / (VS[cls][fc] * (fc === 'capital' ? (cls === 'fighter' ? .7 : 1.9) : 1));
      if (q.order.type === 'attack' && q.order.id === f.id) d *= .7;
      if (d < bs) { bs = d; best = f; }
    }
    if (best) q.order = { type: 'attack', id: best.id };
  }

  nearest(s, squad, max = 1e9) {
    let b = null, bd = max;
    for (const e of squad ? squad.ships : this.ships) { if (e.side === (s.side ?? 0)) continue; const d = dist(s, e) - e.T.r * .6; if (d < bd) { bd = d; b = e; } }
    return b;
  }

  ship(s, dt) {
    const T = s.T, q = s.q, o = q.order, slot = this.slot(T, q.ships.indexOf(s), q.ships.length);
    s.cd -= dt; s.away -= dt; s.hot = Math.max(0, s.hot - dt * 2);
    let goal = null, foe = null, chase = false;
    if (T.cls === 'hauler') {
      const f = this.flag;
      if (o.type === 'mine' || o.type === 'guard') {
        if (s.load >= 30 || f.hp <= 0) { goal = P(f.x - f.fx * 20, f.y - 62, f.z - f.fz * 20 + (s.i ? 34 : -34)); if (dist(s, goal) < 40 && f.hp > 0) { this.ore += s.load; this.mined += s.load; this.emit('ore', { s }); s.load = 0; s.rock = null; } }
        else { if (!s.rock) { const a = this.rnd() * 6.283, k = .35 + this.rnd() * .5; s.rock = P(STORM.x + Math.cos(a) * STORM.a * k, STORM.y + (this.rnd() - .5) * STORM.b * .8, STORM.z + Math.sin(a) * STORM.a * k); } goal = s.rock; s.digging = dist(s, goal) < 26; if (s.digging) s.load = Math.min(30, (s.load || 0) + dt * 5); }
        if (goal !== s.rock) s.digging = false;
      } else { goal = P(o.p.x + slot.x, o.p.y + slot.y, o.p.z + slot.z); s.digging = false; }
    } else if (o.type === 'attack') { foe = this.nearest(s, this.squads[o.id]); chase = true; }
    else if (o.type === 'intercept') {
      const e = this.squads[o.id], n = this.nearest(s, e);
      if (n && dist(s, n) < T.range * 1.25 + n.T.r) { foe = n; chase = true; } else { const m = o.meet = this.meet(q, e); goal = P(m.x + slot.x, m.y + slot.y, m.z + slot.z); }
    } else if (o.type === 'defend') {
      const reach = T.range * 1.25, f = o.first != null ? this.nearest(o.p, this.squads[o.first]) : null; let e = f && dist(f, o.p) < reach + f.T.r ? f : null;
      if (!e) { const n = this.nearest(s, null, reach); if (n && dist(n, o.p) < reach + n.T.r) e = n; }
      if (e) { foe = e; chase = T.cls === 'fighter' || T.cls === 'corvette'; }
      goal = P(o.p.x + slot.x, o.p.y + slot.y, o.p.z + slot.z);
    } else if (o.type === 'guard') {
      const wq = this.squads[o.ward ?? 4], f = wq.ships.length === 1 ? wq.ships[0] : { side: 0, ...wq.c, T: TYPES[wq.type] }, first = o.first != null ? this.nearest(f, this.squads[o.first]) : null;
      const e = first && dist(first, f) < 620 ? first : this.nearest(f, null, 430), R = 85 + f.T.r * .95;
      if (e) { foe = this.nearest(s, e.q); chase = true; }
      else { const a = q.id * 1.7 + .6; goal = P(f.x + Math.cos(a) * R + slot.x, f.y + 30 + (q.id % 2) * 45 - 40 + slot.y, f.z + Math.sin(a) * R + slot.z); }
    } else if (o.type === 'hold') {
      const e = T.aggro ? this.nearest(s, null, T.aggro) : null;
      if (e && dist(e, o.p) < T.aggro + 90) { foe = e; chase = true; }
      goal = P(o.p.x + slot.x, o.p.y + slot.y, o.p.z + slot.z);
    } else goal = P(o.p.x + slot.x, o.p.y + slot.y, o.p.z + slot.z);
    if (!foe && T.range) foe = this.nearest(s, null, T.range);
    s.tgt = foe;

    // Where to go, how fast, where to look.
    let dx, dy, dz, want = 0, look = null;
    const d = foe ? dist(s, foe) : 1e9;
    if (chase && foe) {
      if (T.cls === 'fighter') {                                   // attack runs: dive in, break off, come round again
        if (d < 34 + foe.T.r && s.away <= 0) {
          s.away = 1.1 + this.rnd() * .9;
          s.wx = s.fx + (this.rnd() - .5) * 1.8; s.wy = s.fy + (this.rnd() - .5) * 1.8; s.wz = s.fz + (this.rnd() - .5) * 1.8;
        }
        if (s.away > 0) { dx = s.wx; dy = s.wy; dz = s.wz; }
        else { const l = d / 220; dx = foe.x + foe.vx * l - s.x; dy = foe.y + foe.vy * l - s.y; dz = foe.z + foe.vz * l - s.z; }
        want = T.speed;
      } else if (T.cls === 'corvette') {                           // circle the target inside gun range
        const R = T.range * .62 + foe.T.r * .5, ux = (s.x - foe.x) / d, uy = (s.y - foe.y) / d, uz = (s.z - foe.z) / d, w = s.i % 2 ? 1 : -1;
        dx = foe.x + ux * R - uz * 70 * w - s.x; dy = foe.y + uy * R * .8 + Math.sin(this.t * .5 + s.i) * 40 - s.y; dz = foe.z + uz * R + ux * 70 * w - s.z;
        want = T.speed * (d > T.range ? 1 : .75);
      } else {
        const hold = T.range * .8 + foe.T.r * .5;
        dx = foe.x - s.x + slot.x; dy = foe.y - s.y + slot.y; dz = foe.z - s.z + slot.z; want = d > hold ? T.speed : 0; look = foe;
      }
    } else if (goal) {
      dx = goal.x - s.x; dy = goal.y - s.y; dz = goal.z - s.z;
      const g = len(dx, dy, dz); want = Math.min(T.speed, g * .7); if (g < 6) { want = 0; look = T.nose && foe ? foe : null; }
      if (o.type === 'move' && q.ships.length > 1) want = Math.min(want, T.speed * .92);
      if (T.beam && foe && g < 120) look = foe;
    }
    if (look) { dx = look.x - s.x; dy = look.y - s.y; dz = look.z - s.z; }
    if (dx !== undefined && (want > .5 || look)) {
      const l = len(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      if (T.cls === 'capital' || T.cls === 'frigate') { dy = Math.max(-.45, Math.min(.45, dy)); }
      const k = Math.min(1, T.turn * dt * 1.4), ox = s.fx, oz = s.fz;
      s.fx += (dx - s.fx) * k; s.fy += (dy - s.fy) * k; s.fz += (dz - s.fz) * k;
      const m = len(s.fx, s.fy, s.fz) || 1; s.fx /= m; s.fy /= m; s.fz /= m;
      s.bank += ((ox * s.fz - oz * s.fx) / dt * .55 - s.bank) * Math.min(1, dt * 4);
    } else s.bank *= 1 - dt * 2;
    // Small craft fly along their nose; big ships may also slide, so height orders always work.
    const big = T.cls === 'capital' || T.cls === 'frigate';
    let tx, ty, tz;
    if (big && goal && !(chase && foe)) { const l = len(goal.x - s.x, goal.y - s.y, goal.z - s.z) || 1; tx = (goal.x - s.x) / l * want; ty = (goal.y - s.y) / l * want; tz = (goal.z - s.z) / l * want; }
    else if (big && foe) { const l = d || 1; tx = (foe.x - s.x) / l * want; ty = (foe.y - s.y) / l * want; tz = (foe.z - s.z) / l * want; }
    else { tx = s.fx * want; ty = s.fy * want; tz = s.fz * want; }
    const a = Math.min(1, dt * (big ? .7 : 2.8));
    s.vx += (tx - s.vx) * a; s.vy += (ty - s.vy) * a; s.vz += (tz - s.vz) * a;

    if (s.cd <= 0 && T.range) {
      let e = foe; if (!e || dist(s, e) - e.T.r > T.range) e = T.nose ? null : this.nearest(s, null, T.range);
      if (e) {
        const l = dist(s, e) || 1, aim = ((e.x - s.x) * s.fx + (e.y - s.y) * s.fy + (e.z - s.z) * s.fz) / l;
        if (!T.nose || aim > .9) this.fire(s, e, l);
      }
    }
  }

  fire(s, e, d) {
    const T = s.T; s.cd = T.gap * (.8 + this.rnd() * .4);
    const evade = e.T.cls === 'fighter' ? .75 : 1, hit = this.rnd() < T.hit * evade;
    const dmg = T.dmg * VS[T.cls][e.T.cls] * (s.side ? this.k : 1);
    if (T.beam) { this.hurt(e, dmg, s); this.emit('beam', { s, e, side: s.side, big: T.cls === 'capital' }); }
    else {
      const m = hit ? 0 : 14;
      this.shots.push({ x: s.x, y: s.y, z: s.z, e, hit, dmg, side: s.side, from: s, t: 0, T: Math.max(.08, d / 520), sx: s.x, sy: s.y, sz: s.z, ox: (this.rnd() - .5) * (m + e.T.r), oy: (this.rnd() - .5) * (m + e.T.r), oz: (this.rnd() - .5) * (m + e.T.r) });
      this.emit('shot', { s });
    }
  }
  hurt(e, dmg, by) {
    e.quiet = 0; if (e.sh > 0) { const a = Math.min(e.sh, dmg * (by?.T.beam ? .5 : 1)); e.sh -= a; dmg -= a; this.emit('shield', { s: e, down: e.sh <= 0 }); }
    e.hp -= dmg; if (dmg > .01) e.hot = 1; if (e.side && e.q.sentry) e.q.think = 0; if (e === this.flag) this.flagHit = this.t; }
  flyShots(dt) {
    let n = 0;
    for (const b of this.shots) {
      b.t += dt; const k = Math.min(1, b.t / b.T), e = b.e;
      b.lx = b.x; b.ly = b.y; b.lz = b.z;
      b.x = b.sx + (e.x + b.ox - b.sx) * k; b.y = b.sy + (e.y + b.oy - b.sy) * k; b.z = b.sz + (e.z + b.oz - b.sz) * k;
      if (k >= 1) { if (b.hit && e.hp > 0) { this.hurt(e, b.dmg, b.from); this.emit('hit', { x: b.x, y: b.y, z: b.z }); } } else this.shots[n++] = b;
    }
    this.shots.length = n;
  }
  separate(dt) {
    const S = this.ships;
    for (let i = 0; i < S.length; i++) {
      const a = S[i];
      for (let j = i + 1; j < S.length; j++) {
        const b = S[j], dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, r = a.T.r + b.T.r, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2) || 1, f = (r - d) / r * 110 * dt / d, ma = b.T.r / r * 2, mb = a.T.r / r * 2;
        a.vx += dx * f * ma; a.vy += dy * f * ma; a.vz += dz * f * ma; b.vx -= dx * f * mb; b.vy -= dy * f * mb; b.vz -= dz * f * mb;
      }
      const dx = a.x - BEACON.x, dy = a.y - BEACON.y, dz = a.z - BEACON.z, d = len(dx, dy, dz) || 1, r = BEACON.r + a.T.r;
      if (d < r) { const f = (r - d) / r * 160 * dt / d; a.vx += dx * f; a.vy += dy * f; a.vz += dz * f; }
    }
  }
  support(dt) {
    this.burning = false;
    const f = this.flag;
    for (const s of this.ships) {
      if (s.T.sh && (s.quiet += dt) > 5) s.sh = Math.min(s.T.sh, s.sh + s.T.sh * .12 * dt);
      if (s.side) continue;
      if (inStorm(s) && s.T.cls !== 'hauler') { s.hp -= s.max * .025 * dt; s.hot = .6; this.burning = true; }
      else if (f.hp > 0 && s !== f && s.hp < s.max && dist(s, f) < 230) s.hp = Math.min(s.max, s.hp + s.max * .008 * dt);
    }
  }
  bury() {
    for (const s of this.ships) if (s.hp <= 0) {
      s.q.ships.splice(s.q.ships.indexOf(s), 1);
      if (s.side) this.kills++; else this.lost++;
      this.emit('boom', { s, last: !s.q.ships.length });
    }
    this.ships = this.ships.filter(s => s.hp > 0);
  }
  script(dt) {
    if (this.over) return;
    const f = this.flag, near = f.hp > 0 && dist(f, BEACON) < BEACON.zone;
    SITES.forEach((p, i) => {
      if (this.scan[i] >= 1 || !this.ships.some(s => !s.side && s.T.cls !== 'hauler' && dist(s, p) < 130)) return;
      this.scan[i] = Math.min(1, this.scan[i] + dt / 6); if (this.scan[i] >= 1) { this.scanned++; this.emit('scan', { i, n: this.scanned }); }
    });
    this.found = this.scanned >= SITES.length; this.lit = near && this.found && this.light < 1;
    if (this.lit) { if (!this.light) this.emit('relight'); this.light = Math.min(1, this.light + dt / WORK); if (this.light >= 1) this.emit('worked'); }
    const w = WAVES[this.wave];
    if (w && (w.t ? this.t >= w.t : w.scan ? this.scanned >= w.scan : this.light >= w.light)) {
      const n = ++this.wave; let at = w.at;
      if (w.alt && this.squads.filter(q => !q.side && q.ships.length && TYPES[q.type].range && q !== f.q && dist(q.c, w.at) < 560).length >= 2) { at = w.alt; this.wrong = true; }
      w.force.forEach(([k, c], i) => this.add(1, k, c, P(at.x + i * 60, at.y - i * 50, at.z + i * 60), TYPES[k].name)); this.emit('wave', { n, wrong: at !== w.at });
    }
    if (this.light >= 1 && !this.ready && (!HERE.exit || this.mined >= HERE.need && dist(f, EXIT) < 170)) { this.ready = true; this.emit('ready'); }
    if (this.ready && !this.ask) { this.over = 'won'; this.emit('won'); for (const s of this.ships) if (s.side) s.hp = 0; this.bury(); }
    else if (f.hp <= 0) { this.over = 'lost'; this.emit('lost'); }
  }
}
