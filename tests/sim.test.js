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
