// Campaign state as plain data: where the fleet is, what it has, what home got. No graphics, tested in Node.
export const FULL = { flint: 6, tinder: 6, ward: 4, lance: 2, haul: 2 };
const CAP = { flint: 8, tinder: 8, ward: 8, lance: 4, haul: 3 }, KEYS = Object.keys(FULL);
// smallest fleet Calder can put together, by how well it is doing
const DOCK = [[3, 3, 2, 1, 1], [4, 4, 3, 1, 2], [6, 6, 4, 2, 2], [7, 7, 6, 3, 2]];
export const fresh = () => ({ v: 1, at: 'calder', done: {}, fleet: { ...FULL }, ore: 40, sent: 0, met: [], seen: {} });
export const mood = c => c.sent >= 500 ? 3 : c.sent >= 250 ? 2 : c.sent > 0 ? 1 : 0;
const n = (v, d, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d;
// saved data can be old or damaged: keep only what makes sense
export function clean(c) {
  const f = fresh(); if (!c || typeof c !== 'object' || c.v !== 1) return f;
  return { v: 1, at: ['calder', 'halden', 'harbour'].includes(c.at) ? c.at : 'calder', done: { halden: !!c.done?.halden, harbour: !!c.done?.harbour }, fleet: Object.fromEntries(KEYS.map(k => [k, n(c.fleet?.[k], FULL[k], 0, CAP[k])])), ore: n(c.ore, 40, 0, 9999), sent: n(c.sent, 0, 0, 99999), met: Array.isArray(c.met) ? c.met.filter(t => ['needle', 'lurch', 'cutter', 'sable'].includes(t)) : [], seen: c.seen && typeof c.seen === 'object' ? { ...c.seen } : {} };
}
export const open = (c, id, place) => !place.locked && (!place.need || !!c.done[place.need]);
// in the field there is always a handful of ships left to fight with
export const ready = c => ({ ...c, fleet: Object.fromEntries(KEYS.map((k, i) => [k, Math.max(c.fleet[k], DOCK[0][i])])) });
export function dock(c) { const d = DOCK[mood(c)], first = !c.done.halden; return { ...c, at: 'calder', fleet: Object.fromEntries(KEYS.map((k, i) => [k, Math.max(c.fleet[k], first ? FULL[k] : d[i])])) }; }
export function finish(c, id, b, share) {
  const home = Math.round(b.ore * share), q = b.squads;
  return { ...c, at: id, done: { ...c.done, [id]: true }, ore: Math.round(b.ore) - home, sent: c.sent + home, fleet: { flint: q[0].ships.length, tinder: q[1].ships.length, ward: q[2].ships.length, lance: q[3].ships.length, haul: q[5].ships.length }, met: [...new Set([...c.met, ...q.filter(s => s.side && s.seen).map(s => s.type)])] };
}
