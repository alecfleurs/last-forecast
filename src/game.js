import * as T from 'three';
import { APP_VERSION } from './version.js';
import { Battle, TYPES, BEACON, STORM, EXIT, SITES, BUILD, DT, dist, crossesStorm, setMission } from './sim.js';
import * as A from './audio.js';
import * as K from './campaign.js';
import { CREW, PILOT, BARKS, LINES, GUIDE, PLACES, ROUTES, MISSION, JOURNEY } from './story.js';
import { V, clamp, R, cam, S, ctx as H, fx, resize, render, light, ships, lamp, dead, setPlace, scenery, approach, effects, seg, ring, puff, boom, smoke, flare, drop, FRIEND, ENEMY } from './gfx.js';
const $ = i => document.getElementById(i), rn = k => (Math.random() - .5) * 2 * k;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lastforecast'))?.[k] ?? d; } catch { return d; } }, set(k, v) { try { const o = JSON.parse(localStorage.getItem('lastforecast') || '{}'); o[k] = v; localStorage.setItem('lastforecast', JSON.stringify(o)); } catch {} } };
const BLUE = '#9fd8ff', INK = '#eef2f4', FOE = '#ff8a5c', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const buzz = n => { try { navigator.vibrate?.(n); } catch {} };

// ---------- state ----------
let B, mode = 'start', speed = 1, level = store.get('level', 'normal'), sel = new Set(), acc = 0, now = 0, place = null, radio = [], radioT = 0, coach = -1, st, beams = [], fire = 0, wide = false, back = null, uiT = 0, overT = 0, ending = '', chain = false, aim = null, dockTop = 0, hotT = -99, goalId = '', hullWarn = 0, prep = store.get('prep', 'ward'), split = 0;
const C = { t: V(0, 10, 0), g: V(0, 10, 0), yaw: -.62, pitch: .3, d: 430, gd: 430, gp: null, follow: 4, vy: 0, vp: 0 };
const newStats = () => ({ hold: 0, drag: 0, lift: 0, height: 0, way: 0, attack: 0, intercept: 0, guard: 0, defend: 0, view: 0, full: 0, cancel: 0, storm: 0, maxH: 0, frames: 0, ft: 0, slow: 0, pause: 0, looks: 0, first: null });
const GLYPH = { dart: 'M0-6L5 5 0 2-5 5Z', ward: 'M0-6L6 0 0 6-6 0Z', lance: 'M-2-7H2V-1L6 6H-6L-2-1Z', haul: 'M-6-5H6V1H3V6H-3V1H-6Z', ever: 'M-3-8H3V-2H8V3H3V8H-3V3H-8V-2H-3Z', needle: 'M0-6L5 5 0 2-5 5Z', lurch: 'M0-6L6 0 0 6-6 0Z', cutter: 'M-2-7H2V-1L6 6H-6L-2-1Z', sable: 'M-7-8H-3V8H-7ZM3-8H7V8H3ZM-3-2H3V2H-3Z' }, PATH = {}; for (const k in GLYPH) PATH[k] = new Path2D(GLYPH[k]);
const act = () => place && !place.done;
const headYaw = t => Math.atan2(-t.x, -t.z);
function begin(id) {
  B = new Battle({ mission: id, level, prep, fleet: K.ready(camp).fleet, ore: camp.ore, seed: 1 + Math.floor(Math.random() * 9999) }); B.ask = true; st0 = B.fleet0; setPlace(id); scenery(id); mode = 'play'; acc = fire = 0; st = newStats(); drop(); beams = []; hushRadio(); setSpeed(1); sel = new Set(); aim = null; endPlace(); wide = chain = false; ids = ''; hotT = -99; goalId = ''; hullWarn = 0; $('goals').hidden = S.W < 760;
  Object.assign(C, { yaw: headYaw(BEACON) + .35, pitch: .34, gd: W() ? 560 : 470, follow: 4, gp: null }); show('play');
  $('cards').innerHTML = [0, 1, 2, 3, 4, 5].map(i => { const q = B.squads[i]; return `<button class="card" data-q="${i}" aria-pressed="false" aria-label="${q.name}"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${GLYPH[q.type]}"/></svg><span>${q.name}</span><em></em><span class="bar"><i></i></span>${TYPES[q.type].sh ? '<span class="bar sh"><i></i></span>' : ''}</button>`; }).join('') + '<button class="card" data-q="all" aria-pressed="false"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-9-3H-3V3H-9ZM-3 0ZM-1-3H3V3H-1ZM5-3H9V3H5Z"/></svg><span>All</span></button>';
  coach = store.get('coached5', 0) ? -1 : store.get('coached4', 0) || camp.done.halden ? 4 : 0; say(id === 'halden' ? 'm1_start' : 'm2_start');
}
const W = () => S.W < S.H;
// radio: story lines wait their turn, are shown as text and spoken
const say = (id, urgent) => { if (radio.includes(id)) return; urgent ? radio.unshift(id) : radio.push(id); };
function hushRadio() { radio = []; radioT = 0; $('radio').hidden = true; A.hush(); }
const readT = id => 1.9 + LINES[id][1].length * .046;
// the pilot of the first chosen squad confirms the order
function bark(kind, who) { if (!who.length) return; const p = PILOT[who[0]], n = BARKS[p][kind]?.length; if (n) A.answer(p, kind, n); }
function showCoach() { $('coach').hidden = coach < 0; if (coach >= 0) { $('coachT').textContent = LINES['c_' + coach][1]; say('c_' + coach); } }
function tip(n) { if (coach !== n) return; coach++; if (coach > 5) { coach = -1; store.set('coached5', 1); } showCoach(); }
$('skip').onclick = () => { coach = -1; store.set('coached5', 1); showCoach(); };

// ---------- orders ----------
const mine = () => [...sel].filter(i => B.squads[i].ships.length);
function centre(ids = mine()) { const c = V(); ids.forEach(i => c.add(B.squads[i].c)); return ids.length ? c.multiplyScalar(1 / ids.length) : c; }
function select(i, more) { uiT = 0; if (aim !== null && i !== 'all') more = true; chain = false; endPlace(); if (i === 'all') sel = new Set([0, 1, 2, 3].filter(k => B.squads[k].ships.length)); else { if (!B.squads[i].ships.length) return; if (more) sel.has(i) ? sel.delete(i) : sel.add(i); else sel = new Set([i]); } if (aim === null) bark('select', i === 'all' ? [0] : [i]); tip(0); }
// one gesture: marker appears, drag places it, release sends. Afterwards the height strip still edits the order.
function startPlace(sx, sy, how) {
  const ids = mine(); if (!ids.length) { say('e_who', 1); return; }
  const legs = {}; if (chain) for (const i of ids) { const q = B.squads[i]; legs[i] = q.order.type === 'move' ? [q.order.p, ...q.queue] : []; }
  const ends = chain ? ids.map(i => legs[i].at(-1) || B.squads[i].c) : null, from = ends ? ends.reduce((a, p) => a.add(V(p.x, p.y, p.z)), V()).multiplyScalar(1 / ids.length) : centre(ids), c = centre(ids);
  place = { how, ids, legs, from, base: from.y, h: 0, raw: 0, foot: from.clone(), s: [sx, sy - 44], snap: '', off: ids.map(i => { const q = B.squads[i].c; return V(q.x - c.x, q.y - c.y, q.z - c.z).clampLength(0, 170); }) };
  if (Math.abs(C.pitch) < .36) C.gp = C.pitch < 0 ? -.46 : .46; toPlane(); buzz(14); $('rail').hidden = false; uiT = 0;
}
function endPlace() { place = null; $('rail').hidden = true; }
const ray = new T.Raycaster(), PL = new T.Plane(), hit = V(), nd = new T.Vector2();
function toPlane() {
  let f = null, bd = 40; for (const s of B.ships) if (s.side && s.q.seen) { const p = screen(s); if (!p) continue; const d = Math.hypot(p[0] - place.s[0], p[1] - place.s[1]) - Math.min(40, s.px2 || 0); if (d < bd) { bd = d; f = s.q; } } if (f && f !== place.foe) buzz(10); place.foe = f; place.pal = null; if (!f) { let b2 = 34; for (const s of B.ships) if (!s.side && !place.ids.includes(s.q.id)) { const p = screen(s); if (!p) continue; const d = Math.hypot(p[0] - place.s[0], p[1] - place.s[1]) - Math.min(30, s.px2 || 0); if (d < b2) { b2 = d; place.pal = s.q; } } }
  nd.set(place.s[0] / S.W * 2 - 1, 1 - place.s[1] / S.H * 2); ray.setFromCamera(nd, cam); PL.set(V(0, 1, 0), -place.base); if (ray.ray.intersectPlane(PL, hit)) { const d = V().subVectors(hit, place.from); d.y = 0; d.clampLength(0, 1500); place.foot.set(place.from.x + d.x, place.base, place.from.z + d.z); }
}
function lift(px) {
  place.raw = clamp(place.raw + px * C.d / S.H * 1.5, -900, 900); let h = place.raw; place.snap = ''; const lv = [[place.base, 'level'], ...marks().map(m => [m.at.y, m.name]), [STORM.y + STORM.b + 60, 'over debris'], [STORM.y - STORM.b - 60, 'under debris'], ...B.alive(1).filter(q => q.seen).map(q => [q.c.y, q.name])];
  for (const [y, n] of lv) if (Math.abs(place.base + h - y) < 13) { h = y - place.base; place.snap = n; break; } if (place.snap && place.last !== place.snap) buzz(8); place.last = place.snap; place.h = h; st.maxH = Math.max(st.maxH, Math.abs(h)); if (place.done) { place.ttl = 5; if (!place.lifted) { place.lifted = true; st.lift++; } commit(); }
}
const target = () => V(place.foot.x, place.base + place.h, place.foot.z);
function commit() { const p = target(); place.ids.forEach((i, k) => { if (!B.squads[i].ships.length) return; const legs = [...(place.legs[i] || []), V().copy(p).add(place.off[k])]; legs.forEach((l, n) => B.move(i, l, n > 0)); }); }
function release() {
  if (st.first === null) st.first = Math.round(B.t);
  if (place.foe) { command('attack', place.foe.id); endPlace(); return; }
  if (place.pal) { place.ids.forEach(i => B.guard(i, place.pal.id)); st.guard++; bark('guard', place.ids); buzz(20); endPlace(); return; }
  commit(); st[place.how]++; bark(chain ? 'leg' : 'move', place.ids); if (chain) st.way++; chain = false; place.done = true; place.ttl = 5; tip(1); if (sel.has(4)) tip(3);
}
// ---------- target panel ----------
const fighting = () => mine().filter(i => i !== 5), CARD = { Interceptors: 'Flint, Tinder' };
function openAim(id) { buzz(12); endPlace(); aim = aim === id ? null : id; chain = false; uiT = 0; if (aim !== null) mark = [id, .7]; }
function command(kind, id) {
  const who = fighting(); if (!who.length) { sel.has(5) ? bark('attack', [5]) : say('e_who', 1); return; }
  for (const i of who) kind === 'attack' ? B.attack(i, id) : kind === 'intercept' ? B.intercept(i, id) : kind === 'guard' && i !== 4 ? B.guard(i, 4, id) : B.defend(i, id);
  st[kind]++; bark(kind, who); if (st.first === null) st.first = Math.round(B.t); mark = [id, .7]; aim = null; chain = false; uiT = 0; buzz(22); tip(4);
}
$('orders').onclick = e => { const b = e.target.closest('button'); if (b && aim !== null) command(b.dataset.o, aim); };
$('tView').onclick = () => { if (aim === null) return; st.view++; wide = false; C.follow = aim; C.gd = clamp(TYPES[B.squads[aim].type].size * 4 + 130, 170, 460); uiT = 0; }; $('tClose').onclick = () => { aim = null; uiT = 0; };
$('foes').onclick = e => { const b = e.target.closest('button'); if (b) openAim(+b.dataset.c); };
$('gOre').onclick = () => { aim = null; sel = new Set(); select(4); };
let mark = null, st0 = 19;
$('bGuard').onclick = () => { endPlace(); { const m = mine(); m.forEach(i => B.squads[i].type === 'haul' ? B.mine(i) : B.guard(i)); bark(m[0] === 5 ? 'mine' : 'back', m); } };
$('make').onclick = e => { const b = e.target.closest('button'); if (!b) return; uiT = 0; if (B.build(b.dataset.b)) { tip(5); } else say(B.ore < BUILD[b.dataset.b].cost ? 'e_ore' : 'e_berth', 1); };
// full screen: works in a browser tab; an app that embeds the page may refuse it
const full = () => document.fullscreenElement || document.webkitFullscreenElement;
async function toggleFull() { const d = document.documentElement; try { if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) throw 0; await f.call(d, { navigationUI: 'hide' }); if (st) st.full = 1; } } catch { note('Full screen is blocked here. Open the game in Chrome to use it.'); } }
function note(t) { const n = $('note'); n.textContent = t; n.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => n.hidden = true, 4200); }
for (const b of document.querySelectorAll('.full')) b.onclick = toggleFull;
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { document.querySelectorAll('.full').forEach(b => { b.setAttribute('aria-pressed', !!full()); b.setAttribute('aria-label', full() ? 'Leave full screen' : 'Full screen'); }); setTimeout(resize, 120); }); $('bHold').onclick = () => { endPlace(); mine().forEach(i => B.defend(i)); st.defend++; bark('defend', mine()); }; $('bStop').onclick = () => { endPlace(); mine().forEach(i => B.stop(i)); st.cancel++; chain = false; bark('cancel', mine()); };
$('bLeg').onclick = () => { chain = !chain; uiT = 0; endPlace(); };
$('bLook').onclick = look; function look() { wide = false; C.follow = mine().length ? 'sel' : 4; const id = mine(); C.gd = id.length === 1 ? clamp(TYPES[B.squads[id[0]].type].size * 4 + 90, 130, 420) : 520; uiT = 0; }
$('bMap').onclick = () => { wide = !wide; uiT = 0; if (wide) { back = { g: C.g.clone(), d: C.gd, f: C.follow, p: C.pitch }; C.follow = null; C.g.set(BEACON.x / 2, BEACON.y / 2, BEACON.z / 2); C.gd = W() ? 1900 : 1450; C.gp = .85; } else if (back) { C.g.copy(back.g); C.gd = back.d; C.follow = back.f; C.gp = back.p; } };
const SP = [1, 2.5, .25]; function setSpeed(s) { if (s) setSpeed.last = s; speed = s; $('menu').hidden = !!s; $('bPause').setAttribute('aria-pressed', !s); $('bPause').setAttribute('aria-label', s ? 'Pause' : 'Resume'); $('bSpeed').textContent = { 1: '1×', 2.5: '2.5×', .25: '¼×' }[setSpeed.last || 1]; }
$('bPause').onclick = () => { if (speed) st.pause++; setSpeed(speed ? 0 : setSpeed.last || 1); }; $('bSpeed').onclick = () => { const n = SP[(SP.indexOf(setSpeed.last || 1) + 1) % 3]; if (n < 1) st.slow++; setSpeed(n); };
{ let t = 0, held = false, dn = null; const c = $('cards'); c.addEventListener('pointerdown', e => { const b = e.target.closest('.card'); held = false; dn = b; if (!b || b.dataset.q === 'all') return; t = setTimeout(() => { held = true; select(+b.dataset.q, true); buzz(12); }, 380); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(n, () => clearTimeout(t));
  c.onclick = e => { const b = e.target.closest('.card'); if (!b || held) return; const i = b.dataset.q === 'all' ? 'all' : +b.dataset.q; if (i !== 'all' && sel.size === 1 && sel.has(i)) look(); else select(i, e.shiftKey); }; }
{ let y = null; const r = $('rail'); r.onpointerdown = e => { y = e.clientY; r.setPointerCapture(e.pointerId); }; r.onpointermove = e => { if (y === null || !place) return; lift(y - e.clientY); y = e.clientY; }; r.onpointerup = r.onpointercancel = () => { y = null; if (place?.done && place.lifted) { if (Math.abs(place.h) > 12) st.height++; place.lifted = false; tip(2); } }; r.onkeydown = e => { if (place && /ArrowUp|ArrowDown/.test(e.key)) { lift(e.key === 'ArrowUp' ? 14 : -14); e.preventDefault(); } }; }

// ---------- touch on the 3D view ----------
const F = new Map(), gl = $('gl'); let holdT = 0, tap = null, pinch = null, grab = null;
gl.onpointerdown = e => {
  if (mode !== 'play') return; try { gl.setPointerCapture(e.pointerId); } catch {} F.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearTimeout(holdT); pinch = null; C.vy = C.vp = 0;
  if (F.size === 1) { tap = { x: e.clientX, y: e.clientY }; grab = friendAt(e.clientX, e.clientY); if (e.button === 0) holdT = setTimeout(() => { if (tap && F.size === 1) { const g = grab, t = tap; tap = null; if (g !== null && !sel.has(g)) select(g); if (mine().length) startPlace(t.x, t.y, 'hold'); } }, 210); } else tap = null;
};
gl.onpointermove = e => {
  const f = F.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 9) return;
  if (tap) { clearTimeout(holdT); const t = tap; tap = null; if (grab !== null) { if (!sel.has(grab)) select(grab); startPlace(t.x, t.y, 'drag'); place.s = [e.clientX, e.clientY - 44]; toPlane(); return; } }
  if (act()) { if (e.pointerId === F.keys().next().value) { place.s[0] += dx; place.s[1] += dy; toPlane(); } else lift(-dy); return; }
  if (F.size === 1) { C.yaw -= dx * .0058; C.pitch = clamp(C.pitch + dy * .005, -1.4, 1.45); C.vy = -dx * .0058; C.vp = dy * .005; C.gp = null; st.looks++; }
  else if (F.size === 2) { const [a, b] = [...F.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    if (pinch) { C.gd = C.d = clamp(C.d * pinch.d / d, 90, 2600); const mx = m[0] - pinch.m[0], my = m[1] - pinch.m[1]; if (Math.hypot(mx, my) > .6) { C.follow = null; const k = C.d / S.H * 1.1; C.g.addScaledVector(V(1, 0, 0).applyQuaternion(cam.quaternion), -mx * k).addScaledVector(V(0, 1, 0).applyQuaternion(cam.quaternion), my * k); C.t.copy(C.g); } } pinch = { d, m }; }
};
gl.onpointerup = gl.onpointercancel = e => { const first = F.keys().next().value === e.pointerId; clearTimeout(holdT); if (!F.delete(e.pointerId)) return; pinch = null; if (act() && first) { F.clear(); if (e.type === 'pointerup' && e.clientY < dockTop) { if (Math.abs(place.h) > 12) st.height++; release(); } else { bark('cancel', place.ids); st.cancel++; endPlace(); } tap = null; return; } if (tap && e.type === 'pointerup') tapAt(tap.x, tap.y); tap = null; };
gl.oncontextmenu = e => e.preventDefault(); gl.addEventListener('wheel', e => { e.preventDefault(); if (place && e.shiftKey) lift(-(e.deltaY || e.deltaX) * .3); else C.gd = clamp(C.gd * Math.exp(e.deltaY * .0012), 90, 2600); }, { passive: false });
const w3 = V(); function screen(p) { w3.set(p.rx ?? p.x, p.ry ?? p.y, p.rz ?? p.z).project(cam); return w3.z > 1 ? null : [(w3.x + 1) / 2 * S.W, (1 - w3.y) / 2 * S.H]; }
let chips = []; const chipAt = (x, y, side) => chips.find(c => c.id >= 0 && B.squads[c.id].side === side && Math.abs(c.x - x) < c.w / 2 + 10 && Math.abs(c.y - y) < 20);
// a drag that starts on a small ship or its tag is an order; on a ship that fills the view it still turns the camera
function friendAt(x, y) { const c = chipAt(x, y, 0); if (c) return c.id; let b = null, bd = 26; for (const s of B.ships) if (!s.side && s.px2 < 46) { const p = screen(s); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = s.q.id; } } return b; }
function tapAt(x, y) {
  const have = mine().length > 0, c1 = chipAt(x, y, 1); let best = null, bd = 44; for (const s of B.ships) { if (s.side && !s.q.seen) continue; const p = screen(s); if (!p) continue; const d = Math.max(0, Math.hypot(p[0] - x, p[1] - y) - Math.min(60, s.px2)) - (have && s.side ? 22 : 0); if (d < bd) { bd = d; best = s; } }
  let id = best?.q.id; if (c1) id = c1.id; else if (!best?.side) { const c0 = chipAt(x, y, 0); if (c0) id = c0.id; } if (id === undefined) { if (place?.done) endPlace(); aim = null; uiT = 0; return; }
  B.squads[id].side ? openAim(id) : select(id);
}
addEventListener('keydown', e => { if (mode !== 'play') return; const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); $('bPause').click(); } else if (k >= '1' && k <= '6') select(+k - 1, e.shiftKey); else if (k === 'g') aim !== null ? command('guard', aim) : $('bGuard').click(); else if (k === 'f') look(); else if (k === 'm') $('bMap').click(); else if (k === 'l') toggleFull(); else if (k === 'escape') { aim = null; uiT = 0; } else if (aim !== null && { a: 1, i: 1, d: 1 }[k]) command({ a: 'attack', i: 'intercept', d: 'defend' }[k], aim); });
document.addEventListener('visibilitychange', () => { A.sleep(document.hidden); if (document.hidden && mode === 'play') setSpeed(0); });

// ---------- events from the simulation ----------
function events() {
  for (const e of B.events) {
    if (e.type === 'contact') { ids = ''; uiT = 0; buzz(30); mark = [e.q.id, 1.2]; if (radio.length < 2) say({ needle: 'e_motes', lurch: 'e_lurch', cutter: 'e_cutter', sable: 'e_sable' }[e.q.type]); }
    else if (e.type === 'shield') { const z = e.s.T.size; puff(e.s.x, e.s.y, e.s.z, e.s.vx, e.s.vy, e.s.vz, z * (e.down ? 4.4 : 2.3), e.down ? .4 : .12, ...(e.down ? [.7, 1.2, 1.9] : [.12, .26, .46])); }
    else if (e.type === 'shot') { puff(e.s.x + e.s.fx * e.s.T.size, e.s.y + e.s.fy * e.s.T.size, e.s.z + e.s.fz * e.s.T.size, e.s.vx, e.s.vy, e.s.vz, e.s.T.size * .55 + 3, .07, ...(e.s.side ? [2.4, .9, .4] : [1.1, 1.8, 2.6])); hotT = now; }
    else if (e.type === 'beam') { hotT = now; beams.push({ s: e.s, e: e.e, t: .6, w: e.big ? 9 : 4.5, c: e.side ? [3.2, .8, .2] : [.8, 1.9, 3.4] }); }
    else if (e.type === 'hit') { puff(e.x, e.y, e.z, 0, 0, 0, 9, .16, 2, 1.7, 1.3); for (let i = 0; i < 3; i++) puff(e.x, e.y, e.z, rn(50), rn(50), rn(50), 1.6, .4, 2.4, 1.2, .5); }
    else if (e.type === 'boom') { boom(e.s); const b = e.s.T.size > 25; if (b && !e.s.side) buzz(40); drop(e.s.id); if (e.last && !e.s.side && !B.over && e.s !== B.flag) say('l_' + e.s.q.id); }
    else if (e.type === 'sentry') { if (B.mission === 'halden') say('m1_sentry'); }
    else if (e.type === 'relight') say(B.mission === 'halden' ? 'm1_wake' : 'm2_found');
    else if (e.type === 'scan') say('m2_s' + e.n);
    else if (e.type === 'worked') { if (B.mission === 'harbour') say('m2_core', 1); }
    else if (e.type === 'built') say('e_' + e.q.type);
    else if (e.type === 'wave') say(e.wrong ? 'm1_wrong' : (B.mission === 'halden' ? 'm1_w' : 'm2_w') + e.n, 1);
    else if (e.type === 'ready') { mode = 'choice'; endPlace(); hushRadio(); const o = Math.round(B.ore), h = B.mission === 'halden'; $('cT').textContent = h ? 'It is opening' : 'The core is aboard'; $('cOre').textContent = h ? `You have ${o} ore in the hold. Calder needs 250 to get through the winter. What you send decides which ships Calder can give you later.` : `You have ${o} fuel ice and ore in the hold. Calder can use all of it, and so can the fleet.`; show('choice'); say(h ? 'w_1' : 'w_2'); }
  }
  B.events.length = 0; if (B.burning && B.t - (st.stormT ?? -99) > 12) { st.stormT = B.t; st.storm++; say('e_dust', 1); }
  { const f = B.flag, k = f.hp / f.max; if (k < .6 && hullWarn < 1) { hullWarn = 1; say('e_hull', 1); } if (k < .3 && hullWarn < 2) { hullWarn = 2; say('e_crit', 1); } const g = B.goal(); if (g && g.id !== goalId) { goalId = g.id; uiT = 0; if (LINES['o_' + g.id]) say('o_' + g.id); } }
}
function decide(k) { split = k; ending = 'open'; st.home = Math.round(B.ore * k); $('choice').hidden = true; mode = 'fin'; overT = 0; B.over = 'won'; }
$('cHome').onclick = () => decide(1); $('cHalf').onclick = () => decide(.5); $('cFleet').onclick = () => decide(0);
function finish() {
  const won = B.over === 'won'; if (!won) ending = 'lost'; mode = 'end'; endPlace(); const id = B.mission, first = !camp.done[id]; if (won) { camp = K.finish(camp, id, B, split); } else camp = { ...camp, at: id, met: [...new Set([...camp.met, ...B.squads.filter(q => q.side && q.seen).map(q => q.type)])] }; save(); hushRadio(); show('end'); if (!won) say('x_1'); $('bNext').hidden = !won; $('bAgain').textContent = won ? 'Play again' : 'Try again'; $('bAgain').classList.toggle('main', !won); const fps = Math.round(st.frames / Math.max(.1, st.ft));
  $('eT').textContent = !won ? 'Evermore is lost' : id === 'halden' ? 'The way is open' : 'Cold Harbour is ours';
  const sent = st.home >= 250 ? `Calder gets ${st.home}. The heat stays on, and they name a street after your ship.` : st.home ? `Calder gets ${st.home}, less than it needs. They ration, and they remember who decided.` : 'Calder gets nothing. The fleet is strong, and the messages from home stop.';
  $('eP').textContent = !won ? (id === 'halden' ? 'Go over or under the debris, and keep Wardens and Lances near Evermore. Build new ships early.' : 'Read the signals with Interceptors, but keep Lances and Wardens with Evermore when she goes to the wreck.') : sent + (id === 'halden' ? (B.wrong ? ' Ledger keeps returning to one line: the forecast changed when you did.' : ' Every forecast came true. Ledger does not find that comforting.') : ' The core is still counting down. Ledger has worked out the date, and asks to speak with you alone.');
  const m = `${Math.floor(B.t / 60)}:${String(Math.floor(B.t % 60)).padStart(2, '0')}`; $('stats').innerHTML = [[m, 'mission time'], [B.ships.filter(s => !s.side).length, 'ships home'], [B.kills, 'enemies destroyed'], [Math.round(B.mined), 'ore mined'], [B.built, 'ships built'], ...(id === 'halden' ? [[B.wrong ? 'Broken' : 'Held', 'last forecast']] : [[B.scanned, 'signals read']])].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join(''); $('bCopy').textContent = 'Copy test report';
  $('bCopy').onclick = async () => { const t = `The Last Forecast ${APP_VERSION} | ${id} | ${level} | ${won ? 'won, ' + split * 100 + '% of ore sent home' : 'lost'} in ${Math.round(B.t)} s | ships home ${B.ships.filter(s => !s.side).length}/${st0 + B.built}, kills ${B.kills}\nMoves: ${st.hold} by hold, ${st.drag} by dragging a ship, ${st.height} with height (max ${Math.round(st.maxH)}), ${st.lift} height edits after release, ${st.way} extra legs\nOre ${Math.round(B.mined)} mined, ${B.spent} spent, ${B.built} ships built, prepared with ${prep}, forecast ${B.wrong ? 'broken' : 'held'}, full screen ${st.full ? 'yes' : 'no'}, music ${snd.music ? 'on' : 'off'}, voices ${snd.voice ? 'on' : 'off'}, cancelled ${st.cancel}\nAttack ${st.attack}, intercept ${st.intercept}, guard ${st.guard}, defend ${st.defend}, target views ${st.view}, pauses ${st.pause}, slow ${st.slow}, debris entries ${st.storm}, first order at ${st.first ?? '-'} s\n${fps} fps, scale ${S.ratio.toFixed(2)}, ${S.W}x${S.H} @${devicePixelRatio}`; try { await navigator.clipboard.writeText(t); $('bCopy').textContent = 'Copied'; } catch { const p = document.createElement('p'); p.style.cssText = 'user-select:text;-webkit-user-select:text;white-space:pre-wrap;font-size:13px'; p.textContent = t; $('eP').after(p); } };
}

// ---------- guides and overlay ----------
const dim = (c, k) => c.map(v => v * k), at = s => ({ x: s.rx ?? s.x, y: s.ry ?? s.y, z: s.rz ?? s.z });
function guides(dt) {
  if (dt > 0) for (const s of B.ships) if (s.T.size > 10 && s.hp < s.max * .45 && Math.random() < dt * 34) smoke(s);
  for (const b of beams) { b.t -= dt; if (b.t > 0 && b.s.hp > 0) { const k = Math.sin(b.t / .6 * Math.PI), z = b.s.T.size * .9, o = { x: b.s.rx + b.s.fx * z, y: b.s.ry + b.s.fy * z, z: b.s.rz + b.s.fz * z }; const p = at(b.e); seg(o, p, dim(b.c, k), dim(b.c, k), b.w * k); seg(o, p, [k * 3, k * 3, k * 3], [k * 3, k * 3, k * 3], b.w * k * .3); flare(p, b.w * 8 * k, dim(b.c, k)); flare(o, b.w * 5 * k, dim(b.c, k)); } } beams = beams.filter(b => b.t > 0);
  for (const i of mine()) { const q = B.squads[i], o = q.order; if (o.type === 'move') { let a = q.c; for (const p of [o.p, ...q.queue]) { seg(a, p, [.05, .1, .16], [.25, .5, .75], 1.2); a = p; } } else if ((o.type === 'attack' || o.type === 'intercept') && B.squads[o.id].ships.length) { const p = o.type === 'intercept' && o.meet ? o.meet : B.squads[o.id].c; seg(q.c, p, [.1, .05, .03], [.9, .3, .12], 1.2); if (o.meet) { ring(p, 16, [.9, .3, .12], 18, 1.6); seg(p, B.squads[o.id].c, [.5, .16, .06], [.5, .16, .06], 1); } } else if (o.type === 'defend') ring(o.p, TYPES[q.type].range, [.1, .2, .3], 48, 1.2); }
  if (aim !== null && B.squads[aim].ships.length) { const e = B.squads[aim], w = B.prey(e).c, n = 22; for (let k = 0; k < n; k += 2) seg(V().lerpVectors(e.c, w, k / n), V().lerpVectors(e.c, w, (k + .9) / n), [1.1, .36, .12], [.4, .13, .05], 1.6); }
  for (const s of B.ships) if (s.digging) { const p = { x: s.rock.x + Math.sin(now * 3 + s.id) * 5, y: s.rock.y - 6, z: s.rock.z + Math.cos(now * 2.3) * 5 }; seg(at(s), p, [.5, .9, 1.3], [1.2, 1.6, 2], 1.6); flare(p, 16, [.7, .8, .9]); if (Math.random() < .3) puff(p.x, p.y, p.z, rn(14), rn(14), rn(14), 2.2, .7, 1.3, 1, .7); }
  { const k = .6 + .3 * Math.sin(now * 3), c = [.25 * k, 1.1 * k, .75 * k]; for (const m of marks()) if (m.go) { ring(m.at, m.r, c, 48, 2); ring(m.at, m.r * (.35 + .65 * ((now * .35) % 1)), dim(c, .5 * (1 - (now * .35) % 1)), 40, 1.4); if (m.lead) { const a = B.flag, n = 36, o = (now * .6) % 1 * 2; for (let i = 0; i < n; i += 2) { const u = Math.min(1, (i + o) / n), w = Math.min(1, (i + o + .9) / n); seg(V().lerpVectors(a, m.at, u), V().lerpVectors(a, m.at, w), dim(c, .5), dim(c, .5), 1.5); } } } }
  { const f = B.forecast(); if (f && (f.eta !== null || wide)) { const k = .55 + .25 * Math.sin(now * 2.4), c = [k, k * .82, k * .5]; ring(f.at, 64, c, 32, 1.6); for (let i = 0; i < 3; i++) { const a = now * .3 + i * 2.094, p = [0, 1.571, 3.142, 4.712].map(q => ({ x: f.at.x + Math.cos(a) * (30 + Math.cos(q) * 15), y: f.at.y + Math.sin(q) * 15, z: f.at.z + Math.sin(a) * (30 + Math.cos(q) * 15) })); p.forEach((v, n) => seg(v, p[(n + 1) % 4], c, c, 1.6)); } } }
  if (place || wide) { const y = place ? place.base : BEACON.y / 2, c = place ? place.from : V(BEACON.x / 2, 0, BEACON.z / 2), g = [.05, .085, .11]; for (let r = 150; r <= (wide ? 900 : 600); r += 150) ring({ x: c.x, y, z: c.z }, r, g, 48, 1); ring({ x: STORM.x, y: STORM.y, z: STORM.z }, STORM.a, [.55, .33, .1], 56, 1.6);
    for (const q of B.squads) if (q.ships.length) { const k = q.side ? [.6, .2, .07] : [.14, .32, .5], f = { x: q.c.x, y, z: q.c.z }; seg(q.c, f, k, dim(k, .3), 1.2); ring(f, 9, dim(k, .8), 10, 1.2); } const f = { x: BEACON.x, y, z: BEACON.z }; seg(BEACON, f, [.3, .3, .28], [.1, .1, .1], 1.2); ring(f, 40, [.25, .25, .23], 24, 1.2); }
  if (place && !place.foe && !place.pal) { const p = target(); let a = place.from; place.bad = crossesStorm(a, p); const c = place.bad ? [1.8, .6, .1] : [.5, 1, 1.5]; for (let k = 0; k < 28; k += 2) seg(V().lerpVectors(a, p, k / 28), V().lerpVectors(a, p, (k + 1) / 28), c, c, 2); seg(place.foot, p, [.3, .6, .9], [1, 2, 3], 2.4); ring(place.foot, 24, [.3, .6, .9], 24, 1.6); ring(p, 22, [1, 2, 3], 28, 2.4); flare(p, 26, [.5, 1, 1.5]); }
}
function chip(t, x, y, c, o = {}) { H.font = '600 13px Barlow,system-ui,sans-serif'; const g = o.type, w = (t ? H.measureText(t).width : 0) + (g ? 18 : 0) + 10; x = clamp(x, w / 2 + 6, S.W - w / 2 - 6); for (let k = 0; k < 6; k++) { const q = chips.find(q => Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y) < 20); if (!q) break; y = q.y + 21; } chips.push({ x, y, w, id: o.id ?? -1 });
  H.fillStyle = o.on ? c : '#05080cb8'; H.beginPath(); H.roundRect(x - w / 2, y - 10, w, 20, 3); H.fill(); H.fillStyle = o.on ? '#05080c' : c; let l = x - w / 2 + 5; if (g) { H.save(); H.translate(l + 7, y); H.scale(.85, .85); H.fill(PATH[g]); H.restore(); l += 18; } if (t) { H.textAlign = 'left'; H.textBaseline = 'middle'; H.fillText(t, l, y + 1); } return y; }
function overlay(dt) {
  H.clearRect(0, 0, S.W, S.H); chips = []; if (mode !== 'play') return; if (mark && (mark[1] -= dt) < 0) mark = null; const top = 74, bot = (dockTop || S.H - 128) - 6, ref = place ? place.base : mine().length ? centre().y : B.flag.y;
  // class glyph on every ship too small to read
  for (const s of B.ships) { if (s.side && !s.q.seen) continue; if (s.px2 > 13 && !(sel.has(s.q.id) && s.px2 < 30)) continue; const p = screen(s); if (!p) continue; const c = s.side ? FOE : sel.has(s.q.id) ? '#fff' : BLUE; H.save(); H.translate(p[0], p[1] - Math.max(9, s.px2 * s.g + 6)); H.globalAlpha = .92; H.scale(.62, .62); H.fillStyle = c; H.strokeStyle = '#05080c'; H.lineWidth = 3; H.stroke(PATH[s.type]); H.fill(PATH[s.type]); H.restore(); }
  const tag = (p, t, c, r, o) => { const s = screen(p), ins = s && s[0] > 8 && s[0] < S.W - 8 && s[1] > top && s[1] < bot; if (ins) { const d = Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z), q = clamp(r / d * S.H, 12, S.H * .2), y = chip(t, s[0], s[1] - q - 16, c, o); if (o.hp < .985) { H.fillStyle = '#ffffff2e'; H.fillRect(s[0] - 18, y + 12, 36, 3); H.fillStyle = c; H.fillRect(s[0] - 18, y + 12, 36 * o.hp, 3); } return; }
    if (o.quiet) return; w3.set(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse); const a = Math.atan2(-w3.y, w3.x), cx = S.W / 2, cy = (top + bot) / 2, k = Math.min((S.W / 2 - 16) / Math.abs(Math.cos(a) || 1e-6), ((bot - top) / 2 - 14) / Math.abs(Math.sin(a) || 1e-6)), x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; H.save(); H.translate(x, y); H.rotate(a); H.fillStyle = c; H.beginPath(); H.moveTo(9, 0); H.lineTo(-4, -6); H.lineTo(-4, 6); H.fill(); H.restore(); chip(t, x - Math.cos(a) * 26, y - Math.sin(a) * 20, c, o); };
  for (const m of marks()) tag(m.at, m.name + (m.go && m.lead ? ', go here' : ''), m.go ? '#8ff0c8' : '#ffe6bd', m.tag, { hp: m.k ?? 1, on: false });
  { const f = B.forecast(); if (f && (f.eta !== null && f.eta < 45 || wide)) tag(f.at, `Forecast ${f.eta === null ? '' : Math.ceil(f.eta) + ' s, '}${f.force.reduce((n, q) => n + q[1], 0)} ships`, '#f2cf7a', 70, { hp: 1 }); }
  for (const q of B.squads) if (q.ships.length && (!q.side || q.seen)) { const on = sel.has(q.id), n = q.ships.length; let h = 0, r = TYPES[q.type].size * .6; for (const s of q.ships) { h += s.hp / s.max; r = Math.max(r, Math.min(80, dist(s, q.c) * .6)); } const dy = Math.round((q.c.y - ref) / 10) * 10, o = { type: q.type, id: q.id, hp: h / q.size0, on: on || aim === q.id || mark?.[0] === q.id || place?.foe === q, quiet: !q.side && !on };
    if (q.side) tag(q.c, (on ? '' : '') + (n > 1 ? n : q.name) + (Math.abs(dy) > 70 ? (dy > 0 ? ' ↑' : ' ↓') + Math.abs(dy) : ''), FOE, r, o); else tag(q.c, on ? q.name : n > 1 ? String(n) : '', on ? '#fff' : BLUE, r, o); }
  if (place?.pal && !place.foe) { const s2 = screen(place.pal.c); if (s2) chip('Guard ' + place.pal.name, s2[0], s2[1] + 34, BLUE, { on: true }); }
  if (place) { const s = place.foe || place.pal ? null : screen(target()); if (s) chip(place.bad ? 'Through the debris' : (chain ? 'Leg ' : '') + Math.round(V().subVectors(target(), place.from).length()), s[0], s[1] - 30, place.bad ? '#ffb45e' : '#fff', { on: place.bad }); if (place.foe) { const s2 = screen(place.foe.c); if (s2) chip('Attack ' + place.foe.name, s2[0], s2[1] + 34, FOE, { on: true }); }
    $('rNum').textContent = (place.h > 0 ? '+' : '') + Math.round(place.h); $('rTxt').textContent = place.snap || 'height'; $('rail').setAttribute('aria-valuenow', Math.round(place.h)); }
}
const WORD = o => ({ hold: 'Ready', move: 'Moving', attack: 'Attack', intercept: 'Intercept', guard: 'Guard', defend: 'Defend', mine: 'Mining' })[o.type];
let ids = '';
function contacts() {
  const L = B.alive(1).filter(q => q.seen).sort((a, b) => dist(a.c, B.flag) - dist(b.c, B.flag)), box = $('foes'), now2 = L.map(q => q.id).sort().join();
  if (now2 !== ids) { ids = now2; const old = new Set([...box.children].map(c => c.dataset.c)); box.innerHTML = L.map(q => `<button class="card${old.has(String(q.id)) ? '' : ' new'}" data-c="${q.id}"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${GLYPH[q.type]}"/></svg><span></span><em></em><span class="bar"><i></i></span></button>`).join(''); $('foeBox').hidden = !L.length; }
  L.forEach((q, i) => { const c = box.querySelector(`[data-c="${q.id}"]`); if (!c) return; c.style.order = i; let h = 0; q.ships.forEach(s => h += s.hp / s.max); const d = Math.round(dist(q.c, B.flag) / 10) * 10, on = [...B.squads].some(f => !f.side && f.ships.length && (f.order.id === q.id && /attack|intercept/.test(f.order.type) || f.order.first === q.id)); c.children[1].textContent = q.name + (q.ships.length > 1 ? ' ' + q.ships.length : ''); c.children[2].textContent = d; c.querySelector('i').style.width = h / q.size0 * 100 + '%'; c.setAttribute('aria-pressed', aim === q.id); c.classList.toggle('held', on); c.setAttribute('aria-label', `${q.name}, ${q.ships.length}, ${d} from Evermore${on ? ', engaged' : ''}`); });
  if (aim !== null && !B.squads[aim].ships.length) aim = null; $('aim').hidden = aim === null; if (aim === null) return;
  const e = B.squads[aim], who = fighting(), w = B.prey(e); $('tName').textContent = `${e.name}, ${e.ships.length} ${e.ships.length > 1 ? 'ships' : 'ship'}`; $('tInfo').textContent = `${e.sentry ? 'Waiting' : `After ${w.name}`}. Weak against ${GUIDE[e.type].weak.split(', ').map(n => CARD[n] || n).join(', ')}, dangerous for ${GUIDE[e.type].strong}.`; $('tWho').textContent = who.length ? `Order for ${who.map(i => B.squads[i].name).join(', ')}` : 'Tap your squads below to choose who goes.'; for (const b of $('orders').children) b.disabled = !who.length;
}
function panel(dt) {
  if ((uiT -= dt) > 0) return; uiT = .15; const b = !!mine().length; contacts(); dockTop = $('dock').getBoundingClientRect().top; { const G = B.goals(), g = B.goal(), T = MISSION[B.mission].goals, main = G.filter(x => !x.side || x.id === 'fuel'), pct = x => x.n || `${Math.round(x.k * 100)}%`; $('gText').textContent = g ? `${T[g.id]}${g.at && g.id !== 'scan' ? `, ${Math.max(0, Math.round(dist(B.flag, g.at)))} away` : `, ${pct(g)}`}` : 'Done'; $('gStep').textContent = g ? `Goal ${main.findIndex(x => x.id === g.id) + 1} of ${main.length}` : ''; $('gBar').style.width = (g?.k || 0) * 100 + '%'; $('goals').innerHTML = G.map(x => `<li class="${x.k >= 1 ? 'ok' : x.id === g?.id ? 'now' : ''}">${T[x.id]}<span>${x.k >= 1 ? 'Done' : x.at && !x.k ? '' : pct(x)}</span></li>`).join(''); }
  { const one = mine().length === 1 && aim === null && !act() ? GUIDE[B.squads[mine()[0]].type] : null; $('info').hidden = !one || coach >= 0 || S.H < 481; if (one) $('info').textContent = one === GUIDE.ever ? 'Evermore: wakes gates, builds ships, repairs everyone beside her. Keep her covered.' : one.strong === 'Nothing' ? `${one.name}: ${one.use}. No guns, protect them.` : `${one.name}: ${one.use}. Strong against ${one.strong}, weak against ${one.weak}.`; }
  $('gOre').textContent = `Ore ${Math.round(B.ore)}${B.ore >= BUILD.dart.cost ? ', build' : ''}`; { const only = sel.size === 1 && sel.has(4), haul = sel.size === 1 && sel.has(5), j = B.queue[0]; $('make').hidden = !only || act() || aim !== null; if (only) for (const b of $('make').children) { const t = b.dataset.b, d = BUILD[t]; b.disabled = B.ore < d.cost || B.room(t) < 1; b.querySelector('small').textContent = j?.type === t ? `${Math.ceil(j.t)} s` : `${d.cost} ore`; } $('bGuard').textContent = haul ? 'Mine' : 'Return'; $('bGuard').hidden = only; }
  for (const c of document.querySelectorAll('#cards .card')) { if (c.dataset.q === 'all') { c.setAttribute('aria-pressed', false); continue; } const i = +c.dataset.q, q = B.squads[i]; let h = 0; q.ships.forEach(s => h += s.hp / s.max); c.setAttribute('aria-pressed', sel.has(i)); c.classList.toggle('gone', !q.ships.length); c.querySelector('i').style.width = h / q.size0 * 100 + '%'; { const sh = c.querySelector('.sh i'); if (sh) { let v = 0; q.ships.forEach(s => v += s.sh); sh.style.width = v / (TYPES[q.type].sh * q.size0) * 100 + '%'; } } c.querySelector('em').textContent = q.ships.length ? WORD(q.order) : 'Lost'; if (!q.ships.length) sel.delete(i); }
  $('acts').hidden = !b || act() || aim !== null; $('bHold').hidden = sel.size === 1 && sel.has(5); $('coach').hidden = coach < 0 || aim !== null; $('bLeg').setAttribute('aria-pressed', chain); $('bLeg').disabled = !mine().some(i => B.squads[i].order.type === 'move'); $('bGuard').disabled = sel.size === 1 && sel.has(4); $('bMap').setAttribute('aria-pressed', wide);
}
function camera(dt) {
  if (mode === 'play' && C.follow !== null) { const p = C.follow === 'sel' ? (mine().length ? centre() : null) : B.squads[C.follow].ships.length ? B.squads[C.follow].c : null; if (p) C.g.set(p.x, p.y, p.z); }
  if (!F.size) { C.yaw += C.vy; C.pitch = clamp(C.pitch + C.vp, -1.4, 1.45); const f = Math.exp(-dt * 5); C.vy *= f; C.vp *= f; }
  const k = 1 - Math.exp(-dt * 5); C.t.lerp(C.g, k); C.d += (C.gd - C.d) * k; if (C.gp !== null) { C.pitch += (C.gp - C.pitch) * k; if (Math.abs(C.gp - C.pitch) < .01) C.gp = null; }
  const c = Math.cos(C.pitch); cam.position.set(C.t.x + Math.sin(C.yaw) * c * C.d, C.t.y + Math.sin(C.pitch) * C.d, C.t.z + Math.cos(C.yaw) * c * C.d); cam.up.set(0, 1, 0); cam.lookAt(C.t); cam.setViewOffset(S.W, S.H, 0, S.H * (mode === 'play' ? .02 : mode === 'guide' || mode === 'trip' && J.look ? (W() ? .31 : .2) : W() ? .2 : .1), S.W, S.H); cam.updateMatrixWorld();
}
let prev = 0, slowN = 0, fpsT = 0, fpsN = 0;
export function frame(ms) {
  const real = Math.min(.1, (ms - prev) / 1000 || .016); prev = ms; now += real; let dt = 0;
  if (mode === 'play' || (mode === 'fin' && true)) {
    dt = real * speed * (speed && act() ? .15 : speed && aim !== null ? .25 : 1); acc += dt; let n = 0; if (mode === 'play') while (acc >= DT && n++ < 10 && mode === 'play') { B.step(); acc -= DT; events(); } else acc = 0; st.frames++; st.ft += real;
    if (place?.done && (place.ttl -= real) < 0) endPlace();
    if (B.over === 'lost' && mode === 'play') { overT += real; if (overT > 3) { overT = 0; finish(); } }
  } else { if (['start', 'map', 'brief', 'guide'].includes(mode)) { C.yaw += calm ? 0 : real * .035; dt = real; for (const s of B.ships) { s.px = s.x; s.py = s.y; s.pz = s.z; } } acc = 0; }
  if (radioT > 0) radioT -= real; else if (!A.audio.playing()) { if (radio.length && mode !== 'trip') { const id = radio.shift(), [w, t] = LINES[id]; $('rW').textContent = CREW[w].name; $('rT').textContent = t; $('radio').hidden = false; A.speak(id); radioT = readT(id); } else if (mode !== 'trip') $('radio').hidden = true; }
  if (mode === 'trip') { dt = real; trip(real); }
  A.setMood(mode === 'play' ? (now - hotT < 7 ? 'fight' : B.squads.some(q => q.side && q.seen && q.ships.length && dist(q.c, B.flag) < 1000) || B.forecast()?.eta < 14 ? 'alert' : 'explore') : mode === 'trip' ? 'travel' : mode === 'choice' || mode === 'fin' || mode === 'end' ? 'after' : 'quiet');
  if (mode === 'fin' && B.mission !== 'halden') { overT += real; if (overT > 1.2) finish(); } else if (mode === 'fin') { overT += real; if (ending === 'open') { fire = Math.min(1, overT / 2.2); if (overT > 1.6 && B.alive(1).length) { for (const s of B.ships) if (s.side) { boom(s); s.hp = 0; } B.bury(); B.events.length = 0; } C.g.set(BEACON.x, BEACON.y, BEACON.z); C.follow = null; C.gd = 760; } if (overT > (ending === 'open' ? 5 : 1.2)) finish(); }
  fx.fl.value = mode === 'trip' ? J.flash : fire && mode === 'fin' ? Math.max(0, .9 - Math.abs(overT - 1.7) * 1.3) : 0;
  camera(real); light(C.t, C.d); const a = mode === 'play' ? clamp(acc / DT, 0, 1) : 1, hb = B.mission === 'harbour' && mode !== 'trip'; ships(B, a, dt, now); if (mode === 'trip') lamp(1, false, now, 1); else hb ? lamp(1, false, now, .55 + .1 * Math.sin(now * .7)) : lamp(B.light, B.lit, now, ['play', 'fin', 'end'].includes(mode) ? fire : 0); dead(hb ? B.light : 0, B.scan || [1, 1, 1], now); if (mode === 'play') guides(dt); else if (mode === 'trip') streaks(); effects(dt, C.t); render(now); overlay(real); if (mode === 'play') panel(real);
  fpsT += real; fpsN++; if (fpsT > 2.5) { const f = fpsN / fpsT; fpsT = fpsN = 0; if (f < 50 && S.ratio > .5 && ++slowN > 1) { S.ratio = Math.max(.5, S.ratio - .15); resize(); } else if (f >= 50) slowN = 0; }
}
function lv() { document.querySelectorAll('#lv button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === level)); }
$('lv').onclick = e => { const b = e.target.closest('button'); if (b) { level = b.dataset.l; store.set('level', level); lv(); } }; lv();
// ---------- campaign flow ----------
let camp = K.clean(store.get('camp', null)), stash = null, picked = 'halden', J = { flash: 0 };
const save = () => store.set('camp', camp), snd = { music: store.get('music', true), voice: store.get('voice', true) };
const SHEETS = ['start', 'map', 'brief', 'trip', 'guide', 'choice', 'end', 'play'];
function show(id) { for (const k of SHEETS) $(k).hidden = k !== id; $('play').classList.toggle('quietui', false); }
A.configure(snd);
function sounds() { document.querySelectorAll('.snd').forEach(b => { const k = b.dataset.k; b.textContent = `${k === 'music' ? 'Music' : 'Voices'} ${snd[k] ? 'on' : 'off'}`; b.setAttribute('aria-pressed', snd[k]); }); } sounds();
for (const b of document.querySelectorAll('.snd')) b.onclick = () => { A.start(); const k = b.dataset.k; snd[k] = !snd[k]; store.set(k, snd[k]); A.configure(snd); sounds(); if (k === 'voice' && snd.voice) A.answer('vash', 'select', 3); };
// places to see and go in the current mission; go = this is the goal now, lead = Evermore herself must go
function marks() {
  const g = B.goal()?.id, L = []; if (B.mission === 'halden') { const at = BEACON; L.push({ at, name: 'Forecaster', go: g === 'reach' || g === 'hold' && !B.lit, lead: 1, r: BEACON.zone, tag: 190 }); return L; }
  SITES.forEach((at, i) => { if (B.scan[i] < 1) L.push({ at, name: `Signal ${i + 1}`, go: 1, r: 120, tag: 22, k: B.scan[i] ? B.scan[i] : 1 }); });
  if (B.found) L.push({ at: BEACON, name: 'Wreck', go: g === 'core' && !B.lit, lead: 1, r: BEACON.zone, tag: 150 }); L.push({ at: EXIT, name: 'Gate', go: g === 'exit', lead: 1, r: 170, tag: 190 }); return L;
}
// a peaceful fleet for the title page, the map and journeys
function parade(fleet = camp.fleet) { B = new Battle({ fleet: K.ready({ fleet }).fleet }); for (const q of B.squads) if (q.side) q.ships = []; B.ships = B.ships.filter(s => !s.side); B.light = 0; for (const s of B.ships) { s.vx = s.fx * s.T.speed * .7; s.vz = s.fz * s.T.speed * .7; } drop(); beams = []; }
function idle() { hushRadio(); fire = 0; ending = ''; J.flash = 0; scenery(null); setPlace(camp.at); parade(); C.g.set(10, 5, 0); C.gd = W() ? 330 : 300; C.gp = .22; C.yaw = -.95; C.follow = null; }
const started = () => camp.done.halden || camp.at !== 'calder' || camp.met.length;
function title() { mode = 'start'; idle(); show('start'); $('bStart').textContent = started() ? 'Continue' : 'Begin'; $('bNew').hidden = !started(); $('bNew').textContent = 'New campaign'; }
$('bNew').onclick = () => { if ($('bNew').textContent !== 'Erase and restart?') { $('bNew').textContent = 'Erase and restart?'; return; } camp = K.fresh(); save(); title(); };
$('bStart').onclick = () => { A.start(); openMap(); };

function openMap(note) {
  mode = 'map'; idle(); show('map'); picked = !camp.done.halden ? 'halden' : !camp.done.harbour ? 'harbour' : camp.at === 'calder' ? 'halden' : 'calder'; drawMap(); if (note) say(note);
}
function drawMap() {
  const at = p => `left:${p.x / 3.9}%;top:${p.y / 2.8}%`, f = camp.fleet, p = PLACES[picked], can = K.open(camp, picked, p), here = camp.at === picked, m = MISSION[picked];
  $('chart').innerHTML = `<svg viewBox="0 0 390 280" aria-hidden="true">${ROUTES.map(([a, b]) => { const q = PLACES[a], z = PLACES[b], o = K.open(camp, b, z); return `<path d="M${q.x} ${q.y}Q${(q.x + z.x) / 2 + (z.y - q.y) * .18} ${(q.y + z.y) / 2 - (z.x - q.x) * .18} ${z.x} ${z.y}" class="${o ? 'on' : ''}"/>`; }).join('')}</svg>` + Object.entries(PLACES).map(([k, q]) => `<button data-p="${k}" style="${at(q)}" class="pl ${k}${k === camp.at ? ' here' : ''}${K.open(camp, k, q) ? '' : ' shut'}" aria-pressed="${k === picked}"><i></i><span>${q.name}</span></button>`).join('');
  $('mN').textContent = p.name; $('mK').textContent = p.kind + (here ? '. You are here.' : ''); $('mT').textContent = picked === 'calder' && camp.done.halden ? ['The night side is dark. You sent nothing home.', 'Rationing. You sent less than the winter costs.', 'The heat is on across the colony.', 'Building again. People talk about a second city.'][K.mood(camp)] : p.text;
  $('mF').textContent = `Your fleet: Flint ${f.flint}, Tinder ${f.tinder}, Wardens ${f.ward}, Lances ${f.lance}, Haulers ${f.haul}. Ore ${camp.ore}. Sent home ${camp.sent}.`;
  $('mGo').disabled = !can || here && !m; $('mGo').textContent = p.locked ? 'Not built yet' : !can ? 'Open the first gate' : here ? (m ? (camp.done[picked] ? 'Play mission again' : 'Start mission') : 'You are here') : picked === 'calder' ? 'Travel home and refit' : 'Travel';
}
$('chart').onclick = e => { const b = e.target.closest('button'); if (b) { picked = b.dataset.p; drawMap(); } };
$('mGo').onclick = () => { A.start(); camp.at === picked ? openBrief(picked) : travel(picked); }; $('mBack').onclick = title; $('mShips').onclick = () => openGuide('dart');

// ---------- journeys ----------
const GATE = V(.70, .30, -.48).normalize();
function travel(to) {
  const from = camp.at, gate = to === 'harbour', first = to === 'halden' && !camp.seen.first, tour = gate && !camp.seen.gate;
  hushRadio(); setPlace(gate ? 'halden' : from); parade(); mode = 'trip'; show('trip');
  J = { from, to, gate, key: first ? 'first' : tour ? 'gate' : '', L: first ? JOURNEY.first : tour ? JOURNEY.gate : gate ? [['t_harbour'], ['j2_in'], ['j2_out'], ['t_in']] : [['t_' + to], ['t_in']], i: -1, t: 0, T: 0, over: !gate, flash: 0, show: null };
  if (gate) { scenery('halden'); for (const s of B.ships) { s.fx = GATE.x; s.fy = GATE.y; s.fz = GATE.z; s.pfx = s.fx; s.pfy = s.fy; s.pfz = s.fz; s.vx = s.fx * s.T.speed; s.vy = s.fy * s.T.speed; s.vz = s.fz * s.T.speed; s.hx = s.x; s.hy = s.y; s.hz = s.z; } C.yaw = headYaw(GATE) + .32; C.gp = .16; } else { scenery(null); C.yaw = headYaw({ x: .82, z: -.57 }) + .5; C.gp = .2; }
  $('tTo').textContent = `${PLACES[from].name} to ${PLACES[to].name}`; nextLine();
}
function nextLine() {
  J.i++; J.t = 0; if (J.i >= J.L.length) return arrive(); const [id, type] = J.L[J.i], [w, t] = LINES[id]; A.speak(id); $('tW').textContent = `${CREW[w].name}, ${CREW[w].role}`; $('tX').textContent = t; $('tStat').innerHTML = type ? stats(type) : ''; $('tStat').hidden = !type;
  if (J.gate && !J.over && id === 'j2_out') cross();
  if (J.show) { B.ships = B.ships.filter(s => s !== J.show); J.show.q.ships = []; J.show = null; }
  let s = type && B.ships.find(s => s.type === type); if (type && !s) { s = B.add(1, type, 1, { x: 700, y: 60, z: -300 }, '').ships[0]; J.show = s; }
  J.look = s || null; C.gd = s ? s.T.size * (W() ? 6.2 : 4.6) + 26 : W() ? 470 : 400; if (s) C.yaw = headYaw({ x: s.fx, z: s.fz }) + 2.5;
}
function cross() { J.over = true; J.flash = 1.6; scenery(null); setPlace('harbour'); approach(.05); J.T = 0; for (const s of B.ships) { s.x = s.px = s.hx; s.y = s.py = s.hy; s.z = s.pz = s.hz; } C.t.set(0, 0, 0); drop(); }
function trip(dt) {
  J.t += dt; J.T += dt; J.flash = Math.max(0, J.flash - dt * .9);
  if (J.gate && !J.over) { const k = Math.min(1, J.T / 13), d = -760 + 760 * k * k * (3 - 2 * k); for (const s of B.ships) { s.x = s.px = s.hx + BEACON.x + GATE.x * d; s.y = s.py = s.hy + BEACON.y + GATE.y * d; s.z = s.pz = s.hz + BEACON.z + GATE.z * d; } if (k > .9) J.flash = Math.max(J.flash, (k - .9) * 12); }
  else if (J.gate) approach(.05 + .95 * Math.min(1, (J.i - 2 + Math.min(1, J.t / 6)) / Math.max(1, J.L.length - 3)));
  else { const k = Math.min(1, (J.i + Math.min(1, J.t / 6)) / J.L.length); if (k < .3) approach(1 - .97 * (k / .3)); else { if (!J.half) { J.half = 1; setPlace(J.to); } approach(.03 + .97 * ((k - .3) / .7) ** 2); } }
  const c = J.look || B.flag; C.follow = null; C.g.set(c.x, c.y, c.z); C.yaw += dt * (J.look ? .16 : .02); $('tBar').style.width = Math.min(100, (J.i + 1) / J.L.length * 100) + '%';
  if (J.t > readT(J.L[J.i][0]) && !A.audio.playing()) nextLine();
}
const ST = Array.from({ length: 70 }, () => [rn(1), rn(1), Math.random()]);
function streaks() { if (J.gate && !J.over) return; const f = B.flag, d = V(f.fx, f.fy, f.fz), r = V(-d.z, 0, d.x).normalize(), u = V().crossVectors(r, d), c = [.16, .2, .25]; for (const [a, b, o] of ST) { const z = ((o - now * .22) % 1 + 1) % 1 * 1500 - 750, k = Math.max(90, 520 * Math.hypot(a, b)) / (Math.hypot(a, b) || 1), p = V(C.t.x, C.t.y, C.t.z).addScaledVector(r, a * k).addScaledVector(u, b * k).addScaledVector(d, z), q = p.clone().addScaledVector(d, 60), e = 1 - Math.abs(z) / 750; seg(p, q, dim(c, e), [0, 0, 0], 1.3); } }
function arrive() {
  const to = J.to; if (J.key) camp.seen[J.key] = 1; for (const [, t] of J.L) if (t && ['needle', 'lurch', 'cutter', 'sable'].includes(t) && !camp.met.includes(t)) camp.met.push(t);
  const m = to === 'calder' && camp.done.halden; camp = to === 'calder' ? K.dock(camp) : { ...camp, at: to }; save(); J.flash = 0; m ? openMap('calder_' + K.mood(camp)) : to === 'calder' ? openMap() : openBrief(to);
}
$('tNext').onclick = nextLine; $('tSkip').onclick = arrive;

// ---------- briefing ----------
function openBrief(id) {
  mode = 'brief'; idle(); show('brief'); const m = MISSION[id]; brief = id; $('bT').textContent = m.title; $('bA').textContent = m.about; $('bWhy').innerHTML = m.why.map(t => `<li>${t}</li>`).join(''); $('fc').innerHTML = m.shows.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
}
let brief = 'halden'; function pv() { document.querySelectorAll('#prep button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === prep)); } pv(); $('prep').onclick = e => { const b = e.target.closest('button'); if (b) { prep = b.dataset.p; store.set('prep', prep); pv(); } };
$('bGo').onclick = () => { A.start(); begin(brief); }; $('bBack').onclick = () => openMap();
$('bAgain').onclick = () => openBrief(B.mission); $('bNext').onclick = () => openMap();

// ---------- ship guide ----------
const MAXV = { speed: 92, sh: 1400, hp: 4200, gun: 34, range: 340 };
function stats(type) { const T = TYPES[type], g = GUIDE[type], gun = T.dmg / T.gap, row = (n, v, k, t) => `<div><span>${n}</span><span class="bar"><i style="width:${v ? Math.max(4, (k === 'speed' || k === 'range' ? v / MAXV[k] : Math.sqrt(v / MAXV[k])) * 100) : 0}%"></i></span><b>${t ?? (v ? Math.round(v) : 'None')}</b></div>`; return `<div class="st">${row('Speed', T.speed, 'speed')}${row('Shield', T.sh, 'sh')}${row('Hull', T.hp, 'hp')}${row('Firepower', gun, 'gun')}${row('Range', T.range, 'range')}</div><p class="sw"><span>Strong against <b>${g.strong}</b></span><span>Weak against <b>${g.weak}</b></span></p>`; }
function openGuide(type) {
  if (!stash) stash = { B, mode, C: { ...C, t: C.t.clone(), g: C.g.clone() }, wide }; mode = 'guide'; hushRadio(); scenery(null); show('guide');
  parade(); const s = B.ships.find(s => s.type === type) || B.add(1, type, 1, { x: 0, y: 0, z: 0 }, '').ships[0]; for (const q of B.squads) q.ships = q === s.q ? [s] : []; B.ships = [s]; Object.assign(s, { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 }); C.follow = null; C.g.set(0, 0, 0); C.t.set(0, 0, 0); C.gd = s.T.size * (W() ? 5.6 : 4) + 18; C.d = C.gd * 1.5; C.gp = .3; C.yaw = 2.2;
  const g = GUIDE[type], all = ['dart', 'ward', 'lance', 'haul', 'ever', ...['needle', 'lurch', 'cutter', 'sable'].filter(t => camp.met.includes(t) || stash.B.squads.some(q => q.side && q.seen && q.type === t))];
  $('gTabs').innerHTML = all.map(t => `<button data-t="${t}" class="${TYPES[t].name && ['needle', 'lurch', 'cutter', 'sable'].includes(t) ? 'foe' : ''}" aria-pressed="${t === type}">${GUIDE[t].name}</button>`).join(''); $('gN').textContent = g.name; $('gU').textContent = g.use + '.'; $('gX').textContent = LINES[g.line][1]; $('gS').innerHTML = stats(type); A.speak(g.line);
}
$('gTabs').onclick = e => { const b = e.target.closest('button'); if (b) openGuide(b.dataset.t); };
$('gClose').onclick = () => { const s = stash; stash = null; A.hush(); drop(); setMission(s.B.mission); B = s.B; mode = s.mode; Object.assign(C, s.C); wide = s.wide; scenery(mode === 'play' ? B.mission : null); show(mode === 'play' ? 'play' : mode); if (mode === 'play') setSpeed(0); };

// ---------- pause menu ----------
$('pResume').onclick = () => setSpeed(setSpeed.last || 1); $('pShips').onclick = () => openGuide(mine().length ? B.squads[mine()[0]].type : 'dart'); $('pRestart').onclick = () => begin(B.mission); $('pLeave').onclick = () => { camp = { ...camp, at: B.mission }; save(); openMap(); }; $('gHead').onclick = () => { $('goals').hidden = !$('goals').hidden; };

title(); C.t.copy(C.g); C.d = C.gd; C.pitch = .22; $('bStart').disabled = false;
window.__lf = { frame, get B() { return B; }, C, get sel() { return sel; }, get place() { return place; }, get st() { return st; }, get mode() { return mode; }, get camp() { return camp; }, set camp(c) { camp = c; save(); }, get trip() { return J; }, radio: () => radio, audio: A.audio, begin, openMap, travel, openGuide, screen, info: R.info, manual: false };
const loop = t => { if (!window.__lf.manual) frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
