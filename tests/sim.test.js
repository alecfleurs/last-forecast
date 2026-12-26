import { describe, it, expect } from 'vitest';
import { Battle, BEACON, BUILD, WAVES, STORM, TYPES, dist, inStorm, crossesStorm } from '../src/sim.js';
const over = { x: 360, y: 330, z: -250 }, park = { x: BEACON.x - 170, y: BEACON.y, z: BEACON.z + 110 };
const run = (b, s) => { for (let i = 0; i < s * 30 && !b.over && !b.ready; i++) b.step(); return b; };
const escort = b => { b.move(4, over); b.move(4, park, true); [0, 1, 2, 3].forEach(i => b.guard(i)); return b; };

describe('mission one', () => {
  it('is deterministic for a seed', () => { const f = () => { const b = run(escort(new Battle({ seed: 5 })), 90); return [b.ore, b.lost, b.kills, b.flag.hp]; }; expect(f()).toEqual(f()); });
  it('loses the flagship when it goes alone through the debris', () => { const b = new Battle({ seed: 3 }); b.move(4, park); run(b, 400); expect(b.over).toBe('lost'); });
  it('opens the gate with an escort over the debris', () => { const b = run(escort(new Battle({ seed: 3, level: 'calm' })), 400); expect(b.over).toBe('won'); });
  it('waits for the choice when asked to', () => { const b = new Battle({ seed: 3, level: 'calm' }); b.ask = true; run(escort(b), 400); expect(b.ready).toBe(true); expect(b.over).toBe(null); });
  it('the straight line crosses the debris, level flight above it does not', () => { expect(crossesStorm({ x: 0, y: 0, z: 0 }, park)).toBe(true); expect(crossesStorm({ x: 0, y: over.y, z: 0 }, over)).toBe(false); expect(inStorm(STORM)).toBe(true); });
});
describe('orders', () => {
  it('reaches a point above the start level', () => { const b = new Battle({ seed: 2 }), p = { x: -200, y: 260, z: 150 }; b.move(0, p); run(b, 14); expect(dist(b.squads[0].c, p)).toBeLessThan(60); });
  it('flies waypoints in order', () => { const b = new Battle({ seed: 2 }); b.move(2, { x: -150, y: 0, z: 100 }); b.move(2, { x: -150, y: 200, z: 100 }, true); run(b, 25); expect(b.squads[2].c.y).toBeGreaterThan(130); });
  it('never lets haulers attack', () => { const b = new Battle(); b.attack(5, 6); expect(b.squads[5].order.type).toBe('mine'); });
});
describe('ore and building', () => {
  it('haulers bring ore home', () => { const b = run(new Battle({ seed: 4 }), 40); expect(b.mined).toBeGreaterThan(0); });
  it('charges for a ship, builds it and joins it to a squad', () => { const b = new Battle({ seed: 4 }); b.ore = 200; const n = b.squads[2].ships.length; expect(b.build('ward')).toBe(true); expect(b.ore).toBe(200 - BUILD.ward.cost); run(b, BUILD.ward.time + .2); expect(b.squads[2].ships.length).toBe(n + 1); });
  it('refuses without ore or berth', () => { const b = new Battle(); b.ore = 0; expect(b.build('dart')).toBe(false); b.ore = 9999; for (let i = 0; i < 4; i++) b.build('dart'); expect(b.room('dart')).toBe(0); expect(b.build('dart')).toBe(false); });
  it('every preparation leaves room to build', () => { for (const prep of ['ward', 'lance', 'ore']) { const b = new Battle({ prep }); for (const k in BUILD) expect(b.room(k)).toBeGreaterThan(0); } });
});
describe('forecast', () => {
  it('first arrival comes at the shown place and time', () => { const b = new Battle({ seed: 6 }), f = b.forecast(), n = b.squads.length; run(b, f.eta + .1); expect(b.wave).toBe(1); expect(dist(b.squads[n].c, WAVES[0].at)).toBeLessThan(40); });
  const third = camp => { const b = new Battle({ seed: 6 }); b.wave = 2; b.light = .5; const w = WAVES[2]; if (camp) for (const i of [0, 2]) for (const s of b.squads[i].ships) Object.assign(s, w.at); const n = b.squads.length; b.step(); return [b, b.squads[n]]; };
  it('holds when nobody waits for it', () => { const [b, q] = third(false); expect(b.wrong).toBeFalsy(); expect(q.type).toBe('sable'); expect(q.ships[0].y).toBeGreaterThan(900); });
  it('breaks when two squads wait at the predicted point', () => { const [b, q] = third(true); expect(b.wrong).toBe(true); expect(q.ships[0].y).toBeLessThan(0); });
});
it('every ship class has complete numbers', () => { for (const k in TYPES) for (const f of ['hp', 'speed', 'turn', 'range', 'dmg', 'gap', 'size', 'r']) expect(Number.isFinite(TYPES[k][f]), `${k}.${f}`).toBe(true); });

describe('target orders', () => {
  // one enemy squad far out, heading for Evermore, nothing else alive
  const set = (type = 'needle', n = 3, at = { x: 900, y: 0, z: 0 }) => { const b = new Battle({ seed: 9, level: 'calm' }); for (const q of b.squads) if (q.side) q.ships = []; b.ships = b.ships.filter(s => !s.side); b.wave = 3; const e = b.add(1, type, n, at, 'X'); e.think = 0; return [b, e]; };
  it('a contact counts as detected only inside sensor range', () => { const [b, e] = set('needle', 3, { x: 1500, y: 0, z: 0 }); b.step(); expect(e.seen).toBeFalsy(); run(b, 12); expect(e.seen).toBe(true); expect(b.events.filter(v => v.type === 'contact').length).toBe(1); });
  it('intercept meets the enemy between it and its prey', () => { const [b, e] = set('cutter', 2); b.step(); b.step(); const w = b.prey(e).c, m = b.meet(b.squads[0], e); expect(dist(m, w)).toBeLessThan(dist(e.c, w)); expect(dist(m, e.c) + dist(m, w)).toBeCloseTo(dist(e.c, w), 0); });
  it('intercept stops raiders farther from Evermore than guarding does', () => { const near = f => { const [b, e] = set('cutter', 2, { x: 1000, y: 60, z: 0 }); f(b, e.id); let m = 1e9; for (let i = 0; i < 1500 && e.ships.length; i++) { b.step(); if (e.ships.length) m = Math.min(m, dist(e.c, b.flag)); } return m; }; expect(near((b, id) => [0, 1, 2, 3].forEach(i => b.intercept(i, id)))).toBeGreaterThan(near((b, id) => [0, 1, 2, 3].forEach(i => b.guard(i, 4, id)))); });
  it('defend holds its place while attack leaves it', () => { const go = f => { const [b, e] = set('cutter', 2, { x: 800, y: 0, z: 0 }); e.sentry = true; e.think = 1e9; const c = { ...b.squads[3].c }; f(b, e.id); run(b, 8); return dist(b.squads[3].c, c); }; expect(go((b, id) => b.defend(3, id))).toBeLessThan(30); expect(go((b, id) => b.attack(3, id))).toBeGreaterThan(120); });
  it('guard can protect a squad other than Evermore', () => { const [b] = set('needle', 1, { x: 9000, y: 0, z: 0 }); b.move(1, { x: -700, y: 100, z: 300 }); b.guard(2, 1); run(b, 25); expect(dist(b.squads[2].c, b.squads[1].c)).toBeLessThan(260); });
  it('orders end when the target is gone', () => { const [b, e] = set('needle', 1, { x: 500, y: 0, z: 0 }); b.intercept(0, e.id); b.defend(3, e.id); for (const s of e.ships) s.hp = 0; run(b, .2); expect(b.squads[0].order.type).toBe('hold'); expect(b.squads[3].order.first).toBe(null); });
});
