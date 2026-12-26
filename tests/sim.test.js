import { fresh, clean, dock, finish, mood, open, ready, FULL } from '../src/campaign.js';
import { clips, LINES, JOURNEY, PLACES, MISSION, GUIDE, BARKS } from '../src/story.js';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { Battle, BEACON, BUILD, WAVES, STORM, TYPES, SITES, EXIT, setMission, dist, inStorm, crossesStorm } from '../src/sim.js';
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

describe('shields', () => {
  const hit = (type, by) => { const b = new Battle(), s = b.ships.find(s => s.type === type); b.hurt(s, 50, { T: TYPES[by] }); return [b, s]; };
  it('stop gunfire completely while they last', () => { const [, s] = hit('ward', 'needle'); expect(s.hp).toBe(TYPES.ward.hp); expect(s.sh).toBe(TYPES.ward.sh - 50); });
  it('let half of a beam through', () => { const [, s] = hit('lance', 'cutter'); expect(s.hp).toBe(TYPES.lance.hp - 25); });
  it('interceptors have none, and shields recover after five quiet seconds', () => { const [, d] = hit('dart', 'needle'); expect(d.hp).toBe(20); const [b, s] = hit('ever', 'needle'); run(b, 4); const low = s.sh; expect(low).toBeLessThan(TYPES.ever.sh); run(b, 4); expect(s.sh).toBeGreaterThan(low); });
});
describe('Cold Harbour', () => {
  const play = () => { const b = new Battle({ seed: 4, level: 'calm', mission: 'harbour' }); b.ask = true; const via = [[0, 0], [1, 1], [0, 2]]; b.move(0, SITES[0]); b.move(0, SITES[2], true); b.move(1, SITES[1]); [2, 3].forEach(i => b.guard(i)); let at = 0;
    for (let i = 0; i < 700 * 30 && !b.over && !b.ready; i++) { b.step(); if (b.found && at === 0) { at = 1; [0, 1].forEach(i => b.guard(i)); b.move(4, { x: BEACON.x - 190, y: BEACON.y + 40, z: BEACON.z + 140 }); } if (b.light >= 1 && b.mined >= 200 && at === 1) { at = 2; b.move(4, EXIT); } } return b; };
  it('can be finished: signals, core, fuel, and back to the gate', () => { const b = play(); expect(b.scanned).toBe(3); expect(b.mined).toBeGreaterThanOrEqual(200); expect(b.ready).toBe(true); });
  it('goals follow in order', () => { const b = new Battle({ mission: 'harbour' }); expect(b.goal().id).toBe('scan'); b.scanned = 3; expect(b.goal().id).toBe('core'); b.light = 1; expect(b.goal().id).toBe('fuel'); b.mined = 200; expect(b.goal().id).toBe('exit'); });
  it('the wreck cannot be worked on before the signals are read', () => { const b = new Battle({ mission: 'harbour' }); Object.assign(b.flag, { x: BEACON.x - 200, y: BEACON.y, z: BEACON.z }); run(b, 3); expect(b.light).toBe(0); setMission('halden'); });
});
describe('campaign', () => {
  const battle = () => { const b = new Battle(); b.ore = 400; b.squads[0].ships.length = 1; b.squads[6].seen = true; return b; };
  it('carries survivors and kept ore over', () => { const c = finish(fresh(), 'halden', battle(), .5); expect(c.fleet.flint).toBe(1); expect(c.ore).toBe(200); expect(c.sent).toBe(200); expect(c.met).toContain('needle'); const b = new Battle({ mission: 'harbour', fleet: c.fleet, ore: c.ore }); expect(b.squads[0].ships.length).toBe(1); expect(b.ore).toBe(200); setMission('halden'); });
  it('Calder gives back according to what it got', () => { const a = dock(finish(fresh(), 'halden', battle(), 0)), z = dock({ ...finish(fresh(), 'halden', battle(), 1), sent: 600 }); expect(mood(a)).toBe(0); expect(a.fleet.flint).toBe(3); expect(z.fleet.flint).toBe(7); });
  it('never leaves the player without ships', () => { const r = ready({ ...fresh(), fleet: { flint: 0, tinder: 0, ward: 0, lance: 0, haul: 0 } }); for (const k in r.fleet) expect(r.fleet[k]).toBeGreaterThan(0); });
  it('survives damaged saves', () => { expect(clean(null)).toEqual(fresh()); const c = clean({ v: 1, at: 'mars', fleet: { flint: 99, ward: 'x' }, ore: -5, met: ['dragon', 'needle'] }); expect(c.at).toBe('calder'); expect(c.fleet.flint).toBe(8); expect(c.fleet.ward).toBe(FULL.ward); expect(c.ore).toBe(0); expect(c.met).toEqual(['needle']); });
  it('opens places in order', () => { expect(open(fresh(), 'harbour', PLACES.harbour)).toBe(false); expect(open({ ...fresh(), done: { halden: true } }, 'harbour', PLACES.harbour)).toBe(true); expect(open(fresh(), 'far', PLACES.far)).toBe(false); });
});
describe('script', () => {
  it('every spoken line has a recording', () => { const v = JSON.parse(readFileSync('public/audio/voice.json')); for (const k in clips()) expect(v[k], k).toBeTruthy(); });
  it('journeys and guide use existing lines', () => { for (const j of Object.values(JOURNEY)) for (const [l] of j) expect(LINES[l], l).toBeTruthy(); for (const k in GUIDE) { expect(LINES[GUIDE[k].line]).toBeTruthy(); expect(TYPES[k]).toBeTruthy(); } });
  it('every goal in the rules has words', () => { for (const id of ['halden', 'harbour']) { const b = new Battle({ mission: id }); for (const g of b.goals()) expect(MISSION[id].goals[g.id], g.id).toBeTruthy(); } setMission('halden'); });
  it('every pilot can answer every order', () => { for (const w in BARKS) for (const k of ['select', 'move', 'attack', 'intercept', 'guard', 'back', 'defend', 'cancel', 'leg']) expect(BARKS[w][k]?.length, w + k).toBeGreaterThan(0); });
});
